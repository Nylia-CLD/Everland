"""Statues de musée v2 : vraies sculptures (anatomie : cage thoracique, pectoraux, abdominaux, fessiers, deltoïdes,
biceps, mollets, mains à doigts, pieds, visage avec arcades, nez, lèvres, menton, oreilles, cheveux bouclés),
fondues en une seule surface lisse (remaillage voxel) sur des socles moulurés.
Sortie : out/statues.glb (STA_*). Face vers -y, z en haut."""
import sys; sys.path.insert(0, '/home/claude/blender')
import bpy, math, random
from mathutils import Vector
from blib import *
from bees import mat, box, paint

OUT = '/home/claude/blender/out/'
V = lambda *a: Vector(a)
R = random.Random(5)

def E(c, r, rot=(0, 0, 0), sub=3):
    o = sphere(tuple(c), 1, tuple(r), sub); o.rotation_euler = rot; return o
def limb(a, b, ra, rb, bulge=0.0, bulge_at=0.35, back=False):
    """membre : fût conique + articulations + gonflement musculaire (biceps, cuisse, mollet)"""
    a, b = Vector(a), Vector(b); P = [cyl(tuple(a), tuple(b), ra, rb, 18), sphere(tuple(a), ra * 0.92, sub=2), sphere(tuple(b), rb * 0.92, sub=2)]
    if bulge:
        d = b - a; L = d.length; c = a + d * bulge_at
        side = Vector((0, 0.35 if back else -0.35, 0)) * ra
        o = sphere(tuple(c + side), 1, (ra + bulge, ra + bulge * 0.8, L * 0.32), 2); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); P.append(o)
    return P

def hand(wrist, direction, r=0.034, fist=False):
    d = Vector(direction).normalized(); up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((0, 1, 0)); side = d.cross(up).normalized()
    palm = Vector(wrist) + d * r * 1.4; P = [E(palm, (r * 1.15, r * 0.5, r * 1.5), d.to_track_quat('Z', 'Y').to_euler(), 2)]
    if fist: P.append(E(palm + d * r * 1.3, (r * 1.1, r * 0.8, r * 0.8), sub=2)); return P
    for k in range(4):
        base = palm + d * r * 1.3 + side * (k - 1.5) * r * 0.55; tip = base + d * r * (1.6 - abs(k - 1.5) * 0.25)
        P.append(cyl(tuple(base), tuple(tip), r * 0.22, r * 0.17, 8)); P.append(sphere(tuple(tip), r * 0.17, sub=1))
    th = palm + side * r * 1.1; P.append(cyl(tuple(th), tuple(th + d * r * 1.0 + side * r * 0.4), r * 0.24, r * 0.18, 8))
    return P

def foot(ankle, fwd=(0, -1, 0), s=1.0):
    a = Vector(ankle); f = Vector(fwd).normalized()
    return [E(a + f * 0.055 * s + V(0, 0, -0.035), (0.045 * s, 0.11 * s, 0.035 * s), (0, 0, math.atan2(f.x, -f.y)), 2), sphere(tuple(a + V(0, 0.03, -0.03) * s), 0.035 * s, sub=2)]

def head(c, face=(0, -1, 0), female=False, curls=True, beard=False):
    c = Vector(c); f = Vector(face).normalized(); s = f.cross(V(0, 0, 1)).normalized()
    P = [E(c + V(0, 0, 0.01), (0.088, 0.1, 0.112)),                                              # crâne
         E(c + f * 0.045 + V(0, 0, -0.055), (0.07, 0.06, 0.06)),                                # mâchoire
         E(c + f * 0.07 + V(0, 0, -0.09), (0.03, 0.025, 0.025), sub=2),                          # menton
         E(c + f * 0.08 + V(0, 0, 0.034), (0.07, 0.014, 0.011), sub=2),                          # arcades
         cyl(tuple(c + f * 0.09 + V(0, 0, 0.025)), tuple(c + f * 0.115 + V(0, 0, -0.025)), 0.012, 0.02, 8),   # nez
         E(c + f * 0.1 + V(0, 0, -0.045), (0.028, 0.012, 0.01), sub=2), E(c + f * 0.098 + V(0, 0, -0.058), (0.024, 0.012, 0.009), sub=2)]  # lèvres
    for sx in (-1, 1):
        P.append(E(c + s * sx * 0.045 + f * 0.07, (0.022, 0.02, 0.018), sub=2))                   # pommettes
        P.append(E(c + s * sx * 0.09 + V(0, 0, -0.005), (0.012, 0.025, 0.035), sub=2))            # oreilles
        P.append(E(c + s * sx * 0.034 + f * 0.079 + V(0, 0, 0.012), (0.019, 0.01, 0.011), sub=2))     # globe de l'œil (yeux en amande)
        P.append(E(c + s * sx * 0.034 + f * 0.083 + V(0, 0, 0.022), (0.022, 0.008, 0.005), sub=2))    # paupière supérieure
        P.append(E(c + s * sx * 0.036 + f * 0.08 + V(0, 0, 0.002), (0.018, 0.007, 0.004), sub=1))     # paupière inférieure
        P.append(E(c + s * sx * 0.017 + f * 0.097 + V(0, 0, -0.03), (0.008, 0.008, 0.007), sub=1))    # aile du nez
    if curls:
        n = 26 if not female else 18
        for k in range(n):
            a = k / n * 2 * math.pi * 3.1; h = k / n
            p = c + V(0, 0, 0.06 + 0.05 * math.sin(h * math.pi)) - f * (0.03 + 0.06 * h) + s * math.cos(a) * 0.07
            P.append(sphere(tuple(p), 0.026 if not female else 0.03, sub=1))
        if female: P.append(E(c - f * 0.1 + V(0, 0, -0.01), (0.05, 0.05, 0.045), sub=2))           # chignon
    if beard:
        for k in range(10): P.append(sphere(tuple(c + f * 0.06 + s * (k - 4.5) * 0.013 + V(0, 0, -0.085 - (k % 2) * 0.015)), 0.02, sub=1))
    return P

def body(J, female=False, curls=True, beard=False, fists=(False, False)):
    """J : articulations. Torse sculpté + membres + tête + mains + pieds"""
    pel, ch = J['pelvis'], J['chest']; up = (ch - pel).normalized(); f = V(0, -1, 0); hd = J['head']
    s0 = 0.9 if female else 1.0
    P = [E(pel, (0.17 if not female else 0.2, 0.12, 0.13)),
         E(pel.lerp(ch, 0.45) + f * 0.025, (0.14 * s0, 0.105, 0.14)),                                # abdomen
         E(ch, (0.18 * s0, 0.125, 0.16)),                                                             # cage thoracique
         E(ch + up * 0.11, (0.2 * s0, 0.1, 0.06))]                                                    # épaules / trapèzes
    for sx in (-1, 1):
        if female: P.append(sphere(tuple(ch + V(sx * 0.07, -0.1, -0.035)), 0.06, sub=2))
        else: P.append(E(ch + V(sx * 0.07, -0.09, 0.02), (0.075, 0.035, 0.06), sub=2))                 # pectoraux
        P.append(E(pel + V(sx * 0.075, 0.075, -0.04), (0.08, 0.07, 0.085), sub=2))                     # fessiers
        if not female:
            for r in range(3): P.append(E(pel.lerp(ch, 0.25 + r * 0.17) + V(sx * 0.035, -0.11, 0), (0.03, 0.018, 0.03), sub=1))   # abdominaux
    P += limb(ch + up * 0.13, hd + V(0, 0.01, -0.09), 0.05, 0.045)                                   # cou
    P += head(hd, female=female, curls=curls, beard=beard)
    for k, sd in enumerate(('L', 'R')):
        sh, el, ha = J['sh' + sd], J['el' + sd], J['ha' + sd]
        P.append(E(sh + V(0, 0, -0.01), (0.058, 0.055, 0.06), sub=2))                                   # deltoïde
        P += limb(sh, el, 0.046 * s0, 0.036, bulge=0.012, bulge_at=0.45); P += limb(el, ha, 0.036 * s0, 0.026, bulge=0.008, bulge_at=0.25, back=True)
        P += hand(ha, ha - el, fist=fists[k])
        hip, kn, an = J['hip' + sd], J['kn' + sd], J['an' + sd]
        P += limb(hip, kn, 0.082 if not female else 0.09, 0.05, bulge=0.018, bulge_at=0.35)
        P.append(E(kn + f * 0.03, (0.035, 0.03, 0.035), sub=2))                                        # rotule
        P += limb(kn, an, 0.05, 0.03, bulge=0.016, bulge_at=0.3, back=True)
        P += foot(an, J.get('ft' + sd, (0, -1, 0)))
    return P

def base_joints(h=1.75):
    s = h / 1.75
    J = {'pelvis': V(0, 0, 0.95), 'chest': V(0, 0, 1.28), 'head': V(0, 0, 1.63), 'shL': V(-0.19, 0, 1.43), 'shR': V(0.19, 0, 1.43),
         'elL': V(-0.24, 0, 1.15), 'elR': V(0.24, 0, 1.15), 'haL': V(-0.26, 0, 0.9), 'haR': V(0.26, 0, 0.9),
         'hipL': V(-0.095, 0, 0.9), 'hipR': V(0.095, 0, 0.9), 'knL': V(-0.1, -0.01, 0.5), 'knR': V(0.1, -0.01, 0.5), 'anL': V(-0.1, 0.01, 0.09), 'anR': V(0.1, 0.01, 0.09)}
    return {k: v * s for k, v in J.items()}

def drape(z0, z1, r0, r1, n=14, wind=0.0, cx=0.0, cy=0.0):
    """draperie : plis verticaux (cylindres qui ondulent) autour d'un axe"""
    P = []
    for k in range(n):
        a = k / n * 2 * math.pi; rr0 = r0 * (1 + 0.08 * math.sin(a * 3)); rr1 = r1 * (1 + 0.12 * math.sin(a * 2 + 1))
        b = V(cx + math.cos(a) * rr0, cy + math.sin(a) * rr0 + wind * 0.5, z0); t = V(cx + math.cos(a) * rr1, cy + math.sin(a) * rr1 + wind, z1)
        P.append(cyl(tuple(b), tuple(t), 0.045, 0.03, 10))
    P.append(E(V(cx, cy, (z0 + z1) / 2), ((r0 + r1) / 2 * 0.95, (r0 + r1) / 2 * 0.85, (z1 - z0) / 2), sub=2))
    return P

def plinth(w=0.75, h=0.85, m=None):
    m = m or mat('plinth', (0.86, 0.82, 0.74), 0.6)
    P = [box((0, 0, h / 2), (w, w, h), m, 0.01), box((0, 0, 0.05), (w + 0.12, w + 0.12, 0.1), m, 0.02), box((0, 0, 0.12), (w + 0.05, w + 0.05, 0.05), m, 0.015), box((0, 0, h - 0.04), (w + 0.1, w + 0.1, 0.08), m, 0.02), box((0, 0, h - 0.1), (w + 0.04, w + 0.04, 0.04), m, 0.01)]
    P.append(box((0, -w / 2 - 0.005, h * 0.55), (w * 0.45, 0.01, 0.1), mat('plate', (0.85, 0.7, 0.35), 0.3, 0.6), 0.003))
    return P

def finish(name, forms, material, ph=0.85, pw=0.75, voxel=0.011, plinth_mat=None, extra=(), smooth=22, scale=1.0, headf=()):
    if scale != 1.0:
        for f in list(forms) + list(extra) + list(headf): f.location *= scale; f.scale *= scale
    for f in list(forms) + list(headf): f.location.z += ph
    o = fuse(forms, voxel=voxel, smooth=smooth, name=name + '_s', target=16000); paint(o, material)
    root = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(root); o.parent = root
    if headf: oh = fuse(list(headf), voxel=0.0032, smooth=5, name=name + '_h', target=14000); paint(oh, material); oh.parent = root   # tête sculptée plus finement
    for p in plinth(pw, ph, plinth_mat): p.parent = root
    for e in extra: e.location.z += ph; e.parent = root
    return root

def marble(): return mat('marble', (0.95, 0.94, 0.9), 0.32)
def bronze(): return mat('bronze', (0.32, 0.5, 0.42), 0.42, 0.55)
def terracotta(): return mat('terre', (0.62, 0.5, 0.42), 0.85)
def basalt(): return mat('basalt', (0.42, 0.4, 0.38), 0.9)

# ---------------------------------------------------------------- le jeune homme (contrapposto, fronde sur l'épaule)
def david():
    J = base_joints(1.85)
    J['pelvis'] += V(0.03, 0, 0); J['hipR'] += V(0.03, 0, 0.025); J['hipL'] += V(0.03, 0, -0.025)
    J['knL'] = V(-0.15, -0.05, 0.53); J['anL'] = V(-0.19, 0.0, 0.1); J['ftL'] = (-0.3, -1, 0)
    J['elR'] = V(0.26, 0.01, 1.18); J['haR'] = V(0.25, -0.01, 0.94)
    J['elL'] = V(-0.29, -0.08, 1.34); J['haL'] = V(-0.2, -0.1, 1.53)
    J['head'] += V(-0.03, 0, 0)
    P = body(J, curls=True) + [cyl((0.17, 0.08, 0.0), (0.2, 0.08, 0.62), 0.08, 0.07, 14)]
    P += [cyl((-0.2, -0.08, 1.53), (-0.05, 0.12, 1.45), 0.012, 0.012, 6), cyl((-0.05, 0.12, 1.45), (0.2, 0.1, 1.0), 0.012, 0.012, 6)]   # lanière de la fronde
    return finish('STA_david', P, marble())

# ---------------------------------------------------------------- Vénus (bras manquants, drapé sur les hanches)
def venus():
    J = base_joints(1.75); J['hipL'] += V(0, 0, 0.02)
    J['knR'] = V(0.06, -0.08, 0.5); J['anR'] = V(0.04, 0.03, 0.09)
    for s in ('L', 'R'): J['el' + s] = J['sh' + s] + V(0, -0.01, -0.12); J['ha' + s] = J['el' + s]
    P = [p for p in body(J, female=True) if True]
    P = [p for p in P if not (p.location.z < 1.32 and abs(p.location.x) > 0.21 and p.location.z > 0.95)]   # bras brisés
    P += drape(0.08, 0.98, 0.25, 0.19, n=18)
    P.append(E(V(0.02, -0.02, 0.94), (0.23, 0.17, 0.09)))   # nœud du drapé
    return finish('STA_venus', P, marble())

# ---------------------------------------------------------------- Discobole (torsion, disque)
def discobole():
    J = base_joints(1.7); J['pelvis'] = V(0, 0.02, 0.8); J['chest'] = V(0.1, -0.12, 1.07); J['head'] = V(0.2, -0.22, 1.32)
    J['shL'] = V(-0.06, -0.22, 1.17); J['shR'] = V(0.27, 0.0, 1.15)
    J['elR'] = V(0.43, 0.18, 1.12); J['haR'] = V(0.56, 0.26, 1.26); J['elL'] = V(0.02, -0.32, 0.93); J['haL'] = V(0.13, -0.34, 0.79)
    J['hipL'] = V(-0.1, 0.0, 0.77); J['hipR'] = V(0.1, 0.04, 0.77); J['knL'] = V(-0.18, -0.26, 0.43); J['anL'] = V(-0.2, -0.16, 0.08)
    J['knR'] = V(0.18, 0.12, 0.4); J['anR'] = V(0.3, 0.36, 0.08); J['ftR'] = (0.2, 1, 0)
    P = body(J) + [E(V(0.6, 0.28, 1.29), (0.11, 0.03, 0.11), sub=3), cyl((0.27, 0.36, 0.0), (0.28, 0.36, 0.45), 0.06, 0.06, 12)]
    return finish('STA_discobole', P, marble())

# ---------------------------------------------------------------- Le Penseur (bronze, sur son rocher)
def penseur():
    J = base_joints(1.6); J['pelvis'] = V(0, 0.1, 0.64); J['chest'] = V(0, -0.08, 0.94); J['head'] = V(-0.02, -0.29, 1.1)
    J['shL'] = V(-0.19, -0.1, 1.05); J['shR'] = V(0.19, -0.08, 1.05)
    J['elR'] = V(0.1, -0.36, 0.67); J['haR'] = V(0.02, -0.34, 0.98)
    J['elL'] = V(-0.25, -0.32, 0.71); J['haL'] = V(-0.2, -0.42, 0.61)
    J['hipL'] = V(-0.1, 0.05, 0.62); J['hipR'] = V(0.1, 0.05, 0.62); J['knL'] = V(-0.14, -0.4, 0.64); J['knR'] = V(0.12, -0.4, 0.64)
    J['anL'] = V(-0.16, -0.44, 0.09); J['anR'] = V(0.14, -0.42, 0.09)
    P = body(J, fists=(False, True)) + [E(V(0, 0.12, 0.3), (0.28, 0.26, 0.32), sub=2), E(V(0.1, 0.25, 0.12), (0.2, 0.15, 0.14), sub=1)]
    return finish('STA_penseur', P, bronze(), ph=0.45, pw=0.95)

# ---------------------------------------------------------------- Victoire ailée (sans tête, ailes, drapé au vent, sur une proue)
def victoire():
    J = base_joints(1.85); J['knL'] = V(-0.1, -0.16, 0.54); J['anL'] = V(-0.1, -0.12, 0.09)
    for s in ('L', 'R'): J['el' + s] = J['sh' + s] + V(0, 0, -0.1); J['ha' + s] = J['el' + s]
    P = body(J, female=True)
    P = [p for p in P if (p.location - J['head']).length > 0.17 and not (p.location.z < 1.34 and abs(p.location.x) > 0.21 and p.location.z > 1.0)]
    P += drape(0.08, 1.0, 0.24, 0.2, n=18, wind=0.12)
    for k in range(9): P.append(cyl((0.18 - k * 0.02, 0.12, 0.2 + k * 0.09), (0.34 - k * 0.02, 0.4 + k * 0.02, 0.18 + k * 0.1), 0.03, 0.015, 8))   # pan qui vole au vent
    for sx in (-1, 1):   # ailes : rangées de plumes
        for row in range(4):
            for k in range(7):
                u = k / 6; base = V(sx * (0.08 + u * 0.12), 0.12 + u * 0.12, 1.45 - row * 0.12 + u * 0.18)
                tip = base + V(sx * (0.05 + u * 0.06), 0.28 + u * 0.3 - row * 0.03, 0.12 - row * 0.05 + u * 0.15)
                P.append(E(base.lerp(tip, 0.5), (0.06, 0.02, (tip - base).length * 0.6), ((tip - base).to_track_quat('Z', 'Y').to_euler()), 1))
    prow = [box((0, -0.05, -0.08), (0.9, 1.3, 0.16), mat('plinthg', (0.78, 0.76, 0.72), 0.7), 0.03)]
    return finish('STA_victoire', P, marble(), ph=0.85, pw=0.85)

# ---------------------------------------------------------------- buste antique
def buste():
    HF = head(V(0, 0, 0.47), beard=True); P = [cyl((0, 0.01, 0.2), (0, 0, 0.41), 0.055, 0.05, 16), E(V(0, 0.01, 0.14), (0.26, 0.11, 0.11)), E(V(0, 0.015, 0.24), (0.15, 0.075, 0.055)), cyl((0, 0.01, 0.0), (0, 0.01, 0.07), 0.2, 0.17, 28)]
    for sx in (-1, 1): P.append(E(V(sx * 0.08, -0.08, 0.16), (0.08, 0.035, 0.045), sub=2))
    return finish('STA_buste', P, marble(), ph=1.05, pw=0.42, scale=1.6, voxel=0.0065, smooth=10, headf=HF)

# ---------------------------------------------------------------- la louve allaitant les jumeaux (bronze)
def louve():
    P = [E(V(0, 0, 0.5), (0.15, 0.4, 0.16)), E(V(0, -0.3, 0.54), (0.16, 0.16, 0.18)), E(V(0, 0.28, 0.5), (0.14, 0.16, 0.15))]   # corps, poitrail, croupe
    for k in range(6): P.append(E(V(0, -0.15 + k * 0.06, 0.46), (0.16, 0.025, 0.12), sub=1))           # côtes saillantes
    P += [E(V(0, -0.52, 0.66), (0.1, 0.12, 0.1)), cyl((0, -0.6, 0.65), (0, -0.76, 0.6), 0.055, 0.03, 12)]   # tête et museau
    for sx in (-1, 1): P += [cyl((sx * 0.06, -0.5, 0.74), (sx * 0.07, -0.47, 0.84), 0.035, 0.004, 8), E(V(sx * 0.045, -0.63, 0.69), (0.012, 0.012, 0.01), sub=1)]
    for k in range(5): P.append(E(V(0, -0.38 + k * 0.03, 0.62 + k * 0.012), (0.12 - k * 0.01, 0.03, 0.04), sub=1))   # crinière en mèches
    for (x, y) in [(-0.09, -0.32), (0.09, -0.32), (-0.09, 0.3), (0.09, 0.3)]: P += limb(V(x, y, 0.42), V(x, y + (0.04 if y < 0 else -0.03), 0.2), 0.045, 0.03) + limb(V(x, y + (0.04 if y < 0 else -0.03), 0.2), V(x, y, 0.04), 0.03, 0.025) + [E(V(x, y - 0.03, 0.03), (0.03, 0.05, 0.025), sub=1)]
    P += limb(V(0, 0.42, 0.52), V(0, 0.6, 0.28), 0.03, 0.02)
    for k in range(4): P.append(sphere((0.0 + (k % 2) * 0.05 - 0.025, -0.05 + k * 0.08, 0.33), 0.022, sub=1))   # mamelles
    for sx in (-1, 1):   # les deux enfants assis sous elle, tête levée
        c = V(sx * 0.1, -0.05 + sx * 0.08, 0.0)
        P += [E(c + V(0, 0, 0.1), (0.07, 0.06, 0.09), sub=2), sphere(tuple(c + V(0, -0.02, 0.22)), 0.055, sub=2)] + limb(c + V(sx * 0.05, 0, 0.14), c + V(sx * 0.02, -0.05, 0.3), 0.02, 0.016) + limb(c + V(0, -0.03, 0.04), c + V(sx * 0.06, -0.15, 0.03), 0.025, 0.02)
    return finish('STA_louve', P, mat('bronzeD', (0.36, 0.3, 0.22), 0.45, 0.6), ph=0.6, pw=0.75)

# ---------------------------------------------------------------- Moaï (tuf volcanique)
def moai():
    P = [E(V(0, 0, 1.15), (0.36, 0.3, 0.75)), box((0, 0, 0.45), (0.62, 0.5, 0.9), None, 0.08)]
    P = [P[0], E(V(0, 0, 0.5), (0.34, 0.27, 0.5))]
    P += [E(V(0, -0.24, 1.45), (0.34, 0.12, 0.06), sub=2),                                                  # arcade lourde
          cyl((0, -0.3, 1.42), (0, -0.4, 1.0), 0.06, 0.11, 10), E(V(0, -0.36, 0.98), (0.12, 0.08, 0.05), sub=2),   # long nez
          E(V(0, -0.3, 0.86), (0.13, 0.06, 0.035), sub=2), E(V(0, -0.27, 0.7), (0.2, 0.12, 0.1), sub=2)]      # bouche pincée, menton
    for sx in (-1, 1):
        P += [E(V(sx * 0.33, -0.02, 1.15), (0.05, 0.08, 0.3), sub=2)]                                        # longues oreilles
        P += [cyl((sx * 0.28, -0.05, 0.7), (sx * 0.2, -0.22, 0.25), 0.07, 0.06, 10), E(V(sx * 0.1, -0.25, 0.22), (0.12, 0.04, 0.03), sub=1)]   # bras et mains sculptés
    P.append(cyl((0, 0, 1.85), (0, 0, 2.05), 0.3, 0.28, 20))                                                # pukao (chignon de pierre rouge)
    return finish('STA_moai', P, basalt(), ph=0.3, pw=0.8, voxel=0.016)

# ---------------------------------------------------------------- tête olmèque colossale (basalte)
def olmeque():
    P = [E(V(0, 0, 0.62), (0.5, 0.45, 0.6)), E(V(0, 0.02, 1.02), (0.52, 0.47, 0.25), sub=3)]               # tête + casque
    P += [E(V(0, -0.38, 0.98), (0.48, 0.12, 0.07), sub=2)]                                                 # bandeau du casque
    P += [E(V(0, -0.45, 0.62), (0.16, 0.12, 0.13), sub=2), E(V(0, -0.42, 0.42), (0.22, 0.1, 0.06), sub=2), E(V(0, -0.4, 0.34), (0.2, 0.09, 0.05), sub=2)]   # nez large, lèvres épaisses
    for sx in (-1, 1): P += [E(V(sx * 0.2, -0.38, 0.78), (0.11, 0.05, 0.05), sub=2), E(V(sx * 0.27, -0.34, 0.55), (0.12, 0.1, 0.12), sub=2), E(V(sx * 0.5, 0, 0.65), (0.06, 0.12, 0.2), sub=2)]   # paupières, joues, oreilles
    for k in range(12): a = k / 12 * math.pi; P.append(sphere((math.cos(a) * 0.48, -0.35 + abs(math.sin(a)) * 0.0, 1.0 + 0.02 * math.sin(k)), 0.045, sub=1))
    return finish('STA_olmeque', P, basalt(), ph=0.35, pw=1.1, voxel=0.016)

# ---------------------------------------------------------------- guerrier en terre cuite (armure à plaquettes)
def guerrier():
    """soldat debout au garde-à-vous : cuirasse à plaquettes rivetées (devant, dos, épaulières), tunique courte
    évasée jusqu'aux genoux, pantalon et jambières, chignon noué sur le côté, visage sculpté finement"""
    J = base_joints(1.8)
    J['elL'] = V(-0.27, 0.0, 1.14); J['haL'] = V(-0.28, -0.03, 0.9)                                        # bras gauche le long du corps, poing fermé
    J['elR'] = V(0.26, 0.02, 1.15); J['haR'] = V(0.24, -0.2, 1.08)                                         # avant-bras droit tendu (tenait une lance)
    P = body(J, curls=False, fists=(True, True))
    P += drape(0.58, 1.0, 0.27, 0.21, n=18)                                                                 # tunique courte, évasée
    P.append(E(V(0, 0, 1.0), (0.22, 0.16, 0.035), sub=2))                                                   # ceinture
    for sx in (-1, 1):
        P.append(cyl((sx * 0.1, 0, 0.6), (sx * 0.1, 0, 0.14), 0.07, 0.06, 12))                              # pantalon bouffant
        for r in range(3): P.append(cyl((sx * 0.1, 0, 0.14 + r * 0.08), (sx * 0.1, 0, 0.18 + r * 0.08), 0.066, 0.066, 12))   # bandes des jambières
    P += [E(V(0.04, 0.02, 1.76), (0.05, 0.05, 0.045), sub=2)]                                               # chignon de côté
    m = mat('tmp', (1, 1, 1)); A = []
    for r in range(6):                                                                                      # cuirasse : 6 rangs de plaquettes tout autour
        z = 1.05 + r * 0.068; rx = 0.215 + 0.012 * math.sin(r / 5 * math.pi); ry = 0.16 + 0.01 * math.sin(r / 5 * math.pi)
        for k in range(16):
            a = k / 16 * 2 * math.pi + (r % 2) * 0.2
            o = box((0, 0, 0), (0.07, 0.03, 0.06), m, 0.006); o.rotation_euler = (0, 0, a); o.location = (math.sin(a) * rx, -math.cos(a) * ry, z); A.append(o)   # (le biseau fixe l'origine à 0 : tourner puis placer)
            if k % 2 == 0: A.append(sphere((math.sin(a) * (rx + 0.016), -math.cos(a) * (ry + 0.016), z + 0.018), 0.008, sub=1))   # rivets
    for sx, sd in ((-1, 'L'), (1, 'R')):                                                                    # épaulières à plaquettes
        for r in range(3): A.append(E(J['sh' + sd] + V(sx * 0.03, 0, 0.03 - r * 0.045), (0.08 - r * 0.004, 0.075, 0.022), sub=2))
    armor = paint(fuse(A, voxel=0.006, smooth=3, name='STA_guerrier_a', target=9000), terracotta())
    HF = head(J['head'], curls=False)
    return finish('STA_guerrier', P, terracotta(), ph=0.3, extra=[armor], headf=HF)

# ---------------------------------------------------------------- Néfertiti (buste peint, couronne bleue)
def nefertiti():
    """buste coupé droit sous la poitrine (pas de piédouche), épaules étroites et tombantes, long cou incliné,
    haute couronne plate bleue cerclée d'or, grand collier peint visible seulement sur le devant"""
    HF = head(V(0, -0.01, 0.5), female=True, curls=False)
    P = [cyl((0, 0.03, 0.2), (0, -0.005, 0.45), 0.048, 0.042, 16),                                   # long cou penché vers l'avant
         E(V(0, 0.015, 0.155), (0.2, 0.085, 0.07)),                                                   # épaules tombantes
         E(V(0, -0.005, 0.1), (0.155, 0.08, 0.075)),                                                  # poitrine
         E(V(0, 0.02, 0.205), (0.11, 0.06, 0.045)),                                                   # trapèzes
         box((0, 0.012, 0.035), (0.36, 0.17, 0.07), None, 0.012)]                                     # coupe droite du buste
    crown = cyl((0, 0.03, 0.555), (0, 0.085, 0.77), 0.09, 0.122, 24)
    gold = mat('or', (0.85, 0.65, 0.25), 0.3, 0.7)
    ext = [paint(crown, mat('lapis', (0.15, 0.3, 0.62), 0.4)), paint(cyl((0, 0.06, 0.61), (0, 0.065, 0.635), 0.106, 0.106, 24), gold),
           paint(cyl((0, 0.085, 0.77), (0, 0.088, 0.78), 0.124, 0.124, 24), gold),
           paint(E(V(0, -0.028, 0.66), (0.018, 0.012, 0.03), sub=1), gold)]                            # uræus au front de la couronne
    for k, cc in enumerate([(0.25, 0.55, 0.45), (0.85, 0.6, 0.25), (0.7, 0.25, 0.2), (0.25, 0.55, 0.45), (0.85, 0.6, 0.25)]):   # collier : rangs en arc sur la poitrine
        ext.append(paint(E(V(0, -0.03, 0.2 - k * 0.018), (0.17 - k * 0.012, 0.062, 0.011), sub=2), mat('col%d' % k, cc, 0.5)))
    for sx in (-1, 1): ext.append(paint(E(V(sx * 0.034, -0.092, 0.512), (0.011, 0.004, 0.006), sub=1), mat('khol', (0.08, 0.07, 0.07), 0.4)))   # khôl
    return finish('STA_nefertiti', P, mat('peau', (0.72, 0.52, 0.38), 0.6), ph=1.05, pw=0.45, extra=ext, scale=1.6, voxel=0.0065, smooth=10, headf=HF)

# ---------------------------------------------------------------- dogū (yeux en grains de café, terre cuite)
def dogu():
    P = [E(V(0, 0, 0.45), (0.19, 0.14, 0.2)), E(V(0, 0, 0.22), (0.24, 0.17, 0.13)), E(V(0, 0, 0.78), (0.16, 0.13, 0.14))]   # buste, hanches larges, tête
    for sx in (-1, 1):
        P += [E(V(sx * 0.075, -0.115, 0.8), (0.072, 0.045, 0.058), sub=2),                     # grands yeux « lunettes de neige »
              E(V(sx * 0.075, -0.155, 0.8), (0.066, 0.012, 0.007), sub=1),                     # fente horizontale de l'œil
              E(V(sx * 0.27, -0.01, 0.52), (0.1, 0.065, 0.055), sub=2),                        # bras courts
              cyl((sx * 0.11, 0, 0.13), (sx * 0.13, -0.02, 0.0), 0.085, 0.08, 12),               # jambes trapues
              E(V(sx * 0.07, -0.13, 0.45), (0.045, 0.03, 0.04), sub=2)]                        # poitrine
    P += [E(V(0, -0.14, 0.72), (0.035, 0.02, 0.02), sub=1)]                                    # petite bouche
    P += [E(V(0, 0, 0.94), (0.2, 0.15, 0.055), sub=2), E(V(0, 0, 0.99), (0.12, 0.1, 0.05), sub=2)]   # coiffe à deux étages
    for k in range(14): a = k / 14 * 2 * math.pi; P.append(sphere((math.cos(a) * 0.2, math.sin(a) * 0.15, 0.94), 0.022, sub=1))       # bourrelet perlé de la coiffe
    for z, rx, ry in [(0.3, 0.215, 0.155), (0.4, 0.195, 0.145), (0.52, 0.19, 0.14), (0.62, 0.165, 0.125)]: P.append(E(V(0, 0, z), (rx, ry, 0.012), sub=2))   # bourrelets cordés
    return finish('STA_dogu', P, terracotta(), ph=0.75, pw=0.5, voxel=0.008, smooth=12)

if __name__ == '__main__':
    reset()
    for f in (david, venus, discobole, penseur, buste, louve, victoire, moai, olmeque, guerrier, nefertiti, dogu): f(); print('·', f.__name__, flush=True)
    for o in [o for o in bpy.data.objects if o.parent is None and not o.name.startswith('STA_')]: bpy.data.objects.remove(o)
    sel([o for o in bpy.data.objects]); bpy.ops.export_scene.gltf(filepath=OUT + 'statues.glb', export_format='GLB', use_selection=True, export_apply=True)
    print('ok', [o.name for o in bpy.data.objects if o.parent is None])
