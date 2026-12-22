import { poissonMesh } from './poissons3d';
import * as THREE from 'three';
import { bugMesh3 } from './bugs';
import { poufMesh, isPouf } from './poufs';
import type { Season } from '../core/data';
import { natureShell, fruitMesh, branchMesh, pineCone } from './nature';
import { hasModel, rawModel } from './models';
import { produceMesh } from './produits3d';
import { objetMesh } from './objets3d';
import { creatureMesh } from './creatures3d';

// Décor procédural doux (formes arrondies, couleurs pastel). Tout est construit à l'origine, posé ensuite.
const cache = new Map<string, THREE.Material>();
/** aspect « cosy » (planche) : matière mate, bords légèrement éclaircis comme de la pâte à modeler ou du feutre */
export function softLook(m: THREE.MeshStandardMaterial, k = 0.22) {
  if (m.transparent || (m as any).userData?.noSoft) return m;
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float frS = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6); outgoingLight *= 1.0 + frS * ${(k*0.8).toFixed(2)};
    #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'soft' + k; return m;
}
export function M(color: number, rough = 0.8, extra: any = {}) {
  const k = color + ':' + rough + JSON.stringify(extra);
  let m = cache.get(k); if (!m) { const mm = new THREE.MeshStandardMaterial({ color, roughness: Math.max(rough, extra.transparent || extra.metalness ? 0 : 0.55), ...extra }); softLook(mm); m = mm; cache.set(k, m); } return m;
}
const S = new THREE.SphereGeometry(1, 16, 12), B = new THREE.BoxGeometry(1, 1, 1);
export function sph(m: THREE.Material, x: number, y: number, z: number, sx: number, sy = sx, sz = sx) { const o = new THREE.Mesh(S, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; return o; }
export function box(m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) { const o = new THREE.Mesh(B, m); o.position.set(x, y, z); o.scale.set(w, h, d); o.castShadow = true; o.receiveShadow = true; return o; }
export function rbox(m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, r = 0.08) {
  // boîte aux coins arrondis (pour bâtiments et meubles)
  const shape = new THREE.Shape(); const hw = w / 2 - r, hd = d / 2 - r;
  shape.moveTo(-hw, -d / 2); shape.lineTo(hw, -d / 2); shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -hd); shape.lineTo(w / 2, hd); shape.quadraticCurveTo(w / 2, d / 2, hw, d / 2);
  shape.lineTo(-hw, d / 2); shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, hd); shape.lineTo(-w / 2, -hd); shape.quadraticCurveTo(-w / 2, -d / 2, -hw, -d / 2);
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelSize: r * 0.6, bevelThickness: r * 0.6, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(-Math.PI / 2); g.translate(0, 0, 0);
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o;
}
export function cyl(m: THREE.Material, x: number, y: number, z: number, r: number, h: number, r2 = r, seg = 16) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, seg), m); o.position.set(x, y + h / 2, z); o.castShadow = true; o.receiveShadow = true; return o; }
/** matériau de toit texturé : tuiles rondes (« tuiles ») ou ardoises rectangulaires (« ardoise ») */
const ROOF_TEX = new Map<string, THREE.CanvasTexture>();
export function roofMat(color: number, kind: 'tuiles' | 'ardoise' = 'tuiles') {
  const key = color + kind; let t = ROOF_TEX.get(key);
  if (!t) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d')!; const base = new THREE.Color(color).convertLinearToSRGB();   // la toile est en sRGB : sans cette conversion les toits sortaient presque noirs
    const col = (k: number) => { const q = base.clone().multiplyScalar(k); return `rgb(${Math.min(255, q.r * 255) | 0},${Math.min(255, q.g * 255) | 0},${Math.min(255, q.b * 255) | 0})`; };
    c.fillStyle = col(0.55); c.fillRect(0, 0, 128, 128);
    const rows = 4, cols = kind === 'tuiles' ? 4 : 3; let n = 0;
    for (let r = 0; r < rows; r++) for (let k = -1; k <= cols; k++) { const w = 128 / cols, h = 128 / rows, x = k * w + (r % 2 ? w / 2 : 0), y = r * h; const sh = 0.82 + ((n++ * 37) % 11) / 40;
      const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, col(sh * 1.12)); g.addColorStop(1, col(sh * 0.78)); c.fillStyle = g;
      c.beginPath(); if (kind === 'tuiles') { c.moveTo(x + 2, y); c.lineTo(x + w - 2, y); c.lineTo(x + w - 2, y + h * 0.6); c.quadraticCurveTo(x + w / 2, y + h * 1.15, x + 2, y + h * 0.6); } else { c.rect(x + 1.5, y, w - 3, h - 2); } c.fill(); }
    t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; ROOF_TEX.set(key, t); }
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 }); m.userData.tiles = 1; return m;
}
export function roof(m: THREE.Material, w: number, d: number, h: number, y: number, over = 0.25) {
  // toit à deux pans arrondi
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const len = Math.hypot(w / 2 + over, h);
    let pm = m; if ((m as any).userData?.tiles) { const mm = (m as THREE.MeshStandardMaterial).clone(); mm.map = (m as THREE.MeshStandardMaterial).map!.clone(); mm.map.needsUpdate = true; mm.map.repeat.set(len * 2.4, (d + over * 2) * 1.6); mm.map.rotation = Math.PI / 2; pm = mm; }
    const p = new THREE.Mesh(B, pm); p.scale.set(len, 0.14, d + over * 2); p.castShadow = true;
    p.position.set(s * (w / 4 + over / 2), y + h / 2, 0); p.rotation.z = -s * Math.atan2(h, w / 2 + over); g.add(p);
  }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, d + over * 2, 10), m); ridge.rotation.x = Math.PI / 2; ridge.position.y = y + h + 0.02; g.add(ridge);
  const gable = new THREE.Shape(); gable.moveTo(-w / 2, 0); gable.lineTo(w / 2, 0); gable.lineTo(0, h); gable.lineTo(-w / 2, 0);
  for (const s of [-1, 1]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gable), M(0xfff6e6, 0.8, { side: THREE.DoubleSide })); gm.position.set(0, y, s * d / 2); g.add(gm); }
  return g;
}

// ---------- arbres ----------
const LEAF: Record<Season, number[]> = { printemps: [0x7ccc6a, 0x96da78, 0xffc2d6], ete: [0x5cba56, 0x78c864, 0x5cba56], automne: [0xe89a3c, 0xd8662e, 0xf0c050], hiver: [0x6a9a7a, 0x80aa88, 0xffffff] };
export function tree(season: Season, kind: 'round' | 'pine' | 'fruit' | 'palm' | 'cherry', fruit?: number, seed = 0) {
  const g = new THREE.Group(); const trunk = M(0x9a6a44, 0.9);
  const L = LEAF[season];
  if (kind === 'palm') {
    for (let i = 0; i < 6; i++) g.add(cyl(trunk, i * 0.05, i * 0.38, 0, 0.12 - i * 0.008, 0.38, 0.11 - i * 0.008, 10));
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; const f = sph(M(0x5cb456, 0.8), 0.3 + Math.cos(a) * 0.55, 2.3, Math.sin(a) * 0.55, 0.6, 0.06, 0.24); f.rotation.y = -a; f.rotation.z = -0.4; g.add(f); }
    for (let k = 0; k < 3; k++) g.add(sph(M(0x7a5434), 0.3 + Math.cos(k * 2) * 0.12, 2.18, Math.sin(k * 2) * 0.12, 0.1));
    return g;
  }
  if (kind === 'pine') {
    g.add(cyl(trunk, 0, 0, 0, 0.13, 0.5, 0.1, 8));
    const c = season === 'hiver' ? 0x4e8a6a : 0x3c9a6a;
    for (let k = 0; k < 3; k++) { const cn = new THREE.Mesh(new THREE.ConeGeometry(0.85 - k * 0.22, 0.95, 10), M(c, 0.85)); cn.position.y = 0.85 + k * 0.55; cn.castShadow = true; g.add(cn); if (season === 'hiver') { const sn = new THREE.Mesh(new THREE.ConeGeometry(0.5 - k * 0.13, 0.35, 10), M(0xffffff, 0.9)); sn.position.y = 1.2 + k * 0.55; g.add(sn); } }
    return g;
  }
  g.add(cyl(trunk, 0, 0, 0, 0.14, 1.1, 0.1, 10));
  const leafC = kind === 'cherry' && season === 'printemps' ? 0xffb8d0 : (season === 'automne' ? L[seed % 3] : L[seed % 2]);
  const lm = M(leafC, 0.85);
  const blobs: [number, number, number, number][] = [[0, 1.55, 0, 0.75], [0.42, 1.45, 0.1, 0.5], [-0.4, 1.48, 0.05, 0.5], [0.05, 1.5, 0.4, 0.48], [0, 1.95, 0, 0.45], [0, 1.5, -0.38, 0.48]];
  for (const [x, y, z, r] of blobs) g.add(sph(lm, x, y, z, r, r * 0.9, r));
  if (season === 'hiver') for (const [x, y, z, r] of blobs.slice(0, 5)) g.add(sph(M(0xffffff, 0.9), x, y + r * 0.6, z, r * 0.7, r * 0.3, r * 0.7));
  if (fruit !== undefined && season !== 'hiver') {
    const fg = new THREE.Group(); fg.name = 'fruits';
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.4; fg.add(sph(M(fruit, 0.4), Math.cos(a) * 0.62, 1.35, Math.sin(a) * 0.62, 0.12)); }
    g.add(fg);
  }
  return g;
}
export function stump() { const g = new THREE.Group(); g.add(cyl(M(0x9a6a44, 0.9), 0, 0, 0, 0.18, 0.22, 0.17, 12)); g.add(cyl(M(0xe0b884, 0.9), 0, 0.22, 0, 0.17, 0.01, 0.17, 12)); return g; }
export function sapling() { const g = new THREE.Group(); g.add(cyl(M(0x9a6a44), 0, 0, 0, 0.03, 0.4, 0.02, 6)); g.add(sph(M(0x7ccc6a), 0, 0.45, 0, 0.16)); return g; }

export function flower(color: number) {
  const g = new THREE.Group(); const stem = M(0x5cae4e);
  for (let k = 0; k < 3; k++) {
    const x = (Math.random() - 0.5) * 0.4, z = (Math.random() - 0.5) * 0.4;
    g.add(cyl(stem, x, 0, z, 0.012, 0.18, 0.012, 5));
    for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2; g.add(sph(M(color, 0.6), x + Math.cos(a) * 0.05, 0.2, z + Math.sin(a) * 0.05, 0.045, 0.02, 0.045)); }
    g.add(sph(M(0xffd84a, 0.6), x, 0.21, z, 0.03));
  }
  return g;
}
export function grassTuft(season: Season) {
  const g = new THREE.Group(); const c = season === 'hiver' ? 0xd8e4ea : season === 'automne' ? 0xb4b45a : 0x5eb04e;
  for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.25, 4), M(c)); b.position.set((Math.random() - 0.5) * 0.25, 0.12, (Math.random() - 0.5) * 0.25); b.rotation.z = (Math.random() - 0.5) * 0.5; g.add(b); }
  return g;
}
export function rock(big = false) { const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.DodecahedronGeometry(big ? 0.55 : 0.3, 1), M(0xa8a8b2, 0.9)); r.scale.set(1.2, 0.75, 1); r.position.y = big ? 0.3 : 0.15; r.castShadow = true; g.add(r); return g; }
let shellTex: THREE.Texture | null = null;
export function shell(kind: string) { return natureShell(kind); }
export function shellOld(kind: string) {
  const g = new THREE.Group();
  if (kind === 'etoile') {
    const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + Math.PI / 2, r = k % 2 ? 0.045 : 0.13; if (!k) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath();
    const st = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.02, bevelSegments: 4 }), M(0xff8a5a, 0.6)); st.rotation.x = -Math.PI / 2; st.position.y = 0.02; g.add(st);
    for (let k = 0; k < 5; k++) for (let d = 1; d <= 3; d++) { const a = (k / 5) * Math.PI * 2 + Math.PI / 2; g.add(sph(M(0xffd0a0, 0.5), Math.cos(a) * d * 0.03, 0.058, -Math.sin(a) * d * 0.03, 0.009)); }
  } else if (kind === 'conque') {
    const pts: THREE.Vector2[] = []; for (let k = 0; k <= 16; k++) { const t = k / 16; pts.push(new THREE.Vector2(0.075 * Math.sin(t * Math.PI * 0.95) * (1 - t * 0.55) + 0.004, t * 0.24 - 0.12)); }
    const c = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), M(0xffe2cc, 0.35)); c.rotation.z = Math.PI / 2; c.position.y = 0.075; g.add(c);
    for (let k = 0; k < 5; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.06 - k * 0.01, 0.008, 6, 18), M(0xf0b89a, 0.4)); r.rotation.y = Math.PI / 2; r.position.set(0.05 - k * 0.035, 0.075, 0); g.add(r); }
    const lip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10, 0, Math.PI), M(0xff9aa0, 0.3, { side: THREE.DoubleSide })); lip.scale.set(1.2, 0.8, 0.5); lip.position.set(-0.02, 0.07, 0.05); g.add(lip);
  } else {
    if (!shellTex) { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const x = cv.getContext('2d')!; const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#fff3ea'); gr.addColorStop(1, '#ffb4a8'); x.fillStyle = gr; x.fillRect(0, 0, 128, 64); for (let i = 0; i < 128; i += 10) { x.fillStyle = 'rgba(200,90,80,.35)'; x.fillRect(i, 0, 4, 64); } for (let j = 10; j < 64; j += 12) { x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, j, 128, 2); } shellTex = new THREE.CanvasTexture(cv); shellTex.colorSpace = THREE.SRGBColorSpace; }
    const fan = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 10, -Math.PI * 0.4, Math.PI * 0.8, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: shellTex, roughness: 0.45, side: THREE.DoubleSide }));
    fan.scale.set(1, 0.35, 1); fan.rotation.y = Math.PI; fan.position.set(0, 0.0, 0.05); g.add(fan);
    const ears = M(0xffc8bc, 0.45); for (const s2 of [-1, 1]) { const e = box(ears, s2 * 0.025, 0.01, 0.06, 0.04, 0.012, 0.03); e.rotation.y = s2 * 0.3; g.add(e); }
  }
  return g;
}
export function digSpot() { const g = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = box(M(0x6e4c34), 0, 0.012, 0, 0.45, 0.01, 0.05); b.rotation.y = (k * Math.PI) / 4; g.add(b); } return g; }
export function hole() { const g = new THREE.Group(); g.add(cyl(M(0x4a3222), 0, 0, 0, 0.32, 0.02, 0.32, 16)); g.add(sph(M(0x8a6040), 0.35, 0.05, 0.1, 0.12, 0.06, 0.1)); return g; }
export function moneySpot() { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), M(0xffe680, 0.3, { emissive: 0xffc030, emissiveIntensity: 0.6 })); s.rotation.x = -Math.PI / 2; s.position.y = 0.02; g.add(s); return g; }
export function weed() { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), M(0x6a9a3a)); b.position.set(Math.cos(k) * 0.08, 0.1, Math.sin(k) * 0.08); b.rotation.z = Math.cos(k * 2) * 0.4; g.add(b); } return g; }

// ---------- chemins, clôtures, ponts ----------
export const PATHS: Record<string, { name: string; color: number; color2: number; pat?: number }> = {
  terre: { name: 'Terre', color: 0xc49a68, color2: 0xae8456 }, sable: { name: 'Sable', color: 0xf2dca4, color2: 0xe6cc8e }, herbe_sombre: { name: 'Herbe foncée', color: 0x4e9a3e, color2: 0x5aa84a },
  gravier: { name: 'Gravier', color: 0xc8c0b0, color2: 0x9a9284, pat: 5 },
  paves: { name: 'Pavés gris', color: 0xb4b2b0, color2: 0x8e8c8a, pat: 1 }, paves_ocre: { name: 'Pavés ocre', color: 0xd2b48a, color2: 0xb09068, pat: 1 },
  briques: { name: 'Briques', color: 0xcb8a6e, color2: 0xad6b54, pat: 2 }, briques_chevrons: { name: 'Briques en chevrons', color: 0xc9977a, color2: 0xa9715a, pat: 6 },
  dalles_pierre: { name: 'Dalles de pierre', color: 0xc8c0ae, color2: 0xa8a090, pat: 3 }, dalles_ardoise: { name: 'Dalles d\'ardoise', color: 0x7a8088, color2: 0x5e646c, pat: 3 },
  pierre_moussue: { name: 'Pierre moussue', color: 0xaaa898, color2: 0x7a9a5a, pat: 3 }, pierre_taillee: { name: 'Pierre de taille', color: 0xdcd2bc, color2: 0xc4b89e, pat: 7 },
  dalles: { name: 'Planches', color: 0xc8925a, color2: 0xa47444, pat: 4 },
};
export function pathTile(kind: string) {
  const p = PATHS[kind] || PATHS.terre; const g = new THREE.Group();
  if (kind === 'terre') { const t = box(M(p.color, 0.95), 0, 0.012, 0, 0.98, 0.02, 0.98); t.castShadow = false; g.add(t); return g; }
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const t = rbox(M((a + b) % 2 ? p.color : p.color2, 0.8), -0.24 + a * 0.48, 0.0, -0.24 + b * 0.48, 0.44, 0.03, 0.44, 0.05); t.castShadow = false; g.add(t); }
  return g;
}
export function fence() { const g = new THREE.Group(); const w = M(0xc8925a); for (const x of [-0.42, 0.42]) g.add(cyl(w, x, 0, 0, 0.05, 0.55, 0.05, 8)); g.add(box(w, 0, 0.42, 0, 1, 0.07, 0.05)); g.add(box(w, 0, 0.22, 0, 1, 0.07, 0.05)); return g; }
/** chapeaux des 4 piliers du pont : posés sur le pilier (ils flottaient 9 cm au-dessus) */
let capGeo: THREE.BufferGeometry | null = null;
function lowCaps(src: THREE.BufferGeometry) {
  if (capGeo) return capGeo; capGeo = src.clone(); const P = capGeo.attributes.position as any;
  for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) > 2.6 && P.getY(i) > 0.755) P.setY(i, P.getY(i) - 0.09);
  return capGeo;
}
/** pont en pierre en dos d'âne : tablier en blocs qui suit l'arc de marche, voûte, parapets à couvertine, piliers aux 4 coins */
export function bridge(len: number, alongX: boolean) {
  if (hasModel('BR_pierre')) { const g = new THREE.Group(); const m = rawModel('BR_pierre'); m.scale.set(len / 6, 1, 1); m.traverse((o: any) => { if (o.isMesh) { o.geometry = lowCaps(o.geometry); o.castShadow = o.receiveShadow = true; } }); g.add(m); if (!alongX) g.rotation.y = Math.PI / 2; return g; }
  const g = new THREE.Group(); const stone = M(0xb9b6ae, 0.85), stoneL = M(0xd2cec4, 0.8), stoneD = M(0x8e8a82, 0.9), pave = M(0xa8a49a, 0.85);
  const arc = (t: number) => 0.25 * (1 - t * t); const n = Math.max(8, Math.round(len * 3));
  for (let i = 0; i < n; i++) { const t0 = i / n * 2 - 1, t1 = (i + 1) / n * 2 - 1, tm = (t0 + t1) / 2; const x0 = t0 * len / 2, x1 = t1 * len / 2; const a = Math.atan2(arc(t1) - arc(t0), x1 - x0);
    const blk = box(i % 2 ? pave : stone, (x0 + x1) / 2, arc(tm) - 0.06, 0, (x1 - x0) * 1.02, 0.14, 1.66); blk.rotation.z = a; g.add(blk);
    for (const sz of [-1, 1]) { const wall = box(i % 3 ? stone : stoneD, (x0 + x1) / 2, arc(tm) + 0.18, sz * 0.9, (x1 - x0) * 1.03, 0.5, 0.2); wall.rotation.z = a; g.add(wall);
      const cap = box(stoneL, (x0 + x1) / 2, arc(tm) + 0.46, sz * 0.9, (x1 - x0) * 1.04, 0.07, 0.28); cap.rotation.z = a; g.add(cap); } }
  // voûte sous le tablier
  const sh = new THREE.Shape(); sh.moveTo(-len / 2, -0.12); for (let k = 0; k <= 16; k++) { const t = k / 16 * 2 - 1; sh.lineTo(t * len / 2, arc(t) - 0.12); } sh.lineTo(len / 2, -0.9);
  for (let k = 16; k >= 0; k--) { const t = k / 16 * 2 - 1; sh.lineTo(t * len * 0.38, -0.9 + 0.55 * (1 - t * t)); } sh.lineTo(-len / 2, -0.9); sh.closePath();
  const vault = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.9, bevelEnabled: false }), stoneD); vault.position.z = -0.95; vault.castShadow = vault.receiveShadow = true; g.add(vault);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { g.add(rbox(stone, sx * (len / 2 + 0.05), -0.3, sz * 0.9, 0.34, 1.05, 0.34, 0.03)); g.add(rbox(stoneL, sx * (len / 2 + 0.05), 0.75, sz * 0.9, 0.42, 0.1, 0.42, 0.03)); g.add(sph(stoneL, sx * (len / 2 + 0.05), 0.9, sz * 0.9, 0.12)); }
  if (!alongX) g.rotation.y = Math.PI / 2;
  return g;
}

// ---------- bâtiments ----------
function windowM() { return M(0xfff0b4, 0.3, { emissive: 0xffd480, emissiveIntensity: 0.35 }); }
function door(g: THREE.Group, x: number, z: number, w = 0.8, h = 1.3, color = 0x8a5a36) { g.add(rbox(M(color, 0.6), x, 0, z, w, h, 0.1, 0.05)); g.add(sph(M(0xffd060, 0.3, { metalness: 0.6 }), x + w * 0.3, h * 0.5, z + 0.07, 0.04)); }
function win(g: THREE.Group, x: number, y: number, z: number, w = 0.7, h = 0.6) { g.add(rbox(M(0xffffff, 0.6), x, y - h / 2 - 0.06, z, w + 0.14, h + 0.12, 0.08, 0.04)); g.add(box(windowM(), x, y, z + 0.05, w, h, 0.04)); g.add(box(M(0xffffff), x, y, z + 0.08, 0.04, h, 0.02)); }

export function house(wall: number, roofC: number, doorC = 0x6ea0e0) {
  const g = new THREE.Group();
  g.add(rbox(M(0xd8c4a4, 0.9), 0, 0, 0, 3.4, 0.2, 3.0, 0.08));
  g.add(rbox(M(wall, 0.85), 0, 0.2, 0, 3.0, 1.8, 2.6, 0.12));
  g.add(roof(M(roofC, 0.7), 3.0, 2.6, 1.3, 2.0, 0.3));
  door(g, 0, 1.33, 0.75, 1.25, doorC); win(g, -0.95, 1.2, 1.33); win(g, 0.95, 1.2, 1.33);
  g.add(cyl(M(0xb0b0ba), 0.8, 2.5, -0.5, 0.17, 0.8, 0.17, 10));
  // jardinières fleuries
  for (const x of [-0.95, 0.95]) { g.add(rbox(M(0xc48c56), x, 0.75, 1.45, 0.8, 0.18, 0.22, 0.04)); for (let k = 0; k < 4; k++) g.add(sph(M([0xff7aa8, 0xfff07a, 0xff9a5a, 0xb48cf0][k], 0.6), x - 0.3 + k * 0.2, 1.0, 1.45, 0.07)); }
  // boîte aux lettres
  const mb = new THREE.Group(); mb.add(cyl(M(0x8a5a36), 0, 0, 0, 0.04, 0.8, 0.04, 6)); mb.add(rbox(M(roofC, 0.6), 0, 0.8, 0, 0.25, 0.22, 0.34, 0.06)); mb.position.set(-2.0, 0, 1.9); g.add(mb);
  return g;
}
export function townHall() {
  const g = new THREE.Group(); g.scale.setScalar(0.86); const wall = M(0xfaf0dc, 0.85), roofM = M(0x5aa078, 0.7), trim = M(0xffffff, 0.6);
  g.add(rbox(M(0xc8b090, 0.9), 0, 0, 0, 10.4, 0.3, 7.4, 0.1));
  g.add(rbox(wall, 0, 0.3, 0, 9.6, 3.2, 6.6, 0.15));
  g.add(roof(roofM, 9.6, 6.6, 2.4, 3.5, 0.4));
  // tour de l'horloge et drapeau
  g.add(rbox(wall, 0, 5.2, 0.3, 2.0, 2.4, 2.0, 0.1));
  const clock = cyl(M(0xffffff, 0.4), 0, 6.3, 1.32, 0.6, 0.08, 0.6, 24); clock.rotation.x = Math.PI / 2; clock.position.set(0, 6.4, 1.35); g.add(clock);
  g.add(box(M(0x3c3434), 0, 6.55, 1.42, 0.05, 0.4, 0.02)); g.add(box(M(0x3c3434), 0.12, 6.4, 1.42, 0.28, 0.05, 0.02));
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.6, 4), roofM); spire.position.set(0, 8.4, 0.3); spire.rotation.y = Math.PI / 4; g.add(spire);
  g.add(cyl(M(0x8a5a36), 0, 9.2, 0.3, 0.04, 1.4, 0.04, 6)); g.add(box(M(0xf0705f, 0.7), 0.4, 10.25, 0.3, 0.75, 0.45, 0.03));
  // porche à colonnes
  for (const x of [-2.2, -0.75, 0.75, 2.2]) g.add(cyl(trim, x, 0.3, 4.0, 0.2, 2.9, 0.2, 16));
  g.add(rbox(roofM, 0, 3.2, 4.0, 5.6, 0.25, 1.6, 0.08));
  door(g, 0, 3.32, 1.6, 2.1, 0x7a4a2a); win(g, -3.2, 2.0, 3.32, 1.2, 1.0); win(g, 3.2, 2.0, 3.32, 1.2, 1.0);
  for (const x of [-3.6, 3.6]) win(g, x, 2.0, -3.32 + 0.0, 0.9, 0.8);
  // panneau
  g.add(rbox(M(0x8a5a36), 0, 2.85, 4.55, 2.6, 0.5, 0.1, 0.04));
  return g;
}
export function shopBuilding() {
  const g = new THREE.Group(); g.scale.setScalar(0.85); const wall = M(0xfff2d6, 0.85);
  g.add(rbox(M(0xc8b090, 0.9), 0, 0, 0, 7.4, 0.25, 5.6, 0.1));
  g.add(rbox(wall, 0, 0.25, 0, 6.8, 2.8, 5.0, 0.15));
  g.add(roof(M(0xf0a050, 0.7), 6.8, 5.0, 1.8, 3.05, 0.35));
  // auvent rayé
  for (let i = 0; i < 10; i++) { const a = box(M(i % 2 ? 0xf0705f : 0xfff8ec, 0.7), -3.0 + i * 0.66 + 0.33, 2.4, 3.05, 0.66, 0.06, 1.2); a.rotation.x = 0.35; g.add(a); }
  door(g, 1.6, 2.53, 1.2, 1.9, 0x6a9ad0); win(g, -1.4, 1.4, 2.53, 2.2, 1.3);
  // étal de fruits
  g.add(rbox(M(0xc48c56), -1.4, 0.5, 3.4, 2.2, 0.15, 0.7, 0.04));
  for (let k = 0; k < 8; k++) g.add(sph(M([0xff9a7a, 0xe84a4a, 0xffa040, 0xc8dc5a][k % 4], 0.4), -2.2 + k * 0.22, 0.75, 3.4, 0.1));
  g.add(rbox(M(0x8a5a36), 0, 3.3, 2.58, 2.4, 0.5, 0.1, 0.04));
  return g;
}
export function museumBuilding() {
  if (hasModel('B_musee')) { const g = new THREE.Group(); g.add(rawModel('B_musee')); return g; }
  // plus compact (8 × 6) : façade à colonnes, petit dôme
  const g = new THREE.Group(); const wall = M(0xf6f0e4, 0.85), roofM = M(0x9a84d8, 0.7), col = M(0xffffff, 0.6);
  g.add(rbox(M(0xbcb4a8, 0.9), 0, 0, 0, 8.2, 0.3, 6.2, 0.1));
  for (let k = 0; k < 3; k++) g.add(rbox(M(0xd4ccc0, 0.9), 0, 0, 3.2 + k * 0.3, 3.0, 0.3 - k * 0.09, 0.34, 0.05));
  g.add(rbox(wall, 0, 0.3, 0, 7.4, 2.8, 5.4, 0.15));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.0, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), roofM); dome.position.set(0, 3.1, -0.4); dome.scale.set(1, 0.8, 1); dome.castShadow = true; g.add(dome);
  g.add(cyl(M(0xffd060, 0.3, { metalness: 0.6 }), 0, 4.65, -0.4, 0.09, 0.45, 0.05, 10));
  for (let k = 0; k < 4; k++) g.add(cyl(col, -2.4 + k * 1.6, 0.3, 3.0, 0.2, 2.7, 0.18, 16));
  g.add(rbox(wall, 0, 3.0, 3.0, 6.2, 0.35, 0.9, 0.06));
  const ped = new THREE.Shape(); ped.moveTo(-3.3, 0); ped.lineTo(3.3, 0); ped.lineTo(0, 1.0); ped.lineTo(-3.3, 0);
  const pg = new THREE.Mesh(new THREE.ExtrudeGeometry(ped, { depth: 0.9, bevelEnabled: false }), roofM); pg.position.set(0, 3.35, 2.55); pg.castShadow = true; g.add(pg);
  const sign = cyl(M(0xffd480, 0.4), 0, 0, 0, 0.3, 0.05, 0.3, 20); sign.rotation.x = Math.PI / 2; sign.position.set(0, 3.75, 3.47); g.add(sign);
  door(g, 0, 2.72, 1.3, 2.0, 0x6a4a3a); win(g, -2.5, 1.6, 2.72, 0.9, 0.9); win(g, 2.5, 1.6, 2.72, 0.9, 0.9);
  return g;
}
export function tent(color: number, lvl = 0) {
  if (hasModel('G_tente_verte')) { // vraie tente de camping 3D ; niveau 1 : place aménagée autour
    const g = new THREE.Group(); const fit = (o: THREE.Object3D, w: number) => { const bb = new THREE.Box3().setFromObject(o); const sz = bb.getSize(new THREE.Vector3()); o.scale.multiplyScalar(w / Math.max(sz.x, sz.z, 0.01)); return o; };
    const t = fit(rawModel(color === 0x5a8ae0 ? 'G_tente_bleue' : 'G_tente_jaune'), 3.4); g.add(t);
    const ln = fit(rawModel('G_lanterne_pierre'), 0.5); ln.position.set(1.9, 0, 0.9); g.add(ln);
    if (lvl >= 1) { const pv = fit(rawModel('G_panneau_bienvenue'), 0.9); pv.position.set(-1.9, 0, 1.8); g.add(pv); const l2 = fit(rawModel('G_lanterne_pierre'), 0.5); l2.position.set(-1.9, 0, 0.6); g.add(l2);
      for (const x of [-1.2, 1.2]) { const b = fit(rawModel('G_banc_rondin'), 1.2); b.position.set(x, 0, 2.4); b.rotation.y = Math.PI / 2; g.add(b); } }
    return g;
  }
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.0, 4, 1, true), M(color, 0.8, { side: THREE.DoubleSide })); t.position.y = 1.0; t.rotation.y = Math.PI / 4; t.castShadow = true; g.add(t);
  g.add(box(M(0x3c2a22), 0, 0.5, 1.12, 0.7, 1.0, 0.02));
  // feu de camp
  const fire = new THREE.Group(); for (let k = 0; k < 5; k++) { const l = cyl(M(0x8a5a36), 0, 0, 0, 0.04, 0.5, 0.04, 6); l.rotation.z = Math.PI / 2; l.rotation.y = (k / 5) * Math.PI; l.position.y = 0.05; fire.add(l); }
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 8), M(0xffa040, 0.5, { emissive: 0xff7020, emissiveIntensity: 1.2 })); fl.position.y = 0.25; fl.name = 'flame'; fire.add(fl);
  fire.position.set(0, 0, 2.4); g.add(fire);
  for (const x of [-0.9, 0.9]) { const log = cyl(M(0x9a6a44), 0, 0, 0, 0.16, 0.9, 0.16, 10); log.rotation.z = Math.PI / 2; log.position.set(x, 0.16, 3.2); g.add(log); }
  return g;
}
export function pier(len: number) {
  const g = new THREE.Group(); const w = M(0xc48c56, 0.8), d = M(0x8a5a36, 0.8);
  for (let i = 0; i < len * 2; i++) g.add(box(w, 0, 0.05, i * 0.5, 1.8, 0.1, 0.46));
  for (let i = 0; i < len * 2; i += 2) for (const s of [-1, 1]) g.add(cyl(d, s * 0.85, -1.0, i * 0.5, 0.09, 1.2, 0.09, 10));
  // bateau
  const boat = new THREE.Group(); boat.add(sph(M(0xfffaf0, 0.6), 0, 0, 0, 0.7, 0.35, 1.5)); boat.add(box(M(0x4a96dc, 0.5), 0, 0.2, 0, 1.4, 0.1, 2.8));
  boat.add(cyl(M(0x8a5a36), 0, 0.2, 0.2, 0.04, 2.0, 0.04, 8)); const sail = box(M(0xfffcf0, 0.8), 0, 1.3, -0.25, 0.03, 1.4, 0.9); boat.add(sail);
  boat.position.set(2.3, -0.1, len - 1.5); boat.name = 'boat'; g.add(boat);
  return g;
}
export function bench() { const g = new THREE.Group(); const w = M(0xc48c56, 0.8), d = M(0x6a5a5a, 0.6); g.add(box(w, 0, 0.42, 0, 1.4, 0.07, 0.45)); g.add(box(w, 0, 0.72, -0.2, 1.4, 0.3, 0.06)); for (const x of [-0.6, 0.6]) g.add(box(d, x, 0.2, 0, 0.06, 0.42, 0.42)); return g; }
export function lamp() { const g = new THREE.Group(); g.add(cyl(M(0x4a4a56, 0.5), 0, 0, 0, 0.06, 2.2, 0.05, 8)); g.add(sph(M(0xfff4c8, 0.3, { emissive: 0xffe090, emissiveIntensity: 0.9 }), 0, 2.35, 0, 0.2)); return g; }
export function fountain() {
  const g = new THREE.Group(); const st = M(0xd8d4cc, 0.8);
  g.add(cyl(st, 0, 0, 0, 1.4, 0.45, 1.4, 28)); g.add(cyl(M(0x6cd2e6, 0.1, { transparent: true, opacity: 0.85 }), 0, 0.3, 0, 1.25, 0.12, 1.25, 28));
  g.add(cyl(st, 0, 0.4, 0, 0.18, 0.9, 0.18, 12)); g.add(cyl(st, 0, 1.3, 0, 0.6, 0.15, 0.6, 20)); g.add(sph(M(0xbfefff, 0.1, { transparent: true, opacity: 0.7 }), 0, 1.6, 0, 0.18, 0.3, 0.18));
  return g;
}
export function balloon() {
  let b = new THREE.Group();
  b.add(
    sph(M(0xef655e, 0.22), 0, 1, 0, 0.425, 0.49, 0.425),
    sph(M(0xffdfca), -0.176, 1.22, 0.303, 0.045, 0.089, 0.025),
    cyl(M(0xffecd4), 0, 0.17, 0, 0.008, 0.42),
    paquet22(),
  );
  return b;
}
export function butterfly(color: number) { const g = new THREE.Group(); for (const s of [-1, 1]) { const w = sph(M(color, 0.4, { side: THREE.DoubleSide }), s * 0.07, 0, 0, 0.08, 0.01, 0.06); w.name = s < 0 ? 'wl' : 'wr'; g.add(w); } g.add(sph(M(0x222222), 0, 0, 0, 0.012, 0.012, 0.05)); return g; }
export function fishShadow(size: number) {
  // petite ombre ovale + queue (plus grosse selon le poisson)
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: 0x0c2a3a, transparent: true, opacity: 0.5, depthWrite: false });
  const r = 0.07 + size * 0.035; const b = new THREE.Mesh(new THREE.CircleGeometry(r, 16), m); b.rotation.x = -Math.PI / 2; b.scale.set(1, 1.9, 1); g.add(b);
  const t = new THREE.Mesh(new THREE.CircleGeometry(r * 0.55, 3), m); t.rotation.x = -Math.PI / 2; t.position.z = r * 2.1; g.add(t); g.renderOrder = 3; return g;
}
export function bobber() { const g = new THREE.Group(); g.add(sph(M(0xf04a4a, 0.3), 0, 0.05, 0, 0.06)); g.add(sph(M(0xffffff, 0.3), 0, 0.0, 0, 0.061, 0.03, 0.061)); return g; }

// ---------- îles à thème, aéroport ----------
export function bamboo(seed = 0) {
  const g = new THREE.Group(); const c = M(0x8ac86a, 0.6), n = M(0x6aa850, 0.6), lf = M(0x7cc85a, 0.8);
  for (let k = 0; k < 5; k++) {
    const a = k * 1.3 + seed, x = Math.cos(a) * 0.22, z = Math.sin(a) * 0.22, hgt = 2.2 + ((seed * 7 + k * 3) % 5) * 0.25;
    for (let y = 0; y < hgt; y += 0.45) { g.add(cyl(c, x, y, z, 0.06, 0.42, 0.06, 8)); g.add(cyl(n, x, y + 0.41, z, 0.068, 0.04, 0.068, 8)); }
    for (let l = 0; l < 3; l++) { const f = sph(lf, x + Math.cos(a + l * 2) * 0.25, hgt - 0.2 - l * 0.35, z + Math.sin(a + l * 2) * 0.25, 0.28, 0.04, 0.09); f.rotation.y = a + l * 2; f.rotation.z = -0.4; g.add(f); }
  }
  return g;
}
export function bananaTree() {
  const g = tree('ete', 'palm'); const fg = new THREE.Group(); fg.name = 'fruits';
  for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 6, 10, Math.PI * 0.8), M(0xffe060, 0.5)); b.position.set(0.25, 1.95 - k * 0.06, 0.15 + k * 0.03); b.rotation.set(0, 0.3 * k, 1.4); fg.add(b); }
  g.add(fg); return g;
}
export function mushroom(kind: string) {
  const g = new THREE.Group(); const cap = kind === 'champi_rouge' ? 0xe8443a : kind === 'champi_rare' ? 0x8af0ff : 0xa06a3a;
  g.add(cyl(M(0xfaf0dc, 0.8), 0, 0, 0, 0.06, 0.18, 0.05, 10));
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(cap, 0.5, kind === 'champi_rare' ? { emissive: 0x2ab0d0, emissiveIntensity: 0.8 } : {})); c.position.y = 0.17; c.castShadow = true; g.add(c);
  if (kind === 'champi_rouge') for (let k = 0; k < 5; k++) g.add(sph(M(0xffffff), Math.cos(k * 1.3) * 0.09, 0.27 - (k % 2) * 0.03, Math.sin(k * 1.3) * 0.09, 0.025));
  return g;
}
export function crystal() { const g = new THREE.Group(); const m = M(0xbfe8ff, 0.1, { transparent: true, opacity: 0.85, emissive: 0x4a8ab0, emissiveIntensity: 0.4 }); for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.16 + k * 0.03, 0), m); c.scale.set(0.6, 1.6, 0.6); c.position.set(Math.cos(k * 1.7) * 0.12, 0.22, Math.sin(k * 1.7) * 0.12); c.rotation.z = (k - 1.5) * 0.25; c.castShadow = true; g.add(c); } return g; }
export function snowflakeItem() { const g = new THREE.Group(); const m = M(0xffffff, 0.3, { emissive: 0x9ad8ff, emissiveIntensity: 0.4 }); for (let k = 0; k < 3; k++) { const b = box(m, 0, 0.19, 0, 0.36, 0.04, 0.04); b.rotation.z = (k * Math.PI) / 3; g.add(b); } g.userData.spin = true; return g; }
export function rareFlower(color: number) { const g = flower(color); g.scale.setScalar(1.25); return g; }
export function boardwalk(len: number) {
  // passerelle en bois vers le sud (+z), posée sur pilotis
  const g = new THREE.Group(); const w = M(0xc8925a, 0.8), d = M(0x8a5a36, 0.8);
  for (let i = 0; i < len * 2; i++) g.add(box(w, 0, 0.05, i * 0.5 + 0.25, 1.9, 0.09, 0.44));
  for (let i = 0; i < len; i += 1) for (const s2 of [-1, 1]) g.add(cyl(d, s2 * 0.9, -1.4, i + 0.25, 0.08, 1.9, 0.08, 8));
  for (const s2 of [-1, 1]) { g.add(box(d, s2 * 0.95, 0.55, len / 2, 0.06, 0.06, len)); for (let i = 0; i <= len; i += 1) g.add(cyl(d, s2 * 0.95, 0, i, 0.04, 0.55, 0.04, 6)); }
  return g;
}
/** coque lisse : sections elliptiques [position le long de l'axe z, centre y, demi-largeur, demi-hauteur], sur une plage d'angles (0 = droite, 90° = haut) */
export function coque(m: THREE.Material, st: [number, number, number, number][], a0 = 0, a1 = Math.PI * 2, plus = 0, seg = 28) {
  const c = new THREE.CatmullRomCurve3(st.map((q) => new THREE.Vector3(q[1], q[2], q[3])), false, 'centripetal'), z = (u: number) => { const f = u * (st.length - 1), k = Math.min(st.length - 2, Math.floor(f)); return st[k][0] + (st[k + 1][0] - st[k][0]) * (f - k); };
  const n = (st.length - 1) * 6, P: number[] = [], I: number[] = [], v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { const u = i / n; c.getPoint(u, v); for (let k = 0; k <= seg; k++) { const a = a0 + ((a1 - a0) * k) / seg; P.push(Math.cos(a) * (Math.max(0, v.y) + plus), v.x + Math.sin(a) * (Math.max(0, v.z) + plus), z(u)); if (i && k) { const q = i * (seg + 1) + k; I.push(q - seg - 2, q - 1, q, q - seg - 2, q, q - seg - 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); g.computeVertexNormals();
  if (st[st.length - 1][0] > st[0][0]) { const x = g.index!.array as any; for (let k = 0; k < x.length; k += 3) { const t = x[k]; x[k] = x[k + 1]; x[k + 1] = t; } g.computeVertexNormals(); }
  const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o;
}
/** hydravion à aile haute (nez vers +z, flotteurs à moitié dans l'eau) : coque lisse, pare-brise, hublots cerclés, hélice à trois pales nommée « prop » */
export function seaplane(color = 0xf0705f) {
  const g = new THREE.Group(), body = M(0xfffaf0, 0.45), acc = M(color, 0.5), metal = M(0x9aa0aa, 0.4, { metalness: 0.4 }), noir = M(0x3a3e48, 0.5), glass = M(0x3f7ea8, 0.12, { metalness: 0.25, emissive: 0x2a5c80, emissiveIntensity: 0.35 }), or = M(0xf6c04a, 0.4);
  const strut = (a: number[], b: number[], r = 0.03, m = metal) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), m); c.position.copy(A).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.castShadow = true; g.add(c); };
  const F: [number, number, number, number][] = [[-2.1, 1.22, 0.02, 0.03], [-1.95, 1.2, 0.07, 0.1], [-1.4, 1.12, 0.17, 0.21], [-0.7, 1.05, 0.33, 0.36], [0, 1.03, 0.43, 0.45], [0.6, 1.02, 0.43, 0.45], [1.1, 0.99, 0.37, 0.37], [1.4, 0.97, 0.32, 0.32]];
  g.add(coque(body, F), coque(acc, F, Math.PI * 1.07, Math.PI * 1.93, 0.012), coque(or, F, Math.PI * 1.03, Math.PI * 1.075, 0.014, 4), coque(or, F, Math.PI * 1.925, Math.PI * 1.97, 0.014, 4));
  // capot du moteur, casserole et hélice
  g.add(coque(acc, [[1.32, 0.97, 0.335, 0.335], [1.4, 0.97, 0.36, 0.36], [1.56, 0.97, 0.35, 0.35], [1.63, 0.97, 0.29, 0.29]])); const ent = cyl(noir, 0, 0, 0, 0.29, 0.02, 0.29, 28); ent.rotation.x = Math.PI / 2; ent.position.set(0, 0.97, 1.6); g.add(ent);
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; g.add(sph(metal, Math.cos(a) * 0.19, 0.97 + Math.sin(a) * 0.19, 1.615, 0.04, 0.04, 0.02)); }
  for (const s of [-1, 1]) strut([s * 0.3, 0.76, 1.42], [s * 0.36, 0.7, 1.1], 0.035);
  // pare-brise (deux vitres) et hublots cerclés
  const V: [number, number, number, number][] = [[0.22, 1.05, 0.43, 0.47], [0.5, 1.05, 0.42, 0.46], [0.86, 1.02, 0.4, 0.41]]; for (const [a, b] of [[0.17, 0.485], [0.515, 0.83]]) g.add(coque(glass, V, Math.PI * a, Math.PI * b, 0.018, 12)); g.add(coque(body, [[0.18, 1.05, 0.43, 0.47], [0.24, 1.05, 0.43, 0.47]], Math.PI * 0.14, Math.PI * 0.86, 0.03, 16), coque(body, [[0.84, 1.02, 0.4, 0.41], [0.9, 1.015, 0.4, 0.405]], Math.PI * 0.14, Math.PI * 0.86, 0.028, 16));
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const z = -0.02 - k * 0.34, x = [0.43, 0.4, 0.33][k]; const h = new THREE.Group(); h.add(cyl(body, 0, 0, 0, 0.115, 0.03, 0.11, 22), cyl(glass, 0, 0.012, 0, 0.085, 0.03, 0.08, 22)); h.position.set(s * (x - 0.012), 1.14, z); h.rotation.set(0, [0, 0.12, 0.26][k] * s, -s * Math.PI / 2 + s * 0.12); g.add(h); }
  // aile : profil arrondi, effilée vers les bouts, liseré clair et volets
  const aile = (m: THREE.Material, w: number, c: number, e: number, x0 = -w, x1 = w, plus = 0) => { const o = coque(m, [[x0, 0, e * 0.35, c * 0.55], [x0 + 0.08, 0, e * 0.8, c * 0.88], [x0 + (x1 - x0) * 0.2, 0, e * 0.95, c * 0.97], [(x0 + x1) / 2, 0, e, c], [x0 + (x1 - x0) * 0.8, 0, e * 0.95, c * 0.97], [x1 - 0.08, 0, e * 0.8, c * 0.88], [x1, 0, e * 0.35, c * 0.55]], 0, Math.PI * 2, plus, 20); const h = new THREE.Group(); h.add(o); return h; };
  { const a = aile(acc, 2.25, 0.45, 0.075); a.rotation.set(0, Math.PI / 2, Math.PI / 2); a.rotation.set(0, 0, 0); const w = new THREE.Group(); w.add(a); a.rotation.set(0, Math.PI / 2, 0); a.children[0].rotation.z = Math.PI / 2; w.position.set(0, 1.5, 0.12); g.add(w); }
  for (const s of [-1, 1]) { g.add(rbox(body, s * 1.72, 1.49, 0.12, 0.16, 0.165, 0.86, 0.06)); g.add(box(noir, s * 1.0, 1.565, -0.2, 0.95, 0.006, 0.014)); strut([s * 0.4, 0.86, 0.2], [s * 1.45, 1.45, 0.25]); strut([s * 0.4, 0.86, 0.0], [s * 1.45, 1.45, -0.05]); g.add(sph(M(s < 0 ? 0xe84a4a : 0x5ad08a, 0.3, { emissive: s < 0 ? 0xc02020 : 0x208a50, emissiveIntensity: 0.6 }), s * 2.24, 1.5, 0.16, 0.045)); }
  g.add(rbox(body, 0, 1.4, 0.1, 0.5, 0.1, 0.66, 0.05));
  // empennage : dérive avec un cœur, plan horizontal
  { const s = new THREE.Shape(); s.moveTo(0.42, 0); s.lineTo(-0.2, 0); s.quadraticCurveTo(-0.28, 0.35, -0.24, 0.62); s.quadraticCurveTo(-0.2, 0.74, -0.06, 0.72); s.quadraticCurveTo(0.08, 0.68, 0.14, 0.42); s.quadraticCurveTo(0.2, 0.12, 0.42, 0); const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 3, curveSegments: 10 }), acc); o.rotation.y = -Math.PI / 2; o.position.set(0.025, 1.22, -1.78); o.castShadow = true; g.add(o);
    for (const k of [-1, 1]) { const h = new THREE.Shape(), r = 0.1; h.moveTo(0, -r); h.bezierCurveTo(-r * 0.5, -r * 0.5, -r * 1.15, 0, -r, r * 0.45); h.bezierCurveTo(-r * 0.9, r, -r * 0.2, r, 0, r * 0.45); h.bezierCurveTo(r * 0.2, r, r * 0.9, r, r, r * 0.45); h.bezierCurveTo(r * 1.15, 0, r * 0.5, -r * 0.5, 0, -r); const c = new THREE.Mesh(new THREE.ExtrudeGeometry(h, { depth: 0.008, bevelEnabled: false }), body); c.position.set(k * 0.05, 1.6, -1.84); c.rotation.y = k * Math.PI / 2; g.add(c); }
    const e = aile(acc, 0.78, 0.2, 0.04); e.rotation.y = Math.PI / 2; e.children[0].rotation.z = Math.PI / 2; const w = new THREE.Group(); w.add(e); w.position.set(0, 1.24, -1.72); g.add(w); }
  // flotteurs et jambes
  for (const s of [-1, 1]) { const f = new THREE.Group(), S: [number, number, number, number][] = [[-1.3, 0.27, 0.03, 0.03], [-1.1, 0.24, 0.1, 0.08], [-0.3, 0.2, 0.17, 0.15], [0.5, 0.2, 0.18, 0.16], [1.1, 0.24, 0.13, 0.12], [1.42, 0.32, 0.02, 0.02]]; f.add(coque(body, S), coque(acc, S, Math.PI * 1.02, Math.PI * 1.98, 0.01)); f.position.x = s * 0.78; g.add(f); g.add(rbox(noir, s * 0.78, 0.335, 0.15, 0.17, 0.02, 0.9, 0.008));
    strut([s * 0.78, 0.33, 0.6], [s * 0.3, 0.78, 0.5]); strut([s * 0.78, 0.33, -0.45], [s * 0.3, 0.8, -0.4]); strut([s * 0.78, 0.33, 0.6], [s * 0.3, 0.8, -0.4], 0.018); }
  strut([-0.78, 0.33, 0.6], [0.78, 0.33, 0.6], 0.024); strut([-0.78, 0.33, -0.45], [0.78, 0.33, -0.45], 0.024);
  const prop = new THREE.Group(); prop.position.set(0, 0.97, 1.68); prop.name = 'prop'; for (let k = 0; k < 3; k++) { const b = new THREE.Group(), l = sph(noir, 0, 0.3, 0, 0.06, 0.3, 0.018); l.rotation.y = 0.35; b.add(l, sph(or, 0, 0.555, 0, 0.034, 0.05, 0.02)); b.rotation.z = (k * Math.PI * 2) / 3; prop.add(b); } prop.add(sph(or, 0, 0, 0.03, 0.09, 0.09, 0.15)); g.add(prop);
  return bakeStatic(g) as THREE.Group;
}
export function airport() {
  // terminal sur pilotis au milieu de l'eau : plateforme 10 × 8, bâtiment, tour, manche à air
  const g = new THREE.Group(); const deck = M(0xc8925a, 0.8), post = M(0x8a5a36, 0.8);
  g.add(box(deck, 0, 0.0, 0, 10, 0.2, 8)); for (let x = -4.5; x <= 4.5; x += 3) for (let z = -3.5; z <= 3.5; z += 3.5) g.add(cyl(post, x, -1.6, z, 0.12, 1.6, 0.12, 8));
  g.add(rbox(M(0xfff4e0, 0.85), -1.2, 0.1, -1.0, 5.4, 2.4, 3.6, 0.15));
  g.add(roof(M(0x4a96dc, 0.7), 5.4, 3.6, 1.2, 2.5, 0.3)).position.set(-1.2, 0, -1.0);
  door(g, -1.2, 0.82, 1.1, 1.7, 0xf0a050); win(g, -3.0, 1.4, 0.82, 1.0, 0.7); win(g, 0.6, 1.4, 0.82, 1.0, 0.7);
  g.add(cyl(M(0xfff4e0, 0.85), 2.9, 0.1, -2.4, 0.5, 3.4, 0.45, 16)); g.add(cyl(M(0x8ad8ff, 0.1, { transparent: true, opacity: 0.8 }), 2.9, 3.5, -2.4, 0.62, 0.55, 0.62, 16)); g.add(cyl(M(0x4a96dc, 0.6), 2.9, 4.05, -2.4, 0.7, 0.15, 0.2, 16));
  g.add(cyl(post, 4.4, 0.1, 3.4, 0.04, 2.2, 0.04, 6)); const sock = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 10, 1, true), M(0xff7a3a, 0.7, { side: THREE.DoubleSide })); sock.rotation.z = Math.PI / 2; sock.position.set(4.75, 2.2, 3.4); sock.name = 'sock'; g.add(sock);
  g.add(rbox(M(0x8a5a36), -1.2, 2.25, 0.85, 2.2, 0.4, 0.08, 0.04));
  const pl = seaplane(); pl.position.set(3.6, -0.55, 6.2); pl.rotation.y = Math.PI / 2; pl.name = 'plane'; g.add(pl);
  return g;
}
export function dock() { const g = new THREE.Group(); const p = pier(4); g.add(p); p.getObjectByName('boat')?.removeFromParent(); const pl = seaplane(0x4a96dc); pl.position.set(-2.6, -0.55, 3.2); pl.name = 'plane'; g.add(pl); return g; }

// ---------- poissons, insectes, objets (pour montrer la prise, le musée, l'inventaire 3D) ----------
export function fishMesh(look, size = 1) {
  { const c3 = creatureMesh(look, size, realFish); if (c3) return c3; } // créatures refaites (creatures3d.ts)
  const g = new THREE.Group(),
    C = M(look.c, 0.35),
    C2 = M(look.c2 ?? 16777215, 0.4);
  M(look.c3 ?? look.c, 0.4);
  const E = M(1118481, 0.2),
    sc = 0.7 + size * 0.25,
    sh = look.shape ?? 'fish';
  if (sh === 'octo') {
    g.add(sph(C, 0, 0.12, 0, 0.14, 0.16, 0.13));
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2,
        t = sph(C2, Math.cos(a) * 0.1, -0.02, Math.sin(a) * 0.1, 0.025, 0.1, 0.025);
      (t.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8), g.add(t));
    }
    for (const s2 of [-1, 1]) g.add(sph(E, s2 * 0.06, 0.13, 0.12, 0.02));
  } else if (sh === 'jelly') {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(look.c, 0.2, { transparent: true, opacity: 0.75 }));
    ((d.position.y = 0.08), g.add(d));
    for (let k = 0; k < 6; k++) g.add(sph(C2, Math.cos(k) * 0.07, -0.04, Math.sin(k) * 0.07, 0.01, 0.1, 0.01));
  } else if (sh === 'crab') {
    g.add(sph(C, 0, 0.05, 0, 0.09, 0.05, 0.14));
    for (const s2 of [-1, 1]) {
      g.add(sph(C2, s2 * 0.08, 0.06, 0.14, 0.045, 0.03, 0.06));
      for (let k = 0; k < 3; k++) g.add(sph(C, s2 * 0.1, 0.02, -0.04 + k * 0.05, 0.05, 0.01, 0.01));
      g.add(sph(E, s2 * 0.03, 0.1, 0.12, 0.015));
    }
    g.add(sph(C, 0, 0.04, -0.17, 0.06, 0.02, 0.06));
  } else if (sh === 'horse') {
    petit26(g, C, C2, E);
  } else if (sh === 'flat') {
    const t = new THREE.Shape();
    (t.moveTo(0, 0.17),
      t.quadraticCurveTo(0.12, 0.12, 0.3, -0.02),
      t.quadraticCurveTo(0.14, -0.08, 0.03, -0.15),
      t.lineTo(-0.03, -0.15),
      t.quadraticCurveTo(-0.14, -0.08, -0.3, -0.02),
      t.quadraticCurveTo(-0.12, 0.12, 0, 0.17));
    const geo = new THREE.ExtrudeGeometry(t, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 20 });
    (geo.rotateX(-Math.PI / 2), geo.translate(0, -0.006, 0));
    const pz = geo.attributes.position;
    for (let i = 0; i < pz.count; i++) {
      const x = pz.getX(i),
        z = pz.getZ(i);
      pz.setY(i, pz.getY(i) + 0.03 * Math.max(0, 1 - Math.hypot(x / 0.3, z / 0.17)) - 0.02 * (x / 0.3) ** 2);
    }
    geo.computeVertexNormals();
    const w = new THREE.Mesh(geo, C);
    ((w.castShadow = true), g.add(w), g.add(sph(C, 0, 0.012, 0.01, 0.085, 0.035, 0.13)), g.add(sph(C2, 0, -0.016, 0, 0.2, 0.01, 0.12)));
    const tg = new THREE.CylinderGeometry(0.003, 0.013, 0.34, 8);
    (tg.rotateX(Math.PI / 2), tg.translate(0, 0.004, -0.31));
    const t_ = new THREE.Mesh(tg, C);
    ((t_.castShadow = true), g.add(t_));
    for (const s2 of [-1, 1]) g.add(sph(E, s2 * 0.045, 0.04, 0.09, 0.013));
  } else g.add(realFish(look, sh));
  return (g.scale.setScalar(sc), g);
}
function wingTex(c1: number, c2: number, c3: number | undefined, kind: string) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d')!;
  const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
  x.fillStyle = hex(c1); x.fillRect(0, 0, 64, 64);
  x.strokeStyle = hex(c2); x.lineWidth = kind === 'moth' ? 2 : 6; x.strokeRect(2, 2, 60, 60);
  if (kind !== 'moth') { x.fillStyle = hex(c2); x.beginPath(); x.arc(52, 12, 7, 0, 7); x.fill(); }
  if (c3 !== undefined) { x.fillStyle = hex(c3); x.beginPath(); x.arc(44, 40, 9, 0, 7); x.fill(); x.fillStyle = hex(c2); x.beginPath(); x.arc(44, 40, 4, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const bugTexCache = new Map<string, THREE.Material>();
export function bugMesh(look: { shape?: string; c: number; c2?: number; c3?: number }) {
  return bugMesh3(look);
}
export function bugMeshOld(look: { shape?: string; c: number; c2?: number; c3?: number }) {
  const g = new THREE.Group(); const sh = look.shape ?? 'butterfly'; const C = M(look.c, 0.4), C2 = M(look.c2 ?? 0x222222, 0.4), K = M(0x1a1a1a, 0.4);
  const body = (len = 0.07, r = 0.012, c = K) => g.add(sph(c, 0, 0, 0, r, r, len));
  if (sh === 'butterfly' || sh === 'swallowtail' || sh === 'moth') {
    const key = look.c + ':' + look.c2 + ':' + look.c3 + sh; let wm = bugTexCache.get(key);
    if (!wm) { wm = new THREE.MeshStandardMaterial({ map: wingTex(look.c, look.c2 ?? 0x222222, look.c3, sh), side: THREE.DoubleSide, roughness: 0.6 }); bugTexCache.set(key, wm); }
    for (const s2 of [-1, 1]) {
      const wg = new THREE.Group(); wg.name = s2 < 0 ? 'wl' : 'wr';
      const f = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12), wm); f.rotation.x = -Math.PI / 2; f.scale.set(1.1, 1, 1); f.position.set(s2 * 0.07, 0, 0.03); if (s2 < 0) f.rotation.z = Math.PI; wg.add(f);
      const b = new THREE.Mesh(new THREE.CircleGeometry(0.055, 12), wm); b.rotation.x = -Math.PI / 2; b.position.set(s2 * 0.05, 0, -0.045); wg.add(b);
      if (sh === 'swallowtail') { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.015, 0.07), wm); t.rotation.x = -Math.PI / 2; t.position.set(s2 * 0.06, 0, -0.1); wg.add(t); }
      g.add(wg);
    }
    body(sh === 'moth' ? 0.06 : 0.065, sh === 'moth' ? 0.02 : 0.012, sh === 'moth' ? C2 : K);
    for (const s2 of [-1, 1]) { const a = cyl(K, 0, 0, 0, 0.003, 0.07, 0.003, 4); a.position.set(s2 * 0.015, 0, 0.06); a.rotation.set(1.1, 0, -s2 * 0.4); g.add(a); }
  } else if (sh === 'dragonfly') {
    g.add(sph(C, 0, 0, -0.04, 0.012, 0.012, 0.1)); g.add(sph(C, 0, 0, 0.05, 0.02, 0.018, 0.03)); for (const s2 of [-1, 1]) g.add(sph(K, s2 * 0.015, 0.008, 0.07, 0.012));
    for (const z of [0.04, 0.0]) for (const s2 of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.03), M(look.c2 ?? 0xd8eaff, 0.2, { transparent: true, opacity: 0.6, side: THREE.DoubleSide })); w.rotation.x = -Math.PI / 2; w.position.set(s2 * 0.075, 0.01, z); w.name = s2 < 0 ? 'wl' : 'wr'; g.add(w); }
  } else if (sh === 'bee') { g.add(sph(C, 0, 0, 0, 0.03, 0.028, 0.04)); for (const z of [-0.012, 0.012]) g.add(sph(C2, 0, 0, z, 0.031, 0.029, 0.008)); g.add(sph(K, 0, 0, 0.045, 0.02)); for (const s2 of [-1, 1]) { const w = sph(M(0xffffff, 0.2, { transparent: true, opacity: 0.7 }), s2 * 0.03, 0.03, 0, 0.03, 0.005, 0.02); w.name = s2 < 0 ? 'wl' : 'wr'; g.add(w); } }
  else if (sh === 'ladybug') { const d = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), C); g.add(d); g.add(sph(K, 0, 0.005, 0.045, 0.02)); for (let k = 0; k < 6; k++) g.add(sph(K, (k % 2 ? 1 : -1) * 0.02, 0.03, -0.02 + Math.floor(k / 2) * 0.018, 0.009)); g.add(box(K, 0, 0.04, 0, 0.003, 0.012, 0.09)); }
  else if (sh === 'beetle' || sh === 'stag') { g.add(sph(C, 0, 0.02, 0, 0.04, 0.025, 0.055)); g.add(sph(C2, 0, 0.02, 0.06, 0.025, 0.02, 0.02)); if (sh === 'beetle') { const h = cyl(C2, 0, 0.02, 0.07, 0.008, 0.06, 0.003, 6); h.rotation.x = 0.9; g.add(h); } else for (const s2 of [-1, 1]) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 5, 10, Math.PI), C2); m.position.set(s2 * 0.012, 0.025, 0.09); m.rotation.set(Math.PI / 2, 0, s2 > 0 ? 0 : Math.PI); g.add(m); } for (let k = 0; k < 3; k++) for (const s2 of [-1, 1]) g.add(box(K, s2 * 0.045, 0.005, -0.02 + k * 0.025, 0.04, 0.004, 0.004)); }
  else if (sh === 'grasshopper' || sh === 'mantis' || sh === 'phasme' || sh === 'cicada') {
    const L = sh === 'phasme' ? 2.2 : 1; g.add(sph(C, 0, 0.02, 0, 0.016, 0.018, 0.06 * L));
    if (sh === 'cicada') { g.add(sph(C, 0, 0.02, 0, 0.03, 0.025, 0.05)); for (const s2 of [-1, 1]) g.add(sph(M(look.c2 ?? 0xd8eaff, 0.2, { transparent: true, opacity: 0.6 }), s2 * 0.025, 0.04, -0.02, 0.03, 0.004, 0.07)); }
    else { for (const s2 of [-1, 1]) { const leg = box(C2, s2 * 0.025, 0.03, -0.03, 0.006, 0.05, 0.05); leg.rotation.x = 0.7; g.add(leg); } g.add(sph(C2, 0, 0.03, 0.06 * L, 0.015)); }
    if (sh === 'mantis') for (const s2 of [-1, 1]) { const a = box(C2, s2 * 0.015, 0.05, 0.05, 0.006, 0.05, 0.008); a.rotation.x = -0.8; g.add(a); }
  }
  else if (sh === 'ant') { for (const z of [-0.03, 0, 0.025]) g.add(sph(C, 0, 0.012, z, 0.012, 0.012, 0.016)); }
  else if (sh === 'snail') { const shl = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.02, 8, 14), C); shl.position.set(0, 0.045, -0.01); shl.rotation.y = Math.PI / 2; g.add(shl); g.add(sph(C2, 0, 0.012, 0.01, 0.018, 0.012, 0.06)); for (const s2 of [-1, 1]) g.add(cyl(C2, s2 * 0.01, 0.015, 0.06, 0.003, 0.03, 0.003, 4)); }
  else if (sh === 'pillbug') { for (let k = 0; k < 5; k++) g.add(sph(k % 2 ? C : C2, 0, 0.015, -0.03 + k * 0.015, 0.025, 0.018, 0.01)); }
  else if (sh === 'strider') { g.add(sph(C, 0, 0.01, 0, 0.008, 0.008, 0.035)); for (let k = 0; k < 3; k++) for (const s2 of [-1, 1]) { const l = box(C2, s2 * 0.04, 0.005, -0.02 + k * 0.02, 0.08, 0.002, 0.002); l.rotation.y = s2 * (k - 1) * 0.4; g.add(l); } }
  else if (sh === 'hermit') { const shl = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 10), C); shl.rotation.x = -1.3; shl.position.set(0, 0.04, -0.01); g.add(shl); g.add(sph(C2, 0, 0.02, 0.04, 0.025, 0.02, 0.025)); for (const s2 of [-1, 1]) g.add(sph(C2, s2 * 0.03, 0.02, 0.06, 0.018, 0.012, 0.02)); }
  else if (sh === 'crab') { const f = fishMesh(look as any, 1); f.scale.setScalar(0.6); g.add(f); }
  else if (sh === 'firefly') { g.add(sph(C, 0, 0, 0, 0.012, 0.012, 0.03)); g.add(sph(M(look.c2 ?? 0xfff060, 0.3, { emissive: look.c2 ?? 0xfff060, emissiveIntensity: 2 }), 0, 0, -0.025, 0.015)); for (const s2 of [-1, 1]) { const w = sph(M(0xffffff, 0.2, { transparent: true, opacity: 0.4 }), s2 * 0.02, 0.01, 0, 0.02, 0.003, 0.015); w.name = s2 < 0 ? 'wl' : 'wr'; g.add(w); } }
  g.scale.setScalar(1.6); return g;
}
export function lureBowl(col: number) { const g = new THREE.Group(); g.add(cyl(M(0xf07f72, 0.6), 0, 0, 0, 0.26, 0.12, 0.2, 18)); g.add(cyl(M(0xfff4e0, 0.7), 0, 0.1, 0, 0.23, 0.03, 0.23, 18)); for (let k = 0; k < 10; k++) g.add(sph(M(col, 0.4), Math.cos(k * 2.3) * 0.12, 0.13, Math.sin(k * 2.3) * 0.12, 0.05)); const sp = sph(M(0xffe060, 0.3, { emissive: 0xffc030, emissiveIntensity: 1 }), 0, 0.35, 0, 0.04); sp.name = 'spark'; g.add(sp); return g; }
/** 22/12 — tailles des objets refaits (objets3d / produits3d) : modélisés à taille réelle, ils paraissaient minuscules
 *  à côté des anciens objets (pomme ~34 cm au sol, style « jouet »). Plus grande dimension visée, en mètres. */
/** taille visible d'un fruit d'arbre, la même dans l'arbre, au sol et en main (22/12 : avant 53 à 89 cm, aussi gros que la tête) */
export const FRUIT_SIZE = 0.31;
const ITEM_SIZE: Record<string, number> = {
  citron: 0.24, banane: 0.26, popcorn25: 0.27, biscuit25: 0.25, grillade22: 0.36, pierre: 0.28, fer: 0.28, or: 0.28, pepite: 0.24, bois: 0.34,
  coquillage: 0.24, saint_jacques: 0.27, nacre: 0.24, argile: 0.27, truffe: 0.24, laine: 0.28, pousse: 0.3, ticket: 0.26, cadeau: 0.28, cristal: 0.3,
  flocon: 0.3, champi_rouge: 0.27, champi_brun: 0.26, champi_rare: 0.26, pousse_poufs: 0.28, sac_poufs: 0.4,
  fraise: 0.26, melon: 0.4, pasteque: 0.48, aubergine: 0.34, poivron: 0.28, radis: 0.3, betterave: 0.34, courgette: 0.38, ble: 0.5, myrtille: 0.24,
  carotte: 0.44, navet: 0.32, chou: 0.36, canne: 0.52,
  pomme: 0.24, orange: 0.24, poire: 0.25, peche: 0.24, cerise: 0.24, coco: 0.25, framboise: 0.22,   // 22/12 : × 1,3 au sol = 31-33 cm, la même taille que dans l'arbre (FRUIT_SIZE, island.addTree)
};
/** Taille au sol / en main par famille d'objets : [plus petit, plus grand] côté le plus long, en m.
 * Garde un peu de variété (une conque reste plus grande qu'une nacre) mais évite les objets
 * minuscules (ammonite 17 cm, framboise 19 cm) ou géants (buisson 1,35 m, branche 84 cm). */
const KIND_FIT: Record<string, [number, number]> = {
  fossil: [0.4, 0.55], fruit: [0.28, 0.45], flower: [0.4, 0.52], shell: [0.24, 0.48], material: [0.24, 0.5], food: [0.24, 0.5], misc: [0.24, 0.5],
};
function itemFit(o: THREE.Object3D, id: string, def?: any) {
  const want = ITEM_SIZE[id] ?? (id.startsWith('graine_') ? 0.24 : 0); const lim = def && KIND_FIT[def.kind];
  if (!want && !lim) return o;
  const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()), m = Math.max(sz.x, sz.y, sz.z);
  if (m < 1e-4) return o;
  const t = want || Math.min(lim[1], Math.max(lim[0], m));
  if (Math.abs(t - m) > 1e-3) o.scale.multiplyScalar(t / m); return o;
}
/** agrandissement des insectes vivants sur l'île (avant : 13 cm, invisibles avec la caméra basse) */
export const BUG_WORLD = 1.5;
/** un objet tel qu'on le voit dans le monde : même taille au sol, tombé d'un arbre et brandi en main */
export function worldItem(id: string, def: any, look?: any, size?: number): THREE.Object3D {
  if (!look && (def.kind === 'bug' || def.kind === 'fish')) { const c: any = ALL_CRITTERS.find((x) => x.id === id); look = c?.look; size = c?.size; }   // sinon une bête posée au sol devenait un cube bleu
  const m: THREE.Object3D = id === 'cadeau' ? paquet22() : itemMesh(id, def, look, size);
  m.scale.multiplyScalar(def.kind === 'bug' ? BUG_WORLD / 2.2 : def.kind === 'fish' ? 1.25 : def.kind === 'furniture' ? 1 : 1.3); return m;
}
/** objet à ramasser posé par terre : même modèle et même taille que dans la main, le bas au ras du sol */
export function groundItem(id: string, def: any): THREE.Object3D {
  const m = worldItem(id, def), g = new THREE.Group(); m.updateMatrixWorld(true); m.position.y -= new THREE.Box3().setFromObject(m).min.y; g.add(m);
  g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); return g;
}
export function itemMesh(id, def, look, size) { return itemFit(itemMesh0(id, def, look, size), id, def); }
function itemMesh0(id, def, look, size) {
  if (id.startsWith('plat26_')) { const p = (WORLD_MAKE as any).plat?.(id); if (p) return p; } // plats cuisinés (plats3d.ts)
  { const o3 = objetMesh(id, def); if (o3) return o3; } // objets du sac refaits en vraie 3D (objets3d.ts)
  if (def.kind === 'fish') {
    let item = FISH.find((f) => f.id === id);
    if (look || item?.look) return fishMesh({ ...(look ?? item.look), id: id }, size ?? item.size ?? 1);
  }
  { const p3 = produceMesh(id); if (p3) return p3; } // récoltes refaites en vraie 3D (produits3d.ts)
  if (cultures25[id]) {
    let m = new THREE.Group(),
      a = cultures25[id][1];
    m.add(
      sph(M(a), 0, 0.1, 0, 0.112, id === 'aubergine' ? 0.19 : 0.115, id === 'courgette' ? 0.21 : 0.12),
      sph(M(0x579438), 0, id === 'aubergine' ? 0.29 : 0.21, 0, 0.068, 0.018, 0.04),
    );
    return m;
  }
  if (id === 'buisson') return bush();
  if (def.kind === 'furniture' && objDef(id)) return objDef(id).make();
  if (def.kind === 'fossil' && id !== 'fossile_inconnu') return fossilMesh(id);
  if (hasModel('IT_' + id)) {
    const m = rawModel('IT_' + id);
    return (m.scale.setScalar(1.25), m);
  }
  if (def.kind === 'bug' && look) {
    const b = bugMesh(look);
    return (b.scale.multiplyScalar(2.2), b);
  }
  const g = new THREE.Group(),
    c = def.color ?? 16765024;
  if (def.kind === 'fossil') {
    if (hasModel('IT_fossile_inconnu')) {
      const m = rawModel('IT_fossile_inconnu');
      return (m.scale.setScalar(1.3), m);
    }
    return fossilMesh(id);
  }
  if (id === 'poulpe') {
    const m = fishMesh({ shape: 'octo', c: 15761266, c2: 16761008 }, 1);
    return (m.scale.multiplyScalar(1.4), m);
  }
  if (id === 'hippocampe') {
    const m = fishMesh({ shape: 'horse', c: 16756810 }, 1);
    return (m.scale.multiplyScalar(1.4), m);
  }
  if (id === 'crevette') return fishMesh({ shape: 'long', c: 16751242, c2: 16765128 }, 0.7);
  if (id === 'oursin') {
    g.add(sph(M(5909114, 0.5), 0, 0.06, 0, 0.11));
    for (let k = 0; k < 40; k++) {
      const u = Math.random() * 2 - 1,
        sz = Math.random() * 6.28,
        r = Math.sqrt(1 - u * u),
        sp = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.12, 4), M(8014490, 0.5)),
        d = new THREE.Vector3(r * Math.cos(sz), Math.abs(u), r * Math.sin(sz));
      (sp.position.copy(d.clone().multiplyScalar(0.14)).add(new THREE.Vector3(0, 0.06, 0)),
        sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d),
        g.add(sp));
    }
    return g;
  }
  if (id === 'concombre') {
    const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 6, 12), M(13134426, 0.6));
    ((c.rotation.z = Math.PI / 2), (c.position.y = 0.07), g.add(c));
    for (let k = 0; k < 8; k++) g.add(sph(M(15245456, 0.6), -0.12 + k * 0.035, 0.12, (k % 2 ? 1 : -1) * 0.02, 0.015));
    return g;
  }
  if (def.kind === 'shell') {
    const s2 = shell(id === 'etoile' ? 'etoile' : id === 'conque' ? 'conque' : 'coquillage');
    return (s2.scale.setScalar(1.6), s2);
  }
  if (def.kind === 'fruit') return fruitMesh(id, 1.25);
  if (def.kind === 'fruit') return (g.add(sph(M(c, 0.4), 0, 0, 0, 0.13)), g.add(sph(M(6073934), 0.03, 0.13, 0, 0.05, 0.015, 0.03)), g);
  if (def.kind === 'flower') return rareFlower(c);
  if (id === 'bois') {
    const l = cyl(M(11565642, 0.8), 0, -0.15, 0, 0.09, 0.32, 0.09, 10);
    return ((l.rotation.z = Math.PI / 2), g.add(l), g);
  }
  if (isPouf(id)) return poufMesh(id);
  if (id === 'sac_pieces')
    return (
      g.add(sph(M(14200944, 0.8), 0, 0.1, 0, 0.14, 0.13, 0.14)),
      g.add(cyl(M(11569744), 0, 0.2, 0, 0.05, 0.06, 0.05, 8)),
      (g.add(cyl(M(16764992, 0.3, { metalness: 0.6 }), 0, 0.12, 0.13, 0.05, 0.02, 0.05, 12)).rotation.x = Math.PI / 2),
      g
    );
  if (id === 'argile') return (g.add(sph(M(13142106, 0.9), 0, 0, 0, 0.13, 0.09, 0.12)), g);
  if (id === 'fer' || id === 'or') {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), M(9079440, 0.9));
    g.add(r);
    for (let k = 0; k < 4; k++)
      g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.035), M(id === 'or' ? 16762928 : 13159640, 0.2, { metalness: 0.7 }))).position.set(
        Math.cos(k * 1.6) * 0.1,
        Math.sin(k * 2.1) * 0.08,
        Math.sin(k * 1.6) * 0.1,
      );
    return g;
  }
  if (id === 'pomme_pin') return pineCone(1.5);
  if (id === 'pomme_pin_old') {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 8), M(9067062, 0.9));
    return ((c.rotation.x = Math.PI), g.add(c), g);
  }
  if (id.startsWith('graine_'))
    return (g.add(rbox(M(def.color ?? 16777215, 0.8), 0, -0.1, 0, 0.2, 0.26, 0.05, 0.03)), g.add(sph(M(9095274), 0, 0.06, 0.03, 0.05)), g);
  if (id.startsWith('o_') || id.startsWith('f_')) {
    const od = OBJ_MAKE?.(id);
    if (od) {
      const t = new THREE.Box3().setFromObject(od).getSize(new THREE.Vector3());
      return (od.scale.multiplyScalar(0.45 / Math.max(t.x, t.y, t.z, 0.01)), od);
    }
  }
  if (id === 'pierre' || id === 'pepite')
    return (g.add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), M(c, id === 'pepite' ? 0.2 : 0.9, id === 'pepite' ? { metalness: 0.7 } : {}))), g);
  if (id === 'bambou') {
    const b = bamboo(1);
    return (b.scale.setScalar(0.18), b);
  }
  if (id.startsWith('champi')) {
    const m = mushroom(id);
    return (m.scale.setScalar(1.3), m);
  }
  if (id === 'cristal') {
    const cc = crystal();
    return (cc.scale.setScalar(0.9), cc);
  }
  if (def.kind === 'furniture') {
    const f = furniture(id);
    return (f.scale.setScalar(0.3), f);
  }
  if (WORLD_MAKE[id]) return WORLD_MAKE[id]();
  if (id.startsWith('friandise_')) {
    const col = def.color ?? 15777856;
    g.add(cyl(M(15267071, 0.1, { transparent: true, opacity: 0.55 }), 0, -0.16, 0, 0.12, 0.26, 0.12, 16));
    for (let k = 0; k < 9; k++) g.add(sph(M(k % 3 ? col : 16777215, 0.4), Math.cos(k * 2.1) * 0.06, -0.12 + (k % 3) * 0.06, Math.sin(k * 2.1) * 0.06, 0.04));
    return (
      g.add(cyl(M(13144666, 0.6), 0, 0.1, 0, 0.13, 0.05, 0.13, 16)),
      g.add(box(M(15761266, 0.6), 0, 0.02, 0.12, 0.2, 0.04, 0.01)),
      g.add(sph(M(16769120, 0.3, { emissive: 16760880, emissiveIntensity: 0.6 }), 0.09, 0.16, 0.05, 0.03)),
      g
    );
  }
  if (id === 'ticket') {
    const t = rbox(M(16774368, 0.7), 0, -0.02, 0, 0.36, 0.03, 0.2, 0.02);
    return (
      g.add(t),
      g.add(box(M(15761266, 0.6), -0.1, 0.012, 0, 0.12, 0.006, 0.19)),
      g.add(box(M(5944552, 0.6), 0.07, 0.012, 0.03, 0.14, 0.006, 0.03)),
      g.add(box(M(5944552, 0.6), 0.07, 0.012, -0.03, 0.1, 0.006, 0.02)),
      (g.rotation.x = 0.9),
      g
    );
  }
  if (id === 'os') {
    const b = cyl(M(16050896, 0.6), 0, -0.12, 0, 0.03, 0.26, 0.03, 8);
    ((b.rotation.z = 1.2), g.add(b));
    for (const s2 of [-1, 1]) for (const l of [-1, 1]) g.add(sph(M(16050896, 0.6), s2 * 0.11 + l * 0.02, s2 * -0.05, l * 0.03, 0.045));
    return g;
  }
  if (id === 'lait')
    return (
      g.add(cyl(M(16777215, 0.2, { transparent: true, opacity: 0.9 }), 0, -0.16, 0, 0.08, 0.26, 0.08, 14)),
      g.add(cyl(M(5944552, 0.5), 0, 0.1, 0, 0.05, 0.05, 0.06, 12)),
      g.add(cyl(M(5944552, 0.5), 0, -0.06, 0, 0.083, 0.08, 0.083, 14)),
      g
    );
  if (['carotte', 'tomate', 'citrouille', 'navet', 'mais'].includes(id)) return vegItem(id);
  if (id === 'branche') return branchMesh();
  if (id === 'branche_old') {
    const st = cyl(M(10119742, 0.85), 0, -0.2, 0, 0.025, 0.42, 0.035, 8);
    ((st.rotation.z = 1.1), g.add(st));
    const tw = cyl(M(10119742, 0.85), 0.02, 0, 0, 0.015, 0.16, 0.02, 6);
    return ((tw.rotation.z = -0.4), g.add(tw), g.add(sph(M(8176218, 0.7), 0.1, 0.12, 0, 0.05, 0.02, 0.035)), g);
  }
  if (id === 'pousse') {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 10), M(13153386, 0.8));
    ((c.position.y = 0.05), g.add(c));
    for (let k = 0; k < 3; k++) {
      const l = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), M(9095274));
      (l.position.set(Math.cos(k * 2.1) * 0.05, -0.02, Math.sin(k * 2.1) * 0.05), (l.rotation.z = Math.cos(k * 2.1) * 0.5), g.add(l));
    }
    return g;
  }
  if (id === 'flocon') {
    const f = snowflakeItem();
    return ((f.position.y = -0.35), f);
  }
  if (id === 'oeuf') return (g.add(sph(M(16774884, 0.5), 0, 0, 0, 0.1, 0.13, 0.1)), g);
  if (id === 'laine') {
    for (let k = 0; k < 7; k++) g.add(sph(M(16511974, 0.95), Math.cos(k) * 0.08 * (k % 3 ? 1 : 0), (k % 2) * 0.05, Math.sin(k) * 0.08 * (k % 3 ? 1 : 0), 0.09));
    return g;
  }
  if (id === 'truffe') {
    for (let k = 0; k < 5; k++) g.add(sph(M(4863016, 0.95), Math.cos(k * 1.3) * 0.04, Math.sin(k * 2) * 0.03, Math.sin(k * 1.3) * 0.04, 0.08));
    return g;
  }
  if (id === 'trefle') {
    for (let k = 0; k < 4; k++) {
      const c = sph(M(6271050, 0.7), Math.cos((k * Math.PI) / 2) * 0.06, 0.05, Math.sin((k * Math.PI) / 2) * 0.06, 0.07, 0.02, 0.07);
      g.add(c);
    }
    const st = cyl(M(5216826), 0, -0.1, 0, 0.012, 0.15, 0.012, 6);
    return (g.add(st), (g.rotation.x = 0.5), g);
  }
  if (id === 'cadeau')
    return (
      g.add(rbox(M(15761266, 0.6), 0, -0.1, 0, 0.24, 0.2, 0.24, 0.03)),
      g.add(box(M(16765534, 0.5), 0, 0, 0, 0.25, 0.21, 0.05)),
      g.add(box(M(16765534, 0.5), 0, 0, 0, 0.05, 0.21, 0.25)),
      g.add(sph(M(16765534, 0.5), -0.04, 0.13, 0, 0.05, 0.035, 0.03)),
      g.add(sph(M(16765534, 0.5), 0.04, 0.13, 0, 0.05, 0.035, 0.03)),
      g
    );
  if (def.kind === 'plan') {
    const r = cyl(M(16180928, 0.8), 0, -0.16, 0, 0.06, 0.32, 0.06, 14);
    ((r.rotation.z = Math.PI / 2), g.add(r));
    const band = cyl(M(5942e3, 0.6), 0, -0.02, 0, 0.065, 0.05, 0.065, 14);
    return ((band.rotation.z = Math.PI / 2), g.add(band), (g.rotation.y = 0.6), g);
  }
  return (
    g.add(rbox(M(5942e3, 0.6), 0, -0.1, 0, 0.26, 0.2, 0.26, 0.04)),
    def.kind !== 'plan' ? g.add(box(M(16765024), 0, 0, 0, 0.27, 0.21, 0.06)) : g.add(box(M(15757407), 0, 0, 0, 0.27, 0.04, 0.05)),
    g
  );
}

export let OBJ_MAKE: ((id: string) => THREE.Object3D | null) | null = null;
export const setObjMake = (f: (id: string) => THREE.Object3D | null) => { OBJ_MAKE = f; };
export let WORLD_MAKE: Record<string, () => THREE.Object3D> = {};
// ---------- meubles ----------
export function furniture(id: string) {
  const g = new THREE.Group(); const k = id.replace('m_', ''); const wood = M(0xc8925a, 0.7), dark = M(0x8a5a36, 0.7);
  if (k === 'lit') { g.add(rbox(wood, 0, 0, 0, 1.2, 0.35, 2.0, 0.06)); g.add(rbox(M(0xffffff, 0.9), 0, 0.35, 0.05, 1.1, 0.15, 1.85, 0.08)); g.add(rbox(M(0x78bef0, 0.9), 0, 0.42, 0.25, 1.15, 0.12, 1.3, 0.08)); g.add(rbox(M(0xfff6ea, 0.9), 0, 0.45, -0.7, 0.8, 0.14, 0.35, 0.08)); g.add(rbox(wood, 0, 0, -0.98, 1.25, 0.9, 0.1, 0.04)); }
  else if (k === 'table') { g.add(cyl(wood, 0, 0.65, 0, 0.55, 0.06, 0.55, 24)); g.add(cyl(dark, 0, 0, 0, 0.08, 0.66, 0.06, 10)); g.add(cyl(dark, 0, 0, 0, 0.3, 0.04, 0.3, 16)); }
  else if (k === 'chaise') { g.add(rbox(wood, 0, 0.38, 0, 0.45, 0.06, 0.45, 0.03)); for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) g.add(cyl(dark, x, 0, z, 0.025, 0.4, 0.025, 6)); g.add(rbox(wood, 0, 0.44, -0.2, 0.45, 0.45, 0.05, 0.03)); g.add(rbox(M(0xf0705f, 0.9), 0, 0.44, 0, 0.38, 0.04, 0.38, 0.03)); }
  else if (k === 'canape') { const c = M(0xf0a0a0, 0.9); g.add(rbox(c, 0, 0.1, 0, 1.6, 0.3, 0.75, 0.1)); g.add(rbox(c, 0, 0.1, -0.3, 1.6, 0.7, 0.2, 0.1)); for (const s2 of [-1, 1]) g.add(rbox(c, s2 * 0.75, 0.1, 0, 0.18, 0.5, 0.75, 0.08)); g.add(rbox(M(0xffd8d8, 0.9), -0.38, 0.4, 0.02, 0.7, 0.1, 0.6, 0.06)); g.add(rbox(M(0xffd8d8, 0.9), 0.38, 0.4, 0.02, 0.7, 0.1, 0.6, 0.06)); }
  else if (k === 'lampe') { g.add(cyl(M(0xfaf0dc), 0, 0, 0, 0.06, 0.7, 0.05, 10)); const c = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0xe8443a, 0.6, { emissive: 0xff8a50, emissiveIntensity: 0.35 })); c.position.y = 0.68; g.add(c); for (let n = 0; n < 5; n++) g.add(sph(M(0xffffff), Math.cos(n * 1.3) * 0.16, 0.86, Math.sin(n * 1.3) * 0.16, 0.04)); }
  else if (k === 'tapis') { const t = cyl(M(0xffc8a0, 0.95), 0, 0, 0, 0.9, 0.02, 0.9, 32); t.castShadow = false; g.add(t); const t2 = cyl(M(0xf0705f, 0.95), 0, 0.005, 0, 0.6, 0.02, 0.6, 32); t2.castShadow = false; g.add(t2); }
  else if (k === 'etagere') { g.add(rbox(wood, 0, 0, 0, 1.0, 1.5, 0.35, 0.03)); for (let y = 0; y < 3; y++) for (let n = 0; n < 6; n++) g.add(box(M([0xf0705f, 0x78bef0, 0xffd060, 0x8ad08a][(n + y) % 4], 0.7), -0.38 + n * 0.15, 0.25 + y * 0.45, 0.06, 0.1, 0.3, 0.25)); }
  else if (k === 'plante') { g.add(cyl(M(0xd8804a, 0.7), 0, 0, 0, 0.2, 0.35, 0.25, 14)); for (let n = 0; n < 6; n++) { const l = sph(M(0x5cb456, 0.7), Math.cos(n) * 0.12, 0.55 + (n % 3) * 0.1, Math.sin(n) * 0.12, 0.18, 0.08, 0.1); l.rotation.y = n; l.rotation.z = 0.5; g.add(l); } }
  else if (k === 'coffre') { g.add(rbox(dark, 0, 0, 0, 0.8, 0.45, 0.5, 0.05)); g.add(rbox(wood, 0, 0.45, 0, 0.82, 0.15, 0.52, 0.06)); g.add(box(M(0xffd060, 0.3, { metalness: 0.6 }), 0, 0.42, 0.27, 0.1, 0.12, 0.02)); }
  else if (k === 'radio') { g.add(rbox(M(0x78c8a8, 0.6), 0, 0, 0, 0.6, 0.38, 0.25, 0.08)); g.add(cyl(M(0xfaf0dc), -0.12, 0.08, 0.13, 0.1, 0.02, 0.1, 16)).rotation.x = Math.PI / 2; g.add(sph(M(0x3a3a3a), 0.17, 0.2, 0.13, 0.04)); }
  else if (k === 'horloge') { g.add(rbox(wood, 0, 0, 0, 0.5, 1.8, 0.3, 0.05)); const f = cyl(M(0xfffaf0, 0.4), 0, 0, 0, 0.18, 0.03, 0.18, 20); f.rotation.x = Math.PI / 2; f.position.set(0, 1.45, 0.16); g.add(f); g.add(box(M(0xffd060, 0.3), 0, 0.7, 0.16, 0.06, 0.5, 0.01)); }
  else if (k === 'aquarium') { g.add(rbox(dark, 0, 0, 0, 0.9, 0.5, 0.45, 0.03)); g.add(box(M(0x8ad8ff, 0.1, { transparent: true, opacity: 0.55 }), 0, 0.78, 0, 0.85, 0.55, 0.42)); const f = fishMesh({ shape: 'fish', c: 0xff7a2a, c2: 0xffc890 }, 1); f.scale.setScalar(0.7); f.position.set(0, 0.8, 0); f.rotation.y = Math.PI / 2; f.name = 'swim'; g.add(f); }
  else if (k === 'cheminee') { g.add(rbox(M(0xc8b4a0, 0.9), 0, 0, 0, 1.4, 1.2, 0.5, 0.05)); g.add(box(M(0x2a1a14), 0, 0.4, 0.21, 0.7, 0.55, 0.1)); g.add(sph(M(0xffa040, 0.4, { emissive: 0xff6a20, emissiveIntensity: 1.4 }), 0, 0.3, 0.2, 0.18, 0.2, 0.08)); g.add(rbox(dark, 0, 1.2, 0.05, 1.55, 0.1, 0.6, 0.03)); }
  else if (k === 'lanterne') { for (let y = 0; y < 3; y++) g.add(cyl(M(0x8ac86a, 0.6), 0, y * 0.25, 0, 0.04, 0.24, 0.04, 6)); g.add(cyl(M(0xfff0c0, 0.4, { emissive: 0xffc860, emissiveIntensity: 0.9 }), 0, 0.75, 0, 0.18, 0.35, 0.18, 10)); }
  else if (k === 'ours') { g.add(sph(M(0xc8905a, 0.9), 0, 0.2, 0, 0.2)); g.add(sph(M(0xc8905a, 0.9), 0, 0.5, 0, 0.16)); for (const s2 of [-1, 1]) { g.add(sph(M(0xc8905a, 0.9), s2 * 0.12, 0.63, 0, 0.06)); g.add(sph(M(0xc8905a, 0.9), s2 * 0.18, 0.15, 0.1, 0.07)); } g.add(sph(M(0x222222), 0, 0.49, 0.15, 0.025)); }
  else if (k === 'piano') { g.add(rbox(M(0x2a2a3a, 0.3), 0, 0, 0, 1.4, 1.1, 0.5, 0.05)); g.add(box(M(0xffffff, 0.4), 0, 0.72, 0.32, 1.2, 0.04, 0.2)); for (let n = 0; n < 8; n++) g.add(box(M(0x111111), -0.5 + n * 0.14, 0.75, 0.28, 0.05, 0.03, 0.1)); g.add(rbox(M(0x2a2a3a, 0.3), 0, 0, 0.35, 1.4, 0.68, 0.3, 0.04)); }
  else g.add(rbox(wood, 0, 0, 0, 0.6, 0.6, 0.6, 0.06));
  return g;
}
export const FURN_SIZE: Record<string, [number, number]> = { lit: [1.3, 2.1], table: [1.1, 1.1], chaise: [0.5, 0.5], canape: [1.7, 0.8], lampe: [0.6, 0.6], tapis: [0, 0], etagere: [1.0, 0.4], plante: [0.5, 0.5], coffre: [0.8, 0.5], radio: [0.6, 0.3], horloge: [0.5, 0.3], aquarium: [0.9, 0.5], cheminee: [1.5, 0.6], lanterne: [0.4, 0.4], ours: [0.5, 0.4], piano: [1.4, 0.8] };
/** fantôme translucide pour le placement des bâtiments */
export function ghost(obj: THREE.Object3D, ok: boolean) {
  const mat = new THREE.MeshBasicMaterial({ color: ok ? 0x6af08a : 0xff6a6a, transparent: true, opacity: 0.42, depthWrite: false });
  obj.traverse((o: any) => { if (o.isMesh) { o.material = mat; o.castShadow = false; } }); return obj;
}

/** légume récolté (pas la plante en terre) */
function vegItem(id: string) {
  const g = new THREE.Group();
  if (id === 'carotte') { const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 12), M(0xf0883a, 0.7)); c.rotation.x = Math.PI; g.add(c); for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14, 5), M(0x5fb04a)); l.position.set((k - 1) * 0.025, 0.2, 0); l.rotation.z = (k - 1) * 0.35; g.add(l); } }
  else if (id === 'tomate') { g.add(sph(M(0xe8443a, 0.35), 0, 0, 0, 0.13, 0.11, 0.13)); for (let k = 0; k < 5; k++) { const l = sph(M(0x4f9a3a), Math.cos(k * 1.26) * 0.04, 0.105, Math.sin(k * 1.26) * 0.04, 0.035, 0.01, 0.015); l.rotation.y = -k * 1.26; g.add(l); } }
  else if (id === 'citrouille') { for (let k = 0; k < 8; k++) g.add(sph(M(0xf08a2a, 0.6), Math.cos(k * 0.785) * 0.07, 0, Math.sin(k * 0.785) * 0.07, 0.08, 0.11, 0.08)); g.add(cyl(M(0x6a8a3a), 0, 0.08, 0, 0.02, 0.07, 0.025, 6)); }
  else if (id === 'navet') { g.add(sph(M(0xf6f0f6, 0.5), 0, 0, 0, 0.11)); g.add(sph(M(0xb06ac8, 0.5), 0, 0.05, 0, 0.1, 0.06, 0.1)); for (let k = 0; k < 3; k++) { const l = sph(M(0x5fb04a), (k - 1) * 0.04, 0.16, 0, 0.03, 0.08, 0.02); l.rotation.z = (k - 1) * 0.4; g.add(l); } }
  else { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.2, 6, 12), M(0xffd24a, 0.5)); g.add(c); for (let k = 0; k < 2; k++) { const l = sph(M(0x7cc25a), (k ? 1 : -1) * 0.05, -0.04, 0, 0.03, 0.15, 0.06); l.rotation.z = (k ? -1 : 1) * 0.3; g.add(l); } }
  return g;
}

/** fusionne les maillages statiques d'un objet par matériau (moins d'appels de dessin) ; garde intacts les sous-objets nommés (animés) */
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FISH, ALL_CRITTERS, cultures25 } from '../core/data';
import { bush, objDef } from './deco';
/** copie d'une géométrie avec des nombres pleins : les modèles compressés (entiers 16 bits) se déformeraient en étant déplacés */
function floatGeo(src: THREE.BufferGeometry) {
  const g = src.clone();
  for (const n of Object.keys(g.attributes)) { const a = g.attributes[n] as any; if (!a.isInterleavedBufferAttribute && a.array instanceof Float32Array) continue;
    const k = a.itemSize, f = new Float32Array(a.count * k); for (let i = 0; i < a.count; i++) for (let c = 0; c < k; c++) f[i * k + c] = a.getComponent(i, c); g.setAttribute(n, new THREE.BufferAttribute(f, k)); }
  return g;
}
export function bakeStatic(root: THREE.Object3D) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; meshes: THREE.Mesh[]; shadow: boolean }>();
  const visit = (o: THREE.Object3D) => {
    for (const c of [...o.children]) {
      if (c.name || (c as any).isLight || (c as any).isSprite || (c as any).isInstancedMesh || (c as any).isSkinnedMesh || !c.visible) continue;
      const m = c as THREE.Mesh;
      if (m.isMesh && !Array.isArray(m.material) && m.geometry.attributes.position && m.morphTargetInfluences === undefined) {
        const gr = groups.get(m.material) ?? { geos: [], meshes: [], shadow: false }; groups.set(m.material, gr);
        const g = floatGeo(m.geometry); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)); gr.geos.push(g); gr.meshes.push(m); gr.shadow ||= m.castShadow;
      }
      visit(c);
    }
  };
  visit(root);
  for (const [mat, gr] of groups) {
    if (gr.meshes.length < 2) continue;
    const names = ['position', 'normal', 'uv', 'color'].filter((a) => gr.geos.every((g) => g.attributes[a]));
    const anyIdx = gr.geos.some((g) => g.index); const prep = gr.geos.map((g0) => { let g = anyIdx && !gr.geos.every((x) => x.index) ? (g0.index ? g0.toNonIndexed() : g0) : g0; for (const a of Object.keys(g.attributes)) if (!names.includes(a)) g.deleteAttribute(a); g.morphAttributes = {}; g.clearGroups(); return g; });
    let merged: THREE.BufferGeometry | null = null; try { merged = mergeGeometries(prep, false); } catch { merged = null; }
    if (!merged) continue;
    for (const m of gr.meshes) { if (m.children.length) { const p = m.parent!; for (const ch of [...m.children]) { ch.applyMatrix4(m.matrix); p.add(ch); } } m.removeFromParent(); }
    const mm = new THREE.Mesh(merged, mat); mm.castShadow = gr.shadow; mm.receiveShadow = true; root.add(mm);
  }
  return root;
}

/** poisson « joli » : corps profilé avec dégradé dos/ventre, rayures, nageoires translucides, gros yeux brillants */
function prettyFish(look: { c: number; c2?: number; c3?: number }, sh: string) {
  const g = new THREE.Group(); const L = sh === 'long' ? 1.5 : sh === 'eel' ? 2.0 : 1, th = sh === 'eel' ? 0.06 : sh === 'round' ? 0.13 : 0.075, len = 0.5 * L;
  const pts: THREE.Vector2[] = []; const N = 18; for (let k = 0; k <= N; k++) { const t = k / N; const r = th * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.9) * (sh === 'eel' ? 0.8 + 0.2 * Math.sin(t * 3) : 1); pts.push(new THREE.Vector2(Math.max(0.002, r), -len / 2 + t * len)); }
  const geo = new THREE.LatheGeometry(pts, 20); geo.rotateX(Math.PI / 2); geo.scale(sh === 'round' ? 0.9 : 0.6, 1.15, 1);   // axe du corps = z (tête vers +z), aplati sur les côtés
  const back = new THREE.Color(look.c), belly = new THREE.Color(look.c2 ?? 0xffffff), band = look.c3 !== undefined ? new THREE.Color(look.c3) : null;
  const pos = geo.attributes.position; const col = new Float32Array(pos.count * 3); const tmp = new THREE.Color();
  for (let k = 0; k < pos.count; k++) { const y = pos.getY(k), z = pos.getZ(k); tmp.copy(belly).lerp(back, THREE.MathUtils.smoothstep(y, -th * 0.5, th * 0.9));
    if (band) { const ph = (z / len + 0.5) * (sh === 'eel' ? 7 : 4); if (Math.abs(Math.sin(ph * Math.PI)) > 0.82 && z < len * 0.3) tmp.lerp(band, 0.85); }
    col[k * 3] = tmp.r; col[k * 3 + 1] = tmp.g; col[k * 3 + 2] = tmp.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.25, sheen: 0.3 })); body.castShadow = true; g.add(body);
  const finM = new THREE.MeshStandardMaterial({ color: new THREE.Color(band ?? back).lerp(new THREE.Color(0xffffff), 0.15), transparent: true, opacity: 0.9, side: THREE.DoubleSide, roughness: 0.5 });
  if (sh !== 'eel') {
    // queue en éventail à deux lobes
    const ts = new THREE.Shape(); ts.moveTo(0, 0); ts.quadraticCurveTo(-0.05, 0.1, -0.13, 0.12); ts.quadraticCurveTo(-0.09, 0, -0.13, -0.12); ts.quadraticCurveTo(-0.05, -0.1, 0, 0);
    const tail = new THREE.Mesh(new THREE.ShapeGeometry(ts, 10), finM); tail.rotation.y = -Math.PI / 2; tail.position.z = -len / 2 + 0.03; tail.scale.setScalar(L > 1 ? 1.6 : 1.35); tail.name = 'tail'; g.add(tail);
    // nageoire dorsale
    const ds = new THREE.Shape(); ds.moveTo(-0.08, 0); ds.quadraticCurveTo(-0.02, 0.09, 0.07, 0.03); ds.lineTo(0.08, 0); const dorsal = new THREE.Mesh(new THREE.ShapeGeometry(ds, 8), finM); dorsal.rotation.y = -Math.PI / 2; dorsal.position.set(0, th * 1.05, -0.02); g.add(dorsal);
    // petites nageoires de côté
    for (const s2 of [-1, 1]) { const pf = new THREE.Mesh(new THREE.CircleGeometry(0.035, 10), finM); pf.scale.set(1, 0.55, 1); pf.position.set(s2 * th * 0.6, -th * 0.25, len * 0.12); pf.rotation.set(0.3, s2 * 1.1, s2 * 0.5); g.add(pf); }
  }
  // yeux brillants + bouche
  const ez = len * 0.32; for (const s2 of [-1, 1]) { const ex = s2 * th * 0.5; g.add(sph(M(0xffffff, 0.15), ex, th * 0.3, ez, 0.028)); g.add(sph(M(0x141414, 0.1), ex + s2 * 0.012, th * 0.3, ez + 0.008, 0.018)); g.add(sph(new THREE.MeshBasicMaterial({ color: 0xffffff }), ex + s2 * 0.019, th * 0.36, ez + 0.012, 0.006)); }
  g.add(sph(M(new THREE.Color(look.c).multiplyScalar(0.6).getHex(), 0.4), 0, -th * 0.12, len / 2 - 0.005, 0.016, 0.01, 0.01));
  return g;
}

/** fossiles : un modèle différent pour chacun */
/** perles le long d'une courbe (rayon qui varie) : une fois lissées dans Blender elles deviennent une seule forme */
function chain(g: THREE.Object3D, m: THREE.Material, pts: [number, number, number][], r0: number, r1: number, n = 14, sq: [number, number, number] = [1, 1, 1]) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  for (let k = 0; k <= n; k++) { const u = k / n, q = c.getPointAt(u), r = r0 + (r1 - r0) * u; g.add(sph(m, q.x, q.y, q.z, r * sq[0], r * sq[1], r * sq[2])); }
}
export function fossilMesh(id: string) {
  if (hasModel('FO_' + id)) return rawModel('FO_' + id);
  const g = new THREE.Group(); const bone = M(0xeee2c6, 0.75), bone2 = M(0xd6c4a0, 0.8), stone = M(0xb4a288, 0.9), stone2 = M(0x9a8a74, 0.9), dark = M(0x5a4a3c, 0.9);
  if (id === 'ammonite') {   // coquille enroulée en spirale, côtes alternées, posée sur la tranche
    for (let k = 0; k < 42; k++) { const a = k * 0.27, r = 0.012 * Math.exp(a * 0.155); g.add(sph(k % 3 ? bone : bone2, Math.cos(a) * r, 0.16 + Math.sin(a) * r, 0, 0.01 + r * 0.42, 0.01 + r * 0.42, 0.03 + r * 0.32)); }
  } else if (id === 'dent') {   // croc courbe : racine large, pointe fine, un peu jauni à la base
    chain(g, bone, [[0, 0.02, 0], [0.01, 0.12, 0.01], [0.04, 0.22, 0.02], [0.09, 0.29, 0.02]], 0.055, 0.008, 22, [1, 1, 0.75]); chain(g, bone2, [[0, -0.02, 0], [0, 0.03, 0]], 0.05, 0.056, 4, [1, 1, 0.75]);
  } else if (id === 'trilobite') {   // tête en demi-lune, lobe central bombé, anneaux du thorax, queue arrondie, sur une plaque de pierre
    g.add(sph(stone2, 0, 0.0, 0, 0.2, 0.035, 0.25)); g.add(sph(bone2, 0, 0.04, 0.13, 0.13, 0.04, 0.07));
    for (const sx of [-1, 1]) g.add(sph(dark, sx * 0.05, 0.065, 0.14, 0.018, 0.012, 0.018));
    for (let k = 0; k < 8; k++) { const z = 0.07 - k * 0.028, w = 0.12 - k * 0.006; g.add(sph(k % 2 ? bone : bone2, 0, 0.04, z, w, 0.022, 0.017)); }
    g.add(sph(bone, 0, 0.055, -0.03, 0.035, 0.03, 0.13)); g.add(sph(bone2, 0, 0.038, -0.18, 0.07, 0.025, 0.045));
  } else if (id === 'crane') {   // crâne de tricératops : grande collerette festonnée, 2 cornes au-dessus des yeux, petite corne de nez, bec
    g.add(sph(bone, 0, 0.13, 0.02, 0.12, 0.11, 0.16));
    for (let k = 0; k <= 12; k++) { const a = -0.15 + k / 12 * (Math.PI + 0.3); g.add(sph(k % 2 ? bone2 : bone, Math.cos(a) * 0.2, 0.17 + Math.sin(a) * 0.17, -0.12, 0.05, 0.05, 0.03)); }
    g.add(sph(bone2, 0, 0.21, -0.11, 0.18, 0.15, 0.035));
    for (const sx of [-1, 1]) { chain(g, bone, [[sx * 0.06, 0.2, 0.06], [sx * 0.07, 0.29, 0.13], [sx * 0.06, 0.33, 0.22]], 0.032, 0.007, 14); g.add(sph(dark, sx * 0.075, 0.16, 0.1, 0.026)); }
    chain(g, bone, [[0, 0.16, 0.17], [0, 0.21, 0.2]], 0.025, 0.007, 6); chain(g, bone2, [[0, 0.1, 0.14], [0, 0.07, 0.23], [0, 0.03, 0.25]], 0.05, 0.018, 10);
  } else if (id === 'oeuf') {   // œuf moucheté dans un nid de galets
    g.add(sph(M(0xe6dcc2, 0.7), 0, 0.15, 0, 0.1, 0.14, 0.1)); for (let k = 0; k < 14; k++) { const a = k * 2.4, y = 0.08 + (k % 5) * 0.03, rr = 0.1 * Math.sqrt(1 - ((y - 0.15) / 0.14) ** 2); g.add(sph(stone2, Math.cos(a) * rr * 0.99, y, Math.sin(a) * rr * 0.99, 0.016, 0.016, 0.006)); }
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; g.add(sph(k % 2 ? stone : stone2, Math.cos(a) * 0.13, 0.03, Math.sin(a) * 0.13, 0.05, 0.035, 0.05)); }
  } else if (id === 'plume') {   // empreinte de plume dans une plaque de pierre
    g.add(sph(stone, 0, 0.0, 0, 0.19, 0.03, 0.13)); chain(g, dark, [[-0.13, 0.03, 0.04], [0, 0.034, 0.0], [0.13, 0.03, -0.05]], 0.008, 0.004, 14);
    for (let k = 0; k < 12; k++) { const t = -0.11 + k * 0.02, w = 0.05 * Math.sin((k + 1) / 13 * Math.PI); for (const sd of [-1, 1]) chain(g, bone2, [[t, 0.03, -t * 0.35], [t + 0.02, 0.032, -t * 0.35 + sd * w]], 0.007, 0.005, 4); }
  } else {   // os de dino (fossile mystère) à moitié pris dans un bloc de pierre
    for (const [x, y, z, r] of [[0, 0.06, 0, 0.13], [0.09, 0.05, 0.04, 0.1], [-0.08, 0.05, -0.05, 0.11], [0.02, 0.04, -0.1, 0.09]]) g.add(sph(k2(x) ? stone : stone2, x, y, z, r, r * 0.75, r));
    chain(g, bone, [[-0.17, 0.11, 0.05], [0.17, 0.11, -0.02]], 0.035, 0.035, 12); for (const x of [-0.18, 0.18]) for (const dz of [-0.035, 0.035]) g.add(sph(bone, x, 0.11, (x < 0 ? 0.05 : -0.02) + dz, 0.045));
  }
  return g;
}
function k2(x: number) { return x > 0; }
/** grand squelette de dinosaure pour le musée */
export function dinoSkeleton() {
  const g = new THREE.Group(); const bone = M(0xeee4cc, 0.7);
  const seg = (a: THREE.Vector3, b: THREE.Vector3, r: number) => { const d = b.clone().sub(a); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), bone); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.castShadow = true; g.add(c); };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // colonne : de la queue au cou
  const spine: THREE.Vector3[] = []; for (let k = 0; k <= 16; k++) { const t = k / 16; spine.push(V(0, 1.2 + Math.sin(t * Math.PI) * 0.5 - (t < 0.3 ? (0.3 - t) * 1.6 : 0) + (t > 0.8 ? (t - 0.8) * 2 : 0), -2.0 + t * 3.8)); }
  for (let k = 0; k < spine.length - 1; k++) { seg(spine[k], spine[k + 1], 0.05 + Math.sin((k / 16) * Math.PI) * 0.05); g.add(sph(bone, spine[k].x, spine[k].y, spine[k].z, 0.08)); }
  // côtes
  for (let k = 6; k < 11; k++) { const p = spine[k]; for (const s of [-1, 1]) { seg(p, V(s * 0.35, p.y - 0.35, p.z), 0.025); seg(V(s * 0.35, p.y - 0.35, p.z), V(s * 0.15, p.y - 0.7, p.z), 0.022); } }
  // pattes
  for (const [z, len] of [[-0.3, 1.0], [0.9, 0.9]] as const) for (const s of [-1, 1]) { const top = V(s * 0.22, 1.25, z); const knee = V(s * 0.25, 0.65, z + 0.15); const ft = V(s * 0.25, 0.08, z - 0.05); seg(top, knee, 0.06); seg(knee, ft, 0.05); g.add(sph(bone, ft.x, 0.05, ft.z + 0.1, 0.1, 0.05, 0.16)); void len; }
  // crâne
  const h = spine[16]; g.add(sph(bone, 0, h.y + 0.05, h.z + 0.25, 0.22, 0.2, 0.32)); g.add(sph(bone, 0, h.y - 0.1, h.z + 0.42, 0.14, 0.06, 0.2)); for (const s of [-1, 1]) g.add(sph(M(0x3a2e26, 0.9), s * 0.14, h.y + 0.1, h.z + 0.32, 0.05));
  // socle
  g.add(rbox(M(0x8a7a66, 0.8), 0, 0, -0.1, 1.6, 0.12, 4.6, 0.05));
  return g;
}

/** poisson réaliste : corps profilé (proportions selon l'espèce), peau peinte (dos foncé, ventre clair, écailles,
 *  motifs : taches, bandes, ligne latérale), opercule, nageoires à rayons translucides, queue fourchue ou arrondie, yeux brillants */
const fishTexCache = new Map<string, THREE.Texture>();
export function realFish(look, sh) {
  { const p = poissonMesh(look.id ?? FISH.find((f) => f.look.c === look.c && f.look.shape === look.shape)?.id); if (p) return p; } // poissons refaits (poissons3d.ts)
  const id = look.id ?? String(look.c);
  let hsh = 0;
  for (const ch of id) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
  const R = (k) => ((hsh >>> (k * 3)) % 97) / 97,
    g = new THREE.Group(),
    L =
      sh === 'long'
        ? 1.55
        : sh === 'eel'
          ? 2.1
          : sh === 'round'
            ? 0.85
            : ({ thon: 1.42, truite: 1.22, saumon: 1.31, clown: 0.82, dorade: 0.97, papillonmer: 0.74, maquereau: 1.28 }[id] ?? 1 + R(1) * 0.15),
    deep =
      sh === 'round'
        ? 1.35
        : sh === 'eel'
          ? 0.45
          : sh === 'long'
            ? 0.7
            : ({ dorade: 1.42, papillonmer: 1.56, maquereau: 0.78, saumon: 0.93, carpe: 1.24, perche: 1.18, truite: 0.9, sardine: 0.7 }[id] ??
              0.8 + R(2) * 0.55),
    len = 0.5 * L,
    th = 0.075,
    pts = [],
    N = 26;
  for (let k = 0; k <= N; k++) {
    const t = k / N;
    let r = Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(t, 0.75) * 1.02)), 0.75);
    (t < 0.2 && (r = 0.11 + 0.89 * Math.pow(t / 0.2, 0.74) * 0.74),
      (r = Math.max(r, 0.145 * THREE.MathUtils.smoothstep(t, 0.65, 0.89))),
      pts.push(new THREE.Vector2(Math.max(0.001, th * r), (0.5 - t) * len)));
  }
  pts.reverse();
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.rotateX(Math.PI / 2);
  const P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i);
    P.setXYZ(i, x * (sh === 'round' ? 0.85 : 0.72), y * deep * 1.5 + (y > 0 ? y * 0.15 : 0), P.getZ(i));
  }
  geo.computeVertexNormals();
  const key = id + sh;
  let tex = fishTexCache.get(key);
  if (!tex) {
    const cv = document.createElement('canvas');
    ((cv.width = 256), (cv.height = 128));
    const c = cv.getContext('2d'),
      hx = (n) => '#' + new THREE.Color(n).getHexString(),
      back = new THREE.Color(look.c),
      belly = new THREE.Color(look.c2 ?? 16052970);
    for (let x = 0; x < 256; x++) {
      const a = (x / 256) * Math.PI * 2,
        up = -Math.cos(a),
        t = THREE.MathUtils.smoothstep(up, -0.55, 0.75),
        col = belly.clone().lerp(back, t);
      (up > 0.85 && col.multiplyScalar(0.82), (c.fillStyle = '#' + col.getHexString()), c.fillRect(x, 0, 1, 128));
    }
    ((c.globalAlpha = 0.12), (c.strokeStyle = '#000'), (c.lineWidth = 0.8));
    for (let y = 6; y < 118; y += 5) for (let x = y % 10 ? 0 : 3; x < 256; x += 6) (c.beginPath(), c.arc(x, y, 3.2, 0.2, Math.PI - 0.2), c.stroke());
    c.globalAlpha = 1;
    const pat =
      {
        truite: 'spots',
        omble: 'spots',
        saumon: 'speckle',
        arcenciel: 'speckle',
        perche: 'plain',
        clown: 'plain',
        koi: 'plain',
        maquereau: 'plain',
        thon: 'plain',
      }[id] ?? (look.c3 !== undefined ? (R(3) < 0.5 ? 'bands' : 'stripe') : R(4) < 0.3 ? 'spots' : R(4) < 0.45 ? 'speckle' : 'plain');
    if (pat === 'bands') {
      ((c.fillStyle = hx(look.c3)), (c.globalAlpha = 0.85));
      for (let k = 0; k < 5; k++) {
        const y = 18 + k * 18;
        (c.beginPath(), c.moveTo(0, y));
        for (let x = 0; x <= 256; x += 8) c.lineTo(x, y + Math.sin(x * 0.05) * 2);
        (c.lineTo(256, y + 7), c.lineTo(0, y + 7), c.fill());
      }
    }
    if (pat === 'stripe') {
      ((c.fillStyle = hx(look.c3)), (c.globalAlpha = 0.9));
      for (const x0 of [256 * 0.2, 256 * 0.8]) c.fillRect(x0 - 5, 8, 10, 104);
    }
    if (pat === 'spots' || pat === 'speckle') {
      ((c.fillStyle = pat === 'spots' ? hx(new THREE.Color(look.c).multiplyScalar(0.45).getHex()) : '#2a2a2a'), (c.globalAlpha = 0.75));
      let s = hsh || 7;
      const rnd = () => ((s = (s * 16807) % 2147483647), s / 2147483647);
      for (let k = 0; k < (pat === 'spots' ? 60 : 160); k++) {
        const x = rnd() * 256,
          y = 6 + rnd() * 108;
        -Math.cos((x / 256) * Math.PI * 2) < -0.2 || (c.beginPath(), c.arc(x, y, pat === 'spots' ? 1.5 + rnd() * 2 : 0.8, 0, 7), c.fill());
      }
    }
    c.globalAlpha = 0.9;
    if (id === 'clown' || id === 'perche' || id === 'maquereau') {
      let clown = id === 'clown',
        mac = id === 'maquereau';
      for (let j = 0; j < (clown ? 3 : mac ? 16 : 6); j++) {
        let y = clown ? [27, 63, 101][j] : 29 + j * (mac ? 4.7 : 13);
        c.beginPath();
        for (let cv = clown ? 25 : mac ? 76 : 49; cv <= (clown ? 231 : mac ? 180 : 207); cv++) {
          let q = Math.sin(cv * 0.15 + j) * 2 + Math.cos(cv * 0.098) * 2;
          c.lineTo(cv, y + q);
        }
        c.strokeStyle = '#192e36';
        c.globalAlpha = clown ? 0.96 : 0.61;
        c.lineWidth = clown ? 14 : mac ? 2 : 6;
        c.stroke();
        if (clown) {
          c.strokeStyle = '#fff7df';
          c.lineWidth = 10;
          c.stroke();
        }
      }
    }
    if (id === 'koi')
      for (let j = 0; j < 15; j++) {
        c.fillStyle = j % 4 ? '#db491f' : '#293137';
        c.beginPath();
        c.ellipse(48 + ((j * 67) % 160), 12 + ((j * 31) % 99), 19, 10, j, 0, 7);
        c.fill();
      }
    for (let forked of [64, 192]) {
      c.strokeStyle = id === 'arcenciel' ? '#d86779' : '#ffedbc';
      c.globalAlpha = 0.44;
      c.lineWidth = id === 'arcenciel' ? 9 : 1;
      c.beginPath();
      c.moveTo(forked, 29);
      c.quadraticCurveTo(forked + (forked < 128 ? 6 : -6), 63, forked, 114);
      c.stroke();
    }
    ((c.globalAlpha = 0.35), (c.strokeStyle = hx(new THREE.Color(look.c).multiplyScalar(0.5).getHex())), (c.lineWidth = 1.2));
    for (const x0 of [256 * 0.25, 256 * 0.75]) (c.beginPath(), c.moveTo(x0, 22), c.lineTo(x0, 114), c.stroke());
    ((c.globalAlpha = 0.5), (c.strokeStyle = hx(new THREE.Color(look.c).multiplyScalar(0.55).getHex())), (c.lineWidth = 2));
    for (const x0 of [256 * 0.25, 256 * 0.75]) (c.beginPath(), c.arc(x0, 16, 9, 0.3, Math.PI - 0.3), c.stroke());
    for (let s2 of [64, 192]) {
      let side = s2 === 64 ? 1 : -1;
      c.globalAlpha = 0.72;
      c.strokeStyle = '#342a20';
      c.lineWidth = 1.15;
      c.beginPath();
      c.moveTo(s2 - 3 * side, 0);
      c.bezierCurveTo(s2 - 6 * side, 6, s2 - 5 * side, 9, s2 - 1 * side, 11);
      c.stroke();
      c.beginPath();
      c.moveTo(s2 - 27 * side, 19);
      c.bezierCurveTo(s2 - 14 * side, 30, s2 + 9 * side, 33, s2 + 21 * side, 22);
      c.stroke();
      c.strokeStyle = '#ffedc7';
      c.globalAlpha = 0.55;
      c.translate(0, 1.3);
      c.stroke();
      c.translate(0, -1.3);
    }
    if (['dorade', 'perche', 'carpe', 'truite', 'thon', 'bar', 'rouget', 'saumon'].includes(id)) {
      for (let x of [64, 192]) {
        let side = x === 64 ? 1 : -1;
        for (let j = 0; j < 4; j++) {
          c.beginPath();
          c.strokeStyle = j % 2 ? '#143044' : '#9de9ef';
          c.globalAlpha = 0.32;
          c.lineWidth = 0.85;
          c.moveTo(x, 15 + j * 2);
          c.quadraticCurveTo(x + side * 7, 22 + j, x + side * 18, 16 + j * 1.7);
          c.stroke();
        }
        for (let j = 0; j < 17; j++) {
          c.strokeStyle = '#d7f0db';
          c.globalAlpha = 0.38;
          c.lineWidth = 0.5;
          c.beginPath();
          c.moveTo(x, 31 + j * 4);
          c.lineTo(x + side * 4, 32 + j * 4);
          c.stroke();
        }
      }
    }
    for (let s2 = 0; s2 < 4600; s2++) {
      let x = (s2 * 17.396) % 256,
        y = (s2 * 69.21 + Math.sin(s2) * 9) % 128;
      c.globalAlpha = 0.13;
      c.fillStyle = s2 % 2 ? '#fff4cd' : '#1c2432';
      c.fillRect(x, y, 0.76, 0.64);
    }
    ((c.globalAlpha = 1), (tex = new THREE.CanvasTexture(cv)), (tex.colorSpace = THREE.SRGBColorSpace), fishTexCache.set(key, tex));
  }
  const body = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 }));
  ((body.castShadow = true), g.add(body));
  const finTex = (() => {
      const x = document.createElement('canvas');
      x.width = x.height = 64;
      const c = x.getContext('2d'),
        fc = new THREE.Color(look.c3 ?? look.c).lerp(new THREE.Color(16777215), 0.25);
      ((c.fillStyle = '#' + fc.getHexString()), c.fillRect(0, 0, 64, 64), (c.strokeStyle = 'rgba(0,0,0,0.25)'), (c.lineWidth = 1.2));
      for (let k = 0; k < 9; k++) (c.beginPath(), c.moveTo(0, 32), c.lineTo(64, k * 8), c.stroke());
      const t = new THREE.CanvasTexture(x);
      return ((t.colorSpace = THREE.SRGBColorSpace), t);
    })(),
    finM = new THREE.MeshStandardMaterial({ map: finTex, transparent: true, opacity: 0.82, side: THREE.DoubleSide, roughness: 0.5, depthWrite: false }),
    H0 = th * deep * 1.5;
  if (sh !== 'eel') {
    const x = !['clown', 'poissonrouge', 'papillonmer', 'medaka'].includes(id),
      ts = new THREE.Shape();
    (ts.moveTo(0, 0),
      x
        ? (ts.quadraticCurveTo(-0.06, 0.06, -0.15, 0.14), ts.lineTo(-0.11, 0.02), ts.lineTo(-0.15, -0.14), ts.quadraticCurveTo(-0.06, -0.06, 0, 0))
        : (ts.quadraticCurveTo(-0.05, 0.1, -0.13, 0.11), ts.quadraticCurveTo(-0.16, 0, -0.13, -0.11), ts.quadraticCurveTo(-0.05, -0.1, 0, 0)));
    const tail = new THREE.Mesh(new THREE.ShapeGeometry(ts, 10), finM);
    ((tail.rotation.y = -Math.PI / 2), (tail.position.z = -len / 2 + 0.02), tail.scale.set(0.93, 0.57 + deep * 0.28, 1), (tail.name = 'tail'), g.add(tail));
    const uv24 = (mesh) => {
      let geo = mesh.geometry;
      geo.computeBoundingBox();
      let { min, max } = geo.boundingBox,
        { uv, position } = geo.attributes;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, 1 - (position.getX(k) - min.x) / (max.x - min.x), (position.getY(k) - min.y) / (max.y - min.y));
    };
    uv24(tail);
    const tall = R(6) > 0.8 || sh === 'round',
      ds = new THREE.Shape();
    (ds.moveTo(-0.11, 0), ds.quadraticCurveTo(-0.04, tall ? 0.14 : 0.06, 0.06, 0.04), ds.lineTo(0.08, 0));
    const dorsal = new THREE.Mesh(new THREE.ShapeGeometry(ds, 8), finM);
    ((dorsal.rotation.y = -Math.PI / 2), dorsal.position.set(0, H0 * 0.74, 0), uv24(dorsal), g.add(dorsal));
    const an = new THREE.Shape();
    (an.moveTo(-0.06, 0), an.quadraticCurveTo(-0.02, -0.05, 0.04, -0.01), an.lineTo(0.05, 0));
    const anal = new THREE.Mesh(new THREE.ShapeGeometry(an, 6), finM);
    ((anal.rotation.y = -Math.PI / 2), anal.position.set(0, -H0 * 0.56, -len * 0.145), uv24(anal), g.add(anal));
    for (const k of [-1, 1]) {
      const pf = new THREE.Mesh(new THREE.CircleGeometry(0.04, 12, 0, Math.PI * 0.8), finM);
      (pf.scale.set(1.2, 0.6, 1),
        pf.position.set(k * th * 0.5, -H0 * 0.2, len * 0.15),
        pf.rotation.set(0.2, k * 1.25, k * 0.6 + Math.PI),
        (pf.name = 'pfin'),
        g.add(pf));
      const vf = pf.clone();
      (vf.position.set(k * th * 0.25, -H0 * 0.75, len * 0.02), vf.scale.multiplyScalar(0.7), g.add(vf));
    }
  }
  const ez = len * 0.36;
  g.add(sph(M(0x573f33), 0, -0.004, len * 0.499, 0.009, 0.002, 0.004), sph(M(look.c2 ?? 0xdab599), 0, -0.008, len * 0.492, 0.009, 0.003, 0.008));
  for (const x of [-1, 1]) {
    const ex = x * th * 0.446;
    g.add(
      sph(M(14662996, 0.24), ex, H0 * 0.2, ez, 0.009, 0.016, 0.016),
      sph(M(657930, 0.14), ex + x * 0.005, H0 * 0.2, ez + 0.002, 0.006, 0.011, 0.011),
      sph(new THREE.MeshBasicMaterial({ color: 16777215 }), ex + x * 0.011, H0 * 0.24, ez + 0.006, 0.0025),
    );
  }
  return g;
}

// --- ajouts reportés depuis le HTML (21/12) ---
export function paquet22() {
  let p = new THREE.Group(),
    gold = M(0xffcf56),
    rose = M(0xc94848);
  p.add(
    rbox(rose, 0, -0.16, 0, 0.36, 0.28, 0.36, 0.028),
    rbox(M(0xe56451), 0, 0.085, 0, 0.397, 0.065, 0.397, 0.019),
    box(gold, 0, 0, 0, 0.405, 0.324, 0.055),
    box(gold, 0, 0, 0, 0.055, 0.326, 0.405),
  );
  for (let a of [-1, 1]) {
    let bow = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.015, 6, 16), gold);
    bow.scale.y = 0.56;
    bow.rotation.z = a * 0.55;
    bow.position.set(0.063 * a, 0.204, 0);
    p.add(bow);
  }
  return p;
}

export function petit26(t, n, i, s) {
  function fil(points, r, m) {
    t.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([y, z]) => new THREE.Vector3(0, y, z))), 23, r, 8, false), m));
  }
  fil(
    [
      [0.212, 0],
      [0.179, -0.046],
      [0.088, -0.032],
      [0.019, -0.034],
      [-0.056, 0.017],
      [-0.086, 0.072],
      [-0.051, 0.095],
      [-0.023, 0.062],
      [-0.046, 0.044],
    ],
    0.012,
    n,
  );
  t.add(sph(n, 0, 0.104, -0.017, 0.041, 0.093, 0.052), sph(i, 0, 0.101, 0.017, 0.031, 0.072, 0.022), sph(n, 0, 0.218, 0.019, 0.042, 0.049, 0.058));
  fil(
    [
      [0.207, 0.042],
      [0.197, 0.084],
      [0.188, 0.141],
    ],
    0.014,
    n,
  );
  for (let k = 0; k < 8; k++) {
    let q = 0.05 + k * 0.019;
    t.add(sph(n, 0, q, -0.068, 0.011, 0.014, 0.025));
  }
  for (let d of [-1, 1])
    t.add(sph(i, 0.036 * d, 0.226, 0.041, 0.013), sph(s, 0.043 * d, 0.226, 0.043, 0.009), sph(n, 0.012 * d, 0.264, -0.002, 0.009, 0.021, 0.011));
}
