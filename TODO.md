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
- [x] (21/12, à essayer pour de vrai sur deux PC) Coop privée sur deux PC avec les mêmes droits. Chacun garde sa caméra, ses déplacements et ses activités. Entrer dans un bâtiment ou ouvrir un menu laisse l’autre jouer librement.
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
- [ ] Vérifier toutes les espèces d’insectes, les cartels et l’exactitude des fossiles, nouvelles sculptures et peintures. Améliorer les interactions du mobilier, la brouette, les tables et les variantes de pont et rampe. (22/12 : brouette à pousser et à charger, tables d'extérieur à dresser, ponts décoratifs refaits : fait, à valider.)
- [ ] Contrôler les fenêtres de la mairie selon la distance et les clôtures après agrandissement du camping. Développer davantage les choix de drapeaux et la décoration libre du chalet.
- [ ] Affiner l’emploi du temps des marchands, la nouveauté du stock selon la collection, les visiteurs sur plusieurs jours et les îles rares. Mesurer les performances sur GPU et valider sur plusieurs résolutions.

## 21/12 — Refonte de toute l'interface (branche claude/project-thread-ds3top)
- [ ] Tout le visuel de l'interface est à refaire, plus moderne : polices, emojis (aucun), panneaux, barres, textes. Les fonctions restent les mêmes.
- [ ] Les 3 premiers styles (parchemin, noyer et laiton, lin clair) sont refusés : « même chose, juste les couleurs qui changent ». Proposer des formes vraiment différentes (sans cadre / vrais objets / aquarelle).
- [x] Notifications de ramassage en bas à droite : garder le fond TRANSPARENT (elle préférait l'ancien). Elle aime le principe, disparition après ~3,5 s OK.
- [ ] Argent (Poufs) : affiché seulement quand c'est utile (boutique, achat, gain), pas en permanence.
- [x] Heure : apparaît seulement quand on ne bouge plus un moment (AFK).
- [x] (à valider) Petite carte de l'île en bas à gauche, qui apparaît aussi quand on ne bouge plus un moment. Le rendu doit être beau (jamais réussi avant).
- [ ] Dialogues : le style parchemin était « un peu mieux » mais pas assez.
- [ ] Icônes d'objets (inventaire + ramassage) : orange, bois (« cylindre marron »), pierre (« juste un caillou ») sont moches. Pistes : rendu depuis vrais modèles 3D ou illustration.
- [x] (à valider) Jauge de pêche : moins de texte, pas d'emoji, autre police (visuel dans conception/retours/peche_jauge.py, branche tqco7s).
- [ ] Dialogues de construction à refaire dans le nouveau style.
- [x] (à valider) Écran de chargement beaucoup plus beau : scène illustrée animée (la version « carte » a été refusée).
- [x] Bug chargement : pourcentage bloqué (~22 %, ~40 %) puis saut à 100 ; astuces pas toujours affichées (corrigé, mesuré sur l'île TEST).
- [ ] Bug trouvé par les bots : erreur `tick22` (lance-pierre, fire22) quand on change d'outil en pleine action.
## Message du 21/12 (4 h 24) — corrections de base
### Collisions
- [x] On rentre dans les murs (bâtiments, murs intérieurs) : le corps du personnage ne doit jamais entrer dans un mur. (21/12 : carte de collisions 10 cm, testé en marchant sur l'île TEST — à confirmer en jouant)
- [x] On passe à travers les objets (objets posés, meubles, déco) : tout objet solide doit bloquer. (21/12 : murets, étals, clôtures, rochers décoratifs, buissons à baies, marge du corps autour des meubles — à confirmer en jouant)
### Gravité et objets flottants
- [x] Fruits des arbres : ils doivent tomber avec une vraie animation de chute (pas de téléportation). (21/12 : les fruits de l'arbre tombent, rebondissent, roulent ; vérifié en images)
- [ ] Plus aucun élément qui flotte : tout objet posé, tombé ou décoratif doit toucher le sol. (21/12 : scan auto de l'île TEST = 0 objet dehors qui flotte, intérieurs regardés en capture ; attendre ses captures si elle en voit encore)
### Notifications
- [x] Ramassage : plus de grosse alerte en haut au milieu (« Bois ! »). À la place, en bas à droite : petite ligne sans fond, icône de l'objet, « x1 », nom (ex. Bois, Bois de chêne). (21/12, vérifié en capture)
- [x] Si on ramasse le même objet juste après, la même ligne passe de x1 à x2 (pas de nouvelle ligne). Pareil pour tous les objets. (21/12, vérifié)
- [ ] Les autres alertes ne doivent plus « faire IA » : messages courts et discrets. (21/12 : plus petites, sans émoji au début, plus de « grosse » alerte ; reste à réécrire les textes un par un)
### Grille (message de 5 h 06)
- [ ] Le monde doit être découpé en cases carrées (pas hexagonales) : un arbre = une case, un fruit posé au sol = une case. Vérifier que c'est bien respecté partout et que la taille des cases est bonne (aujourd'hui : cases de 1 m, voir game/src/world/map.ts).
- [x] Capture d'écran du nouveau ramassage envoyée (21/12).
### Code source
- [x] Code source remis à jour dans game/ : tous les ajouts faits dans le HTML y sont reportés, plus les corrections du 21/12, l'aperçu des plans (PR 1), la pêche à jauge (PR 2) et les animations d'outils (PR 3). Les 2 HTML sont maintenant reconstruits depuis ce source.
### Musée (21/12, 5 h 30 — tâche « bugs du musée »)
- [x] Étage (galerie des fossiles) tout noir avec la caméra normale : la caméra était derrière le mur sud. Le mur se masque maintenant comme celui du rez-de-chaussée. (vérifié en capture)
- [x] Salle des statues : 3 tableaux du côté sud flottaient dans le vide et cachaient la salle. Ils se masquent avec le mur. (vérifié en capture)
- [x] Caméra tournée près de la cloison fossiles/statues : elle passait derrière le mur. Elle s'arrête maintenant avant. (vérifié en capture)
- [x] Un don n'apparaissait qu'après être ressortie du musée. Le musée se met à jour tout de suite (aussi quand l'autre joueur donne). (vérifié par test)
- [x] Terrariums de devant : les étiquettes des insectes étaient derrière les vitres (illisibles depuis l'allée), et 2 insectes partageaient la même étiquette. (vérifié par test)
- [x] Jardin aux papillons : à partir du 10e papillon, deux papillons avaient la même étiquette. (vérifié par test)
- [x] Terrariums : la barre du fond était collée à la vitre (scintillement possible). Épaissie comme les autres. (pas visible en capture sans vraie carte graphique)
- [ ] Restent à voir : dans la galerie, le squelette du brachiosaure cache parfois le personnage ; au jardin, les arbres peuvent cacher le personnage quand on tourne la caméra.
## Message du 21/12 (4 h 26) — mairie (bugs)
- [x] Mme Brindille redonnait le plan de la mairie et de la boutique alors qu'elles étaient déjà construites (île TEST) → plus de plan pour un bâtiment déjà construit ou déjà dans le sac ; l'île TEST a toute l'histoire marquée faite.
- [x] Plans perdus pour toujours si le sac était plein (plans de départ, déco de départ, plan du musée, plan de la boutique, 3 parcelles) → elle vérifie la place avant et dit combien de places libérer.
- [x] « Parcelle d'habitant » refusée avec « il faut le musée et la boutique » alors qu'ils existent → corrigé.
- [x] « Au revoir » n'était pas le dernier choix (« Rénover ma maison » venait après) → remis à la fin.
- [x] Intérieur : un pot de fleurs à côté de la porte coinçait le joueur (impossible de ressortir en marchant vers la porte, trouvé par les bots) → pot déplacé dans le coin.
- [x] Dehors : mur invisible de 30 à 40 cm autour de la mairie (et du musée, de la boutique, des maisons) car tout le carré de cases bloquait → on bloque maintenant sur les vrais murs.
- [x] Entrer par la porte ratait quand le jeu rame (moins de 4 images/s) → délai de tolérance allongé.
- [ ] À voir plus tard : le joueur est souvent caché derrière la mairie par la caméra (154 fois chez les bots) ; la transparence a été refusée, il faudrait une autre idée (caméra qui se décale).

### Maisons de l'intérieur (21/12, critique visuelle des bots : « la maison est une boîte vide »)
- [x] Murs habillés : lambris bas, cimaise, plinthes, poteaux d'angle et poutres en haut des murs (rien au plafond, rien de solide). (vérifié en capture)
- [x] Vraies fenêtres (4 ou 6) avec vue peinte sur le jardin (ciel étoilé et lune la nuit), rideaux à plis, embrasses, tringle, pot de fleurs sur l'appui. (vérifié en capture, jour et nuit)
- [x] Lumière : appliques en laiton sur le mur du fond, lumière chaude plus forte la nuit, taches de soleil douces au sol le jour. (vérifié en capture)
- [x] Tableau au mur du fond (les habitants gardent le leur), paillasson tissé à franges à l'entrée. (vérifié en capture)
- [x] Maison neuve du joueur : 9 meubles de départ posés sur des cases entières (lit, chevet, lampadaire, fauteuil, étagère, tapis, table, chaise, plante), déplaçables et rangeables. (vérifié en capture)
- [ ] À voir avec elle : couleur des rideaux (tirée au hasard par maison), choix des rideaux dans le catalogue plus tard.
### Autour des intérieurs (22/12 : « trop de décor vide autour des bâtiments quand on est dedans »)
- [x] Boutique, mairie, musée (devant tout le rez-de-chaussée), aéroport, maisons (joueuse et habitants) : vrai jardin autour de la pièce au lieu de la pelouse plate vert vif et du noir : herbe texturée, parement de pierre sur l'extérieur des murs, allée de dalles, placette avec fontaine, lanternes, bancs, lampadaires, massifs de fleurs, buissons, deux rangées d'arbres. (vérifié en capture, caméra droite et tournée)
- [x] Camping (réception et tente) : sapins, feu de camp au milieu de la placette, bancs en rondins, pas de pierre sur les murs en rondins. (vérifié en capture)
- [x] La nuit, le jardin autour des intérieurs restait éclairé comme le jour → la nuit (19 h 30 à 5 h 30), herbe, arbres, dalles et pierres passent en bleu nuit sombre, les lanternes restent allumées. (vérifié en capture à 22 h)
- [x] Arbres et buissons du jardin allégés : dessinés en série (instanciés) avec la version simple de l'arbre. Boutique : 783 objets / 452 000 triangles au lieu de 1 398 / 1,59 million.
### Plus tard
- [ ] Améliorer énormément le jeu dans son ensemble.
- [ ] Bots / IA testeurs qui jouent des milliers de parties (normales et absurdes) pour trouver bugs et pistes d'amélioration (pêche, etc.) — traité dans une autre tâche.

## 21/12 (5 h) — revue du code + grille (fil « Repérer les problèmes dans le code »)
Liste complète (42 points, classés par gravité) : `/mnt/project-files/revue/revue-code-21-12.md` du projet. Corrigé sur la branche `claude/project-thread-jpuch8` (à vérifier en jeu) :
- [x] Plus d'objets perdus quand le sac est plein : plans de Mme Brindille (mairie, boutique, déco, musée, parcelles), insectes, poissons ; piles du sac limitées à 30
- [x] Bâtiment déplacé qui devenait traversable ; clôture et arche du camping qui restaient après l'avoir rangé
- [x] Jeu à deux : une modification n'est plus réappliquée si elle n'a pas changé (fin des grosses saccades) ; musée, quêtes, améliorations, animaux fusionnés au lieu d'être écrasés ; dernière sauvegarde en ligne toujours envoyée
- [x] Performances : aperçu du mode aménagement déplacé au lieu d'être reconstruit ; 8 vraies lumières de lampes au plus ; chute d'objets et aide « Espace » sans parcourir toute l'île
- [x] Grille : un arbre, un rocher, un buisson ne bloquent que leur case (le feuillage peut dépasser) ; touche H pour voir le quadrillage en construction / aménagement
- [x] Maisons des joueurs : intérieur 10×10 cases (15×15 agrandie), meubles posés sur une case entière, quarts de tour seulement
- [x] Objectif de départ juste (plus de « plan dans le sac » avant de l'avoir) ; Praline ne répète plus sa demande ; « Je m'en occupe » ne donne plus d'amitié à l'infini
- [x] Rochers moins rentables (or plus rare, rocher à Poufs 15 500 par jour au lieu de 31 700) ; la pelle et la hache expliquent quand elles ne font rien
- [x] Touches relâchées en quittant la fenêtre ; limites du jour remises à zéro à minuit ; bêtes de nuit qui partent au matin ; île TEST remise à zéro à chaque version ; sauvegarde à la fermeture
- [x] Plus de fausse pente bloquante quand aucune falaise n'est visible
- [x] Caché derrière un bâtiment ou un arbre : silhouette crème du personnage visible à travers (le décor ne devient pas transparent) — attendre son avis
- [ ] Ponts, rampes, échelles calés sur la grille → tâche construction (PR 1)
- [x] Jeu à deux hors de Claude : connexion directe entre les deux ordinateurs avec un code (téléphone, appli Joueurs) — branche claude/project-thread-ye4wx6, voir JOUER_A_DEUX.md
- [x] Coffres et meubles d'une maison modifiés en même temps à deux : plus de perte ni de doublon (testé à deux navigateurs)
- [ ] Échelles posées non gardées ; pont impossible à retirer ; ménage du code mort ; poids du dépôt (HTML de 36 Mo à chaque version)
## 21/12 (absence d'1 h) — modèles 3D ratés
- [x] Récoltes du potager refaites en vraie 3D, d'après le vrai légume dans un style cosy : fraise, melon, pastèque, aubergine, poivron, radis, betterave, courgette, blé, myrtille, carotte, navet, chou, canne à sucre (chou et canne étaient un cube bleu). Planche planches/Recoltes-avant-apres.jpg — attendre son avis
- [x] Potager mûr : les nouveaux modèles apparaissent dans la parcelle (fraise, melon, pastèque, courgette, radis, betterave, chou)
- [ ] À vérifier en jouant : récolte réelle au potager et objets dans la main
- [ ] Piste suivante : d'autres objets encore simples (graines en sachet, minerais, argile, sac de Poufs) à refaire de la même façon
## 21/12 — modèles 3D ratés, 2e lot (objets du sac)
- [x] Pop-corn, biscuit, brochette grillée : avaient un cube bleu → vrais modèles
- [x] Citron et banane (boule rouge), fer et or (même pierre grise que la pierre), coquillages (même objet bleu), bois, argile, truffe, laine, pousse de bambou, pépite, pierre refaits. Planche planches/Objets-sac-avant-apres.jpg — attendre son avis
- [ ] À vérifier en jouant : objets dans le sac et dans la main
- [x] Ticket, cadeau, cristal de glace, flocon, champignons, sachets de graines, pousse dorée refaits (3e lot, planche planches/Lot3-avant-apres.jpg) — attendre son avis
- [x] Décos les plus faibles refaites : haie, haie d'angle, clôture, poubelle, coffre, pas japonais (planche planches/Decos-avant-apres.jpg) — attendre son avis
- [x] Lampe de chevet, tabouret, portillon, sac de Poufs refaits (4e lot, planches/Lot4-apres.jpg) — à vérifier : s'asseoir sur le tabouret
- [x] Créatures refaites : poulpe, méduse, écrevisse, anguille, axolotl, espadon, poisson-globe, poisson-lune (planches/Creatures-avant-apres.jpg) — à vérifier : nage dans l'aquarium
- [x] Outils en main revus : déjà détaillés, gardés
- [ ] Signalé par la critique visuelle des bots : tentes du camping (simples pyramides), neige en taches blanches « autocollant »
- [x] Tentes du camping (accueil) : pyramides → vraies petites tentes canadiennes (toile, faîtière, rabats roulés, haubans, piquets). Neige : plus de taches blanches « autocollant », neige poudrée aux bords fondus (planches/Tentes-neige-avant-apres.jpg) — à vérifier en jouant : la neige en hiver sur une vraie partie
- [x] BUG : attraper le papillon « Citron » donnait un citron (fruit) dans le sac, car les deux avaient le même identifiant. Corrigé (papillon_citron), anciennes sauvegardes converties — à vérifier en jouant : attraper un Citron et le donner au musée
- [x] Bernard-l'ermite (normal et rose) : coquille en cornet → vraie coquille en spirale (planches/Bernard-avant-apres.jpg). Autres insectes revus : corrects, gardés
- [x] Fleurs rares : rose bleue, tulipe noire et lys doré étaient la même marguerite → vraie rose, vraie tulipe, vrai lys (planches/Fleurs-rares-avant-apres.jpg). Fleurs simples (rose, jaune, blanche) gardées
- [x] Trous à fossiles : « croix marron » plate → petit tas de terre retournée avec fissure irrégulière, mottes et caillou (planches/Trou-fossile-avant-apres.jpg) — à vérifier en jouant : bien visible sur l'herbe
- [ ] Nuit du 21/12 : revue exigeante de tous les autres modèles (bâtiments, habitants, poissons, insectes, outils en main, végétation hors arbres) et refonte de ce qui peut être mieux

## Message du 21/12 (4 h 22 et 4 h 26) — animations des personnages (tâche « Animer les personnages et la plongée »)
- [x] Animations bien plus belles, très fluides (« smooth »), qui passent parfaitement dans le jeu, sans être longues. (21/12 : module `game/src/actors/animPersos.ts` ; plus aucun saut de pose, voir JOURNAL)
- [x] Montrer les animations en GIF (pas 4 images fixes). (21/12 : GIF filmés image par image dans le jeu)
- [x] Parler aux habitants : gestes, réactions selon l'humeur, se tourner l'un vers l'autre en douceur.
- [x] Plongée et nage : vraie nage (crawl / surplace), plongée tête la première, bulles, éclaboussures, on s'ébroue.
- [x] Tenue de plongée : palmes et tuba, petite pirouette quand on la met / l'enlève.
- [x] S'asseoir / s'allonger : on se pose en douceur ; assis on balance les jambes ; allongé on s'endort (Z).
- [x] Entrer / sortir des bâtiments : on avance vers la porte, on regarde autour en arrivant, on s'étire dehors.
- [x] Petits gestes quand on attend (regarder autour, s'étirer, taper du pied, bâiller la nuit…), saluer / sauter / dire non refaits.
- [ ] À confirmer en jouant sur son PC (vitesse réelle, partie à deux : l'autre joueur voit la plongée).
- [ ] Pistes suivantes : animations des habitants entre eux (ils se parlent, s'assoient sur les bancs), manger un fruit, ouvrir les portes pour de vrai (modèles 3D à porte mobile).
## Message du 21/12 5h22 — animations à refaire en beaucoup mieux
- [x] Montrer des GIF fluides de chaque animation (pas 4 images fixes)
- [x] Animer TOUS les outils (filet, arrosoir, canne à pêche en plus)
- [x] Gestes adaptés à l'outil tenu en main (prise à deux mains, bonne position de la lame, du fer, de la fourche)
- [x] Animations très belles, lisses (smooth), qui s'enchaînent parfaitement dans le jeu, sans être longues
## Message du 21/12 (5 h 26) — « améliore tout » : partie aéroport
- [x] Aéroport : on n'arrivait parfois pas à entrer en poussant contre la porte (porte décalée par rapport au centre du ponton + compteur remis à zéro par une image lente)
- [x] Aéroport : jardinières de la façade traversables → solides
- [x] Aéroport : banc de droite qui rentrait dans la jardinière → bancs décalés
- [x] Aéroport : panneau « Embarquement » au milieu du passage et traversable → déplacé à côté du ponton, solide ; pointillés qui mènent maintenant au ponton
- [x] Aéroport : tabourets du bar : on s'asseyait DANS le tabouret → assis dessus
- [x] Voyages : Capitaine Plume flottait au-dessus de l'eau à côté du ponton de l'île visitée → sur la plage
- [x] Voyages : partir en étant assis·e / en nageant / en déco laissait l'état en cours → remis à zéro au départ
- [x] Sortie d'un bâtiment : si devant la porte il n'y a pas de sol, on ressort à l'endroit sûr le plus proche (bot coincé dans l'eau sur l'île « bambou »)
- [x] Aéroport : horloge murale = pendule de table collée au mur (pied visible) → vraie horloge murale ronde dont les aiguilles suivent l'heure du jeu (même horloge à la mairie). (vérifié en capture)

## 21/12 (6 h) — jouer à deux sur deux ordinateurs (fil « Rendre le jeu jouable à deux »)
- [x] Connexion directe entre les deux PC avec un code d'île, sans serveur à gérer (téléphone → Joueurs → « Ouvrir mon île » / « Rejoindre »)
- [x] L'île vit chez celle qui l'ouvre ; l'invitée garde à part ce qu'elle gagne chez l'amie, sa propre île n'est pas touchée
- [x] Coffres : dépôt et retrait tranchés par l'île de l'hôte (aucun objet perdu ni dupliqué)
- [x] Meubles d'une maison et rampes : on envoie ce qui a changé, pas toute la liste (deux joueuses qui bougent un meuble en même temps ne s'effacent plus)
- [x] Reconnexion automatique si la connexion coupe ; ce qui est fait pendant la coupure est renvoyé
- [x] Hors de Claude, l'identifiant de la joueuse ne change plus à chaque chargement (avant, sa maison n'était plus « à elle » après rechargement)
- [ ] À essayer pour de vrai sur deux PC avec internet (testé seulement avec deux navigateurs sur la même machine)
- [ ] La partie jouée dans Claude ne se retrouve pas dans le fichier ouvert hors de Claude (stockage différent) : ajouter un export / import de sauvegarde si elle le veut
- [ ] Plus tard (mis de côté) : proposition « île vivante / métiers » (conception/proposition_ile_vivante_multijoueur.md du projet)

## 21/12 (nuit) — construction : demandes de la nuit (fil « Ajouter l'aperçu des plans de construction »)
- [x] Aperçu de construction vraiment beau (cases lumineuses sur la grille, bleu/rouge, fondu, glisse, bordures de rampe).
- [x] Tourner un plan sur téléphone (bouton « Tourner »).
- [x] Pouvoir retirer un pont (X près du pont, le kit est rendu).
- [x] Les échelles posées restent (sauvegardées, X pour les reprendre).
- [ ] À vérifier par la créatrice sur téléphone.

## 21/12 (matin) — mode aménagement (demande de la nuit : « perfectionner tout le mode aménagement »)
- [x] Aperçu bleu sur les cases, glisse, quart de tour animé, refus rouge avec la raison.
- [x] Refus : non de la tête + son. Sons pour prendre, poser, tourner.
- [x] Échap remet l'objet à sa place ; bouton Tourner aussi pour les meubles (téléphone).
- [x] Meubles d'intérieur : aperçu avant de poser, plus de chevauchement (sauf tapis).
- [ ] À essayer par la créatrice (dehors, dans la maison, sur téléphone).
## Message du 21/12 6h36 — tout perfectionner pendant la nuit (animations)
- [x] Critique sévère des GIF : hache peu lisible, arrosoir trop bas (le bec entrait dans le sol), eau qui coulait avant que l'arrosoir soit penché, lame et pieds dessinés en « fantôme crème » sous l'herbe, objets ramassés qui disparaissaient d'un coup, sons joués avant le choc
- [x] Impacts : élan avec anticipation, coup qui accélère, petit arrêt au choc, caméra qui tremble un peu, étincelles sur la pierre
- [x] Sons refaits et calés sur le choc (bois, terre, pierre, élastique, eau, filet, chute d'arbre)
- [x] Ramassage : l'objet saute dans les bras avec un petit son qui monte quand on en ramasse plusieurs
- [x] Filet : l'insecte est cueilli par le filet ; arrosoir : sol mouillé qui sèche
- [x] Canne : le bouchon part du bout de la canne, vole en arc et plonge (éclaboussure, rond dans l'eau) ; la ligne part du bout de la canne
- [ ] À juger en vrai sur PC : volume des sons, force du tremblement de caméra

- [x] (à valider) Icônes d'objets plus « dessin » : rendu en aplats + contour coloré (elle trouvait les icônes peintes encore trop réalistes).
- [x] Bots : ramassage par-dessus le menu F, heure du téléphone différente, noms trop longs dans la roue, 3 plans avec la même icône.
- [x] (à valider) Même style pour la roue des outils, le téléphone, les gestes, la création du personnage et le choix de l'île.
- [x] Plus aucun emoji affiché (gestes, Paysage, alertes, dialogues, drapeaux).
- [x] Choix de l'île : 4 îles sur 6 écrasées en petits carrés (corrigé, grille 3 × 2).

## 21/12 (midi) — critique visuelle des bots, série 3 (bots/rapports/2026-12-21-serie3/visuel/CRITIQUE_VISUELLE.md)
- [x] On ne voit pas son personnage à l'arrivée sur l'île TEST : un toit énorme le cache. Plus généralement, bâtiments et arbres le cachent. (21/12 : la caméra monte et se rapproche quand un toit ou un feuillage est entre elle et le personnage, sans transparence ; vérifié en capture devant le musée et derrière la mairie)
- [x] Caméra derrière l'épaule (V) dans les murs. (21/12 : elle se rapproche devant le mur, ou passe au-dessus de la tête si on est collé au mur ; vérifié en capture)
- [x] Notifications de ramassage écrites par-dessus le menu F. (21/12 : corrigé en parallèle sur main, theme-ile.css)
- [x] Heure du téléphone différente de l'horloge du jeu. (21/12 : corrigé en parallèle sur main)
- [x] Grande bande noire en bas de l'écran à l'entrée des intérieurs. (21/12 : muret coupé, herbe et chemin de dalles devant la porte ; vérifié maison, mairie, boutique. Musée et aéroport non vérifiés)
- [x] Maison du joueur vide (fenêtres, rideaux, lampe, tapis, lit de départ…) : pièce chaleureuse (PR 27) et 21 meubles de départ (PR 68).
- [ ] Tentes du camping en pyramides plates
- [ ] Neige en taches blanches « autocollant »
- [ ] Trous à fossiles en croix marron
- [x] Entrée du musée = rectangle noir : revérifié le 22/12, portes en bois visibles.
- [ ] Toits vus de près = grands aplats
- [x] Roue des outils (noms longs) et 3 plans avec la même icône : faits sur main.
- [ ] Herbe à rayures ; accueil du musée caché ; boutique (socles, étiquettes) ; tapis de la mairie plat ; lumière jour/crépuscule/nuit à revérifier
## Message du 21/12 (5 h 36) — perfectionner les animations, être critique comme un vrai joueur
- [x] Marche et course : rebond, écrasement au pas, dandinement, penché en avant en courant, élan au départ et à l'arrêt, on se penche dans les virages, poussière en courant.
- [x] Regard vivant : la tête suit les personnages proches (joueur ↔ habitants).
- [x] Habitants : saluent le joueur et se saluent entre eux en se croisant ; vont parfois s'asseoir sur un banc proche de chez eux (chemin libre seulement). (banc : pas filmé, les bancs de l'île TEST sont entourés d'obstacles)
- [x] Saisons : grelotter et souffler dans ses mains (buée) en hiver, s'éventer en été, humer l'air au printemps.
- [x] Lit : on s'allonge en douceur, on s'endort, « Z » plus visibles (filmé chez Mochi).
- [ ] Critique restante (à faire) : jambes peu visibles sous les robes ; pas de coudes (bras d'un bloc) ; habitants sans recherche de chemin (marchent tout droit).


## Message du 22/12 (1 h) — caméra
- [x] « La caméra est mal gérée, elle bloque mes mouvements de caméra à cause des nombreux obstacles. » (22/12 : les arbres ne déplacent plus la caméra ; dès qu'elle tourne ou zoome, l'aide s'efface et ne revient que 2,5 s après ; aide plus douce et limitée ; caméra V : se rapproche seulement devant un mur de bâtiment, sans changer d'angle ni passer au-dessus de la tête. À juger en jouant)
- [x] « Dans la boutique (et sûrement tous les bâtiments), quand je monte en haut de l'écran, les modèles 3D en bas de l'écran disparaissent petit à petit et sont coupés. » (22/12 : la caméra coupait tout ce qui était à plus de 2,55 m devant le personnage, pour cacher les murs. Maintenant rien n'est coupé, seuls les murs du côté de la caméra sont cachés. Vérifié en captures : boutique, aéroport, mairie, camping, maison ; le musée a sa propre caméra et n'était pas touché)
## Message du 22/12 1h04 — « le jeu bugue énormément, les animations ne sont pas assez bien faites, les objets en main pas beaux »
- [x] Gestes testés en jouant pour de vrai (clavier, caméra du jeu) : la caméra est presque au-dessus, la grosse tête cachait la hache levée au-dessus de l'épaule
- [x] Hache refaite en grand balayage horizontal (élan sur le côté, coup dans le tronc), lisible de haut
- [x] Pelle, filet vérifiés en caméra du jeu : lame, trou et coup de filet bien visibles ; retour à la marche sans à-coup
- [ ] Modèles des outils en main : refaits dans le fil « Refaire les modèles 3D ratés » (les gestes s'adaptent tout seuls à la forme du modèle)
- [ ] Bugs généraux du jeu : autres fils (bots, intégrateur)

## Message du 22/12 1h19 — un outil à la fois, en commençant par la pelle (une animation par surface)
- [x] Pelle : la surface touchée est reconnue (terre/herbe, sable, neige, chemin posé, eau, souche, arbre, caillou, mur)
- [x] Terre : mottes + brins d'herbe, croc sourd ; sable : grains clairs, souffle, trou couleur sable ; neige : poudre blanche, crissement
- [x] Chemin posé : la lame racle, éclats de la couleur du sol ; mur : rebond, poussière, toc mat ; arbre : tronc qui tremble, feuilles, toc de bois ; caillou : étincelles, tintement ; eau : « non » de la tête
- [x] Fossile : l'objet sort du trou en tournant (terre et étincelles) et vole jusqu'aux mains
- [x] Nouveau modèle de pelle (autre fil) : vérifier les gestes avec la prise au milieu du manche, GIF dans le vrai jeu
## Décor de l'île (22/12) — un élément à la fois, « digne d'un AAA »
- [ ] En pause (23/12) : printemps, été, automne au niveau de l'hiver (pétales, prés fleuris, tapis de feuilles, lumière du soir). Presque fini : reste la marche en jeu et la mesure de fluidité. Travail gardé dans les fichiers du projet : decor/saisons/trois-saisons.patch (`git apply -3` après la fusion de la PR 159)
- [x] 23/12 : vagues sur le sable, courant des rivières, remous des cascades ; grands repères sur les six îles de voyage (à valider en jouant)
- [x] 23/12 deuxième passe : toit du musée, nuit, herbe, sable, neige, chemins, falaises (à valider)
- [x] 23/12 deuxième passe : toits et murs des bâtiments (à valider)
- [x] 23/12 deuxième passe : petits oiseaux au sol (à valider)
- [x] 23/12 deuxième passe : habitants plus souvent visibles à l'écran
- [x] 8.3 : poissons, insectes, faune marine et fossiles refaits espèce par espèce (planches Creatures-*.jpg), à valider par la créatrice
- [x] (à valider) Aéroport vu de dehors : toit, verrière, tour, hydravion, ponton (7.5).
- [x] (à valider) Objets d'extérieur refaits : jardin, clôtures, tentes, ponts, panneaux, manèges (8.5).
- [x] (à valider) Dresser aussi les tables à l'intérieur des maisons, et manger assis sur une chaise.
- [x] (à valider) 8.8 : papiers peints, parquets, pierre et tapis refaits, visibles dès qu'on les choisit au catalogue.
- [x] (à valider) Les 18 plats cuisinés ont leur modèle 3D (avant : un cube bleu).
Méthode demandée : planche → modèle → intégration → vérification en jeu, puis élément suivant.
- [x] (à valider) Lumière, ciel, falaises, herbe, eau, neige, murs de côté et toits (planches/Decor-1-*.jpg)
- [x] (à valider) Vent dans les feuillages, fleurs, buissons et herbes ; halos de lumière la nuit sous les lampes et devant les portes
- [x] (à valider) Fleurs (8 espèces) et mauvaises herbes (4) remodelées (planches/Decor-2-fleurs.jpg)
- [x] (à valider) Berges des rivières et étangs : bords lisses
- [x] Buissons : gardés tels quels (elle les aime)
- [x] (à valider) Lune à sa vraie phase, fumée des cheminées, mouettes au loin, pétales / graines / feuilles au vent (planches/Decor-8-vie-portes.jpg)
- [x] (à valider) Quatre saisons au même niveau ; 4 îles de départ et 6 îles de voyage regardées (falaises, eau)
- [x] (à valider) Cascades : vraie écume, brume, bon sens vers la mer ; îles de voyage plus fournies (planches/Decor-9-cascades-iles.jpg)
- [x] (à valider) Maisons des habitants : dix façades différentes, enseigne, objets et boîte aux lettres (planches/Decor-10-maisons-habitants.jpg)
- [x] (à valider) Crépuscule rose et or, nuit bleue lisible, vraies lueurs chaudes autour de chaque lampe, porte et fenêtre (planches/Decor-11-soir-nuit.jpg)
- [ ] Mesurer la fluidité sur une vraie carte graphique
- [x] (à valider) Sol moins vide : trèfles, pâquerettes, pétales, feuilles d'automne
- [x] (à valider) Rochers et souches
- [x] (à valider) Façades de tous les côtés : mairie, boutique, musée, maisons, aéroport
- [x] (à valider) Camping : chalet de rondins (réception), arche, clôture de corde (planches/Decor-6-camping.jpg)
- [x] Embouchure des rivières : carré blanc et ligne nette dans l'eau retirés
- [x] (à valider) Pluie, neige qui tombe, arc-en-ciel, sol mouillé (planches/Decor-5-meteo.jpg)
- [ ] Météo : sons de pluie (fil des sons, lire window.__pluie / window.__neige), habitants sous la pluie (parapluies)
- [x] (à valider) Escaliers de pierre, échelles, clôtures de bois et bords des chemins refaits (planches/Decor-7-escaliers-chemins.jpg) ; ponts de pierre gardés tels quels
- [x] (à valider) Squelette de cerf de la place refait
- [x] Traits blancs sur le ponton de l'aéroport (trouvés par les bots) : retirés
## Message du 22/12 (1 h) — caméra
- [x] « La caméra est mal gérée, elle bloque mes mouvements de caméra à cause des nombreux obstacles. » (22/12 : les arbres ne déplacent plus la caméra ; dès qu'elle tourne ou zoome, l'aide s'efface et ne revient que 2,5 s après ; aide plus douce et limitée ; caméra V : se rapproche seulement devant un mur de bâtiment, sans changer d'angle ni passer au-dessus de la tête. À juger en jouant)
- [x] « Dans la boutique (et sûrement tous les bâtiments), quand je monte en haut de l'écran, les modèles 3D en bas de l'écran disparaissent petit à petit et sont coupés. » (22/12 : la caméra coupait tout ce qui était à plus de 2,55 m devant le personnage, pour cacher les murs. Maintenant rien n'est coupé, seuls les murs du côté de la caméra sont cachés. Vérifié en captures : boutique, aéroport, mairie, camping, maison ; le musée a sa propre caméra et n'était pas touché)

## Message du 22/12 1 h (dialogues)
- [ ] « Le dialogue fait crash le jeu » : plantage exact pas reproduit, attendre sa confirmation sur la nouvelle version
- [x] Téléphone, sac, roue ou gestes ouverts pendant un dialogue : le jeu restait bloqué
- [x] Échap ferme ou passe un dialogue
- [x] Sauvegarde incomplète : parler à un habitant plantait
## Message du 22/12 minuit — 5 captures de référence (« exactement ça et même mieux », « terminé »)
- [x] Écran de jeu presque vide : heure et date en blanc sans panneau, petite carte rectangulaire (en bas à droite).
- [x] Téléphone : grand rectangle crème, applis en carrés de couleur avec pictogrammes à plat.
- [x] Fabrication : grille d'objets + fiche avec ingrédients.
- [x] (à valider) Objectifs façon cartes à tampons (appli Objectifs).
- [x] Sac : bulle crème souple, objets sans cases, ronds pour les places vides.
- [ ] À juger par la créatrice : carte en bas à droite (avant elle aimait la ronde en bas à gauche).
## 22/12 — citrons minuscules en tombant (message du 22/12 0 h 13)
- [x] Les citrons qui tombent de l'arbre faisaient 3 cm au sol. Corrigé : même taille que les autres fruits (planches/Citron-tombe-avant-apres.jpg)
- [x] Tailles des objets refaits (sac, sol, main) alignées sur les anciens objets : melon, chou, coquillages, minerais… n'ont plus l'air minuscules
- [ ] À vérifier en jouant : secouer un citronnier, ramasser, poser au sol
- [ ] Crash des dialogues : étudié dans un autre fil (PR 30 = simple protection, pas la cause).
- [ ] À juger par la créatrice : carte en bas à droite (avant elle aimait la ronde en bas à gauche).

## Message du 22/12 0h20 — « pas suffisant, vraiment mauvais », niveau AAA
- [ ] Interface : un écran à la fois, fini et comparé côte à côte à sa référence avant le suivant : sac (bulle libre au-dessus du perso, gros objets, rangées courbes, jeu non flouté), puis téléphone (9 grandes applis pleines, nom de l'appli choisie en haut, appli qui grossit), puis établi (vrais motifs, onglets, marques), puis objectifs.
- [ ] Interface vivante : animations d'ouverture, survol, sélection, sons.
- [ ] Outils un par un, en commençant par la pelle : planche de référence, modèle 3D, tenue en main, animations par surface (terre, sable, mur, arbre, cailloux…). Jeu « comme ACNH surtout, un peu Minecraft, Palia, Dinkum ».
- [ ] Bots : trouver beaucoup plus de choses à améliorer, vraiment tout.

## Message du 22/12 (1 h 22) — « un style plus cozy et vivant qui donne envie », analyse des jeux de référence
Analyse faite ; règles pour tous les fils : `conception/REGLES_COSY.md`. Ce qui en sort, dans l'ordre :
- [x] Analyse complète d'Animal Crossing New Horizons, Minecraft, Palia, Dinkum, comparée à notre jeu
- [ ] 1. Pelle : une réponse (geste, effet, son) par matière : terre, herbe, sable, neige, chemin, mur, arbre, caillou (fils modèles et animations)
- [ ] 2. Bruits de pas selon le sol ; ambiance : vagues, rivière, vent, oiseaux le jour, grillons la nuit
- [ ] 3. Vent dans les feuillages, l'herbe et les fleurs ; feuilles qui volent ; pluie douce et arc-en-ciel
- [ ] 4. Nuit plus chaude : flaques de lumière sous les lanternes et devant les fenêtres ; soir rose et or
- [ ] 5. Sol moins vide (touffes, petites fleurs, coquillages, bords de chemin) ; neige qui ne fait plus de taches
- [ ] 6. Caméra par défaut plus basse et plus proche : comparaison avant/après à lui montrer
- [ ] 7. Autres outils, un par un, avec la même méthode que la pelle
- [ ] 8. Habitants : une passion visible chacun, emploi du temps, souvenirs, au moins 30 phrases propres (3 aujourd'hui)
- [ ] 9. Fabriquer depuis les coffres et plusieurs objets à la fois
- [ ] 10. Premier métier d'habitant avec un étal, puis prix qui bougent doucement
- [ ] Musique : variantes matin, jour, soir, nuit
- [ ] Interface (vu en capture après la PR 33) : bouton Outils par-dessus l'heure et bouton F par-dessus la carte, à vérifier

## Message du 22/12 (1 h 34) : ne pas s'arrêter avant l'« accès anticipé »
- [x] Feuille de route complète, dans l'ordre, avec un critère de fin pour chaque élément : conception/FEUILLE_DE_ROUTE.md
- [ ] Dérouler la feuille de route, un élément à la fois par fil, et refaire même ce qui était déjà fait s'il n'est pas au niveau
- [ ] Décor vide autour des bâtiments quand on est dedans (étape 7)
- [ ] Qualité « AAA », visuel digne d'un prix du meilleur design : c'est la porte de sortie de la feuille de route

## 22/12 (1 h 20) — caméra plus basse (références de jeux d'île cosy, REGLES_COSY.md)
- [x] Vue par défaut plus basse et plus proche, derrière le personnage, avec l'horizon (au lieu de presque à la verticale). L'ancienne vue haute reste dans le cycle de la touche V (normale → haute → épaule → première personne). La caméra ne passe jamais sous une colline. Captures avant/après : /mnt/project-files/camera/. (À juger en jouant ; molette = zoom, glisser = tourner, comme avant)

## Habitants vivants (22/12) — feuille de route 6.7 à 6.11 (fil « Rendre les habitants vivants »)
- [x] 6.7 Modèles des 10 habitants, du personnel, des visiteurs, marchands, campeurs et du pilote refaits d'après la planche 12 (26 personnages, même niveau).
- [x] 6.8 Déplacements : ils cherchent leur chemin, contournent les obstacles et les gens, passent les ponts, préfèrent les chemins posés.
- [x] 6.9 Vie quotidienne : matin, midi, soir, nuit ; 14 occupations, goûts et heures de lever propres à chacun.
- [x] 6.10 Paroles : 51 ou 52 phrases propres à chacun des 10 habitants, liées à l'heure, la météo, la saison, ce qu'ils font et ce qu'on a fait ; jamais deux fois la même dans une journée.
- [x] 6.11 Amitié : une petite demande par jour et par habitant (objet, mot à porter, objet égaré), un cadeau par jour avec goûts à découvrir, lettres, souvenirs, anniversaires fêtés sur l'île (applis « Habitants » et « Courrier »).
- [ ] À régler plus tard : une journée du jeu dure 6 h réelles, alors que la description du projet dit 60 min (choix de la créatrice).
- [ ] Non vérifié : amitié en jeu à deux, île avec les 10 habitants à la fois, fluidité sur une vraie carte graphique.
- À voir (6.5 / 6.12) : le personnage joueur garde l'ancien style à grosse tête, il jure un peu à côté des nouveaux habitants.
- À décider : une journée du jeu dure 6 h réelles dans `core/clock.ts` (now / 360000) alors que CONTEXTE_PROJET.md dit 60 min. Pas modifié.

## 22/12 (6 h) — caméra, trouvailles des bots
- [x] Vue V (derrière l'épaule) collée au personnage devant la mairie et qui saute : la caméra ne tient plus compte que des murs et toits (plus des jardinières, lanternes, perrons), et se rapproche en douceur. Elle reste proche quand un vrai mur est juste derrière, c'est normal.
- [x] Silhouette blanche trop fréquente (feuillage, aéroport sans rien devant) : elle n'apparaît plus que si un bâtiment cache vraiment le personnage (vrai lancer de rayon). Vérifié : arbre devant = non, devant l'aéroport = non, derrière la mairie = oui.
- [x] Vide noir dans les coins de pièce : réglé par le fil « Remplir le vide autour des intérieurs » (PR 45, jardin autour des intérieurs).
## Sons de l'île (22/12, étape 2 de la feuille de route)
- [x] 2.1 Bruits de pas selon le sol — à juger à l'oreille par la créatrice (les pas demandent la branche des animations de personnages)
- [x] 2.2 Ambiance : mer, vagues, rivière, cascade, vent, oiseaux le jour, grillons la nuit — à juger à l'oreille
- [x] Bruit de porte (il était muet)
- [x] 2.3 Musiques : variante matin, jour, soir, nuit par saison, plus boutique, musée, mairie, aéroport — à juger à l'oreille
- [x] 2.4 Boutons, fenêtres et gestes qui étaient muets (saut, s'asseoir, saluer, nager…)
- [x] 2.4 suite : horloge, fontaines, ruches, cuisine, pop-corn, manège, grande roue, distributeur, frigo, aquariums du musée, feu de l'accueil du camping
- [ ] Radio, piano et instruments : leur donner un son quand leurs modèles existeront (8.7)
- [ ] Recherche des actions encore muettes par les bots
- [x] 2.5 Petites voix des habitants par personnalité — à juger à l'oreille
- [ ] 2.6 Réglages séparés : musique, ambiance et bruitages sont faits ; volumes à juger par la créatrice
- [x] Pluie : le son suit la météo de l'île (essai avec window.__meteo = 'pluie')

## 22/12 — feuille de route 9.1
- [x] Objectif du moment affiché (court), flèche vers Mme Brindille quand il faut lui parler.
- [ ] Vérifier sur une vraie partie neuve de bout en bout.
## 22/12 (6 h) — stabilité (feuille de route, étape 0)
- [x] Gels en entrant dans les bâtiments : Rosalie 5,7 s → 0,02 s, aéroport, boutique (0.2)
- [x] Changer d'outil en pleine action : 292 essais au hasard sans erreur (0.7)
- [ ] Musée : 0,3 à 0,6 s de préparation, cachée par l'écran noir (à alléger si ça se sent)
- [ ] 30 minutes de jeu d'affilée sans arrêt de plus d'une demi-seconde, à mesurer sur un vrai PC
## 22/12 — outils un par un (message du 22/12 0 h 19) : 1. la pelle
- [x] Planche du modèle (planches/Pelle-1-planche.png) puis modèle 3D (style vert sauge, bois, or, fleur, liane) et prise en main : portée par le milieu du manche, lame devant (planches/Pelle-avant-apres.jpg)
- [ ] Animations de la pelle sur chaque sol (terre, sable, neige, chemin, mur, arbre, caillou, eau) : fil « Animer les outils et les récoltes »
- [ ] Ensuite : hache, filet, canne, arrosoir, lance-pierre, échelle, perche, un par un
- [ ] Trouvailles des bots à vérifier : outils dans la tête, tailles (coquillages, ammonite, graines, branche, buisson, sac de Poufs), objets enfoncés (tentes, feu de veillée, grande roue, distributeur, clôture de corde)
## 22/12 — feuille de route 9.2
- [x] Aménagement revérifié avec la caméra basse : objet porté visible à travers le perso, anneau et cases plus dessinés par-dessus les objets.
## 22/12 — feuille de route 9.3
- [x] Fabriquer avec ce qu'il y a dans les coffres, plusieurs à la fois (− / + / Max).
- [x] Collisions : murs invisibles du musée et du camping retirés, meubles bloquants là où on les voit (0.3)
- [x] Objets qui flottent : boutique, aéroport, camping, ponts, étal de miel (0.4)
- [x] Personnage jamais apparu, impossible de bouger, dans les deux versions (signalé le 23/12 à 1 h 27) : réparé, test de démarrage ajouté
- [x] Panneaux de l'aéroport, tablette de la mairie, porte-parapluies de la boutique (contrôle du 22/12 au soir)
- [x] Objets tombés : posés au ras du sol d'après leur vraie forme (brochette, fleurs, graines, navet flottaient ; flocon et fleurs enfoncés) (445 objets mesurés, 22/12)
- [x] Même taille dans l'arbre, au sol et en main ; insectes plus grands (0.5)
- [x] Bête posée au sol qui devenait un cube bleu
- [x] Aucune fausse pente ; une seule plante par case ; carré mal peint en haut des falaises (0.6)
## Message du 22/12 (1 h 04 à 1 h 34) — « le jeu bugue énormément, les animations ne sont pas assez bien faites » (fil « Animer les personnages et la plongée », feuille de route 6.1 à 6.6)
- [x] Vérifier si mes enveloppes talkTo / UI.next peuvent causer le crash des dialogues : 6 habitants, toutes les répliques et choix, Échap pendant la frappe : aucune erreur (info envoyée au fil du crash).
- [x] Mesurer les saccades image par image (détecteur 60 images/s : animations/films_persos/saccades.mjs) : 13 trouvées au départ.
- [x] Saccade à l'arrêt et en passant de la marche à la course (le corps se penchait d'un coup).
- [x] S'asseoir face au banc : demi-tour instantané (les mains sautaient de 40 cm). Se lever, fin de dialogue : rotation d'un coup. Tout lissé.
- [x] Fin de l'entrée dans un bâtiment : jambes figées d'un coup à 0,75 s.
- [x] Écouter un habitant : pose des mains qui clignotait à chaque choix de réponse.
- [x] 6.1 Pas adaptés au sol : herbe, sable sec, sable mouillé, neige, terre, gravier, pierre, bois (ponts, planches, intérieurs), eau peu profonde. Traces de pattes (sable, neige, terre), poussière, mottes de neige, brins d'herbe, éclaboussures et ronds dans l'eau, bruit de pas. Genoux plus hauts dans l'eau et la neige.
- [x] 6.1 Rebond de la démarche inversé : on descend quand le pied se pose et on remonte au passage (avant : effet « flottant »).
- [x] Particules : plus de matériaux jetés (chaque nouvelle particule recompilait le shader = petit gel).
- [x] Bruits de pas accordés avec le fil « Donner vie au son de l'île » : événement « pas » et window.__sonPas.
- [x] 6.3 Portes : le battant pivote vraiment sur ses charnières quand on s'en approche ou qu'on entre/sort, avec un fond chaud derrière (maisons, mairie double porte, boutique double porte vitrée).
- [x] (à valider) 6.3 Portes du musée, de l'aéroport (doubles) et de la réception du camping : battants séparés, elles s'ouvrent comme les autres.
- [x] 6.5 Robe : ourlet remonté, on voit les jambes marcher ; la jupe se balance et s'envole un peu en courant.
- [x] 6.5 Coudes : chaque bras devient un maillage à deux os (épaule, coude), la main et l'outil suivent l'avant-bras. Coudes pliés en courant (bras qui pompent), un peu en marchant, assis, en mangeant, en saluant ; tendus pendant les gestes d'outils.
- [x] 6.6 Manger : il n'y avait aucune animation. On porte l'aliment à la bouche à deux mains, trois bouchées (il rétrécit), miettes, cœur, petite tape sur le ventre.
- [x] 6.6 Émotions lisibles de loin : bulle dessinée au-dessus de la tête (surpris « ! », joyeux note de musique, triste traits bleus et goutte, fâché veine rouge, amoureux cœurs, endormi « Z ») + coudes selon l'humeur. Montrer un objet : bras tendus (inchangé).
- [x] 6.4 Nage et plongée : aucune saccade mesurée à 60 images/s ; la plongée de l'autre joueur passe par l'action 'dive' (déjà relayée).
- [ ] Tapis à l'intérieur (sol 'tapis' pour le son des pas) : quand le fil du son aura sa détection.
## 22/12 — tailles des objets (trouvailles des bots)
- [x] Objets ramassés de tailles incohérentes : ammonite 17 cm, framboise 19 cm, branche 84 cm, ruche 80 cm, crevette 79 cm, buisson 1,35 m (plus grand que le personnage). Corrigé : fourchette de taille par famille (planches/Tailles-objets-avant-apres.jpg)
- [x] Objets enfoncés dans le sol (tentes, feu de veillée, grande roue, distributeur, clôture de corde) : vérifié, NON reproduit. Mesuré sur les 148 objets à poser : seuls ces objets descendent de 3 à 6 cm sous le sol, et c'est voulu (pierres du feu à moitié enterrées, piquets de tente et de clôture plantés, socle de la grande roue). Posés en jeu, ils sont bien sur le sol (planches/Objets-poses-au-sol-verif.jpg). À revoir si la créatrice en voit un enfoncé : noter lequel et où.
- [ ] Outils qui traversent la tête (filet, hache trop petite) : traités outil par outil, après la pelle

### Étape 7 — pièces qui paraissent vides (22/12)
- [x] Boutique : grand tapis sous les nouveautés, chemin d'entrée, tapis sous les mannequins, lambris sur les côtés, 2 fenêtres, appliques, fanions le long des murs (rien au plafond), étal de fruits rond, cagettes de légumes avec prix à la craie, étagères murales garnies (bocaux, torchons, bougies, paniers), tableau noir « Bienvenue », banc et porte-parapluies. (vérifié en capture)
- [x] Jardin des intérieurs : les lampadaires n'avaient que leur tête (la caméra prenait leur poteau pour un mur et le cachait). (vérifié en capture)
- [x] Jardin des intérieurs : les arbres n'avaient que leur tronc ; tous les feuillages s'empilaient au milieu de la pièce (en mairie, un gros buisson cachait le bureau du maire). Cause : le vent des feuillages (vent.ts) ignorait la position de chaque arbre dessiné en série. (vérifié en capture)
- [x] Mairie, musée (accueil), aéroport, camping, maisons d'habitants : meublés (PR 61, 68).
## 22/12 — outils un par un : 2. la hache
- [x] Modèle 3D refait dans la famille de la pelle (bois verni, vert sauge, or, fleur crème, liane), fer agrandi pour se lire vu de haut (planches/Hache-avant-apres.jpg)
- [x] Prise en main : fer tourné de 45° autour du manche (essayé 0°, 45°, 90°, de profil, de face et de dos)
- [ ] Planche ChatGPT de la hache (fil « Créer les planches d'objets avec ChatGPT », quand le navigateur sera disponible) : adapter le modèle si besoin
- [ ] Animations de la hache par matière (arbre, souche, caillou, mur, sol) : fil « Animer les outils et les récoltes »
- [ ] Vu de face (personnage tourné vers la caméra), la hache reste peu visible : à revoir avec le geste de repos
## 22/12 — outils un par un : 3. le filet
- [x] Modèle 3D refait dans la famille de la pelle (cerceau vert sauge à perles dorées, ourlet, fourche dorée, fleur crème, poche en tulle qui pend) (planches/Filet-avant-apres.jpg)
- [x] Prise en main vérifiée en jeu de profil, de face et de dos : le manche ne traverse plus la tête au repos
- [ ] Animations du filet (attraper au sol, en l'air, sur un arbre, rater) : fil « Animer les outils et les récoltes »
- [x] Mairie : chemin d'entrée, coin d'attente (2 fauteuils, petite table, service à thé, tapis), présentoir à dépliants, boîte à idées, horloge, 2 photos encadrées, appliques. (vérifié en capture)
- [x] Musée, grand hall : cordons dorés le long du tapis rouge, ammonite sur colonne, banquette ronde avec plante, urne « Merci pour vos dons », plan du musée sur chevalet, présentoir à dépliants, 2 tableaux au fond. (vérifié en capture)
- [x] Aéroport : rose des vents au sol, chariot chargé de valises, pile de valises près de l'entrée, poteau indicateur des îles, 3 affiches de voyage, lambris sur les côtés. (vérifié en capture)
- [x] Camping, accueil : tapis à rayures, tas de bûches, sac à dos et duvets roulés, pagaies croisées au mur, appliques. Les 2 lanternes pendues au plafond sont retirées (règle : rien au plafond). (vérifié en capture)
- [x] Maisons d'habitants : chaque habitant a son coin à lui. Mochi : buffet de bonbons, gâteau, frigo. Balun : coin sieste avec coussins et ourson, lune et étoiles au mur. Caramel : coffre à jouets avec boîte à ressort, cadeaux. Praline : filet à papillons, cadres de papillons. Noisette : bureau d'étude avec globe, ammonite, tableau de formules. Rosalie : coiffeuse et roses, tapis botanique, guirlande de cœurs. Gaston : gramophone, porte-manteau avec haut-de-forme, horloge. Pistache : bonsaï, thé et coussin de méditation. Oscar : tonneau, tapis marin, cannes à pêche et poisson trophée. Pâquerette : établi à semis, arrosoir, cactus. (vérifié en capture pour les 6 habitants présents sur l'île test)
- [ ] Maisons d'habitants : à meubler un par un, chacune selon son habitant.
## 22/12 — outils un par un : 4. la canne à pêche
- [x] Modèle 3D refait dans la famille de la pelle (poignée en liège, moulinet vert sauge et or avec fleur crème, brin en bois verni qui ploie, anneaux dorés, fil crème) (planches/Canne-avant-apres.jpg)
- [x] Canne v3 d'après la planche canne.png : poignée en cuir croisé à rivets, bout en bois, moulinet plus gros avec fleur (planches/Canne-v3-avant-apres.jpg)
- [x] Prise en main : avant, la canne traînait au sol devant le personnage ; maintenant tenue relevée (toolRest 1.05), le bout ploie vers l'avant
- [ ] Animations de la canne (lancer, attendre, ferrer, rater) : fil « Animer les outils et les récoltes »
- [x] Bots (revue 22/12) : « grand arbre en pot au milieu de chaque intérieur » et « arbres vus à travers les murs du camping » = le bug des feuillages du jardin empilés au centre (troncs seuls dehors), corrigé dans la PR 57. Revérifié sur mairie, boutique, camping.
- [x] Bots (revue 22/12) : maison du joueur presque vide à l'arrivée → 21 meubles de départ rangés par coins (chambre, salon, cuisine et coin repas, coin lecture, plantes), maison normale et agrandie. (vérifié en capture ; ne change que les maisons neuves, pas les sauvegardes déjà meublées)

## 22/12 — outils un par un : 5. l'arrosoir
- [x] Modèle 3D refait dans la famille de la pelle (corps émaillé crème pour ressortir sur l'herbe, couvercle et bec vert sauge, anse avec poignée en bois, pomme dorée percée, fleurs corail, liane) (planches/Arrosoir-avant-apres.jpg)
- [x] Prise en main vérifiée en jeu de profil, de face et de dos (tenu par l'anse, le corps pend)
- [ ] Animations de l'arrosoir (arroser une fleur, un arbre, un sol sec, vide) : fil « Animer les outils et les récoltes »

## 22/12 — outils un par un : 6. le lance-pierre
- [x] Modèle 3D refait dans la famille de la pelle (fourche en bois verni, poignée en cuir vert sauge, embouts dorés, fleur crème, liane, élastique corail, pochette crème) (planches/Lance-pierre-avant-apres.jpg)
- [x] Prise en main vérifiée en jeu (inchangée : petit outil tenu dans la main, échelle 1,3)
- [ ] Animations du lance-pierre (viser, tirer un ballon, rater) : fil « Animer les outils et les récoltes »

## 22/12 — outils un par un : 7. l'échelle et 8. la perche
- [x] Échelle refaite (montants en bois verni, barreaux cerclés d'or, patins vert sauge, fleur crème, liane) ; perche refaite (bambou verni, nœuds vert sauge cerclés d'or avec petites feuilles, poignée crème, embouts vert sauge) (planches/Echelle-perche-avant-apres.jpg)
- [x] Prise en main inchangée, vérifiée en jeu
- [ ] L'échelle posée contre une falaise utilise un autre modèle (game.ladders) : à refaire dans le même style
- [ ] Animations (poser l'échelle, sauter à la perche) : fil « Animer les outils et les récoltes »
- [x] 7.2 Mairie, activités : « Défi du jour » sur le panneau d'affichage (apporter quelques objets de l'île, différents chaque jour, contre des Poufs, une fois par jour) et « Idée du jour » dans la boîte à idées. (testé : don accepté, Poufs reçus, défi marqué réussi)
- [x] 7.3 Musée : volière du jardin aux papillons vérifiée en mouvement (27 papillons qui volent) ; galerie des fossiles éclaircie.

## 22/12 (14 h) — caméra, 2e série des bots (bots/rapports/2026-12-22-REVUE.md)
- [x] Vue V collée au mur du musée, écran gris : la caméra teste maintenant les vrais murs (lancer de rayon dans les deux sens) et reste devant le mur, même tout près.
- [x] Grand toit plat entre la caméra et le personnage près de la mairie : vue normale, la caméra passe au-dessus (vrais rayons, monte un peu plus vite).
- [x] Caméra qui saute quand on tourne : mesuré sur maison, mairie, camping, boutique, aéroport ; après la première image, chaque pas suit la souris (pas plus que l'arc normal).
- [x] Silhouette crème sans obstacle sur le ponton : les sols et pontons ne comptent plus. Tache crème sur la tête quand l'outil passe derrière : tout le corps est dessiné après la silhouette.
- [ ] Feuillages au premier plan qui cachent le personnage : laissé tel quel, car la caméra ne doit pas bouger à cause des arbres (sa règle du 22/12). À reparler avec elle si ça la gêne.
## 22/12 — feuille de route 9.4
- [x] Raretés par heure (41 bestioles) et par saison, heures dans l'encyclopédie.
- [x] Don au musée : petit mot sur la trouvaille, progression, billets d'avion aux paliers.
- [ ] Difficulté de pêche et d'insectes : à juger en jouant (jauge de pêche gardée).

## 22/12 — feuille de route 9.5
- [x] Récolte du potager vérifiée de bout en bout.
- [x] Plats utiles : pêche facile, chance, course rapide (8 min), affichés dans le carnet.
- [x] Poissons rares vraiment rares (tirage selon la rareté).

## 22/12 — feuille de route 9.6
- [x] Prix qui varient un peu chaque jour + article du jour annoncé par Bastien.
- [x] Équilibre des métiers vérifié sur le papier (écart max ≈ ×3,8).
- [ ] Commandes d'habitants : PR 65 (fil des habitants).

## 22/12 — feuille de route 9.7
- [x] Marchands à jour fixe, programme chez Mme Brindille, stock tourné vers ce qui manque.
- [x] Visiteuse de passage trois jours (mercredi à vendredi) avec une demande et un cadeau.

## 22/12 — feuille de route 9.8
- [x] Chaque île de voyage montre ses bestioles exclusives, message d'arrivée avec ce qui manque au musée.
- [x] Arrivée et retour testés sur les 6 îles (jamais dans l'eau).

## Feuille de route 9.9 Fêtes et surprises (22/12, branche claude/roadmap-9-9)
- [x] Une fête par saison (fleurs, port, récoltes, lumières) avec décor, cadeau de Mme Brindille et compte à rebours dans la gazette.
- [x] Un petit événement chaque samedi (pêche, insectes, fleurs à tour de rôle) avec récompense.
- [ ] Plus tard : stands et mini-jeux propres à chaque fête, habitants qui viennent sur la place pendant la fête.
## 22/12 (14 h) — caméra, 2e série des bots (bots/rapports/2026-12-22-REVUE.md)
- [x] Vue V collée au mur du musée, écran gris : la caméra teste maintenant les vrais murs (lancer de rayon dans les deux sens) et reste devant le mur, même tout près.
- [x] Grand toit plat entre la caméra et le personnage près de la mairie : vue normale, la caméra passe au-dessus (vrais rayons, monte un peu plus vite).
- [x] Caméra qui saute quand on tourne : mesuré sur maison, mairie, camping, boutique, aéroport ; après la première image, chaque pas suit la souris (pas plus que l'arc normal).
- [x] Silhouette crème sans obstacle sur le ponton : les sols et pontons ne comptent plus. Tache crème sur la tête quand l'outil passe derrière : tout le corps est dessiné après la silhouette.
- [ ] Feuillages au premier plan qui cachent le personnage : laissé tel quel, car la caméra ne doit pas bouger à cause des arbres (sa règle du 22/12). À reparler avec elle si ça la gêne.

## 22/12 — feuille de route 9.6
- [x] Prix qui varient un peu chaque jour + article du jour annoncé par Bastien.
- [x] Équilibre des métiers vérifié sur le papier (écart max ≈ ×3,8).
- [ ] Commandes d'habitants : PR 65 (fil des habitants).
## 22/12 — taille des fruits (bots : « énormes », 51 à 89 cm)
- [x] Fruits d'arbre ramenés à 30-35 cm, la même taille dans l'arbre, au sol et en main (taille choisie le 22/12 : intermédiaire, ronds et lisibles) (planches/Fruits-taille-avant-apres.jpg)
## 22/12 — outils qui passaient dans le sol au repos
- [x] Arrosoir (-20 cm → +5), perche (-11 → +8), pelle (-4 → +5), canne tenue relevée
- [ ] Pose de port de l'arrosoir avec l'avant-bras relevé (fil des animations), puis le remettre plus grand

## 22/12 (soir) — feuille de route 10.5 : sauvegarde
- [x] Exporter sa partie dans un fichier .json (Paramètres → Ma partie → Exporter) et la recharger (Importer). Copie de secours gardée avant chaque import. Testé : export, modification, import, la partie revient.
- [x] Une nouvelle version n'efface plus la partie TEST. On ne repart de zéro que si le lancement précédent n'a jamais abouti, et la partie est alors gardée de côté (TEST:__secours).
- [x] 23/12 : le lancement réussi n'était jamais noté (« ok » écrit dans une mauvaise case) : la version suivante mettait donc la partie TEST de côté au lieu de la garder. Corrigé.
- [x] 23/12 : copie de secours automatique de toute la partie à chaque nouvelle version (les 2 dernières gardées), plus celle d'avant un import. Bouton « Revenir à cette copie » dans Paramètres → Ma partie.
- [x] 23/12 : sauvegarde abîmée (coupure pendant l'écriture) : avant, le jeu repartait d'un personnage neuf et écrasait tout. Maintenant le personnage est repris de la dernière copie, l'abîmée est gardée à part, et un message le dit.
- [x] 23/12 : sauvegarde d'une ancienne version sans numéro d'île : le sac et les Poufs étaient remis à zéro. Gardés maintenant.
- [x] 23/12 : import qui échoue au milieu (navigateur plein) : la partie restait à moitié écrite. Maintenant l'ancienne est remise à l'identique.
- [x] 23/12 : navigateur plein pendant le jeu : la partie cessait d'être enregistrée sans rien dire. On libère les copies de secours, sinon un message demande d'exporter.
- [x] 23/12 : l'export contient aussi les parties faites sur l'île d'une amie, et plus les copies de secours (elles s'emboîtaient à chaque import).
- [x] 23/12 : fenêtre « Charger cette partie ? » et « Tout recommencer » : les boutons sortaient de l'écran sur un petit écran. On peut défiler.
- [ ] Pas vérifié : Firefox et Safari avec le fichier ouvert depuis l'ordinateur (chaque fichier HTML peut avoir sa propre sauvegarde) : l'export / import reste la solution sûre.

## 22/12 (soir) — feuille de route 10.6 : performances
- [x] Qualité « Auto » (par défaut) : premier niveau deviné d'après la carte graphique, puis mesure des images par seconde ; baisse d'un cran sous 38 images/s, remonte au-dessus de 57 (jamais au-dessus d'un niveau qui a ramé). Le niveau trouvé est gardé pour la prochaine fois.
- [x] Résolution plafonnée selon la taille de l'écran (Basse 1 M pixels, Moyenne 2,2 M, Haute 4,2 M) : vérifié sur 1366×768, 1920×1080 et 2560×1440.
- [ ] À mesurer sur son PC (pas possible ici) : Paramètres → Graphismes affiche le niveau choisi et les images par seconde.

## 22/12 — Étape 8.4 : meubles d'intérieur (feuille de route)
- [x] Salon : canapés, fauteuils, chaises, tables (lot 1)
- [x] Chambre : lits, commodes, petits meubles (lot 2)
- [x] Cuisine : frigo, cuisinière, évier, plan de travail, bouilloire (lot 3)
- [ ] Luminaires, cadres, étagères, tapis, livres
- [ ] Plantes d'intérieur (cactus)
- [ ] Icônes du catalogue à refaire d'après les nouveaux modèles
- [x] 7.5 Aéroport, vols : aller et retour vérifiés de bout en bout (départ, arrivée sur l'île de voyage, retour devant l'aéroport). L'écran noir avec un emoji avion est remplacé par un ciel, des nuages et un petit avion dessiné qui traverse l'écran (il part une fois l'île chargée).
- [x] Luminaires, cadres, étagères, tapis, livres (lot 4)
- [x] Plantes d'intérieur : cactus refaits + 3 nouvelles (monstera, caoutchouc, palmier)
- [x] Icônes du catalogue : rendues depuis les modèles, rien à faire
- [x] 7.4 Musée, collections (contrôle automatique des 61 bestioles données) : chacune a exactement une vitrine et une étiquette, au bon endroit (poissons de mer dans le bassin Océan, de rivière et d'étang dans Eau douce, insectes dans l'aile des insectes ou le jardin aux papillons). Deux noms en double corrigés : le 2e « Poisson-lune » (id lune) devient « Lampris » (poisson-lune royal) avec son propre modèle (corps ovale bleu-rose à pois blancs, nageoires rouges) ; le 2e « Scarabée rhinocéros » (id rhinoceros) devient « Dynaste Hercule » (élytres olive, cornes noires). Les ids ne changent pas (sauvegardes intactes).
- [x] 7.4 suite : étage du musée contrôlé : 31 pièces (squelettes, fossiles, 3 tableaux, 12 statues), chacune avec une seule étiquette, pas de doublon.
- [ ] 7.4 : justesse anatomique des squelettes et ressemblance des statues à leur modèle réel : à juger à l'œil, pièce par pièce (non fait).

## Relevé des bots du 22/12 (mains nues)
- [x] Mains nues : réponse par matière au lieu du saut identique sans son
- [x] Revérifié : pelle sur le sable = grains et son sable (le son terre du jeu est coupé) ; hache dans le vide = fouettement (sons hors g.sfx, maintenant dans window.__aoSndLog)
- [x] Arrosoir : pose de port avant-bras relevé (demande du fil des modèles)
- [x] 8.9 Meubles qu'on utilise (bouton d'action devant le meuble, dans la maison) : lampes qu'on allume/éteint ; frigo qui s'ouvre (vraie porte, intérieur rempli) ; commodes et petits meubles dont le tiroir du haut glisse (linge plié dedans) ; cuisinière : 1er appui les feux (flammes bleues + mijotage), 2e le four s'ouvre (tarte sur la grille), 3e tout s'éteint ; nouveaux objets Radio en bois et Tourne-disque qui jouent un petit air (le disque tourne, le cadran s'éclaire, la musique de fond se tait) ; chaises, canapés, lits : s'asseoir aussi avec le bouton. État gardé dans la sauvegarde. Les tables (couvert, repas) sont au fil « Embellir le décor ».

## 22/12 — Étape 8.6 : styles
- [x] 10 objets de style refaits (rétro, bois et fer, zen, nautique)
- [x] 14 nouveaux objets (zen, féerie, rétro, nautique, espace, château)

## 22/12 — Étape 8.7 : saisons et fêtes
- [x] 4 objets refaits (cadeaux, ourson, livres, champignon)
- [x] 22 nouveaux objets (saisons, Noël, Halloween, peluches, instruments, tableaux, café, mariage)
- [ ] Prochain : 8.1 et 8.2 de la feuille de route (répartition du coordinateur)

## 22/12 (soir) — étape 10 à deux (fil « Rendre le jeu jouable à deux »)
- [x] Objets tombés (fruits, branches, minerais, cadeaux de ballon) visibles des deux côtés ; un seul joueur peut ramasser chacun
- [x] Horloge commune : l'invitée suit l'heure de l'hôte (heure du jeu, météo, saisons, habitants, fêtes, marchands identiques même si un PC n'est pas à l'heure)
- [x] 10.2 Liberté : l'une dans un menu ou un bâtiment, l'autre joue normalement (vérifié à deux navigateurs)
- [x] 10.1 Construire, récolter, ouvrir une maison en même temps sans perte (même case : l'hôte refuse le second objet qui revient dans le sac ; même arbre : fruits une seule fois)
- [x] 10.3 Coupure et retour : battement de cœur (reconnexion même quand internet coupe sans prévenir), délai de reconnexion plus long, voyages et saisons identiques vérifiés
- [x] 10.4 Autorisations : l'hôte choisit qui peut modifier l'île (téléphone, Joueurs : « Peut modifier l'île » / « Visite seulement »)
## 23/12 — nouveautés vérifiées à deux (essai bots/duo/duo8.mjs)
- [x] Cueillir un légume, des baies, un coquillage, une fleur, déterrer un fossile ou des Poufs, enlever une souche en même temps : les deux recevaient l'objet. Maintenant l'île décide qui arrive la première.
- [x] L'autre joueuse voyait debout (flottant) celle qui est assise ou couchée : corrigé.
- [x] Deux joueuses pouvaient s'asseoir au même endroit : message « déjà installée ».
- [x] Les portes ne s'ouvraient que devant soi, pas devant l'autre : corrigé.
- [x] Vérifié identique : parvis, couleur d'outil, tenue.
- [x] Fêtes, événement du samedi, visiteuse, cadeaux et demandes des habitants : propres à chaque joueuse (chacune reçoit son cadeau une fois), comme prévu.
- [ ] Essai « couchée puis relevée » : réussi seul, mais une fois sur deux dans l'enchaînement de duo8 (à revoir dans l'essai, pas dans le jeu).
- [ ] Visiteuse : pas de place libre près du camping sur l'île TEST, donc pas vérifiée à deux.
- [ ] Les habitants se promènent au hasard chez chacune : ils ne sont pas au même endroit sur les deux écrans (gros chantier, pas commencé).

## 22/12 (soir) — feuille de route 10.8 : ménage du code et poids du jeu
- [x] Fichier du jeu : 41,7 Mo → 25,7 Mo. Les modèles 3D sont compressés sans perte (gzip) dans la page et décompressés au chargement ; les squelettes du musée (skel.glb, 5,3 → 2 Mo) passent au même format compressé que les autres modèles. Musée vérifié avant/après : identique.
- [x] Code mort : genac.ts (prototype d'île) et mapdraw.ts (ancienne carte) sortis dans game/archives/ ; bugMeshOld et shellOld (anciens modèles jamais appelés) supprimés.
- [ ] Possible plus tard : nature.glb pourrait gagner 1,3 Mo, pas fait car il contient les arbres (règle : ne pas toucher aux arbres).
- [x] 23/12 : 0,8 Mo d'images d'objets découpés jamais affichées (sprites.gen.ts) sorties dans game/archives/ ; 23 fonctions et constantes jamais appelées supprimées (anciens squelettes de dinosaures, ancienne mairie, ancien aéroport, etc.). Fichier : 26,3 → 25,5 Mo. Essai à deux 10/10, 8 démarrages réussis.
- [x] 23/12 : le code du jeu est compressé dans la page comme les modèles (3,3 → 1,9 Mo) : chaque HTML perd 1,4 Mo. Démarrage vérifié en fichier ouvert depuis l'ordinateur (8/8) et essai à deux 10/10.

## 22/12 (soir) — caméra : défauts vus par les bots (contrôle de 17 h 30)
- [x] Toit plat du musée entre la caméra et le personnage sur la place (photo 10) : l'aide ne se coupe plus que sur un vrai geste (souris, molette, doigt) ; avant, toute caméra posée par le jeu ou un test la coupait. Crans de secours plus hauts (jusqu'à presque au-dessus de la tête), puis sous l'auvent si rien ne marche ; dégagement en temps réel. Capture : /mnt/project-files/camera/place-toit-avant-apres.jpg
- [x] Après une téléportation, la caméra se pose tout de suite (elle glissait plusieurs secondes à travers le décor).
- [x] Vue à la première personne pendant un dialogue : se tourne vers l'habitant.
- [x] Fausses alertes des bots (scénario en vue à la première personne, sauts mesurés pendant le glissement) : script corrigé par le fil des bots.

## 22/12 (soir) — feuille de route 10.7 : téléphone (en cours)
- [x] Caméra au doigt : glisser un doigt pour tourner, pincer pour zoomer (dehors, dedans, vue de dessus).
- [x] Bouton A = Espace (lance-pierre : maintenir pour viser, relâcher pour tirer) ; bouton Vue (touche V) ; bouton Outils toujours visible.
- [x] Heure et carte remontées en haut à droite au doigt (elles étaient sous le joystick et le bouton A) ; A caché pendant un dialogue (on touche la bulle).
- [x] Écran bas (téléphone couché) : le nom ne recouvre plus la 1re ligne du dialogue.
- [ ] Pêche et construction au doigt à vérifier.
- [x] 23/12 (audit bots/tactile/audit.mjs, 45 écrans × 2 téléphones couchés) : Paramètres (Jeu, Graphismes, Ma partie) coupés en bas sans pouvoir défiler sur écran bas : le contenu des fenêtres défile maintenant.
- [x] 23/12 : bandeau « Aménagement / Terminer » par-dessus le titre des fenêtres : caché quand une fenêtre est ouverte.
- [x] 23/12 : boutons de choix des Paramètres et points des pages du téléphone agrandis au doigt ; téléphone limité à la hauteur de l'écran (342 px).
- [x] Encyclopédie au téléphone : revérifiée après la PR 124, les cartes ne sont plus coupées (texte petit sur iPhone couché, mais lisible).
- [x] Sac au téléphone couché : la croix cachait la 10e case (la PR 124 l'avait réglé seulement debout) : posée sur le bord.
- [x] 10.4 Autorisations : l'hôte choisit qui peut modifier l'île (téléphone, Joueurs : « Peut modifier l'île » / « Visite seulement »)
- [x] 7.4 Musée, statues jugées une par une (photos de près) : Louve, Néfertiti et Dogū tournaient le dos aux visiteurs (tournés vers le mur) → retournés ; Néfertiti refaite (buste étroit coupé droit au lieu d'épaules rondes en forme de pot, collier peint seulement sur le devant, uræus sur la couronne) ; Guerrier en terre cuite refait (il ressemblait à une femme en robe longue : cuirasse à plaquettes rivetées tout autour, épaulières, tunique courte, pantalon, jambières, visage sculpté, bras le long du corps et avant-bras tendu). Les 9 squelettes et les 9 autres statues ressemblent à leur modèle : gardés.

## 22/12 (nuit) — feuille de route 3.2 et 3.3
- [x] 3.2 : silhouette derrière le feuillage qui cache tout le personnage ; caméra jamais sous la mer (aéroport) ; aide anti-toit active pendant la rotation (mairie, boutique). Relevé 56 endroits × 8 vues : 5 cas cachés sans silhouette sur ~450.
- [x] 3.3 : examen des intérieurs des bots, 0 objet coupé, pas de bande noire (6 bâtiments × 5 endroits).
- [ ] Gels à l'entrée des bâtiments en test sans carte graphique (1,5 à 3,5 s, musée 15 s pour entrer) : à mesurer sur son PC (fil stabilité).
- [ ] Lampadaire qui couvre un quart de l'écran en vue épaule près du musée (mineur).
- [x] 7.3 Musée, tunnel du grand large : reflets d'eau qui ondulent sur le sol du tunnel, colonnes de bulles qui montent des récifs, bassin côté caméra moins haut (on voit enfin la joueuse et le tunnel à travers, au lieu d'un mur d'algues).
- [x] 7.1 Boutique, vrais vêtements : les 5 mannequins à vendre et les 3 de la vitrine portaient tous la même veste recolorée. Ce sont maintenant des bustes de couturière (lin crème, pied en bois) qui portent le vrai vêtement du jeu, celui que la joueuse aura sur elle : sweat à capuche, chemise à fleurs, yukata avec obi, manteau à double boutonnage, ciré ; vitrine : robe à pois, yukata, manteau.

- [x] 22/12 (coordinateur) Refaire escaliers, comptoirs et grands tapis de la mairie, du musée et de la boutique, trop simples : publics3d.ts (aussi aéroport et camping).
- [x] 22/12 (fil décor) Tunnel du musée : les poissons d'un même côté suivent le même parcours, le thon traverse le poisson-lune. Corrigé : un couloir par poisson dans le tunnel, et les poissons de tous les bassins s'écartent les uns des autres.
- [x] 7.2 Mairie, nouvelle activité : « Note de l'île » au panneau d'affichage (1 à 5 étoiles selon fleurs, arbres, herbes folles, décor dehors, lampadaires, chemins, habitants ; un conseil sur le point le plus faible ; 1 000 Poufs par étoile gagnée la première fois). Le panneau mural affichait encore « Concours » : il montre maintenant les 4 rubriques du menu.

## 22/12 — Étape 8.1 : objets du sac
- [x] Planche de tous les objets du sac
- [x] Refaits : pépite d'or, minerais or/fer, crevette, lait, trèfle, bourse et pièces de Poufs, 8 friandises
- [ ] Vérifier en main et posés en jeu
- [ ] Arrosoir à taille réelle : attend une pose de port plus haute (la main descend à 0,25 m en marchant)

## 22/12 — Étape 8.2 : récoltes et fleurs
- [x] Planche de toutes les récoltes et fleurs
- [x] 60 fleurs cueillies : vraie espèce au lieu de la même marguerite
- [x] Noix de coco, œufs de dino refaits
- [x] 7.7 Maison, rideaux au choix : 12 couleurs (vieux rose gratuit, puis bleu lin, moutarde, sauge, lavande, abricot, crème, corail, bleu nuit, vert forêt, bordeaux, gris perle) dans le catalogue du téléphone, onglet « Murs, sols, rideaux ». La couleur change tout de suite si on est dans la maison, et reste après être ressorti.
- [x] Catalogue « Murs, sols, rideaux » : les vignettes de couleur ne s'affichaient pas (les cartes, en grille 3 × 3, étaient trop basses et la vignette s'écrasait à 0 px). Grille 3 × 2 et vignette en bandeau : on voit chaque papier peint, sol et rideau.
## 22/12 — Étape 6.12 : vêtements
- [x] Planche de tous les chapeaux, lunettes et tenues sur 6 espèces
- [x] Capuches visibles dans le dos, kimono à col croisé
- [x] Chemise, jupe plissée, béret, bob (planche 9)
- [x] Le menu « Mon look » de création (ui.ts, listes BASE et ACC_LIST) propose maintenant les nouveaux
- [ ] La grenouille : un bonnet lui cache les yeux

## 22/12 (nuit) — nouveautés du soir vérifiées à deux (fil « Rendre le jeu jouable à deux »)
- [x] Meubles qu'on allume ou ouvre (PR 100) : l'état était dans la sauvegarde de chacune, l'autre ne voyait pas la lampe allumée. Maintenant partagé sur l'île.
- [x] Note de l'île (PR 105) : la récompense était donnée à chacune ; maintenant une seule fois pour l'île.
- [x] Musée : un don de l'autre ne se voyait pas tout de suite à deux (seulement dans Claude). Corrigé.
- [x] Couvert, papiers peints, sols, rideaux (PR 99, 108) : déjà partagés, vérifié.
- [x] Pêche et filet avec les nouveaux modèles (PR 111) : seuls les modèles changent, rien à partager.
## 23/12 — couleurs des outils (feuille de route 1.11)
- [x] Les 8 couleurs de l'établi repeignent le vert sauge et l'or des outils refaits (palettes de la planche des 5 pelles), bois, feuilles et fleur gardés (planches/Outils-couleurs.jpg)
- [ ] Échelle et perche : presque pas de couleur principale, la variante se voit peu
- [ ] Bonbon (arc-en-ciel) : reprendre avec la version nette de la planche quand elle arrive
## 23/12 (nuit) — partie neuve
- [x] URGENT : le jeu ne démarrait plus le mercredi (visiteuse de la semaine lue avant la partie) : corrigé.
- [x] Le ruban du nom cachait la 1re ligne du message de bienvenue (aussi en 960×540) : corrigé.
- [ ] Examen « partie neuve » : 2 gels en test sans carte graphique (2,6 s au démarrage, 6,5 s à 75 s de jeu) : à mesurer sur son PC (fil stabilité).
- [x] 23/12 (créatrice) « Tu peux toujours faire mieux au niveau de toutes les textures » : matière vue de près pour tout le décor des intérieurs (grain.ts). Suite possible : même travail dehors (façades, clôtures, ponts).
- [x] 23/12 Revue de nuit : fenêtres des lieux publics avec ciel de nuit, lanternes du jardin allumées.

## 23/12 — matières plus riches (demande : textures bien meilleures partout)
- [x] Outils : veinage du bois, grain du cuir et de la peinture, or brossé (planches/Outils-matieres.jpg)
- [x] Meubles (meubles3d.ts) : bois veiné le long des planches, or brossé, peinture grenée (planches/Meubles-matieres.jpg)
- [x] Vêtements : trame de tissu (planches/Vetements-trame.jpg)
- [x] Chapeaux, nœuds, écharpes : trame de tissu, béret en grain fin (planches/Chapeaux-matiere.jpg) ; lunettes laissées lisses
- [ ] Objets du sac et récoltes

- [x] 23/12 Partie neuve : en posant un plan, dire où est la place libre la plus proche (freeSpotHint).
## 23/12 — arrosoir v3
- [x] Modèle d'après la planche arrosoir.png : tonnelet ouvert, bagues à rivets, anse épaisse, pomme dorée, fleur crème (planches/Arrosoir-v3-avant-apres.jpg)
- [ ] Échelle 1 en main une fois la PR 110 fusionnée (aujourd'hui 0,72 : trop petit, caché derrière la robe)
## 23/12 — lance-pierre v3
- [x] Modèle d'après la planche : cuir croisé, bagues à rivets, élastiques enroulés, pochette matelassée (planches/Lance-pierre-v3-avant-apres.jpg)
## 23/12 — échelle v3
- [x] Modèle d'après la planche : montants parallèles épais, bagues à rivets, chapeaux et patins vert sauge, fleur (planches/Echelle-v3-avant-apres.jpg)
## 23/12 — perche v3
- [x] Modèle d'après la planche : bambou doré, nœuds vert sauge, poignée en cuir croisé, embouts à rivets, fleur (planches/Perche-v3-avant-apres.jpg)
- [ ] Passeport : vignettes Bob et Jupe plissée cadrées plus gros que les autres
## 23/12 — hauts d'après la planche
- [x] Chemise boutons dorés et col rond, ciré boutons bruns et poches, kimono obi brique et nœud devant (planches/Hauts-planche.jpg)
- [ ] Kimono : petites fleurs imprimées sur les manches (planche)
## 23/12 — robes et jupes d'après la planche
- [x] Robe : ourlet crème festonné, boutons dorés, nœud dans le dos ; jupe plissée : ceinture à boucle dorée (planches/Robes-jupes-planche.jpg)
## 23/12 — lunettes d'après la planche
- [x] Monture épaisse, verres plus grands, rivets dorés, fleur crème, même style pour les 5 lunettes (planches/Lunettes-planche.jpg)

## Vérification en jeu (23/12, caméra normale) et matières de l'étape 8
- [x] Outils en main vus en jeu de profil, face, dos (pelle, canne, filet, hache, échelle, perche) : bien tenus et lisibles
- [ ] Arrosoir presque invisible de dessus et de dos (échelle 0.72, petit sous le corps) : passer à l'échelle 1 avec la PR 110 (arrosoir porté, autre fil)
- [ ] Lance-pierre très petit à la caméra normale : à juger en jeu
- [x] Vêtements en marchant : rien de cassé ; pose assise pas vérifiée en vrai (le test ne fait pas asseoir sur un vrai siège)
- [x] 8.1 Objets du sac : grain de matière (peau des fruits, pierre, argile, métal brossé ; planches pour le bois travaillé) (planches/Objets-sac-matiere.jpg)
- [x] 8.2 Fruits, légumes et plats : grain fin (melon, pain, planche, confiture) ; peaux lisses et brillantes (poivron, aubergine) laissées lisses (planches/Recoltes-matiere.jpg)
- [ ] 8.4 Salon, chambre, cuisine : contrôle des matières

- [x] 23/12 Partie neuve : réponses nombreuses (Mme Brindille) hors de l'écran, maintenant sur 2 colonnes.

## Partie neuve — à faire plus tard (23/12)
- [ ] Caméra : claquement réel près de la mairie (2 à 3 sauts de plus de 3,5 m par tour, mesuré par les bots). Ça ne vient pas de la redescente : chercher ce qui change camNeed/camPull d'un coup quand l'angle passe devant le toit. Rapports bots/rapports/2026-12-23-camera-anticlaque-*.
- [ ] Jours 2 et 3 : rien de nouveau ne se passe (pas de bouteille, pas d'événement vu), argent bloqué à 1 000 alors que les projets de l'île coûtent 3 000 à 5 000 : donner un objectif « vends tes trouvailles à Bastien » ou une première source d'argent guidée.
- [ ] Après le camping, le seul objectif est « Musée : N sur 107 » : prévoir des objectifs intermédiaires (premier projet de l'île, première amitié...).
- [ ] Partie neuve : poser un bâtiment demande 3 à 8 essais près du départ, même avec l'indice de place libre.
- [x] Mme Brindille prend toutes les trouvailles d'un coup ; trouvailles de la quête comptées au musée.
## Partie neuve — à faire plus tard (23/12)
- [ ] Caméra : claquement réel près de la mairie (2 à 3 sauts de plus de 3,5 m par tour, mesuré par les bots). Ça ne vient pas de la redescente : chercher ce qui change camNeed/camPull d'un coup quand l'angle passe devant le toit. Rapports bots/rapports/2026-12-23-camera-anticlaque-*.
- [ ] Jours 2 et 3 : rien de nouveau ne se passe (pas de bouteille, pas d'événement vu), argent bloqué à 1 000 alors que les projets de l'île coûtent 3 000 à 5 000 : donner un objectif « vends tes trouvailles à Bastien » ou une première source d'argent guidée.
- [ ] Après le camping, le seul objectif est « Musée : N sur 107 » : prévoir des objectifs intermédiaires (premier projet de l'île, première amitié...).
- [ ] Partie neuve : poser un bâtiment demande 3 à 8 essais près du départ, même avec l'indice de place libre.
- [x] Mme Brindille prend toutes les trouvailles d'un coup ; trouvailles de la quête comptées au musée.
## 6.12 Vêtements bien posés sur chaque tête (23/12)
- [x] Planche 21 espèces × 9 accessoires (3/4, face, dos) et 8 tenues sur 8 morphologies
- [x] Bonnet qui cachait les yeux sur presque toutes les espèces : basculé vers l'arrière jusqu'à dégager les yeux (aussi casquette, paille, béret, bob, capeline)
- [x] Grenouille : bonnet, casquette, bob couvraient ses yeux : bascule plus forte (planches/Tetes-planche.jpg)
- [x] Nœud qui flottait à côté de la tête (dépassait de 19 cm) : remonté sur le haut du front, couché sur la tête
- [x] Tenues assises (pose assise du personnage) : rien ne traverse (planches/Tenues-assis.jpg) ; sur un vrai siège en jeu : pas vérifié
- [ ] Grenouille : on voit le dessous rouge des chapeaux basculés ; à affiner si gênant


## À reprendre plus tard (23/12, mode livraison)
- [ ] Prises montrées (showOff) : à la caméra normale, abeille, coccinelle, araignée restent minuscules au-dessus de la tête. Un essai de grossissement à 34 cm n'a rien changé (la boîte mesurée est sans doute déjà plus grande : halo ou ombre dans le modèle) : à creuser.
- [ ] Matières de la faune (écailles des poissons, carapaces, os) : branche claude/matieres-faune poussée, sans PR, pas vérifiée sur planche (les poissons et insectes ne passent pas par la planche d'objets).
- [ ] Planches ChatGPT prêtes à utiliser : pelle-couleurs.png, lunettes-grenouille.png, sacs.png (dans /mnt/project-files/planches-chatgpt/).
- [x] Assis sur de vrais sièges en jeu (chaise lune, canapé, fauteuil) avec robe, kimono, ciré : rien ne traverse.
## Matières des personnages (23/12)
- [x] Pelage de la joueuse et des habitants : peluche veloutée (reflet doux) et poil fin, même carte de couleurs, même forme (planches/Pelage-planche.jpg, avant à gauche de chaque paire)
- [ ] Yeux : gardés tels quels (noir verni et deux reflets, style voulu) ; à revoir seulement si la créatrice le demande

