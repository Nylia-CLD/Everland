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
## 21/12 (5 h 30) — bugs du musée (branche claude/project-thread-5xw19h)
Fichiers : `game/src/world/interior.ts` (museumInterior), `game/src/game/game.ts` (updateCamera, donate, onEdit, nouvelle méthode refreshMuseum).
1. **Étage noir** : le mur sud de la galerie des fossiles (x 36 à 84) était entre la caméra et le joueur. Mur, piliers, barres et lampes de ce mur sont dans un groupe `I.southUp`, masqué quand la caméra regarde depuis le sud (même règle que `south33` en bas).
2. **Tableaux flottants** de la salle des statues (côté sud, z = 6,8, sans mur derrière) : rangés dans `I.southUp`, donc masqués de la même façon.
3. **Cloison x = 86** (fossiles / statues) : la caméra tournée la traversait. `updateCamera` limite la distance avant ce mur (comme les cloisons ±7 du bas).
4. **Dons** : `refreshMuseum()` reconstruit le musée en gardant le joueur et le conservateur ; appelée après `donate()` et quand un don de l'autre joueur arrive (`onEdit`, si le nombre de dons change).
5. **Étiquettes d'insectes** : côté allée pour les 2 rangées de terrariums, une place différente par insecte. **Papillons** : étiquettes décalées au-delà de 9.
6. **Terrariums** : barre haute/basse du fond à 0,035 (au lieu de 0,022, collée à la vitre).
Vérifié dans le HTML TEST (Playwright) : captures de l'étage, des statues, du jardin, des insectes ; don d'une sardine/bar → l'objet apparaît sans ressortir ; montée/descente de l'escalier au clavier ; aucune erreur JS.
Pas vérifié : à deux joueurs, sur vraie carte graphique (scintillement).
## 21/12 — Pêche : plus de temps pour réagir quand ça mord
- `game/src/game/game.ts` (état `bite` de la pêche) : la fenêtre pour appuyer sur Espace passe de 0,85 s à 1,5 s. Les bots testeurs la jugeaient trop courte.
- HTML reconstruits depuis `game/`. Pas testé à la main.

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
## 21/12 — Animations des outils et des récoltes (module « anim-outils »)
- Fichier : `animations/anim_outils.js` (tout le code, lisible et commenté), importé tel quel par `game/src/main.ts` : il est donc dans les 2 HTML construits (`cd game && npm run build && node scripts_single.mjs`).
- Principe : le module attend `window.__game` / `window.__Toy` puis enveloppe des méthodes (prototype du jeu, de l'île et de Toy). Il récupère les classes three.js sur les objets existants.
- Gestes (Toy.act/update) : `dig` (lever, planter avec le pied, levier, jeter la terre de côté), `chop` (grand élan, coup sec, rebond), `recoil`, `shoot`, `ladderPush`, `ladderPull`, grimper (boucle), saut à la perche (selon l'avancement), visée au lance-pierre. Ils bougent bras/corps/`toolSlot`, jamais le modèle de l'outil → les futurs modèles d'outils marcheront sans rien changer. Un modèle peut préciser `userData.tip`, `userData.forks`, `userData.band` (sinon déduits de sa boîte englobante).
- Pelle (`dig`) : le joueur se décale pour que la lame tombe dans le trou (bout de l'outil calculé), mottes et poussière, motte sur la lame jetée sur le tas. `island.applyEdit('hole:…')` : le trou grandit en 2 pelletées, et se rebouche en 2 temps (aussi quand c'est l'autre joueur qui creuse).
- Hache (`chop`, réécrite à l'identique des règles du jeu) : impact à 0,4 s, tronc qui oscille (quaternion autour du pied), copeaux, feuilles (couleurs d'automne, rien en hiver). Le bois et le bambou sont maintenant des objets qui TOMBENT au sol (`island.drop`, `fall=1`) au lieu d'aller directement dans le sac. Arbre abattu : une copie bascule, rebondit, disparaît dans la poussière, 2 bûches tombent.
- Rocher (`hitRock`) : éclats de pierre, poussière, le rocher s'écrase un peu ; l'objet part du cœur du rocher et grossit en sortant (`island.drop` enveloppé pendant 0,9 s).
- Perche (`usePole`) : élan, la perche (copie du modèle tenu) se plante dans l'eau avec éclaboussures, les mains tournent autour du point d'appui, atterrissage avec poussière. Déplacement piloté par `moveAnim.step` (`movePlayer` enveloppé).
- Échelle : pose animée (sort des mains, se déplie, se cale contre la falaise). Espace près de l'échelle (avec ou sans l'échelle en main) = grimper : on va au pied, on monte barreau par barreau face à l'échelle, on enjambe le bord ; arrivé, on se retourne et on REPREND l'échelle automatiquement (dans les deux sens). L'échelle posée n'est plus affichée en double dans la main. Texte d'aide adapté.
- Lance-pierre : pendant la visée, fourche droite, élastique tendu de la fourche à la main gauche avec la pierre dans la pochette ; au tir l'élastique claque et vibre, la pierre part de la pochette avec une traînée.
- Testé (Chromium sans GPU, île TEST, captures) : pelle, hache (coups + abattage), rocher, perche, échelle (pose, montée, reprise), lance-pierre. Aussi testé avec la version de la tâche collisions (chute des fruits) : compatible. Aucune erreur console.
- Pas testé : vrai PC avec carte graphique (fluidité), jeu à deux sur deux PC, écran tactile, toutes les hauteurs de falaise.

### 21/12 (suite) — reprise après son retour « pas assez beau, pas adapté à l'outil, je veux des GIF »
- Gestes recalculés sur la vraie forme des outils : un petit solveur (dans les tests) cherche l'angle du bras et de l'outil pour que la lame de la pelle entre dans le sol devant, et que le fer de la hache touche le tronc à hauteur de taille. Clés `dig` et `chop` refaites avec ces valeurs.
- Prise à deux mains : `gripLeft` / `reachLeft` orientent le bras gauche vers un point du manche (`grip` = fraction de la longueur, par geste : pelle 0,4, hache 0,18, filet 0,22, canne 0,12). Lance-pierre : la main gauche tient vraiment la pochette et tire vers la poitrine.
- Fondu d'entrée et de sortie de chaque geste (0,09 s / 0,16 s) : plus d'à-coup entre la marche et le geste.
- Nouveaux gestes : filet (`swing` : armé sur le côté, balayage, suivi), arrosoir (`water` : bras tendu, inclinaison, petit balayage), canne (`cast` : armé au-dessus de l'épaule, coup de fouet, finit dans la pose de pêche d'origine).
- GIF de contrôle : temps du jeu piloté image par image (performance.now, requestAnimationFrame et setTimeout remplacés pendant l'enregistrement), 30 images/s, interface masquée. Scripts de test non versionnés (dans /tmp) ; les GIF sont dans /mnt/project-files/animations/gif/.
- `animations/injecter.py` supprimé : le module est maintenant dans le source, il ne faut plus l'injecter dans les HTML.
