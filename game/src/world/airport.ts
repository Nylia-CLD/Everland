// Aéroport v3 : petit terminal de bord de mer sur pilotis — toit voûté, grande verrière, auvent festonné,
// tour de contrôle en bois, bancs, valises, lampadaires, bouées. Même encombrement que l'ancien (10 × 8).
import * as THREE from 'three';
import { M, sph, box, rbox, cyl, seaplane } from './props';
import { model } from './models';
import { sign, rails, flowerRow, shrub } from './deco';
import { rawModel, hasModel } from './models';
import { plankTex } from './tent';
import { flowerClump } from './nature';
import { hingeDoor } from './portes';

const CREAM = 0xfff6e6, BLUE = 0x3d8fd1, BLUE_D = 0x2a6aa8, CORAL = 0xf0785f, WOOD = 0xb07a4a, WOOD_D = 0x6e4628, GOLD = 0xf6c04a;

function glass(w: number, h: number) {
  const g = new THREE.Group();
  g.add(box(M(0xa8e4f4, 0.05, { emissive: 0x6ac0e0, emissiveIntensity: 0.35, metalness: 0.2 }), 0, 0, 0, w, h, 0.04));
  // reflet diagonal
  const r = box(M(0xffffff, 0.1, { transparent: true, opacity: 0.35 }), -w * 0.18, h * 0.1, 0.025, w * 0.12, h * 1.1, 0.005); r.rotation.z = 0.5; g.add(r);
  return g;
}
function suitcase(c: number) {
  const g = new THREE.Group(); g.add(rbox(M(c, 0.5), 0, 0, 0, 0.42, 0.55, 0.2, 0.06));
  g.add(box(M(0x5a3a22), 0, 0.2, 0, 0.44, 0.04, 0.21)); g.add(box(M(0x3a2a22), 0, 0.6, 0, 0.16, 0.05, 0.04));
  return g;
}
function lamp() {
  const g = new THREE.Group(); g.add(cyl(M(0x3a3a48, 0.4), 0, 0, 0, 0.05, 2.0, 0.06, 8)); g.add(cyl(M(0x3a3a48, 0.4), 0, 0, 0, 0.12, 0.12, 0.12, 8));
  g.add(sph(M(0xfff2c0, 0.3, { emissive: 0xffc860, emissiveIntensity: 1.2 }), 0, 2.15, 0, 0.16)); g.add(cyl(M(0x3a3a48, 0.4), 0, 2.27, 0, 0.0, 0.12, 0.2, 10));
  return g;
}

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
  (T.position.set(-0.6, 0.09, -1), g.add(T), T.add(rbox(M(0xf4e1b9), 0, 0, 0, 5.4, 2.42, 3.6, 0.13)));
  {
    let teal = M(0x195963),
      ivory = M(0xffedcd),
      pane = M(0x376b79, 0.28, { emissive: 0x345863, emissiveIntensity: 0.3 }),
      wood = M(0x956039);
    T.add(rbox(teal, 0, 2.39, 0, 5.94, 0.26, 4.14, 0.11), rbox(ivory, 0, 2.65, 0, 5.6, 0.085, 3.89, 0.04), rbox(teal, 0, 2.73, 0, 4, 0.27, 2.33, 0.092));
    for (let roof = -3; roof <= 3; roof++) {
      let f = roof * 0.719;
      T.add(box(pane, f, 1.29, 1.817, 0.69, 1.63, 0.045), box(ivory, f - 0.353, 1.29, 1.86, 0.049, 1.69, 0.06), box(wood, f, 1.69, 1.86, 0.73, 0.046, 0.048));
    }
    T.add(box(teal, 0, 1, 1.89, 1.44, 2, 0.07), rbox(ivory, 0, 2, 2.19, 3.88, 0.129, 1.16, 0.06), box(teal, 0, 1.941, 2.77, 3.8, 0.097, 0.08));
    for (let d of [-1, 1]) {
      T.add(box(pane, d * 0.34, 1, 1.94, 0.615, 1.86, 0.04), box(ivory, d * 0.089, 1, 1.98, 0.034, 0.46, 0.05), box(ivory, d * 0.34, 0.2, 1.968, 0.6, 0.24, 0.02), box(ivory, d * 0.34, 1.9, 1.968, 0.6, 0.05, 0.02), cyl(teal, d * 1.76, 0, 2.56, 0.072, 2.02));
      for (let i = 0; i < 4; i++) T.add(box(wood, d * (2.02 + i * 0.164), 1.21, 1.91, 0.068, 2.38, 0.098));
    }
    for (const d of [-1, 1]) hingeDoor(T, { x0: d < 0 ? -0.655 : 0.025, x1: d < 0 ? -0.025 : 0.655, y0: 0.05, y1: 1.95, zMin: 1.915, zBack: 1.93, hinge: d < 0 ? 'g' : 'd' });   // double porte vitrée qui s'ouvre
    for (let i = 0; i < 9; i++) T.add(box(wood, i * 0.41 - 1.64, 1.964, 2.32, 0.08, 0.115, 0.85));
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
  sb.add(rbox(M(WOOD, 0.8), 0, -0.3, 0, 2.3, 0.6, 0.1, 0.05));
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
    sb.position.set(0, 2.656, 2.196),
    T.add(sb));
  const tw = new THREE.Group();
  (tw.position.set(3.2, 0.09, -2.3), g.add(tw));
  for (const [k, w] of [
    [-0.45, -0.45],
    [0.45, -0.45],
    [-0.45, 0.45],
    [0.45, 0.45],
  ])
    tw.add(cyl(M(WOOD_D, 0.8), k, 0, w, 0.07, 3, 0.07, 8));
  for (const x of [0.9, 1.9])
    for (const s of [-1, 1]) {
      const p2 = box(M(WOOD, 0.8), 0, x, s * 0.45, 1.25, 0.05, 0.05);
      ((p2.rotation.z = s * 0.6), tw.add(p2));
      const r = box(M(WOOD, 0.8), s * 0.45, x, 0, 0.05, 0.05, 1.25);
      ((r.rotation.x = s * 0.6), tw.add(r));
    }
  (tw.add(cyl(M(CREAM, 0.7), 0, 2.95, 0, 0.75, 0.25, 0.75, 16)),
    tw.add(cyl(M(11068660, 0.05, { emissive: 6996192, emissiveIntensity: 0.4, transparent: true, opacity: 0.85 }), 0, 3.2, 0, 0.68, 0.6, 0.68, 16)));
  for (let x = 0; x < 8; x++) {
    const s = (x / 8) * Math.PI * 2;
    tw.add(box(M(CREAM), Math.cos(s) * 0.68, 3.5, Math.sin(s) * 0.68, 0.05, 0.6, 0.05));
  }
  (tw.add(cyl(M(BLUE, 0.5), 0, 3.8, 0, 0, 0.55, 0.9, 16)),
    tw.add(sph(M(16732224, 0.3, { emissive: 16724e3, emissiveIntensity: 1.2 }), 0, 4.42, 0, 0.1)),
    tw.add(cyl(M(16777215), 0.55, 3.8, 0.55, 0.025, 0.8, 0.025, 6)));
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
    for (const z of [6.4, 8.2, 10, 10.9]) k.add(cyl(M(WOOD_D, 0.8), 0.38, 0.06, z, 0.055, 0.8, 0.055, 6));
    {
      const r = cyl(M(15259824, 0.9), 0, 0, 0, 0.025, 4.5, 0.025, 5);
      ((r.rotation.x = Math.PI / 2), r.position.set(0.38, 0.75, 8.65), k.add(r));
    }
    const x_ = cyl(M(15259824, 0.9), 0, 0, 0, 0.03, 1.2, 0.03, 5);
    (x_.rotation.set(0.3, 0, 1.2), x_.position.set(2.2, 0.3, 9), k.add(x_));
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
