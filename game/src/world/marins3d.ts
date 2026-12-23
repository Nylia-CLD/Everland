import * as THREE from 'three';
import { grain } from './grainMeubles';   /* 23/12 (8.3) : carapace grenée (sorte 1) */
import { Geo } from './poissons3d';
// 22/12, étape 8.3 : faune marine (crabes, crevette, poulpe, raie, hippocampe, oursin…). Un seul maillage peint par bête. Avant = +z, haut = +y, pattes posées à y = 0.
const col = (c: number | THREE.Color) => new THREE.Color(c as any), mel = (a: number | THREE.Color, b: number | THREE.Color, t: number) => col(a).lerp(col(b), Math.max(0, Math.min(1, t))), M4 = () => new THREE.Matrix4();
/** passage doux de 0 à 1 quand v va de a à b (a peut être plus grand que b) */
const lisse = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** bruit doux pour les taches */
const br = (x: number, y: number, z: number) => Math.sin(x * 7.1 + Math.sin(y * 5.3) * 1.7) * Math.sin(y * 6.7 + Math.sin(z * 6.1) * 1.9) * Math.sin(z * 7.9 + Math.sin(x * 4.7) * 1.5);
const effile = (r0: number, r1: number) => (t: number) => (r0 + (r1 - r0) * t) * Math.min(1, Math.sqrt(t * 14 + 0.02), Math.sqrt((1 - t) * 14 + 0.004));

/** pince à deux doigts, posée en p et tournée de lacet a ; c couleur, bout couleur des doigts */
export function pince(g: Geo, p: number[], a: number, s: number, c: number, bout: number, tang = 0) {
  const m = M4().makeRotationFromEuler(new THREE.Euler(tang, a, 0, 'YXZ')); m.scale(new THREE.Vector3(s, s, s)); m.setPosition(p[0], p[1], p[2]);
  g.place(m, () => {
    g.masse(0, 0, 0.42, 0.36, 0.3, 0.5, (v) => mel(c, 0xfff0dc, lisse(-0.3, -0.95, v.y) * 0.5), (v) => { v.x *= 0.85 + 0.25 * lisse(-0.6, 0.6, v.z); }, 16);
    g.boyau([[-0.2, 0.02, 0.62], [-0.3, 0.02, 0.98], [-0.16, 0.02, 1.34], [0.03, 0.02, 1.5]], effile(0.2, 0.05), (t) => mel(c, bout, lisse(0.3, 0.6, t)), 0.85, 14, 9);
    g.boyau([[0.2, 0, 0.66], [0.31, 0, 0.94], [0.24, 0, 1.24], [0.1, 0, 1.42]], effile(0.15, 0.04), (t) => mel(c, bout, lisse(0.3, 0.6, t)), 0.85, 14, 9);
  });
}
const patte = (g: Geo, pts: number[][], r: number, c: number, bout: number) => g.boyau(pts, (t) => r * (1 - t * 0.68) * (1 + 0.16 * Math.sin(t * Math.PI * 5)) * Math.min(1, Math.sqrt((1 - t) * 12)), (t, n) => mel(mel(c, 0xffffff, n > 0.4 ? 0.12 : 0), bout, lisse(0.72, 0.95, t)), 1, 18, 7);

/** crabe : carapace dentelée, quatre paires de pattes, pinces, yeux sur tige */
function crabe(o: { c: number; ventre: number; tache: number; pince: number; bout: number; large?: number; dents?: number; tige?: number; geante?: boolean; ourlet?: boolean }) {
  const g = new Geo(), L = o.large ?? 0.07, d = o.dents ?? 5;
  g.masse(0, 0.043, 0, L, 0.028, 0.05, (v) => v.y < -0.15 ? mel(o.c, o.ventre, lisse(-0.15, -0.45, v.y)) : mel(o.c, o.tache, lisse(0.12, 0.4, br(v.x * 1.5, v.y, v.z * 1.5)) * 0.75), (v) => {
    const t = Math.atan2(v.x, v.z), bord = 1 - Math.abs(v.y), a = Math.abs(t); v.x *= 1 + 0.12 * v.z; if (v.z < 0) v.z *= 0.82;
    const k = o.ourlet ? 0.035 * Math.abs(Math.cos(t * 13)) : a > 0.45 && a < 1.75 ? 0.075 * Math.abs(Math.sin((a - 0.45) / 1.3 * Math.PI * d)) : 0; v.x *= 1 + k * bord; v.z *= 1 + k * bord; if (v.y > 0) v.y *= 1 - 0.1 * Math.cos(v.x * 9) * bord; }, 60);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const z = 0.018 - i * 0.018, e = (i - 1.2) * -0.024, x = L * (0.82 - 0.05 * i), l = 0.05 - Math.abs(i - 1.3) * 0.004; patte(g, [[s * x, 0.036, z], [s * (x + l * 0.7), 0.062, z + e * 0.6], [s * (x + l * 1.15), 0.036, z + e * 1.1], [s * (x + l * 1.3), 0.0, z + e * 1.5]], 0.0088, o.c, 0x3a2620); }
    const gr = o.geante ? (s > 0 ? 0.062 : 0.022) : 0.04, x = L * 0.8, av = o.geante && s > 0 ? [s * (L + 0.004), 0.045, 0.062] : [s * (L * 0.92), 0.042, 0.064];
    g.boyau([[s * x, 0.038, 0.026], [s * (L + 0.026), 0.046, 0.04], av], (t) => 0.0105 + 0.003 * t, () => o.c, 1, 10, 8); pince(g, av, o.geante && s > 0 ? -1.0 : -s * 0.42, gr, o.pince, o.bout);
    const h = o.tige ?? 0.02, ex = s * 0.021; g.boyau([[ex * 0.85, 0.056, 0.036], [ex, 0.062 + h * 0.6, 0.045], [ex, 0.062 + h, 0.047]], () => 0.0042, () => o.c, 1, 6, 7); g.oeil(ex, 0.066 + h, 0.049, 0.0098);
  }
  g.boyau([[-0.012, 0.043, 0.0465], [0, 0.039, 0.0495], [0.012, 0.043, 0.0465]], () => 0.0016, () => 0x3a2020, 1, 8, 5);
  return g;
}
const ermite = (c: number, bout: number) => { const g = new Geo();   // le corps du bernard-l'ermite ; sa coquille reste celle de bugs.ts
  g.masse(0, 0.03, 0.032, 0.026, 0.02, 0.03, (v) => mel(c, 0xfff0dc, lisse(-0.2, -0.9, v.y) * 0.6), undefined, 18);
  for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) patte(g, [[s * 0.018, 0.026, 0.036 - i * 0.012], [s * 0.044, 0.046, 0.05 - i * 0.016], [s * 0.058, 0, 0.064 - i * 0.026]], 0.0062, c, bout); g.boyau([[s * 0.016, 0.028, 0.05], [s * 0.034, 0.032, 0.062], [s * 0.034, 0.024, 0.074]], () => 0.0075, () => c, 1, 8, 7); pince(g, [s * 0.034, 0.024, 0.07], -s * 0.35, s > 0 ? 0.032 : 0.024, c, bout); g.boyau([[s * 0.008, 0.04, 0.05], [s * 0.013, 0.063, 0.06]], () => 0.0028, () => c, 1, 5, 6); g.oeil(s * 0.013, 0.067, 0.061, 0.0068); g.boyau([[s * 0.005, 0.038, 0.06], [s * 0.02, 0.058, 0.09], [s * 0.04, 0.05, 0.115]], (t) => 0.0014 * (1 - t * 0.6), () => bout, 1, 10, 4); }
  return g; };

/** crustacé à queue : crevette (dos rond, rostre) ou écrevisse (pinces) */
function crevette() {
  const g = new Geo(), A = 0xff8f76, B = 0xffd9c8, dos: number[][] = []; for (let k = 0; k <= 12; k++) { const t = k / 12, a = -0.35 + t * 2.55; dos.push([0, 0.085 + Math.cos(a) * 0.062, 0.02 - Math.sin(a) * 0.095]); } dos.unshift([0, 0.128, 0.1]);
  g.boyau(dos, (t) => (t < 0.35 ? 0.034 * Math.sqrt(Math.min(1, t * 5 + 0.03)) : 0.034 - (t - 0.35) * 0.036) * (1 + 0.07 * Math.sin(t * 60) * +(t > 0.36)), (t, n) => mel(mel(A, B, lisse(0.35, -0.8, n)), 0xe8503e, t > 0.36 ? lisse(0.35, 0.9, Math.sin(t * 60 - 1)) * 0.75 : lisse(0.55, 0.95, Math.sin(t * 46)) * 0.5), 1.18, 60, 16);
  const f = dos[13]; for (const k of [-1.1, -0.4, 0.4, 1.1]) g.boyau([[0, f[1], f[2]], [k * 0.018, f[1] - 0.018, f[2] + 0.018], [k * 0.034, f[1] - 0.03, f[2] + 0.048]], (t) => 0.014 * Math.sin(0.35 + t * 2.7), (t) => mel(0xff7a62, 0xfff0e4, lisse(0.7, 1, t)), 0.28, 10, 8);
  g.boyau([[0, 0.148, 0.075], [0, 0.156, 0.11], [0, 0.168, 0.15]], (t) => 0.009 * (1 - t * 0.9), () => 0xe8503e, 1.2, 8, 6);
  for (const s of [-1, 1]) { g.oeil(s * 0.024, 0.142, 0.098, 0.0125); for (let k = 0; k < 5; k++) g.boyau([[s * 0.014, 0.105, 0.075 - k * 0.018], [s * 0.034, 0.066, 0.092 - k * 0.022], [s * 0.026, 0.02, 0.088 - k * 0.026]], (t) => 0.0042 * (1 - t * 0.6), () => 0xff9c84, 1, 10, 5); for (let k = 0; k < 4; k++) g.boyau([[s * 0.01, 0.1 - k * 0.012, -0.022 - k * 0.013], [s * 0.018, 0.075 - k * 0.012, -0.012 - k * 0.01], [s * 0.014, 0.055 - k * 0.01, -0.012 - k * 0.012]], (t) => 0.0075 * (1 - t * 0.7), () => B, 0.5, 8, 6);
    g.boyau([[s * 0.01, 0.128, 0.112], [s * 0.05, 0.19, 0.14], [s * 0.09, 0.2, 0.03], [s * 0.11, 0.15, -0.09]], (t) => 0.0026 * (1 - t * 0.6), () => 0xe8503e, 1, 26, 5); g.boyau([[s * 0.008, 0.12, 0.115], [s * 0.018, 0.13, 0.155], [s * 0.034, 0.118, 0.19]], (t) => 0.0024 * (1 - t * 0.5), () => 0xff9c84, 1, 10, 5); }
  return g;
}
function ecrevisse() {
  const g = new Geo(), A = 0xd6402e, B = 0xffa57e, D = 0x8e241c;
  g.boyau([[0, 0.052, 0.145], [0, 0.054, 0.08], [0, 0.05, 0.0]], (t) => 0.043 * Math.sqrt(Math.min(1, t * 4 + 0.06)) * (1 - 0.1 * t), (t, n) => mel(mel(A, B, lisse(-0.1, -0.8, n)), D, lisse(0.88, 0.98, Math.cos((t - 0.62) * 9)) * 0.7), 0.85, 26, 18);
  g.boyau([[0, 0.05, 0.01], [0, 0.056, -0.06], [0, 0.044, -0.13], [0, 0.022, -0.175]], (t) => (0.04 - t * 0.014) * (1 + 0.075 * Math.abs(Math.sin(t * Math.PI * 6))), (t, n) => mel(mel(A, D, 1 - lisse(0, 0.4, Math.abs(Math.sin(t * Math.PI * 6)))), B, lisse(-0.2, -0.8, n)), 0.72, 54, 16);
  for (let k = -2; k <= 2; k++) g.boyau([[k * 0.007, 0.022, -0.168], [k * 0.019, 0.016, -0.2], [k * 0.027, 0.012, -0.236 + Math.abs(k) * 0.008]], (t) => 0.0165 * Math.sin(0.4 + t * 2.5), (t) => mel(A, B, lisse(0.75, 1, t)), 0.22, 10, 8);
  g.boyau([[0, 0.078, 0.11], [0, 0.076, 0.148], [0, 0.08, 0.175]], (t) => 0.0105 * (1 - t * 0.92), () => D, 0.8, 8, 7);
  for (const s of [-1, 1]) { g.oeil(s * 0.022, 0.085, 0.132, 0.0098); g.boyau([[s * 0.03, 0.045, 0.108], [s * 0.074, 0.056, 0.13], [s * 0.07, 0.048, 0.172]], () => 0.0115, () => A, 1, 14, 9); pince(g, [s * 0.07, 0.046, 0.165], -s * 0.12, 0.062, A, D); for (let k = 0; k < 4; k++) patte(g, [[s * 0.03, 0.042, 0.075 - k * 0.022], [s * 0.066, 0.056, 0.078 - k * 0.032], [s * 0.088, 0, 0.076 - k * 0.042]], 0.0062, A, D); g.boyau([[s * 0.012, 0.07, 0.145], [s * 0.05, 0.12, 0.21], [s * 0.11, 0.1, 0.27]], (t) => 0.0026 * (1 - t * 0.6), () => D, 1, 18, 5); g.boyau([[s * 0.008, 0.064, 0.15], [s * 0.018, 0.08, 0.19], [s * 0.034, 0.074, 0.215]], (t) => 0.002 * (1 - t * 0.4), () => B, 1, 10, 5); }
  return g;
}
function poulpe() {
  const g = new Geo(), A = 0xf0705c, B = 0xffc9b6, D = 0xc24436;
  g.masse(0, 0.155, -0.03, 0.092, 0.115, 0.098, (v) => mel(mel(A, D, lisse(0.16, 0.42, br(v.x * 2, v.y * 2, v.z * 2)) * 0.8), B, lisse(-0.45, -0.95, v.y)), (v) => { const k = lisse(0.2, -0.9, v.y); v.x *= 1 - 0.18 * k; v.z -= Math.max(0, v.y) ** 1.4 * 0.42; }, 36);
  g.masse(0, 0.075, 0.012, 0.074, 0.045, 0.068, (v) => mel(A, B, lisse(0, -0.8, v.y) * 0.6), undefined, 24);
  for (const s of [-1, 1]) { g.boule(s * 0.056, 0.106, 0.042, 0.029, 0.031, 0.029, A, 14); g.boule(s * 0.063, 0.11, 0.053, 0.0215, 0.0235, 0.0215, 0xfff4dc, 14); g.boule(s * 0.069, 0.11, 0.064, 0.0145, 0.0125, 0.0125, 0x140f18, 12); g.boule(s * 0.069, 0.116, 0.0745, 0.0045, 0.0045, 0.0035, 0xffffff, 8); }
  g.boyau([[-0.014, 0.083, 0.081], [0, 0.076, 0.0835], [0.014, 0.083, 0.081]], () => 0.0022, () => 0x7a2a2a, 1, 8, 5);
  for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * 6.2832, c = Math.sin(a), d = Math.cos(a), px = d, pz = -c, w = (k % 2 ? 1 : -1) * 0.045, l = 0.2 + (k % 3) * 0.018, q = (r: number, y: number, e: number) => [c * r + px * e, y, d * r + pz * e]; const R = (t: number) => 0.0285 * (1 - t) ** 0.8 + 0.0045 * Math.min(1, (1 - t) * 20);
    const pts = [q(0.04, 0.07, 0), q(0.09, 0.034, 0), q(0.14, 0.023, w * 0.5), q(l - 0.01, 0.022, w), q(l + 0.012, 0.042, w * 0.9), q(l - 0.004, 0.062, w * 0.6), q(l - 0.02, 0.052, w * 0.45)]; g.boyau(pts, R, (t, n) => mel(mel(A, D, lisse(0.5, 1, Math.sin(t * 40)) * 0.45), B, lisse(-0.1, -0.6, n)), 1, 40, 10);
    const crv = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(v[0], v[1], v[2]))); for (let i = 0; i < 9; i++) { const t = 0.3 + i * 0.072, p = crv.getPointAt(t), T = crv.getTangentAt(t), S = new THREE.Vector3(0, 1, 0).cross(T).normalize(), N = T.clone().cross(S), r = R(t); for (const s of [-1, 1]) { const o = p.clone().addScaledVector(N, -r * 0.72).addScaledVector(S, s * r * 0.62); g.boule(o.x, o.y, o.z, r * 0.26, r * 0.26, r * 0.26, 0xfff0e4, 6); } } }
  return g;
}
function raie() {
  const g = new Geo(), A = 0x9a7f62, D = 0x63503f, B = 0xfbf3e6, n = 40;
  // disque en losange aux bords ondulés ; dessus tacheté, dessous crème
  for (const d of [1, -1]) g.grille(n, 24, (a, b) => { const t = a * 6.2832, c = Math.cos(t), s = Math.sin(t), R = 0.3 / (Math.abs(s) ** 1.25 + (Math.abs(c) * (c > 0 ? 1.45 : 1.55)) ** 1.25) ** 0.8, r = b * R, x = s * r, z = c * r + 0.02, e = Math.max(0, 1 - b * b), y = 0.05 + d * (0.028 * e ** 1.1 + 0.022 * Math.exp(-((x / 0.05) ** 2) - ((z - 0.03) / 0.11) ** 2) * e) + 0.055 * (Math.abs(x) / 0.3) ** 2.2 + 0.008 * Math.sin(z * 34) * b ** 3; return d > 0 ? [x, y, z] : [-x, y, z]; }, () => [0.02, 0.02],
    (a, b) => { const t = a * 6.2832, x = Math.sin(t) * b, z = Math.cos(t) * b; if (d < 0) return col(B); return mel(mel(A, 0xc4a884, lisse(0.55, 0.05, Math.abs(x)) * 0.5), D, Math.max(lisse(0.2, 0.34, br(x * 3.2, 1.3, z * 3.2)) * 0.85, lisse(0.92, 1, b) * 0.6)); });
  g.boyau([[0, 0.052, -0.15], [0, 0.056, -0.27], [0.012, 0.062, -0.38], [-0.008, 0.075, -0.5]], (t) => 0.0135 * (1 - t * 0.86), (t, m) => mel(A, D, lisse(0.3, 0.9, Math.sin(t * 50)) * 0.5 + (m < -0.5 ? -0.3 : 0)), 1, 34, 9);
  for (let k = 0; k < 9; k++) g.boule(0, 0.069 + 0.004 * +(k > 2) - k * 0.0002, -0.13 - k * 0.022, 0.0032, 0.008, 0.005, 0xf0e2c8, 6);
  for (const s of [-1, 1]) { g.boule(s * 0.038, 0.098, 0.092, 0.019, 0.017, 0.023, A, 12); g.boule(s * 0.045, 0.105, 0.1, 0.0125, 0.0115, 0.0135, 0xf4d98a, 12); g.boule(s * 0.05, 0.106, 0.104, 0.0085, 0.0085, 0.009, 0x120f14, 10); g.boule(s * 0.055, 0.111, 0.11, 0.0028, 0.0028, 0.0028, 0xffffff, 6); g.boyau([[s * 0.04, 0.05, -0.13], [s * 0.07, 0.048, -0.165], [s * 0.062, 0.046, -0.2]], (t) => 0.024 * Math.sin(0.5 + t * 2.4), () => A, 0.25, 10, 8);
    for (let k = 0; k < 5; k++) g.boyau([[s * 0.03, 0.0215, 0.05 - k * 0.018], [s * 0.052, 0.0235, 0.046 - k * 0.018]], () => 0.0018, () => 0xc9a48c, 1, 4, 4); }
  g.boyau([[-0.03, 0.026, 0.1], [0, 0.022, 0.092], [0.03, 0.026, 0.1]], () => 0.003, () => 0xb07a68, 1, 8, 5);
  return g;
}
function hippocampe(A = 0xffa634, B = 0xffedba) {
  const g = new Geo(), D = 0xd9701c, Z = new THREE.Vector3(0, 0, 1);
  const an = (t: number) => Math.sin(t * Math.PI * 17), dos = [[0, 0.335, 0.012], [0, 0.29, -0.022], [0, 0.235, -0.008], [0, 0.185, 0.012], [0, 0.135, -0.002], [0, 0.085, -0.03], [0, 0.04, -0.03], [0, 0.018, 0.004], [0, 0.034, 0.034], [0, 0.056, 0.022], [0, 0.05, 0.004]];
  g.boyau(dos, (t) => (t < 0.32 ? 0.021 + 0.026 * lisse(0.05, 0.3, t) : 0.047 * (1 - lisse(0.32, 1.02, t)) ** 1.15 + 0.005) * (1 + 0.075 * an(t)) * Math.min(1, Math.sqrt((1 - t) * 30)), (t, n) => mel(mel(A, B, lisse(0.15, 0.75, n) * +(t < 0.62)), D, lisse(-0.15, -0.95, an(t)) * 0.55), 1.12, 120, 16, Z);
  g.masse(0, 0.342, 0.03, 0.035, 0.036, 0.046, (v) => mel(A, B, lisse(0, -0.9, v.y) * 0.6), undefined, 22);
  g.boyau([[0, 0.336, 0.055], [0, 0.324, 0.095], [0, 0.315, 0.13]], (t) => 0.0165 - 0.006 * Math.sin(t * Math.PI) + 0.002 * t, (t) => mel(A, D, lisse(0.86, 1, t) * 0.7), 1, 14, 12); g.boule(0, 0.3147, 0.131, 0.0125, 0.0125, 0.006, D, 10);
  for (const [z, h] of [[0.036, 0.022], [0.018, 0.034], [0, 0.03], [-0.018, 0.018]]) g.boyau([[0, 0.366, z], [0, 0.38 + h * 0.5, z - 0.008], [0, 0.372 + h, z - 0.017]], (t) => 0.009 * (1 - t * 0.75), (t) => mel(A, D, t), 1, 8, 7);
  for (let k = 0; k < 9; k++) { const t = 0.12 + k * 0.05, i = t * 10, j = Math.floor(i), f = i - j, y = dos[j][1] + (dos[j + 1][1] - dos[j][1]) * f, z = dos[j][2] + (dos[j + 1][2] - dos[j][2]) * f; g.boyau([[0, y, z - 0.03], [0, y + 0.006, z - 0.054 + Math.abs(k - 3.5) * 0.0025]], (q) => 0.008 * (1 - q * 0.8), () => D, 1, 5, 6); }
  g.voile((s) => [0, 0.215 - s * 0.075, -0.034 + s * 0.006 * (s > 0.5 ? -1 : 1)], (s) => [0, 0.23 - s * 0.1, -0.034 - 0.062 * Math.sin(0.5 + s * 2.2)], 8, 0xffd27a, 0xfff0c4, 0.07);
  for (const s of [-1, 1]) { g.oeil(s * 0.03, 0.352, 0.042, 0.0135, 0xfff6e2); g.voile((q) => [s * 0.03, 0.322 - q * 0.02, 0.008], (q) => [s * 0.058, 0.33 - q * 0.042, -0.012 - 0.012 * Math.sin(q * 3)], 5, 0xffd27a, 0xfff0c4, 0.07); }
  return g;
}
/** oursin : piquants dans tous les sens, longs dessus et courts dessous */
function oursin() {
  const g = new Geo(), A = 0x5a2f80; g.masse(0, 0.085, 0, 0.088, 0.07, 0.088, (v) => mel(A, 0x8a55b4, lisse(0.55, 0.95, Math.abs(Math.cos(Math.atan2(v.x, v.z) * 5))) * 0.7), undefined, 40);
  const n = 190; for (let k = 0; k < n; k++) { const y = 1 - 2 * (k + 0.5) / n, r = Math.sqrt(1 - y * y), t = k * 2.39996, d = new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r), l = y < -0.55 ? 0.016 : 0.052 + 0.022 * Math.sin(k * 12.9), p = [d.x * 0.084, 0.085 + d.y * 0.066, d.z * 0.084]; if (p[1] + d.y * l < 0.002) continue; g.boyau([p, [p[0] + d.x * l, p[1] + d.y * l, p[2] + d.z * l]], (q) => 0.0052 * (1 - q * 0.86), (q) => mel(0x6d3a9a, 0xe2b8f4, q * q), 1, 3, 5); }
  return g;
}
function concombre() {
  const g = new Geo(), A = 0xb8503e, B = 0xf0b48e, D = 0x7e2e2a, pts = [[-0.012, 0.05, 0.16], [0.018, 0.058, 0.07], [-0.014, 0.06, -0.03], [0.01, 0.05, -0.13], [0.018, 0.045, -0.17]], R = (t: number) => 0.054 * Math.min(1, Math.sqrt(t * 9 + 0.1), Math.sqrt((1 - t) * 8 + 0.02)) * (1 + 0.035 * Math.sin(t * 44));
  g.boyau(pts, R, (t, n, s) => mel(mel(A, D, lisse(0.12, 0.35, br(t * 9, n * 1.4, s * 1.4)) * 0.8), B, lisse(-0.25, -0.8, n)), 0.88, 60, 20);
  const crv = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(v[0], v[1], v[2]))); for (let k = 0; k < 44; k++) { const t = 0.09 + (k % 11) * 0.082, a = 0.35 + Math.floor(k / 11) * 0.8 + (k % 2) * 0.2, c = crv.getPointAt(t), r = R(t); const X = Math.cos(a), Yy = Math.sin(a) * 0.88; g.boyau([[c.x + X * r * 0.9, c.y + Yy * r * 0.9, c.z], [c.x + X * (r + 0.017), c.y + Yy * (r + 0.017), c.z + 0.003]], (q) => 0.0098 * (1 - q * 0.65) * Math.min(1, Math.sqrt((1 - q) * 6)), (q) => mel(A, 0xffd9a0, q), 1, 5, 8); }
  for (let k = 0; k < 10; k++) { const a = k * 0.6283, c = Math.cos(a), s = Math.sin(a); g.boyau([[-0.012 + c * 0.012, 0.05 + s * 0.012, 0.155], [-0.012 + c * 0.028, 0.052 + s * 0.026, 0.178], [-0.012 + c * 0.042, 0.054 + s * 0.036, 0.182]], (t) => 0.0055 * (1 - t * 0.4), (t) => mel(0xe88a5e, 0xfff0c8, t), 1, 8, 6); g.boule(-0.012 + c * 0.043, 0.054 + s * 0.037, 0.182, 0.0078, 0.0078, 0.0065, 0xfff0c8, 7); }
  return g;
}
function etoile() {
  const g = new Geo(), A = 0xf4793e, B = 0xffc48a, D = 0xd24f22, bord = (t: number) => { const c = Math.abs(((t / 6.2832 * 5) % 1) - 0.5) * 2; return 0.054 + 0.106 * c ** 2.1; };
  for (const d of [1, -1]) g.grille(100, 14, (a, b) => { const t = a * 6.2832, R = bord(t), r = Math.sin(b * 1.5708) * R, c = Math.abs(((a * 5) % 1) - 0.5) * 2; return [Math.sin(t) * r * d, 0.012 + d * 0.011 + (d > 0 ? Math.max(0, Math.cos(b * 1.5708)) ** 0.7 * 0.03 * (1 - 0.1 * c) + 0.011 * c ** 6 * (1 - b ** 8) * lisse(0, 0.3, b) : 0) - (d > 0 ? 0.011 * b ** 6 : -0.011 * b ** 6), Math.cos(t) * r]; }, () => [0.02, 0.02], (a, b) => d < 0 ? col(0xffe0bc) : mel(A, D, b ** 4 * 0.8));
  for (let k = 0; k < 5; k++) { const a = k * 1.25664, c = Math.sin(a), s = Math.cos(a); for (let i = 0; i < 8; i++) { const r = 0.012 + i * 0.0178, y = 0.0535 - i * 0.0026 - (i > 5 ? (i - 5) * 0.004 : 0); g.boule(c * r, y, s * r, 0.0056 - i * 0.0003, 0.005, 0.0056 - i * 0.0003, B, 8); if (i > 0 && i < 6) for (const e of [-1, 1]) { const w = 0.021 - i * 0.0022; g.boule(c * r + s * w * e, y - 0.008, s * r - c * w * e, 0.0036, 0.0034, 0.0036, B, 6); } } }
  return g;
}
/** coquille Saint-Jacques fermée ou ouverte sur sa nacre */
function jacques(c: number, cc: number, perle = false) {
  const g = new Geo(), valve = (d: 1 | -1, ouv: number) => { const m = M4().makeRotationX(-ouv); m.setPosition(0, 0.03, -0.075); g.place(m, () => { for (const f of [1, 0]) g.grille(72, 16, (a, b) => { const t = (f ? a - 0.5 : 0.5 - a) * 2.5 * d, cote = Math.cos(a * Math.PI * 24), R = 0.17 * (1 - 0.06 * Math.abs(t)) * (1 + 0.02 * cote * b), r = b * R, e = Math.sin(Math.min(1, b * 1.02) * Math.PI) ** 0.8; return [Math.sin(t) * r, d * ((f ? 0.036 : 0.03) * e + 0.0042 * cote * b * f), Math.cos(t) * r]; }, () => [0.02, 0.02], (a, b) => f ? mel(mel(c, cc, lisse(-0.2, 0.9, Math.cos(a * Math.PI * 24))), c, lisse(0.5, 1, Math.sin(b * 22)) * 0.5) : mel(0xfff6f0, perle ? 0xc9d6f4 : 0xffdccc, lisse(0.3, 1, b)));
    g.boyau([[-0.056, d * 0.002, 0.004], [0, d * 0.007, -0.004], [0.056, d * 0.002, 0.004]], (t) => 0.0185 * Math.min(1, Math.sqrt(t * 12 + 0.1), Math.sqrt((1 - t) * 12 + 0.1)), () => c, 0.4, 12, 9); }); };
  valve(-1, 0); valve(1, perle ? 1.0 : 0.26);
  if (perle) { g.masse(0, 0.024, 0.02, 0.07, 0.014, 0.058, () => 0xf4c6c0, (v) => { const t = Math.atan2(v.x, v.z); const k = 1 + 0.08 * Math.cos(t * 9) * (1 - Math.abs(v.y)); v.x *= k; v.z *= k; }, 40); g.boule(0.006, 0.055, 0.03, 0.03, 0.03, 0.03, 0xfdf6fb, 20); g.boule(-0.004, 0.068, 0.049, 0.0075, 0.0085, 0.005, 0xffffff, 8); }
  else { for (let k = 0; k < 13; k++) { const t = (k / 12 - 0.5) * 2.1; g.oeil(Math.sin(t) * 0.158, 0.04, -0.075 + Math.cos(t) * 0.158, 0.0042, 0x3f86c8); } g.masse(0, 0.036, 0.0, 0.12, 0.007, 0.07, () => 0xf2a08a, undefined, 24); }
  return g;
}
function globe() {
  const g = new Geo(), A = 0xf0c64a, B = 0xfffaea, D = 0x9a6a30;
  g.masse(0, 0.13, 0, 0.118, 0.112, 0.128, (v) => mel(mel(A, D, lisse(0.2, 0.36, br(v.x * 2.3, v.y * 2, v.z * 2.3)) * lisse(-0.1, 0.25, v.y)), B, lisse(0.02, -0.35, v.y)), (v) => { if (v.z > 0.75) v.z += (v.z - 0.75) * 0.25; if (v.z < -0.7) v.z += (v.z + 0.7) * 0.8; }, 44);
  const n = 150; for (let k = 0; k < n; k++) { const y = 1 - 2 * (k + 0.5) / n, r = Math.sqrt(1 - y * y), t = k * 2.39996, d = [Math.cos(t) * r, y, Math.sin(t) * r]; if (d[2] > 0.72 || d[2] < -0.86 || (Math.abs(d[0]) > 0.4 && d[2] > 0.3 && y > 0 && y < 0.65)) continue; const p = [d[0] * 0.116, 0.13 + d[1] * 0.11, d[2] * 0.126]; g.boyau([p, [p[0] + d[0] * 0.026, p[1] + d[1] * 0.026, p[2] + d[2] * 0.024 - 0.006]], (q) => 0.0062 * (1 - q * 0.9), (q) => mel(y > 0 ? 0xd9a840 : 0xf6ead0, 0xffffff, q), 1, 3, 6); }
  for (const s of [-1, 1]) { g.boule(s * 0.081, 0.168, 0.074, 0.026, 0.029, 0.029, 0xfffdf4, 16); g.boule(s * 0.092, 0.168, 0.085, 0.0185, 0.0205, 0.0205, 0x14101a, 14); g.boule(s * 0.104, 0.177, 0.099, 0.0055, 0.0065, 0.0055, 0xffffff, 8); g.voile((q) => [s * 0.112, 0.128 - q * 0.03, 0.02], (q) => [s * 0.162, 0.148 - q * 0.075, -0.016 - 0.02 * Math.sin(q * 3)], 6, 0xf6d46a, 0xfff0b8, 0.07); }
  g.boyau([[-0.02, 0.118, 0.13], [0, 0.128, 0.142], [0.02, 0.118, 0.13], [0, 0.108, 0.137], [-0.02, 0.118, 0.13]], () => 0.0058, () => 0xe89a72, 1, 24, 8); g.boule(0, 0.118, 0.1355, 0.013, 0.007, 0.004, 0xffffff, 8);
  g.voile((q) => [0, 0.117 + q * 0.028, -0.134], (q) => [0, 0.085 + q * 0.092, -0.205 - 0.012 * Math.sin(q * 3.1)], 8, 0xf6d46a, 0xfff0b8, 0.06); g.voile((q) => [0, 0.21 - q * 0.022, -0.07 - q * 0.028], (q) => [0, 0.255 - q * 0.03, -0.1 - q * 0.04], 5, 0xf6d46a, 0xfff0b8, 0.06); g.voile((q) => [0, 0.05 + q * 0.022, -0.072 - q * 0.028], (q) => [0, 0.012 + q * 0.03, -0.1 - q * 0.04], 5, 0xf6d46a, 0xfff0b8, 0.06);
  return g;
}
function axolotl() {
  const g = new Geo(), A = 0xffb4ca, B = 0xfff0f3, D = 0xe8508a;
  g.boyau([[0, 0.052, 0.1], [0, 0.05, 0.03], [0, 0.047, -0.05], [0.012, 0.045, -0.12], [0.034, 0.046, -0.19], [0.03, 0.05, -0.25]], (t) => (0.037 - 0.004 * Math.cos(t * 9)) * (1 - lisse(0.4, 1, t) * 0.86) * Math.min(1, Math.sqrt(t * 12 + 0.2)), (t, n) => mel(A, B, lisse(0.1, -0.7, n)), 0.95, 44, 16);
  g.voile((s) => [0.0 + 0.03 * lisse(0.4, 0.9, s), 0.074 - s * 0.022, -0.03 - s * 0.215], (s) => [0.034 * lisse(0.3, 0.9, s), 0.08 + 0.034 * Math.sin(s * 2.7), -0.04 - s * 0.235], 12, 0xffc6d6, 0xffe9ef, 0.03); g.voile((s) => [0.012 + 0.02 * s, 0.032 + s * 0.016, -0.12 - s * 0.125], (s) => [0.014 + 0.022 * s, 0.012 + s * 0.028, -0.13 - s * 0.14], 8, 0xffc6d6, 0xffe9ef, 0.03);
  g.masse(0, 0.062, 0.135, 0.066, 0.044, 0.056, (v) => mel(A, B, lisse(0, -0.8, v.y)), (v) => { v.x *= 1 - 0.14 * lisse(0.2, 1, v.z); }, 30);
  for (const s of [-1, 1]) { g.oeil(s * 0.047, 0.076, 0.167, 0.0085); g.boule(s * 0.047, 0.054, 0.168, 0.0105, 0.006, 0.007, 0xff8fb0, 8);
    for (let k = 0; k < 3; k++) { const P = [[s * 0.052, 0.082 - k * 0.013, 0.105 - k * 0.006], [s * 0.088, 0.112 - k * 0.026, 0.088 - k * 0.01], [s * (0.112 - k * 0.004), 0.142 - k * 0.042, 0.062 - k * 0.012]]; g.boyau(P, (t) => 0.0066 * (1 - t * 0.55), () => D, 1, 12, 8); const crv = new THREE.CatmullRomCurve3(P.map((v) => new THREE.Vector3(...(v as [number, number, number])))); for (let i = 0; i < 11; i++) for (const e of [-1, 1]) { const p = crv.getPointAt(0.2 + i * 0.079), l = 0.019 * Math.sin(0.7 + i * 0.2); g.boyau([[p.x, p.y, p.z], [p.x + s * 0.004, p.y + e * l * 0.8, p.z - l * 0.75]], (t) => 0.0034 * (1 - t * 0.5), (t) => mel(D, 0xff9cc0, t), 1, 4, 5); } }
    for (const z of [0.062, -0.05]) { g.boyau([[s * 0.026, 0.044, z], [s * 0.056, 0.032, z + 0.006], [s * 0.07, 0.009, z + 0.018]], (t) => 0.0125 - t * 0.0035, (t, n) => mel(A, B, n < 0 ? 0.5 : 0), 1, 10, 9); for (let d = -1; d <= 2; d++) g.boyau([[s * 0.068, 0.009, z + 0.016], [s * (0.084 - Math.abs(d - 0.5) * 0.003), 0.005, z + 0.022 + d * 0.0085]], (t) => 0.0045 * (1 - t * 0.35), () => A, 1, 4, 6); } }
  g.boyau([[-0.036, 0.057, 0.176], [-0.018, 0.048, 0.188], [0, 0.0465, 0.1915], [0.018, 0.048, 0.188], [0.036, 0.057, 0.176]], () => 0.0021, () => 0xb8456a, 1, 18, 5);
  return g;
}
function anguille() {
  const g = new Geo(), A = 0x45553a, B = 0xf0e2a6, pts: number[][] = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push([Math.sin(t * 7.4) * 0.058 * Math.min(1, t * 2.4), 0.036, 0.3 - t * 0.6]); }
  g.boyau(pts, (t) => 0.031 * Math.min(1, Math.sqrt(t * 13 + 0.12)) * (1 - 0.84 * t ** 2.6), (t, n) => mel(mel(A, 0x2e3a28, lisse(0.1, 0.4, br(t * 14, n, 1)) * 0.6), B, lisse(0, -0.45, n)), 0.95, 90, 14);
  const c = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...(v as [number, number, number])))), h = (t: number) => 0.029 * (1 - 0.84 * t ** 2.6);
  g.voile((s) => { const t = 0.3 + s * 0.7, p = c.getPointAt(t); return [p.x, p.y + h(t) * 0.85, p.z]; }, (s) => { const t = 0.3 + s * 0.7, p = c.getPointAt(t); return [p.x, p.y + h(t) + 0.021 * Math.sin(0.2 + s * 2.6) + 0.002, p.z - 0.012]; }, 26, 0x5d7048, 0x93a26a, 0.02); g.voile((s) => { const t = 0.44 + s * 0.56, p = c.getPointAt(t); return [p.x, p.y - h(t) * 0.85, p.z]; }, (s) => { const t = 0.44 + s * 0.56, p = c.getPointAt(t); return [p.x, p.y - h(t) - 0.016 * Math.sin(0.2 + s * 2.6) - 0.002, p.z - 0.012]; }, 22, 0xa8a068, 0xd8cc90, 0.02);
  for (const s of [-1, 1]) { g.oeil(s * 0.0195, 0.046, 0.274, 0.0078, 0xf2d070); g.voile((q) => [s * 0.028, 0.044 - q * 0.014, 0.19], (q) => [s * 0.052, 0.05 - q * 0.032, 0.158 - 0.01 * Math.sin(q * 3)], 5, 0x5d7048, 0x93a26a, 0.05); g.boyau([[0, 0.03, 0.3], [s * 0.013, 0.03, 0.289], [s * 0.0205, 0.031, 0.27]], () => 0.0014, () => 0x23281c, 1, 8, 4); }
  return g;
}
const F: Record<string, () => Geo> = {
  raie, hippocampe: () => hippocampe(), crevette, ecrevisse, poulpe, oursin, concombre, etoile, globe, axolotl, anguille, saint_jacques: () => jacques(0xe8785a, 0xffd8bc), nacre: () => jacques(0x8f86a6, 0xd9d2ea, true),
  crabe: () => crabe({ c: 0x6f9a48, ventre: 0xe6e0a8, tache: 0x3f6330, pince: 0x86ae58, bout: 0xe8e4b8 }), crabe_rouge: () => crabe({ c: 0xe2482f, ventre: 0xffdcc0, tache: 0xa82a20, pince: 0xf05c3c, bout: 0xfff0dc, dents: 3 }),
  crabe_violon: () => crabe({ c: 0x3f92d4, ventre: 0xe8f0f4, tache: 0x1f4f94, pince: 0xffc22e, bout: 0xfff2c0, large: 0.062, dents: 1, tige: 0.04, geante: true }), tourteau: () => crabe({ c: 0xc46a3c, ventre: 0xf8e2c0, tache: 0x9a4a28, pince: 0xcf7644, bout: 0x241a1c, large: 0.092, ourlet: true, tige: 0.012 }),
  ermite: () => ermite(0xe8633e, 0xfff0dc), ermite_rose: () => ermite(0xf28a9a, 0xfff4f4),
};
const faits = new Map<string, THREE.BufferGeometry>(); let mat: THREE.Material | null = null;
/** la bête marine, ou null si elle n'est pas dans la table */
export function marinMesh(id: string): THREE.Group | null {
  if (!F[id]) return null; let geo = faits.get(id); if (!geo) faits.set(id, (geo = F[id]().fini()));
  mat ??= grain(new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }), 1);
  const o = new THREE.Mesh(geo, mat), g = new THREE.Group(); o.castShadow = true; g.add(o); return g;
}
