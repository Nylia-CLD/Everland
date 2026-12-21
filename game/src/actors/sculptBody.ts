import * as THREE from 'three';
import { SDF, smin, smax, ellipsoid, cone, sdfMesh, noise3 } from '../world/sdf';
import type { Species } from '../core/data';

// Personnages sculptés d'une pièce par partie (tête, buste, bras, jambes) : oreilles, museau, taches et ventre fondus
// dans la même surface et colorés par zones → plus de morceaux qui dépassent ou qui flottent.
// Repères identiques à l'ancien modèle (tête : ellipsoïde 0.37 × 0.33 × 0.34 centré sur le cou).

const C = (h: number) => new THREE.Color(h);
const cache = new Map<string, any>();
export const HR = { a: 0.37, b: 0.33, c: 0.34 };

/** aplatit une forme selon un axe (z) autour d'un centre */
const flatZ = (f: SDF, zc: number, k: number): SDF => (x, y, z) => f(x, y, zc + (z - zc) / k) * Math.min(1, k * 1.2);
const dot2 = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => Math.hypot((x - cx) / rx, (y - cy) / ry);
const soft = (d: number, w = 0.12) => Math.max(0, Math.min(1, (1 - d) / w));
const mixC = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));

type Zone = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => THREE.Color | null;

/** tête complète d'une espèce : forme + couleurs par zones */
export function headSDF(sp: Species) {
  const base = ellipsoid(0, 0, 0, HR.a, HR.b, HR.c);
  const parts: { f: SDF; k: number }[] = [];
  const ears: { f: SDF; inner: (x: number, y: number, z: number) => number; side: number }[] = [];
  const add = (f: SDF, k = 0.05) => parts.push({ f, k });
  const e = sp.ear, x = sp.extra;
  for (const s of [-1, 1]) {
    let f: SDF | null = null, inner: (x: number, y: number, z: number) => number = () => 0;
    if (e === 'round' && sp.id === 'otter') { f = flatZ(ellipsoid(s * 0.31, 0.14, -0.04, 0.065, 0.06, 0.06), -0.04, 0.6); inner = () => 0; }
    else if (e === 'round') { f = flatZ(ellipsoid(s * 0.25, 0.24, -0.03, 0.105, 0.1, 0.1), -0.03, 0.55); inner = (px, py, pz) => (pz > -0.01 ? soft(dot2(px, py, s * 0.25, 0.245, 0.065, 0.062)) : 0); }
    if (e === 'cat') { f = flatZ(cone(s * 0.18, 0.2, -0.02, s * 0.27, 0.45, -0.04, 0.105, 0.02), -0.03, 0.5); inner = (px, py, pz) => { if (pz < -0.02) return 0; const t = (py - 0.24) / 0.17; if (t < 0 || t > 1) return 0; const cx = s * (0.19 + 0.08 * t); return soft(Math.abs(px - cx) / (0.06 * (1 - t) + 0.008), 0.25); }; }
    if (e === 'bunny') { f = flatZ(ellipsoid(s * 0.12, 0.47, -0.03, 0.075, 0.22, 0.075), -0.03, 0.6); inner = (px, py, pz) => (pz > -0.02 ? soft(dot2(px, py, s * 0.12, 0.48, 0.042, 0.16)) : 0); }
    if (e === 'floppy' && x !== 'fawn') { f = flatZ(cone(s * 0.3, 0.17, -0.02, s * 0.4, -0.08, 0.0, 0.065, 0.085), -0.01, 0.55); }
    if (e === 'floppy' && x === 'fawn') { f = flatZ(cone(s * 0.22, 0.2, -0.02, s * 0.44, 0.3, -0.04, 0.06, 0.05), -0.03, 0.45); inner = (px, py, pz) => (pz > -0.03 ? soft(dot2(px, py, s * 0.36, 0.27, 0.07, 0.035)) : 0); }
    if (e === 'koala') { f = flatZ(ellipsoid(s * 0.32, 0.16, -0.03, 0.15, 0.14, 0.14), -0.03, 0.5); inner = (px, py, pz) => (pz > -0.01 ? soft(dot2(px, py, s * 0.32, 0.16, 0.1, 0.09)) : 0); }
    if (e === 'mouse') { f = flatZ(ellipsoid(s * 0.28, 0.27, -0.04, 0.16, 0.16, 0.16), -0.04, 0.35); inner = (px, py, pz) => (pz > -0.03 ? soft(dot2(px, py, s * 0.28, 0.27, 0.11, 0.11)) : 0); }
    if (e === 'pig') { f = flatZ(cone(s * 0.18, 0.22, 0.0, s * 0.3, 0.38, 0.1, 0.085, 0.02), 0.03, 0.45); inner = (px, py, pz) => (pz > 0.04 ? soft(dot2(px, py, s * 0.24, 0.3, 0.05, 0.06), 0.3) : 0); }
    if (f) { add(f, 0.04); ears.push({ f, inner, side: s }); }
  }
  // museau / groin / bec de dauphin
  const muzzleF = sp.muzzle || x === 'pig' || x === 'dolphin' || x === 'koala' || sp.id === 'otter';
  let muz: SDF | null = null;
  if (x === 'pig') muz = ellipsoid(0, -0.085, 0.355, 0.1, 0.075, 0.075);
  else if (x === 'dolphin') muz = ellipsoid(0, -0.11, 0.3, 0.12, 0.07, 0.11);
  else if (sp.id === 'otter') muz = ellipsoid(0, -0.11, 0.3, 0.16, 0.09, 0.08);
  else if (muzzleF) muz = ellipsoid(0, -0.11, 0.27, 0.12, 0.08, 0.075);
  if (muz) add(muz, 0.06);
  // extras sculptés
  const extraF: SDF[] = [];
  if (x === 'frog') for (const s of [-1, 1]) extraF.push(ellipsoid(s * 0.17, 0.24, 0.05, 0.11, 0.1, 0.1));
  if (x === 'wool') { for (let k = 0; k < 11; k++) { const a = (k / 10) * Math.PI; extraF.push(ellipsoid(Math.cos(a) * 0.3, 0.16 + Math.sin(a) * 0.17, -0.04 + Math.sin(a) * 0.06, 0.1, 0.09, 0.1)); } for (let k = 0; k < 5; k++) extraF.push(ellipsoid((k - 2) * 0.1, 0.3, -0.18 + Math.abs(k - 2) * 0.02, 0.1, 0.09, 0.1)); }
  if (x === 'gills') for (const s of [-1, 1]) for (let k = 0; k < 3; k++) extraF.push(cone(s * 0.3, (k - 1) * 0.11, -0.03, s * 0.47, (k - 1) * 0.19 + 0.02, -0.05, 0.03, 0.045));
  if (x === 'spines') for (let k = 0; k < 26; k++) { const a = -0.3 + (k % 13) / 12 * (Math.PI + 0.6), r = k < 13 ? 0.0 : 0.12; const dx = Math.cos(a), dy = Math.sin(a); const bx = dx * 0.28, by = 0.02 + dy * 0.25 - r * 0.5; extraF.push(cone(bx, by, -0.12 - r, bx * 1.35, by * 1.3 + 0.02, -0.32 - r, 0.07, 0.01)); }
  if (x === 'dolphin') extraF.push(flatZ(cone(0, 0.26, -0.05, 0, 0.44, -0.16, 0.08, 0.015), -0.08, 0.45));
  if (x === 'fawn') for (const s of [-1, 1]) extraF.push(ellipsoid(s * 0.1, 0.31, 0.02, 0.035, 0.03, 0.035));
  const f: SDF = (px, py, pz) => { let d = base(px, py, pz); for (const p of parts) d = smin(d, p.f(px, py, pz), p.k); for (const q of extraF) d = smin(d, q(px, py, pz), x === 'spines' ? 0.015 : x === 'wool' ? 0.018 : 0.035); return d; };

  // couleurs
  const fur = C(x === 'wool' ? 0xeedcc8 : sp.fur), belly = C(sp.belly), earIn = C(sp.earIn ?? sp.belly), muzC = C(sp.muzzle ?? (x === 'pig' ? 0xffa8b0 : sp.fur)), black = C(0x26242a);
  const zone: Zone = (px, py, pz, nx, ny, nz) => {
    // oreilles : intérieur suivant exactement la forme de l'oreille
    for (const E of ears) if (E.f(px, py, pz) < 0.012) { const t = E.inner(px, py, pz); if (x === 'panda' || x === 'badger') return black.clone(); const out = sp.id === 'fawn' || e === 'floppy' ? fur.clone().multiplyScalar(0.82) : fur.clone(); if (sp.id === 'fox') { const tip = Math.max(0, (py - 0.38) / 0.07); return mixC(mixC(out, earIn, t), black, tip); } return mixC(out, earIn, t); }
    if (muz && muz(px, py, pz) < 0.015) { if (x === 'pig') { const nos = Math.min(dot2(px, py, -0.032, -0.085, 0.016, 0.024), dot2(px, py, 0.032, -0.085, 0.016, 0.024)); return pz > 0.39 && nos < 1 ? C(0xb85060) : C(0xffa8b0).multiplyScalar(pz > 0.39 ? 1.02 : 0.96); } if (x === 'dolphin') return pz > 0.25 && py < -0.12 ? belly.clone() : fur.clone(); const base0 = sp.id === 'otter' ? C(sp.belly) : muzC.clone(); if (['kitten', 'fox', 'otter', 'mouse', 'redpanda'].includes(sp.id) && pz > 0.2) for (const s of [-1, 1]) for (const [wx, wy] of [[0.07, -0.1], [0.085, -0.125], [0.06, -0.13]]) if (Math.hypot(px - s * wx, py - wy) < 0.008) return C(0x6a5048); return base0; }
    for (const q of extraF) if (q(px, py, pz) < 0.012) { if (x === 'wool') return C(0xfffaf2).multiplyScalar(0.92 + 0.08 * noise3(px * 30, py * 30, pz * 30)); if (x === 'gills') return C(0xf0608e); if (x === 'spines') return C(0x7a5a44).multiplyScalar(0.85 + 0.15 * ny); if (x === 'fawn') return C(0xecd2aa); break; }
    // taches et masques sur le visage
    if (x === 'panda') for (const s of [-1, 1]) { const ax = (px - s * 0.135) * Math.cos(s * 0.45) + (py + 0.045) * Math.sin(s * 0.45), ay = -(px - s * 0.135) * Math.sin(s * 0.45) + (py + 0.045) * Math.cos(s * 0.45); const t = soft(Math.hypot(ax / 0.07, ay / 0.095), 0.2); if (pz > 0.1 && t > 0) return mixC(fur, black, t * 1.6); }
    if (x === 'penguin') { const face = pz > 0.02 && Math.hypot(px / 0.27, (py + 0.04) / 0.24) < 1 && !(Math.abs(px) < 0.06 && py > 0.1); return face ? C(0xfafaf8) : fur.clone(); }
    if (x === 'badger') { if (Math.abs(px) < 0.06 + Math.max(0, -py) * 0.1 && pz > -0.1) return C(0xf4f0ea); for (const s of [-1, 1]) if (pz > 0.05 && Math.hypot((px - s * 0.2) / 0.08, (py + 0.08) / 0.12) < 1) return C(0xf4f0ea); return black.clone().lerp(fur, 0.4); }
    if (sp.id === 'redpanda') { for (const s of [-1, 1]) { if (pz > 0.1 && Math.hypot((px - s * 0.14) / 0.05, (py - 0.06) / 0.03) < 1) return C(0xfaf4ec); if (pz > 0.05 && Math.hypot((px - s * 0.22) / 0.08, (py + 0.09) / 0.09) < 1) return C(0xfaf4ec); } }
    if (sp.id === 'fox' && pz > 0.05) for (const s of [-1, 1]) if (Math.hypot((px - s * 0.17) / 0.12, (py + 0.12) / 0.09) < 1) return C(0xfff4e6);
    if (sp.id === 'hedgehog' && pz < -0.05) return C(0x9a7a5e);
    if (x === 'frog' && pz > 0.1 && py < -0.1) return belly.clone();
    return fur.clone();
  };
  return { f, zone };
}

const shade = (f: SDF, zone: Zone) => (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
  const c = zone(x, y, z, nx, ny, nz) ?? new THREE.Color(1, 1, 1); const ao = Math.max(0, Math.min(1, f(x + nx * 0.05, y + ny * 0.05, z + nz * 0.05) / 0.05));
  return c.multiplyScalar(0.8 + 0.2 * ao);
};

export function headGeo(sp: Species) {
  const k = 'h:' + sp.id; if (cache.has(k)) return cache.get(k) as { geo: THREE.BufferGeometry; f: SDF };
  const { f, zone } = headSDF(sp); const geo = sdfMesh(f, [-0.62, -0.42, -0.6], [0.62, 0.74, 0.5], 0.016, shade(f, zone));
  const r = { geo, f }; cache.set(k, r); return r;
}

/** buste (repère du corps) : ventre et motifs colorés dans la surface */
export function torsoSDF(sp: Species): SDF {
  const t = ellipsoid(0, 0.255, 0, 0.215, 0.23, 0.19); const neck = ellipsoid(0, 0.44, 0, 0.1, 0.06, 0.09);
  const shell = sp.extra === 'shell' ? ellipsoid(0, 0.29, -0.1, 0.26, 0.27, 0.17) : null;
  return (x, y, z) => { let d = smin(t(x, y, z), neck(x, y, z), 0.05); if (shell) d = smin(d, shell(x, y, z), 0.03); return d; };
}
export function torsoGeo(sp: Species) {
  const k = 't:' + sp.id; if (cache.has(k)) return cache.get(k) as THREE.BufferGeometry;
  const f = torsoSDF(sp); const fur = C(sp.bodyFur ?? sp.fur), belly = C(sp.belly);
  const zone: Zone = (x, y, z) => {
    if (sp.extra === 'shell' && z < -0.05) { const q = Math.abs(Math.sin(x * 22) * Math.sin(y * 22)); return C(0x966440).lerp(C(0xbe8c5a), q > 0.25 ? 0.7 : 0); }
    if (sp.extra === 'panda' && y > 0.36) return C(0x26242a);
    if (sp.extra === 'penguin') return z > -0.02 && Math.hypot(x / 0.19, (y - 0.24) / 0.22) < 1 ? C(0xfafaf8) : fur.clone();
    if (sp.extra === 'fawn' && z < -0.05) { for (const [sx, sy] of [[-0.1, 0.33], [0.12, 0.3], [0, 0.22], [-0.05, 0.15], [0.08, 0.4]]) if (Math.hypot(x - sx, y - sy) < 0.03) return C(0xfaecd6); }
    const b = z > 0 ? soft(Math.hypot(x / 0.15, (y - 0.24) / 0.165), 0.18) : 0; return mixC(fur, belly, b);
  };
  const geo = sdfMesh(f, [-0.32, 0.0, -0.32], [0.32, 0.52, 0.3], 0.014, shade(f, zone)); cache.set(k, geo); return geo;
}
/** bras (repère de l'épaule) et jambe (repère de la hanche) */
export function armSDF(s: number): SDF { const c = cone(s * 0.0, 0.0, 0.0, s * 0.05, -0.19, 0.01, 0.06, 0.058); return c; }
export function legSDF(): SDF { const c = ellipsoid(0, -0.065, 0.012, 0.085, 0.085, 0.095); return c; }
export function limbGeo(sp: Species, which: 'armL' | 'armR' | 'leg') {
  const k = 'l:' + sp.id + which; if (cache.has(k)) return cache.get(k) as THREE.BufferGeometry;
  const s = which === 'armL' ? -1 : 1; const f = which === 'leg' ? legSDF() : armSDF(s); const col = C(sp.limbs ?? sp.bodyFur ?? sp.fur);
  const geo = sdfMesh(f, [-0.16, -0.32, -0.14], [0.16, 0.08, 0.14], 0.012, shade(f, () => col.clone())); cache.set(k, geo); return geo;
}

/** vêtement = fine couche qui épouse la partie du corps, découpée entre deux hauteurs (bords arrondis) */
export function clothShell(f: SDF, thick: number, cut: (x: number, y: number, z: number) => number, extra?: SDF): SDF {
  return (x, y, z) => { let d = smax(f(x, y, z) - thick, cut(x, y, z), 0.012); if (extra) d = smin(d, extra(x, y, z), 0.01); return d; };
}
/** ajoute des coordonnées de texture (projection cylindrique) pour les motifs de tissu */
export function addUV(g: THREE.BufferGeometry, sy = 3) {
  const p = g.attributes.position; const uv = new Float32Array(p.count * 2);
  for (let k = 0; k < p.count; k++) { uv[k * 2] = Math.atan2(p.getX(k), p.getZ(k)) / (Math.PI * 2) + 0.5; uv[k * 2 + 1] = p.getY(k) * sy; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export function shellGeo(key: string, f: SDF, min: [number, number, number], max: [number, number, number], step = 0.012, col = (_x: number, _y: number, _z: number) => new THREE.Color(1, 1, 1)) {
  if (cache.has(key)) return cache.get(key) as THREE.BufferGeometry;
  const geo = addUV(sdfMesh(f, min, max, step, (x, y, z, nx, ny, nz) => col(x, y, z).multiplyScalar(0.85 + 0.15 * Math.max(0, Math.min(1, f(x + nx * 0.04, y + ny * 0.04, z + nz * 0.04) / 0.04)))));
  cache.set(key, geo); return geo;
}
export { smin, smax, ellipsoid, cone };
