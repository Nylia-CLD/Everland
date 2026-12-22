// Les airs du jeu, écrits pour lui. Un air = 8 mesures A + 8 mesures B, jouées A A B A.
// Mélodie : « degré:temps », degré 1 = tonique, 8 = une octave au-dessus, 0 = silence. Accords : un degré par mesure (accord de 7e de la gamme).
export type Moment = 'matin' | 'jour' | 'soir' | 'nuit';
export type Instr = 'guitare' | 'piano' | 'boite' | 'marimba' | 'ocarina' | 'nappe' | 'basse' | 'shaker';
export interface Air { ton: number; gamme: number[]; temps: number; bpm: number; accA: number[]; accB: number[]; A: string; B: string }
const MAJ = [0, 2, 4, 5, 7, 9, 11], DOR = [0, 2, 3, 5, 7, 9, 10];

export const AIRS: Record<string, Air> = {
  printemps: { ton: 65, gamme: MAJ, temps: 4, bpm: 96, accA: [1, 6, 2, 5, 3, 6, 4, 5], accB: [4, 3, 2, 5, 4, 5, 1, 1],
    A: '3:1 5:.5 6:.5 5:2|8:1 6:.5 5:.5 6:2|4:1 6:.5 8:.5 6:1 4:1|5:3 0:1|5:1 7:.5 8:.5 7:1 5:1|6:1 5:.5 3:.5 6:2|6:.5 5:.5 4:1 6:1 8:1|7:1.5 6:.5 5:2',
    B: '8:1.5 6:.5 8:1 9:1|7:2 5:2|6:1.5 4:.5 6:1 8:1|7:1 6:1 5:2|6:1 8:1 10:1.5 9:.5|9:1 7:1 5:1 7:1|8:3 5:1|8:2 0:2' },
  ete: { ton: 60, gamme: MAJ, temps: 4, bpm: 104, accA: [1, 4, 1, 5, 6, 4, 2, 5], accB: [4, 1, 4, 1, 2, 5, 1, 1],
    A: '5:.5 5:.5 3:1 0:.5 5:.5 6:1|8:1.5 6:.5 6:2|5:.5 5:.5 3:1 0:.5 3:.5 5:1|9:1.5 8:.5 7:2|8:1 8:.5 10:.5 9:1 8:1|6:1.5 8:.5 6:2|4:.5 6:.5 8:1 6:1 4:1|5:2 0:2',
    B: '6:1 8:.5 6:.5 10:2|9:.5 8:.5 5:1 3:2|6:1 8:.5 6:.5 10:1 11:1|10:1.5 8:.5 8:2|9:1 9:.5 11:.5 10:1 9:1|7:1 9:1 7:1 5:1|8:1.5 10:.5 8:2|8:1 0:3' },
  automne: { ton: 62, gamme: MAJ, temps: 3, bpm: 92, accA: [6, 4, 1, 5, 6, 2, 4, 5], accB: [4, 5, 3, 6, 2, 5, 1, 1],
    A: '6:1.5 7:.5 8:1|6:2 4:1|5:1.5 3:.5 5:1|7:2 5:1|8:1.5 9:.5 10:1|9:2 6:1|8:1 6:1 4:1|5:3',
    B: '8:1 6:1 8:1|9:1.5 7:.5 5:1|7:1 5:1 7:1|8:2 6:1|6:1 4:1 6:1|7:1.5 6:.5 5:1|3:1 5:1 8:1|8:2 0:1' },
  hiver: { ton: 58, gamme: MAJ, temps: 4, bpm: 80, accA: [1, 5, 6, 3, 4, 1, 2, 5], accB: [4, 5, 3, 6, 2, 5, 1, 1],
    A: '5:1 8:1 7:1 8:1|9:2 5:2|8:1 10:1 9:1 8:1|7:2 5:2|6:1 8:1 6:1 4:1|5:2 3:2|4:1 6:1 5:1 4:1|5:3 0:1',
    B: '8:1.5 9:.5 10:2|9:1.5 8:.5 7:2|7:1 8:1 9:1 7:1|8:3 6:1|6:1 8:1 9:1 8:1|7:2 9:2|8:4|0:4' },
  boutique: { ton: 63, gamme: MAJ, temps: 4, bpm: 112, accA: [1, 6, 2, 5, 1, 6, 2, 1], accB: [4, 4, 1, 1, 2, 2, 5, 5],
    A: '5:.5 0:.5 5:.5 6:.5 5:1 3:1|1:.5 0:.5 3:.5 5:.5 6:2|6:.5 0:.5 6:.5 8:.5 6:1 4:1|5:1 4:.5 2:.5 5:2|5:.5 0:.5 5:.5 6:.5 5:1 3:1|8:.5 0:.5 8:.5 9:.5 10:2|9:.5 8:.5 6:1 4:.5 6:.5 8:1|8:2 0:2',
    B: '6:1 8:.5 6:.5 8:1 6:1|4:1 6:1 8:2|5:1 8:.5 5:.5 8:1 5:1|3:1 5:1 8:2|9:1 8:.5 6:.5 4:2|6:.5 8:.5 9:1 8:1 6:1|7:1 5:1 6:1 7:1|5:2 0:2' },
  musee: { ton: 60, gamme: DOR, temps: 3, bpm: 76, accA: [1, 4, 1, 7, 3, 6, 4, 5], accB: [3, 6, 4, 7, 1, 4, 5, 1],
    A: '1:1 5:1 8:1|6:2 4:1|5:1 3:1 5:1|4:3|7:1 5:1 3:1|8:2 6:1|4:1 5:1 6:1|5:3', B: '10:2 9:1|8:2 6:1|8:2 9:1|7:3|8:1 7:1 5:1|6:1 5:1 4:1|7:1 5:1 2:1|1:3' },
  mairie: { ton: 67, gamme: MAJ, temps: 4, bpm: 88, accA: [1, 3, 4, 1, 2, 5, 1, 5], accB: [6, 3, 4, 1, 2, 5, 1, 1],
    A: '5:1 3:1 5:1 8:1|7:3 5:1|6:1 8:1 6:1 4:1|5:3 0:1|4:1 6:1 5:1 4:1|2:2 5:2|3:1 4:1 5:1 3:1|2:3 0:1', B: '8:2 10:1 8:1|7:2 5:2|6:1 8:1 9:1 8:1|8:2 5:2|6:1 5:1 4:1 6:1|5:1 7:1 9:1 7:1|8:3 5:1|8:2 0:2' },
  aeroport: { ton: 57, gamme: MAJ, temps: 4, bpm: 100, accA: [2, 5, 1, 6, 2, 5, 1, 1], accB: [4, 3, 2, 1, 4, 5, 1, 1],
    A: '0:.5 6:.5 8:1 9:.5 8:1.5|7:1.5 5:.5 0:2|0:.5 5:.5 7:1 8:.5 7:1.5|6:1.5 5:.5 0:2|0:.5 4:.5 6:1 8:.5 9:1.5|9:1 7:.5 5:.5 7:2|8:3 5:1|0:4',
    B: '6:1.5 8:.5 10:2|9:1.5 7:.5 5:2|4:1.5 6:.5 8:2|7:1 8:1 5:2|6:1 8:1 10:1 11:1|9:1.5 8:.5 7:2|8:4|0:4' },
};

/** comment on joue : chaque moment de la journée a sa vitesse, ses instruments et sa légèreté */
interface Jeu { vite: number; chant: Instr; chant2: Instr; octave: number; arpege: Instr; dens: number; nappe: number; basse: number; shaker: number; chantV: number }
const JEUX: Record<string, Jeu> = {
  matin: { vite: 0.92, chant: 'ocarina', chant2: 'boite', octave: 0, arpege: 'guitare', dens: 0.7, nappe: 0.6, basse: 0.5, shaker: 0, chantV: 0.8 },
  jour: { vite: 1, chant: 'guitare', chant2: 'ocarina', octave: 0, arpege: 'guitare', dens: 1, nappe: 0.35, basse: 1, shaker: 0.7, chantV: 1 },
  soir: { vite: 0.84, chant: 'piano', chant2: 'guitare', octave: 0, arpege: 'piano', dens: 0.6, nappe: 0.7, basse: 0.8, shaker: 0, chantV: 0.9 },
  nuit: { vite: 0.68, chant: 'boite', chant2: 'piano', octave: 0, arpege: 'piano', dens: 0.3, nappe: 1, basse: 0.4, shaker: 0, chantV: 0.7 },
  boutique: { vite: 1, chant: 'marimba', chant2: 'ocarina', octave: 0, arpege: 'guitare', dens: 1, nappe: 0, basse: 1, shaker: 0.8, chantV: 1 },
  musee: { vite: 1, chant: 'boite', chant2: 'piano', octave: 0, arpege: 'piano', dens: 0.6, nappe: 1, basse: 0.5, shaker: 0, chantV: 0.8 },
  mairie: { vite: 1, chant: 'piano', chant2: 'ocarina', octave: 0, arpege: 'guitare', dens: 0.6, nappe: 0.5, basse: 0.8, shaker: 0, chantV: 0.9 },
  aeroport: { vite: 1, chant: 'ocarina', chant2: 'piano', octave: 1, arpege: 'guitare', dens: 1, nappe: 0.3, basse: 1, shaker: 0.6, chantV: 0.8 },
};

export interface Note { t: number; d: number; n: number; i: Instr; v: number }
export const lire = (s: string) => s.split('|').map((m) => m.trim().split(/\s+/).map((x) => { const [g, d] = x.split(':'); return [+g, +d] as [number, number]; }));

/** les notes de tout un tour (A A B A), en secondes. Au 2e tour (tour impair), un autre instrument chante. */
export function partition(air: string, moment: Moment, tour = 0): { notes: Note[]; duree: number } {
  const a = AIRS[air], J = JEUX[air] ?? JEUX[moment], b = 60 / (a.bpm * J.vite), notes: Note[] = [], M = a.temps;
  const haut = (deg: number, oct = 0) => { const k = deg - 1; return a.ton + 12 * oct + 12 * Math.floor(k / 7) + a.gamme[((k % 7) + 7) % 7]; };
  const mettre = (t: number, d: number, n: number, i: Instr, v: number) => { if (v > 0) notes.push({ t: t * b, d: d * b, n, i, v }); };
  const parties: [string, number[]][] = [[a.A, a.accA], [a.A, a.accA], [a.B, a.accB], [a.A, a.accA]]; let m0 = 0;
  parties.forEach(([mel, acc], p) => {
    const fin = p === 3, chant = (tour + (p === 2 ? 1 : 0)) % 2 ? J.chant2 : J.chant;
    lire(mel).forEach((mes, m) => {
      const T = (m0 + m) * M, c = fin && m === 7 ? 1 : acc[m], ac = [c, c + 2, c + 4, c + 6]; let t = 0;
      if (fin && m === 7) mettre(T, M, haut(8, J.octave), chant, 0.8 * J.chantV);   // on finit posé, sur la tonique
      else for (const [g, d] of mes) { if (g && !(p === 1 && moment === 'nuit' && d < 1)) mettre(T + t, d, haut(g, J.octave), chant, J.chantV * (t % M === 0 ? 1 : 0.82)); t += d; }
      // accompagnement
      mettre(T, M * 0.95, haut(c, c > 4 ? -3 : -2) , 'basse', J.basse); if (J.basse > 0.7 && M === 4) mettre(T + 2, 1.5, haut(c + 4, c + 4 > 7 ? -3 : -2), 'basse', J.basse * 0.7);
      const bas = c > 4 ? -2 : -1;
      for (const g of ac) mettre(T, M * 1.02, haut(g, bas), 'nappe', J.nappe);
      const motif = M === 3 ? [0, 1, 2, 3, 2, 1] : [0, 2, 1, 3, 2, 1, 3, 2];
      motif.forEach((k, q) => { const plein = q === 0 || J.dens > 0.9 || (J.dens > 0.5 ? q % 2 === 0 || (q + m) % 5 === 0 : q === M); if (plein) mettre(T + q / 2, 1.2, haut(ac[k], bas), J.arpege, 0.42 * (q === 0 ? 1.15 : 0.85 + 0.1 * ((q * 7 + m) % 3))); });
      if (J.shaker) for (let q = 0; q < M * 2; q++) mettre(T + q / 2 + (q % 2 ? 0.05 : 0), 0.2, 60, 'shaker', J.shaker * (q % 4 === 2 ? 1 : q % 2 ? 0.45 : 0.6));
    }); m0 += 8;
  });
  return { notes: notes.sort((x, y) => x.t - y.t), duree: 32 * M * b };
}
