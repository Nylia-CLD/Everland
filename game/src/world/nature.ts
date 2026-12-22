import * as THREE from 'three';
import type { Season } from '../core/data';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { treeGeo, pineGeo, bushGeo, rockGeo, sculptMat, surfacePoint, lodMesh, branchGeo, conchGeo } from './sculpt';
import { model, hasModel } from './models';
import { fleur3d, herbe3d } from './fleurs3d';
import { M, box, cyl, rbox, sph } from './props';
import { objetMesh } from './objets3d';
/** citron dans l'arbre : le vrai modèle (objets3d), à la taille de l'ancienne boule jaune (~27 cm avant le grossissement de l'arbre) */
function lemonOnTree(): THREE.Object3D { const o = objetMesh('citron'); if (!o) return sph(M(0xffd333), 0, 0, 0, 0.102, 0.136, 0.092); const w = new THREE.Group(); const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); o.scale.multiplyScalar(0.27 / Math.max(sz.x, sz.y, sz.z)); o.position.sub(c.multiplyScalar(0.27 / Math.max(sz.x, sz.y, sz.z))); w.add(o); return w; }

// Nature « feutrine » d'après la planche : formes rondes et bosselées, couleurs douces, léger velours sur les bords.
// Tailles calées sur la grille : 1 case = 1 unité ; le perso fait ~1,3 de haut, un arbre ~3,6, un rocher ~0,6.

// ---------- outils ----------
const rng = (seed: number) => { let s = (Math.abs(Math.floor(seed * 1000)) * 2654435761 + 1013904223) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const hash3 = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); const f = (t: number) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi); let r = 0;
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) r += hash3(xi + a, yi + b, zi + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  return r;
}
const cache = new Map<string, any>();
const once = <T>(k: string, f: () => T): T => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const C = (h: number) => new THREE.Color(h);

/** fibres de feutre : un grain très fin presque blanc (multiplié par les couleurs des sommets) */
const fuzzTex = () => once('tex:fuzz', () => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#eeeeee'; x.fillRect(0, 0, 256, 256); const R = rng(9);
  for (let k = 0; k < 5000; k++) { const v = 205 + Math.floor(R() * 50); x.strokeStyle = `rgba(${v},${v},${v},0.7)`; x.lineWidth = 1; const px = R() * 256, py = R() * 256, a = R() * 6.28, l = 2 + R() * 4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
});
/** matière douce : couleurs dans les sommets, grain de feutre, bords éclaircis (effet velours) */
function felt(sheen = 0.35, rough = 1, fuzz = true) {
  return once(`felt:${sheen}:${rough}:${fuzz}`, () => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: rough, vertexColors: true, map: fuzz ? fuzzTex() : null });
    // le velours des bords suit la lumière reçue (plus de lueur « fluorescente » la nuit)
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.4); outgoingLight *= 1.0 + fr * ${(sheen*0.8).toFixed(2)};
      #include <opaque_fragment>`); };
    m.customProgramCacheKey = () => `felt${sheen}${rough}${fuzz}`; return m;
  });
}
/** feuillage façon planche : chaque boule est couverte de petites bosses rondes (relief + creux ombrés calculés au rendu) */
function leafFelt(freq = 7) {
  return once('leafFelt' + freq, () => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, vertexColors: true });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjP; varying vec3 vNM0; varying vec3 vNM1; varying vec3 vNM2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjP = position; vNM0 = normalMatrix[0]; vNM1 = normalMatrix[1]; vNM2 = normalMatrix[2];');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vObjP; varying vec3 vNM0; varying vec3 vNM1; varying vec3 vNM2;
        vec3 vR; float vD2;
        float vor(vec3 p) { vec3 i = floor(p), f = fract(p); float best = -9.0; vD2 = -9.0; vR = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(float(x), float(y), float(z)); vec3 o = fract(sin(vec3(dot(i + g, vec3(127.1, 311.7, 74.7)), dot(i + g, vec3(269.5, 183.3, 246.1)), dot(i + g, vec3(113.5, 271.9, 124.6)))) * 43758.5453); vec3 r = g + o * 0.75 + 0.125 - f; float rad = 0.62 + 0.38 * fract(o.x * 7.31 + o.z * 3.1); float hh = rad * rad - dot(r, r); if (hh > best) { vD2 = best; best = hh; vR = r; } else if (hh > vD2) vD2 = hh; } return best; }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #define FREQ ${freq.toFixed(1)}
        { float hh = vor(vObjP * FREQ); float hs = sqrt(max(hh, 0.02));
          vec3 tilt = mat3(vNM0, vNM1, vNM2) * (-vR); normal = normalize(normal + tilt * min(1.6, 0.45 / hs));   // petite sphère : la surface penche vers son bord
          float crease = smoothstep(0.0, 0.32, hh - vD2);                                                          // pli courbe entre deux bosses
          diffuseColor.rgb *= mix(0.85, 1.0, crease) * mix(0.9, 1.05, smoothstep(0.05, 0.45, hh)); }`)
        .replace('#include <opaque_fragment>', `float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.4); outgoingLight *= 1.0 + fr * 0.25;
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'leafFelt' + freq; return m;
  });
}
const plain = (col: number, r = 0.6) => once('m:p' + col + '_' + r, () => new THREE.MeshStandardMaterial({ color: col, roughness: r }));
/** colore une géométrie sommet par sommet */
function paint(g: THREE.BufferGeometry, f: (p: THREE.Vector3, n: THREE.Vector3) => THREE.Color) {
  if (!g.attributes.normal) g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; const col = new Float32Array(p.count * 3); const v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); w.fromBufferAttribute(n, k); const c = f(v, w); col.set([c.r, c.g, c.b], k * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, s = 1) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.setScalar(s); o.castShadow = true; o.receiveShadow = true; return o; };

// ---------- boule bosselée (feuillage, buisson, mousse) ----------
function lumpy(seed: number, lumps = 9, amp = 0.2, det = 3, flatBottom = 0.45) {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, det); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g); const p = g.attributes.position; const R = rng(seed);
  { const uv = new Float32Array(p.count * 2); for (let k = 0; k < p.count; k++) { uv[k * 2] = Math.atan2(p.getZ(k), p.getX(k)) / 3.1416 + 1; uv[k * 2 + 1] = p.getY(k) * 0.6 + 0.6; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  const L = Array.from({ length: lumps }, () => { const a = R() * Math.PI * 2, b = Math.asin(R() * 1.6 - 0.6); return { d: new THREE.Vector3(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)), s: 0.7 + R() * 0.5 }; });
  const v = new THREE.Vector3();
  for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).normalize(); let bump = 0; for (const l of L) bump = Math.max(bump, Math.pow(Math.max(0, v.dot(l.d)), 5) * l.s);
    const r = 0.82 + bump * amp * 1.4 + (noise3(v.x * 5 + seed, v.y * 5, v.z * 5) - 0.5) * 0.06; v.multiplyScalar(r); if (v.y < -flatBottom) v.y = -flatBottom + (v.y + flatBottom) * 0.35; p.setXYZ(k, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
/** couleur d'un feuillage : sombre dessous, clair dessus, taches d'une 2e couleur, neige l'hiver */
function leafPainter(base: number, light: number, patch?: number, patchAmt = 0.45, snow = false, seed = 0) {
  const b = C(base), l = C(light), pc = patch !== undefined ? C(patch) : null; const white = new THREE.Color(1.1, 1.12, 1.16);
  return (p: THREE.Vector3, n: THREE.Vector3) => { const t = Math.min(1, Math.max(0, (n.y * 0.6 + p.y * 0.35 + 0.45))); const c = b.clone().lerp(l, t * 0.85).multiplyScalar(0.78 + 0.22 * t);
    if (pc) { const q = noise3(p.x * 2.2 + seed, p.y * 2.2, p.z * 2.2) + n.y * 0.25; if (q > 1 - patchAmt) c.lerp(pc, Math.min(1, (q - (1 - patchAmt)) * 6)); }
    if (snow) { const s = n.y + (noise3(p.x * 4 + seed, p.y * 4, p.z * 4) - 0.5) * 0.5; if (s > 0.5) c.lerp(white, Math.min(1, (s - 0.5) * 5)); }
    return c; };
}

// ---------- tronc trapu, évasé, avec racines rondes ----------
function trunk(h: number, seed: number, col = 0xa06a44, slim = 1, hole = false) {
  const g = new THREE.Group(); const R = rng(seed + 1); const bend = (R() - 0.5) * 0.25;
  const pts = [[0.36, 0], [0.3, 0.08], [0.22, 0.25], [0.18, 0.5], [0.16, 0.8], [0.155, 1.0]].map(([r, y]) => new THREE.Vector2(r * slim, y * h));
  const geo = new THREE.LatheGeometry(pts, 14); const p = geo.attributes.position;
  for (let k = 0; k < p.count; k++) { const y = p.getY(k) / h; p.setX(k, p.getX(k) + Math.sin(y * Math.PI) * bend); }
  geo.computeVertexNormals(); const bc = C(col);
  paint(geo, (v, n) => { const a = Math.atan2(v.z, v.x); const stripe = 0.9 + 0.1 * Math.sin(a * 9 + v.y * 2); return bc.clone().multiplyScalar(stripe * (0.85 + 0.15 * Math.min(1, v.y / h + 0.2))); });
  g.add(mesh(geo, felt(0.25)));
  const nR = 3 + Math.floor(R() * 2); for (let k = 0; k < nR; k++) { const a = (k / nR) * Math.PI * 2 + R(); const rg = paint(new THREE.SphereGeometry(1, 12, 8), (_v, n) => bc.clone().multiplyScalar(0.7 + 0.2 * n.y)); const r = mesh(rg, felt(0.25), Math.cos(a) * 0.3 * slim, 0.04, Math.sin(a) * 0.3 * slim); r.scale.set(0.16 * slim, 0.1, 0.13 * slim); r.rotation.y = -a; g.add(r); }
  if (hole) { const hy = h * 0.55; const d = new THREE.Mesh(new THREE.CircleGeometry(0.06, 14), plain(0x2a160c, 1)); d.position.set(Math.sin(0.55 * Math.PI) * bend, hy, 0.162 * slim + 0.005); d.scale.y = 1.3; g.add(d); }
  return g;
}

// ---------- fruits (lisses, avec une petite feuille) ----------
const leafGeo = () => once('g:leaf', () => { const g = new THREE.SphereGeometry(1, 10, 6); g.scale(0.07, 0.016, 0.035); g.translate(0.06, 0, 0); return g; });
function addLeaf(g: THREE.Object3D, x: number, y: number, z: number, ry: number, rz = 0.4, col = 0x5aa848) { const l = new THREE.Mesh(leafGeo(), plain(col, 0.7)); l.position.set(x, y, z); l.rotation.set(0, ry, rz); l.castShadow = true; g.add(l); return l; }
export function fruitMesh(f: string, s = 1): THREE.Object3D {
  if (hasModel('F_' + f)) { const g = model('F_' + f); g.scale.setScalar(s); return g; }
  const g = new THREE.Group(); const stem = plain(0x6a4a2a, 0.9);
  const st = (y: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.013, 0.07, 5), stem); m.position.y = y; g.add(m); addLeaf(g, 0.005, y + 0.02, 0, 0.3, 0.5); };
  const ball = (col: number, r: number, rough: number, sy = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), plain(col, rough)); m.scale.y = sy; g.add(m); return m; };
  if (f === 'pomme') { ball(0xe0323a, 0.13, 0.35, 0.92); st(0.13); }
  else if (f === 'orange') { ball(0xff9428, 0.13, 0.6); st(0.13); }
  else if (f === 'poire') { const pts = [[0, -0.12], [0.1, -0.1], [0.125, -0.03], [0.09, 0.04], [0.06, 0.1], [0.03, 0.14], [0, 0.15]].map(([a, b]) => new THREE.Vector2(a, b)); g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 16), plain(0xd8dc5a, 0.5))); st(0.16); }
  else if (f === 'peche') { const b = new THREE.SphereGeometry(0.135, 18, 14); paint(b, (v) => C(0xffb08a).lerp(C(0xff8a8a), Math.min(1, Math.max(0, v.x * 5 + 0.3)))); g.add(new THREE.Mesh(b, felt(0.2, 0.75, false))); const cr = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.007, 4, 24, Math.PI), plain(0xe8786a, 0.7)); cr.rotation.y = Math.PI / 2; g.add(cr); st(0.13); }
  else if (f === 'cerise') { for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), plain(0xc8142e, 0.3)); b.position.set(sx * 0.06, -0.07, 0); g.add(b); const sm = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.17, 4), stem); sm.position.set(sx * 0.03, 0.03, 0); sm.rotation.z = -sx * 0.4; g.add(sm); } addLeaf(g, 0, 0.11, 0, 0.5, 0.3); }
  else if (f === 'coco') { ball(0x6a4226, 0.14, 0.9, 1.1); }
  else if (f === 'fraise') { const pts = [[0, -0.08], [0.05, -0.04], [0.07, 0.03], [0.05, 0.07], [0, 0.075]].map(([a, b]) => new THREE.Vector2(a, b)); g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 12), plain(0xe8283a, 0.35))); const cap = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.03, 6), plain(0x4aa040, 0.7)); cap.position.y = 0.08; cap.rotation.x = Math.PI; g.add(cap); }
  else if (f === 'framboise') { const m = plain(0xd8305a, 0.5); for (let k = 0; k < 10; k++) { const a = k * 2.4, y = -0.04 + (k / 10) * 0.1; const d = new THREE.Mesh(new THREE.SphereGeometry(0.03, 7, 5), m); d.position.set(Math.cos(a) * 0.035, y, Math.sin(a) * 0.035); g.add(d); } }
  else ball(0xe0323a, 0.12, 0.4);
  g.scale.setScalar(s); g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); return g;
}

// ---------- arbres ----------
type Look = { base: number; light: number; patch?: number; pAmt?: number };
function treeLook(kind: string, se: string, fruit: string | undefined, R: () => number): Look {
  if (se === 'automne' && kind !== 'pine') { const o = [[0xd8682a, 0xf0a040], [0xc8502a, 0xe88a3a], [0xd89a2a, 0xf0c848]][Math.floor(R() * 3)]; return { base: o[0], light: o[1], patch: 0x8aa040, pAmt: 0.12 }; }
  if (kind === 'cherry') return se === 'printemps' ? { base: 0xf0a8bc, light: 0xffd8e2, patch: 0xd8e88a, pAmt: 0.3 } : { base: 0x3e8e42, light: 0x6ab452 };
  if (kind === 'fruit' && fruit === 'peche' && se !== 'hiver') return { base: 0xec9ab2, light: 0xffc8d6, patch: 0x5aa848, pAmt: 0.42 };
  if (kind === 'fruit') return se === 'printemps' ? { base: 0x3e8e42, light: 0x6ab452, patch: 0xfff0f4, pAmt: 0.14 } : { base: 0x23703a, light: 0x3f9448 };
  if (kind === 'birch') return { base: 0x6fb04a, light: 0xb4dc6a };
  if (kind === 'pine') return { base: 0x22683a, light: 0x3f8a48 };
  return se === 'printemps' ? { base: 0x5aac44, light: 0xa6dc68 } : { base: 0x4a9a36, light: 0x8ccc4e };
}
/** kind : round (feuillu), fruit (fruitier), cherry (cerisier), birch (bouleau), pine (sapin), palm (palmier) */
export function natureTree(kind: string, season: Season, seed: number, fruit?: string): THREE.Object3D {
  if (kind !== 'palm') return blenderTree(kind, season as string, seed, fruit) ?? sculptTree(kind, season as string, seed, fruit);
  const se = season as string; const R = rng(seed * 13 + 5);
  if ((kind as string) === 'pine') return pine(se, seed);
  if (kind === 'palm') return palm(seed, fruit === 'coco');
  const g = new THREE.Group(); const birch = kind === 'birch'; const look = treeLook(kind, se, fruit, R); const win = se === 'hiver';
  const th = birch ? 1.4 : kind === 'round' ? 1.0 : 0.85; const cs = birch ? 1 : 1.22;
  if (birch) g.add(birchTrunk(th + 0.5, seed)); else g.add(trunk(th + 0.45, seed, 0xa06a44, kind === 'round' ? 0.85 : 1, R() < 0.35));
  const crown = new THREE.Group(); crown.position.y = th + (birch ? 0.75 : 1.1); crown.scale.setScalar(cs);
  // grappes : une grosse boule au centre, des plus petites autour (forme « chou-fleur » de la planche)
  const lobes: [number, number, number, number][] = birch ? [[0, 0.15, 0, 0.72], [0.32, 0.5, 0.05, 0.5], [-0.28, -0.15, 0.12, 0.55], [0.05, -0.1, -0.35, 0.5]]
    : kind === 'round' ? [[0, 0.25, 0, 0.85], [0.5, -0.1, 0.2, 0.6], [-0.48, -0.05, -0.2, 0.62], [-0.1, -0.25, 0.5, 0.55], [0.15, 0.75, 0.1, 0.5], [0.2, -0.2, -0.5, 0.55]]
    : [[0, 0.1, 0, 0.95], [0.66, -0.12, 0.25, 0.62], [-0.62, -0.05, -0.25, 0.66], [-0.2, 0.62, 0.3, 0.6], [0.3, 0.5, -0.4, 0.58], [0.1, -0.3, 0.62, 0.6], [-0.5, -0.3, 0.45, 0.5]];
  const paintF = leafPainter(look.base, look.light, look.patch, look.pAmt, win, seed);
  lobes.forEach(([x, y, z, s], li) => { const geo = lumpy(seed + x * 17 + z * 11 + y * 5, li ? 8 : 13, li ? 0.24 : 0.27, li ? 2 : 3); geo.scale(s, s * (birch ? 1.15 : 0.95), s); geo.translate(x, y, z); paint(geo, paintF); crown.add(mesh(geo, leafFelt(2.6))); });
  // petites feuilles qui dépassent (pommier de la planche)
  if (kind === 'fruit' && !win && fruit !== 'peche') for (let k = 0; k < 8; k++) { const a = R() * Math.PI * 2, b = (R() - 0.3) * 1.1; const r = 1.05; addLeaf(crown, Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r * 0.9 + 0.1, Math.sin(a) * Math.cos(b) * r, -a, 0.6, 0x6ab452); }
  if (kind === 'cherry' && se === 'printemps') for (let k = 0; k < 10; k++) { const a = R() * Math.PI * 2, b = (R() - 0.2) * 1.2; const fl = blossom(0xffe6ee); fl.position.set(Math.cos(a) * Math.cos(b) * 1.02, Math.sin(b) * 0.95 + 0.1, Math.sin(a) * Math.cos(b) * 1.02); fl.lookAt(fl.position.clone().multiplyScalar(2)); crown.add(fl); }
  g.add(crown);
  const fr = fruit ?? (kind === 'cherry' && se === 'ete' ? 'cerise' : undefined);
  if (fr && !win) { const fg = new THREE.Group(); fg.name = 'fruits'; const n = 6;
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + R() * 0.5, y = -0.35 + (k % 3) * 0.32; const rr = (1.2 - Math.abs(y + 0.1) * 0.3) * cs; const f = fruitMesh(fr, 1.2); f.position.set(Math.cos(a) * rr, crown.position.y + y * cs, Math.sin(a) * rr); f.rotation.y = -a; fg.add(f); }
    g.add(fg); }
  return g;
}
function blossom(col: number) { const g = new THREE.Group(); const pm = plain(col, 0.7); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), pm); p.scale.set(1, 1, 0.35); p.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0); g.add(p); } const c = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), plain(0xf0c040, 0.6)); c.position.z = 0.02; g.add(c); return g; }
const birchTex = () => once('tex:birch2', () => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d')!; const R = rng(21);
  const gr = x.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, '#dcd8ce'); gr.addColorStop(0.5, '#f8f6f0'); gr.addColorStop(1, '#dcd8ce'); x.fillStyle = gr; x.fillRect(0, 0, 128, 256);
  // lenticelles : fins traits horizontaux sombres, par petits groupes
  for (let k = 0; k < 34; k++) { const y = R() * 256, x0 = R() * 128, l = 8 + R() * 22, t = 1.5 + R() * 2.5; x.fillStyle = `rgba(52,46,42,${0.65 + R() * 0.3})`; for (const ox of [0, 128, -128]) { x.beginPath(); x.ellipse(x0 + ox, y, l / 2, t / 2, 0, 0, Math.PI * 2); x.fill(); } }
  // quelques nœuds en losange
  for (let k = 0; k < 3; k++) { const cx = R() * 128, cy = R() * 256; x.fillStyle = 'rgba(40,34,30,0.85)'; x.beginPath(); x.moveTo(cx - 12, cy); x.quadraticCurveTo(cx, cy - 6, cx + 12, cy); x.quadraticCurveTo(cx, cy + 6, cx - 12, cy); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1, 1.5); return t;
});
function birchTrunk(h: number, seed: number) {
  const g = new THREE.Group(); const geo = new THREE.CylinderGeometry(0.09, 0.15, h, 14, 1); geo.translate(0, h / 2, 0);
  const m = once('m:birch2', () => new THREE.MeshStandardMaterial({ map: birchTex(), roughness: 0.9 })); const t = mesh(geo, m); t.rotation.y = seed; g.add(t); return g;
}
function pine(se: string, seed: number) {
  const g = new THREE.Group(); g.add(trunk(0.75, seed, 0x93603c, 0.75));
  const look = treeLook('pine', se, undefined, rng(seed)); const win = se === 'hiver';
  const paintF = leafPainter(look.base, look.light, undefined, 0, win, seed);
  // trois étages ronds et doux qui se chevauchent, le dernier en pointe arrondie
  let y = 0.5; const tiers = [[1.05, 1.25], [0.82, 1.1], [0.6, 1.05]];
  tiers.forEach(([r, h], k) => {
    const top = k === tiers.length - 1;
    const pts = (top ? [[0, h], [r * 0.18, h * 0.93], [r * 0.5, h * 0.6], [r * 0.85, h * 0.25], [r, h * 0.08], [r * 0.92, -0.04], [r * 0.5, -0.07], [0, -0.07]] : [[0, h], [r * 0.3, h * 0.86], [r * 0.62, h * 0.5], [r * 0.9, h * 0.2], [r, h * 0.07], [r * 0.92, -0.04], [r * 0.5, -0.07], [0, -0.07]]).map(([a, b]) => new THREE.Vector2(a, b));
    const geo = new THREE.LatheGeometry(pts.reverse(), 22); const p = geo.attributes.position;
    for (let q = 0; q < p.count; q++) { const a = Math.atan2(p.getZ(q), p.getX(q)); const w = 1 + (noise3(Math.cos(a) * 1.5 + seed + k, p.getY(q) * 2, Math.sin(a) * 1.5) - 0.5) * 0.12; p.setX(q, p.getX(q) * w); p.setZ(q, p.getZ(q) * w); }
    geo.computeVertexNormals(); const y0 = y; paint(geo, (v, n) => paintF(new THREE.Vector3(v.x, v.y - h * 0.4, v.z), n)); geo.translate(0, y0, 0);
    g.add(mesh(geo, felt(0.3))); y += h * 0.62;
  });
  if (se === 'automne' || se === 'hiver') { const fg = new THREE.Group(); fg.name = 'fruits'; for (let k = 0; k < 3; k++) { const c = pineCone(1.1); c.rotation.x = Math.PI; const a = k * 2.1 + seed; c.position.set(Math.cos(a) * 0.95, 0.62 + k * 0.5, Math.sin(a) * 0.95); fg.add(c); } g.add(fg); }
  return g;
}
function palm(seed, coco) {
  const g = new THREE.Group(),
    R = rng(seed),
    lean = 0.35 + R() * 0.25,
    geoT = palmTrunkGeo(Math.abs(Math.floor(seed)) % 3, lean),
    t = new THREE.Mesh(geoT, sculptMat());
  ((t.castShadow = t.receiveShadow = true), g.add(t));
  const top = geoT.userData.top;
  for (let k = 0; k < 13; k++) {
    const f = new THREE.Mesh(frondGeo(k + Math.floor(seed) * 3), frondMat());
    (f.position.copy(top),
      (f.rotation.order = 'YZX'),
      (f.rotation.y = (k / 13) * Math.PI * 2 + R() * 0.14),
      (f.rotation.z = 0.32 - (k % 3) * 0.235),
      f.scale.setScalar(0.9 + (k % 3) * 0.079),
      (f.castShadow = true),
      g.add(f));
  }
  if (coco) {
    const fg = new THREE.Group();
    fg.name = 'fruits';
    for (let k = 0; k < 3; k++) {
      const c = fruitMesh('coco', 2.12);
      (c.position.set(top.x + Math.cos(k * 2.1) * 0.35, top.y - 0.35, top.z + Math.sin(k * 2.1) * 0.29 + 0.17), fg.add(c));
    }
    g.add(fg);
  }
  return g;
}

// ---------- buissons (avec ou sans baies) ----------
export function natureBush(seed: number, berry?: 'fraise' | 'framboise', ripe = true, col = 0x4f9e3a) {
  { const nm = berry ? 'BUB_' + (Math.abs(Math.floor(seed)) % 2) : 'BU_' + (Math.abs(Math.floor(seed)) % 4); if (hasModel(nm)) { const g = model(nm); const anchors: THREE.Object3D[] = [];
      const tc = new THREE.Color(col).multiplyScalar(1.3);   // les feuilles sont cuites en gris (ombrage) : la teinte donne le vert
      g.traverse((o: any) => { if (/^bp\d/.test(o.name)) anchors.push(o); if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (/leaves/.test(o.name)) { o.material = o.material.clone(); o.material.color.copy(tc); } } });
      if (berry && ripe && hasModel('F_' + berry)) { g.updateMatrixWorld(true); const fg = new THREE.Group(); fg.name = 'fruits'; for (const a of anchors) { const f = model('F_' + berry); f.position.copy(a.getWorldPosition(new THREE.Vector3())); f.scale.setScalar(0.7); fg.add(f); } g.add(fg); }
      g.scale.setScalar(0.8 + (Math.abs(seed * 7.3) % 1) * 0.1); g.rotation.y = seed; return g; } }
  { const nm = (berry ? 'BB_' : 'B_') + (Math.abs(Math.floor(seed)) % 2); if (hasModel(nm)) { const g = model(nm); const anchors: THREE.Object3D[] = [];
      g.traverse((o: any) => { if (/^bp\d/.test(o.name)) anchors.push(o); if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.name.startsWith('leaves') || o.parent?.name?.startsWith('leaves')) o.material = tinted(o.material, col); } });
      if (berry && ripe && hasModel('F_' + berry)) { g.updateMatrixWorld(true); const fg = new THREE.Group(); fg.name = 'fruits'; for (const a of anchors) { const f = model('F_' + berry); f.position.copy(a.getWorldPosition(new THREE.Vector3())); f.position.y -= 0.04; f.scale.setScalar(0.85); f.rotation.y = Math.random() * 6; fg.add(f); } g.add(fg); }
      g.rotation.y = seed; return g; } }
  { const g = new THREE.Group(); const R = rng(seed + 3); const bv = Math.abs(Math.floor(seed)) % 3; const m = lodMesh(bushGeo(bv, col), bushGeo(bv, col, 1), 18); g.add(m);
    if (berry && ripe) { const fg = new THREE.Group(); fg.name = 'fruits'; const bm = plain(berry === 'fraise' ? 0xe0242e : 0xc8285a, 0.35); const crown = (bushGeo as any); void crown;
      const bf = bushGeo(bv, col).userData.f; for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + R() * 0.3, b = (k % 3) * 0.4 - 0.1; const p = surfacePoint(bf, 0, 0.28, 0, Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)); const d = new THREE.Mesh(new THREE.SphereGeometry(berry === 'fraise' ? 0.05 : 0.045, 12, 10), bm); d.position.copy(p).add(new THREE.Vector3(0, -0.005, 0)); d.castShadow = true; fg.add(d); }
      g.add(fg); }
    return g; }
  const g = new THREE.Group(); const R = rng(seed + 3); const pf = leafPainter(col, new THREE.Color(col).offsetHSL(0.02, 0, 0.16).getHex(), undefined, 0, false, seed);
  for (const [x, y, z, s] of [[0, 0.3, 0, 0.36], [0.24, 0.22, 0.08, 0.27], [-0.22, 0.22, -0.06, 0.28], [0.04, 0.22, -0.24, 0.26], [-0.06, 0.2, 0.24, 0.25]] as const) { const geo = lumpy(seed + x * 50 + z * 9, 8, 0.24, 2); geo.scale(s, s * 0.88, s); geo.translate(x, y, z); paint(geo, pf); g.add(mesh(geo, leafFelt(4.5))); }
  if (berry && ripe) { const fg = new THREE.Group(); fg.name = 'fruits'; const bm = plain(berry === 'fraise' ? 0xe0242e : 0xc8285a, 0.35);
    for (let k = 0; k < 14; k++) { const a = R() * Math.PI * 2, b = R() * 1.1 - 0.15; const r = 0.4; const d = new THREE.Mesh(new THREE.SphereGeometry(berry === 'fraise' ? 0.045 : 0.04, 8, 6), bm); d.position.set(Math.cos(a) * Math.cos(b) * r, 0.24 + Math.sin(b) * 0.3, Math.sin(a) * Math.cos(b) * r); fg.add(d); }
    g.add(fg); }
  return g;
}
export function berryBush(kind: 'fraise' | 'framboise', seed: number, ripe = true) { return natureBush(seed, kind, ripe, kind === 'fraise' ? 0x4f9e3a : 0x468e3a); }

// ---------- fleurs : touffe de feuilles + 3 fleurs à 5 pétales ----------
const FLOWER_MIX = [0xfff07a, 0xff9ac0, 0x8ab8f0, 0xffffff];
const FL_K = 1.22;   // taille des touffes : les corolles se lisent à la caméra du jeu
const SPECIES8 = ['tulipe', 'rose', 'cosmos', 'pensee', 'anemone', 'lys', 'jacinthe', 'chrysantheme'];
export function flowerClump(color: number, seed: number, species?: string) {
  if (!(window as any).__vieillesFleurs) { const g = new THREE.Group(); const f = fleur3d(color, seed, species ?? SPECIES8[Math.abs(Math.floor(seed)) % 8]); f.scale.setScalar(FL_K); g.add(f); return g; }
  { const sp = species ?? SPECIES8[Math.abs(Math.floor(seed)) % 8]; const nm = 'FL2_' + sp;
    if (hasModel(nm)) { const g = model(nm); g.traverse((o: any) => { if (o.isMesh && (o.name.startsWith('petals') || o.parent?.name?.startsWith('petals'))) o.material = tinted(o.material, color); }); g.scale.setScalar(1.6); g.rotation.y = (seed % 3 - 1) * 0.5; return g; } }
  { const nm = 'FL_' + ['tulipe', 'cosmos', 'marguerite'][Math.abs(Math.floor(seed)) % 3]; if (hasModel(nm)) { const g = model(nm); g.traverse((o: any) => { if (o.isMesh && (o.name.startsWith('petals') || o.parent?.name?.startsWith('petals'))) o.material = tinted(o.material, color); }); g.scale.setScalar(1.35); g.rotation.y = seed; return g; } }
  const g = new THREE.Group(); const R = rng(seed + 41); const lm = plain(0x4e9e3e, 0.7);
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + R() * 0.4; const l = new THREE.Mesh(once("g:fl", () => new THREE.SphereGeometry(1, 6, 4)), lm); l.scale.set(0.13, 0.03, 0.06); l.position.set(Math.cos(a) * 0.12, 0.04, Math.sin(a) * 0.12); l.rotation.set(0, -a, 0.25); l.castShadow = true; g.add(l); }
  const second = FLOWER_MIX[Math.floor(R() * FLOWER_MIX.length)];
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + R(); const f = flowerHead(k === 2 ? second : color); f.position.set(Math.cos(a) * 0.1, 0.16 + R() * 0.08, Math.sin(a) * 0.1); f.rotation.set(-1.25 + (R() - 0.5) * 0.4, a, 0); g.add(f);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, f.position.y, 4), lm); st.position.set(f.position.x, f.position.y / 2, f.position.z); g.add(st); }
  return g;
}
function flowerHead(col: number) { const g = new THREE.Group(); const pm = plain(col, 0.55); for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; const p = new THREE.Mesh(once("g:pet", () => new THREE.SphereGeometry(0.05, 6, 4)), pm); p.scale.set(1, 0.75, 0.3); p.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0); p.rotation.z = a; p.castShadow = true; g.add(p); } const c = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), plain(col === 0xfff07a ? 0xf09a2a : 0xf8d040, 0.5)); c.position.z = 0.015; g.add(c); return g; }

// ---------- rochers ----------
/** variante : 'boulder' (clair, taches de mousse), 'moss' (sombre, mousse épaisse), 'shore' (grès de plage) */
let granitIle: any; // cache du granit (ajout HTML)
export function natureRock(seed, variant) {
  if (!granitIle) {
    const [data, idx] = [
        [
          -0.0042, -0.0451, 0.011, 0.2198, 0.2314, 0.2464, -0.0096, -0.0418, -0.0479, 0.23, 0.2421, 0.2578, -0.009, -0.0417, -0.078, 0.1535, 0.1616, 0.1721,
          -0.0055, -0.0416, -0.1806, 0.1885, 0.1985, 0.2114, -0.0104, -0.0428, -0.2097, 0.1938, 0.204, 0.2173, 0.0076, -0.0381, -0.2944, 0.2312, 0.2434, 0.2592,
          -0.0012, -0.0396, -0.3125, 0.2071, 0.218, 0.2321, 0.0053, -0.0406, -0.3323, 0.1925, 0.2026, 0.2158, -0.0112, -0.0304, -0.3548, 0.2788, 0.2934, 0.3125,
          -0.0102, -0.0079, -0.3628, 0.2427, 0.2555, 0.2721, -0.0043, 0.5269, -0.004, 0.2582, 0.2718, 0.2895, -0.01, 0.535, -0.0537, 0.3067, 0.3229, 0.3439,
          0.0025, 0.527, -0.1239, 0.3099, 0.3263, 0.3475, -0.0145, 0.5289, -0.1418, 0.203, 0.2136, 0.2275, -0.0086, 0.4138, -0.2952, 0.2008, 0.2114, 0.2251,
          -0.0091, 0.5209, -0.2174, 0.2355, 0.2479, 0.2641, -0.0085, 0.5124, -0.2283, 0.2963, 0.3119, 0.3322, 0.0005, 0.478, -0.2512, 0.2574, 0.2709, 0.2885,
          0.0107, 0.0476, -0.373, 0.2559, 0.2694, 0.2869, -0.006, 0.0716, -0.3704, 0.2718, 0.2861, 0.3047, -0.0099, 0.1209, -0.3785, 0.2108, 0.2218, 0.2363,
          -0.0189, 0.3028, -0.346, 0.2201, 0.2317, 0.2467, 0.0079, 0.2191, -0.3783, 0.2308, 0.2429, 0.2587, 0.0285, 0.286, -0.3599, 0.1793, 0.1887, 0.201,
          -0.0171, 0.1887, -0.3733, 0.1349, 0.142, 0.1512, -0.0087, 0.348, -0.3248, 0.1446, 0.1522, 0.1621, -0.0094, 0.3256, -0.3389, 0.1926, 0.2028, 0.2159,
          0.0582, -0.0438, 0.0157, 0.234, 0.2463, 0.2623, 0.0844, -0.0392, 0.0066, 0.2089, 0.2199, 0.2342, 0.1041, -0.0391, 0.0095, 0.2329, 0.2451, 0.261,
          0.1252, -0.0381, -0.0042, 0.171, 0.18, 0.1917, 0.229, -0.0376, 0.0128, 0.1655, 0.1742, 0.1855, 0.2602, -0.037, 0.0097, 0.1655, 0.1742, 0.1855, 0.3662,
          -0.0413, -0.0026, 0.181, 0.1905, 0.2029, 0.4093, -0.0405, 0.0096, 0.1691, 0.178, 0.1896, 0.4231, -0.0375, 0.009, 0.1293, 0.1361, 0.1449, 0.4308,
          -0.0314, -0.0052, 0.1301, 0.137, 0.1459, 0.0466, 0.5117, -0.009, 0.23, 0.2421, 0.2578, 0.1367, 0.4835, 0.0085, 0.2689, 0.2831, 0.3015, 0.1182, 0.4944,
          0.009, 0.2765, 0.291, 0.3099, 0.2367, 0.4239, 0.0115, 0.232, 0.2443, 0.2601, 0.2617, 0.413, -0.0082, 0.3229, 0.3399, 0.3619, 0.2993, 0.3893, 0.0044,
          0.2448, 0.2577, 0.2744, 0.1609, 0.4646, 0.0115, 0.2464, 0.2593, 0.2762, 0.1839, 0.4549, 0.0034, 0.3294, 0.3467, 0.3693, 0.4443, 0.0181, -0.0061,
          0.1775, 0.1869, 0.199, 0.4532, 0.2411, 0.0136, 0.1919, 0.202, 0.2151, 0.4482, 0.2545, -0.0092, 0.2113, 0.2224, 0.2369, 0.3316, 0.3745, 0.0045, 0.2561,
          0.2696, 0.2871, 0.3587, 0.3563, -0.0077, 0.2668, 0.2808, 0.2991, 0.3771, 0.3332, -0.0033, 0.2147, 0.226, 0.2407, 0.3933, 0.3199, -0.0041, 0.3081,
          0.3243, 0.3453, 0.4454, 0.0199, 0.011, 0.1889, 0.1989, 0.2118, 0.4527, 0.0521, 0.0178, 0.213, 0.2242, 0.2388, 0.4589, 0.0874, 0.0108, 0.2711, 0.2854,
          0.304, 0.476, 0.1439, -0.002, 0.239, 0.2516, 0.268, 0.4682, 0.1987, 0.0058, 0.3166, 0.3333, 0.355, 0.4615, 0.2146, 0.0064, 0.3381, 0.3559, 0.379,
          0.0211, -0.0454, -0.0257, 0.2311, 0.2432, 0.259, 0.0294, -0.0422, -0.049, 0.2057, 0.2165, 0.2306, 0.0118, -0.0436, -0.0939, 0.137, 0.1442, 0.1536,
          0.0246, -0.0437, -0.1423, 0.2017, 0.2124, 0.2262, 0.034, -0.0446, -0.0007, 0.2417, 0.2544, 0.271, 0.0287, -0.0413, -0.0669, 0.1629, 0.1714, 0.1826,
          0.029, -0.0444, -0.0871, 0.1307, 0.1376, 0.1466, 0.0271, -0.0431, -0.1231, 0.181, 0.1905, 0.2029, 0.0483, -0.0398, -0.0338, 0.2076, 0.2186, 0.2328,
          0.0615, -0.0389, -0.0575, 0.1492, 0.157, 0.1672, 0.0456, -0.0428, -0.0894, 0.1605, 0.1689, 0.1799, 0.0652, -0.0398, -0.1231, 0.2313, 0.2434, 0.2593,
          0.0671, -0.0419, -0.0096, 0.2128, 0.224, 0.2385, 0.0867, -0.0374, -0.0348, 0.1593, 0.1677, 0.1786, 0.0787, -0.0361, -0.0893, 0.1481, 0.1559, 0.1661,
          0.0833, -0.034, -0.0648, 0.1103, 0.1161, 0.1237, 0.0843, -0.0378, -0.1292, 0.2216, 0.2333, 0.2485, 0.1015, -0.0389, -0.0157, 0.1955, 0.2057, 0.2191,
          0.1163, -0.0336, -0.0418, 0.16, 0.1684, 0.1793, 0.112, -0.0322, -0.0646, 0.1449, 0.1525, 0.1624, 0.1014, -0.034, -0.0871, 0.1356, 0.1428, 0.152,
          0.1087, -0.0367, -0.1191, 0.11, 0.1158, 0.1234, 0.1286, -0.0422, -0.1561, 0.1325, 0.1395, 0.1485, 0.1567, -0.0378, -0.0147, 0.1632, 0.1718, 0.183,
          0.1395, -0.036, -0.0265, 0.1314, 0.1383, 0.1473, 0.1481, -0.035, -0.0635, 0.1358, 0.143, 0.1523, 0.141, -0.0376, -0.0846, 0.1493, 0.1572, 0.1674,
          0.1582, -0.039, -0.1061, 0.1498, 0.1577, 0.1679, 0.1583, -0.0406, -0.1325, 0.1144, 0.1204, 0.1282, 0.0074, -0.041, -0.1995, 0.2388, 0.2513, 0.2677,
          0.0089, -0.0375, -0.2632, 0.2454, 0.2583, 0.2751, 0.0401, -0.0426, -0.1501, 0.2243, 0.2361, 0.2515, 0.0259, -0.0402, -0.1938, 0.2413, 0.254, 0.2705,
          0.0302, -0.0392, -0.2196, 0.2367, 0.2492, 0.2654, 0.0467, -0.0363, -0.2623, 0.2359, 0.2483, 0.2644, 0.0443, -0.0372, -0.2883, 0.2492, 0.2623, 0.2793,
          0.0596, -0.0434, -0.1804, 0.1955, 0.2058, 0.2192, 0.0475, -0.0399, -0.1994, 0.1813, 0.1908, 0.2033, 0.0591, -0.0396, -0.2345, 0.2223, 0.234, 0.2492,
          0.0863, -0.0399, -0.1638, 0.2112, 0.2223, 0.2367, 0.0784, -0.0427, -0.2036, 0.1862, 0.196, 0.2087, 0.0659, -0.038, -0.2542, 0.2087, 0.2197, 0.234,
          0.0856, -0.0397, -0.3046, 0.3059, 0.322, 0.3429, 0.0864, -0.0424, -0.1823, 0.222, 0.2337, 0.2488, 0.0872, -0.0432, -0.2379, 0.2071, 0.218, 0.2322,
          0.0872, -0.0404, -0.2586, 0.238, 0.2506, 0.2669, 0.124, -0.0456, -0.183, 0.1963, 0.2066, 0.22, 0.1346, -0.0442, -0.2508, 0.1854, 0.1952, 0.2079,
          0.1274, -0.0465, -0.2044, 0.1775, 0.1869, 0.199, 0.1321, -0.0431, -0.2649, 0.1832, 0.1928, 0.2053, 0.1222, -0.0422, -0.3099, 0.2562, 0.2697, 0.2872,
          0.1586, -0.0427, -0.18, 0.1676, 0.1765, 0.1879, 0.1616, -0.0454, -0.2074, 0.1452, 0.1529, 0.1628, 0.1685, -0.044, -0.2323, 0.1524, 0.1605, 0.1709,
          0.0138, -0.0399, -0.3535, 0.2104, 0.2214, 0.2358, 0.0202, -0.0363, -0.361, 0.2386, 0.2512, 0.2675, 0.0112, -0.0274, -0.3631, 0.2397, 0.2523, 0.2687,
          0.0105, -0.0099, -0.3664, 0.2296, 0.2417, 0.2574, 0.0378, -0.0404, -0.3143, 0.2523, 0.2656, 0.2829, 0.0335, -0.0413, -0.3375, 0.2307, 0.2428, 0.2586,
          0.0399, -0.0259, -0.3663, 0.2644, 0.2783, 0.2964, 0.0547, 0.0093, -0.3718, 0.1458, 0.1534, 0.1634, 0.092, -0.0392, -0.3501, 0.2643, 0.2783, 0.2963,
          0.092, -0.0353, -0.3606, 0.2582, 0.2718, 0.2894, 0.0806, -0.0243, -0.366, 0.2661, 0.2801, 0.2983, 0.0786, -0.0026, -0.3695, 0.2166, 0.228, 0.2428,
          0.103, 0.0129, -0.3736, 0.259, 0.2727, 0.2904, 0.1134, -0.0397, -0.3335, 0.2864, 0.3014, 0.321, 0.1111, -0.0259, -0.3718, 0.2656, 0.2796, 0.2978,
          0.1188, -0.0157, -0.3766, 0.2176, 0.2291, 0.244, 0.1238, -0.0393, -0.3498, 0.3063, 0.3224, 0.3433, 0.1239, -0.0357, -0.3637, 0.2834, 0.2984, 0.3177,
          0.1482, -0.0409, -0.3181, 0.2303, 0.2424, 0.2582, 0.1438, -0.0381, -0.3667, 0.2559, 0.2694, 0.2869, 0.1437, -0.0308, -0.3752, 0.2716, 0.2859, 0.3044,
          0.1469, -0.0217, -0.3793, 0.2011, 0.2117, 0.2255, 0.1637, -0.035, -0.0554, 0.1472, 0.1549, 0.165, 0.1675, -0.0355, -0.082, 0.1316, 0.1385, 0.1475,
          0.1621, -0.0409, -0.124, 0.1049, 0.1105, 0.1176, 0.1794, -0.0386, -0.0094, 0.1931, 0.2032, 0.2164, 0.1913, -0.0354, -0.0321, 0.1845, 0.1942, 0.2069,
          0.1776, -0.0364, -0.0654, 0.1051, 0.1106, 0.1178, 0.2051, -0.0393, -0.1227, 0.1378, 0.1451, 0.1545, 0.1953, -0.0383, -0.1415, 0.1632, 0.1718, 0.1829,
          0.2154, -0.0374, -0.0122, 0.1544, 0.1625, 0.1731, 0.1898, -0.0368, -0.0915, 0.1367, 0.1439, 0.1532, 0.2149, -0.0364, -0.0294, 0.1054, 0.111, 0.1182,
          0.2167, -0.0383, -0.0698, 0.0856, 0.0901, 0.0959, 0.2217, -0.0391, -0.0966, 0.0993, 0.1046, 0.1114, 0.2294, -0.0376, -0.1517, 0.1539, 0.162, 0.1726,
          0.2434, -0.0376, -0.0492, 0.1521, 0.1601, 0.1706, 0.2753, -0.042, -0.106, 0.1424, 0.1499, 0.1596, 0.2611, -0.0376, -0.0098, 0.1741, 0.1833, 0.1952,
          0.2933, -0.0403, -0.0658, 0.1523, 0.1603, 0.1707, 0.2767, -0.0411, -0.1458, 0.1146, 0.1207, 0.1285, 0.2934, -0.0407, -0.0877, 0.1784, 0.1878, 0.2,
          0.3084, -0.0379, -0.0299, 0.1847, 0.1944, 0.207, 0.1792, -0.0397, -0.2587, 0.1612, 0.1697, 0.1808, 0.1561, -0.042, -0.2904, 0.1561, 0.1643, 0.175,
          0.1872, -0.0401, -0.1733, 0.1592, 0.1675, 0.1784, 0.1829, -0.0419, -0.2022, 0.1584, 0.1668, 0.1776, 0.1952, -0.0401, -0.2418, 0.1768, 0.1861, 0.1982,
          0.1961, -0.0393, -0.3003, 0.231, 0.2432, 0.259, 0.2125, -0.0383, -0.2316, 0.1703, 0.1793, 0.1909, 0.2144, -0.0401, -0.1987, 0.1163, 0.1224, 0.1303,
          0.2203, -0.037, -0.2524, 0.2057, 0.2165, 0.2306, 0.2206, -0.0366, -0.3044, 0.2533, 0.2667, 0.284, 0.2538, -0.0402, -0.2113, 0.1767, 0.186, 0.1981,
          0.2676, -0.0401, -0.1688, 0.1359, 0.1431, 0.1524, 0.2553, -0.0381, -0.2576, 0.2502, 0.2634, 0.2805, 0.2669, -0.0367, -0.2765, 0.2454, 0.2583, 0.2751,
          0.2796, -0.0409, -0.218, 0.2403, 0.2529, 0.2693, 0.2756, -0.0402, -0.2565, 0.2218, 0.2334, 0.2486, 0.267, -0.0318, -0.2911, 0.2691, 0.2833, 0.3017,
          0.2774, -0.0213, -0.2927, 0.2373, 0.2498, 0.266, 0.2777, -0.0086, -0.2996, 0.2558, 0.2693, 0.2868, 0.297, -0.0394, -0.1834, 0.1701, 0.1791, 0.1907,
          0.2983, -0.0411, -0.2237, 0.2049, 0.2157, 0.2297, 0.2942, -0.0394, -0.256, 0.1659, 0.1746, 0.1859, 0.2848, -0.0328, -0.2787, 0.2221, 0.2338, 0.249,
          0.3033, -0.0232, -0.2708, 0.1888, 0.1987, 0.2116, 0.2999, -0.0059, -0.2826, 0.2287, 0.2407, 0.2564, 0.145, -0.0416, -0.3525, 0.2629, 0.2767, 0.2947,
          0.1706, -0.0399, -0.3527, 0.2588, 0.2725, 0.2902, 0.1621, -0.0379, -0.3661, 0.2482, 0.2612, 0.2782, 0.1622, -0.0313, -0.3757, 0.2631, 0.277, 0.295,
          0.1613, -0.0221, -0.38, 0.1892, 0.1992, 0.2121, 0.1933, -0.0393, -0.3315, 0.2553, 0.2687, 0.2862, 0.1885, -0.0342, -0.3578, 0.2603, 0.274, 0.2918,
          0.1907, -0.0247, -0.3639, 0.2335, 0.2458, 0.2618, 0.1716, -0.0177, -0.3776, 0.175, 0.1842, 0.1961, 0.2075, -0.0346, -0.3426, 0.2401, 0.2527, 0.2692,
          0.2071, -0.0236, -0.3519, 0.2223, 0.234, 0.2492, 0.2061, 0.0018, -0.36, 0.2534, 0.2667, 0.284, 0.2284, -0.0344, -0.3218, 0.2558, 0.2693, 0.2868,
          0.2326, -0.0256, -0.3274, 0.2327, 0.245, 0.2609, 0.2413, -0.0301, -0.3173, 0.2421, 0.2548, 0.2714, 0.2348, -0.0022, -0.3314, 0.2093, 0.2203, 0.2346,
          0.2318, 0.0275, -0.3389, 0.2616, 0.2753, 0.2932, 0.2509, -0.0329, -0.3027, 0.2684, 0.2826, 0.3009, 0.2579, -0.0215, -0.3098, 0.2468, 0.2598, 0.2767,
          0.2617, -0.0073, -0.3144, 0.2707, 0.285, 0.3035, 0.3181, -0.0403, -0.0718, 0.1517, 0.1597, 0.17, 0.3109, -0.0403, -0.1263, 0.1824, 0.192, 0.2044,
          0.3258, -0.0371, -0.1619, 0.1395, 0.1468, 0.1563, 0.35, -0.0414, -0.0536, 0.1859, 0.1957, 0.2084, 0.3337, -0.0394, -0.0979, 0.1432, 0.1507, 0.1605,
          0.3496, -0.0372, -0.1442, 0.1581, 0.1664, 0.1772, 0.3713, -0.041, -0.0275, 0.1875, 0.1973, 0.2102, 0.3674, -0.0398, -0.0873, 0.1645, 0.1732, 0.1845,
          0.3806, -0.0398, -0.1107, 0.1582, 0.1665, 0.1774, 0.3825, -0.0412, -0.0555, 0.1522, 0.1602, 0.1706, 0.3678, -0.0375, -0.1743, 0.2119, 0.2231, 0.2376,
          0.409, -0.04, -0.0239, 0.1748, 0.184, 0.196, 0.3955, -0.0417, -0.0904, 0.1646, 0.1733, 0.1845, 0.4103, -0.0409, -0.0479, 0.1572, 0.1654, 0.1762,
          0.4129, -0.0406, -0.0914, 0.1484, 0.1562, 0.1664, 0.4076, -0.0381, -0.1299, 0.1865, 0.1963, 0.2091, 0.4241, -0.0358, -0.029, 0.1697, 0.1786, 0.1902,
          0.4254, -0.0378, -0.0501, 0.1255, 0.1321, 0.1407, 0.434, -0.0333, -0.0492, 0.1268, 0.1334, 0.1421, 0.4351, -0.0331, -0.0901, 0.136, 0.1432, 0.1525,
          0.4258, -0.0388, -0.0917, 0.1378, 0.145, 0.1544, 0.4325, -0.0267, -0.1424, 0.208, 0.2189, 0.2331, 0.421, -0.0347, -0.1435, 0.2125, 0.2237, 0.2383,
          0.4356, -0.0096, -0.1546, 0.2412, 0.2538, 0.2703, 0.4357, -0.0219, -0.0128, 0.1107, 0.1165, 0.1241, 0.4407, -0.0063, -0.0105, 0.1351, 0.1422, 0.1515,
          0.431, -0.0312, -0.0248, 0.1456, 0.1533, 0.1633, 0.4372, -0.0252, -0.0453, 0.1171, 0.1232, 0.1312, 0.44, -0.0071, -0.0471, 0.1356, 0.1427, 0.152,
          0.447, 0.0025, -0.0788, 0.1831, 0.1928, 0.2053, 0.4405, -0.0219, -0.0889, 0.1429, 0.1504, 0.1601, 0.4379, -0.0193, -0.1315, 0.2088, 0.2198, 0.2341,
          0.3277, -0.0383, -0.2182, 0.164, 0.1726, 0.1838, 0.3293, -0.0351, -0.2364, 0.1386, 0.1459, 0.1553, 0.3128, -0.0344, -0.2538, 0.2144, 0.2256, 0.2403,
          0.3171, -0.0261, -0.2568, 0.1951, 0.2054, 0.2188, 0.3366, -0.0374, -0.1873, 0.1938, 0.204, 0.2173, 0.3293, -0.0258, -0.2452, 0.1586, 0.1669, 0.1778,
          0.3223, -0.0326, -0.2462, 0.1885, 0.1984, 0.2113, 0.3248, -0.0046, -0.2557, 0.1784, 0.1878, 0.2, 0.3583, -0.0359, -0.2004, 0.2142, 0.2254, 0.2401,
          0.3525, -0.0323, -0.2239, 0.1599, 0.1683, 0.1792, 0.3532, -0.0048, -0.2355, 0.1948, 0.205, 0.2183, 0.3655, -0.032, -0.2116, 0.1771, 0.1864, 0.1985,
          0.3681, -0.0208, -0.2187, 0.1762, 0.1855, 0.1975, 0.4004, -0.0363, -0.1685, 0.2025, 0.2132, 0.227, 0.3951, -0.0233, -0.2005, 0.1791, 0.1885, 0.2008,
          0.3982, -0.0342, -0.1865, 0.1854, 0.1952, 0.2079, 0.4211, 0.0081, -0.1894, 0.1722, 0.1813, 0.1931, 0.4059, -0.0096, -0.1973, 0.1835, 0.1932, 0.2057,
          0.416, -0.0257, -0.1759, 0.198, 0.2084, 0.2219, 0.4141, -0.0331, -0.1709, 0.173, 0.1821, 0.1939, 0.4287, 0.0081, -0.1797, 0.1714, 0.1804, 0.1921,
          0.4364, 0.0081, -0.1666, 0.199, 0.2094, 0.2231, 0.015, 0.5234, -0.0087, 0.2481, 0.2611, 0.2781, 0.0019, 0.5313, -0.0319, 0.2293, 0.2414, 0.2571, 0.01,
          0.5287, -0.0459, 0.2251, 0.237, 0.2524, 0.0129, 0.5226, -0.0801, 0.33, 0.3474, 0.37, -0.0084, 0.5307, -0.085, 0.3804, 0.4005, 0.4265, 0.0176, 0.523,
          -0.1019, 0.3566, 0.3754, 0.3998, 0.0415, 0.5197, -0.08, 0.3066, 0.3227, 0.3437, 0.0214, 0.5242, -0.135, 0.2506, 0.2638, 0.2809, 0.051, 0.5118,
          -0.0282, 0.312, 0.3285, 0.3498, 0.0418, 0.5186, -0.0515, 0.2848, 0.2998, 0.3193, 0.0438, 0.5178, -0.109, 0.287, 0.3021, 0.3217, 0.0446, 0.5181,
          -0.1544, 0.2556, 0.269, 0.2865, 0.0713, 0.5081, -0.0076, 0.3284, 0.3456, 0.3681, 0.0785, 0.5073, -0.0228, 0.3492, 0.3675, 0.3914, 0.0666, 0.5123,
          -0.0524, 0.3295, 0.3468, 0.3693, 0.0758, 0.5155, -0.0879, 0.4034, 0.4246, 0.4522, 0.0805, 0.5124, -0.1236, 0.319, 0.3358, 0.3576, 0.0905, 0.503,
          -0.0077, 0.2843, 0.2993, 0.3188, 0.0841, 0.5092, -0.047, 0.4235, 0.4458, 0.4748, 0.0789, 0.5114, -0.0674, 0.3754, 0.3951, 0.4208, 0.1001, 0.5093,
          -0.0927, 0.3195, 0.3363, 0.3582, 0.0828, 0.5144, -0.1435, 0.324, 0.341, 0.3632, 0.1071, 0.4981, -0.0305, 0.2944, 0.3099, 0.33, 0.1163, 0.4985, -0.053,
          0.3264, 0.3436, 0.3659, 0.1071, 0.5078, -0.1039, 0.2652, 0.2792, 0.2973, 0.0987, 0.5089, -0.1254, 0.3339, 0.3515, 0.3744, 0.097, 0.51, -0.142, 0.3466,
          0.3648, 0.3885, 0.1208, 0.4909, -0.0109, 0.3257, 0.3428, 0.3651, 0.1237, 0.5014, -0.0813, 0.3254, 0.3425, 0.3648, 0.1403, 0.4901, -0.1422, 0.3571,
          0.3759, 0.4004, 0.1394, 0.4809, -0.0096, 0.3046, 0.3207, 0.3415, 0.1412, 0.4853, -0.0431, 0.2953, 0.3108, 0.331, 0.1442, 0.486, -0.0505, 0.3342,
          0.3517, 0.3746, 0.1445, 0.4922, -0.0871, 0.324, 0.3411, 0.3632, 0.1503, 0.4889, -0.123, 0.319, 0.3357, 0.3576, 0.0063, 0.4157, -0.2948, 0.266, 0.28,
          0.2982, 0.0257, 0.4373, -0.2773, 0.2741, 0.2885, 0.3072, 0.0313, 0.3988, -0.3034, 0.2579, 0.2715, 0.2891, 0.0493, 0.4369, -0.2808, 0.3071, 0.3232,
          0.3443, 0.0701, 0.4043, -0.3051, 0.2511, 0.2644, 0.2815, 0.0671, 0.433, -0.2851, 0.3186, 0.3354, 0.3572, 0.087, 0.4603, -0.2583, 0.3232, 0.3403,
          0.3624, 0.0944, 0.4372, -0.2755, 0.2782, 0.2928, 0.3118, 0.087, 0.4102, -0.2995, 0.2603, 0.274, 0.2918, 0.1052, 0.4471, -0.2656, 0.3532, 0.3717,
          0.3959, 0.1227, 0.4349, -0.2648, 0.2964, 0.312, 0.3323, 0.1, 0.4195, -0.2885, 0.267, 0.281, 0.2993, 0.1054, 0.3951, -0.3017, 0.2919, 0.3073, 0.3272,
          0.1189, 0.4551, -0.2464, 0.3526, 0.3711, 0.3952, 0.1417, 0.4306, -0.2545, 0.2699, 0.2841, 0.3025, 0.1274, 0.403, -0.2895, 0.2696, 0.2838, 0.3022,
          0.1252, 0.3863, -0.3016, 0.3112, 0.3276, 0.3489, 0.1444, 0.4049, -0.2748, 0.2917, 0.307, 0.327, 0.1487, 0.3799, -0.2923, 0.2996, 0.3153, 0.3358,
          0.0092, 0.5297, -0.177, 0.3271, 0.3443, 0.3667, 0.0083, 0.5221, -0.2171, 0.3212, 0.3381, 0.3601, 0.0115, 0.5133, -0.2302, 0.3419, 0.3599, 0.3833,
          0.0223, 0.5259, -0.1589, 0.3195, 0.3364, 0.3582, 0.0345, 0.5281, -0.1836, 0.3733, 0.3929, 0.4185, 0.027, 0.5285, -0.1922, 0.391, 0.4116, 0.4384,
          0.037, 0.5191, -0.2173, 0.3981, 0.4191, 0.4463, 0.0229, 0.4938, -0.2405, 0.3675, 0.3869, 0.412, 0.0303, 0.5127, -0.2279, 0.4001, 0.4211, 0.4485,
          0.0275, 0.4546, -0.2616, 0.1811, 0.1907, 0.2031, 0.0455, 0.5225, -0.1788, 0.3677, 0.387, 0.4122, 0.0392, 0.5251, -0.1935, 0.3901, 0.4106, 0.4373,
          0.0619, 0.5075, -0.2236, 0.3888, 0.4092, 0.4358, 0.0601, 0.5002, -0.2306, 0.3968, 0.4177, 0.4448, 0.0498, 0.4566, -0.2638, 0.2683, 0.2824, 0.3008,
          0.0649, 0.5166, -0.1757, 0.2888, 0.3039, 0.3237, 0.0644, 0.5171, -0.1973, 0.3552, 0.3739, 0.3982, 0.0727, 0.5106, -0.21, 0.3678, 0.3872, 0.4124,
          0.0778, 0.478, -0.2471, 0.3597, 0.3786, 0.4032, 0.0503, 0.4795, -0.2494, 0.3328, 0.3503, 0.3731, 0.0646, 0.4566, -0.2647, 0.3053, 0.3214, 0.3423,
          0.0794, 0.513, -0.1827, 0.2544, 0.2678, 0.2852, 0.0826, 0.5102, -0.197, 0.2728, 0.2871, 0.3058, 0.0791, 0.5023, -0.22, 0.3223, 0.3392, 0.3613, 0.0847,
          0.4829, -0.2404, 0.3236, 0.3406, 0.3628, 0.1051, 0.5001, -0.173, 0.2658, 0.2798, 0.298, 0.1003, 0.4972, -0.1939, 0.1691, 0.178, 0.1895, 0.098, 0.4875,
          -0.2216, 0.2511, 0.2643, 0.2815, 0.1009, 0.4655, -0.2485, 0.366, 0.3852, 0.4103, 0.1337, 0.4801, -0.1914, 0.2315, 0.2437, 0.2595, 0.1203, 0.4825,
          -0.2087, 0.2109, 0.222, 0.2364, 0.1642, 0.4776, -0.1569, 0.3449, 0.3631, 0.3867, 0.1533, 0.4552, -0.2257, 0.2905, 0.3058, 0.3257, 0.0102, 0.0097,
          -0.368, 0.2157, 0.2271, 0.2419, 0.0311, 0.0278, -0.3738, 0.2218, 0.2334, 0.2486, 0.0159, 0.073, -0.3756, 0.2571, 0.2707, 0.2883, 0.014, 0.0964,
          -0.379, 0.216, 0.2274, 0.2422, 0.0086, 0.1387, -0.385, 0.2058, 0.2166, 0.2307, 0.0282, 0.0506, -0.3734, 0.2789, 0.2936, 0.3126, 0.045, 0.0676,
          -0.3756, 0.2543, 0.2677, 0.2851, 0.0444, 0.1082, -0.3829, 0.2296, 0.2417, 0.2574, 0.0247, 0.1607, -0.3898, 0.2415, 0.2542, 0.2708, 0.0712, 0.0347,
          -0.3754, 0.1908, 0.2008, 0.2139, 0.053, 0.0901, -0.3802, 0.2156, 0.227, 0.2418, 0.0506, 0.1614, -0.3894, 0.1871, 0.1969, 0.2097, 0.0645, 0.0217,
          -0.3746, 0.1584, 0.1668, 0.1776, 0.0629, 0.0587, -0.3775, 0.2858, 0.3009, 0.3204, 0.0635, 0.1118, -0.3873, 0.1622, 0.1707, 0.1818, 0.0741, 0.1449,
          -0.3923, 0.1344, 0.1415, 0.1507, 0.0867, 0.0137, -0.3714, 0.1933, 0.2035, 0.2167, 0.0836, 0.0453, -0.3764, 0.29, 0.3052, 0.3251, 0.0856, 0.087,
          -0.3846, 0.1925, 0.2026, 0.2158, 0.086, 0.1217, -0.3914, 0.1511, 0.159, 0.1694, 0.101, 0.1406, -0.3908, 0.1567, 0.1649, 0.1756, 0.1033, 0.0702,
          -0.3849, 0.2651, 0.279, 0.2971, 0.1078, 0.1058, -0.3932, 0.1634, 0.172, 0.1832, 0.1257, 0.0301, -0.3803, 0.2575, 0.271, 0.2886, 0.1438, 0.0778,
          -0.392, 0.188, 0.1978, 0.2107, 0.1277, 0.1039, -0.3958, 0.1661, 0.1749, 0.1862, 0.1349, 0.1426, -0.3952, 0.1185, 0.1247, 0.1329, 0.1411, 0.0177,
          -0.3815, 0.2256, 0.2374, 0.2529, 0.1575, 0.0904, -0.393, 0.1899, 0.1999, 0.2129, 0.0112, 0.2952, -0.3543, 0.1638, 0.1724, 0.1836, 0.0129, 0.2497,
          -0.3706, 0.1677, 0.1765, 0.188, 0.0311, 0.1739, -0.3862, 0.108, 0.1137, 0.1211, 0.0257, 0.2989, -0.3532, 0.2305, 0.2427, 0.2584, 0.0292, 0.2504,
          -0.3728, 0.181, 0.1905, 0.2029, 0.0294, 0.2151, -0.3812, 0.1941, 0.2043, 0.2176, 0.0477, 0.2996, -0.355, 0.1974, 0.2078, 0.2213, 0.0553, 0.2459,
          -0.3751, 0.2247, 0.2365, 0.2519, 0.0466, 0.2874, -0.3615, 0.1933, 0.2034, 0.2166, 0.0662, 0.1803, -0.3837, 0.086, 0.0905, 0.0964, 0.0582, 0.2311,
          -0.3794, 0.2778, 0.2924, 0.3114, 0.062, 0.3029, -0.3548, 0.139, 0.1464, 0.1559, 0.0741, 0.1579, -0.3912, 0.1449, 0.1525, 0.1625, 0.0841, 0.199,
          -0.3832, 0.1877, 0.1976, 0.2104, 0.0874, 0.2981, -0.3541, 0.1218, 0.1282, 0.1366, 0.0829, 0.2685, -0.3633, 0.1487, 0.1565, 0.1666, 0.0831, 0.1814,
          -0.3826, 0.1032, 0.1087, 0.1157, 0.0976, 0.2314, -0.3791, 0.1512, 0.1592, 0.1695, 0.1021, 0.1637, -0.388, 0.1575, 0.1658, 0.1766, 0.1189, 0.2961,
          -0.3542, 0.2162, 0.2276, 0.2424, 0.1037, 0.2547, -0.3697, 0.0796, 0.0838, 0.0892, 0.107, 0.2733, -0.3648, 0.1154, 0.1215, 0.1294, 0.1064, 0.2879,
          -0.3583, 0.1712, 0.1802, 0.1919, 0.1087, 0.1938, -0.3883, 0.1819, 0.1914, 0.2039, 0.1129, 0.177, -0.3873, 0.1361, 0.1433, 0.1526, 0.1525, 0.1963,
          -0.3922, 0.2071, 0.218, 0.2322, 0.1225, 0.2322, -0.3799, 0.0629, 0.0662, 0.0706, 0.1303, 0.1633, -0.3905, 0.1364, 0.1436, 0.1529, 0.1556, 0.2979,
          -0.355, 0.1962, 0.2066, 0.22, 0.152, 0.2582, -0.374, 0.0881, 0.0927, 0.0987, 0.145, 0.2862, -0.3629, 0.1377, 0.145, 0.1544, 0.1326, 0.1921, -0.3919,
          0.1978, 0.2082, 0.2218, 0.0235, 0.3738, -0.3164, 0.1792, 0.1886, 0.2009, 0.0094, 0.3473, -0.327, 0.1265, 0.1332, 0.1418, 0.014, 0.3225, -0.3445,
          0.173, 0.1821, 0.1939, 0.0275, 0.3299, -0.3426, 0.1456, 0.1533, 0.1633, 0.0502, 0.3743, -0.3169, 0.2133, 0.2245, 0.2391, 0.0446, 0.3573, -0.3258,
          0.0947, 0.0997, 0.1061, 0.0479, 0.3266, -0.3448, 0.0377, 0.0397, 0.0423, 0.0642, 0.3559, -0.3241, 0.1753, 0.1846, 0.1966, 0.0655, 0.3191, -0.3466,
          0.1007, 0.1059, 0.1128, 0.0876, 0.3757, -0.3145, 0.2519, 0.2652, 0.2824, 0.0987, 0.3394, -0.3323, 0.0696, 0.0732, 0.078, 0.0855, 0.3567, -0.3232,
          0.1339, 0.141, 0.1501, 0.1011, 0.3544, -0.3224, 0.0926, 0.0975, 0.1039, 0.1044, 0.3156, -0.3436, 0.1361, 0.1433, 0.1526, 0.1237, 0.3539, -0.3158,
          0.1636, 0.1722, 0.1834, 0.1285, 0.326, -0.3344, 0.2029, 0.2135, 0.2274, 0.1504, 0.368, -0.2989, 0.3108, 0.3272, 0.3484, 0.1896, 0.4531, -0.0165,
          0.3929, 0.4135, 0.4404, 0.221, 0.4386, -0.0087, 0.3167, 0.3333, 0.355, 0.22, 0.4439, -0.0482, 0.3679, 0.3873, 0.4125, 0.2232, 0.4498, -0.0713, 0.3349,
          0.3525, 0.3754, 0.2457, 0.4227, -0.0112, 0.3132, 0.3297, 0.3511, 0.2335, 0.4553, -0.1064, 0.2633, 0.2772, 0.2952, 0.2456, 0.4301, -0.0357, 0.3357,
          0.3533, 0.3763, 0.2605, 0.4285, -0.056, 0.298, 0.3137, 0.3341, 0.2599, 0.4482, -0.1261, 0.3381, 0.3559, 0.3791, 0.253, 0.4511, -0.1436, 0.3137,
          0.3302, 0.3517, 0.2797, 0.4093, -0.0231, 0.29, 0.3053, 0.3251, 0.2838, 0.4201, -0.0734, 0.3049, 0.321, 0.3418, 0.2674, 0.4329, -0.0818, 0.2742,
          0.2886, 0.3074, 0.2909, 0.4338, -0.1231, 0.363, 0.3821, 0.4069, 0.2776, 0.4413, -0.1252, 0.3442, 0.3623, 0.3859, 0.2838, 0.438, -0.1515, 0.3126,
          0.3291, 0.3505, 0.2968, 0.3974, -0.0132, 0.2944, 0.3099, 0.33, 0.2959, 0.4065, -0.0415, 0.2633, 0.2772, 0.2952, 0.2844, 0.4132, -0.0404, 0.2832,
          0.2981, 0.3175, 0.2956, 0.41, -0.066, 0.2554, 0.2689, 0.2863, 0.2916, 0.4343, -0.1357, 0.3643, 0.3835, 0.4084, 0.1564, 0.4697, -0.0073, 0.3046,
          0.3206, 0.3414, 0.1607, 0.47, -0.0283, 0.3405, 0.3585, 0.3818, 0.1548, 0.4838, -0.0623, 0.3429, 0.361, 0.3844, 0.1619, 0.4851, -0.101, 0.3058, 0.3218,
          0.3428, 0.1614, 0.4812, -0.1372, 0.3366, 0.3543, 0.3773, 0.1779, 0.4648, -0.0444, 0.3496, 0.3681, 0.392, 0.1762, 0.4682, -0.0629, 0.2952, 0.3108,
          0.331, 0.1777, 0.476, -0.1091, 0.2846, 0.2996, 0.319, 0.1927, 0.4552, -0.0541, 0.3124, 0.3288, 0.3502, 0.1888, 0.4668, -0.0872, 0.2522, 0.2655,
          0.2827, 0.1982, 0.4656, -0.1003, 0.268, 0.2821, 0.3004, 0.2101, 0.465, -0.1236, 0.2763, 0.2909, 0.3098, 0.1802, 0.4751, -0.1394, 0.3121, 0.3285,
          0.3499, 0.2063, 0.4665, -0.1489, 0.2859, 0.301, 0.3205, 0.2183, 0.4437, -0.0305, 0.353, 0.3715, 0.3957, 0.2399, 0.4577, -0.1282, 0.3369, 0.3546,
          0.3777, 0.2736, 0.0102, -0.3043, 0.2472, 0.2602, 0.2771, 0.2901, 0.024, -0.2949, 0.28, 0.2947, 0.3139, 0.297, 0.0708, -0.2962, 0.2445, 0.2574, 0.2741,
          0.2888, 0.2721, -0.2953, 0.3413, 0.3593, 0.3826, 0.3095, 0.2977, -0.2724, 0.2036, 0.2143, 0.2283, 0.3039, 0.2819, -0.2828, 0.2408, 0.2535, 0.27,
          0.1814, 0.4472, -0.2191, 0.2604, 0.2741, 0.2919, 0.1848, 0.4302, -0.2327, 0.3005, 0.3163, 0.3369, 0.1751, 0.4142, -0.254, 0.2598, 0.2735, 0.2913,
          0.1601, 0.3854, -0.2809, 0.2824, 0.2973, 0.3166, 0.1569, 0.406, -0.266, 0.2704, 0.2846, 0.3031, 0.196, 0.3652, -0.2832, 0.4067, 0.4281, 0.4559,
          0.1781, 0.3868, -0.2715, 0.2901, 0.3054, 0.3252, 0.1811, 0.3521, -0.2983, 0.3064, 0.3225, 0.3434, 0.2117, 0.4519, -0.1978, 0.2844, 0.2993, 0.3188,
          0.2014, 0.4266, -0.2303, 0.3232, 0.3402, 0.3623, 0.2181, 0.4118, -0.2343, 0.335, 0.3526, 0.3755, 0.2129, 0.3963, -0.2486, 0.2836, 0.2985, 0.3179,
          0.1963, 0.3877, -0.2617, 0.3111, 0.3274, 0.3487, 0.1983, 0.3577, -0.2881, 0.3973, 0.4182, 0.4454, 0.2287, 0.4347, -0.2126, 0.405, 0.4263, 0.454,
          0.2336, 0.3668, -0.2705, 0.3902, 0.4108, 0.4375, 0.2285, 0.3552, -0.2824, 0.3624, 0.3815, 0.4062, 0.2327, 0.3363, -0.2981, 0.2831, 0.298, 0.3173,
          0.2423, 0.4535, -0.1607, 0.2925, 0.3079, 0.3279, 0.2333, 0.4548, -0.1817, 0.2768, 0.2914, 0.3103, 0.2386, 0.4431, -0.1976, 0.3362, 0.3538, 0.3768,
          0.2458, 0.4251, -0.2131, 0.3643, 0.3835, 0.4084, 0.2315, 0.3867, -0.2507, 0.2936, 0.3091, 0.3291, 0.2804, 0.4364, -0.1762, 0.3367, 0.3544, 0.3774,
          0.2611, 0.4101, -0.219, 0.3442, 0.3623, 0.3858, 0.2647, 0.3909, -0.2319, 0.3806, 0.4006, 0.4267, 0.2741, 0.3551, -0.2611, 0.3781, 0.398, 0.4239,
          0.2636, 0.3369, -0.278, 0.2818, 0.2966, 0.3159, 0.2486, 0.3627, -0.2662, 0.3403, 0.3582, 0.3815, 0.2686, 0.3223, -0.2871, 0.261, 0.2747, 0.2925,
          0.2553, 0.3267, -0.2927, 0.2214, 0.233, 0.2482, 0.2814, 0.43, -0.1845, 0.3652, 0.3844, 0.4094, 0.2923, 0.4131, -0.201, 0.3895, 0.41, 0.4367, 0.2996,
          0.3877, -0.2227, 0.3953, 0.4161, 0.4431, 0.2694, 0.4139, -0.2109, 0.3762, 0.396, 0.4218, 0.293, 0.3783, -0.2338, 0.4377, 0.4607, 0.4907, 0.2684,
          0.3724, -0.245, 0.4344, 0.4573, 0.487, 0.2712, 0.308, -0.2926, 0.2616, 0.2754, 0.2933, 0.304, 0.4238, -0.1681, 0.3134, 0.3299, 0.3513, 0.3, 0.4241,
          -0.1798, 0.3675, 0.3868, 0.4119, 0.3034, 0.3372, -0.2607, 0.3284, 0.3457, 0.3682, 0.2914, 0.3605, -0.2466, 0.4042, 0.4255, 0.4532, 0.2846, 0.3209,
          -0.2803, 0.2468, 0.2598, 0.2767, 0.1574, 0.4748, -0.1756, 0.3212, 0.3382, 0.3601, 0.1454, 0.469, -0.2101, 0.2582, 0.2717, 0.2894, 0.1733, 0.4673,
          -0.1874, 0.257, 0.2706, 0.2881, 0.1759, 0.4537, -0.2119, 0.2684, 0.2825, 0.3009, 0.1881, 0.4706, -0.1631, 0.3239, 0.3409, 0.3631, 0.197, 0.4637,
          -0.1782, 0.2638, 0.2777, 0.2957, 0.2286, 0.4522, -0.1903, 0.2552, 0.2686, 0.286, 0.1612, 0.0101, -0.3818, 0.1854, 0.1951, 0.2078, 0.1612, 0.0339,
          -0.3837, 0.2015, 0.2121, 0.2259, 0.1791, 0.0856, -0.3933, 0.2027, 0.2134, 0.2273, 0.1754, 0.1424, -0.3973, 0.0591, 0.0623, 0.0663, 0.1672, 0.1604,
          -0.3979, 0.0733, 0.0772, 0.0822, 0.1772, 0.0201, -0.3784, 0.2254, 0.2373, 0.2527, 0.1802, 0.0528, -0.3857, 0.1813, 0.1908, 0.2032, 0.1819, 0.1144,
          -0.3963, 0.2035, 0.2143, 0.2282, 0.1889, 0.0248, -0.3738, 0.2675, 0.2816, 0.2999, 0.2082, 0.0612, -0.3732, 0.2046, 0.2154, 0.2294, 0.1933, 0.048,
          -0.3797, 0.23, 0.2421, 0.2578, 0.1966, 0.0857, -0.3854, 0.2138, 0.2251, 0.2397, 0.1976, 0.1049, -0.3909, 0.2305, 0.2426, 0.2584, 0.2021, 0.1246,
          -0.3905, 0.1891, 0.1991, 0.212, 0.1971, 0.1427, -0.3909, 0.1095, 0.1153, 0.1228, 0.1917, 0.1177, -0.3947, 0.1979, 0.2083, 0.2218, 0.2224, 0.0328,
          -0.3502, 0.2855, 0.3005, 0.3201, 0.2313, 0.0483, -0.3484, 0.2385, 0.251, 0.2673, 0.2209, 0.0517, -0.3576, 0.2363, 0.2487, 0.2649, 0.2186, 0.0878,
          -0.3713, 0.2091, 0.2201, 0.2344, 0.2144, 0.1067, -0.3805, 0.2195, 0.231, 0.246, 0.2167, 0.1257, -0.3816, 0.1629, 0.1714, 0.1826, 0.2184, 0.1427,
          -0.3776, 0.1418, 0.1492, 0.1589, 0.242, 0.0247, -0.3298, 0.2722, 0.2865, 0.3051, 0.2345, 0.1039, -0.3631, 0.2431, 0.2559, 0.2725, 0.2414, 0.1326,
          -0.3584, 0.201, 0.2116, 0.2253, 0.2344, 0.1585, -0.3623, 0.2203, 0.2319, 0.2469, 0.2555, 0.045, -0.3253, 0.2815, 0.2964, 0.3156, 0.2468, 0.0874,
          -0.3441, 0.2527, 0.266, 0.2833, 0.2697, 0.0909, -0.3205, 0.2507, 0.2639, 0.2811, 0.2569, 0.104, -0.3409, 0.2484, 0.2615, 0.2785, 0.2511, 0.1299,
          -0.3468, 0.2042, 0.2149, 0.2289, 0.2669, 0.0413, -0.3149, 0.3183, 0.3351, 0.3569, 0.27, 0.0648, -0.3164, 0.3052, 0.3213, 0.3422, 0.2839, 0.0848,
          -0.3096, 0.268, 0.2821, 0.3005, 0.2657, 0.124, -0.3344, 0.1708, 0.1798, 0.1915, 0.2822, 0.1631, -0.323, 0.1975, 0.2079, 0.2214, 0.2837, 0.0344,
          -0.3025, 0.2908, 0.3061, 0.326, 0.2902, 0.1238, -0.3152, 0.1685, 0.1774, 0.1889, 0.2962, 0.1393, -0.3124, 0.1416, 0.1491, 0.1588, 0.2772, 0.0983,
          -0.3158, 0.2197, 0.2313, 0.2463, 0.1599, 0.2345, -0.3841, 0.0724, 0.0762, 0.0811, 0.1705, 0.2448, -0.3809, 0.0627, 0.066, 0.0703, 0.1777, 0.1757,
          -0.3981, 0.1784, 0.1878, 0.2, 0.1825, 0.2886, -0.36, 0.1889, 0.1989, 0.2118, 0.1839, 0.2349, -0.3832, 0.0807, 0.085, 0.0905, 0.1846, 0.2704, -0.3684,
          0.068, 0.0716, 0.0763, 0.1776, 0.2012, -0.3911, 0.1975, 0.2079, 0.2214, 0.1779, 0.1611, -0.3994, 0.0923, 0.0971, 0.1035, 0.2049, 0.3054, -0.3334,
          0.2411, 0.2538, 0.2703, 0.2089, 0.2568, -0.3644, 0.153, 0.161, 0.1715, 0.2029, 0.2768, -0.3587, 0.1101, 0.1159, 0.1235, 0.2036, 0.225, -0.379, 0.1274,
          0.1341, 0.1429, 0.1992, 0.2305, -0.38, 0.1099, 0.1157, 0.1232, 0.2002, 0.2583, -0.3692, 0.0722, 0.0761, 0.081, 0.2147, 0.1606, -0.3829, 0.1318,
          0.1388, 0.1478, 0.191, 0.1777, -0.3949, 0.2374, 0.2499, 0.2661, 0.1949, 0.1962, -0.3856, 0.2775, 0.2921, 0.311, 0.1925, 0.161, -0.3957, 0.1537,
          0.1618, 0.1723, 0.2247, 0.2796, -0.339, 0.2674, 0.2815, 0.2998, 0.2142, 0.2865, -0.3423, 0.2177, 0.2291, 0.244, 0.2154, 0.2363, -0.3665, 0.1297,
          0.1366, 0.1454, 0.2218, 0.1847, -0.3727, 0.2242, 0.236, 0.2514, 0.2224, 0.1964, -0.3688, 0.0829, 0.0873, 0.0929, 0.2392, 0.2574, -0.3333, 0.2656,
          0.2795, 0.2977, 0.2342, 0.2719, -0.3346, 0.2808, 0.2956, 0.3148, 0.233, 0.2131, -0.3569, 0.0859, 0.0904, 0.0963, 0.2354, 0.1948, -0.358, 0.1395,
          0.1469, 0.1564, 0.2236, 0.163, -0.3755, 0.1861, 0.1959, 0.2086, 0.2473, 0.2809, -0.3222, 0.299, 0.3147, 0.3352, 0.2656, 0.2142, -0.3254, 0.1445,
          0.1521, 0.162, 0.2536, 0.2428, -0.3266, 0.2252, 0.237, 0.2524, 0.2489, 0.1644, -0.3453, 0.2197, 0.2313, 0.2463, 0.2524, 0.1924, -0.3388, 0.1969,
          0.2073, 0.2207, 0.2454, 0.2307, -0.3403, 0.1896, 0.1995, 0.2125, 0.2776, 0.2279, -0.3113, 0.1963, 0.2066, 0.2201, 0.2915, 0.2526, -0.2987, 0.2964,
          0.312, 0.3323, 0.2576, 0.1602, -0.3389, 0.1765, 0.1858, 0.1978, 0.2739, 0.2092, -0.3194, 0.1789, 0.1883, 0.2006, 0.2948, 0.1748, -0.3147, 0.2378,
          0.2503, 0.2666, 0.2936, 0.1981, -0.3107, 0.1415, 0.1489, 0.1586, 0.2943, 0.2176, -0.3042, 0.1152, 0.1212, 0.1291, 0.1562, 0.3414, -0.3166, 0.187,
          0.1968, 0.2096, 0.1598, 0.3259, -0.3264, 0.1609, 0.1693, 0.1803, 0.1595, 0.3135, -0.341, 0.2021, 0.2127, 0.2265, 0.1777, 0.3288, -0.3179, 0.1892,
          0.1991, 0.2121, 0.1852, 0.3164, -0.3306, 0.2403, 0.2529, 0.2694, 0.1807, 0.3026, -0.3475, 0.2815, 0.2963, 0.3155, 0.2041, 0.3369, -0.3063, 0.2652,
          0.2791, 0.2973, 0.2149, 0.3243, -0.3131, 0.1898, 0.1998, 0.2128, 0.2308, 0.3083, -0.3175, 0.213, 0.2242, 0.2388, 0.4465, 0.0223, -0.0171, 0.2005,
          0.2111, 0.2248, 0.4453, 0.01, -0.0282, 0.2015, 0.2121, 0.2259, 0.4476, 0.0256, -0.0447, 0.2272, 0.2392, 0.2548, 0.4515, 0.04, -0.0638, 0.2195, 0.2311,
          0.2461, 0.4514, 0.0297, -0.0908, 0.1857, 0.1955, 0.2082, 0.4521, 0.0543, -0.0914, 0.1851, 0.1948, 0.2075, 0.4489, 0.0252, -0.1237, 0.183, 0.1926,
          0.2052, 0.4469, 0.0822, -0.1055, 0.2271, 0.239, 0.2546, 0.4477, 0.0446, -0.1258, 0.1799, 0.1893, 0.2016, 0.4442, 0.0784, -0.1212, 0.2292, 0.2413,
          0.257, 0.4414, 0.0267, -0.152, 0.1857, 0.1955, 0.2082, 0.4451, 0.0674, -0.1415, 0.2216, 0.2332, 0.2484, 0.4449, 0.0918, -0.1414, 0.1973, 0.2077,
          0.2212, 0.4315, 0.283, -0.0134, 0.2285, 0.2406, 0.2562, 0.4251, 0.2979, -0.038, 0.2922, 0.3076, 0.3276, 0.4263, 0.2988, -0.0694, 0.2626, 0.2764,
          0.2944, 0.424, 0.3107, -0.0913, 0.1782, 0.1876, 0.1998, 0.4266, 0.3027, -0.1073, 0.218, 0.2294, 0.2443, 0.4282, 0.2905, -0.1412, 0.3155, 0.3321,
          0.3537, 0.4452, 0.2534, -0.0316, 0.2377, 0.2502, 0.2665, 0.4507, 0.2393, -0.0524, 0.2376, 0.2501, 0.2663, 0.4351, 0.2727, -0.0501, 0.314, 0.3305,
          0.352, 0.4437, 0.254, -0.0705, 0.2964, 0.312, 0.3323, 0.437, 0.2771, -0.0854, 0.2565, 0.27, 0.2876, 0.4514, 0.2373, -0.1235, 0.2908, 0.3061, 0.326,
          0.4418, 0.2579, -0.1074, 0.3256, 0.3428, 0.3651, 0.4329, 0.275, -0.1306, 0.2785, 0.2932, 0.3122, 0.4465, 0.2351, -0.1488, 0.2707, 0.2849, 0.3035,
          0.4375, 0.2597, -0.1486, 0.2488, 0.2619, 0.2789, 0.3285, 0.383, -0.0114, 0.1947, 0.205, 0.2183, 0.3214, 0.394, -0.0478, 0.2645, 0.2784, 0.2965,
          0.3095, 0.406, -0.0923, 0.2917, 0.3071, 0.3271, 0.3165, 0.4122, -0.1231, 0.3335, 0.3511, 0.3739, 0.3164, 0.4166, -0.1692, 0.317, 0.3337, 0.3554,
          0.3356, 0.3789, -0.0131, 0.2542, 0.2676, 0.285, 0.3489, 0.3787, -0.0712, 0.2732, 0.2876, 0.3063, 0.3285, 0.3934, -0.0823, 0.3117, 0.3282, 0.3495,
          0.3272, 0.403, -0.1169, 0.2723, 0.2866, 0.3053, 0.3291, 0.4088, -0.154, 0.3649, 0.3841, 0.409, 0.3505, 0.3703, -0.0308, 0.2518, 0.265, 0.2823, 0.351,
          0.3749, -0.0565, 0.2204, 0.232, 0.2471, 0.339, 0.398, -0.1198, 0.2416, 0.2543, 0.2708, 0.3792, 0.344, -0.0359, 0.2448, 0.2577, 0.2744, 0.3688, 0.368,
          -0.0794, 0.297, 0.3126, 0.333, 0.3686, 0.3786, -0.1067, 0.2553, 0.2687, 0.2862, 0.3696, 0.3913, -0.1416, 0.2627, 0.2766, 0.2945, 0.3814, 0.3599,
          -0.0862, 0.2793, 0.294, 0.3131, 0.4014, 0.3643, -0.1269, 0.2045, 0.2153, 0.2293, 0.4018, 0.3762, -0.1511, 0.2203, 0.2319, 0.2469, 0.3935, 0.3272,
          -0.0257, 0.2022, 0.2129, 0.2267, 0.401, 0.3397, -0.0771, 0.244, 0.2568, 0.2735, 0.3973, 0.357, -0.1008, 0.2554, 0.2688, 0.2863, 0.4074, 0.3504,
          -0.1066, 0.2754, 0.2899, 0.3087, 0.4123, 0.3578, -0.143, 0.3004, 0.3162, 0.3368, 0.4127, 0.3079, -0.0223, 0.2207, 0.2324, 0.2475, 0.4113, 0.3203,
          -0.0487, 0.1841, 0.1938, 0.2064, 0.4115, 0.3295, -0.0831, 0.2052, 0.216, 0.2301, 0.4113, 0.3414, -0.1031, 0.3046, 0.3207, 0.3415, 0.4169, 0.3277,
          -0.1045, 0.3149, 0.3315, 0.3531, 0.4211, 0.3246, -0.1393, 0.3413, 0.3592, 0.3826, 0.417, 0.3439, -0.1429, 0.3397, 0.3576, 0.3808, 0.3055, 0.0102,
          -0.2823, 0.263, 0.2769, 0.2949, 0.3174, 0.0274, -0.2755, 0.2121, 0.2232, 0.2377, 0.3173, 0.0431, -0.2771, 0.172, 0.181, 0.1928, 0.3163, 0.089,
          -0.2847, 0.2465, 0.2594, 0.2763, 0.3095, 0.1154, -0.2984, 0.2443, 0.2571, 0.2738, 0.3268, 0.1379, -0.2971, 0.2204, 0.232, 0.2471, 0.3296, 0.011,
          -0.2589, 0.2196, 0.2311, 0.2462, 0.3377, 0.0327, -0.2586, 0.1938, 0.204, 0.2172, 0.3196, 0.0636, -0.2805, 0.1689, 0.1777, 0.1893, 0.3398, 0.0865,
          -0.267, 0.1962, 0.2065, 0.2199, 0.3391, 0.1047, -0.2741, 0.2272, 0.2391, 0.2547, 0.3314, 0.1217, -0.2883, 0.2197, 0.2312, 0.2463, 0.342, 0.1526,
          -0.2889, 0.2063, 0.2172, 0.2313, 0.3658, 0.0144, -0.235, 0.2763, 0.2908, 0.3097, 0.3622, 0.0306, -0.242, 0.1923, 0.2025, 0.2156, 0.3567, 0.0449,
          -0.2484, 0.1836, 0.1932, 0.2058, 0.3403, 0.0668, -0.2647, 0.1535, 0.1616, 0.1721, 0.3641, 0.1274, -0.2613, 0.2045, 0.2152, 0.2292, 0.3746, 0.0518,
          -0.232, 0.2144, 0.2257, 0.2403, 0.3604, 0.0687, -0.2454, 0.2514, 0.2646, 0.2818, 0.3624, 0.0902, -0.2463, 0.2518, 0.265, 0.2822, 0.3651, 0.1055,
          -0.2479, 0.1742, 0.1834, 0.1953, 0.3741, 0.1416, -0.258, 0.2192, 0.2307, 0.2457, 0.3845, 0.0167, -0.2226, 0.2357, 0.2481, 0.2642, 0.3969, 0.0507,
          -0.216, 0.1658, 0.1745, 0.1858, 0.3876, 0.0813, -0.2253, 0.2318, 0.244, 0.2598, 0.3938, 0.1066, -0.2271, 0.1374, 0.1446, 0.154, 0.3802, 0.1229,
          -0.2408, 0.1898, 0.1998, 0.2128, 0.3914, 0.1433, -0.2385, 0.2182, 0.2297, 0.2446, 0.4029, 0.0267, -0.2069, 0.2077, 0.2186, 0.2329, 0.4069, 0.0656,
          -0.2082, 0.2056, 0.2164, 0.2305, 0.4038, 0.1063, -0.2157, 0.143, 0.1506, 0.1604, 0.4022, 0.1282, -0.2205, 0.1548, 0.163, 0.1736, 0.4039, 0.1437,
          -0.2239, 0.2016, 0.2122, 0.226, 0.432, 0.0322, -0.1775, 0.1934, 0.2036, 0.2168, 0.429, 0.0649, -0.185, 0.1433, 0.1509, 0.1607, 0.4217, 0.044, -0.1929,
          0.1937, 0.2039, 0.2172, 0.4287, 0.089, -0.1856, 0.1711, 0.1801, 0.1918, 0.4265, 0.1152, -0.1967, 0.164, 0.1726, 0.1839, 0.404, 0.0887, -0.2085,
          0.2268, 0.2387, 0.2542, 0.4172, 0.1579, -0.218, 0.2503, 0.2634, 0.2805, 0.4419, 0.0867, -0.1568, 0.1797, 0.1891, 0.2014, 0.4485, 0.1218, -0.1684,
          0.1351, 0.1422, 0.1514, 0.4352, 0.0884, -0.1751, 0.1681, 0.177, 0.1885, 0.4388, 0.1063, -0.1752, 0.1402, 0.1476, 0.1572, 0.4437, 0.1414, -0.1813,
          0.1679, 0.1767, 0.1882, 0.4348, 0.1242, -0.1899, 0.1223, 0.1287, 0.1371, 0.4358, 0.156, -0.2006, 0.2539, 0.2673, 0.2846, 0.3129, 0.2577, -0.2807,
          0.3757, 0.3955, 0.4212, 0.3244, 0.2731, -0.2664, 0.3152, 0.3318, 0.3534, 0.3129, 0.219, -0.2943, 0.1927, 0.2028, 0.216, 0.3102, 0.2331, -0.2911,
          0.2735, 0.2879, 0.3066, 0.3374, 0.2805, -0.2557, 0.3395, 0.3574, 0.3806, 0.3399, 0.2494, -0.2671, 0.3962, 0.417, 0.4441, 0.3259, 0.1566, -0.3014,
          0.2499, 0.263, 0.2801, 0.3466, 0.1783, -0.289, 0.2405, 0.2532, 0.2696, 0.3212, 0.1933, -0.3014, 0.2028, 0.2135, 0.2274, 0.3525, 0.3096, -0.2391,
          0.3462, 0.3644, 0.3881, 0.368, 0.2363, -0.2501, 0.3313, 0.3488, 0.3715, 0.3581, 0.2649, -0.2477, 0.3422, 0.3602, 0.3836, 0.3616, 0.1658, -0.2729,
          0.1877, 0.1975, 0.2104, 0.366, 0.1823, -0.2703, 0.1206, 0.1269, 0.1352, 0.3451, 0.1923, -0.2867, 0.1757, 0.185, 0.197, 0.3643, 0.2148, -0.2626,
          0.2419, 0.2546, 0.2712, 0.3837, 0.2962, -0.2179, 0.2418, 0.2546, 0.2711, 0.3885, 0.247, -0.2328, 0.2415, 0.2542, 0.2707, 0.3644, 0.2902, -0.2346,
          0.3212, 0.3381, 0.36, 0.3765, 0.1615, -0.2606, 0.2484, 0.2615, 0.2785, 0.3792, 0.2021, -0.2554, 0.184, 0.1937, 0.2063, 0.4, 0.1621, -0.2389, 0.2135,
          0.2247, 0.2393, 0.3898, 0.1785, -0.25, 0.1798, 0.1893, 0.2016, 0.4134, 0.198, -0.232, 0.2798, 0.2945, 0.3137, 0.3852, 0.2189, -0.2472, 0.2491, 0.2622,
          0.2792, 0.4163, 0.2606, -0.2045, 0.1715, 0.1805, 0.1922, 0.407, 0.3094, -0.1973, 0.3043, 0.3203, 0.3412, 0.4219, 0.2032, -0.2243, 0.2946, 0.3101,
          0.3303, 0.4104, 0.2413, -0.2213, 0.2632, 0.2771, 0.2951, 0.4036, 0.2717, -0.2125, 0.2355, 0.2479, 0.264, 0.4175, 0.1908, -0.2285, 0.2409, 0.2536,
          0.2701, 0.4335, 0.2751, -0.1715, 0.2802, 0.295, 0.3141, 0.4226, 0.3076, -0.1587, 0.2852, 0.3002, 0.3197, 0.43, 0.2777, -0.1804, 0.2754, 0.2899,
          0.3087, 0.4239, 0.2935, -0.1778, 0.297, 0.3126, 0.3329, 0.4314, 0.2169, -0.2089, 0.2815, 0.2963, 0.3156, 0.4365, 0.24, -0.1908, 0.2271, 0.2391,
          0.2546, 0.4174, 0.29, -0.1915, 0.3042, 0.3202, 0.341, 0.4245, 0.1813, -0.2186, 0.1889, 0.1988, 0.2117, 0.4463, 0.2331, -0.1602, 0.2951, 0.3106,
          0.3308, 0.4339, 0.2757, -0.1611, 0.2578, 0.2713, 0.289, 0.4541, 0.1778, -0.1864, 0.2053, 0.2161, 0.2302, 0.4472, 0.2002, -0.1899, 0.1731, 0.1822,
          0.1941, 0.4508, 0.2131, -0.1741, 0.1896, 0.1996, 0.2126, 0.4392, 0.2475, -0.1797, 0.2589, 0.2725, 0.2902, 0.4479, 0.1799, -0.1962, 0.1629, 0.1715,
          0.1826, 0.3232, 0.3972, -0.2062, 0.348, 0.3663, 0.3901, 0.3121, 0.4121, -0.1948, 0.3857, 0.406, 0.4324, 0.3185, 0.3619, -0.2372, 0.3795, 0.3994,
          0.4254, 0.3198, 0.3037, -0.2627, 0.2879, 0.3031, 0.3228, 0.3183, 0.3309, -0.256, 0.3618, 0.3809, 0.4056, 0.3317, 0.4082, -0.1785, 0.2968, 0.3124,
          0.3327, 0.3358, 0.3885, -0.2078, 0.3505, 0.369, 0.3929, 0.336, 0.4015, -0.1929, 0.3184, 0.3351, 0.3569, 0.3414, 0.3608, -0.2278, 0.3009, 0.3167,
          0.3373, 0.3343, 0.3495, -0.2396, 0.3535, 0.3721, 0.3963, 0.3631, 0.3947, -0.1832, 0.3182, 0.3349, 0.3567, 0.3583, 0.3993, -0.1774, 0.2881, 0.3032,
          0.3229, 0.3631, 0.3766, -0.2086, 0.3379, 0.3557, 0.3788, 0.3614, 0.3864, -0.1989, 0.3322, 0.3496, 0.3724, 0.3525, 0.3452, -0.2289, 0.3378, 0.3555,
          0.3787, 0.3477, 0.3286, -0.2356, 0.3402, 0.3581, 0.3814, 0.3679, 0.3959, -0.1628, 0.3131, 0.3295, 0.3509, 0.3679, 0.315, -0.2257, 0.3221, 0.339,
          0.361, 0.3805, 0.3616, -0.2071, 0.3168, 0.3335, 0.3551, 0.3977, 0.376, -0.1773, 0.2499, 0.263, 0.2801, 0.401, 0.3786, -0.1605, 0.2366, 0.249, 0.2652,
          0.3929, 0.3337, -0.2052, 0.3442, 0.3623, 0.3858, 0.3906, 0.3511, -0.2044, 0.3493, 0.3677, 0.3916, 0.3888, 0.3675, -0.1963, 0.2845, 0.2994, 0.3189,
          0.3962, 0.3088, -0.207, 0.2646, 0.2785, 0.2966, 0.4075, 0.3689, -0.1636, 0.2167, 0.2281, 0.243, 0.413, 0.3282, -0.185, 0.3342, 0.3518, 0.3746, 0.4017,
          0.3627, -0.1873, 0.2603, 0.274, 0.2918, 0.4198, 0.3403, -0.1608, 0.3523, 0.3708, 0.3949, 0.4186, 0.3125, -0.178, 0.3145, 0.3311, 0.3526, 0.418, 0.336,
          -0.1722, 0.3713, 0.3909, 0.4163, 0.3214, 0.1475, -0.3023, 0.2154, 0.2267, 0.2414, 0.3215, 0.1806, -0.3042, 0.3412, 0.3592, 0.3825, 0.4539, 0.0493,
          -0.0089, 0.3099, 0.3263, 0.3475, 0.4575, 0.0818, -0.0045, 0.2806, 0.2954, 0.3146, 0.4634, 0.1048, -0.0254, 0.2314, 0.2436, 0.2594, 0.472, 0.1314,
          -0.0228, 0.2085, 0.2195, 0.2337, 0.4508, 0.0385, -0.0306, 0.2556, 0.2691, 0.2865, 0.455, 0.0682, -0.0277, 0.2645, 0.2784, 0.2965, 0.4612, 0.091,
          -0.0336, 0.3076, 0.3238, 0.3448, 0.4732, 0.1413, -0.0283, 0.2405, 0.2531, 0.2696, 0.4552, 0.0617, -0.0518, 0.2117, 0.2228, 0.2373, 0.4577, 0.1115,
          -0.0631, 0.2315, 0.2437, 0.2595, 0.4705, 0.1475, -0.0409, 0.276, 0.2905, 0.3094, 0.452, 0.0743, -0.074, 0.1999, 0.2104, 0.2241, 0.4629, 0.1317,
          -0.0575, 0.2026, 0.2133, 0.2271, 0.4526, 0.0579, -0.0732, 0.1345, 0.1416, 0.1508, 0.4502, 0.1008, -0.0858, 0.2368, 0.2493, 0.2655, 0.4585, 0.1412,
          -0.081, 0.1747, 0.1839, 0.1958, 0.4497, 0.117, -0.1032, 0.184, 0.1937, 0.2063, 0.4464, 0.1031, -0.1335, 0.2206, 0.2322, 0.2473, 0.4557, 0.1432,
          -0.1191, 0.2054, 0.2162, 0.2303, 0.453, 0.1403, -0.1381, 0.2028, 0.2135, 0.2273, 0.4732, 0.1816, -0.0095, 0.2532, 0.2666, 0.2839, 0.4547, 0.2304,
          -0.0095, 0.2725, 0.2868, 0.3055, 0.4745, 0.1763, -0.0281, 0.2809, 0.2957, 0.315, 0.4685, 0.1978, -0.0285, 0.3566, 0.3753, 0.3997, 0.4524, 0.2301,
          -0.0304, 0.2565, 0.27, 0.2875, 0.4707, 0.1787, -0.0469, 0.3591, 0.378, 0.4026, 0.4596, 0.2092, -0.0549, 0.2288, 0.2409, 0.2565, 0.4668, 0.1613,
          -0.0659, 0.2145, 0.2258, 0.2405, 0.468, 0.1795, -0.0666, 0.3843, 0.4046, 0.4309, 0.4615, 0.1979, -0.0664, 0.1872, 0.197, 0.2098, 0.4579, 0.2183,
          -0.068, 0.2121, 0.2233, 0.2378, 0.4555, 0.2268, -0.0699, 0.2107, 0.2218, 0.2362, 0.4607, 0.1618, -0.0843, 0.1805, 0.19, 0.2023, 0.4618, 0.1798,
          -0.0848, 0.3125, 0.3289, 0.3503, 0.4614, 0.197, -0.095, 0.2394, 0.252, 0.2684, 0.4593, 0.1589, -0.1147, 0.2482, 0.2613, 0.2782, 0.4615, 0.1977,
          -0.1213, 0.2944, 0.3099, 0.33, 0.4603, 0.1779, -0.1375, 0.3223, 0.3393, 0.3613, 0.4586, 0.1619, -0.1414, 0.2874, 0.3025, 0.3222, 0.4583, 0.1985,
          -0.1422, 0.2806, 0.2953, 0.3145, 0.4511, 0.123, -0.1566, 0.1589, 0.1672, 0.1781, 0.4529, 0.144, -0.1578, 0.2066, 0.2175, 0.2316, 0.4508, 0.1526,
          -0.1721, 0.2289, 0.2409, 0.2566, 0.458, 0.1806, -0.1587, 0.2582, 0.2718, 0.2894, 0.4579, 0.1993, -0.1613, 0.2359, 0.2483, 0.2644, 0.4549, 0.197,
          -0.1781, 0.1459, 0.1536, 0.1635, 0.453, 0.1873, -0.1889, 0.1443, 0.1519, 0.1617, -0.0097, -0.0328, 0.3745, 0.1391, 0.1465, 0.156, -0.0112, -0.0391,
          0.3598, 0.1666, 0.1754, 0.1868, -0.006, -0.0431, 0.3322, 0.1474, 0.1551, 0.1652, -0.0103, -0.0411, 0.2893, 0.1835, 0.1932, 0.2058, 0.0057, -0.0342,
          0.1767, 0.2713, 0.2856, 0.3042, -0.0118, -0.0352, 0.141, 0.3185, 0.3353, 0.3571, -0.0073, -0.0487, 0.0407, 0.2479, 0.261, 0.2779, -0.0061, 0.0248,
          0.3921, 0.1004, 0.1057, 0.1126, -0.0169, 0.1327, 0.4081, 0.2576, 0.2712, 0.2888, -0.0084, 0.2352, 0.397, 0.3667, 0.386, 0.4111, -0.0074, 0.27, 0.3811,
          0.3485, 0.3669, 0.3907, 0.0037, 0.2887, 0.3589, 0.2951, 0.3106, 0.3308, -0.0108, 0.2999, 0.3556, 0.2701, 0.2843, 0.3027, -0.0075, 0.3168, 0.3419,
          0.3758, 0.3955, 0.4212, 0.0042, 0.3553, 0.3189, 0.3748, 0.3946, 0.4202, 0.0071, 0.4168, 0.2806, 0.3435, 0.3616, 0.3851, -0.0096, 0.4441, 0.2667,
          0.2843, 0.2992, 0.3187, -0.0149, 0.4744, 0.2444, 0.327, 0.3442, 0.3666, 0.0113, 0.4853, 0.213, 0.29, 0.3053, 0.3251, 0.0023, 0.4996, 0.1982, 0.2805,
          0.2953, 0.3145, -0.03, 0.5228, 0.163, 0.2532, 0.2666, 0.2839, -0.0067, 0.5143, 0.1609, 0.2138, 0.2251, 0.2397, -0.0013, 0.5159, 0.1244, 0.3416,
          0.3596, 0.383, -0.0129, 0.5196, 0.0796, 0.2972, 0.3129, 0.3332, 0.009, -0.0337, 0.3756, 0.1854, 0.1951, 0.2078, 0.009, -0.0237, 0.3807, 0.1484,
          0.1562, 0.1663, 0.0087, -0.0082, 0.3836, 0.0979, 0.103, 0.1097, 0.0093, -0.0378, 0.3654, 0.2037, 0.2144, 0.2283, 0.0085, -0.0421, 0.3332, 0.1722,
          0.1813, 0.1931, 0.0427, -0.0318, 0.3718, 0.1305, 0.1374, 0.1463, 0.0524, -0.0242, 0.374, 0.138, 0.1453, 0.1547, 0.0201, -0.037, 0.3639, 0.1852, 0.195,
          0.2076, 0.0435, -0.042, 0.3351, 0.1789, 0.1883, 0.2005, 0.0447, -0.0053, 0.3776, 0.0855, 0.09, 0.0959, 0.0819, -0.0362, 0.3624, 0.2137, 0.2249,
          0.2396, 0.0559, -0.0407, 0.3507, 0.1961, 0.2064, 0.2198, 0.0518, -0.0421, 0.3049, 0.1445, 0.1521, 0.162, 0.0602, -0.0037, 0.3762, 0.105, 0.1105,
          0.1177, 0.0866, -0.0286, 0.3691, 0.2109, 0.222, 0.2365, 0.0665, -0.0405, 0.331, 0.1686, 0.1775, 0.189, 0.0862, -0.0164, 0.3738, 0.1873, 0.1971,
          0.2099, 0.0855, -0.0398, 0.3502, 0.2465, 0.2595, 0.2763, 0.1022, -0.0415, 0.3318, 0.2433, 0.2561, 0.2728, 0.0876, -0.0448, 0.3044, 0.2097, 0.2207,
          0.2351, 0.1096, -0.0106, 0.3725, 0.154, 0.1621, 0.1727, 0.1042, -0.036, 0.3633, 0.23, 0.2421, 0.2578, 0.1207, -0.0257, 0.3689, 0.1265, 0.1332, 0.1418,
          0.1195, -0.0418, 0.3529, 0.183, 0.1927, 0.2052, 0.1239, -0.0437, 0.3022, 0.2249, 0.2368, 0.2522, 0.1252, 0.0128, 0.3756, 0.1125, 0.1184, 0.1261,
          0.1348, -0.0369, 0.362, 0.109, 0.1148, 0.1222, 0.1386, -0.0445, 0.3367, 0.1632, 0.1718, 0.183, 0.1412, -0.0087, 0.3736, 0.1308, 0.1377, 0.1466,
          0.1424, -0.0253, 0.3691, 0.1028, 0.1082, 0.1153, 0.1549, -0.0421, 0.3509, 0.1241, 0.1307, 0.1391, 0.029, -0.0406, 0.2602, 0.2459, 0.2588, 0.2756,
          0.0247, -0.0389, 0.2457, 0.2057, 0.2165, 0.2306, 0.0221, -0.0339, 0.1971, 0.2639, 0.2777, 0.2958, 0.0093, -0.035, 0.158, 0.3177, 0.3344, 0.3561,
          0.0453, -0.0405, 0.2832, 0.2094, 0.2204, 0.2347, 0.0291, -0.0379, 0.1578, 0.2785, 0.2932, 0.3122, 0.0525, -0.0375, 0.2358, 0.256, 0.2695, 0.287,
          0.0494, -0.0355, 0.1752, 0.2925, 0.3079, 0.3279, 0.0517, -0.0394, 0.1452, 0.2679, 0.282, 0.3003, 0.0773, -0.0365, 0.2163, 0.3041, 0.3201, 0.3409,
          0.0821, -0.0347, 0.1673, 0.3342, 0.3518, 0.3746, 0.098, -0.0416, 0.2656, 0.2736, 0.288, 0.3067, 0.0855, -0.0349, 0.1998, 0.296, 0.3116, 0.3319, 0.124,
          -0.0408, 0.2231, 0.2377, 0.2502, 0.2665, 0.1111, -0.0367, 0.1963, 0.2292, 0.2413, 0.257, 0.1018, -0.0358, 0.1788, 0.2789, 0.2936, 0.3127, 0.1174,
          -0.0367, 0.1572, 0.2954, 0.311, 0.3312, 0.1236, -0.0424, 0.2828, 0.2186, 0.2301, 0.2451, 0.1612, -0.0397, 0.2297, 0.2324, 0.2447, 0.2606, 0.1574,
          -0.0372, 0.1986, 0.2641, 0.278, 0.2961, 0.1566, -0.0362, 0.1799, 0.288, 0.3032, 0.3229, 0.0094, -0.0386, 0.1416, 0.303, 0.319, 0.3397, 0.0083,
          -0.0425, 0.09, 0.2295, 0.2415, 0.2572, 0.0174, -0.0464, 0.0399, 0.2003, 0.2109, 0.2246, 0.0448, -0.0395, 0.1227, 0.2203, 0.2319, 0.2469, 0.0497,
          -0.0426, 0.0983, 0.2367, 0.2492, 0.2654, 0.0089, -0.0449, 0.0689, 0.2071, 0.218, 0.2322, 0.0494, -0.0482, 0.0683, 0.2353, 0.2477, 0.2638, 0.0417,
          -0.0459, 0.0254, 0.2456, 0.2585, 0.2753, 0.0787, -0.0372, 0.1233, 0.2679, 0.282, 0.3004, 0.0683, -0.0464, 0.0692, 0.2652, 0.2792, 0.2973, 0.0679,
          -0.0448, 0.0291, 0.2374, 0.2499, 0.2662, 0.0904, -0.037, 0.1316, 0.2842, 0.2991, 0.3186, 0.1037, -0.0411, 0.0913, 0.2363, 0.2488, 0.2649, 0.1027,
          -0.0445, 0.0685, 0.2036, 0.2143, 0.2282, 0.0871, -0.0456, 0.0325, 0.202, 0.2126, 0.2264, 0.1122, -0.0424, 0.0388, 0.2156, 0.2269, 0.2417, 0.1398,
          -0.0386, 0.1251, 0.2263, 0.2382, 0.2537, 0.1577, -0.0404, 0.1025, 0.2108, 0.2219, 0.2364, 0.1627, -0.0412, 0.0719, 0.2012, 0.2118, 0.2255, 0.1609,
          -0.0415, 0.0488, 0.226, 0.2379, 0.2533, 0.1415, -0.0414, 0.0235, 0.1651, 0.1738, 0.1851, 0.163, -0.0377, 0.3639, 0.1062, 0.1118, 0.119, 0.1718,
          -0.0284, 0.3686, 0.1155, 0.1216, 0.1295, 0.1547, -0.0029, 0.3728, 0.1459, 0.1535, 0.1635, 0.163, -0.0453, 0.3172, 0.1406, 0.148, 0.1577, 0.1867,
          -0.0366, 0.3619, 0.0961, 0.1011, 0.1077, 0.1916, -0.0091, 0.3671, 0.1068, 0.1124, 0.1197, 0.1822, -0.041, 0.352, 0.1207, 0.127, 0.1353, 0.2009,
          -0.0411, 0.338, 0.1108, 0.1166, 0.1242, 0.1998, -0.0427, 0.3185, 0.1346, 0.1417, 0.1509, 0.2029, -0.0254, 0.3613, 0.0999, 0.1052, 0.112, 0.2009,
          -0.0386, 0.3515, 0.1254, 0.132, 0.1406, 0.2065, -0.0322, 0.3566, 0.0915, 0.0963, 0.1026, 0.2168, -0.01, 0.3587, 0.1181, 0.1243, 0.1323, 0.2228,
          -0.0343, 0.3421, 0.0515, 0.0542, 0.0577, 0.2281, -0.0258, 0.3483, 0.0509, 0.0536, 0.057, 0.2182, -0.0389, 0.3313, 0.0287, 0.0302, 0.0321, 0.2265,
          -0.0399, 0.3131, 0.0825, 0.0868, 0.0924, 0.2458, -0.0355, 0.328, 0.0534, 0.0562, 0.0598, 0.2428, -0.031, 0.337, 0.0199, 0.0209, 0.0223, 0.2468,
          -0.0207, 0.3424, 0.035, 0.0368, 0.0392, 0.2557, -0.0265, 0.3316, 0.0675, 0.0711, 0.0757, 0.2562, -0.0369, 0.3122, 0.1214, 0.1278, 0.1361, 0.2625,
          -0.0314, 0.32, 0.1411, 0.1485, 0.1582, 0.2644, -0.0214, 0.3264, 0.1704, 0.1793, 0.191, 0.2711, -0.033, 0.3037, 0.1797, 0.1891, 0.2014, 0.283, -0.0248,
          0.3057, 0.1556, 0.1638, 0.1744, 0.2827, -0.0313, 0.2954, 0.1924, 0.2025, 0.2156, 0.297, -0.0113, 0.2969, 0.1609, 0.1694, 0.1804, 0.1659, -0.0413,
          0.2589, 0.1996, 0.2101, 0.2237, 0.1989, -0.0413, 0.2564, 0.1963, 0.2066, 0.2201, 0.1811, -0.0399, 0.2091, 0.2555, 0.269, 0.2865, 0.1817, -0.0342,
          0.1656, 0.2636, 0.2775, 0.2955, 0.2081, -0.04, 0.2812, 0.1743, 0.1834, 0.1954, 0.2149, -0.0367, 0.1874, 0.2521, 0.2654, 0.2826, 0.2073, -0.0352,
          0.141, 0.1947, 0.205, 0.2183, 0.2337, -0.0372, 0.2511, 0.1907, 0.2007, 0.2138, 0.227, -0.0384, 0.219, 0.1868, 0.1966, 0.2094, 0.2376, -0.0361, 0.189,
          0.2508, 0.264, 0.2812, 0.2691, -0.0352, 0.2876, 0.2144, 0.2257, 0.2404, 0.2533, -0.0388, 0.1662, 0.2129, 0.2241, 0.2387, 0.2759, -0.0363, 0.2599,
          0.1528, 0.1609, 0.1713, 0.2618, -0.0364, 0.2201, 0.1541, 0.1622, 0.1728, 0.3044, -0.0355, 0.2123, 0.1913, 0.2013, 0.2144, 0.274, -0.0361, 0.1846,
          0.2128, 0.224, 0.2385, 0.2775, -0.0398, 0.1568, 0.2096, 0.2206, 0.2349, 0.2886, -0.0346, 0.2697, 0.1529, 0.161, 0.1715, 0.3031, -0.0346, 0.2508,
          0.1872, 0.1971, 0.2099, 0.3184, -0.0374, 0.1841, 0.1735, 0.1826, 0.1945, 0.1703, -0.0355, 0.147, 0.1898, 0.1998, 0.2128, 0.174, -0.0391, 0.1234,
          0.223, 0.2347, 0.25, 0.1689, -0.0408, 0.0866, 0.2235, 0.2352, 0.2505, 0.1616, -0.0393, 0.0271, 0.1864, 0.1962, 0.2089, 0.1859, -0.0381, 0.1062,
          0.2306, 0.2427, 0.2585, 0.1898, -0.043, 0.067, 0.1923, 0.2024, 0.2156, 0.1851, -0.042, 0.0377, 0.1672, 0.176, 0.1875, 0.1848, -0.0397, 0.0175, 0.1871,
          0.1969, 0.2097, 0.2083, -0.038, 0.1199, 0.2381, 0.2507, 0.267, 0.2195, -0.042, 0.0796, 0.2026, 0.2132, 0.2271, 0.2283, -0.0399, 0.0372, 0.1911,
          0.2011, 0.2142, 0.2327, -0.0382, 0.125, 0.2299, 0.242, 0.2577, 0.2534, -0.0434, 0.0899, 0.2057, 0.2165, 0.2306, 0.2551, -0.0422, 0.0464, 0.2158,
          0.2271, 0.2419, 0.2575, -0.0409, 0.124, 0.1537, 0.1617, 0.1723, 0.2964, -0.0424, 0.1077, 0.2101, 0.2212, 0.2356, 0.2797, -0.0435, 0.0688, 0.2236,
          0.2353, 0.2506, 0.2934, -0.0429, 0.0483, 0.1936, 0.2038, 0.217, 0.3151, -0.0389, 0.14, 0.2403, 0.2529, 0.2694, 0.3, -0.0425, 0.0817, 0.214, 0.2253,
          0.2399, 0.3052, -0.0203, 0.2825, 0.1301, 0.137, 0.1459, 0.3097, -0.0302, 0.2635, 0.1713, 0.1803, 0.192, 0.3107, -0.0248, 0.272, 0.1256, 0.1322,
          0.1408, 0.3178, -0.035, 0.2362, 0.2103, 0.2213, 0.2357, 0.3165, -0.0148, 0.2756, 0.1189, 0.1251, 0.1332, 0.329, -0.0202, 0.265, 0.1655, 0.1742,
          0.1855, 0.3281, -0.0039, 0.2716, 0.168, 0.1768, 0.1883, 0.3437, -0.0336, 0.2409, 0.1827, 0.1923, 0.2048, 0.3326, -0.0273, 0.257, 0.1596, 0.168,
          0.1789, 0.3346, -0.0384, 0.211, 0.2265, 0.2385, 0.254, 0.3601, -0.0271, 0.2429, 0.211, 0.2221, 0.2365, 0.3516, -0.0058, 0.2574, 0.2132, 0.2244, 0.239,
          0.3618, -0.0375, 0.2158, 0.2184, 0.2299, 0.2448, 0.3777, -0.039, 0.2001, 0.1923, 0.2024, 0.2155, 0.3501, -0.0377, 0.1751, 0.2145, 0.2258, 0.2405,
          0.3544, -0.038, 0.1439, 0.2421, 0.2548, 0.2714, 0.3645, -0.0199, 0.2447, 0.2347, 0.2471, 0.2631, 0.3771, -0.0332, 0.2249, 0.1695, 0.1784, 0.19,
          0.3774, -0.0261, 0.2345, 0.2009, 0.2115, 0.2253, 0.3945, -0.0089, 0.2332, 0.1991, 0.2096, 0.2232, 0.3895, -0.0344, 0.2145, 0.1452, 0.1528, 0.1628,
          0.3936, -0.0235, 0.2263, 0.1675, 0.1763, 0.1878, 0.4267, -0.0374, 0.1833, 0.2275, 0.2395, 0.255, 0.4016, -0.0392, 0.1482, 0.2492, 0.2623, 0.2794,
          0.4134, -0.0311, 0.206, 0.176, 0.1852, 0.1973, 0.4165, -0.0359, 0.1959, 0.1986, 0.2091, 0.2227, 0.4251, -0.039, 0.1625, 0.2224, 0.2341, 0.2494,
          0.4106, -0.01, 0.2216, 0.1807, 0.1902, 0.2025, 0.4333, -0.0279, 0.195, 0.2021, 0.2128, 0.2266, 0.4367, -0.0328, 0.187, 0.2088, 0.2198, 0.234, 0.4419,
          -0.0218, 0.1914, 0.1959, 0.2062, 0.2196, 0.4388, -0.0356, 0.1723, 0.2131, 0.2244, 0.239, 0.4461, -0.0262, 0.1787, 0.2, 0.2106, 0.2243, 0.4526,
          -0.0011, 0.185, 0.166, 0.1748, 0.1861, 0.4478, -0.0284, 0.1461, 0.2711, 0.2853, 0.3039, 0.3217, -0.0402, 0.1216, 0.2701, 0.2843, 0.3028, 0.3157,
          -0.0431, 0.0732, 0.2628, 0.2766, 0.2946, 0.3271, -0.0429, 0.0486, 0.2331, 0.2454, 0.2613, 0.33, -0.0402, 0.0175, 0.2365, 0.2489, 0.2651, 0.3367,
          -0.0405, 0.0851, 0.2321, 0.2443, 0.2602, 0.3468, -0.0429, 0.0658, 0.1843, 0.1941, 0.2067, 0.3705, -0.0396, 0.1259, 0.2587, 0.2723, 0.29, 0.3664,
          -0.0432, 0.0415, 0.1851, 0.1949, 0.2076, 0.3695, -0.0394, 0.1042, 0.2083, 0.2192, 0.2335, 0.3733, -0.0428, 0.0677, 0.1765, 0.1858, 0.1979, 0.3918,
          -0.0407, 0.1069, 0.247, 0.26, 0.2769, 0.3959, -0.044, 0.0699, 0.2228, 0.2346, 0.2498, 0.3951, -0.0428, 0.0274, 0.1658, 0.1745, 0.1859, 0.4264, -0.04,
          0.095, 0.2448, 0.2577, 0.2744, 0.412, -0.043, 0.0728, 0.2132, 0.2244, 0.239, 0.4132, -0.0418, 0.0299, 0.1699, 0.1788, 0.1905, 0.4261, -0.0375, 0.1399,
          0.2357, 0.2481, 0.2643, 0.426, -0.0389, 0.0536, 0.214, 0.2253, 0.2399, 0.4259, -0.039, 0.0287, 0.154, 0.1621, 0.1726, 0.4384, -0.034, 0.1346, 0.2934,
          0.3089, 0.329, 0.447, -0.026, 0.1096, 0.235, 0.2473, 0.2634, 0.438, -0.0344, 0.1018, 0.2279, 0.2398, 0.2554, 0.443, -0.0237, 0.0683, 0.2286, 0.2406,
          0.2563, 0.4504, -0.0088, 0.0852, 0.2662, 0.2802, 0.2984, 0.4353, -0.0337, 0.0666, 0.2394, 0.252, 0.2684, 0.4466, -0.0113, 0.0665, 0.2078, 0.2188,
          0.233, 0.4355, -0.0341, 0.044, 0.17, 0.179, 0.1906, 0.4422, -0.0238, 0.0476, 0.1746, 0.1838, 0.1957, 0.4453, 0.0013, 0.0506, 0.2062, 0.217, 0.2311,
          0.4401, -0.0207, 0.0143, 0.1031, 0.1085, 0.1156, 0.4445, -0.0073, 0.0166, 0.1597, 0.1681, 0.179, 0.4513, -0.0169, 0.1693, 0.2245, 0.2363, 0.2517,
          0.4593, 0.0096, 0.1557, 0.2384, 0.251, 0.2673, 0.4508, -0.0193, 0.1355, 0.2483, 0.2614, 0.2784, 0.4502, -0.0162, 0.1091, 0.2355, 0.2479, 0.264,
          0.4505, 0.0161, 0.0634, 0.2631, 0.2769, 0.2949, 0.0199, 0.0392, 0.3964, 0.1858, 0.1955, 0.2083, 0.0097, 0.0464, 0.401, 0.1962, 0.2065, 0.2199, 0.0092,
          0.0648, 0.4058, 0.217, 0.2284, 0.2433, 0.0104, 0.1063, 0.407, 0.2122, 0.2233, 0.2379, 0.0114, 0.0084, 0.3887, 0.0792, 0.0834, 0.0888, 0.0104, 0.0279,
          0.3926, 0.1361, 0.1432, 0.1526, 0.0407, 0.0529, 0.3978, 0.2463, 0.2593, 0.2761, 0.0264, 0.0877, 0.4065, 0.2285, 0.2405, 0.2562, 0.0387, 0.1181,
          0.4061, 0.3081, 0.3244, 0.3455, 0.0263, 0.161, 0.4071, 0.3076, 0.3238, 0.3448, 0.0314, 0.0217, 0.3895, 0.1373, 0.1446, 0.154, 0.0583, 0.0711, 0.3992,
          0.2228, 0.2346, 0.2498, 0.05, 0.0856, 0.4029, 0.2546, 0.268, 0.2855, 0.0709, 0.0887, 0.4023, 0.1941, 0.2043, 0.2176, 0.0516, 0.1428, 0.4079, 0.3491,
          0.3675, 0.3913, 0.0667, 0.0446, 0.3875, 0.2091, 0.2201, 0.2344, 0.0889, 0.0715, 0.3934, 0.164, 0.1727, 0.1839, 0.0978, 0.1178, 0.3996, 0.29, 0.3053,
          0.3252, 0.1057, 0.1411, 0.4005, 0.2189, 0.2304, 0.2454, 0.081, 0.0316, 0.3832, 0.1367, 0.1439, 0.1532, 0.0959, 0.0813, 0.3942, 0.2099, 0.2209, 0.2353,
          0.0989, 0.0464, 0.3839, 0.1329, 0.1399, 0.149, 0.1316, 0.1254, 0.3918, 0.2386, 0.2511, 0.2674, 0.1295, 0.1439, 0.3939, 0.2146, 0.2259, 0.2405, 0.1229,
          0.064, 0.3873, 0.1273, 0.134, 0.1427, 0.123, 0.088, 0.3896, 0.1839, 0.1936, 0.2061, 0.1426, 0.0458, 0.3826, 0.1511, 0.159, 0.1694, 0.1413, 0.068,
          0.3839, 0.1508, 0.1588, 0.1691, 0.1446, 0.1089, 0.386, 0.2374, 0.2499, 0.2661, 0.0146, 0.1734, 0.4067, 0.2817, 0.2965, 0.3158, 0.0225, 0.1974, 0.4002,
          0.227, 0.2389, 0.2545, 0.0152, 0.2217, 0.3922, 0.3146, 0.3311, 0.3527, 0.0111, 0.236, 0.389, 0.3508, 0.3693, 0.3933, 0.0097, 0.2665, 0.3767, 0.3385,
          0.3563, 0.3794, 0.0087, 0.2776, 0.366, 0.2764, 0.291, 0.3099, 0.0276, 0.2315, 0.3861, 0.3159, 0.3326, 0.3542, 0.0261, 0.2746, 0.3674, 0.2975, 0.3132,
          0.3336, 0.0273, 0.2886, 0.3571, 0.3347, 0.3523, 0.3753, 0.0573, 0.1588, 0.4062, 0.3239, 0.341, 0.3631, 0.0446, 0.1933, 0.3973, 0.2526, 0.2659, 0.2832,
          0.0445, 0.2169, 0.3877, 0.3364, 0.3542, 0.3772, 0.0524, 0.2383, 0.3826, 0.3637, 0.3828, 0.4077, 0.0522, 0.2534, 0.3779, 0.3266, 0.3438, 0.3662,
          0.0598, 0.2601, 0.3731, 0.2858, 0.3009, 0.3204, 0.0491, 0.2851, 0.359, 0.3346, 0.3522, 0.3751, 0.0777, 0.1609, 0.4036, 0.26, 0.2737, 0.2915, 0.0688,
          0.1981, 0.3939, 0.2482, 0.2613, 0.2783, 0.0714, 0.2169, 0.3845, 0.376, 0.3958, 0.4216, 0.0749, 0.2719, 0.3611, 0.2623, 0.2761, 0.2941, 0.0835, 0.2547,
          0.3714, 0.2793, 0.294, 0.3131, 0.0956, 0.2919, 0.3575, 0.2766, 0.2911, 0.3101, 0.1045, 0.1605, 0.3978, 0.2847, 0.2997, 0.3192, 0.0876, 0.2022, 0.388,
          0.3148, 0.3314, 0.3529, 0.1045, 0.2281, 0.3759, 0.3084, 0.3246, 0.3457, 0.1078, 0.2572, 0.3693, 0.3418, 0.3598, 0.3831, 0.1075, 0.2721, 0.3611, 0.271,
          0.2853, 0.3038, 0.1139, 0.2875, 0.3571, 0.2857, 0.3007, 0.3203, 0.1178, 0.2281, 0.3734, 0.2803, 0.295, 0.3142, 0.1264, 0.2973, 0.3537, 0.3511, 0.3696,
          0.3936, 0.139, 0.1604, 0.3895, 0.3117, 0.3281, 0.3494, 0.1232, 0.1939, 0.3854, 0.3409, 0.3589, 0.3822, 0.1428, 0.1988, 0.3769, 0.3195, 0.3363, 0.3582,
          0.1401, 0.2201, 0.3673, 0.3008, 0.3166, 0.3372, 0.1421, 0.2403, 0.3634, 0.3374, 0.3551, 0.3782, 0.149, 0.2529, 0.3568, 0.2465, 0.2595, 0.2763, 0.1335,
          0.2662, 0.3545, 0.3151, 0.3317, 0.3532, 0.1514, 0.2623, 0.352, 0.2549, 0.2683, 0.2857, 0.0081, 0.3145, 0.3436, 0.356, 0.3747, 0.3991, 0.0105, 0.3843,
          0.3029, 0.3963, 0.4172, 0.4443, 0.0277, 0.2988, 0.352, 0.4083, 0.4297, 0.4577, 0.0286, 0.3324, 0.3308, 0.3743, 0.394, 0.4196, 0.0255, 0.3597, 0.3165,
          0.3232, 0.3402, 0.3623, 0.0663, 0.3338, 0.3397, 0.3508, 0.3693, 0.3933, 0.0473, 0.3374, 0.3312, 0.3254, 0.3425, 0.3648, 0.0485, 0.3826, 0.3094, 0.318,
          0.3348, 0.3565, 0.0605, 0.3012, 0.3557, 0.3538, 0.3724, 0.3966, 0.0659, 0.3644, 0.3231, 0.2981, 0.3138, 0.3342, 0.0658, 0.3841, 0.3089, 0.3654,
          0.3847, 0.4097, 0.0679, 0.3267, 0.3441, 0.3898, 0.4104, 0.437, 0.0905, 0.3309, 0.3424, 0.2899, 0.3052, 0.325, 0.0853, 0.3568, 0.3263, 0.2978, 0.3134,
          0.3338, 0.1059, 0.312, 0.3514, 0.2744, 0.2888, 0.3076, 0.1243, 0.3331, 0.3376, 0.2735, 0.2879, 0.3066, 0.111, 0.3792, 0.3082, 0.4098, 0.4314, 0.4594,
          0.1219, 0.3199, 0.3469, 0.3042, 0.3202, 0.341, 0.1396, 0.33, 0.3335, 0.3001, 0.3159, 0.3364, 0.1272, 0.3553, 0.3244, 0.3801, 0.4001, 0.4261, 0.1254,
          0.3778, 0.306, 0.3609, 0.3799, 0.4046, 0.1432, 0.3081, 0.3432, 0.4627, 0.487, 0.5187, 0.1586, 0.3555, 0.3156, 0.2564, 0.2699, 0.2875, 0.0105, 0.3936,
          0.2962, 0.3813, 0.4013, 0.4274, 0.0098, 0.4023, 0.2882, 0.3604, 0.3794, 0.404, 0.0245, 0.426, 0.2751, 0.3482, 0.3665, 0.3904, 0.0189, 0.4598, 0.246,
          0.2798, 0.2945, 0.3136, 0.0504, 0.3949, 0.3009, 0.3555, 0.3742, 0.3985, 0.0502, 0.4072, 0.2891, 0.3667, 0.386, 0.4111, 0.0468, 0.4269, 0.2745, 0.3237,
          0.3407, 0.3628, 0.0319, 0.4441, 0.2573, 0.3044, 0.3204, 0.3412, 0.0676, 0.4215, 0.2758, 0.4453, 0.4688, 0.4992, 0.0726, 0.431, 0.2611, 0.4617, 0.486,
          0.5175, 0.083, 0.4037, 0.2921, 0.4315, 0.4542, 0.4837, 0.086, 0.4193, 0.2765, 0.4505, 0.4743, 0.5051, 0.09, 0.4298, 0.2602, 0.418, 0.44, 0.4686,
          0.0831, 0.44, 0.2441, 0.4588, 0.4829, 0.5143, 0.115, 0.3901, 0.2994, 0.3899, 0.4104, 0.437, 0.1084, 0.4014, 0.2853, 0.3747, 0.3944, 0.42, 0.1032,
          0.4297, 0.2542, 0.3436, 0.3616, 0.3851, 0.0918, 0.4476, 0.2265, 0.4061, 0.4275, 0.4553, 0.1015, 0.4519, 0.2148, 0.4285, 0.4511, 0.4804, 0.1267,
          0.4155, 0.2548, 0.4037, 0.425, 0.4526, 0.1256, 0.4335, 0.226, 0.413, 0.4347, 0.463, 0.1202, 0.46, 0.1816, 0.3886, 0.4091, 0.4357, 0.1253, 0.4623,
          0.1688, 0.3493, 0.3677, 0.3916, 0.1424, 0.396, 0.278, 0.3284, 0.3456, 0.3681, 0.1413, 0.4015, 0.2674, 0.3715, 0.391, 0.4164, 0.1433, 0.4281, 0.212,
          0.4052, 0.4265, 0.4542, 0.12, 0.4512, 0.1968, 0.4281, 0.4507, 0.48, 0.1489, 0.4419, 0.1802, 0.4127, 0.4344, 0.4627, 0.1374, 0.456, 0.165, 0.3719,
          0.3915, 0.4169, 0.0074, 0.471, 0.2387, 0.2775, 0.2921, 0.3111, 0.007, 0.5095, 0.1616, 0.2712, 0.2855, 0.304, 0.0233, 0.4753, 0.2183, 0.342, 0.36,
          0.3834, 0.0271, 0.4891, 0.1925, 0.2956, 0.3111, 0.3314, 0.0251, 0.4958, 0.1774, 0.2436, 0.2565, 0.2731, 0.0539, 0.4567, 0.2285, 0.4102, 0.4318,
          0.4598, 0.0468, 0.4617, 0.2242, 0.4168, 0.4388, 0.4673, 0.0444, 0.4726, 0.2124, 0.4045, 0.4258, 0.4535, 0.0469, 0.4842, 0.1921, 0.3138, 0.3303,
          0.3518, 0.044, 0.4909, 0.1771, 0.2643, 0.2783, 0.2963, 0.0458, 0.4967, 0.1411, 0.2496, 0.2628, 0.2798, 0.07, 0.4628, 0.2093, 0.4204, 0.4425, 0.4713,
          0.0662, 0.4735, 0.1956, 0.3548, 0.3735, 0.3977, 0.06, 0.4869, 0.1706, 0.2947, 0.3102, 0.3303, 0.0655, 0.4889, 0.1593, 0.2578, 0.2714, 0.289, 0.0884,
          0.4639, 0.1982, 0.359, 0.3779, 0.4024, 0.0828, 0.4752, 0.1821, 0.3052, 0.3213, 0.3421, 0.0992, 0.4713, 0.171, 0.2601, 0.2738, 0.2916, 0.0847, 0.481,
          0.1632, 0.2427, 0.2555, 0.2721, 0.0885, 0.4807, 0.1503, 0.2391, 0.2517, 0.2681, 0.1572, 0.4489, 0.1239, 0.3419, 0.3599, 0.3833, 0.0092, 0.508, 0.0838,
          0.3118, 0.3282, 0.3496, 0.0086, 0.5122, 0.0459, 0.3515, 0.37, 0.3941, -0.0003, 0.5221, 0.0215, 0.3337, 0.3513, 0.3741, 0.0218, 0.5067, 0.1378, 0.3114,
          0.3278, 0.3492, 0.0323, 0.5012, 0.1246, 0.3013, 0.3172, 0.3378, 0.0214, 0.5031, 0.0969, 0.2812, 0.296, 0.3152, 0.0322, 0.5019, 0.0751, 0.3166, 0.3333,
          0.3549, 0.0416, 0.5038, 0.0438, 0.2517, 0.265, 0.2822, 0.0178, 0.5169, 0.0169, 0.2558, 0.2692, 0.2867, 0.0542, 0.4997, 0.062, 0.2486, 0.2617, 0.2787,
          0.0654, 0.4919, 0.1194, 0.2177, 0.2292, 0.2441, 0.0576, 0.5063, 0.0122, 0.2421, 0.2548, 0.2714, 0.0752, 0.5041, 0.0179, 0.2716, 0.2859, 0.3045,
          0.0889, 0.4861, 0.1163, 0.1985, 0.2089, 0.2225, 0.077, 0.4913, 0.0866, 0.2532, 0.2665, 0.2838, 0.0929, 0.4877, 0.0825, 0.2112, 0.2223, 0.2367, 0.0842,
          0.4952, 0.0661, 0.278, 0.2927, 0.3117, 0.1179, 0.4709, 0.1353, 0.304, 0.32, 0.3408, 0.111, 0.49, 0.0554, 0.2179, 0.2294, 0.2443, 0.1003, 0.4931,
          0.0598, 0.2315, 0.2437, 0.2595, 0.106, 0.499, 0.0187, 0.2637, 0.2776, 0.2956, 0.1141, 0.4743, 0.1052, 0.2621, 0.2759, 0.2939, 0.1297, 0.4699, 0.0945,
          0.2669, 0.2809, 0.2992, 0.1148, 0.4784, 0.0816, 0.2234, 0.2352, 0.2505, 0.1186, 0.4932, 0.0285, 0.2685, 0.2827, 0.301, 0.1418, 0.4631, 0.094, 0.3071,
          0.3233, 0.3443, 0.1285, 0.4759, 0.0673, 0.2858, 0.3008, 0.3204, 0.1422, 0.4708, 0.0429, 0.2634, 0.2773, 0.2953, 0.144, 0.4751, 0.0249, 0.2485, 0.2616,
          0.2786, 0.1717, 0.1254, 0.3873, 0.2409, 0.2536, 0.2701, 0.1606, 0.1451, 0.3899, 0.281, 0.2958, 0.3151, 0.1675, 0.0222, 0.3777, 0.1333, 0.1404, 0.1495,
          0.1552, 0.0527, 0.3819, 0.1729, 0.182, 0.1939, 0.1634, 0.1058, 0.3841, 0.2096, 0.2206, 0.235, 0.1959, 0.0408, 0.3711, 0.1345, 0.1416, 0.1508, 0.1778,
          0.0509, 0.3754, 0.2061, 0.2169, 0.231, 0.1699, 0.0872, 0.3818, 0.1857, 0.1954, 0.2081, 0.1767, 0.1447, 0.3857, 0.242, 0.2547, 0.2713, 0.1902, 0.0087,
          0.3719, 0.1092, 0.1149, 0.1224, 0.1954, 0.0689, 0.3763, 0.1903, 0.2003, 0.2133, 0.1891, 0.0916, 0.3798, 0.1827, 0.1923, 0.2048, 0.234, 0.0415, 0.3602,
          0.1632, 0.1718, 0.183, 0.2231, 0.0793, 0.3705, 0.1551, 0.1632, 0.1738, 0.212, 0.1244, 0.3841, 0.2129, 0.2241, 0.2386, 0.2151, 0.1421, 0.3818, 0.1977,
          0.2081, 0.2216, 0.2163, 0.0101, 0.3641, 0.1811, 0.1906, 0.203, 0.2278, 0.0956, 0.3735, 0.1766, 0.1859, 0.198, 0.2418, 0.1312, 0.3748, 0.2239, 0.2357,
          0.251, 0.2369, 0.1437, 0.3762, 0.2053, 0.2161, 0.2302, 0.2243, 0.015, 0.36, 0.2156, 0.227, 0.2417, 0.2333, 0.0727, 0.3657, 0.1811, 0.1906, 0.203,
          0.2408, 0.1058, 0.3708, 0.2136, 0.2249, 0.2395, 0.2573, 0.0043, 0.3409, 0.1693, 0.1782, 0.1898, 0.2519, 0.0269, 0.3495, 0.1689, 0.1778, 0.1894,
          0.2495, 0.0502, 0.3535, 0.1657, 0.1745, 0.1858, 0.2561, 0.0869, 0.3544, 0.247, 0.26, 0.2768, 0.2497, 0.142, 0.3692, 0.2501, 0.2632, 0.2804, 0.2554,
          0.1226, 0.3646, 0.2603, 0.2741, 0.2919, 0.2741, 0.0273, 0.3361, 0.1382, 0.1455, 0.1549, 0.261, 0.0655, 0.3476, 0.2327, 0.245, 0.2609, 0.2741, 0.0907,
          0.346, 0.2408, 0.2535, 0.27, 0.275, 0.1405, 0.3503, 0.3275, 0.3448, 0.3672, 0.2813, 0.0145, 0.3259, 0.1932, 0.2033, 0.2165, 0.281, 0.0654, 0.3366,
          0.2298, 0.2419, 0.2576, 0.2886, 0.142, 0.3423, 0.2937, 0.3092, 0.3293, 0.2967, 0.0621, 0.3239, 0.2115, 0.2226, 0.2371, 0.2939, 0.0924, 0.3321, 0.203,
          0.2137, 0.2276, 0.3039, 0.1411, 0.3307, 0.2483, 0.2614, 0.2784, 0.1725, 0.163, 0.3802, 0.2456, 0.2586, 0.2754, 0.1725, 0.2156, 0.3623, 0.324, 0.341,
          0.3632, 0.1554, 0.2914, 0.3474, 0.289, 0.3042, 0.3239, 0.1768, 0.1795, 0.3753, 0.2699, 0.2841, 0.3026, 0.1772, 0.2361, 0.3558, 0.2804, 0.2951, 0.3143,
          0.1764, 0.2578, 0.3467, 0.1396, 0.147, 0.1565, 0.1822, 0.2851, 0.3412, 0.2533, 0.2666, 0.2839, 0.1871, 0.2923, 0.3381, 0.3125, 0.3289, 0.3503, 0.1885,
          0.1963, 0.366, 0.3425, 0.3605, 0.384, 0.2136, 0.197, 0.3626, 0.3196, 0.3364, 0.3582, 0.1971, 0.2307, 0.3554, 0.2533, 0.2667, 0.284, 0.1977, 0.2532,
          0.3472, 0.1705, 0.1795, 0.1912, 0.2162, 0.1707, 0.3721, 0.2604, 0.2741, 0.292, 0.2251, 0.207, 0.3564, 0.3559, 0.3746, 0.3989, 0.2131, 0.2348, 0.3491,
          0.269, 0.2832, 0.3016, 0.2156, 0.2529, 0.3429, 0.1138, 0.1198, 0.1276, 0.2127, 0.2679, 0.3406, 0.2039, 0.2146, 0.2285, 0.2166, 0.3061, 0.3258, 0.3493,
          0.3677, 0.3916, 0.2342, 0.1599, 0.3721, 0.2668, 0.2809, 0.2991, 0.2294, 0.1833, 0.3621, 0.3304, 0.3477, 0.3703, 0.2333, 0.216, 0.3499, 0.287, 0.3021,
          0.3218, 0.2393, 0.2326, 0.3388, 0.2365, 0.2489, 0.2651, 0.2355, 0.2556, 0.3338, 0.1865, 0.1963, 0.209, 0.2391, 0.2808, 0.3253, 0.2729, 0.2873, 0.3059,
          0.232, 0.2947, 0.3234, 0.4262, 0.4486, 0.4778, 0.2461, 0.2937, 0.3128, 0.4161, 0.438, 0.4665, 0.2527, 0.1592, 0.3622, 0.2563, 0.2698, 0.2874, 0.2423,
          0.1909, 0.351, 0.3196, 0.3364, 0.3583, 0.2525, 0.1951, 0.3412, 0.3295, 0.3469, 0.3694, 0.2612, 0.2133, 0.3309, 0.2867, 0.3018, 0.3214, 0.2487, 0.2542,
          0.3243, 0.2021, 0.2127, 0.2265, 0.2683, 0.1539, 0.3501, 0.3257, 0.3428, 0.3651, 0.2809, 0.1703, 0.3352, 0.3137, 0.3302, 0.3517, 0.2613, 0.2464,
          0.3147, 0.2371, 0.2496, 0.2658, 0.2821, 0.2179, 0.3128, 0.2424, 0.2551, 0.2717, 0.2739, 0.255, 0.3039, 0.2911, 0.3064, 0.3264, 0.2685, 0.2803, 0.2963,
          0.2891, 0.3043, 0.3241, 0.2847, 0.1566, 0.3395, 0.3418, 0.3598, 0.3832, 0.2881, 0.2013, 0.3182, 0.27, 0.2842, 0.3027, 0.2977, 0.1847, 0.3161, 0.2624,
          0.2762, 0.2942, 0.2883, 0.2424, 0.3014, 0.2973, 0.313, 0.3333, 0.1666, 0.3335, 0.326, 0.2002, 0.2108, 0.2245, 0.1694, 0.3423, 0.3216, 0.2259, 0.2378,
          0.2532, 0.1575, 0.3834, 0.2852, 0.2814, 0.2962, 0.3154, 0.166, 0.3129, 0.3331, 0.2286, 0.2406, 0.2563, 0.1852, 0.359, 0.3039, 0.3038, 0.3198, 0.3406,
          0.2042, 0.3369, 0.3151, 0.2303, 0.2424, 0.2582, 0.2166, 0.3338, 0.3117, 0.2561, 0.2696, 0.2871, 0.2103, 0.3501, 0.302, 0.2363, 0.2488, 0.2649, 0.2465,
          0.3188, 0.2953, 0.2756, 0.2901, 0.309, 0.2975, 0.2851, 0.27, 0.2591, 0.2727, 0.2904, 0.3182, 0.2193, 0.2881, 0.314, 0.3305, 0.352, 0.3009, 0.2579,
          0.2846, 0.4243, 0.4467, 0.4757, 0.2907, 0.2834, 0.2774, 0.293, 0.3084, 0.3284, 0.1517, 0.4046, 0.2433, 0.3912, 0.4118, 0.4386, 0.1548, 0.4178, 0.2149,
          0.3382, 0.356, 0.3791, 0.1735, 0.4235, 0.1731, 0.3531, 0.3716, 0.3958, 0.162, 0.4384, 0.1572, 0.3614, 0.3804, 0.4052, 0.1768, 0.3713, 0.2918, 0.3296,
          0.347, 0.3695, 0.1898, 0.3792, 0.2707, 0.2808, 0.2956, 0.3148, 0.1775, 0.3923, 0.2497, 0.3135, 0.33, 0.3514, 0.1753, 0.3983, 0.2337, 0.3335, 0.3511,
          0.3739, 0.1767, 0.4039, 0.219, 0.2474, 0.2604, 0.2774, 0.1696, 0.4144, 0.1981, 0.3203, 0.3372, 0.3591, 0.1874, 0.4031, 0.1963, 0.1908, 0.2009, 0.2139,
          0.1875, 0.4159, 0.1702, 0.239, 0.2516, 0.268, 0.2014, 0.364, 0.29, 0.3197, 0.3366, 0.3584, 0.2052, 0.3723, 0.2734, 0.2632, 0.2771, 0.2951, 0.1983,
          0.3787, 0.2604, 0.271, 0.2852, 0.3038, 0.1973, 0.388, 0.2223, 0.2679, 0.282, 0.3003, 0.2001, 0.3948, 0.1959, 0.1796, 0.1891, 0.2014, 0.2342, 0.3358,
          0.2959, 0.2863, 0.3014, 0.321, 0.2209, 0.3715, 0.2436, 0.2601, 0.2738, 0.2916, 0.2148, 0.3803, 0.2144, 0.1862, 0.196, 0.2087, 0.2195, 0.3881, 0.1786,
          0.1439, 0.1515, 0.1613, 0.2123, 0.3967, 0.1623, 0.1782, 0.1876, 0.1998, 0.2264, 0.357, 0.2802, 0.2816, 0.2965, 0.3157, 0.2402, 0.3444, 0.2759, 0.31,
          0.3263, 0.3475, 0.2311, 0.3617, 0.2521, 0.2987, 0.3145, 0.3349, 0.2376, 0.3622, 0.236, 0.243, 0.2558, 0.2724, 0.2303, 0.3785, 0.1835, 0.1682, 0.177,
          0.1885, 0.2503, 0.3683, 0.1738, 0.1891, 0.1991, 0.212, 0.2365, 0.3877, 0.1571, 0.2244, 0.2362, 0.2516, 0.2514, 0.3356, 0.2655, 0.2865, 0.3016, 0.3212,
          0.2496, 0.3445, 0.2493, 0.2755, 0.29, 0.3089, 0.2549, 0.344, 0.2414, 0.2249, 0.2368, 0.2522, 0.2441, 0.3604, 0.2113, 0.2076, 0.2185, 0.2327, 0.2528,
          0.359, 0.1991, 0.2083, 0.2193, 0.2336, 0.2534, 0.3802, 0.1499, 0.209, 0.22, 0.2343, 0.2624, 0.3145, 0.2794, 0.1941, 0.2044, 0.2176, 0.2594, 0.3291,
          0.2646, 0.2727, 0.287, 0.3057, 0.2758, 0.3267, 0.2506, 0.2919, 0.3073, 0.3273, 0.2731, 0.3378, 0.215, 0.2322, 0.2444, 0.2603, 0.263, 0.3566, 0.1923,
          0.2114, 0.2225, 0.2369, 0.2704, 0.3622, 0.1635, 0.1312, 0.1381, 0.147, 0.2816, 0.3082, 0.2668, 0.2366, 0.2491, 0.2653, 0.2984, 0.3079, 0.2494, 0.2272,
          0.2391, 0.2547, 0.2998, 0.3203, 0.2289, 0.3271, 0.3443, 0.3667, 0.303, 0.3216, 0.2176, 0.3428, 0.3608, 0.3843, 0.2845, 0.3405, 0.1953, 0.2139, 0.2252,
          0.2398, 0.2905, 0.3415, 0.1778, 0.2044, 0.2152, 0.2292, 0.3013, 0.3411, 0.1592, 0.1299, 0.1368, 0.1457, 0.2837, 0.3637, 0.1445, 0.1038, 0.1093,
          0.1164, 0.1684, 0.4521, 0.0809, 0.2705, 0.2848, 0.3033, 0.1742, 0.435, 0.1369, 0.3699, 0.3894, 0.4147, 0.1781, 0.4427, 0.0926, 0.3482, 0.3665, 0.3903,
          0.1798, 0.4446, 0.0717, 0.2575, 0.2711, 0.2887, 0.1826, 0.4472, 0.0459, 0.2865, 0.3015, 0.3211, 0.1965, 0.416, 0.1415, 0.3079, 0.3241, 0.3452, 0.2157,
          0.4073, 0.1247, 0.2718, 0.2861, 0.3047, 0.1991, 0.4231, 0.1038, 0.2911, 0.3064, 0.3263, 0.1897, 0.4342, 0.0876, 0.3214, 0.3384, 0.3604, 0.2045,
          0.4318, 0.0623, 0.2657, 0.2797, 0.2979, 0.2274, 0.4146, 0.0804, 0.3144, 0.3309, 0.3524, 0.2186, 0.4252, 0.0502, 0.2741, 0.2885, 0.3073, 0.2348,
          0.3974, 0.1222, 0.2555, 0.2689, 0.2864, 0.2434, 0.3993, 0.0959, 0.2593, 0.2729, 0.2907, 0.2313, 0.4158, 0.0579, 0.3068, 0.323, 0.344, 0.2485, 0.4047,
          0.0465, 0.2366, 0.2491, 0.2653, 0.2332, 0.4247, 0.0259, 0.199, 0.2095, 0.2231, 0.2124, 0.441, 0.0075, 0.2651, 0.2791, 0.2972, 0.2605, 0.3906, 0.1045,
          0.2795, 0.2942, 0.3133, 0.256, 0.3961, 0.0751, 0.2353, 0.2477, 0.2638, 0.2516, 0.4107, 0.0228, 0.1902, 0.2003, 0.2133, 0.262, 0.4077, 0.0132, 0.2673,
          0.2813, 0.2996, 0.2718, 0.3837, 0.104, 0.3218, 0.3387, 0.3607, 0.2835, 0.37, 0.1174, 0.2936, 0.3091, 0.3292, 0.2671, 0.3927, 0.0617, 0.2296, 0.2417,
          0.2574, 0.2747, 0.3909, 0.0356, 0.2256, 0.2375, 0.2529, 0.2998, 0.3522, 0.1419, 0.0917, 0.0965, 0.1028, 0.3028, 0.3567, 0.118, 0.1755, 0.1847, 0.1967,
          0.2827, 0.3776, 0.0918, 0.2387, 0.2513, 0.2676, 0.2997, 0.3721, 0.0708, 0.2249, 0.2367, 0.2521, 0.2898, 0.3806, 0.0571, 0.2411, 0.2538, 0.2703,
          0.3121, 0.3787, 0.0175, 0.2336, 0.2459, 0.2619, 0.159, 0.4597, 0.0642, 0.2071, 0.218, 0.2321, 0.16, 0.4653, 0.0287, 0.2639, 0.2778, 0.2958, 0.1903,
          0.4497, 0.0187, 0.2937, 0.3092, 0.3293, 0.2976, 0.0746, 0.3257, 0.209, 0.22, 0.2343, 0.3081, 0.1049, 0.3258, 0.2283, 0.2404, 0.256, 0.2935, 0.0279,
          0.3139, 0.183, 0.1926, 0.2051, 0.3069, 0.03, 0.3008, 0.1662, 0.175, 0.1863, 0.3179, 0.0501, 0.298, 0.1348, 0.1419, 0.1511, 0.3204, 0.0686, 0.3003,
          0.1972, 0.2075, 0.221, 0.3182, 0.1422, 0.3184, 0.179, 0.1884, 0.2006, 0.3272, 0.1023, 0.307, 0.217, 0.2284, 0.2433, 0.3314, 0.1438, 0.3043, 0.2253,
          0.2372, 0.2526, 0.3385, 0.1006, 0.2994, 0.2521, 0.2654, 0.2827, 0.3429, 0.1409, 0.2949, 0.3238, 0.3408, 0.363, 0.3177, 0.1594, 0.3156, 0.2345, 0.2468,
          0.2629, 0.3207, 0.1821, 0.3009, 0.2675, 0.2816, 0.2999, 0.3268, 0.1977, 0.2912, 0.2698, 0.2839, 0.3024, 0.3095, 0.0121, 0.289, 0.1688, 0.1776, 0.1892,
          0.3247, 0.0151, 0.2784, 0.1115, 0.1174, 0.125, 0.3368, 0.0673, 0.2881, 0.2298, 0.2419, 0.2577, 0.3506, 0.0443, 0.2693, 0.1253, 0.1319, 0.1405, 0.3556,
          0.0816, 0.2766, 0.2667, 0.2808, 0.299, 0.364, 0.0879, 0.2727, 0.2616, 0.2754, 0.2933, 0.3674, 0.1082, 0.2748, 0.2547, 0.2681, 0.2855, 0.361, 0.1201,
          0.2801, 0.3159, 0.3325, 0.3541, 0.3569, 0.1481, 0.2782, 0.3492, 0.3676, 0.3915, 0.3565, 0.0282, 0.2609, 0.1445, 0.1522, 0.162, 0.3653, 0.0568, 0.2646,
          0.1749, 0.1841, 0.196, 0.38, 0.0452, 0.254, 0.1747, 0.1838, 0.1958, 0.3801, 0.0802, 0.2612, 0.2063, 0.2172, 0.2313, 0.3891, 0.125, 0.2607, 0.2281,
          0.2401, 0.2557, 0.388, 0.1413, 0.2597, 0.2586, 0.2722, 0.2899, 0.3831, 0.0192, 0.2447, 0.2043, 0.2151, 0.229, 0.3987, 0.0798, 0.2467, 0.2262, 0.2381,
          0.2535, 0.3896, 0.1058, 0.256, 0.1716, 0.1807, 0.1924, 0.4031, 0.123, 0.2459, 0.2346, 0.2469, 0.263, 0.4021, 0.1406, 0.2469, 0.2924, 0.3078, 0.3278,
          0.4184, 0.009, 0.2226, 0.1488, 0.1566, 0.1668, 0.4087, 0.0355, 0.232, 0.1587, 0.1671, 0.1779, 0.4167, 0.1295, 0.2337, 0.3107, 0.3271, 0.3484, 0.4152,
          0.0551, 0.2316, 0.183, 0.1927, 0.2052, 0.4185, 0.0853, 0.2333, 0.2895, 0.3048, 0.3246, 0.4234, 0.1046, 0.2314, 0.3272, 0.3444, 0.3668, 0.4312, 0.1443,
          0.2176, 0.2702, 0.2844, 0.3029, 0.4376, 0.0141, 0.2087, 0.1729, 0.182, 0.1939, 0.4325, 0.0365, 0.2185, 0.1891, 0.199, 0.212, 0.4316, 0.0781, 0.2222,
          0.2677, 0.2818, 0.3001, 0.4419, 0.1149, 0.2141, 0.2986, 0.3144, 0.3348, 0.4413, 0.0295, 0.2098, 0.2032, 0.2139, 0.2278, 0.4382, 0.055, 0.2139, 0.2059,
          0.2168, 0.2309, 0.4468, 0.01, 0.1973, 0.1478, 0.1556, 0.1657, 0.4514, 0.0511, 0.1959, 0.2345, 0.2469, 0.2629, 0.3154, 0.2328, 0.2862, 0.3567, 0.3755,
          0.3999, 0.3081, 0.2698, 0.2727, 0.33, 0.3474, 0.37, 0.33, 0.2591, 0.2576, 0.3319, 0.3494, 0.3721, 0.3236, 0.2733, 0.2549, 0.2296, 0.2416, 0.2573,
          0.307, 0.3109, 0.2363, 0.2826, 0.2975, 0.3168, 0.3418, 0.1607, 0.2891, 0.3234, 0.3404, 0.3626, 0.3363, 0.2039, 0.2795, 0.3215, 0.3384, 0.3604, 0.3304,
          0.242, 0.265, 0.2869, 0.302, 0.3216, 0.3382, 0.2745, 0.2388, 0.2406, 0.2533, 0.2697, 0.3361, 0.2849, 0.2316, 0.2857, 0.3007, 0.3202, 0.3411, 0.3023,
          0.1892, 0.2097, 0.2207, 0.2351, 0.3468, 0.1856, 0.2757, 0.3176, 0.3343, 0.356, 0.3575, 0.1648, 0.2751, 0.355, 0.3737, 0.398, 0.3388, 0.2269, 0.2622,
          0.2228, 0.2346, 0.2498, 0.3484, 0.2359, 0.2465, 0.3232, 0.3402, 0.3623, 0.3561, 0.2499, 0.2293, 0.3474, 0.3656, 0.3894, 0.3563, 0.259, 0.2225, 0.2797,
          0.2944, 0.3135, 0.3589, 0.2666, 0.209, 0.2727, 0.2871, 0.3057, 0.3533, 0.2898, 0.189, 0.1668, 0.1755, 0.1869, 0.3671, 0.2907, 0.1591, 0.1814, 0.1909,
          0.2034, 0.3547, 0.1827, 0.2695, 0.3501, 0.3685, 0.3925, 0.3748, 0.1699, 0.2598, 0.3067, 0.3229, 0.3439, 0.365, 0.1981, 0.2511, 0.3397, 0.3576, 0.3808,
          0.3614, 0.2153, 0.2474, 0.2971, 0.3127, 0.333, 0.3776, 0.2151, 0.2301, 0.2916, 0.3069, 0.3269, 0.37, 0.2339, 0.224, 0.3666, 0.3859, 0.411, 0.382,
          0.2659, 0.1796, 0.1826, 0.1923, 0.2048, 0.3681, 0.2837, 0.1778, 0.1904, 0.2004, 0.2134, 0.3855, 0.2735, 0.1597, 0.1953, 0.2056, 0.2189, 0.3837,
          0.1915, 0.2364, 0.2377, 0.2502, 0.2665, 0.3905, 0.2271, 0.203, 0.296, 0.3115, 0.3318, 0.3809, 0.2501, 0.1984, 0.367, 0.3863, 0.4114, 0.3936, 0.2572,
          0.1731, 0.1947, 0.205, 0.2183, 0.376, 0.2849, 0.1481, 0.1792, 0.1886, 0.2009, 0.3933, 0.1569, 0.2463, 0.2766, 0.2912, 0.3101, 0.4153, 0.1601, 0.2282,
          0.3059, 0.322, 0.3429, 0.4005, 0.1812, 0.2267, 0.2728, 0.2871, 0.3058, 0.4237, 0.2026, 0.1864, 0.1959, 0.2062, 0.2196, 0.3935, 0.2386, 0.1915, 0.3352,
          0.3528, 0.3758, 0.4221, 0.2282, 0.172, 0.2673, 0.2813, 0.2996, 0.4062, 0.254, 0.1623, 0.2384, 0.251, 0.2673, 0.4281, 0.1638, 0.2118, 0.2484, 0.2615,
          0.2785, 0.4176, 0.1891, 0.2054, 0.2567, 0.2702, 0.2877, 0.427, 0.2325, 0.1597, 0.2841, 0.299, 0.3184, 0.4405, 0.166, 0.1986, 0.2432, 0.256, 0.2726,
          0.4386, 0.1797, 0.1932, 0.1755, 0.1848, 0.1968, 0.4348, 0.2053, 0.1704, 0.2036, 0.2144, 0.2283, 0.4458, 0.2035, 0.1513, 0.1998, 0.2103, 0.224, 0.3071,
          0.325, 0.2015, 0.303, 0.319, 0.3397, 0.3152, 0.3291, 0.1635, 0.1801, 0.1896, 0.2019, 0.336, 0.2914, 0.2212, 0.2986, 0.3143, 0.3347, 0.3324, 0.3113,
          0.183, 0.2118, 0.223, 0.2375, 0.3412, 0.3085, 0.1602, 0.271, 0.2853, 0.3038, 0.3595, 0.2982, 0.1459, 0.1711, 0.1801, 0.1918, 0.4472, 0.0169, 0.0284,
          0.2088, 0.2198, 0.2341, 0.3858, 0.2856, 0.1179, 0.1307, 0.1376, 0.1466, 0.3809, 0.2945, 0.0982, 0.1625, 0.1711, 0.1822, 0.3832, 0.2991, 0.0836,
          0.2607, 0.2744, 0.2923, 0.4042, 0.2652, 0.1406, 0.2033, 0.214, 0.2279, 0.3964, 0.2834, 0.1016, 0.1035, 0.1089, 0.116, 0.4146, 0.2736, 0.0841, 0.1729,
          0.182, 0.1939, 0.3911, 0.2948, 0.0772, 0.251, 0.2642, 0.2813, 0.3984, 0.3039, 0.044, 0.2448, 0.2577, 0.2745, 0.4347, 0.2337, 0.1398, 0.3269, 0.3442,
          0.3665, 0.4259, 0.2486, 0.1256, 0.1792, 0.1887, 0.2009, 0.4212, 0.2579, 0.1077, 0.1261, 0.1327, 0.1414, 0.4298, 0.257, 0.0846, 0.1756, 0.1848, 0.1968,
          0.4329, 0.2686, 0.0624, 0.1703, 0.1793, 0.191, 0.4193, 0.2864, 0.0496, 0.2386, 0.2512, 0.2675, 0.4284, 0.2833, 0.0107, 0.2569, 0.2704, 0.288, 0.418,
          0.2913, 0.0273, 0.3146, 0.3311, 0.3527, 0.4452, 0.2163, 0.14, 0.2529, 0.2662, 0.2835, 0.4451, 0.226, 0.0958, 0.2554, 0.2689, 0.2864, 0.4334, 0.2433,
          0.104, 0.2308, 0.2429, 0.2587, 0.4526, 0.2315, 0.0646, 0.3063, 0.3224, 0.3434, 0.4347, 0.2713, 0.0512, 0.1645, 0.1732, 0.1845, 0.4457, 0.2554, 0.0294,
          0.1873, 0.1972, 0.21, 0.4542, 0.2418, 0.0285, 0.1504, 0.1583, 0.1686, 0.3154, 0.3382, 0.1411, 0.1576, 0.1658, 0.1766, 0.3084, 0.3591, 0.088, 0.2995,
          0.3152, 0.3357, 0.3044, 0.3747, 0.042, 0.2181, 0.2296, 0.2445, 0.3296, 0.3227, 0.1414, 0.1836, 0.1933, 0.2058, 0.3208, 0.3374, 0.1241, 0.1635, 0.1721,
          0.1832, 0.3331, 0.3386, 0.0767, 0.208, 0.219, 0.2332, 0.3248, 0.3568, 0.0554, 0.2707, 0.2849, 0.3034, 0.3411, 0.3565, 0.0258, 0.2382, 0.2507, 0.267,
          0.3376, 0.3182, 0.1179, 0.2339, 0.2462, 0.2622, 0.3527, 0.3112, 0.1011, 0.2704, 0.2846, 0.3031, 0.3392, 0.3316, 0.0824, 0.2007, 0.2113, 0.225, 0.3485,
          0.3329, 0.0632, 0.2038, 0.2145, 0.2284, 0.3627, 0.3002, 0.1152, 0.1738, 0.183, 0.1949, 0.3571, 0.3167, 0.0817, 0.2288, 0.2408, 0.2565, 0.3533, 0.3379,
          0.0392, 0.1871, 0.197, 0.2098, 0.3744, 0.3273, 0.0236, 0.2341, 0.2465, 0.2625, 0.3691, 0.3157, 0.0561, 0.234, 0.2463, 0.2623, 0.3922, 0.3136, 0.0294,
          0.2894, 0.3047, 0.3245, 0.4143, 0.3024, 0.0059, 0.2854, 0.3004, 0.3199, 0.4465, 0.0675, 0.2061, 0.2536, 0.267, 0.2843, 0.4557, 0.0926, 0.2025, 0.3047,
          0.3207, 0.3416, 0.4523, 0.1225, 0.206, 0.2478, 0.2608, 0.2778, 0.4509, 0.1395, 0.204, 0.2442, 0.257, 0.2737, 0.4561, 0.0239, 0.1908, 0.198, 0.2084,
          0.222, 0.463, 0.0635, 0.1816, 0.2164, 0.2278, 0.2426, 0.4629, 0.1172, 0.1956, 0.2686, 0.2828, 0.3011, 0.4588, 0.1425, 0.1937, 0.211, 0.2221, 0.2365,
          0.46, 0.0172, 0.1795, 0.2157, 0.227, 0.2418, 0.4623, 0.0496, 0.1762, 0.2693, 0.2835, 0.3019, 0.4638, 0.0442, 0.1504, 0.3463, 0.3646, 0.3882, 0.4671,
          0.0728, 0.1787, 0.2367, 0.2492, 0.2654, 0.4691, 0.1229, 0.1843, 0.2733, 0.2877, 0.3064, 0.4647, 0.1392, 0.1859, 0.2289, 0.241, 0.2566, 0.4673, 0.0664,
          0.1706, 0.3013, 0.3171, 0.3377, 0.4732, 0.1038, 0.1737, 0.2999, 0.3156, 0.3362, 0.4781, 0.1056, 0.1596, 0.2758, 0.2903, 0.3092, 0.4796, 0.1233,
          0.1569, 0.1936, 0.2038, 0.217, 0.4752, 0.1407, 0.1591, 0.2061, 0.217, 0.2311, 0.4462, 0.1774, 0.1852, 0.1903, 0.2004, 0.2134, 0.4687, 0.1696, 0.1463,
          0.1922, 0.2023, 0.2155, 0.4537, 0.1957, 0.1441, 0.1925, 0.2026, 0.2158, 0.4595, 0.0298, 0.1197, 0.2765, 0.291, 0.3099, 0.4634, 0.0543, 0.1092, 0.264,
          0.2779, 0.296, 0.4539, 0.0144, 0.0918, 0.2768, 0.2914, 0.3103, 0.4659, 0.0675, 0.0917, 0.2445, 0.2574, 0.2741, 0.4526, 0.0305, 0.0788, 0.2942, 0.3097,
          0.3299, 0.4572, 0.05, 0.0746, 0.2326, 0.2448, 0.2607, 0.4678, 0.0863, 0.0665, 0.2918, 0.3071, 0.3271, 0.4533, 0.0312, 0.0475, 0.2674, 0.2815, 0.2998,
          0.4579, 0.0606, 0.0493, 0.1972, 0.2076, 0.2211, 0.4631, 0.0859, 0.0476, 0.2309, 0.2431, 0.2589, 0.4684, 0.1174, 0.0484, 0.3056, 0.3217, 0.3426,
          0.4518, 0.0465, 0.0271, 0.2172, 0.2287, 0.2435, 0.4632, 0.0995, 0.0268, 0.3172, 0.3339, 0.3556, 0.4776, 0.1041, 0.1421, 0.2077, 0.2186, 0.2329, 0.476,
          0.1419, 0.1412, 0.187, 0.1968, 0.2096, 0.4707, 0.0828, 0.119, 0.2745, 0.289, 0.3077, 0.4808, 0.1248, 0.123, 0.2368, 0.2492, 0.2654, 0.4766, 0.1542,
          0.1205, 0.2528, 0.2661, 0.2834, 0.4806, 0.121, 0.1096, 0.2757, 0.2902, 0.3091, 0.4771, 0.1575, 0.0864, 0.2622, 0.276, 0.2939, 0.475, 0.0975, 0.086,
          0.3174, 0.3341, 0.3558, 0.4781, 0.1237, 0.0859, 0.2377, 0.2502, 0.2664, 0.4707, 0.1058, 0.0664, 0.2697, 0.2839, 0.3023, 0.4782, 0.1393, 0.0812,
          0.2698, 0.284, 0.3024, 0.4738, 0.1406, 0.048, 0.2393, 0.2519, 0.2682, 0.4712, 0.1248, 0.0254, 0.333, 0.3505, 0.3733, 0.4663, 0.1825, 0.123, 0.1597,
          0.1681, 0.1791, 0.4622, 0.1981, 0.109, 0.2626, 0.2764, 0.2944, 0.4711, 0.1756, 0.1012, 0.2422, 0.2549, 0.2715, 0.4705, 0.1808, 0.0817, 0.2956, 0.3112,
          0.3314, 0.466, 0.1962, 0.0688, 0.2917, 0.3071, 0.327, 0.4567, 0.2145, 0.0768, 0.3141, 0.3306, 0.3521, 0.4662, 0.213, 0.0471, 0.2794, 0.2941, 0.3133,
          0.4591, 0.2335, 0.0298, 0.2042, 0.215, 0.2289, 0.4736, 0.1854, 0.0265, 0.2799, 0.2946, 0.3138, 0.4683, 0.2109, 0.0296, 0.3045, 0.3205, 0.3414, 0.4715,
          0.1676, 0.138, 0.2016, 0.2122, 0.226, 0.4757, 0.159, 0.0669, 0.2155, 0.2269, 0.2416, 0.4729, 0.172, 0.0634, 0.21, 0.2211, 0.2354, 0.4736, 0.1691,
          0.0436, 0.2118, 0.223, 0.2374, -0.437, -0.0334, 0.0301, 0.1015, 0.1069, 0.1138, -0.4441, -0.025, 0.0281, 0.0681, 0.0716, 0.0763, -0.433, -0.0335,
          0.0189, 0.0721, 0.0759, 0.0808, -0.4366, -0.0259, 0.0109, 0.0657, 0.0691, 0.0736, -0.4229, -0.0367, 0.0288, 0.0959, 0.101, 0.1075, -0.4308, -0.0303,
          0.0038, 0.0884, 0.0931, 0.0991, -0.4042, -0.0389, 0.0, 0.0972, 0.1024, 0.109, -0.3688, -0.041, 0.0101, 0.0766, 0.0806, 0.0858, -0.3465, -0.0409,
          0.0242, 0.1315, 0.1384, 0.1474, -0.3296, -0.0413, 0.0046, 0.0903, 0.095, 0.1012, -0.3152, -0.0413, 0.0287, 0.1455, 0.1532, 0.1631, -0.2553, -0.0391,
          0.004, 0.2326, 0.2448, 0.2608, -0.1957, -0.0342, 0.0115, 0.2214, 0.233, 0.2482, -0.1724, -0.036, 0.0288, 0.2578, 0.2713, 0.289, -0.1762, -0.0363,
          0.015, 0.2632, 0.277, 0.295, -0.1393, -0.041, 0.0256, 0.2878, 0.3029, 0.3226, -0.0948, -0.0435, 0.0317, 0.2896, 0.3048, 0.3246, -0.1066, -0.0445,
          0.0097, 0.2839, 0.2988, 0.3182, -0.06, -0.049, 0.0144, 0.2052, 0.216, 0.23, -0.0549, -0.0494, 0.0317, 0.2523, 0.2656, 0.2828, -0.0347, -0.047, 0.0025,
          0.2098, 0.2209, 0.2352, -0.4635, 0.137, 0.0134, 0.2992, 0.3149, 0.3354, -0.4537, 0.0168, 0.0259, 0.0834, 0.0878, 0.0935, -0.4428, 0.0556, -0.0074,
          0.1677, 0.1765, 0.188, -0.4531, 0.069, 0.0134, 0.2147, 0.2259, 0.2406, -0.4569, 0.0874, 0.0121, 0.1983, 0.2088, 0.2223, -0.4557, 0.1145, -0.0072,
          0.2839, 0.2988, 0.3183, -0.4681, 0.2019, 0.0276, 0.2786, 0.2933, 0.3124, -0.466, 0.1804, 0.0098, 0.274, 0.2884, 0.3072, -0.4622, 0.2174, 0.0289,
          0.351, 0.3695, 0.3935, -0.4523, 0.2384, 0.0334, 0.2652, 0.2792, 0.2973, -0.4592, 0.2037, 0.0111, 0.2774, 0.292, 0.311, -0.4364, 0.0105, -0.0026,
          0.1246, 0.1312, 0.1397, -0.4366, 0.0331, -0.0072, 0.1487, 0.1566, 0.1667, -0.4491, 0.23, 0.015, 0.2743, 0.2887, 0.3075, -0.436, 0.2539, 0.0103,
          0.2555, 0.2689, 0.2864, -0.4235, 0.2929, 0.0295, 0.2141, 0.2254, 0.24, -0.416, 0.2999, 0.0277, 0.178, 0.1874, 0.1995, -0.4074, 0.2942, -0.0051,
          0.1458, 0.1535, 0.1635, -0.3999, 0.3087, 0.0286, 0.1485, 0.1564, 0.1665, -0.3901, 0.3196, 0.0196, 0.2027, 0.2133, 0.2272, -0.3923, 0.3086, 0.0101,
          0.0723, 0.0761, 0.0811, -0.3731, 0.3502, 0.0122, 0.24, 0.2526, 0.2691, -0.3847, 0.3147, 0.0006, 0.1413, 0.1488, 0.1584, -0.3826, 0.3297, -0.0018,
          0.2537, 0.267, 0.2844, -0.3825, 0.3356, 0.0123, 0.286, 0.3011, 0.3206, -0.362, 0.3718, 0.017, 0.1335, 0.1405, 0.1497, -0.3423, 0.4008, 0.0134, 0.197,
          0.2073, 0.2208, -0.3267, 0.4217, 0.0128, 0.262, 0.2757, 0.2937, -0.3029, 0.4432, 0.0105, 0.2103, 0.2214, 0.2358, -0.295, 0.4558, 0.0315, 0.1804,
          0.1899, 0.2022, -0.2812, 0.4631, 0.0145, 0.2357, 0.2481, 0.2642, -0.2776, 0.4693, 0.0274, 0.2127, 0.2239, 0.2385, -0.2687, 0.4715, -0.0108, 0.2792,
          0.2939, 0.313, -0.2602, 0.4876, 0.0284, 0.313, 0.3294, 0.3509, -0.2473, 0.4934, 0.0164, 0.398, 0.419, 0.4462, -0.2575, 0.4851, 0.0102, 0.3399, 0.3578,
          0.3811, -0.233, 0.5001, 0.014, 0.4141, 0.4359, 0.4643, -0.2182, 0.5057, 0.0296, 0.3642, 0.3834, 0.4083, -0.2143, 0.5045, 0.0128, 0.3546, 0.3733,
          0.3975, -0.1955, 0.5122, 0.0287, 0.2927, 0.3082, 0.3282, -0.1849, 0.5112, 0.0004, 0.3278, 0.345, 0.3674, -0.1699, 0.5241, 0.0292, 0.2862, 0.3013,
          0.3209, -0.1751, 0.5152, 0.0005, 0.3169, 0.3335, 0.3552, -0.1368, 0.5343, 0.0307, 0.3459, 0.3641, 0.3878, -0.1471, 0.521, -0.0064, 0.2632, 0.277,
          0.2951, -0.1184, 0.5244, -0.008, 0.3631, 0.3822, 0.4071, -0.1063, 0.539, 0.0292, 0.4599, 0.4841, 0.5156, -0.0845, 0.5394, 0.0247, 0.443, 0.4663,
          0.4966, -0.0657, 0.5396, 0.0279, 0.4247, 0.447, 0.4761, -0.063, 0.539, -0.0032, 0.3803, 0.4003, 0.4263, -0.0489, 0.5399, 0.0059, 0.3655, 0.3847,
          0.4097, -0.0162, 0.5276, 0.0288, 0.3547, 0.3734, 0.3976, -0.0309, 0.5356, 0.0093, 0.2967, 0.3123, 0.3326, -0.4187, -0.0339, -0.0076, 0.1141, 0.1201,
          0.1279, -0.4253, -0.0258, -0.0124, 0.1168, 0.123, 0.131, -0.4114, -0.0365, -0.0266, 0.1205, 0.1268, 0.135, -0.4189, -0.0272, -0.0277, 0.1338, 0.1409,
          0.15, -0.4187, -0.0003, -0.0461, 0.1376, 0.1448, 0.1542, -0.4086, -0.005, -0.0628, 0.1739, 0.1831, 0.195, -0.4139, -0.0313, -0.0341, 0.1224, 0.1288,
          0.1372, -0.397, -0.033, -0.06, 0.1339, 0.1409, 0.1501, -0.4061, -0.0271, -0.0539, 0.1443, 0.1519, 0.1617, -0.3982, -0.0203, -0.0778, 0.1817, 0.1912,
          0.2036, -0.3796, -0.0421, -0.0187, 0.1273, 0.134, 0.1427, -0.3923, -0.041, -0.0285, 0.1089, 0.1146, 0.1221, -0.3857, -0.036, -0.0641, 0.0909, 0.0957,
          0.1019, -0.3809, -0.034, -0.0834, 0.1529, 0.161, 0.1715, -0.3855, -0.0267, -0.0931, 0.1844, 0.1941, 0.2067, -0.3908, -0.0064, -0.0936, 0.2195, 0.2311,
          0.2461, -0.3775, -0.0203, -0.1143, 0.1921, 0.2022, 0.2154, -0.3764, -0.0, -0.1265, 0.1103, 0.1161, 0.1237, -0.3684, -0.0399, -0.0508, 0.1013, 0.1067,
          0.1136, -0.3683, -0.0374, -0.0815, 0.118, 0.1242, 0.1323, -0.3602, -0.0322, -0.1143, 0.1374, 0.1446, 0.154, -0.3667, -0.0262, -0.1238, 0.1354, 0.1426,
          0.1518, -0.35, -0.034, -0.1391, 0.1398, 0.1471, 0.1567, -0.3597, -0.0252, -0.1402, 0.1172, 0.1234, 0.1314, -0.3722, 0.0078, -0.1413, 0.0811, 0.0854,
          0.091, -0.349, -0.0409, -0.0213, 0.1348, 0.1419, 0.1511, -0.3421, -0.0393, -0.0643, 0.1679, 0.1767, 0.1882, -0.3511, -0.0385, -0.0848, 0.146, 0.1537,
          0.1637, -0.3384, -0.0367, -0.1182, 0.1319, 0.1388, 0.1478, -0.3487, -0.028, -0.1736, 0.1763, 0.1855, 0.1976, -0.323, -0.0425, -0.0377, 0.088, 0.0926,
          0.0986, -0.3324, -0.0394, -0.1425, 0.1544, 0.1625, 0.1731, -0.3034, -0.0431, -0.0106, 0.1394, 0.1467, 0.1563, -0.3068, -0.0414, -0.0701, 0.1596,
          0.168, 0.1789, -0.3143, -0.0409, -0.1532, 0.178, 0.1874, 0.1996, -0.3586, -0.0117, -0.1672, 0.1138, 0.1198, 0.1276, -0.3419, -0.034, -0.1688, 0.1945,
          0.2048, 0.2181, -0.343, -0.0205, -0.1936, 0.1905, 0.2006, 0.2136, -0.3321, -0.0367, -0.175, 0.2247, 0.2365, 0.2519, -0.3389, -0.0319, -0.187, 0.1855,
          0.1953, 0.208, -0.3252, -0.0361, -0.2034, 0.1971, 0.2074, 0.2209, -0.3356, -0.027, -0.2003, 0.2001, 0.2107, 0.2244, -0.3376, -0.0109, -0.2048, 0.208,
          0.219, 0.2332, -0.3177, -0.0279, -0.2261, 0.2152, 0.2266, 0.2413, -0.3178, -0.0218, -0.2289, 0.2159, 0.2272, 0.242, -0.3194, 0.0099, -0.2314, 0.2032,
          0.2139, 0.2278, -0.3148, -0.0403, -0.2001, 0.2157, 0.2271, 0.2418, -0.3119, -0.0369, -0.2184, 0.1715, 0.1806, 0.1923, -0.3017, -0.0344, -0.2486,
          0.209, 0.22, 0.2343, -0.309, -0.0266, -0.2447, 0.2247, 0.2366, 0.2519, -0.3066, 0.0085, -0.2584, 0.1861, 0.1959, 0.2086, -0.2948, -0.0414, -0.0301,
          0.0939, 0.0989, 0.1053, -0.301, -0.0405, -0.1087, 0.1532, 0.1612, 0.1717, -0.2609, -0.0413, -0.0189, 0.1903, 0.2003, 0.2133, -0.2626, -0.0424,
          -0.0453, 0.142, 0.1495, 0.1592, -0.2683, -0.0428, -0.091, 0.1676, 0.1764, 0.1879, -0.2778, -0.0425, -0.142, 0.1287, 0.1355, 0.1443, -0.244, -0.0415,
          -0.0682, 0.2129, 0.2241, 0.2387, -0.2425, -0.043, -0.089, 0.2054, 0.2162, 0.2302, -0.1956, -0.0359, -0.0152, 0.2168, 0.2282, 0.243, -0.2139, -0.0368,
          -0.0297, 0.2325, 0.2447, 0.2606, -0.242, -0.0419, -0.1075, 0.1622, 0.1707, 0.1818, -0.2213, -0.0404, -0.1455, 0.1989, 0.2093, 0.223, -0.2144, -0.0382,
          -0.0481, 0.2828, 0.2977, 0.317, -0.2062, -0.0404, -0.0839, 0.2023, 0.213, 0.2268, -0.2187, -0.0393, -0.1152, 0.2041, 0.2149, 0.2289, -0.1869, -0.0392,
          -0.1247, 0.2065, 0.2173, 0.2315, -0.1655, -0.0412, -0.1556, 0.1881, 0.198, 0.2109, -0.1776, -0.0346, -0.0069, 0.2726, 0.2869, 0.3055, -0.1617,
          -0.0378, -0.0472, 0.2227, 0.2344, 0.2496, -0.169, -0.0363, -0.0831, 0.1893, 0.1992, 0.2122, -0.1627, -0.0376, -0.1174, 0.2288, 0.2409, 0.2565,
          -0.1585, -0.0373, -0.0241, 0.2281, 0.2401, 0.2557, -0.1602, -0.0357, -0.0947, 0.1968, 0.2071, 0.2206, -0.1464, -0.0403, -0.1435, 0.2339, 0.2462,
          0.2622, -0.2912, -0.0435, -0.1649, 0.1652, 0.1738, 0.1851, -0.2981, -0.0428, -0.2021, 0.1719, 0.1809, 0.1927, -0.29, -0.0395, -0.2413, 0.186, 0.1958,
          0.2085, -0.293, -0.0371, -0.2568, 0.2048, 0.2156, 0.2296, -0.297, -0.0283, -0.2642, 0.2234, 0.2351, 0.2504, -0.2858, -0.0346, -0.2779, 0.2195, 0.231,
          0.2461, -0.296, -0.0004, -0.2772, 0.2002, 0.2108, 0.2245, -0.2798, -0.0213, -0.3002, 0.1911, 0.2011, 0.2142, -0.2826, -0.0056, -0.3047, 0.2305,
          0.2427, 0.2584, -0.2583, -0.0419, -0.2046, 0.1471, 0.1549, 0.1649, -0.2774, -0.0412, -0.2399, 0.1882, 0.1981, 0.211, -0.2778, -0.0415, -0.2592,
          0.2398, 0.2525, 0.2689, -0.269, -0.0367, -0.2923, 0.207, 0.2179, 0.2321, -0.2767, -0.0289, -0.2973, 0.2074, 0.2183, 0.2325, -0.2495, -0.0423, -0.1874,
          0.1495, 0.1573, 0.1675, -0.2468, -0.0437, -0.2596, 0.1769, 0.1862, 0.1983, -0.259, -0.0388, -0.2937, 0.2019, 0.2126, 0.2264, -0.1997, -0.0412,
          -0.1653, 0.1676, 0.1764, 0.1879, -0.2316, -0.0429, -0.2956, 0.1568, 0.165, 0.1757, -0.1885, -0.0405, -0.1822, 0.1724, 0.1814, 0.1932, -0.2223,
          -0.0454, -0.2196, 0.1511, 0.1591, 0.1694, -0.2087, -0.0463, -0.2687, 0.1388, 0.1461, 0.1556, -0.2034, -0.0453, -0.2342, 0.163, 0.1716, 0.1828,
          -0.1838, -0.0452, -0.2976, 0.1466, 0.1543, 0.1643, -0.1646, -0.0422, -0.2101, 0.1683, 0.1771, 0.1887, -0.1814, -0.0431, -0.2219, 0.1913, 0.2014,
          0.2145, -0.1851, -0.0459, -0.2631, 0.1901, 0.2001, 0.2131, -0.1526, -0.0407, -0.1811, 0.1926, 0.2027, 0.2159, -0.1519, -0.0408, -0.2429, 0.1782,
          0.1875, 0.1997, -0.1582, -0.0426, -0.2637, 0.2036, 0.2144, 0.2283, -0.1648, -0.0447, -0.3003, 0.1847, 0.1944, 0.207, -0.2671, -0.0337, -0.3052,
          0.1924, 0.2025, 0.2157, -0.2651, -0.0291, -0.3132, 0.1935, 0.2036, 0.2169, -0.2754, -0.0079, -0.3134, 0.2444, 0.2572, 0.2739, -0.2657, -0.0143,
          -0.3192, 0.2485, 0.2615, 0.2785, -0.2549, -0.0363, -0.3103, 0.1891, 0.1991, 0.212, -0.2458, -0.0322, -0.3181, 0.1984, 0.2088, 0.2224, -0.2524,
          -0.0238, -0.322, 0.2377, 0.2502, 0.2665, -0.2224, -0.0228, -0.3274, 0.2107, 0.2217, 0.2362, -0.2369, 0.0065, -0.3333, 0.2547, 0.2681, 0.2856, -0.2128,
          -0.0399, -0.3136, 0.1555, 0.1637, 0.1744, -0.1832, -0.0357, -0.3275, 0.1417, 0.1492, 0.1589, -0.1997, -0.0045, -0.3354, 0.1932, 0.2034, 0.2166,
          -0.1991, -0.0256, -0.3317, 0.1554, 0.1636, 0.1742, -0.1647, -0.0434, -0.3189, 0.1946, 0.2048, 0.2181, -0.1815, -0.0266, -0.3352, 0.1449, 0.1525,
          0.1624, -0.1841, -0.012, -0.3397, 0.2202, 0.2318, 0.2468, -0.1663, -0.0223, -0.3428, 0.1993, 0.2098, 0.2234, -0.1456, -0.0418, -0.3377, 0.2022,
          0.2128, 0.2266, -0.1526, -0.0356, -0.342, 0.2024, 0.213, 0.2269, -0.1284, -0.0409, -0.0149, 0.2182, 0.2297, 0.2446, -0.1448, -0.0374, -0.0357, 0.2272,
          0.2392, 0.2547, -0.1423, -0.0361, -0.0645, 0.2365, 0.2489, 0.2651, -0.1357, -0.0378, -0.1023, 0.2555, 0.269, 0.2865, -0.1153, -0.0425, -0.0278,
          0.2119, 0.223, 0.2375, -0.1232, -0.0366, -0.0568, 0.2347, 0.2471, 0.2631, -0.1121, -0.0382, -0.1305, 0.2399, 0.2525, 0.2689, -0.0958, -0.044, -0.0095,
          0.2232, 0.235, 0.2502, -0.1044, -0.037, -0.0825, 0.2824, 0.2972, 0.3166, -0.0838, -0.0391, -0.153, 0.194, 0.2042, 0.2174, -0.0844, -0.0414, -0.0379,
          0.2387, 0.2513, 0.2676, -0.0855, -0.0399, -0.0665, 0.2035, 0.2142, 0.2282, -0.0832, -0.0381, -0.106, 0.2114, 0.2226, 0.237, -0.0602, -0.0438, -0.0367,
          0.2126, 0.2237, 0.2383, -0.066, -0.0383, -0.066, 0.2034, 0.2141, 0.2281, -0.0599, -0.0375, -0.1042, 0.17, 0.179, 0.1906, -0.0641, -0.0386, -0.1272,
          0.1957, 0.206, 0.2194, -0.0518, -0.0401, -0.0551, 0.2236, 0.2354, 0.2507, -0.0519, -0.0393, -0.1599, 0.2195, 0.2311, 0.2461, -0.0223, -0.0453,
          -0.0072, 0.2552, 0.2687, 0.2861, -0.024, -0.0442, -0.0254, 0.2312, 0.2434, 0.2592, -0.0285, -0.0398, -0.0475, 0.1932, 0.2033, 0.2166, -0.0318,
          -0.0397, -0.0732, 0.1846, 0.1943, 0.207, -0.0102, -0.0395, -0.1149, 0.1588, 0.1672, 0.178, -0.0279, -0.0389, -0.156, 0.2144, 0.2256, 0.2403, -0.1191,
          -0.0381, -0.1758, 0.1191, 0.1254, 0.1335, -0.1401, -0.0391, -0.2003, 0.1464, 0.1541, 0.1642, -0.1166, -0.0446, -0.318, 0.148, 0.1558, 0.166, -0.1183,
          -0.0369, -0.1959, 0.0997, 0.105, 0.1118, -0.1164, -0.0384, -0.2269, 0.1336, 0.1406, 0.1497, -0.1217, -0.0412, -0.2601, 0.1401, 0.1474, 0.157, -0.0849,
          -0.0393, -0.2738, 0.1773, 0.1866, 0.1987, -0.0801, -0.0383, -0.1978, 0.1975, 0.2079, 0.2214, -0.0845, -0.0368, -0.2312, 0.1922, 0.2023, 0.2154,
          -0.0757, -0.0421, -0.3185, 0.1891, 0.1991, 0.212, -0.0517, -0.0389, -0.2033, 0.214, 0.2253, 0.2399, -0.032, -0.0406, -0.2949, 0.1781, 0.1875, 0.1996,
          -0.0476, -0.0407, -0.1811, 0.2185, 0.23, 0.245, -0.0703, -0.0393, -0.2558, 0.1531, 0.1612, 0.1716, -0.0094, -0.0392, -0.2558, 0.1865, 0.1963, 0.209,
          -0.025, -0.0419, -0.1949, 0.1818, 0.1913, 0.2038, -0.0342, -0.0426, -0.2303, 0.1818, 0.1914, 0.2039, -0.1452, -0.0441, -0.3193, 0.2343, 0.2467,
          0.2627, -0.1359, -0.0369, -0.3439, 0.2182, 0.2297, 0.2446, -0.1437, 0.0043, -0.3485, 0.2374, 0.2499, 0.2661, -0.1117, -0.0429, -0.3347, 0.1913,
          0.2013, 0.2144, -0.1106, -0.0377, -0.3436, 0.1877, 0.1976, 0.2104, -0.1239, -0.0266, -0.3463, 0.2439, 0.2568, 0.2735, -0.1247, 0.0054, -0.3519,
          0.2111, 0.2223, 0.2367, -0.0902, -0.023, -0.3503, 0.1893, 0.1992, 0.2122, -0.0858, -0.0096, -0.3541, 0.1959, 0.2063, 0.2197, -0.0671, -0.0411,
          -0.3332, 0.1877, 0.1976, 0.2105, -0.0495, -0.0355, -0.3434, 0.1905, 0.2005, 0.2135, -0.0661, -0.0247, -0.3491, 0.236, 0.2485, 0.2646, -0.0657,
          -0.0084, -0.3532, 0.2438, 0.2567, 0.2733, -0.0336, -0.0387, -0.3259, 0.1835, 0.1932, 0.2058, -0.0393, -0.0264, -0.3527, 0.2196, 0.2311, 0.2461,
          -0.0275, -0.0168, -0.3576, 0.2278, 0.2398, 0.2554, -0.0174, -0.0356, -0.3454, 0.2438, 0.2566, 0.2733, -0.0119, -0.0215, -0.3589, 0.2904, 0.3056,
          0.3255, -0.4508, 0.0918, -0.011, 0.2314, 0.2436, 0.2594, -0.4576, 0.1386, -0.0074, 0.297, 0.3126, 0.3329, -0.4516, 0.1766, -0.0276, 0.3191, 0.3359,
          0.3577, -0.4526, 0.1979, -0.0113, 0.2816, 0.2965, 0.3157, -0.4532, 0.1602, -0.03, 0.261, 0.2748, 0.2926, -0.4262, 0.0126, -0.0281, 0.1995, 0.21,
          0.2237, -0.4311, 0.0371, -0.0212, 0.1838, 0.1935, 0.2061, -0.4389, 0.0699, -0.0254, 0.2456, 0.2586, 0.2754, -0.4502, 0.1247, -0.0253, 0.3084, 0.3247,
          0.3458, -0.4488, 0.1435, -0.0422, 0.2541, 0.2675, 0.2849, -0.4351, 0.0783, -0.0423, 0.2505, 0.2637, 0.2808, -0.4399, 0.139, -0.0614, 0.2312, 0.2434,
          0.2592, -0.4267, 0.0509, -0.043, 0.2103, 0.2214, 0.2357, -0.4186, 0.0221, -0.052, 0.2072, 0.2182, 0.2323, -0.432, 0.0861, -0.0531, 0.246, 0.259,
          0.2758, -0.4186, 0.0497, -0.0639, 0.1763, 0.1855, 0.1976, -0.4243, 0.0729, -0.0607, 0.1596, 0.168, 0.1789, -0.4296, 0.1176, -0.069, 0.2206, 0.2322,
          0.2473, -0.4024, 0.0685, -0.0904, 0.1227, 0.1291, 0.1375, -0.4124, 0.1166, -0.0919, 0.197, 0.2074, 0.2208, -0.4173, 0.1393, -0.0913, 0.2043, 0.2151,
          0.2291, -0.4004, 0.0292, -0.0888, 0.1609, 0.1694, 0.1804, -0.4044, 0.0869, -0.0962, 0.1709, 0.1799, 0.1915, -0.3904, 0.0267, -0.1058, 0.157, 0.1652,
          0.176, -0.3911, 0.0433, -0.1066, 0.101, 0.1063, 0.1132, -0.3996, 0.1035, -0.1071, 0.1971, 0.2075, 0.221, -0.3881, 0.0705, -0.1205, 0.161, 0.1695,
          0.1805, -0.3955, 0.126, -0.1307, 0.1653, 0.174, 0.1853, -0.396, 0.1433, -0.1387, 0.1666, 0.1753, 0.1867, -0.3887, 0.1113, -0.134, 0.1471, 0.1548,
          0.1649, -0.3753, 0.0212, -0.1412, 0.1256, 0.1323, 0.1409, -0.3873, 0.0902, -0.1322, 0.1754, 0.1847, 0.1967, -0.3748, 0.0402, -0.1512, 0.1507, 0.1586,
          0.1689, -0.4391, 0.2393, -0.0064, 0.3228, 0.3398, 0.3619, -0.4321, 0.2275, -0.028, 0.2626, 0.2765, 0.2944, -0.4457, 0.1604, -0.0504, 0.2771, 0.2917,
          0.3106, -0.4417, 0.1756, -0.0518, 0.3, 0.3158, 0.3363, -0.4211, 0.2623, -0.0154, 0.2349, 0.2472, 0.2633, -0.4148, 0.281, -0.0087, 0.1718, 0.1809,
          0.1926, -0.4179, 0.2539, -0.0321, 0.2102, 0.2213, 0.2357, -0.4207, 0.2155, -0.0622, 0.2835, 0.2985, 0.3179, -0.4088, 0.2402, -0.0562, 0.2176, 0.2291,
          0.244, -0.4179, 0.1644, -0.0952, 0.2013, 0.2119, 0.2257, -0.4157, 0.1811, -0.0962, 0.2388, 0.2514, 0.2677, -0.4101, 0.2146, -0.0799, 0.3267, 0.3439,
          0.3663, -0.3893, 0.2938, -0.0378, 0.1881, 0.198, 0.2109, -0.3945, 0.2771, -0.0496, 0.2136, 0.2249, 0.2395, -0.3891, 0.2445, -0.0899, 0.3976, 0.4185,
          0.4457, -0.3834, 0.2692, -0.0753, 0.2621, 0.2759, 0.2938, -0.4148, 0.1902, -0.0932, 0.2508, 0.264, 0.2811, -0.3861, 0.2553, -0.0863, 0.3443, 0.3624,
          0.3859, -0.4044, 0.2016, -0.1106, 0.2338, 0.2461, 0.2621, -0.4028, 0.2148, -0.1006, 0.2609, 0.2746, 0.2925, -0.3997, 0.1591, -0.1326, 0.2417, 0.2544,
          0.271, -0.3972, 0.1779, -0.1334, 0.1983, 0.2088, 0.2223, -0.3697, 0.2921, -0.0716, 0.2252, 0.2371, 0.2525, -0.3871, 0.2287, -0.1194, 0.2995, 0.3153,
          0.3357, -0.3786, 0.2535, -0.1167, 0.3727, 0.3924, 0.4179, -0.3737, 0.2717, -0.0987, 0.2464, 0.2594, 0.2762, -0.3968, 0.1945, -0.1269, 0.2107, 0.2218,
          0.2362, -0.3851, 0.1617, -0.1599, 0.1867, 0.1966, 0.2093, -0.3729, 0.2357, -0.141, 0.2676, 0.2817, 0.3, -0.3629, 0.2949, -0.0841, 0.169, 0.1779,
          0.1895, -0.3723, 0.257, -0.1304, 0.2988, 0.3145, 0.3349, -0.3615, 0.2719, -0.1362, 0.2512, 0.2644, 0.2816, -0.3501, 0.286, -0.1322, 0.2035, 0.2142,
          0.2281, -0.3816, 0.2078, -0.1517, 0.1744, 0.1836, 0.1956, -0.3451, 0.2994, -0.1121, 0.1919, 0.2021, 0.2152, -0.3512, 0.2669, -0.1548, 0.2438, 0.2566,
          0.2733, -0.3425, 0.2903, -0.1374, 0.1314, 0.1383, 0.1473, -0.393, 0.304, -0.0066, 0.1078, 0.1135, 0.1209, -0.3922, 0.3016, -0.0197, 0.115, 0.121,
          0.1289, -0.3788, 0.3091, -0.0257, 0.0421, 0.0443, 0.0471, -0.3717, 0.3057, -0.0407, 0.0198, 0.0208, 0.0222, -0.3656, 0.3013, -0.0576, 0.0667, 0.0702,
          0.0748, -0.3768, 0.3385, -0.0169, 0.2766, 0.2911, 0.31, -0.3663, 0.3583, -0.0134, 0.2659, 0.2799, 0.2981, -0.3658, 0.3503, -0.0278, 0.3915, 0.4121,
          0.4389, -0.357, 0.3694, -0.0294, 0.158, 0.1663, 0.1771, -0.3636, 0.3138, -0.0508, 0.075, 0.079, 0.0841, -0.3652, 0.333, -0.0427, 0.2177, 0.2291,
          0.244, -0.3535, 0.3089, -0.0724, 0.0543, 0.0571, 0.0608, -0.3558, 0.3397, -0.0601, 0.1827, 0.1923, 0.2048, -0.3445, 0.2987, -0.1103, 0.111, 0.1169,
          0.1245, -0.3421, 0.3912, -0.0253, 0.0818, 0.0861, 0.0917, -0.3506, 0.3698, -0.0491, 0.112, 0.1179, 0.1256, -0.3434, 0.3626, -0.0754, 0.1935, 0.2036,
          0.2169, -0.3508, 0.3333, -0.0786, 0.1985, 0.2089, 0.2225, -0.3489, 0.3023, -0.0966, 0.0721, 0.0759, 0.0809, -0.347, 0.3306, -0.094, 0.3264, 0.3435,
          0.3659, -0.3387, 0.3221, -0.1322, 0.3237, 0.3408, 0.3629, -0.3392, 0.3068, -0.1506, 0.2433, 0.2561, 0.2727, -0.3288, 0.4147, -0.0081, 0.2264, 0.2383,
          0.2538, -0.3331, 0.4088, -0.0281, 0.1678, 0.1766, 0.1881, -0.3385, 0.3894, -0.0457, 0.1305, 0.1374, 0.1463, -0.3307, 0.4043, -0.0465, 0.2153, 0.2267,
          0.2414, -0.3366, 0.3685, -0.0806, 0.1168, 0.123, 0.131, -0.3293, 0.3894, -0.0664, 0.2518, 0.2651, 0.2823, -0.3381, 0.3491, -0.0955, 0.2232, 0.235,
          0.2503, -0.3216, 0.3728, -0.1076, 0.1307, 0.1376, 0.1465, -0.3125, 0.3978, -0.1044, 0.2221, 0.2338, 0.249, -0.3345, 0.3407, -0.1264, 0.3153, 0.3319,
          0.3535, -0.3352, 0.3132, -0.1587, 0.3171, 0.3338, 0.3555, -0.3329, 0.3304, -0.1411, 0.3679, 0.3872, 0.4124, -0.3105, 0.4319, -0.0081, 0.2423, 0.2551,
          0.2717, -0.3131, 0.4292, -0.0303, 0.1991, 0.2096, 0.2232, -0.3196, 0.4181, -0.0484, 0.2406, 0.2533, 0.2698, -0.3237, 0.3997, -0.0688, 0.2684, 0.2826,
          0.3009, -0.3119, 0.424, -0.0661, 0.2315, 0.2437, 0.2595, -0.3207, 0.396, -0.0868, 0.2647, 0.2787, 0.2968, -0.304, 0.418, -0.0926, 0.2325, 0.2448,
          0.2607, -0.3186, 0.3693, -0.1201, 0.1749, 0.1841, 0.1961, -0.303, 0.3931, -0.1309, 0.2119, 0.2231, 0.2376, -0.3109, 0.3638, -0.1401, 0.2703, 0.2845,
          0.303, -0.3702, 0.0654, -0.164, 0.1803, 0.1898, 0.2022, -0.3728, 0.0841, -0.1647, 0.1624, 0.171, 0.1821, -0.3776, 0.1051, -0.1579, 0.1862, 0.196,
          0.2087, -0.3851, 0.1438, -0.16, 0.1442, 0.1518, 0.1617, -0.3757, 0.119, -0.1821, 0.0911, 0.0959, 0.1021, -0.3605, 0.0142, -0.171, 0.1621, 0.1707,
          0.1818, -0.3612, 0.0484, -0.1775, 0.1836, 0.1932, 0.2058, -0.3733, 0.1003, -0.1787, 0.1102, 0.116, 0.1235, -0.3762, 0.1415, -0.1855, 0.1212, 0.1276,
          0.1359, -0.3563, 0.0578, -0.1981, 0.1191, 0.1254, 0.1335, -0.3616, 0.0863, -0.1982, 0.1242, 0.1307, 0.1392, -0.3607, 0.1049, -0.2138, 0.1539, 0.162,
          0.1725, -0.3672, 0.1254, -0.201, 0.1065, 0.1121, 0.1194, -0.3568, 0.1216, -0.2228, 0.18, 0.1895, 0.2018, -0.3542, 0.1354, -0.2263, 0.1803, 0.1898,
          0.2021, -0.3503, 0.0321, -0.2001, 0.1666, 0.1753, 0.1867, -0.3525, 0.0429, -0.1981, 0.1534, 0.1615, 0.1719, -0.3403, 0.0058, -0.2039, 0.158, 0.1663,
          0.1771, -0.3332, 0.0487, -0.2237, 0.1802, 0.1897, 0.202, -0.3446, 0.072, -0.2209, 0.1679, 0.1768, 0.1883, -0.3348, 0.0846, -0.2465, 0.2107, 0.2218,
          0.2362, -0.343, 0.1041, -0.2431, 0.1674, 0.1763, 0.1877, -0.3402, 0.1235, -0.2535, 0.1622, 0.1708, 0.1819, -0.34, 0.1391, -0.2511, 0.1911, 0.2011,
          0.2142, -0.3324, 0.028, -0.22, 0.1584, 0.1667, 0.1776, -0.3288, 0.0704, -0.2456, 0.2014, 0.212, 0.2257, -0.3093, 0.0316, -0.2555, 0.1561, 0.1643,
          0.175, -0.3156, 0.0496, -0.2541, 0.1679, 0.1767, 0.1882, -0.3217, 0.0913, -0.2695, 0.2084, 0.2194, 0.2337, -0.324, 0.1232, -0.2772, 0.2236, 0.2353,
          0.2506, -0.325, 0.1413, -0.2751, 0.1403, 0.1477, 0.1573, -0.3178, 0.0972, -0.2842, 0.1939, 0.2041, 0.2174, -0.3111, 0.0447, -0.258, 0.1523, 0.1603,
          0.1707, -0.3127, 0.0858, -0.2857, 0.1574, 0.1657, 0.1765, -0.3235, 0.1569, -0.27, 0.1494, 0.1573, 0.1675, -0.2942, 0.0292, -0.2946, 0.2562, 0.2697,
          0.2872, -0.3016, 0.0621, -0.2966, 0.241, 0.2537, 0.2701, -0.3128, 0.1058, -0.2954, 0.2299, 0.242, 0.2578, -0.3065, 0.143, -0.3052, 0.2074, 0.2183,
          0.2325, -0.3804, 0.1837, -0.1686, 0.1862, 0.196, 0.2088, -0.3776, 0.1627, -0.1799, 0.2125, 0.2236, 0.2382, -0.353, 0.2583, -0.1598, 0.2818, 0.2967,
          0.316, -0.3606, 0.1922, -0.1941, 0.2724, 0.2867, 0.3053, -0.3653, 0.1643, -0.2028, 0.2534, 0.2668, 0.2841, -0.3582, 0.2316, -0.1726, 0.3092, 0.3254,
          0.3466, -0.3348, 0.2887, -0.1578, 0.1103, 0.1161, 0.1236, -0.3627, 0.2229, -0.1686, 0.271, 0.2853, 0.3038, -0.3394, 0.2612, -0.1879, 0.305, 0.3211,
          0.3419, -0.3393, 0.2737, -0.1789, 0.288, 0.3032, 0.3229, -0.3344, 0.2846, -0.1678, 0.1586, 0.1669, 0.1777, -0.3542, 0.1604, -0.2206, 0.2304, 0.2425,
          0.2583, -0.3494, 0.1806, -0.2161, 0.2357, 0.2481, 0.2643, -0.3392, 0.2199, -0.2101, 0.3636, 0.3827, 0.4076, -0.3453, 0.2356, -0.1943, 0.3451, 0.3632,
          0.3869, -0.3432, 0.1984, -0.2182, 0.326, 0.3432, 0.3655, -0.3359, 0.1614, -0.2465, 0.1805, 0.19, 0.2024, -0.336, 0.1798, -0.2408, 0.2276, 0.2396,
          0.2552, -0.3251, 0.2904, -0.175, 0.1588, 0.1672, 0.178, -0.3315, 0.2548, -0.202, 0.2887, 0.3039, 0.3237, -0.3265, 0.2734, -0.1961, 0.2423, 0.255,
          0.2716, -0.3101, 0.2843, -0.2025, 0.1592, 0.1675, 0.1784, -0.3229, 0.2393, -0.2242, 0.3359, 0.3535, 0.3765, -0.3131, 0.2708, -0.2181, 0.1922, 0.2023,
          0.2155, -0.3263, 0.2172, -0.2357, 0.2837, 0.2986, 0.318, -0.3265, 0.1877, -0.2533, 0.2093, 0.2203, 0.2346, -0.3187, 0.1769, -0.2709, 0.1425, 0.15,
          0.1597, -0.3121, 0.2561, -0.2355, 0.2552, 0.2686, 0.2861, -0.3044, 0.2897, -0.2101, 0.1982, 0.2087, 0.2222, -0.3163, 0.2205, -0.2581, 0.2536, 0.2669,
          0.2843, -0.2958, 0.2772, -0.2349, 0.1798, 0.1892, 0.2015, -0.2956, 0.2891, -0.2239, 0.1812, 0.1908, 0.2032, -0.3195, 0.1976, -0.2656, 0.2435, 0.2563,
          0.273, -0.3058, 0.2466, -0.2615, 0.2428, 0.2556, 0.2722, -0.3067, 0.2549, -0.2518, 0.263, 0.2768, 0.2948, -0.3132, 0.1625, -0.2818, 0.1715, 0.1806,
          0.1923, -0.3029, 0.2117, -0.2822, 0.3268, 0.344, 0.3664, -0.2976, 0.2389, -0.2766, 0.2408, 0.2535, 0.27, -0.3025, 0.1912, -0.2909, 0.2825, 0.2974,
          0.3167, -0.3268, 0.3259, -0.1626, 0.3978, 0.4187, 0.4459, -0.3183, 0.31, -0.1836, 0.3021, 0.318, 0.3386, -0.3192, 0.339, -0.1596, 0.2952, 0.3107,
          0.3309, -0.2968, 0.3685, -0.1669, 0.2948, 0.3103, 0.3305, -0.3157, 0.3178, -0.1845, 0.3825, 0.4026, 0.4288, -0.3082, 0.3373, -0.1771, 0.3088, 0.3251,
          0.3462, -0.3047, 0.31, -0.209, 0.3107, 0.327, 0.3483, -0.2942, 0.3382, -0.1991, 0.2633, 0.2772, 0.2952, -0.291, 0.3316, -0.2122, 0.3581, 0.3769,
          0.4014, -0.2974, 0.304, -0.2248, 0.3087, 0.325, 0.3461, -0.2951, 0.0845, -0.3165, 0.2101, 0.2212, 0.2356, -0.2995, 0.1199, -0.3224, 0.2548, 0.2682,
          0.2856, -0.3007, 0.1063, -0.3201, 0.2332, 0.2454, 0.2614, -0.2928, 0.1395, -0.3302, 0.254, 0.2673, 0.2847, -0.301, 0.1601, -0.3056, 0.1979, 0.2083,
          0.2219, -0.3041, 0.4358, -0.042, 0.1382, 0.1455, 0.1549, -0.3036, 0.434, -0.0701, 0.1061, 0.1117, 0.119, -0.2887, 0.4422, -0.0887, 0.1706, 0.1796,
          0.1913, -0.3042, 0.406, -0.1138, 0.2111, 0.2222, 0.2366, -0.2892, 0.4256, -0.1155, 0.1329, 0.1399, 0.149, -0.2951, 0.382, -0.1527, 0.2836, 0.2985,
          0.3179, -0.275, 0.4668, -0.0466, 0.2724, 0.2867, 0.3054, -0.2696, 0.4488, -0.1246, 0.1465, 0.1542, 0.1642, -0.2778, 0.4177, -0.1496, 0.1578, 0.1661,
          0.1769, -0.2781, 0.4638, -0.0116, 0.26, 0.2737, 0.2915, -0.2707, 0.4597, -0.0936, 0.2335, 0.2458, 0.2618, -0.2545, 0.466, -0.1243, 0.2409, 0.2536,
          0.2701, -0.2474, 0.4925, -0.009, 0.308, 0.3243, 0.3453, -0.2556, 0.482, -0.0292, 0.2895, 0.3048, 0.3246, -0.254, 0.4814, -0.0555, 0.2296, 0.2417,
          0.2574, -0.2619, 0.4697, -0.0838, 0.2545, 0.2679, 0.2853, -0.2475, 0.4791, -0.0836, 0.1956, 0.2059, 0.2193, -0.25, 0.4753, -0.1111, 0.2525, 0.2658,
          0.283, -0.252, 0.462, -0.1477, 0.202, 0.2126, 0.2264, -0.235, 0.4992, -0.0088, 0.3459, 0.3641, 0.3878, -0.238, 0.497, -0.0278, 0.2638, 0.2777, 0.2957,
          -0.2451, 0.4895, -0.0582, 0.1832, 0.1929, 0.2054, -0.2345, 0.4987, -0.0478, 0.166, 0.1748, 0.1861, -0.2289, 0.4953, -0.082, 0.1663, 0.175, 0.1864,
          -0.2318, 0.4893, -0.1031, 0.2197, 0.2312, 0.2463, -0.2376, 0.4799, -0.1272, 0.1889, 0.1988, 0.2117, -0.217, 0.5043, -0.0137, 0.345, 0.3632, 0.3868,
          -0.216, 0.4997, -0.1002, 0.2444, 0.2572, 0.2739, -0.2249, 0.4882, -0.1256, 0.2324, 0.2447, 0.2606, -0.2157, 0.4934, -0.1227, 0.2454, 0.2584, 0.2751,
          -0.2197, 0.5045, -0.0473, 0.2032, 0.2139, 0.2278, -0.192, 0.5075, -0.0257, 0.3343, 0.3519, 0.3748, -0.1955, 0.5082, -0.052, 0.2828, 0.2976, 0.317,
          -0.1911, 0.5077, -0.0693, 0.2922, 0.3075, 0.3275, -0.1985, 0.504, -0.1059, 0.1522, 0.1602, 0.1706, -0.1973, 0.4984, -0.1268, 0.2118, 0.2229, 0.2374,
          -0.181, 0.506, -0.1099, 0.2085, 0.2194, 0.2337, -0.1858, 0.4989, -0.1418, 0.2316, 0.2438, 0.2596, -0.1525, 0.5151, -0.0455, 0.3463, 0.3645, 0.3882,
          -0.1577, 0.5108, -0.0705, 0.3697, 0.3891, 0.4144, -0.1498, 0.5084, -0.1383, 0.3118, 0.3282, 0.3495, -0.1586, 0.509, -0.121, 0.2608, 0.2746, 0.2924,
          -0.1621, 0.5044, -0.1416, 0.336, 0.3537, 0.3767, -0.2894, 0.2759, -0.2464, 0.1472, 0.155, 0.165, -0.2842, 0.3112, -0.2567, 0.395, 0.4158, 0.4429,
          -0.2982, 0.2571, -0.2612, 0.2235, 0.2352, 0.2505, -0.2885, 0.255, -0.2716, 0.1514, 0.1594, 0.1697, -0.2819, 0.2727, -0.2687, 0.2152, 0.2265, 0.2413,
          -0.2786, 0.2895, -0.2732, 0.3623, 0.3814, 0.4062, -0.2805, 0.1962, -0.3202, 0.2751, 0.2896, 0.3084, -0.2852, 0.2212, -0.3052, 0.2617, 0.2755, 0.2934,
          -0.2858, 0.235, -0.2972, 0.2453, 0.2582, 0.275, -0.2781, 0.254, -0.2837, 0.1072, 0.1128, 0.1202, -0.2751, 0.2749, -0.2888, 0.3496, 0.368, 0.392,
          -0.2781, 0.2427, -0.2983, 0.1657, 0.1745, 0.1858, -0.2669, 0.2549, -0.3074, 0.1779, 0.1872, 0.1994, -0.2673, 0.2937, -0.2931, 0.4091, 0.4306, 0.4586,
          -0.2608, 0.306, -0.3038, 0.2476, 0.2606, 0.2775, -0.2743, 0.389, -0.1812, 0.3274, 0.3446, 0.367, -0.284, 0.3634, -0.1935, 0.2879, 0.3031, 0.3228,
          -0.2968, 0.311, -0.2243, 0.3491, 0.3675, 0.3914, -0.2775, 0.3637, -0.2174, 0.3423, 0.3603, 0.3837, -0.2766, 0.3453, -0.2463, 0.3091, 0.3253, 0.3465,
          -0.2767, 0.3953, -0.168, 0.2609, 0.2746, 0.2925, -0.26, 0.4425, -0.1599, 0.1545, 0.1626, 0.1732, -0.2631, 0.3996, -0.1947, 0.3455, 0.3637, 0.3873,
          -0.273, 0.3788, -0.1962, 0.3545, 0.3732, 0.3975, -0.2646, 0.3623, -0.2556, 0.336, 0.3537, 0.3767, -0.2677, 0.3299, -0.2739, 0.3028, 0.3187, 0.3394,
          -0.2611, 0.3629, -0.2637, 0.3071, 0.3233, 0.3443, -0.2615, 0.4205, -0.1818, 0.2029, 0.2136, 0.2275, -0.247, 0.4511, -0.1847, 0.2956, 0.3112, 0.3314,
          -0.2583, 0.3998, -0.2091, 0.332, 0.3494, 0.3722, -0.2412, 0.4441, -0.2017, 0.308, 0.3242, 0.3452, -0.2519, 0.404, -0.2233, 0.3092, 0.3255, 0.3466,
          -0.2589, 0.3854, -0.2287, 0.3463, 0.3645, 0.3882, -0.2359, 0.4228, -0.2348, 0.309, 0.3252, 0.3464, -0.2467, 0.3908, -0.2597, 0.2122, 0.2234, 0.2379,
          -0.2454, 0.3845, -0.2746, 0.3106, 0.3269, 0.3482, -0.256, 0.3377, -0.2969, 0.229, 0.241, 0.2567, -0.2487, 0.3733, -0.2896, 0.3733, 0.393, 0.4185,
          -0.2314, 0.4449, -0.2222, 0.3493, 0.3677, 0.3916, -0.2449, 0.402, -0.2517, 0.2618, 0.2756, 0.2935, -0.2259, 0.4056, -0.2803, 0.2671, 0.2812, 0.2994,
          -0.2429, 0.3721, -0.3007, 0.3866, 0.4069, 0.4333, -0.2353, 0.3876, -0.2931, 0.3659, 0.3852, 0.4102, -0.2193, 0.4487, -0.2363, 0.254, 0.2674, 0.2847,
          -0.2251, 0.4259, -0.2519, 0.289, 0.3042, 0.324, -0.2175, 0.4308, -0.2561, 0.3069, 0.3231, 0.3441, -0.2159, 0.4206, -0.2726, 0.3036, 0.3196, 0.3404,
          -0.2179, 0.3874, -0.3086, 0.3216, 0.3385, 0.3605, -0.2142, 0.4069, -0.2891, 0.2745, 0.2889, 0.3077, -0.198, 0.4582, -0.2418, 0.2988, 0.3145, 0.3349,
          -0.1965, 0.4378, -0.2616, 0.3047, 0.3207, 0.3416, -0.1947, 0.4029, -0.2984, 0.3212, 0.3381, 0.3601, -0.1805, 0.458, -0.2498, 0.273, 0.2874, 0.306,
          -0.1835, 0.4304, -0.2737, 0.3922, 0.4129, 0.4397, -0.188, 0.4, -0.3001, 0.238, 0.2505, 0.2668, -0.1767, 0.4233, -0.2808, 0.3546, 0.3733, 0.3975,
          -0.1312, 0.4411, -0.2744, 0.234, 0.2463, 0.2623, -0.1466, 0.4115, -0.2908, 0.2984, 0.3141, 0.3345, -0.2413, 0.4642, -0.1803, 0.2805, 0.2953, 0.3144,
          -0.2422, 0.4703, -0.1627, 0.2038, 0.2145, 0.2284, -0.233, 0.4797, -0.1635, 0.1392, 0.1465, 0.156, -0.2296, 0.4774, -0.1797, 0.2677, 0.2817, 0.3001,
          -0.2259, 0.4614, -0.209, 0.2364, 0.2488, 0.265, -0.2176, 0.4778, -0.199, 0.21, 0.221, 0.2354, -0.207, 0.4924, -0.1864, 0.2322, 0.2444, 0.2603,
          -0.1985, 0.4964, -0.1828, 0.272, 0.2863, 0.3049, -0.2011, 0.4888, -0.2003, 0.1917, 0.2018, 0.2149, -0.1939, 0.4953, -0.1931, 0.2409, 0.2536, 0.2701,
          -0.1983, 0.4765, -0.2186, 0.2231, 0.2348, 0.2501, -0.1804, 0.4907, -0.2053, 0.2938, 0.3092, 0.3293, -0.1846, 0.4708, -0.2338, 0.2471, 0.2601, 0.277,
          -0.1758, 0.4785, -0.2238, 0.2885, 0.3037, 0.3234, -0.1574, 0.5003, -0.1723, 0.3165, 0.3332, 0.3548, -0.142, 0.4982, -0.1986, 0.2829, 0.2978, 0.3171,
          -0.146, 0.4712, -0.2413, 0.3405, 0.3584, 0.3817, -0.2856, 0.0106, -0.3045, 0.2635, 0.2774, 0.2954, -0.2937, 0.0499, -0.3117, 0.2822, 0.297, 0.3163,
          -0.285, 0.0425, -0.3241, 0.2855, 0.3005, 0.3201, -0.2882, 0.0834, -0.3258, 0.2196, 0.2312, 0.2462, -0.2956, 0.1153, -0.3278, 0.2487, 0.2618, 0.2788,
          -0.2805, 0.0946, -0.3363, 0.259, 0.2726, 0.2904, -0.284, 0.1365, -0.3392, 0.2212, 0.2329, 0.248, -0.2771, 0.0091, -0.3157, 0.2472, 0.2602, 0.2772,
          -0.2688, 0.0101, -0.3241, 0.2279, 0.2399, 0.2555, -0.2743, 0.0275, -0.3282, 0.2533, 0.2666, 0.284, -0.2712, 0.048, -0.3355, 0.292, 0.3073, 0.3273,
          -0.2781, 0.0795, -0.3329, 0.2728, 0.2872, 0.3058, -0.266, 0.0817, -0.341, 0.2892, 0.3044, 0.3242, -0.2553, 0.1133, -0.3495, 0.2562, 0.2697, 0.2872,
          -0.2554, 0.0358, -0.3386, 0.2999, 0.3157, 0.3362, -0.2546, 0.077, -0.3453, 0.2998, 0.3155, 0.3361, -0.2573, 0.161, -0.348, 0.2436, 0.2564, 0.2731,
          -0.2382, 0.0361, -0.3405, 0.2306, 0.2427, 0.2585, -0.2112, 0.0982, -0.3556, 0.2273, 0.2393, 0.2548, -0.2365, 0.1237, -0.3549, 0.2103, 0.2213, 0.2357,
          -0.229, 0.1301, -0.357, 0.1913, 0.2013, 0.2144, -0.222, 0.0283, -0.3413, 0.1851, 0.1949, 0.2076, -0.2109, 0.051, -0.3452, 0.1871, 0.197, 0.2098,
          -0.2141, 0.159, -0.3547, 0.187, 0.1968, 0.2096, -0.2086, 0.1421, -0.358, 0.1758, 0.185, 0.1971, -0.1851, 0.0113, -0.3407, 0.2277, 0.2397, 0.2552,
          -0.1852, 0.0457, -0.3466, 0.2001, 0.2107, 0.2244, -0.2006, 0.0799, -0.3544, 0.236, 0.2484, 0.2646, -0.1812, 0.1194, -0.3612, 0.2162, 0.2276, 0.2423,
          -0.1772, 0.0732, -0.3539, 0.2314, 0.2436, 0.2594, -0.1626, 0.1044, -0.3624, 0.1794, 0.1888, 0.2011, -0.1629, 0.1401, -0.3593, 0.2569, 0.2704, 0.288,
          -0.1612, 0.0294, -0.3487, 0.2121, 0.2233, 0.2378, -0.157, 0.0619, -0.3554, 0.1947, 0.205, 0.2183, -0.2864, 0.1655, -0.3292, 0.2772, 0.2918, 0.3107,
          -0.2703, 0.216, -0.3239, 0.1809, 0.1904, 0.2028, -0.2728, 0.2361, -0.3081, 0.1557, 0.1639, 0.1746, -0.2807, 0.1556, -0.339, 0.2917, 0.307, 0.327,
          -0.2737, 0.1865, -0.3318, 0.2921, 0.3075, 0.3275, -0.2498, 0.2355, -0.3228, 0.0408, 0.043, 0.0458, -0.2596, 0.2484, -0.3159, 0.161, 0.1695, 0.1805,
          -0.2646, 0.1883, -0.3366, 0.2538, 0.2672, 0.2846, -0.2606, 0.2624, -0.3172, 0.2436, 0.2564, 0.2731, -0.2549, 0.2184, -0.3307, 0.1684, 0.1772, 0.1887,
          -0.2542, 0.2578, -0.3241, 0.2822, 0.297, 0.3163, -0.2525, 0.1991, -0.3378, 0.1744, 0.1836, 0.1955, -0.2366, 0.2411, -0.3287, 0.156, 0.1643, 0.1749,
          -0.236, 0.2539, -0.3313, 0.2986, 0.3144, 0.3348, -0.2367, 0.2756, -0.3316, 0.3317, 0.3492, 0.3719, -0.2377, 0.1603, -0.3524, 0.2445, 0.2573, 0.274,
          -0.236, 0.1795, -0.347, 0.2266, 0.2386, 0.2541, -0.2403, 0.2301, -0.3292, 0.0673, 0.0709, 0.0755, -0.2165, 0.2336, -0.3319, 0.0871, 0.0917, 0.0976,
          -0.2072, 0.2999, -0.3391, 0.2342, 0.2466, 0.2626, -0.2138, 0.1923, -0.3499, 0.1893, 0.1993, 0.2122, -0.2136, 0.217, -0.3378, 0.0832, 0.0876, 0.0933,
          -0.221, 0.2552, -0.3342, 0.2591, 0.2728, 0.2905, -0.188, 0.1788, -0.3558, 0.2059, 0.2168, 0.2309, -0.1972, 0.2174, -0.3439, 0.1569, 0.1652, 0.1759,
          -0.1969, 0.2361, -0.3404, 0.1042, 0.1097, 0.1168, -0.1992, 0.2553, -0.3424, 0.2755, 0.29, 0.3089, -0.188, 0.2798, -0.3433, 0.2545, 0.2679, 0.2853,
          -0.183, 0.3022, -0.3414, 0.2685, 0.2827, 0.301, -0.1817, 0.2, -0.3547, 0.2463, 0.2593, 0.2761, -0.1674, 0.2292, -0.3486, 0.2168, 0.2282, 0.2431,
          -0.1408, 0.236, -0.3513, 0.1647, 0.1734, 0.1846, -0.1754, 0.2576, -0.3481, 0.2646, 0.2785, 0.2966, -0.1683, 0.301, -0.3416, 0.2532, 0.2665, 0.2838,
          -0.164, 0.1985, -0.3571, 0.2736, 0.288, 0.3067, -0.148, 0.2895, -0.3452, 0.3125, 0.329, 0.3503, -0.1515, 0.1745, -0.3576, 0.2475, 0.2605, 0.2775,
          -0.2515, 0.3273, -0.3105, 0.2148, 0.2261, 0.2408, -0.2463, 0.3042, -0.3214, 0.2607, 0.2744, 0.2923, -0.2411, 0.3423, -0.3166, 0.2737, 0.2881, 0.3068,
          -0.231, 0.3672, -0.3138, 0.3464, 0.3646, 0.3883, -0.2335, 0.3403, -0.3217, 0.2704, 0.2846, 0.3031, -0.2102, 0.3973, -0.3021, 0.2869, 0.302, 0.3217,
          -0.2204, 0.3143, -0.3328, 0.296, 0.3116, 0.3319, -0.2105, 0.3774, -0.3189, 0.2763, 0.2908, 0.3097, -0.2013, 0.3813, -0.3173, 0.2743, 0.2887, 0.3075,
          -0.2038, 0.3155, -0.3365, 0.2221, 0.2338, 0.249, -0.1991, 0.3675, -0.3226, 0.2698, 0.284, 0.3025, -0.1734, 0.3539, -0.3279, 0.3351, 0.3527, 0.3757,
          -0.1701, 0.3723, -0.3196, 0.2842, 0.2992, 0.3186, -0.1544, 0.3947, -0.3011, 0.2153, 0.2266, 0.2413, -0.1537, 0.3366, -0.3318, 0.3024, 0.3183, 0.339,
          -0.1395, 0.5186, -0.0273, 0.3522, 0.3707, 0.3948, -0.1215, 0.5207, -0.0224, 0.3232, 0.3403, 0.3624, -0.1409, 0.5164, -0.0845, 0.3714, 0.3909, 0.4163,
          -0.1301, 0.5175, -0.0984, 0.361, 0.38, 0.4047, -0.1287, 0.5142, -0.1201, 0.3063, 0.3224, 0.3434, -0.128, 0.5185, -0.0567, 0.3877, 0.4081, 0.4346,
          -0.1123, 0.5233, -0.0481, 0.3207, 0.3376, 0.3596, -0.1024, 0.5266, -0.085, 0.4005, 0.4215, 0.4489, -0.0967, 0.531, -0.0084, 0.4084, 0.4299, 0.4579,
          -0.1019, 0.5277, -0.0273, 0.3485, 0.3668, 0.3906, -0.0974, 0.5265, -0.0678, 0.3648, 0.384, 0.4089, -0.0805, 0.5367, -0.0264, 0.3544, 0.373, 0.3973,
          -0.085, 0.5346, -0.047, 0.3365, 0.3542, 0.3773, -0.0823, 0.5305, -0.0818, 0.3756, 0.3954, 0.4211, -0.0843, 0.5313, -0.1055, 0.3753, 0.3951, 0.4208,
          -0.0883, 0.5259, -0.1277, 0.3316, 0.349, 0.3717, -0.0679, 0.5299, -0.1445, 0.2415, 0.2543, 0.2708, -0.0616, 0.5388, -0.0536, 0.3343, 0.3519, 0.3748,
          -0.0682, 0.5315, -0.1196, 0.3157, 0.3323, 0.3539, -0.0497, 0.5419, -0.0347, 0.3229, 0.3399, 0.362, -0.0476, 0.5393, -0.0676, 0.268, 0.2821, 0.3005,
          -0.0504, 0.5345, -0.0958, 0.339, 0.3568, 0.38, -0.0554, 0.5316, -0.1364, 0.2592, 0.2728, 0.2906, -0.0367, 0.5287, -0.1503, 0.2044, 0.2152, 0.2291,
          -0.03, 0.5369, -0.01, 0.2577, 0.2712, 0.2889, -0.0265, 0.5391, -0.0295, 0.2729, 0.2873, 0.306, -0.0277, 0.5341, -0.0921, 0.4009, 0.422, 0.4494,
          -0.0289, 0.5323, -0.1248, 0.2972, 0.3128, 0.3332, -0.1438, 0.4532, -0.2602, 0.3251, 0.3422, 0.3645, -0.1358, 0.4322, -0.2797, 0.2494, 0.2625, 0.2796,
          -0.1039, 0.3964, -0.2939, 0.2226, 0.2343, 0.2496, -0.1228, 0.4333, -0.2795, 0.2301, 0.2422, 0.2579, -0.1042, 0.4432, -0.2713, 0.2743, 0.2887, 0.3075,
          -0.0855, 0.4405, -0.2716, 0.1531, 0.1611, 0.1716, -0.0753, 0.4012, -0.291, 0.1822, 0.1918, 0.2043, -0.0515, 0.4213, -0.2839, 0.2177, 0.2292, 0.2441,
          -0.0652, 0.4407, -0.273, 0.1313, 0.1382, 0.1472, -0.0432, 0.4529, -0.2646, 0.197, 0.2074, 0.2209, -0.0386, 0.4099, -0.2939, 0.1999, 0.2104, 0.2241,
          -0.0063, 0.4399, -0.2758, 0.2088, 0.2198, 0.2341, -0.1458, 0.5047, -0.1642, 0.2875, 0.3026, 0.3223, -0.1383, 0.4921, -0.2123, 0.2734, 0.2878, 0.3065,
          -0.1361, 0.4795, -0.2331, 0.3048, 0.3209, 0.3417, -0.1176, 0.5142, -0.1644, 0.2624, 0.2763, 0.2942, -0.1266, 0.4645, -0.2505, 0.3025, 0.3184, 0.3391,
          -0.1115, 0.4724, -0.2465, 0.2528, 0.2661, 0.2834, -0.1015, 0.5061, -0.1996, 0.2495, 0.2626, 0.2797, -0.1013, 0.5123, -0.1805, 0.2849, 0.2999, 0.3194,
          -0.1037, 0.4965, -0.216, 0.2425, 0.2553, 0.2719, -0.0897, 0.4839, -0.233, 0.2904, 0.3057, 0.3256, -0.1078, 0.4586, -0.2602, 0.2959, 0.3115, 0.3318,
          -0.0708, 0.5269, -0.1627, 0.2932, 0.3086, 0.3287, -0.0519, 0.5194, -0.198, 0.2801, 0.2948, 0.314, -0.0702, 0.5081, -0.2094, 0.3095, 0.3258, 0.347,
          -0.0679, 0.4675, -0.253, 0.2489, 0.2621, 0.2791, -0.0723, 0.4747, -0.2465, 0.2663, 0.2803, 0.2985, -0.0561, 0.4925, -0.2316, 0.2683, 0.2825, 0.3008,
          -0.0502, 0.5255, -0.1776, 0.2705, 0.2847, 0.3032, -0.0471, 0.5077, -0.2186, 0.3201, 0.3369, 0.3588, -0.0263, 0.5289, -0.1583, 0.2321, 0.2443, 0.2602,
          -0.0259, 0.5255, -0.2021, 0.2352, 0.2476, 0.2637, -0.0304, 0.5122, -0.2218, 0.2963, 0.3119, 0.3321, -0.0461, 0.4775, -0.2471, 0.2055, 0.2163, 0.2303,
          -0.0288, 0.5004, -0.2346, 0.3003, 0.3161, 0.3366, -0.0298, 0.4574, -0.2628, 0.1963, 0.2067, 0.2201, -0.025, 0.4881, -0.2448, 0.2589, 0.2726, 0.2903,
          -0.0112, 0.5307, -0.1837, 0.2945, 0.31, 0.3301, -0.1238, 0.0285, -0.3536, 0.1983, 0.2088, 0.2224, -0.1286, 0.0824, -0.3629, 0.1959, 0.2062, 0.2196,
          -0.1489, 0.1232, -0.3634, 0.2058, 0.2166, 0.2307, -0.1404, 0.1494, -0.3643, 0.1985, 0.2089, 0.2225, -0.118, 0.0423, -0.356, 0.1801, 0.1896, 0.2019,
          -0.1255, 0.1187, -0.3674, 0.2001, 0.2106, 0.2243, -0.1218, 0.1588, -0.3654, 0.2303, 0.2425, 0.2582, -0.0873, 0.0079, -0.3561, 0.2105, 0.2216, 0.236,
          -0.092, 0.0341, -0.357, 0.2, 0.2105, 0.2242, -0.1015, 0.102, -0.373, 0.2365, 0.2489, 0.2651, -0.0854, 0.0787, -0.3699, 0.2135, 0.2248, 0.2394,
          -0.0844, 0.1052, -0.3761, 0.234, 0.2463, 0.2623, -0.0776, 0.1302, -0.3779, 0.2286, 0.2406, 0.2563, -0.0721, 0.1538, -0.3776, 0.2338, 0.2461, 0.2621,
          -0.0618, 0.0066, -0.3553, 0.225, 0.2368, 0.2522, -0.0654, 0.0306, -0.358, 0.249, 0.2621, 0.2792, -0.0659, 0.0862, -0.3711, 0.2082, 0.2192, 0.2335,
          -0.0512, 0.1081, -0.3757, 0.2979, 0.3135, 0.3339, -0.0468, 0.1281, -0.3781, 0.2633, 0.2772, 0.2952, -0.0641, 0.141, -0.3784, 0.2433, 0.2562, 0.2728,
          -0.0504, 0.0501, -0.3634, 0.2012, 0.2118, 0.2255, -0.0398, 0.0887, -0.3741, 0.2572, 0.2708, 0.2884, -0.0397, 0.1394, -0.3812, 0.2198, 0.2314, 0.2464,
          -0.0269, 0.0139, -0.3606, 0.1982, 0.2087, 0.2222, -0.0218, 0.0609, -0.367, 0.2669, 0.281, 0.2992, -0.0072, 0.098, -0.3741, 0.2241, 0.2359, 0.2512,
          -0.1353, 0.2049, -0.3566, 0.2455, 0.2584, 0.2752, -0.1425, 0.2188, -0.3519, 0.2108, 0.2219, 0.2364, -0.145, 0.2576, -0.3533, 0.2661, 0.2801, 0.2983,
          -0.1355, 0.2114, -0.3554, 0.2021, 0.2127, 0.2265, -0.127, 0.2236, -0.3485, 0.1042, 0.1097, 0.1168, -0.1229, 0.2372, -0.3515, 0.2082, 0.2191, 0.2334,
          -0.1233, 0.2559, -0.3521, 0.2513, 0.2646, 0.2818, -0.1266, 0.2876, -0.3461, 0.2282, 0.2402, 0.2558, -0.0871, 0.1892, -0.3636, 0.2688, 0.283, 0.3014,
          -0.1136, 0.2221, -0.3507, 0.1475, 0.1553, 0.1654, -0.1137, 0.229, -0.3488, 0.1467, 0.1545, 0.1645, -0.1092, 0.2424, -0.3537, 0.1925, 0.2026, 0.2158,
          -0.0939, 0.2491, -0.3538, 0.1972, 0.2076, 0.2211, -0.1046, 0.2937, -0.3469, 0.2104, 0.2215, 0.2358, -0.0924, 0.1606, -0.3706, 0.2283, 0.2403, 0.2559,
          -0.1005, 0.2343, -0.3515, 0.1663, 0.175, 0.1864, -0.095, 0.2696, -0.3507, 0.1665, 0.1753, 0.1867, -0.0818, 0.2917, -0.3443, 0.1923, 0.2024, 0.2156,
          -0.0776, 0.1943, -0.3626, 0.2218, 0.2335, 0.2486, -0.0821, 0.2167, -0.3517, 0.1139, 0.1199, 0.1277, -0.083, 0.2354, -0.3551, 0.2363, 0.2487, 0.2649,
          -0.0677, 0.2508, -0.3522, 0.2211, 0.2327, 0.2478, -0.0665, 0.2729, -0.3507, 0.1763, 0.1856, 0.1976, -0.0649, 0.2919, -0.3435, 0.1929, 0.203, 0.2162,
          -0.0642, 0.1717, -0.3746, 0.2185, 0.23, 0.2449, -0.0645, 0.1986, -0.3605, 0.1366, 0.1438, 0.1532, -0.0626, 0.2315, -0.3568, 0.2547, 0.2681, 0.2855,
          -0.0306, 0.2931, -0.3471, 0.2247, 0.2365, 0.2519, -0.0486, 0.1685, -0.3765, 0.2097, 0.2208, 0.2351, -0.0463, 0.2545, -0.3565, 0.1721, 0.1812, 0.193,
          -0.0309, 0.2816, -0.3514, 0.224, 0.2358, 0.2512, -0.032, 0.1991, -0.3675, 0.1827, 0.1924, 0.2049, -0.0318, 0.2298, -0.3638, 0.2802, 0.2949, 0.3141,
          -0.0115, 0.2546, -0.364, 0.1136, 0.1196, 0.1273, -0.0086, 0.1609, -0.3855, 0.2507, 0.2638, 0.281, -0.0275, 0.1792, -0.3771, 0.1741, 0.1833, 0.1952,
          0.0028, 0.1935, -0.3774, 0.1666, 0.1754, 0.1868, -0.1343, 0.376, -0.3108, 0.2235, 0.2353, 0.2506, -0.1471, 0.316, -0.3397, 0.3037, 0.3197, 0.3405,
          -0.1251, 0.3609, -0.3181, 0.2249, 0.2367, 0.2521, -0.1024, 0.3675, -0.3121, 0.1776, 0.1869, 0.1991, -0.1178, 0.3258, -0.3354, 0.2783, 0.2929, 0.312,
          -0.1023, 0.3428, -0.329, 0.2242, 0.236, 0.2514, -0.0482, 0.3739, -0.308, 0.2052, 0.216, 0.23, -0.0861, 0.3287, -0.3322, 0.165, 0.1737, 0.185, -0.068,
          0.3466, -0.3206, 0.0971, 0.1022, 0.1088, -0.0573, 0.362, -0.314, 0.1336, 0.1406, 0.1497, -0.0648, 0.3353, -0.3277, 0.1137, 0.1197, 0.1275, -0.0575,
          0.3119, -0.3391, 0.1512, 0.1591, 0.1695, -0.0464, 0.3364, -0.3273, 0.0982, 0.1034, 0.1101, -0.0451, 0.325, -0.3353, 0.1935, 0.2037, 0.2169, -0.0271,
          0.3726, -0.3124, 0.1645, 0.1732, 0.1844, -0.0274, 0.3915, -0.3048, 0.1931, 0.2032, 0.2164, -0.0289, 0.3389, -0.3293, 0.0998, 0.105, 0.1118, -0.4724,
          0.0005, 0.0801, 0.1932, 0.2033, 0.2166, -0.4723, -0.0011, 0.0703, 0.1675, 0.1763, 0.1878, -0.4566, -0.0084, 0.1204, 0.1208, 0.1272, 0.1354, -0.4554,
          -0.0223, 0.1118, 0.1341, 0.1411, 0.1503, -0.4573, -0.034, 0.0868, 0.2012, 0.2118, 0.2256, -0.4689, -0.0107, 0.0858, 0.1902, 0.2002, 0.2132, -0.4646,
          -0.0257, 0.085, 0.2189, 0.2304, 0.2454, -0.4529, -0.0339, 0.0583, 0.1868, 0.1966, 0.2094, -0.4633, -0.0253, 0.0672, 0.1888, 0.1987, 0.2116, -0.4551,
          -0.0283, 0.0478, 0.1355, 0.1426, 0.1519, -0.4515, -0.021, 0.0371, 0.1052, 0.1108, 0.118, -0.368, 0.0091, 0.2923, 0.1689, 0.1778, 0.1893, -0.3481,
          -0.0246, 0.3003, 0.1081, 0.1138, 0.1211, -0.3502, -0.0091, 0.3066, 0.1352, 0.1423, 0.1516, -0.3284, -0.0016, 0.3233, 0.0933, 0.0982, 0.1046, -0.3306,
          -0.036, 0.2994, 0.182, 0.1916, 0.204, -0.3349, -0.0294, 0.3065, 0.1592, 0.1676, 0.1785, -0.3354, -0.0114, 0.3174, 0.0947, 0.0996, 0.1061, -0.2993,
          -0.0274, 0.3269, 0.0937, 0.0986, 0.105, -0.319, -0.0166, 0.3215, 0.104, 0.1095, 0.1166, -0.3055, -0.0365, 0.3112, 0.164, 0.1726, 0.1838, -0.3152,
          -0.0302, 0.3161, 0.1426, 0.1501, 0.1598, -0.428, 0.0002, 0.1741, 0.1538, 0.1619, 0.1724, -0.4347, -0.0158, 0.1529, 0.1392, 0.1466, 0.1561, -0.418,
          0.0115, 0.1991, 0.2317, 0.2439, 0.2597, -0.4176, -0.0214, 0.1771, 0.1508, 0.1588, 0.1691, -0.4083, -0.0075, 0.2123, 0.2011, 0.2117, 0.2255, -0.4138,
          -0.0311, 0.1707, 0.122, 0.1285, 0.1368, -0.4171, -0.0344, 0.1576, 0.1544, 0.1626, 0.1731, -0.4304, -0.0272, 0.1497, 0.1669, 0.1757, 0.1871, -0.3911,
          -0.0104, 0.2409, 0.1363, 0.1435, 0.1529, -0.3908, -0.0239, 0.2322, 0.1502, 0.1581, 0.1684, -0.3933, -0.0336, 0.2108, 0.1839, 0.1936, 0.2062, -0.3931,
          -0.0284, 0.2221, 0.1486, 0.1564, 0.1666, -0.4075, -0.0245, 0.1979, 0.1882, 0.1981, 0.2109, -0.4045, -0.035, 0.1783, 0.1317, 0.1386, 0.1476, -0.4068,
          -0.0369, 0.1602, 0.0975, 0.1026, 0.1093, -0.3748, 0.0067, 0.2827, 0.165, 0.1737, 0.185, -0.3723, -0.0247, 0.258, 0.1651, 0.1738, 0.1851, -0.3798,
          -0.0041, 0.2622, 0.12, 0.1263, 0.1345, -0.3821, -0.0333, 0.2326, 0.1837, 0.1933, 0.2059, -0.3869, -0.0363, 0.2169, 0.1835, 0.1932, 0.2058, -0.3924,
          -0.0382, 0.173, 0.1233, 0.1297, 0.1382, -0.356, -0.0329, 0.2823, 0.1425, 0.15, 0.1598, -0.3609, -0.0236, 0.2858, 0.1442, 0.1517, 0.1616, -0.3627,
          -0.0328, 0.2606, 0.1719, 0.181, 0.1928, -0.3671, -0.0237, 0.2716, 0.1684, 0.1773, 0.1888, -0.3688, -0.0381, 0.2371, 0.1914, 0.2014, 0.2145, -0.3721,
          -0.0397, 0.2202, 0.2076, 0.2185, 0.2327, -0.3627, -0.0419, 0.1857, 0.1382, 0.1454, 0.1549, -0.3706, -0.039, 0.155, 0.1057, 0.1113, 0.1185, -0.3504,
          -0.0368, 0.2604, 0.1368, 0.144, 0.1534, -0.3524, -0.0405, 0.2383, 0.1653, 0.174, 0.1853, -0.3442, -0.0424, 0.2039, 0.2079, 0.2189, 0.2331, -0.3508,
          -0.0407, 0.1369, 0.1563, 0.1645, 0.1752, -0.3208, -0.0404, 0.254, 0.1519, 0.1599, 0.1703, -0.3186, -0.0414, 0.2434, 0.1212, 0.1276, 0.1359, -0.3148,
          -0.0424, 0.1571, 0.1537, 0.1618, 0.1723, -0.3298, -0.0392, 0.2799, 0.1524, 0.1605, 0.1709, -0.3206, -0.0434, 0.1841, 0.2382, 0.2507, 0.267, -0.4347,
          -0.0326, 0.1247, 0.1799, 0.1894, 0.2017, -0.4384, -0.025, 0.1371, 0.1501, 0.158, 0.1683, -0.4432, -0.0356, 0.1027, 0.1742, 0.1834, 0.1953, -0.444,
          -0.0379, 0.0848, 0.2185, 0.2301, 0.245, -0.4343, -0.0377, 0.056, 0.1806, 0.1902, 0.2025, -0.4278, -0.0375, 0.0936, 0.1738, 0.183, 0.1949, -0.3974,
          -0.0384, 0.1149, 0.1684, 0.1772, 0.1888, -0.4032, -0.037, 0.0844, 0.1845, 0.1943, 0.2069, -0.382, -0.0379, 0.0503, 0.1251, 0.1317, 0.1402, -0.3927,
          -0.039, 0.0313, 0.1238, 0.1303, 0.1388, -0.3553, -0.0396, 0.1043, 0.1293, 0.1361, 0.1449, -0.36, -0.0404, 0.0815, 0.1072, 0.1129, 0.1202, -0.37,
          -0.039, 0.0473, 0.1525, 0.1605, 0.1709, -0.348, -0.0384, 0.0484, 0.1774, 0.1867, 0.1989, -0.3342, -0.0425, 0.0912, 0.1655, 0.1742, 0.1855, -0.3086,
          -0.044, 0.1113, 0.1783, 0.1876, 0.1998, -0.3061, -0.0422, 0.0745, 0.2249, 0.2368, 0.2521, -0.3188, -0.0407, 0.0497, 0.1714, 0.1805, 0.1922, -0.2901,
          0.0098, 0.3409, 0.1306, 0.1375, 0.1464, -0.2696, -0.0371, 0.3292, 0.1006, 0.1059, 0.1128, -0.2781, -0.0185, 0.3403, 0.1296, 0.1364, 0.1453, -0.2775,
          -0.0278, 0.3357, 0.1131, 0.119, 0.1268, -0.2554, -0.0393, 0.3188, 0.1295, 0.1363, 0.1451, -0.2473, -0.0107, 0.3562, 0.1178, 0.124, 0.1321, -0.236,
          -0.0357, 0.3468, 0.1458, 0.1534, 0.1634, -0.2653, -0.0302, 0.3413, 0.1115, 0.1174, 0.125, -0.2618, 0.0075, 0.3535, 0.1152, 0.1213, 0.1292, -0.2358,
          -0.0228, 0.358, 0.1518, 0.1597, 0.1701, -0.2364, -0.0093, 0.3647, 0.1374, 0.1446, 0.154, -0.2221, -0.0409, 0.335, 0.1268, 0.1335, 0.1422, -0.2129,
          0.0101, 0.3803, 0.1943, 0.2046, 0.2179, -0.2157, -0.0373, 0.3561, 0.157, 0.1653, 0.176, -0.2174, -0.0282, 0.3659, 0.1813, 0.1908, 0.2033, -0.2279,
          -0.0386, 0.2878, 0.202, 0.2126, 0.2265, -0.1952, -0.0202, 0.3783, 0.1398, 0.1472, 0.1568, -0.1822, -0.0369, 0.3677, 0.1255, 0.1321, 0.1407, -0.1822,
          -0.0413, 0.3376, 0.1128, 0.1187, 0.1265, -0.1961, -0.037, 0.2756, 0.2003, 0.2108, 0.2245, -0.1713, -0.0337, 0.3773, 0.1374, 0.1447, 0.1541, -0.1756,
          0.0092, 0.3944, 0.1284, 0.1351, 0.1439, -0.1504, -0.0209, 0.3908, 0.1573, 0.1655, 0.1763, -0.1581, -0.005, 0.3923, 0.1381, 0.1454, 0.1548, -0.1564,
          -0.035, 0.3808, 0.1463, 0.154, 0.164, -0.1785, -0.04, 0.3577, 0.13, 0.1369, 0.1458, -0.2939, -0.0389, 0.2934, 0.1975, 0.2079, 0.2214, -0.2797, -0.039,
          0.2386, 0.1952, 0.2055, 0.2189, -0.2972, -0.0416, 0.1801, 0.1976, 0.208, 0.2216, -0.2598, -0.0382, 0.2543, 0.2134, 0.2247, 0.2393, -0.259, -0.0408,
          0.1964, 0.2216, 0.2333, 0.2485, -0.273, -0.0428, 0.1631, 0.1498, 0.1577, 0.168, -0.2545, -0.0405, 0.2144, 0.2248, 0.2366, 0.252, -0.2372, -0.0408,
          0.1676, 0.1824, 0.192, 0.2045, -0.2175, -0.0355, 0.2512, 0.1852, 0.1949, 0.2076, -0.2105, -0.0356, 0.2162, 0.1827, 0.1923, 0.2048, -0.1945, -0.0361,
          0.1541, 0.2209, 0.2325, 0.2476, -0.1853, -0.0361, 0.2431, 0.2045, 0.2153, 0.2293, -0.1854, -0.0352, 0.1882, 0.1512, 0.1591, 0.1695, -0.174, -0.0337,
          0.175, 0.1914, 0.2015, 0.2146, -0.1701, -0.04, 0.2942, 0.1283, 0.1351, 0.1438, -0.1687, -0.0343, 0.2164, 0.1464, 0.1541, 0.1641, -0.16, -0.0364,
          0.1451, 0.2068, 0.2176, 0.2318, -0.1597, -0.0375, 0.2725, 0.1197, 0.126, 0.1341, -0.1572, -0.0369, 0.2487, 0.1278, 0.1345, 0.1433, -0.1542, -0.0329,
          0.2049, 0.1376, 0.1448, 0.1542, -0.1472, -0.0316, 0.1722, 0.1458, 0.1534, 0.1634, -0.2946, -0.0393, 0.0335, 0.201, 0.2116, 0.2253, -0.2772, -0.043,
          0.1337, 0.2107, 0.2218, 0.2362, -0.2617, -0.0428, 0.1061, 0.2582, 0.2718, 0.2895, -0.2547, -0.0408, 0.0749, 0.2638, 0.2776, 0.2957, -0.2625, -0.0389,
          0.0276, 0.1969, 0.2073, 0.2208, -0.215, -0.0418, 0.1261, 0.2458, 0.2587, 0.2756, -0.2139, -0.0351, 0.0427, 0.2225, 0.2342, 0.2495, -0.2066, -0.0404,
          0.1007, 0.2532, 0.2665, 0.2838, -0.1875, -0.0392, 0.1178, 0.2368, 0.2493, 0.2655, -0.1969, -0.0382, 0.0687, 0.2354, 0.2478, 0.2639, -0.1797, -0.0377,
          0.0812, 0.2815, 0.2963, 0.3156, -0.1789, -0.038, 0.0471, 0.2852, 0.3002, 0.3197, -0.1555, -0.0379, 0.1182, 0.2312, 0.2433, 0.2592, -0.1308, -0.0388,
          0.0861, 0.2746, 0.289, 0.3078, -0.141, -0.043, 0.0478, 0.2796, 0.2943, 0.3134, -0.1359, -0.0193, 0.3932, 0.1585, 0.1668, 0.1777, -0.1394, -0.0005,
          0.3955, 0.1811, 0.1906, 0.203, -0.141, -0.0283, 0.3896, 0.1796, 0.189, 0.2013, -0.1538, -0.0385, 0.3639, 0.147, 0.1548, 0.1648, -0.1321, -0.0429,
          0.2986, 0.1083, 0.114, 0.1214, -0.121, -0.0028, 0.3959, 0.1255, 0.1321, 0.1407, -0.1126, -0.036, 0.3811, 0.1299, 0.1367, 0.1456, -0.1136, -0.0287,
          0.3896, 0.1205, 0.1269, 0.1351, -0.0932, -0.0402, 0.3609, 0.1265, 0.1331, 0.1418, -0.1239, -0.0407, 0.3523, 0.1383, 0.1456, 0.1551, -0.1109, -0.042,
          0.3232, 0.0778, 0.0819, 0.0872, -0.1049, -0.0178, 0.3919, 0.149, 0.1568, 0.167, -0.0637, -0.006, 0.3903, 0.1689, 0.1778, 0.1894, -0.085, -0.0344,
          0.3794, 0.1097, 0.1154, 0.1229, -0.0853, -0.0238, 0.3875, 0.145, 0.1527, 0.1626, -0.0755, -0.0377, 0.3677, 0.1036, 0.1091, 0.1161, -0.0791, -0.0445,
          0.3222, 0.1074, 0.113, 0.1204, -0.0663, -0.0346, 0.379, 0.0748, 0.0788, 0.0839, -0.0633, -0.0242, 0.3864, 0.1266, 0.1333, 0.142, -0.0454, -0.0399,
          0.3525, 0.0932, 0.0981, 0.1045, -0.0344, -0.0345, 0.3761, 0.1259, 0.1326, 0.1412, -0.0421, -0.0389, 0.3684, 0.1178, 0.124, 0.1321, -0.0266, -0.0424,
          0.3142, 0.1416, 0.1491, 0.1588, -0.0226, -0.0213, 0.3806, 0.1174, 0.1236, 0.1317, -0.0238, -0.0081, 0.3839, 0.1014, 0.1067, 0.1136, -0.1362, -0.0399,
          0.2738, 0.1506, 0.1585, 0.1688, -0.1177, -0.0343, 0.1983, 0.147, 0.1547, 0.1648, -0.1206, -0.0338, 0.1542, 0.2004, 0.211, 0.2247, -0.0933, -0.0442,
          0.3005, 0.0821, 0.0864, 0.092, -0.0676, -0.0398, 0.2323, 0.1341, 0.1411, 0.1503, -0.0979, -0.0379, 0.2169, 0.1679, 0.1767, 0.1882, -0.1024, -0.0325,
          0.1629, 0.1962, 0.2065, 0.2199, -0.0644, -0.0338, 0.1922, 0.1763, 0.1855, 0.1976, -0.0813, -0.043, 0.2806, 0.1431, 0.1506, 0.1604, -0.0687, -0.043,
          0.2609, 0.1013, 0.1066, 0.1136, -0.0472, -0.0375, 0.216, 0.2095, 0.2206, 0.2349, -0.0648, -0.0321, 0.1705, 0.2166, 0.228, 0.2428, -0.0483, -0.0419,
          0.2755, 0.0675, 0.0711, 0.0757, -0.0495, -0.0395, 0.2457, 0.132, 0.1389, 0.1479, -0.0438, -0.0326, 0.1532, 0.2855, 0.3005, 0.32, -0.0129, -0.0389,
          0.2581, 0.1169, 0.123, 0.131, -0.0195, -0.039, 0.2264, 0.1355, 0.1426, 0.1519, -0.0307, -0.0344, 0.1862, 0.2011, 0.2117, 0.2255, -0.0268, -0.0324,
          0.1517, 0.3123, 0.3287, 0.3501, -0.1262, -0.0352, 0.1234, 0.2009, 0.2115, 0.2252, -0.103, -0.0341, 0.1189, 0.2286, 0.2406, 0.2563, -0.0796, -0.033,
          0.1364, 0.2306, 0.2427, 0.2585, -0.106, -0.0401, 0.0863, 0.2903, 0.3055, 0.3254, -0.0854, -0.0443, 0.0433, 0.3148, 0.3314, 0.3529, -0.0822, -0.0362,
          0.0919, 0.2535, 0.2669, 0.2842, -0.0859, -0.041, 0.0668, 0.2593, 0.2729, 0.2907, -0.0682, -0.0366, 0.1089, 0.2112, 0.2223, 0.2367, -0.0407, -0.0424,
          0.0827, 0.2373, 0.2498, 0.266, -0.0601, -0.0451, 0.063, 0.2214, 0.233, 0.2482, -0.0341, -0.0369, 0.1217, 0.3068, 0.3229, 0.3439, -0.0468, -0.0366,
          0.103, 0.2329, 0.2452, 0.2611, -0.0134, -0.0385, 0.1065, 0.2689, 0.2831, 0.3015, -0.0125, -0.0461, 0.0697, 0.2275, 0.2395, 0.2551, -0.0256, -0.0477,
          0.0334, 0.2031, 0.2138, 0.2277, -0.4708, 0.1442, 0.1548, 0.1273, 0.134, 0.1427, -0.46, 0.1259, 0.1869, 0.1774, 0.1867, 0.1989, -0.4643, 0.1429,
          0.1819, 0.1064, 0.112, 0.1192, -0.4583, 0.0858, 0.1812, 0.1795, 0.189, 0.2012, -0.4525, 0.0507, 0.1546, 0.1775, 0.1868, 0.199, -0.4561, 0.0672,
          0.1567, 0.159, 0.1674, 0.1783, -0.4617, 0.0856, 0.1605, 0.1746, 0.1838, 0.1958, -0.4664, 0.1049, 0.1573, 0.1528, 0.1609, 0.1713, -0.4696, 0.1212,
          0.1511, 0.1538, 0.1619, 0.1724, -0.4539, 0.158, 0.1964, 0.1879, 0.1978, 0.2106, -0.457, 0.1862, 0.1672, 0.2386, 0.2512, 0.2675, -0.4638, 0.1785,
          0.1551, 0.1977, 0.2081, 0.2216, -0.4568, 0.2164, 0.1519, 0.2425, 0.2553, 0.2719, -0.484, 0.1452, 0.1095, 0.2946, 0.3101, 0.3303, -0.4873, 0.1218,
          0.0874, 0.2053, 0.2161, 0.2301, -0.4868, 0.1245, 0.1008, 0.2366, 0.2491, 0.2653, -0.4873, 0.1439, 0.0838, 0.2174, 0.2288, 0.2437, -0.484, 0.1223,
          0.0642, 0.1907, 0.2007, 0.2137, -0.486, 0.1616, 0.0673, 0.176, 0.1852, 0.1973, -0.4812, 0.1304, 0.0545, 0.2178, 0.2292, 0.2441, -0.4786, 0.0992,
          0.1209, 0.1738, 0.183, 0.1949, -0.4735, 0.1089, 0.1373, 0.1936, 0.2037, 0.217, -0.4734, 0.1574, 0.1396, 0.2004, 0.2109, 0.2246, -0.4734, 0.0549,
          0.1015, 0.1699, 0.1789, 0.1905, -0.482, 0.1241, 0.1211, 0.2552, 0.2687, 0.2861, -0.4742, 0.0303, 0.084, 0.1925, 0.2026, 0.2158, -0.4769, 0.0709,
          0.0997, 0.2115, 0.2226, 0.2371, -0.4831, 0.1049, 0.1019, 0.1838, 0.1934, 0.206, -0.4756, 0.0489, 0.0846, 0.1846, 0.1943, 0.2069, -0.4787, 0.079,
          0.0881, 0.2429, 0.2557, 0.2723, -0.4759, 0.0292, 0.0689, 0.1601, 0.1685, 0.1795, -0.4766, 0.0553, 0.0682, 0.2028, 0.2134, 0.2273, -0.4798, 0.099,
          0.0639, 0.2217, 0.2333, 0.2485, -0.4717, 0.0171, 0.0574, 0.1255, 0.1321, 0.1407, -0.4706, 0.0663, 0.0484, 0.2195, 0.231, 0.2461, -0.4745, 0.0922,
          0.0472, 0.2367, 0.2492, 0.2654, -0.478, 0.1436, 0.0399, 0.2467, 0.2597, 0.2766, -0.4644, 0.0855, 0.0272, 0.1981, 0.2085, 0.2221, -0.4642, 0.1226,
          0.0226, 0.2592, 0.2729, 0.2906, -0.4529, 0.0137, 0.1372, 0.1041, 0.1096, 0.1167, -0.4587, 0.033, 0.1334, 0.1418, 0.1492, 0.1589, -0.4668, 0.0834,
          0.1403, 0.1503, 0.1582, 0.1685, -0.4609, 0.0152, 0.1218, 0.1504, 0.1584, 0.1687, -0.4663, 0.0482, 0.122, 0.1747, 0.1839, 0.1959, -0.4709, 0.0478,
          0.0501, 0.1591, 0.1675, 0.1784, -0.4853, 0.1615, 0.1124, 0.3049, 0.321, 0.3418, -0.4837, 0.1745, 0.1127, 0.2461, 0.2591, 0.2759, -0.4879, 0.1644,
          0.1029, 0.2783, 0.293, 0.312, -0.4839, 0.1887, 0.0969, 0.2327, 0.245, 0.2609, -0.4882, 0.1616, 0.0837, 0.2397, 0.2523, 0.2687, -0.4822, 0.1911,
          0.0866, 0.2105, 0.2216, 0.236, -0.4823, 0.1789, 0.068, 0.1592, 0.1675, 0.1784, -0.4828, 0.1619, 0.0492, 0.2267, 0.2387, 0.2542, -0.4818, 0.1742,
          0.0535, 0.2351, 0.2475, 0.2636, -0.4741, 0.1784, 0.1346, 0.2014, 0.212, 0.2258, -0.4709, 0.2119, 0.1177, 0.2364, 0.2488, 0.265, -0.4737, 0.2143,
          0.1039, 0.2492, 0.2623, 0.2793, -0.4589, 0.2465, 0.0836, 0.1322, 0.1392, 0.1483, -0.472, 0.2171, 0.0814, 0.196, 0.2063, 0.2197, -0.4719, 0.1977,
          0.0477, 0.2848, 0.2998, 0.3193, -0.461, 0.2303, 0.0477, 0.2795, 0.2942, 0.3133, -0.465, 0.1643, 0.007, 0.2422, 0.2549, 0.2715, -0.4555, 0.2306,
          0.1396, 0.2964, 0.312, 0.3323, -0.4572, 0.2382, 0.1203, 0.2284, 0.2404, 0.256, -0.457, 0.2485, 0.1006, 0.1874, 0.1973, 0.2101, -0.465, 0.2285, 0.0611,
          0.2613, 0.275, 0.2929, -0.3964, 0.1234, 0.2974, 0.2025, 0.2132, 0.2271, -0.3954, 0.1374, 0.2938, 0.258, 0.2716, 0.2893, -0.3757, 0.1236, 0.3171,
          0.2656, 0.2795, 0.2977, -0.3726, 0.1363, 0.3162, 0.3054, 0.3215, 0.3424, -0.3826, 0.0795, 0.3064, 0.1463, 0.1541, 0.1641, -0.3535, 0.081, 0.326,
          0.1765, 0.1858, 0.1979, -0.3691, 0.0314, 0.3013, 0.1722, 0.1813, 0.1931, -0.372, 0.0462, 0.3025, 0.1186, 0.1249, 0.133, -0.3624, 0.0646, 0.3164,
          0.1107, 0.1166, 0.1242, -0.3729, 0.0955, 0.3166, 0.1776, 0.187, 0.1991, -0.3484, 0.1259, 0.333, 0.2833, 0.2982, 0.3176, -0.3357, 0.1431, 0.3363,
          0.311, 0.3274, 0.3487, -0.3411, 0.0293, 0.325, 0.1012, 0.1065, 0.1135, -0.3499, 0.1416, 0.3299, 0.3176, 0.3343, 0.356, -0.3428, 0.0112, 0.3189,
          0.1582, 0.1665, 0.1774, -0.3491, 0.0247, 0.3192, 0.1403, 0.1477, 0.1573, -0.3147, 0.0895, 0.344, 0.1728, 0.1819, 0.1937, -0.3259, 0.1126, 0.3423,
          0.2646, 0.2786, 0.2967, -0.3287, 0.157, 0.3376, 0.2728, 0.2872, 0.3058, -0.3277, 0.0593, 0.3352, 0.1291, 0.1359, 0.1448, -0.3384, 0.0907, 0.336,
          0.2178, 0.2293, 0.2442, -0.2986, 0.1276, 0.3586, 0.2566, 0.2702, 0.2877, -0.2993, 0.0246, 0.3426, 0.1987, 0.2092, 0.2228, -0.3063, 0.0508, 0.3424,
          0.1882, 0.1981, 0.211, -0.3124, 0.1049, 0.3482, 0.2157, 0.2271, 0.2418, -0.314, 0.1413, 0.3497, 0.2343, 0.2466, 0.2626, -0.3179, 0.0262, 0.3346,
          0.1349, 0.142, 0.1513, -0.3817, 0.1507, 0.2999, 0.2441, 0.2569, 0.2736, -0.3663, 0.1857, 0.297, 0.2461, 0.259, 0.2758, -0.3624, 0.1621, 0.3138,
          0.2561, 0.2696, 0.2871, -0.3489, 0.1695, 0.3209, 0.2129, 0.2241, 0.2386, -0.3389, 0.1979, 0.3185, 0.3212, 0.3381, 0.36, -0.345, 0.2229, 0.3052,
          0.3453, 0.3635, 0.3871, -0.323, 0.1764, 0.3385, 0.2896, 0.3049, 0.3247, -0.3342, 0.218, 0.3158, 0.3229, 0.3399, 0.3619, -0.3369, 0.2506, 0.299,
          0.2716, 0.2859, 0.3045, -0.3092, 0.1608, 0.3562, 0.2167, 0.2281, 0.2429, -0.3058, 0.1988, 0.3453, 0.392, 0.4126, 0.4395, -0.3101, 0.2198, 0.3305,
          0.3635, 0.3827, 0.4075, -0.3037, 0.2431, 0.3233, 0.3678, 0.3872, 0.4123, -0.2884, 0.292, 0.305, 0.4113, 0.433, 0.4611, -0.4437, 0.1396, 0.2239,
          0.2039, 0.2146, 0.2286, -0.4357, 0.0817, 0.2172, 0.1083, 0.114, 0.1214, -0.4392, 0.1035, 0.2257, 0.1091, 0.1148, 0.1223, -0.4421, 0.1202, 0.2252,
          0.1269, 0.1336, 0.1423, -0.4277, 0.0251, 0.193, 0.1508, 0.1587, 0.169, -0.4449, 0.0689, 0.1942, 0.1372, 0.1444, 0.1538, -0.4581, 0.1009, 0.188,
          0.1976, 0.208, 0.2215, -0.4538, 0.1416, 0.2025, 0.1816, 0.1912, 0.2036, -0.4369, 0.0271, 0.1681, 0.1538, 0.1619, 0.1724, -0.4459, 0.0585, 0.1785,
          0.1764, 0.1857, 0.1978, -0.4171, 0.1205, 0.2649, 0.2338, 0.2461, 0.2621, -0.4118, 0.1405, 0.2675, 0.2756, 0.2902, 0.309, -0.4144, 0.07, 0.2527,
          0.2182, 0.2297, 0.2446, -0.4277, 0.1006, 0.2414, 0.1494, 0.1573, 0.1675, -0.4144, 0.0489, 0.2304, 0.1336, 0.1407, 0.1498, -0.42, 0.0675, 0.2356,
          0.1613, 0.1698, 0.1808, -0.4327, 0.1227, 0.2385, 0.1575, 0.1658, 0.1766, -0.43, 0.1412, 0.239, 0.2223, 0.234, 0.2493, -0.435, 0.06, 0.2076, 0.1212,
          0.1275, 0.1358, -0.3977, 0.0892, 0.29, 0.151, 0.1589, 0.1692, -0.3984, 0.1054, 0.2934, 0.1431, 0.1507, 0.1604, -0.3884, 0.0333, 0.2661, 0.1611,
          0.1695, 0.1806, -0.414, 0.1016, 0.27, 0.1691, 0.178, 0.1896, -0.389, 0.0144, 0.2539, 0.1139, 0.1199, 0.1277, -0.4001, 0.0419, 0.2557, 0.1787, 0.1881,
          0.2004, -0.4066, 0.0142, 0.2225, 0.184, 0.1937, 0.2063, -0.4073, 0.0306, 0.235, 0.1194, 0.1257, 0.1339, -0.3805, 0.0384, 0.2877, 0.1487, 0.1565,
          0.1667, -0.3904, 0.0519, 0.2782, 0.1619, 0.1704, 0.1815, -0.442, 0.1564, 0.2196, 0.2551, 0.2686, 0.286, -0.4366, 0.1751, 0.2074, 0.2295, 0.2416,
          0.2573, -0.434, 0.1979, 0.187, 0.232, 0.2442, 0.2601, -0.4497, 0.1702, 0.1926, 0.2059, 0.2168, 0.2309, -0.4502, 0.195, 0.1712, 0.2735, 0.2879, 0.3066,
          -0.4519, 0.217, 0.1587, 0.2528, 0.2662, 0.2835, -0.4414, 0.2335, 0.1582, 0.3101, 0.3264, 0.3477, -0.4099, 0.1612, 0.2577, 0.1972, 0.2076, 0.2211,
          -0.423, 0.1621, 0.2356, 0.2009, 0.2115, 0.2252, -0.4097, 0.2204, 0.2019, 0.2052, 0.216, 0.23, -0.4051, 0.2346, 0.1971, 0.2109, 0.2221, 0.2365,
          -0.4277, 0.2333, 0.1728, 0.2836, 0.2986, 0.318, -0.4218, 0.269, 0.1574, 0.2934, 0.3088, 0.3289, -0.3938, 0.1642, 0.2749, 0.2402, 0.2528, 0.2692, -0.4,
          0.18, 0.2557, 0.2868, 0.3019, 0.3215, -0.387, 0.1987, 0.2538, 0.3377, 0.3555, 0.3786, -0.3821, 0.2115, 0.2502, 0.3538, 0.3725, 0.3967, -0.4097,
          0.1945, 0.2195, 0.3116, 0.328, 0.3493, -0.4039, 0.205, 0.22, 0.3701, 0.3896, 0.4149, -0.3955, 0.2337, 0.2127, 0.2114, 0.2225, 0.2369, -0.3991, 0.2558,
          0.1958, 0.2635, 0.2774, 0.2954, -0.3993, 0.2908, 0.178, 0.2872, 0.3023, 0.322, -0.4072, 0.2924, 0.1637, 0.2445, 0.2574, 0.2741, -0.3835, 0.1809,
          0.2784, 0.2487, 0.2618, 0.2789, -0.3804, 0.1969, 0.2722, 0.3797, 0.3997, 0.4257, -0.3704, 0.2123, 0.2762, 0.4233, 0.4456, 0.4745, -0.3792, 0.2504,
          0.2342, 0.2298, 0.2419, 0.2576, -0.3748, 0.2636, 0.232, 0.2045, 0.2153, 0.2293, -0.3852, 0.2798, 0.1992, 0.2584, 0.272, 0.2897, -0.3636, 0.2063,
          0.2908, 0.3603, 0.3793, 0.4039, -0.3612, 0.2305, 0.2813, 0.371, 0.3906, 0.4159, -0.3533, 0.254, 0.2766, 0.2674, 0.2814, 0.2997, -0.3778, 0.2364,
          0.2448, 0.324, 0.341, 0.3632, -0.3716, 0.2459, 0.2508, 0.3671, 0.3864, 0.4115, -0.3555, 0.2862, 0.2506, 0.3613, 0.3803, 0.405, -0.361, 0.291, 0.2317,
          0.2719, 0.2863, 0.3049, -0.3792, 0.3055, 0.1928, 0.2276, 0.2396, 0.2551, -0.3494, 0.2423, 0.2927, 0.2655, 0.2795, 0.2976, -0.3447, 0.2651, 0.2808,
          0.2946, 0.3101, 0.3302, -0.3337, 0.2932, 0.276, 0.3566, 0.3754, 0.3998, -0.3594, 0.2735, 0.2556, 0.3576, 0.3764, 0.4008, -0.3319, 0.2712, 0.2897,
          0.3008, 0.3166, 0.3372, -0.3252, 0.2929, 0.2843, 0.3628, 0.3819, 0.4067, -0.3757, 0.3145, 0.1885, 0.1565, 0.1647, 0.1754, -0.3942, 0.3123, 0.1596,
          0.2231, 0.2349, 0.2501, -0.3825, 0.3255, 0.1593, 0.2276, 0.2395, 0.2551, -0.3629, 0.3098, 0.2126, 0.2423, 0.255, 0.2716, -0.3533, 0.3244, 0.1976,
          0.1034, 0.1089, 0.116, -0.3549, 0.3415, 0.1829, 0.1417, 0.1492, 0.1588, -0.3675, 0.3312, 0.1672, 0.0912, 0.096, 0.1022, -0.3645, 0.3499, 0.1607,
          0.2623, 0.2761, 0.294, -0.3653, 0.3642, 0.1419, 0.3186, 0.3354, 0.3572, -0.3385, 0.3117, 0.2469, 0.3725, 0.3921, 0.4176, -0.3348, 0.3209, 0.2425,
          0.2928, 0.3082, 0.3282, -0.3462, 0.3151, 0.2255, 0.2935, 0.309, 0.329, -0.3347, 0.3248, 0.2279, 0.1932, 0.2033, 0.2165, -0.3312, 0.3355, 0.2163,
          0.1656, 0.1743, 0.1856, -0.3399, 0.3253, 0.21, 0.108, 0.1137, 0.121, -0.3471, 0.333, 0.1993, 0.1511, 0.1591, 0.1694, -0.3467, 0.35, 0.1939, 0.2514,
          0.2647, 0.2819, -0.3555, 0.3573, 0.1771, 0.3046, 0.3206, 0.3415, -0.3452, 0.3685, 0.1803, 0.4185, 0.4405, 0.4691, -0.3423, 0.3865, 0.1573, 0.1768,
          0.1861, 0.1982, -0.3208, 0.3185, 0.2589, 0.3017, 0.3175, 0.3382, -0.3209, 0.3255, 0.2466, 0.1869, 0.1967, 0.2095, -0.314, 0.339, 0.2403, 0.2138,
          0.2251, 0.2397, -0.324, 0.3308, 0.2332, 0.1031, 0.1086, 0.1156, -0.3218, 0.3457, 0.2296, 0.2306, 0.2427, 0.2585, -0.3186, 0.3673, 0.2127, 0.2597,
          0.2733, 0.2911, -0.3303, 0.3508, 0.2098, 0.2427, 0.2554, 0.272, -0.3216, 0.384, 0.196, 0.111, 0.1168, 0.1244, -0.3152, 0.3978, 0.1909, 0.17, 0.1789,
          0.1906, -0.3295, 0.4065, 0.1603, 0.1619, 0.1705, 0.1815, -0.3193, 0.4272, 0.1593, 0.2434, 0.2562, 0.2728, -0.299, 0.3175, 0.2793, 0.2943, 0.3098,
          0.3299, -0.3021, 0.3258, 0.2655, 0.2627, 0.2765, 0.2945, -0.2961, 0.339, 0.2563, 0.2596, 0.2732, 0.291, -0.3065, 0.3313, 0.25, 0.1734, 0.1825, 0.1944,
          -0.3053, 0.3475, 0.2486, 0.3071, 0.3233, 0.3443, -0.2907, 0.402, 0.2168, 0.1828, 0.1924, 0.205, -0.3137, 0.3526, 0.2375, 0.2796, 0.2944, 0.3135,
          -0.3187, 0.4146, 0.1713, 0.2124, 0.2235, 0.2381, -0.3051, 0.4257, 0.1789, 0.2703, 0.2845, 0.303, -0.3044, 0.4459, 0.1602, 0.2917, 0.3071, 0.327,
          -0.3007, 0.4544, 0.1524, 0.2611, 0.2748, 0.2927, -0.4481, 0.0284, 0.1487, 0.1285, 0.1353, 0.1441, -0.4378, 0.2633, 0.1403, 0.2636, 0.2774, 0.2955,
          -0.438, 0.273, 0.1221, 0.1889, 0.1988, 0.2118, -0.4405, 0.2752, 0.103, 0.2227, 0.2344, 0.2496, -0.4404, 0.2766, 0.0891, 0.169, 0.1779, 0.1895,
          -0.4497, 0.2584, 0.0752, 0.1356, 0.1428, 0.1521, -0.4325, 0.2888, 0.0601, 0.1528, 0.1608, 0.1713, -0.4419, 0.2561, 0.0359, 0.2127, 0.2239, 0.2384,
          -0.4319, 0.2747, 0.0279, 0.2286, 0.2407, 0.2563, -0.4277, 0.2771, 0.1413, 0.2389, 0.2515, 0.2678, -0.4279, 0.2931, 0.1056, 0.2446, 0.2574, 0.2742,
          -0.4212, 0.2982, 0.1308, 0.2163, 0.2277, 0.2425, -0.4174, 0.3076, 0.1227, 0.2281, 0.2401, 0.2557, -0.4193, 0.3067, 0.0651, 0.1607, 0.1691, 0.1801,
          -0.4037, 0.3237, 0.1234, 0.1282, 0.1349, 0.1437, -0.4172, 0.311, 0.0963, 0.2416, 0.2544, 0.2709, -0.4032, 0.326, 0.1063, 0.1559, 0.1641, 0.1748,
          -0.3961, 0.3262, 0.0845, 0.1571, 0.1653, 0.1761, -0.4035, 0.317, 0.0656, 0.1127, 0.1186, 0.1263, -0.391, 0.3275, 0.0661, 0.1131, 0.119, 0.1268,
          -0.3912, 0.3271, 0.0474, 0.1445, 0.1521, 0.162, -0.3862, 0.3302, 0.1412, 0.1116, 0.1174, 0.1251, -0.3776, 0.3424, 0.1348, 0.0676, 0.0711, 0.0757,
          -0.3888, 0.3341, 0.1216, 0.0068, 0.0072, 0.0077, -0.383, 0.3491, 0.1216, 0.1765, 0.1858, 0.1978, -0.3775, 0.3586, 0.1209, 0.2309, 0.2431, 0.2588,
          -0.3871, 0.3347, 0.1025, 0.0, 0.0, 0.0, -0.3839, 0.3466, 0.0945, 0.1984, 0.2088, 0.2224, -0.3753, 0.3599, 0.0963, 0.2173, 0.2287, 0.2436, -0.3907,
          0.3312, 0.072, 0.2035, 0.2142, 0.2281, -0.3668, 0.3694, 0.0655, 0.1859, 0.1957, 0.2084, -0.3864, 0.3457, 0.0508, 0.1912, 0.2013, 0.2144, -0.3889,
          0.3385, 0.0479, 0.1609, 0.1694, 0.1804, -0.3785, 0.3556, 0.0465, 0.2459, 0.2589, 0.2757, -0.3705, 0.3622, 0.0304, 0.1727, 0.1818, 0.1937, -0.3717,
          0.3368, 0.1465, 0.0771, 0.0811, 0.0864, -0.3725, 0.3511, 0.143, 0.2236, 0.2354, 0.2507, -0.3777, 0.3569, 0.1293, 0.2298, 0.2419, 0.2576, -0.3582,
          0.3801, 0.1224, 0.3086, 0.3249, 0.346, -0.3563, 0.3863, 0.087, 0.2129, 0.2241, 0.2387, -0.3562, 0.379, 0.0455, 0.1298, 0.1366, 0.1455, -0.3587,
          0.3732, 0.1402, 0.375, 0.3948, 0.4204, -0.3335, 0.4121, 0.1416, 0.2536, 0.267, 0.2843, -0.335, 0.4188, 0.0859, 0.2168, 0.2282, 0.2431, -0.3501,
          0.3917, 0.0681, 0.1307, 0.1376, 0.1465, -0.3492, 0.3888, 0.0478, 0.1481, 0.1559, 0.1661, -0.3421, 0.403, 0.0381, 0.1666, 0.1753, 0.1867, -0.3213,
          0.4314, 0.1468, 0.2578, 0.2713, 0.289, -0.3166, 0.4409, 0.1395, 0.2916, 0.307, 0.3269, -0.327, 0.4287, 0.1125, 0.2685, 0.2826, 0.301, -0.3165, 0.4392,
          0.0872, 0.2796, 0.2943, 0.3134, -0.3328, 0.4184, 0.0571, 0.2077, 0.2186, 0.2328, -0.3167, 0.4382, 0.0625, 0.2618, 0.2756, 0.2935, -0.3062, 0.4573,
          0.1071, 0.2119, 0.2231, 0.2376, -0.3027, 0.4529, 0.0796, 0.304, 0.32, 0.3408, -0.2782, 0.068, 0.3552, 0.1983, 0.2088, 0.2224, -0.298, 0.085, 0.3511,
          0.166, 0.1747, 0.1861, -0.2816, 0.113, 0.3634, 0.2758, 0.2903, 0.3092, -0.301, 0.1067, 0.3559, 0.2261, 0.238, 0.2534, -0.2582, 0.1571, 0.3817, 0.3187,
          0.3355, 0.3573, -0.2642, 0.0464, 0.3558, 0.1859, 0.1956, 0.2084, -0.2611, 0.0881, 0.3621, 0.1811, 0.1906, 0.203, -0.2735, 0.1246, 0.3706, 0.311,
          0.3274, 0.3487, -0.2696, 0.0251, 0.3524, 0.1795, 0.189, 0.2013, -0.25, 0.1216, 0.3776, 0.305, 0.321, 0.3419, -0.2366, 0.0078, 0.3695, 0.1751, 0.1843,
          0.1963, -0.2523, 0.0677, 0.3637, 0.1615, 0.17, 0.1811, -0.2172, 0.0316, 0.3789, 0.2152, 0.2265, 0.2412, -0.2302, 0.0484, 0.3741, 0.1942, 0.2045,
          0.2178, -0.2311, 0.0877, 0.3764, 0.1598, 0.1682, 0.1792, -0.2326, 0.1061, 0.3801, 0.2252, 0.2371, 0.2525, -0.2354, 0.128, 0.3854, 0.28, 0.2947,
          0.3138, -0.2352, 0.0269, 0.3714, 0.186, 0.1958, 0.2085, -0.2125, 0.1146, 0.3896, 0.1902, 0.2002, 0.2132, -0.2113, 0.1591, 0.4024, 0.2266, 0.2386,
          0.2541, -0.2149, 0.0886, 0.3837, 0.1945, 0.2047, 0.218, -0.2186, 0.1332, 0.3916, 0.2546, 0.268, 0.2854, -0.1891, 0.0685, 0.3952, 0.2203, 0.2319,
          0.247, -0.1978, 0.102, 0.398, 0.1996, 0.2101, 0.2237, -0.1979, 0.1408, 0.4051, 0.2328, 0.2451, 0.261, -0.1953, 0.011, 0.3889, 0.1787, 0.1881, 0.2004,
          -0.1804, 0.1427, 0.4117, 0.2955, 0.3111, 0.3313, -0.1857, 0.0426, 0.3972, 0.1285, 0.1353, 0.144, -0.1776, 0.0674, 0.4009, 0.2085, 0.2194, 0.2337,
          -0.1779, 0.119, 0.4102, 0.2651, 0.279, 0.2972, -0.1618, 0.1197, 0.4147, 0.2777, 0.2923, 0.3113, -0.1424, 0.1634, 0.4188, 0.3212, 0.3382, 0.3601,
          -0.1615, 0.0503, 0.4057, 0.1684, 0.1773, 0.1888, -0.294, 0.1648, 0.3639, 0.2422, 0.255, 0.2716, -0.292, 0.195, 0.3581, 0.3831, 0.4033, 0.4295,
          -0.2971, 0.2229, 0.3379, 0.3569, 0.3756, 0.4001, -0.2677, 0.1707, 0.3808, 0.2541, 0.2674, 0.2848, -0.2729, 0.1786, 0.3773, 0.2519, 0.2652, 0.2824,
          -0.2686, 0.2279, 0.3503, 0.3375, 0.3553, 0.3784, -0.2626, 0.2507, 0.3385, 0.3803, 0.4003, 0.4264, -0.2733, 0.2516, 0.3308, 0.3884, 0.4089, 0.4354,
          -0.2675, 0.2752, 0.3237, 0.3779, 0.3978, 0.4237, -0.2559, 0.1789, 0.3845, 0.3242, 0.3413, 0.3634, -0.2526, 0.1984, 0.3807, 0.3777, 0.3975, 0.4234,
          -0.2359, 0.2152, 0.3833, 0.3683, 0.3877, 0.4129, -0.2555, 0.215, 0.3696, 0.3162, 0.3328, 0.3544, -0.2435, 0.2383, 0.3569, 0.298, 0.3137, 0.3341,
          -0.2755, 0.3013, 0.3084, 0.3905, 0.4111, 0.4378, -0.2281, 0.1712, 0.399, 0.2905, 0.3058, 0.3257, -0.2355, 0.1801, 0.3955, 0.3332, 0.3507, 0.3735,
          -0.2377, 0.1978, 0.3902, 0.4136, 0.4354, 0.4637, -0.2247, 0.2374, 0.3739, 0.3769, 0.3968, 0.4226, -0.2058, 0.2709, 0.3627, 0.3624, 0.3815, 0.4063,
          -0.2351, 0.2598, 0.35, 0.3619, 0.3809, 0.4057, -0.2173, 0.1805, 0.4017, 0.3095, 0.3258, 0.347, -0.2126, 0.1983, 0.4018, 0.3046, 0.3207, 0.3415,
          -0.2159, 0.2104, 0.3964, 0.3542, 0.3728, 0.3971, -0.2333, 0.2878, 0.3326, 0.3898, 0.4103, 0.437, -0.2218, 0.2976, 0.3367, 0.3849, 0.4052, 0.4315,
          -0.1893, 0.1913, 0.4167, 0.3423, 0.3603, 0.3837, -0.198, 0.1803, 0.4104, 0.2387, 0.2513, 0.2676, -0.2008, 0.2177, 0.4041, 0.3804, 0.4004, 0.4265,
          -0.1938, 0.2603, 0.3817, 0.4655, 0.49, 0.5219, -0.1962, 0.2979, 0.3532, 0.3421, 0.3602, 0.3836, -0.183, 0.1824, 0.4182, 0.2995, 0.3153, 0.3358,
          -0.1822, 0.1989, 0.4186, 0.3656, 0.3848, 0.4099, -0.1711, 0.2151, 0.4182, 0.2989, 0.3146, 0.335, -0.1707, 0.2265, 0.4149, 0.2805, 0.2953, 0.3145,
          -0.1878, 0.2108, 0.4157, 0.3409, 0.3588, 0.3822, -0.18, 0.2334, 0.409, 0.3409, 0.3588, 0.3821, -0.1729, 0.2475, 0.4028, 0.4182, 0.4402, 0.4688,
          -0.1844, 0.2492, 0.3968, 0.4344, 0.4572, 0.487, -0.1811, 0.2786, 0.3745, 0.4558, 0.4798, 0.511, -0.1772, 0.2916, 0.3665, 0.417, 0.4389, 0.4674,
          -0.1614, 0.263, 0.3946, 0.4929, 0.5188, 0.5525, -0.158, 0.2912, 0.3735, 0.4032, 0.4245, 0.4521, -0.2676, 0.3237, 0.3021, 0.3017, 0.3176, 0.3382,
          -0.244, 0.3161, 0.3189, 0.3591, 0.378, 0.4026, -0.2523, 0.3281, 0.304, 0.1662, 0.1749, 0.1863, -0.2462, 0.3399, 0.2988, 0.0886, 0.0932, 0.0993,
          -0.2243, 0.3327, 0.3131, 0.2314, 0.2436, 0.2594, -0.2312, 0.3327, 0.31, 0.195, 0.2053, 0.2186, -0.2077, 0.3042, 0.3403, 0.2925, 0.3079, 0.3279,
          -0.2181, 0.3086, 0.3323, 0.2865, 0.3016, 0.3212, -0.2136, 0.3287, 0.3202, 0.1717, 0.1808, 0.1925, -0.2209, 0.3563, 0.3101, 0.3503, 0.3688, 0.3927,
          -0.1925, 0.3234, 0.3294, 0.2295, 0.2416, 0.2573, -0.2048, 0.3773, 0.305, 0.4777, 0.5029, 0.5356, -0.172, 0.3084, 0.3502, 0.2877, 0.3029, 0.3225,
          -0.1757, 0.3096, 0.3447, 0.2172, 0.2286, 0.2435, -0.1943, 0.3406, 0.3245, 0.3404, 0.3583, 0.3816, -0.1917, 0.3554, 0.3202, 0.3455, 0.3637, 0.3873,
          -0.1789, 0.3662, 0.317, 0.3791, 0.3991, 0.425, -0.1764, 0.3858, 0.3046, 0.2664, 0.2804, 0.2986, -0.1606, 0.3151, 0.3499, 0.2418, 0.2545, 0.2711,
          -0.164, 0.3342, 0.3414, 0.3377, 0.3555, 0.3786, -0.1574, 0.3516, 0.3307, 0.3397, 0.3576, 0.3808, -0.1634, 0.3698, 0.3193, 0.3167, 0.3334, 0.3551,
          -0.1594, 0.3918, 0.3065, 0.2418, 0.2546, 0.2711, -0.3108, 0.2971, 0.2892, 0.3383, 0.3561, 0.3792, -0.2913, 0.3113, 0.2932, 0.3091, 0.3254, 0.3465,
          -0.2867, 0.325, 0.286, 0.3106, 0.327, 0.3482, -0.2824, 0.3456, 0.2636, 0.2575, 0.2711, 0.2887, -0.2848, 0.3601, 0.2595, 0.3774, 0.3973, 0.4231,
          -0.3027, 0.3495, 0.25, 0.3764, 0.3962, 0.422, -0.2756, 0.3822, 0.2502, 0.3136, 0.3301, 0.3515, -0.2788, 0.4176, 0.2154, 0.2689, 0.283, 0.3014, -0.294,
          0.4226, 0.1977, 0.2584, 0.272, 0.2897, -0.2727, 0.3302, 0.2901, 0.2433, 0.2561, 0.2728, -0.2651, 0.3422, 0.2829, 0.0987, 0.1039, 0.1107, -0.2764,
          0.3358, 0.2769, 0.1998, 0.2103, 0.224, -0.2727, 0.367, 0.268, 0.375, 0.3948, 0.4204, -0.2718, 0.4046, 0.237, 0.3016, 0.3175, 0.3381, -0.2524, 0.4506,
          0.2046, 0.2049, 0.2157, 0.2297, -0.2647, 0.4537, 0.1914, 0.2504, 0.2636, 0.2807, -0.2582, 0.3349, 0.2938, 0.0983, 0.1035, 0.1102, -0.255, 0.3495,
          0.2916, 0.1257, 0.1323, 0.1409, -0.2531, 0.3646, 0.2879, 0.3042, 0.3203, 0.3411, -0.2634, 0.3574, 0.2826, 0.2526, 0.2659, 0.2832, -0.2361, 0.3884,
          0.2794, 0.3788, 0.3988, 0.4247, -0.2532, 0.4063, 0.2546, 0.2603, 0.274, 0.2918, -0.2675, 0.3961, 0.2481, 0.2658, 0.2798, 0.2979, -0.2531, 0.4253,
          0.2316, 0.285, 0.3, 0.3194, -0.2409, 0.3572, 0.3008, 0.319, 0.3358, 0.3576, -0.2408, 0.3701, 0.2936, 0.4132, 0.435, 0.4633, -0.2396, 0.4001, 0.2682,
          0.2489, 0.262, 0.2791, -0.2365, 0.414, 0.2603, 0.2035, 0.2142, 0.2282, -0.2347, 0.4312, 0.2438, 0.275, 0.2895, 0.3083, -0.2308, 0.4553, 0.2288,
          0.2321, 0.2443, 0.2602, -0.2342, 0.4624, 0.218, 0.1804, 0.1899, 0.2022, -0.2284, 0.3597, 0.3064, 0.3491, 0.3675, 0.3913, -0.1993, 0.4119, 0.2792,
          0.3167, 0.3334, 0.3551, -0.2164, 0.4434, 0.2481, 0.3403, 0.3582, 0.3815, -0.1871, 0.4507, 0.2568, 0.2432, 0.256, 0.2726, -0.2027, 0.4366, 0.2612,
          0.2885, 0.3037, 0.3234, -0.1958, 0.4, 0.2899, 0.2741, 0.2885, 0.3073, -0.1599, 0.4249, 0.2857, 0.2642, 0.2781, 0.2962, -0.1726, 0.4309, 0.2739,
          0.2847, 0.2997, 0.3192, -0.1612, 0.441, 0.2707, 0.214, 0.2253, 0.2399, -0.1608, 0.4112, 0.2957, 0.2074, 0.2183, 0.2325, -0.2815, 0.4505, 0.1754,
          0.2795, 0.2943, 0.3134, -0.2791, 0.4697, 0.1569, 0.2519, 0.2651, 0.2823, -0.2611, 0.4767, 0.1726, 0.2602, 0.2739, 0.2917, -0.2587, 0.5009, 0.1425,
          0.2629, 0.2768, 0.2947, -0.2491, 0.4675, 0.1921, 0.1848, 0.1945, 0.2071, -0.2435, 0.4874, 0.1762, 0.2863, 0.3014, 0.321, -0.2489, 0.4993, 0.1577,
          0.3287, 0.346, 0.3685, -0.2489, 0.5098, 0.1428, 0.2657, 0.2797, 0.2978, -0.2258, 0.5089, 0.1745, 0.3706, 0.3901, 0.4155, -0.2376, 0.51, 0.1554,
          0.3425, 0.3606, 0.384, -0.2053, 0.4852, 0.2232, 0.2231, 0.2348, 0.2501, -0.2142, 0.4827, 0.2144, 0.1438, 0.1514, 0.1612, -0.2207, 0.4848, 0.2017,
          0.0769, 0.081, 0.0863, -0.2124, 0.4983, 0.1981, 0.2299, 0.242, 0.2578, -0.2253, 0.5037, 0.1823, 0.3569, 0.3757, 0.4001, -0.1959, 0.4749, 0.237,
          0.2693, 0.2835, 0.3019, -0.1984, 0.4833, 0.2303, 0.2084, 0.2194, 0.2337, -0.1894, 0.5101, 0.2077, 0.3164, 0.3331, 0.3547, -0.1956, 0.5168, 0.1951,
          0.2838, 0.2988, 0.3182, -0.1823, 0.5288, 0.1941, 0.2524, 0.2657, 0.283, -0.1945, 0.5262, 0.1792, 0.2993, 0.315, 0.3355, -0.2028, 0.525, 0.1603,
          0.3574, 0.3762, 0.4006, -0.1621, 0.4524, 0.264, 0.1735, 0.1826, 0.1945, -0.1775, 0.4992, 0.2264, 0.2649, 0.2788, 0.2969, -0.1663, 0.5139, 0.2233,
          0.2466, 0.2595, 0.2764, -0.1804, 0.5083, 0.219, 0.3142, 0.3307, 0.3522, -0.1718, 0.5287, 0.2078, 0.2422, 0.2549, 0.2715, -0.1786, 0.5358, 0.1497,
          0.3439, 0.362, 0.3855, -0.1642, 0.4766, 0.2474, 0.1598, 0.1682, 0.1792, -0.1617, 0.4916, 0.2359, 0.2375, 0.25, 0.2663, -0.1603, 0.5316, 0.2113,
          0.2789, 0.2936, 0.3127, -0.1603, 0.5398, 0.195, 0.172, 0.181, 0.1928, -0.1644, 0.5402, 0.1486, 0.2904, 0.3057, 0.3256, -0.3043, 0.4495, 0.0581,
          0.2762, 0.2908, 0.3097, -0.2932, 0.4634, 0.1411, 0.2689, 0.2831, 0.3015, -0.2828, 0.4767, 0.1395, 0.2455, 0.2585, 0.2753, -0.2902, 0.4748, 0.1033,
          0.2442, 0.2571, 0.2738, -0.2847, 0.4793, 0.088, 0.2473, 0.2603, 0.2772, -0.2855, 0.465, 0.0566, 0.236, 0.2484, 0.2646, -0.2671, 0.495, 0.1208, 0.2412,
          0.2539, 0.2704, -0.2706, 0.4903, 0.083, 0.2858, 0.3009, 0.3204, -0.2769, 0.4705, 0.0473, 0.1895, 0.1995, 0.2125, -0.2584, 0.505, 0.1242, 0.2155,
          0.2269, 0.2416, -0.2492, 0.5118, 0.1253, 0.2359, 0.2484, 0.2645, -0.2574, 0.5044, 0.1005, 0.2901, 0.3054, 0.3252, -0.2484, 0.511, 0.108, 0.2316,
          0.2437, 0.2596, -0.252, 0.4974, 0.0592, 0.3192, 0.336, 0.3579, -0.2596, 0.4902, 0.0546, 0.2932, 0.3087, 0.3287, -0.2453, 0.5083, 0.0865, 0.2649,
          0.2789, 0.297, -0.2244, 0.5067, 0.0427, 0.3675, 0.3868, 0.4119, -0.2122, 0.523, 0.1426, 0.3438, 0.3619, 0.3854, -0.2071, 0.5226, 0.0808, 0.2499,
          0.2631, 0.2802, -0.2064, 0.5166, 0.0521, 0.3395, 0.3574, 0.3806, -0.2041, 0.5277, 0.1187, 0.3116, 0.328, 0.3493, -0.1864, 0.5349, 0.1041, 0.2808,
          0.2955, 0.3148, -0.1802, 0.5304, 0.0676, 0.3243, 0.3414, 0.3636, -0.1641, 0.5395, 0.1026, 0.2718, 0.2861, 0.3047, -0.1561, 0.5356, 0.0711, 0.3401,
          0.358, 0.3813, -0.1511, 0.5343, 0.0477, 0.3252, 0.3423, 0.3646, -0.1431, 0.0498, 0.4089, 0.165, 0.1737, 0.185, -0.1423, 0.0779, 0.4144, 0.2385,
          0.2511, 0.2674, -0.1233, 0.0986, 0.4148, 0.2717, 0.286, 0.3046, -0.1198, 0.1428, 0.4159, 0.2441, 0.257, 0.2737, -0.1095, 0.0273, 0.4024, 0.1747,
          0.1839, 0.1959, -0.1027, 0.0439, 0.4077, 0.2005, 0.211, 0.2247, -0.108, 0.0628, 0.4114, 0.217, 0.2284, 0.2433, -0.1044, 0.1122, 0.4163, 0.3157,
          0.3323, 0.3539, -0.1013, 0.1486, 0.4168, 0.28, 0.2947, 0.3139, -0.0806, 0.1331, 0.415, 0.2721, 0.2864, 0.305, -0.086, 0.0106, 0.3976, 0.1354, 0.1425,
          0.1518, -0.0796, 0.0316, 0.4017, 0.1537, 0.1618, 0.1723, -0.0839, 0.0712, 0.4095, 0.2276, 0.2396, 0.2552, -0.09, 0.086, 0.4109, 0.2357, 0.2481,
          0.2642, -0.0585, 0.1396, 0.4124, 0.2517, 0.265, 0.2822, -0.0461, 0.0993, 0.4124, 0.1987, 0.2092, 0.2228, -0.0615, 0.1244, 0.4126, 0.2485, 0.2616,
          0.2786, -0.0384, 0.0158, 0.3945, 0.1046, 0.1101, 0.1172, -0.0274, 0.047, 0.4025, 0.1639, 0.1725, 0.1837, -0.0508, 0.1745, 0.4168, 0.2437, 0.2565,
          0.2732, -0.0238, 0.0665, 0.4068, 0.2089, 0.2199, 0.2342, -0.022, 0.085, 0.4088, 0.2642, 0.2781, 0.2962, -0.0217, 0.1016, 0.4099, 0.2632, 0.277,
          0.2951, -0.0291, 0.1242, 0.4085, 0.2331, 0.2454, 0.2613, -0.02, 0.0096, 0.39, 0.089, 0.0936, 0.0997, -0.1421, 0.1807, 0.422, 0.3749, 0.3946, 0.4203,
          -0.14, 0.2148, 0.4233, 0.2834, 0.2983, 0.3177, -0.1433, 0.2283, 0.4185, 0.2725, 0.2868, 0.3055, -0.1472, 0.2447, 0.407, 0.323, 0.34, 0.3621, -0.1435,
          0.2626, 0.3971, 0.3953, 0.4161, 0.4431, -0.1421, 0.2833, 0.3833, 0.4054, 0.4268, 0.4545, -0.1396, 0.2967, 0.3687, 0.2906, 0.3058, 0.3257, -0.1215,
          0.1817, 0.4224, 0.3154, 0.332, 0.3536, -0.1246, 0.2159, 0.4229, 0.2542, 0.2676, 0.285, -0.1258, 0.2281, 0.4188, 0.2353, 0.2477, 0.2638, -0.1246,
          0.2642, 0.3948, 0.3712, 0.3907, 0.4161, -0.1209, 0.2854, 0.3793, 0.3502, 0.3686, 0.3926, -0.0975, 0.1811, 0.4197, 0.3556, 0.3744, 0.3987, -0.104,
          0.2182, 0.4189, 0.2483, 0.2614, 0.2784, -0.1085, 0.2285, 0.4162, 0.2476, 0.2606, 0.2775, -0.0887, 0.255, 0.4016, 0.404, 0.4252, 0.4529, -0.0857,
          0.2945, 0.3664, 0.2775, 0.2922, 0.3111, -0.0866, 0.2131, 0.419, 0.255, 0.2684, 0.2859, -0.0854, 0.2282, 0.4165, 0.2734, 0.2878, 0.3065, -0.084,
          0.2768, 0.388, 0.31, 0.3263, 0.3475, -0.0871, 0.2845, 0.3809, 0.2998, 0.3156, 0.3361, -0.0671, 0.1802, 0.417, 0.3359, 0.3536, 0.3766, -0.0592, 0.2074,
          0.4154, 0.2476, 0.2607, 0.2776, -0.0511, 0.2183, 0.4131, 0.2551, 0.2685, 0.286, -0.0628, 0.2397, 0.4067, 0.2804, 0.2952, 0.3144, -0.0696, 0.2554,
          0.3977, 0.3281, 0.3453, 0.3678, -0.0448, 0.2052, 0.415, 0.2927, 0.3081, 0.3282, -0.0485, 0.2594, 0.3947, 0.2974, 0.3131, 0.3334, -0.047, 0.2737,
          0.3822, 0.2221, 0.2338, 0.249, -0.0576, 0.2879, 0.3691, 0.2202, 0.2318, 0.2468, -0.0171, 0.2823, 0.3706, 0.2724, 0.2867, 0.3054, -0.0236, 0.1586,
          0.4111, 0.2747, 0.2892, 0.308, -0.028, 0.1885, 0.4131, 0.2299, 0.242, 0.2578, -0.0289, 0.2032, 0.4118, 0.2392, 0.2517, 0.2681, -0.0256, 0.2212,
          0.4063, 0.2994, 0.3152, 0.3356, -0.0375, 0.2503, 0.3989, 0.3538, 0.3724, 0.3966, -0.0287, 0.271, 0.3848, 0.2659, 0.2799, 0.2981, -0.0284, 0.2924,
          0.3636, 0.2367, 0.2492, 0.2654, -0.0069, 0.1794, 0.4112, 0.3509, 0.3693, 0.3933, -0.1406, 0.3101, 0.3574, 0.2724, 0.2867, 0.3054, -0.1321, 0.3198,
          0.3565, 0.373, 0.3926, 0.4181, -0.1175, 0.3411, 0.3424, 0.4369, 0.4599, 0.4898, -0.1399, 0.3842, 0.3135, 0.2923, 0.3077, 0.3277, -0.1389, 0.4123,
          0.2973, 0.2607, 0.2744, 0.2922, -0.1229, 0.3114, 0.3608, 0.334, 0.3516, 0.3744, -0.1186, 0.3208, 0.3585, 0.3945, 0.4153, 0.4423, -0.128, 0.3676,
          0.3235, 0.2753, 0.2898, 0.3086, -0.1233, 0.4073, 0.3036, 0.3402, 0.3581, 0.3814, -0.1045, 0.3126, 0.3605, 0.3343, 0.3519, 0.3748, -0.105, 0.356,
          0.3336, 0.3555, 0.3742, 0.3985, -0.1077, 0.3727, 0.322, 0.3015, 0.3173, 0.338, -0.113, 0.405, 0.3046, 0.3762, 0.396, 0.4218, -0.0754, 0.3186, 0.356,
          0.4397, 0.4628, 0.4929, -0.0827, 0.3497, 0.3345, 0.3806, 0.4007, 0.4267, -0.0718, 0.3715, 0.3213, 0.3084, 0.3246, 0.3457, -0.0956, 0.4038, 0.3034,
          0.3535, 0.3721, 0.3963, -0.0592, 0.306, 0.3619, 0.3082, 0.3244, 0.3455, -0.0706, 0.395, 0.3039, 0.3247, 0.3418, 0.364, -0.0482, 0.3178, 0.3521,
          0.4171, 0.439, 0.4676, -0.0441, 0.3627, 0.3206, 0.3253, 0.3425, 0.3647, -0.0469, 0.3756, 0.311, 0.3142, 0.3308, 0.3523, -0.0282, 0.3148, 0.3474,
          0.3269, 0.3441, 0.3665, -0.0327, 0.3465, 0.3275, 0.4324, 0.4552, 0.4847, -0.0116, 0.3901, 0.2998, 0.3227, 0.3397, 0.3618, -0.0415, 0.4021, 0.2953,
          0.3479, 0.3662, 0.39, -0.1406, 0.4464, 0.2703, 0.1661, 0.1748, 0.1862, -0.1241, 0.426, 0.2893, 0.2358, 0.2482, 0.2644, -0.1241, 0.4559, 0.2672,
          0.1731, 0.1822, 0.1941, -0.1066, 0.4361, 0.2839, 0.2016, 0.2122, 0.226, -0.1072, 0.4598, 0.2648, 0.2551, 0.2685, 0.286, -0.0681, 0.4262, 0.2861,
          0.3127, 0.3292, 0.3505, -0.0859, 0.4423, 0.2779, 0.2227, 0.2344, 0.2497, -0.0672, 0.4112, 0.2962, 0.3567, 0.3755, 0.3999, -0.065, 0.4562, 0.2691,
          0.2261, 0.238, 0.2535, -0.0468, 0.4241, 0.283, 0.2814, 0.2962, 0.3155, -0.0513, 0.4558, 0.267, 0.2483, 0.2614, 0.2784, -0.0114, 0.403, 0.2893, 0.3332,
          0.3507, 0.3735, -0.028, 0.4314, 0.2776, 0.2291, 0.2412, 0.2569, -0.0286, 0.4549, 0.2648, 0.2815, 0.2963, 0.3155, -0.146, 0.4745, 0.2524, 0.1367,
          0.1439, 0.1533, -0.1259, 0.5077, 0.2365, 0.2027, 0.2133, 0.2272, -0.142, 0.5239, 0.2201, 0.2839, 0.2988, 0.3182, -0.1387, 0.534, 0.2095, 0.2625,
          0.2763, 0.2943, -0.1403, 0.5417, 0.1957, 0.1921, 0.2022, 0.2153, -0.1409, 0.5444, 0.1786, 0.2368, 0.2493, 0.2655, -0.1224, 0.4812, 0.2535, 0.2202,
          0.2318, 0.2468, -0.1234, 0.4932, 0.2451, 0.268, 0.2821, 0.3004, -0.1242, 0.5194, 0.2288, 0.2362, 0.2486, 0.2648, -0.1331, 0.5443, 0.1706, 0.2404,
          0.253, 0.2694, -0.1238, 0.5406, 0.1588, 0.2651, 0.2791, 0.2972, -0.1082, 0.5323, 0.211, 0.2465, 0.2595, 0.2764, -0.1029, 0.5368, 0.1732, 0.3135, 0.33,
          0.3515, -0.0894, 0.4829, 0.2535, 0.2594, 0.2731, 0.2908, -0.0987, 0.5196, 0.2271, 0.1998, 0.2103, 0.2239, -0.0877, 0.5237, 0.2163, 0.2545, 0.2679,
          0.2853, -0.1053, 0.5348, 0.1995, 0.2361, 0.2486, 0.2647, -0.0858, 0.535, 0.1793, 0.291, 0.3064, 0.3263, -0.0837, 0.5356, 0.1444, 0.3718, 0.3914,
          0.4168, -0.0474, 0.4729, 0.2587, 0.2545, 0.2679, 0.2854, -0.0681, 0.4973, 0.246, 0.26, 0.2736, 0.2914, -0.0674, 0.5033, 0.2412, 0.2804, 0.2952,
          0.3144, -0.0731, 0.5147, 0.2294, 0.2388, 0.2514, 0.2677, -0.0677, 0.5271, 0.2002, 0.1886, 0.1985, 0.2114, -0.0488, 0.4852, 0.2521, 0.3691, 0.3885,
          0.4138, -0.0479, 0.4928, 0.245, 0.3168, 0.3335, 0.3552, -0.0509, 0.5169, 0.2144, 0.2451, 0.258, 0.2748, -0.0501, 0.5227, 0.1997, 0.227, 0.239, 0.2545,
          -0.0637, 0.5305, 0.1624, 0.3098, 0.3261, 0.3473, -0.0225, 0.4621, 0.2588, 0.3023, 0.3182, 0.3389, -0.0216, 0.4968, 0.2189, 0.3063, 0.3224, 0.3434,
          -0.0304, 0.5095, 0.2075, 0.2807, 0.2955, 0.3147, -0.0322, 0.5151, 0.1967, 0.2784, 0.2931, 0.3121, -0.1393, 0.5396, 0.1312, 0.3135, 0.33, 0.3514,
          -0.1494, 0.5391, 0.0899, 0.2329, 0.2452, 0.2611, -0.1243, 0.5426, 0.0787, 0.2773, 0.2919, 0.3109, -0.1238, 0.5398, 0.0485, 0.4325, 0.4552, 0.4848,
          -0.1202, 0.5398, 0.1386, 0.3264, 0.3436, 0.3659, -0.0992, 0.5402, 0.1208, 0.3134, 0.3299, 0.3513, -0.107, 0.5421, 0.0803, 0.2949, 0.3104, 0.3306,
          -0.105, 0.5421, 0.0483, 0.484, 0.5095, 0.5426, -0.0862, 0.5395, 0.0819, 0.3054, 0.3215, 0.3424, -0.0752, 0.5399, 0.0449, 0.3558, 0.3745, 0.3989,
          -0.0584, 0.5357, 0.0614, 0.3007, 0.3165, 0.3371, -0.0419, 0.5283, 0.1446, 0.3335, 0.351, 0.3738, -0.0584, 0.5334, 0.1298, 0.3296, 0.347, 0.3695,
          -0.0283, 0.5257, 0.091, 0.2491, 0.2622, 0.2793, -0.037, 0.5287, 0.1179, 0.2533, 0.2666, 0.2839, -0.0319, 0.528, 0.066, 0.2559, 0.2693, 0.2869,
          -0.0166, 0.5233, 0.0482, 0.3179, 0.3346, 0.3563,
        ],
        [
          837, 754, 836, 837, 757, 754, 837, 753, 757, 755, 751, 835, 755, 835, 836, 753, 833, 709, 833, 834, 832, 834, 828, 829, 709, 833, 706, 833, 832, 831,
          706, 831, 705, 831, 810, 808, 801, 813, 798, 811, 1622, 55, 829, 828, 826, 828, 827, 825, 809, 826, 806, 827, 821, 825, 825, 821, 820, 623, 815, 822,
          817, 815, 814, 815, 812, 57, 56, 1622, 811, 794, 55, 1613, 808, 612, 615, 809, 806, 807, 610, 805, 804, 805, 800, 802, 804, 802, 799, 800, 797, 802,
          802, 797, 799, 799, 605, 606, 797, 796, 799, 797, 793, 792, 797, 792, 796, 795, 791, 603, 795, 603, 605, 791, 53, 603, 720, 719, 790, 789, 718, 669,
          715, 593, 587, 715, 714, 593, 593, 714, 720, 551, 668, 550, 458, 668, 667, 738, 784, 787, 788, 783, 786, 786, 663, 662, 782, 779, 738, 782, 738, 741,
          785, 788, 784, 784, 779, 780, 785, 777, 783, 785, 783, 788, 783, 651, 656, 776, 770, 781, 776, 780, 772, 780, 779, 772, 782, 728, 775, 768, 774, 778,
          772, 779, 775, 775, 721, 773, 775, 728, 730, 776, 772, 770, 769, 641, 774, 769, 774, 768, 641, 648, 774, 721, 716, 761, 765, 763, 769, 763, 641, 769,
          761, 716, 713, 767, 762, 502, 636, 641, 763, 503, 497, 760, 503, 760, 502, 500, 439, 636, 747, 754, 757, 757, 750, 739, 748, 745, 756, 756, 751, 755,
          752, 743, 744, 751, 631, 630, 742, 750, 733, 750, 704, 733, 749, 737, 738, 749, 745, 748, 740, 729, 741, 739, 735, 736, 735, 742, 734, 733, 697, 692,
          736, 727, 722, 736, 732, 727, 732, 736, 735, 734, 733, 731, 733, 692, 686, 732, 725, 726, 732, 734, 725, 724, 686, 676, 723, 729, 722, 726, 719, 720,
          726, 725, 719, 719, 676, 718, 718, 676, 669, 716, 723, 717, 717, 723, 722, 717, 722, 727, 711, 702, 704, 708, 706, 705, 708, 705, 707, 707, 705, 613,
          253, 613, 223, 696, 702, 695, 702, 701, 703, 703, 701, 699, 700, 699, 698, 700, 248, 693, 252, 253, 223, 690, 696, 695, 688, 694, 700, 688, 693, 687,
          687, 693, 248, 687, 249, 246, 686, 691, 681, 681, 691, 685, 684, 689, 683, 682, 689, 688, 682, 687, 678, 678, 687, 677, 681, 685, 674, 684, 683, 680,
          679, 683, 682, 676, 681, 675, 673, 674, 684, 673, 680, 672, 672, 680, 666, 667, 675, 674, 667, 672, 458, 458, 672, 666, 665, 670, 664, 458, 666, 457,
          662, 620, 621, 662, 661, 619, 661, 660, 659, 660, 653, 659, 619, 659, 618, 617, 658, 657, 617, 657, 616, 51, 1565, 657, 655, 654, 653, 654, 649, 653,
          646, 652, 653, 645, 50, 652, 651, 648, 650, 646, 645, 652, 641, 644, 648, 644, 647, 648, 644, 638, 647, 647, 638, 646, 638, 643, 646, 643, 645, 646,
          643, 642, 645, 640, 639, 644, 644, 639, 638, 633, 637, 643, 643, 637, 642, 637, 49, 642, 637, 48, 49, 634, 639, 640, 634, 438, 639, 639, 438, 638,
          432, 430, 635, 430, 438, 634, 438, 436, 633, 633, 436, 632, 620, 628, 629, 620, 626, 628, 628, 626, 625, 628, 625, 627, 619, 618, 626, 624, 622, 625,
          624, 617, 616, 616, 47, 622, 611, 609, 613, 607, 229, 609, 606, 605, 229, 225, 45, 1068, 602, 561, 601, 600, 475, 478, 601, 561, 600, 599, 598, 561,
          598, 597, 600, 600, 469, 475, 600, 597, 469, 596, 417, 595, 596, 398, 417, 587, 593, 590, 590, 593, 592, 582, 585, 586, 582, 590, 585, 584, 589, 543,
          587, 582, 583, 579, 578, 585, 584, 538, 574, 584, 543, 537, 583, 586, 576, 581, 571, 499, 581, 577, 571, 580, 567, 574, 580, 534, 567, 579, 574, 575,
          567, 534, 526, 573, 565, 566, 573, 564, 565, 572, 563, 561, 571, 562, 563, 568, 567, 570, 555, 395, 559, 554, 399, 558, 553, 559, 395, 516, 367, 397,
          554, 553, 399, 552, 550, 546, 552, 546, 541, 546, 458, 545, 549, 458, 457, 543, 547, 542, 541, 545, 540, 540, 545, 539, 456, 199, 535, 540, 542, 541,
          540, 539, 529, 529, 539, 196, 539, 535, 196, 532, 536, 531, 531, 536, 521, 536, 540, 530, 529, 196, 528, 528, 196, 191, 196, 535, 195, 531, 521, 523,
          526, 525, 527, 527, 525, 524, 523, 518, 514, 520, 191, 517, 519, 369, 515, 519, 514, 369, 514, 518, 513, 517, 512, 513, 365, 513, 368, 480, 455, 428,
          511, 481, 482, 481, 453, 480, 453, 455, 480, 470, 510, 481, 508, 507, 470, 508, 470, 462, 470, 507, 510, 509, 453, 510, 508, 506, 507, 508, 462, 506,
          505, 339, 507, 339, 444, 452, 506, 337, 507, 507, 337, 505, 283, 444, 339, 504, 499, 491, 504, 460, 461, 500, 434, 439, 502, 489, 490, 498, 490, 484,
          498, 488, 490, 487, 486, 496, 496, 486, 483, 489, 478, 490, 490, 478, 477, 482, 481, 485, 476, 470, 482, 476, 482, 483, 475, 467, 477, 474, 473, 484,
          472, 471, 476, 476, 471, 462, 475, 469, 467, 474, 467, 468, 464, 463, 471, 467, 465, 468, 467, 418, 465, 468, 465, 466, 303, 302, 340, 428, 455, 427,
          450, 451, 452, 448, 421, 422, 454, 419, 420, 452, 451, 453, 447, 450, 452, 447, 449, 450, 446, 448, 449, 419, 44, 1402, 452, 444, 447, 447, 443, 446,
          286, 441, 445, 441, 440, 44, 288, 287, 443, 285, 441, 286, 432, 431, 430, 437, 429, 436, 429, 435, 436, 427, 431, 433, 431, 426, 430, 429, 41, 1406,
          422, 421, 426, 420, 423, 425, 421, 454, 425, 454, 420, 425, 419, 1402, 420, 398, 389, 417, 594, 417, 416, 305, 307, 418, 417, 389, 415, 412, 415, 384,
          410, 384, 381, 411, 293, 297, 411, 406, 293, 410, 381, 408, 407, 406, 409, 405, 407, 408, 407, 402, 406, 407, 405, 402, 404, 373, 370, 291, 402, 289,
          404, 21, 26, 403, 2444, 25, 2443, 402, 2442, 400, 391, 392, 393, 395, 401, 394, 397, 388, 384, 389, 392, 377, 385, 390, 383, 386, 379, 378, 376, 381,
          375, 379, 372, 378, 374, 23, 371, 374, 380, 22, 375, 2427, 375, 372, 2427, 370, 373, 23, 374, 371, 23, 2427, 372, 24, 370, 23, 2421, 371, 22, 2424,
          362, 364, 124, 124, 357, 358, 360, 355, 356, 358, 350, 354, 353, 357, 123, 351, 354, 347, 347, 354, 350, 350, 353, 342, 348, 351, 343, 351, 347, 343,
          345, 348, 344, 346, 342, 18, 341, 119, 115, 20, 344, 2390, 337, 333, 283, 333, 280, 283, 335, 332, 331, 330, 329, 333, 330, 333, 334, 296, 294, 328,
          326, 332, 295, 325, 324, 330, 325, 330, 331, 328, 322, 327, 325, 320, 314, 314, 313, 319, 313, 312, 319, 309, 313, 314, 308, 311, 312, 308, 261, 311,
          2362, 17, 317, 2364, 308, 313, 13, 261, 308, 304, 306, 307, 306, 304, 299, 299, 300, 298, 294, 296, 297, 297, 293, 294, 292, 291, 290, 14, 2337, 289,
          287, 282, 442, 276, 281, 285, 285, 281, 284, 281, 38, 284, 279, 278, 283, 278, 274, 282, 276, 271, 281, 281, 39, 38, 265, 270, 275, 268, 272, 273,
          266, 1226, 271, 264, 269, 270, 37, 1225, 266, 261, 264, 265, 259, 260, 264, 12, 259, 261, 257, 263, 260, 257, 256, 263, 254, 1216, 1222, 13, 12, 261,
          11, 256, 258, 258, 256, 257, 10, 1216, 254, 250, 251, 247, 251, 250, 222, 250, 223, 221, 222, 215, 245, 677, 246, 244, 243, 246, 247, 242, 244, 237,
          244, 241, 237, 241, 244, 243, 239, 242, 237, 237, 241, 233, 240, 236, 232, 205, 201, 202, 235, 239, 237, 238, 237, 233, 238, 233, 234, 236, 202, 174,
          178, 234, 177, 234, 176, 177, 232, 174, 175, 223, 231, 221, 231, 219, 221, 227, 218, 219, 226, 224, 36, 222, 221, 220, 220, 214, 215, 220, 219, 217,
          217, 213, 214, 211, 35, 34, 208, 212, 207, 212, 209, 207, 209, 211, 206, 211, 33, 206, 207, 203, 204, 203, 206, 154, 150, 33, 1041, 204, 200, 201,
          202, 201, 149, 153, 200, 151, 151, 200, 154, 150, 1041, 32, 198, 173, 172, 171, 168, 197, 194, 197, 192, 191, 190, 187, 189, 185, 181, 186, 181, 182,
          160, 156, 130, 172, 179, 178, 172, 177, 171, 177, 168, 171, 174, 152, 169, 169, 165, 167, 165, 169, 166, 168, 167, 164, 167, 161, 163, 167, 165, 161,
          164, 167, 163, 165, 162, 161, 163, 159, 155, 157, 147, 141, 158, 110, 111, 149, 153, 146, 151, 154, 148, 152, 140, 147, 146, 151, 145, 150, 31, 148,
          140, 149, 146, 145, 148, 144, 147, 140, 141, 140, 146, 143, 144, 142, 138, 140, 143, 135, 135, 143, 139, 139, 138, 134, 142, 990, 137, 135, 139, 83,
          85, 135, 84, 130, 108, 125, 126, 129, 121, 124, 127, 123, 120, 125, 100, 120, 100, 117, 117, 100, 116, 116, 100, 93, 120, 117, 112, 118, 113, 114,
          112, 117, 7, 104, 109, 80, 98, 104, 101, 97, 80, 74, 100, 103, 99, 96, 102, 98, 98, 101, 94, 101, 97, 94, 93, 100, 92, 96, 98, 95, 92, 96, 91, 87, 4,
          1866, 87, 3, 4, 3, 61, 1851, 80, 86, 79, 30, 29, 75, 79, 72, 74, 75, 28, 71, 28, 27, 70, 72, 67, 68, 70, 27, 62, 68, 64, 65, 66, 58, 59, 66, 62, 58,
          63, 59, 2, 1850, 60, 2, 1847, 58, 1846, 1622, 1627, 55, 55, 1627, 1612, 1622, 1626, 1627, 1626, 1625, 1627, 1616, 1614, 1624, 46, 1546, 1621, 1623,
          1621, 1620, 1545, 1543, 1621, 1620, 1618, 1626, 1541, 1615, 1619, 1616, 1615, 1614, 1532, 1540, 1615, 1615, 1540, 1587, 1540, 1516, 1587, 1613, 1612,
          1598, 1612, 1611, 1598, 1610, 1608, 1594, 1594, 1608, 1591, 1609, 1606, 1608, 1603, 1589, 1591, 1604, 1601, 1603, 1603, 1601, 1589, 1589, 1601, 1576,
          1601, 1583, 1582, 1601, 1580, 1576, 1600, 1598, 1597, 1600, 1597, 1596, 1600, 1596, 1599, 1599, 1596, 1595, 1595, 1073, 1066, 1073, 1592, 1590, 1073,
          1590, 1061, 1593, 1591, 1589, 1061, 1590, 1072, 1588, 1576, 1070, 1515, 1585, 1587, 1582, 1581, 1580, 1576, 1580, 1575, 1581, 1578, 1572, 1571, 1468,
          1575, 1036, 1069, 1574, 1567, 1566, 1571, 1566, 1468, 1571, 1538, 1565, 1539, 1563, 1530, 1531, 1562, 1563, 1564, 1560, 1526, 1563, 1556, 1559, 1525,
          1525, 1559, 1524, 1554, 1561, 1562, 1558, 1560, 1561, 1557, 1556, 1560, 1555, 1522, 1559, 1553, 1552, 1561, 1558, 1552, 1557, 1551, 1555, 1557, 1551,
          1550, 1555, 1555, 1550, 1522, 1550, 1521, 1522, 48, 1416, 1554, 1416, 1549, 1554, 1549, 1553, 1554, 1414, 1548, 1553, 1553, 1548, 1552, 1548, 1551,
          1552, 1547, 1550, 1551, 1547, 1518, 1550, 1550, 1518, 1521, 1549, 1415, 1414, 1548, 1412, 1547, 1412, 1411, 1547, 47, 1538, 1545, 1545, 1544, 1536,
          1545, 1536, 1543, 1534, 1533, 1542, 1531, 1537, 1539, 1544, 1537, 1536, 1536, 1529, 1535, 1524, 1527, 1534, 1533, 1527, 1532, 1525, 1524, 1528, 1502,
          1497, 1527, 1527, 1497, 1509, 1521, 1518, 1520, 1518, 1517, 1520, 1519, 1473, 1478, 1381, 1380, 1517, 1380, 1379, 1473, 1473, 1378, 1472, 1378, 1332,
          1472, 1512, 1508, 1516, 1508, 1515, 1516, 1506, 1514, 1515, 1511, 1510, 1514, 1569, 1513, 1460, 1509, 1508, 1512, 1505, 1504, 1511, 1504, 1453, 1460,
          1497, 1495, 1509, 1495, 1501, 1509, 1509, 1501, 1508, 1508, 1507, 1499, 1500, 1499, 1507, 1506, 1499, 1493, 1498, 1503, 1505, 1501, 1495, 1500, 1499,
          1494, 1493, 1479, 1487, 1496, 1495, 1486, 1485, 1484, 1483, 1494, 1483, 1482, 1494, 1493, 1492, 1491, 1492, 1482, 1491, 1482, 1489, 1491, 1490, 1489,
          1481, 1479, 1519, 1487, 1519, 1478, 1486, 1478, 1477, 1486, 1485, 1477, 1484, 1476, 1482, 1483, 1482, 1475, 1489, 1481, 1480, 1474, 1473, 1472, 1478,
          1477, 1472, 1471, 1476, 1469, 1475, 1469, 1333, 1475, 1475, 1333, 1433, 1474, 1432, 1431, 1472, 1332, 1470, 1332, 1335, 1470, 1334, 1322, 1469, 1566,
          1466, 1468, 1031, 1033, 1467, 1463, 1464, 1458, 1462, 1465, 1466, 1462, 1461, 1465, 1460, 1456, 1464, 1456, 1459, 1464, 1454, 1461, 1462, 1454, 1030,
          1461, 1453, 1456, 1460, 1456, 1452, 1459, 1454, 1022, 1030, 1458, 1450, 1457, 1449, 1454, 1455, 1449, 1022, 1454, 1451, 1447, 1440, 1444, 1445, 1450,
          1448, 1441, 1447, 1441, 1440, 1447, 1014, 1443, 1435, 1014, 1019, 1443, 1438, 1444, 1439, 1437, 1443, 1444, 1442, 1430, 1441, 1429, 1436, 1438, 1423,
          1434, 1435, 1434, 1423, 1422, 1431, 1426, 1428, 1316, 1320, 1433, 1431, 1281, 1426, 1420, 1425, 1427, 1279, 1424, 1425, 1276, 962, 1422, 1280, 1420,
          1421, 1389, 1417, 1388, 1417, 1385, 1388, 38, 1242, 43, 43, 1242, 1418, 1242, 1241, 1418, 1241, 1417, 1418, 1406, 1410, 42, 42, 1410, 1416, 1410,
          1415, 1416, 1409, 1413, 1415, 1408, 1412, 1413, 1408, 1384, 1412, 1412, 1384, 1411, 1411, 1384, 1383, 1404, 1413, 1409, 1408, 1407, 1384, 1407, 1370,
          1384, 1399, 1398, 1404, 1404, 1398, 1403, 40, 1402, 1401, 1402, 1396, 1401, 1396, 1399, 1401, 1396, 1395, 1399, 1399, 1395, 1398, 1393, 1392, 1395,
          1386, 1390, 1392, 1385, 1387, 1388, 1339, 1338, 1386, 1384, 1376, 1383, 1376, 1382, 1383, 1375, 1374, 1381, 1381, 1374, 1380, 1367, 1373, 1379, 1373,
          1377, 1378, 1368, 1367, 1374, 1367, 1366, 1373, 1366, 1372, 1373, 1332, 1371, 1318, 1364, 1362, 1370, 1362, 1368, 1369, 1368, 1361, 1367, 1359, 1353,
          1365, 1357, 1356, 1364, 1356, 1362, 1364, 1356, 1355, 1362, 1362, 1355, 1368, 1354, 1360, 1361, 1360, 1358, 1359, 1359, 1358, 1353, 1346, 1352, 1357,
          1351, 1354, 1355, 1350, 1349, 1354, 1353, 1330, 1329, 1342, 1341, 1350, 1350, 1341, 1349, 1340, 1327, 1348, 1346, 1345, 1344, 1345, 1337, 1344, 1336,
          1342, 1343, 1336, 1188, 1342, 1342, 1188, 1341, 1188, 1187, 1341, 1187, 1325, 1341, 1192, 1191, 1339, 1339, 1191, 1338, 1187, 1178, 1325, 1335, 1317,
          1334, 1317, 1322, 1334, 1333, 1322, 1316, 1329, 1328, 1299, 1326, 1284, 1289, 1325, 1161, 1163, 1163, 1160, 1324, 1323, 1159, 1326, 1321, 1320, 1314,
          1281, 1319, 1278, 1316, 1315, 1311, 1275, 1313, 1270, 1315, 1305, 1312, 1315, 1312, 1311, 1305, 1304, 1312, 1312, 1304, 1311, 1304, 1303, 1311, 1311,
          1303, 1302, 1311, 1302, 1310, 1302, 1309, 1310, 1305, 1298, 1304, 1298, 1297, 1304, 1304, 1297, 1303, 1297, 1296, 1303, 1303, 1296, 1302, 1296, 1295,
          1302, 1295, 1291, 1301, 1291, 1294, 1301, 1299, 1289, 1298, 1297, 1293, 1296, 1287, 1286, 1293, 1293, 1286, 1292, 1291, 1290, 1285, 1288, 1140, 1287,
          1137, 1283, 1286, 1283, 1135, 1290, 1135, 1282, 1285, 1282, 1244, 1251, 1137, 1136, 1283, 1283, 1136, 1135, 1133, 1244, 1282, 1422, 1279, 1276, 1272,
          1276, 1279, 1271, 1274, 1280, 1274, 1273, 1277, 1277, 1273, 1272, 1275, 1270, 1271, 1274, 1271, 1265, 1269, 1273, 1274, 1269, 1264, 1273, 1255, 1267,
          1268, 1262, 1261, 1270, 1270, 1261, 1271, 1261, 1265, 1271, 1255, 1263, 1267, 1267, 1263, 1266, 1261, 1260, 1265, 1265, 1260, 1264, 1256, 1255, 1264,
          1259, 947, 1263, 1257, 1260, 1261, 1248, 1259, 1255, 1257, 1254, 1256, 1245, 1252, 1248, 1251, 1243, 1257, 1254, 1250, 1253, 937, 940, 1252, 1246,
          1249, 1250, 1247, 1102, 1250, 1246, 1100, 1245, 1241, 1240, 1417, 1417, 1240, 1239, 1231, 1192, 1239, 1234, 1238, 39, 1236, 1235, 1231, 1227, 1212,
          1231, 1231, 1212, 1210, 1229, 1228, 1227, 1207, 1211, 1212, 1226, 1225, 1223, 37, 1222, 1221, 1220, 1214, 1219, 860, 1217, 1219, 1194, 1197, 1217,
          861, 860, 1214, 1206, 1205, 1209, 1209, 1205, 1208, 1205, 1204, 1208, 1204, 1181, 1208, 1204, 1198, 1181, 1181, 1198, 1177, 1201, 1205, 1206, 1199,
          1198, 1204, 1197, 1202, 1203, 1195, 1167, 1199, 1167, 1198, 1199, 857, 856, 1196, 1196, 856, 1195, 1195, 1193, 1167, 858, 857, 1194, 1185, 1190, 1191,
          1191, 1190, 1189, 1190, 1184, 1189, 1183, 1179, 1188, 1179, 1187, 1188, 1182, 1184, 1190, 1181, 1180, 1184, 1184, 1180, 1183, 1178, 1157, 1161, 1177,
          1180, 1181, 1180, 1175, 1179, 1179, 1174, 1178, 1198, 1173, 1177, 1173, 1172, 1175, 1172, 1174, 1175, 1171, 1173, 1198, 1168, 1148, 1151, 1171, 1166,
          1170, 3207, 1142, 1164, 1161, 1160, 1163, 1157, 1154, 1160, 1154, 1153, 1160, 1153, 1152, 1155, 1151, 1150, 1154, 1152, 1149, 1124, 1151, 1148, 1150,
          1150, 1147, 1146, 1145, 1147, 1148, 1147, 1144, 1146, 1143, 1111, 1118, 1144, 1141, 1143, 852, 851, 1141, 1132, 1130, 1139, 1140, 1139, 1138, 1134,
          1125, 1133, 1128, 1127, 1131, 1126, 1125, 1134, 1125, 1092, 1097, 1130, 1124, 1129, 1124, 1122, 1129, 1128, 1123, 1127, 1122, 1117, 1123, 1115, 1121,
          1123, 1121, 1120, 1126, 1119, 1088, 1092, 1115, 1114, 1121, 1114, 1113, 1120, 1120, 1113, 1112, 1117, 1107, 1116, 1115, 1109, 1114, 1113, 1083, 1112,
          1112, 1083, 1088, 1106, 1109, 1107, 1104, 1103, 1083, 848, 1106, 1107, 847, 3177, 1105, 3177, 1104, 1105, 1099, 1102, 1096, 1101, 1098, 1100, 1095,
          887, 1100, 1099, 1096, 1091, 1090, 1098, 1099, 1099, 1094, 1090, 1095, 1093, 882, 1089, 1090, 1085, 1093, 875, 878, 1092, 1088, 1091, 1086, 1085,
          1087, 1074, 1084, 1080, 1082, 1081, 1086, 1076, 1080, 1085, 1074, 1080, 1075, 1079, 1078, 1084, 1082, 1077, 1081, 1071, 1037, 1058, 1037, 1069, 1035,
          1067, 1064, 36, 1064, 1055, 1056, 1060, 1059, 1062, 1059, 1058, 1057, 1037, 1034, 1057, 1053, 1055, 1052, 1051, 1054, 1026, 1054, 1029, 1026, 1050,
          1045, 33, 1045, 1050, 1047, 1048, 1044, 1046, 1018, 1026, 1017, 1045, 1047, 1043, 1043, 1047, 1042, 1045, 1040, 1041, 1042, 1044, 1038, 1018, 1017,
          1001, 1040, 1043, 1039, 1039, 1042, 1038, 1041, 1000, 32, 1001, 1017, 979, 1029, 1034, 1025, 1036, 1033, 1035, 1027, 1028, 1031, 1029, 1025, 1026,
          1027, 1023, 1028, 1024, 1027, 1030, 1024, 1023, 1027, 1025, 1016, 1017, 1016, 1023, 1015, 1019, 1021, 1022, 1015, 1020, 1010, 1011, 1010, 1013, 1012,
          977, 982, 1012, 1006, 977, 1006, 1010, 981, 1011, 1004, 1010, 1009, 1007, 1008, 1005, 1004, 1008, 977, 1006, 976, 981, 1004, 980, 960, 961, 1003, 998,
          1001, 979, 1000, 999, 996, 995, 998, 997, 999, 995, 992, 995, 997, 994, 994, 974, 969, 996, 992, 993, 992, 995, 991, 991, 994, 969, 993, 988, 989,
          992, 991, 987, 988, 992, 985, 987, 991, 984, 985, 987, 931, 986, 933, 934, 985, 931, 932, 931, 984, 930, 973, 961, 959, 974, 978, 972, 973, 959, 956,
          974, 972, 969, 972, 976, 971, 971, 975, 970, 970, 973, 951, 972, 971, 968, 968, 971, 964, 967, 951, 943, 964, 967, 963, 963, 967, 943, 965, 911, 912,
          963, 943, 938, 963, 910, 911, 958, 960, 962, 953, 952, 955, 951, 952, 950, 947, 949, 954, 947, 944, 949, 940, 944, 947, 942, 945, 941, 940, 936, 944,
          936, 939, 944, 936, 935, 939, 892, 935, 888, 934, 929, 30, 927, 932, 926, 30, 929, 29, 926, 930, 925, 926, 925, 922, 925, 909, 903, 928, 923, 924,
          923, 926, 922, 922, 925, 901, 920, 923, 918, 918, 922, 917, 920, 918, 919, 921, 916, 0, 898, 896, 914, 0, 916, 844, 915, 843, 2641, 909, 913, 908,
          912, 906, 907, 906, 911, 910, 903, 905, 900, 900, 905, 902, 881, 877, 874, 901, 903, 900, 900, 902, 899, 864, 863, 868, 871, 868, 875, 867, 872, 876,
          874, 877, 870, 876, 878, 868, 882, 878, 884, 884, 883, 888, 885, 888, 883, 889, 885, 880, 882, 890, 887, 889, 892, 885, 938, 889, 886, 841, 866, 840,
          894, 2625, 2626, 2627, 895, 2626, 842, 895, 2627, 896, 842, 2628, 893, 897, 841, 900, 895, 842, 874, 870, 897, 894, 899, 893, 899, 894, 895, 2441,
          2444, 26, 26, 21, 2441, 25, 2444, 2442, 2441, 21, 2439, 2441, 2439, 2435, 2440, 2438, 2436, 2443, 2332, 2336, 2436, 2438, 2435, 2434, 2431, 2328,
          2404, 2398, 2432, 2430, 2433, 2432, 2430, 2428, 2431, 2194, 2328, 2428, 2430, 2295, 2428, 2428, 2295, 2296, 23, 2424, 2421, 2419, 2422, 2426, 2425,
          2387, 2419, 2423, 2422, 2417, 834, 753, 836, 834, 836, 835, 2421, 2413, 2418, 2417, 2422, 2416, 2412, 2417, 2411, 2417, 2410, 2411, 2409, 2415, 2405,
          2378, 2377, 2405, 2403, 2407, 2412, 2409, 2405, 2399, 2405, 2377, 2370, 2408, 2407, 2404, 2400, 2399, 2391, 2398, 2393, 2281, 2394, 2391, 2392, 2368,
          2243, 2282, 2393, 2278, 2281, 2393, 2277, 2278, 2277, 2392, 2276, 20, 2390, 2383, 2390, 2389, 2386, 19, 2389, 2390, 18, 2388, 2389, 9, 1884, 2388,
          2390, 2386, 2382, 2388, 2379, 2385, 2385, 2379, 2380, 2384, 2377, 2378, 2382, 2376, 2383, 2375, 2385, 2373, 2380, 2379, 2373, 2374, 2375, 2369, 2375,
          2373, 2369, 2379, 2372, 2373, 2370, 2374, 2366, 2369, 2373, 2365, 2366, 2369, 2245, 2365, 1875, 1871, 2366, 2245, 2242, 17, 2362, 2363, 2363, 2360,
          2361, 2350, 2355, 2358, 2321, 2325, 2357, 2321, 2357, 2355, 2352, 2335, 2334, 2353, 2354, 2360, 2351, 2350, 2356, 2353, 2347, 2354, 2347, 2351, 2354,
          2343, 2347, 2353, 2346, 2351, 2347, 2351, 2344, 2350, 2346, 2344, 2351, 2344, 2345, 2350, 2348, 2330, 2193, 2343, 2348, 2342, 2341, 2134, 2313, 2326,
          2342, 2348, 2343, 2342, 2340, 2340, 2342, 2211, 2136, 2134, 2341, 2136, 2341, 2338, 2211, 2326, 2189, 2208, 2339, 2340, 2210, 2209, 2338, 2209, 2136,
          2338, 2336, 2333, 2337, 2337, 2333, 2335, 2335, 2333, 2334, 2331, 2328, 2330, 2327, 2193, 2329, 2193, 2327, 2192, 2325, 12, 13, 2324, 258, 12, 2323,
          2322, 10, 2319, 2318, 2324, 1699, 1701, 2322, 2315, 2317, 2318, 2312, 2311, 2319, 2310, 2309, 2315, 2312, 2305, 2311, 2301, 2305, 2312, 2307, 2306,
          2309, 2304, 2308, 2303, 1694, 1695, 2306, 2301, 2300, 2305, 2304, 2303, 2299, 2299, 2303, 2298, 2133, 2300, 2301, 2300, 2133, 2303, 2133, 2132, 2303,
          2132, 2125, 2298, 2296, 2191, 2194, 2191, 2296, 2295, 2295, 2293, 2291, 2292, 2274, 2265, 2293, 2292, 2290, 2292, 2265, 2289, 2290, 2286, 2184, 2290,
          2287, 2286, 2289, 2260, 2287, 2288, 2184, 2185, 2286, 2287, 2285, 2287, 2284, 2285, 2284, 2151, 2283, 2283, 2151, 2173, 2269, 2280, 2282, 2269, 2282,
          2235, 2274, 2279, 2281, 2274, 2281, 2273, 2276, 2280, 2275, 2275, 2280, 2269, 2235, 2243, 2236, 2273, 2278, 2272, 2271, 2276, 2270, 2273, 2268, 2265,
          2264, 2267, 2263, 2261, 2235, 2232, 2284, 2260, 2256, 2263, 2255, 2251, 2228, 2218, 2249, 2251, 2255, 2247, 2247, 2255, 2250, 2253, 2249, 2250, 2251,
          2247, 2248, 2143, 2250, 2246, 2254, 2149, 2147, 2145, 2148, 2248, 2093, 2078, 2246, 2243, 2367, 2240, 2240, 2242, 2230, 2241, 2238, 2239, 2236, 2240,
          2232, 2239, 2234, 2230, 2234, 2238, 2233, 2237, 1819, 2233, 2232, 2235, 2236, 2227, 2234, 2229, 2225, 2230, 2227, 2227, 2229, 2226, 1816, 1814, 2226,
          2228, 2225, 2218, 2225, 2227, 2224, 2226, 2221, 2222, 1814, 1811, 2220, 2225, 2217, 2218, 2222, 2223, 2224, 2220, 2219, 2221, 2218, 2216, 2092, 2217,
          2216, 2218, 2092, 2216, 2090, 2216, 2091, 2090, 2214, 2213, 2215, 2212, 1785, 1783, 2208, 2211, 2207, 2131, 2136, 2209, 2186, 2207, 2189, 2186, 2189,
          2187, 2204, 2206, 2203, 2200, 2203, 2205, 2200, 2205, 2199, 2200, 2201, 2203, 2123, 2129, 2202, 2199, 2180, 2175, 2201, 2197, 2123, 2198, 2197, 2201,
          2192, 2194, 2191, 2190, 2189, 2193, 2187, 2189, 2190, 2177, 2183, 2185, 2181, 2182, 2183, 2181, 2183, 2177, 2182, 2181, 2180, 2174, 2172, 2179, 2174,
          2178, 2173, 2181, 2176, 2170, 2170, 2176, 2168, 2168, 2167, 2175, 2174, 2163, 2172, 2173, 2162, 2163, 2150, 2162, 2173, 2168, 2166, 2167, 2167, 2164,
          2165, 2159, 2164, 2166, 2165, 2164, 2158, 2158, 2164, 2102, 2150, 2142, 2162, 2163, 2156, 2161, 2161, 2156, 2155, 2166, 2160, 2159, 2153, 2152, 2160,
          2158, 2102, 2101, 2138, 2154, 2156, 2156, 2154, 2087, 2088, 2138, 2071, 2155, 2086, 2153, 2087, 2154, 2085, 2153, 2082, 2152, 2152, 2082, 2099, 2157,
          2099, 1999, 2150, 2147, 2142, 2146, 2148, 2145, 2142, 2147, 2141, 2146, 2140, 2141, 2036, 1783, 1752, 2130, 2133, 2135, 2131, 2129, 2130, 2128, 2127,
          2130, 2125, 1689, 1691, 2126, 2124, 2125, 2120, 1689, 2125, 2117, 2124, 2121, 2111, 2118, 2119, 2111, 2119, 2105, 2118, 2110, 2117, 2111, 2110, 2118,
          2117, 2115, 2116, 2106, 2113, 2114, 2106, 2114, 2107, 2112, 2101, 2105, 2111, 2109, 2110, 2104, 2109, 2111, 2110, 2109, 2108, 1681, 2107, 2103, 2105,
          2101, 2104, 2103, 2100, 2094, 2098, 2101, 2102, 2098, 2102, 1999, 1999, 2099, 2000, 1987, 1997, 2097, 1992, 1991, 2094, 2093, 2075, 2078, 2093, 2039,
          2075, 2092, 2090, 2039, 2090, 2038, 2030, 2037, 2034, 2089, 2087, 2085, 2086, 2080, 2083, 2085, 2079, 2081, 2084, 2079, 1989, 1990, 2078, 2066, 2072,
          2078, 2075, 2066, 2076, 2072, 2069, 2066, 2075, 2035, 2073, 2069, 2067, 2069, 2072, 2065, 2070, 2067, 2063, 2061, 2080, 2068, 2063, 2067, 2059, 2065,
          2056, 2057, 2063, 2059, 2060, 2050, 2046, 2058, 2056, 2015, 2051, 2055, 2052, 2043, 2043, 2052, 2044, 2048, 2045, 2042, 2046, 1955, 1956, 2042, 2045,
          2047, 2044, 2041, 2040, 2047, 1953, 1948, 2041, 1947, 2040, 2041, 2004, 1947, 2040, 1941, 1946, 2040, 1947, 1941, 2031, 2035, 2039, 2032, 2034, 2029,
          2034, 2028, 2029, 2033, 2027, 2028, 2029, 2023, 2030, 2023, 2029, 2022, 2029, 2021, 2022, 2026, 2019, 2020, 2025, 2018, 2016, 2022, 2014, 2023, 2016,
          2017, 2019, 1739, 2006, 2018, 1739, 1737, 2006, 2012, 2013, 2014, 2011, 2008, 2012, 2009, 2005, 2004, 2008, 2002, 2003, 2001, 2002, 2008, 2006, 1919,
          2007, 2004, 1916, 1915, 2003, 1916, 2004, 1919, 1913, 2001, 1987, 1996, 1997, 1997, 1994, 1995, 1993, 1980, 1992, 1982, 1980, 1993, 1977, 1988, 1990,
          1988, 1976, 1985, 1977, 1976, 1988, 1986, 1985, 1983, 1980, 1971, 1979, 1979, 1675, 1676, 1970, 1975, 1954, 1970, 1954, 1952, 1976, 1975, 1974, 1976,
          1974, 1969, 1974, 1975, 1968, 1965, 1972, 1964, 1975, 1949, 1968, 1974, 1968, 1969, 1967, 1962, 1964, 1964, 1962, 1963, 1963, 1670, 1674, 1673, 1670,
          1963, 1960, 1932, 1959, 1959, 1671, 1672, 1957, 1666, 1669, 1952, 1954, 1956, 1944, 1950, 1943, 1953, 1946, 1943, 1941, 1947, 1940, 1947, 1915, 1940,
          1938, 1939, 1943, 1945, 1935, 1942, 1939, 1934, 1943, 1939, 1931, 1934, 1937, 1928, 1935, 1937, 1934, 1928, 1931, 1936, 1930, 1933, 1924, 1932, 1933,
          1926, 1924, 1931, 1923, 1927, 1929, 1923, 1930, 1923, 1929, 1922, 1920, 1663, 1924, 1922, 1896, 1891, 1921, 1890, 1920, 1920, 1662, 1663, 1916, 1918,
          1912, 1918, 1913, 1912, 1910, 1717, 1908, 1717, 1711, 1908, 1914, 1912, 1906, 1911, 1905, 1913, 1909, 1903, 1904, 1909, 1905, 1903, 1711, 1707, 1908,
          1902, 1903, 1905, 1904, 1901, 1898, 1903, 1901, 1904, 1902, 1899, 1903, 1900, 1899, 1902, 1706, 1892, 1900, 1901, 1897, 1898, 1896, 1895, 1888, 1894,
          1887, 1895, 1703, 1660, 1892, 1661, 1650, 1651, 1891, 1888, 2705, 1889, 2705, 1656, 1654, 1649, 1888, 9, 1886, 1884, 1886, 8, 1883, 8, 1885, 1883,
          1885, 7, 1882, 1883, 1885, 1879, 1885, 1882, 1879, 1882, 1861, 1878, 1882, 1863, 1861, 1878, 1861, 1872, 1825, 1869, 1821, 5, 1866, 1863, 4, 1867,
          1868, 1867, 3, 1851, 1866, 1868, 1865, 1862, 1867, 1864, 1862, 1864, 1859, 1858, 1865, 1860, 1860, 1862, 1859, 1859, 1845, 1836, 1861, 1858, 1854,
          1855, 1859, 1852, 1852, 1836, 1833, 1856, 1853, 1805, 1853, 1804, 1801, 1852, 1776, 1769, 1850, 2, 1849, 1846, 0, 1648, 1843, 1850, 1842, 1841, 1844,
          1840, 1840, 1648, 1834, 1843, 1839, 1836, 1833, 1839, 1835, 1834, 1646, 1645, 1831, 1834, 1827, 1833, 1830, 1776, 1829, 1832, 1828, 1830, 1775, 1773,
          1775, 1829, 1772, 1771, 1828, 1774, 1824, 1826, 1822, 1821, 1807, 1800, 1819, 1823, 1820, 1818, 1821, 1817, 1820, 1815, 1819, 1817, 1800, 1795, 1815,
          1818, 1813, 1815, 1813, 1814, 1812, 1795, 1793, 1806, 1803, 1800, 1800, 1803, 1798, 1795, 1800, 1798, 1795, 1798, 1792, 1796, 1794, 1791, 1787, 1797,
          1786, 1791, 1794, 1777, 1786, 1791, 1777, 1790, 1782, 1784, 1786, 1777, 1778, 1782, 1781, 1784, 1783, 1781, 1752, 1750, 1779, 1749, 1748, 1777, 1736,
          1776, 1773, 1769, 1775, 1772, 1773, 1772, 1765, 1766, 1770, 1640, 1761, 1765, 1762, 1759, 1763, 1757, 1758, 1762, 1755, 1756, 1761, 1639, 1755, 1759,
          1756, 1757, 1754, 1757, 1735, 1753, 1755, 1734, 1758, 1754, 1736, 1735, 1753, 1732, 1751, 1746, 1752, 1742, 1748, 1740, 1740, 1736, 1733, 1746, 1745,
          1747, 1742, 1743, 1745, 1731, 1737, 1739, 1725, 1726, 1737, 1729, 1735, 1728, 1734, 1637, 1727, 1733, 1730, 1724, 1728, 1732, 1720, 1720, 1732, 1727,
          1731, 1724, 1725, 1724, 1730, 1722, 1720, 1727, 1712, 1718, 1723, 1716, 1715, 1721, 1714, 1710, 1706, 1707, 1708, 1704, 1705, 1704, 1634, 1702, 1702,
          1634, 1630, 1631, 1629, 1703, 1701, 1700, 1216, 1630, 1632, 1628, 1633, 1630, 1631, 1635, 2514, 1634, 1637, 1638, 1636, 2570, 1638, 1637, 1643, 1641,
          1642, 1646, 1644, 1645, 1650, 2688, 1651, 1653, 2681, 2682, 1696, 1697, 1698, 1659, 1655, 1657, 1663, 1662, 2872, 1663, 2872, 2873, 1693, 1692, 1694,
          1668, 2897, 1672, 1673, 2897, 1670, 1674, 1670, 2899, 1674, 2905, 1675, 1675, 2905, 2911, 1685, 1686, 1687, 3253, 3248, 855, 3248, 3247, 855, 3247,
          3242, 3252, 3246, 3250, 3251, 3242, 3217, 3219, 3236, 3242, 3243, 3236, 3217, 3242, 3241, 3235, 3240, 3239, 3234, 3238, 3234, 3237, 3238, 3236, 3213,
          3217, 3217, 3213, 3215, 3228, 3227, 3232, 3226, 3225, 3231, 3084, 3224, 3231, 3091, 3227, 3228, 3226, 3090, 3225, 3221, 3218, 853, 3218, 3208, 3220,
          3217, 3215, 3214, 3214, 3199, 3216, 3216, 3199, 3201, 3213, 3212, 3215, 3215, 3212, 3214, 3212, 3195, 3214, 3195, 3199, 3214, 3212, 3210, 3195, 852,
          3206, 851, 3181, 849, 850, 3202, 3205, 3206, 3198, 3203, 3204, 3197, 3202, 3206, 3198, 3193, 3197, 3196, 3192, 3200, 3193, 3185, 3197, 3190, 3193,
          3194, 3191, 3186, 3190, 3185, 3015, 3189, 3189, 3184, 3188, 3184, 3183, 3188, 3183, 3150, 3188, 3018, 3186, 3187, 3017, 3190, 3186, 3017, 3016, 3190,
          3016, 3015, 3185, 3181, 3174, 849, 848, 3179, 847, 847, 3178, 3177, 3176, 3175, 3182, 3179, 3168, 3178, 3170, 3176, 3177, 3175, 3138, 846, 3176, 3138,
          3175, 3174, 3173, 3172, 3169, 3168, 3171, 3160, 3164, 3173, 3168, 3162, 3167, 3166, 3156, 3165, 3165, 3156, 3133, 3164, 3155, 3163, 3159, 3158, 3162,
          3161, 3157, 3156, 3127, 3128, 3156, 3150, 3155, 3160, 3155, 3154, 3159, 3151, 3156, 3157, 3149, 3154, 3155, 3154, 3147, 3153, 3152, 3145, 3151, 2995,
          3149, 3150, 2994, 3148, 3149, 3142, 3141, 846, 3134, 3140, 3141, 3140, 3134, 3139, 3134, 3124, 3137, 3133, 3128, 3135, 3126, 3132, 3128, 3124, 3123,
          3130, 3129, 2590, 2597, 3127, 3122, 3126, 3120, 3125, 3121, 3124, 3119, 3123, 3120, 2952, 3119, 2544, 2586, 3119, 2951, 2950, 3120, 3115, 3117, 3118,
          3115, 3118, 3112, 3111, 3114, 3115, 3111, 3105, 3113, 3110, 3069, 3081, 856, 3253, 855, 3109, 3112, 1686, 3109, 1686, 1685, 3103, 3067, 3110, 3109,
          3106, 3108, 3254, 3253, 857, 3255, 3254, 857, 3106, 3100, 3104, 3108, 3104, 3105, 3104, 3099, 3102, 858, 3255, 857, 3098, 3100, 3101, 3098, 3101,
          3093, 3098, 3097, 3100, 3098, 2919, 3097, 2918, 3094, 3096, 3094, 3095, 3096, 3094, 3061, 3095, 3094, 2864, 3061, 3256, 3092, 3232, 1677, 3093, 1678,
          3078, 3077, 3085, 3076, 3075, 3083, 3074, 3073, 3078, 3073, 3077, 3078, 3073, 3071, 3077, 3071, 3070, 3077, 3070, 3076, 3077, 3070, 3075, 3076, 3052,
          3054, 3075, 3074, 3065, 3073, 3072, 3071, 3073, 3072, 3064, 3071, 3064, 3049, 3071, 3049, 3070, 3071, 3049, 3048, 3070, 3048, 3052, 3070, 3067, 3066,
          3069, 3066, 3065, 3074, 3064, 3033, 3049, 3061, 3062, 3063, 2864, 2863, 3061, 3057, 3056, 3058, 3051, 3055, 3057, 3055, 3056, 3057, 3055, 3007, 3013,
          3051, 3007, 3055, 3047, 3046, 3052, 3039, 3051, 3045, 3039, 3044, 3051, 3044, 3050, 3051, 3042, 3047, 3048, 3046, 3040, 3045, 3040, 3039, 3045, 3037,
          3044, 3039, 3026, 3032, 3042, 3032, 3041, 3040, 3041, 3025, 3039, 3034, 3027, 3033, 3027, 3026, 3033, 2859, 3025, 3032, 3025, 3041, 3032, 3023, 3022,
          3031, 3021, 3020, 3028, 3020, 2750, 2967, 2856, 2855, 3022, 2854, 3019, 3020, 3019, 2750, 3020, 3007, 3012, 3013, 3007, 3011, 3012, 3010, 3006, 3014,
          3002, 2983, 3009, 3005, 3011, 3007, 3004, 3006, 3010, 3004, 3003, 3006, 3001, 3000, 3005, 3000, 3004, 3005, 2978, 3002, 3003, 2998, 2997, 3001, 2997,
          3000, 3001, 2750, 2961, 2967, 2984, 2946, 2951, 2982, 2991, 2992, 2991, 2981, 2989, 2981, 2988, 2989, 2984, 2979, 2980, 2979, 2984, 2985, 2971, 2981,
          2982, 2976, 2975, 2981, 2974, 2939, 2980, 2977, 2972, 2978, 2964, 2976, 2971, 2970, 2969, 2975, 2969, 2968, 2974, 2974, 2968, 2939, 2977, 2961, 2973,
          2966, 2971, 2973, 2966, 2965, 2971, 2965, 2964, 2971, 2967, 2961, 2977, 2958, 2954, 2965, 2954, 2963, 2965, 2963, 2964, 2965, 2954, 2957, 2963, 2957,
          2956, 2962, 2956, 2924, 2962, 2960, 2955, 2958, 2955, 2954, 2958, 2953, 2956, 2957, 2749, 2960, 2750, 2749, 2748, 2955, 2747, 2954, 2955, 2746, 2731,
          2953, 2952, 2947, 2544, 2945, 2544, 2947, 2946, 2944, 2949, 2949, 2942, 2948, 2948, 2942, 2947, 2945, 2535, 2539, 2944, 2938, 2943, 2937, 2930, 2535,
          2937, 2535, 2932, 2941, 2938, 2939, 2931, 2925, 2933, 2931, 2933, 2934, 2930, 2528, 2533, 2936, 2929, 2935, 2531, 2528, 2930, 2927, 2922, 2929, 2920,
          2733, 2925, 2928, 2523, 2525, 2731, 2927, 2956, 2922, 2921, 2926, 2732, 2736, 2523, 2923, 2731, 2735, 2923, 2922, 2731, 2921, 2922, 2923, 2913, 2864,
          2918, 3116, 3256, 3257, 1677, 2916, 3093, 1676, 2916, 1677, 2918, 2914, 2913, 2917, 2908, 2915, 2916, 2908, 2917, 2907, 2842, 2852, 1690, 3118, 1692,
          3256, 3233, 3260, 2904, 2903, 2908, 2906, 2842, 2907, 2906, 2831, 2840, 3258, 3257, 3256, 2895, 2893, 2904, 2893, 2903, 2904, 3233, 3235, 3260, 1670,
          2897, 2896, 2896, 2892, 2895, 2894, 2892, 2896, 2892, 2893, 2895, 2888, 2879, 2886, 2824, 2825, 2886, 2883, 2884, 2885, 2883, 2882, 2884, 2876, 2802,
          2877, 2869, 2875, 2880, 2874, 2792, 2876, 2792, 2802, 2876, 1664, 2873, 2871, 2869, 2868, 2875, 2868, 2867, 2875, 2867, 2876, 2875, 2867, 2874, 2876,
          2867, 2866, 2874, 2866, 2792, 2874, 2866, 2786, 2792, 3261, 3260, 3241, 3262, 3261, 3264, 2872, 2870, 2873, 2870, 2869, 2871, 2701, 2869, 2870, 2701,
          2708, 2869, 2707, 2866, 2867, 2706, 2786, 2866, 3241, 3240, 3251, 1629, 2455, 1650, 2865, 2648, 2684, 2865, 2759, 2648, 2684, 2683, 2865, 2683, 2447,
          2506, 2853, 2862, 2863, 2861, 2862, 2853, 2843, 2854, 2855, 2822, 3019, 2854, 2842, 2851, 2852, 2842, 2841, 2851, 2841, 2850, 2851, 2841, 2839, 2850,
          2839, 2849, 2850, 2849, 2848, 2850, 2849, 2836, 2847, 2833, 2832, 2844, 2832, 2843, 2844, 2819, 2843, 2832, 2840, 2839, 2841, 2840, 2828, 2839, 2838,
          2827, 2837, 2834, 2835, 2837, 2829, 2828, 2830, 2823, 2816, 2826, 2824, 2823, 2825, 2745, 2750, 2821, 2810, 2817, 2811, 2810, 2809, 2817, 2809, 2742,
          2817, 2809, 2738, 2741, 2816, 2808, 2815, 2808, 2807, 2815, 2806, 2812, 2813, 2804, 2809, 2805, 2804, 2803, 2809, 2803, 2738, 2809, 2800, 2807, 2808,
          2800, 2799, 2807, 2799, 2806, 2807, 2799, 2798, 2806, 2795, 2794, 2804, 2792, 2801, 2802, 2792, 2791, 2800, 2800, 2808, 2801, 2797, 2788, 2794, 2788,
          2787, 2794, 2787, 2793, 2794, 2762, 2793, 2787, 2786, 2791, 2792, 2785, 2782, 2791, 2781, 2797, 2782, 2780, 2788, 2781, 2654, 2783, 2784, 2717, 2714,
          2778, 2717, 2778, 2716, 2774, 2475, 2484, 2737, 2711, 2713, 2776, 2469, 2471, 2776, 2475, 2774, 2763, 2779, 2770, 2763, 2775, 2779, 2773, 2770, 2771,
          2467, 2471, 2469, 2752, 2756, 2769, 2755, 2469, 2765, 2769, 2765, 2766, 2768, 2751, 2767, 2759, 2760, 2648, 2645, 2647, 2757, 2760, 2755, 2756, 2742,
          2744, 2749, 2744, 2748, 2749, 2728, 2735, 2746, 2742, 2741, 2744, 2740, 2728, 2743, 2738, 2740, 2741, 2723, 2721, 2740, 2737, 2713, 2739, 2736, 2459,
          2464, 2727, 2734, 2735, 2724, 2458, 2462, 2730, 2726, 2727, 2730, 2715, 2729, 2721, 2727, 2728, 2718, 2722, 2715, 2724, 2456, 2458, 2723, 2720, 2721,
          2719, 2712, 2714, 2719, 2714, 2718, 2718, 2714, 2717, 2720, 2712, 2719, 2712, 2710, 2714, 1696, 3265, 1697, 1655, 2704, 1657, 2704, 2709, 2701, 2709,
          2702, 2701, 2701, 2700, 2708, 2698, 2655, 2699, 2655, 2654, 2699, 2698, 2666, 2655, 1656, 2705, 2696, 1655, 2703, 2704, 2680, 2696, 2705, 2696, 2680,
          2663, 2692, 2699, 2700, 2690, 2699, 2692, 2690, 2698, 2699, 2689, 2657, 2668, 2663, 2662, 2696, 2695, 2692, 2694, 2693, 2691, 2692, 2691, 2657, 2689,
          2454, 2446, 2677, 2669, 2445, 2450, 2685, 2667, 2687, 2686, 2683, 2684, 2686, 2447, 2683, 2652, 2644, 2666, 2652, 2665, 2651, 2685, 2649, 2650, 2682,
          2680, 1649, 2678, 2679, 2681, 2688, 2675, 2678, 2676, 2671, 2658, 2675, 2673, 2676, 2446, 2445, 2669, 2672, 2669, 2667, 2659, 2658, 2671, 2670, 2664,
          2671, 2670, 2667, 2664, 2668, 2665, 2666, 2676, 2658, 2661, 844, 2642, 2643, 915, 2641, 2637, 843, 2628, 2639, 2642, 2637, 2638, 2641, 2639, 2640,
          2639, 2624, 2636, 2638, 2635, 2633, 2636, 2631, 2634, 2624, 2621, 2631, 2634, 2630, 2632, 2632, 2583, 2584, 2632, 2630, 2583, 2630, 2629, 2582, 2612,
          2569, 2629, 2629, 2565, 2582, 2629, 2569, 2565, 2625, 841, 2622, 2622, 841, 840, 2627, 2617, 2624, 2626, 2623, 2620, 2624, 2617, 2621, 2620, 2623,
          2614, 2614, 2623, 2619, 2619, 2622, 2618, 2617, 2620, 2615, 2616, 2617, 2611, 2619, 2618, 2614, 2612, 2616, 2611, 2613, 2595, 2589, 2611, 2568, 2569,
          2615, 2610, 2568, 2568, 2610, 2567, 2610, 2566, 2567, 2589, 2541, 2563, 840, 2604, 2607, 840, 839, 2604, 2608, 2605, 838, 2603, 2602, 2605, 2604,
          2600, 2593, 2600, 2602, 2598, 2597, 2596, 2599, 2590, 2596, 2597, 2595, 2593, 2594, 2595, 2588, 2589, 2592, 2585, 2587, 2588, 2547, 2548, 1641, 2584,
          2581, 2584, 2580, 2581, 2576, 2579, 2577, 2577, 2578, 2575, 2576, 2577, 2573, 2573, 2577, 2572, 2574, 2576, 2573, 2571, 2575, 2554, 2574, 2573, 2521,
          2572, 2571, 2520, 1638, 2570, 2522, 2569, 2562, 2565, 2561, 2568, 2564, 2564, 2567, 2560, 2561, 2564, 2558, 2558, 2564, 2560, 2559, 2562, 2556, 2560,
          2557, 2558, 2557, 2542, 2538, 2553, 2558, 2555, 2555, 2558, 2557, 2554, 2556, 2553, 2552, 2538, 2527, 2549, 2527, 2465, 2502, 2551, 2504, 2550, 2500,
          2501, 2549, 2465, 2503, 2541, 2588, 2548, 2543, 2539, 2537, 2539, 2535, 2533, 2537, 2536, 2540, 2538, 2534, 2527, 2533, 2532, 2537, 2527, 2534, 2524,
          2534, 2529, 2524, 2528, 2530, 2532, 2528, 2532, 2533, 2530, 2525, 2526, 2531, 2525, 2530, 2527, 2524, 2465, 2525, 2463, 2526, 1638, 2522, 1636, 2520,
          2499, 2519, 2519, 2515, 2516, 2519, 2499, 2515, 2517, 2518, 2516, 2499, 2495, 2515, 2517, 2513, 2514, 2513, 2516, 2511, 3271, 3269, 861, 1632, 2514,
          2509, 3272, 3271, 861, 2509, 2510, 2508, 2510, 2507, 2508, 2510, 2505, 2507, 2474, 2468, 2506, 2447, 2448, 2506, 2504, 2501, 2498, 2504, 2498, 2494,
          2501, 2497, 2498, 2496, 2488, 2490, 2458, 2456, 2482, 2483, 2485, 2490, 2483, 2490, 2491, 2491, 2482, 2484, 2491, 2489, 2482, 2487, 2480, 2481, 2478,
          2477, 2486, 2476, 2485, 2483, 2471, 2470, 2479, 2479, 2477, 2478, 2467, 2468, 2474, 2467, 2470, 2471, 2464, 2459, 2462, 2454, 2453, 2446, 2452, 2453,
          2454, 2446, 2450, 2445, 2451, 2449, 2448, 2450, 2448, 2447, 837, 836, 753, 755, 836, 754, 830, 828, 834, 830, 834, 835, 833, 753, 834, 835, 751, 630,
          835, 630, 830, 829, 810, 832, 829, 832, 834, 615, 705, 831, 615, 831, 808, 833, 831, 706, 831, 832, 810, 826, 809, 810, 826, 810, 829, 801, 816, 813,
          813, 811, 55, 798, 813, 55, 630, 627, 827, 830, 630, 827, 828, 830, 827, 821, 827, 627, 821, 627, 822, 824, 823, 826, 824, 826, 825, 826, 828, 825,
          627, 625, 822, 820, 819, 824, 820, 824, 825, 806, 826, 823, 625, 623, 822, 819, 818, 823, 819, 823, 824, 803, 806, 823, 803, 823, 818, 817, 821, 822,
          817, 822, 815, 817, 816, 819, 817, 819, 820, 820, 821, 817, 801, 803, 818, 801, 818, 816, 818, 819, 816, 814, 813, 816, 814, 816, 817, 623, 622, 815,
          47, 812, 815, 47, 815, 622, 56, 814, 815, 56, 815, 57, 811, 813, 814, 811, 814, 56, 807, 610, 612, 807, 612, 808, 812, 47, 46, 57, 812, 46, 794, 798,
          55, 808, 810, 809, 808, 809, 807, 800, 805, 806, 800, 806, 803, 807, 806, 805, 610, 807, 805, 610, 804, 608, 606, 608, 804, 606, 804, 799, 804, 805,
          802, 793, 800, 798, 793, 798, 794, 803, 801, 798, 803, 798, 800, 792, 791, 795, 792, 795, 796, 800, 793, 797, 799, 796, 795, 605, 799, 795, 54, 792,
          793, 54, 793, 1613, 793, 794, 1613, 53, 791, 792, 53, 792, 54, 53, 52, 45, 53, 45, 603, 591, 592, 720, 591, 720, 790, 790, 719, 718, 715, 587, 588,
          593, 720, 592, 551, 591, 718, 551, 718, 789, 790, 718, 591, 458, 546, 550, 458, 550, 668, 551, 789, 668, 668, 789, 669, 746, 749, 738, 746, 738, 787,
          744, 787, 788, 744, 788, 786, 788, 787, 784, 656, 663, 786, 656, 786, 783, 746, 787, 744, 780, 781, 785, 780, 785, 784, 744, 786, 662, 744, 662, 621,
          782, 741, 728, 785, 781, 777, 777, 781, 771, 777, 771, 768, 784, 738, 779, 778, 783, 777, 783, 778, 651, 776, 781, 780, 779, 782, 775, 771, 781, 770,
          651, 778, 774, 651, 774, 648, 768, 778, 777, 761, 762, 773, 761, 773, 721, 772, 775, 773, 775, 730, 721, 762, 767, 772, 762, 772, 773, 766, 772, 767,
          766, 770, 772, 768, 771, 765, 768, 765, 769, 764, 770, 766, 764, 771, 770, 765, 771, 764, 501, 763, 765, 501, 765, 759, 761, 713, 460, 767, 502, 760,
          766, 760, 495, 766, 767, 760, 764, 495, 758, 764, 766, 495, 758, 759, 765, 758, 765, 764, 460, 504, 762, 460, 762, 761, 636, 501, 500, 636, 763, 501,
          762, 504, 502, 494, 759, 758, 494, 758, 495, 495, 760, 497, 711, 704, 750, 711, 750, 757, 759, 494, 501, 747, 757, 739, 755, 747, 748, 755, 748, 756,
          753, 709, 711, 753, 711, 757, 747, 755, 754, 631, 756, 743, 631, 743, 752, 743, 756, 745, 737, 748, 740, 737, 740, 741, 756, 631, 751, 752, 744, 621,
          752, 621, 629, 631, 752, 629, 742, 735, 739, 742, 739, 750, 743, 745, 746, 743, 746, 744, 740, 747, 739, 740, 748, 747, 749, 746, 745, 749, 748, 737,
          736, 729, 740, 736, 740, 739, 731, 724, 725, 731, 725, 734, 734, 742, 733, 697, 733, 704, 741, 738, 737, 736, 722, 729, 734, 732, 735, 731, 733, 686,
          730, 728, 741, 730, 741, 729, 727, 732, 726, 724, 676, 719, 724, 719, 725, 724, 731, 686, 730, 716, 721, 730, 723, 716, 723, 730, 729, 726, 720, 714,
          715, 713, 716, 715, 716, 717, 588, 459, 461, 588, 461, 712, 717, 727, 714, 727, 726, 714, 714, 715, 717, 713, 715, 712, 461, 460, 713, 709, 706, 710,
          709, 710, 711, 461, 713, 712, 712, 715, 588, 702, 711, 710, 708, 707, 701, 708, 701, 710, 710, 706, 708, 702, 710, 701, 611, 613, 705, 611, 705, 614,
          699, 701, 707, 699, 707, 698, 698, 707, 613, 698, 613, 253, 705, 615, 614, 702, 696, 697, 702, 697, 704, 698, 252, 248, 698, 248, 700, 695, 702, 703,
          703, 699, 694, 694, 699, 700, 696, 691, 692, 696, 692, 697, 252, 698, 253, 695, 703, 689, 695, 689, 690, 691, 696, 690, 684, 685, 691, 684, 691, 690,
          689, 703, 694, 689, 694, 688, 693, 688, 700, 249, 687, 248, 686, 692, 691, 671, 666, 680, 671, 680, 679, 684, 690, 689, 683, 689, 682, 687, 682, 688,
          677, 687, 246, 676, 686, 681, 674, 685, 684, 680, 683, 679, 678, 679, 682, 675, 681, 674, 680, 673, 684, 677, 670, 671, 677, 671, 678, 671, 679, 678,
          242, 239, 670, 242, 670, 677, 667, 668, 669, 667, 669, 675, 675, 669, 676, 239, 179, 664, 239, 664, 670, 667, 674, 673, 672, 667, 673, 665, 666, 671,
          670, 665, 671, 655, 660, 663, 655, 663, 656, 457, 666, 664, 664, 666, 665, 660, 661, 662, 660, 662, 663, 658, 659, 653, 658, 653, 652, 620, 662, 619,
          655, 653, 660, 661, 659, 619, 658, 617, 618, 658, 618, 659, 1565, 1538, 616, 1565, 616, 657, 658, 652, 657, 654, 655, 656, 654, 656, 650, 656, 651,
          650, 650, 649, 654, 50, 51, 657, 50, 657, 652, 649, 646, 653, 647, 649, 650, 647, 650, 648, 50, 1562, 51, 635, 640, 641, 635, 641, 636, 647, 646, 649,
          645, 49, 50, 645, 642, 49, 641, 640, 644, 638, 633, 643, 432, 635, 636, 432, 636, 439, 635, 634, 640, 638, 438, 633, 633, 632, 637, 632, 1416, 48,
          637, 632, 48, 1416, 632, 435, 1416, 435, 42, 634, 635, 430, 632, 436, 435, 627, 630, 631, 627, 631, 629, 621, 620, 629, 609, 231, 223, 609, 223, 613,
          629, 628, 627, 620, 619, 626, 626, 618, 624, 626, 624, 625, 624, 618, 617, 625, 622, 623, 622, 624, 616, 47, 616, 1538, 614, 615, 612, 614, 612, 611,
          608, 611, 612, 608, 612, 610, 607, 609, 611, 607, 611, 608, 230, 231, 609, 230, 609, 229, 604, 225, 228, 604, 228, 605, 607, 608, 606, 607, 606, 229,
          229, 605, 228, 603, 45, 604, 603, 604, 605, 571, 602, 491, 571, 491, 499, 604, 45, 225, 492, 602, 479, 492, 491, 602, 479, 601, 600, 479, 600, 478,
          602, 571, 572, 602, 601, 479, 602, 572, 561, 595, 598, 599, 595, 599, 596, 599, 561, 556, 598, 600, 561, 398, 596, 599, 398, 599, 556, 595, 594, 469,
          595, 469, 597, 592, 591, 548, 592, 548, 590, 597, 598, 595, 418, 469, 594, 418, 467, 469, 594, 595, 417, 418, 594, 416, 587, 590, 582, 590, 548, 589,
          588, 583, 581, 588, 581, 459, 548, 591, 551, 585, 589, 584, 589, 585, 590, 576, 577, 581, 576, 581, 583, 583, 588, 587, 499, 459, 581, 579, 584, 574,
          579, 585, 584, 538, 584, 537, 586, 583, 582, 586, 585, 578, 575, 564, 578, 575, 578, 579, 580, 574, 538, 534, 580, 538, 573, 578, 564, 573, 586, 578,
          562, 571, 577, 562, 577, 576, 573, 562, 576, 573, 576, 586, 568, 569, 575, 568, 575, 574, 564, 575, 569, 559, 569, 568, 559, 568, 555, 568, 574, 567,
          573, 566, 562, 572, 571, 563, 560, 555, 568, 560, 568, 570, 526, 515, 560, 526, 560, 570, 559, 557, 565, 559, 565, 564, 570, 567, 526, 556, 563, 566,
          556, 566, 558, 564, 569, 559, 557, 558, 566, 557, 566, 565, 566, 563, 562, 399, 400, 556, 399, 556, 558, 561, 563, 556, 555, 560, 516, 516, 560, 515,
          554, 557, 553, 554, 558, 557, 553, 557, 559, 556, 400, 398, 516, 397, 401, 516, 401, 555, 401, 395, 555, 550, 547, 548, 550, 548, 551, 396, 553, 395,
          552, 541, 547, 552, 547, 550, 549, 544, 545, 549, 545, 458, 457, 456, 544, 457, 544, 549, 456, 535, 539, 456, 539, 544, 457, 664, 456, 543, 589, 547,
          589, 548, 547, 547, 541, 542, 545, 541, 546, 539, 545, 544, 542, 536, 537, 542, 537, 543, 199, 456, 173, 538, 537, 533, 538, 533, 534, 536, 542, 540,
          530, 540, 529, 195, 535, 199, 536, 532, 533, 536, 533, 537, 533, 525, 526, 533, 526, 534, 521, 536, 530, 532, 524, 525, 532, 525, 533, 531, 523, 524,
          531, 524, 532, 528, 520, 521, 528, 521, 530, 527, 519, 515, 527, 515, 526, 528, 530, 529, 520, 528, 191, 514, 519, 527, 514, 527, 524, 520, 517, 518,
          520, 518, 522, 514, 524, 523, 518, 523, 522, 522, 523, 521, 188, 184, 512, 188, 512, 517, 520, 522, 521, 513, 518, 517, 366, 367, 516, 366, 516, 515,
          188, 517, 191, 133, 368, 512, 133, 512, 184, 515, 369, 366, 369, 514, 365, 365, 514, 513, 513, 512, 368, 459, 499, 504, 459, 504, 461, 511, 470, 481,
          511, 482, 470, 481, 510, 453, 509, 507, 339, 509, 510, 507, 509, 339, 452, 509, 452, 453, 340, 506, 462, 505, 337, 339, 504, 491, 489, 488, 498, 503,
          488, 503, 502, 502, 504, 489, 503, 498, 497, 493, 501, 494, 493, 494, 496, 497, 487, 495, 495, 496, 494, 500, 501, 485, 500, 485, 434, 485, 501, 493,
          479, 478, 489, 479, 489, 492, 491, 492, 489, 502, 490, 488, 498, 484, 487, 498, 487, 497, 487, 496, 495, 496, 483, 482, 493, 482, 485, 493, 496, 482,
          485, 480, 434, 434, 480, 428, 464, 473, 474, 464, 474, 468, 484, 490, 477, 486, 484, 483, 486, 487, 484, 485, 481, 480, 484, 473, 472, 483, 472, 476,
          483, 484, 472, 475, 477, 478, 474, 477, 467, 474, 484, 477, 476, 462, 470, 472, 473, 464, 472, 464, 471, 179, 173, 456, 179, 456, 664, 463, 462, 471,
          468, 466, 464, 464, 303, 463, 463, 340, 462, 465, 307, 306, 465, 418, 307, 466, 306, 303, 466, 303, 464, 466, 465, 306, 303, 340, 463, 424, 455, 451,
          424, 451, 450, 427, 455, 424, 453, 451, 455, 454, 421, 448, 454, 448, 419, 450, 422, 424, 450, 449, 422, 449, 448, 422, 419, 448, 445, 419, 445, 441,
          447, 446, 449, 446, 445, 448, 445, 446, 442, 445, 442, 286, 441, 44, 419, 447, 444, 443, 446, 443, 442, 1419, 44, 440, 1419, 440, 43, 440, 441, 285,
          440, 285, 284, 444, 283, 288, 444, 288, 443, 443, 287, 442, 43, 440, 284, 43, 284, 38, 437, 436, 438, 437, 438, 430, 434, 433, 439, 439, 433, 432,
          430, 426, 437, 42, 435, 429, 42, 429, 1406, 426, 429, 437, 427, 433, 434, 427, 434, 428, 41, 429, 425, 41, 425, 423, 432, 433, 431, 427, 426, 431,
          426, 425, 429, 426, 427, 424, 426, 424, 422, 423, 40, 41, 1402, 40, 423, 1402, 423, 420, 426, 421, 425, 417, 412, 414, 417, 414, 416, 305, 418, 416,
          417, 415, 412, 414, 301, 305, 414, 305, 416, 406, 411, 413, 406, 413, 409, 415, 389, 384, 414, 413, 411, 413, 414, 412, 411, 297, 301, 301, 414, 411,
          410, 409, 412, 410, 412, 384, 409, 410, 408, 409, 408, 407, 413, 412, 409, 373, 405, 408, 373, 408, 381, 406, 402, 291, 406, 291, 293, 373, 381, 376,
          403, 404, 26, 403, 26, 2444, 404, 403, 405, 405, 373, 404, 402, 405, 403, 396, 390, 399, 396, 399, 553, 404, 370, 21, 25, 2442, 402, 402, 403, 25,
          289, 2443, 14, 2443, 289, 402, 394, 401, 397, 398, 400, 392, 398, 392, 389, 399, 390, 391, 399, 391, 400, 361, 388, 397, 361, 397, 367, 393, 401, 394,
          395, 393, 387, 395, 387, 396, 390, 396, 387, 385, 384, 392, 385, 392, 391, 393, 394, 386, 386, 394, 388, 387, 393, 383, 383, 393, 386, 361, 356, 382,
          361, 382, 388, 385, 391, 390, 386, 388, 382, 387, 380, 377, 387, 377, 390, 352, 349, 372, 352, 372, 379, 380, 387, 383, 379, 386, 382, 384, 378, 381,
          378, 384, 385, 380, 383, 375, 375, 383, 379, 379, 382, 352, 352, 382, 356, 378, 385, 377, 377, 380, 374, 376, 378, 23, 376, 23, 373, 375, 22, 371,
          375, 371, 380, 378, 377, 374, 2425, 24, 372, 2425, 372, 349, 127, 364, 368, 127, 368, 133, 2425, 349, 345, 370, 2421, 21, 23, 371, 2424, 366, 369,
          365, 365, 368, 364, 363, 361, 367, 363, 367, 366, 362, 363, 366, 362, 366, 365, 359, 360, 363, 359, 363, 362, 362, 365, 364, 364, 127, 124, 361, 363,
          360, 359, 351, 355, 359, 355, 360, 362, 124, 358, 356, 361, 360, 354, 351, 359, 354, 359, 362, 353, 350, 358, 353, 358, 357, 354, 362, 358, 348, 352,
          356, 348, 356, 355, 124, 123, 357, 119, 342, 353, 119, 353, 123, 348, 355, 351, 18, 343, 347, 18, 347, 346, 349, 352, 348, 347, 350, 346, 346, 350,
          342, 345, 349, 348, 344, 348, 343, 19, 2390, 344, 19, 344, 343, 342, 119, 341, 20, 345, 344, 9, 18, 342, 9, 342, 341, 19, 343, 18, 298, 336, 302, 298,
          302, 299, 341, 115, 9, 338, 340, 302, 338, 506, 340, 506, 338, 337, 337, 338, 333, 337, 283, 339, 336, 335, 338, 336, 338, 302, 330, 334, 335, 330,
          335, 331, 338, 335, 334, 338, 334, 333, 336, 295, 332, 336, 298, 295, 335, 336, 332, 275, 280, 333, 275, 333, 329, 327, 295, 296, 327, 296, 328, 326,
          321, 331, 326, 331, 332, 326, 295, 327, 331, 321, 320, 323, 329, 330, 323, 330, 324, 325, 331, 320, 275, 329, 323, 275, 323, 265, 292, 322, 328, 292,
          328, 294, 319, 324, 325, 319, 325, 314, 321, 326, 327, 318, 323, 324, 318, 324, 319, 290, 317, 322, 290, 322, 292, 323, 318, 265, 320, 321, 316, 320,
          316, 314, 327, 322, 317, 316, 321, 315, 265, 318, 312, 265, 312, 311, 321, 327, 315, 319, 312, 318, 309, 314, 316, 309, 316, 310, 311, 261, 265, 317,
          290, 2337, 315, 327, 17, 17, 327, 317, 16, 310, 315, 16, 315, 2363, 316, 315, 310, 313, 308, 312, 2362, 317, 2337, 309, 310, 16, 309, 16, 15, 2363,
          315, 17, 309, 2358, 2364, 309, 2364, 313, 15, 2358, 309, 301, 300, 304, 301, 304, 305, 2364, 13, 308, 304, 307, 305, 306, 299, 303, 303, 299, 302,
          304, 300, 299, 293, 291, 292, 293, 292, 294, 300, 297, 296, 297, 300, 301, 298, 296, 295, 298, 300, 296, 278, 287, 288, 278, 288, 283, 289, 2337, 290,
          290, 291, 289, 277, 286, 442, 277, 442, 282, 287, 278, 282, 285, 286, 277, 285, 277, 276, 39, 281, 271, 39, 271, 1234, 283, 280, 279, 274, 277, 282,
          279, 280, 275, 279, 275, 270, 274, 278, 279, 274, 279, 269, 270, 269, 279, 276, 277, 272, 276, 272, 267, 274, 273, 277, 273, 272, 277, 267, 272, 268,
          267, 268, 262, 276, 267, 271, 271, 1226, 1234, 269, 268, 273, 274, 269, 273, 268, 269, 260, 268, 260, 263, 267, 266, 271, 265, 264, 270, 264, 260,
          269, 255, 262, 263, 255, 263, 256, 268, 263, 262, 262, 37, 266, 267, 262, 266, 266, 1225, 1226, 261, 259, 264, 37, 262, 255, 37, 255, 254, 255, 256,
          11, 255, 11, 2323, 37, 254, 1222, 259, 257, 260, 12, 258, 257, 259, 12, 257, 254, 255, 2323, 254, 2323, 10, 245, 247, 251, 245, 251, 222, 248, 252,
          250, 250, 252, 223, 248, 250, 246, 248, 246, 249, 250, 221, 222, 210, 240, 247, 210, 247, 245, 247, 246, 250, 245, 215, 208, 244, 246, 243, 243, 247,
          240, 232, 233, 241, 232, 241, 240, 245, 208, 210, 242, 677, 244, 241, 243, 240, 205, 202, 236, 205, 236, 210, 240, 210, 236, 235, 178, 179, 235, 179,
          239, 238, 234, 235, 238, 235, 237, 175, 176, 234, 175, 234, 233, 232, 236, 174, 234, 178, 235, 224, 227, 228, 224, 228, 225, 233, 232, 175, 219, 231,
          230, 230, 229, 227, 219, 230, 227, 229, 228, 227, 226, 218, 227, 226, 227, 224, 35, 216, 226, 35, 226, 36, 1067, 224, 225, 1067, 225, 1068, 226, 216,
          217, 226, 217, 218, 36, 224, 1067, 222, 220, 215, 221, 219, 220, 214, 220, 217, 217, 219, 218, 216, 211, 213, 216, 213, 217, 212, 208, 215, 212, 215,
          214, 211, 216, 35, 209, 212, 214, 209, 214, 213, 150, 154, 206, 150, 206, 33, 209, 213, 211, 211, 34, 1050, 211, 1050, 33, 210, 208, 205, 207, 209,
          203, 203, 209, 206, 205, 208, 204, 204, 208, 207, 199, 198, 193, 199, 193, 195, 205, 204, 201, 204, 203, 200, 200, 203, 154, 201, 200, 153, 199, 173,
          198, 198, 171, 197, 171, 198, 172, 164, 192, 197, 164, 197, 168, 193, 198, 194, 194, 198, 197, 193, 190, 191, 193, 191, 196, 193, 192, 189, 193, 189,
          190, 193, 196, 195, 192, 193, 194, 160, 185, 192, 160, 192, 164, 189, 192, 185, 190, 189, 186, 190, 186, 187, 188, 191, 187, 183, 184, 188, 183, 188,
          187, 186, 189, 181, 186, 182, 183, 186, 183, 187, 130, 180, 185, 130, 185, 160, 181, 185, 180, 132, 133, 184, 132, 184, 183, 131, 132, 183, 131, 183,
          182, 180, 131, 182, 180, 182, 181, 170, 168, 177, 170, 177, 176, 130, 156, 107, 173, 179, 172, 177, 172, 178, 169, 170, 176, 169, 176, 175, 155, 160,
          164, 155, 164, 163, 169, 175, 174, 174, 202, 152, 202, 149, 152, 168, 170, 167, 167, 170, 169, 166, 169, 152, 166, 152, 147, 162, 165, 166, 162, 166,
          147, 109, 110, 158, 109, 158, 157, 163, 161, 159, 162, 147, 157, 159, 161, 158, 161, 162, 158, 158, 162, 157, 160, 155, 156, 155, 159, 111, 159, 158,
          111, 86, 109, 157, 86, 157, 141, 105, 107, 156, 105, 156, 155, 142, 144, 148, 142, 148, 31, 155, 111, 105, 201, 153, 149, 152, 149, 140, 146, 153,
          151, 148, 154, 150, 145, 151, 148, 31, 150, 32, 144, 138, 143, 144, 143, 145, 143, 146, 145, 136, 86, 141, 136, 141, 140, 142, 31, 990, 139, 143, 138,
          138, 142, 137, 135, 85, 136, 135, 136, 140, 986, 81, 137, 986, 137, 990, 83, 139, 134, 134, 138, 81, 138, 137, 81, 132, 126, 127, 132, 127, 133, 86,
          136, 85, 84, 135, 83, 83, 134, 82, 134, 81, 82, 81, 986, 934, 129, 126, 132, 129, 132, 131, 180, 128, 129, 180, 129, 131, 130, 125, 128, 130, 128,
          180, 128, 120, 121, 128, 121, 129, 130, 107, 108, 122, 123, 127, 122, 127, 126, 120, 128, 125, 122, 118, 119, 122, 119, 123, 122, 126, 121, 100, 125,
          108, 120, 112, 113, 120, 113, 121, 118, 122, 121, 118, 121, 113, 118, 114, 115, 118, 115, 119, 116, 6, 7, 116, 7, 117, 93, 5, 6, 93, 6, 116, 1886, 9,
          115, 1886, 115, 114, 8, 114, 113, 8, 113, 112, 1886, 114, 8, 104, 106, 110, 104, 110, 109, 8, 112, 1885, 1885, 112, 7, 105, 111, 106, 111, 110, 106,
          80, 97, 101, 80, 101, 104, 80, 109, 86, 103, 108, 107, 103, 107, 105, 98, 106, 104, 100, 108, 103, 103, 105, 102, 102, 105, 106, 102, 106, 98, 102,
          96, 99, 102, 99, 103, 95, 90, 91, 95, 91, 96, 97, 74, 69, 92, 100, 99, 92, 99, 96, 95, 98, 94, 94, 97, 89, 97, 69, 89, 93, 92, 88, 87, 88, 92, 87, 92,
          91, 90, 95, 94, 90, 94, 89, 5, 93, 88, 61, 87, 90, 61, 90, 89, 91, 90, 87, 84, 78, 79, 84, 79, 85, 5, 88, 1866, 88, 87, 1866, 3, 87, 61, 79, 86, 85,
          83, 77, 78, 83, 78, 84, 76, 77, 83, 76, 83, 82, 30, 76, 82, 30, 82, 81, 73, 72, 78, 73, 78, 77, 81, 934, 30, 76, 30, 75, 74, 80, 79, 72, 79, 78, 71,
          73, 77, 71, 77, 76, 68, 69, 74, 68, 74, 72, 76, 75, 71, 28, 75, 29, 62, 66, 71, 62, 71, 70, 72, 73, 67, 73, 71, 67, 71, 28, 70, 67, 71, 66, 65, 61,
          89, 65, 89, 69, 63, 64, 68, 63, 68, 67, 69, 68, 65, 59, 63, 67, 59, 67, 66, 63, 2, 60, 63, 60, 64, 62, 27, 921, 60, 65, 64, 0, 58, 62, 0, 62, 921, 65,
          1850, 1851, 65, 1851, 61, 58, 1847, 1, 58, 1, 59, 1850, 65, 60, 2, 59, 1, 1625, 1611, 1612, 1625, 1612, 1627, 1846, 58, 0, 1617, 1607, 1625, 1617,
          1625, 1626, 1626, 1618, 1617, 1624, 1605, 1607, 1624, 1607, 1616, 1611, 1625, 1607, 1607, 1617, 1616, 1586, 1584, 1602, 1586, 1602, 1624, 1614, 1586,
          1624, 1605, 1624, 1602, 1621, 1623, 57, 1621, 57, 46, 1626, 1622, 1623, 1626, 1623, 1620, 56, 57, 1623, 56, 1623, 1622, 1546, 1545, 1621, 1543, 1619,
          1620, 1543, 1620, 1621, 1615, 1616, 1617, 1615, 1617, 1618, 1620, 1619, 1618, 1618, 1619, 1615, 1587, 1586, 1614, 1587, 1614, 1615, 1615, 1541, 1532,
          1610, 1594, 1597, 1610, 1597, 1598, 1516, 1515, 1587, 1613, 55, 1612, 1600, 1613, 1598, 1598, 1611, 1610, 1609, 1608, 1610, 1609, 1610, 1611, 1607,
          1606, 1609, 1607, 1609, 1611, 1605, 1604, 1606, 1605, 1606, 1607, 1608, 1606, 1603, 1591, 1608, 1603, 1602, 1583, 1604, 1602, 1604, 1605, 1606, 1604,
          1603, 1599, 53, 54, 1599, 54, 1600, 1604, 1583, 1601, 1583, 1602, 1584, 1601, 1582, 1580, 54, 1613, 1600, 1599, 1523, 52, 1599, 52, 53, 1595, 1066,
          1523, 1595, 1523, 1599, 45, 52, 1523, 1592, 1595, 1596, 1592, 1596, 1593, 1596, 1597, 1594, 1596, 1594, 1593, 1589, 1588, 1592, 1589, 1592, 1593,
          1595, 1592, 1073, 1593, 1594, 1591, 1071, 1072, 1590, 1071, 1590, 1588, 1590, 1592, 1588, 1585, 1573, 1586, 1585, 1586, 1587, 1588, 1589, 1576, 1071,
          1588, 1070, 1586, 1573, 1579, 1584, 1586, 1579, 1513, 1573, 1585, 1513, 1585, 1514, 1578, 1583, 1584, 1578, 1584, 1579, 1573, 1513, 1569, 1578, 1581,
          1582, 1578, 1582, 1583, 1580, 1577, 1571, 1580, 1571, 1575, 1580, 1581, 1577, 1581, 1572, 1577, 1572, 1578, 1579, 1572, 1579, 1573, 1570, 1574, 1575,
          1570, 1575, 1468, 1572, 1567, 1577, 1567, 1571, 1577, 1576, 1575, 1574, 1070, 1576, 1574, 1070, 1574, 1069, 1570, 1467, 1036, 1570, 1036, 1574, 1569,
          1568, 1572, 1569, 1572, 1573, 1464, 1568, 1569, 1464, 1569, 1460, 1572, 1568, 1567, 1567, 1568, 1464, 1567, 1464, 1463, 1566, 1567, 1463, 1566, 1463,
          1466, 1531, 1539, 1565, 1531, 1565, 1564, 1564, 1565, 51, 1564, 51, 1562, 1525, 1526, 1560, 1525, 1560, 1556, 1564, 1563, 1531, 50, 49, 1562, 1562,
          1561, 1563, 1561, 1560, 1563, 1530, 1563, 1526, 1412, 1548, 1414, 1412, 1414, 1413, 49, 1554, 1562, 1558, 1557, 1560, 1556, 1555, 1559, 1524, 1559,
          1522, 49, 48, 1554, 1554, 1553, 1561, 1558, 1561, 1552, 1556, 1557, 1555, 1549, 1414, 1553, 1557, 1552, 1551, 1548, 1547, 1551, 1416, 1415, 1549,
          1383, 1518, 1547, 1383, 1547, 1411, 1545, 1546, 46, 1545, 46, 47, 1541, 1543, 1536, 1541, 1536, 1535, 1545, 1538, 1544, 1533, 1532, 1541, 1533, 1541,
          1542, 1619, 1543, 1541, 1535, 1534, 1542, 1541, 1535, 1542, 1512, 1516, 1540, 1512, 1540, 1532, 1537, 1544, 1538, 1537, 1538, 1539, 1530, 1529, 1536,
          1530, 1536, 1537, 1531, 1530, 1537, 1509, 1512, 1532, 1509, 1532, 1527, 1529, 1528, 1534, 1535, 1529, 1534, 1528, 1524, 1534, 1533, 1534, 1527, 1528,
          1530, 1526, 1528, 1526, 1525, 1520, 1479, 1488, 1520, 1488, 1521, 1529, 1530, 1528, 1524, 1502, 1527, 1524, 1522, 1502, 1522, 1488, 1502, 1068, 45,
          1523, 1068, 1523, 1066, 1522, 1521, 1488, 1519, 1520, 1517, 1519, 1517, 1380, 1517, 1518, 1382, 1517, 1382, 1381, 1479, 1520, 1519, 1380, 1473, 1519,
          1518, 1383, 1382, 1448, 1453, 1503, 1448, 1503, 1490, 1515, 1508, 1506, 1585, 1515, 1514, 1514, 1506, 1511, 1513, 1514, 1510, 1513, 1510, 1460, 1506,
          1508, 1499, 1506, 1493, 1511, 1511, 1493, 1505, 1510, 1511, 1504, 1460, 1510, 1504, 1501, 1500, 1507, 1508, 1501, 1507, 1505, 1493, 1498, 1504, 1505,
          1503, 1453, 1504, 1503, 1503, 1498, 1490, 1494, 1499, 1500, 1494, 1500, 1485, 1502, 1488, 1497, 1497, 1496, 1495, 1496, 1487, 1495, 1495, 1485, 1500,
          1482, 1492, 1493, 1482, 1493, 1494, 1493, 1491, 1498, 1498, 1491, 1490, 1490, 1481, 1448, 1448, 1481, 1441, 1488, 1479, 1496, 1497, 1488, 1496, 1495,
          1487, 1486, 1494, 1485, 1484, 1483, 1484, 1477, 1483, 1477, 1471, 1490, 1491, 1489, 1489, 1480, 1481, 1481, 1474, 1442, 1441, 1481, 1442, 1442, 1474,
          1430, 1486, 1487, 1519, 1485, 1486, 1477, 1480, 1489, 1475, 1480, 1475, 1433, 1483, 1471, 1476, 1482, 1476, 1475, 1431, 1428, 1430, 1431, 1430, 1474,
          1480, 1433, 1432, 1480, 1432, 1474, 1477, 1478, 1472, 1471, 1470, 1476, 1476, 1470, 1469, 1465, 1570, 1468, 1465, 1468, 1466, 1471, 1472, 1470, 1470,
          1335, 1334, 1469, 1470, 1334, 1469, 1322, 1333, 1433, 1333, 1316, 1036, 1467, 1033, 1461, 1467, 1570, 1461, 1570, 1465, 1457, 1462, 1463, 1457, 1463,
          1458, 1031, 1467, 1461, 1463, 1462, 1466, 1459, 1458, 1464, 1031, 1461, 1030, 1452, 1453, 1448, 1452, 1448, 1447, 1462, 1457, 1455, 1454, 1462, 1455,
          1458, 1459, 1452, 1456, 1453, 1452, 1458, 1452, 1450, 1457, 1450, 1455, 1445, 1449, 1455, 1450, 1452, 1451, 1450, 1451, 1446, 1452, 1447, 1451, 1022,
          1449, 1443, 1022, 1443, 1019, 1450, 1445, 1455, 1451, 1440, 1446, 1444, 1450, 1446, 1445, 1443, 1449, 1440, 1441, 1430, 1440, 1430, 1429, 1440, 1439,
          1446, 1439, 1444, 1446, 1445, 1444, 1443, 1438, 1437, 1444, 1437, 1435, 1443, 1439, 1440, 1429, 1439, 1429, 1438, 1007, 1009, 1435, 1007, 1435, 1434,
          1014, 1435, 1009, 1438, 1436, 1437, 1436, 1424, 1437, 1424, 1435, 1437, 1427, 1425, 1436, 1427, 1436, 1429, 962, 1003, 1434, 962, 1434, 1422, 1436,
          1425, 1424, 1424, 1423, 1435, 1434, 1003, 1007, 1321, 1432, 1433, 1321, 1433, 1320, 1319, 1431, 1432, 1319, 1432, 1314, 1321, 1314, 1432, 1429, 1430,
          1428, 1429, 1428, 1427, 1431, 1319, 1281, 1281, 1421, 1427, 1281, 1427, 1426, 1428, 1426, 1427, 1423, 1424, 1279, 1423, 1279, 1422, 1420, 1427, 1421,
          1279, 1425, 1420, 1421, 1281, 1278, 1421, 1278, 1280, 1389, 1419, 1418, 1389, 1418, 1417, 1280, 1279, 1420, 1402, 44, 1419, 43, 1418, 1419, 1409,
          1410, 1400, 1409, 1400, 1404, 1385, 1417, 1239, 1385, 1239, 1213, 1410, 1409, 1415, 1414, 1415, 1413, 1413, 1407, 1408, 41, 40, 1406, 1406, 1405,
          1410, 1405, 1400, 1410, 1403, 1407, 1413, 1403, 1413, 1404, 1376, 1384, 1370, 1376, 1370, 1363, 1403, 1370, 1407, 1400, 1405, 1401, 1400, 1401, 1399,
          40, 1401, 1405, 1406, 40, 1405, 1370, 1403, 1397, 1370, 1397, 1364, 1400, 1399, 1404, 1403, 1398, 1397, 1397, 1398, 1395, 1397, 1395, 1391, 1394,
          1396, 1389, 1394, 1389, 1388, 1391, 1357, 1397, 1364, 1397, 1357, 1402, 1419, 1396, 1419, 1389, 1396, 1395, 1396, 1394, 1395, 1394, 1393, 1386, 1392,
          1393, 1386, 1393, 1387, 1395, 1392, 1391, 1391, 1390, 1357, 1390, 1347, 1357, 1388, 1387, 1393, 1394, 1388, 1393, 1347, 1390, 1386, 1347, 1386, 1338,
          1391, 1392, 1390, 1386, 1387, 1385, 1386, 1385, 1213, 1381, 1382, 1376, 1381, 1376, 1375, 1213, 1339, 1386, 1213, 1192, 1339, 1379, 1380, 1374, 1379,
          1374, 1367, 1373, 1378, 1473, 1373, 1473, 1379, 1375, 1376, 1363, 1375, 1363, 1369, 1332, 1378, 1377, 1377, 1371, 1332, 1374, 1375, 1369, 1374, 1369,
          1368, 1372, 1371, 1377, 1372, 1377, 1373, 1307, 1318, 1371, 1307, 1371, 1331, 1372, 1365, 1371, 1366, 1367, 1361, 1366, 1361, 1360, 1363, 1370, 1362,
          1363, 1362, 1369, 1365, 1366, 1360, 1365, 1360, 1359, 1353, 1331, 1371, 1353, 1371, 1365, 1372, 1366, 1365, 1361, 1368, 1355, 1361, 1355, 1354, 1358,
          1360, 1354, 1358, 1354, 1349, 1355, 1356, 1352, 1355, 1352, 1351, 1349, 1348, 1358, 1358, 1348, 1330, 1358, 1330, 1353, 1353, 1329, 1307, 1331, 1353,
          1307, 1347, 1346, 1357, 1356, 1357, 1352, 1344, 1351, 1352, 1344, 1352, 1346, 1351, 1350, 1354, 1350, 1351, 1343, 1350, 1343, 1342, 1344, 1343, 1351,
          1340, 1348, 1349, 1340, 1349, 1341, 1341, 1325, 1340, 1345, 1346, 1347, 1345, 1347, 1338, 1330, 1348, 1327, 1338, 1337, 1345, 1343, 1344, 1337, 1343,
          1337, 1336, 1327, 1340, 1325, 1327, 1325, 1163, 1337, 1338, 1191, 1337, 1191, 1189, 1336, 1337, 1189, 1336, 1189, 1184, 1306, 1307, 1329, 1306, 1329,
          1299, 1184, 1183, 1336, 1336, 1183, 1188, 1178, 1161, 1325, 1332, 1318, 1335, 1335, 1318, 1317, 1328, 1329, 1330, 1328, 1330, 1327, 1326, 1299, 1328,
          1326, 1328, 1323, 1323, 1324, 1160, 1323, 1160, 1159, 1299, 1326, 1289, 1327, 1324, 1328, 1328, 1324, 1323, 1327, 1163, 1324, 1162, 1284, 1326, 1162,
          1326, 1159, 1275, 1278, 1319, 1275, 1319, 1313, 1284, 1162, 1132, 1322, 1317, 1315, 1322, 1315, 1316, 1320, 1311, 1314, 1314, 1313, 1319, 1315, 1317,
          1318, 1315, 1318, 1305, 1318, 1307, 1305, 1309, 1308, 1313, 1309, 1313, 1310, 1320, 1316, 1311, 1314, 1311, 1310, 1314, 1310, 1313, 1313, 1308, 1270,
          1300, 1308, 1309, 1300, 1309, 1301, 1262, 1270, 1308, 1262, 1308, 1300, 1298, 1305, 1306, 1298, 1306, 1299, 1305, 1307, 1306, 1295, 1301, 1309, 1295,
          1309, 1302, 1258, 1262, 1300, 1258, 1300, 1294, 1300, 1301, 1294, 1293, 1297, 1298, 1293, 1298, 1288, 1289, 1288, 1298, 1295, 1296, 1293, 1295, 1293,
          1292, 1290, 1291, 1295, 1290, 1295, 1292, 1251, 1258, 1294, 1251, 1294, 1282, 1291, 1285, 1294, 1294, 1285, 1282, 1288, 1289, 1284, 1288, 1284, 1140,
          1288, 1287, 1293, 1292, 1286, 1283, 1292, 1283, 1290, 1290, 1135, 1285, 1286, 1287, 1140, 1286, 1140, 1138, 1140, 1284, 1132, 1140, 1132, 1139, 1286,
          1138, 1137, 1279, 1280, 1274, 1279, 1274, 1277, 1135, 1134, 1282, 1282, 1134, 1133, 1244, 1133, 1097, 1276, 958, 962, 1280, 1278, 1275, 1280, 1275,
          1271, 1277, 1272, 1279, 958, 1276, 1266, 958, 1266, 954, 1272, 1266, 1276, 1272, 1273, 1268, 1272, 1268, 1267, 947, 954, 1266, 947, 1266, 1263, 1272,
          1267, 1266, 1274, 1265, 1269, 1273, 1264, 1268, 1265, 1264, 1269, 1264, 1255, 1268, 1257, 1261, 1262, 1257, 1262, 1258, 1256, 1264, 1260, 1255, 1259,
          1263, 940, 947, 1259, 940, 1259, 1252, 1257, 1256, 1260, 1259, 1248, 1252, 1255, 1256, 1253, 1255, 1253, 1248, 1258, 1251, 1257, 1254, 1253, 1256,
          1247, 1254, 1257, 1247, 1257, 1243, 1248, 1253, 1250, 1248, 1250, 1249, 1254, 1247, 1250, 1248, 1249, 1246, 1248, 1246, 1245, 1245, 937, 1252, 1251,
          1244, 1243, 1243, 1096, 1102, 1243, 1102, 1247, 1101, 1246, 1250, 1101, 1250, 1102, 937, 1245, 1100, 937, 1100, 887, 1246, 1101, 1100, 1243, 1244,
          1097, 1243, 1097, 1096, 1241, 1242, 1238, 1241, 1238, 1232, 38, 1238, 1242, 1240, 1241, 1232, 1240, 1232, 1237, 1236, 1239, 1240, 1236, 1240, 1237,
          1235, 1237, 1229, 1235, 1229, 1227, 1236, 1231, 1239, 1213, 1239, 1192, 1231, 1186, 1192, 38, 39, 1238, 1234, 1233, 1238, 1238, 1233, 1232, 1232,
          1229, 1237, 1233, 1234, 1226, 1233, 1226, 1230, 1236, 1237, 1235, 1227, 1231, 1235, 1231, 1210, 1186, 1229, 1233, 1230, 1229, 1230, 1228, 1219, 1224,
          1228, 1219, 1228, 1220, 1232, 1233, 1229, 1226, 1223, 1230, 1230, 1223, 1228, 1227, 1228, 1224, 1224, 1207, 1212, 1227, 1224, 1212, 37, 1221, 1225,
          1225, 1221, 1223, 1223, 1220, 1228, 1207, 1224, 1218, 1207, 1218, 1203, 1219, 1218, 1224, 1215, 1221, 1222, 1215, 1222, 1216, 1223, 1221, 1220, 1218,
          1217, 1203, 1203, 1217, 1197, 1220, 1221, 1215, 1220, 1215, 1214, 3272, 1215, 1216, 3272, 1216, 1700, 1214, 860, 1219, 1219, 1217, 1218, 860, 859,
          1217, 1217, 859, 1194, 1214, 1215, 3272, 1214, 3272, 861, 1185, 1186, 1210, 1185, 1210, 1209, 1190, 1185, 1209, 1190, 1209, 1208, 1209, 1211, 1207,
          1209, 1207, 1206, 1190, 1208, 1182, 1212, 1211, 1210, 1208, 1181, 1182, 1206, 1207, 1203, 1206, 1203, 1202, 1210, 1211, 1209, 1204, 1205, 1201, 1204,
          1201, 1200, 1206, 1202, 1201, 1201, 1202, 1197, 1201, 1197, 1196, 1204, 1200, 1199, 1200, 1201, 1196, 1200, 1196, 1195, 857, 1196, 1197, 857, 1197,
          1194, 1199, 1200, 1195, 1198, 1167, 1171, 3252, 1167, 1193, 3252, 1193, 855, 856, 1193, 1195, 859, 858, 1194, 857, 3253, 856, 856, 855, 1193, 854,
          1167, 3252, 854, 3252, 3222, 1191, 1192, 1186, 1191, 1186, 1185, 1151, 1157, 1178, 1151, 1178, 1174, 1187, 1179, 1178, 1182, 1181, 1184, 1183, 1180,
          1179, 1180, 1177, 1176, 1176, 1175, 1180, 1175, 1174, 1179, 1173, 1175, 1176, 1173, 1176, 1177, 1170, 1172, 1173, 1170, 1173, 1171, 1174, 1172, 1169,
          1174, 1169, 1168, 1174, 1168, 1151, 853, 1169, 1170, 853, 1170, 1166, 1170, 1169, 1172, 1164, 1168, 1169, 1164, 1169, 1165, 1169, 853, 1165, 1142,
          1148, 1168, 1142, 1168, 1164, 1166, 1171, 1167, 1166, 1167, 854, 3207, 1164, 1165, 3207, 1165, 3220, 854, 3221, 1166, 1166, 3221, 853, 853, 3220,
          1165, 1132, 1158, 1155, 1132, 1155, 1124, 1160, 1156, 1159, 1159, 1158, 1162, 1162, 1158, 1132, 1161, 1157, 1160, 1160, 1153, 1156, 1156, 1153, 1158,
          1159, 1156, 1158, 1158, 1153, 1155, 1153, 1154, 1150, 1153, 1150, 1146, 1151, 1154, 1157, 1155, 1152, 1124, 1143, 1149, 1152, 1143, 1152, 1146, 1146,
          1152, 1153, 1150, 1148, 1147, 1141, 1144, 1145, 1141, 1145, 852, 1149, 1143, 1118, 1142, 1145, 1148, 1147, 1145, 1144, 1146, 1144, 1143, 1145, 1142,
          852, 849, 1111, 1143, 849, 1143, 850, 1141, 850, 1143, 1128, 1138, 1139, 1128, 1139, 1129, 1142, 3207, 852, 1141, 851, 850, 1130, 1129, 1139, 1137,
          1138, 1128, 1137, 1128, 1131, 1134, 1135, 1136, 1134, 1136, 1131, 1137, 1131, 1136, 1134, 1131, 1127, 1134, 1127, 1126, 1133, 1125, 1097, 1132, 1124,
          1130, 1128, 1129, 1122, 1128, 1122, 1123, 1125, 1126, 1120, 1125, 1120, 1119, 1127, 1123, 1121, 1127, 1121, 1126, 1109, 1115, 1116, 1109, 1116, 1107,
          1125, 1119, 1092, 1149, 1118, 1124, 1124, 1118, 1122, 1117, 1116, 1123, 1123, 1116, 1115, 1120, 1112, 1119, 1118, 1110, 1122, 1122, 1110, 1117, 1120,
          1121, 1114, 1119, 1112, 1088, 1118, 1111, 1110, 1110, 1107, 1117, 1104, 1113, 1114, 1104, 1114, 1105, 1109, 1105, 1114, 1108, 1110, 1111, 1108, 1111,
          849, 1113, 1104, 1083, 1107, 1108, 3174, 1107, 3174, 848, 1110, 1108, 1107, 1109, 1106, 1105, 1083, 1103, 846, 849, 3174, 1108, 3182, 1103, 1104,
          3182, 1104, 3177, 1106, 848, 847, 1105, 1106, 847, 1101, 1102, 1099, 1101, 1099, 1098, 3182, 3175, 1103, 1103, 3175, 846, 937, 887, 890, 1096, 1097,
          1092, 1096, 1092, 1091, 1100, 1098, 1095, 1098, 1090, 1095, 1095, 882, 887, 875, 1089, 1084, 875, 1084, 871, 1099, 1091, 1094, 1090, 1089, 1095, 1095,
          1089, 1093, 1093, 878, 882, 1091, 1087, 1094, 1094, 1087, 1090, 1093, 1089, 875, 1091, 1088, 1087, 1087, 1085, 1090, 1080, 1089, 1085, 1080, 1084,
          1089, 1086, 1087, 1088, 1086, 1088, 1082, 1085, 1086, 1081, 1085, 1081, 1076, 1084, 1078, 871, 871, 1078, 864, 1088, 1083, 1082, 1077, 1082, 1083,
          1077, 1083, 846, 1074, 1079, 1084, 1078, 1079, 845, 1078, 845, 3143, 1081, 1077, 1076, 1076, 1075, 1080, 845, 1079, 1074, 2609, 864, 1078, 2609, 1078,
          3143, 3140, 1076, 1077, 3140, 1077, 3141, 846, 3141, 1077, 3137, 1075, 1076, 3137, 1076, 3139, 1076, 3140, 3139, 1074, 1075, 3137, 1074, 3137, 845,
          1056, 35, 36, 1056, 36, 1064, 1066, 1073, 1063, 1063, 1073, 1061, 1072, 1071, 1058, 1071, 1070, 1069, 1037, 1071, 1069, 1036, 1035, 1069, 1065, 1067,
          1068, 1065, 1068, 1066, 1063, 1060, 1065, 1063, 1065, 1066, 1067, 1065, 1064, 1060, 1062, 1064, 1060, 1064, 1065, 1051, 1055, 1062, 1051, 1062, 1059,
          1055, 1064, 1062, 1060, 1063, 1061, 1072, 1058, 1060, 1072, 1060, 1061, 1057, 1054, 1051, 1057, 1051, 1059, 1060, 1058, 1059, 1029, 1054, 1057, 1029,
          1057, 1034, 1058, 1037, 1057, 1053, 34, 35, 1053, 35, 1056, 1049, 1050, 1053, 1049, 1053, 1052, 1053, 1056, 1055, 1052, 1055, 1051, 34, 1053, 1050,
          1051, 1048, 1049, 1051, 1049, 1052, 1048, 1046, 1047, 1048, 1047, 1049, 1048, 1051, 1026, 1050, 1049, 1047, 1026, 1018, 1044, 1026, 1044, 1048, 1018,
          1001, 1038, 1018, 1038, 1044, 1042, 1047, 1046, 1042, 1046, 1044, 33, 1045, 1041, 1040, 1045, 1043, 1002, 1000, 1040, 1002, 1040, 1039, 1039, 1043,
          1042, 1041, 1040, 1000, 1038, 998, 1002, 1038, 1002, 1039, 1033, 1031, 1032, 1033, 1032, 1035, 998, 1038, 1001, 1037, 1035, 1034, 1034, 1035, 1032,
          1034, 1032, 1025, 1028, 1025, 1032, 1028, 1032, 1031, 1020, 1023, 1024, 1020, 1024, 1021, 1027, 1031, 1030, 1025, 1028, 1016, 1016, 1028, 1023, 1024,
          1030, 1022, 1017, 1026, 1025, 1024, 1022, 1021, 1020, 1021, 1013, 1020, 1013, 1010, 1015, 1023, 1020, 1013, 1021, 1019, 1012, 982, 1017, 1012, 1017,
          1016, 1014, 1013, 1019, 1010, 1006, 1012, 1010, 1012, 1015, 1016, 1015, 1012, 1008, 1013, 1014, 1008, 1014, 1009, 1007, 1003, 1005, 1007, 1005, 1008,
          1011, 1013, 1008, 1011, 1008, 1004, 981, 1010, 1004, 982, 978, 979, 982, 979, 1017, 961, 1004, 1005, 961, 1005, 1003, 976, 1006, 981, 979, 974, 997,
          979, 997, 998, 980, 1004, 961, 962, 960, 1003, 1000, 1002, 999, 999, 1002, 998, 32, 1000, 996, 995, 999, 998, 993, 31, 32, 993, 32, 996, 989, 990, 31,
          989, 31, 993, 996, 999, 992, 997, 974, 994, 991, 995, 994, 969, 983, 984, 969, 984, 991, 993, 992, 988, 985, 992, 987, 933, 986, 990, 933, 990, 989,
          983, 969, 966, 932, 933, 989, 932, 989, 988, 966, 913, 930, 966, 930, 983, 932, 988, 985, 931, 987, 984, 930, 984, 983, 961, 973, 975, 961, 975, 980,
          978, 982, 977, 976, 981, 975, 975, 981, 980, 976, 972, 978, 976, 978, 977, 974, 979, 978, 912, 913, 966, 912, 966, 965, 970, 975, 973, 971, 976, 975,
          973, 956, 951, 969, 972, 968, 967, 970, 951, 969, 968, 966, 964, 971, 970, 964, 970, 967, 966, 968, 965, 968, 964, 965, 963, 911, 965, 963, 965, 964,
          958, 955, 957, 958, 957, 960, 912, 911, 906, 963, 938, 910, 960, 959, 961, 959, 960, 957, 959, 957, 956, 952, 956, 957, 952, 957, 955, 954, 955, 958,
          954, 949, 953, 954, 953, 955, 951, 956, 952, 948, 952, 953, 948, 953, 949, 950, 942, 943, 950, 943, 951, 950, 952, 948, 948, 945, 942, 948, 942, 950,
          948, 949, 946, 948, 946, 945, 946, 949, 944, 939, 945, 946, 939, 946, 944, 941, 892, 938, 941, 938, 942, 941, 945, 939, 938, 943, 942, 939, 935, 892,
          939, 892, 941, 891, 936, 937, 891, 937, 890, 940, 937, 936, 889, 938, 892, 888, 935, 936, 888, 936, 891, 927, 929, 933, 927, 933, 932, 934, 933, 929,
          909, 925, 930, 909, 930, 913, 926, 932, 931, 926, 931, 930, 928, 28, 29, 928, 29, 929, 924, 27, 28, 924, 28, 928, 928, 929, 927, 923, 920, 921, 923,
          921, 924, 928, 927, 923, 923, 927, 926, 901, 925, 903, 27, 924, 921, 898, 914, 915, 898, 915, 917, 918, 923, 922, 917, 922, 901, 921, 920, 916, 917,
          901, 898, 916, 920, 919, 915, 919, 918, 915, 918, 917, 919, 2642, 844, 919, 844, 916, 2628, 843, 914, 2628, 914, 896, 2642, 919, 915, 915, 914, 843,
          907, 908, 913, 907, 913, 912, 905, 903, 908, 905, 908, 907, 910, 938, 886, 906, 910, 904, 909, 908, 903, 902, 905, 906, 902, 906, 904, 907, 906, 905,
          881, 904, 910, 881, 910, 886, 874, 897, 904, 874, 904, 881, 902, 904, 897, 838, 862, 863, 838, 863, 2608, 902, 897, 899, 898, 901, 900, 2608, 863,
          864, 2608, 864, 2609, 838, 839, 865, 838, 865, 862, 869, 839, 840, 869, 840, 866, 839, 869, 865, 867, 868, 863, 867, 863, 862, 867, 862, 865, 867,
          865, 869, 879, 873, 877, 879, 877, 880, 866, 870, 869, 871, 864, 868, 869, 872, 867, 873, 872, 869, 870, 873, 869, 867, 876, 868, 870, 877, 873, 875,
          868, 878, 873, 879, 872, 883, 884, 876, 883, 876, 872, 881, 880, 877, 883, 872, 879, 883, 879, 885, 876, 884, 878, 891, 890, 882, 891, 882, 884, 880,
          885, 879, 881, 886, 880, 886, 889, 880, 891, 884, 888, 841, 2625, 894, 841, 894, 893, 885, 892, 888, 870, 866, 841, 870, 841, 897, 2626, 895, 894,
          842, 896, 898, 842, 898, 900, 2440, 2437, 2442, 2440, 2442, 2444, 893, 899, 897, 900, 899, 895, 2443, 2336, 14, 2441, 2440, 2444, 2439, 21, 2418,
          2437, 2434, 2442, 2438, 2440, 2441, 2438, 2441, 2435, 2434, 2443, 2442, 2404, 2433, 2435, 2404, 2435, 2408, 2439, 2418, 2414, 2437, 2440, 2436, 2332,
          2443, 2434, 2435, 2439, 2408, 2439, 2414, 2408, 2434, 2437, 2431, 2436, 2433, 2431, 2436, 2431, 2437, 2281, 2429, 2432, 2281, 2432, 2398, 2433, 2436,
          2435, 2328, 2332, 2434, 2432, 2433, 2404, 2430, 2431, 2433, 2294, 2295, 2430, 2294, 2430, 2297, 2297, 2430, 2432, 2328, 2431, 2428, 2279, 2297, 2429,
          2279, 2429, 2281, 2427, 2422, 2423, 2427, 2423, 22, 2297, 2432, 2429, 2296, 2194, 2428, 24, 2422, 2427, 2426, 24, 2425, 2425, 345, 2387, 2421, 2418,
          21, 2424, 22, 2423, 2417, 2420, 2424, 2417, 2424, 2423, 24, 2426, 2422, 2419, 2426, 2425, 2421, 2424, 2420, 2387, 2384, 2378, 2387, 2378, 2419, 2378,
          2415, 2419, 2420, 2412, 2413, 2420, 2413, 2421, 2419, 2415, 2416, 2419, 2416, 2422, 2412, 2420, 2417, 2416, 2409, 2410, 2416, 2410, 2417, 2414, 2418,
          2413, 2378, 2405, 2415, 2407, 2413, 2412, 2413, 2407, 2408, 2413, 2408, 2414, 2409, 2416, 2415, 2411, 2406, 2403, 2411, 2403, 2412, 2410, 2400, 2406,
          2410, 2406, 2411, 2409, 2399, 2400, 2409, 2400, 2410, 2402, 2406, 2401, 2402, 2401, 2396, 2403, 2406, 2402, 2397, 2398, 2407, 2397, 2407, 2403, 2401,
          2406, 2400, 2399, 2405, 2371, 2405, 2370, 2371, 2404, 2407, 2398, 2402, 2396, 2397, 2402, 2397, 2403, 2395, 2396, 2401, 2395, 2401, 2400, 2395, 2400,
          2394, 2395, 2394, 2392, 2368, 2282, 2399, 2368, 2399, 2371, 2394, 2400, 2391, 2391, 2399, 2282, 2277, 2393, 2397, 2277, 2397, 2396, 2398, 2397, 2393,
          2395, 2392, 2277, 2395, 2277, 2396, 2391, 2280, 2276, 2391, 2276, 2392, 2280, 2391, 2282, 20, 2383, 2387, 20, 2387, 345, 2375, 2376, 2382, 2375, 2382,
          2381, 19, 18, 2389, 18, 9, 2388, 2383, 2390, 2382, 2386, 2389, 2385, 2385, 2389, 2388, 2388, 1884, 2379, 2384, 2387, 2383, 2382, 2386, 2381, 2381,
          2386, 2385, 2384, 2383, 2377, 2377, 2383, 2376, 1877, 2372, 2379, 1877, 2379, 1881, 2375, 2381, 2385, 2373, 2385, 2380, 2376, 2374, 2370, 2376, 2370,
          2377, 1875, 2365, 2373, 1875, 2373, 2372, 2374, 2376, 2375, 2366, 2374, 2369, 2370, 2367, 2368, 2370, 2368, 2371, 2372, 1877, 1875, 2362, 2335, 2360,
          2362, 2360, 2363, 2367, 2370, 2366, 2245, 2369, 2365, 2243, 2368, 2367, 2242, 2367, 2366, 2245, 2365, 2244, 2244, 2365, 1871, 2363, 2361, 16, 16,
          2359, 15, 15, 2359, 2358, 2358, 2355, 2364, 2364, 2357, 13, 2357, 2325, 13, 2335, 2362, 2337, 2359, 2361, 2354, 2359, 2354, 2356, 16, 2361, 2359,
          2358, 2359, 2356, 2358, 2356, 2350, 2354, 2361, 2360, 2335, 2352, 2353, 2335, 2353, 2360, 2364, 2355, 2357, 2320, 2355, 2349, 2320, 2349, 2314, 2354,
          2351, 2356, 2350, 2345, 2355, 2355, 2345, 2349, 2321, 2355, 2320, 2330, 2348, 2352, 2330, 2352, 2331, 2352, 2334, 2331, 2352, 2348, 2343, 2352, 2343,
          2353, 2313, 2314, 2349, 2313, 2349, 2341, 2345, 2341, 2349, 2346, 2347, 2340, 2346, 2340, 2339, 2343, 2340, 2347, 2344, 2346, 2339, 2344, 2339, 2210,
          2194, 2327, 2329, 2194, 2329, 2328, 2210, 2341, 2344, 2341, 2345, 2344, 2326, 2348, 2193, 2326, 2211, 2342, 2210, 2338, 2341, 2208, 2340, 2211, 14,
          2336, 2337, 2333, 2336, 2332, 2331, 2334, 2333, 2331, 2333, 2332, 2331, 2332, 2328, 2329, 2193, 2330, 2330, 2328, 2329, 11, 258, 2324, 11, 2324, 2318,
          2194, 2192, 2327, 2193, 2189, 2326, 12, 2325, 2324, 1216, 10, 2322, 1216, 2322, 1701, 2318, 2323, 11, 2316, 2324, 2325, 2316, 2325, 2320, 2321, 2320,
          2325, 1699, 2322, 2323, 1699, 2323, 2317, 2316, 2319, 2324, 2318, 2317, 2323, 2318, 2319, 2311, 2318, 2311, 2315, 2314, 2316, 2320, 1699, 2317, 2309,
          1699, 2309, 1698, 2315, 2309, 2317, 2312, 2313, 2302, 2312, 2302, 2301, 2314, 2313, 2316, 2313, 2312, 2316, 2312, 2319, 2316, 2311, 2308, 2315, 2308,
          2310, 2315, 2309, 2306, 1698, 2306, 1696, 1698, 2309, 2310, 2304, 2309, 2304, 2307, 2308, 2311, 2305, 2308, 2304, 2310, 1694, 2306, 2307, 1694, 2307,
          2299, 2306, 1695, 1696, 2313, 2134, 2302, 2305, 2303, 2308, 2304, 2299, 2307, 2301, 2302, 2135, 2301, 2135, 2133, 2305, 2300, 2303, 2132, 2298, 2303,
          2299, 1693, 1694, 2134, 2135, 2302, 1693, 2298, 2125, 1693, 2125, 1691, 2299, 2298, 1693, 2274, 2292, 2293, 2274, 2293, 2294, 2294, 2297, 2274, 2274,
          2297, 2279, 2293, 2295, 2294, 2295, 2291, 2188, 2295, 2188, 2191, 2291, 2184, 2288, 2291, 2288, 2188, 2290, 2184, 2291, 2290, 2291, 2293, 2288, 2185,
          2188, 2178, 2179, 2184, 2178, 2184, 2286, 2287, 2290, 2292, 2287, 2292, 2289, 2289, 2265, 2260, 2284, 2287, 2260, 2178, 2285, 2283, 2178, 2283, 2173,
          2286, 2285, 2178, 2271, 2272, 2278, 2271, 2278, 2277, 2283, 2285, 2284, 2235, 2282, 2243, 2273, 2281, 2278, 2273, 2265, 2274, 2275, 2266, 2270, 2275,
          2270, 2276, 2271, 2277, 2276, 2271, 2264, 2268, 2271, 2268, 2272, 2266, 2275, 2269, 2268, 2273, 2272, 2270, 2267, 2264, 2270, 2264, 2271, 2235, 2261,
          2262, 2235, 2262, 2266, 2267, 2270, 2266, 2266, 2269, 2235, 2259, 2268, 2264, 2263, 2267, 2266, 2258, 2264, 2263, 2258, 2263, 2251, 2265, 2268, 2260,
          2260, 2268, 2259, 2259, 2264, 2258, 2266, 2257, 2255, 2266, 2255, 2263, 2261, 2228, 2257, 2261, 2257, 2262, 2257, 2266, 2262, 2258, 2251, 2256, 2258,
          2256, 2259, 2261, 2232, 2228, 2256, 2260, 2259, 2255, 2257, 2253, 2255, 2253, 2250, 2228, 2249, 2253, 2228, 2253, 2257, 2254, 2151, 2284, 2254, 2284,
          2256, 2254, 2256, 2252, 2254, 2252, 2149, 2248, 2149, 2252, 2248, 2252, 2251, 2252, 2256, 2251, 2150, 2151, 2254, 2247, 2144, 2145, 2247, 2145, 2248,
          2247, 2250, 2143, 2246, 2250, 2249, 2150, 2254, 2147, 2149, 2248, 2148, 2092, 2246, 2249, 2092, 2249, 2218, 2144, 2247, 2143, 2039, 2093, 2246, 2039,
          2246, 2092, 2238, 2241, 2245, 2238, 2245, 2244, 2143, 2246, 2078, 2240, 2367, 2242, 2242, 2245, 2241, 1871, 2237, 2238, 1871, 2238, 2244, 1824, 1823,
          2237, 1824, 2237, 1871, 2239, 2230, 2242, 2239, 2242, 2241, 2236, 2243, 2240, 2231, 2232, 2240, 2231, 2240, 2230, 2237, 1823, 1819, 1819, 1816, 2229,
          1819, 2229, 2233, 2239, 2238, 2234, 2238, 2237, 2233, 2230, 2234, 2227, 2229, 2234, 2233, 2231, 2225, 2228, 2231, 2228, 2232, 2222, 2224, 2227, 2222,
          2227, 2226, 2231, 2230, 2225, 2226, 2229, 1816, 2220, 2221, 2226, 2220, 2226, 1814, 2223, 2215, 2217, 2223, 2217, 2224, 2225, 2224, 2217, 2214, 2215,
          2223, 2214, 2223, 2222, 2219, 2212, 2214, 2219, 2214, 2221, 2222, 2221, 2214, 2219, 2220, 1811, 2219, 1811, 1810, 1785, 2212, 2219, 1785, 2219, 1810,
          2037, 2213, 2212, 2037, 2212, 2036, 2217, 2215, 2216, 2216, 2215, 2091, 2091, 2215, 2089, 2215, 2213, 2089, 2214, 2212, 2213, 2089, 2213, 2037, 2206,
          2210, 2339, 2206, 2339, 2208, 2212, 1783, 2036, 2189, 2207, 2211, 2209, 2210, 2204, 2209, 2204, 2202, 2206, 2208, 2205, 2206, 2205, 2203, 2204, 2210,
          2206, 2209, 2202, 2131, 2186, 2205, 2207, 2205, 2186, 2180, 2205, 2180, 2199, 2205, 2208, 2207, 2131, 2202, 2129, 2201, 2202, 2204, 2201, 2204, 2203,
          2195, 2198, 2200, 2195, 2200, 2199, 2201, 2123, 2202, 2200, 2198, 2201, 2123, 2197, 2122, 2197, 2119, 2122, 2199, 2175, 2167, 2165, 2195, 2199, 2165,
          2199, 2167, 2196, 2197, 2198, 2196, 2198, 2195, 2112, 2119, 2197, 2112, 2197, 2196, 2195, 2112, 2196, 2158, 2112, 2195, 2158, 2195, 2165, 2191, 2188,
          2190, 2191, 2190, 2192, 2112, 2158, 2101, 2190, 2193, 2192, 2187, 2190, 2185, 2187, 2185, 2183, 2186, 2187, 2182, 2186, 2182, 2180, 2185, 2190, 2188,
          2183, 2182, 2187, 2184, 2179, 2177, 2184, 2177, 2185, 2181, 2170, 2175, 2181, 2175, 2180, 2171, 2176, 2177, 2171, 2177, 2172, 2177, 2179, 2172, 2174,
          2179, 2178, 2181, 2177, 2176, 2161, 2171, 2172, 2161, 2172, 2163, 2170, 2168, 2175, 2174, 2173, 2163, 2150, 2173, 2151, 2169, 2168, 2176, 2169, 2176,
          2171, 2138, 2156, 2163, 2138, 2163, 2162, 2171, 2161, 2169, 2168, 2169, 2166, 2167, 2166, 2164, 2155, 2166, 2169, 2155, 2169, 2161, 2138, 2162, 2142,
          2157, 2102, 2164, 2157, 2164, 2159, 2166, 2155, 2160, 2155, 2153, 2160, 2159, 2160, 2152, 2084, 2082, 2153, 2084, 2153, 2086, 2159, 2152, 2157, 2152,
          2099, 2157, 2157, 1999, 2102, 2138, 2142, 2137, 2155, 2156, 2087, 2088, 2085, 2154, 2088, 2154, 2138, 2155, 2087, 2086, 2077, 2140, 2146, 2077, 2146,
          2145, 2082, 2000, 2099, 2146, 2141, 2147, 2146, 2147, 2149, 2146, 2149, 2148, 2076, 2077, 2145, 2076, 2145, 2144, 2143, 2078, 2076, 2143, 2076, 2144,
          2139, 2137, 2141, 2139, 2141, 2140, 2142, 2141, 2137, 2073, 2139, 2140, 2073, 2140, 2077, 2139, 2074, 2070, 2139, 2070, 2137, 2137, 2070, 2071, 2137,
          2071, 2138, 2074, 2139, 2073, 2134, 2136, 2131, 2134, 2131, 2130, 2132, 2133, 2127, 2132, 2127, 2126, 2130, 2135, 2134, 2130, 2127, 2133, 2128, 2129,
          2123, 2128, 2123, 2121, 2132, 2126, 2125, 2129, 2128, 2130, 2126, 2128, 2121, 2126, 2121, 2124, 2127, 2128, 2126, 2121, 2122, 2119, 2121, 2119, 2118,
          2120, 2125, 2124, 2120, 1687, 1689, 2123, 2122, 2121, 2114, 2120, 2124, 2114, 2124, 2116, 2118, 2117, 2121, 2117, 2116, 2124, 1687, 2120, 2113, 1687,
          2113, 1685, 2114, 2113, 2120, 2114, 2115, 2108, 2114, 2108, 2107, 2112, 2105, 2119, 2117, 2110, 2115, 2110, 2108, 2115, 2116, 2115, 2114, 1685, 2113,
          2106, 1685, 2106, 1683, 1684, 1683, 2106, 1684, 2106, 1681, 2105, 2104, 2111, 2104, 2100, 2109, 2108, 2109, 2100, 2108, 2100, 2107, 2100, 2103, 2107,
          2106, 2107, 1681, 1677, 1679, 2103, 1677, 2103, 1991, 2104, 2101, 2096, 2104, 2096, 2100, 1681, 2103, 1679, 2103, 2094, 1991, 1997, 2095, 2098, 1997,
          2098, 2097, 2096, 2101, 2098, 2096, 2095, 2100, 2095, 2094, 2100, 2098, 1999, 2097, 2096, 2098, 2095, 2094, 2095, 1995, 2094, 1995, 1993, 1997, 1995,
          2095, 2068, 2085, 2088, 2068, 2088, 2071, 1993, 1992, 2094, 2090, 2091, 2038, 2091, 2089, 2038, 2039, 2090, 2030, 2089, 2034, 2038, 2083, 2084, 2086,
          2083, 2086, 2085, 2085, 2068, 2080, 2083, 2080, 2079, 2083, 2079, 2084, 2082, 2084, 2081, 2046, 1989, 2080, 2046, 2080, 2058, 2082, 2081, 2000, 2080,
          2061, 2058, 2079, 2080, 1989, 2069, 2073, 2077, 2069, 2077, 2076, 2081, 2079, 1990, 1978, 1989, 2046, 1978, 2046, 1956, 2076, 2078, 2072, 2075, 2039,
          2035, 2063, 2068, 2071, 2063, 2071, 2070, 2066, 2065, 2072, 2070, 2074, 2067, 2074, 2073, 2067, 2069, 2064, 2062, 2069, 2062, 2067, 2062, 2059, 2067,
          2056, 2065, 2066, 2056, 2066, 2035, 2061, 2068, 2063, 2024, 2056, 2035, 2024, 2035, 2031, 2057, 2064, 2069, 2057, 2069, 2065, 2055, 2053, 2064, 2055,
          2064, 2057, 2062, 2064, 2053, 2049, 2058, 2061, 2049, 2061, 2060, 2061, 2063, 2060, 2059, 2062, 2053, 2048, 2049, 2060, 2048, 2060, 2059, 2053, 2054,
          2048, 2053, 2048, 2059, 2051, 2052, 2057, 2051, 2057, 2056, 2050, 2058, 2049, 2056, 2024, 2015, 2055, 2057, 2052, 2047, 2045, 2054, 2047, 2054, 2053,
          2053, 2055, 2043, 2044, 2051, 2015, 2048, 2054, 2045, 1955, 2046, 2050, 1955, 2050, 2049, 2053, 2043, 2047, 2044, 2052, 2051, 2042, 1955, 2049, 2042,
          2049, 2048, 2041, 2044, 2013, 2041, 2013, 2009, 2044, 2015, 2013, 2043, 2044, 2040, 1950, 1951, 1955, 1950, 1955, 2042, 2047, 2043, 2040, 2041, 2009,
          2004, 1948, 1950, 2042, 1948, 2042, 2047, 2033, 2037, 2036, 2033, 2036, 2027, 2047, 2040, 1953, 2040, 1946, 1953, 1947, 2004, 1915, 2031, 2039, 2030,
          2030, 2038, 2032, 2038, 2034, 2032, 2037, 2033, 2034, 1746, 1747, 2027, 1746, 2027, 1752, 2036, 1752, 2027, 2034, 2033, 2028, 2024, 2031, 2030, 2024,
          2030, 2023, 2032, 2029, 2030, 2021, 2029, 2028, 2021, 2028, 2026, 2019, 2028, 2027, 2019, 2027, 2025, 2028, 2019, 2026, 2014, 2015, 2024, 2014, 2024,
          2023, 2027, 1747, 2025, 2021, 2026, 2020, 1747, 2018, 2025, 1747, 1745, 2018, 2019, 2025, 2016, 1745, 1744, 2018, 2018, 1744, 1739, 2020, 2012, 2022,
          2020, 2022, 2021, 2022, 2012, 2014, 2010, 2020, 2019, 2010, 2019, 2017, 2020, 2011, 2012, 2020, 2010, 2011, 2006, 2007, 2017, 2006, 2017, 2016, 2018,
          2006, 2016, 2005, 2013, 2012, 2005, 2012, 2008, 2015, 2014, 2013, 2013, 2005, 2009, 2008, 2011, 2010, 2008, 2010, 2001, 2001, 2010, 2017, 2001, 2017,
          2007, 1917, 1919, 1737, 1917, 1737, 1726, 2007, 1919, 2001, 2006, 1737, 1919, 2004, 2005, 2008, 2004, 2008, 2003, 1916, 2003, 2002, 1916, 2002, 1918,
          1918, 2002, 2001, 1918, 2001, 1913, 1998, 2000, 2081, 1998, 2081, 1988, 1999, 2000, 1998, 1986, 1987, 1999, 1986, 1999, 1998, 2097, 1999, 1987, 1994,
          1996, 1983, 1994, 1983, 1984, 1987, 1983, 1996, 1997, 1996, 1994, 1979, 1991, 1992, 1979, 1992, 1980, 1995, 1994, 1993, 1994, 1982, 1993, 1677, 1991,
          1979, 1677, 1979, 1676, 1989, 1978, 1977, 1989, 1977, 1990, 2081, 1990, 1988, 1985, 1986, 1998, 1985, 1998, 1988, 1985, 1976, 1973, 1985, 1973, 1983,
          1987, 1986, 1983, 1981, 1982, 1994, 1981, 1994, 1984, 1981, 1983, 1973, 1981, 1973, 1972, 1984, 1983, 1981, 1971, 1980, 1982, 1971, 1982, 1981, 1975,
          1976, 1977, 1975, 1977, 1954, 1979, 1971, 1675, 1977, 1978, 1954, 1978, 1956, 1954, 1965, 1971, 1981, 1965, 1981, 1972, 1973, 1976, 1969, 1969, 1967,
          1973, 1972, 1973, 1967, 1972, 1967, 1964, 1674, 1675, 1971, 1674, 1971, 1963, 1971, 1965, 1963, 1949, 1975, 1970, 1949, 1970, 1952, 1966, 1967, 1969,
          1966, 1969, 1968, 1968, 1949, 1942, 1966, 1968, 1961, 1966, 1961, 1960, 1962, 1967, 1960, 1962, 1960, 1959, 1961, 1968, 1942, 1962, 1672, 1673, 1962,
          1673, 1963, 1960, 1967, 1966, 1965, 1964, 1963, 1959, 1672, 1962, 1932, 1960, 1961, 1932, 1961, 1942, 1671, 1959, 1958, 1671, 1958, 1957, 1666, 1957,
          1958, 1666, 1958, 1932, 1958, 1959, 1932, 1957, 1669, 1671, 1955, 1951, 1952, 1955, 1952, 1956, 1945, 1949, 1952, 1945, 1952, 1951, 1948, 1943, 1950,
          1950, 1944, 1945, 1950, 1945, 1951, 1937, 1935, 1945, 1937, 1945, 1944, 1945, 1942, 1949, 1948, 1953, 1943, 1938, 1943, 1946, 1938, 1946, 1941, 1934,
          1937, 1944, 1934, 1944, 1943, 1933, 1932, 1942, 1933, 1942, 1935, 1929, 1930, 1941, 1929, 1941, 1940, 1938, 1941, 1930, 1907, 1929, 1940, 1907, 1940,
          1915, 1936, 1931, 1939, 1936, 1939, 1938, 1926, 1933, 1935, 1926, 1935, 1928, 1938, 1930, 1936, 1934, 1931, 1927, 1925, 1666, 1932, 1925, 1932, 1924,
          1928, 1934, 1927, 1920, 1924, 1926, 1920, 1926, 1921, 1931, 1930, 1923, 1929, 1907, 1898, 1922, 1929, 1898, 1926, 1928, 1921, 1928, 1927, 1921, 1889,
          1921, 1927, 1889, 1927, 1923, 1925, 1924, 1663, 1922, 1898, 1896, 1891, 1889, 1923, 1891, 1923, 1922, 1911, 1919, 1917, 1911, 1917, 1910, 1921, 1889,
          1890, 1891, 1896, 1888, 1920, 1890, 1662, 1890, 1659, 1662, 1917, 1726, 1719, 1915, 1916, 1914, 1919, 1911, 1913, 1910, 1917, 1719, 1910, 1719, 1717,
          1906, 1907, 1915, 1906, 1915, 1914, 1911, 1910, 1908, 1916, 1912, 1914, 1909, 1904, 1906, 1909, 1906, 1912, 1913, 1909, 1912, 1913, 1905, 1909, 1706,
          1900, 1908, 1706, 1908, 1707, 1911, 1908, 1905, 1905, 1908, 1902, 1902, 1908, 1900, 1904, 1898, 1907, 1904, 1907, 1906, 1894, 1897, 1899, 1894, 1899,
          1893, 1903, 1899, 1901, 1901, 1899, 1897, 1900, 1892, 1899, 1706, 1705, 1892, 1899, 1892, 1893, 1892, 1705, 1703, 1898, 1897, 1896, 1897, 1895, 1896,
          1897, 1894, 1895, 1661, 1893, 1892, 1661, 1892, 1660, 1654, 1895, 1887, 1894, 1651, 1887, 1894, 1893, 1651, 1893, 1661, 1651, 1656, 1659, 1890, 1656,
          1890, 1889, 1660, 1703, 1629, 1889, 1891, 2705, 2682, 1654, 1887, 2682, 1887, 1653, 2705, 1888, 1649, 1895, 1654, 1888, 1653, 1887, 1651, 1653, 1651,
          1652, 6, 1863, 1882, 6, 1882, 7, 1880, 1881, 1884, 1880, 1884, 1883, 6, 5, 1863, 1886, 1883, 1884, 1881, 2379, 1884, 1880, 1876, 1877, 1880, 1877,
          1881, 1880, 1883, 1879, 1879, 1882, 1878, 1879, 1873, 1876, 1879, 1876, 1880, 1878, 1872, 1873, 1878, 1873, 1879, 1876, 1874, 1875, 1876, 1875, 1877,
          1872, 1861, 1854, 1874, 1870, 1871, 1874, 1871, 1875, 1874, 1876, 1873, 1872, 1825, 1870, 1872, 1870, 1873, 1874, 1873, 1870, 1869, 1825, 1872, 1869,
          1872, 1854, 1854, 1807, 1821, 1854, 1821, 1869, 1871, 1870, 1824, 1824, 1870, 1826, 1870, 1825, 1826, 1867, 1862, 1865, 1867, 1865, 1868, 1866, 4,
          1868, 1867, 4, 3, 1863, 1866, 1865, 1845, 1864, 1867, 1845, 1867, 1851, 1865, 1858, 1861, 1865, 1861, 1863, 1859, 1864, 1845, 1856, 1857, 1858, 1856,
          1858, 1860, 1860, 1865, 1862, 1845, 1843, 1836, 1859, 1855, 1856, 1859, 1856, 1860, 1804, 1853, 1855, 1804, 1855, 1852, 1852, 1859, 1836, 1854, 1858,
          1857, 1854, 1857, 1805, 1857, 1856, 1805, 1856, 1855, 1853, 1806, 1807, 1854, 1806, 1854, 1805, 1852, 1833, 1776, 1, 1848, 1849, 1, 1849, 2, 1805,
          1853, 1801, 1804, 1852, 1769, 1843, 1845, 1851, 1843, 1851, 1850, 1848, 1, 1847, 1847, 1840, 1844, 1847, 1844, 1848, 1842, 1850, 1849, 1844, 1849,
          1848, 1846, 1648, 1840, 1846, 1840, 1847, 1844, 1841, 1842, 1844, 1842, 1849, 1838, 1839, 1842, 1838, 1842, 1841, 1834, 1648, 1646, 1843, 1842, 1839,
          1840, 1837, 1835, 1840, 1835, 1838, 1838, 1841, 1840, 1837, 1840, 1834, 1836, 1839, 1833, 1835, 1839, 1838, 1645, 1643, 1827, 1645, 1827, 1834, 1831,
          1837, 1834, 1832, 1835, 1837, 1832, 1837, 1831, 1829, 1830, 1833, 1829, 1833, 1835, 1828, 1771, 1772, 1828, 1772, 1829, 1835, 1832, 1829, 1828, 1832,
          1831, 1828, 1831, 1827, 1776, 1830, 1773, 1775, 1830, 1829, 1643, 1642, 1774, 1643, 1774, 1827, 1774, 1828, 1827, 1818, 1822, 1826, 1818, 1826, 1825,
          1817, 1812, 1813, 1817, 1813, 1818, 1818, 1825, 1821, 1824, 1822, 1823, 1823, 1822, 1820, 1820, 1822, 1818, 1817, 1821, 1800, 1815, 1820, 1818, 1816,
          1819, 1815, 1809, 1814, 1813, 1809, 1813, 1812, 1812, 1817, 1795, 1814, 1816, 1815, 1811, 1814, 1809, 1793, 1789, 1808, 1793, 1808, 1812, 1809, 1812,
          1808, 1784, 1785, 1810, 1784, 1810, 1809, 1811, 1809, 1810, 1790, 1809, 1808, 1790, 1808, 1789, 1784, 1809, 1790, 1802, 1803, 1806, 1802, 1806, 1805,
          1807, 1806, 1800, 1769, 1794, 1796, 1769, 1796, 1804, 1805, 1801, 1802, 1801, 1804, 1796, 1799, 1798, 1803, 1799, 1803, 1802, 1796, 1799, 1802, 1796,
          1802, 1801, 1799, 1787, 1792, 1799, 1792, 1798, 1799, 1796, 1797, 1794, 1769, 1764, 1758, 1777, 1794, 1758, 1794, 1764, 1787, 1799, 1797, 1797, 1796,
          1791, 1793, 1795, 1792, 1786, 1797, 1791, 1792, 1788, 1789, 1792, 1789, 1793, 1788, 1780, 1782, 1788, 1782, 1789, 1788, 1792, 1787, 1790, 1789, 1782,
          1787, 1779, 1780, 1787, 1780, 1788, 1786, 1778, 1779, 1786, 1779, 1787, 1783, 1785, 1784, 1783, 1784, 1781, 1750, 1751, 1781, 1750, 1781, 1780, 1782,
          1780, 1781, 1778, 1748, 1749, 1778, 1749, 1779, 1750, 1780, 1779, 1766, 1768, 1773, 1766, 1773, 1772, 1748, 1778, 1777, 1736, 1777, 1758, 1771, 1774,
          1770, 1770, 1774, 1642, 1769, 1773, 1768, 1761, 1765, 1771, 1761, 1771, 1770, 1765, 1772, 1771, 1767, 1764, 1769, 1767, 1769, 1768, 1770, 1642, 1640,
          1766, 1760, 1763, 1766, 1763, 1767, 1767, 1768, 1766, 1765, 1761, 1762, 1764, 1767, 1763, 1759, 1760, 1766, 1759, 1766, 1765, 1753, 1735, 1757, 1753,
          1757, 1756, 1761, 1640, 1639, 1764, 1763, 1758, 1757, 1763, 1760, 1759, 1762, 1756, 1762, 1761, 1755, 1760, 1759, 1757, 1754, 1758, 1757, 2570, 1734,
          1755, 2570, 1755, 1639, 1756, 1755, 1753, 1745, 1751, 1750, 1745, 1750, 1749, 1732, 1753, 1734, 1734, 2570, 1637, 1781, 1751, 1752, 1746, 1751, 1745,
          1741, 1731, 1739, 1741, 1739, 1743, 1745, 1749, 1742, 1742, 1749, 1748, 1740, 1748, 1736, 1745, 1743, 1744, 1744, 1743, 1739, 1741, 1743, 1742, 1741,
          1742, 1740, 1738, 1731, 1741, 1738, 1741, 1740, 1733, 1724, 1738, 1733, 1738, 1740, 1730, 1733, 1736, 1730, 1736, 1754, 1737, 1731, 1725, 1738, 1724,
          1731, 1735, 1729, 1730, 1735, 1730, 1754, 1729, 1721, 1722, 1729, 1722, 1730, 1728, 1735, 1732, 1732, 1734, 1727, 1635, 1712, 1727, 1635, 1727, 1637,
          1721, 1729, 1728, 1721, 1728, 1720, 1719, 1726, 1725, 1719, 1725, 1723, 1723, 1725, 1724, 1723, 1724, 1722, 1715, 1716, 1723, 1715, 1723, 1722, 1719,
          1723, 1718, 1712, 1713, 1714, 1712, 1714, 1720, 1715, 1722, 1721, 1714, 1721, 1720, 1717, 1719, 1718, 1717, 1718, 1716, 1709, 1710, 1711, 1709, 1711,
          1716, 1717, 1716, 1711, 1709, 1716, 1715, 1709, 1715, 1714, 1713, 1704, 1709, 1713, 1709, 1714, 1634, 1704, 1713, 1634, 1713, 1712, 1708, 1710, 1709,
          1708, 1709, 1704, 1712, 1635, 1634, 1711, 1710, 1707, 1706, 1710, 1705, 1705, 1710, 1708, 1703, 1705, 1704, 1703, 1704, 1702, 1633, 1703, 1702, 1633,
          1702, 1630, 1631, 1703, 1633, 1629, 1631, 1630, 1629, 1630, 1628, 1632, 1630, 1634, 1632, 1634, 2514, 2517, 1635, 1637, 2517, 1637, 1636, 1635, 2517,
          2514, 1697, 1700, 1701, 1697, 1701, 1699, 2574, 1639, 1640, 2574, 1640, 2576, 1639, 2574, 2570, 2643, 1647, 1646, 2643, 1646, 1648, 1640, 1642, 1641,
          1645, 1644, 1643, 1699, 1698, 1697, 1646, 1647, 1644, 844, 2643, 1648, 844, 1648, 0, 1657, 1658, 1662, 1657, 1662, 1659, 1649, 1654, 2682, 1655, 1659,
          1656, 2873, 1664, 1925, 2873, 1925, 1663, 1650, 1660, 1629, 1661, 1660, 1650, 1694, 1692, 1695, 1665, 1666, 1925, 1665, 1925, 1664, 1665, 1667, 1669,
          1665, 1669, 1666, 1671, 1669, 1668, 1671, 1668, 1672, 1668, 1669, 1667, 1682, 1684, 1681, 1682, 1681, 1680, 1673, 1672, 2897, 1693, 1690, 1692, 1676,
          1675, 2911, 1679, 1677, 1678, 1679, 1678, 1680, 1681, 1679, 1680, 1688, 1689, 1687, 1688, 1687, 1686, 1684, 1682, 1683, 1690, 1691, 1689, 1690, 1689,
          1688, 3254, 3255, 3250, 3254, 3250, 3249, 1693, 1691, 1690, 858, 3251, 3255, 3251, 3250, 3255, 3253, 3254, 3249, 3253, 3249, 3248, 3219, 3222, 3252,
          3219, 3252, 3242, 3249, 3250, 3246, 3249, 3246, 3245, 3251, 3240, 3246, 3248, 3249, 3245, 3248, 3245, 3244, 3247, 3248, 3244, 3247, 3244, 3243, 3245,
          3246, 3239, 3245, 3239, 3238, 3247, 3243, 3242, 3240, 3239, 3246, 3243, 3244, 3245, 3243, 3245, 3237, 3238, 3237, 3245, 3224, 3243, 3237, 3224, 3237,
          3231, 3240, 3235, 3239, 3229, 3236, 3243, 3229, 3243, 3230, 3224, 3230, 3243, 3239, 3235, 3232, 3239, 3232, 3227, 3236, 3229, 3213, 3233, 3232, 3235,
          3234, 3239, 3227, 3234, 3227, 3226, 3231, 3237, 3234, 3231, 3234, 3226, 3229, 3230, 3089, 3229, 3089, 3223, 3213, 3229, 3211, 3225, 3084, 3231, 3224,
          3089, 3230, 3211, 3229, 3223, 3211, 3223, 3209, 3228, 3232, 3092, 3228, 3092, 3091, 3090, 3226, 3227, 3090, 3227, 3091, 3082, 3209, 3223, 3082, 3223,
          3088, 3225, 3090, 3084, 3084, 3083, 3224, 3224, 3083, 3089, 3089, 3088, 3223, 3218, 3221, 3222, 3218, 3222, 3219, 3082, 3058, 3209, 854, 3222, 3221,
          853, 3218, 3220, 3220, 3208, 3207, 3214, 3218, 3219, 3214, 3219, 3217, 3216, 3208, 3218, 3216, 3218, 3214, 3212, 3213, 3211, 3212, 3211, 3210, 3208,
          3216, 3201, 3191, 3210, 3056, 3191, 3056, 3187, 3210, 3191, 3195, 3211, 3209, 3210, 3056, 3210, 3209, 3056, 3209, 3058, 850, 851, 3205, 850, 3205,
          3181, 3056, 3059, 3187, 3187, 3059, 3018, 3207, 3204, 852, 3204, 3203, 852, 3203, 3206, 852, 851, 3206, 3205, 3204, 3207, 3208, 3204, 3208, 3201,
          3181, 3205, 3202, 3181, 3202, 3200, 3197, 3206, 3203, 3197, 3203, 3198, 3200, 3173, 3181, 3201, 3198, 3204, 3160, 3173, 3200, 3160, 3200, 3192, 3202,
          3197, 3196, 3202, 3196, 3200, 3201, 3199, 3198, 3194, 3198, 3199, 3194, 3199, 3195, 3196, 3197, 3185, 3196, 3185, 3189, 3198, 3194, 3193, 3194, 3195,
          3191, 3194, 3191, 3190, 3196, 3189, 3192, 3150, 3160, 3192, 3150, 3192, 3188, 3193, 3190, 3185, 3189, 3188, 3192, 3008, 3183, 3184, 3008, 3184, 3014,
          3191, 3187, 3186, 3190, 3016, 3185, 3189, 3015, 3184, 3186, 3018, 3017, 3015, 3014, 3184, 3150, 3183, 3008, 3150, 3008, 2995, 3171, 3179, 3180, 3171,
          3180, 3172, 3174, 3180, 848, 3180, 3179, 848, 3179, 3178, 847, 3182, 3177, 3176, 3181, 3173, 3174, 3174, 3172, 3180, 3170, 3177, 3178, 3170, 3178,
          3167, 3171, 3168, 3179, 3168, 3167, 3178, 3163, 3172, 3173, 3163, 3173, 3164, 3176, 3170, 3138, 3171, 3172, 3163, 3171, 3163, 3169, 3165, 3138, 3170,
          3165, 3170, 3166, 3170, 3167, 3166, 3168, 3169, 3159, 3168, 3159, 3162, 3165, 3133, 3138, 3163, 3159, 3169, 3161, 3166, 3167, 3161, 3167, 3162, 3161,
          3162, 3158, 3161, 3158, 3157, 3166, 3161, 3156, 3156, 3128, 3133, 3160, 3155, 3164, 3163, 3155, 3159, 3153, 3158, 3159, 3153, 3159, 3154, 3152, 3157,
          3158, 3152, 3158, 3153, 3122, 3127, 3156, 3122, 3156, 3151, 3152, 3151, 3157, 3145, 3152, 3153, 3145, 3153, 3146, 3150, 3149, 3155, 3149, 3148, 3154,
          3154, 3148, 3147, 3147, 3146, 3153, 2951, 3122, 3151, 2951, 3151, 3144, 3151, 3145, 3144, 2990, 3147, 3148, 2990, 3148, 2994, 2995, 2994, 3149, 2987,
          3146, 3147, 2987, 3147, 2989, 2990, 2989, 3147, 2986, 3145, 3146, 2986, 3146, 2987, 3144, 3145, 2985, 3144, 2985, 2984, 2986, 2985, 3145, 3143, 845,
          3137, 3143, 3137, 3136, 3144, 2984, 2951, 2609, 3143, 3136, 2609, 3136, 2597, 3142, 846, 3133, 3142, 3133, 3135, 3133, 846, 3138, 3141, 3142, 3135,
          3141, 3135, 3134, 2597, 3136, 3137, 2597, 3137, 3130, 3139, 3134, 3137, 3135, 3131, 3134, 3137, 3124, 3130, 3131, 3135, 3128, 3131, 3128, 3132, 3131,
          3132, 3121, 3131, 3121, 3125, 3134, 3131, 3124, 3130, 3129, 2597, 3126, 3121, 3132, 2590, 3129, 3130, 2590, 3130, 3123, 3131, 3125, 3124, 3119, 3124,
          3125, 3119, 3125, 3120, 3127, 3126, 3128, 3122, 3121, 3126, 2586, 2590, 3123, 2586, 3123, 3119, 3121, 3122, 2951, 3121, 2951, 3120, 3116, 3117, 3115,
          3116, 3115, 3114, 3120, 2950, 2952, 3119, 2952, 2544, 2586, 2544, 2546, 1690, 3112, 3118, 3087, 3092, 3116, 3087, 3116, 3114, 3110, 3081, 3114, 3110,
          3114, 3113, 855, 3247, 3252, 1690, 1688, 3112, 3112, 3111, 3115, 3111, 3113, 3114, 3114, 3081, 3087, 1688, 1686, 3112, 3105, 3103, 3113, 3111, 3112,
          3109, 3111, 3109, 3108, 3113, 3103, 3110, 3109, 1685, 1683, 3109, 1683, 3106, 3111, 3108, 3105, 3110, 3067, 3069, 3107, 3106, 1683, 3107, 1683, 1682,
          3106, 3104, 3108, 3107, 1682, 1680, 3107, 1680, 3101, 3102, 3103, 3105, 3102, 3105, 3104, 3107, 3100, 3106, 3100, 3099, 3104, 3063, 3067, 3103, 3063,
          3103, 3102, 3101, 1680, 1678, 3101, 1678, 3093, 3102, 3099, 3063, 3063, 3066, 3067, 3099, 3100, 3097, 3099, 3097, 3096, 3107, 3101, 3100, 3093, 2917,
          2919, 3093, 2919, 3098, 3096, 3063, 3099, 3063, 3096, 3095, 3095, 3061, 3063, 3080, 3091, 3092, 3080, 3092, 3087, 3097, 2919, 3096, 2919, 2918, 3096,
          3094, 2918, 2864, 3086, 3090, 3091, 3086, 3091, 3079, 3091, 3080, 3079, 3086, 3079, 3078, 3086, 3078, 3085, 3086, 3085, 3090, 3090, 3085, 3084, 3083,
          3075, 3089, 3089, 3075, 3088, 3088, 3053, 3082, 3087, 3081, 3080, 3076, 3083, 3085, 3076, 3085, 3077, 3085, 3083, 3084, 3068, 3080, 3081, 3068, 3081,
          3069, 3075, 3053, 3088, 3075, 3054, 3053, 3053, 3058, 3082, 3074, 3078, 3080, 3074, 3080, 3068, 3080, 3078, 3079, 3072, 3073, 3065, 3072, 3065, 3064,
          3075, 3070, 3052, 3068, 3069, 3066, 3068, 3066, 3074, 3062, 3065, 3066, 3062, 3066, 3063, 3060, 3061, 2863, 3060, 2863, 2862, 3062, 3064, 3065, 3062,
          3034, 3064, 3064, 3034, 3033, 3061, 3060, 3062, 3060, 3034, 3062, 3060, 3027, 3034, 3013, 3018, 3059, 3013, 3059, 3055, 2862, 3027, 3060, 3056, 3055,
          3059, 3057, 3058, 3053, 3057, 3053, 3051, 3001, 3005, 3050, 3001, 3050, 3043, 3052, 3046, 3054, 3054, 3051, 3053, 3054, 3046, 3051, 3051, 3050, 3007,
          3007, 3050, 3005, 3052, 3048, 3047, 3046, 3045, 3051, 3044, 3043, 3050, 3042, 3048, 3049, 3042, 3049, 3033, 3043, 3044, 3037, 3043, 3037, 3036, 3047,
          3040, 3046, 2999, 3001, 3043, 2999, 3043, 3036, 3047, 3042, 3032, 3047, 3032, 3040, 3033, 3026, 3042, 3037, 3039, 3025, 3037, 3025, 3031, 3041, 3039,
          3040, 3038, 3037, 3031, 3038, 3031, 3022, 3029, 3036, 3038, 3029, 3038, 3022, 3038, 3036, 3037, 3035, 3036, 3029, 3035, 3029, 3028, 2999, 3036, 3035,
          2999, 3035, 2998, 2996, 2998, 3035, 2996, 3035, 3028, 3029, 3022, 3030, 3029, 3030, 3028, 3026, 2859, 3032, 3025, 3023, 3031, 3022, 2855, 3030, 3021,
          3028, 3030, 3021, 3030, 2855, 2996, 3028, 3020, 2996, 3020, 2967, 3023, 3025, 2859, 3023, 2859, 3024, 3027, 2859, 3026, 3027, 2851, 2859, 2856, 3022,
          3024, 2856, 3024, 2858, 3024, 3022, 3023, 3021, 2855, 2854, 3021, 2854, 3020, 2750, 3019, 2822, 2750, 2822, 2821, 3017, 3018, 3013, 3017, 3013, 3012,
          3016, 3017, 3012, 3016, 3012, 3011, 3015, 3011, 3010, 3015, 3010, 3014, 3016, 3011, 3015, 3014, 3009, 3008, 3008, 2993, 2995, 3009, 3014, 3006, 3009,
          3006, 3002, 3008, 3009, 2983, 3008, 2983, 2993, 3004, 3010, 3011, 3004, 3011, 3005, 3003, 3004, 3000, 3003, 3000, 2997, 3003, 3002, 3006, 3002, 2978,
          2983, 2978, 3003, 2997, 2978, 2997, 2977, 2997, 2998, 2996, 2997, 2996, 2967, 2999, 2998, 3001, 2994, 2995, 2993, 2994, 2993, 2992, 2967, 2977, 2997,
          2992, 2993, 2983, 2992, 2983, 2972, 2992, 2991, 2994, 2994, 2991, 2990, 2987, 2989, 2988, 2987, 2988, 2986, 2992, 2972, 2982, 2982, 2981, 2991, 2991,
          2989, 2990, 2979, 2985, 2988, 2979, 2988, 2975, 2981, 2975, 2988, 2988, 2985, 2986, 2944, 2946, 2984, 2944, 2984, 2939, 2984, 2980, 2939, 2975, 2976,
          2964, 2975, 2964, 2970, 2983, 2978, 2972, 2972, 2971, 2982, 2971, 2976, 2981, 2975, 2974, 2980, 2975, 2980, 2979, 2977, 2973, 2972, 2936, 2941, 2939,
          2936, 2939, 2968, 2969, 2974, 2975, 2966, 2973, 2959, 2966, 2959, 2958, 2961, 2959, 2973, 2973, 2971, 2972, 2969, 2970, 2963, 2969, 2963, 2962, 2964,
          2963, 2970, 2924, 2968, 2969, 2924, 2969, 2962, 2936, 2968, 2924, 2936, 2924, 2929, 2746, 2954, 2747, 2746, 2747, 2743, 2961, 2960, 2959, 2958, 2965,
          2966, 2957, 2962, 2963, 2961, 2750, 2960, 2960, 2958, 2959, 2954, 2953, 2957, 2956, 2953, 2731, 2750, 2745, 2749, 2749, 2955, 2960, 2955, 2748, 2747,
          2948, 2952, 2950, 2948, 2950, 2949, 2746, 2953, 2954, 2933, 2947, 2942, 2933, 2942, 2940, 2948, 2947, 2952, 2951, 2946, 2950, 2945, 2539, 2544, 2946,
          2949, 2950, 2944, 2943, 2949, 2949, 2943, 2942, 2943, 2938, 2940, 2943, 2940, 2942, 2945, 2947, 2933, 2945, 2933, 2932, 2935, 2938, 2941, 2935, 2941,
          2936, 2945, 2932, 2535, 2944, 2939, 2938, 2535, 2930, 2533, 2940, 2938, 2935, 2940, 2935, 2934, 2928, 2937, 2933, 2928, 2933, 2925, 2940, 2934, 2933,
          2934, 2926, 2931, 2928, 2925, 2733, 2928, 2733, 2732, 2933, 2937, 2932, 2937, 2928, 2930, 2935, 2929, 2934, 2928, 2531, 2930, 2531, 2928, 2525, 2924,
          2956, 2927, 2924, 2927, 2929, 2929, 2922, 2926, 2929, 2926, 2934, 2926, 2920, 2931, 2931, 2920, 2925, 2464, 2525, 2523, 2464, 2523, 2736, 2928, 2732,
          2523, 2927, 2731, 2922, 2926, 2921, 2920, 2726, 2921, 2923, 2726, 2923, 2734, 2923, 2735, 2734, 2729, 2733, 2921, 2729, 2921, 2726, 2863, 2913, 2912,
          2863, 2912, 2853, 2921, 2733, 2920, 2919, 2917, 2915, 2919, 2915, 2918, 2913, 2863, 2864, 3116, 3092, 3256, 3093, 2916, 2917, 2915, 2914, 2918, 2904,
          2908, 2916, 2904, 2916, 2909, 3117, 3116, 3257, 1676, 2911, 2916, 2916, 2911, 2909, 2907, 2912, 2914, 2907, 2914, 2903, 2915, 2908, 2914, 2914, 2908,
          2903, 2914, 2912, 2913, 2853, 2912, 2907, 2853, 2907, 2852, 2895, 2909, 2910, 2895, 2910, 2905, 3256, 3232, 3233, 2911, 2905, 2910, 2911, 2910, 2909,
          2898, 2905, 1674, 2898, 1674, 2899, 2909, 2895, 2904, 2903, 2906, 2907, 2906, 2840, 2842, 3258, 3117, 3257, 2906, 2903, 2890, 2906, 2890, 2831, 2905,
          2898, 2895, 2898, 2896, 2895, 2893, 2890, 2903, 2831, 2890, 2902, 2831, 2902, 2901, 2890, 2889, 2902, 2887, 2901, 2902, 2887, 2902, 2889, 2900, 2901,
          2887, 2900, 2887, 2886, 2901, 2830, 2831, 2830, 2901, 2900, 2830, 2900, 2829, 2825, 2829, 2900, 2825, 2900, 2886, 3117, 3258, 3259, 3117, 3259, 3118,
          2896, 2898, 2899, 2896, 2899, 1670, 1692, 3118, 3259, 2894, 2896, 2897, 2894, 2897, 2884, 1668, 2885, 2897, 2891, 2894, 2882, 2891, 2882, 2881, 2894,
          2884, 2882, 2894, 2891, 2892, 2890, 2893, 2892, 2890, 2892, 2889, 2888, 2889, 2892, 2888, 2892, 2891, 2888, 2891, 2881, 2888, 2881, 2879, 2887, 2889,
          2888, 2887, 2888, 2886, 2824, 2886, 2879, 2824, 2879, 2802, 3261, 3262, 3256, 3261, 3256, 3260, 2883, 2885, 1668, 2883, 1668, 1667, 2883, 1667, 1665,
          2883, 1665, 2878, 2881, 2883, 2878, 2881, 2878, 2880, 2897, 2885, 2884, 2883, 2881, 2882, 2879, 2881, 2880, 2879, 2880, 2877, 2871, 2878, 1665, 2871,
          1665, 1664, 2880, 2875, 2877, 2877, 2802, 2879, 2880, 2878, 2871, 2880, 2871, 2869, 3262, 3263, 3259, 3262, 3259, 3258, 2875, 2876, 2877, 3262, 3258,
          3256, 3263, 1695, 1692, 3263, 1692, 3259, 2870, 2872, 2704, 2870, 2704, 2701, 3241, 3260, 3235, 1658, 2704, 2872, 1658, 2872, 1662, 2871, 2873, 2870,
          2867, 2868, 2708, 2867, 2708, 2707, 2869, 2708, 2868, 2786, 2706, 2656, 2786, 2656, 2785, 2707, 2706, 2866, 3264, 3265, 3263, 3264, 3263, 3262, 3265,
          1696, 1695, 3265, 1695, 3263, 2467, 2759, 2865, 2467, 2865, 2683, 2468, 2467, 2683, 2468, 2683, 2506, 3027, 2862, 2861, 3027, 2861, 2851, 2853, 2852,
          2861, 2861, 2852, 2851, 2859, 2851, 2850, 2859, 2850, 2848, 2845, 2858, 2860, 2845, 2860, 2847, 2848, 2860, 2859, 2860, 3024, 2859, 2848, 2847, 2860,
          2860, 2858, 3024, 2857, 2858, 2845, 2857, 2845, 2844, 2856, 2858, 2857, 2856, 2857, 2855, 2843, 2855, 2857, 2843, 2857, 2844, 2822, 2854, 2843, 2822,
          2843, 2819, 2846, 2847, 2836, 2846, 2836, 2835, 2849, 2839, 2836, 2849, 2847, 2848, 2845, 2847, 2846, 2845, 2846, 2844, 2833, 2844, 2846, 2833, 2846,
          2835, 2838, 2839, 2828, 2838, 2828, 2827, 2832, 2814, 2819, 2840, 2841, 2842, 2831, 2830, 2840, 2840, 2830, 2828, 2836, 2839, 2838, 2836, 2838, 2837,
          2834, 2837, 2827, 2834, 2827, 2826, 2837, 2835, 2836, 2833, 2835, 2834, 2833, 2834, 2832, 2834, 2826, 2815, 2832, 2834, 2815, 2832, 2815, 2814, 2827,
          2829, 2823, 2827, 2823, 2826, 2829, 2825, 2823, 2829, 2827, 2828, 2823, 2824, 2802, 2823, 2802, 2801, 2816, 2815, 2826, 2816, 2823, 2801, 2816, 2801,
          2808, 2822, 2819, 2818, 2822, 2818, 2821, 2745, 2821, 2818, 2745, 2818, 2817, 2819, 2814, 2820, 2819, 2820, 2818, 2745, 2817, 2742, 2814, 2815, 2807,
          2814, 2807, 2820, 2820, 2811, 2818, 2820, 2813, 2811, 2811, 2817, 2818, 2809, 2741, 2742, 2820, 2807, 2806, 2820, 2806, 2813, 2810, 2813, 2812, 2810,
          2812, 2805, 2813, 2810, 2811, 2812, 2806, 2798, 2812, 2798, 2796, 2812, 2796, 2805, 2805, 2809, 2810, 2805, 2796, 2795, 2805, 2795, 2804, 2803, 2804,
          2794, 2803, 2794, 2793, 2738, 2803, 2793, 2738, 2793, 2737, 2799, 2790, 2789, 2799, 2789, 2798, 2793, 2711, 2737, 2792, 2800, 2801, 2800, 2791, 2790,
          2790, 2799, 2800, 2796, 2798, 2797, 2796, 2797, 2795, 2789, 2797, 2798, 2790, 2791, 2782, 2790, 2782, 2789, 2797, 2794, 2795, 2762, 2711, 2793, 2791,
          2786, 2785, 2768, 2788, 2780, 2768, 2780, 2751, 2785, 2784, 2782, 2782, 2797, 2789, 2781, 2788, 2797, 2787, 2788, 2768, 2787, 2768, 2762, 2784, 2785,
          2656, 2784, 2656, 2654, 2782, 2784, 2783, 2782, 2783, 2781, 2780, 2653, 2758, 2780, 2758, 2751, 2654, 2646, 2783, 2783, 2653, 2781, 2783, 2646, 2653,
          2653, 2780, 2781, 2653, 2646, 2758, 2482, 2456, 2716, 2482, 2716, 2778, 2778, 2772, 2774, 2778, 2774, 2482, 2772, 2775, 2774, 2779, 2778, 2770, 2779,
          2775, 2772, 2779, 2772, 2778, 2774, 2775, 2777, 2774, 2777, 2776, 2774, 2484, 2482, 2771, 2714, 2710, 2771, 2770, 2714, 2770, 2778, 2714, 2776, 2777,
          2765, 2776, 2765, 2469, 2776, 2471, 2475, 2763, 2766, 2765, 2763, 2765, 2775, 2765, 2777, 2775, 2710, 2711, 2762, 2710, 2762, 2761, 2773, 2764, 2763,
          2773, 2763, 2770, 2710, 2761, 2773, 2710, 2773, 2771, 2764, 2767, 2754, 2764, 2754, 2753, 2755, 2759, 2467, 2755, 2467, 2469, 2769, 2756, 2755, 2769,
          2755, 2765, 2754, 2767, 2751, 2764, 2752, 2769, 2764, 2769, 2766, 2753, 2752, 2764, 2761, 2762, 2768, 2761, 2768, 2767, 2773, 2761, 2767, 2773, 2767,
          2764, 2751, 2758, 2645, 2751, 2645, 2754, 2764, 2766, 2763, 2647, 2650, 2649, 2647, 2649, 2760, 2649, 2648, 2760, 2757, 2647, 2756, 2647, 2760, 2756,
          2760, 2759, 2755, 2758, 2646, 2645, 2753, 2754, 2645, 2753, 2645, 2757, 2752, 2753, 2757, 2752, 2757, 2756, 2723, 2740, 2739, 2723, 2739, 2713, 2745,
          2742, 2749, 2744, 2741, 2748, 2741, 2743, 2748, 2748, 2743, 2747, 2743, 2728, 2746, 2735, 2731, 2746, 2741, 2740, 2743, 2728, 2740, 2721, 2740, 2738,
          2739, 2722, 2736, 2733, 2722, 2733, 2729, 2738, 2737, 2739, 2459, 2722, 2725, 2459, 2725, 2724, 2733, 2736, 2732, 2736, 2722, 2459, 2735, 2728, 2727,
          2734, 2727, 2726, 2716, 2725, 2718, 2716, 2718, 2717, 2724, 2462, 2459, 2730, 2727, 2720, 2730, 2720, 2715, 2730, 2729, 2726, 2729, 2715, 2722, 2721,
          2720, 2727, 2456, 2724, 2725, 2456, 2725, 2716, 2718, 2725, 2722, 2712, 2713, 2711, 2712, 2711, 2710, 2723, 2713, 2720, 2720, 2719, 2715, 2719, 2718,
          2715, 2713, 2712, 2720, 3241, 3251, 3268, 3241, 3268, 3261, 2707, 2708, 2700, 2707, 2700, 2699, 3268, 3264, 3261, 3265, 3264, 3266, 1658, 1657, 2704,
          2706, 2707, 2699, 2706, 2699, 2656, 2697, 2703, 1655, 2697, 1655, 2696, 2699, 2654, 2656, 2666, 2644, 2655, 1655, 1656, 2696, 2705, 1649, 2680, 2695,
          2709, 2704, 2695, 2704, 2703, 2694, 2702, 2709, 2694, 2709, 2695, 2703, 2697, 2695, 2700, 2702, 2694, 2700, 2694, 2692, 2702, 2700, 2701, 2698, 2690,
          2689, 2698, 2689, 2666, 2692, 2691, 2690, 2662, 2695, 2697, 2662, 2697, 2696, 2689, 2668, 2666, 2692, 2695, 2662, 2692, 2662, 2693, 2691, 2693, 2660,
          2691, 2660, 2657, 2662, 2660, 2693, 3251, 858, 3267, 3251, 3267, 3268, 2691, 2689, 2690, 2681, 1653, 1652, 2681, 1652, 2678, 2678, 1652, 1651, 2678,
          1651, 2688, 2677, 1650, 2455, 2677, 2455, 2454, 1650, 2677, 2688, 2686, 2687, 2667, 2686, 2667, 2669, 2686, 2669, 2450, 2686, 2450, 2447, 2664, 2685,
          2651, 2664, 2651, 2665, 2685, 2664, 2667, 2685, 2687, 2684, 2687, 2686, 2684, 2652, 2666, 2665, 2648, 2649, 2685, 2648, 2685, 2684, 2651, 2685, 2650,
          2663, 2682, 2681, 2663, 2681, 2679, 2682, 2663, 2680, 2661, 2663, 2679, 2661, 2679, 2676, 2675, 2676, 2679, 2675, 2679, 2678, 2675, 2688, 2677, 2675,
          2677, 2674, 2669, 2672, 2675, 2669, 2675, 2674, 2677, 2446, 2674, 2676, 2673, 2671, 2675, 2672, 2673, 2670, 2673, 2672, 2670, 2672, 2667, 2674, 2446,
          2669, 2671, 2673, 2670, 2664, 2668, 2659, 2664, 2659, 2671, 2657, 2659, 2668, 2658, 2660, 2662, 2658, 2662, 2661, 2668, 2664, 2665, 2663, 2661, 2662,
          2659, 2657, 2660, 2659, 2660, 2658, 2654, 2655, 2644, 2654, 2644, 2646, 2646, 2644, 2652, 2646, 2652, 2645, 2647, 2645, 2652, 2647, 2652, 2651, 2638,
          1647, 2643, 2638, 2643, 2642, 2651, 2650, 2647, 2642, 915, 2637, 2641, 843, 2639, 3264, 3268, 3269, 2633, 1644, 1647, 2633, 1647, 2638, 2637, 2641,
          2640, 2639, 2628, 2624, 2637, 2640, 2636, 2640, 2639, 2636, 2634, 2635, 2638, 2634, 2638, 2637, 2633, 2584, 1643, 2633, 1643, 1644, 2637, 2636, 2634,
          2636, 2624, 2631, 2633, 2635, 2632, 2635, 2634, 2632, 2634, 2631, 2630, 2631, 2621, 2616, 2631, 2612, 2629, 2631, 2629, 2630, 2633, 2632, 2584, 2620,
          2617, 2627, 2620, 2627, 2626, 2631, 2616, 2612, 2583, 2630, 2582, 3270, 3268, 3267, 1641, 1643, 2584, 2584, 2583, 2580, 2628, 842, 2627, 2624, 2628,
          2627, 2607, 2601, 2618, 2607, 2618, 2622, 2623, 2626, 2625, 2623, 2625, 2622, 2622, 840, 2607, 2619, 2623, 2622, 2589, 2610, 2618, 2589, 2618, 2613,
          2616, 2621, 2617, 2615, 2620, 2614, 2613, 2618, 2601, 2611, 2617, 2615, 2613, 2601, 2595, 2615, 2614, 2610, 2614, 2618, 2610, 2563, 2566, 2610, 2563,
          2610, 2589, 2612, 2611, 2569, 2611, 2615, 2568, 838, 2605, 2606, 838, 2606, 839, 2603, 2608, 2609, 2603, 2609, 2597, 2604, 839, 2606, 2602, 2600,
          2606, 2602, 2606, 2605, 2608, 2603, 2605, 2601, 2607, 2604, 2604, 2606, 2600, 2598, 2602, 2603, 2598, 2603, 2599, 2601, 2604, 2593, 2597, 2599, 2603,
          2598, 2591, 2593, 2598, 2593, 2600, 2601, 2593, 2595, 2598, 2599, 2592, 2598, 2592, 2591, 2592, 2599, 2596, 2547, 2588, 2593, 2547, 2593, 2591, 2592,
          2596, 2585, 2590, 2585, 2596, 2595, 2594, 2588, 2594, 2593, 2588, 2547, 2591, 2592, 2547, 2592, 2587, 2545, 2585, 2586, 2545, 2586, 2546, 2590, 2586,
          2585, 2589, 2588, 2541, 2587, 2585, 2545, 2587, 2545, 2547, 2559, 2578, 2582, 2559, 2582, 2565, 2580, 2583, 2582, 2581, 2576, 1640, 2581, 1640, 1641,
          3269, 3268, 3270, 2580, 2579, 2576, 2580, 2576, 2581, 2582, 2577, 2579, 2582, 2579, 2580, 2556, 2575, 2578, 2556, 2578, 2559, 2577, 2582, 2578, 2575,
          2571, 2572, 2575, 2572, 2577, 3269, 3271, 3266, 3269, 3266, 3264, 2575, 2556, 2554, 3266, 3271, 3272, 3266, 3272, 3265, 2572, 2520, 2521, 2572, 2521,
          2573, 2570, 2574, 2521, 3265, 3272, 1700, 3265, 1700, 1697, 2520, 2571, 2551, 2571, 2554, 2551, 2568, 2561, 2562, 2568, 2562, 2569, 2522, 2570, 2521,
          2520, 2551, 2502, 2542, 2560, 2567, 2542, 2567, 2566, 2564, 2568, 2567, 2561, 2558, 2556, 2561, 2556, 2562, 2542, 2566, 2563, 2559, 2565, 2562, 2563,
          2541, 2542, 2527, 2549, 2550, 2527, 2550, 2552, 2557, 2560, 2542, 2556, 2558, 2553, 2555, 2557, 2552, 2552, 2557, 2538, 2554, 2553, 2551, 2553, 2555,
          2550, 2555, 2552, 2550, 2553, 2550, 2551, 2550, 2501, 2504, 2550, 2504, 2551, 2549, 2503, 2500, 2549, 2500, 2550, 2543, 2540, 2548, 2543, 2548, 2547,
          2539, 2545, 2546, 2539, 2546, 2544, 2543, 2547, 2545, 2543, 2545, 2539, 2541, 2534, 2538, 2541, 2538, 2542, 2543, 2537, 2540, 2536, 2534, 2541, 2536,
          2541, 2548, 2529, 2536, 2537, 2529, 2537, 2532, 2548, 2540, 2536, 2539, 2533, 2537, 2534, 2536, 2529, 2524, 2463, 2466, 2524, 2466, 2465, 2528, 2531,
          2530, 2532, 2530, 2529, 2530, 2526, 2524, 2530, 2524, 2529, 2526, 2463, 2524, 3267, 859, 860, 3267, 860, 3270, 2525, 2464, 2463, 3267, 858, 859, 2519,
          2521, 2520, 2520, 2502, 2499, 2519, 2516, 2518, 2519, 2518, 2521, 1636, 2522, 2518, 2518, 2522, 2521, 860, 861, 3269, 860, 3269, 3270, 1636, 2518,
          2517, 2487, 2511, 2515, 2487, 2515, 2495, 2517, 2516, 2513, 2516, 2515, 2511, 2510, 2509, 2514, 2510, 2514, 2513, 2513, 2511, 2512, 2511, 2487, 2481,
          2473, 2510, 2511, 2473, 2511, 2481, 2513, 2512, 2510, 2510, 2512, 2511, 2509, 2452, 1628, 2509, 1628, 1632, 2505, 2473, 2474, 2505, 2474, 2506, 2510,
          2473, 2505, 2454, 1629, 1628, 2454, 1628, 2452, 2455, 1629, 2454, 2508, 2449, 2452, 2508, 2452, 2509, 2505, 2506, 2449, 2505, 2449, 2507, 2508, 2507,
          2449, 2449, 2506, 2448, 2504, 2494, 2499, 2504, 2499, 2502, 2503, 2465, 2460, 2496, 2497, 2501, 2496, 2501, 2500, 2488, 2496, 2503, 2488, 2503, 2460,
          2500, 2503, 2496, 2488, 2460, 2461, 2488, 2461, 2457, 2492, 2493, 2498, 2492, 2498, 2497, 2495, 2499, 2494, 2494, 2498, 2493, 2490, 2492, 2497, 2490,
          2497, 2496, 2489, 2457, 2458, 2489, 2458, 2482, 2486, 2487, 2494, 2486, 2494, 2493, 2457, 2489, 2488, 2487, 2495, 2494, 2485, 2486, 2493, 2485, 2493,
          2492, 2488, 2489, 2491, 2488, 2491, 2490, 2492, 2490, 2485, 2491, 2484, 2483, 2477, 2480, 2487, 2477, 2487, 2486, 2485, 2476, 2478, 2485, 2478, 2486,
          2483, 2484, 2475, 2483, 2475, 2476, 2472, 2473, 2481, 2472, 2481, 2480, 2477, 2479, 2472, 2477, 2472, 2480, 2472, 2479, 2470, 2476, 2475, 2471, 2476,
          2471, 2478, 2471, 2479, 2478, 2472, 2470, 2474, 2472, 2474, 2473, 2467, 2474, 2470, 2461, 2466, 2464, 2461, 2464, 2462, 2460, 2465, 2466, 2460, 2466,
          2461, 2464, 2466, 2463, 2457, 2461, 2462, 2457, 2462, 2458, 2451, 2450, 2446, 2451, 2446, 2453, 2449, 2451, 2453, 2449, 2453, 2452, 2451, 2448, 2450,
        ],
      ],
      g = new THREE.BufferGeometry(),
      xyz = [],
      rgb = [],
      uv = [];
    for (let g = 0; g < data.length; g += 6) {
      let [x, y, z, r, h, b] = data.slice(g, g + 6);
      xyz.push(x, y, z);
      rgb.push(r, h, b);
      uv.push(x + 0.47 * z, z + 0.74 * y);
    }
    for (let [k, d, nm] of [
      ['position', xyz, 3],
      ['color', rgb, 3],
      ['uv', uv, 2],
    ])
      g.setAttribute((k as any), new THREE.BufferAttribute(new Float32Array((d as any)), (nm as any)));
    g.setIndex(idx);
    g.computeVertexNormals();
    let canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    let c = canvas.getContext('2d'),
      rand = rng(92);
    c.fillStyle = '#eeeeee';
    c.fillRect(0, 0, 256, 256);
    for (let rv = 0; rv < 16500; rv++) {
      c.fillStyle = ['#79533555', '#38405766', '#ffffff', '#fffde8'][rv % 4];
      c.fillRect(rand() * 256, rand() * 256, 0.5 + rand() * 1.7, 0.5 + rand());
    }
    let v = new THREE.CanvasTexture(canvas);
    v.wrapS = v.wrapT = THREE.RepeatWrapping;
    granitIle = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: v, bumpMap: v, bumpScale: 0.008, roughness: 0.96 }));
    granitIle.castShadow = granitIle.receiveShadow = true;
    granitIle.name = 'Granit du cap';
  }
  let rock = granitIle.clone();
  rock.rotation.y = seed * 1.7;
  return rock;
}
/** grappe de galets colorés (bord de l'eau) */
export function pebbles(seed: number) {
  if (hasModel('P_0')) { const g = model('P_0'); g.rotation.y = seed; return g; }
  const g = new THREE.Group(); const R = rng(seed + 17); const cols = [0x8e9096, 0xd8b48e, 0xe07a52, 0xc8c0b4, 0xb87452, 0xe8d6b4, 0x7a7c84];
  for (let k = 0; k < 7; k++) { const r = 0.06 + R() * 0.06; const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), plain(cols[Math.floor(R() * cols.length)], 0.75)); s.scale.set(1.25, 0.6, 1); const a = R() * 6.28, d = R() * 0.3; s.position.set(Math.cos(a) * d, r * 0.5, Math.sin(a) * d); s.rotation.y = R() * 3; s.castShadow = true; g.add(s); }
  return g;
}
/** mauvaises herbes : 3 sortes (touffe haute, rosette avec pissenlit, trèfle) — plus petites que le perso, une case */
export function weedTuft(seed: number) {
  if (!(window as any).__vieillesFleurs) { const g = herbe3d(seed); g.children[0].rotation.y = seed * 1.7; return g; }
  { const nm = 'W_' + ['tuft', 'flower', 'clover', 'dandelion', 'tuft'][Math.abs(Math.floor(seed)) % 5]; if (hasModel(nm)) { const g = model(nm); g.rotation.y = seed; return g; } }
  const g = new THREE.Group(); const R = rng(seed + 29); const kind = Math.abs(Math.floor(seed)) % 3;
  const gm = once('m:weed2', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  const blade = (h: number, w: number, bend: number, c0: number, c1: number) => { const ge = new THREE.PlaneGeometry(w, h, 1, 4); ge.translate(0, h / 2, 0); const pp = ge.attributes.position;
    for (let q = 0; q < pp.count; q++) { const t = pp.getY(q) / h; pp.setX(q, pp.getX(q) * (1 - t * 0.9)); pp.setZ(q, t * t * bend); }
    ge.computeVertexNormals(); return paint(ge, (v) => C(c0).lerp(C(c1), v.y / h)); };
  if (kind === 0) { for (let k = 0; k < 11; k++) { const h = 0.3 + R() * 0.22; const m = new THREE.Mesh(blade(h, 0.09, 0.12 + R() * 0.12, 0x3e7e2c, 0x8cc850), gm); const a = R() * 6.28, r = R() * 0.1; m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.y = a + Math.PI / 2 + (R() - 0.5); m.castShadow = true; g.add(m); } }
  else if (kind === 1) { const lm = plain(0x4e9a36, 0.75); for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.28 + R() * 0.3; const l = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 4), lm); l.scale.set(0.17, 0.025, 0.055); l.position.set(Math.cos(a) * 0.15, 0.04, Math.sin(a) * 0.15); l.rotation.set(0, -a, 0.3); l.castShadow = true; g.add(l); }
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.26, 5), lm); st.position.y = 0.13; g.add(st); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6), plain(0xffd23a, 0.7)); fl.scale.y = 0.6; fl.position.y = 0.27; g.add(fl); }
  else { const lm = plain(0x5aa83e, 0.75); for (let k = 0; k < 6; k++) { const a = R() * 6.28, r = 0.05 + R() * 0.13, hgt = 0.08 + R() * 0.1; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, hgt, 4), lm); st.position.set(Math.cos(a) * r, hgt / 2, Math.sin(a) * r); g.add(st);
      for (let q = 0; q < 3; q++) { const b = (q / 3) * 6.28 + a; const lf = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 4), lm); lf.scale.set(1, 0.25, 0.85); lf.position.set(st.position.x + Math.cos(b) * 0.04, hgt, st.position.z + Math.sin(b) * 0.04); lf.castShadow = true; g.add(lf); } } }
  return g;
}
/** pomme de pin : écailles en spirale sur un petit cœur */
export function pineCone(s = 1) {
  if (hasModel('F_pomme_pin')) { const g = model('F_pomme_pin'); g.scale.setScalar(s); return g; }
  const g = new THREE.Group(); const sc = plain(0x8a5632, 0.85), core = plain(0x6a3e22, 0.9);
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), core); c.scale.set(1, 1.6, 1); g.add(c);
  for (let k = 0; k < 26; k++) { const t = k / 26, y = -0.08 + t * 0.17, a = k * 2.4, r = 0.065 * Math.sin(Math.PI * (0.15 + t * 0.8)); const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), sc); e.scale.set(1, 0.45, 0.8); e.position.set(Math.cos(a) * r, y, Math.sin(a) * r); e.rotation.set(0, -a, -0.5); g.add(e); }
  g.scale.setScalar(s); g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; }); return g;
}

// ---------- objets de plage ----------
export function natureShell(kind: string) {
  { const nm = 'S_' + kind; if (hasModel(nm)) return model(nm); }
  const g = new THREE.Group();
  if (kind === 'etoile') { const sh = new THREE.Shape(); for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI * 2 + Math.PI / 2, r = k % 2 ? 0.05 : 0.15; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (!k) sh.moveTo(x, y); else sh.lineTo(x, y); }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 4 }); geo.rotateX(-Math.PI / 2); geo.translate(0, 0.03, 0); geo.computeVertexNormals();
    paint(geo, (v) => C(0xf07a50).lerp(C(0xffb08a), Math.min(1, Math.max(0, v.y * 12 - 0.4)))); g.add(mesh(geo, felt(0.2, 0.7, false)));
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + Math.PI / 2; const d = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), plain(0xfff0d8, 0.6)); d.position.set(Math.cos(a) * 0.08, 0.075, -Math.sin(a) * 0.08); g.add(d); } }
  else if (kind === 'conque') { const m = new THREE.Mesh(conchGeo(), sculptMat()); m.castShadow = true; m.name = 'sculpt'; g.add(m); }
  else if (kind === 'conque_old') { const pts: THREE.Vector2[] = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new THREE.Vector2(0.075 * Math.sin(Math.PI * Math.pow(t, 0.7)) * (1 - t * 0.4) + 0.004, -0.1 + t * 0.24)); }
    const geo = new THREE.LatheGeometry(pts, 18); const p = geo.attributes.position; for (let q = 0; q < p.count; q++) { const a = Math.atan2(p.getZ(q), p.getX(q)); const s = 1 + 0.18 * Math.max(0, Math.sin(p.getY(q) * 50 - a)); p.setX(q, p.getX(q) * s); p.setZ(q, p.getZ(q) * s); } geo.computeVertexNormals();
    paint(geo, (v) => C(0xf2dcb8).lerp(C(0xd89a6a), Math.max(0, Math.sin(v.y * 40)) * 0.5)); const m = mesh(geo, felt(0.15, 0.6, false), 0, 0.06, 0); m.rotation.z = Math.PI / 2 - 0.15; g.add(m);
    const lip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), plain(0xffb0b8, 0.5)); lip.scale.set(1, 0.6, 0.5); lip.position.set(-0.02, 0.06, 0.05); g.add(lip); }
  else { const col = kind === 'nacre' ? 0xf4f0ff : 0x6a9ee0; const geo = new THREE.SphereGeometry(0.13, 22, 10, 0, Math.PI, 0, Math.PI / 2);
    const p = geo.attributes.position; for (let q = 0; q < p.count; q++) { const a = Math.atan2(p.getZ(q), p.getX(q)); const rib = 1 + 0.06 * Math.abs(Math.sin(a * 9)); p.setX(q, p.getX(q) * rib); p.setY(q, p.getY(q) * 0.75 * rib); p.setZ(q, p.getZ(q) * rib); } geo.computeVertexNormals();
    paint(geo, (v, n) => { const a = Math.atan2(v.z, v.x); return C(col).multiplyScalar((0.8 + 0.25 * n.y) * (0.82 + 0.18 * Math.abs(Math.cos(a * 9)))); }); g.add(mesh(geo, felt(0.25, 0.5, false), 0, 0.005, -0.03));
    for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.02, 0.035), plain(col, 0.6)); ear.position.set(sx * 0.03, 0.01, -0.04); g.add(ear); } }
  return g;
}
/** trou à creuser : fissure en étoile + petites étincelles dorées */
export function digSpot() {
  const g = new THREE.Group(); const sh = new THREE.Shape(); const R = rng(3);
  for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI * 2, r = k % 2 ? 0.07 : 0.3 + R() * 0.06; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (!k) sh.moveTo(x, y); else sh.lineTo(x, y); }
  const crack = new THREE.Mesh(new THREE.ShapeGeometry(sh), plain(0x4a2e1c, 1)); crack.rotation.x = -Math.PI / 2; crack.position.y = 0.02; crack.receiveShadow = true; g.add(crack);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 18), plain(0x9a7050, 0.95)); rim.rotation.x = -Math.PI / 2; rim.scale.set(1, 1, 0.35); rim.position.y = 0.015; g.add(rim);
  const sp = once('m:spark', () => new THREE.MeshBasicMaterial({ color: 0xffe070, side: THREE.DoubleSide }));
  const star = () => { const s = new THREE.Shape(); for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI * 2, r = k % 2 ? 0.018 : 0.07; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (!k) s.moveTo(x, y); else s.lineTo(x, y); } return new THREE.ShapeGeometry(s); };
  for (const [x, y, z, s] of [[0.22, 0.32, 0.05, 1], [-0.2, 0.22, 0.1, 0.7], [0.05, 0.45, -0.1, 0.55]]) { const m = new THREE.Mesh(star(), sp); m.position.set(x, y, z); m.scale.setScalar(s); m.name = 'spark'; g.add(m); }
  return g;
}
/** branche tombée avec ses feuilles */
export function branchMesh() {
  if (hasModel('X_branche')) return model('X_branche');
  { const m = new THREE.Mesh(branchGeo(), sculptMat()); m.castShadow = true; m.name = 'sculpt'; const g = new THREE.Group(); g.add(m); return g; }
  const g = new THREE.Group(); const bm = plain(0x8a5a36, 0.9);
  const seg = (x0: number, z0: number, x1: number, z1: number, r: number) => { const L = Math.hypot(x1 - x0, z1 - z0); const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, L, 7), bm); c.rotation.z = Math.PI / 2; c.rotation.y = -Math.atan2(z1 - z0, x1 - x0); c.position.set((x0 + x1) / 2, r, (z0 + z1) / 2); c.castShadow = true; g.add(c); };
  seg(-0.3, 0.05, 0.05, -0.02, 0.035); seg(0.05, -0.02, 0.3, -0.12, 0.028); seg(0.05, -0.02, 0.22, 0.15, 0.022); seg(-0.12, 0.02, -0.02, 0.18, 0.018);
  for (const [x, z, a] of [[0.3, -0.12, 0.3], [0.24, 0.16, -0.6], [-0.02, 0.2, -1.2], [0.33, -0.08, 1.2]]) addLeaf(g, x, 0.05, z, a, 0.1, 0x5aa848);
  return g;
}

/** arbre sculpté d'une pièce (géométrie partagée par variante) + fruits posés à la surface du feuillage */
function sculptTree(kind: string, se: string, seed: number, fruit?: string) {
  const g = new THREE.Group(); const v = Math.abs(Math.floor(seed)) % 3; const R = rng(seed * 7 + 1);
  const geo = kind === 'pine' ? pineGeo(se, v) : treeGeo(kind, se, v, fruit); const m = lodMesh(geo, kind === 'pine' ? pineGeo(se, v, 1) : treeGeo(kind, se, v, fruit, 1), 24); g.add(m);
  const PS = kind === 'pine' ? [1.12, 1.3, 1.12] : [1, 1, 1]; m.scale.set(PS[0], PS[1], PS[2]);
  const fr = kind === 'pine' ? (se === 'automne' || se === 'hiver' ? 'pomme_pin' : undefined) : fruit ?? (kind === 'cherry' && se === 'ete' ? 'cerise' : undefined);
  if (fr && (se !== 'hiver' || fr === 'pomme_pin')) { const fg = new THREE.Group(); fg.name = 'fruits';
    if (kind === 'pine') { const tiers = geo.userData.tiers as [number, number, number][]; tiers.slice(0, 2).forEach(([y0, r], k) => { for (let q = 0; q < 2; q++) { const a = k * 1.3 + q * 3.1 + 0.4; const c = pineCone(0.9); c.position.set(Math.cos(a) * r * 0.86 * PS[0], (y0 + 0.02) * PS[1], Math.sin(a) * r * 0.86 * PS[2]); fg.add(c); } }); }
    else { const crown = geo.userData.crown; const cy = geo.userData.cy as number; const n = 8;
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + R() * 0.5, b = -0.3 + (k % 3) * 0.28; const p = surfacePoint(crown, 0, cy, 0, Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
        const f = fruitMesh(fr, 1.45); const dir = p.clone().sub(new THREE.Vector3(0, cy, 0)).normalize(); f.position.copy(p).addScaledVector(dir, 0.07); f.rotation.y = -a; fg.add(f); } }
    g.add(fg); }
  return g;
}

const palmCache = new Map<string, THREE.BufferGeometry>();
const frondMat = () => once('m:frond2', () => { const m = sculptMat().clone(); m.side = THREE.DoubleSide; return m; });
function palmTrunkGeo(v: number, lean: number) {
  const key = 'pt' + v; const hit = palmCache.get(key); if (hit) return hit;
  const H = 3.0; const curve = (t: number) => new THREE.Vector3(Math.sin(t * 1.3) * lean, t * H, 0);
  const segs = 64, rad = 16; const pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (let i = 0; i <= segs; i++) { const t = i / segs; const c = curve(t); const ring = 0.5 + 0.5 * Math.cos(t * 12 * Math.PI * 2); const r = (0.17 - t * 0.05) * (1 + ring * 0.07) * (t < 0.06 ? 1 + (0.06 - t) * 6 : 1);
    const cc = new THREE.Color(0xc09060).lerp(new THREE.Color(0x8a6038), (1 - ring) * 0.55);
    for (let j = 0; j <= rad; j++) { const a = (j / rad) * Math.PI * 2; pos.push(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r); col.push(cc.r, cc.g, cc.b); } }
  for (let i = 0; i < segs; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.userData.top = curve(1).add(new THREE.Vector3(0, 0.05, 0)); palmCache.set(key, g); return g;
}
/** palme douce : une nervure qui retombe, des folioles arrondies, pliée en V, dégradé de vert */
function frondGeo(seed: number) {
  const key = 'fr' + (seed % 4); const hit = palmCache.get(key); if (hit) return hit;
  const L = 1.55, N = 40, M = 6; const pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (let i = 0; i <= N; i++) { const t = i / N; const x = t * L, y = 0.18 * Math.sin(t * 2.6) - t * t * 0.95;
    const leaflet = 0.55 + 0.45 * Math.abs(Math.sin(t * 34)); const w = 0.32 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.04)) * leaflet;
    for (let j = 0; j <= M; j++) { const s = (j / M) * 2 - 1; const z = s * w; const fold = Math.abs(s) * w * 0.22; pos.push(x - Math.abs(s) * 0.04, y + fold, z);
      const c = new THREE.Color(0x3f9a4a).lerp(new THREE.Color(0x86d062), t * 0.8).multiplyScalar(0.85 + 0.15 * (1 - Math.abs(s))); col.push(c.r, c.g, c.b); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); palmCache.set(key, g); return g;
}

// ---------- modèles faits dans Blender (isle_trees.glb / isle_small.glb) ----------
const tintMats = new Map<string, THREE.Material>();
/** une seule teinte par sorte d'arbre et par saison (le relief et l'ombrage sont dans l'image cuite) */
function crownTint(kind: string, se: string, fruit?: string) {
  if (se === 'automne' && kind !== 'pine') return [0xe07a30, 0xd85a2a, 0xe8a832][Math.abs((fruit ?? kind).length) % 3];
  if (kind === 'cherry') return se === 'printemps' ? 0xffc4d6 : 0x3f9046;
  if (kind === 'fruit') return se === 'printemps' ? (fruit === 'peche' ? 0xf6b4c8 : 0x56a84a) : 0x43923f;
  if (kind === 'birch') return 0x86c050; if (kind === 'pine') return 0x3a8f5c;
  return se === 'printemps' ? 0x6cba48 : 0x5aa63e;
}
function tinted(m: THREE.Material, hex: number) { const k = (m as any).uuid + ':' + hex; let t = tintMats.get(k); if (!t) { t = m.clone(); (t as THREE.MeshStandardMaterial).color.setHex(hex); tintMats.set(k, t); } return t; }
export function blenderModel(name: string) { return hasModel(name) ? model(name) : null; }
function blenderTree(kind, se, seed, fruit) {
  const poufs = fruit === 'pousse_poufs';
  poufs && ((kind = 'round'), (fruit = 'poufs'));
  const name = `T_${kind}_${Math.abs(Math.floor(seed)) % 2}`;
  if (!hasModel(name)) return null;
  const hi = model(name),
    hex = crownTint(kind, se, fruit),
    anchors = [],
    g = new THREE.Group();
  let tgt = hi;
  if (hasModel(name + '_lo')) {
    const L = new THREE.LOD();
    ((L.name = 'lod'), L.addLevel(hi, 0), L.addLevel(model(name + '_lo'), 34), (tgt = L));
  }
  (g.add(tgt),
    tgt.scale.setScalar(0.86),
    g.traverse((o) => {
      const nm = o.name + (o.parent?.name ?? '');
      (/^fp\d/.test(o.name) && anchors.push(o),
        (o as any).isMesh &&
          ((o.castShadow = o.receiveShadow = true),
          nm.includes('crowncore')
            ? ((o as any).material = tinted((o as any).material, new THREE.Color(hex).multiplyScalar(0.92).getHex()))
            : nm.includes('crown') && ((o as any).material = tinted((o as any).material, hex)),
          nm.includes('snow') && (o.visible = false)));
    }));
  const fr = kind === 'pine' ? undefined : (fruit ?? (kind === 'cherry' && se === 'ete' ? 'cerise' : undefined));
  if (fr && (fr === 'citron' || hasModel('F_' + fr))) {
    g.updateMatrixWorld(true);
    const fg = new THREE.Group();
    fg.name = 'fruits';
    for (const a of anchors.slice(0, 3)) {
      const f = fr === 'citron' ? lemonOnTree() : model('F_' + fr),
        p = a.getWorldPosition(new THREE.Vector3()),
        h = new THREE.Vector3(p.x, 0, p.z),
        r0 = h.length();
      (h.normalize(), (f.rotation.y = 0.35), f.scale.multiplyScalar(poufs ? 1.7 : fr === 'cerise' ? 1.64 : 1.53));
      let index = fg.children.length,
        side = [-1, 0, 1][index];
      f.position.set(side * 0.59, side ? 1.65 : 2.365, side ? 0.925 : 0.86);
      let stalk = cyl(M(0x67512a), 0, 0.072, 0, 0.009, 0.071);
      stalk.rotation.z = 0.24;
      let leaf = sph(M(0x689335), 0.053, 0.133, 0, 0.065, 0.016, 0.034);
      leaf.rotation.z = 0.34;
      let twig = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.098, 0), new THREE.Vector3(-0.012, 0.162, -0.025), new THREE.Vector3(-0.035, 0.184, -0.117)]),
          7,
          0.008,
          5,
          false,
        ),
        M(0x71412b),
      );
      let blade = sph(M(0x528734), -0.075, 0.155, -0.026, 0.082, 0.021, 0.044);
      blade.rotation.z = -0.42;
      blade.rotation.y = 0.4;
      f.add(twig, leaf, blade);
      fg.add(f);
    }
    g.add(fg);
  }
  return g;
}

// --- ajouts reportés depuis le HTML (21/12) ---
export function atelierIle(type, w = 1.74, col = 0xf5dfbd) {
  const g = new THREE.Group(),
    wood = M(0x754028),
    oak = M(0xba7843),
    end = M(0xe4ae6d),
    iron = M(0x313236),
    cream = M(col),
    gold = M(0xdeae57);
  function put(x) {
    g.add(x);
    return x;
  }
  const box_ = (m, x, y, z, a, b, c, r = 0.018) => put(rbox(m, x, y, z, a, b, c, r));
  const post = (m, x, y, z, r, h) => put(cyl(m, x, y, z, r, h));
  const rail = (m, x, y, z, r, h, axis = 'z') => {
    let u = post(m, x, 0, z, r, h);
    u.position.y = y;
    u.rotation[axis] = Math.PI / 2;
    return u;
  };
  const ball = (m, ...p) => put((sph as any)(m, ...(p as any)));
  if (type === 'rondins') {
    let l = w / 2 - 0.07,
      N = Math.round(w / 0.62);
    for (let x of [-l, l]) {
      for (let z of [-0.235, 0.235]) {
        let h = z < 0 ? 0.91 : 0.58;
        post(wood, x, 0, z, 0.062, h);
        post(end, x, h, z, 0.054, 0.007);
      }
      rail(wood, x, 0.56, 0, 0.048, 0.5, 'x');
    }
    for (let [y, z] of [
      [0.28, 0.21],
      [0.28, -0.21],
      [0.854, -0.23],
    ])
      rail(wood, 0, y, z, 0.057, 2 * l);
    for (let i = 1; i < N * 3; i++) post(wood, (i / (N * 3) - 0.5) * 2 * l, 0.3, -0.23, 0.032, 0.55);
    let a = (w - 0.27) / N;
    for (let i = 0; i < N; i++) {
      let x = a * (i - (N - 1) / 2);
      box_(cream, x, 0.342, 0.038, a - 0.052, 0.104, 0.4, 0.046);
      box_(M(0xd0a47d), x, 0.387, 0.038, a - 0.018, 0.008, 0.435, 0.022);
    }
  } else if (type === 'diner') {
    box_(iron, 0, 0.04, 0, 1.52, 0.23, 0.64);
    box_(cream, 0, 0.27, 0.09, 1.58, 0.16, 0.51, 0.075);
    for (let i = -3; i <= 3; i++) box_(i % 2 ? cream : M(0xffefd2), i * 0.223, 0.29, -0.25, 0.211, 0.68, 0.15, 0.024);
    for (let x of [-0.824, 0.824]) box_(cream, x, 0.21, 0, 0.1, 0.4, 0.68, 0.044);
  } else if (type === 'commode' || type === 'armoire') {
    let h = type === 'commode' ? 0.8 : 1.55,
      d = h < 1 ? 1.54 : 0.81;
    for (let x of [-1, 1]) for (let z of [-0.29, 0.29]) post(iron, x * (d / 2 - 0.04), 0, z, 0.035, h + 0.1);
    box_(wood, 0, 0.12, 0, d - 0.1, h - 0.1, 0.58);
    box_(oak, 0, h, 0, d, 0.066, 0.64);
    for (let i = 0; i < (h < 1 ? 3 : 2); i++) {
      let x = h < 1 ? 0 : (i - 0.5) * 0.33,
        y = h < 1 ? 0.145 + i * 0.28 : 0.16;
      box_(oak, x, y, 0.3, h < 1 ? d - 0.18 : 0.3, h < 1 ? 0.25 : 1.27, 0.045, 0.009);
      if (h < 1) for (let k of [-0.4, 0.4]) box_(iron, k, y + 0.13, 0.34, 0.23, 0.028, 0.04, 0.008);
      else box_(iron, x * 0.43, 0.78, 0.34, 0.023, 0.24, 0.035, 0.008);
    }
  } else if (type === 'lanterne') {
    for (let y of [0, 0.12, 0.66]) box_(wood, 0, y, 0, 0.46, 0.046, 0.46);
    box_(M(0xffe6a3, 0.8, { emissive: 0x80521e }), 0, 0.16, 0, 0.35, 0.51, 0.35);
    for (let x of [-0.2, 0.2]) for (let z of [-0.2, 0.2]) post(wood, x, 0.04, z, 0.022, 0.76);
    for (let y of [0.23, 0.31, 0.59]) box_(oak, 0, y, 0, 0.388, 0.019, 0.388, 0.009);
  } else if (type === 'champignon') {
    put(cyl(M(0xffe1b4), 0, 0, 0, 0.17, 0.42, 0.112));
    ball(cream, 0, 0.43, 0, 0.37, 0.23, 0.37);
    for (let i = 0; i < 7; i++) {
      let t = (i * 6.283) / 7;
      ball(M(0xffefcf), 0.25 * Math.cos(t), 0.581, 0.25 * Math.sin(t), 0.054, 0.019, 0.054);
    }
    ball(M(0xffefcf), 0, 0.65, 0, 0.067, 0.017, 0.067);
  } else if (type === 'livres') {
    for (let i = 0; i < 5; i++) {
      let o = new THREE.Group(),
        m = M([0x824238, 0x446764, 0xcb8d40, 0x38435c, 0x8c3541][i]);
      for (let y of [0, 0.085]) o.add(box(m, 0, y, 0, 0.5, 0.014, 0.37));
      o.add(box(end, 0, 0.041, 0, 0.47, 0.074, 0.35), box(m, 0, 0.041, 0.18, 0.5, 0.09, 0.024));
      for (let x of [-0.2, 0.2]) o.add(box(gold, x, 0.041, 0.194, 0.013, 0.08, 0.008));
      o.rotation.y = 0.27 * Math.sin(i * 4);
      o.position.y = 0.01 + i * 0.1;
      put(o);
    }
  } else if (type === 'cadeaux') {
    for (let [x, z, size, color] of [
      [-0.16, -0.1, 0.42, 0xba2427],
      [0.22, 0.05, 0.31, 0x29664a],
      [-0.07, 0.23, 0.21, 0xffe6c6],
    ]) {
      let m = M(color),
        ribbon = color === 0xffe6c6 ? M(0xd43727) : gold;
      box_(m, x, 0.014, z, size, size, size, 0.012);
      box_(m, x, size * 0.81, z, size + 0.024, size * 0.18, size + 0.024, 0.012);
      for (let t of [0, Math.PI / 2]) {
        let band = put(box(ribbon, x, size * 0.52, z, size * 0.14, size + 0.026, size + 0.045));
        band.rotation.y = t;
      }
      for (let k of [-1, 1]) {
        let loop = put(new THREE.Mesh(new THREE.TorusGeometry(size * 0.108, size * 0.032, 6, 14), ribbon));
        loop.position.set(x + k * size * 0.105, size * 1.14, z);
        loop.rotation.z = k * 0.4;
      }
    }
  } else if (type === 'ours') {
    const fur = M(0xab6846),
      sn = M(0xefc798);
    ball(fur, 0, 0.32, 0, 0.24, 0.307, 0.185);
    ball(sn, 0, 0.309, 0.077, 0.184, 0.236, 0.127);
    ball(fur, 0, 0.69, 0, 0.29, 0.26, 0.23);
    ball(sn, 0, 0.632, 0.19, 0.132, 0.096, 0.073);
    ball(iron, 0, 0.665, 0.265, 0.045, 0.032, 0.02);
    for (let k of [-1, 1]) {
      ball(fur, k * 0.213, 0.878, 0, 0.099);
      ball(sn, k * 0.213, 0.878, 0.064, 0.061, 0.061, 0.03);
      ball(iron, k * 0.105, 0.734, 0.208, 0.023);
      ball(M(0xffffff), k * 0.105 + 0.005, 0.74, 0.23, 0.006);
      ball(fur, k * 0.205, 0.132, 0.172, 0.137, 0.134, 0.18);
      ball(sn, k * 0.205, 0.13, 0.313, 0.094, 0.084, 0.034);
      ball(fur, k * 0.245, 0.34, 0, 0.086, 0.173, 0.1).rotation.z = k * 0.38;
      ball(M(0xa32a32), k * 0.061, 0.47, 0.147, 0.069, 0.049, 0.043);
    }
    ball(M(0xc7383a), 0, 0.473, 0.18, 0.036);
  } else if (type === 'bambou') {
    for (let i = -6; i <= 6; i++) {
      let x = i * 0.14,
        m = M(i % 2 ? 0xa9a95a : 0xc2b875);
      post(m, x, 0, 0, 0.067, 1.1);
      post(end, x, 1.1, 0, 0.058, 0.006);
      for (let y of [0.23, 0.7]) post(M(0x878048), x, y + (i % 3) * 0.045, 0, 0.07, 0.02);
    }
    for (let y of [0.16, 0.9]) rail(wood, 0, y, 0.083, 0.045, 1.82);
  } else if (type === 'horloge') {
    let blue = M(0x244775);
    box_(blue, 0, 0.02, 0, 0.55, 0.08, 0.28);
    rail(blue, 0, 0.406, 0, 0.366, 0.15, 'x');
    rail(M(0xffedc5), 0, 0.406, 0.08, 0.314, 0.03, 'x');
    for (let i = 0; i < 12; i++) {
      let t = (i * Math.PI) / 6;
      put(box(blue, 0.266 * Math.sin(t), 0.406 + 0.266 * Math.cos(t), 0.099, 0.012, 0.05, 0.01)).rotation.z = -t;
    }
    for (let [period, h] of [
      [1, 0.236],
      [12, 0.16],
    ]) {
      let hub = new THREE.Group();
      hub.position.set(0, 0.406, 0.112);
      hub.add(box(blue, 0, h / 2, 0, 0.022, h, 0.014));
      hub.name = 'aiguille22';
      hub.userData.period = period;
      g.add(hub);
    }
    ball(gold, 0, 0.406, 0.13, 0.03);
  } else if (type === 'tonneau') {
    for (let i = 0; i < 16; i++) {
      let t = (i * Math.PI) / 8;
      put(box(i % 2 ? oak : wood, 0.303 * Math.sin(t), 0.41, 0.303 * Math.cos(t), 0.121, 0.82, 0.04)).rotation.y = t;
    }
    post(end, 0, 0.785, 0, 0.29, 0.02);
    for (let y of [0.05, 0.19, 0.59, 0.73]) post(iron, 0, y, 0, 0.347, 0.048);
  } else if (type === 'bibliotheque') {
    box_(wood, 0, 0, -0.17, 1.53, 1.47, 0.05);
    for (let x of [-0.745, 0.745]) box_(oak, x, 0, 0, 0.07, 1.47, 0.42);
    for (let i = 0; i < 4; i++) {
      let y = i * 0.47;
      box_(oak, 0, y, 0, 1.61, 0.062, 0.46);
      if (i === 3) continue;
      for (let k = 0; k < 12; k++) {
        let x = k * 0.115 - 0.632,
          h = 0.24 + 0.11 * Math.abs(Math.sin(k * 57 + i));
        put(box(M([0x713239, 0x4a7263, 0xba9042, 0x344459, 0x8c5635][(i * 4 + k) % 5]), x, y + 0.068 + h / 2, 0.016, 0.105, h, 0.302));
        put(box(gold, x, y + 0.035 + h, 0.17, 0.1, 0.012, 0.007));
      }
    }
  } else if (type.startsWith('tapis')) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 384;
    let c = canvas.getContext('2d');
    for (let x = 0; x < 8; x++)
      for (let y = 0; y < 8; y++) {
        c.fillStyle =
          type === 'tapissauge'
            ? '#ebd9b6'
            : type === 'tapispatch'
              ? ['#ee938a', '#94c6b5', '#e7c576', '#f4e3bf', '#739da2'][(x + y * 3 + Math.floor(x / 2) * Math.floor(y / 2)) % 5]
              : y % 2
                ? '#fff5de'
                : '#415163';
        c.fillRect(x * 48, y * 48, 48, 48);
        if (type === 'tapissauge') {
          c.save();
          c.translate(x * 48 + 24, y * 48 + 24);
          c.rotate((x + y) % 2 ? 0.66 : -0.66);
          c.fillStyle = (x + y) % 2 ? '#7b9553' : '#4c7348';
          c.beginPath();
          c.ellipse(0, 0, 10, 23, 0, 0, 7);
          c.fill();
          c.fillStyle = '#e3d8ac';
          c.fillRect(0, -18, 1, 42);
          c.restore();
        }
      }
    c.strokeStyle = '#644733';
    c.lineWidth = 7;
    c.strokeRect(0, 0, 384, 384);
    c.strokeStyle = '#fff4c6';
    c.lineWidth = 3;
    c.setLineDash([5, 4]);
    c.strokeRect(8, 8, 368, 368);
    let tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    put(box(new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }), 0, 0.01, 0, 1.88, 0.018, 1.88));
  } else if (type === 'ammonite') {
    post(wood, 0, 0, 0, 0.393, 0.083);
    post(oak, 0, 0.083, 0, 0.37, 0.025);
    post(iron, 0, 0.1, 0, 0.017, 0.325);
    box_(gold, 0, 0.02, 0.39, 0.189, 0.053, 0.012, 0.003);
    for (let i = 0; i < 78; i++) {
      let t = i * 0.172,
        r = 0.029 * Math.exp(0.167 * t);
      let rib = ball(M(i % 3 ? 0xb89767 : 0xc2a677), r * Math.cos(t), 0.51 + r * Math.sin(t), 0, r * 0.39 + 0.01, r * 0.184 + 0.014, r * 0.39 + 0.02);
      rib.rotation.z = t + 0.16;
    }
  } else if (type === 'retro') {
    box_(iron, 0, 0.018, 0, 0.74, 0.064, 0.53);
    post(iron, 0, 0.07, 0, 0.095, 0.57);
    box_(M(0xb9c0c6, 0.4, { metalness: 0.45 }), 0, 0.63, 0, 1.49, 0.044, 0.74, 0.06);
    box_(M(0xd54239), 0, 0.682, 0, 1.46, 0.036, 0.71, 0.055);
  } else if (type === 'table') {
    for (let x of [-0.75, 0.75]) for (let z of [-0.31, 0.31]) box_(iron, x, 0, z, 0.055, 0.69, 0.055, 0.009);
    for (let z of [-0.31, 0.31]) box_(iron, 0, 0.61, z, 1.54, 0.06, 0.055);
    for (let i = -1; i <= 1; i++) box_(i ? oak : end, 0, 0.69, i * 0.275, 1.79, 0.069, 0.254);
  }
  return g;
}
