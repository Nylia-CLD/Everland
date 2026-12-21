// Animaux : vraie silhouette par espèce (torse, pattes en 2 segments, cou, museau, oreilles, queue),
// mignons mais réalistes, et à la bonne taille les uns par rapport aux autres (le lion est bien plus grand que le cochon).
import * as THREE from 'three';
import { buildCat } from './cat';
import { hasModel, rawModel } from './models';

const MATS = new Map<number, THREE.Material>();
const fur = (c: number) => { let m = MATS.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.92 }); MATS.set(c, m); } return m; };
const shiny = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.25 });
const SPH = new THREE.SphereGeometry(1, 18, 12);
function ball(m: THREE.Material, x: number, y: number, z: number, sx: number, sy = sx, sz = sx) { const o = new THREE.Mesh(SPH, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; return o; }
/** capsule entre deux points */
function bone(m: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r: number) { const d = b.clone().sub(a); const L = d.length(); const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, L), 4, 10), m); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); o.castShadow = true; return o; }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
function eyes(h: THREE.Object3D, x: number, y: number, z: number, r: number) {
  const k = shiny(0x18120f), w = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const s of [-1, 1]) { h.add(ball(k, s * x, y, z, r, r * 1.1, r * 0.8)); h.add(ball(w, s * x + r * 0.3, y + r * 0.4, z + r * 0.6, r * 0.28)); }
}

interface Spec {
  L: number; tr: number; leg: number; lr: number; c: number; belly?: number; foot?: number; footC?: number;
  neck?: [number, number]; head: number; muz: [number, number]; muzC?: number; nose?: number;
  ears: 'round' | 'point' | 'tall' | 'flop' | 'side' | 'pig' | 'banana' | 'rabbit'; earC?: number;
  tail: 'tuft' | 'bushy' | 'thin' | 'curl' | 'puff' | 'stub' | 'cow'; tailC?: number; hind?: number; extra?: string[]; eye?: number;
}
// tailles en unités du jeu (la joueuse mesure ~1,1)
const SPECS: Record<string, Spec> = {
  hamster: { L: 0.14, tr: 0.085, leg: 0.025, lr: 0.016, c: 0xe8a860, belly: 0xfff4e4, footC: 0xffc0b8, head: 0.075, muz: [0.03, 0.035], muzC: 0xfff4e4, nose: 0xe88a98, ears: 'round', earC: 0xe8a860, tail: 'stub', extra: ['cheeks'], eye: 0.016 },
  bunny: { L: 0.2, tr: 0.092, leg: 0.06, lr: 0.024, c: 0xece0d0, belly: 0xffffff, footC: 0xffffff, head: 0.095, muz: [0.035, 0.04], muzC: 0xffffff, nose: 0xf0a0b0, ears: 'rabbit', earC: 0xece0d0, tail: 'puff', tailC: 0xffffff, hind: 1.3, eye: 0.017 },
  cat: { L: 0.32, tr: 0.085, leg: 0.17, lr: 0.022, c: 0xb0a8a0, belly: 0xfaf6f0, footC: 0xfaf6f0, head: 0.085, muz: [0.03, 0.04], muzC: 0xfaf6f0, nose: 0xe8a0a8, ears: 'point', tail: 'thin', extra: ['tabby'], eye: 0.019 },
  fox: { L: 0.36, tr: 0.085, leg: 0.2, lr: 0.022, c: 0xd8662a, belly: 0xfff4e8, foot: 0x3a2622, footC: 0x2e2420, head: 0.1, muz: [0.085, 0.04], muzC: 0xfff4e8, nose: 0x1e1814, ears: 'point', earC: 0xd8662a, tail: 'bushy', tailC: 0xd8662a, eye: 0.017 },
  dog: { L: 0.4, tr: 0.12, leg: 0.22, lr: 0.04, c: 0xd8a868, belly: 0xfff4e4, footC: 0xfff4e4, head: 0.1, muz: [0.08, 0.05], muzC: 0xfff4e4, nose: 0x2a2020, ears: 'flop', earC: 0x9a6a3a, tail: 'thin', eye: 0.02 },
  piglet: { L: 0.4, tr: 0.15, leg: 0.1, lr: 0.035, c: 0xf6b8b8, belly: 0xfac8c8, footC: 0x7a5048, head: 0.155, muz: [0.06, 0.065], muzC: 0xf08f9a, ears: 'pig', tail: 'curl', extra: ['snout'], eye: 0.02 },
  duckling: { L: 0.16, tr: 0.09, leg: 0.05, lr: 0.012, c: 0xffde60, footC: 0xff9a3a, head: 0.07, muz: [0.05, 0.03], ears: 'round', tail: 'stub', eye: 0.014 },
  sheep: { L: 0.5, tr: 0.2, leg: 0.22, lr: 0.04, c: 0xfbf6ec, foot: 0x3a302c, footC: 0x3a302c, head: 0.1, muz: [0.08, 0.06], muzC: 0x4a3c36, nose: 0x2a2020, ears: 'side', earC: 0x4a3c36, tail: 'stub', extra: ['wool'], eye: 0.018 },
  panda: { L: 0.62, tr: 0.27, leg: 0.24, lr: 0.08, c: 0xf6f4ee, foot: 0x26262a, footC: 0x26262a, head: 0.2, muz: [0.06, 0.08], muzC: 0xffffff, nose: 0x1e1e22, ears: 'round', earC: 0x26262a, tail: 'stub', extra: ['panda'], eye: 0.024 },
  deer: { L: 0.62, tr: 0.16, leg: 0.5, lr: 0.045, c: 0xb87a48, belly: 0xf6e6d0, footC: 0x3a2a22, neck: [0.3, 0.95], head: 0.125, muz: [0.13, 0.058], muzC: 0x9a6a40, nose: 0x1e1814, ears: 'tall', tail: 'stub', tailC: 0xffffff, extra: ['antlers', 'spots'], eye: 0.022 },
  lion: { L: 0.95, tr: 0.28, leg: 0.46, lr: 0.095, c: 0xd8a060, belly: 0xf4e0c0, footC: 0xd8a060, neck: [0.12, 0.5], head: 0.21, muz: [0.12, 0.1], muzC: 0xf4e0c0, nose: 0x5a3a30, ears: 'round', tail: 'tuft', tailC: 0x8a4a20, extra: ['mane'], eye: 0.026 },
  alpaca: { L: 0.56, tr: 0.2, leg: 0.48, lr: 0.055, c: 0xf2e2c8, footC: 0xd8c0a0, neck: [0.46, 1.35], head: 0.12, muz: [0.07, 0.062], muzC: 0xf2e2c8, nose: 0x3a2a22, ears: 'banana', tail: 'stub', extra: ['fluff'], eye: 0.022 },
  cow: { L: 0.95, tr: 0.28, leg: 0.48, lr: 0.08, c: 0xfaf8f2, footC: 0x2a2420, neck: [0.2, 0.5], head: 0.2, muz: [0.15, 0.11], muzC: 0xf4b8b0, nose: 0x8a4a48, ears: 'side', earC: 0xfaf8f2, tail: 'cow', tailC: 0x2a2420, extra: ['cowspots', 'horns', 'udder'], eye: 0.024 },
};

function legGroup(m: THREE.Material, footM: THREE.Material, x: number, y: number, z: number, len: number, r: number, name: string, back: boolean, hoof: boolean) {
  const p = new THREE.Group(); p.position.set(x, y, z); p.name = name;
  const knee = V(0, -len * 0.5, back ? -len * 0.08 : len * 0.04), ank = V(0, -len * 0.92, back ? len * 0.02 : 0);
  p.add(bone(m, V(0, 0, 0), knee, r * 1.25)); p.add(bone(m, knee, ank, r));
  p.add(hoof ? ball(footM, 0, -len + r * 0.6, ank.z + r * 0.3, r * 1.1, r * 0.75, r * 1.3) : ball(footM, 0, -len + r * 0.7, ank.z + r * 0.5, r * 1.15, r * 0.7, r * 1.45));
  return p;
}

export function animalModel(species: string): THREE.Group {
  if (species === 'cat') return buildCat();
  if (hasModel('Q_' + species)) {   // version lissée dans Blender (mêmes articulations : qbody, head, leg0..3, ailes)
    const g = rawModel('Q_' + species) as THREE.Group; g.traverse((o) => { o.name = o.name.replace(/\.\d+$/, ''); }); g.name = 'quad';
    const s = SPECS[species] ?? SPECS.piglet; g.userData = { animal: true, ph: 0, last: null, stride: species === 'duckling' ? s.leg + 0.05 : s.leg + s.tr * 0.35 };
    return g;
  }
  const g = new THREE.Group(); g.name = 'quad'; g.userData.animal = true; const body = new THREE.Group(); body.name = 'qbody'; g.add(body);
  const s = SPECS[species] ?? SPECS.piglet; const C = fur(s.c), B = fur(s.belly ?? s.c), F = fur(s.footC ?? s.c), LEGM = fur(s.foot ?? s.c);
  const hoof = ['sheep', 'deer', 'cow', 'alpaca', 'piglet'].includes(species);
  if (species === 'duckling') return duck(g, body, s);
  const y0 = s.leg + s.tr * 0.85;   // centre du torse
  // torse : poitrail + croupe + ventre plus clair
  const hz = -s.L * 0.32, cz = s.L * 0.3;
  body.add(ball(C, 0, y0, cz, s.tr * 0.98, s.tr, s.tr * 1.05)); body.add(ball(C, 0, y0 - s.tr * 0.02, hz, s.tr * (s.hind ? 1.15 : 0.95), s.tr * (s.hind ? 1.05 : 0.95), s.tr * 1.0));
  body.add(bone(C, V(0, y0, hz), V(0, y0, cz), s.tr * 0.94));
  if (s.belly) body.add(ball(B, 0, y0 - s.tr * 0.42, 0, s.tr * 0.72, s.tr * 0.5, s.L * 0.5));
  // pattes (pivots nommés leg0..3 pour l'animation)
  const lx = s.tr * 0.55, top = s.leg + s.tr * 0.35; let n = 0;
  for (const [z, back] of [[cz, false], [hz, true]] as const) for (const sx of [-1, 1]) {
    const len = back && s.hind ? top * 0.9 : top; const lg = legGroup(LEGM, F, sx * lx, top, z + (back ? 0.02 : 0), len, s.lr, 'leg' + n++, back, hoof);
    if (back && s.hind) lg.add(ball(C, 0, -len * 0.25, -s.lr, s.lr * 2.6, s.lr * 3.0, s.lr * 3.0));   // grosses cuisses (lapin)
    g.add(lg);
  }
  // cou + tête
  const [nl, na] = s.neck ?? [0, 0.3];
  const nb = V(0, y0 + s.tr * 0.35, cz + s.tr * 0.55); const nt = nb.clone().add(V(0, Math.sin(na) * nl, Math.cos(na) * nl));
  if (nl > 0) body.add(bone(C, nb, nt, Math.max(s.head * 0.45, s.tr * 0.45)));
  const h = new THREE.Group(); h.name = 'head'; h.position.copy(nt).add(V(0, s.head * 0.35, s.head * 0.45)); body.add(h);
  const H = s.head; h.add(ball(C, 0, 0, 0, H, H * 0.95, H * 1.02));
  // museau
  const [ml, mr] = s.muz; const MZ = fur(s.muzC ?? s.c);
  if (s.extra?.includes('snout')) { const sn = new THREE.Mesh(new THREE.CylinderGeometry(mr, mr * 1.1, ml, 16), MZ); sn.rotation.x = Math.PI / 2; sn.position.set(0, -H * 0.15, H * 0.9 + ml * 0.3); sn.castShadow = true; h.add(sn); for (const sx of [-1, 1]) h.add(ball(fur(0x9a4a58), sx * mr * 0.38, -H * 0.15, H * 0.9 + ml * 0.8 + 0.002, mr * 0.18, mr * 0.28, mr * 0.1)); }
  else { const mzEnd = V(0, -H * 0.25, H * 0.75 + ml); h.add(bone(MZ, V(0, -H * 0.18, H * 0.45), mzEnd, mr)); if (s.nose !== undefined) h.add(ball(shiny(s.nose), 0, mzEnd.y + mr * 0.35, mzEnd.z + mr * 0.85, mr * 0.42, mr * 0.32, mr * 0.3)); }
  eyes(h, H * 0.45, H * 0.15, H * 0.82, s.eye ?? H * 0.15);
  // oreilles
  const E = fur(s.earC ?? s.c), pink = fur(0xf6b8c0);
  for (const sx of [-1, 1]) {
    if (s.ears === 'round') { h.add(ball(E, sx * H * 0.62, H * 0.75, -H * 0.1, H * 0.3, H * 0.3, H * 0.14)); }
    else if (s.ears === 'point') { const e = new THREE.Mesh(new THREE.ConeGeometry(H * 0.32, H * 0.8, 4), E); e.position.set(sx * H * 0.5, H * 0.92, -H * 0.05); e.rotation.set(-0.1, 0.78, -sx * 0.25); e.castShadow = true; h.add(e); if (species === 'fox') { const t = new THREE.Mesh(new THREE.ConeGeometry(H * 0.14, H * 0.3, 4), fur(0x2a2020)); t.position.set(sx * H * 0.62, H * 1.22, -H * 0.06); t.rotation.set(-0.1, 0.78, -sx * 0.25); h.add(t); } }
    else if (s.ears === 'rabbit') { const e = ball(E, sx * H * 0.32, H * 1.45, -H * 0.15, H * 0.22, H * 0.75, H * 0.1); e.rotation.z = -sx * 0.12; h.add(e); const ei = ball(pink, sx * H * 0.32, H * 1.45, -H * 0.08, H * 0.12, H * 0.6, H * 0.05); ei.rotation.z = -sx * 0.12; h.add(ei); }
    else if (s.ears === 'tall') { const e = ball(E, sx * H * 0.75, H * 0.75, -H * 0.2, H * 0.18, H * 0.42, H * 0.08); e.rotation.z = -sx * 0.9; h.add(e); }
    else if (s.ears === 'flop') { const e = ball(E, sx * H * 0.85, H * 0.05, -H * 0.05, H * 0.2, H * 0.55, H * 0.12); e.rotation.z = sx * 0.25; h.add(e); }
    else if (s.ears === 'side') { const e = ball(E, sx * H * 1.05, H * 0.35, -H * 0.2, H * 0.36, H * 0.14, H * 0.18); e.rotation.z = sx * 0.15; h.add(e); }
    else if (s.ears === 'pig') { const e = new THREE.Mesh(new THREE.ConeGeometry(H * 0.3, H * 0.45, 3), C); e.position.set(sx * H * 0.55, H * 0.85, 0); e.rotation.set(0.55, 0, -sx * 0.35); e.castShadow = true; h.add(e); }
    else if (s.ears === 'banana') { const e = ball(E, sx * H * 0.4, H * 1.15, -H * 0.1, H * 0.13, H * 0.45, H * 0.1); e.rotation.z = -sx * 0.2; h.add(e); }
  }
  // détails par espèce
  const X = s.extra ?? [];
  if (X.includes('cheeks')) for (const sx of [-1, 1]) h.add(ball(fur(0xfff0e0), sx * H * 0.55, -H * 0.25, H * 0.35, H * 0.42, H * 0.38, H * 0.38));
  if (X.includes('tabby')) for (let k = 0; k < 4; k++) body.add(ball(fur(0x6e6a68), 0, y0 + s.tr * 0.82, hz + 0.02 + k * s.L * 0.18, s.tr * 0.78, s.tr * 0.16, 0.018));
  if (X.includes('wool')) { const W = fur(0xfbf6ec); for (let k = 0; k < 22; k++) { const a = k * 2.39, t = (k / 22) * 2 - 1; body.add(ball(W, Math.cos(a) * s.tr * 0.7, y0 + Math.sin(a) * s.tr * 0.55 + 0.02, t * s.L * 0.42, s.tr * 0.45)); } h.add(ball(W, 0, H * 0.7, -H * 0.1, H * 0.6, H * 0.4, H * 0.6)); }
  if (X.includes('fluff')) { const W = fur(0xf8ecd8); for (let k = 0; k < 18; k++) { const a = k * 2.39, t = (k / 18) * 2 - 1; body.add(ball(W, Math.cos(a) * s.tr * 0.72, y0 + Math.sin(a) * s.tr * 0.5, t * s.L * 0.38, s.tr * 0.42)); } for (let k = 0; k < 6; k++) body.add(ball(W, 0, nb.y + (nt.y - nb.y) * (k / 6), nb.z + (nt.z - nb.z) * (k / 6), H * 0.7)); h.add(ball(W, 0, H * 0.85, -H * 0.05, H * 0.65, H * 0.45, H * 0.65)); }
  if (X.includes('panda')) { const K = fur(0x26262a); body.add(ball(K, 0, y0 + s.tr * 0.1, cz - 0.02, s.tr * 1.03, s.tr * 0.7, s.tr * 0.5)); for (const sx of [-1, 1]) { const pt = ball(K, sx * H * 0.42, H * 0.12, H * 0.72, H * 0.24, H * 0.3, H * 0.12); pt.rotation.z = sx * 0.5; h.add(pt); } h.children.filter((o: any) => o.material?.color?.getHex?.() === 0x18120f).forEach((o) => { o.position.z += 0.01; }); }
  if (X.includes('mane')) { const MN = fur(0x9a5426), MN2 = fur(0xb86a30); for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + ring * 0.2; const r = H * (0.92 - ring * 0.08); h.add(ball((k + ring) % 2 ? MN : MN2, Math.cos(a) * r, Math.sin(a) * r * 0.95 + H * 0.02, -H * (0.15 + ring * 0.3), H * (0.38 - ring * 0.04))); } for (let k = 0; k < 8; k++) body.add(ball(MN, 0, y0 + s.tr * 0.5, cz + s.tr * 0.2 - k * 0.04, s.tr * 0.7, s.tr * 0.7, s.tr * 0.45)); }
  if (X.includes('spots')) { const W = fur(0xfff4e4); for (let k = 0; k < 10; k++) body.add(ball(W, (k % 2 ? 1 : -1) * s.tr * (0.5 + (k % 3) * 0.1), y0 + s.tr * 0.6, hz + (k / 10) * s.L * 0.8, 0.02)); }
  if (X.includes('antlers')) { const A = fur(0xe8d4b0); for (const sx of [-1, 1]) { const b0 = V(sx * H * 0.35, H * 0.8, -H * 0.1), b1 = V(sx * H * 0.75, H * 1.9, -H * 0.3), b2 = V(sx * H * 1.0, H * 2.5, -H * 0.1); h.add(bone(A, b0, b1, H * 0.06)); h.add(bone(A, b1, b2, H * 0.05)); h.add(bone(A, b1, V(sx * H * 0.55, H * 2.4, H * 0.25), H * 0.045)); h.add(bone(A, V(sx * H * 0.55, H * 1.35, -H * 0.2), V(sx * H * 0.95, H * 1.55, H * 0.25), H * 0.04)); } }
  if (X.includes('cowspots')) { const K = fur(0x2a2420); for (const [x, y, z, r] of [[0.5, 0.3, 0.2, 0.42], [-0.6, 0.1, -0.25, 0.5], [0.3, 0.55, -0.45, 0.38], [-0.2, 0.75, 0.35, 0.3]]) body.add(ball(K, x * s.tr, y0 + y * s.tr, z * s.L, s.tr * r, s.tr * r * 0.8, s.tr * r * 1.1)); h.add(ball(K, H * 0.4, H * 0.4, H * 0.3, H * 0.4, H * 0.35, H * 0.4)); }
  if (X.includes('horns')) for (const sx of [-1, 1]) { const hn = new THREE.Mesh(new THREE.ConeGeometry(H * 0.1, H * 0.45, 8), fur(0xf4ead0)); hn.position.set(sx * H * 0.6, H * 0.8, -H * 0.05); hn.rotation.z = -sx * 0.9; hn.castShadow = true; h.add(hn); }
  if (X.includes('udder')) body.add(ball(fur(0xf4b8b0), 0, y0 - s.tr * 0.9, hz + s.L * 0.12, s.tr * 0.3, s.tr * 0.2, s.tr * 0.3));
  // queue
  const T = fur(s.tailC ?? s.c); const tb = V(0, y0 + s.tr * 0.35, hz - s.tr * 0.95);
  if (s.tail === 'bushy') { body.add(bone(T, tb, tb.clone().add(V(0, -s.tr * 0.6, -s.L * 0.45)), s.tr * 0.55)); body.add(ball(fur(0xfff4e8), 0, tb.y - s.tr * 0.75, tb.z - s.L * 0.58, s.tr * 0.48)); }
  else if (s.tail === 'thin') { const t1 = tb.clone().add(V(0, s.tr * 0.35, -s.L * 0.16)), t2 = t1.clone().add(V(0, s.tr * 0.45, -s.L * 0.1)), t3 = t2.clone().add(V(0, s.tr * 0.3, -s.L * 0.02)); body.add(bone(T, tb, t1, s.lr * 0.62)); body.add(bone(T, t1, t2, s.lr * 0.56)); body.add(bone(T, t2, t3, s.lr * 0.5)); }
  else if (s.tail === 'tuft' || s.tail === 'cow') { const t1 = tb.clone().add(V(0, -s.tr * 1.2, -s.L * 0.15)); body.add(bone(C, tb, t1, s.lr * 0.25)); body.add(ball(T, 0, t1.y - s.lr * 0.6, t1.z, s.lr * 0.8, s.lr * 1.5, s.lr * 0.8)); }
  else if (s.tail === 'curl') { const t = new THREE.Mesh(new THREE.TorusGeometry(s.tr * 0.16, s.tr * 0.05, 6, 14, Math.PI * 1.7), C); t.position.copy(tb).add(V(0, 0, -0.01)); t.rotation.y = Math.PI / 2; body.add(t); }
  else if (s.tail === 'puff') body.add(ball(T, 0, tb.y, tb.z + 0.01, s.tr * 0.38));
  else body.add(ball(T, 0, tb.y, tb.z + 0.01, s.tr * 0.2));
  g.userData.ph = 0; g.userData.last = null; g.userData.stride = top;
  return g;
}
function duck(g: THREE.Group, body: THREE.Group, s: Spec) {
  const Y = fur(s.c), O = fur(0xff9a3a);
  for (const [n, x] of [[0, -0.04], [1, 0.04]] as const) { const p = new THREE.Group(); p.position.set(x, s.leg + 0.02, 0); p.name = 'leg' + n; p.add(bone(O, V(0, 0, 0), V(0, -s.leg, 0), s.lr)); p.add(ball(O, 0, -s.leg, 0.025, 0.03, 0.008, 0.04)); g.add(p); }
  const y0 = s.leg + s.tr * 0.9;
  body.add(ball(Y, 0, y0, 0, s.tr, s.tr * 0.9, s.tr * 1.2)); body.add(ball(Y, 0, y0 + s.tr * 0.2, -s.tr * 1.05, s.tr * 0.35, s.tr * 0.3, s.tr * 0.45));
  for (const sx of [-1, 1]) { const w = ball(fur(0xffd040), sx * s.tr * 0.85, y0 + s.tr * 0.1, -s.tr * 0.1, s.tr * 0.22, s.tr * 0.5, s.tr * 0.8); w.name = sx < 0 ? 'wingL' : 'wingR'; body.add(w); }
  const h = new THREE.Group(); h.name = 'head'; h.position.set(0, y0 + s.tr * 1.05, s.tr * 0.55); body.add(h); h.add(ball(Y, 0, 0, 0, s.head)); h.add(ball(O, 0, -s.head * 0.15, s.head * 0.95, s.head * 0.45, s.head * 0.16, s.head * 0.5));
  h.add(ball(Y, 0, s.head * 0.95, -s.head * 0.1, s.head * 0.18, s.head * 0.3, s.head * 0.18));
  eyes(h, s.head * 0.45, s.head * 0.2, s.head * 0.78, s.eye ?? 0.014);
  g.userData.ph = 0; g.userData.last = null; g.userData.stride = s.leg + 0.05;
  return g;
}
/** anime les pattes selon le déplacement réel (appelé à chaque image) ; la foulée dépend de la longueur des pattes */
export function animateAnimal(q: THREE.Object3D, worldPos: THREE.Vector3, dt: number, night = false) {
  const u = q.userData; if (!u.last) u.last = worldPos.clone();
  const d = worldPos.distanceTo(u.last); u.last.copy(worldPos);
  if (u.update) { u.update(dt, d > 0.0008, d, night); return; }
  const moving = d > 0.0008; u.amp = THREE.MathUtils.lerp(u.amp ?? 0, moving ? 1 : 0, Math.min(1, dt * 8)); u.ph += d * (2.2 / Math.max(0.05, (u.stride ?? 0.2) * q.scale.x));
  for (let n = 0; n < 4; n++) { const l = q.getObjectByName('leg' + n); if (l) l.rotation.x = Math.sin(u.ph + (n === 0 || n === 3 ? 0 : Math.PI)) * 0.42 * u.amp; }
  const b = q.getObjectByName('qbody'); if (b) { b.position.y = Math.abs(Math.sin(u.ph)) * 0.01 * u.amp; b.rotation.z = Math.sin(u.ph) * 0.025 * u.amp; }
  const hd = q.getObjectByName('head'); if (hd) hd.rotation.x = Math.sin(u.ph * 0.5) * 0.05 * u.amp;
  const wl = q.getObjectByName('wingL'), wr = q.getObjectByName('wingR'); if (wl && wr) { wl.rotation.z = Math.sin(u.ph * 2) * 0.3 * u.amp; wr.rotation.z = -wl.rotation.z; }
}
