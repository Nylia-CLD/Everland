# Examen « comme un vrai joueur »

Jeu : `Petite Ile a Deux - TEST.html` (+ partie neuve `Petite Ile a Deux - jeu.html`), affiché en 960×540, clavier et souris réels.
Date : 2026-12-22 18:22 UTC. 4 constats.

Raccourcis honnêtes : pour gagner du temps, le bot se place directement à côté de chaque habitant, dans chaque pièce et sous chaque arbre (téléportation), et pose la caméra à la main pour les photos de près. Tout le reste (parler, choisir, avancer, Échap, T, I, marcher, tourner la caméra) passe par le vrai clavier et la vraie souris.

- 🟠 **3 objet(s) qui flottent après être tombés par terre**
  - objets : Bouteille de lait (0.11 m) ; Tulipe rouge (0.15 m) ; Tulipe rose (0.14 m)
- 🟠 **Jeu figé 5 fois pendant « tailles » (jusqu'à 3188 ms, 4 fois plus qu'une image normale ou plus)**
  - durées : 3188 ; 2887 ; 2597 ; 2806 ; 2241
- 🟡 **can : outil minuscule par rapport au personnage (24 % de sa taille)**
- 🟡 **can : l'outil passe sous les pieds / dans le sol (-0.06 m)**

## Mesures

```
{
 "taille du personnage (m)": 1.4,
 "fruits : arbre / sol": [
  {
   "fruit": "poire",
   "dansArbre": 0.31,
   "auSol": 0.34,
   "nbSol": 3,
   "rapportPerso": 0.24,
   "ph": "photos/taille-poire.jpg"
  },
  {
   "fruit": "peche",
   "dansArbre": 0.29,
   "auSol": 0.3,
   "nbSol": 2,
   "rapportPerso": 0.21,
   "ph": "photos/taille-peche.jpg"
  },
  {
   "fruit": "pomme",
   "dansArbre": 0.28,
   "auSol": 0.32,
   "nbSol": 2,
   "rapportPerso": 0.23,
   "ph": "photos/taille-pomme.jpg"
  },
  {
   "fruit": "cerise",
   "dansArbre": 0.31,
   "auSol": 0.37,
   "nbSol": 3,
   "rapportPerso": 0.26,
   "ph": "photos/taille-cerise.jpg"
  },
  {
   "fruit": "orange",
   "dansArbre": 0.31,
   "auSol": 0.35,
   "nbSol": 2,
   "rapportPerso": 0.25,
   "ph": "photos/taille-orange.jpg"
  },
  {
   "fruit": "coco",
   "dansArbre": 0.3,
   "auSol": 0.4,
   "nbSol": 3,
   "rapportPerso": 0.29,
   "ph": "photos/taille-coco.jpg"
  },
  {
   "fruit": "citron",
   "dansArbre": 0.31,
   "auSol": 0.38,
   "nbSol": 2,
   "rapportPerso": 0.27,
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
   "bas": 0.14,
   "photoFace": "photos/outil-shovel-face.jpg",
   "photoCote": "photos/outil-shovel-cote.jpg",
   "photoGeste": "photos/outil-shovel-geste.jpg"
  },
  {
   "outil": "rod",
   "taille": 1.11,
   "rapport": 0.82,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": 0.08,
   "photoFace": "photos/outil-rod-face.jpg",
   "photoCote": "photos/outil-rod-cote.jpg",
   "photoGeste": "photos/outil-rod-geste.jpg"
  },
  {
   "outil": "net",
   "taille": 1.27,
   "rapport": 0.94,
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
   "bas": 0.09,
   "photoFace": "photos/outil-axe-face.jpg",
   "photoCote": "photos/outil-axe-cote.jpg",
   "photoGeste": "photos/outil-axe-geste.jpg"
  },
  {
   "outil": "can",
   "taille": 0.33,
   "rapport": 0.24,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": -0.06,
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
   "taille": 1.31,
   "rapport": 0.97,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": 0.06,
   "photoFace": "photos/outil-pole-face.jpg",
   "photoCote": "photos/outil-pole-cote.jpg",
   "photoGeste": "photos/outil-pole-geste.jpg"
  },
  {
   "outil": "slingshot",
   "taille": 0.39,
   "rapport": 0.29,
   "main": 0,
   "dansTete": 0,
   "devantVisage": 0,
   "bas": 0.11,
   "photoFace": "photos/outil-slingshot-face.jpg",
   "photoCote": "photos/outil-slingshot-cote.jpg",
   "photoGeste": "photos/outil-slingshot-geste.jpg"
  }
 ]
}
```

Toutes les tailles d'objets : `tailles-objets.json`. Photos : dossier `photos/`.
