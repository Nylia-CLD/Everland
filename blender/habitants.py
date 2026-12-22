"""Habitants « peluche » d'après la planche 12 (grandes oreilles, vrai corps, jambes visibles, vêtements cousus).
Chaque habitant = tête, corps, bras, jambes, queue : formes mathématiques fondues (numpy) → surface → allègement et
dépliage dans Blender → couleurs, tricot, motifs et ombre douce peints dans une image par pièce.

  python3 habitants.py SORTIE [id id ...]        → SORTIE/<id>.glb  (puis assembler : habitants_pack.sh)

Repère du jeu : x droite, y haut, z avant. Tout est exprimé dans ce repère, conversion Blender à la fin."""
import sys, math, os
import numpy as np
from skimage.measure import marching_cubes
from scipy.ndimage import distance_transform_edt

# ---------------------------------------------------------------- formes
def A(*v): return np.array(v, float)
def norm(q): return np.sqrt((q * q).sum(-1))
def ell(c, r):
    c, r = A(*c), A(*r)
    def f(p):
        q = p - c; k0 = norm(q / r); k1 = norm(q / (r * r)); return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -r.min())
    return f
def cap(a, b, ra, rb, flat=None):
    """bâton arrondi ; flat=(zc, k) : aplati d'avant en arrière"""
    a, b = A(*a), A(*b); d = b - a; L2 = d @ d
    def f(p):
        k = 1
        if flat: p = p.copy(); p[..., 2] = flat[0] + (p[..., 2] - flat[0]) / flat[1]; k = min(1, flat[1] * 1.3)
        t = np.clip(((p - a) @ d) / L2, 0, 1); return (norm(p - a - t[..., None] * d) - (ra + (rb - ra) * t)) * k
    return f
def leaf(a, b, w, zc=-.03, flat=.5, tip=.012, base=.55, peak=.42):
    """oreille en feuille : étroite à la base, large au milieu, bout arrondi"""
    a, b = A(*a), A(*b); d = b - a; L2 = d @ d
    def f(p):
        p = p.copy(); p[..., 2] = zc + (p[..., 2] - zc) / flat; t = np.clip(((p - a) @ d) / L2, 0, 1)
        r = np.where(t < peak, w * (base + (1 - base) * np.sin(np.pi / 2 * t / peak)), tip + (w - tip) * np.cos(np.pi / 2 * np.clip((t - peak) / (1 - peak), 0, 1)) ** .8)
        return (norm(p - a - t[..., None] * d) - r) * .6
    return f
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def U(k, *fs):
    def f(p):
        d = fs[0](p)
        for g in fs[1:]: d = smin(d, g(p), k)
        return d
    return f
def mir(f):
    """symétrique gauche-droite : on décrit le côté x > 0"""
    def g(p): p = p.copy(); p[..., 0] = np.abs(p[..., 0]); return f(p)
    return g
def off(f, c): c = A(*c); return lambda p: f(p - c)
def torus(c, R, r, sy=1., sz=1.):
    c = A(*c)
    def f(p): q = p - c; return norm(np.stack([np.hypot(q[..., 0], q[..., 2] * sz) - R, q[..., 1] * sy], -1)) - r
    return f

# ---------------------------------------------------------------- couleurs et tissus (toujours en sRGB)
def H(h): return A((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a * (1 - t[..., None]) + b * t[..., None]
_r = np.random.RandomState(3).rand(64, 64, 64)
def noise(p, s):
    q = p * s; i = np.floor(q).astype(int); f = q - i; f = f * f * (3 - 2 * f); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + _r[(i[..., 0] + a) % 64, (i[..., 1] + b) % 64, (i[..., 2] + c) % 64] * np.abs(1 - a - f[..., 0]) * np.abs(1 - b - f[..., 1]) * np.abs(1 - c - f[..., 2])
    return o
def felt(c, amt=.07):
    c = H(c) if isinstance(c, int) else c
    return lambda p: c * (1 + amt * (noise(p, 55) - .5) + amt * 1.1 * (noise(p, 190) - .5))[..., None]
def cyl(p, R=.17): return np.arctan2(p[..., 0], p[..., 2]) * R, p[..., 1]
def knit(c, s=.0125, cable=False, R=.17):
    c = H(c)
    def f(p):
        u, v = cyl(p, R); a = u / s; fr = a - np.floor(a); st = np.abs(np.sin(np.pi * (v / (s * .85) + np.abs(fr - .5) * 1.1)))
        sh = .8 + .2 * st ** .7 - .12 * np.exp(-((fr * (1 - fr)) / .03))
        if cable:
            for k in (-.075, 0, .075):   # torsades en relief peint
                d = np.abs(u - k - .013 * np.sin(v * 95)); e = np.abs(u - k + .013 * np.sin(v * 95)); sh = sh + .10 * np.exp(-(np.minimum(d, e) / .008) ** 2) - .17 * np.exp(-((np.abs(u - k) - .027) / .004) ** 2)
        return np.clip(c * sh[..., None], 0, 1)
    return f
def ribs(c, n=.012, R=.17):
    c = H(c); return lambda p: c * (.84 + .16 * np.abs(np.sin(np.pi * cyl(p, R)[0] / n)))[..., None]
def stripes(c1, c2, s=.05, ph=0):
    a, b = felt(c1), felt(c2); return lambda p: mix(a(p), b(p), ss(-.1, .1, np.sin((p[..., 1] + ph) * 2 * np.pi / s)))
def gingham(c1, c2=0xfffaf2, s=.042, R=.19):
    a, b = H(c1), H(c2)
    def f(p):
        u, v = cyl(p, R); g = (ss(-.08, .08, np.sin(u * 2 * np.pi / s)) + ss(-.08, .08, np.sin(v * 2 * np.pi / s))) / 2; w = .97 + .03 * np.sin(u * 1500) * np.sin(v * 1500)
        return mix(b, a, g * .92) * w[..., None]
    return f
def motif(base, draw, s=.055, R=.19, seed=1):
    b = felt(base)
    def f(p):
        u, v = cyl(p, R); j = np.floor(v / s); uu = u / s + (j % 2) * .5; i = np.floor(uu); r = np.sin(i * 12.9 + j * 78.2 + seed) * 43758.5; r = r - np.floor(r)
        return draw(b(p), (uu - i - .5) + (r - .5) * .22, (v / s - j - .5) + (r - .5) * .18, r)
    return f
def fleurs(base, pet, cur=0xffd45e, leaf=0x7fae62, **k):
    P = [H(x) for x in pet]
    def d(c, x, y, r):
        r2, a = np.hypot(x, y), np.arctan2(y, x) + r * 6; rad = .27 * (.72 + .28 * np.cos(5 * a))
        lf = (np.abs(np.hypot((x - .3) * .8 + y * .5, (y + .28) * 1.6 - x * .2)) < .12); c = np.where(lf[..., None], H(leaf), c)
        col = np.where((r > .5)[..., None], P[0], P[-1]); c = mix(c, col, ss(.03, -.03, r2 - rad)); return mix(c, H(cur), ss(.02, -.02, r2 - .085))
    return motif(base, d, **k)
def feuilles(base, g1, g2, **k):
    def d(c, x, y, r):
        a = r * 6.28; X, Y = x * np.cos(a) + y * np.sin(a), -x * np.sin(a) + y * np.cos(a); w = .24 * np.cos(np.clip(Y / .46, -1, 1) * np.pi / 2) * (1 - .45 * (np.sin(Y * 34) > .35)); m = (np.abs(X) < w) & (np.abs(X) > .018)
        return np.where(m[..., None], np.where((r > .5)[..., None], H(g1), H(g2)), c)
    return motif(base, d, **k)
def jean(c):
    c = H(c); return lambda p: c * (.95 + .07 * np.sin((p[..., 0] + p[..., 1] + p[..., 2]) * 900) + .10 * (noise(p, 60) - .5))[..., None]

# ---------------------------------------------------------------- corps commun
HY = .775                       # centre de la tête
SHO = A(.128, .5, 0); HIP = A(.082, .235, 0)
AD = A(.088, -.185, .02); AL = float(norm(AD)); AU = AD / AL
def body_f(w=1., b=1.): return U(.09, ell((0, .325, .004), (.162 * w, .15, .142 * w * b)), ell((0, .47, 0), (.122 * w, .125, .108 * w)))
arm_f = U(.02, cap((0, 0, 0), AD, .05, .054), cap(AD * .8 + A(0, .0, .02), AD * .93 + A(-.012, .005, .05), .022, .02))
def leg_f(p): return smax(U(.05, cap((0, -.0, 0), (0, -.16, 0), .078, .08), ell((0, -.2, .018), (.084, .055, .1)))(p), -.235 - p[..., 1], .03)
armT = lambda p: p @ AU

class Part:
    """pièce : couches (forme, couleur, fondu). La couleur d'un point est celle de la couche la plus proche."""
    def __init__(s, name, lo, hi, res, tris, tex): s.name, s.lo, s.hi, s.res, s.tris, s.tex, s.L, s.sub = name, A(*lo), A(*hi), res, tris, tex, [], []
    def add(s, f, col, k=0.): s.L.append((f, col if callable(col) else felt(col), k)); return s
    def sdf(s, p):
        d = s.L[0][0](p)
        for f, _, k in s.L[1:]: d = smin(d, f(p), k)
        return d
    def color(s, p):
        D = np.stack([f(p) for f, _, _ in s.L]); w = D.argmin(0); out = np.zeros(p.shape)
        for i, (_, c, _) in enumerate(s.L):
            m = w == i
            if m.any(): out[m] = c(p[m])
        return out

def head_part(hi=(.45, .62, .5), lo=(-.45, -.3, -.4), tris=3600): return Part('H', lo, hi, .0078, tris, 512)
SK = ell((0, 0, 0), (.27, .235, .232)); SKULL = U(.09, SK, ell((0, -.065, .012), (.262, .165, .222)))

def blush(col, c=0xf49a94, x=.165, y=-.075, r=.05, amt=.62):
    def f(p): d = np.hypot((np.abs(p[..., 0]) - x) / r, (p[..., 1] - y) / (r * .72)); return mix(col(p), H(c), amt * np.exp(-d ** 4 * .9) * (p[..., 2] > .05))
    return f
def zone(col, c2, mask):
    c2 = c2 if callable(c2) else felt(c2); return lambda p: mix(col(p), c2(p), np.clip(mask(p), 0, 1))
def zell(c, r, soft=.1, sym=True):
    c, r = A(*c), A(*r)
    def m(p):
        q = p.copy()
        if sym: q[..., 0] = np.abs(q[..., 0])
        return ss(1 + soft, 1 - soft, norm((q - c) / r))
    return m
def ears(P, outer, inner, fur, inc, k=.03):
    o, i = mir(outer), mir(inner); P.add(lambda p: smax(o(p), -i(p), .014), zone(fur, inc, lambda p: ss(.012, .002, i(p)) * (p[..., 2] > -.03)), k)

# ---------------------------------------------------------------- vêtements (épaisseurs posées sur le corps)
def shell(b, t, lo, hi, flare=0., k=.008):
    def f(p):
        y = p[..., 1]; h = np.clip((lo + .12 - y) / .12, 0, 1); return smax(b(p) - t - flare * h, np.maximum(lo - y, y - hi), k)
    return f
def ring(b, t, y, h): return lambda p: smax(b(p) - t, np.abs(p[..., 1] - y) - h, .012)
def front(b, t, x0, x1, y0, y1, r=.012): return lambda p: smax(smax(b(p) - t, np.maximum(np.maximum(x0 - p[..., 0], p[..., 0] - x1), np.maximum(y0 - p[..., 1], p[..., 1] - y1)), r), -p[..., 2], .01)
def surfz(b, x, y, t):
    z = np.linspace(.4, 0, 800); p = np.stack([np.full(800, x), np.full(800, y), z], -1); d = b(p) - t; return float(z[np.argmax(d < 0)])
def button(P, b, x, y, c, t=.02, r=.012): P.add(ell((x, y, surfz(b, x, y, t)), (r, r, .008)), c)
def skirt(y1=.41, y0=.175, r0=.135, r1=.225, wave=.007, n=10):
    def f(p):
        y = p[..., 1]; t = np.clip((y1 - y) / (y1 - y0), 0, 1); R = np.hypot(p[..., 0], p[..., 2] * 1.07); r = r0 + (r1 - r0) * t ** .85 + wave * t * np.sin(np.arctan2(p[..., 2], p[..., 0]) * n)
        return smax(smax((R - r) * .85, np.maximum(y0 - y, y - y1), .016), -np.maximum((R - r + .02) * .85, y - y0 - .05), .01)
    return f
def sleeve(l, t=.013, fl=0.): return lambda p: smax(arm_f(p) - t - fl * np.clip(armT(p) / l, 0, 1), armT(p) - l, .012)
def cuff(l, w=.03, t=.02): return lambda p: smax(arm_f(p) - t, np.abs(armT(p) - l + w / 2) - w / 2, .01)
def collar_round(P, b, c, y=.545, w=.05, t=.022):
    """col Claudine : deux pétales arrondis"""
    def f(p): q = np.abs(p[..., 0]); dy = y - .028 * np.cos(np.clip((q - .055) / .06, -1, 1) * np.pi / 2); return smax(smax(b(p) - t, dy - .012 - p[..., 1], .01), .006 - np.where(p[..., 2] > 0, q, 1), .006)
    P.add(f, c)
def bowtie(P, c, y, z, s=1., layer=None):
    f = U(.012, mir(cap((.012 * s, 0, 0), (.05 * s, 0, 0), .011 * s, .026 * s, (0, .55))), ell((0, 0, .006), (.015 * s, .017 * s, .014 * s))); P.add(off(f, (0, y, z)), c)

def TEETH(c, y, r):
    for x in (-1, 1): c.nose((x * r * .98, y, 0), (r, r * 1.35, r * .8), 0xfffdf4, 'D' if x > 0 else 'E')

SPECS = {}
def spec(fn): SPECS[fn.__name__] = fn; return fn

class Ch:
    """un habitant : pièces de base, à compléter par sa fiche"""
    def __init__(s, fur, belly=None, limb=None, w=1., b=1., bodyfur=None, hand=None, foot=None, nude=False):
        s.w = w; s.b = body_f(w, b); s.fur = felt(fur); s.furc = fur; bf = felt(bodyfur or fur)
        nu = nude; bz = zell((0, .33, .15), (.115 * w, .15, .12), .07, False); bc = zone(bf, belly, bz if nu else lambda p: bz(p) * ss(.27, .3, p[..., 1])) if belly else bf
        s.B = Part('B', (-.34, .1, -.34), (.34, .66, .34), .0056, 4200, 512).add(s.b, bc)
        lc = felt(limb or bodyfur or fur); ac = zone(lc, hand, lambda p: ss(AL * .62, AL * .72, armT(p))) if hand else lc; fc = zone(lc, foot, lambda p: ss(-.15, -.165, p[..., 1])) if foot else lc
        s.A = Part('A', (-.13, -.32, -.13), (.24, .12, .15), .006, 760, 256).add(arm_f, ac)
        s.G = Part('G', (-.15, -.27, -.16), (.15, .12, .18), .0065, 560, 128).add(leg_f, fc)
        s.H = head_part(); s.T = Part('T', (-.25, -.25, -.45), (.3, .52, .15), .0075, 700, 128); s.flat = []; s.face = {}
    def skull(s, col, k=0): s.H.add(SKULL, col, k)
    def muzzle(s, c, r, col, k=.05): s.H.add(ell(c, r), col, k)
    def nose(s, c, r, col=0x33262a, tag='N'):
        z = np.linspace(.45, 0, 900); d = s.H.sdf(np.stack([np.full(900, c[0]), np.full(900, c[1]), z], -1)); c = (c[0], c[1], float(z[np.argmax(d < 0)]) + r[2] * .3)   # posée sur le museau : moitié visible
        s.flat.append((tag, ell(c, r), A(*c) - .07, A(*c) + .07, .0035, 260, col, .28, 'H'))
    def glasses(s, col=0x4a342a, x=.098, y=-.02, z=.262, R=.052, r=.0055, rough=.35):
        c = A(x, y, z); ax = A(.30, .05, 1); ax /= norm(ax)
        def lens(p): q = p - c; h = q @ ax; return norm(np.stack([norm(q - h[..., None] * ax) - R, h], -1)) - r
        f = U(.006, mir(lens), mir(cap((x + R * .93, y + .012, z - .012), (.262, y + .035, .03), r, r)), cap((-.049, y + .012, z + .014), (0, y + .024, z + .022), r, r), cap((.049, y + .012, z + .014), (0, y + .024, z + .022), r, r))
        s.flat.append(('L', f, A(-.29, y - .08, 0), A(.29, y + .08, .33), .0036, 1500, col, rough, 'H'))
    def sleeves(s, l, col, t=.013, cuffc=None, fl=0.):
        s.A.add(sleeve(l, t, fl), col)
        if cuffc: s.A.add(cuff(l, .032, t + .007 + fl), cuffc)
    def boots(s, c, c2): s.G.add(lambda p: smax(leg_f(p) - .013, p[..., 1] + .11, .012), c); s.G.add(lambda p: smax(leg_f(p) - .02, np.abs(p[..., 1] + .118) - .012, .01), c2); s.G.add(lambda p: smax(leg_f(p) - .018, p[..., 1] + .217, .008), c2)
    def apron(s, c, bib=.075, y0=.17, y1=.5, t=.032, pocket=None):
        b = s.b; f = lambda p: smax(smax(smax(b(p) - t - .03 * np.clip((.36 - p[..., 1]) / .18, 0, 1), np.maximum(y0 - p[..., 1], p[..., 1] - y1), .012), np.abs(p[..., 0]) - np.where(p[..., 1] > .37, bib, bib + .055 * ss(.375, .33, p[..., 1])), .012), .06 - p[..., 2], .01)
        s.B.add(f, c); s.B.add(ring(b, .021, .372, .013), c); s.B.add(lambda p: smax(ring(b, t + .005, .372, .013)(p), .075 - p[..., 2], .02), c)
        if bib: s.B.add(lambda p: smax(smax(b(p) - t, np.abs(np.abs(p[..., 0]) - bib * .82) - .012, .006), .4 - p[..., 1], .006), c)
        if pocket: s.B.add(front(b, t + .035, -.055, .055, .235, .30), pocket)
    def tail_ball(s, r, c): s.T.add(ell((0, 0, -.02), (r, r, r)), c)

def bear_ears(c, x=.2, y=.17, r=.083, inc=0xf3b9ae, fur=None): ears(c.H, ell((x, y, -.015), (r, r, .046)), ell((x + .003, y + .003, .034), (r * .64, r * .64, .036)), fur or c.fur, inc)
def cat_ear(x0, x1, y1, r0, r1): return leaf((x0, .13, -.02), (x1, y1, -.03), r0, -.02, .5, .012, .95, .12), leaf((x0 + .008, .165, .03), (x1 - .002, y1 - .035, .012), r0 * .6, .02, .5, .004, .95, .12)

# ---------------------------------------------------------------- les 10 habitants
@spec
def mochi():      # panda gourmand : tee-shirt bleu, tablier crème à poche cœur
    c = Ch(0xf7f1e7, limb=0x3a3436, bodyfur=0xf7f1e7, w=1.06); bk = 0x3a3436
    patch = lambda p: ss(1.08, .92, np.hypot(((np.abs(p[..., 0]) - .104) * .85 + (p[..., 1] + .035) * .5) / .05, (-(np.abs(p[..., 0]) - .104) * .5 + (p[..., 1] + .035) * .85) / .07)) * (p[..., 2] > .05)
    c.skull(blush(zone(c.fur, bk, patch), y=-.095, x=.18)); c.muzzle((0, -.075, .205), (.075, .056, .055), 0xfffaf2); c.nose((0, -.052, .258), (.024, .016, .014)); bear_ears(c, inc=0x5a5052, fur=felt(bk))
    T = felt(0x86b9dc); c.B.add(shell(c.b, .014, .27, .575, .006), T); c.B.add(torus((0, .572, 0), .1, .017, 1, 1.1), 0xfbf4e6); c.sleeves(.1, T, .014, 0xfbf4e6)
    c.apron(0xfbeed2, pocket=0xf2a99b); z = surfz(c.b, 0, .435, .032); c.B.add(U(.004, mir(cap((.002, .425, z), (.014, .442, z), .008, .011, (z, .5)))), 0xe8786e)
    c.tail_ball(.042, bk); return c
@spec
def balun():      # petite ourse polaire endormie : l'écharpe bleue de sa fiche dessinée
    c = Ch(0xf5e8d6, belly=0xfcf4e6, w=1.13, b=1.06, nude=True); c.skull(blush(c.fur, 0xf5a394, amt=.75, r=.058)); c.muzzle((0, -.068, .205), (.08, .058, .056), 0xfbf1e2); c.nose((0, -.045, .26), (.026, .018, .015)); bear_ears(c, inc=0xe9c3b0, r=.076)
    K = knit(0x6f8fb0, .017); f = U(.02, torus((0, .552, .008), .155, .046, 1.0, 1.05), torus((0, .505, .014), .155, .04, 1.05, 1.05)); c.B.add(f, K)
    z = .185; c.B.add(cap((.06, .5, z), (.075, .345, z - .012), .04, .046, (z, .42)), knit(0x6f8fb0, .014, R=.1)); c.B.add(U(.0, *[cap((.043 + .021 * k, .31, z - .012), (.041 + .022 * k, .272, z - .012), .009, .006) for k in range(4)]), 0x5b7a9a)
    c.tail_ball(.045, 0xfcf4e6); return c
def fox_tail(c, col, tip):
    f = U(.04, cap((0, 0, -.02), (.05, .02, -.13), .035, .066), cap((.05, .02, -.13), (.09, .15, -.2), .07, .068), cap((.09, .15, -.2), (.08, .25, -.17), .06, .018)); c.T.add(f, zone(felt(col), tip, lambda p: ss(.13, .15, p[..., 1] + .018 * np.sin(p[..., 0] * 90))))
@spec
def caramel():    # renard farceur : marinière et petit sac à dos
    c = Ch(0xe58a45, belly=0xfcefdc, hand=0x5a3a30, foot=0x5a3a30); wh = lambda p: ss(.008, -.008, p[..., 1] + .068 - .62 * np.maximum(0, np.abs(p[..., 0]) - .05)) * (p[..., 2] > -.02) * ss(.268, .25, np.abs(p[..., 0]))
    col = zone(c.fur, 0xfdf3e4, wh); c.H.add(SKULL, blush(col, 0xf2937c, x=.17, y=-.06)); c.H.add(U(.03, cap((0, -.06, .18), (0, -.068, .285), .062, .026)), zone(c.fur, 0xfdf3e4, lambda p: ss(-.05, -.062, p[..., 1])), .06); c.nose((0, -.052, .305), (.023, .018, .016))
    o, i = cat_ear(.14, .195, .37, .082, .018); m = mir(i); c.H.add(lambda p: smax(mir(o)(p), -m(p), .014), zone(zone(c.fur, 0x4a302a, lambda p: ss(.29, .32, p[..., 1])), 0x6b4438, lambda p: ss(.01, .0, m(p))), .03)
    S = stripes(0xf8f2e4, 0x5d86b5, .05); c.B.add(shell(c.b, .014, .265, .575, .006), S); c.B.add(torus((0, .57, 0), .1, .014, 1, 1.1), 0x5d86b5); c.sleeves(.11, stripes(0xf8f2e4, 0x5d86b5, .05), .014)
    L = 0x8a5636; c.B.add(lambda p: smax(c.b(p) - .024, np.abs(np.abs(p[..., 0]) - .078 - np.clip(.46 - p[..., 1], 0, .1) ** 1.6 * 4.5) * .8 - .013, .006) + np.where(p[..., 1] < .36, 1, 0), L)
    c.B.add(U(.02, ell((0, .43, -.165), (.105, .115, .06)), ell((0, .37, -.175), (.1, .07, .06))), 0xa56a42); c.B.add(ell((0, .475, -.172), (.108, .06, .064)), 0x8a5636); c.B.add(ell((0, .425, -.236), (.014, .018, .01)), 0xf0cf7a); fox_tail(c, 0xe58a45, 0xfdf3e4); return c
@spec
def praline():    # lapine pétillante : robe vichy rose, nœud rouge
    c = Ch(0xf8e6da, belly=0xfffaf2, w=.97); c.skull(blush(c.fur, 0xf59aa0, amt=.75)); c.muzzle((0, -.068, .2), (.068, .05, .05), 0xfff7ee); c.nose((0, -.045, .249), (.016, .012, .011), 0xe58490)
    o = leaf((.08, .17, -.02), (.122, .5, -.05), .064, -.03, .55, .02, .7, .5); ears(c.H, o, leaf((.084, .21, .022), (.121, .475, -.002), .038, .008, .6, .008, .6, .5), c.fur, 0xf4b0ae)
    G = gingham(0xf08fa4); c.B.add(shell(c.b, .014, .3, .575), G); c.B.add(skirt(), G); c.B.add(ring(c.b, .024, .405, .014), 0xfffaf2); collar_round(c.B, c.b, 0xfffaf2, .56); button(c.B, c.b, 0, .485, 0xe0566a); c.sleeves(.085, G, .018, 0xfffaf2, .008)
    B = U(.014, cap((-.02, 0, 0), (-.085, .03, 0), .017, .042, (0, .5)), cap((.02, 0, 0), (.085, .03, 0), .017, .042, (0, .5)), ell((0, 0, .008), (.024, .026, .022))); c.H.add(off(B, (-.105, .235, .035)), 0xe0566a); c.tail_ball(.058, 0xfffaf2); return c
@spec
def noisette():   # hamster intello : cardigan vert, chemise crème, lunettes rondes
    c = Ch(0xe6b377, belly=0xfcefd8, w=1.05); cr = 0xfdf2df
    c.skull(blush(zone(c.fur, cr, lambda p: ss(.01, -.01, p[..., 1] + .045 - .25 * np.maximum(0, np.abs(p[..., 0]) - .09)) * (p[..., 2] > .0)), amt=.7)); c.muzzle((0, -.075, .2), (.085, .055, .05), cr); c.nose((0, -.05, .25), (.016, .012, .011), 0xd9828a); bear_ears(c, .18, .185, .07, 0xf2b8ae)
    c.B.add(shell(c.b, .012, .3, .578), 0xfbf4e4); c.B.add(torus((0, .572, 0), .1, .014, 1, 1.1), 0xfbf4e4); K = knit(0x7aa87c, .013); V = lambda p: np.where(p[..., 2] > 0, .012 + np.clip((p[..., 1] - .4) * .42, 0, .1) - np.abs(p[..., 0]), -1)
    c.B.add(lambda p: smax(shell(c.b, .022, .255, .565, .004)(p), V(p), .008), K); c.B.add(lambda p: smax(shell(c.b, .029, .245, .285, .004)(p), V(p), .008), ribs(0x6b996e)); c.sleeves(.192, K, .017, ribs(0x6b996e, R=.06))
    for y in (.385, .335, .285): button(c.B, c.b, .03, y, 0x8a5a3a, .028)
    bowtie(c.B, 0xc8634f, .55, .118, .8); c.glasses(); c.tail_ball(.035, 0xe6b377); return c
@spec
def rosalie():    # cochonne romantique : robe fleurie crème, couronne de fleurs
    c = Ch(0xf4b9b4, belly=0xfbd4cc, w=1.08); c.skull(blush(c.fur, 0xee8a8c, amt=.7))
    c.H.add(cap((0, -.066, .19), (0, -.066, .262), .06, .056), zone(felt(0xf0a3a0), 0xb9646a, lambda p: ss(1.15, .85, np.hypot((np.abs(p[..., 0]) - .021) / .0115, (p[..., 1] + .064) / .018)) * (p[..., 2] > .28)), .025)
    ears(c.H, leaf((.145, .14, .0), (.225, .305, .06), .075, .02, .5, .012, .95, .15), leaf((.153, .175, .045), (.215, .275, .08), .044, .055, .5, .004, .95, .15), c.fur, 0xe58e90)
    F = fleurs(0xfdf1d4, (0xf08a86, 0xf2b05e)); c.B.add(shell(c.b, .014, .3, .575), F); c.B.add(skirt(), F); c.B.add(ring(c.b, .025, .405, .017), 0xe27f7c); c.B.add(torus((0, .57, 0), .1, .017, 1, 1.1), 0xfffaf0); c.sleeves(.08, F, .02, 0xe27f7c, .008)
    crown(c, [0xf07f86, 0xfff6ea, 0xf6c65c, 0xc79ad6]); c.T.add(U(.0, cap((0, 0, 0), (.03, .02, -.04), .013, .012), cap((.03, .02, -.04), (-.01, .05, -.05), .012, .011), cap((-.01, .05, -.05), (.015, .065, -.07), .011, .008)), 0xf4b9b4); return c
def crown(c, cols):
    c.H.add(lambda p: norm(np.stack([SKULL(p) - .008, p[..., 1] - .135 - .16 * -p[..., 2] * .5], -1)) - .014, 0x6f9c56)
    for k in range(9):
        a = k / 9 * 2 * np.pi + .17; d = A(math.sin(a), 0, math.cos(a)); y = .135 - .08 * d[2] * .22; R = np.linspace(.5, .1, 900); q = d * R[:, None]; q[:, 1] = y; r = float(R[np.argmax(SKULL(q) < .012)]); o = d * r; o[1] = y; n = A(d[0], .55, d[2]); n /= norm(n); t = np.cross(n, A(0, 1, 0)); t /= norm(t); b = np.cross(t, n); s = 1.15 if k % 2 == 0 else .85
        c.H.add(U(.004, *[ell(o + (t * math.cos(j * 1.2566) + b * math.sin(j * 1.2566)) * .025 * s + n * .01, (.018 * s,) * 3) for j in range(5)]), cols[k % 4]); c.H.add(ell(o + n * .02, (.014 * s,) * 3), 0xf4c04e if cols[k % 4] != 0xf6c65c else 0xfffaf0)
@spec
def gaston():     # pingouin chic : casquette plate, nœud papillon
    c = Ch(0x4c5a78, belly=0xfbf7ee, w=1.12, b=1.05, limb=0x4c5a78)
    c.B.L[0] = (c.b, zone(felt(0x4c5a78), 0xfbf7ee, lambda p: ss(1.04, .97, np.hypot(p[..., 0] / .142, (p[..., 1] - .33) / .235)) * (p[..., 2] > 0)), 0)
    m = lambda p: np.maximum(ss(1.05, .96, np.hypot((np.abs(p[..., 0]) - .092) / .098, (p[..., 1] + .02) / .105)), ss(1.05, .96, np.hypot(p[..., 0] / .17, (p[..., 1] + .125) / .1))) * (p[..., 2] > 0)
    c.skull(blush(zone(c.fur, 0xfbf7ee, m), amt=.6)); c.H.add(U(.02, ell((0, -.055, .245), (.05, .024, .05)), ell((0, -.068, .235), (.038, .02, .04))), 0xf2a63c, .008)
    C = felt(0x7d6a58); c.H.add(lambda p: smax(U(.05, ell((0, .15, -.02), (.25, .085, .235)), ell((0, .125, .06), (.225, .07, .2)))(p), .105 + p[..., 2] * -.06 - p[..., 1], .012), C); c.H.add(lambda p: smax(ell((0, .098, .2), (.165, .022, .105))(p), .13 - p[..., 2], .01), 0x64533f); c.H.add(ell((0, .238, -.02), (.02, .013, .02)), 0x64533f)
    bowtie(c.B, 0xa8574c, .535, .13, 1.15); c.A.L = [(U(.02, cap((0, 0, 0), AD * 1.06, .046, .03), ell(AD * .5, (.05, .09, .035))), felt(0x4c5a78), 0)]
    c.G.L = [(lambda p: smax(cap((0, 0, 0), (0, -.13, 0), .08, .075)(p), -.18 - p[..., 1], .02), zone(felt(0x4c5a78), 0xfbf7ee, lambda p: ss(.0, .03, p[..., 2]) * ss(-.12, -.1, p[..., 1])), 0), (lambda p: smax(U(.012, *[cap((0, -.205, .0), (x, -.215, .1), .036, .022) for x in (-.045, 0, .045)])(p), -.235 - p[..., 1], .012), felt(0xf2a63c), 0)]
    c.T.add(cap((0, -.02, 0), (0, .0, -.075), .045, .014), 0x4c5a78); return c
@spec
def pistache():   # tortue sage : carapace, chapeau de paille, foulard
    c = Ch(0x9dbd76, belly=0xf3e3b2, w=1.05, nude=True); c.skull(blush(c.fur, 0xe99a7c, amt=.6)); c.muzzle((0, -.075, .195), (.09, .05, .05), 0xaac984)
    def hexa(p):
        q = np.stack([p[..., 0], p[..., 1] - .385], -1) / .085; b1 = 9; d = np.full(p.shape[:-1], 9.); e = d.copy()
        for i in range(-2, 3):
            for j in range(-2, 3): r = np.hypot(q[..., 0] - (i + (j % 2) * .5), q[..., 1] - j * .87); e = np.where(r < d, d, np.minimum(e, r)); d = np.minimum(d, r)
        return ss(.05, .13, e - d)
    c.B.add(ell((0, .385, -.095), (.185, .2, .125)), lambda p: mix(felt(0x7a5638)(p), felt(0xa97c4e)(p), hexa(p))); c.B.add(lambda p: smax(ell((0, .385, -.06), (.205, .222, .12))(p), np.abs(p[..., 2] + .055) - .022, .02), 0xd9b981)
    c.B.add(torus((0, .55, .01), .128, .03, 1, 1.05), 0xd96f52); c.B.add(U(.01, cap((.0, .535, .15), (-.032, .465, .16), .022, .027, (.155, .5)), cap((.0, .535, .15), (.04, .47, .158), .022, .025, (.155, .5))), 0xd96f52)
    straw(c, 0xd96f52); c.T.add(cap((0, -.03, -.02), (0, -.06, -.12), .04, .012), 0x9dbd76); return c
def straw(c, band, flower=False):
    S = lambda p: H(0xe9c887) * (.86 + .14 * np.abs(np.sin(np.hypot(p[..., 0], p[..., 2]) * 210 + p[..., 1] * 160)) * (.8 + .2 * np.sin(np.arctan2(p[..., 0], p[..., 2]) * 60)))[..., None]
    R = lambda p: np.hypot(p[..., 0], p[..., 2] + .02); c.H.hi = A(.45, .5, .47); c.H.lo = A(-.45, -.3, -.47)
    c.H.add(lambda p: smax(np.abs(p[..., 1] - .118 + .22 * np.maximum(0, R(p) - .24) - .05 * (p[..., 2] < 0) * 0) - .011, R(p) - .385, .012), S); c.H.add(lambda p: smax(ell((0, .13, -.02), (.232, .185, .225))(p), .11 - p[..., 1], .01), S); c.H.add(lambda p: smax(ell((0, .13, -.02), (.243, .2, .236))(p), np.abs(p[..., 1] - .148) - .022, .008), band)
    if flower:
        o, n, t, b = A(.185, .17, .16), A(.6, .35, .7), A(.76, 0, -.65), A(-.2, .93, -.25); c.H.add(U(.003, *[ell(o + (t * math.cos(j * .785) + b * math.sin(j * .785)) * .036 + n * .02, (.018, .018, .018)) for j in range(8)]), 0xfffaf0); c.H.add(ell(o + n * .035, (.021,) * 3), 0xf4c04e)
@spec
def oscar():      # loutre pêcheur : ciré jaune et bottes
    c = Ch(0x8f6950, belly=0xe9d2b4); m = zell((0, -.09, .19), (.16, .1, .16), .06, False)
    c.skull(blush(zone(c.fur, 0xf0dcc0, m), 0xd9836c, x=.18, amt=.45)); c.muzzle((0, -.078, .2), (.1, .062, .062), zone(felt(0xf0dcc0), 0x5a4034, lambda p: ss(.0035, .0015, np.minimum(np.abs(p[..., 1] + .07 + .12 * (np.abs(p[..., 0]) - .05)), np.abs(p[..., 1] + .088 + .02 * (np.abs(p[..., 0]) - .05)))) * ss(.058, .066, np.abs(p[..., 0])) * .55)); c.nose((0, -.045, .258), (.032, .02, .016)); bear_ears(c, .238, .1, .046, 0x6e4e3c)
    Y = felt(0xf0c22e, .03); c.B.add(shell(c.b, .02, .175, .578, .045), Y); c.B.add(lambda p: smax(shell(c.b, .027, .175, .57, .045)(p), np.abs(p[..., 0]) - .014, .006) + (p[..., 2] < 0), 0xdca91e)
    for y in (.5, .42, .34, .26): button(c.B, c.b, 0, y, 0x5f8f96, .03 + .045 * max(0, (.295 - y) / .12) + (.0 if y > .3 else .004), .014)
    for s in (-1, 1): c.B.add(front(c.b, .058, min(s * .05, s * .125), max(s * .05, s * .125), .215, .275), 0xe4b426)
    c.B.add(lambda p: smax(U(.03, torus((0, .555, -.02), .125, .035, 1, 1), ell((0, .53, -.14), (.11, .085, .055)))(p), -ell((0, .62, -.05), (.1, .08, .1))(p), .01), Y); c.sleeves(.192, Y, .02, felt(0xe4b426), .014); c.boots(felt(0xf0c22e, .03), 0xdca91e)
    c.T.add(U(.03, cap((0, 0, 0), (0, -.09, -.12), .045, .036), cap((0, -.09, -.12), (0, -.11, -.24), .036, .014)), 0x8f6950); return c
@spec
def paquerette(): # grenouille jardinière : salopette en jean, pâquerette sur la tête
    c = Ch(0x8fc27a, belly=0xe9f2c6, w=1.03); lip = lambda p: ss(.004, .001, np.abs(p[..., 1] + .088 - .9 * np.maximum(0, np.abs(p[..., 0]) - .02) ** 2)) * (np.abs(p[..., 0]) < .15) * (p[..., 2] > .05) * 0
    c.H.add(U(.05, SKULL, mir(ell((.125, .175, .04), (.082, .082, .076)))), blush(zone(zone(c.fur, 0xeef5cf, lambda p: ss(.0, -.03, p[..., 1] + .115) * (p[..., 2] > 0)), 0x4f7c46, lip), 0xee9a86, x=.185, y=-.05, amt=.65))
    S = stripes(0xfffaf0, 0xf2b84e, .042); c.B.add(shell(c.b, .013, .33, .575), S); c.B.add(torus((0, .572, 0), .1, .014, 1, 1.1), 0xfffaf0); c.sleeves(.1, S, .014)
    J = jean(0x6286b4); c.B.add(shell(c.b, .02, .15, .37), J); c.B.add(ring(c.b, .026, .362, .014), jean(0x56779f)); c.B.add(front(c.b, .024, -.078, .078, .36, .495), J); c.B.add(front(c.b, .031, -.04, .04, .4, .46), jean(0x56779f)); c.B.add(lambda p: smax(c.b(p) - .024, np.abs(np.abs(p[..., 0]) - .065) - .013, .006) + np.where((p[..., 1] < .47), 1, 0), J)
    for s in (-1, 1): button(c.B, c.b, s * .065, .482, 0xf4cf66, .028)
    z = surfz(c.b, 0, .43, .034); c.B.add(U(.002, *[ell((math.cos(j * 1.047) * .02, .43 + math.sin(j * 1.047) * .02, z), (.0135, .0135, .009)) for j in range(6)]), 0xfffaf0); c.B.add(ell((0, .43, z + .006), (.012, .012, .009)), 0xf4c04e)
    c.G.add(lambda p: smax(leg_f(p) - .014, -.105 - p[..., 1], .01), J); c.G.add(lambda p: smax(leg_f(p) - .021, np.abs(p[..., 1] + .1) - .015, .008), jean(0x86a6cc))
    o, n = A(0, .235, .03), A(0, .85, .5); t = A(1, 0, 0); b = np.cross(n, t); c.H.add(U(.003, *[ell(o + (t * math.cos(j * .6981) + b * math.sin(j * .6981)) * .036 + n * .018, (.017, .013, .017)) for j in range(9)]), 0xfffaf0); c.H.add(ell(o + n * .028, (.021,) * 3), 0xf4c04e); c.T = None; return c

# ---------------------------------------------------------------- le personnel
@spec
def brindille():  # mairesse blaireau : veste terracotta, chemisier, lunettes
    c = Ch(0x6f7078, belly=0xe9e4da, limb=0x4a4a52, w=1.04); st = lambda p: ss(1.06, .94, np.abs(np.abs(p[..., 0]) - .098 - .1 * (p[..., 1] + .03)) / (.05 - .05 * np.clip(-p[..., 1] - .02, 0, .8))) * (p[..., 2] > -.12) * ss(-.13, -.1, p[..., 1])
    c.skull(blush(zone(zone(felt(0x6f7078), 0xf6f1e8, lambda p: ss(-.02, .02, p[..., 2] + .02)), 0x3f3e45, st), x=.19, y=-.1, amt=.7)); c.muzzle((0, -.075, .205), (.075, .054, .06), 0xf9f5ee); c.nose((0, -.05, .262), (.026, .018, .015)); bear_ears(c, .19, .165, .062, 0xf6f1e8, felt(0x3f3e45))
    c.B.add(shell(c.b, .012, .35, .578), 0xfdf3e2); V = lambda p: np.where(p[..., 2] > 0, .004 + np.clip((p[..., 1] - .40) * .6, 0, .1) - np.abs(p[..., 0]), -1); W = felt(0xd9775c); D = felt(0xbf6049)
    c.B.add(lambda p: smax(shell(c.b, .022, .2, .57, .03)(p), V(p), .008), W); c.B.add(lambda p: smax(smax(shell(c.b, .032, .4, .565)(p), V(p), .006), np.abs(p[..., 0]) - .03 - np.clip((p[..., 1] - .40) * .62, 0, .1), .008) + (p[..., 2] < 0), D); collar_round(c.B, c.b, 0xfffaf0, .562, t=.03)
    for y in (.385, .325): button(c.B, c.b, 0, y, 0xf4cf66, .03)
    for s in (-1, 1): c.B.add(front(c.b, .05, min(s * .055, s * .12), max(s * .055, s * .12), .255, .28, .006), D)
    c.B.add(ell((.085, .475, surfz(c.b, .085, .475, .036)), (.017, .017, .009)), 0x8bb56e); c.sleeves(.192, W, .017, D); c.glasses(0x6b4a2e); c.T.add(cap((0, 0, 0), (0, .01, -.09), .04, .026), 0x6f7078); return c
@spec
def bastien():    # castor de la boutique : tablier de bricoleur
    c = Ch(0xa8734c, belly=0xecd2ac, w=1.12, b=1.05, nude=True); c.skull(blush(zone(c.fur, 0xc79468, zell((.09, -.04, .2), (.085, .1, .16), .15)), 0xe08a70)); c.muzzle((0, -.075, .205), (.092, .06, .058), 0xf0d9b6); c.nose((0, -.045, .262), (.032, .021, .017)); bear_ears(c, .2, .165, .062, 0x7a5136)
    TEETH(c, -.13, .0125)
    c.apron(jean(0x4f6d9c), pocket=jean(0x46618c)); c.B.add(ell((.05, .30, surfz(c.b, .05, .30, .07)), (.009, .035, .009)), 0xd98a4a); c.B.add(ell((-.045, .305, surfz(c.b, -.045, .305, .07)), (.01, .03, .008)), 0xb9c0c8); c.B.add(torus((-.045, .338, surfz(c.b, -.045, .33, .07)), .011, .005), 0xb9c0c8)
    for s in (-1, 1): button(c.B, c.b, s * .062, .485, 0xf4cf66, .036)
    G = lambda p: H(0x5e4030) * (.88 + .12 * np.sign(np.sin(p[..., 0] * 130 + p[..., 1] * 130) * np.sin(p[..., 0] * 130 - p[..., 1] * 130)))[..., None]; c.T.add(U(.03, cap((0, -.03, 0), (0, -.06, -.06), .04, .04), ell((0, -.03, -.17), (.095, .03, .13))), G); return c
def spikes(c, col1, col2):
    ga = math.pi * (3 - math.sqrt(5)); F = []
    for k in range(120):
        ny = 1 - 2 * (k + .5) / 120; r = math.sqrt(1 - ny * ny); n = A(math.cos(k * ga) * r, ny, math.sin(k * ga) * r)
        if n[2] > .22 + .2 * max(0, ny) - .35 * (abs(n[0]) > .75) or ny < -.45: continue
        b = n * A(.262, .228, .225); d = n + A(0, .12, -.55); d /= norm(d); F.append(cap(b, b + d * .085, .032, .007))
    c.H.add(U(.012, ell((0, .015, -.045), (.278, .243, .215)), *F), lambda p: mix(H(col1), H(col2), ss(.27, .36, norm(p * A(1, 1.1, 1.05)))) * (1 + .08 * (noise(p, 120) - .5))[..., None]); c.H.tris = 5200; c.H.res = .0072
@spec
def lison():      # hérissonne couturière : robe vichy verte, tablier blanc
    c = Ch(0xeed3b2, belly=0xfaeedd); c.H.add(SKULL, blush(c.fur, 0xf09a8c, amt=.7)); c.H.add(cap((0, -.06, .18), (0, -.062, .268), .06, .028), 0xf5e0c4, .06); c.nose((0, -.05, .293), (.02, .017, .015)); spikes(c, 0x6b4a35, 0xb08a64); ears(c.H, ell((.222, .125, .075), (.056, .056, .034)), ell((.226, .127, .108), (.036, .036, .026)), c.fur, 0xeeb0a2)
    G = gingham(0x7fb884); c.B.add(shell(c.b, .014, .3, .575), G); c.B.add(skirt(), G); c.sleeves(.09, G, .018, 0xfffaf2, .008); collar_round(c.B, c.b, 0xfffaf2, .56)
    b = lambda p: np.minimum(c.b(p), skirt()(p) + .012); c.B.add(lambda p: smax(smax(smax(b(p) - .022, np.abs(p[..., 0]) - np.where(p[..., 1] > .4, .06, .13), .01), np.maximum(.2 - p[..., 1], p[..., 1] - .5), .012), .02 - p[..., 2], .01), 0xfffaf2); c.B.add(ring(c.b, .03, .405, .014), 0xf0907a); bowtie(c.B, 0xf0907a, .535, .135, .8); c.T.add(ell((0, 0, -.01), (.03, .03, .03)), 0x6b4a35); return c
@spec
def mottie():     # taupe professeur : gilet de tweed, nœud papillon, lunettes dorées
    c = Ch(0x6d6076, belly=0xd9ccd2, w=1.06, hand=0xe9b3ac, foot=0xe9b3ac); c.skull(blush(c.fur, 0xd98a98, amt=.55)); c.H.add(U(.03, cap((0, -.065, .17), (0, -.06, .275), .07, .035)), 0x857690, .06); c.nose((0, -.055, .308), (.034, .027, .022), 0xe9939c)
    c.B.add(shell(c.b, .012, .27, .578), 0xfbf4e6); tw = lambda p: H(0xa9825a) * (.9 + .1 * np.sin(p[..., 0] * 420 + p[..., 1] * 420) * np.sin(p[..., 0] * 420 - p[..., 1] * 420) + .1 * (noise(p, 90) - .5))[..., None]; V = lambda p: np.where(p[..., 2] > 0, .001 + np.clip((p[..., 1] - .43) * .7, 0, .12) - np.abs(p[..., 0]), -1)
    c.B.add(lambda p: smax(shell(c.b, .022, .255, .56, .006)(p), V(p), .008), tw)
    for y in (.41, .355, .3): button(c.B, c.b, 0, y, 0x5e4030, .028)
    for s in (-1, 1): c.B.add(front(c.b, .032, min(s * .05, s * .115), max(s * .05, s * .115), .325, .345, .006), 0x8a6744)
    c.B.add(torus((0, .572, 0), .1, .015, 1, 1.1), 0xfbf4e6); bowtie(c.B, 0x5f8a8f, .55, .125, 1.); c.sleeves(.192, felt(0xfbf4e6), .016, 0xf1e6d2); c.glasses(0xd8ac4a, rough=.25); c.T.add(cap((0, 0, 0), (0, -.02, -.08), .025, .01), 0xe9b3ac); return c

# ---------------------------------------------------------------- visiteurs de saison
def deer_head(c, light=0xf5dfc0):
    m = lambda p: np.maximum(zell((.1, -.02, .2), (.075, .085, .16), .12)(p), zell((0, -.12, .2), (.16, .09, .16), .1, False)(p)); c.skull(blush(zone(c.fur, light, m), 0xea9480)); c.H.add(cap((0, -.066, .17), (0, -.074, .255), .068, .05), zone(c.fur, light, lambda p: ss(-.035, -.055, p[..., 1])), .05); c.nose((0, -.048, .297), (.026, .019, .015))
@spec
def eglantine():  # biche : pull vert à torsades
    c = Ch(0xb5754a, belly=0xf5dfc0, hand=0x5e3d2e, foot=0x5e3d2e, w=.97); deer_head(c); ears(c.H, leaf((.185, .1, -.02), (.375, .29, -.05), .082, -.03, .5, .012, .5, .5), leaf((.205, .12, .015), (.355, .27, -.005), .052, .005, .5, .004, .5, .5), c.fur, 0xf2b0a4)
    f0 = c.H.L[0]; c.H.L[0] = (f0[0], zone(f0[1], 0xf8e6cc, lambda p: sum(ss(.021, .015, norm(p - A(*q))) for q in [(x, SKy(x, z), z) for x, z in ((0, .02), (.05, -.03), (-.05, -.03), (0, -.08), (.045, .06), (-.045, .06))])), 0)
    K = knit(0x7f9f66, .012, cable=True); c.B.add(shell(c.b, .024, .275, .57, .008), K); c.B.add(shell(c.b, .032, .262, .298, .008), ribs(0x73935b)); c.B.add(torus((0, .56, .003), .118, .038, .85, 1.08), ribs(0x7f9f66, .011, .1)); c.sleeves(.192, knit(0x7f9f66, .012, R=.06), .024, ribs(0x73935b, R=.06)); c.T.add(cap((0, .02, 0), (0, .08, -.07), .032, .02), zone(felt(0xb5754a), 0xfdf3e4, lambda p: ss(0, -.02, p[..., 2] + .04))); return c
def SKy(x, z): y = np.linspace(.4, 0, 800); return float(y[np.argmax(SKULL(np.stack([np.full(800, x), y, np.full(800, z)], -1)) < 0)])
@spec
def flamenca():   # flamant : chemise à feuillages
    c = Ch(0xf49cae, belly=0xfcc9cf, w=.94, hand=0xe9778f, foot=0xe9778f); c.skull(blush(c.fur, 0xee7288, amt=.6)); c.H.add(U(.012, cap((0, -.05, .2), (0, -.06, .3), .042, .032), cap((0, -.06, .3), (0, -.115, .335), .032, .014)), zone(felt(0xfde3d6), 0x3a2c34, lambda p: ss(.0, .008, p[..., 2] - .3 - .25 * (p[..., 1] + .06))), .012)
    c.H.add(U(.01, *[cap((x * .5, .21, -.02), (x * 1.7, .31 - abs(x) * .6, -.07), .022, .013) for x in (-.05, 0, .05)]), 0xe9778f, .02)
    F = feuilles(0xfbf3dc, 0x4f9a68, 0x7fbf7c, s=.075); V = lambda p: np.where(p[..., 2] > 0, np.clip((p[..., 1] - .47) * .7, -.01, .12) - np.abs(p[..., 0]), -1); c.B.add(lambda p: smax(shell(c.b, .018, .255, .57, .014)(p), V(p), .006), F); c.B.add(lambda p: smax(smax(shell(c.b, .028, .5, .578)(p), V(p), .006), np.abs(p[..., 0]) - .1, .01), F)
    for y in (.44, .385, .33, .28): button(c.B, c.b, 0, y, 0xfffaf0, .026)
    c.sleeves(.105, F, .02, None, .014); c.T.add(U(.02, *[cap((x * .3, 0, 0), (x, .05, -.1), .035, .02) for x in (-.05, 0, .05)]), 0xe9778f); return c
@spec
def noyer():      # écureuil : pull avoine, écharpe rouge, besace
    c = Ch(0xb06a3a, belly=0xf5dcba); m = lambda p: np.maximum(zell((.095, -.02, .2), (.08, .09, .16), .1)(p), zell((0, -.1, .2), (.15, .08, .16), .1, False)(p)); c.skull(blush(zone(c.fur, 0xf0cc9e, m), 0xe8866c)); c.muzzle((0, -.075, .2), (.08, .054, .054), 0xf8e2c2); c.nose((0, -.05, .252), (.022, .016, .013)); TEETH(c, -.119, .0095)
    ears(c.H, U(.02, ell((.175, .19, -.015), (.066, .075, .04)), cap((.185, .23, -.02), (.2, .285, -.03), .03, .008)), ell((.177, .193, .026), (.04, .048, .032)), c.fur, 0xf0b9a0)
    K = knit(0xe4d3b4, .013); c.B.add(shell(c.b, .02, .27, .57, .006), K); c.B.add(shell(c.b, .027, .258, .293, .006), ribs(0xd6c3a0)); c.sleeves(.192, knit(0xe4d3b4, .012, R=.06), .02, ribs(0xd6c3a0, R=.06)); R = knit(0xb84f45, .015); c.B.add(torus((0, .54, .008), .148, .048, 1, 1.05), R); c.B.add(cap((-.055, .5, .178), (-.07, .385, .178), .034, .04, (.178, .45)), R)
    c.B.add(lambda p: smax(smax(c.b(p) - .029, np.abs((p[..., 0] * .74 + (p[..., 1] - .43) * .67)) - .011, .005), p[..., 1] - .54, .01), 0x7a4e32); c.B.add(ell((.165, .27, .05), (.045, .055, .068)), 0x8f5d3b); c.B.add(ell((.176, .295, .05), (.043, .036, .07)), 0x7a4e32); c.B.add(ell((.218, .272, .05), (.008, .012, .012)), 0xf0cf7a)
    c.T.add(U(.03, cap((0, 0, 0), (.03, .02, -.11), .035, .07), cap((.03, .02, -.11), (.07, .2, -.15), .075, .105), cap((.07, .2, -.15), (.09, .31, -.2), .1, .085), cap((.09, .31, -.2), (.1, .33, -.29), .08, .06), cap((.1, .33, -.29), (.1, .24, -.31), .055, .035)), zone(felt(0xb06a3a), 0xd9985e, lambda p: ss(.012, .0, np.abs(p[..., 0] - .07) - .02 + .01 * np.sin(p[..., 1] * 60)) * .8)); return c
@spec
def sapinou():    # renne : poncho tissé, bois de velours
    c = Ch(0x9b6a49, belly=0xf0dcc0, hand=0x4e352a, foot=0x4e352a, w=1.03); deer_head(c, 0xf0dcc0); c.flat.clear(); c.nose((0, -.046, .3), (.03, .025, .022), 0xd4473f); ears(c.H, leaf((.19, .07, -.02), (.4, .135, -.04), .068, -.025, .5, .012, .5, .5), leaf((.215, .078, .015), (.375, .13, .0), .042, .008, .5, .004, .5, .5), c.fur, 0xe9b09a)
    c.H.add(mir(U(.015, cap((.1, .18, -.03), (.15, .33, -.05), .022, .019), cap((.15, .33, -.05), (.135, .44, -.05), .019, .013), cap((.14, .29, -.045), (.225, .37, -.04), .017, .012))), 0xc9a77c, .012); c.H.add(U(.02, ell((0, .215, .08), (.055, .035, .06)), ell((.03, .2, .12), (.03, .025, .04))), 0x7c4f35, .015)
    def zig(p):
        a = np.abs(p[..., 0]); v = p[..., 1] - a * .55; t = v * 11; base = felt(0xe8d6b4)(p); z = np.abs(((a * 30) % 1) - .5); out = base
        for y0, h, col in ((.30, .012, 0xb4553f), (.335, .02, 0x6f9088), (.42, .014, 0xb4553f), (.455, .01, 0x6f9088)): out = mix(out, H(col), ss(.002, -.002, np.abs(v - y0 - z * .022) - h * .6))
        return out * (.93 + .07 * np.sin(p[..., 1] * 700))[..., None]
    pon = lambda p: smax(smax(np.hypot(p[..., 0], p[..., 2] * 1.08) - .125 - .16 * np.clip((.575 - p[..., 1]) / .3, 0, 1.2), p[..., 1] - .575, .02) * .85, (.27 + np.abs(p[..., 0]) * .55 - p[..., 1]) * .87, .008)
    c.B.add(lambda p: smax(pon(p), -(pon(p - A(0, -.02, 0)) + .012), .006), zig); c.B.add(torus((0, .573, 0), .1, .02, 1, 1.1), 0xb4553f)
    fr = []
    for k in range(-7, 8): x = k * .028; y = .27 + abs(x) * .55; r = .125 + .16 * min(1.2, (.575 - y) / .3); z = math.sqrt(max(0, r * r - x * x)) / 1.08 - .006; fr += [cap((x, y, z), (x, y - .032, z + .004), .0075, .005), cap((x, y, -z), (x, y - .032, -z - .004), .0075, .005)]
    c.B.add(U(0, *fr), 0xe8d6b4); c.T.add(ell((0, .02, -.03), (.03, .04, .035)), 0xf0dcc0); return c

# ---------------------------------------------------------------- campeurs et pilote
WOOL = lambda p: H(0xfdf6ea) * (.93 + .1 * (noise(p, 40) - .5) + .06 * noise(p, 110))[..., None]
def wooly(c, top):
    """tête de mouton : boucles de laine tout autour du visage ; top = hauteur où elles s'arrêtent (sous un chapeau)"""
    c.skull(blush(c.fur, amt=.7)); c.muzzle((0, -.07, .195), (.075, .052, .05), 0xf7e6da); c.nose((0, -.05, .243), (.014, .01, .009), 0xd98a90)
    B = [ell((math.cos(a) * .245, math.sin(a) * .2 + .02, .045), (.062, .06, .06)) for a in np.linspace(-.75, math.pi + .75, 15) if math.sin(a) < top]; g = math.pi * (3 - math.sqrt(5))
    for k in range(60):
        ny = 1 - 2 * (k + .5) / 60; r = math.sqrt(1 - ny * ny); n = A(math.cos(k * g) * r, ny, math.sin(k * g) * r)
        if n[2] < .1 + .3 * max(0, ny) and -.75 < ny < (top if top < .5 else 1): B.append(ell(n * A(.25, .215, .215), (.068,) * 3))
    c.H.add(U(.014, *B), WOOL); c.H.tris = 4600; c.H.add(mir(cap((.24, .02, .0), (.345, -.035, .01), .042, .032, (0, .5))), zone(c.fur, 0xeeb4aa, lambda p: ss(.0, .012, p[..., 2])))
@spec
def laine():      # mouton : robe fleurie, chapeau de paille
    c = Ch(0xf3dfd2, bodyfur=0xfbf3e8, limb=0xe8cfc4, w=1.05); wooly(c, .4); W = WOOL
    straw(c, 0xe58a6c, True); F = fleurs(0xfbeccb, (0xee8e6e, 0xe87f86), leaf=0x88ab62); c.B.add(shell(c.b, .014, .3, .575), F); c.B.add(skirt(), F); c.B.add(ring(c.b, .025, .405, .015), 0xe58a6c); c.sleeves(.085, W, .022, None, .004); c.tail_ball(.045, W); return c
@spec
def koa():        # koala : chemise à feuillages
    c = Ch(0xa89a96, belly=0xe9e0da, w=1.05); c.skull(blush(c.fur, 0xe59a92, amt=.55)); c.nose((0, -.045, .238), (.036, .056, .03), 0x6e4a3a); ears(c.H, ell((.275, .115, -.02), (.122, .112, .055)), ell((.283, .115, .035), (.082, .076, .04)), c.fur, 0xf0d2cc)
    F = feuilles(0xfbf3dc, 0x4f9a5a, 0x86bf6c, s=.08, seed=4); V = lambda p: np.where(p[..., 2] > 0, np.clip((p[..., 1] - .47) * .7, -.01, .12) - np.abs(p[..., 0]), -1); c.B.add(lambda p: smax(shell(c.b, .018, .255, .57, .014)(p), V(p), .006), F)
    for y in (.44, .385, .33, .28): button(c.B, c.b, 0, y, 0xfffaf0, .026)
    c.sleeves(.105, F, .02, None, .014); c.tail_ball(.035, 0xe9e0da); return c
@spec
def brume():      # chatte grise : veste et jupe roses
    c = Ch(0x9a99ab, belly=0xe4e1ea, w=.98); wk = lambda p: ss(.004, .0015, np.minimum(np.abs(p[..., 1] + .06 + .12 * (np.abs(p[..., 0]) - .17)), np.abs(p[..., 1] + .088 - .1 * (np.abs(p[..., 0]) - .17)))) * ss(.155, .165, np.abs(p[..., 0])) * ss(.235, .225, np.abs(p[..., 0])) * .7 * (p[..., 2] > 0)
    c.skull(zone(blush(c.fur, 0xe5909c, amt=.6), 0x55546a, wk)); c.muzzle((0, -.075, .2), (.068, .048, .046), 0xb0afbf); c.nose((0, -.052, .246), (.016, .012, .01), 0xe58490); o, i = cat_ear(.145, .2, .345, .076, .018); ears(c.H, o, i, c.fur, 0xf2a7a4)
    P = felt(0xe9a1a4); V = lambda p: np.where(p[..., 2] > 0, np.clip((p[..., 1] - .5) * .8, .002, .12) - np.abs(p[..., 0]), -1); c.B.add(shell(c.b, .012, .4, .578), 0xfff6ec); c.B.add(skirt(.33, .175, .15, .215, .004), 0xc9666a); c.B.add(lambda p: smax(shell(c.b, .023, .3, .57, .012)(p), V(p), .008), P)
    for y in (.47, .41, .35): button(c.B, c.b, .018, y, 0xb9565c, .03)
    collar_round(c.B, c.b, 0xf2b7b6, .562, t=.032); c.sleeves(.192, P, .02, 0xd98a8f, .006); c.T.add(U(.02, cap((0, 0, 0), (.02, .02, -.12), .03, .028), cap((.02, .02, -.12), (.05, .15, -.19), .028, .026), cap((.05, .15, -.19), (.02, .24, -.17), .026, .02)), 0x9a99ab); return c
@spec
def mimie():      # souris : robe à carreaux bruns, petit nœud
    c = Ch(0xb4adb0, belly=0xf0e9e6, w=.94); c.skull(blush(c.fur, amt=.65)); c.H.add(cap((0, -.066, .18), (0, -.07, .25), .056, .03), 0xd5cecd, .05); c.nose((0, -.06, .282), (.017, .014, .012), 0x3a2e32); ears(c.H, ell((.215, .22, -.03), (.13, .128, .04)), ell((.218, .222, .012), (.092, .092, .03)), c.fur, 0xf0b2a8)
    G = gingham(0xa9764f, s=.05); c.B.add(shell(c.b, .014, .3, .5), G); c.B.add(shell(c.b, .012, .47, .578), 0xfff8ec); c.B.add(skirt(), G); collar_round(c.B, c.b, 0xfff8ec, .562, t=.024); bowtie(c.B, 0xb9574a, .535, .132, .85); c.sleeves(.085, felt(0xfff8ec), .02, None, .008)
    B = U(.012, mir(cap((.014, 0, 0), (.055, .018, 0), .012, .03, (0, .5))), ell((0, 0, .006), (.018, .02, .016))); c.H.add(off(B, (.075, .225, .05)), 0xc8604f); c.T.add(U(.01, cap((0, 0, 0), (.03, -.03, -.13), .014, .011), cap((.03, -.03, -.13), (.0, .06, -.22), .011, .007)), 0xe5b3aa); return c
@spec
def capucine():   # moutonne fleuriste : robe corail, couronne de fleurs
    c = Ch(0xf0d6cb, bodyfur=0xfbf3e8, limb=0xe8cfc4, w=1.05); wooly(c, .75); crown(c, [0xf4c65c, 0xfffaf0, 0xf08a86, 0xb79ad8])
    P = fleurs(0xf0967c, (0xfff6e6, 0xfbe08a), 0xf4c04e, 0xc96a52, s=.06); c.B.add(shell(c.b, .014, .3, .575), P); c.B.add(skirt(), P); c.sleeves(.09, P, .02, 0xfff8ec, .008); collar_round(c.B, c.b, 0xfff8ec, .56); c.apron(0xfff8ec, bib=.0, y0=.2, y1=.372, pocket=0x8fb878); c.tail_ball(.045, 0xfbf3e8); return c
@spec
def tissa():      # koala tisserande : grand gilet lilas, lunettes
    c = Ch(0xa7a3ab, belly=0xe9e4e8, w=1.05); c.skull(blush(c.fur, 0xe59aa0, amt=.55)); ears(c.H, ell((.275, .115, -.02), (.122, .112, .055)), ell((.283, .115, .035), (.082, .076, .04)), c.fur, 0xf0d6da); c.nose((0, -.05, 0), (.034, .05, .03), 0x4c4048)
    K = knit(0xa58cc0, .013); c.B.add(shell(c.b, .02, .3, .57), K); c.B.add(skirt(.34, .175, .15, .222, .004), stripes(0xf3e4c6, 0xc98f9c, .035)); c.B.add(shell(c.b, .028, .3, .335), ribs(0x937ab0)); c.B.add(torus((0, .56, .003), .116, .032, .85, 1.08), ribs(0x937ab0, .011, .1)); c.sleeves(.192, knit(0xa58cc0, .012, R=.06), .02, ribs(0x937ab0, R=.06))
    c.glasses(0xb5653f); c.tail_ball(.035, 0xe9e4e8); return c
@spec
def barnabe():    # blaireau colporteur : bonnet bleu, gilet à poches (planche 12)
    c = Ch(0x5d5e68, belly=0xe9e4da, limb=0x43434b, w=1.08); st = lambda p: ss(1.06, .94, np.abs(np.abs(p[..., 0]) - .1 - .1 * (p[..., 1] + .03)) / .052) * (p[..., 2] > -.12) * ss(-.13, -.1, p[..., 1])
    c.skull(blush(zone(zone(c.fur, 0xf6f1e8, lambda p: ss(-.02, .02, p[..., 2] + .02)), 0x3f3e45, st), x=.19, y=-.1, amt=.6)); c.muzzle((0, -.075, .205), (.08, .056, .06), 0xf9f5ee); c.nose((0, -.05, 0), (.03, .021, .016)); bear_ears(c, .225, .1, .05, 0xf6f1e8, felt(0x3f3e45))
    B = ribs(0x54729c, .02, .25); c.H.add(lambda p: smax(U(.03, SKULL, ell((0, .12, -.02), (.225, .165, .215)))(p) - .02, .11 - p[..., 1] - .12 * p[..., 2] * -.6, .015), B); c.H.add(lambda p: smax(SKULL(p) - .034, np.abs(p[..., 1] - .125 + .07 * p[..., 2] * -1) - .032, .012), ribs(0x47638b, .02, .25))
    c.B.add(shell(c.b, .012, .27, .578), 0xf3ead8); V = lambda p: np.where(p[..., 2] > 0, .003 + np.clip((p[..., 1] - .45) * .6, 0, .12) - np.abs(p[..., 0]), -1); G = felt(0xb58a4e); c.B.add(lambda p: smax(shell(c.b, .026, .25, .565, .006)(p), V(p), .008), G); c.B.add(lambda p: smax(c.b(p) - .03, np.abs(p[..., 0]) - .004, .003) + ((p[..., 2] < 0) | (p[..., 1] < .27) | (p[..., 1] > .45)), 0x5e4030)
    for x in (-1, 1):
        for y in (.3, .41): c.B.add(front(c.b, .04, min(x * .035, x * .105), max(x * .035, x * .105), y, y + .055, .008), 0xa67c43); c.B.add(front(c.b, .046, min(x * .033, x * .107), max(x * .033, x * .107), y + .042, y + .06, .005), 0x966e3a)
    c.sleeves(.192, felt(0xf3ead8), .015, 0xe6dac4); c.T.add(cap((0, 0, 0), (0, .01, -.09), .04, .026), 0x5d5e68); return c
@spec
def plume():      # caneton pilote : blouson, casquette d'aviateur
    c = Ch(0xf6d566, belly=0xfdeb9e, w=1.05); c.skull(blush(c.fur, 0xf09a5c, amt=.65)); c.H.add(U(.012, ell((0, -.06, .25), (.066, .02, .06)), ell((0, -.076, .24), (.05, .016, .046))), 0xf0923a, .008)
    N = felt(0x4c6490); c.H.add(lambda p: smax(U(.03, ell((0, .16, -.01), (.255, .085, .245)), ell((0, .11, 0), (.243, .06, .225)))(p), .1 - p[..., 1], .01), N); c.H.add(lambda p: smax(SKULL(p) - .016, np.abs(p[..., 1] - .115) - .018, .006), 0x2f3f60); c.H.add(lambda p: smax(ell((0, .088, .2), (.155, .018, .105))(p), .15 - p[..., 2], .01), 0x2f3f60); c.H.add(ell((0, .152, .24), (.03, .026, .012)), 0xf4cf66); c.H.add(mir(cap((.03, .152, .238), (.07, .162, .225), .009, .005)), 0xf4cf66)
    L = felt(0x8a5a3c, .1); c.B.add(shell(c.b, .024, .275, .57, .004), L); c.B.add(shell(c.b, .03, .262, .295, .004), ribs(0x6b432c)); c.B.add(lambda p: smax(c.b(p) - .029, np.abs(p[..., 0]) - .005, .003) + ((p[..., 2] < 0) | (p[..., 1] < .27) | (p[..., 1] > .55)), 0xe6cf8c); c.B.add(torus((0, .553, .003), .13, .04, 1, 1.05), lambda p: H(0xf6ead2) * (.86 + .2 * noise(p, 70))[..., None]); c.sleeves(.192, L, .022, ribs(0x6b432c, R=.06))
    c.G.L = [(cap((0, 0, 0), (0, -.13, 0), .076, .06), felt(0xf6d566), 0), (lambda p: smax(U(.012, *[cap((0, -.2, .0), (x, -.215, .1), .034, .021) for x in (-.042, 0, .042)])(p), -.235 - p[..., 1], .012), felt(0xf0923a), 0)]; c.T.add(cap((0, 0, 0), (0, .06, -.09), .05, .016), 0xf6d566); return c

# ---------------------------------------------------------------- surface, dépliage, peinture
def chunked(f, p, n=400000):
    s = p.reshape(-1, 3); return np.concatenate([f(s[i:i + n]) for i in range(0, len(s), n)]).reshape(p.shape[:-1])
def mesh(sdf, lo, hi, res):
    ax = [np.arange(lo[i], hi[i] + res, res) for i in range(3)]
    # grille grossière d'abord : on ne calcule finement que près de la surface
    c = 6; cx = [a[::c] for a in ax]; g = np.stack(np.meshgrid(*cx, indexing='ij'), -1); D = chunked(sdf, g); near = np.abs(D) < res * c * 1.8
    V = np.repeat(np.repeat(np.repeat(D, c, 0), c, 1), c, 2)[:len(ax[0]), :len(ax[1]), :len(ax[2])].copy(); M = np.repeat(np.repeat(np.repeat(near, c, 0), c, 1), c, 2)[:len(ax[0]), :len(ax[1]), :len(ax[2])]
    from scipy.ndimage import binary_dilation; M = binary_dilation(M, iterations=c); I = np.argwhere(M); P = np.stack([ax[k][I[:, k]] for k in range(3)], -1); V[M] = chunked(sdf, P); V[~M] = np.sign(V[~M]) * res * 3
    V = np.pad(V, 1, constant_values=res * 3); v, f, _, _ = marching_cubes(V, 0.); return (v - 1) * res + lo, f
def grad(sdf, p, e=.004): return np.stack([chunked(sdf, p + e * A(*d)) - chunked(sdf, p - e * A(*d)) for d in ((1, 0, 0), (0, 1, 0), (0, 0, 1))], -1)
def toB(v): return np.stack([v[:, 0], -v[:, 2], v[:, 1]], -1)
def fromB(v): return np.stack([v[:, 0], v[:, 2], -v[:, 1]], -1)

def build(cid, out):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); c = SPECS[cid](); print('…', cid, flush=True)
    pos = {'H': A(0, HY, 0), 'B': A(0, 0, 0), 'A': SHO, 'G': HIP, 'T': A(0, .27, -.135)}
    parts = [q for q in (c.H, c.B, c.A, c.G, c.T) if q is not None and q.L]
    def world(p):   # tout le personnage, pour l'ombre douce entre les pièces
        d = None
        for q in parts:
            for s in ((1, -1) if q.name in 'AG' else (1,)): w = p * A(s, 1, 1) - pos[q.name]; e = np.maximum(q.sdf(w), norm(np.maximum(0, np.maximum(q.lo - w, w - q.hi)))) ; d = e if d is None else np.minimum(d, e)
        return np.minimum(d, p[..., 1] + .01)
    def finish(name, sdf, lo, hi, res, tris):
        v, f = mesh(sdf, lo, hi, res); me = bpy.data.meshes.new(name); me.from_pydata(toB(v).tolist(), [], f.tolist()); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        if len(f) > tris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(f); bpy.ops.object.modifier_apply(modifier='d')
        return o
    def normals(o, sdf):
        me = o.data; v = fromB(np.array([x.co[:] for x in me.vertices])); n = grad(sdf, v); n /= np.maximum(1e-9, norm(n))[:, None]
        for p in me.polygons: p.use_smooth = True
        me.normals_split_custom_set_from_vertices(toB(n).tolist())
    objs = []
    for q in parts:
        o = finish(f'V{q.name}_{cid}', q.sdf, q.lo, q.hi, q.res, q.tris); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.006); bpy.ops.object.mode_set(mode='OBJECT')
        me = o.data; me.calc_loop_triangles(); vv = fromB(np.array([x.co[:] for x in me.vertices])); uvl = me.uv_layers.active.data; N = q.tex; PX = np.zeros((N, N, 3)); HIT = np.zeros((N, N), bool)
        for t in me.loop_triangles:
            uv = np.array([uvl[l].uv[:] for l in t.loops]) * N - .5; P3 = vv[list(t.vertices)]; x0, y0 = np.floor(uv.min(0)).astype(int); x1, y1 = np.ceil(uv.max(0)).astype(int); X, Y = np.meshgrid(np.arange(max(0, x0), min(N - 1, x1) + 1), np.arange(max(0, y0), min(N - 1, y1) + 1)); a, b, d = uv; den = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1])
            if abs(den) < 1e-9 or X.size == 0: continue
            l0 = ((b[1] - d[1]) * (X - d[0]) + (d[0] - b[0]) * (Y - d[1])) / den; l1 = ((d[1] - a[1]) * (X - d[0]) + (a[0] - d[0]) * (Y - d[1])) / den; l2 = 1 - l0 - l1; m = (l0 > -.02) & (l1 > -.02) & (l2 > -.02); PX[Y[m], X[m]] = l0[m][:, None] * P3[0] + l1[m][:, None] * P3[1] + l2[m][:, None] * P3[2]; HIT[Y[m], X[m]] = True
        p = PX[HIT]; n = grad(q.sdf, p); n /= np.maximum(1e-9, norm(n))[:, None]
        for _ in range(2): p = p - n * chunked(q.sdf, p)[:, None]   # recalé exactement sur la surface
        col = np.clip(q.color(p), 0, 1); ao = np.zeros(len(p)); W = p + pos[q.name]
        for h, w in ((.02, .4), (.05, .35), (.1, .25)): ao += w * np.clip(1 - chunked(world, W + n * h) / h, 0, 1)
        ao = np.clip(ao, 0, 1)[:, None]; col = col * (1 - .62 * ao) + col * col * A(.34, .22, .2) * ao * .5   # ombre chaude, jamais noire
        img = np.zeros((N, N, 3)); img[HIT] = col; ii = distance_transform_edt(~HIT, return_distances=False, return_indices=True); img = img[ii[0], ii[1]]
        im = bpy.data.images.new(o.name, N, N); im.pixels[:] = np.concatenate([img, np.ones((N, N, 1))], -1).ravel().tolist(); im.pack()
        mt = bpy.data.materials.new('peluche'); mt.use_nodes = True; tx = mt.node_tree.nodes.new('ShaderNodeTexImage'); tx.image = im; bs = mt.node_tree.nodes['Principled BSDF']; mt.node_tree.links.new(tx.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .92; me.materials.append(mt); normals(o, q.sdf); objs.append(o)
    H0 = objs[0]
    for name, f, lo, hi, res, tris, colr, rough, par in c.flat:
        o = finish(f'V{name}_{cid}', f, lo, hi, res, tris); normals(o, f); mt = bpy.data.materials.new('brillant'); mt.use_nodes = True; bs = mt.node_tree.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value = (*(H(colr) ** 2.2), 1); bs.inputs['Roughness'].default_value = rough; o.data.materials.append(mt); o.parent = H0; objs.append(o)
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=os.path.join(out, cid + '.glb'), export_format='GLB', export_image_format='WEBP', export_image_quality=74, export_apply=False)
    print('ok', cid, sum(len(o.data.polygons) for o in objs), flush=True)

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for i in sys.argv[2:] or SPECS: build(i, out)
