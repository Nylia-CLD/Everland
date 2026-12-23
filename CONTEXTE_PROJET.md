# CONTEXTE COMPLET — « Petite Île à Deux » (à lire en entier avant de toucher à quoi que ce soit)

> **Lire d'abord `DOSSIER_COMPLET.md`** : état du projet au 23/12, méthodes, travail en cours. Le présent fichier décrit surtout le jeu d'avant le 21/12.

Ce fichier sert à reprendre le projet depuis un autre compte Claude, sans rien perdre. Si on te dit « continue le projet », lis ce fichier, puis `TODO.md`, puis regarde `references/INDEX.jpg`, et reprends la liste là où elle s'est arrêtée.

---

## 1. Qui est l'utilisatrice, comment lui parler

- Elle est étudiante et se dit faible en maths. Elle crée des jeux web, et Lucas (son copain) utilise parfois son compte.
- Elle a un abonnement Claude Pro, donc des tokens limités. Elle a quand même dit plusieurs fois « ne fais pas attention aux tokens », parce que la qualité passe avant.
- **Réponds toujours en français**, simplement, sans jargon. Fais des messages courts et concrets : ce qui est fait, ce qui reste, ce qui n'a pas été vérifié.
- Elle **teste en jouant** et envoie des captures avec des remarques, souvent dictées à la voix (texte un peu oral, fautes de frappe). Relis bien chaque point : chaque phrase est une demande.
- Elle veut que tu **continues tout seul** (« fais-le tout seul, comme un grand ») et que tu lui montres des **planches** (images de modèles et captures en jeu). Elle dit ensuite ce qui ne va pas. Ne lui demande pas de tester à ta place.
- Elle se plaint quand tu **oublies des demandes** d'un message à l'autre. C'est pour ça qu'il y a `TODO.md` : mets-le à jour à chaque message, coche seulement ce qui est vérifié en capture.
- Elle juge **au visuel** : « pas beau », « on dirait pas X », « pas assez texturé », « des autocollants ». Elle veut du **réalisme**, beaucoup de **détails**, un style cosy un peu **médiéval** (pierre, briques, bois, fer forgé) et des **tailles réalistes** entre les objets (« un canapé ne doit pas être plus grand qu'un pont »).
- Elle a dessiné / fourni des **planches de référence** (dossier `references/`). Elle veut que le jeu **ressemble à ses images**. Ce qu'elle a dessiné n'est pas protégé. MAIS **ne reproduis jamais de personnages ni de logos de marque** présents sur certaines planches (Gyroïdes, feuille Nook, Tom Nook, Isabelle, Nookphone…) : invente un équivalent original.

### Préférences fermes déjà dites
- **Arbres : parfaits, NE PLUS Y TOUCHER** (`blender/trees3.py`, sapin « plumeau » compris).
- Lampadaires (G_lampadaire_*) : « magnifiques », à garder. Elle veut d'autres modèles en plus et un peu plus de lumière la nuit.
- Bancs de parc fer + bois (G_banc_fer_*) : aimés.
- Buissons BU_ (`blender/bushes.py`) : « hyper corrects ». Les sols à motifs : « plutôt bien ».
- Extérieur du musée : « magnifique ». Ponts de pierre : « magnifiques » (il restait à corriger : on passait à travers et l'arche était dans l'eau).
- **Pas de transparence** quand on passe derrière une maison ou un arbre (désactivé dans `fadeOccluders`).
- **Eau** : on ne va **jamais** dans les rivières. La mer n'est accessible **que si la combinaison de plongée est ÉQUIPÉE** (bouton dans la roue des outils), jamais automatiquement.
- Rien ne doit se poser dans l'eau, au bord de l'eau ou au bord d'une falaise. Les maisons ne tournent jamais (toujours droites). Dehors, les objets tournent par quarts de tour.
- Aucune mauvaise herbe sur les sols posés.
- On doit pouvoir s'asseoir (bancs, tables, canapés, fauteuils, tabourets) et s'allonger (lits) sans traverser le meuble.
- Les sauvegardes ne comptent pas (« on s'en fout des sauvegardes »).
- Le jeu **ne doit PAS être publié en ligne**. On doit seulement pouvoir y jouer **à 2 grâce à un lien privé**. Ne remets pas à jour le lien privé (artefact) sans lui demander. Pour l'instant, on lui livre les **2 fichiers HTML**.
- Outils gratuits uniquement (Blender en ligne de commande, Kenney CC0, etc.).
- Les animaux qui se baladent (vaches, lions… avec gamelles) sont **désactivés** pour l'instant (`ANIMALS_OFF`). Elle veut les revoir **beaucoup plus tard**.
- Sur son PC, d'autres conversations Claude utilisent Chrome : **ne ferme et ne bloque jamais** ses onglets.

---

## 2. Le jeu

Jeu cosy 3D dans le navigateur, façon « île de vacances » à 2 joueurs (elle et son copain). On construit l'île, on décore, on pêche, on attrape des insectes, il y a un musée, une boutique, une mairie, un camping, un aéroport et des habitants. La monnaie s'appelle les **Poufs** (symbole : étoile à 16 branches). Le cycle jour/nuit dure 60 minutes et les saisons suivent la vraie date.

### Livrables (à chaque étape)
- `/mnt/user-data/outputs/Petite Ile a Deux - jeu.html` : le jeu (un seul fichier, hors ligne).
- `/mnt/user-data/outputs/Petite Ile a Deux - TEST.html` : l'île TEST déjà terminée et décorée « en vraies conditions », avec beaucoup de Poufs et tout le musée rempli. C'est là qu'elle vérifie.
- `/mnt/user-data/outputs/planches/*.png` : les planches.
- On les produit avec : `cd game && npx tsc --noEmit && npx vite build && node scripts_single.mjs`.

### Pile technique
- Vite + TypeScript + three.js (r160), sans framework d'interface. Le code est dans `game/src`.
- Modèles faits dans **Blender en Python sans interface** (`pip install bpy`, version 5.3, lancé avec `python3 script.py`). Ils sont exportés en .glb dans `blender/out/`, compressés par `blender/pack.sh` (gltf-transform meshopt, installé dans `/tmp/gt` : `npm i @gltf-transform/cli`) vers `game/public/<set>.glb`.
- **Coordonnées** : dans Blender, z est en haut et l'avant est −y. Dans le jeu, y est en haut et l'avant est +z.
- Pour ajouter un jeu de modèles :
  1. l'ajouter à `blender/pack.sh` ;
  2. l'ajouter dans `SETS` de `src/world/models.ts` ;
  3. l'ajouter dans `sets` de `scripts_single.mjs`.
- Dans le jeu, on obtient un modèle avec `rawModel('NOM')`, ou `model('nom', opts)` pour les anciens jeux. `hasModel('NOM')` vérifie qu'il existe.

### Fichiers importants (`game/src`)
- `game/game.ts` : la boucle de jeu.
  - Déplacements : `tryMove` dehors (collisions avec les PNJ et l'autre joueur), `tryI` en intérieur. Pour sortir, il faut pousser vers la porte (`exitHold`).
  - Entrées dans les bâtiments : `enter(b)`. L'éclairage est dans `updateLight` et `updateLamps`.
  - Interactions : `action` → `interact` → `useStation` (ruche, lampe, siège).
  - Autres : s'asseoir (`useSeat` / `standUp`), île TEST (`setupTestWorld`), animations d'intérieur (`swim2` pour les poissons, `flutter` pour les papillons, `crawl` pour les insectes).
- `world/island.ts` : l'île.
  - Bâtiments : `makeBuilding`, avec `BSIZE` pour les emprises. Mairie et boutique sont réduites à la largeur du musée. Le camping a des niveaux (`camping:lvl` vaut 0, 1 ou 2) et `campReception()`.
  - Objets posés : `setObj`, avec animations des pièces nommées `jet_`, `water_`, `sway_`, `flame*_` et lampes `lamp_` (une PointLight dans la scène).
  - Ponts : `addBridge`, avec une hauteur de marche de `0,55·(1−u²)`.
  - Collisions : `canStand` (arbres, rochers, buissons, eau…). Pose d'objets : `canPlaceObj` (refuse l'eau, les falaises et les pentes).
  - Modifications partagées : `applyEdit` (`obj:`, `path:`, `bld:`, `lampoff:`, `camping:`…).
- `world/map.ts` : génération de l'île.
  - Niveaux, falaises, rivières, étangs. `cleanLevels` comble les petits plateaux, les langues, les couloirs et les **cuvettes enfermées**. `levelAt` utilise un bord net pour éviter les fausses pentes vers la plage.
  - Le script `/tmp/mt/slope.ts` repère les fausses pentes : on le compile avec esbuild et on le lance avec node (voir §5).
- `world/terrain.ts` : le sol.
  - Couleurs par sommet.
  - **Sols à motifs dans le shader** : attributs `pat` et `patc`, motifs 1 pavés, 2 briques, 3 dalles, 4 planches, 5 gravier, 6 chevrons, 7 pierre de taille.
  - Rivières et cascades (embouchure fondue dans la mer).
- `world/props.ts` : objets de base.
  - `PATHS` (12 sols), `bridge()` (modèle BR_pierre), `tent(color, lvl)`.
  - `fishMesh` → `realFish` (poissons peints, nageoires à rayons), `bugMesh`, `fossilMesh`.
- `world/deco.ts` : le catalogue d'objets à poser.
  - `OBJECTS` contient `GARDEN` (tous les G_*), avec `fitCells` (un objet ne dépasse jamais de ses cases).
  - `BEDS` et `flowerBed()` : parterres = bordure 3D + vraies fleurs du jeu.
  - Bâtiments : `townHall2`, `shopFront`, `playerHouse`, `mailbox` (petite maison), `flowerRow`, `shrub`.
  - `facadeSwap` : essai de façades recolorées, jugé PAS BEAU et désactivé. À refaire en vraie 3D.
- `world/interior.ts` : tous les intérieurs.
  - Mairie : plan de l'île dessiné d'après la vraie carte.
  - Boutique : 24×16 avec rayons, nouveautés à taille réelle, sachets de graines illustrés (`seedPacket`), vêtements en vraie silhouette (`garment`), table des accessoires en 3D.
  - Musée : hall, aquarium, insectes, volière extérieure, étage de 52 m (fossiles à gauche, statues à droite).
  - Autres : aéroport (tabourets collés au bar), réception du camping (meublée).
  - `woodify()` ajoute un veinage bois aux meubles bruns.
- `world/house2.ts` : **maisons en vraie 3D** (`house2(couleurToit, façade, graine)`) : murs texturés briques / bardage bois / pierre / crépi+colombages (textures canvas + bumpMap), chaînages, fenêtres à volets et jardinières, porte en planches, toit tuiles/ardoises, cheminée, perron, lanterne. `playerHouse()` l'appelle ; la façade vient d'`opts.facade` ou d'un hachage de l'id du bâtiment.
- `world/nature.ts` : arbres (Blender), buissons (`BU_`/`BUB_`), fleurs (`flowerClump(couleur, graine, espèce)`, espèces tulipe, rose, cosmos, pensée, anémone, lys, jacinthe, chrysanthème).
- `actors/toy.ts` : personnages (Toy).
  - Accessoires avec `addAccessory`. `fitHat` enfonce les chapeaux sur la tête et découpe des trous pour les oreilles. Le mouton garde son chapeau sur la laine.
  - Hérisson : piquants.
- `core/data.ts` : objets, poissons (`FISH`), insectes (`BUGS`), tenues, accessoires, outils, espèces, fleurs.
- `ui/ui.ts` : interface. Choix de l'île : 6 îles plus un bouton « D'autres îles ».
- `planche.ts` : outil de planches (voir §4).

### Blender (`blender/`)
- Bibliothèques :
  - `blib.py` : sphere, cyl, fuse, uv, bake, sel, reset ;
  - `bees.py` : mat, box, slab, paint, group ;
  - `bees2.py` : lathe avec couleurs par sommet.
- `trees3.py` (arbres finaux), `flowers.py`, `bushes.py` (même technique de feuilles en tuiles que les arbres), `bees2.py` (ruches, miel, étal), `museum_ext.py` (musée).
- `garden.py` : tous les G_*. Bancs, tables, lampadaires (dont triple, crosse, guirlande), lanternes, fontaines, clôtures, muret de pierres naturelles, haie feuillue, arche avec rosier, corde torsadée, bases de parterres, panneau Bienvenue, barbecues, feu de camp à 3 couches de flammes, tipi (tente jaune), tentes, nains, flamants, ponts.
- `bridge.py` : pont médiéval BR_pierre.
- `statues2.py` : **statues v2** (remplace statues.py) : vraies sculptures fondues (anatomie, visages, cheveux, drapés, ailes) — STA_david, venus, discobole, penseur, victoire, buste, louve (+ jumeaux), moai, olmeque, guerrier, nefertiti, dogu. Toutes dans la salle des statues de l'étage (liste `stat` dans museumInterior, via `wrapM`). Les visages restent simples : à affiner si elle le demande.
- `skel.py` : **squelettes de musée grandeur nature** (SKEL_trex 12 m, SKEL_tricera, SKEL_stego, SKEL_mammouth, SKEL_cerf mégacéros) : vertèbres une à une, côtes, bassin, membres, crânes avec orbites et dents, tiges de soutien. Jeu « skel ». Utilisés à l'étage du musée (via `wrapM()`), dans le hall (mammouth) et pour la statue du cerf de la place.
- Autres : `statues.py` (STA_, jugées pauvres), `fossils.py`, `accs.py` (ACC_ : chapeaux, lunettes, nœud, écharpe, couronne), `chars.py`.
- **Convention de noms pour les animations** : un mesh enfant nommé `role_Modele` avec role parmi `body`, `lamp` (lumière la nuit, allumable / éteignable), `water`, `jet`, `sway` (vent), `flame`, `flameb`, `flamec`.

### Sprites (`sprites/`)
Ce sont les images de ses planches découpées (extract.py → merge.py → pack.py → `src/world/sprites.gen.ts`). **Elle refuse les sprites dans le monde (« autocollants »)** : ils servent seulement d'icônes ou de références. Tout ce qui est dans le monde doit être en vraie 3D.

---

## 3. Méthode de travail qui marche avec elle

1. Note **chaque** demande de son message dans `TODO.md`.
2. Dis en une phrase ce que tu vas faire, puis travaille sans attendre.
3. Pour chaque modèle : script Blender → `pack.sh` → enregistrement → **planche** → corrige ce qui est laid → recommence. Regarde toujours toi-même l'image avec Read avant de l'envoyer.
4. Vérifie aussi **dans le jeu** avec des captures Playwright (tests `_*.mjs`), pas seulement sur planche.
5. À la fin de chaque lot :
   1. build ;
   2. `node tests/scen.mjs`, `mp.mjs` et `testfile.mjs` doivent avoir une ligne « ERR » vide ;
   3. `node scripts_single.mjs` ;
   4. envoie les planches et les 2 HTML (SendUserFile) ;
   5. résume en français ce qui est fait et ce qui n'est pas vérifié.
6. Programme un rappel (`send_later`) pour continuer tout seul.

---

## 4. Outils de test et de capture

- **Planches** : `JS="<code>" OUT=/chemin.png WAIT=2500 node tests/planche.mjs`. Le code reçoit `window.__M` avec `objDef`, `DE` (deco), `P` (props), `N` (nature), `Toy`, `rawModel`, `FISH`, `BUGS`, `THREE`… On appelle `window.__planche(titre, [{name, obj:()=>Object3D}], colonnes)`.
  - Exemple : `JS="const O=window.__M.objDef; window.__planche('Jardin', ['g_haie','g_arche_pierre'].map(i=>({name:O(i).name,obj:()=>O(i).make()})), 4)"`
- **PIÈGE** : un vieux serveur vite resté sur les ports 4195/4198 fait planter les planches. Fais `pkill -f vite` avant.
- Captures en jeu :
  - `tests/_g3d.mjs` : place de jour et de nuit, pont, camping ;
  - `tests/_tour.mjs` : extérieur et intérieur de chaque bâtiment ;
  - `tests/_up2.mjs` (`KIND=musee SHOTS='[[x,z,dist,haut],…]'`) : vues dans un intérieur ;
  - `tests/_mus.mjs` : pièces du musée ;
  - `tests/_sit.mjs` : s'asseoir ;
  - `tests/_lamp.mjs` : lampes la nuit ;
  - `tests/_sols.mjs` : tous les sols ;
  - `tests/_up.mjs` : on ne sort pas en touchant un mur.
- Accès dans la page : `window.__game` (game), `?test=1` (île TEST), `window.__forceHour = 22` (nuit).
- Navigateur de test : `/usr/bin/google-chrome` avec `--use-angle=swiftshader --enable-unsafe-swiftshader`.

---

## 5. Installer un environnement neuf (si le dossier n'existe pas)

```
# dézipper le projet dans /home/claude : game/, blender/, sprites/, references/
cd /home/claude/game && npm install && npx playwright install chrome   # ou utiliser google-chrome
pip install bpy==5.3.0 --break-system-packages
mkdir -p /tmp/gt && cd /tmp/gt && npm init -y && npm i @gltf-transform/cli
# les .glb compressés sont déjà dans game/public : pas besoin de relancer Blender pour construire le jeu
cd /home/claude/game && npx vite build && node scripts_single.mjs
```
- Les scripts Blender écrivent dans `blender/out/`. Ce dossier n'est pas dans le zip : relance le script voulu (par exemple `python3 garden.py`) puis `sh pack.sh`.
- Les chemins absolus `/home/claude/...` sont utilisés partout : garde la même arborescence.
- Pour analyser les fausses pentes de l'île, écris `/tmp/mt/slope.ts`, qui importe `generate`, `hG`, `cell` depuis `src/world/map.ts`, puis bundle avec `npx esbuild --bundle --platform=node` et lance avec node.

---

## 6. État au 17/12 au soir (ce qui vient d'être fait)

- Ponts médiévaux (arche visible, marche dans l'axe, parapets solides).
- Lampes qui éclairent vraiment la nuit, et qu'on allume / éteint avec la touche action.
- Déco de jardin en 3D : plus aucun « autocollant » dans le monde.
- Parterres en vraies fleurs, feu de camp animé, tipi, nouveaux lampadaires (triple, crosse, guirlande).
- Sols à motifs et 12 types de sols, sans mauvaises herbes dessus.
- Camping évolutif : tente → place → réception meublée. L'île TEST montre le camping terminé.
- Mairie et boutique à la taille du musée.
- S'asseoir et s'allonger.
- Pose interdite dans l'eau, au bord de l'eau et au bord des falaises. Bâtiments jamais tournés.
- Collisions avec les buissons et avec l'autre joueur.
- Falaises : bords nets, cuvettes comblées.
- Embouchure des rivières fondue dans la mer.
- 6 îles au choix.
- Chapeaux enfoncés sur la tête, avec des trous pour les oreilles.
- Poissons refaits et peints.
- Étage du musée agrandi (52 m).
- Boutique 24×16 avec rayons.
- Plan de l'île fidèle dans la mairie.
- Veinage bois des meubles.
- Tabourets du bar de l'aéroport.
- Boîte aux lettres : toit réparé.

### Lot du 17/12 22 h (rappel automatique)
- Maisons refaites en vraie 3D (4 façades) ; squelettes grandeur nature au musée et cerf de la place.
- Attention : la caméra d'intérieur est haute, les squelettes paraissent « couchés » sur les captures vues de haut alors qu'ils sont debout (vérifié).

### Ses derniers retours à traiter en priorité (21 h 14)
- Couleurs et textures des maisons « pas belles, pas assez texturées ». Le recoloriage des façades est retiré. Il faut de **vraies façades 3D** en bois, briques et pierre, avec des textures détaillées.
- Boîtes aux lettres : bug de toit (corrigé, à vérifier en capture).
- Boutique : accessoires en vrai 3D (une table d'accessoires ACC_ a été ajoutée, à vérifier). Tout ce qui est en vente doit être en 3D.

### Le reste est dans `TODO.md`
Gros chantiers :
- statues 3D fidèles à sa planche ;
- vrais squelettes de dinosaures grandeur nature ;
- squelette de cerf réaliste ;
- outils de sa planche ;
- catalogues complets en 3D ;
- garde-robe (lot C) ;
- île logique : rivières et falaises (lot D) ;
- aéroport (façade, ponton, déco) ;
- habitants dans les tentes du camping ;
- textures des rochers.

---

## 7. Pièges connus
- Partager un même matériau cuit entre plusieurs objets casse les textures : faire `m.copy()`.
- Une vertex color ne se convertit pas en sRGB.
- `paintIsland()` (ui/mapart.ts) relance `setup()` de la carte : **ne jamais l'appeler en jeu**, sinon l'île en cours est corrompue. Pour dessiner l'île en jeu, lis `cell`/`level`.
- Les meshes chargés ont souvent une échelle de base : anime toujours **relativement** à `userData.bs`/`br`.
- Lumières : une PointLight enfant d'un objet ne s'affichait pas. On la met directement dans la scène et on la retire avec l'objet.
- `canStand` ne gère pas les intérieurs : là c'est `tryI` avec `I.solids`, `I.w` et `I.d`. On ne sort que si `|x| < 1,5` au rez-de-chaussée.
- Un vieux `vite preview` reste parfois allumé : `pkill -f vite`.

### Mise à jour 18/12 — aéroport
- Extérieur (airport.ts) : vraies jardinières flowerRow, bancs G_banc_fer_blanc, pots shrub(), ponton d'embarquement (planches 1.6×5 en x 1.1 z 8.5, pieux, bittes, corde, panneau « Embarquement »), hydravion déplacé en (4.2, -0.5, 9.0). Decks/solides correspondants dans island.ts.
- Intérieur (interior.ts, airportInterior) : tapis à bagages ovale avec 6 valises au fond à gauche + panneau « Bagages », maquette d'hydravion suspendue, 3 affiches de voyage (canvasPlane), poteaux de file d'attente à sangle bleue devant le comptoir (solide).

### Mise à jour 18/12 — outils
- `toolMesh(key)` dans toy.ts : clé « outil#variante » (ex. `axe#3`). `TOOL_SKINS` = 8 couleurs (Naturel, Cerise, Lagon, Sapin, Bonbon, Doré, Forge, Lilas) ; recoloration par remplacement des matériaux bois / métal / accent (listes de couleurs TOOL_METALS, TOOL_ACCENTS).
- Sauvegarde : `save.toolSkin[id] = n`. `game.toolKey()` donne la clé tenue (aussi envoyée au 2e joueur). `game.setToolSkin(id, v)`.
- Interface : `ui.openToolSkins()` — bouton « Personnaliser mes outils » dans l'établi et choix « Repeindre mes outils » au comptoir de la boutique ; 300 Poufs par changement. Vignettes 3D d'outils via `thumb('tool:<clé>')`.
- Hache de pierre refaite : silex taillé à facettes (flatShading, bruit sur les sommets), tranchant clair, lanières de cuir croisées, embout de manche, poignée enrubannée. La hache de pierre coupe du bois sans abattre ; la hache en fer peut abattre (déjà en place).

### Mise à jour 18/12 — falaises et criques (map.ts)
- La classification des cases est maintenant une fonction `classify(i, j)` (relancée localement après correction du relief).
- Petites plages isolées (< 60 cases) au pied des falaises : comblées au niveau du plateau voisin (hG et wG relevés, puis reclassement).
- Cuvettes d'herbe basses fermées (< 150 cases, entourées de falaises ou d'herbe plus haute, sans eau ni rampe, sans ouverture) : comblées au niveau du dessus.
- Vérification : /tmp/mt/slope.ts (carte relief, magenta = pente douce suspecte) et /tmp/mt/cove.ts (composantes de sable) sur 8 îles (graines 11, 222, 3333, 4444, 55555, 666, 77, 888). Rivières : elles naissent sur le plateau, descendent en cascade et rejoignent la mer au sud — logique conservée.
- Outils tenus en main vérifiés (planche outils-en-main.png).

### Mise à jour 18/12 — garde-robe
- Lunettes : `glasses` (rondes, modèle Blender), `glasses_sq` (carrées), `glasses_cat` (papillon), `glasses_heart` (cœur, verres roses), `sunglasses` (soleil, verres fumés) — montures procédurales (contour 2D → tube fermé) posées sur `facePt` des yeux de chaque espèce, pont + branches.
- Accessoire = `[id, couleur, motif?]` dans `look.acc`. Garde-robe (téléphone) : nuancier « Couleur de l'accessoire », et pour l'écharpe « Motif de l'écharpe » (uni, rayures, pois, vichy, fleurs, cœurs ; écharpe procédurale en couleurs de sommets).
- Casquette et chapeau de paille : `clearEyes()` incline l'avant vers le haut si la visière descend devant les yeux de l'espèce (marge 0.075 casquette).
- Téléphone : `.ph-body` défile (overflow-y auto) et les onglets passent au-dessus (z-index) → onglet Accessoire toujours cliquable.
- Nuancier des outils : classe CSS `.tswatches` (ne pas réutiliser `.swatches`, déjà utilisée par la garde-robe).

### Mise à jour 18/12 — rochers et campeurs
- Rochers (sculpt.ts `rockGeo`) : même forme, mais sillons de strates inclinées et fissures fines dans le SDF, maillage plus fin (pas 0.026), couleurs : bandes de strates, grain, fissures sombres, lichens jaunes/vert pâle mouchetés, mousse au fond des fissures du dessus. Planche rochers.png.
- Campeurs (game.ts `syncCampers`, vérifié toutes les 2 s par signature) : un visiteur devant chaque tente posée (objets `g_tente_*` / `g_tipi*`), espèce et nom stables selon la position, tee-shirt + sac à dos, 3 phrases de camping ; PNJ fixe (staff) qui se tourne vers le joueur. Test de capture : tests/_camp.mjs (K=index du campeur).

### Mise à jour 18/12 — rénovation et catalogue
- Mairie (Mme Brindille) → « Rénover ma maison » (`game.renovateHouse`) : façade (Briques, Bois, Pierre, Crépi = index FACADES) ou couleur de toit (6 choix parmi ROOFS), 5 000 Poufs ; écrit `bld:<id>` avec `facade` / `color`. island.applyEdit reconstruit le bâtiment si `look` (`facade:color`) change.
- Téléphone → app « Catalogue » : tous les OBJECTS en vignettes 3D, onglets Intérieur (f_ ou non extérieurs) / Extérieur / Tout ; toucher = commander au prix, livré dans le sac. Capture : tests/_cat.mjs.

### Mise à jour 18/12 — statues, murs et sols
- statues2.py : `head()` a maintenant des yeux en amande (globe + paupières) et des ailes du nez ; Néfertiti et buste antique : buste d'un seul galbe (épaules larges + trapèzes + piédouche), voxel 0.0065 ; Néfertiti : collier à 4 rangs colorés posé sur la surface (calcul fz), khôl ; dogū : grands yeux « lunettes de neige » avec fente, bras courts, poitrine, bourrelets cordés, coiffe perlée. Relancer `python3 statues2.py && ./pack.sh`.
- Murs et sols : `WALLPAPERS` (10) et `FLOORINGS` (8, toutes des lattes car floorTex dessine des lattes) dans interior.ts ; `houseInterior(..., style)` ; choix dans l'app Catalogue, onglet « Murs et sols », écrit `style:<idMaison>` = {wall, floor}. Test : tests/_murs.mjs.
- Reste : vérifier toute la boutique en 3D (ligne Boutique du TODO).

### Mise à jour 18/12 — boutique vérifiée, têtes fines
- Boutique : capture `KIND=boutique` (planche boutique-3d.png) — canapé, haie, flamant, miroir, théière, accessoires sur têtes : tout est en 3D.
- statues2.py : `finish(..., headf=...)` fond la tête à part avec un voxel 0.0032 (traits nets) ; buste et Néfertiti l'utilisent ; poitrine aplatie et piédouche large ; cou raccordé au buste.
- TODO.md : cases mises à jour (boutique, rochers, rivières, aéroport, garde-robe, falaises).

### Mise à jour 18/12 — vérifications
- Boîte aux lettres : pans du toit recalés (centre = L/2·cos, faîtage à 1.112) → plus de pans qui se croisent (planche boite-aux-lettres.png).
- Vérifiés en image : place de l'île TEST (ile-test-place.png), mairie (horloge sur la tour, vraies fleurs en jardinières, mairie-verif.png), boutique en 3D, parterres. Tout objet posé est déplaçable : objets/bâtiments/meubles via le mode aménagement (M) ou « Déplacer un bâtiment » (mairie), sols et chemins via Construire (Espace pose/retire).
- Captures utiles : tests/_bfront.mjs (façades, KINDS=mairie,musee,boutique), tests/_tour.mjs (sorties dans /tmp/tour).

### Mise à jour 18/12 — cascades et vérifications
- island.addFalls : plus de rideau de cascade à l'embouchure sur la plage (vers la mer seulement s'il y a une falaise à côté), rideau seulement s'il y a de l'eau en haut et en bas, et seulement en travers du courant (comparaison avec le tracé `rivers` le plus proche). Les rideaux s'appellent `cascade` (tests/_falls.mjs).
- tests/_treebld.mjs : aucun arbre à moins de 2 cases d'un bâtiment (île TEST).
- Musée revérifié (tests/_mus.mjs → /tmp/m_all.png, planche musee-verif.png).

### Mise à jour 18/12 — espace du camping
- island.buildCampArea() : clôture de corde sur piquets autour du camping (demi-côté 5 / 7,5 / 10 selon `edits['camping:size']` 0/1/2), piquets seulement sur herbe/sable/rampe au même niveau et hors des autres bâtiments, cordes doubles en chaînette ; arche d'entrée en bois (traverse, enseigne « Camping », 2 lanternes) devant. Reconstruite quand le camping est (re)construit ou déplacé.
- Accueil du camping → « Taille de l'espace du camping » : Petit / Moyen / Grand (edit `camping:size`).
- Capture : tests/_camparea.mjs (S=taille).

### Mise à jour 18/12 — parvis médiévaux
- island.publicDecor(b) pour mairie, musée, boutique : 2 piliers de pierre (texture `wallMat('pierre')`, exportée de house2.ts) avec lanterne de fer à toit pyramidal de part et d'autre de l'entrée (x ±1,75), murets bas en pierre jusqu'aux coins avec terreau et rangée de vraies fleurs (flowerRow). Collisions : solides marqués `tag = id du bâtiment`, retirés avec le décor dans removeBuilding (le parvis suit le bâtiment quand on le déplace).
- Toutes les cases de TODO.md sont cochées au 18/12. Pistes suivantes possibles : sols carrelés (floorTex ne fait que des lattes), visages de statues encore perfectibles, cascade vue de côté à revérifier.

### Mise à jour 18/12 — finitions
- Sols : `floorTex(c1, c2, kind)` dessine lattes, damier, carreaux à joints, tomettes hexagonales ou moquette ; FLOORINGS a un 5e champ `kind` (Damier noir et blanc, Carreaux bleus, Tomettes, Moquette rose, Damier vert sauge) ; aperçus CSS assortis dans le catalogue.
- Statue du mégacéros (skeleton.ts deerStatue) : le squelette était enfoncé dans le socle (seuls bois et tête dépassaient) → posé par boîte englobante (min.y = dessus du socle) et centré.
- Tour de contrôle (_g3d : place jour/nuit, pont, camping) : rien d'autre de cassé repéré. Cascades : la caméra regarde toujours vers -z, donc une chute orientée est-ouest se voit de profil en jeu, c'est normal.
- Fin de la boucle autonome le 18/12 après-midi : attendre les retours de l'utilisatrice avant de reprogrammer des rappels.

### Dossier sur son PC (19/12)
`C:\Users\greve\Desktop\projets\Petite Ile a Deux` : les 2 HTML, `Petite Ile a Deux - projet complet.zip`, CONTEXTE_PROJET.md, TODO.md, README.md, DESIGN.md, CREDITS.md, `planches/`, `blender/` (scripts actuels seulement), `conception/` (premières planches de style). Les anciens zips de code et les vieux scripts Blender ont été supprimés. Quand on livre, mettre à jour CE dossier aussi (device_commit_files, fichiers > 25 Mo par file_uuid).

### 19/12 — premier lot fondé sur les planches Gemini
Les deux HTML autonomes intègrent directement les modifications. Les archives sont restées intactes et ne contiennent donc pas le lot. Garder les HTML actuels si de nouvelles modifications sont faites. Ne pas reconstruire depuis une ancienne archive sans reporter ces ajouts.
Sources du lot dans blender/pierre03.py, blender/granit.json et conception/atelier19.js. Le script conception/integrer19.py documente les substitutions effectuées sur le code compilé de cette version uniquement. Il dépend des originaux temporaires de la session, ne pas le relancer sur une version modifiée. Les prix et les dimensions sont des choix provisoires. Nouvelles entrées f_ile_ et styles ajoutés en fin des listes. Les modèles des rochers sont partagés entre instances. Rendus de contrôle sous planches. La planche de l’aéroport utilise la pièce hw() avec une caméra de contrôle.

## Retours de l’île TEST
Les deux HTML autonomes intègrent désormais les retouches des maisons, palmiers, camping, terrain, musée, boutique, mairie, aéroport, inventaire et téléphone. Les fichiers conception/retours décrivent cette passe. adapter.py dépend des versions antérieures dans le répertoire temporaire ile20qa et ne doit pas être relancé sur les HTML actuels. Pour la suite partir des HTML actuels.
Essais Chrome locaux sur une version instrumentée avec boucle suspendue pour les interactions. Sac 40 cases, terrain eau puis terre et restauration, banc, lit, séjour et étage, montée et retour musée, vente de sardine 120 Poufs. Graine 84555 avec deux rivières, trois ponts, une cascade et 28 segments de clôture du camping. Comparaison des HTML livrés avec les versions testées hors instrumentation et contrôle de syntaxe Node.
Voir conception/retours/controle21.md pour les dernières corrections et limites des contrôles. Les deux HTML locaux font référence.
## Galerie et jardin
Les HTML de référence contiennent les modifications de conception/retours/atelier22.py. Ce script de migration repose sur les entrées temporaires de la passe précédente. Ne pas le réappliquer aux HTML livrés. Les modèles de la nouvelle galerie proviennent de blender/galerie22.py et blender/galerie22.glb. Les 7 squelettes sont interprétatifs. Les aperçus marqués 22 et 23 sont dans planches. La direction visuelle du musée vient des quatre captures fournies, avec des modèles originaux. Conserver les préférences sur les arbres, rochers, fleurs et ruches. Objectif prioritaire à long terme, deux joueurs libres sur la même île. Ne jamais modifier les copies ou les ZIP sans demande explicite.
