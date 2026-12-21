# Critique visuelle — version du 21/12 (main après les PR 4 à 14)

Faite en regardant les 37 photos de la tournée (`PHOTOS.md`), avec l'œil d'un·e joueur·se exigeant·e
d'un jeu de vie insulaire cosy (et un peu de Minecraft / jeux de gestion). Classée du plus visible au plus fin.
Note globale actuelle : **13/20** — de très beaux morceaux (intérieurs de la mairie, du musée, de l'aéroport, création du personnage),
mais la première impression sur l'île est gâchée par la caméra et des toits qui cachent tout.

## 🔴 À corriger en premier (ça se voit tout de suite)

1. **On ne voit pas son personnage en arrivant sur l'île TEST** (`10-place-jour`, `53`, `55`, `61`).
   Un toit de maison énorme occupe la moitié de l'écran ; le personnage n'apparaît qu'en silhouette blanche à travers le toit.
   Un joueur se dirait « bug d'affichage ». → Déplacer le point d'arrivée devant la place, ou faire pivoter/rapprocher la caméra
   quand un bâtiment est entre elle et le joueur (sans transparence, comme demandé). Les bots ont mesuré le même problème :
   « joueur caché derrière la mairie » 67 fois en 69 minutes.
2. **Les notifications de ramassage passent sous/sur le menu F** (`54-notifications-ramassage`).
   Le texte blanc « x2 Bois, x1 Pomme, x1 Pierre » s'écrit par-dessus les boutons du menu en bas à droite : illisible.
   → Quand le menu est ouvert, remonter les notifications au-dessus de lui (ou les décaler à gauche du menu). Ajouter une
   ombre douce au texte (sans fond) pour qu'il reste lisible sur le sable, la neige et l'interface claire.
3. **Caméra troisième personne (V) dans les murs** (`41-camera-3e-personne`) : on ne voit qu'un mur et la silhouette.
   → Rapprocher la caméra quand un mur est derrière le personnage. (À confirmer en jeu : l'outil photo avait réglé la caméra très près juste avant.)
4. **L'heure n'est pas la même partout** (`51-telephone`) : le téléphone affiche 07:54, l'horloge du jeu 11:39.
   Un joueur le remarque immédiatement. → Une seule heure (celle du jeu) partout.

## 🟠 Très visible, à améliorer

5. **La maison du joueur est une boîte vide** (`25-house-dedans-*`) : grand parquet, murs unis, deux minuscules carrés bleus en
   guise de fenêtres, pas de cadre de porte, pas de plinthes, pas de lumière. Même vide, la première maison doit donner envie :
   fenêtres avec rideaux, une lampe, un tapis, un lit de départ, une petite cuisine, des poutres.
6. **Tentes du camping en forme de pyramides plates** (`24-camping-dedans-*`) : deux triangles jaune et bleu posés au sol,
   on dirait des objets provisoires. → Vraies petites tentes en toile (piquets, cordes, ouverture), ou maquettes sur une table.
7. **Neige d'hiver en taches blanches** (`05-ile-neuve`, `22-musee-facade`, `23-boutique-facade`) : des plaques blanches plates
   sur l'herbe et le sable, sans neige sur les arbres, les toits ni les clôtures. Effet « autocollant ». → Neige plus douce
   (dégradé, bords irréguliers), un peu sur les toits et les feuillages, ou pas de neige du tout.
8. **Trous à fossiles = croix marron** (`04-arrivee`, `05-ile-neuve`) : ressemblent à des taches ou des fissures.
   → Petite étoile de terre retournée en relief, avec quelques cailloux.
9. **Le grand trou noir du musée** (`22-musee-facade`) : l'entrée est un rectangle noir pur. → Portes ouvertes en bois,
   un hall éclairé visible au fond, ou une lumière chaude.
10. **Grande bande noire sous les intérieurs** (`20-aeroport-dedans-entree`, `21-mairie-dedans-entree`, `23-boutique-dedans-entree`,
    `25-house-dedans-entree`) : à l'entrée, un tiers de l'écran est noir. → Remonter/avancer la caméra à l'entrée, ou un sol
    de seuil (paillasson, marches) qui remplit le bas.
11. **Toits vus de dessus = grands aplats** (`10`, `53`, `55`) : de très près, le toit bleu est une grande surface plate,
    le pignon rouge est un bloc. → Tuiles en relief, faîtage, gouttières, cheminée, mousse.

## 🟡 Finitions (le « 120 % »)

12. **Roue des outils** (`52-roue-outils`) : les noms longs débordent des bulles (« Hache de pierre (coupe du bois sans abattre) »).
    → Nom court dans la bulle, explication au centre seulement.
13. **Icônes du sac identiques** pour les 3 plans (3 maisons bleues) : on ne sait pas lequel est lequel. → Une icône par plan.
14. **Herbe à rayures** (`05`, `10`) : la texture de l'herbe montre des lignes droites répétées. → Plus de variation, touffes.
15. **Musée : l'accueil se voit à peine** (`22-musee-dedans-*`) : le personnage du comptoir ne dépasse que d'une tête.
16. **Boutique : objets minuscules sur de grands socles** (`23-boutique-dedans-fond`) : les prix sont illisibles de loin
    et le magasin paraît vide au centre. → Socles plus bas et plus serrés, étiquettes plus grandes.
17. **Mairie : grand tapis rouge très plat** (`21-mairie-dedans-*`) : joli mais uniforme. → Motif tissé, franges.
18. **Lumière jour/crépuscule/nuit** : les photos 10, 11 et 12 se ressemblent trop (l'horloge reste à 11 h 31).
    À revérifier : soit l'outil photo ne change pas l'heure, soit l'éclairage ne suit pas.

## 💚 Ce qui est déjà très réussi (à garder)

- Création du personnage (`01`, `02`) : lisible, mignonne, animaux variés.
- Choix de l'île (`03`) : cartes dessinées claires.
- Intérieurs de la mairie, du musée (escalier, mammouth, tapis rouge), de l'aéroport (tapis à bagages, panneau des départs, bar).
- Ponton et hydravion de l'aéroport, bouteille à la mer sur la plage.
- Le sac et le téléphone : propres et clairs.

## Méthode

Photos : `node photos.mjs --sortie rapports/<série>/visuel` (toujours les mêmes vues, donc comparables d'une version à l'autre).
Puis Claude regarde chaque photo et met à jour ce fichier. Les bots, eux, mesurent les problèmes de caméra en chiffres
(« joueur caché derrière… » dans RAPPORT.md).
