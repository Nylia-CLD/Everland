import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { headHit } from './headGrid';
import { SPECIES_BY_ID, Species } from '../core/data';
import { hasModel, rawModel } from '../world/models';
import { grain } from '../world/grainMeubles';
import { HAB_FACE, HAB_POSE, hasHab, habPart } from './habitants3d';
import { headGeo, torsoGeo, limbGeo, torsoSDF, armSDF, legSDF, clothShell, shellGeo, smax as smaxF, smin as smin2, ellipsoid as ellipsoidF } from './sculptBody';

// Personnage « peluche-figurine » construit en pièces animables. Regarde vers +Z, pieds à y=0, ~1 m de haut.
export type Mood = 'neutral' | 'smile' | 'happy' | 'talk' | 'surprised' | 'sad' | 'angry' | 'sleepy' | 'love';
export interface Look { species: string; outfit?: [string, number, number?, string?]; acc?: [string, number?, string?][]; fur?: number; wetsuit?: boolean; hab?: string }

const matCache = new Map<string, THREE.Material>();
let fuzzTex: THREE.Texture | null = null;
/** petites fibres de feutre (bosselage fin) : donne l'aspect peluche */
function fuzz() {
  if (fuzzTex) return fuzzTex;
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!;
  x.fillStyle = '#808080'; x.fillRect(0, 0, N, N);
  for (let k = 0; k < 9000; k++) { const v = 90 + Math.random() * 90; x.strokeStyle = `rgb(${v},${v},${v})`; x.globalAlpha = 0.5; x.lineWidth = 0.8; const px = Math.random() * N, py = Math.random() * N, a = Math.random() * 6.28, l = 1.5 + Math.random() * 3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  fuzzTex = new THREE.CanvasTexture(c); fuzzTex.wrapS = fuzzTex.wrapT = THREE.RepeatWrapping; fuzzTex.repeat.set(5, 5); return fuzzTex;
}
function plush(color: number, rough = 0.78) {
  const key = 'p' + color + rough;
  let m = matCache.get(key);
  if (!m) { const sc = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.55); m = new THREE.MeshPhysicalMaterial({ color, roughness: Math.max(rough, 0.88), sheen: 1, sheenRoughness: 0.35, sheenColor: sc, bumpMap: fuzz(), bumpScale: 0.6 }); matCache.set(key, m); }
  return m;
}
/** peluche sculptée : couleurs dans les sommets, léger velours */
function plushV() { let m = matCache.get('pv'); if (!m) { m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.9, sheen: 0.7, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xffffff) }); matCache.set('pv', m); } return m; }
function plushVC() { let m = matCache.get('pvc'); if (!m) { m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.85, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffffff) }); matCache.set('pvc', m); } return m; }
/* 23/12 (matières des personnages) : le pelage des modèles (peint dans Blender, matière standard mate) devient une peluche :
 * reflet velouté (sheen) et poil fin (sorte 5 de grainMeubles). Même carte de couleurs, même forme. Une copie par matière, en cache. */
const furCache = new Map<string, THREE.Material>();
function furMat(m: any): any {
  if (!m || !m.isMeshStandardMaterial || m.transparent || m.userData?.detail) return m;
  let w = furCache.get(m.uuid);
  if (!w) {
    const p = new THREE.MeshPhysicalMaterial({ map: m.map ?? null, normalMap: m.normalMap ?? null, color: m.color.clone(), vertexColors: !!m.vertexColors, alphaTest: m.alphaTest, side: m.side,
      roughness: Math.max(0.88, m.roughness ?? 0.9), sheen: m.isMeshPhysicalMaterial ? Math.max(0.45, m.sheen) : 0.45, sheenRoughness: 0.62, sheenColor: new THREE.Color(0xc8c8c8) });   /* reflet doux : plus fort, il faisait briller le noir (oreilles du panda) comme du plastique */
    p.name = m.name; w = grain(p, 5); furCache.set(m.uuid, w);
  }
  return w;
}
function furify(o: THREE.Object3D) { o.traverse((x: any) => { if (x.isMesh) x.material = Array.isArray(x.material) ? x.material.map(furMat) : furMat(x.material); }); }
const sMesh = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, plushV()); m.castShadow = true; m.receiveShadow = true; return m; };
function gloss(color: number, rough = 0.18) {
  const key = 'g' + color + rough;
  let m = matCache.get(key);
  if (!m) { m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.8, clearcoatRoughness: 0.2 }); matCache.set(key, m); }
  return m;
}
const SPH = new THREE.SphereGeometry(1, 28, 20), SPH_LO = new THREE.SphereGeometry(1, 14, 10);
function ell(m: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, lo = false) {
  const o = new THREE.Mesh(lo ? SPH_LO : SPH, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; return o;
}
function cone(m: THREE.Material, r: number, h: number, seg = 12) { const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m); o.castShadow = true; return o; }
function cyl(m: THREE.Material, r: number, h: number, r2 = r, seg = 16) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, seg), m); o.castShadow = true; return o; }
function torus(m: THREE.Material, R: number, r: number, arc = Math.PI * 2) { const o = new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, 24, arc), m); return o; }

const clothCache = new Map<string, THREE.Material>();
/** tissu : uni, rayures, pois, vichy, fleurs, cœurs, jean — texture dessinée */
/** tissu uni des vêtements : comme la peluche, avec une trame tissée (pas pour la fourrure) */
/** trame de tissu posée sur une matière d'accessoire déjà faite (modèle Blender ou procédural) ; laisse tel quel ce qui a déjà une matière, une image, de la transparence ou qui luit */
const accWeaveCache = new Map<string, THREE.Material>();
function accWeave(m: any, kind: 1 | 4 = 4): any {
  if (!m || !m.isMeshStandardMaterial || m.map || m.transparent || m.userData?.detail || m.onBeforeCompile?.toString().includes('vGp')) return m;
  if (m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.05 && m.emissiveIntensity > 0.05) return m;
  const key = m.uuid + kind; let w = accWeaveCache.get(key); if (!w) { w = grain(m.clone(), kind); accWeaveCache.set(key, w); } return w;
}
function weave(color: number, rough = 0.9) { const key = 'tw' + color + rough; let m = clothCache.get(key); if (!m) { m = grain((plush(color, rough) as THREE.MeshPhysicalMaterial).clone(), 4); clothCache.set(key, m); } return m; }
export function clothMat(c1: number, pattern = 'uni', c2 = 0xffffff): THREE.Material {
  if (!pattern || pattern === 'uni') return weave(c1, 0.9);
  const key = c1 + ':' + c2 + ':' + pattern; let m = clothCache.get(key); if (m) return m;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d')!;
  const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
  x.fillStyle = hex(c1); x.fillRect(0, 0, 64, 64); x.fillStyle = hex(c2);
  if (pattern === 'rayures') for (let y = 0; y < 64; y += 16) x.fillRect(0, y, 64, 7);
  else if (pattern === 'pois') for (let y = 0; y < 64; y += 16) for (let i = 0; i < 64; i += 16) { x.beginPath(); x.arc(i + ((y / 16) % 2) * 8 + 4, y + 8, 3.2, 0, 7); x.fill(); }
  else if (pattern === 'vichy') { x.globalAlpha = 0.5; for (let i = 0; i < 64; i += 16) { x.fillRect(i, 0, 8, 64); x.fillRect(0, i, 64, 8); } x.globalAlpha = 1; }
  else if (pattern === 'fleurs') for (let y = 0; y < 64; y += 21) for (let i = 0; i < 64; i += 21) { const cx = i + ((y / 21) % 2) * 10 + 6, cy = y + 8; for (let p = 0; p < 5; p++) { x.beginPath(); x.arc(cx + Math.cos(p * 1.26) * 3.5, cy + Math.sin(p * 1.26) * 3.5, 2.6, 0, 7); x.fill(); } x.fillStyle = '#ffe060'; x.beginPath(); x.arc(cx, cy, 1.8, 0, 7); x.fill(); x.fillStyle = hex(c2); }
  else if (pattern === 'coeurs') for (let y = 0; y < 64; y += 16) for (let i = 0; i < 64; i += 16) { const cx = i + ((y / 16) % 2) * 8 + 4, cy = y + 6; x.beginPath(); x.arc(cx - 1.6, cy, 2, 0, 7); x.arc(cx + 1.6, cy, 2, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - 3.5, cy + 0.6); x.lineTo(cx + 3.5, cy + 0.6); x.lineTo(cx, cy + 4.5); x.fill(); }
  else if (pattern === 'jean') { x.globalAlpha = 0.18; x.fillStyle = '#ffffff'; for (let i = -64; i < 64; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.lineWidth = 1; x.strokeStyle = '#ffffff'; x.stroke(); } x.globalAlpha = 1; }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1.5); t.colorSpace = THREE.SRGBColorSpace;
  m = grain(new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.9, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff) }), 4); clothCache.set(key, m); return m;
}
let _net: THREE.Texture | null = null;
function netTex() { if (_net) return _net; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.clearRect(0, 0, 64, 64); x.fillStyle = 'rgba(255,255,255,0.28)'; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 2;
  for (let k = 0; k <= 64; k += 8) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, 64); x.stroke(); x.beginPath(); x.moveTo(0, k); x.lineTo(64, k); x.stroke(); }
  _net = new THREE.CanvasTexture(c); _net.wrapS = _net.wrapT = THREE.RepeatWrapping; _net.repeat.set(4, 2); return _net; }
export const TOOL_COLORS = { wood: 0xc48c56, metal: 0xc8ced8 };
/** tube effilé le long d'une courbe (manches courbes, fourche, bambou…) */
function taper(m: THREE.Material, pts: [number, number, number][], r0: number, r1 = r0, seg = 24, rad = 10) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, seg, 1, rad, false); const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const u = Math.floor(i / (rad + 1)) / seg; const c = curve.getPointAt(Math.min(1, u)); const v = new THREE.Vector3().fromBufferAttribute(pos, i).sub(c).setLength(r0 + (r1 - r0) * u); pos.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z); }
  geo.computeVertexNormals(); const o = new THREE.Mesh(geo, m); o.castShadow = true;
  for (const [k, q] of [[0, pts[0]], [1, pts[pts.length - 1]]] as const) { const cap = new THREE.Mesh(new THREE.SphereGeometry(k ? r1 : r0, rad, 6), m); cap.position.set(q[0], q[1], q[2]); o.add(cap); }
  return o;
}
/** plaque découpée (contour 2D) épaissie avec bords arrondis ; bend = creusement en cuillère */
function plate(m: THREE.Material, outline: [number, number][], depth: number, bevel: number, bend = 0) {
  const sh = new THREE.Shape(); outline.forEach(([x, y], k) => (k ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 16 }); geo.translate(0, 0, -depth / 2);
  if (bend) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + bend * p.getX(i) * p.getX(i)); }
  geo.computeVertexNormals(); const o = new THREE.Mesh(geo, m); o.castShadow = true; return o;
}
/** contour lisse : points de contrôle → courbe fermée échantillonnée */
function smoothOutline(pts: [number, number][], n = 48): [number, number][] { const c = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))); return c.getPoints(n).map((v) => [v.x, v.y]); }
/** variantes de couleur des outils (personnalisation à l'établi). 23/12 : palettes de la planche des couleurs de pelle.
 *  h = couleur principale (remplace le vert sauge), m = bagues et rivets (remplacent l'or). Le bois, les feuilles et la fleur ne changent pas.
 *  L'ordre est enregistré dans les sauvegardes (save.toolSkin) : ajouter seulement à la fin. */
export const TOOL_SKINS: { name: string; h: number; m: number; a: number; rainbow?: boolean }[] = [
  { name: 'Naturel', h: 0x6f8f5e, m: 0xd4a636, a: -1 }, { name: 'Cerise', h: 0xe88f98, m: 0xf2e4c8, a: -1 }, { name: 'Lagon', h: 0x7fa8d8, m: 0xc9d1dc, a: -1 },
  { name: 'Sapin', h: 0x3f6e4a, m: 0xd4a636, a: -1 }, { name: 'Bonbon', h: 0xc4a6e6, m: 0xa8dcc8, a: -1, rainbow: true }, { name: 'Doré', h: 0xf3ead8, m: 0xe0b23a, a: -1 },
  { name: 'Forge', h: 0x7a4a2c, m: 0xc8784a, a: -1 }, { name: 'Lilas', h: 0xb49be0, m: 0xe0e4ec, a: -1 },
];
/* familles de couleurs des outils v3 : vert sauge (couleur principale) et or (bagues, rivets) */
const SKIN_MAIN = new Set([0x6f8f5e, 0x9cc285, 0x86ad72, 0x7f9f6e, 0x5f7f4e]), SKIN_MAIN_BASE = 0x6f8f5e;
const SKIN_METAL = new Set([0xd4a636, 0xe0b862, 0xe8c46a, 0xc8962c, 0xe6b84a]), SKIN_METAL_BASE = 0xd4a636;
/** même écart de clarté que la couleur d'origine avec sa famille, mais teinte et saturation de la palette */
function skinShift(c: number, base: number, to: number) {
  const hc = new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }), hb = new THREE.Color(base).getHSL({ h: 0, s: 0, l: 0 }), ht = new THREE.Color(to).getHSL({ h: 0, s: 0, l: 0 });
  const l = Math.min(0.95, Math.max(0.08, ht.l + (hc.l - hb.l) * (ht.l > 0.85 ? 0.45 : 0.9)));
  return new THREE.Color().setHSL(ht.h, Math.min(1, ht.s * (hb.s > 0 ? hc.s / hb.s : 1)), l);
}
const skinCache = new Map<string, THREE.Material>();
export function toolMesh(key: string): THREE.Group {
  const [kind, vs] = key.split('#'); const g = toolMeshBase(kind); const V = TOOL_SKINS[+vs || 0];
  if (!V || !+vs) return g;
  const fam = (c: number) => SKIN_MAIN.has(c) ? 1 : SKIN_METAL.has(c) ? 2 : 0;
  const recol = (c: THREE.Color, y = 0) => { const h = c.getHex(), f = fam(h); if (!f) return null;
    if (f === 1 && V.rainbow) { const r = new THREE.Color().setHSL(((y * 1.6) % 1 + 1) % 1, 0.55, 0.8); return r; }
    return f === 1 ? skinShift(h, SKIN_MAIN_BASE, V.h) : skinShift(h, SKIN_METAL_BASE, V.m); };
  g.traverse((o) => { const me = o as THREE.Mesh; if (!me.isMesh) return; const mt = me.material as THREE.MeshPhysicalMaterial; if (!mt) return;
    if (mt.vertexColors && me.geometry.attributes.color) {   // lames et fers peints dans les sommets : on repeint chaque sommet
      const geo = me.geometry.clone(), col = geo.attributes.color, pos = geo.attributes.position, c = new THREE.Color(); let any = false;
      for (let i = 0; i < col.count; i++) { c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
        /* couleurs des sommets mélangées : on cherche la famille la plus proche */
        const dM = c.clone().sub(new THREE.Color(0x9cc285)), dG = c.clone().sub(new THREE.Color(0xe0b862)), dm = dM.r * dM.r + dM.g * dM.g + dM.b * dM.b, dg = dG.r * dG.r + dG.g * dG.g + dG.b * dG.b;
        const isGreen = c.g > c.r && c.g > c.b; if (!isGreen && dg > 0.05) continue;
        const n = isGreen && dm <= dg ? (V.rainbow ? new THREE.Color().setHSL(((pos.getX(i) * 4 + 0.5) % 1 + 1) % 1, 0.6, 0.78) : skinShift(c.getHex(), SKIN_MAIN_BASE, V.h)) : skinShift(c.getHex(), SKIN_METAL_BASE, V.m);
        col.setXYZ(i, n.r, n.g, n.b); any = true; }
      if (any) { col.needsUpdate = true; me.geometry = geo; } return; }
    if (!mt.color || mt.map) return; const h = mt.color.getHex(); if (!fam(h)) return;
    const box = new THREE.Box3().setFromObject(me), y = (box.min.y + box.max.y) / 2;
    const ck = mt.uuid + '|' + vs + (V.rainbow ? '|' + Math.round(y * 20) : ''); let nm = skinCache.get(ck);
    if (!nm) { nm = mt.clone(); if ((mt as any).customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) { nm.onBeforeCompile = mt.onBeforeCompile; nm.customProgramCacheKey = mt.customProgramCacheKey; } (nm as THREE.MeshPhysicalMaterial).color.copy(recol(mt.color, y)!); skinCache.set(ck, nm); }
    me.material = nm; });
  return g;
}
const GOLDISH = (c: number) => { const h = new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }); return h.h > 0.08 && h.h < 0.17 && h.s > 0.45; };
const WOODISH = (c: number) => { const h = new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }); return h.h > 0.02 && h.h < 0.13 && h.s > 0.25 && h.l < 0.72; };
function varnish(color: number, rough = 0.42) { const key = 'w' + color + rough; let m = matCache.get(key); if (!m) { m = grain(new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.45, clearcoatRoughness: 0.35 }), WOODISH(color) ? 0 : 1); matCache.set(key, m); } return m; }
function satin(color: number, rough = 0.3) { const key = 's' + color + rough; let m = matCache.get(key); if (!m) { m = grain(new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 }), GOLDISH(color) ? 2 : 1); matCache.set(key, m); } return m; }
function toolMeshBase(kind: string): THREE.Group {
  // outils dessinés pour être reconnaissables ; le manche part de la main (origine) vers +y
  const g = new THREE.Group(); const W = plush(TOOL_COLORS.wood, 0.7), Wd = plush(0x8a5a36, 0.7), M = gloss(TOOL_COLORS.metal, 0.3);
  const stick = (h: number, r = 0.016, mat: THREE.Material = W, y0 = -0.08) => { const s = cyl(mat, r, h); s.position.y = y0 + h / 2; g.add(s); return s; };
  if (kind === 'shovel') {   // 22/12 — pelle refaite : cotes de planches/Pelle-1-planche.png, style de la planche de référence (vert sauge, bois chaud, or, fleur, liane)
    // origine = barre de la poignée en D ; manche vers +y ; face avant de la lame vers +z ; 1,05 m
    const Wv = varnish(TOOL_COLORS.wood), Sg = satin(0x6f8f5e, 0.45), Au = satin(0xd4a636, 0.25), Cr = varnish(0xf2e4c8, 0.55), Lf = varnish(0x7fa856, 0.5), LfD = varnish(0x5e8a40, 0.5);
    // poignée en D : barre en bois avec embouts dorés, montants vert sauge
    { const bar = cyl(Wv, 0.022, 0.1, 0.022, 18); bar.rotation.z = Math.PI / 2; g.add(bar); for (const sx of [-1, 1]) g.add(ell(Au, sx * 0.058, 0, 0, 0.012, 0.016, 0.016)); }
    for (const sx of [-1, 1]) g.add(taper(Sg, [[sx * 0.058, 0.0, 0], [sx * 0.06, 0.05, 0], [sx * 0.04, 0.1, 0], [sx * 0.016, 0.135, 0]], 0.0145, 0.016, 18, 10));
    { const coll = cyl(Sg, 0.026, 0.04, 0.03, 20); coll.position.y = 0.15; g.add(coll); for (const a of [0, Math.PI]) g.add(ell(Au, Math.sin(a) * 0.029, 0.15, Math.cos(a) * 0.029, 0.006, 0.006, 0.006)); }
    { // petite fleur crème à la base de la poignée, sur la face avant
      const f = new THREE.Group(); f.position.set(0, 0.112, 0.024); f.scale.setScalar(1.6);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; f.add(ell(Cr, Math.sin(a) * 0.011, Math.cos(a) * 0.011, 0, 0.009, 0.009, 0.004)); }
      f.add(ell(Au, 0, 0, 0.003, 0.005, 0.005, 0.004)); g.add(f);
      for (const sx of [-1, 1]) { const l = ell(Lf, sx * 0.03, 0.1, 0.02, 0.017, 0.007, 0.004); l.rotation.z = sx * 0.6; g.add(l); } }
    g.add(taper(Wv, [[0, 0.165, 0], [0, 0.42, 0.002], [0, 0.69, 0]], 0.0205, 0.02, 24, 14));                                 // manche Ø 4,1 cm
    { // liane qui s'enroule sous la main (entre 18 et 34 cm de la poignée), avec 4 feuilles
      const pts: [number, number, number][] = []; for (let k = 0; k <= 24; k++) { const t = k / 24, a = t * Math.PI * 3.2 + 0.4; pts.push([Math.sin(a) * 0.024, 0.18 + t * 0.16, Math.cos(a) * 0.024]); }
      g.add(taper(Lf, pts, 0.0055, 0.0035, 60, 6));
      for (const t of [0.15, 0.4, 0.65, 0.9]) { const a = t * Math.PI * 3.2 + 0.4, y = 0.18 + t * 0.16; const l = ell(t > 0.5 ? LfD : Lf, Math.sin(a) * 0.04, y + 0.006, Math.cos(a) * 0.04, 0.021, 0.009, 0.0045); l.rotation.y = a; l.rotation.z = 0.5; g.add(l); } }
    { const fer = cyl(Sg, 0.026, 0.11, 0.03, 20); fer.position.y = 0.69; g.add(fer);                                        // bague vert sauge
      for (const y of [0.655, 0.725]) { const band = torus(Sg, 0.029, 0.005); band.rotation.x = Math.PI / 2; band.position.y = y; g.add(band); }
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + Math.PI / 4; for (const y of [0.668, 0.712]) g.add(ell(Au, Math.sin(a) * 0.0295, y, Math.cos(a) * 0.0295, 0.0055, 0.0055, 0.0055)); } }
    const half: [number, number][] = [[0, 0.742], [0.07, 0.745], [0.124, 0.752], [0.13, 0.8], [0.129, 0.86], [0.124, 0.92], [0.104, 0.975], [0.062, 1.018], [0.024, 1.046], [0, 1.053]];
    const hc = new THREE.SplineCurve(half.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(80);
    const halfW = (y: number) => { for (let k = 1; k < hc.length; k++) if (hc[k].y >= y) { const a = hc[k - 1], b = hc[k], t = (y - a.y) / Math.max(1e-6, b.y - a.y); return a.x + (b.x - a.x) * t; } return 0; };
    const zAt = (x: number, y: number) => 1.6 * x * x + 0.018 * Math.pow(Math.max(0, (y - 0.8) / 0.253), 2);
    { // lame vert sauge, vraie surface fine bombée avec épaisseur ; bords usés dorés (couleurs dans les sommets)
      const NX = 28, NY = 44, y0 = 0.742, y1 = 1.053, T = 0.012, pos: number[] = [], col: number[] = [], idx: number[] = [];
      const cS = new THREE.Color(0x9cc285), cW = new THREE.Color(0xe0b862), cD = new THREE.Color(0x86ad72);
      const ys = (j: number) => y0 + (y1 - y0) * (1 - Math.pow(1 - j / NY, 1.4));
      for (const side of [0, 1]) for (let j = 0; j <= NY; j++) { const y = ys(j), w = Math.max(0.0015, halfW(y) * 0.985);
        for (let i = 0; i <= NX; i++) { const x = -w + (2 * w * i) / NX; pos.push(x, y, zAt(x, y) - (side ? T : 0));
          const edgeD = Math.min((w - Math.abs(x)) / 0.02, (y1 - y) / 0.03, 1), wobble = 0.5 + 0.5 * Math.sin(y * 140 + x * 90) * Math.sin(y * 57);
          const k = Math.max(0, 1 - edgeD * (0.8 + 0.4 * wobble)); const c = (side ? cD : cS).clone().lerp(cW, Math.min(1, k * 1.2)); col.push(c.r, c.g, c.b); } }
      const R = NX + 1, F = (NY + 1) * R;
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const q = j * R + i; idx.push(q, q + 1, q + R, q + 1, q + R + 1, q + R); const b2 = F + q; idx.push(b2, b2 + R, b2 + 1, b2 + 1, b2 + R, b2 + R + 1); }
      const edge = (a: number, b: number) => { idx.push(a, F + a, b, b, F + a, F + b); };
      for (let j = 0; j < NY; j++) { edge(j * R + R + 0, j * R + 0); edge(j * R + NX, j * R + R + NX); }
      for (let i = 0; i < NX; i++) { edge(i, i + 1); edge(NY * R + i + 1, NY * R + i); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const blade = new THREE.Mesh(geo, grain(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2, clearcoat: 0.4, clearcoatRoughness: 0.4 }), 1)); blade.castShadow = true; g.add(blade); }
    const out = [...hc.map((v) => [v.x, v.y] as [number, number]), ...hc.slice(0, -1).reverse().map((v) => [-v.x, v.y] as [number, number])];
    g.add(taper(satin(0xe0b862, 0.3), out.filter(([, y]) => y > 0.79).map(([x, y]) => [x * 0.985, y, zAt(x * 0.985, y) - 0.006] as [number, number, number]), 0.0066, 0.0066, 60, 6));   // tranche arrondie
    g.add(taper(Sg, [-0.122, -0.06, 0, 0.06, 0.122].map((x) => [x, 0.745 + Math.abs(x) * 0.05, zAt(x, 0.75) - 0.004] as [number, number, number]), 0.0085, 0.0085, 30, 8)); // épaule
    g.add(taper(Sg, [[0, 0.73, 0.004], [0, 0.8, 0.008], [0, 0.88, zAt(0, 0.88) + 0.004]], 0.016, 0.004, 16, 10));             // nervure centrale (devant)
    { // motif de feuille crème sur la face avant, près de la pointe
      const leafS = (w: number, h: number) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(w, h * 0.45, 0, h); sh.quadraticCurveTo(-w, h * 0.45, 0, 0); return new THREE.ShapeGeometry(sh, 10); };
      const MC = new THREE.MeshStandardMaterial({ color: 0xf2e4c8, roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
      const put = (geo: THREE.BufferGeometry, x: number, y: number, rz: number) => { const m = new THREE.Mesh(geo, MC); m.position.set(x, y, zAt(x, y) + 0.0012); m.rotation.z = rz; g.add(m); };
      put(leafS(0.024, 0.085), 0, 0.875, 0); put(leafS(0.019, 0.065), -0.01, 0.875, 0.8); put(leafS(0.019, 0.065), 0.01, 0.875, -0.8);
      for (const sx of [-1, 1]) { const pts: [number, number, number][] = []; for (let k = 0; k <= 10; k++) { const t = k / 10, x = sx * (0.018 + t * 0.07), y = 0.868 - Math.sin(t * Math.PI) * 0.02 + t * 0.012; pts.push([x, y, zAt(x, y) + 0.0015]); } g.add(taper(Cr, pts, 0.0055, 0.002, 20, 5)); } }
    g.userData.tip = new THREE.Vector3(0, 1.053, 0.018);
    g.userData.carry = 0.38;   // 0,44 avant : la poignée en D frôlait le sol pendant les petits gestes d'attente   // tenue au repos : la main serre le manche à 44 cm de la poignée (au-dessus de la liane), lame devant
  }
  else if (kind === 'shovel_old') { stick(0.6); const grip = cyl(Wd, 0.012, 0.09); grip.rotation.z = Math.PI / 2; grip.position.y = -0.08; g.add(grip); const blade = ell(M, 0, 0.62, 0, 0.075, 0.1, 0.018, true); g.add(blade); const neck = cyl(M, 0.02, 0.06); neck.position.y = 0.52; g.add(neck); }
  else if (kind === 'axe_pierre') {   // hache de pierre : manche fendu au sommet, silex taillé à facettes serré par une lanière de cuir croisée
    g.add(taper(W, [[0, -0.09, 0], [0.004, 0.12, 0.012], [0, 0.32, 0.004], [-0.004, 0.52, -0.012]], 0.021, 0.019, 20, 10));
    g.add(taper(Wd, [[0, 0.52, -0.012], [0, 0.545, -0.016]], 0.019, 0.012, 4, 10));
    const out = smoothOutline([[-0.03, 0.428], [0.04, 0.414], [0.11, 0.398], [0.165, 0.402], [0.192, 0.452], [0.165, 0.505], [0.11, 0.51], [0.04, 0.494], [-0.03, 0.48], [-0.046, 0.454], [-0.03, 0.428]], 30);
    const sh = new THREE.Shape(); out.forEach(([x, y], k) => (k ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    let geo: THREE.BufferGeometry = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 6 }); geo.translate(0, 0, -0.01);
    const pp = geo.attributes.position; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const bump = new Map<string, number>(); for (let k = 0; k < pp.count; k++) { const x = pp.getX(k), y = pp.getY(k), z = pp.getZ(k); const kk = `${Math.round(x * 300)},${Math.round(y * 300)},${Math.round(z * 300)}`; if (!bump.has(kk)) bump.set(kk, (rnd() - 0.5) * 0.009);
      const t = Math.max(0, (x - 0.08) / 0.11); pp.setXYZ(k, x, y, z * (1 - 0.75 * t) + bump.get(kk)! * (1 - t)); }
    geo.computeVertexNormals(); const flint = new THREE.MeshStandardMaterial({ color: 0x6d6a66, roughness: 0.55, metalness: 0.05, flatShading: true });
    const head = new THREE.Mesh(geo, flint); head.castShadow = true; head.rotation.y = -Math.PI / 2; g.add(head);
    const edge = plate(new THREE.MeshStandardMaterial({ color: 0xb4aea4, roughness: 0.4, flatShading: true }), smoothOutline([[0.155, 0.405], [0.18, 0.428], [0.198, 0.452], [0.18, 0.48], [0.155, 0.506], [0.172, 0.455], [0.155, 0.405]], 16), 0.006, 0.002); edge.rotation.y = -Math.PI / 2; g.add(edge);
    const L = plush(0x8a5634, 0.85), L2 = plush(0x6e4026, 0.85);
    for (let k = 0; k < 4; k++) { const y = 0.418 + k * 0.024; const t = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 6, 18), k % 2 ? L2 : L); t.rotation.x = Math.PI / 2; t.position.set(0, y, 0); g.add(t); }
    for (const sg of [1, -1]) g.add(taper(L, [[0.03 * sg, 0.41, 0.03], [0.036 * sg, 0.455, 0.0], [0.03 * sg, 0.5, -0.03]], 0.0055, 0.0055, 8, 6));
    const tail = taper(L2, [[0.03, 0.41, 0.03], [0.035, 0.37, 0.045], [0.03, 0.33, 0.052]], 0.005, 0.003, 8, 5); g.add(tail);
    for (let k = 0; k < 3; k++) { const b = cyl(plush(0x7a5232, 0.9), 0.022, 0.03); b.position.y = -0.04 + k * 0.035; g.add(b); }
  }
  else if (kind === 'axe') {   // 22/12 — hache refaite, même famille que la pelle (bois verni, vert sauge, or, fleur crème, liane) ; 0,78 m, échelle 1
    // origine = la main (bas du manche) ; manche vers +y ; tranchant vers +z ; fer exagéré pour être lisible vu de haut
    const Wv = varnish(TOOL_COLORS.wood), Sg = satin(0x6f8f5e, 0.45), Au = satin(0xd4a636, 0.25), Cr = varnish(0xf2e4c8, 0.55), Lf = varnish(0x7fa856, 0.5), LfD = varnish(0x5e8a40, 0.5);
    // manche galbé (profil en S léger, comme un vrai manche de hachette), renflement au bout pour ne pas glisser
    g.add(taper(Wv, [[0, -0.075, -0.006], [0, 0.08, 0.012], [0, 0.3, 0.03], [0, 0.5, 0.016], [0, 0.7, -0.004]], 0.026, 0.0215, 30, 16));   // 22/12 v3 (planche hache.png) : manche plus gros et plus courbé
    g.add(ell(Wv, 0, -0.088, -0.008, 0.034, 0.03, 0.035));
    
    { // poignée : cuir vert foncé enroulé en croisillons (relief), grosses bagues dorées à rivets (v3)
      const SgD = satin(0x4f6e3e, 0.55), zc = (y: number) => -0.006 + (y + 0.075) * 0.12;
      g.add(taper(SgD, [[0, -0.065, zc(-0.065)], [0, 0.02, zc(0.02)], [0, 0.115, zc(0.115)]], 0.028, 0.027, 12, 16));
      for (const dir of [1, -1]) for (let w = 0; w < 2; w++) { const pts: [number, number, number][] = []; for (let k = 0; k <= 40; k++) { const t = k / 40, y = -0.06 + t * 0.17, a2 = dir * t * Math.PI * 4 + w * Math.PI; pts.push([Math.sin(a2) * 0.0285, y, zc(y) + Math.cos(a2) * 0.0285]); } g.add(taper(dir > 0 ? Sg : SgD, pts, 0.0058, 0.0058, 90, 6)); }
      for (const y of [-0.07, 0.122]) { const b2 = torus(Au, 0.03, 0.0085); b2.rotation.x = Math.PI / 2; b2.scale.z = 1.6; b2.position.set(0, y, zc(y)); g.add(b2); for (let k = 0; k < 6; k++) { const a2 = (k / 6) * Math.PI * 2 + 0.3; g.add(ell(Au, Math.sin(a2) * 0.039, y, zc(y) + Math.cos(a2) * 0.039, 0.005, 0.005, 0.005)); } } }
    { // liane qui s'enroule au milieu du manche, 3 feuilles
      const pts: [number, number, number][] = []; for (let k = 0; k <= 20; k++) { const t = k / 20, a = t * Math.PI * 2.6 + 1.2; pts.push([Math.sin(a) * 0.029, 0.2 + t * 0.15, 0.028 + Math.cos(a) * 0.029]); }
      g.add(taper(Lf, pts, 0.0065, 0.004, 50, 6));
      for (const t of [0.2, 0.55, 0.88]) { const a = t * Math.PI * 2.6 + 1.2, y = 0.2 + t * 0.15; const l = ell(t > 0.5 ? LfD : Lf, Math.sin(a) * 0.046, y + 0.005, 0.028 + Math.cos(a) * 0.046, 0.026, 0.011, 0.005); l.rotation.y = a; l.rotation.z = 0.5; g.add(l); } }
    // fer : un seul volume lissé (talon arrondi derrière, œil autour du manche, lame qui s'évase en « barbe »), sections arrondies
    const YH = 0.6, KZ = 1.6, KH = 1.85, sec = (z: number, hh: number, t: number, ym: number) => (z > 0.025 ? { z: 0.025 + (z - 0.025) * KZ, hh: hh * KH, t: t * 1.7 + 0.006, ym: YH + (ym - YH) * KH } : { z, hh, t: t * 1.35, ym });   // v3 : fer nettement plus épais et bombé
    const S = [sec(-0.068, 0.012, 0.008, YH), sec(-0.064, 0.026, 0.017, YH), sec(-0.05, 0.034, 0.024, YH), sec(-0.025, 0.04, 0.028, YH), sec(0.0, 0.042, 0.029, YH), sec(0.025, 0.04, 0.026, YH),
      sec(0.05, 0.038, 0.02, YH - 0.003), sec(0.08, 0.046, 0.015, YH - 0.012), sec(0.11, 0.062, 0.011, YH - 0.022), sec(0.14, 0.08, 0.0075, YH - 0.03), sec(0.165, 0.094, 0.005, YH - 0.034),
      sec(0.182, 0.098, 0.0032, YH - 0.035), sec(0.19, 0.088, 0.0018, YH - 0.035), sec(0.194, 0.06, 0.001, YH - 0.035)];
    { const NA = 36, pos: number[] = [], col: number[] = [], idx: number[] = [], cB = new THREE.Color(0x6f8f5e), cS2 = new THREE.Color(0x86a86e), cW = new THREE.Color(0xe8c46a), cE = new THREE.Color(0xf4e2a8);
      const sp = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
      // tranchant légèrement courbe : les sections de la lame avancent au milieu et reculent en haut et en bas
      for (const s2 of S) for (let k = 0; k < NA; k++) { const th = (k / NA) * Math.PI * 2, cx = Math.cos(th), cy = Math.sin(th), y = s2.ym + sp(cy, 0.55) * s2.hh;
        const bow = s2.z > 0.06 ? (1 - Math.pow((y - s2.ym) / Math.max(0.03, s2.hh), 2)) * 0.012 * Math.min(1, (s2.z - 0.06) / 0.1) : 0;
        pos.push(sp(cx, 0.45) * s2.t, y, s2.z + bow);
        const u = 0; let c = s2.z < 0.035 ? cB.clone() : cB.clone().lerp(cS2, Math.min(1, (s2.z - 0.035) / 0.05));
        const zr = 0.025 + (s2.z - 0.025) / KZ; if (zr > 0.15) c = c.lerp(cW, Math.min(1, (zr - 0.15) / 0.006)); if (zr > 0.19) c = cE.clone(); /* v3 : large tranchant doré */ void u; col.push(c.r, c.g, c.b); }
      for (let j = 0; j < S.length - 1; j++) for (let k = 0; k < NA; k++) { const a = j * NA + k, b = j * NA + ((k + 1) % NA), c = a + NA, d = b + NA; idx.push(a, c, b, b, c, d); }
      const n0 = pos.length / 3; pos.push(0, S[0].ym, S[0].z - 0.002); col.push(cB.r, cB.g, cB.b); for (let k = 0; k < NA; k++) idx.push(n0, k, (k + 1) % NA);
      const L2 = S.length - 1, n1 = pos.length / 3; pos.push(0, S[L2].ym, S[L2].z + 0.003); col.push(cE.r, cE.g, cE.b); for (let k = 0; k < NA; k++) idx.push(n1, L2 * NA + ((k + 1) % NA), L2 * NA + k);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const head = new THREE.Mesh(geo, grain(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.25, clearcoat: 0.5, clearcoatRoughness: 0.3 }), 1)); head.castShadow = true; g.add(head); }
    // bagues dorées de part et d'autre de l'œil, coin doré au sommet du manche, rivets
    for (const y of [YH - 0.058, YH + 0.055]) { const b2 = torus(Au, 0.026, 0.0075); b2.rotation.x = Math.PI / 2; b2.position.set(0, y, -0.001); g.add(b2); }
    { const cap = cyl(Wv, 0.024, 0.02, 0.022, 16); cap.position.set(0, 0.708, -0.004); g.add(cap); }
    for (const sx of [-1, 1]) for (const z of [-0.035, 0.03]) g.add(ell(Au, sx * (z < 0 ? 0.036 : 0.034), YH, z, 0.0035, 0.008, 0.008));
    { // petite fleur crème et feuille gravée sur chaque face de la lame
      const MC = new THREE.MeshStandardMaterial({ color: 0xf2e4c8, roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
      const leafS = (w: number, h: number) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(w, h * 0.45, 0, h); sh.quadraticCurveTo(-w, h * 0.45, 0, 0); return new THREE.ShapeGeometry(sh, 10); };
      for (const sx of [-1, 1]) { const tz = (z: number) => { let a = S[0]; for (const s2 of S) if (s2.z <= z) a = s2; return a.t; };
        for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2, z = 0.15 + Math.cos(a) * 0.028, y = YH - 0.02 + Math.sin(a) * 0.028; const p = ell(Cr, sx * (tz(z) + 0.002), y, z, 0.004, 0.021, 0.021); g.add(p); }
        g.add(ell(Au, sx * (tz(0.15) + 0.004), YH - 0.02, 0.15, 0.004, 0.013, 0.013));
        for (const sz of [-1, 1]) { const l = ell(Lf, sx * (tz(0.15 + sz * 0.06) + 0.002), YH - 0.04 + sz * 0.004, 0.15 + sz * 0.06, 0.003, 0.009, 0.02); l.rotation.x = sz * 0.5; g.add(l); } }
      void MC; void leafS; }
    { const pts: [number, number, number][] = []; for (let k = 0; k <= 12; k++) { const t = -1 + k / 6, y = YH - 0.035 * KH + t * 0.093 * KH; pts.push([0, y, 0.025 + 0.163 * KZ + 0.012 * (1 - t * t)]); } g.add(taper(satin(0xe8c46a, 0.25), pts, 0.0028, 0.0028, 30, 6)); }   // fil doré du tranchant
    g.userData.tip = new THREE.Vector3(0, YH - 0.035 * KH, 0.025 + 0.17 * KZ);
    g.userData.spin = Math.PI / 4;   // tenue au repos : fer tourné de 45° (essayé 0°, 45°, 90° de face, de profil et de dos : 45° se lit le mieux partout)
  }
  else if (kind === 'axe_old') { stick(0.5, 0.018); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.13, -0.04); sh.quadraticCurveTo(0.17, 0.05, 0.13, 0.14); sh.lineTo(0, 0.1); sh.lineTo(0, 0); const head = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), M); head.position.set(0.01, 0.32, -0.015); g.add(head); }
  else if (kind === 'rod') {   // 22/12 — canne refaite, même famille que la pelle, la hache et le filet ; 1,4 m, échelle 1
    // origine = la main (sur la poignée) ; canne vers +y, qui ploie vers +z (au repos +z regarde le sol) ; moulinet et anneaux côté +z
    const Wv = varnish(TOOL_COLORS.wood), Sg = satin(0x6f8f5e, 0.45), Au = satin(0xd4a636, 0.25), Cr = varnish(0xf2e4c8, 0.55), Lf = varnish(0x7fa856, 0.5), LfD = varnish(0x5e8a40, 0.5);
    // poignée en liège crème, bagues vert sauge et dorées, talon doré
    { /* v3 (planche canne.png) : poignée en cuir vert croisé en relief, grosses bagues dorées à rivets, bout en bois arrondi */
      const SgD = satin(0x4f6e3e, 0.55); g.add(taper(SgD, [[0, -0.1, 0], [0, 0.0, 0], [0, 0.13, 0]], 0.027, 0.025, 10, 14));
      for (const dir of [1, -1]) for (let w = 0; w < 2; w++) { const pp: [number, number, number][] = []; for (let k = 0; k <= 40; k++) { const t = k / 40, y = -0.095 + t * 0.22, a2 = dir * t * Math.PI * 5 + w * Math.PI; pp.push([Math.sin(a2) * 0.027, y, Math.cos(a2) * 0.027]); } g.add(taper(dir > 0 ? Sg : SgD, pp, 0.0055, 0.0055, 90, 6)); }
      for (const y of [-0.103, 0.135]) { const b2 = torus(Au, 0.029, 0.008); b2.rotation.x = Math.PI / 2; b2.scale.z = 1.6; b2.position.set(0, y, 0); g.add(b2); for (let k = 0; k < 6; k++) { const a2 = (k / 6) * Math.PI * 2 + 0.3; g.add(ell(Au, Math.sin(a2) * 0.0375, y, Math.cos(a2) * 0.0375, 0.0045, 0.0045, 0.0045)); } }
      g.add(ell(Wv, 0, -0.118, 0, 0.03, 0.026, 0.03)); }
    for (const [y, m] of [[0.155, Sg], [0.175, Au]] as [number, THREE.Material][]) { const c = cyl(m, 0.025, 0.024, 0.024, 16); c.position.y = y; g.add(c); }
    // brin en bois verni qui ploie, 5 anneaux dorés côté +z
    const pts: [number, number, number][] = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([0, 0.17 + t * 1.12, t * t * 0.16]); }
    g.add(taper(Wv, pts, 0.023, 0.0085, 50, 12));
    const cv = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const guides: THREE.Vector3[] = [];
    for (const t of [0.12, 0.33, 0.52, 0.7, 0.86, 0.995]) { const q = cv.getPointAt(t), tg = cv.getTangentAt(t), n = new THREE.Vector3(0, -tg.z, tg.y).normalize(), rr = 0.015 - t * 0.006;
      const ring = torus(Au, rr, 0.0036); ring.position.copy(q).addScaledVector(n, 0.015 + rr); ring.lookAt(ring.position.clone().add(tg)); g.add(ring);
      const foot = cyl(Au, 0.0035, 0.014); foot.position.copy(q).addScaledVector(n, 0.009); foot.lookAt(foot.position.clone().add(n)); foot.rotateX(Math.PI / 2); g.add(foot); guides.push(ring.position.clone()); }
    { g.add(ell(Wv, cv.getPointAt(1).x, cv.getPointAt(1).y + 0.006, cv.getPointAt(1).z, 0.014, 0.014, 0.014)); const tipC = cyl(Au, 0.0095, 0.012, 0.009, 12); tipC.position.copy(cv.getPointAt(1)); g.add(tipC); }
    // bagues vert sauge le long du brin, liane avec 3 feuilles au-dessus de la poignée
    for (const t of [0.06, 0.4, 0.62]) { const q = cv.getPointAt(t); const b2 = cyl(Au, 0.0215 - t * 0.011, 0.022, 0.0215 - t * 0.011, 16); b2.rotateX(Math.PI / 2); b2.position.copy(q); b2.lookAt(q.clone().add(cv.getTangentAt(t))); g.add(b2); }
    { const vp: [number, number, number][] = []; for (let k = 0; k <= 18; k++) { const t = k / 18, a = t * Math.PI * 2.6 + 0.3, q = cv.getPointAt(0.04 + t * 0.14), r = 0.017 - t * 0.002; vp.push([q.x + Math.sin(a) * r, q.y, q.z + Math.cos(a) * r]); }
      g.add(taper(Lf, vp, 0.0042, 0.0028, 40, 6));
      for (const [k, d] of [[3, Lf], [9, LfD], [15, Lf]] as [number, THREE.Material][]) { const [x, y, z] = vp[k], a = (k / 18) * Math.PI * 2.6 + 0.3; const l = ell(d, x + Math.sin(a) * 0.014, y + 0.004, z + Math.cos(a) * 0.014, 0.016, 0.007, 0.0038); l.rotation.y = a; l.rotation.z = 0.5; g.add(l); } }
    // moulinet vert sauge et or, côté +z, manivelle à bouton crème
    const RP = new THREE.Vector3(0, 0.07, 0.07);
    { const foot = cyl(Au, 0.008, 0.05); foot.rotation.x = Math.PI / 2; foot.position.set(0, 0.07, 0.035); g.add(foot);
      const drum = cyl(Sg, 0.052, 0.042, 0.052, 28); drum.rotation.z = Math.PI / 2; drum.position.copy(RP); g.add(drum);
      for (const sx of [-1, 1]) { const rim = torus(Au, 0.052, 0.006); rim.rotation.y = Math.PI / 2; rim.position.set(sx * 0.021, RP.y, RP.z); g.add(rim); }
      const spool = cyl(Cr, 0.036, 0.044, 0.036, 20); spool.rotation.z = Math.PI / 2; spool.position.copy(RP); g.add(spool);
      const ax = cyl(Au, 0.01, 0.024); ax.rotation.z = Math.PI / 2; ax.position.set(0.032, RP.y, RP.z); g.add(ax);
      const arm = cyl(Au, 0.007, 0.06); arm.position.set(0.045, RP.y - 0.026, RP.z); g.add(arm);
      g.add(ell(Au, 0.052, RP.y - 0.058, RP.z, 0.014, 0.018, 0.014));
      const f = new THREE.Group(); f.position.set(-0.028, RP.y, RP.z); f.rotation.y = -Math.PI / 2; f.scale.setScalar(2.6); for (const sz of [-1, 1]) { const l = ell(Lf, -0.028, RP.y + 0.03, RP.z + sz * 0.025, 0.004, 0.009, 0.02); l.rotation.x = sz * 0.6; g.add(l); }   // petite fleur crème sur le flanc du moulinet
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; f.add(ell(Cr, Math.sin(a) * 0.009, Math.cos(a) * 0.009, 0, 0.0075, 0.0075, 0.0035)); }
      f.add(ell(Au, 0, 0, 0.003, 0.0042, 0.0042, 0.0035)); g.add(f); }
    { // fil crème du moulinet au bout, en passant par les anneaux
      const lp = [RP.clone().add(new THREE.Vector3(0, 0.0, 0.04)), ...guides, cv.getPointAt(1).add(new THREE.Vector3(0, 0.004, 0.002))];
      const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lp), 60, 0.0016, 4, false), varnish(0xfaf4e6, 0.6)); g.add(line); }
    g.userData.tip = cv.getPointAt(1);
  }
  else if (kind === 'rod_old') { let y = -0.08; for (let k = 0; k < 6; k++) { const s = cyl(k < 2 ? Wd : W, 0.014 - k * 0.0018, 0.18); s.position.set(0, y + 0.09, k * k * 0.004); s.rotation.x = k * 0.05; g.add(s); y += 0.175; } const reel = cyl(gloss(0xf05a5a), 0.035, 0.03); reel.rotation.z = Math.PI / 2; reel.position.set(0.03, 0.06, 0); g.add(reel); }
  else if (kind === 'net') {   // 22/12 — filet refait, même famille que la pelle et la hache (bois verni, vert sauge, or, fleur crème, liane) ; 1,1 m, échelle 1
    // origine = la main (bas du manche) ; manche vers +y ; poche vers +z (au repos, +z regarde le sol : la poche pend) ; ouverture vers -z
    const Wv = varnish(TOOL_COLORS.wood), Sg = satin(0x6f8f5e, 0.45), Au = satin(0xd4a636, 0.25), Cr = varnish(0xf2e4c8, 0.55), Lf = varnish(0x7fa856, 0.5), LfD = varnish(0x5e8a40, 0.5);
    g.add(taper(Wv, [[0, -0.07, 0], [0, 0.3, 0.004], [0, 0.6, 0.002], [0, 0.8, 0]], 0.0225, 0.019, 30, 14));   // v3 (planche filet.png) : manche plus gros, bout en bois arrondi
    g.add(ell(Wv, 0, -0.082, 0, 0.03, 0.028, 0.03));
    { // poignée : cuir vert enroulé en croisillons (relief), grosses bagues dorées à rivets (v3)
      const SgD = satin(0x4f6e3e, 0.55); g.add(taper(SgD, [[0, -0.065, 0], [0, 0.03, 0.001], [0, 0.12, 0.002]], 0.025, 0.024, 10, 14));
      for (const dir of [1, -1]) for (let w = 0; w < 2; w++) { const pts: [number, number, number][] = []; for (let k = 0; k <= 40; k++) { const t = k / 40, y = -0.058 + t * 0.17, a2 = dir * t * Math.PI * 4 + w * Math.PI; pts.push([Math.sin(a2) * 0.0255, y, 0.001 + Math.cos(a2) * 0.0255]); } g.add(taper(dir > 0 ? Sg : SgD, pts, 0.0052, 0.0052, 90, 6)); }
      for (const y of [-0.068, 0.125]) { const b2 = torus(Au, 0.027, 0.0078); b2.rotation.x = Math.PI / 2; b2.scale.z = 1.6; b2.position.set(0, y, 0.001); g.add(b2); for (let k = 0; k < 6; k++) { const a2 = (k / 6) * Math.PI * 2 + 0.3; g.add(ell(Au, Math.sin(a2) * 0.0355, y, 0.001 + Math.cos(a2) * 0.0355, 0.0045, 0.0045, 0.0045)); } } }
    { // liane avec 4 feuilles
      const pts: [number, number, number][] = []; for (let k = 0; k <= 22; k++) { const t = k / 22, a = t * Math.PI * 3 + 0.6; pts.push([Math.sin(a) * 0.025, 0.3 + t * 0.18, 0.003 + Math.cos(a) * 0.025]); }
      g.add(taper(Lf, pts, 0.006, 0.004, 50, 6));
      for (const t of [0.15, 0.42, 0.7, 0.95]) { const a = t * Math.PI * 3 + 0.6, y = 0.3 + t * 0.18; const l = ell(t > 0.5 ? LfD : Lf, Math.sin(a) * 0.042, y + 0.005, 0.003 + Math.cos(a) * 0.042, 0.025, 0.011, 0.005); l.rotation.y = a; l.rotation.z = 0.5; g.add(l); } }
    // douille vert sauge et fourche dorée qui tient le cerceau
    { const fer = cyl(Sg, 0.024, 0.075, 0.027, 16); fer.position.y = 0.8; g.add(fer); for (let k = 0; k < 4; k++) { const a2 = (k / 4) * Math.PI * 2 + 0.4; g.add(ell(Au, Math.sin(a2) * 0.027, 0.8, Math.cos(a2) * 0.027, 0.0045, 0.0045, 0.0045)); }
      for (const y of [0.772, 0.828]) { const b2 = torus(Au, 0.026, 0.006); b2.rotation.x = Math.PI / 2; b2.position.y = y; g.add(b2); }
      for (const sx of [-1, 1]) g.add(taper(Au, [[sx * 0.006, 0.83, 0], [sx * 0.03, 0.86, 0], [sx * 0.058, 0.875, 0]], 0.0065, 0.005, 10, 8)); }
    const HC = 0.835 + 0.175, HR = 0.17;   // centre et rayon du cerceau (exagéré pour se lire vu de haut)
    { const hoop = torus(Sg, HR, 0.021); hoop.geometry = new THREE.TorusGeometry(HR, 0.021, 14, 64); /* v3 : cerceau épais */ hoop.position.set(0, HC, 0); g.add(hoop);                         // cerceau dans le plan x-y
                 // ourlet en tissu vert clair
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + Math.PI / 12; if (Math.abs(a - Math.PI * 1.5) < 0.3) continue; for (const zz of [-1, 1]) g.add(ell(Au, Math.cos(a) * HR, HC + Math.sin(a) * HR, zz * 0.019, 0.0085, 0.0085, 0.006)); } }
    { // petite fleur crème à la fourche
      const f = new THREE.Group(); f.position.set(0, 0.855, -0.028); f.scale.setScalar(2.6); f.rotation.y = Math.PI;
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; f.add(ell(Cr, Math.sin(a) * 0.011, Math.cos(a) * 0.011, 0, 0.009, 0.009, 0.004)); }
      f.add(ell(Au, 0, 0, 0.003, 0.005, 0.005, 0.004)); g.add(f);
      for (const sx of [-1, 1]) { const l = ell(Lf, sx * 0.05, 0.85, -0.022, 0.03, 0.012, 0.005); l.rotation.z = sx * 0.5; g.add(l); } }
    { // poche en tulle : anneaux qui rétrécissent vers l'arrière (-z) et retombent un peu
      const NR = 14, NA = 40, pos: number[] = [], uv: number[] = [], idx: number[] = [];
      for (let j = 0; j <= NR; j++) { const t = j / NR, r = HR * 0.985 * (1 - Math.pow(t, 1.6) * 0.9), cz = 0.014 + t * 0.3, cy = HC - t * t * 0.05;
        for (let k = 0; k <= NA; k++) { const a = (k / NA) * Math.PI * 2, sag = 1 + 0.12 * t * Math.max(0, -Math.sin(a)); pos.push(Math.cos(a) * r, cy + Math.sin(a) * r * sag, cz + Math.sin(a * 3 + t * 4) * 0.006 * t); uv.push(k / NA * 3, t * 1.6); } }
      for (let j = 0; j < NR; j++) for (let k = 0; k < NA; k++) { const q = j * (NA + 1) + k; idx.push(q, q + NA + 1, q + 1, q + 1, q + NA + 1, q + NA + 2); }
      const tip = pos.length / 3; pos.push(0, HC - 0.055, 0.33); uv.push(0.5, 1.7); for (let k = 0; k < NA; k++) idx.push(NR * (NA + 1) + k, NR * (NA + 1) + k + 1, tip);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      const tex = netTex().clone(); tex.needsUpdate = true; tex.repeat.set(5, 3); /* v3 : la texture reste en fond, les cordes en relief font la maille */
      const tul = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, color: 0xfaf4e6, transparent: true, opacity: 0.55, side: THREE.DoubleSide, roughness: 0.9, depthWrite: false, alphaTest: 0.05 })); g.add(tul);
      const veil = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xf6f0e2, transparent: true, opacity: 0.28, side: THREE.DoubleSide, roughness: 1, depthWrite: false })); g.add(veil);   // voile léger : la poche se lit même de loin
      { // v3 : vraie maille en cordes crème épaisses (losanges), posée sur la poche
        const P = (t: number, a: number) => { const r = HR * 0.985 * (1 - Math.pow(t, 1.6) * 0.9), cz = 0.014 + t * 0.3, cy = HC - t * t * 0.05, sag = 1 + 0.12 * t * Math.max(0, -Math.sin(a)); return new THREE.Vector3(Math.cos(a) * r, cy + Math.sin(a) * r * sag, cz); };
        const cordM = satin(0xf4e6c8, 0.7), NC = 10; const geos: THREE.BufferGeometry[] = [];
        for (const dir of [1, -1]) for (let c = 0; c < NC; c++) { const pts: THREE.Vector3[] = []; for (let k = 0; k <= 16; k++) { const t = k / 16 * 0.93; pts.push(P(t, (c / NC) * Math.PI * 2 + dir * t * 2.2)); } geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0048, 6, false)); }
        for (const t of [0.0]) { const pts: THREE.Vector3[] = []; for (let k = 0; k <= 48; k++) pts.push(P(t, (k / 48) * Math.PI * 2)); geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.005, 5, true)); }
        for (const gq of geos) { const m = new THREE.Mesh(gq, cordM); m.castShadow = true; g.add(m); } }
      g.add(ell(Sg, 0, HC - 0.055, 0.328, 0.012, 0.012, 0.012)); }
    g.userData.tip = new THREE.Vector3(0, HC, 0);
  }
  else if (kind === 'ladder') {   // 23/12 — échelle v3 d'après la planche interne echelle.png : montants parallèles épais, bagues dorées à rivets à chaque barreau, chapeaux et patins vert sauge, fleur crème en haut, liane ; 0,9 m portée à la main
    const Wv = varnish(TOOL_COLORS.wood), WvD = varnish(0xa8703e, 0.45), Sg = satin(0x6f8f5e, 0.45), Au = satin(0xd4a636, 0.25), Cr = varnish(0xf2e4c8, 0.55), Lf = varnish(0x7fa856, 0.5), LfD = varnish(0x5e8a40, 0.5);
    const X = 0.1, R = 0.027, TOP = 0.77;
    for (const x of [-X, X]) { g.add(taper(Wv, [[x, -0.05, 0], [x, 0.36, 0], [x, TOP, 0]], R, R * 0.96, 16, 14));        // montants parallèles
      // chapeau vert sauge arrondi avec un rivet doré
      const cap = cyl(Sg, R + 0.004, 0.03, R + 0.004, 18); cap.position.set(x, TOP + 0.008, 0); g.add(cap); g.add(ell(Sg, x, TOP + 0.023, 0, R + 0.004, 0.014, R + 0.004)); g.add(ell(Au, x, TOP + 0.01, R + 0.004, 0.005, 0.005, 0.003));
      // patin vert sauge bombé avec deux rivets
      const foot = cyl(Sg, R + 0.006, 0.036, R + 0.011, 18); foot.position.set(x, -0.062, 0); g.add(foot); g.add(ell(Sg, x, -0.08, 0, R + 0.011, 0.006, R + 0.011));
      for (const a2 of [-0.5, 0.5]) g.add(ell(Au, x + Math.sin(a2) * (R + 0.01), -0.062, Math.cos(a2) * (R + 0.01), 0.0048, 0.0048, 0.003)); }
    for (let k = 0; k < 6; k++) { const y = 0.03 + k * 0.13;
      const st = cyl(WvD, 0.019, X * 2, 0.019, 14); st.rotation.z = Math.PI / 2; st.position.y = y; g.add(st);
      for (const sx of [-1, 1]) { const band = cyl(Au, R + 0.003, 0.036, R + 0.003, 20); band.position.set(sx * X, y, 0); g.add(band);
        for (const a2 of [-0.45, 0.45]) g.add(ell(Au, sx * X + Math.sin(a2) * (R + 0.003), y, Math.cos(a2) * (R + 0.003), 0.0042, 0.0042, 0.0028)); } }
    { // fleur crème entre les chapeaux, sur une traverse du haut, deux feuilles
      const tb = cyl(WvD, 0.014, X * 2, 0.014, 12); tb.rotation.z = Math.PI / 2; tb.position.y = TOP - 0.012; g.add(tb);
      const f = new THREE.Group(); f.position.set(0, TOP - 0.008, 0.02); f.scale.setScalar(1.9);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; f.add(ell(Cr, Math.sin(a) * 0.011, Math.cos(a) * 0.011, 0, 0.009, 0.009, 0.0038)); }
      f.add(ell(Au, 0, 0, 0.003, 0.0052, 0.0052, 0.0042)); g.add(f);
      for (const sx of [-1, 1]) { const l = ell(sx > 0 ? Lf : LfD, sx * 0.042, TOP - 0.012, 0.018, 0.02, 0.009, 0.0045); l.rotation.z = sx * 0.2; g.add(l); }
      // liane qui monte autour du montant gauche, grandes feuilles
      const vp: [number, number, number][] = []; for (let k = 0; k <= 36; k++) { const t = k / 36, a = t * Math.PI * 6; vp.push([-X + Math.sin(a) * (R + 0.006), 0.0 + t * 0.66, Math.cos(a) * (R + 0.006)]); }
      g.add(taper(Lf, vp, 0.005, 0.0038, 110, 6));
      for (const k of [3, 9, 15, 21, 27, 33]) { const [x, y, z] = vp[k]; const l = ell(k % 4 === 1 ? LfD : Lf, x - 0.016, y + 0.006, z + 0.008, 0.021, 0.0095, 0.0042); l.rotation.z = 0.55; g.add(l); } }
    g.userData.tip = new THREE.Vector3(0, TOP + 0.03, 0);
  }
  else if (kind === 'pole') {   // 23/12 — perche v3 d'après la planche interne perche.png : bambou doré, nœuds vert sauge, poignée en cuir croisé entre deux bagues dorées à rivets, embouts vert sauge ronds à rivet, liane et fleur crème près de la main ; 1,5 m
    const Bb = varnish(0xe2b45e, 0.38), Sg = satin(0x6f8f5e, 0.45), SgD = satin(0x4f6e3e, 0.55), Au = satin(0xd4a636, 0.25), Cr = varnish(0xf2e4c8, 0.55), Lf = varnish(0x7fa856, 0.5), LfD = varnish(0x5e8a40, 0.5);
    const rAt = (y: number) => 0.024 - (y + 0.35) / 1.5 * 0.003;
    g.add(taper(Bb, [[0, -0.35, 0], [0, 0.4, 0], [0, 1.15, 0]], rAt(-0.35), rAt(1.15), 30, 16));
    for (const y of [-0.24, -0.13, 0.2, 0.42, 0.64, 0.86, 1.04]) { const r = rAt(y) + 0.004; const n = torus(Sg, r - 0.001, 0.0058); n.rotation.x = Math.PI / 2; n.position.y = y; g.add(n);   // nœuds vert sauge en bourrelet
      const sw = cyl(Bb, rAt(y) + 0.0015, 0.03, rAt(y) + 0.0015, 16); sw.position.y = y; g.add(sw); }
    { // poignée : cuir vert croisé entre deux bagues dorées à rivets (la main reste au même endroit)
      g.add(taper(SgD, [[0, -0.075, 0], [0, 0, 0], [0, 0.075, 0]], 0.027, 0.027, 8, 16));
      for (const dir of [1, -1]) for (let w = 0; w < 2; w++) { const pts: [number, number, number][] = []; for (let k = 0; k <= 30; k++) { const t = k / 30, y = -0.072 + t * 0.144, a2 = dir * t * Math.PI * 2.6 + w * Math.PI; pts.push([Math.sin(a2) * 0.025, y, Math.cos(a2) * 0.025]); } g.add(taper(dir > 0 ? Sg : SgD, pts, 0.009, 0.009, 70, 8)); }
      for (const y of [-0.09, 0.09]) { const b2 = cyl(Au, 0.031, 0.03, 0.031, 22); b2.position.y = y; g.add(b2);
        for (const yy of [y - 0.0145, y + 0.0145]) { const lip = torus(Au, 0.031, 0.003); lip.rotation.x = Math.PI / 2; lip.position.y = yy; g.add(lip); }
        for (let k = 0; k < 6; k++) { const a2 = (k / 6) * Math.PI * 2; g.add(ell(Au, Math.sin(a2) * 0.032, y, Math.cos(a2) * 0.032, 0.0048, 0.0048, 0.0032)); } } }
    for (const [y, sg] of [[-0.35, -1], [1.15, 1]] as [number, number][]) { // embouts vert sauge ronds, rivet doré, collier doré
      const r = rAt(y) + 0.006, e = cyl(Sg, r, 0.04, r, 18); e.position.y = y + sg * 0.005; g.add(e); g.add(ell(Sg, 0, y + sg * 0.025, 0, r, 0.02, r));
      const c = torus(Au, rAt(y) + 0.003, 0.0045); c.rotation.x = Math.PI / 2; c.position.y = y - sg * 0.017; g.add(c);
      for (const a2 of [0, Math.PI]) g.add(ell(Au, Math.sin(a2) * (r + 0.001), y + sg * 0.008, Math.cos(a2) * (r + 0.001), 0.0055, 0.0055, 0.0035)); }
    { // liane de part et d'autre de la poignée, fleur crème et feuilles côté haut
      for (const sg of [1, -1]) { const vp: [number, number, number][] = []; for (let k = 0; k <= 20; k++) { const t = k / 20, a = t * Math.PI * 2.4 + (sg > 0 ? 0.5 : 2.2), y = sg * (0.1 + t * 0.2); vp.push([Math.sin(a) * (rAt(y) + 0.006), y, Math.cos(a) * (rAt(y) + 0.006)]); }
        g.add(taper(Lf, vp, 0.0048, 0.0034, 50, 6));
        for (const k of [7, 14, 20]) { const [x, y, z] = vp[k]; const l = ell(k === 14 ? LfD : Lf, x * 1.6, y + sg * 0.008, z * 1.6, 0.0045, 0.02, 0.01); l.rotation.z = -Math.sign(x || 1) * 0.5; g.add(l); } }
      const f = new THREE.Group(); f.position.set(0, 0.135, 0.03); f.scale.setScalar(1.9);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; f.add(ell(Cr, Math.sin(a) * 0.011, Math.cos(a) * 0.011, 0, 0.009, 0.009, 0.0038)); }
      f.add(ell(Au, 0, 0, 0.003, 0.0052, 0.0052, 0.0042)); g.add(f);
      for (const sx of [-1, 1]) { const l = ell(sx > 0 ? Lf : LfD, sx * 0.03, 0.128, 0.024, 0.018, 0.008, 0.004); l.rotation.z = sx * -0.4; g.add(l); } }
    g.userData.tip = new THREE.Vector3(0, 1.18, 0);
    g.userData.carry = -0.18;   // la main tient la perche 18 cm plus près du bout arrière : celui-ci ne rentre plus dans le sol
  }
  else if (kind === 'can') {   // 23/12 — arrosoir v3 d'après la planche interne arrosoir.png : tonnelet crème ouvert, grosses bagues vert sauge à rivets dorés, anse épaisse à poignée en bois, bec court et grosse pomme dorée, liane et fleur crème
    // tenu par l'anse du dessus (origine = la main sur la poignée en bois) : le corps pend sous la main, le bec part vers l'avant (+z)
    const Wv = varnish(TOOL_COLORS.wood), Sg = satin(0xf1e3c6, 0.35), SgD = satin(0x6f8f5e, 0.45), Au = satin(0xd4a636, 0.25), Cr = varnish(0xf2e4c8, 0.55), Lf = varnish(0x7fa856, 0.5), LfD = varnish(0x5e8a40, 0.5);
    const Y0 = -0.36, Y1 = -0.14;   // bas et haut du corps
    const rAt = (t: number) => 0.106 + Math.sin(t * Math.PI) * 0.018 - Math.pow(t, 4) * 0.01;   // tonnelet : ventru au milieu
    const yT = (y: number) => (y - Y0) / (Y1 - Y0);
    { // corps : tour de potier, ouvert en haut (bord roulé, intérieur crème plus sombre)
      const prof: THREE.Vector2[] = [new THREE.Vector2(0, Y0)]; for (let k = 0; k <= 20; k++) { const t = k / 20; prof.push(new THREE.Vector2(rAt(t), Y0 + t * (Y1 - Y0))); }
      g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 48), Sg));
      const rT = rAt(1), rim = new THREE.Mesh(new THREE.TorusGeometry(rT - 0.004, 0.009, 10, 48), Sg); rim.rotation.x = Math.PI / 2; rim.position.y = Y1; g.add(rim);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(rT - 0.01, rT - 0.012, 0.06, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xd8c8a6, roughness: 0.7, side: THREE.BackSide })); inner.position.y = Y1 - 0.03; g.add(inner);
      const bottom = new THREE.Mesh(new THREE.CircleGeometry(rT - 0.011, 40), new THREE.MeshStandardMaterial({ color: 0xcdbb96, roughness: 0.7 })); bottom.rotation.x = -Math.PI / 2; bottom.position.y = Y1 - 0.058; g.add(bottom); }
    { // deux grosses bagues vert sauge en relief, rivets dorés tout autour
      for (const [ya, yb] of [[Y0 - 0.002, Y0 + 0.034], [Y1 - 0.04, Y1 - 0.006]]) {
        const ra = rAt(yT(ya)) + 0.007, rb = rAt(yT(yb)) + 0.007, band = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, yb - ya, 48, 1, true), SgD); band.position.y = (ya + yb) / 2; band.castShadow = true; g.add(band);
        for (const yy of [ya, yb]) { const lip = new THREE.Mesh(new THREE.TorusGeometry(yy === ya ? ra : rb, 0.004, 6, 48), SgD); lip.rotation.x = Math.PI / 2; lip.position.y = yy; g.add(lip); }
        const ym = (ya + yb) / 2, rm = (ra + rb) / 2 + 0.002; for (let k = 0; k < 10; k++) { const a2 = (k / 10) * Math.PI * 2 + Math.PI / 10; g.add(ell(Au, Math.sin(a2) * rm, ym, Math.cos(a2) * rm, 0.0075, 0.0075, 0.0055)); } }
      for (const z of [-1, 1]) { const ym = Y1 - 0.023, rm = rAt(yT(ym)) + 0.012; g.add(ell(SgD, 0, ym, z * rm, 0.02, 0.026, 0.012)); g.add(ell(Au, 0, ym, z * (rm + 0.008), 0.009, 0.009, 0.006)); } }   // pattes de l'anse
    { // anse épaisse vert sauge, de l'arrière à l'avant au-dessus de l'ouverture ; grosse poignée en bois sous la main, bagues dorées
      const yE = Y1 + 0.07 - 0.02, arc: [number, number, number][] = []; for (let k = 0; k <= 16; k++) { const a = (k / 16) * Math.PI; arc.push([0, yE + (0 - yE) * Math.pow(Math.sin(a), 0.7), -0.118 * Math.cos(a)]); }
      const n0 = g.children.length; g.add(taper(SgD, arc, 0.015, 0.015, 48, 10));
      const grip = cyl(Wv, 0.022, 0.08, 0.022, 18); grip.rotation.x = Math.PI / 2; g.add(grip);
      for (const z of [-0.043, 0.043]) { const b2 = torus(Au, 0.0225, 0.0065); b2.position.z = z; g.add(b2); }
      var HANDLE = g.children.slice(n0); }
    { // bec court et épais qui monte vers l'avant, bague dorée à la base, grosse pomme dorée percée de 7 trous
      const base = new THREE.Vector3(0, Y0 + 0.07, rAt(yT(Y0 + 0.07)) - 0.01), end = new THREE.Vector3(0, -0.215, 0.235);
      g.add(taper(SgD, [[0, base.y, base.z], [0, base.y + 0.045, base.z + 0.05], [0, end.y - 0.02, end.z - 0.03], [0, end.y, end.z]], 0.029, 0.019, 24, 14));
      const bb = torus(Au, 0.031, 0.006); bb.position.copy(base).add(new THREE.Vector3(0, 0.012, 0.012)); bb.rotation.x = Math.PI / 2 - 0.75; g.add(bb);
      const ang = Math.atan2(end.z - (end.z - 0.03), end.y - (end.y - 0.02)), nrm = new THREE.Vector3(0, Math.cos(ang), Math.sin(ang));
      const rc = end.clone().addScaledVector(nrm, 0.014), rose = cyl(Au, 0.044, 0.03, 0.02, 28); rose.position.copy(rc); rose.rotation.x = ang; g.add(rose);
      const face = ell(Au, 0, 0, 0, 0.044, 0.007, 0.044); face.position.copy(rc).addScaledVector(nrm, 0.01); face.rotation.x = ang; g.add(face);
      { const up = new THREE.Vector3(1, 0, 0), side = new THREE.Vector3().crossVectors(nrm, up), HM = varnish(0x5a4418, 0.8);
        for (let k = 0; k < 7; k++) { const a = (k / 6) * Math.PI * 2, r = k === 6 ? 0 : 0.024; const q = face.position.clone().addScaledVector(nrm, 0.0055).addScaledVector(up, Math.cos(a) * r).addScaledVector(side, Math.sin(a) * r); const h = ell(HM, q.x, q.y, q.z, 0.0055, 0.002, 0.0055); h.rotation.x = ang; g.add(h); } }
      g.userData.spout = face.position.clone().addScaledVector(nrm, 0.01); }
    { // liane qui ondule autour du ventre, feuilles, fleur crème sur chaque flanc
      const yV = -0.26, vp: [number, number, number][] = []; for (let k = 0; k <= 64; k++) { const a = (k / 64) * Math.PI * 2, y = yV + Math.sin(a * 3) * 0.02, r = rAt(yT(y)) + 0.004; vp.push([Math.sin(a) * r, y, Math.cos(a) * r]); }
      g.add(taper(Lf, vp, 0.0045, 0.0045, 128, 6));
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + 0.25, y = yV + Math.sin(a * 3) * 0.02 + (k % 2 ? 0.018 : -0.016), r = rAt(yT(y)) + 0.007;
        if (Math.abs(Math.sin(a)) > 0.93) continue;   // place pour les fleurs
        const l = ell(k % 3 ? Lf : LfD, Math.sin(a) * r, y, Math.cos(a) * r, 0.013, 0.022, 0.004); l.rotation.y = a; l.rotation.z = (k % 2 ? 1 : -1) * 0.5; g.add(l); }
      for (const sx of [-1, 1]) { const y = -0.25, r = rAt(yT(y)) + 0.006, f = new THREE.Group(); f.position.set(sx * r, y, 0); f.rotation.y = sx * Math.PI / 2; f.scale.setScalar(2.6);
        for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; f.add(ell(Cr, Math.sin(a) * 0.011, Math.cos(a) * 0.011, 0, 0.009, 0.009, 0.0038)); }
        f.add(ell(Au, 0, 0, 0.003, 0.0052, 0.0052, 0.0042)); g.add(f); } }
    // corps remonté de 7 cm sous l'anse (la main est basse : l'arrosoir ne doit pas toucher le sol)
    for (const c of g.children) if (!HANDLE.includes(c)) c.position.y += 0.07;
    g.userData.spout.y += 0.07;
    g.userData.tip = g.userData.spout.clone();
  }
  else if (kind === 'slingshot') {   // 23/12 — lance-pierre v3 d'après la planche interne lance-pierre.png : fourche épaisse, poignée en cuir croisé, grosses bagues à rivets, élastiques corail enroulés, pochette matelassée ; 30 cm, échelle 1
    // origine = la main (sur la poignée) ; fourche vers +y ; élastique tiré vers -z (vers le personnage), on vise vers +z
    const Wv = varnish(TOOL_COLORS.wood), Sg = satin(0x6f8f5e, 0.45), SgD = satin(0x4f6e3e, 0.55), Au = satin(0xd4a636, 0.25), Cr = varnish(0xf2e4c8, 0.55), Lf = varnish(0x7fa856, 0.5), LfD = varnish(0x5e8a40, 0.5), RB = varnish(0xf07f72, 0.5);
    // fourche en Y d'une seule pièce de bois verni, épaisse ; branches qui s'écartent puis se redressent
    g.add(taper(Wv, [[0, -0.1, 0], [0, 0.0, 0.002], [0, 0.07, 0], [0, 0.1, 0]], 0.025, 0.024, 14, 14));
    const AX = 0.068, AY = 0.205;   // haut des branches
    for (const sx of [-1, 1]) g.add(taper(Wv, [[0, 0.085, 0], [sx * 0.034, 0.115, 0], [sx * 0.062, 0.155, 0], [sx * AX, AY, 0]], 0.022, 0.0185, 18, 12));
    for (const sx of [-1, 1]) { // gros embouts dorés et élastique corail enroulé deux fois sous l'embout
      const cap = cyl(Au, 0.022, 0.016, 0.024, 20); cap.position.set(sx * AX, AY + 0.008, 0); g.add(cap); g.add(ell(Au, sx * AX, AY + 0.016, 0, 0.022, 0.008, 0.022));
      for (const dy of [-0.012, -0.024]) { const w = torus(RB, 0.0205, 0.0058); w.rotation.x = Math.PI / 2 + (dy < -0.02 ? 0.12 : -0.08); w.position.set(sx * AX * (1 - 0.03 * (dy < -0.02 ? 1 : 0)), AY + dy, 0); g.add(w); } }
    { // poignée : cuir vert enroulé en croisillons (relief), grosses bagues dorées à rivets
      g.add(taper(SgD, [[0, -0.088, 0], [0, -0.02, 0], [0, 0.05, 0]], 0.027, 0.027, 8, 16));
      for (const dir of [1, -1]) for (let w = 0; w < 2; w++) { const pts: [number, number, number][] = []; for (let k = 0; k <= 30; k++) { const t = k / 30, y = -0.082 + t * 0.126, a2 = dir * t * Math.PI * 2.2 + w * Math.PI; pts.push([Math.sin(a2) * 0.025, y, Math.cos(a2) * 0.025]); } const st = taper(dir > 0 ? Sg : SgD, pts, 0.0095, 0.0095, 70, 8); g.add(st); }
      for (const y of [-0.095, 0.058]) { const b2 = cyl(Au, 0.032, 0.018, 0.032, 24); b2.position.y = y; g.add(b2);
        for (const yy of [y - 0.009, y + 0.009]) { const lip = torus(Au, 0.032, 0.0035); lip.rotation.x = Math.PI / 2; lip.position.y = yy; g.add(lip); }
        for (let k = 0; k < 6; k++) { const a2 = (k / 6) * Math.PI * 2 + Math.PI / 6; g.add(ell(Au, Math.sin(a2) * 0.033, y, Math.cos(a2) * 0.033, 0.0048, 0.0048, 0.0035)); } }
      g.add(ell(Wv, 0, -0.106, 0, 0.026, 0.01, 0.026)); }
    { // grande fleur crème au creux de la fourche, deux feuilles ; liane qui monte sur l'autre branche
      const f = new THREE.Group(); f.position.set(0, 0.105, 0.024); f.scale.setScalar(1.9);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; f.add(ell(Cr, Math.sin(a) * 0.011, Math.cos(a) * 0.011, 0, 0.009, 0.009, 0.0038)); }
      f.add(ell(Au, 0, 0, 0.003, 0.0052, 0.0052, 0.0042)); g.add(f);
      for (const sx of [-1, 1]) { const l = ell(sx > 0 ? Lf : LfD, sx * 0.034, 0.1, 0.02, 0.019, 0.009, 0.0045); l.rotation.z = sx * -0.35; g.add(l); }
      { const l = ell(LfD, -0.03, 0.072, 0.022, 0.016, 0.008, 0.0042); l.rotation.z = 1.0; g.add(l); }
      const vp: [number, number, number][] = []; for (let k = 0; k <= 16; k++) { const t = k / 16, a = t * Math.PI * 2.4 + 1.6; vp.push([0.006 + t * 0.05 + Math.sin(a) * 0.016, 0.07 + t * 0.1, -0.004 + Math.cos(a) * 0.019]); }
      g.add(taper(Lf, vp, 0.0042, 0.003, 36, 6));
      for (const [k, d] of [[6, Lf], [13, LfD]] as [number, THREE.Material][]) { const [x, y, z] = vp[k]; const l = ell(d, x + 0.01, y + 0.004, z - 0.004, 0.015, 0.007, 0.0036); l.rotation.z = -0.6; g.add(l); } }
    { // élastiques corail et pochette en cuir crème matelassée (couture en pointillés), tirés un peu vers l'arrière
      const PY = AY - 0.018, PZ = -0.07;
      for (const sx of [-1, 1]) g.add(taper(RB, [[sx * (AX - 0.02), AY - 0.018, -0.006], [sx * 0.045, PY, -0.04], [sx * 0.024, PY, PZ + 0.004]], 0.0052, 0.0048, 10, 6));
      const pouch = new THREE.Mesh(new RoundedBoxGeometry(0.052, 0.034, 0.012, 3, 0.0055), varnish(0xf2e2c2, 0.7)); pouch.position.set(0, PY, PZ); pouch.castShadow = true; g.add(pouch);
      for (const sz of [-1, 1]) for (let k = 0; k < 12; k++) { const t = k / 12, per = 2 * (0.04 + 0.022), d = t * per; let x: number, y: number;
        if (d < 0.04) { x = -0.02 + d; y = 0.011; } else if (d < 0.062) { x = 0.02; y = 0.011 - (d - 0.04); } else if (d < 0.102) { x = 0.02 - (d - 0.062); y = -0.011; } else { x = -0.02; y = -0.011 + (d - 0.102); }
        g.add(ell(varnish(0xc8ae84, 0.8), x, PY + y, PZ + sz * 0.0062, 0.0026, 0.0011, 0.0006)); } }
    g.userData.tip = new THREE.Vector3(0, AY - 0.018, -0.07);
  }
  else if (kind === 'slingshot_old') { stick(0.18, 0.016, Wd); for (const s of [-1, 1]) { const f = cyl(Wd, 0.013, 0.12); f.position.set(s * 0.035, 0.15, 0); f.rotation.z = -s * 0.45; g.add(f); } const band = cyl(gloss(0xf05a5a), 0.006, 0.12); band.rotation.z = Math.PI / 2; band.position.y = 0.2; g.add(band); }
  return g;
}

export class Toy {
  root = (() => { const r = new THREE.Group(); r.userData.actor = true; return r; })(); body = new THREE.Group(); head = new THREE.Group(); face = new THREE.Group();
  armL = new THREE.Group(); armR = new THREE.Group(); legL = new THREE.Group(); legR = new THREE.Group(); tail = new THREE.Group();
  hand = new THREE.Group(); toolSlot = new THREE.Group(); toolRest = 1.85;
  sp: Species; HR = { a: 0.37, b: 0.33, c: 0.34 }; HY = 0.64; headF: ((x: number, y: number, z: number) => number) | null = null; headMesh: THREE.Mesh | null = null;
  eyeXY: [number, number] = [0.135, -0.035];
  eyesOpen: THREE.Object3D[] = []; eyesClosed: THREE.Object3D[] = []; eyesHappy: THREE.Object3D[] = [];
  mouths: Record<string, THREE.Object3D> = {}; brows: THREE.Object3D[] = []; extras: Record<string, THREE.Object3D> = {};
  mood: Mood = 'smile'; private blinkT = 2 + Math.random() * 3; private talkT = 0; private moodTimer = 0; private baseMood: Mood = 'smile';
  walkPhase = Math.random() * 6; tool: string = 'none';
  // état d'animation
  anim = { speed: 0, swim: false, action: '' as string, actionT: 0, sit: false };

  constructor(public look: Look) {
    { const G = globalThis as any; if (G.__toyTrace) { const k = (new Error().stack || '').split('\n').slice(2, 4).join(' | '); G.__toyTrace[k] = (G.__toyTrace[k] || 0) + 1; } }
    this.sp = SPECIES_BY_ID[look.species] || SPECIES_BY_ID['panda'];
    if (hasHab(look.hab)) { this.buildHab(look.hab); return; }
    const sp = this.sp, F = plush(look.fur ?? sp.fur), Bm = plush(sp.belly), Bf = plush(sp.bodyFur ?? look.fur ?? sp.fur), L = plush(sp.limbs ?? sp.bodyFur ?? look.fur ?? sp.fur);
    const r = this.root; r.add(this.body);
    // corps sculpté d'une pièce (ventre et motifs dans la surface : rien ne dépasse)
    const BL = hasModel('H_' + sp.id);   // modèle fait dans Blender (couleurs peintes, bords nets)
    this.body.add(BL ? rawModel('B_' + sp.id) : sMesh(torsoGeo(sp))); void Bf; void L;
    for (const [g, s] of [[this.legL, -1], [this.legR, 1]] as [THREE.Group, number][]) { g.position.set(s * 0.1, 0.14, 0); g.add(BL ? rawModel('L_' + sp.id) : sMesh(limbGeo(sp, 'leg'))); this.body.add(g); }
    for (const [g, s] of [[this.armL, -1], [this.armR, 1]] as [THREE.Group, number][]) { g.position.set(s * 0.19, 0.37, 0.02); const am = BL ? rawModel('A_' + sp.id) : sMesh(limbGeo(sp, s < 0 ? 'armL' : 'armR')); if (BL && s < 0) am.scale.x = -1; g.add(am); this.body.add(g); }
    this.hand.position.set(0.04, -0.21, 0.02); this.armR.add(this.hand); this.hand.add(this.toolSlot);
    // tête (pivot cou)
    this.head.position.set(0, this.HY, 0); this.body.add(this.head);
    const { a, b, c } = this.HR;
    const HG = headGeo(sp); this.headF = HG.f; void a; void b; void c;
    if (hasModel('H_' + sp.id)) { const hm = rawModel('H_' + sp.id); this.head.add(hm); hm.traverse((m: any) => { if (m.isMesh) this.headMesh = new THREE.Mesh(m.geometry); }); } else this.head.add(sMesh(HG.geo));
    furify(this.body); furify(this.head);   /* pelage en peluche, avant le visage et les vêtements (yeux et habits gardent leur matière) */
    this.head.add(this.face);
    this.buildFace();
    this.buildExtras(F, Bm, L);
    this.tail.position.set(0, 0.17, -0.19); this.body.add(this.tail);
    if (look.outfit) this.addOutfit(look.outfit[0], look.outfit[1], look.outfit[2], look.outfit[3]);
    for (const ac of look.acc || []) this.addAccessory(ac[0], ac[1], ac[2]);
    if (sp.extra === 'spines') this.buildSpines((look.acc || []).map((a) => a[0]));
    if (look.wetsuit) this.setWetsuit(true);
    this.setMood('smile');
  }

  /** groupe entre la racine et le corps : descend le bassin quand un habitant (jambes plus longues) s'assoit */
  rig: THREE.Group | null = null;
  /** habitant « peluche » : pièces modélisées et habillées dans Blender (habitants3d.ts), mêmes articulations que les autres personnages */
  private buildHab(id: string) {
    const P = HAB_POSE, fc = HAB_FACE[id] ?? HAB_FACE.mochi; this.HY = P.headY;
    this.rig = new THREE.Group(); this.root.add(this.rig); this.rig.add(this.body);
    this.body.add(habPart('B', id)!);
    for (const [g, s] of [[this.legL, -1], [this.legR, 1]] as [THREE.Group, number][]) { g.position.set(s * P.hip[0], P.hip[1], P.hip[2]); g.add(habPart('G', id)!); this.body.add(g); }
    for (const [g, s] of [[this.armL, -1], [this.armR, 1]] as [THREE.Group, number][]) { g.position.set(s * P.sho[0], P.sho[1], P.sho[2]); const a = habPart('A', id)!; a.scale.x = s; g.add(a); this.body.add(g); }
    this.hand.position.set(P.hand[0], P.hand[1], P.hand[2]); this.armR.add(this.hand); this.hand.add(this.toolSlot);
    this.head.position.set(0, this.HY, 0); this.body.add(this.head); const h = habPart('H', id)!; this.head.add(h); h.traverse((m: any) => { if (m.isMesh && m.material.map) this.headMesh = new THREE.Mesh(m.geometry); }); this.head.add(this.face);
    const t = habPart('T', id); if (t) this.tail.add(t); this.tail.position.set(P.tail[0], P.tail[1], P.tail[2]); this.body.add(this.tail);
    this.HR = { a: 0.27, b: 0.235, c: 0.232 }; furify(this.body); this.buildHabFace(fc); this.setMood('smile');
  }
  private buildHabFace(fc: { eye: [number, number, number]; mouth: [number, number]; brow?: number }) {
    const E = gloss(0x2b1d1a, 0.12), WH = new THREE.MeshBasicMaterial({ color: 0xfffaf4 }), MO = new THREE.MeshStandardMaterial({ color: 0x5a3230, roughness: 0.6 }), BR = plush(0x5e4234);
    const [ex, ey, er] = fc.eye; this.eyeXY = [ex, ey];
    // trait courbe posé sur la vraie surface du visage
    const line = (pts: [number, number][], r: number, mat: THREE.Material, parent: THREE.Object3D) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => this.facePt(x, y, 0.0015).p)); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 14, r, 6), mat); parent.add(m);
      for (const q of [pts[0], pts[pts.length - 1]]) { const b = new THREE.Mesh(SPH_LO, mat); b.position.copy(this.facePt(q[0], q[1], 0.0015).p); b.scale.setScalar(r); m.add(b); } return m; };
    for (const s of [-1, 1]) {
      this.eyesOpen.push(this.decal(E, s * ex, ey, er, 0.88, 1.12, 0.32, -0.003));
      this.eyesOpen.push(this.decal(WH, s * ex + er * 0.26, ey + er * 0.42, er * 0.27, 1, 1.1, 0.4, er * 0.24));
      this.eyesOpen.push(this.decal(WH, s * ex - er * 0.3, ey - er * 0.42, er * 0.13, 1, 1, 0.4, er * 0.24));
      const arc = (k: number) => [-1, -0.5, 0, 0.5, 1].map((u) => [s * ex + u * er * 0.95, ey + k * er * (1 - u * u) - k * er * 0.4] as [number, number]);
      this.eyesClosed.push(line(arc(-0.55), 0.0042, E, this.face)); this.eyesHappy.push(line(arc(0.85), 0.0048, E, this.face));
      this.brows.push(this.decal(BR, s * ex, ey + (fc.brow ?? er * 2.05), er * 0.62, 1.3, 0.3, 0.3, 0.001));
    }
    const [my, ms] = fc.mouth, w = 0.03 * ms;
    const smile = new THREE.Group(); line([[-w, my + 0.004], [-w * 0.55, my - 0.007 * ms], [0, my - 0.0105 * ms], [w * 0.55, my - 0.007 * ms], [w, my + 0.004]], 0.0036, MO, smile); this.face.add(smile); this.mouths.smile = smile;
    const open = new THREE.Group(); this.decal(MO, 0, my - 0.008, 0.021 * Math.sqrt(ms), 1.1, 0.9, 0.3, 0, open); this.decal(plush(0xf08a88), 0, my - 0.016, 0.0115 * Math.sqrt(ms), 1.2, 0.62, 0.35, 0.0035, open); this.face.add(open); this.mouths.open = open;
    const o = new THREE.Group(); this.decal(MO, 0, my - 0.008, 0.0145, 0.85, 1.15, 0.3, 0.001, o); this.face.add(o); this.mouths.o = o;
    const sad = new THREE.Group(); line([[-w * 0.7, my - 0.013], [0, my - 0.003], [w * 0.7, my - 0.013]], 0.0036, MO, sad); this.face.add(sad); this.mouths.sad = sad;
    this.extras.tear = this.decal(gloss(0x9ad4f5, 0.05), ex + 0.012, ey - er * 1.7, 0.012, 0.8, 1.35, 0.6, 0.004);
    const angry = new THREE.Group(); for (const s of [-1, 1]) this.decal(plush(0xe8706a, 0.9), s * (ex + 0.05), my + 0.02, 0.03, 1.2, 0.7, 0.2, -0.003, angry); this.face.add(angry); this.extras.angry = angry;
  }

  /** point à la surface avant de la tête (repère tête) */
  facePt(dx: number, dy: number, push = 0) {
    if (this.headMesh) { // on vise depuis l'avant et on touche la vraie surface du modèle Blender
      const rc = new THREE.Raycaster(new THREE.Vector3(dx, dy, 1), new THREE.Vector3(0, 0, -1)); const hit = rc.intersectObject(this.headMesh, false)[0];
      if (hit) { const n = hit.face!.normal.clone().normalize(); return { p: hit.point.clone().addScaledVector(n, push), n }; } }
    const f = this.headF;
    if (f) { // on part de devant et on avance jusqu'à toucher la tête sculptée (museau, bosses des yeux de grenouille…)
      let z = 0.75; for (let k = 0; k < 80; k++) { const d = f(dx, dy, z); if (d < 0.0008) break; z -= Math.max(0.002, d * 0.8); }
      const e = 0.004; const n = new THREE.Vector3(f(dx + e, dy, z) - f(dx - e, dy, z), f(dx, dy + e, z) - f(dx, dy - e, z), f(dx, dy, z + e) - f(dx, dy, z - e)).normalize();
      return { p: new THREE.Vector3(dx, dy, z).addScaledVector(n, push), n }; }
    const { a, b, c } = this.HR; const t = 1 - (dx / a) ** 2 - (dy / b) ** 2;
    const z = c * Math.sqrt(Math.max(0.02, t));
    const n = new THREE.Vector3(dx / a ** 2, dy / b ** 2, z / c ** 2).normalize();
    return { p: new THREE.Vector3(dx, dy, z).addScaledVector(n, push), n };
  }
  decal(m: THREE.Material, dx: number, dy: number, r: number, sx = 1, sy = 1, depth = 0.35, push = 0, parent: THREE.Object3D = this.face) {
    const { p, n } = this.facePt(dx, dy, push);
    const o = ell(m, p.x, p.y, p.z, r * sx, r * sy, r * depth, true);
    o.castShadow = false;
    o.lookAt(p.clone().add(n)); o.rotateX(0); // aligne l'axe z local sur la normale
    o.scale.set(r * sx, r * sy, r * depth);
    parent.add(o); return o;
  }

  buildEars(F: THREE.Material) {
    const sp = this.sp, inner = sp.earIn ? plush(sp.earIn) : null, hy = 0;
    const add = (o: THREE.Object3D) => { this.head.add(o); return o; };
    if (sp.ear === 'round') for (const s of [-1, 1]) { add(ell(F, s * 0.26, hy + 0.25, -0.02, 0.1, 0.1, 0.06)); if (inner) add(ell(inner, s * 0.26, hy + 0.25, 0.025, 0.06, 0.06, 0.02, true)); }
    if (sp.ear === 'cat') for (const s of [-1, 1]) { const e = cone(F, 0.11, 0.18, 4); e.position.set(s * 0.2, 0.27, 0); e.rotation.set(0, Math.PI / 4, -s * 0.4); add(e); if (inner) { const i2 = ell(inner, s * 0.2, 0.26, 0.04, 0.045, 0.065, 0.015, true); i2.rotation.z = -s * 0.4; add(i2); } }
    if (sp.ear === 'bunny') for (const s of [-1, 1]) { const e = ell(F, s * 0.11, 0.42, -0.02, 0.07, 0.2, 0.045); e.rotation.z = -s * 0.15; add(e); if (inner) { const i2 = ell(inner, s * 0.11, 0.41, 0.02, 0.045, 0.16, 0.012, true); i2.rotation.z = -s * 0.15; add(i2); } }
    if (sp.ear === 'floppy') for (const s of [-1, 1]) { const e = ell(plush(sp.id === 'sheep' ? 0xf0c8be : (sp.fur & 0xfefefe) >> 1 | 0x404040), s * 0.34, 0.08, 0, 0.07, 0.15, 0.05); e.rotation.z = s * 0.4; add(e); }
    if (sp.ear === 'koala') for (const s of [-1, 1]) { add(ell(F, s * 0.3, 0.17, -0.02, 0.13, 0.12, 0.07)); add(ell(plush(sp.belly), s * 0.3, 0.17, 0.03, 0.09, 0.08, 0.03, true)); }
    if (sp.ear === 'mouse') for (const s of [-1, 1]) { add(ell(F, s * 0.27, 0.24, -0.03, 0.15, 0.15, 0.05)); if (inner) add(ell(inner, s * 0.27, 0.24, 0.0, 0.11, 0.11, 0.03, true)); }
    if (sp.ear === 'pig') for (const s of [-1, 1]) { const e = cone(F, 0.09, 0.13, 4); e.position.set(s * 0.2, 0.27, 0.02); e.rotation.set(0.4, Math.PI / 4, -s * 0.5); add(e); }
  }

  buildFace() {
    const sp = this.sp, E = gloss(0x141018, 0.06), WH = new THREE.MeshBasicMaterial({ color: 0xffffff }), BL = plush(0xff96a0, 0.9), MO = new THREE.MeshStandardMaterial({ color: 0x5a282e, roughness: 0.5 });
    const frog = sp.extra === 'frog';
    const ex = frog ? 0.17 : 0.135, ey = frog ? 0.25 : -0.035; this.eyeXY = [ex, ey];
    const mp = 0;
    for (const s of [-1, 1]) {
      const fp = 0;
      this.eyesOpen.push(this.decal(E, s * ex, ey, 0.043, 0.9, 1.1, 0.3, fp - 0.005));   // enfoncé : ne dépasse plus de profil
      this.eyesOpen.push(this.decal(WH, s * ex - 0.012, ey + 0.02, 0.013, 1, 1, 0.4, 0.006 + fp));
      this.eyesOpen.push(this.decal(WH, s * ex + 0.012, ey - 0.015, 0.006, 1, 1, 0.4, 0.006 + fp));
      // yeux fermés (trait) et yeux rieurs (arc)
      const { p, n } = this.facePt(s * ex, ey, 0.004 + fp);
      const closed = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.01), E); closed.position.copy(p); closed.lookAt(p.clone().add(n)); this.face.add(closed); this.eyesClosed.push(closed);
      const happy = torus(E, 0.026, 0.0065, Math.PI); happy.position.copy(p); happy.lookAt(p.clone().add(n)); this.face.add(happy); this.eyesHappy.push(happy);
      this.decal(BL, s * 0.21, -0.1, 0.05, 1.2, 0.75, 0.25, -0.008);
      const br = this.decal(plush(0x6a4a3a), s * ex, ey + 0.085, 0.022, 1.4, 0.35, 0.3, 0.002); this.brows.push(br);
    }
    if (sp.id === 'flamingo') {   // vrai bec de flamant : large base rose pâle, coudé vers le bas, bout noir
      const { p, n } = this.facePt(0, -0.07, 0); const g = new THREE.Group(); g.position.copy(p); g.lookAt(p.clone().add(n)); this.face.add(g);
      const pts = [[0, 0, -0.02], [0, -0.004, 0.05], [0, -0.03, 0.1], [0, -0.075, 0.125]].map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const curve = new THREE.CatmullRomCurve3(pts); const N = 16, rad = (u: number) => 0.042 * (1 - u * 0.72);
      const geo = new THREE.TubeGeometry(curve, N, 1, 12, false); const pos = geo.attributes.position, nrm = geo.attributes.normal, col: number[] = [];
      for (let i = 0; i < pos.count; i++) { const u = Math.floor(i / 13) / N; const c = curve.getPointAt(Math.min(1, u)); const v = new THREE.Vector3().fromBufferAttribute(pos, i).sub(c); v.setLength(rad(u)); v.y *= 0.8; pos.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z); const k = new THREE.Color(u > 0.55 ? 0x2a2026 : 0xffd6dc); col.push(k.r, k.g, k.b); }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); void nrm;
      const beak = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 })); beak.castShadow = true; g.add(beak);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(rad(1), 10, 8), gloss(0x2a2026, 0.4)); tip.position.copy(pts[3]); g.add(tip);
    } else if (sp.beak) this.decal(gloss(sp.beak, 0.35), 0, -0.085, 0.05, 1.2, 0.6, 1.3, 0.012);
    else if (sp.extra === 'pig') { /* groin sculpté */ }
    else if (sp.extra === 'koala') this.decal(gloss(0x322e36, 0.3), 0, -0.07, 0.045, 0.9, 1.2, 0.7, 0.01);
    else if (sp.extra === 'dolphin') { /* rostre sculpté */ }
    else if (!frog && sp.extra !== 'gills') this.decal(gloss(sp.nose ?? 0x1e181a, 0.2), 0, -0.095, 0.017, 1.35, 0.8, 0.8, 0.004 + mp);
    // bouches : sourire « ω », bouche ouverte, petit « o », triste
    const mz = -0.145;
    const smile = new THREE.Group();
    for (const s of [-1, 1]) { const { p, n } = this.facePt(s * 0.017, mz, 0.004 + mp); const t = torus(MO, 0.017, 0.0055, Math.PI); t.position.copy(p); t.lookAt(p.clone().add(n)); t.rotateZ(Math.PI); smile.add(t); }
    this.face.add(smile); this.mouths.smile = smile;
    const open = new THREE.Group(); open.add(this.decal(MO, 0, mz - 0.008, 0.03, 1.1, 0.95, 0.3, 0.002 + mp, open)); open.add(this.decal(plush(0xf06e78), 0, mz - 0.02, 0.013, 1.3, 0.6, 0.3, 0.006 + mp, open)); this.face.add(open); this.mouths.open = open;
    const o = new THREE.Group(); o.add(this.decal(MO, 0, mz - 0.008, 0.024, 0.85, 1.2, 0.3, 0.002 + mp, o)); this.face.add(o); this.mouths.o = o;
    const sad = new THREE.Group();
    for (const s of [-1, 1]) { const { p, n } = this.facePt(s * 0.016, mz - 0.01, 0.004 + mp); const t = torus(MO, 0.016, 0.0055, Math.PI); t.position.copy(p); t.lookAt(p.clone().add(n)); sad.add(t); }
    this.face.add(sad); this.mouths.sad = sad;
    // larme, cœurs, zzz, veine
    const tear = this.decal(gloss(0x78c8ff, 0.05), 0.15, -0.1, 0.02, 0.8, 1.4, 0.6, 0.01); this.extras.tear = tear;
    const angry = new THREE.Group(); for (const s of [-1, 1]) angry.add(this.decal(plush(0xff5a64, 0.9), s * 0.21, -0.1, 0.055, 1.2, 0.75, 0.3, -0.004, angry)); this.face.add(angry); this.extras.angry = angry;
  }

  buildExtras(F: THREE.Material, Bm: THREE.Material, L: THREE.Material) {
    const sp = this.sp, x = sp.extra;
    if (x === 'panda') this.tail.add(ell(plush(0x222024), 0, 0, 0, 0.055, 0.055, 0.055, true));
    if (x === 'dolphin') { const t = ell(F, 0, 0.02, -0.06, 0.11, 0.03, 0.05); t.rotation.x = -0.6; this.tail.add(t); }
    if (x === 'tail') {   // queue lisse en S qui remonte (tube), bout arrondi
      const pts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => new THREE.Vector3(Math.sin(u * 2.6) * 0.035, -0.02 + u * u * 0.24, -0.02 - Math.sin(u * 1.9) * 0.1));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.024, 10, false), F); tube.castShadow = true; this.tail.add(tube);
      this.tail.add(ell(F, pts[5].x, pts[5].y, pts[5].z, 0.024, 0.024, 0.024, true)); }
    if (x === 'puff') this.tail.add(ell(plush(sp.belly), 0, 0, 0, 0.065, 0.065, 0.065, true));
    if (x === 'foxtail') { const t = ell(F, 0, 0.07, -0.13, 0.11, 0.11, 0.2); t.rotation.x = 0.85; this.tail.add(t); this.tail.add(ell(Bm, 0, 0.21, -0.27, 0.075, 0.075, 0.08, true)); }
    if (x === 'pig') { const t = torus(F, 0.03, 0.01); t.rotation.y = Math.PI / 2; this.tail.add(t); }
    if (x === 'antlers') for (const s of [-1, 1]) { const a = cyl(plush(0x8a6440), 0.015, 0.25); a.position.set(s * 0.15, 0.42, 0); a.rotation.z = -s * 0.4; this.head.add(a); const b2 = cyl(plush(0x8a6440), 0.012, 0.12); b2.position.set(s * 0.22, 0.48, 0); b2.rotation.z = -s * 1.2; this.head.add(b2); }
    if (x === 'beaver') { this.tail.add(ell(plush(0x6e503c, 0.6), 0, -0.02, -0.08, 0.13, 0.03, 0.17)); this.decal(new THREE.MeshStandardMaterial({ color: 0xfffffa }), 0, -0.16, 0.03, 1.2, 0.9, 0.5, 0.025); }
    if (x === 'glasses') this.addAccessory('glasses', 0xd2aa46);
  }

  // ---------- tenues et accessoires ----------
  outfitParts: THREE.Object3D[] = [];
  addOutfit(kind: string, c1: number, c2 = 0xffffff, pattern = 'uni') {
    if (!kind || kind === 'none') return;
    const add = (p: THREE.Object3D, o: THREE.Object3D) => { p.add(o); this.outfitParts.push(o); o.castShadow = true; return o; };
    const T = clothMat(c1, pattern, c2), T2 = weave(c2, 0.9), U = weave(c1, 0.9); const Ud = weave(new THREE.Color(c1).multiplyScalar(0.82).getHex(), 0.9);
    const sh = this.sp.extra === 'shell' ? 'S' : 'N'; const TS = torsoSDF(this.sp);
    const torsoB = [-0.34, -0.02, -0.34] as [number, number, number], torsoT = [0.34, 0.56, 0.32] as [number, number, number];
    // haut : une couche qui épouse le buste entre deux hauteurs (+ bord roulé en bas et col)
    const top = (bottom: number, topY: number, mat: THREE.Material, thick = 0.014, flare = 0) => {
      const cut = (x: number, y: number, z: number) => Math.max(bottom - y, y - topY); const base = (x: number, y: number, z: number) => TS(x, y, z) - Math.max(0, bottom + 0.06 - y) * flare * 3; const hem = (x: number, y: number, z: number) => smaxF(base(x, y, z) - thick - 0.008, Math.abs(y - bottom - 0.014) - 0.014, 0.006);
      const f = clothShell(base, thick, cut, hem);
      return add(this.body, new THREE.Mesh(shellGeo(`top:${sh}:${bottom}:${topY}:${thick}:${flare}`, f, torsoB, torsoT, 0.011), mat));
    };
    const sleeves = (len: number, mat: THREE.Material, cuff?: THREE.Material) => { for (const [g, s] of [[this.armL, -1], [this.armR, 1]] as [THREE.Group, number][]) {
      const A = armSDF(s); const f = clothShell(A, 0.013, (x, y) => Math.max(y - 0.06, -len - y)); add(g, new THREE.Mesh(shellGeo(`sl:${s}:${len}`, f, [-0.16, -0.32, -0.14], [0.16, 0.1, 0.14], 0.01), mat));
      if (cuff) { const cf = clothShell(A, 0.02, (x, y) => Math.max(y + len - 0.035, -len - y)); add(g, new THREE.Mesh(shellGeo(`cf:${s}:${len}`, cf, [-0.16, -0.32, -0.14], [0.16, 0.1, 0.14], 0.01), cuff)); } } };
    const shorts = (mat: THREE.Material, len = 0.06) => { for (const g of [this.legL, this.legR]) { const f = clothShell(legSDF(), 0.012, (x, y) => Math.max(y - 0.03, -len - y)); add(g, new THREE.Mesh(shellGeo(`sh:${len}`, f, [-0.14, -0.2, -0.14], [0.14, 0.06, 0.14], 0.01), mat)); } };
    const collar = (mat: THREE.Material, r = 0.1, y = 0.445, t = 0.018) => { const f = (x: number, yy: number, z: number) => Math.hypot(Math.hypot(x, z * 1.1) - r, yy - y) - t; add(this.body, new THREE.Mesh(shellGeo(`col:${r}:${y}:${t}`, f, [-0.2, 0.38, -0.2], [0.2, 0.5, 0.2], 0.008), mat)); };
    // petites pièces posées SUR la surface du vêtement (boutons, poches) : position calculée sur la couche → jamais flottantes
    const onFront = (x: number, y: number, extra = 0.014) => { let z = 0.4; for (let k = 0; k < 60; k++) { const d = TS(x, y, z) - extra; if (d < 0.0005) break; z -= Math.max(0.002, d * 0.8); } return z; };
    const button = (x: number, y: number, col = 0xffffff, k = 1) => { const b = ell(gloss(col, 0.3), x, y, onFront(x, y, 0.02), 0.013 * k, 0.013 * k, 0.007 * k, true); add(this.body, b); };
    const pocket = (x: number, y: number, w: number, h: number, mat: THREE.Material) => { const f = (px: number, py: number, pz: number) => smaxF(TS(px, py, pz) - 0.022, Math.max(Math.abs(px - x) - w, Math.abs(py - y) - h), 0.01); add(this.body, new THREE.Mesh(shellGeo(`pk:${sh}:${x}:${y}:${w}:${h}`, f, [x - w - 0.03, y - h - 0.03, 0.0], [x + w + 0.03, y + h + 0.03, 0.3], 0.006), mat)); };
    if (kind === 'tshirt') { top(0.12, 0.47, T); sleeves(0.07, T, Ud); collar(Ud, 0.1, 0.445, 0.016); }
    else if (kind === 'dress') {
      top(0.2, 0.47, T); sleeves(0.05, T); collar(T2, 0.1, 0.445, 0.014);
      // jupe évasée avec un ourlet ondulé (forme pleine, douce)
      // ourlet remonté (0,065 au lieu de 0,01) : on voit enfin les jambes marcher sous la robe
      const skirt = (x: number, y: number, z: number) => { const t = (0.26 - y) / 0.2; const r = Math.hypot(x, z * 1.1) - (0.2 + Math.max(0, t) * 0.11 + 0.012 * Math.sin(Math.atan2(z, x) * 9) * Math.max(0, t)); return smaxF(smaxF(r, y - 0.26, 0.03), 0.1 - y, 0.025); };   // 23/12 (6.5) : ourlet à 0,1 (au lieu de 0,065), les pattes se voient de la caméra du jeu
      const jupe = new THREE.Mesh(shellGeo('skirt3', skirt, [-0.4, 0.03, -0.4], [0.4, 0.3, 0.4], 0.011), T); jupe.name = 'jupe'; add(this.body, jupe); (this as any).__jupe = jupe;
      { // 23/12 (planche robes-jupes) : ourlet crème festonné, deux boutons dorés, nœud crème dans le dos
        const CRM = plush(0xf4ead6, 0.9);
        const hem = (x: number, y: number, z: number) => { const a = Math.atan2(z, x), top = 0.1 + 0.014 * Math.abs(Math.sin(a * 7)); return smaxF(skirt(x, y, z) - 0.007, Math.max(y - top - 0.035, 0.095 - y), 0.004); };
        const hm = new THREE.Mesh(shellGeo('hem3', hem, [-0.42, 0.075, -0.42], [0.42, 0.165, 0.42], 0.009), CRM); hm.name = 'jupe'; add(jupe, hm);
        for (const y of [0.37, 0.31]) button(0, y, 0xd4a636);
        let zb = -0.5; for (let k = 0; k < 80; k++) { const d = TS(0, 0.21, zb) - 0.03; if (d < 0.0005) break; zb += Math.max(0.002, d * 0.8); }
        const bw = (x: number, y: number, z: number) => Math.min(ellipsoidF(-0.045, 0.215, zb - 0.016, 0.055, 0.034, 0.024)(x, y, z), ellipsoidF(0.045, 0.215, zb - 0.016, 0.055, 0.034, 0.024)(x, y, z), ellipsoidF(0, 0.213, zb - 0.026, 0.018, 0.022, 0.022)(x, y, z), ellipsoidF(-0.024, 0.15, zb - 0.01, 0.016, 0.042, 0.015)(x, y, z), ellipsoidF(0.024, 0.15, zb - 0.01, 0.016, 0.042, 0.015)(x, y, z));
        add(this.body, new THREE.Mesh(shellGeo(`dressbow:${sh}:${zb.toFixed(3)}`, bw, [-0.13, 0.08, zb - 0.07], [0.13, 0.27, zb + 0.03], 0.005), CRM)); }
      for (const y of [0.38, 0.31]) button(0, y);
      const belt = (x: number, y: number, z: number) => smaxF(TS(x, y, z) - 0.026, Math.abs(y - 0.235) - 0.02, 0.006); add(this.body, new THREE.Mesh(shellGeo(`belt:${sh}`, belt, torsoB, torsoT, 0.011), T2));   // ceinture ruban
    }
    else if (kind === 'overalls') {
      const shirt = clothMat(0xffffff, 'rayures', c2 === 0xffffff ? 0xf0705f : c2); top(0.2, 0.47, shirt); sleeves(0.07, shirt); collar(plush(0xffffff));
      const O = clothMat(c1, pattern === 'uni' ? 'jean' : pattern, c2); top(0.04, 0.22, O, 0.02); shorts(O, 0.07);
      // bavette + bretelles collées sur la poitrine
      pocket(0, 0.29, 0.085, 0.07, O); for (const s of [-1, 1]) { pocket(s * 0.075, 0.4, 0.018, 0.05, O); button(s * 0.075, 0.345, 0xffd060); }
    }
    else if (kind === 'sweater') { top(0.09, 0.47, T, 0.018); sleeves(0.2, T, U); collar(U, 0.1, 0.45, 0.022); const band = (x: number, y: number, z: number) => smaxF(TS(x, y, z) - 0.024, Math.abs(y - 0.3) - 0.025, 0.006); add(this.body, new THREE.Mesh(shellGeo(`band:${sh}`, band, torsoB, torsoT, 0.011), T2)); const hem = (x: number, y: number, z: number) => smaxF(TS(x, y, z) - 0.026, Math.abs(y - 0.11) - 0.022, 0.006); add(this.body, new THREE.Mesh(shellGeo(`hem:${sh}`, hem, torsoB, torsoT, 0.011), U)); }
    else if (kind === 'hoodie') { top(0.09, 0.47, T, 0.018); sleeves(0.2, T, U); pocket(0, 0.19, 0.1, 0.045, Ud); for (const sx of [-1, 1]) { const cord = cyl(plush(0xfaf6ee, 0.8), 0.006, 0.09); cord.position.set(sx * 0.035, 0.39, onFront(sx * 0.035, 0.39, 0.03)); add(this.body, cord); add(this.body, ell(plush(0xfaf6ee, 0.8), sx * 0.035, 0.34, onFront(sx * 0.035, 0.34, 0.03), 0.011, 0.014, 0.011, true)); } this.hoodBack(U, Ud); collar(U, 0.105, 0.455, 0.02); }
    else if (kind === 'hawaii') { const F = clothMat(c1, pattern === 'uni' ? 'fleurs' : pattern, c2); top(0.12, 0.47, F, 0.016); sleeves(0.09, F); collar(F, 0.11, 0.44, 0.02); for (const y of [0.36, 0.28, 0.2]) button(0, y); }
    else if (kind === 'kimono') { top(0.02, 0.47, T, 0.02, 0.03); sleeves(0.16, T); const OB = c2 === 0xffffff || c2 === 0xf4ead6 ? plush(0xa8503e, 0.9) : T2; const obi = (x: number, y: number, z: number) => smaxF(TS(x, y, z) - 0.03, Math.abs(y - 0.22) - 0.04, 0.006); add(this.body, new THREE.Mesh(shellGeo(`obi:${sh}`, obi, torsoB, torsoT, 0.011), OB));
      // col croisé (gauche sur droite) : deux bandes qui descendent des épaules jusqu'à la ceinture, et un nœud d'obi dans le dos (avant : on aurait dit un pull à bande blanche)
      for (const s2 of [1, -1]) { const lap = (x: number, y: number, z: number) => smaxF(smaxF(TS(x, y, z) - 0.03 - (s2 > 0 ? 0.004 : 0), Math.abs(x - s2 * 0.1 * (y - 0.26) / 0.2) - 0.024, 0.006), Math.max(0.26 - y, y - 0.47, -z), 0.006); add(this.body, new THREE.Mesh(shellGeo(`kimcol:${sh}:${s2}`, lap, torsoB, torsoT, 0.009), T2)); }
      const knot = (x: number, y: number, z: number) => Math.min(ellipsoidF(0, 0.23, -0.27, 0.1, 0.055, 0.04)(x, y, z), ellipsoidF(0, 0.23, -0.295, 0.035, 0.045, 0.03)(x, y, z)); add(this.body, new THREE.Mesh(shellGeo(`kimknot:${sh}`, knot, [-0.15, 0.15, -0.36], [0.15, 0.31, -0.2], 0.008), OB));
      { // 23/12 (planche hauts) : grand nœud devant, deux boucles et deux pans
        const zf = onFront(0, 0.22, 0.03) + 0.012; const bow = (x: number, y: number, z: number) => Math.min(ellipsoidF(-0.045, 0.225, zf, 0.045, 0.03, 0.018)(x, y, z), ellipsoidF(0.045, 0.225, zf, 0.045, 0.03, 0.018)(x, y, z), ellipsoidF(0, 0.222, zf + 0.008, 0.017, 0.022, 0.016)(x, y, z), ellipsoidF(-0.022, 0.165, zf - 0.004, 0.016, 0.045, 0.01)(x, y, z), ellipsoidF(0.022, 0.165, zf - 0.004, 0.016, 0.045, 0.01)(x, y, z));
        add(this.body, new THREE.Mesh(shellGeo(`kimbow:${sh}:${zf.toFixed(3)}`, bow, [-0.11, 0.1, zf - 0.04], [0.11, 0.27, zf + 0.04], 0.007), OB)); } }
    else if (kind === 'coat') { top(0.02, 0.47, T, 0.02, 0.02); sleeves(0.2, T, U); collar(T2, 0.115, 0.45, 0.03); for (const y of [0.36, 0.27, 0.18]) for (const s of [-1, 1]) button(s * 0.05, y, 0x3a2a22); }
    else if (kind === 'raincoat') { const Y = plush(c1, 0.35); top(0.03, 0.47, Y, 0.02, 0.025); sleeves(0.2, Y); this.hoodBack(Y, plush(new THREE.Color(c1).multiplyScalar(0.75).getHex(), 0.4)); for (const y of [0.36, 0.26, 0.16]) button(0.03, y, 0x7a4a2c, 1.35);   // 23/12 (planche hauts) : gros boutons bruns, deux poches à rabat
      const Yd = plush(new THREE.Color(c1).multiplyScalar(0.88).getHex(), 0.35); for (const sx of [-1, 1]) { pocket(sx * 0.1, 0.15, 0.042, 0.03, Yd); pocket(sx * 0.1, 0.19, 0.046, 0.01, Y); } }
    else if (kind === 'shirt') {   // 22/12 (6.12) chemise : pointes de col, patte boutonnée, poche de poitrine
      top(0.1, 0.47, T, 0.016); sleeves(0.11, T, Ud);
      for (const s2 of [-1, 1]) { const pt = (x: number, y: number, z: number) => smaxF(ellipsoidF(s2 * 0.06, 0.415, 0, 0.078, 0.048, 0.4)(x, y, z), TS(x, y, z) - 0.035, 0.004); add(this.body, new THREE.Mesh(shellGeo(`shcol2:${sh}:${s2}`, (x, y, z) => smaxF(pt(x, y, z), -z, 0.004), [s2 * 0.06 - 0.1, 0.35, 0], [s2 * 0.06 + 0.1, 0.48, 0.36], 0.006), c2 === 0xffffff ? plush(0xf4ead6, 0.9) : T2)); }   // 23/12 : col rond crème plus grand (planche hauts)
      const plk = (x: number, y: number, z: number) => smaxF(TS(x, y, z) - 0.024, Math.max(Math.abs(x) - 0.018, y - 0.4, 0.12 - y, -z), 0.004); add(this.body, new THREE.Mesh(shellGeo(`plk:${sh}`, plk, [-0.05, 0.1, 0], [0.05, 0.42, 0.36], 0.006), Ud));
      for (const y of [0.34, 0.27, 0.2, 0.13]) button(0, y, 0xd4a636, 1.15); pocket(-0.085, 0.3, 0.035, 0.035, Ud);
    }
    else if (kind === 'skirtset') {   // 22/12 (6.12) haut uni et jupe plissée à taille haute
      top(0.2, 0.47, T2, 0.015); sleeves(0.07, T2); collar(U, 0.1, 0.445, 0.014);
      const skirt = (x: number, y: number, z: number) => { const t = (0.24 - y) / 0.18, a = Math.atan2(z, x); const r = Math.hypot(x, z * 1.1) - (0.205 + Math.max(0, t) * 0.08 + 0.01 * Math.abs(Math.sin(a * 8)) * Math.max(0, t)); return smaxF(smaxF(r, y - 0.24, 0.02), 0.075 - y, 0.02); };
      const j = new THREE.Mesh(shellGeo('pleat', skirt, [-0.38, 0.05, -0.38], [0.38, 0.28, 0.38], 0.01), T); j.name = 'jupe'; add(this.body, j); (this as any).__jupe = j;
      { // 23/12 (planche robes-jupes) : ceinture à boucle dorée
        const wb = (x: number, y: number, z: number) => smaxF(TS(x, y, z) - 0.034, Math.abs(y - 0.245) - 0.018, 0.004); add(this.body, new THREE.Mesh(shellGeo(`wband:${sh}`, wb, torsoB, torsoT, 0.009), T));
        const zf = onFront(0, 0.245, 0.034) + 0.004; const AuB = gloss(0xd4a636, 0.25);
        const fr = (x: number, y: number, z: number) => smaxF(Math.max(Math.abs(x) - 0.03, Math.abs(y - 0.245) - 0.022, Math.abs(z - zf) - 0.006), -Math.max(Math.abs(x) - 0.017, Math.abs(y - 0.245) - 0.01), 0.003);
        add(this.body, new THREE.Mesh(shellGeo(`buckle:${sh}:${zf.toFixed(3)}`, fr, [-0.05, 0.21, zf - 0.02], [0.05, 0.28, zf + 0.02], 0.004), AuB)); }
    }
    else { top(0.12, 0.47, T); sleeves(0.07, T); }
  }
  /** capuche rabattue dans le dos : un volume plein posé sur les épaules, ouverture plus foncée vers le haut (jamais cachée dans la tête) */
  hoodBack(M1: THREE.Material, M2: THREE.Material) {
    const out = (x: number, y: number, z: number) => smaxF(ellipsoidF(0, 0.4, -0.27, 0.19, 0.12, 0.085)(x, y, z), 0.3 - y, 0.03);
    const inner = (x: number, y: number, z: number) => smaxF(ellipsoidF(0, 0.44, -0.27, 0.14, 0.07, 0.05)(x, y, z), out(x, y, z) + 0.004, 0.004);
    for (const [k, f, m] of [['hoodO', out, M1], ['hoodI', (x: number, y: number, z: number) => ellipsoidF(0, 0.47, -0.28, 0.13, 0.05, 0.05)(x, y, z), M2]] as [string, (x: number, y: number, z: number) => number, THREE.Material][]) { const me = new THREE.Mesh(shellGeo(k, f, [-0.25, 0.26, -0.4], [0.25, 0.56, -0.12], 0.009), m); me.castShadow = true; this.body.add(me); this.outfitParts.push(me); }
    void inner;
  }
  /** distance de la surface de la tête depuis son centre, dans la direction d (repère de la tête) : par le vrai maillage */
  surfaceDist(d: THREE.Vector3) {
    if (!this.headMesh) return Math.sqrt(1 / ((d.x / 0.37) ** 2 + (d.y / 0.33) ** 2 + (d.z / 0.34) ** 2));
    return headHit(this.headMesh.geometry, d) ?? 0.35;
  }
  /** couvre-chef vraiment enfilé : on l'enfonce sur le crâne, la face intérieure épouse la tête (plus d'espace qui flotte),
   *  et on découpe de vrais trous là où passent les oreilles */
  /** relève l'avant d'un couvre-chef (visière, bord) s'il descend devant les yeux de cette espèce */
  clearEyes(m: THREE.Object3D, margin: number, maxA = 0.35) {
    if (!this.eyeXY) return; this.head.updateMatrixWorld(true); m.updateMatrixWorld(true); const inv = this.head.matrixWorld.clone().invert();
    const [EX, EY] = this.eyeXY; const ep = this.facePt(EX, EY, 0).p.clone(); this.face.localToWorld(ep); ep.applyMatrix4(inv); const eyeTop = ep.y + 0.05 + margin;
    let vmin = 1e9; const v = new THREE.Vector3();
    m.traverse((o: any) => { if (!o.isMesh) return; const P = o.geometry.attributes.position; const M = inv.clone().multiply(o.matrixWorld); for (let i = 0; i < P.count; i += 2) { v.fromBufferAttribute(P, i).applyMatrix4(M); if (v.z > ep.z - 0.03 && Math.abs(v.x) < Math.abs(ep.x) + 0.06) vmin = Math.min(vmin, v.y); } });
    if (vmin < eyeTop && vmin < 1e8) { const a = Math.min(maxA, Math.atan2(eyeTop - vmin, Math.max(0.2, ep.z))); m.rotation.x -= a; }
  }
  fitHat(m: THREE.Object3D) {
    if (this.sp.extra === 'wool') return;   // le mouton garde sa laine par-dessus : chapeau posé sur la laine
    this.head.updateMatrixWorld(true); m.position.y -= m.name.includes('cap') || /cap/.test(JSON.stringify(m.userData)) ? 0.012 : 0.03; m.updateMatrixWorld(true);
    const inv = this.head.matrixWorld.clone().invert();
    // points des oreilles (ce qui dépasse nettement de l'ellipsoïde du crâne, vers le haut)
    const ears: THREE.Vector3[] = [];
    if (this.headMesh) { const P = this.headMesh.geometry.attributes.position as THREE.BufferAttribute; const v = new THREE.Vector3(); const st = Math.max(1, Math.floor(P.count / 3000));
      for (let i = 0; i < P.count; i += st) { v.fromBufferAttribute(P, i); const E = Math.sqrt(1 / ((v.x / 0.37) ** 2 + (v.y / 0.33) ** 2 + (v.z / 0.34) ** 2)) * v.length(); if (v.y > 0.12 && v.length() > E * 1.12) ears.push(v.clone()); } }
    m.traverse((o: any) => {
      if (!o.isMesh) return; o.geometry = o.geometry.clone(); const g = o.geometry as THREE.BufferGeometry; const P = g.attributes.position as THREE.BufferAttribute;
      const M = inv.clone().multiply(o.matrixWorld), Mi = M.clone().invert(); const v = new THREE.Vector3(); const hp: THREE.Vector3[] = [];
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); const L = v.length(); if (L > 1e-4) { const d = v.clone().divideScalar(L); const S = this.surfaceDist(d); if (L < S + 0.012 && L > S - 0.2) v.copy(d.multiplyScalar(S + 0.012)); } hp.push(v.clone()); P.setXYZ(i, ...(v.clone().applyMatrix4(Mi).toArray() as [number, number, number])); }
      P.needsUpdate = true;
      if (ears.length) {   // trous pour les oreilles : on retire les triangles traversés par une oreille
        const idxA = g.index ? Array.from(g.index.array as ArrayLike<number>) : [...Array(P.count).keys()]; const keep: number[] = [];
        for (let t = 0; t < idxA.length; t += 3) { const c = hp[idxA[t]].clone().add(hp[idxA[t + 1]]).add(hp[idxA[t + 2]]).divideScalar(3); let hit = false; for (const e of ears) if (e.distanceToSquared(c) < 0.05 * 0.05) { hit = true; break; } if (!hit) keep.push(idxA[t], idxA[t + 1], idxA[t + 2]); }
        g.setIndex(keep); }
      g.computeVertexNormals(); if (o.material) { o.material = o.material.clone(); o.material.side = THREE.DoubleSide; }
    });
  }
  /** repousse un accessoire hors de la tête : chaque point testé contre la vraie surface, on recule tant qu'un point est dedans */
  pushOut(obj: THREE.Object3D, dir: THREE.Vector3) {
    const pts: THREE.Vector3[] = []; this.head.updateMatrixWorld(true);
    for (let it = 0; it < 8; it++) {
      pts.length = 0; obj.updateMatrixWorld(true); const inv = this.head.matrixWorld.clone().invert();
      obj.traverse((o: any) => { if (!o.isMesh) return; const P = o.geometry.attributes.position; const step = Math.max(1, Math.floor(P.count / 120)); for (let i = 0; i < P.count; i += step) pts.push(new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); });
      let pen = 0; for (const p of pts) { const L = p.length(); if (L < 1e-4) continue; pen = Math.max(pen, this.surfaceDist(p) - L); }
      if (pen < 0.002) return; obj.position.addScaledVector(dir.clone().normalize(), pen + 0.002);
    }
  }
  /** piquants du hérisson : pièces séparées sur le dessus et l'arrière du crâne ; ceux qui gêneraient un accessoire sont retirés */
  buildSpines(accs: string[]) {
    const ga = Math.PI * (3 - Math.sqrt(5)); const N = 150; const sp: { b: THREE.Vector3; d: THREE.Vector3; L: number }[] = [];
    for (let k = 0; k < N; k++) {
      const ny = 1 - 2 * (k + 0.5) / N, rr = Math.sqrt(1 - ny * ny); const n = new THREE.Vector3(Math.cos(k * ga) * rr, ny, Math.sin(k * ga) * rr);
      if (n.z > 0.2 - 0.25 * Math.max(0, n.y) || n.y < -0.3 || (n.y < 0.45 && Math.abs(n.x) > 0.82 && n.z > -0.3)) continue;   // pas sur le visage ni sur les joues
      const dist = this.surfaceDist(n); const b = n.clone().multiplyScalar(dist - 0.015); const d = n.clone().add(new THREE.Vector3(0, 0.05, -0.38)).normalize();
      sp.push({ b, d, L: 0.1 + 0.025 * ((k * 7) % 3) / 2 });
    }
    // zones couvertes par les accessoires (repère de la tête)
    const bowPos = this.accParts.find((o) => o.userData.kind === 'bow')?.position;
    const ringY = (p: THREE.Vector3) => { const a = Math.atan2(p.z / 0.34, p.x / 0.37); return 0.2 - 0.06 * Math.sin(a); };
    const hidden = (q: { b: THREE.Vector3; d: THREE.Vector3; L: number }) => [0, 0.35, 0.7, 1].some((t) => { const p = q.b.clone().addScaledVector(q.d, (q.L + 0.03) * t);
      if (accs.includes('strawhat') && p.y > 0.06) return true; if ((accs.includes('cap') || accs.includes('beanie')) && p.y > -0.07) return true;
      if (accs.includes('flowercrown') && Math.abs(p.y - ringY(p)) < 0.085) return true; if (bowPos && p.distanceTo(bowPos) < 0.15) return true; return false; });
    const keep = sp.filter((q) => !hidden(q)); if (!keep.length) return;
    const geo = new THREE.ConeGeometry(0.034, 1, 9, 1); geo.translate(0, 0.5, 0); const cols: number[] = []; const P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) { const t = P.getY(i); const c = new THREE.Color(0x5a3c28).lerp(new THREE.Color(0xa8805c), t); cols.push(c.r, c.g, c.b); } geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), keep.length); const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion();
    keep.forEach((q, i) => { q4.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.d); m4.compose(q.b, q4, new THREE.Vector3(1, q.L + 0.015, 1)); im.setMatrixAt(i, m4); });
    im.castShadow = true; im.name = 'spines'; this.head.add(im);
  }
  addAccessory(kind: string, c = 0xf06e78, pat?: string) {
    // grenouille : ses yeux sont sur le dessus de la tête → les couvre-chefs se posent au-dessus des yeux
    const n0 = this.head.children.length, a0 = this.accParts.length; this.addAccessory0(kind, c, pat);
    /* 23/12 (demande « textures bien meilleures partout ») : les couvre-chefs, nœuds et écharpes prennent la trame de tissu (sorte 4) des vêtements :
     * tricot, toile et ruban ne sont plus des aplats ; le béret (feutre) prend le grain fin (sorte 1), la trame y faisait des marches dans le pli. Les lunettes gardent leur matière (monture lisse). Une copie par matière, mise en cache. */
    if (kind !== 'glasses') { const k = kind === 'beret' ? 1 : 4; for (const part of this.accParts.slice(a0)) part.traverse((o: any) => { if (!o.isMesh) return; o.material = Array.isArray(o.material) ? o.material.map((m: any) => accWeave(m, k)) : accWeave(o.material, k); }); }
    if (this.sp.extra === 'frog' && ['strawhat', 'cap', 'beanie', 'flowercrown', 'beret', 'bucket', 'sunhat'].includes(kind)) for (const o of this.head.children.slice(n0)) { o.position.y += 0.07; o.position.z -= 0.11; o.rotation.x -= 0.32; }
    // têtes plus volumineuses (piquants du hérisson, laine du mouton) : le couvre-chef est posé plus haut et un peu plus grand, par-dessus
    /* 23/12 (6.12) : un couvre-chef ne doit jamais cacher les yeux (le bonnet les couvrait sur presque toutes les espèces, casquette et bonnet chez la grenouille) :
     * après la pose, on le bascule vers l'arrière juste assez pour dégager le dessus des yeux. */
    if (['beanie', 'cap', 'strawhat', 'beret', 'bucket', 'sunhat'].includes(kind)) for (const o of this.head.children.slice(n0)) this.clearEyes(o, 0.015, this.sp.extra === 'frog' ? 0.75 : 0.35);   // grenouille : yeux sur le dessus, il faut basculer davantage
    const FIT: Record<string, [number, number]> = { wool: [0.05, 1.1] }; const fit = FIT[this.sp.extra ?? ''];
    if (fit && ['strawhat', 'cap', 'beanie', 'beret', 'bucket', 'sunhat'].includes(kind)) for (const o of this.head.children.slice(n0)) { o.position.multiplyScalar(fit[1]); o.position.y += fit[0]; o.scale.multiplyScalar(fit[1]); }
  }
  addAccessory0(kind: string, c = 0xf06e78, pat?: string) {
    // version modélisée dans Blender (paille tressée, tricot, coutures…) : les pièces « tint » prennent la couleur choisie
    if (hasModel('ACC_' + kind) && kind !== 'glasses' && !(kind === 'scarf' && pat)) {   // 23/12 : lunettes rondes aussi en procédural (style de la planche lunettes, monture épaisse, rivets, fleur)
      const m = rawModel('ACC_' + kind); m.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; if (/^tint/.test(o.name)) { o.material = o.material.clone(); o.material.color.set(c); } } });
      if (kind === 'scarf') this.body.add(m);
      else if (kind === 'bow') {   // posé à la tempe, face un peu tournée vers l'avant (barrette)
        const HF0 = ellipsoidF(0, 0, 0, 0.37, 0.33, 0.34); const dir = new THREE.Vector3(-0.62, 0.64, 0.46).normalize(); let t = 0.6;
        for (let k = 0; k < 80; k++) { const d = this.headF ? this.headF(dir.x * t, dir.y * t, dir.z * t) : HF0(dir.x * t, dir.y * t, dir.z * t); if (d < 0.001) break; t -= Math.max(0.002, Math.abs(d) * 0.7); }
        m.position.copy(dir).multiplyScalar(t + 0.006); m.lookAt(m.position.clone().add(dir.clone().add(new THREE.Vector3(0, 0.05, 0.3)))); m.rotateZ(0.45);   /* 23/12 (6.12) : nœud remonté sur le haut du front et couché sur la tête (avant : à la tempe, tourné vers l'avant, il dépassait de 19 cm et semblait flotter de face) */ m.scale.setScalar(1.6); this.head.add(m); m.userData.kind = 'bow'; this.pushOut(m, dir);
      } else {
        this.head.add(m); m.name = 'acc_' + kind; this.pushOut(m, kind === 'glasses' ? new THREE.Vector3(0, 0.15, 1) : new THREE.Vector3(0, 1, 0));
        if (kind === 'cap' || kind === 'strawhat') this.clearEyes(m, kind === 'cap' ? 0.075 : 0.03);
        if (['strawhat', 'cap', 'beanie', 'tophat', 'beret', 'bucket', 'witch', 'cowboy'].includes(kind) || /hat|cap|bonnet|chapeau/.test(kind)) this.fitHat(m);
        if (kind === 'glasses') {   // branches recollées sur la vraie surface de la tête (chaque espèce a sa largeur)
          m.updateMatrixWorld(true); const toHead = this.head.matrixWorld.clone().invert();
          m.traverse((o: any) => { if (!o.isMesh || !/temple/.test(o.name)) return; o.geometry = o.geometry.clone(); const P = o.geometry.attributes.position; const M = toHead.clone().multiply(o.matrixWorld), Mi = M.clone().invert(); const v = new THREE.Vector3();
            for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); const r = v.length(), d = v.clone().normalize(); const E = Math.sqrt(1 / ((d.x / 0.37) ** 2 + (d.y / 0.33) ** 2 + (d.z / 0.34) ** 2)) * 1.005; const S = this.surfaceDist(d); v.copy(d.multiplyScalar(r - E + S + 0.006)).applyMatrix4(Mi); P.setXYZ(i, v.x, v.y, v.z); }
            P.needsUpdate = true; o.geometry.computeVertexNormals(); });
        }
      }
      this.accParts.push(m); return;
    }
    const H = this.head, HF = ellipsoidF(0, 0, 0, 0.37, 0.33, 0.34); const col = new THREE.Color(c);
    const put = (parent: THREE.Object3D, key: string, f: (x: number, y: number, z: number) => number, min: [number, number, number], max: [number, number, number], step: number, color: (x: number, y: number, z: number) => THREE.Color) => { const m = new THREE.Mesh(shellGeo(key, f, min, max, step, color), plushVC()); m.castShadow = true; parent.add(m); this.accParts.push(m); return m; };
    if (kind === 'strawhat') { // calotte + large bord posé bien sur la tête, ruban de couleur
      const f = (x: number, y: number, z: number) => { const r = Math.hypot(x, z); const brim = smaxF(Math.abs(y - 0.19 + r * 0.06) - 0.016, r - 0.5, 0.02); const crown = smaxF(ellipsoidF(0, 0.25, 0, 0.27, 0.2, 0.27)(x, y, z), 0.18 - y, 0.02); return Math.min(smaxF(brim, 0.25 - r, 0.02) , crown); };
      put(H, 'hat:straw:' + c, f, [-0.55, 0.1, -0.55], [0.55, 0.48, 0.55], 0.012, (x, y, z) => { const r = Math.hypot(x, z); if (y > 0.19 && y < 0.26 && r > 0.22 && r < 0.29) return col.clone(); return new THREE.Color(0xf2d488).multiplyScalar(0.9 + 0.1 * Math.sin(r * 90 + y * 40)); }); }
    // petite fleur crème à cœur doré posée sur le chapeau (comme sur la planche des chapeaux) : 5 pétales tournés vers dir
    const hatFlower = (p: THREE.Vector3, dir: THREE.Vector3, s = 1) => { const gF = new THREE.Group(); const Pm = plush(0xfbf1da, 0.7), Cm = plush(0xf0b43a, 0.5), Lm = plush(0x6f9a4e, 0.7);
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; gF.add(ell(Pm, Math.cos(a) * 0.026, Math.sin(a) * 0.026, 0, 0.022, 0.022, 0.009)); }
      gF.add(ell(Cm, 0, 0, 0.008, 0.012, 0.012, 0.008)); const lf = ell(Lm, -0.045, -0.02, -0.004, 0.028, 0.012, 0.006); lf.rotation.z = 0.5; gF.add(lf);
      gF.position.copy(p); gF.lookAt(p.clone().add(dir)); gF.scale.setScalar(s); gF.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); H.add(gF); this.accParts.push(gF); };
    if (kind === 'sunhat') { // 22/12 capeline : très large bord souple ondulé, calotte basse, ruban et grand nœud dans le dos
      const f = (x: number, y: number, z: number) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); const yb = 0.18 - Math.max(0, r - 0.3) * 0.25 + 0.025 * Math.sin(a * 5) * Math.max(0, r - 0.32) / 0.25; const brim = smaxF(smaxF(Math.abs(y - yb) - 0.013, r - 0.58, 0.015), 0.26 - r, 0.02); const crown = smaxF(smaxF(HF(x, y, z) - 0.03, 0.15 - y, 0.015), y - 0.36, 0.05); return Math.min(brim, crown); };
      put(H, 'acc:sunhat:' + c, f, [-0.62, 0.0, -0.62], [0.62, 0.42, 0.62], 0.012, (x, y, z) => { const r = Math.hypot(x, z); return r < 0.34 && y > 0.17 && y < 0.23 ? col.clone() : new THREE.Color(0xf4e6c4).multiplyScalar(0.95 + 0.05 * Math.sin(r * 70)); });
      const bow = new THREE.Group(); const Bm = plush(c, 0.7); for (const sx of [-1, 1]) { const l = ell(Bm, sx * 0.05, 0, 0, 0.055, 0.03, 0.016); l.rotation.z = sx * 0.25; bow.add(l); const t = ell(Bm, sx * 0.03, -0.065, 0, 0.016, 0.05, 0.01); t.rotation.z = sx * -0.3; bow.add(t); } bow.add(ell(Bm, 0, 0, 0.01, 0.022, 0.024, 0.016)); bow.position.set(0, 0.235, -0.36); bow.rotation.y = Math.PI; bow.scale.setScalar(1.5); H.add(bow); this.accParts.push(bow);
      hatFlower(new THREE.Vector3(0.25, 0.225, 0.22), new THREE.Vector3(0.6, 0.3, 0.75), 1.7); }
    if (kind === 'beret') { // 22/12 (6.12) béret : galette souple penchée sur le côté, petite queue, bord resserré
      const f = (x: number, y: number, z: number) => { const c0 = Math.cos(0.22), s0 = Math.sin(0.22); const xr = x * c0 + (y - 0.26) * s0, yr = -x * s0 + (y - 0.26) * c0; const disc = ellipsoidF(-0.03, 0.04, 0, 0.33, 0.07, 0.32)(xr, yr, z); const band = smaxF(HF(x, y, z) - 0.028, 0.17 - y, 0.012); const tip = ellipsoidF(-0.03, 0.14, 0, 0.014, 0.03, 0.014)(xr, yr, z); return Math.min(smin2(disc, band, 0.06), tip); };
      put(H, 'acc:beret:' + c, f, [-0.45, 0.1, -0.42], [0.42, 0.5, 0.42], 0.011, (x, y) => (y < 0.2 ? col.clone().multiplyScalar(0.82) : col.clone())); hatFlower(new THREE.Vector3(-0.2, 0.27, 0.26), new THREE.Vector3(-0.5, 0.35, 0.8), 1.7); }
    if (kind === 'bucket') { // 22/12 (6.12) bob : calotte plate, bord tombant surpiqué
      const f = (x: number, y: number, z: number) => { const r = Math.hypot(x, z); const crown = smaxF(smaxF(HF(x, y, z) - 0.035, 0.11 - y, 0.015), y - 0.33, 0.04); const brim = smaxF(smaxF(Math.abs(y - (0.14 - Math.max(0, r - 0.3) * 0.45)) - 0.014, r - 0.45, 0.01), 0.28 - r, 0.02); return Math.min(crown, brim); };
      put(H, 'acc:bucket:' + c, f, [-0.5, 0.0, -0.5], [0.5, 0.42, 0.5], 0.011, (x, y, z) => { const r = Math.hypot(x, z); const st = (r > 0.31 && Math.abs(Math.sin(r * 160)) > 0.92) || (y > 0.13 && y < 0.16 && r < 0.34) ? 0.8 : 1; return col.clone().multiplyScalar(st); }); hatFlower(new THREE.Vector3(0.25, 0.24, 0.23), new THREE.Vector3(0.65, 0.1, 0.75), 1.7); }
    if (kind === 'cap') { // calotte qui épouse la tête + visière arrondie
      const f = (x: number, y: number, z: number) => { const dome = smaxF(HF(x, y, z) - 0.022, 0.1 - y + z * 0.15, 0.015); const vis = smaxF(ellipsoidF(0, 0.13, 0.33, 0.2, 0.02, 0.15)(x, y, z), 0.24 - z, 0.02); const btn = ellipsoidF(0, 0.355, 0, 0.03, 0.02, 0.03)(x, y, z); return Math.min(dome, vis, btn); };
      put(H, 'acc:cap:' + c, f, [-0.42, 0.0, -0.42], [0.42, 0.4, 0.5], 0.011, (x, y, z) => (z > 0.3 && y < 0.16 ? col.clone().multiplyScalar(0.85) : col.clone())); }
    if (kind === 'beanie') { // bonnet tricoté avec revers côtelé et pompon
      const f = (x: number, y: number, z: number) => { const cap = smaxF(HF(x, y, z) - 0.03, 0.05 - y, 0.015); const cuff = smaxF(HF(x, y, z) - 0.045, Math.abs(y - 0.08) - 0.04, 0.012); const pom = ellipsoidF(0, 0.4, -0.02, 0.07, 0.07, 0.07)(x, y, z); return Math.min(cap, cuff, smin2(cap, pom, 0.03)); };
      put(H, 'acc:beanie:' + c, f, [-0.45, 0.0, -0.45], [0.45, 0.5, 0.45], 0.011, (x, y, z) => { const rib = 0.88 + 0.12 * Math.abs(Math.sin(Math.atan2(z, x) * 24)); return (y < 0.125 ? col.clone().multiplyScalar(0.85 * rib) : y > 0.34 ? new THREE.Color(0xffffff) : col.clone().multiplyScalar(0.95 + 0.05 * Math.sin(y * 80))); }); }
    if (kind === 'bow') { // vrai nœud : deux boucles (anneaux aplatis), un nœud central, deux pans qui retombent ; posé à la tempe
      // boucles pleines et bombées, pincées vers le centre (comme un vrai nœud de ruban)
      const loop = (x: number, y: number, z: number, sx: number) => { const ax = Math.abs(x); const pinch = 0.45 + 0.55 * Math.min(1, ax / 0.07); return ellipsoidF(sx * 0.062, 0.004, 0, 0.066, 0.046 * pinch, 0.024)(x, y, z); };
      const tail = (x: number, y: number, z: number, sx: number) => { const ax = sx * 0.018, ay = -0.012, bx = sx * 0.055, by = -0.088; const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); return Math.max(Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) - 0.02, Math.abs(z) - 0.008); };
      const f = (x: number, y: number, z: number) => smin2(Math.min(loop(x, y, z, -1), loop(x, y, z, 1), tail(x, y, z, -1), tail(x, y, z, 1)), ellipsoidF(0, 0.002, 0.008, 0.028, 0.032, 0.026)(x, y, z), 0.012);
      const m = put(H, 'acc:bow3:' + c, f, [-0.15, -0.11, -0.04], [0.15, 0.06, 0.045], 0.0045, (x, y) => (Math.abs(x) < 0.025 && y > -0.03 ? col.clone().multiplyScalar(0.78) : col.clone()));
      const dir = new THREE.Vector3(-0.78, 0.5, 0.36).normalize(); let t = 0.6; for (let k = 0; k < 80; k++) { const d = this.headF ? this.headF(dir.x * t, dir.y * t, dir.z * t) : HF(dir.x * t, dir.y * t, dir.z * t); if (d < 0.001) break; t -= Math.max(0.002, Math.abs(d) * 0.7); }
      m.position.copy(dir).multiplyScalar(t + 0.012); m.lookAt(m.position.clone().add(dir.clone().multiplyScalar(0.45).add(new THREE.Vector3(0, 0.1, 0.55)))); m.rotateZ(0.45); m.scale.setScalar(1.45); }
    if (kind === 'glasses' || kind.startsWith('glasses_') || kind === 'sunglasses') { // montures (rondes, carrées, papillon, cœur, soleil) reliées par un vrai pont + branches jusqu'aux oreilles
      const style = kind === 'sunglasses' ? 'sun' : kind.split('_')[1] ?? 'round';
      const G = new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: style === 'round' ? 0.2 : 0 }); const [EX, EY] = this.eyeXY; const P = [-1, 1].map((s) => { const q = this.facePt(s * EX, EY + 0.012, 0.03); q.p.addScaledVector(q.n, 0.016); return q; }); const R = this.sp.extra === "frog" ? 0.054 : 0.062;   // 23/12 : verres plus grands (planche lunettes)
      const outline = (sx: number): [number, number][] => { const o: [number, number][] = []; const N = 40;
        for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2; let x = Math.cos(a), y = Math.sin(a);
          if (style === 'sq' || style === 'sun') { const e = 4; const r = Math.pow(Math.pow(Math.abs(x), e) + Math.pow(Math.abs(y), e), -1 / e); x *= r * (style === 'sun' ? 1.22 : 1.12); y *= r * (style === 'sun' ? 0.92 : 0.82); if (style === 'sun' && y < 0) { y *= 1.12; x *= 1 - 0.12 * (-y); } }
          else if (style === 'cat') { y *= 0.82; x *= 1.12; const up = Math.max(0, y) * Math.max(0, x * sx); x += sx * up * 0.35; y += up * 0.45; }
          else if (style === 'heart') { const t = a; x = 16 * Math.pow(Math.sin(t), 3) / 15; y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 15 + 0.2; [x, y] = [x * 1.05, y * 1.0]; }
          o.push([x * R, y * R]); } return o; };
      let hw = R; [-1, 1].forEach((sx, k) => { const { p, n } = P[k]; const ol = outline(sx); hw = Math.max(hw, ...ol.map((q) => Math.abs(q[0])));
        const fr = new THREE.Group(); const curve = new THREE.CatmullRomCurve3(ol.map(([x, y]) => new THREE.Vector3(x, y, 0)), true);
        fr.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, style === 'sun' ? 0.0145 : 0.0125, 8, true), G));
        { /* 23/12 (planche lunettes) : rivet doré au coin extérieur, petite fleur crème sur le verre de gauche */ const AuG = gloss(0xd4a636, 0.25); const cx = ol.reduce((m, q) => (sx * q[0] > sx * m[0] ? q : m), ol[0]);
          fr.add(ell(AuG, cx[0] - sx * 0.004, cx[1] + 0.012, 0.012, 0.0065, 0.0065, 0.004, true));
          if (k === 1) { const top = ol.reduce((m, q) => (q[1] + sx * q[0] * 0.6 > m[1] + sx * m[0] * 0.6 ? q : m), ol[0]); const fl = new THREE.Group(); fl.position.set(top[0], top[1] + 0.004, 0.016); fl.scale.setScalar(1.3); const Cm = plush(0xf4ead6, 0.7);
            for (let q = 0; q < 5; q++) { const a = (q / 5) * Math.PI * 2; fl.add(ell(Cm, Math.cos(a) * 0.012, Math.sin(a) * 0.012, 0, 0.0105, 0.0105, 0.005, true)); }
            fl.add(ell(AuG, 0, 0, 0.004, 0.006, 0.006, 0.004, true)); const LfG = plush(0x7fa856, 0.6); for (const s3 of [-1, 1]) { const l = ell(LfG, s3 * 0.02, -0.006, -0.003, 0.014, 0.007, 0.003, true); l.rotation.z = s3 * -0.4; fl.add(l); } fr.add(fl); } }
        if (style === 'sun' || style === 'heart') { const sh = new THREE.Shape(); ol.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
          fr.add(new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshPhysicalMaterial({ color: style === 'sun' ? 0x24262e : 0xff7aa8, transparent: true, opacity: style === 'sun' ? 0.82 : 0.45, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }))); }
        fr.position.copy(p); fr.lookAt(p.clone().add(n)); this.face.add(fr); this.accParts.push(fr); });
      const a0 = P[0].p.clone().add(new THREE.Vector3(hw * 0.95, 0.01, 0)), a1 = P[1].p.clone().add(new THREE.Vector3(-hw * 0.95, 0.01, 0)); const top = this.facePt(0, EY + 0.06, 0.03); const mid = a0.clone().lerp(a1, 0.5); mid.y = Math.max(mid.y, top.p.y); mid.z = Math.max(mid.z, top.p.z + 0.02);   // passe au-dessus du museau
      const curve = new THREE.QuadraticBezierCurve3(a0, mid, a1); const br = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.0105, 8), G); this.face.add(br); this.accParts.push(br);
      for (const [k, s] of [[0, -1], [1, 1]] as const) { const st = P[k].p.clone().add(new THREE.Vector3(s * R, 0, -0.01)); const en = this.sp.extra === 'frog' ? new THREE.Vector3(s * 0.22, EY - 0.02, 0.0) : new THREE.Vector3(s * 0.33, EY + 0.035, -0.05); const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(st, en), 4, 0.0095, 8), G); this.face.add(tb); this.accParts.push(tb); const rv = ell(gloss(0xd4a636, 0.25), st.x + (en.x - st.x) * 0.25, st.y + (en.y - st.y) * 0.25 + 0.009, st.z + (en.z - st.z) * 0.25, 0.005, 0.005, 0.005, true); this.face.add(rv); this.accParts.push(rv); } }
    if (kind === 'flowercrown') { // une tige feuillue qui fait le tour de la tête + fleurs fixées dessus
      const ring = (x: number, y: number, z: number) => smaxF(HF(x, y, z) - 0.025, Math.abs(y - 0.2 + z * 0.12) - 0.022, 0.01);
      put(H, 'acc:crown', ring, [-0.42, 0.1, -0.42], [0.42, 0.32, 0.42], 0.01, (x, y, z) => new THREE.Color(0x4e9a3e).multiplyScalar(0.85 + 0.15 * Math.sin(Math.atan2(z, x) * 30)));
      const cols = [0xff96b4, 0xffec8c, 0xbea0f0, 0xffffff]; for (let k = 0; k < 9; k++) { const an = (k / 9) * Math.PI * 2 + 0.2; const dir = new THREE.Vector3(Math.cos(an), 0, Math.sin(an)); let r = 0.45; const y0 = 0.2 - Math.sin(an) * 0.12 * 0.4; for (let q = 0; q < 50; q++) { const d = HF(dir.x * r, y0, dir.z * r) - 0.04; if (d < 0.001) break; r -= Math.max(0.002, d * 0.8); }
        const fl = new THREE.Group(); const pm = plush(cols[k % 4], 0.7); for (let q = 0; q < 5; q++) { const a = (q / 5) * Math.PI * 2; fl.add(ell(pm, Math.cos(a) * 0.028, Math.sin(a) * 0.028, 0, 0.026, 0.02, 0.01, true)); } fl.add(ell(plush(0xffc830, 0.6), 0, 0, 0.006, 0.014, 0.014, 0.008, true));
        fl.position.set(dir.x * r, y0 + 0.01, dir.z * r); fl.lookAt(fl.position.clone().add(new THREE.Vector3(dir.x, 0.6, dir.z))); H.add(fl); this.accParts.push(fl); } }
    if (kind === 'scarf') { // écharpe tricotée : un boudin autour du cou + un pan qui retombe sur le torse
      const TS = torsoSDF(this.sp); const f = (x: number, y: number, z: number) => { const loop = Math.hypot(Math.hypot(x, z * 1.05) - 0.235, (y - 0.37) * 1.15) - 0.072; const tail = smaxF(TS(x, y, z) - 0.04, Math.max(Math.abs(x - 0.11) - 0.055, Math.abs(y - 0.22) - 0.13, -z), 0.012); return smin2(loop, tail, 0.03); };
      const P = pat ?? 'rayures'; const c2 = new THREE.Color(0xffffff);
      const motif = (x: number, y: number, z: number) => { const u = (Math.atan2(z, x) + Math.PI) * 0.36 + (z > 0.18 && y < 0.3 ? x * 3 : 0), v = y * 1.6;
        if (P === 'rayures') return Math.sin(y * 70) > 0.6; if (P === 'uni') return false;
        if (P === 'vichy') return (Math.sin(u * 60) > 0) !== (Math.sin(v * 60) > 0) ? 0.5 : (Math.sin(u * 60) > 0 && Math.sin(v * 60) > 0);
        const fu = (u * 18) % 1, fv = (v * 18 + (Math.floor(u * 18) % 2) * 0.5) % 1; const d = Math.hypot(fu - 0.5, fv - 0.5);
        if (P === 'coeurs' || P === 'fleurs') return d < 0.3; return d < 0.24; };
      put(this.body, 'acc:scarf3:' + c + ':' + P + ':' + (this.sp.extra === 'shell' ? 'S' : 'N'), f, [-0.34, 0.06, -0.34], [0.34, 0.48, 0.36], 0.008, (x, y, z) => { const m = motif(x, y, z); const base = m === 0.5 ? col.clone().lerp(c2, 0.5) : m ? (P === 'fleurs' ? new THREE.Color(0xffe070) : P === 'coeurs' ? new THREE.Color(0xff6f8e) : c2.clone()) : col.clone(); return base.multiplyScalar(0.92 + 0.08 * Math.abs(Math.sin(Math.atan2(x, 0.2) * 20))); }); }
    if (kind === 'backpack') { const B = plush(c, 0.7); const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.1), B); p.position.set(0, 0.3, -0.22); this.body.add(p); }
  }
  accParts: THREE.Object3D[] = [];
  private wet: THREE.Object3D[] = [];
  setWetsuit(on: boolean) {
    for (const o of this.wet) o.parent?.remove(o); this.wet = [];
    if (!on) return;
    const S = plush(0x2a3a6a, 0.5), add = (p: THREE.Object3D, o: THREE.Object3D) => { p.add(o); this.wet.push(o); };
    add(this.body, ell(S, 0, 0.26, 0, 0.226, 0.235, 0.2));
    for (const g of [this.armL, this.armR, this.legL, this.legR]) add(g, ell(S, 0, -0.07, 0.01, 0.075, 0.12, 0.08));
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.05), new THREE.MeshPhysicalMaterial({ color: 0x9ae0ff, transparent: true, opacity: 0.55, roughness: 0.05 }));
    const { p } = this.facePt(0, -0.03, 0.03); mask.position.copy(p); add(this.face, mask);
    const band = torus(plush(0x222a44), 0.36, 0.015); band.rotation.x = Math.PI / 2; band.position.y = -0.02; add(this.head, band);
  }

  held: THREE.Object3D | null = null;
  /** tenir un objet au-dessus de la tête (on montre sa trouvaille) */
  hold(obj: THREE.Object3D | null) {
    if (this.held) this.held.parent?.remove(this.held); this.held = obj;
    if (obj) { obj.position.set(0, this.HY + 0.62, 0.05); this.body.add(obj); }
  }
  setTool(kind: string) {
    this.toolSlot.clear(); this.tool = kind; const key = kind; kind = kind.split('#')[0];
    if (kind && kind !== 'none') { const t = toolMesh(key); this.toolSlot.add(t); }
    // outil tenu un peu vers le bas et écarté du corps : il ne passe plus devant / à travers la tête
    this.toolRest = kind === 'ladder' || kind === 'pole' ? 1.25 : kind === 'can' ? 0.1 : 1.3;   // un peu relevé : ne touche jamais le sol en marchant
    // 22/12 : pelle portée par le milieu du manche, lame devant légèrement relevée, poignée en D derrière (visible depuis la caméra de jeu)
    { const t = this.toolSlot.children[0]; if (t && t.userData.carry) { t.position.y = -t.userData.carry; } if (t && t.userData.spin) t.rotation.y = t.userData.spin; }
    if (kind === 'shovel') this.toolRest = 1.75;
    if (kind === 'rod') this.toolRest = 1.05;   // canne tenue un peu relevée devant (30° au-dessus de l'horizontale), le bout ploie vers l'avant : ne traîne plus par terre
    this.toolSlot.rotation.set(this.toolRest, 0, kind === 'can' ? 0 : -0.22); this.toolSlot.position.set(0.05, 0, 0); this.toolSlot.scale.setScalar(kind === 'can' ? 1 : kind === 'ladder' || kind === 'pole' || kind === 'shovel' || kind === 'axe' || kind === 'net' || kind === 'rod' || kind === 'can' ? 1 : 1.3);   // pelle : modèle à taille réelle (1,05 m)
  }

  // ---------- émotions ----------
  setMood(m: Mood, seconds = 0) {
    if (seconds > 0) { this.moodTimer = seconds; } else { this.baseMood = m; this.moodTimer = 0; }
    this.mood = m; this.applyMood();
  }
  private applyMood() {
    const m = this.mood;
    const eye = m === 'happy' || m === 'love' ? 'happy' : m === 'sleepy' ? 'closed' : 'open';
    for (const o of this.eyesOpen) o.visible = eye === 'open';
    for (const o of this.eyesClosed) o.visible = eye === 'closed';
    for (const o of this.eyesHappy) o.visible = eye === 'happy';
    const mouth = m === 'talk' || m === 'happy' || m === 'love' ? 'open' : m === 'surprised' ? 'o' : m === 'sad' ? 'sad' : 'smile';
    for (const [k, o] of Object.entries(this.mouths)) o.visible = k === mouth;
    this.extras.tear.visible = m === 'sad'; this.extras.angry.visible = m === 'angry';
    this.brows.forEach((b, i) => { const s = i === 0 ? -1 : 1; b.visible = m === 'sad' || m === 'angry' || m === 'surprised'; b.rotation.z = (m === 'sad' ? 0.45 : m === 'angry' ? -0.6 : 0) * s; });
  }
  talk(seconds: number) { this.talkT = seconds; }
  act(action: string) { this.anim.action = action; this.anim.actionT = 0; }

  // ---------- animation (appelée à chaque image) ----------
  update(dt: number) {
    const A = this.anim; const sp = Math.min(1.5, A.speed);
    // clignement
    this.blinkT -= dt;
    // clignement : yeux fermés 0,12 s puis rouverts (avant, ils restaient fermés)
    if (this.blinkT < 0) { const open = this.mood !== 'happy' && this.mood !== 'love' && this.mood !== 'sleepy'; if (open && this.blinkT > -0.12) { for (const o of this.eyesOpen) o.visible = false; for (const o of this.eyesClosed) o.visible = true; } else { this.blinkT = 2.5 + Math.random() * 4; this.applyMood(); } }
    if (this.moodTimer > 0) { this.moodTimer -= dt; if (this.moodTimer <= 0) { this.mood = this.baseMood; this.applyMood(); } }
    // bouche qui parle
    if (this.talkT > 0) { this.talkT -= dt; const open = Math.sin(this.talkT * 22) > 0; this.mouths.open.visible = open; this.mouths.smile.visible = !open; this.mouths.o.visible = false; this.mouths.sad.visible = false; if (this.talkT <= 0) this.applyMood(); }
    // marche / course / nage
    this.walkPhase += dt * (4 + sp * 8) * (sp > 0.05 ? 1 : 0);
    const w = this.walkPhase, k = Math.min(1, sp);
    const swing = Math.sin(w) * 0.75 * k; const now = performance.now() / 1000;
    this.legL.rotation.x = swing; this.legR.rotation.x = -swing;
    const holding = this.tool !== 'none';
    this.armL.rotation.x = -swing * 0.9; this.armR.rotation.x = holding ? -0.35 + swing * 0.25 : swing * 0.9;
    this.armL.rotation.z = -0.12 * k - 0.04; this.armR.rotation.z = 0.12 * k + 0.04;
    const bob = Math.abs(Math.sin(w)); const breathe = Math.sin(now * 2.2) * 0.008;
    this.body.position.y = bob * 0.045 * k + breathe;
    this.body.scale.set(1 + (1 - bob) * 0.03 * k, 1 - (1 - bob) * 0.04 * k + breathe * 0.6, 1 + (1 - bob) * 0.03 * k);
    this.body.rotation.z = Math.sin(w) * 0.07 * k; this.body.rotation.x = 0.1 * k * (sp > 1.1 ? 1.6 : 1); this.body.rotation.y = Math.sin(w) * 0.06 * k;
    this.head.rotation.set(Math.sin(w * 2) * 0.03 * k, 0, -Math.sin(w) * 0.05 * k + (k < 0.05 ? Math.sin(now * 0.7) * 0.03 : 0));
    this.tail.rotation.y = Math.sin(performance.now() / 300) * 0.25;
    if (A.swim) {
      this.body.position.y = -0.42 + Math.sin(performance.now() / 400) * 0.03; this.body.rotation.x = 0.5 * k;
      this.armL.rotation.x = -Math.PI * 0.6 + Math.sin(w) * 1.2 * k; this.armR.rotation.x = -Math.PI * 0.6 - Math.sin(w) * 1.2 * k;
    }
    if (this.rig) this.rig.position.y += ((A.sit ? -HAB_POSE.sit : 0) - this.rig.position.y) * Math.min(1, dt * 7);
    if (A.sit) { this.legL.rotation.x = this.legR.rotation.x = -1.4; this.body.position.y = -0.1; }
    // actions (geste d'outil, pêche, etc.)
    if (A.action) {
      A.actionT += dt; const t = A.actionT;
      if (A.action === 'raise') {   // sortir l'outil : bras levé, sourire, puis retour
        const e = t < 0.25 ? t / 0.25 : t < 0.9 ? 1 : Math.max(0, 1 - (t - 0.9) / 0.3);
        this.armR.rotation.x = -2.6 * e; this.armR.rotation.z = 0.3 * e; this.body.position.y += 0.04 * e;
        this.toolSlot.rotation.x = this.toolRest + (Math.PI - this.toolRest) * e;   // l'outil prolonge le bras levé (au-dessus, pas à travers la tête)
        if (t > 1.2) { A.action = ''; this.toolSlot.rotation.x = this.toolRest; }
      } else if (A.action === 'dig') {   // élan, on plante la pelle, on soulève la terre
        const ease = (x: number) => x * x * (3 - 2 * x);
        const up = t < 0.22 ? ease(t / 0.22) : 0, down = t >= 0.22 && t < 0.36 ? ease((t - 0.22) / 0.14) : t >= 0.36 ? 1 : 0, lift = t > 0.45 ? ease(Math.min(1, (t - 0.45) / 0.2)) : 0;
        const ax = -1.9 * up * (1 - down) - 0.5 * down - (-0.7) * lift * 0;
        this.armR.rotation.x = this.armL.rotation.x = ax - 0.6 * lift; this.armL.rotation.z = -0.3;
        this.toolSlot.rotation.x = this.toolRest + 0.9 * down - 0.6 * lift;
        this.body.rotation.x = 0.35 * down - 0.1 * up - 0.1 * lift; this.body.position.y -= 0.04 * down;
        if (t > 0.75) { A.action = ''; this.toolSlot.rotation.x = this.toolRest; }
      } else if (A.action === 'chop') {   // hache au-dessus de l'épaule, puis grand coup
        const wind = Math.min(1, t / 0.28), hit = t > 0.28 ? Math.min(1, (t - 0.28) / 0.1) : 0;
        this.armR.rotation.x = -2.7 * wind + 2.2 * hit; this.armL.rotation.x = this.armR.rotation.x * 0.8;
        this.toolSlot.rotation.x = this.toolRest - 0.4 - 1.3 * wind + 1.3 * hit;
        this.body.rotation.x = -0.15 * wind + 0.35 * hit; this.body.rotation.y = 0.2 * wind - 0.2 * hit;
        if (t > 0.42 && t < 0.5) this.body.position.x = Math.sin(t * 90) * 0.01;
        if (t > 0.65) { A.action = ''; this.toolSlot.rotation.x = this.toolRest; }
      } else if (A.action === 'swing') {  // coup de filet en arc
        const e = Math.min(1, t / 0.45); const arc = Math.sin(e * Math.PI);
        this.armR.rotation.x = -1.2 + arc * 0.3; this.armR.rotation.z = 0.7 - e * 1.4; this.body.rotation.y = 0.6 - e * 1.2; this.toolSlot.rotation.x = this.toolRest + 0.1 + arc * 0.35;
        if (t > 0.55) { A.action = ''; this.toolSlot.rotation.x = this.toolRest; }
      } else if (A.action === 'cast') {
        const e = t < 0.3 ? -2.5 * (t / 0.3) : -2.5 + 1.7 * Math.min(1, (t - 0.3) / 0.15);
        this.armR.rotation.x = e; if (t > 0.5) A.action = 'fish';
      } else if (A.action === 'fish') {
        this.armR.rotation.x = -0.8 + Math.sin(t * 2) * 0.03; this.armL.rotation.x = -0.6;
      } else if (A.action === 'water') {
        const e = Math.min(1, t * 4) * (t > 1.0 ? Math.max(0, 1 - (t - 1.0) * 6) : 1);   // bras tendu devant, arrosoir penché bec vers le sol
        this.armR.rotation.x = -0.75 * e; this.toolSlot.rotation.x = this.toolRest + 1.45 * e + Math.sin(t * 7) * 0.04 * e; this.toolSlot.rotation.z = 0; this.body.rotation.x = 0.08 * e;
        if (t > 1.15) { A.action = ''; this.toolSlot.rotation.set(this.toolRest, 0, 0); }
      } else if (A.action === 'shoot') {
        const e = Math.min(1, t / 0.3); this.armR.rotation.x = this.armL.rotation.x = -2.0; this.armR.rotation.z = 0.2; this.toolSlot.rotation.x = 0.3; this.head.rotation.x = -0.4; this.body.rotation.x = -0.15 * e;
        if (t > 0.6) { A.action = ''; this.toolSlot.rotation.x = this.toolRest; }
      } else if (A.action === 'recoil') {
        const e = Math.sin(Math.min(1, t / 0.35) * Math.PI); this.body.rotation.x = -0.25 * e; this.armR.rotation.x = -0.8; this.armL.rotation.x = -0.6;
        if (t > 0.4) A.action = '';
      } else if (A.action === 'shake') {
        this.armR.rotation.x = this.armL.rotation.x = -2.2 + Math.sin(t * 30) * 0.15; this.body.position.y += 0.02;
        if (t > 0.8) A.action = '';
      } else if (A.action === 'no') {   // « non » de la tête : petits hochements de gauche à droite, bras un peu écartés
        const k = Math.max(0, 1 - t / 0.75); this.head.rotation.y = Math.sin(t * 19) * 0.42 * k; this.armL.rotation.z = -0.35 * k; this.armR.rotation.z = 0.35 * k;
        if (t > 0.75) { A.action = ''; this.head.rotation.y = 0; this.armL.rotation.z = this.armR.rotation.z = 0; }
      } else if (A.action === 'wave') {
        this.armR.rotation.x = -2.6; this.armR.rotation.z = 0.4 + Math.sin(t * 14) * 0.35; this.toolSlot.rotation.x = Math.PI;
        if (t > 1.4) { A.action = ''; this.toolSlot.rotation.x = this.toolRest; }
      } else if (A.action === 'pickup') {
        const e = Math.sin(Math.min(1, t / 0.5) * Math.PI); this.body.rotation.x = 0.5 * e; this.armR.rotation.x = this.armL.rotation.x = -0.9 * e;
        if (t > 0.5) A.action = '';
      } else if (A.action === 'showoff') {   // brandir à deux mains, tout content
        const e = Math.min(1, t / 0.25);
        this.armR.rotation.x = this.armL.rotation.x = -2.8 * e; this.armR.rotation.z = 0.35 * e; this.armL.rotation.z = -0.35 * e;
        this.body.position.y += Math.abs(Math.sin(t * 6)) * 0.03; this.head.rotation.x = -0.15 * e;
        if (this.held) { this.held.rotation.y += dt * 1.5; this.held.position.y = this.HY + 0.62 + Math.sin(t * 5) * 0.02; }
      } else if (A.action === 'pocket') {    // l'objet descend et rentre dans la poche
        const e = Math.min(1, t / 0.45);
        this.armR.rotation.x = -2.8 * (1 - e); this.armL.rotation.x = -2.8 * (1 - e) * 0.6;
        if (this.held) { this.held.scale.setScalar(Math.max(0.001, 1 - e)); this.held.position.set(0.12 * e, this.HY + 0.62 - e * 0.55, 0.12 * e); }
        if (t > 0.5) { this.hold(null); A.action = ''; }
      } else if (A.action === 'climb') {
        const e = Math.min(1, t / 0.9); this.armR.rotation.x = -2.6 + Math.sin(t * 14) * 0.5; this.armL.rotation.x = -2.6 - Math.sin(t * 14) * 0.5; this.legL.rotation.x = Math.sin(t * 14) * 0.6; this.legR.rotation.x = -this.legL.rotation.x;
        if (e >= 1) A.action = '';
      } else if (A.action === 'vault') {
        const e = Math.min(1, t / 0.8); this.armR.rotation.x = this.armL.rotation.x = -1.4; this.body.rotation.x = -0.3 * Math.sin(e * Math.PI); this.legL.rotation.x = -0.6; this.legR.rotation.x = 0.4;
        if (e >= 1) A.action = '';
      } else if (A.action === 'jump') {
        this.body.position.y += Math.sin(Math.min(1, t / 0.5) * Math.PI) * 0.3; this.armL.rotation.z = -1; this.armR.rotation.z = 1;
        if (t > 0.5) A.action = '';
      }
    }
  }
}
