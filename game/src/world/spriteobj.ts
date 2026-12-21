import * as THREE from 'three';
import { SPRITES, SPRITE_ATLAS } from './sprites.gen';

// Objets « planches » : chaque objet est l'image découpée telle quelle des planches de l'utilisatrice,
// affichée face à la caméra (comme un décor peint), avec une ombre douce au sol.
const tex = new Map<string, THREE.Texture>(); const mats = new Map<string, THREE.SpriteMaterial>(); export const spriteImg = new Map<string, HTMLImageElement>();
export const spriteInfo = (id: string) => SPRITES.find((s) => s.id === id);
function atlas(sheet: string) {
  let t = tex.get(sheet); if (t) return t;
  const img = new Image(); img.src = SPRITE_ATLAS[sheet]; spriteImg.set(sheet, img);
  t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; img.onload = () => { t!.needsUpdate = true; }; if (img.complete) t.needsUpdate = true; tex.set(sheet, t); return t;
}
let shadowTex: THREE.Texture | null = null;
function blob() { if (shadowTex) return shadowTex; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,0.38)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); shadowTex = new THREE.CanvasTexture(c); return shadowTex; }
/** l'objet découpé, posé au sol ; scale : facteur de taille */
export function spriteMesh(id: string, scale = 1): THREE.Object3D {
  const s = spriteInfo(id)!; const g = new THREE.Group(); g.name = 'spriteobj';
  let m = mats.get(id);
  if (!m) { const t = atlas(s.sheet).clone(); t.needsUpdate = true; t.offset.set(s.u0, 1 - s.v1); t.repeat.set(s.u1 - s.u0, s.v1 - s.v0); m = new THREE.SpriteMaterial({ map: t, alphaTest: 0.35, transparent: true, depthWrite: true }); mats.set(id, m);
    const base = atlas(s.sheet); const sync = () => { t.image = base.image; t.needsUpdate = true; }; const img = spriteImg.get(s.sheet)!; if (img.complete) sync(); else img.addEventListener('load', sync); }
  const sp = new THREE.Sprite(m); const w = s.pw / s.ppu * scale, h = s.ph / s.ppu * scale; sp.scale.set(w, h, 1); sp.center.set(0.5, 0.06); sp.position.y = 0.02; g.add(sp);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.95, Math.min(w, 1.2) * 0.55), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.015; g.add(sh);
  g.userData.sprite = id; return g;
}
/** case(s) occupées au sol */
export const spriteCells = (id: string) => { const s = spriteInfo(id)!; const w = s.pw / s.ppu; return { w: Math.max(1, Math.min(3, Math.round(w * 0.85))), h: w > 1.6 ? 2 : 1 }; };
/** dessine l'image de l'objet dans un canvas (icônes d'inventaire et de catalogue) */
export function drawSprite(id: string, cv: HTMLCanvasElement) {
  const s = spriteInfo(id); if (!s) return; atlas(s.sheet); const img = spriteImg.get(s.sheet)!;
  const draw = () => { const x = cv.getContext('2d')!; const W = img.naturalWidth, H = img.naturalHeight; const sw = (s.u1 - s.u0) * W, sh = (s.v1 - s.v0) * H; const k = Math.min(cv.width / sw, cv.height / sh) * 0.9;
    x.clearRect(0, 0, cv.width, cv.height); x.drawImage(img, s.u0 * W, s.v0 * H, sw, sh, (cv.width - sw * k) / 2, (cv.height - sh * k) / 2, sw * k, sh * k); };
  if (img.complete && img.naturalWidth) draw(); else img.addEventListener('load', draw);
}
export { SPRITES };
for (const k of Object.keys(SPRITE_ATLAS)) atlas(k);   // préchargement des planches
