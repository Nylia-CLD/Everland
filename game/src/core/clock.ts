// Horloge du jeu : un cycle complet = 60 minutes réelles, identique pour tous les joueurs (calé sur l'heure réelle).
//  aube 6 min (5 h → 7 h) · jour 28 min (7 h → 17 h) · crépuscule 6 min (17 h → 19 h) · nuit 20 min (19 h → 5 h)
// Les saisons, elles, suivent toujours la vraie date.
export type Phase = 'aube' | 'jour' | 'crepuscule' | 'nuit';
const SEG: [Phase, number, number, number][] = [   // phase, minutes réelles, heure de début, heure de fin
  ['aube', 6, 5, 7], ['jour', 28, 7, 17], ['crepuscule', 6, 17, 19], ['nuit', 20, 19, 29],
];
export const CYCLE_MIN = 60;
export function gameTime(now = Date.now()) {
  let m = ((now / 360000) % CYCLE_MIN + CYCLE_MIN) % CYCLE_MIN;
  for (const [phase, len, h0, h1] of SEG) {
    if (m < len) { const f = m / len; const h = (h0 + (h1 - h0) * f) % 24; return { h, phase, f, min: Math.floor((h % 1) * 60) }; }
    m -= len;
  }
  return { h: 12, phase: 'jour' as Phase, f: 0.5, min: 0 };
}
export const PHASE_LABEL: Record<Phase, string> = { aube: 'Aube', jour: 'Jour', crepuscule: 'Crépuscule', nuit: 'Nuit' };
export const fmtHour = (h: number) => String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0');
