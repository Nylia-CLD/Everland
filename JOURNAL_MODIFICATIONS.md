# Journal des modifications — Petite Île à Deux

Ce fichier dit ce qui a été changé, où, et où en est le projet, pour qu'une autre IA puisse reprendre.
À mettre à jour après chaque changement.

## Où est la version à jour (important) — CHANGÉ le 21/12 à 5 h
- **Le code source à jour est maintenant dans `game/`** (Vite + TypeScript + three.js). Les 2 HTML à la racine sont **construits depuis ce source** :
  `cd game && npm install && npm run build && node scripts_single.mjs` (écrit les 2 HTML à la racine ; `OUT=/autre/dossier` pour écrire ailleurs).
- Ne plus modifier les HTML à la main ni par scripts de remplacement : modifier `game/src/`, puis reconstruire.
- Le `.zip` (19/12) est gardé tel quel comme archive, il est dépassé.
- Les anciens scripts `conception/retours/*.py` (dont corrections34.py) ne servent plus que d'historique : leur contenu est dans le source.

## 21/12 (5 h 45) — corrections de la revue du code (branche claude/project-thread-jpuch8)
Liste des problèmes : `/mnt/project-files/revue/revue-code-21-12.md` (projet). Fichiers touchés : game/src/game/game.ts, game/src/world/island.ts, game/src/world/interior.ts, game/src/core/net.ts, game/src/main.ts.
- `Game.bagRoom(ids)` : vérifie la place dans le sac avant de donner (mayorTalk, questMusee, questBoutique, parcelles, filet, pêche). `give` ne dépasse plus 30 par pile.
- `Island.canBuild` : les cases du bâtiment ignoré ne sont libérées qu'autour de canBuild0 (try/finally) ; `removeBuilding` retire campArea et nettoie `flags`.
- `Net` : cache `known` (JSON de la dernière valeur appliquée) → onEdit seulement si la valeur change ; `save` envoie toujours la dernière sauvegarde (minuterie).
- `Game.mergeShared` : fusion de l'état partagé reçu (musée, upgrades, animals, names, love, quêtes) ; si la fusion diffère, on renvoie.
- `Island.setObj` : rien n'est recréé si l'objet n'a pas changé (et reste visible).
- Perf : `updateDecoGhost` déplace l'aperçu tant que le modèle est le même ; `updateLamps` garde 8 PointLight visibles (les plus proches) ; `drop` et `nearest` utilisent des index.
- Grille : rayons de collision arbre/rocher/buisson = 0,5 ; touche H → `toggleGrid` (quadrillage du terrain, s'éteint en quittant construction/aménagement).
- Maisons des joueurs 10×10 / 15×15 (`houseInterior`), `cellSnap` pour poser les meubles au centre d'une case, rotation par quarts de tour.
- `questSummary`, rappels courts des petits boulots (`jobask`), « Je m'en occupe » une fois par jour, rochers rééquilibrés, messages de la pelle/hache.
- `checkNewDay`, `critterTimeCheck`, blur/visibilitychange/pagehide, TEST_V = __ILE_V__.
- `canStand` : pente ≤ 0,9 autorisée si aucune falaise ni changement de niveau autour (fin des fausses pentes).
- `updateSilhouette` : copie des maillages du personnage en MeshBasicMaterial GreaterDepth, renderOrder 999 (personnage 1000).
Vérifié (Chromium sans écran, île TEST) : démarrage sans erreur JS, canBuild remet bien les cases, intérieur 15×15 (maison agrandie), silhouette visible derrière la mairie.
Pas vérifié : partie à deux, jeu à la main, performances sur son PC, île normale (10×10).

## 21/12 (5 h) — report complet HTML → code source
- Méthode : le source du zip reconstruit donne un code compilé aligné à ~97 % avec celui du HTML. Chaque fonction qui différait (99 modifiées, 37 ajoutées)
  a été reprise depuis le HTML, avec les noms d'origine retrouvés grâce à la carte des sources (sourcemap), puis remise dans le bon fichier .ts.
  Les morceaux non typés venant du HTML portent des `as any` et les classes Game/Island ont `[key: string]: any` : c'est voulu, pour compiler sans changer le comportement.
- Ajouté aussi : les 2 blocs de style du HTML (style.css), le nouveau modèle skel.glb, mes corrections du 21/12 (game/src/game/pickups.js + code TS),
  l'aperçu des plans de construction (PR 1, méthodes *35 dans game.ts, rampDeco35 dans island.ts), la pêche à jauge (PR 2, méthodes peche* dans game.ts),
  les animations d'outils (PR 3, `animations/anim_outils.js` importé tel quel par main.ts).
- Vérifié : `tsc` sans erreur, build OK ; HTML reconstruit comparé à l'ancien sur l'île TEST : même image de départ (0,001 % de pixels différents), mêmes bâtiments,
  mêmes intérieurs (aéroport 648 objets, musée 5592), objets de déco ajoutés identiques (grande roue, four, clôtures, manège…), aucune erreur JS ;
  notifications x1/x2, chute des fruits, carte de collisions, aperçu de rampe, jauge de pêche et animations d'outils actifs.
- Pas vérifié : partie à deux, jeu à la main sur son PC.

## 21/12 — collisions, chutes, objets flottants, notifications (lot « corrections34 »)
Fichiers : `conception/retours/corrections34.py` (remplacements dans le code du jeu + injection), `corrections34.js` (nouveau module), `corrections34.css` (styles).
Le script s'applique aux 2 HTML, vérifie chaque remplacement et refuse de tourner deux fois (marqueur `/*corr34*/`).
Pour le tester sur des copies : `ILE_DIR=/dossier/des/copies python3 conception/retours/corrections34.py`.

1. **Notifications de ramassage** (bas droite, sans fond) : `window.__ilePickup(id, n)` appelé par `give()` (tout ce qui entre dans le sac) et pour les Poufs.
   Icône 3D de l'objet (même vignette que le sac), « xN », nom. Même objet ramassé dans les 3,6 s : la ligne passe de x1 à x2. 5 lignes au plus.
   Les alertes en haut qui répétaient le ramassage sont supprimées (bois, bambou, fleurs, herbes, légumes, baies, souche, buissons, objets au sol, sacs de Poufs).
   Les autres alertes : plus petites, plus de variante « grosse », émoji de début retiré. Rien ne s'affiche pendant la préparation de l'île (3 s après le début).
2. **Chute des fruits** : `dropFruits` prend les vrais fruits accrochés à l'arbre ; chacun tombe depuis sa place (gravité 9,8), rebondit 2-3 fois, puis roule jusqu'à sa case.
   On récolte autant de fruits qu'il y en avait dans l'arbre (3 à 8 ; arbre à Poufs : toujours 3). Chez l'autre joueur, les fruits tombent aussi (`__ileFruitFall`).
   Tous les objets qui tombent (branches, minerais des rochers…) suivent la même gravité (`__ileDropStep`) ; les cadeaux du ballon gardent leur descente lente.
3. **Collisions dehors** : carte de collisions 2D au 10 cm (`__ileBlk`) calculée à partir des vrais modèles 3D : tout ce qui est entre 0,22 m et 1,35 m au-dessus du sol
   (murs, murets du parvis, piliers, étals, jardinières, clôture du camping, phare, gros rochers « Granit du cap »…), élargie de la taille du corps (0,28 m).
   Exceptions : devant chaque porte (pour pouvoir entrer), pontons et ponts (gardent leurs règles), arbres/rochers/buissons/objets posés (gardent leurs collisions).
   Recalculée quand un bâtiment est posé, déplacé, rénové ou quand le camping change (~0,25 s sur la machine de test). Si on se retrouve dedans, on peut toujours en sortir.
   Aussi : marge autour des objets posés 0,23 → 0,28 m ; meubles d'intérieur 0,22 → 0,27 m ; les buissons à baies sont solides.
4. **Objets flottants** : scan automatique de l'île TEST (point le plus bas de chaque objet comparé au sol) : 0 objet dehors qui flotte. Intérieurs regardés en capture : rien de visible.

Vérifié (Chromium sans écran, île TEST) : démarrage des 2 HTML sans erreur, chute des fruits image par image, notifications x1 → x2,
marche contre le muret du musée, l'étal de la boutique et une porte de maison (mêmes arrêts que la version d'avant aux portes).
Pas vérifié : entrée dans les bâtiments en vrai (le test sans écran tourne trop lentement pour la poussée de porte de 1,25 s, déjà vrai avant),
jeu à deux, performance sur son PC.

## Où en est le projet
- Voir `TODO.md` (section « Message du 21/12 »). Reste : alertes à réécrire une par une, amélioration générale du jeu, bots testeurs (autre tâche).

### 21/12 — Échelle refaite et rotation R reportées dans game/src
- Désormais on modifie game/src (plus les HTML à la main). Report du lot 35 (3e partie) :
  - `world/island.ts` : `ladder35(hauteur)` (échelle en bois, barreaux tous les ~28 cm).
  - `game/game.ts` : `useLadder` utilise `ladder35` et n'en garde qu'une ; `grid35` gère l'angle `placing.rot35` ; `rotPlan35` (touche R / Maj+R, crans de 15°) ; bouts des rampes et ponts en biais arrondis aux coins de cases ; indice « R : tourner ».
- Reconstruit : `cd game && npm run build && node scripts_single.mjs`. Testé sur l'HTML TEST reconstruit : rampe à -30° construite, pont à 30°, échelle (7 barreaux) ; aucune erreur console. Les fichiers conception/retours/plans35.* ne servent plus (historique).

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
