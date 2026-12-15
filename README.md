# DM TradeMaster Pro — site vitrine

Site statique (HTML, CSS, JavaScript) présentant le logiciel DM TradeMaster Pro, en développement pour la communauté DM. Hébergé par GitHub Pages : https://dm-trademaster-pro.github.io/

- Application Android : l'APK signée est servie par le site lui-même (`assets/apk/`, n'expire pas) ; l'installateur Windows vient des publications du dépôt public `dm-trademaster-pro-releases`.
- Liste des versions : `versions.json` (dernière version Windows et Android). Le logiciel Windows et l'application Android la lisent pour annoncer une mise à jour et l'autre version ; **à mettre à jour à chaque nouvelle version** (pour Android, `version` et `code` = versionName et versionCode de l'APK).
- Police Inter : SIL Open Font License 1.1 (`licences/inter-OFL-1.1.txt`).
- Icônes et graphique animé : dessins originaux.
- Captures : logiciel en développement, données de démonstration.
- Apparence : mode clair, mode sombre ou système (réglage de l'appareil, par défaut), au choix dans le menu du compte en haut à droite ; choix gardé dans le navigateur (`assets/js/theme.js`, chargé avant l'affichage).
- Sécurité : politique de sécurité du contenu (balise meta) sur chaque page, aucun script extérieur, aucun formulaire ; adresse de contact assemblée par `site.js` (jamais en clair dans le HTML).

© 2026 Abdel Nazir André KPEKPASSI, Bénin. Tous droits réservés.
