// Rampes, échelles et clôtures de bois (22/12) : escalier de pierre d'un seul tenant, dans la même pierre que les ponts.
import * as THREE from 'three';
import { M, bakeStatic, box, cyl, rbox } from './props';
import { wallMat } from './house2';
import { heightAt, toWorld } from './map';

const jit = (n: number) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
/** muret qui suit une ligne du sol : `pts` = pied (x, y, z), demi-épaisseur e, du bas (y - bas) au haut (y + haut) */
function muret(pts: THREE.Vector3[], e: number, haut: number, bas: number, mat: THREE.Material) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; let run = 0; const d = pts[pts.length - 1].clone().sub(pts[0]); d.y = 0; d.normalize(); const px = -d.z * e, pz = d.x * e;
  const quad = (a: number[], b: number[], c: number[], q: number[], u0: number, u1: number, v0: number, v1: number, v2 = v0, v3 = v1) => { const n = pos.length / 3; pos.push(...a, ...b, ...c, ...q); uv.push(u0, v0, u1, v2, u0, v1, u1, v3); idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); };
  const P = (p: THREE.Vector3, s: number, y: number) => [p.x + px * s, p.y + y, p.z + pz * s];
  for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], u0 = run, u1 = (run += Math.hypot(b.x - a.x, b.z - a.z));
    for (const s of [-1, 1]) { const A = s < 0 ? b : a, B = s < 0 ? a : b; quad(P(A, s, -bas), P(B, s, -bas), P(A, s, haut), P(B, s, haut), s < 0 ? u1 : u0, s < 0 ? u0 : u1, A.y - bas, A.y + haut, B.y - bas, B.y + haut); }
    quad(P(a, 1, haut), P(b, 1, haut), P(a, -1, haut), P(b, -1, haut), u0, u1, 0, e * 2); }
  const f = pts[0], l = pts[pts.length - 1]; quad(P(f, -1, -bas), P(f, 1, -bas), P(f, -1, haut), P(f, 1, haut), 0, e * 2, 0, bas + haut); quad(P(l, 1, -bas), P(l, -1, -bas), P(l, 1, haut), P(l, -1, haut), 0, e * 2, 0, bas + haut);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
/** escalier de pierre posé sur une rampe du terrain : marches pleines à nez arrondi, deux murets à couvertine, quatre bornes */
export function escalier(n: { u0: number; v0: number; u1: number; v1: number; w: number }) {
  const g = new THREE.Group(), du = n.u1 - n.u0, dv = n.v1 - n.v0, len = Math.hypot(du, dv), yaw = Math.atan2(du, -dv), pu = -dv / len, pv = du / len;
  const at = (t: number, s: number) => { const p = toWorld(n.u0 + du * t + pu * s - 0.5, n.v0 + dv * t + pv * s - 0.5); return new THREE.Vector3(p.x, 0, p.z); }, sol = (t: number) => { const p = at(t, 0); return heightAt(p.x, p.z); };
  const count = Math.max(6, Math.round(len / 0.24)), step = len / count, leve = (Math.abs(sol(1) - sol(0)) / count) * 0.5, W = n.w - 0.34;
  const dalles = [M(0xd3c7ae, 0.85), M(0xc9bda6, 0.85), M(0xdacfb8, 0.85), M(0xc3b7a2, 0.85)], fond = M(0x958a78, 0.92), pierre = wallMat('pierre', 0xcfc4b2, 1, 1), couv = M(0xddd2bc, 0.85);
  for (let l = 0; l < count; l++) { const t = (l + 0.5) / count, y = sol(t) + leve - 0.02, p = at(t, 0); const c = box(fond, p.x, y - 0.2, p.z, W, 0.42, step * 0.98); c.rotation.y = yaw; g.add(c);   // corps de la marche : aucun vide dessous
    const k = l % 2 ? 2 : 3; let s0 = -W / 2; for (let q = 0; q < k; q++) { const w = q === k - 1 ? W / 2 - s0 : (W / k) * (0.86 + 0.28 * jit(l * 5 + q)), m = at(t, s0 + w / 2); const d = rbox(dalles[Math.floor(jit(l * 11 + q * 3) * 4)], m.x, y - 0.03 + 0.008 * jit(l + q * 9), m.z, w - 0.025, 0.07, step * 1.08, 0.03); d.rotation.y = yaw; g.add(d); s0 += w; } }
  for (const s of [-1, 1]) { const o = s * (n.w / 2 - 0.08), N = 14; const pts = Array.from({ length: N + 1 }, (_, k) => { const p = at(k / N, o); p.y = sol(k / N); return p; });
    g.add(muret(pts, 0.1, 0.2, 0.6, pierre), muret(pts.map((p) => p.clone().setY(p.y + 0.235)), 0.135, 0.035, 0.045, couv));
    for (const t of [0, 1]) { const p = at(t, o), y = sol(t); const b = box(pierre, p.x, y + 0.05, p.z, 0.3, 0.72, 0.3); b.rotation.y = yaw; const c = rbox(couv, p.x, y + 0.41, p.z, 0.37, 0.08, 0.37, 0.035); c.rotation.y = yaw; const h = cyl(couv, p.x, y + 0.5, p.z, 0.13, 0.07, 0.05, 14); g.add(b, c, h); } }
  bakeStatic(g); return g;   // quelques objets à dessiner au lieu de dizaines
}
/** clôture de bois : poteau à tête taillée et deux lisses rondes vers les voisins (`sides` : directions en x, z) */
export function clotureBois(g: THREE.Object3D, sides: number[][]) {
  const wood = M(0xb87b48, 0.8), post = M(0x8f5a36, 0.82), clair = M(0xe3bd88, 0.85); g.add(cyl(post, 0, -0.2, 0, 0.082, 0.9, 0.07, 10), cyl(clair, 0, 0.7, 0, 0.07, 0.035, 0.045, 10));
  for (const [x, y] of sides) for (const h of [0.24, 0.51]) { const r = cyl(wood, 0, 0, 0, 0.046, 0.5, 0.046, 8); r.scale.x = 1.25; r.geometry.translate(0, 0.25, 0); r.rotation.set(y ? (y * Math.PI) / 2 : 0, 0, x ? (-x * Math.PI) / 2 : 0); r.position.set(0, h, 0); g.add(r); }
  bakeStatic(g); return g;   // quelques objets à dessiner au lieu de dizaines
}
/** échelle de bois : montants en rondins, barreaux chevillés et liés de corde */
export function echelle(height: number) {
  const g = new THREE.Group(), rail = M(0x9a6239, 0.8), rung = M(0xc98f58, 0.78), clair = M(0xe3bd88, 0.85), rope = M(0xe0cda2, 0.9), count = Math.max(5, Math.round(height / 0.28));
  for (const s of [-1, 1]) { g.add(cyl(rail, s * 0.25, 0, 0, 0.05, height, 0.042, 10), cyl(clair, s * 0.25, height, 0, 0.042, 0.02, 0.03, 10)); }
  for (let k = 0; k < count; k++) { const y = ((k + 0.7) * height) / (count + 0.4), b = cyl(rung, 0, 0, 0, 0.03, 0.62, 0.03, 8); b.position.set(0, y, 0.035); b.rotation.z = Math.PI / 2 + (jit(k) - 0.5) * 0.03; g.add(b);
    for (const s of [-1, 1]) for (const e of [-0.6, 0.6]) { const o = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 5, 12), rope); o.position.set(s * 0.25, y, 0.016); o.rotation.set(Math.PI / 2 + e, 0, 0); g.add(o); } }
  bakeStatic(g); return g;   // quelques objets à dessiner au lieu de dizaines
}
