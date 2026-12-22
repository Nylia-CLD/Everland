// Squelette de mégacéros de la place (22/12) : os ivoire modelés un par un (vertèbres à épines, côtes plates, omoplates, bassin, crâne)
// et vrais bois palmés, courbés en coupe, avec leurs andouillers. Le tout fondu en une seule pièce.
import * as THREE from 'three';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const C = (h: number) => new THREE.Color(h);
const IVOIRE = C(0xf0e4c8), CREUX = C(0xb99c72), BOIS = C(0xb98f5c), POINTE = C(0xefe0bd), NOIR = C(0x2c221a);
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
type F = (t: number) => number;

class Os {
  pos: number[] = []; col: number[] = []; idx: number[] = [];
  private vert(p: THREE.Vector3, c: THREE.Color) { this.pos.push(p.x, p.y, p.z); this.col.push(c.r, c.g, c.b); }
  /** os balayé le long d'une courbe : demi-largeur a(t) dans la direction `w`, demi-épaisseur b(t) ; bouts arrondis */
  sweep(pts: THREE.Vector3[], a: F, b: F, w: THREE.Vector3, tint: (t: number, s: number) => THREE.Color = () => IVOIRE, n = 12, m = 10) {
    const cv = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, 'centripetal') : new THREE.LineCurve3(pts[0], pts[1]), base = this.pos.length / 3, p = V(0, 0, 0);
    for (let j = -1; j <= n + 1; j++) {
      const t = Math.max(0, Math.min(1, j / n)), end = j < 0 || j > n, o = cv.getPoint(t), T = cv.getTangent(t).normalize(), W = w.clone().addScaledVector(T, -w.dot(T)).normalize(), N = T.clone().cross(W);
      if (end) o.addScaledVector(T, (j < 0 ? -0.6 : 0.6) * Math.min(a(t), b(t)));
      for (let k = 0; k <= m; k++) { const g = (k / m) * Math.PI * 2, A = end ? 0 : a(t), B = end ? 0 : b(t); p.copy(o).addScaledVector(W, Math.cos(g) * A).addScaledVector(N, Math.sin(g) * B); this.vert(p, tint(t, Math.cos(g))); }
    }
    for (let j = 0; j < n + 2; j++) for (let k = 0; k < m; k++) { const q = base + j * (m + 1) + k; this.idx.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); }
  }
  /** os long : fût fin, extrémités renflées */
  long(a: THREE.Vector3, b: THREE.Vector3, r: number, ka = 1.75, kb = 1.75, bend = V(0, 0, 0)) {
    const mid = a.clone().add(b).multiplyScalar(0.5).add(bend), R: F = (t) => r * (1 + (ka - 1) * Math.pow(1 - ss(0, 0.26, t), 1.3) + (kb - 1) * Math.pow(ss(0.74, 1, t), 1.3));
    this.sweep([a, mid, b], R, (t) => R(t) * 0.92, V(0, 0, 1), (t) => IVOIRE.clone().lerp(CREUX, 0.55 * (1 - ss(0, 0.1, Math.min(t, 1 - t)))), 16, 10);
  }
  ball(c: THREE.Vector3, r: THREE.Vector3, col = IVOIRE) { const n = 12, m = 8, base = this.pos.length / 3; for (let j = 0; j <= m; j++) for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI * 2, b = (j / m) * Math.PI; this.vert(V(c.x + Math.cos(a) * Math.sin(b) * r.x, c.y + Math.cos(b) * r.y, c.z + Math.sin(a) * Math.sin(b) * r.z), col); }
    for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) { const q = base + j * (n + 1) + k; this.idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx); g.computeVertexNormals(); return g; }
}

let GEO: THREE.BufferGeometry | null = null, MAT: THREE.MeshStandardMaterial | null = null;
/** squelette tourné vers +x, sabots à y = 0, environ 3 m de haut avec les bois */
export function squeletteCerf() {
  if (!GEO) {
    const S = new Os(), Z = V(0, 0, 1);
    // ---- colonne : croupe, reins, garrot en bosse, cou dressé
    const sp = new THREE.CatmullRomCurve3([V(-1.0, 1.5, 0), V(-0.72, 1.62, 0), V(-0.2, 1.63, 0), V(0.32, 1.7, 0), V(0.62, 1.68, 0), V(0.84, 1.86, 0), V(0.98, 2.14, 0), V(1.08, 2.36, 0)]);
    const NV = 32; for (let k = 0; k <= NV; k++) { const t = k / NV, p = sp.getPoint(t), T = sp.getTangent(t), U = V(-T.y, T.x, 0), neck = ss(0.68, 0.8, t), r = 0.05 + 0.014 * Math.sin(t * 3) + 0.008 * neck, h = 0.012;
      S.sweep([p.clone().addScaledVector(T, -h * 2.2), p.clone().addScaledVector(T, h * 2.2)], (u) => r * (0.86 + 0.5 * Math.pow(Math.abs(u - 0.5) * 2, 2)), (u) => r * 0.9 * (0.86 + 0.5 * Math.pow(Math.abs(u - 0.5) * 2, 2)), Z, (u) => IVOIRE.clone().lerp(CREUX, 0.5 * Math.pow(Math.abs(u - 0.5) * 2, 3)), 4, 10);
      // apophyse épineuse : longue au garrot, couchée vers l'arrière
      const e = 0.07 + 0.25 * Math.exp(-Math.pow((t - 0.55) / 0.13, 2)) + 0.02 * (1 - neck), tip = p.clone().addScaledVector(U, r * 0.6 + e).addScaledVector(T, -0.3 * e);
      S.sweep([p.clone().addScaledVector(U, r * 0.5), tip], (u) => 0.026 - 0.008 * u, () => 0.011, T, (u) => CREUX.clone().lerp(IVOIRE, 0.4 + u), 4, 8);
      const tr = t < 0.36 ? 0.11 : neck > 0.5 ? 0.06 : 0.05; for (const s of [-1, 1]) S.sweep([p.clone().addScaledVector(Z, s * r * 0.6), p.clone().add(V(-0.01, neck > 0.5 ? -0.02 : 0.005, s * (r + tr)))], (u) => 0.022 - 0.009 * u, () => 0.01, T, () => IVOIRE.clone().lerp(CREUX, 0.3), 3, 6); }
    for (let k = 0; k < 6; k++) S.ball(V(-1.05 - k * 0.035, 1.45 - k * 0.055, 0), V(0.028 - k * 0.002, 0.03 - k * 0.002, 0.026 - k * 0.002));
    // ---- treize paires de côtes plates, en tonneau, qui rejoignent le sternum
    for (let k = 0; k < 13; k++) { const u = k / 12, t = 0.61 - u * 0.27, p = sp.getPoint(t), L = 0.62 + 0.24 * Math.sin(Math.PI * (0.18 + u * 0.72)), wd = 0.13 + 0.14 * Math.sin(Math.PI * (0.12 + u * 0.7)), back = 0.05 + 0.16 * u, fl = u > 0.68;
      for (const s of [-1, 1]) { const pts = [p.clone().add(V(0, -0.01, s * 0.03)), V(p.x - back * 0.15, p.y - 0.02, s * wd * 0.72), V(p.x - back * 0.45, p.y - L * 0.32, s * wd * 1.12), V(p.x - back * 0.75, p.y - L * 0.68, s * wd * 0.98)]; if (!fl) pts.push(V(p.x - back * 0.6 + 0.04, p.y - L * 0.97, s * 0.045));
        S.sweep(pts, (q) => 0.0235 - 0.006 * q, () => 0.0105, V(1, 0, 0), (q) => IVOIRE.clone().lerp(CREUX, 0.45 * (1 - ss(0, 0.2, q)) + (fl ? 0 : 0.35 * ss(0.85, 1, q))), 18, 8); } }
    S.sweep([V(0.56, 1.05, 0), V(0.36, 0.89, 0), V(0.12, 0.86, 0)], (t) => 0.045 - 0.012 * t, () => 0.02, Z, (t) => IVOIRE.clone().lerp(CREUX, 0.3 + 0.25 * Math.sin(t * 40)), 24, 8);
    for (const s of [-1, 1]) {
      // ---- omoplate : grande lame triangulaire avec son arête, patte avant
      const top = V(0.27, 1.72, s * 0.13), joint = V(0.55, 1.17, s * 0.21);
      S.sweep([top, V(0.4, 1.46, s * 0.205), joint], (t) => 0.135 * (1 - ss(0.0, 0.92, t)) + 0.036, (t) => 0.011 + 0.026 * ss(0.75, 1, t), V(1, 0.45, 0), (t) => IVOIRE.clone().lerp(CREUX, 0.12 + 0.4 * ss(0.8, 1, t)), 16, 12);
      S.sweep([V(0.29, 1.67, s * 0.155), V(0.42, 1.44, s * 0.235), V(0.52, 1.24, s * 0.235)], () => 0.009, (t) => 0.02 * Math.sin(Math.PI * (0.1 + 0.8 * t)), V(1, 0.45, 0), () => IVOIRE, 10, 8);
      const el = V(0.36, 0.88, s * 0.2), wr = V(0.44, 0.5, s * 0.18), ft = V(0.45, 0.15, s * 0.175);
      S.long(joint, el, 0.036, 1.6, 1.7); S.sweep([V(0.265, 0.96, s * 0.2), V(0.34, 0.84, s * 0.2), V(0.4, 0.66, s * 0.187)], (t) => 0.026 * (1 - 0.6 * t), () => 0.013, V(1, 0, 0), () => IVOIRE.clone().lerp(CREUX, 0.2), 8, 8);
      S.long(el, wr, 0.03, 1.8, 1.7, V(0.015, 0, 0)); S.ball(V(0.442, 0.485, s * 0.18), V(0.05, 0.035, 0.045), IVOIRE.clone().lerp(CREUX, 0.35)); S.long(V(0.445, 0.46, s * 0.18), ft, 0.024, 1.6, 1.8);
      // ---- bassin, patte arrière
      S.sweep([V(-0.55, 1.68, s * 0.2), V(-0.7, 1.56, s * 0.16), V(-0.84, 1.45, s * 0.15)], (t) => 0.095 * (1 - ss(0, 0.75, t)) + 0.034, (t) => 0.014 + 0.016 * t, V(0.55, 0.8, 0), (t) => IVOIRE.clone().lerp(CREUX, 0.15 + 0.3 * t), 12, 12);
      S.sweep([V(-0.84, 1.45, s * 0.15), V(-0.98, 1.4, s * 0.12), V(-1.08, 1.4, s * 0.1)], (t) => 0.036 + 0.02 * t, () => 0.017, V(0, 1, 0), () => IVOIRE.clone().lerp(CREUX, 0.25), 8, 8); S.sweep([V(-0.84, 1.43, s * 0.14), V(-0.82, 1.3, s * 0.07), V(-0.86, 1.27, 0)], () => 0.024, () => 0.015, V(1, 0, 0), () => IVOIRE.clone().lerp(CREUX, 0.3), 8, 8);
      const kn = V(-0.6, 1.02, s * 0.2), hk = V(-0.98, 0.62, s * 0.17), fb = V(-0.93, 0.15, s * 0.165);
      S.long(V(-0.83, 1.43, s * 0.17), kn, 0.041, 1.4, 1.6); S.ball(kn.clone().add(V(0.055, 0.01, 0)), V(0.026, 0.038, 0.026)); S.long(kn, hk, 0.033, 1.75, 1.5); S.sweep([V(-1.075, 0.72, s * 0.17), V(-1.02, 0.63, s * 0.17), V(-0.965, 0.55, s * 0.17)], (t) => 0.026 + 0.012 * t, () => 0.024, V(1, 0.3, 0), () => IVOIRE.clone().lerp(CREUX, 0.3), 6, 8); S.long(V(-0.965, 0.56, s * 0.17), fb, 0.026, 1.6, 1.75);
      // ---- deux doigts et sabots fendus
      for (const f of [ft, fb]) for (const d of [-1, 1]) { const z = f.z + d * 0.022; S.sweep([V(f.x, f.y - 0.01, z), V(f.x + 0.035, f.y - 0.065, z + d * 0.004)], (t) => 0.021 - 0.004 * Math.sin(t * 3.14), () => 0.018, V(1, 0, 0), (t) => IVOIRE.clone().lerp(CREUX, 0.4 * Math.abs(t - 0.5) * 2), 5, 8); S.sweep([V(f.x + 0.035, f.y - 0.075, z + d * 0.004), V(f.x + 0.075, f.y - 0.132, z + d * 0.006)], (t) => 0.024 + 0.018 * t, () => 0.0185, V(1, 0.3, 0), () => C(0x6a4f38), 4, 8); }
    }
    // ---- crâne : boîte crânienne, front, long museau
    const h0 = V(1.05, 2.43, 0), hx = V(0.945, -0.327, 0), hy = V(0.327, 0.945, 0), H = (x: number, y: number, z: number) => h0.clone().addScaledVector(hx, x).addScaledVector(hy, y).add(V(0, 0, z));
    const lerpT = (a: number[], t: number) => { const f = t * (a.length - 1), i = Math.min(a.length - 2, Math.floor(f)); return a[i] + (a[i + 1] - a[i]) * ss(0, 1, f - i); };
    S.sweep([H(-0.05, 0, 0), H(0.1, 0.035, 0), H(0.26, 0.0, 0), H(0.42, -0.03, 0), H(0.56, -0.06, 0)], (t) => lerpT([0.066, 0.105, 0.118, 0.098, 0.07, 0.056, 0.05, 0.046], t), (t) => lerpT([0.06, 0.094, 0.1, 0.078, 0.06, 0.05, 0.042, 0.026], t), Z, (t, q) => IVOIRE.clone().lerp(CREUX, 0.22 * Math.abs(q) * ss(0.3, 0.6, t)), 26, 16);
    for (const s of [-1, 1]) {
      S.ball(H(0.185, 0.03, s * 0.094), V(0.045, 0.042, 0.026), NOIR); // orbite et son rebord
      const ring: THREE.Vector3[] = []; for (let k = 0; k <= 12; k++) { const a = (k / 12) * Math.PI * 2; ring.push(H(0.185 + Math.cos(a) * 0.05, 0.03 + Math.sin(a) * 0.046, s * (0.104 - 0.012 * Math.cos(a)))); } S.sweep(ring, () => 0.0125, () => 0.0125, V(0, 0, 1), () => IVOIRE, 24, 6);
      S.ball(H(0.545, -0.045, s * 0.022), V(0.032, 0.017, 0.012), NOIR);
      S.sweep([H(0.07, -0.05, s * 0.095), H(0.075, -0.13, s * 0.088), H(0.16, -0.165, s * 0.07), H(0.36, -0.145, s * 0.042), H(0.53, -0.125, s * 0.022)], (t) => 0.034 - 0.02 * ss(0.2, 0.7, t), () => 0.013, V(-0.3, 1, 0), (t) => IVOIRE.clone().lerp(CREUX, 0.25), 18, 8);
      for (let k = 0; k < 7; k++) for (const up of [0, 1]) { const x = 0.22 + k * 0.03; S.ball(H(x, up ? -0.075 - k * 0.003 : -0.115 - k * 0.001, s * (0.058 - k * 0.003)), V(0.0135, 0.017, 0.01), C(0xfaf3e0)); }
      // ---- bois : meule, merrain, puis grande palme creusée qui s'ouvre vers le haut et l'arrière
      const wood = (t: number, q = 0) => BOIS.clone().lerp(CREUX, 0.3 * Math.abs(q)).lerp(POINTE, ss(0.15, 1, t) * 0.55), P = (x: number, y: number, z: number) => V(1.09 + x, 2.5 + y, s * z);
      S.sweep([P(0, -0.01, 0.055), P(-0.005, 0.03, 0.075)], () => 0.05, () => 0.05, V(1, 0, 0), () => BOIS.clone().lerp(CREUX, 0.4), 3, 12);
      const beam = [P(0, 0, 0.06), P(-0.04, 0.1, 0.19), P(-0.12, 0.17, 0.36), P(-0.2, 0.27, 0.56), P(-0.26, 0.44, 0.77), P(-0.27, 0.66, 0.93), P(-0.22, 0.86, 1.0)];
      const wide: F = (t) => 0.037 + 0.2 * ss(0.34, 0.72, t) - 0.1 * ss(0.8, 1, t), cv = new THREE.CatmullRomCurve3(beam, false, 'centripetal');
      // direction de la largeur de la palme : d'avant en arrière ; les bords se relèvent (coupe)
      S.sweep(beam, wide, (t) => 0.036 - 0.017 * ss(0.35, 0.7, t), V(1, 0.05, s * -0.12), (t, q) => wood(t * 0.8, q), 34, 18);
      const tine = (t: number, q: number, L: number, lift: number, out: number, r = 0.024) => { const c = cv.getPoint(t), T = cv.getTangent(t).normalize(), W = V(1, 0.05, s * -0.12); W.addScaledVector(T, -W.dot(T)).normalize(); const a = c.clone().addScaledVector(W, q * wide(t) * 0.86), dir = T.clone().multiplyScalar(lift).addScaledVector(W, q * out).normalize();
        const b = a.clone().addScaledVector(dir, L * 0.55), e = a.clone().addScaledVector(dir, L).add(V(0, L * 0.22, -s * L * 0.12)); S.sweep([a, b, e], (u) => r * 1.25 * Math.pow(1 - u, 0.8) + 0.004, (u) => r * 0.8 * Math.pow(1 - u, 0.8) + 0.004, W, (u) => wood(0.55 + u * 0.6), 9, 8); };
      tine(0.56, -1, 0.24, 0.55, 1, 0.026); tine(0.68, -1, 0.27, 0.8, 1, 0.027); tine(0.8, -1, 0.27, 1, 0.8, 0.027); tine(0.9, -0.95, 0.27, 1.2, 0.5, 0.027); tine(0.98, -0.45, 0.28, 1, 0.1, 0.027); tine(0.98, 0.45, 0.28, 1, 0.12, 0.027); tine(0.88, 0.95, 0.27, 1.1, 0.6, 0.027); tine(0.74, 1, 0.26, 0.8, 0.9, 0.026); tine(0.58, 1, 0.24, 0.5, 1, 0.026);
      // andouillers d'œil, vers l'avant
      S.sweep([P(0.01, 0.03, 0.085), P(0.13, 0.05, 0.13), P(0.22, 0.13, 0.14)], (t) => 0.026 * (1 - t) + 0.004, (t) => 0.022 * (1 - t) + 0.004, V(0, 0, 1), (t) => wood(t), 10, 8); S.sweep([P(-0.06, 0.13, 0.24), P(0.06, 0.2, 0.31), P(0.14, 0.32, 0.31)], (t) => 0.025 * (1 - t) + 0.004, (t) => 0.02 * (1 - t) + 0.004, V(0, 0, 1), (t) => wood(t), 10, 8);
    }
    GEO = S.done(); MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide });
  }
  const m = new THREE.Mesh(GEO, MAT!); m.castShadow = m.receiveShadow = true; m.name = 'squelette'; return m;
}
