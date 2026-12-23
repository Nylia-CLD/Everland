// Boutons, fenêtres et petits gestes qui étaient muets. Rien n'est changé dans le jeu : on observe les clics, les fenêtres et la joueuse,
// et on ne joue un son que si le jeu n'en a pas déjà joué un pour la même action (sfx.dernier).
import { graine, entre, souffle, resonance, grains, bulle, finir } from './dsp';

const SR = 24000;
export type Nom = 'touche' | 'survol' | 'ouvrir' | 'fermer' | 'cran' | 'saut' | 'recu' | 'tissu' | 'prise' | 'coussin' | 'debout' | 'outil' | 'brasse' | 'grimpe' | 'feuillage'
  // 23/12 : actions qui restaient muettes
  | 'pelle' | 'plouf' | 'arrose' | 'elan' | 'miel' | 'chute' | 'envol' | 'fete' | 'construit' | 'refus' | 'vue' | 'surprise' | 'deco';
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
    // ---- 23/12 : actions muettes ----
    case 'pelle': grains(x, SR, r, 0.02, 0.12, 40, 250, 1400, 1.5, 0.008, 0.7); R(0.02, 95, 0.05, 0.5, 70); S(0, 0.02, 0.05, 600, 0.5); v = 0.04; break;   // terre qui craque sous la pelle
    case 'plouf': S(0, 0.01, 0.12, 1100, 0.6); R(0, 160, 0.06, 0.5, 90); for (let q = 0; q < 8; q++) bulle(x, SR, e(0.08, 0.5), e(350, 900), e(0.01, 0.025), e(0.05, 0.15)); v = 0.045; break;   // plongeon
    case 'arrose': grains(x, SR, r, 0, 0.45, 90, 2500, 6000, 2, 0.004, 0.35); S(0, 0.08, 0.15, 3200, 0.2); v = 0.02; break;   // filet d'eau qui tombe
    case 'elan': S(0, 0.07, 0.05, e(900, 1200), 0.6); v = 0.022; break;   // outil qui fend l'air
    case 'miel': R(0, 230, 0.05, 0.4); R(0.12, 180, 0.07, 0.4, 140); for (let q = 0; q < 3; q++) bulle(x, SR, 0.18 + q * 0.07, e(260, 340), 0.03, 0.2); S(0, 0.2, 0.15, 210, 0.15); v = 0.032; break;   // pot qu'on remplit, bourdon doux
    case 'chute': for (const t of [0, e(0.09, 0.14), e(0.2, 0.28)]) { R(t, e(110, 150), 0.035, 0.5, 80); S(t, 0.003, 0.03, 900, 0.3); } v = 0.04; break;   // fruits qui tombent dans l'herbe
    case 'envol': S(0, 0.25, 0.2, 700, 0.3); for (let q = 0; q < 10; q++) R(0.05 + q * 0.04, 95, 0.02, 0.15); v = 0.03; break;   // hélice qui démarre
    case 'fete': for (const [t, f] of [[0, 784], [0.09, 988], [0.18, 1175], [0.3, 1568]]) { R(t, f, 0.12, 0.35); R(t, f * 2, 0.05, 0.1); } v = 0.03; break;   // carillon de fête
    case 'construit': for (const t of [0, 0.13, 0.26]) R(t, e(260, 300), 0.03, 0.5); R(0.42, 659, 0.12, 0.35); R(0.5, 988, 0.15, 0.35); v = 0.035; break;   // trois coups de marteau et un tintement
    case 'refus': R(0, 330, 0.05, 0.4, 290); R(0.08, 262, 0.07, 0.4); v = 0.02; break;   // petit « non » doux
    case 'vue': S(0, 0.06, 0.06, 1400, 0.5); v = 0.012; break;   // la caméra glisse
    case 'surprise': R(0, 880, 0.03, 0.4, 1320); S(0, 0.004, 0.02, 3000, 0.3); v = 0.022; break;   // petite apparition
    case 'deco': R(0, 523, 0.05, 0.35); R(0.06, 659, 0.06, 0.35); R(0.12, 784, 0.09, 0.35); v = 0.02; break;   // on entre en mode aménagement
    case 'feuillage': grains(x, SR, r, 0, 0.35, 45, 2000, 4800, 2, 0.005, 0.5); S(0, 0.06, 0.09, 2600, 0.2); v = 0.03; break;
  }
  return finir(x, SR, v, 0.4);
}

const ACTES: Record<string, Nom> = { jump: 'saut', wave: 'tissu', raise: 'tissu', pickup: 'prise', pick: 'prise', pocket: 'tissu', showoff: 'tissu', climb: 'grimpe', vault: 'saut', shake: 'feuillage',
  // 23/12 : gestes d'outils joués seulement si le jeu n'a pas déjà mis un son (siMuet)
  dig: 'pelle', chop: 'elan', swing: 'elan', water: 'arrose', cast: 'elan', shoot: 'elan', recoil: 'recu', dive: 'plouf', fish: 'elan', ladderPush: 'prise', ladderPull: 'prise' };
/** gestes des habitants qu'on entend s'ils sont près de la joueuse */
const ACTES_HAB: Record<string, Nom> = { water: 'arrose', dig: 'pelle', swing: 'elan', cast: 'elan', fish: 'elan', chop: 'elan' };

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
  siMuet(n: Nom, ms: number) { const t0 = performance.now(); setTimeout(() => { if ((this.g.sfx.dernier ?? 0) < t0 - 60 && (this.derniers.ouvrir ?? 0) < t0 && (this.derniers.fermer ?? 0) < t0) this.jouer(n); }, ms); }

  private suivi: any = null; private enveloppe = false;
  /** actions du jeu qui ne faisaient aucun bruit : on les écoute sans les changer (23/12) */
  private envelopper() {
    this.enveloppe = true; const g = this.g;
    const apres = (nom: string, son: Nom, ms = 30, quand?: (r: any, args: any[]) => boolean) => { const f = g[nom]; if (typeof f !== 'function') return;
      g[nom] = (...args: any[]) => { const r = f.apply(g, args); try { if (!quand || quand(r, args)) this.siMuet(son, ms); } catch { /* */ } return r; }; };
    apres('useHive', 'miel', 250);
    apres('dropFruits', 'chute', 380);
    apres('travel', 'envol', 60);
    apres('onBuilt', 'construit', 60);
    apres('festStart40', 'fete', 60);
    apres('surpriseBug', 'surprise', 30);
    apres('cycleCam', 'vue', 20);
    apres('editRefused', 'refus', 20);
    apres('toggleDeco', 'deco', 40, () => !!g.deco); { const f = g.toggleDeco; g.toggleDeco = (...a: any[]) => { const avant = !!g.deco, r = f.apply(g, a); if (avant && !g.deco) this.siMuet('fermer', 40); return r; }; }
  }

  private regarder() {
    const g = this.g, A = this.avant, ui = g.ui; if (!g.started || !g.player || !ui) return;
    if (!this.enveloppe) this.envelopper();
    // fenêtres : une ouverture et une fermeture, jamais entre deux pages
    const f = ui.panelKind || (ui.wheel && !ui.wheel.classList.contains('hidden') ? 'roue' : ''); if (!!f !== !!A.fenetre && performance.now() - (g.sfx.dernier ?? 0) > 100) this.jouer(f ? 'ouvrir' : 'fermer', 80); A.fenetre = f;
    // gestes de la joueuse (le personnage est recréé quand elle change de tenue)
    if (this.suivi !== g.player) { const P = (this.suivi = g.player), acte = P.act; P.act = (a: string) => { const r = acte.call(P, a), n = ACTES[a]; if (n && P === g.player) { this.siMuet(n, 30); if (n === 'saut') A.saut = performance.now() + (a === 'jump' ? 520 : 0); } return r; }; }
    for (const n of g.npcs ?? []) { const T = n.toy; if (!T || T.__sonHab) continue; T.__sonHab = 1; const acte = T.act; if (typeof acte !== 'function') continue;
      T.act = (a: string) => { const r = acte.call(T, a), nom = ACTES_HAB[a]; if (nom && !g.interior) { const d = Math.hypot((n.pos?.x ?? T.root.position.x) - g.pos.x, (n.pos?.z ?? T.root.position.z) - g.pos.z); if (d < 9) this.jouer(nom, 120, Math.max(0.15, 1 - d / 9) * 0.6); } return r; }; }
    if (A.saut && performance.now() > A.saut) { if (A.saut > 1 && performance.now() - A.saut < 400) this.jouer('recu', 200, 0.8); A.saut = 0; }
    const assis = !!g.seat; if (assis !== A.assis) this.jouer(assis ? 'coussin' : 'debout', 200); A.assis = assis;
    const outil = String(g.toolKey?.() ?? ''); if (outil !== A.outil && A.outil && !g.interior && !g.swimming) this.siMuet('outil', 30); A.outil = outil;
    if (g.swimming && g.player.anim.speed > 0.05) { if (performance.now() > A.nageT) { A.nageT = performance.now() + 900 + Math.random() * 150; this.jouer('brasse', 300); } }
  }
}
