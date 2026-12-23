import { rawModel, hasModel } from './models';
import * as THREE from 'three';
import { squeletteCerf } from './cerf3d';
import { M, rbox, cyl, bakeStatic } from './props';
import { wrapM } from './interior';

// Squelettes de musée, construits os par os : vertèbres, côtes courbes, membres avec articulations,
// crânes avec mâchoire, dents, orbites. Montés sur un socle avec des tiges métalliques.

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const BONE = () => M(0xe6d6b4, 0.78), JOINT = () => M(0xcdb88f, 0.85), DARK = () => M(0x2e2620, 0.95), METAL = () => M(0x3a3e44, 0.4, { metalness: 0.7 });

class Sk {
  g = new THREE.Group(); bone = BONE(); joint = JOINT(); dark = DARK(); metal = METAL();
  /** os long entre a et b (rétréci au milieu, bosses aux extrémités) */
  seg(a: THREE.Vector3, b: THREE.Vector3, r: number, knob = 1.45) {
    const d = b.clone().sub(a); const L = d.length(); if (L < 1e-4) return;
    const pts = [new THREE.Vector2(0, -L / 2), new THREE.Vector2(r * 1.15, -L / 2 + r * 0.6), new THREE.Vector2(r * 0.8, -L * 0.25), new THREE.Vector2(r * 0.7, 0), new THREE.Vector2(r * 0.8, L * 0.25), new THREE.Vector2(r * 1.15, L / 2 - r * 0.6), new THREE.Vector2(0, L / 2)];
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 8), this.bone); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.castShadow = true; this.g.add(m);
    for (const p of [a, b]) this.ball(p, r * knob, this.joint);
  }
  ball(p: THREE.Vector3, r: number, mat = this.bone, sx = 1, sy = 1, sz = 1) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat); m.position.copy(p); m.scale.set(r * sx, r * sy, r * sz); m.castShadow = true; this.g.add(m); return m; }
  tube(pts: THREE.Vector3[], r: number, mat = this.bone) { const c = new THREE.CatmullRomCurve3(pts); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 14, r, 6, false), mat); m.castShadow = true; this.g.add(m); }
  cone(p: THREE.Vector3, dir: THREE.Vector3, r: number, h: number, mat = this.bone) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mat); m.position.copy(p).addScaledVector(dir.clone().normalize(), h / 2); m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); m.castShadow = true; this.g.add(m); }
  /** colonne : vertèbres le long d'une courbe, avec apophyses ; renvoie la courbe */
  spine(pts: THREE.Vector3[], n: number, size: (t: number) => number, spineH: (t: number) => number) {
    const c = new THREE.CatmullRomCurve3(pts);
    for (let k = 0; k <= n; k++) {
      const t = k / n; const p = c.getPoint(t), tg = c.getTangent(t); const r = size(t);
      const v = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 1.3, 8), this.bone); v.position.copy(p); v.quaternion.setFromUnitVectors(V(0, 1, 0), tg); v.castShadow = true; this.g.add(v);
      this.ball(p.clone().addScaledVector(tg, r * 0.7), r * 0.75, this.joint);
      const sh = spineH(t); if (sh > 0.01) { const up = V(0, 1, 0).addScaledVector(tg, -tg.y).normalize(); this.cone(p.clone().addScaledVector(up, r * 0.6), up.clone().addScaledVector(tg, -0.25), r * 0.35, sh); }
      if (r > 0.05) { const side = V(0, 0, 1); for (const s of [-1, 1]) this.cone(p, side.clone().multiplyScalar(s), r * 0.25, r * 1.4, this.joint); }
    }
    return c;
  }
  /** paire de côtes qui s'enroulent vers le bas */
  ribs(c: THREE.Vector3, len: number, r: number, back = 0) {
    for (const s of [-1, 1]) this.tube([c.clone(), V(c.x - back * 0.3, c.y + len * 0.05, c.z + s * len * 0.42), V(c.x - back * 0.6, c.y - len * 0.45, c.z + s * len * 0.55), V(c.x - back, c.y - len * 0.85, c.z + s * len * 0.3)], r);
  }
  /** membre : liste de points (hanche → pied), rayons décroissants */
  limb(pts: THREE.Vector3[], r0: number, r1: number) { for (let k = 0; k < pts.length - 1; k++) { const t = k / Math.max(1, pts.length - 2); this.seg(pts[k], pts[k + 1], r0 + (r1 - r0) * t); } }
  /** pied ou main : doigts en éventail, griffes */
  foot(p: THREE.Vector3, dirX: number, n: number, len: number, r: number, spread = 0.5, claws = true) {
    for (let k = 0; k < n; k++) { const a = (k - (n - 1) / 2) * spread; const d = V(Math.cos(a) * dirX, -0.08, Math.sin(a)).normalize(); const m1 = p.clone().addScaledVector(d, len * 0.55), m2 = p.clone().addScaledVector(d, len); m2.y = Math.max(0.03 + r, m2.y); m1.y = Math.max(0.04 + r, m1.y);
      this.seg(p, m1, r); this.seg(m1, m2, r * 0.85); if (claws) this.cone(m2, V(dirX, -0.6, 0), r * 0.8, r * 3.2, this.dark); }
  }
  /** tige de soutien du socle jusqu'à un point du squelette */
  rod(p: THREE.Vector3, baseY: number) { const h = p.y - baseY; if (h <= 0.1) return; this.g.add(cyl(this.metal, p.x, baseY, p.z, 0.025, h, 0.025, 6)); this.g.add(cyl(this.metal, p.x, baseY, p.z, 0.09, 0.04, 0.09, 10)); }
  plinth(w: number, d: number, h = 0.3) { this.g.add(rbox(M(0x5a5450, 0.7), 0, 0, 0, w, h, d, 0.06)); this.g.add(rbox(M(0x6e6862, 0.6), 0, h, 0, w - 0.2, 0.04, d - 0.2, 0.03)); this.g.add(rbox(M(0xc8a050, 0.3, { metalness: 0.7 }), 0, h * 0.5, d / 2 + 0.005, Math.min(1.2, w * 0.3), h * 0.55, 0.02, 0.01)); return h + 0.04; }
  teeth(a: THREE.Vector3, b: THREE.Vector3, n: number, h: number, dirY: number) { for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; const p = a.clone().lerp(b, t); for (const s of [-1, 1]) { const q = p.clone(); q.z *= s; this.cone(q, V(0.15, dirY, 0), h * 0.32, h * (0.7 + 0.3 * Math.sin(k * 2.3) ** 2), M(0xf4ecd8, 0.5)); } } }
  done() { return bakeStatic(this.g) ?? this.g; }
}

/** Ptérosaure suspendu (ailes ouvertes), à accrocher au plafond */
export function pterosaur() {
  const S = new Sk();
  const sp = S.spine([V(-0.7, 0, 0), V(0, 0.05, 0), V(0.5, 0.1, 0)], 12, () => 0.05, () => 0.02);
  for (let k = 0; k < 4; k++) S.ribs(sp.getPoint(0.4 + k * 0.1), 0.35, 0.015, 0.05);
  const hd = V(0.75, 0.2, 0); S.ball(hd, 0.18, S.bone, 1.2, 0.8, 0.7); S.cone(hd.clone().add(V(0.15, 0, 0)), V(1, -0.05, 0), 0.08, 0.9); S.cone(hd.clone().add(V(-0.1, 0.12, 0)), V(-1, 0.6, 0), 0.05, 0.6); S.ball(hd.clone().add(V(0.02, 0.06, 0.1)), 0.05, S.dark); S.ball(hd.clone().add(V(0.02, 0.06, -0.1)), 0.05, S.dark);
  const memb = new THREE.MeshStandardMaterial({ color: 0xd8b890, roughness: 0.9, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) {
    const sh = V(0.3, 0.05, s * 0.15), el = V(0.15, 0.25, s * 0.9), wr = V(0.35, 0.3, s * 1.6), tip = V(-0.3, 0.1, s * 3.6);
    S.limb([sh, el, wr], 0.05, 0.04); S.seg(wr, wr.clone().lerp(tip, 0.5), 0.035); S.seg(wr.clone().lerp(tip, 0.5), tip, 0.025);
    const hl = V(-0.6, -0.05, s * 0.15), kn = V(-0.95, -0.1, s * 0.5); S.limb([hl, kn, V(-1.2, -0.12, s * 0.55)], 0.035, 0.025);
    const shp = new THREE.BufferGeometry().setFromPoints([sh, wr, tip, kn, hl, sh, tip, kn]); shp.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4]); shp.computeVertexNormals(); S.g.add(new THREE.Mesh(shp, memb));
  }
  for (const z of [-1.2, 1.2, 0]) S.g.add(cyl(S.metal, z === 0 ? 0 : 0.2, 0.1, z, 0.01, 6, 0.01, 4));
  return S.done();
}

/** Mammouth (squelette de bonus) : défenses courbes */
export function mammoth() {
  const S = new Sk(); const top = S.plinth(5.6, 2.6);
  const sp = S.spine([V(-2.2, 1.6 + top, 0), V(-1.2, 2.0 + top, 0), V(0.2, 2.45 + top, 0), V(1.3, 2.6 + top, 0), V(1.9, 2.4 + top, 0)], 26, (t) => 0.06 + Math.sin(Math.min(1, t * 1.1) * Math.PI) * 0.1, (t) => (t > 0.5 && t < 0.95 ? 0.35 * Math.sin(((t - 0.5) / 0.45) * Math.PI) : 0.05));
  for (let k = 0; k < 12; k++) S.ribs(sp.getPoint(0.35 + k * 0.045), 1.3 - Math.abs(k - 6) * 0.06, 0.035, 0.05);
  const hip = sp.getPoint(0.2), sho = sp.getPoint(0.82);
  for (const s of [-1, 1]) for (const p of [hip, sho]) { const h0 = p.clone().add(V(0, -0.3, s * 0.5)); const yb = top + 0.1; S.limb([h0, V(h0.x - 0.05, (h0.y + yb) / 2, s * 0.55), V(h0.x + 0.05, yb + 0.25, s * 0.55), V(h0.x + 0.1, yb, s * 0.55)], 0.14, 0.09); S.foot(V(h0.x + 0.1, yb, s * 0.55), 1, 5, 0.2, 0.04, 0.3, false); }
  const hd = sp.getPoint(1).add(V(0.5, 0.1, 0)); S.ball(hd, 0.5, S.bone, 0.9, 1.1, 0.8); for (const s of [-1, 1]) { S.ball(hd.clone().add(V(0.2, 0.15, s * 0.3)), 0.1, S.dark); S.tube([hd.clone().add(V(0.3, -0.45, s * 0.25)), hd.clone().add(V(0.9, -1.2, s * 0.45)), hd.clone().add(V(1.6, -0.9, s * 0.55)), hd.clone().add(V(1.7, -0.2, s * 0.3))], 0.08, M(0xf2e8d2, 0.5)); }
  for (const t of [0.15, 0.5, 0.85]) S.rod(sp.getPoint(t).add(V(0, -0.12, 0)), top);
  return S.done();
}

/** Mégacéros (grand cerf préhistorique) monté comme au musée : colonne, côtes, bassin, omoplates, crâne à mâchoire,
 *  immenses bois palmés à andouillers. Socle en pierre claire moulurée (même style que le musée) avec plaque en laiton. */
export function deerStatue() {
  const S = new Sk(); const stone = M(0xe8e0cc, 0.7), stoneD = M(0xd6ccb4, 0.75), brass = M(0xc8a85a, 0.3, { metalness: 0.6 });
  const oct = (r0: number, r1: number, h: number, y: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 8), m); o.position.y = y + h / 2; o.rotation.y = Math.PI / 8; o.castShadow = o.receiveShadow = true; S.g.add(o); };
  oct(1.75, 1.7, 0.14, 0, stoneD); oct(1.6, 1.55, 0.34, 0.14, stone); oct(1.62, 1.66, 0.08, 0.48, stoneD); oct(1.5, 1.5, 0.04, 0.56, stone);
  S.g.add(rbox(brass, 0, 0.24, 1.47, 0.7, 0.16, 0.02, 0.01));
  const top = 0.6;
  // deux tiges de laiton fines tiennent la colonne, comme au musée
  for (const x of [-0.45, 0.3]) { const h = 1.56 + (x > 0 ? 0.08 : 0); S.g.add(cyl(brass, x * 1.05, top, 0, 0.014, h * 1.05, 0.014, 8)); S.g.add(cyl(brass, x * 1.05, top, 0, 0.06, 0.025, 0.05, 14)); }
  const sk = squeletteCerf(); sk.scale.setScalar(1.05); sk.position.set(0, top - 0.005, 0); S.g.add(sk);
  S.g.rotation.y = -0.35; const g = new THREE.Group(); g.add(S.g); return g;
}
