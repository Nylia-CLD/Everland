// Carte illustrée de l'île (style planche dessinée) : la vraie forme du terrain, sans arbres ni bâtiments.
// Tout est calculé à partir des vraies formules du terrain (pas de cases) : contours lisses, relief ombré,
// falaises dessinées, rivière avec reflets, mer en dégradé avec écume et petites vagues.
import { samplePt, W, H, LH, SPOTS } from '../world/map';

type C = [number, number, number];
const hex = (h: number): C => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a: C, b: C, t: number): C => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sst = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, y: number) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy; };

const PAL = {
  deep: hex(0x3d9cc4), mid: hex(0x5cb8d8), shallow: hex(0x8fd8e6), lagoon: hex(0xb6ebee), foam: hex(0xffffff),
  sand: hex(0xf2dca4), sandDark: hex(0xe2c388), wetSand: hex(0xd9c08e),
  g0: hex(0xa8d873), g1: hex(0x8cc45e), g2: hex(0x77b24e), gLine: hex(0x6a9a48),
  rock: hex(0xc79a6a), rockDark: hex(0x8f6646), rockLight: hex(0xe0b888),
  river: hex(0x58b6de), riverDeep: hex(0x3f9ccc), riverEdge: hex(0xa6e2f0), bank: hex(0x7aa05a),
  path: hex(0xdcb882), pathDark: hex(0xb48e5c), ink: hex(0x4a6a50),
};

/** dessine l'île (déjà générée) dans le canvas ; px = pixels par case */
export function drawIslandMap(cv: HTMLCanvasElement, opts: { title?: string; px?: number } = {}) {
  const P = opts.px ?? 10; const Wp = W * P, Hp = H * P; cv.width = Wp; cv.height = Hp;
  const x = cv.getContext('2d')!; const img = x.createImageData(Wp, Hp); const D = img.data;
  // 1) échantillonnage du terrain à chaque pixel
  const hA = new Float32Array(Wp * Hp), mA = new Float32Array(Wp * Hp), dA = new Float32Array(Wp * Hp), swA = new Float32Array(Wp * Hp), rA = new Float32Array(Wp * Hp);
  for (let py = 0; py < Hp; py++) for (let px = 0; px < Wp; px++) { const u = (px + 0.5) / P, v = H - (py + 0.5) / P; const s = samplePt(u, v); const k = py * Wp + px; hA[k] = s.h; mA[k] = s.m; dA[k] = s.d; swA[k] = s.sw; rA[k] = s.r; }
  const at = (a: Float32Array, px: number, py: number) => a[Math.max(0, Math.min(Hp - 1, py)) * Wp + Math.max(0, Math.min(Wp - 1, px))];
  // 2) couleur de chaque pixel
  for (let py = 0; py < Hp; py++) for (let px = 0; px < Wp; px++) {
    const k = py * Wp + px, h = hA[k], d = dA[k], m = mA[k]; const u = px / P, v = py / P;
    // relief : pente (pour les falaises) et ombrage doux, lumière venant du nord-ouest
    const gx = (at(hA, px + 1, py) - at(hA, px - 1, py)) * P / 2, gy = (at(hA, px, py + 1) - at(hA, px, py - 1)) * P / 2; const slope = Math.hypot(gx, gy);
    const shade = Math.max(-0.5, Math.min(0.5, (-gx * 0.55 - gy * 0.75) * 0.35));
    let c: C;
    if (d < 0 || h < -0.35) {   // mer : dégradé selon la distance à la côte, lagon clair près du bord
      const t = sst(-14, 0, d); c = mix(PAL.deep, PAL.mid, sst(-14, -6, d)); c = mix(c, PAL.shallow, sst(-6, -1.5, d)); c = mix(c, PAL.lagoon, sst(-1.6, 0, d) * 0.9);
      const wav = noise(u * 0.9, v * 0.9) * 0.08 - 0.04; c = mix(c, PAL.deep, Math.max(0, -wav)); c = mix(c, PAL.foam, Math.max(0, wav) * (1 - t));
      // écume dessinée : deux liserés qui suivent la côte
      const f1 = 1 - sst(0.0, 0.32, Math.abs(d + 0.55 + (noise(u * 2, v * 2) - 0.5) * 0.35)); const f2 = (1 - sst(0, 0.18, Math.abs(d + 2.2 + (noise(u * 1.3 + 9, v * 1.3) - 0.5) * 0.8))) * 0.45;
      c = mix(c, PAL.foam, Math.max(f1 * 0.9, f2));
    } else if (m > 0.04) {        // rivière
      const edge = sst(0.04, 0.5, m); c = mix(PAL.riverEdge, PAL.river, edge); c = mix(c, PAL.riverDeep, sst(0.75, 1, m) * 0.7);
      const fl = noise(u * 3 + v * 0.5, v * 0.6) ; c = mix(c, PAL.riverEdge, sst(0.72, 0.85, fl) * 0.5 * edge);
      c = mix(c, PAL.bank, (1 - sst(0.04, 0.18, m)) * 0.6);
    } else {
      const sandK = 1 - sst(swA[k] - 0.5, swA[k] + 0.4, d);       // plage
      const lvl = h / LH;
      let g = mix(PAL.g0, PAL.g1, sst(0.6, 0.95, lvl)); g = mix(g, PAL.g2, sst(1.6, 1.95, lvl));
      g = mix(g, PAL.gLine, (noise(u * 1.6, v * 1.6) - 0.5) * 0.25 + 0.0);
      const sd = mix(PAL.sand, PAL.sandDark, noise(u * 5, v * 5) * 0.35); const wet = 1 - sst(0, 0.9, d);
      c = mix(g, mix(sd, PAL.wetSand, wet * 0.6), sandK * (h < 0.6 ? 1 : 0));
      // falaises : roche dessinée là où la pente est forte (strates claires/foncées, base plus sombre)
      // ombre portée au pied des falaises (lumière du nord-ouest)
      const up = at(hA, px - Math.round(P * 0.6), py - Math.round(P * 0.9)); c = mix(c, [60, 80, 50], sst(0.4, 1.4, up - h) * 0.35);
      const cl = sst(0.35, 1.1, slope) * (h > 0.15 ? 1 : 0);
      if (cl > 0) { const strata = Math.sin(h * 9) * 0.5 + 0.5; let r = mix(PAL.rock, PAL.rockLight, strata * 0.4); r = mix(r, PAL.rockDark, (gy < 0 ? 0.35 : 0) + (1 - sst(0.15, 0.85, (h % LH) / LH)) * 0.3); c = mix(c, r, cl); }
      // rampes : chemin de terre avec des marches
      if (rA[k] > 0.25) { const st = Math.sin(h * 26) > 0.6 ? 1 : 0; c = mix(c, mix(PAL.path, PAL.pathDark, st * 0.6), sst(0.25, 0.6, rA[k])); }
      c = mix(c, shade > 0 ? [255, 255, 240] : [40, 60, 40], Math.abs(shade) * 0.55);
    }
    const o = k * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  // 3) traits dessinés : contour de la côte et bord des plateaux à l'encre douce
  x.lineCap = 'round';
  const contour = (test: (k: number) => boolean, col: string, w: number) => { x.fillStyle = col; for (let py = 1; py < Hp - 1; py += 1) for (let px = 1; px < Wp - 1; px += 1) { const k = py * Wp + px; if (test(k) && (!test(k - 1) || !test(k + 1) || !test(k - Wp) || !test(k + Wp))) x.fillRect(px - w / 2, py - w / 2, w, w); } };
  contour((k) => dA[k] >= 0 && hA[k] > -0.35, 'rgba(70,110,90,0.55)', Math.max(1.5, P * 0.18));
  contour((k) => hA[k] >= LH * 0.55 && mA[k] < 0.3 && rA[k] < 0.3, 'rgba(160,112,70,0.95)', Math.max(2, P * 0.42)); contour((k) => hA[k] >= LH * 0.5 && mA[k] < 0.3 && rA[k] < 0.3, 'rgba(95,68,44,0.5)', Math.max(1, P * 0.12));
  // 4) petites vagues dessinées au large
  x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = Math.max(1.5, P * 0.18);
  for (let n = 0; n < 160; n++) { const px = hash(n, 3) * Wp, py = hash(n, 7) * Hp; const k = Math.floor(py) * Wp + Math.floor(px); if (dA[k] > -4) continue; const s = P * (0.9 + hash(n, 9) * 0.8); x.beginPath(); x.arc(px - s, py, s, Math.PI * 1.15, Math.PI * 1.85); x.arc(px + s * 0.8, py, s, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); }
  // 5) source de la rivière : quelques pierres
  if (SPOTS.source) { const sx = (SPOTS.source.i + 0.5) * P, sy = (H - SPOTS.source.j - 0.5) * P; for (let k = 0; k < 6; k++) { const a = Math.PI * (0.1 + k * 0.16); const rx = sx + Math.cos(a) * P * 1.6, ry = sy - Math.sin(a) * P * 1.3; x.fillStyle = '#9a9a92'; x.beginPath(); x.ellipse(rx, ry, P * 0.45, P * 0.35, k, 0, 7); x.fill(); x.fillStyle = '#c4c4bc'; x.beginPath(); x.ellipse(rx - P * 0.1, ry - P * 0.1, P * 0.25, P * 0.18, k, 0, 7); x.fill(); } }
  // 6) grain de papier + vignette + rose des vents + cartouche
  const gr = x.getImageData(0, 0, Wp, Hp); const G = gr.data; for (let i = 0; i < G.length; i += 4) { const nz = (hash(i * 0.37, 1.3) - 0.5) * 10; G[i] += nz; G[i + 1] += nz; G[i + 2] += nz; } x.putImageData(gr, 0, 0);
  const vg = x.createRadialGradient(Wp / 2, Hp / 2, Math.min(Wp, Hp) * 0.35, Wp / 2, Hp / 2, Math.max(Wp, Hp) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,50,70,0.28)'); x.fillStyle = vg; x.fillRect(0, 0, Wp, Hp);
  const cx = Wp - P * 7, cy = P * 7, R = P * 4.2; x.fillStyle = 'rgba(255,250,238,0.92)'; x.beginPath(); x.arc(cx, cy, R * 1.25, 0, 7); x.fill(); x.strokeStyle = '#8a6a4a'; x.lineWidth = P * 0.15; x.stroke();
  x.fillStyle = '#e06a4a'; x.beginPath(); x.moveTo(cx, cy - R); x.lineTo(cx + R * 0.28, cy); x.lineTo(cx - R * 0.28, cy); x.fill(); x.fillStyle = '#7a5a40'; x.beginPath(); x.moveTo(cx, cy + R); x.lineTo(cx + R * 0.28, cy); x.lineTo(cx - R * 0.28, cy); x.fill();
  x.fillStyle = '#5a3e2e'; x.font = `bold ${P * 1.8}px Fredoka, Nunito, sans-serif`; x.textAlign = 'center'; x.fillText('N', cx, cy - R - P * 0.6);
  if (opts.title) { const tw = Math.max(P * 18, opts.title.length * P * 1.6); x.fillStyle = 'rgba(255,250,238,0.94)'; x.strokeStyle = '#8a6a4a'; x.lineWidth = P * 0.18; const bx = P * 3, by = P * 3; x.beginPath(); x.roundRect(bx, by, tw, P * 5, P * 1.2); x.fill(); x.stroke(); x.fillStyle = '#5a3e2e'; x.font = `bold ${P * 2.4}px Fredoka, Nunito, sans-serif`; x.textAlign = 'left'; x.fillText(opts.title, bx + P * 1.5, by + P * 3.4); }
}
