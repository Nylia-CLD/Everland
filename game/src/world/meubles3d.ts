// @ts-nocheck — code géométrique simple
/* =====================================================================
   Petite Île à Deux — MEUBLES REFAITS (étape 8.4 de la feuille de route)
   ---------------------------------------------------------------------
   Même famille que les outils refaits : bois verni chaud, tissus doux
   à grain léger, petites touches dorées, coussins bien rembourrés.
   Objets réels stylisés (canapé à accoudoirs roulés, chaise à barreaux,
   table de ferme…), aucun modèle repris d'un autre jeu.
   Repère : origine au sol au centre, face avant vers +z (le jeu fait
   asseoir face à +z). Chaque meuble = une poignée de maillages fusionnés
   par matière (léger à afficher dans les maisons).
   Lot 1 (salon) : canapés, fauteuils, chaises, tables.
   ===================================================================== */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { softLook } from './props';

// ---------- matières ----------
const MC = new Map<string, THREE.Material>();
function weaveTex(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 64; i += 4) { x.fillStyle = 'rgba(0,0,0,0.05)'; x.fillRect(i, 0, 2, 64); x.fillStyle = 'rgba(0,0,0,0.035)'; x.fillRect(0, i + 1, 64, 2); }
  for (let k = 0; k < 220; k++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},0.05)`; x.fillRect(Math.random() * 64, Math.random() * 64, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let WEAVE: THREE.Texture | null = null;
/** tissu : mat, grain de tissage, léger reflet velouté sur les bords */
export function fabric(color: number) {
  const k = 'f' + color; let m = MC.get(k);
  if (!m) { WEAVE ??= weaveTex(); m = new THREE.MeshPhysicalMaterial({ color, map: WEAVE, roughness: 0.9, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.5) }); softLook(m as any, 0.12); MC.set(k, m); }
  return m;
}
/** bois verni (même recette que les outils) */
export function wood(color = 0xc48c56, rough = 0.42) {
  const k = 'w' + color + rough; let m = MC.get(k);
  if (!m) { m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.45, clearcoatRoughness: 0.35 }); softLook(m as any, 0.16); MC.set(k, m); }
  return m;
}
export function gold() { let m = MC.get('au'); if (!m) { m = new THREE.MeshPhysicalMaterial({ color: 0xd4a636, roughness: 0.25, metalness: 0.55, clearcoat: 0.6 }); MC.set('au', m); } return m; }

// ---------- assemblage : pièces regroupées puis fusionnées par matière ----------
class Kit {
  parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private o = new THREE.Object3D();
  add(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    this.o.position.set(x, y, z); this.o.rotation.set(rx, ry, rz); this.o.scale.set(sx, sy, sz); this.o.updateMatrix();
    const g = (geo.index ? geo : geo).clone(); g.applyMatrix4(this.o.matrix);
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && a !== 'uv') g.deleteAttribute(a);
    if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); }
    if (!this.parts.has(m)) this.parts.set(m, []); this.parts.get(m)!.push(g); return this;
  }
  /** pavé arrondi (centre) */
  box(m, w, h, d, x, y, z, r = 0.03, rx = 0, ry = 0, rz = 0) { r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3); return this.add(new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z, rx, ry, rz); }
  cyl(m, r, h, x, y, z, r2 = r, rx = 0, ry = 0, rz = 0, seg = 16) { return this.add(new THREE.CylinderGeometry(r2, r, h, seg), m, x, y, z, rx, ry, rz); }
  ball(m, r, x, y, z, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.SphereGeometry(r, 14, 10), m, x, y, z, 0, 0, 0, sx, sy, sz); }
  /** pied tourné : profil [rayon, hauteur] de bas en haut, posé en (x, y0, z) */
  turned(m, prof: [number, number][], x, y0, z, rz = 0, rx = 0) { return this.add(new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 14), m, x, y0, z, rx, 0, rz); }
  tube(m, pts: number[][], r, x = 0, y = 0, z = 0, seg = 24) { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); return this.add(new THREE.TubeGeometry(c, seg, r, 8, false), m, x, y, z); }
  ring(m, R, r, x, y, z, rx = Math.PI / 2, arc = Math.PI * 2, ry = 0) { return this.add(new THREE.TorusGeometry(R, r, 8, 28, arc), m, x, y, z, rx, ry); }
  build(): THREE.Group {
    const g = new THREE.Group();
    for (const [m, gs] of this.parts) { const me = new THREE.Mesh(mergeGeometries(gs, false), m); me.castShadow = true; me.receiveShadow = true; g.add(me); }
    return g;
  }
}

// pied tourné classique (bulbe + collier), hauteur h
const legProf = (h: number, r: number): [number, number][] => [[0, 0], [r * 0.7, 0], [r * 0.75, h * 0.08], [r * 0.6, h * 0.2], [r * 1.05, h * 0.45], [r * 0.7, h * 0.66], [r * 0.95, h * 0.8], [r * 0.95, h * 0.92], [r * 1.15, h * 0.95], [r * 1.15, h], [0, h]];
const bunProf = (h: number, r: number): [number, number][] => [[0, 0], [r * 0.7, 0], [r, h * 0.35], [r * 0.9, h * 0.7], [r * 1.1, h * 0.85], [r * 1.1, h], [0, h]];

// =====================================================================
// CANAPÉS ET FAUTEUILS — accoudoirs roulés, coussins rembourrés, pieds tournés
// =====================================================================
function sofa(W: number, body: number, opts: { pillows?: number[]; buttons?: boolean } = {}) {
  const K = new Kit(), F = fabric(body), Fd = fabric(new THREE.Color(body).multiplyScalar(0.86).getHex()), Wd = wood(0xa8703e), Au = gold();
  const D = 0.86, LEG = 0.09, AW = 0.17, n = W > 1.3 ? 2 : 1;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { K.turned(Wd, bunProf(LEG, 0.032), sx * (W / 2 - 0.09), 0, sz * (D / 2 - 0.09)); K.ring(Au, 0.034, 0.006, sx * (W / 2 - 0.09), LEG - 0.004, sz * (D / 2 - 0.09)); }
  K.box(Fd, W - 0.04, 0.2, D - 0.04, 0, LEG + 0.1, 0, 0.06);                                                   // socle rembourré
  K.box(F, W, 0.46, 0.22, 0, LEG + 0.38, -D / 2 + 0.11, 0.09);                                                   // dossier
  K.cyl(F, 0.11, W - 0.02, 0, LEG + 0.6, -D / 2 + 0.12, 0.11, 0, 0, Math.PI / 2, 20);                          // boudin en haut du dossier
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - AW / 2);
    K.box(F, AW, 0.3, D, x, LEG + 0.2 + 0.05, 0.0, 0.07);                                                        // accoudoir
    K.cyl(F, AW * 0.62, D - 0.02, x + sx * 0.012, LEG + 0.42, 0.0, AW * 0.62, Math.PI / 2, 0, 0, 20);         // rouleau
    K.ball(Fd, AW * 0.5, x + sx * 0.012, LEG + 0.42, D / 2 - 0.01, 1, 1, 0.3);                                    // joue du rouleau
    K.ball(Au, 0.014, x + sx * 0.012, LEG + 0.42, D / 2 + 0.03);                                                  // bouton doré
  }
  const iw = W - 2 * AW - 0.02, cw = iw / n - 0.012;
  for (let k = 0; k < n; k++) {
    const cx = -iw / 2 + (k + 0.5) * (iw / n);
    K.box(F, cw, 0.15, D - 0.27, cx, LEG + 0.27, 0.1, 0.065);                                                    // coussin d'assise
    K.box(F, cw, 0.36, 0.15, cx, LEG + 0.5, -D / 2 + 0.27, 0.07, -0.2);                                         // coussin de dos
    if (opts.buttons !== false) for (const bx of [-0.22, 0.22]) K.ball(Fd, 0.016, cx + bx * cw, LEG + 0.53, -D / 2 + 0.355, 1, 1, 0.5);
  }
  (opts.pillows || []).forEach((c, k) => {                                                                       // coussins décoratifs posés de biais
    const sx = n === 1 ? 0 : k ? 1 : -1, x = sx * (iw / 2 - 0.2), P = fabric(c);
    K.box(P, 0.3, 0.3, 0.1, x, LEG + 0.5, -D / 2 + 0.38, 0.06, -0.3, sx * -0.25, sx * 0.18);
    K.ball(Au, 0.014, x + sx * -0.012, LEG + 0.5, -D / 2 + 0.43);
  });
  return K.build();
}
function armchair(body: number, pillow?: number) {
  return sofa(1.0, body, { pillows: pillow != null ? [pillow] : [], buttons: true });
}

// =====================================================================
// CHAISES
// =====================================================================
const SEAT = 0.36;   // hauteur d'assise (le personnage est petit)
/** chaise de cuisine en bois, galette d'assise nouée, dossier à barreaux plats */
function chairCushion(cushion: number) {
  const K = new Kit(), W1 = wood(), W2 = wood(0xa8703e), C = fabric(cushion), Au = gold();
  const w = 0.44, d = 0.42;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.turned(sz < 0 ? W2 : W1, legProf(SEAT - 0.03, 0.022), sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04));
  for (const sx of [-1, 1]) K.cyl(W2, 0.011, d - 0.08, sx * (w / 2 - 0.04), 0.11, 0, 0.011, Math.PI / 2);          // barreaux bas
  K.cyl(W2, 0.011, w - 0.08, 0, 0.13, d / 2 - 0.04, 0.011, 0, 0, Math.PI / 2);
  K.box(W1, w, 0.04, d, 0, SEAT - 0.01, 0, 0.012);                                                                // assise
  K.box(C, w - 0.05, 0.05, d - 0.05, 0, SEAT + 0.03, 0.005, 0.022);                                               // galette
  for (const sx of [-1, 1]) K.tube(C, [[sx * (w / 2 - 0.05), SEAT + 0.04, -d / 2 + 0.03], [sx * (w / 2 - 0.02), SEAT + 0.02, -d / 2 + 0.0], [sx * (w / 2 - 0.03), SEAT - 0.05, -d / 2 - 0.005]], 0.006);   // petits liens
  for (const sx of [-1, 1]) K.turned(W1, [[0, 0], [0.017, 0], [0.016, 0.3], [0.019, 0.36], [0.0, 0.37]], sx * (w / 2 - 0.04), SEAT, -d / 2 + 0.035);  // montants du dossier
  K.box(W1, w - 0.04, 0.07, 0.03, 0, SEAT + 0.31, -d / 2 + 0.035, 0.012);                                         // traverse haute
  K.box(W1, w - 0.06, 0.04, 0.025, 0, SEAT + 0.13, -d / 2 + 0.035, 0.01);
  for (const x of [-0.08, 0, 0.08]) K.box(W2, 0.035, 0.16, 0.018, x, SEAT + 0.22, -d / 2 + 0.035, 0.008);      // barreaux plats
  K.ball(Au, 0.012, 0, SEAT + 0.31, -d / 2 + 0.054, 1, 1, 0.5);
  return K.build();
}
/** chaise à fuseaux (type Windsor) : assise ronde creusée, arceau cintré, pieds écartés */
function chairWindsor() {
  const K = new Kit(), W1 = wood(0xc48c56), W2 = wood(0xb07a48), Au = gold();
  K.add(new THREE.CylinderGeometry(0.235, 0.22, 0.05, 28), W1, 0, SEAT, 0, 0, 0, 0, 1, 1, 0.92);
  K.add(new THREE.SphereGeometry(0.2, 20, 8, 0, Math.PI * 2, 0, 0.5), W2, 0, SEAT + 0.028, 0, Math.PI, 0, 0, 1, 0.06, 0.92);  // creux de l'assise
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const L = K.turned(W1, legProf(SEAT - 0.015, 0.021), sx * 0.17, 0, sz * 0.15, sx * 0.13, -sz * 0.13);
  }
  K.cyl(W2, 0.01, 0.3, 0, 0.12, 0.0, 0.01, 0, 0, Math.PI / 2);                                                    // barreau en H
  for (const sx of [-1, 1]) K.cyl(W2, 0.01, 0.27, sx * 0.165, 0.11, 0.0, 0.01, Math.PI / 2);
  const R = 0.19, yb = SEAT + 0.03, zb = -0.15;
  K.ring(W1, R, 0.016, 0, yb + 0.21, zb - 0.02, 0, Math.PI, 0);                                                   // arceau
  for (const sx of [-1, 1]) K.cyl(W1, 0.016, 0.21, sx * R, yb + 0.105, zb - 0.02, 0.016);
  for (let k = -2; k <= 2; k++) { const x = k * 0.068; const top = yb + 0.21 + Math.sqrt(Math.max(0, R * R - x * x)) - 0.01; K.turned(W2, [[0, 0], [0.008, 0], [0.011, (top - yb) * 0.4], [0.008, top - yb], [0, top - yb]], x, yb, zb - 0.02 + Math.abs(k) * 0.004); }
  K.ball(Au, 0.013, 0, yb + 0.21 + R, zb - 0.02);
  return K.build();
}
/** chaise moderne rembourrée (tissu bouclette crème), dossier galbé, pieds fuselés */
function chairModern() {
  const K = new Kit(), C = fabric(0xeee3cf), Cd = fabric(0xd9ccb2), W1 = wood(0xb8804c), Au = gold();
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    K.add(new THREE.CylinderGeometry(0.021, 0.013, SEAT - 0.07, 12), W1, sx * 0.17, (SEAT - 0.07) / 2 + 0.012, sz * 0.15);
    K.cyl(Au, 0.014, 0.014, sx * 0.17, 0.007, sz * 0.15, 0.012);
  }
  K.box(W1, 0.42, 0.03, 0.4, 0, SEAT - 0.065, 0, 0.01);
  K.box(Cd, 0.45, 0.05, 0.43, 0, SEAT - 0.03, 0, 0.022);
  K.box(C, 0.45, 0.08, 0.43, 0, SEAT + 0.03, 0.01, 0.04);                                                       // assise bombée
  K.box(Cd, 0.44, 0.34, 0.06, 0, SEAT + 0.22, -0.2, 0.03, -0.14);                                               // dos du dossier
  K.box(C, 0.42, 0.3, 0.07, 0, SEAT + 0.23, -0.175, 0.035, -0.14);                                              // dossier rembourré
  K.cyl(C, 0.03, 0.44, 0, SEAT + 0.39, -0.22, 0.03, 0, 0, Math.PI / 2, 14);                                     // boudin du haut
  for (const x of [-0.1, 0.1]) K.ball(Cd, 0.013, x, SEAT + 0.25, -0.137, 1, 1, 0.5);                            // capitons
  return K.build();
}

// =====================================================================
// TABLES
// =====================================================================
/** table de ferme : plateau de 3 planches, ceinture, pieds tournés */
function tableFarm(W: number, D: number, H: number) {
  const K = new Kit(), W1 = wood(0xc48c56), W2 = wood(0xa8703e), Au = gold();
  const nb = 3, bw = D / nb;
  for (let k = 0; k < nb; k++) K.box(k % 2 ? wood(0xbb8550) : W1, W, 0.045, bw - 0.006, 0, H - 0.0225, -D / 2 + (k + 0.5) * bw, 0.012);
  for (const sx of [-1, 1]) K.box(W1, 0.06, 0.03, D + 0.02, sx * (W / 2 - 0.05), H - 0.055, 0, 0.01);          // tasseaux
  K.box(W2, W - 0.16, 0.07, D - 0.16, 0, H - 0.09, 0, 0.012);                                                   // ceinture
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.turned(W1, legProf(H - 0.05, 0.045), sx * (W / 2 - 0.1), 0, sz * (D / 2 - 0.1));
  for (const sx of [-1, 1]) K.ball(Au, 0.016, sx * (W / 2 - 0.08 + 0.0), H - 0.09, D / 2 - 0.08 + 0.0, 1, 1, 0.5);
  return K.build();
}
/** guéridon : plateau rond à bord mouluré, fût tourné, pied tripode */
function tableRound(R: number, H: number) {
  const K = new Kit(), W1 = wood(0xc48c56), W2 = wood(0xa8703e), Au = gold();
  K.cyl(W1, R, 0.04, 0, H - 0.02, 0, R, 0, 0, 0, 32);
  K.ring(W2, R - 0.004, 0.014, 0, H - 0.03, 0, Math.PI / 2, Math.PI * 2);
  K.turned(W2, [[0, 0], [0.05, 0], [0.05, 0.03], [0.03, 0.06], [0.035, 0.18], [0.05, H * 0.45], [0.028, H * 0.7], [0.03, H - 0.1], [0.06, H - 0.06], [0.06, H - 0.04], [0, H - 0.04]], 0, 0, 0);
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; K.tube(W1, [[0, 0.1, 0], [Math.sin(a) * 0.14, 0.05, Math.cos(a) * 0.14], [Math.sin(a) * 0.25, 0.02, Math.cos(a) * 0.25]], 0.02); K.ball(Au, 0.022, Math.sin(a) * 0.255, 0.02, Math.cos(a) * 0.255, 1, 0.7, 1); }
  return K.build();
}
/** table basse : plateau aux coins arrondis, tablette en dessous, petit chemin de table tissé */
function tableLow(W: number, D: number, H: number) {
  const K = new Kit(), W1 = wood(0xc48c56), W2 = wood(0xa8703e), Au = gold(), R = fabric(0x6f8f5e), Rc = fabric(0xf2e4c8);
  K.box(W1, W, 0.05, D, 0, H - 0.025, 0, 0.022);
  K.box(W2, W - 0.12, 0.03, D - 0.12, 0, 0.09, 0, 0.01);                                                         // tablette basse
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.turned(W2, legProf(H - 0.05, 0.026), sx * (W / 2 - 0.07), 0, sz * (D / 2 - 0.07));
  K.box(R, 0.34, 0.008, D + 0.04, 0, H + 0.004, 0, 0.003);                                                       // chemin de table vert sauge
  for (const sz of [-1, 1]) K.box(Rc, 0.34, 0.009, 0.03, 0, H + 0.005, sz * (D / 2 + 0.005), 0.003);
  K.add(new THREE.CylinderGeometry(0.06, 0.045, 0.06, 16), Rc, 0.0, H + 0.038, 0.0);                             // petit pot crème
  for (let k = 0; k < 5; k++) { const a = k * 1.26; K.ball(fabric(0x7fa856), 0.025, Math.sin(a) * 0.03, H + 0.08 + (k % 2) * 0.015, Math.cos(a) * 0.03, 1, 0.6, 1); }
  K.ball(fabric(0xf07f72), 0.018, 0, H + 0.105, 0);
  for (const sx of [-1, 1]) K.ball(Au, 0.012, sx * (W / 2 - 0.07), H - 0.05, D / 2 - 0.045, 1, 1, 0.5);
  return K.build();
}


// =====================================================================
// CHAMBRE — lits à tête de lit cintrée, édredon matelassé ; commodes à tiroirs
// =====================================================================
const QT = new Map<number, THREE.Material>();
/** édredon matelassé : carreaux de 2 tons + coutures pointillées, grain de tissu */
function quilt(color: number) {
  let m = QT.get(color); if (m) return m;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const base = new THREE.Color(color), lt = base.clone().lerp(new THREE.Color(0xffffff), 0.12), dk = base.clone().multiplyScalar(0.96);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = '#' + ((i + j) % 2 ? lt : dk).getHexString(); x.fillRect(i * 32, j * 32, 32, 32);
    x.fillStyle = 'rgba(255,255,255,0.3)'; for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(i * 32 + 16 + Math.cos(k * 1.57) * 6, j * 32 + 16 + Math.sin(k * 1.57) * 6, 2.4, 0, 7); x.fill(); } }
  x.strokeStyle = 'rgba(255,250,235,0.8)'; x.lineWidth = 1.5; x.setLineDash([3, 3]);
  for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * 32, 0); x.lineTo(k * 32, 128); x.stroke(); x.beginPath(); x.moveTo(0, k * 32); x.lineTo(128, k * 32); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 1.5); t.colorSpace = THREE.SRGBColorSpace;
  m = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.9, sheen: 0.3, sheenRoughness: 0.6, sheenColor: lt }); softLook(m as any, 0.12); QT.set(color, m); return m;
}
function bed(W: number, L: number, cover: number) {
  const K = new Kit(), W1 = wood(0xc48c56), W2 = wood(0xa8703e), Au = gold(), Cr = fabric(0xf6efe0), Q = quilt(cover), Qe = fabric(new THREE.Color(cover).multiplyScalar(0.88).getHex());
  const HB = 0.62, FB = 0.38, MT = 0.3;                                                         // tête, pied, dessus du matelas
  for (const sx of [-1, 1]) {
    K.turned(W1, legProf(HB, 0.036), sx * (W / 2 - 0.04), 0, -L / 2 + 0.04); K.ball(Au, 0.03, sx * (W / 2 - 0.04), HB + 0.03, -L / 2 + 0.04);   // montants de tête + pommeaux
    K.turned(W1, legProf(FB, 0.034), sx * (W / 2 - 0.04), 0, L / 2 - 0.04); K.ball(Au, 0.026, sx * (W / 2 - 0.04), FB + 0.026, L / 2 - 0.04);
    K.box(W2, 0.04, 0.12, L - 0.08, sx * (W / 2 - 0.04), 0.16, 0, 0.012);                       // longerons
  }
  // tête de lit : panneau haut à cadre, traverse arrondie, arche décorative et petits clous dorés
  const zH = -L / 2 + 0.04;
  K.box(W2, W - 0.08, HB - 0.2, 0.035, 0, 0.2 + (HB - 0.2) / 2 - 0.02, zH, 0.012);
  K.box(W1, W - 0.2, HB - 0.36, 0.02, 0, 0.2 + (HB - 0.2) / 2 - 0.03, zH + 0.022, 0.008);                     // panneau en relief
  K.cyl(W1, 0.03, W - 0.06, 0, HB - 0.02, zH, 0.03, 0, 0, Math.PI / 2);                                         // traverse haute arrondie
  K.box(W1, W - 0.06, 0.045, 0.05, 0, 0.21, zH, 0.015);
  for (let k = -2; k <= 2; k++) K.ball(Au, 0.012, k * (W - 0.24) / 4, HB - 0.08, zH + 0.035, 1, 1, 0.5);
  // pied de lit : panneau à barreaux
  K.box(W1, W - 0.06, 0.05, 0.045, 0, FB - 0.03, L / 2 - 0.04, 0.015);
  K.box(W1, W - 0.06, 0.04, 0.045, 0, 0.18, L / 2 - 0.04, 0.012);
  const nb = Math.round(W / 0.17); for (let k = 1; k < nb; k++) K.cyl(W2, 0.012, FB - 0.22, -W / 2 + 0.04 + k * (W - 0.08) / nb, 0.18 + (FB - 0.22) / 2, L / 2 - 0.04, 0.012);
  // sommier, matelas, édredon, drap retourné, oreillers
  K.box(Cr, W - 0.1, 0.1, L - 0.1, 0, MT - 0.07, 0, 0.04);
  K.box(Q, W - 0.06, 0.07, L * 0.68, 0, MT - 0.0, L / 2 - 0.05 - L * 0.34, 0.035);
  for (const sx of [-1, 1]) K.box(Qe, 0.03, 0.14, L * 0.66, sx * (W / 2 - 0.045), MT - 0.07, L / 2 - 0.05 - L * 0.34, 0.012);   // retombées
  K.box(Cr, W - 0.05, 0.075, 0.12, 0, MT + 0.008, L / 2 - 0.05 - L * 0.68 + 0.02, 0.035);       // drap replié
  const np = W > 1.2 ? 2 : 1;
  for (let k = 0; k < np; k++) { const x = np === 1 ? 0 : (k ? 1 : -1) * W * 0.23; K.box(Cr, np === 1 ? W * 0.62 : W * 0.4, 0.09, 0.3, x, MT + 0.03, -L / 2 + 0.25, 0.045, 0.12); }
  return K.build();
}
/** commode / table de chevet : tiroirs à boutons dorés, plateau débordant, pieds boules */
function drawers(W: number, H: number, D: number, n: number, deco: 'none' | 'big' | 'small') {
  const K = new Kit(), W1 = wood(0xc48c56), W2 = wood(0x9a6436), W3 = wood(0xdcae78), Au = gold();
  const FT = 0.06;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.turned(W2, bunProf(FT, 0.035), sx * (W / 2 - 0.06), 0, sz * (D / 2 - 0.06));
  K.box(W2, W, H - FT - 0.04, D, 0, FT + (H - FT - 0.04) / 2, 0, 0.02);                                  // caisson
  K.box(W1, W + 0.04, 0.04, D + 0.04, 0, H - 0.02, 0, 0.015);                                            // plateau
  K.box(W1, W + 0.01, 0.025, D + 0.01, 0, FT + 0.012, 0, 0.01);                                          // plinthe
  const cols = W > 0.9 ? 2 : 1, hh = (H - FT - 0.1) / n;
  for (let r = 0; r < n; r++) for (let c = 0; c < cols; c++) {
    const dw = W / cols - 0.05, x = -W / 2 + (c + 0.5) * W / cols, y = FT + 0.04 + (r + 0.5) * hh;
    K.box(W3, dw, hh - 0.025, 0.03, x, y, D / 2, 0.012);                                                 // façade de tiroir
    K.box(W1, dw - 0.06, hh - 0.075, 0.012, x, y, D / 2 + 0.016, 0.005);                                  // panneau en relief
    K.ball(Au, 0.024, x, y, D / 2 + 0.034, 1, 1, 0.7); K.cyl(Au, 0.01, 0.02, x, y, D / 2 + 0.022, 0.01, Math.PI / 2);
  }
  if (deco !== 'none') {                                                                                // petite scène posée dessus
    const top = H, Cr = fabric(0xf2e4c8), Lf = fabric(0x7fa856), Co = fabric(0xf07f72);
    // vase crème + fleurs
    const vx = W / 2 - 0.12;
    K.turned(Cr, [[0, 0], [0.04, 0], [0.055, 0.05], [0.04, 0.11], [0.03, 0.13], [0.036, 0.15], [0, 0.15]], vx, top, 0);
    for (let k = 0; k < 3; k++) { const a = k * 2.1; K.tube(Lf, [[vx, top + 0.13, 0], [vx + Math.sin(a) * 0.03, top + 0.2, Math.cos(a) * 0.03]], 0.004); K.ball(k % 2 ? Cr : Co, 0.022, vx + Math.sin(a) * 0.035, top + 0.215, Math.cos(a) * 0.035, 1, 0.7, 1); }
    // cadre photo debout
    const px = deco === 'big' ? -W / 2 + 0.16 : -W / 2 + 0.11;
    K.box(W1, 0.14, 0.17, 0.02, px, top + 0.085, -0.03, 0.006, -0.15); K.box(fabric(0x9ccbe0), 0.1, 0.12, 0.022, px, top + 0.088, -0.028, 0.004, -0.15);
    K.ball(Lf, 0.03, px, top + 0.07, -0.02, 1.2, 0.5, 0.3);
    if (deco === 'big') { const bx = 0.0; [0x6f8f5e, 0xf07f72, 0xd4a636].forEach((c, k) => K.box(fabric(c), 0.18 - k * 0.02, 0.035, 0.12, bx, top + 0.018 + k * 0.036, 0.02, 0.006, 0, k * 0.15)); }
  }
  return K.build();
}


// =====================================================================
// CUISINE — émail vert sauge et crème, plan en bois massif, touches dorées
// =====================================================================
export function enamel(color: number) { const k = 'e' + color; let m = MC.get(k); if (!m) { m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2 }); softLook(m as any, 0.14); MC.set(k, m); } return m; }
const KH = 0.52, KW = 0.97, KD = 0.6;   // largeur ≈ 1 case : les meubles se touchent quand on les aligne   // hauteur, largeur, profondeur des meubles bas
const iron = () => { let m = MC.get('fe'); if (!m) { m = new THREE.MeshStandardMaterial({ color: 0x3a3634, roughness: 0.5, metalness: 0.4 }); MC.set('fe', m); } return m; };
const glassDark = () => { let m = MC.get('gd'); if (!m) { m = new THREE.MeshPhysicalMaterial({ color: 0x2c3a3a, roughness: 0.08, clearcoat: 1 }); MC.set('gd', m); } return m; };
/** meuble bas : caisson sauge, plinthe, plan en bois massif à lattes */
function baseCab(K: Kit, doors: number, drawer = true, top = true) {
  const Sg = enamel(0x86a874), SgD = enamel(0x6f8f5e), W1 = wood(0xc48c56), W2 = wood(0xb07a48), Au = gold();
  K.box(SgD, KW - 0.04, 0.06, KD - 0.06, 0, 0.03, -0.01, 0.01);                                                // plinthe
  K.box(Sg, KW, KH - 0.1, KD - 0.04, 0, 0.06 + (KH - 0.1) / 2, -0.02, 0.02);
  const fy0 = 0.08, fy1 = KH - 0.06 - (drawer ? 0.1 : 0);
  for (let k = 0; k < doors; k++) { const dw = KW / doors - 0.04, x = -KW / 2 + (k + 0.5) * KW / doors;
    K.box(Sg, dw, fy1 - fy0, 0.025, x, (fy0 + fy1) / 2, KD / 2 - 0.03, 0.012); K.box(SgD, dw - 0.07, fy1 - fy0 - 0.07, 0.012, x, (fy0 + fy1) / 2, KD / 2 - 0.012, 0.006);
    const hx = x + (doors === 1 ? dw / 2 - 0.06 : (k ? -1 : 1) * (dw / 2 - 0.05)); K.ball(Au, 0.018, hx, fy1 - 0.08, KD / 2 - 0.002, 1, 1, 0.7); }
  if (drawer) { K.box(Sg, KW - 0.04, 0.08, 0.025, 0, KH - 0.11, KD / 2 - 0.03, 0.01); K.cyl(Au, 0.009, 0.16, 0, KH - 0.11, KD / 2 - 0.0, 0.009, 0, 0, Math.PI / 2); }
  if (top) for (let k = 0; k < 4; k++) K.box(k % 2 ? W2 : W1, KW + 0.03, 0.045, (KD + 0.02) / 4 - 0.003, 0, KH - 0.0225, -KD / 2 + (k + 0.5) * (KD + 0.02) / 4 - 0.01, 0.008);
}
function counter() {
  const K = new Kit(); baseCab(K, 2);
  const W1 = wood(0xd9a46c), Cr = enamel(0xf2e4c8), Co = enamel(0xf07f72), Au = gold();
  K.box(W1, 0.34, 0.025, 0.22, -0.14, KH + 0.0125, 0.04, 0.01, 0, 0.12); K.cyl(W1, 0.025, 0.02, 0.05, KH + 0.012, 0.1, 0.025, Math.PI / 2, 0.12);   // planche à découper
  K.add(new THREE.SphereGeometry(0.08, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), wood(0xc8955a, 0.6), -0.14, KH + 0.025, 0.04, 0, 0, 0, 1.4, 0.7, 0.9);  // pain
  K.turned(Cr, [[0, 0], [0.055, 0], [0.06, 0.12], [0.065, 0.13], [0, 0.13]], 0.26, KH, -0.14);                                                       // pot à ustensiles
  for (let k = 0; k < 3; k++) K.cyl(wood(0xa8703e), 0.008, 0.18, 0.26 + (k - 1) * 0.02, KH + 0.18, -0.14 + (k % 2) * 0.015, 0.008, 0, 0, (k - 1) * 0.18);
  K.ball(Co, 0.03, 0.3, KH + 0.03, 0.12); K.ball(Co, 0.026, 0.24, KH + 0.026, 0.15);                                                              // 2 tomates
  return K.build();
}
function sink() {
  const K = new Kit(); baseCab(K, 2, false, false);
  const W1 = wood(0xc48c56), W2 = wood(0xb07a48), Cr = enamel(0xf6efe0), Au = gold();
  // plan en bois avec évier-timbre en céramique crème qui déborde devant
  for (const sx of [-1, 1]) K.box(W1, 0.17, 0.045, KD + 0.02, sx * (KW / 2 - 0.07), KH - 0.0225, -0.01, 0.008);
  K.box(W2, KW - 0.28, 0.045, 0.1, 0, KH - 0.0225, -KD / 2 + 0.05, 0.008);
  K.box(Cr, KW - 0.3, 0.2, KD - 0.12, 0, KH - 0.08, 0.04, 0.035);
  K.box(enamel(0xd8d0c0), KW - 0.38, 0.03, KD - 0.2, 0, KH + 0.005, 0.04, 0.02);                              // fond de cuve (ombre)
  // robinet col de cygne doré
  K.cyl(Au, 0.022, 0.03, 0, KH + 0.015, -KD / 2 + 0.06, 0.026);
  K.tube(Au, [[0, KH + 0.02, -KD / 2 + 0.06], [0, KH + 0.2, -KD / 2 + 0.06], [0, KH + 0.25, -KD / 2 + 0.13], [0, KH + 0.18, -KD / 2 + 0.2]], 0.013, 0, 0, 0, 30);
  for (const sx of [-1, 1]) { K.cyl(Au, 0.012, 0.05, sx * 0.09, KH + 0.03, -KD / 2 + 0.06, 0.012); K.ball(enamel(sx < 0 ? 0xf07f72 : 0x6aa3d2), 0.016, sx * 0.09, KH + 0.06, -KD / 2 + 0.06); }
  // rideau sous l'évier (tissu à carreaux crème) à la place des portes
  const ch = quilt(0xe9a49a);
  K.box(ch, KW - 0.06, KH - 0.17, 0.02, 0, 0.065 + (KH - 0.17) / 2, KD / 2 - 0.01, 0.008);
  K.cyl(Au, 0.008, KW - 0.04, 0, KH - 0.1, KD / 2 - 0.0, 0.008, 0, 0, Math.PI / 2);
  return K.build();
}
function stove() {
  const K = new Kit(), Cr = enamel(0xf2e4c8), Sg = enamel(0x86a874), SgD = enamel(0x6f8f5e), Fe = iron(), Au = gold(), G = glassDark();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.turned(Fe, bunProf(0.05, 0.03), sx * (KW / 2 - 0.06), 0, sz * (KD / 2 - 0.07));
  K.box(Cr, KW, KH - 0.05, KD - 0.04, 0, 0.05 + (KH - 0.05) / 2, -0.02, 0.04);
  K.box(Sg, KW - 0.04, 0.035, KD - 0.06, 0, KH + 0.0, -0.02, 0.012);                                            // dessus émaillé sauge
  K.box(Sg, KW, 0.2, 0.05, 0, KH + 0.1, -KD / 2 + 0.015, 0.02);                                                // dosseret
  K.ball(Au, 0.022, 0, KH + 0.12, -KD / 2 + 0.045, 1, 1, 0.5);
  for (const [x, z] of [[-0.19, -0.1], [0.19, -0.1], [-0.19, 0.13], [0.19, 0.13]]) {                         // 4 feux en fonte
    K.cyl(Fe, 0.085, 0.012, x, KH + 0.024, z - 0.02, 0.085, 0, 0, 0, 20); K.ring(Fe, 0.06, 0.008, x, KH + 0.034, z - 0.02); K.cyl(Fe, 0.03, 0.016, x, KH + 0.032, z - 0.02, 0.03);
    for (let k = 0; k < 4; k++) K.box(Fe, 0.17, 0.008, 0.012, x, KH + 0.04, z - 0.02, 0.003, 0, k * Math.PI / 4); }
  // façade : 4 boutons dorés, porte de four à hublot, poignée barre
  for (let k = 0; k < 4; k++) { K.cyl(Au, 0.022, 0.025, -0.27 + k * 0.18, KH - 0.06, KD / 2 - 0.02, 0.026, Math.PI / 2); }
  K.box(SgD, KW - 0.1, KH - 0.22, 0.02, 0, 0.07 + (KH - 0.22) / 2, KD / 2 - 0.03, 0.02);
  K.box(G, KW - 0.36, KH - 0.34, 0.02, 0, 0.09 + (KH - 0.34) / 2, KD / 2 - 0.02, 0.02);
  K.cyl(Au, 0.012, KW - 0.2, 0, KH - 0.14, KD / 2 + 0.02, 0.012, 0, 0, Math.PI / 2); for (const sx of [-1, 1]) K.cyl(Au, 0.01, 0.03, sx * (KW / 2 - 0.12), KH - 0.14, KD / 2 + 0.003, 0.01, Math.PI / 2);
  return K.build();
}
function fridge() {
  const K = new Kit(), Cr = enamel(0xf2e4c8), Sg = enamel(0x86a874), Au = gold(), Co = enamel(0xf07f72), Lf = enamel(0x7fa856), Y = enamel(0xeab345);
  const W = 0.7, H = 1.2, D = 0.58;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.turned(Au, bunProf(0.04, 0.022), sx * (W / 2 - 0.06), 0, sz * (D / 2 - 0.07));
  K.box(Cr, W, H - 0.04, D, 0, 0.04 + (H - 0.04) / 2, 0, 0.12);                                               // corps aux angles très arrondis
  K.box(Sg, W - 0.14, 0.025, 0.02, 0, 0.04 + (H - 0.04) * 0.7, D / 2 - 0.002, 0.01);                       // séparation congélateur
  K.box(Sg, W - 0.1, 0.05, D - 0.1, 0, 0.03, 0, 0.02);                                                  // bandeau bas sauge
  for (const [y0, y1] of [[0.13, 0.84], [0.88, H - 0.06]]) { K.cyl(Au, 0.014, (y1 - y0) * 0.5, W / 2 - 0.08, (y0 + y1) / 2, D / 2 + 0.035, 0.014);   // poignées dorées
    for (const yy of [(y0 + y1) / 2 - (y1 - y0) * 0.25, (y0 + y1) / 2 + (y1 - y0) * 0.25]) K.cyl(Au, 0.009, 0.035, W / 2 - 0.08, yy, D / 2 + 0.016, 0.009, Math.PI / 2); }
  K.ring(Au, 0.05, 0.008, 0, H - 0.18, D / 2 + 0.005, 0); K.ball(Sg, 0.045, 0, H - 0.18, D / 2 - 0.01, 1, 1, 0.4);   // petit écusson
  // aimants : fleur corail, feuille, citron, et un dessin d'enfant
  for (let k = 0; k < 5; k++) { const a = k * 1.2566; K.ball(Co, 0.022, -0.12 + Math.sin(a) * 0.024, 0.66 + Math.cos(a) * 0.024, D / 2 + 0.008, 1, 1, 0.3); } K.ball(Y, 0.014, -0.12, 0.66, D / 2 + 0.014, 1, 1, 0.5);
  K.ball(Lf, 0.03, 0.02, 0.55, D / 2 + 0.006, 1.4, 0.7, 0.25); K.ball(Y, 0.026, -0.08, 0.46, D / 2 + 0.006, 1.3, 1, 0.3);
  K.box(enamel(0xfdf8ec), 0.13, 0.16, 0.006, -0.02, 0.32, D / 2 + 0.005, 0.003, 0, 0, 0.1); K.ball(Co, 0.02, -0.02, 0.41, D / 2 + 0.012, 1, 1, 0.4);
  K.ball(fabric(0x6aa3d2), 0.022, -0.04, 0.31, D / 2 + 0.01, 1.4, 0.6, 0.15); K.ball(Y, 0.02, 0.01, 0.35, D / 2 + 0.01, 1, 1, 0.15);
  return K.build();
}
function kettle() {
  const K = new Kit(), Co = enamel(0xf07f72), Cr = enamel(0xf6efe0), Au = gold(), W1 = wood(0xa8703e);
  K.cyl(W1, 0.13, 0.025, 0, 0.0125, 0, 0.13, 0, 0, 0, 24);                                                     // dessous de plat en bois
  K.turned(Co, [[0, 0], [0.1, 0], [0.125, 0.04], [0.13, 0.09], [0.115, 0.15], [0.075, 0.19], [0.05, 0.2], [0, 0.2]], 0, 0.025, 0);
  K.ring(Cr, 0.128, 0.008, 0, 0.025 + 0.07, 0, Math.PI / 2);                                                    // liseré crème
  K.cyl(Co, 0.05, 0.02, 0, 0.235, 0, 0.055); K.ball(W1, 0.022, 0, 0.26, 0, 1, 0.8, 1);                          // couvercle + bouton bois
  K.tube(Co, [[0.1, 0.07, 0], [0.16, 0.11, 0], [0.19, 0.17, 0]], 0.02, 0, 0.025, 0); K.ring(Au, 0.017, 0.004, 0.19, 0.195, 0, Math.PI / 2 - 0.6, Math.PI * 2, 0);
  K.tube(Au, [[-0.07, 0.19, 0], [-0.05, 0.3, 0], [0.05, 0.3, 0], [0.07, 0.19, 0]], 0.009, 0, 0.025, 0); K.cyl(W1, 0.018, 0.08, 0, 0.32, 0, 0.018, 0, 0, Math.PI / 2);   // anse dorée, poignée bois
  for (let k = 0; k < 5; k++) { const a = k * 1.2566; K.ball(Cr, 0.014, 0.0 + Math.sin(a) * 0.016, 0.135 + Math.cos(a) * 0.016, 0.125, 1, 1, 0.35); }   // petite fleur
  return K.build();
}

/** remplace les modèles du catalogue (ids gardés). */
export const MEUBLES: Record<string, () => THREE.Object3D> = {
  f_couch: () => sofa(1.8, 0x6aa3d2),
  f_couch_pillows: () => sofa(1.8, 0xeab345, { pillows: [0xf07f72, 0xf2e4c8] }),
  f_armchair: () => armchair(0x6aa3d2),
  f_armchair_pillows: () => armchair(0xeab345, 0xf07f72),
  f_chair_A: () => chairCushion(0x6aa3d2),
  f_chair_A_wood: () => chairWindsor(),
  f_chair_C: () => chairModern(),
  f_table_medium: () => tableFarm(1.7, 0.86, 0.6),
  f_table_small: () => tableRound(0.33, 0.6),
  f_table_low: () => tableLow(1.3, 0.7, 0.32),
  // chambre (lot 2) : « bleu » et « jaune » comme leur nom (avant, le grand lit jaune était bleu)
  f_bed_double_A: () => bed(1.84, 1.84, 0x6aa3d2),
  f_bed_double_B: () => bed(1.84, 1.84, 0xeab345),
  f_bed_single_A: () => bed(0.96, 1.84, 0x6aa3d2),
  f_bed_single_B: () => bed(0.96, 1.84, 0xeab345),
  f_cabinet_medium: () => drawers(1.2, 0.62, 0.52, 3, 'none'),
  f_cabinet_medium_decorated: () => drawers(1.2, 0.62, 0.52, 3, 'big'),
  f_cabinet_small: () => drawers(0.56, 0.56, 0.48, 2, 'none'),
  f_cabinet_small_decorated: () => drawers(0.56, 0.56, 0.48, 2, 'small'),
  // cuisine (lot 3)
  f_fridge: () => fridge(),
  f_stove: () => stove(),
  f_countertop_sink: () => sink(),
  f_countertop_straight_A: () => counter(),
  f_kettle: () => kettle(),
};
