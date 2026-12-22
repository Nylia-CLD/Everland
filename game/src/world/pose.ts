// Pose d'un objet au sol d'après sa vraie forme : quelques points extrêmes du modèle suffisent pour savoir, dans n'importe quelle inclinaison, où est son point le plus bas.
import * as THREE from 'three';

const DIRS: THREE.Vector3[] = [];
for (const s of [1, -1]) DIRS.push(new THREE.Vector3(s, 0, 0), new THREE.Vector3(0, s, 0), new THREE.Vector3(0, 0, s));   // les 6 axes : exacts au repos
for (let i = 0; i < 80; i++) { const y = 1 - (2 * (i + 0.5)) / 80, r = Math.sqrt(1 - y * y), a = i * 2.399963; DIRS.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a))); }

/** points extrêmes du modèle, à son échelle actuelle, sans sa rotation ni sa position */
export function hullPoints(m: THREE.Object3D): THREE.Vector3[] {
  m.updateWorldMatrix(true, true);
  const inv = m.matrixWorld.clone().invert(), M4 = new THREE.Matrix4(), v = new THREE.Vector3(), S = m.getWorldScale(new THREE.Vector3());
  const best = DIRS.map(() => -1e9), pts = DIRS.map(() => new THREE.Vector3());
  m.traverse((o: any) => {
    const pos = o.isMesh && o.visible && o.geometry?.attributes?.position; if (!pos) return;
    M4.multiplyMatrices(inv, o.matrixWorld);
    const step = Math.max(1, Math.floor(pos.count / 4000));
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(M4).multiply(S);
      for (let k = 0, n = i % step ? 6 : DIRS.length; k < n; k++) { const d = v.dot(DIRS[k]); if (d > best[k]) { best[k] = d; pts[k].copy(v); } }
    }
  });
  return pts;
}
const V = new THREE.Vector3();
/** hauteur du point d'origine au-dessus du sol pour que le point le plus bas touche le sol */
export function lowOf(pts: THREE.Vector3[], q: THREE.Quaternion): number { let y = 1e9; for (const p of pts) y = Math.min(y, V.copy(p).applyQuaternion(q).y); return -y; }

/** inclinaison naturelle au repos : debout, ou couché sur le côté si l'objet est nettement plus haut que large (fleur, brochette, poisson) ; un meuble reste debout */
export function restPose(pts: THREE.Vector3[], upright: boolean, yaw = 0): THREE.Quaternion {
  const Y = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), E = new THREE.Euler();
  const h = (q: THREE.Quaternion) => { let a = 1e9, b = -1e9; for (const p of pts) { const y = V.copy(p).applyQuaternion(q).y; a = Math.min(a, y); b = Math.max(b, y); } return b - a; };
  let best = new THREE.Quaternion();
  if (!upright) { let hb = h(best) * 0.7; for (const [x, z] of [[Math.PI / 2, 0], [0, Math.PI / 2]]) { const q = new THREE.Quaternion().setFromEuler(E.set(x, 0, z)), k = h(q); if (k < hb) { hb = k; best = q; } } }
  return Y.multiply(best);
}
