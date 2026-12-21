// Insectes v3 : ailes dessinées (formes + motifs peints), corps segmentés, yeux brillants, carapaces vernies.
// Avant = +z, haut = +y. Les ailes qui battent s'appellent 'wl' / 'wr'.
import * as THREE from 'three';

const hx = (c: number) => '#' + c.toString(16).padStart(6, '0');
const mat = (c: number, r = 0.5, extra: any = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
const gloss = (c: number, metal = 0.1) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, metalness: metal, clearcoat: 1, clearcoatRoughness: 0.15 });
const SPH = new THREE.SphereGeometry(1, 18, 12);
function ball(m: THREE.Material, x: number, y: number, z: number, sx: number, sy = sx, sz = sx) { const o = new THREE.Mesh(SPH, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; return o; }
function stick(m: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, r: number) {
  const d = new THREE.Vector3().subVectors(b, a); const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, d.length(), 5), m);
  o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); return o;
}
function eyes(g: THREE.Group, x: number, y: number, z: number, r: number) {
  const E = mat(0x141018, 0.15), W = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const s of [-1, 1]) { g.add(ball(E, s * x, y, z, r)); g.add(ball(W, s * x + s * r * 0.25, y + r * 0.4, z + r * 0.7, r * 0.3)); }
}
function antennae(g: THREE.Group, m: THREE.Material, base: THREE.Vector3, len: number, club = true, spread = 0.5) {
  for (const s of [-1, 1]) {
    const pts = [base.clone().setX(s * base.x || s * 0.006), new THREE.Vector3(s * len * spread * 0.5, base.y + len * 0.55, base.z + len * 0.45), new THREE.Vector3(s * len * spread, base.y + len * 0.8, base.z + len * 0.75)];
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, len * 0.035, 4), m));
    if (club) g.add(ball(m, pts[2].x, pts[2].y, pts[2].z, len * 0.09));
  }
}
function legs(g: THREE.Group, m: THREE.Material, y: number, zs: number[], span: number, r = 0.004) {
  for (const z of zs) for (const s of [-1, 1]) {
    const a = new THREE.Vector3(s * span * 0.2, y, z), k = new THREE.Vector3(s * span * 0.75, y + span * 0.25, z + (z > 0 ? 0.01 : -0.01)), f = new THREE.Vector3(s * span, 0.0, z + (z > 0 ? 0.03 : -0.03));
    g.add(stick(m, a, k, r)); g.add(stick(m, k, f, r * 0.8));
  }
}
// ---------- ailes peintes ----------
const texCache = new Map<string, THREE.Texture>();
function wingTex(kind: string, c1: number, c2: number, c3?: number) {
  const key = [kind, c1, c2, c3].join(':'); const hit = texCache.get(key); if (hit) return hit;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d')!;
  const base = new THREE.Color(c1), lite = base.clone().lerp(new THREE.Color(0xffffff), 0.35);
  // dégradé du corps vers le bord
  const g = x.createRadialGradient(0, 128, 10, 0, 128, 260); g.addColorStop(0, '#' + lite.getHexString()); g.addColorStop(0.7, hx(c1)); g.addColorStop(1, hx(c1)); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  if (kind === 'moth') { x.globalAlpha = 0.25; for (let k = 0; k < 40; k++) { x.fillStyle = k % 2 ? hx(c2) : '#fff'; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 10, 0, 7); x.fill(); } x.globalAlpha = 1; x.strokeStyle = hx(c2); x.lineWidth = 6; x.beginPath(); x.arc(0, 128, 150, -1, 1); x.stroke(); }
  else {
    // nervures
    x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 2.5; for (let k = 0; k < 7; k++) { const a = -1.2 + k * 0.4; x.beginPath(); x.moveTo(0, 128); x.quadraticCurveTo(Math.cos(a) * 120, 128 + Math.sin(a) * 90, Math.cos(a) * 250, 128 + Math.sin(a) * 250); x.stroke(); }
    // bordure sombre + points blancs
    x.strokeStyle = hx(c2); x.lineWidth = 46; x.beginPath(); x.arc(0, 128, 225, -1.6, 1.6); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.9)'; for (let k = 0; k < 9; k++) { const a = -1.2 + k * 0.3; x.beginPath(); x.arc(Math.cos(a) * 222, 128 + Math.sin(a) * 222, 6, 0, 7); x.fill(); }
    if (c3 !== undefined) { // ocelle
      for (const [r, c] of [[34, c2], [26, c3], [12, c2], [5, 0xffffff]] as [number, number][]) { x.fillStyle = hx(c); x.beginPath(); x.arc(150, 80, r, 0, 7); x.fill(); }
    }
  }
  // fines nervures et écailles sur toutes les ailes
  x.save(); x.lineCap = 'round';
  for (let k = 0; k < 11; k++) { const y = 8 + k * 24; x.strokeStyle = 'rgba(44,29,25,.52)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(0, 128); x.quadraticCurveTo(104, 104 + k * 5, 256, y); x.stroke(); x.strokeStyle = 'rgba(255,244,184,.4)'; x.lineWidth = 0.85; x.stroke(); }
  for (let d = 0; d < 1500; d++) { x.fillStyle = d % 2 ? '#fff4bf35' : '#2d25411f'; x.fillRect((d * 17.64) % 256, 128 + 127 * Math.sin(d * 1.65), 1.25, 1.8); }
  x.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; texCache.set(key, t); return t;
}
function wingShape(front: boolean, tail: boolean, sx: number) {
  const s = new THREE.Shape();
  if (front) { s.moveTo(0, 0.005); s.bezierCurveTo(0.05 * sx, 0.07, 0.15 * sx, 0.11, 0.2 * sx, 0.1); s.bezierCurveTo(0.22 * sx, 0.06, 0.19 * sx, 0.0, 0.15 * sx, -0.02); s.bezierCurveTo(0.09 * sx, -0.03, 0.03 * sx, -0.015, 0, -0.005); }
  else { s.moveTo(0, -0.003); s.bezierCurveTo(0.06 * sx, -0.005, 0.15 * sx, -0.03, 0.14 * sx, -0.08); if (tail) { s.lineTo(0.13 * sx, -0.1); s.lineTo(0.1 * sx, -0.17); s.lineTo(0.085 * sx, -0.1); } s.bezierCurveTo(0.08 * sx, -0.13, 0.03 * sx, -0.1, 0, -0.02); }
  return s;
}
function wingMesh(shape: THREE.Shape, m: THREE.Material) {
  const geo = new THREE.ShapeGeometry(shape, 16); const p = geo.attributes.position; const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, Math.abs(p.getX(i)) / 0.24, 0.5 + p.getY(i) / 0.36);
  const w = new THREE.Mesh(geo, m); w.rotation.x = Math.PI / 2; return w;   // ailes avant vers la tête (+z)
}
function lepido(g: THREE.Group, look: any, kind: string) {
  const c1 = look.c, c2 = look.c2 ?? 0x222222, c3 = look.c3;
  const wm = new THREE.MeshStandardMaterial({ map: wingTex(kind, c1, c2, c3), side: THREE.DoubleSide, roughness: 0.55, metalness: kind === 'butterfly' && c1 === 0x2a8aff ? 0.3 : 0 });
  const tail = kind === 'swallowtail', moth = kind === 'moth';
  for (const s of [-1, 1]) {
    const wg = new THREE.Group(); wg.name = s < 0 ? 'wl' : 'wr';
    const f = wingMesh(wingShape(true, false, moth ? 0.95 : 1), wm); const b = wingMesh(wingShape(false, tail, moth ? 0.9 : 1), wm);
    for (const w of [f, b]) { w.scale.x = s; wg.add(w); }
    wg.position.y = 0.012; wg.rotation.z = s * 0.25; g.add(wg);
  }
  const body = moth ? mat(c2, 0.9) : mat(0x2a2228, 0.7);
  g.add(ball(body, 0, 0.01, -0.035, moth ? 0.022 : 0.014, moth ? 0.022 : 0.014, 0.05));
  g.add(ball(body, 0, 0.012, 0.012, moth ? 0.024 : 0.017));
  g.add(ball(body, 0, 0.016, 0.036, moth ? 0.02 : 0.015));
  eyes(g, 0.011, 0.02, 0.044, 0.007);
  antennae(g, mat(0x2a2228, 0.6), new THREE.Vector3(0.004, 0.026, 0.044), 0.08, !moth, moth ? 0.8 : 0.5);
}

export function bugMesh3(look: { shape?: string; c: number; c2?: number; c3?: number }) {
  const g = new THREE.Group(); const sh = look.shape ?? 'butterfly'; const c1 = look.c, c2 = look.c2 ?? 0x222222;
  const K = mat(0x1c1820, 0.5);
  if (sh === 'butterfly' || sh === 'swallowtail' || sh === 'moth') lepido(g, look, sh);
  else if (sh === 'bee') {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const x = cv.getContext('2d')!; x.fillStyle = hx(c1); x.fillRect(0, 0, 64, 64); x.fillStyle = hx(c2); for (const y of [10, 30]) x.fillRect(0, y, 64, 9);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const bm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
    const ab = new THREE.Mesh(SPH, bm); ab.scale.set(0.04, 0.038, 0.05); ab.rotation.x = Math.PI / 2; ab.position.set(0, 0.04, -0.02); g.add(ab);
    g.add(ball(mat(c1, 1), 0, 0.045, 0.03, 0.03)); g.add(ball(K, 0, 0.045, 0.06, 0.024));
    eyes(g, 0.013, 0.05, 0.072, 0.009); antennae(g, K, new THREE.Vector3(0.006, 0.062, 0.07), 0.05, true, 0.6);
    g.add(ball(K, 0, 0.04, -0.072, 0.006, 0.006, 0.012));
    const wm = mat(0xeaf6ff, 0.1, { transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    for (const s of [-1, 1]) { const w = ball(wm, s * 0.04, 0.085, 0.0, 0.04, 0.004, 0.026); w.rotation.z = s * 0.4; const wg = new THREE.Group(); wg.add(w); wg.name = s < 0 ? 'wl' : 'wr'; g.add(wg); }
    legs(g, K, 0.03, [0.03, 0.0, -0.025], 0.05, 0.003);
  } else if (sh === 'ladybug') {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const x = cv.getContext('2d')!; x.fillStyle = hx(c1); x.fillRect(0, 0, 128, 64); x.fillStyle = hx(c2);
    for (const [u, v, r] of [[20, 20, 7], [44, 34, 8], [20, 46, 6], [84, 20, 7], [108, 34, 8], [84, 46, 6], [64, 10, 9]]) { x.beginPath(); x.arc(u, v, r, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 })); shell.scale.set(1, 0.85, 1.1); shell.position.y = 0.01; g.add(shell);
    g.add(stick(K, new THREE.Vector3(0, 0.054, -0.054), new THREE.Vector3(0, 0.054, 0.05), 0.0025));
    g.add(ball(K, 0, 0.02, 0.055, 0.026, 0.02, 0.02)); for (const s of [-1, 1]) g.add(ball(new THREE.MeshBasicMaterial({ color: 0xffffff }), s * 0.014, 0.03, 0.062, 0.008, 0.006, 0.006));
    eyes(g, 0.009, 0.026, 0.07, 0.005); legs(g, K, 0.01, [0.03, 0.0, -0.03], 0.06, 0.003);
  } else if (sh === 'beetle' || sh === 'stag') {
    const sm = gloss(c1, c1 === 0xffd040 ? 0.85 : 0.35);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), sm); shell.scale.set(0.95, 0.75, 1.35); shell.position.set(0, 0.012, -0.01); g.add(shell);
    g.add(stick(mat(0x000000, 0.4), new THREE.Vector3(0, 0.05, -0.075), new THREE.Vector3(0, 0.05, 0.055), 0.0018));
    g.add(ball(gloss(c2, 0.3), 0, 0.03, 0.07, 0.032, 0.025, 0.026)); g.add(ball(gloss(c2, 0.3), 0, 0.028, 0.097, 0.02, 0.016, 0.016));
    eyes(g, 0.017, 0.035, 0.1, 0.0055);
    if (sh === 'beetle') { const h = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.06, 8), gloss(c2, 0.3)); h.position.set(0, 0.058, 0.115); h.rotation.x = -0.6; g.add(h); }
    else for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0055, 6, 12, Math.PI * 0.85), gloss(c2, 0.3)); m.position.set(s * 0.012, 0.028, 0.12); m.rotation.set(-Math.PI / 2, 0, s > 0 ? -0.4 : Math.PI * 0.15 + 0.4); g.add(m); }
    legs(g, K, 0.015, [0.04, 0.0, -0.04], 0.075, 0.0035);
  } else if (sh === 'dragonfly') {
    const bm = gloss(c1, 0.4);
    for (let k = 0; k < 8; k++) g.add(ball(bm, 0, 0.02, -0.03 - k * 0.019, 0.009 - k * 0.0004, 0.009 - k * 0.0004, 0.012));
    g.add(ball(bm, 0, 0.022, 0.0, 0.016, 0.015, 0.024)); const E = gloss(c1 === 0x3a8af0 ? 0x2a5ab0 : 0x8a2a1a, 0.5); for (const s of [-1, 1]) g.add(ball(E, s * 0.012, 0.028, 0.03, 0.013));
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 32; const x = cv.getContext('2d')!; x.fillStyle = 'rgba(220,240,255,.45)'; x.fillRect(0, 0, 128, 32); x.strokeStyle = 'rgba(60,80,100,.45)'; x.lineWidth = 1; for (let i = 0; i < 128; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 4, 32); x.stroke(); } for (let j = 0; j < 32; j += 8) { x.beginPath(); x.moveTo(0, j); x.lineTo(128, j); x.stroke(); } x.fillStyle = 'rgba(40,40,40,.6)'; x.fillRect(116, 8, 8, 10);
    const t = new THREE.CanvasTexture(cv); const wm = new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide, roughness: 0.1, metalness: 0.3, depthWrite: false });
    for (const s of [-1, 1]) { const wg = new THREE.Group(); wg.name = s < 0 ? 'wl' : 'wr'; for (const [z, l] of [[0.012, 0.16], [-0.012, 0.15]]) { const sh2 = new THREE.Shape(); sh2.moveTo(0, -0.008); sh2.bezierCurveTo(l * 0.4, -0.02, l, -0.016, l, 0); sh2.bezierCurveTo(l, 0.014, l * 0.4, 0.016, 0, 0.008); const geo = new THREE.ShapeGeometry(sh2, 10); const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / l, 0.5 + p.getY(i) / 0.04); const w = new THREE.Mesh(geo, wm); w.rotation.x = -Math.PI / 2; w.scale.x = s; w.position.set(0, 0.03, z); wg.add(w); } g.add(wg); }
    legs(g, K, 0.015, [0.01, -0.005], 0.03, 0.0025);
  } else if (sh === 'grasshopper' || sh === 'mantis' || sh === 'phasme' || sh === 'cicada') {
    const L = sh === 'phasme' ? 2.4 : 1; const bm = mat(c1, 0.6), lm = mat(c2, 0.6);
    g.add(ball(bm, 0, 0.03, -0.02 * L, 0.016, 0.018, 0.06 * L));
    g.add(ball(bm, 0, 0.035, 0.05 * L, 0.014, 0.016, 0.022)); g.add(ball(bm, 0, 0.04, 0.075 * L, 0.016, 0.018, 0.016));
    eyes(g, 0.013, 0.046, 0.08 * L, 0.007); antennae(g, lm, new THREE.Vector3(0.004, 0.05, 0.085 * L), sh === 'grasshopper' ? 0.11 : 0.07, false, 0.4);
    if (sh === 'cicada') { g.add(ball(bm, 0, 0.035, 0.0, 0.03, 0.026, 0.05)); const wm = mat(c2, 0.1, { transparent: true, opacity: 0.5, side: THREE.DoubleSide }); for (const s of [-1, 1]) { const w = ball(wm, s * 0.026, 0.058, -0.03, 0.03, 0.004, 0.075); w.rotation.y = s * 0.2; g.add(w); } legs(g, mat(0x3a3020), 0.02, [0.03, 0.0, -0.02], 0.05); }
    else {
      legs(g, lm, 0.02, [0.04 * L, 0.01 * L], 0.05 * L);
      for (const s of [-1, 1]) { const a = new THREE.Vector3(s * 0.012, 0.03, -0.01 * L), k = new THREE.Vector3(s * 0.035, 0.075, -0.035 * L), f = new THREE.Vector3(s * 0.04, 0.0, -0.08 * L); g.add(stick(lm, a, k, 0.006)); g.add(stick(lm, k, f, 0.004)); }
      if (sh === 'mantis') for (const s of [-1, 1]) { const a = new THREE.Vector3(s * 0.01, 0.04, 0.055), k = new THREE.Vector3(s * 0.018, 0.07, 0.08), f = new THREE.Vector3(s * 0.015, 0.04, 0.095); g.add(stick(lm, a, k, 0.005)); g.add(stick(lm, k, f, 0.004)); }
      if (sh === 'grasshopper') { const wm = mat(c1, 0.5); for (const s of [-1, 1]) g.add(ball(wm, s * 0.01, 0.045, -0.03, 0.012, 0.01, 0.055)); }
    }
  } else if (sh === 'spider') {
    const bm = mat(c1, 0.5), am = mat(c2, 0.45); g.add(ball(am, 0, 0.03, -0.035, 0.032, 0.028, 0.036)); g.add(ball(bm, 0, 0.022, 0.01, 0.018, 0.015, 0.02));
    for (let k = 0; k < 3; k++) g.add(ball(mat(0xfff6e0, 0.6), (k - 1) * 0.01, 0.056, -0.04 + (k % 2) * 0.012, 0.005));   // croix claire sur le dos
    eyes(g, 0.007, 0.03, 0.028, 0.0045);
    for (const s2 of [-1, 1]) for (let k = 0; k < 4; k++) { const z = 0.02 - k * 0.012; const a = new THREE.Vector3(s2 * 0.012, 0.022, z), kn = new THREE.Vector3(s2 * 0.045, 0.05, z + (k - 1.5) * 0.02), f = new THREE.Vector3(s2 * 0.07, 0.0, z + (k - 1.5) * 0.035); g.add(stick(bm, a, kn, 0.003)); g.add(stick(bm, kn, f, 0.0025)); }
  } else if (sh === 'caterpillar') {
    for (let k = 0; k < 8; k++) { const y = 0.018 + Math.sin(k * 0.8) * 0.006; g.add(ball(mat(k % 2 ? c1 : (c2 ?? c1), 0.55), 0, y, -0.05 + k * 0.014, 0.014)); if (k % 2) g.add(ball(mat(0xffe060, 0.4), 0.011, y + 0.004, -0.05 + k * 0.014, 0.0035)); }
    g.add(ball(mat(c2 ?? c1, 0.5), 0, 0.022, 0.066, 0.016)); eyes(g, 0.007, 0.027, 0.078, 0.004); antennae(g, mat(0x2a2a2a), new THREE.Vector3(0.004, 0.034, 0.072), 0.02, false, 0.5);
  } else if (sh === 'earwig') {
    const bm = gloss(c1, 0.15); g.add(ball(bm, 0, 0.014, -0.01, 0.012, 0.008, 0.045)); g.add(ball(mat(c2, 0.5), 0, 0.017, 0.02, 0.013, 0.007, 0.014)); g.add(ball(bm, 0, 0.016, 0.042, 0.01));
    for (const s2 of [-1, 1]) { const a = new THREE.Vector3(s2 * 0.004, 0.014, -0.05), b = new THREE.Vector3(s2 * 0.012, 0.014, -0.07), c = new THREE.Vector3(s2 * 0.003, 0.014, -0.085); g.add(stick(bm, a, b, 0.0025)); g.add(stick(bm, b, c, 0.002)); }
    eyes(g, 0.007, 0.02, 0.05, 0.003); antennae(g, bm, new THREE.Vector3(0.004, 0.02, 0.05), 0.035, false, 0.6); legs(g, bm, 0.012, [0.02, 0.0, -0.02], 0.03, 0.002);
  } else if (sh === 'ant') {
    const bm = gloss(c1, 0.2); g.add(ball(bm, 0, 0.022, -0.03, 0.018, 0.016, 0.024)); g.add(ball(bm, 0, 0.022, 0.0, 0.01, 0.01, 0.014)); g.add(ball(bm, 0, 0.026, 0.025, 0.015));
    eyes(g, 0.009, 0.03, 0.035, 0.004); antennae(g, bm, new THREE.Vector3(0.004, 0.034, 0.035), 0.04, false, 0.7); legs(g, bm, 0.02, [0.01, 0.0, -0.01], 0.035, 0.0025);
  } else if (sh === 'snail') {
    const sm = gloss(c1, 0.1); const shell = new THREE.Group();
    for (let k = 0; k < 4; k++) { const r = 0.04 * Math.pow(0.68, k); const t = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.55, 10, 22), k % 2 ? sm : gloss(new THREE.Color(c1).multiplyScalar(0.8).getHex(), 0.1)); t.position.set(k * 0.006, 0, 0); shell.add(t); }
    shell.position.set(0, 0.055, -0.01); shell.rotation.y = Math.PI / 2; g.add(shell);
    const bm = mat(c2 ?? 0xd8c0a0, 0.4); g.add(ball(bm, 0, 0.012, 0.0, 0.022, 0.014, 0.065)); g.add(ball(bm, 0, 0.025, 0.06, 0.017));
    for (const s of [-1, 1]) { const a = new THREE.Vector3(s * 0.006, 0.035, 0.065), b = new THREE.Vector3(s * 0.016, 0.075, 0.085); g.add(stick(bm, a, b, 0.003)); g.add(ball(mat(0x1a1a1a, 0.2), b.x, b.y, b.z, 0.006)); }
  } else if (sh === 'pillbug') {
    for (let k = 0; k < 7; k++) { const s = Math.sin(((k + 0.5) / 7) * Math.PI); g.add(ball(gloss(k % 2 ? c1 : (c2 ?? c1), 0.2), 0, 0.012, -0.045 + k * 0.015, 0.03 * s + 0.008, 0.02 * s + 0.006, 0.01)); }
    eyes(g, 0.01, 0.018, 0.06, 0.004); antennae(g, K, new THREE.Vector3(0.006, 0.018, 0.058), 0.03, false, 0.8);
  } else if (sh === 'strider') {
    g.add(ball(K, 0, 0.015, 0, 0.008, 0.008, 0.04)); eyes(g, 0.006, 0.02, 0.04, 0.004);
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const z = 0.02 - k * 0.02; const a = new THREE.Vector3(s * 0.005, 0.015, z), kk = new THREE.Vector3(s * 0.04, 0.035, z + (k - 1) * 0.02), f = new THREE.Vector3(s * 0.085, 0.0, z + (k - 1) * 0.06); g.add(stick(K, a, kk, 0.0018)); g.add(stick(K, kk, f, 0.0014)); }
  } else if (sh === 'hermit') {
    // Coquille en vraie spirale (type buccin) : un tube qui s'enroule autour d'un axe en cône et s'affine jusqu'à la pointe. Ouverture vers l'avant.
    const ax = new THREE.Vector3(0, 0.55, -1).normalize(), u = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3().crossVectors(ax, u).normalize();
    const N = 140, turns = 3.2, pts: THREE.Vector3[] = [], rad: number[] = [];
    for (let i = 0; i <= N; i++) { const t = i / N, th = t * turns * Math.PI * 2, R = 0.024 * Math.pow(1 - t, 1.15); pts.push(new THREE.Vector3(0, 0.05, 0.005).addScaledVector(ax, 0.085 * Math.pow(t, 0.85)).addScaledVector(u, Math.cos(th) * R).addScaledVector(v, Math.sin(th) * R)); rad.push(0.0055 + 0.0275 * Math.pow(1 - t, 1.25)); }
    const crv = new THREE.CatmullRomCurve3(pts), RS = 14, tg = new THREE.TubeGeometry(crv, N, 1, RS, false), pa = tg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= N; i++) { const cc = crv.getPointAt(i / N); for (let j = 0; j <= RS; j++) { const k = i * (RS + 1) + j; const pv = new THREE.Vector3().fromBufferAttribute(pa, k).sub(cc).multiplyScalar(rad[i]).add(cc); pa.setXYZ(k, pv.x, pv.y, pv.z); } }
    tg.computeVertexNormals();
    const cs = new Float32Array(pa.count * 3), ca = new THREE.Color(c1), cb = new THREE.Color(c1).multiplyScalar(0.72);
    for (let k = 0; k < pa.count; k++) { const i = Math.floor(k / (RS + 1)), band = (Math.sin(i * 0.9) > 0.55) ? cb : ca; cs[k * 3] = band.r; cs[k * 3 + 1] = band.g; cs[k * 3 + 2] = band.b; }
    tg.setAttribute('color', new THREE.BufferAttribute(cs, 3));
    const sm = gloss(0xffffff, 0.12).clone(); (sm as any).vertexColors = true; const shellG = new THREE.Group(); shellG.add(new THREE.Mesh(tg, sm));
    { const t0 = crv.getTangentAt(0), o0 = pts[0].clone(), look0 = o0.clone().sub(t0);
      const inner = new THREE.Mesh(new THREE.CircleGeometry(rad[0] * 0.95, 18), mat(0x5a3020, 0.9)); inner.position.copy(o0).addScaledVector(t0, 0.002); inner.lookAt(look0); shellG.add(inner);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(rad[0], 0.004, 8, 22), gloss(new THREE.Color(c1).lerp(new THREE.Color(0xffffff), 0.35).getHex(), 0.1)); lip.position.copy(o0); lip.lookAt(look0); shellG.add(lip);
      // pivot sur l'ouverture : on tourne la coquille pour que l'ouverture regarde vers l'avant, là où sort le crabe
      const piv = new THREE.Group(); piv.position.copy(o0); shellG.position.copy(o0).multiplyScalar(-1); piv.add(shellG); piv.rotation.y = -0.75; piv.position.z += 0.012; g.add(piv); }
    const bm = gloss(c2 ?? 0xe86a4a, 0.1); g.add(ball(bm, 0, 0.022, 0.04, 0.026, 0.02, 0.024)); for (const s of [-1, 1]) g.add(ball(bm, s * 0.03, 0.02, 0.062, 0.018, 0.013, 0.022));
    for (const s of [-1, 1]) { const b = new THREE.Vector3(s * 0.012, 0.06, 0.06); g.add(stick(bm, new THREE.Vector3(s * 0.008, 0.03, 0.05), b, 0.0025)); g.add(ball(mat(0x101010, 0.2), b.x, b.y, b.z, 0.006)); }
  } else if (sh === 'crab') {
    const bm = gloss(c1, 0.1), cm = gloss(c2 ?? c1, 0.1);
    g.add(ball(bm, 0, 0.03, 0, 0.065, 0.03, 0.05));
    for (const s of [-1, 1]) {
      const a = new THREE.Vector3(s * 0.05, 0.03, 0.03), k = new THREE.Vector3(s * 0.075, 0.045, 0.06); g.add(stick(bm, a, k, 0.007)); g.add(ball(cm, s * 0.08, 0.05, 0.08, 0.022, 0.016, 0.026));
      for (let i = 0; i < 3; i++) { const z = 0.015 - i * 0.022; const p0 = new THREE.Vector3(s * 0.055, 0.025, z), p1 = new THREE.Vector3(s * 0.09, 0.04, z - 0.005), p2 = new THREE.Vector3(s * 0.11, 0.0, z - 0.01); g.add(stick(bm, p0, p1, 0.005)); g.add(stick(bm, p1, p2, 0.004)); }
      const st = new THREE.Vector3(s * 0.016, 0.07, 0.04); g.add(stick(bm, new THREE.Vector3(s * 0.012, 0.05, 0.035), st, 0.003)); g.add(ball(mat(0x101010, 0.2), st.x, st.y, st.z, 0.008)); g.add(ball(new THREE.MeshBasicMaterial({ color: 0xffffff }), st.x + s * 0.002, st.y + 0.004, st.z + 0.006, 0.0025));
    }
  } else if (sh === 'firefly') {
    const glow = look.c2 ?? 0xfff060;
    g.add(ball(mat(c1, 0.6), 0, 0.02, 0.0, 0.012, 0.012, 0.03)); g.add(ball(mat(glow, 0.3, { emissive: glow, emissiveIntensity: 2.5 }), 0, 0.018, -0.03, 0.016, 0.014, 0.02)); g.add(ball(mat(0xd84a3a, 0.6), 0, 0.024, 0.03, 0.011));
    eyes(g, 0.007, 0.026, 0.036, 0.004); antennae(g, mat(0x1a1a1a), new THREE.Vector3(0.004, 0.03, 0.037), 0.03, false, 0.6);
    const wm = mat(0xffffff, 0.2, { transparent: true, opacity: 0.4, side: THREE.DoubleSide }); for (const s of [-1, 1]) { const wg = new THREE.Group(); wg.name = s < 0 ? 'wl' : 'wr'; const w = ball(wm, s * 0.022, 0.035, -0.005, 0.022, 0.003, 0.014); wg.add(w); g.add(wg); }
  } else { lepido(g, look, 'butterfly'); }
  g.traverse((o: any) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
