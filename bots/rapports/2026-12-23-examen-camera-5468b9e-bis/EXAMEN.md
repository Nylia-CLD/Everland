# Examen « comme un vrai joueur »

Jeu : `Petite Ile a Deux - TEST.html` (+ partie neuve `Petite Ile a Deux - jeu.html`), affiché en 960×540, clavier et souris réels.
Date : 2026-12-23 09:01 UTC. 6 constats.

Raccourcis honnêtes : pour gagner du temps, le bot se place directement à côté de chaque habitant, dans chaque pièce et sous chaque arbre (téléportation), et pose la caméra à la main pour les photos de près. Tout le reste (parler, choisir, avancer, Échap, T, I, marcher, tourner la caméra) passe par le vrai clavier et la vraie souris.

- 🟠 **Caméra qui saute de 2.56 m d'un coup en tournant à côté de aeroport** — [photo](photos/camera-saut-2.jpg)
  - lieu : à côté de aeroport · sautMax : 2.56 · distMin : 3.8 · distMax : 6.9 · colle : 4 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 2.34 m d'un coup en tournant à côté de mairie** — [photo](photos/camera-saut-3.jpg)
  - lieu : à côté de mairie · sautMax : 2.34 · distMin : 4.6 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 1.05 m d'un coup en tournant à côté de boutique** — [photo](photos/camera-saut-5.jpg)
  - lieu : à côté de boutique · sautMax : 1.05 · distMin : 6.5 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 1.83 m d'un coup en tournant à côté de camping** — [photo](photos/camera-saut-6.jpg)
  - lieu : à côté de camping · sautMax : 1.83 · distMin : 5.7 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Caméra qui saute de 1.69 m d'un coup en tournant à côté de house** — [photo](photos/camera-saut-9.jpg)
  - lieu : à côté de house · sautMax : 1.69 · distMin : 5.8 · distMax : 6.9 · colle : 0 · ecartRotation : 0 · tourne : 3.04
- 🟠 **Jeu figé 2 fois pendant « camera » (jusqu'à 3141 ms, 4 fois plus qu'une image normale ou plus)**
  - durées : 2087 ; 3141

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
   "sautMax": 2.56,
   "distMin": 3.8,
   "distMax": 6.9,
   "colle": 4,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de mairie",
   "sautMax": 2.34,
   "distMin": 4.6,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de musee",
   "sautMax": 0.92,
   "distMin": 6.9,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de boutique",
   "sautMax": 1.05,
   "distMin": 6.5,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de camping",
   "sautMax": 1.83,
   "distMin": 5.7,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 0.92,
   "distMin": 6.9,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 0.95,
   "distMin": 6.7,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  },
  {
   "lieu": "à côté de house",
   "sautMax": 1.69,
   "distMin": 5.8,
   "distMax": 6.9,
   "colle": 0,
   "ecartRotation": 0,
   "tourne": 3.04
  }
 ]
}
```

Toutes les tailles d'objets : `tailles-objets.json`. Photos : dossier `photos/`.
