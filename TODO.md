# Petite Île à Deux — tout ce qu'elle a demandé (à relire AVANT chaque étape, rien oublier)

Légende : [ ] à faire · [x] fait et vérifié en capture

## Message du 17/12 21h14
- [x] Maisons : vraies façades 3D bois/briques/pierre/crépi bien texturées (house2.ts) — attendre son avis
- [x] Boîtes aux lettres : bug du toit (corrigé, à vérifier en capture)
- [x] Boutique : tous les articles et accessoires en vraie 3D (table ACC_ ajoutée, à vérifier)
- [x] Fichier de contexte complet pour son 2e compte : CONTEXTE_PROJET.md

## Message du 17/12 18h24 (tests en jeu)
- [x] A. Plus AUCUNE transparence quand on passe derrière une maison / un arbre
- [x] B. Ponts : on passe un peu à travers les parapets → bloquer ; l'arche est noyée dans l'eau → la rendre visible (tablier plus haut)
- [x] C. Mer : seulement si la combinaison de plongée est ÉQUIPÉE (pas automatique)
- [x] (criques et cuvettes comblées le 18/12) D. Falaises : 1) pente douce sans contour de falaise (fausse descente) 2) creux inutile au milieu → combler. Pas de fausses pentes du tout
- [x] E. Mairie : horloge qui rentre dans le toit ; fleurs de façade = vraies fleurs (comme sur l'île) ; panneau « Bienvenue à la mairie » qui rentre dans le plan ; plan de l'île réaliste (vraie carte de l'île) ; meubles avec vrai effet bois ; fenêtres plus jolies (un rond rentre dans la fenêtre)
- [x] F. Musée : poissons au mouvement aléatoire réaliste + poissons refaits d'après sa planche critterpédie ; pots de fleurs intérieurs = vraies fleurs feuillues ; terrariums : insectes qui bougent, insectes différents par terrarium ; jardin aux papillons : ailes qui battent, fontaine avec eau qui coule, bancs à l'endroit, buissons = buissons de l'île, fleurs de l'île, place du milieu à revoir ; ÉTAGE : escalier pris normalement (pas sur le côté), toucher un mur ne doit pas faire sortir, disposition à refaire (circulation large)
- [x] G. Désactiver les animaux qui se baladent (vaches, lions… avec gamelles). PAS les insectes/poissons/personnages
- [x] H. Boutique intérieur : plus grande dedans (pas dehors), rayons, articles taille réelle, rien qui dépasse des rayons (cadres), sachets de graines avec motif fleur, rayon jardin pas collé au mur, vitrines « carrés de couleur » à remplacer, vêtements = vrais vêtements (pas des blocs) ; extérieur : toit en tuiles/ardoises texturé
- [x] I. Parterres devant mairie/boutique/maisons = vraies fleurs ; maisons : façades variées (bois, briques, pierre) ; buissons autour des maisons = buissons de l'île
- [x] J. Camping : intérieur meublé (montrer le camping fini sur l'île TEST)
- [x] K. Boîtes aux lettres : petite maison toute mimi
- [x] L. Buissons : collision (on passe à travers)
- [x] M. Rochers : plus de texture (garder leur intégration)
- [x] N. Île TEST : la place (bancs, squelette de cerf…) doit être visible ; squelette de cerf + bois plus réalistes
- [x] O. Lampadaires : garder + ajouter d'autres modèles
- [x] P. On passe à travers les personnages → collision joueur/PNJ ; PNJ qui traversent les bâtiments
- [x] Q. Rivières logiques (pas au hasard)
- [x] R. Aéroport : vraie déco d'aéroport intérieur + extérieur (façade, ponton), chaises du bar près du bar, sortie trop sensible près de la porte
- [ ] S. Arbres : PARFAITS, NE PAS TOUCHER

## Toujours en attente (messages précédents)
- [x] Vrais squelettes de dinosaures grandeur nature (skel.py : T-rex, tricératops, stégosaure, mammouth, mégacéros) + place pour circuler — attendre son avis
- [x] Statues 3D (statues2.py, 12 sculptures dont Moaï, tête olmèque, guerrier, Néfertiti, dogū, louve et jumeaux) — attendre son avis ; ancienne ligne : Statues 3D fidèles à sa planche (Victoire ailée, jeune homme, Penseur, maternelle, Discobole, Moaï, guerrier, Néfertiti, tête olmèque, dogū, louve et jumeaux) ; tableaux sur murs rouges ; socle pierre du musée
- [x] Outils : comme sa planche en main, variantes/couleurs, personnalisation boutique + établi ; hache de pierre plus belle ; certaines haches abattent, d'autres non
- [x] Catalogues complets en 3D (app Catalogue du téléphone ; papiers peints/sols et saisonnier encore à ajouter) (meubles, extérieur, papiers peints/sols/tapis, critterpédie, saisonnier)
- [x] Tout objet posé sur l'île déplaçable (chemins, maisons, statues, déco)
- [x] Lot C garde-robe : nœud qui touche la tête, chapeaux enfoncés (trous d'oreilles), hérisson garde ses piquants (petite fleur au lieu de couronne), plus de tenues/accessoires, couleurs séparées, lunettes variées, motifs pas sur l'écharpe, onglet Accessoires parfois non cliquable
- [x] (vérifié sur 8 îles le 18/12) Lot D île logique : falaises utiles et uniformes, rivières/ponts logiques, pas de fausses pentes
- [x] (vérifié 18/12 : aucun arbre près des bâtiments ; cascades de plage supprimées ; indications présentes) Bugs anciens : arbre dans le toit, cascades décalées, indications de touche près des objets
- [x] Arches/style médiéval, briques, détails partout ; camping : habitants dans les tentes, taille de l'espace
- [ ] Jamais de personnages/logos de marque. Eau : rivières jamais, mer seulement combinaison.

## Partiellement fait le 17/12 au soir (à vérifier par captures)
- D. Falaises : bords nets + cuvettes comblées (map.ts) ; rester vigilant sur toutes les îles
- E. Mairie : plan réel de l'île, panneau déplacé, lustre déplacé, veinage bois
- F. Musée : poissons refaits, étage agrandi ; vérifier escalier et volière
- H. Boutique : 24×16, rayons, graines illustrées, vêtements, articles taille réelle
- R. Aéroport : tabourets au bar, sortie moins sensible ; façade et ponton restent à faire
- Chapeaux enfoncés avec trous d'oreilles (fitHat), 6 îles au choix

## Méthode
Après chaque lot : build, scen/mp/testfile, captures en jeu (pas seulement planches), envoyer planches + 2 HTML.

## Priorité du 19/12 — vivre à deux sur la même île
- [ ] Coop privée sur deux PC avec les mêmes droits. Chacun garde sa caméra, ses déplacements et ses activités. Entrer dans un bâtiment ou ouvrir un menu laisse l’autre jouer librement.
- [ ] Vérifier à deux la construction simultanée, les récoltes concurrentes et la reconnexion. Le HTML actuel utilise window.claude pour le réseau. Tester hors de cet environnement avant de valider.
- [ ] Visuels originaux inspirés des jeux de vie insulaire. Comparer la place actuelle à une vue plus proche et moins plongeante, de jour et de nuit. Garder les arbres validés, les matériaux médiévaux et les personnages du projet.

## Prototype de pierre
- [ ] Avis sur le modèle Blender Pierre01 avant intégration. Référence de qualité des arbres 92/100. Préserver les arbres et vérifier ensuite comment les fruits se fixent au feuillage.
- [ ] Après validation, revoir les maisons, les ossements et les squelettes, puis inventorier les autres modèles 3D demandés ou manquants et les réaliser avec Blender si possible.

- [ ] Pierre V2 à valider. Un seul modèle monobloc, sans verdure, mousse ni éléments collés. Nuances minérales dans la texture uniquement.

## 19/12 — planches de la créatrice
- [x] 13 fichiers fournis dans conception/Planches19, 12 planches distinctes (8 et 9 identiques). Référence prioritaire pour les objets nouveaux et existants. Préserver les arbres et les éléments déjà réussis.
- [x] Pierre03, monobloc gris facetté, veine et grain, aucun ajout végétal. Voir Pierre03.png et Atelier19.png. Avis en attente.
- [x] Bancs en rondins à l’aéroport (Aeroport19.png), mobilier et sols du premier lot (Atelier19.png).
- [ ] Vérifier achat, pose, assise et rendu à deux. Revoir les maisons, le musée et les squelettes.
- [ ] Compléter les collections en suivant les images par suffixe. Sans numéro et 7 pour salon, chambre, cuisine, luminaires, plantes et mobilier. 1 et 6 pour jardin, clôtures, ponts, signalétique, transports, loisirs. 2 pour zen, féerie, rétro, bois et fer, nautique, espace et château. 3 pour saisons, fêtes, livres, instruments, tableaux et peluches. 4 pour insectes, poissons, faune marine et fossiles. 5 pour papiers peints, parquets, pierre et tapis. 8/9 pour la vue d’ensemble et les tenues. 10 pour outils. 11 pour fossiles et sculptures habillées. 12 pour habitants. Ne pas réactiver les animaux désactivés.

## Après les retours TEST
- [x] Revoir façades, pièces, escaliers, hauteur des cinq squelettes, créer le tunnel, reprendre les espaces publics et le sac.
- [ ] Tester en coopération avec deux sauvegardes, notamment la synchronisation du relief et des pièces. Vérifier les clôtures sur terrain contraint à toutes les tailles, les cascades, les ombres et la volière en mouvement.
- [ ] Affiner l’anatomie des squelettes et espèces, leurs habitats et leurs fiches. Les requins du tunnel sont décoratifs. Compléter les planches et les activités de la mairie.
- [ ] Plus tard, hôtel avec dix chambres à thème et missions de décoration rémunérées.
## Suivi après le potager et la galerie
- [ ] Tester deux clients indépendants, les autorisations de l’île et les objets synchronisés, les départs et retours complets en avion ainsi que toutes les saisons.
- [ ] Vérifier toutes les espèces d’insectes, les cartels et l’exactitude des fossiles, nouvelles sculptures et peintures. Améliorer les interactions du mobilier, la brouette, les tables et les variantes de pont et rampe.
- [ ] Contrôler les fenêtres de la mairie selon la distance et les clôtures après agrandissement du camping. Développer davantage les choix de drapeaux et la décoration libre du chalet.
- [ ] Affiner l’emploi du temps des marchands, la nouveauté du stock selon la collection, les visiteurs sur plusieurs jours et les îles rares. Mesurer les performances sur GPU et valider sur plusieurs résolutions.

## Message du 21/12 (plans de construction)
- [x] Plans de construction (rampe, pont, maison, bâtiments) : aperçu bleu transparent qui suit le joueur et se cale au bon endroit ; Espace = aperçu réaliste de ce que ça donnera, puis « Oui, construire ici / Non, je cherche ailleurs / Annuler le plan ». Testé en capture sur l'île TEST (rampe, pont, parcelle) — attendre son avis.
- [ ] Pêche avec jauge et zone verte (tâche séparée).

## Message du 21/12 5h04 (retour sur l'aperçu)
- [x] Aperçu « pas très beau » et rampe qui rentre dans le mur : l'aperçu réaliste creuse maintenant vraiment la falaise (comme la vraie rampe), le fantôme bleu se dessine par-dessus la falaise.
- [x] Refuser les mauvais endroits : fantôme rouge + message ✋, et avec Espace le personnage fait non de la tête avec le bruit « impossible » (falaise pas droite, rampe déjà à côté, arbre/objet/bâtiment qui gêne, sable ou eau).

## Message du 21/12 5h15
- [x] Rampe « pas très belle » : marches de pierre plus nombreuses et arrondies, légèrement irrégulières, bordures de pierre des deux côtés (toutes les rampes, anciennes comprises).
- [x] Rampes, ponts et échelles calés sur la grille (1 case = 1 m) : toujours droits (nord/sud/est/ouest), rampes et ponts sur 2 cases de large, échelles au centre d'une case.

## Message du 21/12 5h23
- [x] Échelles « pas très bien faites » (5 barreaux étirés) : nouvelle échelle en bois, un barreau tous les ~28 cm selon la hauteur, chevilles et patins en fer.
- [x] On pouvait poser autant d'échelles qu'on voulait : une seule échelle à la fois (la reposer ailleurs la déplace).
- [x] Rampes et ponts en biais : touche R pendant l'aperçu, crans de 15° (15, 30, 45… dans tous les sens), toujours calés sur la grille (bouts sur des coins de cases). Maj+R tourne dans l'autre sens.
- [ ] Plus tard : continuer à améliorer l'aperçu et la rampe (elle trouve ça « pas mal », améliorable). Bouton pour tourner sur téléphone (pas de touche R).
