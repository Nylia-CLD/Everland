// Écran de chargement : barre de progression par étapes, astuces qui défilent.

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

// Scène illustrée (21/12) : ciel, nuages qui passent, mer animée, petite île avec palmier et maison qui fume,
// une mouette sur son poteau qui donne l'astuce. Tout est en SVG + CSS (animations fluides même si le jeu calcule).
const CLOUD = '<svg viewBox="0 0 120 50"><path d="M14 44h88a16 16 0 0 0-6-31 22 22 0 0 0-40-6 18 18 0 0 0-30 10A14 14 0 0 0 14 44z" fill="#fff"/><path d="M14 44h88a16 16 0 0 0 4-8H10a14 14 0 0 0 4 8z" fill="#e3f1f6"/></svg>';
const ISLAND = `<svg class="ld-isle" viewBox="0 0 420 220">
  <ellipse cx="210" cy="176" rx="196" ry="26" fill="#3f9fb7" opacity=".35"/>
  <path d="M28 172c30-26 90-34 182-34s152 8 182 34c-50 14-120 20-182 20S78 186 28 172z" fill="#f3dc9e"/>
  <path d="M40 170c34-18 92-24 170-24s136 6 170 24" stroke="#fff6d6" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M86 150c10-52 60-86 124-86s112 30 128 86c-60 10-190 10-252 0z" fill="#86c062"/>
  <path d="M96 150c14-40 56-70 114-70 50 0 92 24 114 70" fill="#9ccf72"/>
  <g class="ld-tree"><circle cx="122" cy="118" r="20" fill="#5e9e45"/><circle cx="136" cy="106" r="17" fill="#6fb052"/><rect x="124" y="122" width="7" height="22" rx="3" fill="#8a5a36"/></g>
  <g class="ld-tree" style="animation-delay:-.8s"><circle cx="300" cy="122" r="16" fill="#5e9e45"/><circle cx="312" cy="112" r="13" fill="#6fb052"/><rect x="301" y="124" width="6" height="18" rx="3" fill="#8a5a36"/></g>
  <g><rect x="178" y="98" width="62" height="46" rx="4" fill="#fbeed3" stroke="#a8805a" stroke-width="3"/><path d="M168 102l41-34 41 34z" fill="#e0775c" stroke="#a9513c" stroke-width="3" stroke-linejoin="round"/>
   <rect x="226" y="70" width="10" height="20" fill="#c9705a" stroke="#8a4a38" stroke-width="2.5"/><rect x="202" y="116" width="15" height="28" rx="7" fill="#a8805a"/><rect x="185" y="110" width="12" height="12" rx="2" fill="#8fd0e0" stroke="#a8805a" stroke-width="2.5"/><rect x="222" y="110" width="12" height="12" rx="2" fill="#8fd0e0" stroke="#a8805a" stroke-width="2.5"/></g>
  <g class="ld-smoke"><circle cx="231" cy="62" r="6" fill="#fff"/><circle cx="236" cy="50" r="8" fill="#fff" opacity=".8"/><circle cx="231" cy="36" r="10" fill="#fff" opacity=".55"/></g>
  <g class="ld-palm"><path d="M338 150c4-30 2-58-10-82" stroke="#9b6b3f" stroke-width="7" fill="none" stroke-linecap="round"/>
   <path d="M328 68c-20-6-38 2-46 14 16-6 30-6 46-14zM328 68c-6-18-24-24-38-22 12 6 26 12 38 22zM328 68c12-16 32-18 44-10-14 0-30 4-44 10zM328 68c20 0 34 12 36 26-10-12-24-20-36-26z" fill="#5fa846" stroke="#3f7f30" stroke-width="2.5" stroke-linejoin="round"/>
   <circle cx="326" cy="74" r="5" fill="#8a5a36"/><circle cx="333" cy="76" r="5" fill="#7a4e2e"/></g>
</svg>`;
const GULL = `<svg class="ld-gull" viewBox="0 0 80 120"><rect x="34" y="66" width="12" height="54" rx="4" fill="#a8805a" stroke="#7d5a3a" stroke-width="3"/><path d="M34 80h12M34 96h12" stroke="#7d5a3a" stroke-width="2"/>
  <g class="ld-gull-b"><ellipse cx="40" cy="52" rx="18" ry="14" fill="#fff" stroke="#5a4634" stroke-width="3"/><circle cx="50" cy="36" r="10" fill="#fff" stroke="#5a4634" stroke-width="3"/>
  <path d="M58 36l12 3-12 3z" fill="#f2b04a" stroke="#c9842a" stroke-width="2" stroke-linejoin="round"/><circle cx="52" cy="34" r="2.2" fill="#3a2a1c"/>
  <path d="M24 48c6 10 18 14 30 10" fill="#cfd8dc" stroke="#5a4634" stroke-width="3" stroke-linecap="round"/><path d="M36 64l-2 4M44 64l2 4" stroke="#f2b04a" stroke-width="3" stroke-linecap="round"/></g></svg>`;

export class Loader {
  el = document.createElement('div'); private bar!: HTMLElement; private lbl!: HTMLElement; private pct!: HTMLElement; private tipT = 0; private shown = 0; private target = 0; private cap = 0.2; private raf = 0; private tipK = -1;
  constructor(title = 'Petite Île à Deux', sub = 'une île à partager') {
    this.el.className = 'loading ld ld2';
    const clouds = [[8, 9, 150, 0], [62, 15, 110, -14], [34, 4, 90, -28], [82, 6, 130, -40]].map(([x, y, w, d]) => `<i class="ld-cloud" style="left:${x}%;top:${y}%;width:${w}px;animation-delay:${d}s">${CLOUD}</i>`).join('');
    this.el.innerHTML = `
      <div class="ld-sky">${clouds}<i class="ld-sun"></i></div>
      <div class="ld-sea"><i class="w1"></i><i class="w2"></i><i class="w3"></i></div>
      <svg class="ld-islet" viewBox="0 0 160 60"><path d="M6 50c18-12 46-16 74-16s56 4 74 16c-24 6-50 8-74 8s-50-2-74-8z" fill="#f3dc9e"/><path d="M34 44c6-20 26-30 46-30s40 10 46 30c-28 4-64 4-92 0z" fill="#8cc66a"/><circle cx="66" cy="30" r="9" fill="#6aae4e"/><circle cx="92" cy="28" r="7" fill="#79b95a"/></svg>
      <i class="ld-bird b1"><svg viewBox="0 0 28 10"><path d="M1 8 Q7 1 14 7 Q21 1 27 8" fill="none" stroke="#4a5a66" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></i><i class="ld-bird b2"><svg viewBox="0 0 28 10"><path d="M1 8 Q7 1 14 7 Q21 1 27 8" fill="none" stroke="#4a5a66" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></i><i class="ld-bird b3"><svg viewBox="0 0 28 10"><path d="M1 8 Q7 1 14 7 Q21 1 27 8" fill="none" stroke="#4a5a66" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></i>
      ${ISLAND}
      <div class="ld-head"><h1 class="ld-title iv-t">${title.replace(/[<>&]/g, '')}</h1><span class="ld-sub iv-t">${sub.replace(/[<>&]/g, '')}</span></div>
      <div class="ld-prog"><div class="ld-row"><span class="ld-lbl">Préparation…</span><b class="ld-pct iv-t">0 %</b></div><div class="ld-track"><i></i></div></div>
      <div class="ld-tipbox">${GULL}<div class="ld-tip"><b>Astuce</b><span></span></div></div>`;
    document.body.append(this.el);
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
  /** même écran, nouveau titre : on enchaîne « chargement du jeu » puis « on rejoint ton île » sans repartir de 0 % */
  retitle(title: string, sub: string) { const t = this.el.querySelector('.ld-title'), u = this.el.querySelector('.ld-sub'); if (t) t.textContent = title; if (u) u.textContent = sub; }
  /** p de 0 à 1 */
  set(p: number, label?: string) { this.target = Math.max(this.target, Math.min(1, p)); this.cap = Math.min(0.97, this.target + 0.14); if (label) this.lbl.textContent = label; }
  async done() {
    this.set(1); await new Promise((r) => setTimeout(r, 350));
    this.el.classList.add('out'); clearInterval(this.tipT);
    await new Promise((r) => setTimeout(r, 450)); cancelAnimationFrame(this.raf); this.el.remove();
  }
}
