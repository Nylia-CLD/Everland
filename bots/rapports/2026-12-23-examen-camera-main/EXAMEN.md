# Examen « comme un vrai joueur »

Jeu : `Petite Ile a Deux - TEST.html` (+ partie neuve `Petite Ile a Deux - jeu.html`), affiché en 960×540, clavier et souris réels.
Date : 2026-12-23 04:08 UTC. 5 constats.

Raccourcis honnêtes : pour gagner du temps, le bot se place directement à côté de chaque habitant, dans chaque pièce et sous chaque arbre (téléportation), et pose la caméra à la main pour les photos de près. Tout le reste (parler, choisir, avancer, Échap, T, I, marcher, tourner la caméra) passe par le vrai clavier et la vraie souris.

- 🟠 **Caméra qui saute de 1.22 m d'un coup en tournant à côté de aeroport** — [photo](photos/camera-saut-2.jpg)
  - lieu : à côté de aeroport · sautMax : 1.22 · distMin : 6.2 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 1.38 m d'un coup en tournant à côté de mairie** — [photo](photos/camera-saut-3.jpg)
  - lieu : à côté de mairie · sautMax : 1.38 · distMin : 5.7 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 1.08 m d'un coup en tournant à côté de musee** — [photo](photos/camera-saut-4.jpg)
  - lieu : à côté de musee · sautMax : 1.08 · distMin : 6.5 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 1.05 m d'un coup en tournant à côté de camping** — [photo](photos/camera-saut-6.jpg)
  - lieu : à côté de camping · sautMax : 1.05 · distMin : 6.5 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Jeu figé 5 fois pendant « camera » (jusqu'à 2650 ms, 4 fois plus qu'une image normale ou plus)**
  - durées : 1976 ; 1995 ; 2425 ; 2197 ; 2650

## Mesures

```
{
 "caméra (tour complet)": [
  {
   "lieu": "terrain dégagé (référence)",
   "sautMax": 0.92,
   "distMin": 6.9,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de aeroport",
   "sautMax": 1.22,
   "distMin": 6.2,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de mairie",
   "sautMax": 1.38,
   "distMin": 5.7,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de musee",
   "sautMax": 1.08,
   "distMin": 6.5,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de boutique",
   "sautMax": 0.99,
   "distMin": 6.6,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de camping",
   "sautMax": 1.05,
   "distMin": 6.5,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 0.94,
   "distMin": 6.8,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 0.94,
   "distMin": 6.8,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 0.94,
   "distMin": 6.8,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  }
 ]
}
```

Toutes les tailles d'objets : `tailles-objets.json`. Photos : dossier `photos/`.
