// Objectifs à tampons (22/12) : cartes pastel, une rangée de tampons par objectif.
// Tout est calculé à partir de ce que le jeu suit déjà (prises, musée, amitié, bâtiments, habitants, argent, sac).
// Seule nouveauté dans la sauvegarde : save.stamps = { objectif: nombre de tampons déjà récupérés }.
import type { Game } from '../game/game';
import { FISH, BUGS } from '../core/data';

const K = 'stroke="#4a3b2e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
const PIC: Record<string, string> = {
  poisson: `<path d="M8 24c6-8 18-10 26-2l7-5v14l-7-5c-8 8-20 6-26-2z" fill="#fff" ${K}/><circle cx="16" cy="22" r="2" fill="#4a3b2e"/>`,
  insecte: `<path d="M24 16v18" ${K}/><path d="M24 20c-4-8-14-10-15-4s8 9 15 6zM24 20c4-8 14-10 15-4s-8 9-15 6zM24 26c-3 2-9 6-7 10s7-2 7-6zM24 26c3 2 9 6 7 10s-7-2-7-6z" fill="#fff" ${K}/>`,
  musee: `<path d="M8 19L24 9l16 10z" fill="#fff" ${K}/><path d="M13 21v12M21 21v12M27 21v12M35 21v12" stroke="#4a3b2e" stroke-width="3" stroke-linecap="round"/><path d="M9 35h30v4H9z" fill="#fff" ${K}/>`,
  amitie: `<path d="M24 38C12 30 8 24 8 19c0-4 3-8 8-8 3 0 6 2 8 5 2-3 5-5 8-5 5 0 8 4 8 8 0 5-4 11-16 19z" fill="#fff" ${K}/>`,
  batir: `<path d="M8 24L24 10l16 14" fill="none" ${K}/><path d="M12 22v16h24V22" fill="#fff" ${K}/><rect x="20" y="28" width="8" height="10" rx="2" fill="#fff" ${K}/>`,
  habitants: `<circle cx="17" cy="18" r="6" fill="#fff" ${K}/><circle cx="31" cy="20" r="5" fill="#fff" ${K}/><path d="M6 38c1-6 5-10 11-10s10 4 11 10zM22 38c1-5 4-8 9-8s8 3 9 8z" fill="#fff" ${K}/>`,
  poufs: `<path d="M24 7c3 6 6 8 11 9-3 4-4 8-3 14-4-2-8-2-8-2s-4 0-8 2c1-6 0-10-3-14 5-1 8-3 11-9z" fill="#fff" ${K}/><circle cx="20" cy="20" r="1.6" fill="#4a3b2e"/><circle cx="28" cy="20" r="1.6" fill="#4a3b2e"/>`,
  sac: `<path d="M15 18c0-6 4-10 9-10s9 4 9 10" fill="none" ${K}/><path d="M10 20c0-2 2-4 4-4h20c2 0 4 2 4 4v15c0 2-2 4-4 4H14c-2 0-4-2-4-4z" fill="#fff" ${K}/>`,
};
const pic = (k: string, s = 34) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}" aria-hidden="true">${PIC[k]}</svg>`;

type Goal = { id: string; title: string; hint: string; pic: string; tint: string; ink: string; tiers: number[]; value: (g: Game) => number };
const kindOf = (ids: string[], list: { id: string }[]) => { const set = new Set(list.map((x) => x.id)); return ids.filter((i) => set.has(i)).length; };
export const GOALS: Goal[] = [
  { id: 'poisson', title: 'Pêche en eau douce et salée', hint: 'Espèces de poissons attrapées', pic: 'poisson', tint: '#d8f0f3', ink: '#3f8a9e', tiers: [1, 5, 15, 30], value: (g) => kindOf(g.save.caught ?? [], FISH as any) },
  { id: 'insecte', title: 'Petites bêtes de l\'île', hint: 'Espèces d\'insectes attrapées', pic: 'insecte', tint: '#e6f4d6', ink: '#5d9a3a', tiers: [1, 5, 15, 30], value: (g) => kindOf(g.save.caught ?? [], BUGS as any) },
  { id: 'musee', title: 'Ami·e du musée', hint: 'Dons au musée', pic: 'musee', tint: '#ece4fb', ink: '#7c62c4', tiers: [1, 10, 25, 50], value: (g) => Object.keys(g.shared?.museum ?? {}).length },
  { id: 'amitie', title: 'Tout le monde t\'adore', hint: 'Points d\'amitié avec les habitants', pic: 'amitie', tint: '#fde3e6', ink: '#d0607a', tiers: [5, 20, 50, 100], value: (g) => Object.values(g.save.friends ?? {}).reduce((a: number, b: any) => a + (+b || 0), 0) },
  { id: 'batir', title: 'L\'île grandit', hint: 'Grands bâtiments posés', pic: 'batir', tint: '#fdebd6', ink: '#c47a3a', tiers: [1, 2, 3, 4], value: (g) => ['mairie', 'musee', 'boutique', 'camping'].filter((k) => g.built(k)).length },
  { id: 'habitants', title: 'Bienvenue chez nous', hint: 'Habitants installés', pic: 'habitants', tint: '#d9f1ef', ink: '#2f9a94', tiers: [1, 3, 5, 8], value: (g) => g.villagersIn().length },
  { id: 'poufs', title: 'Petit trésor', hint: 'Poufs en poche', pic: 'poufs', tint: '#fff2c9', ink: '#b88a1c', tiers: [5000, 25000, 100000, 500000], value: (g) => g.save.money ?? 0 },
  { id: 'sac', title: 'Sac bien rempli', hint: 'Objets différents dans le sac', pic: 'sac', tint: '#e3eefb', ink: '#4f7fc4', tiers: [5, 12, 20, 30], value: (g) => new Set((g.save.inv ?? []).filter(Boolean).map((s: any) => s.id)).size },
];
export const REWARD = [300, 800, 2000, 5000];

export function goalState(g: Game, goal: Goal) {
  const v = goal.value(g); const got = goal.tiers.filter((t) => v >= t).length; const claimed = Math.min(got, (g.save as any).stamps?.[goal.id] ?? 0);
  return { v, got, claimed, next: goal.tiers[got] };
}
/** Poufs qui attendent dans les tampons déjà gagnés */
export const aRecuperer = (g: Game) => GOALS.reduce((a, goal) => { const st = goalState(g, goal); return a + REWARD.slice(st.claimed, st.got).reduce((x, y) => x + y, 0); }, 0);
const fmt = (n: number) => n.toLocaleString('fr-FR');

export function objectifsHtml(g: Game) {
  let total = 0, ready = 0;
  const cards = GOALS.map((goal) => {
    const st = goalState(g, goal); total += st.claimed; ready += st.got - st.claimed;
    const stamps = goal.tiers.map((t, k) => {
      if (k < st.claimed) return `<span class="ob-stamp on" style="--r:${((k * 37) % 17) - 8}deg">${pic(goal.pic, 30)}<small>${fmt(t)}</small></span>`;
      if (k < st.got) return `<button class="ob-stamp ready" data-claim="${goal.id}" title="Récupérer ${fmt(REWARD[k])} Poufs">${pic(goal.pic, 30)}<small>${fmt(t)}</small></button>`;
      return `<span class="ob-stamp"><small>${fmt(t)}</small></span>`;
    }).join('');
    const bar = st.next ? `<div class="ob-next">${goal.hint} : <b>${fmt(Math.min(st.v, st.next))} / ${fmt(st.next)}</b></div>` : `<div class="ob-next done">Carte complète !</div>`;
    return `<div class="ob-card" style="--tint:${goal.tint};--ink:${goal.ink}"><h5>${goal.title}</h5><div class="ob-stamps">${stamps}</div>${bar}</div>`;
  }).join('');
  return { html: `<div class="ob-top"><span class="ob-count">${pic('poufs', 22)} ${total} tampon${total > 1 ? 's' : ''}</span>${ready ? `<span class="ob-ready">${ready} à récupérer : touche les tampons qui brillent</span>` : '<span class="ob-tip">Chaque tampon rapporte des Poufs.</span>'}</div><div class="ob-grid">${cards}</div>`, ready };
}

/** récupère le prochain tampon d'un objectif ; renvoie les Poufs gagnés (0 si rien) */
export function claimStamp(g: Game, id: string) {
  const goal = GOALS.find((x) => x.id === id); if (!goal) return 0;
  const st = goalState(g, goal); if (st.claimed >= st.got) return 0;
  const S = g.save as any; S.stamps = { ...(S.stamps ?? {}), [id]: st.claimed + 1 };
  const gain = REWARD[st.claimed]; g.save.money += gain; g.persist(); return gain;
}
