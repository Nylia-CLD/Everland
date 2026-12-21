# Rapport des bots testeurs — 21/12/2026 05:21:24

**26 parties** (26 terminées normalement, issues : fini ×26), **90.5 minutes** de jeu au total, 180 s par partie.

Résumé : **1 bloquants**, **6 bugs**, **23 gênes**, **14 idées**, **0 erreurs JavaScript différentes**.

| Profil | Parties | Minutes | Problèmes notés |
|---|---|---|---|
| pecheur — Pêche en boucle avec des réflexes plus ou moins rapides | 2 | 6.1 | 17 |
| bucheron — Coupe du bois en boucle, vend, recommence | 2 | 6.1 | 35 |
| fossiles — Creuse les trous à fossiles et les apporte au musée | 2 | 6.1 | 26 |
| banal — Partie banale depuis zéro : suit l'histoire et vit sa vie, avec des goûts différents à chaque partie | 2 | 12.9 | 28 |
| outils — Essaie chaque outil sur chaque chose et note ce qui ne réagit pas | 2 | 6.2 | 40 |
| insectes — Chasse les insectes au filet | 2 | 6.4 | 45 |
| perche — Saute les rivières à la perche, grimpe à l'échelle | 2 | 7.1 | 33 |
| batiments — Entre dans chaque bâtiment, longe les murs, touche tout, ressort | 2 | 6.8 | 33 |
| dialogues — Parle à tous les personnages et essaie tous les choix | 2 | 6.5 | 39 |
| apparence — Change de tenue et d'apparence, ouvre toutes les applis du téléphone | 2 | 6.7 | 22 |
| economie — Mesure ce que rapporte chaque activité et analyse les prix | 2 | 6.6 | 31 |
| aleatoire — Appuie sur n'importe quelle touche, clique n'importe où | 2 | 6.1 | 13 |
| absurde — Fait exprès des choses bizarres (foncer dans les murs, spammer, entrer/sortir…) | 2 | 7 | 37 |

## 1. Bugs et problèmes trouvés

### 1. 🔴 Bloquant — Personnage complètement coincé (ne peut aller dans aucune direction)
- Vu **1 fois** dans **1 partie(s)** (profils : batiments) · catégorie : collision
- Où : voyage:fleurs (x 5.5, z 23.9)
- Détails : `{"cause":"eau"}`

### 2. 🟠 Bug — Le jeu se fige plus d'une seconde
- Vu **3 fois** dans **3 partie(s)** (profils : outils, insectes, economie) · catégorie : lenteur
- Détails : `{"ms":[1999],"pendant":["Action (outil rod)"]}`

### 3. 🟠 Bug — Impossible de ressortir de « mairie » en marchant vers la porte
- Vu **2 fois** dans **2 partie(s)** (profils : batiments) · catégorie : batiment
- Où : intérieur:mairie (x 2997, z 3003.5) ; intérieur:mairie (x 2997, z 3003.5)

### 4. 🟠 Bug — Mur invisible : MUR INVISIBLE autour du bâtiment mairie (son emprise dépasse ses murs)
- Vu **3 fois** dans **1 partie(s)** (profils : absurde) · catégorie : collision
- Où : île (x 9.3, z 22.5)
- Capture : ![](captures/p13-absurde-1.jpg)

### 5. 🟠 Bug — Atterrissage dans l'eau après un saut à la perche
- Vu **2 fois** dans **1 partie(s)** (profils : perche) · catégorie : perche
- Où : île (x 16.7, z 1.2) ; île (x 19.4, z 7.9)
- Capture : ![](captures/p19-perche-1.jpg)
- Capture : ![](captures/p19-perche-2.jpg)

### 6. 🟠 Bug — Insecte « Vulcain » sous le sol
- Vu **1 fois** dans **1 partie(s)** (profils : banal) · catégorie : placement
- Où : île (x 35.7, z -10.8)
- Capture : ![](captures/p1-banal-1.jpg)

### 7. 🟠 Bug — Impossible de ressortir de « musee » en marchant vers la porte
- Vu **1 fois** dans **1 partie(s)** (profils : batiments) · catégorie : batiment
- Où : intérieur:musee (x 2987.6, z 3004.8)

### 8. 🟡 Gêne — Le joueur est caché derrière : arbre
- Vu **171 fois** dans **23 partie(s)** (profils : bucheron, fossiles, banal, outils, insectes, perche, batiments, dialogues, economie, aleatoire, absurde, pecheur, apparence) · catégorie : camera
- Où : île (x 0.4, z 24.7) ; île (x -1.7, z 21.4) ; île (x 1.2, z 16.5) ; île (x 4.9, z 6.4)
- Capture : ![](captures/p3-fossiles-1.jpg)
- Capture : ![](captures/p3-fossiles-2.jpg)

### 9. 🟡 Gêne — Fausse pente : une pente bloque le joueur sans contour de falaise
- Vu **225 fois** dans **20 partie(s)** (profils : pecheur, bucheron, fossiles, banal, outils, insectes, perche, batiments, dialogues, economie, absurde, apparence) · catégorie : collision
- Où : île (x 11, z 10.4) ; île (x 13.7, z 8.5) ; île (x 14.6, z 4.4) ; île (x 8.4, z -2.6)
- Détails : `{"cause":"pente trop raide sans falaise visible"}`
- Capture : ![](captures/p1-banal-2.jpg)
- Capture : ![](captures/p6-perche-2.jpg)

### 10. 🟡 Gêne — Arbre dans l'emprise d'un bâtiment (ou de sa clôture)
- Vu **70 fois** dans **19 partie(s)** (profils : pecheur, bucheron, outils, insectes, perche, batiments, dialogues, apparence, economie, absurde, fossiles, aleatoire) · catégorie : placement
- Où : île (x 29.5, z 4.5) ; île (x 37.5, z 4.5) ; île (x 29.5, z 4.5) ; île (x 37.5, z 4.5)
- Capture : ![](captures/p4-pecheur-2.jpg)
- Capture : ![](captures/p2-bucheron-2.jpg)

### 11. 🟡 Gêne — Le joueur est caché derrière : bâtiment musee
- Vu **67 fois** dans **18 partie(s)** (profils : pecheur, bucheron, outils, insectes, batiments, dialogues, apparence, economie, absurde, fossiles, perche, aleatoire) · catégorie : camera
- Où : île (x 7.5, z 24.5) ; île (x 7.5, z 24.5) ; île (x 7.5, z 24.5) ; île (x 7.5, z 24.5)
- Capture : ![](captures/p4-pecheur-1.jpg)
- Capture : ![](captures/p2-bucheron-1.jpg)

### 12. 🟡 Gêne — Le joueur est caché derrière : bâtiment house
- Vu **24 fois** dans **12 partie(s)** (profils : bucheron, outils, insectes, batiments, economie, absurde, fossiles, banal, dialogues, aleatoire) · catégorie : camera
- Où : île (x 0.7, z 3.5) ; île (x -2.2, z 11.7) ; île (x 19.8, z 12.3) ; île (x 2.7, z 29.7)

### 13. 🟡 Gêne — Bloqué alors que le jeu dit la place libre (à vérifier sur la capture)
- Vu **12 fois** dans **9 partie(s)** (profils : bucheron, banal, insectes, economie, fossiles, apparence, absurde) · catégorie : collision
- Où : île (x 9.2, z -2.6) ; île (x -15.3, z 33.9) ; île (x 16, z 17.4) ; île (x 10.3, z -2.6)
- Capture : ![](captures/p1-banal-3.jpg)
- Capture : ![](captures/p18-insectes-1.jpg)

### 14. 🟡 Gêne — Le joueur est caché derrière : bâtiment mairie
- Vu **19 fois** dans **6 partie(s)** (profils : banal, absurde, outils, perche) · catégorie : camera
- Où : île (x -7.1, z 29.3) ; île (x -2.7, z 30.5) ; île (x 7.8, z 17.7) ; île (x 10.3, z 25.7)
- Capture : ![](captures/p14-banal-2.jpg)

### 15. 🟡 Gêne — Difficile d'entrer dans « mairie » en marchant vers la porte
- Vu **15 fois** dans **6 partie(s)** (profils : banal, batiments, dialogues) · catégorie : batiment
- Où : île (x -5.5, z 36.5) ; île (x 5.5, z 23.5) ; île (x 5.5, z 23.5) ; île (x 10.5, z 31.5)

### 16. 🟡 Gêne — Le joueur est caché derrière : bâtiment boutique
- Vu **9 fois** dans **6 partie(s)** (profils : insectes, absurde, banal, pecheur, perche) · catégorie : camera
- Où : île (x 16, z 17.3) ; île (x 20.1, z 16.9) ; île (x 6.3, z 16.8) ; île (x 2.3, z 17.7)

### 17. 🟡 Gêne — Le joueur est caché derrière : bâtiment aeroport
- Vu **57 fois** dans **4 partie(s)** (profils : batiments, dialogues) · catégorie : camera
- Où : île (x -3.4, z 39.2) ; île (x -4.6, z 38.9) ; île (x -8.7, z 38.2) ; île (x -3, z 39.3)

### 18. 🟡 Gêne — Une grande alerte s'affiche en plus de la notification pour « Établi »
- Vu **4 fois** dans **4 partie(s)** (profils : perche, bucheron, banal, insectes) · catégorie : notification
- Détails : `{"alerte":"🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac."}`

### 19. 🟡 Gêne — Une grande alerte s'affiche en plus de la notification pour « Coffre »
- Vu **4 fois** dans **4 partie(s)** (profils : perche, bucheron, banal, insectes) · catégorie : notification
- Détails : `{"alerte":"🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac."}`

### 20. 🟡 Gêne — Difficile d'entrer dans « aeroport » en marchant vers la porte
- Vu **4 fois** dans **4 partie(s)** (profils : batiments, dialogues) · catégorie : batiment
- Où : île (x -9.1, z 49.4) ; île (x -9.1, z 49.4) ; île (x -9.1, z 49.4) ; île (x -9.1, z 49.4)

### 21. 🟡 Gêne — Une grande alerte s'affiche en plus de la notification pour « Billet d'avion »
- Vu **3 fois** dans **3 partie(s)** (profils : dialogues, batiments) · catégorie : notification
- Détails : `{"alerte":"Billet dans le sac."}`

### 22. 🟡 Gêne — Une grande alerte s'affiche en plus de la notification pour « Fauteuil »
- Vu **7 fois** dans **2 partie(s)** (profils : apparence) · catégorie : notification
- Détails : `{"alerte":"📦 Fauteuil commandé : livré dans ton sac !"}`

### 23. 🟡 Gêne — Une grande alerte s'affiche en plus de la notification pour « Fauteuil à coussins »
- Vu **7 fois** dans **2 partie(s)** (profils : apparence) · catégorie : notification
- Détails : `{"alerte":"📦 Fauteuil à coussins commandé : livré dans ton sac !"}`

### 24. 🟡 Gêne — Une grande alerte s'affiche en plus de la notification pour « Grand lit bleu »
- Vu **7 fois** dans **2 partie(s)** (profils : apparence) · catégorie : notification
- Détails : `{"alerte":"📦 Grand lit bleu commandé : livré dans ton sac !"}`

### 25. 🟡 Gêne — Le lancer refuse de partir alors que l'eau est juste devant
- Vu **2 fois** dans **2 partie(s)** (profils : pecheur, absurde) · catégorie : peche
- Où : île (x 16.7, z 11) ; île (x -3.8, z 8.7)
- Détails : `{"message":"J'ai attrapé : Axolotl ! (Collector 🌟✨✨)"}`

### 26. 🟡 Gêne — Une grande alerte s'affiche en plus de la notification pour « Buisson »
- Vu **2 fois** dans **2 partie(s)** (profils : outils) · catégorie : notification
- Détails : `{"alerte":"Buisson déterré : tu peux le replanter ailleurs."}`

### 27. 🟡 Gêne — Difficile d'entrer dans « musee » en marchant vers la porte
- Vu **2 fois** dans **2 partie(s)** (profils : batiments, dialogues) · catégorie : batiment
- Où : île (x 9.5, z 31.7) ; île (x 9.5, z 31.7)

### 28. 🟡 Gêne — Une grande alerte s'affiche en plus de la notification pour « Carrousel des marées »
- Vu **2 fois** dans **2 partie(s)** (profils : dialogues) · catégorie : notification
- Détails : `{"alerte":"Carrousel des marées est dans ton sac ! Pose-le chez toi."}`

### 29. 🟡 Gêne — Le jeu saccade (une image prend plus de 0,3 s)
- Vu **2 fois** dans **2 partie(s)** (profils : dialogues, batiments) · catégorie : lenteur
- Détails : `{"ms":[466],"pendant":["entrer dans musee"]}`

### 30. 🟡 Gêne — Difficile d'entrer dans « camping » en marchant vers la porte
- Vu **1 fois** dans **1 partie(s)** (profils : dialogues) · catégorie : batiment
- Où : île (x 32.5, z 14.6)

### 31. 💡 Idée — Une grande alerte s'affiche en plus de la notification pour « Poisson rouge »
- Vu **3 fois** dans **3 partie(s)** (profils : pecheur, economie) · catégorie : notification
- Détails : `{"alerte":"J'ai attrapé : Poisson rouge ! (Commun) (nouveau !)"}`

### 32. 💡 Idée — Une grande alerte s'affiche en plus de la notification pour « Axolotl »
- Vu **4 fois** dans **2 partie(s)** (profils : pecheur) · catégorie : notification
- Détails : `{"alerte":"J'ai attrapé : Axolotl ! (Collector 🌟✨✨) (nouveau !)"}`

### 33. 💡 Idée — Une grande alerte s'affiche en plus de la notification pour « Carpe »
- Vu **3 fois** dans **2 partie(s)** (profils : pecheur) · catégorie : notification
- Détails : `{"alerte":"J'ai attrapé : Carpe ! (Commun) (nouveau !)"}`

### 34. 💡 Idée — La perche ne fait rien face à la rivière, sans aucun message pour expliquer pourquoi
- Vu **3 fois** dans **2 partie(s)** (profils : perche) · catégorie : perche
- Où : île (x -5.8, z 27.2) ; île (x -7.7, z 31.9) ; île (x -7.3, z 7.1)

### 35. 💡 Idée — Utiliser « net » sur « tree » ne fait rien et n'affiche rien (le joueur ne sait pas pourquoi)
- Vu **1 fois** dans **1 partie(s)** (profils : outils) · catégorie : retour

### 36. 💡 Idée — Une grande alerte s'affiche en plus de la notification pour « Carabe doré »
- Vu **1 fois** dans **1 partie(s)** (profils : insectes) · catégorie : notification
- Détails : `{"alerte":"J'ai attrapé : Carabe doré ! (Rare ✨) (nouveau !)"}`

### 37. 💡 Idée — Une grande alerte s'affiche en plus de la notification pour « Bernard-l'ermite »
- Vu **1 fois** dans **1 partie(s)** (profils : insectes) · catégorie : notification
- Détails : `{"alerte":"J'ai attrapé : Bernard-l'ermite ! (Rare ✨) (nouveau !)"}`

### 38. 💡 Idée — Une grande alerte s'affiche en plus de la notification pour « Bernard-l'ermite rose »
- Vu **1 fois** dans **1 partie(s)** (profils : insectes) · catégorie : notification
- Détails : `{"alerte":"J'ai attrapé : Bernard-l'ermite rose ! (Commun) (nouveau !)"}`

### 39. 💡 Idée — Une grande alerte s'affiche en plus de la notification pour « Crabe vert »
- Vu **1 fois** dans **1 partie(s)** (profils : insectes) · catégorie : notification
- Détails : `{"alerte":"J'ai attrapé : Crabe vert ! (Commun) (nouveau !)"}`

### 40. 💡 Idée — Une grande alerte s'affiche en plus de la notification pour « Tourteau »
- Vu **1 fois** dans **1 partie(s)** (profils : insectes) · catégorie : notification
- Détails : `{"alerte":"J'ai attrapé : Tourteau ! (Rare ✨) (nouveau !)"}`

### 41. 💡 Idée — Une grande alerte s'affiche en plus de la notification pour « Gardon »
- Vu **1 fois** dans **1 partie(s)** (profils : economie) · catégorie : notification
- Détails : `{"alerte":"J'ai attrapé : Gardon ! (Commun) (nouveau !)"}`

### 42. 💡 Idée — Une grande alerte s'affiche en plus de la notification pour « Vulcain »
- Vu **1 fois** dans **1 partie(s)** (profils : insectes) · catégorie : notification
- Détails : `{"alerte":"J'ai attrapé : Vulcain ! (Commun) (nouveau !)"}`

### 43. 💡 Idée — Une grande alerte s'affiche en plus de la notification pour « Cloporte »
- Vu **1 fois** dans **1 partie(s)** (profils : insectes) · catégorie : notification
- Détails : `{"alerte":"J'ai attrapé : Cloporte ! (Commun) (nouveau !)"}`

### 44. 💡 Idée — Une grande alerte s'affiche en plus de la notification pour « Truite »
- Vu **1 fois** dans **1 partie(s)** (profils : economie) · catégorie : notification
- Détails : `{"alerte":"J'ai attrapé : Truite ! (Commun) (nouveau !)"}`

## 3. Le regard des joueurs

_Règles tirées de ce que remarquent les joueurs de ces genres, appliquées aux mesures des bots. Les chiffres sont des preuves, les idées sont des propositions à valider._

### Joueur·se « île cosy » (collection, ambiance, personnages)

- **Beaucoup de poissons ratés** — 15 ratés pour 12 attrapés ; réactions ratées : médiane 0.7 s  
  → Élargir la fenêtre de ferrage (environ 0,8 s) ou faire vibrer/sonner plus fort à la touche.
- **Le temps pour ferrer le poisson** — réussi jusqu'à 0.9 s ; raté dès 0.5 s (un humain réagit en 0,3 à 0,8 s, plus sur téléphone)  
  → Si la fenêtre est plus courte que 0,8 s, beaucoup de joueurs rateront sans comprendre pourquoi.
- **Le mini-jeu de pêche à jauge** — 12 combats ; réussite des bots débutants 100 %, des bots habiles 100 % ; durée médiane 2.7 s ; temps dans la zone verte 95.6 %  
  → Difficulté raisonnable.
- **Les personnages répètent les mêmes phrases** — « Mme Brindille : Bonjour Tom ! 🦕 Musée : apporter #trouvailles différentes (pois » ×13 dans une même partie ; « Mme Brindille : Pour convaincre le Prof. Mottie de venir, il me faut #trouvaille » ×13 dans une même partie ; « Mme Brindille : Bonjour Lou ! 🦕 Musée : apporter #trouvailles différentes (pois » ×6 dans une même partie  
  → Plus de répliques par personnage, varier selon l'heure, la saison, l'amitié ; ne pas redire la même phrase deux fois de suite.
- **Message vu très souvent** — « Mairie » ×28  
  → Si un message revient tout le temps, il doit devenir discret (icône, son) ou disparaître.

### Joueur·se « bac à sable » (récolte, construction, liberté)

- **Le rendement du bois** — 6.2 objets par arbre, 6 coups par arbre, 1.5 bois/minute (tous bots confondus)  
  → Rendement correct : vérifier que les arbres repoussent pour ne pas raser l'île.
- **Les déplacements accrochent** — 11.7 blocages par minute ; causes : eau 307, falaise 250, pente trop raide sans falaise visible 225, décor solide (mur, muret, étal, clôture…) 107  
  → Faire glisser le personnage le long des obstacles au lieu de l'arrêter net ; collisions plus rondes autour des arbres et des rochers.
- **Des endroits difficiles à atteindre** — 99 trajets abandonnés sur 419 (23.6 %)  
  → Ajouter des rampes ou des ponts, ou vérifier que ces endroits ne sont pas fermés par erreur.
- **La perche** — 6 sauts réussis, 3 refusés  
  → La perche fonctionne bien.
- **Outils qui ne réagissent pas** — net → tree  
  → Chaque outil sur chaque chose devrait au moins faire un petit geste ou un message (« la pelle rebondit sur le rocher »).

### Joueur·se « gestion / économie »

- **Ce que rapporte chaque activité** — rocher 5019.2 Poufs/min · creuser 3092.4 Poufs/min · couper 2493.6 Poufs/min · pecher 1436.6 Poufs/min · herbe 29.4 Poufs/min · insecte 0 Poufs/min · secouer 0 Poufs/min
- **Fourchettes de prix par type** — food 50–1650 · fruit 40–250 · misc 0–10000 · shell 60–3200 · material 5–6000 · flower 40–900 · fossil 900–4000 · plan 0–0 · furniture 200–28000
- **Objets à 0 Poufs** — pousse_poufs, sac_pieces, pouf_piece, pouf_pile, pouf_bourse, pouf_boite, pouf_coffret, plan_mairie, plan_maison, plan_musee, plan_boutique, plan_parcelle, plan_camping, plan_pont, plan_rampe  
  → Vérifier si c'est voulu (sinon ils ne se vendent pas).
- **Bêtes les plus chères / les moins chères** — Cœlacanthe 15000, Axolotl 12000, Esturgeon 10000 … Gerris 130, Sardine 120, Fourmi 80

### Pour tous

- **Actions que le bot n'a pas réussi à faire « à la main »** — entrer par la fonction du jeu ×22 · sortir par la fonction du jeu ×3 · changer d'apparence par la fonction du jeu ×7 · entrer/sortir vite ×18  
  → Ce sont des endroits où l'interface n'est pas évidente (ou pas encore comprise par le bot) : à regarder.

## Récit d'une partie banale (vue par le bot)

**Partie 1** — 1000 Poufs à la fin, 0 pièce(s) au musée, bâtiments : aeroport, house, mairie, boutique. Objectif affiché à la fin : « 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 0/4. »

- 0:01 on me dit : « Mme Brindille: Bonjour Tom ! Je suis Mme Brindille, je m'occupe de l'île et de ses habitants. B »
- 0:01 on me dit : « Mme Brindille: Voici le plan de ta maison 🏠 ! Installe-la où tu veux : ouvre ton sac, choisis  »
- 0:01 on me dit : « Mme Brindille: Et il faut aussi une mairie ! Pour commencer, une simple tente ; on construira u »
- 0:01 ⚠️ Insecte « Vulcain » sous le sol
- 0:05 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:06 le jeu m'affiche « La tente de Mme Brindille est installée ! ⛺ »
- 0:06 ✅ posé : plan_maison
- 0:07 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:08 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 0:09 le jeu m'affiche « Ta maison est construite ! 🏠 »
- 0:18 le jeu m'affiche « Mairie (tente provisoire) »
- 0:20 on me dit : « Mme Brindille: Voici pour toi : Plan de la mairie, Plan de la boutique, Fontaine, Banc du parc, »
- 0:20 on me dit : « Mme Brindille: Astuce : avec la touche M (ou l'appli Aménager du téléphone), tu peux ensuite dé »
- 0:24 ✅ quête : 🏛️ Poser la mairie (plan dans le sac). 🛒 Poser la boutique (plan dans le sac).
- 0:25 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:25 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 0:27 ✅ posé : plan_mairie
- 0:27 ✅ quête : 🛒 Poser la boutique (plan dans le sac).
- 0:28 le jeu m'affiche « La mairie est construite ! Va jeter un œil à l'intérieur. »
- 0:28 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:29 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 0:31 le jeu m'affiche « La boutique est construite ! Va jeter un œil à l'intérieur. »
- 0:31 ✅ posé : plan_boutique
- 0:31 ✅ quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 0
- 0:46 le jeu m'affiche « Mairie »
- 0:49 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 0:50 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 0:57 le jeu m'affiche « Avance contre la porte un instant. »
- 0:59 ⚠️ Difficile d'entrer dans « mairie » en marchant vers la porte
- 1:00 le jeu m'affiche « Mairie »
- 1:03 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 1:04 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 1:11 le jeu m'affiche « Mairie »
- 1:14 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 1:15 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 1:22 le jeu m'affiche « Avance contre la porte un instant. »
- 1:25 le jeu m'affiche « Mairie »
- 1:30 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 1:31 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 1:52 ⚠️ Fausse pente : une pente bloque le joueur sans contour de falaise
- 2:19 le jeu m'affiche « Mairie »
- 2:21 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 2:22 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 2:30 le jeu m'affiche « Avance contre la porte un instant. »
- 2:32 le jeu m'affiche « Mairie »
- 2:37 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 2:38 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 2:46 le jeu m'affiche « Avance contre la porte un instant. »
- 2:48 le jeu m'affiche « Mairie »
- 2:53 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 2:54 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 3:13 on me dit : « Astuce: La mer est profonde ! Pour nager et plonger, il te faut la combinaison avec son  »
- 3:16 ⚠️ Bloqué alors que le jeu dit la place libre (à vérifier sur la capture)
- 3:25 le jeu m'affiche « Mairie »
- 3:27 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 3:28 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 3:36 le jeu m'affiche « Avance contre la porte un instant. »
- 3:38 le jeu m'affiche « Mairie »
- 3:43 on me dit : « Mme Brindille: Bonjour Tom ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 3:44 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »

**Partie 14** — 1000 Poufs à la fin, 0 pièce(s) au musée, bâtiments : aeroport, house, mairie, boutique. Objectif affiché à la fin : « 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 1/4. »

- 0:01 le jeu m'affiche « 🎁 Cadeau de bienvenue : un établi et un coffre ! Pose-les depuis ton sac. »
- 0:01 ⚠️ Une grande alerte s'affiche en plus de la notification pour « Établi »
- 0:01 ⚠️ Une grande alerte s'affiche en plus de la notification pour « Coffre »
- 0:02 on me dit : « Mme Brindille: Bonjour Lou ! Je suis Mme Brindille, je m'occupe de l'île et de ses habitants. B »
- 0:02 on me dit : « Mme Brindille: Voici le plan de ta maison 🏠 ! Installe-la où tu veux : ouvre ton sac, choisis  »
- 0:02 on me dit : « Mme Brindille: Et il faut aussi une mairie ! Pour commencer, une simple tente ; on construira u »
- 0:05 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:07 le jeu m'affiche « La tente de Mme Brindille est installée ! ⛺ »
- 0:07 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:07 ✅ posé : plan_maison
- 0:08 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 0:09 le jeu m'affiche « Ta maison est construite ! 🏠 »
- 0:19 ⚠️ Le joueur est caché derrière : arbre
- 0:31 le jeu m'affiche « Mairie (tente provisoire) »
- 0:33 on me dit : « Mme Brindille: Voici pour toi : Plan de la mairie, Plan de la boutique, Fontaine, Banc du parc, »
- 0:33 on me dit : « Mme Brindille: Astuce : avec la touche M (ou l'appli Aménager du téléphone), tu peux ensuite dé »
- 0:37 ✅ quête : 🏛️ Poser la mairie (plan dans le sac). 🛒 Poser la boutique (plan dans le sac).
- 0:38 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:38 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 0:40 ✅ posé : plan_mairie
- 0:40 ✅ quête : 🛒 Poser la boutique (plan dans le sac).
- 0:41 le jeu m'affiche « La mairie est construite ! Va jeter un œil à l'intérieur. »
- 0:41 le jeu m'affiche « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- 0:42 on me dit : « Aperçu: Voilà à quoi ressemblera le bâtiment en vrai. On construit ici ? »
- 0:43 ✅ posé : plan_boutique
- 0:43 ✅ quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 0
- 0:44 le jeu m'affiche « La boutique est construite ! Va jeter un œil à l'intérieur. »
- 0:46 ⚠️ Le joueur est caché derrière : bâtiment mairie
- 0:58 le jeu m'affiche « Mairie »
- 1:00 on me dit : « Mme Brindille: Bonjour Lou ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 1:01 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 1:36 le jeu m'affiche « Trop tard, il s'est enfui ! »
- 1:45 le jeu m'affiche « Mairie »
- 1:49 on me dit : « Mme Brindille: Bonjour Lou ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 1:50 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 2:02 ⚠️ Le joueur est caché derrière : arbre
- 2:07 ⚠️ Fausse pente : une pente bloque le joueur sans contour de falaise
- 3:20 ⚠️ Le joueur est caché derrière : arbre
- 3:32 ⚠️ Le joueur est caché derrière : bâtiment mairie
- 3:44 ⚠️ Difficile d'entrer dans « mairie » en marchant vers la porte
- 3:45 le jeu m'affiche « Mairie »
- 3:50 on me dit : « Mme Brindille: Bonjour Lou ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 3:51 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 3:58 le jeu m'affiche « Avance contre la porte un instant. »
- 4:01 le jeu m'affiche « Mairie »
- 4:04 on me dit : « Mme Brindille: Bonjour Lou ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 4:05 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 4:19 le jeu m'affiche « Boutique »
- 4:29 le jeu m'affiche « Mairie »
- 4:31 on me dit : « Mme Brindille: Bonjour Lou ! 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, »
- 4:32 on me dit : « Mme Brindille: Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : »
- 4:41 ⚠️ Le joueur est caché derrière : arbre
- 4:50 ⚠️ Le joueur est caché derrière : bâtiment house
- 4:53 ⚠️ Le joueur est caché derrière : bâtiment boutique
- 4:55 le jeu m'affiche « J'ai déterré : Ammonite ! »

## 4. Mesures brutes

| Mesure | Valeur |
|---|---|
| activité choisie : creuser | 8 |
| activité choisie : explorer | 2 |
| activité choisie : herbe | 1 |
| activité choisie : insecte | 3 |
| activité choisie : parler | 2 |
| activité choisie : pecher | 2 |
| activité choisie : rocher | 1 |
| activité choisie : secouer | 2 |
| apparences essayées | 7 |
| applis du téléphone vues | 98 |
| arbres frappés : birch | 4 |
| arbres frappés : cherry | 3 |
| arbres frappés : fruit | 5 |
| arbres frappés : pine | 4 |
| arbres frappés : round | 6 |
| arbres frappés | 22 |
| arbres secoués avec succès | 2 |
| aucun trou à creuser | 4 |
| blocages contre un obstacle | 1055 |
| bois obtenu : birch | 20 |
| bois obtenu : cherry | 24 |
| bois obtenu : fruit | 42 |
| bois obtenu : pine | 20 |
| bois obtenu : round | 30 |
| bois récolté | 136 |
| changements de lieu | 49 |
| choix sans effet visible | 1 |
| chutes animées depuis un arbre | 77 |
| combats à la jauge | 12 |
| conversations | 2 |
| coups de filet ratés | 4 |
| entrées au hasard | 852 |
| entrées ratées | 22 |
| entrées réussies | 37 |
| escaliers pris | 2 |
| insecte : Bernard-l'ermite rose | 1 |
| insecte : Bernard-l'ermite | 1 |
| insecte : Carabe doré | 1 |
| insecte : Cloporte | 1 |
| insecte : Crabe vert | 1 |
| insecte : Mauvaise herbe | 1 |
| insecte : Tourteau | 1 |
| insecte : Vulcain | 1 |
| insectes attrapés | 8 |
| lancers ratés (pas de ligne) | 2 |
| lancers | 27 |
| mauvaises herbes arrachées | 1 |
| objets de musée mais pas de musée | 5 |
| objets tombés observés | 138 |
| pierres et minerais récoltés | 11 |
| points d'intérêt testés | 16 |
| poisson : Axolotl | 4 |
| poisson : Carpe | 3 |
| poisson : Gardon | 1 |
| poisson : Poisson rouge | 3 |
| poisson : Truite | 1 |
| poissons attrapés | 12 |
| poissons ratés | 15 |
| poses réussies | 8 |
| ramassages notifiés | 272 |
| rochers frappés | 3 |
| sauts à la perche refusés | 3 |
| sauts à la perche réussis | 6 |
| scénario absurde : aller au bord de la carte | 2 |
| scénario absurde : changer d'outil en pleine action | 3 |
| scénario absurde : courir dans la mer sans combinaison | 1 |
| scénario absurde : entrer et sortir 6 fois très vite | 3 |
| scénario absurde : foncer dans un mur 15 s | 3 |
| scénario absurde : ouvrir le sac pendant la pêche | 1 |
| scénario absurde : pousser un personnage | 3 |
| scénario absurde : s'asseoir puis bouger tout de suite | 2 |
| scénario absurde : sauter sur le bord d'un pont | 1 |
| scénario absurde : spammer Action 40 fois devant un arbre | 1 |
| scénario absurde : téléphone ouvert/fermé 20 fois | 2 |
| scénario absurde : vider tout le sac par terre | 3 |
| scénario absurde : vue de dessus en marchant | 3 |
| scénario absurde : Échap pendant un placement | 2 |
| secondes joueur caché | 347 |
| tenues essayées | 35 |
| trajets abandonnés | 99 |
| trajets réussis | 320 |
| trous creusés avec trouvaille | 9 |
| trouvé : Ammonite | 3 |
| trouvé : Dent de dino | 2 |
| trouvé : Fossile mystère | 2 |
| trouvé : Pomme | 1 |
| trouvé : Trilobite | 2 |
| visites à Mme Brindille pour l'histoire | 21 |
| échelles sans effet | 1 |
| Poufs/minute : couper | médiane 2493.6 · moyenne 2493.6 · 1 mesures |
| Poufs/minute : creuser | médiane 5647.4 · moyenne 3092.4 · 4 mesures |
| Poufs/minute : herbe | médiane 58.8 · moyenne 29.4 · 2 mesures |
| Poufs/minute : insecte | médiane 0 · moyenne 0 · 5 mesures |
| Poufs/minute : pecher | médiane 731.5 · moyenne 1436.6 · 6 mesures |
| Poufs/minute : rocher | médiane 2038.5 · moyenne 5019.2 · 3 mesures |
| Poufs/minute : secouer | médiane 0 · moyenne 0 · 3 mesures |
| attente avant touche (s) | médiane 9 · moyenne 9.1 · 27 mesures |
| cases essayées avant de trouver une place | médiane 20 · moyenne 17 · 8 mesures |
| coups de hache par arbre | médiane 6 · moyenne 6 · 22 mesures |
| distance d'exploration (m) | médiane 23.7 · moyenne 595.3 · 22 mesures |
| durée attraper un insecte | médiane 9 · moyenne 8.1 · 8 mesures |
| durée couper un arbre | médiane 12.2 · moyenne 12.5 · 22 mesures |
| durée creuser un trou | médiane 8.4 · moyenne 8.9 · 9 mesures |
| durée du combat gagné (s) | médiane 2.7 · moyenne 3.9 · 12 mesures |
| durée du combat à la jauge (s) | médiane 2.7 · moyenne 3.9 · 12 mesures |
| durée entrer dans aeroport | médiane 36.7 · moyenne 36.7 · 2 mesures |
| durée entrer dans mairie | médiane 37.8 · moyenne 37.2 · 2 mesures |
| durée entrer dans musee | médiane 19.8 · moyenne 16.3 · 2 mesures |
| durée frapper un rocher | médiane 11 · moyenne 9.4 · 3 mesures |
| durée poser plan_boutique | médiane 2.2 · moyenne 2.2 · 2 mesures |
| durée poser plan_mairie | médiane 2.4 · moyenne 2.3 · 2 mesures |
| durée poser plan_maison | médiane 2.2 · moyenne 1.8 · 4 mesures |
| durée pêcher un poisson | médiane 18 · moyenne 19 · 12 mesures |
| durée ramasser un objet | médiane 0.8 · moyenne 0.8 · 125 mesures |
| durée secouer un arbre | médiane 3.3 · moyenne 3.1 · 2 mesures |
| durée sortir de aeroport | médiane 2.8 · moyenne 1.4 · 2 mesures |
| durée sortir de mairie | médiane 27.5 · moyenne 27.5 · 2 mesures |
| durée sortir de musee | médiane 27.6 · moyenne 15.3 · 2 mesures |
| durée traverser l'île | médiane 5.4 · moyenne 7.8 · 8 mesures |
| réactions ratées (s) | médiane 0.7 · moyenne 0.7 · 15 mesures |
| temps de réaction du bot (s) | médiane 0.7 · moyenne 0.7 · 15 mesures |
| temps passé dans la zone verte (%) | médiane 95.6 · moyenne 88 · 12 mesures |

Images calculées : 306254 · temps moyen de calcul d'une image (sans le dessin) 0.7 ms · images lentes (> 50 ms) 30 · pire 2010.2 ms

**Étapes atteintes (médiane, en secondes après le début)**

- plus de trous à fossiles : 103 s (1 partie(s))
- posé : plan_maison : 7 s (2 partie(s))
- quête : 🏛️ Poser la mairie (plan dans le sac). 🛒 Poser la boutique (plan dans le sac). : 37 s (2 partie(s))
- posé : plan_mairie : 40 s (2 partie(s))
- quête : 🛒 Poser la boutique (plan dans le sac). : 40 s (2 partie(s))
- posé : plan_boutique : 43 s (2 partie(s))
- quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 0 : 43 s (2 partie(s))
- entré : aeroport : 38 s (2 partie(s))
- entré : mairie : 92 s (2 partie(s))
- coincé : 142 s (1 partie(s))
- entré : musee : 155 s (2 partie(s))
- quête : 🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — 1 : 354 s (1 partie(s))

**Messages les plus vus**

- ×28 « Mairie »
- ×22 « Encore un coup pour abattre l'arbre… »
- ×22 « L'arbre est abattu ! (pelle sur la souche pour l'enlever) »
- ×17 « Mode aménagement : l'objet entouré en jaune peut être pris avec Espace. Tu peux continuer à jouer normalement. »
- ×17 « Mode aménagement terminé »
- ×15 « Trop tard, il s'est enfui ! »
- ×12 « Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir. »
- ×12 « Cet objet se vend à la boutique (ou se donne au musée). »
- ×11 « Mets-toi face à l'eau pour lancer. »
- ×9 « Avance contre la porte un instant. »
- ×7 « 📦 Fauteuil commandé : livré dans ton sac ! »
- ×7 « 📦 Fauteuil à coussins commandé : livré dans ton sac ! »
- ×7 « 📦 Grand lit bleu commandé : livré dans ton sac ! »
- ×6 « La perche sert à sauter par-dessus une rivière étroite : mets-toi face à la rive. »
- ×6 « 🎥 Vue troisième personne »

**Causes des blocages en marchant**

- eau : 307
- falaise : 250
- pente trop raide sans falaise visible : 225
- décor solide (mur, muret, étal, clôture…) : 107
- mur ou meuble (intérieur) : 42
- bâtiment : 39
- pont (rambarde) : 16
- bâtiment mairie : 14
- rien (le jeu dit que la place est libre : objet posé, clôture ou carte de collisions ?) : 12
- bâtiment musee : 9
- arbre : 7
- bâtiment house : 7
- rocher : 5
- terrasse/ponton (marche trop haute) : 5
- MUR INVISIBLE autour du bâtiment mairie (son emprise dépasse ses murs) : 3
- objet posé (banc, lampadaire, déco…) : 3
- buisson : 1
- personnage : 1
- bâtiment boutique : 1
- eau sous un pont : 1

**Outil × cible : ce qui se passe**

- net → tree : rien
- rod → bush : message : Mets-toi face à l'eau pour lancer.
- rod → eau : message : Trop tôt… le poisson a eu peur.
- rod → rock : message : Mets-toi face à l'eau pour lancer.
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
