import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, bmesh, math, re
from mathutils import Vector
from blib import *
OUT = '/home/claude/blender/out/'

# ---------- espèces (relues dans les données du jeu) ----------
src = open('/home/claude/game/src/core/data.ts').read()
a = src.index('export const SPECIES'); b = src.index('];', a)
SP = []
for line in src[a:b].split('\n'):
    m = re.search(r"\{ id: '(\w+)'", line)
    if not m: continue
    d = {'id': m.group(1)}
    for k in ('fur', 'belly', 'limbs', 'earIn', 'muzzle', 'bodyFur'):
        mm = re.search(k + r": 0x([0-9a-fA-F]{6})", line)
        if mm: d[k] = mm.group(1)
    for k in ('ear', 'extra'):
        mm = re.search(k + r": '(\w+)'", line)
        if mm: d[k] = mm.group(1)
    SP.append(d)
hexc = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

# repère du jeu (x droite, y haut, z avant) → Blender (x, -z, y)
def B(x, y, z): return (x, -z, y)
def ell(c, r, sub=3): return sphere(B(*c), 1, (r[0], r[2], r[1]), sub)
def cone3(a, b, ra, rb, n=16): return cyl(B(*a), B(*b), ra, rb, n)

def flatten(o, cz, k):
    """aplatit selon l'axe avant-arrière du jeu (z) autour de cz"""
    sel([o]); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for v in o.data.vertices: v.co.y = -cz + (v.co.y + cz) * k

def head(sp):
    e, x, sid = sp.get('ear', 'none'), sp.get('extra', ''), sp['id']
    parts = [ell((0, 0, 0), (0.37, 0.33, 0.34), 4)]
    ears = []   # (forme, centre zone intérieure, rayons zone)
    for s in (-1, 1):
        if e == 'round' and sid == 'otter': o = ell((s * 0.31, 0.14, -0.04), (0.065, 0.06, 0.06)); flatten(o, -0.04, 0.6); parts.append(o)
        elif e == 'round': o = ell((s * 0.25, 0.24, -0.03), (0.105, 0.1, 0.1)); flatten(o, -0.03, 0.55); parts.append(o); ears.append(((s * 0.25, 0.245, 0.02), (0.065, 0.062, 0.05)))
        elif e == 'cat': o = cone3((s * 0.18, 0.2, -0.02), (s * 0.27, 0.45, -0.04), 0.105, 0.02); flatten(o, -0.03, 0.5); parts.append(o); ears.append(((s * 0.215, 0.31, 0.0), (0.045, 0.09, 0.04)))
        elif e == 'bunny': o = ell((s * 0.12, 0.47, -0.03), (0.075, 0.22, 0.075)); flatten(o, -0.03, 0.6); parts.append(o); ears.append(((s * 0.12, 0.48, 0.0), (0.042, 0.16, 0.04)))
        elif e == 'floppy' and x == 'fawn': o = cone3((s * 0.22, 0.2, -0.02), (s * 0.44, 0.3, -0.04), 0.06, 0.05); flatten(o, -0.03, 0.45); parts.append(o); ears.append(((s * 0.36, 0.27, -0.01), (0.07, 0.035, 0.03)))
        elif e == 'floppy': o = cone3((s * 0.3, 0.17, -0.02), (s * 0.4, -0.08, 0.0), 0.065, 0.085); flatten(o, -0.01, 0.55); parts.append(o)
        elif e == 'koala': o = ell((s * 0.32, 0.16, -0.03), (0.15, 0.14, 0.14)); flatten(o, -0.03, 0.5); parts.append(o); ears.append(((s * 0.32, 0.16, 0.02), (0.1, 0.09, 0.04)))
        elif e == 'mouse': o = ell((s * 0.28, 0.27, -0.04), (0.16, 0.16, 0.16)); flatten(o, -0.04, 0.35); parts.append(o); ears.append(((s * 0.28, 0.27, 0.0), (0.11, 0.11, 0.04)))
        elif e == 'pig': o = cone3((s * 0.18, 0.22, 0.0), (s * 0.3, 0.38, 0.1), 0.085, 0.02); flatten(o, 0.03, 0.45); parts.append(o); ears.append(((s * 0.24, 0.3, 0.07), (0.05, 0.06, 0.04)))
    # vrai museau qui ressort
    muz = None
    if x == 'pig': muz = ((0, -0.085, 0.37), (0.1, 0.078, 0.08))
    elif x == 'dolphin': muz = ((0, -0.11, 0.33), (0.12, 0.07, 0.12))
    elif sid in ('otter',): muz = ((0, -0.1, 0.32), (0.16, 0.095, 0.09))
    elif sp.get('muzzle') or x in ('koala', 'panda') or sid in ('fox', 'puppy', 'polarbear', 'redpanda', 'hamster', 'deer', 'reindeer', 'fawn', 'squirrel', 'beaver', 'kitten', 'bunny', 'mouse', 'sheep', 'hedgehog', 'badger'):
        long = sid in ('fox', 'puppy', 'deer', 'reindeer', 'fawn', 'badger', 'hedgehog')
        muz = ((0, -0.1, 0.34 if long else 0.315), (0.13 if not long else 0.115, 0.088, 0.12 if long else 0.1))
    if muz: parts.append(ell(*muz))
    if x == 'frog':
        for s in (-1, 1): parts.append(ell((s * 0.17, 0.24, 0.05), (0.11, 0.1, 0.1)))
    if x == 'wool':
        for k in range(11): an = k / 10 * math.pi; parts.append(ell((math.cos(an) * 0.3, 0.16 + math.sin(an) * 0.17, -0.04 + math.sin(an) * 0.06), (0.1, 0.09, 0.1), 2))
        for k in range(5): parts.append(ell(((k - 2) * 0.1, 0.3, -0.18 + abs(k - 2) * 0.02), (0.1, 0.09, 0.1), 2))
    if x == 'gills':
        for s in (-1, 1):
            for k in range(3): parts.append(cone3((s * 0.3, (k - 1) * 0.11, -0.03), (s * 0.47, (k - 1) * 0.19 + 0.02, -0.05), 0.03, 0.045, 10))
    if x == 'spines_off':   # (les piquants sont maintenant ajoutés par le jeu, pièce par pièce) répartis sur le dessus et l'arrière du crâne (pas sur le visage), orientés vers l'extérieur et un peu vers l'arrière
        ga = math.pi * (3 - math.sqrt(5))
        for k in range(160):
            ny = 1 - 2 * (k + 0.5) / 160; rr = math.sqrt(1 - ny * ny); nx, nz = math.cos(k * ga) * rr, math.sin(k * ga) * rr
            if nz > 0.25 - 0.35 * max(0, ny) or ny < -0.25: continue
            p = (0.37 * nx * 0.92, 0.33 * ny * 0.92, 0.34 * nz * 0.92); d = (nx, ny + 0.15, nz - 0.45); L = math.sqrt(sum(v * v for v in d)); d = tuple(v / L for v in d)
            ln = 0.085 + 0.02 * ((k * 7) % 3); parts.append(cone3(p, tuple(p[i] + d[i] * (ln + 0.06) for i in range(3)), 0.055, 0.014, 8))
    if x == 'dolphin': o = cone3((0, 0.26, -0.05), (0, 0.44, -0.16), 0.08, 0.015); flatten(o, -0.08, 0.45); parts.append(o)
    if x in ('fawn', 'antlers'):
        for s in (-1, 1): parts.append(ell((s * 0.1, 0.31, 0.02), (0.035, 0.03, 0.035), 2))
    o = fuse(parts, voxel=0.011, smooth=5, name='H_' + sid, target=2600)
    # ---------- couleurs par zones (bords nets, cuits dans l'image) ----------
    S = Shader('hd'); fur = hexc('eedcc8' if x == 'wool' else sp['fur']); col = S.rgb(fur); black = (0.15, 0.14, 0.16)
    earin = hexc(sp.get('earIn', sp['belly']))
    for (c, r) in ears:
        if x in ('panda', 'badger'): continue
        col = S.mix(col, S.rgb(earin), S.ellipse(B(*c), (r[0], r[2], r[1]), 0.25))
    if x in ('panda', 'badger'):   # oreilles noires entières
        for s in (-1, 1): col = S.mix(col, S.rgb(black), S.ellipse(B(s * 0.25, 0.24, -0.03), (0.13, 0.12, 0.13), 0.15))
    if muz:
        mc = hexc(sp.get('muzzle', 'ffa8b0' if x == 'pig' else sp['belly'] if sid == 'otter' else sp['fur']))
        if x != 'dolphin': col = S.mix(col, S.rgb(mc), S.ellipse(B(*muz[0]), (muz[1][0] * 1.12, muz[1][2] * 1.15, muz[1][1] * 1.15), 0.2))
        if x == 'pig':
            for s in (-1, 1): col = S.mix(col, S.rgb((0.72, 0.31, 0.38)), S.ellipse(B(s * 0.034, -0.085, 0.45), (0.018, 0.05, 0.026), 0.3))
    if x == 'panda':
        for s in (-1, 1): col = S.mix(col, S.rgb(black), S.ellipse(B(s * 0.14, -0.04, 0.3), (0.075, 0.12, 0.1), 0.25))
    if x == 'penguin':
        col = S.mix(S.rgb(fur), S.rgb((0.98, 0.98, 0.97)), S.math('MULTIPLY', S.ellipse(B(0, -0.05, 0.3), (0.27, 0.2, 0.24), 0.15), S.math('SUBTRACT', 1.0, S.ellipse(B(0, 0.14, 0.33), (0.06, 0.1, 0.1), 0.3))))
    if x == 'badger':
        col = S.mix(S.rgb(black), S.rgb((0.96, 0.94, 0.92)), S.math('MAXIMUM', S.ellipse(B(0, 0.1, 0.2), (0.065, 0.4, 0.4), 0.2), S.math('MAXIMUM', S.ellipse(B(-0.2, -0.08, 0.25), (0.09, 0.2, 0.12), 0.2), S.ellipse(B(0.2, -0.08, 0.25), (0.09, 0.2, 0.12), 0.2))))
    if sid == 'redpanda':
        for s in (-1, 1): col = S.mix(col, S.rgb((0.98, 0.96, 0.93)), S.ellipse(B(s * 0.14, 0.07, 0.3), (0.055, 0.1, 0.035), 0.3)); col = S.mix(col, S.rgb((0.98, 0.96, 0.93)), S.ellipse(B(s * 0.22, -0.09, 0.27), (0.08, 0.12, 0.09), 0.3))
    if sid == 'fox':
        for s in (-1, 1): col = S.mix(col, S.rgb((1, 0.96, 0.9)), S.ellipse(B(s * 0.17, -0.12, 0.26), (0.12, 0.15, 0.09), 0.25)); col = S.mix(col, S.rgb(black), S.ellipse(B(s * 0.27, 0.45, -0.04), (0.05, 0.05, 0.05), 0.3))
    if x == 'frog': col = S.mix(col, S.rgb(hexc(sp['belly'])), S.ellipse(B(0, -0.2, 0.25), (0.25, 0.2, 0.12), 0.2))
    if x == 'wool': col = S.mix(col, S.rgb((1, 0.98, 0.95)), S.ramp(S.comp(S.P, 2), 0.14, 0.17))   # laine blanche au-dessus du visage
    if x == 'gills':
        for s in (-1, 1): col = S.mix(col, S.rgb((0.94, 0.38, 0.56)), S.ramp(S.math('MULTIPLY', S.comp(S.P, 0), float(s)), 0.33, 0.36))
    if x == 'spines': col = S.mix(col, S.rgb((0.48, 0.35, 0.27)), S.ramp(S.math('ADD', S.comp(S.P, 1), S.math('MULTIPLY', S.comp(S.P, 2), 0.55)), -0.02, 0.06))
    if x in ('fawn', 'antlers'): col = S.mix(col, S.rgb((0.93, 0.82, 0.66)), S.math('MAXIMUM', S.ellipse(B(-0.1, 0.31, 0.02), (0.045, 0.045, 0.04), 0.3), S.ellipse(B(0.1, 0.31, 0.02), (0.045, 0.045, 0.04), 0.3)))
    if x == 'dolphin': col = S.mix(col, S.rgb(hexc(sp['belly'])), S.math('MULTIPLY', S.ellipse(B(0, -0.18, 0.25), (0.25, 0.2, 0.12), 0.25), 1.0))
    uv(o, 0.005); bake(o, S.out(col), 512, ao=0.45, ao_dist=0.06)
    return o

def torso(sp):
    x = sp.get('extra', ''); parts = [ell((0, 0.255, 0), (0.215, 0.23, 0.19), 4), ell((0, 0.44, 0), (0.1, 0.06, 0.09))]
    if x == 'shell': parts.append(ell((0, 0.29, -0.1), (0.26, 0.27, 0.17)))
    o = fuse(parts, voxel=0.01, smooth=4, name='B_' + sp['id'], target=1400)
    S = Shader('bd'); fur = hexc(sp.get('bodyFur', sp['fur'])); col = S.rgb(fur)
    if x == 'penguin': col = S.mix(col, S.rgb((0.98, 0.98, 0.97)), S.ellipse(B(0, 0.24, 0.12), (0.19, 0.12, 0.22), 0.15))
    else: col = S.mix(col, S.rgb(hexc(sp['belly'])), S.ellipse(B(0, 0.24, 0.14), (0.15, 0.1, 0.165), 0.2))
    if x == 'panda': col = S.mix(col, S.rgb((0.15, 0.14, 0.16)), S.ramp(S.comp(S.P, 2), 0.35, 0.37))
    if x == 'shell':
        vor = S.N.new('ShaderNodeTexVoronoi'); vor.feature = 'DISTANCE_TO_EDGE'; vor.inputs['Scale'].default_value = 9; S.L.new(S.P, vor.inputs['Vector'])
        sh = S.mix(S.rgb((0.62, 0.42, 0.26)), S.rgb((0.78, 0.58, 0.38)), S.ramp(vor.outputs['Distance'], 0.02, 0.06)); col = S.mix(col, sh, S.ramp(S.comp(S.P, 1), 0.02, 0.06))
    uv(o, 0.005); bake(o, S.out(col), 256, ao=0.4, ao_dist=0.05); return o

def limbs(sp):
    c = hexc(sp.get('limbs', sp.get('bodyFur', sp['fur'])))
    a = fuse([cone3((0, 0, 0), (0.05, -0.19, 0.01), 0.06, 0.058)], voxel=0.008, smooth=3, name='A_' + sp['id'], target=360)
    l = fuse([ell((0, -0.065, 0.012), (0.085, 0.085, 0.095))], voxel=0.008, smooth=3, name='L_' + sp['id'], target=360)
    for o in (a, l):
        S = Shader('lb'); uv(o); bake(o, S.out(S.mix(S.rgb(c), S.rgb(tuple(v * 0.9 for v in c)), S.noise(60, 1))), 64, ao=0.3, ao_dist=0.04)
    return a, l

if __name__ == '__main__':
    reset(); only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else None; objs = []; k = 0
    for sp in SP:
        if only and sp['id'] not in only: continue
        parts = [head(sp), torso(sp), *limbs(sp)]
        for p in parts: p.location.x += 100 + k * 3   # écartés pendant l'ombrage
        objs += parts; k += 1
    for o in objs: o.location.x = 0
    sel(objs); bpy.ops.export_scene.gltf(filepath=OUT + ('chars_test.glb' if only else 'chars.glb'), export_format='GLB', use_selection=True, export_image_format='WEBP', export_image_quality=80, export_apply=True)
    print('ok', len(objs))
