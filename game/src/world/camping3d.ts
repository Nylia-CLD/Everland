// Camping (22/12) : chalet de rondins de la réception, arche d'entrée et clôture de corde.
import * as THREE from 'three';
import { M, bakeStatic, box, cyl, rbox } from './props';
import { GLASS, flowerRow, shrub, sign, windowPane } from './deco';
import { wallMat } from './house2';
import { hingeDoor } from './portes';

const jit = (n: number) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
/** rondin couché ou debout entre deux points, avec ses deux bouts sciés plus clairs */
export function rondin(m: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r: number, bouts: THREE.Material | null = M(0xe3bd88, 0.85), seg = 12) {
  const g = new THREE.Group(), d = b.clone().sub(a), L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const c = cyl(m, 0, 0, 0, r, L, r, seg); g.add(c); if (bouts) for (const y of [-0.004, L - 0.008]) g.add(cyl(bouts, 0, y, 0, r * 0.84, 0.012, r * 0.84, seg));
  g.position.copy(a); g.quaternion.copy(q); return g;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** lanterne de fer : la vitre partage la matière des fenêtres, elle s'allume donc toute seule le soir */
export function lanterne(x: number, y: number, z: number, k = 1) {
  const g = new THREE.Group(), fer = M(0x2f2a28, 0.55); g.add(box(M(0xffe6b0, 0.6), 0, 0, 0, 0.085 * k, 0.17 * k, 0.085 * k), box(GLASS, 0, 0, 0, 0.13 * k, 0.2 * k, 0.13 * k), box(fer, 0, -0.115 * k, 0, 0.17 * k, 0.03 * k, 0.17 * k));
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(box(fer, a * 0.066 * k, 0, b * 0.066 * k, 0.018 * k, 0.21 * k, 0.018 * k));
  const t = cyl(fer, 0, 0.1 * k, 0, 0.135 * k, 0.085 * k, 0.03 * k, 4); t.rotation.y = Math.PI / 4; g.add(t, cyl(fer, 0, 0.18 * k, 0, 0.012 * k, 0.07 * k, 0.012 * k, 6)); g.position.set(x, y, z); return g;
}
/** pan de bardeaux : rangées qui se recouvrent, chaque planchette légèrement différente. `pente` : du faîte (0,0) vers +x */
function bardeaux(L: number, D: number, cols: number[], seed: number) {
  const g = new THREE.Group(), rows = Math.round(L / 0.27), n = Math.round(D / 0.31); g.add(box(M(0x5b3a26, 0.85, { userData: { abri: true } }), L / 2, -0.05, 0, L, 0.07, D - 0.06));
  for (let r = 0; r < rows; r++) for (let k = 0; k < n + (r % 2); k++) { const s = seed + r * 31 + k * 7, w = D / n, z0 = -D / 2 + (k - (r % 2) * 0.5) * w, a = Math.max(-D / 2, z0), b = Math.min(D / 2, z0 + w); if (b - a < 0.04) continue;
    const o = box(M(cols[Math.floor(jit(s) * cols.length)], 0.85), (r + 0.62) * (L / rows), 0.03 + 0.012 * jit(s + 2), (a + b) / 2, L / rows * 1.42, 0.05, b - a - 0.018); o.rotation.z = 0.12 + 0.03 * (jit(s + 5) - 0.5); g.add(o); }
  return g;
}
/** réception du camping : chalet de rondins, pignon sur l'entrée, auvent, cheminée de pierre ; fini sur ses quatre faces */
export function receptionCamping() {
  const g = new THREE.Group(), I = (c: number, k = 0.8) => M(c, k, { userData: { abri: true } }), W = 3.9, D = 3.1, H = 2.05, F = 1.35, B = F - D, y0 = 0.24, r = 0.13;
  const bois = [I(0xa9693c, 0.8), I(0xb57344, 0.8), I(0x9e6138, 0.8)], sombre = I(0x6b4229, 0.8), clair = I(0xe3bd88, 0.85), volet = I(0x4f7d56, 0.75), lame = I(0x3f6746, 0.75), planche = I(0xc98f58, 0.8), fer = I(0x2f2a28, 0.55), pierre = (w: number, h: number) => wallMat('pierre', 0xcfc4b2, w, h);
  g.add(box(pierre(W + 0.5, 0.3), 0, y0 / 2, (F + B) / 2, W + 0.44, y0, D + 0.44), box(I(0xb9ae9d, 0.9), 0, 0.09, F + 0.62, W + 0.44, 0.18, 0.82));
  for (let k = 0; k < 12; k++) g.add(box(k % 2 ? planche : I(0xbf8550, 0.8), -W / 2 - 0.2 + (k + 0.5) * (W + 0.4) / 12, 0.2, F + 0.62, (W + 0.4) / 12 - 0.015, 0.05, 0.86));   // plancher de l'auvent
  g.add(box(I(0x7d4d2f, 0.85), 0, y0 + H / 2, (F + B) / 2, W - 0.08, H, D - 0.08));
  // murs : rondins empilés qui se croisent aux angles
  const n = 8, dy = H / n; for (let k = 0; k < n; k++) { const y = y0 + dy * (k + 0.5), e = 0.2; const m = bois[k % 3], m2 = bois[(k + 1) % 3];
    for (const z of [F, B]) g.add(rondin(m, V(-W / 2 - e, y, z), V(W / 2 + e, y, z), r, clair)); for (const x of [-1, 1]) g.add(rondin(m2, V(x * W / 2, y + dy * 0.48, B - e), V(x * W / 2, y + dy * 0.48, F + e), r, clair)); }
  // charpente et pignons à lames verticales
  const pk = 1.55, yT = y0 + H + 0.08, a = Math.atan2(pk, W / 2), over = 0.42, L = Math.hypot(pk, W / 2) + over;
  for (const s of [1, -1]) { const z = s > 0 ? F + 0.02 : B - 0.02; const nl = 16; for (let k = 0; k < nl; k++) { const w = W / nl, x = -W / 2 + (k + 0.5) * w, h = pk * (1 - Math.abs(x) / (W / 2)) + 0.04; if (h > 0.05) g.add(box(k % 2 ? planche : I(0xbf8550, 0.8), x, yT + h / 2, z, w - 0.012, h, 0.1)); }
    g.add(rondin(sombre, V(-W / 2 - 0.04, yT - 0.05, z + s * 0.05), V(W / 2 + 0.04, yT - 0.05, z + s * 0.05), 0.1, clair)); }
  const zF = F + 1.12, zB = B - 0.35, DT = zF - zB;
  for (const s of [-1, 1]) { const p = bardeaux(L, DT, [0x55794c, 0x5f8454, 0x4c6e45, 0x688c58], s * 40 + 90); p.position.set(0, yT + pk + 0.12, (zF + zB) / 2); p.rotation.y = s > 0 ? 0 : Math.PI; const q = new THREE.Group(); q.add(p); p.rotation.set(0, 0, 0); q.position.copy(p.position); p.position.set(0, 0, 0); p.rotation.z = -a; if (s < 0) q.rotation.y = Math.PI; g.add(q);
    for (const z of [zF, zB]) { const f = box(sombre, 0, 0, 0, L + 0.04, 0.2, 0.09); f.position.set(s * Math.cos(a) * L / 2, yT + pk + 0.08 - Math.sin(a) * L / 2, z); f.rotation.z = -s * a; g.add(f); } }
  g.add(rondin(sombre, V(0, yT + pk + 0.17, zB - 0.12), V(0, yT + pk + 0.17, zF + 0.12), 0.1, clair));
  // auvent : deux gros poteaux, jambes de force, traverse et enseigne suspendue
  for (const s of [-1, 1]) { const x = s * 1.72, z = F + 0.88; g.add(rondin(bois[1], V(x, 0.2, z), V(x, yT, z), 0.115, null), box(pierre(0.4, 0.3), x, 0.3, z, 0.36, 0.26, 0.36), rondin(sombre, V(x, yT - 0.42, z), V(x - s * 0.44, yT - 0.06, z), 0.05, null), rondin(sombre, V(x, yT + 0.05, F), V(x, yT + 0.05, z + 0.24), 0.085, clair)); g.add(lanterne(s * 0.78, y0 + 1.5, F + 0.24, 1.15), box(fer, s * 0.78, y0 + 1.71, F + 0.18, 0.025, 0.025, 0.14)); }
  g.add(rondin(bois[0], V(-1.95, yT - 0.02, F + 0.88), V(1.95, yT - 0.02, F + 0.88), 0.11, clair));
  const ens = new THREE.Group(); ens.add(rbox(sombre, 0, -0.24, 0, 1.62, 0.44, 0.07, 0.03)); const tx = sign('Réception', 1.46); tx.position.z = 0.062; tx.position.y = -0.02; ens.add(tx); for (const s of [-1, 1]) ens.add(cyl(I(0xd9bf8c, 0.9), s * 0.6, 0.18, 0, 0.016, 0.26, 0.016, 6)); ens.position.set(0, yT + 0.42, F + 0.98); ens.scale.setScalar(0.92); g.add(ens);   // au-dessus de la traverse : plus bas, le panneau de l'arche la cachait
  // fenêtre ronde du pignon et pagaies croisées
  const oy = yT + 0.62; const ro = cyl(sombre, 0, 0, 0, 0.36, 0.08, 0.36, 28); ro.rotation.x = Math.PI / 2; ro.position.set(0, oy, F + 0.09); const fo = cyl(I(0x4a6a80, 0.9), 0, 0, 0, 0.29, 0.02, 0.29, 28); fo.rotation.x = Math.PI / 2; fo.position.set(0, oy, F + 0.125); const vi = new THREE.Mesh(new THREE.CircleGeometry(0.29, 28), GLASS); vi.position.set(0, oy, F + 0.145); g.add(ro, fo, vi, box(sombre, 0, oy, F + 0.15, 0.04, 0.58, 0.03), box(sombre, 0, oy, F + 0.157, 0.58, 0.04, 0.03));
  // porte de planches à pentures, imposte vitrée, marche et paillasson
  const zd = F + r; g.add(box(sombre, 0, y0 + 0.86, zd - 0.02, 1.12, 1.74, 0.12)); g.add(box(I(0x3f6746, 0.75), 0, y0 + 0.8, zd + 0.032, 0.9, 1.56, 0.02)); for (let k = 0; k < 5; k++) g.add(box(k % 2 ? I(0x4f7d56, 0.75) : I(0x588760, 0.75), -0.36 + k * 0.18, y0 + 0.8, zd + 0.045, 0.17, 1.56, 0.06));
  for (const y of [0.35, 1.02]) g.add(box(fer, -0.12, y0 + y, zd + 0.082, 0.62, 0.055, 0.02)); const po = windowPane(0.42, 0.34, 0x6b4229); for (const c of [...po.children]) { c.position.add(V(0, y0 + 1.32, zd + 0.05)); g.add(c); } const bt = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), I(0xe0b050, 0.35)); bt.position.set(0.32, y0 + 0.74, zd + 0.11); g.add(bt);
  { const p = hingeDoor(g, { x0: -0.47, x1: 0.47, y0: y0, y1: y0 + 1.62, zMin: zd + 0.01, zBack: zd + 0.043, hinge: 'g' }); if (p) bakeStatic(p); }   // la porte s'ouvre vraiment (portes.ts)
  g.add(rbox(I(0xc3b8a6, 0.9), 0, 0, F + 1.2, 1.5, 0.11, 0.42, 0.04), box(I(0xc79a5c, 0.95), 0, 0.235, F + 0.62, 0.86, 0.025, 0.46), box(I(0x55794c, 0.95), 0, 0.243, F + 0.62, 0.7, 0.025, 0.32));
  // fenêtres à volets et jardinières sur les quatre faces
  const fen = (x: number, z: number, ry: number, seed: number) => { const w = new THREE.Group(); const p = windowPane(0.62, 0.72, 0x6b4229); p.position.set(0, y0 + 1.16, r); w.add(box(sombre, 0, y0 + 1.16, r - 0.05, 0.84, 0.94, 0.16), p);
    for (const e of [-1, 1]) { w.add(box(volet, e * 0.56, y0 + 1.16, r + 0.03, 0.27, 0.84, 0.05)); for (let q = 0; q < 4; q++) w.add(box(lame, e * 0.56, y0 + 0.88 + q * 0.19, r + 0.06, 0.21, 0.03, 0.02)); }
    w.add(rbox(sombre, 0, y0 + 0.52, r + 0.14, 0.86, 0.16, 0.22, 0.03), flowerRow(-0.32, 0.32, y0 + 0.68, r + 0.14, 5, seed, [0xff8ab4, 0xffd23a, 0xfbf8f0, 0xe2574c], 0.36)); w.position.set(x, 0, z); w.rotation.y = ry; g.add(w); };
  fen(-1.3, F, 0, 3); fen(1.3, F, 0, 8); for (const z of [F - 0.85, B + 0.85]) { fen(W / 2, z, Math.PI / 2, 11 + z); fen(-W / 2, z, -Math.PI / 2, 17 + z); } fen(-0.95, B, Math.PI, 23);
  // cheminée de pierre adossée au mur arrière
  const cx = 0.85, cz = B - 0.3; g.add(box(pierre(0.95, 1.6), cx, 0.8, cz, 0.95, 1.6, 0.5), box(pierre(0.62, 2.9), cx, 2.75, cz, 0.62, 2.7, 0.42), box(M(0xa89c8a, 0.9), cx, 4.12, cz, 0.76, 0.12, 0.56)); for (const e of [-1, 1]) g.add(cyl(M(0xb8683e, 0.85), cx + e * 0.15, 4.17, cz, 0.1, 0.2, 0.085, 12));
  // canoë posé debout contre le mur, pagaies, bûches, tonneau
  const can = new THREE.Group(); const cg = new THREE.SphereGeometry(1, 20, 16, 0, Math.PI); const co = new THREE.Mesh(cg, M(0xd9573f, 0.6, { side: THREE.DoubleSide })); co.scale.set(0.3, 1.02, 0.24); co.castShadow = true; const lis = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 40), clair); lis.scale.set(0.3, 1.02, 0.6); can.add(co, lis, box(clair, 0, 0.35, 0, 0.5, 0.06, 0.03), box(clair, 0, -0.35, 0, 0.5, 0.06, 0.03)); can.rotation.y = Math.PI / 2; can.position.set(W / 2 + 0.24, y0 + 0.86, (F + B) / 2); g.add(can);
  for (let row = 0; row < 3; row++) for (let q = 0; q < 6 - row; q++) { const z = (F + B) / 2 + (q - (5 - row) / 2) * 0.19, y = 0.1 + row * 0.165; g.add(rondin(bois[(q + row) % 3], V(-W / 2 - 0.62, y, z), V(-W / 2 - 0.2, y, z), 0.09, clair, 10)); }
  g.add(cyl(bois[0], -1.95, 0.22, F + 0.42, 0.19, 0.5, 0.19, 16)); for (const y of [0.3, 0.6]) g.add(cyl(fer, -1.95, y, F + 0.42, 0.2, 0.04, 0.2, 16));
  g.add(shrub(-2.2, 0, F + 1.0, 0.5, 5), shrub(2.2, 0, F + 1.0, 0.5, 9));
  return g;
}

/** piquet de clôture : pied noueux, tête taillée claire, tours de corde */
export function piquet(wood: THREE.Material, rope: THREE.Material, x: number, y: number, z: number, noeuds: number[], n: number) {
  const g = new THREE.Group(); const c = cyl(wood, 0, -0.25, 0, 0.088, 1.03, 0.07, 10); const t = cyl(M(0xe3bd88, 0.85), 0, 0.775, 0, 0.07, 0.03, 0.045, 10); g.add(c, t);
  for (const h of noeuds) for (const e of [-0.018, 0.018]) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.017, 6, 14), rope); o.rotation.x = Math.PI / 2; o.position.y = h + e; g.add(o); }
  g.position.set(x, y, z); g.rotation.set((jit(n) - 0.5) * 0.07, jit(n + 1) * 6, (jit(n + 2) - 0.5) * 0.07); return g;
}
/** arche d'entrée : gros rondins, petit toit de bardeaux, enseigne suspendue, guirlande de lampions */
export function archeCamping(wood: THREE.Material, dark: THREE.Material, rope: THREE.Material) {
  const g = new THREE.Group(), X = 1.3, H = 2.5;
  for (const s of [-1, 1]) { g.add(rondin(wood, V(s * X, -0.25, 0), V(s * X, H, 0), 0.12, null), rondin(dark, V(s * X, H - 0.55, 0), V(s * (X - 0.5), H - 0.04, 0), 0.055, null)); for (let k = 0; k < 4; k++) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.022, 6, 16), rope); o.rotation.x = Math.PI / 2; o.position.set(s * X, H - 0.62 - k * 0.04, 0); g.add(o); }
    g.add(box(M(0x2f2a28, 0.55), s * X, 1.93, 0.16, 0.03, 0.03, 0.2)); const l = lanterne(s * X, 1.72, 0.24, 1.25); l.traverse((o) => { if ((o as THREE.Mesh).material === GLASS) o.name = 'lamp_camp'; }); g.add(l); }
  g.add(rondin(wood, V(-X - 0.4, H, 0), V(X + 0.4, H, 0), 0.11));
  for (const s of [-1, 1]) { const b = bardeaux(0.5, 3.7, [0x55794c, 0x5f8454, 0x4c6e45, 0x688c58], 300 + s); const q = new THREE.Group(); b.rotation.z = -0.55; q.add(b); q.rotation.y = -s * Math.PI / 2; q.position.set(0, H + 0.36, 0); g.add(q); }
  g.add(rondin(dark, V(-1.92, H + 0.41, 0), V(1.92, H + 0.41, 0), 0.055));
  const e = new THREE.Group(); e.add(rbox(dark, 0, -0.26, 0, 1.7, 0.46, 0.07, 0.03)); for (const s of [1, -1]) { const t = sign('Camping', 1.52); t.position.set(0, -0.025, s * 0.062); if (s < 0) t.rotation.y = Math.PI; e.add(t); } for (const s of [-1, 1]) e.add(cyl(rope, s * 0.62, 0.18, 0, 0.018, 0.2, 0.018, 6)); e.position.set(0, H - 0.42, 0); g.add(e);
  return g;
}
