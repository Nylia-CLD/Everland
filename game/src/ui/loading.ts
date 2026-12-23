// Écran de chargement (refait le 23/12) : la vraie île en 3D vue de la mer, selon la saison, et l'hydravion qui avance avec la barre.
// La page (index.html) l'affiche avant que le jeu soit lu ; ici on le reprend et on le pilote. Style : chargement.css.
import './chargement.css';

const TIPS = [
  'Secoue les arbres : il en tombe parfois des fruits… ou des Poufs !',
  'Le sol qui scintille cache des Poufs : creuse avec la pelle.',
  'À l\'aube et au crépuscule, des créatures rares sortent se promener.',
  'Les ballons cadeaux passent au-dessus de l\'île : vise-les avec le lance-pierre.',
  ('ontouchstart' in window || navigator.maxTouchPoints > 0) ? 'Le bouton Outils, en bas à droite, ouvre la roue des outils.' : 'Appuie sur F pour ouvrir le menu rapide, Tab pour la roue des outils.',
  'Mme Brindille a des plans de construction pour toi dans sa tente.',
  'Les habitants adorent qu\'on leur parle tous les jours.',
  'Le musée accepte tes poissons, insectes et fossiles.',
];
const image = () => new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 1500); });   // 1,5 s au plus : un onglet caché ne dessine pas

/** l'écran écrit dans index.html, gardé pour pouvoir le remontrer après le choix de l'île */
let modele = '';

export class Loader {
  el: HTMLElement; private bar: HTMLElement; private avion: HTMLElement; private lbl: HTMLElement; private astuce: HTMLElement; private tipT = 0; private tipK = -1; private target = 0; private anims: Animation[] = [];
  /** où en est la barre à l'instant t (0 à 1) ; au départ, celle lancée par index.html : 0 à 8 % en 6 s */
  private ou = (_t: number) => 0;
  constructor(polices: Promise<unknown> = Promise.resolve()) {
    const la = document.getElementById('chargement');
    if (la) { const t0 = (window as any).__CHARGEMENT_T0 ?? 0; this.ou = (t) => 0.08 * Math.min(1, (t - t0) / 6000); this.el = la; modele ||= la.outerHTML; } else { const t = document.createElement('template'); t.innerHTML = modele; this.el = t.content.firstElementChild as HTMLElement; document.body.append(this.el); }
    const q = (s: string) => this.el.querySelector<HTMLElement>(s)!;
    this.bar = q('.ev-barre i'); this.avion = q('.ev-avion'); this.lbl = q('.ev-etape'); this.astuce = q('.ev-astuce');
    // les textes n'apparaissent qu'avec la bonne police (sinon ils changent d'allure sous les yeux)
    const pret = () => this.el.classList.add('pret'); polices.then(pret, pret); setTimeout(pret, 2500);
    this.nextTip(); this.tipT = window.setInterval(() => this.nextTip(), 5000);
  }
  /** astuce suivante : le texte ne passe jamais par « invisible » (un blocage du jeu pouvait la laisser cachée) */
  private nextTip() {
    let k = Math.floor(Math.random() * TIPS.length); if (k === this.tipK) k = (k + 1) % TIPS.length; this.tipK = k;
    this.astuce.textContent = TIPS[k]; this.astuce.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 400 });
  }
  /** l'île vers laquelle on part */
  cap(ile: string) { this.el.querySelector('.ev-cap')!.textContent = 'Cap sur ' + ile; }
  /**
   * p de 0 à 1. La barre rejoint p, puis continue de glisser doucement vers la suite sans l'atteindre.
   * L'animation est confiée d'un coup au navigateur : elle continue même pendant que le jeu calcule sans rendre la main.
   */
  set(p: number, label?: string) {
    if (label) this.lbl.textContent = label;
    p = Math.min(1, p); if (p <= this.target) return; this.target = p;
    // position calculée à l'heure réelle : la lire dans la page donnerait celle d'avant le dernier blocage, et la barre reculerait
    const x = this.ou(performance.now()), a = Math.max(x, p), z = p >= 1 ? 1 : Math.max(a, p > 0.85 ? 0.985 : p + 0.13), debut = performance.now();
    this.ou = (t) => { const s = t - debut; return x + (a - x) * (1 - Math.exp(-s / (p >= 1 ? 80 : 350))) + (z - a) * (1 - Math.exp(-s / 7000)); };
    const T = p >= 1 ? 400 : 30000, N = p >= 1 ? 12 : 60, temps = Array.from({ length: N + 1 }, (_, i) => (i / N) ** 2.5);   // points serrés au début, où ça bouge le plus
    const joue = (el: HTMLElement, d: number) => el.animate(temps.map((k) => ({ offset: k, transform: `translateX(${((this.ou(debut + k * T) - d) * 100).toFixed(2)}%)` })), { duration: T, fill: 'forwards' });
    const old = this.anims.length ? this.anims : [...this.bar.getAnimations(), ...this.avion.getAnimations()];
    this.anims = [joue(this.bar, 1), joue(this.avion, 0)]; old.forEach((n) => n.cancel());
  }
  async done() {
    this.set(1); await new Promise((r) => setTimeout(r, 380));
    for (let i = 0; i < 3; i++) await image();   // les premières images du jeu, les plus lourdes, se font encore dessous
    this.el.classList.add('out'); clearInterval(this.tipT);
    await new Promise((r) => setTimeout(r, 620)); this.el.remove();
  }
}
