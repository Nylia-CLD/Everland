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
import { grain } from './grainMeubles';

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
  if (!m) { m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.45, clearcoatRoughness: 0.35 }); softLook(m as any, 0.16); grain(m, 3); MC.set(k, m); }
  return m;
}
export function gold() { let m = MC.get('au'); if (!m) { m = grain(new THREE.MeshPhysicalMaterial({ color: 0xd4a636, roughness: 0.25, metalness: 0.55, clearcoat: 0.6 }), 2); MC.set('au', m); } return m; }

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

/** partie mobile (8.9) : un pivot nommé (« porte », « tiroir »…) qui garde ses pièces à part pour pouvoir bouger.
 *  userData.live : bakeStatic ne la fusionne pas ; userData.mobile89 : ce que fait l'action (tourne autour d'un axe ou glisse). */
function mobile(g: THREE.Group, K: Kit, name: string, pivot: [number, number, number], move: { axis?: 'x' | 'y'; angle?: number; slide?: number }) {
  const inner = K.build(); inner.position.set(-pivot[0], -pivot[1], -pivot[2]);
  const p = new THREE.Group(); p.name = name; p.position.set(...pivot); p.add(inner); p.userData.live = true; p.userData.mobile89 = move; g.add(p); return p;
}
/** pièces visibles seulement quand c'est ouvert / allumé (intérieur du frigo, flammes…) */
function hidden(g: THREE.Group, K: Kit, name: string) { const o = K.build(); o.name = name; o.visible = false; o.userData.live = true; g.add(o); return o; }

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
  const TD = new Kit();   // tiroir du haut (à gauche) : il s'ouvre (8.9)
  for (let r = 0; r < n; r++) for (let c = 0; c < cols; c++) {
    const dw = W / cols - 0.05, x = -W / 2 + (c + 0.5) * W / cols, y = FT + 0.04 + (r + 0.5) * hh, Q = r === n - 1 && c === 0 ? TD : K;
    Q.box(W3, dw, hh - 0.025, 0.03, x, y, D / 2, 0.012);                                                 // façade de tiroir
    Q.box(W1, dw - 0.06, hh - 0.075, 0.012, x, y, D / 2 + 0.016, 0.005);                                  // panneau en relief
    Q.ball(Au, 0.024, x, y, D / 2 + 0.034, 1, 1, 0.7); Q.cyl(Au, 0.01, 0.02, x, y, D / 2 + 0.022, 0.01, Math.PI / 2);
    if (Q === TD) {                                                                                     // caisse du tiroir + linge plié dedans
      const L = D - 0.1, bh = hh - 0.05, z0 = D / 2 - 0.015 - L / 2, Wi = wood(0xe3c296);
      TD.box(Wi, dw - 0.03, 0.015, L, x, y - bh / 2 + 0.008, z0, 0.004); for (const sx of [-1, 1]) TD.box(Wi, 0.015, bh, L, x + sx * (dw / 2 - 0.022), y, z0, 0.004);
      TD.box(Wi, dw - 0.03, bh, 0.015, x, y, z0 - L / 2, 0.004);
      [0x9ccbe0, 0xf2e4c8, 0xf07f72].forEach((cc, k) => TD.box(quilt(cc), Math.min(0.26, dw * 0.42), 0.03, 0.2, x + (k - 1) * Math.min(0.17, dw * 0.28), y - bh / 2 + 0.03 + (k % 2) * 0.01, z0 + 0.05, 0.012));
    }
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
  const g = K.build(); mobile(g, TD, 'tiroir', [0, 0, 0], { slide: D * 0.55 }); return g;
}


// =====================================================================
// CUISINE — émail vert sauge et crème, plan en bois massif, touches dorées
// =====================================================================
export function enamel(color: number) { const k = 'e' + color; let m = MC.get(k); if (!m) { m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2 }); softLook(m as any, 0.14); grain(m, 1); MC.set(k, m); } return m; }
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
  // porte du four : charnière en bas, elle s'abaisse (8.9) ; derrière, le four sombre avec une tarte sur la grille
  const P = new Kit(), y0 = 0.07, y1 = 0.07 + (KH - 0.22);
  K.box(enamel(0x2a2422), KW - 0.16, y1 - y0 - 0.04, 0.012, 0, (y0 + y1) / 2, KD / 2 - 0.035, 0.01);
  const Tt = new Kit();   // grille sortie avec la tarte : visible seulement four ouvert (le caisson est plein derrière la porte)
  Tt.box(Fe, KW - 0.24, 0.008, 0.2, 0, y0 + 0.11, KD / 2 + 0.06, 0.002); for (const sx of [-1, 1]) Tt.box(Fe, 0.01, 0.01, 0.2, sx * (KW / 2 - 0.13), y0 + 0.11, KD / 2 + 0.06, 0.002);
  Tt.cyl(wood(0xd9a46c, 0.6), 0.09, 0.035, 0, y0 + 0.13, KD / 2 + 0.06, 0.1, 0, 0, 0, 20); Tt.cyl(enamel(0xb0443a), 0.078, 0.01, 0, y0 + 0.15, KD / 2 + 0.06, 0.078, 0, 0, 0, 20);
  for (let k = 0; k < 6; k++) Tt.box(wood(0xe0b070, 0.6), 0.15, 0.008, 0.012, 0, y0 + 0.157, KD / 2 + 0.06, 0.003, 0, k * Math.PI / 6);   // croisillons de pâte
  P.box(SgD, KW - 0.1, y1 - y0, 0.02, 0, (y0 + y1) / 2, KD / 2 - 0.03 + 0.012, 0.02);
  P.box(G, KW - 0.36, KH - 0.34, 0.02, 0, 0.09 + (KH - 0.34) / 2, KD / 2 - 0.02 + 0.012, 0.02);
  P.cyl(Au, 0.012, KW - 0.2, 0, KH - 0.14, KD / 2 + 0.02 + 0.012, 0.012, 0, 0, Math.PI / 2); for (const sx of [-1, 1]) P.cyl(Au, 0.01, 0.03, sx * (KW / 2 - 0.12), KH - 0.14, KD / 2 + 0.003 + 0.012, 0.01, Math.PI / 2);
  const g = K.build(); mobile(g, P, 'porte', [0, y0, KD / 2 - 0.02], { axis: 'x', angle: 1.35 }); hidden(g, Tt, 'dedans');
  const F = new Kit(), flame = new THREE.MeshStandardMaterial({ color: 0x6aa8ff, emissive: 0x3a7cff, emissiveIntensity: 1.4, roughness: 0.6 });
  for (const [x, z] of [[-0.19, -0.1], [0.19, -0.1], [-0.19, 0.13], [0.19, 0.13]]) for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; F.add(new THREE.ConeGeometry(0.008, 0.03, 6), flame, x + Math.sin(a) * 0.04, KH + 0.05, z - 0.02 + Math.cos(a) * 0.04); }
  hidden(g, F, 'flammes'); return g;
}
function fridge() {
  let g0: THREE.Group; const K = new Kit(), Cr = enamel(0xf2e4c8), Sg = enamel(0x86a874), Au = gold(), Co = enamel(0xf07f72), Lf = enamel(0x7fa856), Y = enamel(0xeab345);
  const W = 0.7, H = 1.2, D = 0.58;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.turned(Au, bunProf(0.04, 0.022), sx * (W / 2 - 0.06), 0, sz * (D / 2 - 0.07));
  // caisse (un peu moins profonde) : sa face avant devient l'intérieur blanc du frigo quand la porte est ouverte (8.9)
  const DB = D - 0.08, zb = -0.04;
  K.box(Cr, W, H - 0.04, DB, 0, 0.04 + (H - 0.04) / 2, zb, 0.1);                                             // corps aux angles très arrondis
  K.box(Sg, W - 0.1, 0.05, D - 0.1, 0, 0.03, 0, 0.02);                                                  // bandeau bas sauge
  const In = new Kit(), Wh = new THREE.MeshStandardMaterial({ color: 0xf4fbff, emissive: 0xdff2ff, emissiveIntensity: 0.35, roughness: 0.5 }), Gl = enamel(0xcfe6ee), zf = zb + DB / 2;
  In.box(Wh, W - 0.1, 0.96, 0.006, 0, 0.6, zf + 0.004, 0.004);
  for (const y of [0.36, 0.6, 0.84]) In.box(Gl, W - 0.12, 0.012, 0.05, 0, y, zf + 0.03, 0.004);              // clayettes
  In.cyl(enamel(0xf6efe0), 0.03, 0.18, -0.18, 0.46, zf + 0.04, 0.03); In.cyl(Co, 0.031, 0.02, -0.18, 0.56, zf + 0.04, 0.031);       // bouteille de lait
  In.box(Y, 0.12, 0.06, 0.06, 0.06, 0.4, zf + 0.04, 0.02); In.ball(Co, 0.035, 0.2, 0.405, zf + 0.04); In.ball(Lf, 0.03, 0.14, 0.64, zf + 0.04);   // fromage, tomate, pomme verte
  In.cyl(enamel(0xe8d2a8), 0.06, 0.07, -0.1, 0.65, zf + 0.04, 0.065); In.cyl(Co, 0.062, 0.012, -0.1, 0.69, zf + 0.04, 0.062);          // pot de confiture
  In.box(enamel(0xf2c0c8), 0.18, 0.08, 0.06, 0.05, 0.9, zf + 0.04, 0.03);                                     // gâteau
  hidden(g0 = K.build(), In, 'dedans');
  // porte : charnière à gauche, s'ouvre vers la gauche ; aimants et poignées dessus
  const P = new Kit(), zd = zf + 0.04;
  P.box(Cr, W, H - 0.1, 0.08, 0, 0.07 + (H - 0.1) / 2, zd, 0.06);
  P.box(Sg, W - 0.14, 0.025, 0.02, 0, 0.04 + (H - 0.04) * 0.7, zd + 0.04, 0.01);                          // séparation congélateur
  for (const [y0, y1] of [[0.13, 0.84], [0.88, H - 0.06]]) { P.cyl(Au, 0.014, (y1 - y0) * 0.5, W / 2 - 0.08, (y0 + y1) / 2, D / 2 + 0.035, 0.014);   // poignées dorées
    for (const yy of [(y0 + y1) / 2 - (y1 - y0) * 0.25, (y0 + y1) / 2 + (y1 - y0) * 0.25]) P.cyl(Au, 0.009, 0.035, W / 2 - 0.08, yy, D / 2 + 0.016, 0.009, Math.PI / 2); }
  P.ring(Au, 0.05, 0.008, 0, H - 0.18, D / 2 + 0.005, 0); P.ball(Sg, 0.045, 0, H - 0.18, D / 2 - 0.01, 1, 1, 0.4);   // petit écusson
  // aimants : fleur corail, feuille, citron, et un dessin d'enfant
  for (let k = 0; k < 5; k++) { const a = k * 1.2566; P.ball(Co, 0.022, -0.12 + Math.sin(a) * 0.024, 0.66 + Math.cos(a) * 0.024, D / 2 + 0.008, 1, 1, 0.3); } P.ball(Y, 0.014, -0.12, 0.66, D / 2 + 0.014, 1, 1, 0.5);
  P.ball(Lf, 0.03, 0.02, 0.55, D / 2 + 0.006, 1.4, 0.7, 0.25); P.ball(Y, 0.026, -0.08, 0.46, D / 2 + 0.006, 1.3, 1, 0.3);
  P.box(enamel(0xfdf8ec), 0.13, 0.16, 0.006, -0.02, 0.32, D / 2 + 0.005, 0.003, 0, 0, 0.1); P.ball(Co, 0.02, -0.02, 0.41, D / 2 + 0.012, 1, 1, 0.4);
  P.ball(fabric(0x6aa3d2), 0.022, -0.04, 0.31, D / 2 + 0.01, 1.4, 0.6, 0.15); P.ball(Y, 0.02, 0.01, 0.35, D / 2 + 0.01, 1, 1, 0.15);
  mobile(g0, P, 'porte', [-W / 2 + 0.03, 0, zd], { axis: 'y', angle: -1.9 });
  return g0;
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


// =====================================================================
// LUMINAIRE, TABLEAUX, ÉTAGÈRES, TAPIS, LIVRES, PLANTES (lot 4)
// =====================================================================
function canvasMat(key: string, w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void, rough = 0.85) {
  let m = MC.get(key); if (m) return m;
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  m = new THREE.MeshStandardMaterial({ map: t, roughness: rough }); softLook(m as any, 0.1); MC.set(key, m); return m;
}
/** petit paysage peint à la main : ciel, soleil, collines, mer, maisonnette */
function landscape(x: CanvasRenderingContext2D, w: number, h: number) {
  const g = x.createLinearGradient(0, 0, 0, h * 0.6); g.addColorStop(0, '#9fd3ea'); g.addColorStop(1, '#fbe7c6'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = '#ffd77a'; x.beginPath(); x.arc(w * 0.72, h * 0.28, w * 0.09, 0, 7); x.fill();
  x.fillStyle = '#ffffff'; for (const [cx, cy, r] of [[0.25, 0.2, 0.06], [0.33, 0.18, 0.08], [0.41, 0.21, 0.05]]) { x.beginPath(); x.arc(cx * w, cy * h, r * w, 0, 7); x.fill(); }
  x.fillStyle = '#6fb0c8'; x.fillRect(0, h * 0.58, w, h * 0.12);
  x.fillStyle = '#8fbf6a'; x.beginPath(); x.moveTo(0, h * 0.66); x.quadraticCurveTo(w * 0.3, h * 0.42, w * 0.62, h * 0.66); x.lineTo(w * 0.62, h); x.lineTo(0, h); x.fill();
  x.fillStyle = '#6f9f50'; x.beginPath(); x.moveTo(w * 0.35, h); x.quadraticCurveTo(w * 0.7, h * 0.5, w, h * 0.68); x.lineTo(w, h); x.fill();
  x.fillStyle = '#f2e4c8'; x.fillRect(w * 0.22, h * 0.52, w * 0.1, h * 0.08); x.fillStyle = '#f07f72'; x.beginPath(); x.moveTo(w * 0.2, h * 0.53); x.lineTo(w * 0.27, h * 0.46); x.lineTo(w * 0.34, h * 0.53); x.fill();
  for (let k = 0; k < 14; k++) { x.fillStyle = ['#f07f72', '#fff6dc', '#ffd77a'][k % 3]; x.beginPath(); x.arc(w * (0.45 + Math.sin(k * 7.1) * 0.4 + 0.1), h * (0.82 + Math.cos(k * 3.3) * 0.1), w * 0.012, 0, 7); x.fill(); }
}
function easelPainting() {
  const K = new Kit(), W1 = wood(0xc48c56), W2 = wood(0xa8703e), Au = gold();
  const P = canvasMat('paysage', 256, 200, landscape, 0.9);
  for (const sx of [-1, 1]) K.add(new THREE.CylinderGeometry(0.016, 0.02, 1.0, 10), W1, sx * 0.17, 0.48, 0.04, -0.12, 0, sx * 0.17);   // pieds avant
  K.add(new THREE.CylinderGeometry(0.014, 0.018, 0.95, 10), W2, 0, 0.45, -0.14, 0.32, 0, 0);                                          // pied arrière
  K.box(W1, 0.5, 0.03, 0.06, 0, 0.3, 0.07, 0.01);                                                                                     // tablette
  K.box(W1, 0.58, 0.46, 0.04, 0, 0.56, 0.09, 0.012, -0.12);                                                                           // cadre
  K.box(Au, 0.52, 0.4, 0.042, 0, 0.56, 0.09, 0.008, -0.12);                                                                          // filet doré
  K.add(new THREE.PlaneGeometry(0.48, 0.36), P, 0, 0.56, 0.113, -0.12);
  for (const [x, c] of [[-0.15, 0xf07f72], [-0.1, 0x6aa3d2], [0.12, 0xeab345]]) K.cyl(enamel(c), 0.012, 0.05, x, 0.34, 0.07, 0.012);  // petits pots de peinture
  K.tube(W2, [[0.05, 0.32, 0.08], [0.16, 0.33, 0.07]], 0.005);
  return K.build();
}
function photoFrame() {
  const K = new Kit(), W1 = wood(0xc48c56), Au = gold();
  const P = canvasMat('photo', 128, 160, (x, w, h) => { x.fillStyle = '#fdf6e6'; x.fillRect(0, 0, w, h); landscape(x, w, h * 0.9);
    x.fillStyle = '#f6efe0'; x.beginPath(); x.arc(w * 0.38, h * 0.55, w * 0.1, 0, 7); x.arc(w * 0.62, h * 0.55, w * 0.1, 0, 7); x.fill(); x.fillStyle = '#f07f72'; x.fillRect(w * 0.3, h * 0.64, w * 0.16, h * 0.14); x.fillStyle = '#6aa3d2'; x.fillRect(w * 0.54, h * 0.64, w * 0.16, h * 0.14); }, 0.5);
  K.box(W1, 0.26, 0.32, 0.03, 0, 0.17, 0, 0.02, -0.18);
  K.box(Au, 0.2, 0.26, 0.032, 0, 0.17, 0, 0.006, -0.18);
  K.add(new THREE.PlaneGeometry(0.18, 0.24), P, 0, 0.17 + 0.003, 0.018, -0.18);
  K.box(W1, 0.03, 0.26, 0.02, 0, 0.13, -0.08, 0.008, 0.35);                                                                           // béquille
  for (let k = 0; k < 5; k++) { const a = k * 1.2566; K.ball(fabric(0xf07f72), 0.012, 0.1 + Math.sin(a) * 0.014, 0.31 + Math.cos(a) * 0.014, 0.03, 1, 1, 0.4); } K.ball(Au, 0.008, 0.1, 0.31, 0.036);
  return K.build();
}
function bookColors(k: number) { return [0x6f8f5e, 0xf07f72, 0x6aa3d2, 0xeab345, 0xc48c56, 0x9a7ab8, 0xf2e4c8][k % 7]; }
function book(K: Kit, x: number, y: number, z: number, w: number, h: number, d: number, c: number, rz = 0, ry = 0) {
  // w = épaisseur (x local), h = hauteur (y), d = profondeur (z) ; dos du livre côté +z local
  const Au = gold(), Pg = enamel(0xfbf4e2), Cv = fabric(c), cs = Math.cos(ry), sn = Math.sin(ry);
  const P = (dx: number, dy: number, dz: number): [number, number, number] => { const cz = Math.cos(rz), sz = Math.sin(rz); const X = dx * cz - dy * sz, Y = dx * sz + dy * cz; return [x + X * cs + dz * sn, y + Y, z - X * sn + dz * cs]; };
  const t = Math.min(0.008, w * 0.2);
  K.box(Pg, w - 2 * t, h - 0.01, d - 0.008, ...P(0, 0, -0.004), 0.003, 0, ry, rz);                                   // pages
  for (const sx of [-1, 1]) K.box(Cv, t, h, d, ...P(sx * (w / 2 - t / 2), 0, 0), 0.002, 0, ry, rz);                 // plats
  K.box(Cv, w, h, t, ...P(0, 0, d / 2 - t / 2), 0.003, 0, ry, rz);                                                 // dos
  for (const sy of [-1, 1]) K.box(Au, w * 1.02, h * 0.035, 0.003, ...P(0, sy * h * 0.3, d / 2 + 0.001), 0.001, 0, ry, rz);   // filets dorés sur le dos
}
function bookStack() {
  const K = new Kit(); let y = 0;
  const L = [[0.36, 0.06, 0.26], [0.32, 0.05, 0.24], [0.3, 0.055, 0.22], [0.26, 0.045, 0.2]];
  L.forEach(([w, h, d], k) => { book(K, (k % 2 ? 0.015 : -0.01), y + h / 2, 0, h, w, d, bookColors(k + 1), Math.PI / 2, 0.12 * (k % 2 ? 1 : -1)); y += h; });
  K.box(fabric(0xf07f72), 0.012, 0.004, 0.08, 0.03, y - 0.1, 0.13, 0.001, 0.6);                                                     // marque-page
  K.turned(enamel(0xf2e4c8), [[0, 0], [0.04, 0], [0.045, 0.06], [0.05, 0.065], [0, 0.065]], 0.03, y, 0.0);                              // tasse posée dessus
  K.ring(enamel(0xf2e4c8), 0.018, 0.006, 0.08, y + 0.035, 0.0, 0, Math.PI * 2, Math.PI / 2);
  return K.build();
}
function bookshelf(W: number) {
  const K = new Kit(), W1 = wood(0xc48c56), W2 = wood(0x9a6436), Au = gold(), H = 0.72, D = 0.3;
  for (const sx of [-1, 1]) K.box(W1, 0.035, H, D, sx * (W / 2 - 0.018), H / 2, 0, 0.01);
  K.box(W2, W - 0.03, H - 0.04, 0.015, 0, H / 2, -D / 2 + 0.008, 0.004);                                                             // fond
  for (const y of [0.04, 0.36, H - 0.015]) K.box(W1, W + (y > 0.6 ? 0.03 : 0), 0.03, D + (y > 0.6 ? 0.02 : 0), 0, y, 0, 0.01);
  K.box(W1, W - 0.04, 0.05, 0.02, 0, 0.025, D / 2 - 0.01, 0.008);                                                                      // plinthe
  for (const sx of [-1, 1]) K.ball(Au, 0.02, sx * (W / 2 - 0.018), H + 0.005, D / 2 - 0.03, 1, 0.7, 1);
  // rangée de livres sur l'étagère du bas et du haut
  const shelves = [0.055, 0.375];
  shelves.forEach((y0, si) => { let x = -W / 2 + 0.05; let k = si * 3; const xEnd = W / 2 - (si === 1 ? (W > 1 ? 0.42 : 0.24) : 0.05);
    while (x < xEnd - 0.03) { const t = 0.03 + ((k * 37) % 5) * 0.006, h = 0.2 + ((k * 13) % 4) * 0.022; const lean = x + t > xEnd - 0.04 ? 0.25 : 0;
      book(K, x + t / 2 + lean * 0.05, y0 + h / 2 - lean * 0.01, 0.01, t, h, D * 0.75, bookColors(k), -lean); x += t + 0.004; k++; } });
  // déco sur l'étage du haut : plante en pot et petit bocal
  const px = W / 2 - (W > 1 ? 0.3 : 0.14);
  K.turned(enamel(0xd9744f), [[0, 0], [0.05, 0], [0.065, 0.1], [0.07, 0.11], [0, 0.11]], px, 0.39, 0.0);
  K.ring(enamel(0xf2e4c8), 0.067, 0.006, px, 0.47, 0, Math.PI / 2);
  for (let k = 0; k < 7; k++) { const a = k * 0.9; K.ball(fabric(k % 2 ? 0x7fa856 : 0x5e8a40), 0.045, px + Math.sin(a) * 0.05, 0.53 + (k % 3) * 0.025, Math.cos(a) * 0.04, 1.2, 0.6, 0.8); }
  if (W > 1) { const jx = W / 2 - 0.12; K.add(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 16), enamel(0xd8eef0), jx, 0.45, 0.02); K.cyl(wood(0xa8703e), 0.047, 0.03, jx, 0.525, 0.02); for (let k = 0; k < 4; k++) K.ball(enamel(0xf07f72), 0.016, jx + Math.sin(k * 1.7) * 0.02, 0.41 + k * 0.022, 0.02 + Math.cos(k * 1.7) * 0.02); }
  return K.build();
}
/** tapis tressé ovale : anneaux concentriques crème / corail / sauge / miel */
function braidedRug() {
  const M = canvasMat('tresse', 256, 256, (x, w, h) => {
    const cols = ['#f2e4c8', '#f07f72', '#f2e4c8', '#86a874', '#eab345', '#f2e4c8', '#f07f72', '#86a874', '#f2e4c8'];
    for (let k = 0; k < 18; k++) { x.fillStyle = cols[Math.floor(k / 2) % cols.length]; x.beginPath(); x.arc(w / 2, h / 2, w / 2 * (1 - k / 18), 0, 7); x.fill();
      x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 2; x.setLineDash([4, 3]); x.stroke(); }
  }, 0.95);
  const K = new Kit(); K.add(new THREE.CylinderGeometry(0.5, 0.5, 0.02, 48), M, 0, 0.01, 0, 0, 0, 0, 1.74, 1, 1.16); return K.build();
}
/** tapis rayé : bandes sauge / crème / corail, franges aux deux bouts */
function stripedRug() {
  const M = canvasMat('rayures', 256, 192, (x, w, h) => {
    const bands = ['#86a874', '#f2e4c8', '#f2e4c8', '#f07f72', '#f2e4c8', '#86a874', '#86a874', '#f2e4c8', '#f07f72', '#f2e4c8', '#f2e4c8', '#86a874'];
    bands.forEach((c, k) => { x.fillStyle = c; x.fillRect(k * w / bands.length, 0, w / bands.length + 1, h); });
    x.fillStyle = 'rgba(255,255,255,0.15)'; for (let k = 0; k < 600; k++) x.fillRect(Math.random() * w, Math.random() * h, 2, 1);
    x.strokeStyle = 'rgba(90,70,50,0.2)'; x.lineWidth = 3; x.strokeRect(6, 6, w - 12, h - 12);
  }, 0.95);
  const K = new Kit(), Cr = fabric(0xf2e4c8);
  K.box(M, 1.62, 0.018, 1.1, 0, 0.009, 0, 0.006);
  for (const sx of [-1, 1]) for (let k = 0; k < 18; k++) K.cyl(Cr, 0.006, 0.06, sx * (0.81 + 0.028), 0.005, -0.51 + k * 0.06, 0.006, 0, 0, Math.PI / 2, 5);
  return K.build();
}
/** lampadaire : pied tourné sur trépied, abat-jour plissé crème allumé de l'intérieur */
function floorLamp() {
  const K = new Kit(), W1 = wood(0xc48c56), Au = gold(), H = 1.45;
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; K.tube(W1, [[0, 0.16, 0], [Math.sin(a) * 0.12, 0.06, Math.cos(a) * 0.12], [Math.sin(a) * 0.2, 0.015, Math.cos(a) * 0.2]], 0.018); K.ball(Au, 0.02, Math.sin(a) * 0.205, 0.015, Math.cos(a) * 0.205, 1, 0.7, 1); }
  K.turned(W1, [[0, 0.1], [0.03, 0.1], [0.04, 0.2], [0.022, 0.32], [0.018, H * 0.55], [0.03, H * 0.6], [0.018, H * 0.65], [0.016, H - 0.25], [0, H - 0.25]], 0, 0, 0);
  K.ring(Au, 0.03, 0.007, 0, H * 0.6, 0, Math.PI / 2);
  K.cyl(Au, 0.025, 0.06, 0, H - 0.22, 0, 0.02);
  const sh = new THREE.CylinderGeometry(0.15, 0.24, 0.3, 40, 1, true); const pa = sh.attributes.position; for (let i = 0; i < pa.count; i++) { const a = Math.atan2(pa.getZ(i), pa.getX(i)), f = 1 + 0.035 * Math.cos(a * 20); pa.setX(i, pa.getX(i) * f); pa.setZ(i, pa.getZ(i) * f); } sh.computeVertexNormals();
  let shade = MC.get('abat'); if (!shade) { shade = new THREE.MeshStandardMaterial({ color: 0xf6ecd6, roughness: 0.9, emissive: 0xffd9a0, emissiveIntensity: 0.35, side: THREE.DoubleSide }); MC.set('abat', shade); }
  K.add(sh, shade, 0, H - 0.1, 0);
  for (const [y, r] of [[H + 0.05, 0.152], [H - 0.25, 0.242]]) K.ring(fabric(0xf07f72), r, 0.008, 0, y, 0, Math.PI / 2);
  K.tube(Au, [[0.03, H - 0.22, 0], [0.05, H - 0.35, 0.02]], 0.003); K.ball(Au, 0.012, 0.05, H - 0.36, 0.02);              // tirette
  return K.build();   // pas de vraie lumière : chaque lampe ajoutée recompilerait toutes les matières (gel)
}
/** cactus côtelé (cylindre à côtes + épines crème + fleur rose) dans un pot en terre cuite peint */
function ribbed(r: number, h: number) {
  const g = new THREE.CylinderGeometry(r * 0.85, r, h, 24, 6); const pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) { const y = pa.getY(i) / h + 0.5, a = Math.atan2(pa.getZ(i), pa.getX(i)), f = (1 + 0.1 * Math.cos(a * 8)) * (y > 0.8 ? Math.sqrt(Math.max(0.05, 1 - ((y - 0.8) / 0.2) ** 2)) : 1); pa.setX(i, pa.getX(i) * f); pa.setZ(i, pa.getZ(i) * f); }
  g.computeVertexNormals(); return g;
}
function cactus(big: boolean) {
  const K = new Kit(), Pot = enamel(0xd9744f), Cr = enamel(0xf2e4c8), Gn = fabric(0x6f9f50), Gd = fabric(0x5e8a40), Pk = fabric(0xf28aa0), S = big ? 1 : 0.7;
  K.turned(Pot, [[0, 0], [0.12 * S, 0], [0.15 * S, 0.2 * S], [0.17 * S, 0.2 * S], [0.17 * S, 0.25 * S], [0, 0.25 * S]], 0, 0, 0);
  K.ring(Cr, 0.135 * S, 0.008, 0, 0.1 * S, 0, Math.PI / 2); for (let k = 0; k < 10; k++) { const a = k * 0.628; K.ball(Cr, 0.012 * S, Math.sin(a) * 0.137 * S, 0.13 * S, Math.cos(a) * 0.137 * S); }
  K.cyl(wood(0x7a5232, 0.9), 0.155 * S, 0.02, 0, 0.24 * S, 0, 0.155 * S);                                                                // terreau
  const stems = big ? [[0, 0, 0.09, 0.34], [-0.07, 0.03, 0.055, 0.2], [0.075, -0.02, 0.05, 0.16]] : [[0, 0, 0.08, 0.24], [0.06, 0.03, 0.045, 0.13]];
  stems.forEach(([x, z, r, h], k) => { const y0 = 0.24 * S; K.add(ribbed(r * S, h * S), k ? Gd : Gn, x * S, y0 + h * S / 2, z * S);
    for (let j = 0; j < 8; j++) for (let i = 1; i < 4; i++) { const a = j * Math.PI / 4, yy = y0 + h * S * (i / 4.2); K.ball(Cr, 0.005, x * S + Math.cos(a) * r * S * 1.08, yy, z * S + Math.sin(a) * r * S * 1.08); }
    if (k === 0) for (let j = 0; j < 6; j++) { const a = j * 1.047; K.ball(Pk, 0.016 * S, x * S + Math.sin(a) * 0.016 * S, y0 + h * S + 0.008, z * S + Math.cos(a) * 0.016 * S, 1, 0.6, 1); } });
  return K.build();
}


/** plantes d'intérieur nouvelles (8.4) : monstera, caoutchouc, palmier d'appartement */
function potCeramic(K: Kit, r: number, h: number, c = 0xf2e4c8, band = 0x86a874) {
  K.turned(enamel(c), [[0, 0], [r * 0.75, 0], [r * 0.8, 0.02], [r, h * 0.85], [r * 1.06, h * 0.88], [r * 1.06, h], [r * 0.95, h], [0, h]], 0, 0, 0);
  K.ring(enamel(band), r * 0.93, 0.01, 0, h * 0.5, 0, Math.PI / 2); K.ring(gold(), r * 1.065, 0.005, 0, h * 0.94, 0, Math.PI / 2);
  K.cyl(wood(0x6a4630, 0.95), r * 0.97, 0.02, 0, h - 0.015, 0, r * 0.97);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.ball(wood(0xa8703e), 0.02, sx * r * 0.5, 0.01, sz * r * 0.5, 1, 0.6, 1);
}
function monsteraLeafGeo(): THREE.BufferGeometry {
  // feuille en cœur (pointe en haut, échancrure à la tige) percée de 3 paires de fentes ovales
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.1); sh.bezierCurveTo(-0.25, -0.05, -0.55, 0.15, -0.5, 0.5); sh.bezierCurveTo(-0.45, 0.8, -0.15, 0.95, 0, 1.05);
  sh.bezierCurveTo(0.15, 0.95, 0.45, 0.8, 0.5, 0.5); sh.bezierCurveTo(0.55, 0.15, 0.25, -0.05, 0, 0.1);
  for (const [y, r] of [[0.3, 0.33], [0.52, 0.34], [0.74, 0.25]]) for (const sx of [-1, 1]) { const h = new THREE.Path(); h.absellipse(sx * r, y, 0.11, 0.028, 0, Math.PI * 2, false, sx * 0.5); sh.holes.push(h); }
  const g = new THREE.ShapeGeometry(sh, 6); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i); pa.setZ(i, -x * x * 0.35 - (y - 0.5) * (y - 0.5) * 0.2); } g.computeVertexNormals(); return g;
}
function leafMat(c: number) { const k = 'leaf' + c; let m = MC.get(k); if (!m) { m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, clearcoat: 0.4, side: THREE.DoubleSide }); softLook(m as any, 0.14); MC.set(k, m); } return m; }
function monstera() {
  const K = new Kit(); potCeramic(K, 0.15, 0.24);
  const L = monsteraLeafGeo(), G1 = leafMat(0x4f8a3e), G2 = leafMat(0x5f9c48), St = fabric(0x6f9f50);
  for (let k = 0; k < 7; k++) { const a = k * 2.4, h = 0.42 + (k % 3) * 0.12, r = 0.12 + (k % 2) * 0.06, x = Math.sin(a) * r, z = Math.cos(a) * r;
    K.tube(St, [[0, 0.23, 0], [x * 0.4, 0.23 + h * 0.5, z * 0.4], [x, 0.23 + h, z]], 0.008, 0, 0, 0, 12);
    const sc = 0.26 + (k % 3) * 0.04; K.add(L, k % 2 ? G1 : G2, x, 0.23 + h, z, -1.15 - (k % 2) * 0.25, a, 0, sc, sc, sc); }
  return K.build();
}
function rubberTree() {
  const K = new Kit(); potCeramic(K, 0.14, 0.24, 0xd9744f, 0xf2e4c8);
  const Tr = wood(0x8a6a4a, 0.8), G = leafMat(0x2f5f34), G2 = leafMat(0x3d7040), Rb = fabric(0xc85a5a);
  K.tube(Tr, [[0, 0.22, 0], [0.02, 0.5, 0.01], [-0.01, 0.8, 0], [0.01, 1.0, 0.0]], 0.018, 0, 0, 0, 16);
  for (let k = 0; k < 11; k++) { const y = 0.42 + k * 0.055, a = k * 2.3, sc = 0.9 - k * 0.03;
    K.add(new THREE.SphereGeometry(0.1, 12, 8), k % 2 ? G : G2, Math.sin(a) * 0.1, y, Math.cos(a) * 0.1, 0.5, a, 0, 0.65 * sc, 0.07, 1.2 * sc); }
  K.add(new THREE.ConeGeometry(0.012, 0.06, 8), Rb, 0.01, 1.03, 0);
  return K.build();
}
function parlorPalm() {
  const K = new Kit(); potCeramic(K, 0.15, 0.22, 0xf2e4c8, 0xf07f72);
  const St = fabric(0x6f9f50), G = leafMat(0x5f9c48), G2 = leafMat(0x7fb058);
  for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.3, len = 0.44 + (k % 3) * 0.1, dx = Math.sin(a), dz = Math.cos(a);
    const pts: number[][] = [[0, 0.21, 0], [dx * len * 0.25, 0.21 + len * 0.6, dz * len * 0.25], [dx * len * 0.6, 0.21 + len * 0.75, dz * len * 0.6], [dx * len * 0.85, 0.21 + len * 0.55, dz * len * 0.85]];
    K.tube(St, pts, 0.008, 0, 0, 0, 14); const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    for (let i = 4; i < 16; i++) { const t = i / 16, P = c.getPointAt(t), T = c.getTangentAt(t); const ry = Math.atan2(T.x, T.z);
      for (const sd of [-1, 1]) K.add(new THREE.SphereGeometry(0.05, 8, 6), i % 2 ? G : G2, P.x + Math.cos(ry) * sd * 0.04, P.y - 0.01, P.z - Math.sin(ry) * sd * 0.04, 0.4, ry + sd * 1.0, 0, 0.32, 0.04, 1.6 - t * 0.7); } }
  return K.build();
}

// =====================================================================
// MUSIQUE (8.9) — objets qu'on fait jouer
// =====================================================================
/** radio de grand-mère en bois : dessus en arc, toile beige derrière une découpe en bois, cadran qui s'éclaire */
function radio() {
  const K = new Kit(), W1 = wood(0x9a6436), W2 = wood(0xc48c56), Au = gold(), T = fabric(0xe8d6b0), W = 0.5, H = 0.42, D = 0.24;
  const prof = new THREE.Shape(); prof.moveTo(-W / 2, 0); prof.lineTo(W / 2, 0); prof.lineTo(W / 2, H * 0.62); prof.absarc(0, H * 0.62, W / 2, 0, Math.PI, false); prof.lineTo(-W / 2, 0);
  const caisse = new THREE.ExtrudeGeometry(prof, { depth: D, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 24 }); caisse.translate(0, 0, -D / 2);
  K.add(caisse, W1, 0, 0.04, 0, 0, 0, 0, 1, (H + 0.05) / (H * 0.62 + W / 2), 1);
  K.box(W2, W + 0.05, 0.04, D + 0.05, 0, 0.02, 0, 0.012);                                                   // socle
  const tissu = new THREE.Shape(); tissu.moveTo(-0.17, 0); tissu.lineTo(0.17, 0); tissu.lineTo(0.17, 0.12); tissu.absarc(0, 0.12, 0.17, 0, Math.PI, false); tissu.lineTo(-0.17, 0);
  K.add(new THREE.ShapeGeometry(tissu, 20), T, 0, 0.17, D / 2 + 0.016);                                      // toile du haut-parleur
  for (let k = -2; k <= 2; k++) K.box(W2, 0.022, 0.24 - Math.abs(k) * 0.03, 0.02, k * 0.06, 0.17 + (0.24 - Math.abs(k) * 0.03) / 2, D / 2 + 0.022, 0.006);   // découpe en bois devant la toile
  K.ring(W2, 0.17, 0.012, 0, 0.29, D / 2 + 0.02, 0, Math.PI, 0);
  for (const sx of [-1, 1]) { K.cyl(Au, 0.028, 0.03, sx * 0.17, 0.1, D / 2 + 0.03, 0.03, Math.PI / 2); K.cyl(W1, 0.018, 0.02, sx * 0.17, 0.1, D / 2 + 0.05, 0.018, Math.PI / 2); }   // 2 boutons
  K.box(Au, 0.16, 0.06, 0.012, 0, 0.1, D / 2 + 0.017, 0.01);
  const g = K.build(), C = new Kit(), dial = new THREE.MeshStandardMaterial({ color: 0xf3dfa8, emissive: 0xffb84a, emissiveIntensity: 0, roughness: 0.4 });
  C.box(dial, 0.14, 0.045, 0.01, 0, 0.1, D / 2 + 0.022, 0.006); C.box(new THREE.MeshStandardMaterial({ color: 0xb0443a }), 0.006, 0.04, 0.012, -0.02, 0.1, D / 2 + 0.025, 0.002);
  const c = C.build(); c.name = 'cadran'; c.userData.live = true; g.add(c);
  return g;
}
/** tourne-disque dans sa mallette : disque noir à étiquette corail qui tourne quand il joue, bras doré */
function phono() {
  const K = new Kit(), W1 = wood(0xc48c56), W2 = wood(0x9a6436), Au = gold(), Fe = iron(), W = 0.5, D = 0.4, H = 0.14;
  K.box(W2, W, H, D, 0, H / 2, 0, 0.03); K.box(fabric(0x86a874), W - 0.05, 0.01, D - 0.05, 0, H + 0.002, 0, 0.004);   // mallette, feutre sauge
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.ball(Au, 0.014, sx * (W / 2 - 0.02), H, sz * (D / 2 - 0.02));
  K.box(W1, W, 0.3, 0.025, 0, H + 0.15, -D / 2 - 0.005, 0.02, -0.25);                                           // couvercle ouvert derrière
  K.cyl(Fe, 0.16, 0.012, -0.06, H + 0.012, 0, 0.16, 0, 0, 0, 32);                                              // plateau
  K.cyl(Au, 0.022, 0.03, 0.17, H + 0.015, -0.12, 0.026); K.tube(Au, [[0.17, H + 0.04, -0.12], [0.18, H + 0.045, 0.02], [0.08, H + 0.04, 0.1]], 0.006);   // bras
  K.box(Fe, 0.03, 0.015, 0.04, 0.075, H + 0.033, 0.1, 0.004, 0, 0.6);
  K.cyl(Au, 0.015, 0.02, 0.19, H + 0.01, 0.15, 0.015); K.cyl(Au, 0.015, 0.02, 0.15, H + 0.01, 0.15, 0.015);       // boutons
  const g = K.build(), Dk = new Kit(), noir = new THREE.MeshPhysicalMaterial({ color: 0x1c1a1c, roughness: 0.25, clearcoat: 1 });
  Dk.cyl(noir, 0.15, 0.006, 0, 0, 0, 0.15, 0, 0, 0, 40); for (const r of [0.07, 0.1, 0.13]) Dk.ring(enamel(0x2e2a2e), r, 0.0015, 0, 0.0035, 0, Math.PI / 2);
  Dk.cyl(enamel(0xf07f72), 0.05, 0.008, 0, 0, 0, 0.05, 0, 0, 0, 24); Dk.box(enamel(0xf2e4c8), 0.05, 0.009, 0.012, 0.0, 0, 0.025, 0.002);   // étiquette (avec un repère pour voir tourner)
  Dk.cyl(Au, 0.006, 0.02, 0, 0.008, 0, 0.006);
  const d = Dk.build(); d.name = 'disque'; d.position.set(-0.06, H + 0.022, 0); d.userData.live = true; g.add(d);
  return g;
}

// =====================================================================
// ÉTAPE 8.6 — STYLES : bois et fer, rétro années 50, zen, nautique (objets « f_ile_ » existants)
// =====================================================================
export function chrome() { let m = MC.get('cr'); if (!m) { m = new THREE.MeshPhysicalMaterial({ color: 0xdfe5ea, roughness: 0.22, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 }); softLook(m as any, 0.25); MC.set('cr', m); /* pas de vrai métal : sans reflet d'environnement il paraîtrait noir */ } return m; }
export function ironM() { let m = MC.get('ir'); if (!m) { m = new THREE.MeshStandardMaterial({ color: 0x2e2b2a, roughness: 0.55, metalness: 0.5 }); softLook(m as any, 0.1); MC.set('ir', m); } return m; }
function vinyl(color: number) { const k = 'v' + color; let m = MC.get(k); if (!m) { m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 }); softLook(m as any, 0.12); MC.set(k, m); } return m; }
/** écorce : texture rayée verticale */
function barkMat() { return canvasMat('ecorce', 64, 128, (x, w, h) => { x.fillStyle = '#7a5434'; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '40,25,15' : '160,120,80'},0.35)`; x.fillRect(Math.random() * w, 0, 1 + Math.random() * 3, h); } }, 0.95); }
function logEndMat() { return canvasMat('cerne', 64, 64, (x, w, h) => { x.fillStyle = '#e2b47a'; x.fillRect(0, 0, w, h); for (let r = 4; r < 32; r += 4) { x.strokeStyle = 'rgba(140,90,50,0.45)'; x.lineWidth = 1.5; x.beginPath(); x.arc(32, 32, r, 0, 7); x.stroke(); } x.strokeStyle = '#7a5434'; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.stroke(); }, 0.8); }
/** rondin : écorce + deux bouts à cernes ; axe le long de x (ax='x'), y ou z */
function log(K: Kit, r: number, len: number, x: number, y: number, z: number, ax: 'x' | 'y' | 'z') {
  const rx = ax === 'z' ? Math.PI / 2 : 0, rz = ax === 'x' ? Math.PI / 2 : 0;
  K.add(new THREE.CylinderGeometry(r, r, len, 14, 1, true), barkMat(), x, y, z, rx, 0, rz);
  const E = logEndMat(); for (const s of [-1, 1]) { const d = new THREE.CircleGeometry(r * 0.98, 14); const o = len / 2 * s;
    if (ax === 'y') K.add(d, E, x, y + o, z, -Math.PI / 2 * s, 0, 0); else if (ax === 'x') K.add(d, E, x + o, y, z, 0, Math.PI / 2 * s, 0); else K.add(d, E, x, y, z + o, s > 0 ? 0 : Math.PI, 0, 0); }
}
function logBench() {
  const K = new Kit(), Ln = fabric(0xf2e4c8), Ln2 = fabric(0xe6d3b0), W = 1.6, S = 0.36;
  for (const sx of [-1, 1]) { log(K, 0.055, S - 0.02, sx * (W / 2 - 0.1), (S - 0.02) / 2, 0.14, 'y'); log(K, 0.055, S + 0.42, sx * (W / 2 - 0.1), (S + 0.42) / 2, -0.16, 'y');
    log(K, 0.04, 0.42, sx * (W / 2 - 0.1), S + 0.12, -0.01, 'z'); }                                                                     // accoudoirs
  K.box(wood(0xb98552), W - 0.1, 0.06, 0.4, 0, S - 0.03, 0, 0.02);                                                                          // assise
  log(K, 0.035, W - 0.1, 0, 0.12, 0.0, 'x');                                                                                                // barre basse
  log(K, 0.045, W - 0.1, 0, S + 0.38, -0.16, 'x'); log(K, 0.035, W - 0.1, 0, S + 0.16, -0.16, 'x');                                        // dossier
  for (let k = 0; k < 7; k++) log(K, 0.018, 0.2, -W / 2 + 0.25 + k * (W - 0.5) / 6, S + 0.27, -0.16, 'y');
  for (let k = 0; k < 3; k++) { const cx = -W / 2 + 0.3 + k * (W - 0.6) / 2; K.box(k % 2 ? Ln2 : Ln, (W - 0.3) / 3 - 0.02, 0.07, 0.36, cx, S + 0.035, 0.01, 0.03);
    for (const bx of [-0.08, 0.08]) K.ball(fabric(0xc9a77a), 0.012, cx + bx, S + 0.07, 0.01, 1, 0.5, 1); }
  return K.build();
}
function dinerBooth() {
  const K = new Kit(), R = vinyl(0xd83a3a), C = vinyl(0xf6ecd8), Cr = chrome(), Bk = vinyl(0x2a2626), W = 1.7, S = 0.4, D = 0.7;
  K.box(Bk, W - 0.04, 0.12, D - 0.06, 0, 0.06, 0, 0.02); K.box(Cr, W - 0.02, 0.03, 0.012, 0, 0.11, D / 2 - 0.03, 0.005);                   // socle noir + baguette chromée
  K.box(R, W, S - 0.12, D, 0, 0.12 + (S - 0.12) / 2, 0, 0.05);                                                                              // caisson
  K.box(R, W - 0.06, 0.1, D - 0.18, 0, S + 0.02, 0.06, 0.05);                                                                             // galette
  K.box(Cr, W + 0.01, 0.02, D + 0.01, 0, S - 0.04, 0, 0.008);                                                                              // jonc chromé
  K.box(R, W, 0.55, 0.16, 0, S + 0.26, -D / 2 + 0.08, 0.06);                                                                               // dossier
  const n = 6; for (let k = 0; k < n; k++) { const x = -W / 2 + 0.13 + k * (W - 0.26) / (n - 1); K.box(k % 2 ? R : C, (W - 0.26) / (n - 1) * 0.86, 0.46, 0.06, x, S + 0.25, -D / 2 + 0.18, 0.028, -0.08); }   // côtes crème et cerise
  K.box(Cr, W + 0.01, 0.025, 0.17, 0, S + 0.54, -D / 2 + 0.08, 0.01);
  for (const sx of [-1, 1]) K.box(Cr, 0.02, 0.5, D * 0.95, sx * (W / 2 + 0.005), S - 0.02, 0, 0.008);
  return K.build();
}
function dinerTable() {
  const K = new Kit(), R = vinyl(0xd83a3a), Cr = chrome(), Bk = vinyl(0x2a2626), W = 1.3, D = 0.8, H = 0.6;
  const tex = canvasMat('formica', 128, 128, (x, w, h) => { x.fillStyle = '#d83a3a'; x.fillRect(0, 0, w, h); for (let k = 0; k < 50; k++) { x.strokeStyle = `rgba(255,${200 + Math.random() * 55},${180 + Math.random() * 60},0.22)`; x.lineWidth = 1.2; x.beginPath(); const a = Math.random() * w, b = Math.random() * h; x.moveTo(a, b); x.lineTo(a + 6, b + 2); x.stroke(); } }, 0.3);
  K.box(tex, W, 0.04, D, 0, H - 0.02, 0, 0.03); K.box(Cr, W + 0.015, 0.03, D + 0.015, 0, H - 0.03, 0, 0.012);
  for (let k = 0; k < 6; k++) K.ring(Cr, 0.002, 0.0, 0, 0, 0);                                                                              // (rien : garde l'ordre des matières)
  K.cyl(Cr, 0.045, H - 0.1, 0, (H - 0.1) / 2 + 0.05, 0, 0.045, 0, 0, 0, 20);
  K.box(Bk, 0.5, 0.05, 0.5, 0, 0.025, 0, 0.02); K.cyl(Cr, 0.07, 0.03, 0, 0.065, 0, 0.09);
  K.box(enamel(0xf6efe0), 0.14, 0.012, 0.14, 0.3, H + 0.006, 0.1, 0.004);                                                                // serviette
  K.turned(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.6 }), [[0, 0], [0.035, 0], [0.04, 0.15], [0, 0.15]], -0.35, H, -0.15);  // verre
  K.cyl(vinyl(0xf7c8d8), 0.03, 0.08, -0.35, H + 0.06, -0.15, 0.036);                                                                     // milk-shake fraise
  K.ball(vinyl(0xd83a3a), 0.015, -0.35, H + 0.16, -0.15); K.cyl(C(), 0.004, 0.12, -0.33, H + 0.18, -0.15, 0.004, 0, 0, -0.3);
  return K.build();
  function C() { return vinyl(0xf6ecd8); }
}
function oakIronDresser() {
  const K = new Kit(), Oa = wood(0xc79a62), Oa2 = wood(0xb3864f), Fe = ironM(), W = 1.3, H = 0.66, D = 0.5;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(Fe, 0.035, H, 0.035, sx * (W / 2 - 0.018), H / 2, sz * (D / 2 - 0.018), 0.006);   // cadre en fer
  for (const y of [0.08, H - 0.03]) for (const sz of [-1, 1]) K.box(Fe, W, 0.025, 0.025, 0, y, sz * (D / 2 - 0.018), 0.005);
  K.box(Oa2, W - 0.05, H - 0.14, D - 0.04, 0, 0.08 + (H - 0.14) / 2 + 0.01, 0, 0.01);
  K.box(Oa, W + 0.03, 0.04, D + 0.03, 0, H, 0, 0.012);
  const rows = 3, hh = (H - 0.16) / rows;
  for (let r = 0; r < rows; r++) for (const c of [-1, 1]) { const x = c * (W / 4 - 0.005), y = 0.1 + (r + 0.5) * hh;
    K.box(Oa, W / 2 - 0.05, hh - 0.02, 0.025, x, y, D / 2 - 0.005, 0.008);
    K.add(new THREE.CylinderGeometry(0.03, 0.03, 0.09, 12, 1, true, 0, Math.PI), Fe, x, y + 0.01, D / 2 + 0.012, 0, 0, Math.PI / 2);     // poignée coquille en fer
    for (const sx of [-1, 1]) K.ball(Fe, 0.007, x + sx * 0.06, y + 0.01, D / 2 + 0.01); }
  return K.build();
}
function oakIronWardrobe() {
  const K = new Kit(), Oa = wood(0xc79a62), Oa2 = wood(0xb3864f), Fe = ironM(), W = 0.86, H = 1.35, D = 0.55;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(Fe, 0.035, H, 0.035, sx * (W / 2 - 0.018), H / 2, sz * (D / 2 - 0.018), 0.006);
  for (const y of [0.07, H - 0.03]) for (const sz of [-1, 1]) K.box(Fe, W, 0.025, 0.025, 0, y, sz * (D / 2 - 0.018), 0.005);
  K.box(Oa2, W - 0.05, H - 0.12, D - 0.04, 0, 0.07 + (H - 0.12) / 2 + 0.01, 0, 0.01);
  K.box(Oa, W + 0.04, 0.05, D + 0.04, 0, H + 0.01, 0, 0.015); K.box(Oa, W + 0.06, 0.03, D + 0.06, 0, H + 0.045, 0, 0.012);              // corniche
  for (const sx of [-1, 1]) { const x = sx * (W / 4 - 0.005);
    K.box(Oa, W / 2 - 0.04, H - 0.2, 0.025, x, 0.1 + (H - 0.2) / 2, D / 2 - 0.005, 0.01);
    for (const [y0, y1] of [[0.16, 0.6], [0.7, H - 0.16]]) K.box(Oa2, W / 2 - 0.13, y1 - y0, 0.012, x, (y0 + y1) / 2, D / 2 + 0.012, 0.006);   // panneaux
    K.cyl(Fe, 0.01, 0.2, x - sx * (W / 4 - 0.06), H * 0.55, D / 2 + 0.035, 0.01); for (const dy of [-0.09, 0.09]) K.cyl(Fe, 0.007, 0.03, x - sx * (W / 4 - 0.06), H * 0.55 + dy, D / 2 + 0.02, 0.007, Math.PI / 2);
    for (const y of [0.2, H - 0.2]) K.box(Fe, 0.06, 0.03, 0.008, sx * (W / 2 - 0.05), y, D / 2 + 0.016, 0.003); }                            // charnières
  return K.build();
}
function oakIronTable() {
  const K = new Kit(), Oa = wood(0xc79a62), Fe = ironM(), W = 1.7, D = 0.82, H = 0.6;
  const top = canvasMat('chene', 256, 64, (x, w, h) => { x.fillStyle = '#c79a62'; x.fillRect(0, 0, w, h); for (let k = 0; k < 26; k++) { x.strokeStyle = `rgba(120,80,40,${0.12 + Math.random() * 0.15})`; x.lineWidth = 1; x.beginPath(); const y = Math.random() * h; x.moveTo(0, y); for (let i = 0; i <= 8; i++) x.lineTo(i * w / 8, y + Math.sin(i + k) * 2); x.stroke(); } x.fillStyle = 'rgba(90,60,30,0.6)'; x.beginPath(); x.ellipse(w * 0.7, h * 0.45, 4, 2, 0, 0, 7); x.fill(); }, 0.45);
  K.box(top, W, 0.06, D, 0, H - 0.03, 0, 0.02);
  for (const sx of [-1, 1]) { const x = sx * (W / 2 - 0.16);                                                                               // piètement en trapèze en fer
    K.tube(Fe, [[x - 0.0, 0.0, -D / 2 + 0.08], [x, H - 0.06, -D / 2 + 0.2]], 0.016, 0, 0, 0, 2); K.tube(Fe, [[x, 0.0, D / 2 - 0.08], [x, H - 0.06, D / 2 - 0.2]], 0.016, 0, 0, 0, 2);
    K.box(Fe, 0.03, 0.03, D - 0.14, x, 0.015, 0, 0.005); K.box(Fe, 0.03, 0.03, D - 0.36, x, H - 0.075, 0, 0.005); }
  K.box(Fe, W - 0.34, 0.025, 0.025, 0, 0.16, 0, 0.005);
  return K.build();
}
/** étagère bois et fer : cadre en cornière noire, croisillon au dos, 4 planches de chêne garnies */
function oakIronShelf() {
  const K = new Kit(), Oa = wood(0xc79a62), Fe = ironM(), W = 0.94, D = 0.36, H = 1.42;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(Fe, 0.03, H, 0.03, sx * (W / 2 - 0.015), H / 2, sz * (D / 2 - 0.015), 0.005);
  for (const sx of [-1, 1]) K.box(Fe, 0.02, 0.02, 0.06, sx * (W / 2 - 0.015), 0.01, 0, 0.004);                  // patins
  const L = Math.hypot(W - 0.06, H - 0.2), a = Math.atan2(H - 0.2, W - 0.06);
  for (const sg of [-1, 1]) K.box(Fe, L, 0.016, 0.008, 0, H / 2 + 0.03, -D / 2 + 0.01, 0.003, 0, 0, sg * a);      // croisillon
  const ys = [0.08, 0.44, 0.8, 1.16, H - 0.02];
  for (const y of ys) { K.box(Oa, W - 0.02, 0.035, D - 0.02, 0, y, 0, 0.008); K.box(Fe, W - 0.04, 0.02, 0.02, 0, y - 0.025, D / 2 - 0.02, 0.004); }
  // garnitures : livres, plante, bocaux, panier
  const bc = [0x8a3a44, 0x3c5a86, 0x6f8f5e, 0xd9a441, 0x6a4a32];
  for (let k = 0; k < 7; k++) K.box(enamel(bc[k % 5]), 0.035, 0.2 + (k % 3) * 0.03, 0.2, -0.38 + k * 0.04, 0.46 + 0.1 + (k % 3) * 0.015, 0, 0.006);
  K.box(enamel(bc[1]), 0.035, 0.21, 0.2, -0.08, 0.57, 0, 0.006, 0, 0, -0.3);
  K.turned(enamel(0xe9dcc0), [[0, 0], [0.06, 0], [0.075, 0.12], [0, 0.12]], 0.25, 0.82, 0); for (let k = 0; k < 6; k++) { const t = k * 1.05; K.ball(fabric(0x6f9a52), 0.05, 0.25 + Math.cos(t) * 0.05, 1.0 + (k % 2) * 0.04, Math.sin(t) * 0.04, 0.6, 1.3, 0.6); }
  for (let k = 0; k < 3; k++) { K.cyl(glassJar(), 0.045, 0.13, -0.3 + k * 0.12, 0.83, 0.02, 0.045); K.cyl(wood(0xa8703e), 0.047, 0.02, -0.3 + k * 0.12, 0.96, 0.02, 0.047); K.cyl(enamel([0xd9a441, 0xd8503a, 0x6f8f5e][k]), 0.04, 0.08, -0.3 + k * 0.12, 0.84, 0.02, 0.04); }
  K.box(fabric(0xc4ab80), 0.36, 0.18, 0.26, 0.15, 1.27, 0, 0.04); for (let k = 0; k < 5; k++) K.box(fabric(0xa88c5e), 0.37, 0.012, 0.27, 0.15, 1.2 + k * 0.035, 0, 0.004);   // panier tressé
  K.ball(enamel(0xe9dcc0), 0.05, -0.3, 1.22, 0, 1, 0.9, 1); K.ball(fabric(0x6f9a52), 0.04, -0.3, 1.29, 0, 1.4, 0.7, 1.4);
  K.box(Oa, 0.3, 0.12, 0.25, 0.2, 0.16, 0, 0.02); K.box(Fe, 0.06, 0.015, 0.01, 0.2, 0.18, 0.13, 0.003);              // caisse en bas
  return K.build();
}
let JAR: THREE.Material | null = null;
function glassJar() { return JAR ??= (() => { const m = new THREE.MeshPhysicalMaterial({ color: 0xdfeee8, roughness: 0.1, clearcoat: 1, emissive: 0x405048, emissiveIntensity: 0.15 }); softLook(m as any, 0.2); return m; })(); }
/** tabouret haut bois et fer : assise ronde en chêne, piètement noir à repose-pieds */
function oakIronStool() {
  const K = new Kit(), Oa = wood(0xc79a62), Fe = ironM(), H = 0.5;
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; K.tube(Fe, [[Math.sin(a) * 0.1, H - 0.03, Math.cos(a) * 0.1], [Math.sin(a) * 0.17, 0, Math.cos(a) * 0.17]], 0.012, 0, 0, 0, 2); }
  K.ring(Fe, 0.14, 0.01, 0, 0.18, 0, Math.PI / 2); K.ring(Fe, 0.105, 0.012, 0, H - 0.04, 0, Math.PI / 2);
  K.cyl(Oa, 0.17, 0.04, 0, H - 0.02, 0, 0.165, 0, 0, 0, 28);
  return K.build();
}
function paperLantern() {
  const K = new Kit(), Wd = wood(0x8a5a36), H = 0.8, w = 0.34;
  let paper = MC.get('washi'); if (!paper) { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#fbefd6'; x.fillRect(0, 0, 64, 128);
    x.strokeStyle = 'rgba(110,70,40,0.75)'; x.lineWidth = 2; for (let i = 1; i < 3; i++) { x.beginPath(); x.moveTo(i * 64 / 3, 0); x.lineTo(i * 64 / 3, 128); x.stroke(); } for (let j = 1; j < 5; j++) { x.beginPath(); x.moveTo(0, j * 128 / 5); x.lineTo(64, j * 128 / 5); x.stroke(); }
    x.fillStyle = 'rgba(240,127,114,0.35)'; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(14 + Math.sin(k * 2) * 8, 98 - k * 7, 3, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; paper = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffc27a, emissiveIntensity: 0.55, roughness: 0.9 }); MC.set('washi', paper); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(Wd, 0.03, H, 0.03, sx * w / 2, H / 2, sz * w / 2, 0.006);
  for (const y of [0.1, H - 0.04]) K.box(Wd, w + 0.06, 0.03, w + 0.06, 0, y, 0, 0.008);
  K.box(Wd, w + 0.1, 0.025, w + 0.1, 0, H + 0.01, 0, 0.008);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; K.add(new THREE.PlaneGeometry(w - 0.02, H - 0.17), paper, Math.sin(a) * (w / 2 - 0.004), 0.1 + (H - 0.14) / 2, Math.cos(a) * (w / 2 - 0.004), 0, a, 0); }
  K.box(Wd, w - 0.02, 0.012, w - 0.02, 0, 0.12, 0, 0.004);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(Wd, 0.045, 0.06, 0.045, sx * w / 2, 0.03, sz * w / 2, 0.01);               // pieds
  return K.build();
}
function bambooScreen() {
  const K = new Kit(), Bb = wood(0xc9b46a, 0.5), Bd = wood(0x9c8a48, 0.5), Rp = fabric(0x5a3e2a), W = 1.8, H = 1.05;
  const n = 15; for (let k = 0; k < n; k++) { const x = -W / 2 + 0.06 + k * (W - 0.12) / (n - 1), h = H - (k % 3) * 0.035, r = 0.032 + (k % 2) * 0.004;
    K.cyl(Bb, r, h, x, h / 2, 0, r * 0.97, 0, 0, 0, 10); for (const y of [h * 0.3, h * 0.62, h * 0.92]) K.cyl(Bd, r * 1.12, 0.018, x, y + (k % 2) * 0.03, 0, r * 1.12, 0, 0, 0, 10);
    K.cyl(Bd, r * 0.85, 0.005, x, h + 0.002, 0, r * 0.85, 0, 0, 0, 10); }
  for (const y of [0.25, H * 0.75]) { K.cyl(Bd, 0.022, W, 0, y, 0.045, 0.022, 0, 0, Math.PI / 2, 10); K.cyl(Bd, 0.022, W, 0, y, -0.045, 0.022, 0, 0, Math.PI / 2, 10);
    for (let k = 0; k < 5; k++) K.ring(Rp, 0.05, 0.008, -W / 2 + 0.2 + k * (W - 0.4) / 4, y, 0, 0, Math.PI * 2, Math.PI / 2); }                                     // liens de corde
  return K.build();
}
function shipClock() {
  const K = new Kit(), Br = gold(), Wd = wood(0x8a5a36), Rp = fabric(0xd9c39a), H = 0.72;
  const dial = canvasMat('cadran', 128, 128, (x, w, h) => { x.fillStyle = '#fbf4e2'; x.beginPath(); x.arc(64, 64, 64, 0, 7); x.fill(); x.fillStyle = '#2c3e5a'; x.font = 'bold 15px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    ['XII', 'III', 'VI', 'IX'].forEach((t, k) => { const a = k * Math.PI / 2; x.fillText(t, 64 + Math.sin(a) * 46, 64 - Math.cos(a) * 46); });
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; if (k % 3) { x.beginPath(); x.arc(64 + Math.sin(a) * 48, 64 - Math.cos(a) * 48, 2.5, 0, 7); x.fill(); } }
    x.strokeStyle = '#2c3e5a'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 34); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(64, 64); x.lineTo(88, 72); x.stroke();
    x.fillStyle = '#d4a636'; x.beginPath(); x.arc(64, 64, 5, 0, 7); x.fill(); x.strokeStyle = '#6aa3d2'; x.lineWidth = 2; x.beginPath(); x.arc(64, 64, 30, 0, 7); x.stroke(); }, 0.4);
  // socle en bois et pied, hublot en laiton avec vis, couronne de cordage
  K.box(Wd, 0.5, 0.06, 0.26, 0, 0.03, 0, 0.02); K.box(wood(0xa8703e), 0.42, 0.04, 0.2, 0, 0.08, 0, 0.015);
  K.box(Wd, 0.1, 0.2, 0.08, 0, 0.2, 0, 0.02);
  const cy = 0.45, R = 0.21;
  K.cyl(Br, R, 0.07, 0, cy, 0, R, Math.PI / 2, 0, 0, 32); K.ring(Br, R - 0.015, 0.018, 0, cy, 0.04, 0);
  K.add(new THREE.CircleGeometry(R - 0.03, 32), dial, 0, cy, 0.036);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; K.ball(Br, 0.012, Math.sin(a) * (R - 0.012), cy + Math.cos(a) * (R - 0.012), 0.05); }
  K.ring(Rp, R + 0.025, 0.02, 0, cy, -0.005, 0); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; K.ball(fabric(0xc4ab80), 0.012, Math.sin(a) * (R + 0.025), cy + Math.cos(a) * (R + 0.025), 0.015, 1, 1, 0.6); }
  K.ball(enamel(0x6aa3d2), 0.03, 0.18, 0.13, 0.06, 1, 0.5, 1);                                                                       // petit coquillage bleu sur le socle
  return K.build();
}
/** voile : plan (largeur le long de z, hauteur y) gonflé vers +x */
function sailGeo(w: number, h: number, bulge: number) {
  const g = new THREE.PlaneGeometry(w, h, 6, 4), P = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) { const u = P.getX(i) / (w / 2), v = P.getY(i) / (h / 2); P.setZ(i, bulge * (1 - u * u) * (1 - 0.4 * v * v)); }
  g.rotateY(Math.PI / 2); g.computeVertexNormals(); return g;
}
/** copie aux faces retournées (pour voir une surface fine des deux côtés) */
function flipGeo(g0: THREE.BufferGeometry) {
  const g = g0.clone(), ix = g.index!.array as Uint16Array | Uint32Array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k]; ix[k] = ix[k + 2]; ix[k + 2] = t; }
  const nm = g.attributes.normal.array as Float32Array; for (let k = 0; k < nm.length; k++) nm[k] = -nm[k]; return g;
}
/** coffre de marin : caisse en bois bleu délavé, ferrures, poignées de corde ; le couvercle s'ouvre sur une carte et des coquillages */
function seaChest() {
  const K = new Kit(), B = wood(0x4f7a96, 0.55), Bd = wood(0x3e6480, 0.55), Br = gold(), Rp = fabric(0xd9c39a), W = 0.84, D = 0.46, H = 0.4;
  K.box(Bd, W, 0.04, D, 0, 0.02, 0, 0.01);
  K.box(B, W - 0.02, H - 0.04, D - 0.02, 0, 0.04 + (H - 0.04) / 2, 0, 0.015);
  for (let k = 1; k < 4; k++) K.box(Bd, W - 0.01, 0.008, D - 0.01, 0, 0.04 + k * (H - 0.04) / 4, 0, 0.002);       // joints des planches
  for (const sx of [-1, 1]) { K.box(Br, 0.03, H, D + 0.008, sx * (W / 2 - 0.12), H / 2, 0, 0.004);                  // ferrures
    K.tube(Rp, [[sx * (W / 2 + 0.002), H * 0.62, -0.08], [sx * (W / 2 + 0.05), H * 0.5, 0], [sx * (W / 2 + 0.002), H * 0.62, 0.08]], 0.013, 0, 0, 0, 12);   // poignée de corde
    for (const sz of [-1, 1]) K.ball(Br, 0.014, sx * (W / 2 + 0.002), H * 0.62, sz * 0.08); }
  K.box(Br, 0.08, 0.1, 0.02, 0, H - 0.07, D / 2 + 0.006, 0.01); K.ball(enamel(0x2a2422), 0.012, 0, H - 0.075, D / 2 + 0.018, 1, 1.4, 0.5);   // serrure
  const In = new Kit();                                                                                                     // dedans (visible ouvert)
  In.box(fabric(0x8a3a44), W - 0.08, 0.01, D - 0.08, 0, H - 0.06, 0, 0.003);
  In.cyl(fabric(0xf2e4c8), 0.03, 0.3, -0.12, H - 0.025, 0.02, 0.03, 0, 0.4, Math.PI / 2, 12);                                 // carte roulée
  for (let k = 0; k < 7; k++) In.cyl(Br, 0.025, 0.006, 0.12 + (k % 3) * 0.04, H - 0.055 + ((k / 3) | 0) * 0.006, -0.05 + (k % 2) * 0.05, 0.025);   // pièces
  In.ball(enamel(0xf07f72), 0.04, 0.22, H - 0.04, 0.08, 1, 0.5, 1.1); In.ball(enamel(0xf2e4c8), 0.035, 0.05, H - 0.045, 0.1, 1.2, 0.5, 1);   // coquillages
  const L = new Kit();                                                                                                      // couvercle bombé
  L.add(new THREE.CylinderGeometry(D / 2, D / 2, W - 0.01, 24, 1, false, 0, Math.PI), B, 0, H, 0, 0, 0, Math.PI / 2, 0.5, 1, 1);
  L.box(Bd, W - 0.01, 0.025, D, 0, H + 0.005, 0, 0.006);
  for (const sx of [-1, 1]) L.add(new THREE.CylinderGeometry(D / 2 + 0.006, D / 2 + 0.006, 0.032, 24, 1, false, 0, Math.PI), Br, sx * (W / 2 - 0.12), H, 0, 0, 0, Math.PI / 2, 0.5, 1, 1);
  L.ball(fabric(0xd9c39a), 0.03, 0.2, H + 0.075, 0, 1.4, 0.35, 1.4);                                                       // cordage enroulé sur le dessus
  const g = K.build(); mobile(g, L, 'porte', [0, H, -D / 2], { axis: 'x', angle: -1.15 }); hidden(g, In, 'dedans'); return g;
}
/** maquette de voilier sur son support : coque vernie, trois mâts, voiles crème, fanion */
function shipModel() {
  const K = new Kit(), Hu = wood(0x8a5a36, 0.35), Hl = wood(0xc49a6a, 0.4), Wt = enamel(0xf2e4c8), Sl = fabric(0xf6eedc), Rd = enamel(0xd83a3a), Br = gold();
  K.box(wood(0x6a4a32), 0.6, 0.04, 0.18, 0, 0.02, 0, 0.012); K.add(new THREE.BoxGeometry(0.4, 0.012, 0.004), Br, 0, 0.03, 0.092);   // socle et plaque
  for (const x of [-0.16, 0.16]) K.box(Hl, 0.03, 0.12, 0.08, x, 0.1, 0, 0.008);                                       // berceaux
  const hull = new THREE.SphereGeometry(0.1, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  K.add(hull, Hu, 0, 0.2, 0, 0, 0, 0, 3.4, 1.2, 0.85); K.add(hull, Wt, 0, 0.195, 0, 0, 0, 0, 3.3, 0.5, 0.82);     // coque et ligne blanche
  K.box(Hl, 0.62, 0.012, 0.15, 0, 0.2, 0, 0.004);                                                                     // pont
  K.box(Hu, 0.14, 0.05, 0.13, -0.24, 0.225, 0, 0.01);                                                                 // château arrière
  K.cyl(Hu, 0.006, 0.18, 0.37, 0.2, 0, 0.004, 0, 0, -1.2);                                                            // beaupré
  for (const [x, h] of [[-0.16, 0.38], [0.02, 0.48], [0.2, 0.36]] as const) {
    K.cyl(Hu, 0.007, h, x, 0.2, 0, 0.005);
    for (let k = 0; k < 2; k++) { const y = 0.26 + k * h * 0.4, w = 0.2 - k * 0.05;
      K.cyl(Hu, 0.004, w + 0.02, x, y + h * 0.34, 0, 0.004, Math.PI / 2, 0, 0);                                     // vergue
      const sg = sailGeo(w, h * 0.34, 0.03); K.add(sg, Sl, x + 0.008, y + h * 0.17, 0); K.add(flipGeo(sg), Sl, x + 0.006, y + h * 0.17, 0); }   // voile gonflée, visible des deux côtés
    K.add(new THREE.ConeGeometry(0.02, 0.05, 3), Rd, x, 0.2 + h + 0.015, 0.012, Math.PI / 2, 0, 0, 1, 1, 0.2); }
  K.tube(fabric(0xd9c39a), [[0.47, 0.25, 0], [0.2, 0.55, 0], [0.02, 0.69, 0]], 0.0025, 0, 0, 0, 8);                   // étai
  return K.build();
}
function portBarrel() {
  const K = new Kit(), H = 0.82;
  const staves = canvasMat('douelles', 256, 64, (x, w, h) => { for (let k = 0; k < 16; k++) { x.fillStyle = k % 2 ? '#b07a48' : '#c48c56'; x.fillRect(k * w / 16, 0, w / 16, h); x.fillStyle = 'rgba(60,35,20,0.5)'; x.fillRect(k * w / 16, 0, 1.5, h); }
    for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(90,60,30,0.15)'; x.fillRect(Math.random() * w, Math.random() * h, 1, 8); } }, 0.55);
  const prof: [number, number][] = []; for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push([0.27 + Math.sin(t * Math.PI) * 0.06, t * H]); }
  K.add(new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 32), staves, 0, 0, 0);
  K.add(new THREE.CircleGeometry(0.27, 32), logEndMat(), 0, H - 0.015, 0, -Math.PI / 2);
  const Fe = ironM(); for (const t of [0.12, 0.3, 0.7, 0.88]) { const r = 0.27 + Math.sin(t * Math.PI) * 0.06; K.ring(Fe, r + 0.004, 0.012, 0, t * H, 0, Math.PI / 2); }
  for (let k = 0; k < 3; k++) K.ring(fabric(0xd9c39a), 0.1 - k * 0.025, 0.016, 0.05, H + 0.016 + k * 0.004, 0.03, Math.PI / 2);          // cordage enroulé dessus
  K.ball(enamel(0xf2e4c8), 0.03, -0.12, H + 0.02, -0.08, 1.2, 0.5, 1); K.ball(enamel(0xf07f72), 0.02, -0.12, H + 0.035, -0.08, 1, 0.5, 1);   // étoile de mer stylisée
  return K.build();
}


// ---------- 8.6 : nouveaux objets par style ----------
function zenCushion() {
  const K = new Kit(), In = fabric(0x3c4f86), Ind = fabric(0x2f3f6c), Au = gold(), Wd = wood(0xa8703e);
  K.add(new RoundedBoxGeometry(0.56, 0.1, 0.56, 4, 0.05), In, 0, 0.06, 0, 0, 0, 0, 1, 1, 1);
  K.ball(Ind, 0.02, 0, 0.11, 0, 1, 0.4, 1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { K.ring(Au, 0.012, 0.004, sx * 0.27, 0.06, sz * 0.27, 0); K.add(new THREE.ConeGeometry(0.015, 0.06, 8), Au, sx * 0.29, 0.03, sz * 0.29, 0, 0, sx * 0.4); }
  K.box(Wd, 0.34, 0.03, 0.24, 0.0, 0.015, 0.42, 0.01); teaSet(K, -0.06, 0.03, 0.42, [[0.08, 0.38], [0.1, 0.48]]);   // plateau, théière et deux tasses (était un bol seul)
  return K.build();
}
/** pierre grise mate, petit grain (lanterne, rochers) */
function pierre(color = 0x9a958c) { const k = 'p' + color; let m = MC.get(k); if (!m) { m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.92 }); softLook(m as any, 0.12); grain(m, 1); MC.set(k, m); } return m; }
/** théière en fonte (corps tourné, bec, anse, couvercle) et ses tasses sans anse, posées en (x, y, z) */
function teaSet(K: Kit, x: number, y: number, z: number, cups: [number, number][]) {
  const T = enamel(0x3e4a44), Td = enamel(0x2c3530), C = enamel(0xe9dcc0), Cg = enamel(0x6f8f5e);
  K.turned(T, [[0, 0], [0.05, 0], [0.068, 0.025], [0.07, 0.05], [0.055, 0.08], [0.03, 0.09], [0, 0.09]], x, y, z);
  K.turned(Td, [[0, 0], [0.032, 0], [0.03, 0.012], [0.012, 0.016], [0.012, 0.028], [0, 0.03]], x, y + 0.088, z);          // couvercle et bouton
  K.tube(T, [[x + 0.06, y + 0.035, z], [x + 0.09, y + 0.06, z], [x + 0.105, y + 0.09, z]], 0.011, 0, 0, 0, 8);            // bec
  K.ring(fabric(0x8a6a3a), 0.055, 0.006, x, y + 0.1, z, 0, Math.PI, Math.PI / 2);                                         // anse en rotin
  for (const [cx, cz] of cups) { K.turned(C, [[0, 0], [0.022, 0], [0.03, 0.012], [0.033, 0.045], [0.029, 0.046], [0, 0.01]], cx, y, cz); K.cyl(Cg, 0.028, 0.002, cx, y + 0.036, cz, 0.028); }   // tasses et thé vert
}
/** table basse zen : plateau épais aux bords adoucis, ceinture, pieds bas et larges, service à thé */
function zenTable() {
  const K = new Kit(), Wd = wood(0x8a5a36, 0.5), Wl = wood(0xb07a48, 0.45), H = 0.3;
  K.box(Wl, 0.86, 0.045, 0.86, 0, H - 0.022, 0, 0.018);                                            // plateau
  K.box(Wd, 0.76, 0.06, 0.76, 0, H - 0.075, 0, 0.012);                                             // ceinture
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(Wd, 0.08, H - 0.07, 0.08, sx * 0.34, (H - 0.07) / 2, sz * 0.34, 0.012);
  K.box(fabric(0x6f8f5e), 0.5, 0.004, 0.16, 0, H + 0.002, 0, 0.002);                               // chemin de table en lin
  teaSet(K, -0.05, H, 0.0, [[0.14, 0.12], [0.18, -0.1]]);
  K.ball(enamel(0xf4b6c8), 0.018, -0.25, H + 0.008, 0.22, 1, 0.4, 1); K.ball(enamel(0xf8cfdb), 0.014, -0.21, H + 0.006, 0.25, 1, 0.4, 1);   // deux pétales
  return K.build();
}
/** lanterne de pierre de jardin : socle, fût, foyer ajouré allumé, toit aux coins relevés, bouton en bulbe */
function stoneLantern() {
  const K = new Kit(), P = pierre(), Pd = pierre(0x85807a), Ms = fabric(0x7fa856);
  let glow = MC.get('lanterneP'); if (!glow) { glow = new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffb84a, emissiveIntensity: 0.9, roughness: 0.6 }); MC.set('lanterneP', glow); }
  K.add(new THREE.CylinderGeometry(0.2, 0.23, 0.08, 6), Pd, 0, 0.04, 0);                           // socle hexagonal
  K.add(new THREE.CylinderGeometry(0.075, 0.09, 0.3, 12), P, 0, 0.23, 0);                          // fût
  K.ring(Pd, 0.08, 0.012, 0, 0.3, 0, Math.PI / 2);
  K.add(new THREE.CylinderGeometry(0.17, 0.15, 0.06, 6), Pd, 0, 0.41, 0);                          // plateau du foyer
  K.add(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 6), glow, 0, 0.52, 0);                          // lumière
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; K.box(P, 0.045, 0.17, 0.045, Math.sin(a) * 0.125, 0.52, Math.cos(a) * 0.125, 0.008, 0, a); }   // montants entre les fenêtres
  K.add(new THREE.CylinderGeometry(0.06, 0.27, 0.12, 6), P, 0, 0.66, 0);                           // toit
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; K.ball(P, 0.03, Math.sin(a) * 0.26, 0.62, Math.cos(a) * 0.26, 1, 0.7, 1); }   // coins relevés
  K.ball(Pd, 0.05, 0, 0.75, 0, 1, 0.8, 1); K.add(new THREE.ConeGeometry(0.035, 0.07, 10), Pd, 0, 0.81, 0);   // bulbe
  for (const [x, z, r] of [[0.12, 0.08, 0.04], [-0.1, 0.12, 0.03], [0.05, -0.15, 0.035]]) K.ball(Ms, r, x, 0.085, z, 1.4, 0.4, 1.2);   // mousse au pied
  K.ball(Ms, 0.03, 0.18, 0.645, 0.05, 1.4, 0.35, 1);                                               // mousse sur le toit
  return K.build();
}
/** petit jardin de sable ratissé dans un cadre de bois : sillons en cercles autour de 3 pierres, petit râteau */
function sandGarden() {
  const K = new Kit(), Wd = wood(0x8a5a36, 0.5), Wl = wood(0xc49a6a, 0.5);
  const sand = canvasMat('sableZen', 256, 256, (x, w, h) => {
    x.fillStyle = '#e8dcc2'; x.fillRect(0, 0, w, h);
    const rocks = [[80, 90, 26], [170, 150, 20], [190, 70, 12]];
    for (let yy = 0; yy < h; yy += 7) { x.strokeStyle = 'rgba(150,130,100,0.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, yy); x.lineTo(w, yy); x.stroke(); }
    for (const [cx, cy, r] of rocks) { x.fillStyle = '#e8dcc2'; x.beginPath(); x.arc(cx, cy, r + 30, 0, 7); x.fill(); for (let rr = r + 6; rr < r + 32; rr += 7) { x.strokeStyle = 'rgba(150,130,100,0.38)'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.stroke(); } }
    for (let k = 0; k < 1500; k++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '120,100,70'},0.12)`; x.fillRect(Math.random() * w, Math.random() * h, 1, 1); }
  }, 1);
  const S = 0.86, H = 0.12;
  for (const [sx, sz, w, d] of [[0, 1, S, 0.06], [0, -1, S, 0.06], [1, 0, 0.06, S - 0.12], [-1, 0, 0.06, S - 0.12]] as const) K.box(Wd, w, H, d, sx * (S / 2 - 0.03), H / 2, sz * (S / 2 - 0.03), 0.015);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(Wl, 0.075, 0.02, 0.075, sx * (S / 2 - 0.03), H + 0.006, sz * (S / 2 - 0.03), 0.008);   // coins clairs
  K.add(new THREE.PlaneGeometry(S - 0.12, S - 0.12), sand, 0, H - 0.03, 0, -Math.PI / 2);
  const sc = (S - 0.12) / 256;
  for (const [cx, cy, r, c] of [[80, 90, 26, 0x8a857c], [170, 150, 20, 0x9a958c], [190, 70, 12, 0x77726a]]) K.ball(pierre(c), r * sc, (cx - 128) * sc, H - 0.03 + r * sc * 0.4, (cy - 128) * sc, 1.2, 0.8, 1);
  K.ball(fabric(0x7fa856), 0.02, (80 - 128) * sc + 0.05, H - 0.02, (90 - 128) * sc + 0.03, 1.3, 0.4, 1);   // touffe de mousse
  K.cyl(Wl, 0.007, 0.36, 0.18, H + 0.01, 0.24, 0.007, 0, 0.5, Math.PI / 2 - 0.15);                        // manche du râteau posé sur le cadre
  K.box(Wl, 0.12, 0.015, 0.025, 0.02, H - 0.005, 0.31, 0.004, 0, 0.5);
  return K.build();
}
function bonsai() {
  const K = new Kit(), Pot = enamel(0x3c4f86), Tr = wood(0x6a4a32, 0.8), Pk = fabric(0xf4b6c8), Pk2 = fabric(0xf8cfdb), Ms = fabric(0x7fa856);
  K.box(Pot, 0.5, 0.1, 0.32, 0, 0.07, 0, 0.03); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(Pot, 0.05, 0.03, 0.05, sx * 0.2, 0.015, sz * 0.12, 0.01);
  K.box(Ms, 0.46, 0.02, 0.28, 0, 0.125, 0, 0.01); K.ball(enamel(0x8a8a84), 0.05, 0.15, 0.13, 0.06, 1.2, 0.6, 1);
  K.tube(Tr, [[0, 0.12, 0], [0.04, 0.22, 0.01], [-0.05, 0.32, 0], [0.02, 0.42, 0]], 0.03, 0, 0, 0, 16);
  K.tube(Tr, [[-0.03, 0.3, 0], [-0.15, 0.36, 0.02], [-0.22, 0.38, 0]], 0.014, 0, 0, 0, 10); K.tube(Tr, [[0.0, 0.36, 0], [0.13, 0.43, -0.01], [0.2, 0.45, 0]], 0.012, 0, 0, 0, 10);
  for (const [x, y, z, r] of [[0.02, 0.48, 0, 0.11], [-0.2, 0.42, 0.01, 0.08], [0.19, 0.49, 0, 0.08], [-0.08, 0.5, 0.04, 0.07], [0.1, 0.53, -0.03, 0.07]]) { K.ball(Pk, r, x, y, z, 1.3, 0.75, 1); K.ball(Pk2, r * 0.6, x + 0.02, y + r * 0.35, z + 0.03, 1.3, 0.6, 1); }
  for (let k = 0; k < 6; k++) K.ball(Pk2, 0.012, -0.2 + k * 0.08, 0.137, 0.1 - (k % 2) * 0.18, 1, 0.3, 1);                                   // pétales tombés
  return K.build();
}
function moonChair() {
  const K = new Kit(), Y = fabric(0xfbe7a0), Yd = fabric(0xf0d27a), Au = gold(), Pk = fabric(0xf4c6d6);
  // croissant vu de profil (plan YZ), cornes vers le haut devant et derrière, épais en bas : on s'assoit dans le creux
  const R = 0.42, cO = [0, R], cI = [0, R + 0.2], rI = R - 0.01, pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2 - Math.PI / 2, p = [cO[0] + Math.cos(a) * R, cO[1] + Math.sin(a) * R]; if (Math.hypot(p[0] - cI[0], p[1] - cI[1]) >= rI) pts.push(new THREE.Vector2(...p)); }
  const inner: THREE.Vector2[] = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2 - Math.PI / 2, p = [cI[0] + Math.cos(a) * rI, cI[1] + Math.sin(a) * rI]; if (Math.hypot(p[0] - cO[0], p[1] - cO[1]) <= R) inner.push(new THREE.Vector2(...p)); }
  const ang = (p: THREE.Vector2, c: number[]) => Math.atan2(p.x - c[0], -(p.y - c[1])), sortA = (v: THREE.Vector2[], c: number[]) => v.sort((a, b) => ang(a, c) - ang(b, c));   // angle compté depuis le bas : l'arc du bas reste d'un seul tenant
  const outerArc = pts; sortA(outerArc, cO); sortA(inner, cI); inner.reverse();
  const sh = new THREE.Shape([...outerArc, ...inner]);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.56, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 4, curveSegments: 24 }); g.translate(0, 0, -0.28);
  K.add(g, Y, 0, 0.02, 0.0, 0.4, Math.PI / 2, 0, 1, 1, 1);   // penché en arrière : grande corne derrière (dossier), petite devant
  for (const [z, y, r] of [[0.12, 0.1, 0.035], [-0.15, 0.14, 0.025], [0.0, 0.06, 0.02]]) K.ball(Yd, r, 0.31, y, z, 0.4, 1, 1);                // cratères doux
  K.box(Pk, 0.5, 0.07, 0.3, 0, 0.3, 0.02, 0.035, 0.25);                                                                                                // coussin rose
  star(K, Au, 0.29, 0.42, -0.1, 0.045);   // petite étoile dorée sur le flanc
  return K.build();
}
function star(K: Kit, m: THREE.Material, x: number, y: number, z: number, r: number, depth = 0.4) {
  const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + Math.PI / 2, rr = k % 2 ? r * 0.45 : r; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; k ? sh.lineTo(px, py) : sh.moveTo(px, py); } sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: r * depth, bevelEnabled: true, bevelThickness: r * 0.15, bevelSize: r * 0.12, bevelSegments: 2 }); g.translate(0, 0, -r * depth / 2);
  K.add(g, m, x, y, z);
}
function starLamp() {
  const K = new Kit(), Au = gold();
  let glow = MC.get('etoile'); if (!glow) { glow = new THREE.MeshStandardMaterial({ color: 0xbfe3f8, emissive: 0x9fd3f2, emissiveIntensity: 0.6, roughness: 0.35 }); MC.set('etoile', glow); }
  // 23/12 : socle en petit nuage (était un disque de bois) et étoile plus bombée
  const Cl = fabric(0xf6f4ff); for (const [x, z, r] of [[0, 0, 0.11], [0.09, 0.03, 0.08], [-0.09, 0.02, 0.085], [0.02, -0.08, 0.075], [-0.03, 0.08, 0.07]]) K.ball(Cl, r, x, 0.05, z, 1, 0.62, 1);
  K.cyl(Au, 0.012, 0.3, 0, 0.1, 0, 0.012);
  star(K, glow, 0, 0.5, 0, 0.17, 0.75); K.ring(Au, 0.022, 0.006, 0, 0.365, 0, Math.PI / 2); for (let k = 0; k < 3; k++) star(K, Au, Math.sin(k * 2.1) * 0.16, 0.34 + k * 0.1, Math.cos(k * 2.1) * 0.05 + 0.06, 0.025);
  return K.build();
}
function peachChair() {
  // 23/12 : refait. Avant : une coque fine posée au-dessus d'un tabouret à pattes vertes (on voyait le bord de la coque, ça faisait coquille vide).
  // Maintenant : une demi-pêche rembourrée pour s'asseoir, une coque épaisse derrière comme un dossier enveloppant, bourrelet au bord, tige et feuille.
  const K = new Kit(), Pc = fabric(0xf7b3a0), Pc2 = fabric(0xfbd3bf), Pr = fabric(0xf09a88), Cr = fabric(0xfbefd6), Lf = fabric(0x7fa856), St = wood(0x7a5434, 0.6);
  K.ball(Pc, 0.37, 0, 0.2, 0, 1, 0.46, 1);                                                            // assise : demi-pêche bombée
  K.ball(Pr, 0.3, 0, 0.12, 0, 1.18, 0.35, 1.18);                                                      // dessous plus rosé
  K.add(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 32), Cr, 0, 0.36, 0.02); K.ring(Cr, 0.31, 0.03, 0, 0.36, 0.02);   // galette crème et son boudin
  K.ball(fabric(0xead9b8), 0.018, 0, 0.395, 0.02, 1, 0.5, 1);                                         // bouton de capiton
  const R = 0.42, cy = 0.36, cz = -0.04, tM = Math.PI * 0.56;
  K.add(new THREE.SphereGeometry(R, 32, 16, Math.PI, Math.PI, 0, tM), Pc, 0, cy, cz);                 // coque arrière
  const gIn = new THREE.SphereGeometry(R - 0.05, 32, 16, Math.PI, Math.PI, 0, tM);                    // garnissage intérieur clair, faces tournées vers le dedans
  { const ix = gIn.index!.array as Uint16Array | Uint32Array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k]; ix[k] = ix[k + 2]; ix[k + 2] = t; } const nm = gIn.attributes.normal.array as Float32Array; for (let k = 0; k < nm.length; k++) nm[k] = -nm[k]; }
  K.add(gIn, Pc2, 0, cy, cz);
  K.ring(Pc, R - 0.025, 0.032, 0, cy, cz, 0, Math.PI);                                                // bourrelet du bord (cache l'épaisseur)
  const pts: number[][] = []; for (let k = 0; k <= 10; k++) { const t = k / 10 * tM; pts.push([0, cy + Math.cos(t) * (R + 0.004), cz - Math.sin(t) * (R + 0.004)]); }
  K.tube(Pr, pts, 0.012, 0, 0, 0, 20);                                                                // sillon de la pêche dans le dos
  K.cyl(St, 0.018, 0.08, 0, cy + R - 0.01, cz - 0.02, 0.012, -0.3);                                   // tige
  K.ball(Lf, 0.08, 0.06, cy + R + 0.06, cz - 0.04, 1.2, 0.22, 0.55);                                  // feuille
  K.tube(fabric(0x5f8a46), [[0.0, cy + R + 0.06, cz - 0.04], [0.06, cy + R + 0.072, cz - 0.04], [0.14, cy + R + 0.06, cz - 0.04]], 0.005, 0, 0, 0, 8);   // nervure
  return K.build();
}
/** table champignon : grand chapeau à pois posé sur un pied trapu, mousse et petits champignons au pied */
function mushroomTable() {
  const K = new Kit(), Cap = enamel(0xd8503a), Dot = enamel(0xfbefd6), Stem = fabric(0xf2e4c8), Gill = fabric(0xe8d2b0), Ms = fabric(0x7fa856), H = 0.56;
  K.turned(Stem, [[0, 0], [0.2, 0], [0.22, 0.03], [0.16, 0.1], [0.12, 0.3], [0.13, H - 0.08], [0, H - 0.08]], 0, 0, 0);     // pied trapu
  K.add(new THREE.CylinderGeometry(0.44, 0.44, 0.02, 40), Gill, 0, H - 0.07, 0);                                          // lamelles
  K.add(new THREE.SphereGeometry(0.46, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), Cap, 0, H - 0.07, 0, 0, 0, 0, 1, 0.16, 1);   // chapeau bombé
  K.add(new THREE.CylinderGeometry(0.4, 0.4, 0.01, 40), Cap, 0, H, 0);                                                    // plateau plat pour poser
  for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.13 + (k % 3) * 0.1; K.ball(Dot, 0.035 + (k % 2) * 0.012, Math.cos(a) * r, H + 0.004, Math.sin(a) * r, 1, 0.12, 1); }
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.3; K.ball(Dot, 0.03, Math.cos(a) * 0.43, H - 0.05, Math.sin(a) * 0.43, 1, 0.5, 1); }   // pois sur le bord
  for (const [x, z, r] of [[0.2, 0.1, 0.06], [-0.18, 0.16, 0.05], [0.05, -0.22, 0.055]]) K.ball(Ms, r, x, 0.02, z, 1.5, 0.35, 1.3);
  for (const [x, z, h] of [[0.26, -0.06, 0.08], [0.3, 0.02, 0.06]]) { K.cyl(Stem, 0.012, h, x, 0, z, 0.015); K.ball(Cap, 0.03, x, h, z, 1, 0.6, 1); }   // petits champignons
  return K.build();
}
/** miroir de fée : ovale sur pied, cadre en liane dorée, fleurs et feuilles */
function fairyMirror() {
  const K = new Kit(), Au = gold(), Lf = fabric(0x7fa856), Wd = wood(0xf2e4c8, 0.45);
  let glass = MC.get('miroirFee'); if (!glass) { glass = new THREE.MeshPhysicalMaterial({ color: 0xcfe6f2, roughness: 0.06, metalness: 0.2, clearcoat: 1, emissive: 0x8fb8d0, emissiveIntensity: 0.12 }); MC.set('miroirFee', glass); }
  K.turned(Wd, [[0, 0], [0.18, 0], [0.18, 0.03], [0.07, 0.06], [0, 0.06]], 0, 0, 0);
  for (const sx of [-1, 1]) K.tube(Wd, [[sx * 0.1, 0.05, 0], [sx * 0.2, 0.3, 0], [sx * 0.27, 0.62, 0]], 0.016, 0, 0, 0, 12);          // pied en lyre
  const cy = 0.9, a = 0.27, b = 0.38;
  K.add(new THREE.CircleGeometry(1, 40), glass, 0, cy, 0.01, 0, 0, 0, a, b, 1);
  K.add(new THREE.CircleGeometry(1, 40), Wd, 0, cy, -0.012, 0, Math.PI, 0, a + 0.02, b + 0.02, 1);                                     // dos
  K.add(new THREE.TorusGeometry(1, 0.06, 8, 48), Au, 0, cy, 0, 0, 0, 0, a + 0.012, b + 0.012, 0.5);                                   // cadre
  for (let k = 0; k < 14; k++) { const t = k / 14 * Math.PI * 2, x = Math.sin(t) * (a + 0.02), y = cy + Math.cos(t) * (b + 0.02); K.ball(Lf, 0.03, x, y, 0.02, 1.4, 0.7, 0.4); }   // feuilles de la liane
  const Fl = [0xf4b6c8, 0xfbe7a0, 0xc9b4f0];
  for (let k = 0; k < 5; k++) { const t = (k / 5) * Math.PI * 2 + 0.4, x = Math.sin(t) * (a + 0.03), y = cy + Math.cos(t) * (b + 0.03);
    for (let q = 0; q < 5; q++) { const u = q * Math.PI * 0.4; K.ball(fabric(Fl[k % 3]), 0.022, x + Math.cos(u) * 0.022, y + Math.sin(u) * 0.022, 0.035, 1, 1, 0.4); } K.ball(Au, 0.012, x, y, 0.045); }
  star(K, Au, 0, cy + b + 0.06, 0, 0.04);
  return K.build();
}
/** lampadaire « atomique » rétro : trépied fin à embouts, tige chromée, trois globes crème sur bras courbés */
function atomicLamp() {
  const K = new Kit(), Cr = chrome(), Bk = vinyl(0x2e2a2a), Rd = vinyl(0xd83a3a);
  let glow = MC.get('globeRetro'); if (!glow) { glow = new THREE.MeshStandardMaterial({ color: 0xfff3d8, emissive: 0xffd890, emissiveIntensity: 0.55, roughness: 0.4 }); MC.set('globeRetro', glow); }
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; K.tube(Bk, [[0, 0.22, 0], [Math.sin(a) * 0.12, 0.1, Math.cos(a) * 0.12], [Math.sin(a) * 0.22, 0.015, Math.cos(a) * 0.22]], 0.011, 0, 0, 0, 10); K.ball(Cr, 0.02, Math.sin(a) * 0.22, 0.015, Math.cos(a) * 0.22, 1, 0.6, 1); }
  K.cyl(Cr, 0.014, 1.0, 0, 0.7, 0, 0.014); K.ball(Rd, 0.03, 0, 0.62, 0);
  for (const [a, y, L] of [[0.2, 1.05, 0.22], [2.3, 0.95, 0.24], [4.3, 1.14, 0.18]] as const) {
    const x = Math.sin(a) * L, z = Math.cos(a) * L;
    K.tube(Cr, [[0, y - 0.12, 0], [x * 0.5, y - 0.02, z * 0.5], [x, y, z]], 0.008, 0, 0, 0, 10);
    K.ball(glow, 0.075, x, y + 0.06, z); K.cyl(Bk, 0.03, 0.03, x, y, z, 0.04);                                   // globe et douille
  }
  K.ball(Cr, 0.022, 0, 1.2, 0);
  return K.build();
}
/** téléphone rétro à cadran sur un guéridon tulipe */
function retroPhone() {
  const K = new Kit(), Cr = chrome(), Wt = vinyl(0xf6ecd8), Mt = vinyl(0x6ab8b0), Mtd = vinyl(0x4f9a92), H = 0.6;
  K.cyl(Cr, 0.17, 0.025, 0, 0, 0, 0.19, 0, 0, 0, 28); K.turned(Wt, [[0, 0], [0.05, 0], [0.025, 0.15], [0.02, H - 0.12], [0.06, H - 0.03], [0, H - 0.03]], 0, 0.02, 0);   // pied tulipe
  K.cyl(Wt, 0.24, 0.03, 0, H - 0.03, 0, 0.24, 0, 0, 0, 32); K.ring(Cr, 0.24, 0.008, 0, H - 0.015, 0, Math.PI / 2);   // plateau à jonc chromé
  const y = H;
  K.box(Mt, 0.2, 0.08, 0.16, 0, y + 0.04, 0, 0.035, -0.2);                                                       // corps incliné
  K.cyl(Wt, 0.05, 0.012, 0, y + 0.085, 0.035, 0.05, -0.2 + Math.PI / 2 - Math.PI / 2, 0, 0, 24);
  K.add(new THREE.CylinderGeometry(0.052, 0.052, 0.012, 24), Wt, 0, y + 0.09, 0.03, -0.2);                        // cadran
  for (let k = 0; k < 10; k++) { const a = k * 0.55 - 1.2; K.ball(Mtd, 0.007, Math.sin(a) * 0.036, y + 0.098 + Math.cos(a) * 0.036 * Math.sin(0.2) * -1, 0.03 + Math.cos(a) * 0.036 * Math.cos(0.2), 1, 0.5, 1); }   // trous du cadran
  K.ball(Cr, 0.01, 0, y + 0.098, 0.03);
  for (const sx of [-1, 1]) K.box(Mtd, 0.03, 0.03, 0.03, sx * 0.075, y + 0.095, -0.05, 0.01);                   // fourches
  K.cyl(Mt, 0.016, 0.2, 0, y + 0.13, -0.05, 0.016, 0, 0, Math.PI / 2, 12);                                        // combiné
  for (const sx of [-1, 1]) K.ball(Mt, 0.032, sx * 0.1, y + 0.13, -0.05, 1, 0.7, 1.15);
  K.tube(vinyl(0x2e2a2a), [[0.1, y + 0.03, -0.07], [0.15, y + 0.01, -0.12], [0.1, y + 0.005, -0.17], [0.13, y + 0.003, -0.2]], 0.005, 0, 0, 0, 16);   // cordon
  return K.build();
}
function counterStool() {
  const K = new Kit(), R = vinyl(0xd83a3a), C = vinyl(0xf6ecd8), Cr = chrome(), H = 0.5;
  K.cyl(Cr, 0.16, 0.03, 0, 0.015, 0, 0.18, 0, 0, 0, 24); K.cyl(Cr, 0.025, H - 0.1, 0, (H - 0.1) / 2 + 0.03, 0, 0.03); K.ring(Cr, 0.12, 0.012, 0, 0.2, 0, Math.PI / 2);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; K.cyl(Cr, 0.008, 0.12, Math.sin(a) * 0.06, 0.2, Math.cos(a) * 0.06, 0.008, Math.PI / 2, a, 0); }
  K.cyl(R, 0.17, 0.08, 0, H, 0, 0.17, 0, 0, 0, 28); K.ring(Cr, 0.17, 0.01, 0, H - 0.04, 0, Math.PI / 2); K.ring(C, 0.12, 0.012, 0, H + 0.041, 0, Math.PI / 2);
  K.box(R, 0.3, 0.2, 0.06, 0, H + 0.15, -0.14, 0.03, -0.15); K.box(C, 0.24, 0.05, 0.065, 0, H + 0.16, -0.135, 0.02, -0.15); K.cyl(Cr, 0.01, 0.12, 0, H + 0.04, -0.13, 0.01, -0.15);
  return K.build();
}
function jukebox() {
  const K = new Kit(), Wd = wood(0x8a3a2a, 0.35), Cr = chrome(), H = 1.05, W = 0.62, D = 0.42;
  let neon = MC.get('neon'); if (!neon) { neon = new THREE.MeshStandardMaterial({ color: 0xffb070, emissive: 0xff9a50, emissiveIntensity: 0.7, roughness: 0.3 }); MC.set('neon', neon); }
  let neon2 = MC.get('neon2'); if (!neon2) { neon2 = new THREE.MeshStandardMaterial({ color: 0x9fe0c8, emissive: 0x7fd8b8, emissiveIntensity: 0.6, roughness: 0.3 }); MC.set('neon2', neon2); }
  K.box(Wd, W, H * 0.6, D, 0, H * 0.3, 0, 0.05);
  K.add(new THREE.CylinderGeometry(W / 2, W / 2, D, 32, 1, false, -Math.PI / 2, Math.PI), Wd, 0, H * 0.6, 0, Math.PI / 2, 0, 0, 1, 1, 1);
  K.add(new THREE.TorusGeometry(W / 2 - 0.05, 0.03, 10, 32, Math.PI), neon, 0, H * 0.6, D / 2 + 0.005);
  K.add(new THREE.TorusGeometry(W / 2 - 0.12, 0.02, 10, 32, Math.PI), neon2, 0, H * 0.6, D / 2 + 0.005);
  for (const sx of [-1, 1]) K.box(neon, 0.05, H * 0.55, 0.03, sx * (W / 2 - 0.05), H * 0.32, D / 2 + 0.005, 0.015);
  K.box(glassDark(), W - 0.2, 0.18, 0.02, 0, H * 0.5, D / 2 + 0.005, 0.02); for (let k = 0; k < 5; k++) K.cyl(Cr, 0.035, 0.005, -0.12 + k * 0.06, H * 0.5, D / 2 + 0.018, 0.035, Math.PI / 2);   // disques
  K.box(Cr, W - 0.2, 0.08, 0.03, 0, H * 0.33, D / 2 + 0.01, 0.01); for (let k = 0; k < 6; k++) K.box(vinyl([0xd83a3a, 0xf6ecd8][k % 2]), 0.04, 0.03, 0.015, -0.15 + k * 0.06, H * 0.33, D / 2 + 0.03, 0.004);
  K.box(Cr, W - 0.14, 0.2, 0.02, 0, H * 0.13, D / 2 + 0.005, 0.01); for (let k = 0; k < 6; k++) K.box(Wd, W - 0.2, 0.012, 0.012, 0, 0.06 + k * 0.03, D / 2 + 0.016, 0.003);   // grille du haut-parleur
  return K.build();
}
function shipWheel() {
  const K = new Kit(), Wd = wood(0x8a5a36), Wl = wood(0xb07a48), Br = gold(), R = 0.32, cy = 0.58;
  K.box(Wd, 0.36, 0.06, 0.28, 0, 0.03, 0, 0.02); K.box(Wd, 0.1, cy - 0.06, 0.1, 0, (cy - 0.06) / 2 + 0.06, -0.04, 0.02);
  K.cyl(Br, 0.05, 0.08, 0, cy, 0.0, 0.05, Math.PI / 2);
  K.ring(Wl, R, 0.025, 0, cy, 0.03, 0); K.ring(Br, R * 0.45, 0.012, 0, cy, 0.03, 0);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; K.turned(Wl, [[0, 0], [0.018, 0], [0.014, R * 0.9], [0.022, R + 0.02], [0.03, R + 0.06], [0.026, R + 0.11], [0, R + 0.12]], 0, cy, 0.03, -a); }
  return K.build();
}
function anchorStatue() {
  const K = new Kit(), Fe = ironM(), St = enamel(0xd8d0c0), Rp = fabric(0xd9c39a);
  K.box(St, 0.4, 0.12, 0.3, 0, 0.06, 0, 0.03); K.box(St, 0.34, 0.03, 0.24, 0, 0.135, 0, 0.012);
  K.cyl(Fe, 0.025, 0.55, 0, 0.42, 0, 0.022); K.ring(Fe, 0.05, 0.015, 0, 0.74, 0, 0); K.box(Fe, 0.3, 0.035, 0.04, 0, 0.62, 0, 0.012);
  K.add(new THREE.TorusGeometry(0.18, 0.025, 10, 24, Math.PI), Fe, 0, 0.32, 0, 0, 0, Math.PI);
  for (const sx of [-1, 1]) K.add(new THREE.ConeGeometry(0.045, 0.1, 4), Fe, sx * 0.19, 0.33, 0, 0, Math.PI / 4, -sx * 0.5);
  K.tube(Rp, [[0.04, 0.74, 0], [0.12, 0.6, 0.04], [0.02, 0.48, 0.05], [-0.08, 0.4, 0.04], [-0.02, 0.28, 0.03], [0.08, 0.18, 0.06]], 0.012, 0, 0, 0, 40);
  return K.build();
}
/** lampe planète : globe à bandes (canvas) avec anneau incliné, sur un pied en croissant de lune, petites étoiles */
function planetLamp() {
  const K = new Kit(), Au = gold(), Wd = wood(0x2e3a5a, 0.4);
  const bands = canvasMat('planete', 128, 64, (x, w, h) => { const c = ['#f2c98a', '#e8a86a', '#f6dcb0', '#d98c5a', '#f2c98a', '#fbe6c4', '#e0a070']; for (let k = 0; k < 7; k++) { x.fillStyle = c[k]; x.fillRect(0, k * h / 7, w, h / 7 + 1); }
    for (let k = 0; k < 60; k++) { x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(Math.random() * w, Math.random() * h, 6, 1); } x.fillStyle = '#c8704a'; x.beginPath(); x.ellipse(80, 38, 9, 5, 0, 0, 7); x.fill(); }, 0.6);
  (bands as THREE.MeshStandardMaterial).emissive = new THREE.Color(0xffc880); (bands as THREE.MeshStandardMaterial).emissiveIntensity = 0.35; (bands as THREE.MeshStandardMaterial).emissiveMap = (bands as THREE.MeshStandardMaterial).map;
  K.cyl(Wd, 0.14, 0.04, 0, 0, 0, 0.15, 0, 0, 0, 28); K.ring(Au, 0.145, 0.008, 0, 0.04, 0, Math.PI / 2);
  K.turned(Au, [[0, 0], [0.02, 0], [0.014, 0.1], [0.012, 0.26], [0.05, 0.31], [0.06, 0.33], [0, 0.33]], 0, 0.04, 0);   // pied doré et coupelle
  K.add(new THREE.SphereGeometry(0.15, 32, 20), bands, 0, 0.5, 0, 0, 0, 0.35);
  K.add(new THREE.TorusGeometry(0.235, 0.035, 6, 48), enamel(0xc9b4f0), 0, 0.5, 0, Math.PI / 2 - 0.6, 0, 0, 1, 1, 0.3);   // anneau
  for (const [x, y, z] of [[0.12, 0.08, 0.1], [-0.13, 0.06, 0.08]]) star(K, Au, x, y, z, 0.025);
  return K.build();
}
/** lunette astronomique sur trépied en bois, tube bleu nuit à bagues dorées, chercheur */
function telescope() {
  const K = new Kit(), Wd = wood(0xa8703e), Tb = enamel(0x2e3a5a), Au = gold(), Bk = enamel(0x2a2422);
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; K.tube(Wd, [[0, 0.62, 0], [Math.sin(a) * 0.28, 0.0, Math.cos(a) * 0.28]], 0.016, 0, 0, 0, 2); K.ball(Bk, 0.02, Math.sin(a) * 0.28, 0.01, Math.cos(a) * 0.28, 1, 0.5, 1); }
  K.cyl(Wd, 0.012, 0.02, 0, 0.3, 0, 0.012); K.ring(Au, 0.13, 0.006, 0, 0.3, 0, Math.PI / 2);                           // tablette d'accessoires
  K.cyl(Au, 0.04, 0.06, 0, 0.62, 0, 0.035); K.box(Bk, 0.08, 0.06, 0.06, 0, 0.7, 0, 0.01);                              // monture
  const tilt = -0.55, L = 0.8, cy = 0.76;
  const dir = [Math.cos(tilt), -Math.sin(tilt)];   // le long de x, levé vers le ciel
  K.cyl(Tb, 0.055, L, 0, cy, 0, 0.045, 0, 0, -Math.PI / 2 - tilt);                                                     // tube (plus large devant)
  for (const t of [-0.38, 0.1, 0.36]) K.cyl(Au, 0.058 + t * 0.012, 0.025, dir[0] * t, cy + dir[1] * t, 0, 0.058 + t * 0.012, 0, 0, -Math.PI / 2 - tilt);   // bagues
  K.cyl(Bk, 0.064, 0.09, dir[0] * 0.43, cy + dir[1] * 0.43, 0, 0.062, 0, 0, -Math.PI / 2 - tilt);                    // pare-buée
  K.cyl(Bk, 0.018, 0.08, -dir[0] * 0.44, cy - dir[1] * 0.44, 0, 0.014, 0, 0, -Math.PI / 2 - tilt);                   // oculaire
  K.cyl(Tb, 0.016, 0.22, dir[0] * 0.05 + 0.03, cy + dir[1] * 0.05 + 0.07, 0, 0.016, 0, 0, -Math.PI / 2 - tilt);      // chercheur
  return K.build();
}
function ufoLamp() {
  const K = new Kit(), Cr = chrome(), Sg = enamel(0x86a874);
  let dome = MC.get('dome'); if (!dome) { dome = new THREE.MeshStandardMaterial({ color: 0xbfe8e0, emissive: 0x9fe0d0, emissiveIntensity: 0.5, roughness: 0.2 }); MC.set('dome', dome); }
  K.cyl(Cr, 0.13, 0.03, 0, 0.015, 0, 0.15); K.cyl(Cr, 0.012, 0.45, 0, 0.25, 0, 0.012);
  K.add(new THREE.SphereGeometry(0.26, 28, 10), Cr, 0, 0.5, 0, 0, 0, 0, 1, 0.22, 1); K.ring(Sg, 0.25, 0.015, 0, 0.5, 0, Math.PI / 2);
  K.add(new THREE.SphereGeometry(0.12, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), dome, 0, 0.53, 0);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; K.ball(k % 2 ? dome : enamel(0xeab345), 0.018, Math.sin(a) * 0.2, 0.49, Math.cos(a) * 0.2, 1, 0.7, 1); }
  return K.build();
}
function toyRocket() {
  const K = new Kit(), Cr = enamel(0xf6efe0), Co = enamel(0xf07f72), Bl = enamel(0x6aa3d2), Au = gold();
  K.turned(Cr, [[0, 0.12], [0.11, 0.12], [0.13, 0.3], [0.12, 0.5], [0.08, 0.66], [0.03, 0.74], [0, 0.76]], 0, 0, 0);
  K.ring(Co, 0.125, 0.012, 0, 0.3, 0, Math.PI / 2); K.add(new THREE.ConeGeometry(0.06, 0.1, 16), Co, 0, 0.78, 0);
  K.cyl(Au, 0.05, 0.02, 0, 0.45, 0.11, 0.05, Math.PI / 2 - 0.08); K.cyl(Bl, 0.038, 0.022, 0, 0.45, 0.115, 0.038, Math.PI / 2 - 0.08);    // hublot
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; K.box(Co, 0.02, 0.18, 0.12, Math.sin(a) * 0.12, 0.13, Math.cos(a) * 0.12, 0.01, 0, a, 0); }
  K.cyl(enamel(0x8a8a84), 0.08, 0.06, 0, 0.1, 0, 0.06);
  let fl = MC.get('flamme'); if (!fl) { fl = new THREE.MeshStandardMaterial({ color: 0xffd07a, emissive: 0xffa040, emissiveIntensity: 0.6 }); MC.set('flamme', fl); }
  K.add(new THREE.ConeGeometry(0.05, 0.1, 12), fl, 0, 0.03, 0, Math.PI, 0, 0);
  star(K, Au, 0, 0.6, 0.105, 0.03);
  return K.build();
}
/** table de banquet du château : épais plateau de chêne sombre, pieds en balustre, entretoise en fer, gobelets, chandelier et pain */
function banquetTable() {
  const K = new Kit(), Oa = wood(0x6a4428, 0.5), Ol = wood(0x8a5a36, 0.5), Fe = ironM(), Au = gold(), W = 1.8, D = 0.86, H = 0.6;
  K.box(Oa, W, 0.07, D, 0, H - 0.035, 0, 0.02); K.box(Ol, W - 0.1, 0.06, D - 0.1, 0, H - 0.1, 0, 0.01);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.turned(Ol, legProf(H - 0.13, 0.045), sx * (W / 2 - 0.14), 0, sz * (D / 2 - 0.14));
  K.box(Fe, W - 0.3, 0.03, 0.03, 0, 0.12, 0, 0.006); for (const sx of [-1, 1]) K.box(Fe, 0.03, 0.03, D - 0.3, sx * (W / 2 - 0.14), 0.12, 0, 0.006);
  K.box(fabric(0x8a2a3a), 0.46, 0.006, D + 0.06, 0, H + 0.002, 0, 0.003); for (const sz of [-1, 1]) K.box(Au, 0.46, 0.012, 0.012, 0, H - 0.03, sz * (D / 2 + 0.03), 0.003);   // chemin pourpre à galon doré
  for (const [x, z] of [[-0.55, 0.22], [0.5, -0.2], [0.62, 0.24]]) { K.turned(Au, [[0, 0], [0.03, 0], [0.012, 0.01], [0.008, 0.05], [0.035, 0.07], [0.04, 0.12], [0, 0.1]], x, H, z); }   // gobelets
  K.turned(Fe, [[0, 0], [0.08, 0], [0.03, 0.03], [0.015, 0.2], [0.07, 0.24], [0, 0.24]], 0, H, 0);
  for (const dx of [-0.06, 0, 0.06]) { K.cyl(enamel(0xfbefd6), 0.014, 0.1, dx, H + 0.24, 0, 0.014); }
  let fl = MC.get('flammeBougie'); if (!fl) { fl = new THREE.MeshBasicMaterial({ color: 0xffb040 }); MC.set('flammeBougie', fl); }
  for (const dx of [-0.06, 0, 0.06]) K.add(new THREE.ConeGeometry(0.01, 0.035, 8), fl, dx, H + 0.36, 0);
  K.box(wood(0xa8703e), 0.36, 0.025, 0.24, -0.45, H + 0.012, -0.12, 0.01); K.ball(enamel(0xd9a46c), 0.08, -0.45, H + 0.05, -0.12, 1.3, 0.6, 0.8);   // planche et pain
  for (let k = 0; k < 5; k++) K.ball(enamel(0xb0443a), 0.025, 0.3 + (k % 3) * 0.04, H + 0.03 + ((k / 3) | 0) * 0.03, 0.05 + (k % 2) * 0.03);       // pommes
  return K.build();
}
/** panoplie : bouclier aux armes de l'île (soleil sur fond bleu et or) et deux épées croisées en bois, sur un pied */
function shieldStand() {
  const K = new Kit(), Wd = wood(0x6a4428, 0.5), Au = gold(), Bl = enamel(0x2e4a86), Fe = chrome(), Rd = enamel(0xb0443a);
  K.box(Wd, 0.46, 0.06, 0.26, 0, 0.03, 0, 0.015); K.box(Wd, 0.08, 1.0, 0.06, 0, 0.53, -0.06, 0.015);
  for (const sg of [-1, 1]) { const a = sg * 0.55;
    K.box(Fe, 0.045, 0.9, 0.012, 0, 0.86, -0.01, 0.004, 0, 0, a);                                  // lame
    K.box(Au, 0.18, 0.03, 0.03, -Math.sin(a) * 0.42, 0.86 - Math.cos(a) * 0.42, -0.01, 0.008, 0, 0, a);               // garde
    K.cyl(Wd, 0.017, 0.12, -Math.sin(a) * 0.5, 0.86 - Math.cos(a) * 0.5, -0.01, 0.017, 0, 0, a);                  // poignée
    K.ball(Au, 0.025, -Math.sin(a) * 0.57, 0.86 - Math.cos(a) * 0.57, -0.01); }
  const sh = new THREE.Shape(); sh.moveTo(-0.2, 0.2); sh.lineTo(0.2, 0.2); sh.lineTo(0.2, 0.02); sh.quadraticCurveTo(0.18, -0.18, 0, -0.27); sh.quadraticCurveTo(-0.18, -0.18, -0.2, 0.02); sh.closePath();
  const gS = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.015, bevelSegments: 2 });
  K.add(gS, Au, 0, 0.78, 0.02, 0, 0, 0, 1.06, 1.06, 1); K.add(gS, Bl, 0, 0.79, 0.04, 0, 0, 0, 0.92, 0.92, 1);
  K.box(Rd, 0.36, 0.05, 0.02, 0, 0.84, 0.085, 0.006);                                                                 // bande rouge
  K.cyl(Au, 0.06, 0.02, 0, 0.73, 0.085, 0.06, Math.PI / 2, 0, 0, 20); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; K.add(new THREE.ConeGeometry(0.018, 0.05, 6), Au, Math.sin(a) * 0.085, 0.73 + Math.cos(a) * 0.085, 0.085, 0, 0, -a); }   // soleil
  return K.build();
}
function throne() {
  const K = new Kit(), Wd = wood(0x7a3a2a, 0.35), Au = gold(), Rv = fabric(0x8a2a3a), S = 0.4;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.turned(Wd, legProf(S, 0.035), sx * 0.24, 0, sz * 0.2);
  K.box(Wd, 0.6, 0.06, 0.5, 0, S, 0, 0.02); K.box(Rv, 0.52, 0.08, 0.44, 0, S + 0.06, 0.01, 0.035);
  K.box(Wd, 0.6, 0.75, 0.06, 0, S + 0.4, -0.23, 0.02); K.box(Rv, 0.46, 0.6, 0.04, 0, S + 0.38, -0.19, 0.03);
  K.add(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 24, 1, false, -Math.PI / 2, Math.PI), Wd, 0, S + 0.78, -0.23, Math.PI / 2, 0, 0, 1, 1, 0.5);
  for (let k = -2; k <= 2; k++) K.ball(Au, 0.025, k * 0.1, S + 0.83 + (2 - Math.abs(k)) * 0.03, -0.23);
  for (const sx of [-1, 1]) { K.box(Wd, 0.06, 0.06, 0.46, sx * 0.29, S + 0.22, 0.0, 0.02); K.turned(Wd, legProf(0.2, 0.025), sx * 0.29, S, 0.2); K.ball(Au, 0.03, sx * 0.29, S + 0.26, 0.22); K.ball(Au, 0.035, sx * 0.29, S + 0.8, -0.23); }
  star(K, Au, 0, S + 0.62, -0.165, 0.05);
  return K.build();
}
function candelabra() {
  const K = new Kit(), Fe = ironM(), Cr = enamel(0xfbf4e2), H = 1.2;
  let fl = MC.get('flamme'); if (!fl) { fl = new THREE.MeshStandardMaterial({ color: 0xffd07a, emissive: 0xffa040, emissiveIntensity: 0.6 }); MC.set('flamme', fl); }
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; K.tube(Fe, [[0, 0.15, 0], [Math.sin(a) * 0.12, 0.05, Math.cos(a) * 0.12], [Math.sin(a) * 0.2, 0.01, Math.cos(a) * 0.2]], 0.014); }
  K.cyl(Fe, 0.016, H - 0.1, 0, (H - 0.1) / 2 + 0.05, 0, 0.016); for (const y of [0.4, 0.8]) K.ring(Fe, 0.03, 0.01, 0, y, 0, Math.PI / 2);
  K.ring(Fe, 0.25, 0.012, 0, H - 0.05, 0, Math.PI / 2);
  for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5, x = Math.sin(a) * 0.25, z = Math.cos(a) * 0.25;
    K.cyl(Fe, 0.03, 0.02, x, H - 0.03, z, 0.025); K.cyl(Cr, 0.018, 0.12, x, H + 0.04, z, 0.018); K.add(new THREE.SphereGeometry(0.014, 8, 6), fl, x, H + 0.12, z, 0, 0, 0, 1, 1.8, 1); }
  for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 + 0.6; K.tube(Fe, [[0, H - 0.3, 0], [Math.sin(a) * 0.14, H - 0.15, Math.cos(a) * 0.14], [Math.sin(a) * 0.25, H - 0.05, Math.cos(a) * 0.25]], 0.008); }
  return K.build();
}
function banner() {
  const K = new Kit(), Wd = wood(0x8a5a36), Au = gold(), H = 1.5;
  const flag = canvasMat('banniere', 64, 128, (x, w, h) => { x.fillStyle = '#3c4f86'; x.fillRect(0, 0, w, h); x.fillStyle = '#d4a636'; x.fillRect(0, 0, w, 6); x.fillRect(4, 0, 3, h); x.fillRect(w - 7, 0, 3, h);
    x.beginPath(); x.moveTo(w / 2, 30); x.lineTo(w / 2 + 14, 52); x.lineTo(w / 2, 74); x.lineTo(w / 2 - 14, 52); x.fill(); x.fillStyle = '#f2e4c8'; x.beginPath(); x.arc(w / 2, 52, 6, 0, 7); x.fill();
    x.fillStyle = '#d83a3a'; x.beginPath(); x.moveTo(0, h - 20); x.lineTo(w / 2, h); x.lineTo(w, h - 20); x.lineTo(w, h); x.lineTo(0, h); x.fill(); }, 0.9);
  K.box(Wd, 0.36, 0.06, 0.3, 0, 0.03, 0, 0.02); K.cyl(Wd, 0.022, H, 0, H / 2, 0, 0.02); K.cyl(Wd, 0.014, 0.44, 0, H - 0.1, 0.02, 0.014, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) K.ball(Au, 0.022, sx * 0.23, H - 0.1, 0.02); K.add(new THREE.ConeGeometry(0.03, 0.08, 8), Au, 0, H + 0.04, 0);
  const g = new THREE.PlaneGeometry(0.38, 0.7, 6, 6); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 12) * 0.012); g.computeVertexNormals();
  K.add(g, flag, 0, H - 0.47, 0.035); K.ring(Au, 0.012, 0.004, 0, H - 0.1, 0.03, 0);
  return K.build();
}


// =====================================================================
// ÉTAPE 8.7 — SAISONS ET FÊTES (lot A)
// =====================================================================
function glowMat(key: string, color: number, emissive: number, k = 0.6) { let m = MC.get(key); if (!m) { m = new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: k, roughness: 0.35 }); MC.set(key, m); } return m; }
function giftBox(K: Kit, x: number, z: number, w: number, h: number, d: number, paper: number, ribbon: number, ry = 0, y0 = 0) {
  const P = enamel(paper), R = vinyl(ribbon); const cs = Math.cos(ry), sn = Math.sin(ry);
  K.box(P, w, h, d, x, y0 + h / 2, z, 0.012, 0, ry); K.box(P, w + 0.015, h * 0.18, d + 0.015, x, y0 + h - h * 0.09, z, 0.01, 0, ry);   // couvercle
  K.box(R, w + 0.02, h + 0.004, 0.035, x, y0 + h / 2, z, 0.004, 0, ry); K.box(R, 0.035, h + 0.004, d + 0.02, x, y0 + h / 2, z, 0.004, 0, ry);
  for (const s of [-1, 1]) K.add(new THREE.TorusGeometry(0.035, 0.012, 8, 16), R, x + cs * s * 0.035, y0 + h + 0.025, z - sn * s * 0.035, 0, ry + Math.PI / 2, s * 0.6, 1, 1, 0.6);
  K.ball(R, 0.016, x, y0 + h + 0.012, z);
}
function gifts() {
  const K = new Kit();
  giftBox(K, -0.12, -0.05, 0.3, 0.26, 0.3, 0xd83a3a, 0xd4a636, 0.2);
  giftBox(K, 0.18, 0.04, 0.24, 0.2, 0.24, 0x4f8a5a, 0xf2e4c8, -0.3);
  giftBox(K, 0.02, 0.2, 0.16, 0.13, 0.16, 0xf2e4c8, 0xf07f72, 0.6);
  giftBox(K, -0.1, -0.03, 0.16, 0.12, 0.16, 0x6aa3d2, 0xf6efe0, -0.4, 0.29);
  return K.build();
}
/** peluche : corps en poire, tête ronde, oreilles selon l'espèce, museau, coutures, nœud */
function plush(kind: 'ours' | 'lapin' | 'chat' | 'chien' | 'elephant', fur: number, belly: number, bow: number) {
  const K = new Kit(), F = fabric(fur), B = fabric(belly), Bw = fabric(bow), Ey = enamel(0x2a2220), Ns = enamel(kind === 'lapin' || kind === 'chat' ? 0xf28aa0 : 0x3a2a24);
  K.ball(F, 0.17, 0, 0.17, 0, 1, 1.05, 0.9); K.ball(B, 0.11, 0, 0.16, 0.08, 1, 1.1, 0.6);                                              // corps, ventre
  for (const sx of [-1, 1]) { K.ball(F, 0.075, sx * 0.13, 0.06, 0.1, 0.9, 0.8, 1.4); K.ball(B, 0.045, sx * 0.13, 0.06, 0.2, 1, 1, 0.3);   // pattes arrière + coussinets
    K.ball(F, 0.055, sx * 0.17, 0.22, 0.05, 0.8, 1.3, 0.8, ); }                                                                              // bras
  const hy = 0.42; K.ball(F, 0.16, 0, hy, 0.01, 1.05, 0.95, 0.95);
  K.ball(B, 0.065, 0, hy - 0.04, 0.13, 1.2, 0.85, 0.8); K.ball(Ns, 0.022, 0, hy - 0.02, 0.19, 1.3, 0.9, 0.8);                          // museau, nez
  for (const sx of [-1, 1]) K.ball(Ey, 0.02, sx * 0.065, hy + 0.03, 0.14, 1, 1.15, 0.6);
  K.tube(enamel(0x3a2a24), [[-0.025, hy - 0.06, 0.185], [0, hy - 0.07, 0.19], [0.025, hy - 0.06, 0.185]], 0.004, 0, 0, 0, 6);
  if (kind === 'ours') for (const sx of [-1, 1]) { K.ball(F, 0.055, sx * 0.11, hy + 0.12, 0, 1, 1, 0.6); K.ball(B, 0.03, sx * 0.11, hy + 0.12, 0.025, 1, 1, 0.4); }
  if (kind === 'lapin') for (const sx of [-1, 1]) { K.ball(F, 0.045, sx * 0.06, hy + 0.2, -0.01, 0.8, 2.6, 0.6); K.ball(B, 0.025, sx * 0.06, hy + 0.2, 0.012, 0.8, 2.2, 0.3); }
  if (kind === 'chat') for (const sx of [-1, 1]) { K.add(new THREE.ConeGeometry(0.055, 0.1, 4), F, sx * 0.09, hy + 0.15, 0, 0, Math.PI / 4, -sx * 0.25); }
  if (kind === 'chat') { for (const sx of [-1, 1]) for (const k of [0, 1]) K.tube(enamel(0x5a5050), [[sx * 0.06, hy - 0.03 - k * 0.015, 0.17], [sx * 0.15, hy - 0.02 - k * 0.03, 0.17]], 0.002, 0, 0, 0, 3); K.tube(F, [[0, 0.08, -0.15], [0.12, 0.05, -0.2], [0.2, 0.15, -0.15]], 0.025, 0, 0, 0, 12); }
  if (kind === 'chien') for (const sx of [-1, 1]) K.ball(B, 0.06, sx * 0.15, hy, -0.01, 0.6, 1.6, 0.9);
  if (kind === 'elephant') { for (const sx of [-1, 1]) K.ball(F, 0.11, sx * 0.15, hy + 0.02, -0.03, 0.4, 1, 1); K.tube(F, [[0, hy - 0.04, 0.14], [0, hy - 0.12, 0.2], [0, hy - 0.2, 0.2], [0, hy - 0.22, 0.26]], 0.04, 0, 0, 0, 12); }
  // nœud papillon et petite couture
  for (const sx of [-1, 1]) K.add(new THREE.ConeGeometry(0.035, 0.07, 10), Bw, sx * 0.035, hy - 0.15, 0.12, 0, 0, sx * Math.PI / 2); K.ball(Bw, 0.016, 0, hy - 0.15, 0.13);
  K.tube(fabric(new THREE.Color(fur).multiplyScalar(0.8).getHex()), [[0, hy + 0.15, 0.06], [0, hy + 0.1, 0.13]], 0.003, 0, 0, 0, 4);
  const g = K.build(); g.scale.setScalar(1.25); return g;
}
function bookPile() {
  const K = new Kit(); let y = 0; const L = [[0.42, 0.07, 0.3], [0.38, 0.06, 0.28], [0.4, 0.075, 0.27], [0.34, 0.055, 0.25], [0.3, 0.05, 0.22]];
  L.forEach(([w, h, d], k) => { book(K, (k % 2 ? 0.02 : -0.015), y + h / 2, 0, h, w, d, [0x8a2a3a, 0x2c3e5a, 0xd4a636, 0x4f8a5a, 0x9a6436][k], Math.PI / 2, 0.15 * (k % 2 ? 1 : -1)); y += h; });
  K.turned(enamel(0xf2e4c8), [[0, 0], [0.012, 0], [0.006, 0.05], [0, 0.05]], 0.08, y, 0.05); K.tube(enamel(0x2c3e5a), [[0.0, y + 0.004, -0.06], [0.1, y + 0.004, 0.0]], 0.006, 0, 0, 0, 3);   // encrier et plume
  K.add(new THREE.ConeGeometry(0.012, 0.16, 6), fabric(0xf6efe0), 0.12, y + 0.08, 0.06, 0, 0, -0.5);
  return K.build();
}
function mushroomLamp() {
  const K = new Kit(), St = fabric(0xf2e4c8), Cap = glowMat('champi', 0xe2622e, 0xd8541f, 0.35), Dot = glowMat('pois', 0xfff6dc, 0xffe8b0, 0.5);
  K.turned(St, [[0, 0], [0.16, 0], [0.13, 0.05], [0.1, 0.2], [0.11, 0.35], [0, 0.35]], 0, 0, 0);
  K.add(new THREE.SphereGeometry(0.33, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), Cap, 0, 0.32, 0, 0, 0, 0, 1, 0.75, 1);
  K.cyl(glowMat('lamelles', 0xf6dcb0, 0xffd08a, 0.6), 0.33, 0.02, 0, 0.32, 0, 0.3, 0, 0, 0, 28);
  for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.1 + (k % 3) * 0.07, ph = Math.acos(Math.min(0.95, r / 0.33)); K.ball(Dot, 0.03 + (k % 2) * 0.01, Math.sin(a) * r, 0.32 + Math.sin(ph) * 0.33 * 0.75 - 0.01, Math.cos(a) * r, 1, 0.4, 1); }
  for (let k = 0; k < 6; k++) { const a = k * 1.05; K.ball(fabric(0x7fa856), 0.04, Math.sin(a) * 0.17, 0.02, Math.cos(a) * 0.17, 1, 0.4, 1); }                      // mousse
  return K.build();
}
function wreath(K: Kit, x: number, y: number, z: number, R: number, leaf: number[], berry: number, bow: number, ry = 0) {
  for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; K.ball(fabric(leaf[k % leaf.length]), R * 0.22, x + Math.cos(a) * R * Math.cos(ry), y + Math.sin(a) * R, z - Math.cos(a) * R * Math.sin(ry), 1.2, 0.8, 0.6); }
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + 0.3; K.ball(vinyl(berry), R * 0.08, x + Math.cos(a) * R * 1.05 * Math.cos(ry), y + Math.sin(a) * R * 1.05, z + R * 0.14 - Math.cos(a) * R * Math.sin(ry)); }
  for (const s of [-1, 1]) K.add(new THREE.TorusGeometry(R * 0.2, R * 0.07, 8, 16), vinyl(bow), x + s * R * 0.2, y - R * 0.95, z + R * 0.15, 0, ry, s * 0.5, 1, 0.7, 0.5);
  K.ball(vinyl(bow), R * 0.08, x, y - R * 0.95, z + R * 0.18);
}
function autumnWreath() {
  const K = new Kit(), Wd = wood(0x8a5a36);
  K.box(Wd, 0.06, 0.06, 0.4, 0, 0.03, 0, 0.02); K.box(Wd, 0.4, 0.06, 0.06, 0, 0.03, 0, 0.02); K.cyl(Wd, 0.02, 0.5, 0, 0.27, -0.02, 0.02);   // petit pied
  wreath(K, 0, 0.6, 0, 0.2, [0xe2622e, 0xd4a636, 0xc8452a, 0x9a6436], 0x7a3a2a, 0xd4a636);
  for (let k = 0; k < 3; k++) K.ball(wood(0x9a6436, 0.6), 0.025, -0.1 + k * 0.1, 0.42, 0.04, 1, 1.2, 1);                                                      // glands
  return K.build();
}
function xmasTree() {
  const K = new Kit(), G1 = fabric(0x2f6a3a), G2 = fabric(0x3f7f48), Wd = wood(0x8a5a36), Au = gold();
  const Lt = glowMat('guirl', 0xfff2c0, 0xffd77a, 0.9);
  K.box(enamel(0xd83a3a), 0.36, 0.2, 0.36, 0, 0.1, 0, 0.03); K.box(enamel(0xf2e4c8), 0.38, 0.03, 0.38, 0, 0.19, 0, 0.01);                                  // cache-pot
  K.cyl(Wd, 0.04, 0.12, 0, 0.25, 0, 0.04);
  const tiers = [[0.42, 0.34, 0.3], [0.34, 0.3, 0.55], [0.26, 0.28, 0.78], [0.17, 0.26, 0.98]];
  tiers.forEach(([r, h, y], k) => { const cone = new THREE.ConeGeometry(r, h, 18, 2); const pa = cone.attributes.position; for (let i = 0; i < pa.count; i++) { const a = Math.atan2(pa.getZ(i), pa.getX(i)); if (pa.getY(i) < -h / 2 + 1e-3) { const f = 1 + 0.08 * Math.cos(a * 9); pa.setX(i, pa.getX(i) * f); pa.setZ(i, pa.getZ(i) * f); } } cone.computeVertexNormals(); K.add(cone, k % 2 ? G2 : G1, 0, y, 0); });
  const cols = [0xd83a3a, 0xd4a636, 0x6aa3d2, 0xf2e4c8, 0xf07f72];
  for (let k = 0; k < 22; k++) { const t = k / 22, y = 0.2 + t * 0.85, r = (1 - t) * 0.4 + 0.04, a = k * 2.4; K.ball(vinyl(cols[k % 5]), 0.028, Math.sin(a) * r, y, Math.cos(a) * r); }
  for (let k = 0; k < 60; k++) { const t = k / 60, y = 0.17 + t * 0.9, r = (1 - t) * 0.42 + 0.03, a = t * Math.PI * 7; K.ball(Lt, 0.011, Math.sin(a) * r, y, Math.cos(a) * r); }   // guirlande lumineuse en spirale
  star(K, glowMat('etoileor', 0xffe08a, 0xffc040, 0.6), 0, 1.18, 0, 0.08);
  giftBox(K, 0.32, 0.25, 0.16, 0.12, 0.16, 0xd83a3a, 0xd4a636, 0.4); giftBox(K, -0.3, 0.28, 0.14, 0.1, 0.14, 0x4f8a5a, 0xf2e4c8, -0.3);
  return K.build();
}
function xmasWreath() {
  const K = new Kit(), Wd = wood(0x8a5a36);
  K.box(Wd, 0.06, 0.06, 0.4, 0, 0.03, 0, 0.02); K.box(Wd, 0.4, 0.06, 0.06, 0, 0.03, 0, 0.02); K.cyl(Wd, 0.02, 0.5, 0, 0.27, -0.02, 0.02);
  wreath(K, 0, 0.6, 0, 0.2, [0x2f6a3a, 0x3f7f48, 0x2a5a32], 0xd83a3a, 0xd83a3a);
  for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.8; K.add(new THREE.ConeGeometry(0.018, 0.06, 8), wood(0x9a6436, 0.7), Math.cos(a) * 0.2, 0.6 + Math.sin(a) * 0.2, 0.05, 0.3); }   // pommes de pin
  return K.build();
}
function snowGlobe() {
  const K = new Kit(), Wd = wood(0x7a3a2a, 0.35), Au = gold(), Sn = enamel(0xfbfbf6);
  let gl = MC.get('verre'); if (!gl) { gl = new THREE.MeshPhysicalMaterial({ color: 0xe8f6ff, roughness: 0.05, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false }); MC.set('verre', gl); }
  K.turned(Wd, [[0, 0], [0.16, 0], [0.17, 0.03], [0.14, 0.1], [0.12, 0.12], [0, 0.12]], 0, 0, 0); K.ring(Au, 0.15, 0.008, 0, 0.06, 0, Math.PI / 2);
  K.add(new THREE.SphereGeometry(0.11, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), Sn, 0, 0.12, 0, 0, 0, 0, 1, 0.25, 1);
  K.box(enamel(0xd83a3a), 0.07, 0.06, 0.06, 0.0, 0.17, 0, 0.008); K.add(new THREE.ConeGeometry(0.06, 0.05, 4), enamel(0xf6efe0), 0, 0.225, 0, 0, Math.PI / 4);   // maisonnette
  K.add(new THREE.ConeGeometry(0.03, 0.09, 8), fabric(0x2f6a3a), 0.06, 0.18, -0.03); K.add(new THREE.ConeGeometry(0.025, 0.07, 8), fabric(0x3f7f48), -0.06, 0.17, 0.02);
  for (let k = 0; k < 14; k++) K.ball(Sn, 0.006, Math.sin(k * 2.3) * 0.08, 0.2 + (k % 5) * 0.025, Math.cos(k * 2.3) * 0.08);
  const g = K.build(); const glob = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), gl); glob.position.y = 0.24; glob.renderOrder = 2; g.add(glob); return g;
}
function advent() {
  const K = new Kit(), G = fabric(0x2f6a3a), Cd = enamel(0xd83a3a), Cr = enamel(0xf6efe0), Au = gold(), Fl = glowMat('flamme', 0xffd07a, 0xffa040, 0.6);
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; K.ball(G, 0.05, Math.cos(a) * 0.2, 0.04, Math.sin(a) * 0.2, 1.2, 0.6, 0.8); }
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4, x = Math.cos(a) * 0.2, z = Math.sin(a) * 0.2, h = 0.16 + k * 0.02;
    K.cyl(Au, 0.035, 0.015, x, 0.07, z, 0.03); K.cyl(Cd, 0.026, h, x, 0.08 + h / 2, z, 0.026); K.ball(Cr, 0.01, x + 0.02, 0.08 + h - 0.02, z + 0.015, 1, 2, 1); K.add(new THREE.SphereGeometry(0.012, 8, 6), Fl, x, 0.08 + h + 0.02, z, 0, 0, 0, 1, 1.8, 1); }
  for (let k = 0; k < 6; k++) { const a = k * 1.05; K.ball(vinyl(0xd83a3a), 0.015, Math.cos(a) * 0.24, 0.08, Math.sin(a) * 0.24); }
  return K.build();
}
function jackLantern() {
  const K = new Kit(), Or = enamel(0xe8742e), Gn = fabric(0x5e8a40);
  let inside = MC.get('citrouille_in'); if (!inside) { inside = new THREE.MeshStandardMaterial({ color: 0xffd060, emissive: 0xffa030, emissiveIntensity: 1.0 }); MC.set('citrouille_in', inside); }
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; K.ball(Or, 0.15, Math.sin(a) * 0.12, 0.2, Math.cos(a) * 0.12, 0.75, 1, 0.75); }
  K.ball(Or, 0.17, 0, 0.2, 0, 1, 0.95, 1);
  K.cyl(wood(0x6a4a32, 0.8), 0.025, 0.1, 0.01, 0.4, 0, 0.018, 0, 0, 0.2); K.tube(Gn, [[0.02, 0.4, 0], [0.1, 0.44, 0.04], [0.14, 0.4, 0.08]], 0.008, 0, 0, 0, 8); K.ball(Gn, 0.04, 0.15, 0.4, 0.09, 1.4, 0.3, 1);
  // visage souriant (pas effrayant), creusé : bord sombre et lueur jaune posés sur la courbe du quartier avant
  // (23/12 : avant, des disques plats crème à moitié rentrés dans la citrouille, le visage se lisait mal et de travers)
  let glow = MC.get('citrouille_lueur'); if (!glow) { glow = new THREE.MeshBasicMaterial({ color: 0xffb436 }); MC.set('citrouille_lueur', glow); }
  const dark = enamel(0x4a2208);
  const zs = (x: number, y: number) => 0.12 + 0.1125 * Math.sqrt(Math.max(0.05, 1 - (x / 0.1125) ** 2 - ((y - 0.2) / 0.15) ** 2));
  const hole = (x: number, y: number, r: number, sy = 1) => { const z = zs(x, y); K.ball(dark, r * 1.25, x, y, z - 0.004, 1, sy, 0.35); K.ball(glow, r, x, y, z + 0.002, 1, sy, 0.3); };
  for (const sx of [-1, 1]) hole(sx * 0.045, 0.262, 0.02, 1.35);        // yeux ronds un peu ovales
  for (let k = 0; k <= 18; k++) { const t = (k / 18 - 0.5) * 2, x = t * 0.065, y = 0.175 - (1 - t * t) * 0.03; hole(x, y, 0.014 + (1 - t * t) * 0.006); }   // sourire
  for (const sx of [-1, 1]) { const x = sx * 0.085, y = 0.2; K.ball(vinyl(0xf07f72), 0.018, x, y, zs(x, y) - 0.003, 1, 0.6, 0.3); }   // joues
  return K.build();
}
function scarecrow() {
  const K = new Kit(), Wd = wood(0x8a5a36), St = fabric(0xe8c96a), Sk = fabric(0xf2e4c8), Sh = fabric(0x6a8fbf), Pt = fabric(0x9a6436), Ht = fabric(0xc8a050);
  K.cyl(Wd, 0.025, 1.2, 0, 0.6, 0, 0.025); K.cyl(Wd, 0.02, 0.7, 0, 0.85, 0, 0.02, 0, 0, Math.PI / 2);
  K.box(Sh, 0.32, 0.36, 0.18, 0, 0.82, 0, 0.06); for (const sx of [-1, 1]) { K.cyl(Sh, 0.05, 0.22, sx * 0.24, 0.86, 0, 0.045, 0, 0, Math.PI / 2); for (let k = 0; k < 4; k++) K.add(new THREE.ConeGeometry(0.012, 0.08, 4), St, sx * (0.36 + k * 0.005), 0.86 + (k - 1.5) * 0.02, 0, 0, 0, sx * Math.PI / 2); }
  K.box(fabric(0xd83a3a), 0.1, 0.1, 0.01, 0.08, 0.76, 0.095, 0.01, 0, 0, 0.2);                                                                                         // pièce rapiécée
  K.box(Pt, 0.3, 0.14, 0.17, 0, 0.6, 0, 0.04);
  K.ball(Sk, 0.13, 0, 1.12, 0, 1, 1.05, 1); for (const sx of [-1, 1]) K.ball(enamel(0x2a2220), 0.018, sx * 0.045, 1.14, 0.12); K.tube(enamel(0x3a2a24), [[-0.04, 1.08, 0.12], [0, 1.065, 0.125], [0.04, 1.08, 0.12]], 0.005, 0, 0, 0, 6);
  for (const sx of [-1, 1]) K.ball(vinyl(0xf07f72), 0.018, sx * 0.08, 1.09, 0.1, 1, 0.6, 0.4);
  K.cyl(Ht, 0.24, 0.02, 0, 1.22, 0, 0.24, 0, 0, 0, 24); K.cyl(Ht, 0.09, 0.12, 0, 1.29, 0, 0.11); K.ring(fabric(0xd83a3a), 0.11, 0.012, 0, 1.25, 0, Math.PI / 2);
  for (let k = 0; k < 10; k++) { const a = k * 0.63; K.add(new THREE.ConeGeometry(0.012, 0.09, 4), St, Math.sin(a) * 0.1, 1.04, Math.cos(a) * 0.1, Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5); }
  K.box(Wd, 0.3, 0.04, 0.3, 0, 0.02, 0, 0.01);
  return K.build();
}
function springBranch() {
  const K = new Kit(), Tr = wood(0x6a4a32, 0.8), Pk = fabric(0xf4b6c8), Pk2 = fabric(0xfbe0e8);
  K.turned(enamel(0xf6efe0), [[0, 0], [0.08, 0], [0.11, 0.1], [0.09, 0.22], [0.05, 0.3], [0.06, 0.34], [0, 0.34]], 0, 0, 0); K.ring(enamel(0x6aa3d2), 0.1, 0.008, 0, 0.13, 0, Math.PI / 2);
  for (const [a, h, b] of [[0.3, 0.9, 0.2], [-0.4, 0.8, -0.25], [1.8, 0.7, 0.3]]) { const pts: number[][] = [[0, 0.32, 0], [Math.sin(a) * 0.08, 0.32 + h * 0.5, Math.cos(a) * 0.08], [Math.sin(a) * 0.2 + b * 0.1, 0.32 + h, Math.cos(a) * 0.15]];
    K.tube(Tr, pts, 0.01, 0, 0, 0, 12); const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    for (let i = 3; i <= 10; i++) { const P = c.getPointAt(i / 10); for (let j = 0; j < 2; j++) { const o = (j ? 1 : -1) * 0.03; K.ball(i % 2 ? Pk : Pk2, 0.03, P.x + o, P.y + j * 0.01, P.z - o * 0.5, 1, 0.8, 1); } } }
  return K.build();
}


// =====================================================================
// ÉTAPE 8.7 — INSTRUMENTS, TABLEAUX, CAFÉ, GÂTEAU (lot B)
// =====================================================================
function guitarBody(K: Kit, m: THREE.Material, s: number, x: number, y: number, z: number, rx: number) {
  const sh = new THREE.Shape(); sh.moveTo(0, -0.2 * s);
  sh.bezierCurveTo(0.17 * s, -0.2 * s, 0.17 * s, 0.02 * s, 0.1 * s, 0.05 * s); sh.bezierCurveTo(0.14 * s, 0.1 * s, 0.13 * s, 0.22 * s, 0, 0.22 * s);
  sh.bezierCurveTo(-0.13 * s, 0.22 * s, -0.14 * s, 0.1 * s, -0.1 * s, 0.05 * s); sh.bezierCurveTo(-0.17 * s, 0.02 * s, -0.17 * s, -0.2 * s, 0, -0.2 * s);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.07 * s, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 16 }); g.translate(0, 0, -0.035 * s);
  K.add(g, m, x, y, z, rx, 0, 0);
}
function stand(K: Kit, h: number) { const Fe = ironM(); for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + 0.5; K.tube(Fe, [[0, 0.12, -0.08], [Math.sin(a) * 0.15, 0.01, -0.08 + Math.cos(a) * 0.15]], 0.008, 0, 0, 0, 2); }
  K.cyl(Fe, 0.01, h, 0, h / 2 + 0.05, -0.08, 0.01); K.tube(Fe, [[-0.1, 0.12, 0.02], [0, 0.1, -0.06], [0.1, 0.12, 0.02]], 0.01, 0, 0, 0, 8); }
function guitar() {
  const K = new Kit(), Top = wood(0xe2b47a, 0.35), Sd = wood(0x8a4a2a, 0.35), Nk = wood(0x5a3a26, 0.4), Au = gold(), Cr = enamel(0xf6efe0);
  stand(K, 0.32); const rx = -0.18, y = 0.33, z = 0.03;
  guitarBody(K, Sd, 1, 0, y, z - 0.01, rx); guitarBody(K, Top, 0.97, 0, y, z + 0.012, rx);
  K.cyl(enamel(0x2a2220), 0.045, 0.012, 0, y + 0.06, z + 0.06, 0.045, Math.PI / 2 + rx); K.ring(Cr, 0.05, 0.005, 0, y + 0.06, z + 0.06, rx);   // rosace
  K.box(Nk, 0.06, 0.04, 0.02, 0, y - 0.1, z + 0.065, 0.006, rx); K.box(Nk, 0.045, 0.42, 0.03, 0, y + 0.42, z - 0.06, 0.008, rx);              // chevalet, manche
  K.box(Nk, 0.08, 0.14, 0.03, 0, y + 0.69, z - 0.11, 0.015, rx); for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) K.cyl(Au, 0.008, 0.03, sx * 0.05, y + 0.64 + k * 0.04, z - 0.1 - k * 0.007, 0.008, 0, 0, Math.PI / 2);
  K.ring(vinyl(0xd83a3a), 0.04, 0.01, 0.0, y + 0.55, z - 0.06, rx + Math.PI / 2);                                                                 // ruban
  return K.build();
}
function violin() {
  const K = new Kit(), Vb = wood(0xa84a1e, 0.25), Nk = wood(0x2a2220, 0.4), Cr = enamel(0xf6efe0), Au = gold();
  stand(K, 0.25); const rx = -0.2, y = 0.3, z = 0.03;
  guitarBody(K, Vb, 0.62, 0, y, z, rx);
  for (const sx of [-1, 1]) K.tube(enamel(0x2a2220), [[sx * 0.03, y + 0.02, z + 0.04], [sx * 0.04, y + 0.06, z + 0.03], [sx * 0.03, y + 0.1, z + 0.03]], 0.004, 0, 0, 0, 6);   // ouïes en f
  K.box(Nk, 0.03, 0.26, 0.02, 0, y + 0.22, z - 0.03, 0.006, rx); K.ball(Nk, 0.022, 0, y + 0.37, z - 0.07, 1, 1.4, 1);                                     // manche, volute
  K.box(enamel(0xe8d0a0), 0.045, 0.018, 0.015, 0, y - 0.04, z + 0.05, 0.004, rx);
  K.tube(wood(0x8a5a36), [[0.18, 0.05, 0.08], [0.2, 0.4, 0.02], [0.21, 0.62, -0.02]], 0.005, 0, 0, 0, 6); K.cyl(enamel(0xf6efe0), 0.002, 0.55, 0.205, 0.34, 0.04, 0.002, -0.12);   // archet
  return K.build();
}
function piano() {
  const K = new Kit(), Wd = wood(0x5a2e22, 0.25), Wd2 = wood(0x7a3a2a, 0.3), Iv = enamel(0xfbf4e2), Eb = enamel(0x1e1a18), Au = gold(), W = 0.98, H = 0.9, D = 0.42;
  K.box(Wd, W, H, 0.26, 0, H / 2, -D / 2 + 0.13, 0.02);                                                                                         // caisse
  K.box(Wd2, W - 0.12, H - 0.42, 0.02, 0, 0.48 + (H - 0.48) / 2 - 0.02, -D / 2 + 0.265, 0.01);                                                // panneau avant
  K.box(Wd, W + 0.04, 0.04, 0.3, 0, H + 0.02, -D / 2 + 0.13, 0.015);                                                                           // couvercle
  K.box(Wd, W, 0.06, 0.2, 0, 0.42, 0.04, 0.012);                                                                                                // plateau des touches
  for (let k = 0; k < 21; k++) K.box(Iv, W / 22 - 0.003, 0.02, 0.12, -W / 2 + 0.03 + (k + 0.5) * (W - 0.06) / 21, 0.46, 0.07, 0.003);
  for (let k = 0; k < 20; k++) { if ([2, 6, 9, 13, 16].includes(k % 21)) continue; if (k % 7 === 2 || k % 7 === 6) continue; K.box(Eb, (W - 0.06) / 21 * 0.55, 0.025, 0.075, -W / 2 + 0.03 + (k + 1) * (W - 0.06) / 21, 0.477, 0.045, 0.003); }
  K.box(Wd, W, 0.03, 0.06, 0, 0.5, -0.02, 0.01);
  for (const sx of [-1, 1]) { K.box(Wd, 0.05, 0.42, 0.24, sx * (W / 2 - 0.025), 0.21, 0.02, 0.015); K.turned(Wd, legProf(0.38, 0.03), sx * (W / 2 - 0.04), 0, 0.12); }
  for (const sx of [-1, 1]) { K.cyl(Au, 0.03, 0.02, sx * 0.3, 0.72, -D / 2 + 0.275, 0.03, Math.PI / 2); K.cyl(enamel(0xfff2c0), 0.012, 0.08, sx * 0.3, 0.77, -D / 2 + 0.29, 0.012); }   // bougeoirs
  K.box(Iv, 0.26, 0.18, 0.01, 0, 0.66, -D / 2 + 0.28, 0.004, -0.2);                                                                              // partition
  for (const sx of [-1, 1]) K.box(Au, 0.04, 0.04, 0.03, sx * 0.08, 0.04, -0.02, 0.008);                                                          // pédales
  return K.build();
}
function accordion() {
  const K = new Kit(), R = vinyl(0xd83a3a), Cr = chrome(), Iv = enamel(0xfbf4e2), Eb = enamel(0x1e1a18), Bl = fabric(0xf6efe0), Wd = wood(0x8a5a36);
  K.box(Wd, 0.4, 0.05, 0.3, 0, 0.025, 0, 0.02);
  K.box(R, 0.1, 0.32, 0.2, -0.17, 0.22, 0, 0.02); K.box(R, 0.1, 0.32, 0.2, 0.17, 0.22, 0, 0.02);
  for (let k = 0; k < 8; k++) K.box(k % 2 ? Bl : fabric(0xc8463a), 0.03, 0.3, 0.19, -0.105 + k * 0.03, 0.22, 0, 0.006);                          // soufflet
  for (let k = 0; k < 8; k++) K.box(Iv, 0.012, 0.03, 0.06, 0.225, 0.08 + k * 0.035, 0.0, 0.003); for (let k = 0; k < 5; k++) K.box(Eb, 0.014, 0.018, 0.04, 0.23, 0.097 + k * 0.05, -0.01, 0.003);
  for (let k = 0; k < 12; k++) K.ball(Cr, 0.008, -0.225, 0.12 + (k % 4) * 0.045, -0.05 + Math.floor(k / 4) * 0.05);
  for (const sx of [-1, 1]) K.box(Cr, 0.1, 0.012, 0.012, sx * 0.17, 0.38, 0.1, 0.003);
  K.tube(fabric(0x6f8f5e), [[-0.17, 0.38, -0.1], [0, 0.46, -0.1], [0.17, 0.38, -0.1]], 0.012, 0, 0, 0, 10);
  return K.build();
}
/** petit chevalet avec un tableau original peint (4 sujets) */
function artwork(kind: 'aube' | 'champ' | 'vague' | 'bouquet') {
  const K = new Kit(), W1 = wood(0x8a5a36), Au = gold();
  const P = canvasMat('art_' + kind, 200, 160, (x, w, h) => {
    if (kind === 'aube') { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2c3e7a'); g.addColorStop(0.55, '#f0a070'); g.addColorStop(1, '#f6d8a0'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#ffe8a8'; x.beginPath(); x.arc(w * 0.5, h * 0.66, 22, 0, 7); x.fill(); for (let k = 0; k < 30; k++) { x.fillStyle = '#fff6dc'; x.fillRect(Math.random() * w, Math.random() * h * 0.35, 2, 2); }
      x.fillStyle = '#3a4a6a'; x.beginPath(); x.moveTo(0, h); x.lineTo(0, h * 0.72); x.lineTo(w * 0.25, h * 0.6); x.lineTo(w * 0.45, h * 0.75); x.lineTo(w * 0.7, h * 0.58); x.lineTo(w, h * 0.7); x.lineTo(w, h); x.fill(); }
    if (kind === 'champ') { x.fillStyle = '#a8d8ee'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(50, 35, 14, 0, 7); x.arc(68, 32, 18, 0, 7); x.arc(86, 37, 12, 0, 7); x.fill();
      x.fillStyle = '#8fbf6a'; x.fillRect(0, h * 0.5, w, h * 0.5); for (let r = 0; r < 7; r++) for (let k = 0; k < 18; k++) { x.fillStyle = ['#f07f72', '#ffd77a', '#fff6dc', '#c89ad8'][(r + k) % 4]; x.beginPath(); x.arc(k * w / 17 + (r % 2) * 5, h * 0.55 + r * r * 2.2, 2 + r * 0.6, 0, 7); x.fill(); } }
    if (kind === 'vague') { x.fillStyle = '#f6efe0'; x.fillRect(0, 0, w, h); x.fillStyle = '#f07f72'; x.beginPath(); x.arc(w * 0.75, h * 0.3, 16, 0, 7); x.fill();
      for (let k = 0; k < 5; k++) { x.fillStyle = ['#2c4f86', '#3c6fa6', '#6aa3d2', '#9fd3ea', '#2c4f86'][k]; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 20; i++) x.lineTo(i * w / 20, h * (0.45 + k * 0.1) + Math.sin(i * 0.9 + k) * 10 - (k === 0 ? Math.max(0, 30 - Math.abs(i - 7) * 8) : 0)); x.lineTo(w, h); x.fill(); }
      x.fillStyle = '#ffffff'; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(40 + i * 6, h * 0.3 + Math.abs(i - 4) * 3, 4, 0, 7); x.fill(); } }
    if (kind === 'bouquet') { x.fillStyle = '#3a4a3a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8d0a0'; x.beginPath(); x.moveTo(w * 0.4, h); x.lineTo(w * 0.36, h * 0.7); x.lineTo(w * 0.64, h * 0.7); x.lineTo(w * 0.6, h); x.fill();
      for (let k = 0; k < 14; k++) { const a = -Math.PI / 2 + (k - 6.5) * 0.18, r = 40 + (k % 3) * 12; const cx = w / 2 + Math.cos(a) * r, cy = h * 0.68 + Math.sin(a) * r; x.strokeStyle = '#5e8a40'; x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2, h * 0.7); x.lineTo(cx, cy); x.stroke();
        x.fillStyle = ['#f07f72', '#ffd77a', '#f6efe0', '#f4b6c8', '#c89ad8'][k % 5]; for (let j = 0; j < 5; j++) { x.beginPath(); x.arc(cx + Math.cos(j * 1.26) * 5, cy + Math.sin(j * 1.26) * 5, 4.5, 0, 7); x.fill(); } x.fillStyle = '#d4a636'; x.beginPath(); x.arc(cx, cy, 3, 0, 7); x.fill(); } }
    x.strokeStyle = 'rgba(0,0,0,0.08)'; for (let k = 0; k < 300; k++) { x.beginPath(); const a = Math.random() * w, b = Math.random() * h; x.moveTo(a, b); x.lineTo(a + 3, b + 1); x.stroke(); }   // coups de pinceau
  }, 0.85);
  for (const sx of [-1, 1]) K.add(new THREE.CylinderGeometry(0.014, 0.018, 0.9, 10), W1, sx * 0.16, 0.43, 0.04, -0.12, 0, sx * 0.17);
  K.add(new THREE.CylinderGeometry(0.012, 0.016, 0.85, 10), W1, 0, 0.4, -0.13, 0.32, 0, 0);
  K.box(W1, 0.46, 0.03, 0.06, 0, 0.27, 0.07, 0.01);
  K.box(Au, 0.54, 0.44, 0.045, 0, 0.52, 0.09, 0.015, -0.12); K.box(wood(0xb8862f, 0.3), 0.48, 0.38, 0.047, 0, 0.52, 0.09, 0.008, -0.12);
  K.add(new THREE.PlaneGeometry(0.44, 0.34), P, 0, 0.52, 0.117, -0.12);
  return K.build();
}
function coffeeSet() {
  const K = new Kit(), Wd = wood(0xa8703e), Au = gold(), Cr = enamel(0xf6efe0), Fe = ironM();
  K.box(Wd, 0.5, 0.025, 0.34, 0, 0.0125, 0, 0.01); for (const sx of [-1, 1]) K.box(Wd, 0.02, 0.04, 0.34, sx * 0.25, 0.03, 0, 0.006);                  // plateau
  // moulin à café : boîte bois, tiroir, manivelle dorée
  K.box(wood(0x8a5a36), 0.12, 0.12, 0.12, -0.15, 0.085, -0.05, 0.01); K.box(Wd, 0.08, 0.035, 0.01, -0.15, 0.06, 0.012, 0.004); K.ball(Au, 0.008, -0.15, 0.06, 0.02);
  K.turned(Au, [[0, 0], [0.05, 0], [0.04, 0.03], [0.015, 0.04], [0, 0.04]], -0.15, 0.145, -0.05); K.tube(Au, [[-0.15, 0.19, -0.05], [-0.1, 0.2, -0.05], [-0.08, 0.2, -0.02]], 0.005, 0, 0, 0, 6); K.ball(Wd, 0.015, -0.08, 0.22, -0.02, 1, 1.4, 1);
  // cafetière italienne
  K.turned(enamel(0x8a8a84), [[0, 0], [0.05, 0], [0.045, 0.08], [0.035, 0.09], [0.045, 0.1], [0.05, 0.18], [0.03, 0.2], [0, 0.2]], 0.05, 0.025, -0.06);
  K.tube(enamel(0x2a2220), [[0.1, 0.06, -0.06], [0.13, 0.12, -0.06], [0.1, 0.18, -0.06]], 0.01, 0, 0.025, 0, 8);
  // 2 tasses et soucoupes
  for (const [x, z, c] of [[0.0, 0.1, 0x6aa3d2], [0.17, 0.08, 0xf07f72]]) { K.cyl(Cr, 0.055, 0.008, x, 0.03, z, 0.045); K.turned(enamel(c), [[0, 0], [0.025, 0], [0.04, 0.05], [0, 0.05]], x, 0.034, z); K.ring(enamel(c), 0.015, 0.005, x + 0.045, 0.06, z, 0, Math.PI * 2, 0); K.cyl(wood(0x4a2a1a, 0.2), 0.036, 0.002, x, 0.079, z, 0.036); }
  K.ball(enamel(0xf2e4c8), 0.02, 0.18, 0.04, -0.08, 1.6, 0.6, 1); for (let k = 0; k < 3; k++) K.ball(wood(0x9a6436), 0.012, 0.15 + k * 0.025, 0.06, -0.08, 1.2, 0.5, 1);   // biscuits
  return K.build();
}
function weddingCake() {
  const K = new Kit(), Cr = enamel(0xfbf4e2), Pk = enamel(0xf4c6d6), Au = gold(), Lf = fabric(0x7fa856);
  K.turned(Au, [[0, 0], [0.22, 0], [0.2, 0.02], [0.05, 0.05], [0.04, 0.12], [0.24, 0.14], [0, 0.14]], 0, 0, 0);                                              // présentoir doré
  let y = 0.14; for (const [r, h] of [[0.22, 0.16], [0.16, 0.14], [0.1, 0.12]]) { K.cyl(Cr, r, h, 0, y + h / 2, 0, r, 0, 0, 0, 32); K.ring(Pk, r, 0.012, 0, y + 0.012, 0, Math.PI / 2);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; K.ball(Cr, 0.012, Math.sin(a) * r, y + h - 0.004, Math.cos(a) * r); }
    for (let k = 0; k < 5; k++) { const a = k * 1.25 + y * 10; K.ball(Pk, 0.022, Math.sin(a) * r * 1.01, y + h * 0.5, Math.cos(a) * r * 1.01, 1, 1, 0.6); K.ball(Lf, 0.012, Math.sin(a + 0.2) * r * 1.01, y + h * 0.4, Math.cos(a + 0.2) * r * 1.01, 1.4, 0.6, 0.5); } y += h; }
  for (const sx of [-1, 1]) { K.ball(Cr, 0.025, sx * 0.03, y + 0.06, 0, 1, 1.2, 1); K.ball(sx < 0 ? Cr : enamel(0x2a2220), 0.03, sx * 0.03, y + 0.02, 0, 1, 1.1, 1); }       // 2 petits mariés stylisés
  K.add(new THREE.TorusGeometry(0.05, 0.004, 6, 20, Math.PI), Au, 0, y + 0.03, -0.02, 0, 0, 0);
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
  // déco (lot 4)
  f_lamp_standing: () => floorLamp(),
  f_pictureframe_large_A: () => easelPainting(),
  f_pictureframe_standing_A: () => photoFrame(),
  f_book_set: () => bookStack(),
  f_shelf_B_large_decorated: () => bookshelf(1.2),
  f_shelf_B_small_decorated: () => bookshelf(0.62),
  f_rug_oval_A: () => braidedRug(),
  f_rug_rectangle_stripes_A: () => stripedRug(),
  f_cactus_medium_A: () => cactus(true),
  f_cactus_small_A: () => cactus(false),
  // 8.6 — styles (objets existants refaits)
  f_ile_banc_rondins: () => logBench(),
  f_ile_canape_diner: () => dinerBooth(),
  f_ile_retro: () => dinerTable(),
  f_ile_commode: () => oakIronDresser(),
  f_ile_armoire: () => oakIronWardrobe(),
  f_ile_table: () => oakIronTable(),
  f_ile_lanterne: () => paperLantern(),
  f_ile_bambou: () => bambooScreen(),
  f_ile_horloge: () => shipClock(),
  f_ile_tonneau: () => portBarrel(),
  // 8.7 — refaits
  f_ile_cadeaux: () => gifts(),
  f_ile_ours: () => plush('ours', 0xc08050, 0xf2d6b0, 0xd83a3a),
  f_ile_livres: () => bookPile(),
  f_ile_champignon: () => mushroomLamp(),
};

/** nouveaux objets du catalogue (8.4) : [id, nom, prix, fabrication] — ajoutés par deco.ts */
export const MEUBLES_NOUVEAUX: [string, string, number, () => THREE.Object3D, string?, number?, number?, ('in' | 'out' | 'both')?][] = [
  ['f_plante_monstera', 'Monstera en pot', 1600, monstera],
  ['f_plante_caoutchouc', 'Caoutchouc en pot', 1400, rubberTree],
  ['f_plante_palmier', "Palmier d'appartement", 1500, parlorPalm],
  ['f_radio', 'Radio en bois', 2400, radio],
  ['f_phono', 'Tourne-disque', 3600, phono],
  ['f_boisfer_etagere', 'Étagère bois et fer', 3600, oakIronShelf, '📚'],
  ['f_boisfer_tabouret', 'Tabouret bois et fer', 1400, oakIronStool, '🪑'],
  // 8.6 — un ou deux objets par style qui en manquaient (les sièges ont chaise/fauteuil/tabouret dans l'id : useSeat les reconnaît)
  ['f_zen_coussin', 'Coussin zen et bol de thé', 900, zenCushion, '🍵'],
  ['f_zen_bonsai', 'Bonsaï cerisier', 3200, bonsai, '🌸'],
  ['f_zen_table', 'Table basse zen', 3400, zenTable, '🍵'],
  ['f_zen_lanterne_pierre', 'Lanterne de pierre', 2800, stoneLantern, '🏮', 1, 1, 'both'],
  ['f_zen_jardin_sable', 'Jardin de sable', 2600, sandGarden, '🪨'],
  ['f_feerie_chaise_lune', 'Chaise croissant de lune', 3600, moonChair, '🌙'],
  ['f_feerie_etoile', 'Lampe étoile', 1800, starLamp, '⭐'],
  ['f_feerie_fauteuil_peche', 'Fauteuil pêche', 2800, peachChair, '🍑'],
  ['f_feerie_table_champignon', 'Table champignon', 3000, mushroomTable, '🍄'],
  ['f_feerie_miroir', 'Miroir de fée', 3800, fairyMirror, '🪞'],
  ['f_retro_tabouret', 'Tabouret de comptoir rétro', 1300, counterStool, '🪑'],
  ['f_retro_jukebox', 'Juke-box', 6800, jukebox, '🎵'],
  ['f_retro_lampadaire', 'Lampadaire atomique', 2600, atomicLamp, '💡'],
  ['f_retro_telephone', 'Téléphone rétro sur guéridon', 2200, retroPhone, '📞'],
  ['f_nautique_barre', 'Barre de navire', 2600, shipWheel, '⚓', 1, 1, 'both'],
  ['f_nautique_ancre', 'Ancre sur socle', 2400, anchorStatue, '⚓', 1, 1, 'both'],
  ['f_nautique_coffre', 'Coffre de marin', 3200, seaChest, '🧰'],
  ['f_nautique_maquette', 'Maquette de voilier', 4200, shipModel, '⛵'],
  ['f_espace_soucoupe', 'Lampe soucoupe', 2200, ufoLamp, '🛸'],
  ['f_espace_fusee', 'Fusée jouet', 1900, toyRocket, '🚀'],
  ['f_espace_lampe_planete', 'Lampe planète', 2600, planetLamp, '🪐'],
  ['f_espace_telescope', 'Lunette astronomique', 4800, telescope, '🔭'],
  ['f_chateau_fauteuil_trone', 'Trône du château', 7200, throne, '👑'],
  ['f_chateau_chandelier', 'Chandelier en fer', 2600, candelabra, '🕯️'],
  ['f_chateau_banniere', 'Bannière du château', 1700, banner, '🚩', 1, 1, 'both'],
  ['f_chateau_table_banquet', 'Table de banquet', 6400, banquetTable, '🍷', 2, 1],
  ['f_chateau_panoplie', 'Panoplie bouclier et épées', 3600, shieldStand, '🛡'],
  // 8.7 — saisons et fêtes
  ['f_printemps_branche', 'Branche de cerisier en vase', 1600, springBranch, '🌸'],
  ['f_automne_couronne', "Couronne d'automne", 1400, autumnWreath, '🍁'],
  ['f_noel_sapin', 'Sapin de Noël décoré', 5800, xmasTree, '🎄'],
  ['f_noel_couronne', 'Couronne de Noël', 1500, xmasWreath, '🎄'],
  ['f_noel_boule', 'Boule à neige', 1800, snowGlobe, '❄'],
  ['f_noel_avent', "Couronne de l'Avent", 1700, advent, '🕯'],
  ['f_halloween_citrouille', 'Citrouille souriante', 1500, jackLantern, '🎃', 1, 1, 'both'],
  ['f_halloween_epouvantail', 'Épouvantail rigolo', 2400, scarecrow, '🌾', 1, 1, 'both'],
  // 8.7 — peluches
  ['f_peluche_lapin', 'Lapin en peluche', 1800, () => plush('lapin', 0xf7c6d0, 0xfbeef0, 0x6aa3d2), '🐰'],
  ['f_peluche_chat', 'Chat en peluche', 1800, () => plush('chat', 0xb8b4b0, 0xf2ece6, 0xf07f72), '🐱'],
  ['f_peluche_chien', 'Chien en peluche', 1800, () => plush('chien', 0xe8c690, 0xfbf0dc, 0x4f8a5a), '🐶'],
  // 8.7 — instruments, tableaux, café, mariage
  ['f_instru_guitare', 'Guitare sur pied', 4200, guitar, '🎸'],
  ['f_instru_violon', 'Violon sur pied', 4600, violin, '🎻'],
  ['f_instru_piano', 'Piano droit', 12000, piano, '🎹'],
  ['f_instru_accordeon', 'Accordéon', 3800, accordion, '🪗'],
  ['f_tableau_aube', 'Tableau : Aube sur la baie', 5200, () => artwork('aube'), '🖼'],
  ['f_tableau_champ', 'Tableau : Champ fleuri', 5200, () => artwork('champ'), '🖼'],
  ['f_tableau_vague', 'Tableau : La Vague bleue', 5200, () => artwork('vague'), '🖼'],
  ['f_tableau_bouquet', 'Tableau : Bouquet du soir', 5200, () => artwork('bouquet'), '🖼'],
  ['f_cafe_plateau', 'Plateau à café', 1600, coffeeSet, '☕'],
  ['f_mariage_gateau', 'Gâteau de mariage', 3400, weddingCake, '🎂'],
  ['f_peluche_elephant', 'Éléphant en peluche', 2000, () => plush('elephant', 0x9cb8d8, 0xdce8f4, 0xeab345), '🐘'],
];
