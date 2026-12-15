// DM TradeMaster Pro — site vitrine : langue FR/EN, menu, apparitions, adresses de contact,
// œil des champs mot de passe, lien « Administration » pour les administrateurs, menu du compte
// avec le choix de l'apparence (mode clair, mode sombre, système : voir theme.js).
// Aucune bibliothèque externe.
(function () {
  'use strict'
  var root = document.documentElement
  root.classList.remove('no-js')
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  /* ------------------------------------------------------------------ langue */
  var EN = window.DM_EN || {}
  var originals = {}
  var current = 'fr' // langue du HTML d'origine
  function applyLang(lang) {
    root.lang = lang
    // Rien à réécrire si la langue ne change pas (premier affichage en français) : réécrire
    // tous les textes forcerait le navigateur à recalculer toute la page.
    if (lang === current) { markLang(lang); return }
    current = lang
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n')
      if (!(key in originals)) originals[key] = el.innerHTML
      el.innerHTML = lang === 'en' && EN[key] ? EN[key] : originals[key]
    })
    document.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var parts = pair.split(':')
        var attr = parts[0]
        var key = parts[1]
        var store = 'attr:' + key
        if (!(store in originals)) originals[store] = el.getAttribute(attr)
        el.setAttribute(attr, lang === 'en' && EN[key] ? EN[key] : originals[store])
      })
    })
    var titleKey = document.body.getAttribute('data-title-key')
    if (titleKey) {
      if (!('title' in originals)) originals.title = document.title
      document.title = lang === 'en' && EN[titleKey] ? EN[titleKey] : originals.title
    }
    markLang(lang)
  }
  function markLang(lang) {
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang))
    })
    try { localStorage.setItem('dm-site-lang', lang) } catch (e) { /* stockage indisponible */ }
    labelEyes()
    if (typeof labelAccountMenu === 'function') labelAccountMenu()
  }
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { applyLang(b.getAttribute('data-lang')) })
  })
  var saved = null
  try { saved = localStorage.getItem('dm-site-lang') } catch (e) { saved = null }
  var param = new URLSearchParams(location.search).get('lang')
  applyLang(param === 'en' || param === 'fr' ? param : saved === 'en' ? 'en' : 'fr')

  /* ------------------------------------------------------------------ menu, en-tête */
  var toggle = document.querySelector('.menu-toggle')
  var links = document.querySelector('.nav-links')
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('is-open')
      toggle.setAttribute('aria-expanded', String(open))
    })
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) { links.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false') }
    })
  }
  function closeNavMenu() {
    if (toggle && links) { links.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false') }
  }
  var header = document.querySelector('.site-header')
  function onScroll() { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8) }
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()

  /* ------------------------------------------------------------------ apparitions */
  var reveals = document.querySelectorAll('.reveal')
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target) }
      })
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
    reveals.forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el) })
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible') })
  }
  document.querySelectorAll('.card').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect()
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%')
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%')
    })
  })
  var year = document.querySelector('[data-year]')
  if (year) year.textContent = String(new Date().getFullYear())

  // Adresse de contact assemblée à l'affichage : elle n'apparaît jamais en clair dans le code de
  // la page, ce qui la protège de la collecte automatique par les robots de spam.
  document.querySelectorAll('a.mail[data-user][data-domain]').forEach(function (link) {
    var address = link.getAttribute('data-user') + '@' + link.getAttribute('data-domain')
    if (!link.hasAttribute('data-keep-text')) link.textContent = address
    link.setAttribute('href', 'mailto:' + address)
  })

  /* ------------------------------------------------------------------ œil des mots de passe */
  // Chaque champ mot de passe reçoit un bouton « œil » pour afficher ou masquer ce qui est tapé
  // (création, saisie, nouveau mot de passe). Le champ redevient masqué à l'envoi du formulaire.
  function labelEyes() {
    var en = root.lang === 'en'
    document.querySelectorAll('.pw-toggle').forEach(function (b) {
      var shown = b.getAttribute('aria-pressed') === 'true'
      b.setAttribute('aria-label', shown
        ? (en ? 'Hide password' : 'Masquer le mot de passe')
        : (en ? 'Show password' : 'Afficher le mot de passe'))
      b.title = b.getAttribute('aria-label')
    })
  }
  var SVG = 'http://www.w3.org/2000/svg'
  function eyeIcon() {
    var svg = document.createElementNS(SVG, 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('width', '20')
    svg.setAttribute('height', '20')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('focusable', 'false')
    var eye = document.createElementNS(SVG, 'path')
    eye.setAttribute('d', 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z')
    var pupil = document.createElementNS(SVG, 'circle')
    pupil.setAttribute('cx', '12')
    pupil.setAttribute('cy', '12')
    pupil.setAttribute('r', '3')
    var slash = document.createElementNS(SVG, 'path')
    slash.setAttribute('d', 'M4 4l16 16')
    slash.setAttribute('class', 'pw-slash')
    ;[eye, pupil, slash].forEach(function (n) { svg.appendChild(n) })
    return svg
  }
  function hidePasswords(scope) {
    scope.querySelectorAll('.pw-toggle[aria-pressed="true"]').forEach(function (b) {
      var input = b.parentNode.querySelector('input')
      if (input) input.type = 'password'
      b.setAttribute('aria-pressed', 'false')
    })
    labelEyes()
  }
  document.querySelectorAll('input[type="password"]').forEach(function (input) {
    if (input.closest('.pw-field')) return
    var wrap = document.createElement('span')
    wrap.className = 'pw-field'
    input.parentNode.insertBefore(wrap, input)
    wrap.appendChild(input)
    input.classList.add('pw-input')
    var button = document.createElement('button')
    button.type = 'button'
    button.className = 'pw-toggle'
    button.setAttribute('aria-pressed', 'false')
    if (input.id) button.setAttribute('aria-controls', input.id)
    button.appendChild(eyeIcon())
    // Garder le curseur dans le champ : le bouton ne lui vole pas le focus à la souris.
    button.addEventListener('mousedown', function (e) { e.preventDefault() })
    button.addEventListener('click', function () {
      var show = input.type === 'password'
      var start = input.selectionStart
      var end = input.selectionEnd
      input.type = show ? 'text' : 'password'
      button.setAttribute('aria-pressed', String(show))
      labelEyes()
      if (document.activeElement === input && start !== null) {
        try { input.setSelectionRange(start, end) } catch (e) { /* type sans sélection */ }
      }
    })
    wrap.appendChild(button)
    var form = input.form
    if (form && !form.hasAttribute('data-pw-watch')) {
      form.setAttribute('data-pw-watch', '')
      form.addEventListener('submit', function () { hidePasswords(form) }, true)
      form.addEventListener('reset', function () { hidePasswords(form) })
    }
  })
  labelEyes()

  /* ------------------------------------------------------------------ accès administrateur */
  // Lien « Administration » dans l'en-tête, montré seulement si la session de l'onglet a été
  // reconnue comme administrateur par la base (DMSession.checkAdmin). Ce n'est qu'un raccourci :
  // la page d'administration et chaque fonction de la base revérifient le rôle à chaque appel.
  function isAdmin() {
    try {
      var s = JSON.parse(sessionStorage.getItem('dm-session') || 'null')
      return !!(s && s.admin === true)
    } catch (e) { return false }
  }
  function adminLink() {
    var nav = document.querySelector('.nav-links')
    if (!nav) return
    var item = nav.querySelector('[data-admin-link]')
    var here = /administration\.html$/.test(location.pathname)
    if (!isAdmin() || here) { if (item) item.remove(); return }
    if (item) return
    item = document.createElement('li')
    item.setAttribute('data-admin-link', '')
    var a = document.createElement('a')
    a.href = 'administration.html'
    a.textContent = 'Administration'
    item.appendChild(a)
    var before = nav.querySelector('.nav-cta') || nav.querySelector('.lang-item')
    nav.insertBefore(item, before)
  }
  window.addEventListener('dm-session', adminLink)
  adminLink()
  /* ------------------------------------------------------------------ menu du compte */
  // Icône en haut à droite de chaque page : e-mail du compte connecté (lu dans la session de
  // l'onglet, aucune requête), « Mon compte », « Apparence » (mode clair, mode sombre, système),
  // puis « Se déconnecter » ou « Se connecter » / « Créer un compte ».
  var TEXT = {
    fr: {
      open: 'Menu du compte', guest: 'Non connecté', guestHint: 'Connectez-vous pour retrouver votre compte DM',
      account: 'Mon compte', appearance: 'Apparence', light: 'Mode clair', dark: 'Mode sombre', system: 'Système',
      signIn: 'Se connecter', signUp: 'Créer un compte', signOut: 'Se déconnecter',
    },
    en: {
      open: 'Account menu', guest: 'Not signed in', guestHint: 'Sign in to find your DM account',
      account: 'My account', appearance: 'Appearance', light: 'Light mode', dark: 'Dark mode', system: 'System',
      signIn: 'Sign in', signUp: 'Create an account', signOut: 'Sign out',
    },
  }
  var ICONS = {
    user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21c.8-4 4-6 8-6s7.2 2 8 6'],
    chev: ['M9 6l6 6-6 6'],
    tick: ['M5 12.5l4.5 4.5L19 7.5'],
  }
  function icon(name, cls) {
    var svg = document.createElementNS(SVG, 'svg')
    svg.setAttribute('viewBox', '0 0 24 24')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('focusable', 'false')
    if (cls) svg.setAttribute('class', cls)
    ICONS[name].forEach(function (d) {
      var path = document.createElementNS(SVG, 'path')
      path.setAttribute('d', d)
      svg.appendChild(path)
    })
    return svg
  }
  function el(tag, attrs, text) {
    var node = document.createElement(tag)
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]) })
    if (text) node.textContent = text
    return node
  }
  function session() {
    try { return JSON.parse(sessionStorage.getItem('dm-session') || 'null') } catch (e) { return null }
  }
  function t(key) { return (TEXT[root.lang === 'en' ? 'en' : 'fr'])[key] }

  // Adresse de base du site, tirée de celle de ce script : les liens du menu marchent aussi
  // depuis la page 404, qui peut s'afficher à n'importe quelle adresse.
  var here = document.currentScript && document.currentScript.src
  var base = here ? new URL('../../', here).href : ''
  var nav = document.querySelector('.site-header .nav')
  var accountBox = null
  var accountBtn = null
  var accountPanel = null
  var appearanceBtn = null
  var appearanceSub = null

  function labelAccountMenu() {
    if (!accountBox) return
    accountBtn.setAttribute('aria-label', t('open'))
    accountBtn.title = t('open')
    accountBox.querySelectorAll('[data-label]').forEach(function (node) {
      node.firstChild.nodeValue = t(node.getAttribute('data-label'))
    })
  }
  function markTheme() {
    if (!appearanceSub || !window.DMTheme) return
    var choice = window.DMTheme.get()
    appearanceSub.querySelectorAll('[data-theme-option]').forEach(function (b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-theme-option') === choice))
    })
  }
  function item(tag, label, attrs) {
    var node = el(tag, attrs)
    node.className = 'account-item' + (attrs && attrs['data-class'] ? ' ' + attrs['data-class'] : '')
    node.removeAttribute('data-class')
    var span = el('span', { 'data-label': label })
    span.appendChild(document.createTextNode(t(label)))
    node.appendChild(span)
    return node
  }
  function fillPanel() {
    while (accountPanel.firstChild) accountPanel.removeChild(accountPanel.firstChild)
    var s = session()
    var head = el('li', { role: 'none', class: 'account-email' })
    if (s && s.email) {
      head.textContent = s.email
    } else {
      var guest = el('span', { 'data-label': 'guest' })
      guest.appendChild(document.createTextNode(t('guest')))
      var hint = el('small', { 'data-label': 'guestHint' })
      hint.appendChild(document.createTextNode(t('guestHint')))
      head.appendChild(guest)
      head.appendChild(hint)
    }
    accountPanel.appendChild(head)
    accountPanel.appendChild(el('li', { role: 'separator', class: 'account-sep' }))

    var li = el('li', { role: 'none' })
    li.appendChild(item('a', 'account', { role: 'menuitem', href: base + 'mon-compte.html' }))
    accountPanel.appendChild(li)

    // Apparence : sous-menu à trois choix (un seul coché).
    var app = el('li', { role: 'none', class: 'account-appearance' })
    appearanceBtn = item('button', 'appearance', {
      type: 'button', role: 'menuitem', 'aria-haspopup': 'menu', 'aria-expanded': 'false',
      'aria-controls': 'menu-apparence',
    })
    appearanceBtn.appendChild(icon('chev', 'chev'))
    appearanceSub = el('ul', { role: 'menu', id: 'menu-apparence', class: 'account-sub', hidden: '' })
    ;['light', 'dark', 'system'].forEach(function (choice) {
      var opt = el('li', { role: 'none' })
      var b = item('button', choice, { type: 'button', role: 'menuitemradio', 'data-theme-option': choice, 'aria-checked': 'false' })
      b.appendChild(icon('tick', 'tick'))
      opt.appendChild(b)
      appearanceSub.appendChild(opt)
    })
    app.appendChild(appearanceBtn)
    app.appendChild(appearanceSub)
    accountPanel.appendChild(app)
    markTheme()

    accountPanel.appendChild(el('li', { role: 'separator', class: 'account-sep' }))
    var end = el('li', { role: 'none' })
    if (s && s.access) {
      end.appendChild(item('button', 'signOut', { type: 'button', role: 'menuitem', 'data-action': 'sign-out', 'data-class': 'is-danger' }))
    } else {
      end.appendChild(item('a', 'signIn', { role: 'menuitem', href: base + 'mon-compte.html' }))
      var up = el('li', { role: 'none' })
      up.appendChild(item('a', 'signUp', { role: 'menuitem', href: base + 'inscription.html' }))
      accountPanel.appendChild(end)
      end = up
    }
    accountPanel.appendChild(end)
  }
  function items() {
    return Array.prototype.filter.call(accountPanel.querySelectorAll('.account-item'), function (n) {
      return !n.closest('[hidden]')
    })
  }
  function openSub(open) {
    appearanceSub.hidden = !open
    appearanceBtn.setAttribute('aria-expanded', String(open))
  }
  function openAccount(open, focusFirst) {
    if (open) { closeNavMenu(); fillPanel() }
    accountPanel.hidden = !open
    accountBtn.setAttribute('aria-expanded', String(open))
    if (open && focusFirst) { var list = items(); if (list[0]) list[0].focus() }
  }
  function signOut() {
    // Les pages du compte chargent la session (dm-session.js) : déconnexion auprès du service DM.
    // Ailleurs, la page « Mon compte » fait la déconnexion à l'arrivée.
    if (window.DMSession && window.DMSession.signOut) {
      window.DMSession.signOut()
      location.reload()
    } else {
      location.href = base + 'mon-compte.html#deconnexion'
    }
  }

  if (nav) {
    accountBox = el('div', { class: 'account-menu' })
    accountBtn = el('button', { type: 'button', class: 'account-btn', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-controls': 'menu-compte' })
    accountBtn.appendChild(icon('user'))
    accountPanel = el('ul', { role: 'menu', id: 'menu-compte', class: 'account-panel', hidden: '' })
    accountBox.appendChild(accountBtn)
    accountBox.appendChild(accountPanel)
    nav.appendChild(accountBox)
    fillPanel()
    labelAccountMenu()

    accountBtn.addEventListener('click', function () { openAccount(accountPanel.hidden, false) })
    accountBtn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); openAccount(true, true) }
    })
    accountPanel.addEventListener('click', function (e) {
      var target = e.target.closest('.account-item')
      if (!target) return
      if (target === appearanceBtn) { openSub(appearanceSub.hidden); return }
      var choice = target.getAttribute('data-theme-option')
      if (choice) {
        if (window.DMTheme) window.DMTheme.set(choice)
        markTheme()
        return
      }
      if (target.getAttribute('data-action') === 'sign-out') { openAccount(false); signOut() }
    })
    accountPanel.addEventListener('keydown', function (e) {
      var list = items()
      var at = list.indexOf(document.activeElement)
      if (e.key === 'Escape') { e.preventDefault(); openAccount(false); accountBtn.focus() }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (list.length) list[(at + 1) % list.length].focus() }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (list.length) list[(at - 1 + list.length) % list.length].focus() }
      else if (e.key === 'ArrowRight' && document.activeElement === appearanceBtn) {
        e.preventDefault(); openSub(true); var first = appearanceSub.querySelector('.account-item'); if (first) first.focus()
      } else if (e.key === 'ArrowLeft' && appearanceSub.contains(document.activeElement)) {
        e.preventDefault(); openSub(false); appearanceBtn.focus()
      } else if (e.key === 'Tab') { openAccount(false) }
    })
    document.addEventListener('click', function (e) {
      if (!accountPanel.hidden && !accountBox.contains(e.target)) openAccount(false)
    })
    if (toggle) toggle.addEventListener('click', function () { if (!accountPanel.hidden) openAccount(false) })
    if (window.DMTheme) window.DMTheme.onChange(markTheme)
    // Connexion ou déconnexion dans la page (dm-session.js) : l'e-mail du menu suit.
    window.addEventListener('dm-session', function () { if (!accountPanel.hidden) fillPanel() })
  }
})()
