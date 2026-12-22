import * as THREE from 'three';
// 22/12, étape 8.8 : matières des intérieurs, peintes à la main dans un carreau de 512 pixels qui se répète sans couture.
// Sol : un carreau = 2 m. Mur : un carreau = 1,5 m. Chaque image n'est peinte qu'une fois, puis partagée entre les pièces.
export type SolKind = 'lattes' | 'tresse' | 'baton' | 'damier' | 'carreaux' | 'ciment' | 'tomettes' | 'dalles' | 'terrazzo' | 'moquette';
export type MurKind = 'stripes' | 'dots' | 'plain' | 'feuilles' | 'fleurs' | 'citrons' | 'nuages' | 'etoiles' | 'vichy' | 'brique' | 'pierre' | 'planches';
type C2 = CanvasRenderingContext2D;
const S = 512;
const css = (c: number, a = 1) => `rgba(${c >> 16 & 255},${c >> 8 & 255},${c & 255},${a})`;
const mel = (a: number, b: number, t: number) => { const f = (s: number) => Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s; return f(16) | f(8) | f(0); };
const clair = (c: number, t: number) => mel(c, 0xffffff, t), sombre = (c: number, t: number) => mel(c, 0x2a1408, t);
const alea = (g: number) => () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** répète un dessin sur les bords pour que le carreau se raccorde ; r = demi-taille du dessin */
function bords(x: C2, px: number, py: number, r: number, f: () => void) {
  for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const u = px + dx, v = py + dy; if (u < -r || u > S + r || v < -r || v > S + r) continue; x.save(); x.translate(u, v); f(); x.restore(); }
}
const rond = (x: C2, a: number, b: number, w: number, h: number, r: number) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const ovale = (x: C2, a: number, b: number, rx: number, ry: number, rot = 0) => { x.beginPath(); x.ellipse(a, b, rx, ry, rot, 0, 7); x.fill(); };

/** une latte de bois couchée, coin en 0,0 : ton, veines, nœud, arêtes adoucies */
function latte(x: C2, w: number, h: number, c1: number, c2: number, R: () => number) {
  const ton = mel(clair(c1, 0.1), c2, R() * 0.42);
  x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip();
  x.fillStyle = css(ton); x.fillRect(0, 0, w, h);
  const n = Math.round(h / 9), noeud = w > 150 && R() < 0.3 ? w * (0.25 + R() * 0.5) : -1, ny = h * (0.35 + R() * 0.3), ph = R() * 6, am = 1 + R() * 2.2;
  x.lineCap = 'round';
  for (let k = 0; k <= n; k++) {
    const y = (k + 0.2 + R() * 0.6) * h / n; x.strokeStyle = css(sombre(c2, 0.12), 0.1 + R() * 0.2); x.lineWidth = 0.8 + R() * 1.8; x.beginPath();
    const a = R() < 0.5 ? 0 : R() * w * 0.5, b = R() < 0.5 ? w : w * (0.55 + R() * 0.45);
    for (let u = a; u <= b; u += 8) { const e = noeud < 0 ? 0 : Math.exp(-(((u - noeud) / 26) ** 2)) * Math.sign(y - ny || 1) * h * 0.13; x.lineTo(u, y + Math.sin(u * 0.018 + ph + k * 0.5) * am + e); }
    x.stroke();
  }
  if (noeud > 0) { x.fillStyle = css(sombre(c2, 0.2), 0.5); ovale(x, noeud, ny, 9, 4.5); x.fillStyle = css(sombre(c2, 0.45), 0.55); ovale(x, noeud, ny, 4.5, 2.2); }
  x.fillStyle = css(clair(c1, 0.55), 0.55); x.fillRect(0, 1.5, w, 2.5); x.fillStyle = css(clair(c1, 0.5), 0.3); x.fillRect(1.5, 0, 2, h);
  x.fillStyle = css(sombre(c2, 0.45), 0.6); x.fillRect(0, h - 2.6, w, 2.6); x.fillRect(w - 2.2, 0, 2.2, h);
  x.restore();
}
/** un carreau ou une pierre : ton, taches douces, reflet en haut à gauche, ombre en bas à droite */
function carreau(x: C2, a: number, b: number, w: number, h: number, r: number, ton: number, R: () => number, veines = 0) {
  x.save(); rond(x, a, b, w, h, r); x.fillStyle = css(sombre(ton, 0.24)); x.fill(); rond(x, a, b, w - 2.5, h - 3, r); x.fillStyle = css(clair(ton, 0.3)); x.fill();
  rond(x, a + 2, b + 2.5, w - 5, h - 6, Math.max(1, r - 2)); x.clip(); x.fillStyle = css(ton); x.fillRect(a, b, w, h);
  for (let k = 0; k < 4; k++) { x.fillStyle = css(k % 2 ? clair(ton, 0.5) : sombre(ton, 0.35), 0.09); ovale(x, a + R() * w, b + R() * h, w * (0.15 + R() * 0.3), h * (0.1 + R() * 0.25), R() * 3); }
  for (let k = 0; k < veines; k++) { x.strokeStyle = css(k % 2 ? clair(ton, 0.6) : sombre(ton, 0.4), 0.22); x.lineWidth = 1 + R() * 1.6; x.beginPath(); let u = a + R() * w, v = b; x.moveTo(u, v); while (v < b + h) { u += (R() - 0.4) * 26; v += 8 + R() * 16; x.lineTo(u, v); } x.stroke(); }
  x.restore();
}
/** pierres rangées par assises, largeurs inégales */
function assises(x: C2, rangs: number, larg: number[], jeu: number, r: number, joint: number, ton: (R: () => number) => number, R: () => number, veines = 0) {
  x.fillStyle = css(joint); x.fillRect(0, 0, S, S); const h = S / rangs;
  for (let j = 0; j < rangs; j++) { let u = (j % 2) * larg[0] * 0.5 + (j * 37) % 23; const tot = larg.reduce((s, v) => s + v, 0); for (let k = 0; k < larg.length; k++) { const w = larg[(k + j) % larg.length] * S / tot, t = ton(R), g = Math.floor(R() * 1e6), hh = h - jeu - (r > 8 ? R() * 5 : 0); for (const dx of [-S, 0, S]) if (u + dx < S && u + dx + w > 0) carreau(x, u + dx + jeu / 2, j * h + jeu / 2, w - jeu, hh, r, t, alea(g), veines); u += w; } }
}

const SOL: Record<SolKind, (x: C2, a: number, b: number, R: () => number) => void> = {
  lattes(x, a, b, R) {   // lames de 25 cm, joints décalés
    const h = 64; for (let j = 0; j < 8; j++) { let u = [40, 300, 170, 440, 95, 360, 230, 10][j]; for (const w of j % 3 === 1 ? [200, 312] : j % 3 === 2 ? [280, 232] : [330, 182]) { const g = Math.floor(R() * 1e6); for (const dx of [-S, 0]) { x.save(); x.translate(u + dx, j * h); latte(x, w, h, a, b, alea(g)); x.restore(); } u += w; } }
  },
  tresse(x, a, b, R) {   // carrés de quatre lamelles, une fois en long, une fois en large
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { x.save(); x.translate(i * 128, j * 128); if ((i + j) % 2) { x.translate(128, 0); x.rotate(Math.PI / 2); } x.translate(0, k * 32); latte(x, 128, 32, a, b, R); x.restore(); }
  },
  baton(x, a, b, R) {   // bâtons rompus
    const W = 32, L = 128; for (let k = -20; k < 36; k++) for (let n = -3; n < 4; n++) {
      const g = ((k % 16 + 16) % 16) * 97 + (((n * 2 * L + k * W - ((k % 16 + 16) % 16) * W) % S + S) % S) * 13;   // même lamelle, même dessin, des deux côtés du raccord
      const u = k * W + n * 2 * L, v = k * W; if (u > S || u < -L * 2 || v > S + L || v < -L) continue;
      x.save(); x.translate(u, v); latte(x, L, W, a, b, alea(g + 5)); x.restore(); x.save(); x.translate(u + L + W, v + W - L); x.rotate(Math.PI / 2); latte(x, L, W, a, b, alea(g + 77)); x.restore();
    }
  },
  damier(x, a, b, R) { x.fillStyle = css(mel(a, b, 0.35)); x.fillRect(0, 0, S, S); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) carreau(x, i * 128 + 1.5, j * 128 + 1.5, 125, 125, 5, mel((i + j) % 2 ? a : b, (i + j) % 2 ? b : a, R() * 0.05), R, 3); },
  carreaux(x, a, b, R) { x.fillStyle = css(mel(0xe8e4dc, a, 0.25)); x.fillRect(0, 0, S, S); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) carreau(x, i * 128 + 3, j * 128 + 3, 122, 122, 9, mel(a, b, (i * 5 + j * 3) % 4 === 0 ? 0.55 : R() * 0.22), R, 1); },
  ciment(x, a, b, R) {   // carreaux de ciment : quatre carreaux forment une rosace
    x.fillStyle = css(mel(a, b, 0.3)); x.fillRect(0, 0, S, S);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      carreau(x, i * 128 + 1.5, j * 128 + 1.5, 125, 125, 4, mel(a, b, R() * 0.05), R); x.save(); rond(x, i * 128 + 4, j * 128 + 4, 119, 119, 3); x.clip(); x.translate(i * 128 + 64, j * 128 + 64);
      x.rotate([[0, 1], [3, 2]][j % 2][i % 2] * Math.PI / 2); x.fillStyle = css(b, 0.92); x.strokeStyle = css(b, 0.92);   // coin 64,64 = cœur de la rosace
      x.lineWidth = 9; x.beginPath(); x.arc(64, 64, 92, 0, 7); x.stroke(); for (let k = 0; k < 3; k++) { const t = Math.PI + (k + 0.5) * Math.PI / 6; ovale(x, 64 + Math.cos(t) * 50, 64 + Math.sin(t) * 50, 26, 9, t); }
      x.beginPath(); x.arc(64, 64, 16, 0, 7); x.fill(); x.beginPath(); x.arc(-64, -64, 40, 0, 7); x.fill(); x.fillStyle = css(a); x.beginPath(); x.arc(-64, -64, 24, 0, 7); x.fill(); x.restore();
    }
  },
  tomettes(x, a, b, R) {
    const dx = S / 8, dy = S / 10, r = dx / Math.sqrt(3), sy = dy / (1.5 * r); x.fillStyle = css(mel(sombre(b, 0.3), 0xd8b796, 0.35)); x.fillRect(0, 0, S, S);
    const hex = (q: number) => { x.beginPath(); for (let k = 0; k < 6; k++) { const t = Math.PI / 6 + k * Math.PI / 3; x.lineTo(Math.cos(t) * q, Math.sin(t) * q * sy); } x.closePath(); x.lineJoin = 'round'; x.lineWidth = 5; x.fill(); x.stroke(); };
    for (let j = 0; j < 10; j++) for (let i = 0; i < 8; i++) { const t = mel(clair(a, 0.08), b, R() * 0.75), g = R(); bords(x, i * dx + (j % 2) * dx / 2, j * dy, r + 4, () => { x.fillStyle = x.strokeStyle = css(sombre(t, 0.2)); hex(r - 4.5); x.translate(-0.8, -1.4); x.fillStyle = x.strokeStyle = css(clair(t, 0.26)); hex(r - 5.6); x.translate(0.9, 1.4); x.fillStyle = x.strokeStyle = css(t); hex(r - 6.8); x.fillStyle = css(clair(t, 0.5), 0.14); ovale(x, (g - 0.5) * 16, -6, 14, 7, g * 3); }); }
  },
  dalles(x, a, b, R) { assises(x, 4, [190, 128, 194], 9, 17, sombre(b, 0.18), (r) => mel(a, b, r() * 0.7), R, 1); },
  terrazzo(x, a, b, R) {
    x.fillStyle = css(a); x.fillRect(0, 0, S, S); const T = [b, sombre(b, 0.35), clair(b, 0.5), 0xd99a7c, 0x8fa88a, 0xf4efe4];
    for (let k = 0; k < 330; k++) { const q = 3 + R() ** 2 * 13, c = T[Math.floor(R() * T.length)], n = 4 + Math.floor(R() * 3), pts = Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283) * q * (0.6 + R() * 0.5), Math.sin(i / n * 6.283) * q * (0.6 + R() * 0.5)]); bords(x, R() * S, R() * S, q, () => { x.beginPath(); pts.forEach((p) => x.lineTo(p[0], p[1])); x.closePath(); x.fillStyle = css(c, 0.85); x.fill(); }); }
  },
  moquette(x, a, b, R) {   // petites boucles serrées
    x.fillStyle = css(mel(a, b, 0.25)); x.fillRect(0, 0, S, S);
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const u = i * 8 + (j % 2) * 4 + R() * 2, v = j * 8 + R() * 2; x.fillStyle = css(b, 0.5); ovale(x, u + 1, v + 1.6, 4, 3); x.fillStyle = css(mel(clair(a, 0.12), b, R() * 0.45)); ovale(x, u, v, 3.8, 2.8); }
  },
};

/** petite fleur ronde à cinq pétales */
const fleur = (x: C2, r: number, c: number, coeur: number) => { for (let k = 0; k < 5; k++) { const t = k * 1.2566 - 1.57; x.fillStyle = css(k % 2 ? c : clair(c, 0.14)); ovale(x, Math.cos(t) * r * 0.58, Math.sin(t) * r * 0.58, r * 0.5, r * 0.4, t); } x.fillStyle = css(coeur); ovale(x, 0, 0, r * 0.27, r * 0.27); };
const feuille = (x: C2, l: number, w: number, c: number) => { x.fillStyle = css(c); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.45, -w, l, 0); x.quadraticCurveTo(l * 0.45, w, 0, 0); x.fill(); x.strokeStyle = css(clair(c, 0.45), 0.7); x.lineWidth = 1.6; x.beginPath(); x.moveTo(l * 0.08, 0); x.lineTo(l * 0.82, 0); x.stroke(); };
/** papier légèrement fibreux, pour que l'aplat ne soit pas vide */
const papier = (x: C2, a: number, R: () => number, f = 0.05) => { x.fillStyle = css(a); x.fillRect(0, 0, S, S); for (let k = 0; k < 420; k++) { const u = R() * S, v = R() * S, l = 8 + R() * 26, c = css(k % 2 ? clair(a, 0.7) : sombre(a, 0.4), f + R() * f), t = (R() - 0.5) * 0.5; bords(x, u, v, 20, () => { x.rotate(t); x.fillStyle = c; x.fillRect(-1, -l / 2, 2, l); }); } };
/** places en quinconce, n colonnes et n rangs */
const quinconce = (x: C2, n: number, r: number, f: (k: number, i: number, j: number) => void) => { const p = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) bords(x, (i + (j % 2 ? 0.75 : 0.25)) * p, (j + 0.5) * p, r, () => f(j * n + i, i, j)); };

const MUR: Record<MurKind, (x: C2, a: number, b: number, R: () => number) => void> = {
  stripes(x, a, b, R) { papier(x, a, R); for (let k = 0; k < 4; k++) { const u = k * 128 + 24; x.fillStyle = css(b, 0.85); x.fillRect(u, 0, 52, S); x.fillStyle = css(clair(b, 0.45), 0.55); x.fillRect(u + 5, 0, 2.5, S); x.fillRect(u + 44.5, 0, 2.5, S); x.fillStyle = css(b, 0.7); x.fillRect(u + 75, 0, 3.5, S); } },
  dots(x, a, b, R) { papier(x, a, R); quinconce(x, 6, 14, (k) => { x.fillStyle = css(b); const r = k % 3 ? 10 : 12.5; ovale(x, 0, 0, r, r); x.fillStyle = css(clair(b, 0.5), 0.5); ovale(x, -r * 0.3, -r * 0.35, r * 0.35, r * 0.25, -0.6); }); },
  plain(x, a, b, R) {   // enduit à la brosse
    x.fillStyle = css(a); x.fillRect(0, 0, S, S); for (let k = 0; k < 170; k++) { const q = 28 + R() * 46, t = R() * 3.14, c = css(k % 2 ? clair(b, 0.35) : sombre(b, 0.18), 0.07); bords(x, R() * S, R() * S, q, () => { x.rotate(t); x.strokeStyle = c; for (let i = -2; i < 3; i++) { x.lineWidth = 2.5; x.beginPath(); x.arc(0, q, q + i * 4.5, -2.1, -1); x.stroke(); } }); }
  },
  feuilles(x, a, b, R) { papier(x, a, R); quinconce(x, 3, 110, (k) => { x.rotate([-0.5, 0.35, -0.15][k % 3]); x.strokeStyle = css(sombre(b, 0.15)); x.lineWidth = 3; x.beginPath(); x.moveTo(0, 74); x.quadraticCurveTo(12, 0, 0, -56); x.stroke(); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { x.save(); x.translate(5, 56 - i * 24); x.rotate(-Math.PI / 2 + s * 0.95); feuille(x, 44 - i * 4, 12, i % 2 ? b : mel(b, a, 0.22)); x.restore(); } x.translate(0, -52); x.rotate(-Math.PI / 2); feuille(x, 32, 9, b); }); },
  fleurs(x, a, b, R) { papier(x, a, R); const V = 0x7fa06c; quinconce(x, 3, 70, (k) => { x.rotate((k * 1.7) % 1 - 0.5); for (const t of [0.5, 2.5, 4.3]) { x.save(); x.rotate(t); x.translate(18, 0); feuille(x, 38, 11, V); x.restore(); } fleur(x, 34, b, 0xf3c75a); x.translate(50, -34); fleur(x, 14, clair(b, 0.35), 0xf3c75a); }); quinconce(x, 3, 12, () => { x.translate(-82, 0); x.fillStyle = css(b, 0.55); ovale(x, 0, 0, 5, 5); }); },
  citrons(x, a, b, R) { papier(x, a, R); quinconce(x, 3, 80, (k) => { x.rotate([0.5, -0.6, 0.1][k % 3]); for (const t of [-2.3, -0.9]) { x.save(); x.translate(0, -30); x.rotate(t); feuille(x, 46, 14, 0x6f9a5b); x.restore(); } x.fillStyle = css(sombre(b, 0.12)); ovale(x, 0, 5, 27, 35); x.beginPath(); x.moveTo(-8, 34); x.quadraticCurveTo(0, 54, 8, 34); x.fill(); x.fillStyle = css(b); ovale(x, -2, 3, 24, 32); x.fillStyle = css(0xffffff, 0.45); ovale(x, -11, -7, 5, 12, 0.35); }); },
  nuages(x, a, b, R) { papier(x, a, R, 0.03); quinconce(x, 3, 80, (k) => { const s = k % 3 ? 0.8 : 1.08; x.scale(k % 2 ? s : -s, s); for (const [c, d] of [[mel(b, a, 0.45), 5], [b, 0]]) { x.fillStyle = css(c); ovale(x, 0, d, 30, 25); ovale(x, -29, 9 + d, 22, 17); ovale(x, 28, 8 + d, 24, 18); rond(x, -48, 8 + d, 98, 18, 9); x.fill(); } }); },
  etoiles(x, a, b, R) {
    papier(x, a, R, 0.03); for (let k = 0; k < 70; k++) { const r = 1.2 + R() * 1.8; bords(x, R() * S, R() * S, 4, () => { x.fillStyle = css(clair(b, 0.3), 0.6); ovale(x, 0, 0, r, r); }); }
    quinconce(x, 4, 26, (k) => { x.rotate((k * 0.9) % 1.2); if (k % 7 === 2) { x.fillStyle = css(b); x.beginPath(); x.arc(0, 0, 20, 0.7, 5.6); x.quadraticCurveTo(-6, 0, 15.3, 12.9); x.fill(); return; } const r = [15, 9, 12][k % 3]; x.fillStyle = x.strokeStyle = css(k % 2 ? b : clair(b, 0.3)); x.lineJoin = 'round'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.48 : r; x.lineTo(Math.sin(i * 0.6283) * q, -Math.cos(i * 0.6283) * q); } x.closePath(); x.fill(); x.stroke(); });
  },
  vichy(x, a, b, R) { papier(x, a, R); for (let k = 0; k < 8; k++) { x.fillStyle = css(b, 0.42); x.fillRect(k * 64, 0, 32, S); x.fillRect(0, k * 64, S, 32); } x.fillStyle = css(0xffffff, 0.1); for (let k = 0; k < S; k += 4) { x.fillRect(k, 0, 1, S); x.fillRect(0, k, S, 1); } },
  brique(x, a, b, R) { assises(x, 10, [1, 1, 1, 1], 7, 5, clair(mel(a, 0xe8dccb, 0.6), 0.25), (r) => mel(a, b, r()), R); },
  pierre(x, a, b, R) { assises(x, 5, [170, 110, 135, 97], 11, 20, mel(b, 0x6a5c4c, 0.3), (r) => mel(a, b, r() * 0.75), R, 1); },
  planches(x, a, b, R) { for (let k = 0; k < 8; k++) { x.save(); x.translate((k + 1) * 64, 0); x.rotate(Math.PI / 2); latte(x, S, 64, a, b, R); x.restore(); } },
};

const IMG = new Map<string, HTMLCanvasElement>(), TEX = new Map<string, THREE.CanvasTexture>(), VUE = new Map<string, string>();
/** l'image peinte d'une matière (une seule fois par couleur et par motif) */
function image(sol: boolean, a: number, b: number, kind: string) {
  const k = `${sol ? 's' : 'm'}${kind}:${a}:${b}`; let cv = IMG.get(k); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = cv.height = S; const T: any = sol ? SOL : MUR; (T[kind] ?? (sol ? SOL.lattes : MUR.plain))(cv.getContext('2d')!, a, b, alea((a * 7 + b * 3 + kind.length * 91) | 0)); IMG.set(k, cv); return cv;
}
function texture(sol: boolean, a: number, b: number, kind: string) {
  const k = `${sol ? 's' : 'm'}${kind}:${a}:${b}`; let t = TEX.get(k);
  if (!t) { t = new THREE.CanvasTexture(image(sol, a, b, kind)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEX.set(k, t); }
  const c = t.clone(); c.needsUpdate = true; return c;   // chaque pièce règle sa répétition ; l'image reste commune
}
export const solTex = (a: number, b: number, kind: SolKind = 'lattes') => texture(true, a, b, kind);
export const murTex = (a: number, b: number, kind: MurKind = 'plain') => texture(false, a, b, kind);
/** vignette du catalogue : la vraie matière, en petit */
export function vignette(sol: boolean, a: number, b: number, kind = 'lattes') {
  const k = `${sol}${kind}:${a}:${b}`; let u = VUE.get(k); if (u) return u;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 104; const x = cv.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(image(sol, a, b, kind), 0, 0, S * 0.75, S * 0.61, 0, 0, 128, 104); u = cv.toDataURL('image/jpeg', 0.85); VUE.set(k, u); return u;
}
/** brillance selon la matière : le carrelage luit un peu, la moquette pas du tout */
export const rugosite = (kind?: string) => kind === 'moquette' ? 1 : kind === 'damier' || kind === 'terrazzo' ? 0.42 : kind === 'carreaux' || kind === 'ciment' ? 0.5 : kind === 'dalles' || kind === 'tomettes' ? 0.8 : 0.68;
