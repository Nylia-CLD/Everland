# Rapport des bots testeurs — 21/12/2026 13:09:29

**13 parties** (13 terminées normalement, issues : fini ×13), **38.1 minutes** de jeu au total, 150 s par partie.

Résumé : **0 bloquants**, **1 bugs**, **16 gênes**, **2 idées**, **0 erreurs JavaScript différentes**.

| Profil | Parties | Minutes | Problèmes notés |
|---|---|---|---|
| bucheron — Coupe du bois en boucle, vend, recommence | 1 | 2.6 | 14 |
| fossiles — Creuse les trous à fossiles et les apporte au musée | 1 | 2.6 | 11 |
| banal — Partie banale depuis zéro : suit l'histoire et vit sa vie, avec des goûts différents à chaque partie | 1 | 5.2 | 12 |
| pecheur — Pêche en boucle avec des réflexes plus ou moins rapides | 1 | 2.7 | 7 |
| insectes — Chasse les insectes au filet | 1 | 2.7 | 17 |
| perche — Saute les rivières à la perche, grimpe à l'échelle | 1 | 2.7 | 9 |
| outils — Essaie chaque outil sur chaque chose et note ce qui ne réagit pas | 1 | 2.7 | 21 |
| batiments — Entre dans chaque bâtiment, longe les murs, touche tout, ressort | 1 | 2.6 | 10 |
| dialogues — Parle à tous les personnages et essaie tous les choix | 1 | 3 | 30 |
| economie — Mesure ce que rapporte chaque activité et analyse les prix | 1 | 2.6 | 11 |
| apparence — Change de tenue et d'apparence, ouvre toutes les applis du téléphone | 1 | 3.2 | 6 |
| aleatoire — Appuie sur n'importe quelle touche, clique n'importe où | 1 | 2.5 | 18 |
| absurde — Fait exprès des choses bizarres (foncer dans les murs, spammer, entrer/sortir…) | 1 | 3 | 15 |

## 1. Bugs et problèmes trouvés

### 1. 🟠 Bug — Le jeu se fige plus d'une seconde
- Vu **2 fois** dans **2 partie(s)** (profils : outils, batiments) · catégorie : lenteur
- Détails : `{"ms":[2024],"pendant":["Action (outil shovel)"]}`

### 2. 🟡 Gêne — Le joueur est caché derrière : arbre
- Vu **99 fois** dans **10 partie(s)** (profils : bucheron, fossiles, banal, insectes, perche, outils, dialogues, economie, aleatoire, absurde) · catégorie : camera
- Où : île (x 0.5, z 24.7) ; île (x -1.3, z 21.4) ; île (x -5.5, z 23.1) ; île (x -10.5, z 25.5)
- Capture : ![](captures/p3-fossiles-1.jpg)
- Capture : ![](captures/p6-perche-2.jpg)

### 3. 🟡 Gêne — Arbre dans l'emprise d'un bâtiment (ou de sa clôture)
- Vu **32 fois** dans **9 partie(s)** (profils : bucheron, pecheur, insectes, outils, batiments, dialogues, economie, apparence, absurde) · catégorie : placement
- Où : île (x 29.5, z 4.5) ; île (x 37.5, z 4.5) ; île (x 29.5, z 4.5) ; île (x 37.5, z 4.5)
- Capture : ![](captures/p2-bucheron-2.jpg)
- Capture : ![](captures/p4-pecheur-2.jpg)

### 4. 🟡 Gêne — Le joueur est caché derrière : bâtiment musee
- Vu **23 fois** dans **9 partie(s)** (profils : bucheron, pecheur, insectes, outils, batiments, dialogues, economie, apparence, absurde) · catégorie : camera
- Où : île (x 7.5, z 24.5) ; île (x 7.5, z 24.5) ; île (x 7.5, z 24.5) ; île (x 7.5, z 24.5)
- Capture : ![](captures/p2-bucheron-1.jpg)
- Capture : ![](captures/p4-pecheur-1.jpg)

### 5. 🟡 Gêne — Fausse pente : une pente bloque le joueur sans contour de falaise
- Vu **97 fois** dans **8 partie(s)** (profils : fossiles, banal, insectes, perche, outils, dialogues, economie, absurde) · catégorie : collision
- Où : île (x 9.7, z 10.7) ; île (x -15.3, z -4) ; île (x -20.6, z -5.9) ; île (x -18.1, z -4.9)
- Détails : `{"cause":"pente trop raide sans falaise visible"}`
- Capture : ![](captures/p3-fossiles-2.jpg)
- Capture : ![](captures/p6-perche-1.jpg)

### 6. 🟡 Gêne — Le joueur est caché derrière : bâtiment mairie
- Vu **20 fois** dans **5 partie(s)** (profils : banal, outils, dialogues, economie, absurde) · catégorie : camera
- Où : île (x 2.7, z 24.9) ; île (x 6.5, z 24.9) ; île (x 6.6, z 20.7) ; île (x 4.7, z 13.5)
- Capture : ![](captures/p1-banal-2.jpg)

### 7. 🟡 Gêne — Une grande alerte s'affiche en plus de la notification de ramassage
- Vu **18 fois** dans **5 partie(s)** (profils : banal, outils, dialogues, apparence, aleatoire) · catégorie : notification
- Objets concernés : Établi, Coffre, Buisson, Billet d'avion, Fauteuil, Fauteuil à coussins, Grand lit bleu
- Détails : `{"alerte":"🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac."}`

### 8. 🟡 Gêne — Difficile d'entrer dans « mairie » en marchant vers la porte
- Vu **8 fois** dans **3 partie(s)** (profils : banal, batiments, dialogues) · catégorie : batiment
- Où : île (x 4.5, z 30.5) ; île (x 5.5, z 23.5) ; île (x 5.5, z 23.5)

### 9. 🟡 Gêne — Le joueur est caché derrière : bâtiment house
- Vu **5 fois** dans **3 partie(s)** (profils : outils, batiments, dialogues) · catégorie : camera
- Où : île (x -14.3, z 23.5) ; île (x 0.8, z 30.3) ; île (x -14.3, z 21.8) ; île (x -16, z 24.3)

### 10. 🟡 Gêne — Le joueur est caché derrière : bâtiment boutique
- Vu **4 fois** dans **3 partie(s)** (profils : pecheur, dialogues, absurde) · catégorie : camera
- Où : île (x 16.2, z 15.9) ; île (x 20.5, z 18.7) ; île (x 16.4, z 18.8) ; île (x 19.3, z 17.3)

### 11. 🟡 Gêne — Le joueur est caché derrière : bâtiment aeroport
- Vu **19 fois** dans **2 partie(s)** (profils : batiments, dialogues) · catégorie : camera
- Où : île (x -3.9, z 39) ; île (x -5.2, z 38.7) ; île (x -4.5, z 38.5) ; île (x -6.4, z 38.8)

### 12. 🟡 Gêne — Le lancer refuse de partir alors que l'eau est juste devant
- Vu **2 fois** dans **2 partie(s)** (profils : pecheur, economie) · catégorie : peche
- Où : île (x 11, z 10.2) ; île (x 12.3, z 17.2)
- Détails : `{"message":"J'ai attrapé : Poisson rouge ! (Commun)"}`

### 13. 🟡 Gêne — Difficile d'entrer dans « aeroport » en marchant vers la porte
- Vu **2 fois** dans **2 partie(s)** (profils : batiments, dialogues) · catégorie : batiment
- Où : île (x -9.1, z 49.4) ; île (x -9.1, z 49.4)

### 14. 🟡 Gêne — Le jeu saccade (une image prend plus de 0,3 s)
- Vu **1 fois** dans **1 partie(s)** (profils : bucheron) · catégorie : lenteur
- Détails : `{"ms":[715],"pendant":["Action (outil axe)"]}`

### 15. 🟡 Gêne — Le joueur est caché derrière : bâtiment tente
- Vu **1 fois** dans **1 partie(s)** (profils : banal) · catégorie : camera
- Où : île (x -0.6, z 19.3)
- Capture : ![](captures/p1-banal-1.jpg)

### 16. 🟡 Gêne — Bloqué alors que le jeu dit la place libre (à vérifier sur la capture)
- Vu **1 fois** dans **1 partie(s)** (profils : perche) · catégorie : collision
- Où : île (x -0.7, z 1.4)

### 17. 🟡 Gêne — Difficile d'entrer dans « musee » en marchant vers la porte
- Vu **1 fois** dans **1 partie(s)** (profils : batiments) · catégorie : batiment
- Où : île (x 9.5, z 31.7)

### 18. 💡 Idée — Une grande alerte s'affiche en plus de la notification (prise d'un poisson ou d'un insecte)
- Vu **14 fois** dans **4 partie(s)** (profils : banal, pecheur, insectes, economie) · catégorie : notification
- Objets concernés : Vulcain, Carpe, Poisson rouge, Cloporte, Gardon
- Détails : `{"alerte":"J'ai attrapé : Vulcain ! (Commun) (nouveau !)"}`

### 19. 💡 Idée — La hache sur un arbre « round » ne donne rien et n'affiche aucun message
- Vu **4 fois** dans **1 partie(s)** (profils : bucheron) · catégorie : outil

## 3. Le regard des joueurs

_Règles tirées de ce que remarquent les joueurs de ces genres, appliquées aux mesures des bots. Les chiffres sont des preuves, les idées sont des propositions à valider._

### Joueur·se « île cosy » (collection, ambiance, personnages)

- **La pêche est confortable** — 11 poissons pour 12 lancers
- **Le mini-jeu de pêche à jauge** — 12 combats ; réussite des bots débutants 100 %, des bots habiles 50 % ; durée médiane 2.2 s ; temps dans la zone verte 100 %  
  → Difficulté raisonnable.
- **Les personnages répètent les mêmes phrases** — « Mme Brindille : Bonjour Tom ! 🦕 Musée : apporter #trouvailles différentes (pois » ×9 dans une même partie ; « Mme Brindille : Pour convaincre le Prof. Mottie de venir, il me faut #trouvaille » ×7 dans une même partie  
  → Plus de répliques par personnage, varier selon l'heure, la saison, l'amitié ; ne pas redire la même phrase deux fois de suite.
- **Message vu très souvent** — « Encore un coup pour abattre l'arbre… » ×12  
  → Si un message revient tout le temps, il doit devenir discret (icône, son) ou disparaître.

### Joueur·se « bac à sable » (récolte, construction, liberté)

- **Le rendement du bois** — 4.5 objets par arbre, 6 coups par arbre, 1.9 bois/minute (tous bots confondus)  
  → Rendement correct : vérifier que les arbres repoussent pour ne pas raser l'île.
- **Coups de hache sans résultat** — 4 arbres frappés sans rien obtenir  
  → Donner un retour (copeaux, son, petite branche) même quand l'arbre ne lâche rien.
- **Les déplacements accrochent** — 10.2 blocages par minute ; causes : eau 99, pente trop raide sans falaise visible 97, falaise 87, bâtiment mairie 29  
  → Faire glisser le personnage le long des obstacles au lieu de l'arrêter net ; collisions plus rondes autour des arbres et des rochers.
- **Des endroits difficiles à atteindre** — 36 trajets abandonnés sur 193 (18.7 %)  
  → Ajouter des rampes ou des ponts, ou vérifier que ces endroits ne sont pas fermés par erreur.

### Joueur·se « gestion / économie »

- **Ce que rapporte chaque activité** — rocher 10201.9 Poufs/min · insecte 1899.6 Poufs/min · couper 1613.7 Poufs/min · pecher 219 Poufs/min · creuser 0 Poufs/min · herbe 0 Poufs/min · secouer 0 Poufs/min
- **Fourchettes de prix par type** — food 50–1650 · fruit 40–250 · misc 0–10000 · shell 60–3200 · material 5–6000 · flower 40–900 · fossil 900–4000 · plan 0–0 · furniture 200–28000
- **Objets à 0 Poufs** — pousse_poufs, sac_pieces, pouf_piece, pouf_pile, pouf_bourse, pouf_boite, pouf_coffret, plan_mairie, plan_maison, plan_musee, plan_boutique, plan_parcelle, plan_camping, plan_pont, plan_rampe  
  → Vérifier si c'est voulu (sinon ils ne se vendent pas).
- **Bêtes les plus chères / les moins chères** — Cœlacanthe 15000, Axolotl 12000, Esturgeon 10000 … Gerris 130, Sardine 120, Fourmi 80

### Pour tous

- **Actions que le bot n'a pas réussi à faire « à la main »** — entrer par la fonction du jeu ×11 · changer d'apparence par la fonction du jeu ×4 · entrer/sortir vite ×6  
  → Ce sont des endroits où l'interface n'est pas évidente (ou pas encore comprise par le bot) : à regarder.

## Récit d'une partie banale (vue par le bot)

**Partie 1** — 1000 Poufs à la fin, 0 pièce(s) au musée, bâtiments : aeroport, house, mairie, boutique. Objectif affiché à la fin : « 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 2/4. »

- 0:02 le jeu m'affiche « 🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac. »
- 0:02 on me dit : « Mme Brindille: Bonjour Tom ! Je suis Mme Brindille, je m'occupe de l'île et de ses habitants. B »
- 0:02 on me dit : « Mme Brindille: Voici le plan de ta maison 🏠 ! Installe-la où tu veux : ouvre ton sac, choisis  »
- 0:02 on me dit : « Mme Brindille: Et il faut aussi une mairie ! Pour commencer, une simple tente ; on construira u »
- 0:02 ⚠️ Une grande alerte s'affiche en plus de la notification pour « Établi »
- 0:02 ⚠️ Une grande alerte s'affiche en plus de la notification pour « Coffre »
- 0:05 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:07 le jeu m'affiche « La tente de Mme Brindille est installée ! ⛺ »
- 0:07 ✅ posé : plan_maison
- 0:08 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:08 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 0:10 le jeu m'affiche « Ta maison est construite ! 🏠 »
- 0:13 le jeu m'affiche « J'ai attrapé : Vulcain ! (Commun) (nouveau !) »
- 0:15 ⚠️ Le joueur est caché derrière : bâtiment tente
- 0:20 le jeu m'affiche « Mairie (tente provisoire) »
- 0:23 on me dit : « Mme Brindille: Voici pour toi : Plan de la mairie, Plan de la boutique, Fontaine, Banc du parc, »
- 0:23 on me dit : « Mme Brindille: Astuce : avec la touche M (ou l'appli Aménager du téléphone), tu peux ensuite dé »
- 0:27 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:27 ✅ quête : 🏛️ Poser la mairie (plan dans le sac). 🛒 Poser la boutique (plan dans le sac).
- 0:28 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 0:30 le jeu m'affiche « La mairie est construite ! Va jeter un œil à l'intérieur. »
- 0:30 ✅ posé : plan_mairie
- 0:30 ✅ quête : 🛒 Poser la boutique (plan dans le sac).
- 0:31 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:31 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 0:33 le jeu m'affiche « La boutique est construite ! Va jeter un œil à l'intérieur. »
- 0:33 ✅ posé : plan_boutique
- 0:33 ✅ quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 0
- 0:36 ⚠️ Le joueur est caché derrière : bâtiment mairie
- 1:08 ⚠️ Difficile d'entrer dans « mairie » en marchant vers la porte
- 1:09 le jeu m'affiche « Mairie »
- 1:14 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 1:14 on me dit : « Mme Brindille: Oh, Vulcain ! Merci ! Encore 3 et on pourra construire le musée. »
- 1:18 ✅ quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 1
- 1:36 le jeu m'affiche « J'ai attrapé : Carpe ! (Commun) (nouveau !) »
- 1:41 ⚠️ Fausse pente : une pente bloque le joueur sans contour de falaise
- 2:02 le jeu m'affiche « J'ai attrapé : Carpe ! (Commun) »
- 2:09 le jeu m'affiche « Mets-toi face à l'eau pour lancer. »
- 2:09 ⚠️ Le joueur est caché derrière : arbre
- 2:22 le jeu m'affiche « Mairie »
- 2:25 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 2:26 on me dit : « Mme Brindille: Oh, Carpe ! Merci ! Encore 2 et on pourra construire le musée. »
- 2:29 ✅ quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 2
- 2:33 le jeu m'affiche « Avance contre la porte un instant. »
- 2:36 le jeu m'affiche « Mairie »
- 2:40 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 2:41 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 2:49 le jeu m'affiche « Avance contre la porte un instant. »
- 2:51 le jeu m'affiche « Mairie »
- 2:56 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 2:57 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 3:05 le jeu m'affiche « Avance contre la porte un instant. »
- 3:07 le jeu m'affiche « Mairie »
- 3:11 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 3:12 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 3:20 le jeu m'affiche « Avance contre la porte un instant. »
- 3:22 le jeu m'affiche « Mairie »
- 3:26 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »

## 4. Mesures brutes

| Mesure | Valeur |
|---|---|
| activité choisie : couper | 2 |
| activité choisie : insecte | 2 |
| activité choisie : parler | 3 |
| activité choisie : pecher | 2 |
| apparences essayées | 4 |
| applis du téléphone vues | 56 |
| arbres frappés : birch | 2 |
| arbres frappés : cherry | 1 |
| arbres frappés : fruit | 3 |
| arbres frappés : palm | 1 |
| arbres frappés : round | 9 |
| arbres frappés | 16 |
| blocages contre un obstacle | 389 |
| bois obtenu : birch | 10 |
| bois obtenu : cherry | 8 |
| bois obtenu : fruit | 24 |
| bois obtenu : palm | 5 |
| bois obtenu : round | 25 |
| bois récolté | 72 |
| changements de lieu | 16 |
| choix sans effet visible | 1 |
| chutes animées depuis un arbre | 46 |
| combats à la jauge | 12 |
| conversations | 1 |
| coups de filet ratés | 2 |
| coups de hache sans rien obtenir | 4 |
| entrées au hasard | 356 |
| entrées ratées | 11 |
| entrées réussies | 15 |
| insecte : Cloporte | 1 |
| insecte : Vulcain | 2 |
| insectes attrapés | 3 |
| lancers ratés (pas de ligne) | 2 |
| lancers | 12 |
| objets de musée mais pas de musée | 2 |
| objets tombés observés | 79 |
| parler sans réponse | 1 |
| pierres et minerais récoltés | 10 |
| points d'intérêt testés | 3 |
| poisson : Carpe | 7 |
| poisson : Gardon | 1 |
| poisson : Poisson rouge | 3 |
| poissons attrapés | 11 |
| poissons échappés pendant la jauge | 1 |
| poses réussies | 4 |
| ramassages notifiés | 135 |
| rochers frappés | 3 |
| scénario absurde : changer d'outil en pleine action | 4 |
| scénario absurde : entrer et sortir 6 fois très vite | 1 |
| scénario absurde : foncer dans un mur 15 s | 3 |
| scénario absurde : ouvrir le sac pendant la pêche | 1 |
| scénario absurde : pousser un personnage | 1 |
| scénario absurde : s'asseoir puis bouger tout de suite | 2 |
| scénario absurde : sauter sur le bord d'un pont | 1 |
| scénario absurde : vider tout le sac par terre | 2 |
| scénario absurde : vue de dessus en marchant | 1 |
| secondes joueur caché | 171 |
| tenues essayées | 20 |
| trajets abandonnés | 36 |
| trajets réussis | 157 |
| trous creusés avec trouvaille | 3 |
| trouvé : Ammonite | 1 |
| trouvé : Dent de dino | 1 |
| trouvé : Fossile mystère | 1 |
| visites à Mme Brindille pour l'histoire | 10 |
| Poufs/minute : couper | médiane 1613.7 · moyenne 1613.7 · 1 mesures |
| Poufs/minute : creuser | médiane 0 · moyenne 0 · 1 mesures |
| Poufs/minute : herbe | médiane 0 · moyenne 0 · 1 mesures |
| Poufs/minute : insecte | médiane 1899.6 · moyenne 1899.6 · 1 mesures |
| Poufs/minute : pecher | médiane 204.5 · moyenne 219 · 3 mesures |
| Poufs/minute : rocher | médiane 3345.9 · moyenne 10201.9 · 3 mesures |
| Poufs/minute : secouer | médiane 0 · moyenne 0 · 1 mesures |
| attente avant touche (s) | médiane 8.7 · moyenne 9.1 · 12 mesures |
| cases essayées avant de trouver une place | médiane 6 · moyenne 11 · 4 mesures |
| coups de hache par arbre | médiane 6 · moyenne 6 · 16 mesures |
| distance d'exploration (m) | médiane 40.9 · moyenne 1832 · 7 mesures |
| durée attraper un insecte | médiane 11.1 · moyenne 9.7 · 3 mesures |
| durée couper un arbre | médiane 12.2 · moyenne 12.9 · 16 mesures |
| durée creuser un trou | médiane 7.8 · moyenne 8.8 · 3 mesures |
| durée du combat gagné (s) | médiane 2.2 · moyenne 2.6 · 11 mesures |
| durée du combat à la jauge (s) | médiane 2.2 · moyenne 2.5 · 12 mesures |
| durée entrer dans aeroport | médiane 36.6 · moyenne 36.6 · 1 mesures |
| durée entrer dans mairie | médiane 36.6 · moyenne 36.6 · 1 mesures |
| durée entrer dans musee | médiane 37.2 · moyenne 37.2 · 1 mesures |
| durée frapper un rocher | médiane 9.4 · moyenne 8.8 · 3 mesures |
| durée poser plan_boutique | médiane 2.2 · moyenne 2.2 · 1 mesures |
| durée poser plan_mairie | médiane 2.4 · moyenne 2.4 · 1 mesures |
| durée poser plan_maison | médiane 2.3 · moyenne 1.9 · 2 mesures |
| durée pêcher un poisson | médiane 19.9 · moyenne 20.6 · 11 mesures |
| durée ramasser un objet | médiane 0.7 · moyenne 0.8 · 67 mesures |
| durée sortir de aeroport | médiane 0 · moyenne 0 · 1 mesures |
| durée sortir de mairie | médiane 1.6 · moyenne 1.6 · 1 mesures |
| durée sortir de musee | médiane 2.4 · moyenne 2.4 · 1 mesures |
| durée traverser l'île | médiane 4.3 · moyenne 4.3 · 1 mesures |
| temps passé dans la zone verte (%) | médiane 100 · moyenne 87.2 · 12 mesures |

Images calculées : 129953 · temps moyen de calcul d'une image (sans le dessin) 1.1 ms · images lentes (> 50 ms) 10 · pire 2223.5 ms

**Étapes atteintes (médiane, en secondes après le début)**

- posé : plan_maison : 7 s (1 partie(s))
- quête : 🏛️ Poser la mairie (plan dans le sac). 🛒 Poser la boutique (plan dans le sac). : 27 s (1 partie(s))
- posé : plan_mairie : 30 s (1 partie(s))
- quête : 🛒 Poser la boutique (plan dans le sac). : 30 s (1 partie(s))
- posé : plan_boutique : 33 s (1 partie(s))
- quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 0 : 33 s (1 partie(s))
- quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 1 : 78 s (1 partie(s))
- quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 2 : 149 s (1 partie(s))
- entré : aeroport : 37 s (1 partie(s))
- entré : mairie : 88 s (1 partie(s))
- entré : musee : 145 s (1 partie(s))

**Messages les plus vus**

- ×12 « Encore un coup pour abattre l'arbre… »
- ×12 « L'arbre est abattu ! (pelle sur la souche pour l'enlever) »
- ×12 « Mairie »
- ×12 « Cet objet se vend à la boutique (ou se donne au musée). »
- ×9 « Mode aménagement : l'objet entouré en jaune peut être pris avec Espace. Tu peux continuer à jouer normalement. »
- ×8 « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- ×8 « Mode aménagement terminé »
- ×6 « Mets-toi face à l'eau pour lancer. »
- ×6 « Mochi n'est pas chez lui pour l'instant… La porte est fermée. »
- ×5 « J'ai attrapé : Carpe ! (Commun) »
- ×5 « Avance contre la porte un instant. »
- ×4 « 📦 Fauteuil commandé : livré dans ton sac ! »
- ×4 « 📦 Fauteuil à coussins commandé : livré dans ton sac ! »
- ×4 « 📦 Grand lit bleu commandé : livré dans ton sac ! »
- ×2 « 🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac. »

**Causes des blocages en marchant**

- eau : 99
- pente trop raide sans falaise visible : 97
- falaise : 87
- bâtiment mairie : 29
- mur ou meuble (intérieur) : 27
- décor solide (mur, muret, étal, clôture…) : 15
- bâtiment : 12
- bâtiment house : 6
- arbre : 5
- personnage : 4
- rocher : 3
- pont (rambarde) : 2
- rien (le jeu dit que la place est libre : objet posé, clôture ou carte de collisions ?) : 1
- bâtiment boutique : 1
- bâtiment musee : 1

**Outil × cible : ce qui se passe**

- rod → bush : message : Mets-toi face à l'eau pour lancer.
- rod → rock : message : Mets-toi face à l'eau pour lancer.
- rod → tree : message : Mets-toi face à l'eau pour lancer.
- rod → weed : effet
- shovel → bush : effet
- shovel → eau : message : On ne creuse pas dans l'eau !
- shovel → rock : effet
- shovel → tree : message : La pelle ne sert à rien sur un arbre : secoue-le les mains v
- shovel → weed : effet

**Conversations par personnage** : Mme Brindille 1

## 5. Ce que les bots ne savent pas juger

- La beauté, l'ambiance, si un modèle « ressemble » à ce qu'il doit être : les captures servent à ça, il faut les regarder.
- Le plaisir réel : les règles ci-dessus repèrent les signes connus de frustration (attente, répétition, échec, blocage), pas le fun.
- Le jeu à deux en réseau : non testé ici.
