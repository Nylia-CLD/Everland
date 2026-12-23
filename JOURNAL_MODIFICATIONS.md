# Journal des modifications — Everland

Ce fichier dit ce qui a été changé, où, et où en est le projet, pour qu'une autre IA puisse reprendre.
À mettre à jour après chaque changement.

## 23/12 — Écran de chargement refait : la vraie île en 3D (branche claude/project-thread-l5i1u3)
- Demande : « le chargement est toujours dégueulasse ». Le dessin plat (îlot, maison, mouette, bulle) est supprimé.
- Fond : photo de l'île TEST rendue par le jeu, une par saison (`game/public/chargement/`, 0,55 Mo en tout ; fabrication : `conception/chargement/`). Nuages, neige ou pétales ou feuilles, reflets, lent zoom avant, hydravion du jeu au bout de la barre.
- L'écran est écrit dans `game/index.html`, avant les modèles : affiché en 0,1 s au lieu de 1,9 s de page vide (mesuré sur l'île TEST). `scripts_single.mjs` met les images au début de la page et les modèles au repère `<!--modeles-->`.
- `loading.ts` : la barre est une animation confiée au navigateur, elle avance aussi pendant les calculs longs. Plus de pourcentage : il restait bloqué. Part de chaque étape revue dans `main.ts`. On attend 3 images du jeu avant le fondu.
- Styles dans `ui/chargement.css` ; toutes les anciennes règles `.ld-*` et `.loading` retirées des trois autres fichiers.
- `terrain.ts` : une ligne droite se voyait dans la mer au bord de la carte des profondeurs ; fondu.
- Durée totale du chargement inchangée (64 s contre 66 s sur la machine de test, sans carte graphique).
- Vérifié : `demarrage.mjs --rapide` 8 sur 8, création puis choix de l'île, téléphone droit et couché, tablette, écran large. Planche : `planches/Chargement-3D.jpg`.

## 23/12 — Le jeu s'appelle Everland
- Nom affiché changé partout (titre de page, écran de chargement, billet, nom d'île proposé, message d'import, documents). Fichiers : `Everland - jeu.html`, `Everland - TEST.html`, `Everland - projet complet.zip` (contenu du zip inchangé, 19/12).
- Nouveau logo (écran de chargement) et nouvelle icône d'onglet, fabriqués par `conception/logo/fabriquer.py`. Le logo reste affiché pendant tout le chargement ; le nom de l'île passe dans la pastille.
- Gardés exprès avec l'ancien nom : `FORMAT` (partie.ts), `PREFIX` (net.ts), la graine `petite-ile-v3-` (island.ts) et les clés `ile-…`. Les changer casserait les parties existantes. Une île nommée « Petite Île à Deux » s'affiche Everland.

## 23/12 (15 h 30) — dossier complet depuis le début (branche claude/project-thread-6eo4y1)
- Nouveau `DOSSIER_COMPLET.md` : histoire, ajouts par sujet, ce qui a été enlevé ou refusé, méthodes, en cours, reste à faire, pièges. À lire en premier.
- Nouveau `HISTORIQUE_COMPLET.md` : liste brute des 177 PR et de tous les enregistrements. Aucun code du jeu modifié.
- Constat : la fusion 401722c de la PR 177 n'a apporté que les HTML, pas le code source ; signalé à l'intégrateur, qui l'a refaite (5860913).

## 23/12 (11 h 30) — tenir 2 heures de jeu : mémoire, objets perdus, île TEST vide, dialogue qui plante
**Plantages et blocages corrigés**
- **Dialogue** : parler assez souvent à une personne sans fiche d'ami (campeur, visiteuse, personnel) faisait planter la conversation au moment où l'amitié montait (`amitie.gagner`). Trouvé par la partie accélérée. Son vrai nom s'affiche aussi, au lieu de « campeur_1 ».
- **Ponton de l'aéroport** : reprendre sa partie là (ou refaire le terrain) mettait le personnage sous l'eau, bloqué. `standNear` connaît maintenant les pontons et les ponts, et ramène au point d'arrivée plutôt qu'en pleine mer.
- **Île TEST vide** : les maisons étaient construites après l'arrivée (10 à 20 s d'île vide sur la machine de test, déjà avant les nouvelles matières). `setupTestWorld` se fait maintenant sous l'écran de chargement.

**Objets perdus**
- Ce qui était tombé par terre disparaissait après un voyage, une rampe posée ou un rechargement. Gardé maintenant (`auSol`, `remettreAuSol`, `save.sol`). Ce qui reste par terre sur une île de voyage rentre avec nous.
- Sac plein : plans, cadeaux, billets et bois étaient perdus. `donner()` les met en attente (`save.attente`) et les livre dès qu'il y a de la place. À utiliser pour tout cadeau ; `give()` seulement si l'appelant gère le refus.

**Mémoire et gels**
- `world/menage.ts` (nouveau) : enlever un objet de la scène ne libère pas la carte graphique. Toutes les 20 s, ce qui n'est plus affiché depuis 45 s est libéré ; l'ancienne île l'est tout de suite. Avant : environ 1 000 modèles de plus par voyage, 350 par tour des outils.
- Petite carte : la photo de l'île arrêtait le jeu toutes les 2 minutes et recompilait toutes les matières (brume enlevée). Lecture en différé, brume gardée, première photo pendant le chargement.
- Vêtements de la vitrine : préparés pendant les moments libres au lieu du chargement.

**Nouveau jour ou nouvelle saison pendant la partie** : l'île se refait sous un court écran « Un nouveau jour se lève… » dès qu'on est tranquille (avant : il fallait recharger).
## 23/12 (matin) — 10.8, 2e passe : code mort (branche claude/leger-108)
- `world/sprites.gen.ts` + `world/spriteobj.ts` → `game/archives/` (aucun id `sp_…` dans le jeu) ; `ui/thumbs.ts` et `world/interior.ts` n'y font plus appel. Code du jeu 4,11 → 3,29 Mo, chaque HTML 26,3 → 25,5 Mo.
- Supprimés car exportés mais jamais utilisés nulle part (recherche sur tout le dépôt, tests et bots compris) : PRICES (data), clockOffset (net), mayorTent et airport2 (deco), FACADE_NAME (house2), mannequin20 et potAncien (interior), preview et waterLevel (map), recolor (models), OBJETS3D, PRODUITS3D, grassTuft, moneySpot, townHall, boardwalk, lureBowl, FURN_SIZE, dinoSkeleton (props), unionS (sdf), tRex, triceratops, longNeck (skeleton). Rien de visible ne change (Vite les enlevait déjà du fichier final).
- Essais : bots/duo/duo.mjs 10/10, game/tests/demarrage.mjs --rapide 8/8.
## 23/12 (matin) — 10.8, code compressé dans la page (branche claude/leger-108b)
- `game/scripts_single.mjs` : le code (dist/assets/*.js) est mis en gzip + base64 ; un petit lanceur le décompresse (DecompressionStream, déjà nécessaire pour les modèles) puis l'ajoute en `<script type="module">` (même exécution qu'avant). Message simple si le navigateur est trop ancien.
- Chaque HTML : −1,4 Mo. Essais : game/tests/demarrage.mjs --rapide 8/8 (fichiers ouverts en file://), bots/duo/duo.mjs 10/10.
## 23/12 (matin) — nouveautés vérifiées à deux (branche claude/duo-solo-verif)
- `game.ts claimDuo(key, fn)` : à deux sur l'île, l'hôte attribue l'action à la première (net.op('pick')). Utilisé pour légumes, baies, buissons, pickUp (coquillages, objets spéciaux, fleurs, herbes), fossiles, Poufs enterrés, souches.
- Présence : `sit` et `lie` envoyés, appliqués chez l'autre (anim.sit, rotation.x). `useSeat` refuse une place déjà prise par l'autre.
- `actors/animPersos.ts doorBrain` : les portes s'ouvrent aussi devant les autres joueuses.
- Essai : bots/duo/duo8.mjs (11 à 12 sur 13 ; échecs restants = enchaînement de l'essai, voir TODO).
## 23/12 — l'eau qui bouge et les îles de voyage (branche claude/project-thread-goumd8)
- Constat, en filmant le jeu : au bord de la mer, une bande blanche clignotait sur place ; la rivière ne semblait pas couler (rien n'indiquait un sens) ; les îles de voyage se ressemblaient, avec beaucoup d'herbe vide.
- Mer (`terrain.ts`) : la vague monte sur le sable puis se retire, avec un ourlet d'écume, une fine pellicule d'eau et du sable mouillé derrière elle. La ligne de vague au large est plus fine et morcelée.
- Rivières : filets clairs et bandes sombres qui descendent vers la mer en suivant les virages ; remous blancs sous les cascades.
- Îles de voyage (`world/iles3d.ts`, nouveau, posés par `reperes()` dans `island.ts`) : deux squelettes de dinosaure (fossiles), champignons géants en trois couleurs, igloo et gerbes de cristaux (givrée), lanternes de pierre allumées la nuit (bambous), arches fleuries où l'on passe et buissons en fleurs (fleurs), barque échouée, hibiscus et grandes feuilles (tropicale). Tous solides, mêmes endroits pour les deux joueurs.
- Vérifié : marche au clavier sous une arche, contre un squelette et contre l'igloo ; aucune erreur de dessin. Coût sans carte graphique : rivière et plage à peu près pareil, îles +11 % environ.
- Pas vérifié : vraie carte graphique, jeu à deux, voyage complet par l'hydravion.

## 23/12 — hiver et crépuscule, d'après la note des bots (15,5/20) (branche claude/project-thread-goumd8)
- Crépuscule : la lumière du ciel était rose, ce qui rendait la neige violette ; elle est maintenant pêche (`game.ts`, hemi).
- Toits en tuiles l'hiver (`snowRoof`) : congères, tuiles découvertes par endroits, tranche de neige bleutée au bord. Seulement pour les matières marquées `tiles` (mairie, boutique, musée).
- Pied des murs l'hiver (`murs.ts`, `muN`) : neige accumulée, aussi sur les piliers et bacs du parvis. Pas sur le tapis rouge.
- Neige au sol (`sols.ts`) : petits tas en relief et pistes de bottes, creux plus bleus.
- Camping : panneau « Réception » monté au-dessus de la traverse.
- Vérifié : captures hiver jour, crépuscule et nuit, été au crépuscule, sans erreur de shader. Coût inchangé face à la mairie en été, sans carte graphique ; pas mesuré en hiver. Planche : `planches/Decor-20-hiver-et-crepuscule.jpg` (première image = avant).
## 23/12 (matin) — 6.12 : chapeaux et nœud bien posés sur chaque tête (branche claude/vetements-tetes)
- `actors/toy.ts` `addAccessory` : après la pose, tout couvre-chef (bonnet, casquette, paille, béret, bob, capeline) passe par `clearEyes` et bascule vers l'arrière juste assez pour dégager les yeux (jusqu'à 0,35 rad ; 0,75 pour la grenouille, yeux sur le dessus). `clearEyes` reçoit un 3e paramètre `maxA`.
- Nœud : remonté sur le haut du front (direction -0.62, 0.64, 0.46) et couché sur la tête ; avant, tourné vers l'avant à la tempe, il dépassait de 19 cm et semblait flotter de face.
- Vérifié : planches 21 espèces × 9 accessoires, 8 tenues × 8 morphologies (3/4 et dos), tenues en pose assise, Tetes-planche.jpg ; tsc. Pas vérifié : assis sur un vrai siège en jeu.
## 23/12 (matin) — Pelage des personnages (branche claude/matieres-persos)
- `world/grainMeubles.ts` : sorte 5 « pelage » (poils courts couchés, touffes douces, discrets de loin).
- `actors/toy.ts` : `furMat`/`furify` : les matières du corps et de la tête (modèles Blender peints H_/B_/L_/A_, et pièces sculptées) deviennent une peluche MeshPhysical (même carte de couleurs, rugosité ≥ 0,88, reflet velouté doux 0,45 gris clair) avec la sorte 5. Appliqué avant le visage et les vêtements (yeux et habits inchangés), pour la joueuse et les habitants (`buildHab`). Copie par matière, en cache.
- Reflet velouté gardé doux : à 0,6 blanc il faisait briller le noir (oreilles du panda) comme du plastique.
- Vérifié : planche Pelage-planche.jpg (panda, renard, hamster, koala de près), un habitant construit sans erreur (8 pièces en pelage), capture en jeu ; tsc. Pas vérifié : coût en images par seconde sur un vrai ordinateur (MeshPhysical avec sheen un peu plus cher).
## 23/12 (matin) — 10.7 suite : fenêtres au doigt (branche claude/tactile-107b)
- Nouveau robot `bots/tactile/audit.mjs` : ouvre 45 écrans (menu, sac, roue, téléphone et ses 17 applis, 5 onglets de Paramètres, boutique, mairie, établi, dialogues…) sur iPhone couché (750×342) et petit Android (740×360), relève boutons hors de l'écran, texte coupé, boutons de moins de 34 px, et prend une photo de chaque écran.
- `ui/theme-clair.css` (fin) : sur écran bas ou étroit, `.win .body` défile (Paramètres Jeu / Graphismes / Ma partie étaient coupés sans recours) ; `.modebar` caché pendant une fenêtre ; `.seg` 48 px et points du téléphone plus faciles à toucher au doigt ; hauteur du téléphone limitée à l'écran.
- Faux positifs connus du robot : avec `zoom` (fenêtres à 0,78, téléphone à 0,62), Chrome donne des positions décalées : Retour du téléphone et bouton rond du sac signalés « hors écran » alors qu'ils se voient sur la photo. Toujours regarder la photo.
- Sac couché : `.b2-x` posé sur le bord (max-height 460 px, largeur > 700 px). Robot : `ECRANS=sac,tel-encyclo TEL=iphone-couche` pour ne refaire que quelques écrans.
- Pas vérifié : vrai téléphone (doigt, barre d'adresse qui se cache, encoche).

## 23/12 — devant les bâtiments publics (branche claude/project-thread-goumd8)
- Trouvé en jouant au clavier : herbe nue devant la mairie, le musée et la boutique ; enseigne de la mairie noyée dans le mur ; fumée d'une cheminée proche de la caméra qui mettait un voile blanc sur l'écran.
- `island.ts` : parvis pavé (`paverParvis`, `parvis`), peint dans le sol. Il suit le bâtiment quand on le déplace. Un chemin posé par le joueur passe par-dessus. On n'y creuse pas et les mauvaises herbes n'y poussent pas.
- `deco.ts` : enseigne avancée. `details3d.ts` : la fumée s'efface à moins de 8 m de la caméra.
- Autre bug corrigé : les chemins peints sur l'île restaient en mémoire en partant en voyage (`oublierChemins`).
- Vérifié : jeu joué au clavier de jour, chemin posé puis retiré, boutique déplacée, départ en voyage. Pas vérifié : jeu à deux. Planche : `planches/Decor-19-parvis.jpg`.

## 23/12 — nuit : personnages et décors sous les lampes (branche claude/project-thread-goumd8)
- Défaut : sous une lampe, le personnage vu de dos, les bacs de pierre et les fleurs restaient bleus. Cause : la lampe est derrière eux par rapport à la caméra, et rien ne représentait la lumière renvoyée par le sol.
- `lueurs.ts` : les faces tournées à l'opposé de la lampe reçoivent maintenant 42 % de sa lumière. Aucun calcul en plus.
- Vérifié par captures, été et hiver, à quatre endroits de l'île.
## 23/12 (5 h 40) — entrées de bâtiments et caméra plus fluides (0.2)
- **Caméra près des bâtiments** : chaque rayon testait les 150 000 à 280 000 triangles du bâtiment (jusqu'à 11 ms, plusieurs fois par image). `world/rayGrid.ts` (nouveau) range les triangles en cases de 50 cm : 0,7 ms au plus, 480 rayons comparés, résultats identiques.
- **Entrée d'une pièce** : `prepareRoom()` fait préparer les matières par la carte graphique sous l'écran noir, sans figer ; `ui.fade` attend que la pièce soit prête. Le musée montrait une image figée de 2 s après le noir : 0,12 s au plus maintenant. La boutique garde une image de 0,2 à 0,3 s.
- **Lampes** : 2 lampes au moins dans chaque pièce, pour réutiliser les matières déjà préparées (camping 2,9 s puis 1,8 s de noir).
- **Préparé pendant le chargement** : vêtements de la vitrine et grilles de rayons. Bêtes du musée : une par une quand le jeu est au repos (`warmMuseum`).
- Mesuré sans carte graphique : les durées absolues sont bien plus longues que sur un vrai ordinateur. À vérifier sur le PC de la créatrice.
- Contrôle après les nouveautés : collisions, objets flottants dehors et dedans, 489 chutes, changements d'outil, dialogues. Rien de cassé.

## 23/12 (matin) — 10.5 : la partie n'est jamais perdue (branche claude/sauvegarde-105)
- Existait déjà (22/12) : export / import dans Paramètres → Ma partie (`core/partie.ts`).
- Trous trouvés et bouchés :
  - `main.ts` : « lancement réussi » écrit dans `TEST:TEST:__boot` (setItem déjà remplacé) → la version suivante mettait la partie TEST de côté. Utilise la vraie fonction.
  - `core/partie.ts` `gardeAuDemarrage()` (appelé dans main.ts avant de lire la partie) : copie de toute la partie à chaque nouvelle version (`ile-secours-version`, l'ancienne passe en `ile-secours-precedente`) ; `ile-save` illisible → gardé dans `ile-save-abimee`, personnage repris de la copie la plus récente, message à l'écran.
  - `importerPartie` : en cas d'échec d'écriture, la partie d'avant est remise à l'identique. Les copies de secours ne sont plus exportées (elles s'emboîtaient). Les clés `invite-…` (partie chez une amie) sont exportées.
  - `copiesDeSecours()` + boutons « Revenir à cette copie » (ui.ts, onglet Ma partie).
  - `Net.put` : navigateur plein → `placeLiberee()` supprime les copies puis réessaie ; sinon événement `ile-sauvegarde-ko` → message (main.ts, au plus toutes les 3 min).
  - `game.ts prepareSave` : sauvegarde sans `island` (ancienne version) n'est plus remise à zéro.
  - `style.css` : `.rz-veil` / `.rz-card` défilent sur petit écran (le bouton Charger était hors de l'écran en 480×320).
- Essai : `bots/duo/sauvegarde.mjs` (une fenêtre, jeu TEST servi en local) : 18/18 (nouvelle version, ancienne sauvegarde, sauvegarde abîmée, 4 fichiers abîmés ou étrangers, export, import coupé au milieu, import, retour à une copie, navigateur plein).
- Pas vérifié : vrai PC, Firefox / Safari en fichier local.
## 23/12 (matin) — Matière des récoltes et des plats, étape 8.2 (branche claude/matieres-recoltes, empilée sur claude/matieres-sac)
- `world/produits3d.ts` (`produceMesh`) et `world/plats3d.ts` (`platMesh`) passent par `grainAuto(objet, 1, 0.45)` : grain fin, sauf les matières brillantes (rugosité < 0,45 : poivron, aubergine), qui restaient sinon « peau d'orange ».
- `grainAuto` reçoit un 3e paramètre `minRough`.
- Vérifié : planche Recoltes-matiere.jpg et planche de 12 récoltes et plats, tsc. Pas vérifié : en jeu.

## 23/12 (matin) — Matière des objets du sac, étape 8.1 (branche claude/matieres-sac)
- `world/grainMeubles.ts` : nouveau `grainAuto(objet, sorte)` : copie chaque matière avec grain (cache ; garde l'effet doux softLook que clone() perdait). Métal (metalness >= 0.12) : or brossé ; le reste : sorte demandée. Laisse tel quel ce qui a une image, de la transparence, ce qui luit (hors métal) ou a déjà une matière.
- `world/objets3d.ts` : chaque objet fini passe par `grainAuto` (grain fin 1 ; planches 3 pour coffre, tabouret, portillon).
- Vérifié : planche Objets-sac-matiere.jpg (bois, argile, noix de coco, citron, avant en haut) et planche de 18 objets, tsc. Pas vérifié : en jeu. Les bûches changent peu (écorce déjà peinte).
- Vérif en jeu à la caméra normale (outils de profil/face/dos, vêtements en marchant) : voir TODO, arrosoir trop petit de dessus.

## 23/12 — habitants plus souvent visibles (branche claude/project-thread-goumd8)
- Cause : chacun restait à moins de 10 m de chez lui pour presque tout, donc le centre du village semblait vide.
- `vieHabitants.ts` : toutes les 4 minutes, un lieu de rencontre commun est tiré au sort devant la boutique, la mairie, le musée ou le camping (`lieu()`). Environ une fois sur deux, un habitant va y goûter, lire, chanter ou se promener ; les discussions s'y tiennent deux fois sur trois. Un peu moins de temps enfermé à la maison le jour.
- Mesuré sur 30 moments d'une île à 6 habitants : habitants près d'un bâtiment public 32 % avant, 69 % après ; moments avec au moins deux habitants ensemble à cet endroit 40 % avant, 83 % après.
- Pas vérifié : jeu à deux, parcours complet à pied en temps réel.

## 23/12 — décor, deuxième passe : petits oiseaux au sol (branche claude/project-thread-goumd8)
- Nouveau fichier `game/src/world/oiseaux3d.ts` : bandes de 3 à 5 oiseaux (mésange, moineau, rouge-gorge sur l'herbe et la place ; oiseaux de mer sur le sable). Ils se posent, sautillent, picorent, et s'envolent quand on approche à moins de 2,7 m.
- Décor seulement : pas à attraper, rien d'enregistré, chaque joueur voit les siens. Absents la nuit et sous la grosse pluie. 4 objets dessinés en tout.
- Vérifié par captures et en déroulant leur vie par script, été et hiver. Pas vu en jouant, ni sur une vraie carte graphique. Les photos de la planche montrent, sauf la première, les ailes repliées avant leur dernière retouche.
- Reste : habitants plus souvent visibles à l'écran. Planche : `planches/Decor-18-petits-oiseaux.jpg`.

## 23/12 — décor, deuxième passe : murs et toits des bâtiments (branche claude/project-thread-goumd8)
- Nouveau fichier `game/src/world/murs.ts` : `matiereMurs(groupe, hauteur, force)`, appelé dans `island.ts` pour chaque bâtiment, après la neige. Grain de l'enduit, veines du bois, nuances larges, bas des murs patiné, coulures légères, mousse sur les tuiles. Force 0,5 sur le musée, dont l'extérieur plaît déjà.
- Les portes et les pièces mobiles gardent leur ancienne matière. Coupé en qualité « basse ».
- Le coin vert l'hiver entre falaise et plage a disparu.
- Coût sans carte graphique, face à la mairie : environ +10 % en moyenne et haute, +3 % en basse, même nombre d'objets dessinés.
- Vérifié par captures, été de jour et hiver de nuit. Planche : `planches/Decor-17-murs-et-toits.jpg`.

## 23/12 — décor, deuxième passe : sols, chemins et falaises (branche claude/project-thread-goumd8)
- Nouveau fichier `game/src/world/sols.ts` : cartes de matière peintes en code. Herbe à vrais brins, sable avec grains, rides du vent, galets et algues, neige avec relief, traces d'oiseau et de lapin, aiguilles de pin.
- Bords neige/sable et neige/herbe fondus ; les taches vert vif sous la neige et le liseré vert des falaises ont disparu.
- Chemins : pierres un peu bombées, grain, usure, mousse dans les joints. Falaises : grain, taches, relief.
- Matières fines coupées en qualité « basse » (`MATIERE`, réglé dans `applySettings`). Essais : `window.__matiere.value = 1`.
- Coût mesuré sans carte graphique, sol plein écran : +8 à +14 % en qualité basse, +18 à +28 % en moyenne et haute. Pas mesuré sur une vraie carte graphique.
- Reste : plus de vie à l'écran. Planche : `planches/Decor-16-sols.jpg`.

## 23/12 — décor, deuxième passe : toits et nuit (branche claude/project-thread-goumd8)
- Toit du musée : ardoises (`ardoises()` dans `deco.ts`, qui pose la texture d'après la pente) et neige l'hiver. Il restait sans neige car `snowRoof` saute les pièces qui ont un nom, réservées aux parties animées. La façade ne change pas.
- Neige sur les toits : les rangs de tuiles se devinent dessous.
- Nuit (`lueurs.ts`) : la lumière orange ajoutée au bleu de la lune donnait du rose sur la neige. Sous une lampe, le bleu s'efface maintenant et la flaque dorée a un bord lisible. Nuit un peu plus sombre (`hemi` dans `game.ts`).
- Pêche faite au clavier du lancer à la prise (carpe) avec les nouveaux modèles : tout marche.
- Vérifié par captures, été et hiver. Planche Decor-15-nuit-et-toits.jpg.
## 23/12 (nuit) — Matière des chapeaux et accessoires (branche claude/matieres-chapeaux)
- `actors/toy.ts` : `addAccessory` passe chaque pièce ajoutée (modèle Blender ou procédural) par `accWeave` : copie de la matière avec la trame de tissu (sorte 4 de `grainMeubles.ts`), mise en cache. Le béret (feutre) prend le grain fin (sorte 1) : la trame y faisait des marches dans le pli. Les lunettes ne changent pas. Ce qui a déjà une image, de la transparence ou qui luit reste tel quel (le chapeau de paille garde sa paille).
- Vérifié : planche Chapeaux-matiere.jpg (béret, bob, capeline, paille de près) et planche des 8 accessoires, tsc. Pas vérifié : en jeu.

## 23/12 (nuit) — Trame de tissu des vêtements (branche claude/tissu-vetements, empilée sur claude/matieres-meubles)
- `world/grainMeubles.ts` : nouvelle sorte 4 « tissu » (fils qui passent dessus/dessous, sur le plan qui fait face à la surface, et irrégularités du fil).
- `actors/toy.ts` : `clothMat` (tissus à motifs) et nouveau `weave()` (tissu uni, copie de la peluche avec trame) pour les vêtements. La fourrure des personnages garde `plush()` sans trame.
- Vérifié : planche Vetements-trame.jpg (t-shirt, sweat, salopette, chemise, robe, vue 3/4), tsc. Pas vérifié : en jeu.

## 23/12 (nuit) — Matière des meubles (branche claude/matieres-meubles, empilée sur claude/matieres-outils)
- Le code de matière passe dans un fichier partagé `world/grainMeubles.ts` (`grain(mat, sorte)`), utilisé par les outils (`actors/toy.ts`) et les meubles (`world/meubles3d.ts`). Il s'ajoute à l'effet doux existant (`softLook`) sans le remplacer. Rangé dans `grainMeubles.ts` (par l'intégrateur) car un autre fil a créé `world/grain.ts` (détail des intérieurs, `detailler`) ; nos matières portent `userData.detail`, donc `detailler` ne les double pas.
- Meubles : `wood()` a des fibres qui suivent les planches (sur le dessus le long de x, sur les côtés le long de y) et des cernes ; `gold()` est brossé ; `enamel()` (meubles peints) a un grain fin.
- Vérifié : planche Meubles-matieres.jpg (avant en haut, après en bas : chaise, commode, lit, armoire, plan de travail, trône), tsc. Pas vérifié : en jeu sur une vraie carte graphique.

## 23/12 (nuit) — Matière des outils (branche claude/matieres-outils, empilée sur claude/outils-couleurs)
- Demande : plus de matière partout au lieu d'aplats. Premier pas sur les outils : `grain()` dans `actors/toy.ts` ajoute au shader des outils un veinage de bois (fibres le long du manche, cernes), un grain de cuir ou de peinture satinée (vert sauge, lames), et un or brossé. Tout est calculé depuis la position dans l'objet : pas d'image, pas d'UV, aucun nouveau fichier.
- Le relief s'efface tout seul quand l'outil est petit à l'écran (pas de scintillement). Le vernis reste lisse par-dessus. Les couleurs d'outils (PR 126) gardent la matière.
- Le bois n'est veiné que s'il est brun ; la fleur crème et les feuilles prennent le grain fin.
- Vérifié : planche Outils-matieres.jpg (gros plan du manche, pelle et hache entières), tsc. Pas vérifié : en jeu sur une vraie carte graphique ; scen échoue sur main aujourd'hui (démarrage du mercredi, signalé au fil stabilité).
- Suite possible : même matière sur les meubles (meubles3d.ts), les vêtements et les objets du sac.
## 23/12 (nuit) — Création du personnage : nouveaux vêtements et chapeaux (branche claude/mon-look)
- `ui/ui.ts`, `creator()` : la tenue propose aussi Chemise et Jupe plissée ; l'accessoire propose aussi Béret, Bob et Capeline (modèles des PR 113 et 119).
- Vérifié : captures du passeport (onglets Tenue et Accessoire). Petit défaut restant : les vignettes Bob et Jupe plissée sont cadrées plus gros que les autres.
## 23/12 (nuit) — Hauts d'après la planche hauts.png (branche claude/hauts-planche)
- `actors/toy.ts`, `addOutfit` : chemise avec boutons dorés et col rond crème plus grand ; ciré avec gros boutons bruns et deux poches à rabat ; kimono avec obi brique (quand la 2e couleur est blanche) et grand nœud devant en plus du nœud dans le dos. `button()` prend une taille en option.
- Vérifié : planche Hauts-planche.jpg (rangées 1 et 3 avant, 2 et 4 après ; face et dos). Le col de la chemise reste en partie caché par la grosse tête vue de face.
## 23/12 (nuit) — Robe et jupe d'après la planche robes-jupes.png (branche claude/robes-planche)
- `actors/toy.ts`, `addOutfit` : robe avec ourlet crème festonné (suit la jupe quand elle bouge, enfant du mesh « jupe »), deux boutons dorés et nœud crème dans le dos ; haut et jupe plissée avec ceinture à boucle dorée.
- Vérifié : planche Robes-jupes-planche.jpg (face, dos, 3/4), tsc. Pas vérifié : l'ourlet pendant la marche en jeu.
## 23/12 (nuit) — Lunettes d'après la planche lunettes.png (branche claude/lunettes-planche)
- `actors/toy.ts`, lunettes procédurales (rondes, carrées, papillon, cœur, soleil) : monture plus épaisse, verres plus grands (sauf grenouille, qui garde ses yeux sur le dessus), rivet doré au coin extérieur de chaque verre et sur les branches, petite fleur crème avec feuilles sur le verre de gauche. Les lunettes rondes n'utilisent plus le modèle Blender : toutes les lunettes ont le même style.
- Vérifié : planche Lunettes-planche.jpg (lapin et grenouille, face ; lapin 3/4), tsc. Pas vérifié : en jeu, couleurs choisies dans la boutique.

## 23/12 (nuit) — Couleurs des outils (1.11) (branche claude/outils-couleurs)
- Cause : les 8 couleurs de l'établi (`TOOL_SKINS`, `toolMesh` dans `actors/toy.ts`) repeignaient les anciennes couleurs des outils (bois clair, gris métal, rouge). Les outils refaits en vert sauge et or ne changeaient presque plus.
- Maintenant chaque couleur remplace le vert sauge (couleur principale, y compris les lames peintes sommet par sommet) et l'or (bagues, rivets), en gardant les ombres et reflets d'origine. Le bois, les feuilles et la fleur crème ne bougent pas, comme sur la planche des 5 pelles. Palettes d'après cette planche : Cerise = rose et crème, Lagon = bleu ciel et argent, Forge = bois sombre et cuivre, Doré = blanc et or, Bonbon = arc-en-ciel pastel. Sapin et Lilas gardés. Mêmes 8 places : les choix déjà enregistrés restent valables.
- Visible en main et dans les vignettes de l'établi (les deux passent par `toolMesh`). Planche Outils-couleurs.jpg (8 outils × 8 couleurs).
- Pas vérifié : en jeu sur une vraie carte graphique. L'échelle et la perche changent peu (presque pas de vert sauge dessus).
## 23/12 (5 h) — le jeu ne démarrait plus du mercredi au samedi (personnage absent, impossible de bouger)
- **Signalé par la créatrice** à 1 h 27, dans les deux versions, même île remise à zéro. Reproduit avec les fichiers livrés.
- **Cause** : la visiteuse (mercredi à vendredi, 9.7) et l'événement du samedi (9.9) lisaient `this.save` pendant la construction de l'île, alors que la partie n'était installée qu'après, dans `start`. L'erreur arrêtait tout. Le mardi, rien ne se voyait.
- **Correctif** : PR 122 pour la visiteuse, puis ici `prepareSave()` installe la partie AVANT `setIsland` (le samedi est réparé aussi, et la visiteuse est bien là dès l'arrivée). Bestioles, surprises du jour, animaux et échelles passent par `safe()` : une panne y est signalée mais ne bloque plus le personnage. `persist()` n'écrit rien avant le démarrage.
- **Test obligatoire avant chaque livraison** : `node game/tests/demarrage.mjs` (7 jours, 4 saisons, fêtes, minuit, partie neuve puis rechargée, surprises en panne) ou `--rapide` (aujourd'hui, demain, samedi). Il échoue sur les fichiers livrés cette nuit.
## 23/12 (nuit) — Arrosoir v3 (branche claude/arrosoir-v3)
- `actors/toy.ts`, bloc `can` de `toolMeshBase`, refait d'après la planche interne arrosoir.png : tonnelet crème ouvert (bord roulé, intérieur visible), deux grosses bagues vert sauge en relief avec 10 rivets dorés chacune, anse épaisse vert sauge d'avant en arrière avec grosse poignée en bois et bagues dorées, bec court et épais, grosse pomme dorée à 7 trous, liane qui ondule avec feuilles, fleur crème (avant : rose corail) sur chaque flanc. Couvercle supprimé, comme sur la planche.
- Même origine (la main sur la poignée), même `userData.spout` et `tip` : l'eau part de la pomme.
- Vérifié : planche 4 vues Arrosoir-v3-avant-apres.jpg, tsc. Pas vérifié : en jeu. L'arrosoir reste à l'échelle 0,72 en main : il paraît petit et se cache derrière la robe. Passer à l'échelle 1 quand la PR 110 (main plus haute en marchant) sera fusionnée.
## 23/12 (nuit) — Lance-pierre v3 (branche claude/lance-pierre-v3)
- `actors/toy.ts`, bloc `slingshot`, refait d'après la planche interne lance-pierre.png : fourche plus épaisse, poignée en cuir vert croisé à larges bandes en relief, grosses bagues dorées à 6 rivets, gros embouts dorés, élastiques corail enroulés deux fois sous les embouts, pochette en cuir crème matelassée avec couture en pointillés, grande fleur crème au creux et liane sur l'autre branche.
- Même origine (la main), même `userData.tip` (la pochette). `RoundedBoxGeometry` importé dans toy.ts.
- Vérifié : planche 4 vues Lance-pierre-v3-avant-apres.jpg, tsc. Pas vérifié : en jeu (tir).
## 23/12 (nuit) — Échelle v3 (branche claude/echelle-v3)
- `actors/toy.ts`, bloc `ladder`, refait d'après la planche interne echelle.png : montants parallèles plus épais (rayon 2,7 cm, écart 20 cm), barreaux plus gros, bague dorée à rivets à chaque barreau, chapeaux et patins vert sauge bombés à rivets, fleur crème sur une traverse en haut, liane à grandes feuilles autour du montant gauche. Hauteur 0,9 m gardée, même `userData.tip`.
- Vérifié : planche 4 vues et prise en main (Echelle-v3-avant-apres.jpg), tsc. Pas vérifié : la pose de l'échelle contre une falaise en jeu.
## 23/12 (nuit) — Perche v3 (branche claude/perche-v3)
- `actors/toy.ts`, bloc `pole`, refait d'après la planche interne perche.png : bambou doré, nœuds vert sauge en bourrelet, poignée en cuir vert croisé entre deux bagues dorées à 6 rivets (même place pour la main), embouts vert sauge ronds à rivets et collier doré, liane de part et d'autre de la poignée, fleur crème et feuilles. 1,5 m, `tip` et `carry` gardés.
- Vérifié : planche 4 vues + gros plan (Perche-v3-avant-apres.jpg), tsc. Pas vérifié : le saut à la perche en jeu.

## OÙ EN EST LE PROJET (22/12, 23 h 30 UTC) — à lire en premier
- Version à jouer : les 2 fichiers HTML de /mnt/project-files/jeu/ (identiques à ceux de la racine du dépôt, branche main). Ils pèsent environ 26 Mo (42 Mo avant la PR 98). Ce journal y est copié aussi.
- Le code source est dans game/ ; les HTML se reconstruisent avec `cd game && npm install && npm run build && node scripts_single.mjs`. Ne jamais modifier les HTML à la main.
- Intégré dans main depuis le 21/12 (PR 4 à 109, une par une, contrôlées après chaque fusion) :
  - Interface : style « île vivante » clair, téléphone à 9 applis, sac en bulle, établi à onglets (avec les coffres et la fabrication en plusieurs exemplaires), objectifs à tampons, étiquette « Objectif », téléphone utilisable au doigt.
  - Caméra : vue basse derrière le personnage (vue haute sur V), plus de blocages ni d'écran gris près du musée, silhouette derrière les bâtiments.
  - Décor : lumière, ciel, falaises, herbe, eau, neige, météo (pluie, neige, arc-en-ciel), vent, lune, fumée, mouettes, cascades, crépuscule et lueurs des lampes.
  - Intérieurs : maisons chaleureuses, boutique, mairie, musée, aéroport, réception du camping meublés, jardin autour de chaque intérieur, coin personnel de chaque habitant, papiers peints, sols, tapis, rideaux, meubles qu'on utilise.
  - Modèles 3D refaits : récoltes, objets du sac, fleurs (vraie espèce), meubles (salon, chambre, cuisine, déco, fête), outils (pelle, hache, filet, canne, arrosoir, lance-pierre, échelle, perche), poissons, insectes, statues du musée, 26 habitants.
  - Personnages : animations (pas selon le sol, portes qui s'ouvrent, manger, coudes, émotions), paroles et amitié des habitants, vie quotidienne.
  - Jeu : pêche à jauge, réactions de la pelle et des mains nues selon la matière, raretés par heure, plats utiles, prix et article du jour, marchands, îles de voyage, une fête par saison et un événement chaque samedi, Note de l'île, défi du jour.
  - Sons : pas, ambiance, musiques, voix, boutons, objets qui font un son.
  - Stabilité : plus d'objets qui flottent, tailles identiques au sol et en main, chutes posées au sol, plus d'arrêt en entrant dans les bâtiments, dialogues qui ne bloquent plus, sauvegarde exportable et importable.
  - Jeu à deux sans serveur (code de 5 lettres) : objets tombés partagés, horloge commune, droits des visiteurs.
- Pas vérifié en jouant pour de vrai : les sensations (caméra, sons, fluidité sur une vraie carte graphique) et une vraie partie à deux après toutes ces fusions. Les tests automatiques (démarrage, actions, 389 objets avec un modèle, aucune erreur JS) passent.
## 22/12 (nuit) — étape 8.3 : poissons, insectes, faune marine et fossiles (branche claude/project-thread-goumd8)
- Un modèle par espèce, en code : `world/poissons3d.ts` (26 poissons, et la classe `Geo` qui sert à tous), `world/marins3d.ts` (19 bêtes de mer et crabes), `world/insectes3d.ts` (55 insectes et petites bêtes), `world/fossiles3d.ts` (7 fossiles). Formes et matières partagées entre les exemplaires ; 95 créatures et 7 fossiles = 867 000 triangles si tout est affiché une fois.
- Conventions : tête vers +z, pattes à y = 0, ailes qui battent nommées `wl` et `wr`.
- Bug : la « Griffe de raptor » (id `plume`) montrait une plume, car le modèle suivait l'ancien id et pas le nom. C'est une griffe.
- Bug : l'aurore et la piéride avaient le même modèle, car le modèle était retrouvé par ses couleurs, identiques. Chaque `look` porte maintenant l'id de l'espèce (`data.ts`).
- Bug : la cigale était dans le tronc et les papillons dans les fleurs, car la distance était fixe quelle que soit la taille de l'arbre ou de la fleur. La vraie surface est mesurée. Sur un tronc : tête en haut ; posés, les papillons ouvrent et ferment les ailes doucement.
- Images du sac : escargot, scorpion, mante, fourmi, chenille et bernards de trois quarts ; fossiles vus de plus haut.
- Vérifié par captures : chaque modèle, les 107 images du sac, aquariums, tunnel, terrariums et vitrines du musée, quelques insectes sur l'île. Au clavier : poser un plat sur une table, se servir, manger. Filet essayé avec la touche Espace (machaon attrapé, montré, rangé). Saut du poisson et présentation lancés par script (thon, carpe). Pas vérifié : la jauge de pêche (code inchangé), à deux joueurs, fluidité sur une vraie carte graphique. Planches Creatures-*.jpg.
## 23/12 (nuit) — Canne à pêche v3 (branche claude/canne-v3)
- `actors/toy.ts`, bloc canne de `toolMeshBase` : refaite d'après la planche interne canne.png (même famille que la pelle, la hache et le filet v3). Poignée en cuir vert croisé en relief avec bagues dorées à rivets et bout en bois rond, canne plus effilée (0,023 → 0,0085), anneaux et pieds plus épais, bout en bille de bois, colliers dorés, moulinet plus gros (tambour 0,052, manivelle à bouton doré, fleur crème et feuilles). Longueur 1,4 m gardée.
- Vérifié : planche 4 vues avant/après (Canne-v3-avant-apres.jpg), tsc, scen. Pas vérifié : prise en main pendant la pêche sur une vraie carte graphique.

## 22/12 (soir) — étape 8.8 : papiers peints, sols et tapis (branche claude/project-thread-goumd8)
- Nouveau `world/matieres.ts` : 12 motifs de mur et 10 de sol, peints en 512 pixels et raccordés (avant : 64 pixels, le parquet ressemblait à des briques et les « parquets tressés » sortaient en moquette car ce motif n'existait pas dans le code). 12 papiers peints et 8 sols en plus au catalogue. Ajouter toujours à la FIN des listes `WALLPAPERS` et `FLOORINGS` : le numéro est enregistré dans les maisons.
- Toutes les pièces en profitent (boutique, mairie, musée, habitants), car `room()` prend ces matières.
- Correction : un papier peint choisi au catalogue depuis sa maison ne se voyait qu'après être sorti puis rentré. Il change maintenant tout de suite (`rhabiller`). Les vignettes du catalogue montrent la vraie matière.
- Nouveau `world/tapis3d.ts` : tapis botanique, patchwork et marin refaits, 3 nouveaux (marguerite, damier fleuri, couloir), tapis des habitants tissés à franges. Bruit de pas « pierre » sur les nouveaux sols durs.
- Vérifié par captures : 6 maisons, boutique, mairie, musée, 2 habitants, changement en direct. Pas vérifié : au clavier, à deux joueurs, fluidité sur une vraie carte graphique. Planches Matieres-interieurs.jpg et Matieres-en-jeu.jpg.

## 22/12 (soir) — plats cuisinés et tables des maisons (branche claude/project-thread-goumd8)
- Les plats `plat26_0` à `plat26_17` s'affichaient comme un cube bleu, car aucun modèle n'existait pour eux et le jeu prenait la forme de secours. Nouveau `world/plats3d.ts` : un vrai plat pour chacun, branché à la fin de `deco.ts` (`WORLD_MAKE.plat`), pas dans `props.ts` (import en boucle).
- `game/utiles.ts` : le couvert se met aussi sur les tables des maisons (clé `table:int:<maison>:<x>:<z>`, liée à la place de la table). Assis sur une chaise devant la table, Espace ouvre le repas. Ranger ou déplacer la table remet les plats dans le sac.
- Vérifié par script : 4 tables dressées, se servir assis, ranger une table mise. Planche Plats-cuisines.jpg. Pas vérifié : au clavier, à deux joueurs.

## 22/12 (soir) — aéroport dehors (7.5) et objets d'extérieur (8.5, branche claude/project-thread-goumd8)
- Aéroport (`world/airport.ts`, `props.ts seaplane()`, `deco.ts rails()/boardwalk2()`) : toit voûté, verrière, tour de contrôle, hydravion et garde-corps de corde refaits. Planche Decor-12-aeroport.jpg.
- `world/jardin3d.ts` (table `JARDIN`) : 6 nains, 2 flamants, 4 fontaines, 3 panneaux (celui de la carte dessine la vraie île), brouette, jardinière, boîte aux lettres, buisson fleuri, 3 feux, 2 barbecues.
- `world/loisirs3d.ts` (table `LOISIRS`) : 8 clôtures et grilles, 2 tentes, 2 tabourets, 2 ponts, distributeur, carrousel, grande roue. Chaque entrée remplace le modèle du même id à la fin de `deco.ts` ; ids, prix et tailles inchangés.
- Clôtures : `userData.bord` = largeur exacte de la case, les poteaux voisins se confondent (avant : deux poteaux côte à côte à chaque raccord).
- Toiles fines : la matière `OMBRE` (copie invisible un peu en dedans) fait l'ombre ; sinon la toile se raye de sa propre ombre.
- `game/utiles.ts` (nouveau) : la brouette se pousse (Espace), se charge comme un coffre et garde son chargement ; on met jusqu'à 4 plats ou fruits sur une table dehors (`edits['table:'+id]`), on se sert et on mange, debout ou assis.
- Bug corrigé : ranger un coffre plein dans le sac faisait perdre son contenu, car seul l'objet était repris et pas ce qu'il y avait dedans. Le jeu demande maintenant de le vider d'abord.
- Manèges : `userData.siege` donne la vraie place assise ; feux, manèges, distributeur, tente et pont en fer éclairent la nuit (`ECLAIRE` dans `island.ts`).
- Vérifié sur l'île TEST par script : pousser, buter contre un obstacle, poser, ranger pleine puis vide, dresser, se servir, ranger la table, s'asseoir, monter sur le carrousel et la roue ; de jour, de nuit, sous la neige. Planches Decor-13 et Decor-14. Pas vérifié : au clavier par une vraie personne, à deux joueurs, tables à l'intérieur des maisons (elles gardent l'ancien fonctionnement), fluidité sur une vraie carte graphique.
## 22/12 (19 h 45) — chutes d'objets au ralenti quand l'image rame
- **Cause** : le temps du jeu est limité à 0,05 s par image. À 2 images par seconde, une chute durait plus de 15 s : les bots mesuraient des objets encore en train de tomber (lait, tulipes « à 11-15 cm »). Une fois arrivés, ils touchaient bien le sol.
- **Correctif** : `updateDrops` reçoit le vrai temps écoulé (0,5 s au plus par image) et `pickups.js` le découpe en petits pas de 0,05 s.
- **Mesuré** : 96 chutes à 2 images par seconde, toutes au sol en 3 s (avant : 0 sur 72 au bout de 10 s).

## 22/12 (19 h) — contrôle de stabilité du jeu assemblé (après PR 77)
- Tests relancés sur main : dialogues, 292 changements d'outil, 445 chutes d'objets, collisions, objets flottants (île, bâtiments, 6 îles de voyage), pentes et grille : aucune erreur.
- Corrigé (`world/shopdeco.ts`) : panneaux de l'aéroport décrochés du poteau et flèche à l'envers au dos (`signpost`, maintenant de vraies planches en flèche), tablette de la boîte à idées de la mairie qui flottait à 9 cm, porte-parapluies de la boutique qu'on traversait.
- Reste : l'entrée du musée prend 0,6 à 0,8 s sous l'écran noir (machine de test sans carte graphique).

## 22/12 (19 h) — lumières du soir et de la nuit (3.4 et 3.5, branche claude/project-thread-goumd8)
- Avant : une tache claire posée au sol devant les portes et 8 vraies lumières au plus ; les murs, arbres et personnages restaient sombres. Nouveau `game/src/world/lueurs.ts` : toutes les lampes de l'île (lampadaires posés, lanternes, fenêtres) sont écrites dans une carte de lumière vue du dessus, que chaque matériau lit une fois. Tout ce qui est près d'une lampe s'éclaire en doré, et le coût ne dépend plus du nombre de lampes. Les PointLight des lampes posées restent éteintes (`light.intensity` sert toujours de marche/arrêt). `lightPool` et `island.pools` sont supprimés.
- `island.lueurs()` donne la liste des lampes ; ajouter un bâtiment lumineux = une ligne dedans. `lueurs.ts` doit rester le premier import de `main.ts`.
- Aube et crépuscule rose et or, nuit plus bleue et plus lisible (`updateLight` dans `game.ts`), fenêtres des maisons plus vives la nuit (`VITRE` dans `deco.ts`).
- Vu à 6 h, 7 h, 18 h, 19 h, 21 h, 22 h et 23 h, en été et en hiver, devant tous les bâtiments. Planche : planches/Decor-11-soir-nuit.jpg. Pas vérifié : fluidité sur une vraie carte graphique, allumer et éteindre un lampadaire à la main.

## 22/12 (15 h 30) — façades des maisons des habitants (7.8, branche claude/project-thread-goumd8)
- Avant : toutes les maisons d'habitants étaient identiques (crépi beige), seul le toit changeait. Nouveau `game/src/world/maisonsHab.ts` : `LOOKS[id]` décrit la maison de chacun des 10 habitants (matière et couleur des murs, toit, hauteur du pignon, porte, volets, fleurs, forme de la fenêtre du haut, enseigne, objets devant, boîte aux lettres). `maison26()` (`deco.ts`) prend ce descriptif en 5e paramètre ; sans lui, rien ne change (maison de la joueuse).
- Collisions (`island.ts`) : murs fixes dans `wallRect` pour ces maisons, boîte aux lettres solide. Outil de test : `window.__maison(id)`.
- Vérifié : les 10 maisons de jour et 4 de nuit, village en été et en hiver, passage libre jusqu'à la porte des 6 maisons de l'île TEST. Planche : planches/Decor-10-maisons-habitants.jpg. Pas vérifié : arriver à pied en jouant, à deux joueurs, fluidité sur une vraie carte graphique.

## 22/12 (14 h 30) — cascades et îles de voyage (branche claude/project-thread-goumd8)
- Cascades (`island.ts` `addFalls`) : l'écume faite de boules blanches et les tirets gris sont supprimés. Nouvelle fonction `ecume()` dans `details3d.ts` : brume qui monte et mousse qui s'étale sur l'eau, teintée la nuit. Le rideau suit la vraie pente de l'eau (avant : l'axe de la case, donc de travers sur les côtes en biais) et l'eau arrive à plat avant de se courber. Pas de gros rocher à moins de 2,9 m d'une chute.
- Certaines chutes n'avaient ni rideau ni écume (case trouvée au ras de la berge, ou rivière qui tourne) : recentrage sur l'eau et sur l'arête, largeur jusqu'à 5,5 m.
- Falaises de mer (`terrain.ts`, attribut `mer`) : plus de bande verte au milieu de la paroi.
- Îles de voyage (`buildMystery`, `scatter`) : plus d'arbres, moins de rochers ; bambous en bosquets (une case libre autour de chacun), fleurs rares en massifs d'une couleur, cerisiers en fleurs sur l'île aux fleurs, sol de sous-bois sur l'île aux champignons (`ground: 'foret'`), herbe tropicale moins fluo, plus de fleurs dans la neige de l'île givrée. Mêmes quantités d'objets rares qu'avant.
- Vu : 4 îles de départ différentes, les 6 îles de voyage, les 4 saisons. Planche : planches/Decor-9-cascades-iles.jpg. Pas vérifié : fluidité sur une vraie carte graphique, île visitée à deux.
## 23/12 (nuit) — URGENT : le jeu ne démarrait plus du mercredi au vendredi
- Cause : `visitInfo40()` (visiteuse de la semaine, PR 9.7, du mercredi au vendredi) lisait `this.save.visit40` alors que l'île se charge avant la lecture de la partie (`this.save` vide) → erreur au lancement, jeu bloqué sur le chargement. Le mardi la fonction s'arrêtait avant, d'où un bug invisible jusqu'au mercredi 23/12.
- Correctif : `if (!this.save) return null;` en tête de visitInfo40 (game.ts). Vérifié : la version TEST démarre (12 s ici), aucune erreur.
- Dialogue : padding haut 26 → 40 px (theme-clair.css) : le ruban du nom couvrait la 1re ligne, aussi en 960×540.

## 22/12 (nuit) — 3.2 personnage jamais perdu (en cours)
- `game.ts` updateSilhouette : silhouette aussi quand le feuillage d'un arbre cache tout le personnage (tête et taille) ; la caméra ne bouge pas pour un arbre et rien ne devient transparent.
- (RETIRÉ le 23/12) Caméra « jamais sous la mer » : elle se mettait juste sous le plancher du ponton de l'aéroport (heightAt ignore le ponton). Retour au comportement d'avant, mesuré meilleur par les bots.
- (RETIRÉ le 23/12) Essai : aide anti-toit active pendant la rotation. Mesure des bots : sauts de 3 m et caméra sous le ponton de l'aéroport, moins bien que main. La rotation coupe de nouveau l'aide 2,5 s, comme avant.
- Relevé : tests/_rv_cache.mjs (hors dépôt) — 56 endroits × 8 directions ; arbres = principale cause restante (silhouette désormais).

## 22/12 (soir) — caméra (toit de la place) et 10.7 téléphone
- `game.ts` : camManual() se base sur camInputT (posé par la souris, la molette, le doigt) ; camClear : crans 0,8 et 0,92 + mode camUnder (sous un auvent) ; camPull et le lissage de la caméra en temps réel ; caméra posée d'un coup si la cible bouge de plus de 4 m (camPrevT) ; fps tourné vers ui.talkingTo en dialogue ; cycleCam() (touche V) ; bindTouchCam() (un doigt tourne, deux doigts zooment) ; slingReady().
- `ui.ts` buildJoystick : classe .tactile, A sur pointerdown/up (lance-pierre), bouton .vuebtn. `theme-clair.css` : bloc « TÉLÉPHONE ET TABLETTE AU DOIGT » (.ui.tactile …) et dialogue sur écran bas.

## 22/12 (soir) — 10.8 ménage du code et poids du jeu
- `scripts_single.mjs` : chaque .glb est compressé en gzip (niveau 9) avant le base64 (`data:application/gzip;base64,`). `models.ts` décompresse avec DecompressionStream (ancien format data:model/gltf-binary toujours lu). HTML : 41,7 → 25,7 Mo.
- `public/skel.glb` recompressé avec gltf-transform meshopt (comme les autres sets ; models.ts dequant déjà en place) : 5,3 → 2 Mo. nature.glb laissé tel quel (arbres).
- Code mort : `src/world/genac.ts` et `src/ui/mapdraw.ts` déplacés dans `game/archives/` (non importés) ; `bugMeshOld`, `shellOld` supprimés de props.ts. Note : le reste des fonctions exportées non utilisées est déjà retiré du fichier par Vite (tree-shaking), les enlever ne réduirait pas le poids.

## 22/12 (soir) — 10.6 réglage d'image adapté à l'ordinateur
- `game/src/game/qualite.ts` (nouveau) : finesse(niveau, w, h) plafonne les pixels calculés ; deviner(carte graphique) ; QualiteAuto.mesure(vrai dt) baisse/remonte, mémorisé dans localStorage `ile-qualite-auto` (par carte graphique).
- `game.ts` : settings.quality 'auto' par défaut (l'ancien défaut 'moyenne' migre une fois, drapeau qualV2), qEff() remplace S.quality partout, qTick() après chaque rendu, resize() applique finesse().
- `ui.ts` : bouton Auto + ligne « En ce moment : … (N images par seconde) ».

## 22/12 (soir) — 10.5 exporter / importer sa partie (branche claude/project-thread-jpuch8)
- `game/src/core/partie.ts` (nouveau) : lirePartie / exporterPartie (fichier ma-petite-ile[-TEST]-date.json, format « petite-ile-a-deux/partie » v1, toutes les clés ile-* sauf ile-moi, ile-heberge, ile-rejoindre) / lireFichier (vérifications, messages simples) / importerPartie (copie ile-secours-avant-import puis remplacement).
- `ui.ts` : onglet Ma partie, boutons Exporter / Importer, fenêtre de confirmation (personnage, Poufs, date) ; net.wiped=true avant le rechargement pour ne pas réécrire par-dessus.
- `main.ts` : la version TEST n'efface plus à chaque nouvelle version ; seulement si TEST:__boot est resté « en-cours » (lancement raté), avec copie dans TEST:__secours. main.ts garde getItem/setItem d'origine dans window.__ileRawGet/__ileRawSet.

## 22/12 (14 h) — amitié avec les habitants (6.11, branche claude/project-thread-v6fc3b)
- Textes dans `core/amis.ts` (fiche par habitant : anniversaire, goûts, demandes, lettres…), fonctionnement dans `game/amitie.ts` (`game.amitie`), écrans dans `ui/amis.ts`.
- Une demande par jour et par habitant : apporter un objet, porter un mot à un autre, retrouver un baluchon égaré (posé seulement là où on peut aller). Aucun délai, aucune punition.
- Un cadeau par jour et par habitant : adoré, aimé ou neutre ; les goûts découverts restent notés. Un cadeau adoré ramène une lettre le lendemain.
- 6 paliers d'amitié (0, 3, 8, 16, 28, 45 points) ; les anciennes sauvegardes gardent leurs points (`save.friends`). Les secrets s'ouvrent au premier cœur.
- Appli « Courrier » (lettres, cadeaux joints) et appli « Habitants » refaite (portraits, cœurs, goûts, souvenirs, son propre anniversaire à choisir).
- Anniversaires : chapeau de fête, amis réunis devant la maison de 11 h à 20 h 30. Essai : `window.__jour = +new Date(2027, 1, 14)` (Mochi).
- Les habitants sortent et rentrent par la porte ouverte, au lieu d'apparaître devant.
- Vérifié : demandes, cadeaux, 40 jours de courrier, sac plein, vieille sauvegarde, dialogues (0 erreur), 4 bots (0 erreur). Pas vérifié : à deux, 10 habitants à la fois, vraie carte graphique.

## 22/12 (11 h 30) — paroles des habitants (6.10, branche claude/project-thread-v6fc3b)
- Avant : 3 phrases par habitant, tirées au hasard, plus 3 réponses identiques pour tous : on entendait vite deux fois la même chose.
- `game/src/core/paroles.ts` : 51 ou 52 phrases par habitant, une par ligne, avec leurs conditions (format expliqué en tête du fichier). Pour en ajouter : une ligne de plus à la fin de la liste de l'habitant.
- `game/src/game/parler.ts` : choix de la phrase, mémoire du jour dans `save.dits`, et faits du jour (`save.daily['fait:peche']`…). `game.converser()` : la même conversation dehors et chez l'habitant.
- Mesuré : 60 bonjours et 5 « Comment ça va ? » par habitant dans une journée, 0 phrase répétée, 24 à 27 phrases différentes chacun ; ensuite il sourit au lieu de se répéter.

## 22/12 — jardin autour des intérieurs (branche claude/project-thread-5xw19h)
- Nouveau `game/src/world/abords.ts` : `abords(g, w, d, {hgt, sides, back, doorX, skin, centre, pins, seed})`. Retire la pelouse simple de `room()` (désormais dans un groupe `lawn32`) et pose autour de la pièce : herbe texturée (grande, pour ne plus voir le noir), parement de pierre extérieur, allée de dalles, placette (fontaine ou feu de camp), lanternes, bancs, lampadaires, massifs de fleurs, buissons, haie, 2 rangées d'arbres (`natureTree`, modèles inchangés). Rien de solide.
- Branché dans : `shopInterior`, `mairieInterior` (pas la tente de la mairie), `museumInterior` (devant le rez-de-chaussée, à la place de la dalle 0x254751 ; les pelouses des sous-salles sont masquées), `airportInterior`, `tentInterior` et `campReceptionInterior` (sapins, feu, rondins, sans pierre), `houseInterior`.
- Vérifié sur l'île TEST : captures de chaque intérieur, caméra droite et tournée, aucune erreur JS. Pas mesuré : images par seconde sur son PC (beaucoup d'arbres en plus dans chaque intérieur).

## 22/12 (11 h) — habitants : déplacements et vie quotidienne (6.8 et 6.9, branche claude/project-thread-v6fc3b)
- Avant : les habitants marchaient en ligne droite vers un point au hasard et s'arrêtaient au premier obstacle ; ils apparaissaient ou disparaissaient toutes les 90 minutes de jeu.
- `game/src/game/chemins.ts` : recherche de chemin sur une grille de 0,5 m. Pour envoyer quelqu'un : `n.target = point` ; `n.target` redevient null à l'arrivée, `n.navFail` = inaccessible. La carte se refait seule quand un arbre, une clôture, un pont, un meuble ou un bâtiment change.
- `game/src/game/vieHabitants.ts` : `RYTHME` (lever, coucher, goûts de chacun), `programme()` (qui fait quoi, même résultat pour les deux joueurs), `Vie` (gestes, objets en main, entrée et sortie par la porte). Occupation différente toutes les 4 minutes réelles ; sous la pluie, presque tout le monde s'abrite.
- `game.isHome(id)` répond maintenant selon ce qu'on voit (habitant rentré par sa porte). Branché dans `main.ts` après `animPersos.ts`.
- Mesuré : 6 habitants, 2 min 30 de marche à travers l'île, 0 position dans un obstacle, distance minimale entre deux personnes 62 cm, environ 0,5 ms par image. Vu en jeu à 3 h, 8 h, 12 h 30, 16 h, 19 h 30, 22 h. Tests des dialogues sans erreur. Pas vérifié : à deux joueurs, sur l'île neuve avec les 10 habitants.

## 22/12 (14 h) — caméra : vrais rayons au lieu de boîtes (branche claude/project-thread-jpuch8)
- `game.ts` `camHit(from,to)` : Raycaster sur les bâtiments à moins de 20 m de leur boîte (`camNear`, refait toutes les 0,5 s), dans les deux sens (faces simples), sols/pontons ignorés (normale verticale près des pieds), objets transparents ignorés.
- `camWall` (V) : distance = premier mur − 0,3 m (plus de minimum qui passait à travers). `camClear` : mêmes rayons une image sur trois, montée dt×3.
- `updateSilhouette` : visibilité par `camHit` ; renderOrder 1000 aussi pour les maillages animés (plus de tache de l'outil sur la tête).

## 22/12 (6 h) — nouveaux modèles des habitants (feuille de route 6.7, branche claude/project-thread-v6fc3b)
- 26 personnages remodelés d'après la planche 12 : 10 habitants, 4 membres du personnel, 4 visiteurs, 3 marchands, 4 campeurs, le pilote. Tête plus petite, vrais bras et jambes, vêtements modelés, tissus et pelage peints.
- `blender/habitants.py` (générateur) et `blender/habitants_pack.sh` (assemble et compresse, ~40 s ; on peut ne refaire que certains ids) → `game/public/habitants.glb` (3,5 Mo ; chaque HTML passe d'environ 35 à 41 Mo).
- `game/src/actors/habitants3d.ts` : place des yeux, joues, bouche, mains, assise. `toy.ts` : `Look.hab` (id du modèle) ; si le modèle manque, l'ancien est utilisé. `game.ts` et `data.ts` : `hab` donné à chaque personnage. Aucun changement pour le joueur.
- Vérifié : dehors jour et nuit, assis sur un banc, en marche, en dialogue, dans mairie, boutique, musée, aéroport ; tests des dialogues (TEST, jeu, touches, vieilles sauvegardes) sans erreur ; bots dialogues, bâtiments, absurde : 0 erreur JavaScript. Pas vérifié : à deux joueurs, sur une vraie carte graphique, camping et marchands un par un en jeu (vus en planche).
- Les 2 HTML ne sont pas reconstruits dans cette branche, c'est l'intégrateur qui le fait.

## 21/12 (13 h) — intérieurs des maisons chaleureux (branche claude/project-thread-5xw19h)
- Nouveau fichier `game/src/world/cosy.ts` : `cosyRoom(g, w, d, graine, {art})` habille toutes les pièces de maison (joueur 10×10 / 15×15 et habitants) : lambris, cimaise, plinthes, colombages (poteaux d'angle + sablières, rien au plafond), fenêtres (vue jardin, nuit étoilée si 19 h 30 → 5 h 30 ; `window.__forceHour` respecté), rideaux à plis + embrasses, appliques, lumière chaude, taches de soleil, tableau, paillasson. Aucun solide ajouté : `refreshInterior` vide `I.solids`, donc tout ce décor est volontairement non bloquant.
- `starterFurniture(w, d)` : 9 meubles de départ sur des centres de cases. `game.ts` `enter()` les pose via `net.edit('int:'+id)` seulement pour sa propre maison, chez soi, quand `int:` n'existe pas encore (une maison déjà meublée ou vidée n'est pas touchée).
- `interior.ts` `houseInterior` : les 2 petits carrés bleus sont remplacés par `cosyRoom`.
- Vérifié sur l'île TEST : captures maison 10×10 jour/nuit, caméra tournée, maison d'habitant 7×7 ; aucune erreur JS. Pas vérifié : à deux joueurs (les meubles de départ passent par le même chemin que les meubles posés).

## 22/12 (11 h) — objets qui font un son
- Nouveau `game/src/son/objets.ts` : horloge, fontaines (les 4 modèles, avant une seule), ruches (le jour, hors hiver et pluie), cuisine et bouilloire, pop-corn, manège et grande roue (petite valse écrite pour le jeu), distributeur et frigo, aquariums du musée, feu à l'accueil du camping. Le son grandit en s'approchant. Ajouter un objet = une ligne dans REGLES.
- Vérifié avec `animations/films_sons/essai_objets.mjs` : chaque objet posé puis retiré, musée, aéroport, camping, sans erreur. Pas vérifié : à l'oreille ; frigo, bouilloire et grande roue pas essayés un par un.

## 22/12 (6 h) — sons de l'île : bruits de pas et ambiance (branche claude/project-thread-yl6f8t)
Avant : aucun bruit de pas, aucune ambiance, et le bruit de porte était demandé par le jeu mais n'existait pas (`play('door')` sans cas dans `sfx.ts`, donc muet).
- Nouveau dossier `game/src/son/`. Tout est calculé par le code, aucun fichier audio, marche hors ligne.
  - `dsp.ts` : outils (bruit, filtres, résonances, grains, mise au bon volume). Fonctions pures, utilisables dans Node.
  - `pas.ts` : 10 sols (herbe, sable, sable mouillé, neige, terre, gravier, pierre, bois, tapis, eau) × 6 variantes, jamais deux fois la même d'affilée.
  - `ambiance.ts` : boucles (mer, vent, feuilles, rivière, cascade, grillons, feu, pluie), vagues une par une, chants (merle, mésange, moineau, coucou, tourterelle, goéland, chouette, grenouille).
  - `chef.ts` : règle tout selon le lieu, l'heure, la saison ; distance et côté gauche/droite ; étouffé dans les bâtiments, plus discret pendant un dialogue, coupé si l'onglet est caché.
  - `index.ts` : `window.__son` (journal des sons joués, pour les tests) et `window.__sonPas`.
- **Dépendance** : les pas sont déclenchés par `animPersos.ts` de la branche claude/project-thread-hb333j (événement au contact du pied). Tant qu'elle n'est pas dans main, les pas restent muets ; l'ambiance marche sans elle.
- Branchements pour les autres fils : `window.__vent` (0 à 1) commande le vent entendu ; `window.__pluie` (0 à 1) fait entendre la pluie et taire les oiseaux. Absents = brise automatique, pas de pluie.
- Musique (même PR) : l'ancien générateur au hasard de `sfx.ts` est remplacé. `partitions.ts` = 8 airs écrits pour le jeu (4 saisons, boutique, musée, mairie, aéroport), chaque saison jouée autrement le matin, le jour, le soir et la nuit ; `instruments.ts` = guitare, piano doux, boîte à musique, marimba, ocarina, nappe, basse, shaker ; `musique.ts` choisit l'air, fond de l'un à l'autre et laisse 14 à 34 s de silence entre deux tours. `sfx.startMusic()` existe toujours. Vérifié dans le jeu : chaque moment, chaque bâtiment, silence, tour suivant, coupure. `window.__neige` (0 à 1) étouffe l'ambiance.
- Boutons et gestes (`gestes.ts`) : clic, survol, ouverture et fermeture des fenêtres, curseurs, saut et réception, saluer, ramasser, s'asseoir, se lever, changer d'outil, nager, grimper. Joués seulement si le jeu n'a pas déjà un son pour l'action (`sfx.dernier`). Sons « pièces », « clic » et « cran » de `sfx.ts` adoucis (ils étaient en onde carrée, aigres).
- Voix (`voix.ts`) : babil par personnage (hauteur, taille de bouche, souffle, rythme), une syllabe suit les lettres affichées, monte sur une question, se tait dès qu'on passe la réplique. `sfx.babble(texte, _, nom)` : sans nom (pont, panneau), pas de voix. Réglage des personnages : table PERSOS.
- Vérifié dans le jeu : `essai_gestes.mjs` (sac, téléphone, réglages, saut, assise, dialogue, réplique passée), sans erreur. Pas essayé : clavier tactile, nage, échelle.
- Réglages : Paramètres → Son → nouveau curseur « Ambiance (vagues, vent, oiseaux) » (`settings.amb`, 70 par défaut).
- Bruit de porte ajouté dans `core/sfx.ts`.
- Vérifié (vrai jeu, île TEST, avec la branche des animations fusionnée) : bons sons à la plage, rivière, cascade, forêt, nuit d'été et d'hiver ; pas sur neige, sable, sable mouillé et parquet ; tapis reconnu ; aucune erreur. Outils : `animations/films_sons/`.
- Pas vérifié : le rendu à l'oreille (personne ici ne peut écouter), les vrais haut-parleurs, à deux joueurs. La pluie de l'île (`meteo.ts`) déclenche bien son son, essayé après fusion de main.
## 22/12 (1 h 30) — analyse des jeux de référence (branche claude/project-thread-ydl14u)
- Nouveau `conception/REGLES_COSY.md` : règles concrètes pour tous les fils (modèles, outils par matière, son, vie, lumière, caméra, interface, habitants, économie) et ordre de priorité. Analyse complète : lien en tête du fichier.
- `TODO.md` : 10 chantiers ajoutés dans l'ordre. Aucun code du jeu modifié.
- Constat vérifié dans le code de main : pas de bruit de pas ni d'ambiance, pas de vent dans les arbres ni de pluie, une seule musique par saison, prix de vente fixes, fabrication depuis le sac seulement. Captures faites en hiver sans carte graphique ; son non écouté.

## 22/12 (1 h 50) — feuille de route jusqu'à l'accès anticipé (branche claude/project-thread-ydl14u)
- Nouveau `conception/FEUILLE_DE_ROUTE.md` : 11 étapes (0 à 10), une centaine d'éléments avec critère « Fini quand » et état, conditions de l'accès anticipé, choix à ne jamais casser, suite après l'accès anticipé, et tableau qui relie chaque demande de la créatrice aux lignes. Copie dans /mnt/project-files/conception/. Aucun code du jeu modifié.
- Les états viennent du suivi des fils et de TODO.md, pas d'un nouvel essai en jeu.

## Où est la version à jour (important) — CHANGÉ le 21/12 à 5 h
- **Le code source à jour est maintenant dans `game/`** (Vite + TypeScript + three.js). Les 2 HTML à la racine sont **construits depuis ce source** :
  `cd game && npm install && npm run build && node scripts_single.mjs` (écrit les 2 HTML à la racine ; `OUT=/autre/dossier` pour écrire ailleurs).
- Ne plus modifier les HTML à la main ni par scripts de remplacement : modifier `game/src/`, puis reconstruire.
- Le `.zip` (19/12) est gardé tel quel comme archive, il est dépassé.
- Les anciens scripts `conception/retours/*.py` (dont corrections34.py) ne servent plus que d'historique : leur contenu est dans le source.

## 23/12 (nuit) — longue partie à deux
- `bots/duo/duo7.mjs` : 6 tours (récolte et ramassage, objets posés et déplacés, coffre, musée, entrer/sortir de maison, voyage de l'invitée, coupure et reconnexion), puis comparaison complète : 160 modifications d'île identiques, 47 objets à l'écran identiques, même musée, coffre exact (6 bois), 12/12 fruits ramassés, aucune erreur. 19/19.
- Reste : une heure sur deux vrais PC (Lynda).

## 22/12 (nuit) — nouveautés du soir vérifiées à deux
- `meubles89.ts` : état des meubles (allumé, ouvert) = modification de l'île `meuble:<maison>:x:z` (lire/ecrire) sur l'île de la maison ; ailleurs, save.meubles89 comme avant. `Game.onEdit` : `meuble:` → `restaurerMeubles`. Permis en visite.
- Note de l'île : meilleure note récompensée gardée aussi dans `shared.note72` (fusion = maximum) : une seule récompense pour l'île.
- `Game.onEdit` (état partagé) : `refreshMuseum` aussi chez l'hôte et l'invitée (avant : seulement dans Claude).
- Test : `bots/duo/duo6.mjs` 5/5.

## 22/12 (nuit) — à deux : 10.1 mêmes droits sans conflit, 10.4 autorisations
- `Net.onCheck` (chez l'hôte, avant d'accepter une modif d'invitée) → `Game.checkEdit` : `canPlaceObj` / `canBuild` sur l'île de l'hôte ; refus = message `refused` → l'invitée remet l'état (`cur`) et `Game.editRefused` rend l'objet ou le plan.
- `dropFruits(tree, claimed)` : à deux, `net.op('pick', 'shook:i,j@jour@ancien')` d'abord ; un seul des deux fait tomber les fruits.
- Autorisations : `shared.rights[id] = 'visite'` (sinon « ami », tout permis). `Game.visitorOk` : cueillir, ramasser, animaux, petits boulots, sa propre maison. Vérifié chez l'hôte (`checkVisitor`) et dès l'invitée (`Net.onLocalCheck`).
  Chez l'hôte, `rights` et `perms[hôte]` reçus d'une invitée sont ignorés. Boutons `data-droit` dans l'appli Joueurs (ui.ts).
- 10.3 : battement de cœur (net.ts) : l'invitée envoie un `ping` toutes les 4 s ; sans réponse depuis 12 s → `lostFn` → reconnexion. Robuste aux onglets en arrière-plan (on ne juge qu'un ping resté sans réponse).
  L'hôte retire une amie sans nouvelles depuis 2 min. Délai d'une tentative de reconnexion : 30 s (un PC chargé met parfois > 15 s). `window.__duoLog = 1` affiche le détail de la connexion.
- Tests : `bots/duo/duo.mjs` 10/10, `duo2.mjs` 10/10, `duo3.mjs` 4/4, `duo4.mjs` 6/6, `duo5.mjs` 3/3.

## 22/12 (soir) — à deux : objets tombés partagés, horloge commune
- `Game.duoDrops` enveloppe `Island.prototype.drop` : sur l'île de la maison et à deux, chaque objet tombé reçoit une clé `<joueur>:<n>` et part aux autres (`net.emote({drop})`) ; `remoteDrop` le recrée chez eux.
  Ramassage : `collectDrops` demande `net.op('pick')` → `Game.pickOp` chez l'hôte (le premier gagne), puis `emote({pick})` retire l'objet partout.
  Arbre secoué par l'autre : `island.ts` retire seulement les fruits de l'arbre (les vrais fruits arrivent en objets partagés) ; `__shookLocal` évite de le faire pour soi.
- `net.ts setClock` : l'invitée remplace `Date` par une version décalée sur l'horloge de l'hôte (message `welcome.now`, puis `ping`/`pong` toutes les 30 s ; corrigé seulement au-delà de 3 s).
- Tests : `bots/duo/duo.mjs` (10/10) et `duo2.mjs` (10/10).
Pas vérifié : deux vrais PC, fuseaux horaires différents (le jour du jeu suit la date locale).

## 22/12 : feuille de route 9.9, fêtes et surprises (branche claude/roadmap-9-9)
- Une fête par saison, à date fixe (vraie date) : fleurs le 20 avril, port le 21 juillet, récoltes le 31 octobre, lumières le 24 décembre (game.ts FEST40).
- Le jour de la fête : guirlande d'ampoules et fanions autour de la place de la mairie (festDecor40, jamais collée à un bâtiment), message d'accueil, et Mme Brindille offre un cadeau de fête une fois par an (« La fête ! »). Sac plein : elle garde le cadeau.
- Trois jours avant : rappel « Plus que N jours avant… ». La gazette (panneau, onglet Fêtes) donne la prochaine fête et le compte à rebours.
- Chaque samedi, un petit événement à tour de rôle : tournoi de pêche (5 poissons), chasse aux insectes (5), cueillette de fleurs (8). Compteur à chaque prise, récompense 2 cadeaux et 1 billet d'avion (weekEvent40, eventTick40, save.event40).
- Testé (date forcée au 24/12 puis samedi) : décor posé, cadeau donné une seule fois, tournoi réussi après 5 prises, aucune erreur.

## 22/12 — 9.8 îles de voyage (branche claude/roadmap-9-8, par-dessus 9.7)
`game/src/game/game.ts` : à chaque voyage, chaque bestiole exclusive de l'île se montre au moins une fois (avant : les plus rares pouvaient manquer, fossiles et champignons n'en montraient aucune) ; à l'arrivée, le message dit ce qu'on ne trouve que là et ce qui manque encore au musée (tripNews40) ; Capitaine Plume dit combien de bestioles lointaines manquent (tripMissing40).
`game/src/core/data.ts` : les bestioles exclusives n'ont pas d'heure de sortie sur leur île.
Testé (Playwright) : les 6 îles, arrivée sur la terre ferme, pilote à 1,6 m, bestioles exclusives présentes, retour à la maison sans nager, aucune erreur.

## 22/12 — 9.7 marchands et visiteurs (branche claude/roadmap-9-7, par-dessus 9.6)
`game/src/game/game.ts` (méthodes *40 avant spawnDaily) :
- Emploi du temps fixe des marchands (MERCH40) : lundi fleuriste, mardi tisserande, mercredi colporteur, jeudi verger, vendredi plans, samedi art, dimanche matin navets. Ils viennent chaque jour (avant : tirés au hasard, absents 1 jour sur 5). Mme Brindille donne le programme (« Qui vient sur la place ? »).
- Stock : ce que la joueuse n'a pas encore (sac, maison, île : owned40) passe devant.
- Visiteuse de passage (VISIT40, 4 personnages, une par semaine) du mercredi au vendredi près du camping ou de la mairie : elle se présente, demande une bestiole ou un fruit de saison, offre un meuble si on le lui apporte, dit au revoir le vendredi. État dans save.visit40.
Testé (Playwright, jour simulé) : visiteuse, demande, don, cadeau reçu ; programme ; stock trié.

## 22/12 — 9.6 économie de base (branche claude/roadmap-9-6, par-dessus 9.5)
`game/src/game/game.ts` : dayMult40 (prix du jour par famille, ×0,85 à ×1,2, mêmes chiffres pour les deux joueuses car tirés de la date), featured40 (article du jour ×1,5), sellPrice40 utilisé par la vente, marketNews40 annoncé par Bastien et en titre de la fenêtre de vente.
Équilibre vérifié sur le papier : /mnt/project-files/conception/economie-9-6.md (pêche ≈ ×3,8 le potager seul, depuis que les poissons rares sont vraiment rares). Commandes d'habitants : fil des habitants (PR 65).

## 22/12 — 9.5 potager vérifié, plats utiles (branche claude/roadmap-9-5, par-dessus 9.4)
Récolte vérifiée de bout en bout (Playwright) : semer une tomate, la laisser mûrir (pousse pendant qu'on joue, tick de 15 s), Espace = 3 tomates, la case se libère.
`game/src/game/game.ts` : manger un plat cuisiné donne un effet de 8 minutes (save.buff40) — poisson ou citron : pêche facile (zone de la jauge +30 %) ; fruits : chance (raretés deux fois plus fréquentes) ; légumes, pain, brochette : course rapide (+20 %). Le carnet de cuisine dit l'effet de chaque recette. pickRare40/rareW40 : poissons tirés selon leur rareté (avant : tous aussi fréquents), insectes pareil.
`game/src/ui/ui.ts` + `theme-clair.css` : petit rappel « Course rapide · 7 min » en haut à gauche.

## 22/12 — 9.4 raretés par heure, don au musée qui fait plaisir (branche claude/roadmap-9-4)
`game/src/core/data.ts` : champ `hours` sur les bestioles (table HOURS40, heure du jeu, peut passer minuit), `hourOk`, `hoursLabel`. 41 poissons et insectes ont maintenant des heures de sortie (thon le matin, espadon le soir, papillons le jour, luciole bleue la nuit…).
`game/src/game/game.ts` : apparition, insectes surprises et départ des bestioles tiennent compte de l'heure. `donateLine40` : Prof. Mottie dit où et quand on trouve la bestiole, où en est le musée (N sur 107), offre un billet d'avion tous les 10 dons et trois pour une collection complète (poissons, insectes, fossiles) ; le personnage saute de joie.
`game/src/ui/ui.ts` : l'encyclopédie affiche les heures et ne marque « en ce moment » que si l'heure convient.
Difficulté de la pêche : jauge de l'autre fil (PR 2, 62) gardée telle quelle.
Testé (Playwright) : don d'un thon au 10e don → texte + billet ; fossile ; apparition sans erreur.
## 22/12 (14 h 30) — objets tombés : posés exactement au sol (relevé par les bots)
- **Cause** : un objet tombé s'arrêtait toujours à 10 cm du sol, mesurés depuis son point d'origine et dans une inclinaison au hasard. Selon sa forme il flottait (brochette, navet, graines) ou s'enfonçait (flocon, cosmos).
- **Correctif** : `world/pose.ts` (nouveau) calcule le point le plus bas du vrai modèle ; `pickups.js` s'en sert pendant la chute et au repos. L'objet se remet debout, ou se couche s'il est haut et fin. Même chose pour le cadeau du ballon et les fruits que l'autre joueur fait tomber. Les objets tombés ont une ombre.
- **Mesuré** : 445 objets, écart 0,00 cm ; 7 sortes d'arbres fruitiers secoués pour de vrai, 21 fruits, écart 0. Pas testés en jeu : le cadeau du ballon et la partie à deux.

## 22/12 (11 h 30) — objets qui flottent, tailles, pentes (feuille de route 0.4, 0.5, 0.6)
- **Flottants** (recherche automatique par petits cubes de 6 cm reliés au sol ; île TEST, 6 bâtiments, 6 îles de voyage) : banc de la boutique, sachets, pots, caisse, sacs à dos et combinaison dans la boutique, écrans de l'aéroport, lanternes du camping (pendues dans le vide, maintenant sur les poteaux), chapeaux des piliers de pont (`lowCaps`), bâche de l'étal de miel (`honeyStall`), flocon.
- **Tailles** : `worldItem()` (props.ts) est la seule taille d'un objet dans le monde : au sol = en main (avant 1,3 contre 1,8 fois). Fruits au sol = fruits dans l'arbre. Coquillages, champignons, cristaux et flocons à ramasser utilisent le même modèle que dans la main (`groundItem`). Insectes vivants 1,5 fois plus grands (13 cm avant, invisibles) et montrés de dessus à la même taille.
- Une bête posée au sol était un cube bleu : corrigé.
- **Pentes et grille** : aucune pente sans falaise (3 îles mesurées), arbres et plantes au centre de leur case, une seule plante par case (2 doublons corrigés). Carré beige puis liseré vert en haut des falaises près de la mer : retirés.

## 22/12 (6 h) — caméra : boîtes des murs, silhouette rare (branche claude/project-thread-jpuch8)
- `game.ts` `camObsUpdate` : une boîte par morceau haut (mur > 1,8 m, ou toit au-dessus de 1,8 m), au lieu d'une boîte pour tout le bâtiment.
- `camWall` (vue V) : rapprochement en douceur (dt×12) au lieu d'un saut.
- `updateSilhouette` : `silMat.visible` seulement si un Raycaster vers le personnage (0,35 et 0,9 m) touche un bâtiment à moins de 25 m ; jamais à l'intérieur.
## 22/12 (nuit) — 9.1 savoir quoi faire ensuite (branche claude/roadmap-9-1)
`game/src/game/game.ts` : nextGoal38 / goal38 = objectif du moment en quelques mots (parler à Mme Brindille, poser la maison, la mairie, la boutique, le musée, les parcelles, le camping, puis compléter le musée). La flèche jaune montre Mme Brindille quand il faut lui parler. questSummary sans emoji.
`game/src/ui/ui.ts` + `theme-clair.css` : étiquette « Objectif » en haut à gauche, visible quand on s'arrête (comme l'heure) et 7 s quand l'objectif change (petit rebond + son).
Testé (Playwright, état de partie simulé) : les 5 premières étapes donnent le bon texte, l'étiquette apparaît au changement. Pas testé : une vraie partie neuve de bout en bout.
## 22/12 (6 h 30) — collisions (feuille de route 0.3)
- Mesuré tous les 10 cm dehors, 5 cm dedans, en comparant où l'on peut marcher à ce qui se voit entre chevilles et tête. On ne traverse que l'herbe, les fleurs et le potager (voulu).
- `game/src/world/solidBox.ts` (nouveau) : un meuble ou un objet posé bloque sur ce qui se voit à hauteur du corps, plus sur la taille de ses cases (`addFurn`, `blocked22`). Un parasol ne bloque que par son pied, un tapis jamais, on passe sous une arche.
- Murs invisibles retirés : bande de 35 à 80 cm devant les vitrines et insectes du musée, tour de la réception du camping.

## 22/12 (6 h) — gels en entrant dans les bâtiments (feuille de route 0.2 et 0.7)
- Cause : pour poser chapeaux et accessoires, `Toy.surfaceDist` lançait des rayons contre tous les triangles de la tête. Entrer chez Rosalie figeait le jeu 5,7 s, l'aéroport 2,5 s, la boutique 1,4 s (mesuré dans le cloud, sans carte graphique).
- `game/src/actors/headGrid.ts` (nouveau) : triangles rangés par direction une seule fois par tête ; résultat identique au rayon three.js (14 espèces × 60 directions, 0 écart). Rosalie : 0,02 s.
- `main.ts` : les têtes sculptées des commerçants et du visiteur sont préparées pendant l'écran de chargement (« Réveil des habitants »).
- `game.ts` `enter()` : la pièce se construit une fois l'écran noir, plus devant la porte. `keepPrograms()` : les réglages graphiques déjà préparés ne sont plus jetés en quittant une pièce (0 à refaire au 2e passage, 7 avant à la boutique).
- Reste : le musée demande 0,3 à 0,6 s, caché par l'écran noir. Pas testé sur une vraie carte graphique, ni 30 minutes d'affilée.
- Outils : 292 changements au hasard en pleine action, 0 erreur, jamais bloqué.
## 22/12 — lune, petits détails vivants, portes (branche claude/project-thread-goumd8)
- Nouveau `game/src/world/details3d.ts`, classe `DetailsVivants` : fumée des cheminées (maisons et réception ; le sommet du bâtiment est trouvé tout seul), six mouettes qui tournent au loin le jour par beau temps, pétales au printemps, graines en été, feuilles en automne. Trois objets à dessiner en tout, mouvement calculé par la carte graphique. Rien dans les bâtiments.
- Ciel (`post.ts`) : lune à la vraie phase du jour (`phase`), avec ses mers et un halo, cachée par les nuages.
- Portes : musée et aéroport (doubles portes vitrées), réception du camping : passées par `hingeDoor()` (`portes.ts`), donc animées par `animPersos.ts` sans autre changement.
- Vérifié : tsc, construction, captures jour et nuit ; les trois portes s'ouvrent par le système existant (angle mesuré 1,49 rad). PAS vérifié : entrer à pied en jouant, fluidité sur une vraie carte graphique, printemps en image pour les pétales.

## 22/12 — escaliers, échelles, clôtures, chemins (branche claude/project-thread-goumd8, PR 60)
- Nouveau `game/src/world/rampes3d.ts` : `escalier()` (marches pleines, murets, bornes), `echelle()`, `clotureBois()`. `rampDeco35` et `ladder35` gardent leur nom et les appellent. Collisions et pentes inchangées.
- Chemins (`terrain.ts`) : bords nets et bordure de petites pierres (avant : bords flous), y compris entre deux sols différents ; vrai motif de briques en chevrons ; briques moins rouges. Terre et sable gardent un bord fondu.
- Vérifié : tsc, construction, captures été et hiver, 9 sols côte à côte, montée d'une rampe sans blocage (calcul). PAS vérifié : poser les objets à la main en jouant, fluidité sur une vraie carte graphique.

## 22/12 — camping et embouchure des rivières (branche claude/project-thread-goumd8)
- Nouveau `game/src/world/camping3d.ts` : `receptionCamping()` (chalet de rondins fini sur ses quatre faces, remplace `campReception` d'island.ts), `archeCamping()`, `piquet()`, `lanterne()`, `rondin()`. L'emplacement, les collisions, la porte et les réglages (taille, style) du camping ne changent pas. Clôture et arche fondues en quelques objets (`bakeStatic`).
- `snowRoof` (terrain.ts) : une matière marquée `userData.abri` (sous un toit) ne reçoit pas de neige.
- Embouchures : un carré blanc apparaissait car le fond y est plat, donc toute la zone passait en même temps pour « le bord du sable ». La carte de profondeur a maintenant un 2e canal qui y fait apparaître la mer en fondu.
- Panneaux (`sign`) : coins noirs retirés.
- Vérifié : tsc, construction, captures été/hiver, jour/nuit, quatre faces. PAS vérifié : entrer dans la réception en jouant, fluidité sur une vraie carte graphique, styles 2 et 3 de clôture.

## 22/12 — météo : pluie, neige qui tombe, arc-en-ciel (branche claude/project-thread-goumd8, PR 41)
- Nouveau `game/src/world/meteo.ts`. `prevision(saison, ms)` : temps calculé depuis la date et l'heure réelles (rien à synchroniser à deux joueurs) ; au plus une averse de 35 à 85 min par tranche de 3 h, début et fin progressifs. Part du temps sur 60 jours simulés : printemps 10 %, été 6 %, automne 12 %, hiver (neige) 17 %. Purement décoratif, aucun effet sur le jeu.
- Classe `Meteo` : gouttes / flocons calculés par la carte graphique autour du joueur (1 dessin), éclaboussures au sol (1 dessin). Cachés dans les bâtiments.
- `METEO` (valeurs partagées) : sol plus foncé et satiné + flaques + ronds dans le sol, la mer et les rivières (`terrain.ts`, `RONDS_GLSL`) ; ciel couvert et arc-en-ciel (`post.ts` skyDome, `couv` / `arc`) ; lumière plus douce (`game.ts` `updateMeteo`).
- Pour les sons : `window.__pluie` et `window.__neige` (0 à 1, progressifs, 0 par beau temps ; ils gardent leur valeur dans les bâtiments).
- Pour essayer : ajouter `?meteo=pluie`, `neige`, `arc` ou `beau` à l'adresse.
- Vérifié : tsc, construction, captures été jour/nuit, plage, hiver, sans erreur JS. PAS vérifié : fluidité sur une vraie carte graphique, îles visitées, partie à deux, mouvement en vidéo ; la pluie peut traverser les toits et feuillages.
## 22/12 (nuit) — 9.2 construire et aménager, revérifié avec la caméra basse (branche claude/roadmap-9-2)
`game/src/game/game.ts` : l'objet porté a un léger reflet visible à travers le personnage (sinon caché par sa tête avec la nouvelle caméra) ; l'anneau doré et les cases ne sont plus dessinés par-dessus tout (l'anneau d'un banc derrière une statue apparaissait sur la statue).
Revérifié sur le main du 22/12 : prendre, tourner, poser, refus (non de la tête + son), Échap, tapis dans la maison, aperçu des rampes et ponts. Aucune erreur console.
## 22/12 (nuit) — 9.3 fabrication confortable (branche claude/roadmap-9-3)
`game/src/game/game.ts` : méthodes *37 (myChests37, inChests37, craftMax37, craftMany37). `craft()` garde son nom et passe par craftMany37.
L'établi compte les matériaux du sac **et** des coffres de l'île que la joueuse peut ouvrir (les siens, ceux partagés, coffre du couple). On prend d'abord dans le sac, puis dans les coffres (via net.op 'chest' : à deux, l'hôte tranche). Si un coffre a changé entre-temps ou si le sac est plein, tout est remis : rien n'est perdu ni dupliqué. Refus avec non de la tête.
`game/src/ui/ui.ts` (openCraft) + `theme-clair.css` : « dont N au coffre » sous chaque matériau, quantité − / + / Max, bouton « Fabriquer ×N ».
Testé (Playwright) : 10 bois + 1 fer au sac, 20 bois + 3 fer au coffre → Max 4, 4 coffres fabriqués, coffre ramené à 6 bois, refus quand il manque. Pas testé : à deux en ligne.

## 22/12 (1 h 20) — vue normale basse (branche claude/project-thread-jpuch8)
- `game.ts` : nouveau `camMode` 'bas' (par défaut). Distance horizontale camDist×0,8×0,62, hauteur camDist×0,26, on regarde 1,25 m au-dessus des pieds (~19° vers le bas). Touche V : bas → iso (ancienne vue haute) → tps → fps.
- `camGround()` : en vue basse, la caméra monte si une colline coupe la ligne vers le personnage. `camClear(…, rise)` : en vue basse, l'aide contre les toits monte jusqu'à 6 m (2,5 m en vue haute).
- Captures avant/après : /mnt/project-files/camera/.

## 22/12 (1 h) — dialogues : jeu bloqué après une conversation (PR 30 incluse)
- Signalé par la créatrice : « le dialogue fait crash le jeu ». **Pas reproduit tel quel** : sur le HTML livré (ecc1db8), toutes les réponses de tous les personnages (TEST + partie neuve), marchands sur 25 jours, voyages, outils en main et Espace martelé n'ont donné aucune erreur. À confirmer avec elle (à qui elle parlait, figé ou noir).
- Correction d'une fausse piste : la PR 30 disait que des habitants passent une LISTE de phrases à say(). Faux, la liste est suivie de [index]. Son String() reste comme simple protection.
- Défauts réels trouvés et corrigés :
  - T, P, I, Tab ou C pendant un dialogue ouvraient une fenêtre derrière la bulle ; le dialogue fini, le personnage ne bougeait plus. Cause : le clavier ne vérifiait pas qu'un dialogue était ouvert. Les raccourcis sont maintenant ignorés pendant un dialogue (`bindInput`, game.ts). Pareil à la souris : le bouton téléphone est caché pendant un dialogue, et sac, téléphone, roue, gestes et pause refusent de s'ouvrir (ui.ts).
  - Échap ne faisait rien pendant un dialogue : il passe la réplique ou choisit « Au revoir / Annuler / Plus tard » (`escapeDialog`, ui.ts). Il ne valide jamais un achat.
  - Une sauvegarde sans `friends` ou `daily` faisait planter la conversation : champs complétés dans `start()`.
- Protections : une réponse qui échoue referme le dialogue et affiche le souci (`pickChoice`) ; image coupée par la carte graphique : partie sauvegardée et message ; un appui gardé en mémoire n'agit plus pendant un dialogue.
## 22/12 (0 h 40) — interface, 2e passe écran par écran (« pas suffisant ») — branche claude/interface-claire-… (PR 33)
- Sac refait en BULLE (`ui.ts` invWin, aussi pour Vendre et Dons au musée) : grande bulle de forme libre au-dessus du personnage, le jeu reste net derrière (pas de flou, menu de gauche caché), gros objets posés sur des rangées légèrement courbes, petits ronds pour les places vides, objet choisi entouré d'un rond jaune qui respire, bulle d'actions juste sous l'objet (Utiliser / Jeter / Fermer), Poufs en pastille olive et bouton garde-robe rond posés sur le bord. Animation d'ouverture (la bulle « pop », les objets arrivent un par un), survol qui grossit et penche, sons.
- Téléphone : 9 grandes applis par page (2 pages, points en bas, molette), sans texte sous les applis : le nom de l'appli survolée s'affiche en haut à la place de « Mon téléphone ». Dessins pleins à plat (traits dans une teinte plus foncée de l'appli, plus de contour noir). Téléphone posé à gauche, jeu net derrière, menu caché. Animation d'arrivée et des applis.
- Établi : onglets de catégories (Tout, Maison, Jardin, Ruches et miel, avec le nombre), cartes jaunes à pois, coche verte si on peut fabriquer, petit rond gris sinon, sélection cerclée d'orange, objet qui saute quand on le fabrique.
- Sac : 3 rangées de 14 pour un sac de 40 (avant 4 rangées de 10), pour que le personnage reste visible sous la bulle.
- Applis du téléphone (catalogue, encyclopédie, musée, garde-robe…) : titre et petite pastille dans la couleur de l'appli, cartes à motif teintées, onglets et points de page dans cette couleur.
- Correctif : l'heure apparaissait sous le bouton Outils dans les intérieurs (la carte y est éteinte, donc l'outil ne s'effaçait pas). Maintenant l'outil s'efface dès que l'heure s'affiche, et l'heure et la carte attendent que l'outil et « F menu » soient effacés.
- Vérifié : captures (sac, sac + objet choisi, téléphone p.1 et p.2, établi, établi catégorie, immobile), bots 4 profils : 0 erreur JS.

## 22/12 (nuit) — interface « claire » d'après les 5 captures de référence de la créatrice
Elle a envoyé 5 captures d'un jeu d'île cosy (en jeu, téléphone, fabrication, objectifs, sac) : « je veux exactement ça et même mieux », « quelque chose de terminé ». Repris : la clarté, les formes, la mise en page, les pictogrammes à plat. Pas repris : leurs dessins, logos ou éléments de marque.
- `game/src/ui/theme-clair.css` (nouveau, chargé après theme-ile.css) : panneaux crème unis aux coins très arrondis, plus de pois ni de coutures ni de rubans ; une seule police ronde (Nunito) ; titres simples centrés ; boutons à plat.
- En jeu : quand on ne bouge plus, l'heure s'affiche en grand en blanc sans panneau en bas à gauche, avec la date dans une petite pastille ; la petite carte est un rectangle arrondi en bas à droite ; l'outil et « F menu » s'effacent pendant ce temps ; le ramassage remonte au-dessus de la carte.
- Téléphone : grand rectangle crème, titre centré, 15 applis en carrés arrondis de couleurs vives avec des pictogrammes à plat dessinés (`iconsIle.ts`, appIcon), sans rubriques. Listes (Demandes…) en cartes pastel.
- Menu F et bouton téléphone : mêmes pictogrammes à plat. Les icônes peintes engrenage, sac, téléphone, carte, musée, livre, etc. sont remplacées partout par ces pictogrammes (`icons.ts`, table FLAT).
- Sac : grande bulle souple, objets posés sans cases, petits ronds pour les places vides, sélection en rond jaune.
- Établi refait (`ui.ts` openCraft) : grille d'objets à gauche (coche verte si fabricable), fiche à droite avec les ingrédients « Bois ---- 0 / 6 » et le bouton Fabriquer. Avant : cartes trop serrées, bouton coupé.
- Plus d'emoji non plus dans le contenu des fenêtres et du téléphone (stripEmoji).
- Nouvel écran Objectifs (appli « Objectifs » du téléphone, `game/src/ui/objectifs.ts`) : 8 cartes pastel (poissons, insectes, musée, amitié, bâtiments, habitants, Poufs, sac), 4 tampons chacune, calculés depuis ce que le jeu suit déjà ; un tampon atteint brille, on le touche pour gagner 300 / 800 / 2 000 / 5 000 Poufs (save.stamps).
- Vérifié : tsc, build, captures (en jeu immobile, téléphone, demandes, catalogue, encyclo, habitants, sac, établi, pause, paramètres, menu, roue, dialogue), bots.
- Pas vérifié : sur son PC, sur téléphone, à deux.

## 22/12 (minuit) — correctif : crash des dialogues
- Protection seulement (ce n'est PAS la cause prouvée du crash signalé, étudié dans un autre fil) : le filtre anti-emoji de ui.say() plantait si on lui passait une liste au lieu d'un texte. Les appels du jeu passent bien une seule phrase.
- Correctif (game/src/ui/ui.ts) : une liste donne une phrase tirée au hasard ; tout texte passe par String() avant le filtre.
- Vérifié : say() avec une liste et avec un texte, 0 erreur.

## 21/12 (matin) — interface « île vivante », 2e partie : roue, téléphone, création du perso, choix de l'île (branche claude/project-thread-ds3top)
- `game/src/ui/theme-ile.css` (suite) : roue des outils en disque crème à pois avec couture, outils en pastilles blanches qui « poppent », numéros en pastilles corail, outil en main entouré de vert ; téléphone corail à pois, écran crème à pois avec couture, titres de rubriques verts avec pointillés, applis en tuiles colorées à pois, Catalogue/Touches côte à côte ; fenêtre Gestes ; création du personnage (titre en ruban corail, onglets verts, cases sélectionnées en jaune à pois cerclées de corail, grand bouton jaune rayé, carte de confirmation) ; choix de l'île (fond mer à pois, ruban « Agence Brindille », cartes blanches).
- Bug corrigé (choix de l'île) : 6 îles sont proposées mais seules 2 s'affichaient en grand, les 4 autres étaient écrasées en petits carrés de 20 px en haut (cause : grille à 2 colonnes « auto » + cartes à proportion fixe). Maintenant grille 3 × 2, les 6 îles sont visibles.
- `game/src/ui/iconsIle.ts` (nouveau) : petits dessins pour les 8 gestes, les 6 outils du mode Paysage et les applis Paysage/Aménager (remplacent les derniers emojis).
- `game/src/ui/ui.ts` : plus AUCUN emoji affiché : ils sont retirés de toutes les alertes, indices, dialogues et choix (fonction noEmoji), et des drapeaux de l'île. `game.ts` : l'astuce de la combinaison dit « Mettre la combinaison » au lieu d'un emoji.
- Vérifié : tsc et build OK, captures (roue, téléphone, Paysage, gestes, création 2 onglets + confirmation, choix de l'île), bots.
- Pas vérifié : sur son PC, sur téléphone (petit écran), à deux.
## 21/12 (matin) — mode aménagement perfectionné (branche claude/nuit-amenagement)
Fichiers : `game/src/game/game.ts` (méthodes *36 + decoAction, updateDecoGhost, updateDecoRing), `game/src/core/sfx.ts` (sons lift, place, tick), `game/src/ui/ui.ts` (bouton Tourner aussi pour l'objet porté).
1. **Aperçu de l'objet porté** : bleu (rouge si refusé), translucide mais éclairé (on lit la forme), dalles lumineuses sur chaque case occupée, glisse d'une case à l'autre, flotte un peu, part de l'endroit où l'objet était posé, quart de tour animé.
2. **Indice permanent** (✋, visible même indices coupés) : nom de l'objet et touches, ou « Pas ici : raison ». Anneau doré plus visible + « Espace : prendre <nom> ».
3. **Refus clairs** : le personnage fait non de la tête + son (refuse) au lieu d'un simple message.
4. **Sons** : soulever (lift), poser (toc + tintement, anneau et étincelles), cran de rotation (tick).
5. **Échap en portant un objet** : il retourne à sa place (avant : quittait tout le mode). Bouton « Tourner » à l'écran aussi pour l'objet porté (téléphone). Maj+R tourne dans l'autre sens.
6. **Intérieur** : un meuble pris dans le sac passe par l'aperçu (avant : posé d'un coup devant soi). Les meubles ne peuvent plus se chevaucher (les tapis si), taille réelle en cases (2×2 calé sur les lignes), passage devant la porte gardé libre.
Testé (Playwright, île TEST) : prendre/tourner/poser un banc, refus sur la statue (non de la tête), Échap remet en place, tapis posé dans la maison avec aperçu, aucune erreur console. Pas testé : téléphone tactile, jeu à deux.
## 22/12 (1 h) — caméra qui obéit, objets coupés dans les intérieurs (branche claude/project-thread-jpuch8)
- `game.ts` `camClear` : seuls les bâtiments comptent (plus les arbres) ; `camManual()` détecte qu'elle tourne/zoome → l'aide s'efface, revient 2,5 s après son dernier geste ; montée max 0,5, toujours douce.
- `game.ts` `camWall` (vue V) : se rapproche seulement devant un mur de bâtiment (min 1,2 m), recule doucement ; plus de saut au-dessus de la tête.
- `game.ts` `cutWalls()` + `updateCamera` : dans les intérieurs (sauf musée), `camera.near` = 0,2 au lieu de « 2,55 m devant le personnage » (ça coupait les meubles du bas de l'écran). Les murs du côté de la caméra sont cachés à la place (repérés une fois par pièce : maillages hauts et fins posés sur le bord de la pièce, `interior.cut22`).

## 21/12 (midi) — caméra et critique visuelle des bots (branche claude/project-thread-jpuch8)
- `game/src/game/game.ts` : `camClear` (caméra normale) teste toutes les 1,5 s les boîtes des bâtiments et des couronnes d'arbres (`camObsUpdate`) ; si la tête ou le bas du corps est caché, la caméra monte et se rapproche (`camPull`, 0 à 0,8), puis revient doucement. `camWall` (caméra V) : se rapproche devant l'obstacle, essaie plus haut, et passe au-dessus de la tête si on est collé à un mur. Pas de transparence.
- Heure du téléphone et notifications au-dessus du menu F : déjà corrigées en parallèle sur main (theme-ile.css), mon doublon a été retiré à la fusion.
- `game/src/world/interior.ts` (`room`) : muret coupé devant, herbe et dalles devant la porte (plus de bande noire en bas de l'écran).

## 21/12 (nuit) — refonte de l'interface « île vivante » (branche claude/project-thread-ds3top)
Validé par la créatrice sur maquette (/mnt/project-files/interface/v2) : ramassage, carte, dialogues, style général. Refusé : l'ancien écran de chargement en carte.
- `game/src/ui/theme-ile.css` (nouveau, chargé après style.css) : fonds crème à petits pois, couture en pointillés, titres de fenêtre et noms en rubans, boutons ronds, police Fraunces variable (axes SOFT/WONK) + Nunito. Dialogue façon maquette (bulle, feuille, ruban coloré par personnage). Ramassage sans fond, icônes 42 px, remonte au-dessus du menu F et s'efface quand une fenêtre est ouverte. Jauge de pêche refaite (vagues animées, zone à pois), sans emoji.
- `game/src/ui/minimap.ts` (nouveau) : petite carte ronde en bas à gauche, avec l'heure, quand on ne bouge plus. L'île est photographiée vue du dessus avec le vrai rendu (caméra orthographique, sans joueurs ni brouillard), une seule fois puis après un changement (au plus toutes les 15 s, et toutes les 2 min). Image adoucie pour que les zones très boisées restent lisibles. Rayon affiché : 22 m.
- `game/src/ui/thumbs.ts` : icônes « dessin » pour tous les objets (matériaux en aplats doux le temps du rendu, puis contour coloré et petit reflet peint). Les vrais matériaux sont remis juste après. Icônes de plans différentes (maison, mairie, musée, boutique, parcelle, camping, pont, rampe).
- `game/src/ui/loading.ts` : nouvel écran de chargement en scène illustrée (ciel, nuages, mer animée, petite île avec maison qui fume et palmier, mouette qui donne l'astuce). La progression par étapes de la PR 8 est gardée.
- `game/src/ui/ui.ts` : heure du téléphone = heure du jeu ; noms courts dans la roue des outils ; emoji de la combinaison remplacé par un dessin.
- `game/src/main.ts` : charge Fraunces variable et Nunito 900. `game/src/game/game.ts` : texte de la jauge de pêche raccourci, carte marquée à refaire à chaque modification.
- Vérifié : tsc et build OK, captures sur l'île TEST (dialogue, sac, réglages, téléphone, roue, pêche, carte, ramassage, chargement), bots (bâtiments, dialogues, pêcheur, aléatoire) : 0 erreur JS.
- Pas vérifié : sur son PC, à deux, sur téléphone. (Roue, téléphone, création : faits ensuite, voir l'entrée du matin.)
## RÉSUMÉ DE LA NUIT DU 20 AU 21/12 (à lire en premier pour reprendre)
État au 21/12 vers 13 h (heure de Paris) : **main = b696bb2, aucune PR ouverte**. Toutes les PR de la nuit (1 à 20) sont dans main.

**1. Le code source redevient la référence.**
- Avant : le source du .zip datait du 19/12 et ~300 Ko d'ajouts n'existaient que dans les HTML construits.
- Report complet dans `game/` (99 fonctions modifiées, 37 ajoutées, noms d'origine retrouvés par sourcemap). Le HTML reconstruit a été comparé à l'ancien : même image, mêmes bâtiments, intérieurs et objets.
- Depuis : on modifie `game/src`, puis on reconstruit les 2 HTML avec `cd game && npm install && npm run build && node scripts_single.mjs`.

**2. Ce qui a été ajouté ou corrigé cette nuit (une PR par sujet, détails dans les sections plus bas) :**
- Collisions (carte de collisions au 10 cm), fruits qui tombent vraiment de l'arbre, notifications de ramassage « x1 / x2 » en bas à droite, alertes plus discrètes (`game/src/game/pickups.js` + game.ts).
- Construction : aperçu bleu puis réaliste des plans (rampe, pont, bâtiments), rotation R par crans de 15°, rampes et ponts en biais, nouvelle échelle (une seule à la fois), construction de nuit plus lisible, bouton Tourner.
- Pêche : jauge avec zone verte, poisson qui saute, plus de temps pour réagir à la touche.
- Musée (étage visible, dons tout de suite, étiquettes), mairie (plans perdus ou redonnés, sortie bloquée, mur invisible), aéroport et voyages (porte, collisions, panneau, pilote).
- Corrections de la revue du code : sac plein (plus de plans ni d'objets perdus, `slotsNeeded`/`bagRoom`), état partagé fusionné au lieu d'écrasé à deux, performances.
- Jeu à deux sur deux ordinateurs avec un code de 5 lettres (peerjs ; voir `JOUER_A_DEUX.md`, test `bots/duo/duo.mjs`).
- Animations : outils (module `animations/anim_outils.js`, importé par main.ts, version 2 : chocs, sons, ramassage), personnages (nage, plongée, dialogues, s'asseoir, portes).
- Modèles 3D refaits : récoltes du potager, objets du sac (lots 2 à 5), décos (haie, clôture, poubelle, coffre, pas japonais).
- Écran de chargement : vrai pourcentage, astuces visibles.
- Bug corrigé pendant l'intégration : la touche Action plantait quand rien n'était devant le joueur (erreur du report).

**3. Comment les fusions ont été faites et vérifiées.**
- Une PR à la fois dans main. Le code de game/src a été fusionné par git. Les conflits sur les HTML n'ont jamais été tranchés en prenant un côté : les HTML ont été reconstruits depuis le source fusionné.
- Contrôles après chaque fusion :
  - `tsc` sans erreur et build ;
  - démarrage des 2 HTML sans erreur JS (Playwright + Chromium) ;
  - 5 × Action sans erreur ;
  - mêmes bâtiments sur l'île TEST ;
  - les 345 objets ont un modèle 3D.
- Scripts de l'intégrateur (hors dépôt, à refaire si besoin) : fusion, puis `git checkout --ours` des HTML, puis reconstruction et tests.

**4. Ce qui n'a pas été vérifié.**
- Jeu à la main sur le PC de la créatrice.
- Jeu à deux sur deux vrais ordinateurs : testé seulement avec deux navigateurs et un serveur de mise en relation local.
- Entrée dans les bâtiments en vrai : le test sans écran est trop lent pour la poussée de porte.

**5. Reste à faire (voir TODO.md).**
- Grille en cases carrées à vérifier partout (un arbre = une case, un fruit = une case).
- Alertes à réécrire une par une.
- Objets flottants : rien trouvé ; attendre ses captures.
- Amélioration générale.
- Idée « île vivante multijoueur » mise de côté (`/mnt/project-files/conception/`).
- Revue du code : il reste le réseau via window.claude pour la version en ligne, et la réapplication de toutes les modifications à chaque changement reçu.
## 21/12 (nuit) — refonte de l'interface « île vivante » (branche claude/project-thread-ds3top)
Validé par la créatrice sur maquette (/mnt/project-files/interface/v2) : ramassage, carte, dialogues, style général. Refusé : l'ancien écran de chargement en carte.
- `game/src/ui/theme-ile.css` (nouveau, chargé après style.css) : fonds crème à petits pois, couture en pointillés, titres de fenêtre et noms en rubans, boutons ronds, police Fraunces variable (axes SOFT/WONK) + Nunito. Dialogue façon maquette (bulle, feuille, ruban coloré par personnage). Ramassage sans fond, icônes 42 px, remonte au-dessus du menu F et s'efface quand une fenêtre est ouverte. Jauge de pêche refaite (vagues animées, zone à pois), sans emoji.
- `game/src/ui/minimap.ts` (nouveau) : petite carte ronde en bas à gauche, avec l'heure, quand on ne bouge plus. L'île est photographiée vue du dessus avec le vrai rendu (caméra orthographique, sans joueurs ni brouillard), une seule fois puis après un changement (au plus toutes les 15 s, et toutes les 2 min). Image adoucie pour que les zones très boisées restent lisibles. Rayon affiché : 22 m.
- `game/src/ui/thumbs.ts` : icônes « dessin » pour tous les objets (matériaux en aplats doux le temps du rendu, puis contour coloré et petit reflet peint). Les vrais matériaux sont remis juste après. Icônes de plans différentes (maison, mairie, musée, boutique, parcelle, camping, pont, rampe).
- `game/src/ui/loading.ts` : nouvel écran de chargement en scène illustrée (ciel, nuages, mer animée, petite île avec maison qui fume et palmier, mouette qui donne l'astuce). La progression par étapes de la PR 8 est gardée.
- `game/src/ui/ui.ts` : heure du téléphone = heure du jeu ; noms courts dans la roue des outils ; emoji de la combinaison remplacé par un dessin.
- `game/src/main.ts` : charge Fraunces variable et Nunito 900. `game/src/game/game.ts` : texte de la jauge de pêche raccourci, carte marquée à refaire à chaque modification.
- Vérifié : tsc et build OK, captures sur l'île TEST (dialogue, sac, réglages, téléphone, roue, pêche, carte, ramassage, chargement), bots (bâtiments, dialogues, pêcheur, aléatoire) : 0 erreur JS.
- Pas vérifié : sur son PC, à deux, sur téléphone. La roue des outils et le téléphone gardent leur forme d'avant (seulement police et couleurs).

## 21/12 (nuit) — aperçu de construction plus beau, rotation téléphone, ponts et échelles (branche claude/nuit-construction)
Fichiers : `game/src/game/game.ts` (méthodes *35), `game/src/ui/ui.ts` + `style.css` (bouton Tourner), `animations/anim_outils.js`.
1. **Aperçu** : `planGhost35` = forme bleue + tuiles lumineuses sur chaque case de 1 m occupée (`footprint35`, bleu si bon, rouge si refusé), qui suivent la pente de la future rampe. Apparition en fondu (0,18 s), glisse en douceur d'une case à l'autre (0,16 s), angle affiché dans l'indice. La rampe a des bordures sur les deux côtés.
2. **Bouton « Tourner »** (rotbtn, ui.ts) visible pendant qu'on place un plan : clic = +15°, clic droit = −15° (comme R / Maj+R). Pour le téléphone.
3. **Ranger un pont** : X près d'un bout de pont (stow22 + `bridgeEnd35`) le retire et rend le kit. Indice affiché près du pont.
4. **Échelles gardées** : une échelle posée est sauvée dans les edits `ladder:<joueur>` (`ladderKey35`, `makeLadder35`, `syncLadders35`) : elle reste après la montée, après rechargement de l'île, et l'autre joueur la voit. Une seule échelle par joueur (en poser une autre déplace la première). Espace = grimper, X = la reprendre. anim_outils.js ne la reprend plus automatiquement en haut.
Testé (Playwright, île TEST) : bouton Tourner (+30°), échelle sauvée et toujours là après montée et reconstruction, X la reprend, pont rangé (kit rendu), captures d'aperçu sans erreur console. Pas testé : vrai téléphone tactile, échelle vue par un 2e joueur en ligne.

## 21/12 (nuit) — animations des personnages, 2e passe (game/src/actors/animPersos.ts)
- Démarche : `locomotion()` ajoute rebond, écrasement au contact du pied, dandinement, penché en avant en courant, élan (accélération lissée), inclinaison dans les virages (vitesse de rotation lissée), tête qui compense, bras écartés, poussière en courant (dehors).
- Regard : `lookAround()` choisit 4×/s le personnage le plus proche devant (≤ 3,6 m) ; la tête (et un peu le buste) le suit en douceur.
- Salutations : `greetings()` (dans fadeOccluders) — un habitant qui croise le joueur ou un autre habitant fait coucou (attente 45 s par paire).
- Bancs : enveloppe de `updateNPC` — de temps en temps un habitant va s'asseoir 9–21 s sur le banc le plus proche de chez lui (si le chemin en ligne droite est libre), puis se relève. `__animPersosAPI.goBench(n, distance)` pour tester.
- Saisons (gestes d'attente dehors) : grelotter, souffler dans ses mains avec buée (hiver), s'éventer (été), humer l'air (printemps).
- « Z » du sommeil plus gros et plus foncés. GIF : /mnt/project-files/animations/persos2/ (marche, saisons, lit).
- Pas vérifié : banc filmé (pas d'endroit dégagé sur l'île TEST), à vitesse réelle, à deux.

## 21/12 (5 h) — animations des personnages, nage et plongée (tâche « Animer les personnages et la plongée »)
Fichier principal : `game/src/actors/animPersos.ts` (module séparé, importé par `main.ts` juste après `anim_outils.js`). Il ne remplace rien : il enveloppe
`Toy.update` / `Toy.setWetsuit` et quelques méthodes du jeu (`dive`, `useSeat`, `standUp`, `toggleSuit`, `setSwim`, `enter`, `exitInterior`, `talkTo`, `frame`, `fadeOccluders`, `ui.next`).
1. **Fluidité générale (tous les personnages)** : « inertialisation » des poses. Quand une pose change d'un coup (s'asseoir, se lever, entrer dans l'eau,
   début/fin d'un geste, saut d'angle), l'écart est rattrapé en 0,15–0,5 s sans ralentir les gestes. La vitesse du cycle de marche monte/descend en douceur.
   Les demi-tours instantanés (habitant qui se tourne vers nous, joueur qui se tourne pour parler) deviennent une rotation lisse (décalage visuel posé juste avant le rendu, retiré à l'image suivante : la logique du jeu ne voit rien).
2. **Nage** : surplace (bras qui godillent, jambes en pédalage, léger roulis) ↔ crawl quand on avance (bras en moulin, battements, roulis, tête qui respire) ; écume, ronds dans l'eau.
3. **Plongée** (`dive` réécrit, même résultat : bulles → crevette/oursin/…) : inspiration, canard tête la première, éclaboussure, bulles, remontée, on s'ébroue (1,7 s).
   Le résultat tombe au rythme de l'animation. L'action `dive` est aussi envoyée à l'autre joueur (ajoutée à la liste des actions relayées dans game.ts, avec `no`).
4. **Tenue de plongée** : palmes jaunes (visibles seulement dans l'eau) + tuba orange ; pirouette + étincelles quand on la met/enlève ; en sortant de la mer, on s'ébroue (gouttes).
5. **Dialogues** : la personne qui parle fait des gestes selon son humeur (explique, ravie, amoureuse + cœurs 3D, surprise, triste, fâchée, endormie) ; le joueur écoute, mains dans le dos, et hoche la tête à chaque réplique.
6. **S'asseoir / s'allonger** : on glisse jusqu'au siège avec un petit saut ; assis : jambes qui se balancent, mains sur les genoux, regard qui se promène ; allongé : respiration puis on s'endort (« Z » 3D).
7. **Portes** : on avance vers la porte pendant le fondu ; à l'intérieur on regarde autour ; dehors on s'étire.
8. **Attente** (après 4,5 s immobile) : regarder autour, s'étirer, taper du pied, se balancer, fredonner, bâiller la nuit. Le personnel des bâtiments : regarder, hocher la tête.
9. **Gestes refaits** : saluer (rebond, 3 coucous), dire non (épaules), sauter (préparation, envol, réception écrasée).
Autre correction (game.ts) : la combinaison de l'autre joueur était reconstruite à chaque message réseau → seulement quand elle change.
Vérifié (Chromium sans écran, île TEST, horloge pas à pas à 25 images/s) : GIF nage, plongée, s'asseoir, dialogues, portes, gestes ; build et tsc OK, aucune erreur JS.
Pas vérifié : à vitesse réelle sur son PC, partie à deux (l'autre joueur), lits (aucun lit dehors sur l'île TEST).
Interaction avec `anim_outils.js` : mon enveloppe de `Toy.update` passe après la sienne ; un appel technique à dt≈0 (prévision du bout de l'outil) est laissé tel quel.

## 21/12 (6 h) — jeu à deux sur deux ordinateurs (branche claude/project-thread-ye4wx6)
Pour la créatrice : voir `JOUER_A_DEUX.md`. Fichiers touchés : game/src/core/net.ts (presque réécrit), game/src/game/game.ts, game/src/ui/ui.ts, game/src/main.ts, game/package.json (dépendance `peerjs`).
- Réseau : `Net.mode` = 'claude' (inchangé, window.claude), 'host', 'guest' ou 'solo'. Hors de Claude : WebRTC via PeerJS, serveur de mise en relation gratuit de PeerJS (0.peerjs.com) ;
  `?signal=hote:port` pour un autre serveur (tests). Id PeerJS de l'hôte = `petite-ile-a-deux-` + code (5 lettres, `ile-code` dans localStorage).
- Hôte = autorité : garde l'île (localStorage comme en solo), envoie `welcome` (cfg, état partagé, toutes les modifs) à l'arrivée, relaie présence/emotes/modifs.
  Messages : hello, welcome, pres, bye, edit {k,v,base}, shared {key,v}, emote, op/opres, warn, closed, reset (`PROTO` = 3).
- Invitée : tout est rangé sous le préfixe `invite-<code>:` (sa propre île intacte) ; reconnexion auto (numéro de tentative `gen`) et file `outbox` des modifs faites hors ligne.
  Arrive avec le nom/l'apparence de sa propre sauvegarde (`ownSave`). Choix mémorisés : `ile-heberge`, `ile-rejoindre`, `ile-dernier-code`. URL : `?heberger=1`, `?ami=CODE`.
- Conflits : `mergeEdit` (net.ts) fusionne `int:*` (meubles) et `ramps` par ajouts/retraits (`listMerge`) au lieu d'écraser ; `furnIndex` retrouve un meuble par son contenu.
  Coffres : `Game.chestOp` (tranché par l'hôte via `net.op`) ; `chestMove` est async ; chez l'hôte, les coffres reçus dans un état partagé en bloc sont ignorés.
- `Net.me` gardé dans `ile-moi` (avant : aléatoire à chaque chargement hors de Claude) ; une maison « solo-… » orpheline est rendue à la joueuse au démarrage.
- `Net.put(k, null)` efface aussi `TEST:k` (la version TEST ne préfixe que getItem/setItem).
Vérifié (2 navigateurs Chromium, serveur PeerJS local, script `bots/duo/duo.mjs`) : 10/10 — même île, chacune voit l'autre, 2 meubles posés en même temps gardés,
déplacer + ranger en même temps, retrait simultané d'un coffre (5 objets, 0 doublon), musée simultané, objet posé par l'invitée, reconnexion après rechargement de l'hôte ;
boutons de l'appli Joueurs (ouvrir, rejoindre par le code, revenir chez soi).
Pas vérifié : deux vrais PC sur internet (box / réseaux d'entreprise qui bloquent WebRTC : rare), jeu à la main.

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
## 21/12 (5 h 40) — écran de chargement : pourcentage qui avance vraiment, astuces toujours visibles (branche claude/project-thread-ds3top)
- Cause : la construction de l'île (`loadWorld`) tournait d'un seul bloc pendant 3 à 5 s. Le navigateur ne redessinait rien : la barre restait figée (~22 %, ~40 %) puis sautait à 100 %. Les astuces étaient masquées puis réaffichées 200 ms plus tard : un blocage entre les deux les laissait invisibles.
- `game/src/game/game.ts` : `loadWorld` est découpé en étapes dans le générateur `worldSteps(theme)` (terrain, arbres, chemins et maisons, rivières, habitants). `loadWorld` fait tout d'un coup comme avant ; `loadWorldAsync(theme, onStep)` laisse le navigateur redessiner entre chaque étape. `setIsland(cfg, onStep?)` utilise la version asynchrone.
- `game/src/main.ts` : l'écran « on rejoint ton île » suit les vraies étapes.
- `game/src/ui/loading.ts` : lissage de la barre selon le temps (rattrape tout de suite après une étape longue), petite avance automatique entre deux étapes (max 97 %), astuces qui changent sans passer par invisible et jamais deux fois la même d'affilée.
- Mesuré sur l'île TEST : 0 → 7 → 31 → 51 → 66 → 84 → 100 %, astuce visible tout le temps. Reste un dernier palier d'environ 2,5 s à la toute fin (démarrage de la partie). Aucune erreur JS.
- Bots (banal, bâtiments, absurde) : le bot « banal » (île neuve) bloque aussi sur main (attente de `.creator2`), ce n'est pas lié. Le bot « absurde » a vu une erreur `tick22` (lance-pierre, `fire22`) en changeant d'outil en pleine action : bug existant, hors chargement.
- Refonte de l'interface : maquettes dans /mnt/project-files/interface/ (v1 refusée, v2 « vivante » en attente d'avis). Retours de la créatrice dans TODO.md (section 21/12 refonte) et en mémoire de projet.
## 21/12 (6 h) — récoltes du potager refaites en vraie 3D
- Problème vu : 10 récoltes (fraise, melon, pastèque, aubergine, poivron, radis, betterave, courgette, blé, myrtille) n'étaient qu'une boule de couleur
  avec une pastille verte ; le **chou** et la **canne à sucre** n'avaient pas de modèle du tout (gros cube bleu par défaut) ; carotte et navet très simples.
- Nouveau fichier `game/src/world/produits3d.ts` : 14 modèles faits d'après le vrai légume, stylisés « cosy » (formes rondes, couleurs franches) :
  fraises (3, akènes, collerette), melon charentais (côtes, sillons vert foncé, broderie), pastèque (rayures irrégulières, tache claire), aubergine couchée
  (violet brillant, calice), poivron jaune à 4 lobes, botte de 3 radis liée de raphia, betterave (fanes à nervures rouges), courgette mouchetée,
  gerbe de blé liée, barquette en bois de myrtilles, 2 carottes à fanes plumeuses, navet blanc et violet, chou pommé à grandes feuilles, 3 tronçons de canne liés.
  Les pièces sont fusionnées par matériau (`bake`) : peu d'appels de dessin.
- Branchement : `itemMesh()` (props.ts) appelle `produceMesh(id)` en premier (sac, main, objet au sol, vignettes) ; si l'id n'est pas géré, l'ancien modèle reste.
  Potager (`vegMesh`, garden.ts) : au stade mûr, fraise, melon, pastèque, courgette, radis, betterave et chou montrent les nouveaux modèles.
- Pas touché : tomate, citrouille, maïs (corrects), fruits des arbres (modèles Blender), arbres.
- Vérifié : build OK, `tests/scen.mjs` sans erreur, planche avant/après `planches/Recoltes-avant-apres.jpg`. Pas vérifié en jouant à la main (récolte réelle au potager).
## 21/12 — créatures aquatiques refaites (5e lot)
- Nouveau `game/src/world/creatures3d.ts`, appelé au début de `fishMesh()` (props.ts) : sac, main, vignettes, aquarium et musée.
  Poulpe (manteau en goutte, yeux à pupille horizontale, 8 bras enroulés à ventouses), méduse (cloche translucide festonnée, gonades en trèfle,
  bras buccaux roses, filaments), écrevisse (carapace, abdomen segmenté, éventail caudal, pinces, antennes, pattes), anguille (corps ondulé,
  nageoire continue), axolotl (branchies plumeuses, pattes, sourire), espadon (rostre en épée + haute dorsale), poisson-globe (boule hérissée
  d'épines, taches), poisson-lune (disque plat à grandes nageoires, queue tronquée).
- Avant : poulpe = boule à 2 yeux sur le côté, méduse = dôme + 6 bâtons, écrevisse = crabe, anguille et axolotl = bâton, espadon sans épée,
  poisson-globe et poisson-lune = poisson ordinaire.
- Identification : `look.id`, sinon couleur + forme dans FISH, sinon forme (octo → poulpe, jelly → méduse).
- `objets3d.ts` exporte ses petits outils de modélisation (col, mat, lathe, deform, paint, stem, bake…) pour les autres fichiers.
- Vérifié : build OK, `tests/scen.mjs` sans erreur, planche `planches/Creatures-avant-apres.jpg`. Pas vérifié : nage dans l'aquarium.

## 21/12 — 4e lot de modèles
- `objets3d.ts` : lampe de chevet (pied balustre en céramique vert d'eau, col en laiton, abat-jour plissé qui luit), tabouret (assise ronde, 3 pieds écartés, barreau),
  portillon (poteaux à chapeau, barreaux arrondis, écharpe, gonds et loquet), sac de Poufs (toile de jute, étoile à 16 branches brodée devant, corde, pièces qui débordent).
  Branchés dans `deco.ts` (f_lamp_table, f_chair_stool_wood, o_portillon) via `decoMesh`, et dans `itemMesh` pour sac_poufs. Ancien modèle en secours.
- Correctif : dans le coffre, une pièce de la serrure faisait pivoter tout le coffre (`g.add(...).rotation` tourne le groupe, pas la pièce) ; même piège évité dans le portillon.
- Vérifié : build OK, `tests/scen.mjs` sans erreur, planche `planches/Lot4-apres.jpg`. Pas vérifié en jouant (s'asseoir sur le nouveau tabouret à tester).

## 21/12 — 3e lot de modèles (objets encore simples)
- Dans `game/src/world/objets3d.ts` : ticket (billet imprimé avec talon pointillé), cadeau (papier à pois, ruban, nœud), cristal de glace (prismes hexagonaux),
  flocon géant (6 branches ramifiées), amanite rouge à points blancs, cèpe, champignons lumineux (bouquet bleu qui brille),
  pousse dorée (jeune arbre à feuilles d'or ; c'était un cube bleu), et TOUS les sachets de graines (`seedPacket` : sachet en papier gonflé,
  rabat, illustration dessinée selon le type : fleur de la bonne couleur, légume, arbre, tournesol).
- `objetMesh(id, def)` reçoit maintenant la fiche de l'objet (couleur, type de plante) ; `bake()` garde les UV des pièces texturées et accepte les géométries mélangées.
- Vérifié : build OK, `tests/scen.mjs` sans erreur, planche `planches/Lot3-avant-apres.jpg`. Pas vérifié en jouant.
- Décos posables (même lot, `deco.ts`) : haie et haie d'angle → modèle Blender G_haie (feuillage en tuiles, comme les buissons aimés) ;
  clôture en bois → G_cloture_campagne ; poubelle du parc → corbeille ronde en lattes de bois cerclée de fer, couvercle pointu ;
  coffre → planches de chêne, ferrures rivetées, serrure en laiton, poignées ; pas japonais → 3 pierres plates naturelles à fleur du sol.
  Nouveaux modèles dans `objets3d.ts` (`decoMesh('coffre'|'poubelle'|'paves')`), ancien modèle gardé en secours. Planche `planches/Decos-avant-apres.jpg`.
  Les meubles Kenney (lits, canapés, chaises, commodes…) sont cohérents entre eux : pas touchés.

## 21/12 — objets du sac refaits en vraie 3D (2e lot de modèles)
- Problèmes vus (planche `planches/Objets-sac-avant-apres.jpg`, en haut) : pop-corn, biscuit et brochette grillée n'avaient **pas de modèle** (cube bleu) ;
  citron et banane s'affichaient comme une **boule rouge** ; fer et or étaient **la même pierre grise** que la pierre ; coquillage, nacre et Saint-Jacques
  étaient le même petit objet bleu ; bois = simple cylindre ; argile, truffe, laine, pousse de bambou très sommaires.
- Nouveau fichier `game/src/world/objets3d.ts` (même méthode que `produits3d.ts` : objet réel stylisé cosy, pièces fusionnées par matériau) :
  citron grenu, régime de 3 bananes à pans, pot de pop-corn rayé, 2 cookies aux pépites, brochette (viande grillée, poivrons, oignon),
  galet moucheté, minerai de fer (éclats métalliques), minerai d'or (pépites dorées), grosse pépite brillante, 3 bûches avec écorce et cernes,
  coque rose à côtes, Saint-Jacques à oreilles, huître nacrée avec perle, motte d'argile tranchée, truffe et sa tranche, pelote de laine, pousse de bambou à gaines.
- Branchement : 1re ligne de `itemMesh()` (props.ts) → `objetMesh(id)` ; si l'id n'est pas géré, ancien modèle.
- Vérifié : build OK, `tests/scen.mjs` sans erreur, planche avant/après. Pas vérifié en jouant à la main.
## 21/12 (~5 h 30) — bugs de l'aéroport et des voyages (branche claude/project-thread-rfcj1j)
Testé dans le jeu (Playwright, HTML TEST reconstruit) avant et après : entrée par la porte, carte des collisions du ponton, sièges, voyage aller-retour sur les 5 îles.
- `game/src/game/game.ts`
  - Entrée par la porte (updateHint) : le temps passé à pousser se cumule image par image (≤ 0,1 s par image) au lieu d'être remis à zéro dès qu'une image dure > 0,3 s ;
    chaque bâtiment peut donner `inDir` (sens vers l'intérieur) et `doorHalf` (demi-largeur de la porte). Avant, pour l'aéroport, le sens était calculé vers le centre du ponton,
    décalé de 22° : en visant un peu à gauche on n'entrait jamais. Vérifié : entrée en poussant droit, 0,55 m à gauche et 0,6 m à droite.
  - loadWorld : Capitaine Plume (île visitée) est placé sur la plage avec `standNear`, plus à côté de la rambarde au-dessus de l'eau.
  - travel : au départ, on se lève (seat), on arrête de nager, on remet à zéro porte/sortie, et on ferme aussi intNpc2, carry, deco.
  - exitInterior : si la case devant la porte n'est pas praticable, on ressort à l'endroit sûr le plus proche (`standNear`).
  - useSeat : pour les tabourets (`tabouret|stool`), le dessus du siège peut être jusqu'à 0,95 m (avant 0,62 m → on s'asseyait dans le tabouret).
- `game/src/world/interior.ts` (aéroport) : les 4 tabourets du bar ont l'id `tabouret`.
- `game/src/world/airport.ts` : bancs déplacés (x 2,35 et 3,95), panneau « Embarquement » à côté du ponton (x 2,45), pointillés courbés de la porte vers le ponton.
- `game/src/world/island.ts` (buildAirport) : solides ajoutés pour les 2 jardinières et le poteau du panneau, solides des bancs déplacés, `inDir`/`doorHalf` de l'aéroport.
- Pas changé : la déco intérieure (déjà refaite le 18-19/12 : tapis à bagages plat, guirlande, bar avec tabourets, présentoir à cartes, bancs) ; voir TODO pour l'horloge murale.
- Pas vérifié : partie à deux, sur son PC.

## 21/12 (5 h 10) — mairie : bugs corrigés (branche claude/project-thread-2q29ox)
Fichiers : `game/src/game/game.ts`, `game/src/world/island.ts`, `game/src/world/interior.ts`, puis HTML reconstruits.
1. **Cadeaux de Mme Brindille** (`mayorTalk`) : nouveaux `slotsNeeded(ids)` / `bagRoom(ids)` dans game.ts (place nécessaire dans le sac, piles comprises).
   Les plans de départ ne sont marqués « donnés » que s'ils sont entrés dans le sac ; pas de plan pour un bâtiment déjà construit ou déjà dans le sac.
   Sac plein → « Libère N places et reviens me voir ». Même protection pour les 3 parcelles, le plan du musée (`questMusee`) et de la boutique (`questBoutique`).
2. **Île TEST** (`setupTestWorld`) : `shared.quest` marqué terminé (mairieGiven, decoGiven, museeGiven, parcelsGiven, campingGiven…).
3. **Kit de parcelle** : autorisé dès que musée et boutique sont construits. « Au revoir » toujours en dernier.
4. **Intérieur** (`mairieInterior`) : le palmier en pot de (-2,4 ; 3,6) qui coinçait le joueur près de la porte va en (-4,9 ; 3,65).
5. **Mur invisible dehors** (`island.canStand`, branche occ === 3) : pour une case de bâtiment (sauf camping), on ne bloque que dans `wallRect(b)` =
   boîte de tout ce qui dépasse 30 cm du sol + 8 cm (en cache, recalculée si le groupe change ; ignorée si le modèle n'est pas encore chargé).
   Mesuré sur TEST : arrêt à x 2,02 au lieu de 1,75 contre la mairie (mur à 2,43), pareil à droite et derrière.
6. **Porte** : la poussée contre la porte n'était plus comptée si deux images avaient plus de 0,3 s d'écart → 0,6 s (jeu lent, bots).
Testé (Playwright, île TEST) : dialogues (menu, kits, parcelle achetée, rénovation), sac plein simulé, sortie depuis le coin, entrée mairie/musée en marchant, mesures de collision, captures dans /mnt/project-files/mairie/.
Pas testé : partie neuve complète à la main, jeu à deux, tente provisoire de la mairie (non modifiée).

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
- Voir le « RÉSUMÉ DE LA NUIT » en haut de ce fichier et `TODO.md`.

### 23/12 11h : relecture complète des textes (5.12)
- 141 messages du jeu relus un par un ; 57 réécrits plus courts et plus doux, sans emoji, sans « Impossible », sans parenthèses d'explication (game/game.ts, game/utiles.ts, game/amitie.ts, world/island.ts, ui/ui.ts, core/net.ts). Exemples : « Ton sac est plein ! Le poisson repart dans l'eau. » devient « Sac plein : le poisson repart dans l'eau. » ; « Impossible de creuser ici. » devient « La pelle ne passe pas ici. » ; « On décore notre île, pas celle-ci ! » devient « Ici, on ne décore pas : c'est chez quelqu'un d'autre. »
- Les paroles des habitants (core/paroles.ts) avaient déjà été relues (PR 88) et ne changent pas ici.
### 23/12 11h45 : étape 2, sons des actions muettes (2.4) et réglages (2.6)
- game/src/son/gestes.ts : 13 nouveaux sons calculés (pelle, plouf, arrosage, élan d'outil, miel, fruits qui tombent, envol, fête, bâtiment fini, refus, caméra, apparition, aménagement). Gestes d'outils de la joueuse (dig, chop, swing, water, cast, shoot, recoil, dive, fish, échelle) : son joué seulement si le jeu n'en a pas déjà joué un. Gestes des habitants (arroser, pêcher, creuser…) entendus à moins de 9 m, plus doux avec la distance. Actions du jeu écoutées sans être modifiées : ruche, fruits qui tombent, voyage, bâtiment fini, début de fête, bestiole surprise, changement de vue, pose refusée, entrée et sortie de l'aménagement.
- Vérifié dans le jeu (journal des sons) : chaque action joue bien son son, aucune erreur. Réglages 2.6 vérifiés : Musique, Ambiance et Bruitages et voix sont indépendants et gardés.
- Pas testé : l'écoute elle-même. Liste pour la créatrice : /mnt/project-files/sons/A_ECOUTER_23-12.md
### 23/12 10h30 : menus des lieux, 2e passe (5.8)
- Vendre / donner au musée (ui/theme-clair.css) : l'étiquette « Vendre à Bastien… » / « Dons au musée » passe au-dessus de la bulle, sur PC comme au téléphone (elle cachait la première rangée d'objets).
- Listes des lieux (graines, accessoires, articles spéciaux, couleurs des outils) au téléphone debout : 2 colonnes et toute la hauteur au lieu d'une carte par rangée (ui.ts gridFit) ; textes des cartes un peu plus petits ; titre des fenêtres qui ne passe plus sous la croix.

### 23/12 9h50 : objectifs, 2e passe (5.5)
- ui/theme-clair.css : les tampons à récupérer se voient vraiment (fond teinté, halo qui respire, petite étincelle jaune) ; avant, un simple anneau ne disait pas qu'il fallait les toucher. La phrase « … à récupérer » clignote doucement. Aucun changement de code du jeu.

### 23/12 6h : établi, 2e passe (5.4)
- ui/theme-clair.css : la carte choisie n'est plus rognée en haut à gauche ; bouton « Fabriquer » toujours visible (au téléphone debout et couché, il sortait de la fiche) ; au téléphone debout, grille en 3 colonnes au-dessus et fiche compacte en dessous ; pied de fenêtre décollé du bord.

### 23/12 5h30 : téléphone et ses applis, 2e passe (5.3)
- Téléphone du jeu plus haut (ui/theme-clair.css) : au téléphone debout, toute la hauteur libre ; sur PC 700 px au lieu de 560. Avant, les cartes du catalogue, des habitants et de l'encyclopédie étaient coupées (noms et prix cachés). Images des cartes plus grandes au téléphone. Titre sur une ligne.
- Construire : « appuie sur le bouton A » au doigt au lieu de « Espace » (ui/ui.ts).
- Vérifié une à une au téléphone (390×844) : carte, objectifs, catalogue, garde-robe, habitants, joueurs, encyclopédie, demandes, courrier, réglages, aménager, construire, musée.

### 23/12 5h : sac, 2e passe (5.2)
- PC : objets plus gros (vignettes 64 px au lieu de 58), bulle descendue pour ne plus être coupée en haut de l'écran (ui/theme-clair.css, colonnes calculées sur 76 px dans ui.ts).
- Téléphone : 6 colonnes au lieu de 7 (objets plus gros), croix posée sur le bord de la bulle (elle cachait le dernier objet de la 1re rangée), fiche de l'objet jamais hors de l'écran.

### 23/12 4h45 : le jeu ne démarrait plus du mercredi au vendredi (corrigé)
- Cause : visitInfo40() (visiteur de passage, game/game.ts) lisait this.save avant que la partie soit chargée. Le visiteur ne vient que du mercredi au vendredi : le 23/12 (mercredi), le démarrage plantait (« Cannot read properties of undefined (reading 'visit40') »), l'île restait vide, sans habitants. Vérifié aussi sur main e90bde4 : même plantage.
- Correctif : visitInfo40 renvoie null tant que la partie n'est pas chargée. Démarrage vérifié : 6 habitants, 12 bâtiments, aucune erreur.

### 23/12 1h : textes (5.12, deuxième lot)
- Au doigt, les messages qui citent une touche parlent des boutons de l'écran (« Espace » devient « Bouton A », « Échap » devient « Annuler ») : ui/ui.ts toast(). Vue de dessus au doigt : « touche l'endroit choisi pour poser ».
- 12 messages réécrits plus courts et plus doux (game/game.ts, ui/ui.ts) : visite chez une amie, porte fermée, maison d'une amie, repeindre un outil, fabrication, rangé dans le sac, tampon, arrivée chez une amie, aménagement, rampe, barbecue, ingrédients pris dans les coffres.

### 23/12 0h45 : textes (5.12, petite étape)
- 10 messages réécrits plus courts et plus chaleureux, sans emoji (game/game.ts, ui/ui.ts) : pont, rampe, maison, tente de Mme Brindille, travaux, visites d'animaux, île fermée, kit de rampe, objet à vendre, fin d'aménagement.

### 23/12 0h30 : deuxième passe de qualité sur l'étape 5 (fil interface)
- 5.9 Écran de chargement (game/src/main.ts, ui/loading.ts, ui/theme-clair.css) : une seule barre du début à l'arrivée sur l'île (avant : 0 à 100 % puis retour à 0 pour la deuxième partie). Mesuré : 2, 9, 15, 40, 59, 72, 81, 87, 100 %. Style clair : titre Nunito blanc sans gros contour, sous-titre en pastille, astuce au centre au-dessus de la barre, oiseaux qui passent, îlot au loin. Astuce « touches F/Tab » remplacée au doigt par « bouton Outils ».
- 5.10 Création du perso et choix de l'île (theme-clair.css) : au téléphone, perso en haut et fiche pleine largeur en bas (avant : fiche coupée à droite) ; grille 4 colonnes qui défile ; boutons de confirmation l'un sous l'autre ; choix de l'île en 2 colonnes lisibles. Entrée animée sur PC et téléphone.
- 5.11 Icônes (ui/thumbs.ts) : les objets plats (plats cuisinés…) sont vus plus d'en haut, sinon on ne voyait qu'une fine ellipse. Planche des 46 nouveaux objets : /mnt/project-files/interface/icones/nouveaux-objets-2e-passe.png.
- Feuille de route : états de l'étape 5 mis à jour.
- Pas testé : le son à l'ouverture de l'écran de chargement (le navigateur bloque le son avant le premier clic).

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

## 21/12 (≈ 6 h) — intégration des propositions dans main
Fusionnées une par une dans main, en gardant le code de game/src des deux côtés ; les 2 HTML ont été **reconstruits depuis le source** après chaque fusion (jamais choisis d'un côté).
- Correctif urgent : la touche Action plantait quand rien n'était devant le joueur (`(o?.mesh as any).tick22` → `?.tick22`, erreur venue du report HTML → source ; aucun autre cas trouvé).
- PR 4 échelle et rampes/ponts en biais · PR 5 corrections de la revue · PR 6 musée · PR 7 pêche (morsure) · PR 8 chargement · PR 9 récoltes 3D · PR 10 objets du sac 3D ·
  PR 11 mairie · PR 12 animations des personnages · PR 13 animations des outils · PR 14 aéroport.
- Conflits de code résolus : `onEdit` (PR 5 fusion de l'état partagé + PR 6 rafraîchissement du musée : les deux gardés) ; imports de `props.ts` (PR 9 produceMesh + PR 10 objetMesh : les deux gardés, aucun objet en double).
  Sac plein / plans de Mme Brindille : une seule version, celle de la PR 11 (déjà écrite par-dessus la PR 5 : `slotsNeeded` + `bagRoom`).
- Après chaque fusion : tsc sans erreur, build, démarrage des 2 HTML sans erreur JS, 5 × Action sans erreur, mêmes bâtiments sur l'île TEST, les 345 objets ont un modèle 3D.
- PR 1 et 3 fermées (déjà incluses par le report du 21/12).
- PR 15 (jeu à deux sur deux PC, code de 5 lettres, dépendance peerjs) fusionnée : HTML reconstruits, build OK, test bots/duo/duo.mjs avec serveur de mise en relation local : île, présence, coffre, musée, objet posé, reconnexion après rechargement = OK.
- PR 16 (modèles, 3e lot) fusionnée : HTML reconstruits, contrôles OK.

### 21/12 nuit — animations perfectionnées (anim-outils 2)
- `animations/anim_outils.js` : clés avec accélération (`'in'`/`'out'`), `hitStop` (le geste se fige 0,04 à 0,08 s au choc), `camShake` (écart retiré avant chaque calcul de caméra : aucune dérive), sons synthétisés `SND` (thock, crunch, clank, swish, twang, stretch, pour, plop, thud, creak, splash, knock) ; les sons d'origine joués trop tôt sont coupés par `muteSfx` pendant quelques ms.
- Hache : anticipation, élan au-dessus de l'épaule, frappe accélérée. Pelle : frappe accélérée, son de terre. Rocher : étincelles. Abattage : craquement puis choc lourd.
- Ramassage (`collectDrops` enveloppé + pose `pickup`) : l'objet rebondit, vole dans les bras en tournant et rapetisse.
- Filet (`swingNet`) : l'insecte suit le bout du filet. Arrosoir : `sprinkle` décalé de 0,3 s (l'eau sort quand le bec est baissé), arrosoir tenu plus haut, tache d'eau qui sèche en 5 s.
- Silhouette « à travers le décor » : jamais sur l'outil, coupée pendant un geste.
- Testé (Chromium sans GPU, GIF image par image) : hache, rocher, pelle, arrosoir, ramassage. Pas testé : sons (pas de haut-parleur ici), vrai PC, jeu à deux.
- PR 17 (décos refaites : haie, clôture, poubelle, coffre, pas japonais) fusionnée : HTML reconstruits, contrôles OK.
- PR 18 (4e lot de modèles : lampe de chevet, tabouret, portillon, sac de Poufs) fusionnée : HTML reconstruits, contrôles OK.
- PR 19 (construction de nuit) fusionnée : HTML reconstruits, contrôles OK.
- PR 20 (animations perfectionnées : chocs, sons, ramassage) fusionnée : HTML reconstruits, contrôles OK.
- Canne (`cast` + `updateFishing` enveloppés) : le bouchon reste au bout de la canne pendant l'élan, vole en arc 0,5 s, éclaboussure + rond dans l'eau ; la ligne est tracée depuis le bout de la canne (avant : main + 0,7 m).
- PR 18 à 20 fusionnées (4e et 5e lots de modèles, construction de nuit, animations perfectionnées) ; plus aucune PR ouverte au 21/12 13 h.

## 21/12 après-midi — tentes du camping et neige (PR modèles lot 6)
- Cause des « taches autocollant » : le shader du sol (game/src/world/terrain.ts) passait d'herbe à blanc pur avec un seuil net sur un bruit grossier. Correctif : champ de bruit à 3 échelles, transition douce (smoothstep large), voile léger partout sur le plat, blanc bleuté plutôt que blanc pur, rien dans les pentes.
- Tentes de l'accueil du camping (game/src/world/interior.ts) : les 2 pyramides ConeGeometry sont remplacées par miniTent(couleur) (nouvelle fonction exportée de game/src/world/objets3d.ts) : 2 pans de toile légèrement creusés, fond, rabats roulés et attachés, mâts et faîtière en bois, haubans et piquets, tapis de sol. Mêmes positions et mêmes collisions.
- Rattrapage : les créatures aquatiques (creatures3d.ts, poussées après la fusion de la PR 18) sont incluses dans cette PR.
- Planche : planches/Tentes-neige-avant-apres.jpg. Test scénario OK (tests/scen.mjs). Non testé en jouant : la neige d'une vraie partie en hiver, l'accueil du camping vu de l'intérieur.

## 21/12 après-midi — insectes : bug du papillon Citron, bernard-l'ermite
- Cause du bug : le papillon « Citron » (game/src/core/data.ts, liste des bestioles) avait l'id 'citron', comme le fruit. itemDef() cherche d'abord dans les objets : une prise devenait donc un citron (fruit) dans le sac, impossible à donner au musée.
- Correctif : id du papillon → 'papillon_citron' (nom affiché inchangé). Conversion des anciennes sauvegardes dans game.ts : encyclopédie (save.caught) au démarrage, musée (shared.museum) dans setSharedState. Les citrons déjà dans le sac restent des fruits.
- Bernard-l'ermite (game/src/world/bugs.ts, forme 'hermit') : le cône + anneaux est remplacé par une coquille en spirale (tube qui s'enroule en s'affinant, bandes de couleur, ouverture sombre avec lèvre claire, tournée vers l'avant pour que le crabe en sorte).
- Revue des autres insectes (planche des 28 principaux) : corrects, gardés.
- Contrôles : build, tsc, tests/scen.mjs OK. Non testé en jouant : capture réelle du Citron et don au musée.

## 21/12 après-midi — fleurs rares
- game/src/world/objets3d.ts : nouveaux B.rose_bleue, B.tulipe_noire, B.lys_dore (bouquet de 3 tiges comme avant). Pétales en vraie surface courbée (petalGeo : creux, pointe recourbée, dégradé de la base à la pointe). Rose : 4 couronnes de pétales serrés + sépales ; tulipe : coupe fermée de 6 pétales satinés ; lys : 6 pétales pointus recourbés, étamines orange et pistil.
- Planche : planches/Fleurs-rares-avant-apres.jpg. Contrôles : build, tsc, tests/scen.mjs OK. Non vu en jouant : la fleur posée au sol et dans la main.

## 21/12 après-midi — trous à fossiles
- Signalé par la critique visuelle des bots : les endroits à creuser ressemblaient à des croix marron. game/src/world/deco.ts, digStar0() : l'étoile plate à 4 branches devient un petit tas de terre retournée (demi-sphère aplatie, bord ondulé), fissure sombre à 6 branches inégales, 7 mottes et un caillou. Les étincelles dorées sont gardées. Même place, même fonction (digStar).
- Planche : planches/Trou-fossile-avant-apres.jpg. Contrôles : build, tsc, tests/scen.mjs OK.

## 21/12 après-midi — 3 bugs trouvés par les bots (série 4) — fil intégrateur
- Gel ~2 s au 1er ramassage (pelle, intérieurs) et saccade en coupant du bois (~0,7 s). Cause (mesurée au profileur) : la notification de ramassage dessinait la petite image 3D de l'objet tout de suite, la 1re fois (compilation des matériaux + lecture des pixels). Correctif game/src/game/pickups.js : l'image est dessinée un peu après (moment libre du navigateur), et les objets courants (bois, pierre, fruits, argile…) sont préparés en avance, un par moment libre, 4 s après le lancement. Mesure : coup de hache 1026 ms → ~290 ms (sur le rendu logiciel des tests ; sur une vraie carte graphique c'est quelques ms).
- Hache sans effet sur certains arbres. Causes : 1) un feu de camp ou objet posé juste à côté prenait l'action (on allumait/éteignait le feu sans rien voir) ; 2) un appui pendant un geste en cours était ignoré sans rien dire. Correctif game/src/game/game.ts action() : hache en main devant un arbre = on coupe d'abord ; un appui pendant un geste est gardé et joué dès que le geste finit (pendant 0,9 s max).
- Contrôles : tsc, build, act/cmp/load/items OK, 3 arbres « round » coupés 5 fois chacun : bois tombé à chaque coup, arbres abattus. Non testé en jouant pour de vrai : la sensation de l'appui gardé en mémoire.

### 22/12 nuit — gestes vérifiés en jouant (caméra du jeu)
- Essai en conditions de jeu (Chromium, vraies touches clavier, caméra d'origine) : la caméra est presque à la verticale ; un geste vertical (hache levée au-dessus de l'épaule) est caché par la tête. `chop` refait en balayage horizontal (élan sur le côté `by` +1,1, hache à l'horizontale, frappe en `'in'`, rebond). Pelle et filet : lisibles tels quels.
- `window.__aoPoses` / `window.__aoR` exposés pour régler les poses dans les tests (figer une pose : `player.__ao = {name, t, hold}`).
- GIF « jeu-*.gif » (caméra du jeu) dans /mnt/project-files/animations/gif/.

### 22/12 — pelle : une réponse par surface (tableau de conception/REGLES_COSY.md)
- `animations/anim_outils.js` : `digSurface()` classe la case visée (rock, stump, tree, water, path, snow, sand, dirt, wall). Gestes `jab` (arbre, mur : élan, coup de face, rebond) et `scrape` (chemin posé). Effets et sons par matière (`sandy`, `snowy`, `scrape`, `toc`, `nope`). Trou dans le sable recoloré couleur sable (`sandTint`, aussi au chargement).
- `designRest()` : les gestes gardent la même direction d'outil si un nouveau modèle change `toolRest`. `gripLeft` : avec `userData.carry` (outil tenu au milieu du manche), la main gauche prend la poignée.
- Testé en caméra du jeu (vraies touches) : terre, sable, arbre, mur, chemin, caillou, eau. Neige non testée (île d'été).
## 22/12 — décor de l'île, 1re livraison (fil « Embellir le décor de l'île »)
Demande : un rendu extérieur « terminé », au niveau de ses captures. Arbres non retouchés (validés).
- Couleurs (game/src/game/post.ts) : le rendu ACES grisait le ciel et noircissait toits et feuillages → tons « neutres » (Khronos PBR Neutral), réunis avec l'étalonnage en une seule passe. Exposition réglée dehors et dedans dans updateLight (game.ts).
- Ciel : bleu franc, cumulus aux bords nets éclairés par le dessus, étoiles rondes la nuit, nuages roses au couchant.
- Falaises (game/src/world/terrain.ts) : dents de scie car la roche était peinte par sommet → roche et rebord d'herbe en festons dessinés au pixel d'après la hauteur dans l'étage (sol plat = toujours 0). Attribut `info` = rampe, eau douce. Berges en terre.
- Herbe : motif rayé remplacé par des touffes peintes (tuftTex, 10 m), dans le sol : rien ne dépasse, donc rien à ramasser.
- Eau : reflets (causticTex), liseré d'écume, cascades en filets (WATER_GLSL, partagé avec island.ts addFalls).
- Hiver : neige continue au sol + neige sur les toits (snowRoof).
- Bâtiments : `flancs()` (deco.ts) habille les murs de côté de la mairie, de la boutique et des maisons du 1er niveau. Toits : couleur convertie en sRGB dans roofMat (ils sortaient presque noirs). Vitres partagées GLASS, allumées la nuit.
- Ombres : décalage augmenté (hachures sur les façades claires).
- Fluidité : fleurs et buissons des bâtiments fondus avec eux (bakeStatic + floatGeo) : 2929 → 2163 objets dessinés sur la même vue.
- Contrôles : tsc, build, tests/scen.mjs sans erreur JS (l'étape « setup » du test s'est lancée avant la fin du chargement), captures 4 saisons, 3 qualités, nuit, couchant, intérieurs maison/mairie/boutique/musée. Non testé : images par seconde sur une vraie carte graphique, îles visitées, terraformage.
- Planches : planches/Decor-1-avant-apres.jpg et Decor-1-hiver-avant-apres.jpg.
## 22/12 — citrons minuscules en tombant
- Cause : dans l'arbre, le citron est une boule de rayon 1 réduite à ~0,16 (nature.ts). Quand il tombe, dropFruits (game.ts) remplace le fruit par le modèle d'objet et lui COPIE l'échelle de la boule. Pour les autres fruits, le modèle de l'arbre est à l'échelle 1, donc ça marchait ; le citron d'objets3d est déjà à taille réelle → 0,17 m × 0,16 ≈ 3 cm.
- Correctifs : (1) dropFruits mesure la taille visible du fruit dans l'arbre et met le fruit qui tombe à cette taille (plus de copie d'échelle brute) ; (2) le citron de l'arbre utilise le vrai modèle (lemonOnTree, nature.ts) à la taille de l'ancienne boule ; (3) props.ts : table ITEM_SIZE + itemFit() — les objets refaits (objets3d/produits3d) sont ramenés à la taille « jouet » des anciens objets (pomme ~34 cm) au lieu de leur taille réelle.
- Mesuré dans le jeu (secouer tous les arbres fruitiers du TEST) : avant citron 3-4 cm, pommes/poires/oranges 50-69 cm ; après citron 53-59 cm. Planche planches/Citron-tombe-avant-apres.jpg. Contrôles : build, tsc, tests/scen.mjs OK.
- Les outils v2 (hache, pelle, filet…) commencés sont mis de côté (patch dans /mnt/project-files/modeles/brouillons/) : la créatrice veut un outil à la fois, en commençant par la pelle.

## 22/12 (nuit) — intégration des PR 31 à 34 (fil intégrateur)
- PR 31 (geste de la hache visible depuis la caméra), PR 32 (caméra qui ne bloque plus, meubles plus coupés dans les bâtiments), PR 33 (interface refaite d'après les captures, contient la protection de la PR 30 contre le crash des dialogues, cause pas encore trouvée), PR 34 (citrons minuscules en tombant, tailles des objets alignées) : fusionnées dans main une par une. HTML reconstruits depuis game/ à chaque fois (conflits HTML jamais résolus à la main), journal et TODO fusionnés en gardant les deux côtés.
- Après chaque fusion : tsc, build, tests act/cmp/load/items OK (345/345 objets ont un modèle, aucune erreur JS), et copie des 2 HTML dans /mnt/project-files/jeu/ (là où la créatrice télécharge le jeu).

## 22/12 — décor de l'île, 2e livraison : vent, halos de nuit, fleurs (fil « Embellir le décor de l'île »)
- Vent (game/src/world/vent.ts, nouveau) : une seule brise pour toute l'île, calculée par la carte graphique (`WIND.t`, `WIND.force`). `windy(objet, amplitude, hauteur)` : le pied reste fixe, le haut se balance. Branché sur feuillages (troncs et fruits exclus, forme des arbres inchangée), buissons, fleurs, herbes. Remplace l'ancien balancement qui tournait l'arbre entier.
- Nuit : `lightPool` (island.ts) pose une tache de lumière chaude au sol sous chaque lampadaire et devant chaque porte ; l'intensité suit la nuit dans updateLamps (game.ts). Retirée avec le bâtiment ou la lampe.
- Fleurs (game/src/world/fleurs3d.ts, nouveau) : tulipe, rose, cosmos, pensée, anémone, lys, jacinthe, chrysanthème modelés pétale par pétale (trois fleurs, un bouton, feuillage), chaque touffe = un seul objet à dessiner. Mauvaises herbes : touffe, fleurette, trèfle, pissenlit. flowerClump et weedTuft (nature.ts) gardent leur nom ; les anciens modèles ne servent plus que pour la planche (`window.__vieillesFleurs`).
- `window.__atelier` (main.ts) : accès aux modèles pour fabriquer des planches de contrôle.
- Contrôles : tsc, build, captures été et hiver, jour et nuit, vues de près et caméra du jeu, aucune erreur JS. Non testé : fluidité sur une vraie carte graphique.

## 22/12 — décor de l'île, 3e livraison : berges, sol, rochers et souches (fil « Embellir le décor de l'île »)
- Berges en escalier. Causes : 1) la grille du sol n'a que 3 points sur la largeur d'une berge ; 2) la largeur des rivières sautait à chaque segment (map.ts freshMask). Correctif : cases de berge redécoupées en 4 × 4 à l'affichage avec une courbe lisse (`fineBanks`, terrain.ts, sol et eau), largeur continue. La grille du jeu (hG, mG, cases) garde la même résolution.
- Sol moins vide : `semisTex(season)` (terrain.ts) peint trèfles et pâquerettes en bouquets, pétales au printemps, feuilles tombées en automne. Rien ne dépasse du sol, rien à ramasser. Absent en hiver (neige).
- Rochers (game/src/world/roches3d.ts, nouveau) : 4 blocs gris à grands pans adoucis, arêtes usées claires, version blonde sur la plage, neige sur le dessus en hiver (`ROCHE.neige`). natureRock garde son nom ; 285 Ko de points écrits à la main retirés du code.
- Souches : racines, écorce, cernes ; bouleau à écorce blanche.
- Contrôles : tsc, build, captures été, automne et hiver, aucune erreur JS. Non testé : terrassement (rivière creusée par la joueuse) avec les nouvelles berges, fluidité sur une vraie carte graphique.

## 22/12 — décor de l'île, 4e livraison : place, bâtiments vus de tous les côtés, ombres (fil « Embellir le décor de l'île »)
- Place : squelette de mégacéros refait os par os (game/src/world/cerf3d.ts, nouveau) : vertèbres, côtes, omoplates, bassin, crâne, bois palmés avec andouillers. deerStatue (skeleton.ts) garde son nom ; le squelette du musée n'est pas touché.
- Musée (`museeFacade`, deco.ts) : portes vitrées à la place du rectangle noir, tapis d'une seule pièce qui descend les marches, pilastres et fenêtres sur les côtés et à l'arrière, toit du porche raccordé au grand toit. Extérieur conservé pour le reste.
- Arrière des maisons, de la mairie et de la boutique : `flancs()` accepte `dos` (colombages, fenêtres à volets, bûches, tonneau). Les pans de bois des côtés de la mairie et de la boutique étaient noyés dans le mur : ressortis. Aéroport : fenêtres et lattes sur les 3 côtés nus.
- Ponton de l'aéroport : traits blancs retirés (c'étaient des pointillés de guidage).
- Ombres (post.ts) : les 17 lectures de la carte d'ombre n'étaient pas adoucies entre deux cases → marches et hachures sur les murs clairs. Remplacées par 16 lectures pondérées, et lumière rasante adoucie.
- `window.__vent` (0 à 1) : force de la brise près du joueur, pour le son.
- Contrôles : tsc, build, captures été et hiver, jour et nuit, aucune erreur JS. Non testé : maisons agrandies (niveaux 1 et 2) vues de dos, fluidité sur une vraie carte graphique.
- Fossile (endroit 'dig:') : terre + étincelles à 0,52 s ; `showOff` enveloppé : l'objet part du trou, monte en arc en tournant et grossit jusqu'aux mains (`player.__rise`, 0,5 s).
- Neige : même règle que le sol (`season === 'hiver'` ou thème neige) ; trou en neige tassée, poudre blanche en creusant et en rebouchant. Hache : mur (toc, poussière, rebond), buisson (feuilles, froissement), eau (non de la tête).

## 22/12 — la pelle refaite (planche → modèle → prise en main)
- Planche : planches/Pelle-1-planche.png (1,05 m pour un personnage de 1,33 m, poignée en D, douille, lame bombée, couleurs, point de prise). Style final repris de la planche de référence interne (vert sauge, bois chaud, or, petite fleur crème, liane, motif de feuille).
- game/src/actors/toy.ts, toolMeshBase('shovel') : nouveau modèle à taille réelle (échelle de la main 1 au lieu de 1,3). Lame = vraie surface fine bombée avec épaisseur, couleurs dans les sommets (bords usés dorés), bord doré pour ressortir sur l'herbe. Nouveaux matériaux varnish() (bois verni lisse) et satin() (métal satiné) à la place du velours.
- Prise en main : avant, la pelle était tenue par le bout, en diagonale au-dessus de l'épaule, cachée derrière la grosse tête depuis la caméra. Maintenant : main au milieu du manche (userData.carry = 0.44), toolRest 1.75 → lame devant ~10° au-dessus de l'horizontale. Mesuré en jeu : bout de la lame à 28 cm du sol, poignée à 11 cm, jamais dans le sol. userData.tip = (0, 1.053, 0.018).
- Le fil des animations a les nouvelles cotes : ses gestes de pelle partent de toolRest + décalage, ils sont à reprendre.
- Non testé en jouant : marcher en pente avec la pelle, creuser (geste à refaire par le fil des animations).


## 22/12 6 h — interface : tailles d'écran
- theme-clair.css : sur téléphone (moins de 700 px de large), heure et carte plus petites sans se chevaucher, sac en bulle compact sous le bouton téléphone, établi sur une colonne (grille puis fiche avec les matériaux visibles), objectifs à tampons qui ne débordent plus. Sur très grand écran (1600 px et plus), toute l'interface est agrandie.
- ui.ts : le nombre de colonnes du sac dépend maintenant de la largeur de l'écran.
- Fusion de main dans la branche (conflit TODO.md résolu en gardant les deux côtés), HTML reconstruits. Bots : 0 erreur JS.

## 22/12 6 h 30 — interface : menus des lieux et réglages
- Projets de la mairie et articles spéciaux : cartes blanches à pois avec une vignette dessinée par projet (upIcon dans iconsIle.ts : chemin, pavés, briques, dalles, clôtures, agrandir, étage, combinaison, sacs), prix en pastille, « Acquis » en vert. Les cases vides de la page ne sont plus des rectangles blancs.
- Coffre : deux bulles crème (Mon sac / Coffre), cases rondes comme le sac, emplacements vides visibles en petits points (avant : côté coffre invisible), flèches en pastilles jaunes ; une colonne sur téléphone.
- Réglages : pictogrammes plats dessinés (setIcon) à la place des icônes peintes dans les onglets.
- Vérifiés sans changement : roue des outils, jauge de pêche, choix des dialogues. Captures : /mnt/project-files/interface/v7/.
- Écrans d'accueil : plus aucun bouton du jeu (téléphone, outil, « F menu ») par-dessus le chargement, la création du perso et le choix de l'île ; titre « Choisis ton île ! » propre (plus de contour baveux).

## 22/12 7 h — applis du téléphone
- Garde-robe : vraies vignettes 3D de TON perso habillé (tenues, accessoires) au lieu de simples mots (lookThumb dans thumbs.ts, mis en cache).
- Habitants : portrait de chaque habitant, cœurs d'amitié en rose.
- Encyclopédie : silhouette grise de la bestiole pas encore attrapée au lieu de « ? ».
- Construire : grandes vignettes dessinées de chaque motif de sol (pathIcon, vraies couleurs du chemin : terre, pavés, briques, planches…) et de la clôture.
- Captures : /mnt/project-files/interface/v7/ (cap_D_g1, g2, hab, enc, bt).
- Joueurs : champ du code arrondi, code en pastille, liste des joueurs en pastilles avec le portrait de ton animal.
## 22/12 — jardin des intérieurs : nuit et légèreté (game/src/world/abords.ts)
- Nuit : si l'heure du jeu est entre 19 h 30 et 5 h 30 (isNight de cosy.ts), les matériaux du jardin sont copiés et assombris en bleu nuit ; les lumières (lanternes, lampadaires) gardent leur lueur. Avant, le jardin restait en plein jour car les intérieurs sont toujours éclairés comme à 13 h.
- Légèreté : buissons et arbres passent par un registre `place()` puis un InstancedMesh par pièce de modèle (version basse du LOD des arbres, 3 variantes par espèce). Espacement un peu plus large. Mesure boutique : 783 objets / 452 k triangles (avant 1 398 / 1,59 M).
- État : PR 45 (jardin autour des intérieurs) + ces commits. Suite de l'étape 7 : meubler les pièces qui paraissent vides (boutique, mairie, musée, aéroport, camping, maisons d'habitants).
## 22/12 (nuit) — animations des personnages, passe « niveau AAA » (fil « Animer les personnages et la plongée », feuille de route 6.1 à 6.6)
- Mesure : animations/films_persos/saccades.mjs joue une session (repos, marche, arrêt, course, virage, demi-tour, parler, porte, banc, nage, plongée) à 60 images/s avec horloge virtuelle et repère les images où la tête, une main, un pied, le corps, la caméra ou la rotation sautent beaucoup plus loin que les voisines.
- game/src/actors/animPersos.ts :
  - SOLS : surfaceAt(x, z, y) (chemins posés, ponts occ 2, intérieurs, sable / sable mouillé selon la hauteur, eau de mer et de rivière, neige en hiver) ; footfall() à chaque pied posé (phase de marche) : traces (réserve de 70 décalques, texture de patte), poussière, mottes, brins, gouttes, ronds ; bruit de pas synthétisé (stepSound) sauf si window.__sonPas existe ; événement window 'pas' { sol, pied, course, vitesse, volume, role, x, z, toy }. Interface promise au fil du son : ne pas la changer sans le prévenir.
  - Démarche : rebond inversé (bas au contact, haut au passage), écrasement au contact ; fondu du penché marche → course ; pas plus hauts dans l'eau, la neige, le sable.
  - Particules : matériaux en réserve (freeMat) au lieu de dispose() (évite une recompilation de shader à chaque nouvelle particule).
  - glideRoot(..., fromRy) : se retourne pendant le petit saut en s'asseyant / se levant (joueur et habitants sur les bancs). Joueur immobile tourné d'un coup par le jeu → rotation lissée.
  - Écouter : pose fondue (S.lw). Entrer : les pas s'éteignent en douceur.
  - Robe : skirtSway() (ressort autour de la taille). Manger : useItem enveloppé, startEat / eatPose (aliment à la bouche via itemMesh, 3 bouchées, miettes, cœur, tape sur le ventre).
  - Portes : doorBrain() ouvre la porte quand le joueur s'en approche en marchant vers elle, pendant l'entrée et la sortie (b.__dHold), puis la referme ; stepDoors() anime les pivots.
- game/src/world/portes.ts (nouveau) : hingeDoor(g, rect) regroupe le battant (et ce qui est posé dessus) dans un pivot nommé « porte » (les objets nommés ne sont pas fusionnés par bakeStatic) + fond chaud « porte_fond ». Appelé dans house2.ts (maisons), deco.ts maison26, townHall2 (mairie, 2 battants), shopFront (boutique, 2 battants).
- game/src/actors/toy.ts : robe, ourlet remonté de 0,01 à 0,065, maillage nommé « jupe » (T.__jupe).
- GIF : animations/films_persos/s_sols.mjs, s_portes.mjs, s_manger.mjs.
- Coudes : rigArm() transforme au vol les maillages du bras (modèle Blender ou sculpté, manches longues, combinaison) en SkinnedMesh à 2 os, poids selon la hauteur (fondu 5 cm) ; T.hand est rattachée à l'os du coude ; elbows() règle le pli (0 pendant les gestes d'outils, pour ne pas changer leurs animations). Revérifié toutes les secondes (habits changés).
- Émotions : emote(T, 'surpris'|'note'|'triste'|'fache'|'goutte') = Sprite au-dessus de la tête (textures dessinées au canvas, sans emoji), lancée au début d'une réplique selon l'humeur ; coudes selon l'humeur dans elbows(). GIF : s_emotions.mjs.
- Non vérifié en jouant pour de vrai : le son des pas au casque, les portes des maisons d'habitants (filmé : boutique et mairie).
## 22/12 — tailles des objets au sol et en main harmonisées
- Cause : chaque objet garde la taille de son modèle, sans règle commune. Certains sortaient minuscules (ammonite 17 cm, framboise 19 cm), d'autres géants (buisson 1,35 m, branche 84 cm, ruche 80 cm).
- game/src/world/props.ts : itemMesh passe maintenant toujours par itemFit. En plus de la table ITEM_SIZE (tailles exactes), une fourchette par famille (KIND_FIT) ramène le côté le plus long entre un minimum et un maximum : fossiles 40-55 cm, fruits 28-45, fleurs 40-52, coquillages 24-48, matériaux, nourriture, divers 24-50. Les meubles, poissons et insectes ne changent pas.
- Mesuré sur les 345 objets : plus aucun objet hors fourchette. Planche : planches/Tailles-objets-avant-apres.jpg.
- Non testé en jouant : l'aspect dans le musée et dans les mains lors de la « présentation » d'une trouvaille (agrandie ×1,8 comme avant).

## 22/12 — Pelle v2 : gestes revus pour le nouveau modèle (anim-outils)
- Creuser : on soulève la pelle lame vers le sol (avant : lame vers le ciel), on la plante en biais devant soi, le pied appuie, levier, on jette la motte.
- Pendant creuser, racler et piquer, la main glisse du milieu du manche jusqu'à la poignée (userData.carry → 0), puis revient : la lame se plante assez loin devant pour se voir de dos (caméra basse). Si un geste est coupé, la main revient au milieu du manche.
- Vérifié en jeu (caméra basse) : sable, neige, arbre, caillou, mur, chemin, eau ; 0 erreur. Non testé : sons, vrai PC.

## 22/12 — Hache v2 : gestes revus pour le nouveau modèle (PR 54)
- Élan : la hache est levée derrière l'épaule droite (avant, elle pendait vers le sol).
- Coup : le modèle tourne pour que le tranchant mène (userData.spin → π/2 pendant le geste, retour à π/4 après). Sans effet sur l'ancienne hache.
- Vérifié en jeu (caméra basse) avec la hache v2 : arbre, mur, buisson, caillou, eau ; 0 erreur.
## 22/12 — boutique meublée + lampadaires du jardin
- Nouveau game/src/world/shopdeco.ts : dressShop(g, solid) appelé à la fin de shopInterior (interior.ts). Tapis, lambris latéral, fenêtres et appliques (cosyWindow/sconce/panelTex désormais exportés de cosy.ts), fanions muraux, étal de fruits, cagettes (modèles de récoltes produits3d), étagères murales, tableau noir, banc. Objets gênants ajoutés aux zones solides. Tout le décor fixe est fusionné par matériau (bakeStatic) : 116 objets au lieu de 1 138.
- game.ts cutWalls : ne cache plus que ce qui est collé à un mur (≤ 0,8 m dehors). Avant, le poteau des lampadaires du jardin était pris pour un mur et caché.
- Suite : mairie, puis musée, aéroport, camping, maisons d'habitants.
- vent.ts : le balancement au vent tient compte de instanceMatrix (USE_INSTANCING). Sans ça, les feuillages des arbres instanciés du jardin (abords.ts) étaient tous dessinés au même endroit, au milieu de la pièce, et les arbres n'avaient que leur tronc.
## 22/12 — la hache refaite (modèle et prise en main)
- game/src/actors/toy.ts, toolMeshBase('axe') : nouveau modèle de 0,78 m à taille réelle (échelle de la main 1 au lieu de 1,3). Manche galbé en bois verni, poignée en cuir vert sauge avec coutures, liane, fer en un seul volume lissé (talon arrondi, œil, lame évasée en barbe), fil doré au tranchant, petite fleur crème sur chaque face.
- Prise en main : userData.spin = 45° (setTool tourne le modèle autour du manche). userData.tip = bout du tranchant. toolRest inchangé (1.3), donc les gestes actuels du fil des animations restent dans la même direction.
- Avant/après en jeu de profil, de face et de dos : planches/Hache-avant-apres.jpg.
- Non testé en jouant : couper un arbre avec la nouvelle hache (le geste vient du fil des animations).
## 22/12 — le filet refait (modèle et prise en main)
- game/src/actors/toy.ts, toolMeshBase('net') : nouveau modèle de 1,18 m à taille réelle (échelle de la main 1 au lieu de 1,3). Manche en bois verni, poignée en cuir vert sauge, liane, douille et fourche dorée, cerceau vert sauge de 34 cm avec ourlet et perles dorées, petite fleur crème, poche en tulle (motif de mailles et voile léger) qui pend vers le sol au repos.
- Repère : poche vers +z (au repos +z regarde le sol), ouverture vers -z, userData.tip = centre du cerceau (0 ; 1,01 ; 0). toolRest inchangé (1.3).
- Avant/après en jeu de profil, de face et de dos : planches/Filet-avant-apres.jpg.
- Non testé en jouant : attraper un insecte avec le nouveau filet (le geste vient du fil des animations).

## 22/12 — mairie meublée
- shopdeco.ts : dressMairie(g, solid) appelé à la fin de mairieInterior (pas la tente). Chemin, coin d'attente (f_armchair_pillows ×2, f_table_small, service à thé), présentoir à dépliants, boîte à idées « Vos idées », horloge murale, 2 tableaux (painting exporté de cosy.ts), appliques. Décor fusionné (bakeStatic).
- Suite : accueil du musée, aéroport, camping, maisons d'habitants.

## 22/12 — accueil du musée
- shopdeco.ts : dressMuseumHall(g, block), appelé dans museumInterior après les plantes du hall. Poteaux et cordons de velours (zones solides fines, l'entrée du tapis reste libre), ammonite sur colonne, banquette ronde, urne à dons, chevalet « Musée » (aquarium à gauche, insectes à droite, fossiles à l'étage), présentoir, 2 tableaux. Décor fusionné.
- Suite : aéroport, camping, maisons d'habitants.

## 22/12 — aéroport habillé
- shopdeco.ts : dressAirport(rk, solid) appelé avec abords dans airportInterior. Rose des vents au sol, chariot à bagages, pile de valises, poteau indicateur (Île Fleurie, Mystère, Tropicale, Maison), 3 affiches de voyage sur les murs latéraux, lambris. Décor fusionné.
- Suite : camping, maisons d'habitants.

## 22/12 — accueil du camping
- shopdeco.ts : dressCampReception(g, solid) dans campReceptionInterior. Tapis, tas de bûches, sac et duvets, pagaies, appliques. Les lanternes pendues au plafond (x ±2,5) sont supprimées (règle de la créatrice : rien au plafond).
- Suite : maisons d'habitants.

## 22/12 — maisons d'habitants personnalisées
- Nouveau game/src/world/villagerdeco.ts : dressVillager(g, push, villager, w, d), appelé dans houseInterior pour les habitants. Un thème par habitant (THEMES), placé sur 3 places libres (devant droite A, devant gauche B, fond milieu C), plus un décor mural à gauche et un objet sur la petite table. Rien au plafond, objets gênants solides.
- Étape 7 terminée pour tous les bâtiments (boutique, mairie, musée, aéroport, camping, maisons). Suite possible : 2e passe de détails et bots testeurs.
## 22/12 — la canne à pêche refaite (modèle et prise en main)
- Cause du défaut : l'ancienne canne (1,43 m une fois agrandie ×1,3) était tenue comme les autres outils (toolRest 1.3), donc presque à l'horizontale, et traînait au sol devant le personnage.
- game/src/actors/toy.ts, toolMeshBase('rod') : nouveau modèle de 1,4 m à taille réelle (échelle 1). Poignée en liège, talon doré, moulinet vert sauge et or (fleur crème sur le flanc, manivelle à bouton crème), brin en bois verni qui ploie vers +z, 6 anneaux dorés, fil crème du moulinet au bout, liane à 3 feuilles. userData.tip = bout du brin.
- setTool : toolRest 1.05 pour la canne (tenue un peu relevée). Le fil des animations compense déjà un toolRest différent (designRest).
- Non testé en jouant : lancer et ferrer avec la nouvelle canne (gestes du fil des animations ; le bouchon reste celui du jeu, props.ts bobber).

## 22/12 14 h — interface : reprise (bulle Objectif, Poufs, dialogue, Demandes)
- ui.ts tickHud : les minuteries de l'interface (heure, bulle Objectif, Poufs) comptent en temps réel. Avant, elles suivaient le temps du jeu, plafonné quand les images ralentissent : sur un ordinateur lent (et chez les bots), la bulle Objectif et les Poufs restaient affichés bien plus longtemps que prévu. La bulle Objectif n'apparaît plus qu'après 4 s d'arrêt (ou 7 s quand l'objectif change).
- Boîte de dialogue plus basse et plus large (texte 20 px, marges réduites) ; sur téléphone, le nom ne recouvre plus la première ligne.
- Appli Demandes : une carte par habitant avec son portrait, l'objet voulu (vignette + quantité) et la paie en pastille.
- Captures : /mnt/project-files/interface/v8/.
## 22/12 — maison du joueur meublée à l'arrivée
- cosy.ts starterFurniture : 21 meubles par coins (chambre au fond à gauche, salon au fond à droite, cuisine contre le mur de droite avec coin repas, coin lecture devant à gauche, plantes). Grille 10×10, places ×1,5 pour 15×15. Appliqué seulement à la première entrée (edits['int:'+id] vide), comme avant.
## 22/12 — l'arrosoir refait (modèle et prise en main)
- game/src/actors/toy.ts, toolMeshBase('can') : nouveau modèle de 34 cm à taille réelle (échelle 1 au lieu de 1,3). Corps bombé émaillé crème (pour ressortir sur l'herbe), bagues dorées, couvercle vert sauge, anse vert sauge avec poignée en bois verni sous la main, long bec vert sauge, pomme dorée percée de trous, grandes fleurs corail sur les flancs, liane autour du pied.
- Repère inchangé : origine = la main sur l'anse, bec vers +z, toolRest 0.1. userData.spout = sortie de la pomme (0 ; -0,125 ; 0,33), userData.tip = la même.
- Non testé en jouant : arroser avec le nouvel arrosoir (le geste et l'eau viennent du fil des animations, qui lit userData.spout).
## 22/12 — le lance-pierre refait (modèle)
- game/src/actors/toy.ts, toolMeshBase('slingshot') : fourche en Y en bois verni, poignée en cuir vert sauge avec coutures crème, bagues et embouts dorés, petite fleur crème au creux de la fourche, liane, élastique corail, pochette en cuir crème tirée vers -z. Échelle 1,3 gardée (petit outil, exagéré pour se lire).
- userData.tip = la pochette (0 ; 0,185 ; -0,074) dans le repère du modèle.
## 22/12 — l'échelle et la perche refaites (modèles tenus en main)
- game/src/actors/toy.ts, toolMeshBase('ladder') : montants en bois verni légèrement resserrés en haut, 6 barreaux plus foncés cerclés d'or, patins vert sauge, embouts dorés, petite fleur crème sur le dernier barreau, liane sur un montant. Même taille et même repère qu'avant.
- toolMeshBase('pole') : bambou verni couleur naturelle, nœuds vert sauge cerclés d'or avec une petite feuille, poignée en tissu crème au niveau de la main, embouts vert sauge. Même longueur (1,5 m) et même repère.
- Non fait : l'échelle posée contre une falaise (autre modèle, game.ladders), à refaire ensuite dans le même style.

## 22/12 — vraie horloge murale (7.5)
- shopdeco.ts wallClock(r) exporté : cadran avec chiffres, aiguilles réglées sur l'heure du jeu juste avant chaque dessin (onBeforeRender ; window.__forceHour sinon gameTime). userData.live : bakeStatic ne fusionne pas ce qui bouge.
- Aéroport (interior.ts) : la pendule de table collée au mur (atelierIle('horloge')) est remplacée par wallClock(0.42). La mairie a aussi des aiguilles vivantes.

## 22/12 — galerie des fossiles moins sombre (7.3)
- interior.ts museumInterior : galerie de l'étage avec murs bleu-vert plus clairs et parquet chaud (avant : sol presque noir). Lumières du plafond de la galerie plus fortes (7 → 12). Socles des squelettes en bois foncé avec un dessus ardoise (avant : noirs).

## 22/12 — activités de la mairie (7.2)
- game.ts : defiDuJour() remplace l'entrée « Concours » du panneau (Projets / Défi du jour / Fêtes). Objet et quantité tirés chaque jour (rngFrom('defi'+seed+today())), récompense 600 + 150 × quantité, une fois par jour (save.daily.defi22).
- interior.ts mairieInterior : point « Lire la boîte à idées » (kind 'look') avec une idée d'activité différente chaque jour.
- 22/12 14 h 45 : fusion de main (PR 65 Courrier/Habitants). Menus de l'anniversaire (Habitants) en pastilles arrondies avec flèche dessinée ; Courrier vide : grande enveloppe dessinée qui flotte doucement.
- 22/12 15 h : chaque fenêtre s'ouvre avec un petit rebond et un son (une seule fois, pas à chaque rafraîchissement). Textes (5.12, premier passage) : messages en double unifiés et adoucis (« Il te manque quelques Poufs. », « Ton sac est plein. », « Les clôtures se posent sur l'herbe. », « Les plans ne se vendent pas : garde-le pour construire. »…), emojis retirés à la source dans ces messages.

## 22/12 19 h — 5.11 icônes des objets plus « dessin »
- thumbs.ts : les icônes (rendues depuis les modèles 3D actuels, outils refaits compris) passent en aplats façon dessin : ombrage en 3 tons francs, puis celShade() (léger adoucissement qui efface le grain « photo » des textures, luminosité ramenée à 4 paliers en gardant la teinte, bords nets repris de la silhouette d'origine), contour plus épais et plus uni. Planche avant/après : /mnt/project-files/interface/icones/icones-avant-apres.png.

## 22/12 19 h 30 — 5.12 textes, deuxième passage
- Messages plus courts et plus doux, sans emoji ni « Incroyable / Félicitations / Attention » : arrivée d'un habitant, commande livrée, câlins des animaux, maison fermée ou réservée (« demande-lui l'accès »), maison commune, versions différentes du jeu à deux, petits soucis techniques.
## 22/12 — taille des fruits : 30 à 35 cm partout
- Relevé par les bots : 51 à 71 cm dans l'arbre et jusqu'à 89 cm au sol, aussi gros que la tête du personnage.
- game/src/world/props.ts : ITEM_SIZE des fruits d'arbre (citron, pomme, orange, poire, pêche, cerise, coco, banane) ramené à 0,24-0,26 (× 1,3 au sol = 31-34 cm). Nouvelle constante FRUIT_SIZE = 0,31 m.
- game/src/world/island.ts, addTree : chaque fruit accroché à l'arbre est mis à FRUIT_SIZE en taille visible, quelle que soit l'échelle de l'arbre (la forme des arbres ne change pas).
- Mesuré en secouant 7 arbres : 28 à 31 cm dans l'arbre, 30 à 36 cm au sol (avant 51-65 et 51-73).
## 22/12 — outils qui passaient dans le sol au repos (relevé par les bots)
- Ces correctifs avaient été poussés sur les PR 63 et 66 juste après leur fusion : ils sont remis ici.
- Arrosoir : la main du personnage n'est qu'à ~19 cm du sol, et l'arrosoir pendait 36 cm dessous (-20 cm dans le sol). Anse en demi-cercle plus basse, corps remonté de 7 cm, affiché à 0,72 dans la main. Mesuré : +5 cm.
- Perche : userData.carry = -0,18 (avant -11 cm, mesuré +8 cm). Pelle : carry 0,38 au lieu de 0,44 (avant -4 cm pendant les gestes d'attente, mesuré +5 cm).
- Canne : toolRest 1.05 (tenue relevée), la ligne de la PR 62 qui manquait dans main.
## 22/12 — Étape 8.4, lot 1 : meubles du salon refaits (game/src/world/meubles3d.ts)
- Avant : canapés, fauteuils, chaises et tables du catalogue venaient d'un pack générique (blocs lisses, bois orange uni, aucun détail).
- Après, même famille que les outils refaits (bois verni, tissus doux à grain, touches dorées) :
  - canapés et fauteuils à accoudoirs roulés, coussins rembourrés capitonnés, pieds tournés à bague dorée ; coussins décoratifs corail et crème sur les versions « à coussins » ;
  - chaise bleue = chaise de cuisine à barreaux avec galette nouée ; chaise en bois = chaise à fuseaux à arceau ; chaise moderne = rembourrée crème sur pieds fuselés ;
  - table de ferme à 3 planches et pieds tournés, guéridon rond à pied tripode, table basse à tablette avec chemin de table et petit pot.
- Ids, prix et cases inchangés (deco.ts remplace seulement la fonction make). Maillages fusionnés par matière (2 à 5 par meuble).
- Vérifié en jeu : posés dans la maison, la joueuse s'assoit sur le canapé et sur une chaise (useSeat). Planches : planches/Meubles-salon-avant-apres.jpg, Meubles-salon-en-jeu.jpg.
- Pas testé : achat en boutique et icônes du catalogue (elles viennent d'images déjà faites, pas du modèle).

## 22/12 — Étape 8.4, lot 2 : chambre (meubles3d.ts)
- Lits : tête de lit haute à panneau en relief et petits clous dorés, montants tournés à pommeaux dorés, pied à barreaux, édredon matelassé (carreaux + coutures), drap replié, oreillers. Le « Grand lit jaune » et le « Lit simple jaune » sont enfin jaunes (ils étaient bleus).
- Commodes et petits meubles : caisson foncé, tiroirs clairs à panneau en relief, gros boutons dorés, pieds boules ; les versions « décorées » portent un vase de fleurs, un cadre photo et une pile de livres.
- Vérifié en jeu : la joueuse se couche sur le grand lit. Planches : planches/Meubles-chambre-avant-apres.jpg, Meubles-chambre-en-jeu.jpg.

## 22/12 — Étape 8.4, lot 3 : cuisine (meubles3d.ts)
- Frigo rétro crème aux angles arrondis, poignées dorées, aimants (fleur, feuille, citron, dessin) ; cuisinière émaillée crème et vert sauge à 4 feux en fonte, boutons dorés, four à hublot ; évier-timbre en céramique crème, robinet col de cygne doré, rideau à carreaux dessous ; plan de travail sauge à plan en bois massif avec planche à pain, pot à ustensiles et tomates ; bouilloire émaillée corail sur dessous de plat.
- Les meubles bas font presque 1 case de large (0,97 m) : alignés, ils se touchent comme une vraie cuisine (avant, 16 cm de vide entre chacun).
- Planches : planches/Meubles-cuisine-avant-apres.jpg, Meubles-cuisine-en-jeu.jpg.

## 22/12 — écran de vol (7.5)
- ui.ts fade(cb, text, vol) : nouveau mode vol (ciel en dégradé, 3 nuages, avion en SVG). L'animation reste en pause pendant le chargement de l'île et démarre ensuite (classe go), écran gardé 2,4 s. style.css : .fade.vol, @keyframes vol22 / nuage22.
- game.ts travel : textes sans emoji (« En route vers … », « Retour à la maison… »), mode vol activé. Aller-retour testé.
## 22/12 — Étape 8.4, lot 4 : luminaire, tableaux, étagères, tapis, livres, plantes (meubles3d.ts)
- Lampadaire de salon : pied tourné sur trépied, abat-jour plissé crème légèrement lumineux, liserés corail, tirette dorée (pas de vraie lampe : chaque lumière ajoutée recompile toutes les matières et fige le jeu).
- « Grand tableau » = chevalet avec un paysage peint (île, mer, maisonnette) et pots de peinture ; « Cadre photo » = cadre doré avec photo de deux amis et fleur.
- Pile de livres reliés (pages, filets dorés, marque-page, tasse posée dessus) ; étagères basses garnies de livres de couleurs, plante et bocal de bonbons.
- Tapis tressé ovale (anneaux crème, corail, sauge, miel) et tapis rayé à franges.
- Cactus côtelés à épines crème et fleur rose dans des pots en terre cuite peints.
- NOUVEAU : 3 plantes d'intérieur au catalogue (f_plante_monstera, f_plante_caoutchouc, f_plante_palmier, 1 case, intérieur).
- Les icônes du catalogue sont rendues depuis les modèles (ui/thumbs.ts) : elles suivent toutes seules.
- Planches : planches/Meubles-deco-plantes-avant-apres.jpg, Meubles-deco-en-jeu.jpg. La lampe de chevet et le tabouret gardent leur modèle déjà refait (decoMesh).

## 22/12 — collections du musée vérifiées (7.4)
- Contrôle : toutes les bestioles (FISH + BUGS, 61 en test) données au musée → une seule étiquette chacune, habitat correct (bassin Océan / Eau douce / aile des insectes / jardin aux papillons).
- data.ts : id 'lune' renommé « Lampris » (avant : 2e « Poisson-lune ») ; id 'rhinoceros' renommé « Dynaste Hercule » (avant : 2e « Scarabée rhinocéros »). creatures3d.ts : nouveau modèle lampris() pour C.lune.
- Reste 7.4 : squelettes, statues, tableaux.

## 22/12 (journée) — intégration des PR 35 à 90 (fil intégrateur)
- Fusionnées dans main, une par une, HTML reconstruits et copiés dans /mnt/project-files/jeu/ après chaque fusion : 35, 38, 39, 48, 40, 41, 42, 43, 44, 45, 47, 49, 46, 36, 50, 51, 52, 53, 57, 54, 56, 58, 55, 60, 61, 62, 63, 59, 64, 66, 65, 67, 68, 69, 70, 72, 74, 77, 78, 73, 75, 76, 80, 79, 81, 82, 83, 84, 86, 85, 89, 87, 88, 90. Fermées car déjà dans main : 29, 32, 43. La 71 a été fermée par son fil (doublon de la 73).
- Contrôles après chaque fusion : tsc, build, démarrage de jeu.html, 5 actions, 345/345 objets avec un modèle, aucune erreur JS. La pose d'un plan de maison dans la vue basse (PR 38) a été vérifiée : aperçu visible, fenêtre « On construit ici ? », plan consommé.
- Conflits réglés à la main : établi (onglets de l'interface 2e version + coffres et quantité de la 9.3) ; marqueurs de conflit déjà committés dans la branche de la PR 44 (ui.ts, theme-clair.css), retirés en gardant les deux côtés ; ligne de taille des outils dans toy.ts (garde shovel, axe, net, rod, can) ; lanternes de la réception du camping (appliques murales de la PR 61 gardées) ; CSS ajoutés des deux côtés gardés.
- Incident : un push de main avec des marqueurs restants dans ui.ts (fusion PR 44), corrigé quelques minutes après (16cd91c). Le dossier du jeu n'a jamais reçu cette version cassée. Garde-fou ajouté : la fusion s'arrête s'il reste un marqueur dans game/src.
- « 6 habitants au lieu de 7 » : rien ne manque, l'île TEST a 6 maisons d'habitants ; le 7e compté avant était un campeur de passage (campeur_test_tente1), présent ou non selon le moment.
- Non vérifié en jouant pour de vrai : sensations de la caméra, sons, jeu à deux après toutes ces fusions.
- 22/12 19 h 15 : relecture des paroles des habitants (paroles.ts, amis.ts, PR 65). La phrase bizarre de Balun (« réveillée deux jours plus tard ») est remplacée, ainsi qu'une dizaine d'autres trop longues ou confuses (vouvoiement isolé, « il comprendra, ou elle »…). Les lignes sont remplacées sur place, jamais supprimées, parce que leur numéro sert à ne pas redire la même phrase le même jour.
## 22/12 — Mains nues : une réponse par matière (relevé des bots)
- Avant : Action sans outil et sans rien à prendre = petit saut identique partout, sans son.
- Maintenant (game.ts appelle game.bareTouch, défini dans animations/anim_outils.js) : mur, arbre ou rocher = le bras sort et tapote deux fois (toc mat et poussière, ou toc plus sourd et gravillons) ; sable = on s'accroupit et on tâte, grains qui s'écoulent ; neige = poudre blanche ; herbe/terre = brins froissés ; chemin = toc léger ; eau = clapotis et gouttes.
- Les sons d'anim_outils sont notés dans window.__aoSndLog (ils ne passent pas par g.sfx : les bots ne les voyaient pas).
- Vérifié en jeu (caméra basse) : mur, caillou, eau, chemin, sable ; 0 erreur. Non testé : sons, vrai PC. Vu de dos, l'accroupissement reste discret.
- Arrosoir porté avant-bras relevé (bras droit à -1,2 rad, l'arrosoir garde son inclinaison) : la main passe d'environ 19 cm à environ 32 cm du sol, pour que le fil des modèles remette l'arrosoir à sa vraie taille. Le geste d'arroser part de cette pose sans à-coup (vérifié en jeu sur le sable).
- Mains nues (suite) : au sol, le perso plie nettement les genoux (le corps descend de 27 cm) au lieu de se pencher en avant : l'accroupissement se lit de dos.

## 22/12 soir — Lance-pierre : caméra de visée ; arrosoir porté plus haut
- Lance-pierre (game.ts, updateCamera branche « aim ») : la caméra regardait le ciel depuis 1,5 m au-dessus de la tête, le perso et le lance-pierre étaient hors de l'écran. Maintenant : caméra de trois quarts dos (3,6 m derrière, 1 m sur le côté, 1,6 m de haut, champ élargi à 58° pendant la visée puis retour à 38°), elle monte moins que le tir, et le viseur est placé chaque image sur le point visé (projection). Visée de départ 0,45 rad au lieu de 0,75 quand aucun ballon n'est là.
- Pose de visée (anim_outils aimPose) : bras plus levés et écartés, le lance-pierre dépasse de la tête vu de dos.
- Arrosoir porté : posé après l'animation des persos (qui fait rebondir le corps) ; le bras compense le rebond, la main reste entre 0,39 et 0,40 m du sol en marchant (avant : 0,25 à 0,31 m). L'arrosoir peut reprendre l'échelle 1.
- Non vérifié à l'œil : la position du viseur à l'écran (les films masquent l'interface). Non testé : souris, vrai PC.

## 22/12 — meubles qu'on utilise (8.9)
- Nouveau game/src/game/meubles89.ts : utiliserMeuble (appelé dans action() en intérieur), restaurerMeubles (après chaque construction de l'intérieur), musiqueMeuble. État dans save.meubles89['maison:x:z'].
- meubles3d.ts : parties mobiles (mobile() : pivot nommé porte/tiroir, userData.mobile89 et live) et cachées (hidden() : dedans, flammes) ; frigo, commodes, cuisinière refaits avec porte/tiroir ; nouveaux radio() et phono() (f_radio, f_phono dans MEUBLES_NOUVEAUX).
- son/objets.ts : objets à userData.muet89 ignorés, radio/tourne-disque → air de boîte à musique ; son/musique.ts : la musique de fond se tait quand une radio joue.
## 22/12 — Étape 8.6 : styles (meubles3d.ts)
- Refaits (ids gardés) : banc en rondins et lin (vrais rondins à écorce et cernes, coussins de lin), banquette et table rétro cerise (vinyle brillant, côtes crème, joncs chromés, formica, milk-shake), commode/armoire/table chêne et fer (cadre en fer, poignées coquille, charnières, plateau au fil du bois), lanterne en papier (papier washi lumineux à croisillons), clôture de bambou (nœuds, liens de corde), horloge marine (hublot en laiton, cadran en chiffres romains, cordage), tonneau du port (douelles, cerclages, cordage enroulé).
- Nouveaux (14) : zen (coussin et bol de thé, bonsaï cerisier), féerie (chaise croissant de lune, lampe étoile, fauteuil pêche), rétro (tabouret de comptoir, juke-box), nautique (barre de navire, ancre sur socle), espace (lampe soucoupe, fusée jouet), château (trône, chandelier en fer, bannière). Les sièges ont chaise/fauteuil/tabouret dans leur id pour que la joueuse puisse s'y asseoir.
- deco.ts : le remplacement des modèles se fait maintenant en fin de fichier (les objets f_ile_ étaient ajoutés après l'ancien emplacement).
- « Chrome » volontairement non métallique : sans reflet d'environnement, un vrai métal paraît noir.
- Vérifié en jeu (posés dans la maison, assise sur la chaise lune et le trône). Planches : planches/Styles-refaits-avant-apres.jpg, Styles-nouveaux-objets.jpg, Styles-en-jeu.jpg.

## 22/12 — Étape 8.7 : saisons, fêtes, peluches, instruments, tableaux (meubles3d.ts)
- Refaits (ids gardés) : cadeaux de fête (pile de 4 paquets, rubans croisés et nœuds), ourson cannelle (peluche en tricot côtelé, couture, museau, nœud), livres reliés (pile de 5 avec tranches de pages, plume dessus), champignon d'automne (chapeau bombé à pois, pied, mousse et socle de terre).
- Nouveaux (22) : branche de cerisier en vase, couronnes d'automne et de Noël sur pied, sapin de Noël décoré, boule à neige, couronne de l'Avent, citrouille souriante, épouvantail, peluches lapin/chat/chien/éléphant, guitare, violon, piano droit, accordéon, 4 tableaux sur chevalet (aube, champ fleuri, vague, bouquet), plateau à café, gâteau de mariage.
- Vérifié en jeu : tous posés dans la maison, 0 erreur. Planches : planches/Fetes-refaits-avant-apres.jpg, Fetes-nouveaux-objets.jpg, Fetes-en-jeu.jpg. Non testé : vrai PC (rendu logiciel ici).

## 22/12 — statues du musée jugées pièce par pièce (7.4)
- interior.ts (liste stat) : louve, nefertiti, dogu ne tournent plus le dos aux visiteurs (ry PI → face à la salle et à la caméra).
- blender/statues2.py : nefertiti() et guerrier() refaits ; game/public/statues.glb régénéré (bpy 5.3 via pip, mêmes autres statues, compression gltf-transform meshopt comme pack.sh).
- Astuce : `pip install bpy` marche dans le conteneur (pas besoin de Blender) ; lien /home/claude/blender → dépôt/blender pour les chemins des scripts.
- Squelettes (9) et autres statues : vérifiés en photo, gardés.

## 23/12 — 10.7 téléphone au doigt, partie interface (sur la base de la PR 98 : caméra au doigt, A, Outils, Vue)
- theme-clair.css, bloc « 10.7 TÉLÉPHONE : fenêtres entières au doigt » : téléphone couché (écran de moins de 460 px de haut), les fenêtres et le téléphone rapetissent pour tenir en entier (établi, coffre, projets, réglages, 9 applis visibles), la roue des outils est plus petite et la combinaison passe à droite de la roue. Téléphone debout : réglages en colonne avec les choix côte à côte, titres jamais sous la croix, roue plus petite. Au doigt, chaque bouton fait au moins 44 px et les touches de clavier ne sont plus affichées.
- ui.ts : bouton « Annuler » au doigt pendant une pose, un déplacement ou l'aménagement (remplace la touche Échap).
- Jauge de pêche remontée au-dessus des pouces, avec « Garde le doigt appuyé pour tirer ». La barre « Construction · Terminer » ne recouvre plus le bouton téléphone.
- Captures : /mnt/project-files/telephone/interface-debout-apres.jpg et interface-couche-apres.jpg.
## 22/12 — Noix de coco plus grosse au sol (relevé par les bots, examen 6)
- Cause 1 : quand un arbre porte moins de 3 fruits, game.dropFruits en fait tomber 3 quand même ; les fruits « en plus » gardaient la taille du sac × 1,3 au lieu de celle des fruits de l'arbre. Corrigé : ils prennent la même taille que les autres.
- Cause 2 (pas un vrai changement de taille) : en roulant, le fruit penche (jusqu'à 0,7 rad) ; la boîte droite qui l'entoure grossit alors de 15 à 30 % alors que son échelle ne bouge pas (mesuré : échelle 0,979 du début à la fin). Les bots mesurent cette boîte : mieux vaut mesurer le fruit remis droit.

## 22/12 (soir) — intégration des PR 91 à 97 (fil intégrateur)
- Fusionnées : 91 (mains nues), 88 (derniers textes des habitants), 92 (styles et 14 objets), 93 (aéroport vu de dehors, objets d'extérieur), 94 (jeu à deux : objets tombés partagés), 95 (chutes d'objets sans ralenti), 96 (statues du musée), 97 (taille des fruits tombés). La 80 a été fermée, car elle était déjà dans main.
- Conflit réglé dans deco.ts (PR 93) : on garde les meubles refaits (meubles3d) et les objets de jardin et de loisirs refaits (jardin3d, loisirs3d).
- Contrôles après chaque fusion : tsc, build, démarrage, 5 actions, 362/362 objets avec un modèle, aucune erreur JS. Les HTML sont copiés dans /mnt/project-files/jeu/.

## 22/12 — tunnel du musée (7.3)
- interior.ts tunnel20 : sol à caustiques animées (CanvasTexture en emissiveMap, décalée dans animate20), 4 colonnes de bulles opaques animées, récif du bassin côté caméra (side 1) à l'échelle 1 au lieu de 1,39.
## 22/12 — boutique : vrais vêtements (7.1)
- interior.ts : nouveau dressForm(kind) (Toy panda sans tête ni jambes, peau en lin, toy.addOutfit du vrai vêtement, couleurs FORM_COL) ; remplace mannequin20 pour les tenues à vendre et la vitrine (mannequin20 gardé, plus utilisé ici).
## 22/12 — comptoirs, escalier d'honneur et grands tapis des lieux publics (7.x)
- Nouveau game/src/world/publics3d.ts : comptoir(wdt, bois, plateau) (plinthe, pilastres, panneaux moulurés à filet doré, plateau à nez arrondi, sonnette, registre ouvert, encrier), grandTapis(w, d, palette, 'persan'|'kilim'|'chemin') et tapisRond(r, palette) (dessin tissé 768 px, bordures à frise, médaillon, trame de laine, dalle extrudée aux bords adoucis, franges instanciées), cheminMarche().
- interior.ts : reception() utilise comptoir() (mairie, musée, boutique x2, aéroport, camping, tente : même encombrement et même place du personnage). Panneau bleu-vert devant le comptoir de la mairie retiré (il cachait la façade). Tapis rond de la mairie (emblème feuille, plus de plan transparent), tapis rond du camping, tapis de la salle d'attente de l'aéroport, long tapis rouge du musée et palier de l'escalier = grands tapis tissés.
- Escalier du musée : nez de marche arrondi, contremarches claires à panneaux, tapis à motif qui descend sur chaque contremarche, tringle de laiton à embouts à chaque marche.
- shopdeco.ts : rug() garde son appel mais fabrique un grandTapis (losanges → persan, rayures → kilim ou chemin selon la forme) : boutique, mairie, camping. rugTex supprimé.
- Testé (TEST, captures) : mairie, musée, boutique, aéroport, camping ; aucune erreur JS.
## 22/12 — poissons qui se traversaient (tunnel et bassins du musée)
- Cause : dans le tunnel, les poissons d'un même côté nageaient dans la même ellipse étroite ; dans les bassins, chaque poisson choisit des buts au hasard dans tout le bac, sans regarder les autres.
- interior.ts tunnel20 : chaque poisson a son couloir (3 profondeurs × 4 hauteurs par côté).
- game.ts (animation swim2) : chaque poisson connaît les autres poissons de son bassin et s'en écarte (rayon tiré de sa taille) ; s'il nageait vers l'autre, il choisit un nouveau but.
- Mesuré sur le TEST : tunnel, 0,62 m minimum entre deux poissons ; bassins (28 poissons), plus aucun chevauchement profond pendant 15 s.
## 22/12 — mairie : note de l'île (7.2)
- game.ts : noteIle() (critères sur island.things, objs, lamps, habitants ; meilleure note dans save.note72), ajoutée au menu du panneau. interior.ts : 4 étiquettes sur le panneau mural (Projets, Défi du jour, Note de l'île, Fêtes). Pas de caractère étoile : le filtre anti-emoji l'efface, on écrit « 4 étoiles sur 5 ».
- Perche : à l'atterrissage elle est déjà ramenée en main (avant : elle disparaissait quelques images entre la fin du saut et le retour en main).
- Échelle (modèle PR 66) : vérifiée en jeu avec la caméra basse, pose contre la falaise puis montée ; rien à corriger. Non testé : la reprise avec X.
- Cueillette à la main (fleur, herbe, coquillage, objet spécial) : avant, la plante disparaissait d'un coup avant même que le perso se baisse. Maintenant une copie reste en place, la tige se tend quand la main arrive, un peu de terre saute, puis elle monte jusqu'aux mains en rapetissant (anim_outils, enveloppe de game.pickUp). Vérifié en jeu sur une fleur et une herbe ; pas de coquillage sur l'île TEST.
## 22/12 — Étape 8.1 : objets du sac revérifiés (objets3d.ts, poufs.ts)
- Planche de tous les objets du sac (pierres, minerais, bois, coquillages, graines, Poufs, friandises) : la plupart gardés.
- Refaits : pépite d'or (bloc brun-noir à pointes → pépite lisse or chaud), minerais d'or et de fer (paillettes en faux métal brun → or et argent francs), crevette (c'était un poisson rose → vraie crevette en C, queue en éventail, antennes, pattes), bouteille de lait (verre à épaule ronde, capsule, étiquette LAIT), trèfle à quatre feuilles (4 cœurs avec nervure, tige courbe), bourse de Poufs (vraie bourse froncée, cordon noué, écusson cousu, pièces renversées), pièces de Poufs (plus de métal gris foncé : couleurs franches vernies), 8 friandises des animaux (avant : 8 bocaux identiques, étiquette qui flottait à côté → bocal en verre, couvercle en bois et ficelle, étiquette collée autour, contenu propre à chacun : croquettes, bambou et miel, baies, mousse, bonbons poissons, biscuits en os, foin, herbes et fleurs).
- Cause du « gris/brun foncé » : un matériau métallique sans reflet d'environnement paraît sombre dans ce jeu.
- Planche : planches/Sac-refaits-avant-apres.jpg. Vérifié : tsc, tests/scen.mjs. Non vérifié : en main et posés en jeu (planche seulement).

## 22/12 — Étape 8.2 : récoltes et fleurs revérifiées (objets3d.ts)
- Planche de tous les fruits, légumes, champignons, plats simples et fleurs : fruits, légumes et champignons gardés (déjà refaits le 21/12).
- Gros défaut trouvé : les 60 fleurs cueillies (tulipes, roses, cosmos, pensées, anémones, lys, jacinthes, chrysanthèmes, et fleurs rose/jaune/blanche) avaient TOUTES la même marguerite plate dans le sac, en main et posées. Elles prennent maintenant le vrai modèle de leur espèce, celui des fleurs plantées sur l'île (fleurs3d.ts), dans leur couleur.
- Noix de coco : boule brune lisse → coque à fibres avec ses trois « yeux ». Œufs de dino : galets dans une assiette → nid de brindilles et trois gros œufs mouchetés.
- Planche : planches/Recoltes-fleurs-avant-apres.jpg. Vérifié : tsc, tests/scen.mjs. Non vérifié : en main en jeu.
## 22/12 — rideaux au choix (7.7)
- cosy.ts : CURTAIN_CHOICES, rideauMat (matière nommée « rideau »), recolorerRideaux ; cosyRoom accepte opts.curtain. interior.ts houseInterior : couleur prise dans style.curtain (maison de la joueuse seulement). game.ts : recoloration immédiate quand le style change. ui.ts : cartes « Rideaux · … » dans l'onglet Murs, sols, rideaux.
- ui.ts / style.css : onglet Murs, sols, rideaux en 3 × 2, cartes « mur » (vignette .wallprev en bandeau, flex 0 0 auto : avant, écrasée à 0 px).

## 22/12 (nuit) — intégration des PR 98 à 109 (fil intégrateur)
- Fusionnées une par une, HTML reconstruits et copiés dans /mnt/project-files/jeu/ : 98 (jeu de 42 à 26 Mo, toit de la place, début du téléphone au doigt), 99 (plats, papiers peints, tapis), 100 (meubles utilisables), 101 (jeu à deux : droits), 102 (objets de fête), 103 (tunnel du musée), 104 (mannequins de la boutique), 105 (Note de l'île), 106 (téléphone au doigt), 107 (objets du sac refaits), 109 (vraies fleurs cueillies), 108 (rideaux).
- Aucun conflit de code dans cette série. Contrôles après chaque fusion : tsc, build, démarrage, 5 actions, 389/389 objets avec un modèle, aucune erreur JS.

## 22/12 — Étape 6.12 : vêtements et chapeaux revérifiés (toy.ts, data.ts, interior.ts)
- Planche de chaque chapeau, lunettes et tenue sur 6 espèces (lapin, chat, grenouille, caneton, ours polaire, hérisson), de face, de 3/4 et de dos. Chapeau de paille, casquette, bonnet, nœud, lunettes, couronne et écharpe : bien posés, gardés.
- Capuche du sweat et du ciré : c'était une demi-boule creuse cachée dans la tête (de dos, on voyait un trou sombre). Maintenant une vraie capuche rabattue dans le dos, avec son ouverture.
- Kimono : on aurait dit un pull à bande blanche. Il a maintenant un col croisé qui descend jusqu'à l'obi, et un nœud d'obi dans le dos.
- Nouveau, d'après la planche 9 : chemise à col (pointes de col, patte boutonnée, poche), haut et jupe plissée, béret penché, bob surpiqué. Ils sont en vente avec les autres tenues et accessoires, et les mannequins de la boutique les portent.
- Planche : planches/Vetements-avant-apres.jpg. Vérifié : tsc, tests/scen.mjs. Non vérifié : achat en boutique, menu « Mon look ».
- Variantes de couleur (établi) : l'arrosoir (corps émaillé) et la perche (bambou) ne changeaient pas de couleur avec les nouveaux modèles ; ajoutés à la liste des couleurs de manche (toy.ts toolMesh). Les 8 outils vérifiés avec 4 variantes : /mnt/project-files/animations/gif/variantes-outils.jpg.
## 23/12 — matière vue de près dans les intérieurs + nuit
- Nouveau game/src/world/grain.ts : detailler(root). Tout le décor sans image d'un intérieur reçoit un détail projeté dans l'espace du monde (3 axes), donc jamais étiré : bois veiné (cernes, pores), marbre et pierre claire veinés, trame de tissu, métal brossé, enduit léger. Famille devinée d'après la couleur, la rugosité et le métal. Personnages, vitres, lumières et objets déjà texturés : pas touchés.
- interior.ts : woodify() (appelé par game.ts à chaque entrée, nom gardé) appelle detailler ; l'ancien veinage étiré (grainTex) est retiré.
- La nuit : les fenêtres de la mairie et de l'aéroport montrent la mer sous la lune et les étoiles (seaView) ; dans le jardin autour des pièces, ce qui luit (lanternes, lampadaires) n'est plus assombri et brille 2,5 fois plus.
- Testé sur le TEST (avec la correction de la visiteuse du mercredi en local, PR 122 de l'autre fil) : mairie, musée, boutique, aéroport, camping, maison, maison d'habitant ; aucune erreur JS.
- (même PR) grain.ts ne touche plus au jardin autour des pièces (les dallages beiges étaient pris pour du bois). Tente du camping (niveau de départ, tentInterior) : tapis tissé, sac de couchage, caisse-table avec théière et tasses, tabouret pliant, sac à dos, fanions sous la toile (avant : plancher nu, coffre, lanterne).

## 22/12 — Hache v3 d'après la planche planches-chatgpt/hache.png (toy.ts)
- Fer plus grand (x1,3 en hauteur) et nettement plus épais et bombé (avant : plat et fin vu de face), vert sauge plus uni, tranchant doré.
- Fleur crème deux fois plus grande, feuilles plus grandes.
- Manche plus gros et plus courbé. La poignée en cuir lisse devient un cuir vert enroulé en croisillons en relief, entre deux grosses bagues dorées à rivets. Les bagues de l'œil sont plus grosses.
- Mêmes origine, longueur (0,78 m), prise et rotation de repos (45°). Planche : planches/Hache-v3-avant-apres.jpg. Non vérifié : gestes de coupe en jeu.
## 22/12 — Chapeaux d'après la planche planches-chatgpt/chapeaux.png (toy.ts, data.ts)
- Béret et bob : une fleur crème à cœur doré, avec sa feuille, posée sur le côté (comme sur la planche).
- Nouveau : capeline (Capeline, 1 700) avec un très large bord souple ondulé, une calotte basse, un ruban de couleur, un grand nœud dans le dos et une fleur.
- Planche : planches/Chapeaux-planche.jpg. Le chapeau de paille, la casquette et le bonnet sont des modèles Blender : on peut y ajouter la fleur plus tard.
- Hache v3 (PR 117) : gestes revérifiés (élan levé derrière l'épaule, tranchant qui mène au coup avec userData.spin → π/2) ; rien à changer.
## 22/12 — Filet v3 d'après la planche planches-chatgpt/filet.png (toy.ts)
- Cerceau deux fois plus épais, en vert sauge, avec 22 rivets dorés sur les deux faces. L'ourlet vert clair est retiré.
- Vraie maille : des cordes crème épaisses en losanges, en relief sur la poche (le tulle reste en fond, plus léger).
- Douille plus large avec rivets, fleur crème bien plus grande à la jonction, grandes feuilles.
- Manche plus gros, cuir croisé en relief, grosses bagues dorées à rivets, bout en bois arrondi.
- Même origine, même longueur (1,1 m), même pointe (userData.tip). Planche : planches/Filet-v3-avant-apres.jpg.
## 23/12 — musée avec les nouvelles bestioles (après PR 111)
- Terrariums des insectes : sol peint (terre, gravillons, brindilles, mousse ; solTerrarium dans interior.ts) au lieu d'un aplat brun, cailloux, coussins de mousse, morceau d'écorce, feuilles mortes. game.ts (animation crawl) : deux insectes d'un même terrarium s'écartent au lieu de se chevaucher.
- Galerie des fossiles : le tricératops et l'ankylosaure se touchaient (0,4 m) : tricératops décalé de 0,3 m, ankylosaure de 0,25 m. Vérifié : plus aucune boîte de squelette qui en croise une autre.
- Bassins et tunnel : déjà revus (poissons qui s'écartent, couloirs dans le tunnel).
## 23/12 — boutique (7.1) : estrades et meubles
- publics3d.ts : estrade(pw, pd, bois, feutrine) : socle en bois à plinthe et panneaux moulurés, plateau en feutrine (image de fibres teintée, feutreMat), passepoil, surpiqûre (un seul maillage instancié), coins en laiton. comptoir() accepte une hauteur et peut se passer de sonnette et registre.
- interior.ts shopInterior : les 6 socles des nouveautés du jour (deux pavés rose, vert, jaune) deviennent des estrades aux couleurs adoucies ; le meuble des accessoires et celui de la plongée deviennent des meubles moulurés (comptoir sans objets, à leur hauteur).
- Testé sur le TEST de jour et de nuit, aucune erreur JS.
## 23/12 — maisons des habitants (7.8) : chacune son décor
- villagerdeco.ts : STYLE_HABITANT donne à chaque habitant un papier peint, un sol et des rideaux d'après son caractère (Mochi cuisine à carreaux, Balun nuit étoilée et moquette, Noisette bibliothèque en planches et chevrons, Gaston rayures marine et or sur damier, Paquerette feuilles et tomettes…). Avant : 4 palettes rayures/pois tournantes, même parquet partout.
- interior.ts houseInterior : utilise STYLE_HABITANT pour les habitants ; rideaux des habitants colorés (cosyRoom curtain).
- 23/12 6.1 Marche et course : détecteur de saccades relancé (2448 images, 0 vraie saccade : les 2 signalées sont des téléportations du script). Traces de pattes plus grandes (0,15 × 0,18 m) et plus marquées dans le sable, la neige et la terre (animPersos.ts PRINT_COL), lisibles à la caméra du jeu. GIF animations/gif/persos-23-12/marche-traces-sable.gif.
- 23/12 6.2 S'asseoir, s'allonger, dormir : nouveau banc d'essai animations/films_persos/s_sieges.mjs (pose chacun des 32 sièges et lits du catalogue dans la maison du joueur, s'assoit, mesure la rotation par image, photographie la pose). Tous fonctionnent, demi-tour étalé sur ~0,2 s. Défauts trouvés et corrigés :
  - Lit : les pieds étaient au milieu du lit, la tête et les oreilles traversaient la tête de lit. On recule maintenant vers le pied du lit (game.ts useSeat, lieOff).
  - Lit : la grosse tête repose sur le matelas et le corps flottait au-dessus. Ajout d'une couverture à carreaux qui borde le perso (animPersos.ts blanket, mesh « couverture »), qui se déplie en 0,45 s.
  - « Table en bois de fer » (sans banc) : on s'asseyait dans le vide. Retirée des sièges (reste une table pour mettre le couvert).
  - « Clôture en rondins » : comptée comme siège dans les maisons, et les habitants pouvaient s'y asseoir dehors (BENCH /rondin/). Retirée ; les bancs en rondins restent des bancs.
  GIF : animations/gif/persos-23-12/lit-couverture.gif.
- 23/12 6.3 Portes : les 12 bâtiments de l'île de test ont un battant « porte » qui pivote (s_portesliste.mjs). Refilmé sur la maison du joueur et le camping : la porte s'ouvre quand on marche vers elle, reste ouverte pendant l'entrée et la sortie, puis se referme. GIF persos-23-12/porte-maison.gif. Rien à changer.
- 23/12 6.4 Nage et plongée : refilmées à vitesse réelle (25 images/s, horloge pas à pas) : brasse avec tuba et palmes, plongée, bulles, remontée. Nouveau s_nage_vu.mjs : un faux pair injecté dans game.peers (même chemin que les messages réseau) montre ce que voit l'autre joueur : combinaison, nage, plongée et remontée s'affichent bien. Pas testé avec deux vrais navigateurs reliés (essai à deux très lent ici). GIF nage.gif, plongee.gif, nage-vue-par-amie.gif.
- 23/12 6.5 Corps : film de profil de près (s_corps.mjs, perso piloté comme un « autre joueur » pour une trajectoire exacte). La robe touchait le sol : aucune patte visible, ni debout ni en marchant. Ourlet remonté à 0,1 (au lieu de 0,065) et bordure crème remontée d'autant (toy.ts, géométries skirt3 / hem3) : les pattes se voient debout, en marchant et en courant. Salut : le bras montait derrière la grosse tête et ne se voyait pas de face ; il s'écarte maintenant sur le côté (animPersos.ts wavePose, armR.rz 0,95). GIF persos-23-12/corps-profil.gif.
- 23/12 6.6 Manger, montrer : filmé à la vraie caméra du jeu (de dos). Montrer une trouvaille : lisible (poisson au-dessus de la tête). Manger : on ne voyait que des miettes, la grosse tête cachait le plat. Le perso se tourne maintenant en douceur vers la caméra pour manger (animPersos.ts faceCamera, comme pour montrer une trouvaille), l'aliment est plus grand (0,2 m) et penché vers la caméra : une assiette plate se voit de face et rétrécit à chaque bouchée. Note : les fruits ne se mangent pas (ils se plantent) ; c'est un choix de jeu, pas une animation. GIF persos-23-12/manger-face-camera.gif, montrer-poisson.gif.
## 23/12 — mairie (7.2) : lambris à panneaux
- interior.ts mairieInterior : le lambris (une planche plate sur 3 murs) reçoit des panneaux à cadre en relief (13 au fond, 9 de chaque côté) et une plinthe moulurée. Testé sur le TEST, aucune erreur JS.
## 23/12 — musée (7.3, 7.4) : cloisons et socles
- interior.ts museumInterior : les 4 cloisons du hall (aplats bleu-vert de 5 m) reçoivent un soubassement à panneaux, de grands cadres moulurés crème, une cimaise et une plinthe, sur les deux faces.
- publics3d.ts panneauxSocle() : panneaux à cadre en relief sur les 4 faces d'un socle, plinthe, filet doré au choix. Utilisé pour les socles des bassins (bleu nuit) et des terrariums (bois).
- Testé sur le TEST, aucune erreur JS.
## 23/12 — aéroport (7.5) : bar
- interior.ts airportInterior : façade du bar à panneaux et filet doré (panneauxSocle, était un bloc bleu-vert uni) ; coussins des tabourets en tissu capitonné. Branche basée sur la PR 151 (qui apporte panneauxSocle).
## 23/12 — chalet du camping (7.6) : cheminée
- interior.ts (accueil du camping) : la cheminée était un coffre en bois avec une lueur, les flammes étaient cachées dedans. Ajout d'un entourage de pierres rondes, d'un âtre sombre, de deux bûches croisées, de braises et d'une pierre de foyer au sol. Flammes en cônes orange sans éclairage (avec l'éclairage doux elles sortaient roses), ramenées devant. Zone bloquée élargie jusqu'à la pierre de foyer (x -3.3).
- 23/12 contrôle de circulation des intérieurs avec toutes les PR 146 à 157 réunies : rien de traversable là où l'on marche (outil : /mnt/project-files/outils/circulation-interieurs.js). PR 151 et 156 mises à jour pour se fusionner sans conflit après la 146.


## 23/12 matin — Partie neuve, poser un bâtiment (fil Repérer les problèmes)
- Cause : quand on utilise un plan, l'aperçu se met devant le perso ; près du départ (tente, maison, arbres, eau, sable) il est souvent refusé et la joueuse ne savait pas où aller (les bots tournaient en rond avec la boutique).
- Correctif : game.ts freeSpotHint. Si l'endroit est refusé, l'indice ajoute « Place libre N m plus loin vers la gauche / la droite / en avançant / en reculant » (place la plus proche de l'aperçu, direction vue de la caméra). Simple texte : ni la caméra ni le perso ne bougent.
- Testé (partie neuve, jeu.html) : maison, mairie et boutique posées chacune en 2 ou 3 essais en suivant l'indice. Création, arrivée, Mme Brindille, tente et plans : aucune erreur.
## 23/12 — maisons des habitants (7.8) : chacune son décor
- villagerdeco.ts : STYLE_HABITANT donne à chaque habitant un papier peint, un sol et des rideaux d'après son caractère (Mochi cuisine à carreaux, Balun nuit étoilée et moquette, Noisette bibliothèque en planches et chevrons, Gaston rayures marine et or sur damier, Paquerette feuilles et tomettes…). Avant : 4 palettes rayures/pois tournantes, même parquet partout.
- interior.ts houseInterior : utilise STYLE_HABITANT pour les habitants ; rideaux des habitants colorés (cosyRoom curtain).

## 23/12 matin — Partie neuve, réponses de Mme Brindille hors de l'écran
- Cause : dans la mairie, Mme Brindille propose jusqu'à 9 réponses empilées en une colonne au-dessus du dialogue ; en 960×540 les deux premières (« Pour le musée », « Agrandir l'île ») sortaient par le haut de l'écran. Impossible de donner ses trouvailles à la souris.
- Correctif : ui.ts showChoices ajoute la classe « many » au-delà de 5 réponses ; theme-clair.css la met sur 2 colonnes (une seule sur téléphone, avec défilement). Les flèches haut/bas font défiler jusqu'à la réponse choisie.
- Testé : les 9 réponses visibles (haut à 190 px), premier don au musée accepté. Pas testé sur un vrai téléphone.
## 23/12 — meubles à thème (8.6) : famille bois et fer
- meubles3d.ts : nouveaux Étagère bois et fer (f_boisfer_etagere, garnie de livres, bocaux, plantes, panier, caisse) et Tabouret bois et fer (f_boisfer_tabouret). Commode, armoire, table et banc de rondins revus : gardés.
## 23/12 — meubles à thème (8.6) : famille château
- meubles3d.ts : nouveaux Table de banquet (f_chateau_table_banquet, 2 cases × 1 : gobelets, chandelier allumé, pain, pommes, chemin pourpre) et Panoplie bouclier et épées (f_chateau_panoplie, armes de l'île : soleil doré sur fond bleu). Trône, chandelier et bannière revus : gardés.
## 23/12 — meubles à thème (8.6) : famille espace
- meubles3d.ts : nouveaux Lampe planète (f_espace_lampe_planete, globe à bandes lumineux et anneau, s'allume avec le bouton d'action grâce au mot « lampe ») et Lunette astronomique sur trépied (f_espace_telescope). Lampe soucoupe et fusée revues : gardées.
## 23/12 — meubles à thème (8.6) : famille féerie
- meubles3d.ts : Fauteuil pêche refait (on voyait une coque fine au-dessus d'un tabouret à pattes vertes ; maintenant demi-pêche rembourrée, coque arrière épaisse garnie dedans, bourrelet, sillon, tige et feuille). Lampe étoile : socle en nuage, étoile plus bombée. Nouveaux : Table champignon (f_feerie_table_champignon) et Miroir de fée (f_feerie_miroir, cadre en liane dorée et fleurs).
## 23/12 — meubles 8.7 : revue des fêtes, livres, instruments, tableaux, peluches
- 24 objets revus sur planche : gardés sauf la citrouille d'Halloween. Son visage était fait de disques plats crème à moitié rentrés dans la citrouille et se lisait de travers. Il est maintenant creusé (bord sombre, lueur jaune non éclairée) et posé sur la courbe du quartier avant : yeux ovales, sourire continu, joues roses.
## 23/12 — meubles à thème (8.6) : famille nautique
- meubles3d.ts : nouveaux Coffre de marin (f_nautique_coffre : le couvercle s'ouvre avec le bouton d'action, dedans une carte roulée, des pièces et des coquillages ; meubles89.ts OUVRIR étendu à cet id seulement, pour ne pas toucher au coffre de rangement o_coffre) et Maquette de voilier (f_nautique_maquette, voiles gonflées visibles des deux côtés). Helpers sailGeo() et flipGeo(). Barre, ancre, horloge hublot, tonneau, tapis revus : gardés.
## 23/12 — meubles à thème (8.6) : famille rétro
- meubles3d.ts : nouveaux Lampadaire atomique (f_retro_lampadaire, trépied, trois globes allumés) et Téléphone rétro sur guéridon tulipe (f_retro_telephone). Tabouret, juke-box, table et banquette de diner revus sur planche : gardés.
## 23/12 — meubles à thème (8.6) : famille zen
- meubles3d.ts : nouveaux objets Table basse zen (f_zen_table, service à thé), Lanterne de pierre (f_zen_lanterne_pierre, dedans et dehors, foyer allumé), Jardin de sable (f_zen_jardin_sable, sillons ratissés autour de 3 pierres). Le coussin zen a maintenant une théière et deux tasses sur son plateau (c'était un bol seul). Helpers pierre() et teaSet().
- Les autres objets zen déjà refaits (lanterne en papier, paravent bambou, bonsaï, pont rouge, tapis sauge) sont gardés : revus sur planche, corrects.
- 23/12 PR 110 remise à jour avec main (nouveaux modèles d'outils et palettes de couleurs de main gardés). Arrosoir à sa vraie taille (échelle 1 au lieu de 0,72, trop petit vu de dessus) : la main reste à ~40 cm du sol en marchant, le dessous de l'arrosoir passe à 7 cm du sol au plus bas (mesuré). GIF persos-23-12/arrosoir-taille-reelle.gif.

## 23/12 10 h — Partie neuve, jours 1 à 3 (fil Repérer les problèmes)
- Cause 1 : Mme Brindille ne prenait qu'une trouvaille par conversation ; avec 4 trouvailles dans le sac il fallait lui reparler 4 fois. Correctif : questMusee prend toutes les trouvailles utiles d'un coup.
- Cause 2 : les 4 trouvailles données pour faire venir le Prof. Mottie n'étaient pas comptées au musée (« 0 trouvailles sur 107 » juste après). Correctif : syncQuestMuseum les expose, et l'objectif les compte.
- Testé : jour 1 complet (maison, mairie, boutique, 4 trouvailles, musée, 3 parcelles, camping) puis jours 2 et 3 (horloge avancée) : aucune erreur, objectif « 4 trouvailles sur 107 ».
- Correctif caméra anti-claquement : NON poussé (les bots mesurent qu'il ne règle pas la mairie). Patch gardé dans /mnt/project-files/camera/.
## 23/12 — maison de la joueuse (7.7) : milieu de pièce
- cosy.ts starterFurniture : le centre de la maison neuve restait vide. Ajout d'un grand tapis patchwork au centre avec un chat en peluche, d'un monstera et d'une radio entre les deux fenêtres du fond, d'un caoutchouc devant à gauche (rien devant la porte). Seulement pour une maison neuve ; tout se déplace et se range.
## 23/12 — musée, galerie des fossiles (7.4) : mur du fond
- interior.ts : le mur du fond de la galerie (aplat bleu-vert de 48 m) reçoit 14 travées entre les pilastres : soubassement à panneaux, grands cadres clairs, cimaise et plinthe. Squelettes vérifiés : aucune boîte qui en croise une autre (fait plus tôt dans la PR 125).

## 23/12 — intégration des PR 110 à 177 et livraisons contrôlées (fil intégrateur)
- Panne du 23/12 au matin : le personnage n'apparaissait pas (jeu et TEST). Cause : la visiteuse du mercredi au vendredi lisait la sauvegarde avant son chargement (PR 122) ; même souci le samedi (PR 131). Depuis, AUCUNE copie dans /mnt/project-files/jeu/ sans contrôle : script /home/user/work/verif.sh (hors dépôt) = ouvrir chaque HTML dans Chromium, créer un perso, choisir l'île, fermer le dialogue, vérifier que le perso est visible au centre et avance avec les touches, recommencer avec la sauvegarde rechargée, puis `node game/tests/demarrage.mjs --rapide` (aujourd'hui, demain, samedi ; plus de 8 min).
- Fusionnées (dans l'ordre) : 111, 112, 116, 113, 114, 115, 122, 117, 119, 120, 123, 126, 121, 124, 125, 131, 128, 129, 136, 130, 132, 133, 134, 135, 137, 138, 118, 139, 140, 141, 142, 143, 144, 145, 149, 146, 147, 151, 156, 157, 148, 150, 154, 155, 152, 153, 158, 176, 175, 159, 165, 166, 169, 172, 162, 168, puis série 2 (177, 174, 110).
- Fermées sans fusion : 160, 161, 163, 164, 167, 170, 171, 173 (réunies dans la 174).
- Conflits réglés à la main : vignettes (thumbs.ts, profils des bestioles + objets plats vus d'en haut, PR 112) ; grain.ts créé deux fois (PR 125 detailler / PR 129 grain) : le grain() de la 129 vit dans world/grainMeubles.ts ; ligne de taille des outils de toy.ts (union des outils) ; lanternes du camping ; deco.ts (meubles refaits + jardin/loisirs gardés).
- Livraisons contrôlées dans le dossier jeu : main 5468b9e (PR 122), fd513c0, d6ba527, 7960a2f, 4f438a3, 10acf90 (série 1), puis la série 2.
- Méthode d'intégration : une PR à la fois (git merge --no-ff), journal et TODO fusionnés en gardant les deux côtés, CSS ajoutés gardés des deux côtés, HTML jamais fusionnés à la main mais reconstruits ; après chaque fusion tsc, build, démarrage du TEST, 5 actions, tous les objets ont un modèle (389), aucune erreur JS ; une PR qui casse est mise de côté sans bloquer les autres.
- Incident série 2 : deux scripts de fusion ont tourné en même temps ; la fusion de la PR 177 (401722c) n'avait gardé que les HTML. Refaite proprement (menage.ts, donner() présents), rien de faux n'a été livré dans le dossier jeu.
