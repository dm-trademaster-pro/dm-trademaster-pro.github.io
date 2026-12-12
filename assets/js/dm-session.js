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
