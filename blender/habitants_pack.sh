#!/bin/sh
# Refait tous les habitants (4 à la fois) puis les range, compressés, dans game/public/habitants.glb
# Besoin : pip install bpy scikit-image scipy ; npx @gltf-transform/cli
cd "$(dirname "$0")" || exit 1
OUT=${OUT:-/tmp/habitants}; GT=${GT:-npx @gltf-transform/cli}; mkdir -p "$OUT"
IDS=${*:-$(grep -A1 '^@spec' habitants.py | sed -n 's/^def \([a-z]*\).*/\1/p')}
echo $IDS | tr ' ' '\n' | xargs -P 4 -I{} sh -c "OMP_NUM_THREADS=1 python3 habitants.py '$OUT' {} 2>&1 | grep -E '^ok|Error|error|line '"
$GT merge "$OUT"/[a-z]*.glb "$OUT/_tout.glb" --merge-scenes true >/dev/null
$GT meshopt "$OUT/_tout.glb" ../game/public/habitants.glb --quantize-position 14 --quantize-normal 10 --quantize-texcoord 12 >/dev/null
ls -la ../game/public/habitants.glb
