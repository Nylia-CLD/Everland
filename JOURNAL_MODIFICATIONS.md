# Journal des modifications — Petite Île à Deux

Ce fichier dit ce qui a été modifié, ajouté ou amélioré, et où en est le projet, pour qu'une autre IA puisse reprendre.
Rappel : les 2 HTML à la racine sont la version de référence (le source du .zip est plus ancien).

## 21/12 — Pêche à jauge et poisson qui saute
- Fichiers : `Petite Ile a Deux - jeu.html` et `Petite Ile a Deux - TEST.html` (code du jeu, classe principale, près de `cast()` / `reel()` / `updateFishing()`).
- Script qui applique le changement : `conception/retours/peche_jauge.py` (lancer depuis la racine ; ne fait rien si le marqueur `/*pecheJauge*/` est déjà présent). Il contient le code lisible et commenté.
- Fonctionnement :
  - `action()` appelle maintenant `pecheAction()` pendant la pêche. Si ça mord (`state "bite"`), Espace lance `pecheJauge()` au lieu d'attraper tout de suite.
  - État `"fight"` : `updateFishing` appelle `pecheTick()`. Zone verte qui se déplace (cible au hasard, avec élan), hameçon qui va à droite si on maintient Espace/E ou le pointeur, et retombe à gauche sinon. Jauge : se remplit dans le vert, se vide dehors. Pleine = capture, vide = état `"escaped"` (« le poisson s'est décroché »).
  - Difficulté `d` (0 à 1) selon `size` et `rare` du poisson : zone plus petite, poisson plus nerveux, jauge qui se vide plus vite.
  - Capture : `pecheSaut()` fait jaillir le vrai modèle du poisson (`s0`) de l'eau, en arc jusqu'à la main, avec gouttes, puis appelle `catchCritter` (pose « montrer » habituelle).
  - L'interface est un `div.pecheJ` ajouté au `body` (style inclus), retiré dans `reel()` (`e.fg.off()`), donc aussi quand on entre dans un bâtiment.
- Testé dans Chromium (sans GPU) : la jauge s'affiche, on gagne (poisson ajouté), on perd (poisson échappé), aucune erreur. Pas testé : ressenti de la difficulté au clavier réel, fluidité sur un vrai PC, écran tactile.
- À reporter dans le source TypeScript (`game/src/game/game.ts`) quand le source sera remis à jour.
