# Bots testeurs — « Petite Île à Deux »

Des petits robots jouent au jeu tout seuls, dans un navigateur invisible, et notent tout ce qui cloche.
À la fin, ils écrivent un **rapport** : les bugs (avec l'endroit et une capture d'écran), et des **idées
d'amélioration** vues comme les verrait un joueur.

Ce dossier ne touche pas au jeu : il ouvre les fichiers HTML du jeu (à la racine du dépôt) et joue dessus.

## Lancer les bots

```bash
cd bots
npm install                 # une seule fois (installe Playwright)
npx playwright install chromium   # une seule fois (le navigateur invisible)

node lancer.mjs                                    # 1 partie de chaque bot, 90 s chacune
node lancer.mjs --parties 52 --duree 300           # 4 parties de chaque bot, 5 minutes chacune
node lancer.mjs --profils pecheur,insectes --parties 10   # seulement certains bots
node lancer.mjs --ile neuve                        # tout le monde commence une partie de zéro
```

Le rapport arrive dans `bots/rapports/<date>/RAPPORT.md`, avec les captures dans `captures/`.

## Les bots

| Bot | Ce qu'il fait | Ce qu'il cherche |
|---|---|---|
| `banal` | Commence une partie **de zéro**, suit l'histoire (Mme Brindille, la flèche, les plans, la tente, la maison…) puis vit sa vie. Chaque bot a des **goûts différents** (l'un pêche beaucoup, l'autre creuse…). | Étapes d'histoire bloquées ou trop longues, tout ce qui gêne un nouveau joueur |
| `bucheron` | Coupe du bois en boucle, vend, recommence | Rendement, arbres qui ne repoussent pas, coups sans effet, bois qui flotte ou tombe dans l'eau |
| `fossiles` | Creuse tous les trous, apporte au musée | Trous impossibles à creuser, doublons, trajets vers le musée |
| `pecheur` | Pêche avec des réflexes plus ou moins rapides | Attente avant la touche, poissons ratés, lancers qui ne partent pas |
| `insectes` | Chasse au filet en s'approchant doucement | Insectes qui fuient trop, insectes sous le sol |
| `perche` | Saute les rivières à la perche, essaie l'échelle sur les falaises | Atterrissages dans l'eau ou dans un mur, perche qui refuse sans dire pourquoi |
| `outils` | Essaie **chaque outil sur chaque chose** (arbre, rocher, herbe, eau, personnage…) | Combinaisons qui ne font rien et n'affichent rien |
| `batiments` | Entre dans chaque bâtiment, longe les murs, touche tous les points, prend les escaliers, ressort | Portes difficiles, sorties par accident, impossible de ressortir |
| `dialogues` | Parle à tout le monde, essaie **tous les choix** | Phrases répétées, textes cassés (« undefined »), dialogues en boucle ou qui ne se ferment pas |
| `apparence` | Change d'apparence et de tenue, ouvre toutes les applis du téléphone | Personnage déformé, clics qui plantent |
| `economie` | Mesure ce que rapporte chaque activité, analyse les prix | Activités qui rapportent beaucoup trop ou pas assez, objets à 0 Poufs |
| `aleatoire` | Appuie sur n'importe quelle touche, clique n'importe où | Plantages, menus qui restent bloqués |
| `absurde` | Fonce dans les murs, spamme Action, entre/sort 6 fois très vite, court dans la mer sans combinaison… | Tout ce qui casse quand on fait n'importe quoi |

## Ce que surveillent les détecteurs (pour tous les bots, à chaque image)

- **Collisions** : mur invisible (bloqué sans rien devant), joueur coincé dans aucune direction, joueur *dans* un obstacle, fausses pentes.
- **Gravité** : joueur sous le sol ou qui flotte, objets du décor qui flottent ou sont enterrés, **fruits/bois qui apparaissent par terre sans tomber**, objets qui restent en l'air ou tombent dans l'eau.
- **Eau** : nager sans combinaison, objets posés dans l'eau.
- **Personnages** : dans un mur, dans l'eau, sous le sol, en l'air.
- **Caméra** : joueur caché derrière un bâtiment ou un arbre.
- **Dialogues et messages** : texte cassé, dialogue qui ne se ferme pas, phrases très longues, messages trop fréquents.
- **Erreurs** : toute erreur JavaScript, tout « Petit souci » affiché par le jeu, le jeu qui se fige.

## Le « regard de joueur »

Le rapport contient une partie « Le regard des joueurs » : des règles tirées de ce que remarquent vraiment
les joueurs, appliquées aux chiffres mesurés.

- **Joueur·se « île cosy »** (type jeux de vie insulaire) : attente à la pêche, insectes frustrants,
  personnages qui se répètent, trop de messages, sac trop petit, objectif pas clair.
- **Joueur·se « bac à sable »** (type jeux de construction/survie) : rendement du bois, ressources épuisées,
  déplacements qui accrochent, endroits inaccessibles, outils sans réaction.
- **Joueur·se « gestion / économie »** : Poufs gagnés par minute selon l'activité, déséquilibres, prix.

Les bots ne savent pas juger la beauté ni le plaisir : pour ça, Claude lit le rapport et regarde les captures,
puis propose les améliorations.

## Et le « million de parties » ?

Le jeu utilise de vraies horloges (animations, délais, jour/nuit) : une partie de bot dure donc le même temps
qu'une vraie partie. Avec un ordinateur à 4 cœurs, on fait tourner environ 4 parties en même temps :
**environ 50 parties de 5 minutes par heure**. Un million de parties de 5 minutes, ce serait près de 10 ans
de jeu en continu : pas faisable, et pas utile, car les mêmes bugs reviennent vite. Après quelques centaines
de parties, on ne trouve presque plus rien de nouveau. La bonne méthode : une grosse série de temps en temps
(50 à 200 parties), et une petite série ciblée après chaque correction pour vérifier que rien n'est cassé.

## Pour une IA qui reprend le projet

- `lancer.mjs` : ouvre les HTML avec Playwright (Chromium sans fenêtre, SwiftShader), crée la partie
  (`.creator2` → `#nm` → `.c2-go` → `.c2-confirm .yes` → `.isle` → `.go`) ou ouvre le HTML TEST,
  injecte `navigateur/bot.js` et `navigateur/profils.js`, coupe le dessin (`renderer.render` vide)
  pendant la partie et le remet pour les captures.
- `navigateur/bot.js` : le cerveau commun (joystick `g.joy` corrigé de `camYaw`, `B.act()` = Action,
  `B.talkThrough()` = dialogues, `B.walkTo()` avec contournement, détecteurs dans `g.frame`, `B.scanIle()`).
  Il s'appuie sur `window.__game`, `window.__map`, `window.__hAt`, `window.__dbg` exposés par `main.ts`.
  Les intérieurs sont autour de `INT_ORIGIN = (3000, 0, 3000)`.
- `navigateur/profils.js` : les activités (`B.activites`) et les profils (`B.profils`).
  Ajouter un bot : une fonction dans `PR` + une ligne dans `profils-liste.mjs`.
- `rapport.mjs` : regroupe les parties et écrit `RAPPORT.md` + `resume.json`.
  `node rapport.mjs rapports/<date>` refait un rapport depuis les fichiers `parties/*.json`.
- Quand le bot ne trouve pas comment faire une action à la main, il appelle la fonction du jeu et le
  note dans « raccourcis » : le rapport le dit.
- Si le code du jeu change (noms de fonctions), les bots restent prudents (`?.`) mais certains profils
  peuvent ne plus rien faire : regarder les « Mesures brutes » du rapport pour le voir.

## Comparer avant / après une modification

```bash
node comparer.mjs rapports/<série d'avant> rapports/<série d'après>
```

Écrit `COMPARAISON.md` dans le dossier de la nouvelle série : problèmes nouveaux, problèmes disparus, problèmes
devenus plus fréquents, mesures qui ont beaucoup changé. C'est le test à faire après chaque correction.
Attention : si les bots eux-mêmes ont changé entre les deux séries, certaines différences viennent des bots.

## Tournée photo et critique visuelle

```bash
node photos.mjs --sortie rapports/<série>/visuel
```

Prend toujours les mêmes ~40 captures : création du personnage, choix de l'île, arrivée, place de jour/crépuscule/nuit,
façade et intérieur de chaque bâtiment, personnage de près, sac, téléphone, roue des outils, menu, notifications de ramassage,
dialogue, pêche, coup de hache. Claude regarde ensuite chaque photo et écrit `CRITIQUE_VISUELLE.md` dans le même dossier,
classée 🔴 / 🟠 / 🟡 / 💚, avec l'œil d'un·e joueur·se exigeant·e. À refaire à chaque série pour suivre les progrès.
