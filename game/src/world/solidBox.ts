import * as THREE from 'three';

/**
 * Boîte au sol de ce qui gêne vraiment le personnage : seulement la partie de l'objet comprise entre les chevilles et la tête.
 * Un parasol ne bloque donc que par son pied, un tapis ou une lampe de plafond ne bloquent pas du tout.
 * Relative à la position de l'objet ; renvoie null si rien ne gêne.
 */
export function solidBox(root: THREE.Object3D, lo = 0.15, hi = 1.35): THREE.Box3 | null {
  root.updateWorldMatrix(true, true);
  const o = new THREE.Vector3().setFromMatrixPosition(root.matrixWorld), y0 = o.y + lo, y1 = o.y + hi;
  const box = new THREE.Box3(), bb = new THREE.Box3(), im = new THREE.Matrix4(), wm = new THREE.Matrix4();
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], p = new THREE.Vector3();
  const edge = (a: THREE.Vector3, b: THREE.Vector3) => {
    if (a.y >= y0 && a.y <= y1) box.expandByPoint(a);
    for (const y of [y0, y1]) if ((a.y - y) * (b.y - y) < 0) box.expandByPoint(p.lerpVectors(a, b, (y - a.y) / (b.y - a.y)));
  };
  root.traverseVisible((m: any) => {
    const pos = m.isMesh && m.geometry?.attributes.position; if (!pos) return;
    const ix = m.geometry.index, n = ix ? ix.count : pos.count;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    for (let c = 0; c < (m.isInstancedMesh ? m.count : 1); c++) {
      if (m.isInstancedMesh) { m.getMatrixAt(c, im); wm.multiplyMatrices(m.matrixWorld, im); } else wm.copy(m.matrixWorld);
      bb.copy(m.geometry.boundingBox).applyMatrix4(wm); if (bb.max.y < y0 || bb.min.y > y1) continue;
      for (let t = 0; t + 2 < n; t += 3) {
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, ix ? ix.getX(t + k) : t + k).applyMatrix4(wm);
        edge(v[0], v[1]); edge(v[1], v[2]); edge(v[2], v[0]);
      }
    }
  });
  return box.isEmpty() ? null : box.translate(o.negate());
}

const cache = new Map<string, THREE.Box3 | null>();
/** même calcul, gardé en mémoire par modèle, orientation et échelle */
export function solidBoxOf(key: string, root: THREE.Object3D) {
  const k = key + '|' + root.rotation.y.toFixed(3) + '|' + root.scale.x.toFixed(2);
  if (!cache.has(k)) cache.set(k, solidBox(root)); return cache.get(k)!;
}
