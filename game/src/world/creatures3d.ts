// @ts-nocheck — code géométrique écrit en JS simple
/* =====================================================================
   Petite Île à Deux — CRÉATURES AQUATIQUES REFAITES (creatures3d)
   Appelé au début de fishMesh() (props.ts). Tête vers +z, dos vers +y.
   Ici : la méduse. Les poissons sont dans poissons3d.ts, le reste de la
   faune marine dans marins3d.ts.
   ===================================================================== */
import * as THREE from 'three';
import { T3 as T, col, mat, vmat, mesh, rnd, noise3, lathe, deform, paint, mix, smooth, stem, bake } from './objets3d';
import { marinMesh } from './marins3d';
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
/** Créature refaite (id via look.id, sinon par sa couleur dans FISH), ou null. */
export function creatureMesh(look: any, size = 1, realFish?: (look: any, sh: string) => THREE.Object3D): THREE.Group | null {
  let id = look.id;
  if (!id || !FISH.some((f) => f.id === id)) id = FISH.find((f) => f.look && f.look.c === look.c && f.look.shape === look.shape)?.id;
  if (!id && look.shape === 'octo') id = 'poulpe';
  if (!id && look.shape === 'jelly') id = 'meduse';
  { const m = id && marinMesh(id); if (m) { m.scale.setScalar(0.7 + size * 0.25); m.userData.creature3d = id; return m; } } // refaits (marins3d.ts)
  if (!id || !C[id]) return null;
  try { const g = bake(C[id](look)); g.scale.setScalar(0.7 + size * 0.25); g.userData.creature3d = id; return g; }
  catch (e) { console.error('[creatures3d] ' + id, e); return null; }
}
