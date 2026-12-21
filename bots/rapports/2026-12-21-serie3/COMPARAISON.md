# Comparaison des séries de bots

Avant : `2026-12-21-serie2` (26 parties, 91 min) · Après : `2026-12-21-serie3` (19 parties, 69 min)

## Nouveaux problèmes (4)

- 🟠 Insecte « Papillon de nuit » sous le sol — 1 fois, 1 partie(s), profils : economie · ex. île (x -22, z -15.8)
- 🟠 Insecte « Phalène d'hiver » sous le sol — 1 fois, 1 partie(s), profils : economie · ex. île (x -11.2, z -28.1)
- 🟡 Le joueur est caché derrière : bâtiment tente — 2 fois, 2 partie(s), profils : banal · ex. île (x -19.1, z 27.3)
- 🟡 Impossible de trouver une place pour « plan_boutique » autour du joueur (304 cases essayées) — 2 fois, 1 partie(s), profils : banal · ex. île (x -19, z 28.8)

## Problèmes qui ont disparu (8)

_Corrigés, ou simplement pas rencontrés cette fois : à confirmer avec plus de parties._

- 🔴 Personnage complètement coincé (ne peut aller dans aucune direction) (avant : 1 fois)
- 🟠 Le jeu se fige plus d'une seconde (avant : 3 fois)
- 🟠 Impossible de ressortir de « mairie » en marchant vers la porte (avant : 2 fois)
- 🟠 Mur invisible : MUR INVISIBLE autour du bâtiment mairie (son emprise dépasse ses murs) (avant : 3 fois)
- 🟠 Atterrissage dans l'eau après un saut à la perche (avant : 2 fois)
- 🟡 Le jeu saccade (une image prend plus de 0,3 s) (avant : 2 fois)
- 🟡 Difficile d'entrer dans « camping » en marchant vers la porte (avant : 1 fois)
- 💡 Utiliser « net » sur « tree » ne fait rien et n'affiche rien (le joueur ne sait pas pourquoi) (avant : 1 fois)

## Problèmes devenus beaucoup plus fréquents (2)

- 🟡 Le joueur est caché derrière : bâtiment mairie : 19 → 67 fois
- 🟡 Le joueur est caché derrière : bâtiment boutique : 9 → 19 fois

## Mesures qui ont changé de plus de 30 %

| Mesure | Avant (par min) | Après (par min) |
|---|---|---|
| bois obtenu : round | 0.33 | 0.61 |
| bois obtenu : pine | 0.22 | 0.14 |
| combats à la jauge | 0.13 | 0.32 |
| poissons attrapés | 0.13 | 0.27 |
| entrées au hasard | 9.41 | 6.06 |
| bois obtenu : fruit | 0.46 | 0.00 |
| bois obtenu : birch | 0.22 | 0.00 |
| bois obtenu : cherry | 0.27 | 0.46 |

Erreurs JavaScript : avant 0 différentes, après 0.