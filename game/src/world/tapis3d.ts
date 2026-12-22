import * as THREE from 'three';
// 22/12, étape 8.8 : tapis. Une vraie épaisseur aux bords arrondis, un tissage visible, des franges ; le motif est peint à plat dessus.
type C2 = CanvasRenderingContext2D;
const N = 768, cache = new Map<string, THREE.Material>();
const uni = (c: string) => { let m = cache.get(c); if (!m) cache.set(c, (m = new THREE.MeshStandardMaterial({ color: c, roughness: 1 }))); return m; };
/** tissu peint : dessin puis trame de laine par-dessus (une seule fois par motif) */
function laine(cle: string, w: number, h: number, f: (x: C2, w: number, h: number) => void) {
  let m = cache.get('t:' + cle); if (m) return m;
  const cv = document.createElement('canvas'), W = N, H = Math.round(N * h / w); cv.width = W; cv.height = H; const x = cv.getContext('2d')!; f(x, W, H);
  for (let j = 0; j < H; j += 6) for (let i = (j / 6) % 2 * 4; i < W; i += 8) { x.fillStyle = 'rgba(60,35,20,0.10)'; x.fillRect(i, j + 4, 7, 2); x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(i, j, 6, 2); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m = new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); cache.set('t:' + cle, m); return m;
}
/** le tapis : contour extrudé de 2 cm, bord adouci, dessin projeté du dessus */
function corps(s: THREE.Shape, w: number, h: number, dessus: THREE.Material, tranche: string) {
  const e = 0.012, geo = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 3, curveSegments: 20 });
  const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  geo.rotateX(-Math.PI / 2); geo.translate(0, e, 0); const m = new THREE.Mesh(geo, [dessus, uni(tranche)]); m.receiveShadow = true; const g = new THREE.Group(); g.add(m); return g;
}
const rect = (w: number, h: number, r: number) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
const polaire = (f: (t: number) => number, n = 160) => new THREE.Shape(Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, r = f(t); return new THREE.Vector2(Math.cos(t) * r, Math.sin(t) * r); }));
/** franges nouées sur les deux petits côtés (haut et bas) */
function franges(g: THREE.Group, w: number, h: number, c: string, cotes = false) {
  const n = Math.round(w / 0.055), geo = new THREE.CapsuleGeometry(0.009, 0.06, 2, 6); geo.rotateX(Math.PI / 2); const m = new THREE.InstancedMesh(geo, uni(c), n * 2), M = new THREE.Matrix4(), E = new THREE.Euler();
  for (let k = 0; k < n * 2; k++) { const s = k < n ? 1 : -1, i = k % n; M.makeRotationFromEuler(E.set(0, Math.sin(k * 12.9) * 0.22, 0)); M.setPosition(-w / 2 + 0.05 + i * (w - 0.1) / (n - 1), 0.01, s * (h / 2 + 0.03)); m.setMatrixAt(k, M); }
  m.receiveShadow = true; if (cotes) m.rotation.y = Math.PI / 2; g.add(m); return g;
}
const E = (x: C2, a: number, b: number, rx: number, ry: number, t = 0) => { x.beginPath(); x.ellipse(a, b, rx, ry, t, 0, 7); x.fill(); };
const cadre = (x: C2, w: number, h: number, d: number, e: number, c: string, r = 14) => { x.strokeStyle = c; x.lineWidth = e; x.beginPath(); x.roundRect(d, d, w - 2 * d, h - 2 * d, r); x.stroke(); };
function brin(x: C2, l: number, w: number, c: string, nerv = '#f3ead2') { x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.45, -w, l, 0); x.quadraticCurveTo(l * 0.45, w, 0, 0); x.fill(); x.strokeStyle = nerv; x.lineWidth = 2; x.beginPath(); x.moveTo(l * 0.1, 0); x.lineTo(l * 0.8, 0); x.stroke(); }
function rosette(x: C2, r: number, c: string, coeur: string, n = 6) { x.fillStyle = c; for (let k = 0; k < n; k++) { const t = k * 6.2832 / n; E(x, Math.cos(t) * r * 0.6, Math.sin(t) * r * 0.6, r * 0.45, r * 0.32, t); } x.fillStyle = coeur; E(x, 0, 0, r * 0.28, r * 0.28); }

/** tapis botanique : couronne de feuillage et de fleurs sur lin crème */
function botanique() {
  const g = corps(rect(1.8, 1.74, 0.09), 1.8, 1.74, laine('botanique', 1.8, 1.74, (x, w, h) => {
    x.fillStyle = '#6f8f63'; x.fillRect(0, 0, w, h); x.fillStyle = '#f4e8cd'; x.beginPath(); x.roundRect(46, 46, w - 92, h - 92, 26); x.fill(); cadre(x, w, h, 24, 4, '#dfe6c2', 26); cadre(x, w, h, 66, 4, '#c98a66', 18);
    x.translate(w / 2, h / 2); const R = 208; x.strokeStyle = '#5d7c52'; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, R, 0, 7); x.stroke();
    for (let k = 0; k < 40; k++) { const t = k / 40 * 6.2832; x.save(); x.rotate(t); x.translate(R, 0); x.rotate(Math.PI / 2 + (k % 2 ? 0.75 : -0.75)); brin(x, k % 3 ? 62 : 76, 17, ['#6f9460', '#8fae76', '#54784f'][k % 3]); x.restore(); }
    for (let k = 0; k < 8; k++) { x.save(); x.rotate(k * 0.7854 + 0.2); x.translate(R, 0); rosette(x, k % 2 ? 27 : 40, k % 2 ? '#f2b9a0' : '#d97f63', '#f6d684'); x.restore(); }
    for (let k = 0; k < 6; k++) { x.save(); x.rotate(k * 1.0472); x.translate(16, 0); brin(x, 82, 20, k % 2 ? '#8fae76' : '#6f9460'); x.restore(); } rosette(x, 34, '#d97f63', '#f6d684');
    for (const a of [-1, 1]) for (const b of [-1, 1]) { x.save(); x.translate(a * (w / 2 - 112), b * (h / 2 - 112)); x.rotate(Math.atan2(-b, -a)); for (const t of [-0.8, 0, 0.8]) { x.save(); x.rotate(t); brin(x, 52, 14, '#6f9460'); x.restore(); } rosette(x, 19, '#e9a27f', '#f6d684'); x.restore(); }
  }), '#5f7d55'); return franges(g, 1.8, 1.74, '#f0e2c4');
}
/** tapis patchwork : vingt-cinq carrés de tissus différents, cousus au point apparent */
function patchwork() {
  return corps(rect(1.86, 1.86, 0.1), 1.86, 1.86, laine('patchwork', 1, 1, (x, w) => {
    const F = ['#e9897c', '#8fbfae', '#ecc873', '#f5e6c6', '#7099a6', '#c9a3bf'], G = ['#fbe0d2', '#e6f3e6', '#fff3cf', '#dd8f72', '#d6e8ea', '#f6e6f0'], d = 26, p = (w - 2 * d) / 5; x.fillStyle = '#b8664f'; x.fillRect(0, 0, w, w);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
      const c = (i * 2 + j * 3 + (i * j) % 2) % 6, mot = (i + j * 2) % 5; x.save(); x.beginPath(); x.rect(d + i * p, d + j * p, p, p); x.clip(); x.translate(d + i * p + p / 2, d + j * p + p / 2); x.fillStyle = F[c]; x.fillRect(-p / 2, -p / 2, p, p); x.fillStyle = G[c];
      if (mot === 0) for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) E(x, a * 29 + (b % 2 ? 14 : 0), b * 29, 6.5, 6.5);
      else if (mot === 1) for (let a = -3; a < 4; a++) x.fillRect(a * 24 - 5, -p / 2, 10, p);
      else if (mot === 2) rosette(x, 50, G[c], F[(c + 2) % 6], 7);
      else if (mot === 3) { x.globalAlpha = 0.5; for (let a = -2; a < 3; a++) { x.fillRect(a * 30 - 8, -p / 2, 16, p); x.fillRect(-p / 2, a * 30 - 8, p, 16); } x.globalAlpha = 1; }
      else { x.beginPath(); x.moveTo(0, 40); x.bezierCurveTo(-66, -4, -34, -50, 0, -20); x.bezierCurveTo(34, -50, 66, -4, 0, 40); x.fill(); }
      x.restore();
    }
    for (let k = 0; k < 6; k++) { const u = d + k * p; x.fillStyle = 'rgba(70,40,25,0.28)'; x.fillRect(u - 2, d, 4, w - 2 * d); x.fillRect(d, u - 2, w - 2 * d, 4); x.strokeStyle = '#fff6e2'; x.lineWidth = 4; x.setLineDash([12, 9]); for (const s of [-9, 9]) { x.beginPath(); x.moveTo(u + s, d); x.lineTo(u + s, w - d); x.moveTo(d, u + s); x.lineTo(w - d, u + s); x.stroke(); } x.setLineDash([]); }
  }), '#a5583f');
}
/** tapis marin : rond, rose des vents, vagues et cordage */
function marin() {
  return corps(polaire(() => 0.93), 1.86, 1.86, laine('marin', 1, 1, (x, w) => {
    const r = w / 2; x.translate(r, r); const disque = (q: number, c: string) => { x.fillStyle = c; E(x, 0, 0, q, q); }; disque(r, '#e8cf9f');
    for (let k = 0; k < 60; k++) { x.save(); x.rotate(k * 0.10472); x.translate(r - 21, 0); x.rotate(0.6); x.fillStyle = k % 2 ? '#d1ae74' : '#f6e5c0'; E(x, 0, 0, 23, 9); x.restore(); }
    disque(r - 42, '#2f5273'); disque(r - 56, '#f8f0dc'); disque(r - 66, '#4d83a1');
    for (let q = 0; q < 2; q++) { x.strokeStyle = q ? '#bfe0e2' : '#f8f0dc'; x.lineWidth = q ? 6 : 8; x.beginPath(); for (let k = 0; k <= 360; k++) { const t = k * 0.0174533, R = r - 96 - q * 25 + Math.sin(t * 18 + q * 1.4) * 9; x.lineTo(Math.cos(t) * R, Math.sin(t) * R); } x.stroke(); }
    disque(r - 152, '#f8f0dc'); x.strokeStyle = '#2f5273'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, r - 168, 0, 7); x.stroke();
    for (const [n, L, B, a, b] of [[45, 150, 34, '#8fbcc4', '#c4dde0'], [0, 206, 44, '#2f5273', '#e2705c']] as [number, number, number, string, string][]) for (let k = 0; k < 4; k++) { x.save(); x.rotate((k * 90 + n) * 0.0174533); for (const s of [-1, 1]) { x.fillStyle = s < 0 ? a : b; x.beginPath(); x.moveTo(0, 0); x.lineTo(s * B * 0.72, -B * 0.72); x.lineTo(0, -L); x.fill(); } x.restore(); }
    disque(20, '#f6d684'); disque(9, '#2f5273');
  }), '#c9a76c');
}
/** tapis marguerite : le contour suit les pétales */
function marguerite() {
  const f = (t: number) => 0.74 + 0.19 * Math.abs(Math.cos(t * 6)) ** 0.7;
  return corps(polaire(f, 360), 1.86, 1.86, laine('marguerite', 1, 1, (x, w) => {
    x.fillStyle = '#fbf4e4'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2); for (let k = 0; k < 12; k++) { x.save(); x.rotate(k * 0.5236 + 0.2618); x.strokeStyle = '#dccdb0'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(130, 0); x.lineTo(318, 0); x.stroke(); x.rotate(-0.2618); x.strokeStyle = '#efe3ca'; x.lineWidth = 5; for (const s of [-0.07, 0.07]) { x.beginPath(); x.moveTo(180, 180 * s); x.lineTo(320, 320 * s); x.stroke(); } x.restore(); }
    x.fillStyle = '#d99a34'; E(x, 0, 0, 142, 142); x.fillStyle = '#f3bf4c'; E(x, 0, 0, 132, 132); for (let k = 0; k < 130; k++) { const q = Math.sqrt(k / 130) * 122, t = k * 2.39996; x.fillStyle = k % 3 ? '#fbd67a' : '#dfa03a'; E(x, Math.cos(t) * q, Math.sin(t) * q, 6, 6); }
  }), '#e5d8bd');
}
/** tapis damier à bords ondulés */
function damier() {
  const s = new THREE.Shape(), a = 0.9, pts: THREE.Vector2[] = []; for (let c = 0; c < 4; c++) for (let k = 0; k < 60; k++) { const u = -a + 2 * a * k / 60, v = -a + 0.035 * Math.abs(Math.sin(k / 60 * Math.PI * 6)) ** 0.8 * -1 + 0.035, t = c * Math.PI / 2; pts.push(new THREE.Vector2(u * Math.cos(t) - v * Math.sin(t), u * Math.sin(t) + v * Math.cos(t))); } s.setFromPoints(pts);
  return corps(s, 1.86, 1.86, laine('damier', 1, 1, (x, w) => { const m = 62, p = (w - 2 * m) / 6; x.fillStyle = '#d98a72'; x.fillRect(0, 0, w, w); for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { x.fillStyle = (i + j) % 2 ? '#f8ead2' : '#e8a58e'; x.beginPath(); x.roundRect(m + i * p, m + j * p, p + 0.5, p + 0.5, 3); x.fill(); if ((i + j) % 2 && (i * 3 + j) % 4 === 1) { x.save(); x.translate(m + (i + 0.5) * p, m + (j + 0.5) * p); rosette(x, 27, '#8fae76', '#f6d684', 5); x.restore(); } } }), '#c4775f');
}
/** tapis de couloir : longue bande tissée à losanges */
function couloir() {
  const w = 0.92, h = 2.7; return franges(corps(rect(w, h, 0.03), w, h, laine('couloir', w, h, (x, W, H) => {
    x.fillStyle = '#35566b'; x.fillRect(0, 0, W, H); cadre(x, W, H, 30, 16, '#f1dfba', 4); cadre(x, W, H, 58, 10, '#d9795c', 4); const n = 6, p = (H - 190) / n;
    for (let k = 0; k < n; k++) { x.save(); x.translate(W / 2, 95 + (k + 0.5) * p); for (const [q, c] of [[1, '#f1dfba'], [0.8, k % 2 ? '#d9795c' : '#7fa79a'], [0.55, '#f1dfba'], [0.34, k % 2 ? '#e8b75a' : '#d9795c']] as [number, string][]) { x.fillStyle = c; const st = 9; for (let i = -st; i <= st; i++) { const y = i / st; x.fillRect(-W * 0.32 * q * (1 - Math.abs(y)) - 7, y * p * 0.47 * q - p * 0.027, W * 0.64 * q * (1 - Math.abs(y)) + 14, p * 0.055); } } x.restore(); }
    for (let k = 0; k <= n; k++) for (const s of [-1, 1]) { x.fillStyle = '#e8b75a'; x.save(); x.translate(W / 2 + s * W * 0.3, 95 + k * p); x.rotate(0.7854); x.fillRect(-15, -15, 30, 30); x.restore(); }
  }), '#2b485a'), w, h, '#f1dfba');
}
/** tapis des habitants : grand rectangle tissé à la couleur de la pièce */
export function tapisHabitant(ink: string) {
  const w = 2.44, h = 1.7; return franges(corps(rect(w, h, 0.05), w, h, laine('hab' + ink, w, h, (x, W, H) => {
    x.fillStyle = ink; x.fillRect(0, 0, W, H); cadre(x, W, H, 24, 9, '#fde5b7', 10); cadre(x, W, H, 44, 3, '#fde5b7', 8); x.fillStyle = 'rgba(255,240,205,0.22)'; for (let j = 0; j < 7; j++) for (let i = 0; i < 11; i++) { x.save(); x.translate(84 + i * (W - 168) / 10, 84 + j * (H - 168) / 6); x.rotate(0.7854); const q = (i + j) % 2 ? 8 : 15; x.fillRect(-q, -q, 2 * q, 2 * q); x.restore(); }
    x.translate(W / 2, H / 2); x.fillStyle = ink; E(x, 0, 0, 150, 118); x.strokeStyle = '#fde5b7'; x.lineWidth = 7; x.beginPath(); x.ellipse(0, 0, 138, 106, 0, 0, 7); x.stroke(); for (let k = 0; k < 8; k++) { x.save(); x.rotate(k * 0.7854); brin(x, 92, 22, k % 2 ? '#fde5b7' : '#f6cf8c', ink); x.restore(); } x.fillStyle = '#e2705c'; E(x, 0, 0, 20, 20);
  }), ink), h, w, '#fde5b7', true);
}
export const TAPIS: Record<string, () => THREE.Object3D> = { f_ile_rug_tapissauge: botanique, f_ile_rug_tapispatch: patchwork, f_ile_rug_tapismer: marin };
/** nouveaux tapis du catalogue : id, nom, prix, fabrication, largeur, longueur */
export const TAPIS_NOUVEAUX: [string, string, number, () => THREE.Object3D, number, number][] = [
  ['f_tapis_marguerite', 'Tapis marguerite', 1900, marguerite, 2, 2], ['f_tapis_damier', 'Tapis damier fleuri', 1800, damier, 2, 2], ['f_tapis_couloir', 'Tapis de couloir', 2200, couloir, 1, 3],
];
