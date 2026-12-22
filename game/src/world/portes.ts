// Portes qui s'ouvrent vraiment (feuille de route 6.3).
// Un bâtiment est « cuit » (bakeStatic) en un seul gros maillage, sauf les objets qui ont un nom.
// hingeDoor() regroupe le battant de la porte (et ce qui est posé dessus : poignée, couronne, planches)
// dans un pivot nommé « porte », placé sur la charnière. Derrière, un fond sombre et chaud
// (même forme que le battant) donne l'impression d'une pièce éclairée quand la porte s'ouvre.
// L'ouverture elle-même est animée par actors/animPersos.ts (entrer / sortir).
import * as THREE from 'three';

let FOND: THREE.Material | null = null;
function fondMat() {
  if (FOND) return FOND;
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 64; const x = cv.getContext('2d')!;
  const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#1c1410'); gr.addColorStop(0.55, '#3a2416'); gr.addColorStop(1, '#7a4a22');
  x.fillStyle = gr; x.fillRect(0, 0, 16, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  FOND = new THREE.MeshBasicMaterial({ map: t });
  return FOND;
}

export interface DoorRect {
  x0: number; x1: number; y0: number; y1: number;   // rectangle du battant (repère du groupe g)
  zMin: number;                                     // tout ce qui commence devant ce z fait partie du battant (le cadre est derrière)
  zBack: number;                                    // où poser le fond sombre (devant le cadre, dans l'épaisseur du battant fermé)
  hinge: 'g' | 'd';                                 // charnière à gauche (x0) ou à droite (x1), vu de face
}

/** regroupe le battant dans un pivot nommé « porte » ; renvoie le pivot (ou null si rien trouvé) */
export function hingeDoor(g: THREE.Object3D, r: DoorRect): THREE.Group | null {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), bb = new THREE.Box3(), e = 0.012;
  const pick: THREE.Object3D[] = [];
  for (const c of g.children) {
    if (c.name || !(c as any).isMesh) continue;
    bb.setFromObject(c).applyMatrix4(inv);
    if (bb.min.x >= r.x0 - e && bb.max.x <= r.x1 + e && bb.min.y >= r.y0 - e && bb.max.y <= r.y1 + e && bb.min.z >= r.zMin) pick.push(c);
  }
  if (!pick.length) return null;
  // le plus grand morceau = le battant lui-même (sert de forme pour le fond)
  let main = pick[0], best = -1;
  for (const c of pick) { bb.setFromObject(c).applyMatrix4(inv); const s = bb.getSize(new THREE.Vector3()); const a = s.x * s.y; if (a > best) { best = a; main = c; } }
  const hx = r.hinge === 'g' ? r.x0 : r.x1;
  const piv = new THREE.Group(); piv.name = 'porte'; piv.position.set(hx, 0, r.zBack);
  piv.userData.swing = r.hinge === 'g' ? 1 : -1;   // + : le bord libre part vers l'intérieur (−z)
  for (const c of pick) { g.remove(c); c.position.x -= hx; c.position.z -= r.zBack; piv.add(c); }
  g.add(piv);
  const m = main as THREE.Mesh;
  const fond = new THREE.Mesh(m.geometry, fondMat()); fond.name = 'porte_fond';
  fond.position.set(m.position.x + hx, m.position.y, r.zBack); fond.rotation.copy(m.rotation); fond.scale.set(m.scale.x * 0.995, m.scale.y * 0.995, 0.02);
  // une géométrie extrudée a son épaisseur vers +z à partir de 0 : on l'aplatit sur zBack
  g.add(fond);
  return piv;
}

/** pivots « porte » d'un bâtiment */
export function doorsOf(g: THREE.Object3D) { const out: THREE.Object3D[] = []; g.traverse((o) => { if (o.name === 'porte') out.push(o); }); return out; }
