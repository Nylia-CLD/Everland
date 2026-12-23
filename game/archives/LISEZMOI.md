# Archives (code non branché)

Fichiers sortis de `src/` le 22/12 (feuille de route 10.8, ménage du code) : ils n'étaient importés nulle part, donc ils ne faisaient pas partie du jeu.
Ils sont gardés ici au cas où on voudrait les reprendre.

- `genac.ts` : prototype de génération d'île « en terrasses » (jamais intégré).
- `mapdraw.ts` : carte illustrée de l'île (drawIslandMap), remplacée par la carte du téléphone (ui.ts drawMap).

Pour les remettre : les replacer dans `src/world/` et `src/ui/` (les imports relatifs y sont prévus).

- 23/12 (10.8, 2e passe) : `sprites.gen.ts` (planches d'objets découpées, 0,8 Mo d'images) et `spriteobj.ts` : plus aucun objet du jeu n'avait un id `sp_…`, donc jamais affichés. Sortis du jeu.
