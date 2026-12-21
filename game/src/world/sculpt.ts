import * as THREE from 'three';
import { SDF, smin, smax, sphere, ellipsoid, cone, sdfMesh, clay, noise3 } from './sdf';

// Modèles « sculptés » d'une seule pièce (planche Gemini) : formes fondues, lisses, ombrées dans les creux.
// Géométries mises en cache par variante (partagées entre les arbres identiques).

const rng = (seed: number) => { let s = (Math.abs(Math.floor(seed * 1000)) * 2654435761 + 1013904223) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const C = (h: number) => new THREE.Color(h);
const cache = new Map<string, THREE.BufferGeometry>();
const SNOW = new THREE.Color(1.0, 1.0, 1.02), SNOW_SH = new THREE.Color(0.8, 0.86, 0.96);

/** occlusion douce : plus sombre dans les creux (on regarde si la forme est proche un peu au-dessus de la surface) */
const aoAt = (f: SDF, x: number, y: number, z: number, nx: number, ny: number, nz: number, d = 0.18) => Math.max(0, Math.min(1, f(x + nx * d, y + ny * d, z + nz * d) / d));

type Lobe = [number, number, number, number];
/** feuillage chou-fleur : grosses boules fondues + petites bosses fondues à leur surface */
function crownSDF(lobes: Lobe[], seed: number, bumpR = 0.24, nb = 46, sq = 1, kL = 0.42, kB = 0.07): SDF {
  const R = rng(seed); const bumps: [number, number, number, number][] = [];
  for (let k = 0; k < nb; k++) { const L = lobes[Math.floor(R() * lobes.length)]; const a = R() * Math.PI * 2, b = Math.asin(R() * 1.7 - 0.7); const r = bumpR * (0.75 + R() * 0.5);
    bumps.push([L[0] + Math.cos(a) * Math.cos(b) * L[3] * 0.86, L[1] + Math.sin(b) * L[3] * 0.86 * sq, L[2] + Math.sin(a) * Math.cos(b) * L[3] * 0.86, r]); }
  return (x, y, z) => { let d = 1e9; for (const [cx, cy, cz, r] of lobes) d = smin(d, Math.hypot(x - cx, (y - cy) / sq, z - cz) - r, kL);
    if (d > 0.5) return d; for (const [cx, cy, cz, r] of bumps) d = smin(d, Math.hypot(x - cx, y - cy, z - cz) - r, kB); return d; };
}
/** tronc évasé avec racines fondues dans le sol */
function trunkSDF(h: number, r0: number, r1: number, bend: number, seed: number, roots = 4): SDF {
  const R = rng(seed + 9); const parts: SDF[] = [cone(0, 0, 0, bend, h, 0, r0, r1)];
  for (let k = 0; k < roots; k++) { const a = (k / roots) * Math.PI * 2 + R() * 0.6; parts.push(cone(Math.cos(a) * r0 * 2.0, -0.02, Math.sin(a) * r0 * 2.0, 0, h * 0.28, 0, r0 * 0.38, r0 * 0.75)); }
  return (x, y, z) => { let d = parts[0](x, y, z); for (let i = 1; i < parts.length; i++) d = smin(d, parts[i](x, y, z), 0.14); return Math.max(d, -y - 0.03); };
}
/** couche de neige façon pâte à sucre : une nappe épaisse posée sur le dessus, qui coule en gouttes arrondies sur les bords */
function snowSDF(base: SDF, edgeY: (x: number, z: number) => number, thick = 0.07): SDF {
  return (x, y, z) => { const shell = base(x, y, z) - thick; return smax(shell, edgeY(x, z) - y, 0.06); };
}
const drips = (cy: number, seed: number, amp = 0.12, n = 7) => (x: number, z: number) => { const a = Math.atan2(z, x); return cy - amp * Math.max(0, Math.sin(a * n + seed)) ** 3 * 1.6 + 0.04 * Math.sin(a * 3 + seed * 2); };

export type TreeLook = { base: number; light: number; patch?: number; pAmt?: number };
const lookOf = (kind: string, se: string, fruit?: string): TreeLook => {
  if (se === 'automne' && kind !== 'pine') return { base: 0xd8722e, light: 0xf2b04a, patch: 0xe8d058, pAmt: 0.3 };
  if (kind === 'cherry') return se === 'printemps' ? { base: 0xf2a6bc, light: 0xffdbe4, patch: 0xdbe88e, pAmt: 0.26 } : { base: 0x3f9046, light: 0x76bc5a };
  if (kind === 'fruit' && fruit === 'peche' && se !== 'hiver') return { base: 0xee9cb4, light: 0xffcad8, patch: 0x62ac4c, pAmt: 0.45 };
  if (kind === 'fruit') return se === 'printemps' ? { base: 0x3f9046, light: 0x74b85a, patch: 0xfff2f6, pAmt: 0.16 } : { base: 0x2a7a3e, light: 0x52a24e };
  if (kind === 'birch') return { base: 0x78b84e, light: 0xc2e278 };
  if (kind === 'pine') return { base: 0x2a6e3e, light: 0x4e9a52 };
  return se === 'printemps' ? { base: 0x5eae46, light: 0xaede6e } : { base: 0x4c9c3a, light: 0x92cc56 };
};

/** couleur du feuillage : sombre dessous et dans les creux, clair au soleil, taches douces d'une 2e couleur */
function leafColor(L: TreeLook, f: SDF, seed: number) {
  const b = C(L.base), l = C(L.light), p = L.patch !== undefined ? C(L.patch) : null;
  return (x: number, y: number, z: number, nx: number, ny: number, nz: number, cy: number) => {
    const t = Math.max(0, Math.min(1, ny * 0.55 + (y - cy) * 0.5 + 0.45)); const c = b.clone().lerp(l, t * 0.9);
    if (p) { const q = noise3(x * 1.8 + seed, y * 1.8, z * 1.8) * 0.55 + ny * 0.6 + 0.12; if (q > 1 - (L.pAmt ?? 0.4)) c.lerp(p, Math.min(1, (q - (1 - (L.pAmt ?? 0.4))) * 5)); }
    const ao = aoAt(f, x, y, z, nx, ny, nz); return c.multiplyScalar((0.6 + 0.4 * ao) * (0.96 + 0.08 * noise3(x * 9, y * 9, z * 9)));
  };
}

/** arbre feuillu / fruitier / cerisier / bouleau, d'une seule pièce. Renvoie la géométrie et la hauteur du centre du feuillage. */
export function treeGeo(kind: string, se: string, variant: number, fruit?: string, lod = 0) {
  const key = `t:${kind}:${se}:${fruit ?? ''}:${variant}:${lod}`; const hit = cache.get(key); if (hit) return hit;
  const R = rng(variant * 31 + kind.length * 7 + 3); const birch = kind === 'birch'; const win = se === 'hiver';
  const th = birch ? 1.35 : kind === 'round' ? 1.25 : 1.05; const bend = (R() - 0.5) * 0.2; const cy = th + (birch ? 0.95 : 1.05);
  const lobes: Lobe[] = birch ? [[bend, cy + 0.15, 0, 0.74], [bend + 0.3, cy + 0.75, 0.05, 0.55], [bend - 0.38, cy - 0.12, 0.16, 0.56], [bend + 0.34, cy - 0.12, -0.3, 0.54], [bend - 0.08, cy + 0.45, -0.34, 0.5]]
    : kind === 'round' ? [[bend, cy + 0.15, 0, 0.82], [bend + 0.55, cy - 0.12, 0.2, 0.6], [bend - 0.52, cy - 0.06, -0.2, 0.62], [bend - 0.1, cy - 0.2, 0.52, 0.56], [bend + 0.12, cy + 0.7, 0.05, 0.5], [bend + 0.2, cy - 0.1, -0.52, 0.56]]
    : [[bend, cy + 0.1, 0, 0.95], [bend + 0.68, cy - 0.15, 0.25, 0.66], [bend - 0.66, cy - 0.06, -0.25, 0.7], [bend - 0.2, cy + 0.6, 0.3, 0.62], [bend + 0.3, cy + 0.5, -0.4, 0.6], [bend + 0.1, cy - 0.3, 0.64, 0.62], [bend - 0.5, cy - 0.3, 0.45, 0.52]];
  const crown = crownSDF(lobes, variant * 13 + 1, birch ? 0.2 : 0.3, birch ? 34 : 60, birch ? 1.12 : 0.94);
  const trunk = birch ? cone(0, -0.02, 0, bend, th + 0.9, 0, 0.18, 0.11) : trunkSDF(th + 0.5, kind === 'round' ? 0.21 : 0.25, 0.15, bend, variant);
  const wood: SDF = (x, y, z) => trunk(x, y, z);
  let snow: SDF | null = null; if (win) snow = snowSDF(crown, (x, z) => drips(cy + 0.25, variant, 0.18, 6)(x - bend, z), 0.06);
  const all: SDF = (x, y, z) => { let d = smin(crown(x, y, z), wood(x, y, z), 0.1); if (snow) d = Math.min(d, snow(x, y, z)); return d; };
  const L = lookOf(kind, se, fruit); const lc = leafColor(L, all, variant); const barkC = C(birch ? 0xf2efe6 : 0x9a6440), barkD = C(birch ? 0x3a3430 : 0x6e4428);
  const geo = sdfMesh(all, [-1.75, -0.05, -1.75], [1.75, cy + 1.9, 1.75], lod ? 0.15 : 0.085, (x, y, z, nx, ny, nz) => {
    if (snow && snow(x, y, z) < 0.02 && snow(x, y, z) <= crown(x, y, z) + 0.03) return SNOW.clone().lerp(SNOW_SH, Math.max(0, -ny) * 0.8 + (1 - aoAt(all, x, y, z, nx, ny, nz)) * 0.5);
    const dw = wood(x, y, z), dc = crown(x, y, z);
    if (dw < dc - 0.02) { const a = Math.atan2(z, x - bend);
      if (birch) { const mark = noise3(Math.cos(a) * 3, y * 5, Math.sin(a) * 3) > 0.68; return (mark ? barkD : barkC).clone(); }
      const st = 0.88 + 0.12 * Math.sin(a * 7 + y * 1.5 + noise3(x * 4, y * 2, z * 4) * 3); return barkC.clone().multiplyScalar(st * (0.75 + 0.25 * aoAt(all, x, y, z, nx, ny, nz, 0.12))); }
    return lc(x, y, z, nx, ny, nz, cy);
  });
  geo.userData.cy = cy; geo.userData.lobes = lobes; geo.userData.crown = crown;
  cache.set(key, geo); return geo;
}

/** sapin à étages arrondis, neige en nappes épaisses qui coulent sur chaque étage */
export function pineGeo(se: string, variant: number, lod = 0) {
  const key = `p:${se}:${variant}:${lod}`; const hit = cache.get(key); if (hit) return hit;
  const win = se === 'hiver'; const tiers: [number, number, number][] = [[0.62, 1.12, 1.25], [1.3, 0.88, 1.1], [1.92, 0.64, 1.02]];
  const tierSDF = (y0: number, r: number, h: number): SDF => (x, y, z) => { const q = Math.hypot(x, z); const t = (y - y0) / h; // cône arrondi
    const coneD = (q - r * (1 - t) * (1 - 0.08 * Math.sin(Math.atan2(z, x) * 7 + variant))) * 0.85; return smax(smax(coneD, y0 - y + 0.06, 0.2), y - (y0 + h), 0.25) - 0.03; };
  const T = tiers.map(([y0, r, h]) => tierSDF(y0, r, h));
  const trunk = trunkSDF(1.0, 0.17, 0.12, 0, variant, 3);
  const foli: SDF = (x, y, z) => { let d = T[0](x, y, z); for (let i = 1; i < T.length; i++) d = smin(d, T[i](x, y, z), 0.05); return d; };
  const snows: SDF[] = win ? tiers.map(([y0, , h], i) => snowSDF(T[i], (x, z) => drips(y0 + h * 0.42, variant + i, 0.16, 7)(x, z), 0.065)) : [];
  const snow: SDF = (x, y, z) => { let d = 1e9; for (const s of snows) d = Math.min(d, s(x, y, z)); return d; };
  const all: SDF = (x, y, z) => { let d = smin(foli(x, y, z), trunk(x, y, z), 0.06); if (win) d = Math.min(d, snow(x, y, z)); return d; };
  const L = lookOf('pine', se); const lc = leafColor(L, all, variant); const barkC = C(0x8a5a38);
  const geo = sdfMesh(all, [-1.3, -0.05, -1.3], [1.3, 3.1, 1.3], lod ? 0.12 : 0.066, (x, y, z, nx, ny, nz) => {
    if (win && snow(x, y, z) < 0.02 && snow(x, y, z) <= foli(x, y, z) + 0.03) return SNOW.clone().lerp(SNOW_SH, Math.max(0, -ny) * 0.8 + (1 - aoAt(all, x, y, z, nx, ny, nz)) * 0.4);
    if (trunk(x, y, z) < foli(x, y, z) - 0.02) return barkC.clone().multiplyScalar(0.8 + 0.2 * aoAt(all, x, y, z, nx, ny, nz, 0.1));
    // un peu de « rangées d'aiguilles » en relief de couleur
    const c = lc(x, y, z, nx, ny, nz, 1.5); return c.multiplyScalar(0.94 + 0.06 * Math.sin(y * 22 + Math.atan2(z, x) * 3));
  });
  geo.userData.tiers = tiers; cache.set(key, geo); return geo;
}

/** buisson rond bosselé (une pièce) */
export function bushGeo(variant: number, col: number, lod = 0) {
  const key = `b:${variant}:${col}:${lod}`; const hit = cache.get(key); if (hit) return hit;
  const lobes: Lobe[] = [[0, 0.32, 0, 0.34], [0.26, 0.24, 0.08, 0.25], [-0.24, 0.24, -0.06, 0.26], [0.04, 0.24, -0.26, 0.24], [-0.06, 0.22, 0.26, 0.24]];
  const f0 = crownSDF(lobes, variant + 5, 0.12, 44, 0.9, 0.1, 0.03); const f: SDF = (x, y, z) => smax(f0(x, y, z), -y, 0.05);
  const L: TreeLook = { base: col, light: new THREE.Color(col).offsetHSL(0.03, 0, 0.18).getHex() }; const lc = leafColor(L, f, variant);
  const geo = sdfMesh(f, [-0.65, -0.05, -0.65], [0.65, 0.78, 0.65], lod ? 0.07 : 0.032, (x, y, z, nx, ny, nz) => lc(x, y, z, nx, ny, nz, 0.3));
  geo.userData.f = f; cache.set(key, geo); return geo;
}

/** rocher lisse comme un galet poli (clair, sombre moussu, ou grès de plage) */
export function rockGeo(variant: number, vt: 'boulder' | 'moss' | 'shore', lod = 0) {
  const key = `r:${variant}:${vt}:${lod}`; const hit = cache.get(key); if (hit) return hit;
  const R = rng(variant + 77); const sx = 0.44 + R() * 0.1, sy = vt === 'shore' ? 0.28 : 0.34 + R() * 0.06, sz = 0.38 + R() * 0.08;
  const e1 = ellipsoid(0, sy * 0.55, 0, sx, sy, sz), e2 = ellipsoid((R() - 0.5) * 0.3, sy * 0.5, (R() - 0.5) * 0.2, sx * 0.7, sy * 0.85, sz * 0.75);
  const planes = Array.from({ length: 6 }, () => { const a = R() * 6.28, b = 0.15 + R() * 0.9; const n = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; return [n, (0.26 + R() * 0.08)] as [number[], number]; });
  const f: SDF = (x, y, z) => { let d = smin(e1(x, y, z), e2(x, y, z), 0.15); for (const [n, o] of planes) d = smax(d, n[0] * x + n[1] * (y - sy * 0.5) + n[2] * z - o, 0.09);   // méplats doux comme un galet taillé
    d += (noise3(x * 3 + variant, y * 3, z * 3) - 0.5) * 0.04;
    // strates (lits de roche légèrement inclinés) et fissures fines : de vrais sillons dans la pierre
    const tilt = y + x * 0.18 - z * 0.1; d += Math.max(0, Math.sin(tilt * 46 + variant) - 0.55) * 0.018;
    const cr = Math.abs(noise3(x * 5 + variant * 3, y * 2.2, z * 5) - 0.5); if (cr < 0.035) d += (0.035 - cr) * 0.4;
    return smax(d, -y, 0.06); };
  const base = vt === 'moss' ? C(0x77767a) : vt === 'shore' ? C(0xe6d2a2) : C(0xb4afa6); const moss = C(vt === 'moss' ? 0x5c9a3c : 0x8cbc4e);
  // rocher moussu : une vraie couche de mousse bosselée posée sur le dessus (comme la neige des arbres)
  const mossL: SDF | null = vt === 'moss' ? (x, y, z) => smax(f(x, y, z) - 0.035 - 0.012 * Math.sin(x * 40) * Math.sin(z * 40), drips(sy * 0.75, variant, 0.07, 5)(x, z) - y, 0.04) : null;
  const rf = f; const all: SDF = mossL ? (x, y, z) => Math.min(rf(x, y, z), mossL(x, y, z)) : rf;
  const geo = sdfMesh(all, [-0.6, -0.05, -0.6], [0.6, 0.8, 0.6], lod ? 0.085 : 0.026, (x, y, z, nx, ny, nz) => {
    if (mossL && mossL(x, y, z) < 0.01 && mossL(x, y, z) <= rf(x, y, z) + 0.02) return C(0x5a9a38).lerp(C(0x8ac850), Math.max(0, ny)).multiplyScalar(0.75 + 0.25 * aoAt(all, x, y, z, nx, ny, nz, 0.06));
    const tilt = y + x * 0.18 - z * 0.1; const band = Math.sin(tilt * 23 + variant * 1.7);
    const c = base.clone().lerp(band > 0.3 ? C(vt === 'shore' ? 0xcdb68a : 0x8e877c) : C(vt === 'shore' ? 0xf0e0b8 : 0xcac6bc), 0.3).multiplyScalar(0.9 + noise3(x * 6, y * 6, z * 6 + variant) * 0.14);
    const grain = noise3(x * 28 + variant, y * 28, z * 28); c.multiplyScalar(0.94 + grain * 0.1);   // grain de la pierre
    const cr = Math.abs(noise3(x * 5 + variant * 3, y * 2.2, z * 5) - 0.5); if (cr < 0.03) c.multiplyScalar(0.45 + cr * 15);   // fissures sombres
    if (vt !== 'shore') { const li = noise3(x * 9 + 40 + variant, y * 9, z * 9) * 0.6 + noise3(x * 40, y * 40 + variant, z * 40) * 0.4; if (li > 0.66 && ny > -0.1) c.lerp(C(li > 0.72 ? 0xc9a94e : 0xa9b98a), Math.min(0.6, (li - 0.66) * 6)); }   // lichens jaunes et vert pâle
    const m = ny + (noise3(x * 4 + variant, y * 4, z * 4) - 0.5) * 0.45;
    const th = vt === 'moss' ? 9 : vt === 'shore' ? 9 : 0.85; if (m > th) c.lerp(moss, Math.min(1, (m - th) * 3));
    if (vt !== 'shore' && cr < 0.03 && ny > 0.65) c.lerp(C(0x6f9a3e), 0.5);   // mousse au fond des fissures du dessus
    return c.multiplyScalar(0.65 + 0.35 * aoAt(f, x, y, z, nx, ny, nz, 0.1)); });
  cache.set(key, geo); return geo;
}

/** point sur la surface du feuillage dans une direction (pour poser les fruits) */
export function surfacePoint(f: SDF, cx: number, cy: number, cz: number, dx: number, dy: number, dz: number) {
  const L = Math.hypot(dx, dy, dz); dx /= L; dy /= L; dz /= L; let t = 0; for (let k = 0; k < 60; k++) { const d = f(cx + dx * t, cy + dy * t, cz + dz * t); if (d > 0) break; t += Math.max(0.02, -d * 0.8); }
  return new THREE.Vector3(cx + dx * t, cy + dy * t, cz + dz * t);
}
export const sculptMat = clay;

/** deux niveaux de détail : fin de près, allégé de loin (géométries partagées) */
export function lodMesh(hi: THREE.BufferGeometry, lo: THREE.BufferGeometry, dist = 22) {
  const L = new THREE.LOD(); L.name = 'sculpt'; const a = new THREE.Mesh(hi, clay()), b = new THREE.Mesh(lo, clay());
  for (const m of [a, b]) { m.castShadow = true; m.receiveShadow = true; } L.addLevel(a, 0); L.addLevel(b, dist); return L;
}

/** branche tombée : un Y en bois lisse avec deux bouquets de feuilles */
export function branchGeo() {
  const key = 'branch'; const hit = cache.get(key); if (hit) return hit;
  const parts: SDF[] = [cone(-0.34, 0.05, 0.06, 0.04, 0.05, -0.02, 0.05, 0.04), cone(0.04, 0.05, -0.02, 0.34, 0.06, -0.14, 0.04, 0.025), cone(0.02, 0.05, -0.01, 0.26, 0.07, 0.17, 0.035, 0.022), cone(-0.16, 0.05, 0.03, -0.06, 0.06, 0.2, 0.03, 0.018)];
  const leaves: SDF[] = [ellipsoid(0.38, 0.07, -0.16, 0.09, 0.025, 0.05), ellipsoid(0.33, 0.07, -0.06, 0.08, 0.022, 0.045), ellipsoid(0.3, 0.08, 0.2, 0.08, 0.022, 0.045), ellipsoid(0.22, 0.07, 0.26, 0.07, 0.02, 0.04), ellipsoid(-0.05, 0.07, 0.27, 0.07, 0.02, 0.04)];
  const wood: SDF = (x, y, z) => { let d = parts[0](x, y, z); for (let i = 1; i < parts.length; i++) d = smin(d, parts[i](x, y, z), 0.03); return d; };
  const leaf: SDF = (x, y, z) => { let d = 1e9; for (const l of leaves) d = Math.min(d, l(x, y, z)); return d; };
  const f: SDF = (x, y, z) => Math.min(wood(x, y, z), leaf(x, y, z));
  const geo = sdfMesh(f, [-0.45, -0.02, -0.3], [0.5, 0.18, 0.36], 0.012, (x, y, z, nx, ny) => leaf(x, y, z) < wood(x, y, z) ? C(0x5aaa48).multiplyScalar(0.8 + 0.25 * ny) : C(0x8a5634).multiplyScalar(0.8 + 0.2 * ny));
  cache.set(key, geo); return geo;
}
/** conque : spirale lisse, intérieur rose */
export function conchGeo() {
  const key = 'conch'; const hit = cache.get(key); if (hit) return hit;
  const body = ellipsoid(0, 0.08, 0, 0.16, 0.09, 0.1); const tip = cone(-0.1, 0.09, 0, -0.26, 0.1, 0, 0.07, 0.008); const lip = ellipsoid(0.06, 0.1, 0.06, 0.1, 0.05, 0.045);
  const f: SDF = (x, y, z) => { let d = smin(body(x, y, z), tip(x, y, z), 0.05); const a = Math.atan2(y - 0.09, z); d += 0.008 * Math.sin((x + 0.3) * 60 + a * 2) * (x < 0 ? 1 : 0.4); d = smin(d, lip(x, y, z), 0.04); return smax(d, -y, 0.02); };
  const geo = sdfMesh(f, [-0.3, -0.02, -0.16], [0.2, 0.2, 0.16], 0.01, (x, y, z, nx, ny, nz) => (z > 0.05 && x > 0.0 ? C(0xffb0b8) : C(0xf2dcb8).lerp(C(0xd89a6a), Math.max(0, Math.sin((x + 0.3) * 60)) * 0.4)).multiplyScalar(0.8 + 0.2 * aoAt(f, x, y, z, nx, ny, nz, 0.03)));
  cache.set(key, geo); return geo;
}
