// Petite boîte à outils pour fabriquer des sons par calcul (aucun fichier audio, aucun réseau).
// Fonctions pures : elles tournent dans le jeu et aussi dans Node (animations/films_sons), pour mesurer et écouter hors du jeu.

export type Rng = () => number;
export function graine(s: number): Rng {
  let a = (s * 2654435761) >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const entre = (r: Rng, a: number, b: number) => a + (b - a) * r();

/** filtre résonant (Q) ; type : passe-bas, passe-haut ou passe-bande. Modifie le tableau. */
export function filtre(x: Float32Array, sr: number, type: 'bas' | 'haut' | 'bande', f: number, q = 0.7): Float32Array {
  const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
  const [b0, b1, b2] = type === 'bas' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'haut' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [al, 0, -al];
  const B0 = b0 / a0, B1 = b1 / a0, B2 = b2 / a0, A1 = -2 * c / a0, A2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = B0 * v + B1 * x1 + B2 * x2 - A1 * y1 - A2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; }
  return x;
}
export function bruit(n: number, r: Rng): Float32Array { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = r() * 2 - 1; return a; }

/** souffle filtré avec attaque et retombée douces, ajouté dans `out` à partir de t0 (secondes) */
export function souffle(out: Float32Array, sr: number, r: Rng, t0: number, att: number, ret: number, type: 'bas' | 'haut' | 'bande', f: number, q: number, v: number) {
  const n = Math.floor((att + ret * 4) * sr), b = filtre(bruit(n, r), sr, type, f, q), i0 = Math.floor(t0 * sr);
  for (let i = 0; i < n && i0 + i < out.length; i++) { const t = i / sr, e = t < att ? 0.5 - 0.5 * Math.cos(Math.PI * t / att) : Math.exp(-(t - att) / ret); out[i0 + i] += b[i] * e * v; }
}
/** résonance amortie (coup de bois, caillou, corps du pied) ; f2 : hauteur vers laquelle elle glisse */
export function resonance(out: Float32Array, sr: number, t0: number, f: number, ret: number, v: number, f2 = f, att = 0.0015) {
  const n = Math.floor((att + ret * 6) * sr), i0 = Math.floor(t0 * sr); let ph = 0;
  for (let i = 0; i < n && i0 + i < out.length; i++) { const t = i / sr; ph += 2 * Math.PI * (f2 + (f - f2) * Math.exp(-t / ret)) / sr; out[i0 + i] += Math.sin(ph) * (t < att ? t / att : Math.exp(-(t - att) / ret)) * v; }
}
/** grains : n minuscules frottements au hasard entre t0 et t0+d (brins, sable, neige, gravier) */
export function grains(out: Float32Array, sr: number, r: Rng, t0: number, d: number, n: number, f0: number, f1: number, q: number, ret: number, v: number) {
  for (let k = 0; k < n; k++) { const p = (r() + r()) / 2; souffle(out, sr, r, t0 + p * d, 0.0006, ret * entre(r, 0.6, 1.4), 'bande', f0 * Math.pow(f1 / f0, r()), q, v * entre(r, 0.3, 1)); }
}
/** bulle d'eau : petite note qui monte en mourant */
export function bulle(out: Float32Array, sr: number, t0: number, f: number, ret: number, v: number) { resonance(out, sr, t0, f, ret, v, f * 1.55, 0.002); }

/** force ressentie : l'oreille entend moins les graves, on les compte moins */
export function force(x: Float32Array, sr: number): number {
  const y = filtre(Float32Array.from(x), sr, 'haut', 250, 0.5); const w = Math.floor(0.05 * sr); let best = 0;
  for (let s = 0; s + w <= y.length; s += w >> 1) { let e = 0; for (let i = s; i < s + w; i++) e += y[i] * y[i]; best = Math.max(best, e / w); }
  return Math.sqrt(best);
}
/** met le son à la force voulue, sans jamais dépasser `max`, et adoucit la toute fin */
export function finir(x: Float32Array, sr: number, cible: number, max = 0.5): Float32Array {
  filtre(x, sr, 'haut', 45); let p = 0; for (const v of x) p = Math.max(p, Math.abs(v));
  const g = Math.min(cible / (force(x, sr) || 1), max / (p || 1)), n = Math.min(x.length, Math.floor(0.02 * sr));
  for (let i = 0; i < x.length; i++) x[i] *= g * (i > x.length - n ? (x.length - i) / n : 1);
  return x;
}
