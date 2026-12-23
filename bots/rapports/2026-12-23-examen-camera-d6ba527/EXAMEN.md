# Examen « comme un vrai joueur »

Jeu : `Petite Ile a Deux - TEST.html` (+ partie neuve `Petite Ile a Deux - jeu.html`), affiché en 960×540, clavier et souris réels.
Date : 2026-12-23 09:04 UTC. 8 constats.

Raccourcis honnêtes : pour gagner du temps, le bot se place directement à côté de chaque habitant, dans chaque pièce et sous chaque arbre (téléportation), et pose la caméra à la main pour les photos de près. Tout le reste (parler, choisir, avancer, Échap, T, I, marcher, tourner la caméra) passe par le vrai clavier et la vraie souris.

- 🟠 **Caméra qui saute de 1.18 m d'un coup en tournant à côté de aeroport** — [photo](photos/camera-saut-2.jpg)
  - lieu : à côté de aeroport · sautMax : 1.18 · distMin : 6 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 4.46 m d'un coup en tournant à côté de mairie** — [photo](photos/camera-saut-3.jpg)
  - lieu : à côté de mairie · sautMax : 4.46 · distMin : 2.8 · distMax : 6.9 · colle : 4 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 2.53 m d'un coup en tournant à côté de musee** — [photo](photos/camera-saut-4.jpg)
  - lieu : à côté de musee · sautMax : 2.53 · distMin : 4.6 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 2.05 m d'un coup en tournant à côté de boutique** — [photo](photos/camera-saut-5.jpg)
  - lieu : à côté de boutique · sautMax : 2.05 · distMin : 5.2 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 1.28 m d'un coup en tournant à côté de house** — [photo](photos/camera-saut-7.jpg)
  - lieu : à côté de house · sautMax : 1.28 · distMin : 6.2 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 1.28 m d'un coup en tournant à côté de house** — [photo](photos/camera-saut-8.jpg)
  - lieu : à côté de house · sautMax : 1.28 · distMin : 6.1 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 1.28 m d'un coup en tournant à côté de house** — [photo](photos/camera-saut-9.jpg)
  - lieu : à côté de house · sautMax : 1.28 · distMin : 6.1 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Jeu figé 4 fois pendant « camera » (jusqu'à 3372 ms, 4 fois plus qu'une image normale ou plus)**
  - durées : 1987 ; 3372 ; 2495 ; 3181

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
   "sautMax": 1.18,
   "distMin": 6,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de mairie",
   "sautMax": 4.46,
   "distMin": 2.8,
   "distMax": 6.9,
   "colle": 4,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de musee",
   "sautMax": 2.53,
   "distMin": 4.6,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de boutique",
   "sautMax": 2.05,
   "distMin": 5.2,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de camping",
   "sautMax": 0.99,
   "distMin": 6.5,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 1.28,
   "distMin": 6.2,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 1.28,
   "distMin": 6.1,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 1.28,
   "distMin": 6.1,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  }
 ]
}
```

Toutes les tailles d'objets : `tailles-objets.json`. Photos : dossier `photos/`.
