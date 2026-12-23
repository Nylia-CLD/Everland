# Rapport des bots testeurs — 23/12/2026 05:01:05

**1 parties** (1 terminées normalement, issues : fini ×1), **30 minutes** de jeu au total, 900 s par partie.

Résumé : **0 bloquants**, **1 bugs**, **3 gênes**, **0 idées**, **0 erreurs JavaScript différentes**.

| Profil | Parties | Minutes | Problèmes notés |
|---|---|---|---|
| banal — Partie banale depuis zéro : suit l'histoire et vit sa vie, avec des goûts différents à chaque partie | 1 | 30 | 6 |

## 1. Bugs et problèmes trouvés

### 1. 🟠 Bug — Insecte « Phalène d'hiver » sous le sol
- Vu **2 fois** dans **1 partie(s)** (profils : banal) · catégorie : placement
- Où : île (x 18.2, z -6) ; île (x 19.6, z -5.9)
- Capture : ![](captures/p1-banal-1.jpg)
- Capture : ![](captures/p1-banal-2.jpg)

### 2. 🟡 Gêne — Bloqué sur la même étape de l'histoire depuis 6 minutes : « Récupérer les plans auprès de Mme Brindille. »
- Vu **4 fois** dans **1 partie(s)** (profils : banal) · catégorie : progression

### 3. 🟡 Gêne — Une grande alerte s'affiche en plus de la notification de ramassage
- Vu **2 fois** dans **1 partie(s)** (profils : banal) · catégorie : notification
- Objets concernés : Établi, Coffre
- Détails : `{"alerte":"🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac."}`

### 4. 🟡 Gêne — Le joueur est caché derrière : bâtiment tente
- Vu **1 fois** dans **1 partie(s)** (profils : banal) · catégorie : camera
- Où : île (x -11.5, z 26.1)
- Capture : ![](captures/p1-banal-3.jpg)

## 3. Le regard des joueurs

_Règles tirées de ce que remarquent les joueurs de ces genres, appliquées aux mesures des bots. Les chiffres sont des preuves, les idées sont des propositions à valider._

## Récit d'une partie banale (vue par le bot)

**Partie 1** — 1000 Poufs à la fin, 0 pièce(s) au musée, bâtiments : aeroport, tente, house. Objectif affiché à la fin : « Récupérer les plans auprès de Mme Brindille. »

- 0:01 le jeu m'affiche « 🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac. »
- 0:01 ⚠️ Insecte « Phalène d'hiver » sous le sol
- 0:01 ⚠️ Une grande alerte s'affiche en plus de la notification pour « Établi »
- 0:01 ⚠️ Une grande alerte s'affiche en plus de la notification pour « Coffre »
- 0:02 on me dit : « Mme Brindille: Bonjour Noé ! Je suis Mme Brindille, je m'occupe de l'île et de ses habitants. B »
- 0:02 on me dit : « Mme Brindille: Voici le plan de ta maison 🏠 ! Installe-la où tu veux : ouvre ton sac, choisis  »
- 0:02 on me dit : « Mme Brindille: Et il faut aussi une mairie ! Pour commencer, une simple tente ; on construira u »
- 0:05 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:07 le jeu m'affiche « Mme Brindille a planté sa tente. »
- 0:07 ✅ posé : plan_maison
- 0:08 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:08 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 0:10 le jeu m'affiche « Ta maison est prête. Bienvenue chez toi ! »
- 0:12 ⚠️ Le joueur est caché derrière : bâtiment tente
- 6:01 ⚠️ Bloqué sur la même étape de l'histoire depuis 6 minutes : « Récupérer les plans auprès de Mme Brindille. »
- 30:01 ⚠️ Insecte « Phalène d'hiver » sous le sol

## 4. Mesures brutes

| Mesure | Valeur |
|---|---|
| blocages contre un obstacle | 2 |
| conversations | 1 |
| poses réussies | 2 |
| ramassages notifiés | 3 |
| secondes joueur caché | 1 |
| trajets réussis | 897288620 |
| cases essayées avant de trouver une place | médiane 5 · moyenne 3.5 · 2 mesures |
| durée poser plan_maison | médiane 2.3 · moyenne 1.9 · 2 mesures |

Images calculées : 696 · temps moyen de calcul d'une image (sans le dessin) 1.2 ms · images lentes (> 50 ms) 1 · pire 60.5 ms

**Étapes atteintes (médiane, en secondes après le début)**

- posé : plan_maison : 7 s (1 partie(s))

**Messages les plus vus**

- ×2 « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- ×1 « 🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac. »
- ×1 « Mme Brindille a planté sa tente. »
- ×1 « Ta maison est prête. Bienvenue chez toi ! »

**Causes des blocages en marchant**

- décor solide (mur, muret, étal, clôture…) : 2

**Conversations par personnage** : Mme Brindille 1

## 5. Ce que les bots ne savent pas juger

- La beauté, l'ambiance, si un modèle « ressemble » à ce qu'il doit être : les captures servent à ça, il faut les regarder.
- Le plaisir réel : les règles ci-dessus repèrent les signes connus de frustration (attente, répétition, échec, blocage), pas le fun.
- Le jeu à deux en réseau : non testé ici.
