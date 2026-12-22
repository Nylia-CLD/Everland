// Carte de l'île : formes continues (côtes, collines, falaises arrondies, rivières), puis grille de 1 m pour le jeu.
// Même carte pour tous les joueurs (déterministe). generate() reconstruit tout pour une autre île (îles à thème).

export type Cell = 'sea' | 'sand' | 'grass' | 'river' | 'pond' | 'ramp' | 'cliff';
export const W = 122, H = 110;           // cases
export const OX = -W / 2, OY = -H / 2 + 6; // origine monde de la case (0,0)
export const LH = 1.5;                    // hauteur d'un niveau
export const S = 4;                       // points de grille par case (rendu + hauteur)
export const NX = W * S + 1, NY = H * S + 1;

function hash(x: number, y: number) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf);
}
export function fbm(x: number, y: number) { return vnoise(x, y) * 0.6 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.1; }
const sst = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const cell = new Array<Cell>(W * H).fill('sea');
export const level = new Uint8Array(W * H);
export const coast = new Float32Array(W * H);
export const hG = new Float32Array(NX * NY);   // hauteur du sol
export const wG = new Float32Array(NX * NY);   // surface de l'eau douce
export const mG = new Float32Array(NX * NY);   // présence d'eau douce (0..1)
export const dG = new Float32Array(NX * NY);   // distance à la côte
export const rG = new Float32Array(NX * NY);   // rampe (0..1)
export const idx = (i: number, j: number) => j * W + i;
export const inside = (i: number, j: number) => i >= 0 && j >= 0 && i < W && j < H;
export const toWorld = (i: number, j: number) => ({ x: OX + i + 0.5, z: -(OY + j + 0.5) });   // monde three : y haut, -z = nord
export const toCell = (x: number, z: number) => ({ i: Math.floor(x - OX), j: Math.floor(-z - OY) });

export const CX = W / 2, CY = H / 2 - 6;
export interface MapDef { kind: 'home' | 'mystery'; theme?: string; seed?: number; hill?: boolean; pond?: boolean; river?: boolean }
interface Hill { u: number; v: number; r: number; wob: number; k: number; ph: number; lvl: number }
interface River { pts: [number, number][]; w: number; taper?: boolean }
export interface Ramp { u0: number; v0: number; u1: number; v1: number; w: number; h0: number; h1: number; id?: string }
/** rampes posées / retirées par les joueurs (île principale) */
export const RAMP_EDITS: { add: Ramp[]; off: string[]; blockers?: { i: number; j: number; w: number; h: number }[] } = { add: [], off: [], blockers: [] };
export let def: MapDef = { kind: 'home' };
let RX = 47, RY = 40, RYN = 40, DSCALE = 40, SEED = 0;
/** réglages de la génération (pour comparer des variantes) : côte naturelle = île entourée de mer, bords plus découpés */
export const GEN = { natural: false, coast: 0.06, ramps: false };
let SHAPE: { h: { k: number; a: number; p: number }[]; noise: number } | null = null;
let COAST: { west: boolean; coves: { u: number; r: number }[]; bw: number } | null = null;
let plateau: { base: number; a1: number; f1: number; p1: number; a2: number; f2: number; p2: number } | null = null;
const edgeV = (u: number) => plateau ? plateau.base + plateau.a1 * Math.sin(u * plateau.f1 + plateau.p1) + plateau.a2 * Math.sin(u * plateau.f2 + plateau.p2) : 1e9;
export let hills: Hill[] = [];
export let rivers: River[] = [];
export let ponds: { u: number; v: number; r: number }[] = [];
let ramps: Ramp[] = [];
export const getRamps = () => ramps;
// repères utiles aux autres modules
export const SPOTS: Record<string, { i: number; j: number }> = {};

export function coastD(u: number, v: number) {
  const dx = (u - CX) / RX, dy = (v - CY) / (v > CY ? RYN : RY); const a = Math.atan2(dy, dx);
  if (SHAPE && def.kind === 'home') { let r = 1; for (const h of SHAPE.h) r += h.a * Math.sin(a * h.k + h.p); r += SHAPE.noise * (fbm(u * 0.09 + SEED * 7, v * 0.09) - 0.5) + 0.025 * (fbm(u * 0.3, v * 0.3 + SEED) - 0.5); return (1 - Math.hypot(dx, dy) / r) * DSCALE; }
  const r = 1 + 0.08 * Math.sin(a * 3 + 0.7 + SEED) + 0.05 * Math.sin(a * 5 + 2.1 + SEED * 2) + GEN.coast * (fbm(u * 0.08 + SEED * 7, v * 0.08) - 0.5) + (GEN.natural ? 0.06 * Math.sin(a * 2 + SEED * 3) + 0.05 * (fbm(u * 0.035 + SEED, v * 0.035 + 7) - 0.5) : 0);
  return (1 - Math.hypot(dx, dy) / r) * DSCALE;
}
/** 0 au sud, 1 au nord de l'île principale : là, la falaise du plateau tombe directement dans la mer (pas de plage inaccessible) */
const northK0 = (u: number, v: number) => { if (def.kind !== 'home') return 0; if (!COAST) return sst(CY + 12, CY + 22, v);
  let n = sst(CY + RYN * 0.3, CY + RYN * 0.55, v); if (COAST.west) n = Math.max(n, sst(CX - RX * 0.55, CX - RX * 0.8, u) * sst(CY - 6, CY + 8, v));
  for (const c of COAST.coves) n *= 1 - (1 - sst(c.r * 0.6, c.r, Math.abs(u - c.u))) * sst(CY + RYN * 0.5, CY + RYN * 0.7, v) * 0.95; return n; };
let northU = CX; const northK = (v: number) => northK0(northU, v);
const sandW = (u: number, v: number) => { northU = u; const n = northK(v); return ((COAST && def.kind === 'home' ? COAST.bw : 3.6) + fbm(u * 0.2 + 3, v * 0.2) * 2.2 - 0.4) * (1 - n) - 0.7 * n; };
export function levelAt(u: number, v: number, d: number) {
  northU = u; const n = northK(v); const inland = lerp(sst(8.1, 8.45, d), sst(0.3, 1.1, d), n);   // bord net : la falaise s'arrête d'un coup (pas de fausse pente qui descend vers la plage)
  let best = 0;
  if (plateau) best = Math.max(best, sst(-0.85, 0.85, v - edgeV(u)));
  for (const h of hills) {
    const dist = Math.hypot(u - h.u, v - h.v); const rr = h.r + h.wob * Math.sin(Math.atan2(v - h.v, u - h.u) * h.k + h.ph);
    best = Math.max(best, (h.lvl - 1) * sst(-0.85, 0.85, rr - dist));
  }
  return best * inland;
}
/** correction des petits bouts de plateau inutiles (en niveaux), grille aux centres des cases */
const corrG = new Float32Array(W * H);
function corrAt(u: number, v: number) {
  const x = u - 0.5, y = v - 0.5; const i0 = Math.max(0, Math.min(W - 2, Math.floor(x))), j0 = Math.max(0, Math.min(H - 2, Math.floor(y)));
  const tx = Math.max(0, Math.min(1, x - i0)), ty = Math.max(0, Math.min(1, y - j0)); const k = j0 * W + i0;
  return (corrG[k] * (1 - tx) + corrG[k + 1] * tx) * (1 - ty) + (corrG[k + W] * (1 - tx) + corrG[k + W + 1] * tx) * ty;
}
/** repère les morceaux surélevés trop petits ou trop étroits pour y construire (pas de carré 5×5 dedans) et les ramène au niveau d'en dessous */
function cleanLevels() {
  corrG.fill(0); if (def.kind !== 'home') return;
  const L = new Float32Array(W * H).fill(-1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = i + 0.5, v = j + 0.5, dd = coastD(u, v); if (dd < sandW(u, v) + 0.45) continue; L[j * W + i] = levelAt(u, v, dd); }
  for (let lv = 4; lv >= 1; lv--) {
    const comp = new Int32Array(W * H).fill(-1); let cid = 0;
    for (let k0 = 0; k0 < W * H; k0++) {
      if (comp[k0] >= 0 || Math.round(L[k0]) !== lv) continue;
      const list = [k0]; comp[k0] = cid;
      for (let q = 0; q < list.length; q++) { const k = list[q], i = k % W, j = (k / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue; const kk = jj * W + ii; if (comp[kk] < 0 && Math.round(L[kk]) === lv) { comp[kk] = cid; list.push(kk); } } }
      let core = 0; for (const k of list) { const i = k % W, j = (k / W) | 0; let ok = true; for (let b = -2; b <= 2 && ok; b++) for (let a = -2; a <= 2; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= W || jj >= H || comp[jj * W + ii] !== cid) { ok = false; break; } } if (ok) core++; }
      if (core < 9) {
        let lower = -1; for (const k of list) { const i = k % W, j = (k / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue; const r = Math.round(L[jj * W + ii]); if (r < lv) lower = Math.max(lower, Math.max(0, r)); } }
        if (lower >= 0) for (const k of list) { const i = k % W, j = (k / W) | 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue; const kk = jj * W + ii; if (L[kk] < 0 || (comp[kk] !== cid && Math.round(L[kk]) >= lv)) continue; const c = Math.max(0, L[kk] - lower); if (c > 0) { corrG[kk] += c; L[kk] -= c; } } }
      }
      cid++;
    }
  }
  // cuvettes : un morceau d'étage bas enfermé par le plateau (relié ni à la plage ni au reste de l'étage bas) ne sert à rien → comblé
  for (let lv = 1; lv <= 4; lv++) {
    const low = (k: number) => L[k] >= 0 && Math.round(L[k]) < lv; const seen = new Int32Array(W * H).fill(-1); const comps: { list: number[]; beach: boolean }[] = [];
    for (let k0 = 0; k0 < W * H; k0++) { if (!low(k0) || seen[k0] >= 0) continue; const list = [k0]; seen[k0] = comps.length; let beach = false;
      for (let q = 0; q < list.length; q++) { const k = list[q], i = k % W, j = (k / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue; const kk = jj * W + ii;
        if (L[kk] < 0 && coastD(ii + 0.5, jj + 0.5) > -0.6) beach = true; if (low(kk) && seen[kk] < 0) { seen[kk] = comps.length; list.push(kk); } } }
      comps.push({ list, beach }); }
    if (!comps.length) continue; let big = 0; comps.forEach((c, n) => { if (c.list.length > comps[big].list.length) big = n; });
    comps.forEach((c, n) => { if (n === big || (c.beach && c.list.length > 60)) return; for (const k of c.list) { const add = lv - L[k]; if (add > 0) { corrG[k] -= add; L[k] += add; } } });
  }
  // ouverture morphologique : les langues / pointes de plateau trop étroites (moins de ~5 cases) sont ramenées à l'étage du dessous
  for (let lv = 4; lv >= 1; lv--) {
    const inM = (k: number) => L[k] >= 0 && Math.round(L[k]) >= lv;
    const er = new Uint8Array(W * H), op = new Uint8Array(W * H);
    for (let j = 2; j < H - 2; j++) for (let i = 2; i < W - 2; i++) { let ok = 1; for (let b = -2; b <= 2 && ok; b++) for (let a = -2; a <= 2; a++) if (!inM((j + b) * W + i + a)) { ok = 0; break; } er[j * W + i] = ok; }
    for (let j = 2; j < H - 2; j++) for (let i = 2; i < W - 2; i++) if (er[j * W + i]) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) op[(j + b) * W + i + a] = 1;
    for (let k = 0; k < W * H; k++) if (inM(k) && !op[k]) { const c = Math.max(0, L[k] - (lv - 1)); if (c > 0) { corrG[k] += c; L[k] -= c; } }
  }
  // fermeture : les creux / couloirs étroits (moins de ~5 cases) entre deux plateaux du même étage sont comblés (pas de creux inutiles)
  for (let lv = 1; lv <= 4; lv++) {
    const inM = (k: number) => L[k] >= 0 && Math.round(L[k]) >= lv;
    const dil = new Uint8Array(W * H), cl = new Uint8Array(W * H);
    for (let j = 2; j < H - 2; j++) for (let i = 2; i < W - 2; i++) { let ok = 0; for (let b = -2; b <= 2 && !ok; b++) for (let a = -2; a <= 2; a++) if (inM((j + b) * W + i + a)) { ok = 1; break; } dil[j * W + i] = ok; }
    for (let j = 2; j < H - 2; j++) for (let i = 2; i < W - 2; i++) { let ok = 1; for (let b = -2; b <= 2 && ok; b++) for (let a = -2; a <= 2; a++) if (!dil[(j + b) * W + i + a]) { ok = 0; break; } cl[j * W + i] = ok; }
    for (let k = 0; k < W * H; k++) if (cl[k] && L[k] >= 0 && !inM(k) && Math.round(L[k]) === lv - 1) { const c = lv - L[k]; corrG[k] -= c; L[k] += c; }
  }
}
/** niveaux lissés sur la grille fine : contours de falaise bien ronds (plus de dents ni de pointes coupées en escalier) */
const LVg = new Float32Array(NX * NY); let LVok = false;
function buildLevelGrid() {
  const raw = new Float32Array(NX * NY);
  for (let gj = 0; gj < NY; gj++) for (let gi = 0; gi < NX; gi++) { const u = gi / S, v = gj / S; const lv0 = Math.max(0, levelAt(u, v, coastD(u, v)) - corrAt(u, v)); const f0 = Math.floor(lv0 + 1e-4); raw[gj * NX + gi] = f0 + sst(0.42, 0.58, lv0 - f0); }   // marches franches avant le lissage : toutes les falaises ont la même raideur (plus de fausses pentes douces)
  const R = 7, sg = 2.6, ker: number[] = []; let ks = 0; for (let k = -R; k <= R; k++) { const w = Math.exp(-(k * k) / (2 * sg * sg)); ker.push(w); ks += w; } for (let k = 0; k < ker.length; k++) ker[k] /= ks;
  const tmp = new Float32Array(NX * NY);
  for (let gj = 0; gj < NY; gj++) for (let gi = 0; gi < NX; gi++) { let a = 0; for (let k = -R; k <= R; k++) a += raw[gj * NX + Math.max(0, Math.min(NX - 1, gi + k))] * ker[k + R]; tmp[gj * NX + gi] = a; }
  for (let gj = 0; gj < NY; gj++) for (let gi = 0; gi < NX; gi++) { let a = 0; for (let k = -R; k <= R; k++) a += tmp[Math.max(0, Math.min(NY - 1, gj + k)) * NX + gi] * ker[k + R]; const f0 = Math.floor(a + 1e-4), fr = a - f0; LVg[gj * NX + gi] = f0 + sst(0.34, 0.66, fr); }
  LVok = true;
}
function levelF(u: number, v: number) {
  const x = Math.max(0, Math.min(NX - 1.001, u * S)), y = Math.max(0, Math.min(NY - 1.001, v * S)); const i0 = Math.floor(x), j0 = Math.floor(y), tx = x - i0, ty = y - j0, k = j0 * NX + i0;
  return (LVg[k] * (1 - tx) + LVg[k + 1] * tx) * (1 - ty) + (LVg[k + NX] * (1 - tx) + LVg[k + NX + 1] * tx) * ty;
}
export function landH(u: number, v: number) {
  const d = coastD(u, v), s = sandW(u, v), n = northK(v);
  let h = lerp(-0.75, 0.14, sst(lerp(-3.2, -0.6, n), Math.max(0.05, s * 0.85), d));
  if (d < -3.2) h = Math.max(-1.62, -0.75 + (d + 3.2) * 0.09);
  h += 0.4 * sst(Math.max(-0.3, s - 0.5), Math.max(1.0, s + 1.9), d);   // montée plage → herbe douce et praticable partout (pas un faux à-pic)
  h += (LVok ? levelF(u, v) : Math.max(0, levelAt(u, v, d) - corrAt(u, v))) * LH;
  return h;
}
function segDist(u: number, v: number, a: [number, number], b: [number, number]) {
  const vx = b[0] - a[0], vy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((u - a[0]) * vx + (v - a[1]) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(u - (a[0] + vx * t), v - (a[1] + vy * t));
}
function freshMask(u: number, v: number) {
  let m = 0;
  for (const r of rivers) { let d = 1e9, kk = 0; for (let k = 0; k < r.pts.length - 1; k++) { const dd = segDist(u, v, r.pts[k], r.pts[k + 1]); if (dd < d) { d = dd; kk = k; } } { const a = r.pts[kk], b = r.pts[kk + 1], vx = b[0] - a[0], vy = b[1] - a[1]; kk += Math.max(0, Math.min(1, ((u - a[0]) * vx + (v - a[1]) * vy) / (vx * vx + vy * vy || 1))) - 0.5; }   /* largeur continue le long de la rivière (avant : une marche à chaque segment) */ const w = r.taper ? r.w * (0.5 + 0.5 * sst(0, 4, kk)) * (1 + 0.45 * sst(r.pts.length - 8, r.pts.length - 2, kk)) : r.w; const cap = r.taper && kk < 0.5 ? Math.hypot(u - r.pts[0][0], v - r.pts[0][1]) : 0; m = Math.max(m, 1 - sst(w - 0.35, w + 0.45, Math.max(d, cap > 0 && v > r.pts[0][1] ? cap : d))); }
  for (const p of ponds) { const a = Math.atan2(v - p.v, u - p.u); const ph = p.u * 1.7 + p.v; const rr = p.r * (1 + 0.16 * Math.sin(a * 2 + ph) + 0.07 * Math.sin(a * 3 + ph * 2)); m = Math.max(m, 1 - sst(rr - 0.6, rr + 0.4, Math.hypot(u - p.u, (v - p.v) * 1.15))); }   // étangs ronds, en haricot
  return m;
}
export function rampAt(u: number, v: number) {
  for (const r of ramps) {
    const dx = r.u1 - r.u0, dy = r.v1 - r.v0, len = Math.hypot(dx, dy); const ax = dx / len, ay = dy / len;
    const t = (u - r.u0) * ax + (v - r.v0) * ay, s = Math.abs(-(u - r.u0) * ay + (v - r.v0) * ax);
    if (t < -1 || t > len + 1 || s > r.w / 2 + 1) continue;
    const m = (1 - sst(r.w / 2, r.w / 2 + 0.55, s)) * (1 - sst(0, 0.7, -t)) * (1 - sst(0, 0.7, t - len));
    if (m > 0) return { m, h: lerp(r.h0, r.h1, sst(0, 1, t / len) * 0.25 + Math.max(0, Math.min(1, t / len)) * 0.75) };
  }
  return null;
}

function setup(d: MapDef) {
  def = d; SEED = d.seed ?? 0; hills = []; rivers = []; ponds = []; ramps = []; plateau = null; SHAPE = null; COAST = null;
  for (const k of Object.keys(SPOTS)) delete SPOTS[k]; LVok = false;
  if (d.kind === 'home') {
    // île principale procédurale : montagnes au nord, plages au sud, rivières qui descendent vers la mer
    SEED = (d.seed ?? 1) % 100000;
    let st = (SEED * 2654435761) >>> 0 || 1; const R = () => { st ^= st << 13; st >>>= 0; st ^= st >>> 17; st ^= st << 5; st >>>= 0; return st / 4294967296; };
    // ---------- 1. forme : un ovale de base, déformé au hasard (rond, carré, étoilé…), surface à peu près constante ----------
    RX = 46 + R() * 7; RY = 37 + R() * 6; RYN = RY + 2 + R() * 5; DSCALE = 40;
    SHAPE = { h: [2, 3, 4, 5, 6].map((k) => ({ k, a: [0.07, 0.05, 0.09, 0.07, 0.035][k - 2] * R() * (R() < 0.35 ? 1.6 : 1), p: R() * 6.28 })), noise: 0.04 + R() * 0.06 };
    for (let it = 0; it < 3; it++) { let n = 0; for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) if (coastD(u + 0.5, v + 0.5) > 0) n++; const k = Math.sqrt((6000 + (SEED % 7) * 70) / Math.max(1, n)); RX *= k; RY *= k; RYN *= k; RX = Math.min(RX, CX - 6); RYN = Math.min(RYN, H - CY - 5); }
    // côtes : falaises au nord (parfois aussi au nord-ouest), petites criques cachées, plages de largeur variable
    COAST = { west: R() < 0.4, coves: [0, 1].filter(() => R() < 0.45).map(() => ({ u: CX + (R() - 0.5) * RX * 1.2, r: 3 + R() * 3 })), bw: 2.6 + R() * 2.2 };
    // ---------- 2. plateau au nord, collines (2e étage) seulement si elles sont grandes ----------
    const base = CY + RY * (0.02 + R() * 0.22); plateau = { base, a1: 1.5 + R() * 3, f1: 0.06 + R() * 0.06, p1: R() * 6, a2: 0.8 + R() * 1.5, f2: 0.18 + R() * 0.12, p2: R() * 6 };
    const top = CY + RYN - 8; const nM = R() < 0.25 ? 0 : R() < 0.75 ? 1 : 2;
    for (let k = 0; k < nM; k++) for (let t = 0; t < 30; t++) { const u = CX - RX * 0.55 + R() * RX * 1.1, v = base + 9 + R() * Math.max(2, top - base - 14), r = 7 + R() * 3.5;
      if (hills.every((h) => Math.hypot(h.u - u, h.v - v) > h.r + r + 6)) { hills.push({ u, v, r, wob: 0.8 + R(), k: 3 + Math.floor(R() * 3), ph: R() * 6, lvl: 3 }); break; } }
    const offFrac = (h: Hill) => { let off = 0, n = 0; for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2; for (const f of [h.r + h.wob + 2.4, h.r + h.wob + 4]) { const u = h.u + Math.cos(a) * f, v = h.v + Math.sin(a) * f; if (coastD(u, v) < 4) continue; n++; if (Math.abs(levelAt(u, v, coastD(u, v)) - (h.lvl - 2)) > 0.05) off++; } } return n ? off / n : 1; };
    hills = hills.filter((h) => offFrac(h) < 0.3).filter((h) => { let n2 = 0; const R2 = h.r + h.wob + 1; for (let v = Math.floor(h.v - R2); v <= h.v + R2; v++) for (let u = Math.floor(h.u - R2); u <= h.u + R2; u++) if (levelAt(u + 0.5, v + 0.5, coastD(u + 0.5, v + 0.5)) >= h.lvl - 1 - 0.03 && Math.hypot(u + 0.5 - h.u, v + 0.5 - h.v) < R2) n2++; return n2 >= 150; });
    cleanLevels();
    const lvl = (u: number, v: number) => levelAt(u, v, coastD(u, v)) - corrAt(u, v);
    // ---------- 3. rivières : 1 à 3, nées en hauteur ou au pied des falaises ; elles descendent la pente (cascades) jusqu'à la mer ou rejoignent une autre rivière ----------
    const nR = 2 + (R() < 0.45 ? 1 : 0);
    const nearRiver = (u: number, v: number, skip = -1) => { let d = 1e9; rivers.forEach((r, ri) => { if (ri === skip) return; for (let k = 0; k < r.pts.length - 1; k++) d = Math.min(d, segDist(u, v, r.pts[k], r.pts[k + 1])); }); return d; };
    for (let ri = 0; ri < nR; ri++) {
      // source : sur une colline, sur le plateau, ou au pied du plateau
      let su = 0, sv = 0, found = false;
      for (let t = 0; t < 60 && !found; t++) { const kind = R(); const h = hills[Math.floor(R() * Math.max(1, hills.length))];
        if (kind < 0.3 && h) { su = h.u + (R() - 0.5) * h.r * 0.6; sv = h.v + (R() - 0.5) * h.r * 0.6; }
        else if (kind < 0.75) { su = CX + (R() - 0.5) * RX * 1.4; sv = edgeV(su) + 4 + R() * Math.max(1, top - edgeV(su) - 6); }
        else { su = CX + (R() - 0.5) * RX * 1.3; sv = edgeV(su) - 3 - R() * 6; }
        found = coastD(su, sv) > 9 && nearRiver(su, sv) > 12 && Math.abs(lvl(su, sv) - Math.round(lvl(su, sv))) < 0.02; }
      if (!found) continue;
      // descente : à chaque pas on va vers le plus bas (étages puis côte), en ondulant doucement
      const pts: [number, number][] = [[su, sv]]; let dx = 0, dy = -1, u = su, v = sv, joined = false; const ph = R() * 9, mustSea = ri === 0;
      const P = (x: number, y: number) => lvl(x, y) * 40 + coastD(x, y) * 1.1 + (fbm(x * 0.09 + ph, y * 0.09) - 0.5) * 5;
      for (let step = 0; step < 260; step++) {
        let best = 1e9, bx = dx, by = dy;
        for (let c = -3; c <= 3; c++) { const a = Math.atan2(dy, dx) + c * 0.32; const nx = Math.cos(a), ny = Math.sin(a); const sc = P(u + nx, v + ny) + Math.abs(c) * 0.35 + (pts.some((q, qi) => qi < pts.length - 4 && Math.hypot(q[0] - u - nx, q[1] - v - ny) < 2.5) ? 50 : 0); if (sc < best) { best = sc; bx = nx; by = ny; } }
        dx = dx * 0.35 + bx * 0.65; dy = dy * 0.35 + by * 0.65; const L = Math.hypot(dx, dy); dx /= L; dy /= L; u += dx; v += dy; pts.push([u, v]);
        if (coastD(u, v) < -3) break;
        if (!mustSea && step > 4 && nearRiver(u, v) < 1.2) { joined = true; break; }
      }
      if (coastD(u, v) >= -3 && !joined) continue;
      // lissage du tracé
      let sm = pts; for (let it = 0; it < 2; it++) { const o: [number, number][] = [sm[0]]; for (let k = 0; k < sm.length - 1; k++) { const p0 = sm[k], p1 = sm[k + 1]; o.push([p0[0] * 0.75 + p1[0] * 0.25, p0[1] * 0.75 + p1[1] * 0.25], [p0[0] * 0.25 + p1[0] * 0.75, p0[1] * 0.25 + p1[1] * 0.75]); } o.push(sm[sm.length - 1]); sm = o; }
      { let acc = 0; const ph2 = R() * 6, amp = 1.4 + R() * 1.4, fq = 0.22 + R() * 0.1; const tot = sm.reduce((a, q, k) => k ? a + Math.hypot(q[0] - sm[k - 1][0], q[1] - sm[k - 1][1]) : 0, 0);
        sm = sm.map((q, k) => { if (k) acc += Math.hypot(q[0] - sm[k - 1][0], q[1] - sm[k - 1][1]); const a = sm[Math.max(0, k - 1)], b = sm[Math.min(sm.length - 1, k + 1)]; const tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1;
          const f = sst(0, 5, acc) * sst(0, 6, tot - acc) * (lvl(q[0], q[1]) < 0.5 ? 1 : 0.4); const o = amp * f * (Math.sin(acc * fq + ph2) + 0.4 * Math.sin(acc * fq * 2.3 + ph2 * 2)); return [q[0] - (ty / tl) * o, q[1] + (tx / tl) * o] as [number, number]; }); }
      const fin: [number, number][] = []; for (const q of sm) if (!fin.length || Math.hypot(q[0] - fin[fin.length - 1][0], q[1] - fin[fin.length - 1][1]) >= 1.2) fin.push(q);
      rivers.push({ pts: fin, w: 1.25 + R() * 0.35, taper: true }); if (!SPOTS.source && lvl(su, sv) < 0.5) SPOTS.source = { i: Math.round(su), j: Math.round(sv) };
    }
    // au plus deux rivières : on garde les plus à l'est, et la source suit la première
    while (rivers.length > 2) { const left = rivers.map((k) => k.pts.reduce((a, p) => a + p[0], 0) / k.pts.length); rivers.splice(left.indexOf(Math.min(...left)), 1); }
    if (rivers.length) { const [x, y] = rivers[0].pts[0]; SPOTS.source = { i: Math.round(x), j: Math.round(y) }; }
    // petits étangs (0 à 2), bien ronds, sur du plat, loin des rivières, des falaises et de la côte
    const nP = R() < 0.6 ? 1 : 2;
    for (let k = 0, t = 0; k < nP && t < 80; t++) { const u = CX + (R() - 0.5) * RX * 1.5, v = CY + (R() - 0.6) * RY * 1.6; const L0 = lvl(u, v);
      if (coastD(u, v) > 10 && nearRiver(u, v) > 7 && L0 < 0.01 && [0, 1, 2, 3, 4, 5].every((a) => Math.abs(lvl(u + Math.cos(a) * 5, v + Math.sin(a) * 5) - L0) < 0.01) && ponds.every((p) => Math.hypot(p.u - u, p.v - v) > 15)) { ponds.push({ u, v, r: 3 + R() * 1.4 }); k++; } }
    LVok = false; buildLevelGrid();
    const riverDist = (u: number, v: number) => rivers.length ? nearRiver(u, v) : 1e9;
    // ---------- 4. place d'arrivée et aéroport : au sud, sur l'herbe, loin de l'eau ----------
    let su = CX, sv = CY - RY + 12; for (let t = 0; t < 60; t++) { const u = CX + (R() - 0.5) * 30, v = CY - RY * (0.45 + R() * 0.25); if (riverDist(u, v) > 7 && lvl(u, v) < 0.02 && coastD(u, v) > 8) { su = u; sv = v; break; } }
    SPOTS.start = { i: Math.round(su), j: Math.round(sv) };
    let au = CX - 16; for (let t = 0; t < 40; t++) { const u = CX + (R() - 0.5) * 50; if (Math.abs(u - su) > 10 && riverDist(u, CY - RY) > 9) { au = u; break; } }
    SPOTS.airport = { i: Math.round(au), j: Math.round(CY) };
    // ---------- 5. rampes : aucune au départ (elles s'achètent à la mairie) ; seulement sur l'île TEST pour les vérifier ----------
    if (GEN.ramps) {
      const edge = (u: number) => edgeV(u);
      const pr = (u: number) => { const e = edge(u), de = (edge(u + 0.5) - edge(u - 0.5)); const nl = Math.hypot(de, 1); const nx = -de / nl, ny = 1 / nl; ramps.push({ u0: u - nx * 1.5, v0: e - ny * 1.5, u1: u + nx * 1.2, v1: e + ny * 1.2, w: 1.8, h0: 0, h1: 0 }); };
      for (const [lo, hi] of [[CX - 34, CX - 6], [CX + 6, CX + 34]]) { let best = -1, bs = -1; for (let t = 0; t < 30; t++) { const u = lo + R() * (hi - lo); const e = edge(u); if (coastD(u, e) > 10 && riverDist(u, e) > 6 && riverDist(u, e - 3) > 6 && [3, 6].every((tt) => lvl(u, e + tt) > 0.95) && lvl(u, e - 4) < 0.05) { const sc = riverDist(u, e); if (sc > bs) { bs = sc; best = u; } } } if (best >= 0) pr(best); }
      for (const h of hills) { for (let k = 0; k < 48; k++) { const c = -Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.13; const f0 = h.r + h.wob + 1.0; const u = h.u + Math.cos(c) * f0, v = h.v + Math.sin(c) * f0; if (Math.abs(lvl(u, v) - 1) < 0.05 && riverDist(u, v) > 5) { ramps.push({ u0: u, v0: v, u1: h.u + Math.cos(c) * Math.max(0.5, h.r + h.wob - 1.6), v1: h.v + Math.sin(c) * Math.max(0.5, h.r + h.wob - 1.6), w: 1.8, h0: 0, h1: 0 }); break; } } }
      // on ne garde que les rampes qui relient vraiment le bas et le haut d'une seule marche
      for (let k = ramps.length - 1; k >= 0; k--) { const r = ramps[k]; const dx = r.u1 - r.u0, dy = r.v1 - r.v0, L = Math.hypot(dx, dy); const a = lvl(r.u0 - dx / L * 0.8, r.v0 - dy / L * 0.8), b = lvl(r.u1 + dx / L * 0.8, r.v1 + dy / L * 0.8); if (Math.abs(Math.abs(b - a) - 1) > 0.1) ramps.splice(k, 1); }
    }
  } else {
    RX = 27; RY = 24; RYN = 24; DSCALE = 24; corrG.fill(0);
    const R = (() => { let s = (SEED * 9301 + 49297) % 233280; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; })();
    if (d.hill) { const h: Hill = { u: CX - 6 + R() * 8, v: CY + 4 + R() * 6, r: 5 + R() * 1.5, wob: 1, k: 3, ph: R() * 6, lvl: 2 }; hills.push(h); const a = -Math.PI / 2 + (R() - 0.5); ramps.push({ u0: h.u + Math.cos(a) * (h.r + 2.6), v0: h.v + Math.sin(a) * (h.r + 2.6), u1: h.u + Math.cos(a) * (h.r - 1.8), v1: h.v + Math.sin(a) * (h.r - 1.8), w: 1.9, h0: 0, h1: 0 }); }
    if (d.pond) ponds.push({ u: CX + 8 + R() * 3, v: CY + 2 + R() * 3, r: 3 });
    if (d.river) { const u0 = CX + 2 + R() * 4; const pts: [number, number][] = []; for (let v = CY + 16; v >= CY - 30; v -= 2) pts.push([u0 + 2.5 * Math.sin(v * 0.2 + SEED), v]); rivers.push({ pts, w: 1.2 }); }
    SPOTS.dock = { i: Math.round(CX - 3), j: Math.round(CY - 22) };
    SPOTS.start = { i: Math.round(CX - 3), j: Math.round(CY - 17) };
    buildLevelGrid();
  }
  ramps.forEach((r, k) => (r.id = 'd' + k));
  if (d.kind === 'home') { ramps = ramps.filter((r) => !RAMP_EDITS.off.includes(r.id!));
    // une rampe qui arrive contre un bâtiment (derrière la mairie…) ne sert à rien : on l'enlève, en gardant toujours au moins une rampe
    const near = (r: Ramp) => (RAMP_EDITS.blockers ?? []).some((b) => [[r.u0, r.v0], [r.u1, r.v1], [(r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2]].some(([u, v]) => u > b.i - 4 && u < b.i + b.w + 4 && v > b.j - 4 && v < b.j + b.h + 4));
    const keep = ramps.filter((r) => !near(r)); if (keep.length) ramps = keep;
    for (const r of RAMP_EDITS.add) ramps.push({ ...r }); }
  // hauteurs des rampes (bas et haut)
  for (const r of ramps) { r.h0 = landH(r.u0, r.v0); r.h1 = landH(r.u1, r.v1); }
}

/** aperçu rapide d'une île (pour choisir) : couleurs RGBA W×H */
export function preview(d: MapDef): Uint8ClampedArray {
  setup(d); const out = new Uint8ClampedArray(W * H * 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = i + 0.5, v = j + 0.5; let h = landH(u, v); const rp = rampAt(u, v); if (rp) h = lerp(h, rp.h, rp.m); const m = freshMask(u, v) * sst(-0.25, 0.2, h); const dd = coastD(u, v);
    let c: number[];
    if (m > 0.5) c = [74, 168, 224]; else if (h < -0.13) c = [92, 200, 220]; else if (dd < sandW(u, v) + 0.45) c = [246, 226, 168]; else if (rp && rp.m > 0.4) c = [200, 160, 112];
    else { const L = Math.round((h - 0.55) / LH); c = [[134, 212, 106], [108, 188, 88], [88, 160, 76], [70, 140, 64]][Math.max(0, Math.min(3, L))]; }
    const k = ((H - 1 - j) * W + i) * 4; out[k] = c[0]; out[k + 1] = c[1]; out[k + 2] = c[2]; out[k + 3] = 255;
  }
  return out;
}
export function generate(d: MapDef = { kind: 'home' }) {
  setup(d);
  for (let gj = 0; gj < NY; gj++) for (let gi = 0; gi < NX; gi++) {
    const u = gi / S, v = gj / S, k = gj * NX + gi;
    let h0 = landH(u, v);
    const rp = rampAt(u, v); let rm = 0;
    if (rp) { h0 = lerp(h0, rp.h, rp.m); rm = rp.m; }
    const m = freshMask(u, v) * sst(-0.25, 0.2, h0);
    hG[k] = h0 - 0.62 * m; wG[k] = h0 - 0.24; mG[k] = m; dG[k] = coastD(u, v); rG[k] = rm;
  }
  const classify = (i: number, j: number) => {
    const gi = i * S + (S >> 1), gj = j * S + (S >> 1), k = gj * NX + gi, c = idx(i, j);
    const u = i + 0.5, v = j + 0.5, d = dG[k], h = hG[k];
    coast[c] = d;
    const sl = Math.max(Math.abs(hG[k + 1] - hG[k - 1]), Math.abs(hG[k + NX] - hG[k - NX])) * S / 2;
    let t: Cell;
    if (mG[k] > 0.5) t = ponds.some((p) => Math.hypot(u - p.u, v - p.v) < p.r + 0.6) ? 'pond' : 'river';
    else if (h < -0.13) t = 'sea';
    else if (d < sandW(u, v) + 0.45 && h < 0.5) t = 'sand';
    else if (rG[k] > 0.35) t = 'ramp';
    else if (sl > 0.55) t = 'cliff';
    else t = 'grass';
    cell[c] = t;
    level[c] = t === 'sea' || t === 'sand' ? 0 : Math.max(1, Math.min(4, Math.round((wG[k] + 0.24 - 0.55) / LH) + 1));
  };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) classify(i, j);
  // petites criques de sable isolées au pied des falaises (inaccessibles, « creux inutiles ») : on les comble au niveau du plateau voisin
  const comp = new Int32Array(W * H).fill(-1); let nc = 0;
  for (let k0 = 0; k0 < W * H; k0++) if (cell[k0] === 'sand' && comp[k0] < 0) { const st = [k0], mem: number[] = []; comp[k0] = nc;
    while (st.length) { const q = st.pop()!; mem.push(q); const i = q % W, j = (q / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (!inside(ii, jj)) continue; const r = idx(ii, jj); if (cell[r] === 'sand' && comp[r] < 0) { comp[r] = nc; st.push(r); } } }
    nc++; if (mem.length >= 60) continue;
    let top = -1e9, mi = W, mj = H, Mi = 0, Mj = 0;
    for (const q of mem) { const i = q % W, j = (q / W) | 0; mi = Math.min(mi, i); Mi = Math.max(Mi, i); mj = Math.min(mj, j); Mj = Math.max(Mj, j);
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const ii = i + a, jj = j + b; if (inside(ii, jj) && cell[idx(ii, jj)] === 'grass') top = Math.max(top, hG[(jj * S + (S >> 1)) * NX + ii * S + (S >> 1)]); } }
    if (top < 0.3) continue;
    for (const q of mem) { const i = q % W, j = (q / W) | 0;
      for (let gj = j * S - S; gj <= (j + 1) * S + S; gj++) for (let gi = i * S - S; gi <= (i + 1) * S + S; gi++) { if (gi < 0 || gj < 0 || gi >= NX || gj >= NY) continue; const k = gj * NX + gi; if (hG[k] > -0.3 && mG[k] < 0.05) { hG[k] = top; wG[k] = top - 0.24; } } }
    for (let j = Math.max(1, mj - 3); j <= Math.min(H - 2, Mj + 3); j++) for (let i = Math.max(1, mi - 3); i <= Math.min(W - 2, Mi + 3); i++) classify(i, j);
  }
  // cuvettes d'herbe basses entièrement entourées de falaises plus hautes (sans rampe ni eau) : comblées
  const cp = new Int32Array(W * H).fill(-1); let n2 = 0;
  for (let k0 = 0; k0 < W * H; k0++) if (cell[k0] === 'grass' && cp[k0] < 0) { const L0 = level[k0]; const st = [k0], mem: number[] = []; cp[k0] = n2; let open = false; let top = -1e9;
    while (st.length) { const q = st.pop()!; mem.push(q); const i = q % W, j = (q / W) | 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (!inside(ii, jj)) { open = true; continue; } const r = idx(ii, jj); const c2 = cell[r];
        if (c2 === 'grass' && level[r] === L0) { if (cp[r] < 0) { cp[r] = n2; st.push(r); } }
        else if (c2 === 'grass' && level[r] > L0) top = Math.max(top, hG[(jj * S + (S >> 1)) * NX + ii * S + (S >> 1)]);
        else if (c2 === 'cliff') { for (let t = 2; t <= 4; t++) { const i3 = i + a * t, j3 = j + b * t; if (!inside(i3, j3)) break; const r3 = idx(i3, j3); if (cell[r3] === 'grass') { if (level[r3] > L0) top = Math.max(top, hG[(j3 * S + (S >> 1)) * NX + i3 * S + (S >> 1)]); else open = true; break; } if (cell[r3] !== 'cliff') { open = true; break; } } }
        else open = true; } }
    n2++; if (open || mem.length > 150 || top < -1e8) continue;
    let mi = W, mj = H, Mi = 0, Mj = 0;
    for (const q of mem) { const i = q % W, j = (q / W) | 0; mi = Math.min(mi, i); Mi = Math.max(Mi, i); mj = Math.min(mj, j); Mj = Math.max(Mj, j); }
    for (let gj = Math.max(0, (mj - 2) * S); gj <= Math.min(NY - 1, (Mj + 3) * S); gj++) for (let gi = Math.max(0, (mi - 2) * S); gi <= Math.min(NX - 1, (Mi + 3) * S); gi++) { const k = gj * NX + gi; if (hG[k] < top && hG[k] > -0.3 && mG[k] < 0.05) { hG[k] = top; wG[k] = top - 0.24; } }
    for (let j = Math.max(1, mj - 3); j <= Math.min(H - 2, Mj + 3); j++) for (let i = Math.max(1, mi - 3); i <= Math.min(W - 2, Mi + 3); i++) classify(i, j);
  }
}

function bil(G: Float32Array, x: number, z: number) {
  const fx = (x - OX) * S, fy = (-z - OY) * S;
  const i0 = Math.max(0, Math.min(NX - 2, Math.floor(fx))), j0 = Math.max(0, Math.min(NY - 2, Math.floor(fy)));
  const tx = Math.max(0, Math.min(1, fx - i0)), ty = Math.max(0, Math.min(1, fy - j0));
  const k = j0 * NX + i0;
  return (G[k] * (1 - tx) + G[k + 1] * tx) * (1 - ty) + (G[k + NX] * (1 - tx) + G[k + NX + 1] * tx) * ty;
}
export function heightAt(x: number, z: number): number {
  const fx = (x - OX) * S, fy = (-z - OY) * S;
  if (fx < 0 || fy < 0 || fx > NX - 1 || fy > NY - 1) return -1.6;
  return bil(hG, x, z);
}
export const freshAt = (x: number, z: number) => bil(mG, x, z);
export const freshSurface = (x: number, z: number) => bil(wG, x, z);
export const coastAt = (x: number, z: number) => bil(dG, x, z);
export const SEA_Y = -0.18;
/** eau au point (x,z) : douce (rivière/étang) ou mer, avec la hauteur de surface */
export function waterAt(x: number, z: number): { kind: 'mer' | 'riviere' | 'etang'; y: number } | null {
  if (freshAt(x, z) > 0.45) { const { i, j } = toCell(x, z); return { kind: inside(i, j) && cell[idx(i, j)] === 'pond' ? 'etang' : 'riviere', y: freshSurface(x, z) }; }
  if (heightAt(x, z) < SEA_Y - 0.06) return { kind: 'mer', y: SEA_Y };
  return null;
}
export const waterLevel = (k: number) => cell[k] === 'sea' ? SEA_Y : wG[((Math.floor(k / W)) * S + (S >> 1)) * NX + (k % W) * S + (S >> 1)];
export const isWater = (k: number) => cell[k] === 'sea' || cell[k] === 'river' || cell[k] === 'pond';
generate();

/** échantillonne les formes continues (pour la carte peinte du choix d'île) — appeler previewSetup() avant */
export function previewSetup(d: MapDef) { setup(d); }
/** « carte d'identité » rapide d'une île : sert à proposer 4 îles vraiment différentes */
export function islandSig(seed: number) { setup({ kind: 'home', seed }); const asp = RX / RY; return { rivers: rivers.length, hills: hills.length, ponds: ponds.length, shape: asp > 1.28 ? 'large' : asp < 1.12 ? 'rond' : 'ovale' }; }
export function samplePt(u: number, v: number) {
  let h = landH(u, v); const rp = rampAt(u, v); if (rp) h = lerp(h, rp.h, rp.m);
  const m = freshMask(u, v) * sst(-0.25, 0.2, h);
  return { h, m, d: coastD(u, v), sw: sandW(u, v) + 0.45, r: rp ? rp.m : 0 };
}

/** hauteur du sol « naturel » (sans rampes ni eau) en coordonnées de carte : sert à vérifier une rampe posée par un joueur */
export const naturalH = (u: number, v: number) => landH(u, v);
export const worldToUV = (x: number, z: number) => ({ u: x - OX, v: -z - OY });
export const sandWidth = (u: number, v: number) => sandW(u, v);
