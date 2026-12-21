# Journal des modifications — Petite Île à Deux

Ce fichier dit ce qui a été changé, où, et où en est le projet, pour qu'une autre IA puisse reprendre.
À mettre à jour après chaque changement.

## Où est la version à jour (important) — CHANGÉ le 21/12 à 5 h
- **Le code source à jour est maintenant dans `game/`** (Vite + TypeScript + three.js). Les 2 HTML à la racine sont **construits depuis ce source** :
  `cd game && npm install && npm run build && node scripts_single.mjs` (écrit les 2 HTML à la racine ; `OUT=/autre/dossier` pour écrire ailleurs).
- Ne plus modifier les HTML à la main ni par scripts de remplacement : modifier `game/src/`, puis reconstruire.
- Le `.zip` (19/12) est gardé tel quel comme archive, il est dépassé.
- Les anciens scripts `conception/retours/*.py` (dont corrections34.py) ne servent plus que d'historique : leur contenu est dans le source.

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
