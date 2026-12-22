import * as THREE from 'three';
import { M, box, cyl, rbox, sph, bench } from './props';
import { produceMesh } from './produits3d';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { panelTex, cosyWindow, sconce, painting } from './cosy';
import { objDef } from './deco';
import { gameTime } from '../core/clock';

// Boutique habitée (22/12, étape 7 « pièces qui paraissent vides ») : tapis, lambris, fenêtres,
// fanions le long des murs (rien au plafond), étal de fruits et légumes, cagettes, étagères
// murales garnies, tableau noir à l'entrée. Tout est posé sur des cases libres ; les objets sur
// lesquels on peut buter renvoient leur boîte pour être ajoutés aux zones solides.

const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
type Solid = (x0: number, x1: number, z0: number, z1: number) => void;

const wood = () => M(0xa9744a, 0.75);
const woodD = () => M(0x7a5133, 0.7);

/** tapis tissé : fond, bordure, motif de losanges ou de rayures */
function rugTex(bg: number, border: number, motif: number, kind: 'losanges' | 'rayures', ratio: number) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = Math.max(64, Math.round(256 / ratio));
  const c = cv.getContext('2d')!,
    W = cv.width,
    H = cv.height;
  c.fillStyle = hex(bg);
  c.fillRect(0, 0, W, H);
  c.fillStyle = hex(border);
  c.fillRect(0, 0, W, 14);
  c.fillRect(0, H - 14, W, 14);
  c.fillRect(0, 0, 14, H);
  c.fillRect(W - 14, 0, 14, H);
  c.fillStyle = hex(motif);
  c.fillRect(20, 20, W - 40, 4);
  c.fillRect(20, H - 24, W - 40, 4);
  c.fillRect(20, 20, 4, H - 40);
  c.fillRect(W - 24, 20, 4, H - 40);
  if (kind === 'losanges') {
    const s = 26;
    for (let y = 40; y < H - 30; y += s)
      for (let x = 40; x < W - 30; x += s) {
        c.beginPath();
        c.moveTo(x, y - 8);
        c.lineTo(x + 8, y);
        c.lineTo(x, y + 8);
        c.lineTo(x - 8, y);
        c.closePath();
        c.fill();
      }
  } else {
    for (let x = 34; x < W - 30; x += 22) c.fillRect(x, 30, 8, H - 60);
  }
  // fibres
  const r = rnd(5);
  for (let k = 0; k < 900; k++) {
    c.fillStyle = r() < 0.5 ? '#ffffff14' : '#00000012';
    c.fillRect(r() * W, r() * H, 2, 1);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function rug(w: number, d: number, bg: number, border: number, motif: number, kind: 'losanges' | 'rayures') {
  const m = new THREE.MeshStandardMaterial({ map: rugTex(bg, border, motif, kind, w / d), roughness: 1 });
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), [M(border, 1), M(border, 1), m, M(border, 1), M(border, 1), M(border, 1)]);
  o.position.y = 0.012;
  o.receiveShadow = true;
  return o;
}

/** cagette à claire-voie */
function crate(w: number, d: number, h: number, col = 0xc9965c) {
  const g = new THREE.Group(),
    m = M(col, 0.85),
    mD = M(new THREE.Color(col).multiplyScalar(0.8).getHex(), 0.85);
  g.add(box(mD, 0, 0.015, 0, w, 0.03, d));
  for (const y of [0.05, h - 0.06]) {
    g.add(box(m, 0, y, d / 2 - 0.01, w, 0.07, 0.02));
    g.add(box(m, 0, y, -d / 2 + 0.01, w, 0.07, 0.02));
    g.add(box(m, w / 2 - 0.01, y, 0, 0.02, 0.07, d));
    g.add(box(m, -w / 2 + 0.01, y, 0, 0.02, 0.07, d));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(mD, sx * (w / 2 - 0.03), h / 2, sz * (d / 2 - 0.03), 0.05, h, 0.05));
  return g;
}
/** remplit une cagette : vrais modèles de récoltes, sinon fruits ronds */
function fillCrate(cr: THREE.Group, w: number, d: number, h: number, kind: string | number, seed: number) {
  const r = rnd(seed + 11);
  const proto = typeof kind === 'string' ? produceMesh(kind) : null;
  let sc = 1;
  if (proto) {
    const s = new THREE.Box3().setFromObject(proto).getSize(new THREE.Vector3());
    sc = 0.17 / Math.max(s.x, s.y, s.z, 0.01);
  }
  const step = 0.17,
    nx = Math.max(1, Math.floor((w - 0.06) / step)),
    nz = Math.max(1, Math.floor((d - 0.06) / step));
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < nx - layer; i++)
      for (let j = 0; j < nz - layer; j++) {
        const x = (i - (nx - 1 - layer) / 2) * step,
          z = (j - (nz - 1 - layer) / 2) * step,
          y = h - 0.1 + layer * 0.1;
        if (proto) {
          const o = proto.clone();
          o.scale.setScalar(sc * (0.9 + r() * 0.2));
          o.rotation.set((r() - 0.5) * 0.8, r() * 6.3, (r() - 0.5) * 0.8);
          o.position.set(x, y - 0.04, z);
          cr.add(o);
        } else {
          const col = new THREE.Color(kind as number).multiplyScalar(0.88 + r() * 0.2).getHex();
          cr.add(sph(M(col, 0.45), x + (r() - 0.5) * 0.02, y, z + (r() - 0.5) * 0.02, 0.075));
          if (r() < 0.5) cr.add(cyl(M(0x6a4a2a, 0.8), x, y + 0.06, z, 0.006, 0.03));
        }
      }
}
/** petite étiquette de prix à la craie plantée dans la cagette */
function chalkTag(txt: string) {
  const cv = document.createElement('canvas');
  cv.width = 96;
  cv.height = 48;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#2f3b34';
  c.fillRect(0, 0, 96, 48);
  c.strokeStyle = '#b08458';
  c.lineWidth = 6;
  c.strokeRect(0, 0, 96, 48);
  c.fillStyle = '#f4f0e4';
  c.font = 'bold 18px Nunito, sans-serif';
  c.textAlign = 'center';
  c.fillText(txt, 48, 31);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  g.add(box(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 0, 0.22, 0, 0.2, 0.1, 0.012));
  g.add(cyl(woodD(), 0, 0, -0.01, 0.006, 0.18));
  return g;
}

/** étal du marché : table ronde à deux étages couverte de cagettes */
function marketStand(seed: number) {
  const g = new THREE.Group(),
    w = wood(),
    wd = woodD();
  g.add(cyl(wd, 0, 0, 0, 0.12, 0.72, 0.1, 12));
  g.add(cyl(wd, 0, 0, 0, 0.42, 0.06, 0.48, 20));
  g.add(cyl(w, 0, 0.7, 0, 0.95, 0.06, 0.95, 32));
  g.add(cyl(M(0xe9dcc0, 0.9), 0, 0.76, 0, 0.9, 0.012, 0.9, 32));
  g.add(cyl(wd, 0, 0.76, 0, 0.06, 0.5, 0.06, 10));
  g.add(cyl(w, 0, 1.24, 0, 0.5, 0.05, 0.5, 24));
  const kinds: (string | number)[] = [0xd8403a, 0xf29a2e, 'aubergine', 0xa8c84a, 'poivron', 0xf4d24a];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3,
      cr = crate(0.5, 0.36, 0.18, k % 2 ? 0xc9965c : 0xb8844e);
    fillCrate(cr, 0.5, 0.36, 0.18, kinds[k], seed + k);
    cr.position.set(Math.cos(a) * 0.62, 0.78, Math.sin(a) * 0.62);
    cr.rotation.y = -a + Math.PI / 2;
    cr.rotation.x = -0.12;
    g.add(cr);
  }
  // panier en osier au sommet
  const bk = new THREE.Group();
  bk.add(cyl(M(0xc89a5a, 0.95), 0, 0, 0, 0.18, 0.16, 0.24, 16));
  const hdl = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.015, 6, 18, Math.PI), M(0xa87a40, 0.9));
  hdl.position.y = 0.16;
  bk.add(hdl);
  for (let k = 0; k < 5; k++) bk.add(sph(M([0xd8403a, 0xe86050, 0xc83030][k % 3], 0.4), Math.cos(k * 1.3) * 0.1, 0.17, Math.sin(k * 1.3) * 0.1, 0.07));
  bk.position.y = 1.29;
  g.add(bk);
  const tg = chalkTag('Fruits frais');
  tg.position.set(0, 1.29, 0.42);
  g.add(tg);
  return g;
}

/** rangée de cagettes posées au sol, l'une sur un petit tréteau */
function crateRow(n: number, seed: number) {
  const g = new THREE.Group();
  const kinds: (string | number)[] = ['carotte', 0xd8403a, 'chou', 'radis', 0xf29a2e, 'courgette', 'betterave', 'navet'];
  const prices = ['2 P', '3 P', '5 P', '2 P', '4 P', '3 P'];
  for (let k = 0; k < n; k++) {
    const cr = crate(0.62, 0.44, 0.26, k % 2 ? 0xc9965c : 0xb8844e);
    fillCrate(cr, 0.62, 0.44, 0.26, kinds[(k + seed) % kinds.length], seed + k * 7);
    const st = new THREE.Group();
    st.add(rbox(woodD(), 0, 0, 0, 0.68, 0.32, 0.5, 0.03));
    cr.position.y = 0.32;
    cr.rotation.x = -0.18;
    st.add(cr);
    const tg = chalkTag(prices[k % prices.length]);
    tg.position.set(0.2, 0.52, 0.24);
    tg.rotation.x = -0.2;
    st.add(tg);
    st.position.x = (k - (n - 1) / 2) * 0.74;
    g.add(st);
  }
  return g;
}

/** étagère murale pleine de petites choses de la maison (le dos contre le mur, regarde vers +z) */
function wallShelf(len: number, seed: number) {
  const g = new THREE.Group(),
    w = wood(),
    wd = woodD(),
    r = rnd(seed);
  const H = 2.1,
    D = 0.42;
  g.add(box(M(0xe8dcc4, 0.85), 0, H / 2, 0.02, len, H, 0.03));
  for (const sx of [-1, 1]) g.add(box(wd, (sx * len) / 2, H / 2, D / 2, 0.06, H, D));
  const ys = [0.12, 0.72, 1.32, 1.92];
  for (const y of ys) g.add(box(w, 0, y, D / 2, len, 0.05, D));
  g.add(box(wd, 0, H + 0.04, D / 2, len + 0.1, 0.07, D + 0.04));
  const jarCols = [0xf0c060, 0xd8604a, 0x8ac06a, 0xc890d8, 0x70b0e0, 0xf09ab0];
  ys.slice(0, 3).forEach((y, row) => {
    let x = -len / 2 + 0.16;
    while (x < len / 2 - 0.2) {
      const kind = Math.floor(r() * 5),
        yy = y + 0.025;
      if (kind === 0) {
        // bocal de confiture opaque, couvercle à carreaux
        const c = jarCols[Math.floor(r() * jarCols.length)];
        g.add(cyl(M(c, 0.35), x, yy, D / 2, 0.07, 0.17, 0.07, 14));
        g.add(cyl(M(0xf4eee0, 0.8), x, yy + 0.17, D / 2, 0.08, 0.025, 0.08, 14));
        g.add(box(M(0xfff6e0, 0.9), x, yy + 0.09, D / 2 + 0.07, 0.08, 0.06, 0.005));
        x += 0.2;
      } else if (kind === 1) {
        // pile de torchons pliés
        for (let k = 0; k < 3; k++) g.add(rbox(M([0xd8e4f0, 0xf0d0d0, 0xe8e0c0, 0xc8dcc0][(k + row) % 4], 0.95), x + 0.08, yy + k * 0.055, D / 2, 0.3, 0.05, 0.26, 0.02));
        x += 0.36;
      } else if (kind === 2) {
        // petit pot de fleurs
        g.add(cyl(M(0xc8714a, 0.8), x, yy, D / 2, 0.06, 0.13, 0.08, 12));
        for (let k = 0; k < 5; k++) g.add(sph(M(k % 2 ? 0x6aa84a : 0x5a9a3a, 0.8), x + Math.cos(k * 1.3) * 0.05, yy + 0.17 + (k % 2) * 0.04, D / 2 + Math.sin(k * 1.3) * 0.05, 0.06));
        g.add(sph(M([0xf07f72, 0xffd060, 0xf4a6c0][row % 3], 0.6), x, yy + 0.24, D / 2, 0.04));
        x += 0.2;
      } else if (kind === 3) {
        // bougies trapues
        for (let k = 0; k < 2; k++) {
          g.add(cyl(M(0xfaf4e4, 0.7), x + k * 0.1, yy, D / 2 + (k ? 0.06 : -0.04), 0.04, 0.1 + k * 0.05, 0.04, 12));
          g.add(sph(M(0xffd080, 0.3, { emissive: 0xffb040, emissiveIntensity: 1 }), x + k * 0.1, yy + 0.13 + k * 0.05, D / 2 + (k ? 0.06 : -0.04), 0.015, 0.03, 0.015));
        }
        x += 0.26;
      } else {
        // panier d'osier
        g.add(rbox(M(0xc89a5a, 0.95), x + 0.1, yy, D / 2, 0.3, 0.2, 0.26, 0.04));
        for (let k = 0; k < 4; k++) g.add(box(M(0xa87a40, 0.95), x + 0.1, yy + 0.04 + k * 0.045, D / 2 + 0.131, 0.3, 0.012, 0.004));
        x += 0.36;
      }
      x += 0.04;
    }
  });
  // rangée du haut : grands bocaux et une lanterne
  for (let k = 0; k < Math.floor(len / 0.5); k++) {
    const x = -len / 2 + 0.3 + k * 0.5;
    if (k % 3 === 1) {
      g.add(box(M(0x3a3a40, 0.5), x, 1.98, D / 2, 0.16, 0.02, 0.16));
      g.add(box(M(0xfff0c0, 0.3, { emissive: 0xffc060, emissiveIntensity: 0.9 }), x, 2.07, D / 2, 0.11, 0.16, 0.11));
      g.add(cyl(M(0x3a3a40, 0.5), x, 2.15, D / 2, 0.02, 0.06, 0.09, 4));
    } else g.add(cyl(M(jarCols[(k + seed) % jarCols.length], 0.4), x, 1.945, D / 2, 0.09, 0.24, 0.09, 14));
  }
  return g;
}

/** tableau noir sur chevalet : « Bienvenue » et les nouvelles du jour */
function easel(lines: string[]) {
  const cv = document.createElement('canvas');
  cv.width = 160;
  cv.height = 200;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#2f3b34';
  c.fillRect(0, 0, 160, 200);
  for (let k = 0; k < 60; k++) {
    c.fillStyle = '#ffffff0a';
    c.fillRect(Math.random() * 160, Math.random() * 200, 18, 2);
  }
  c.fillStyle = '#f4f0e4';
  c.textAlign = 'center';
  c.font = 'bold 26px Nunito, sans-serif';
  c.fillText(lines[0], 80, 42);
  c.strokeStyle = '#f0c060';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(30, 54);
  c.quadraticCurveTo(80, 64, 130, 54);
  c.stroke();
  c.font = '18px Nunito, sans-serif';
  lines.slice(1).forEach((l, i) => c.fillText(l, 80, 92 + i * 28));
  c.fillStyle = '#f07f72';
  for (const [x, y] of [[26, 176], [134, 176]]) {
    for (let k = 0; k < 5; k++) {
      c.beginPath();
      c.arc(x + Math.cos((k * 2 * Math.PI) / 5) * 6, y + Math.sin((k * 2 * Math.PI) / 5) * 6, 4, 0, 7);
      c.fill();
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(),
    wd = woodD();
  const board = box(new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }), 0, 1.0, 0.03, 0.66, 0.82, 0.03);
  board.rotation.x = -0.18;
  g.add(board);
  const fr = new THREE.Group();
  fr.add(box(wd, 0, 0.41, 0, 0.74, 0.05, 0.05), box(wd, 0, -0.41, 0, 0.74, 0.05, 0.05), box(wd, 0.35, 0, 0, 0.05, 0.86, 0.05), box(wd, -0.35, 0, 0, 0.05, 0.86, 0.05));
  fr.position.set(0, 1.0, 0.03);
  fr.rotation.x = -0.18;
  g.add(fr);
  for (const sx of [-0.3, 0.3]) {
    const leg = box(wd, sx, 0.7, 0.1, 0.05, 1.45, 0.05);
    leg.rotation.x = -0.18;
    g.add(leg);
  }
  const back = box(wd, 0, 0.7, -0.22, 0.05, 1.45, 0.05);
  back.rotation.x = 0.25;
  g.add(back);
  g.add(box(wd, 0, 0.56, 0.12, 0.72, 0.04, 0.08));
  return g;
}

/** guirlande de fanions accrochée en festons le long d'un mur (pas au plafond) */
function bunting(len: number, y: number, seed: number) {
  const g = new THREE.Group(),
    cols = [0xf07f72, 0xffd060, 0x78bef0, 0x8ad08a, 0xf4a6c0, 0xc8a0f0],
    r = rnd(seed);
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.12, 0, 0, 0.12, 0, 0, 0, -0.24, 0], 3));
  tri.computeVertexNormals();
  const swag = 1.6,
    n = Math.floor(len / swag);
  for (let s = 0; s < n; s++) {
    const x0 = -len / 2 + s * swag + (len - n * swag) / 2;
    g.add(sph(M(0xb08458, 0.6), x0, y, 0.04, 0.03));
    for (let k = 0; k < 6; k++) {
      const t = (k + 0.5) / 6,
        x = x0 + t * swag,
        yy = y - Math.sin(t * Math.PI) * 0.22;
      const f = new THREE.Mesh(tri, M(cols[Math.floor(r() * cols.length)], 0.8, { side: THREE.DoubleSide }));
      f.position.set(x, yy, 0.05);
      g.add(f);
      const cord = box(M(0xf4eee0, 0.8), x - swag / 12, yy + 0.01, 0.05, swag / 6 + 0.02, 0.008, 0.008);
      cord.rotation.z = Math.cos(t * Math.PI) * 0.4;
      g.add(cord);
    }
  }
  return g;
}

/** lambris bas, cimaise et plinthes sur les deux murs de côté (le fond est couvert par les comptoirs) */
function sideWainscot(g: THREE.Group, w: number, d: number) {
  const pt = panelTex(0xe9dcc4);
  pt.repeat.set(d / 1.2, 1);
  const panel = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.75 }),
    rail = M(0xd8c4a0, 0.6),
    base = M(0x8a5e3c, 0.65);
  for (const s of [-1, 1]) {
    const x = s * (w / 2);
    g.add(box(panel, x - s * 0.012, 0.45, 0, 0.024, 0.9, d - 0.02));
    g.add(box(rail, x - s * 0.03, 0.92, 0, 0.05, 0.05, d));
    g.add(box(base, x - s * 0.035, 0.07, 0, 0.05, 0.14, d));
  }
}

/** habille la boutique 24 × 16 */
export function dressShop(g: THREE.Group, solid: Solid, w = 24, d = 16, hgt = 3.8) {
  const out = new THREE.Group();
  out.name = 'shopDeco';
  g.add(out);
  // tapis : grand tapis sous les nouveautés du jour, chemin depuis l'entrée
  const big = rug(10.4, 5.6, 0xe8d2b0, 0x9a4a3a, 0xc87a5a, 'losanges');
  big.position.set(1.3, 0.012, -2.0);
  out.add(big);
  const run = rug(1.5, 3.6, 0xd8b890, 0x5a7a5a, 0x8aa87a, 'rayures');
  run.position.set(0, 0.011, 3.6);
  out.add(run);
  const rl = rug(3.4, 2.4, 0xf0e0c8, 0x4a6a8a, 0x8ab0d0, 'rayures');
  rl.position.set(-8.5, 0.011, 4.2);
  out.add(rl);
  // lambris et fenêtres sur les côtés
  sideWainscot(out, w, d);
  for (const [s, z] of [
    [-1, 1.6],
    [1, -5.0],
  ] as const) {
    const win = cosyWindow(1.3, 1.25, s < 0 ? 0xe3b866 : 0x8fb98a, 0xfbf6ec);
    win.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
    win.position.set((s * w) / 2, 1.95, z);
    out.add(win);
  }
  for (const [s, z] of [
    [-1, -0.2],
    [-1, 3.4],
    [1, -6.4],
    [1, -3.6],
  ] as const) {
    const sc = sconce();
    sc.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
    sc.position.set((s * w) / 2 - s * 0.03, 2.2, z);
    out.add(sc);
  }
  // fanions en haut des trois murs
  const bb = bunting(w - 1, hgt - 0.35, 3);
  bb.position.z = -d / 2;
  out.add(bb);
  for (const s of [-1, 1]) {
    const bs = bunting(d - 1, hgt - 0.35, 7 + s);
    bs.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
    bs.position.x = (s * w) / 2;
    out.add(bs);
  }
  // étal de fruits au milieu de l'avant
  const ms = marketStand(21);
  ms.position.set(3.6, 0, 3.4);
  out.add(ms);
  solid(3.6 - 0.95, 3.6 + 0.95, 3.4 - 0.95, 3.4 + 0.95);
  // cagettes de légumes contre le muret de devant
  const cr = crateRow(4, 2);
  cr.position.set(3.8, 0, 7.45);
  out.add(cr);
  solid(3.8 - 1.5, 3.8 + 1.5, 7.15, 7.75);
  // étagères murales : « Bazar » à droite, « Maison » au fond à gauche
  const sh1 = wallShelf(4.2, 9);
  sh1.rotation.y = -Math.PI / 2;
  sh1.position.set(w / 2, 0, 2.4);
  out.add(sh1);
  solid(w / 2 - 0.45, w / 2, 2.4 - 2.15, 2.4 + 2.15);
  const sh2 = wallShelf(3.4, 4);
  sh2.rotation.y = Math.PI / 2;
  sh2.position.set(-w / 2, 0, -4.2);
  out.add(sh2);
  solid(-w / 2, -w / 2 + 0.45, -4.2 - 1.75, -4.2 + 1.75);
  // banc d'attente avec coussins et parapluies, à gauche de l'entrée
  const bn = bench();
  for (const [x, c] of [
    [-0.35, 0xf0a0a0],
    [0.35, 0x9ac0e0],
  ] as const)
    bn.add(rbox(M(c, 0.95), x, 0.5, 0.02, 0.5, 0.1, 0.38, 0.05));
  bn.rotation.y = Math.PI;
  bn.position.set(-7.6, 0, 7.15);
  out.add(bn);
  solid(-8.35, -6.85, 6.9, 7.45);
  const um = new THREE.Group();
  um.add(cyl(M(0x5a7a8a, 0.5), 0, 0, 0, 0.15, 0.5, 0.17, 16));
  for (let k = 0; k < 3; k++) {
    const st = cyl(M([0xf07f72, 0xffd060, 0x78bef0][k], 0.6), Math.cos(k * 2.1) * 0.05, 0.3, Math.sin(k * 2.1) * 0.05, 0.035, 0.55, 0.012, 8);
    st.rotation.z = (k - 1) * 0.12;
    um.add(st);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 10, Math.PI), M(0x6a4a2a, 0.6));
    h.position.set(Math.cos(k * 2.1) * 0.05 + 0.05, 0.88, Math.sin(k * 2.1) * 0.05);
    um.add(h);
  }
  um.position.set(-6.5, 0, 7.35);
  out.add(um);
  solid(-6.67, -6.33, 7.18, 7.52);
  // tableau noir près de la porte
  const ea = easel(['Bienvenue', 'Fruits du jour', 'Graines de saison', 'Nouveautés']);
  ea.position.set(-2.1, 0, 5.6);
  ea.rotation.y = 0.35;
  out.add(ea);
  solid(-2.5, -1.7, 5.3, 5.9);
  bakeStatic(out);
  return out;
}

/** décor fixe : fusionne toutes les pièces d'un même matériau en un seul mesh (≈ 1 100 objets → quelques dizaines) */
function bakeStatic(root: THREE.Group) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const drop: THREE.Object3D[] = [];
  root.traverse((o: any) => {
    if (!o.isMesh || Array.isArray(o.material) || o.isInstancedMesh) return;
    for (let p = o; p && p !== root; p = p.parent) if (p.userData?.live) return;
    const mat = o.material as any;
    let gm = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    if (gm.index) gm = gm.toNonIndexed();
    for (const k of Object.keys(gm.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'uv' && mat.map)) gm.deleteAttribute(k);
    if (!gm.attributes.normal) gm.computeVertexNormals();
    if (mat.map && !gm.attributes.uv) return;
    (by.get(mat) ?? by.set(mat, []).get(mat)!).push(gm);
    drop.push(o);
  });
  for (const o of drop) o.parent?.remove(o);
  const kill: THREE.Object3D[] = [];
  root.traverse((o) => { if (o !== root && !(o as any).isMesh && o.children.length === 0) kill.push(o); });
  for (const o of kill) o.parent?.remove(o);
  for (const [mat, list] of by) {
    const merged = list.length > 1 ? mergeGeometries(list, false) : list[0];
    if (!merged) continue;
    const m = new THREE.Mesh(merged, mat);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
  }
}

/** horloge murale ronde dont les aiguilles suivent l'heure du jeu (le groupe regarde vers +z) */
export function wallClock(r = 0.3) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#fbf4e2';
  c.beginPath();
  c.arc(64, 64, 62, 0, 7);
  c.fill();
  c.fillStyle = '#5a3e26';
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    c.beginPath();
    c.arc(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50, k % 3 ? 2.5 : 4.5, 0, 7);
    c.fill();
  }
  c.font = 'bold 15px Georgia, serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const [k, txt] of [[0, '12'], [3, '3'], [6, '6'], [9, '9']] as const) {
    const a = (k / 12) * Math.PI * 2;
    c.fillText(txt, 64 + Math.sin(a) * 37, 64 - Math.cos(a) * 37);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.13, 8, 32), M(0x7a5133, 0.5));
  rim.position.z = 0.04;
  g.add(rim);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.03, 32), M(0x7a5133, 0.6));
  plate.rotation.x = Math.PI / 2;
  plate.position.z = 0.015;
  g.add(plate);
  const face = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
  face.position.z = 0.035;
  g.add(face);
  const ink = M(0x3a2a1a, 0.5);
  const hand = (len: number, wid: number, z: number) => {
    const p = new THREE.Group();
    const b = box(ink, 0, len / 2 - len * 0.12, 0, wid, len, 0.008);
    p.add(b);
    p.position.z = z;
    g.add(p);
    return p;
  };
  const hh = hand(r * 0.5, r * 0.07, 0.045),
    mh = hand(r * 0.78, r * 0.045, 0.052);
  g.add(sph(M(0xc79a4a, 0.3, { metalness: 0.6 }), 0, 0, 0.058, r * 0.07));
  g.userData.live = true; // bakeStatic ne la fusionne pas
  // les aiguilles se règlent juste avant chaque dessin de l'horloge
  face.onBeforeRender = () => {
    const f = (window as any).__forceHour;
    const h = f ?? gameTime().h;
    mh.rotation.z = -((h % 1) * Math.PI * 2);
    hh.rotation.z = -(((h % 12) / 12) * Math.PI * 2);
  };
  return g;
}

/** présentoir à dépliants contre un mur (regarde vers +z) */
function brochureRack() {
  const g = new THREE.Group(),
    wd = woodD();
  g.add(box(wd, 0, 0.7, 0.02, 0.62, 1.4, 0.04));
  for (const sx of [-1, 1]) g.add(box(wd, sx * 0.3, 0.7, 0.12, 0.03, 1.4, 0.22));
  const cols = [0x78bef0, 0xf07f72, 0x8ad08a, 0xffd060, 0xc8a0f0, 0xf4a6c0];
  for (let row = 0; row < 4; row++) {
    const y = 0.32 + row * 0.3;
    g.add(box(M(0xa9744a, 0.75), 0, y - 0.1, 0.17, 0.58, 0.02, 0.12));
    g.add(box(M(0xa9744a, 0.75), 0, y - 0.04, 0.225, 0.58, 0.1, 0.012));
    for (let k = 0; k < 3; k++) {
      const b = box(M(cols[(row * 3 + k) % cols.length], 0.85), -0.18 + k * 0.18, y + 0.02, 0.16, 0.15, 0.22, 0.012);
      b.rotation.x = -0.18;
      g.add(b);
      g.add(box(M(0xffffff, 0.9), -0.18 + k * 0.18, y + 0.07, 0.168, 0.11, 0.04, 0.004));
    }
  }
  return g;
}

/** boîte à idées sur pied, avec fente et petit cahier */
function ideaBox() {
  const g = new THREE.Group();
  g.add(cyl(woodD(), 0, 0, 0, 0.2, 0.04, 0.22, 14));
  g.add(cyl(woodD(), 0, 0, 0, 0.04, 0.95, 0.04, 8));
  g.add(rbox(M(0xd8604a, 0.6), 0, 0.95, 0, 0.42, 0.34, 0.32, 0.04));
  g.add(box(M(0x3a2a1a, 0.6), 0, 1.24, 0.03, 0.2, 0.012, 0.03));
  const roofL = box(M(0x9a3a2a, 0.6), 0, 1.33, 0, 0.5, 0.04, 0.4);
  g.add(roofL);
  g.add(box(M(0xfff6e0, 0.8), 0, 1.1, 0.165, 0.28, 0.12, 0.004));
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 48;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#fff6e0';
  c.fillRect(0, 0, 128, 48);
  c.fillStyle = '#7a3a2a';
  c.font = 'bold 22px Nunito, sans-serif';
  c.textAlign = 'center';
  c.fillText('Vos idées', 64, 32);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  g.add(box(new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), 0, 1.04, 0.163, 0.3, 0.11, 0.006));
  // crayon attaché et carnet sur la tablette
  g.add(box(M(0xa9744a, 0.75), 0, 0.72, 0.15, 0.36, 0.03, 0.24));   // la tablette va jusqu'au pied (elle flottait à 9 cm)
  g.add(box(M(0xf4eee0, 0.9), -0.06, 0.745, 0.2, 0.14, 0.02, 0.1));
  const pen = cyl(M(0xffd060, 0.6), 0.1, 0.75, 0.2, 0.008, 0.14, 0.008, 6);
  pen.rotation.z = Math.PI / 2;
  g.add(pen);
  return g;
}

/** service à thé sur un plateau */
function teaSet() {
  const g = new THREE.Group(),
    porc = M(0xfbf6ec, 0.35),
    blue = M(0x6a9ac8, 0.4);
  g.add(rbox(M(0x9a6a43, 0.6), 0, 0, 0, 0.42, 0.02, 0.3, 0.01));
  g.add(sph(porc, 0, 0.09, 0, 0.08, 0.07, 0.08));
  g.add(cyl(blue, 0, 0.085, 0, 0.081, 0.015, 0.081, 16));
  g.add(sph(porc, 0, 0.16, 0, 0.025));
  const sp = cyl(porc, 0.08, 0.06, 0, 0.012, 0.09, 0.02, 6);
  sp.rotation.z = -0.9;
  g.add(sp);
  for (const [x, z] of [
    [-0.14, 0.08],
    [0.14, 0.08],
  ]) {
    g.add(cyl(porc, x, 0.02, z, 0.045, 0.006, 0.045, 14));
    g.add(cyl(porc, x, 0.025, z, 0.03, 0.05, 0.035, 12));
    g.add(cyl(M(0x9a5a2a, 0.3), x, 0.068, z, 0.031, 0.004, 0.031, 12));
  }
  return g;
}

/** habille la mairie 11 × 8 : chemin, coin d'attente, présentoir, boîte à idées, horloge, photos, appliques */
export function dressMairie(g: THREE.Group, solid: Solid) {
  const out = new THREE.Group();
  out.name = 'mairieDeco';
  g.add(out);
  const run = rug(1.3, 1.9, 0xe8d2b0, 0x2e6a5a, 0x7aa890, 'rayures');
  run.position.set(0, 0.011, 3.0);
  out.add(run);
  // coin d'attente à droite devant : deux fauteuils, petite table, thé
  const furn = (id: string, x: number, z: number, ry: number) => {
    const od = objDef(id);
    if (!od) return;
    const m = od.make();
    m.position.set(x, 0, z);
    m.rotation.y = ry;
    out.add(m);
  };
  const wr = rug(2.8, 1.8, 0xf0e0c8, 0xb05a4a, 0xd89a7a, 'losanges');
  wr.position.set(3.2, 0.011, 2.65);
  out.add(wr);
  furn('f_armchair_pillows', 2.25, 2.65, Math.PI / 2);
  furn('f_armchair_pillows', 4.15, 2.65, -Math.PI / 2);
  furn('f_table_small', 3.2, 2.65, 0);
  const ts = teaSet();
  ts.position.set(3.2, 0.52, 2.65);
  out.add(ts);
  solid(1.8, 4.6, 2.15, 3.15);
  // présentoir à dépliants contre le mur de droite, derrière le coin d'attente
  const br = brochureRack();
  br.rotation.y = -Math.PI / 2;
  br.position.set(5.47, 0, 2.55);
  out.add(br);
  // boîte à idées à gauche de l'entrée
  const ib = ideaBox();
  ib.position.set(-2.6, 0, 3.2);
  out.add(ib);
  solid(-2.85, -2.35, 2.95, 3.45);
  // horloge et photos encadrées au-dessus du lambris
  const ck = wallClock();
  ck.rotation.y = -Math.PI / 2;
  ck.position.set(5.47, 2.35, 2.55);
  out.add(ck);
  for (const [z, sd] of [
    [-2.2, 5],
    [-0.9, 9],
  ]) {
    const p = painting(sd, 0.9, 0.7);
    p.rotation.y = Math.PI / 2;
    p.position.set(-5.47, 2.05, z);
    out.add(p);
  }
  for (const [s, z] of [
    [-1, 0.6],
    [1, -0.2],
  ] as const) {
    const sc = sconce();
    sc.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
    sc.position.set(s * 5.47, 2.15, z);
    out.add(sc);
  }
  bakeStatic(out);
  return out;
}

/** poteau doré de cordon de musée */
function stanchion() {
  const g = new THREE.Group(),
    gold = M(0xd4aa50, 0.3, { metalness: 0.7 });
  g.add(cyl(gold, 0, 0, 0, 0.16, 0.04, 0.18, 18));
  g.add(cyl(gold, 0, 0.04, 0, 0.03, 0.86, 0.03, 10));
  g.add(sph(gold, 0, 0.94, 0, 0.055));
  return g;
}
/** cordon de velours en feston entre deux poteaux (le long de z) */
function velvetRope(len: number) {
  const pts: THREE.Vector3[] = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12;
    pts.push(new THREE.Vector3(0, 0.88 - Math.sin(t * Math.PI) * 0.14, t * len));
  }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.032, 8), M(0xb8282e, 0.6));
  m.castShadow = true;
  return m;
}
/** ammonite sur colonne, avec plaque */
function ammonitePedestal() {
  const g = new THREE.Group(),
    marble = M(0xf2ece0, 0.45),
    dark = M(0x4a3a2e, 0.6);
  g.add(rbox(marble, 0, 0, 0, 0.7, 0.12, 0.7, 0.03));
  g.add(cyl(marble, 0, 0.12, 0, 0.24, 0.82, 0.24, 20));
  g.add(rbox(marble, 0, 0.94, 0, 0.64, 0.1, 0.64, 0.03));
  g.add(rbox(dark, 0, 1.04, 0, 0.5, 0.05, 0.4, 0.02));
  const pts: THREE.Vector3[] = [];
  for (let k = 0; k <= 80; k++) {
    const a = (k / 80) * Math.PI * 5.2,
      r = 0.02 + 0.0105 * a;
    pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 120, 0.034, 8);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  // la coquille s'épaissit vers l'extérieur
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      d = Math.hypot(x, y);
    pos.setZ(i, pos.getZ(i) * (0.6 + d * 3.2));
  }
  geo.computeVertexNormals();
  const am = new THREE.Mesh(geo, M(0xc89a62, 0.55));
  am.position.set(0, 1.27, 0);
  am.castShadow = true;
  g.add(am);
  g.add(box(dark, 0, 1.1, 0.02, 0.06, 0.08, 0.06));
  const cv = document.createElement('canvas');
  cv.width = 160;
  cv.height = 48;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#d8b25a';
  c.fillRect(0, 0, 160, 48);
  c.fillStyle = '#3a2a1a';
  c.font = 'bold 20px Georgia, serif';
  c.textAlign = 'center';
  c.fillText('Ammonite', 80, 30);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const pl = box(new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.3 }), 0, 0.72, 0.245, 0.3, 0.09, 0.012);
  g.add(pl);
  return g;
}
/** banquette ronde capitonnée avec une grande plante au centre */
function roundBench() {
  const g = new THREE.Group(),
    velvet = M(0x2e6a5a, 0.9),
    wd = woodD();
  g.add(cyl(wd, 0, 0, 0, 1.0, 0.12, 1.02, 32));
  g.add(cyl(velvet, 0, 0.12, 0, 0.98, 0.3, 0.98, 32));
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    g.add(sph(M(0x1f4a3e, 0.8), Math.cos(a) * 0.7, 0.425, Math.sin(a) * 0.7, 0.025, 0.01, 0.025));
  }
  g.add(cyl(M(0xf2ece0, 0.5), 0, 0.42, 0, 0.42, 0.42, 0.46, 24));
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2,
      leaf = sph(M(k % 2 ? 0x5a9a3a : 0x6aae46, 0.8), Math.cos(a) * 0.28, 1.15 + (k % 3) * 0.12, Math.sin(a) * 0.28, 0.2, 0.32, 0.12);
    leaf.rotation.set(Math.sin(a) * 0.6, -a, Math.cos(a) * 0.6);
    g.add(leaf);
  }
  g.add(cyl(M(0x6a8a3a, 0.8), 0, 0.84, 0, 0.04, 0.4, 0.05, 8));
  g.add(sph(M(0x5a9a3a, 0.8), 0, 1.45, 0, 0.22, 0.28, 0.22));
  return g;
}
/** urne à dons en bois et laiton */
function donationBox() {
  const g = new THREE.Group(),
    brass = M(0xd4aa50, 0.3, { metalness: 0.7 });
  g.add(rbox(woodD(), 0, 0, 0, 0.44, 0.9, 0.44, 0.03));
  g.add(rbox(M(0xa9744a, 0.7), 0, 0.9, 0, 0.5, 0.06, 0.5, 0.02));
  g.add(box(brass, 0, 0.935, 0, 0.22, 0.01, 0.04));
  g.add(box(M(0x2a1a10, 0.6), 0, 0.94, 0, 0.18, 0.005, 0.015));
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 64;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#d8b25a';
  c.fillRect(0, 0, 128, 64);
  c.strokeStyle = '#7a5a2a';
  c.lineWidth = 4;
  c.strokeRect(4, 4, 120, 56);
  c.fillStyle = '#3a2a1a';
  c.font = 'bold 22px Georgia, serif';
  c.textAlign = 'center';
  c.fillText('Merci', 64, 30);
  c.font = '14px Georgia, serif';
  c.fillText('pour vos dons', 64, 50);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  g.add(box(new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.3 }), 0, 0.62, 0.225, 0.3, 0.15, 0.01));
  return g;
}

/** habille le grand hall du musée (14 × 14, centré) : cordons, ammonite, banquette, urne, plan, présentoir, tableaux */
export function dressMuseumHall(g: THREE.Group, block: Solid) {
  const out = new THREE.Group();
  out.name = 'museeDeco';
  g.add(out);
  for (const sx of [-1, 1]) {
    const x = sx * 1.55,
      zs = [1.0, 2.25, 3.5];
    for (const z of zs) {
      const p = stanchion();
      p.position.set(x, 0, z);
      out.add(p);
    }
    for (let k = 0; k < zs.length - 1; k++) {
      const r = velvetRope(zs[k + 1] - zs[k]);
      r.position.set(x, 0, zs[k]);
      out.add(r);
    }
    block(x - 0.12, x + 0.12, zs[0] - 0.12, zs[zs.length - 1] + 0.12);
  }
  const am = ammonitePedestal();
  am.position.set(-4.4, 0, 2.6);
  out.add(am);
  block(-4.8, -4.0, 2.2, 3.0);
  const rb = roundBench();
  rb.position.set(4.4, 0, 2.6);
  out.add(rb);
  block(3.35, 5.45, 1.55, 3.65);
  const db = donationBox();
  db.position.set(-4.4, 0, 0.2);
  out.add(db);
  block(-4.65, -4.15, -0.05, 0.45);
  const pl = easel(['Musée', 'Aquarium : à gauche', 'Insectes : à droite', 'Fossiles : étage']);
  pl.position.set(2.7, 0, 5.4);
  pl.rotation.y = -0.3;
  out.add(pl);
  block(2.3, 3.1, 5.1, 5.7);
  const br = brochureRack();
  br.position.set(-3.4, 0, -6.98);
  out.add(br);
  for (const [x, sd] of [
    [-4.9, 12],
    [4.4, 17],
  ]) {
    const p = painting(sd, 1.7, 1.15);
    p.position.set(x, 2.75, -6.98);
    out.add(p);
  }
  bakeStatic(out);
  return out;
}

/** affiche de voyage encadrée : ciel, mer, île, nom de la destination (le groupe regarde vers +z) */
function travelPoster(name: string, sky: string, sea: string, seed: number) {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 176;
  const c = cv.getContext('2d')!;
  const gr = c.createLinearGradient(0, 0, 0, 110);
  gr.addColorStop(0, sky);
  gr.addColorStop(1, '#fff4d8');
  c.fillStyle = gr;
  c.fillRect(0, 0, 128, 176);
  c.fillStyle = '#ffd060';
  c.beginPath();
  c.arc(30 + (seed % 3) * 30, 40, 16, 0, 7);
  c.fill();
  c.fillStyle = sea;
  c.fillRect(0, 100, 128, 76);
  c.fillStyle = '#f1dca0';
  c.beginPath();
  c.ellipse(64, 104, 38, 9, 0, 0, 7);
  c.fill();
  c.fillStyle = '#5aa04a';
  c.beginPath();
  c.ellipse(64, 96, 26, 14, 0, Math.PI, 0);
  c.fill();
  c.strokeStyle = '#7a5a3a';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(80, 100);
  c.quadraticCurveTo(84, 80, 78, 66);
  c.stroke();
  c.fillStyle = '#4a9a3a';
  for (let k = 0; k < 5; k++) {
    c.beginPath();
    c.ellipse(78 + Math.cos(k * 1.25) * 9, 66 + Math.sin(k * 1.25) * 4, 10, 3, k * 1.25, 0, 7);
    c.fill();
  }
  c.fillStyle = '#ffffff';
  c.fillRect(0, 136, 128, 40);
  c.fillStyle = '#2a4a5a';
  c.font = 'bold 18px Georgia, serif';
  c.textAlign = 'center';
  c.fillText(name, 64, 162);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  g.add(box(M(0x7a5133, 0.6), 0, 0, 0.015, 0.78, 1.04, 0.03));
  g.add(box(new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), 0, 0, 0.033, 0.66, 0.92, 0.006));
  return g;
}
/** valise à coins arrondis, avec poignée et sangle */
function suitcase(col: number, w: number, h: number, d: number) {
  const g = new THREE.Group();
  g.add(rbox(M(col, 0.6), 0, 0, 0, w, h, d, 0.05));
  g.add(box(M(0x6a4a2a, 0.7), 0, h / 2, 0, w + 0.01, 0.04, d + 0.01));
  const hd = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), M(0x3a2a1a, 0.6));
  hd.position.set(0, h + 0.005, 0);
  g.add(hd);
  g.add(box(M(0xfff6e0, 0.9), w * 0.25, h * 0.6, d / 2 + 0.003, w * 0.22, h * 0.18, 0.004));
  return g;
}
/** chariot à bagages chargé */
function luggageTrolley() {
  const g = new THREE.Group(),
    metal = M(0xb8c0cc, 0.3, { metalness: 0.6 }),
    dark = M(0x3a3a40, 0.6);
  g.add(box(metal, 0, 0.18, 0, 0.7, 0.04, 1.1));
  for (const sx of [-1, 1]) {
    g.add(box(metal, sx * 0.33, 0.6, -0.52, 0.03, 0.85, 0.03));
    for (const sz of [-1, 1]) {
      const wh = cyl(dark, sx * 0.3, 0.02, sz * 0.45, 0.07, 0.04, 0.07, 12);
      wh.rotation.z = Math.PI / 2;
      wh.position.y = 0.08;
      g.add(wh);
    }
  }
  const bar = cyl(M(0xd8604a, 0.5), 0, 1.02, -0.52, 0.025, 0.7, 0.025, 8);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.02, -0.52);
  g.add(bar);
  const a = suitcase(0x4a8ab8, 0.6, 0.42, 0.8);
  a.position.y = 0.2;
  g.add(a);
  const b = suitcase(0xf0a040, 0.46, 0.3, 0.6);
  b.position.set(0.02, 0.62, 0.05);
  b.rotation.y = 0.2;
  g.add(b);
  const c = suitcase(0xd86070, 0.32, 0.2, 0.42);
  c.position.set(-0.04, 0.92, 0.0);
  c.rotation.y = -0.3;
  g.add(c);
  return g;
}
/** poteau indicateur en bois avec flèches vers les îles */
function signpost(names: string[]) {
  const g = new THREE.Group(),
    wd = woodD();
  g.add(cyl(M(0x8a8a90, 0.8), 0, 0, 0, 0.3, 0.1, 0.34, 14));
  g.add(cyl(wd, 0, 0.1, 0, 0.06, 2.3, 0.06, 10));
  // vraie planche en forme de flèche, clouée au poteau par son bout droit ; le texte se lit des deux côtés
  const sh = new THREE.Shape();
  sh.moveTo(-0.08, -0.1);
  sh.lineTo(0.68, -0.1);
  sh.lineTo(0.82, 0);
  sh.lineTo(0.68, 0.1);
  sh.lineTo(-0.08, 0.1);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false });
  geo.translate(0, 0, 0.05);
  names.forEach((n, i) => {
    const col = ['#f0c060', '#9ac8e8', '#a8d898', '#f4b0b0'][i % 4],
      cv = document.createElement('canvas');
    cv.width = 192;
    cv.height = 48;
    const c = cv.getContext('2d')!;
    c.fillStyle = col;
    c.fillRect(0, 0, 192, 48);
    c.fillStyle = '#3a2a1a';
    c.font = 'bold 26px Nunito, sans-serif';
    c.textAlign = 'center';
    c.fillText(n, 96, 33);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    const pan = new THREE.Group(),
      pl = new THREE.Mesh(geo, [M(new THREE.Color(col).getHex(), 0.8), M(0xa9744a)]),
      m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
    pl.castShadow = true;
    pan.add(pl);
    for (const back of [0, 1]) {
      const tx = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.165), m);
      tx.position.set(0.35, 0, back ? 0.048 : 0.092);
      tx.rotation.y = back * Math.PI;
      pan.add(tx);
    }
    pan.position.y = 2.1 - i * 0.32;
    pan.rotation.y = (i % 2 ? Math.PI : 0) + (i - 1) * 0.5;
    g.add(pan);
  });
  return g;
}
/** rose des vents incrustée au sol */
function compassRug(r: number) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#e8d6b4';
  c.beginPath();
  c.arc(128, 128, 126, 0, 7);
  c.fill();
  c.strokeStyle = '#356373';
  c.lineWidth = 8;
  c.beginPath();
  c.arc(128, 128, 118, 0, 7);
  c.stroke();
  c.lineWidth = 2;
  c.beginPath();
  c.arc(128, 128, 104, 0, 7);
  c.stroke();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2,
      L = k % 2 ? 62 : 96;
    c.fillStyle = k % 2 ? '#c8a060' : k === 0 ? '#d8604a' : '#356373';
    c.beginPath();
    c.moveTo(128 + Math.sin(a) * L, 128 - Math.cos(a) * L);
    c.lineTo(128 + Math.sin(a + 0.35) * 18, 128 - Math.cos(a + 0.35) * 18);
    c.lineTo(128, 128);
    c.lineTo(128 + Math.sin(a - 0.35) * 18, 128 - Math.cos(a - 0.35) * 18);
    c.closePath();
    c.fill();
  }
  c.fillStyle = '#356373';
  c.font = 'bold 22px Georgia, serif';
  c.textAlign = 'center';
  c.fillText('N', 128, 30);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.016, 48), [M(0x356373, 0.8), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }), M(0x356373, 0.8)]);
  m.position.y = 0.01;
  m.receiveShadow = true;
  return m;
}

/** habille l'aéroport 18 × 13 : rose des vents, chariot à bagages, valises, poteau des îles, affiches, lambris */
export function dressAirport(g: THREE.Group, solid: Solid) {
  const out = new THREE.Group();
  out.name = 'aeroDeco';
  g.add(out);
  const cr = compassRug(1.7);
  cr.position.set(1.0, 0, 1.7);
  out.add(cr);
  sideWainscot(out, 18, 13);
  const tr = luggageTrolley();
  tr.position.set(3.4, 0, 4.2);
  tr.rotation.y = -0.5;
  out.add(tr);
  solid(2.8, 4.0, 3.5, 4.9);
  // pile de valises et malle près de l'entrée
  const pile = new THREE.Group();
  const s1 = suitcase(0x6a9a5a, 0.8, 0.5, 0.5);
  pile.add(s1);
  const s2 = suitcase(0xe8c070, 0.6, 0.36, 0.42);
  s2.position.set(0.05, 0.5, 0);
  s2.rotation.y = 0.25;
  pile.add(s2);
  const s3 = suitcase(0x4a6a9a, 0.5, 0.6, 0.24);
  s3.position.set(0.8, 0, 0.1);
  s3.rotation.y = -0.4;
  pile.add(s3);
  pile.position.set(-3.4, 0, 5.2);
  out.add(pile);
  solid(-3.9, -2.3, 4.85, 5.6);
  const sp = signpost(['Île Fleurie', 'Île Mystère', 'Île Tropicale', 'Maison']);
  sp.position.set(-6.4, 0, 4.6);
  out.add(sp);
  solid(-6.75, -6.05, 4.25, 4.95);
  const P: [number, number, string, string, string][] = [
    [-1, 0.0, 'Île Fleurie', '#f4b0c8', '#5ab0d8'],
    [-1, 3.6, 'Île Tropicale', '#8ac8f0', '#3a9ac8'],
    [1, 4.3, 'Île Mystère', '#b8a0e0', '#4a7ab8'],
  ];
  P.forEach(([s, z, n, sky, sea], i) => {
    const p = travelPoster(n, sky, sea, i);
    p.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
    p.position.set(s * 9 - s * 0.01, 1.95, z);
    out.add(p);
  });
  bakeStatic(out);
  return out;
}

/** tas de bûches rangées contre un mur (le long de z) */
function woodpile(len: number, seed: number) {
  const g = new THREE.Group(),
    r = rnd(seed),
    bark = M(0x7a5133, 0.95),
    cut = M(0xe0b884, 0.9);
  g.add(box(woodD(), 0, 0.03, 0, 0.6, 0.06, len));
  for (let row = 0; row < 4; row++)
    for (let k = 0; k < Math.floor(len / 0.2) - (row % 2); k++) {
      const z = -len / 2 + 0.12 + k * 0.2 + (row % 2) * 0.1,
        y = 0.14 + row * 0.17,
        rad = 0.075 + r() * 0.02;
      const lg = cyl(bark, 0, 0, 0, rad, 0.56, rad * 0.95, 9);
      lg.rotation.z = Math.PI / 2;
      lg.position.set(-0.28 + (r() - 0.5) * 0.05, y, z);
      g.add(lg);
      const c = cyl(cut, 0, 0, 0, rad * 0.86, 0.01, rad * 0.86, 9);
      c.rotation.z = Math.PI / 2;
      c.position.set(0.29, y, z);
      g.add(c);
    }
  return g;
}
/** sac à dos et sacs de couchage roulés, posés au sol */
function campKit() {
  const g = new THREE.Group();
  const bp = new THREE.Group();
  bp.add(rbox(M(0xd8604a, 0.8), 0, 0, 0, 0.42, 0.55, 0.26, 0.08));
  bp.add(rbox(M(0xb84a3a, 0.8), 0, 0.42, 0.02, 0.42, 0.18, 0.28, 0.06));
  bp.add(rbox(M(0xb84a3a, 0.8), 0, 0.12, 0.15, 0.3, 0.2, 0.08, 0.03));
  for (const sx of [-0.12, 0.12]) bp.add(box(M(0x3a2a1a, 0.7), sx, 0.3, -0.14, 0.04, 0.45, 0.02));
  bp.position.set(-0.3, 0, 0);
  bp.rotation.y = 0.4;
  g.add(bp);
  [0x4a7ab8, 0x6a9a5a].forEach((c, i) => {
    const sb = cyl(M(c, 0.85), 0, 0, 0, 0.16, 0.6, 0.16, 16);
    sb.rotation.z = Math.PI / 2;
    sb.position.set(0.35, 0.16 + i * 0.3, 0.05 - i * 0.05);
    sb.rotation.y = 0.2 * i;
    g.add(sb);
    for (const sx of [-0.18, 0.18]) {
      const st = cyl(M(0x3a2a1a, 0.7), 0, 0, 0, 0.165, 0.03, 0.165, 16);
      st.rotation.z = Math.PI / 2;
      st.position.set(0.35 + sx, 0.16 + i * 0.3, 0.05 - i * 0.05);
      g.add(st);
    }
  });
  return g;
}
/** deux pagaies croisées au mur (le groupe regarde vers +z) */
function paddles() {
  const g = new THREE.Group();
  [0.6, -0.6].forEach((a, i) => {
    const p = new THREE.Group();
    p.add(cyl(M(0xc9965c, 0.7), 0, -0.7, 0, 0.025, 1.3, 0.025, 8));
    p.add(rbox(M(i ? 0x3a8aa8 : 0xd8604a, 0.6), 0, -0.62, 0, 0.2, 0.42, 0.03, 0.06));
    p.add(box(M(0xf4eee0, 0.7), 0, 0.5, 0, 0.12, 0.04, 0.04));
    p.rotation.z = a;
    p.position.z = 0.04 + i * 0.03;
    g.add(p);
  });
  return g;
}

/** habille l'accueil du camping 9 × 7 : tapis à carreaux, tas de bûches, sac et duvets, pagaies, appliques (remplacent les lanternes du plafond) */
export function dressCampReception(g: THREE.Group, solid: Solid) {
  const out = new THREE.Group();
  out.name = 'campDeco';
  g.add(out);
  const rg = rug(2.6, 1.7, 0xc84a3a, 0x3a5a3a, 0xe8c070, 'rayures');
  rg.position.set(2.0, 0.011, 0.7);
  out.add(rg);
  const wp = woodpile(1.3, 4);
  wp.position.set(4.12, 0, 1.25);
  out.add(wp);
  solid(3.8, 4.5, 0.6, 1.9);
  const kit = campKit();
  kit.position.set(2.3, 0, 1.0);
  out.add(kit);
  solid(1.8, 2.8, 0.75, 1.3);
  const pd = paddles();
  pd.rotation.y = Math.PI / 2;
  pd.position.set(-4.46, 1.85, 0.75);
  out.add(pd);
  for (const [s, z] of [
    [-1, 1.9],
    [1, 1.2],
  ] as const) {
    const sc = sconce();
    sc.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
    sc.position.set(s * 4.47, 2.15, z);
    out.add(sc);
  }
  bakeStatic(out);
  return out;
}
