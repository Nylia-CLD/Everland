// Objets de jardin (22/12) : nains, flamants, fontaines, panneaux, brouette, boîte aux lettres, feux, barbecues…
// Chaque entrée de JARDIN remplace le modèle de l'objet du même id dans deco.ts. Avant de l'objet = +z, posé sur y = 0.
import * as THREE from 'three';
import { M, bakeStatic, box, cyl, rbox } from './props';
import { flowerClump, natureBush, natureRock } from './nature';
import { rondin } from './camping3d';
import { H, W, cell, heightAt, idx, isWater, toWorld } from './map';

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const jit = (n: number) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
const ombre = <T extends THREE.Mesh>(o: T) => { o.castShadow = true; o.receiveShadow = true; return o; };
const BOULE = new THREE.SphereGeometry(1, 28, 20);
/** ellipsoïde bien lisse */
export function E(m: THREE.Material, x: number, y: number, z: number, a: number, b = a, c = a) { const o = ombre(new THREE.Mesh(BOULE, m)); o.position.set(x, y, z); o.scale.set(a, b, c); return o; }
/** pièce tournée : liste de [rayon, hauteur] */
export function tour(m: THREE.Material, pts: [number, number][], seg = 32, lisse = 0) { let p = pts.map(([r, y]) => new THREE.Vector2(r, y)); if (lisse) p = new THREE.SplineCurve(p).getPoints(lisse).map((q) => (q.x < 0 && (q.x = 0), q)); return ombre(new THREE.Mesh(new THREE.LatheGeometry(p, seg), m)); }
/** anneau couché (axe y), debout de face (axe z) ou de profil (axe x) */
export function anneau(m: THREE.Material, x: number, y: number, z: number, R: number, r: number, axe: 'x' | 'y' | 'z' = 'y', arc = Math.PI * 2) {
  const o = ombre(new THREE.Mesh(new THREE.TorusGeometry(R, r, 10, Math.max(12, Math.round(40 * arc / 6.28))), m)); if (axe === 'y') o.rotation.x = Math.PI / 2; if (axe === 'x') o.rotation.y = Math.PI / 2; o.position.set(x, y, z); return o;
}
/** tige courbe dont l'épaisseur change le long du trajet (cou, bonnet, manche, fer forgé…) */
export function tige(m: THREE.Material, pts: THREE.Vector3[], r: number | ((t: number) => number), seg = 24, rad = 12, plat = 1) {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, seg, 1, rad, false), p = g.attributes.position as THREE.BufferAttribute, q = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const o = c.getPointAt(i / seg), k = typeof r === 'number' ? r : r(i / seg); for (let j = 0; j <= rad; j++) { const n = i * (rad + 1) + j; q.fromBufferAttribute(p, n).sub(o).multiplyScalar(k); q.y *= plat; q.add(o); p.setXYZ(n, q.x, q.y, q.z); } }
  return ombre(new THREE.Mesh(g, m));
}
/** forme plate découpée puis épaissie, tournée vers +z */
export function decoupe(m: THREE.Material, s: THREE.Shape, ep: number, biseau = 0.01) { const g = new THREE.ExtrudeGeometry(s, { depth: ep, bevelEnabled: biseau > 0, bevelSize: biseau, bevelThickness: biseau, bevelSegments: 2, curveSegments: 14 }); return ombre(new THREE.Mesh(g, m)); }
export const pose = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, k = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (k !== 1) o.scale.multiplyScalar(k); return o; };
export const fini = (g: THREE.Group) => bakeStatic(g) as THREE.Group;
const fleur = (sp: string, col: number, x: number, y: number, z: number, k: number, n: number) => { const f = flowerClump(col, n, sp); f.scale.multiplyScalar(k * 0.62); f.position.set(x, y, z); f.rotation.y = n * 1.9; return f; };

/** panneau dessiné (texte, carte, affiches) : une seule texture par dessin */
const DESSINS = new Map<string, THREE.Material>();
export function dessin(cle: string, w: number, h: number, f: (x: CanvasRenderingContext2D) => void, extra: any = {}) {
  let m = DESSINS.get(cle);
  if (!m) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, ...extra }); if (extra.emissive) (m as any).emissiveMap = t; DESSINS.set(cle, m); }
  return m;
}
export function plaque(m: THREE.Material, w: number, h: number, x: number, y: number, z: number, ry = 0) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; return o; }

const BOIS = [0x9a673f, 0xa87349, 0x8d5c38, 0xb07d52];
/** planche avec un ton un peu différent des voisines */
export const planche = (n: number, x: number, y: number, z: number, w: number, h: number, d: number, tons = BOIS, r = 0.02) => rbox(M(tons[Math.floor(jit(n) * tons.length)], 0.82), x, y, z, w, h, d, Math.min(r, w / 3, d / 3));

// ---------- nains de jardin ----------
type Nain = { bonnet: number; veste: number; pantalon: number; barbe: number; objet: 'lanterne' | 'pousse' | 'citrouille' | 'canne' | 'champignon' | 'pelle' };
function nain(o: Nain) {
  const g = new THREE.Group(), peau = M(0xf6c39c, 0.7), rose = M(0xee9a83, 0.75), cuir = M(0x5b3a27, 0.6), or = M(0xe9b949, 0.4), ve = M(o.veste, 0.8), pa = M(o.pantalon, 0.85), bo = M(o.bonnet, 0.8), ba = M(o.barbe, 0.9), noir = M(0x2c2220, 0.55);
  const bord = new THREE.Color(o.bonnet).multiplyScalar(0.78).getHex();
  g.add(tour(M(0xa7a294, 0.9), [[0, 0], [0.27, 0], [0.285, 0.02], [0.27, 0.045], [0, 0.05]]), tour(M(0x7fae55, 0.9), [[0.25, 0.045], [0.22, 0.062], [0, 0.066]]));
  for (const s of [-1, 1]) {
    g.add(E(cuir, s * 0.092, 0.1, 0.05, 0.078, 0.055, 0.115), cyl(cuir, s * 0.09, 0.1, 0, 0.066, 0.085, 0.072, 20), anneau(M(0x7a5237, 0.7), s * 0.09, 0.185, 0, 0.066, 0.016), tour(pa, [[0.07, 0.18], [0.09, 0.22], [0.088, 0.3]], 20).translateX(s * 0.085));
  }
  g.add(tour(ve, [[0, 0.2], [0.15, 0.205], [0.19, 0.235], [0.202, 0.3], [0.19, 0.38], [0.155, 0.46], [0.1, 0.52], [0, 0.54]]), anneau(M(bord, 0.8), 0, 0.225, 0, 0.18, 0.02));
  g.add(tour(cuir, [[0.198, 0.315], [0.21, 0.32], [0.208, 0.36], [0.196, 0.366]]), rbox(or, 0, 0.312, 0.203, 0.07, 0.05, 0.02, 0.012), rbox(cuir, 0, 0.324, 0.213, 0.036, 0.026, 0.012, 0.005));
  // bras : le gauche tient l'objet, le droit salue ou s'appuie sur la hanche
  g.add(tige(ve, [V(-0.13, 0.46, 0), V(-0.225, 0.41, 0.03), V(-0.235, 0.35, 0.13)], (t) => 0.055 + t * 0.008), anneau(M(bord, 0.8), -0.236, 0.352, 0.128, 0.05, 0.015, 'z'), E(peau, -0.236, 0.345, 0.17, 0.047, 0.045, 0.047));
  g.add(tige(ve, [V(0.13, 0.46, 0), V(0.245, 0.45, 0.02), V(0.3, 0.55, 0.04)], (t) => 0.055 + t * 0.008), pose(anneau(M(bord, 0.8), 0, 0, 0, 0.05, 0.016), 0.301, 0.553, 0.04, Math.PI / 2, -0.35), E(ve, 0.299, 0.548, 0.04, 0.056, 0.02, 0.056), E(peau, 0.312, 0.6, 0.045, 0.045, 0.055, 0.04)); for (let k = 0; k < 3; k++) g.add(E(peau, 0.29 + k * 0.025, 0.645 - Math.abs(k - 1) * 0.008, 0.045, 0.013, 0.026, 0.014)); g.add(E(peau, 0.268, 0.61, 0.055, 0.025, 0.014, 0.014));
  // tête, joues, nez, yeux, sourcils
  g.add(E(peau, 0, 0.6, 0.01, 0.135, 0.125, 0.128)); for (const s of [-1, 1]) g.add(E(peau, s * 0.135, 0.605, -0.005, 0.026, 0.038, 0.02), E(rose, s * 0.08, 0.578, 0.099, 0.032, 0.024, 0.018), E(noir, s * 0.05, 0.622, 0.124, 0.015, 0.021, 0.01), E(M(0xffffff, 0.4), s * 0.05 + 0.005, 0.63, 0.133, 0.005, 0.006, 0.004), pose(E(ba, 0, 0, 0, 0.034, 0.012, 0.014), s * 0.052, 0.658, 0.122, 0, 0, s * -0.22));
  g.add(E(rose, 0, 0.592, 0.142, 0.036, 0.032, 0.034));
  // barbe en grosses mèches qui se recouvrent, moustache
  for (const [x, y, z, a, b, c, r] of [[0, 0.46, 0.125, 0.075, 0.12, 0.05, 0], [-0.062, 0.49, 0.108, 0.058, 0.1, 0.046, -0.3], [0.062, 0.49, 0.108, 0.058, 0.1, 0.046, 0.3], [-0.107, 0.54, 0.068, 0.04, 0.075, 0.045, -0.25], [0.107, 0.54, 0.068, 0.04, 0.075, 0.045, 0.25], [0, 0.375, 0.13, 0.036, 0.05, 0.03, 0.12]] as number[][]) g.add(pose(E(ba, 0, 0, 0, a, b, c), x, y, z, 0.1, 0, r));
  for (const s of [-1, 1]) g.add(tige(ba, [V(0, 0.566, 0.142), V(s * 0.055, 0.558, 0.142), V(s * 0.105, 0.578, 0.11)], (t) => 0.026 * (1 - t * 0.75), 14, 10));
  // bonnet plié avec bourrelet et pompon
  g.add(anneau(M(bord, 0.85), 0, 0.682, 0, 0.128, 0.03), tige(bo, [V(0, 0.675, 0), V(0, 0.79, -0.005), V(-0.02, 0.91, -0.03), V(-0.1, 0.985, -0.06), V(-0.165, 0.935, -0.07)], (t) => 0.138 * Math.pow(1 - t, 0.82) + 0.012, 30, 24), E(M(0xfff3dc, 0.95), -0.172, 0.915, -0.07, 0.036));
  const m = new THREE.Group(); m.position.set(-0.236, 0.345, 0.2);
  if (o.objet === 'lanterne') { const fer = M(0x3a3431, 0.5); m.add(anneau(fer, 0, -0.03, 0, 0.032, 0.007, 'z'), tour(fer, [[0, -0.05], [0.03, -0.062], [0.052, -0.09], [0.052, -0.098]], 6), tour(fer, [[0.052, -0.19], [0.056, -0.2], [0.05, -0.215], [0, -0.216]], 6)); const l = tour(new THREE.MeshStandardMaterial({ color: 0xffdf8e, emissive: 0xffb648, emissiveIntensity: 0.55, roughness: 0.5 }), [[0.04, -0.19], [0.046, -0.15], [0.04, -0.1]], 16); m.add(l); }
  else if (o.objet === 'pousse') { m.add(tour(M(0xc8703f, 0.8), [[0, -0.05], [0.045, -0.05], [0.06, 0.03], [0.07, 0.03], [0.07, 0.052], [0.055, 0.052]]), tour(M(0x5a3d28, 0.95), [[0.056, 0.04], [0, 0.046]]), tige(M(0x5f9e3f, 0.7), [V(0, 0.04, 0), V(0.006, 0.1, 0), V(0, 0.14, 0)], 0.008, 8, 6)); for (const s of [-1, 1]) m.add(pose(E(M(0x74b84b, 0.65), 0, 0, 0, 0.045, 0.01, 0.024), s * 0.038, 0.142, 0, 0, 0, s * 0.45)); }
  else if (o.objet === 'citrouille') { for (let k = 0; k < 8; k++) { const a = k * 0.785; m.add(pose(E(M(k % 2 ? 0xee8a2c : 0xf59a3a, 0.65), 0, 0, 0, 0.042, 0.06, 0.03), 0.034 * Math.cos(a), 0, 0.034 * Math.sin(a) + 0.02, 0, -a, 0)); } m.add(tige(M(0x6c8a3a, 0.8), [V(0, 0.05, 0.02), V(0.004, 0.08, 0.02), V(0.022, 0.1, 0.02)], 0.01, 8, 7)); }
  else if (o.objet === 'canne') { m.add(tige(M(0xa8713f, 0.7), [V(0.01, -0.13, -0.05), V(0, 0.02, -0.01), V(-0.02, 0.4, 0.1)], (t) => 0.013 * (1 - t * 0.6), 14, 8), tige(M(0xf3efe4, 0.6), [V(-0.02, 0.4, 0.1), V(-0.024, 0.2, 0.17), V(-0.024, 0.03, 0.17)], 0.0035, 10, 5), pose(E(M(0x4f9ccf, 0.4), 0, 0, 0, 0.022, 0.045, 0.012), -0.024, 0, 0.17), pose(tour(M(0x4f9ccf, 0.4), [[0, 0], [0.024, 0.03], [0, 0.024]], 10), -0.024, -0.062, 0.17)); }
  else if (o.objet === 'champignon') { m.add(tour(M(0xfaeed8, 0.8), [[0, -0.07], [0.034, -0.065], [0.024, 0], [0.026, 0.03]]), tour(M(0xd8473d, 0.6), [[0.026, 0.02], [0.085, 0.014], [0.088, 0.03], [0.065, 0.075], [0, 0.098]])); for (let k = 0; k < 6; k++) m.add(E(M(0xfff6e6, 0.7), 0.055 * Math.cos(k * 1.05), 0.076, 0.055 * Math.sin(k * 1.05), 0.013, 0.008, 0.013)); }
  else m.add(cyl(M(0xa8713f, 0.7), 0, -0.2, 0, 0.013, 0.42, 0.013, 10), tige(M(0xa8713f, 0.7), [V(-0.045, 0.225, 0), V(0, 0.235, 0), V(0.045, 0.225, 0)], 0.014, 8, 8), pose(tour(M(0xb9c3c9, 0.35, { metalness: 0.55 }), [[0.024, 0.03], [0.058, 0], [0.058, -0.07], [0.03, -0.12], [0, -0.135]], 20), 0, -0.19, 0).rotateY(0)), m.children[m.children.length - 1].scale.set(1, 0.85, 0.3);
  g.add(m); return fini(g);
}
const NAINS: Record<string, Nain> = {
  rouge: { bonnet: 0xd5473f, veste: 0x3f7fae, pantalon: 0x6e5a46, barbe: 0xfbf6ec, objet: 'lanterne' }, vert: { bonnet: 0x5aa14a, veste: 0xd79a45, pantalon: 0x5c4a3a, barbe: 0xd98a4a, objet: 'pousse' },
  orange: { bonnet: 0xf08c35, veste: 0x5d8a4c, pantalon: 0x74503a, barbe: 0xe9e1d2, objet: 'citrouille' }, bleu: { bonnet: 0x3f78c0, veste: 0xd9644c, pantalon: 0x4a5568, barbe: 0xfbf6ec, objet: 'canne' },
  violet: { bonnet: 0x8a5cb8, veste: 0x4c9a94, pantalon: 0x57486a, barbe: 0xcfc6d6, objet: 'champignon' }, brun: { bonnet: 0x9b6a42, veste: 0xb8433c, pantalon: 0x54606a, barbe: 0x7d5237, objet: 'pelle' },
};

// ---------- flamant ----------
function flamant(c: number, fonce: number, clair: number) {
  const g = new THREE.Group(), co = M(c, 0.75), fo = M(fonce, 0.75), cl = M(clair, 0.8), patte = M(0xe58a86, 0.7), noir = M(0x2b2526, 0.5);
  g.add(tour(M(0xb9b3a4, 0.9), [[0, 0], [0.24, 0], [0.25, 0.018], [0.235, 0.04], [0, 0.046]]), tour(M(0x86b75a, 0.9), [[0.22, 0.04], [0.19, 0.058], [0, 0.062]]));
  g.add(tige(patte, [V(0.045, 0.05, 0), V(0.047, 0.3, 0.012), V(0.045, 0.6, -0.02)], (t) => 0.015 + 0.012 * Math.exp(-Math.pow((t - 0.45) * 12, 2)), 20, 10), tige(patte, [V(-0.05, 0.6, -0.02), V(-0.055, 0.42, 0.075), V(-0.055, 0.36, 0.09)], 0.016, 12, 10), E(patte, -0.055, 0.355, 0.092, 0.026), tige(patte, [V(-0.055, 0.355, 0.092), V(-0.045, 0.37, -0.05), V(-0.03, 0.335, -0.13)], 0.014, 12, 10));
  for (const a of [-0.5, 0, 0.5]) g.add(pose(E(patte, 0, 0, 0.045, 0.014, 0.01, 0.05), 0.045, 0.07, 0, 0, a));
  // corps en goutte, ailes de plumes, queue
  g.add(tige(co, [V(0, 0.71, 0.21), V(0, 0.69, 0.09), V(0, 0.69, -0.08), V(0, 0.74, -0.25)], (t) => 0.185 * Math.pow(Math.sin(Math.PI * Math.min(0.985, 0.2 + t * 0.79)), 0.75) + 0.004, 28, 24), E(co, 0, 0.71, 0.16, 0.142, 0.142, 0.12));
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let k = 0; k < 5 - r; k++) g.add(pose(E([cl, co, fo][r], 0, 0, 0, 0.016, 0.052, 0.1 - r * 0.004), s * (0.164 - r * 0.012), 0.745 - k * 0.026 + r * 0.012, 0.06 - r * 0.095 - k * 0.022, -0.28 - k * 0.06, s * 0.12, s * -0.14));
  for (let k = -2; k <= 2; k++) g.add(pose(E(k % 2 ? fo : co, 0, 0, 0, 0.026, 0.02, 0.085), k * 0.028, 0.765 - Math.abs(k) * 0.01, -0.27, 0.5, k * 0.2, 0));
  g.add(tige(co, [V(0, 0.72, 0.19), V(0, 0.82, 0.275), V(0, 0.95, 0.24), V(0, 1.05, 0.155), V(0, 1.17, 0.15), V(0, 1.235, 0.215)], (t) => 0.085 * (1 - t) * (1 - t) + 0.038, 40, 16), E(co, 0, 1.232, 0.235, 0.064, 0.062, 0.076));
  g.add(tige(M(0xfbe7dc, 0.6), [V(0, 1.232, 0.285), V(0, 1.226, 0.335), V(0, 1.197, 0.362)], (t) => 0.037 - t * 0.01, 14, 14), tige(noir, [V(0, 1.2, 0.36), V(0, 1.168, 0.366), V(0, 1.138, 0.352)], (t) => 0.0275 * (1 - t * 0.8), 12, 14));
  for (const s of [-1, 1]) g.add(E(M(0xfff4dc, 0.5), s * 0.056, 1.245, 0.252, 0.012, 0.018, 0.018), E(noir, s * 0.063, 1.246, 0.255, 0.008, 0.012, 0.012));
  return fini(g);
}

// ---------- fontaines ----------
/** nappe d'eau qui tombe : texture de filets qui défile toute seule */
let nappe: THREE.MeshStandardMaterial | null = null;
function eauTombe() {
  if (nappe) return nappe; const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d')!; x.fillStyle = 'rgba(166,226,240,.62)'; x.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 46; k++) { const a = jit(k) * 128, h = 24 + jit(k + 9) * 70, y = jit(k + 5) * 128, w = 1.5 + jit(k + 2) * 3.5; x.fillStyle = `rgba(${jit(k + 7) > 0.4 ? '255,255,255' : '96,190,216'},${0.25 + jit(k + 3) * 0.45})`; for (const d of [0, -128]) { x.beginPath(); x.roundRect(a, y + d, w, h, 2); x.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; nappe = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false }); return nappe;
}
let surface: THREE.MeshStandardMaterial | null = null;
function eauPlate() {
  if (surface) return surface; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!, g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, '#9fe6ee'); g.addColorStop(0.55, '#5fc6d9'); g.addColorStop(1, '#3fa9c6'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.lineCap = 'round';
  for (let r = 22; r < 124; r += 13) for (let k = 0; k < 5; k++) { const a = jit(r + k) * 6.28; x.strokeStyle = `rgba(255,255,255,${0.22 + jit(k * 3 + r) * 0.3})`; x.lineWidth = 2 + jit(r * k) * 2; x.beginPath(); x.arc(128, 128, r, a, a + 0.35 + jit(k + r * 2) * 0.6); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; surface = new THREE.MeshStandardMaterial({ map: t, roughness: 0.16 }); return surface;
}
/** disque d'eau ; il tourne lentement (nom « water ») */
function eau(R: number, y: number, x = 0, z = 0) { const g = new THREE.CircleGeometry(R, 40); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, eauPlate()); o.receiveShadow = true; o.name = 'water_eau'; o.position.set(x, y, z); return o; }
function defile(o: THREE.Mesh) { o.name = 'filet_eau'; o.castShadow = false; o.onBeforeRender = () => { if (nappe) nappe.map!.offset.y = (performance.now() * 0.0011) % 1; }; return o; }
/** rideau circulaire d'un bol à l'autre */
function rideau(r0: number, y0: number, r1: number, y1: number) { const p: THREE.Vector2[] = []; for (let k = 0; k <= 12; k++) { const t = k / 12; p.push(new THREE.Vector2(r0 + (r1 - r0) * Math.sqrt(t), y0 + (y1 - y0) * t)); } const g = new THREE.LatheGeometry(p.reverse(), 48), u = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.round(r1 * 7), u.getY(i) * Math.max(0.5, (y0 - y1) * 1.3)); return defile(new THREE.Mesh(g, eauTombe())); }
/** jet d'eau en arc entre deux points */
function jet(a: THREE.Vector3, b: THREE.Vector3, h: number, r = 0.024) { const m = a.clone().lerp(b, 0.42); m.y = Math.max(a.y, b.y) + h; const o = tige(eauTombe(), [a, m, b], (t) => r * (1 + t * 0.7), 22, 8); return defile(o); }
function ecumeRonde(R: number, y: number, n: number, x = 0, z = 0, k = 1) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const a = i / n * 6.283; g.add(E(M(0xf4fdff, 0.6), x + R * Math.cos(a), y, z + R * Math.sin(a), (0.05 + jit(i) * 0.03) * k, 0.018 * k, (0.05 + jit(i + 4) * 0.03) * k)); } return g; }
const PIERRE = 0xe6dac4, PIERRE2 = 0xd3c5ab, PIERRE3 = 0xc2b397;
/** grand bassin de pierres taillées, margelle arrondie, carreaux au fond, mousse et fleurettes au pied */
function bassin(R: number, h: number, n: number, tons = [PIERRE, PIERRE2, 0xddd0b8]) {
  const g = new THREE.Group(), L = 2 * R * Math.tan(Math.PI / n);
  g.add(cyl(M(PIERRE3, 0.9), 0, 0, 0, R + 0.06, 0.06, R + 0.04, n * 2), cyl(M(0x4b9fb8, 0.7), 0, 0.05, 0, R - 0.12, 0.03, R - 0.12, 40));
  for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) { const a = (k + r * 0.5) / n * 6.283, o = rbox(M(tons[Math.floor(jit(k * 3 + r * 17) * 3)], 0.88), 0, 0, 0, L * 0.965, h * 0.41, 0.15, 0.028); pose(o, Math.sin(a) * (R - 0.09), 0.05 + r * h * 0.44, Math.cos(a) * (R - 0.09), 0, a); g.add(o); }
  g.add(tour(M(PIERRE, 0.8), [[R - 0.22, h - 0.05], [R - 0.225, h + 0.02], [R - 0.19, h + 0.055], [R - 0.02, h + 0.055], [R + 0.03, h + 0.02], [R + 0.02, h - 0.035], [R - 0.04, h - 0.06]], 56));
  for (let k = 0; k < 9; k++) { const a = k * 0.698 + jit(k) * 0.4; g.add(E(M([0x7fae55, 0x6d9c48][k % 2], 0.95), Math.sin(a) * (R + 0.015), 0.035, Math.cos(a) * (R + 0.015), 0.075 + jit(k + 3) * 0.045, 0.035 + jit(k) * 0.03, 0.05)); }
  g.add(eau(R - 0.19, h - 0.06)); return g;
}
const bol = (r: number, y: number, m = M(PIERRE, 0.8)) => { const g = new THREE.Group(); g.add(tour(m, [[0.05, y - r * 0.42], [r * 0.45, y - r * 0.34], [r * 0.82, y - r * 0.16], [r, y + 0.02], [r * 1.03, y + 0.045], [r * 0.99, y + 0.06], [r * 0.92, y + 0.035], [r * 0.86, y]], 44)); for (let k = 0; k < 12; k++) { const a = k * 0.5236; g.add(pose(E(M(PIERRE2, 0.85), 0, 0, 0, r * 0.13, r * 0.16, r * 0.045), Math.sin(a) * r * 0.76, y - r * 0.17, Math.cos(a) * r * 0.76, 0.75, a).rotateX(0)); } g.add(eau(r * 0.93, y + 0.03)); return g; };
function fontaineParc() {   // o_fontaine : « jets » et « cascade29 » s'arrêtent avec Espace, noms à garder
  const g = new THREE.Group(), p = M(PIERRE, 0.8), b = M(0xc99a4e, 0.4, { metalness: 0.45 }); g.add(bassin(1.4, 0.38, 14));
  g.add(tour(p, [[0.36, 0.06], [0.36, 0.36], [0.3, 0.42], [0.17, 0.5], [0.13, 0.62], [0.17, 0.74], [0.21, 0.78]]), bol(0.64, 1.0), tour(b, [[0.13, 1.02], [0.09, 1.1], [0.05, 1.18], [0.075, 1.26], [0.1, 1.31], [0.06, 1.35], [0.03, 1.42], [0, 1.44]], 28));
  const c = new THREE.Group(); c.name = 'cascade29'; c.add(rideau(0.655, 1.05, 0.84, 0.33)); const e = ecumeRonde(0.86, 0.332, 26); c.add(e); g.add(c);
  const j = new THREE.Group(); j.name = 'jets'; const d = new THREE.SphereGeometry(0.042, 10, 8), w = M(0xd8f4fb, 0.3); for (let i = 0; i < 22; i++) { const o = new THREE.Mesh(d, w); o.userData.ph = i / 22; j.add(o); } g.add(j);
  g.userData.fountain = true; return fini(g);
}
function fontainePoisson() {   // grande fontaine : poisson de pierre qui bondit, quatre coquilles qui crachent l'eau
  const g = new THREE.Group(), p = M(PIERRE, 0.8), v = M(0x6fae9f, 0.5, { metalness: 0.25 }), v2 = M(0x4f9184, 0.5, { metalness: 0.25 }), v3 = M(0x9fd0bd, 0.55, { metalness: 0.2 }); g.add(bassin(1.42, 0.42, 16));
  g.add(tour(p, [[0.42, 0.06], [0.42, 0.44], [0.46, 0.48], [0.44, 0.54], [0.3, 0.58], [0.24, 0.7], [0.26, 0.82], [0.34, 0.86], [0.33, 0.92], [0, 0.94]]));
  for (let k = 0; k < 5; k++) g.add(pose(tige(p, [V(0.1, 0.92, 0), V(0.3, 1.02, 0), V(0.34, 1.12, 0), V(0.24, 1.13, 0)], (t) => 0.075 * (1 - t) + 0.02, 14, 10), 0, 0, 0, 0, k * 1.257));
  // poisson : tête en bas qui souffle l'eau, corps en arc, queue dressée
  const f = new THREE.Group(), P = [V(0, 0.09, 0.3), V(0, 0.08, 0.1), V(0, 0.24, -0.1), V(0, 0.52, -0.08), V(0, 0.78, 0.08)], C = new THREE.CatmullRomCurve3(P), ray = (t: number) => 0.045 + 0.165 * Math.pow(Math.max(0, Math.sin(Math.PI * (0.16 + 0.82 * t))), 1.25) + 0.02 * (1 - t);
  f.add(tige(v, P, ray, 44, 28), anneau(v3, 0, 0.09, 0.305, 0.09, 0.028, 'z'), E(v2, 0, 0.09, 0.285, 0.085, 0.085, 0.02));
  for (let r = 0; r < 7; r++) { const t = 0.36 + r * 0.075, c = C.getPointAt(t), d = C.getTangentAt(t), n = V(0, d.z, -d.y), R = ray(t); for (let k = -3; k <= 3; k++) { const a = k * 0.5 + (r % 2) * 0.25, o = V(Math.sin(a) * R, 0, 0).addScaledVector(n, Math.cos(a) * R); const e = E(v3, c.x + o.x, c.y + o.y, c.z + o.z, 0.042 * (0.45 + R * 3), 0.042 * (0.45 + R * 3), 0.014); e.quaternion.setFromUnitVectors(V(0, 0, 1), o.normalize()); f.add(e); } }
  const nag = (w: number, h: number) => { const q = new THREE.Shape(); q.moveTo(0, 0); q.quadraticCurveTo(w * 0.35, h * 0.75, w, h); q.quadraticCurveTo(w * 1.02, h * 0.3, w * 0.45, -h * 0.12); q.closePath(); return decoupe(v2, q, 0.02, 0.009); };
  for (const s of [-1, 1]) { const q = new THREE.Group(); q.add(nag(0.27, 0.2)); q.scale.x = s; pose(q, 0, 0.76, 0.06, 0.35); f.add(q); const l = new THREE.Group(); l.add(nag(0.2, 0.13)); pose(l, s * 0.15, 0.13, 0.06, -0.5, s > 0 ? 0.55 : Math.PI - 0.55, 0.15); f.add(l, E(M(0xf6fbf6, 0.4), s * 0.112, 0.19, 0.2, 0.026, 0.04, 0.04), E(M(0x27302e, 0.4), s * 0.128, 0.19, 0.212, 0.014, 0.024, 0.024)); }
  for (let k = 0; k < 5; k++) { const c = C.getPointAt(0.4 + k * 0.09), d = C.getTangentAt(0.4 + k * 0.09), R = ray(0.4 + k * 0.09); f.add(pose(E(v2, 0, 0, 0, 0.018, 0.075 - k * 0.008, 0.055), 0, c.y + d.z * R, c.z - d.y * R, 0.5)); }
  f.position.set(0, 0.96, -0.04); g.add(f);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, d = V(Math.sin(a), 0, Math.cos(a)); g.add(pose(tour(p, [[0.03, -0.03], [0.09, 0.0], [0.14, 0.07], [0.15, 0.09], [0.1, 0.08], [0, 0.05]], 24), d.x * 0.3, 0.72, d.z * 0.3, 1.15, 0, 0).rotateOnWorldAxis(V(0, 1, 0), a)); g.add(jet(V(d.x * 0.4, 0.76, d.z * 0.4), V(d.x * 0.93, 0.36, d.z * 0.93), 0.16)); g.add(ecumeRonde(0.07, 0.37, 7, d.x * 0.93, d.z * 0.93)); }
  for (const x of [-0.16, 0, 0.16]) g.add(jet(V(x * 0.25, 1.05, 0.3), V(x * 2.2, 0.36, 1.0), 0.2, 0.026)); g.add(ecumeRonde(0.12, 0.37, 9, 0, 1.0));
  return fini(g);
}
function fontaineEtages() {   // trois vasques et un bouton de fleur
  const g = new THREE.Group(), p = M(0xf0ead9, 0.75); g.add(bassin(1.42, 0.36, 16, [0xf0ead9, 0xe2dac6, 0xe9e1cf]));
  g.add(tour(p, [[0.4, 0.06], [0.4, 0.34], [0.33, 0.4], [0.16, 0.5], [0.15, 0.62]]), bol(0.82, 0.82, p), tour(p, [[0.24, 0.84], [0.18, 0.92], [0.1, 1.02], [0.1, 1.14]]), bol(0.52, 1.3, p), tour(p, [[0.15, 1.32], [0.08, 1.42], [0.07, 1.54]]), bol(0.28, 1.66, p));
  g.add(tour(p, [[0.08, 1.67], [0.05, 1.73], [0.09, 1.8], [0.1, 1.85], [0.05, 1.93], [0, 1.96]], 24)); for (let k = 0; k < 6; k++) g.add(pose(E(M(0xf2b9c0, 0.7), 0, 0, 0, 0.045, 0.09, 0.02), Math.sin(k * 1.047) * 0.085, 1.84, Math.cos(k * 1.047) * 0.085, 0.35, k * 1.047));
  g.add(rideau(0.287, 1.71, 0.38, 1.33), rideau(0.533, 1.35, 0.66, 0.85), rideau(0.84, 0.87, 1.0, 0.31), ecumeRonde(1.02, 0.312, 30), ecumeRonde(0.67, 0.858, 18, 0, 0, 0.7), ecumeRonde(0.39, 1.335, 12, 0, 0, 0.6)); return fini(g);
}
function fontaineRocher() {   // rocaille : trois paliers d'eau entre les pierres, fougères, nénuphars
  const g = new THREE.Group(), R = 1.36; g.add(cyl(M(0x4b9fb8, 0.7), 0, 0, 0, R - 0.15, 0.05, R - 0.15, 36), eau(R - 0.14, 0.2));
  const roc = (n: number, x: number, y: number, z: number, k: number, h: number) => { const r = natureRock(n, n % 3 ? 'boulder' : 'moss'), o = new THREE.Group(); o.add(r); const b = new THREE.Box3().setFromObject(o), s = b.getSize(V(0, 0, 0)); r.position.y -= b.min.y; o.scale.set(k / Math.max(s.x, s.z), h / s.y, k / Math.max(s.x, s.z)); o.position.set(x, y, z); g.add(o); };
  for (let k = 0; k < 15; k++) { const a = k / 15 * 6.283; roc(k + 1, Math.sin(a) * (R - 0.14), -0.02, Math.cos(a) * (R - 0.14), 0.54 + jit(k) * 0.14, 0.27 + jit(k + 4) * 0.12); }
  roc(21, -0.46, 0, -0.55, 0.95, 0.98); roc(22, 0.48, 0, -0.56, 0.95, 0.86); roc(23, 0, 0, -0.72, 1.15, 1.16); roc(25, -0.6, 0.05, -0.02, 0.62, 0.56); roc(26, 0.62, 0.05, -0.04, 0.6, 0.5); roc(28, -0.36, 0.95, -0.6, 0.5, 0.5); roc(29, 0.36, 0.8, -0.6, 0.5, 0.56); roc(31, 0, 1.0, -0.86, 0.72, 0.46); roc(33, 0, 0.04, -0.15, 0.95, 0.56);
  const chute = (y0: number, z0: number, y1: number, z1: number, w: number) => { const s = new THREE.PlaneGeometry(w, 1, 8, 8), q = s.attributes.position as THREE.BufferAttribute, u = s.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { const t = 0.5 - q.getY(i), x = q.getX(i); q.setXYZ(i, x * (1 + t * 0.25), y0 + (y1 - y0) * t * t, z0 + (z1 - z0) * Math.sqrt(t) - x * x * 0.5); u.setXY(i, u.getX(i) * w * 2.4, u.getY(i) * (y0 - y1) * 1.4); } s.computeVertexNormals(); return defile(new THREE.Mesh(s, eauTombe())); };
  for (const [y, z, w] of [[1.12, -0.3, 0.5], [0.66, 0.06, 0.72]]) { g.add(pose(rbox(M(0x9a968c, 0.9), 0, 0, 0, w + 0.14, 0.1, 0.5, 0.09), 0, y - 0.1, z - 0.13)); const e = eau(0.3, y + 0.02, 0, z - 0.1); e.scale.set(w * 1.5, 1, 0.72); e.name = 'nappe_eau'; g.add(e); }
  g.add(chute(1.13, -0.13, 0.69, 0.04, 0.42), chute(0.69, 0.23, 0.21, 0.42, 0.6)); for (let k = 0; k < 7; k++) g.add(E(M(0xf4fdff, 0.6), -0.3 + k * 0.1, 0.21, 0.43 + 0.05 * Math.sin(k * 2), 0.075, 0.03, 0.06)); for (let k = 0; k < 4; k++) g.add(E(M(0xf4fdff, 0.6), -0.16 + k * 0.11, 0.69, 0.05, 0.055, 0.022, 0.04));
  for (const [x, y, z, n] of [[-0.72, 0.5, -0.2, 1], [0.72, 0.45, -0.24, 2], [-0.05, 1.4, -0.8, 3], [0.95, 0.24, 0.5, 4]]) for (let k = 0; k < 7; k++) { const a = k * 0.9 + n; g.add(tige(M([0x5f9e3f, 0x74b04c][k % 2], 0.75), [V(x, y, z), V(x + Math.sin(a) * 0.1, y + 0.17, z + Math.cos(a) * 0.1), V(x + Math.sin(a) * 0.25, y + 0.12, z + Math.cos(a) * 0.25)], (t) => 0.03 * Math.sin(Math.PI * (0.12 + t * 0.85)), 12, 6, 0.4)); }
  for (const [x, z, r] of [[-0.62, 0.62, 0.14], [-0.38, 0.8, 0.1], [0.7, 0.55, 0.12]]) { const f = new THREE.CircleGeometry(r, 22, 0.3, 5.75); f.rotateX(-Math.PI / 2); g.add(pose(new THREE.Mesh(f, M(0x5fa04c, 0.7)), x, 0.212, z)); if (r > 0.11) for (let k = 0; k < 8; k++) g.add(pose(E(M(k % 2 ? 0xffd3df : 0xf7a7c0, 0.7), 0, 0, 0, 0.018, 0.045, 0.012), x + Math.sin(k * 0.785) * 0.03, 0.245, z + Math.cos(k * 0.785) * 0.03, 0.6, k * 0.785)); }
  g.add(fleur('cosmos', 0xfbf8f0, -0.98, 0.26, -0.42, 0.7, 5), fleur('pensee', 0x8a52d0, 1.0, 0.26, -0.1, 0.7, 9)); return fini(g);
}

// ---------- jardinière, brouette, buisson fleuri, boîte aux lettres ----------
function jardiniere() {
  const g = new THREE.Group(), tons = [0xc26a4a, 0xb35c40, 0xcf7a57, 0xba6548], w = 0.88, d = 0.5, h = 0.4; g.add(box(M(0xd9cdb8, 0.95), 0, h / 2, 0, w - 0.02, h - 0.02, d - 0.02));
  for (let r = 0; r < 5; r++) { const y = 0.02 + r * 0.076, dec = (r % 2) * 0.09; for (const s of [-1, 1]) { for (let x = -w / 2 - dec; x < w / 2 - 0.01; x += 0.18) { const a = Math.max(-w / 2, x), b = Math.min(w / 2, x + 0.18); if (b - a > 0.03) g.add(rbox(M(tons[Math.floor(jit(r * 31 + x * 57 + s) * 4)], 0.85), (a + b) / 2, y, s * (d / 2 - 0.02), b - a - 0.014, 0.058, 0.06, 0.012)); } for (let z = -d / 2 + 0.05 - dec; z < d / 2 - 0.06; z += 0.18) { const a = Math.max(-d / 2 + 0.05, z), b = Math.min(d / 2 - 0.05, z + 0.18); if (b - a > 0.03) g.add(rbox(M(tons[Math.floor(jit(r * 13 + z * 91 + s) * 4)], 0.85), s * (w / 2 - 0.02), y, (a + b) / 2, 0.06, 0.058, b - a - 0.014, 0.012)); } } }
  for (const s of [-1, 1]) g.add(rbox(M(0xe9dfcb, 0.8), 0, h, s * (d / 2 - 0.03), w + 0.06, 0.045, 0.12, 0.03), rbox(M(0xe9dfcb, 0.8), s * (w / 2 - 0.03), h, 0, 0.12, 0.045, d - 0.1, 0.03));
  g.add(rbox(M(0x5b3e29, 0.95), 0, h - 0.02, 0, w - 0.16, 0.05, d - 0.16, 0.04)); let n = 0; for (const [x, z, s, c] of [[-0.29, -0.06, 'cosmos', 0xff8ab4], [-0.1, -0.09, 'rose', 0xe0484a], [0.1, -0.09, 'cosmos', 0xfbf8f0], [0.29, -0.06, 'rose', 0xffb347], [-0.2, 0.09, 'pensee', 0x8a62d0], [0, 0.1, 'pensee', 0xffd23a], [0.2, 0.09, 'pensee', 0x6b86e0]] as any[]) g.add(fleur(s, c, x, h + 0.02, z, 0.9, 3 + n++));
  return fini(g);
}
/** brouette de bois : 2 cases dans le sens x, roue vers -x, poignées vers +x. `charge` = ce qu'elle porte */
export function brouette(charge: 'fleurs' | 'vide' | 'terre' = 'fleurs') {
  const g = new THREE.Group(), fer = M(0x4c4a4a, 0.5, { metalness: 0.4 }), bo = M(0x9a673f, 0.8), cl = M(0xc08a58, 0.8), pe = M(0x5f9c8c, 0.7);
  for (const s of [-1, 1]) { g.add(tige(bo, [V(-0.66, 0.26, s * 0.1), V(-0.2, 0.3, s * 0.21), V(0.35, 0.335, s * 0.255), V(0.84, 0.375, s * 0.27)], 0.03, 26, 10), tige(M(0x3d5f58, 0.7), [V(0.66, 0.36, s * 0.265), V(0.88, 0.379, s * 0.271)], 0.037, 8, 12), E(M(0x3d5f58, 0.7), 0.885, 0.379, s * 0.271, 0.037)); g.add(rondin(bo, V(0.34, 0.335, s * 0.24), V(0.42, 0, s * 0.27), 0.028, null), rondin(fer, V(0.2, 0.32, s * 0.24), V(0.4, 0.1, s * 0.262), 0.012, null, 8)); }
  g.add(rondin(bo, V(0.39, 0.13, -0.26), V(0.39, 0.13, 0.26), 0.02, null));
  // caisse évasée : planches peintes et cornières de fer
  const caisse = (z: number) => { const s = new THREE.Shape(); s.moveTo(-0.36, 0); s.lineTo(0.3, 0); s.lineTo(0.42, 0.3); s.lineTo(-0.56, 0.3); s.closePath(); const o = decoupe(pe, s, 0.028, 0.006); return pose(o, 0, 0.33, z, 0, 0, 0); };
  const cotes = new THREE.Group(); for (const s of [-1, 1]) { const c = caisse(-0.014); c.rotation.x = s * 0.2; c.position.z = s * 0.265 - 0.014; cotes.add(c); for (const y of [0.1, 0.2]) cotes.add(pose(box(M(0x467a6d, 0.75), -0.06, 0, 0, 0.82 + y * 0.7, 0.012, 0.036), 0, 0.33 + y, s * (0.265 + y * 0.2), s * 0.2)); cotes.add(pose(rbox(cl, -0.07, 0, 0, 1.03, 0.028, 0.055, 0.014), 0, 0.625, s * 0.328)); }
  g.add(cotes, rbox(bo, -0.03, 0.31, 0, 0.7, 0.035, 0.52, 0.015), pose(rbox(pe, 0, 0, 0, 0.03, 0.31, 0.58, 0.012), 0.35, 0.33, 0, 0, 0, -0.38), pose(rbox(pe, 0, 0, 0, 0.03, 0.35, 0.58, 0.012), -0.37, 0.33, 0, 0, 0, 0.59), rbox(cl, 0.44, 0.615, 0, 0.05, 0.035, 0.68, 0.014), rbox(cl, -0.57, 0.615, 0, 0.05, 0.035, 0.68, 0.014));
  // roue à rayons (nommée pour tourner quand on pousse)
  const r = new THREE.Group(); r.name = 'roue'; r.add(anneau(fer, 0, 0, 0, 0.215, 0.02, 'z'), anneau(cl, 0, 0, 0, 0.188, 0.024, 'z'), pose(cyl(bo, 0, -0.06, 0, 0.045, 0.12, 0.045, 16), 0, 0, 0, Math.PI / 2)); r.children[2].position.set(0, 0, -0); for (let k = 0; k < 8; k++) r.add(rondin(cl, V(0, 0, 0), V(Math.cos(k * 0.785) * 0.19, Math.sin(k * 0.785) * 0.19, 0), 0.013, null, 8)); r.position.set(-0.68, 0.236, 0); bakeStatic(r); g.add(r, rondin(fer, V(-0.68, 0.236, -0.13), V(-0.68, 0.236, 0.13), 0.016, null, 10));
  const c = new THREE.Group(); c.name = 'charge';
  if (charge !== 'vide') { c.add(pose(E(M(0x5b3e29, 0.95), 0, 0, 0, 0.43, 0.13, 0.27), -0.08, 0.57, 0)); if (charge === 'fleurs') { let n = 0; for (const [x, z, s, k] of [[-0.4, 0.06, 'cosmos', 0xfbf8f0], [-0.3, -0.13, 'tulipe', 0xffc23a], [-0.22, 0.14, 'pensee', 0x8a62d0], [-0.12, -0.02, 'rose', 0xff8ab4], [0.0, 0.16, 'cosmos', 0xffb0c8], [0.03, -0.14, 'tulipe', 0xe85a4a], [0.17, 0.03, 'rose', 0xfbf8f0], [0.25, -0.13, 'pensee', 0xffd23a], [0.24, 0.15, 'pensee', 0x6b86e0]] as any[]) c.add(fleur(s, k, x, 0.67 - (x + 0.08) * (x + 0.08) * 0.5, z, 1.05, 11 + n++)); } bakeStatic(c); }
  g.add(c); return fini(g);
}
function buissonFleuri() { const g = new THREE.Group(), b = natureBush(7), bb = new THREE.Box3().setFromObject(b), s = bb.getSize(V(0, 0, 0)); g.add(b); const pet = [M(0xff8fb6, 0.75), M(0xffb3cd, 0.75), M(0xfff1f4, 0.75)], co = M(0xffd45a, 0.7);
  const ray = new THREE.Raycaster(); b.updateMatrixWorld(true); for (let k = 0; k < 24; k++) { const y = 0.98 - k / 24 * 0.86, a = k * 2.4, r = Math.sqrt(1 - y * y), d = V(Math.cos(a) * r, y, Math.sin(a) * r), c = V(0, s.y * 0.42, 0); ray.set(c.clone().addScaledVector(d, 2), d.clone().negate()); const h = ray.intersectObject(b, true)[0]; if (!h) continue; const f = new THREE.Group(), m = pet[k % 3], q = 0.05 + jit(k) * 0.018; for (let i = 0; i < 5; i++) f.add(pose(E(m, 0, 0, 0, q * 0.62, q * 0.2, q * 0.8), Math.sin(i * 1.257) * q * 0.75, 0.012, Math.cos(i * 1.257) * q * 0.75, -0.3, i * 1.257)); f.add(E(co, 0, 0.022, 0, q * 0.36, q * 0.28, q * 0.36)); f.position.copy(h.point).addScaledVector(d, 0.012); f.quaternion.setFromUnitVectors(V(0, 1, 0), d); g.add(f); } return fini(g); }
function boiteLettres() {
  const g = new THREE.Group(), bo = M(0x9a673f, 0.82), fo = M(0x6f4729, 0.85), r = M(0xd9584c, 0.55), r2 = M(0xb8453c, 0.6), cr = M(0xfff0d6, 0.7), or = M(0xe3b04b, 0.4, { metalness: 0.4 });
  g.add(rbox(bo, 0, 0, -0.06, 0.13, 0.72, 0.13, 0.025), rbox(bo, 0, 0.69, 0.0, 0.34, 0.045, 0.56, 0.02), rondin(fo, V(0, 0.44, 0), V(0, 0.68, 0.2), 0.026, null));
  const s = new THREE.Shape(); s.moveTo(-0.165, 0); s.lineTo(0.165, 0); s.lineTo(0.165, 0.16); s.absarc(0, 0.16, 0.165, 0, Math.PI, false); s.closePath();
  g.add(pose(decoupe(r, s, 0.5, 0.012), 0, 0.745, -0.25), pose(decoupe(cr, s, 0.02, 0.012), 0, 0.745, 0.265)); const t = new THREE.Shape(); t.moveTo(-0.13, 0.03); t.lineTo(0.13, 0.03); t.lineTo(0.13, 0.16); t.absarc(0, 0.16, 0.13, 0, Math.PI, false); t.closePath(); g.add(pose(decoupe(r2, t, 0.012, 0.008), 0, 0.745, 0.3));
  g.add(rbox(M(0x4a2c26, 0.9), 0, 0.925, 0.315, 0.17, 0.02, 0.012, 0.004), rbox(or, 0, 0.945, 0.322, 0.2, 0.018, 0.02, 0.006), E(or, 0, 0.83, 0.33, 0.02)); for (const z of [-0.16, 0.14]) g.add(pose(anneau(r2, 0, 0, 0, 0.176, 0.012, 'z', Math.PI), 0, 0.905, z));
  g.add(rondin(or, V(0.19, 0.86, 0.05), V(0.19, 1.13, 0.05), 0.012, null, 8)); const d = new THREE.Shape(); d.moveTo(0, 0); d.quadraticCurveTo(0.08, 0.03, 0.15, 0); d.lineTo(0.12, 0.05); d.lineTo(0.15, 0.1); d.quadraticCurveTo(0.08, 0.13, 0, 0.1); d.closePath(); g.add(pose(decoupe(M(0xf4c14a, 0.6), d, 0.014, 0.004), 0.183, 1.02, 0.04, 0, Math.PI / 2));
  const env = dessin('timbre', 128, 88, (x) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 128, 88); x.strokeStyle = '#d9cbb2'; x.lineWidth = 4; x.beginPath(); x.moveTo(2, 4); x.lineTo(64, 50); x.lineTo(126, 4); x.stroke(); x.fillStyle = '#e2655a'; x.beginPath(); x.arc(64, 50, 12, 0, 7); x.fill(); }); g.add(pose(plaque(env, 0.17, 0.115, 0, 0, 0), -0.179, 0.9, 0.02, 0, -Math.PI / 2, 0.06));
  g.add(fleur('pensee', 0xffd23a, 0.17, 0, 0.1, 0.8, 4), fleur('cosmos', 0xfbf8f0, -0.17, 0, 0.04, 0.8, 6), fleur('pensee', 0x6b86e0, 0.03, 0, 0.18, 0.75, 8)); for (let k = 0; k < 6; k++) g.add(E(M([0xb9b3a4, 0xa39c8c, 0xcac4b5][k % 3], 0.9), Math.sin(k * 1.05) * 0.13, 0.02, Math.cos(k * 1.05) * 0.13 - 0.06, 0.055, 0.035, 0.05));
  return fini(g);
}

// ---------- panneaux ----------
const papier = (x: CanvasRenderingContext2D, w: number, h: number, c = '#f6e7c4') => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { x.fillStyle = `rgba(150,110,60,${0.03 + jit(k) * 0.05})`; x.beginPath(); x.arc(jit(k + 1) * w, jit(k + 2) * h, 6 + jit(k + 3) * 26, 0, 7); x.fill(); } };
/** la vraie carte de l'île, dessinée une fois */
const carteIle = () => dessin('carte', 512, 460, (x) => {
  papier(x, 512, 460); const k = 430 / Math.max(W, H * 1.0), ox = 256 - W * k / 2, oy = 236 - H * k / 2;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const c = cell[idx(i, j)]; if (c === 'sea') continue; const p = toWorld(i, j), h = heightAt(p.x, p.z); x.fillStyle = isWater(idx(i, j)) ? '#6fb7c8' : c === 'sand' ? '#ecd08c' : h > 2.6 ? '#5f9450' : h > 1.2 ? '#7aae5c' : '#97c56e'; x.fillRect(ox + i * k, oy + j * k, k + 0.6, k + 0.6); }
  x.strokeStyle = '#8a5a34'; x.lineWidth = 5; x.strokeRect(12, 12, 488, 436); x.strokeStyle = 'rgba(138,90,52,.5)'; x.lineWidth = 2; x.strokeRect(20, 20, 472, 420);
  x.translate(446, 74); x.fillStyle = '#c8503f'; for (let a = 0; a < 4; a++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, -30); x.lineTo(7, -7); x.lineTo(-7, -7); x.fill(); } x.fillStyle = '#fff4dc'; x.beginPath(); x.arc(0, 0, 6, 0, 7); x.fill(); x.fillStyle = '#6b4427'; x.font = 'bold 20px Fredoka, Nunito, sans-serif'; x.textAlign = 'center'; x.fillText('N', 0, -34);
});
const affiches = () => dessin('affiches', 512, 340, (x) => {
  x.fillStyle = '#c99a63'; x.fillRect(0, 0, 512, 340); for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(${jit(k) > 0.5 ? '120,78,40' : '235,196,140'},.35)`; x.fillRect(jit(k + 1) * 512, jit(k + 2) * 340, 3, 3); }
  const f = (cx: number, cy: number, w: number, h: number, r: number, c: string, d: () => void, pin: string) => { x.save(); x.translate(cx, cy); x.rotate(r); x.fillStyle = 'rgba(70,40,20,.3)'; x.fillRect(-w / 2 + 5, -h / 2 + 6, w, h); x.fillStyle = c; x.fillRect(-w / 2, -h / 2, w, h); d(); x.fillStyle = pin; x.beginPath(); x.arc(0, -h / 2 + 12, 8, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(-2, -h / 2 + 9, 3, 0, 7); x.fill(); x.restore(); };
  const ligne = (n: number, w: number, y: number) => { x.fillStyle = 'rgba(110,80,60,.55)'; for (let k = 0; k < n; k++) { x.beginPath(); x.roundRect(-w / 2, y + k * 17, w * (k === n - 1 ? 0.6 : 1), 6, 3); x.fill(); } };
  f(100, 120, 142, 180, -0.05, '#fffaf0', () => { x.fillStyle = '#4f9ccf'; x.beginPath(); x.ellipse(-6, -14, 38, 20, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(24, -14); x.lineTo(54, -34); x.lineTo(54, 6); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-26, -18, 5, 0, 7); x.fill(); ligne(3, 104, 32); }, '#d9584c');
  f(262, 104, 128, 150, 0.04, '#ffe9a8', () => { ligne(5, 96, -36); }, '#4f9ccf'); f(412, 128, 150, 196, -0.02, '#e3f2d4', () => { for (let k = 0; k < 6; k++) { x.save(); x.translate(0, -24); x.rotate(k * 1.047); x.fillStyle = '#f08aa8'; x.beginPath(); x.ellipse(0, -24, 13, 20, 0, 0, 7); x.fill(); x.restore(); } x.fillStyle = '#ffd45a'; x.beginPath(); x.arc(0, -24, 13, 0, 7); x.fill(); ligne(3, 108, 42); }, '#f4c14a');
  f(196, 254, 150, 104, -0.06, '#fbd9d2', () => { ligne(3, 110, -12); }, '#5aa14a'); f(334, 270, 92, 90, 0.09, '#d5e8f7', () => { ligne(3, 64, -10); }, '#8a62d0');
});
function panneau(k: 'bienvenue' | 'message' | 'carte') {
  const g = new THREE.Group(), bo = M(0x8d5c38, 0.84), fo = M(0x6a4327, 0.86);
  for (const s of [-1, 1]) { g.add(rondin(bo, V(s * 0.4, 0, 0), V(s * 0.4, k === 'bienvenue' ? 1.02 : 1.2, 0), 0.05)); for (let n = 0; n < 5; n++) g.add(E(M([0xb9b3a4, 0xa39c8c][n % 2], 0.9), s * 0.4 + Math.sin(n * 1.257) * 0.065, 0.02, Math.cos(n * 1.257) * 0.065, 0.04, 0.03, 0.036)); }
  if (k === 'bienvenue') {
    const s = new THREE.Shape(); s.moveTo(-0.46, -0.17); s.quadraticCurveTo(-0.485, 0, -0.46, 0.15); s.quadraticCurveTo(-0.24, 0.17, -0.14, 0.24); s.quadraticCurveTo(0, 0.31, 0.14, 0.24); s.quadraticCurveTo(0.24, 0.17, 0.46, 0.15); s.quadraticCurveTo(0.485, 0, 0.46, -0.17); s.quadraticCurveTo(0, -0.215, -0.46, -0.17);
    const q = s.clone(); g.add(pose(decoupe(fo, s, 0.05, 0.014), 0, 0.74, 0.04)); const f = decoupe(M(0xdba86c, 0.82), q, 0.012, 0.006); f.scale.set(0.93, 0.87, 1); g.add(pose(f, 0, 0.742, 0.1));
    g.add(plaque(dessin('bienvenue', 512, 150, (x) => { x.clearRect(0, 0, 512, 150); x.font = 'bold 92px Fredoka, Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff1d4'; x.fillText('Bienvenue', 256, 82, 490); x.fillStyle = '#6a3f22'; x.fillText('Bienvenue', 256, 78, 490); }, { alphaTest: 0.4 }), 0.76, 0.223, 0, 0.69, 0.121));
    for (let n = 0; n < 6; n++) g.add(pose(E(M(0xf08aa8, 0.75), 0, 0, 0, 0.022, 0.034, 0.012), Math.sin(n * 1.047) * 0.034, 0.905 + Math.cos(n * 1.047) * 0.034, 0.125, 0, 0, -n * 1.047)); g.add(E(M(0xffd45a, 0.7), 0, 0.905, 0.133, 0.02)); for (const s2 of [-1, 1]) g.add(pose(E(M(0x74b04c, 0.75), 0, 0, 0, 0.045, 0.018, 0.01), s2 * 0.1, 0.89, 0.12, 0, 0, s2 * -0.25));
  } else {
    g.add(rbox(fo, 0, 0.42, 0.03, 0.8, 0.66, 0.05, 0.015)); for (const y of [0.4, 1.05]) g.add(rbox(bo, 0, y, 0.05, 0.86, 0.05, 0.08, 0.015)); for (const s of [-1, 1]) g.add(rbox(bo, s * 0.4, 0.42, 0.055, 0.05, 0.65, 0.08, 0.015));
    g.add(plaque(k === 'carte' ? carteIle() : affiches(), 0.76, 0.61, 0, 0.75, 0.0735)); if (k === 'message') g.add(plaque(affiches(), 0.76, 0.61, 0, 0.75, 0.0, Math.PI));
    const tons = k === 'carte' ? [0x4f8a78, 0x5a9885, 0x467c6c] : [0xc8644a, 0xd47356, 0xb8573f]; for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let n = 0; n < 6; n++) g.add(pose(rbox(M(tons[Math.floor(jit(n + r * 7 + s * 13) * 3)], 0.82), 0, 0, 0, 0.158, 0.022, 0.125, 0.012), -0.395 + n * 0.158, 1.31 - r * 0.045, s * (0.035 + r * 0.075), s * 0.5));
    g.add(rondin(fo, V(-0.48, 1.36, 0), V(0.48, 1.36, 0), 0.026)); for (const s of [-1, 1]) g.add(pose(rbox(bo, 0, 0, 0, 0.05, 0.04, 0.36, 0.012), s * 0.4, 1.16, 0));
  }
  let n = 0; for (const [x, c, s] of [[-0.24, 0xfbf8f0, 'cosmos'], [-0.08, 0xffd23a, 'pensee'], [0.1, 0xff8ab4, 'cosmos'], [0.26, 0x8a62d0, 'pensee']] as any[]) g.add(fleur(s, c, x, 0, 0.1 + 0.05 * (n % 2), 0.85, 21 + n++)); return fini(g);
}

// ---------- feu, barbecue ----------
const BRAISE = new THREE.MeshBasicMaterial({ color: 0xe8480e }), FLAMME = new THREE.MeshBasicMaterial({ vertexColors: true });
const TEINTES: Record<string, [number, number, number]> = { flame: [0xffb42e, 0xf4700f, 0xd93a0a], flameb: [0xffc93c, 0xfa8a16, 0xe9560c], flamec: [0xfff0a0, 0xffd23c, 0xfba51e] };
/** flamme en goutte ; les noms « flame… » la font danser et disparaître quand le feu est éteint */
export function flamme(nom: string, x: number, y: number, z: number, k: number, r: number) { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(r * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 1.15), t * k)); } const g = new THREE.LatheGeometry(pts, 18), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / k; p.setX(i, p.getX(i) + Math.sin(t * 4) * r * 0.35 * t); } const [c0, c1, c2] = TEINTES[nom.split('_')[0]].map((c) => new THREE.Color(c)), col = new Float32Array(p.count * 3), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { const t = p.getY(i) / k; t < 0.45 ? q.copy(c0).lerp(c1, t / 0.45) : q.copy(c1).lerp(c2, (t - 0.45) / 0.55); q.toArray(col, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const o = new THREE.Mesh(g, FLAMME); o.position.set(x, y, z); o.name = nom; return o; }
function feuDeCamp(k = 1, R = 0.44) {
  const g = new THREE.Group(), n = Math.round(R * 25); g.add(tour(M(0x4a3d36, 0.98), [[R * 0.95, 0.004], [R * 0.8, 0.026], [0, 0.034]]), tour(M(0x7d7169, 0.98), [[R * 0.55, 0.03], [R * 0.35, 0.05], [0, 0.06]]));
  for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = natureRock(30 + i * 3 + Math.round(R * 10), 'boulder'), s = new THREE.Box3().setFromObject(q).getSize(V(0, 0, 0)); q.scale.multiplyScalar(6.283 * R / n * 1.12 / Math.max(s.x, s.z)); q.position.set(Math.sin(a) * R * 0.93, 0, Math.cos(a) * R * 0.93); q.rotation.y = a + 0.4 * jit(i); g.add(q); }
  const ec = [M(0x6b452c, 0.9), M(0x7c5234, 0.9), M(0x5a3a26, 0.9)], nb = k > 1.2 ? 7 : 5; for (let i = 0; i < nb; i++) { const a = i / nb * 6.283 + 0.3, r = R * 0.62; g.add(rondin(ec[i % 3], V(Math.sin(a) * r, 0.05, Math.cos(a) * r), V(Math.sin(a) * -0.05, 0.36 * k, Math.cos(a) * -0.05), 0.042 * Math.sqrt(k) + jit(i) * 0.008)); }
  for (let i = 0; i < 9; i++) { const o = E(BRAISE, Math.sin(i * 2.4) * R * 0.3, 0.06, Math.cos(i * 2.4) * R * 0.3, 0.035, 0.022, 0.03); g.add(o); }
  g.add(flamme('flame_1', 0, 0.06, 0, 0.62 * k, 0.135 * k), flamme('flameb_1', 0.1 * k, 0.06, 0.03 * k, 0.42 * k, 0.09 * k), flamme('flameb_2', -0.1 * k, 0.06, 0.02 * k, 0.36 * k, 0.085 * k), flamme('flameb_3', 0, 0.06, -0.11 * k, 0.4 * k, 0.09 * k), flamme('flamec_1', 0, 0.07, 0.105 * k, 0.3 * k, 0.075 * k), flamme('flamec_2', 0.09 * k, 0.07, -0.09 * k, 0.24 * k, 0.06 * k));
  return fini(g);
}
function barbecue(c: number, fonce: number) {
  const g = new THREE.Group(), e = M(c, 0.45, { metalness: 0.15 }), f = M(fonce, 0.5, { metalness: 0.15 }), ac = M(0xb9c0c4, 0.4, { metalness: 0.55 }), no = M(0x34302f, 0.6), bo = M(0xb47e4c, 0.8), y = 0.62, R = 0.3;
  g.add(tour(e, [[0, y - 0.24], [0.1, y - 0.235], [0.2, y - 0.18], [0.275, y - 0.08], [R, y], [R + 0.012, y + 0.012], [R - 0.012, y + 0.014], [R - 0.03, y - 0.02], [0, y - 0.1]], 44), anneau(f, 0, y + 0.005, 0, R + 0.004, 0.014));
  g.add(tour(M(0x3a3230, 0.95), [[0.25, y - 0.05], [0, y - 0.035]])); for (let i = 0; i < 16; i++) g.add(E(i % 3 ? M(0x4a4140, 0.95) : BRAISE, Math.sin(i * 2.4) * 0.05 * Math.sqrt(i), y - 0.03, Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), 0.042, 0.026, 0.036));
  g.add(anneau(ac, 0, y + 0.02, 0, R - 0.03, 0.007)); for (let i = -6; i <= 6; i++) { const x = i * 0.04, l = Math.sqrt((R - 0.03) ** 2 - x * x); g.add(rondin(ac, V(x, y + 0.02, -l), V(x, y + 0.02, l), 0.005, null, 6)); }
  // couvercle ouvert, basculé derrière, avec sa charnière
  const co = new THREE.Group(); co.add(tour(e, [[R + 0.008, 0], [R - 0.005, 0.1], [0.23, 0.2], [0.12, 0.262], [0, 0.275]], 44), tour(M(0x57504e, 0.7, { side: THREE.BackSide }), [[R + 0.002, 0.004], [R - 0.03, 0.085], [0.205, 0.18], [0.1, 0.23], [0, 0.242]], 44), anneau(f, 0, 0.004, 0, R + 0.002, 0.012), tige(bo, [V(-0.07, 0.28, 0), V(-0.05, 0.315, 0), V(0.05, 0.315, 0), V(0.07, 0.28, 0)], 0.014, 12, 10), cyl(ac, 0.13, 0.235, 0.06, 0.03, 0.02, 0.03, 16)); co.position.z = R; const ch = new THREE.Group(); ch.add(co); pose(ch, 0, y + 0.02, -R, -1.75); g.add(ch, rondin(no, V(-0.07, y + 0.01, -R - 0.012), V(0.07, y + 0.01, -R - 0.012), 0.018));
  for (const [x, z] of [[0.22, 0.2], [-0.22, 0.2], [0, -0.26]]) g.add(rondin(ac, V(x * 0.62, y - 0.17, z * 0.62), V(x * 1.12, 0.03, z * 1.12), 0.016, null, 10)); g.add(E(no, 0, 0.03, -0.29, 0.024)); for (const s of [-1, 1]) g.add(anneau(no, s * 0.268, 0.075, 0.226, 0.055, 0.022, 'x'), pose(cyl(ac, 0, -0.018, 0, 0.034, 0.036, 0.034, 16), s * 0.268, 0.075, 0.226, 0, 0, Math.PI / 2)); g.add(rondin(ac, V(-0.27, 0.075, 0.226), V(0.27, 0.075, 0.226), 0.01, null, 8));
  g.add(tour(ac, [[0, 0.24], [0.15, 0.245], [0.165, 0.262], [0.15, 0.256], [0, 0.252]])); for (let k = 0; k < 3; k++) g.add(rbox(bo, R + 0.045 + k * 0.045, y - 0.03, 0, 0.04, 0.018, 0.3, 0.008)); for (const s of [-1, 1]) g.add(rondin(ac, V(R - 0.01, y - 0.045, s * 0.1), V(R + 0.15, y - 0.035, s * 0.1), 0.008, null, 6)); g.add(rondin(ac, V(R + 0.12, y - 0.05, 0.05), V(R + 0.15, y - 0.26, 0.08), 0.007, null, 6), rbox(ac, R + 0.152, y - 0.34, 0.08, 0.012, 0.09, 0.07, 0.004), tige(bo, [V(-R + 0.01, y - 0.05, 0.08), V(-R - 0.06, y - 0.045, 0.06), V(-R - 0.06, y - 0.045, -0.06), V(-R + 0.01, y - 0.05, -0.08)], 0.014, 14, 10));
  g.userData.grille = y; return fini(g);
}

/** id de l'objet → nouveau modèle */
export const JARDIN: Record<string, () => THREE.Object3D> = {
  ...Object.fromEntries(Object.keys(NAINS).map((k) => ['g_nain_' + k, () => nain(NAINS[k])])),
  g_flamant_rose: () => flamant(0xf28aa2, 0xe0657f, 0xffb0bd), g_flamant_clair: () => flamant(0xffc3cb, 0xf59fae, 0xffe3e4),
  o_fontaine: fontaineParc, g_fontaine_grande: fontainePoisson, g_fontaine_etages: fontaineEtages, g_fontaine_rocher: fontaineRocher,
  g_jardiniere_briques: jardiniere, g_brouette: () => brouette(), o_buisson_fleuri: buissonFleuri, o_boite: boiteLettres,
  g_panneau_bienvenue: () => panneau('bienvenue'), g_panneau_message: () => panneau('message'), g_panneau_carte: () => panneau('carte'),
  g_feu_de_camp: () => feuDeCamp(1, 0.44), g_feu_de_camp_braise: () => feuDeCamp(0.72, 0.33), g_feu_de_camp_veillee: () => feuDeCamp(1.6, 0.84),
  g_barbecue_rouge: () => barbecue(0xd2453b, 0xa8342d), g_barbecue_vert: () => barbecue(0x4f8f62, 0x3a6f4b),
};
