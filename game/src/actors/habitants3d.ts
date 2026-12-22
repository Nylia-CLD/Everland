import * as THREE from 'three';
import { hasModel, rawModel } from '../world/models';
// Habitants « peluche » (planche 12) : modèles de blender/habitants.py, une pièce par articulation.
//   VH tête · VB corps (vêtements compris) · VA bras droit (le gauche est son reflet) · VG jambe · VT queue

/** réglages du visage, dans le repère de la tête : yeux [écart, hauteur, taille], bouche [hauteur, taille] */
export interface HabFace { eye: [number, number, number]; mouth: [number, number]; brow?: number }
const F = (ex: number, ey: number, er: number, my: number, ms = 1, brow?: number): HabFace => ({ eye: [ex, ey, er], mouth: [my, ms], brow });
export const HAB_FACE: Record<string, HabFace> = {
  mochi: F(0.1, -0.025, 0.029, -0.092), balun: F(0.105, -0.02, 0.034, -0.088), caramel: F(0.105, -0.008, 0.029, -0.086), praline: F(0.108, -0.02, 0.034, -0.083), noisette: F(0.098, -0.018, 0.029, -0.088),
  rosalie: F(0.112, -0.012, 0.031, -0.142), gaston: F(0.092, -0.008, 0.031, -0.11), pistache: F(0.112, -0.012, 0.031, -0.085), oscar: F(0.112, 0.0, 0.028, -0.092), paquerette: F(0.125, 0.18, 0.034, -0.07, 1.6, 0.06),
  brindille: F(0.1, -0.018, 0.028, -0.09), bastien: F(0.108, -0.005, 0.029, -0.1), lison: F(0.108, -0.005, 0.031, -0.09), mottie: F(0.1, -0.015, 0.024, -0.108),
  eglantine: F(0.11, -0.005, 0.032, -0.092), flamenca: F(0.108, -0.01, 0.03, -0.13), noyer: F(0.1, -0.01, 0.031, -0.09), sapinou: F(0.11, -0.005, 0.03, -0.098),
  capucine: F(0.108, -0.015, 0.029, -0.083), tissa: F(0.112, -0.005, 0.028, -0.12), barnabe: F(0.102, -0.018, 0.028, -0.092),
  laine: F(0.108, -0.015, 0.029, -0.083), koa: F(0.112, 0.0, 0.029, -0.125), brume: F(0.108, -0.012, 0.031, -0.085), mimie: F(0.106, -0.012, 0.031, -0.1), plume: F(0.106, 0.0, 0.031, -0.115),
};
export const HAB_POSE = { headY: 0.775, sho: [0.128, 0.5, 0] as const, hip: [0.082, 0.235, 0] as const, tail: [0, 0.27, -0.135] as const, hand: [0.094, -0.2, 0.035] as const, sit: 0.085 };
/** campeurs de passage : un des quatre, sans doublon tant qu'il y a quatre tentes au plus */
export const CAMPEURS = ['laine', 'koa', 'brume', 'mimie'];
export const hasHab = (id?: string): id is string => !!id && hasModel('VH_' + id);

let felt: THREE.Texture | null = null;
/** bosselage très fin du feutre */
function feltTex() {
  if (felt) return felt;
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!, im = x.createImageData(N, N);
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N * N; i++) { const v = 118 + rnd() * 20; im.data.set([v, v, v, 255], i * 4); } x.putImageData(im, 0, 0);
  for (let k = 0; k < 5200; k++) { const v = 90 + rnd() * 90; x.strokeStyle = `rgba(${v},${v},${v},.5)`; x.lineWidth = 1; const px = rnd() * N, py = rnd() * N, a = rnd() * 6.28, l = 2 + rnd() * 4; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l, py + Math.sin(a) * l, px + Math.cos(a + 0.8) * l * 1.6, py + Math.sin(a + 0.8) * l * 1.6); x.stroke(); }
  felt = new THREE.CanvasTexture(c); felt.wrapS = felt.wrapT = THREE.RepeatWrapping; felt.anisotropy = 4; return felt;
}
const mats = new WeakMap<THREE.Material, THREE.Material>();
const bumps = new Map<number, THREE.Texture>();
/** matière du modèle importé → feutre doux (léger duvet clair sur les bords) ou satin brillant (truffe, lunettes) ; partagée entre les copies */
function plushMat(src: THREE.MeshStandardMaterial, rep: number) {
  let m = mats.get(src); if (m) return m;
  if (!src.map) m = new THREE.MeshPhysicalMaterial({ color: src.color, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  else {
    let b = bumps.get(rep); if (!b) { b = feltTex().clone(); b.repeat.set(rep, rep); b.needsUpdate = true; bumps.set(rep, b); }
    src.map.anisotropy = 8;
    m = new THREE.MeshPhysicalMaterial({ map: src.map, roughness: 0.95, bumpMap: b, bumpScale: 0.5, sheen: 0.45, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xfff0e0) });
  }
  mats.set(src, m); return m;
}
const REP: Record<string, number> = { H: 5, B: 5, A: 3, G: 2, T: 2 };
export function habPart(part: 'H' | 'B' | 'A' | 'G' | 'T', id: string): THREE.Object3D | null {
  const n = `V${part}_${id}`; if (!hasModel(n)) return null;
  const o = rawModel(n); o.traverse((m: any) => { if (m.isMesh) { m.material = plushMat(m.material, REP[part]); m.receiveShadow = true; m.castShadow = !!m.material.map; } });
  return o;
}
