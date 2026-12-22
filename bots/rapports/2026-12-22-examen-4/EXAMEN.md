# Examen « comme un vrai joueur »

Jeu : `Petite Ile a Deux - TEST.html` (+ partie neuve `Petite Ile a Deux - jeu.html`), affiché en 960×540, clavier et souris réels.
Date : 2026-12-22 13:36 UTC. 7 constats.

Raccourcis honnêtes : pour gagner du temps, le bot se place directement à côté de chaque habitant, dans chaque pièce et sous chaque arbre (téléportation), et pose la caméra à la main pour les photos de près. Tout le reste (parler, choisir, avancer, Échap, T, I, marcher, tourner la caméra) passe par le vrai clavier et la vraie souris.

- 🟠 **pomme : pas la même taille dans l'arbre (0.53 m) et au sol (0.89 m)** — [photo](photos/taille-pomme.jpg)
- 🟠 **coco : pas la même taille dans l'arbre (0.65 m) et au sol (1.09 m)** — [photo](photos/taille-coco.jpg)
- 🟠 **8 objet(s) qui flottent après être tombés par terre**
  - objets : Fleur jaune (0.11 m) ; Ammonite (0.15 m) ; Cosmos orange (0.09 m) ; Pensée jaune (0.1 m) ; Anémone rose (0.17 m) ; Anémone bleue (0.1 m) ; Jacinthe rouge (0.09 m) ; Chrysanthème rouge (0.12 m)
- 🟠 **Jeu figé 3 fois pendant « tailles » (jusqu'à 5065 ms, 4 fois plus qu'une image normale ou plus)**
  - durées : 5065 ; 2737 ; 2565
- 🟡 **7 objet(s) à moitié enfoncés dans le sol après être tombés**
  - objets : Tulipe noire (dépasse de 0.19 m sur 0.56 m) ; Pouf (dépasse de 0.14 m sur 0.45 m) ; Tulipe blanche (dépasse de 0.16 m sur 0.68 m) ; Tulipe orange (dépasse de 0.19 m sur 0.62 m) ; Cosmos jaune (dépasse de 0.21 m sur 0.66 m) ; Pensée violette (dépasse de -0.11 m sur 0.65 m) ; Chrysanthème verte (dépasse de 0.11 m sur 0.68 m)
- 🟡 **can : l'outil passe sous les pieds / dans le sol (-0.21 m)**
- 🟡 **pole : l'outil passe sous les pieds / dans le sol (-0.03 m)**

## Mesures

```
{
 "taille du personnage (m)": 1.39,
 "fruits : arbre / sol": [
  {
   "fruit": "poire",
   "dansArbre": 0.57,
   "auSol": 0.68,
   "nbSol": 3,
   "rapportPerso": 0.49,
   "ph": "photos/taille-poire.jpg"
  },
  {
   "fruit": "peche",
   "dansArbre": 0.56,
   "auSol": 0.66,
   "nbSol": 2,
   "rapportPerso": 0.47,
   "ph": "photos/taille-peche.jpg"
  },
  {
   "fruit": "pomme",
   "dansArbre": 0.53,
   "auSol": 0.89,
   "nbSol": 2,
   "rapportPerso": 0.64,
   "ph": "photos/taille-pomme.jpg"
  },
  {
   "fruit": "cerise",
   "dansArbre": 0.56,
   "auSol": 0.63,
   "nbSol": 2,
   "rapportPerso": 0.45,
   "ph": "photos/taille-cerise.jpg"
  },
  {
   "fruit": "orange",
   "dansArbre": 0.52,
   "auSol": 0.62,
   "nbSol": 2,
   "rapportPerso": 0.45,
   "ph": "photos/taille-orange.jpg"
  },
  {
   "fruit": "coco",
   "dansArbre": 0.65,
   "auSol": 1.09,
   "nbSol": 3,
   "rapportPerso": 0.78,
   "ph": "photos/taille-coco.jpg"
  },
  {
   "fruit": "citron",
   "dansArbre": 0.51,
   "auSol": 0.63,
   "nbSol": 2,
   "rapportPerso": 0.45,
   "ph": "photos/taille-citron.jpg"
  }
 ],
 "objets lâchés par terre": 187,
 "objets mesurés": 345,
 "outils en main": [
  {
   "outil": "shovel",
   "taille": 1.09,
   "rapport": 0.8,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": 0.13,
   "photoFace": "photos/outil-shovel-face.jpg",
   "photoCote": "photos/outil-shovel-cote.jpg",
   "photoGeste": "photos/outil-shovel-geste.jpg"
  },
  {
   "outil": "rod",
   "taille": 1.21,
   "rapport": 0.85,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": 0,
   "photoFace": "photos/outil-rod-face.jpg",
   "photoCote": "photos/outil-rod-cote.jpg",
   "photoGeste": "photos/outil-rod-geste.jpg"
  },
  {
   "outil": "net",
   "taille": 1.08,
   "rapport": 0.79,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": 0.15,
   "photoFace": "photos/outil-net-face.jpg",
   "photoCote": "photos/outil-net-cote.jpg",
   "photoGeste": "photos/outil-net-geste.jpg"
  },
  {
   "outil": "axe_pierre",
   "taille": 0.8,
   "rapport": 0.6,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": 0.16,
   "photoFace": "photos/outil-axe_pierre-face.jpg",
   "photoCote": "photos/outil-axe_pierre-cote.jpg",
   "photoGeste": "photos/outil-axe_pierre-geste.jpg"
  },
  {
   "outil": "axe",
   "taille": 0.85,
   "rapport": 0.61,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": 0.08,
   "photoFace": "photos/outil-axe-face.jpg",
   "photoCote": "photos/outil-axe-cote.jpg",
   "photoGeste": "photos/outil-axe-geste.jpg"
  },
  {
   "outil": "can",
   "taille": 0.47,
   "rapport": 0.33,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": -0.21,
   "photoFace": "photos/outil-can-face.jpg",
   "photoCote": "photos/outil-can-cote.jpg",
   "photoGeste": "photos/outil-can-geste.jpg"
  },
  {
   "outil": "ladder",
   "taille": 0.75,
   "rapport": 0.54,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": 0.13,
   "photoFace": "photos/outil-ladder-face.jpg",
   "photoCote": "photos/outil-ladder-cote.jpg",
   "photoGeste": "photos/outil-ladder-geste.jpg"
  },
  {
   "outil": "pole",
   "taille": 1.23,
   "rapport": 0.9,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": -0.03,
   "photoFace": "photos/outil-pole-face.jpg",
   "photoCote": "photos/outil-pole-cote.jpg",
   "photoGeste": "photos/outil-pole-geste.jpg"
  },
  {
   "outil": "slingshot",
   "taille": 0.38,
   "rapport": 0.28,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": 0.13,
   "photoFace": "photos/outil-slingshot-face.jpg",
   "photoCote": "photos/outil-slingshot-cote.jpg",
   "photoGeste": "photos/outil-slingshot-geste.jpg"
  }
 ]
}
```

Toutes les tailles d'objets : `tailles-objets.json`. Photos : dossier `photos/`.
