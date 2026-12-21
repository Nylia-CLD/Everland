import { rawModel, hasModel } from './models';
import * as THREE from 'three';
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

/** Tyrannosaure : bipède, grosse tête, petits bras, longue queue horizontale */
export function tRex() {
  const S = new Sk(); const top = S.plinth(7.6, 2.6);
  const sp = S.spine([V(-4.4, 1.35 + top, 0), V(-3, 2.0 + top, 0), V(-1.2, 2.55 + top, 0), V(0.4, 2.6 + top, 0), V(1.5, 2.55 + top, 0), V(2.2, 2.9 + top, 0), V(2.6, 3.25 + top, 0)], 34, (t) => 0.05 + Math.sin(Math.min(1, t * 1.25) * Math.PI) * 0.12, (t) => (t > 0.3 && t < 0.85 ? 0.32 * Math.sin(((t - 0.3) / 0.55) * Math.PI) : 0.06));
  for (let k = 0; k < 11; k++) { const t = 0.5 + k * 0.03; const p = sp.getPoint(t); S.ribs(p, 0.95 - Math.abs(k - 5) * 0.06, 0.03, 0.15); }
  // gastralia (côtes du ventre)
  for (let k = 0; k < 7; k++) { const x = 0.0 + k * 0.22; S.tube([V(x, 1.55 + top, -0.3), V(x + 0.05, 1.45 + top, 0), V(x, 1.55 + top, 0.3)], 0.015); }
  // bassin
  const hip = sp.getPoint(0.46); S.ball(hip.clone().add(V(0, -0.15, 0)), 0.35, S.bone, 1.8, 0.8, 0.9); S.tube([hip.clone().add(V(0.2, -0.2, 0)), hip.clone().add(V(0.5, -0.9, 0)), hip.clone().add(V(0.8, -1.05, 0))], 0.07);
  for (const s of [-1, 1]) {
    const h0 = hip.clone().add(V(0, -0.3, s * 0.42)); const knee = V(h0.x + 0.55, top + 1.25, s * 0.48), ank = V(h0.x - 0.05, top + 0.45, s * 0.46), toe = V(h0.x + 0.15, top + 0.1, s * 0.46);
    S.limb([h0, knee, ank, toe], 0.12, 0.06); S.foot(toe, 1, 3, 0.55, 0.04, 0.35);
    const sh = sp.getPoint(0.8).add(V(0, -0.45, s * 0.3)); const el = sh.clone().add(V(0.25, -0.35, s * 0.08)); const wr = el.clone().add(V(0.3, 0.05, 0)); S.limb([sh, el, wr], 0.04, 0.03); S.foot(wr, 1, 2, 0.18, 0.015, 0.3);
  }
  // crâne
  const nk = sp.getPoint(1); const sk = nk.clone().add(V(0.75, 0.05, 0));
  S.ball(sk, 0.62, S.bone, 1.25, 0.62, 0.5); S.ball(sk.clone().add(V(0.6, -0.12, 0)), 0.42, S.bone, 1.3, 0.5, 0.36); S.ball(sk.clone().add(V(-0.35, 0.1, 0)), 0.42, S.bone, 0.8, 0.75, 0.62);
  for (const s of [-1, 1]) { S.ball(sk.clone().add(V(-0.1, 0.15, s * 0.3)), 0.13, S.dark, 1, 1.1, 0.5); S.ball(sk.clone().add(V(0.45, 0.02, s * 0.2)), 0.11, S.dark, 1.4, 0.8, 0.5); S.ball(sk.clone().add(V(-0.45, -0.05, s * 0.3)), 0.12, S.dark, 0.8, 1.3, 0.5); }
  // mâchoire entrouverte
  const jw = new THREE.Group(); const S2 = new Sk(); S2.ball(V(0.55, -0.05, 0), 0.5, S2.bone, 1.5, 0.28, 0.42); S2.teeth(V(0.1, 0.05, 0.25), V(1.1, 0.05, 0.14), 7, 0.16, 1); jw.add(S2.g); jw.position.copy(sk).add(V(-0.3, -0.32, 0)); jw.rotation.z = -0.22; S.g.add(jw);
  S.teeth(sk.clone().add(V(-0.05, -0.3, 0.27)), sk.clone().add(V(1.15, -0.28, 0.15)), 8, 0.2, -1);
  for (const t of [0.1, 0.35, 0.62, 0.9]) S.rod(sp.getPoint(t).add(V(0, -0.12, 0)), top);
  return S.done();
}

/** Tricératops : quadrupède trapu, collerette et trois cornes */
export function triceratops() {
  const S = new Sk(); const top = S.plinth(6.4, 2.6);
  const sp = S.spine([V(-3.0, 0.8 + top, 0), V(-2.0, 1.4 + top, 0), V(-0.6, 1.85 + top, 0), V(0.8, 1.8 + top, 0), V(1.7, 1.55 + top, 0), V(2.2, 1.45 + top, 0)], 30, (t) => 0.05 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.11, (t) => (t > 0.25 && t < 0.85 ? 0.22 : 0.04));
  for (let k = 0; k < 12; k++) { const p = sp.getPoint(0.42 + k * 0.035); S.ribs(p, 1.15 - Math.abs(k - 6) * 0.05, 0.035, 0.1); }
  const hip = sp.getPoint(0.36); S.ball(hip.clone().add(V(0, -0.1, 0)), 0.42, S.bone, 1.6, 0.6, 1.1);
  const sho = sp.getPoint(0.82); S.ball(sho.clone().add(V(0, -0.35, 0)), 0.3, S.bone, 0.5, 1.2, 1.3);
  for (const s of [-1, 1]) {
    const h0 = hip.clone().add(V(0, -0.25, s * 0.55)); S.limb([h0, V(h0.x + 0.35, top + 0.95, s * 0.6), V(h0.x - 0.05, top + 0.4, s * 0.6), V(h0.x + 0.05, top + 0.1, s * 0.6)], 0.11, 0.07); S.foot(V(h0.x + 0.05, top + 0.1, s * 0.6), 1, 4, 0.3, 0.04, 0.35, false);
    const f0 = sho.clone().add(V(0, -0.5, s * 0.6)); S.limb([f0, V(f0.x - 0.25, top + 0.75, s * 0.72), V(f0.x - 0.05, top + 0.3, s * 0.68), V(f0.x + 0.05, top + 0.1, s * 0.66)], 0.1, 0.06); S.foot(V(f0.x + 0.05, top + 0.1, s * 0.66), 1, 5, 0.22, 0.035, 0.32, false);
  }
  const hd = sp.getPoint(1).add(V(0.55, -0.05, 0));
  S.ball(hd, 0.5, S.bone, 1.1, 0.7, 0.6); S.ball(hd.clone().add(V(0.6, -0.15, 0)), 0.32, S.bone, 1.2, 0.8, 0.6); S.cone(hd.clone().add(V(0.95, -0.2, 0)), V(1, -0.7, 0), 0.12, 0.3); // bec
  const fr = new THREE.Mesh(new THREE.CircleGeometry(1.0, 20, 0, Math.PI), S.bone); fr.position.copy(hd).add(V(-0.35, 0.3, 0)); fr.rotation.set(0, -Math.PI / 2, -0.5); fr.scale.set(1.2, 1, 1); (fr.material as THREE.Material).side = THREE.DoubleSide; S.g.add(fr);
  for (let k = 0; k < 9; k++) { const a = (k / 8) * Math.PI; S.ball(hd.clone().add(V(-0.35 - Math.sin(a) * 0.95 * Math.sin(0.5), 0.3 + Math.sin(a) * 0.85, Math.cos(a) * 1.2)), 0.07, S.joint); }
  for (const s of [-1, 1]) { S.cone(hd.clone().add(V(0.1, 0.35, s * 0.25)), V(1, 0.75, s * 0.12), 0.09, 0.95, M(0xd8c8a0, 0.7)); S.ball(hd.clone().add(V(0.05, 0.12, s * 0.33)), 0.1, S.dark, 1, 1, 0.5); }
  S.cone(hd.clone().add(V(0.6, 0.1, 0)), V(0.6, 1, 0), 0.07, 0.35, M(0xd8c8a0, 0.7));
  for (const t of [0.15, 0.45, 0.85]) S.rod(sp.getPoint(t).add(V(0, -0.12, 0)), top);
  return S.done();
}

/** Diplodocus : long cou et longue queue */
export function longNeck() {
  const S = new Sk(); const top = S.plinth(9.5, 2.4);
  const sp = S.spine([V(-5.0, 0.4 + top, 0), V(-3.8, 1.1 + top, 0), V(-2.2, 2.0 + top, 0), V(-0.5, 2.6 + top, 0), V(1.0, 2.55 + top, 0), V(2.2, 3.0 + top, 0), V(3.2, 3.9 + top, 0), V(4.0, 4.6 + top, 0), V(4.6, 4.9 + top, 0)], 54, (t) => 0.035 + Math.sin(Math.min(1, t * 1.05) * Math.PI) * 0.13, (t) => (t > 0.3 && t < 0.62 ? 0.2 : 0.05));
  for (let k = 0; k < 10; k++) { const p = sp.getPoint(0.42 + k * 0.022); S.ribs(p, 1.25 - Math.abs(k - 5) * 0.07, 0.035, 0.1); }
  const hip = sp.getPoint(0.38), sho = sp.getPoint(0.58);
  S.ball(hip.clone().add(V(0, -0.15, 0)), 0.42, S.bone, 1.5, 0.7, 1.0);
  for (const s of [-1, 1]) for (const [p, l] of [[hip, 1], [sho, 0.92]] as const) { const h0 = p.clone().add(V(0, -0.3, s * 0.5)); const yb = top + 0.12; S.limb([h0, V(h0.x + 0.15, (h0.y + yb) * 0.5 + 0.15, s * 0.55), V(h0.x, yb + 0.35 * l, s * 0.55), V(h0.x + 0.05, yb, s * 0.55)], 0.13, 0.08); S.foot(V(h0.x + 0.05, yb, s * 0.55), 1, 5, 0.22, 0.04, 0.3, false); }
  const hd = sp.getPoint(1).add(V(0.3, -0.02, 0)); S.ball(hd, 0.22, S.bone, 1.6, 0.8, 0.8); for (const s of [-1, 1]) S.ball(hd.clone().add(V(-0.05, 0.06, s * 0.15)), 0.06, S.dark);
  S.teeth(hd.clone().add(V(0.15, -0.12, 0.08)), hd.clone().add(V(0.32, -0.12, 0.05)), 4, 0.06, -1);
  for (const t of [0.12, 0.4, 0.6, 0.82, 0.96]) S.rod(sp.getPoint(t).add(V(0, -0.1, 0)), top);
  return S.done();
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
  if (hasModel('SKEL_cerf')) { const sk = new THREE.Group(); sk.add(wrapM('SKEL_cerf')); sk.scale.setScalar(0.86); sk.rotation.y = -0.35; sk.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(sk); sk.position.set(-(bb.min.x + bb.max.x) / 2, top - bb.min.y, -(bb.min.z + bb.max.z) / 2); S.g.add(sk); /* sabots posés sur le socle, centré */ S.g.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return S.g; }   // vrai squelette de mégacéros (Blender)
  // colonne : cou relevé, garrot haut (bosse), dos qui descend vers la croupe, queue courte
  const sp = S.spine([V(-1.15, 1.5 + top, 0), V(-0.9, 1.62 + top, 0), V(-0.3, 1.66 + top, 0), V(0.35, 1.8 + top, 0), V(0.7, 1.95 + top, 0), V(0.95, 2.25 + top, 0), V(1.12, 2.55 + top, 0)], 40,
    (t) => 0.035 + Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.04, (t) => (t > 0.45 && t < 0.72 ? 0.2 * Math.sin((t - 0.45) / 0.27 * Math.PI) + 0.06 : 0.05));
  S.tube([V(-1.15, 1.5 + top, 0), V(-1.32, 1.36 + top, 0), V(-1.38, 1.2 + top, 0)], 0.025);
  for (let k = 0; k < 13; k++) S.ribs(sp.getPoint(0.3 + k * 0.026), 0.9 - Math.abs(k - 6) * 0.05, 0.022, 0.06);
  // sternum
  S.tube([sp.getPoint(0.32).add(V(0, -0.85, 0)), sp.getPoint(0.5).add(V(0.05, -0.95, 0)), sp.getPoint(0.62).add(V(0.05, -0.8, 0))], 0.03);
  const hip = sp.getPoint(0.1), sho = sp.getPoint(0.6);
  // bassin et omoplates (plaques osseuses)
  for (const s2 of [-1, 1]) { S.ball(hip.clone().add(V(0.02, -0.08, s2 * 0.14)), 0.13, S.bone, 1.4, 0.8, 0.45); S.ball(sho.clone().add(V(-0.12, -0.18, s2 * 0.2)), 0.16, S.bone, 0.75, 1.3, 0.25); }
  const yb = top + 0.02;
  for (const s2 of [-1, 1]) {
    const h0 = hip.clone().add(V(0.05, -0.18, s2 * 0.2));   // patte arrière : fémur, tibia, long métatarse, sabot
    const knee = V(h0.x + 0.22, h0.y - 0.45, s2 * 0.21), hock = V(h0.x - 0.18, yb + 0.55, s2 * 0.2), fet = V(h0.x - 0.12, yb + 0.12, s2 * 0.2);
    S.limb([h0, knee, hock, fet], 0.05, 0.025); S.ball(fet.clone().add(V(0.06, -0.06, 0)), 0.045, S.bone, 1.6, 0.7, 1); S.cone(hock, V(-0.6, 0.6, 0), 0.03, 0.12, S.bone);
    const f0 = sho.clone().add(V(-0.08, -0.45, s2 * 0.2));   // patte avant : humérus, radius, canon, sabot
    const elb = V(f0.x - 0.08, f0.y - 0.3, s2 * 0.21), wri = V(f0.x + 0.02, yb + 0.48, s2 * 0.2), ft = V(f0.x + 0.05, yb + 0.12, s2 * 0.2);
    S.limb([sho.clone().add(V(-0.05, -0.15, s2 * 0.2)), f0, elb, wri, ft], 0.045, 0.024); S.ball(ft.clone().add(V(0.06, -0.06, 0)), 0.042, S.bone, 1.6, 0.7, 1);
  }
  // crâne allongé, orbites, mâchoire inférieure, dents
  const hd = sp.getPoint(1).add(V(0.18, 0.04, 0));
  S.ball(hd, 0.13, S.bone, 1.1, 0.95, 0.85); S.ball(hd.clone().add(V(0.22, -0.06, 0)), 0.1, S.bone, 1.6, 0.75, 0.6); S.ball(hd.clone().add(V(0.42, -0.1, 0)), 0.07, S.bone, 1.2, 0.6, 0.55);
  for (const s2 of [-1, 1]) S.ball(hd.clone().add(V(0.06, 0.03, s2 * 0.1)), 0.04, S.dark);
  S.tube([hd.clone().add(V(-0.02, -0.1, 0)), hd.clone().add(V(0.25, -0.18, 0)), hd.clone().add(V(0.45, -0.17, 0))], 0.03);
  S.teeth(hd.clone().add(V(0.2, -0.15, 0)), hd.clone().add(V(0.42, -0.15, 0)), 5, 0.025, 1);
  // bois palmés : merrain épais vers l'extérieur et l'arrière, andouiller d'œil, grande palme concave à bord dentelé
  for (const s2 of [-1, 1]) {
    const b0 = hd.clone().add(V(-0.05, 0.12, s2 * 0.08)); const b1 = b0.clone().add(V(-0.02, 0.12, s2 * 0.3)); const b2 = b1.clone().add(V(-0.12, 0.1, s2 * 0.42));
    S.tube([b0, b1, b2], 0.04); S.cone(b0.clone().add(V(0.03, 0.04, s2 * 0.06)), V(1, 0.4, s2 * 0.2), 0.025, 0.28, S.bone);   // andouiller d'œil
    const sh = new THREE.Shape(); sh.moveTo(0, -0.08);
    const pts: [number, number][] = [[0.25, -0.1], [0.62, 0.02], [0.78, 0.12], [0.98, 0.1], [0.9, 0.24], [1.1, 0.3], [0.98, 0.4], [1.12, 0.52], [0.95, 0.56], [1.0, 0.7], [0.8, 0.68], [0.72, 0.82], [0.55, 0.7], [0.4, 0.62], [0.2, 0.36], [0.05, 0.12]];
    for (const [x, y] of pts) sh.lineTo(x, y); sh.lineTo(0, -0.08);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.02, bevelSegments: 2, curveSegments: 8 });
    const pa = geo.attributes.position; for (let k = 0; k < pa.count; k++) { const x = pa.getX(k), y = pa.getY(k); pa.setZ(k, pa.getZ(k) + 0.12 * Math.sin(Math.min(1, x) * Math.PI) * (0.5 + y * 0.5)); }   // palme creusée
    geo.computeVertexNormals(); const pm = new THREE.Mesh(geo, S.bone); pm.castShadow = true;
    pm.position.copy(b2); pm.rotation.set(s2 > 0 ? -0.3 : 0.3, s2 > 0 ? Math.PI / 2 + 0.55 : -Math.PI / 2 - 0.55, 0.15); if (s2 < 0) pm.scale.z = -1; S.g.add(pm);
  }
  for (const t of [0.12, 0.55]) S.rod(sp.getPoint(t).add(V(0, -0.1, 0)), top);
  return S.done();
}
