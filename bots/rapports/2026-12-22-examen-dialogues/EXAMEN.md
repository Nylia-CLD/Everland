# Examen « comme un vrai joueur »

Jeu : `Petite Ile a Deux - TEST.html` (+ partie neuve `Petite Ile a Deux - jeu.html`), affiché en 960×540, clavier et souris réels.
Date : 2026-12-22 10:13 UTC. 7 constats.

Raccourcis honnêtes : pour gagner du temps, le bot se place directement à côté de chaque habitant, dans chaque pièce et sous chaque arbre (téléportation), et pose la caméra à la main pour les photos de près. Tout le reste (parler, choisir, avancer, Échap, T, I, marcher, tourner la caméra) passe par le vrai clavier et la vraie souris.

- 🟠 **Jeu figé 539 fois pendant « dialogues » (jusqu'à 7215 ms)**
  - durées : 928 ; 1168 ; 933 ; 1019 ; 1228 ; 1019 ; 1073 ; 998 ; 973 ; 1309 ; 1378 ; 1109
- 🟠 **Jeu figé 910 ms (partie neuve)**
  - ms : 910 · t : 38
- 🟠 **Jeu figé 975 ms (partie neuve)**
  - ms : 975 · t : 39
- 🟠 **Jeu figé 1010 ms (partie neuve)**
  - ms : 1010 · t : 40
- 🟠 **Jeu figé 948 ms (partie neuve)**
  - ms : 948 · t : 42
- 🟠 **Jeu figé 922 ms (partie neuve)**
  - ms : 922 · t : 51
- 🟡 **Jeu figé 3 fois pendant «  » (jusqu'à 1251 ms)**
  - durées : 1251 ; 1021 ; 938

## Mesures

```
{
 "habitants (île TEST)": 7,
 "habitants muets (Action ne lance pas de dialogue)": [
  "Mochi",
  "Praline",
  "Noisette"
 ],
 "dialogues joués (île TEST)": 49,
 "habitants (partie neuve)": 1,
 "dialogues joués (partie neuve)": 1
}
```

Toutes les tailles d'objets : `tailles-objets.json`. Photos : dossier `photos/`.
