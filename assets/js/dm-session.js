// DM TradeMaster Pro — session du compte DM sur le site (pages « Mon compte », « Administration »
// et « Télécharger », phase 6B.7). Valeurs PUBLIQUES seulement (adresse du projet, clé
// « publishable »). La session vit dans l'onglet ouvert (sessionStorage) : elle disparaît en
// fermant l'onglet ; le mot de passe n'est jamais gardé. Tous les droits sont vérifiés par la
// base (règles d'isolation, rôle administrateur).
(function () {
  'use strict'

  var URL_BASE = 'https://ssqbglsqgksjcvwoxylg.supabase.co'
  var KEY = 'sb_publishable_avE4cEmbP1-aU_gz4WuU7A_T9VXjG-p'
  var STORE = 'dm-session'
  var SITE = 'https://dm-trademaster-pro.github.io'
  // Connexion Google (flux PKCE) : le secret de l'aller-retour vit dans l'onglet le temps du
  // passage chez Google, puis est effacé. Aucun jeton ne transite dans l'adresse de la page.
  var OAUTH = 'dm-oauth'

  var MESSAGES = {
    invalid_credentials: 'E-mail ou mot de passe incorrect.',
    email_not_confirmed: 'Adresse e-mail pas encore confirmée : ouvrez le lien reçu par e-mail.',
    over_request_rate_limit: 'Trop de tentatives : réessayez dans quelques minutes.',
    DM001: 'Session expirée : reconnectez-vous.',
    DM005: 'Réservé à l’administration de la communauté DM.',
  }

  function read() {
    try { return JSON.parse(sessionStorage.getItem(STORE) || 'null') } catch (e) { return null }
  }
  function write(session) {
    if (session) sessionStorage.setItem(STORE, JSON.stringify(session))
    else sessionStorage.removeItem(STORE)
    // Prévient l'en-tête (site.js) pour montrer ou retirer le lien « Administration ».
    try { window.dispatchEvent(new Event('dm-session')) } catch (e) { /* ancien navigateur */ }
  }

  function raw(method, path, body, token, extra) {
    var headers = { apikey: KEY, 'Content-Type': 'application/json' }
    if (token) headers.Authorization = 'Bearer ' + token
    if (extra) Object.keys(extra).forEach(function (k) { headers[k] = extra[k] })
    return fetch(URL_BASE + path, {
      method: method, headers: headers, body: body === undefined ? undefined : JSON.stringify(body),
    }).then(function (response) {
      return response.text().then(function (text) {
        var data = null
        try { data = text ? JSON.parse(text) : null } catch (e) { data = null }
        if (response.ok) return data
        var code = (data && (data.error_code || data.code || data.error)) || ''
        if (response.status === 429) code = 'over_request_rate_limit'
        var error = new Error(MESSAGES[code] || 'Le service DM a refusé la demande : réessayez plus tard.')
        error.code = code
        error.status = response.status
        throw error
      })
    }, function () {
      throw new Error('Service DM injoignable : vérifiez votre connexion Internet.')
    })
  }

  function keep(data) {
    var previous = read()
    var session = {
      access: data.access_token,
      refresh: data.refresh_token,
      until: Date.now() + (Number(data.expires_in) || 3600) * 1000,
      email: data.user && data.user.email,
      id: data.user && data.user.id,
    }
    // Un rafraîchissement du jeton garde le rôle déjà vérifié ; une nouvelle connexion le perd.
    if (previous && previous.admin && previous.id && previous.id === session.id) session.admin = true
    write(session)
    return session
  }

  function base64url(bytes) {
    var text = ''
    for (var i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i])
    return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }

  /** Accord aux conditions et à l'avertissement sur les risques, gardé dans le profil
   *  (seulement s'il n'y est pas déjà, pour ne jamais écraser la date d'origine). */
  function accept(current, when) {
    return raw('PATCH', '/rest/v1/profiles?user_id=eq.' + encodeURIComponent(current.id) +
      '&terms_accepted_at=is.null', { terms_accepted_at: when, risk_accepted_at: when }, current.access)
  }

  function session() {
    var current = read()
    if (!current) return Promise.resolve(null)
    if (current.until - 60000 > Date.now()) return Promise.resolve(current)
    return raw('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: current.refresh })
      .then(keep, function () { write(null); return null })
  }

  window.DMSession = {
    signIn: function (email, password) {
      return raw('POST', '/auth/v1/token?grant_type=password', { email: email, password: password }).then(keep)
    },
    signOut: function () {
      var current = read()
      write(null)
      if (current) raw('POST', '/auth/v1/logout', {}, current.access).catch(function () {})
    },
    current: session,
    /** Part chez Google, puis revient sur `page` (mon-compte.html, administration.html).
     *  `accepted` : date d'accord aux conditions et aux risques, donnée sur la page d'inscription. */
    signInWithGoogle: function (page, accepted) {
      if (!window.crypto || !window.crypto.subtle || !window.TextEncoder) {
        return Promise.reject(new Error('Navigateur trop ancien pour la connexion Google : mettez-le à jour.'))
      }
      var verifier = base64url(window.crypto.getRandomValues(new Uint8Array(32)))
      return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(function (hash) {
        sessionStorage.setItem(OAUTH, JSON.stringify({ verifier: verifier, accepted: accepted || null }))
        window.location.assign(URL_BASE + '/auth/v1/authorize?provider=google' +
          '&redirect_to=' + encodeURIComponent(SITE + '/' + page) +
          '&code_challenge=' + base64url(new Uint8Array(hash)) + '&code_challenge_method=s256')
      })
    },
    /** Au retour de Google : échange le code contre une session (null si la page n'en vient pas). */
    finishGoogle: function () {
      var query = new URLSearchParams(window.location.search)
      var hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
      var code = query.get('code')
      var failed = query.get('error') || hash.get('error')
      if (!code && !failed) return Promise.resolve(null)
      // Le code ne doit rester ni dans l'historique ni dans un lien copié.
      history.replaceState(null, '', window.location.pathname)
      var pending = null
      try { pending = JSON.parse(sessionStorage.getItem(OAUTH) || 'null') } catch (e) { pending = null }
      sessionStorage.removeItem(OAUTH)
      if (failed) return Promise.reject(new Error('Connexion Google annulée ou refusée : réessayez.'))
      if (!pending || !pending.verifier) {
        return Promise.reject(new Error('Connexion Google expirée : recommencez dans le même onglet.'))
      }
      return raw('POST', '/auth/v1/token?grant_type=pkce', { auth_code: code, code_verifier: pending.verifier })
        .then(keep)
        .then(function (current) {
          if (!pending.accepted) return current
          return accept(current, pending.accepted).then(function () { return current }, function () { return current })
        })
    },
    /** Vrai si le compte a accepté les conditions et l'avertissement sur les risques. */
    hasAccepted: function () {
      return window.DMSession.call('GET', '/rest/v1/profiles?select=terms_accepted_at,risk_accepted_at')
        .then(function (rows) {
          var p = rows && rows[0]
          return !p || Boolean(p.terms_accepted_at && p.risk_accepted_at)
        })
    },
    acceptNow: function () {
      return session().then(function (current) {
        if (!current) throw new Error(MESSAGES.DM001)
        return accept(current, new Date().toISOString())
      })
    },
    /** Appel authentifié : REST (tables) ou RPC (fonctions de la base). */
    call: function (method, path, body, extra) {
      return session().then(function (current) {
        if (!current) {
          var error = new Error(MESSAGES.DM001)
          error.code = 'DM001'
          throw error
        }
        return raw(method, path, body, current.access, extra)
      })
    },
    rpc: function (name, args) {
      return window.DMSession.call('POST', '/rest/v1/rpc/' + name, args || {})
    },
    /** Demande à la base si ce compte a le rôle administrateur et le note dans la session de
     *  l'onglet (pour afficher les liens vers l'administration). La base reste seule juge. */
    checkAdmin: function () {
      return window.DMSession.rpc('am_i_admin').then(function (yes) {
        var current = read()
        if (current) {
          if (yes === true) current.admin = true
          else delete current.admin
          write(current)
        }
        return yes === true
      })
    },
  }
})()
