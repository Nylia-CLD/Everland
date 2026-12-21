# Journal des modifications

## 21/12 — Aperçu des plans de construction (lot 35)
- Demande : avec un plan (ex. kit de rampe), voir un aperçu bleu transparent qui bouge avec le joueur et se cale au bon endroit, puis un aperçu « en vrai » avant de poser.
- Avant : le kit de rampe et le kit de pont construisaient tout de suite, sans aperçu. Les plans de bâtiments avaient un aperçu vert/rouge et se posaient directement avec Espace.
- Maintenant (dans les 2 HTML) :
  - Kit de rampe / kit de pont : mode construction « plan35 ». Fantôme bleu transparent : pâle devant le joueur tant qu'il n'y a pas de bon endroit (message ✋), puis calé sur la falaise (rampe) ou en travers de la rivière (pont) avec le message ✅.
  - Espace : le fantôme est remplacé par le vrai modèle (marches de pierre + terre pour la rampe, pont BR_pierre, vraie maison/mairie/boutique/musée/camping) et une question : Oui, construire ici / Non, je cherche ailleurs / Annuler le plan.
  - Plans de bâtiments : fantôme bleu quand l'emplacement est bon (rouge sinon, comme avant), même aperçu réaliste avant de construire. Les déménagements (« Déplacer un bâtiment », tente) ne changent pas.
- Code : `conception/retours/plans35.js` (nouvelles méthodes de la classe du jeu : startPlan35, rampTarget35, bridgeTarget35, planStep35, planConfirm35, planCommit35…) et `conception/retours/plans35.py` qui les insère dans les HTML (après changeRoom20) et branche 5 petits points : useItem (kits), place(), updateGhost(), cancelPlacing(), aperçu des bâtiments. Le script refuse de patcher deux fois et s'arrête si le code visé a changé.
- placeRamp / placeBridge sont gardées (plus appelées par les kits) : mêmes règles de validité recopiées dans rampTarget35 / bridgeTarget35.
- Testé (Chromium sans écran, île TEST) : rampe (aperçu, « Non », « Oui » → rampe construite, kit retiré), pont (aperçu, construit), parcelle (aperçu bleu, maison réelle, puis choix de l'habitant). Aucune erreur console. Captures : planches/plans35-*.jpg.
- Pas testé : vue de dessus (G) pendant un plan, jeu à deux, téléphone tactile. Échap ne ferme pas la question (comme les autres dialogues du jeu) : il faut choisir un bouton.
- À reporter dans le source TypeScript (game.ts) quand le source sera synchronisé avec les HTML.

### Retour du 21/12 5h04 sur l'aperçu
- Cause : l'aperçu « en vrai » de la rampe était une boîte posée contre la falaise, la falaise n'était pas creusée, donc la rampe semblait plantée dans le mur. Et le jeu acceptait une rampe collée à une autre (il restait un bout de mur fin entre les deux) ou à un coin de falaise.
- Aperçu réaliste de la rampe : `carve35` creuse pour de vrai le relief autour de la rampe (même formule que la génération de l'île, Y1/K1), reconstruit le sol (g6) et pose les marches ; `uncarve35` remet le relief d'origine si on répond « Non » ou « Annuler ». Le rendu est identique à la rampe construite.
- Fantôme bleu : forme de rampe (coin) avec marches plus claires, dessinée par-dessus la falaise (hologramme), qui pulse doucement. Rouge s'il est calé à un endroit refusé.
- Nouveaux refus (rampTarget35) : falaise pas droite sur toute la largeur, rampe à moins de 5,5 m d'une autre, case occupée (arbre, rocher, objet, bâtiment), sable ou eau. Espace sur un endroit refusé : `this.refuse()` (non de la tête + bruit + message). Pareil pour les plans de bâtiments.
- Testé sur l'île TEST : refus à 3–5 m de la rampe existante, accepté à 6–8 m ; aperçu creusé, « Non » remet la falaise, « Oui » construit. Pas d'erreur console.

### Retour du 21/12 5h15 : grille et rampe plus jolie
- Grille (décision du 21/12, 1 case = 1 m) : `grid35()` donne la direction du joueur arrondie à l'un des 4 axes, sa case et la ligne de grille la plus proche.
  - Rampes : axe sur une ligne de grille (la rampe couvre 2 cases), bouts au centre des cases (`rampTarget35`).
  - Ponts : même principe, départ et arrivée au centre des cases, sur la terre ferme des deux côtés (`bridgeTarget35`).
  - Échelles : `useLadder` part du centre de la case du joueur et teste les cases à 1, 2 et 3 m devant (au lieu de 1,2 / 1,5 / 1,8 m), échelle toujours droite.
- Rampe plus jolie : `rampDeco35` (fichier `conception/retours/rampe35.js`, inséré avant `g6`) remplace le contenu de `buildSteps` : une marche tous les ~42 cm, pierres arrondies de 4 teintes un peu de travers, bordures de pierre des deux côtés. Sert aussi pour l'aperçu réaliste. Touche toutes les rampes, anciennes comprises.
- Testé sur l'île TEST : rampes à différents angles et positions (toujours calées), pont calé, 6 échelles posées toutes droites (capture plans35-8-echelles-grille.jpg). Pas d'erreur console.
- Pas testé : échelles et ponts à deux joueurs ; pas d'aperçu pour l'échelle (elle reste posée tout de suite, comme avant).

### Retour du 21/12 5h23 : échelles et angles
- Échelle : `ladder35(hauteur)` (dans `rampe35.js`) remplace le modèle « ladder » étiré (5 barreaux) dans `useLadder` : deux montants, barreaux tous les ~28 cm, chevilles et patins en fer. Le groupe reste `mesh.children[0]`, donc l'animation de pose/montée de la tâche animations (PR 3, anim_outils.js) continue de marcher.
- Une seule échelle posée à la fois : en poser une autre enlève la précédente (avant, on pouvait en poser à l'infini, ce qu'on voyait sur la capture).
- Rotation : `rotPlan35` sur la touche R (Maj+R à l'envers), crans de 15° autour de la direction du joueur (-30 à +45). En biais, `grid35` part du coin de case le plus proche et `rampTarget35` / `bridgeTarget35` arrondissent les deux bouts aux coins de cases (l'angle exact peut donc varier de quelques degrés pour rester sur la grille). Tout droit (0°), rien ne change.
- Attention `_()` (pavé arrondi) : son y est le BAS de la pièce, pas le centre.
- Testé sur l'île TEST : rampe à -30° construite, pont à 30°, échelle (7 barreaux). Pas d'erreur console. Pas testé : téléphone (pas de touche R), jeu à deux.
