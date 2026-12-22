# Examen « comme un vrai joueur »

Jeu : `Petite Ile a Deux - TEST.html` (+ partie neuve `Petite Ile a Deux - jeu.html`), affiché en 960×540, clavier et souris réels.
Date : 2026-12-22 18:10 UTC. 12 constats.

Raccourcis honnêtes : pour gagner du temps, le bot se place directement à côté de chaque habitant, dans chaque pièce et sous chaque arbre (téléportation), et pose la caméra à la main pour les photos de près. Tout le reste (parler, choisir, avancer, Échap, T, I, marcher, tourner la caméra) passe par le vrai clavier et la vraie souris.

- 🟠 **7 objet(s) qui flottent après être tombés par terre**
  - objets : Bambou (0.19 m) ; Fleur rose (0.09 m) ; Semences · Myrtille (0.1 m) ; Graines de tournesol (0.09 m) ; Tulipe orange (0.16 m) ; Cosmos jaune (0.31 m) ; Anémone rose (0.13 m)
- 🟠 **Caméra qui saute de 2.4 m d'un coup en tournant à côté de mairie** — [photo](photos/camera-saut-3.jpg)
  - lieu : à côté de mairie · sautMax : 2.4 · distMin : 6 · distMax : 8.3 · colle : 0 · ecartRotation : 0.32 · tourne : 3.04
- 🟠 **Caméra qui saute de 1.39 m d'un coup en tournant à côté de boutique** — [photo](photos/camera-saut-5.jpg)
  - lieu : à côté de boutique · sautMax : 1.39 · distMin : 6.3 · distMax : 6.9 · colle : 0 · ecartRotation : 0.21 · tourne : 3.04
- 🟠 **Caméra qui saute de 2.06 m d'un coup en tournant à côté de camping** — [photo](photos/camera-saut-6.jpg)
  - lieu : à côté de camping · sautMax : 2.06 · distMin : 6.7 · distMax : 8.1 · colle : 0 · ecartRotation : 0.29 · tourne : 3.04
- 🟠 **Caméra qui saute de 3.93 m d'un coup en tournant à côté de house** — [photo](photos/camera-saut-7.jpg)
  - lieu : à côté de house · sautMax : 3.93 · distMin : 6.9 · distMax : 8.4 · colle : 0 · ecartRotation : 0.83 · tourne : 3.04
- 🟠 **La caméra ne suit plus la souris à côté de house (écart 0.83 rad)**
  - lieu : à côté de house · sautMax : 3.93 · distMin : 6.9 · distMax : 8.4 · colle : 0 · ecartRotation : 0.83 · tourne : 3.04
- 🟠 **Caméra qui saute de 2.65 m d'un coup en tournant à côté de house** — [photo](photos/camera-saut-9.jpg)
  - lieu : à côté de house · sautMax : 2.65 · distMin : 6.1 · distMax : 6.9 · colle : 0 · ecartRotation : 0.51 · tourne : 3.04
- 🟠 **Jeu figé 1 fois pendant « outils » (jusqu'à 5109 ms, 4 fois plus qu'une image normale ou plus)**
  - durées : 5109
- 🟡 **1 objet(s) à moitié enfoncés dans le sol après être tombés**
  - objets : Branche (dépasse de 0.15 m sur 0.65 m)
- 🟡 **can : l'outil passe sous les pieds / dans le sol (-0.22 m)**
- 🟡 **pole : l'outil passe sous les pieds / dans le sol (-0.04 m)**
- 🟡 **Jeu figé 1 fois pendant « camera » (jusqu'à 1826 ms, 4 fois plus qu'une image normale ou plus)**
  - durées : 1826

## Mesures

```
{
 "taille du personnage (m)": 1.41,
 "fruits : arbre / sol": [
  {
   "fruit": "poire",
   "dansArbre": 0.57,
   "auSol": 0.63,
   "nbSol": 3,
   "rapportPerso": 0.45,
   "ph": "photos/taille-poire.jpg"
  },
  {
   "fruit": "peche",
   "dansArbre": 0.56,
   "auSol": 0.64,
   "nbSol": 2,
   "rapportPerso": 0.45,
   "ph": "photos/taille-peche.jpg"
  },
  {
   "fruit": "pomme",
   "dansArbre": 0.53,
   "auSol": 0.78,
   "nbSol": 2,
   "rapportPerso": 0.55,
   "ph": "photos/taille-pomme.jpg"
  },
  {
   "fruit": "cerise",
   "dansArbre": 0.56,
   "auSol": 0.69,
   "nbSol": 3,
   "rapportPerso": 0.49,
   "ph": "photos/taille-cerise.jpg"
  },
  {
   "fruit": "orange",
   "dansArbre": 0.52,
   "auSol": 0.55,
   "nbSol": 2,
   "rapportPerso": 0.39,
   "ph": "photos/taille-orange.jpg"
  },
  {
   "fruit": "coco",
   "dansArbre": 0.65,
   "auSol": 0.9,
   "nbSol": 3,
   "rapportPerso": 0.64,
   "ph": "photos/taille-coco.jpg"
  },
  {
   "fruit": "citron",
   "dansArbre": 0.51,
   "auSol": 0.68,
   "nbSol": 3,
   "rapportPerso": 0.48,
   "ph": "photos/taille-citron.jpg"
  }
 ],
 "objets lâchés par terre": 187,
 "objets mesurés": 345,
 "outils en main": [
  {
   "outil": "shovel",
   "taille": 1.1,
   "rapport": 0.8,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": 0.14,
   "photoFace": "photos/outil-shovel-face.jpg",
   "photoCote": "photos/outil-shovel-cote.jpg",
   "photoGeste": "photos/outil-shovel-geste.jpg"
  },
  {
   "outil": "rod",
   "taille": 1.3,
   "rapport": 0.91,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": -0.01,
   "photoFace": "photos/outil-rod-face.jpg",
   "photoCote": "photos/outil-rod-cote.jpg",
   "photoGeste": "photos/outil-rod-geste.jpg"
  },
  {
   "outil": "net",
   "taille": 1.24,
   "rapport": 0.92,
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
   "taille": 0.76,
   "rapport": 0.54,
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
   "taille": 0.46,
   "rapport": 0.33,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": -0.22,
   "photoFace": "photos/outil-can-face.jpg",
   "photoCote": "photos/outil-can-cote.jpg",
   "photoGeste": "photos/outil-can-geste.jpg"
  },
  {
   "outil": "ladder",
   "taille": 0.79,
   "rapport": 0.58,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": 0.12,
   "photoFace": "photos/outil-ladder-face.jpg",
   "photoCote": "photos/outil-ladder-cote.jpg",
   "photoGeste": "photos/outil-ladder-geste.jpg"
  },
  {
   "outil": "pole",
   "taille": 1.25,
   "rapport": 0.92,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": -0.04,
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
   "bas": 0.12,
   "photoFace": "photos/outil-slingshot-face.jpg",
   "photoCote": "photos/outil-slingshot-cote.jpg",
   "photoGeste": "photos/outil-slingshot-geste.jpg"
  }
 ],
 "caméra (tour complet)": [
  {
   "lieu": "terrain dégagé (référence)",
   "sautMax": 1.21,
   "distMin": 6.3,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0.17,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de aeroport",
   "sautMax": 0.91,
   "distMin": 5.7,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0.11,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de mairie",
   "sautMax": 2.4,
   "distMin": 6,
   "distMax": 8.3,
   "colle": 0,
   "ecartRotation": 0.32,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de musee",
   "sautMax": 0.98,
   "distMin": 5.7,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0.11,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de boutique",
   "sautMax": 1.39,
   "distMin": 6.3,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0.21,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de camping",
   "sautMax": 2.06,
   "distMin": 6.7,
   "distMax": 8.1,
   "colle": 0,
   "ecartRotation": 0.29,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 3.93,
   "distMin": 6.9,
   "distMax": 8.4,
   "colle": 0,
   "ecartRotation": 0.83,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 0.91,
   "distMin": 6.8,
   "distMax": 8,
   "colle": 0,
   "ecartRotation": 0.11,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 2.65,
   "distMin": 6.1,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0.51,
   "tourne": 3.04
  }
 ]
}
```

Toutes les tailles d'objets : `tailles-objets.json`. Photos : dossier `photos/`.
