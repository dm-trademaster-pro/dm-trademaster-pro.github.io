// DM TradeMaster Pro — page « Télécharger » (phase 10, D52 complément).
// Le bouton n'apparaît qu'après la connexion au compte DM (parcours clair) ; la vraie protection
// est le compte et la licence, vérifiés par le logiciel lui-même au premier lancement.
// La dernière version est lue dans le dépôt PUBLIC des installateurs (GitHub Releases) : numéro,
// date, taille, empreinte SHA-256 (écrite dans les notes de version). Aucune clé ici.
(function () {
  'use strict'

  var S = window.DMSession
  var RELEASES = 'https://api.github.com/repos/dm-trademaster-pro/dm-trademaster-pro-releases/releases?per_page=10'
  var PAGE = 'https://github.com/dm-trademaster-pro/dm-trademaster-pro-releases/releases'
  var signedOut = document.getElementById('hors-connexion')
  var space = document.getElementById('telechargement')
  if (!S || !signedOut || !space) return

  function field(name) { return space.querySelector('[data-field="' + name + '"]') }
  function say(text) {
    var box = space.querySelector('[data-message]')
    box.textContent = text
    box.className = 'form-message is-error'
  }

  function installer(release) {
    var assets = release.assets || []
    for (var i = 0; i < assets.length; i++) {
      if (/^DM-TRADEMASTER-PRO-Setup-.*\.exe$/.test(assets[i].name)) return assets[i]
    }
    return null
  }

  function show(release) {
    var asset = installer(release)
    if (!asset) { say('Aucun installateur publié pour le moment.'); return }
    var hash = /\b[0-9a-f]{64}\b/i.exec(release.body || '')
    field('version').textContent = String(release.tag_name || '').replace(/^v/, '') +
      (release.prerelease ? ' (préversion de test)' : '')
    field('date').textContent = new Date(release.published_at).toLocaleDateString('fr-FR', { dateStyle: 'long' })
    field('size').textContent = (asset.size / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' Mo'
    field('sha').textContent = hash ? hash[0].toLowerCase() : 'voir les notes de version'
    field('name').textContent = asset.name
    var link = field('download')
    link.href = asset.browser_download_url
    link.hidden = false
    field('details').hidden = false
  }

  function latest() {
    return fetch(RELEASES, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (response) {
        if (!response.ok) throw new Error(String(response.status))
        return response.json()
      })
      .then(function (list) {
        var found = (list || []).filter(function (r) { return !r.draft && installer(r) })[0]
        if (!found) { say('Aucun installateur publié pour le moment.'); return }
        show(found)
      })
      .catch(function () {
        say('La liste des versions est momentanément indisponible. Ouvrez directement la page des versions : ' + PAGE)
      })
  }

  S.current().then(function (session) {
    signedOut.hidden = !!session
    space.hidden = !session
    if (session) {
      field('email').textContent = session.email || ''
      latest()
    }
  }, function () {
    signedOut.hidden = false
    space.hidden = true
  })
})()
