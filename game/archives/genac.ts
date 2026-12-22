// PROTOTYPE de génération « à la Animal Crossing » (pour valider les cartes avant de l'intégrer au jeu) :
// île en rectangle aux coins arrondis, côte rocheuse au nord, plages à l'ouest / à l'est / au sud,
// 3 niveaux en terrasses (bas au sud, haut au nord), une rivière ramifiée née sur les hauteurs avec
// 2 embouchures (ouest et sud), quelques petits étangs ronds, des rochers gris le long de la côte.
export const GW = 112, GH = 100;

const hashS = (n: number) => { let x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
function mkNoise(seed: number) {
  const h = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); };
  const n = (x: number, y: number) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; const a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), d = h(ix + 1, iy + 1); const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy; };
  return (x: number, y: number) => n(x, y) * 0.55 + n(x * 2.1 + 5, y * 2.1 + 3) * 0.3 + n(x * 4.3 + 11, y * 4.3 + 7) * 0.15;
}
const segD = (px: number, py: number, a: number[], b: number[]) => { const dx = b[0] - a[0], dy = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); };

export interface ACIsland { seed: number; land: (u: number, v: number) => number; sample: (u: number, v: number) => { coast: number; sand: boolean; rock: boolean; level: number; water: number }; rivers: number[][][]; ponds: { u: number; v: number; r: number }[]; airport: { u: number; v: number } }

export function genAC(seed: number): ACIsland {
  let st = (seed * 2654435761) >>> 0 || 1; const R = () => { st ^= st << 13; st >>>= 0; st ^= st >>> 17; st ^= st << 5; st >>>= 0; return st / 4294967296; };
  const fb = mkNoise(seed % 997);
  const cx = GW / 2, cy = GH / 2, hx = 43 + R() * 4, hy = 37 + R() * 3, cr = 9 + R() * 5;
  // distance à la côte (positif = à l'intérieur) : rectangle arrondi + bord irrégulier
  const coast = (u: number, v: number) => { const qx = Math.abs(u - cx) - hx + cr, qy = Math.abs(v - cy) - hy + cr; const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - cr; return -d + (fb(u * 0.11, v * 0.11) - 0.5) * 4.5 + (fb(u * 0.35 + 9, v * 0.35) - 0.5) * 1.2; };
  const vmin = cy - hy, vmax = cy + hy, umin = cx - hx, umax = cx + hx;
  const north = (v: number) => (v - vmin) / (vmax - vmin);
  const beachW = (u: number, v: number) => (2.8 + fb(u * 0.2 + 4, v * 0.2) * 2.2) * (1 - Math.max(0, Math.min(1, (north(v) - 0.78) / 0.08)));
  // rochers de la côte : tout le nord + quelques avancées rocheuses sur les côtés
  const outcrops: { u: number; v: number; r: number }[] = []; for (let k = 0; k < 7; k++) { const side = k % 3; const t = R(); outcrops.push(side === 0 ? { u: umin + 1, v: vmin + 10 + t * (hy * 1.4), r: 2 + R() * 2.2 } : side === 1 ? { u: umax - 1, v: vmin + 10 + t * (hy * 1.4), r: 2 + R() * 2.2 } : { u: umin + 14 + t * (hx * 1.6), v: vmin + 1, r: 1.6 + R() * 1.6 }); }
  // niveaux : terrasses en escalier du sud vers le nord, bords organiques
  const lvlF = (u: number, v: number) => { const n = north(v); return n * 2.5 - 0.25 + (fb(u * 0.05 + 3, v * 0.05) - 0.5) * 1.6 + (fb(u * 0.13, v * 0.13 + 8) - 0.5) * 0.35; };
  // rivière : 2 embouchures (ouest, sud), un confluent au centre, une branche qui monte jusqu'aux hauteurs, parfois une 2e source
  const mouthW = [umin - 3, vmin + hy * (0.55 + R() * 0.5)], mouthS = [umin + hx * (0.9 + R() * 0.7), vmin - 3];
  const J = [cx - 6 + R() * 12, vmin + hy * (0.8 + R() * 0.25)];
  const src1 = [cx - 18 + R() * 36, vmax - 9 - R() * 4];
  const meander = (a: number[], b: number[], amp: number) => { const pts: number[][] = []; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(3, Math.ceil(L / 2)); const ph = R() * 9, f2 = 1 + R(); const nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    for (let k = 0; k <= n; k++) { const t = k / n; const o = Math.sin(t * Math.PI) * (Math.sin(t * 5.2 * f2 + ph) * amp + Math.sin(t * 9 + ph * 2) * amp * 0.15); pts.push([a[0] + (b[0] - a[0]) * t + nx * o, a[1] + (b[1] - a[1]) * t + ny * o]); } return pts; };
  const rivers = [meander(J, mouthW, 3.5), meander(J, mouthS, 3.5), meander(J, src1, 3)];
  if (R() < 0.75) { const mid = rivers[2][Math.floor(rivers[2].length * (0.35 + R() * 0.25))]; const src2 = [mid[0] + (R() < 0.5 ? -1 : 1) * (14 + R() * 10), vmax - 8 - R() * 8]; rivers.push(meander(mid, src2, 2.5)); }
  const rivD = (u: number, v: number) => { let d = 1e9; for (const r of rivers) for (let k = 0; k < r.length - 1; k++) d = Math.min(d, segD(u, v, r[k], r[k + 1])); return d; };
  // petits étangs ronds, loin de la rivière et de la côte
  const ponds: { u: number; v: number; r: number }[] = []; for (let t = 0; t < 60 && ponds.length < 2 + Math.floor(R() * 2); t++) { const u = umin + 10 + R() * (hx * 2 - 20), v = vmin + 10 + R() * (hy * 2 - 20); if (coast(u, v) > 9 && rivD(u, v) > 7 && ponds.every((p) => Math.hypot(p.u - u, p.v - v) > 14)) ponds.push({ u, v, r: 1.6 + R() * 1.6 }); }
  let au = cx + (R() - 0.5) * 16; if (Math.abs(au - mouthS[0]) < 12) au = mouthS[0] + (mouthS[0] < cx ? 14 : -14); const airport = { u: au, v: vmin - 1 };
  const RW = 1.15;   // demi-largeur de rivière
  const sample = (u: number, v: number) => {
    const c = coast(u, v); const n = north(v);
    let rock = false; if (c > -1.2 && c < 0.8 + fb(u * 0.45, v * 0.45) * 2.4 && n > 0.8) rock = true;
    for (const o of outcrops) if (Math.hypot(u - o.u, v - o.v) < o.r + (fb(u * 0.5, v * 0.5) - 0.5) * 1.2) rock = true;
    const sand = c > 0 && c < beachW(u, v) && !rock;
    let level = 0; if (c > beachW(u, v) + 1.5) { const f = lvlF(u, v) - Math.max(0, (6 - c) * 0.12); level = f >= 2 ? 2 : f >= 1 ? 1 : 0; }
    let water = 0; const rd = rivD(u, v); if (c > -2) water = Math.max(water, 1 - Math.max(0, Math.min(1, (rd - RW) / 0.35)));
    for (const p of ponds) { const pr = p.r + (fb(u * 0.6 + p.u, v * 0.6) - 0.5) * 0.9; water = Math.max(water, 1 - Math.max(0, Math.min(1, (Math.hypot(u - p.u, (v - p.v) * 1.15) - pr) / 0.35))); }
    return { coast: c, sand, rock, level, water };
  };
  return { seed, land: coast, sample, rivers, ponds, airport };
}

/** carte dans le style de la carte du jeu de référence : aplats doux, niveaux en verts, mer et rivières turquoise clair */
export function drawAC(cv: HTMLCanvasElement, isl: ACIsland, P = 6, title = '') {
  const Wp = GW * P, Hp = GH * P; cv.width = Wp; cv.height = Hp; const x = cv.getContext('2d')!; const img = x.createImageData(Wp, Hp); const D = img.data;
  const lv = new Int8Array(Wp * Hp), ty = new Int8Array(Wp * Hp);   // ty: 0 mer, 1 sable, 2 herbe, 3 eau douce, 4 rocher
  const COL: Record<string, number[]> = { sea: [139, 214, 198], sea2: [120, 202, 188], sand: [241, 228, 168], rock: [110, 114, 128], rockHi: [140, 144, 158], g0: [58, 112, 60], g1: [78, 145, 70], g2: [108, 178, 92], water: [139, 214, 198] };
  // lissage : on calcule le niveau sur une grille fine puis on retire les petits morceaux isolés (≥ 25 cases)
  for (let py = 0; py < Hp; py++) for (let px = 0; px < Wp; px++) { const u = (px + 0.5) / P, v = GH - (py + 0.5) / P; const s = isl.sample(u, v); const k = py * Wp + px;
    ty[k] = s.rock ? 4 : s.coast <= 0 ? 0 : s.water > 0.5 ? 3 : s.sand ? 1 : 2; lv[k] = s.level; }
  const minArea = 25 * P * P; const seen = new Int32Array(Wp * Hp).fill(-1); const q = new Int32Array(Wp * Hp);
  for (const L of [2, 1]) { seen.fill(-1); for (let k0 = 0; k0 < Wp * Hp; k0++) { if (lv[k0] < L || seen[k0] >= 0) continue; let n = 0; q[n++] = k0; seen[k0] = k0; for (let h = 0; h < n; h++) { const k = q[h], px = k % Wp; for (const nb of [k - 1, k + 1, k - Wp, k + Wp]) { if (nb < 0 || nb >= Wp * Hp || (nb === k - 1 && px === 0) || (nb === k + 1 && px === Wp - 1)) continue; if (lv[nb] >= L && seen[nb] < 0) { seen[nb] = k0; q[n++] = nb; } } } if (n < minArea) for (let h = 0; h < n; h++) lv[q[h]] = L - 1; } }
  for (let k = 0; k < Wp * Hp; k++) { const t = ty[k]; let c: number[];
    if (t === 0) c = COL.sea; else if (t === 1) c = COL.sand; else if (t === 3) c = COL.water; else if (t === 4) c = COL.rock; else c = lv[k] === 2 ? COL.g2 : lv[k] === 1 ? COL.g1 : COL.g0;
    const o = k * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; }
  // contours : bord des falaises (plus foncé), bord des rochers, bord de l'eau douce
  const edge = (k: number, test: (a: number, b: number) => boolean, c: number[], a: number) => { const o = k * 4; D[o] = D[o] * (1 - a) + c[0] * a; D[o + 1] = D[o + 1] * (1 - a) + c[1] * a; D[o + 2] = D[o + 2] * (1 - a) + c[2] * a; void test; };
  for (let py = 1; py < Hp - 1; py++) for (let px = 1; px < Wp - 1; px++) { const k = py * Wp + px; const t = ty[k];
    if (t === 2 && [k - 1, k + 1, k - Wp, k + Wp].some((nb) => ty[nb] === 2 && lv[nb] < lv[k])) edge(k, () => true, [36, 70, 40], 0.55);
    if (t === 4 && [k - 1, k + 1, k - Wp, k + Wp].some((nb) => ty[nb] !== 4)) edge(k, () => true, [70, 72, 84], 0.8);
    if (t === 4 && py > 2 && ty[k - 2 * Wp] === 4 && ty[k + 2 * Wp] !== 4) edge(k, () => true, COL.rockHi, 0.0);
    if (t === 3 && [k - 1, k + 1, k - Wp, k + Wp].some((nb) => ty[nb] === 2)) edge(k, () => true, [170, 230, 220], 0.6);
    if (t === 0 && [k - 1, k + 1, k - Wp, k + Wp].some((nb) => ty[nb] === 1)) edge(k, () => true, [250, 248, 230], 0.7); }
  x.putImageData(img, 0, 0);
  // petits triangles de vagues au large (comme sur la carte de référence)
  x.fillStyle = 'rgba(110,190,176,0.8)'; for (let n = 0; n < 40; n++) { const px = hashS(n + isl.seed) * Wp, py = hashS(n * 3 + isl.seed) * Hp; const u = px / P, v = GH - py / P; if (isl.land(u, v) > -5) continue; x.beginPath(); x.moveTo(px, py); x.lineTo(px + P * 0.9, py); x.lineTo(px + P * 0.45, py - P * 0.6); x.fill(); }
  // ponton de l'aéroport (sud)
  { const ax = isl.airport.u * P, ay = (GH - isl.airport.v) * P; x.fillStyle = '#7a7e8e'; x.beginPath(); x.roundRect(ax - P * 3, ay - P * 1, P * 6, P * 3, P); x.fill(); x.fillStyle = '#c8a070'; x.fillRect(ax - P * 0.6, ay - P * 4, P * 1.2, P * 3.2); }
  if (title) { x.fillStyle = 'rgba(255,255,255,0.85)'; x.font = `bold ${P * 2.6}px Nunito, sans-serif`; x.fillText(title, P * 2, P * 4); }
}
