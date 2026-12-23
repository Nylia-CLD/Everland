# Examen « comme un vrai joueur »

Jeu : `Petite Ile a Deux - TEST.html` (+ partie neuve `Petite Ile a Deux - jeu.html`), affiché en 960×540, clavier et souris réels.
Date : 2026-12-23 10:13 UTC. 3 constats.

Raccourcis honnêtes : pour gagner du temps, le bot se place directement à côté de chaque habitant, dans chaque pièce et sous chaque arbre (téléportation), et pose la caméra à la main pour les photos de près. Tout le reste (parler, choisir, avancer, Échap, T, I, marcher, tourner la caméra) passe par le vrai clavier et la vraie souris.

- 🟠 **Caméra qui saute de 2.41 m d'un coup en tournant à côté de aeroport (médiane de 4 tours, 1.3 saut(s) anormal(aux) par tour)** — [photo](photos/camera-saut-2.jpg)
  - lieu : à côté de aeroport · tours : 4 · sautMax : 2.41 · sautsParTour : 1.3 · distMin : 4.8 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 3.76 m d'un coup en tournant à côté de mairie (médiane de 4 tours, 2.5 saut(s) anormal(aux) par tour)** — [photo](photos/camera-saut-3.jpg)
  - lieu : à côté de mairie · tours : 4 · sautMax : 3.76 · sautsParTour : 2.5 · distMin : 4.6 · distMax : 6.9 · colle : 4 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Jeu figé 6 fois pendant « camera » (jusqu'à 3578 ms, 4 fois plus qu'une image normale ou plus)**
  - durées : 3053 ; 3138 ; 2583 ; 2076 ; 3263 ; 3578

## Mesures

```
{
 "caméra (tour complet)": [
  {
   "lieu": "terrain dégagé (référence)",
   "tours": 4,
   "sautMax": 0.92,
   "sautsParTour": 0,
   "distMin": 6.9,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de aeroport",
   "tours": 4,
   "sautMax": 2.41,
   "sautsParTour": 1.3,
   "distMin": 4.8,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de mairie",
   "tours": 4,
   "sautMax": 3.76,
   "sautsParTour": 2.5,
   "distMin": 4.6,
   "distMax": 6.9,
   "colle": 4,
   "ecartRotation": 0,
   "tourne": 3.04
  }
 ]
}
```

Toutes les tailles d'objets : `tailles-objets.json`. Photos : dossier `photos/`.
