# Feuille de route jusqu'à l'accès anticipé — « Petite Île à Deux »

Écrite le 22/12. Sources : tous les messages de la créatrice (chat du projet et fils), TODO.md, CONTEXTE_PROJET.md, l'analyse des jeux de référence, la revue du code et les critiques des bots.
Règles de qualité communes : `conception/REGLES_COSY.md`.

« Accès anticipé » désigne ici un **niveau de qualité**. Le jeu reste privé (partagé par fichier et par code) tant que la créatrice ne décide pas de le publier.

## Comment s'en servir
- Chaque fil prend **un élément à la fois**, dans l'ordre, et ne passe au suivant que si « Fini quand » est vrai.
- « Fini » veut toujours dire aussi : règles cosy respectées, vu dans le vrai jeu de jour et de nuit, bots sans défaut dessus, GIF ou image rangé pour la créatrice. On n'attend pas sa réponse pour continuer ; si elle n'aime pas, on reprend l'élément.
- Un élément déjà fait est **repris** s'il n'est pas au niveau de ses références (son message du 22/12).
- États : **à faire**, **en cours**, **à revérifier** (fait, mais pas prouvé au niveau demandé). Le fil qui avance met à jour l'état ici et dans TODO.md.
- Plusieurs étapes avancent en parallèle, car les fils sont différents. L'ordre compte à l'intérieur d'un fil, et quand deux sujets se gênent.

## Porte de sortie : le jeu est au niveau « accès anticipé » quand
1. Une partie neuve se joue 2 heures sans plantage, blocage, gel de plus d'une demi-seconde ni objet perdu, par les bots **et** par la créatrice.
2. Les 30 premières minutes (création, arrivée, premiers outils, première construction, premier don au musée) n'ont aucun point rouge ni orange dans la critique des bots.
3. Les étapes 0 à 9 sont finies.
4. Deux vrais PC jouent une heure ensemble sans décalage ni perte.
5. Le jeu reste fluide sur le PC de la créatrice (objectif : 60 images par seconde, jamais sous 30).
6. La note visuelle des bots est d'au moins 17/20 (13/20 le 21/12), et la créatrice dit oui en jouant.

## À ne jamais casser (choix déjà faits)
Arbres validés : ne pas changer leur forme (« parfaits, ne pas toucher »), un léger vent est possible · lampadaires, bancs, buissons, extérieur du musée, ponts de pierre aimés · aucune transparence du décor · rivières interdites au joueur, mer seulement avec la combinaison équipée · rien dans l'eau ni au bord des falaises · les bâtiments ne tournent pas · aucun emoji, aucun autocollant plat, aucune marque, logo ou personnage d'un autre jeu · grille carrée de 1 m · maisons 3×3 dehors, 10×10 dedans (15×15 agrandies), meubles sur case entière · tailles réalistes, style cosy un peu médiéval · animaux qui se promènent désactivés pour l'instant · Poufs visibles seulement quand c'est utile, heure et carte seulement à l'arrêt · ramassage en bas à droite, sans fond, qui se cumule (x1 puis x2) · la caméra obéit à la joueuse · les outils ne cassent pas · planches ChatGPT = références internes, jamais dans le jeu · outils et bibliothèques gratuits.

---

## Étape 0 — Rien ne bloque la joueuse (toujours prioritaire)
Fils : « Réparer le crash des dialogues », « Repérer les problèmes dans le code », « Corriger collisions, chutes et notifications », bots.

| N° | Élément | Fini quand | État |
|---|---|---|---|
| 0.1 | Plantage des dialogues | Tous les habitants, tous les choix, partie neuve et TEST, avec clavier et souris : aucun blocage. La créatrice confirme. | à revérifier (PR 37, cause exacte non prouvée) |
| 0.2 | Gels et saccades (premier ramassage, bois, pelle, entrée de bâtiment) | Aucun arrêt de plus d'une demi-seconde en 30 min | à revérifier |
| 0.3 | Collisions | Les bots poussent chaque mur, meuble, buisson, pont, personnage : on ne traverse rien et aucun mur invisible | à revérifier |
| 0.4 | Gravité et objets flottants | Tout objet posé, tombé ou décoratif touche le sol, dehors, dedans et sur les îles de voyage | à revérifier |
| 0.5 | Taille des objets | Même objet à la même taille dans l'arbre, au sol, en main ; liste complète mesurée | en cours (citron corrigé, PR 34) |
| 0.6 | Fausses pentes et grille | Aucune pente sans falaise ; un arbre ou un fruit = une case ; ponts, rampes, échelles sur la grille | à revérifier |
| 0.7 | Changement d'outil en pleine action | 100 changements au hasard sans erreur | à revérifier (`tick22`) |
| 0.8 | Bots « comme une joueuse » | Sur l'ancienne version, ils retrouvent seuls les 5 défauts qu'elle a vus (dialogues, caméra, objets coupés, citrons, outils en main) | en cours |

## Étape 1 — Les outils, un par un
Fils : « Créer les planches d'objets avec ChatGPT », « Refaire les modèles 3D ratés », puis « Animer les outils et les récoltes ».
Chaîne pour **chaque** outil : planche → modèle 3D → tenue en main → un geste par matière → sons → GIF.
**Fini quand (chaque outil)** : reconnaissable en silhouette à la caméra du jeu, mains bien sur le manche en marchant, courant et agissant, toutes les cases du tableau par matière remplies, aucune saccade au retour à la marche.

| N° | Outil | Ce qu'on doit voir en plus | État |
|---|---|---|---|
| 1.1 | **Pelle** | Se plante, trou qui grandit ; terre, sable, neige, chemin, mur, arbre, caillou, eau, souche ; reboucher ; fossile qui sort | en cours |
| 1.2 | Hache (et hache de pierre) | Tronc qui bouge, copeaux, bois qui tombe de l'arbre, arbre qui bascule ; message clair si l'arbre ne donne rien | à revérifier |
| 1.3 | Frappe sur les cailloux (outil actuel du jeu) | Éclats, l'objet jaillit du caillou ; chaque minerai a ses éclats | à revérifier |
| 1.4 | Canne à pêche | Lancer en arc, bouchon qui plonge, jauge à zone verte, poisson qui saute hors de l'eau, montré à la caméra | à revérifier |
| 1.5 | Filet | Élan, capture ou raté lisible, insecte montré | à revérifier |
| 1.6 | Arrosoir | Eau qui coule, terre qui fonce, plante qui réagit | à revérifier |
| 1.7 | Lance-pierre | Élastique tendu, pierre qui part, cible qui réagit | à revérifier |
| 1.8 | Perche | Appui, passage au-dessus de l'eau, réception | à revérifier |
| 1.9 | Échelle | On la pose, on monte, on la reprend en haut ; barreaux selon la hauteur | à revérifier |
| 1.10 | Récoltes à la main | Secouer un arbre, cueillir, potager, coquillage : rien ne se téléporte | à revérifier |
| 1.11 | Couleurs et personnalisation | Variantes de chaque outil, visibles en main et à l'établi | à revérifier |

## Étape 2 — Le son
Fil : « Donner vie au son de l'île ».

| N° | Élément | Fini quand | État |
|---|---|---|---|
| 2.1 | Bruits de pas | Herbe, sable sec et mouillé, neige, terre, gravier, pierre, bois, tapis, eau : tous différents, calés sur le pied | en cours |
| 2.2 | Ambiance des lieux | Vagues, rivière, cascade, vent, oiseaux le jour, grillons la nuit, avec distance et côté | en cours |
| 2.3 | Musiques | Variante matin, jour, soir, nuit pour chaque saison, plus boutique, musée, mairie, aéroport ; passage en douceur | à faire |
| 2.4 | Actions, objets et interface | Chaque action et chaque bouton a son son ; aucune action muette trouvée par les bots | à faire |
| 2.5 | Voix des habitants | Petit babil original par personnalité, jamais agaçant | à faire |
| 2.6 | Réglages | Musique, ambiance, effets séparés ; volumes jugés par la créatrice (personne ici ne peut écouter) | à faire |

## Étape 3 — La caméra et la lumière
Fils : « Repérer les problèmes dans le code » (caméra), « Embellir le décor de l'île » (lumière).

| N° | Élément | Fini quand | État |
|---|---|---|---|
| 3.1 | Caméra par défaut plus basse et plus proche | On voit le ciel et les arbres de face ; construction, pêche et outils restent jouables ; vue de dessus gardée avec V | à revérifier (dans main, à juger en jouant) |
| 3.2 | Personnage jamais perdu | Derrière mairie, maison, arbres, brachiosaure et jardin du musée, sans transparence et sans jamais contrer la joueuse | à revérifier |
| 3.3 | Intérieurs | Plus rien de coupé ni de bande noire ou violette, dans toutes les pièces | à revérifier (PR 32) |
| 3.4 | Jour, crépuscule, nuit | Ombres douces, soir rose et or, nuit bleue où tout reste lisible | en cours (PR 35) |
| 3.5 | Lumières chaudes la nuit | Flaque de lumière sous chaque lanterne, fenêtre et porte | à faire |

## Étape 4 — L'île vivante et belle
Fil : « Embellir le décor de l'île ».

| N° | Élément | Fini quand | État |
|---|---|---|---|
| 4.1 | Vent | Une seule brise fait bouger feuillages, fleurs, herbes, drapeaux ; forme des arbres inchangée | en cours |
| 4.2 | Pluie, neige qui tombe, arc-en-ciel | Une météo douce par saison, avec son et sol mouillé, jamais punitive | à faire |
| 4.3 | Herbes, fleurs, buissons | Refaits par planche, plus de sol nu ni d'herbe à rayures, rien sur les chemins | à faire |
| 4.4 | Neige | Continue au sol, sur les toits, sans tache « autocollant » | en cours (PR 35) |
| 4.5 | Eau : mer, plage, rivières, étangs, cascades | Reflets, écume, berges propres, cascades bien placées sur 8 îles différentes | en cours (PR 35) |
| 4.6 | Ciel et nuages | Beau à toute heure, avec étoiles et lune | en cours (PR 35) |
| 4.7 | Falaises et relief | Bords nets, logiques et utiles sur 8 îles différentes | en cours (PR 35) |
| 4.8 | Rochers et souches | Monobloc, sans verdure ni élément collé, même famille de style que les arbres | à faire |
| 4.9 | Chemins, clôtures, ponts, rampes | Variantes belles, bords propres, clôtures justes sur tous les terrains et tailles | à faire |
| 4.10 | Place du village | Accueillante de près, de jour et de nuit | à faire |
| 4.11 | Quatre saisons | Captures de chaque saison au même niveau | à faire |
| 4.12 | Petits détails vivants | Trois choses bougent toujours à l'écran (papillon, fumée, feuilles, oiseaux au loin) | à faire |

## Étape 5 — L'interface
Fil : « Moderniser l'interface du jeu ». Modèle : ses 5 captures, « exactement ça et même mieux », avec nos dessins.
**Fini quand (chaque écran)** : posé à côté de sa capture, il n'est ni plus raide, ni plus vide, ni plus petit ; il s'ouvre avec une animation et un son ; aucun texte ne déborde, aucun bouton n'en recouvre un autre, sur PC (3 tailles d'écran) et téléphone.

| N° | Écran | État |
|---|---|---|
| 5.1 | Écran de jeu presque vide : heure, petite carte à l'arrêt, boutons sans chevauchement | en cours |
| 5.2 | Sac en bulle, sans cases, gros objets | en cours |
| 5.3 | Téléphone à grandes applis, et **chaque** application derrière (Joueurs, Catalogue, critterpédie, réglages…) | en cours |
| 5.4 | Établi : cartes et fiche | en cours |
| 5.5 | Objectifs à tampons | en cours |
| 5.6 | Dialogues, dont ceux de construction | à revérifier |
| 5.7 | Roue des outils, jauge de pêche | à revérifier |
| 5.8 | Boutique, coffre, courrier, musée, mairie, aéroport : tous les menus de lieux | à faire |
| 5.9 | Écran de chargement : beau, pourcentage qui avance vraiment (plus de blocage à 22 ou 40), astuces toujours visibles | à revérifier (deux versions refusées) |
| 5.10 | Titre, création du personnage, choix de l'île | à revérifier |
| 5.11 | Icônes de tous les objets : entre dessin et 3D, on reconnaît l'objet du jeu et l'objet réel ; orange, bois, pierre d'abord | à revérifier |
| 5.12 | Tous les textes réécrits un par un : courts, chaleureux, « ne font plus IA », aucune grosse alerte | à faire |

## Étape 6 — Les personnages et les habitants
Fil : « Animer les personnages et la plongée ». Habitants vivants (6.7 à 6.11) : fil à ouvrir.

| N° | Élément | Fini quand | État |
|---|---|---|---|
| 6.1 | Marche et course | Pas adaptés au sol, traces, poussière, aucune saccade mesurée | en cours |
| 6.2 | S'asseoir, s'allonger, dormir | Aucun demi-tour instantané, aucun corps qui rentre dans le meuble, sur chaque siège et lit | en cours |
| 6.3 | Portes | La porte s'ouvre vraiment | à faire |
| 6.4 | Nage, plongée, combinaison | Vérifiées en vitesse réelle et vues par l'autre joueur | à revérifier |
| 6.5 | Corps | Coudes, jambes visibles sous les robes | à faire |
| 6.6 | Émotions, manger, montrer un objet, réactions aux saisons | Chaque geste lisible à la caméra du jeu | à faire |
| 6.7 | Modèles des habitants | Repris d'après la planche 12, tous au même niveau | fait (PR 51) |
| 6.8 | Déplacements | Ils contournent les obstacles et ne traversent rien | fait (PR 51) |
| 6.9 | Vie quotidienne | Une journée différente matin, midi, soir, nuit ; ils se parlent, jardinent, pêchent, s'assoient, rentrent dormir | fait (PR 51) |
| 6.10 | Paroles | Au moins 40 phrases propres à chacun, liées à la météo, la saison, l'heure et ce qu'on a fait ; pas deux fois la même dans une journée (Praline comprise) | fait, à intégrer |
| 6.11 | Amitié | Petites demandes, cadeaux, lettres, souvenirs, anniversaires | fait, à intégrer |
| 6.12 | Vêtements et accessoires | Vrais vêtements, chapeaux et lunettes bien posés sur chaque tête ; tenues de la planche 9 | à revérifier |

## Étape 7 — Les bâtiments, un par un, dehors et dedans
Fil : « Remplir le vide autour des intérieurs » (dedans), « Embellir le décor de l'île » (façades).
**Fini quand (chaque bâtiment)** : façade belle de près et de tous les côtés, toit texturé, intérieur meublé et éclairé, rien de vide ni de noir autour de la pièce, circulation facile, rien qui dépasse ou se traverse.

| N° | Bâtiment | À régler en plus | État |
|---|---|---|---|
| 7.1 | Boutique | Rayons, articles à taille réelle, socles et étiquettes, vrais vêtements | en cours |
| 7.2 | Mairie | Tapis plat, fenêtres selon la distance, vraie carte, **activités à faire** | à faire |
| 7.3 | Musée | Entrée en rectangle noir, accueil caché, tunnel et récif, volière en mouvement, jardin aux papillons, étage | à faire |
| 7.4 | Musée, collections | Squelettes et os justes, chaque insecte, poisson, statue et tableau vérifié avec sa fiche et son habitat | à faire |
| 7.5 | Aéroport | Façade, ponton, vraie horloge murale, vols aller-retour complets | à faire |
| 7.6 | Camping et chalet | Tentes, clôture après agrandissement, décoration libre du chalet, plus de drapeaux | à revérifier |
| 7.7 | Maison de la joueuse | Chaleureuse dès le début, rideaux au choix, agrandissement | à revérifier |
| 7.8 | Maisons des habitants | Chacune raconte son habitant ; façades bois, brique, pierre, crépi variées ; boîtes aux lettres | à faire |

## Étape 8 — Tous les autres modèles et collections
Fil : « Refaire les modèles 3D ratés », avec les planches. Un lot par famille, un objet à la fois.
**Fini quand (chaque objet)** : comparé à sa planche, joli au sol, en main, dans le sac et posé ; achat, pose et usage testés.

| N° | Famille | État |
|---|---|---|
| 8.1 | Pierres, minerais, bois, graines, objets du sac | à revérifier |
| 8.2 | Fruits, légumes, champignons, fleurs rares, plats cuisinés | à revérifier |
| 8.3 | Poissons, insectes, faune marine, fossiles (planches 4 et 11) | à revérifier |
| 8.4 | Salon, chambre, cuisine, luminaires, plantes (planches sans numéro et 7) | à faire |
| 8.5 | Jardin, clôtures, ponts, panneaux, transports, loisirs (planches 1 et 6), dont brouette et tables utilisables | à faire |
| 8.6 | Zen, féerie, rétro, bois et fer, nautique, espace, château (planche 2) | à faire |
| 8.7 | Saisons, fêtes, livres, instruments, tableaux, peluches (planche 3) | à faire |
| 8.8 | Papiers peints, parquets, pierre, tapis (planche 5) | à faire |
| 8.9 | Interactions des meubles : allumer, ouvrir, jouer, s'asseoir | à faire |

## Étape 9 — Des journées qui donnent envie de revenir
Fils : « Perfectionner la construction et l'aménagement » (9.2 et 9.3). Le reste : fil à ouvrir, « Donner envie de revenir chaque jour ».

| N° | Élément | Fini quand | État |
|---|---|---|---|
| 9.1 | Début de partie et histoire | On comprend toujours quoi faire ensuite, sans long texte ; bon objectif à chaque moment | à revérifier |
| 9.2 | Construire et aménager | Aperçu bleu ou rouge **beau**, rotation par crans, tout se déplace, refus clair avec « non » de la tête et son | à revérifier |
| 9.3 | Fabrication confortable | Fabriquer avec ce qu'il y a dans les coffres, plusieurs à la fois | à faire |
| 9.4 | Pêche, insectes, plongée, fossiles | Difficulté agréable, raretés par heure et saison, don au musée qui fait plaisir | à revérifier |
| 9.5 | Potager et cuisine | Récolte réelle vérifiée, plats utiles | à revérifier |
| 9.6 | Économie de base | Aucun métier ne rapporte 5 fois plus qu'un autre ; prix qui varient un peu ; commandes d'habitants | à faire |
| 9.7 | Marchands et visiteurs | Emploi du temps, stock nouveau selon la collection, visiteurs sur plusieurs jours | à faire |
| 9.8 | Îles de voyage et îles rares | Chaque île a une vraie raison d'y aller, retour sans blocage dans l'eau | à faire |
| 9.9 | Fêtes et surprises | Au moins un petit événement par semaine et une fête par saison | à faire |

## Étape 10 — À deux, sur vrai matériel
Fils : à ouvrir, « Vérifier le jeu à deux », et l'intégrateur.

| N° | Élément | Fini quand | État |
|---|---|---|---|
| 10.1 | Même île, mêmes droits | Construire, récolter, ouvrir un coffre ou une maison en même temps ne perd rien | à faire |
| 10.2 | Liberté | L'un ouvre un menu ou un bâtiment, l'autre joue normalement | à revérifier |
| 10.3 | Coupure et retour | Reconnexion, vols et saisons identiques des deux côtés | à faire |
| 10.4 | Autorisations de l'île | L'hôte choisit qui peut modifier | à faire |
| 10.5 | Sauvegarde | Exporter et importer sa partie ; une mise à jour n'efface rien | à faire |
| 10.6 | Performances | Mesurées sur son PC, 3 tailles d'écran, réglage d'image adapté | à faire |
| 10.7 | Téléphone | Tout est jouable au doigt, sans texte coupé | à faire |
| 10.8 | Ménage du code et poids du jeu | Code mort enlevé, fichier plus léger | à faire |

---

## Après l'accès anticipé (ne pas commencer avant)
1. Hôtel de dix chambres à thème, avec missions de décoration payées.
2. Animaux qui se promènent (« beaucoup plus tard »).
3. Économie plus poussée : production, entrepôt, commerces.
4. Proposition « île vivante » (`proposition_ile_vivante_multijoueur.md`) : métiers des habitants, chantiers, îles secondaires, vie pendant l'absence. En dernier, comme un module ajouté à un jeu déjà solide.

## Ce qui dépend de la créatrice (le travail continue sans attendre)
- Rejouer après chaque nouvelle version et dire si un dialogue bloque encore.
- Une partie à deux sur deux vrais PC.
- Écouter les sons et juger la fluidité, la force du tremblement de caméra et la vue plus basse.
- Garder Chrome ouvert pour les planches ChatGPT.
- Dire son goût quand elle veut : carte à droite ou à gauche, silhouette crème derrière les maisons, choix des rideaux.

## Vérification : ses demandes et où elles sont
| Ce qu'elle a demandé | Lignes |
|---|---|
| Collisions, passer à travers, gravité, objets qui flottent | 0.3, 0.4 |
| Fruits qui tombent, tout ce qui se téléporte | 1.10, 0.5 |
| Alertes qui « font IA », ramassage x1 puis x2 | 5.1, 5.12 |
| Bots qui testent tout et pensent comme de vrais joueurs, réutilisés à chaque version | 0.8, porte de sortie |
| Aperçu des plans, refus, grille, rotation, échelles | 9.2, 0.6, 1.9 |
| Pêche avec barre et zone verte, poisson qui sort de l'eau | 1.4, 5.7 |
| Pelle, hache, caillou, perche, échelle, lance-pierre ; un outil à la fois et par matière | Étape 1 |
| Écran de chargement, pourcentage bloqué, astuces | 5.9 |
| Interface comme ses captures, plus vivante, sans emoji | Étape 5 |
| Icônes entre dessin et 3D | 5.11 |
| Orange, bois, pierre et modèles ratés ; objets en main | 8.1, 8.2, étape 1 |
| Musée, mairie, aéroport pleins de bugs | 7.2 à 7.5 |
| Vide autour des bâtiments, objets coupés dans la boutique | 7.1 à 7.8, 3.3 |
| Caméra qui bloque les mouvements | 3.1, 3.2 |
| Dialogues qui plantent | 0.1 |
| Citrons minuscules | 0.5 |
| Parler aux habitants, plongée, autres animations | 6.1 à 6.6 |
| Style cosy, vivant, qui donne envie ; visuel digne d'un prix | Étapes 2, 3, 4 |
| Jouer à deux et s'amuser comme sur ses jeux préférés | Étapes 9 et 10 |
| Collections de ses 12 planches | Étape 8, 7.4, 6.7, 6.12, étape 1 |
| Grandes maisons, meubles sur une case | À ne jamais casser, 7.7 |
| Hôtel, animaux, métiers | Après l'accès anticipé |
