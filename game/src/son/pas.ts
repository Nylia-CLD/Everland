// Bruits de pas : un son différent par sol, plusieurs variantes par sol, fabriqués par calcul.
import { graine, entre, souffle, resonance, grains, bulle, finir } from './dsp';

export const SOLS = ['herbe', 'sable', 'sable_mouille', 'neige', 'terre', 'gravier', 'pierre', 'bois', 'tapis', 'eau'] as const;
export type Sol = (typeof SOLS)[number];
export const VARIANTES = 6;
/** force de chaque sol : la moquette se devine, le gravier s'entend */
const FORCE: Record<Sol, number> = { herbe: 0.05, sable: 0.045, sable_mouille: 0.05, neige: 0.06, terre: 0.045, gravier: 0.065, pierre: 0.055, bois: 0.055, tapis: 0.022, eau: 0.065 };

/** un pas sur ce sol (0,3 à 0,5 s). Le son commence tout de suite : le contact du pied est au temps 0. */
export function rendrePas(sol: Sol, variante: number, sr: number): Float32Array {
  const r = graine(SOLS.indexOf(sol) * 101 + variante * 7 + 3), e = (a: number, b: number) => entre(r, a, b);
  const out = new Float32Array(Math.floor((sol === 'eau' ? 0.55 : 0.34) * sr));
  const S = (t: number, a: number, d: number, ty: 'bas' | 'haut' | 'bande', f: number, q: number, v: number) => souffle(out, sr, r, t, a, d, ty, f, q, v);
  const R = (t: number, f: number, d: number, v: number, f2?: number) => resonance(out, sr, t, f, d, v, f2);
  const G = (t: number, d: number, n: number, f0: number, f1: number, q: number, dd: number, v: number) => grains(out, sr, r, t, d, n, f0, f1, q, dd, v);
  const bout = e(0.05, 0.075);   // le talon d'abord, puis le bout du pied
  switch (sol) {
    case 'herbe':
      R(0, e(95, 115), 0.022, 0.25, 65); S(0, 0.012, 0.03, 'bande', e(1500, 2000), 0.7, 0.45);
      G(0.004, 0.13, 26, 1800, 4600, 2.2, 0.005, 0.5); S(bout, 0.02, 0.028, 'bande', e(2400, 3000), 0.8, 0.22); break;
    case 'sable':
      S(0, 0.028, 0.045, 'bas', e(750, 950), 0.6, 0.55); G(0.005, 0.2, 80, 2500, 6000, 1.5, 0.0025, 0.32); S(bout + 0.02, 0.03, 0.04, 'bande', e(1300, 1700), 0.6, 0.2); break;
    case 'sable_mouille':
      R(0, e(120, 140), 0.024, 0.16, 75); S(0, 0.008, 0.03, 'bande', e(520, 660), 0.8, 0.8); S(bout, 0.014, 0.028, 'bande', e(950, 1250), 2, 0.7);
      G(0.03, 0.12, 18, 1200, 2800, 3, 0.004, 0.5); bulle(out, sr, bout + e(0.01, 0.03), e(480, 640), 0.014, 0.12); break;
    case 'neige':
      R(0, 90, 0.025, 0.2, 60); G(0, 0.075, 46, 1100, 3200, 4, 0.004, 0.75); G(bout + 0.025, 0.09, 40, 900, 2600, 4.5, 0.004, 0.6); S(0, 0.03, 0.05, 'bande', e(1700, 2100), 1, 0.25); break;
    case 'terre':
      R(0, e(115, 135), 0.024, 0.15, 75); S(0, 0.004, 0.024, 'bande', e(800, 1000), 0.6, 0.6); G(0.012, 0.11, 20, 1500, 3400, 2, 0.003, 0.55); S(bout, 0.008, 0.02, 'bande', 750, 0.7, 0.3); break;
    case 'gravier':
      R(0, 110, 0.02, 0.2, 70); S(0, 0.008, 0.035, 'bande', e(1900, 2400), 0.8, 0.3);
      for (let k = 0; k < 20; k++) { const t = k < 11 ? e(0, 0.05) : bout + e(0, 0.11); R(t, e(1400, 3900), e(0.0025, 0.007), e(0.08, 0.3)); }
      G(0, 0.16, 26, 1600, 4800, 3, 0.003, 0.4); break;
    case 'pierre':
      R(0, e(180, 205), 0.018, 0.45, 130); R(0, e(780, 880), 0.009, 0.3); R(0, e(1650, 1850), 0.006, 0.18); S(0, 0.001, 0.007, 'bande', e(2400, 2900), 0.8, 0.4);
      R(bout, e(230, 260), 0.012, 0.14); S(bout, 0.002, 0.01, 'bande', 2100, 0.8, 0.16); break;
    case 'bois':
      R(0, e(150, 175), 0.035, 0.26, 130); R(0, e(285, 325), 0.03, 0.34); R(0, e(510, 580), 0.018, 0.26); R(0.001, e(880, 980), 0.009, 0.1); S(0, 0.002, 0.012, 'bas', 1500, 0.7, 0.3);
      R(bout, e(195, 225), 0.025, 0.16); R(bout, e(430, 480), 0.014, 0.08); break;
    case 'tapis':
      R(0, e(110, 125), 0.024, 0.12, 80); S(0, 0.014, 0.03, 'bande', e(260, 340), 0.8, 0.9); S(bout, 0.02, 0.025, 'bande', e(850, 1050), 0.7, 0.16); break;
    case 'eau':
      S(0, 0.012, 0.045, 'bande', e(700, 900), 0.8, 0.6); S(0.02, 0.03, 0.075, 'bande', e(1700, 2200), 0.6, 0.35); R(0, 150, 0.03, 0.25, 80);
      for (let k = 0; k < 9; k++) bulle(out, sr, e(0.03, 0.3), e(420, 1250), e(0.01, 0.026), e(0.05, 0.17)); break;
  }
  return finir(out, sr, FORCE[sol]);
}
