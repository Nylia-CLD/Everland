# Règles « cosy et vivant » — à suivre par tous les fils

Tirées de l'analyse du 22/12 (Animal Crossing New Horizons surtout, puis Minecraft, Palia, Dinkum).
Analyse complète et sources : https://claude.ai/artifact/2BDvJMeao4dNM1yrRbQ9EZ
On s'inspire des principes, jamais des dessins, noms, musiques ou personnages de ces jeux.

## Quand un élément est-il fini ?
1. Sa forme se reconnaît en silhouette, à la distance de la caméra du jeu.
2. Il est bien tenu en main ou bien posé au sol, sans traverser ni flotter.
3. Chaque action a : élan, choc, effet de matière, son calé sur le choc, retour en douceur.
4. Il est regardé en jeu, de jour ET de nuit, pas seulement sur planche.
5. Les bots n'y trouvent plus rien, et la créatrice l'a vu (image ou GIF fluide).
Un seul élément à la fois, fini avant le suivant.

## Modèles 3D
- Une grande forme claire, un peu gonflée, bords arrondis, puis deux ou trois détails bien choisis.
- Plus de détail sur ce qu'on regarde de près (insectes, poissons, outils, meubles), moins sur le décor lointain.
- Exagérer ce qui sert : lame de pelle, bout de hache, bouchon de canne lisibles vus de haut.
- Même famille de couleurs chaudes, matières mates ; éviter la texture photo sur une forme cartoon (le rocher actuel).
- Arbres : validés, ne pas changer leur forme. Seul un léger mouvement au vent est à essayer, et à lui montrer.

## Outils : une réponse par matière (exemple de la pelle)
| Matière | Geste | Effet | Son |
|---|---|---|---|
| Terre / herbe | s'enfonce, levier, lance | mottes brunes, brins d'herbe | croc sourd |
| Sable | glisse, plus léger | grains clairs qui coulent, trou aux bords mous | souffle granuleux |
| Neige | facile, large | poudre blanche | crissement doux |
| Chemin posé | retire le sol proprement | petits éclats de la bonne couleur | raclement |
| Mur / bâtiment | rebond, recul des bras | petite poussière, aucune trace | toc mat |
| Arbre | coup qui vibre | feuilles qui tombent, tronc qui tremble | toc de bois |
| Caillou | rebond net | étincelles, éclats gris | tintement |
| Eau | refus | petit « non » de la tête | son de refus |
Même tableau à remplir pour chaque outil. Une matière sans réponse = un défaut à noter par les bots.
Aujourd'hui (main, 22/12) : la pelle fait les mêmes mottes brunes sur le sable que sur l'herbe.

## Son (plus gros manque)
- Pas : herbe, sable, bois, pierre, neige, tapis, eau peu profonde. Volume bas, hauteur légèrement variée.
- Ambiance selon le lieu : vagues près de la plage, rivière, vent dans les arbres ; selon l'heure : oiseaux le jour, grillons la nuit.
- Musique : une variante matin, jour, soir, nuit par saison (aujourd'hui une seule par saison, `startMusic` dans core/sfx.ts).
- Chaque bouton de l'interface a un petit son doux. Rien d'aigu ni de fort. Réglages de volume séparés gardés.
- Son plus ou moins fort et à gauche ou à droite selon où se trouve la chose.

## Vie du monde
- À tout moment, au moins trois choses bougent à l'écran sans le joueur (feuilles, herbe, eau, papillon, fumée, habitant).
- Vent commun à toute l'île (une seule valeur partagée), fait dans le shader pour ne pas ralentir le jeu.
- Pluie douce, ciel gris, arc-en-ciel après : à ajouter, jamais punitif.
- Aucun grand vide : dans chaque vue, un point d'intérêt et des petits détails par groupes de trois, avec des espaces calmes entre.

## Lumière
- Jour : ombres douces et teintées, jamais noires. Soir : rose et or. Nuit : bleu doux, le personnage reste lisible.
- Contraste chaud contre froid la nuit : fenêtres, lanternes et vitrines font une flaque de lumière au sol.
- Seules 8 vraies lumières à la fois : pour les autres, simuler la flaque par une tache lumineuse posée au sol.

## Caméra
- À essayer : plus basse et plus proche par défaut, avec un peu de ciel ou d'horizon. Montrer une comparaison avant/après.
- La joueuse garde toujours la main : la caméra n'agit jamais contre elle.

## Interface
- En jeu, l'écran est presque vide. Heure et carte seulement à l'arrêt, Poufs seulement quand c'est utile.
- Formes crème, rondes, à plat ; dessins simples à nous ; une seule police ronde ; aucun emoji.
- Vus sur captures du 22/12 après la PR 33 : bouton Outils par-dessus l'heure en bas à gauche, bouton F par-dessus la carte (peut-être seulement pendant l'apparition), Poufs toujours affichés sur l'île TEST.

## Habitants
- Chacun a une passion visible (pêcher, lire, jardiner, chanter, cuisiner) et la fait plus souvent que les autres.
- Avant d'utiliser un objet : il le regarde, réfléchit, puis agit.
- Il se souvient (cadeau, service rendu, dernière visite) et en parle. Viser au moins 30 phrases propres par habitant (3 aujourd'hui).

## Confort et économie
- Fabriquer depuis les coffres et plusieurs à la fois. Ne jamais bloquer pour une journée entière.
- Aucune punition si on ne joue pas. L'économie donne envie, elle n'oblige pas.
- Première brique : un habitant, un métier, un étal (voir la proposition « île vivante », § 17.1), avant tout le reste.

## Ordre de priorité
1 pelle · 2 sons d'ambiance et de pas · 3 vent et météo · 4 lumière et nuit · 5 sol et décor · 6 caméra · 7 autres outils un par un · 8 habitants · 9 confort de fabrication · 10 économie de village
