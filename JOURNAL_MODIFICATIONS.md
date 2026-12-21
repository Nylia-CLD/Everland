# Journal des modifications — Petite Île à Deux

Ce fichier dit ce qui a été changé, où, et où en est le projet, pour qu'une autre IA puisse reprendre.
À mettre à jour après chaque changement.

## 21/12 — bots testeurs automatiques (dossier `bots/`, branche `claude/project-thread-o6copi`)
Aucun fichier du jeu n'est modifié : les bots ouvrent les 2 HTML de la racine et jouent dessus.

- `bots/lancer.mjs` : lance N parties (Playwright, Chromium sans fenêtre, SwiftShader), plusieurs en parallèle.
  Île TEST (`- TEST.html`, on attend que le musée existe) ou île neuve (`- jeu.html`, création du personnage puis choix d'une île).
  Le dessin est coupé pendant la partie (`renderer.render` vide) et remis pour les captures des bugs.
- `bots/navigateur/bot.js` : le cerveau commun injecté dans la page. Joystick (`g.joy`, corrigé de `camYaw`), Action (`g.action()` / `ui.advance()`),
  dialogues (clic sur `.choices button`), marche avec contournement, détecteurs branchés sur `g.frame` (voir LISEZMOI), scan des objets de l'île.
  Il remplace `ui.toast` et `ui.say` par des espions (le message s'affiche toujours) pour compter les messages et les répliques.
- `bots/navigateur/profils.js` : 13 profils (banal, bucheron, fossiles, pecheur, insectes, perche, outils, batiments, dialogues, apparence, economie, aleatoire, absurde).
- `bots/profils-liste.mjs` : liste des profils, île par défaut, durée (banal ×2).
- `bots/rapport.mjs` : regroupe les parties → `RAPPORT.md` (bugs classés, erreurs JS, regard de joueur, récit d'une partie banale, mesures) + `resume.json`.
- Mode d'emploi : `bots/LISEZMOI.md`.

Points à savoir :
- Le jeu utilise de vraies horloges (setTimeout, performance.now) : une partie de bot dure le temps réel. ~50 parties de 5 min par heure sur 4 cœurs.
- Le chargement d'un HTML de 36 Mo prend ~10 s par partie.
- Les intérieurs sont autour de `INT_ORIGIN = (3000, 0, 3000)` ; la porte est vers +z.
- `occ` de l'île : 1 = arbre/rocher/buisson/clôture/plante, 2 = pont, 3 = emprise de bâtiment, 4 = objet posé.
- Si les fonctions du jeu changent (ex. mini-jeu de pêche à jauge d'une autre branche), adapter `A.pecher` dans profils.js.
- L'autre branche « collisions » ajoute une carte de collisions `__ileBlk` : `B.blockCause` ne la connaît pas encore (le blocage sera classé « rien (le jeu dit libre) »).

Où en est le projet : le système marche (3 séries d'essai + 1 série de 26 parties, 0 plantage du lanceur). Le rapport de la série 1 est dans
`bots/rapports/2026-12-21-serie1/RAPPORT.md`. Les problèmes trouvés n'ont pas encore été corrigés (ce lot ne touche pas au jeu).
