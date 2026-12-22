// Ambiance de l'île : boucles (mer, rivière, vent, grillons…) et sons isolés (vagues, oiseaux, chouette…), fabriqués par calcul.
import { graine, entre, bruit, filtre, souffle, grains, bulle, finir, force, type Rng } from './dsp';

export const SR_AMB = 24000;   // assez pour ces sons doux, et deux fois moins de calcul
export type Boucle = 'mer' | 'riviere' | 'cascade' | 'vent' | 'feuilles' | 'grillons' | 'feu' | 'pluie';
export const BOUCLES: Boucle[] = ['mer', 'vent', 'feuilles', 'riviere', 'cascade', 'grillons', 'feu', 'pluie'];

/** la fin est fondue dans le début : la boucle ne s'entend pas */
export function boucler(x: Float32Array, n: number): Float32Array {
  const f = x.length - n, y = x.slice(0, n);
  for (let i = 0; i < f; i++) { const k = i / f; y[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k); }
  return y;
}
/** variation lente entre 0 et 1 */
function lent(r: Rng, pas: number) { const p = Array.from({ length: 64 }, () => r()); return (t: number) => { const u = t / pas, i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f); return p[i % 64] * (1 - s) + p[(i + 1) % 64] * s; }; }
const moduler = (x: Float32Array, sr: number, g: (t: number) => number) => { let a = 0, b = 0; for (let i = 0; i < x.length; i++) { const k = i & 255; if (!k) { a = g(i / sr); b = g((i + 256) / sr); } x[i] *= a + (b - a) * k / 256; } return x; };
const ajouter = (out: Float32Array, x: Float32Array, v: number) => { for (let i = 0; i < out.length; i++) out[i] += x[i] * v; };

export function rendreBoucle(nom: Boucle, sr = SR_AMB): Float32Array {
  const r = graine(900 + BOUCLES.indexOf(nom)), e = (a: number, b: number) => entre(r, a, b);
  const D = { mer: 9, vent: 11, feuilles: 7, riviere: 7, cascade: 5, grillons: 6, feu: 8, pluie: 6 }[nom], n = D * sr, N = Math.floor((D + 1) * sr), out = new Float32Array(N), T = D + 1;
  const nappe = (ty: 'bas' | 'haut' | 'bande', f: number, q: number, v: number, g?: (t: number) => number) => { const b = filtre(bruit(N, r), sr, ty, f, q); if (g) moduler(b, sr, g); ajouter(out, b, v); };
  switch (nom) {
    case 'mer': { const l = lent(r, 2.3); nappe('bas', 320, 0.6, 1, (t) => 0.6 + 0.4 * l(t)); nappe('bande', 900, 0.5, 0.16, (t) => 0.4 + 0.6 * l(t + 1)); break; }
    case 'vent': { const l = lent(r, 1.7), m = lent(r, 1.1); nappe('bande', 260, 0.8, 0.9, (t) => 0.5 + 0.5 * l(t)); nappe('bande', 520, 1.6, 0.4, (t) => m(t) ** 2); nappe('bande', 1100, 1, 0.1, (t) => l(t + 3)); break; }
    case 'feuilles': { const l = lent(r, 0.8); nappe('bande', 3000, 0.6, 0.35, (t) => 0.25 + 0.75 * l(t) ** 2); grains(out, sr, r, 0, T, 170, 2200, 5200, 2, 0.006, 0.5); break; }
    case 'riviere': { const l = lent(r, 0.6); nappe('bande', 650, 0.6, 0.35, (t) => 0.7 + 0.3 * l(t)); nappe('bande', 2100, 0.6, 0.1, (t) => 0.5 + 0.5 * l(t + 2));
      for (let k = 0; k < T * 34; k++) bulle(out, sr, e(0, T), 320 * Math.pow(4.2, r()), e(0.01, 0.035), e(0.02, 0.13)); break; }
    case 'cascade': { nappe('bas', 700, 0.5, 0.6); nappe('bande', 1700, 0.5, 0.5); nappe('haut', 4000, 0.6, 0.08); for (let k = 0; k < T * 24; k++) bulle(out, sr, e(0, T), e(260, 900), e(0.01, 0.025), e(0.04, 0.12)); break; }
    case 'grillons':   // trois grillons, chacun son rythme ; les durées tombent juste sur la boucle
      for (const [f, per, nb, v, dec] of [[3550, 0.75, 3, 0.5, 0], [3900, 1, 4, 0.28, 0.33], [3300, 1.5, 3, 0.22, 0.7]]) for (let t = dec; t < T; t += per) for (let k = 0; k < nb; k++) { const t0 = t + k * 0.042, m = Math.floor(0.03 * sr), i0 = Math.floor(t0 * sr); for (let i = 0; i < m && i0 + i < N; i++) out[i0 + i] += Math.sin(2 * Math.PI * f * i / sr) * Math.sin(Math.PI * i / m) ** 2 * v * (0.7 + 0.3 * k / nb); }
      break;
    case 'feu': { const l = lent(r, 0.5); nappe('bas', 260, 0.6, 0.5, (t) => 0.5 + 0.5 * l(t)); nappe('bande', 700, 0.6, 0.08, (t) => l(t + 1)); grains(out, sr, r, 0, T, 90, 1000, 4200, 2, 0.003, 0.6); for (let k = 0; k < 9; k++) souffle(out, sr, r, e(0, T), 0.0008, e(0.006, 0.014), 'bande', e(900, 1900), 1.5, e(0.8, 1.6)); break; }
    case 'pluie': { nappe('bande', 3200, 0.4, 0.22); nappe('bas', 800, 0.5, 0.12); grains(out, sr, r, 0, T, 520, 1400, 5000, 3, 0.003, 0.5); for (let k = 0; k < T * 9; k++) bulle(out, sr, e(0, T), e(700, 1700), 0.01, e(0.02, 0.07)); break; }
  }
  return finir2(boucler(out, n), sr);
}
/** comme finir(), mais sans adoucir la fin (une boucle doit se raccorder) */
export function finir2(x: Float32Array, sr: number) { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); const g = Math.min(0.05 / (force(x, sr) || 1), 0.6 / (p || 1)); for (let i = 0; i < x.length; i++) x[i] *= g; return x; }

/** une vague : elle enfle, se casse, puis l'écume se retire en pétillant */
export function rendreVague(k: number, sr = SR_AMB): Float32Array {
  const r = graine(700 + k), D = entre(r, 5.6, 7.2), n = Math.floor(D * sr), out = new Float32Array(n), c = D * entre(r, 0.28, 0.34);
  const cl = (a: number, b: number, t: number) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
  const lame = (ty: 'bas' | 'bande', f: number, q: number, v: number, g: (t: number) => number) => ajouter(out, moduler(filtre(bruit(n, r), sr, ty, f, q), sr, g), v);
  lame('bas', 420, 0.6, 1.2, (t) => cl(0, c, t) ** 2 * Math.exp(-Math.max(0, t - c) / 0.9));
  lame('bande', 1100, 0.5, 0.75, (t) => cl(c * 0.5, c * 1.05, t) ** 2 * Math.exp(-Math.max(0, t - c * 1.05) / 1));
  lame('bande', 3200, 0.5, 0.3, (t) => cl(c * 0.8, c * 1.3, t) * Math.exp(-Math.max(0, t - c * 1.3) / 1.3) * (1 - cl(D * 0.8, D, t)));
  grains(out, sr, r, c, D - c - 0.3, 150, 2000, 5200, 2, 0.004, 0.22);
  return finir(out, sr, 0.07, 0.6);
}

export type Voix = 'merle' | 'mesange' | 'moineau' | 'coucou' | 'tourterelle' | 'goeland' | 'chouette' | 'grenouille';
export const VOIX: Voix[] = ['merle', 'mesange', 'moineau', 'coucou', 'tourterelle', 'goeland', 'chouette', 'grenouille'];
/** chants inventés pour le jeu, à la manière de chaque animal ; k change la phrase */
export function rendreVoix(nom: Voix, k: number, sr = SR_AMB): Float32Array {
  const r = graine(300 + VOIX.indexOf(nom) * 31 + k), e = (a: number, b: number) => entre(r, a, b), out = new Float32Array(Math.floor(3 * sr)); let fin = 0;
  /** note sifflée : passe par les hauteurs données, harm = part de timbre */
  const note = (t: number, d: number, fs: number[], v: number, harm = 0.08, vib = 0, vf = 0, am = 0) => { const n = Math.floor(d * sr), i0 = Math.floor(t * sr); let ph = 0; fin = Math.max(fin, t + d);
    for (let i = 0; i < n && i0 + i < out.length; i++) { const u = i / n, p = u * (fs.length - 1), a = Math.min(fs.length - 2, Math.floor(p)), f = (fs.length < 2 ? fs[0] : fs[a] + (fs[a + 1] - fs[a]) * (p - a)) * (1 + vib * Math.sin(2 * Math.PI * vf * i / sr)); ph += 2 * Math.PI * f / sr;
      const env = Math.min(1, u / 0.18) * Math.min(1, (1 - u) / 0.35); out[i0 + i] += (Math.sin(ph) + harm * Math.sin(2 * ph) + harm * 0.5 * Math.sin(3 * ph)) * env * env * v * (am ? Math.max(0, Math.sin(2 * Math.PI * am * i / sr)) : 1); } };
  let t = 0.02;
  switch (nom) {
    case 'merle': { const g = [1570, 1760, 2093, 2349, 2637]; for (let q = 0, m = 4 + Math.floor(e(0, 3)); q < m; q++) { const f = g[Math.floor(e(0, 5))], d = e(0.1, 0.24); note(t, d, [f * e(0.94, 1), f, f * e(0.92, 1.1)], 1, 0.05, 0.006, 26); t += d + e(0.02, 0.09); } break; }
    case 'mesange': { const f = e(3300, 3700), m = 2 + Math.floor(e(0, 2)); for (let q = 0; q < m; q++) { note(t, 0.12, [f, f * 0.99], 0.9, 0.03); note(t + 0.15, 0.15, [f * 0.8, f * 0.785], 1, 0.03); t += 0.38; } break; }
    case 'moineau': for (let q = 0, m = 2 + Math.floor(e(0, 3)); q < m; q++) { const f = e(2600, 3200); note(t, e(0.06, 0.1), [f, f * 1.3, f * 0.85], 1, 0.12); t += e(0.17, 0.32); } break;
    case 'coucou': { const f = 640 * e(0.96, 1.03); for (let q = 0; q < 2; q++) { note(t, 0.2, [f, f * 0.99], 1, 0.06); note(t + 0.3, 0.3, [f * 0.8, f * 0.79], 0.9, 0.06); t += 1.15; } break; }
    case 'tourterelle': { const f = 440 * e(0.95, 1.05); note(t, 0.22, [f * 0.94, f], 0.7, 0.1, 0.012, 24); note(t + 0.3, 0.5, [f, f * 1.12, f], 1, 0.1, 0.012, 24); note(t + 0.95, 0.28, [f * 0.96, f * 0.9], 0.7, 0.1, 0.012, 24); break; }
    case 'goeland': for (let q = 0, m = 2 + Math.floor(e(0, 2)); q < m; q++) { const f = 900 * e(0.92, 1.05) * (1 - q * 0.04); note(t, e(0.3, 0.42), [f, f * 1.35, f * 1.2, f * 0.85], 1, 0.4, 0.01, 32); t += e(0.42, 0.55); } break;
    case 'chouette': { const f = 395 * e(0.95, 1.04); note(t, 0.45, [f * 0.95, f, f * 0.97], 0.9, 0.05); note(t + 1, 0.12, [f, f], 0.5, 0.05); note(t + 1.22, 0.8, [f * 0.98, f * 1.02, f * 0.92], 1, 0.05, 0.015, 11); break; }
    case 'grenouille': for (let q = 0, m = 2 + Math.floor(e(0, 3)); q < m; q++) { const f = 520 * e(0.95, 1.05); note(t, 0.2, [f, f * 1.12], 1, 0.35, 0, 0, 31); t += e(0.32, 0.42); } break;
  }
  // l'air et les arbres renvoient un peu le son : trois échos courts et assourdis
  const L = Math.min(out.length, Math.floor((fin + 0.45) * sr)), x = out.slice(0, L), sec = filtre(x.slice(), sr, 'bas', 2600, 0.6);
  for (const [d, v] of [[0.047, 0.22], [0.109, 0.15], [0.21, 0.09]]) { const o = Math.floor(d * sr); for (let i = o; i < L; i++) x[i] += sec[i - o] * v; }
  return finir(x, sr, 0.05, 0.4);
}
