# Examen « comme un vrai joueur »

Jeu : `Petite Ile a Deux - TEST.html` (+ partie neuve `Petite Ile a Deux - jeu.html`), affiché en 960×540, clavier et souris réels.
Date : 2026-12-23 04:07 UTC. 11 constats.

Raccourcis honnêtes : pour gagner du temps, le bot se place directement à côté de chaque habitant, dans chaque pièce et sous chaque arbre (téléportation), et pose la caméra à la main pour les photos de près. Tout le reste (parler, choisir, avancer, Échap, T, I, marcher, tourner la caméra) passe par le vrai clavier et la vraie souris.

- 🟠 **Caméra qui saute de 1.89 m d'un coup en tournant à côté de mairie** — [photo](photos/camera-saut-3.jpg)
  - lieu : à côté de mairie · sautMax : 1.89 · distMin : 2.4 · distMax : 6.9 · colle : 29 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 3.07 m d'un coup en tournant à côté de musee** — [photo](photos/camera-saut-4.jpg)
  - lieu : à côté de musee · sautMax : 3.07 · distMin : 2.4 · distMax : 6.9 · colle : 17 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 3.07 m d'un coup en tournant à côté de boutique** — [photo](photos/camera-saut-5.jpg)
  - lieu : à côté de boutique · sautMax : 3.07 · distMin : 3.5 · distMax : 6.9 · colle : 8 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 3.24 m d'un coup en tournant à côté de camping** — [photo](photos/camera-saut-6.jpg)
  - lieu : à côté de camping · sautMax : 3.24 · distMin : 3.5 · distMax : 6.9 · colle : 8 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 1.95 m d'un coup en tournant à côté de house** — [photo](photos/camera-saut-7.jpg)
  - lieu : à côté de house · sautMax : 1.95 · distMin : 5.6 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 1.89 m d'un coup en tournant à côté de house** — [photo](photos/camera-saut-8.jpg)
  - lieu : à côté de house · sautMax : 1.89 · distMin : 5.6 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 1.99 m d'un coup en tournant à côté de house** — [photo](photos/camera-saut-9.jpg)
  - lieu : à côté de house · sautMax : 1.99 · distMin : 5.6 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Jeu figé 1 fois pendant « démarrage » (jusqu'à 3186 ms, 4 fois plus qu'une image normale ou plus)**
  - durées : 3186
- 🟠 **Jeu figé 3 fois pendant « camera » (jusqu'à 2822 ms, 4 fois plus qu'une image normale ou plus)**
  - durées : 1759 ; 2801 ; 2822
- 🟡 **Caméra collée au personnage à côté de aeroport pendant 100 % du tour (distance mini 1.7 m au lieu de 6.9 m)** — [photo](photos/camera-colle-2.jpg)
  - lieu : à côté de aeroport · sautMax : 0.68 · distMin : 1.7 · distMax : 2.8 · colle : 100 · ecartRotation : 0 · tourne : 3.04
- 🟡 **Caméra collée au personnage à côté de mairie pendant 29 % du tour (distance mini 2.4 m au lieu de 6.9 m)** — [photo](photos/camera-colle-3.jpg)
  - lieu : à côté de mairie · sautMax : 1.89 · distMin : 2.4 · distMax : 6.9 · colle : 29 · ecartRotation : 0 · tourne : 3.04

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
   "sautMax": 0.68,
   "distMin": 1.7,
   "distMax": 2.8,
   "colle": 100,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de mairie",
   "sautMax": 1.89,
   "distMin": 2.4,
   "distMax": 6.9,
   "colle": 29,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de musee",
   "sautMax": 3.07,
   "distMin": 2.4,
   "distMax": 6.9,
   "colle": 17,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de boutique",
   "sautMax": 3.07,
   "distMin": 3.5,
   "distMax": 6.9,
   "colle": 8,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de camping",
   "sautMax": 3.24,
   "distMin": 3.5,
   "distMax": 6.9,
   "colle": 8,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 1.95,
   "distMin": 5.6,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 1.89,
   "distMin": 5.6,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 1.99,
   "distMin": 5.6,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  }
 ]
}
```

Toutes les tailles d'objets : `tailles-objets.json`. Photos : dossier `photos/`.
