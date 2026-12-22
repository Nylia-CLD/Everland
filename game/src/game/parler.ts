/**
 * Choix des paroles des habitants (feuille de route 6.10). Les textes sont dans core/paroles.ts.
 * Une phrase déjà dite aujourd'hui par un habitant n'est jamais redite ce jour-là (gardé dans la sauvegarde : save.dits).
 */
import { gameTime } from '../core/clock';
import { itemDef, seasonOf } from '../core/data';
import { parolesDe, type Parole } from '../core/paroles';
import { METEO } from '../world/meteo';

const today = () => new Date().toDateString();
/** conditions vraies en ce moment pour l'habitant `id` (voir l'en-tête de paroles.ts) */
export function ambiance(g: any, id: string): Set<string> {
  const h = (window as any).__forceHour ?? gameTime().h, S = new Set<string>(), sa = g.island?.season ?? seasonOf(), D = g.save.daily ?? {};
  S.add(h >= 21 || h < 5 ? 'nuit' : h < 11 ? 'matin' : h < 14 ? 'midi' : h < 18 ? 'aprem' : 'soir'); S.add(sa);
  const eau = METEO.pluie.value > 0.3;
  if (eau) S.add('pluie');
  if (sa === 'hiver' || METEO.neige.value > 0.3) S.add('neige');
  if (METEO.arc.value > 0.4) S.add('arc');
  if (!eau && METEO.neige.value < 0.1 && h >= 7 && h < 18) S.add('beau');
  const V = g.npcs.find((n: any) => n.id === id)?.vie; if (V && !V.dedans && V.phase === 'fait') S.add('=' + V.geste);
  for (const k of ['peche', 'insecte', 'bois', 'pierre', 'fleurs', 'fossile', 'musee', 'cuisine']) if (D['fait:' + k]) S.add('+' + k);
  if (D['fait:poufs0'] !== undefined && g.save.money - D['fait:poufs0'] >= 500) S.add('+argent');
  if ((g.save.friends?.[id] ?? 0) >= 8) S.add('ami');
  for (const v of g.villagersIn()) if (v !== id) S.add('@' + v);
  return S;
}
const POIDS: Record<string, number> = { '=': 7, '+': 6, '@': 3 };
const poids = (c: string) => POIDS[c[0]] ?? (/^(pluie|arc)$/.test(c) ? 6 : c === 'neige' || c === 'beau' ? 2 : c === 'ami' ? 3 : /^(matin|midi|aprem|soir|nuit)$/.test(c) ? 3.5 : 2.5);

function dits(g: any): Record<string, number[]> { const s = g.save; if (s.dits?.j !== today()) s.dits = { j: today(), v: {} }; return s.dits.v; }
/** phrases encore possibles aujourd'hui ; genre '' = conversation, 'cava' ou 'secret' = réponse à une question */
export function possibles(g: any, id: string, genre: '' | 'cava' | 'secret' = ''): Parole[] {
  const deja = new Set(dits(g)[id] ?? []), S = ambiance(g, id);
  return parolesDe(id).filter((p) => !deja.has(p.n) && (genre ? p.si.includes(genre) : !p.si.includes('cava') && !p.si.includes('secret') && p.si.every((c) => S.has(c))));
}
/** tire une phrase (celles qui collent au moment sortent plus souvent) et la note comme dite ; null s'il n'y en a plus */
export function parole(g: any, id: string, genre: '' | 'cava' | 'secret' = ''): string | null {
  const L = possibles(g, id, genre); if (!L.length) return null;
  const w = L.map((p) => (genre || !p.si.length ? 1.5 : Math.max(...p.si.map(poids)))); let x = Math.random() * w.reduce((a, b) => a + b, 0), k = 0;
  while (k < L.length - 1 && (x -= w[k]) > 0) k++;
  (dits(g)[id] ??= []).push(L[k].n); g.persist?.();
  return L[k].texte.replace(/\{nom\}/g, g.save.name);
}

/** retient ce que la personne qui joue a fait aujourd'hui, pour que les habitants puissent en parler */
export function brancherFaits(GP: any) {
  const note = (g: any, k: string) => { const D = g.save?.daily; if (D) D['fait:' + k] = (D['fait:' + k] ?? 0) + 1; };
  const FAMILLE: [RegExp, string][] = [[/^(bois|branche|bois_|buche)/, 'bois'], [/^(pierre|fer$|argile|charbon|or$)/, 'pierre']];
  const donner = GP.give;
  GP.give = function (id: string) {
    const ok = donner.apply(this, arguments);
    if (ok && this.save?.daily) {
      const D = itemDef(id), F = D?.kind === 'fish' ? 'peche' : D?.kind === 'bug' ? 'insecte' : D?.kind === 'fossil' ? 'fossile' : FAMILLE.find(([r]) => r.test(id))?.[1];
      if (F) note(this, F);
    }
    return ok;
  };
  for (const [m, k] of [['sprinkle', 'fleurs'], ['donate', 'musee']]) { const av = GP[m]; if (av) GP[m] = function () { note(this, k); return av.apply(this, arguments); }; }
}
