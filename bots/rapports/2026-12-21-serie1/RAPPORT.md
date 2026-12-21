# Rapport des bots testeurs — 21/12/2026 05:23:22

**26 parties** (26 terminées normalement, issues : fini ×26), **89.8 minutes** de jeu au total, ? s par partie.

Résumé : **1 bloquants**, **7 bugs**, **16 gênes**, **4 idées**, **0 erreurs JavaScript différentes**.

| Profil | Parties | Minutes | Problèmes notés |
|---|---|---|---|
| banal — Partie banale depuis zéro : suit l'histoire et vit sa vie, avec des goûts différents à chaque partie | 2 | 12.2 | 19 |
| bucheron — Coupe du bois en boucle, vend, recommence | 2 | 6.1 | 28 |
| fossiles — Creuse les trous à fossiles et les apporte au musée | 2 | 6.1 | 23 |
| pecheur — Pêche en boucle avec des réflexes plus ou moins rapides | 2 | 6.3 | 11 |
| insectes — Chasse les insectes au filet | 2 | 7 | 32 |
| perche — Saute les rivières à la perche, grimpe à l'échelle | 2 | 6.4 | 29 |
| outils — Essaie chaque outil sur chaque chose et note ce qui ne réagit pas | 2 | 6.5 | 47 |
| batiments — Entre dans chaque bâtiment, longe les murs, touche tout, ressort | 2 | 6.5 | 27 |
| dialogues — Parle à tous les personnages et essaie tous les choix | 2 | 6.6 | 61 |
| apparence — Change de tenue et d'apparence, ouvre toutes les applis du téléphone | 2 | 7.4 | 20 |
| economie — Mesure ce que rapporte chaque activité et analyse les prix | 2 | 6.2 | 24 |
| aleatoire — Appuie sur n'importe quelle touche, clique n'importe où | 2 | 6.1 | 26 |
| absurde — Fait exprès des choses bizarres (foncer dans les murs, spammer, entrer/sortir…) | 2 | 6.4 | 39 |

## 1. Bugs et problèmes trouvés

### 1. 🔴 Bloquant — Personnage complètement coincé (ne peut aller dans aucune direction)
- Vu **1 fois** dans **1 partie(s)** (profils : batiments) · catégorie : collision
- Où : voyage:bambou (x 5.5, z 23.9)
- Détails : `{"cause":"eau"}`

### 2. 🟠 Bug — Mur invisible : rien de visible
- Vu **10 fois** dans **3 partie(s)** (profils : apparence, insectes) · catégorie : collision
- Où : île (x -10.9, z 2.2) ; île (x -12.3, z 8) ; île (x -13.9, z 5.6) ; île (x -10.8, z 2.1)
- Capture : ![](captures/p10-apparence-1.jpg)
- Capture : ![](captures/p10-apparence-2.jpg)

### 3. 🟠 Bug — Impossible de ressortir de « mairie » en marchant vers la porte
- Vu **2 fois** dans **2 partie(s)** (profils : batiments) · catégorie : batiment
- Où : intérieur:mairie (x 2997.1, z 3003.5) ; intérieur:mairie (x 2997.1, z 3003.5)

### 4. 🟠 Bug — Mur invisible : MUR INVISIBLE autour du bâtiment mairie (son emprise dépasse ses murs)
- Vu **2 fois** dans **1 partie(s)** (profils : insectes) · catégorie : collision
- Où : île (x 1.7, z 18.8)
- Capture : ![](captures/p18-insectes-1.jpg)

### 5. 🟠 Bug — Insecte « Papillon de nuit » sous le sol
- Vu **2 fois** dans **1 partie(s)** (profils : dialogues) · catégorie : placement
- Où : île (x -20.1, z -21.2) ; île (x -20, z -22.9)
- Capture : ![](captures/p22-dialogues-1.jpg)
- Capture : ![](captures/p22-dialogues-2.jpg)

### 6. 🟠 Bug — Le joueur se retrouve DANS un obstacle : rien de visible
- Vu **2 fois** dans **1 partie(s)** (profils : apparence) · catégorie : collision
- Où : île (x -19.4, z 5.6)
- Détails : `{"derniereAction":"touche Escape"}`
- Capture : ![](captures/p23-apparence-1.jpg)

### 7. 🟠 Bug — Le joueur a été téléporté de 38.5 m d'un coup
- Vu **1 fois** dans **1 partie(s)** (profils : batiments) · catégorie : position
- Où : intérieur:musee (x 3037.9, z 3000)
- Détails : `{"de":{"x":3000,"z":2993.7},"message":"1er étage — Galerie des fossiles"}`

### 8. 🟠 Bug — Le joueur a été téléporté de 38.4 m d'un coup
- Vu **1 fois** dans **1 partie(s)** (profils : batiments) · catégorie : position
- Où : intérieur:musee (x 3037.8, z 3000)
- Détails : `{"de":{"x":3000,"z":2993.7},"message":"1er étage — Galerie des fossiles"}`

### 9. 🟡 Gêne — Le joueur est caché derrière : arbre
- Vu **262 fois** dans **22 partie(s)** (profils : bucheron, fossiles, insectes, perche, outils, batiments, dialogues, apparence, economie, aleatoire, absurde, banal, pecheur) · catégorie : camera
- Où : île (x -13.5, z 17.9) ; île (x -14.2, z 15.5) ; île (x -17.6, z 14.6) ; île (x -20.5, z 14.6)

### 10. 🟡 Gêne — Arbre dans l'emprise d'un bâtiment (ou de sa clôture)
- Vu **76 fois** dans **20 partie(s)** (profils : fossiles, pecheur, perche, outils, batiments, dialogues, apparence, aleatoire, absurde, bucheron, insectes, economie) · catégorie : placement
- Où : île (x 29.5, z 4.5) ; île (x 37.5, z 4.5) ; île (x 29.5, z 4.5) ; île (x 37.5, z 4.5)

### 11. 🟡 Gêne — Le joueur est caché derrière : bâtiment musee
- Vu **66 fois** dans **20 partie(s)** (profils : fossiles, pecheur, perche, outils, batiments, dialogues, apparence, aleatoire, absurde, bucheron, insectes, economie) · catégorie : camera
- Où : île (x 7.7, z 24.3) ; île (x 7.5, z 24.5) ; île (x 7.5, z 24.5) ; île (x 7.5, z 24.5)

### 12. 🟡 Gêne — Fausse pente : une pente bloque le joueur sans contour de falaise
- Vu **207 fois** dans **19 partie(s)** (profils : fossiles, pecheur, insectes, perche, outils, batiments, dialogues, apparence, economie, absurde) · catégorie : collision
- Où : île (x 23.5, z 11.3) ; île (x 19.6, z 8.4) ; île (x 14.6, z 4.5) ; île (x 14.2, z 4.2)
- Détails : `{"cause":"pente trop raide sans falaise visible"}`

### 13. 🟡 Gêne — Le joueur est caché derrière : bâtiment house
- Vu **35 fois** dans **13 partie(s)** (profils : fossiles, perche, batiments, dialogues, absurde, banal, outils, economie, aleatoire) · catégorie : camera
- Où : île (x 20.4, z 11.2) ; île (x 21.7, z 10.1) ; île (x 0.7, z 4.2) ; île (x -3.2, z 11.7)

### 14. 🟡 Gêne — Le joueur est caché derrière : bâtiment mairie
- Vu **154 fois** dans **7 partie(s)** (profils : banal, pecheur, perche, dialogues, outils, aleatoire) · catégorie : camera
- Où : île (x 11, z 21.8) ; île (x 8.2, z 14.8) ; île (x 6.3, z 17.7) ; île (x 4.7, z 12.9)

### 15. 🟡 Gêne — Le joueur est caché derrière : bâtiment boutique
- Vu **10 fois** dans **5 partie(s)** (profils : fossiles, perche, dialogues) · catégorie : camera
- Où : île (x 17.2, z 14.7) ; île (x 18.4, z 18.7) ; île (x 20.5, z 16.4) ; île (x 21.5, z 17.5)

### 16. 🟡 Gêne — Le joueur est caché derrière : bâtiment aeroport
- Vu **36 fois** dans **4 partie(s)** (profils : batiments, dialogues) · catégorie : camera
- Où : île (x -3.9, z 38.7) ; île (x -8.1, z 38.5) ; île (x -5.8, z 38.7) ; île (x -1.7, z 39.6)

### 17. 🟡 Gêne — Difficile d'entrer dans « mairie » en marchant vers la porte
- Vu **9 fois** dans **4 partie(s)** (profils : batiments, banal, dialogues) · catégorie : batiment
- Où : île (x 5.5, z 23.5) ; île (x -13.5, z 32.5) ; île (x 5.5, z 23.5) ; île (x 5.5, z 23.5)

### 18. 🟡 Gêne — Difficile d'entrer dans « aeroport » en marchant vers la porte
- Vu **4 fois** dans **4 partie(s)** (profils : batiments, dialogues) · catégorie : batiment
- Où : île (x -9.1, z 49.4) ; île (x -9.1, z 49.4) ; île (x -9.1, z 49.4) ; île (x -9.1, z 49.4)

### 19. 🟡 Gêne — Difficile d'entrer dans « musee » en marchant vers la porte
- Vu **3 fois** dans **3 partie(s)** (profils : batiments, dialogues) · catégorie : batiment
- Où : île (x 9.5, z 31.7) ; île (x 9.5, z 31.7) ; île (x 9.5, z 31.7)

### 20. 🟡 Gêne — L'objectif dit « plan dans le sac » pour boutique, mais ce plan n'est pas dans le sac
- Vu **9 fois** dans **2 partie(s)** (profils : banal) · catégorie : histoire
- Détails : `{"objectif":"🏛️ Récupérer les plans auprès de Mme Brindille. 🛒 Poser la boutique (plan dans le sac)."}`

### 21. 🟡 Gêne — Impossible de trouver une place pour « plan_boutique » autour du joueur (304 cases essayées)
- Vu **340 fois** dans **1 partie(s)** (profils : banal) · catégorie : placement
- Où : île (x 11, z 21.8)

### 22. 🟡 Gêne — Le joueur est caché derrière : bâtiment tente
- Vu **2 fois** dans **1 partie(s)** (profils : banal) · catégorie : camera
- Où : île (x -15.4, z 25.3)

### 23. 🟡 Gêne — Impossible de trouver une place pour « plan_boutique » autour du joueur (0 cases essayées)
- Vu **1 fois** dans **1 partie(s)** (profils : banal) · catégorie : placement
- Où : île (x 11, z 21.8)

### 24. 🟡 Gêne — Difficile d'entrer dans « tente » en marchant vers la porte
- Vu **1 fois** dans **1 partie(s)** (profils : banal) · catégorie : batiment
- Où : île (x -16, z 25.4)

### 25. 💡 Idée — Utiliser « shovel » sur « tree » ne fait rien et n'affiche rien (le joueur ne sait pas pourquoi)
- Vu **2 fois** dans **2 partie(s)** (profils : outils) · catégorie : retour

### 26. 💡 Idée — La hache sur un arbre « round » ne donne rien et n'affiche aucun message
- Vu **10 fois** dans **1 partie(s)** (profils : bucheron) · catégorie : outil

### 27. 💡 Idée — La perche ne fait rien face à la rivière, sans aucun message pour expliquer pourquoi
- Vu **1 fois** dans **1 partie(s)** (profils : perche) · catégorie : perche
- Où : île (x 33.1, z 21.4)

### 28. 💡 Idée — Utiliser « shovel » sur « eau » ne fait rien et n'affiche rien (le joueur ne sait pas pourquoi)
- Vu **1 fois** dans **1 partie(s)** (profils : outils) · catégorie : retour

## 3. Le regard des joueurs

_Règles tirées de ce que remarquent les joueurs de ces genres, appliquées aux mesures des bots. Les chiffres sont des preuves, les idées sont des propositions à valider._

### Joueur·se « île cosy » (collection, ambiance, personnages)

- **Beaucoup de poissons ratés** — 14 ratés pour 6 attrapés ; réactions ratées : médiane 0.7 s  
  → Élargir la fenêtre de ferrage (environ 0,8 s) ou faire vibrer/sonner plus fort à la touche.
- **Le temps pour ferrer le poisson** — réussi jusqu'à 0.9 s ; raté dès 0.5 s (un humain réagit en 0,3 à 0,8 s, plus sur téléphone)  
  → Si la fenêtre est plus courte que 0,8 s, beaucoup de joueurs rateront sans comprendre pourquoi.
- **Les personnages répètent les mêmes phrases** — « Praline : Aujourd'hui, j'aurais besoin de #× mauvaise herbe. Je paie #Poufs ! Tu » ×19 dans une même partie ; « Mme Brindille : Bonjour Inès ! 🦕 Musée : apporter #trouvailles différentes (poi » ×11 dans une même partie ; « Mme Brindille : Pour convaincre le Prof. Mottie de venir, il me faut #trouvaille » ×10 dans une même partie  
  → Plus de répliques par personnage, varier selon l'heure, la saison, l'amitié ; ne pas redire la même phrase deux fois de suite.
- **Trop de messages à l'écran** — 10.7 messages par minute de jeu en moyenne  
  → Regrouper les récoltes (« Bois ×3 » qui se met à jour) dans un coin discret ; garder les grandes alertes pour les vrais évènements.
- **Message vu très souvent** — « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. » ×352  
  → Si un message revient tout le temps, il doit devenir discret (icône, son) ou disparaître.

### Joueur·se « bac à sable » (récolte, construction, liberté)

- **Le rendement du bois** — 4.9 objets par arbre, 6 coups par arbre, 2.3 bois/minute (tous bots confondus)  
  → Rendement correct : vérifier que les arbres repoussent pour ne pas raser l'île.
- **Coups de hache sans résultat** — 10 arbres frappés sans rien obtenir  
  → Donner un retour (copeaux, son, petite branche) même quand l'arbre ne lâche rien.
- **Les déplacements accrochent** — 10 blocages par minute ; causes : eau 310, pente trop raide sans falaise visible 207, falaise 167, bâtiment mairie 56  
  → Faire glisser le personnage le long des obstacles au lieu de l'arrêter net ; collisions plus rondes autour des arbres et des rochers.
- **Des endroits difficiles à atteindre** — 87 trajets abandonnés sur 451 (19.3 %)  
  → Ajouter des rampes ou des ponts, ou vérifier que ces endroits ne sont pas fermés par erreur.
- **Outils qui ne réagissent pas** — shovel → tree · shovel → eau  
  → Chaque outil sur chaque chose devrait au moins faire un petit geste ou un message (« la pelle rebondit sur le rocher »).

### Joueur·se « gestion / économie »

- **Ce que rapporte chaque activité** — rocher 14886 Poufs/min · pecher 12681.8 Poufs/min · couper 3447.5 Poufs/min · secouer 3360.4 Poufs/min · insecte 1596.1 Poufs/min · herbe 38.5 Poufs/min · creuser 0 Poufs/min
- **Fourchettes de prix par type** — food 50–1650 · fruit 40–250 · misc 0–10000 · shell 60–3200 · material 5–6000 · flower 40–900 · fossil 900–4000 · plan 0–0 · furniture 200–28000
- **Objets à 0 Poufs** — pousse_poufs, sac_pieces, pouf_piece, pouf_pile, pouf_bourse, pouf_boite, pouf_coffret, plan_mairie, plan_maison, plan_musee, plan_boutique, plan_parcelle, plan_camping, plan_pont, plan_rampe  
  → Vérifier si c'est voulu (sinon ils ne se vendent pas).
- **Bêtes les plus chères / les moins chères** — Cœlacanthe 15000, Axolotl 12000, Esturgeon 10000 … Gerris 130, Sardine 120, Fourmi 80

### Pour tous

- **Actions que le bot n'a pas réussi à faire « à la main »** — entrer par la fonction du jeu ×17 · sortir par la fonction du jeu ×2 · changer d'apparence par la fonction du jeu ×8 · entrer/sortir vite ×18  
  → Ce sont des endroits où l'interface n'est pas évidente (ou pas encore comprise par le bot) : à regarder.

## Récit d'une partie banale (vue par le bot)

**Partie 1** — 1000 Poufs à la fin, 0 pièce(s) au musée, bâtiments : aeroport, house, mairie. Objectif affiché à la fin : « 🛒 Poser la boutique (plan dans le sac). »

- 0:01 le jeu m'affiche « 🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac. »
- 0:01 ⚠️ L'objectif dit « plan dans le sac » pour boutique, mais ce plan n'est pas dans le sac
- 0:02 on me dit : « Mme Brindille: Bonjour Noé ! Je suis Mme Brindille, je m'occupe de l'île et de ses habitants. B »
- 0:02 on me dit : « Mme Brindille: Voici le plan de ta maison 🏠 ! Installe-la où tu veux : ouvre ton sac, choisis  »
- 0:02 on me dit : « Mme Brindille: Et il faut aussi une mairie ! Pour commencer, une simple tente ; on construira u »
- 0:05 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:06 le jeu m'affiche « La tente de Mme Brindille est installée ! ⛺ »
- 0:07 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:07 ✅ posé : plan_maison
- 0:08 le jeu m'affiche « Ta maison est construite ! 🏠 »
- 0:12 le jeu m'affiche « Mairie (tente provisoire) »
- 0:13 on me dit : « Mme Brindille: Voici pour toi : Plan de la mairie, Plan de la boutique, Fontaine, Banc du parc, »
- 0:13 on me dit : « Mme Brindille: Astuce : avec la touche M (ou l'appli Aménager du téléphone), tu peux ensuite dé »
- 0:17 ✅ quête : 🏛️ Poser la mairie (plan dans le sac). 🛒 Poser la boutique (plan dans le sac).
- 0:18 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:19 le jeu m'affiche « La mairie est construite ! Va jeter un œil à l'intérieur. »
- 0:20 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:20 ✅ posé : plan_mairie
- 0:20 ✅ quête : 🛒 Poser la boutique (plan dans le sac).
- 0:20 ⚠️ Le joueur est caché derrière : bâtiment mairie
- 0:21 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:21 ⚠️ Impossible de trouver une place pour « plan_boutique » autour du joueur (304 cases essayées)
- 0:22 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »

**Partie 14** — 1000 Poufs à la fin, 0 pièce(s) au musée, bâtiments : aeroport, house, mairie, boutique. Objectif affiché à la fin : « 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 1/4. »

- 0:01 ⚠️ L'objectif dit « plan dans le sac » pour boutique, mais ce plan n'est pas dans le sac
- 0:02 on me dit : « Mme Brindille: Bonjour Inès ! Je suis Mme Brindille, je m'occupe de l'île et de ses habitants.  »
- 0:02 on me dit : « Mme Brindille: Voici le plan de ta maison 🏠 ! Installe-la où tu veux : ouvre ton sac, choisis  »
- 0:02 on me dit : « Mme Brindille: Et il faut aussi une mairie ! Pour commencer, une simple tente ; on construira u »
- 0:05 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:06 le jeu m'affiche « La tente de Mme Brindille est installée ! ⛺ »
- 0:07 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:07 ✅ posé : plan_maison
- 0:08 le jeu m'affiche « Ta maison est construite ! 🏠 »
- 0:12 ⚠️ Le joueur est caché derrière : bâtiment tente
- 0:14 le jeu m'affiche « Avance contre la porte un instant. »
- 0:16 ⚠️ Difficile d'entrer dans « tente » en marchant vers la porte
- 0:17 le jeu m'affiche « Mairie (tente provisoire) »
- 0:21 on me dit : « Mme Brindille: Voici pour toi : Plan de la mairie, Plan de la boutique, Fontaine, Banc du parc, »
- 0:21 on me dit : « Mme Brindille: Astuce : avec la touche M (ou l'appli Aménager du téléphone), tu peux ensuite dé »
- 0:25 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:25 ✅ quête : 🏛️ Poser la mairie (plan dans le sac). 🛒 Poser la boutique (plan dans le sac).
- 0:27 le jeu m'affiche « La mairie est construite ! Va jeter un œil à l'intérieur. »
- 0:27 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:27 ✅ posé : plan_mairie
- 0:27 ✅ quête : 🛒 Poser la boutique (plan dans le sac).
- 0:28 ⚠️ Le joueur est caché derrière : bâtiment mairie
- 0:29 le jeu m'affiche « La boutique est construite ! Va jeter un œil à l'intérieur. »
- 0:29 ✅ posé : plan_boutique
- 0:29 ✅ quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 0
- 0:31 ⚠️ Le joueur est caché derrière : bâtiment mairie
- 0:34 ⚠️ Le joueur est caché derrière : arbre
- 0:35 le jeu m'affiche « 🍐 Poire »
- 0:48 le jeu m'affiche « Mairie »
- 0:52 on me dit : « Mme Brindille: Bonjour Inès ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes »
- 0:53 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 0:59 ⚠️ Le joueur est caché derrière : arbre
- 1:00 le jeu m'affiche « 🥥 Noix de coco »
- 1:14 ⚠️ Le joueur est caché derrière : arbre
- 2:04 le jeu m'affiche « Mairie »
- 2:06 on me dit : « Mme Brindille: Bonjour Inès ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes »
- 2:07 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 2:15 le jeu m'affiche « Avance contre la porte un instant. »
- 2:16 ⚠️ Difficile d'entrer dans « mairie » en marchant vers la porte
- 2:17 le jeu m'affiche « Mairie »
- 2:22 on me dit : « Mme Brindille: Bonjour Inès ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes »
- 2:23 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 2:31 le jeu m'affiche « Avance contre la porte un instant. »
- 2:33 le jeu m'affiche « Mairie »
- 2:37 on me dit : « Mme Brindille: Bonjour Inès ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes »
- 2:38 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 2:49 le jeu m'affiche « J'ai déterré : Fossile mystère ! »
- 3:26 le jeu m'affiche « Mairie »
- 3:30 on me dit : « Mme Brindille: Bonjour Inès ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes »
- 3:31 on me dit : « Mme Brindille: Oh, Fossile mystère ! Merci ! Encore 3 et on pourra construire le musée. »
- 3:34 ✅ quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 1
- 3:38 le jeu m'affiche « Avance contre la porte un instant. »
- 3:41 le jeu m'affiche « Mairie »
- 3:46 on me dit : « Mme Brindille: Bonjour Inès ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes »
- 3:47 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »

## 4. Mesures brutes

| Mesure | Valeur |
|---|---|
| activité choisie : creuser | 2 |
| activité choisie : explorer | 2 |
| activité choisie : parler | 1 |
| activité choisie : secouer | 4 |
| apparences essayées | 8 |
| applis du téléphone vues | 112 |
| arbres frappés : birch | 4 |
| arbres frappés : cherry | 2 |
| arbres frappés : fruit | 12 |
| arbres frappés : palm | 2 |
| arbres frappés : pine | 4 |
| arbres frappés : round | 19 |
| arbres frappés | 43 |
| arbres secoués avec succès | 7 |
| blocages contre un obstacle | 894 |
| bois obtenu : birch | 21 |
| bois obtenu : cherry | 16 |
| bois obtenu : fruit | 95 |
| bois obtenu : palm | 13 |
| bois obtenu : pine | 20 |
| bois obtenu : round | 45 |
| bois récolté | 210 |
| changements de lieu | 37 |
| choix sans effet visible | 1 |
| chutes animées depuis un arbre | 34 |
| conversations | 2 |
| coups de filet ratés | 9 |
| coups de hache sans rien obtenir | 10 |
| entrées au hasard | 855 |
| entrées ratées | 17 |
| entrées réussies | 24 |
| escaliers pris | 2 |
| insecte : Bernard-l'ermite rose | 1 |
| insecte : Cloporte | 1 |
| insecte : Gendarme | 4 |
| insecte : Papillon de nuit | 1 |
| insecte : Phalène d'hiver | 1 |
| insecte : Vulcain | 1 |
| insecte : Épeire des jardins | 2 |
| insectes attrapés | 11 |
| insectes envolés | 1 |
| lancers ratés (pas de ligne) | 134 |
| lancers | 20 |
| mauvaises herbes arrachées | 1 |
| objets tombés observés | 45 |
| parler sans réponse | 1 |
| pierres et minerais récoltés | 20 |
| points d'intérêt testés | 14 |
| poisson : Axolotl | 1 |
| poisson : Carpe | 4 |
| poisson : Poisson rouge | 1 |
| poissons attrapés | 6 |
| poissons ratés | 14 |
| poses réussies | 7 |
| rochers frappés | 7 |
| sauts à la perche refusés | 1 |
| sauts à la perche réussis | 1 |
| scénario absurde : changer d'outil en pleine action | 4 |
| scénario absurde : courir dans la mer sans combinaison | 3 |
| scénario absurde : entrer et sortir 6 fois très vite | 3 |
| scénario absurde : foncer dans un mur 15 s | 1 |
| scénario absurde : ouvrir le sac pendant la pêche | 1 |
| scénario absurde : pousser un personnage | 3 |
| scénario absurde : sauter sur le bord d'un pont | 5 |
| scénario absurde : spammer Action 40 fois devant un arbre | 3 |
| scénario absurde : téléphone ouvert/fermé 20 fois | 1 |
| scénario absurde : vider tout le sac par terre | 3 |
| scénario absurde : vue de dessus en marchant | 2 |
| scénario absurde : Échap pendant un placement | 2 |
| secondes joueur caché | 565 |
| secouages sans résultat | 2 |
| tenues essayées | 40 |
| trajets abandonnés | 87 |
| trajets réussis | 364 |
| trous creusés avec trouvaille | 2 |
| trouvé : Fossile mystère | 2 |
| visites à Mme Brindille pour l'histoire | 13 |
| Poufs/minute : couper | médiane 4469.7 · moyenne 3447.5 · 6 mesures |
| Poufs/minute : creuser | médiane 0 · moyenne 0 · 2 mesures |
| Poufs/minute : herbe | médiane 0 · moyenne 38.5 · 3 mesures |
| Poufs/minute : insecte | médiane 0 · moyenne 1596.1 · 9 mesures |
| Poufs/minute : pecher | médiane 0 · moyenne 12681.8 · 4 mesures |
| Poufs/minute : rocher | médiane 13227.2 · moyenne 14886 · 7 mesures |
| Poufs/minute : secouer | médiane 2821.8 · moyenne 3360.4 · 5 mesures |
| attente avant touche (s) | médiane 8.9 · moyenne 8.9 · 20 mesures |
| cases essayées avant de trouver une place | médiane 4 · moyenne 7.7 · 7 mesures |
| coups de hache par arbre | médiane 6 · moyenne 6 · 43 mesures |
| distance d'exploration (m) | médiane 14.7 · moyenne 14.7 · 22 mesures |
| durée attraper un insecte | médiane 3.6 · moyenne 6 · 11 mesures |
| durée couper un arbre | médiane 9.2 · moyenne 9.6 · 43 mesures |
| durée creuser un trou | médiane 14.5 · moyenne 11.8 · 2 mesures |
| durée entrer dans aeroport | médiane 36.8 · moyenne 36.7 · 2 mesures |
| durée entrer dans mairie | médiane 36.9 · moyenne 25.3 · 2 mesures |
| durée entrer dans musee | médiane 36.9 · moyenne 24.8 · 2 mesures |
| durée frapper un rocher | médiane 7.2 · moyenne 7.5 · 7 mesures |
| durée poser plan_boutique | médiane 1.3 · moyenne 1.3 · 1 mesures |
| durée poser plan_mairie | médiane 1.3 · moyenne 1.3 · 2 mesures |
| durée poser plan_maison | médiane 1.3 · moyenne 1.3 · 4 mesures |
| durée pêcher un poisson | médiane 14.2 · moyenne 15.7 · 6 mesures |
| durée ramasser un objet | médiane 0.7 · moyenne 0.7 · 38 mesures |
| durée secouer un arbre | médiane 4.8 · moyenne 5 · 7 mesures |
| durée sortir de aeroport | médiane 0 · moyenne 0 · 2 mesures |
| durée sortir de mairie | médiane 27.5 · moyenne 27.5 · 2 mesures |
| durée sortir de musee | médiane 5 · moyenne 4.1 · 2 mesures |
| durée traverser l'île | médiane 9 · moyenne 10.3 · 8 mesures |
| réactions ratées (s) | médiane 0.7 · moyenne 1 · 14 mesures |
| temps de réaction du bot (s) | médiane 0.7 · moyenne 0.8 · 20 mesures |

Images calculées : 307827 · temps moyen de calcul d'une image (sans le dessin) 0.7 ms · images lentes (> 50 ms) 20 · pire 546.9 ms

**Étapes atteintes (médiane, en secondes après le début)**

- posé : plan_maison : 7 s (2 partie(s))
- quête : 🏛️ Poser la mairie (plan dans le sac). 🛒 Poser la boutique (plan dans le sac). : 25 s (2 partie(s))
- posé : plan_mairie : 27 s (2 partie(s))
- quête : 🛒 Poser la boutique (plan dans le sac). : 27 s (2 partie(s))
- entré : aeroport : 38 s (2 partie(s))
- entré : mairie : 88 s (2 partie(s))
- entré : musee : 145 s (2 partie(s))
- posé : plan_boutique : 29 s (1 partie(s))
- quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 0 : 29 s (1 partie(s))
- quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 1 : 214 s (1 partie(s))
- coincé : 137 s (1 partie(s))

**Messages les plus vus**

- ×352 « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- ×142 « Mets-toi face à l'eau pour lancer. »
- ×103 « 🪵 Bois ! »
- ×33 « Encore un coup pour abattre l'arbre… »
- ×33 « L'arbre est abattu ! (pelle sur la souche pour l'enlever) »
- ×18 « 🍐 Poire »
- ×18 « Cet objet se vend à la boutique (ou se donne au musée). »
- ×15 « Mairie »
- ×15 « Mode aménagement : l'objet entouré en jaune peut être pris avec Espace. Tu peux continuer à jouer normalement. »
- ×14 « Trop tard, il s'est enfui ! »
- ×14 « Mode aménagement terminé »
- ×12 « 🍒 Cerise »
- ×12 « 🍊 Orange »
- ×9 « 🍋 Citron »
- ×9 « 🪨 Pierre »

**Causes des blocages en marchant**

- eau : 310
- pente trop raide sans falaise visible : 207
- falaise : 167
- bâtiment mairie : 56
- pont (rambarde) : 40
- bâtiment : 18
- arbre : 17
- mur ou meuble (intérieur) : 14
- rien (le jeu dit que la place est libre) : 11
- rien de visible : 10
- eau sous un pont : 10
- bâtiment house : 7
- rocher : 6
- terrasse/ponton (marche trop haute) : 6
- buisson : 5
- bâtiment musee : 4
- personnage : 3
- MUR INVISIBLE autour du bâtiment mairie (son emprise dépasse ses murs) : 2
- pont (hauteur du tablier) : 1

**Outil × cible : ce qui se passe**

- rod → berry : message : Mets-toi face à l'eau pour lancer.
- rod → bush : message : Mets-toi face à l'eau pour lancer.
- rod → eau : message : Trop tôt… le poisson a eu peur.
- rod → rock : message : Mets-toi face à l'eau pour lancer.
- rod → tree : message : Mets-toi face à l'eau pour lancer.
- rod → weed : effet
- shovel → bush : effet
- shovel → eau : effet / rien
- shovel → rock : effet
- shovel → tree : rien
- shovel → weed : effet

**Conversations par personnage** : Mme Brindille 2

## 5. Ce que les bots ne savent pas juger

- La beauté, l'ambiance, si un modèle « ressemble » à ce qu'il doit être : les captures servent à ça, il faut les regarder.
- Le plaisir réel : les règles ci-dessus repèrent les signes connus de frustration (attente, répétition, échec, blocage), pas le fun.
- Le jeu à deux en réseau : non testé ici.
