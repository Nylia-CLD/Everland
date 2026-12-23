import { lucarne, type LookMaison } from './maisonsHab';
import * as THREE from 'three';
import { workbenchModel, chestModel } from './craft';
import { decoMesh } from './objets3d';
/** haie d'angle : deux demi-haies G_haie en L */
function haieCoin() { const g = new THREE.Group(); const a = fitCells(rawModel('G_haie'), 1, 1); a.scale.x *= 0.56; a.position.x = 0.22; g.add(a); const b = fitCells(rawModel('G_haie'), 1, 1); b.scale.x *= 0.56; b.rotation.y = Math.PI / 2; b.position.z = 0.22; g.add(b); return g; }
import { M, sph, box, rbox, cyl, roof, roofMat, seaplane } from './props';
import { model, rawModel, hasModel } from './models';
import { deerStatue } from './skeleton';
import { house2, FACADES, wallMat } from './house2';
import { hingeDoor } from './portes';
import { bakeStatic } from './props';
import { natureTree, natureRock, weedTuft, natureBush, flowerClump, digSpot, atelierIle } from './nature';
import type { Season } from '../core/data';

// Décors v0.3 : modèles libres (Tiny Treats, KayKit, Quaternius) + bâtiments refaits.

// ---------- nature ----------
const FRUIT_COL: Record<string, number> = { peche: 0xff9a7a, pomme: 0xe84a4a, orange: 0xffa040, cerise: 0xd8203a, poire: 0xd8e060 };
export function tree(kind: string, season: Season, seed: number, fruit?: string): THREE.Object3D {
  if (['round', 'fruit', 'cherry', 'birch', 'pine', 'palm'].includes(kind)) return natureTree(kind, season, seed, fruit);
  const g = new THREE.Group(); const r = (seed * 9301 + 49297) % 233280 / 233280;
  let t: THREE.Object3D;
  if (kind === 'pine') { t = model('SPine_' + (seed % 4), { height: 3.3 + r * 0.9, ...(season === 'hiver' ? { tint: 0xeaf2f4, tintAmt: 0.28 } : {}) }); t.rotation.y = r * 6; }
  else if (kind === 'palm') t = palm(fruit === 'coco');
  else if (kind === 'cherry') t = model('tree', { height: 2.9 + r * 0.4, tint: season === 'hiver' ? 0xdfe6ea : 0xffb4c8, tintAmt: season === 'hiver' ? 0.7 : 0.75 });
  else { const big = r > 0.55; t = model(big ? 'tree_large' : 'tree', { height: (big ? 3.4 : 2.8) + r * 0.4, tint: season === 'automne' ? (r > 0.5 ? 0xf0a040 : 0xe0702a) : season === 'hiver' ? 0xe2e8ec : season === 'printemps' ? 0x9ae070 : undefined, tintAmt: season === 'hiver' ? 0.75 : 0.55 }); }
  g.add(t);
  if (season === 'hiver' && kind !== 'palm') {   // petits chapeaux de neige sur les feuillages
    const bb = new THREE.Box3().setFromObject(t); const top = bb.max.y, rx = (bb.max.x - bb.min.x) / 2, cx = (bb.max.x + bb.min.x) / 2, cz = (bb.max.z + bb.min.z) / 2;
    const snow = new THREE.MeshStandardMaterial({ color: 0xfbfdff, roughness: 0.9 });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), snow); cap.scale.set(rx * 0.36, 0.09, rx * 0.36); cap.position.set(cx, top - 0.1, cz); if (kind !== 'pine') g.add(cap);
    if (kind !== 'pine') for (let k = 0; k < 3; k++) { const a = k * 2.1 + r * 3; const c2 = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), snow); c2.scale.set(rx * 0.3, 0.12, rx * 0.3); c2.position.set(cx + Math.cos(a) * rx * 0.55, top * 0.72, cz + Math.sin(a) * rx * 0.55); g.add(c2); }
  }
  if (fruit && kind !== 'palm' && season !== 'hiver') { const fg = new THREE.Group(); fg.name = 'fruits'; const fm = M(FRUIT_COL[fruit] ?? 0xff9a7a, 0.35); const h = kind === 'cherry' ? 2.0 : 2.0; for (let k = 0; k < 3; k++) { const a = k * 2.1 + r * 3; fg.add(sph(fm, Math.cos(a) * 0.75, h + (k % 2) * 0.25, Math.sin(a) * 0.75 + 0.25, 0.14)); } g.add(fg); }
  if (kind === 'pine' && season !== 'ete') { const fg = new THREE.Group(); fg.name = 'fruits'; for (let k = 0; k < 2; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 7), M(0x8a5a36, 0.9)); c.rotation.x = Math.PI; c.position.set(Math.cos(k * 3) * 0.6, 1.5 + k * 0.3, Math.sin(k * 3) * 0.6 + 0.2); fg.add(c); } g.add(fg); }
  return g;
}
export function palm(coco: boolean) {
  const g = new THREE.Group(); const bark = M(0xb08a5a, 0.9), leaf = M(0x5cc060, 0.6, { side: THREE.DoubleSide });
  let x = 0; for (let k = 0; k < 8; k++) { const s = cyl(bark, x, k * 0.32, 0, 0.13 - k * 0.006, 0.32, 0.15 - k * 0.006, 8); g.add(s); x += 0.045; }
  const top = new THREE.Vector3(x, 2.6, 0);
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; const f = new THREE.Group(); const blade = sph(leaf, 0.75, 0, 0, 0.8, 0.04, 0.2); blade.rotation.z = -0.35; f.add(blade); for (let s = 0; s < 5; s++) f.add(sph(leaf, 0.25 + s * 0.28, -0.08 - s * 0.03, (s % 2 ? 1 : -1) * 0.16, 0.18, 0.02, 0.1)); f.position.copy(top); f.rotation.y = a; f.rotation.z = -0.25; g.add(f); }
  if (coco) { const fg = new THREE.Group(); fg.name = 'fruits'; for (let k = 0; k < 3; k++) fg.add(sph(M(0x7a4a2a, 0.6), top.x + Math.cos(k * 2.1) * 0.18, top.y - 0.15, Math.sin(k * 2.1) * 0.18, 0.13)); g.add(fg); }
  g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const ROCK_MAT = new THREE.MeshStandardMaterial({ color: 0xbab4aa, roughness: 0.92, flatShading: true });
export function rock(seed: number, money = false) {
  const g = (natureRock as any)(seed);
  if (money) g.userData.money = true;
  return g;
}
export function flowerModel(color: number, seed: number, species?: string) { return flowerClump(color, seed, species); }
export function weed(seed: number) { return weedTuft(seed); }
export function bush(color?: number) { return natureBush(Math.floor(Math.random() * 999), undefined, true, color ?? 0x4f9e3a); }
/** fissure en étoile (4 petits traits) : un fossile ou un objet enterré */
export function digStar() { const g = digStar0(); const sp = digSpot(); for (const c of [...sp.children]) if (c.name === 'spark') g.add(c); return g; }
function digStar0() {
  // 21/12 : avant, étoile plate à 4 branches (vue comme une « croix marron »). Maintenant : petit tas de terre retournée,
  // fissure irrégulière à 6 branches de longueurs différentes, mottes et caillou. Même taille au sol (~0,8 m).
  const g = new THREE.Group(); let sd = 11; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const soil = new THREE.MeshStandardMaterial({ color: 0x8c6440, roughness: 1 }), dark = new THREE.MeshStandardMaterial({ color: 0x4a2e1a, roughness: 1 });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), soil);
  { const p = mound.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x); const k = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7); p.setXYZ(i, x * k, p.getY(i) * 0.16, z * k); } mound.geometry.computeVertexNormals(); }
  mound.receiveShadow = true; g.add(mound);
  const sh = new THREE.Shape(), n = 6;
  for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * Math.PI * 2 + (R() - 0.5) * 0.25, r = k % 2 ? 0.035 + R() * 0.03 : 0.17 + R() * 0.15; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (!k) sh.moveTo(x, y); else sh.lineTo(x, y); }
  sh.closePath(); const cg = new THREE.ShapeGeometry(sh); cg.rotateX(-Math.PI / 2);
  const crack = new THREE.Mesh(cg, dark); crack.position.y = 0.05; g.add(crack);
  const clodG = new THREE.DodecahedronGeometry(0.035, 0);
  for (let k = 0; k < 7; k++) { const a = R() * Math.PI * 2, r = 0.22 + R() * 0.14, c = new THREE.Mesh(clodG, soil); c.position.set(Math.cos(a) * r, 0.012, Math.sin(a) * r); c.scale.set(0.7 + R() * 0.7, 0.45 + R() * 0.3, 0.7 + R() * 0.6); c.rotation.set(R() * 3, R() * 3, R() * 3); c.castShadow = true; g.add(c); }
  const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.03, 1), new THREE.MeshStandardMaterial({ color: 0x9a968e, roughness: 0.8 })); peb.position.set(0.16, 0.035, 0.12); peb.scale.set(1, 0.6, 0.8); g.add(peb);
  return g;
}
/** le trou qui brille (argent caché) : étoile dorée, pièces qui dépassent, halo, rayon et étincelles */
let sparkTex: THREE.Texture | null = null, glowTex: THREE.Texture | null = null, beamTex: THREE.Texture | null = null;
function fxTex() {
  if (sparkTex) return;
  const mk = (f: (x: CanvasRenderingContext2D) => void, w = 64, h = 64) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  sparkTex = mk((x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.25, 'rgba(255,230,120,.8)'); g.addColorStop(1, 'rgba(255,200,60,0)'); x.fillStyle = g; x.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, r = k % 2 ? 6 : 31; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(32, 32, 4, 0, 7); x.fill(); });
  glowTex = mk((x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,160,1)'); g.addColorStop(0.4, 'rgba(255,210,80,.5)'); g.addColorStop(1, 'rgba(255,190,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  beamTex = mk((x) => { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,230,140,0)'); g.addColorStop(1, 'rgba(255,230,140,.9)'); x.fillStyle = g; x.fillRect(0, 0, 16, 64); }, 16, 64);
}
export function moneyStar() {
  fxTex(); const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc83a, emissive: 0xffa800, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.25 });
  const shape = new THREE.Shape(); for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + Math.PI / 2, r = k % 4 === 0 ? 0.32 : k % 4 === 2 ? 0.11 : 0.14; if (k === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); } shape.closePath();   /* symbole officiel des Poufs */
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.01, bevelSegments: 2 }), gold); star.rotation.x = -Math.PI / 2; star.position.y = 0.012; g.add(star);
  const coinM = new THREE.MeshStandardMaterial({ color: 0xffd34a, emissive: 0xffb000, emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.2 });
  for (const [x, z, rx, rz] of [[0.12, 0.05, 1.1, 0.3], [-0.08, -0.1, 0.9, -0.5], [-0.05, 0.13, 1.3, 0.1]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.018, 18), coinM); c.position.set(x, 0.04, z); c.rotation.set(rx, 0, rz); g.add(c); }
  const add = (map: THREE.Texture, o = 1) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), add(glowTex!, 0.7)); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.03; glow.name = 'glow'; g.add(glow);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.28, 1.6, 16, 1, true), add(beamTex!, 0.45)); beam.position.y = 0.8; beam.name = 'beam'; g.add(beam);
  for (let k = 0; k < 4; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex!, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(0.3); sp.userData = { a: (k / 4) * Math.PI * 2, ph: k * 0.25 }; sp.name = 'spark'; g.add(sp); }
  return g;
}
export function animateMoney(g: THREE.Object3D, t: number) {
  const gl = g.getObjectByName('glow') as any; if (gl) { gl.material.opacity = 0.5 + Math.sin(t * 3) * 0.2; gl.scale.setScalar(1 + Math.sin(t * 3) * 0.08); }
  const bm = g.getObjectByName('beam') as any; if (bm) { bm.material.opacity = 0.3 + Math.sin(t * 2.2) * 0.12; bm.rotation.y = t; }
  for (const c of g.children) if (c.name === 'spark') { const u = c.userData; const f = (t * 0.6 + u.ph) % 1; c.position.set(Math.cos(u.a + t * 0.8) * 0.25 * (1 - f * 0.4), 0.1 + f * 1.2, Math.sin(u.a + t * 0.8) * 0.25 * (1 - f * 0.4)); (c as THREE.Sprite).material.opacity = Math.sin(f * Math.PI); c.scale.setScalar(0.12 + Math.sin(f * Math.PI) * 0.22 * (0.8 + Math.sin(t * 9 + u.a * 3) * 0.2)); }
}
export function bottle() { const g = new THREE.Group(); const b = cyl(M(0x8ad8b0, 0.1, { transparent: true, opacity: 0.8 }), 0, 0, 0, 0.07, 0.26, 0.07, 10); b.rotation.z = Math.PI / 2; b.position.y = 0.07; g.add(b); const n = cyl(M(0xc8925a), 0.17, 0.07, 0, 0.03, 0.07, 0.03, 6); n.rotation.z = Math.PI / 2; g.add(n); g.add(box(M(0xfff6dc), 0, 0.07, 0, 0.12, 0.05, 0.04)); return g; }

// ---------- objets placés (déplaçables) ----------
export interface ObjDef { id: string; name: string; icon: string; price: number; w: number; h: number; make: () => THREE.Object3D; outdoor?: boolean; indoor?: boolean }
const D = (id: string, name: string, icon: string, price: number, w: number, h: number, make: () => THREE.Object3D, where: 'out' | 'in' | 'both' = 'both'): ObjDef => ({ id, name, icon, price, w, h, make, outdoor: where !== 'in', indoor: where !== 'out' });
/** étal de miel : les poteaux montent jusqu'à la bâche (elle flottait 25 à 35 cm au-dessus) */
function honeyStall() {
  const g = model('ST_miel', { height: 2.93 }); g.updateMatrixWorld(true); const v = new THREE.Vector3();
  g.traverse((o: any) => {
    if (!o.isMesh) return; const P = o.geometry.attributes.position; let geo: THREE.BufferGeometry | null = null; const back = o.matrixWorld.clone().invert();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (v.y < 2.45 || v.y > 2.6 || Math.abs(v.x) < 0.85 || Math.abs(v.z) > 0.5) continue;
      geo ??= o.geometry.clone() as THREE.BufferGeometry; v.y = v.z < 0 ? 2.89 : 2.78; v.applyMatrix4(back); (geo.attributes.position as any).setXYZ(i, v.x, v.y, v.z);
    }
    if (geo) o.geometry = geo;
  });
  return g;
}
const K = (n: string, s = 0.6) => () => model(n, { scale: s });
export const OBJECTS = [
  D('o_banc', 'Banc du parc', '🪑', 1800, 2, 1, () => (hasModel('G_banc_fer_noir') ? fitCells(rawModel('G_banc_fer_noir'), 2, 1) : parkBench()), 'out'),
  D('o_banc_bois', 'Banc en bois', '🪑', 1400, 2, 1, () => atelierIle('rondins'), 'out'),
  D('o_fontaine', 'Fontaine', '⛲', 9e3, 3, 3, fountain, 'out'),
  D('o_lampadaire', 'Lampadaire', '💡', 1500, 1, 1, () => model('street_lantern', { height: 2.3 }), 'out'),
  D('o_haie', 'Haie', '🌳', 400, 1, 1, () => (hasModel('G_haie') ? fitCells(rawModel('G_haie'), 1, 1) : model('hedge_straight', { width: 1 })), 'out'),
  D('o_haie_coin', 'Haie (coin)', '🌳', 400, 1, 1, () => (hasModel('G_haie') ? haieCoin() : model('hedge_corner', { width: 1 })), 'out'),
  D('o_cloture', 'Clôture en bois', '🪵', 300, 1, 1, () => (hasModel('G_cloture_campagne') ? fitCells(rawModel('G_cloture_campagne'), 1, 1) : model('fence_straight', { width: 1 })), 'out'),
  D('o_portillon', 'Portillon', '🚪', 600, 1, 1, () => decoMesh('portillon') ?? model('gate_single', { width: 1 }), 'out'),
  D('o_boite', 'Boîte aux lettres', '📮', 900, 1, 1, () => model('mailbox', { height: 1.1 }), 'out'),
  D('o_poubelle', 'Poubelle du parc', '🗑️', 500, 1, 1, () => decoMesh('poubelle') ?? model('trashcan', { height: 0.8 }), 'out'),
  D('o_buisson', 'Buisson', '🌿', 300, 1, 1, () => bush(), 'out'),
  D('o_buisson_fleuri', 'Buisson fleuri', '🌺', 500, 1, 1, () => model('Bush_Common_Flowers', { width: 1, lighten: 1.4 }), 'out'),
  D('o_etabli', 'Établi', '🛠️', 2e3, 2, 1, () => workbenchModel()),
  D('o_coffre', 'Coffre', '🧰', 1500, 1, 1, () => decoMesh('coffre') ?? chestModel()),
  D('o_banc_parc', 'Banc de parc en bois', '🪑', 1600, 2, 1, () => parkBench(), 'out'),
  D('o_statue_cerf', 'Statue : squelette de mégacéros', '🦌', 28e3, 3, 3, () => deerStatue(), 'out'),
  D('o_ruche_bois', 'Ruche ouvragée (bois)', '🐝', 4800, 1, 1, () => model('HV_bois', { height: 0.95 }), 'out'),
  D('o_ruche_bleue', 'Ruche ouvragée (bleue)', '🐝', 4800, 1, 1, () => model('HV_bleu', { height: 0.95 }), 'out'),
  D('o_ruche_noyer', 'Ruche ouvragée (noyer)', '🐝', 4800, 1, 1, () => model('HV_noyer', { height: 0.95 }), 'out'),
  D('o_ruche_verte', 'Ruche ouvragée (menthe)', '🐝', 4800, 1, 1, () => model('HV_vert', { height: 0.95 }), 'out'),
  D('o_ruche_rose', 'Ruche ouvragée (rose)', '🐝', 4800, 1, 1, () => model('HV_rose', { height: 0.95 }), 'out'),
  D('o_ruche_jaune', 'Ruche ouvragée (miel)', '🐝', 4800, 1, 1, () => model('HV_jaune', { height: 0.95 }), 'out'),
  D('o_etal_miel', 'Étal de miel', '🍯', 6500, 2, 1, () => honeyStall(), 'out'),
  D('o_tonneau', 'Tonneau', '🛢️', 1600, 1, 1, () => model('BR_tonneau', { height: 0.85 })),
  D('o_pots_miel', 'Pot de miel en grès', '🏺', 1200, 1, 1, () => model('PT_miel', { height: 0.45 })),
  D('o_paves', 'Pas japonais', '🪨', 200, 1, 1, () => decoMesh('paves') ?? model('cobble_stones', { width: 0.95 }), 'out'),
  D('f_armchair', 'Fauteuil', '🛋️', 2200, 1, 1, K('armchair')),
  D('f_armchair_pillows', 'Fauteuil à coussins', '🛋️', 2600, 1, 1, K('armchair_pillows')),
  D('f_bed_double_A', 'Grand lit bleu', '🛏️', 4200, 2, 2, K('bed_double_A'), 'in'),
  D('f_bed_double_B', 'Grand lit jaune', '🛏️', 4200, 2, 2, K('bed_double_B'), 'in'),
  D('f_bed_single_A', 'Lit simple bleu', '🛏️', 2400, 1, 2, K('bed_single_A'), 'in'),
  D('f_bed_single_B', 'Lit simple jaune', '🛏️', 2400, 1, 2, K('bed_single_B'), 'in'),
  D('f_book_set', 'Pile de livres', '📚', 400, 1, 1, K('book_set')),
  D('f_cabinet_medium', 'Commode', '🗄️', 2e3, 2, 1, K('cabinet_medium')),
  D('f_cabinet_medium_decorated', 'Commode décorée', '🗄️', 2800, 2, 1, K('cabinet_medium_decorated')),
  D('f_cabinet_small', 'Petit meuble', '🗄️', 1200, 1, 1, K('cabinet_small')),
  D('f_cabinet_small_decorated', 'Petit meuble décoré', '🗄️', 1600, 1, 1, K('cabinet_small_decorated')),
  D('f_cactus_medium_A', 'Cactus en pot', '🌵', 700, 1, 1, K('cactus_medium_A')),
  D('f_cactus_small_A', 'Petit cactus', '🌵', 400, 1, 1, K('cactus_small_A')),
  D('f_chair_A', 'Chaise bleue', '🪑', 800, 1, 1, K('chair_A')),
  D('f_chair_A_wood', 'Chaise en bois', '🪑', 700, 1, 1, K('chair_A_wood')),
  D('f_chair_C', 'Chaise moderne', '🪑', 900, 1, 1, K('chair_C')),
  D('f_chair_stool_wood', 'Tabouret', '🪑', 400, 1, 1, () => decoMesh('tabouret') ?? K('chair_stool_wood')()),
  D('f_couch', 'Canapé bleu', '🛋️', 3800, 2, 1, K('couch')),
  D('f_couch_pillows', 'Canapé jaune', '🛋️', 4200, 2, 1, K('couch_pillows')),
  D('f_lamp_standing', 'Lampadaire de salon', '💡', 1500, 1, 1, K('lamp_standing'), 'in'),
  D('f_lamp_table', 'Lampe de chevet', '💡', 900, 1, 1, () => decoMesh('lampe') ?? K('lamp_table')(), 'in'),
  D('f_pictureframe_large_A', 'Grand tableau', '🖼️', 1800, 1, 1, K('pictureframe_large_A'), 'in'),
  D('f_pictureframe_standing_A', 'Cadre photo', '🖼️', 500, 1, 1, K('pictureframe_standing_A'), 'in'),
  D('f_rug_oval_A', 'Tapis ovale', '🟠', 1500, 2, 2, K('rug_oval_A'), 'in'),
  D('f_rug_rectangle_stripes_A', 'Tapis rayé', '🟦', 1700, 2, 2, K('rug_rectangle_stripes_A'), 'in'),
  D('f_shelf_B_large_decorated', 'Étagère décorée', '📚', 2200, 2, 1, K('shelf_B_large_decorated'), 'in'),
  D('f_shelf_B_small_decorated', 'Petite étagère', '📚', 1200, 1, 1, K('shelf_B_small_decorated'), 'in'),
  D('f_table_medium', 'Table', '🪵', 1800, 2, 1, K('table_medium')),
  D('f_table_small', 'Petite table', '🪵', 900, 1, 1, K('table_small')),
  D('f_table_low', 'Table basse', '🪵', 1400, 2, 1, K('table_low')),
  D('f_fridge', 'Frigo', '🧊', 3200, 1, 1, K('fridge', 0.42), 'in'),
  D('f_stove', 'Cuisinière', '🍳', 3e3, 1, 1, K('stove', 0.42), 'in'),
  D('f_countertop_sink', 'Évier', '🚰', 2400, 1, 1, K('countertop_sink', 0.42), 'in'),
  D('f_countertop_straight_A', 'Plan de travail', '🍽️', 1600, 1, 1, K('countertop_straight_A', 0.42), 'in'),
  D('f_kettle', 'Bouilloire', '🫖', 600, 1, 1, K('kettle', 0.42), 'in'),
];
/** banc de parc : lattes de bois chaud, pieds et accoudoirs en fonte noire volutés */
export function parkBench() {
  const g = new THREE.Group(),
    wood = M(11036730, 0.7),
    iron = M(2763310, 0.45, { metalness: 0.5 });
  for (let k = 0; k < 3; k++) g.add(rbox(wood, 0, 0.42, -0.14 + k * 0.14, 1.7, 0.04, 0.11, 0.015));
  for (let k = 0; k < 3; k++) {
    const b = rbox(wood, 0, 0.62 + k * 0.13, 0.3, 1.7, 0.1, 0.035, 0.012);
    ((b.rotation.x = -0.18), g.add(b));
  }
  for (const sx of [-0.75, 0.75]) {
    (g.add(box(iron, sx, 0.21, -0.12, 0.05, 0.42, 0.05)), g.add(box(iron, sx, 0.21, 0.22, 0.05, 0.42, 0.05)), g.add(box(iron, sx, 0.4, 0.05, 0.05, 0.05, 0.5)));
    const bk = box(iron, sx, 0.72, 0.3, 0.05, 0.62, 0.05);
    ((bk.rotation.x = -0.18), g.add(bk));
    const arm = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 14, Math.PI), iron);
    ((arm.rotation.y = Math.PI / 2), arm.position.set(sx * 1.02, 0.55, 0.06), g.add(arm), g.add(box(iron, sx * 1.02, 0.62, 0.06, 0.06, 0.04, 0.4)));
  }
  let holder = new THREE.Group();
  g.rotation.y = Math.PI;
  holder.add(g);
  return holder;
}
// déco de jardin en vraie 3D (d'après sa planche « Décorations d'extérieur »)
const GARDEN: [string, string, string, number, number, number][] = [
  ['G_banc_fer_noir', 'Banc en fer forgé', '🪑', 2400, 2, 1], ['G_banc_fer_blanc', 'Banc en fer blanc', '🪑', 2400, 2, 1], ['G_banc_rondin', 'Banc rondin', '🪵', 1200, 2, 1], ['G_banc_pierre', 'Banc en pierre', '🪨', 1800, 2, 1],
  ['G_pique_nique_nature', 'Table de pique-nique', '🧺', 3200, 2, 2], ['G_pique_nique_clair', 'Table de pique-nique claire', '🧺', 3200, 2, 2], ['G_pique_nique_sombre', 'Table de pique-nique sombre', '🧺', 3200, 2, 2], ['G_table_bois_fer', 'Table en bois de fer', '🪵', 3600, 2, 2],
  ['G_lampadaire_noir', 'Lampadaire noir', '💡', 2200, 1, 1], ['G_lampadaire_blanc', 'Lampadaire blanc', '💡', 2200, 1, 1], ['G_lampadaire_vert', 'Lampadaire vert', '💡', 2200, 1, 1], ['G_lampadaire_brun', 'Lampadaire brun', '💡', 2200, 1, 1],
  ['G_lampadaire_triple', 'Lampadaire à trois lanternes', '💡', 4200, 1, 1], ['G_lampadaire_triple_vert', 'Lampadaire vert à trois lanternes', '💡', 4200, 1, 1], ['G_lanterne_crosse', 'Lanterne sur crosse', '🏮', 2400, 1, 1], ['G_guirlande', 'Guirlande lumineuse', '✨', 1800, 2, 1],
  ['G_lanterne_pierre', 'Lanterne de pierre', '🏮', 2600, 1, 1], ['G_lanterne_mousse', 'Lanterne de pierre moussue', '🏮', 2600, 1, 1],
  ['G_fontaine_grande', 'Grande fontaine', '⛲', 9000, 3, 3], ['G_fontaine_etages', 'Fontaine à étages', '⛲', 11000, 3, 3], ['G_fontaine_rocher', 'Fontaine rocheuse', '⛲', 8000, 3, 3],
  ['G_treillis', 'Clôture en treillis', '🪵', 400, 1, 1], ['G_cloture_campagne', 'Clôture campagne', '🪵', 300, 1, 1], ['G_grille_volutes', 'Grille à volutes', '⚙️', 500, 1, 1], ['G_grille_fer', 'Grille en fer', '⚙️', 450, 1, 1],
  ['G_muret_briques', 'Muret de briques', '🧱', 500, 1, 1], ['G_muret_pierre', 'Muret de pierre', '🪨', 500, 1, 1], ['G_haie', 'Haie taillée', '🌳', 400, 1, 1], ['G_arche_pierre', 'Arche en pierre', '🏛️', 4200, 2, 1], ['G_corde', 'Clôture de corde', '🪢', 300, 1, 1],
  ['G_parterre_rouge', 'Parterre de fleurs rouges', '🌺', 900, 1, 1], ['G_parterre_bleu', 'Parterre de fleurs bleues', '💠', 900, 1, 1], ['G_parterre_violet', 'Parterre de fleurs violettes', '🪻', 900, 1, 1], ['G_parterre_rose', 'Parterre de fleurs roses', '🌸', 900, 1, 1], ['G_parterre_tournesol', 'Parterre de tournesols', '🌻', 900, 1, 1],
  ['G_jardiniere_briques', 'Jardinière en briques', '🌼', 1100, 1, 1], ['G_brouette', 'Brouette fleurie', '🛒', 1800, 2, 1],
  ['G_nain_rouge', 'Nain de jardin rouge', '🧙', 1200, 1, 1], ['G_nain_vert', 'Nain de jardin vert', '🧙', 1200, 1, 1], ['G_nain_orange', 'Nain de jardin orange', '🧙', 1200, 1, 1], ['G_nain_bleu', 'Nain de jardin bleu', '🧙', 1200, 1, 1], ['G_nain_violet', 'Nain de jardin violet', '🧙', 1200, 1, 1], ['G_nain_brun', 'Nain de jardin brun', '🧙', 1200, 1, 1],
  ['G_flamant_rose', 'Flamant rose', '🦩', 900, 1, 1], ['G_flamant_clair', 'Flamant rose pâle', '🦩', 900, 1, 1], ['G_feu_de_camp', 'Feu de camp', '🔥', 1500, 1, 1],
  ['G_tente_jaune', 'Tente jaune', '⛺', 4000, 2, 2], ['G_tente_bleue', 'Tente bleue', '⛺', 4000, 2, 2], ['G_tente_verte', 'Tente verte', '⛺', 4000, 2, 2], ['G_barbecue_rouge', 'Barbecue rouge', '🍖', 2500, 1, 1], ['G_barbecue_vert', 'Barbecue vert', '🍖', 2500, 1, 1],
  ['G_tabouret_bois', 'Tabouret en bois', '🪑', 600, 1, 1], ['G_tabouret_clair', 'Tabouret clair', '🪑', 600, 1, 1], ['G_panneau_bienvenue', 'Panneau Bienvenue', '🪧', 800, 1, 1], ['G_panneau_message', 'Panneau à message', '🪧', 800, 1, 1], ['G_panneau_carte', "Panneau carte de l'île", '🪧', 800, 1, 1],
  ['G_pont_pierre', 'Pont décoratif en pierre', '🌉', 9000, 5, 2], ['G_pont_zen', 'Pont zen en bois', '🌉', 8000, 5, 2], ['G_pont_fer', 'Pont en fer', '🌉', 8500, 5, 2],
];
/** l'objet ne dépasse jamais de ses cases (rien qui déborde dans l'eau ou dans le vide) */
const fitCells = (o: THREE.Object3D, w: number, h: number) => { const sz = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); const k = Math.min(1, (w * 0.96) / Math.max(sz.x, 0.01), (h * 0.96) / Math.max(sz.z, 0.01)); o.scale.multiplyScalar(k); return o; };
/** parterres : bordure + feuillage (modèle 3D) et vraies fleurs du jeu (qui bougent au vent) */
const BEDS: Record<string, [string, [string, number][]]> = {
  G_parterre_rouge: ['G_parterre_bois', [['rose', 0xe0303a], ['tulipe', 0xe0303a], ['cosmos', 0xfbf8f0], ['rose', 0xff8ab4]]],
  G_parterre_bleu: ['G_parterre_pierre', [['jacinthe', 0x4a72e8], ['anemone', 0xfbf8f0], ['pensee', 0x4a72e8], ['jacinthe', 0x8a52d0]]],
  G_parterre_violet: ['G_parterre_bois', [['lys', 0x8a52d0], ['pensee', 0xffd23a], ['cosmos', 0x8a52d0], ['anemone', 0xfbf8f0]]],
  G_parterre_rose: ['G_parterre_pierre', [['rose', 0xff8ab4], ['cosmos', 0xff8ab4], ['tulipe', 0xfbf8f0], ['anemone', 0xff8ab4]]],
  G_parterre_tournesol: ['G_parterre_bois', [['chrysantheme', 0xffd23a], ['rose', 0xff8a2a], ['cosmos', 0xffd23a], ['tulipe', 0xff8a2a]]],
};
function flowerBed(id: string) {
  const [base, fl] = BEDS[id]; const g = new THREE.Group(); g.add(rawModel(base)); let k = 0;
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const [sp, col] = fl[(a * 4 + b + a) % fl.length]; const f = flowerClump(col, 17 + k * 7, sp); f.position.set(-0.3 + a * 0.2 + ((k * 37) % 7 - 3) * 0.012, 0.17, -0.3 + b * 0.2 + ((k * 53) % 7 - 3) * 0.012); f.rotation.y = k * 1.7; f.scale.multiplyScalar(0.55); f.name = 'sway_f' + k; g.add(f); k++; }
  return g;
}
for (const [mdl, name, icon, price, w, h] of GARDEN) OBJECTS.push(D('g' + mdl.slice(1).toLowerCase(), name, icon, price, w, h, () => fitCells(BEDS[mdl] ? flowerBed(mdl) : rawModel(mdl), w, h), 'out'));
export const objDef = (id: string) => OBJECTS.find((o) => o.id === id);
// 22/12 — étape 8.4 : meubles du salon refaits (bois verni, tissus doux, touches dorées) ; mêmes ids, mêmes cases
import { MEUBLES, MEUBLES_NOUVEAUX } from './meubles3d';
// (le remplacement des modèles se fait en fin de fichier, après tous les OBJECTS.push)
// --- objets ajoutés dans le HTML (21/12) ---
for (const [id, title, icon, w, col] of [
  ['banc_rondins', 'Banc en rondins et lin', '🪑', 2],
  ['canape_diner', 'Banquette rétro cerise', '🛋️', 2, 0xce3832],
  ['commode', 'Commode chêne et fer', '🗄️', 2],
  ['armoire', 'Armoire chêne et fer', '🚪', 1],
  ['lanterne', 'Lanterne en papier', '🏮', 1],
  ['champignon', 'Champignon d’automne', '🍄', 1, 0xca5725],
  ['livres', 'Livres reliés', '📚', 1],
  ['table', 'Table chêne et fer', '🪵', 2],
  ['cadeaux', 'Cadeaux de fête', '🎁', 1],
  ['ours', 'Ourson cannelle', '🧸', 1],
  ['bambou', 'Clôture de bambou', '🎋', 2],
  ['horloge', 'Horloge marine', '🕰️', 1],
  ['tonneau', 'Tonneau du port', '⚓', 1],
  ['bibliotheque', 'Bibliothèque', '📚', 2],
  ['rug_tapissauge', 'Tapis botanique', '🌿', 2],
  ['rug_tapispatch', 'Tapis patchwork', '🧶', 2],
  ['ammonite', 'Ammonite sur socle', '🐚', 1],
  ['retro', 'Table rétro cerise', '🍒', 2],
  ['rug_tapismer', 'Tapis marin', '🌊', 2],
])
  OBJECTS.push(
    D(
      'f_ile_' + id,
      (title as any),
      (icon as any),
      (w as any) * 900,
      (w as any),
      (id as any).startsWith('rug') ? 2 : 1,
      () => atelierIle((id as any).split('_').pop(), 1.74, (col as any)),
      (id as any).startsWith('rug') ? 'in' : 'both',
    ),
  );
OBJECTS.push(D('o_roue22', 'Grande roue du port', '🎡', 12500, 5, 2, wheel22, 'out'));
for (let [k, v, icon, c, w, h] of [
  ['pop', 'Chariot à pop-corn', '🍿', 1800, 2, 1],
  ['manege', 'Carrousel des marées', '🎠', 7600, 3, 3],
  ['snack', 'Distributeur de goûters', '🍪', 2100, 1, 1],
])
  OBJECTS.push(D('o_' + k, (v as any), (icon as any), (c as any), (w as any), (h as any), () => fete25(k), 'out'));
OBJECTS.push(
  D('o_four26', 'Cuisine du verger', '🍲', 2300, 2, 1, cuisine26),
  D('o_rondin26', 'Clôture en rondins', '🪵', 340, 2, 1, () => clot26(false), 'out'),
  D('o_corde26', 'Clôture à cordes', '🪢', 390, 2, 1, () => clot26(true), 'out'),
);
for (let [k, title, size, price] of [
  ['braise', 'Bivouac de poche', 0.72, 990],
  ['veillee', 'Feu de veillée', 1.46, 2600],
]) {
  OBJECTS.push(
    D(
      'g_feu_de_camp_' + k,
      (title as any),
      '🔥',
      (price as any),
      (((((((size as any) > 1) as any)) as any)) as any) ? 2 : 1,
      (((((((size as any) > 1) as any)) as any)) as any) ? 2 : 1,
      () => {
        let v = objDef('g_feu_de_camp').make();
        v.scale.multiplyScalar((size as any));
        return v;
      },
      'out',
    ),
  );
}
for (let f of OBJECTS.filter((v) => v.id === 'g_feu_de_camp')) {
  let make = f.make;
  f.make = () => {
    let g = new THREE.Group(),
      b = make();
    g.add(b);
    let bounds = new THREE.Box3().setFromObject(b),
      rad = Math.max(bounds.max.x, bounds.max.z) * 0.95;
    for (let i = 0; i < 11; i++) {
      let p = (i * 2 * Math.PI) / 11,
        k = sph(M([0x675e56, 0x897c70, 0x9c9084][i % 3]), Math.cos(p) * rad, 0.058, Math.sin(p) * rad, rad * 0.18, 0.068 + (i % 3) * 0.009, rad * 0.271);
      k.rotation.y = -p;
      k.rotation.z = 0.19 * Math.sin(i * 3);
      g.add(k);
    }
    return g;
  };
}
import { setObjMake } from './props';
setObjMake((id) => objDef(id)?.make() ?? null);
import { WORLD_MAKE } from './props';
WORLD_MAKE.herbe = () => weed(1); WORLD_MAKE.buisson = () => bush();
export function fountain() {
  const g = new THREE.Group();
  let stone = M(0xe4d6bb),
    blue = M(0x51b5c5, 0.18),
    gold = M(0xc39552, 0.36);
  g.add(
    cyl(stone, 0, 0, 0, 1.38, 0.14, 1.29, 40),
    cyl(stone, 0, 0.115, 0, 1.19, 0.24, 1.29, 40),
    cyl(blue, 0, 0.35, 0, 1.213, 0.029, 1.213, 40),
    cyl(stone, 0, 0.35, 0, 0.31, 0.68, 0.155, 24),
    cyl(stone, 0, 0.91, 0, 0.22, 0.21, 0.65, 36),
    cyl(blue, 0, 1.116, 0, 0.583, 0.028, 0.583, 36),
    cyl(gold, 0, 1.13, 0, 0.091, 0.32, 0.063, 16),
  );
  let cascade = new THREE.Group();
  cascade.name = 'cascade29';
  g.add(cascade);
  for (let [rad, y] of [
    [1.27, 0.376],
    [0.63, 1.14],
  ]) {
    let ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.054, 8, 48), stone);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    g.add(ring);
  }
  for (let k = 0; k < 8; k++) {
    let p = (k * Math.PI) / 4;
    let flow = new THREE.CatmullRomCurve3(
      [
        [0.49, 1.126],
        [0.67, 1.19],
        [0.82, 1],
        [0.89, 0.38],
      ].map(([r, y]) => new THREE.Vector3(r * Math.sin(p), y, r * Math.cos(p))),
    );
    cascade.add(
      new THREE.Mesh(new THREE.TubeGeometry(flow, 10, 0.021, 5, false), M(0x9de8ef, 0.2)),
      sph(M(0xccffff), 0.89 * Math.sin(p), 0.38, 0.89 * Math.cos(p), 0.095, 0.032, 0.093),
    );
  }
  const wm = new THREE.MeshStandardMaterial({ color: 12577535, transparent: true, opacity: 0.75, roughness: 0.1 }),
    jets = new THREE.Group();
  jets.name = 'jets';
  const dg = new THREE.SphereGeometry(0.05, 8, 6);
  for (let i = 0; i < 18; i++) {
    const d = new THREE.Mesh(dg, wm);
    ((d.userData.ph = i / 18), jets.add(d));
  }
  return (g.add(jets), (g.userData.fountain = true), g);
}
export function animateFountain(g: THREE.Object3D, t: number) {
  const j = g.getObjectByName('jets'); if (!j) return;
  j.children.forEach((d, k) => { const p = (t * 0.6 + d.userData.ph) % 1; const a = k * 2.4; const r = p * 0.55; d.position.set(Math.cos(a) * r, 1.45 + p * 0.9 - p * p * 1.6, Math.sin(a) * r); d.scale.setScalar(1.2 - p * 0.6); });
}

// ---------- bâtiments ----------
function signTex(text: string, bg = '#fff6e0', fg = '#5a4632') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d')!;
  x.fillStyle = bg; x.beginPath(); x.roundRect(4, 4, 248, 56, 16); x.fill(); x.fillStyle = fg; let fs = 34; do { x.font = `bold ${fs}px Fredoka, Nunito, sans-serif`; fs -= 2; } while (fs > 12 && x.measureText(text).width > 228); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function sign(text: string, w = 1.6) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: signTex(text), alphaTest: 0.5, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })); return m; }
/** fenêtre lumineuse sans scintillement (décalée du mur + polygonOffset) */
/** vitres partagées par tous les bâtiments : elles s'allument doucement le soir (voir updateLight) */
export const VITRE = new THREE.MeshStandardMaterial({ color: 0xffdf96, roughness: 0.55, emissive: 0xf9a859, emissiveIntensity: 0.38 });   // fenêtres et lanternes des maisons
export const GLASS = new THREE.MeshStandardMaterial({ color: 0xbfe6f6, emissive: 0xffc878, emissiveIntensity: 0.12, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.75, depthWrite: false });
export function windowPane(w: number, h: number, frame = 0xffffff, glassOn = true) {
  // cadre en 4 baguettes + vitre bien devant le fond (aucune surface au même endroit → plus de clignotement)
  const g = new THREE.Group(); const fm = M(frame, 0.5), t = 0.09;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x4a6a80, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); back.position.z = 0.03; if (glassOn) g.add(back);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), GLASS); glass.position.z = 0.055; if (glassOn) g.add(glass);
  g.add(box(fm, 0, h / 2 + t / 2, 0.06, w + 2 * t, t, 0.08)); g.add(box(fm, 0, -h / 2 - t / 2, 0.06, w + 2 * t, t, 0.08));
  for (const sx of [-1, 1]) g.add(box(fm, sx * (w / 2 + t / 2), 0, 0.06, t, h, 0.08));
  g.add(box(fm, 0, 0, 0.08, 0.045, h, 0.03)); g.add(box(fm, 0, 0, 0.087, w, 0.045, 0.03));   // croisillons décalés : aucune face confondue
  g.add(rbox(fm, 0, -h / 2 - t - 0.06, 0.08, w + 0.34, 0.07, 0.2, 0.02));
  return g;
}
/** habille un mur latéral nu : soubassement de pierre, pans de bois, fenêtres à volets et jardinières fleuries */
function flancs(g: THREE.Object3D, x: number, zc: number, depth: number, y0: number, h: number, zs: number[], o: { timber: number; shutter: number; k?: number; flowers: number[]; seed?: number; dos?: { z: number; w: number; zs: number[]; peak?: number; logs: number; ground: number }; cotes?: boolean }) {
  const k = o.k ?? 1, timber = M(o.timber, 0.75), stone = wallMat('pierre', 0xcdbfa8, depth, 0.42 * k), shut = M(o.shutter, 0.7), slat = M(new THREE.Color(o.shutter).multiplyScalar(0.78).getHex(), 0.7), pot = M(0xb8683e, 0.8);
  for (const s of [...(o.cotes === false ? [] : [-1, 1]), ...(o.dos ? [0] : [])]) {   // côté gauche, côté droit, puis l'arrière (0)
    const dos = o.dos && s === 0, W = dos ? o.dos!.w : depth, at = dos ? o.dos!.zs : zs;
    const w = new THREE.Group(); if (dos) { w.position.set(0, 0, -o.dos!.z); w.rotation.y = Math.PI; } else { w.position.set(s * x, 0, zc); w.rotation.y = (s * Math.PI) / 2; } g.add(w);
    w.add(box(stone, 0, y0 + 0.21 * k, 0.015, W, 0.42 * k, 0.07));
    w.add(box(timber, 0, y0 + h - 0.08 * k, 0.02, W, 0.15 * k, 0.07), box(timber, 0, y0 + 0.46 * k, 0.02, W, 0.09 * k, 0.08));
    const posts = [-W / 2 + 0.08 * k, W / 2 - 0.08 * k]; if (at.length > 1) for (let n = 1; n < at.length; n++) posts.push((at[n - 1] + at[n]) / 2);
    for (const px of posts) w.add(box(timber, px, y0 + h / 2 + 0.2 * k, 0.02, 0.15 * k, h - 0.4 * k, 0.07));
    if (dos && o.dos!.peak) { const pk = o.dos!.peak, yb = y0 + h, hw = W * 0.5; w.add(box(timber, 0, yb + pk * 0.42, 0.02, 0.15 * k, pk * 0.84, 0.07));   // pignon : poinçon et deux jambes de force
      for (const e of [-1, 1]) { const a = Math.atan2(pk * 0.46, hw * 0.42), L = Math.hypot(pk * 0.46, hw * 0.42), b = box(timber, e * hw * 0.21, yb + pk * 0.25, 0.015, L, 0.12 * k, 0.06); b.rotation.z = -e * a + (e < 0 ? 0 : 0); w.add(b); } }
    at.forEach((z, n) => {
      const cy = y0 + 0.62 * h, ww = 0.8 * k, wh = 0.95 * k; const win = windowPane(ww, wh); win.position.set(z, cy, 0.035); w.add(win);
      for (const e of [-1, 1]) { const sx = z + e * (ww / 2 + 0.22 * k); w.add(box(shut, sx, cy, 0.05, 0.34 * k, wh * 1.1, 0.05)); for (let q = 0; q < 4; q++) w.add(box(slat, sx, cy - wh * 0.36 + q * wh * 0.24, 0.08, 0.27 * k, 0.03 * k, 0.014)); }
      const py = cy - wh / 2 - 0.24 * k; w.add(rbox(pot, z, py, 0.15 * k, ww * 1.25, 0.2 * k, 0.24 * k, 0.03 * k));
      w.add(flowerRow(z - ww * 0.48, z + ww * 0.48, py + 0.2 * k, 0.15 * k, 5, (o.seed ?? 1) * 7 + n * 5 + s, o.flowers, 0.36 * k));
    });
    if (dos) { // réserve de bûches contre le mur, tonneau et seau
      const X = o.dos!.logs, bk = M(0x8a5a36, 0.85), end = M(0xe2b985, 0.8), dk = M(0x6b4428, 0.8), r = 0.085 * k, L = 0.34 * k;
      for (let row = 0; row < 3; row++) for (let q = 0; q < 6 - row; q++) { const lx = X + (q - (5 - row) / 2) * r * 2.05, ly = y0 * o.dos!.ground + r + row * r * 1.78, lz = 0.05 + L / 2; const l = cyl(bk, 0, 0, 0, r, L, r, 10); l.position.set(lx, ly, lz); l.rotation.x = Math.PI / 2; const c = cyl(end, 0, 0, 0, r * 0.84, 0.012, r * 0.84, 10); c.position.set(lx, ly, lz + L / 2 + 0.004); c.rotation.x = Math.PI / 2; w.add(l, c); }
      const tx = X + (X < 0 ? -1 : 1) * 0.86 * k; w.add(cyl(bk, tx, y0 * o.dos!.ground, 0.25 * k, 0.19 * k, 0.52 * k, 0.19 * k, 14)); for (const y of [0.08, 0.24, 0.42]) w.add(cyl(dk, tx, y0 * o.dos!.ground + y * k, 0.25 * k, 0.2 * k, 0.045 * k, 0.2 * k, 14));
    }
  }
}
/** musée : vraies portes vitrées à la place du rectangle noir, tapis qui descend les marches, côtés et arrière habillés */
/** pose des ardoises sur un toit lisse : les rangs suivent chaque pente (coordonnées de texture tirées de la forme) */
function ardoises(o: THREE.Mesh, pas = 1.35) {
  const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()), P = geo.attributes.position, uv = new Float32Array(P.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3(), h = new THREE.Vector3(); o.updateMatrix(); geo.applyMatrix4(o.matrix);
  for (let k = 0; k < P.count; k += 3) {
    a.fromBufferAttribute(P, k); b.fromBufferAttribute(P, k + 1); c.fromBufferAttribute(P, k + 2); n.copy(b).sub(a).cross(t.copy(c).sub(a)).normalize();
    t.set(n.z, 0, -n.x); if (t.lengthSq() < 1e-4) t.set(1, 0, 0); t.normalize(); h.copy(n).cross(t).normalize(); if (h.y < 0) h.negate();   // t : le long du rang ; h : vers le faîte
    [a, b, c].forEach((v, i) => { uv[(k + i) * 2] = v.dot(t) / pas; uv[(k + i) * 2 + 1] = v.dot(h) / pas; });
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.computeVertexNormals(); o.geometry = geo; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.material = roofMat((o.material as THREE.MeshStandardMaterial).color.getHex(), 'ardoise');
}
export function museeFacade(g: THREE.Object3D) {
  // ancien fond noir et bandes de tapis séparées
  for (const n of ['c003', 'c004', 'c005', 'c006', 'c007']) { const o = g.getObjectByName(n); o?.parent?.remove(o); }
  for (const n of ['roof', 'slab', 'slab002']) { const o = g.getObjectByName(n) as THREE.Mesh | undefined; if (o?.isMesh) ardoises(o); }
  const wood = M(0x8c5230, 0.6), woodD = M(0x6b3b22, 0.65), brass = M(0xe0a93c, 0.3, { metalness: 0.55 }), trim = M(0xeae2cb, 0.8), red = M(0xb8262a, 0.9), gold = M(0xe6b94b, 0.6);
  const Z = 2.47; g.add(box(woodD, 0, 1.56, Z - 0.03, 1.9, 2.2, 0.05), box(trim, 0, 2.12, Z + 0.04, 1.9, 0.09, 0.09));
  const top = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.42), GLASS); top.position.set(0, 2.39, Z + 0.012); g.add(top); for (let k = -2; k <= 2; k++) g.add(box(wood, k * 0.36, 2.39, Z + 0.03, 0.035, 0.44, 0.04)); g.add(box(wood, 0, 2.61, Z + 0.03, 1.9, 0.05, 0.05));
  for (const s of [-1, 1]) {
    const x = s * 0.465; g.add(box(wood, x, 1.28, Z + 0.035, 0.93, 1.62, 0.02), rbox(wood, x, 0.49, Z + 0.025, 0.9, 1.58, 0.06, 0.02));
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.82), GLASS); pane.position.set(x, 1.5, Z + 0.085); g.add(pane);
    for (const [a, b, w, h] of [[0, 1.93, 0.66, 0.05], [0, 1.07, 0.66, 0.05], [-0.305, 1.5, 0.05, 0.86], [0.305, 1.5, 0.05, 0.86], [0, 1.5, 0.03, 0.82], [0, 1.5, 0.56, 0.03]]) g.add(box(woodD, x + a, b, Z + 0.088, w, h, 0.03));
    g.add(rbox(woodD, x, 0.6, Z + 0.052, 0.62, 0.36, 0.03, 0.015), rbox(wood, x, 0.65, Z + 0.064, 0.5, 0.26, 0.03, 0.015));
    g.add(cyl(brass, s * 0.085, 1.16, Z + 0.12, 0.018, 0.42, 0.018, 10), sph(brass, s * 0.085, 1.18, Z + 0.09, 0.028), sph(brass, s * 0.085, 1.56, Z + 0.09, 0.028));
  }
  for (const s of [-1, 1]) { const p = hingeDoor(g, { x0: s < 0 ? -0.935 : 0, x1: s < 0 ? 0 : 0.935, y0: 0.46, y1: 2.11, zMin: Z - 0.025, zBack: Z + 0.02, hinge: s < 0 ? 'g' : 'd' }); if (p) bakeStatic(p); }   // double porte vitrée qui s'ouvre
  // le toit du porche rejoint le grand toit (avant : un vide derrière le fronton)
  const tri = new THREE.Shape(); tri.moveTo(-2.56, 3.86); tri.lineTo(2.56, 3.86); tri.lineTo(0, 4.985); tri.lineTo(-2.56, 3.86);
  const link = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 2.5, bevelEnabled: false }), M(0x6bb4a5, 0.55)); link.position.z = 0.46; link.castShadow = link.receiveShadow = true; g.add(link); ardoises(link);
  // tapis rouge d'une seule pièce : dessus et devant de chaque marche, lisere doré
  const st: [number, number, number, number][] = [[0.484, 2.52, 3.455, 0.4], [0.404, 3.455, 3.645, 0.3], [0.304, 3.645, 4.125, 0.2], [0.204, 4.125, 4.605, 0]];
  for (const [y, z0, z1, below] of st) for (const [m, x, w, e] of [[red, 0, 1.42, 0], [gold, -0.68, 0.05, 0.004], [gold, 0.68, 0.05, 0.004]] as [THREE.Material, number, number, number][]) { g.add(box(m, x, y + e, (z0 + z1) / 2 + 0.006, w, 0.014, z1 - z0 + 0.012)); g.add(box(m, x, (y + below) / 2, z1 + 0.006 + e, w, y - below, 0.014)); }
  // côtés et arrière : pilastres et hautes fenêtres encadrées de pierre
  const wall = (yaw: number, d: number, half: number, zs: number[]) => { const w = new THREE.Group(); w.rotation.y = yaw; g.add(w); const at = (o: THREE.Object3D) => w.add(o);
    for (const x of [-half + 0.18, half - 0.18, ...zs.slice(1).map((z, i) => (z + zs[i]) / 2)]) { at(rbox(trim, x, 0.36, d + 0.02, 0.36, 3.16, 0.12, 0.02)); at(rbox(trim, x, 0.36, d + 0.03, 0.46, 0.22, 0.16, 0.02)); at(rbox(trim, x, 3.34, d + 0.03, 0.46, 0.16, 0.16, 0.02)); }
    for (const z of zs) { at(rbox(trim, z, 1.0, d, 1.02, 1.9, 0.09, 0.03)); const p = windowPane(0.78, 1.58); p.position.set(z, 1.98, d + 0.05); at(p); at(rbox(trim, z, 0.94, d + 0.05, 1.16, 0.12, 0.2, 0.03)); at(rbox(trim, z, 2.86, d + 0.04, 1.14, 0.12, 0.16, 0.03)); } };
  for (const s of [-1, 1]) wall((s * Math.PI) / 2, 3.8, 2.35, [-1.05, 1.05]);
  wall(Math.PI, 2.65, 3.8, [-2.3, 0, 2.3]);
  return g;
}
export function townHall2() {
  // mairie de village : murs crème, colombages bois, toit ardoise, tour à horloge, perron, volets, jardinières, lanternes
  const g = new THREE.Group(); const wall = M(0xfbecd2, 0.88), timber = M(0x7a5236, 0.75), trim = M(0xfff8ee, 0.6), roofM = roofMat(0x5f86b8, 'ardoise'), stone = M(0xbdb4a6, 0.9), brick = M(0xc46e52, 0.85);
  const F = 2.17; // devant du mur
  g.add(rbox(stone, 0, 0, 0, 8.0, 0.35, 5.8, 0.08));
  g.add(rbox(wall, 0, 0.35, -0.2, 7.2, 2.7, 4.6, 0.12));
  g.add(box(stone, 0, 0.62, F + 0.01, 7.3, 0.55, 0.06));                       // soubassement pierre
  for (const x of [-3.5, -1.55, 1.55, 3.5]) g.add(box(timber, x, 1.9, F + 0.02, 0.16, 2.3, 0.06));   // colombages
  g.add(box(timber, 0, 2.95, F + 0.02, 7.3, 0.14, 0.06)); g.add(box(timber, 0, 1.02, F + 0.02, 7.3, 0.1, 0.06));
  const r = roof(roofM, 7.7, 5.0, 1.6, 3.05, 0.35); r.position.z = -0.2; g.add(r);
  // tour centrale en brique avec horloge
  g.add(rbox(brick, 0, 0.35, 1.55, 2.6, 3.6, 1.3, 0.08)); g.add(rbox(trim, 0, 3.95, 1.55, 2.8, 0.16, 1.45, 0.04));
  g.add(rbox(brick, 0, 4.1, 1.0, 1.7, 2.05, 1.5, 0.06)); const tr = roof(roofM, 1.9, 1.7, 1.2, 6.15, 0.14); tr.position.z = 1.0; g.add(tr);
  const cf = 1.0 + 0.75 + 0.06; const clock = cyl(M(0xfffaf0, 0.3), 0, 0, 0, 0.45, 0.06, 0.45, 32); clock.rotation.x = Math.PI / 2; clock.position.set(0, 5.32, cf); g.add(clock);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 8, 32), M(0xe8b040, 0.3, { metalness: 0.6 })); ring.position.set(0, 5.32, cf + 0.02); g.add(ring);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; g.add(box(M(0x3a2a22), Math.sin(a) * 0.36, 5.32 + Math.cos(a) * 0.36, cf + 0.04, 0.03, 0.07, 0.02)); }
  const hh = box(M(0x3a2a22), 0, 5.42, cf + 0.06, 0.04, 0.22, 0.02); g.add(hh); const mm = box(M(0x3a2a22), 0.12, 5.32, cf + 0.06, 0.26, 0.035, 0.02); g.add(mm);
  g.add(cyl(M(0x8a8a96, 0.4), 0, 7.3, 1.0, 0.035, 1.3, 0.035, 6)); const flag = box(M(0xf0705f, 0.7), 0.4, 8.25, 1.0, 0.75, 0.42, 0.03); flag.name = 'flag'; g.add(flag);
  // porte en arc, perron, lanternes, enseigne
  const df = 1.55 + 0.65 + 0.075;
  g.add(rbox(timber, 0, 0.35, df - 0.02, 1.5, 2.1, 0.06, 0.03)); const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 20, 1, false, -Math.PI / 2, Math.PI), timber); arch.rotation.x = Math.PI / 2; arch.position.set(0, 2.45, df - 0.02); g.add(arch);
  for (const sx of [-1, 1]) { g.add(box(M(0x8a5a3a, 0.7), sx * 0.36, 1.35, df + 0.03, 0.68, 1.95, 0.04)); g.add(sph(M(0xffc040, 0.3, { metalness: 0.6 }), sx * 0.12, 1.35, df + 0.07, 0.05)); }
  hingeDoor(g, { x0: -0.71, x1: -0.01, y0: 0.3, y1: 2.4, zMin: df + 0.004, zBack: df + 0.02, hinge: 'g' }); hingeDoor(g, { x0: 0.01, x1: 0.71, y0: 0.3, y1: 2.4, zMin: df + 0.004, zBack: df + 0.02, hinge: 'd' });   // double porte
  for (let k = 0; k < 3; k++) g.add(rbox(stone, 0, 0.35 - (k + 1) * 0.11, df + 0.2 + k * 0.28, 2.4 + k * 0.35, 0.11, 0.3, 0.03));
  for (const sx of [-1, 1]) { g.add(box(M(0x3a3a40, 0.5), sx * 1.05, 2.25, df + 0.08, 0.06, 0.06, 0.18)); g.add(rbox(M(0xfff0b0, 0.3, { emissive: 0xffc860, emissiveIntensity: 0.8 }), sx * 1.05, 1.95, df + 0.17, 0.18, 0.26, 0.18, 0.03)); g.add(box(M(0x3a3a40, 0.5), sx * 1.05, 2.23, df + 0.17, 0.22, 0.04, 0.22)); }
  const sg = sign('Mairie', 1.9); sg.position.set(0, 3.25, df + 0.1); g.add(sg); g.add(rbox(timber, 0, 2.98, df + 0.045, 2.05, 0.56, 0.04, 0.02));   // devant le pignon : l'enseigne était à moitié noyée dans le mur
  // fenêtres à volets + jardinières fleuries
  for (const x of [-2.55, 2.55]) { const w = windowPane(1.0, 1.05); w.position.set(x, 2.0, F + 0.02); g.add(w);
    for (const sx of [-1, 1]) { const sh = rbox(M(0x5a9a8a, 0.7), x + sx * 0.78, 1.38, F + 0.05, 0.42, 1.25, 0.05, 0.02); g.add(sh); for (let k = 0; k < 4; k++) g.add(box(M(0x4a8a7a, 0.7), x + sx * 0.78, 1.55 + k * 0.28, F + 0.085, 0.36, 0.03, 0.01)); }
    g.add(rbox(M(0xb8683e, 0.8), x, 1.0, F + 0.18, 1.2, 0.26, 0.3, 0.04)); g.add(flowerRow(x - 0.5, x + 0.5, 1.26, F + 0.18, 6, x * 10, [0xff8ab4, 0xffd23a, 0xfbf8f0, 0x8a52d0], 0.42)); }
  for (const x of [-2.5, 2.5]) { const w = windowPane(0.9, 0.9); w.position.set(x, 2.1, -2.58); w.rotation.y = Math.PI; g.add(w); }
  flancs(g, 3.655, -0.2, 4.6, 0.35, 2.7, [-1.1, 1.1], { timber: 0x7a5236, shutter: 0x5a9a8a, flowers: [0xff8ab4, 0xffd23a, 0xfbf8f0, 0x8a52d0], seed: 3, dos: { z: 2.555, w: 7.2, zs: [-2.3, 0, 2.3], peak: 1.6, logs: -1.15, ground: 1 } });
  // buissons, bancs, massifs de fleurs devant
  for (const sx of [-1, 1]) { g.add(shrub(sx * 3.6, 0.35, 2.6, 0.75, sx * 7 + 3));
    g.add(rbox(M(0x8a6a4a, 0.8), sx * 2.6, 0.35, 2.72, 1.7, 0.12, 0.42, 0.03)); g.add(box(M(0x4a3020, 0.9), sx * 2.6, 0.47, 2.72, 1.6, 0.02, 0.34)); g.add(flowerRow(sx * 2.6 - 0.7, sx * 2.6 + 0.7, 0.47, 2.72, 6, sx * 13, [0xe0303a, 0xffd23a, 0xfbf8f0, 0xff8ab4], 0.5)); }
  g.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
export function mayorTent() {
  // tente des services aux habitants (en attendant la mairie)
  const g = new THREE.Group(); const c1 = M(0x5ab48a, 0.8), c2 = M(0xfff6e0, 0.8);
  for (let k = 0; k < 8; k++) { const p = new THREE.Mesh(new THREE.ConeGeometry(2.0, 2.4, 8, 1, true, (k / 8) * Math.PI * 2, Math.PI / 4), k % 2 ? c1 : c2); p.position.y = 1.2; p.material.side = THREE.DoubleSide; p.castShadow = true; g.add(p); }
  g.add(cyl(M(0x8a5a36), 0, 0, 0, 0.06, 2.8, 0.06, 6)); const fl = box(M(0xf0705f), 0.25, 2.65, 0, 0.45, 0.25, 0.02); fl.name = 'flag'; g.add(fl);
  g.add(box(M(0x3a2a22, 0.9), 0, 0.6, 1.62, 0.9, 1.2, 0.05));
  const sg = sign('SERVICES', 1.4); sg.position.set(0, 1.55, 1.45); sg.rotation.x = -0.3; g.add(sg);
  return g;
}
/** boîte aux lettres en forme de toute petite maison : poteau, maisonnette à toit pointu, fente, petite porte ronde, drapeau, fleurs au pied */
export function mailbox(roofCol: number, x: number, z: number) {
  const g = new THREE.Group(); const wood = M(0x9a6a44, 0.8), wall = M(0xfff4e0, 0.8), rm = M(roofCol, 0.55);
  g.add(cyl(wood, 0, 0.36, 0, 0.045, 0.72)); g.add(box(wood, 0, 0.72, 0, 0.3, 0.03, 0.3));
  g.add(rbox(wall, 0, 0.74, 0, 0.26, 0.24, 0.3, 0.03));
  { const ang = Math.atan2(0.12, 0.13), L = Math.hypot(0.13, 0.12) + 0.05;   // toit à deux pans bien jointifs, faîtage centré
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(L, 0.03, 0.36), rm); p.position.set(s * (L / 2) * Math.cos(ang), 1.112 - (L / 2) * Math.sin(ang), 0); p.rotation.z = -s * ang; p.castShadow = true; g.add(p); }
    const rg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.36, 8), rm); rg.rotation.x = Math.PI / 2; rg.position.set(0, 1.115, 0); g.add(rg); }
  const gf = new THREE.Shape(); gf.moveTo(-0.13, 0); gf.lineTo(0.13, 0); gf.lineTo(0, 0.12); gf.closePath(); for (const zz of [0.151, -0.151]) { const t = new THREE.Mesh(new THREE.ShapeGeometry(gf), wall); t.position.set(0, 0.98, zz); if (zz < 0) t.rotation.y = Math.PI; g.add(t); }
  g.add(box(M(0x3a2a22), 0, 0.92, 0.152, 0.14, 0.022, 0.01));                         // fente
  const door = cyl(M(0x6a9ad0, 0.5), 0, 0.8, 0.152, 0.06, 0.012, 0.06, 16); door.rotation.x = Math.PI / 2; g.add(door); g.add(sph(M(0xe8c050, 0.3, { metalness: 0.6 }), 0.035, 0.8, 0.162, 0.012));
  g.add(box(M(0xc8a060, 0.6), 0, 0.98, 0.156, 0.05, 0.05, 0.005));                    // petite lucarne
  const flag = new THREE.Group(); flag.add(box(M(0x6a6a70, 0.4), 0, 0.12, 0, 0.015, 0.24, 0.015)); flag.add(box(M(0xe84a4a, 0.5), 0, 0.2, 0.045, 0.012, 0.08, 0.09)); flag.position.set(0.14, 0.72, 0.02); g.add(flag);
  g.add(flowerRow(-0.1, 0.1, 0, 0.12, 2, roofCol % 29, [0xff8ab4, 0xffd23a], 0.38));
  g.position.set(x, 0, z); return g;
}
/** rangée de vraies fleurs (les mêmes que sur l'île) pour jardinières et massifs */
export function flowerRow(x0: number, x1: number, y: number, z: number, n: number, seed: number, cols: number[], sc = 0.5) {
  const g = new THREE.Group(); const sps = ['tulipe', 'rose', 'cosmos', 'pensee', 'anemone'];
  for (let k = 0; k < n; k++) { const f = flowerClump(cols[(k + Math.abs(Math.round(seed))) % cols.length], Math.abs(Math.round(seed)) * 13 + k * 7, sps[(k + Math.abs(Math.round(seed))) % sps.length]); f.scale.multiplyScalar(sc); f.position.set(n > 1 ? x0 + (x1 - x0) * k / (n - 1) : (x0 + x1) / 2, y, z + ((k % 2) - 0.5) * 0.06); f.rotation.y = k * 1.3; g.add(f); }
  return g;
}
/** vrai buisson feuillu (le même que sur l'île), à l'échelle voulue */
export function shrub(x: number, y: number, z: number, s: number, seed: number) { const b = natureBush(Math.abs(Math.round(seed)) + 1); b.scale.multiplyScalar(s); b.position.set(x, y, z); return b; }
export function playerHouse(roofColor: number, facade = -1) {
  if (facade >= 0 || facade === -1) { const fv = facade >= 0 ? facade : Math.abs(Math.round(roofColor)) % 4; return house2(roofColor, FACADES[fv % 4], Math.abs(Math.round(roofColor)) % 97); }
  const g = new THREE.Group(); const h = model('house', { width: 2.8 });
  // façade : crépi (0), bois (1), briques (2), pierre (3) — choisie d'après la couleur du toit si rien n'est imposé
  const fv = facade >= 0 ? facade : 0;   // façades bois/briques/pierre : à refaire en vrai 3D (l'essai par recoloriage n'était pas beau)
  h.traverse((o: any) => { if (o.isMesh && o.material?.map) { o.material = o.material.clone(); o.material.map = facadeSwap(hueSwap(o.material.map, roofColor), fv); } });
  g.add(h);
  // un peu de vie devant la maison : jardinières fleuries, boîte aux lettres, lanterne, paillasson, petits buissons
  const rc = new THREE.Color(roofColor); const pot = M(0xb8683e, 0.8), soil = M(0x5a3a26, 0.9), leaf = M(0x5aa04a, 0.7);
  const flowers = [M(0xff8fb0, 0.6), M(0xffe070, 0.6), M(0xffffff, 0.6), M(rc.getHex(), 0.6)];
  for (const sx of [-1, 1]) { const x = sx * 1.05, z = 1.38; g.add(rbox(pot, x, 0.0, z, 0.5, 0.32, 0.3, 0.04)); g.add(box(soil, x, 0.31, z, 0.44, 0.03, 0.24));
    g.add(flowerRow(x - 0.18, x + 0.18, 0.33, z, 3, sx * 5 + roofColor % 97, [0xff8ab4, 0xffd23a, 0xfbf8f0, rc.getHex()], 0.42)); void flowers; void leaf; }
  g.add(box(M(0xd8b878, 0.9), 0, 0.015, 1.5, 0.8, 0.03, 0.42)); g.add(box(M(0xc0503a, 0.9), 0, 0.03, 1.5, 0.62, 0.02, 0.28));
  // boîte aux lettres
  g.add(mailbox(rc.getHex(), 1.45, 1.45));
  // lanterne
  g.add(cyl(M(0x3a3a40, 0.5), -1.5, 0.55, 1.45, 0.035, 1.1)); g.add(rbox(M(0xfff0b0, 0.3, { emissive: 0xffd070, emissiveIntensity: 0.6 }), -1.5, 1.15, 1.45, 0.16, 0.2, 0.16, 0.03)); g.add(box(M(0x3a3a40, 0.5), -1.5, 1.27, 1.45, 0.2, 0.03, 0.2));
  // buissons aux coins
  for (const sx of [-1, 1]) { g.add(shrub(sx * 1.6, 0, 0.15, 0.55, sx * 3 + roofColor % 31)); g.add(shrub(sx * 1.55, 0, -0.6, 0.45, sx * 5 + roofColor % 17)); }
  return g;
}
const facCache = new Map<string, THREE.Texture>();
/** change l'aspect des murs (zones grises claires de la texture) : planches de bois, briques ou pierres appareillées */
function facadeSwap(tex: THREE.Texture, v: number): THREE.Texture {
  if (v === 0) return tex; const key = tex.uuid + ':f' + v; const hit = facCache.get(key); if (hit) return hit;
  const img = tex.image as any; if (!img || !img.width) return tex;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d')!; x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height); const tmp = new THREE.Color(); const hsl = { h: 0, s: 0, l: 0 }; const Wd = c.width;
  const base = [0, new THREE.Color(0xd09460), new THREE.Color(0xc8705a), new THREE.Color(0xd8ccb0)][v] as THREE.Color; const S = Wd / 64;
  for (let i = 0; i < d.data.length; i += 4) { tmp.setRGB(d.data[i] / 255, d.data[i + 1] / 255, d.data[i + 2] / 255); tmp.getHSL(hsl); if (!(hsl.h > 0.52 && hsl.h < 0.8 && hsl.s > 0.05 && hsl.s < 0.4 && hsl.l > 0.35 && hsl.l < 0.78)) continue;   // les murs (gris-bleu) seulement, pas les moulures
    const px = (i / 4) % Wd, py = Math.floor(i / 4 / Wd); let k = 1;
    if (v === 1) { const row = Math.floor(py / (3 * S)); k = (py % (3 * S)) < S * 0.35 ? 0.62 : 0.92 + 0.08 * Math.sin(px * 0.05 + row * 2.1); }
    else if (v === 2) { const bh = 2 * S, bw = 5 * S; const row = Math.floor(py / bh); const off = row % 2 ? bw / 2 : 0; const mortar = (py % bh) < S * 0.35 || ((px + off) % bw) < S * 0.35; k = mortar ? 1.35 : 0.85 + 0.15 * (((Math.floor((px + off) / bw) * 7 + row * 13) % 5) / 5); }
    else { const bh = 3.2 * S, bw = 6 * S; const row = Math.floor(py / bh); const off = row % 2 ? bw * 0.4 : 0; const joint = (py % bh) < S * 0.3 || ((px + off) % bw) < S * 0.3; k = joint ? 0.7 : 0.9 + 0.12 * (((Math.floor((px + off) / bw) * 5 + row * 11) % 7) / 7); }
    const col = base.clone().multiplyScalar(k * (0.75 + hsl.l * 0.35)); d.data[i] = Math.min(255, col.r * 255); d.data[i + 1] = Math.min(255, col.g * 255); d.data[i + 2] = Math.min(255, col.b * 255); }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = tex.colorSpace; t.flipY = tex.flipY; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; facCache.set(key, t); return t;
}
const hueCache = new Map<string, THREE.Texture>();
/** change la couleur des zones orange/rouge (le toit) d'une texture */
function hueSwap(tex: THREE.Texture, to: number): THREE.Texture {
  const key = tex.uuid + ':' + to; const hit = hueCache.get(key); if (hit) return hit;
  const img = tex.image as any; if (!img || !img.width) return tex;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d')!; x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height); const target = new THREE.Color(to); const th = { h: 0, s: 0, l: 0 }; target.getHSL(th); const tmp = new THREE.Color(); const hsl = { h: 0, s: 0, l: 0 };
  for (let i = 0; i < d.data.length; i += 4) { tmp.setRGB(d.data[i] / 255, d.data[i + 1] / 255, d.data[i + 2] / 255); tmp.getHSL(hsl); if (hsl.s > 0.45 && (hsl.h < 0.075 || hsl.h > 0.96)) { tmp.setHSL(th.h, Math.min(1, th.s * 0.95), hsl.l); d.data[i] = tmp.r * 255; d.data[i + 1] = tmp.g * 255; d.data[i + 2] = tmp.b * 255; } }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = tex.colorSpace; t.flipY = tex.flipY; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; hueCache.set(key, t); return t;
}
export function airport2() {
  // terminal sur pilotis : pontons en planches, terminal crème et bleu à auvent rayé, tour de contrôle
  const g = new THREE.Group(); const deck = planks(10, 8); g.add(deck);
  for (let x = -4.6; x <= 4.6; x += 2.3) for (const z of [-3.7, 3.7]) g.add(cyl(M(0x8a5a36, 0.9), x, -1.7, z, 0.13, 1.75, 0.13, 8));
  rails(g, 10, 8, [[-1, 0.6]]);
  const wall = M(0xfff6ea, 0.85), blue = M(0x3a8ad8, 0.6);
  g.add(rbox(wall, -1.2, 0.12, -1.0, 5.4, 2.3, 3.6, 0.15)); g.add(rbox(blue, -1.2, 0.12, -1.0, 5.45, 0.4, 3.65, 0.06));
  const r = roof(blue, 5.6, 3.8, 1.0, 2.4, 0.3); r.position.set(-1.2, 0, -1.0); g.add(r);
  // auvent rayé
  for (let k = 0; k < 8; k++) { const s = box(M(k % 2 ? 0xffffff : 0x3a8ad8, 0.7), -3.3 + k * 0.6, 2.05, 1.18, 0.6, 0.06, 0.8); s.rotation.x = 0.35; g.add(s); }
  g.add(rbox(M(0x4a7ab0, 0.4), -1.2, 0.12, 0.82, 1.2, 1.75, 0.06, 0.04)); g.add(box(M(0x9ad8f0, 0.1, { emissive: 0x5aa8d0, emissiveIntensity: 0.3 }), -1.2, 1.25, 0.87, 0.9, 0.9, 0.02));
  for (const x of [-3.2, 0.8]) { const w = windowPane(1.0, 0.8); w.position.set(x, 1.6, 0.82); g.add(w); }
  const sg = sign('AÉROPORT', 1.8); sg.position.set(-1.2, 2.75, 0.92); g.add(sg);
  // tour de contrôle
  g.add(cyl(wall, 3.2, 0.12, -2.3, 0.55, 3.2, 0.5, 18)); g.add(cyl(blue, 3.2, 1.2, -2.3, 0.57, 0.2, 0.57, 18));
  g.add(cyl(M(0x9ad8f0, 0.05, { transparent: true, opacity: 0.75, emissive: 0x5aa8d0, emissiveIntensity: 0.3 }), 3.2, 3.3, -2.3, 0.75, 0.6, 0.75, 18)); g.add(cyl(blue, 3.2, 3.9, -2.3, 0.85, 0.18, 0.85, 18)); g.add(sph(M(0xf0705f, 0.4, { emissive: 0xff4030, emissiveIntensity: 0.6 }), 3.2, 4.2, -2.3, 0.12));
  // manche à air, bouées, plantes
  g.add(cyl(M(0xffffff), 4.4, 0.12, 3.2, 0.04, 2.2, 0.04, 6)); const sock = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 10, 1, true), M(0xff7a3a, 0.7, { side: THREE.DoubleSide })); sock.rotation.z = Math.PI / 2; sock.position.set(4.75, 2.2, 3.2); sock.name = 'sock'; g.add(sock);
  for (const [x, z] of [[-4.4, 1.4], [1.6, 1.4]]) { const p = model('bush', { width: 0.8 }); p.position.set(x, 0.12, z); g.add(p); }
  const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 8, 18), M(0xf04a4a, 0.5)); buoy.position.set(-4.95, 0.75, -2.5); buoy.rotation.y = Math.PI / 2; g.add(buoy);
  const pl = seaplane(); pl.position.set(2.6, -0.55, 6.0); pl.rotation.y = Math.PI / 2; pl.name = 'plane'; g.add(pl);
  g.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
/** plancher en lattes (w × d), centré */
export function planks(w: number, d: number) {
  const g = new THREE.Group(); const cols = [0xd4a06a, 0xc8925a, 0xdcaa76];
  for (let z = -d / 2; z < d / 2 - 0.01; z += 0.42) g.add(rbox(M(cols[Math.round((z + d) * 7) % 3], 0.85), 0, 0, z + 0.21, w, 0.12, 0.38, 0.03));
  return g;
}
/** garde-corps en corde autour d'un ponton (ouvertures : [côté, position]) */
/** cordage qui pend un peu entre deux points */
export function corde(g: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, mou = 0.09, r = 0.024) { const m = a.clone().lerp(b, 0.5); m.y -= mou * 2; const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 10, r, 7), M(0xe8d8b0, 0.9)); o.castShadow = true; g.add(o); }
/** poteau de ponton : bois rond, tête bombée, deux tours de corde */
export function poteau(g: THREE.Object3D, x: number, z: number, h = 0.78) { const b = M(0x8a5a36, 0.8); g.add(cyl(b, x, 0.05, z, 0.068, h, 0.062, 10), sph(M(0xa8744a, 0.8), x, 0.05 + h, z, 0.075, 0.045, 0.075)); for (const y of [0, 0.045]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.02, 6, 14), M(0xe8d8b0, 0.9)); t.rotation.x = Math.PI / 2; t.position.set(x, h - 0.15 + y, z); g.add(t); } }
/** garde-corps en corde autour d'un ponton ; gaps = [côté (-1 fond, 1 devant), milieu du passage] */
export function rails(g: THREE.Group, w: number, d: number, gaps: [number, number][] = []) {
  const side = (x0: number, z0: number, x1: number, z1: number, gap?: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0), P = (s: number) => new THREE.Vector3(x0 + ((x1 - x0) * s) / len, 0.7, z0 + ((z1 - z0) * s) / len);
    for (const [a, b] of gap === undefined ? [[0, len]] : [[0, gap - 1.05], [gap + 1.05, len]]) { if (b - a < 0.3) continue; const n = Math.max(1, Math.round((b - a) / 1.6)); for (let k = 0; k <= n; k++) { const p = P(a + ((b - a) * k) / n); poteau(g, p.x, p.z); if (k) { const q = P(a + ((b - a) * (k - 1)) / n); corde(g, q, p); q.y = p.y = 0.4; corde(g, q, p, 0.06, 0.018); } } }
  };
  const gp = (s: number) => gaps.find((q) => q[0] === s)?.[1], m = (s: number) => (gp(s) === undefined ? undefined : gp(s)! + w / 2), x = w / 2 - 0.1, z = d / 2 - 0.1;
  side(-x, -z, x, -z, m(-1)); side(-x, z, x, z, m(1)); side(-x, -z, -x, z); side(x, -z, x, z);
}
export function boardwalk2(len: number) {
  const g = new THREE.Group(); const p = planks(1.9, len); p.rotation.y = 0; p.position.z = len / 2; g.add(p);
  for (let z = 0.4; z < len; z += 1.8) for (const s of [-1, 1]) g.add(cyl(M(0x8a5a36, 0.9), s * 0.82, -1.7, z, 0.1, 1.75, 0.1, 10));
  const n = Math.max(1, Math.round(len / 1.6)); for (const s of [-1, 1]) for (let k = 0; k <= n; k++) { const z = (len * k) / n; poteau(g, s * 0.93, z, 0.72); if (k) corde(g, new THREE.Vector3(s * 0.93, 0.64, z - len / n), new THREE.Vector3(s * 0.93, 0.64, z)); }
  g.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

/** boutique : vraie devanture (enseigne, vitrines garnies, porte vitrée bien au centre, auvents, étal) */
export function shopFront() {
  const g = new THREE.Group();
  g.scale.setScalar(0.85);
  const wall = M(16773332, 0.85),
    wood = M(9067062, 0.7),
    woodL = M(12880982, 0.7),
    glass = M(0x346071, 0.32, { emissive: 0xffae57, emissiveIntensity: 0.13 }),
    F = 2.52;
  (g.add(rbox(M(13152400, 0.9), 0, 0, 0, 7.4, 0.25, 5.6, 0.1)),
    g.add(rbox(wall, 0, 0.25, 0, 6.8, 2.9, 5, 0.12)),
    g.add(roof(roofMat(0xc4694a, 'tuiles'), 6.8, 5, 1.7, 3.12, 0.4)),
    g.add(box(wood, 0, 0.7, F, 6.84, 0.9, 0.06)),
    g.add(box(woodL, 0, 1.17, F + 0.02, 6.84, 0.06, 0.08)));
  for (const sx of [-1, 1]) g.add(box(wood, sx * 3.38, 1.7, F + 0.02, 0.14, 2.9, 0.1));
  g.add(box(wood, 0, 1.3, F + 0.03, 1.5, 2.15, 0.08));
  for (const sx of [-1, 1])
    (g.add(box(glass, sx * 0.34, 1.35, F + 0.08, 0.56, 1.7, 0.02)), g.add(sph(M(15253584, 0.3, { metalness: 0.6 }), sx * 0.09, 1.25, F + 0.12, 0.05)));
  hingeDoor(g, { x0: -0.63, x1: -0.03, y0: 0.45, y1: 2.25, zMin: F + 0.065, zBack: F + 0.08, hinge: 'g' }); hingeDoor(g, { x0: 0.03, x1: 0.63, y0: 0.45, y1: 2.25, zMin: F + 0.065, zBack: F + 0.08, hinge: 'd' });   // porte vitrée double
  g.add(box(M(14203e3, 0.9), 0, 0.27, F + 0.55, 1.3, 0.03, 0.7));
  for (const sx of [-1, 1]) {
    const x = sx * 2.05;
    (g.add(box(wood, x, 1.85, F + 0.03, 1.9, 1.5, 0.08)),
      g.add(box(glass, x, 1.85, F + 0.08, 1.7, 1.3, 0.02)),
      g.add(box(woodL, x, 1.26, F + 0.25, 1.9, 0.09, 0.43)));
    g.add(rbox(M(0x835337), x, 1.29, F + 0.255, 1.78, 0.205, 0.39, 0.035));
    for (let k = 0; k < 7; k++) {
      let flower = flowerClump([0xffdb70, 0xff9666, 0xffecd4][k % 3], k);
      flower.position.set(x - 0.72 + 0.24 * k, 1.455, F + 0.27);
      flower.scale.multiplyScalar(0.78);
      g.add(flower);
    }
    g.add(box(woodL, x, 2.22, F + 0.115, 1.74, 0.048, 0.045));
    for (const q of [-1, 1]) g.add(box(woodL, x + q * 0.5, 2.36, F + 0.115, 0.045, 0.27, 0.045));
    for (let k = 0; k < 6; k++) {
      const a = box(M(k % 2 ? 0x438476 : 0xffe6be, 0.7), x - 0.83 + k * 0.33 + 0, 2.85, F + 0.45, 0.33, 0.05, 1);
      ((a.rotation.x = 0.4), g.add(a));
    }
    for (let k = 0; k < 6; k++) g.add(rbox(M(k % 2 ? 0x438476 : 0xffe6be), x - 0.83 + k * 0.33, 2.51, F + 0.917, 0.329, 0.184, 0.076, 0.036));
  }
  g.add(rbox(wood, 0, 3.05, F + 0.08, 2.9, 0.62, 0.12, 0.05));
  flancs(g, 3.455, 0, 5, 0.25, 2.9, [-1.2, 1.2], { timber: 0x8a5a36, shutter: 0x438476, flowers: [0xffdb70, 0xff9666, 0xffecd4], seed: 5, dos: { z: 2.555, w: 6.8, zs: [-2.1, 0, 2.1], peak: 1.7, logs: 1.05, ground: 1 } });
  const sg = sign('Boutique', 2.6);
  (sg.position.set(0, 3.36, F + 0.232), g.add(sg));
  for (const sx of [-1, 1])
    (g.add(cyl(M(3816e3, 0.5), sx * 0.95, 2.45, F + 0.2, 0.03, 0.3)),
      g.add(rbox(M(16773296, 0.3, { emissive: 16765040, emissiveIntensity: 0.7 }), sx * 0.95, 2.25, F + 0.2, 0.15, 0.2, 0.15, 0.03)));
  g.add(rbox(woodL, -2.3, 0.55, F + 1, 1.6, 0.12, 0.6, 0.04));
  for (const sx of [-0.7, 0.7]) g.add(box(wood, -2.3 + sx, 0.28, F + 1, 0.08, 0.56, 0.5));
  for (let k = 0; k < 7; k++) g.add(sph(M([16751226, 15223370, 16752704, 13163610][k % 4], 0.4), -2.9 + k * 0.2, 0.72, F + 1 + (k % 2) * 0.12 - 0.06, 0.1));
  for (let i = 0; i < 3; i++) {
    let basket = flowerClump([0xffc740, 0xf57785, 0xfef1c8][i], i);
    basket.position.set(2.07 + i * 0.23, 0.49, F + 0.62);
    g.add(basket);
  }
  g.add(rbox(wood, 2.3, 0.25, F + 0.62, 0.86, 0.27, 0.39, 0.045));
  for (const sx of [-1, 1]) {
    const x = sx * 1.05;
    (g.add(rbox(M(12085310, 0.8), x, 0.25, F + 0.35, 0.36, 0.34, 0.36, 0.05)),
      g.add(box(M(4861984, 0.9), x, 0.6, F + 0.35, 0.3, 0.02, 0.3)),
      g.add(flowerRow(x - 0.12, x + 0.12, 0.6, F + 0.35, 4, sx * 9 + 4, [16747188, 16765498, 16777215], 0.85)));
  }
  return g;
}

// --- ajouts reportés depuis le HTML (21/12) ---
export function wheel22() {
  let root = new THREE.Group(),
    rotor = new THREE.Group(),
    blue = M(0x235065),
    red = M(0xc85845),
    cream = M(0xffe6b3),
    gold = M(0xe4aa51),
    cars = [];
  root.add(rbox(blue, 0, 0, 0, 4.52, 0.23, 1.63, 0.085), rbox(gold, 0, 0.23, 0, 4.38, 0.06, 1.53, 0.04));
  for (let i of [-1, 1])
    for (let z of [-0.61, 0.61]) {
      let leg = box(blue, 0.55 * i, 1.57, z, 0.135, 2.88, 0.125);
      leg.rotation.z = i * 0.398;
      root.add(leg);
    }
  rotor.position.y = 2.91;
  root.add(rotor);
  for (let z of [-0.41, 0.41]) {
    let ring = new THREE.Mesh(new THREE.TorusGeometry(1.91, 0.068, 8, 56), red);
    ring.position.z = z;
    rotor.add(ring);
  }
  for (let i = 0; i < 10; i++) {
    let a = (i * Math.PI) / 5,
      x = 1.91 * Math.sin(a),
      y = 1.91 * Math.cos(a),
      pod = new THREE.Group(),
      m = M([0xb64238, 0x37868c, 0xebb446, 0x6478a1, 0x75a055][i % 5]);
    let spoke = box(cream, x / 2, y / 2, 0, 0.058, 1.91, 0.055);
    spoke.rotation.z = -a;
    rotor.add(spoke);
    pod.position.set(x, y, 0);
    pod.add(rbox(m, 0, -0.55, 0, 0.73, 0.265, 0.65, 0.082), rbox(cream, 0, -0.29, 0, 0.746, 0.055, 0.67, 0.06), rbox(m, 0, -0.042, 0, 0.77, 0.07, 0.7, 0.08));
    for (let sign of [-1, 1]) pod.add(box(blue, sign * 0.285, -0.13, 0, 0.035, 0.28, 0.05));
    rotor.add(pod);
    cars.push(pod);
  }
  rotor.add(sph(gold, 0, 0, 0, 0.28, 0.28, 0.62));
  (root as any).tick22 = (angle) => {
    rotor.rotation.z = angle;
    for (let p of cars) p.rotation.z = -angle;
  };
  (root as any).cars22 = cars;
  return root;
}

export function fete25(k) {
  let g = new THREE.Group(),
    rouge = M(0xca4938),
    vanille = M(0xffe6ad),
    or = M(0xf1ad37),
    noir = M(0x243b45),
    bleu = M(0x38857c);
  if (k === 'manege') {
    let rot = new THREE.Group();
    g.add(rot, cyl(bleu, 0, 0, 0, 1.31, 0.19), cyl(or, 0, 0.19, 0, 0.116, 1.98), cyl(rouge, 0, 2.1, 0, 1.42, 0.66, 0.07, 32), sph(or, 0, 2.81, 0, 0.115));
    (g as any).cars22 = [];
    for (let i = 0; i < 8; i++) {
      let t = (i * Math.PI) / 4,
        p = new THREE.Group();
      p.position.set(0.97 * Math.sin(t), 0.48, 0.97 * Math.cos(t));
      p.rotation.y = t;
      rot.add(p);
      p.add(
        cyl(or, 0, -0.31, 0, 0.027, 1.98),
        rbox(i % 2 ? rouge : bleu, 0, -0.19, 0, 0.51, 0.22, 0.52, 0.085),
        rbox(vanille, -0.23, -0.08, 0, 0.09, 0.38, 0.5, 0.04),
      );
      (g as any).cars22.push(p);
      rot.add(sph(vanille, 1.32 * Math.sin(t), 2.09, 1.32 * Math.cos(t), 0.093));
    }
    (g as any).tick22 = (t) => (rot.rotation.y = t * 1.6);
  } else if (k === 'pop') {
    g.add(rbox(rouge, 0, 0.28, 0, 1.37, 0.54, 0.73, 0.064), rbox(or, 0, 0.8, 0, 1.48, 0.07, 0.8, 0.03));
    for (let i = -4; i <= 4; i++) g.add(rbox(i % 2 ? rouge : vanille, i * 0.17, 1.64, 0, 0.17, 0.16, 0.99, 0.04));
    for (let i of [-1, 1]) {
      for (let j of [-1, 1]) g.add(cyl(or, i * 0.62, 0.84, j * 0.31, 0.027, 0.85));
      let w = cyl(noir, i * 0.5, 0, 0, 0.26, 0.115);
      w.rotation.x = Math.PI / 2;
      w.position.set(i * 0.5, 0.26, 0.32);
      g.add(w, sph(or, i * 0.5, 0.26, 0.44, 0.093, 0.093, 0.028));
    }
    g.add(rbox(M(0xceeaf1, 0.1, { transparent: true, opacity: 0.18 }), 0, 0.87, 0, 1.24, 0.72, 0.64, 0.04));
    for (let i = 0; i < 54; i++) g.add(sph(i % 3 ? vanille : or, 0.51 * Math.sin(i * 37), 0.92 + (0.19 * (i % 7)) / 7, 0.24 * Math.cos(i * 17), 0.068));
  } else {
    g.add(rbox(bleu, 0, 0, 0, 1.12, 1.92, 0.76, 0.09), rbox(noir, 0, 0.56, 0.39, 0.96, 1.19, 0.042, 0.024), rbox(noir, 0, 0.14, 0.39, 0.65, 0.24, 0.06, 0.02));
    for (let i = 0; i < 12; i++) {
      let x = (i % 4) * 0.212 - 0.316,
        y = 0.65 + Math.floor(i / 4) * 0.36;
      g.add(cyl([rouge, or, bleu][i % 3], x, y, 0.44, 0.074, 0.228), cyl(vanille, x, y + 0.226, 0.44, 0.073, 0.02), sph(or, x, y - 0.044, 0.44, 0.03));
    }
  }
  return g;
}

export function cuisine26() {
  let g = new THREE.Group(),
    d = M(0x293d44),
    c = M(0xfaf0cd),
    m = M(0xa5653e);
  g.add(
    rbox(M(0x588f83), 0, 0, 0, 1.76, 0.86, 0.81, 0.05),
    rbox(c, 0, 0.86, 0, 1.86, 0.095, 0.91, 0.032),
    rbox(d, -0.38, 0.13, 0.42, 0.76, 0.49, 0.05, 0.024),
    box(m, -0.38, 0.56, 0.47, 0.56, 0.045, 0.055),
  );
  for (let i of [-1, 1]) {
    g.add(rbox(m, 0.43, 0.406 + i * 0.17, 0.424, 0.671, 0.307, 0.054, 0.022), sph(c, 0.43, 0.56 + i * 0.17, 0.466, 0.042));
    for (let k of [-1, 1]) g.add(cyl(d, -0.38 + i * 0.204, 0.957, k * 0.19, 0.156, 0.023));
  }
  g.add(cyl(M(0xcf4e38), -0.57, 0.98, 0.18, 0.165, 0.2, 0.18), cyl(c, -0.57, 1.18, 0.18, 0.19, 0.04), sph(d, -0.57, 1.243, 0.18, 0.05));
  return g;
}

export function clot26(rope) {
  let g = new THREE.Group(),
    m = M(0x995834),
    c = M(0xe4ae6c);
  for (let x of rope ? [-0.82, 0.82] : [-0.85, -0.51, -0.17, 0.17, 0.51, 0.85]) {
    let h = rope ? 0.89 : 0.64 + 0.04 * Math.cos(x * 7);
    g.add(cyl(m, x, 0, 0, 0.11, h, 0.106, 12), cyl(c, x, h, 0, 0.106, 0.019, 0.106, 12));
  }
  if (rope)
    for (let y of [0.39, 0.73])
      g.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3([new THREE.Vector3(-0.82, y, 0), new THREE.Vector3(0, y - 0.145, 0), new THREE.Vector3(0.82, y, 0)]),
            14,
            0.025,
            7,
            false,
          ),
          M(0x48392f),
        ),
      );
  else g.add(box(m, 0, 0.36, -0.09, 1.99, 0.115, 0.118));
  return g;
}

export function maison26(g, tier, color, style = 3, hab?: LookMaison) {
  if (hab) style = hab.mur;
  let home = new THREE.Group(),
    wood = M(hab?.bois ?? 0x533428),
    trim = M(hab?.lisere ?? 0xf8dfb0),
    wall = wallMat(['briques', 'bois', 'pierre', 'crepi'][style % 4], hab?.teinte ?? [0xe4ae88, 0xe7bd91, 0xdecdb3, 0xffe8b7][style % 4], 2.4, 2),
    light = VITRE,
    iron = M(0x393435),
    stone = wallMat('pierre', 0xb29273, 2, 0.48),
    slate = hab ? new THREE.Color(hab.toit) : new THREE.Color(color).lerp(new THREE.Color(tier ? 0x974530 : 0x327965), 0.32),
    roof = M(slate.getHex()),
    gold = M(0xd79c4f);
  let front = 1.16,
    base = tier ? 2.45 : 1.86,
    peak = tier ? 1.39 : (hab?.pignon ?? 1.04),
    half = tier === 2 ? 0.865 : tier ? 1.08 : 1.34;
  const box_ = (m, x, y, z, w, h, d) => {
    let b = box(m, x, y, z, w, h, d);
    home.add(b);
    b.castShadow = b.receiveShadow = true;
    return b;
  };
  function arch(x, y, z, w, h, m) {
    let p = new THREE.Shape();
    p.moveTo(-w, 0);
    p.lineTo(w, 0);
    p.lineTo(w, h);
    p.absarc(0, h, w, 0, Math.PI, false);
    p.closePath();
    let b = new THREE.Mesh(new THREE.ExtrudeGeometry(p, { depth: 0.04, bevelThickness: 0.012, bevelSize: 0.014, bevelSegments: 2, curveSegments: 18 }), m);
    b.position.set(x, y, z);
    home.add(b);
  }
  function window26(x, y, z, w) {
    arch(x, y, z, w + 0.055, w * 1.42, wood);
    arch(x, y + 0.046, z + 0.055, w, w * 1.42 - 0.046, light);
    box_(wood, x, y + w * 1.2, z + 0.112, 0.036, w * 2.39, 0.035);
    box_(wood, x, y + w * 1.37, z + 0.11, w * 2, 0.035, 0.042);
    box_(wood, x, y, z + 0.08, w * 2 + 0.19, 0.065, 0.16);
  }
  let silhouette = new THREE.Shape();
  silhouette.moveTo(-half, 0);
  silhouette.lineTo(half, 0);
  silhouette.lineTo(half, base);
  silhouette.lineTo(0, base + peak);
  silhouette.lineTo(-half, base);
  silhouette.closePath();
  let core = new THREE.Mesh(new THREE.ExtrudeGeometry(silhouette, { depth: 2.27, bevelThickness: 0.02, bevelSize: 0.024, bevelSegments: 2 }), wall);
  core.position.z = -1.11;
  home.add(core);
  box_(stone, 0, 0.16, 0, 2 * half + 0.07, 0.32, 2.38);
  let vertices = [],
    indices = [],
    tones = [];
  function shingle(d, x0, x1, z0, z1, tint) {
    let m = vertices.length / 3,
      shade = slate.clone().multiplyScalar(tint);
    for (let row = 0; row <= 5; row++)
      for (let col = 0; col <= 8; col++) {
        let q = col / 8,
          t = Math.min(4, row) / 4,
          round = Math.sin(Math.PI * q),
          u = x0 + (x1 - x0) * t + round * 0.063 * t * t;
        let y = base + peak + 0.119 - (peak * u) / half + 0.055 * t + 0.021 * round + 0.054 * (u / half) ** 4 - (row === 5 ? 0.103 : 0);
        let v = (0.69 + 0.38 * round + 0.17 * t) * (row === 5 ? 0.48 : row === 4 ? 1.09 : 1);
        vertices.push(d * u, y, z0 + (z1 - z0) * q);
        tones.push(shade.r * v, shade.g * v, shade.b * v);
        let i = m + row * 9 + col;
        if (row && col) indices.push(i - 10, i - 1, i, i - 10, i, i - 9);
      }
  }
  let slope = Math.atan(peak / half),
    len = Math.hypot(half, peak) + (tier === 2 ? 0.07 : 0.24);
  for (let d of [-1, 1]) {
    let a = -d * slope;
    function tile(mat, L, y, z, w, h, depth) {
      let b = box_(mat, d * L * Math.cos(slope) + d * y * Math.sin(slope), base + peak - L * Math.sin(slope) + y * Math.cos(slope), z, w, h, depth);
      b.rotation.z = a;
    }
    tile(wood, len / 2, 0.016, 0, len, 0.143, 2.74);
    tile(roof, len / 2, 0.075, 0, len, 0.109, 2.815);
    let edgeX = half + (tier === 2 ? 0.014 : 0.193);
    box_(wood, d * (edgeX - 0.022), base - (peak * (edgeX - half)) / half + 0.045, 0, 0.108, 0.27, 2.826);
    let rows = tier ? 8 : 7;
    for (let k = 0; k < rows; k++) {
      let width = (half + (tier === 2 ? 0.014 : 0.193)) / rows;
      for (let col = 0; col < 9; col++)
        shingle(d, k * width, (k + 1) * width, -1.435 + col * 0.32, -1.115 + col * 0.32, 0.94 + 0.09 * Math.sin(col * 47 + k * 21));
    }
    for (let k = 0; k < 12; k++) {
      let at = (q) =>
        new THREE.Vector3(
          d * q * (half + (tier === 2 ? 0.025 : 0.23)),
          base + peak + 0.114 - peak * q * (1 + (tier === 2 ? 0.025 : 0.23) / half) + 0.065 * q ** 4,
          1.421,
        );
      let start = at(k / 12),
        end = at((k + 1) / 12),
        m = start.clone().lerp(end, 0.5);
      let trimPiece = box_(tier ? wood : trim, m.x, m.y, m.z, start.distanceTo(end) + 0.019, 0.143, 0.112);
      trimPiece.rotation.z = Math.atan2(end.y - start.y, end.x - start.x);
    }
    if (d === 1) box_(wood, 0, base + peak + 0.073, 0, 0.179, 0.148, 2.97);
    if (!tier) {
      window26(d * 0.897, 0.76, 1.224, 0.156);
      for (let y of [0.39, 0.69, 1.48]) home.add(rbox(stone, d * 1.274, y, 1.16, 0.22, 0.21, 0.17, 0.043));
    } else {
      box_(wood, d * (tier === 2 ? 0.819 : 0.883), 1.26, 1.205, 0.112, 2.45, 0.113);
      box_(wood, d * (tier === 2 ? 0.46 : 0.58), 2.94, 1.205, 0.086, 0.78, 0.093);
      box_(wood, d * 0.726, 2.13, 1.21, 0.067, 0.65, 0.085).rotation.z = -d * 0.48;
      if (tier === 1) {
        box_(wall, d * 1.295, 1.1, 0.02, 0.57, 2.2, 1.95);
        box_(wood, d * 1.55, 1.13, 1.012, 0.084, 2.24, 0.088);
        for (let k of [-1, 1]) box_(wood, d * 1.286, 1.69, 1.03, 0.069, 0.936, 0.076).rotation.z = k * 0.49;
        for (let y of [0.24, 1.25, 2.12]) box_(wood, d * 1.29, y, 1.03, 0.58, 0.087, 0.09);
        window26(d * 1.282, 0.5, 1.06, 0.144);
        box_(roof, d * 1.313, 2.38, 0, 0.86, 0.154, 2.36).rotation.z = -d * 0.54;
      } else {
        let x = d * 1.395;
        box_(wall, d * 1.11, 1.07, 0.27, 0.54, 2.14, 1.03);
        box_(wood, d * 1.11, 2.18, 0.27, 0.56, 0.11, 1.07);
        home.add(cyl(M(0xe4cfae), x, 0, 0.49, 0.411, 3.09, 0.411, 24), cyl(wood, x, 3, 0.49, 0.434, 0.14, 0.444, 24));
        for (let i = 0; i < 7; i++)
          home.add(
            cyl(
              M(
                slate
                  .clone()
                  .multiplyScalar(0.78 + i * 0.047)
                  .getHex(),
              ),
              x,
              3.13 + 0.157 * i,
              0.49,
              0.487 - 0.065 * i,
              0.162,
              0.384 - 0.06 * i,
              24,
            ),
          );
        home.add(sph(gold, x, 4.29, 0.49, 0.065));
        for (let y of [0.57, 1.96]) window26(x, y, 0.91, 0.151);
        for (let y of [0.22, 1.58, 2.91]) home.add(cyl(trim, x, y, 0.49, 0.428, 0.087, 0.428, 24));
      }
    }
    let x = d * 0.627;
    box_(iron, x, 1.31, 1.29, 0.142, 0.296, 0.147);
    box_(light, x, 1.31, 1.316, 0.108, 0.223, 0.171);
    home.add(cyl(iron, x, 1.46, 1.31, 0.148, 0.115, 0.019, 6));
  }
  let geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertices), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tones), 3));
  geo.computeVertexNormals();
  let top = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.83 }));
  top.castShadow = top.receiveShadow = true;
  home.add(top);
  let ridge = cyl(roof, 0, 0, 0, 0.094, 2.93, 0.094, 14);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(0, base + peak + 0.136, 0);
  home.add(ridge);
  if (tier) for (let y of [1.89, 2.5]) box_(wood, 0, y, 1.21, tier === 2 ? 1.73 : 1.94, 0.101, 0.116);
  if (!hab || hab.lucarne === 'arc') window26(0, tier ? 2.64 : 1.888, 1.202, tier ? 0.287 : 0.201);
  else lucarne(home, hab.lucarne, 1.5 + 0.56 * peak, 1.2, wood, light);
  box_(wallMat('briques', 0xa35f48, 0.4, 0.92), 0.56, base + peak - 0.34, -0.52, 0.343, 1.22, 0.387);
  box_(trim, 0.56, base + peak + 0.239, -0.52, 0.407, 0.096, 0.43);
  box_(wood, 0.56, base + peak + 0.29, -0.52, 0.282, 0.024, 0.293);
  for (let d of [-1, 1]) {
    let x = d * (tier === 2 ? 1.395 : tier ? 1.28 : 0.974),
      y = tier === 2 ? 0.49 : tier ? 0.448 : 0.67,
      z = tier === 2 ? 1.069 : tier ? 1.206 : 1.381;
    home.add(rbox(M(0x9d573c), x, y - 0.16, z, 0.592, 0.171, 0.221, 0.039), rbox(M(0xc87a54), x, y - 0.038, z, 0.637, 0.053, 0.249, 0.018));
    for (let i = 0; i < 5; i++) {
      let flower = flowerClump((hab?.fleurs ?? [0xffae51, 0xff796f, 0xfff1bf, 0xe55556, 0xffd185])[i % (hab?.fleurs.length ?? 5)], i + 4, ['tulipe', 'cosmos', 'rose'][i % 3]);
      flower.scale.multiplyScalar(0.32);
      flower.position.set(x + (i - 2) * 0.111, y, z + 0.03 * Math.sin(i));
      home.add(flower);
    }
    let shrub = natureBush(42 + d);
    shrub.scale.multiplyScalar(0.53);
    shrub.position.set(d * (tier ? 1.27 : 1.1), 0.027, 1.38);
    home.add(shrub);
  }
  if (!tier)
    for (let k = 0; k < 11; k++) {
      let a = (Math.PI * (k + 0.5)) / 11;
      let wedge = rbox(M([0xad8a68, 0x92755c, 0xc0a27d][k % 3]), 0.552 * Math.cos(a), 1.167 + 0.552 * Math.sin(a) - 0.075, 1.244, 0.143, 0.157, 0.148, 0.029);
      wedge.rotation.z = a;
      home.add(wedge);
    }
  arch(0, 0.154, 1.209, 0.495, 1.013, wood);
  arch(0, 0.183, 1.27, 0.421, 0.988, M(hab?.porte ?? (tier === 2 ? 0x435369 : tier ? 0x855234 : 0xc67635)));
  for (let k = -3; k <= 3; k++) {
    let x = k * 0.113,
      h = 0.973 + Math.sqrt(0.42 ** 2 - x * x);
    box_(wood, x, 0.19 + h / 2, 1.333, 0.009, h, 0.012);
  }
  for (let y of [0.442, 1.147]) {
    box_(iron, 0.265, y, 1.36, 0.294, 0.044, 0.036);
    home.add(sph(iron, 0.12, y, 1.363, 0.045, 0.045, 0.023));
  }
  if (!hab) {
  let wreath = new THREE.Mesh(new THREE.TorusGeometry(0.137, 0.031, 7, 24), M(0x41633b));
  wreath.position.set(0, 1.115, 1.398);
  home.add(wreath);
  for (let i = 0; i < 12; i++) {
    let a = (i * Math.PI) / 6;
    home.add(sph(M([0xd84337, 0xfadd99, 0x7d9e45][i % 3]), 0.135 * Math.cos(a), 1.115 + 0.135 * Math.sin(a), 1.424, 0.031, 0.034, 0.024));
  }
  }
  home.add(sph(gold, -0.295, 0.823, 1.376, 0.057));
  flancs(home, 1.355, 0.02, 2.2, 0.1, tier ? 2.3 : 1.72, tier ? [] : [0], { dos: { z: 1.135, w: 2 * half, zs: [0], peak, logs: 0.5, ground: 0 }, cotes: !tier, timber: hab?.bois ?? 0x6d4632, shutter: hab?.volets ?? [0x5b8f86, 0xb0563f, 0x5d7fa8, 0x7d9a52][style % 4], k: 0.74, flowers: hab?.fleurs ?? [0xffae51, 0xff796f, 0xfff1bf, 0xe55556], seed: 2 + (style % 4) });
  for (let k = 0; k < 2; k++) home.add(rbox(stone, 0, k * 0.105, 1.388 - k * 0.09, 1.305 - k * 0.14, 0.111, 0.49, 0.04));
  hingeDoor(home, { x0: -0.43, x1: 0.43, y0: 0.17, y1: 1.62, zMin: 1.25, zBack: 1.264, hinge: 'd' });   // charnières à droite
  if (hab) hab.details(home);
  return home;
}
// 22/12 — meubles refaits (meubles3d.ts) : appliqué ici, après tous les ajouts au catalogue
for (const o of OBJECTS) if (MEUBLES[o.id]) o.make = MEUBLES[o.id];
for (const [id, name, price, make, icon, w, h, where] of MEUBLES_NOUVEAUX) OBJECTS.push(D(id, name, icon ?? '🪴', price, w ?? 1, h ?? 1, make, where ?? 'in'));
// objets de jardin refaits (22/12) : le nouveau modèle remplace l'ancien, l'id, le prix et la taille ne changent pas
import { JARDIN } from './jardin3d';
import { LOISIRS } from './loisirs3d';
for (const o of OBJECTS) { const f = JARDIN[o.id] ?? LOISIRS[o.id]; if (f) o.make = (() => { const m = f(); return m.userData.bord ? m : fitCells(m, o.w, o.h); }) as any; }
// plats cuisinés en vraie 3D (branché ici, et pas dans props.ts, pour éviter un import en boucle au démarrage)
import { platMesh } from './plats3d';
(WORLD_MAKE as any).plat = platMesh;
// 22/12, étape 8.8 : tapis refaits et nouveaux tapis
import { TAPIS, TAPIS_NOUVEAUX } from './tapis3d';
for (const o of OBJECTS) if (TAPIS[o.id]) o.make = TAPIS[o.id];
for (const [id, name, price, make, w, h] of TAPIS_NOUVEAUX) OBJECTS.push(D(id, name, '🧶', price, w, h, make, 'in'));
