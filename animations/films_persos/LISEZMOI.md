# Filmer les animations des personnages en GIF fluides
Horloge du jeu pas à pas (25 images/s exactes, même si la machine est lente), caméra de démonstration, capture de chaque image puis GIF (ffmpeg).
- Construire le HTML : `cd game && OUT=/tmp/out node scripts_single.mjs` (base.mjs lit `/tmp/out/Petite Ile a Deux - TEST.html`).
- `ln -s $(npm root -g) node_modules` dans ce dossier (Playwright préinstallé), puis `node s_swim.mjs` (nage + plongée), `s_talk.mjs`, `s_sit.mjs`, `s_porte.mjs`, `s_gestes.mjs`.
- Les GIF sortent dans /tmp/h/ (modifier les chemins si besoin).
