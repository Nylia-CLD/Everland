// @ts-nocheck — code géométrique écrit en JS simple
/* =====================================================================
   Petite Île à Deux — CRÉATURES AQUATIQUES REFAITES (creatures3d)
   Appelé au début de fishMesh() (props.ts). Tête vers +z, dos vers +y.
   Refaits : poulpe, méduse, écrevisse, anguille, axolotl, espadon (avec
   son rostre), poisson-globe (épines), poisson-lune (disque à grandes
   nageoires). Les autres poissons gardent realFish().
   ===================================================================== */
import * as THREE from 'three';
import { T3 as T, col, mat, vmat, mesh, rnd, noise3, lathe, deform, paint, mix, smooth, stem, bake } from './objets3d';
import { FISH } from '../core/data';

const C: Record<string, (look: any) => THREE.Group> = {};
function eye(g, r, x, y, z, pupilHorizontal?) {
  g.add(mesh(new T.Sphere(r, 14, 10), mat(0xfdf8ec, 0.25), x, y, z));
  const p = mesh(new T.Sphere(r * 0.62, 12, 8), mat(0x15110e, 0.15), x + Math.sign(x) * r * 0.45, y, z + r * 0.2);
  if (pupilHorizontal) p.scale.set(0.5, 0.55, 1.2);
  g.add(p);
  g.add(mesh(new T.Sphere(r * 0.18, 6, 5), mat(0xffffff, 0.1, { emissive: 0xffffff, emissiveIntensity: 0.6 }), x + Math.sign(x) * r * 0.8, y + r * 0.3, z + r * 0.35));
}
// tube de section variable le long d'une courbe : r(t)
function tube(pts, rad, seg, radial, painter?) {
  const curve = new T.Curve(pts.map((p) => new T.V3(p[0], p[1], p[2])));
  const geo = new T.Tube(curve, seg, 1, radial, false);
  const p = geo.attributes.position, v = new T.V3();
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / (radial + 1)) / seg; const c = curve.getPointAt(t);
    v.fromBufferAttribute(p, i).sub(c).multiplyScalar(rad(t)).add(c); p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  if (painter) paint(geo, (vv, a, h, i) => painter(Math.floor(i / (radial + 1)) / seg, vv));
  return geo;
}

// POULPE : manteau en goutte incliné vers l'arrière, yeux à pupille horizontale, 8 bras qui s'enroulent, ventouses
C.poulpe = function (look) {
  const g = new T.Group(), c1 = col(look.c), c2 = col(look.c2 ?? 0xffb4a8);
  const mant = lathe([[0.0, -0.02], [0.08, 0.0], [0.12, 0.06], [0.125, 0.13], [0.1, 0.2], [0.06, 0.25], [0, 0.265]], 32);
  deform(mant, (v) => { v.z -= Math.max(0, v.y - 0.05) * 0.45; const k = 1 + 0.03 * noise3(v.x * 18, v.y * 18, v.z * 18); v.x *= k; v.z *= k; });
  paint(mant, (v) => mix(mix(c1, col(0xa83a30), smooth(0.3, 0.9, noise3(v.x * 30, v.y * 30, v.z * 30)) * 0.5), c2, smooth(0.04, -0.02, v.y) * 0.5));
  const m = mesh(mant, vmat(0.4)); m.position.y = 0.06; g.add(m);
  for (const s of [-1, 1]) eye(g, 0.028, s * 0.085, 0.11, 0.06, true);
  const R = rnd(5), sk = mat(0xffd8cc, 0.5), sg = new T.Sphere(0.006, 6, 4);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.2, ca = Math.cos(a), sa = Math.sin(a), curl = 0.6 + R() * 0.6;
    const pts = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6, r = 0.05 + t * 0.2, y = 0.04 - t * 0.06 + Math.max(0, t - 0.6) * curl * 0.15; pts.push([ca * r, y, sa * r]); }
    const geo = tube(pts, (t) => 0.03 * (1 - t * 0.85), 24, 8, (t, v) => mix(c1, c2, v.y < 0.0 ? 0.7 : 0.15));
    g.add(mesh(geo, vmat(0.45)));
    for (let i = 1; i < 6; i++) { const t = i / 6, r = 0.05 + t * 0.2; g.add(mesh(sg, sk, ca * r, 0.04 - t * 0.06 - 0.03 * (1 - t * 0.85) * 0.8, sa * r)); }
  }
  return g;
};
// MÉDUSE : cloche translucide festonnée, bras buccaux roses ondulés, longs filaments
C.meduse = function (look) {
  const g = new T.Group();
  const bell = lathe([[0, 0.17], [0.07, 0.165], [0.12, 0.14], [0.15, 0.09], [0.155, 0.05], [0.14, 0.04], [0.1, 0.06], [0, 0.07]], 48);
  deform(bell, (v, a, h) => { if (h < 0.07) { v.y += 0.012 * Math.abs(Math.sin(a * 8)); } });
  paint(bell, (v, a, h) => mix(col(look.c ?? 0xe8c8ff), col(0xffffff), smooth(0.1, 0.17, h) * 0.5 + 0.2 * Math.abs(Math.sin(a * 8))));
  g.add(mesh(bell, mat(0xffffff, 0.15, { vertexColors: true, transparent: true, opacity: 0.6, side: 2, emissive: 0x8a6ac8, emissiveIntensity: 0.25 })));
  // 4 gonades en trèfle visibles par transparence
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const t = mesh(new T.Torus(0.025, 0.008, 6, 14), mat(0xff9ad0, 0.4, { emissive: 0xff6ab0, emissiveIntensity: 0.3 }), Math.cos(a) * 0.04, 0.1, Math.sin(a) * 0.04); t.rotation.x = Math.PI / 2; g.add(t); }
  const R = rnd(3);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + 0.4, pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([Math.cos(a) * 0.03 + Math.sin(t * 9 + k) * 0.025, 0.06 - t * 0.28, Math.sin(a) * 0.03 + Math.cos(t * 7 + k) * 0.02]); }
    g.add(mesh(tube(pts, (t) => 0.016 * (1 - t * 0.6), 32, 6), mat(0xffb0d8, 0.4, { transparent: true, opacity: 0.85, emissive: 0xff70b0, emissiveIntensity: 0.25 })));
  }
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2, pts = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push([Math.cos(a) * 0.14 * (1 - t * 0.3) + Math.sin(t * 6 + k) * 0.01, 0.045 - t * (0.3 + R() * 0.04), Math.sin(a) * 0.14 * (1 - t * 0.3)]); }
    g.add(mesh(tube(pts, () => 0.0028, 20, 4), mat(0xffffff, 0.3, { transparent: true, opacity: 0.7 })));
  }
  g.position.y = 0.12; const w = new T.Group(); w.add(g); return w;
};
// ÉCREVISSE : céphalothorax, abdomen segmenté recourbé et éventail caudal, grosses pinces, antennes, pattes
C.ecrevisse = function (look) {
  const g = new T.Group(), sh = mat(look.c ?? 0xd8483a, 0.35), sh2 = mat(0xa8302a, 0.45), belly = mat(look.c2 ?? 0xff9a7a, 0.5);
  const cara = mesh(new T.Sphere(0.05, 20, 14), sh, 0, 0.05, 0.05); cara.scale.set(0.85, 0.75, 1.6); g.add(cara);
  const rost = mesh(new T.Cone(0.015, 0.05, 8), sh2, 0, 0.055, 0.14); rost.rotation.x = Math.PI / 2; g.add(rost);
  for (let i = 0; i < 6; i++) { const t = i / 6; const s = mesh(new T.Sphere(0.045 * (1 - t * 0.35), 16, 10), i % 2 ? sh : sh2, 0, 0.05 - t * t * 0.04, -0.03 - i * 0.035); s.scale.set(0.95, 0.6, 0.55); g.add(s); }
  for (let k = -2; k <= 2; k++) { const f = mesh(new T.Sphere(0.022, 10, 6), sh, k * 0.017, 0.012, -0.26 - Math.abs(k) * 0.005); f.scale.set(0.7, 0.18, 1.4); f.rotation.y = k * 0.35; g.add(f); }
  for (const s of [-1, 1]) {
    stem(g, [[s * 0.03, 0.04, 0.09], [s * 0.07, 0.04, 0.13], [s * 0.07, 0.04, 0.18]], 0.012, look.c ?? 0xd8483a, 0.4);
    const claw = mesh(new T.Sphere(0.03, 14, 10), sh, s * 0.072, 0.04, 0.22); claw.scale.set(0.8, 0.55, 1.5); g.add(claw);
    const fin = mesh(new T.Cone(0.012, 0.06, 8), sh2, s * 0.06, 0.04, 0.27); fin.rotation.x = Math.PI / 2; g.add(fin);
    const fin2 = mesh(new T.Cone(0.01, 0.055, 8), sh2, s * 0.084, 0.04, 0.265); fin2.rotation.x = Math.PI / 2; fin2.rotation.z = s * 0.15; g.add(fin2);
    stem(g, [[s * 0.012, 0.06, 0.13], [s * 0.05, 0.1, 0.22], [s * 0.1, 0.09, 0.32]], 0.0022, 0xa8302a, 0.5);
    for (let k = 0; k < 4; k++) stem(g, [[s * 0.035, 0.03, 0.07 - k * 0.025], [s * 0.07, 0.03, 0.06 - k * 0.028], [s * 0.085, 0.0, 0.05 - k * 0.03]], 0.004, look.c ?? 0xd8483a, 0.45);
    eye(g, 0.01, s * 0.022, 0.085, 0.115);
  }
  g.add(mesh(new T.Box(0.06, 0.01, 0.18), belly, 0, 0.022, 0.02));
  return g;
};
// ANGUILLE : longue ondulation, nageoire continue, tête pointue, dos olive et ventre jaunâtre
C.anguille = function (look) {
  const g = new T.Group(), pts = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([Math.sin(t * Math.PI * 2.2) * 0.06 * t, 0.04, 0.3 - t * 0.62]); }
  const body = tube(pts, (t) => 0.026 * Math.min(1, t * 6 + 0.35) * (1 - Math.pow(t, 3) * 0.85), 60, 12, (t, v) => mix(col(look.c ?? 0x4a5a3a), col(look.c2 ?? 0x9aa070), smooth(0.045, 0.025, v.y)));
  g.add(mesh(body, vmat(0.3)));
  const fin = []; for (let i = 2; i <= 10; i++) { const t = i / 10; fin.push([pts[i][0], 0.068 - t * 0.01, pts[i][2]]); }
  g.add(mesh(tube(fin, (t) => 0.006 * (1 - t * 0.5), 40, 4), mat(0x6a7a4a, 0.5)));
  for (const s of [-1, 1]) { eye(g, 0.007, s * 0.016, 0.052, 0.27); const pec = mesh(new T.Sphere(0.012, 8, 6), mat(0x6a7a4a, 0.5), s * 0.026, 0.04, 0.22); pec.scale.set(0.3, 1, 1.2); g.add(pec); }
  return g;
};
// AXOLOTL : corps rose dodu, tête large au sourire, 3 paires de branchies plumeuses, 4 pattes, queue en nageoire
C.axolotl = function (look) {
  const g = new T.Group(), pink = look.c ?? 0xffb0c8;
  const body = lathe([[0, -0.16], [0.02, -0.12], [0.035, -0.05], [0.042, 0.02], [0.04, 0.06], [0, 0.065]], 24);
  deform(body, (v) => { const z = v.y; v.y = v.z * 0.85; v.z = z; });
  paint(body, (v) => mix(col(pink), col(0xffe4ec), smooth(0.0, -0.03, v.y) * 0.8));
  g.add(mesh(body, vmat(0.45), 0, 0.045, 0));
  const head = mesh(new T.Sphere(0.05, 20, 14), mat(pink, 0.45), 0, 0.05, 0.095); head.scale.set(1.25, 0.8, 1); g.add(head);
  const tail = mesh(new T.Sphere(0.05, 16, 10), mat(0xffd0de, 0.4, { transparent: true, opacity: 0.85 }), 0, 0.05, -0.15); tail.scale.set(0.12, 0.7, 1.6); g.add(tail);
  for (const s of [-1, 1]) {
    eye(g, 0.008, s * 0.045, 0.07, 0.125);
    for (let k = 0; k < 3; k++) {
      const base = [s * 0.055, 0.075 - k * 0.012, 0.07 - k * 0.012];
      const tip = [s * (0.1 + k * 0.005), 0.11 - k * 0.025, 0.05 - k * 0.03];
      stem(g, [base, [(base[0] + tip[0]) / 2, (base[1] + tip[1]) / 2 + 0.01, (base[2] + tip[2]) / 2], tip], 0.0045, 0xe0507a, 0.5);
      for (let f = 1; f < 6; f++) { const u = f / 6; const p = [base[0] + (tip[0] - base[0]) * u, base[1] + (tip[1] - base[1]) * u + 0.006, base[2] + (tip[2] - base[2]) * u]; const fr = mesh(new T.Sphere(0.006, 6, 4), mat(0xff6a9a, 0.5), p[0], p[1], p[2]); fr.scale.set(1, 1.8, 0.6); g.add(fr); }
    }
    for (const z of [0.05, -0.07]) { stem(g, [[s * 0.035, 0.035, z], [s * 0.06, 0.015, z + 0.01], [s * 0.07, 0.0, z + 0.02]], 0.007, pink, 0.5); for (let d = -1; d <= 1; d++) g.add(mesh(new T.Sphere(0.004, 6, 4), mat(pink, 0.5), s * 0.074 + d * 0.005, 0.0, z + 0.025)); }
  }
  const smile = mesh(new T.Torus(0.025, 0.0025, 6, 16, Math.PI * 0.7), mat(0xb0405a, 0.5), 0, 0.045, 0.142); smile.rotation.set(0, 0, Math.PI + Math.PI * 0.15); g.add(smile);
  return g;
};
// POISSON-GLOBE : boule jaune tachetée hérissée d'épines, petites nageoires, gros yeux
C.globe = function (look) {
  const g = new T.Group();
  const geo = new T.Sphere(0.12, 32, 24);
  paint(geo, (v) => { const n = noise3(v.x * 40, v.y * 40, v.z * 40); return mix(mix(col(look.c ?? 0xe8c860), col(look.c2 ?? 0xfff6dc), smooth(0.0, -0.06, v.y)), col(look.c3 ?? 0x8a6a3a), n > 0.55 && v.y > -0.02 ? 0.8 : 0); });
  g.add(mesh(geo, vmat(0.4), 0, 0.12, 0));
  const R = rnd(9), sp = mat(0xf2e6c0, 0.5), cg = new T.Cone(0.008, 0.035, 5);
  for (let i = 0; i < 90; i++) {
    const u = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - u * u), d = new T.V3(s * Math.cos(a), u, s * Math.sin(a));
    if (d.z > 0.75) continue;
    const c = mesh(cg, sp, d.x * 0.125, 0.12 + d.y * 0.125, d.z * 0.125); c.quaternion.setFromUnitVectors(new T.V3(0, 1, 0), d); g.add(c);
  }
  for (const s of [-1, 1]) { eye(g, 0.028, s * 0.07, 0.17, 0.085); const f = mesh(new T.Sphere(0.03, 10, 8), mat(0xf0d070, 0.4, { transparent: true, opacity: 0.85 }), s * 0.12, 0.1, 0.02); f.scale.set(0.2, 0.8, 1); g.add(f); }
  const tail = mesh(new T.Sphere(0.04, 10, 8), mat(0xf0d070, 0.4), 0, 0.12, -0.14); tail.scale.set(0.2, 1, 0.7); g.add(tail);
  g.add(mesh(new T.Torus(0.012, 0.005, 6, 12), mat(0xd08a5a, 0.4), 0, 0.105, 0.12));
  return g;
};
// POISSON-LUNE (môle) : disque haut et plat, grande dorsale et anale, queue tronquée festonnée
function sunfish(look) {
  const g = new T.Group();
  const geo = new T.Sphere(0.2, 36, 24);
  deform(geo, (v) => { v.x *= 0.28; v.y *= 1.05; v.z *= 1.0; if (v.z < -0.12) v.z = -0.12 - (v.z + 0.12) * 0.2; });
  paint(geo, (v) => mix(mix(col(look.c ?? 0x8aa0b8), col(look.c2 ?? 0xe4ecf2), smooth(0.05, -0.12, v.y)), col(0xffffff), smooth(0.7, 1, noise3(v.x * 30, v.y * 30, v.z * 30)) * 0.3));
  g.add(mesh(geo, vmat(0.55), 0, 0.22, 0));
  const fm = mat(look.c ?? 0x8aa0b8, 0.5);
  for (const s of [1, -1]) { const f = new T.Sphere(0.1, 14, 10); const m = mesh(f, fm, 0, 0.22 + s * 0.3, -0.05); m.scale.set(0.12, 1.05, 0.85); m.rotation.x = s * 0.3; g.add(m); }
  for (let k = -3; k <= 3; k++) { const b = mesh(new T.Sphere(0.03, 8, 6), fm, 0, 0.22 + k * 0.05, -0.135); b.scale.set(0.25, 1, 0.9); g.add(b); }
  for (const s of [-1, 1]) { eye(g, 0.018, s * 0.05, 0.27, 0.13); const p = mesh(new T.Sphere(0.03, 8, 6), fm, s * 0.06, 0.2, 0.06); p.scale.set(0.2, 0.9, 0.6); g.add(p); }
  g.add(mesh(new T.Torus(0.012, 0.005, 6, 12), mat(0x5a6a7a, 0.5), 0, 0.2, 0.2));
  g.position.y = -0.1; const w = new T.Group(); w.add(g); return w;
}
/** lampris (poisson-lune royal) : corps ovale très aplati, bleu acier rosé à pois blancs, nageoires rouge vif (22/12 : avant, même nom et même modèle que le poisson-lune) */
function lampris(look) {
  const g = new T.Group();
  const geo = new T.Sphere(0.2, 36, 24);
  deform(geo, (v) => { v.x *= 0.3; v.y *= 0.78; v.z *= 1.05; });
  paint(geo, (v) => {
    const base = mix(col(0x6a7aa8), col(0xd88a98), smooth(0.08, -0.12, v.y));
    const spot = smooth(0.62, 0.8, noise3(v.x * 40, v.y * 40, v.z * 40));
    return mix(base, col(0xf4f4f8), spot * 0.9);
  });
  g.add(mesh(geo, vmat(0.45), 0, 0.22, 0));
  const red = mat(0xd83a3a, 0.45);
  // haute dorsale en faux, anale, pectorales, queue en fourche
  const dor = mesh(new T.Cone(0.09, 0.26, 3), red, 0, 0.42, 0.06); dor.scale.set(0.12, 1, 1); dor.rotation.x = -0.5; g.add(dor);
  const an = mesh(new T.Cone(0.06, 0.14, 3), red, 0, 0.05, -0.04); an.scale.set(0.12, 1, 1); an.rotation.x = Math.PI + 0.4; g.add(an);
  for (const s of [-1, 1]) { const pc = mesh(new T.Sphere(0.06, 10, 8), red, s * 0.06, 0.2, 0.04); pc.scale.set(0.15, 0.5, 1.3); pc.rotation.y = s * 0.4; g.add(pc); }
  for (const s of [-1, 1]) { const t = mesh(new T.Cone(0.05, 0.16, 3), red, 0, 0.22 + s * 0.06, -0.25); t.scale.set(0.12, 1, 1); t.rotation.x = -Math.PI / 2 + s * 0.6; g.add(t); }
  for (const s of [-1, 1]) eye(g, 0.022, s * 0.055, 0.25, 0.14);
  g.add(mesh(new T.Torus(0.01, 0.004, 6, 12), mat(0xa85a6a, 0.5), 0, 0.19, 0.205));
  g.position.y = -0.1; const w = new T.Group(); w.add(g); return w;
}
C.poissonlune = sunfish; C.lune = lampris;

/** Créature refaite (id via look.id, sinon par sa couleur dans FISH), ou null. */
export function creatureMesh(look: any, size = 1, realFish?: (look: any, sh: string) => THREE.Object3D): THREE.Group | null {
  let id = look.id;
  if (!id || !FISH.some((f) => f.id === id)) id = FISH.find((f) => f.look && f.look.c === look.c && f.look.shape === look.shape)?.id;
  if (!id && look.shape === 'octo') id = 'poulpe';
  if (!id && look.shape === 'jelly') id = 'meduse';
  if (id === 'espadon' && realFish) { // espadon : poisson long + rostre en épée + haute dorsale
    const g = new THREE.Group(); const f = realFish(look, 'long'); g.add(f);
    const b = new THREE.Box3().setFromObject(f); const z = b.max.z, y = (b.min.y + b.max.y) / 2 + (b.max.y - b.min.y) * 0.08, L = (b.max.z - b.min.z);
    const sw = mesh(new T.Cone(0.012, L * 0.55, 10), mat(0x2a3a5a, 0.35), 0, y, z + L * 0.25); sw.rotation.x = Math.PI / 2; sw.scale.set(1, 1, 0.45); g.add(sw);
    const d = mesh(new T.Cone(L * 0.1, L * 0.3, 3), mat(0x2a3a5a, 0.4), 0, b.max.y + L * 0.1, b.max.z - L * 0.35); d.scale.set(0.12, 1, 1); d.rotation.x = -0.35; g.add(d);
    g.scale.setScalar(0.7 + size * 0.25); return g;
  }
  if (!id || !C[id]) return null;
  try { const g = bake(C[id](look)); g.scale.setScalar(0.7 + size * 0.25); g.userData.creature3d = id; return g; }
  catch (e) { console.error('[creatures3d] ' + id, e); return null; }
}
