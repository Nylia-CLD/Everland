// Instruments fabriqués par calcul. Chaque note est calculée une fois, puis réutilisée (transposée de 1 demi-ton au plus).
import { graine, bruit, filtre, souffle } from './dsp';
import type { Instr } from './partitions';
export const SR_MUS = 24000;
const VOL: Record<Instr, number> = { guitare: 0.2, piano: 0.14, boite: 0.11, marimba: 0.26, ocarina: 0.115, nappe: 0.032, basse: 0.2, shaker: 0.05 };
export const LONG: Record<Instr, number> = { guitare: 2.2, piano: 2.6, boite: 2.4, marimba: 0.9, ocarina: 3.2, nappe: 6, basse: 2.2, shaker: 0.16 };
/** hauteur réellement calculée pour une note (une sur trois) */
export const hauteur = (i: Instr, n: number) => (i === 'shaker' ? 60 : Math.round(n / 3) * 3);

export function rendreNote(i: Instr, n: number, sr = SR_MUS): Float32Array {
  const f = 440 * Math.pow(2, (n - 69) / 12), N = Math.floor(LONG[i] * sr), x = new Float32Array(N), r = graine(n * 13 + i.length), W = 2 * Math.PI / sr;
  const part = (k: number, v: number, tau: number, dph = 0) => { if (f * k > sr * 0.45) return; for (let q = 0; q < N; q++) x[q] += Math.sin(W * f * k * q + dph) * v * Math.exp(-q / (tau * sr)); };
  switch (i) {
    case 'guitare': {   // corde pincée : un bruit bref tourne dans une boucle et s'adoucit à chaque tour
      const L = sr / f - 0.5, K = Math.floor(L), fr = L - K, ex = filtre(bruit(K + 1, r), sr, 'bas', Math.min(3200, 900 + f * 3), 0.5), perte = Math.pow(0.001, 1 / (f * 2.6)); const y = new Float32Array(N + K + 2);
      for (let q = 0; q < N; q++) { const a = q - K, e = a >= 0 ? y[a] * (1 - fr) + (a > 0 ? y[a - 1] : 0) * fr : 0, e1 = a > 0 ? y[a - 1] * (1 - fr) + (a > 1 ? y[a - 2] : 0) * fr : 0; y[q] = (q <= K ? ex[q] : 0) + perte * 0.5 * (e + e1); x[q] = y[q]; }
      filtre(x, sr, 'haut', 70); break; }
    case 'piano': for (let q = 0; q < N; q++) { const t = q / sr; x[q] = Math.sin(W * f * q + (0.9 * Math.exp(-t / 0.35) + 0.12) * Math.sin(W * f * q)) * Math.exp(-t / 0.85) + 0.05 * Math.sin(W * f * 7 * q) * Math.exp(-t / 0.05); } break;
    case 'boite': part(1, 1, 0.75); part(2, 0.18, 0.4); part(3.01, 0.2, 0.22); part(5.4, 0.07, 0.07); break;
    case 'marimba': part(1, 1, 0.2); part(3.93, 0.22, 0.05); part(9.2, 0.05, 0.02); break;
    case 'ocarina': { const s = filtre(bruit(N, r), sr, 'bande', f * 2, 3); let ph = 0; for (let q = 0; q < N; q++) { const t = q / sr; ph += W * f * (1 + 0.004 * Math.min(1, t / 0.6) * Math.sin(2 * Math.PI * 5 * t) - 0.02 * Math.exp(-t / 0.025)); x[q] = (Math.sin(ph) + 0.12 * Math.sin(2 * ph) + 0.05 * Math.sin(3 * ph) + 0.1 * s[q]) * Math.min(1, t / 0.05) * (0.8 + 0.2 * Math.exp(-t / 0.3)); } break; }
    case 'nappe': for (const [d, v] of [[0.997, 0.6], [1, 1], [1.0035, 0.6]]) for (let q = 0; q < N; q++) x[q] += (Math.sin(W * f * d * q) + 0.22 * Math.sin(W * f * 2 * d * q) + 0.07 * Math.sin(W * f * 3 * d * q)) * v * 0.45; for (let q = 0; q < N; q++) { const u = Math.min(1, q / sr / 1.1); x[q] *= u * u * (3 - 2 * u); } break;
    case 'basse': part(1, 1, 0.7); part(2, 0.3, 0.35); part(3, 0.1, 0.15); break;
    case 'shaker': souffle(x, sr, r, 0, 0.018, 0.02, 'bande', 5200, 0.8, 1); break;
  }
  let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); const g = VOL[i] / (p || 1), a = Math.floor(0.003 * sr), z = Math.floor(0.03 * sr);
  for (let q = 0; q < N; q++) x[q] *= g * Math.min(1, q / a) * Math.min(1, (N - q) / z);
  return x;
}
