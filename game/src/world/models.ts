import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
/** les GLB sont compressés (meshopt + quantification) : on remet les attributs en Float32 pour que le reste du code reste inchangé */
function dequant(g: THREE.BufferGeometry) { for (const [k, a] of Object.entries(g.attributes) as [string, any][]) { if (a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array)) { const n = a.count, s = a.itemSize, out = new Float32Array(n * s); for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) out[i * s + j] = a.getComponent ? a.getComponent(i, j) : (j === 0 ? a.getX(i) : j === 1 ? a.getY(i) : j === 2 ? a.getZ(i) : a.getW(i)); g.setAttribute(k, new THREE.BufferAttribute(out, s)); } } }


/** supprime le « clignotement » des surfaces confondues : les petits morceaux plats (vitres, cadres, décors peints)
 *  posés exactement sur une autre surface du même modèle sont avancés de 2 mm le long de leur normale */
function unZFight(g: THREE.BufferGeometry) {
  const pos = g.attributes.position as THREE.BufferAttribute; if (!pos || pos.count > 60000) return;
  const idx = g.index ? Array.from(g.index.array as any as number[]) : [...Array(pos.count).keys()]; const nt = idx.length / 3; if (nt < 2) return;
  // 1) sommets soudés par position → composantes connexes
  const key = (i: number) => `${Math.round(pos.getX(i) * 2000)},${Math.round(pos.getY(i) * 2000)},${Math.round(pos.getZ(i) * 2000)}`;
  const weld = new Map<string, number>(); const vid = new Int32Array(pos.count); for (let i = 0; i < pos.count; i++) { const k = key(i); let w = weld.get(k); if (w === undefined) { w = weld.size; weld.set(k, w); } vid[i] = w; }
  const par = new Int32Array(weld.size).map((_, i) => i); const find = (x: number): number => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let t = 0; t < nt; t++) { const a = find(vid[idx[3 * t]]), b = find(vid[idx[3 * t + 1]]), c = find(vid[idx[3 * t + 2]]); par[b] = a; par[find(c)] = a; }
  // 2) plan de chaque triangle
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  const plane = (t: number) => { A.fromBufferAttribute(pos, idx[3 * t]); B.fromBufferAttribute(pos, idx[3 * t + 1]); C.fromBufferAttribute(pos, idx[3 * t + 2]); N.subVectors(B, A).cross(C.sub(A)); const l = N.length(); if (l < 1e-10) return null; N.divideScalar(l); return { n: N.clone(), d: N.dot(A), area: l / 2 }; };
  const comp = new Map<number, { tris: number[]; plane: string | null; n: THREE.Vector3 | null; area: number }>(); const planes = new Map<string, Set<number>>();
  for (let t = 0; t < nt; t++) { const r = find(vid[idx[3 * t]]); const p = plane(t); let c = comp.get(r); if (!c) { c = { tris: [], plane: undefined as any, n: null, area: 0 }; comp.set(r, c); } c.tris.push(t); if (!p) continue; c.area += p.area;
    const pk = `${Math.round(p.n.x * 50)},${Math.round(p.n.y * 50)},${Math.round(p.n.z * 50)},${Math.round(p.d * 400)}`;
    if (c.plane === undefined) { c.plane = pk; c.n = p.n; } else if (c.plane !== pk) c.plane = null;
    let s = planes.get(pk); if (!s) { s = new Set(); planes.set(pk, s); } s.add(r); }
  // 3) composante entièrement plate qui partage son plan avec une autre composante plus grande → on l'avance
  const moved = new Set<number>(); let changed = false;
  for (const [r, c] of comp) { if (!c.plane || !c.n) continue; const sharers = planes.get(c.plane); if (!sharers || sharers.size < 2) continue;
    const bigger = [...sharers].some((o) => o !== r && (comp.get(o)!.area > c.area || (comp.get(o)!.area === c.area && o < r))); if (!bigger) continue;
    for (const t of c.tris) for (let q = 0; q < 3; q++) { const v = idx[3 * t + q]; if (moved.has(v)) continue; moved.add(v); pos.setXYZ(v, pos.getX(v) + c.n.x * 0.002, pos.getY(v) + c.n.y * 0.002, pos.getZ(v) + c.n.z * 0.002); changed = true; } }
  if (changed) pos.needsUpdate = true;
}

// Modèles 3D libres (CC0) : Tiny Treats (parc, maison, cuisine), KayKit (meubles), Quaternius (nature).
const lib = new Map<string, THREE.Object3D>();
export const SETS = ['nature', 'park', 'house', 'kitchen', 'furniture', 'stylized', 'isle_trees', 'isle_small', 'chars', 'anim', 'fossils', 'accs', 'bees', 'flowers', 'buildings', 'statues', 'garden', 'bridge', 'bushes', 'skel', 'habitants'];
export const hasModel = (n: string) => lib.has(n);
/** copie brute (repère d'origine conservé : pivots des bras, centre de la tête…) */
export function rawModel(n: string) { const o = lib.get(n)!.clone(true); o.position.set(0, 0, 0); o.traverse((m: any) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }
export async function loadModels(base = './', onProgress?: (n: number) => void) {
  // textures décodées sans réseau (createImageBitmap sur le Blob) : compatible avec les pages protégées
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); let done = 0;
  loader.register((parser: any) => ({ name: 'inline_textures', loadTexture(idx: number) {
    const tex = parser.json.textures[idx]; const src = tex.source ?? tex.extensions?.EXT_texture_webp?.source; if (src === undefined) return null;
    const img = parser.json.images[src]; if (img.bufferView === undefined) return null;
    return parser.getDependency('bufferView', img.bufferView).then(async (buf: ArrayBuffer) => {
      // décodage via <img> puis copie dans un canvas (≤ 2048 px) : marche sur toutes les cartes graphiques
      const blob = new Blob([buf], { type: img.mimeType || 'image/webp' }); let src: CanvasImageSource; let w = 0, h = 0;
      // pas d'URL « blob: » : Chrome les bloque quand le jeu est ouvert en fichier (double-clic) → tout devenait blanc
      const bmp = await createImageBitmap(blob); src = bmp; w = bmp.width; h = bmp.height;
      const k = Math.min(1, 2048 / Math.max(w, h)); const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
      cv.getContext('2d')!.drawImage(src, 0, 0, cv.width, cv.height);
      const t = new THREE.CanvasTexture(cv); t.flipY = false; t.needsUpdate = true;
      const sm = tex.sampler !== undefined ? parser.json.samplers?.[tex.sampler] : null; t.wrapS = sm?.wrapS === 33071 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = sm?.wrapT === 33071 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      return t;
    });
  } }) as any);
  await Promise.all(SETS.map(async (s) => {
    const inline: string | undefined = (window as any).__GLB?.[s];
    let g: any;
    if (inline) { const b64 = inline.slice(inline.indexOf(',') + 1); const bin = atob(b64); let buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      // 10.8 : modèles compressés en gzip dans la page (scripts_single.mjs) → décompression sans réseau
      if (inline.startsWith('data:application/gzip')) buf = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      g = await loader.parseAsync(stripWebpExt(buf.buffer), ''); }
    else { try { g = await loader.loadAsync(base + s + '.glb'); } catch { console.warn('modèles absents :', s); onProgress?.(++done / SETS.length); return; } }
    for (const c of [...g.scene.children]) {
      bakeQuant(c);
      c.traverse((o: any) => {
        if (o.isMesh) {
          dequant(o.geometry); if (['nature', 'park', 'house', 'kitchen', 'furniture', 'stylized'].includes(s)) unZFight(o.geometry); o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
          o.castShadow = true; o.receiveShadow = true;
          const m = o.material as THREE.MeshStandardMaterial;
          if (m.map) { m.map.anisotropy = 4; }
          if (m.transparent || (m.map && /Leaf|Leaves|Flowers|Grass/i.test(m.map.name + m.name))) { m.alphaTest = 0.45; m.transparent = false; m.side = THREE.DoubleSide; }
          m.roughness = Math.max(0.55, m.roughness ?? 0.8); m.metalness = 0;
        }
      });
      c.position.set(0, 0, 0); lib.set(c.name, c);
    }
    onProgress?.(++done / SETS.length);
  }));
}
/** la quantification range une échelle/translation dans chaque maillage : on la cuit dans la géométrie
 *  (les enfants gardent leur place) pour que le code qui règle position/échelle des pièces reste juste */
function bakeQuant(root: THREE.Object3D) {
  const meshes: THREE.Mesh[] = []; root.traverse((o: any) => { if (o.isMesh) meshes.push(o); });
  for (const m of meshes) {
    m.updateMatrix(); const M = m.matrix.clone(); if (M.equals(new THREE.Matrix4())) continue;
    m.geometry = m.geometry.clone(); dequant(m.geometry); m.geometry.applyMatrix4(M);
    for (const ch of m.children) ch.applyMatrix4(M);
    m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1); m.updateMatrix();
  }
}
/** retire l'extension EXT_texture_webp du GLB : nos textures sont alors décodées par notre propre code (sans URL blob) */
function stripWebpExt(ab: ArrayBuffer): ArrayBuffer {
  const dv = new DataView(ab); const jl = dv.getUint32(12, true); const js = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jl)));
  for (const t of js.textures ?? []) { const e = t.extensions?.EXT_texture_webp; if (e) { if (t.source === undefined) t.source = e.source; delete t.extensions.EXT_texture_webp; } }
  for (const k of ['extensionsUsed', 'extensionsRequired']) if (js[k]) js[k] = js[k].filter((x: string) => x !== 'EXT_texture_webp');
  let txt = JSON.stringify(js); while (new TextEncoder().encode(txt).length % 4) txt += ' ';
  const jb = new TextEncoder().encode(txt); const rest = new Uint8Array(ab, 20 + jl); const out = new Uint8Array(20 + jb.length + rest.length); const o = new DataView(out.buffer);
  out.set(new Uint8Array(ab, 0, 12)); o.setUint32(8, out.length, true); o.setUint32(12, jb.length, true); o.setUint32(16, 0x4e4f534a, true); out.set(jb, 20); out.set(rest, 20 + jb.length); return out.buffer;
}
export const has = (name: string) => lib.has(name);
/** copie d'un modèle, mise à l'échelle pour que sa plus grande taille horizontale = width (si donné) */
export function model(name: string, opts: { width?: number; height?: number; scale?: number; tint?: number; tintAmt?: number; lighten?: number } = {}): THREE.Object3D {
  const src = lib.get(name); const g = new THREE.Group(); g.name = name;
  if (!src) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial({ color: 0xff00ff })); b.position.y = 0.25; g.add(b); return g; }
  const c = src.clone(true);
  if (opts.tint !== undefined || opts.lighten) c.traverse((o: any) => { if (o.isMesh) { const m = (o.material as THREE.MeshStandardMaterial).clone(); if (opts.tint !== undefined) m.color.lerp(new THREE.Color(opts.tint), opts.tintAmt ?? 0.5); if (opts.lighten) m.color.multiplyScalar(opts.lighten); o.material = m; } });
  g.add(c);
  let s = opts.scale ?? 1;
  if (opts.width || opts.height) { const b = new THREE.Box3().setFromObject(c); const sz = b.getSize(new THREE.Vector3()); if (opts.width) s = opts.width / Math.max(sz.x, sz.z); if (opts.height) s = opts.height / sz.y; }
  c.scale.setScalar(s);
  const b2 = new THREE.Box3().setFromObject(c); c.position.y -= b2.min.y; // posé au sol
  return g;
}
/** recolorer les matériaux dont la couleur ressemble à `from` (ex. toit orange → bleu) */
export function recolor(obj: THREE.Object3D, pick: (c: THREE.Color, m: THREE.Material) => boolean, to: number) {
  obj.traverse((o: any) => { if (o.isMesh) { const m = o.material as THREE.MeshStandardMaterial; if (pick(m.color, m)) { const n = m.clone(); n.color.setHex(to); if (n.map) n.color.multiplyScalar(1.6); o.material = n; } } });
}
