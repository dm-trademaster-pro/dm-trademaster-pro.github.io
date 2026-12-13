// DM TradeMaster Pro — site vitrine : langue FR/EN, menu, apparitions, adresses de contact,
// œil des champs mot de passe, lien « Administration » pour les administrateurs.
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
})()
