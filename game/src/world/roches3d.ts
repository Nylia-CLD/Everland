// Rochers et souches de l'île (22/12), modelés d'un seul bloc : grands pans adoucis, arêtes usées plus claires, rien de collé dessus.
import * as THREE from 'three';

const C = (h: number) => new THREE.Color(h);
const rng = (seed: number) => { let s = (Math.abs(Math.floor(seed * 1000)) * 2654435761 + 131) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x: number, y: number, z: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return v - Math.floor(v); };
function noise(x: number, y: number, z: number) {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = ss(0, 1, x - a), v = ss(0, 1, y - b), w = ss(0, 1, z - c); const L = (p: number, q: number, t: number) => p + (q - p) * t;
  return L(L(L(hash(a, b, c), hash(a + 1, b, c), u), L(hash(a, b + 1, c), hash(a + 1, b + 1, c), u), v), L(L(hash(a, b, c + 1), hash(a + 1, b, c + 1), u), L(hash(a, b + 1, c + 1), hash(a + 1, b + 1, c + 1), u), v), w);
}
/** hiver : la neige se pose sur le dessus des rochers et des souches */
export const ROCHE = { neige: false };
const cache = new Map<string, THREE.BufferGeometry>();
let MAT: THREE.MeshStandardMaterial | null = null;
function piece(geo: THREE.BufferGeometry, name: string) {
  MAT ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); const m = new THREE.Mesh(geo, MAT); m.castShadow = m.receiveShadow = true; m.name = name; return m;
}

/** rocher d'environ 1 m, posé au sol ; `shore` : pierre blonde et ronde de la plage, `boulder` : gros bloc du rivage */
export function rocher3d(seed: number, variant?: string) {
  const va = Math.abs(Math.floor(seed)) % 4, sable = variant === 'shore', key = `r:${va}:${sable}:${ROCHE.neige}`; let geo = cache.get(key);
  if (!geo) {
    const R = rng(va * 3.7 + (sable ? 40 : 1)), soft = sable ? 9 : 17; const P: { n: THREE.Vector3; d: number; t: number }[] = [];
    // le bloc est taillé par des plans : un dessus légèrement penché, une couronne de pans hauts, une couronne de pans de côté
    const plane = (yaw: number, el: number, d: number) => P.push({ n: new THREE.Vector3(Math.cos(yaw) * Math.cos(el), Math.sin(el), Math.sin(yaw) * Math.cos(el)), d, t: R() });
    const tall = [0.5, 0.43, 0.56, 0.47][va], a0 = R() * 6.28; plane(a0, 1.38, tall); const n1 = 5, n2 = 6;
    for (let k = 0; k < n1; k++) plane(a0 + ((k + 0.5 + (R() - 0.5) * 0.5) / n1) * Math.PI * 2, 0.62 + R() * 0.3, 0.42 + R() * 0.09);
    for (let k = 0; k < n2; k++) plane(a0 + ((k + (R() - 0.5) * 0.6) / n2) * Math.PI * 2, 0.02 + R() * 0.2, 0.43 + R() * 0.08);
    const ico = new THREE.IcosahedronGeometry(1, 22), pos = ico.attributes.position, v = new THREE.Vector3(), n = pos.count, col = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    // distance au bord dans la direction v : minimum adouci des plans (arêtes arrondies)
    const cut = (x: THREE.Vector3) => { let s = 0; for (const p of P) { const c = x.dot(p.n); if (c > 0.02) s += Math.pow(c / p.d, soft); } return Math.pow(s + 1e-9, -1 / soft); };
    const surf = (x: THREE.Vector3, out: THREE.Vector3) => { const r = Math.min(0.72, cut(x)) * (1 + 0.035 * (noise(x.x * 3 + va * 9, x.y * 3, x.z * 3) - 0.5)); return out.copy(x).multiplyScalar(r); };
    const base = sable ? C(0xd9c39c) : C([0x9b9a98, 0xa39f98, 0x94979b, 0x9d9992][va]), lo = sable ? C(0xa98a62) : C(0x6b6a70), hi = sable ? C(0xf4e6c8) : C(0xcfcbc2), snow = C(0xeef4fb), c = new THREE.Color();
    const e = 0.012, a = new THREE.Vector3(), b = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), q0 = new THREE.Vector3(), q1 = new THREE.Vector3(), q2 = new THREE.Vector3(), nn = new THREE.Vector3();
    for (let k = 0; k < n; k++) {
      v.fromBufferAttribute(pos, k).normalize(); if (v.y < -0.35) { v.y = -0.35; v.normalize(); } surf(v, q0);
      t1.set(-v.z, 0, v.x).normalize(); t2.crossVectors(v, t1).normalize(); surf(a.copy(v).addScaledVector(t1, e).normalize(), q1).sub(q0); surf(b.copy(v).addScaledVector(t2, e).normalize(), q2).sub(q0); nn.crossVectors(q1, q2).normalize(); if (nn.dot(v) < 0) nn.negate();
      // teinte de chaque pan + arêtes usées, là où deux pans se partagent le point
      let s = 0, m = 0, tint = 0; for (const p of P) { const w = Math.pow(Math.max(0, v.dot(p.n)) / p.d, soft); s += w; tint += w * p.t; m = Math.max(m, w); } tint /= s || 1; const edge = 1 - ss(0.5, 0.86, m / (s || 1));
      const grain = noise(q0.x * 9, q0.y * 9, q0.z * 9) * 0.6 + noise(q0.x * 24, q0.y * 24, q0.z * 24) * 0.4;
      c.copy(base).lerp(lo, 0.34 * (1 - tint)).lerp(hi, 0.3 * ss(0.3, 0.95, nn.y) + 0.36 * edge * ss(-0.1, 0.3, nn.y)).multiplyScalar(0.93 + 0.14 * grain); c.lerp(lo, 0.55 * (1 - ss(-0.02, 0.16, q0.y + (grain - 0.5) * 0.06)));
      if (ROCHE.neige) c.lerp(snow, ss(0.62, 0.8, nn.y + (grain - 0.5) * 0.18) * ss(0.12, 0.25, q0.y));
      pos.setXYZ(k, q0.x * 1.04, Math.max(-0.12, q0.y * 1.12), q0.z); nor.set([nn.x, nn.y, nn.z], k * 3); col.set([c.r, c.g, c.b], k * 3);
    }
    geo = ico; geo.deleteAttribute('uv'); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeBoundingBox(); geo.computeBoundingSphere(); cache.set(key, geo);
  }
  return piece(geo, 'rocher');
}

/** souche : pied évasé en racines, écorce en côtes, dessus clair avec ses cernes. `birch` : écorce blanche du bouleau */
export function souche3d(kind = 'round') {
  const bir = kind === 'birch', key = `s:${bir}:${kind === 'pine'}:${ROCHE.neige}`; let geo = cache.get(key);
  if (!geo) {
    const NA = 72, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color(); const R0 = bir ? 0.17 : 0.25, top = bir ? 0.26 : 0.3, roots = bir ? 5 : 6;
    const bark = bir ? C(0xe9e4d8) : C(kind === 'pine' ? 0x86502c : 0x8d5c36), dark = bir ? C(0x3c3632) : C(0x5a3520), wood = C(0xe9c48c), ring = C(0xb98550), heart = C(0xd9a765), snow = C(0xeef4fb);
    const rad = (a: number, h: number) => { const f = Math.pow(1 - h, 2.6), lobe = Math.pow(0.5 + 0.5 * Math.cos(a * roots + 0.7 * Math.sin(a * 2)), 1.6); return R0 * (1 + 0.03 * Math.sin(a * 3 + 1)) + f * (0.05 + lobe * (bir ? 0.12 : 0.17)) - 0.007 * Math.pow(Math.abs(Math.sin(a * 13 + Math.sin(a * 5))), 6) * (1 - f); };
    const add = (x: number, y: number, z: number) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); };
    const rows = [0, 0.06, 0.14, 0.24, 0.36, 0.5, 0.65, 0.8, 0.92, 0.985]; const edge = (a: number) => top + 0.012 * Math.sin(a * 2 + 1);
    rows.forEach((h) => { for (let k = 0; k <= NA; k++) { const a = (k / NA) * Math.PI * 2, r = rad(a, h) - (h > 0.97 ? 0.012 : 0), g = Math.pow(Math.abs(Math.sin(a * 13 + Math.sin(a * 5))), 6), y = h * edge(a) - (h === 0 ? 0.03 : 0);
      if (bir) c.copy(bark).lerp(dark, noise(a * 2.2, y * 22, 3) > 0.72 ? 0.85 : 0.08 * (1 - h)); else c.copy(bark).lerp(dark, 0.55 * g + 0.3 * (1 - ss(0, 0.4, h))).multiplyScalar(0.94 + 0.14 * noise(a * 6, y * 9, 1)); add(Math.cos(a) * r, y, Math.sin(a) * r); } });
    const side = rows.length; for (let j = 0; j < side - 1; j++) for (let k = 0; k < NA; k++) { const q = j * (NA + 1) + k; idx.push(q, q + NA + 1, q + 1, q + 1, q + NA + 1, q + NA + 2); }
    // dessus : cernes légèrement décentrés, fente fine, bord d'écorce
    const b0 = pos.length / 3, NR = 30; for (let j = 0; j <= NR; j++) for (let k = 0; k <= NA; k++) { const f = 1 - j / NR, a = (k / NA) * Math.PI * 2, r = (rad(a, 0.985) - 0.012) * f, w = f * (1 + 0.04 * Math.sin(a * 3 + 2)); const line = Math.pow(0.5 + 0.5 * Math.cos(w * Math.PI * 2 * 5.0), 5);
      c.copy(wood).lerp(heart, 0.5 * (1 - f)).lerp(ring, line * 0.62 * ss(0.03, 0.15, f)); if (f > 0.93) c.lerp(bir ? bark : dark, 0.75); if (ROCHE.neige) c.lerp(snow, ss(0.25, 0.45, noise(Math.cos(a) * r * 9 + 4, Math.sin(a) * r * 9, 2) + 0.25)); add(Math.cos(a) * r + 0.02 * (1 - f), edge(a) + (f < 1 ? 0.004 : 0), Math.sin(a) * r); }
    for (let j = 0; j < NR; j++) for (let k = 0; k < NA; k++) { const q = b0 + j * (NA + 1) + k; idx.push(q, q + NA + 1, q + 1, q + 1, q + NA + 1, q + NA + 2); }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals(); cache.set(key, geo);
  }
  const g = new THREE.Group(); g.add(piece(geo, 'souche')); return g;
}
