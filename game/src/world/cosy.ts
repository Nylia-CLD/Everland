import * as THREE from 'three';
import { M, box, cyl, rbox, sph } from './props';
import { gameTime } from '../core/clock';

// Maisons chaleureuses (21/12, critique visuelle « la maison est une boîte vide ») :
// architecture fixe qui ne gêne jamais les meubles (tout est collé aux murs, rien au plafond,
// rien de solide) : plinthes, cimaise, lambris bas, poteaux d'angle et sablières en bois,
// vraies fenêtres avec vue sur le jardin, rideaux à plis, embrasses, tringles, appliques,
// taches de soleil au sol, tableau et paillasson tissé.

const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
const rnd = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

/** vue peinte derrière la vitre : ciel, nuages, collines, haie et fleurs (texture partagée) */
const viewTex: Record<string, THREE.CanvasTexture> = {};
/** la nuit, la vitre montre un ciel étoilé avec la lune (on sait l'heure à chaque entrée dans la maison) */
export function isNight() {
  const f = (window as any).__forceHour;
  const h = f ?? gameTime().h;
  return h >= 19.5 || h < 5.5;
}
function gardenView(night = false) {
  const key = night ? 'n' : 'j';
  if (viewTex[key]) return viewTex[key];
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 160;
  const c = cv.getContext('2d')!;
  const sky = c.createLinearGradient(0, 0, 0, 160);
  sky.addColorStop(0, night ? '#13213f' : '#8fc6ea');
  sky.addColorStop(0.55, night ? '#2a3d66' : '#d4ecf6');
  sky.addColorStop(1, night ? '#4a5a7e' : '#f4f0dc');
  c.fillStyle = sky;
  c.fillRect(0, 0, 128, 160);
  if (night) {
    const rs = rnd(3);
    c.fillStyle = '#fff8d8';
    for (let k = 0; k < 40; k++) c.fillRect(rs() * 128, rs() * 90, 1.2, 1.2);
    c.beginPath();
    c.arc(92, 30, 11, 0, 7);
    c.fill();
    c.fillStyle = '#2a3d66';
    c.beginPath();
    c.arc(97, 26, 10, 0, 7);
    c.fill();
  } else {
    c.fillStyle = '#ffffffcc';
    for (const [x, y, r] of [[30, 34, 11], [42, 30, 14], [56, 36, 10], [94, 54, 9], [104, 50, 12]]) {
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    }
  }
  c.fillStyle = night ? '#3c5a52' : '#a9cf8c';
  c.beginPath();
  c.moveTo(0, 112);
  for (let x = 0; x <= 128; x += 4) c.lineTo(x, 104 - 10 * Math.sin(x * 0.045) - 5 * Math.sin(x * 0.13));
  c.lineTo(128, 160);
  c.lineTo(0, 160);
  c.fill();
  const r = rnd(7);
  for (let k = 0; k < 9; k++) {
    // arbres ronds au loin
    const x = 6 + k * 14 + r() * 6,
      y = 104 + r() * 6;
    c.fillStyle = night ? '#2b2a30' : '#7a5236';
    c.fillRect(x - 1.5, y - 2, 3, 10);
    c.fillStyle = night ? ['#26443c', '#2d4d43', '#203a34'][k % 3] : ['#5f9a4c', '#6eab55', '#4f8a44'][k % 3];
    c.beginPath();
    c.arc(x, y - 6, 7 + r() * 3, 0, 7);
    c.fill();
  }
  c.fillStyle = night ? '#24403a' : '#5c9447';
  c.fillRect(0, 128, 128, 32);
  for (let k = 0; k < 70; k++) {
    // fleurs de la haie (lucioles la nuit)
    c.fillStyle = night ? (k % 4 ? '#2f4d44' : '#f6f0a0') : ['#f4a3b5', '#fff3a6', '#ffffff', '#c7a6f0', '#ff9a7a'][k % 5];
    c.beginPath();
    c.arc(r() * 128, 130 + r() * 28, 1.6, 0, 7);
    c.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return (viewTex[key] = t);
}

/** lambris : planches verticales peintes (texture répétée) */
export function panelTex(color: number) {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 64;
  const c = cv.getContext('2d')!;
  c.fillStyle = hex(color);
  c.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 16) {
    c.fillStyle = '#00000022';
    c.fillRect(x, 0, 1.5, 64);
    c.fillStyle = '#ffffff30';
    c.fillRect(x + 1.5, 0, 1.5, 64);
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** paillasson tissé à franges */
function matTex() {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 64;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#b88a52';
  c.fillRect(0, 0, 128, 64);
  for (let y = 0; y < 64; y += 4) {
    c.fillStyle = y % 8 ? '#a87a46' : '#c99a60';
    c.fillRect(0, y, 128, 2);
  }
  c.strokeStyle = '#7d5530';
  c.lineWidth = 4;
  c.strokeRect(8, 8, 112, 48);
  c.fillStyle = '#7d5530';
  c.font = 'bold 20px serif';
  c.textAlign = 'center';
  c.fillText('✿ ✿ ✿', 64, 40);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** une fenêtre complète posée contre un mur ; le groupe regarde vers +z (vers la pièce) */
export function cosyWindow(ww: number, wh: number, curtain: number, frame: number, night = false) {
  const g = new THREE.Group();
  const fm = M(frame, 0.55),
    t = 0.085;
  // ébrasement (profondeur du mur) puis vue sur le jardin
  const reveal = M(0xf3ead8, 0.85);
  g.add(box(reveal, 0, 0, 0.005, ww + 0.04, wh + 0.04, 0.01));
  const view = new THREE.Mesh(
    new THREE.PlaneGeometry(ww, wh),
    new THREE.MeshStandardMaterial({ map: gardenView(night), emissive: 0xffffff, emissiveMap: gardenView(night), emissiveIntensity: night ? 0.35 : 0.55, roughness: 1 }),
  );
  view.position.z = 0.014;
  g.add(view);
  // cadre, appui, petits bois (4 carreaux)
  g.add(box(fm, 0, wh / 2 + t / 2, 0.05, ww + 2 * t, t, 0.09));
  g.add(box(fm, 0, -wh / 2 - t / 2, 0.05, ww + 2 * t, t, 0.09));
  for (const sx of [-1, 1]) g.add(box(fm, sx * (ww / 2 + t / 2), 0, 0.05, t, wh, 0.09));
  g.add(box(fm, 0, 0, 0.04, 0.04, wh, 0.03));
  g.add(box(fm, 0, wh * 0.08, 0.046, ww, 0.04, 0.03));
  const sill = rbox(M(0xe9dcc2, 0.6), 0, -wh / 2 - t - 0.035, 0.1, ww + 0.36, 0.06, 0.2, 0.02);
  g.add(sill);
  // petit pot de fleurs sur l'appui
  const pot = cyl(M(0xc06a43, 0.8), ww * 0.28, -wh / 2 - t + 0.03, 0.11, 0.05, 0.1, 0.065, 12);
  g.add(pot);
  for (let k = 0; k < 5; k++) {
    const a = k * 1.26;
    g.add(sph(M(0x5e9a4a, 0.8), ww * 0.28 + Math.cos(a) * 0.035, -wh / 2 - t + 0.15, 0.11 + Math.sin(a) * 0.035, 0.035));
    g.add(sph(M([0xf2a0b4, 0xfff2a0, 0xffffff, 0xe7a0f0, 0xff9f7a][k], 0.7), ww * 0.28 + Math.cos(a + 0.6) * 0.04, -wh / 2 - t + 0.19, 0.11 + Math.sin(a + 0.6) * 0.04, 0.022));
  }
  // tringle et rideaux à plis (demi-cylindres serrés), retenus par une embrasse
  const rodY = wh / 2 + 0.2,
    rodM = M(0x6b4a2e, 0.5);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, ww + 0.78, 10), rodM);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, rodY, 0.17);
  g.add(rod);
  for (const sx of [-1, 1]) g.add(sph(rodM, sx * (ww / 2 + 0.4), rodY, 0.17, 0.035));
  const cm = rideauMat(curtain),
    len = wh + 0.4,
    folds = 5;
  for (const sx of [-1, 1]) {
    for (let k = 0; k < folds; k++) {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, len, 10, 1, true, 0, Math.PI), cm);
      f.rotation.y = Math.PI / 2 + (k % 2 ? Math.PI : 0);
      const x = sx * (ww / 2 - 0.02 + k * 0.075);
      f.position.set(x, rodY - len / 2 - 0.02, 0.15 + (k % 2 ? 0.02 : 0));
      g.add(f);
    }
    // ourlet du haut et embrasse
    g.add(box(cm, sx * (ww / 2 + 0.13), rodY - 0.05, 0.16, 0.42, 0.06, 0.06));
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.016, 6, 16), M(0xd9b45a, 0.4, { metalness: 0.4 }));
    tie.rotation.x = Math.PI / 2;
    tie.scale.set(1.1, 0.6, 1);
    tie.position.set(sx * (ww / 2 + 0.13), -wh * 0.12, 0.17);
    g.add(tie);
  }
  return g;
}

/** tache de lumière aux bords très doux (dégradé), pour le soleil qui entre par les fenêtres */
let soft: THREE.CanvasTexture | null = null;
function softTex() {
  if (soft) return soft;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d')!;
  const gr = c.createRadialGradient(32, 32, 4, 32, 32, 32);
  gr.addColorStop(0, '#ffffffff');
  gr.addColorStop(0.55, '#ffffff88');
  gr.addColorStop(1, '#ffffff00');
  c.fillStyle = gr;
  c.fillRect(0, 0, 64, 64);
  soft = new THREE.CanvasTexture(cv);
  return soft;
}

/** applique murale : bras en laiton et petite lanterne qui brille (pas de lampe au plafond) */
export function sconce() {
  const g = new THREE.Group();
  const brass = M(0xc79a4a, 0.35, { metalness: 0.6 });
  g.add(box(brass, 0, 0, 0.02, 0.1, 0.18, 0.04));
  g.add(box(brass, 0, 0.02, 0.1, 0.025, 0.025, 0.16));
  g.add(cyl(M(0xfff1c8, 0.3, { emissive: 0xffc46a, emissiveIntensity: 1.3 }), 0, 0.03, 0.19, 0.055, 0.13, 0.045, 12));
  g.add(cyl(brass, 0, 0.16, 0.19, 0.07, 0.03, 0.02, 12));
  return g;
}

/** tableau encadré : paysage d'île doux */
export function painting(seed: number, w: number, h: number) {
  const cv = document.createElement('canvas');
  cv.width = 192;
  cv.height = 144;
  const c = cv.getContext('2d')!;
  const r = rnd(seed + 11);
  const sky = c.createLinearGradient(0, 0, 0, 144);
  sky.addColorStop(0, ['#f6c89a', '#a9d4ee', '#d9c4ee'][seed % 3]);
  sky.addColorStop(1, '#fff4dc');
  c.fillStyle = sky;
  c.fillRect(0, 0, 192, 144);
  c.fillStyle = '#ffe9a8';
  c.beginPath();
  c.arc(40 + r() * 110, 40, 16, 0, 7);
  c.fill();
  for (let k = 0; k < 3; k++) {
    c.fillStyle = ['#9cc6a8', '#6fa688', '#4e8370'][k];
    c.beginPath();
    c.moveTo(0, 144);
    for (let x = 0; x <= 192; x += 3) c.lineTo(x, 80 + k * 18 + 12 * Math.sin(seed + k * 2 + x * 0.03));
    c.lineTo(192, 144);
    c.fill();
  }
  for (let k = 0; k < 120; k++) {
    c.fillStyle = '#ffffff22';
    c.fillRect(r() * 192, r() * 144, 2, 1);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  art.position.z = 0.045;
  g.add(art);
  const fr = M(0xb98a3e, 0.4, { metalness: 0.35 });
  g.add(box(M(0xfff6e6, 0.9), 0, 0, 0.025, w + 0.1, h + 0.1, 0.03));
  g.add(box(fr, 0, h / 2 + 0.09, 0.04, w + 0.26, 0.08, 0.06));
  g.add(box(fr, 0, -h / 2 - 0.09, 0.04, w + 0.26, 0.08, 0.06));
  for (const sx of [-1, 1]) g.add(box(fr, sx * (w / 2 + 0.09), 0, 0.04, 0.08, h + 0.1, 0.06));
  return g;
}

const CURTAINS = [0xd98e8e, 0x7fa7c9, 0xe3b866, 0x8fb98a, 0xb49ad6, 0xe7a37a];
/** rideaux au choix dans la maison de la joueuse (7.7) : [nom, couleur, prix] ; choisis au catalogue, onglet « Murs et sols » */
export const CURTAIN_CHOICES: [string, number, number][] = [
  ['Vieux rose', 0xd98e8e, 0], ['Bleu lin', 0x7fa7c9, 400], ['Moutarde', 0xe3b866, 400], ['Sauge', 0x8fb98a, 400], ['Lavande', 0xb49ad6, 400], ['Abricot', 0xe7a37a, 400],
  ['Crème', 0xf3e8d2, 500], ['Corail', 0xf07f72, 500], ['Bleu nuit', 0x3c4f86, 600], ['Vert forêt', 0x4f7a52, 600], ['Bordeaux', 0x8a3a44, 600], ['Gris perle', 0xc9c6c0, 500],
];
/** matière des rideaux : nommée « rideau » pour pouvoir changer leur couleur sans reconstruire la pièce */
export function rideauMat(color: number) { return M(color, 0.95, { side: THREE.DoubleSide, name: 'rideau' }); }
/** recolore tous les rideaux d'une pièce (choix au catalogue pendant qu'on est dedans) */
export function recolorerRideaux(root: THREE.Object3D, color: number) { const m = rideauMat(color); root.traverse((o: any) => { if (o.isMesh && o.material?.name === 'rideau') o.material = m; }); }


/**
 * Habille une pièce de maison (murs du fond et des côtés déjà posés par room()).
 * Rien de solide, rien au plafond : les meubles se posent comme avant sur toutes les cases.
 */
export function cosyRoom(g: THREE.Group, w: number, d: number, seed: number, opts: { art?: boolean; hgt?: number; curtain?: number } = {}) {
  const hgt = opts.hgt ?? 2.8;
  const timber = M(0x7a5133, 0.7),
    timberL = M(0x9a6a43, 0.7),
    curtain = opts.curtain ?? CURTAINS[seed % CURTAINS.length],
    frameCol = 0xfbf6ec;
  const back = -d / 2,
    L = -w / 2,
    R = w / 2;
  // --- lambris bas + cimaise + plinthes (fond et côtés)
  const pt = panelTex(0xf1e6d2);
  const ptB = pt.clone();
  ptB.needsUpdate = true;
  ptB.repeat.set(w / 1.2, 1);
  const ptS = pt.clone();
  ptS.needsUpdate = true;
  ptS.repeat.set(d / 1.2, 1);
  const panelB = new THREE.MeshStandardMaterial({ map: ptB, roughness: 0.75 }),
    panelS = new THREE.MeshStandardMaterial({ map: ptS, roughness: 0.75 });
  const wain = 0.86;
  g.add(box(panelB, 0, wain / 2, back + 0.012, w - 0.02, wain, 0.024));
  for (const s of [-1, 1]) g.add(box(panelS, s * (R - 0.012), wain / 2, 0, 0.024, wain, d - 0.02));
  const rail = M(0xe2d3b6, 0.6),
    base = M(0x8a5e3c, 0.65);
  g.add(box(rail, 0, wain + 0.02, back + 0.03, w, 0.05, 0.05));
  g.add(box(base, 0, 0.07, back + 0.035, w, 0.14, 0.05));
  for (const s of [-1, 1]) {
    g.add(box(rail, s * (R - 0.03), wain + 0.02, 0, 0.05, 0.05, d));
    g.add(box(base, s * (R - 0.035), 0.07, 0, 0.05, 0.14, d));
  }
  // --- colombages : poteaux d'angle, sablière en haut des murs, poteaux intermédiaires
  for (const s of [-1, 1]) g.add(box(timber, s * (R - 0.08), hgt / 2, back + 0.08, 0.16, hgt, 0.16));
  g.add(box(timberL, 0, hgt - 0.08, back + 0.06, w, 0.16, 0.12));
  for (const s of [-1, 1]) g.add(box(timberL, s * (R - 0.06), hgt - 0.08, 0, 0.12, 0.16, d));
  for (const s of [-1, 1]) g.add(box(timber, s * (R - 0.08), hgt / 2, d / 2 - 0.08, 0.16, hgt, 0.16)); // poteaux à l'avant (bord de la coupe)
  // --- fenêtres : 2 au fond, 1 ou 2 sur chaque côté, plus grandes que les anciens carrés bleus
  const ww = w >= 9 ? 1.15 : 0.95,
    wh = 1.15,
    wy = 1.62;
  const backX = w >= 14 ? [-w / 3, w / 3] : [-w / 4, w / 4];
  const sideZ = d >= 14 ? [-d / 4 - 0.5, d / 4 - 0.5] : d >= 9 ? [-d / 6] : [-0.6];
  const night = isNight();
  const sun = new THREE.MeshBasicMaterial({ color: 0xffe2a0, map: softTex(), transparent: true, opacity: 0.42, depthWrite: false });
  sun.visible = !night; // taches de soleil seulement le jour
  for (const x of backX) {
    const win = cosyWindow(ww, wh, curtain, frameCol, night);
    win.position.set(x, wy, back);
    g.add(win);
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(ww * 1.15, 1.5), sun);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x + 0.25, 0.006, back + 1.05);
    g.add(patch);
  }
  for (const s of [-1, 1])
    for (const z of sideZ) {
      const win = cosyWindow(ww, wh, curtain, frameCol, night);
      win.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2;
      win.position.set(s * R, wy, z);
      g.add(win);
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(1.3, ww * 1.15), sun);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(s * (R - 0.95), 0.006, z + 0.2);
      g.add(patch);
    }
  // --- appliques entre les fenêtres (et une lumière chaude douce par côté)
  const sconceX = w >= 14 ? [-w / 6, w / 6] : [-w / 2 + 0.9, w / 2 - 0.9];
  for (const x of sconceX) {
    const sc = sconce();
    sc.position.set(x, 1.95, back + 0.03);
    g.add(sc);
  }
  const warm = new THREE.PointLight(0xffc98a, night ? 6 : 3.2, Math.max(w, d) * 0.9, 1.8);
  warm.position.set(0, 2.2, back + 1.2);
  g.add(warm);
  // --- tableau au centre du mur du fond (les habitants ont déjà le leur)
  if (opts.art !== false) {
    const p = painting(seed, w >= 14 ? 1.5 : 1.2, w >= 14 ? 1.1 : 0.9);
    p.position.set(0, 1.75, back + 0.02);
    g.add(p);
  }
  // --- paillasson tissé sous la flèche de sortie
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshStandardMaterial({ map: matTex(), roughness: 1 }));
  mat.rotation.x = -Math.PI / 2;
  mat.position.set(0, 0.035, d / 2 - 0.42);
  g.add(mat);
  for (let k = 0; k < 15; k++) g.add(box(M(0x8f6a40, 1), -0.7 + k * 0.1, 0.034, d / 2 - 0.02, 0.025, 0.006, 0.09));
  return g;
}

/** meubles de départ d'une maison neuve, posés au centre des cases (déplaçables et rangeables comme les autres) */
export function starterFurniture(w: number, d: number) {
  const big = w >= 14;
  // 22/12 (bots : « maison presque vide à l'arrivée ») : une vraie maison meublée par coins, sur la grille 10×10
  // (centres ±0,5…±4,5). Pour la maison agrandie (15×15, centres entiers), les places s'écartent ×1,5.
  // Rien devant la porte (avant, milieu), rien de haut sous les fenêtres (fond x ±2,5, côtés z ≈ −1,7).
  const P = (v: number) => (big ? Math.round(v * 1.5) : v);
  const H = Math.PI / 2;
  const L: [string, number, number, number][] = [
    // chambre, au fond à gauche
    ['f_bed_single_A', -4.5, -4, 0],
    ['f_cabinet_small', -3.5, -4.5, 0],
    ['f_rug_rectangle_stripes_A', -3.5, -2.5, 0],
    ['f_shelf_B_small_decorated', -4.5, -0.5, H],
    ['f_book_set', -3.5, -0.5, 0],
    // salon, au fond à droite
    ['f_couch_pillows', 3.5, -4.5, 0],
    ['f_lamp_standing', 4.5, -4.5, 0],
    ['f_rug_oval_A', 3.5, -2.5, 0],
    ['f_table_low', 3.5, -2.5, 0],
    ['f_armchair_pillows', 1.5, -2.5, H],
    // cuisine contre le mur de droite, coin repas devant
    ['f_countertop_straight_A', 4.5, 0.5, -H],
    ['f_fridge', 4.5, 1.5, -H],
    ['f_stove', 4.5, 2.5, -H],
    ['f_countertop_sink', 4.5, 3.5, -H],
    ['f_table_small', 2.5, 2.5, 0],
    ['f_chair_A_wood', 1.5, 2.5, H],
    ['f_chair_A_wood', 2.5, 3.5, Math.PI],
    // coin lecture devant à gauche, plantes
    ['f_armchair', -3.5, 2.5, H],
    ['f_lamp_standing', -4.5, 3.5, 0],
    ['f_cactus_medium_A', -4.5, 4.5, 0],
    ['f_cactus_small_A', 4.5, 4.5, 0],
    // 23/12 (7.7) : le milieu de la pièce restait vide : grand tapis patchwork au centre, monstera entre les deux fenêtres du fond,
    // radio sur pied à côté, caoutchouc et chat en peluche devant à gauche
    ['f_ile_rug_tapispatch', -0.5, -1.5, 0],
    ['f_plante_monstera', -0.5, -4.5, 0],
    ['f_radio', 0.5, -4.5, 0],
    ['f_plante_caoutchouc', -2.5, 4.5, 0],
    ['f_peluche_chat', -0.5, -1.5, 0],
  ];
  return L.map(([id, x, z, r]) => ({ id, x: P(x), z: P(z), r }));
}
