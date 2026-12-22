import * as THREE from 'three';
import type { Season } from '../core/data';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { treeGeo, pineGeo, bushGeo, rockGeo, sculptMat, surfacePoint, lodMesh, branchGeo, conchGeo } from './sculpt';
import { model, hasModel } from './models';
import { rocher3d } from './roches3d';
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
export function natureRock(seed: number, variant?: string) { const m = rocher3d(seed, variant); m.rotation.y = seed * 1.7; return m; }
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
