# Test du jeu à deux (deux navigateurs)
1. Serveur de mise en relation local : `cd /tmp/sig && npm i peer@1.0.2 && node serveur-local.cjs` (port 9000)
2. Servir les HTML : `cd <dossier des HTML> && python3 -m http.server 8080`
3. `node duo.mjs` (Playwright) : une hôte, une invitée, 10 vérifications (île, présence, meubles, coffre, musée, reconnexion).
