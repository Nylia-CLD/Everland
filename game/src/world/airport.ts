// Aéroport v3 : petit terminal de bord de mer sur pilotis — toit voûté, grande verrière, auvent festonné,
// tour de contrôle en bois, bancs, valises, lampadaires, bouées. Même encombrement que l'ancien (10 × 8).
import * as THREE from 'three';
import { M, sph, box, rbox, cyl, seaplane } from './props';
import { model } from './models';
import { sign, rails, shrub, VITRE, poteau, corde } from './deco';
import { rawModel, hasModel } from './models';
import { plankTex } from './tent';
import { flowerClump } from './nature';
import { hingeDoor } from './portes';

const CREAM = 0xfff6e6, BLUE = 0x3d8fd1, BLUE_D = 0x2a6aa8, CORAL = 0xf0785f, WOOD = 0xb07a4a, WOOD_D = 0x6e4628, GOLD = 0xf6c04a;

/** vitrine : reflet du ciel en haut, salle chaude et plantes en bas ; s'allume la nuit (game.ts updateLight) */
export const VITRINE = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd6a0, emissiveIntensity: 0.18, roughness: 0.15 });
function vitrine() {
  if (VITRINE.map) return VITRINE; const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#8fcfe2'); g.addColorStop(0.42, '#a9d3d6'); g.addColorStop(0.62, '#e2cfa4'); g.addColorStop(1, '#c79a68'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 6; k++) { const X = 45 + k * 84; const h = x.createRadialGradient(X, 92, 2, X, 92, 40); h.addColorStop(0, 'rgba(255,240,190,.95)'); h.addColorStop(1, 'rgba(255,240,190,0)'); x.fillStyle = h; x.fillRect(X - 40, 52, 80, 80); }   // suspensions
  x.fillStyle = 'rgba(92,60,44,.55)'; x.fillRect(196, 178, 120, 60); x.fillStyle = 'rgba(255,236,200,.75)'; x.fillRect(190, 170, 132, 10);   // comptoir
  for (const X of [60, 128, 392, 458]) { x.fillStyle = 'rgba(150,84,58,.6)'; x.fillRect(X - 13, 212, 26, 28); x.fillStyle = 'rgba(66,120,82,.62)'; for (let q = 0; q < 7; q++) { x.beginPath(); x.ellipse(X + (q - 3) * 7, 190 - 9 * Math.cos((q - 3) * 0.6), 6, 24, (q - 3) * 0.28, 0, 7); x.fill(); } }
  x.fillStyle = 'rgba(255,255,255,.2)'; for (const X of [40, 210, 372]) { x.beginPath(); x.moveTo(X, 256); x.lineTo(X + 120, 0); x.lineTo(X + 172, 0); x.lineTo(X + 52, 256); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; VITRINE.map = VITRINE.emissiveMap = t; VITRINE.needsUpdate = true; return VITRINE;
}
/** valise : coins arrondis, sangles, poignée, étiquette, roulettes */
function suitcase(c: number) {
  const g = new THREE.Group(), cu = M(0x6a4630, 0.7), la = M(0xe8c070, 0.35, { metalness: 0.4 }); g.add(rbox(M(c, 0.5), 0, 0.035, 0, 0.44, 0.54, 0.2, 0.07)); for (const x of [-0.12, 0.12]) { g.add(box(cu, x, 0.31, 0, 0.045, 0.55, 0.213)); g.add(box(la, x, 0.4, 0.108, 0.055, 0.035, 0.012)); }
  const p = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.017, 8, 16, Math.PI), cu); p.position.set(0, 0.575, 0); g.add(p); g.add(cyl(M(0xfff4dc), 0.02, 0.2, 0.1, 0.055, 0.012, 0.055, 16)); (g.children[g.children.length - 1] as any).rotation.x = Math.PI / 2; for (const x of [-0.15, 0.15]) for (const z of [-0.06, 0.06]) g.add(sph(M(0x3a3a40), x, 0.028, z, 0.028)); return g;
}
/** lampadaire de quai : lanterne à quatre vitres, comme en ville */
function lamp() {
  const g = new THREE.Group(), f = M(0x2b4a52, 0.5); g.add(cyl(f, 0, 0, 0, 0.13, 0.1, 0.11, 16), cyl(f, 0, 0.1, 0, 0.09, 0.08, 0.05, 16), cyl(f, 0, 0.15, 0, 0.04, 1.75, 0.036, 12), sph(f, 0, 1.2, 0, 0.055, 0.035, 0.055), cyl(f, 0, 1.88, 0, 0.05, 0.07, 0.13, 4), cyl(VITRE, 0, 1.95, 0, 0.11, 0.3, 0.155, 4), cyl(f, 0, 2.25, 0, 0.22, 0.14, 0.03, 4), sph(f, 0, 2.42, 0, 0.035));
  for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2, b = cyl(f, 0, 0, 0, 0.012, 0.32, 0.012, 6); b.position.set(Math.sin(a) * 0.135, 2.1, Math.cos(a) * 0.135); b.rotation.set(Math.cos(a) * 0.15, 0, -Math.sin(a) * 0.15); g.add(b); } g.rotation.y = Math.PI / 4; return g;
}
/** demi-ellipse extrudée (voûte, pignon, verrière) */
function voute(m: THREE.Material, a: number, b: number, prof: number, ep = 0) {
  const s = new THREE.Shape(); s.absellipse(0, 0, a, b, 0, Math.PI, false, 0); if (ep) { const q = new THREE.Path(); s.lineTo(-a + ep, 0); for (let k = 0; k <= 32; k++) { const t = Math.PI * (1 - k / 32); s.lineTo(Math.cos(t) * (a - ep), Math.sin(t) * (b - ep)); } void q; } s.closePath();
  const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: prof, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 32 }), m); o.position.z = -prof / 2; o.castShadow = o.receiveShadow = true; return o;
}

const pane2 = () => M(0x8fd0e4, 0.1, { emissive: 0x5ab0cc, emissiveIntensity: 0.4 });
export function airport3() {
  const g = new THREE.Group(),
    pt = plankTex('#cd965e', '#8d5736', 12);
  pt.repeat.set(2, 2);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(13, 0.18, 10), [
    M(10119744),
    M(10119744),
    new THREE.MeshStandardMaterial({ map: pt, roughness: 0.85 }),
    M(10119744),
    M(10119744),
    M(10119744),
  ]);
  (deck.position.set(0, 0, 1), g.add(deck));
  for (let x = -6.1; x <= 6.1; x += 2.44) for (const z of [-3.7, 5.7]) g.add(cyl(M(WOOD_D, 0.9), x, -3, z, 0.31, 3, 0.32, 12));
  {
    const rg = new THREE.Group();
    ((rg.position.z = 1),
      rails(rg, 13, 10, [
        [-1, -4],
        [1, 1.1],
      ]),
      g.add(rg));
  }
  const T = new THREE.Group();
  (T.position.set(-0.6, 0.09, -1), g.add(T), T.add(rbox(M(0xf4e1b9), 0, 0, 0, 5.4, 2.42, 3.42, 0.13)));
  {
    let teal = M(0x195963),
      ivory = M(0xffedcd),
      pane = M(0x376b79, 0.28, { emissive: 0x345863, emissiveIntensity: 0.3 }),
      wood = M(0x956039);
    // toit voûté : pignon crème, couverture à nervures, larges débords
    const G = new THREE.Group(); G.position.y = 2.4; T.add(G); G.add(voute(ivory, 2.74, 1.2, 3.7), voute(teal, 3.02, 1.42, 4.3, 0.15)); for (let k = -3; k <= 3; k++) { const n = voute(M(0x2a7480), 3.05, 1.45, 0.06, 0.1); n.position.z += k * 0.68; G.add(n); }
    for (const z of [-2.17, 2.17]) { const n = voute(ivory, 3.06, 1.46, 0.08, 0.2); n.position.z += z; G.add(n); }
    for (const d of [-1, 1]) T.add(rbox(teal, d * 2.86, 2.3, 0, 0.3, 0.16, 4.36, 0.05));
    // verrière en éventail au-dessus de l'auvent, rosace à l'arrière
    for (const z of [1.9, -1.9]) { const E = new THREE.Group(); E.position.set(0, 0.16, z); if (z < 0) E.rotation.y = Math.PI; const f = voute(teal, 1.86, 0.93, 0.06); const v = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape().absellipse(0, 0, 1.76, 0.84, 0, Math.PI, false, 0) as any, 32), pane); v.position.z = 0.056; E.add(f, v); for (let k = 1; k < 6; k++) { const a = (k * Math.PI) / 6, L = Math.hypot(Math.cos(a) * 1.76, Math.sin(a) * 0.84), b = box(ivory, 0, 0, 0, L, 0.045, 0.03); b.position.set(Math.cos(a) * 0.88, Math.sin(a) * 0.42, 0.075); b.rotation.z = Math.atan2(Math.sin(a) * 0.84, Math.cos(a) * 1.76); E.add(b); } const c = voute(ivory, 0.52, 0.27, 0.03); c.position.z = 0.075; E.add(c); const c2 = voute(teal, 0.42, 0.19, 0.03); c2.position.z = 0.09; E.add(c2); G.add(E); }
    // grande baie vitrée d'un seul tenant, montants fins
    { const b = new THREE.Mesh(new THREE.PlaneGeometry(3.95, 1.9), vitrine()); b.position.set(0, 1.14, 1.87); T.add(b); T.add(box(teal, 0, 0.12, 1.87, 4.02, 0.2, 0.07), box(teal, 0, 2.1, 1.87, 4.02, 0.08, 0.07)); for (const x of [-1.98, -1.36, 1.36, 1.98]) T.add(box(teal, x, 1.12, 1.88, 0.07, 1.98, 0.07)); for (const d of [-1, 1]) T.add(box(teal, d * 1.36, 1.62, 1.885, 1.25, 0.04, 0.04)); }
    T.add(box(teal, 0, 1, 1.89, 1.44, 2, 0.07));
    // auvent : dalle fine, poteaux, dessous à lattes, spots
    T.add(rbox(ivory, 0, 2.12, 2.36, 4.3, 0.12, 1.2, 0.05), rbox(teal, 0, 2.13, 2.95, 4.36, 0.17, 0.07, 0.03));
    for (let d of [-1, 1]) {
      T.add(box(pane, d * 0.34, 1, 1.94, 0.615, 1.86, 0.04), box(ivory, d * 0.089, 1, 1.98, 0.034, 0.46, 0.05), box(ivory, d * 0.34, 0.2, 1.968, 0.6, 0.24, 0.02), box(ivory, d * 0.34, 1.9, 1.968, 0.6, 0.05, 0.02), cyl(teal, d * 1.98, 0, 2.82, 0.06, 2.12, 0.05, 14), cyl(teal, d * 1.98, 0, 2.82, 0.1, 0.09, 0.085, 14));
      for (let i = 0; i < 4; i++) T.add(rbox(wood, d * (2.12 + i * 0.15), 0.02, 1.89, 0.075, 2.3, 0.1, 0.02));
      for (const x of [0.95, 1.55]) T.add(cyl(VITRE, d * x, 2.095, 2.5, 0.07, 0.03, 0.07, 16));
    }
    for (const d of [-1, 1]) hingeDoor(T, { x0: d < 0 ? -0.655 : 0.025, x1: d < 0 ? -0.025 : 0.655, y0: 0.05, y1: 1.95, zMin: 1.915, zBack: 1.93, hinge: d < 0 ? 'g' : 'd' });   // double porte vitrée qui s'ouvre
    for (let i = 0; i < 17; i++) T.add(box(wood, i * 0.25 - 2, 2.085, 2.34, 0.07, 0.05, 1.05));
    // côtés et arrière : bandeau de fenêtres, soubassement et lattes de bois comme sur la façade
    for (const [yaw, d, w, n] of [[Math.PI, 1.9, 5.4, 4], [Math.PI / 2, 2.8, 3.6, 2], [-Math.PI / 2, 2.8, 3.6, 2]]) {
      const S = new THREE.Group(); S.rotation.y = yaw; T.add(S); S.add(box(teal, 0, 0.2, d, w - 0.1, 0.4, 0.07), box(ivory, 0, 0.43, d + 0.01, w - 0.1, 0.06, 0.09));
      const step = (w - 0.5) / n; for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * step, ww = step - 0.36; S.add(box(pane, x, 1.4, d, ww, 1.2, 0.05)); for (const e of [-1, 0, 1]) S.add(box(ivory, x + e * ww / 2, 1.4, d + 0.02, e ? 0.07 : 0.04, 1.28, 0.07)); for (const y of [0.78, 1.62, 2.02]) S.add(box(ivory, x, y, d + 0.02, ww + 0.07, y === 1.62 ? 0.04 : 0.07, 0.07)); S.add(box(ivory, x, 0.74, d + 0.07, ww + 0.2, 0.05, 0.16)); }
      for (let k = 0; k <= n; k++) for (const e of [-0.09, 0, 0.09]) S.add(box(wood, (k - n / 2) * step + e, 1.4, d + 0.01, 0.05, 1.9, 0.07));
    }
    for (let b of [-5.6, 5.6]) {
      g.add(rbox(teal, b, 0.09, 2.5, 0.75, 0.47, 2, 0.08));
      for (let i = 0; i < 6; i++) {
        let rib = flowerClump([0xffb767, 0xfffcde][i % 2], i);
        rib.position.set(b, 0.54, 1.8 + i * 0.29);
        g.add(rib);
      }
    }
  }
  const sb = new THREE.Group();
  sb.add(rbox(M(WOOD, 0.8), 0, -0.3, 0, 2.3, 0.6, 0.1, 0.05)); for (const x of [-0.85, 0.85]) sb.add(cyl(M(0x195963), x, -0.36, -0.02, 0.03, 0.12, 0.03, 10));
  const sg = sign('Aéroport', 2.1);
  (sg.position.set(0, 0, 0.082), sb.add(sg));
  const prop = new THREE.Group();
  prop.name = 'prop';
  for (let k = 0; k < 3; k++) {
    const m = box(M(CORAL, 0.5), 0, 0.22, 0, 0.09, 0.44, 0.02),
      fb = new THREE.Group();
    (fb.add(m), (fb.rotation.z = (k / 3) * Math.PI * 2), prop.add(fb));
  }
  (prop.add(sph(M(GOLD, 0.3, { metalness: 0.5 }), 0, 0, 0.02, 0.07)),
    prop.position.set(1.45, 0, 0.08),
    sb.add(prop),
    sb.position.set(0, 2.53, 2.9),
    T.add(sb));
  const tw = new THREE.Group();
  (tw.position.set(3.2, 0.09, -2.3), g.add(tw));
  {
    const bo = M(0x8a5a36, 0.8), cl = M(WOOD, 0.8), te = M(0x195963), iv = M(0xffedcd), tr = (a: number[], b: number[], r: number, m: THREE.Material) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); tw.add(o); };
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; const e = (y: number) => 0.52 - 0.05 * y;   // pieds qui se resserrent
    C.forEach(([x, z], k) => { const [X, Z] = C[(k + 1) % 4]; tr([x * e(0), 0, z * e(0)], [x * e(2.9), 2.9, z * e(2.9)], 0.07, bo); for (const [a, b] of [[0.25, 1.45], [1.55, 2.75]]) { tr([x * e(a), a, z * e(a)], [X * e(b), b, Z * e(b)], 0.03, cl); tr([X * e(a), a, Z * e(a)], [x * e(b), b, z * e(b)], 0.03, cl); } tr([x * e(1.5), 1.5, z * e(1.5)], [X * e(1.5), 1.5, Z * e(1.5)], 0.04, bo); });
    // échelle
    for (const x of [-0.14, 0.14]) tr([x, 0, 0.66], [x, 3, 0.5], 0.022, cl); for (let y = 0.25; y < 2.9; y += 0.25) tr([-0.14, y, 0.66 - y * 0.053], [0.14, y, 0.66 - y * 0.053], 0.017, cl);
    // balcon et cabine à huit pans vitrée
    tw.add(cyl(bo, 0, 2.86, 0, 0.6, 0.1, 0.92, 8), cyl(iv, 0, 2.96, 0, 0.95, 0.07, 0.95, 8), cyl(iv, 0, 3.03, 0, 0.6, 0.3, 0.62, 8), cyl(pane2(), 0, 3.33, 0, 0.62, 0.5, 0.7, 8), cyl(te, 0, 3.83, 0, 0.74, 0.07, 0.74, 8), cyl(te, 0, 3.9, 0, 0.92, 0.42, 0.12, 8), cyl(iv, 0, 3.86, 0, 0.94, 0.05, 0.94, 8), cyl(te, 0, 4.3, 0, 0.12, 0.1, 0.09, 12), sph(M(0xff5040, 0.3, { emissive: 0xff4000, emissiveIntensity: 1.2 }), 0, 4.44, 0, 0.07));
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, b = a + Math.PI / 4, s = Math.sin, c = Math.cos; tr([s(a) * 0.62, 3.33, c(a) * 0.62], [s(a) * 0.7, 3.83, c(a) * 0.7], 0.028, iv); tr([s(a) * 0.88, 3.02, c(a) * 0.88], [s(a) * 0.88, 3.4, c(a) * 0.88], 0.022, te); if (k !== 7) for (const y of [3.4, 3.22]) tr([s(a) * 0.88, y, c(a) * 0.88], [s(b) * 0.88, y, c(b) * 0.88], y > 3.3 ? 0.022 : 0.012, te); }
    tr([0.55, 3.9, 0.55], [0.55, 4.72, 0.55], 0.02, iv); tr([-0.3, 4.05, -0.2], [-0.3, 4.75, -0.2], 0.012, te); tr([-0.42, 4.6, -0.2], [-0.18, 4.6, -0.2], 0.01, te);
  }
  const sock = new THREE.Group();
  sock.name = 'sock';
  for (let k = 0; k < 4; k++) {
    const bl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13 - k * 0.022, 0.15 - k * 0.022, 0.16, 10, 1, true),
      M(k % 2 ? 16777215 : 16742970, 0.7, { side: THREE.DoubleSide }),
    );
    ((bl.rotation.z = Math.PI / 2), (bl.position.x = 0.1 + k * 0.16), sock.add(bl));
  }
  (sock.position.set(0.55, 4.5, 0.55), tw.add(sock));
  // bancs décalés : celui de droite rentrait dans la jardinière
  for (const k of [2.35, 3.95]) {
    const z = hasModel('G_banc_fer_blanc') ? rawModel('G_banc_fer_blanc') : model('bench_A', { width: 1.3 });
    (z.position.set(k, 0.09, 2.7), g.add(z));
  }
  const s1 = suitcase(CORAL);
  (s1.position.set(5.85, 0.09, 3.75), (s1.rotation.y = 0.3), g.add(s1));
  const s2 = suitcase(7128232);
  (s2.position.set(6.2, 0.09, 3.95), (s2.rotation.y = -0.2), g.add(s2));
  const s3 = suitcase(GOLD);
  (s3.scale.setScalar(0.7), s3.position.set(5.95, 0.16, 4.3), s3.rotation.set(Math.PI / 2, 0, 0.4), g.add(s3));
  for (const [k, s, a, pot] of [
    [4.4, 0.09, -3.5, 0.2],
    [5.05, 0.09, -3.45, -0.15],
    [4.7, 0.62, -3.5, 0.5],
  ]) {
    const c = new THREE.Group();
    (c.add(rbox(M(13144666, 0.85), 0, 0, 0, 0.55, 0.52, 0.55, 0.04)),
      c.add(box(M(10119744), 0, 0.26, 0.28, 0.5, 0.06, 0.02)),
      c.position.set(k, s, a),
      (c.rotation.y = pot),
      g.add(c));
  }
  for (const [x, a] of [
    [0, 5.3],
    [1, 5.75],
    [2, 6.2],
  ]) {
    g.add(cyl(M(16185078, 0.4), a, 0.09, -2.2, 0.025, 2, 0.025, 6));
    const z = box(M([CORAL, BLUE, GOLD][x], 0.7), a + 0.2, 1.88, -2.2, 0.38, 0.24, 0.02);
    ((z.name = 'flag'), g.add(z));
  }
  for (const [x, c] of [
    [-6.1, 5.6],
    [6.1, 5.6],
    [6.1, -3.6],
  ]) {
    const f = lamp();
    (f.position.set(x, 0.09, c), g.add(f));
  }
  for (const [y, b] of [
    [5.9, 0],
    [5.9, 1.3],
  ]) {
    const l = shrub(0, 0, 0, 0.75, Math.round(y * 3 + b * 7)),
      rope = cyl(M(13662288, 0.7), 0, 0, 0, 0.3, 0.4, 0.36, 12),
      pg = new THREE.Group();
    (pg.add(rope), (l.position.y = 0.38), pg.add(l), pg.position.set(y, 0.09, b), g.add(pg));
  }
  const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 10, 20), M(15747658, 0.5));
  (buoy.position.set(-6.55, 0.75, 1.5), (buoy.rotation.y = Math.PI / 2), g.add(buoy));
  for (let k = 0; k < 4; k++) {
    const y = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.092, 10, 20, Math.PI / 4), M(16777215, 0.5));
    (y.position.copy(buoy.position), y.rotation.set(0, Math.PI / 2, (k * Math.PI) / 2), g.add(y));
  }
  {
    const k = new THREE.Group(),
      x = plankTex('#d2a06c', '#a8764a', 6);
    x.repeat.set(1, 2);
    for (let z = 6.1; z < 11; z += 0.25) {
      k.add(box(M(0x714628), 1.1, 0.082, z, 1.6, 0.006, 0.014));
      for (let x of [0.51, 1.69]) k.add(cyl(M(0x583f30), x, 0.082, z + 0.105, 0.015, 0.006));
    }
    const p = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 5), [
      M(10119744),
      M(10119744),
      new THREE.MeshStandardMaterial({ map: x, roughness: 0.85 }),
      M(10119744),
      M(10119744),
      M(10119744),
    ]);
    (p.position.set(1.1, 0, 8.5), k.add(p));
    for (const z of [6.6, 8.4, 10.6]) for (const sx of [-1, 1]) k.add(cyl(M(WOOD_D, 0.9), 1.1 + sx * 0.72, -1.8, z, 0.12, 1.85, 0.12, 10));
    for (const z of [7.2, 9, 10.8])
      (k.add(cyl(M(3816e3, 0.5), 1.8, 0.08, z, 0.09, 0.28, 0.11, 12)), k.add(cyl(M(3816e3, 0.5), 1.8, 0.36, z, 0.13, 0.05, 0.13, 12)));
    [6.4, 7.9, 9.4, 10.9].forEach((z, n, L) => { poteau(k, 0.38, z); if (n) for (const [y, m, e] of [[0.7, 0.09, 0.024], [0.4, 0.06, 0.018]]) corde(k, new THREE.Vector3(0.38, y, L[n - 1]), new THREE.Vector3(0.38, y, z), m, e); });
    // amarre de l'hydravion
    const am = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(1.8, 0.3, 9), new THREE.Vector3(2.4, -0.25, 8.95), new THREE.Vector3(2.95, -0.14, 9.05)), 14, 0.025, 7), M(15259824, 0.9)); k.add(am);
    const em = sign('Embarquement', 1.6);
    (em.position.set(2.45, 1.34, 5.84), k.add(em), k.add(cyl(M(WOOD_D, 0.8), 2.45, 0.06, 5.79, 0.055, 1.29, 0.055, 8)), g.add(k)); // panneau à côté du ponton, plus au milieu du passage
  }
  const pl = seaplane();
  return (
    pl.position.set(4.2, -0.5, 9),
    (pl.rotation.y = Math.PI / 2),
    (pl.name = 'plane'),
    g.add(pl),
    g.traverse((x) => {
      (x as any).isMesh && ((x.castShadow = true), (x.receiveShadow = true));
    }),
    g
  );
}
