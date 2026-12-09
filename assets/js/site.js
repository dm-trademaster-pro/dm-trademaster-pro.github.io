// DM TradeMaster Pro — site vitrine : langue FR/EN, menu, apparitions, adresses de contact.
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
})()
