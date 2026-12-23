import * as THREE from 'three';
// Matière des sols vue de près (23/12) : brins d'herbe, rides et grains du sable, congères de la neige.
// Deux petites cartes calculées une seule fois : RELIEF (pentes du sable en rg, de la neige en ba) et BRINS (pentes de l'herbe en rg, hauteur en b, grain du sable en a).
// Elles se répètent tous les 4 m et inclinent la lumière : aucun triangle de plus.
export const SOL_M = 4;
/** 1 = matières fines, 0 = qualité basse (la carte graphique ne les calcule pas) */
export const MATIERE = { value: 1 };
(window as any).__matiere = MATIERE; // essais : forcer les matières fines sans carte graphique
const N = 512;
const alea = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
/** bruit doux qui se raccorde sur `c` cases */
function bruit(c: number, seed: number) {
  const R = alea(seed), v = new Float32Array(c * c); for (let k = 0; k < v.length; k++) v[k] = R();
  return (x: number, y: number) => { const X = x * c, Y = y * c, i = Math.floor(X), j = Math.floor(Y); let a = X - i, b = Y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const g = (p: number, q: number) => v[((q % c + c) % c) * c + (p % c + c) % c]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
}
/** pentes d'une hauteur (en mètres), rangées entre 0 et 255 ; k = pente maximale gardée */
function pentes(h: Float32Array, out: Uint8Array, o: number, k: number) {
  const px = SOL_M / N, B = (v: number) => Math.max(0, Math.min(255, Math.round(127.5 + 127.5 * v / k)));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const n = j * N + i; out[n * 4 + o] = B((h[j * N + (i + 1) % N] - h[j * N + (i + N - 1) % N]) / (2 * px)); out[n * 4 + o + 1] = B((h[((j + 1) % N) * N + i] - h[((j + N - 1) % N) * N + i]) / (2 * px)); }
}
const carte = (d: Uint8Array<ArrayBuffer>) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
let RELIEF: THREE.DataTexture | null = null, BRINS: THREE.DataTexture | null = null;
export function cartesSols() {
  if (RELIEF && BRINS) return { relief: RELIEF, brins: BRINS };
  const sable = new Float32Array(N * N), neige = new Float32Array(N * N), a = bruit(3, 11), b = bruit(7, 23), c = bruit(19, 31), d = bruit(64, 47), e = bruit(190, 59), f = bruit(5, 71);
  // petits tas de neige ronds, éclairés par le soleil comme un vrai relief
  const R0 = alea(83), T = Array.from({ length: 5 }, () => [R0(), R0(), 0.035 + 0.05 * R0(), 0.035 + 0.045 * R0()]);
  const tas = (x: number, y: number) => { let h = 0; for (const [u, v, r, k] of T) { const dx = Math.abs(x - u), dy = Math.abs(y - v), q = Math.hypot(Math.min(dx, 1 - dx), Math.min(dy, 1 - dy)) / r; if (q < 1) h += k * (1 - q * q) * (1 - q * q); } return h; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / N, y = j / N, n = j * N + i;
    const w = a(x, y) * 1.5 + b(x, y) * 0.55 + c(x, y) * 0.1, s = 0.5 + 0.5 * Math.sin((y * 15 + w) * Math.PI * 2);   // rides du vent : crête vive, creux large, effacées par endroits
    sable[n] = 0.013 * Math.pow(s, 1.6) * Math.max(0, Math.min(1, f(x, y) * 2.2 - 0.45)) + 0.004 * d(x, y) + 0.0022 * e(x, y);
    neige[n] = 0.10 * a(x, y) + 0.05 * b(x, y) + tas(x, y) + 0.012 * c(x, y) + 0.0022 * d(x, y) + 0.0008 * e(x, y); }
  // herbe : des milliers de brins courts, couchés dans des sens voisins par nappes, les derniers posés par-dessus les autres
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#404040'; g.fillRect(0, 0, N, N); g.lineCap = 'round'; const R = alea(5);
  for (let k = 0; k < 9000; k++) { const x = R() * N, y = R() * N, q = a(x / N, y / N) * 7 + (R() - 0.5) * 2.1, l = 8 + R() * 13, v = Math.round(50 + (k / 9000) * 105 + R() * 75);
    for (const X of [x, x - N, x + N]) for (const Y of [y, y - N, y + N]) { if (X < -24 || Y < -24 || X > N + 24 || Y > N + 24) continue; const ex = X + Math.cos(q) * l, ey = Y + Math.sin(q) * l; g.strokeStyle = `rgba(${v},${v},${v},.9)`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo((X + ex) / 2 + Math.sin(q) * 2.5, (Y + ey) / 2 - Math.cos(q) * 2.5, ex, ey); g.stroke(); } }
  const im = g.getImageData(0, 0, N, N).data, herbe = new Float32Array(N * N); for (let n = 0; n < N * N; n++) herbe[n] = im[n * 4] / 255 * 0.022;
  const r = new Uint8Array(N * N * 4), h = new Uint8Array(N * N * 4); pentes(sable, r, 0, 1); pentes(neige, r, 2, 0.6); pentes(herbe, h, 0, 1.6);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const n = j * N + i, x = i / N, y = j / N; h[n * 4 + 2] = im[n * 4]; h[n * 4 + 3] = Math.round(255 * (0.45 * e(x, y) + 0.35 * d(x, y) + 0.2 * c(x, y))); }
  RELIEF = carte(r); BRINS = carte(h); return { relief: RELIEF, brins: BRINS };
}

type X = CanvasRenderingContext2D;
/** petites choses peintes dans le sable (8 m de côté) : galets, éclats, brins d'algue, pas d'oiseau. Rien qui ressemble à un coquillage à ramasser. */
let SABLE: THREE.CanvasTexture | null = null;
export function semisSable() { return (SABLE ??= peinture(1536, 8, 91, (at, R, g) => {
  const galet = (x: number, y: number, s: number) => { const c = ['#cbb596', '#b7a58c', '#dccbaa', '#a99a88', '#e8dcc4'][Math.floor(R() * 5)], k = 0.62 + R() * 0.3; at(x, y, 0.1, R() * 6.28, () => { g.fillStyle = 'rgba(120,88,48,.42)'; g.beginPath(); g.ellipse(s * 0.14, s * 0.2, s * 1.05, s * k * 1.05, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, s, s * k, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,250,236,.55)'; g.beginPath(); g.ellipse(-s * 0.25, -s * k * 0.3, s * 0.45, s * k * 0.28, 0, 0, 7); g.fill(); }); };
  for (let k = 0; k < 17; k++) { const x = R() * 8, y = R() * 8, n = 3 + R() * 9; for (let q = 0; q < n; q++) { const a = R() * 6.28, d = Math.sqrt(R()) * 0.42; galet(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, 0.014 + R() * R() * 0.04); } }
  for (let k = 0; k < 900; k++) { const s = 0.005 + R() * 0.008; const c = ['rgba(255,250,238,.85)', 'rgba(170,132,86,.6)', 'rgba(214,176,140,.8)'][Math.floor(R() * 3)]; at(R() * 8, R() * 8, 0.05, R() * 6.28, () => { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, s, s * 0.6, 0, 0, 7); g.fill(); }); }
  for (let k = 0; k < 9; k++) { const x = R() * 8, y = R() * 8, rot = R() * 6.28, l = 0.1 + R() * 0.12; at(x, y, 0.4, rot, () => { for (let q = 0; q < 4; q++) { const u = (q - 1.5) * 0.022; for (const [o, c] of [[0.009, 'rgba(120,88,48,.3)'], [0, ['#7f8a4a', '#8f7a48', '#6f8252'][q % 3]]] as [number, string][]) { g.strokeStyle = c; g.lineWidth = 0.011; g.lineCap = 'round'; g.beginPath(); g.moveTo(-l, u + o); g.bezierCurveTo(-l * 0.3, u + 0.05 + o, l * 0.3, u - 0.06 + o, l * (0.7 + q * 0.1), u * 2 + o); g.stroke(); } } }); }
  for (let k = 0; k < 3; k++) pasOiseau(at, g, R() * 8, R() * 8, R() * 6.28, 9, 'rgba(142,106,60,.5)');
})); }
/** hiver : pas d'oiseau et de lapin, aiguilles de sapin, brindilles et feuilles prises dans la neige */
export function semisNeige() { return peinture(1536, 10, 37, (at, R, g) => {
  const ombre = 'rgba(86,114,170,.58)';
  // deux pistes de bottes : quelqu'un est passé par là
  for (let k = 0; k < 2; k++) { let x = R() * 10, y = R() * 10, a = R() * 6.28; for (let q = 0; q < 13; q++) { x += Math.cos(a) * 0.36; y += Math.sin(a) * 0.36; a += (R() - 0.5) * 0.22; const s = q % 2 ? 1 : -1; at(x - Math.sin(a) * 0.09 * s, y + Math.cos(a) * 0.09 * s, 0.2, a, () => { g.fillStyle = 'rgba(248,251,255,.75)'; g.beginPath(); g.ellipse(0.012, 0.012, 0.098, 0.056, 0, 0, 7); g.fill(); g.fillStyle = ombre; g.beginPath(); g.ellipse(0.028, 0, 0.056, 0.042, 0, 0, 7); g.ellipse(-0.05, 0, 0.034, 0.033, 0, 0, 7); g.fill(); }); } }
  for (let k = 0; k < 4; k++) pasOiseau(at, g, R() * 10, R() * 10, R() * 6.28, 12, ombre);
  for (let k = 0; k < 2; k++) { let x = R() * 10, y = R() * 10, a = R() * 6.28; for (let q = 0; q < 8; q++) { x += Math.cos(a) * 0.42; y += Math.sin(a) * 0.42; a += (R() - 0.5) * 0.4; at(x, y, 0.3, a, () => { for (const [u, v, r, s] of [[0.09, -0.055, 0.052, 0.024], [0.09, 0.055, 0.052, 0.024], [-0.06, -0.02, 0.026, 0.02], [-0.12, 0.02, 0.026, 0.02]]) { g.fillStyle = ombre; g.beginPath(); g.ellipse(u, v, r, s, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.007; g.beginPath(); g.ellipse(u, v + 0.005, r, s, 0, 0.3, 2.8); g.stroke(); } }); } }
  for (let k = 0; k < 13; k++) { const x = R() * 10, y = R() * 10, n = 6 + R() * 10; for (let q = 0; q < n; q++) { const a = R() * 6.28, d = Math.sqrt(R()) * 0.4, l = 0.03 + R() * 0.02; at(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.1, R() * 6.28, () => { g.strokeStyle = ombre; g.lineWidth = 0.006; g.beginPath(); g.moveTo(-l, 0.007); g.lineTo(l, 0.007); g.stroke(); g.strokeStyle = ['#6f8f5a', '#8a6a48', '#7f9a62'][q % 3]; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); }); } }
  for (let k = 0; k < 12; k++) { const s = 0.035 + R() * 0.02, c = ['#b8794a', '#a8623c', '#c99a5a'][k % 3]; at(R() * 10, R() * 10, 0.12, R() * 6.28, () => { for (const [o, f] of [[0.01, ombre], [0, c]] as [number, string][]) { g.fillStyle = f; g.beginPath(); g.moveTo(0, -s + o); g.quadraticCurveTo(s * 0.8, o, 0, s + o); g.quadraticCurveTo(-s * 0.8, o, 0, -s + o); g.fill(); } g.fillStyle = 'rgba(240,246,255,.85)'; g.beginPath(); g.ellipse(s * 0.1, s * 0.35, s * 0.45, s * 0.35, 0, 0, 7); g.fill(); }); }
}); }
function pasOiseau(at: At, g: X, x: number, y: number, a: number, n: number, c: string) { for (let q = 0; q < n; q++) { x += Math.cos(a) * 0.15; y += Math.sin(a) * 0.15; a += Math.sin(q * 1.7) * 0.12; const s = q % 2 ? 1 : -1; at(x - Math.sin(a) * 0.035 * s, y + Math.cos(a) * 0.035 * s, 0.1, a, () => { g.strokeStyle = c; g.lineWidth = 0.011; g.lineCap = 'round'; g.beginPath(); for (const t of [-0.6, 0, 0.6]) { g.moveTo(0, 0); g.lineTo(Math.cos(t) * 0.05, Math.sin(t) * 0.05); } g.moveTo(0, 0); g.lineTo(-0.022, 0); g.stroke(); }); } }
type At = (x: number, y: number, rad: number, rot: number, f: () => void) => void;
function peinture(P: number, M: number, seed: number, f: (at: At, R: () => number, g: X) => void) {
  const c = document.createElement('canvas'); c.width = c.height = P; const g = c.getContext('2d')!, k = P / M;
  const at: At = (x, y, rad, rot, d) => { x = ((x % M) + M) % M; y = ((y % M) + M) % M; for (const dx of [-M, 0, M]) for (const dy of [-M, 0, M]) { const X = x + dx, Y = y + dy; if (X < -rad || Y < -rad || X > M + rad || Y > M + rad) continue; g.save(); g.translate(X * k, Y * k); g.rotate(rot); g.scale(k, k); d(); g.restore(); } };
  // le hasard est tiré une fois par objet, pas une fois par copie : les bords se raccordent
  f(at, alea(seed), g);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.premultiplyAlpha = true; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t;
}
