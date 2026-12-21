# Enregistrer les GIF des animations d'outils

Le temps du jeu est piloté image par image (`virt.js`), donc les GIF sont fluides (30 images/s) même sans carte graphique.

```
cat rhelp.js r4.js > /tmp/scenario.js
HTML="/chemin/vers/Petite Ile a Deux - TEST.html" OUTDIR=/tmp/gifs node rec.cjs /tmp/scenario.js
```
Il faut `playwright` (Chromium) et `ffmpeg`. `r4.js` contient un scénario par outil (pelle, hache, rocher, filet, arrosoir, lance-pierre, canne, perche, échelle) ; les positions sont celles de l'île TEST.
