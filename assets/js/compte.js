// DM TradeMaster Pro — pages du compte DM (inscription, mot de passe oublié, nouveau mot de passe,
// confirmation). Phase 6B.2 du logiciel (D51, D52).
//
// Seules des valeurs PUBLIQUES figurent ici : l'adresse du projet Supabase et sa clé « publishable »,
// conçue pour être visible. Tous les droits passent par les règles d'isolation du serveur.
// Aucun mot de passe n'est conservé par la page : il part directement au service de comptes.
(function () {
  'use strict'

  var SUPABASE_URL = 'https://ssqbglsqgksjcvwoxylg.supabase.co'
  var PUBLISHABLE_KEY = 'sb_publishable_avE4cEmbP1-aU_gz4WuU7A_T9VXjG-p'
  var SITE = 'https://dm-trademaster-pro.github.io'
  var MIN_PASSWORD = 10

  var MESSAGES = {
    weak_password: 'Mot de passe trop faible : au moins ' + MIN_PASSWORD + ' caractères, avec lettres et chiffres.',
    user_already_exists: 'Un compte existe déjà avec cette adresse. Connectez-vous, ou utilisez « Mot de passe oublié ».',
    email_address_invalid: 'Adresse e-mail invalide.',
    over_email_send_rate_limit: 'Trop d’e-mails envoyés pour le moment : réessayez dans quelques minutes.',
    over_request_rate_limit: 'Trop de tentatives : réessayez dans quelques minutes.',
    same_password: 'Choisissez un mot de passe différent de l’ancien.',
    signup_disabled: 'Les inscriptions sont momentanément fermées.',
    captcha_failed: 'Vérification anti-robot refusée : réessayez.',
  }

  function call(method, path, body, token) {
    var headers = { apikey: PUBLISHABLE_KEY, 'Content-Type': 'application/json' }
    if (token) headers.Authorization = 'Bearer ' + token
    return fetch(SUPABASE_URL + path, { method: method, headers: headers, body: JSON.stringify(body) })
      .then(function (response) {
        return response.json().catch(function () { return {} }).then(function (data) {
          if (response.ok) return data
          var code = (data && (data.error_code || data.error)) || ''
          if (response.status === 429) code = 'over_request_rate_limit'
          throw new Error(MESSAGES[code] || 'Le service de comptes a refusé la demande : réessayez plus tard.')
        })
      }, function () {
        throw new Error('Service de comptes injoignable : vérifiez votre connexion Internet.')
      })
  }

  function strongEnough(password) {
    return password.length >= MIN_PASSWORD && /[A-Za-z]/.test(password) && /[0-9]/.test(password)
  }

  // Jetons renvoyés dans le fragment de l'adresse par les liens des e-mails (#access_token=…).
  function fragment() {
    var out = {}
    window.location.hash.replace(/^#/, '').split('&').forEach(function (part) {
      var i = part.indexOf('=')
      if (i > 0) out[decodeURIComponent(part.slice(0, i))] = decodeURIComponent(part.slice(i + 1))
    })
    // Le jeton ne doit pas rester dans l'historique ni dans un lien copié.
    if (window.location.hash) history.replaceState(null, '', window.location.pathname)
    return out
  }

  function show(form, text, ok) {
    var box = form.querySelector('[data-message]')
    box.textContent = text
    box.className = 'form-message ' + (ok ? 'is-ok' : 'is-error')
    box.setAttribute('role', ok ? 'status' : 'alert')
  }

  function busy(form, on) {
    var button = form.querySelector('button[type="submit"]')
    button.disabled = on
    button.setAttribute('aria-busy', on ? 'true' : 'false')
  }

  // ------------------------------------------------------------------ inscription
  var signup = document.getElementById('form-inscription')
  if (signup) {
    signup.addEventListener('submit', function (event) {
      event.preventDefault()
      var email = signup.email.value.trim()
      var password = signup.password.value
      if (password !== signup.password2.value) return show(signup, 'Les deux mots de passe ne sont pas identiques.', false)
      if (!strongEnough(password)) return show(signup, MESSAGES.weak_password, false)
      if (!signup.terms.checked || !signup.risks.checked) {
        return show(signup, 'Vous devez accepter les conditions d’utilisation et l’avertissement sur les risques.', false)
      }
      var now = new Date().toISOString()
      busy(signup, true)
      call('POST', '/auth/v1/signup?redirect_to=' + encodeURIComponent(SITE + '/compte-confirme.html'), {
        email: email,
        password: password,
        data: { terms_accepted_at: now, risk_accepted_at: now },
      }).then(function () {
        signup.reset()
        show(signup, 'Compte créé. Ouvrez l’e-mail envoyé à ' + email + ' et cliquez sur le lien de confirmation, puis connectez-vous dans le logiciel.', true)
      }, function (error) {
        show(signup, error.message, false)
      }).then(function () { busy(signup, false) })
    })

    // Inscription avec Google : mêmes deux accords que le formulaire, gardés dans le profil au retour.
    var google = signup.querySelector('[data-action="google"]')
    if (google) {
      google.addEventListener('click', function () {
        if (!window.DMSession) return show(signup, 'Connexion Google indisponible : rechargez la page.', false)
        if (!signup.elements.terms.checked || !signup.elements.risks.checked) {
          return show(signup, 'Cochez d’abord les deux cases : conditions d’utilisation et avertissement sur les risques.', false)
        }
        google.disabled = true
        window.DMSession.signInWithGoogle('mon-compte.html', new Date().toISOString()).catch(function (error) {
          google.disabled = false
          show(signup, error.message, false)
        })
      })
    }
  }

  // ------------------------------------------------------------------ mot de passe oublié
  var recover = document.getElementById('form-oubli')
  if (recover) {
    recover.addEventListener('submit', function (event) {
      event.preventDefault()
      var email = recover.email.value.trim()
      busy(recover, true)
      call('POST', '/auth/v1/recover?redirect_to=' + encodeURIComponent(SITE + '/nouveau-mot-de-passe.html'), { email: email })
        .then(function () {
          // Même réponse que le compte existe ou non (aucune information sur les adresses inscrites).
          show(recover, 'Si un compte existe pour cette adresse, un e-mail vient d’être envoyé avec un lien pour choisir un nouveau mot de passe.', true)
        }, function (error) { show(recover, error.message, false) })
        .then(function () { busy(recover, false) })
    })
  }

  // ------------------------------------------------------------------ nouveau mot de passe
  var reset = document.getElementById('form-nouveau')
  if (reset) {
    var params = fragment()
    var token = params.access_token
    if (!token || params.type !== 'recovery') {
      show(reset, 'Lien invalide ou expiré : refaites la demande depuis « Mot de passe oublié ».', false)
      busy(reset, true)
    }
    reset.addEventListener('submit', function (event) {
      event.preventDefault()
      var password = reset.password.value
      if (password !== reset.password2.value) return show(reset, 'Les deux mots de passe ne sont pas identiques.', false)
      if (!strongEnough(password)) return show(reset, MESSAGES.weak_password, false)
      busy(reset, true)
      call('PUT', '/auth/v1/user', { password: password }, token).then(function () {
        reset.reset()
        token = null
        show(reset, 'Mot de passe modifié. Vous pouvez vous connecter dans le logiciel.', true)
      }, function (error) {
        show(reset, error.message, false)
        busy(reset, false)
      })
    })
  }

  // ------------------------------------------------------------------ confirmation de l'adresse
  var confirmed = document.getElementById('confirmation')
  if (confirmed) {
    var info = fragment()
    var text = confirmed.querySelector('[data-message]')
    if (info.error_description || info.error) {
      text.textContent = 'Ce lien de confirmation est invalide ou a expiré. Recommencez l’inscription, ou demandez un nouvel e-mail en vous connectant dans le logiciel.'
      text.className = 'form-message is-error'
    } else {
      text.textContent = 'Votre adresse e-mail est confirmée. Vous pouvez maintenant vous connecter dans le logiciel DM TradeMaster Pro (Réglages › Compte DM).'
      text.className = 'form-message is-ok'
    }
  }
})()
