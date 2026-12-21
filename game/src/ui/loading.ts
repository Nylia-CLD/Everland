// Écran de chargement : lagon animé, logo, barre de progression par étapes, astuces qui défilent.
import { backdrop } from './backdrop';
import { icon } from './icons';

const TIPS = [
  'Secoue les arbres : il en tombe parfois des fruits… ou des Poufs !',
  'Le sol qui scintille cache des Poufs : creuse avec la pelle.',
  'À l\'aube et au crépuscule, des créatures rares sortent se promener.',
  'Les ballons cadeaux passent au-dessus de l\'île : vise-les avec le lance-pierre.',
  'Appuie sur F pour ouvrir le menu rapide, Tab pour la roue des outils.',
  'Mme Brindille a des plans de construction pour toi dans sa tente.',
  'Les habitants adorent qu\'on leur parle tous les jours.',
  'Le musée accepte tes poissons, insectes et fossiles.',
];

export class Loader {
  el = document.createElement('div'); private bar!: HTMLElement; private lbl!: HTMLElement; private pct!: HTMLElement; private tipT = 0; private shown = 0; private target = 0; private cap = 0.2; private raf = 0; private tipK = -1;
  constructor(title = 'Petite Île à Deux', sub = 'une île à partager') {
    this.el.className = 'loading ld';
    this.el.innerHTML = `
      <div class="ld-center">
        <div class="ld-coin">${icon('coin', 64)}</div>
        <h1 class="ld-title">${title.replace(/[<>&]/g, '')}</h1>
        <p class="ld-sub">${sub}</p>
        <div class="ld-card">
          <div class="ld-track"><i></i></div>
          <div class="ld-row"><span class="ld-lbl">Préparation…</span><b class="ld-pct">0 %</b></div>
        </div>
      </div>
      <div class="ld-tip"><b>Astuce</b><span></span></div>`;
    document.body.append(this.el); backdrop(this.el);
    this.bar = this.el.querySelector('.ld-track i')!; this.lbl = this.el.querySelector('.ld-lbl')!; this.pct = this.el.querySelector('.ld-pct')!;
    this.nextTip(); this.tipT = window.setInterval(() => this.nextTip(), 4200);
    // la barre suit la vraie progression ; entre deux étapes elle avance un peu toute seule (sans dépasser 97 %)
    // le lissage dépend du temps écoulé : après une étape longue, elle rattrape tout de suite au lieu de traîner
    let last = performance.now();
    const tick = () => {
      const now = performance.now(), dt = Math.min(400, now - last); last = now;
      if (this.target < 0.97) this.target += Math.max(0, this.cap - this.target) * (1 - Math.exp(-dt / 2500));
      this.shown += (this.target - this.shown) * (1 - Math.exp(-dt / 110));
      this.bar.style.width = (this.shown * 100).toFixed(1) + '%'; this.pct.textContent = Math.round(this.shown * 100) + ' %'; this.raf = requestAnimationFrame(tick); };
    tick();
  }
  /** astuce suivante : le texte change sans jamais passer par « invisible » (avant, un blocage du jeu pouvait la laisser cachée) */
  private nextTip() {
    const s = this.el.querySelector<HTMLElement>('.ld-tip span')!;
    let k = Math.floor(Math.random() * TIPS.length); if (TIPS.length > 1 && k === this.tipK) k = (k + 1) % TIPS.length; this.tipK = k;
    s.textContent = TIPS[k]; s.classList.add('in'); s.animate?.([{ opacity: 0.15 }, { opacity: 1 }], { duration: 350 });
  }
  /** p de 0 à 1 */
  set(p: number, label?: string) { this.target = Math.max(this.target, Math.min(1, p)); this.cap = Math.min(0.97, this.target + 0.14); if (label) this.lbl.textContent = label; }
  async done() {
    this.set(1); await new Promise((r) => setTimeout(r, 350));
    this.el.classList.add('out'); clearInterval(this.tipT);
    await new Promise((r) => setTimeout(r, 450)); cancelAnimationFrame(this.raf); this.el.remove();
  }
}
