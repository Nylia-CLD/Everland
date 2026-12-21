// Carte « peinte » d'une île pour l'écran de choix : formes lisses, lagon dégradé, écume,
// falaises en terrasses éclairées, arbres ronds avec ombre, grain de papier. Rien de pixelisé.
import { previewSetup, samplePt, W, H, LH, SPOTS } from '../world/map';
import { cell as CELL, level as LEVEL, idx as IDX, heightAt as HAT, OX as MOX, OY as MOY } from '../world/map';


export const sst = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
type C = [number, number, number];
const mix = (a: C, b: C, t: number): C => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hx = (n: number): C => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
function rnd(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

const DEEP = hx(0x1f8fb8), MID = hx(0x34b3cf), SHAL = hx(0x7fe0dc), SAND = hx(0xf5e2a8), SAND2 = hx(0xe9cd8a), WET = hx(0xd9c79a);
const GR = [hx(0x9bd66f), hx(0x7fc463), hx(0x68b05a), hx(0x569b52), hx(0x4a8a4c)];
const CLIFF = hx(0x8c7a5c), RIVER = hx(0x4fb0e6), RIVER2 = hx(0x8ed8f4), PATH = hx(0xd6b07c);

/** dessine l'île `seed` dans le canvas (taille libre, remplit tout le canvas) */
export function paintIsland(cv: HTMLCanvasElement, seed: number) {
  previewSetup({ kind: 'home', seed });
  const PW = cv.width, PH = cv.height, x = cv.getContext('2d')!;
  // champ grossier (2 points par case) puis interpolation bilinéaire → bords lisses
  const G = 2, gw = W * G + 1, gh = H * G + 1;
  const fh = new Float32Array(gw * gh), fm = new Float32Array(gw * gh), fd = new Float32Array(gw * gh), fs = new Float32Array(gw * gh), fr = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const p = samplePt(i / G, j / G), k = j * gw + i; fh[k] = p.h; fm[k] = p.m; fd[k] = p.d; fs[k] = p.sw; fr[k] = p.r; }
  const bil = (F: Float32Array, u: number, v: number) => {
    const fx = Math.max(0, Math.min(gw - 1.001, u * G)), fy = Math.max(0, Math.min(gh - 1.001, v * G));
    const i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j, k = j * gw + i;
    return (F[k] * (1 - tx) + F[k + 1] * tx) * (1 - ty) + (F[k + gw] * (1 - tx) + F[k + gw + 1] * tx) * ty;
  };
  // cadrage : l'île centrée avec de la mer autour
  let u0 = W, u1 = 0, v0 = H, v1 = 0;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (fd[j * gw + i] > -2.5) { u0 = Math.min(u0, i / G); u1 = Math.max(u1, i / G); v0 = Math.min(v0, j / G); v1 = Math.max(v1, j / G); }
  const bw = u1 - u0 + 6, bh = v1 - v0 + 6;
  const sc = Math.min(PW / bw, PH / bh), ox = PW / 2 - ((u0 + u1) / 2) * sc, oy = PH / 2 - (H - (v0 + v1) / 2) * sc;
  const img = x.createImageData(PW, PH), D = img.data, r = rnd(seed * 7 + 3);
  // palette « carte Nook » : aplats doux, 3 verts par étage, eau turquoise claire
  const ASEA = hx(0x8fd2c4), ASEA2 = hx(0x7cc6ba), AGR = [hx(0x86c25e), hx(0x5ea84a), hx(0x3f8c3e), hx(0x337a36), hx(0x2a6a30)], ARIV = hx(0x9edccf), ASAND = hx(0xeedba0), AEDGE = hx(0x2f6a34);
  const lv = (h: number) => (h - 0.55) / LH;
  for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
    const u = (px - ox) / sc, v = H - (py - oy) / sc;   // nord en haut
    const h = bil(fh, u, v), d = bil(fd, u, v), m = bil(fm, u, v), sw = bil(fs, u, v), rp = bil(fr, u, v);
    // mer : aplat turquoise avec de petites vagues en « v » (motif de la carte)
    let c = mix(ASEA, ASEA2, sst(-2, -14, d) * 0.6);
    { const gx = u * 0.55, gy = v * 0.9 + (Math.floor(u * 0.55) % 2) * 0.5; const fx = gx - Math.floor(gx), fy = gy - Math.floor(gy); const vv = Math.abs(fx - 0.5) * 0.5 - (fy - 0.5); if (Math.abs(vv) < 0.07 && Math.abs(fx - 0.5) < 0.22 && d < -3) c = mix(c, [255, 255, 255], 0.35); }
    c = mix(c, [255, 255, 255], Math.exp(-Math.pow((d + 0.9) / 0.35, 2)) * 0.6);
    // terre (anti-aliasé sur ~1 px)
    const aa = 1.2 / sc, land = sst(-0.13 - aa * 0.15, -0.13 + aa * 0.15, h) * sst(-aa, aa, d + 0.5);
    if (land > 0.001) {
      const sandT = 1 - sst(sw - aa * 2, sw + aa * 2, d);
      const L = Math.max(0, lv(h)), Li = Math.floor(L + 0.5), frac = L + 0.5 - Li;
      let g: C = AGR[Math.max(0, Math.min(4, Li))];
      // contour plus foncé au pied de chaque étage (lisible comme sur la carte du jeu)
      if (Li >= 1 && frac < 0.07) g = mix(g, AEDGE, 0.65);
      g = mix(g, ASAND, sandT);
      if (m > 0.2) g = mix(g, ARIV, sst(0.3, 0.5, m));
      c = mix(c, g, land);
    }
    const k = (py * PW + px) * 4;
    const grain = (r() - 0.5) * 7;
    D[k] = c[0] + grain; D[k + 1] = c[1] + grain; D[k + 2] = c[2] + grain; D[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  // rochers gris le long de la côte nord, ponton de l'aéroport au sud, petit ponton sur la plage, place de la mairie
  const P = (u: number, v: number) => [ox + u * sc, oy + (H - v) * sc] as const;
  for (let t = 0; t < 900; t++) { const u = r() * W, v = H * 0.45 + r() * H * 0.55; const d = bil(fd, u, v); if (d > -0.4 || d < -2.2 || bil(fs, u, v) > 1.2 + 0.0 * d) continue; const [px, py] = P(u, v); const R = sc * (0.6 + r() * 0.6); x.fillStyle = '#7d8790'; x.beginPath(); x.ellipse(px, py, R * 1.2, R, r(), 0, 7); x.fill(); x.fillStyle = '#9aa4ac'; x.beginPath(); x.ellipse(px - R * 0.25, py - R * 0.25, R * 0.6, R * 0.45, 0, 0, 7); x.fill(); }
  const ap = SPOTS.airport; if (ap) { let v = ap.j; while (v > 0 && bil(fd, ap.i, v) > -1.5) v--; const [px, py] = P(ap.i, v); x.fillStyle = '#5a6470'; x.beginPath(); x.roundRect(px - sc * 2.2, py - sc * 1.2, sc * 4.4, sc * 2.6, sc * 0.6); x.fill(); x.fillStyle = '#8a95a0'; x.fillRect(px - sc * 0.5, py + sc * 1.2, sc, sc * 2.2); }
  { let best: [number, number] | null = null; for (let t = 0; t < 300 && !best; t++) { const u = W * 0.6 + r() * W * 0.3, v = H * 0.15 + r() * H * 0.3; const d = bil(fd, u, v); if (d < 0.6 && d > -0.2 && bil(fs, u, v) > 1.5) best = [u, v]; }
    if (best) { const [px, py] = P(best[0], best[1]); x.fillStyle = '#a0764a'; x.save(); x.translate(px, py); x.rotate(0.5); x.fillRect(-sc * 0.45, 0, sc * 0.9, sc * 3.2); x.restore(); } }
  const st = SPOTS.start; if (st) { const [px, py] = P(st.i, st.j); const R = sc * 1.9; x.fillStyle = '#f0e2a0'; x.strokeStyle = '#c8a84a'; x.lineWidth = Math.max(1.5, sc * 0.25); x.beginPath(); x.roundRect(px - R, py - R, R * 2, R * 2, R * 0.35); x.fill(); x.stroke();
    x.fillStyle = '#4e9a48'; x.beginPath(); x.ellipse(px, py, R * 0.5, R * 0.62, 0.6, 0, 7); x.fill(); x.strokeStyle = '#f0e2a0'; x.lineWidth = Math.max(1, sc * 0.18); x.beginPath(); x.moveTo(px - R * 0.3, py + R * 0.38); x.lineTo(px + R * 0.3, py - R * 0.38); x.stroke(); }
  // petit vignettage doux
  const vg = x.createRadialGradient(PW / 2, PH / 2, Math.min(PW, PH) * 0.35, PW / 2, PH / 2, Math.max(PW, PH) * 0.75);
  vg.addColorStop(0, 'rgba(0,40,70,0)'); vg.addColorStop(1, 'rgba(0,40,70,.12)'); x.fillStyle = vg; x.fillRect(0, 0, PW, PH);
  // rose des vents
  const s = Math.min(PW, PH) * 0.035, cx = PW - s * 2.2, cy = s * 2.2;
  x.save(); x.translate(cx, cy); x.globalAlpha = 0.85;
  x.fillStyle = 'rgba(255,250,235,.9)'; x.beginPath(); x.arc(0, 0, s * 1.25, 0, 7); x.fill();
  x.fillStyle = '#e5735a'; x.beginPath(); x.moveTo(0, -s); x.lineTo(s * 0.32, 0); x.lineTo(-s * 0.32, 0); x.fill();
  x.fillStyle = '#8a7258'; x.beginPath(); x.moveTo(0, s); x.lineTo(s * 0.32, 0); x.lineTo(-s * 0.32, 0); x.fill();
  x.restore();
}

/** carte peinte de l'île EN COURS (lit les cases et les hauteurs réelles, sans toucher à la génération) */
export function paintCurrent(cv: HTMLCanvasElement, opts: { trees?: [number, number, string][]; buildings?: { i: number; j: number; w: number; h: number; col: string; ic?: string }[] } = {}) {
  const PW = cv.width, PH = cv.height, x = cv.getContext('2d')!;
  // champs par case → interpolés : mer, eau douce, sable, niveau
  const F = (fn: (t: string, k: number) => number) => { const a = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = IDX(i, j); a[j * W + i] = fn(CELL[k], k); } return a; };
  const blur = (A: Float32Array) => { for (let pass = 0; pass < 2; pass++) { const B = new Float32Array(A); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { let s2 = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) s2 += B[(j + dj) * W + i + di]; A[j * W + i] = s2 / 9; } } return A; };
  const fSea = blur(F((t) => (t === 'sea' ? 1 : 0))), fFresh = F((t) => (t === 'river' || t === 'pond' ? 1 : 0)), fSand = blur(F((t) => (t === 'sand' ? 1 : 0))), fRamp = F((t) => (t === 'ramp' ? 1 : 0));
  const bil = (A: Float32Array, u: number, v: number) => { const fx = Math.max(0, Math.min(W - 1.001, u - 0.5)), fy = Math.max(0, Math.min(H - 1.001, v - 0.5)); const i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j, k = j * W + i; return (A[k] * (1 - tx) + A[k + 1] * tx) * (1 - ty) + (A[k + W] * (1 - tx) + A[k + W + 1] * tx) * ty; };
  let u0 = W, u1 = 0, v0 = H, v1 = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (fSea[j * W + i] < 0.5) { u0 = Math.min(u0, i); u1 = Math.max(u1, i + 1); v0 = Math.min(v0, j); v1 = Math.max(v1, j + 1); }
  const bw = u1 - u0 + 8, bh = v1 - v0 + 8; const sc = Math.min(PW / bw, PH / bh), ox = PW / 2 - ((u0 + u1) / 2) * sc, oy = PH / 2 - (H - (v0 + v1) / 2) * sc;
  const img = x.createImageData(PW, PH), D = img.data; const r = rnd(7);
  const wx = (u: number) => MOX + u, wz = (v: number) => -(MOY + v);
  for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) {
    const u = (px - ox) / sc, v = H - (py - oy) / sc;
    const sea = u < 0.5 || v < 0.5 || u > W - 0.5 || v > H - 0.5 ? 1 : bil(fSea, u, v);
    const h = HAT(wx(u), wz(v));
    let c: C = mix(SHAL, DEEP, sst(0.55, 1, sea) * 0.8);
    const ring = Math.exp(-Math.pow((sea - 0.6) / 0.05, 2)) * 0.75 + Math.exp(-Math.pow((sea - 0.8) / 0.03, 2)) * 0.25; c = mix(c, [255, 255, 255], ring);
    const land = sst(0.55, 0.5, sea);
    if (land > 0) {
      const L = Math.max(0, Math.round((h - 0.55) / LH)); let g = GR[Math.min(4, L)];
      const e = 0.4; const gx = HAT(wx(u + e), wz(v)) - HAT(wx(u - e), wz(v)), gy = HAT(wx(u), wz(v + e)) - HAT(wx(u), wz(v - e));
      const lit = Math.max(-1, Math.min(1, (-gx + gy) * 0.9));
      if (lit < 0) g = mix(g, CLIFF, Math.min(0.85, -lit * 0.9)); else g = mix(g, [255, 255, 210], lit * 0.15);
      const sd = bil(fSand, u, v); g = mix(g, SAND, sst(0.35, 0.6, sd));
      const rp = bil(fRamp, u, v); g = mix(g, PATH, sst(0.4, 0.7, rp) * 0.8);
      const fw = bil(fFresh, u, v); g = mix(g, mix(RIVER2, RIVER, sst(0.5, 0.9, fw)), sst(0.35, 0.55, fw));
      c = mix(c, g, land);
    }
    const k = (py * PW + px) * 4, gr = (r() - 0.5) * 6; D[k] = c[0] + gr; D[k + 1] = c[1] + gr; D[k + 2] = c[2] + gr; D[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const P = (i: number, j: number) => [ox + (i + 0.5) * sc, oy + (H - j - 0.5) * sc];
  for (const [i, j, kind] of opts.trees ?? []) {
    const [px, py] = P(i, j), R = sc * 0.62; const base: C = kind === 'pine' ? [70, 140, 90] : kind === 'palm' ? [110, 190, 100] : kind === 'cherry' ? [240, 170, 190] : [100, 175, 80];
    x.fillStyle = 'rgba(30,50,20,.25)'; x.beginPath(); x.ellipse(px + R * 0.3, py + R * 0.4, R, R * 0.7, 0, 0, 7); x.fill();
    x.fillStyle = `rgb(${mix(base, [20, 50, 25], 0.3).map(Math.round)})`; x.beginPath(); x.arc(px, py, R, 0, 7); x.fill();
    x.fillStyle = `rgba(${mix(base, [255, 255, 220], 0.35).map(Math.round)},.9)`; x.beginPath(); x.arc(px - R * 0.3, py - R * 0.3, R * 0.38, 0, 7); x.fill();
  }
  for (const b of opts.buildings ?? []) {
    const [px, py] = P(b.i, b.j); const w = Math.max(14, b.w * sc), hh = Math.max(12, b.h * sc);
    x.fillStyle = 'rgba(60,35,15,.3)'; rr(x, px - w / 2 + 2, py - hh / 2 + 3, w, hh, 6); x.fill();
    x.fillStyle = '#fff7e6'; rr(x, px - w / 2, py - hh / 2, w, hh, 6); x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#8f633c'; x.stroke();
    x.fillStyle = b.col; x.beginPath(); x.moveTo(px - w / 2 - 3, py - hh / 2 + hh * 0.35); x.lineTo(px, py - hh / 2 - hh * 0.35); x.lineTo(px + w / 2 + 3, py - hh / 2 + hh * 0.35); x.closePath(); x.fill(); x.stroke();
  }
  const vg = x.createRadialGradient(PW / 2, PH / 2, Math.min(PW, PH) * 0.4, PW / 2, PH / 2, Math.max(PW, PH) * 0.75); vg.addColorStop(0, 'rgba(0,40,70,0)'); vg.addColorStop(1, 'rgba(0,40,70,.22)'); x.fillStyle = vg; x.fillRect(0, 0, PW, PH);
  return { P, sc };
}
function rr(x: CanvasRenderingContext2D, a: number, b: number, w: number, h: number, r: number) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
export function pin(x: CanvasRenderingContext2D, px: number, py: number, col: string, label?: string) {
  x.save(); x.translate(px, py); x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(0, 2, 7, 3, 0, 0, 7); x.fill();
  x.fillStyle = col; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-12, -14, -11, -30, 0, -30); x.bezierCurveTo(11, -30, 12, -14, 0, 0); x.fill(); x.stroke();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(0, -20, 4.5, 0, 7); x.fill();
  if (label) { x.font = '800 13px Nunito, sans-serif'; const w = x.measureText(label).width + 14; x.fillStyle = 'rgba(253,246,232,.95)'; rr(x, -w / 2, -52, w, 20, 10); x.fill(); x.strokeStyle = '#8f633c'; x.lineWidth = 2; x.stroke(); x.fillStyle = '#5a3f2a'; x.textAlign = 'center'; x.fillText(label, 0, -37); }
  x.restore();
}
