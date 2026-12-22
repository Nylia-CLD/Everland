import * as THREE from 'three';
import { itemMesh } from '../world/props';
import { toolMesh, Toy } from '../actors/toy';
import { drawSprite } from '../world/spriteobj';
import { itemDef, FISH, BUGS } from '../core/data';

// Icônes d'objets rendues en 3D (mêmes modèles que dans le jeu), dessinées dans des <canvas>.
const SIZE = 128; let R: THREE.WebGLRenderer | null = null; let scene: THREE.Scene, cam: THREE.PerspectiveCamera;
const cache = new Map<string, HTMLCanvasElement>();
function setup() {
  R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(SIZE, SIZE, false); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping;
  scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xfffaf0, 0xb8a890, 1.1)); const d = new THREE.DirectionalLight(0xfff6e6, 2.4); d.position.set(-2, 3.5, 4); scene.add(d);
  cam = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
}
function render(id: string): HTMLCanvasElement {
  if (!R) setup();
  if (id.startsWith('tool:')) { const m = toolMesh(id.slice(5)); m.rotation.set(0.2, -0.6, -0.75); const b = new THREE.Box3().setFromObject(m); const ctr = b.getCenter(new THREE.Vector3()); const sz = b.getSize(new THREE.Vector3()); const r = Math.max(sz.x, sz.y, sz.z) || 0.3; const wr = new THREE.Group(); m.position.sub(ctr); wr.add(m); scene.add(wr); cam.position.set(0, 0, r * 1.9); cam.lookAt(0, 0, 0); const undo = toonify(wr); R!.render(scene, cam); undo(); scene.remove(wr); return inkOutline(R!.domElement); }
  const def = itemDef(id); const c = [...FISH, ...BUGS].find((x) => x.id === id);
  const m = itemMesh(id, def, c?.look, c?.size); if (def.kind === 'fish') m.rotation.y = Math.PI / 2;
  const profil = ['escargot', 'chenille', 'scorpion', 'mante', 'mante_orchidee', 'fourmi', 'bernard', 'bernard_rose', 'ermite', 'ermite_rose'].includes(id);   // plus parlants de trois quarts que vus de dessus
  // objets plats (plats cuisinés, assiettes, tapis…) : vus plus d'en haut, sinon on ne voit qu'une fine ellipse (23/12)
  const s0 = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()), plat = def.kind !== 'bug' && def.kind !== 'fish' && def.kind !== 'furniture' && def.kind !== 'fossil' && s0.y < 0.42 * Math.max(s0.x, s0.z);
  m.rotation.x += profil ? 0.4 : def.kind === 'bug' || def.kind === 'shell' ? 0.95 : def.kind === 'fossil' ? (id === 'crane' ? 0.3 : 0.75) : plat ? 0.85 : 0.35; m.rotation.y += profil ? 0.95 : def.kind === 'bug' ? Math.PI + 0.35 : def.kind === 'fossil' ? 0.25 : id === 'hippocampe' ? -1.3 : -0.5;
  const b = new THREE.Box3().setFromObject(m); const ctr = b.getCenter(new THREE.Vector3()); const sz = b.getSize(new THREE.Vector3()); const r = Math.max(sz.x, sz.y, sz.z) || 0.3;
  m.position.sub(ctr); scene.add(m);
  cam.position.set(0, r * 0.35, r * 2.3); cam.lookAt(0, 0, 0);
  const undo = toonify(m); R!.render(scene, cam); undo(); scene.remove(m);
  return inkOutline(R!.domElement);
}

// ---------- style « dessin » (21/12) : ombres en aplats doux + contour coloré, comme une illustration ----------
let RAMP: THREE.DataTexture | null = null;
function ramp() {
  if (RAMP) return RAMP;
  // 4 tons : ombre, demi-teinte, lumière, reflet (les écarts restent doux pour ne pas faire « plastique »)
  const v = [150, 214, 255]; /* 3 tons francs : ombre, couleur, lumière (style dessin, 22/12) */ const d = new Uint8Array(v.length * 4);
  v.forEach((x, i) => d.set([x, x, x, 255], i * 4));
  RAMP = new THREE.DataTexture(d, v.length, 1, THREE.RGBAFormat); RAMP.minFilter = RAMP.magFilter = THREE.NearestFilter; RAMP.needsUpdate = true; return RAMP;
}
const TOON = new WeakMap<THREE.Material, THREE.Material>();

/** passe les matériaux en « dessin » le temps du rendu, puis remet les vrais (les modèles peuvent être partagés avec le monde) */
function toonify(root: THREE.Object3D) {
  const back: [any, any][] = [];
  root.traverse((o: any) => {
    if (!o.isMesh || !o.material) return;
    const conv = (m: any) => {
      if (!m || m.isMeshToonMaterial) return m; let t = TOON.get(m);
      if (!t) {
        const c = (m.color ? m.color.clone() : new THREE.Color(0xffffff)); t = new THREE.MeshToonMaterial({ color: c, map: m.map ?? null, gradientMap: ramp(), vertexColors: !!m.vertexColors, transparent: !!m.transparent, opacity: m.opacity ?? 1, alphaTest: m.alphaTest ?? 0, side: m.side ?? THREE.FrontSide, emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0), emissiveMap: m.emissiveMap ?? null });
        TOON.set(m, t);
      }
      return t;
    };
    back.push([o, o.material]); o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
  });
  return () => { for (const [o, m] of back) o.material = m; };
}
/** aplats « dessin » (22/12) : légère douceur, puis la luminosité ramenée à 4 paliers (la teinte et la saturation restent), sans grain */
function celShade(src: HTMLCanvasElement): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = cv.height = SIZE; const c = cv.getContext('2d', { willReadFrequently: true })!;
  c.filter = 'blur(1.3px) saturate(1.12)'; c.drawImage(src, 0, 0); c.filter = 'none';
  const im = c.getImageData(0, 0, SIZE, SIZE), d = im.data, B = [0.42, 0.64, 0.84, 1];
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue; const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b); if (!mx) continue;
    const v = mx / 255; let q = B[B.length - 1]; for (const t of B) if (v <= t + 0.06) { q = t; break; }
    const k = (q * 255) / mx; d[i] = Math.min(255, r * k); d[i + 1] = Math.min(255, g * k); d[i + 2] = Math.min(255, b * k);
  }
  c.putImageData(im, 0, 0);
  c.globalCompositeOperation = 'destination-in'; c.drawImage(src, 0, 0); c.globalCompositeOperation = 'source-over'; // bords nets : la silhouette d'origine
  return cv;
}
/** contour : la forme redessinée en plus foncé tout autour (couleur de l'objet, pas du noir), puis l'objet par-dessus */
function inkOutline(src: HTMLCanvasElement) {
  src = celShade(src);
  const cv = document.createElement('canvas'); cv.width = cv.height = SIZE; const c = cv.getContext('2d')!;
  const sh = document.createElement('canvas'); sh.width = sh.height = SIZE; const s = sh.getContext('2d')!;
  s.filter = 'brightness(0.42) saturate(1.5)'; s.drawImage(src, 0, 0); s.filter = 'none';
  // aplatit la couleur du contour (pas de détails dedans)
  s.globalCompositeOperation = 'source-atop'; s.fillStyle = 'rgba(60,38,22,0.55)'; s.fillRect(0, 0, SIZE, SIZE); s.globalCompositeOperation = 'source-over';
  const r = 3.4; for (let a = 0; a < 20; a++) c.drawImage(sh, Math.cos((a / 20) * Math.PI * 2) * r, Math.sin((a / 20) * Math.PI * 2) * r);
  c.drawImage(src, 0, 0);
  // petit reflet peint en haut à gauche (seulement sur l'objet)
  c.globalCompositeOperation = 'source-atop';
  const g = c.createRadialGradient(SIZE * 0.36, SIZE * 0.3, 0, SIZE * 0.36, SIZE * 0.3, SIZE * 0.34);
  g.addColorStop(0, 'rgba(255,250,235,0.28)'); g.addColorStop(1, 'rgba(255,250,235,0)'); c.fillStyle = g; c.fillRect(0, 0, SIZE, SIZE);
  c.globalCompositeOperation = 'source-over';
  return cv;
}
/** remplit tous les <canvas class="thumb" data-id> d'un conteneur */
export function fillThumbs(root: HTMLElement) {
  root.querySelectorAll<HTMLCanvasElement>('canvas.thumb[data-id]').forEach((cv) => {
    const id = cv.dataset.id!; if (id.startsWith('sp_')) { cv.width = cv.height = SIZE; drawSprite(id, cv); return; } let src = cache.get(id);
    if (!src) { try { src = render(id); cache.set(id, src); } catch { return; } }
    cv.width = cv.height = SIZE; cv.getContext('2d')!.drawImage(src, 0, 0);
  });
}
// plans : un papier bleu roulé, avec un dessin différent par plan (avant : 3 maisons identiques dans le sac)
const PLAN_ART: Record<string, string> = {
  maison: 'M14 32L32 16L50 32M19 29V47H45V29M28 47V36H36V47',
  mairie: 'M14 30L32 18L50 30M18 30V47H46V30M24 47V37M40 47V37M32 47V37M14 47H50M32 26a3 3 0 1 0 0.01 0',
  musee: 'M12 26L32 15L52 26ZM16 29H48M19 31V45M27 31V45M37 31V45M45 31V45M13 47H51',
  boutique: 'M14 26H50L47 20H17ZM14 26q4.5 6 9 0 4.5 6 9 0 4.5 6 9 0 4.5 6 9 0M18 31V47H46V31M27 47V37H37V47',
  parcelle: 'M14 22H50V46H14ZM14 34H50M32 22V46M20 28h0M44 40h0',
  camping: 'M12 46L32 17L52 46ZM32 17V46M26 46L32 34L38 46M8 46H56',
  pont: 'M8 36H56M8 36q24-22 48 0M14 36V46M50 36V46M8 46H56',
  rampe: 'M12 46H52V24H44V30H36V36H28V42H20V46',
};
function planIcon(id: string, cls: string) {
  const k = id.slice(5); const d = PLAN_ART[k] ?? PLAN_ART.maison;
  return `<svg viewBox="0 0 64 64" class="thumb ${cls}" aria-label="Plan"><rect x="7" y="9" width="50" height="46" rx="5" fill="#32699d"/><path d="M11 13h42M11 51h42" stroke="#5b8fc0" stroke-width="1" stroke-dasharray="2 3"/><path d="${d}" fill="none" stroke="#fff4cc" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><rect x="5" y="7" width="7" height="50" rx="3" fill="#b9e5ed"/></svg>`;
}
export const thumb = (id: string, cls = '') => id.startsWith('plan_') ? planIcon(id, cls) : `<canvas class="thumb ${cls}" data-id="${id}" width="${SIZE}" height="${SIZE}"></canvas>`;


/** Vignette du personnage avec une tenue / un accessoire (garde-robe du téléphone, 22/12). Mise en cache par clé. */
const lookCache = new Map<string, string>();
export function lookThumb(L: any, headOnly = false): string {
  const k = JSON.stringify(L) + headOnly; const hit = lookCache.get(k); if (hit) return hit;
  if (!R) setup();
  const t = new Toy(L); t.update(0.016); t.root.rotation.y = -0.35; scene.add(t.root);
  const c2 = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
  if (headOnly && L.hab) { // habitants : tout tient dans le cadre, oreilles et chapeau compris
    const top = new THREE.Box3().setFromObject(t.root).max.y + 0.03, bas = 0.36, m = (top + bas) / 2, D = (top - bas) / 0.44; c2.position.set(D * 0.19, m + D * 0.12, D * 0.97); c2.lookAt(0, m, 0);
  } else if (headOnly) { c2.position.set(0.3, 0.95, 1.55); c2.lookAt(0, 0.7, 0); } else { c2.position.set(0.35, 0.75, 2.6); c2.lookAt(0, 0.45, 0); }
  R!.setSize(160, 160, false); R!.render(scene, c2); const url = R!.domElement.toDataURL('image/png'); R!.setSize(SIZE, SIZE, false);
  scene.remove(t.root); lookCache.set(k, url); return url;
}
