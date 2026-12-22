// Fleurs de l'île (22/12) : 8 espèces modelées pétale par pétale. Chaque touffe = trois fleurs ouvertes à des hauteurs
// différentes, un bouton et un vrai feuillage, fondus en une seule pièce (couleurs dans les sommets) : un seul objet à dessiner.
import * as THREE from 'three';

type V3 = [number, number, number];
const C = (h: number) => new THREE.Color(h);
const mix = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
const rng = (seed: number) => { let s = (Math.abs(Math.floor(seed * 1000)) * 2654435761 + 97) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const WHITE = C(0xffffff), LEAF0 = C(0x2f7a34), LEAF1 = C(0x7cc552), STEM = C(0x5da544);

/** sculpteur : accumule des surfaces courbes dans une seule géométrie */
class Clay {
  pos: number[] = []; col: number[] = []; idx: number[] = []; m = new THREE.Matrix4(); private v = new THREE.Vector3();
  put(x: number, y: number, z: number, c: THREE.Color) { this.v.set(x, y, z).applyMatrix4(this.m); this.pos.push(this.v.x, this.v.y, this.v.z); this.col.push(c.r, c.g, c.b); return this.pos.length / 3 - 1; }
  grid(nu: number, nv: number, f: (u: number, v: number) => [V3, THREE.Color]) {
    const b = this.pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [p, c] = f(i / nu, j / nv); this.put(p[0], p[1], p[2], c); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = b + j * (nu + 1) + i; this.idx.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); }
  }
  /** pétale ou feuille : part de `r0` du cœur, dans la direction `yaw`, monte de `el` puis se courbe de `curl` ; `cup` le creuse */
  petal(o: { yaw: number; r0?: number; y?: number; len: number; wid: number; el: number; curl?: number; cup?: number; shape?: (t: number) => number; tint: (t: number, s: number) => THREE.Color; nu?: number; nv?: number; wave?: number; twist?: number }) {
    const nv = o.nv ?? 7, sh = o.shape ?? ROND, cy = Math.cos(o.yaw), sy = Math.sin(o.yaw); let r = o.r0 ?? 0, y = o.y ?? 0; const line: [number, number, number][] = [[r, y, o.el]];
    for (let k = 1; k <= nv; k++) { const a = o.el + (o.curl ?? 0) * ((k - 0.5) / nv); r += (Math.cos(a) * o.len) / nv; y += (Math.sin(a) * o.len) / nv; line.push([r, y, o.el + ((o.curl ?? 0) * k) / nv]); }
    this.grid(o.nu ?? 4, nv, (u, v) => { const s = u * 2 - 1, [rr, yy, a] = line[Math.round(v * nv)], w = o.wid * 0.5 * sh(v), q = s * w, lift = (o.cup ?? 0) * s * s * w + (o.wave ?? 0) * Math.sin(s * 5 + v * 9) * v * o.wid;
      const R = rr - Math.sin(a) * lift, Y = yy + Math.cos(a) * lift; return [[sy * R + cy * q, Y, cy * R - sy * q], o.tint(v, s)]; });
  }
  tube(pts: THREE.Vector3[], r0: number, r1: number, c0: THREE.Color, c1: THREE.Color, n = 6) {
    const cv = new THREE.CatmullRomCurve3(pts), N = 7, fr = cv.computeFrenetFrames(N, false);
    this.grid(n, N, (u, v) => { const k = Math.round(v * N), p = cv.getPoint(v), a = u * Math.PI * 2, r = r0 + (r1 - r0) * v, x = Math.cos(a) * r, y = Math.sin(a) * r; return [[p.x + fr.normals[k].x * x + fr.binormals[k].x * y, p.y + fr.normals[k].y * x + fr.binormals[k].y * y, p.z + fr.normals[k].z * x + fr.binormals[k].z * y], mix(c0, c1, v)]; });
  }
  ball(x: number, y: number, z: number, r: number, c: THREE.Color, sy = 1, n = 8, c2 = c) { this.grid(n, Math.max(4, n - 2), (u, v) => { const a = -u * Math.PI * 2, b = v * Math.PI; return [[x + Math.cos(a) * Math.sin(b) * r, y + Math.cos(b) * r * sy, z + Math.sin(a) * Math.sin(b) * r], mix(c2, c, v * 1.4)]; }); }
  done() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx); g.computeVertexNormals();
    // normales adoucies vers le haut : pétales lumineux des deux côtés, pas de facettes sombres
    const n = g.attributes.normal as THREE.BufferAttribute; for (let k = 0; k < n.count; k++) { let y = n.getY(k), x = n.getX(k), z = n.getZ(k); if (y < 0) { x = -x; y = -y; z = -z; } this.v.set(x, y + 0.55, z).normalize(); n.setXYZ(k, this.v.x, this.v.y, this.v.z); }
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
// silhouettes (largeur le long du pétale, 0 = pied, 1 = bout)
const ROND = (t: number) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + Math.pow(t, 0.72) * 0.86)), 0.62);
const LARGE = (t: number) => Math.min(1, 0.28 + t * 1.6) * Math.pow(Math.max(0, 1 - Math.pow(t, 6)), 0.5);
const POINTE = (t: number) => Math.sin(Math.PI * Math.min(1, 0.1 + Math.pow(t, 0.7) * 0.9));
const LANCE = (t: number) => Math.min(1, 0.5 + t * 2) * Math.pow(1 - t, 0.62);

/** dégradé d'un pétale : cœur plus profond, bout et bords plus clairs, fine nervure */
const vif = (hex: number) => { const c = C(hex); return c.setRGB(Math.pow(c.r, 1.12), Math.pow(c.g, 1.55), Math.pow(c.b, 1.4)); };   // teinte plus franche ; le blanc reste blanc
function shade(hex: number, deep = 0.62, light = 0.22, heart?: THREE.Color, heartTo = 0.3) {
  const c = vif(hex), pale = c.r + c.g + c.b > 2.4, a = pale ? mix(c, C(0xdfe6bc), 0.5) : c.clone().multiplyScalar(deep), b = mix(c, WHITE, pale ? 0 : light * 0.45);
  return (t: number, s: number) => { const k = mix(a, b, Math.pow(t, 0.75) * 0.85 + Math.abs(s) * 0.15); k.multiplyScalar(1 - 0.1 * Math.exp(-s * s * 60) * (1 - t)); return heart && t < heartTo ? mix(heart, k, Math.pow(t / heartTo, 2)) : k; };
}
const leafTint = (t: number, s: number) => mix(LEAF0, LEAF1, 0.25 + t * 0.6 + Math.abs(s) * 0.12).multiplyScalar(1 - 0.16 * Math.exp(-s * s * 50));
const GOLD = C(0xf7b52c), GOLD2 = C(0xffe07a), DARK = C(0x2b2030);

type Head = (k: Clay, hex: number, R: () => number, bud: boolean) => void;
const TAU = Math.PI * 2;
function sepals(k: Clay, len = 0.045, el = 0.3) { for (let i = 0; i < 5; i++) k.petal({ yaw: (i / 5) * TAU, r0: 0.006, y: -0.006, len, wid: 0.022, el, curl: 0.5, shape: POINTE, tint: leafTint, nu: 2, nv: 3 }); }
const HEADS: Record<string, { head: Head; tilt: number; leaves: 'lame' | 'feuille'; h: number }> = {
  tulipe: { tilt: 0.12, leaves: 'lame', h: 0.4, head: (k, hex, R, bud) => { const s = bud ? 0.72 : 1, T = shade(hex, 0.66, 0.3);
    for (let i = 0; i < 3; i++) k.petal({ yaw: (i / 3) * TAU + 0.5, r0: 0.012, len: 0.175 * s, wid: 0.125 * s, el: 0.5, curl: 1.75, cup: 0.75, tint: T, nu: 5, nv: 8 });
    for (let i = 0; i < 3; i++) k.petal({ yaw: (i / 3) * TAU + 0.5 + TAU / 6, r0: 0.016, len: 0.17 * s, wid: 0.13 * s, el: 0.38, curl: bud ? 1.8 : 1.5, cup: 0.7, tint: T, nu: 5, nv: 8 }); } },
  rose: { tilt: 0.42, leaves: 'feuille', h: 0.36, head: (k, hex, R, bud) => { const T = shade(hex, 0.5, 0.24); sepals(k, 0.06, 0.1);
    const rings = bud ? [[3, 0.07, 0.07, 1.25, 0.5, 0.004], [4, 0.085, 0.085, 1.05, 0.5, 0.01]] : [[3, 0.062, 0.062, 1.3, 0.45, 0.003], [4, 0.08, 0.085, 1.05, 0.35, 0.008], [5, 0.1, 0.105, 0.85, 0.35, 0.013], [6, 0.112, 0.112, 0.6, 0.15, 0.018], [6, 0.112, 0.11, 0.28, -0.35, 0.02]];
    rings.forEach(([n, len, wid, el, curl, r0], q) => { for (let i = 0; i < n; i++) k.petal({ yaw: (i / n) * TAU + q * 0.75, r0, y: 0.004, len, wid, el, curl, cup: 0.55, shape: LARGE, tint: T, nu: 5, nv: 7 }); });
    k.ball(0, 0.04, 0, 0.018, C(hex).multiplyScalar(0.55), 1.4, 6); } },
  cosmos: { tilt: 0.7, leaves: 'feuille', h: 0.42, head: (k, hex, R, bud) => { const T = shade(hex, 0.78, 0.2), n = 8; if (bud) { sepals(k, 0.05, 0.9); k.ball(0, 0.02, 0, 0.034, C(hex), 1.1, 8, mix(C(hex), WHITE, 0.3)); return; }
    for (let i = 0; i < n; i++) k.petal({ yaw: (i / n) * TAU, r0: 0.02, y: (i % 2) * 0.004, len: 0.122, wid: 0.078, el: 0.32, curl: -0.4, cup: 0.22, shape: (t) => LARGE(t), tint: T, nu: 4, nv: 5, wave: 0.02 });
    k.ball(0, 0.012, 0, 0.034, GOLD, 0.6, 10, GOLD2); for (let i = 0; i < 9; i++) k.ball(Math.cos(i * 0.7) * 0.03, 0.026, Math.sin(i * 0.7) * 0.03, 0.007, C(0xe08a1c), 1, 4); } },
  pensee: { tilt: 1.02, leaves: 'feuille', h: 0.27, head: (k, hex, R, bud) => { if (bud) { sepals(k, 0.05, 0.9); k.ball(0, 0.03, 0, 0.032, C(hex), 1.3, 8); return; }
    const T = shade(hex, 0.8, 0.2), V = shade(hex, 0.8, 0.2, DARK, 0.44);
    // la fleur regarde vers +y (puis inclinée vers l'avant) ; -z = haut de la fleur
    for (const s of [-1, 1]) k.petal({ yaw: Math.PI + s * 0.5, r0: 0.004, y: 0, len: 0.13, wid: 0.13, el: 0.05, curl: 0.18, cup: 0.12, tint: T, nu: 5, nv: 6, wave: 0.025 });
    for (const s of [-1, 1]) k.petal({ yaw: s * 1.42, r0: 0.004, y: 0.008, len: 0.118, wid: 0.118, el: 0.07, curl: 0.12, cup: 0.12, tint: V, nu: 5, nv: 6, wave: 0.025 });
    k.petal({ yaw: 0, r0: 0.004, y: 0.013, len: 0.125, wid: 0.165, el: 0.08, curl: 0.05, cup: 0.1, tint: V, nu: 7, nv: 6, wave: 0.03 }); k.ball(0, 0.022, 0.006, 0.015, GOLD, 0.7, 7, GOLD2); } },
  anemone: { tilt: 0.55, leaves: 'feuille', h: 0.36, head: (k, hex, R, bud) => { if (bud) { sepals(k, 0.055, 0.9); k.ball(0, 0.028, 0, 0.036, C(hex), 1.15, 8); return; } const T = shade(hex, 0.85, 0.16, mix(WHITE, C(hex), 0.12), 0.42);
    for (let q = 0; q < 2; q++) for (let i = 0; i < 5; i++) k.petal({ yaw: (i / 5) * TAU + q * 0.63, r0: 0.012, y: 0.006 * (1 - q), len: 0.112 + q * 0.012, wid: 0.108, el: 0.42 - q * 0.18, curl: 0.12, cup: 0.35, tint: T, nu: 4, nv: 6 });
    k.ball(0, 0.022, 0, 0.026, DARK, 0.9, 9, C(0x5a4668)); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, r = i % 2 ? 0.043 : 0.036; k.ball(Math.cos(a) * r, 0.034, Math.sin(a) * r, 0.0062, DARK, 1.2, 4); } } },
  lys: { tilt: 0.85, leaves: 'lame', h: 0.46, head: (k, hex, R, bud) => { const T = shade(hex, 0.86, 0.12, mix(C(0xb9d676), C(hex), 0.25), 0.3);
    if (bud) { for (let i = 0; i < 4; i++) k.petal({ yaw: (i / 4) * TAU, r0: 0.008, len: 0.15, wid: 0.06, el: 1.2, curl: 0.5, cup: 0.8, shape: POINTE, tint: T, nu: 3, nv: 5 }); return; }
    for (let i = 0; i < 6; i++) k.petal({ yaw: (i / 6) * TAU, r0: 0.01, y: (i % 2) * 0.004, len: 0.2, wid: i % 2 ? 0.085 : 0.07, el: 1.12, curl: -1.75, cup: 0.3, shape: POINTE, tint: T, nu: 4, nv: 9 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5, x = Math.cos(a), z = Math.sin(a); k.tube([new THREE.Vector3(0, 0.01, 0), new THREE.Vector3(x * 0.018, 0.07, z * 0.018), new THREE.Vector3(x * 0.042, 0.115, z * 0.042)], 0.0025, 0.002, C(0xe8f0b8), C(0xf4f4d0), 4); k.ball(x * 0.043, 0.117, z * 0.043, 0.0085, C(0xb0521c), 0.6, 5); } } },
  jacinthe: { tilt: 0.06, leaves: 'lame', h: 0.16, head: (k, hex, R, bud) => { const T = shade(hex, 0.72, 0.3), n = bud ? 14 : 34, H = bud ? 0.15 : 0.27, m0 = k.m.clone(); k.tube([new THREE.Vector3(0, -0.01, 0), new THREE.Vector3(0, H * 0.5, 0), new THREE.Vector3(0, H, 0)], 0.012, 0.006, STEM, LEAF1, 5);
    for (let i = 0; i < n; i++) { const t = i / (n - 1), a = i * 2.4, r = 0.02 + 0.024 * Math.sin(Math.PI * (0.25 + t * 0.6)), sc = (bud ? 0.75 : 1) * (1.06 - 0.45 * t * t), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(a), 0.12 + t * 0.9, Math.cos(a)).normalize());
      k.m = m0.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(a) * r, 0.03 + H * t * 0.95, Math.cos(a) * r), q, new THREE.Vector3(sc, sc, sc)));
      for (let p = 0; p < 5; p++) k.petal({ yaw: (p / 5) * TAU, r0: 0.003, y: 0.008, len: 0.045, wid: 0.024, el: 0.85, curl: -1.3, shape: POINTE, tint: T, nu: 2, nv: 3 }); }
    k.m = m0; } },
  chrysantheme: { tilt: 0.55, leaves: 'feuille', h: 0.36, head: (k, hex, R, bud) => { const T = shade(hex, 0.58, 0.26); if (bud) { sepals(k, 0.05, 0.6); for (let i = 0; i < 9; i++) k.petal({ yaw: (i / 9) * TAU, r0: 0.01, len: 0.07, wid: 0.03, el: 0.9, curl: 1.0, cup: 0.5, tint: T, nu: 2, nv: 4 }); return; }
    const rings = [[17, 0.125, 0.036, 0.05, 0.35], [15, 0.115, 0.034, 0.35, 0.45], [12, 0.095, 0.032, 0.7, 0.6], [8, 0.07, 0.028, 1.05, 0.8]];
    rings.forEach(([n, len, wid, el, curl], q) => { for (let i = 0; i < n; i++) k.petal({ yaw: (i / n) * TAU + q * 0.31, r0: 0.01, y: 0.006 + q * 0.007, len: len * (0.94 + 0.12 * R()), wid, el, curl, cup: 0.6, tint: T, nu: 2, nv: 4 }); });
    k.ball(0, 0.045, 0, 0.018, mix(C(hex), C(0xd8e070), 0.5), 0.8, 6); } },
};

let MAT: THREE.MeshStandardMaterial | null = null;
const cache = new Map<string, THREE.BufferGeometry>();
/** touffe de fleurs d'une espèce et d'une couleur ; trois arrangements possibles selon la graine */
export function fleur3d(color: number, seed: number, species: string) {
  const sp = HEADS[species] ?? HEADS.cosmos, va = Math.abs(Math.floor(seed)) % 3, key = species + ':' + color + ':' + va; let geo = cache.get(key);
  if (!geo) {
    const k = new Clay(), R = rng(va * 7.3 + species.length * 1.7 + 1), a0 = va * 1.1 + 0.4, one = species === 'jacinthe';
    const tops: { x: number; z: number; h: number; s: number; bud: boolean; yaw: number }[] = [];
    const rad = species === 'pensee' ? 0.13 : 0.125; for (let i = 0; i < 3; i++) { const a = a0 + (i / 3) * TAU + (R() - 0.5) * 0.4; tops.push({ x: Math.sin(a) * rad, z: Math.cos(a) * rad, h: sp.h * (0.84 + 0.13 * i) - Math.cos(a) * 0.035, s: 1.04 - 0.07 * i, bud: false, yaw: (R() - 0.5) * 0.9 + Math.sin(a) * 0.5 }); }
    if (!one) tops.push({ x: Math.sin(a0 + 1.0) * 0.17, z: Math.cos(a0 + 1.0) * 0.17, h: sp.h * 0.62, s: 0.8, bud: true, yaw: a0 });
    for (const t of tops) {
      const base = new THREE.Vector3(t.x * 0.35, 0, t.z * 0.35), top = new THREE.Vector3(t.x, t.h, t.z), back = one ? 0 : 0.02;
      k.tube([base, new THREE.Vector3(t.x * 0.72, t.h * 0.5, t.z * 0.72 - back), top], 0.0105, 0.0075, C(0x3f8a38), STEM, 5);
      const tilt = t.bud ? sp.tilt * 0.4 : sp.tilt; const m = new THREE.Matrix4().compose(top, new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, t.yaw, 0, 'YXZ')), new THREE.Vector3(t.s, t.s, t.s)); k.m.copy(m); sp.head(k, color, R, t.bud); k.m.identity();
      if (sp.leaves === 'feuille') for (let q = 0; q < 2; q++) { const y = t.h * (0.28 + 0.26 * q), f = y / t.h; k.m.makeTranslation(t.x * (0.35 + 0.65 * f), 0, t.z * (0.35 + 0.65 * f)); k.petal({ yaw: t.yaw + q * 2.6 + R() * 1.5, y, len: 0.12, wid: 0.062, el: 0.6, curl: -0.9, cup: 0.25, tint: leafTint, nu: 4, nv: 4 }); k.m.identity(); }
    }
    if (sp.leaves === 'lame') for (let i = 0; i < 9; i++) k.petal({ yaw: (i / 9) * TAU + R() * 0.5, r0: 0.02 + R() * 0.03, len: 0.26 + R() * 0.1, wid: 0.085, el: 1.32 - R() * 0.3, curl: -1.2 - R() * 0.5, cup: 0.45, shape: LANCE, tint: leafTint, nu: 4, nv: 7 });
    else for (let i = 0; i < 11; i++) k.petal({ yaw: (i / 11) * TAU + R() * 0.4, r0: 0.03, len: 0.17 + R() * 0.05, wid: 0.11, el: 0.6 + R() * 0.35, curl: -0.95, cup: 0.25, tint: leafTint, nu: 4, nv: 5, wave: 0.02 });
    geo = k.done(); cache.set(key, geo);
  }
  return pose(geo);
}
function pose(geo: THREE.BufferGeometry) {
  if (!MAT) { MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide });
    // un pétale est éclairé pareil des deux côtés (sinon son revers vire au noir)
    MAT.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; MAT.customProgramCacheKey = () => 'fleur3d'; }
  const m = new THREE.Mesh(geo, MAT); m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); return g;
}

/** mauvaises herbes : touffe d'herbe, petite fleur blanche, trèfle, pissenlit (3 arrangements chacune) */
export function herbe3d(seed: number) {
  const n = Math.abs(Math.floor(seed)), kind = ['touffe', 'fleurette', 'trefle', 'pissenlit', 'touffe'][n % 5], va = Math.floor(n / 5) % 3, key = 'h:' + kind + ':' + va; let geo = cache.get(key);
  if (!geo) {
    const k = new Clay(), R = rng(va * 5.1 + kind.length * 2.3 + 3); const G0 = C(0x3f8f33), G1 = C(0xa6dc5c);
    const brin = (a: number, r: number, len: number, wid: number, el: number, curl: number) => k.petal({ yaw: a, r0: r, len, wid, el, curl, cup: 0.4, shape: LANCE, nu: 2, nv: 6, tint: (t) => mix(G0, G1, 0.1 + t * 0.95) });
    if (kind === 'touffe') { for (let i = 0; i < 26; i++) { const q = i / 26, r = q * 0.07; brin(i * 2.4 + R() * 0.4, r, (0.44 - q * 0.17) * (0.85 + R() * 0.3), 0.042 + R() * 0.014, 1.52 - q * 0.4, -0.35 - q * 0.75 - R() * 0.3); } }
    else if (kind === 'trefle') { for (let i = 0; i < 15; i++) { const a = i * 2.4 + R() * 0.3, r = 0.03 + Math.sqrt(i / 15) * 0.17, h = 0.19 - r * 0.45 + R() * 0.04, x = Math.sin(a) * r, z = Math.cos(a) * r;
      k.tube([new THREE.Vector3(x * 0.4, 0, z * 0.4), new THREE.Vector3(x * 0.8, h * 0.6, z * 0.8), new THREE.Vector3(x, h, z)], 0.005, 0.004, G0, STEM, 4);
      k.m.compose(new THREE.Vector3(x, h, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3 * (r / 0.2), a, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
      for (let q = 0; q < 3; q++) k.petal({ yaw: (q / 3) * TAU + R() * 0.2, r0: 0.002, len: 0.08, wid: 0.09, el: 0.22, curl: -0.3, cup: 0.25, shape: LARGE, nu: 4, nv: 4, tint: (t, s) => mix(mix(G0, G1, 0.3 + t * 0.35), C(0xd6f0a8), Math.exp(-Math.pow((t - 0.55 + s * s * 0.15) * 9, 2)) * 0.38) }); k.m.identity(); }
      for (let i = 0; i < 2; i++) { const a = va + i * 2.6, x = Math.sin(a) * 0.07, z = Math.cos(a) * 0.07; k.tube([new THREE.Vector3(x * 0.4, 0, z * 0.4), new THREE.Vector3(x, 0.13, z), new THREE.Vector3(x, 0.24, z)], 0.005, 0.004, G0, STEM, 4); for (let q = 0; q < 26; q++) { const t = q / 25, e = 1.35 - t * 1.5; k.m.makeTranslation(x, 0.24, z); k.petal({ yaw: q * 2.4, r0: 0.004, len: 0.05, wid: 0.02, el: e, curl: 0.4, shape: POINTE, nu: 2, nv: 2, tint: (v) => mix(C(0xf2a9c4), WHITE, v * 1.3) }); k.m.identity(); } } }
    else { const jaune = kind === 'pissenlit';
      for (let i = 0; i < 11; i++) k.petal({ yaw: (i / 11) * TAU + R() * 0.35, r0: 0.015, len: 0.2 + R() * 0.06, wid: jaune ? 0.07 : 0.05, el: 0.62 + R() * 0.3, curl: -1.0, cup: 0.3, nu: 4, nv: 9, tint: leafTint, shape: jaune ? (t) => (0.35 + 0.65 * t) * Math.pow(1 - Math.pow(t, 5), 0.6) * (0.78 + 0.28 * Math.abs(Math.sin(t * 13))) : POINTE });
      const F = jaune ? [[0.02, 0.03, 0.31, 1], [0.11, -0.05, 0.22, 0.85], [-0.1, -0.03, 0.16, 0.6]] : [[0.03, 0.05, 0.3, 1], [0.12, -0.03, 0.23, 0.9], [-0.1, 0.02, 0.25, 0.95], [-0.02, -0.1, 0.33, 0.9], [0.05, 0.13, 0.17, 0.8]];
      F.forEach(([x, z, h, sc], i) => { k.tube([new THREE.Vector3(x * 0.2, 0, z * 0.2), new THREE.Vector3(x * 0.8, h * 0.55, z * 0.8), new THREE.Vector3(x, h, z)], 0.0065, 0.005, G0, STEM, 5);
        k.m.compose(new THREE.Vector3(x, h, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, x * 3 + va, 0, 'YXZ')), new THREE.Vector3(sc, sc, sc));
        if (jaune) { [[16, 0.075, 0.15], [14, 0.065, 0.5], [11, 0.05, 0.9], [7, 0.036, 1.25]].forEach(([m, len, el], q) => { for (let a = 0; a < m; a++) k.petal({ yaw: (a / m) * TAU + q * 0.3, r0: 0.004, y: q * 0.004, len, wid: 0.02, el, curl: 0.3, nu: 2, nv: 3, tint: (t) => mix(C(0xf0a01c), C(0xffe04a), 0.25 + t) }); }); }
        else { for (let a = 0; a < 9; a++) k.petal({ yaw: (a / 9) * TAU, r0: 0.012, len: 0.052, wid: 0.028, el: 0.25, curl: -0.2, nu: 2, nv: 3, tint: (t) => mix(C(0xe8e6c8), WHITE, 0.4 + t) }); k.ball(0, 0.006, 0, 0.018, GOLD, 0.65, 7, GOLD2); }
        k.m.identity(); }); }
    geo = k.done(); cache.set(key, geo);
  }
  const g = pose(geo); g.children[0].scale.setScalar(1.15); return g;
}
