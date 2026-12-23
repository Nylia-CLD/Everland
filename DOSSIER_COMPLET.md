# Dossier complet — « Petite Île à Deux » (projet Everland)

Photo du projet au **23/12, vers 15 h 30 (heure de Paris)**. Ce fichier raconte tout depuis le début : ce qui a été ajouté, changé, enlevé ou refusé, comment on travaille, ce qui est en cours et ce qui reste.

**Comment il a été fait.** À partir des notes du projet, de l'historique du dépôt, des messages de la créatrice et des fils de travail. Le jeu n'a pas été rejoué pour l'écrire : quand un point est « vérifié », c'est le contrôle fait au moment du changement.

**Les fichiers qui vont avec**

| Fichier | À quoi il sert |
|---|---|
| `DOSSIER_COMPLET.md` (celui-ci) | La vue d'ensemble, à lire en premier |
| `HISTORIQUE_COMPLET.md` | La liste brute : toutes les propositions de modification (PR) et tous les enregistrements, un par un, avec l'heure |
| `JOURNAL_MODIFICATIONS.md` | Le détail technique de chaque changement : cause, fichiers, ce qui a été testé |
| `TODO.md` | Toutes les demandes de la créatrice, cochées ou non |
| `CONTEXTE_PROJET.md` | Ses goûts et l'état du jeu avant le 21/12 |
| `conception/FEUILLE_DE_ROUTE.md` et `conception/REGLES_COSY.md` | Le plan en 11 étapes et les règles de qualité |

## Sommaire
1. Reprendre le projet en 5 minutes
2. L'histoire, jour par jour
3. Tout ce qui a été ajouté ou changé, par sujet
4. Tout ce qui a été enlevé, remplacé ou refusé
5. Les méthodes et la façon de travailler
6. Ce qui est en cours en ce moment
7. Ce qui reste à faire
8. Ce qui n'a jamais pu être vérifié
9. Les pièges connus
10. Où se trouve chaque chose

---

## 1. Reprendre le projet en 5 minutes

- **Le jeu** : un jeu 3D cosy dans le navigateur, à deux, sur une île. Monnaie : les Poufs. TypeScript + three.js + Vite, modèles Blender ou écrits en code.
- **Jouer** : ouvrir `Petite Ile a Deux - jeu.html` (vraie partie) ou `Petite Ile a Deux - TEST.html` (île déjà finie, beaucoup de Poufs) dans Chrome ou Edge. Rien à installer.
- **Le code** est dans `game/`. Les 2 HTML sont fabriqués à partir de lui. **On ne modifie jamais les HTML à la main.**

```
cd game && npm install && npm run build && node scripts_single.mjs
```

- **Avant de livrer** : `node game/tests/demarrage.mjs --rapide` doit donner 8 sur 8.
- **Mode actuel : livraison.** Depuis le 23/12 à 11 h 14, la créatrice veut d'abord une version complète à tester. On fusionne, on contrôle, on livre, puis on corrige ce qu'elle signale. Pas de gros chantier : elle voyait 89 % de sa limite hebdomadaire à 15 h 17.
- **Dans quel ordre lire** : ce dossier, puis `TODO.md`, puis les parties 5 et 9 avant de toucher au code.

---

## 2. L'histoire, jour par jour (heure de Paris)

### Avant le 21/12 : les premières versions
Le jeu a été commencé avec Claude, puis continué avec ChatGPT quand la limite a été atteinte. Cette période n'est pas dans l'historique du dépôt. On la connaît par `CONTEXTE_PROJET.md` et `TODO.md`.
- **17/12** : ponts médiévaux, lampes de nuit, déco de jardin en vraie 3D, parterres, 12 sols à motifs, camping évolutif, s'asseoir et s'allonger, 6 îles au choix, musée agrandi, boutique à rayons, maisons à façades (briques, bois, pierre, crépi).
- **18/12** : intérieur et ponton de l'aéroport, 8 couleurs d'outils, falaises et criques corrigées, garde-robe (lunettes, motifs), rochers, campeurs, rénovation de la maison, catalogue dans le téléphone, statues, papiers peints et sols, parvis.
- **19/12** : premiers objets d'après les 12 planches de la créatrice, rocher monobloc (3e essai).
- **19 au 20/12** : squelettes, cerf, potager, fête foraine, distributeur, cuisine et recettes, verger, récif, tunnel des requins, chaumière, feu de veillée, barbecue, chalet, grand catalogue illustré, puis le musée découpé en zones.
- **Problème laissé par cette période** : les ajouts récents étaient seulement dans les HTML, pas dans le code.

### Nuit du 20 au 21/12 : la remise en ordre
- 4 h 05 à 4 h 15 : le jeu est mis sur GitHub et relu.
- 4 h 24 : premières demandes (collisions, chutes, objets flottants, notifications).
- 4 h 28 : création des bots testeurs. 4 h 45 : aperçu des plans et nouvelle pêche. 4 h 51 : animations des outils et revue du code.
- 5 h 24 : **le code complet est reconstruit** à partir des HTML. Rien n'est perdu, et tout se modifie enfin au bon endroit.
- 5 h 26 : elle s'absente une heure, « améliore considérablement le jeu ». Musée, mairie, aéroport, plongée, modèles ratés et jeu à deux avancent en même temps (PR 4 à 15).
- 6 h 34 : elle va dormir, le travail continue. PR 16 à 28 : interface « île vivante », modèles, construction, animations.

### Nuit du 21 au 22/12 : les grandes exigences
- 0 h 58 : elle envoie 5 captures de référence pour l'interface (« exactement ça et même mieux »).
- 1 h 03 à 1 h 14 : dialogue qui plante, caméra qui bloque, objets coupés dans la boutique, citrons minuscules.
- 1 h 19 : **méthode imposée** : un élément à la fois, en commençant par la pelle, niveau « AAA ».
- 1 h 22 à 1 h 34 : style plus cosy et vivant, analyse des jeux de référence, « ne t'arrête pas avant l'accès anticipé ». La feuille de route en 11 étapes est écrite.
- Ensuite : caméra basse, décor, sons, stabilité, habitants, 9 outils refaits (PR 29 à 81).

### 22/12, après-midi et soir
- 17 h 23 : « ça a l'air de bien avancer, continue comme ça ».
- Meubles, lieux publics, fêtes, sauvegarde, jeu allégé, téléphone au doigt (PR 82 à 115). Pause de 4 h à cause de la limite d'utilisation.

### 23/12
- 0 h 28 : « améliore continuellement », et tenir à jour le fichier de tout ce qui est fait.
- 1 h 27 : **elle ne peut pas jouer, son personnage n'apparaît pas**. Cause : une visiteuse présente du mercredi au vendredi était lue avant le chargement de la partie. Corrigé vers 5 h (PR 122 et 131), avec un nouveau test avant chaque livraison.
- 5 h à 11 h 20 : matières plus riches partout, outils et vêtements d'après les planches ChatGPT (PR 116 à 158).
- 11 h 14 : « rends le jeu jouable avant ta limite » : passage en mode livraison.
- 15 h 18 : série 1 livrée (PR 152 à 154, 158, 159, 162, 165, 166, 168, 169, 172, 175, 176).

---

## 3. Tout ce qui a été ajouté ou changé, par sujet

Le numéro de PR permet de retrouver le détail dans `HISTORIQUE_COMPLET.md` et dans le journal.

### 3.1 Stabilité et bugs corrigés
- **Collisions** : carte précise au 10 cm calculée sur les vrais modèles. Murs, murets, étals, clôtures ne se traversent plus. Murs invisibles retirés (musée, camping, mairie). PR 5, 11, 47.
- **Chutes** : les fruits tombent de leur vraie place, rebondissent et roulent. Tous les objets touchent exactement le sol. PR 58, 73, 95.
- **Tailles** : un objet garde la même taille dans l'arbre, au sol et en main. Citrons minuscules corrigés, fruits à 31 cm. PR 34, 50, 79, 97.
- **Démarrage** : jeu vide du mercredi au samedi réparé ; une surprise du jour en panne ne bloque plus le jeu. PR 122, 131.
- **Dialogues** : jeu qui restait bloqué après une conversation. PR 30, 33, 37. Un autre vrai plantage (campeurs, visiteuses, personnel) est corrigé dans la PR 177 (voir partie 6).
- **Entrées de bâtiments** : la pièce se prépare sous l'écran noir, plus d'image figée de 2 secondes au musée. PR 47, 142.
- **Sac plein** : les plans, insectes et poissons ne se perdent plus. PR 5, 11.
- **Touche Action** : ne plante plus quand il n'y a rien devant. Touches relâchées en quittant la fenêtre, limites du jour remises à zéro à minuit. PR 5.
- **Sauvegarde** : exporter, importer, copies de secours automatiques, sauvegarde abîmée récupérée. PR 82, 149.
- **Tenir 2 heures** : objets au sol gardés après un voyage, cadeaux qui attendent si le sac est plein, mémoire libérée, nouveau jour sans recharger la page. PR 177 (voir partie 6).
- **Poids** : chaque fichier passe de 42 à environ 24 Mo. PR 82, 98, 162, 168.
- **Image adaptée** : la qualité se règle seule selon l'ordinateur. PR 82.

### 3.2 Construction, grille et aménagement
- Aperçu bleu transparent, puis aperçu réaliste avant de confirmer (rampes, ponts, bâtiments). PR 1, 19.
- Rotation avec R (rampes et ponts par crans de 15°), nouvelle échelle, une seule échelle à la fois. PR 4.
- Cases carrées de 1 m : un arbre, un rocher ou un buisson occupe une case. Touche H pour voir le quadrillage. Maisons de 10×10, puis 15×15. PR 5.
- Aménagement : aperçu calé sur les cases, refus en rouge avec la raison, « non » de la tête, sons, meubles d'intérieur avec aperçu. PR 24, 42.
- Ranger un pont avec X, échelles gardées, bouton Tourner. PR 19.
- Indice « Place libre N m plus loin » quand l'endroit est refusé. PR 154.

### 3.3 Pêche, récolte et outils
- **Pêche à jauge** : rester dans la zone verte, poisson qui saute hors de l'eau, plus de temps pour réagir. PR 2, 7, 22.
- **Les 9 outils refaits un par un**, puis repris d'après les planches ChatGPT : pelle (48), hache (54, 117), filet (56, 120), canne (62, 123), arrosoir (63, 130), lance-pierre (64, 132), échelle (66, 133), perche (66, 134), mains nues (91).
- **Une réponse par matière** : terre, sable, neige, chemin, mur, arbre, caillou, eau, avec geste, éclats et son. PR 39, 59, 91.
- 8 couleurs d'outils (126), bois veiné, cuir et or brossé (128).
- Gestes à deux mains, arrêt au choc, caméra qui tremble un peu, ramassage animé. PR 3, 13, 20, 31.

### 3.4 Personnages
- Marche, regard, saluts, nage, plongée, combinaison avec palmes et tuba, s'asseoir, s'allonger, dormir. PR 12, 23.
- Pas selon le sol, traces, portes qui s'ouvrent, manger, coudes, émotions. PR 49.
- Vêtements et chapeaux refaits, posés correctement sur chaque tête : chemise, ciré, kimono, robes, jupes, lunettes, capeline. PR 113, 119, 138 à 141, 166.
- Trame de tissu et pelage « peluche veloutée ». PR 136, 143, 169.

### 3.5 Habitants
- 26 personnages refaits d'après sa planche 12. PR 51.
- Ils contournent les obstacles et ont une journée : jardiner, pêcher, lire, se parler, dormir. PR 51.
- Phrases propres à chacun, amitié, petites demandes, cadeaux, lettres, anniversaires. PR 65.
- Ils se retrouvent plus souvent devant les bâtiments publics. PR 135.

### 3.6 Caméra
- Vue basse derrière le personnage, avec l'horizon. L'ancienne vue haute reste sur V. PR 38.
- Les arbres ne déplacent plus la caméra ; l'aide s'arrête dès que la joueuse tourne la vue. PR 26, 32, 53, 78.
- Silhouette seulement quand un bâtiment cache vraiment le personnage. Plus de meubles coupés à l'intérieur. PR 32, 53.
- Caméra au doigt sur téléphone. PR 98.

### 3.7 Décor de l'île
- Ciel, lumière, falaises, eau, neige, herbe peinte dans le sol, rochers et souches refaits. PR 35, 41.
- Vent commun à toute l'île, pluie, neige qui tombe, arc-en-ciel, lune, fumée, mouettes, petits oiseaux. PR 41, 67, 135.
- Crépuscule rose et or, vraie lumière autour des lampes la nuit. PR 83, 135, 144.
- Camping, escaliers, clôtures, chemins, embouchures, cascades, maisons, parvis pavés. PR 60, 76, 144.
- Matières pour les sols, murs et toits (135), vagues, courant des rivières, îles de voyage différentes et hiver retravaillé (159).

### 3.8 Bâtiments et intérieurs
- **Tous** : un vrai jardin remplace le vide autour des pièces (45), matières visibles de près (125), comptoirs et grands tapis (114).
- **Musée** : étage visible, dons affichés tout de suite, étiquettes, tunnel animé, statues tournées vers les visiteurs, Néfertiti et le Guerrier refaits, cloisons et socles. PR 6, 61, 87, 96, 103, 151, 153.
- **Mairie** : plans perdus ou redonnés, sortie bloquée, défi du jour, Note de l'île, lambris. PR 11, 61, 87, 105, 147.
- **Boutique** : meublée, mannequins avec les vrais vêtements, estrades. PR 57, 104, 146.
- **Aéroport** : porte, collisions, pilote, tabourets, vraie horloge, écran de vol, bar. PR 14, 61, 87, 93, 156.
- **Camping** : réception, tentes, cheminée en pierres. PR 25, 60, 61, 157.
- **Maison de la joueuse** : fenêtres, rideaux au choix, meublée dès l'arrivée. PR 27, 68, 108, 152.
- **Maisons des habitants** : chacune selon le caractère de son habitant. PR 68, 137.

### 3.9 Objets, meubles et collections
- Récoltes, objets du sac, coffre, haie, clôture, poubelle, tabouret et autres décos. PR 9, 10, 16, 17, 18, 107, 109, 148, 150.
- Salon, chambre, cuisine, luminaires, tableaux, plantes. PR 84, 86, 89, 90, 129.
- Styles et 14 nouveaux objets (92), saisons, fêtes, peluches et instruments (102), jardin et loisirs (93), plats, papiers peints, sols et tapis (99).
- Meubles qui servent vraiment : allumer, ouvrir, jouer, s'asseoir. PR 100.
- Poissons, insectes, faune marine et fossiles : un modèle par espèce. PR 18, 25, 28, 111.

### 3.10 Interface
- Notification de ramassage en bas à droite, sans fond, « x1 » puis « x2 ».
- Première refonte « île vivante » (21, 29), puis version claire d'après ses captures (33, 40, 52, 75) : sac en bulle, téléphone à 9 applis, établi à onglets, objectifs à tampons.
- Écran de chargement avec un vrai pourcentage et des astuces toujours visibles. PR 8, 21, 112.
- Icônes façon dessin (88), textes réécrits plus doux (116, 122, 165), aucun emoji.
- Téléphone au doigt et petits écrans. PR 98, 106, 124, 145, 155, 158.

### 3.11 Sons
- Tout est calculé par le code, sans fichier audio : pas, ambiance, 8 airs, voix des habitants, boutons. PR 46.
- Objets qui font un son (55) et 13 sons pour les actions muettes (172).

### 3.12 Vie quotidienne, économie et fêtes
- Objectif du moment toujours visible (44) ; fabriquer avec les coffres et en plusieurs exemplaires (43, déjà comprise dans la version principale).
- Raretés selon l'heure (69), plats utiles (70), prix et article du jour (72), marchands et visiteuse (74), îles de voyage utiles (77), une fête par saison et un événement chaque samedi (80).
- Mme Brindille prend toutes les trouvailles d'un coup. PR 176.

### 3.13 Jouer à deux
- Sur deux ordinateurs avec un code de 5 lettres, sans serveur à payer. PR 15. Mode d'emploi : `JOUER_A_DEUX.md`.
- Coffres, meubles, objets tombés, horloge et lampes partagés ; droits des visiteurs ; reconnexion après une coupure. PR 94, 101, 115, 118.
- Un objet ramassé en même temps n'est donné qu'à une seule joueuse. PR 175.

---

## 4. Tout ce qui a été enlevé, remplacé ou refusé

### 4.1 Enlevé du jeu
| Quoi | Pourquoi |
|---|---|
| Grosses alertes en haut pour chaque ramassage | Elles « faisaient IA » ; remplacées par la petite notification |
| Tous les emojis de l'interface | Demande de la créatrice |
| Transparence des maisons et des arbres devant le personnage | Refusée par la créatrice le 17/12 |
| Animaux qui se promènent (vaches, lions…) | Désactivés, à revoir « beaucoup plus tard » |
| Objets plats « autocollants » dans le monde | Elle veut de la vraie 3D partout |
| Lanternes pendues au plafond du camping | Règle : rien au plafond ; remplacées par des appliques murales |
| Panneau devant le comptoir de la mairie | Il cachait la façade du comptoir |
| Écume en boules blanches et tirets gris des cascades | Remplacés par de la brume et de la mousse |
| Traits blancs du ponton de l'aéroport, coins noirs des panneaux, liseré vert des falaises | Défauts visuels |
| Murs invisibles (vitrines du musée, réception du camping, mairie) | Ils bloquaient le passage |
| Croix marron des trous à fossiles | Remplacée par de la terre retournée |
| Saut identique partout à mains nues | Remplacé par un geste selon la matière |

### 4.2 Essais retirés après mesure
- **Caméra « jamais sous la mer »** : elle passait sous le ponton de l'aéroport (retirée, PR 121).
- **Aide anti-toit pendant la rotation** : sauts de 3 m, moins bien qu'avant (retirée, PR 121).
- **Correctif « anti-claquement »** : un peu mieux à l'aéroport, pas mieux à la mairie. Jamais ajouté, gardé dans `/mnt/project-files/camera/anti-claquement-23-12.patch`.
- **Façades recolorées** (17/12) : jugées pas belles, remplacées par de vraies façades 3D.

### 4.3 Refusé par la créatrice
- Interface « parchemin », « noyer et laiton », « lin clair » : « même chose, juste les couleurs qui changent ».
- Écran de chargement en carte avec un bateau.
- Premières icônes (orange, bois, pierre) : moches. Les icônes « peintes » : mieux, mais trop réalistes.
- Premières animations d'outils : « moche et pas adapté à l'outil ». Elle veut des GIF, pas 4 images fixes.
- Premiers modèles d'outils en main, et la caméra qui bougeait à cause des arbres.

### 4.4 Code et fichiers sortis
- Dans `game/archives/`, récupérables : `genac.ts` (essai de génération d'île), `mapdraw.ts` (ancienne carte), `sprites.gen.ts` et `spriteobj.ts` (0,8 Mo d'images jamais affichées).
- Supprimés car jamais utilisés : une vingtaine de fonctions (liste exacte en tête du journal, section 10.8), dont d'anciens squelettes, une ancienne mairie et un ancien aéroport. Rien de visible ne change.
- Supprimés aussi : `animations/injecter.py`, deux petits tests du musée, 285 Ko de points de rochers écrits à la main, l'ancien générateur de musique au hasard.
- Dépassé mais gardé : le `.zip` du 19/12 et les scripts `conception/retours/`. **Ne pas les relancer.**

### 4.5 Propositions fermées sans fusion directe
- Déjà comprises ailleurs : PR 1, 2, 3, 29, 32, 43, 80.
- En double : PR 71 (faite par la 73), PR 127 (faite par la 122).
- Regroupées dans la PR 174 : PR 160, 161, 163, 164, 167, 170, 171, 173.

---

## 5. Les méthodes et la façon de travailler

### 5.1 Ce que la créatrice demande
- Travailler en autonomie complète : modifier, enregistrer et pousser sans demander. Une question seulement si la réponse n'est pas logique.
- Répondre en français simple. Traiter un bug à la fois, et expliquer la cause avant la correction.
- **Un élément à la fois, fini avant le suivant.**
- Noter chaque demande dans `TODO.md`, ne rien oublier, dire ce qui n'a pas été testé.
- Montrer des GIF fluides et des images avant/après.
- Référence : surtout Animal Crossing New Horizons, puis Minecraft, un peu Palia et Dinkum. On s'inspire des principes, on ne copie jamais un dessin, un nom ou un personnage.

### 5.2 La chaîne de fabrication d'un objet
1. **Planche** : une image de référence, celles de la créatrice ou une planche ChatGPT.
2. **Modèle 3D** : un script Blender, ou du code TypeScript (`objets3d.ts`, `meubles3d.ts`…).
3. **Prise en main ou pose** : jugée de profil, de face et de dos.
4. **Animation** : élan, choc, effet de matière, son, retour en douceur, pour chaque surface.
5. **Contrôle dans le jeu**, de jour et de nuit, pas seulement sur une planche.
6. **Image ou GIF** rangé pour la créatrice, puis notes à jour.

Les planches ChatGPT sont faites dans son Chrome, avec son compte, une image à la fois. Elles servent de référence interne et ne se publient pas. Style validé le 23/12 : formes épaisses et rondes, vert sauge, bois chaud, or, fleur crème, liane.

### 5.3 Plusieurs fils en parallèle
Un **coordinateur** reçoit les messages et les répartit. Chaque **fil** a son sujet et sa branche. Un seul fil, l'**intégrateur**, réunit tout dans la version principale (`main`).

| Fil | Son sujet |
|---|---|
| Corriger collisions, chutes et notifications | Intégrateur et livraisons |
| Rendre le jeu stable sans plantage | Gels, dialogues, mémoire, parties de 2 h |
| Repérer les problèmes dans le code | Revue, caméra, sauvegarde, partie neuve |
| Créer des bots testeurs automatiques | Bots et notes visuelles |
| Refaire les modèles 3D ratés | Outils, objets, meubles, vêtements |
| Animer les outils et les récoltes | Gestes, récoltes, puis personnages |
| Animer les personnages et la plongée | Marche, nage, plongée (terminé) |
| Rendre les habitants vivants | Modèles, journées, paroles, amitié |
| Embellir le décor de l'île | Extérieur, météo, saisons, créatures |
| Remplir le vide autour des intérieurs | Musée, mairie, boutique, maisons |
| Moderniser l'interface du jeu | Tous les écrans, textes, derniers sons |
| Donner vie au son de l'île | Pas, ambiance, musiques, voix |
| Rendre le jeu jouable à deux | Réseau, sauvegarde, poids, téléphone |
| Finir l'étape 9 de la feuille de route | Construction, économie, fêtes (terminé) |
| Créer les planches d'objets avec ChatGPT | Planches de référence |
| Analyser les jeux cosy de référence | Règles et feuille de route (terminé) |
| Fils courts terminés | Point sur le jeu, pêche, mairie, aéroport |

### 5.4 Comment une modification arrive dans le jeu
1. Le fil travaille sur sa branche et ouvre une PR.
2. L'intégrateur fusionne **une PR à la fois**. En cas de conflit de code, on garde les deux côtés à la main.
3. Les 2 HTML sont **toujours reconstruits**, jamais choisis d'un côté.
4. Contrôles : vérification du code (`tsc`), construction, démarrage, actions, chaque objet a un modèle, aucune erreur.
5. Test de démarrage : 7 jours de la semaine, saisons, fêtes, minuit (version rapide : 8 essais).
6. Copie dans `/mnt/project-files/jeu/`, puis mise à jour du journal.

### 5.5 Les tests
- **Bots** : 13 profils (débutant, bûcheron, pêcheur, économie, absurde…) et un « examen joueur » avec vrai clavier, vraie souris et photos. Note visuelle : 13/20 le 21/12, environ 14 le 22/12, 15,5 le 23/12. But : 17.
- **Stabilité** : `/mnt/project-files/tests-stabilite/` (collisions, objets flottants, tailles, pentes, gels, partie de 2 h accélérée).
- **À deux** : `bots/duo/` (deux navigateurs sur la même machine). **Au doigt** : `bots/tactile/audit.mjs` (45 écrans).
- **Animations** : détecteur de saccades et GIF filmés image par image.
- **Son** : un journal dit quels sons ont été joués. Personne ici ne peut les écouter.

### 5.6 Quand la limite d'utilisation approche
Petites étapes, enregistrées et poussées souvent. Pas de gros chantier. Notes à jour avant de s'arrêter. Le pourcentage n'est pas visible d'ici : c'est la créatrice qui le donne.

---

## 6. Ce qui est en cours en ce moment

### 6.1 La série 2 : trois ajouts, dans cet ordre
1. **PR 177, tenir 2 heures**, fusion à refaire : le premier essai (`401722c`, 15 h 23) n'a apporté que les 2 HTML, pas le code de `game/src`. L'intégrateur est prévenu. Pour vérifier : le fichier `game/src/world/menage.ts` doit exister dans `main`. Contenu : île TEST prête dès l'arrivée, plantage de dialogue réparé (campeurs, visiteuses, personnel), personnage bloqué sous le ponton de l'aéroport, objets au sol gardés, cadeaux qui attendent si le sac est plein, mémoire libérée.
2. **PR 174, meubles à thème**, en attente de fusion : 15 nouveaux meubles (zen, féerie, rétro, bois et fer, nautique, espace, château) et la citrouille.
3. **PR 110, gestes**, en attente de fusion : lance-pierre visible quand on vise, arrosoir à sa vraie taille, perche, cueillette, manger face à la caméra, couverture dans les lits.

Après ces fusions : contrôle, copie dans le dossier du jeu, `GUIDE_DE_TEST.md` complété.

GitHub affiche encore les PR 159, 168 et 175 comme ouvertes : leur contenu est déjà dans la version principale.

### 6.2 Commencé, puis mis en pause
| Travail | Où il est | Ce qu'il manque |
|---|---|---|
| Printemps, été, automne au niveau de l'hiver | `/mnt/project-files/decor/saisons/trois-saisons.patch` | Marcher en jeu et mesurer la fluidité |
| Écailles, carapaces et os | branche `claude/matieres-faune`, sans PR | Vérification en image |
| Claquement de caméra près de la mairie | rapports des bots du 23/12 | Trouver ce qui change la distance d'un coup |
| Planches `pelle-couleurs`, `lunettes-grenouille`, `sacs` | `/mnt/project-files/planches-chatgpt/` | Modèles 3D |
| Les bots eux-mêmes et leurs rapports | branche `claude/project-thread-o6copi` | **Pas dans la version principale** (seuls `duo` et `tactile` y sont) |

---

## 7. Ce qui reste à faire

La liste complète est dans `TODO.md`. Certaines vieilles cases y sont restées vides alors que le travail a été fait depuis : vérifier dans le jeu avant de recommencer. Les états de la feuille de route sont aussi en retard sur le journal.

### Priorité 1 : après son test
- Corriger ce qu'elle signale, un bug à la fois, surtout les images figées et les dialogues.
- Partie neuve : argent bloqué à 1 000 Poufs alors que les projets coûtent 3 000 à 5 000, rien de nouveau les jours 2 et 3, objectifs intermédiaires après le camping.
- Poser un bâtiment près du départ demande encore 3 à 8 essais.
- Claquement de la caméra près de la mairie.

### Priorité 2 : finitions
- Trois saisons à terminer, matières de la faune, petits insectes montrés trop petits.
- Couleur « Bonbon » des outils, échelle posée contre une falaise à refaire dans le nouveau style, fleurs sur les manches du kimono, bonnet de la grenouille.
- Habitants au même endroit sur les deux écrans à deux (gros chantier, pas commencé).
- Parapluies sous la pluie, stands et mini-jeux des fêtes.
- Justesse des squelettes, statues et fiches du musée.

### Choix qui reviennent à la créatrice
- **Durée d'une journée** : 6 heures réelles dans le code, 60 minutes dans la description du projet.
- **Petite carte** : en bas à droite, ou ronde en bas à gauche comme avant.
- **Volumes** : musique, ambiance et bruitages, à juger à l'oreille.
- **Feuillages devant le personnage** : laissés tels quels, car la caméra ne doit pas bouger à cause des arbres.

### Plus tard, pas avant l'« accès anticipé »
Hôtel de dix chambres, animaux qui se promènent, économie plus poussée, et sa proposition « île vivante » (métiers, chantiers, îles secondaires), gardée dans `/mnt/project-files/conception/proposition_ile_vivante_multijoueur.md`.

---

## 8. Ce qui n'a jamais pu être vérifié

- La fluidité sur un vrai ordinateur avec carte graphique : les tests tournent sans, à environ 1 image par seconde.
- Une vraie partie à deux sur deux ordinateurs reliés par internet.
- Le jeu sur un vrai téléphone (seulement simulé), et dans Firefox ou Safari.
- Les sons à l'oreille.
- La cause exacte du plantage de dialogue vu le 22/12 : jamais reproduit à l'identique. Deux causes possibles ont été corrigées (PR 37 et 177), à confirmer en jouant.

---

## 9. Les pièges connus

- **HTML** : toujours reconstruits depuis `game/`. Ne jamais relancer les vieux scripts Python de `conception/`.
- **Marqueurs de conflit** : vérifier que `grep -rn "^<<<<<<<" game/src` ne trouve rien avant d'enregistrer. C'est arrivé le 22/12 avec la PR 44.
- **Dates** : un événement du jour peut casser le démarrage un jour précis. Un test vert le lundi ne prouve rien pour le mercredi.
- **Donner un objet** : une fois la PR 177 dans `main`, `game.donner()` pour un cadeau ou un plan ; `give()` seulement si le refus est géré.
- **Listes enregistrées par numéro** (papiers peints, sols, couleurs d'outils) : ajouter à la fin, ne jamais changer l'ordre.
- **Lumières** : pas de lampe réelle dans un meuble ni dehors ; chaque lampe ajoutée peut figer l'image.
- **Métal** : trop métallique, il devient noir ; rester sous 0,25 avec un vernis.
- **Arbres** : validés, ne pas changer leur forme. Ne pas toucher non plus aux lampadaires, bancs, buissons, ponts de pierre et à l'extérieur du musée sans demande.
- **Identifiants** : une bestiole ne doit jamais porter le nom d'un objet (bug du papillon Citron).
- **Tests lents** : 2 ou 3 à la fois au maximum, sinon ils donnent de fausses erreurs. Ne jamais lancer deux essais à deux joueurs en même temps.
- **Après une fusion** : contrôler que le code de `game/src` est bien arrivé, pas seulement les HTML (oublié le 23/12 avec la PR 177). Un enregistrement poussé trop tard est perdu ; toujours vérifier `main`.

---

## 10. Où se trouve chaque chose

### Dans le dépôt
| Dossier | Contenu |
|---|---|
| `game/src/game/` | Règles du jeu : `game.ts` (boucle principale), `vieHabitants.ts`, `chemins.ts`, `amitie.ts`, `utiles.ts`, `pickups.js` |
| `game/src/world/` | Île, bâtiments, objets : `island.ts`, `interior.ts`, `terrain.ts`, `deco.ts`, `objets3d.ts`, `meubles3d.ts`, `meteo.ts`, `lueurs.ts` |
| `game/src/actors/` | Personnages : `toy.ts`, `animPersos.ts`, `habitants3d.ts` |
| `game/src/ui/` | Écrans : `ui.ts`, `theme-clair.css`, `loading.ts`, `thumbs.ts` |
| `game/src/core/` | Données, réseau, sauvegarde, paroles : `data.ts`, `net.ts`, `partie.ts`, `paroles.ts`, `amis.ts` |
| `game/src/son/` | Tous les sons et musiques |
| `game/public/` | Modèles Blender prêts pour le jeu |
| `animations/` | Gestes des outils (`anim_outils.js`) et outils pour filmer |
| `blender/` | Scripts des modèles |
| `conception/` | Planches, règles, feuille de route, archives |
| `planches/` | Images avant/après |

### Dans les fichiers du projet (`/mnt/project-files/`)
`jeu/` (fichiers à télécharger, guide de test), `animations/gif/`, `decor/`, `habitants/`, `interface/`, `captures/`, `planches-chatgpt/`, `sons/` (extraits et liste d'écoute), `conception/`, `tests-stabilite/`, `tests-dialogues/`, `outils/`, `revue/`.
