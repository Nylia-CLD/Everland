import * as THREE from 'three';
import { itemMesh } from '../world/props';
import { toolMesh } from '../actors/toy';
import { drawSprite } from '../world/spriteobj';
import { itemDef, FISH, BUGS } from '../core/data';

// Icônes d'objets rendues en 3D (mêmes modèles que dans le jeu), dessinées dans des <canvas>.
const SIZE = 128; let R: THREE.WebGLRenderer | null = null; let scene: THREE.Scene, cam: THREE.PerspectiveCamera;
const cache = new Map<string, HTMLCanvasElement>();
function setup() {
  R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(SIZE, SIZE, false); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping;
  scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xffffff, 0xc8b8a0, 1.5)); const d = new THREE.DirectionalLight(0xffffff, 1.8); d.position.set(2, 3, 4); scene.add(d);
  cam = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
}
function render(id: string): HTMLCanvasElement {
  if (!R) setup();
  if (id.startsWith('tool:')) { const m = toolMesh(id.slice(5)); m.rotation.set(0.2, -0.6, -0.75); const b = new THREE.Box3().setFromObject(m); const ctr = b.getCenter(new THREE.Vector3()); const sz = b.getSize(new THREE.Vector3()); const r = Math.max(sz.x, sz.y, sz.z) || 0.3; const wr = new THREE.Group(); m.position.sub(ctr); wr.add(m); scene.add(wr); cam.position.set(0, 0, r * 1.9); cam.lookAt(0, 0, 0); R!.render(scene, cam); scene.remove(wr); const cv = document.createElement('canvas'); cv.width = cv.height = SIZE; cv.getContext('2d')!.drawImage(R!.domElement, 0, 0); return cv; }
  const def = itemDef(id); const c = [...FISH, ...BUGS].find((x) => x.id === id);
  const m = itemMesh(id, def, c?.look, c?.size); if (def.kind === 'fish') m.rotation.y = Math.PI / 2;
  m.rotation.x += def.kind === 'bug' || def.kind === 'shell' ? 0.95 : 0.35; m.rotation.y += def.kind === 'bug' ? Math.PI + 0.35 : -0.5;
  const b = new THREE.Box3().setFromObject(m); const ctr = b.getCenter(new THREE.Vector3()); const sz = b.getSize(new THREE.Vector3()); const r = Math.max(sz.x, sz.y, sz.z) || 0.3;
  m.position.sub(ctr); scene.add(m);
  cam.position.set(0, r * 0.35, r * 2.3); cam.lookAt(0, 0, 0);
  R!.render(scene, cam); scene.remove(m);
  const cv = document.createElement('canvas'); cv.width = cv.height = SIZE; cv.getContext('2d')!.drawImage(R!.domElement, 0, 0); return cv;
}
/** remplit tous les <canvas class="thumb" data-id> d'un conteneur */
export function fillThumbs(root: HTMLElement) {
  root.querySelectorAll<HTMLCanvasElement>('canvas.thumb[data-id]').forEach((cv) => {
    const id = cv.dataset.id!; if (id.startsWith('sp_')) { cv.width = cv.height = SIZE; drawSprite(id, cv); return; } let src = cache.get(id);
    if (!src) { try { src = render(id); cache.set(id, src); } catch { return; } }
    cv.width = cv.height = SIZE; cv.getContext('2d')!.drawImage(src, 0, 0);
  });
}
export const thumb = (id: string, cls = '') => id.startsWith('plan_') ? `<svg viewBox="0 0 64 64" class="thumb ${cls}" aria-label="Plan"><rect x="7" y="9" width="50" height="46" rx="5" fill="#32699d"/><path d="M12 30L32 14L52 30M17 27V45H47V27M26 45V33H37V45M12 49H52" fill="none" stroke="#fff4cc" stroke-width="2.6"/><rect x="5" y="7" width="7" height="50" rx="3" fill="#b9e5ed"/></svg>` : `<canvas class="thumb ${cls}" data-id="${id}" width="${SIZE}" height="${SIZE}"></canvas>`;
