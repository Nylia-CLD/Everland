// Maisons des habitants : chacune raconte son habitant (murs, toit, porte, fenêtre du pignon, objets autour de la porte).
// La base commune reste maison26() dans deco.ts. Repère : façade en +z (mur à 1,2 m), sol à y = 0, porte entre x = -0,55 et 0,55.
import * as THREE from 'three';
import { M, sph, box, rbox, cyl } from './props';
import { natureBush, flowerClump } from './nature';
import { mailbox } from './deco';

export type Lucarne = 'arc' | 'rond' | 'coeur' | 'losange';
export interface LookMaison {
  /** 0 briques, 1 bois, 2 pierre, 3 crépi */ mur: 0 | 1 | 2 | 3;
  teinte: number; toit: number; bois: number; lisere: number; porte: number; volets: number; fleurs: number[];
  /** hauteur du pignon (m) */ pignon: number; lucarne: Lucarne; details: (g: THREE.Group) => void;
}

function forme(k: Lucarne, r: number) {
  const s = new THREE.Shape();
  if (k === 'coeur') { s.moveTo(0, -r); s.bezierCurveTo(-r * 0.5, -r * 0.5, -r * 1.15, -r * 0.05, -r * 1.05, r * 0.45); s.bezierCurveTo(-r * 0.95, r * 1.0, -r * 0.2, r * 1.0, 0, r * 0.45); s.bezierCurveTo(r * 0.2, r * 1.0, r * 0.95, r * 1.0, r * 1.05, r * 0.45); s.bezierCurveTo(r * 1.15, -r * 0.05, r * 0.5, -r * 0.5, 0, -r); }
  else if (k === 'losange') { s.moveTo(0, -r * 1.15); s.lineTo(r * 1.15, 0); s.lineTo(0, r * 1.15); s.lineTo(-r * 1.15, 0); s.closePath(); }
  else s.absarc(0, 0, r, 0, Math.PI * 2, false);
  return s;
}
const plaque = (g: THREE.Object3D, s: THREE.Shape, m: THREE.Material, x: number, y: number, z: number, e = 0.04) => { const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: e, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 2, curveSegments: 16 }), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
/** fenêtre du pignon */
export function lucarne(g: THREE.Object3D, k: Lucarne, y: number, z: number, bois: THREE.Material, vitre: THREE.Material) {
  plaque(g, forme(k, 0.29), bois, 0, y, z); plaque(g, forme(k, 0.225), vitre, 0, y, z + 0.05);
  if (k !== 'coeur') { g.add(box(bois, 0, y, z + 0.108, 0.032, k === 'losange' ? 0.5 : 0.45, 0.03)); g.add(box(bois, 0, y, z + 0.106, k === 'losange' ? 0.5 : 0.45, 0.032, 0.034)); }
}

/** cylindre entre deux points */
function tige(g: THREE.Object3D, m: THREE.Material, a: [number, number, number], b: [number, number, number], r: number, r2 = r) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, d.length(), 10), m);
  o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); o.castShadow = o.receiveShadow = true; g.add(o); return o;
}
const anneau = (g: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number, r: number, e: number) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, e, 10, 28), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
/** place de la boîte aux lettres (aussi utilisée pour la collision dans island.ts) */
export const BOITE = { x: 1.72, z: 1.62, r: 0.15 };
const boite = (g: THREE.Object3D, toit: number) => { const b = mailbox(toit, BOITE.x, BOITE.z); b.scale.setScalar(0.86); g.add(b); };
const fleur = (g: THREE.Object3D, col: number, x: number, y: number, z: number, sc: number, seed: number, esp = 'rose') => { const f = flowerClump(col, seed, esp); f.scale.multiplyScalar(sc); f.position.set(x, y, z); f.rotation.y = seed; g.add(f); };
/** pot rond en terre cuite */
const pot = (g: THREE.Object3D, col: number, x: number, z: number, r = 0.15, h = 0.24) => { g.add(cyl(M(col, 0.85), x, 0, z, r * 0.74, h, r, 20)); g.add(cyl(M(col, 0.8), x, h - 0.05, z, r * 1.12, 0.06, r * 1.12, 20)); g.add(cyl(M(0x5a3c28, 1), x, h - 0.02, z, r * 0.98, 0.035, r * 0.98, 20)); };
/** plante qui grimpe : feuillage serré le long d'une ligne, avec des fleurs */
function grimpante(g: THREE.Object3D, pts: [number, number, number][], cols: number[], esp: string, vert = 0x4f9e3a) {
  pts.forEach(([x, y, z], k) => { const b = natureBush(60 + k * 3, undefined, true, vert); b.scale.multiplyScalar(0.3 + 0.05 * (k % 3)); b.scale.z *= 0.6; b.position.set(x, y, z); b.rotation.z = (k % 2 ? 1 : -1) * 0.25; g.add(b); });
  const f = M(cols[0], 0.7), f2 = M(cols[1 % cols.length], 0.7), c = M(0xffe08a, 0.7);
  pts.forEach(([x, y, z], k) => { for (let q = 0; q < 3; q++) { const a = k * 2.1 + q * 2.1, px = x + Math.cos(a) * 0.12, py = y + 0.1 + Math.sin(a) * 0.09, m = q % 2 ? f2 : f; if (esp === 'rose') { g.add(sph(m, px, py, z + 0.12, 0.048, 0.044, 0.036)); g.add(sph(q % 2 ? f : f2, px, py, z + 0.145, 0.026, 0.024, 0.02)); } else { for (let p = 0; p < 5; p++) g.add(sph(m, px + Math.cos(p * 1.257) * 0.034, py + Math.sin(p * 1.257) * 0.034, z + 0.13, 0.024, 0.024, 0.012)); g.add(sph(c, px, py, z + 0.142, 0.017)); } } });
}
/** petit panneau suspendu au-dessus de la porte, à droite : potence en fer + planche */
function enseigne(g: THREE.Object3D, bois: number, dessin: (x: number, y: number, z: number) => void) {
  const fer = M(0x393435), x = -1.02, y = 1.62; g.add(box(fer, x, y + 0.2, 1.36, 0.03, 0.03, 0.34)); tige(g, fer, [x, y, 1.2], [x, y + 0.19, 1.48], 0.011);
  for (const s of [-1, 1]) g.add(box(fer, x + s * 0.0, y + 0.16, 1.43 + s * 0.055, 0.012, 0.07, 0.012));
  const p = cyl(M(bois), 0, -0.02, 0, 0.165, 0.04, 0.165, 28); const h = new THREE.Group(); h.add(p); h.rotation.x = Math.PI / 2; h.position.set(x, y - 0.03, 1.46); g.add(h); anneau(g, M(0xf4dfb4), x, y - 0.03, 1.482, 0.152, 0.014); dessin(x, y - 0.03, 1.487);
}
const lune = () => { const s = new THREE.Shape(); s.absarc(0, 0, 0.1, 0.9, Math.PI * 2 - 0.9, false); s.absarc(0.062, 0, 0.079, Math.PI * 2 - 1.45, 1.45, true); return s; };

export const LOOKS: Record<string, LookMaison> = {
  // panda gourmand : crépi blanc, poutres noires, bambous en pot, rideau de porte, bols
  mochi: { mur: 3, teinte: 0xfffaf0, toit: 0x3f7a58, bois: 0x35302e, lisere: 0xf4ead4, porte: 0xb8473a, volets: 0x4a4644, fleurs: [0xffffff, 0xff9db0, 0xffd9e0], pignon: 0.92, lucarne: 'rond', details(g) {
    const v = M(0x7fb04a, 0.6), v2 = M(0x5f9440, 0.6), f = M(0x6fae48, 0.7);
    for (const s of [-1, 1]) { pot(g, 0x4a6f8c, s * 1.42, 1.62, 0.16, 0.26); for (let k = 0; k < 4; k++) { const x = s * 1.42 + Math.cos(k * 1.7) * 0.07, z = 1.62 + Math.sin(k * 1.7) * 0.07, h = 0.75 + 0.18 * ((k * 3) % 4); for (let q = 0; q * 0.17 < h; q++) { g.add(cyl(q % 2 ? v : v2, x, 0.22 + q * 0.17, z, 0.021, 0.165, 0.021, 10)); g.add(cyl(v2, x, 0.375 + q * 0.17, z, 0.026, 0.014, 0.026, 10)); } for (let q = 0; q < 6; q++) { const a = k + q * 1.9, y = 0.22 + h * (0.55 + q * 0.09), l = sph(f, x + Math.cos(a) * 0.09, y, z + Math.sin(a) * 0.07, 0.095, 0.012, 0.024); l.rotation.set(0, -a, -0.35); g.add(l); } } }
    enseigne(g, 0xfff4e0, (x, y, z) => { const n = M(0x35302e); const b = new THREE.Shape(); b.absarc(0, 0, 0.09, Math.PI, Math.PI * 2, false); b.closePath(); plaque(g, b, M(0xd85a4a), x, y + 0.005, z, 0.01); g.add(sph(M(0xffffff), x, y + 0.015, z + 0.012, 0.078, 0.045, 0.014)); g.add(box(n, x, y - 0.092, z + 0.01, 0.07, 0.016, 0.014)); });
    boite(g, 0x3f7a58);
  } },
  // ourse polaire endormie : planches blanc bleuté, toit bleu nuit, lune, bonnet de neige
  balun: { mur: 1, teinte: 0xc9dbe8, toit: 0x44638f, bois: 0x5f7488, lisere: 0xffffff, porte: 0x5d84b4, volets: 0xf2f6fa, fleurs: [0xb7cff5, 0xffffff, 0xcdb8f0], pignon: 1.12, lucarne: 'rond', details(g) {
    enseigne(g, 0x3a527c, (x, y, z) => { plaque(g, lune(), M(0xffe9a0, 0.6), x - 0.01, y, z, 0.012); for (const [a, b] of [[0.075, 0.05], [0.09, -0.04]]) g.add(sph(M(0xffe9a0), x + a, y + b, z + 0.01, 0.014)); });
    // guirlande de petites étoiles sous le toit
    const fil = M(0x8a98a8), et = M(0xffe7a6, 0.5, { emissive: 0xffc860, emissiveIntensity: 0.35 }); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const t0 = k / 5, t1 = (k + 1) / 5, y = (t: number) => 2.62 - 0.78 * t - 0.05 * Math.sin(t * Math.PI * 5) ** 2, a: any = [s * (0.12 + 1.12 * t0), y(t0) , 1.27], b: any = [s * (0.12 + 1.12 * t1), y(t1), 1.27]; tige(g, fil, a, b, 0.006); const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), et); e.position.set(b[0], b[1] - 0.06, 1.28); g.add(e); }
    // coussin et couverture roulée à côté de la porte
    g.add(rbox(M(0x9b7b5c), 1.36, 0, 1.62, 0.42, 0.13, 0.32, 0.03)); g.add(rbox(M(0xf4f6fb), 1.36, 0.12, 1.62, 0.38, 0.13, 0.28, 0.06)); g.add(rbox(M(0x7f9fd0), 1.36, 0.23, 1.62, 0.3, 0.1, 0.22, 0.045));
    boite(g, 0x44638f);
  } },
  // renard farceur : briques rousses, tas de bûches, tonneau, queue de renard en girouette
  caramel: { mur: 0, teinte: 0xe39a6c, toit: 0xb4502e, bois: 0x5a3524, lisere: 0xffe2ae, porte: 0x3f7d78, volets: 0x3f7d78, fleurs: [0xff8a3a, 0xffc04a, 0xfff0c0], pignon: 1.2, lucarne: 'arc', details(g) {
    const ec = M(0x7a5236, 0.9), co = M(0xe6c08c, 0.85), ce = M(0xc79a62, 0.85); [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1], [1, 2]].forEach(([a, b]) => { const x = -1.62 + a * 0.17, y = 0.09 + b * 0.15; const l = new THREE.Group(); l.add(cyl(ec, 0, -0.2, 0, 0.085, 0.4, 0.085, 14)); l.add(cyl(co, 0, 0.196, 0, 0.074, 0.01, 0.074, 14)); l.add(cyl(ce, 0, 0.2, 0, 0.04, 0.01, 0.04, 12)); l.rotation.x = Math.PI / 2; l.position.set(x, y, 1.6); g.add(l); });
    const to = M(0x9a6a40, 0.8), fe = M(0x4b4a4e, 0.5); g.add(cyl(to, 1.4, 0, 1.6, 0.16, 0.22, 0.2, 18)); g.add(cyl(to, 1.4, 0.22, 1.6, 0.2, 0.22, 0.16, 18)); for (const y of [0.07, 0.34]) g.add(cyl(fe, 1.4, y, 1.6, 0.188, 0.035, 0.188, 18)); for (let k = 0; k < 6; k++) g.add(sph(M([0xe8523a, 0xf0a030][k % 2]), 1.4 + Math.cos(k * 1.05) * 0.08, 0.46, 1.6 + Math.sin(k * 1.05) * 0.08, 0.055));
    enseigne(g, 0x8a5a36, (x, y, z) => { const o = M(0xf08a3c), b = M(0xfff6e8), n = M(0x35241c); const t = new THREE.Shape(); t.moveTo(-0.1, 0.1); t.lineTo(-0.04, 0.045); t.lineTo(0.04, 0.045); t.lineTo(0.1, 0.1); t.lineTo(0.092, -0.01); t.lineTo(0, -0.1); t.lineTo(-0.092, -0.01); t.closePath(); plaque(g, t, o, x, y, z, 0.008); for (const s of [-1, 1]) { g.add(sph(b, x + s * 0.044, y - 0.028, z + 0.018, 0.03, 0.024, 0.008)); g.add(sph(n, x + s * 0.035, y + 0.012, z + 0.024, 0.011)); } g.add(sph(n, x, y - 0.084, z + 0.024, 0.015)); });
    boite(g, 0xb4502e);
  } },
  // lapine pétillante : crépi rose, cœur au pignon, bac à carottes
  praline: { mur: 3, teinte: 0xffd3d6, toit: 0xd4607e, bois: 0x9a5a50, lisere: 0xfffaf2, porte: 0xf08aa0, volets: 0xfffaf2, fleurs: [0xff7f9f, 0xffffff, 0xffc4d2], pignon: 1.12, lucarne: 'coeur', details(g) {
    const bo = M(0xc58d5c), te = M(0x5a3c28, 1), ca = M(0xff8a3a, 0.7), fa = M(0x5fae4a, 0.7); g.add(rbox(bo, -1.4, 0, 1.62, 0.56, 0.2, 0.32, 0.03)); g.add(box(te, -1.4, 0.2, 1.62, 0.48, 0.02, 0.24));
    for (let k = 0; k < 4; k++) { const x = -1.58 + k * 0.12, z = 1.62 + (k % 2 ? 0.05 : -0.05); g.add(cyl(ca, x, 0.18, z, 0.04, 0.09, 0.046, 12)); for (let q = 0; q < 5; q++) tige(g, fa, [x, 0.26, z], [x + Math.cos(q * 1.25) * 0.06, 0.44 + 0.02 * (q % 3), z + Math.sin(q * 1.25) * 0.05], 0.009, 0.014); }
    // petit moulin à vent dans un pot
    pot(g, 0xffffff, 1.4, 1.62, 0.14, 0.22); tige(g, M(0xffffff), [1.4, 0.2, 1.62], [1.4, 0.78, 1.62], 0.012); [0xff7f9f, 0xffd45a, 0x7fc8e8, 0x9ad07a].forEach((c, k) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.16, 0.0); s.lineTo(0.08, 0.1); s.closePath(); const p = plaque(g, s, M(c, 0.6), 1.4, 0.78, 1.64, 0.008); p.rotation.z = k * Math.PI / 2 + 0.3; }); g.add(sph(M(0xffe08a), 1.4, 0.78, 1.67, 0.025));
    enseigne(g, 0xfffaf2, (x, y, z) => plaque(g, forme('coeur', 0.088), M(0xf0607e, 0.6), x, y - 0.005, z, 0.014));
    boite(g, 0xd4607e);
  } },
  // hamster intello : pierre, toit vert sauge, longue-vue, livres
  noisette: { mur: 2, teinte: 0xe2d3b8, toit: 0x6f7f4e, bois: 0x6a452c, lisere: 0xf6e6c0, porte: 0x4f7f5c, volets: 0x4f7f5c, fleurs: [0xffd45a, 0xfff3c4, 0xf0a24a], pignon: 1.2, lucarne: 'losange', details(g) {
    const la = M(0xd8a24a, 0.35, { metalness: 0.5 }), cu = M(0x7a4a30, 0.7), bo = M(0x8a5e3c); const c: [number, number, number] = [1.4, 0.66, 1.62]; for (let k = 0; k < 3; k++) tige(g, bo, [c[0] + Math.cos(k * 2.09 + 0.5) * 0.2, 0, c[2] + Math.sin(k * 2.09 + 0.5) * 0.17], c, 0.016); tige(g, cu, [1.24, 0.58, 1.56], [1.5, 0.82, 1.68], 0.05, 0.062); tige(g, la, [1.49, 0.81, 1.675], [1.56, 0.875, 1.707], 0.074); tige(g, la, [1.18, 0.525, 1.532], [1.25, 0.59, 1.565], 0.036); g.add(sph(la, ...c, 0.036));
    let y = 0; [[0xb8503c, 0.36], [0x4a78a8, 0.32], [0xe0b04a, 0.34], [0x6a9a5a, 0.28]].forEach(([col, w], k) => { const l = new THREE.Group(); l.add(rbox(M(col), 0, 0, 0, w, 0.075, 0.25, 0.012)); l.add(box(M(0xfff6e0), 0.012, 0.037, 0.008, w - 0.015, 0.05, 0.252)); l.position.set(-1.4, y, 1.62); l.rotation.y = [0.1, -0.16, 0.22, -0.05][k]; g.add(l); y += 0.076; });
    enseigne(g, 0xf6e6c0, (x, y, z) => { g.add(sph(M(0xb87a40, 0.5), x, y - 0.02, z + 0.012, 0.062, 0.072, 0.022)); g.add(sph(M(0x7a4e2c), x, y + 0.035, z + 0.016, 0.076, 0.036, 0.026)); g.add(cyl(M(0x7a4e2c), x, y + 0.06, z + 0.014, 0.009, 0.035)); });
    boite(g, 0x6f7f4e);
  } },
  // cochonnette romantique : elle rêve d'une maison toute rose, avec des rosiers grimpants
  rosalie: { mur: 1, teinte: 0xf7bcc6, toit: 0xb8587a, bois: 0xfff6ee, lisere: 0xfff6ee, porte: 0xfff0e6, volets: 0xd9788f, fleurs: [0xff6f8f, 0xffd0da, 0xffffff], pignon: 1.28, lucarne: 'coeur', details(g) {
    grimpante(g, [[-1.36, 0.1, 1.27], [-1.4, 0.36, 1.26], [-1.34, 0.62, 1.26], [-1.38, 0.9, 1.26], [-1.3, 1.18, 1.27], [-1.22, 1.42, 1.28], [-0.98, 1.56, 1.29], [-0.72, 1.6, 1.3], [-0.5, 1.64, 1.31], [-0.26, 1.7, 1.31], [0, 1.72, 1.31], [0.26, 1.7, 1.31], [0.5, 1.64, 1.31], [0.7, 1.56, 1.3]], [0xe8486e, 0xffa8bc], 'rose');
    for (const s of [-1, 1]) { pot(g, 0xfff6ee, s * 1.42, 1.64, 0.15, 0.24); for (let k = 0; k < 2; k++) fleur(g, [0xff6f8f, 0xffd0da][k], s * 1.42 + (k - 0.5) * 0.12, 0.22, 1.64, 0.55, 5 + k); }
    boite(g, 0xb8587a);
  } },
  // manchot chic : briques claires, toit ardoise, buis taillés en boule, lanternes dorées
  gaston: { mur: 0, teinte: 0xd8dade, toit: 0x3a4250, bois: 0x2c3038, lisere: 0xffffff, porte: 0x3a5690, volets: 0x3a5690, fleurs: [0xffffff, 0xffd45a, 0xf4f4ff], pignon: 1.3, lucarne: 'rond', details(g) {
    const bl = M(0xf4f2ec, 0.7), ve = 0x3f7d3a; for (const s of [-1, 1]) { g.add(rbox(bl, s * 1.4, 0, 1.62, 0.3, 0.27, 0.3, 0.03)); g.add(rbox(bl, s * 1.4, 0.24, 1.62, 0.34, 0.05, 0.34, 0.02)); g.add(cyl(M(0x6a4a34), s * 1.4, 0.28, 1.62, 0.02, 0.5)); [[0.4, 0.34], [0.78, 0.25]].forEach(([y, k], q) => { const b = natureBush(20 + q, undefined, true, ve); b.scale.multiplyScalar(k * 1.5); b.position.set(s * 1.4, y - 0.13, 1.62); g.add(b); }); }
    enseigne(g, 0x23283a, (x, y, z) => { const o = M(0xf0c25a, 0.4); for (const s of [-1, 1]) { const t = new THREE.Shape(); t.moveTo(0, 0); t.lineTo(s * 0.1, 0.055); t.lineTo(s * 0.1, -0.055); t.closePath(); plaque(g, t, o, x, y, z, 0.012); } g.add(sph(o, x, y, z + 0.016, 0.026)); });
    boite(g, 0x3a4250);
  } },
  // tortue sage : pierre mousseuse, toit vert, galets empilés, lanterne de jardin
  pistache: { mur: 2, teinte: 0xcfd6b4, toit: 0x4f8a5a, bois: 0x5a4a34, lisere: 0xe8e2b8, porte: 0x8a9a4a, volets: 0x7a8f4a, fleurs: [0xc9b2f0, 0xffffff, 0x9ac8f0], pignon: 0.86, lucarne: 'rond', details(g) {
    const P = [0xb8b4a8, 0xa09c92, 0xc8c2b2, 0x9aa090]; [[0.19, 0.085], [0.15, 0.07], [0.115, 0.06], [0.075, 0.045]].reduce((y, [r, h], k) => { g.add(sph(M(P[k], 0.85), -1.4 + 0.012 * (k % 2 ? 1 : -1), y + h, 1.62, r, h, r * 0.88)); return y + h * 1.86; }, 0);
    const pi = M(0xaaa698, 0.9), li = M(0xffdf96, 0.4, { emissive: 0xf9a859, emissiveIntensity: 0.5 }); g.add(cyl(pi, 1.4, 0, 1.62, 0.15, 0.07, 0.13, 6)); g.add(cyl(pi, 1.4, 0.07, 1.62, 0.06, 0.27, 0.05, 12)); g.add(cyl(pi, 1.4, 0.34, 1.62, 0.09, 0.05, 0.14, 6)); g.add(cyl(li, 1.4, 0.39, 1.62, 0.085, 0.13, 0.085, 6)); for (let k = 0; k < 6; k++) g.add(cyl(pi, 1.4 + Math.cos(k * 1.047) * 0.092, 0.39, 1.62 + Math.sin(k * 1.047) * 0.092, 0.014, 0.13, 0.014, 6)); g.add(cyl(pi, 1.4, 0.52, 1.62, 0.2, 0.11, 0.045, 6)); g.add(sph(pi, 1.4, 0.655, 1.62, 0.035));
    enseigne(g, 0x6a5438, (x, y, z) => { g.add(sph(M(0x6fae5a, 0.6), x, y - 0.005, z + 0.01, 0.09, 0.08, 0.026)); const l = M(0x4a7f42); for (let k = 0; k < 6; k++) g.add(sph(l, x + Math.cos(k * 1.047) * 0.053, y - 0.005 + Math.sin(k * 1.047) * 0.047, z + 0.028, 0.019, 0.019, 0.007)); g.add(sph(l, x, y - 0.005, z + 0.034, 0.023, 0.023, 0.007)); });
    boite(g, 0x4f8a5a);
  } },
  // loutre pêcheuse : planches bleu mer, bouée, cannes à pêche, seau
  oscar: { mur: 1, teinte: 0x8fc0cf, toit: 0x2f6f88, bois: 0xf4ead6, lisere: 0xfff6e2, porte: 0xe0694a, volets: 0xfff6e2, fleurs: [0xff8a5a, 0xffffff, 0xffd45a], pignon: 1.0, lucarne: 'rond', details(g) {
    const bl = M(0xfffaf0, 0.6), ro = M(0xe0503c, 0.6), co = M(0xd8b88a, 0.9); for (let k = 0; k < 8; k++) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.047, 10, 8, Math.PI / 4 + 0.02), k % 2 ? ro : bl); o.rotation.z = k * Math.PI / 4; o.position.set(-1.06, 1.56, 1.27); o.castShadow = true; g.add(o); } anneau(g, co, -1.06, 1.56, 1.27, 0.205, 0.009);
    const ca = M(0xa8743c, 0.6), fi = M(0xf4f4f4), no = M(0x3a3a40, 0.5); [[1.34, 0.05], [1.5, -0.03]].forEach(([x, d], k) => { tige(g, ca, [x, 0.02, 1.5], [x + d, 1.62 + k * 0.08, 1.31], 0.021, 0.01); g.add(cyl(M(0x4a3428), x, 0.05, 1.5, 0.028, 0.2)); g.add(sph(no, x, 0.36, 1.5, 0.045, 0.045, 0.03)); tige(g, fi, [x + d, 1.62 + k * 0.08, 1.31], [x + d * 0.5, 0.75, 1.48], 0.003); g.add(sph(ro, x + d * 0.5, 0.74, 1.48, 0.028)); g.add(sph(bl, x + d * 0.5, 0.715, 1.48, 0.026)); });
    const se = M(0x9fb0b8, 0.4, { metalness: 0.4 }); g.add(cyl(se, -1.42, 0, 1.64, 0.12, 0.23, 0.16, 20)); g.add(cyl(M(0x4a9ec4, 0.2), -1.42, 0.2, 1.64, 0.148, 0.02, 0.148, 20)); const q = sph(M(0xf09a5a, 0.5), -1.42, 0.27, 1.64, 0.03, 0.085, 0.05); q.rotation.z = 0.3; g.add(q); g.add(sph(M(0xf09a5a, 0.5), -1.45, 0.365, 1.64, 0.055, 0.025, 0.016));
    boite(g, 0x2f6f88);
  } },
  // grenouille jardinière : planches vert tendre, treillis fleuri, arrosoir
  paquerette: { mur: 1, teinte: 0xc4dc9a, toit: 0xd99a3c, bois: 0x6a7a3a, lisere: 0xfff8e0, porte: 0xf2c84e, volets: 0xfff8e0, fleurs: [0xffffff, 0xffd45a, 0xff9db0], pignon: 1.08, lucarne: 'arc', details(g) {
    const la = M(0xfff8e0, 0.8); for (const x of [1.18, 1.3, 1.42]) g.add(box(la, x, 0.85, 1.245, 0.026, 1.66, 0.024)); for (let k = 0; k < 6; k++) g.add(box(la, 1.3, 0.24 + k * 0.26, 1.26, 0.34, 0.024, 0.02));
    grimpante(g, [[1.4, 0.05, 1.3], [1.24, 0.3, 1.3], [1.4, 0.56, 1.3], [1.24, 0.98, 1.3], [1.36, 1.24, 1.3], [1.26, 1.46, 1.3]], [0xffffff, 0xffe9a0], 'paquerette', 0x5fae3e);
    const ar = M(0x5a9ac0, 0.45); g.add(cyl(ar, -1.42, 0, 1.64, 0.13, 0.22, 0.115, 20)); tige(g, ar, [-1.32, 0.06, 1.64], [-1.14, 0.27, 1.64], 0.026, 0.019); tige(g, ar, [-1.15, 0.258, 1.64], [-1.11, 0.305, 1.64], 0.02, 0.046); const an = anneau(g, ar, -1.44, 0.22, 1.64, 0.1, 0.014); an.scale.y = 1.1;
    enseigne(g, 0x6a9a4a, (x, y, z) => { for (let k = 0; k < 9; k++) { const a = k * 0.698, p = sph(M(0xffffff, 0.7), x + Math.cos(a) * 0.06, y + Math.sin(a) * 0.06, z + 0.01, 0.042, 0.021, 0.009); p.rotation.z = a; g.add(p); } g.add(sph(M(0xffcf4a), x, y, z + 0.016, 0.034, 0.034, 0.018)); });
    boite(g, 0xd99a3c);
  } },
};
