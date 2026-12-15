// DM TradeMaster Pro — apparence du site : mode clair, mode sombre ou système.
// Chargé dans <head>, avant l'affichage, pour que la page s'ouvre directement dans le bon thème
// (pas d'éclair blanc ou noir). Le choix est gardé dans ce navigateur (localStorage) ;
// « Système » suit le réglage de l'appareil et change en direct quand ce réglage change.
// Le menu du compte (site.js) appelle window.DMTheme.set('light' | 'dark' | 'system').
(function () {
  'use strict'
  var KEY = 'dm-site-theme'
  var CHOICES = ['light', 'dark', 'system']
  var root = document.documentElement
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
  var listeners = []

  function stored() {
    var value = null
    try { value = localStorage.getItem(KEY) } catch (e) { value = null }
    return CHOICES.indexOf(value) >= 0 ? value : 'system'
  }
  var choice = stored()

  function resolve(c) {
    if (c === 'light' || c === 'dark') return c
    // Sans réglage lisible, le site garde son thème d'origine : sombre.
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  }

  function meta(name, content) {
    var tag = document.querySelector('meta[name="' + name + '"]')
    if (tag) tag.setAttribute('content', content)
  }

  function apply() {
    var theme = resolve(choice)
    root.setAttribute('data-theme', theme)
    root.setAttribute('data-theme-choice', choice)
    // Barre du navigateur sur téléphone et contrôles natifs (barres de défilement, champs).
    meta('theme-color', theme === 'light' ? '#f5f7fb' : '#00050d')
    meta('color-scheme', theme)
    listeners.forEach(function (fn) { try { fn(choice, theme) } catch (e) { /* écouteur fautif */ } })
  }

  function onSystemChange() { if (choice === 'system') apply() }
  if (media) {
    if (media.addEventListener) media.addEventListener('change', onSystemChange)
    else if (media.addListener) media.addListener(onSystemChange)
  }

  // Même choix dans tous les onglets ouverts du site.
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { choice = stored(); apply() }
  })

  window.DMTheme = {
    get: function () { return choice },
    resolved: function () { return resolve(choice) },
    set: function (c) {
      if (CHOICES.indexOf(c) < 0) return
      choice = c
      try {
        if (c === 'system') localStorage.removeItem(KEY)
        else localStorage.setItem(KEY, c)
      } catch (e) { /* stockage indisponible : le choix vaut pour cette page */ }
      apply()
    },
    onChange: function (fn) { listeners.push(fn) },
  }

  apply()
})()
