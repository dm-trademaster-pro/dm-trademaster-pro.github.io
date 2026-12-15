// DM TradeMaster Pro — page « Mon compte » (phase 6B.7) : licence, sauvegardes en ligne,
// appareils (renommer, libérer), export JSON, suppression des analyses en ligne (une ou toutes,
// migration 0012), lien de téléchargement, suppression du compte.
// Tout passe par la session du membre : la base ne lui montre que ses propres données.
(function () {
  'use strict'

  var S = window.DMSession
  var form = document.getElementById('form-connexion')
  var space = document.getElementById('espace')
  var acceptance = document.getElementById('form-acceptation')
  if (!S || !form || !space) return

  var PLANS = { gratuit: 'Gratuit', starter: 'Starter', professional: 'Professional', enterprise: 'Enterprise' }
  var STATUS = { active: 'Active', suspended: 'Suspendue', revoked: 'Révoquée' }

  function field(name) { return space.querySelector('[data-field="' + name + '"]') }
  function say(root, text, ok) {
    var box = root.querySelector('[data-message]')
    if (!box) return
    box.textContent = text
    box.className = 'form-message ' + (ok ? 'is-ok' : 'is-error')
  }
  function number(n) { return Number(n || 0).toLocaleString('fr-FR') }
  function day(iso) {
    return iso ? new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—'
  }

  function show(signedIn) {
    form.hidden = signedIn
    space.hidden = !signedIn
  }

  function load() {
    return S.current().then(function (session) {
      if (!session) { show(false); return }
      show(true)
      field('email').textContent = session.email || ''
      // Un compte créé par « Continuer avec Google » depuis cette page n'a pas encore accepté
      // les conditions ni l'avertissement sur les risques : on les demande avant le reste.
      if (acceptance) {
        S.hasAccepted().then(function (yes) {
          acceptance.hidden = yes
          space.classList.toggle('needs-acceptance', !yes)
        }, function () {})
      }
      // Accès à l'administration pour les comptes qui en ont le rôle (vérifié par la base).
      var adminAccess = field('admin-access')
      S.checkAdmin().then(function (yes) { adminAccess.hidden = !yes }, function () { adminAccess.hidden = true })
      S.call('GET', '/rest/v1/licenses?select=status,plan_id,plans(label,max_devices,offline_days)')
        .then(function (rows) {
          var l = rows && rows[0]
          if (!l) return
          field('plan').textContent = (l.plans && l.plans.label) || PLANS[l.plan_id] || l.plan_id
          field('status').textContent = STATUS[l.status] || l.status
          field('max-devices').textContent = l.plans ? String(l.plans.max_devices) : '—'
          field('offline').textContent = l.plans ? l.plans.offline_days + ' jours sans Internet' : '—'
        }).catch(function (e) { say(space, e.message, false) })
      S.rpc('my_backup_usage').then(function (rows) {
        var u = rows && rows[0]
        if (!u) return
        field('usage').textContent = 'Sauvegardes en ligne : ' + number(u.online_drawings) + ' / ' +
          number(u.max_online_drawings) + ' — il vous reste ' + number(u.remaining) +
          ' (dont ' + number(u.in_trash) + ' dans la corbeille)'
        var bar = field('usage-bar')
        bar.max = Math.max(u.max_online_drawings, 1)
        bar.value = u.online_drawings
      }).catch(function () {})
      devices()
      analyses()
    })
  }

  // Analyses sauvegardées en ligne (hors corbeille du logiciel) ; chacune peut être supprimée,
  // ou toutes d'un coup. Seules les copies en ligne partent : les PC gardent les leurs.
  function eraseOnline(id, question) {
    if (!window.confirm(question)) return
    S.rpc('delete_my_online_analyses', { p_analysis: id }).then(function (rows) {
      var r = (rows && rows[0]) || { analyses: 0, drawings: 0 }
      say(space, 'Supprimé en ligne : ' + number(r.analyses) + ' analyse(s) et ' + number(r.drawings) +
        ' dessin(s). Les analyses de vos PC sont conservées.', true)
      load()
    }, function (e) { say(space, e.message, false) })
  }

  function analyses() {
    S.call('GET', '/rest/v1/analyses?select=id,symbol,name,timeframe,updated_at&deleted_at=is.null&order=symbol,name')
      .then(function (rows) {
        var list = field('analyses')
        var all = space.querySelector('[data-action="delete-analyses"]')
        list.textContent = ''
        all.hidden = !rows || rows.length === 0
        if (!rows || rows.length === 0) {
          var empty = document.createElement('li')
          empty.textContent = 'Aucune analyse sauvegardée en ligne.'
          list.appendChild(empty)
          return
        }
        rows.forEach(function (a) {
          var label = a.symbol + ' — ' + (a.name || 'Principale') + (a.timeframe ? ' (' + a.timeframe + ')' : '')
          var item = document.createElement('li')
          var text = document.createElement('span')
          text.textContent = label + ' — modifiée le ' + day(a.updated_at)
          item.appendChild(text)
          var remove = document.createElement('button')
          remove.type = 'button'
          remove.className = 'link-button'
          remove.textContent = 'Supprimer'
          remove.setAttribute('aria-label', 'Supprimer en ligne l’analyse ' + label)
          remove.addEventListener('click', function () {
            eraseOnline(a.id, 'Supprimer définitivement la copie en ligne de « ' + label +
              ' » et de ses dessins ? L’analyse reste sur vos PC.')
          })
          item.appendChild(remove)
          list.appendChild(item)
        })
      }).catch(function (e) { say(space, e.message, false) })
  }

  function devices() {
    S.call('GET', '/rest/v1/devices?select=device_id,name,platform,last_seen,revoked_at&order=last_seen.desc')
      .then(function (rows) {
        var list = field('devices')
        list.textContent = ''
        if (!rows || rows.length === 0) {
          var empty = document.createElement('li')
          empty.textContent = 'Aucun appareil enregistré pour l’instant (il apparaît après la première connexion du logiciel).'
          list.appendChild(empty)
          return
        }
        rows.forEach(function (d) {
          var item = document.createElement('li')
          var text = document.createElement('span')
          text.textContent = (d.name || 'Appareil') + ' — dernière utilisation ' + day(d.last_seen) +
            (d.revoked_at ? ' — retiré par l’administration' : '')
          item.appendChild(text)
          var rename = document.createElement('button')
          rename.type = 'button'
          rename.className = 'link-button'
          rename.textContent = 'Renommer'
          rename.addEventListener('click', function () {
            var name = window.prompt('Nouveau nom de cet appareil :', d.name || '')
            if (!name) return
            S.call('PATCH', '/rest/v1/devices?device_id=eq.' + encodeURIComponent(d.device_id),
              { name: name.trim().slice(0, 60) }).then(devices, function (e) { say(space, e.message, false) })
          })
          item.appendChild(rename)
          if (!d.revoked_at) {
            var free = document.createElement('button')
            free.type = 'button'
            free.className = 'link-button'
            free.textContent = 'Libérer'
            free.addEventListener('click', function () {
              if (!window.confirm('Libérer « ' + (d.name || 'Appareil') + ' » ? Il devra se reconnecter pour être utilisé.')) return
              S.rpc('remove_my_device', { p_device: d.device_id }).then(function () {
                say(space, 'Appareil libéré.', true)
                devices()
              }, function (e) { say(space, e.message, false) })
            })
            item.appendChild(free)
          }
          list.appendChild(item)
        })
      }).catch(function (e) { say(space, e.message, false) })
  }

  var google = form.querySelector('[data-action="google"]')
  if (google) {
    google.addEventListener('click', function () {
      google.disabled = true
      S.signInWithGoogle('mon-compte.html').catch(function (e) {
        google.disabled = false
        say(form, e.message, false)
      })
    })
  }

  if (acceptance) {
    acceptance.addEventListener('submit', function (event) {
      event.preventDefault()
      if (!acceptance.elements.terms.checked || !acceptance.elements.risks.checked) {
        say(acceptance, 'Cochez les deux cases pour continuer.', false)
        return
      }
      S.acceptNow().then(function () {
        acceptance.hidden = true
        space.classList.remove('needs-acceptance')
      }, function (e) { say(acceptance, e.message, false) })
    })
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault()
    var email = form.email.value.trim()
    var password = form.password.value
    form.password.value = ''
    S.signIn(email, password).then(load, function (e) { say(form, e.message, false) })
  })

  space.addEventListener('click', function (event) {
    var action = event.target && event.target.getAttribute && event.target.getAttribute('data-action')
    if (action === 'sign-out') {
      S.signOut()
      show(false)
      if (acceptance) acceptance.hidden = true
      space.classList.remove('needs-acceptance')
    }
    if (action === 'export') {
      Promise.all([
        S.call('GET', '/rest/v1/analyses?select=*&order=symbol'),
        S.call('GET', '/rest/v1/drawings?select=*&order=symbol'),
      ]).then(function (parts) {
        var blob = new Blob([JSON.stringify({
          format: 'dm-trademaster-analyses-en-ligne', version: 1,
          exported_at: new Date().toISOString(), analyses: parts[0], drawings: parts[1],
        }, null, 2)], { type: 'application/json' })
        var link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = 'analyses-dm-trademaster-en-ligne.json'
        link.click()
        URL.revokeObjectURL(link.href)
        say(space, 'Export enregistré dans vos téléchargements.', true)
      }, function (e) { say(space, e.message, false) })
    }
    if (action === 'delete-analyses') {
      eraseOnline(null, 'Supprimer définitivement TOUTES vos analyses en ligne et leurs dessins ' +
        '(corbeille et historique compris) ? Les analyses de vos PC sont conservées.')
    }
    if (action === 'delete') {
      if (document.getElementById('confirmation').value !== 'SUPPRIMER') {
        say(space, 'Tapez SUPPRIMER pour confirmer.', false)
        return
      }
      S.rpc('delete_my_account').then(function () {
        S.signOut()
        show(false)
        say(form, 'Compte supprimé. Les analyses de vos PC sont conservées sur ces PC.', true)
      }, function (e) { say(space, e.message, false) })
    }
  })

  // « Se déconnecter » choisi dans le menu du compte d'une autre page : déconnexion ici, où la
  // session DM est chargée, puis formulaire de connexion.
  if (location.hash === '#deconnexion') {
    S.signOut()
    try { history.replaceState(null, '', location.pathname + location.search) } catch (e) { /* ancien navigateur */ }
  }

  // Retour de Google (?code=…) : session enregistrée avant d'afficher le compte.
  S.finishGoogle().then(load, function (e) { say(form, e.message, false); load() })
})()
