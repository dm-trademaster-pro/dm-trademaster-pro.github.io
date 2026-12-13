// DM TradeMaster Pro — page « Administration » (phase 6B.7, D52 2.6). Toutes les données et
// actions passent par des fonctions de la base qui vérifient elles-mêmes le rôle administrateur
// (DEC-6B-13) et inscrivent chaque action au journal. Cette page ne contient aucune clé
// sensible ; un membre ordinaire n'y voit rien (refus DM005 de la base).
(function () {
  'use strict'

  var S = window.DMSession
  var form = document.getElementById('form-connexion')
  var admin = document.getElementById('admin')
  if (!S || !form || !admin) return

  var STATUS = { active: 'Active', suspended: 'Suspendue', revoked: 'Révoquée' }
  var members = []
  var plans = []

  function field(name) { return admin.querySelector('[data-field="' + name + '"]') }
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
  function el(tag, text, cls) {
    var node = document.createElement(tag)
    if (text !== undefined) node.textContent = text
    if (cls) node.className = cls
    return node
  }
  function labelled(row, labels) {
    Array.prototype.forEach.call(row.children, function (cell, i) {
      if (labels[i]) cell.setAttribute('data-label', labels[i])
    })
    return row
  }
  function button(text, onClick) {
    var b = el('button', text, 'link-button')
    b.type = 'button'
    b.addEventListener('click', onClick)
    return b
  }
  function act(promise, done) {
    return promise.then(function () { say(admin, done, true); load() }, function (e) { say(admin, e.message, false) })
  }

  function start() {
    return S.current().then(function (session) {
      if (!session) { form.hidden = false; admin.hidden = true; return }
      return S.checkAdmin().then(function (yes) {
        if (!yes) {
          S.signOut()
          form.hidden = false
          admin.hidden = true
          say(form, 'Ce compte n’a pas le rôle administrateur.', false)
          return
        }
        form.hidden = true
        admin.hidden = false
        field('email').textContent = session.email || ''
        load()
      })
    }).catch(function (e) { say(form, e.message, false) })
  }

  function load() {
    S.rpc('admin_overview').then(function (rows) {
      var o = rows && rows[0]
      if (!o) return
      var tiles = field('overview')
      tiles.textContent = ''
      ;[['Membres', o.members], ['E-mails confirmés', o.confirmed], ['Licences actives', o.active_licenses],
        ['Suspendues', o.suspended], ['Révoquées', o.revoked], ['Appareils', o.devices],
        ['Dessins en ligne', o.drawings], ['Dans les corbeilles', o.drawings_trash],
        ['Versions gardées', o.versions], ['Erreurs (7 jours)', o.sync_errors_7d]].forEach(function (t) {
        var box = el('div')
        box.appendChild(el('dt', t[0]))
        box.appendChild(el('dd', number(t[1])))
        tiles.appendChild(box)
      })
      var used = Number(o.database_bytes), limit = Number(o.database_limit_bytes)
      var share = used / limit
      field('db').textContent = 'Base en ligne : ' + (used / 1048576).toFixed(1).replace('.', ',') + ' Mo / ' +
        Math.round(limit / 1048576) + ' Mo (' + Math.round(share * 100) + ' %)' +
        (share >= 0.8 ? ' — ALERTE : plus de 80 % du forfait gratuit utilisé.' : '')
      var bar = field('db-bar')
      bar.max = limit
      bar.value = used
    }).catch(function (e) { say(admin, e.message, false) })
    S.rpc('admin_members').then(function (rows) { members = rows || []; drawMembers() })
      .catch(function (e) { say(admin, e.message, false) })
    S.call('GET', '/rest/v1/plans?select=*&order=max_devices').then(function (rows) { plans = rows || []; drawPlans() })
    S.rpc('admin_sync_errors', { p_limit: 50 }).then(function (rows) {
      list('errors', rows, function (r) { return day(r.at) + ' — ' + (r.email || '?') + ' — ' + r.code })
    })
    S.rpc('admin_audit_log', { p_limit: 100 }).then(function (rows) {
      list('audit', rows, function (r) {
        return day(r.at) + ' — ' + (r.admin_email || 'membre') + ' — ' + r.action +
          (r.target_email ? ' — ' + r.target_email : '') + ' ' + JSON.stringify(r.details || {})
      })
    })
  }

  function list(name, rows, text) {
    var target = field(name)
    target.textContent = ''
    if (!rows || rows.length === 0) { target.appendChild(el('li', 'Rien pour l’instant.')); return }
    rows.forEach(function (r) { target.appendChild(el('li', text(r))) })
  }

  function drawMembers() {
    var filter = (document.getElementById('filtre').value || '').toLowerCase()
    var body = field('members')
    body.textContent = ''
    members.filter(function (m) { return !filter || (m.email || '').toLowerCase().indexOf(filter) >= 0 })
      .forEach(function (m) {
        var row = el('tr')
        row.appendChild(el('td', (m.email || '?') + (m.is_admin ? ' (admin)' : '') + (m.confirmed ? '' : ' — non confirmé')))
        row.appendChild(el('td', day(m.created_at)))
        row.appendChild(el('td', day(m.last_sign_in_at)))
        var planCell = el('td')
        var select = document.createElement('select')
        select.setAttribute('aria-label', 'Formule de ' + m.email)
        plans.forEach(function (p) {
          var o = el('option', p.label + (p.enabled ? '' : ' (fermée)'))
          o.value = p.id
          o.selected = p.id === m.plan
          select.appendChild(o)
        })
        select.addEventListener('change', function () {
          act(S.rpc('admin_set_license', { p_user: m.user_id, p_status: m.status, p_plan: select.value }),
            'Formule changée pour ' + m.email + '.')
        })
        planCell.appendChild(select)
        row.appendChild(planCell)
        row.appendChild(el('td', STATUS[m.status] || m.status || '—', m.status === 'active' ? '' : 'badge-off'))
        row.appendChild(el('td', number(m.devices)))
        row.appendChild(el('td', number(m.drawings) + ' (+' + number(m.drawings_trash) + ' corbeille)'))
        var actions = el('td')
        ;[['active', 'Réactiver'], ['suspended', 'Suspendre'], ['revoked', 'Révoquer']].forEach(function (a) {
          if (a[0] === m.status) return
          actions.appendChild(button(a[1], function () {
            if (!window.confirm(a[1] + ' la licence de ' + m.email + ' ?')) return
            act(S.rpc('admin_set_license', { p_user: m.user_id, p_status: a[0], p_plan: m.plan }),
              'Licence de ' + m.email + ' : ' + (STATUS[a[0]] || a[0]) + '.')
          }))
        })
        actions.appendChild(button('Appareils', function () { showDevices(m, row) }))
        row.appendChild(actions)
        body.appendChild(labelled(row, ['', 'Inscrit', 'Dernière connexion', 'Formule', 'Licence', 'Appareils', 'Dessins', '']))
      })
  }

  function showDevices(member, row) {
    var next = row.nextSibling
    if (next && next.getAttribute && next.getAttribute('data-devices') === member.user_id) { next.remove(); return }
    S.rpc('admin_member_devices', { p_user: member.user_id }).then(function (rows) {
      var line = el('tr')
      line.setAttribute('data-devices', member.user_id)
      var cell = el('td')
      cell.colSpan = 8
      var ul = el('ul', undefined, 'device-list')
      if (!rows || rows.length === 0) ul.appendChild(el('li', 'Aucun appareil.'))
      ;(rows || []).forEach(function (d) {
        var li = el('li', (d.name || 'Appareil') + ' — ' + (d.platform || '?') + ' — vu ' + day(d.last_seen) +
          (d.revoked_at ? ' — RÉVOQUÉ' : ''))
        li.appendChild(button(d.revoked_at ? 'Rétablir' : 'Révoquer', function () {
          if (!window.confirm((d.revoked_at ? 'Rétablir' : 'Révoquer') + ' cet appareil ?')) return
          act(S.rpc('admin_set_device', { p_user: member.user_id, p_device: d.device_id, p_revoked: !d.revoked_at }),
            'Appareil ' + (d.revoked_at ? 'rétabli.' : 'révoqué.'))
        }))
        ul.appendChild(li)
      })
      cell.appendChild(ul)
      line.appendChild(cell)
      row.parentNode.insertBefore(line, row.nextSibling)
    }, function (e) { say(admin, e.message, false) })
  }

  function drawPlans() {
    var body = field('plans')
    body.textContent = ''
    plans.forEach(function (p) {
      var row = el('tr')
      row.appendChild(el('td', p.label))
      var enabled = document.createElement('input')
      enabled.type = 'checkbox'
      enabled.checked = p.enabled
      enabled.setAttribute('aria-label', 'Formule ' + p.label + ' ouverte')
      var cells = [enabled]
      ;[['max_devices', 1, 50], ['max_online_drawings', 0, 1000000], ['offline_days', 1, 365]].forEach(function (f) {
        var input = document.createElement('input')
        input.type = 'number'
        input.min = String(f[1])
        input.max = String(f[2])
        input.value = String(p[f[0]])
        input.setAttribute('aria-label', f[0] + ' ' + p.label)
        input.dataset.key = f[0]
        cells.push(input)
      })
      cells.forEach(function (c) { var td = el('td'); td.appendChild(c); row.appendChild(td) })
      var save = el('td')
      save.appendChild(button('Enregistrer', function () {
        var v = {}
        cells.slice(1).forEach(function (c) { v[c.dataset.key] = Number(c.value) })
        act(S.rpc('admin_set_plan', {
          p_plan: p.id, p_enabled: enabled.checked, p_max_devices: v.max_devices,
          p_max_online_drawings: v.max_online_drawings, p_offline_days: v.offline_days,
        }), 'Formule ' + p.label + ' enregistrée.')
      }))
      row.appendChild(save)
      body.appendChild(labelled(row, ['', 'Ouverte', 'Appareils', 'Dessins en ligne', 'Jours hors ligne', '']))
    })
  }

  var google = form.querySelector('[data-action="google"]')
  if (google) {
    google.addEventListener('click', function () {
      google.disabled = true
      S.signInWithGoogle('administration.html').catch(function (e) {
        google.disabled = false
        say(form, e.message, false)
      })
    })
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault()
    var email = form.email.value.trim()
    var password = form.password.value
    form.password.value = ''
    S.signIn(email, password).then(start, function (e) { say(form, e.message, false) })
  })
  admin.addEventListener('click', function (event) {
    var action = event.target && event.target.getAttribute && event.target.getAttribute('data-action')
    if (action === 'sign-out') { S.signOut(); form.hidden = false; admin.hidden = true }
    if (action === 'refresh') load()
  })
  document.getElementById('filtre').addEventListener('input', drawMembers)

  // Retour de Google (?code=…) : session enregistrée, puis la base vérifie le rôle.
  S.finishGoogle().then(start, function (e) { say(form, e.message, false); start() })
})()
