import * as THREE from 'three';
import { MATIERE, SOL_M, cartesSols, semisNeige, semisSable } from './sols';
import { WIND } from './vent';
import { METEO, RONDS_GLSL } from './meteo';
import { W, H, OX, OY, S, NX, NY, hG, wG, mG, dG, rG, fbm, cell, idx, inside, rivers, SEA_Y, heightAt, toWorld, def, LH, sandWidth, CX, CY, coast, level } from './map';
import type { Season } from '../core/data';

const GRASS: Record<Season, [number, number, number, number]> = {
  printemps: [0x86c964, 0x9fd672, 0x70b85c, 0xb2dc80], ete: [0x74bc58, 0x8bc964, 0x5fab52, 0x9dd070],
  automne: [0x9cc85a, 0xbcca62, 0x84b450, 0xd0c060], hiver: [0x74b06a, 0x86bc74, 0x649e62, 0x98c884],
};
const col = (h: number) => new THREE.Color(h);
export type Ground = 'normal' | 'snow' | 'dark' | 'tropical' | 'foret';

/** eau : mailles de lumière et filets de cascade, partagés par la mer, les rivières et les chutes */
export const WATER_GLSL = `
  ${RONDS_GLSL}
  vec2 wh2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  uniform sampler2D tCau;
  // deux couches de la même maille qui glissent l'une sur l'autre : reflets vivants pour deux lectures de texture
  float caustic(vec2 p, float t) { p *= 0.125; return min(texture2D(tCau, p + vec2(t * 0.011, t * 0.007)).r, texture2D(tCau, p * 0.83 + vec2(0.37 - t * 0.009, 0.11 + t * 0.012)).r) * 1.5; }
  float wn1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(fract(sin(i * 91.3) * 4745.5), fract(sin((i + 1.0) * 91.3) * 4745.5), f); }
  float wn2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh2(i).x, wh2(i + vec2(1, 0)).x, f.x), mix(wh2(i + vec2(0, 1)).x, wh2(i + vec2(1, 1)).x, f.x), f.y); }
  float streaks(vec2 p, float t) { p.x += 0.05 * sin(p.y * 3.0 + t * 1.3); float a = wn2(vec2(p.x * 7.0, p.y * 0.8 + t * 1.9)), b = wn2(vec2(p.x * 15.0 + 3.0, p.y * 1.3 + t * 2.7)); return smoothstep(0.42, 0.72, a * 0.62 + b * 0.38); }
`;
/** motifs du sol dessinés dans le shader : touffes d'herbe et paroi des falaises */
const CLIFF_GLSL = `
  float th1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
  vec2 th2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  // colonnes de terre de largeurs inégales : pente du relief (-1..1) le long de la paroi
  float colW(float x) { return x * 1.15 + sin(x * 0.9) * 0.35 + sin(x * 2.3 + 1.0) * 0.12; }
  float flute(float x) { float f = fract(colW(x)); return (f - 0.5) * 2.0 * smoothstep(0.0, 0.08, f) * smoothstep(1.0, 0.92, f); }
  // x : ombre / lumière, y : veines, z : pierres
  vec3 cliffCol(float x, float y) {
    float c = colW(x + sin(y * 1.9) * 0.07); float id = floor(c), f = fract(c); float gr = smoothstep(0.0, 0.09, f) * smoothstep(1.0, 0.91, f);
    float base = 0.42 + 0.3 * th1(id) + 0.28 * sin(f * 3.1416);
    base *= mix(0.5, 1.0, gr);
    float ve = smoothstep(0.86, 0.95, sin(y * 7.5 + th1(id) * 5.0 + x * 0.6)) * 0.6;
    vec2 q = vec2(x * 1.9, y * 2.7); vec2 g = floor(q); vec2 r = th2(g); vec2 p = (fract(q) - 0.5 - (r - 0.5) * 0.5) * vec2(1.0, 1.25);
    float st = step(0.8, fract(r.x * 9.1 + r.y * 3.3)) * (1.0 - smoothstep(0.15, 0.18, length(p) + 0.03 * sin(atan(p.y, p.x) * 3.0 + r.x * 6.0)));
    return vec3(base, ve, st); }
`;

// ---------- berges fines ----------
// La grille du sol a un point tous les 25 cm : trop peu pour une berge de 80 cm, qui sortait en escalier. Les cases de berge
// sont redécoupées en FN x FN avec une courbe lisse (Catmull-Rom) de la présence d'eau. Affichage seulement : hG, mG et la grille du jeu ne changent pas.
const FN = 4;
const cr = (a: number, b: number, c: number, d: number, t: number) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
function smoothM(fx: number, fy: number) {
  const x = Math.min(NX - 2, Math.floor(fx)), y = Math.min(NY - 2, Math.floor(fy)), tx = fx - x, ty = fy - y; const q = [0, 0, 0, 0];
  const at = (i: number, j: number) => mG[Math.max(0, Math.min(NY - 1, j)) * NX + Math.max(0, Math.min(NX - 1, i))];
  for (let b = 0; b < 4; b++) q[b] = cr(at(x - 1, y + b - 1), at(x, y + b - 1), at(x + 1, y + b - 1), at(x + 2, y + b - 1), tx);
  return Math.max(0, Math.min(1, cr(q[0], q[1], q[2], q[3], ty)));
}
interface Fine { n: number; fx: number[]; fy: number[]; m: number[]; cells: Uint8Array; id: Map<number, number>; tiles: Map<number, number[]> }
let FINE: Fine | null = null;
const fineKey = (i: number, j: number, a: number, b: number) => (j * FN + b) * ((NX - 1) * FN + 1) + i * FN + a;
/** cases (i,j de la grille fine du sol) traversées par une berge, et leurs points supplémentaires */
function fineBanks(): Fine {
  const F: Fine = { n: 0, fx: [], fy: [], m: [], cells: new Uint8Array(NX * NY), id: new Map(), tiles: new Map() };
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const k = j * NX + i, a = mG[k], b = mG[k + 1], c = mG[k + NX], d = mG[k + NX + 1], hi = Math.max(a, b, c, d), lo = Math.min(a, b, c, d); if (hi < 0.002 || lo > 0.998) continue;
    F.cells[k] = 1;
    for (let q = 0; q <= FN; q++) for (let p = 0; p <= FN; p++) { if ((p === 0 || p === FN) && (q === 0 || q === FN)) continue;
      const key = fineKey(i, j, p, q); if (F.id.has(key)) continue; const fx = i + p / FN, fy = j + q / FN; F.id.set(key, F.n); F.fx.push(fx); F.fy.push(fy); F.m.push(smoothM(fx, fy));
      const t = Math.floor(fy / S) * W + Math.floor(fx / S); let L = F.tiles.get(t); if (!L) F.tiles.set(t, L = []); L.push(F.n); F.n++; }
  }
  return F;
}
/** les FN x FN petits carrés d'une case de berge ; `corner` donne le numéro d'un point de la grille, `extra` celui d'un point ajouté */
function fineQuads(F: Fine, i: number, j: number, corner: (k: number) => number, extra: (n: number) => number, out: (a: number, b: number, c: number, d: number) => void) {
  const v = (p: number, q: number) => (p % FN === 0 && q % FN === 0 ? corner((j + q / FN) * NX + i + p / FN) : extra(F.id.get(fineKey(i, j, p, q))!));
  for (let q = 0; q < FN; q++) for (let p = 0; p < FN; p++) out(v(p, q), v(p + 1, q), v(p, q + 1), v(p + 1, q + 1));
}
/** valeur d'un tableau de la grille (n composantes) au point fractionnaire (fx, fy) */
function bilin(arr: ArrayLike<number>, n: number, c: number, fx: number, fy: number) {
  const x = Math.min(NX - 2, Math.floor(fx)), y = Math.min(NY - 2, Math.floor(fy)), tx = fx - x, ty = fy - y, k = (y * NX + x) * n + c;
  return (arr[k] * (1 - tx) + arr[k + n] * tx) * (1 - ty) + (arr[k + NX * n] * (1 - tx) + arr[k + (NX + 1) * n] * tx) * ty;
}
const fineH = (F: Fine, e: number) => bilin(hG, 1, 0, F.fx[e], F.fy[e]) + 0.62 * (bilin(mG, 1, 0, F.fx[e], F.fy[e]) - F.m[e]);
/** recopie couleurs et motifs du sol sur les points ajoutés des tuiles i0..i1, j0..j1 */
function fineColors(col: Float32Array, i0: number, j0: number, i1: number, j1: number) {
  const F = FINE; if (!F || !PAT_ARR) return;
  for (let j = Math.max(0, j0); j <= Math.min(H, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(W, i1); i++) for (const e of F.tiles.get(j * W + i) ?? []) {
    const k = NX * NY + e, x = F.fx[e], y = F.fy[e], near = Math.round(y) * NX + Math.round(x);
    for (let c = 0; c < 3; c++) { col[k * 3 + c] = bilin(col, 3, c, x, y); PAT_C2[k * 3 + c] = PAT_C2[near * 3 + c]; }
    PAT_ARR[k * 2] = PAT_ARR[near * 2]; PAT_ARR[k * 2 + 1] = bilin(PAT_ARR, 2, 1, x, y); }
}
let TERR_GEO: THREE.BufferGeometry | null = null; let ORIG_COL: Float32Array | null = null;
/** chemins « peints » dans le sol : la terre / le sable remplacent l'herbe avec un bord irrégulier et doux, sans carrés */
const PAINT = new Map<string, { i: number; j: number; c: THREE.Color; c2: THREE.Color; pat?: number }>();
let PAT_ARR: Float32Array | null = null, PAT_C2: Float32Array = new Float32Array(0);
function paintRegion(col: Float32Array, i0: number, j0: number, i1: number, j1: number) {
  if (!ORIG_COL) return; const tmp = new THREE.Color();
  for (let gj = Math.max(0, j0 * S); gj <= Math.min(NY - 1, j1 * S); gj++) for (let gi = Math.max(0, i0 * S); gi <= Math.min(NX - 1, i1 * S); gi++) {
    const u = gi / S, v = gj / S, k = gj * NX + gi, p = k * 3; let w = 0, best: { c: THREE.Color; c2: THREE.Color; pat?: number } | null = null, pres = best, dm = 9;
    const n = fbm(u * 1.9 + 3.1, v * 1.9 - 7.3);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ci = Math.floor(u) + a, cj = Math.floor(v) + b; const P2 = PAINT.get(ci + ',' + cj); if (!P2) continue;
      const d = Math.hypot(u - (ci + 0.5), v - (cj + 0.5)) - 0.5;   /* disques qui se fondent : bords arrondis et irréguliers, jamais de carrés */
      const ww = 1 - THREE.MathUtils.smoothstep(d, -0.05 + 0.25 * n, 0.35 + 0.4 * n); if (ww > w) { w = ww; best = P2; } if (d < dm) { dm = d; pres = P2; } }
    tmp.setRGB(ORIG_COL[p], ORIG_COL[p + 1], ORIG_COL[p + 2]);
    if (best && w > 0) { const pt = best.pat ?? 0; const n2 = fbm(u * 6.0, v * 6.0); const pc = pt ? best.c.clone() : best.c.clone().lerp(best.c2, THREE.MathUtils.smoothstep(n2, 0.4, 0.7)); pc.multiplyScalar(0.92 + 0.12 * n); tmp.lerp(pc, pt ? THREE.MathUtils.smoothstep(w, 0.36, 0.5) : Math.min(1, w)); }
    if (PAT_ARR) { const q = best ?? pres; PAT_ARR[k * 2] = q?.pat ?? 0;   // le motif déborde sous l'herbe voisine : le bord reste net
      PAT_ARR[k * 2 + 1] = best ? Math.min(1, w) : 0; if (q && q.pat) { PAT_C2[k * 3] = q.c2.r; PAT_C2[k * 3 + 1] = q.c2.g; PAT_C2[k * 3 + 2] = q.c2.b; } }
    col[p] = tmp.r; col[p + 1] = tmp.g; col[p + 2] = tmp.b; }
}
/** nouvelle île : on oublie les chemins peints sur la précédente (ils réapparaissaient sur les îles de voyage) */
export function oublierChemins() { PAINT.clear(); }
function repaintAllPaths(col: Float32Array) { for (const q of PAINT.values()) paintRegion(col, q.i - 1, q.j - 1, q.i + 2, q.j + 2); }
export function paintPath(i: number, j: number, color: number | null, color2?: number, pat = 0) {
  const key = i + ',' + j; if (color === null) PAINT.delete(key); else PAINT.set(key, { i, j, c: new THREE.Color(color), c2: new THREE.Color(color2 ?? color), pat });
  const ca = TERR_GEO?.attributes.color as THREE.BufferAttribute | undefined; if (!ca) return;
  paintRegion(ca.array as Float32Array, i - 1, j - 1, i + 2, j + 2); fineColors(ca.array as Float32Array, i - 2, j - 2, i + 2, j + 2); ca.needsUpdate = true; (TERR_GEO!.attributes.pat as THREE.BufferAttribute).needsUpdate = true; (TERR_GEO!.attributes.patc as THREE.BufferAttribute).needsUpdate = true;
}
/** aplanit le sol sous un bâtiment (rectangle monde x0..x1, z0..z1) à la hauteur y, avec un raccord doux sur 'margin' mètres */
export function flattenTerrain(x0: number, z0: number, x1: number, z1: number, y: number, margin = 1.2) {
  const pos = TERR_GEO?.attributes.position as THREE.BufferAttribute | undefined; let n = 0;
  const gi0 = Math.max(0, Math.floor((x0 - margin - OX) * S)), gi1 = Math.min(NX - 1, Math.ceil((x1 + margin - OX) * S));
  const gj0 = Math.max(0, Math.floor((-z1 - margin - OY) * S)), gj1 = Math.min(NY - 1, Math.ceil((-z0 + margin - OY) * S));
  for (let gj = gj0; gj <= gj1; gj++) for (let gi = gi0; gi <= gi1; gi++) {
    const x = OX + gi / S, z = -(OY + gj / S); const dx = Math.max(0, x0 - x, x - x1), dz = Math.max(0, z0 - z, z - z1); const d = Math.hypot(dx, dz); if (d > margin) continue;
    const w = d <= 0 ? 1 : 1 - THREE.MathUtils.smoothstep(d, 0, margin); const k = gj * NX + gi; if (mG[k] > 0.3 && d > 0) continue;   // on ne touche pas aux falaises voisines
    hG[k] = hG[k] + (y - hG[k]) * w; if (pos) pos.setY(k, hG[k]); n++; }
  if (pos && FINE) for (let e = 0; e < FINE.n; e++) if (FINE.fx[e] >= gi0 - 1 && FINE.fx[e] <= gi1 + 1 && FINE.fy[e] >= gj0 - 1 && FINE.fy[e] <= gj1 + 1) pos.setY(NX * NY + e, fineH(FINE, e));
  if (pos && n) { pos.needsUpdate = true; TERR_GEO!.computeVertexNormals(); }
}

/** sol lisse : une grille de 3 points par mètre, couleurs fondues (herbe, sable mouillé, falaises à strates) */
export function buildTerrain(season: Season, ground: Ground = 'normal') {
  const F = (FINE = fineBanks()), NV = NX * NY + F.n; const pos = new Float32Array(NV * 3), colors = new Float32Array(NV * 3);
  let g = GRASS[season];
  if (ground === 'snow') g = GRASS.hiver;
  if (ground === 'tropical') g = [0x86c452, 0x9cd060, 0x70b44c, 0xaed86c];
  if (ground === 'foret') g = [0x5c9e58, 0x6eac5e, 0x4a8a50, 0x86b468];
  if (ground === 'dark') g = [0x7aa85a, 0x8ab868, 0x6a9a4e, 0x96b070];
  const snowy = season === 'hiver' || ground === 'snow';
  const sand = col(ground === 'tropical' ? 0xfff0c4 : 0xf6e2a8), sandWet = col(0xdcc08a), cliffA = col(ground === 'dark' ? 0x7a5a4a : snowy ? 0xb08c70 : 0xcfa074), cliffB = col(ground === 'dark' ? 0x4a3630 : snowy ? 0x7c6252 : 0x99704e), cliffC = col(0xb88a5a);
  const bed = col(0x7aa898), deep = col(0x2a7cac), lagoon = col(0x6ad0c8), dirt = col(0xb89060);
  const tmp = new THREE.Color(), gc = [col(g[0]), col(g[1]), col(g[2]), col(g[3])];
  const snowCliff = ground === 'snow'; void cliffC;
  const info = new Float32Array(NV * 2);   // x : rampe, y : eau douce (pour le shader)
  for (let gj = 0; gj < NY; gj++) for (let gi = 0; gi < NX; gi++) {
    const k = gj * NX + gi, x = OX + gi / S, z = -(OY + gj / S), h = hG[k], d = dG[k];
    const p = k * 3; pos[p] = x; pos[p + 1] = h; pos[p + 2] = z;
    // herbe : trois échelles de bruit pour des taches douces
    const n1 = fbm(x * 0.09, z * 0.09), n2 = fbm(x * 0.35 + 9, z * 0.35), n3 = fbm(x * 1.3, z * 1.3);
    tmp.copy(gc[0]).lerp(gc[1], THREE.MathUtils.smoothstep(n1, 0.45, 0.7)).lerp(gc[2], THREE.MathUtils.smoothstep(n2, 0.55, 0.8) * 0.7).lerp(gc[3], THREE.MathUtils.smoothstep(n3, 0.6, 0.85) * 0.35);
    // sable
    const sw = sandWidth(gi / S, gj / S);
    // pas de sable en haut d'une falaise (avant : carré beige au coin des plateaux près de la mer)
    const sandy = (1 - THREE.MathUtils.smoothstep(d + (n3 - 0.5) * 0.5, sw + 0.1, sw + 0.7)) * (1 - THREE.MathUtils.smoothstep(h, 0.7, 1.0));
    if (sandy > 0) { const sc = sand.clone().lerp(sandWet, 1 - THREE.MathUtils.smoothstep(h, -0.2, 0.06)); sc.offsetHSL(0, 0, (n3 - 0.5) * 0.04); tmp.lerp(sc, sandy); }
    if (h < -0.2) tmp.copy(sandWet).lerp(lagoon, THREE.MathUtils.smoothstep(-h, 0.2, 0.55)).lerp(deep, Math.max(THREE.MathUtils.smoothstep(-h, 0.6, 1.4), THREE.MathUtils.smoothstep(-d, 2.5, 8)));   // le large rejoint le fond uni : plus de cassure de couleur au bord de la carte
    // chaque étage un peu différent (le haut plus doré), pour bien lire le relief
    const lv = Math.max(0, Math.round((h - 0.55) / LH)); if (lv > 0 && sandy < 0.5) { tmp.offsetHSL(-0.012 * lv, 0.03 * lv, -0.035 * lv); }
    // pente : falaise à strates
    const sl = gi > 0 && gj > 0 && gi < NX - 1 && gj < NY - 1 ? Math.max(Math.abs(hG[k + 1] - hG[k - 1]), Math.abs(hG[k + NX] - hG[k - NX])) * S / 2 : 0;
    void sl;   // la falaise (roche, rebord d'herbe) est dessinée au pixel près dans le shader, d'après la hauteur
    // rampe : terre tassée au milieu
    if (rG[k] > 0.2) { tmp.lerp(dirt, THREE.MathUtils.smoothstep(rG[k], 0.35, 0.7) * 0.75); }
    // lit des rivières
    if (mG[k] > 0.05) tmp.lerp(bed, THREE.MathUtils.smoothstep(mG[k], 0.2, 0.7));
    colors[p] = tmp.r; colors[p + 1] = tmp.g; colors[p + 2] = tmp.b; info[k * 2] = rG[k]; info[k * 2 + 1] = mG[k];
  }
  for (let e = 0; e < F.n; e++) { const k = NX * NY + e; pos[k * 3] = OX + F.fx[e] / S; pos[k * 3 + 1] = fineH(F, e); pos[k * 3 + 2] = -(OY + F.fy[e] / S); info[k * 2] = bilin(rG, 1, 0, F.fx[e], F.fy[e]); info[k * 2 + 1] = F.m[e]; }
  let nb = 0; for (let k = 0; k < NX * NY; k++) nb += F.cells[k];
  const index = new Uint32Array(((NX - 1) * (NY - 1) + nb * (FN * FN - 1)) * 6); let q = 0;
  // carré a b / c d, coupé dans le sens de la pente la plus douce : la diagonale suit le bord au lieu de le hacher
  const quad = (a: number, b: number, c: number, d: number) => { if (Math.abs(pos[a * 3 + 1] - pos[d * 3 + 1]) <= Math.abs(pos[b * 3 + 1] - pos[c * 3 + 1])) { index[q++] = a; index[q++] = d; index[q++] = c; index[q++] = a; index[q++] = b; index[q++] = d; } else { index[q++] = a; index[q++] = b; index[q++] = c; index[q++] = b; index[q++] = d; index[q++] = c; } };
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; if (F.cells[a]) fineQuads(F, i, j, (k) => k, (n) => NX * NY + n, quad); else quad(a, a + 1, a + NX, a + NX + 1); }
  const geo = new THREE.BufferGeometry(); TERR_GEO = geo; ORIG_COL = colors.slice(); PAT_ARR = new Float32Array(NV * 2); PAT_C2 = new Float32Array(NV * 3); repaintAllPaths(colors); fineColors(colors, 0, 0, W, H);
  geo.setAttribute('pat', new THREE.BufferAttribute(PAT_ARR, 2)); geo.setAttribute('patc', new THREE.BufferAttribute(PAT_C2, 3));
  geo.setAttribute('info', new THREE.BufferAttribute(info, 2));
  // paroi qui tombe droit dans la mer : pas d'herbe au pied des étages (avant : un trait vert au milieu de la falaise)
  const mer = new Float32Array(NV); for (let j = 4; j < NY - 4; j++) for (let i = 4; i < NX - 4; i++) { const k = j * NX + i; if (hG[k] < 0.3) continue; let lo = 9; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]]) { const q = k + b * NX + a; if (mG[q] < 0.05) lo = Math.min(lo, hG[q]); } if (lo < -0.05) mer[k] = 1; }
  geo.setAttribute('mer', new THREE.BufferAttribute(mer, 1));
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1)); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
  const det = detailTex();
  mat.onBeforeCompile = (sh) => {
    // sols des chemins : vrais motifs (pavés, briques, dalles, planches, gravier, chevrons, pierre de taille) avec joints
    sh.vertexShader = sh.vertexShader.replace('#include <color_pars_vertex>', '#include <color_pars_vertex>\nattribute vec2 pat; attribute vec3 patc; attribute vec2 info; attribute float mer; varying float vMer; varying vec2 vPat; varying vec3 vPatC; varying vec2 vInfo;').replace('#include <color_vertex>', '#include <color_vertex>\nvPat = pat; vPatC = patc; vMer = mer; vInfo = info;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_pars_fragment>', `#include <color_pars_fragment>
      varying vec2 vPat; varying vec3 vPatC; varying vec2 vInfo; varying float vMer;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec2 h22(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      // voronoï : x = distance au joint, y = identifiant de la pierre
      vec2 vor(vec2 p, float jit) { vec2 g = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0; float id = 0.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)); vec2 r = o + 0.5 + (h22(g + o) - 0.5) * jit - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; id = h21(g + o); } else if (d < d2) d2 = d; }
        return vec2(sqrt(d2) - sqrt(d1), id); }
      // renvoie (joint 0..1, teinte de la pierre 0..1)
      vec2 pattern(float k, vec2 p) {
        if (k < 1.5) { vec2 v = vor(p * 3.4, 0.75); return vec2(1.0 - smoothstep(0.04, 0.13, v.x), v.y); }                      // pavés
        if (k < 2.5) { vec2 q = p * vec2(4.0, 8.0); q.x += step(1.0, mod(floor(q.y), 2.0)) * 0.5; vec2 f = fract(q); float m = min(min(f.x, 1.0 - f.x) * 0.5, min(f.y, 1.0 - f.y)); return vec2(1.0 - smoothstep(0.02, 0.07, m), h21(floor(q))); }   // briques
        if (k < 3.5) { vec2 v = vor(p * 1.5, 0.95); return vec2(1.0 - smoothstep(0.03, 0.09, v.x), v.y); }                      // dalles irrégulières
        if (k < 4.5) { vec2 q = p * vec2(1.2, 5.0); q.x += h21(vec2(0.0, floor(q.y))) * 3.0; vec2 f = fract(q); float m = min(min(f.x, 1.0 - f.x) * 0.25, min(f.y, 1.0 - f.y)); return vec2(1.0 - smoothstep(0.015, 0.05, m), h21(floor(q))); }   // planches
        if (k < 5.5) { vec2 v = vor(p * 14.0, 1.0); return vec2((1.0 - smoothstep(0.05, 0.2, v.x)) * 0.7, v.y); }               // gravier
        if (k < 6.5) { vec2 q = mat2(0.7071, 0.7071, -0.7071, 0.7071) * p * 6.0; vec2 c = floor(q), f = q - c; float m = mod(c.x - c.y, 4.0); bool ho = m < 1.5;   // chevrons : briques couchées et debout, deux cases chacune
          vec2 org = ho ? vec2(c.x - step(0.5, m), c.y) : vec2(c.x, c.y - step(m, 2.5)); vec2 b = ho ? vec2(f.x + step(0.5, m), f.y) : vec2(f.y + step(m, 2.5), f.x);
          float d = min(min(b.x, 2.0 - b.x), min(b.y, 1.0 - b.y)); return vec2(1.0 - smoothstep(0.03, 0.11, d), h21(org + (ho ? 0.0 : 31.0))); }
        vec2 q = p * vec2(1.6, 2.6); q.x += step(1.0, mod(floor(q.y), 2.0)) * 0.5; vec2 f = fract(q); float m = min(min(f.x, 1.0 - f.x) * 0.6, min(f.y, 1.0 - f.y)); return vec2(1.0 - smoothstep(0.02, 0.06, m), h21(floor(q)));   // pierre de taille
      }`).replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
      { float pk = floor(vPat.x + 0.5); float aw = fwidth(vPat.y) * 0.9 + 0.012; float we = vPat.y + (h21(floor(vWP.xz * 5.0)) - 0.5) * 0.07; float pw = smoothstep(0.5 - aw, 0.5 + aw, we);
        if (pk > 0.5 && pw > 0.001) { vec2 pt = pattern(pk, vWP.xz); vec3 base = diffuseColor.rgb;
          vec3 stone = mix(base, vPatC, smoothstep(0.35, 1.0, pt.y) * 0.85) * (0.9 + 0.18 * pt.y);
          vec3 joint = base * 0.45; vec3 sol = mix(stone, joint, pt.x);
          // bordure de petites pierres (ou planche de rive) au bord du chemin et entre deux sols différents
          float rive = max(1.0 - smoothstep(0.74, 0.74 + 2.0 * aw, we), smoothstep(0.03, 0.08, abs(vPat.x - pk)));
          if (rive > 0.01) { vec2 bv = vor(vWP.xz * 4.6, 0.7); vec3 bc = vPatC * (0.95 + 0.4 * bv.y); if (pk > 3.5 && pk < 4.5) { bv.x = 1.0; bc = vPatC * 0.8; } sol = mix(sol, mix(vPatC * 0.5, bc, smoothstep(0.05, 0.14, bv.x)), rive); }
          float fp = matF * (1.0 - smoothstep(0.03, 0.14, fwidth(vWP.x) + fwidth(vWP.z))), gr = matF > 0.5 ? texture2D(tBri, vWP.xz * 0.61 + 0.3).a : 0.5, us = texture2D(tDet, vWP.xz * 0.31).g;
          sol *= 1.0 + fp * (0.42 * (gr - 0.5) + 0.12 * (sBri.a - 0.5)); sol *= mix(0.9, 1.07, smoothstep(0.3, 0.7, us));                       // grain de la pierre, usure par plaques
          sol = mix(sol, sol * vec3(0.72, 0.86, 0.6), pt.x * smoothstep(0.55, 0.72, us) * 0.8 * (1.0 - snow));                                // un peu de mousse dans les joints
          hBos = pw * (0.016 * (1.0 - pt.x) + 0.006 * pt.y + 0.005 * gr);                                                                     // pierres bombées : le relief suit les joints
          diffuseColor.rgb = mix(base * mix(1.0, 0.8, smoothstep(0.3, 0.5, we)), sol, pw); } }`);
    sh.uniforms.tDet = { value: det }; sh.uniforms.tTuft = { value: tuftTex() }; sh.uniforms.mouille = METEO.mouille; sh.uniforms.pluie = METEO.pluie; sh.uniforms.cielM = METEO.ciel; sh.uniforms.tpsM = WIND.t; sh.uniforms.tSem = { value: snowy ? semisN() : semisTex(season) }; sh.uniforms.matF = MATIERE; const cs = cartesSols(); sh.uniforms.tRel = { value: cs.relief }; sh.uniforms.tBri = { value: cs.brins }; sh.uniforms.tSab = { value: semisSable() }; sh.uniforms.snow = { value: season === 'hiver' ? 1 : 0 }; sh.uniforms.grid = GRID_U; sh.uniforms.rkA = { value: new THREE.Vector3(cliffA.r, cliffA.g, cliffA.b) }; sh.uniforms.rkB = { value: new THREE.Vector3(cliffB.r, cliffB.g, cliffB.b) }; sh.uniforms.rkS = { value: snowCliff ? 1 : 0 };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform sampler2D tDet; uniform float snow; uniform float grid; uniform vec3 rkA; uniform vec3 rkB; uniform float rkS; uniform sampler2D tTuft; uniform sampler2D tSem; uniform float mouille; uniform float tpsM; uniform vec3 cielM; float vFlaq = 0.0; float vMou = 0.0; float vRock = 0.0; float vLip = 0.0; float sTuft = 0.0; uniform float matF; uniform sampler2D tRel; uniform sampler2D tBri; uniform sampler2D tSab; float kHer = 0.0, kSab = 0.0, kNei = 0.0; vec4 sBri = vec4(0.5); float hBos = 0.0;\n' + RONDS_GLSL + CLIFF_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float d1 = texture2D(tDet, vWP.xz * 0.045).r, d2 = texture2D(tDet, vWP.xz * 0.23 + 0.37).g, d3 = texture2D(tDet, vWP.xz * 0.9).b;
      float flatk = smoothstep(0.55, 0.9, vWN.y);
      diffuseColor.rgb *= mix(0.9, 1.1, d1) * mix(0.94, 1.06, d2) * mix(1.0, mix(0.93, 1.05, d3), flatk);
      // herbe : petites touffes de trois brins en éventail, semées par nappes (deux tons), et de rares fleurettes
      float gk = flatk * smoothstep(0.03, 0.12, diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * (1.0 - smoothstep(0.02, 0.2, vPat.y)); gk = min(gk, 1.0);
      float px = fwidth(vWP.x) + fwidth(vWP.z); vec3 sBase = diffuseColor.rgb;
      if (matF > 0.5) sBri = texture2D(tBri, vWP.xz / ${SOL_M.toFixed(1)}); float fin = matF * (1.0 - smoothstep(0.03, 0.16, px));   // la matière fine s'efface au loin
      // sable : grains, rides et petites choses échouées
      kSab = flatk * smoothstep(0.02, 0.14, sBase.r - sBase.b) * smoothstep(-0.03, 0.03, sBase.r - sBase.g) * (1.0 - smoothstep(0.02, 0.2, vPat.y)) * (1.0 - smoothstep(0.02, 0.1, vInfo.x)) * smoothstep(-0.45, -0.1, vWP.y);
      if (kSab > 0.01) {
        diffuseColor.rgb *= 1.0 + kSab * fin * (sBri.a - 0.5) * 0.34; diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.95, 0.93, 0.9), vec3(1.035, 1.03, 1.02), smoothstep(0.35, 0.65, d2)), kSab);
        vec4 sb = texture2D(tSab, mat2(0.92, 0.39, -0.39, 0.92) * vWP.xz * 0.125); diffuseColor.rgb = mix(diffuseColor.rgb, pow(sb.rgb / max(sb.a, 0.004), vec3(2.2)), sb.a * kSab * smoothstep(0.0, 0.15, vWP.y) * (1.0 - smoothstep(0.1, 0.35, px)));
      }
      kHer = gk;
      if (gk > 0.01) {
        diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.80, 0.86, 0.80), vec3(1.17, 1.11, 1.05), smoothstep(0.25, 0.8, sBri.b)), gk * fin * (1.0 - snow));   // brins : creux plus sombres, pointes claires
        float near = 1.0 - smoothstep(0.06, 0.2, px);
        float nap = texture2D(tDet, vWP.xz * 0.11 + 0.21).r;
        if (near > 0.01) {
          vec2 tf = texture2D(tTuft, vWP.xz * 0.1).rg; float dk = tf.r * (0.35 + 0.65 * smoothstep(0.40, 0.55, nap)), lt = tf.g * (0.35 + 0.65 * smoothstep(0.60, 0.45, nap));
          sTuft = dk * near;   // quelques brins percent la neige
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.66, 0.82, 0.68), dk * 0.7 * gk * near);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.3, 1.17, 1.05), lt * 0.62 * gk * near);
        }
        diffuseColor.rgb *= mix(vec3(0.93, 0.955, 0.95), vec3(1.06, 1.035, 0.98), smoothstep(0.38, 0.62, nap));
        float semN = (1.0 - smoothstep(0.1, 0.35, px)) * (1.0 - snow) * gk;
        if (semN > 0.01) { vec4 sm = texture2D(tSem, mat2(0.8, 0.6, -0.6, 0.8) * vWP.xz * 0.1);   // trèfles, pâquerettes, feuilles
          diffuseColor.rgb = mix(diffuseColor.rgb, pow(sm.rgb / max(sm.a, 0.004), vec3(2.2)), sm.a * semN * 0.94); }
      }
      if (grid > 0.0) { vec2 gq = abs(fract(vWP.xz) - 0.5); float gl = smoothstep(0.455, 0.49, max(gq.x, gq.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.98, 0.9), gl * 0.55 * grid * flatk); }
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 1.04, 0.9), (d1 - 0.5) * 0.6);
      // falaises : tout se lit d'après la hauteur dans l'étage (0 = pied, 1 = plateau). Le sol plat est toujours à 0 : aucun débordement possible.
      float fl = (vWP.y - 0.54) / 1.5; float ff = fract(fl + 0.004) - 0.004;
      vec2 side = abs(normalize(vWN.xz + 1e-4)); float sx = smoothstep(0.35, 0.65, side.x / (side.x + side.y));
      float hz = mix(vWP.x, vWP.z, step(0.5, sx)); float hz2 = vWP.x * 0.7 + vWP.z * 0.7;
      float inl = step(0.54, vWP.y) * (1.0 - smoothstep(0.08, 0.3, vInfo.x));
      float lip = 0.80 - 0.10 * abs(sin(hz2 * 4.7 + sin(hz2 * 1.9) * 1.3)) - 0.05 * abs(sin(hz2 * 11.3 + 1.7));   // rebord d'herbe qui retombe en festons
      float foot = 0.05 + 0.05 * abs(sin(hz2 * 6.1 + sin(hz2 * 2.3))); foot = mix(foot, -0.1, step(0.4, vMer) * step(vWN.y, 0.8));
      float aa = max(fwidth(fl), 0.004);
      float rock = inl * smoothstep(foot - aa, foot + aa, ff) * (1.0 - smoothstep(lip - aa, lip + aa, ff));
      float bank = smoothstep(0.02, 0.10, vInfo.y);                                                   // berges : terre
      rock = max(rock * (1.0 - bank), bank * step(0.3, vWP.y) * 0.9);
      rock = max(rock, (1.0 - smoothstep(0.42, 0.56, vWN.y)) * smoothstep(-0.15, 0.1, vWP.y) * (1.0 - inl));   // falaises qui tombent dans la mer
      vRock = rock; vLip = inl * (1.0 - bank) * smoothstep(lip - aa, lip + aa, ff);
      if (rock > 0.001) {
        vec3 rc = mix(cliffCol(vWP.x, vWP.y), cliffCol(vWP.z + 17.0, vWP.y), sx);
        vec3 r3 = mix(rkB, rkA, rc.x) * mix(0.93, 1.07, d2);
        r3 = mix(r3, r3 * vec3(1.16, 1.12, 1.05), rc.y);                                              // veines claires
        r3 = mix(r3, mix(vec3(0.62, 0.55, 0.47), vec3(0.78, 0.72, 0.63), d3), rc.z);                   // quelques pierres prises dans la terre
        float gp = matF > 0.5 ? mix(texture2D(tBri, vWP.xy * 0.45).a, texture2D(tBri, vWP.zy * 0.45 + 0.4).a, sx) : 0.5, gb = mix(texture2D(tDet, vWP.xy * 0.33).g, texture2D(tDet, vWP.zy * 0.33 + 0.4).g, sx), fr = matF * (1.0 - smoothstep(0.04, 0.2, px));
        r3 *= 1.0 + fr * 0.5 * (gp - 0.5); r3 *= mix(0.88, 1.1, smoothstep(0.3, 0.7, gb));             // grain de la terre et de la pierre, taches d'usure
        hBos = rock * (0.05 * rc.x + 0.02 * rc.z + 0.012 * gp);
        r3 *= mix(1.0, 0.62, inl * smoothstep(lip - 0.13, lip, ff));                                   // ombre portée du rebord
        r3 *= mix(0.8, 1.0, smoothstep(0.0, 0.3, ff));
        r3 = mix(r3, vec3(0.6, 0.64, 0.68), rkS * 0.25);
        diffuseColor.rgb = mix(diffuseColor.rgb, r3, rock);
      }
      diffuseColor.rgb *= 1.0 + 0.10 * vLip * (1.0 - smoothstep(0.0, 0.16, ff - lip));                 // liseré clair sur l'arête
      diffuseColor.rgb *= 1.0 - 0.22 * inl * (1.0 - rock) * smoothstep(0.004, 0.05, ff) * (1.0 - step(0.5, ff));   // ombre douce au pied
      // neige douce : givre léger partout + plaques aux bords irréguliers et fondus (plus d'effet « autocollant »)
      float topk = max(max(flatk, vLip), inl * smoothstep(0.08, 0.25, vWN.y) * (1.0 - smoothstep(max(foot, 0.01), max(foot, 0.01) + 0.02, abs(ff)))) * (1.0 - vRock);   // la neige va jusqu'à l'arête (avant : liseré vert au coin des plateaux)
      float snField = d1 + (d2 - 0.5) * 0.3 + (d3 - 0.5) * 0.12;
      float snPatch = smoothstep(-0.06, 0.10, snField) * (1.0 - 0.6 * sTuft);
      float sn = snow * snPatch * topk * 0.96 * smoothstep(0.12, 0.40, vWP.y + (d2 - 0.5) * 0.5 + (d3 - 0.5) * 0.16) * (1.0 - 0.75 * smoothstep(0.1, 0.5, vPat.y));
      vec3 snowCol = mix(vec3(0.60, 0.72, 0.89), vec3(0.83, 0.87, 0.92), smoothstep(0.25, 0.6, snField)) * mix(0.97, 1.03, d3);
      snowCol *= 1.0 + 0.05 * fin * (sBri.a - 0.5);
      { vec4 sm = texture2D(tSem, mat2(0.8, 0.6, -0.6, 0.8) * vWP.xz * 0.1); snowCol = mix(snowCol, pow(sm.rgb / max(sm.a, 0.004), vec3(2.2)), snow * sm.a * (1.0 - smoothstep(0.1, 0.35, px)) * 0.8); }   // pas dans la neige, aiguilles, feuilles
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(0.56, 0.53, 0.36), 0.62 * max(gk, smoothstep(0.02, 0.12, diffuseColor.g - diffuseColor.r) * (1.0 - vRock))), snow);   // sous la neige qui s'amincit : herbe d'hiver, paille pâle (avant : taches vert vif)
      kNei = sn; kSab *= 1.0 - sn; kHer *= 1.0 - snow;
      diffuseColor.rgb = mix(diffuseColor.rgb, snowCol, sn);
      // après l'averse : sol plus foncé et satiné, flaques qui reflètent le ciel, ronds des gouttes
      vMou = mouille * (1.0 - snow) * smoothstep(-0.2, 0.35, vWP.y);
      if (vMou > 0.01) { diffuseColor.rgb *= 1.0 - 0.2 * vMou;
        float fq = texture2D(tDet, vWP.xz * 0.085 + 0.63).r * 0.75 + d2 * 0.25; vFlaq = smoothstep(0.685, 0.70, fq + 0.03 * vMou) * smoothstep(0.3, 0.9, vMou) * flatk * (1.0 - vRock) * step(ff, 0.03) * (1.0 - smoothstep(0.0, 0.02, vInfo.y));
        if (vFlaq > 0.01) { vec3 fl3 = mix(diffuseColor.rgb * 0.55, cielM, 0.42) + 0.35 * pluie * ronds(vWP.xz * 1.6, tpsM); diffuseColor.rgb = mix(diffuseColor.rgb, fl3, vFlaq * 0.85); } }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(roughnessFactor, 0.62, vMou * 0.8), 0.12, vFlaq);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float pxn = fwidth(vWP.x) + fwidth(vWP.z), fn = matF - matF * smoothstep(0.05, 0.25, pxn);
        if (fn > 0.01 && kHer + kSab + kNei > 0.01) { vec4 rl = texture2D(tRel, vWP.xz / ${SOL_M.toFixed(1)}) * 2.0 - 1.0; vec2 hb = sBri.rg * 2.0 - 1.0;   // relief fin : rides, congères, brins
          vec2 pn = rl.rg * kSab * 2.3 + rl.ba * 0.6 * kNei * 3.6 + hb * kHer * 0.34; normal = normalize(normal - fn * (viewMatrix * vec4(pn.x, 0.0, pn.y, 0.0)).xyz); } }
      if (vRock + vLip > 0.01) { // relief : la paroi est éclairée comme un mur en colonnes arrondies, le rebord d'herbe comme un sol plat
        vec3 wn = normalize(vWN); vec2 hn = normalize(wn.xz + 1e-4);
        float u = vWP.x * -hn.y + vWP.z * hn.x; vec3 tg = vec3(-hn.y, 0.0, hn.x);
        float sxn = smoothstep(0.35, 0.65, abs(hn.x) / (abs(hn.x) + abs(hn.y))); float fx = mix(flute(vWP.x), flute(vWP.z + 17.0), sxn) * (sxn > 0.5 ? sign(tg.z) : sign(tg.x));
        vec3 rn = normalize(vec3(hn.x, 0.28, hn.y) + tg * fx * 0.55);
        wn = normalize(mix(wn, rn, vRock * 0.85)); wn = normalize(mix(wn, vec3(0.0, 1.0, 0.0), vLip * 0.8));
        normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }
      { float fb = matF * (1.0 - smoothstep(0.04, 0.2, fwidth(vWP.x) + fwidth(vWP.z))); if (hBos > 0.0 && fb > 0.01) { vec3 bx = dFdx(-vViewPosition), by = dFdy(-vViewPosition), r1 = cross(by, normal), r2 = cross(normal, bx); float dt = dot(bx, r1);
          vec3 gr = sign(dt) * (dFdx(hBos) * r1 + dFdy(hBos) * r2); normal = normalize(mix(normal, normalize(abs(dt) * normal - gr), 0.8 * fb)); } }`);
  };
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.name = 'terrain';
  return mesh;
}

// texture d'eau qui défile (reflets dessinés)
function waterTexture(streaks = 40) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < streaks; k++) {
    const x = Math.random() * 128, y = Math.random() * 128, w = 6 + Math.random() * 16;
    g.fillStyle = 'rgba(205,242,255,0.95)'; g.beginPath(); g.ellipse(x, y, w, 1.5, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse((x + 64) % 128, y, w, 1.5, 0, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

let SEMN: THREE.CanvasTexture | null = null; const semisN = () => (SEMN ??= semisNeige());
/** petites choses peintes dans l'herbe (10 m de côté, sans raccord) : tapis de trèfles, pâquerettes en bouquets, pétales ou feuilles selon la saison */
let SEMIS: { k: Season; t: THREE.CanvasTexture } | null = null;
function semisTex(season: Season) {
  if (SEMIS?.k === season) return SEMIS.t; SEMIS?.t.dispose();
  const N = 2048, PX = N / 10, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!; let sd = 77; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  /** dessine f centré en (x,y) mètres, recopié de l'autre côté si ça touche un bord */
  const at = (x: number, y: number, rad: number, rot: number, f: () => void) => { for (const dx of [-10, 0, 10]) for (const dy of [-10, 0, 10]) { const X = x + dx, Y = y + dy; if (X < -rad || Y < -rad || X > 10 + rad || Y > 10 + rad) continue; g.save(); g.translate(X * PX, Y * PX); g.rotate(rot); g.scale(PX, PX); f(); g.restore(); } };
  const pick = (a: string[]) => a[Math.floor(R() * a.length)];
  const autumn = season === 'automne', spring = season === 'printemps';
  // tapis de trèfles : feuilles à trois lobes, serrées au centre, avec leur ombre
  const greens = autumn ? ['#8a9a3a', '#9aa845', '#7d8c36'] : ['#5aa83e', '#68b848', '#7cc954', '#54a03c'];
  const clover = (x: number, y: number, s: number) => { const col = pick(greens), rot = R() * 6.28; at(x, y, 0.1, rot, () => {
    for (const [dy, fill] of [[0.012, 'rgba(44,96,38,0.34)'], [0, col]] as [number, string][]) { g.fillStyle = fill; for (let q = 0; q < 3; q++) { g.save(); g.translate(0, dy); g.rotate((q / 3) * Math.PI * 2); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-s * 0.9, -s * 0.35, -s * 0.75, -s * 1.35, 0, -s * 0.98); g.bezierCurveTo(s * 0.75, -s * 1.35, s * 0.9, -s * 0.35, 0, 0); g.fill(); g.restore(); } }
    g.strokeStyle = 'rgba(214,240,170,0.6)'; g.lineWidth = s * 0.13; for (let q = 0; q < 3; q++) { g.save(); g.rotate((q / 3) * Math.PI * 2); g.beginPath(); g.moveTo(-s * 0.36, -s * 0.62); g.quadraticCurveTo(0, -s * 0.8, s * 0.36, -s * 0.62); g.stroke(); g.restore(); } }); };
  const daisy = (x: number, y: number, s: number, col: string, heart: string) => { const rot = R() * 6.28, n = 8; at(x, y, 0.1, rot, () => {
    g.fillStyle = 'rgba(38,84,34,0.45)'; g.beginPath(); g.ellipse(s * 0.12, s * 0.2, s * 1.02, s * 1.02, 0, 0, 7); g.fill();
    g.fillStyle = col; for (let q = 0; q < n; q++) { g.save(); g.rotate((q / n) * Math.PI * 2); g.beginPath(); g.ellipse(0, -s * 0.62, s * 0.25, s * 0.42, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = heart; g.beginPath(); g.arc(0, 0, s * 0.3, 0, 7); g.fill(); }); };
  for (let k = 0; k < 11; k++) { const cx = R() * 10, cy = R() * 10, rr = 0.35 + R() * 0.45, n = Math.round(rr * rr * 260); for (let q = 0; q < n; q++) { const a = R() * 6.28, d = Math.pow(R(), 0.6) * rr * (0.8 + 0.25 * Math.sin(a * 3 + k)); clover(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, 0.03 + R() * 0.017); } }
  const dcol = autumn ? ['#fff4d8', '#f2c8e0'] : spring ? ['#ffffff', '#ffd9e6', '#fff3a8'] : ['#ffffff', '#ffffff', '#fff0b8'];
  for (let k = 0; k < (spring ? 13 : autumn ? 4 : 9); k++) { const cx = R() * 10, cy = R() * 10, n = 3 + Math.floor(R() * 5), col = pick(dcol); for (let q = 0; q < n; q++) { const a = R() * 6.28, d = 0.08 + Math.sqrt(R()) * 0.38; daisy(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.036 + R() * 0.018, col, col === '#fff3a8' ? '#f0a83a' : '#f7c43a'); } }
  // printemps : pétales roses ; automne : feuilles tombées
  if (spring || autumn) for (let k = 0; k < (autumn ? 150 : 90); k++) { const s = autumn ? 0.05 + R() * 0.035 : 0.022 + R() * 0.012, col = autumn ? pick(['#d9822b', '#c4532a', '#e0a83a', '#b8662c']) : pick(['#ffc3d6', '#ffd9e4', '#ffb0ca']); at(R() * 10, R() * 10, 0.12, R() * 6.28, () => {
    for (const [d, f] of [[0.01, 'rgba(38,74,34,0.4)'], [0, col]] as [number, string][]) { g.fillStyle = f; g.beginPath(); g.moveTo(0, -s + d); g.quadraticCurveTo(s * 0.8, -s * 0.2 + d, 0, s + d); g.quadraticCurveTo(-s * 0.8, -s * 0.2 + d, 0, -s + d); g.fill(); }
    if (autumn) { g.strokeStyle = 'rgba(110,50,20,0.55)'; g.lineWidth = 0.005; g.beginPath(); g.moveTo(0, -s * 0.8); g.lineTo(0, s * 1.25); g.stroke(); } }); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.premultiplyAlpha = true; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; SEMIS = { k: season, t }; return t;
}

/** hiver : couche de neige sur ce qui regarde le ciel en hauteur (toits, cheminées, auvents) d'un bâtiment posé à la hauteur y0 */
export function snowRoof(g: THREE.Object3D, y0: number) {
  const done = new Map<THREE.Material, THREE.Material>(), base = { value: y0 };
  g.traverse((o: any) => {
    const m = o.material as THREE.MeshStandardMaterial; if (!o.isMesh || Array.isArray(m) || !m.isMeshStandardMaterial || m.transparent || (o.name && !/^(roof|slab|cornice|entab|cap|c$)/.test(o.name)) || m.userData.abri) return;   // pièces nommées = animées, sauf celles du toit du musée (il restait sans neige)
      // `abri` : matière sous un toit, la neige n'y tombe pas
    let c = done.get(m) as THREE.MeshStandardMaterial;
    if (!c) { c = m.clone(); done.set(m, c);
      const toit = { value: m.userData.tiles ? 1 : 0 };
      c.onBeforeCompile = (sh) => { sh.uniforms.snB = base; sh.uniforms.snT = toit; sh.uniforms.snD = { value: detailTex() };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnP; varying float vSnN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSnP = (modelMatrix * vec4(position, 1.0)).xyz; vSnN = normalize(mat3(modelMatrix) * normal).y;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSnP; varying float vSnN; uniform float snB, snT; uniform sampler2D snD;').replace('#include <color_fragment>', `#include <color_fragment>
          { float wv = sin(vSnP.x * 3.1 + vSnP.z * 2.3) * 0.5 + sin(vSnP.z * 5.3 - vSnP.x * 1.7) * 0.3; float snRelief = 1.0;
            #ifdef USE_MAP
              snRelief = clamp(0.82 + 0.5 * dot(sampledDiffuseColor.rgb, vec3(0.333)), 0.84, 1.04);   // les rangs de tuiles se devinent sous la neige
            #endif
            float haut = smoothstep(1.35, 1.6, vSnP.y - snB), k = smoothstep(0.42, 0.56, abs(vSnN) + wv * 0.1) * haut;
            // grand toit de tuiles : congères douces, quelques rangs découverts, et une tranche de neige bleutée au bord (épaisseur)
            float dr = texture2D(snD, vSnP.xz * 0.11 + 0.2).g, dt = texture2D(snD, vSnP.xz * 0.37).g, tr = snT * haut * (1.0 - smoothstep(0.3, 0.55, abs(vSnN)));
            if (snT > 0.5) { wv = clamp((dr - 0.5) * 4.0 + (dt - 0.5) * 1.6, -1.0, 1.0); snRelief = mix(snRelief, 1.0, 0.55 + 0.4 * smoothstep(-0.2, 0.5, wv)); k *= 1.0 - 0.8 * smoothstep(0.62, 0.95, -wv); }
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.62, 0.72, 0.88), vec3(0.86, 0.90, 0.95), 0.5 + 0.5 * wv) * snRelief, k * 0.94);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.67, 0.86), tr); }`); }; }
    o.material = c;
  });
}

/** quadrillage d'aménagement (vue de dessus) */
export const GRID_U = { value: 0 };
export function buildWater(season: Season, ground: Ground = 'normal') {
  const group = new THREE.Group(); group.name = 'water';
  const winter = season === 'hiver' || ground === 'snow';
  const tex = waterTexture(); tex.repeat.set(40, 40);
  const seaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, transparent: true, opacity: 0.74, roughness: 0.15, metalness: 0.05, depthWrite: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshBasicMaterial({ color: 0x2a7cac })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.64; group.add(floor);
  // mer façon AC : couleur selon la profondeur (turquoise clair près du sable → bleu au large) + lignes de vagues qui longent la côte
  // rouge : profondeur ; vert : embouchure des rivières, où la mer apparaît en fondu (sinon un carré d'écume et une ligne nette s'y dessinaient)
  const dep = new Uint8Array(NX * NY * 2); for (let k = 0; k < NX * NY; k++) { const p = SEA_Y - hG[k], r = Math.min(1, Math.max(0, mG[k]) * 1.5); dep[k * 2] = Math.round(255 * Math.max(0.46 * r, Math.min(1, p / 1.6))); dep[k * 2 + 1] = Math.round(255 * r * (1 - THREE.MathUtils.smoothstep(p, 0.02, 0.27))); }
  const depTex = new THREE.DataTexture(dep, NX, NY, THREE.RGFormat, THREE.UnsignedByteType); depTex.unpackAlignment = 1; depTex.magFilter = depTex.minFilter = THREE.LinearFilter; depTex.needsUpdate = true;
  const seaT = { value: 0 };
  seaMat.onBeforeCompile = (sh) => {
    sh.uniforms.pluie = METEO.pluie; sh.uniforms.tCau = { value: causticTex() }; sh.uniforms.depTex = { value: depTex }; sh.uniforms.seaT = seaT; sh.uniforms.gridO = { value: new THREE.Vector4(OX, OY, NX, NY) }; sh.uniforms.gridS = { value: S };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSeaP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSeaP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSeaP; uniform sampler2D depTex; uniform float seaT; uniform vec4 gridO; uniform float gridS;\n' + WATER_GLSL)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 gq = vec2((vSeaP.x - gridO.x) * gridS, (-vSeaP.z - gridO.y) * gridS) / gridO.zw; vec2 dg = (gq.x < 0.0 || gq.y < 0.0 || gq.x > 1.0 || gq.y > 1.0) ? vec2(1.0, 0.0) : texture2D(depTex, gq).rg;
        dg = mix(vec2(1.0, 0.0), dg, smoothstep(0.0, 0.09, min(min(gq.x, 1.0 - gq.x), min(gq.y, 1.0 - gq.y)))); float d = dg.r;   // bord de la carte des profondeurs : fondu vers le large (avant : une ligne droite dans la mer)
        float far = smoothstep(0.0, 1.0, d);
        vec3 shallow = vec3(0.50, 0.88, 0.84), mid = vec3(0.20, 0.70, 0.80), deepc = vec3(0.08, 0.42, 0.70);
        vec3 sc = mix(shallow, mid, smoothstep(0.0, 0.35, d)); sc = mix(sc, deepc, smoothstep(0.35, 1.0, d));
        float wl = sin(d * 26.0 - seaT * 1.6 + sin(vSeaP.x * 0.35 + vSeaP.z * 0.2) * 0.8); float line = smoothstep(0.90, 0.985, wl) * smoothstep(0.22, 0.62, wn2(vSeaP.xz * vec2(0.55, 0.7) + vec2(seaT * 0.05, 3.0)) + 0.25 * wn2(vSeaP.xz * 2.6)) * (1.0 - smoothstep(0.08, 0.45, d)) * step(0.015, d);
        float shore = 0.35 * (1.0 - smoothstep(0.0, 0.035, d));
        diffuseColor.rgb = mix(sc * mix(0.94, 1.06, diffuseColor.r), vec3(1.0), max(line * 0.75, shore * 0.85));
        float cau = caustic(vSeaP.xz * 0.9, seaT) * smoothstep(0.3, 0.7, wn2(vSeaP.xz * 0.45 + seaT * 0.1)) * (1.0 - smoothstep(0.45, 0.95, d)); diffuseColor.rgb += vec3(0.10, 0.12, 0.10) * cau;
        diffuseColor.rgb += 0.05 * caustic(vSeaP.xz * 0.16 + 9.0, seaT * 0.6) * smoothstep(0.5, 1.0, d) * smoothstep(90.0, 30.0, length(vSeaP.xz - cameraPosition.xz));
        if (pluie > 0.01) diffuseColor.rgb += 0.3 * pluie * ronds(vSeaP.xz, seaT) * smoothstep(34.0, 14.0, length(vSeaP.xz - cameraPosition.xz));
        diffuseColor.a = (mix(0.55, 0.92, far) + line * 0.3) * (1.0 - dg.g);`);
  };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.y = SEA_Y; sea.renderOrder = 1; sea.userData.noAO = true; group.add(sea);
  // vagues qui montent sur le sable et se retirent : une nappe posée sur la plage, dont le bord suit la hauteur du sol
  const fpos: number[] = [], fsol: number[] = [], fidx: number[] = []; const fmap = new Int32Array(NX * NY).fill(-1);
  const addV = (k: number) => { if (fmap[k] >= 0) return fmap[k]; const gi = k % NX, gj = Math.floor(k / NX); fpos.push(OX + gi / S, Math.max(hG[k], SEA_Y) + 0.012, -(OY + gj / S)); fsol.push(hG[k] - SEA_Y, 1 - THREE.MathUtils.smoothstep(mG[k], 0.02, 0.3)); fmap[k] = fpos.length / 3 - 1; return fmap[k]; };
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const ks = [j * NX + i, j * NX + i + 1, (j + 1) * NX + i, (j + 1) * NX + i + 1];
    if (!ks.some((k) => hG[k] > SEA_Y - 0.2 && hG[k] < SEA_Y + 0.14 && mG[k] < 0.3)) continue;
    const v = ks.map(addV); fidx.push(v[0], v[1], v[2], v[1], v[3], v[2]);
  }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3)); fg.setAttribute('sol', new THREE.Float32BufferAttribute(fsol, 2)); fg.setIndex(fidx); fg.computeVertexNormals();
  const foamMat = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  foamMat.onBeforeCompile = (sh) => {
    sh.uniforms.pluie = METEO.pluie; sh.uniforms.seaT = seaT; sh.uniforms.tCau = { value: causticTex() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 sol; varying vec2 vSol; varying vec3 vSeaP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSol = sol; vSeaP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSol; varying vec3 vSeaP; uniform float seaT;\n' + WATER_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 vp = vSeaP.xz; float lent = seaT * 0.85 + 1.4 * sin(vp.x * 0.13 + vp.y * 0.09) + 0.9 * sin(vp.x * 0.29 - vp.y * 0.25);
        float ph = lent + 0.45 * sin(lent); float bat = sin(ph), recul = smoothstep(0.35, -0.6, cos(ph));   // la vague monte plus vite qu'elle ne se retire
        float ond = 0.010 * (wn2(vp * 1.7 + 3.0) - 0.5) + 0.006 * (wn2(vp * 5.0) - 0.5);
        float haut = 0.066 + ond, niv = 0.026 + 0.040 * bat + ond, e = niv - vSol.x;   // e : épaisseur d'eau au-dessus du sable
        float mouil = smoothstep(0.0, 0.022, haut - vSol.x) * smoothstep(-0.05, 0.0, vSol.x);
        float eau = smoothstep(0.0, 0.003, e), bord = eau * (1.0 - smoothstep(0.006, 0.016 + 0.006 * wn2(vp * 3.0 + seaT * 0.2), e));
        float dent = smoothstep(0.35, 0.8, caustic(vp * 3.4, seaT * 1.4)) * eau * (1.0 - smoothstep(0.02, 0.085, e)) * (0.35 + 0.65 * recul);
        float blanc = max(bord * mix(0.95, 0.5, recul), dent * 0.6); float film = eau * 0.30 * (1.0 - smoothstep(0.02, 0.11, e));
        float aS = mouil * 0.34 * (1.0 - eau); float al = max(blanc, max(film, aS));
        diffuseColor.rgb = mix(mix(vec3(0.46, 0.33, 0.20), vec3(0.62, 0.92, 0.90), eau), vec3(1.0), clamp(blanc / max(al, 0.001), 0.0, 1.0)); diffuseColor.a = al * vSol.y;
        if (diffuseColor.a < 0.01) discard;`);
  };
  const foam = new THREE.Mesh(fg, foamMat); foam.renderOrder = 2; foam.userData.noAO = true; foam.receiveShadow = true; group.add(foam);
  // eau douce : même grille que le sol, surface qui suit la rivière et descend en cascade
  const wm: number[] = []; const wpos: number[] = [], wcol: number[] = [], widx: number[] = []; const wmap = new Int32Array(NX * NY).fill(-1);
  const tmp = new THREE.Color(), edgeC = new THREE.Color(winter ? 0x8ccfe0 : 0x7fdce0), deepC = new THREE.Color(winter ? 0x3a90b8 : 0x2f9ccb);
  const F = FINE ?? fineBanks(), wfine = new Int32Array(F.n).fill(-1);
  // courant : pour chaque point d'eau, longueur parcourue depuis la source, écart au milieu du lit, force du courant, remous sous une cascade
  const RV = rivers.map((r) => { let pts = r.pts; for (let q = 0; q < 3; q++) { const o: [number, number][] = [pts[0]]; for (let k = 0; k < pts.length - 1; k++) { const [a, b] = pts[k], [c, d] = pts[k + 1]; o.push([a * 0.75 + c * 0.25, b * 0.75 + d * 0.25], [a * 0.25 + c * 0.75, b * 0.25 + d * 0.75]); } o.push(pts[pts.length - 1]); pts = o; }   // coudes arrondis : sans ça les filets se cassaient dans les virages
    const cu = [0]; for (let k = 1; k < pts.length; k++) cu.push(cu[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); return { pts, w: r.w, cu }; });
  const surf = (u: number, v: number) => { const i = Math.round(u * S), j = Math.round(v * S), k = j * NX + i; return i >= 0 && j >= 0 && i < NX && j < NY && mG[k] > 0.3 ? wG[k] : NaN; };
  const wfl: number[] = [];
  const courant = (u: number, v: number, wy: number) => {
    let d = 1e9, d2 = 1e9, so = 0, la = 0, w = 1, rr: (typeof RV)[0] | null = null;
    for (const r of RV) { let b = 1e9, bs = 0, bl = 0; for (let k = 0; k < r.pts.length - 1; k++) { const [x0, y0] = r.pts[k], [x1, y1] = r.pts[k + 1], dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, t = Math.max(0, Math.min(1, ((u - x0) * dx + (v - y0) * dy) / (L * L))), q = Math.hypot(u - x0 - dx * t, v - y0 - dy * t); if (q < b) { b = q; bs = r.cu[k] + t * L; bl = Math.sign((u - x0) * dy - (v - y0) * dx) * q; } }
      if (b < d) { d2 = d; d = b; so = bs; la = bl; w = r.w; rr = r; } else if (b < d2) d2 = b; }
    let force = rr ? (1 - THREE.MathUtils.smoothstep(d, w * 1.5, w * 2.4)) * THREE.MathUtils.smoothstep(d2 - d, 0.2, 1) : 0, remous = 0;
    if (inside(Math.floor(u), Math.floor(v)) && cell[idx(Math.floor(u), Math.floor(v))] === 'pond') force = 0;
    if (rr && force > 0) for (const back of [0.6, 1.4, 2.2, 3, 3.8]) { const s0 = so - back; if (s0 < 0) break; let k = 0; while (k < rr.cu.length - 2 && rr.cu[k + 1] < s0) k++; const t = (s0 - rr.cu[k]) / Math.max(0.001, rr.cu[k + 1] - rr.cu[k]), h = surf(rr.pts[k][0] + (rr.pts[k + 1][0] - rr.pts[k][0]) * t, rr.pts[k][1] + (rr.pts[k + 1][1] - rr.pts[k][1]) * t); if (h > wy + 0.4) { remous = 1 - (back - 0.6) / 4; break; } }
    wfl.push(so, la, force, remous);
  };
  const put = (x: number, y: number, mm: number, wy: number, fall: number) => {
    courant(x / S, y / S, wy);
    tmp.copy(edgeC).lerp(deepC, THREE.MathUtils.smoothstep(mm, 0.45, 0.95)); wm.push(mm, fall); wpos.push(OX + x / S, Math.max(wy, SEA_Y - 0.005), -(OY + y / S));
    wcol.push(tmp.r, tmp.g, tmp.b, Math.min(1, mm * 2.2) * THREE.MathUtils.smoothstep(wy, SEA_Y + 0.02, SEA_Y + 0.26)); return wpos.length / 3 - 1; };
  const wv = (k: number) => {
    if (wmap[k] >= 0) return wmap[k]; const gi = k % NX, gj = Math.floor(k / NX);
    const sl = gi > 0 && gj > 0 && gi < NX - 1 && gj < NY - 1 ? Math.max(Math.abs(wG[k + 1] - wG[k - 1]), Math.abs(wG[k + NX] - wG[k - NX])) * S / 2 : 0;
    // rivière lisible : bords clairs, milieu profond, liseré d'écume, cascade blanche
    // x : largeur d'eau (0 bord, 1 milieu), y : cascade (pas à l'embouchure)
    wmap[k] = put(gi, gj, mG[k], wG[k], THREE.MathUtils.smoothstep(sl, 0.35, 0.9) * THREE.MathUtils.smoothstep(wG[k], SEA_Y + 0.3, SEA_Y + 0.6)); return wmap[k];
  };
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const ks = [j * NX + i, j * NX + i + 1, (j + 1) * NX + i, (j + 1) * NX + i + 1];
    if (!ks.some((k) => mG[k] > 0.02)) continue;
    if (ks.every((k) => wG[k] < SEA_Y - 0.05)) continue;
    const v = ks.map(wv); if (!F.cells[ks[0]]) { widx.push(v[0], v[1], v[2], v[1], v[3], v[2]); continue; }
    fineQuads(F, i, j, wv, (e) => { if (wfine[e] < 0) { const tx = F.fx[e] - i, ty = F.fy[e] - j, w4 = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty]; let fall = 0; w4.forEach((w, n) => (fall += w * wm[v[n] * 2 + 1])); wfine[e] = put(F.fx[e], F.fy[e], F.m[e], bilin(wG, 1, 0, F.fx[e], F.fy[e]), fall); } return wfine[e]; },
      (a, b, c, d) => { if (Math.abs(wm[a * 2] - wm[d * 2]) <= Math.abs(wm[b * 2] - wm[c * 2])) widx.push(a, d, c, a, b, d); else widx.push(a, b, c, b, d, c); });
  }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(wcol, 4)); wg.setIndex(widx);
  const uv: number[] = []; for (let n = 0; n < wpos.length; n += 3) uv.push(wpos[n], wpos[n + 2]); wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); wg.computeVertexNormals();
  const fresh = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.95, roughness: 0.22, metalness: 0, depthWrite: false });
  wg.setAttribute('wm', new THREE.Float32BufferAttribute(wm, 2)); wg.setAttribute('fl', new THREE.Float32BufferAttribute(wfl, 4));
  // rivières et étangs : eau claire au bord, reflets qui ondulent, fin liseré d'écume contre la berge, filets blancs dans les cascades
  fresh.onBeforeCompile = (sh) => {
    sh.uniforms.pluie = METEO.pluie; sh.uniforms.seaT = seaT; sh.uniforms.tCau = { value: causticTex() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 wm; attribute vec4 fl; varying vec2 vWm; varying vec4 vFl; varying vec3 vSeaP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSeaP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWm = wm; vFl = fl;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWm; varying vec4 vFl; varying vec3 vSeaP; uniform float seaT;\n' + WATER_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 fp = vSeaP.xz; float c1 = caustic(fp * 1.15 - vec2(0.0, seaT * 0.16), seaT); float c2 = caustic(fp * 0.8 + 5.0 - vec2(0.0, seaT * 0.05), seaT * 0.7);
        float br = smoothstep(0.35, 0.7, wn2(fp * 0.55 + vec2(seaT * 0.12, -seaT * 0.2)));   // reflets par plaques, jamais un filet complet
        diffuseColor.rgb += vec3(0.075, 0.09, 0.075) * c1 * br + vec3(0.015, 0.022, 0.025) * c2;
        if (vFl.z > 0.01) {   // le courant : bandes plus sombres et filets clairs qui descendent vers la mer
          float so = vFl.x - seaT * 0.62, la = vFl.y + 0.12 * sin(vFl.x * 0.9) + 0.05 * sin(vFl.x * 2.3 + 1.0); float mil = smoothstep(0.5, 0.8, vWm.x);
          float lar = wn2(vec2(la * 1.5 + 4.0, so * 0.32)); diffuseColor.rgb *= 1.0 + (lar - 0.5) * 0.22 * vFl.z * mil;
          float fi = wn2(vec2(la * 7.5, so * 0.62)) * 0.62 + wn2(vec2(la * 15.0 + 7.0, so * 1.3)) * 0.38; float seuil = mix(0.70, 0.52, vFl.w);
          float fil = smoothstep(seuil, seuil + 0.10, fi) * mix(0.34, 0.75, vFl.w); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.96, 1.0), fil * vFl.z * mix(mil, 1.0, vFl.w) * (1.0 - vWm.y)); }
        float wob = 0.018 * sin(seaT * 1.5 + fp.x * 2.1 + fp.y * 1.7) + 0.012 * sin(fp.x * 6.0 - fp.y * 5.0);
        float foamE = (1.0 - smoothstep(0.42, 0.455, vWm.x + wob)) * smoothstep(-0.1, 0.25, vSeaP.y); float ring = smoothstep(0.50, 0.515, vWm.x + wob * 1.6) * (1.0 - smoothstep(0.525, 0.545, vWm.x + wob * 1.6)) * (0.5 + 0.5 * sin(seaT * 0.9 + fp.x + fp.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.96, 1.0, 1.0), max(foamE * 0.85, ring * 0.45) * (1.0 - vWm.y));
        if (pluie > 0.01) diffuseColor.rgb += 0.35 * pluie * (1.0 - vWm.y) * ronds(fp, seaT) * smoothstep(34.0, 14.0, length(fp - cameraPosition.xz));
        diffuseColor.a *= mix(0.62, 1.0, max(smoothstep(0.4, 0.75, vWm.x), foamE));
        if (vWm.y > 0.01) { float st = streaks(vec2(fp.x + fp.y * 0.35, vSeaP.y), seaT); vec3 fc = mix(vec3(0.42, 0.76, 0.88), vec3(1.0), st); diffuseColor.rgb = mix(diffuseColor.rgb, fc, vWm.y); }`);
  };
  const fm = new THREE.Mesh(wg, fresh); fm.renderOrder = 1; fm.userData.noAO = true; group.add(fm);
  return { group, animate: (t: number) => {
    tex.offset.set(t * 0.004, t * 0.006); seaT.value = t;
  } };
}

/** petits détails posés par milliers (touffes d'herbe, trèfles, galets, feuilles mortes) — instanciés pour rester légers */
/** texture de détail tuilable (r : grandes taches, g : touffes, b : brins fins) */
let _det: THREE.Texture | null = null;
export function detailTex() {
  if (_det) return _det;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d')!; const img = x.createImageData(N, N);
  const L = (f: number, seed: number) => { const g = new Float32Array(f * f); let s = seed; for (let i = 0; i < f * f; i++) { s = (s * 16807) % 2147483647; g[i] = s / 2147483647; } return (u: number, v: number) => { const X = u * f, Y = v * f, i = Math.floor(X), j = Math.floor(Y), tx = X - i, ty = Y - j, a = (ii: number, jj: number) => g[((jj % f + f) % f) * f + ((ii % f + f) % f)]; const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty); return (a(i, j) * (1 - sx) + a(i + 1, j) * sx) * (1 - sy) + (a(i, j + 1) * (1 - sx) + a(i + 1, j + 1) * sx) * sy; }; };
  const A = [L(4, 11), L(8, 23), L(16, 37)], B = [L(16, 5), L(32, 9)], C = [L(64, 3), L(128, 7)];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N, k = (j * N + i) * 4;
    img.data[k] = (A[0](u, v) * 0.5 + A[1](u, v) * 0.3 + A[2](u, v) * 0.2) * 255; img.data[k + 1] = (B[0](u, v) * 0.6 + B[1](u, v) * 0.4) * 255; img.data[k + 2] = (C[0](u, v) * 0.5 + C[1](u, v) * 0.5) * 255; img.data[k + 3] = 255; }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; _det = t; return t;
}
/** touffes d'herbe peintes une fois sur une toile qui se répète tous les 10 m (rouge : touffes foncées, vert : touffes claires) */
let _tuft: THREE.Texture | null = null;
function tuftTex() {
  if (_tuft) return _tuft;
  const N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.globalCompositeOperation = 'lighter';
  let s = 77; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const tuft = (cx: number, cy: number, r: number, col: string) => { x.fillStyle = col; const n = 3 + Math.floor(R() * 3), tilt = (R() - 0.5) * 0.35;
    for (let k = 0; k < n; k++) { const a = tilt + (k - (n - 1) / 2) * 0.42 + (R() - 0.5) * 0.12, l = r * (0.75 + 0.35 * R()) * (1 - Math.abs(k - (n - 1) / 2) * 0.1), bx = cx + (k - (n - 1) / 2) * r * 0.13, tx = bx + Math.sin(a) * l, ty = cy - Math.cos(a) * l, w = r * 0.13;
      x.beginPath(); x.moveTo(bx - w, cy); x.quadraticCurveTo(bx - w + Math.sin(a) * l * 0.35, cy - l * 0.6, tx, ty); x.quadraticCurveTo(bx + w + Math.sin(a) * l * 0.35, cy - l * 0.45, bx + w, cy); x.quadraticCurveTo(bx, cy + w * 0.9, bx - w, cy); x.fill(); } };
  const G = 10; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) for (const c of ['#f00', '#0f0']) { if (R() < 0.3) continue; const cx = (i + 0.15 + R() * 0.7) * N / G, cy = (j + 0.15 + R() * 0.7) * N / G, r = 20 + R() * 13; const s0 = s; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (cx + ox < -60 || cx + ox > N + 60 || cy + oy < -60 || cy + oy > N + 60) continue; s = s0; tuft(cx + ox, cy + oy, r, c); } }
  // z du monde vers le bas de la toile : les brins pointent vers le nord (haut de l'écran)
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; _tuft = t; return t;
}
/** maille de lumière tuilable (bords de cellules), calculée une fois */
let _cau: THREE.DataTexture | null = null;
function causticTex() {
  if (_cau) return _cau;
  const N = 256, G = 8, d = new Uint8Array(N * N); let s = 5; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const P = Array.from({ length: G * G }, () => [0.12 + R() * 0.76, 0.12 + R() * 0.76]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const wx = 0.16 * Math.sin((j / N) * Math.PI * 8), wy = 0.16 * Math.sin((i / N) * Math.PI * 6), u = (i / N) * G + wx, v = (j / N) * G + wy, a = Math.floor(u), b = Math.floor(v); let d1 = 9, d2 = 9;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const c = P[((b + q + G) % G) * G + ((a + p + G) % G)]; const e = Math.hypot(a + p + c[0] - u, b + q + c[1] - v); if (e < d1) { d2 = d1; d1 = e; } else if (e < d2) d2 = e; }
    d[j * N + i] = 255 * Math.pow(Math.max(0, 1 - (d2 - d1) / 0.34), 1.5); }
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; _cau = t; return t;
}
export class Decor {
  group = new THREE.Group(); private sets: { mesh: THREE.InstancedMesh; pts: THREE.Vector3[] }[] = [];
  constructor(season: Season, ground: Ground = 'normal', seed = 1) {
    let s = seed * 9973 + 17; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const winter = season === 'hiver' || ground === 'snow';
    const grassCol = winter ? 0x8cb886 : season === 'automne' ? 0xa8b45a : ground === 'tropical' ? 0x48b44a : 0x5eb04e;
    // touffe : 5 brins
    const blades: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 5; k++) { const b = new THREE.ConeGeometry(0.035, 0.24 + (k % 2) * 0.08, 3); b.translate(Math.cos(k * 1.3) * 0.07, 0.12, Math.sin(k * 1.3) * 0.07); b.rotateZ((k - 2) * 0.12); blades.push(b); }
    const tuft = mergeGeos(blades);
    const clover = new THREE.CircleGeometry(0.16, 7); clover.rotateX(-Math.PI / 2); clover.translate(0, 0.015, 0);
    const pebble = new THREE.IcosahedronGeometry(0.06, 1); pebble.scale(1.2, 0.5, 1); pebble.translate(0, 0.012, 0);
    const leaf = new THREE.CircleGeometry(0.07, 5); leaf.rotateX(-Math.PI / 2); leaf.translate(0, 0.02, 0);
    const spots = (n: number, ok: (c: string, x: number, z: number) => boolean) => { const out: THREE.Vector3[] = []; for (let t = 0; t < n * 6 && out.length < n; t++) { const x = OX + R() * W, z = -(OY + R() * H); const { i, j } = { i: Math.floor(x - OX), j: Math.floor(-z - OY) }; if (!inside(i, j)) continue; const y = heightAt(x, z); const sl = Math.max(Math.abs(heightAt(x + 0.35, z) - y), Math.abs(heightAt(x - 0.35, z) - y), Math.abs(heightAt(x, z + 0.35) - y), Math.abs(heightAt(x, z - 0.35) - y)); if (sl > 0.12) continue; if (ok(cell[idx(i, j)], x, z)) out.push(new THREE.Vector3(x, y, z)); } return out; };
    const add = (geo: THREE.BufferGeometry, color: number, pts: THREE.Vector3[], scale = [0.7, 1.3], flat = false) => {
      const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: flat ? THREE.DoubleSide : THREE.FrontSide }), pts.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), c = new THREE.Color();
      pts.forEach((p, n) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28); const k = scale[0] + R() * (scale[1] - scale[0]); sc.set(k, k, k); m.compose(p, q, sc); mesh.setMatrixAt(n, m); c.setHex(color).offsetHSL((R() - 0.5) * 0.03, 0, (R() - 0.5) * 0.08); mesh.setColorAt(n, c); });
      mesh.receiveShadow = true; this.group.add(mesh); this.sets.push({ mesh, pts });
    };
    // Plus de touffes ni de cailloux décoratifs : tout ce qui dépasse du sol doit pouvoir se ramasser (demande joueuse).
    void tuft; void pebble; void grassCol;
    add(clover, ground === 'tropical' ? 0x4aa850 : 0x5fae55, spots(140, (c) => c === 'grass'), [0.35, 0.6], true);
    if (season === 'automne' && ground !== 'snow') { add(leaf, 0xe08a3a, spots(700, (c) => c === 'grass'), [0.7, 1.3], true); add(leaf, 0xc8502a, spots(400, (c) => c === 'grass'), [0.7, 1.3], true); }
    if (season === 'printemps' && ground !== 'snow') add(leaf, 0xffc8d8, spots(500, (c) => c === 'grass'), [0.5, 1], true);
    
  }
  /** retire les détails sous un bâtiment */
  clearRect(x0: number, z0: number, x1: number, z1: number) {
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const s of this.sets) { let ch = false; s.pts.forEach((p, n) => { if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) { s.mesh.setMatrixAt(n, zero); ch = true; } }); if (ch) s.mesh.instanceMatrix.needsUpdate = true; }
  }
}
export function mergeGeos(list: THREE.BufferGeometry[]) {
  const pos: number[] = [], nor: number[] = [], ind: number[] = []; let off = 0;
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); const p = g.getAttribute('position'), n = g.getAttribute('normal'); for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); ind.push(off + i); } off += p.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setIndex(ind); return out;
}
export { toWorld, def };

// --- ajout reporté depuis le HTML (21/12) ---
export function grow26(level_) {
  if (!level_ || def.kind !== 'home') return;
  for (let j = 1; j < NY - 1; j++)
    for (let i = 1; i < NX - 1; i++) {
      let k = j * NX + i,
        x = i / S,
        z = j / S,
        d = dG[k],
        edge = Math.min(x, W - x, z, H - z);
      if (d > 5 || edge < 1 || mG[k] > 0.01) continue;
      let side = THREE.MathUtils.smoothstep(Math.abs(x - CX), 11, 23),
        north = 1 - THREE.MathUtils.smoothstep(z, CY - 22, CY - 10);
      let add = Math.min(6, level_) * 3.2 * Math.max(side, north) * THREE.MathUtils.smoothstep(edge, 1, 6);
      if (add < 0.05) continue;
      let dist = Math.min(d + add, edge - 2.6);
      if (dist <= d) continue;
      let h = -0.89 + 1.43 * THREE.MathUtils.smoothstep(dist, -3, 1.8);
      dG[k] = dist;
      hG[k] = Math.max(hG[k], h);
      wG[k] = hG[k] - 0.24;
    }
  for (let z = 1; z < H - 1; z++)
    for (let x = 1; x < W - 1; x++) {
      let k = (z * S + (S >> 1)) * NX + x * S + (S >> 1),
        i = idx(x, z);
      if (!['sea', 'sand'].includes(cell[i]) || hG[k] < -0.13 || mG[k] > 0.01) continue;
      if (dG[k] > 1.6 && hG[k] >= 0.49) {
        cell[i] = 'grass';
        level[i] = 1;
      } else cell[i] = 'sand';
      coast[i] = dG[k];
    }
}
