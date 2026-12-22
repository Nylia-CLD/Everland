// Clôtures, tentes, tabourets, ponts décoratifs et loisirs (22/12). Même principe que jardin3d.ts : id → modèle.
import * as THREE from 'three';
import { M, box, cyl, rbox } from './props';
import { lanterne, rondin } from './camping3d';
import { E, V, anneau, decoupe, dessin, fini, jit, planche, plaque, pose, tige, tour } from './jardin3d';

/** les clôtures vont pile d'un bord de case à l'autre : les poteaux voisins se confondent et la ligne est continue */
const bord = (g: THREE.Group) => { fini(g); g.userData.bord = true; return g; };

// ---------- clôtures ----------
const poteau = (g: THREE.Group, x: number, h: number, r: number, c = 0x8d5c38) => { g.add(cyl(M(c, 0.85), x, 0, 0, r, h, r * 0.92, 14), cyl(M(0xe0b27c, 0.85), x, h, 0, r * 0.92, 0.014, r * 0.8, 14)); };
function clotureRustique() {
  const g = new THREE.Group(), a = M(0xa87349, 0.85), b = M(0x9a673f, 0.85); for (const s of [-0.5, 0.5]) poteau(g, s, 0.74, 0.062);
  g.add(rondin(a, V(-0.5, 0.57, 0), V(0.5, 0.57, 0), 0.036, null), rondin(b, V(-0.5, 0.29, 0), V(0.5, 0.29, 0), 0.036, null), rondin(a, V(-0.47, 0.27, 0.035), V(0.47, 0.6, 0.035), 0.026, null));
  for (const s of [-1, 1]) for (const y of [0.57, 0.29]) g.add(E(M(0x4b423c, 0.5), s * 0.5, y, 0.062, 0.013)); return bord(g);
}
function cloturePiquets() {
  const g = new THREE.Group(), b = M(0xfaf4e6, 0.75), o = M(0xe9dfca, 0.8);
  for (const y of [0.2, 0.47]) g.add(box(o, 0, y, -0.026, 1, 0.055, 0.03));
  for (let k = 0; k < 6; k++) { const s = new THREE.Shape(), w = 0.055, h = 0.63 + 0.05 * Math.sin((k + 0.5) / 6 * Math.PI); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.quadraticCurveTo(w, h + 0.05, 0, h + 0.1); s.quadraticCurveTo(-w, h + 0.05, -w, h); s.closePath(); g.add(pose(decoupe(b, s, 0.02, 0.006), -0.5 + (k + 0.5) / 6, 0, -0.008)); for (const y of [0.225, 0.495]) g.add(E(M(0xb9ae98, 0.6), -0.5 + (k + 0.5) / 6, y, 0.02, 0.009, 0.009, 0.005)); }
  return bord(g);
}
function clotureRondins() {
  const g = new THREE.Group(), t = [0x9a673f, 0xa87349, 0x8d5c38, 0xb07d52]; for (let k = 0; k < 12; k++) { const x = -1 + (k + 0.5) / 6, h = 0.62 + 0.1 * jit(k * 5 + 2), r = 0.078; g.add(cyl(M(t[Math.floor(jit(k) * 4)], 0.88), x, 0, 0, r, h, r, 14), tour(M(0xe0b27c, 0.85), [[r, 0], [r * 0.8, 0.022], [0, 0.026]], 14).translateX(x).translateY(h), anneau(M(0xc08a58, 0.85), x, h + 0.024, 0, r * 0.42, 0.006)); }
  const c = M(0xd9bd8a, 0.9); for (const y of [0.2, 0.48]) for (const z of [-1, 1]) { const p: THREE.Vector3[] = []; for (let k = 0; k <= 24; k++) p.push(V(-1 + k / 12, y, z * (0.066 + 0.02 * Math.abs(Math.sin(k * Math.PI / 2))))); g.add(tige(c, p, 0.014, 60, 7)); } return bord(g);
}
function clotureCorde(L: number) {
  const g = new THREE.Group(), c = M(0xe0c48f, 0.92), X = L / 2; for (const s of [-X, X]) { poteau(g, s, 0.8, 0.066); for (const y of [0.34, 0.65]) for (const e of [-0.017, 0.017]) g.add(anneau(c, s, y + e, 0, 0.068, 0.017)); }
  for (const y of [0.34, 0.65]) g.add(tige(c, [V(-X, y, 0.055), V(-X * 0.5, y - 0.075 * Math.sqrt(L), 0.03), V(0, y - 0.1 * Math.sqrt(L), 0.02), V(X * 0.5, y - 0.075 * Math.sqrt(L), 0.03), V(X, y, 0.055)], 0.02, 30, 9)); return bord(g);
}
function grille(volutes: boolean) {
  const g = new THREE.Group(), f = M(volutes ? 0x33413d : 0x3a3a40, 0.5, { metalness: 0.45 }), or = M(0xd6a645, 0.4, { metalness: 0.5 }); for (const y of [0.1, volutes ? 0.62 : 0.6]) g.add(rbox(f, 0, y, 0, 1, 0.032, 0.036, 0.008)); if (volutes) g.add(rbox(f, 0, 0.42, 0, 1, 0.02, 0.028, 0.006));
  for (const s of [-0.5, 0.5]) g.add(rbox(f, s, 0, 0, 0.062, 0.8, 0.062, 0.012), rbox(f, s, 0, 0, 0.09, 0.05, 0.09, 0.014), rbox(f, s, 0.79, 0, 0.085, 0.022, 0.085, 0.01), E(or, s, 0.852, 0, 0.042));
  const pointe = (x: number, h: number) => g.add(cyl(f, x, 0, 0, 0.0125, h, 0.0125, 10), tour(or, [[0, 0], [0.022, 0.012], [0.026, 0.03], [0.012, 0.07], [0, 0.09]], 12).translateX(x).translateY(h - 0.01));
  if (!volutes) for (let k = 0; k < 7; k++) pointe(-0.375 + k * 0.125, 0.7 + 0.06 * Math.sin((k + 1) / 8 * Math.PI)); else {
    for (const x of [-0.25, 0, 0.25]) pointe(x, 0.74);
    const vol = (x: number, y: number, sx: number, sy: number, k: number) => { const p: THREE.Vector3[] = []; for (let i = 0; i <= 22; i++) { const t = i / 22, a = t * 8.2, r = 0.082 * k * (1 - t * 0.78); p.push(V(x + sx * (Math.cos(a) * r - 0.082 * k), y + sy * Math.sin(a) * r, 0)); } g.add(tige(f, p, (t) => 0.0125 - t * 0.003, 44, 8), E(or, p[22].x, p[22].y, 0, 0.017)); };
    for (const x of [-0.375, -0.125, 0.125, 0.375]) for (const s of [-1, 1]) { vol(x, 0.262, s, 1, 0.86); vol(x, 0.262, s, -1, 0.86); vol(x, 0.52, s, 1, 0.72); }
  }
  return bord(g);
}
function treillis() {
  const g = new THREE.Group(), a = M(0xc08a58, 0.85), b = M(0xb07d52, 0.85), V1 = M(0x6faa46, 0.8), V2 = M(0x86c05a, 0.8), fl = M(0xf6a5bf, 0.75); for (const s of [-0.5, 0.5]) g.add(rbox(M(0x9a673f, 0.85), s, 0, 0, 0.07, 0.84, 0.07, 0.014), tour(M(0xb07d52, 0.8), [[0.055, 0], [0.055, 0.02], [0, 0.06]], 4).rotateY(Math.PI / 4).translateX(0)); for (let k = 0; k < 2; k++) g.children[k * 2 + 1].position.set(k - 0.5, 0.84, 0);
  for (const y of [0.1, 0.72]) g.add(rbox(M(0x9a673f, 0.85), 0, y, 0, 0.94, 0.05, 0.05, 0.012)); const x0 = -0.465, x1 = 0.465, y0 = 0.15, y1 = 0.72, lat = (m: THREE.Material, c: number, s: number, z: number) => { const p: number[][] = []; for (const [x, y] of [[x0, s * x0 + c], [x1, s * x1 + c], [(y0 - c) / s, y0], [(y1 - c) / s, y1]]) if (x >= x0 - 1e-4 && x <= x1 + 1e-4 && y >= y0 - 1e-4 && y <= y1 + 1e-4) p.push([x, y]); if (p.length < 2) return; const [q, r] = [p[0], p[p.length - 1]], L = Math.hypot(r[0] - q[0], r[1] - q[1]); if (L < 0.04) return; g.add(pose(box(m, 0, 0, 0, L, 0.026, 0.013), (q[0] + r[0]) / 2, (q[1] + r[1]) / 2, z, 0, 0, Math.atan2(r[1] - q[1], r[0] - q[0]))); };
  for (let c = -0.4; c < 1.3; c += 0.16) { lat(a, c, 1, 0.007); lat(b, c, -1, -0.007); }
  g.add(tige(V1, [V(-0.44, 0, 0.04), V(-0.38, 0.28, 0.035), V(-0.2, 0.45, 0.03), V(-0.12, 0.68, 0.035), V(0.1, 0.79, 0.03), V(0.36, 0.76, 0.035)], (t) => 0.014 - t * 0.008, 40, 7)); const C = new THREE.CatmullRomCurve3([V(-0.44, 0, 0.04), V(-0.38, 0.28, 0.035), V(-0.2, 0.45, 0.03), V(-0.12, 0.68, 0.035), V(0.1, 0.79, 0.03), V(0.36, 0.76, 0.035)]);
  for (let k = 0; k < 20; k++) { const p = C.getPointAt((k + 0.7) / 21), s = k % 2 ? 1 : -1; g.add(pose(E(k % 3 ? V1 : V2, 0, 0, 0, 0.042, 0.03, 0.009), p.x + s * 0.035, p.y + 0.02 * s, 0.052, 0.2, 0, s * 0.6)); if (k % 5 === 2) { for (let i = 0; i < 5; i++) g.add(pose(E(fl, 0, 0, 0, 0.015, 0.023, 0.009), p.x - s * 0.03 + Math.sin(i * 1.257) * 0.022, p.y + Math.cos(i * 1.257) * 0.022, 0.068, 0, 0, -i * 1.257)); g.add(E(M(0xffd45a, 0.7), p.x - s * 0.03, p.y, 0.076, 0.013)); } } return bord(g);
}

// ---------- tentes ----------
const TOILE = (c: number) => M(c, 0.9, { side: THREE.DoubleSide });
/** toile fine : l'ombre est faite par une copie invisible, un peu à l'intérieur (sinon la toile se raye de sa propre ombre) */
const OMBRE = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
/** surface de toile : f(u, v) donne le point, u et v de 0 à 1 */
function nappe(m: THREE.Material, f: (u: number, v: number) => THREE.Vector3, nu = 12, nv = 12) { const p: number[] = [], id: number[] = [], uv: number[] = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(i / nu, j / nv); p.push(q.x, q.y, q.z); uv.push(i / nu, j / nv); if (i < nu && j < nv) { const a = i * (nv + 1) + j, b = a + nv + 1; id.push(a, b, a + 1, b, b + 1, a + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.castShadow = m === OMBRE; o.receiveShadow = m !== OMBRE; return o; }
function sardine(g: THREE.Group, a: THREE.Vector3, x: number, z: number) { g.add(rondin(M(0xe9d9b0, 0.9), a, V(x, 0.05, z), 0.008, null, 6), rondin(M(0xa87349, 0.85), V(x * 1.02, 0, z * 1.02), V(x * 0.98, 0.11, z * 0.98), 0.018, null, 8)); }
function couchage(g: THREE.Group, c: number, c2: number) { g.add(rbox(M(c2, 0.95), 0, 0.02, -0.05, 1.1, 0.025, 1.35, 0.05), rbox(M(c, 0.9), 0.02, 0.055, -0.02, 0.5, 0.09, 0.98, 0.09), rbox(M(0xfff3dc, 0.9), 0.02, 0.1, -0.3, 0.52, 0.065, 0.2, 0.06), rbox(M(0xfaf4e6, 0.9), 0.02, 0.075, -0.52, 0.38, 0.09, 0.2, 0.08)); }
function tenteCanadienne(c: number, clair: number, ourlet: number) {
  const g = new THREE.Group(), H = 1.2, X = 0.78, Z0 = -0.82, Z1 = 0.74, bois = M(0xa87349, 0.82), N = 7; couchage(g, 0xd96a52, 0xc9a36a);
  const pan = (s: number) => (u: number, v: number) => V(s * X * (v * 0.92 + 0.08 * v * v), H * (1 - v) - 0.1 * Math.sin(Math.PI * v) - 0.045 * Math.sin(Math.PI * u) * (1 - v) + 0.03, Z0 + (Z1 - Z0) * u);
  for (const s of [-1, 1]) { const f = pan(s); for (let k = 0; k < N; k++) g.add(nappe(TOILE(k % 2 ? clair : c), (u, v) => f((k + u) / N, v), 4, 14)); g.add(nappe(TOILE(ourlet), (u, v) => { const p = f(u, 0.93 + v * 0.065); p.x += s * 0.012; p.y += 0.012; return p; }, 20, 2)); 
    // festons du bas et porte roulée, nouée par un ruban
    const e = pan(s), l: THREE.Vector3[] = []; for (let k = 0; k <= 8; k++) { const q = e(1, 0.1 + k / 8 * 0.86); q.z += 0.035; q.x -= s * 0.045; l.push(q); } g.add(tige(M(clair, 0.9), l, (t) => 0.035 + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.05)), 26, 12)); for (const t of [2, 5]) g.add(pose(anneau(M(ourlet, 0.85), 0, 0, 0, 0.068, 0.012, 'y'), l[t].x, l[t].y, l[t].z, Math.PI / 2 + 0.05, s * 0.55)); }
  for (const s of [-1, 1]) g.add(nappe(OMBRE, (u, v) => { const p = pan(s)(u, v); p.x *= 0.92; p.y -= 0.07; return p; }, 4, 6));
  g.add(nappe(TOILE(c), (u, v) => { const a = pan(-1)(0, v), b = pan(1)(0, v); return a.lerp(b, u).add(V(0, 0, 0.01)); }, 8, 12)); const fen = decoupe(M(0xfff3dc, 0.85), (() => { const s = new THREE.Shape(); s.absarc(0, 0, 0.13, 0, 7); return s; })(), 0.01, 0.004); g.add(pose(fen, 0, 0.55, Z0 - 0.02), pose(decoupe(M(0x6e5a46, 0.9), (() => { const s = new THREE.Shape(); s.absarc(0, 0, 0.1, 0, 7); return s; })(), 0.01, 0), 0, 0.55, Z0 - 0.03));
  g.add(rondin(bois, V(0, 0, Z1 + 0.03), V(0, H + 0.2, Z1 + 0.03), 0.026), rondin(bois, V(0, 0, Z0 - 0.02), V(0, H + 0.12, Z0 - 0.02), 0.026), rondin(bois, V(0, H + 0.035, Z0 - 0.06), V(0, H + 0.035, Z1 + 0.09), 0.022)); for (const s of [-1, 1]) { sardine(g, V(0, H + 0.06, Z1 + 0.03), s * 0.72, 0.95); sardine(g, V(0, H + 0.06, Z0), s * 0.72, -0.94); for (const z of [-0.45, 0.05, 0.5]) sardine(g, V(s * 0.7, 0.14, z), s * 0.93, z); }
  const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(0.24, 0.065); f.lineTo(0, 0.13); f.closePath(); g.add(pose(decoupe(M(ourlet, 0.8), f, 0.008, 0.003), 0.02, H + 0.06, Z1 + 0.03)); const la = lanterne(0, 0.86, Z1 - 0.12, 0.85); g.add(la, rondin(M(0x3a3431, 0.6), V(0, 0.98, Z1 - 0.12), V(0, 1.16, Z1 - 0.12), 0.006, null, 6)); return fini(g);
}
function tenteDome(c: number, clair: number, creme: number) {
  const g = new THREE.Group(), R = 0.86, H = 1.18, N = 10, bois = M(0xa87349, 0.82); couchage(g, 0xe2a63c, 0x9c7a50);
  const P = (a: number, v: number, k = 1) => { const t = v * Math.PI / 2, e = Math.pow(Math.sin(t), 0.82); return V(Math.sin(a) * R * e * k, Math.max(0.01, H * Math.pow(Math.cos(t), 0.86) * k), Math.cos(a) * R * e * k); };
  for (let k = 0; k < N; k++) { const a0 = (k - 0.5) / N * 6.283, d = 6.283 / N; g.add(nappe(TOILE(k === 0 ? creme : k % 2 ? c : clair), (u, v) => { const p = P(a0 + d * u, k === 0 ? v * 0.42 : v), q = 1 - 0.022 * Math.sin(Math.PI * u); return V(p.x * q, p.y, p.z * q); }, 8, 18)); const l: THREE.Vector3[] = []; for (let i = 0; i <= 12; i++) l.push(P(a0, 0.02 + i / 12 * 0.98, 1.008)); g.add(tige(M(creme, 0.85), l, 0.016, 26, 8)); }
  g.add(nappe(OMBRE, (u, v) => P(u * 6.283, v, 0.92), 20, 8));
  g.add(E(M(creme, 0.85), 0, H, 0, 0.11, 0.04, 0.11), E(M(0xe2a63c, 0.7), 0, H + 0.05, 0, 0.045)); { const l: THREE.Vector3[] = []; for (let i = 0; i <= 8; i++) l.push(P(-0.3 + i / 8 * 0.6, 0.43, 1.03)); g.add(tige(M(clair, 0.9), l, 0.05, 16, 12)); for (const i of [2, 6]) g.add(pose(anneau(M(0xe2a63c, 0.8), 0, 0, 0, 0.053, 0.011, 'x'), l[i].x, l[i].y, l[i].z)); }
  const p0 = 0.42, W2 = 0.46; g.add(nappe(TOILE(creme), (u, v) => { const x = (u - 0.5) * 2 * W2, a = P((u - 0.5) * 6.283 / N * 1.5, p0, 1.02); return V(a.x + (x - a.x) * v, a.y + (0.86 - a.y) * v - 0.05 * Math.sin(Math.PI * v), a.z + (0.92 - a.z) * v); }, 10, 10)); for (let k = 0; k < 6; k++) { const s = new THREE.Shape(), w = W2 * 2 / 6; s.moveTo(0, 0); s.lineTo(w, 0); s.quadraticCurveTo(w, -0.085, w / 2, -0.09); s.quadraticCurveTo(0, -0.085, 0, 0); g.add(pose(decoupe(M(k % 2 ? creme : c, 0.85), s, 0.006, 0.002), -W2 + k * w, 0.862, 0.918)); }
  for (const s of [-1, 1]) { g.add(rondin(bois, V(s * W2, 0, 0.91), V(s * W2, 0.93, 0.91), 0.02), E(M(0xe2a63c, 0.7), s * W2, 0.945, 0.91, 0.03)); sardine(g, V(s * W2, 0.86, 0.91), s * 0.82, 0.93); sardine(g, V(s * R * 0.94, 0.3, -0.28), s * 0.94, -0.48); sardine(g, V(s * 0.45, 0.42, -0.7), s * 0.66, -0.94); }
  return fini(g);
}

// ---------- tabourets ----------
function tabouret(clair: boolean) {
  const g = new THREE.Group(), b = M(clair ? 0xe2bd8a : 0x9a673f, 0.8), b2 = M(clair ? 0xd1a670 : 0x7f5232, 0.82), h = 0.43; g.add(tour(b, [[0, h - 0.055], [0.2, h - 0.055], [0.235, h - 0.03], [0.24, h], [0.225, h + 0.02], [0, h + 0.022]], 36)); if (!clair) for (const r of [0.055, 0.105, 0.155]) g.add(anneau(b2, 0, h + 0.022, 0, r, 0.0045));
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, d = V(Math.sin(a), 0, Math.cos(a)), l = tour(b, [[0, 0], [0.02, 0], [0.025, 0.05], [0.03, 0.14], [0.022, 0.17], [0.032, 0.19], [0.027, 0.24], [0.022, 0.4]], 14), q = new THREE.Group(); q.add(l); q.position.set(d.x * 0.23, 0, d.z * 0.23); q.quaternion.setFromUnitVectors(V(0, 1, 0), V(-d.x * 0.09, 0.42, -d.z * 0.09).normalize()); g.add(q); const e = V(Math.sin(a + Math.PI / 2), 0, Math.cos(a + Math.PI / 2)); g.add(rondin(b2, V(d.x * 0.2, 0.16, d.z * 0.2), V(e.x * 0.2, 0.16, e.z * 0.2), 0.013, null, 8)); }
  if (clair) { const v = dessin('vichy', 128, 128, (x) => { x.fillStyle = '#fdf6e8'; x.fillRect(0, 0, 128, 128); x.fillStyle = 'rgba(221,96,88,.5)'; for (let k = 0; k < 4; k++) { x.fillRect(k * 32, 0, 16, 128); x.fillRect(0, k * 32, 128, 16); } }); const p: [number, number][] = [[0, 0], [0.18, 0.002], [0.222, 0.026], [0.2, 0.055], [0.1, 0.07], [0.012, 0.062], [0, 0.058]], c = tour(v, p, 40, 26), q = c.geometry.attributes.position, u = c.geometry.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < u.count; i++) u.setXY(i, q.getX(i) * 2.2 + 0.5, q.getZ(i) * 2.2 + 0.5); c.position.y = h + 0.018; g.add(c, E(M(0xdd6058, 0.7), 0, h + 0.082, 0, 0.018, 0.011, 0.018)); }
  return fini(g);
}

// ---------- ponts décoratifs (5 × 2 cases) ----------
function pont(fer: boolean) {
  const g = new THREE.Group(), L = 2.3, Z = fer ? 0.72 : 0.74, Y = (x: number) => 0.1 + (fer ? 0.52 : 0.62) * Math.cos(Math.min(1, Math.abs(x) / L) * Math.PI / 2), n = 25, st = [0xc9c1b1, 0xb9b0a0, 0xd6cebf]; const arc = (z: number, dy: number, x0 = -L, x1 = L) => { const p: THREE.Vector3[] = []; for (let k = 0; k <= 16; k++) { const x = x0 + (x1 - x0) * k / 16; p.push(V(x, Y(x) + dy, z)); } return p; };
  for (let k = 0; k < n; k++) { const x = -L + (k + 0.5) / n * 2 * L, a = Math.atan2(Y(x + 0.05) - Y(x - 0.05), 0.1); g.add(pose(rbox(M((fer ? [0xb98a5a, 0xa87a4c, 0xc49766] : [0xc08a58, 0xb07d52, 0xcb9764])[Math.floor(jit(k * 3) * 3)], 0.84), 0, -0.02, 0, 2 * L / n * 0.94 / Math.cos(a), 0.045, Z * 2 - 0.06, 0.012), x, Y(x), 0, 0, 0, a)); }
  for (const s of [-1, 1]) for (const z of [-0.42, 0, 0.42]) for (let r = 0; r < 2; r++) g.add(rbox(M(st[Math.floor(jit(z * 9 + s + r * 5) * 3)], 0.9), s * (L - 0.1 + r * 0.02), r * 0.085 - 0.01, z + (r ? 0.04 : 0), 0.3, 0.08, 0.41, 0.03));
  if (!fer) {
    const la = M(0xc4493a, 0.6), lf = M(0x9d352b, 0.65), or = M(0xe0b04a, 0.38, { metalness: 0.5 }); for (const s of [-1, 1]) {
      g.add(tige(lf, arc(s * (Z - 0.03), -0.07), 0.062, 40, 8), tige(la, arc(s * Z, 0.58, -L + 0.13, L - 0.13), 0.036, 44, 12), tige(la, arc(s * Z, 0.33, -L + 0.13, L - 0.13), 0.022, 44, 10));
      for (let k = 0; k <= 6; k++) { const x = (-1 + k / 3) * (L - 0.13), gros = k % 3 === 0, y = Y(x), h = gros ? 0.76 : 0.57; g.add(cyl(la, x, y - 0.1, s * Z, gros ? 0.06 : 0.034, h + 0.1, gros ? 0.056 : 0.034, 16)); if (gros) g.add(cyl(or, x, y + h - 0.06, s * Z, 0.064, 0.03, 0.064, 18), tour(or, [[0.062, 0], [0.066, 0.02], [0.045, 0.035], [0.062, 0.065], [0.066, 0.095], [0.045, 0.135], [0.012, 0.165], [0, 0.19]], 20).translateX(x).translateY(y + h).translateZ(s * Z)); }
      for (const e of [-1, 1]) g.add(tour(M(0x7fae55, 0.95), [[0.14, 0], [0.1, 0.04], [0, 0.055]], 14).translateX(e * (L - 0.05)).translateZ(s * 0.62)); }
  } else {
    const f = M(0x2f4a44, 0.5, { metalness: 0.4 }), or = M(0xd6a645, 0.4, { metalness: 0.5 }); for (const s of [-1, 1]) {
      g.add(tige(f, arc(s * (Z - 0.02), -0.06), 0.05, 40, 8), tige(f, arc(s * Z, 0.58, -L + 0.1, L - 0.1), 0.03, 44, 12), tige(f, arc(s * Z, 0.12, -L + 0.1, L - 0.1), 0.018, 44, 8)); { const p: THREE.Vector3[] = []; for (let k = 0; k <= 12; k++) { const x = (-1 + k / 6) * (L - 0.62); p.push(V(x, Y(x) - 0.08 - 0.3 * Math.pow(Math.abs(x) / L, 2), s * (Z - 0.02))); } g.add(tige(f, p, 0.028, 30, 8)); }
      const N = 12; for (let k = 0; k <= N; k++) { const x = (-1 + 2 * k / N) * (L - 0.1), y = Y(x); if (k % 6 === 0) { g.add(rbox(f, x, y - 0.06, s * Z, 0.085, 0.76, 0.085, 0.014), rbox(f, x, y + 0.7, s * Z, 0.12, 0.03, 0.12, 0.012)); if (k % 12 === 0) g.add(lanterne(x, y + 0.86, s * Z, 1.0)); else g.add(E(or, x, y + 0.775, s * Z, 0.05)); } else g.add(cyl(f, x, y, s * Z, 0.013, 0.58, 0.013, 8), E(or, x, y + 0.35, s * Z, 0.024)); if (k < N) { const xm = x + (L - 0.1) / N, ym = Y(xm); for (const e of [-1, 1]) { const p: THREE.Vector3[] = []; for (let i = 0; i <= 18; i++) { const t = i / 18, a = t * 7.6, r = 0.095 * (1 - t * 0.75); p.push(V(xm + Math.sin(a) * r * e, ym + 0.35 + e * (0.095 - Math.cos(a) * r), s * Z)); } g.add(tige(f, p, 0.011, 30, 7)); } } } }
  }
  return fini(g);
}

// ---------- distributeur de goûters ----------
function distributeur() {
  const g = new THREE.Group(), c = M(0x5fb3a6, 0.55), f = M(0x468f84, 0.6), cr = M(0xfff1d6, 0.65), r = M(0xe0695a, 0.6), no = M(0x3a3a40, 0.6), or = M(0xe6b24c, 0.4, { metalness: 0.4 });
  for (const x of [-0.3, 0.3]) for (const z of [-0.22, 0.22]) g.add(cyl(no, x, 0, z, 0.045, 0.07, 0.04, 14)); const b = new THREE.Shape(); { const w = 0.43, h = 1.62, q = 0.13; b.moveTo(-w + q, 0); b.lineTo(w - q, 0); b.quadraticCurveTo(w, 0, w, q); b.lineTo(w, h - q); b.quadraticCurveTo(w, h, w - q, h); b.lineTo(-w + q, h); b.quadraticCurveTo(-w, h, -w, h - q); b.lineTo(-w, q); b.quadraticCurveTo(-w, 0, -w + q, 0); }
  g.add(pose(decoupe(c, b, 0.6, 0.03), 0, 0.09, -0.34)); const b2 = decoupe(cr, b, 0.02, 0.012); b2.scale.set(0.93, 0.965, 1); g.add(pose(b2, 0, 0.12, 0.295));
  // vitrine éclairée : fond, étagères, goûters rangés
  g.add(rbox(M(0x2f5f58, 0.8), 0, 0.62, 0.31, 0.72, 0.82, 0.02, 0.008), plaque(M(0xffeec4, 0.6, { emissive: 0xffd58a, emissiveIntensity: 0.35 }), 0.64, 0.74, 0, 1.03, 0.334)); const G = [0xe0695a, 0xf4c14a, 0x6fa8dc, 0x86c05a, 0xb48ad6, 0xf2a0b8];
  for (let y = 0; y < 3; y++) { const h = 0.695 + y * 0.245; g.add(rbox(f, 0, h - 0.025, 0.37, 0.66, 0.02, 0.08, 0.006)); for (let k = 0; k < 4; k++) { const x = -0.235 + k * 0.157, m = M(G[(k + y * 2) % 6], 0.6), m2 = cr; if (y === 2) g.add(tour(m, [[0, 0], [0.042, 0], [0.046, 0.02], [0.046, 0.1], [0.03, 0.135], [0.02, 0.15], [0.02, 0.165], [0, 0.166]], 18).translateX(x).translateY(h - 0.005).translateZ(0.375), cyl(m2, x, h + 0.035, 0.375, 0.0475, 0.045, 0.0475, 18)); else if (y === 1) g.add(rbox(m, x, h, 0.375, 0.105, 0.13, 0.035, 0.012), rbox(m2, x, h + 0.035, 0.383, 0.07, 0.05, 0.035, 0.01), rbox(m, x, h + 0.13, 0.375, 0.11, 0.012, 0.02, 0.004)); else { g.add(tour(M(0xd99a55, 0.8), [[0, 0], [0.05, 0.004], [0.062, 0.035], [0.05, 0.066], [0, 0.07]], 20).translateX(x).translateY(h - 0.003).translateZ(0.375), tour(m, [[0.06, 0.04], [0.054, 0.072], [0.03, 0.088], [0, 0.09]], 20).translateX(x).translateY(h - 0.003).translateZ(0.375)); } g.add(rbox(cr, x, h - 0.028, 0.412, 0.05, 0.022, 0.006, 0.003)); } }
  for (const s of [-1, 1]) g.add(rbox(f, s * 0.35, 0.63, 0.35, 0.035, 0.8, 0.09, 0.012)); g.add(rbox(f, 0, 0.6, 0.35, 0.735, 0.035, 0.09, 0.012), rbox(f, 0, 1.42, 0.35, 0.735, 0.035, 0.09, 0.012));
  // bas : trappe, boutons, fente à pièces
  g.add(rbox(f, -0.1, 0.2, 0.32, 0.42, 0.22, 0.03, 0.02), rbox(no, -0.1, 0.225, 0.338, 0.36, 0.16, 0.02, 0.014), pose(rbox(M(0x7fc4b8, 0.5), 0, 0, 0, 0.35, 0.1, 0.014, 0.01), -0.1, 0.285, 0.362, 0.25)); for (let k = 0; k < 4; k++) g.add(pose(cyl(M(G[k], 0.5), 0, 0, 0, 0.026, 0.02, 0.022, 18), 0.215 + (k % 2) * 0.075, 0.475 - Math.floor(k / 2) * 0.075, 0.325, Math.PI / 2)); g.add(rbox(or, 0.253, 0.255, 0.325, 0.085, 0.09, 0.016, 0.01), rbox(no, 0.253, 0.28, 0.342, 0.012, 0.045, 0.006, 0.002));
  // enseigne et petit auvent rayé
  for (let k = 0; k < 6; k++) { const m = k % 2 ? cr : r, x = -0.39 + (k + 0.5) * 0.13; g.add(pose(rbox(m, 0, 0, 0, 0.128, 0.024, 0.2, 0.008), x, 1.56, 0.385, 0.42)); const s = new THREE.Shape(); s.moveTo(-0.064, 0); s.lineTo(0.064, 0); s.quadraticCurveTo(0.064, -0.06, 0, -0.065); s.quadraticCurveTo(-0.064, -0.06, -0.064, 0); g.add(pose(decoupe(m, s, 0.008, 0.003), x, 1.53, 0.468)); }
  g.add(rbox(r, 0, 1.7, 0.02, 0.6, 0.2, 0.12, 0.05), plaque(dessin('gouters', 320, 100, (x) => { x.fillStyle = '#e0695a'; x.fillRect(0, 0, 320, 100); x.fillStyle = '#fff4dc'; x.font = 'bold 66px Fredoka, Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Goûters', 160, 54, 290); }), 0.5, 0.156, 0, 1.8, 0.115)); for (const s of [-1, 1]) g.add(cyl(or, s * 0.2, 1.68, 0.02, 0.018, 0.04, 0.018, 10));
  for (let k = 0; k < 3; k++) g.add(rbox(f, 0.445, 0.35 + k * 0.06, -0.05, 0.03, 0.022, 0.34, 0.006)); return fini(g);
}

// ---------- carrousel des marées ----------
function hippocampe(c: number, cl: number) {
  const g = new THREE.Group(), m = M(c, 0.7), l = M(cl, 0.75), P = [V(0, 0.44, 0.3), V(0, 0.5, 0.15), V(0, 0.36, 0.1), V(0, 0.16, 0.14), V(0, -0.02, 0.02), V(0, -0.2, -0.1), V(0, -0.32, 0.02), V(0, -0.24, 0.12), V(0, -0.18, 0.05)];
  g.add(tige(m, P, (t) => t < 0.12 ? 0.03 + t * 0.32 : t < 0.5 ? 0.066 + 0.07 * Math.sin((t - 0.12) / 0.38 * Math.PI * 0.62) : 0.132 * Math.pow(1 - (t - 0.5) / 0.52, 1.15) + 0.012, 60, 20), E(m, 0, 0.5, 0.15, 0.078, 0.085, 0.09), E(m, 0, 0.435, 0.305, 0.036)); for (let k = 0; k < 7; k++) { const C = new THREE.CatmullRomCurve3(P), t = 0.17 + k * 0.055, p = C.getPointAt(t), d = C.getTangentAt(t); g.add(pose(E(l, 0, 0, 0, 0.018, 0.05, 0.032), 0, p.y - d.z * 0.1, p.z + d.y * 0.1, 0.3)); }
  for (const s of [-1, 1]) g.add(E(M(0xffffff, 0.4), s * 0.068, 0.52, 0.18, 0.02, 0.03, 0.028), E(M(0x2c2a30, 0.4), s * 0.08, 0.52, 0.186, 0.011, 0.018, 0.017), pose(E(l, 0, 0, 0, 0.012, 0.055, 0.075), s * 0.125, 0.12, 0.02, 0, s * 0.4)); g.add(tour(l, [[0.05, 0], [0.03, 0.03], [0.055, 0.075], [0, 0.05]], 10).translateY(0.575).translateZ(0.13)); return g;
}
function poissonManege(c: number, cl: number) {
  const g = new THREE.Group(), m = M(c, 0.68), l = M(cl, 0.75); g.add(tige(m, [V(0, 0.05, 0.36), V(0, 0.04, 0.1), V(0, 0.03, -0.16), V(0, 0.08, -0.32)], (t) => 0.035 + 0.15 * Math.pow(Math.sin(Math.PI * (0.12 + 0.86 * t)), 0.9), 40, 24, 1.15), E(l, 0, 0.05, 0.355, 0.055, 0.05, 0.035)); for (let k = 0; k < 3; k++) { const z = 0.16 - k * 0.15, r = 0.035 + 0.15 * Math.pow(Math.sin(Math.PI * (0.12 + 0.86 * (0.36 - z) / 0.68)), 0.9); g.add(pose(anneau(l, 0, 0, 0, r, 0.014, 'z'), 0, 0.042, z)); g.children[g.children.length - 1].scale.y = 1.15; }
  for (const s of [-1, 1]) { const q = new THREE.Shape(); q.moveTo(0, 0); q.quadraticCurveTo(0.08, 0.16, 0.2, 0.22); q.quadraticCurveTo(0.2, 0.06, 0.12, -0.02); q.closePath(); const o = new THREE.Group(); o.add(decoupe(l, q, 0.022, 0.008)); o.rotation.set(0, Math.PI / 2, 0); o.scale.y = s; const w = new THREE.Group(); w.add(o); w.position.set(-0.01, 0.08, -0.3); g.add(w); g.add(E(M(0xffffff, 0.4), s * 0.125, 0.11, 0.24, 0.022, 0.04, 0.038), E(M(0x2c2a30, 0.4), s * 0.139, 0.11, 0.25, 0.013, 0.024, 0.023), pose(E(l, 0, 0, 0, 0.014, 0.05, 0.09), s * 0.19, 0, 0.05, 0.5, s * -0.5)); }
  return g;
}
function tortueManege(c: number, cl: number, peau: number) {
  const g = new THREE.Group(), m = M(c, 0.7), l = M(cl, 0.75), p = M(peau, 0.75); g.add(tour(m, [[0, 0.17], [0.12, 0.155], [0.21, 0.09], [0.25, 0]], 30, 14), tour(l, [[0.25, 0], [0.275, -0.01], [0.27, -0.04], [0.2, -0.07], [0, -0.08]], 30)); g.children.forEach((o) => (o.scale.z = 1.2)); for (let k = 0; k < 7; k++) { const a = k * 1.047, r = k === 6 ? 0 : 0.14; g.add(pose(E(l, 0, 0, 0, 0.056, 0.014, 0.056), Math.sin(a) * r, k === 6 ? 0.17 : 0.127, Math.cos(a) * r * 1.2, k === 6 ? 0 : 0.62 * Math.cos(a), 0, k === 6 ? 0 : -0.62 * Math.sin(a))); }
  g.add(tige(p, [V(0, -0.02, 0.24), V(0, 0.05, 0.36), V(0, 0.13, 0.43)], 0.06, 14, 14), E(p, 0, 0.15, 0.45, 0.085, 0.08, 0.095)); for (const s of [-1, 1]) g.add(E(M(0xffffff, 0.4), s * 0.068, 0.17, 0.485, 0.02, 0.028, 0.026), E(M(0x2c2a30, 0.4), s * 0.079, 0.17, 0.495, 0.012, 0.017, 0.016), pose(E(p, 0, 0, 0, 0.16, 0.024, 0.07), s * 0.33, -0.04, 0.16, 0, s * 0.5, s * -0.2), pose(E(p, 0, 0, 0, 0.09, 0.022, 0.05), s * 0.24, -0.04, -0.24, 0, s * -0.7, s * -0.15)); return g;
}
const AMPOULE = () => M(0xfff0bf, 0.5, { emissive: 0xffc860, emissiveIntensity: 0.55 });
function carrousel() {
  const g = new THREE.Group(), n = 6, bl = M(0x3f8f9c, 0.65), b2 = M(0x2f7280, 0.7), cr = M(0xfff1d6, 0.7), co = M(0xe8776a, 0.68), or = M(0xe6b24c, 0.4, { metalness: 0.4 }), am = AMPOULE(); g.add(tour(b2, [[1.4, 0], [1.4, 0.05], [1.36, 0.07], [1.35, 0.17], [1.4, 0.19], [1.4, 0.22], [0, 0.225]], 60), anneau(or, 0, 0.075, 0, 1.372, 0.014)); for (let k = 0; k < 24; k++) g.add(E(k % 2 ? cr : co, Math.sin(k * 0.2618) * 1.36, 0.125, Math.cos(k * 0.2618) * 1.36, 0.034, 0.034, 0.034));
  const rot = new THREE.Group(), cars: THREE.Group[] = []; rot.name = 'plateau'; g.add(rot); for (let k = 0; k < 24; k++) rot.add(nappe(M(k % 2 ? 0xd9a868 : 0xcb9858, 0.85, { side: THREE.DoubleSide }), (u, v) => { const a = (k + u) * 0.2618; return V(Math.sin(a) * 1.36 * v, 0.232, Math.cos(a) * 1.36 * v); }, 2, 1));
  rot.add(tour(cr, [[0.34, 0.23], [0.34, 0.3], [0.28, 0.34], [0.26, 0.5], [0.26, 1.5], [0.3, 1.62], [0.4, 1.7]], 40)); for (let k = 0; k < 8; k++) { const a = k * 0.7854, o = new THREE.Group(); o.add(rbox(k % 2 ? bl : co, 0, 0.58, 0.255, 0.15, 0.8, 0.02, 0.01), rbox(or, 0, 0.55, 0.25, 0.018, 0.88, 0.028, 0.006).translateX(0.1), E(cr, 0, 0.98, 0.272, 0.045, 0.06, 0.012)); o.rotation.y = a; rot.add(o); }
  // toit rayé à festons, guirlande d'ampoules, étoile de mer au sommet
  const R = 1.4, y0 = 1.92, y1 = 2.62; for (let k = 0; k < 12; k++) { const m = TOILE([0xe8776a, 0xfff1d6][k % 2]); rot.add(nappe(m, (u, v) => { const a = (k + u) * 0.5236, r = R * v, q = 1 - 0.03 * Math.sin(Math.PI * u) * v; return V(Math.sin(a) * r * q, y1 - (y1 - y0) * Math.pow(v, 0.8), Math.cos(a) * r * q); }, 8, 12)); for (let i = 0; i < 2; i++) rot.add(nappe(TOILE(i ? 0x3f8f9c : 0xfff1d6), (u, v) => { const a = (k * 2 + i + u) * 0.2618; return V(Math.sin(a) * R * 0.998, y0 + 0.02 - v * (0.1 + 0.085 * Math.sin(Math.PI * u)), Math.cos(a) * R * 0.998); }, 8, 3)); rot.add(E(am, Math.sin(k * 0.5236) * (R - 0.0), y0 + 0.02, Math.cos(k * 0.5236) * (R - 0.0), 0.032)); }
  rot.add(nappe(OMBRE, (u, v) => V(Math.sin(u * 6.283) * R * 0.95 * v, y0 - 0.07, Math.cos(u * 6.283) * R * 0.95 * v), 32, 1));
  rot.add(anneau(or, 0, y0 + 0.015, 0, R - 0.01, 0.018), nappe(TOILE(0x2f7280), (u, v) => V(Math.sin(u * 6.283) * R * 0.98 * v, 1.9 + (1 - v) * 0.02, Math.cos(u * 6.283) * R * 0.98 * v), 40, 2), tour(or, [[0.08, y1 - 0.02], [0.05, y1 + 0.05], [0.02, y1 + 0.09], [0, y1 + 0.1]], 16)); for (let i = 0; i < 5; i++) rot.add(pose(E(co, 0, 0, 0, 0.032, 0.075, 0.028), Math.sin(i * 1.257) * 0.058, y1 + 0.18 + Math.cos(i * 1.257) * 0.058, 0, 0, 0, -i * 1.257)); rot.add(E(co, 0, y1 + 0.18, 0, 0.05, 0.05, 0.034));
  const T = [() => hippocampe(0xe8776a, 0xffd9b0), () => poissonManege(0x4f9ccf, 0xffe08a), () => tortueManege(0x5fa07a, 0xcfe0a0, 0x9ccf8a), () => hippocampe(0x8a78c8, 0xe6d6f7), () => poissonManege(0xf2a03c, 0xfff1d6), () => tortueManege(0xc07a52, 0xf2d6a0, 0x8fc6b8)];
  for (let i = 0; i < n; i++) { const a = i / n * 6.283, p = new THREE.Group(), y = i % 3 === 2 ? 0.62 : i % 3 === 1 ? 0.66 : 0.72; rot.add(cyl(or, Math.sin(a) * 0.96, 0.23, Math.cos(a) * 0.96, 0.02, 1.7, 0.02, 12)); p.name = 'monture'; p.position.set(Math.sin(a) * 0.96, y, Math.cos(a) * 0.96); p.rotation.y = a + Math.PI / 2; const an = T[i](); p.add(an, pose(rbox(co, 0, 0, 0, 0.2, 0.035, 0.2, 0.03), 0, i % 3 === 2 ? 0.17 : i % 3 === 1 ? 0.21 : 0.13, i % 3 ? -0.05 : -0.08)); p.userData = { y, siege: V(0, i % 3 === 2 ? 0.2 : i % 3 === 1 ? 0.24 : 0.15, -0.08) }; fini(p); rot.add(p); cars.push(p); }
  fini(rot); fini(g); (g as any).cars22 = cars; (g as any).tick22 = (t: number) => { rot.rotation.y = t * 1.6; cars.forEach((p, i) => (p.position.y = p.userData.y + 0.07 * Math.sin(t * 5 + i * 2.09))); }; return g;
}

// ---------- grande roue ----------
function grandeRoue() {
  const g = new THREE.Group(), R = 1.62, Y = 2.86, n = 8, bl = M(0x3f8f9c, 0.6), cr = M(0xfff1d6, 0.68), co = M(0xe8776a, 0.65), or = M(0xe6b24c, 0.4, { metalness: 0.4 }), am = AMPOULE(); g.add(rbox(M(0x2f7280, 0.7), 0, 0, 0, 4.5, 0.12, 1.7, 0.05)); for (let k = 0; k < 18; k++) g.add(planche(k, -2.08 + k * 0.245, 0.13, 0, 0.23, 0.035, 1.6, [0xcb9858, 0xd9a868, 0xbf8b4c], 0.012));
  for (const s of [-1, 1]) for (const z of [-1, 1]) g.add(rondin(cr, V(s * 1.12, 0.13, z * 0.68), V(s * 0.05, Y + 0.02, z * 0.5), 0.062, null, 14), rbox(bl, s * 1.12, 0.14, z * 0.68, 0.26, 0.08, 0.22, 0.03)); for (const z of [-1, 1]) g.add(rondin(cr, V(-0.62, 1.4, z * 0.594), V(0.62, 1.4, z * 0.594), 0.034, null), pose(cyl(or, 0, -0.05, 0, 0.17, 0.1, 0.15, 28), 0, Y, z * 0.55, Math.PI / 2));
  const barr = (x0: number, x1: number, z: number) => { for (let k = 0; k <= 3; k++) { const x = x0 + (x1 - x0) * k / 3; g.add(cyl(cr, x, 0.16, z, 0.022, 0.42, 0.02, 10), E(or, x, 0.6, z, 0.03)); } g.add(rondin(co, V(x0, 0.54, z), V(x1, 0.54, z), 0.018, null, 8), rondin(co, V(x0, 0.36, z), V(x1, 0.36, z), 0.014, null, 8)); }; barr(-2.1, -1.35, 0.76); barr(1.35, 2.1, 0.76); barr(-2.1, 2.1, -0.78);
  // guérite de tickets
  g.add(rbox(bl, 1.75, 0.16, 0.36, 0.46, 0.5, 0.4, 0.04), rbox(cr, 1.75, 0.66, 0.36, 0.52, 0.03, 0.46, 0.014)); for (const x of [-0.2, 0.2]) for (const z of [-0.16, 0.16]) g.add(cyl(cr, 1.75 + x, 0.68, 0.36 + z, 0.016, 0.42, 0.016, 8)); for (let k = 0; k < 5; k++) g.add(pose(rbox(k % 2 ? cr : co, 0, 0, 0, 0.115, 0.03, 0.56, 0.01), 1.75 - 0.23 + k * 0.115, 1.1, 0.36, 0.12)); g.add(plaque(dessin('tickets', 256, 90, (x) => { x.fillStyle = '#fff1d6'; x.fillRect(0, 0, 256, 90); x.fillStyle = '#c4574b'; x.font = 'bold 58px Fredoka, Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Tickets', 128, 48, 236); }), 0.36, 0.127, 1.75, 0.42, 0.575));
  const rotor = new THREE.Group(), cars: THREE.Group[] = []; rotor.name = 'rotor'; rotor.position.y = Y; g.add(rotor);
  for (const z of [-0.4, 0.4]) { rotor.add(anneau(co, 0, 0, z, R, 0.05, 'z'), anneau(cr, 0, 0, z, R * 0.62, 0.026, 'z')); for (let k = 0; k < n; k++) { const a = k / n * 6.283, d = V(Math.sin(a), Math.cos(a), 0), b = (k + 0.5) / n * 6.283, c = (k + 1) / n * 6.283; rotor.add(rondin(cr, V(0, 0, z), V(d.x * R, d.y * R, z), 0.027, null, 10), rondin(bl, V(d.x * R * 0.62, d.y * R * 0.62, z), V(Math.sin(b) * R, Math.cos(b) * R, z), 0.016, null, 8), rondin(bl, V(Math.sin(c) * R * 0.62, Math.cos(c) * R * 0.62, z), V(Math.sin(b) * R, Math.cos(b) * R, z), 0.016, null, 8)); } for (let k = 0; k < 24; k++) rotor.add(E(am, Math.sin(k * 0.2618) * R, Math.cos(k * 0.2618) * R, z + Math.sign(z) * 0.055, 0.032)); }
  rotor.add(pose(cyl(bl, 0, -0.6, 0, 0.09, 1.2, 0.09, 24), 0, 0, 0, Math.PI / 2)); for (const s of [-1, 1]) { rotor.add(pose(cyl(co, 0, -0.03, 0, 0.27, 0.06, 0.25, 32), 0, 0, s * 0.43, Math.PI / 2), E(or, 0, 0, s * 0.64, 0.1, 0.1, 0.05)); for (let i = 0; i < 5; i++) rotor.add(pose(E(cr, 0, 0, 0, 0.045, 0.1, 0.02), Math.sin(i * 1.257) * 0.12, Math.cos(i * 1.257) * 0.12, s * 0.47, 0, 0, -i * 1.257)); }
  const C = [0xe8776a, 0x5fb3a6, 0xf0b94a, 0x7d9bd6];
  for (let k = 0; k < n; k++) { const a = k / n * 6.283, p = new THREE.Group(), m = M(C[k % 4], 0.62), f = M(new THREE.Color(C[k % 4]).multiplyScalar(0.78).getHex(), 0.65); p.name = 'nacelle'; p.position.set(Math.sin(a) * R, Math.cos(a) * R, 0); p.add(pose(cyl(or, 0, -0.44, 0, 0.022, 0.88, 0.022, 10), 0, 0, 0, Math.PI / 2));
    p.add(tour(m, [[0.12, -0.93], [0.24, -0.91], [0.31, -0.82], [0.325, -0.62], [0.335, -0.6], [0.31, -0.59], [0.295, -0.62], [0.28, -0.8], [0, -0.83]], 32), anneau(cr, 0, -0.6, 0, 0.322, 0.022), anneau(f, 0, -0.79, 0, 0.316, 0.014), tour(cr, [[0, -0.75], [0.24, -0.75], [0.27, -0.735], [0.24, -0.715], [0, -0.71]], 28)); for (let i = 0; i < 8; i++) { const b = i * 0.7854 + 0.39; p.add(E(cr, Math.sin(b) * 0.325, -0.7, Math.cos(b) * 0.325, 0.03, 0.03, 0.03)); } for (const s of [-1, 1]) p.add(rondin(or, V(s * 0.31, -0.6, 0), V(s * 0.3, 0.27, 0), 0.015, null, 8)); p.add(rondin(or, V(-0.27, 0.0, 0), V(0.27, 0.0, 0), 0.015, null, 8));
    for (let i = 0; i < 10; i++) p.add(nappe(TOILE(i % 2 ? 0xfff1d6 : C[k % 4]), (u, v) => { const b = (i + u) * 0.6283, r = 0.36 * v; return V(Math.sin(b) * r, 0.36 - 0.13 * Math.pow(v, 1.4) - (v > 0.99 ? 0.02 + 0.035 * Math.sin(Math.PI * u) : 0), Math.cos(b) * r); }, 6, 6)); p.add(E(or, 0, 0.375, 0, 0.03)); p.userData = { siege: V(0, -0.71, 0) }; fini(p); rotor.add(p); cars.push(p); }
  fini(rotor); fini(g); (g as any).cars22 = cars; (g as any).tick22 = (a: number) => { rotor.rotation.z = a; for (const p of cars) p.rotation.z = -a; }; return g;
}

/** id de l'objet → nouveau modèle */
export const LOISIRS: Record<string, () => THREE.Object3D> = {
  o_cloture: clotureRustique, g_cloture_campagne: cloturePiquets, o_rondin26: clotureRondins, o_corde26: () => clotureCorde(2), g_corde: () => clotureCorde(1), g_grille_volutes: () => grille(true), g_grille_fer: () => grille(false), g_treillis: treillis,
  g_tente_bleue: () => tenteCanadienne(0x4f86c0, 0xf4ead2, 0xe8a03c), g_tente_verte: () => tenteDome(0x5f9c58, 0x8abf6e, 0xfaf0d8), g_tabouret_bois: () => tabouret(false), g_tabouret_clair: () => tabouret(true),
  g_pont_zen: () => pont(false), g_pont_fer: () => pont(true), o_snack: distributeur, o_manege: carrousel, o_roue22: grandeRoue,
};
