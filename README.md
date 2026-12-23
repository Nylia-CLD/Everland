# Petite Île à Deux

Jeu cosy en 3D dans le navigateur : une petite île à partager à deux, chacun sur son PC, sans stress.

## Ce qu'il y a dans ce dossier
| Fichier / dossier | À quoi il sert |
|---|---|
| `Petite Ile a Deux - jeu.html` | Le jeu. Double-clic → s'ouvre dans Chrome ou Edge, marche hors ligne. |
| `Petite Ile a Deux - TEST.html` | L'île TEST déjà construite et décorée (beaucoup de Poufs, musée rempli) pour tout vérifier vite. |
| `Petite Ile a Deux - projet complet.zip` | Tout le code du jeu + les scripts Blender + les références. C'est ce qu'il faut donner à un autre compte Claude. |
| `CONTEXTE_PROJET.md` | Le mode d'emploi complet du projet pour reprendre le travail (« continue le projet »). |
| `TODO.md` | La liste des demandes et ce qui est fait. |
| `DESIGN.md` | La fiche de conception du jeu (ce qu'on y fait, les lieux, les personnages). |
| `CREDITS.md` | Les ressources libres utilisées. |
| `planches/` | Les images de contrôle (modèles 3D et captures en jeu) faites à chaque étape. |
| `blender/` | Les scripts Python qui fabriquent les modèles 3D dans Blender. |
| `conception/` | Les premières planches de style (ambiance, habitants, visages). |

## Jouer à deux
Le jeu n'est pas publié en ligne. Pour jouer à deux, on utilise un lien privé sur Claude (une page privée partagée avec ton copain). Ce lien ne se met à jour que quand tu le demandes.

## Commandes (PC)
| Touche | Action |
|---|---|
| ZQSD / flèches | Se déplacer (Maj = courir) |
| Espace / E | Action : parler, ramasser, entrer, récolter, s'asseoir, allumer une lampe |
| Tab | Roue des outils (et combinaison de plongée) · 1 à 9 : choisir un outil |
| F | Menu rapide (Sac, Téléphone, Profil, Amis, Décorer, Menu) |
| I / T | Sac / Téléphone (carte, garde-robe, encyclopédie, catalogue…) |
| M | Mode aménagement (déplacer, R = tourner d'un quart de tour, X = ranger) |
| V | Vue : dessus → 3e personne → 1re personne |
| Échap | Pause, paramètres |

## Ce que contient le jeu
- Îles générées au choix (6 propositions + d'autres), falaises de pierre, rivières, cascades, plages, ponts de pierre médiévaux.
- Cycle jour/nuit de 60 min, saisons selon la vraie date, lampadaires et lanternes qui éclairent la nuit.
- Mairie (rénovation de la maison : façade briques, bois, pierre ou crépi, couleur du toit), boutique, musée (fossiles, squelettes de dinosaures, aquarium, insectes, jardin aux papillons, salle des statues), camping (tente → vrai camping avec accueil, campeurs, espace réglable), aéroport avec ponton.
- Maisons des joueurs, meubles, papiers peints et sols (parquets, damiers, carreaux, tomettes), objets de jardin en 3D, sols à motifs dehors.
- Outils en 8 couleurs (établi ou boutique), hache de pierre et hache en fer.
- Garde-robe : tenues, chapeaux, casquettes, 5 sortes de lunettes, écharpes à motifs, couleurs d'accessoires séparées.
- Pêche, insectes, fossiles, abeilles et ruches, potager, arbres fruitiers, fleurs, plongée en mer avec la combinaison.
- Monnaie : les Poufs.

## Technique (pour Claude)
Vite + TypeScript + three.js. `npx tsc --noEmit && npx vite build && node scripts_single.mjs` produit les deux fichiers HTML. Modèles : scripts Blender (`blender/*.py`, puis `blender/pack.sh`). Tout est expliqué dans `CONTEXTE_PROJET.md`.

## Nouvelle version locale
Fermer puis rouvrir le HTML après avoir sauvegardé. Le fichier TEST sert aux essais.
- T ouvre le téléphone. Dans Paysage, choisir une opération, viser une case devant soi, utiliser Espace et quitter avec Échap.
- Après agrandissement, le projet Atelier et étage coûte 24 000 Poufs à la mairie. Dans la maison, utiliser T puis Pièces pour passer du séjour à la chambre ou à l’atelier.
- Voir les aperçus Arrivees20, Lagon20, Tunnel20, Jardin20, Galerie20, Boutique20 et Mairie20 dans planches.
## Musée, potager et interactions

Les deux HTML contiennent le jeu autonome. Fermer puis rouvrir après sauvegarde. TEST ajoute des graines, un citron, une grande roue et un billet. T donne accès au catalogue et aux commandes. Les vignettes du catalogue représentent les entrées de l’inventaire. Les éléments architecturaux indépendants de l’inventaire ne sont pas inclus.

- En extérieur, viser un meuble puis X pour le ranger. M passe en aménagement. Espace prend et pose, R tourne. Sur une rive, X propose de récupérer le pont en kit si aucun meuble n’est visé.
- Dans la boutique, regarder la nouveauté, Espace puis Acheter. Bastien vend la grande roue et les plans. Demander les graines à Lison.
- Espace devant le barbecue pour allumer puis cuisiner avec un aliment du sac. Espace devant la grande roue pour monter, Espace pour descendre.
- V inverse la vue dans la galerie de paléontologie. Utiliser Espace à la porte du jardin aux papillons et au fond du tunnel pour revenir au hall.
- Le capitaine vend des billets de 800 Poufs et donne priorité à un billet en sac. La destination est tirée au sort. Le jour du jeu dure 60 minutes réelles. Le marché des navets dépend du dimanche de 6 h à 13 h sur l’horloge locale.
"# Everland" 
