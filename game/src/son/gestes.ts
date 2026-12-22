// Boutons, fenêtres et petits gestes qui étaient muets. Rien n'est changé dans le jeu : on observe les clics, les fenêtres et la joueuse,
// et on ne joue un son que si le jeu n'en a pas déjà joué un pour la même action (sfx.dernier).
import { graine, entre, souffle, resonance, grains, bulle, finir } from './dsp';

const SR = 24000;
type Nom = 'touche' | 'survol' | 'ouvrir' | 'fermer' | 'cran' | 'saut' | 'recu' | 'tissu' | 'prise' | 'coussin' | 'debout' | 'outil' | 'brasse' | 'grimpe' | 'feuillage';
export function rendreGeste(n: Nom, k = 0): Float32Array {
  const r = graine(n.length * 97 + n.charCodeAt(0) + k * 11), e = (a: number, b: number) => entre(r, a, b), x = new Float32Array(Math.floor(0.6 * SR));
  const R = (t: number, f: number, d: number, v: number, f2?: number) => resonance(x, SR, t, f, d, v, f2), S = (t: number, a: number, d: number, f: number, v: number, q = 0.7) => souffle(x, SR, r, t, a, d, 'bande', f, q, v);
  let v = 0.03;
  switch (n) {
    case 'touche': R(0, 620, 0.028, 0.6, 700); R(0, 1240, 0.012, 0.15); S(0, 0.001, 0.006, 1800, 0.25); v = 0.035; break;   // petit bouton de bois
    case 'survol': R(0, 900, 0.012, 0.5); v = 0.009; break;
    case 'cran': R(0, 760, 0.01, 0.5); v = 0.015; break;
    case 'ouvrir': S(0, 0.05, 0.03, 1500, 0.25); R(0.02, 523, 0.07, 0.4); R(0.075, 784, 0.1, 0.4); v = 0.028; break;
    case 'fermer': R(0, 698, 0.05, 0.4); R(0.06, 466, 0.08, 0.4); S(0, 0.03, 0.03, 1100, 0.2); v = 0.024; break;
    case 'saut': S(0, 0.04, 0.035, 900, 0.4); R(0, 260, 0.05, 0.3, 420); v = 0.025; break;
    case 'recu': R(0, 120, 0.03, 0.4, 70); S(0, 0.004, 0.03, 700, 0.5); v = 0.035; break;
    case 'tissu': S(0, 0.05, 0.04, e(1700, 2300), 0.4); S(0.1, 0.04, 0.04, 1500, 0.25); v = 0.014; break;
    case 'prise': S(0, 0.01, 0.025, 1600, 0.4); R(0.01, 300, 0.03, 0.4, 420); v = 0.026; break;
    case 'coussin': S(0, 0.03, 0.07, 480, 0.7); S(0.05, 0.05, 0.08, 1500, 0.15); R(0, 110, 0.04, 0.2, 75); v = 0.032; break;
    case 'debout': S(0, 0.05, 0.05, 900, 0.5); v = 0.018; break;
    case 'outil': S(0, 0.06, 0.035, 1300, 0.4); R(0.07, 340, 0.022, 0.35); R(0.07, 780, 0.012, 0.15); v = 0.024; break;
    case 'brasse': S(0, 0.09, 0.11, e(700, 1000), 0.5); S(0.06, 0.08, 0.09, 1900, 0.2); for (let q = 0; q < 5; q++) bulle(x, SR, e(0.05, 0.4), e(400, 950), e(0.012, 0.025), e(0.04, 0.12)); v = 0.035; break;
    case 'grimpe': for (const t of [0, 0.24]) { R(t, e(210, 250), 0.03, 0.4); R(t, e(470, 540), 0.014, 0.2); } v = 0.04; break;
    case 'feuillage': grains(x, SR, r, 0, 0.35, 45, 2000, 4800, 2, 0.005, 0.5); S(0, 0.06, 0.09, 2600, 0.2); v = 0.03; break;
  }
  return finir(x, SR, v, 0.4);
}

const ACTES: Record<string, Nom> = { jump: 'saut', wave: 'tissu', raise: 'tissu', pickup: 'prise', pick: 'prise', pocket: 'tissu', showoff: 'tissu', climb: 'grimpe', vault: 'saut', shake: 'feuillage' };

export class Gestes {
  private cache = new Map<string, AudioBuffer>(); private avant = { assis: false, outil: '', fenetre: '', nageT: 0, saut: 0 };
  constructor(private g: any, private noter: (n: string, v: number) => void) {
    // boutons : le son du jeu a priorité, on attend qu'il ait eu sa chance
    addEventListener('click', (e) => { if (this.bouton(e.target)) this.siMuet('touche', 0); }, true);
    addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const b = this.bouton(e.target); if (b && b !== this.sur && !b.contains(e.relatedTarget as Node)) this.jouer('survol', 60); this.sur = b; }, true);
    addEventListener('input', (e) => { if ((e.target as HTMLElement)?.matches?.('input[type=range]')) this.jouer('cran', 70); }, true);
    setInterval(() => { try { this.regarder(); } catch (e) { console.error('[son] gestes', e); } }, 60);
  }
  private sur: Element | null = null;
  private bouton(t: EventTarget | null): HTMLElement | null { const b = (t as HTMLElement)?.closest?.('button, a[href], .slot, .cr-cell, [data-app], [data-k], [data-m], [data-tab]') as HTMLElement | null; return b && !(b as HTMLButtonElement).disabled && !b.matches('input') ? b : null; }

  private derniers: Record<string, number> = {};
  jouer(n: Nom, ecart = 40, v = 1) {
    const S = this.g.sfx, c: AudioContext | null = S.ctx, now = performance.now(); if (!c || c.state !== 'running' || !S.on || now - (this.derniers[n] ?? -1e9) < ecart) return; this.derniers[n] = now;
    const cle = n + Math.floor(Math.random() * 3); let b = this.cache.get(cle); if (!b) { const x = rendreGeste(n, +cle.slice(-1)); b = c.createBuffer(1, x.length, SR); b.getChannelData(0).set(x); this.cache.set(cle, b); }
    const s = c.createBufferSource(), gn = c.createGain(); s.buffer = b; s.playbackRate.value = 0.97 + Math.random() * 0.06; gn.gain.value = v; s.connect(gn).connect(S.master); s.start(); this.noter('geste_' + n, v);
  }
  /** joue seulement si le jeu n'a rien joué juste avant ni pendant `ms` */
  private siMuet(n: Nom, ms: number) { const t0 = performance.now(); setTimeout(() => { if ((this.g.sfx.dernier ?? 0) < t0 - 60 && (this.derniers.ouvrir ?? 0) < t0 && (this.derniers.fermer ?? 0) < t0) this.jouer(n); }, ms); }

  private suivi: any = null;
  private regarder() {
    const g = this.g, A = this.avant, ui = g.ui; if (!g.started || !g.player || !ui) return;
    // fenêtres : une ouverture et une fermeture, jamais entre deux pages
    const f = ui.panelKind || (ui.wheel && !ui.wheel.classList.contains('hidden') ? 'roue' : ''); if (!!f !== !!A.fenetre && performance.now() - (g.sfx.dernier ?? 0) > 100) this.jouer(f ? 'ouvrir' : 'fermer', 80); A.fenetre = f;
    // gestes de la joueuse (le personnage est recréé quand elle change de tenue)
    if (this.suivi !== g.player) { const P = (this.suivi = g.player), acte = P.act; P.act = (a: string) => { const r = acte.call(P, a), n = ACTES[a]; if (n && P === g.player) { this.siMuet(n, 30); if (n === 'saut') A.saut = performance.now() + (a === 'jump' ? 520 : 0); } return r; }; }
    if (A.saut && performance.now() > A.saut) { if (A.saut > 1 && performance.now() - A.saut < 400) this.jouer('recu', 200, 0.8); A.saut = 0; }
    const assis = !!g.seat; if (assis !== A.assis) this.jouer(assis ? 'coussin' : 'debout', 200); A.assis = assis;
    const outil = String(g.toolKey?.() ?? ''); if (outil !== A.outil && A.outil && !g.interior && !g.swimming) this.siMuet('outil', 30); A.outil = outil;
    if (g.swimming && g.player.anim.speed > 0.05) { if (performance.now() > A.nageT) { A.nageT = performance.now() + 900 + Math.random() * 150; this.jouer('brasse', 300); } }
  }
}
