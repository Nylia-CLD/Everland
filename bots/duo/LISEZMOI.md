# Test du jeu à deux (deux navigateurs)
1. Serveur de mise en relation local : `cd /tmp/sig && npm i peer@1.0.2 && node serveur-local.cjs` (port 9000)
2. Servir les HTML : `cd <dossier des HTML> && python3 -m http.server 8080`
3. `node duo.mjs` (Playwright) : une hôte, une invitée, 10 vérifications (île, présence, meubles, coffre, musée, reconnexion).
4. `node duo2.mjs` : horloge commune (l'invitée a 2 h 17 d'avance), objets tombés partagés, ramassage unique, liberté (menu, bâtiment).
   Petite fenêtre (480×320) obligatoire : deux jeux 3D sans carte graphique tournent à ~3 images/s.
5. `node duo3.mjs` : même case, même arbre, même maison en même temps (10.1).
6. `node duo4.mjs` : autorisations « Visite seulement » / « Peut modifier l'île » (10.4).
7. `node duo5.mjs` : même saison et même heure, voyage de l'invitée, coupure brutale et reconnexion avec ce que chacune a construit pendant la coupure (10.3).
   Journal détaillé de la connexion : `window.__duoLog = 1` avant le chargement.
8. `node duo6.mjs` : nouveautés du 22/12 à deux (lampe allumée/éteinte, rideaux, note de l'île, don au musée vu tout de suite).
9. `TOURS=6 node duo7.mjs` : longue partie (récolter, construire, coffre, musée, entrer/sortir, voyage, coupure) puis comparaison des deux îles, du musée, du coffre et des sacs (19/19, 6 min).
