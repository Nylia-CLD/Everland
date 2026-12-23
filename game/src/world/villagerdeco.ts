import * as THREE from 'three';
import { M, box, cyl, rbox, sph } from './props';
import { objDef } from './deco';
import { flowerClump } from './nature';

// Maisons des habitants qui racontent qui ils sont (22/12, étape 7) : en plus des meubles de base,
// chaque habitant a son coin à lui (gourmand, dormeuse, farceur, papillons, savant, romantique,
// chic, sage, pêcheur, jardinière). Trois places libres sont utilisées : devant à droite (A),
// devant à gauche (B), au fond au milieu (C), plus un décor accroché au mur de côté (rien au plafond).

type Push = (x0: number, x1: number, z0: number, z1: number) => void;

const woodD = () => M(0x7a5133, 0.7);
const wood = () => M(0xa9744a, 0.75);

function cake() {
  const g = new THREE.Group();
  g.add(cyl(M(0xfbf6ec, 0.4), 0, 0, 0, 0.2, 0.02, 0.2, 20));
  g.add(cyl(M(0xf4c8a0, 0.7), 0, 0.02, 0, 0.15, 0.1, 0.15, 20));
  g.add(cyl(M(0xfff4f0, 0.5), 0, 0.12, 0, 0.155, 0.03, 0.155, 20));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    g.add(sph(M(0xd83040, 0.4), Math.cos(a) * 0.11, 0.17, Math.sin(a) * 0.11, 0.022));
  }
  return g;
}
function fruitBowl() {
  const g = new THREE.Group();
  g.add(cyl(M(0xc8714a, 0.6), 0, 0, 0, 0.08, 0.08, 0.17, 16));
  const cols = [0xd8403a, 0xf29a2e, 0xf4d24a, 0xa8c84a, 0xd8403a];
  cols.forEach((c, k) => g.add(sph(M(c, 0.45), Math.cos(k * 1.3) * 0.08, 0.11 + (k % 2) * 0.04, Math.sin(k * 1.3) * 0.08, 0.055)));
  return g;
}
/** petit buffet garni de bocaux de bonbons et d'un gâteau */
function sweetsCabinet() {
  const g = new THREE.Group();
  g.add(rbox(M(0xf0c8c8, 0.7), 0, 0, 0, 1.2, 0.8, 0.45, 0.04));
  g.add(rbox(wood(), 0, 0.8, 0, 1.26, 0.05, 0.5, 0.02));
  for (const sx of [-0.3, 0.3]) g.add(box(M(0xfbf6ec, 0.5), sx, 0.4, 0.228, 0.5, 0.6, 0.01));
  const jars = [0xf07f72, 0xffd060, 0x8ad08a];
  jars.forEach((c, k) => {
    g.add(cyl(M(c, 0.3), -0.4 + k * 0.18, 0.85, 0, 0.06, 0.16, 0.06, 12));
    g.add(sph(M(0xfbf6ec, 0.4), -0.4 + k * 0.18, 1.03, 0, 0.04));
  });
  const ck = cake();
  ck.position.set(0.32, 0.85, 0);
  g.add(ck);
  return g;
}
/** coussins empilés et ourson : coin sieste */
function napNook() {
  const g = new THREE.Group();
  g.add(cyl(M(0x9ab8e0, 0.95), 0, 0, 0, 0.55, 0.1, 0.55, 24));
  const cols = [0xf4eee0, 0xc8d8f0, 0xf0d0e0];
  cols.forEach((c, k) => {
    const p = rbox(M(c, 0.95), (k - 1) * 0.28, 0.1 + (k % 2) * 0.06, (k % 2) * 0.12, 0.42, 0.14, 0.42, 0.07);
    p.rotation.y = k * 0.5;
    g.add(p);
  });
  const ours = objDef('f_ile_ours')?.make();
  if (ours) {
    ours.scale.multiplyScalar(0.7);
    ours.position.set(0.1, 0.22, -0.15);
    g.add(ours);
  }
  return g;
}
/** lune et étoiles peintes au mur (le groupe regarde vers +z) */
function starsWall() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 160;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#2a3d66';
  c.beginPath();
  c.roundRect(0, 0, 256, 160, 24);
  c.fill();
  c.fillStyle = '#fff1b8';
  c.beginPath();
  c.arc(70, 70, 34, 0, 7);
  c.fill();
  c.fillStyle = '#2a3d66';
  c.beginPath();
  c.arc(86, 60, 30, 0, 7);
  c.fill();
  c.fillStyle = '#fff1b8';
  for (const [x, y, r] of [[150, 40, 8], [200, 80, 6], [170, 120, 9], [120, 110, 5], [225, 30, 5]]) {
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2,
        rr = k % 2 ? r * 0.45 : r;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  g.add(box(woodD(), 0, 0, 0.012, 1.08, 0.7, 0.024));
  g.add(box(new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), 0, 0, 0.027, 1.0, 0.62, 0.006));
  return g;
}
/** coffre à jouets ouvert, balles et ressort à surprise */
function toyChest() {
  const g = new THREE.Group();
  g.add(rbox(M(0x4a8ab8, 0.7), 0, 0, 0, 0.9, 0.5, 0.5, 0.04));
  g.add(box(M(0xffd060, 0.6), 0, 0.25, 0.252, 0.9, 0.08, 0.01));
  const lid = rbox(M(0x3a7aa8, 0.7), 0, 0, 0, 0.92, 0.06, 0.52, 0.03);
  lid.position.set(0, 0.6, -0.36);
  lid.rotation.x = -1.2;
  g.add(lid);
  g.add(sph(M(0xd8403a, 0.5), -0.25, 0.52, 0, 0.12));
  g.add(sph(M(0x8ad08a, 0.5), 0.05, 0.5, 0.05, 0.1));
  // boîte à ressort
  g.add(rbox(M(0xf07f72, 0.6), 0.28, 0.5, 0, 0.18, 0.18, 0.18, 0.02));
  for (let k = 0; k < 5; k++) g.add(cyl(M(0xb8c0cc, 0.3, { metalness: 0.6 }), 0.28, 0.68 + k * 0.035, 0, 0.035, 0.012, 0.035, 10));
  g.add(sph(M(0xffe0b0, 0.6), 0.28, 0.9, 0, 0.07));
  g.add(cyl(M(0x8a5aa8, 0.6), 0.28, 0.95, 0, 0.06, 0.07, 0.0, 10));
  // balle par terre devant
  g.add(sph(M(0xffd060, 0.5), -0.6, 0.1, 0.4, 0.1));
  return g;
}
/** cadres de papillons (le groupe regarde vers +z) */
function butterflyFrames() {
  const g = new THREE.Group();
  const cols = [0xf4a6c0, 0x78bef0, 0xffd060];
  cols.forEach((c, k) => {
    const x = (k - 1) * 0.42;
    g.add(box(M(0xfbf6ec, 0.6), x, (k % 2) * 0.12, 0.012, 0.34, 0.34, 0.024));
    g.add(box(M(0xf4eedc, 0.9), x, (k % 2) * 0.12, 0.026, 0.28, 0.28, 0.004));
    for (const s of [-1, 1]) {
      const w1 = sph(M(c, 0.5), x + s * 0.055, (k % 2) * 0.12 + 0.03, 0.03, 0.06, 0.05, 0.006);
      w1.rotation.z = s * 0.4;
      g.add(w1);
      g.add(sph(M(new THREE.Color(c).multiplyScalar(0.8).getHex(), 0.5), x + s * 0.045, (k % 2) * 0.12 - 0.04, 0.03, 0.04, 0.035, 0.006));
    }
    g.add(box(M(0x3a2a1a, 0.6), x, (k % 2) * 0.12, 0.034, 0.012, 0.1, 0.008));
  });
  return g;
}
/** filet à papillons et pot de fleurs */
function butterflyCorner() {
  const g = new THREE.Group();
  const pole = cyl(M(0xc9965c, 0.7), 0, 0, 0, 0.018, 1.3, 0.018, 8);
  pole.rotation.z = 0.15;
  g.add(pole);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 6, 20), M(0x9a9aa0, 0.4, { metalness: 0.5 }));
  ring.position.set(-0.2, 1.42, 0);
  ring.rotation.y = Math.PI / 2;
  g.add(ring);
  const net = sph(M(0xf4f4f0, 0.9), -0.2, 1.32, 0, 0.15, 0.2, 0.15);
  g.add(net);
  g.add(cyl(M(0xc8714a, 0.8), 0.4, 0, 0.1, 0.14, 0.24, 0.18, 14));
  const f = flowerClump(0xf4a6c0, 11, 'cosmos');
  f.scale.multiplyScalar(0.55);
  f.position.set(0.4, 0.24, 0.1);
  g.add(f);
  return g;
}
/** globe terrestre sur pied */
function globe() {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 64;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#6ab0d8';
  c.fillRect(0, 0, 128, 64);
  c.fillStyle = '#9ad07a';
  for (const [x, y, rx, ry] of [[24, 22, 14, 10], [30, 44, 8, 12], [66, 20, 16, 9], [72, 40, 10, 12], [104, 26, 14, 10], [110, 50, 8, 5]]) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0.3, 0, 7);
    c.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(),
    brass = M(0xc79a4a, 0.35, { metalness: 0.6 });
  g.add(cyl(woodD(), 0, 0, 0, 0.16, 0.05, 0.18, 14));
  g.add(cyl(woodD(), 0, 0.05, 0, 0.025, 0.25, 0.025, 8));
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }));
  s.position.y = 0.46;
  s.rotation.z = 0.4;
  s.castShadow = true;
  g.add(s);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.008, 6, 24, Math.PI), brass);
  ring.position.y = 0.46;
  ring.rotation.set(0, Math.PI / 2, 0.4);
  g.add(ring);
  return g;
}
/** bureau d'étude : livres, globe, loupe */
function studyDesk() {
  const g = new THREE.Group();
  g.add(rbox(wood(), 0, 0.72, 0, 1.2, 0.05, 0.55, 0.02));
  for (const sx of [-0.55, 0.55]) for (const sz of [-0.22, 0.22]) g.add(box(woodD(), sx, 0.36, sz, 0.05, 0.72, 0.05));
  for (let k = 0; k < 4; k++) g.add(rbox(M([0x8a3a3a, 0x3a5a8a, 0x4a7a4a, 0xc8a050][k], 0.7), -0.45 + k * 0.06, 0.88, -0.12, 0.05, 0.28 - (k % 2) * 0.04, 0.2, 0.01));
  const gl = globe();
  gl.scale.setScalar(0.7);
  gl.position.set(0.35, 0.745, -0.05);
  g.add(gl);
  g.add(box(M(0xf4eee0, 0.9), -0.05, 0.755, 0.08, 0.32, 0.01, 0.22));
  const lens = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 16), M(0xc79a4a, 0.35, { metalness: 0.6 }));
  lens.rotation.x = -Math.PI / 2;
  lens.position.set(0.05, 0.765, 0.12);
  g.add(lens);
  return g;
}
/** tableau noir de formules (le groupe regarde vers +z) */
function formulaBoard() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 160;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#2f3b34';
  c.fillRect(0, 0, 256, 160);
  c.fillStyle = '#f4f0e4';
  c.font = '20px Georgia, serif';
  ['E = mc²', 'a² + b² = c²', 'π ≈ 3,14'].forEach((l, i) => c.fillText(l, 20 + (i % 2) * 40, 40 + i * 42));
  c.strokeStyle = '#f4f0e4';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(200, 110, 26, 0, 7);
  c.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  g.add(box(woodD(), 0, 0, 0.012, 1.08, 0.7, 0.024));
  g.add(box(new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }), 0, 0, 0.027, 1.0, 0.62, 0.006));
  return g;
}
/** coiffeuse avec miroir rond et bouquet de roses */
function vanity() {
  const g = new THREE.Group();
  g.add(rbox(M(0xfbe8e8, 0.6), 0, 0, 0, 1.0, 0.75, 0.42, 0.04));
  g.add(rbox(M(0xe8b8c0, 0.6), 0, 0.75, 0, 1.04, 0.04, 0.46, 0.02));
  const fr = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 28), M(0xd4aa50, 0.3, { metalness: 0.6 }));
  fr.position.set(0, 1.0, -0.12);
  fr.rotation.x = -0.15;
  g.add(fr);
  const mir = new THREE.Mesh(new THREE.CircleGeometry(0.155, 28), M(0xc8dce8, 0.1, { metalness: 0.4 }));
  mir.position.set(0, 1.0, -0.125);
  mir.rotation.x = -0.15;
  g.add(box(M(0xd4aa50, 0.3, { metalness: 0.6 }), 0, 0.82, -0.12, 0.04, 0.12, 0.04));
  g.add(mir);
  g.add(cyl(M(0xf4f4f8, 0.3), 0.32, 0.79, 0.05, 0.06, 0.2, 0.05, 12));
  for (let k = 0; k < 5; k++) g.add(sph(M(k % 2 ? 0xe84a6a : 0xf07f92, 0.6), 0.32 + Math.cos(k * 1.3) * 0.05, 1.03 + (k % 2) * 0.03, 0.05 + Math.sin(k * 1.3) * 0.05, 0.045));
  g.add(cyl(M(0xf4a6c0, 0.4), -0.3, 0.79, 0.05, 0.03, 0.08, 0.03, 10));
  return g;
}
/** guirlande de cœurs au mur (le groupe regarde vers +z) */
function heartGarland() {
  const g = new THREE.Group();
  const sh = new THREE.Shape();
  sh.moveTo(0, -0.06);
  sh.bezierCurveTo(-0.1, 0.0, -0.06, 0.08, 0, 0.03);
  sh.bezierCurveTo(0.06, 0.08, 0.1, 0.0, 0, -0.06);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.015, bevelEnabled: false });
  for (let k = 0; k < 7; k++) {
    const t = k / 6,
      h = new THREE.Mesh(geo, M([0xe84a6a, 0xf4a6c0, 0xfbf6ec][k % 3], 0.6));
    h.position.set(-0.75 + t * 1.5, -Math.sin(t * Math.PI) * 0.18, 0.02);
    g.add(h);
  }
  return g;
}
/** gramophone à pavillon doré */
function gramophone() {
  const g = new THREE.Group();
  g.add(rbox(woodD(), 0, 0, 0, 0.5, 0.25, 0.5, 0.03));
  g.add(cyl(M(0x1a1a1a, 0.4), 0, 0.25, 0, 0.2, 0.015, 0.2, 24));
  g.add(cyl(M(0xd8403a, 0.6), 0, 0.265, 0, 0.06, 0.004, 0.06, 16));
  const arm = cyl(M(0xd4aa50, 0.3, { metalness: 0.6 }), 0.18, 0.25, 0.18, 0.015, 0.45, 0.02, 8);
  g.add(arm);
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.02, 0.5, 24, 1, true), M(0xd4aa50, 0.3, { metalness: 0.6, side: THREE.DoubleSide }));
  horn.position.set(0.05, 0.86, 0.05);
  horn.rotation.set(0.7, 0, -0.5);
  g.add(horn);
  return g;
}
/** chapeau haut-de-forme et canne sur un porte-manteau */
function hatStand() {
  const g = new THREE.Group();
  g.add(cyl(woodD(), 0, 0, 0, 0.2, 0.04, 0.22, 14));
  g.add(cyl(woodD(), 0, 0.04, 0, 0.03, 1.6, 0.03, 8));
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2,
      hk = cyl(woodD(), Math.cos(a) * 0.1, 1.5, Math.sin(a) * 0.1, 0.012, 0.18, 0.012, 6);
    hk.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
    g.add(hk);
  }
  g.add(cyl(M(0x1a1a20, 0.5), 0, 1.62, 0, 0.13, 0.2, 0.12, 18));
  g.add(cyl(M(0x1a1a20, 0.5), 0, 1.62, 0, 0.2, 0.015, 0.2, 18));
  g.add(cyl(M(0x8a2a2a, 0.5), 0, 1.65, 0, 0.125, 0.04, 0.125, 18));
  const cane = cyl(M(0x2a1a10, 0.4), 0.18, 0, 0.1, 0.012, 0.9, 0.012, 6);
  cane.rotation.z = -0.15;
  g.add(cane);
  return g;
}
/** bonsaï sur une table basse et coussin de méditation */
function zenCorner() {
  const g = new THREE.Group();
  g.add(rbox(woodD(), 0, 0.2, 0, 0.9, 0.06, 0.5, 0.02));
  for (const sx of [-0.38, 0.38]) g.add(box(woodD(), sx, 0.1, 0, 0.06, 0.2, 0.44));
  g.add(rbox(M(0x4a6a8a, 0.5), -0.15, 0.26, 0, 0.36, 0.06, 0.22, 0.02));
  const tr = cyl(M(0x6a4a2a, 0.8), -0.15, 0.32, 0, 0.025, 0.18, 0.03, 8);
  tr.rotation.z = 0.3;
  g.add(tr);
  for (const [x, y, s] of [[-0.22, 0.52, 0.09], [-0.08, 0.5, 0.08], [-0.15, 0.58, 0.07]]) g.add(sph(M(0x4a8a3a, 0.8), x, y, 0, s, s * 0.6, s));
  // théière et tasse
  g.add(sph(M(0x7a8a6a, 0.4), 0.22, 0.3, 0, 0.07, 0.06, 0.07));
  g.add(cyl(M(0x7a8a6a, 0.4), 0.36, 0.23, 0.08, 0.03, 0.04, 0.03, 10));
  // coussin rond devant
  g.add(cyl(M(0xa8c8a0, 0.95), 0, 0, 0.6, 0.3, 0.12, 0.3, 20));
  return g;
}
/** cannes à pêche accrochées au mur et poisson trophée (le groupe regarde vers +z) */
function rodsWall() {
  const g = new THREE.Group();
  g.add(box(woodD(), 0, 0.3, 0.02, 1.1, 0.06, 0.04));
  g.add(box(woodD(), 0, -0.3, 0.02, 1.1, 0.06, 0.04));
  [-0.3, 0.0, 0.3].forEach((x, k) => {
    const r = cyl(M([0xc9965c, 0x3a6a8a, 0xd8604a][k], 0.5), x, -0.8, 0.06, 0.01, 1.8, 0.018, 6);
    r.rotation.z = 0.08 * (k - 1);
    g.add(r);
    g.add(cyl(M(0x9a9aa0, 0.3, { metalness: 0.5 }), x - 0.03, -0.5, 0.09, 0.04, 0.03, 0.04, 10));
  });
  return g;
}
function fishTrophy() {
  const g = new THREE.Group();
  g.add(rbox(woodD(), 0, 0, 0.015, 0.7, 0.36, 0.03, 0.06));
  const body = sph(M(0x5a9ab8, 0.4), 0, 0, 0.06, 0.24, 0.1, 0.04);
  g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 3), M(0x4a8aa8, 0.4));
  tail.rotation.z = Math.PI / 2;
  tail.position.set(0.28, 0, 0.06);
  g.add(tail);
  g.add(sph(M(0x1a1a1a, 0.3), -0.16, 0.03, 0.1, 0.015));
  return g;
}
/** coin du jardinier : établi à semis, arrosoir, pots */
function pottingBench() {
  const g = new THREE.Group();
  g.add(rbox(wood(), 0, 0.75, 0, 1.2, 0.05, 0.5, 0.02));
  g.add(rbox(wood(), 0, 0.25, 0, 1.15, 0.04, 0.45, 0.02));
  for (const sx of [-0.55, 0.55]) for (const sz of [-0.2, 0.2]) g.add(box(woodD(), sx, 0.38, sz, 0.05, 0.76, 0.05));
  const cols = [0xf07f72, 0xffd060, 0xc8a0f0];
  cols.forEach((c, k) => {
    const x = -0.4 + k * 0.32;
    g.add(cyl(M(0xc8714a, 0.8), x, 0.775, 0, 0.07, 0.13, 0.09, 12));
    const f = flowerClump(c, k * 5 + 2, ['tulipe', 'cosmos', 'pensee'][k]);
    f.scale.multiplyScalar(0.35);
    f.position.set(x, 0.9, 0);
    g.add(f);
  });
  // arrosoir sur l'étagère du bas
  g.add(cyl(M(0x6a9a7a, 0.4, { metalness: 0.3 }), 0.25, 0.27, 0, 0.1, 0.2, 0.11, 14));
  const sp = cyl(M(0x6a9a7a, 0.4, { metalness: 0.3 }), 0.4, 0.3, 0, 0.012, 0.25, 0.025, 8);
  sp.rotation.z = -0.9;
  g.add(sp);
  const hd = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 14, Math.PI), M(0x6a9a7a, 0.4, { metalness: 0.3 }));
  hd.position.set(0.22, 0.47, 0);
  g.add(hd);
  g.add(rbox(M(0x8a6a4a, 0.9), -0.3, 0.27, 0, 0.36, 0.12, 0.3, 0.02));
  return g;
}

type Spot = { make: () => THREE.Object3D | undefined; at: 'A' | 'B' | 'C'; ry?: number; solid?: [number, number] };
type Wall = { make: () => THREE.Object3D; y: number };
const cat = (id: string, sc = 1) => () => {
  const o = objDef(id)?.make();
  if (o && sc !== 1) o.scale.multiplyScalar(sc);
  return o;
};
const THEMES: Record<string, { spots: Spot[]; wall?: Wall; table?: () => THREE.Object3D }> = {
  mochi: { spots: [{ make: sweetsCabinet, at: 'C', solid: [1.3, 0.55] }, { make: cat('f_fridge'), at: 'A', ry: -Math.PI / 2, solid: [0.8, 0.8] }], table: cake },
  balun: { spots: [{ make: napNook, at: 'B', solid: [1.1, 1.1] }, { make: cat('f_lamp_standing'), at: 'A', solid: [0.4, 0.4] }], wall: { make: starsWall, y: 1.75 } },
  caramel: { spots: [{ make: toyChest, at: 'B', solid: [1.0, 0.6] }, { make: cat('f_ile_cadeaux'), at: 'A', solid: [0.8, 0.8] }] },
  praline: { spots: [{ make: butterflyCorner, at: 'A', solid: [0.7, 0.5] }], wall: { make: butterflyFrames, y: 1.7 }, table: fruitBowl },
  noisette: { spots: [{ make: studyDesk, at: 'C', solid: [1.3, 0.6] }, { make: cat('f_ile_ammonite'), at: 'A', solid: [0.6, 0.6] }], wall: { make: formulaBoard, y: 1.75 } },
  rosalie: { spots: [{ make: vanity, at: 'C', solid: [1.1, 0.5] }, { make: cat('f_ile_rug_tapissauge'), at: 'B' }], wall: { make: heartGarland, y: 2.1 } },
  gaston: { spots: [{ make: gramophone, at: 'A', solid: [0.6, 0.6] }, { make: hatStand, at: 'B', solid: [0.45, 0.45] }, { make: cat('f_ile_horloge'), at: 'C', solid: [0.8, 0.5] }] },
  pistache: { spots: [{ make: zenCorner, at: 'B', solid: [1.0, 0.6] }, { make: cat('f_ile_rug_tapismer'), at: 'A' }] },
  oscar: { spots: [{ make: cat('f_ile_tonneau'), at: 'A', solid: [0.7, 0.7] }, { make: cat('f_ile_rug_tapismer'), at: 'B' }], wall: { make: rodsWall, y: 1.6 } },
  paquerette: { spots: [{ make: pottingBench, at: 'C', solid: [1.3, 0.55] }, { make: cat('f_cactus_medium_A'), at: 'A', solid: [0.5, 0.5] }, { make: cat('f_cactus_small_A'), at: 'B', solid: [0.4, 0.4] }] },
};

/** ajoute le coin personnel de l'habitant ; les objets sur lesquels on bute vont dans push */
export function dressVillager(g: THREE.Group, push: Push, villager: string, w: number, d: number) {
  const th = THEMES[villager];
  if (!th) return;
  const out = new THREE.Group();
  out.name = 'habitantDeco';
  g.add(out);
  const P = { A: [w / 2 - 1.15, d / 2 - 0.95], B: [-w / 2 + 2.25, d / 2 - 0.95], C: [0.1, -d / 2 + 0.45] } as const;
  for (const s of th.spots) {
    const o = s.make();
    if (!o) continue;
    const [x, z] = P[s.at];
    o.position.set(x, 0, z);
    o.rotation.y = s.ry ?? 0;
    out.add(o);
    if (s.solid) push(x - s.solid[0] / 2, x + s.solid[0] / 2, z - s.solid[1] / 2, z + s.solid[1] / 2);
  }
  if (th.wall) {
    // mur de gauche, devant la fenêtre de côté
    const o = th.wall.make();
    o.rotation.y = Math.PI / 2;
    o.position.set(-w / 2 + 0.01, th.wall.y, d / 2 - 1.6);
    out.add(o);
  }
  if (th.table) {
    // sur la petite table du milieu (meubles de base : table en 0,2 ; 0,4)
    const o = th.table();
    o.position.set(0.25, 0.5, 0.4);
    out.add(o);
  }
  if (villager === 'oscar') {
    const ft = fishTrophy();
    ft.rotation.y = -Math.PI / 2;
    ft.position.set(w / 2 - 0.01, 1.9, d / 2 - 1.6);
    out.add(ft);
  }
  return out;
}

/** 23/12 (7.8) : chaque habitant a son papier peint, son sol et ses rideaux, choisis d'après son caractère
 *  (avant : 4 palettes rayures/pois tournantes et le même parquet partout, toutes les maisons se ressemblaient).
 *  mur = [couleur 1, couleur 2, motif], sol = [couleur 1, couleur 2, sorte], rideau = couleur */
export const STYLE_HABITANT: Record<string, { mur: [number, number, string]; sol: [number, number, string]; rideau: number }> = {
  mochi: { mur: [0xfff3e6, 0xe86a5a, 'vichy'], sol: [0xf6ead6, 0xe0a08a, 'damier'], rideau: 0xd8584a },          // gourmand : cuisine à carreaux
  balun: { mur: [0x2e3d6e, 0xf6e7a8, 'etoiles'], sol: [0x8fa0c8, 0x6f7fa8, 'moquette'], rideau: 0x34477a },       // endormie : nuit étoilée, moquette douce
  caramel: { mur: [0xfff0d8, 0xf09a4a, 'dots'], sol: [0xe0b07a, 0xb8824a, 'lattes'], rideau: 0x4f86c8 },          // farceur : pois orange, parquet clair
  praline: { mur: [0xffeef2, 0xf28ab0, 'fleurs'], sol: [0xf0d2b4, 0xd8a888, 'tresse'], rideau: 0xf2a0be },        // pétillante : fleurs roses
  noisette: { mur: [0x6a4a32, 0x8a6444, 'planches'], sol: [0xb0784a, 0x7a4e2e, 'baton'], rideau: 0x3f6e52 },     // intello : bibliothèque, chevrons
  rosalie: { mur: [0xfff4ea, 0xe8a0a8, 'fleurs'], sol: [0xf6e6e2, 0xe2c0c4, 'carreaux'], rideau: 0xe890a0 },     // romantique : roses pâles
  gaston: { mur: [0x24365a, 0xd8b45a, 'stripes'], sol: [0xf2efe8, 0x2e2e36, 'damier'], rideau: 0x7a2a3a },        // chic : rayures marine et or, damier noir et blanc
  pistache: { mur: [0xdfe8d2, 0xc4d4b4, 'plain'], sol: [0xd8c890, 0xb8a46a, 'tresse'], rideau: 0x7a9a6a },        // calme : vert sauge, sol tressé
  oscar: { mur: [0x7a9ab0, 0x5a7a92, 'planches'], sol: [0xb89a7a, 0x8a7058, 'lattes'], rideau: 0x2e5a7a },         // pêcheur : planches de cabane bleu-gris
  paquerette: { mur: [0xf0f6e4, 0x7ab060, 'feuilles'], sol: [0xd0784a, 0xb05a36, 'tomettes'], rideau: 0x6aa04a },  // jardinière : feuilles, tomettes
};
