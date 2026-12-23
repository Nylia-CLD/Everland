// Grands éléments des îles de voyage (23/12) : chaque île a ses repères bien à elle. Tous sont solides (on les contourne) ; posés sur y = 0, avant vers +z.
import * as THREE from 'three';
import { Geo } from './poissons3d';
import { M, bakeStatic, rbox } from './props';
import { natureBush } from './nature';
import { VITRE } from './deco';

const mel = (a: number | THREE.Color, b: number | THREE.Color, t: number) => new THREE.Color(a as any).lerp(new THREE.Color(b as any), Math.max(0, Math.min(1, t)));
const lisse = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const bruit = (x: number, y: number, z: number) => (Math.sin(x * 2.1 + y * 1.3) * Math.sin(y * 2.7 + z * 1.9) + Math.sin(z * 2.3 + x * 1.7 + 1) * 0.6 + Math.sin(x * 5.3 + z * 4.1) * Math.sin(y * 4.7 + 2) * 0.5) / 2.1;
const alea = (n: number) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const MATS = new Map<string, THREE.MeshStandardMaterial>();
const mat = (cle: string, o: any = {}) => { let m = MATS.get(cle); if (!m) { m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8, ...o }); MATS.set(cle, m); } return m; };
const GEOS = new Map<string, THREE.BufferGeometry>();
/** pièce modelée une seule fois, partagée par toutes ses copies */
function piece(cle: string, m: THREE.Material, f: (g: Geo) => void) { let q = GEOS.get(cle); if (!q) { const g = new Geo(); f(g); q = g.fini(); GEOS.set(cle, q); } const o = new THREE.Mesh(q, m); o.castShadow = o.receiveShadow = true; const G = new THREE.Group(); G.add(o); return G; }

const OS = 0xf3e8cd, OS2 = 0xcbb189, TERRE = 0x7d6448, TERRE2 = 0x5c4632;
/** grand squelette de dinosaure à moitié dégagé de la terre (6 m sur 3) */
export function squelette() {
  return piece('squelette', mat('os'), (g) => {
    const os = (t: number, n: number, s: number) => mel(OS, OS2, 0.3 * lisse(0.2, 1, Math.sin(t * 30 + s * 2)) + 0.45 * lisse(0.1, -1, n));
    g.masse(0, -0.05, 0, 2.95, 0.22, 1.35, (v) => mel(TERRE, TERRE2, 0.5 + 0.6 * bruit(v.x * 6, v.y, v.z * 4)), (v) => { const a = Math.atan2(v.z, v.x), c = 1 + 0.06 * Math.sin(a * 5) + 0.04 * Math.sin(a * 11 + 1); v.x *= c; v.z *= c; v.y *= 1 + 0.25 * bruit(v.x * 5, 0, v.z * 4); }, 44);
    const dos = [[-2.75, 0.12, 0.42], [-2.1, 0.3, 0.3], [-1.35, 0.72, 0.1], [-0.55, 1.06, 0], [0.35, 1.18, 0], [1.05, 1.1, 0], [1.6, 1.2, -0.04], [2.0, 1.32, -0.06]], c = new THREE.CatmullRomCurve3(dos.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    g.boyau(dos, (t) => 0.035 + 0.05 * Math.sin(Math.PI * Math.min(1, t * 1.05)), os, 1, 60, 8);
    for (let k = 0; k < 30; k++) { const t = 0.03 + k * 0.032, q = c.getPointAt(t), w = 0.05 + 0.075 * Math.sin(Math.PI * Math.min(1, t * 1.02)); g.masse(q.x, q.y, q.z, 0.042, w, w * 1.1, (v) => os(k, v.y, 0), undefined, 10); g.boyau([[q.x, q.y + w * 0.6, q.z], [q.x - 0.05, q.y + w * 1.9 + 0.04, q.z]], (a) => 0.026 * (1 - a * 0.6), os, 1, 3, 6); }
    for (let k = 0; k < 8; k++) { const t = 0.46 + k * 0.047, q = c.getPointAt(t), r = 0.62 * Math.sin(Math.PI * (0.24 + k * 0.075)) + 0.08; for (const s of [-1, 1]) { const casse = s > 0 && k === 5 ? 0.55 : 1; const P = [[q.x, q.y, q.z], [q.x + 0.05, q.y - 0.02, s * r * 0.62], [q.x + 0.09, q.y - 0.36, s * r * 1.04], [q.x + 0.12, 0.36, s * r * 0.94], [q.x + 0.12, 0.08, s * r * 0.62]]; g.boyau(casse < 1 ? P.slice(0, 3) : P, (a) => 0.042 * (1 - a * 0.45), os, 1, 18, 8); } }
    // bassin, pattes arrière pliées, petits bras
    for (const s of [-1, 1]) { g.masse(-0.62, 0.92, s * 0.14, 0.3, 0.2, 0.05, (v) => os(v.x, v.y, 1), (v) => { v.y *= 0.75 + 0.35 * v.x * v.x; }, 16);
      const os2 = (P: number[][], r: number) => { g.boyau(P, (a) => r * (0.75 + 0.75 * Math.abs(a - 0.5) ** 1.6 * 2.6), os, 1, 14, 9); }; os2([[-0.6, 0.84, s * 0.2], [-0.35, 0.56, s * 0.62], [-0.18, 0.44, s * 0.8]], 0.06); os2([[-0.18, 0.44, s * 0.8], [-0.62, 0.2, s * 0.9], [-0.92, 0.12, s * 0.94]], 0.05); for (let q = -1; q <= 1; q++) g.boyau([[-0.92, 0.12, s * 0.94], [-0.72, 0.12, s * (0.98 + q * 0.09)], [-0.54, 0.08, s * (1.0 + q * 0.16)]], (a) => 0.034 * (1 - a * 0.75), os, 1, 6, 6);
      os2([[1.2, 0.72, s * 0.36], [1.4, 0.42, s * 0.5]], 0.034); os2([[1.4, 0.42, s * 0.5], [1.62, 0.3, s * 0.42]], 0.026); }
    // crâne : museau, orbites, mâchoire entrouverte, dents
    const m = new THREE.Matrix4().makeRotationZ(-0.18); m.setPosition(2.32, 1.34, -0.06); g.place(m, () => {
      g.masse(0.02, 0.02, 0, 0.42, 0.21, 0.2, (v) => { const x = v.x + 0.18, y = v.y - 0.25; return (x * x / 0.05 + y * y / 0.13 < 1 && Math.abs(v.z) > 0.35) || ((v.x - 0.42) ** 2 / 0.02 + (v.y - 0.12) ** 2 / 0.05 < 1 && Math.abs(v.z) > 0.3) ? new THREE.Color(0x4f3c2a) : os(v.x, v.y, v.z); }, (v) => { v.z *= 1 - 0.42 * lisse(-0.2, 1, v.x); v.y *= 1 - 0.28 * lisse(0, 1, v.x); if (v.y < -0.35) v.y = -0.35; }, 40);
      g.boyau([[-0.28, -0.14, 0], [0.05, -0.23, 0], [0.38, -0.2, 0]], (a) => 0.12 - 0.055 * a, os, 0.45, 14, 12);
      for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const x = -0.02 + k * 0.05, z = s * (0.155 - k * 0.0085); g.boyau([[x, -0.05, z], [x + 0.012, -0.13, z]], (a) => 0.017 * (1 - a * 0.95), () => 0xfffaf0, 1, 3, 6); if (k < 6) g.boyau([[x + 0.02, -0.19, z * 0.8], [x + 0.03, -0.125, z * 0.82]], (a) => 0.014 * (1 - a * 0.95), () => 0xfffaf0, 1, 3, 6); } });
    for (let k = 0; k < 14; k++) { const a = alea(k) * 6.28, r = 0.85 + alea(k + 40) * 0.2, h = 0.05 + alea(k + 9) * 0.07; g.masse(Math.cos(a) * 2.7 * r, 0.05, Math.sin(a) * 1.25 * r, h * 1.4, h, h, (v) => mel(0x9c8a72, 0x6f5f4c, 0.5 - v.y * 0.5), undefined, 8); }
  });
}

const CHAPEAUX: [number, number, number][] = [[0xd8433a, 0xa82a2c, 0xfff4e2], [0xb9783f, 0x86502a, 0xe9cfa4], [0x5a7fd0, 0x3a4fa0, 0xc8f2ff]];
/** groupe de champignons plus hauts que le personnage : un grand, un moyen, un petit */
export function champignons(n: number) {
  const v0 = Math.abs(n) % 3, [c1, c2, pt] = CHAPEAUX[v0];
  return piece('champi' + v0, mat('champi', { roughness: 0.62 }), (g) => {
    const un = (x: number, z: number, h: number, R: number, inc: number, s: number) => {
      const X = x + inc * h * 0.35, Y = h, pied = [[x, -0.05, z], [x + inc * h * 0.05, h * 0.4, z], [X, Y, z]];
      g.boyau(pied, (t) => R * (0.36 - 0.17 * lisse(0, 0.45, t) + 0.05 * lisse(0.7, 1, t)), (t, n2, q) => mel(mel(0xf6ead0, 0xd9c19a, 0.5 + 0.5 * Math.sin(Math.atan2(n2, q) * 9 + t * 3)), 0xa88a62, 0.55 * lisse(0.22, 0, t)), 1, 18, 20, new THREE.Vector3(0, 0, 1));
      g.masse(X - inc * h * 0.03, h * 0.7, z, R * 0.27, R * 0.13, R * 0.27, (v) => mel(0xfff0d2, 0xf0d8a8, lisse(0.2, -0.9, v.y)), (v) => { const r = Math.hypot(v.x, v.z); v.y = v.y * 0.35 - 0.9 * r * r + 0.06 * r * Math.sin(Math.atan2(v.z, v.x) * 7); }, 28);   // collerette
      // dessous à lamelles, puis chapeau bombé à bord roulé
      g.masse(X, Y + R * 0.02, z, R * 0.95, R * 0.1, R * 0.95, (v) => { const r = Math.hypot(v.x, v.z); return mel(mel(0xf3dfba, 0xc79f6d, 0.5 + 0.5 * Math.sin(Math.atan2(v.z, v.x) * 36)), 0x8e6a48, 0.5 * lisse(0.5, 0.1, r)); }, (v) => { if (v.y > 0) v.y = 0; }, 72);
      const ps: number[][] = []; for (let k = 0; k < 13; k++) { const a = k * 2.399 + s, e = 0.18 + 0.78 * Math.sqrt((k + 0.4) / 13); ps.push([Math.sin(a) * Math.sin(e * 1.4), Math.cos(e * 1.4), Math.cos(a) * Math.sin(e * 1.4), 0.10 + 0.07 * alea(k + s)]); }
      g.masse(X, Y - R * 0.03, z, R, R * 0.66, R, (v) => mel(mel(c1, c2, 0.75 * lisse(0.45, 0, v.y) + 0.18 * bruit(v.x * 3, v.y * 3 + s, v.z * 3)), 0xffffff, 0.12 * lisse(0.6, 1, v.y)), (v) => { if (v.y < 0) { v.y *= 0.12; v.x *= 1 - 0.05 * Math.min(1, -v.y * 8); } const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z); v.y += 0.04 * r * r * Math.sin(a * 3 + s); }, 48);
      for (const [px, py, pz, r] of ps) g.masse(X + px * R * 0.99, Y - R * 0.03 + py * R * 0.655, z + pz * R * 0.99, r * R, r * R, r * R, (v) => mel(pt, 0xcfae84, v0 === 1 ? 0.3 : 0.15 * lisse(0.2, -0.6, v.y)), (v) => { const k = v.x * px + v.y * py + v.z * pz; v.x -= px * k * 0.72; v.y -= py * k * 0.72; v.z -= pz * k * 0.72; }, 12); };
    un(0, 0, 1.75, 0.92, 0.1, 1); un(0.72, 0.42, 0.95, 0.5, 0.28, 4); un(-0.6, 0.5, 0.55, 0.34, -0.3, 7);
  });
}

/** gerbe de cristaux de glace : prismes à six pans, pointe taillée, givre au pied */
export function cristaux(n: number) {
  const G = new THREE.Group(), L: [number, number, number, number, number, number][] = [[0, 0, 0.3, 1.9, 0.04, -0.06], [0.42, 0.12, 0.22, 1.25, 0.1, -0.42], [-0.4, 0.16, 0.24, 1.4, 0.12, 0.36], [0.1, 0.46, 0.17, 0.85, 0.5, -0.1], [-0.18, -0.4, 0.2, 1.1, -0.4, 0.14], [0.62, -0.25, 0.13, 0.7, -0.2, -0.7], [-0.66, -0.12, 0.13, 0.62, -0.1, 0.75]];
  const m = mat('glace', { roughness: 0.16, metalness: 0.05, flatShading: true, emissive: 0x3f9fd0, emissiveIntensity: 0.22 });
  L.forEach(([x, z, r, h0, rx, rz], k) => { const h = h0 * (0.85 + 0.3 * alea(n * 7 + k)), H = [0, h * 0.78, h], R = [r * 0.82, r, 0.001], p: number[] = [], c: number[] = [];
    const pt = (l: number, a: number) => [Math.cos(a) * R[l], H[l], Math.sin(a) * R[l]];
    for (let q = 0; q < 6; q++) { const a = q * Math.PI / 3 + k, b = a + Math.PI / 3, clair = 0.35 + 0.5 * alea(k * 6 + q); for (let l = 0; l < 2; l++) { const Q = [pt(l, a), pt(l + 1, a), pt(l + 1, b), pt(l, a), pt(l + 1, b), pt(l, b)]; for (const v of Q) { p.push(...v); const t = v[1] / h, col = mel(mel(0x4fb4e0, 0xbdeaff, clair), 0xf4fdff, 0.75 * lisse(0.72, 1, t) + 0.4 * lisse(0.22, 0, t)); c.push(col.r, col.g, col.b); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.position.set(x, -0.08, z); o.rotation.set(rx, 0, rz); G.add(o); });
  G.add(piece('givre', mat('neige', { roughness: 0.9 }), (g) => { for (let k = 0; k < 9; k++) { const a = k * 0.7, r = 0.3 + 0.35 * alea(k); g.masse(Math.cos(a) * r, 0, Math.sin(a) * r, 0.26 + 0.1 * alea(k + 5), 0.12 + 0.08 * alea(k + 2), 0.26, (v) => mel(0xffffff, 0xc4dcf0, lisse(0.5, -0.2, v.y)), undefined, 12); } }));
  return bakeStatic(G) as THREE.Group;
}

/** igloo en blocs de neige, tunnel d'entrée vers +z (3 cases sur 4) */
export function igloo() {
  const bloc = (a: number, h: number, nb: number) => { const l = h * 6, r = Math.floor(l), f = l - r, u = a / 6.2832 * nb + (r % 2) * 0.5, fu = u - Math.floor(u), j = Math.max(lisse(0.12, 0.02, Math.min(f, 1 - f)), lisse(0.07, 0.015, Math.min(fu, 1 - fu))); return mel(mel(0xffffff, 0xdcebf8, alea(Math.floor(u) * 3 + r * 17)), 0x8fb4d6, j * 0.8); };
  return piece('igloo', mat('neige', { roughness: 0.9 }), (g) => {
    g.masse(0, 0, -0.25, 1.4, 1.42, 1.4, (v) => bloc(Math.atan2(v.z, v.x) + 3.15, Math.asin(Math.max(0, Math.min(1, v.y))) / 1.571, v.y > 0.8 ? 7 : 14), (v) => { if (v.y < -0.05) v.y = -0.05; }, 96);
    // tunnel : voûte épaisse, fond sombre
    const arc = (r: number, z0: number, z1: number, q: (a: number, t: number) => THREE.Color) => g.grille(10, 40, (t, b) => { const a = b * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r * 1.12, z0 + (z1 - z0) * t]; }, () => [0.02, 0.02], q);
    arc(0.66, 0.7, 1.6, (b, t) => bloc(t * 3.14, b * 0.5, 14)); arc(0.47, 0.7, 1.6, (b) => mel(0x3d5f86, 0xa9cbe6, b));
    g.grille(1, 40, (t, b) => { const a = b * Math.PI, r = 0.47 + 0.19 * t; return [Math.cos(a) * r, Math.sin(a) * r * 1.12, 1.6]; }, () => [0.02, 0.02], () => new THREE.Color(0xf4faff));
    g.grille(1, 24, (t, b) => { const a = b * Math.PI, r = 0.47 * t; return [Math.cos(a) * r, Math.sin(a) * r * 1.12, 0.98]; }, () => [0.02, 0.02], () => new THREE.Color(0x2c4566));
    g.grille(1, 1, (t, b) => [(b - 0.5) * 0.94, 0.03, 0.9 + t * 0.7], () => [0.02, 0.02], (t) => mel(0x54789f, 0xd6e6f4, t));   // sol du tunnel, dans l'ombre
    for (let k = 0; k < 16; k++) { const a = k * 0.393 + 0.2; if (Math.sin(a) > 0.72) continue; g.masse(Math.cos(a) * 1.42, 0, -0.25 + Math.sin(a) * 1.42, 0.34, 0.12 + 0.08 * alea(k), 0.26, (v) => mel(0xffffff, 0xc4dcf0, lisse(0.5, -0.2, v.y)), undefined, 12); }
  });
}

/** vieille barque échouée, couchée dans le sable, une rame contre le bord (3 cases sur 2) */
export function barque() {
  const G = piece('barque', mat('bois', { roughness: 0.85 }), (g) => {
    const L = 1.35, coque = (k: number, q: (a: number, b: number) => THREE.Color) => (a: number, b: number): [number, number, number] => { void q; const x = (a - 0.5) * 2, f = Math.pow(Math.max(0, 1 - Math.abs(x) ** 2.6), 0.6), w = 0.52 * f * k, an = (b - 0.5) * Math.PI, haut = 0.46 + 0.16 * x * x; return [x * L * (0.94 + 0.06 * k), haut - Math.cos(an) * (haut - (k < 1 ? 0.06 : 0)) * (0.35 + 0.65 * Math.max(f, 0.2)), Math.sin(an) * w]; };
    const bordage = (a: number, b: number) => { const l = Math.abs(b - 0.5) * 12, f = l - Math.floor(l), bande = Math.floor(l) >= 5; return mel(mel(bande ? 0x3f93b8 : 0xb98956, bande ? 0x2c6f92 : 0x94683d, alea(Math.floor(l) * 5 + Math.floor(a * 4 + Math.floor(l) * 0.4))), 0x4f3822, 0.7 * lisse(0.14, 0.03, f) + 0.25 * lisse(0.4, 1, bruit(a * 14, b * 9, 1))); };
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.34, 0, 0.05)); m.setPosition(0, -0.05, 0); g.place(m, () => {
      g.grille(36, 48, coque(1, bordage), () => [0.02, 0.02], bordage); g.grille(36, 48, coque(0.9, bordage), () => [0.02, 0.02], (a, b) => mel(bordage(a, b * 0.7 + 0.15), 0x6b4a2c, 0.45));
      for (const s of [-1, 1]) { const P: number[][] = []; for (let k = 0; k <= 12; k++) { const x = (k / 12 - 0.5) * 1.98, f = Math.pow(Math.max(0, 1 - Math.abs(x) ** 2.6), 0.6); P.push([x * L, 0.47 + 0.16 * x * x, s * 0.5 * f]); } g.boyau(P, () => 0.035, (t, n) => mel(0xf2e6cc, 0xb89c74, lisse(0.3, -0.8, n)), 1, 30, 8); }
      for (const x of [-0.5, 0.35]) g.masse(x, 0.36, 0, 0.13, 0.028, 0.45, (v) => mel(0xc89a64, 0x8c6238, 0.4 + 0.4 * Math.sin(v.x * 12)), (v) => { v.x = Math.sign(v.x) * Math.min(1, Math.abs(v.x) * 1.5); v.y = Math.sign(v.y) * Math.min(1, Math.abs(v.y) * 2); }, 16); });
    g.boyau([[-0.95, 0.06, 0.85], [0.1, 0.34, 0.6], [0.8, 0.52, 0.42]], () => 0.028, () => 0xc89a64, 1, 10, 8); g.masse(-1.1, 0.04, 0.89, 0.27, 0.022, 0.1, (v) => mel(0x3f93b8, 0xf2e6cc, lisse(-0.5, -0.6, v.x)), undefined, 16);
    for (let k = 0; k < 12; k++) { const a = alea(k + 3) * 6.28, s = 0.16 + 0.16 * alea(k); g.masse(Math.cos(a) * 1.15, -0.03, Math.sin(a) * 0.46, s * 1.6, 0.09, s, () => 0xf0d492, undefined, 10); }
  });
  return G;
}

/** lanterne de pierre moussue : socle, fût, chambre à feu éclairée, toit à six pans */
export function lanterne() {
  const G = piece('lanterne', mat('pierre', { roughness: 0.95, flatShading: true }), (g) => {
    const tour6 = (P: [number, number][], n = 6) => g.grille(P.length - 1, n, (a, b) => { const [r, y] = P[Math.round(a * (P.length - 1))], t = b * Math.PI * 2; return [Math.sin(t) * r, y, Math.cos(t) * r]; }, () => [0.02, 0.02], (a, b) => { const [, y] = P[Math.round(a * (P.length - 1))]; return mel(mel(0xa9aba2, 0x868a84, alea(Math.round(b * n) * 3 + Math.round(a * 20))), 0x6f9448, (y > 1.2 ? 0.55 : y < 0.25 ? 0.5 : 0.08) * lisse(0.25, 0.8, alea(Math.round(b * n) + Math.round(y * 30)))); });
    tour6([[0, 0.22], [0.26, 0.2], [0.4, 0.12], [0.42, -0.05]].reverse() as any); tour6([[0.16, 0.18], [0.13, 0.3], [0.125, 0.68], [0.17, 0.78]], 12); tour6([[0.17, 0.76], [0.31, 0.84], [0.33, 0.92], [0.2, 0.93]]);
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.boyau([[Math.sin(a) * 0.215, 0.92, Math.cos(a) * 0.215], [Math.sin(a) * 0.215, 1.2, Math.cos(a) * 0.215]], () => 0.036, () => 0x9b9e96, 1, 2, 5); }
    tour6([[0.2, 1.19], [0.46, 1.17], [0.48, 1.23], [0.27, 1.36], [0.09, 1.45], [0.05, 1.47]]); g.masse(0, 1.53, 0, 0.075, 0.09, 0.075, () => 0x9b9e96, undefined, 10);
  });
  const f = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.27, 6), VITRE); f.position.y = 1.06; f.rotation.y = 0; G.add(f); return G;
}

/** fleur à cinq pétales tournée vers `d`, cœur bombé (et long pistil pour l'hibiscus) */
function corolle(g: Geo, x: number, y: number, z: number, d: THREE.Vector3, r: number, c: number, c2: number, hib: boolean, tour = 0) {
  const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); m.setPosition(x, y, z);
  g.place(m, () => { for (let k = 0; k < 5; k++) { const a = tour + k * 1.2566; g.grille(4, 4, (s, w) => { const l = s * r, la = (w - 0.5) * r * 0.95 * Math.sin(Math.PI * Math.min(1, 0.16 + s * 0.76)), h = r * (0.10 + 0.34 * s - 0.22 * s * s) + 0.10 * r * Math.abs(w - 0.5); return [Math.cos(a) * l - Math.sin(a) * la, h, Math.sin(a) * l + Math.cos(a) * la]; }, () => [0.02, 0.02], (s) => mel(c2, c, lisse(0.05, 0.42, s))); }
    if (hib) g.boyau([[0, 0.05 * r, 0], [0.12 * r, 0.8 * r, 0]], () => r * 0.05, (t) => t > 0.55 ? 0xffd34a : 0xfff0c0, 1, 4, 5); else g.boule(0, r * 0.14, 0, r * 0.2, r * 0.14, r * 0.2, 0xffd34a, 7); });
}
/** buisson couvert de grandes fleurs (hibiscus aux tropiques, roses et jaunes sur l'île aux fleurs) */
export function buissonFleuri(n: number, tropical: boolean) {
  const C = tropical ? [[0xf0384a, 0x8a1230], [0xff8a3c, 0xc8303a], [0xffd84a, 0xd8442a], [0xff7fb0, 0xb02050]] : [[0xff9ec4, 0xfff0c8], [0xffffff, 0xffe27a], [0xc79af0, 0xfff0c8], [0xffd860, 0xf09a30]], q = Math.abs(n) % 4, [c, c2] = C[q];
  const G = new THREE.Group(); G.add(natureBush(q, undefined, true, tropical ? 0x3f9a3c : 0x5aa844)); G.updateMatrixWorld(true);
  G.add(piece('fleurs' + q + tropical, mat('petale', { roughness: 0.7 }), (g) => {   // chaque fleur est posée sur le feuillage : on cherche la surface du buisson
    const b = new THREE.Box3().setFromObject(G), o = b.getCenter(new THREE.Vector3()), ray = new THREE.Raycaster(); o.y = b.min.y + (b.max.y - b.min.y) * 0.35;
    for (let k = 0; k < 17; k++) { const a = k * 2.399, h = 0.08 + 0.88 * alea(k + q * 20), r = Math.sqrt(1 - h * h), d = new THREE.Vector3(Math.cos(a) * r, h, Math.sin(a) * r); ray.set(o.clone().addScaledVector(d, 3), d.clone().negate()); const t = ray.intersectObject(G, true)[0]; if (!t) continue; const z = t.point.addScaledVector(d, -0.012); corolle(g, z.x, z.y, z.z, d.clone().add(new THREE.Vector3(0, 0.2, 0)), tropical ? 0.125 : 0.105, c, c2, tropical, k); } })); return bakeStatic(G) as THREE.Group;
}
/** plante à très grandes feuilles découpées, en rosette */
export function grandesFeuilles(n: number) {
  const q = Math.abs(n) % 2;
  return piece('feuilles' + q, mat('feuille', { roughness: 0.55 }), (g) => { for (let k = 0; k < 11; k++) { const a = k * 2.399 + q, dr = k / 11, L = 0.95 - 0.25 * dr, inc = 0.55 + 0.75 * dr, W = 0.27, ca = Math.cos(a), sa = Math.sin(a);
    g.boyau([[0, 0, 0], [ca * 0.12, 0.2 + 0.2 * dr, sa * 0.12], [ca * 0.25, 0.32 + 0.36 * dr, sa * 0.25]], () => 0.018, () => 0x6fae4a, 1, 6, 6);
    g.grille(22, 8, (s, w) => { const u = (w - 0.5) * 2, dec = 1 - (q ? 0.42 : 0.16) * Math.abs(u) ** 1.5 * (0.5 + 0.5 * Math.cos(s * 44)), l = W * Math.sin(Math.PI * Math.min(1, 0.1 + s * 0.9)) ** 0.7 * dec * u, r = 0.25 + s * L * (0.35 + 0.65 * Math.cos(s * 0.9)) , y = 0.32 + 0.36 * dr + L * (inc * s - 1.15 * s * s) * 0.62 + Math.abs(u) * 0.05; return [ca * r - sa * l, Math.max(0.03, y), sa * r + ca * l]; }, () => [0.02, 0.02],
      (s, w) => { const u = Math.abs(w - 0.5) * 2; return mel(mel(0x2f8f3c, 0x57b84a, 0.35 + 0.4 * s + 0.2 * Math.cos(s * 44)), 0xb4dc7a, 0.85 * lisse(0.16, 0.02, u)); }); }
    if (q) for (const [x, y, z] of [[0.05, 0.72, 0.05], [-0.1, 0.62, 0.02]]) g.masse(x, y, z, 0.05, 0.16, 0.05, (v) => mel(0xff6a3c, 0xffd04a, lisse(0, 1, v.y)), undefined, 12); });
}
/** arche fleurie : on passe dessous (3 cases, les montants seuls bloquent) */
export function arche() {
  const G = new THREE.Group(), bois = M(0xf6ecd8, 0.8); for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) { G.add(rbox(bois, s, 0, z, 0.09, 1.9, 0.09, 0.02)); } for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { G.add(rbox(bois, s, 0.3 + k * 0.36, 0, 0.05, 0.05, 0.4, 0.015)); }
  G.add(piece('arche', mat('petale', { roughness: 0.7 }), (g) => { for (const z of [-0.2, 0.2]) { const P: number[][] = []; for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10; P.push([Math.cos(a), 1.88 + Math.sin(a) * 0.72, z]); } g.boyau(P, () => 0.045, () => 0xf6ecd8, 1, 30, 8); }
    const cx: [number, number][] = []; for (let k = 0; k <= 34; k++) { const t = k / 34, l = t * 6; cx.push(l < 1.75 ? [-1, 0.15 + l] : l > 4.25 ? [1, 0.15 + (6 - l)] : [-Math.cos((l - 1.75) / 2.5 * Math.PI), 1.88 + Math.sin((l - 1.75) / 2.5 * Math.PI) * 0.72]); }
    // feuillage : un cœur sombre et des feuilles pointues qui retombent dans tous les sens
    for (const z of [-0.13, 0.13]) g.boyau(cx.map(([x, y]) => [x, y, z]), (t) => 0.13 + 0.03 * Math.sin(t * 60 + z * 20), () => 0x3f7f34, 1, 60, 9);
    cx.forEach(([x, y], k) => { for (let f = 0; f < 17; f++) { const n = k * 17 + f, th = alea(n) * 6.2832, d = new THREE.Vector3(Math.cos(th) * 0.8, (alea(n + 900) - 0.45) * 1.1, Math.sin(th)).normalize(), z = d.z * 0.2, L = 0.15 + 0.07 * alea(n + 300), cote = new THREE.Vector3(0, 1, 0).cross(d).normalize(), ton = alea(n + 77);
      g.grille(3, 2, (s, w) => { const l = Math.sin(Math.PI * (0.12 + 0.88 * s)) * 0.055 * (w - 0.5) * 2, r = 0.1 + s * L; return [x + d.x * r + cote.x * l, y + (alea(n + 5) - 0.5) * 0.12 + d.y * r - 0.09 * s * s + Math.abs(w - 0.5) * 0.02, z + d.z * r * 0.7 + cote.z * l]; }, () => [0.02, 0.02], (s, w) => mel(mel(0x4a9a38, 0x86c856, ton * 0.7 + 0.3 * s), 0xb8e088, w === 0.5 ? 0.35 : 0)); } });
    const C = [[0xff9ec4, 0xfff0c8], [0xffffff, 0xffe27a], [0xf0607a, 0xffd0a0], [0xffc2d8, 0xfff0c8]]; for (let k = 0; k < 74; k++) { const [x, y] = cx[Math.floor(alea(k + 2) * cx.length)], s = k % 2 ? 1 : -1, d = new THREE.Vector3((alea(k) - 0.5) * 1.4, (alea(k + 60) - 0.3) * 1.2, s); const [c, c2] = C[k % 4]; corolle(g, x + d.x * 0.17, y + d.y * 0.14, s * (0.33 + 0.06 * alea(k)), d, 0.085 + 0.04 * alea(k + 7), c, c2, false, k); } }));
  return bakeStatic(G) as THREE.Group;
}
