#!/bin/sh
# compresse les GLB de Blender (meshopt + quantification) et les copie dans le jeu
cd /tmp/gt && for p in small:isle_small trees:isle_trees chars:chars anim:anim fossils:fossils accs:accs bees:bees flowers:flowers buildings:buildings statues:statues garden:garden bridge:bridge bushes:bushes skel:skel; do s=${p%%:*}; d=${p##*:}; npx gltf-transform meshopt /home/claude/blender/out/$s.glb /home/claude/game/public/$d.glb --quantize-position 16 --quantize-normal 12 --quantize-texcoord 14 >/dev/null 2>&1 && ls -la /home/claude/game/public/$d.glb | awk '{print $5, $9}'; done
