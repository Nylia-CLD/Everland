"""Statues de musée (marbre blanc ou bronze vert) : formes humaines lissées à partir d'articulations,
posées sur socles moulurés. Sortie : out/statues.glb (STA_*)."""
import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, bmesh, math, random
from mathutils import Vector
from blib import *
from bees import mat, box, paint
from bees2 import lathe

OUT = '/home/claude/blender/out/'
V = lambda *a: Vector(a)

def limb(a, b, ra, rb):
    ra *= 1.4; rb *= 1.4
    o = cyl(a, b, ra, rb, 16); s1 = sphere(a, ra, sub=2); s2 = sphere(b, rb, sub=2); return [o, s1, s2]

def figure(J, female=False, extra=()):
    """J : articulations (z en haut, face vers -y). Retourne les formes à fondre."""
    P = []
    # tronc : bassin + taille + poitrine + épaules
    P.append(sphere(J['pelvis'], 1, (0.19 if not female else 0.21, 0.14, 0.15), 3))
    P.append(sphere((J['pelvis'] + J['chest']) / 2, 1, (0.16, 0.12, 0.18), 3))
    P.append(sphere(J['chest'], 1, (0.22 if not female else 0.18, 0.14, 0.18), 3))
    if female:
        for sx in (-1, 1): P.append(sphere(J['chest'] + V(sx * 0.065, -0.085, -0.03), 0.065, sub=2))
    P += limb(J['chest'] + V(0, 0, 0.12), J['head'] + V(0, 0.01, -0.1), 0.055, 0.05)          # cou
    P.append(sphere(J['head'], 1, (0.09, 0.105, 0.115), 3))                                   # tête
    P.append(sphere(J['head'] + V(0, -0.085, -0.01), 0.022, (1, 1, 1.3), 2))                  # nez
    P.append(sphere(J['head'] + V(0, 0.02, 0.05), 1, (0.095, 0.1, 0.075), 2))                # cheveux
    for s in ('L', 'R'):
        sh = J['sh' + s]; P += limb(sh, J['el' + s], 0.05, 0.04); P += limb(J['el' + s], J['ha' + s], 0.04, 0.03)
        P.append(sphere(J['ha' + s], 1, (0.035, 0.03, 0.05), 2)); P.append(sphere(sh, 0.065, sub=2))
        hip = J['hip' + s]; P += limb(hip, J['kn' + s], 0.085 if not female else 0.09, 0.055); P += limb(J['kn' + s], J['an' + s], 0.055, 0.035)
        P.append(sphere(J['an' + s] + V(0, -0.05, -0.03), 1, (0.04, 0.09, 0.03), 2))
    for e in extra: P.append(e)
    return P

def base_joints(h=1.75):
    s = h / 1.75
    J = {'pelvis': V(0, 0, 0.95), 'chest': V(0, 0, 1.3), 'head': V(0, 0, 1.62), 'shL': V(-0.19, 0, 1.42), 'shR': V(0.19, 0, 1.42),
         'elL': V(-0.24, 0, 1.15), 'elR': V(0.24, 0, 1.15), 'haL': V(-0.26, 0, 0.9), 'haR': V(0.26, 0, 0.9),
         'hipL': V(-0.1, 0, 0.9), 'hipR': V(0.1, 0, 0.9), 'knL': V(-0.11, 0, 0.5), 'knR': V(0.11, 0, 0.5), 'anL': V(-0.11, 0, 0.08), 'anR': V(0.11, 0, 0.08)}
    return {k: v * s for k, v in J.items()}

def plinth(w=0.75, h=0.85, m=None):
    m = m or mat('plinth', (0.86, 0.82, 0.74), 0.6)
    P = [box((0, 0, h / 2), (w, w, h), m, 0.01), box((0, 0, 0.05), (w + 0.1, w + 0.1, 0.1), m, 0.02), box((0, 0, h - 0.04), (w + 0.08, w + 0.08, 0.08), m, 0.02)]
    P.append(box((0, -w / 2 - 0.005, h * 0.55), (w * 0.45, 0.01, 0.1), mat('plate', (0.85, 0.7, 0.35), 0.3, 0.6), 0.003))
    return P

def finish(name, forms, material, ph=0.85, pw=0.75, voxel=0.018, lift=0.0, plinth_mat=None):
    for f in forms: f.location.z += ph + lift
    o = fuse(forms, voxel=voxel, smooth=10, name=name + '_s', target=9000); paint(o, material)
    root = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(root); o.parent = root
    for p in plinth(pw, ph, plinth_mat): p.parent = root
    return root

MARBLE = None
def marble(): return mat('marble', (0.95, 0.94, 0.9), 0.35)
def bronze(): return mat('bronze', (0.3, 0.55, 0.45), 0.45, 0.5)

def david():
    J = base_joints(1.85)
    J['pelvis'] += V(0.03, 0, 0); J['hipR'] += V(0.03, 0, 0.02); J['hipL'] += V(0.03, 0, -0.02)
    J['knL'] = V(-0.16, -0.04, 0.55); J['anL'] = V(-0.2, 0.02, 0.09)                         # jambe libre
    J['elR'] = V(0.25, 0.02, 1.2); J['haR'] = V(0.24, 0.0, 0.95)
    J['elL'] = V(-0.3, -0.06, 1.35); J['haL'] = V(-0.22, -0.08, 1.52)                       # main à l'épaule
    J['head'] += V(-0.03, 0, 0)
    tree = cyl((0.18, 0.05, 0.0), (0.2, 0.06, 0.62), 0.08, 0.07, 12)                       # tronc d'appui
    return finish('STA_david', figure(J, extra=[tree]), marble())

def venus():
    J = base_joints(1.75); J['hipL'] += V(0, 0, 0.02)
    J['knR'] = V(0.06, -0.06, 0.5); J['anR'] = V(0.04, 0.04, 0.08)
    for s in ('L', 'R'): J['el' + s] = J['sh' + s] + V(0, 0, -0.08); J['ha' + s] = J['sh' + s] + V(0, 0, -0.1)   # bras brisés
    forms = figure(J, female=True)
    drape = sphere((0, 0, 0.6), 1, (0.24, 0.2, 0.48), 3)   # drapé autour des hanches et des jambes
    forms.append(drape); forms.append(sphere((0.02, -0.02, 0.92), 1, (0.22, 0.17, 0.1), 3))
    return finish('STA_venus', forms, marble())

def discobole():
    J = base_joints(1.7); J['pelvis'] = V(0, 0.02, 0.78); J['chest'] = V(0.1, -0.12, 1.05); J['head'] = V(0.18, -0.2, 1.3)
    J['shL'] = V(-0.06, -0.2, 1.15); J['shR'] = V(0.26, 0.0, 1.12)
    J['elR'] = V(0.42, 0.18, 1.1); J['haR'] = V(0.55, 0.25, 1.25); J['elL'] = V(0.02, -0.3, 0.92); J['haL'] = V(0.12, -0.32, 0.78)
    J['hipL'] = V(-0.1, 0.0, 0.75); J['hipR'] = V(0.1, 0.04, 0.75); J['knL'] = V(-0.18, -0.25, 0.42); J['anL'] = V(-0.2, -0.15, 0.06)
    J['knR'] = V(0.18, 0.12, 0.38); J['anR'] = V(0.3, 0.35, 0.06)
    disc = sphere((0.58, 0.27, 1.27), 1, (0.11, 0.03, 0.11), 2)
    return finish('STA_discobole', figure(J, extra=[disc]), marble())

def penseur():
    J = base_joints(1.6); J['pelvis'] = V(0, 0.1, 0.62); J['chest'] = V(0, -0.08, 0.92); J['head'] = V(-0.02, -0.28, 1.08)
    J['shL'] = V(-0.18, -0.1, 1.02); J['shR'] = V(0.18, -0.08, 1.02)
    J['elR'] = V(0.1, -0.34, 0.66); J['haR'] = V(0.02, -0.33, 0.98)                         # menton sur la main
    J['elL'] = V(-0.24, -0.3, 0.7); J['haL'] = V(-0.2, -0.4, 0.6)
    J['hipL'] = V(-0.1, 0.05, 0.6); J['hipR'] = V(0.1, 0.05, 0.6); J['knL'] = V(-0.14, -0.38, 0.62); J['knR'] = V(0.12, -0.38, 0.62)
    J['anL'] = V(-0.16, -0.42, 0.08); J['anR'] = V(0.14, -0.4, 0.08)
    rock = sphere((0, 0.12, 0.28), 1, (0.26, 0.24, 0.3), 2)
    return finish('STA_penseur', figure(J, extra=[rock]), bronze(), ph=0.45, pw=0.9)

def buste():
    forms = [sphere((0, 0, 0.42), 1, (0.09, 0.105, 0.115), 3), sphere((0, -0.085, 0.41), 0.022, (1, 1, 1.3), 2), sphere((0, 0.02, 0.47), 1, (0.1, 0.11, 0.08), 3)]
    forms += [cyl((0, 0, 0.18), (0, 0, 0.34), 0.065, 0.06, 16), sphere((0, 0, 0.13), 1, (0.27, 0.15, 0.13), 3), cyl((0, 0, -0.02), (0, 0, 0.06), 0.09, 0.12, 20)]
    for k in range(10):   # boucles de cheveux
        a = k / 10 * math.pi * 2; forms.append(sphere((math.cos(a) * 0.085, math.sin(a) * 0.09 + 0.02, 0.46 + 0.03 * math.sin(a * 2)), 0.03, sub=2))
    return finish('STA_buste', forms, marble(), ph=1.15, pw=0.42)

def louve():
    f = [sphere((0, 0, 0.42), 1, (0.15, 0.42, 0.16), 3), sphere((0, -0.46, 0.58), 1, (0.11, 0.14, 0.12), 3), sphere((0, -0.6, 0.55), 1, (0.055, 0.1, 0.055), 2)]
    for sx in (-1, 1): f.append(cyl((sx * 0.06, -0.5, 0.66), (sx * 0.06, -0.48, 0.76), 0.03, 0.005, 8))
    for (x, y) in [(-0.08, -0.3), (0.08, -0.3), (-0.08, 0.3), (0.08, 0.3)]: f += limb(V(x, y, 0.38), V(x, y, 0.04), 0.04, 0.028)
    f += limb(V(0, 0.4, 0.48), V(0, 0.6, 0.22), 0.025, 0.016)
    for sx in (-1, 1): f.append(sphere((sx * 0.05, 0.05, 0.22), 1, (0.08, 0.1, 0.07), 2))   # les deux petits
    return finish('STA_louve', f, mat('bronzeD', (0.32, 0.27, 0.2), 0.45, 0.6), ph=0.6, pw=0.6)

def victoire():
    J = base_joints(1.8); J['knL'] = V(-0.1, -0.15, 0.52); J['anL'] = V(-0.1, -0.1, 0.08)
    for s in ('L', 'R'): J['el' + s] = J['sh' + s] + V(0, 0, -0.06); J['ha' + s] = J['sh' + s] + V(0, 0, -0.08)
    forms = figure(J, female=True)
    forms.append(sphere((0, 0, 0.6), 1, (0.22, 0.2, 0.5), 3))
    for sx in (-1, 1):
        for k in range(6): forms.append(sphere((sx * (0.1 + k * 0.03), 0.16 + k * 0.08, 1.42 + k * 0.04 - (k * k) * 0.006), 1, (0.03, 0.12, 0.24 - k * 0.025), 2))   # ailes déployées vers l'arrière
    forms = [f for f in forms if (f.location - J['head']).length > 0.16]
    return finish('STA_victoire', forms, marble())

if __name__ == '__main__':
    reset()
    for f in (david, venus, discobole, penseur, buste, louve, victoire): f()
    for o in [o for o in bpy.data.objects if o.parent is None and not o.name.startswith('STA_')]: bpy.data.objects.remove(o)
    sel([o for o in bpy.data.objects]); bpy.ops.export_scene.gltf(filepath=OUT + 'statues.glb', export_format='GLB', use_selection=True, export_apply=True)
    print('ok', [o.name for o in bpy.data.objects if o.parent is None])
