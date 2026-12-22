import * as THREE from 'three';
/**
 * Distance de la surface d'une tête depuis son centre, dans une direction donnée.
 * Avant, chaque question testait TOUS les triangles du modèle Blender : ajuster une couronne de fleurs figeait le jeu 5 à 8 secondes
 * (à chaque entrée chez Rosalie, par exemple). Comme tous les rayons partent du centre de la tête, on range une fois pour toutes
 * les triangles par direction (les 6 faces d'un cube, en petites cases) : on ne teste plus que ceux de la bonne case.
 * Le résultat est exactement le même qu'avec THREE.Raycaster (triangles vus de face, touche la plus proche).
 */
const N = 32;
type Grid = { tri: Float32Array; bins: (number[] | undefined)[] };
const cache = new WeakMap<THREE.BufferGeometry, Grid>();
const AX = [[0, 1, 2], [1, 0, 2], [2, 0, 1]];   // axe principal, puis les deux autres

function build(geo: THREE.BufferGeometry): Grid {
  const P = geo.attributes.position as THREE.BufferAttribute, ix = geo.index, n = ix ? ix.count : P.count;
  const tri = new Float32Array(n * 3), bins: (number[] | undefined)[] = new Array(6 * N * N);
  for (let k = 0; k < n; k++) { const q = ix ? ix.getX(k) : k; tri[k * 3] = P.getX(q); tri[k * 3 + 1] = P.getY(q); tri[k * 3 + 2] = P.getZ(q); }
  const cl = (x: number) => Math.max(0, Math.min(N - 1, Math.floor(x)));
  for (let t = 0; t + 2 < n; t += 3) for (let f = 0; f < 6; f++) {
    const [m, a, b] = AX[f >> 1], s = f & 1 ? -1 : 1;
    let u0 = 0, u1 = 0, v0 = 0, v1 = 0, behind = false;   // le triangle est-il entièrement en dehors de cette face du cube ?
    let ua = 9, ub = -9, va = 9, vb = -9;
    for (let c = 0; c < 3; c++) {
      const o = (t + c) * 3, w = tri[o + m] * s, u = tri[o + a], v = tri[o + b];
      if (u > w) u0++; if (-u > w) u1++; if (v > w) v0++; if (-v > w) v1++;
      if (w <= 1e-5) behind = true; else { ua = Math.min(ua, u / w); ub = Math.max(ub, u / w); va = Math.min(va, v / w); vb = Math.max(vb, v / w); }
    }
    if (u0 === 3 || u1 === 3 || v0 === 3 || v1 === 3) continue;
    if (behind) { ua = va = -1; ub = vb = 1; }
    const e = 1e-4, i0 = cl((ua - e + 1) * N / 2), i1 = cl((ub + e + 1) * N / 2), j0 = cl((va - e + 1) * N / 2), j1 = cl((vb + e + 1) * N / 2);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) (bins[(f * N + i) * N + j] ??= []).push(t);
  }
  return { tri, bins };
}

const ray = new THREE.Ray(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), H = new THREE.Vector3();
/** distance touchée (au plus `far`), ou null si rien dans cette direction */
export function headHit(geo: THREE.BufferGeometry, dir: THREE.Vector3, far = 2): number | null {
  let g = cache.get(geo); if (!g) cache.set(geo, (g = build(geo)));
  ray.origin.set(0, 0, 0); ray.direction.copy(dir).normalize();
  const d = [ray.direction.x, ray.direction.y, ray.direction.z], q = d.map(Math.abs);
  const m = q[0] >= q[1] && q[0] >= q[2] ? 0 : q[1] >= q[2] ? 1 : 2; if (!(q[m] > 0)) return null;
  const f = m * 2 + (d[m] < 0 ? 1 : 0), [, a, b] = AX[m], cl = (x: number) => Math.max(0, Math.min(N - 1, Math.floor(x)));
  const list = g.bins[(f * N + cl((d[a] / q[m] + 1) * N / 2)) * N + cl((d[b] / q[m] + 1) * N / 2)]; if (!list) return null;
  let best = Infinity;
  for (const t of list) { const o = t * 3; A.fromArray(g.tri, o); B.fromArray(g.tri, o + 3); C.fromArray(g.tri, o + 6); if (ray.intersectTriangle(A, B, C, true, H)) { const L = H.length(); if (L < best) best = L; } }
  return best <= far ? best : null;
}
