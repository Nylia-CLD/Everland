// Lancer de rayon rapide sur un bâtiment : ses triangles sont rangés une fois dans une grille de cases de 50 cm,
// et un rayon ne teste que les cases qu'il traverse (avant : les 150 000 à 280 000 triangles du bâtiment à chaque rayon, jusqu'à 11 ms).
// Mêmes règles que THREE.Raycaster : une face simple n'est vue que de devant.
import * as THREE from 'three';

const C = 0.5;
type Hit = { d: number; ny: number; y: number };

export class RayGrid {
  private box = new THREE.Box3(); private nx = 0; private ny = 0; private nz = 0;
  private start = new Uint32Array(1); private tri = new Uint32Array(0); private from: Uint32Array;
  private meshes: THREE.Mesh[] = []; private inv: THREE.Matrix4[] = []; private mat: THREE.Matrix4[] = [];
  private seen: Uint32Array; private tick = 0;
  constructor(root: THREE.Object3D) {
    root.updateWorldMatrix(true, true);
    const first: number[] = [0], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    root.traverse((o: any) => {
      const pos = o.isMesh && !o.userData.isSil && o.geometry?.attributes?.position; if (!pos) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && m.transparent && (m.opacity ?? 1) < 0.6) return;
      const n = Math.floor((o.geometry.index?.count ?? pos.count) / 3), im = new THREE.Matrix4();
      for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
        const w = o.matrixWorld.clone(); if (o.isInstancedMesh) { o.getMatrixAt(k, im); w.multiply(im); }
        if (Math.abs(w.determinant()) < 1e-12) continue;
        this.meshes.push(o); this.mat.push(w); this.inv.push(w.clone().invert()); first.push(first[first.length - 1] + n);
      }
    });
    this.from = new Uint32Array(first);
    const total = first[first.length - 1]; this.seen = new Uint32Array(total); if (!total) return;
    // boîte de chaque triangle, en cases
    const B = new Float32Array(total * 6); let t = 0;
    this.meshes.forEach((o, i) => {
      const g = o.geometry, pos = g.attributes.position as THREE.BufferAttribute, ix = g.index, w = this.mat[i], n = first[i + 1] - first[i], P = new Float32Array(pos.count * 3);
      for (let v = 0; v < pos.count; v++) { a.fromBufferAttribute(pos, v).applyMatrix4(w); P[v * 3] = a.x; P[v * 3 + 1] = a.y; P[v * 3 + 2] = a.z; }
      for (let q = 0; q < n; q++, t++) {
        const i0 = (ix ? ix.getX(q * 3) : q * 3) * 3, i1 = (ix ? ix.getX(q * 3 + 1) : q * 3 + 1) * 3, i2 = (ix ? ix.getX(q * 3 + 2) : q * 3 + 2) * 3;
        for (let k = 0; k < 3; k++) { const x = P[i0 + k], y = P[i1 + k], z = P[i2 + k]; B[t * 6 + k] = Math.min(x, y, z); B[t * 6 + 3 + k] = Math.max(x, y, z); }
      }
    });
    const mn = this.box.min.set(1e9, 1e9, 1e9), mx = this.box.max.set(-1e9, -1e9, -1e9);
    for (let q = 0; q < total; q++) { mn.x = Math.min(mn.x, B[q * 6]); mn.y = Math.min(mn.y, B[q * 6 + 1]); mn.z = Math.min(mn.z, B[q * 6 + 2]); mx.x = Math.max(mx.x, B[q * 6 + 3]); mx.y = Math.max(mx.y, B[q * 6 + 4]); mx.z = Math.max(mx.z, B[q * 6 + 5]); }
    this.box.expandByScalar(0.01);
    this.nx = Math.ceil((mx.x - mn.x) / C); this.ny = Math.ceil((mx.y - mn.y) / C); this.nz = Math.ceil((mx.z - mn.z) / C);
    const each = (f: (cell: number, q: number) => void) => {
      for (let q = 0; q < total; q++) {
        const o = q * 6, x1 = Math.floor((B[o + 3] - mn.x) / C), y1 = Math.floor((B[o + 4] - mn.y) / C), z1 = Math.floor((B[o + 5] - mn.z) / C);
        for (let y = Math.floor((B[o + 1] - mn.y) / C); y <= y1; y++) for (let z = Math.floor((B[o + 2] - mn.z) / C); z <= z1; z++) for (let x = Math.floor((B[o] - mn.x) / C); x <= x1; x++) f(x + this.nx * (z + this.nz * y), q);
      }
    };
    const st = (this.start = new Uint32Array(this.nx * this.ny * this.nz + 2)); each((k) => { st[k + 2]++; });
    for (let k = 2; k < st.length; k++) st[k] += st[k - 1];
    this.tri = new Uint32Array(st[st.length - 1]); each((k, q) => { this.tri[st[k + 1]++] = q; });
  }
  private ray = new THREE.Ray(); private loc = new THREE.Ray(); private p = new THREE.Vector3(); private A = new THREE.Vector3(); private B = new THREE.Vector3(); private D = new THREE.Vector3(); private N = new THREE.Vector3();
  /** premier triangle touché entre near et far, que « garde » accepte */
  cast(o: THREE.Vector3, dir: THREE.Vector3, near: number, far: number, garde: (h: Hit) => boolean): number {
    if (!this.nx) return Infinity;
    const r = this.ray; r.origin.copy(o); r.direction.copy(dir);
    let t = 0; if (!this.box.containsPoint(o)) { if (!r.intersectBox(this.box, this.p)) return Infinity; t = this.p.distanceTo(o); if (t > far) return Infinity; }
    const mn = this.box.min, id = ++this.tick, n = [this.nx, this.ny, this.nz], O = [o.x - mn.x, o.y - mn.y, o.z - mn.z], V = [dir.x, dir.y, dir.z];
    const c = [0, 0, 0], step = [0, 0, 0], next = [Infinity, Infinity, Infinity], dt = [Infinity, Infinity, Infinity];
    for (let k = 0; k < 3; k++) {
      c[k] = Math.min(n[k] - 1, Math.max(0, Math.floor((O[k] + V[k] * t) / C)));
      if (Math.abs(V[k]) > 1e-9) { step[k] = V[k] > 0 ? 1 : -1; dt[k] = C / Math.abs(V[k]); next[k] = ((c[k] + (V[k] > 0 ? 1 : 0)) * C - O[k]) / V[k]; }
    }
    let best = Infinity;
    for (;;) {
      const cell = c[0] + this.nx * (c[2] + this.nz * c[1]), ax = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : next[1] < next[2] ? 1 : 2, out = next[ax];
      for (let i = this.start[cell]; i < this.start[cell + 1]; i++) { const q = this.tri[i]; if (this.seen[q] === id) continue; this.seen[q] = id; const d = this.test(q, near, Math.min(far, best), garde); if (d < best) best = d; }
      if (best <= out || out > far) return best;
      c[ax] += step[ax]; if (c[ax] < 0 || c[ax] >= n[ax]) return best; next[ax] += dt[ax];
    }
  }
  private test(q: number, near: number, far: number, garde: (h: Hit) => boolean): number {
    let lo = 0, hi = this.meshes.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.from[m] <= q) lo = m; else hi = m - 1; }
    const o = this.meshes[lo]; if (!o.visible) return Infinity;
    const m: any = Array.isArray(o.material) ? o.material[0] : o.material; if (m?.visible === false) return Infinity;
    const g = o.geometry, pos = g.attributes.position as THREE.BufferAttribute, ix = g.index, k = (q - this.from[lo]) * 3, { A, B, D, N, p } = this;
    A.fromBufferAttribute(pos, ix ? ix.getX(k) : k); B.fromBufferAttribute(pos, ix ? ix.getX(k + 1) : k + 1); D.fromBufferAttribute(pos, ix ? ix.getX(k + 2) : k + 2);
    this.loc.copy(this.ray).applyMatrix4(this.inv[lo]);
    const hit = m?.side === THREE.BackSide ? this.loc.intersectTriangle(D, B, A, true, p) : this.loc.intersectTriangle(A, B, D, m?.side !== THREE.DoubleSide, p); if (!hit) return Infinity;
    p.applyMatrix4(this.mat[lo]); const d = p.distanceTo(this.ray.origin); if (d < near || d > far) return Infinity;
    THREE.Triangle.getNormal(A, B, D, N).transformDirection(this.mat[lo]);
    return garde({ d, ny: N.y, y: p.y }) ? d : Infinity;
  }
}
