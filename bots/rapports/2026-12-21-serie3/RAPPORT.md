# Rapport des bots testeurs — 21/12/2026 07:50:32

**19 parties** (19 terminées normalement, issues : fini ×19), **69.2 minutes** de jeu au total, ? s par partie.

Résumé : **0 bloquants**, **4 bugs**, **16 gênes**, **2 idées**, **0 erreurs JavaScript différentes**.

| Profil | Parties | Minutes | Problèmes notés |
|---|---|---|---|
| banal — Partie banale depuis zéro : suit l'histoire et vit sa vie, avec des goûts différents à chaque partie | 2 | 12.4 | 52 |
| bucheron — Coupe du bois en boucle, vend, recommence | 2 | 6.6 | 26 |
| fossiles — Creuse les trous à fossiles et les apporte au musée | 2 | 6.2 | 18 |
| pecheur — Pêche en boucle avec des réflexes plus ou moins rapides | 2 | 6.9 | 19 |
| insectes — Chasse les insectes au filet | 2 | 7.4 | 44 |
| perche — Saute les rivières à la perche, grimpe à l'échelle | 2 | 6.9 | 33 |
| outils — Essaie chaque outil sur chaque chose et note ce qui ne réagit pas | 1 | 3.2 | 20 |
| batiments — Entre dans chaque bâtiment, longe les murs, touche tout, ressort | 1 | 3.5 | 12 |
| dialogues — Parle à tous les personnages et essaie tous les choix | 1 | 3.4 | 23 |
| apparence — Change de tenue et d'apparence, ouvre toutes les applis du téléphone | 1 | 3.4 | 6 |
| economie — Mesure ce que rapporte chaque activité et analyse les prix | 1 | 3.3 | 20 |
| aleatoire — Appuie sur n'importe quelle touche, clique n'importe où | 1 | 3 | 8 |
| absurde — Fait exprès des choses bizarres (foncer dans les murs, spammer, entrer/sortir…) | 1 | 3.1 | 14 |

## 1. Bugs et problèmes trouvés

### 1. 🟠 Bug — Insecte « Vulcain » sous le sol
- Vu **3 fois** dans **3 partie(s)** (profils : banal, insectes, perche) · catégorie : placement
- Où : île (x -0.1, z -15) ; île (x 29.2, z -5) ; île (x -17.4, z -13.9)
- Capture : ![](captures/p14-banal-1.jpg)
- Capture : ![](captures/p18-insectes-1.jpg)

### 2. 🟠 Bug — Impossible de ressortir de « musee » en marchant vers la porte
- Vu **1 fois** dans **1 partie(s)** (profils : batiments) · catégorie : batiment
- Où : intérieur:musee (x 2992.5, z 3006.3)

### 3. 🟠 Bug — Insecte « Papillon de nuit » sous le sol
- Vu **1 fois** dans **1 partie(s)** (profils : economie) · catégorie : placement
- Où : île (x -22, z -15.8)
- Capture : ![](captures/p11-economie-1.jpg)

### 4. 🟠 Bug — Insecte « Phalène d'hiver » sous le sol
- Vu **1 fois** dans **1 partie(s)** (profils : economie) · catégorie : placement
- Où : île (x -11.2, z -28.1)
- Capture : ![](captures/p11-economie-2.jpg)

### 5. 🟡 Gêne — Le joueur est caché derrière : arbre
- Vu **129 fois** dans **17 partie(s)** (profils : banal, bucheron, fossiles, pecheur, insectes, perche, outils, batiments, dialogues, economie, aleatoire, absurde) · catégorie : camera
- Où : île (x -4.6, z 25.5) ; île (x -22.7, z 10.9) ; île (x -25.2, z -1.7) ; île (x -27.2, z -1.7)
- Capture : ![](captures/p3-fossiles-2.jpg)
- Capture : ![](captures/p6-perche-1.jpg)

### 6. 🟡 Gêne — Fausse pente : une pente bloque le joueur sans contour de falaise
- Vu **215 fois** dans **15 partie(s)** (profils : banal, bucheron, fossiles, pecheur, insectes, perche, outils, dialogues, economie, absurde) · catégorie : collision
- Où : île (x 6.4, z 13.4) ; île (x -18.4, z -2.6) ; île (x -25, z -1.7) ; île (x -22.5, z -1.7)
- Détails : `{"cause":"pente trop raide sans falaise visible"}`
- Capture : ![](captures/p3-fossiles-1.jpg)

### 7. 🟡 Gêne — Arbre dans l'emprise d'un bâtiment (ou de sa clôture)
- Vu **46 fois** dans **13 partie(s)** (profils : banal, bucheron, pecheur, insectes, outils, batiments, dialogues, apparence, economie, absurde, fossiles, perche) · catégorie : placement
- Où : île (x -12.5, z 38.5) ; île (x 29.5, z 4.5) ; île (x 37.5, z 4.5) ; île (x 29.5, z 4.5)
- Capture : ![](captures/p1-banal-1.jpg)
- Capture : ![](captures/p2-bucheron-1.jpg)

### 8. 🟡 Gêne — Le joueur est caché derrière : bâtiment musee
- Vu **31 fois** dans **12 partie(s)** (profils : bucheron, pecheur, insectes, outils, batiments, dialogues, apparence, economie, absurde, fossiles, perche) · catégorie : camera
- Où : île (x 7.4, z 24.5) ; île (x 7.5, z 24.5) ; île (x 7.5, z 24.5) ; île (x 7.5, z 24.5)
- Capture : ![](captures/p4-pecheur-1.jpg)
- Capture : ![](captures/p5-insectes-1.jpg)

### 9. 🟡 Gêne — Une grande alerte s'affiche en plus de la notification de ramassage
- Vu **24 fois** dans **8 partie(s)** (profils : perche, outils, dialogues, apparence, aleatoire, banal, bucheron, insectes) · catégorie : notification
- Objets concernés : Établi, Coffre, Buisson, Billet d'avion, Fauteuil, Fauteuil à coussins, Grand lit bleu
- Détails : `{"alerte":"🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac."}`

### 10. 🟡 Gêne — Le joueur est caché derrière : bâtiment mairie
- Vu **67 fois** dans **6 partie(s)** (profils : banal, bucheron, insectes, outils, economie) · catégorie : camera
- Où : île (x -22.1, z -1.8) ; île (x -23.3, z -1.8) ; île (x -23, z -1.1) ; île (x -21.5, z 2.8)

### 11. 🟡 Gêne — Le joueur est caché derrière : bâtiment boutique
- Vu **19 fois** dans **6 partie(s)** (profils : pecheur, dialogues, absurde, fossiles, perche) · catégorie : camera
- Où : île (x 15.9, z 16.4) ; île (x 16.4, z 18.8) ; île (x 16.7, z 18.4) ; île (x 15.7, z 16.5)

### 12. 🟡 Gêne — Le joueur est caché derrière : bâtiment house
- Vu **17 fois** dans **6 partie(s)** (profils : insectes, outils, economie, absurde, fossiles, perche) · catégorie : camera
- Où : île (x 6.9, z 9.7) ; île (x 1.5, z 5.7) ; île (x 2.2, z 29.7) ; île (x 21.3, z 9.7)

### 13. 🟡 Gêne — Bloqué alors que le jeu dit la place libre (à vérifier sur la capture)
- Vu **6 fois** dans **5 partie(s)** (profils : banal, batiments, insectes, perche) · catégorie : collision
- Où : île (x -24.9, z -1.7) ; voyage:fleurs (x 0.2, z 24) ; île (x 0.8, z 29.9) ; île (x 1.2, z 32.7)
- Capture : ![](captures/p18-insectes-3.jpg)

### 14. 🟡 Gêne — Difficile d'entrer dans « mairie » en marchant vers la porte
- Vu **12 fois** dans **4 partie(s)** (profils : banal, batiments, dialogues) · catégorie : batiment
- Où : île (x -20.5, z 8.5) ; île (x 5.5, z 23.5) ; île (x 5.5, z 23.5) ; île (x -1.5, z 35.5)

### 15. 🟡 Gêne — Le joueur est caché derrière : bâtiment aeroport
- Vu **20 fois** dans **2 partie(s)** (profils : batiments, dialogues) · catégorie : camera
- Où : île (x -4.1, z 39) ; île (x -8.5, z 38.2) ; île (x -6.5, z 38.8) ; île (x -5.9, z 38.9)

### 16. 🟡 Gêne — Le joueur est caché derrière : bâtiment tente
- Vu **2 fois** dans **2 partie(s)** (profils : banal) · catégorie : camera
- Où : île (x -19.1, z 27.3) ; île (x 8.7, z 24.5)
- Capture : ![](captures/p1-banal-2.jpg)

### 17. 🟡 Gêne — Difficile d'entrer dans « aeroport » en marchant vers la porte
- Vu **2 fois** dans **2 partie(s)** (profils : batiments, dialogues) · catégorie : batiment
- Où : île (x -9.1, z 49.4) ; île (x -9.1, z 49.4)

### 18. 🟡 Gêne — Difficile d'entrer dans « musee » en marchant vers la porte
- Vu **2 fois** dans **2 partie(s)** (profils : batiments, dialogues) · catégorie : batiment
- Où : île (x 9.5, z 31.7) ; île (x 9.5, z 31.7)

### 19. 🟡 Gêne — Impossible de trouver une place pour « plan_boutique » autour du joueur (304 cases essayées)
- Vu **2 fois** dans **1 partie(s)** (profils : banal) · catégorie : placement
- Où : île (x -19, z 28.8)

### 20. 🟡 Gêne — Le lancer refuse de partir alors que l'eau est juste devant
- Vu **1 fois** dans **1 partie(s)** (profils : pecheur) · catégorie : peche
- Où : île (x 11.6, z 9.7)
- Détails : `{"message":"J'ai attrapé : Axolotl ! (Collector 🌟✨✨) (nouveau !)"}`

### 21. 💡 Idée — Une grande alerte s'affiche en plus de la notification (prise d'un poisson ou d'un insecte)
- Vu **27 fois** dans **7 partie(s)** (profils : banal, pecheur, insectes, economie) · catégorie : notification
- Objets concernés : Bernard-l'ermite rose, Poisson rouge, Carpe, Axolotl, Bernard-l'ermite, Papillon de nuit, Vulcain, Phalène d'hiver, Crabe vert, Perche, Carabe doré
- Détails : `{"alerte":"J'ai attrapé : Bernard-l'ermite rose ! (Commun) (nouveau !)"}`

### 22. 💡 Idée — La perche ne fait rien face à la rivière, sans aucun message pour expliquer pourquoi
- Vu **1 fois** dans **1 partie(s)** (profils : perche) · catégorie : perche
- Où : île (x 11.6, z -2.2)

## 3. Le regard des joueurs

_Règles tirées de ce que remarquent les joueurs de ces genres, appliquées aux mesures des bots. Les chiffres sont des preuves, les idées sont des propositions à valider._

### Joueur·se « île cosy » (collection, ambiance, personnages)

- **La pêche est confortable** — 19 poissons pour 22 lancers
- **Le mini-jeu de pêche à jauge** — 22 combats ; réussite des bots débutants 80 %, des bots habiles 92 % ; durée médiane 2.8 s ; temps dans la zone verte 90 %  
  → Difficulté raisonnable.
- **Les personnages répètent les mêmes phrases** — « Mme Brindille : Bonjour Tom ! 🦕 Musée : apporter #trouvailles différentes (pois » ×10 dans une même partie ; « Mme Brindille : Pour convaincre le Prof. Mottie de venir, il me faut #trouvaille » ×9 dans une même partie ; « Aperçu : Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? » ×5 dans une même partie  
  → Plus de répliques par personnage, varier selon l'heure, la saison, l'amitié ; ne pas redire la même phrase deux fois de suite.
- **Message vu très souvent** — « Mairie » ×19  
  → Si un message revient tout le temps, il doit devenir discret (icône, son) ou disparaître.

### Joueur·se « bac à sable » (récolte, construction, liberté)

- **Le rendement du bois** — 6 objets par arbre, 6 coups par arbre, 1.2 bois/minute (tous bots confondus)  
  → Rendement correct : vérifier que les arbres repoussent pour ne pas raser l'île.
- **Les déplacements accrochent** — 13.3 blocages par minute ; causes : falaise 314, eau 223, pente trop raide sans falaise visible 215, bâtiment mairie 42  
  → Faire glisser le personnage le long des obstacles au lieu de l'arrêter net ; collisions plus rondes autour des arbres et des rochers.
- **Des endroits difficiles à atteindre** — 91 trajets abandonnés sur 299 (30.4 %)  
  → Ajouter des rampes ou des ponts, ou vérifier que ces endroits ne sont pas fermés par erreur.
- **La perche** — 2 sauts réussis, 1 refusés  
  → La perche fonctionne bien.

### Joueur·se « gestion / économie »

- **Ce que rapporte chaque activité** — rocher 2227.9 Poufs/min · couper 1634.3 Poufs/min · insecte 1200.2 Poufs/min · pecher 0 Poufs/min · secouer 0 Poufs/min · creuser 0 Poufs/min · herbe 0 Poufs/min
- **Fourchettes de prix par type** — food 50–1650 · fruit 40–250 · misc 0–10000 · shell 60–3200 · material 5–6000 · flower 40–900 · fossil 900–4000 · plan 0–0 · furniture 200–28000
- **Objets à 0 Poufs** — pousse_poufs, sac_pieces, pouf_piece, pouf_pile, pouf_bourse, pouf_boite, pouf_coffret, plan_mairie, plan_maison, plan_musee, plan_boutique, plan_parcelle, plan_camping, plan_pont, plan_rampe  
  → Vérifier si c'est voulu (sinon ils ne se vendent pas).
- **Bêtes les plus chères / les moins chères** — Cœlacanthe 15000, Axolotl 12000, Esturgeon 10000 … Gerris 130, Sardine 120, Fourmi 80

### Pour tous

- **Actions que le bot n'a pas réussi à faire « à la main »** — entrer par la fonction du jeu ×16 · sortir par la fonction du jeu ×1 · changer d'apparence par la fonction du jeu ×4  
  → Ce sont des endroits où l'interface n'est pas évidente (ou pas encore comprise par le bot) : à regarder.

## Récit d'une partie banale (vue par le bot)

**Partie 1** — 1000 Poufs à la fin, 0 pièce(s) au musée, bâtiments : aeroport, house, mairie, boutique. Objectif affiché à la fin : « 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 1/4. »

- 0:01 le jeu m'affiche « 🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac. »
- 0:01 on me dit : « Mme Brindille: Bonjour Tom ! Je suis Mme Brindille, je m'occupe de l'île et de ses habitants. B »
- 0:01 on me dit : « Mme Brindille: Voici le plan de ta maison 🏠 ! Installe-la où tu veux : ouvre ton sac, choisis  »
- 0:01 on me dit : « Mme Brindille: Et il faut aussi une mairie ! Pour commencer, une simple tente ; on construira u »
- 0:01 ⚠️ Arbre dans l'emprise d'un bâtiment (ou de sa clôture)
- 0:05 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:06 le jeu m'affiche « La tente de Mme Brindille est installée ! ⛺ »
- 0:06 ✅ posé : plan_maison
- 0:07 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:08 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 0:09 le jeu m'affiche « Ta maison est construite ! 🏠 »
- 0:13 le jeu m'affiche « J'ai attrapé : Bernard-l'ermite rose ! (Commun) (nouveau !) »
- 0:15 ⚠️ Le joueur est caché derrière : bâtiment tente
- 0:17 le jeu m'affiche « Mairie (tente provisoire) »
- 0:19 on me dit : « Mme Brindille: Voici pour toi : Plan de la mairie, Plan de la boutique, Fontaine, Banc du parc, »
- 0:19 on me dit : « Mme Brindille: Astuce : avec la touche M (ou l'appli Aménager du téléphone), tu peux ensuite dé »
- 0:23 ✅ quête : 🏛️ Poser la mairie (plan dans le sac). 🛒 Poser la boutique (plan dans le sac).
- 0:24 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:24 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 0:26 ✅ posé : plan_mairie
- 0:26 ✅ quête : 🛒 Poser la boutique (plan dans le sac).
- 0:27 le jeu m'affiche « La mairie est construite ! Va jeter un œil à l'intérieur. »
- 0:27 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:27 ⚠️ Impossible de trouver une place pour « plan_boutique » autour du joueur (304 cases essayées)
- 0:29 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:32 ⚠️ Le joueur est caché derrière : arbre
- 0:48 ⚠️ Fausse pente : une pente bloque le joueur sans contour de falaise
- 1:05 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 1:05 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 1:07 le jeu m'affiche « La boutique est construite ! Va jeter un œil à l'intérieur. »
- 1:07 ✅ posé : plan_boutique
- 1:07 ✅ quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 0
- 1:15 le jeu m'affiche « Mairie »
- 1:18 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 1:19 on me dit : « Mme Brindille: Oh, Bernard-l'ermite rose ! Merci ! Encore 3 et on pourra construire le musée. »
- 1:23 ✅ quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 1
- 1:27 le jeu m'affiche « Avance contre la porte un instant. »
- 1:28 ⚠️ Difficile d'entrer dans « mairie » en marchant vers la porte
- 1:29 le jeu m'affiche « Mairie »
- 1:34 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 1:35 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 1:43 le jeu m'affiche « Avance contre la porte un instant. »
- 1:46 le jeu m'affiche « Mairie »
- 1:49 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 1:50 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 1:56 ⚠️ Le joueur est caché derrière : arbre
- 2:03 le jeu m'affiche « Mairie »
- 2:05 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 2:06 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 2:13 le jeu m'affiche « Avance contre la porte un instant. »
- 2:16 le jeu m'affiche « Mairie »
- 2:19 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 2:21 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 2:28 le jeu m'affiche « Avance contre la porte un instant. »
- 2:31 le jeu m'affiche « Mairie »
- 2:35 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 2:37 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 2:49 ⚠️ Le joueur est caché derrière : bâtiment mairie
- 2:53 ⚠️ Fausse pente : une pente bloque le joueur sans contour de falaise
- 3:04 ⚠️ Le joueur est caché derrière : arbre

**Partie 14** — 1000 Poufs à la fin, 0 pièce(s) au musée, bâtiments : aeroport, house, mairie, boutique, musee, house. Objectif affiché à la fin : « 🏡 Poser les parcelles (1/3 habitants installés). »

- 0:01 on me dit : « Mme Brindille: Bonjour Lou ! Je suis Mme Brindille, je m'occupe de l'île et de ses habitants. B »
- 0:01 on me dit : « Mme Brindille: Voici le plan de ta maison 🏠 ! Installe-la où tu veux : ouvre ton sac, choisis  »
- 0:01 on me dit : « Mme Brindille: Et il faut aussi une mairie ! Pour commencer, une simple tente ; on construira u »
- 0:01 le jeu m'affiche « 🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac. »
- 0:01 ⚠️ Une grande alerte s'affiche en plus de la notification pour « Établi »
- 0:01 ⚠️ Une grande alerte s'affiche en plus de la notification pour « Coffre »
- 0:04 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:05 le jeu m'affiche « La tente de Mme Brindille est installée ! ⛺ »
- 0:06 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:06 ✅ posé : plan_maison
- 0:07 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 0:08 le jeu m'affiche « Ta maison est construite ! 🏠 »
- 0:10 le jeu m'affiche « J'ai attrapé : Phalène d'hiver ! (Commun) (nouveau !) »
- 0:15 ⚠️ Le joueur est caché derrière : arbre
- 0:37 le jeu m'affiche « J'ai attrapé : Carpe ! (Commun) (nouveau !) »
- 0:45 ⚠️ Le joueur est caché derrière : arbre
- 0:48 ⚠️ Le joueur est caché derrière : bâtiment tente
- 0:51 ⚠️ Le joueur est caché derrière : arbre
- 0:58 le jeu m'affiche « Mairie (tente provisoire) »
- 1:00 on me dit : « Mme Brindille: Voici pour toi : Plan de la mairie, Plan de la boutique, Fontaine, Banc du parc, »
- 1:00 on me dit : « Mme Brindille: Astuce : avec la touche M (ou l'appli Aménager du téléphone), tu peux ensuite dé »
- 1:04 ✅ quête : 🏛️ Poser la mairie (plan dans le sac). 🛒 Poser la boutique (plan dans le sac).
- 1:05 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 1:05 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 1:07 ✅ posé : plan_mairie
- 1:07 ✅ quête : 🛒 Poser la boutique (plan dans le sac).
- 1:08 le jeu m'affiche « La mairie est construite ! Va jeter un œil à l'intérieur. »
- 1:08 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 1:09 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 1:11 le jeu m'affiche « La boutique est construite ! Va jeter un œil à l'intérieur. »
- 1:11 ✅ posé : plan_boutique
- 1:11 ✅ quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 0
- 1:22 ⚠️ Le joueur est caché derrière : arbre
- 1:25 le jeu m'affiche « Mairie »
- 1:27 on me dit : « Mme Brindille: Bonjour Lou ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 1:28 on me dit : « Mme Brindille: Oh, Phalène d'hiver ! Merci ! Encore 3 et on pourra construire le musée. »
- 1:31 ✅ quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 1
- 1:35 le jeu m'affiche « Avance contre la porte un instant. »
- 1:37 ⚠️ Difficile d'entrer dans « mairie » en marchant vers la porte
- 1:38 le jeu m'affiche « Mairie »
- 1:43 on me dit : « Mme Brindille: Bonjour Lou ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 1:44 on me dit : « Mme Brindille: Oh, Carpe ! Merci ! Encore 2 et on pourra construire le musée. »
- 1:48 ✅ quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 2
- 1:51 ⚠️ Le joueur est caché derrière : arbre
- 2:12 le jeu m'affiche « J'ai attrapé : Crabe vert ! (Commun) (nouveau !) »
- 2:12 ⚠️ Le joueur est caché derrière : arbre
- 2:17 le jeu m'affiche « Mairie »
- 2:20 on me dit : « Mme Brindille: Bonjour Lou ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 2:21 on me dit : « Mme Brindille: Oh, Crabe vert ! Merci ! Encore 1 et on pourra construire le musée. »
- 2:24 ✅ quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 3
- 2:28 le jeu m'affiche « Avance contre la porte un instant. »
- 2:31 le jeu m'affiche « Mairie »
- 2:35 on me dit : « Mme Brindille: Bonjour Lou ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 2:37 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 3:01 le jeu m'affiche « J'ai attrapé : Perche ! (Commun) (nouveau !) »
- 3:20 ⚠️ Fausse pente : une pente bloque le joueur sans contour de falaise
- 4:02 ⚠️ Le joueur est caché derrière : arbre

## 4. Mesures brutes

| Mesure | Valeur |
|---|---|
| activité choisie : couper | 1 |
| activité choisie : creuser | 5 |
| activité choisie : herbe | 2 |
| activité choisie : insecte | 4 |
| activité choisie : parler | 2 |
| activité choisie : pecher | 4 |
| activité choisie : rocher | 1 |
| activité choisie : secouer | 4 |
| apparences essayées | 4 |
| applis du téléphone vues | 56 |
| arbres frappés : cherry | 4 |
| arbres frappés : pine | 2 |
| arbres frappés : round | 8 |
| arbres frappés | 14 |
| arbres secoués avec succès | 2 |
| blocages contre un obstacle | 922 |
| bois obtenu : cherry | 32 |
| bois obtenu : pine | 10 |
| bois obtenu : round | 42 |
| bois récolté | 84 |
| changements de lieu | 27 |
| chutes animées depuis un arbre | 44 |
| combats à la jauge | 22 |
| conversations | 2 |
| coups de filet ratés | 3 |
| entrées au hasard | 419 |
| entrées ratées | 16 |
| entrées réussies | 26 |
| escaliers pris | 1 |
| hache impossible à prendre | 1 |
| insecte : Bernard-l'ermite rose | 1 |
| insecte : Bernard-l'ermite | 1 |
| insecte : Carabe doré | 1 |
| insecte : Coffre | 1 |
| insecte : Crabe vert | 1 |
| insecte : Papillon de nuit | 1 |
| insecte : Phalène d'hiver | 1 |
| insecte : Vulcain | 2 |
| insecte : Établi | 1 |
| insectes attrapés | 8 |
| insectes envolés | 1 |
| lancers ratés (pas de ligne) | 1 |
| lancers | 22 |
| mauvaises herbes arrachées | 1 |
| objets de musée mais pas de musée | 3 |
| objets tombés observés | 77 |
| pierres et minerais récoltés | 6 |
| points d'intérêt testés | 10 |
| poisson : Axolotl | 5 |
| poisson : Carpe | 5 |
| poisson : Perche | 1 |
| poisson : Poisson rouge | 8 |
| poissons attrapés | 19 |
| poissons échappés pendant la jauge | 3 |
| poses réussies | 10 |
| ramassages notifiés | 174 |
| rochers frappés | 2 |
| sauts à la perche refusés | 1 |
| sauts à la perche réussis | 2 |
| scénario absurde : aller au bord de la carte | 1 |
| scénario absurde : changer d'outil en pleine action | 2 |
| scénario absurde : foncer dans un mur 15 s | 1 |
| scénario absurde : pousser un personnage | 2 |
| scénario absurde : sauter sur le bord d'un pont | 1 |
| scénario absurde : spammer Action 40 fois devant un arbre | 1 |
| scénario absurde : vider tout le sac par terre | 2 |
| scénario absurde : vue de dessus en marchant | 1 |
| secondes joueur caché | 285 |
| secouages sans résultat | 2 |
| tenues essayées | 20 |
| trajets abandonnés | 91 |
| trajets réussis | 208 |
| trous creusés avec trouvaille | 1 |
| trouvé : Trilobite | 1 |
| visites à Mme Brindille pour l'histoire | 18 |
| échelles réussies | 1 |
| échelles sans effet | 1 |
| Poufs/minute : couper | médiane 0 · moyenne 1634.3 · 3 mesures |
| Poufs/minute : creuser | médiane 0 · moyenne 0 · 1 mesures |
| Poufs/minute : herbe | médiane 0 · moyenne 0 · 1 mesures |
| Poufs/minute : insecte | médiane 2400.3 · moyenne 1200.2 · 2 mesures |
| Poufs/minute : pecher | médiane 0 · moyenne 0 · 1 mesures |
| Poufs/minute : rocher | médiane 2407.6 · moyenne 2227.9 · 2 mesures |
| Poufs/minute : secouer | médiane 0 · moyenne 0 · 2 mesures |
| attente avant touche (s) | médiane 8.9 · moyenne 8.6 · 22 mesures |
| cases essayées avant de trouver une place | médiane 51 · moyenne 73.9 · 10 mesures |
| coups de hache par arbre | médiane 6 · moyenne 6 · 14 mesures |
| distance d'exploration (m) | médiane 23.5 · moyenne 727.8 · 18 mesures |
| durée attraper un insecte | médiane 5.9 · moyenne 5.6 · 8 mesures |
| durée couper un arbre | médiane 12.8 · moyenne 12.5 · 14 mesures |
| durée creuser un trou | médiane 11.9 · moyenne 11.9 · 1 mesures |
| durée du combat gagné (s) | médiane 2.4 · moyenne 3.7 · 19 mesures |
| durée du combat à la jauge (s) | médiane 2.8 · moyenne 4.4 · 22 mesures |
| durée entrer dans aeroport | médiane 37.3 · moyenne 37.3 · 1 mesures |
| durée entrer dans mairie | médiane 36.6 · moyenne 36.6 · 1 mesures |
| durée entrer dans musee | médiane 36.9 · moyenne 36.9 · 1 mesures |
| durée frapper un rocher | médiane 9.3 · moyenne 7.2 · 2 mesures |
| durée poser plan_boutique | médiane 2.3 · moyenne 2.3 · 2 mesures |
| durée poser plan_mairie | médiane 2.5 · moyenne 2.4 · 2 mesures |
| durée poser plan_maison | médiane 2.2 · moyenne 1.8 · 4 mesures |
| durée poser plan_musee | médiane 2.4 · moyenne 2.4 · 1 mesures |
| durée poser plan_parcelle | médiane 3.2 · moyenne 3.2 · 1 mesures |
| durée pêcher un poisson | médiane 18.3 · moyenne 19.4 · 19 mesures |
| durée ramasser un objet | médiane 0.8 · moyenne 0.8 · 73 mesures |
| durée secouer un arbre | médiane 3.6 · moyenne 3.5 · 2 mesures |
| durée sortir de aeroport | médiane 0 · moyenne 0 · 1 mesures |
| durée sortir de mairie | médiane 1.6 · moyenne 1.6 · 1 mesures |
| durée sortir de musee | médiane 27.5 · moyenne 27.5 · 1 mesures |
| durée traverser l'île | médiane 4.3 · moyenne 5.8 · 6 mesures |
| temps passé dans la zone verte (%) | médiane 90 · moyenne 81.8 · 22 mesures |

Images calculées : 237393 · temps moyen de calcul d'une image (sans le dessin) 0.7 ms · images lentes (> 50 ms) 9 · pire 529.4 ms

**Étapes atteintes (médiane, en secondes après le début)**

- posé : plan_maison : 6 s (2 partie(s))
- quête : 🏛️ Poser la mairie (plan dans le sac). 🛒 Poser la boutique (plan dans le sac). : 64 s (2 partie(s))
- posé : plan_mairie : 67 s (2 partie(s))
- quête : 🛒 Poser la boutique (plan dans le sac). : 67 s (2 partie(s))
- posé : plan_boutique : 71 s (2 partie(s))
- quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 0 : 71 s (2 partie(s))
- quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 1 : 91 s (2 partie(s))
- entré : aeroport : 38 s (1 partie(s))
- entré : mairie : 89 s (1 partie(s))
- entré : musee : 145 s (1 partie(s))
- quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 2 : 108 s (1 partie(s))
- quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 3 : 144 s (1 partie(s))
- quête : 🦕 Poser le musée. : 297 s (1 partie(s))
- posé : plan_musee : 301 s (1 partie(s))
- quête : 🏡 Nouveaux habitants : parler à Mme Brindille. : 301 s (1 partie(s))
- quête : 🏡 Poser les parcelles (0/3 habitants installés). : 315 s (1 partie(s))
- posé : plan_parcelle : 361 s (1 partie(s))

**Messages les plus vus**

- ×19 « Mairie »
- ×16 « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- ×14 « Encore un coup pour abattre l'arbre… »
- ×14 « L'arbre est abattu ! (pelle sur la souche pour l'enlever) »
- ×12 « Cet objet se vend à la boutique (ou se donne au musée). »
- ×9 « Avance contre la porte un instant. »
- ×9 « Mode aménagement : l'objet entouré en jaune peut être pris avec Espace. Tu peux continuer à jouer normalement. »
- ×9 « Mode aménagement terminé »
- ×7 « 🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac. »
- ×6 « J'ai attrapé : Poisson rouge ! (Commun) »
- ×4 « Mets-toi face à l'eau pour lancer. »
- ×4 « 📦 Fauteuil commandé : livré dans ton sac ! »
- ×4 « 📦 Fauteuil à coussins commandé : livré dans ton sac ! »
- ×4 « 📦 Grand lit bleu commandé : livré dans ton sac ! »
- ×4 « Oh ! Quelque chose est sorti de sous le rocher… »

**Causes des blocages en marchant**

- falaise : 314
- eau : 223
- pente trop raide sans falaise visible : 215
- bâtiment mairie : 42
- décor solide (mur, muret, étal, clôture…) : 32
- mur ou meuble (intérieur) : 29
- arbre : 14
- bâtiment house : 12
- bâtiment : 10
- pont (rambarde) : 9
- rien (le jeu dit que la place est libre : objet posé, clôture ou carte de collisions ?) : 6
- personnage : 5
- terrasse/ponton (marche trop haute) : 3
- bâtiment musee : 3
- objet posé (banc, lampadaire, déco…) : 3
- pont (hauteur du tablier) : 1
- bâtiment tente : 1

**Outil × cible : ce qui se passe**

- rod → bush : message : Mets-toi face à l'eau pour lancer.
- rod → rock : effet
- rod → tree : message : Mets-toi face à l'eau pour lancer.
- rod → weed : effet
- shovel → bush : effet
- shovel → eau : message : On ne creuse pas dans l'eau !
- shovel → rock : effet
- shovel → tree : message : La pelle ne sert à rien sur un arbre : secoue-le les mains v
- shovel → weed : effet

**Conversations par personnage** : Mme Brindille 2

## 5. Ce que les bots ne savent pas juger

- La beauté, l'ambiance, si un modèle « ressemble » à ce qu'il doit être : les captures servent à ça, il faut les regarder.
- Le plaisir réel : les règles ci-dessus repèrent les signes connus de frustration (attente, répétition, échec, blocage), pas le fun.
- Le jeu à deux en réseau : non testé ici.
