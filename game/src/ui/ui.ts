import * as THREE from 'three';
import { paintIsland, paintCurrent, pin } from './mapart';
import { backdrop } from './backdrop';
import type { Game } from '../game/game';
import { PORTRAITS } from './portraits';
import { Toy, Mood } from '../actors/toy';
import { TOOL_SKINS } from '../actors/toy';
import { OBJECTS } from '../world/deco';
import { WALLPAPERS, FLOORINGS } from '../world/interior';
import { CURTAIN_CHOICES } from '../world/cosy';
import { vignette } from '../world/matieres';
import { ACCS, ITEMS, TOOLS, itemDef, FISH, BUGS, seasonOf, SEASON_LABEL, UPGRADES, VILLAGERS, PLAYABLE, SPECIES_BY_ID, THEMES, Theme, OUTFITS, PATTERNS, MUSEUM_IDS, rarity, hourOk, hoursLabel } from '../core/data';
import { W, H, cell, level, idx, toCell, islandSig } from '../world/map';
import { PATHS } from '../world/props';
import { icon, TOOL_ICON } from './icons';
import { gameTime, fmtHour, PHASE_LABEL } from '../core/clock';
import { thumb, fillThumbs, lookThumb } from './thumbs';
import { RECIPES } from '../world/craft';
import './style.css';
import './theme-ile.css';
import './theme-clair.css';
import { appAmis } from './amis';
import { ileIcon, appIcon, appColor, upIcon, setIcon, pathIcon } from './iconsIle';
// AUCUN emoji dans l'interface (demande de la créatrice, 21/12) : on les retire de tout texte affiché
// (alertes, indices, dialogues, choix), où qu'ils soient dans la phrase.
const stripEmoji = (t: string) => t.replace(/[\u2600-\u2664\u2666-\u26FF\u2700-\u27BF\u2B50\u{1F000}-\u{1FAFF}\uFE0F\u200D]\s?/gu, '');
const noEmoji = (t: string) => t.replace(/[\u2600-\u26FF\u2700-\u27BF\u2B50\u2B06\u2934\u2935\u{1F000}-\u{1FAFF}\uFE0F\u200D]/gu, '').replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').replace(/\s+([!?.,:;)»])/g, (m, c) => (c === '!' || c === '?' || c === ':' || c === ';' || c === '»' ? ' ' + c : c)).trim();
import { objectifsHtml, claimStamp } from './objectifs';
import { MiniMap } from './minimap';
import { exporterPartie, importerPartie, lireFichier, copiesDeSecours, type Partie } from '../core/partie';
const estTest = () => !!(window as any).__ileRawGet;

const esc = (s: string) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const h = (tag: string, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const money = (n: number) => n.toLocaleString('fr-FR');
const useLabel = (id: string) => { const d = itemDef(id); return d.kind === 'plan' ? 'Utiliser' : d.kind === 'furniture' ? 'Poser' : d.plant ? 'Planter' : d.kind === 'food' ? 'Manger' : id === 'cadeau' ? 'Ouvrir' : ''; };
const SEASON_ICON: Record<string, string> = { printemps: 'flower', ete: 'sun', automne: 'leaf', hiver: 'snow' };
const COLORS = [0x78bef0, 0xf0705f, 0xffd060, 0x8ad08a, 0xc8a0f0, 0xff9ab8, 0xffffff, 0x4a5a8a, 0x3a3a46, 0xf0a050];
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

export interface Card { html: string; on?: () => void; cls?: string }

export class UI {
  minimap = new MiniMap();
  root = h('div', 'ui'); hud = h('div', 'hud'); clock = h('div', 'clock'); hintEl = h('div', 'hint hidden'); toasts = h('div', 'toasts');
  dock = h('div', 'dock'); panel = h('div', 'win hidden'); veil = h('div', 'veil hidden'); dialog = h('div', 'dialog hidden'); labels = h('div', 'labels');
  wheel = h('div', 'wheel hidden');
  bar = this.dock; // compatibilité
  dialogOpen = false; talkingTo: Toy | null = null; private queue: { name: string; text: string; toy: Toy | null; mood: Mood; choices?: [string, () => void][] }[] = [];
  private typing = 0; private fullText = ''; private selfBub: HTMLElement | null = null; private selfT = 0; panelKind = ''; private selInv = -1;
  private page = 0; private pageCount = 1; rerender: (() => void) | null = null; private choiceSel = 0;

  constructor(public g: Game) {
    document.getElementById('app')!.append(this.root);
    this.root.append(this.labels, this.hud, this.minimap.el, this.clock, this.toasts, this.hintEl, this.dock, this.veil, this.panel, this.dialog, this.wheel);
    this.dialog.addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('button')) this.advance(); });
    this.veil.onclick = () => this.closeAll();
    setInterval(() => this.updateClock(), 2000); this.updateClock();
    this.buildDock(); if ('ontouchstart' in window || navigator.maxTouchPoints > 0) this.buildJoystick();
    addEventListener('keydown', (e) => {
      if (this.dialogOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { const bs = this.dialog.querySelectorAll<HTMLElement>('.choices button'); if (bs.length) { e.preventDefault(); this.choiceSel = (this.choiceSel + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length; bs.forEach((b, i) => b.classList.toggle('sel', i === this.choiceSel)); bs[this.choiceSel]?.scrollIntoView({ block: 'nearest' }); } }
      if (this.panelKind && this.pageCount > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); this.turn(e.key === 'ArrowRight' ? 1 : -1); }
    });
    addEventListener('resize', () => this.rerender?.());
  }
  blocking() { return this.dialogOpen || !!this.panelKind || !this.wheel.classList.contains('hidden'); }

  // ---------- HUD ----------
  updateClock() {
    const d = new Date(); const se = seasonOf(d); const gt = gameTime();
    const days = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.']; const months = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    const ph = gt.phase === 'nuit' ? 'moon' : gt.phase === 'jour' ? 'sun' : 'sunset';
    const html = `<div class="ck-ic ${gt.phase}">${icon(ph, 30)}</div><div class="ck-txt"><div class="time">${fmtHour(gt.h)}</div><div class="date">${days[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]} · ${icon(SEASON_ICON[se], 15)} ${SEASON_LABEL[se]}</div><div class="phase">${PHASE_LABEL[gt.phase]}</div></div>`;
    if (html !== this.clockHtml) { this.clockHtml = html; this.clock.innerHTML = html; }
  }
  private clockHtml = ''; private idleT = 0; private moneyT = 0; private lastMoney = -1; private hudLast = 0;
  /** appelé à chaque image : l'horloge n'apparaît que quand on ne bouge plus, l'argent seulement quand il sert */
  topBtn!: HTMLElement;
  rotBtn!: HTMLElement; annulBtn!: HTMLElement;   // lot 35 : tourner la rampe / le pont (téléphone, sans touche R)
  setTopView(on: boolean) { this.topBtn.classList.toggle('on', on); this.topBtn.querySelector('span')!.textContent = on ? 'Vue normale' : 'Vue de dessus'; }
  tickHud(dt: number, moving: boolean) {
    // minuteries de l'interface en temps réel (le dt du jeu est plafonné quand les images ralentissent : la bulle Objectif et les Poufs restaient affichés bien trop longtemps)
    { const now = performance.now(); dt = Math.min(3, Math.max(0, (now - (this.hudLast || now)) / 1000)); this.hudLast = now; }
    { const g: any = this.g; const show = !!(g.placing || g.deco) && !g.interior && !this.blocking(); this.topBtn.classList.toggle('hidden', !show); this.annulBtn.classList.toggle('hidden', !((g.placing || g.carry || g.deco) && !this.blocking() && this.root.classList.contains('tactile'))); this.rotBtn.classList.toggle('hidden', !(((g.placing?.kind === 'plan35' && !g.placing.wait35 && !g.interior) || (g.carry && g.carry.type !== 'bld')) && !this.blocking())); }
    this.idleT = moving || this.blocking() ? 0 : this.idleT + dt;
    const showClock = this.idleT > 1.4 || (!!(this.g.settings as any).clockAlways && !this.blocking());
    this.clock.classList.toggle('show', showClock);
    // petite carte : même règle que l'heure (seulement dehors, sur l'île)
    this.minimap.el.classList.toggle('show', showClock);
    if (showClock) this.minimap.draw(this.g, performance.now());
    this.root.classList.toggle('mm-on', showClock && !this.minimap.el.classList.contains('off')); this.root.classList.toggle('clk-on', showClock);
    // 9.1 : objectif du moment — visible à l'arrêt (comme l'heure), et 7 s quand il change
    { const g: any = this.g, goal = !this.blocking() && !g.placing && !g.deco ? g.goal38?.() : null, txt = goal?.text ?? '';
      if (!this.goalEl) { this.goalEl = h('div', 'goal38', '<small>Objectif</small><b></b>'); this.root.append(this.goalEl); }
      if (txt && txt !== this.goalTxt) { const first = !this.goalTxt; this.goalTxt = txt; this.goalEl.querySelector('b')!.textContent = txt; if (!first) { this.goalT = 7; this.goalEl.classList.remove('new'); void this.goalEl.offsetWidth; this.goalEl.classList.add('new'); this.g.sfx.play('blip'); } }
      this.goalT = Math.max(0, this.goalT - dt);
      this.goalEl.classList.toggle('show', !!txt && (this.idleT > 4 || this.goalT > 0) && !(g.settings as any)?.hideGoal); }
    // 9.5 : petit rappel du repas en cours (effet et minutes restantes)
    { const g: any = this.g, b = g.save?.buff40, left = b ? Math.ceil((b.until - Date.now()) / 60000) : 0, k = left > 0 ? g.buff40?.() : '';
      if (!this.buffEl) { this.buffEl = h('div', 'buff40'); this.root.append(this.buffEl); }
      const t = k ? `${({ vitesse: 'Course rapide', peche: 'Pêche facile', chance: 'Chance' } as any)[k]} · ${left} min` : '';
      if (t !== this.buffEl.textContent) this.buffEl.textContent = t;
      this.buffEl.classList.toggle('show', !!t && !this.blocking()); this.buffEl.classList.toggle('low', this.goalEl!.classList.contains('show')); }
    const s = this.g.save; if (!s) return;
    if (this.lastMoney >= 0 && s.money !== this.lastMoney) { this.moneyT = 3.2; const b = this.hud.querySelector('.moneybadge'); b?.classList.remove('bump'); void (b as HTMLElement)?.offsetWidth; b?.classList.add('bump'); }
    this.lastMoney = s.money; this.moneyT = Math.max(0, this.moneyT - dt);
    const need = this.moneyT > 0 || ['sell', 'shop', 'upgrades', 'seeds', 'accs'].includes(this.panelKind) || this.moneyHold || (this.g as any).interiorBld?.kind === 'boutique' || !!(this.g.settings as any).moneyAlways || (this.dialogOpen && /Poufs|Acheter|Vendre|Payer|prix/i.test(this.fullText + (this.dialog.querySelector('.choices')?.textContent ?? '')));
    this.hud.classList.toggle('show-money', need);
  }
  moneyHold = false; goalEl: HTMLElement | null = null; buffEl: HTMLElement | null = null; goalTxt = ''; goalT = 0;
  private hudHtml = '';
  toggleMenu(on?: boolean) { this.root.classList.toggle('menu-open', on ?? !this.root.classList.contains('menu-open')); }
  refresh() {
    const s = this.g.save; if (!s) return;
    const n = this.g.remotes.size; const mode = this.g.placing ? 'Construction' : this.g.deco ? 'Aménagement' : '';
    const hh = `<div class="moneybadge">${icon('coin', 30)}<b>${money(s.money)}</b><span>Poufs</span></div>${n ? `<div class="net on">${icon('heart', 14)} ${[...this.g.remotes.values()].map((r) => esc(r.name)).join(', ')}</div>` : ''}`;
    if (hh !== this.hudHtml) { this.hudHtml = hh; this.hud.innerHTML = hh; }
    let mb = this.root.querySelector<HTMLElement>('.modebar'); if (!mb) { mb = h('button', 'modebar'); mb.onclick = () => (this.g.placing ? this.g.cancelPlacing() : this.g.toggleDeco()); this.root.append(mb); }
    mb.classList.toggle('hidden', !mode); if (mode) mb.innerHTML = `<i>${icon(this.g.placing ? 'path' : 'hammer', 20)}</i><b>${mode}</b><span>Terminer ${icon('check', 18)}</span>`;
    const cur = this.curBtn; if (cur) { const html = `<i class="db-ic">${icon(TOOL_ICON[s.tool] ?? 'hand', 40)}</i><span class="cur-l">Outils</span><kbd>Tab</kbd>`; if (cur.innerHTML !== html) cur.innerHTML = html; cur.classList.toggle('on', s.tool !== 'none'); cur.title = 'Roue des outils (Tab)'; }
    this.dock.querySelector('.c-deco')?.classList.toggle('on', !!this.g.deco);
    if (this.panelKind === 'inv' || this.panelKind === 'sell') this.rerender?.();
  }
  buildDock() {
    this.dock.innerHTML = '';
    const mk = (cls: string, ic: string, key: string, label: string, fn: () => void) => { const APPK: Record<string, string> = { 'c-bag': 'sac', 'c-phone': 'telephone', 'c-prof': 'garde', 'c-friends': 'amis', 'c-deco': 'amenager', 'c-menu': 'reglages' }; const ak = APPK[cls]; const b = h('button', 'db ' + cls, `<i class="db-ic"${ak ? ` style="--ac:${appColor(ak)}"` : ''}>${ak ? appIcon(ak, 40) : icon(ic, 30)}</i><span class="db-l">${label}</span>${key ? `<kbd>${key}</kbd>` : ''}`); b.title = label + (key ? ` (${key})` : ''); b.onclick = () => { fn(); }; return b; };
    const grid = h('div', 'db-grid');
    // gros bouton rond du téléphone en haut à gauche
    this.dock.insertAdjacentHTML('beforebegin', `<button aria-label="Téléphone (T)" class="tel22" style="position:fixed;left:18px;top:17px;width:62px;height:62px;border:4px solid #fff;border-radius:22px;background:${appColor('telephone')};color:white;box-shadow:0 4px 14px rgba(30,25,15,.25);cursor:pointer;pointer-events:auto;display:grid;place-items:center">${appIcon('telephone', 42)}<b style="position:absolute;right:-6px;bottom:-4px;padding:2px 6px;border-radius:9px;color:#68472a;background:#fff2d6">T</b></button>`);
    (this.dock.previousElementSibling as HTMLElement).onclick = () => this.togglePhone();
    this.dock.append(grid);
    grid.append(
      mk('c-bag', 'bag', 'I', 'Sac', () => this.toggleInventory()),
      mk('c-phone', 'phone', 'T', 'Téléphone', () => this.togglePhone()),
      mk('c-prof', 'person', '', 'Profil', () => { this.togglePhone(); this.openPhoneApp('garde'); }),
      mk('c-friends', 'heart', '', 'Amis', () => { this.togglePhone(); this.openPhoneApp('amis'); }),
      mk('c-deco', 'hammer', 'M', 'Décorer', () => { this.closeAll(); this.g.toggleDeco(); }),
      mk('c-menu', 'gear', 'Échap', 'Menu', () => this.togglePause()),
    );
    const cur = h('button', 'db cur', ''); cur.onclick = () => this.toggleWheel(); this.root.append(cur); this.curBtn = cur;
    const tip = h('button', 'menutip', `<kbd>F</kbd> menu`); tip.onclick = () => this.toggleMenu(); this.root.append(tip);
    this.topBtn = h('button', 'topbtn hidden', `${icon('map', 30)}<span>Vue de dessus</span><kbd>G</kbd>`); this.topBtn.onclick = () => (this.g as any).toggleTopView(); this.root.append(this.topBtn);
    // 10.7 : au doigt, pas de touche Échap pour annuler une pose ou un déplacement
    this.annulBtn = h('button', 'topbtn annulbtn hidden', `${icon('close', 28)}<span>Annuler</span>`); this.annulBtn.onclick = () => { const g: any = this.g; if (g.placing) g.cancelPlacing(); else if (g.carry) g.cancelCarry36?.(); else if (g.deco) g.toggleDeco(); }; this.root.append(this.annulBtn);
    this.rotBtn = h('button', 'topbtn rotbtn hidden', `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg><span>Tourner</span><kbd>R</kbd>`);
    this.rotBtn.onclick = (e) => { e.stopPropagation(); const g: any = this.g; g.carry ? g.rotCarry36?.() : g.rotPlan35?.(); };
    this.rotBtn.oncontextmenu = (e) => { e.preventDefault(); const g: any = this.g; g.carry ? g.rotCarry36?.(true) : g.rotPlan35?.(true); };
    this.root.append(this.rotBtn);
  }
  curBtn: HTMLElement | null = null;
  buildJoystick() {
    const pad = h('div', 'joy'), knob = h('div', 'knob'); pad.append(knob); this.root.append(pad);
    // 10.7 (22/12) : au doigt, A se comporte comme Espace : appui = action (ou viser avec le lance-pierre), relâché = tirer
    this.root.classList.add('tactile');
    const act = h('button', 'actbtn', 'A'); act.setAttribute('aria-label', 'Action');
    act.addEventListener('pointerdown', (e) => { e.preventDefault(); const g: any = this.g; if (this.dialogOpen) this.advance(); else if (g.slingReady?.()) g.startAim(); else g.action(); });
    const relache = () => { const g: any = this.g; if (g.aim) g.releaseAim(); };
    act.addEventListener('pointerup', relache); act.addEventListener('pointercancel', relache); act.addEventListener('contextmenu', (e) => e.preventDefault());
    this.root.append(act);
    // bouton « Vue » : la touche V (change de vue dehors, fait le tour de la pièce dedans)
    const vue = h('button', 'vuebtn', `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span>Vue</span>`);
    vue.setAttribute('aria-label', 'Changer de vue'); vue.onclick = (e) => { e.stopPropagation(); (this.g as any).cycleCam(); }; this.root.append(vue);
    let id = -1, cx = 0, cy = 0;
    pad.addEventListener('pointerdown', (e) => { id = e.pointerId; pad.setPointerCapture(id); const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; this.g.joy.on = true; });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; let dx = (e.clientX - cx) / 50, dy = (e.clientY - cy) / 50; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } this.g.joy.x = dx; this.g.joy.y = dy; knob.style.transform = `translate(${dx * 40}px,${dy * 40}px)`; });
    const end = () => { id = -1; this.g.joy.on = false; this.g.joy.x = this.g.joy.y = 0; knob.style.transform = ''; };
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  }
  setHint(t: string) {
    if (this.g.settings && !this.g.settings.hints && !t.startsWith('✋') && !t.startsWith('✅')) t = '';   // par défaut : aucune bulle « Espace : … » à l'approche des objets
    t = noEmoji(String(t ?? '')); const m = t.match(/^Espace\s*:?\s*(.*)$/i);
    this.hintEl.innerHTML = m ? `<kbd>Espace</kbd>${esc(m[1])}` : esc(t); this.hintEl.classList.toggle('hidden', !t);
  }
  toast(t: string, big = false) {
    // alertes discrètes : sans émoji décoratif au début, jamais en « grosse » alerte (21/12)
    t = noEmoji(String(t ?? ''));
    // au doigt, pas de clavier : les touches citées deviennent les boutons de l'écran (23/12)
    if (this.root.classList.contains('tactile')) t = t.replace(/\bavec Espace\b/g, 'avec le bouton A').replace(/\bEspace\b/g, 'Bouton A').replace(/\bÉchap\b/g, 'Annuler');
    const e = h('div', 'toast'); e.textContent = t; this.toasts.append(e);
    setTimeout(() => e.classList.add('out'), big ? 2800 : 2100); setTimeout(() => e.remove(), big ? 3200 : 2500);
    while (this.toasts.children.length > 3) this.toasts.firstChild!.remove();
  }
  /** écran noir ; si « cb » rend une promesse (pièce en préparation), le noir reste jusqu'à ce qu'elle soit prête */
  fade(cb: () => void | Promise<void>, text = '', vol = false) {
    const f = h('div', vol ? 'fade vol' : 'fade');
    // (22/12, 7.5) vol en avion : ciel, nuages qui défilent et petit avion dessiné qui traverse l'écran (pas d'emoji)
    const plane = `<svg class="avion" viewBox="0 0 120 60" width="180" height="90"><path d="M8 34 Q20 26 60 26 L96 26 Q112 26 114 32 Q112 38 96 38 L60 38 Q20 38 8 34Z" fill="#fbf6ec" stroke="#6a8aa8" stroke-width="2"/><path d="M52 27 L72 6 L80 6 L70 27Z" fill="#f07f72"/><path d="M52 37 L72 56 L80 56 L70 37Z" fill="#f07f72"/><path d="M12 33 L4 18 L12 18 L22 28Z" fill="#78bef0"/><circle cx="80" cy="31" r="2.5" fill="#6a8aa8"/><circle cx="88" cy="31" r="2.5" fill="#6a8aa8"/><circle cx="96" cy="31" r="2.5" fill="#6a8aa8"/><path d="M104 28 Q110 29 111 32 L104 32Z" fill="#9ac8e8"/></svg>`;
    const clouds = vol ? '<i class="nu n1"></i><i class="nu n2"></i><i class="nu n3"></i>' : '';
    if (text || vol) f.innerHTML = clouds + (vol ? plane : '') + (text ? `<b>${esc(noEmoji(text))}</b>` : '');
    document.body.append(f);
    requestAnimationFrame(() => f.classList.add('on'));
    setTimeout(async () => { let pret: any; try { pret = cb(); } catch (e) { console.error(e); } if (pret?.then) await pret.catch(() => {}); if (vol) requestAnimationFrame(() => f.classList.add('go')); setTimeout(() => { f.classList.remove('on'); setTimeout(() => f.remove(), 450); }, vol ? 2400 : text ? 900 : 120); }, 420);
  }
  loadingProgress(f: number) { const b = document.querySelector<HTMLElement>('.loading .bar i'); if (b) b.style.width = Math.round(f * 100) + '%'; }

  // ---------- étiquettes ----------
  makeLabel(name: string) { const e = h('div', 'nametag'); e.textContent = name; this.labels.append(e); return e; }
  makeBubble(text: string) { const e = h('div', 'bubble'); e.textContent = text; this.labels.append(e); return e; }
  selfBubble(text: string) { this.selfBub?.remove(); this.selfBub = this.makeBubble(text); this.selfT = 5; }
  tickSelf(p: THREE.Vector3, cam: THREE.Camera, dt: number) { if (this.selfBub) { this.selfT -= dt; this.placeLabel(this.selfBub, p, 1.75, cam); if (this.selfT <= 0) { this.selfBub.remove(); this.selfBub = null; } } }
  placeLabel(e: HTMLElement, p: THREE.Vector3, up: number, cam: THREE.Camera) {
    const v = new THREE.Vector3(p.x, p.y + up, p.z).project(cam);
    if (v.z > 1) { e.style.display = 'none'; return; } e.style.display = '';
    e.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px)`;
  }

  // ---------- dialogues ----------
  say(name: string, text: string, toy: Toy | null, mood: Mood = 'smile', choices?: [string, () => void][]) { // protection : si un jour on passe une liste de phrases, on en tire une au hasard
    if (Array.isArray(text)) text = (text as any)[Math.floor(Math.random() * (text as any).length)] ?? '';
    text = noEmoji(String(text ?? '')); choices = choices?.map(([l, f]) => [noEmoji(String(l ?? '')), f]); this.queue.push({ name, text, toy, mood, choices }); if (!this.dialogOpen) this.next(); }
  private next() {
    const q = this.queue.shift();
    if (!q) { this.dialog.classList.add('hidden'); this.dialogOpen = false; this.root.classList.remove('talking'); if (this.talkingTo) this.talkingTo.setMood('smile'); this.talkingTo = null; return; }
    this.closeAll(); this.dialogOpen = true; this.root.classList.add('talking'); this.talkingTo = q.toy; this.dialog.classList.remove('hidden');
    const hue = (q.name.charCodeAt(0) * 47) % 360;
    this.dialog.innerHTML = `<div class="who" style="--hue:${hue}">${esc(q.name || '…')}</div><p></p><div class="choices"></div><span class="nx">${icon('down', 22)}</span>`;
    this.fullText = q.text; this.typing = 0; this.choiceSel = 0;
    if (q.toy) { q.toy.setMood(q.mood); q.toy.talk(Math.min(3, q.text.length * 0.045)); }
    this.g.sfx.babble(q.text, 0, q.toy ? q.name : '');
    const p = this.dialog.querySelector('p')!; const cps = [14, 22, 34][Math.max(0, Math.min(2, (this.g.settings?.textSpeed ?? 2) - 1))];
    const t0 = performance.now(); let done = false;
    const tick = () => { if (!this.dialogOpen || this.fullText !== q.text || done) return; if (this.typing < q.text.length) this.typing = Math.max(this.typing, Math.floor(((performance.now() - t0) / 1000) * cps)); p.textContent = q.text.slice(0, this.typing); if (this.typing < q.text.length) requestAnimationFrame(tick); else { done = true; this.showChoices(q.choices); } };
    this.finishTyping = () => { this.typing = q.text.length; p.textContent = q.text; if (!done) { done = true; this.showChoices(q.choices); } };
    tick();
  }
  private showChoices(choices?: [string, () => void][]) {
    const box = this.dialog.querySelector('.choices')!; box.innerHTML = '';
    box.classList.toggle('many', (choices?.length ?? 0) > 5);   // beaucoup de réponses : 2 colonnes, sinon les premières sortaient par le haut de l'écran
    if (!choices) return;
    this.dialog.querySelector('.nx')!.classList.add('hidden');
    choices.forEach(([label, fn], i) => { const b = h('button', i === 0 ? 'sel' : '', esc(label)); b.onclick = (e) => { e.stopPropagation(); this.queue = []; this.next(); this.pickChoice(label, fn); }; b.onmouseenter = () => { this.choiceSel = i; box.querySelectorAll('button').forEach((x, k) => x.classList.toggle('sel', k === i)); }; box.append(b); });
  }
  /** une réponse qui échoue ne doit jamais laisser le jeu bloqué : on referme tout et on montre le souci (à envoyer en capture) */
  private pickChoice(label: string, fn: () => void) {
    try { fn(); } catch (e: any) { console.error('[dialogue]', label, e); this.closeDialog(); this.toast('Petit souci avec « ' + label + ' » : ' + String(e?.message ?? e).slice(0, 120)); }
  }
  /** Échap pendant un dialogue : passe la réplique, ou choisit la réponse « Au revoir / Annuler / Plus tard… » s'il y en a une */
  escapeDialog() {
    if (!this.dialogOpen) return;
    if (this.typing < this.fullText.length) { this.finishTyping?.(); return; }
    const bs = [...this.dialog.querySelectorAll<HTMLElement>('.choices button')];
    if (!bs.length) return this.next();
    const out = bs.reverse().find((b) => /^(au revoir|à plus tard|annuler|fermer|rien|laisser|non\b|plus tard|pas maintenant|peut-être plus tard|finalement non|rester)/i.test(b.textContent ?? ''));
    if (out) out.click(); else this.closeDialog();
  }
  closeDialog() { this.queue = []; this.next(); }
  finishTyping: (() => void) | null = null;
  advance() {
    if (!this.dialogOpen) return;
    if (this.typing < this.fullText.length) { this.finishTyping?.(); return; }
    const bs = this.dialog.querySelectorAll<HTMLElement>('.choices button'); if (bs.length) { bs[this.choiceSel]?.click(); return; }
    this.next();
  }

  // ---------- fenêtres (sans défilement : pages) ----------
  private open(kind: string, title: string, ic: string, body: string, opts: { foot?: string; cls?: string } = {}) {
    const fresh = this.panelKind !== kind; // ouverture (pas un simple rafraîchissement) : animation + son
    this.panelKind = kind; this.panel.className = 'win ' + (opts.cls ?? '') + (fresh ? ' win-in' : '');
    if (fresh) (this.g as any).sfx?.play?.('pop'); this.veil.classList.remove('hidden'); this.root.classList.add('modal'); this.root.classList.remove('bagmode');
    this.panel.innerHTML = `<header>${icon(ic, 30)}<h3>${esc(title)}</h3><button class="x" aria-label="Fermer">${icon('close', 22)}</button></header><div class="body">${stripEmoji(body)}</div>${opts.foot !== undefined ? `<footer>${opts.foot}</footer>` : ''}`;
    this.panel.querySelector<HTMLElement>('.x')!.onclick = () => this.closeAll();
    fillThumbs(this.panel);
  }
  openPanel(kind: string, html: string) { this.open(kind, '', 'star', html); }
  closeAll() { if (!this.panelKind && this.wheel.classList.contains('hidden')) return false; this.panel.className = 'win hidden'; this.veil.classList.add('hidden'); this.root.classList.remove('modal', 'bagmode'); this.wheel.classList.add('hidden'); this.panelKind = ''; this.selInv = -1; this.rerender = null; this.pageCount = 1; return true; }
  private turn(d: number) { this.page = Math.max(0, Math.min(this.pageCount - 1, this.page + d)); this.rerender?.(); this.g.sfx.play('blip'); }
  /** grille de cartes paginée (flèches ‹ › et points) */
  private pages(cards: Card[], cols: number, rows: number, cls = 'cards') {
    const per = cols * rows; this.pageCount = Math.max(1, Math.ceil(cards.length / per)); this.page = Math.min(this.page, this.pageCount - 1);
    const slice = cards.slice(this.page * per, this.page * per + per);
    const html = `<div class="${cls}" style="--cols:${cols};--rows:${rows}">${slice.map((c, i) => `<div class="card ${c.cls ?? ''}" data-ci="${i}">${c.html}</div>`).join('')}${Array.from({ length: per - slice.length }, () => '<div class="card ghost"></div>').join('')}</div>
      ${this.pageCount > 1 ? `<div class="pager"><button class="pg" data-d="-1" ${this.page === 0 ? 'disabled' : ''}>${icon('left', 22)}</button>${Array.from({ length: this.pageCount }, (_, i) => `<i class="${i === this.page ? 'on' : ''}"></i>`).join('')}<button class="pg" data-d="1" ${this.page >= this.pageCount - 1 ? 'disabled' : ''}>${icon('right', 22)}</button></div>` : ''}`;
    return { html, bind: () => { this.panel.querySelectorAll<HTMLElement>('.pg').forEach((b) => (b.onclick = () => this.turn(+b.dataset.d!))); this.panel.querySelectorAll<HTMLElement>('.card[data-ci]').forEach((el) => { const c = slice[+el.dataset.ci!]; el.querySelectorAll<HTMLElement>('[data-act]').forEach((x) => x.addEventListener('click', (e) => { e.stopPropagation(); (c as any)[x.dataset.act!]?.(); })); if (c.on) el.onclick = () => c.on!(); }); } };
  }
  private gridFit(minW: number, minH: number, maxCols = 6, maxRows = 4) { const tel = innerWidth < 560; if (tel) minW *= 0.7;   // téléphone debout : 2 colonnes et toute la hauteur, au lieu d'une carte par rangée (23/12)
    const bw = Math.min(900, innerWidth * 0.92) - (tel ? 30 : 60), bh = Math.min(tel ? 900 : 620, innerHeight * 0.86) - 190; return { cols: Math.max(1, Math.min(maxCols, Math.floor(bw / minW))), rows: Math.max(1, Math.min(maxRows, Math.floor(bh / minH))) }; }
  private listWin(kind: string, title: string, ic: string, mk: () => Card[], minW = 200, minH = 150, foot?: () => string, after?: () => void) {
    this.page = 0;
    const draw = () => { const { cols, rows } = this.gridFit(minW, minH); const p = this.pages(mk(), cols, rows); this.open(kind, title, ic, p.html, { foot: foot?.() }); p.bind(); after?.(); };
    this.rerender = draw; draw();
  }

  // ---------- roue des outils ----------
  toggleWheel() { if (this.dialogOpen) return;
    if (!this.wheel.classList.contains('hidden')) { this.wheel.classList.add('hidden'); return; }
    this.closeAll(); const tools = TOOLS.filter((t) => t.id !== 'none'); const R0 = Math.min(170, innerWidth * 0.3, innerHeight * 0.32);
    const cur = this.g.save.tool;
    this.wheel.innerHTML = `<div class="ring" style="width:${R0 * 2 + 110}px;height:${R0 * 2 + 110}px"></div><div class="wcenter">${icon(TOOL_ICON[cur] ?? 'hand', 46)}<b>${esc(TOOLS.find((t) => t.id === cur)?.name ?? 'Mains')}</b><small>Reclique pour ranger</small></div>` + tools.map((t, n) => { const a = (n / tools.length) * Math.PI * 2 - Math.PI / 2; return `<button class="wt ${cur === t.id ? 'on' : ''}" data-t="${t.id}" style="left:calc(50% + ${Math.cos(a) * R0}px);top:calc(50% + ${Math.sin(a) * R0}px)">${icon(TOOL_ICON[t.id], 40)}<small>${esc(t.name.replace(/ \(.*\)/, ''))}</small><kbd>${TOOLS.indexOf(t) + 1}</kbd></button>`; }).join('');
    if (this.g.has('combi')) { const on = !!(this.g.save as any).suitOn; this.wheel.insertAdjacentHTML('beforeend', `<button class="wt ${on ? 'on' : ''}" data-suit="1" style="left:50%;top:calc(50% + ${R0 + 78}px)"><svg class="ico" viewBox="0 0 48 48" width="34" height="34"><rect x="6" y="14" width="36" height="20" rx="10" fill="#6fb9cc" stroke="#2f6e80" stroke-width="3"/><rect x="11" y="18" width="11" height="12" rx="5" fill="#dff3f8"/><rect x="26" y="18" width="11" height="12" rx="5" fill="#dff3f8"/><path d="M40 20c6 0 6 10 0 14v8" fill="none" stroke="#ef8a6b" stroke-width="4" stroke-linecap="round"/></svg><small>${on ? 'Retirer la combinaison' : 'Mettre la combinaison'}</small></button>`); }
    this.wheel.querySelector<HTMLElement>('[data-suit]')?.addEventListener('click', () => { (this.g as any).toggleSuit(); this.wheel.classList.add('hidden'); });
    this.wheel.querySelectorAll<HTMLElement>('[data-t]').forEach((b) => (b.onclick = () => { this.g.setTool(b.dataset.t!); this.wheel.classList.add('hidden'); }));
    this.wheel.onclick = (e) => { if (e.target === this.wheel) this.wheel.classList.add('hidden'); };
    this.wheel.classList.remove('hidden');
  }

  // ---------- sac ----------
  toggleInventory() { if (this.dialogOpen) return; if (this.panelKind === 'inv') return this.closeAll(); this.invWin('inv'); }
  private invWin(mode: 'inv' | 'sell' | 'donate', toy?: Toy) {
    // sac en « bulle » (22/12, d'après la référence de la créatrice) : grande bulle de forme libre au-dessus du personnage,
    // jeu visible derrière (pas de flou), gros objets posés sans cases sur des rangées légèrement courbes,
    // petits ronds pour les places vides, bulle d'actions sur l'objet choisi, Poufs et garde-robe en pastilles.
    this.page = 0; this.selInv = -1; let first = true;
    const draw = () => {
      const s = this.g.save; const N = s.bag; const fit = Math.max(4, Math.floor((innerWidth / (parseFloat(getComputedStyle(this.root).zoom) || 1) - (innerWidth < 700 ? 40 : 140)) / (innerWidth < 700 ? 56 : innerWidth < 1150 ? 60 : 76))); const COLS = Math.min(fit, N > 28 ? 14 : N > 20 ? 10 : Math.max(5, Math.ceil(N / 2))); const rows = Math.ceil(N / COLS);
      this.panelKind = mode; this.pageCount = 1; this.panel.className = 'bag2' + (first ? ' pop' : ''); this.veil.classList.remove('hidden'); this.root.classList.add('modal', 'bagmode');
      const cells: string[] = [];
      for (let i = 0; i < N; i++) {
        const it = s.inv[i]; const c = i % COLS, r = Math.floor(i / COLS);
        const arch = Math.round(-Math.sin((c / Math.max(1, COLS - 1)) * Math.PI) * 12 + (r % 2 ? 6 : 0));
        const dim = it && mode === 'donate' && !itemDef(it.id).museum;
        const st = `style="--y:${arch}px;--d:${(i * 14) % 420}ms"`;
        cells.push(it ? `<div role="button" tabindex="0" class="slot b2${i === this.selInv ? ' sel' : ''}${dim ? ' dim' : ''}" data-i="${i}" ${st}>${thumb(it.id, 'big')}${it.n > 1 ? `<b>${it.n}</b>` : ''}${i === this.selInv ? '<i class="b2-sel"></i>' : ''}</div>` : `<span class="slot b2 empty" ${st}></span>`);
      }
      const sel = s.inv[this.selInv]; const d = sel ? itemDef(sel.id) : null; const price = d ? (this.g as any).sellPrice40(sel.id) as number : 0;
      let pop = '';
      if (sel && d) {
        const btns: string[] = [];
        if (mode === 'inv') { const u = useLabel(sel.id); if (u) btns.push(`<button data-a="use">${u}</button>`); btns.push(`<button data-a="drop">Jeter</button>`); }
        if (mode === 'sell') { btns.push(`<button data-a="sell1">Vendre 1 · ${money(price)}</button>`); if (sel.n > 1) btns.push(`<button data-a="sellall">Tout vendre · ${money(price * sel.n)}</button>`); }
        if (mode === 'donate') btns.push(d.museum ? `<button data-a="give">${this.g.shared.museum[sel.id] ? 'Déjà exposé' : 'Donner au musée'}</button>` : '<p>Ça ne va pas au musée.</p>');
        btns.push(`<button data-a="cancel" class="no">Fermer</button>`);
        const c = this.selInv % COLS, r = Math.floor(this.selInv / COLS);
        pop = `<div class="b2-pop" style="--c:${c};--r:${r};--cols:${COLS}"><h4>${esc(d.name)}${sel.n > 1 ? ` <small>×${sel.n}</small>` : ''}</h4><p>${d.kind === 'plan' ? 'Plan de construction' : d.kind === 'furniture' ? 'Meuble / décoration' : 'Vaut ' + money(price) + ' Poufs'}</p><div class="b2-acts">${btns.join('')}</div></div>`;
      }
      const label = mode === 'sell' ? 'Vendre à Bastien · ' + esc((this.g as any).marketNews40()) : mode === 'donate' ? 'Dons au musée' : '';
      this.panel.innerHTML = `<div class="b2-wrap" style="--cols:${COLS};--rows:${rows}">
        <svg class="b2-blob" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true"><path d="M70 60C200 4 470 24 640 18 820 12 950 40 978 130 1000 214 968 300 880 338 780 380 640 352 500 366 350 380 210 392 110 352 24 318 6 240 14 160 20 104 30 80 70 60Z"/></svg>
        ${label ? `<span class="b2-label">${label}</span>` : ''}
        <div class="b2-grid">${cells.join('')}</div>${pop}
        <div class="b2-foot"><span class="b2-money">${icon('coin', 30)}<b>${money(s.money)}</b></span><button class="b2-round" data-wear title="Garde-robe">${appIcon('garde', 34)}</button><span class="b2-count">${s.inv.length} / ${N}</span></div>
        <button class="b2-x" aria-label="Fermer">${icon('close', 20)}</button></div>`;
      fillThumbs(this.panel); if (first) this.g.sfx.play('pop'); first = false;
      this.panel.querySelector<HTMLElement>('.b2-x')!.onclick = () => this.closeAll();
      this.panel.querySelector<HTMLElement>('[data-wear]')!.onclick = () => { this.closeAll(); this.togglePhone(); this.openPhoneApp('garde'); };
      this.panel.querySelectorAll<HTMLElement>('.slot[data-i]').forEach((b) => (b.onclick = () => { const i = +b.dataset.i!; this.selInv = this.selInv === i ? -1 : i; this.g.sfx.play('blip'); draw(); }));
      const A = (k: string, f: () => void) => this.panel.querySelector<HTMLElement>(`[data-a="${k}"]`)?.addEventListener('click', f);
      A('cancel', () => { this.selInv = -1; draw(); });
      A('use', () => { const i = this.selInv; this.selInv = -1; this.g.useItem(i); if (this.panelKind === 'inv') draw(); });
      A('drop', () => { s.inv.splice(this.selInv, 1); this.selInv = -1; this.g.persist(); this.refresh(); this.g.sfx.play('pop'); draw(); });
      A('sell1', () => { this.g.sell(this.selInv); toy?.setMood('happy', 1); if (!s.inv[this.selInv]) this.selInv = -1; draw(); });
      A('sellall', () => { this.g.sell(this.selInv, true); toy?.setMood('happy', 1); this.selInv = -1; draw(); });
      A('give', () => { const m = this.g.donate(this.selInv); this.closeAll(); if (m) this.say('Prof. Mottie', m, toy ?? null, 'happy'); });
    };
    this.rerender = draw; draw();
  }

  // ---------- boutiques ----------
  openShop(mode: 'sell' | 'up', toy: Toy) { if (mode === 'sell') this.invWin('sell', toy); else this.upgradeList('boutique', toy); }
  openMairie(toy: Toy) { this.upgradeList('mairie', toy); }
  upgradeList(where: 'mairie' | 'boutique', toy: Toy) {
    const g = this.g;
    this.listWin('up', where === 'mairie' ? 'Projets de l\'île' : 'Articles spéciaux', where === 'mairie' ? 'museum' : 'star', () => UPGRADES.filter((u) => u.where === where).map((u) => {
      const own = g.has(u.id); const build = own && ['chemins', 'paves', 'briques', 'dalles', 'clotures'].includes(u.id);
      return { cls: own ? 'own up2' : 'up2', html: `${upIcon(u.id, 64)}<div class="ctitle">${esc(u.name)}</div><p class="small">${esc(u.desc)}</p><div class="cfoot">${own ? (build ? '<button class="btn" data-act="build">Poser</button>' : `<span class="tag">${icon('check', 16)} Acquis</span>`) : `<span class="price">${icon('coin', 18)}${money(u.cost)}</span><button class="btn" data-act="buy">Acheter</button>`}</div>`,
        buy: () => { const m = g.buy(u.id); this.toast(m, true); toy?.setMood('happy', 1.5); this.rerender?.(); },
        build: () => { if (u.id === 'clotures') g.startPlacing('fence', 'bois'); else g.startPlacing('path', u.id === 'chemins' ? 'terre' : u.id); } } as any;
    }), 240, 200, () => `${icon('coin', 22)}<b>${money(g.save.money)}</b>`);
  }
  openSeeds() {
    const g = this.g; const seeds = ITEMS.filter((x) => x.id.startsWith('graine_'));
    this.listWin('seeds', 'Graines de Lison', 'flower', () => seeds.map((x) => ({ html: `${thumb(x.id)}<div class="ctitle">${esc(x.name)}</div><div class="cfoot"><span class="price">${icon('coin', 18)}${money(x.price)}</span><button class="btn" data-act="buy">Acheter</button></div>`, buy: () => { g.buyItem(x.id); this.rerender?.(); } }) as any), 170, 190, () => `${icon('coin', 22)}<b>${money(g.save.money)}</b>`);
  }
  openAccs() {
    const g = this.g;
    this.listWin('accs', 'Accessoires', 'shirt', () => ACCS.map((a) => { const own = (g.save.accs ?? []).includes(a.id); return { cls: own ? 'own' : '', html: `<div class="ctitle">${esc(a.name)}</div><p class="small">${own ? 'À toi ! Porte-le avec la Garde-robe.' : 'À porter avec l\'appli Garde-robe.'}</p><div class="cfoot">${own ? `<span class="tag">${icon('check', 16)} Acquis</span>` : `<span class="price">${icon('coin', 18)}${money(a.price)}</span><button class="btn" data-act="buy">Acheter</button>`}</div>`, buy: () => { if (g.save.money < a.price) return this.toast('Il te manque quelques Poufs.'); g.save.money -= a.price; (g.save.accs ??= []).push(a.id); g.sfx.play('coin'); g.persist(); this.refresh(); this.rerender?.(); } } as any; }), 200, 150, () => `${icon('coin', 22)}<b>${money(g.save.money)}</b>`);
  }
  openMuseum(toy: Toy) { this.invWin('donate', toy); }
  chooseIsland(cb: (t: Theme) => void) {
    this.listWin('travel', 'Où allons-nous ?', 'plane', () => THEMES.map((t) => ({ html: `<div class="big-emo">${t.icon}</div><div class="ctitle">${esc(t.name)}</div><p class="small">${esc(t.desc)}</p><div class="cfoot"><button class="btn" data-act="go">Partir</button></div>`, go: () => { this.closeAll(); cb(t); } }) as any), 240, 210, () => `Billet : ${icon('coin', 20)}<b>800</b> · tu as ${money(this.g.save.money)}`);
  }

  // ---------- gestes ----------
  toggleEmotes() { if (this.dialogOpen) return;
    if (this.panelKind === 'emotes') return this.closeAll();
    const E = [['coucou', 'coucou', 'Coucou'], ['joie', 'joie', 'Joie'], ['rire', 'rire', 'Rire'], ['amour', 'amour', 'Amour'], ['surprise', 'surprise', 'Surprise'], ['triste', 'triste', 'Triste'], ['colere', 'colere', 'Fâché'], ['dodo', 'dodo', 'Dodo']];
    this.open('emotes', 'Gestes et discussion', 'smile', `<div class="emo">${E.map(([k, i, l]) => `<button data-e="${k}"><i>${ileIcon(i, 48)}</i>${l}</button>`).join('')}</div><form class="chatf"><input maxlength="80" placeholder="Écris un message à ton ami·e…"><button class="btn">Envoyer</button></form>`);
    this.panel.querySelectorAll<HTMLElement>('[data-e]').forEach((b) => (b.onclick = () => { this.g.emote(b.dataset.e!); this.closeAll(); }));
    const f = this.panel.querySelector('form')!; f.onsubmit = (e) => { e.preventDefault(); const i = f.querySelector('input')!; this.g.chat(i.value); i.value = ''; this.closeAll(); };
  }

  // ---------- menu pause et paramètres ----------
  escape() { if (this.dialogOpen) return true; if (this.closeAll()) return true; return false; }
  togglePause() { if (this.dialogOpen) return;
    if (this.panelKind === 'pause') return this.closeAll();
    this.open('pause', 'Pause', 'gear', `<div class="menu">
      <button class="mbtn" data-m="resume">${icon('right', 26)}Reprendre</button>
      <button class="mbtn" data-m="settings">${icon('gear', 26)}Paramètres</button>
      <button class="mbtn" data-m="keys">${icon('key', 26)}Commandes</button>
      <button class="mbtn" data-m="look">${icon('person', 26)}Mon personnage</button></div>`, { cls: 'narrow' });
    this.panel.querySelectorAll<HTMLElement>('[data-m]').forEach((b) => (b.onclick = () => { const m = b.dataset.m; if (m === 'resume') this.closeAll(); if (m === 'settings') this.openSettings('son'); if (m === 'keys') this.openSettings('commandes'); if (m === 'look') { this.closeAll(); (window as any).__openCreator?.(); } }));
  }
  openSettings(tab = 'son') {
    const g = this.g, S = g.settings;
    const tabs = [['son', 'volume', 'Son'], ['graph', 'camera', 'Graphismes'], ['jeu', 'sun', 'Jeu'], ['commandes', 'pad', 'Commandes'], ['partie', 'house', 'Ma partie']];
    const slider = (k: string, label: string, v: number, min = 0, max = 100) => `<label class="set"><span>${label}</span><input type="range" min="${min}" max="${max}" value="${v}" data-k="${k}"><output>${v}</output></label>`;
    const choice = (k: string, label: string, opts: [string, string][], v: string) => `<div class="set"><span>${label}</span><div class="seg">${opts.map(([val, l]) => `<button data-k="${k}" data-v="${val}" class="${String(v) === val ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;
    let body = '';
    if (tab === 'son') body = slider('music', 'Musique', S.music) + slider('amb', 'Ambiance (vagues, vent, oiseaux)', S.amb) + slider('sfx', 'Bruitages et voix', S.sfx);
    if (tab === 'graph') body = choice('quality', 'Qualité', [['auto', 'Auto'], ['basse', 'Basse'], ['moyenne', 'Moyenne'], ['haute', 'Haute']], S.quality) + (S.quality === 'auto' ? `<p class="q-auto">Auto s'adapte à ton ordinateur. En ce moment : <b>${({ basse: 'Basse', moyenne: 'Moyenne', haute: 'Haute' } as any)[g.qEff()]}</b>${g.qAuto?.ips ? ` (${Math.round(g.qAuto.ips)} images par seconde)` : ''}.</p>` : '') + choice('shadows', 'Ombres', [['1', 'Oui'], ['0', 'Non']], S.shadows ? '1' : '0') + slider('cam', 'Distance de la caméra', S.cam, 8, 24) + choice('fullscreen', 'Plein écran', [['1', 'Activer'], ['0', 'Désactiver']], document.fullscreenElement ? '1' : '0');
    if (tab === 'jeu') body = choice('alwaysDay', 'Lumière', [['0', 'Cycle jour / nuit'], ['1', 'Toujours de jour']], S.alwaysDay ? '1' : '0') + choice('clockAlways', 'Heure et date', [['0', 'Quand je m\'arrête'], ['1', 'Toujours']], (S as any).clockAlways ? '1' : '0') + choice('moneyAlways', 'Poufs', [['0', 'Quand c\'est utile'], ['1', 'Toujours']], (S as any).moneyAlways ? '1' : '0') + choice('textSpeed', 'Vitesse du texte', [['1', 'Lente'], ['2', 'Normale'], ['5', 'Rapide']], String(S.textSpeed)) + choice('hints', 'Aides à l\'écran', [['1', 'Affichées'], ['0', 'Cachées']], S.hints ? '1' : '0');
    if (tab === 'commandes') body = `<div class="keys">${[['ZQSD / flèches', 'Se déplacer'], ['Maj', 'Courir'], ['Espace / E', 'Action, parler, entrer'], ['Tab', 'Roue des outils'], ['F', 'Menu rapide'], ['V', 'Changer de vue (dessus, 3e personne, 1re personne)'], ['Glisser la souris', 'Tourner la caméra'], ['R', 'Tourner un objet (45°)'], ['1 à 9', 'Choisir un outil'], ['I', 'Sac'], ['T', 'Téléphone'], ['M', 'Aménager (déplacer les objets)'], ['R', 'Tourner l\'objet porté'], ['X', 'Ranger l\'objet porté'], ['C', 'Gestes et discussion'], ['Échap', 'Menu / fermer'], ['← →', 'Pages des fenêtres']].map(([k, l]) => `<div><kbd>${k}</kbd><span>${l}</span></div>`).join('')}</div>`;
    if (tab === 'partie') body = `<div class="rz-box pt-box"><h4>Garder ma partie dans un fichier</h4><p>Enregistre ton personnage, ton sac, ta maison et toute l'île dans un petit fichier. Tu pourras la recharger dans une nouvelle version du jeu, un autre navigateur ou un autre ordinateur.</p><div class="pt-btns"><button class="pt-btn" data-export>Exporter ma partie</button><button class="pt-btn" data-import>Importer une partie…</button></div><input type="file" accept=".json,application/json" class="pt-file" hidden></div>` +
      (() => { const cs = copiesDeSecours(estTest()); return cs.length ? `<div class="rz-box pt-box"><h4>Copies de secours</h4><p>Le jeu garde tout seul une copie de ta partie avant chaque nouvelle version et avant chaque import. Si quelque chose a disparu, tu peux revenir à l'une d'elles.</p><div class="pt-copies">${cs.map((c, i) => `<div class="pt-copie"><span><b>${esc(c.titre)}</b>${c.nom ? ` · ${esc(c.nom)}` : ''}${c.poufs != null ? ` · ${c.poufs.toLocaleString('fr-FR')} Poufs` : ''}</span><button class="pt-btn pt-petit" data-copie="${i}">Revenir à cette copie</button></div>`).join('')}</div></div>` : ''; })() +
      `<div class="rz-box"><h4>Recommencer à zéro</h4><p>Efface ton personnage, ton sac, tes Poufs et toute l'île, puis te ramène au tout début : choix de l'île et création du personnage.</p><button class="rz-btn" data-reset>Recommencer mon île à zéro…</button></div><p class="rz-ver">${(window as any).__ILE_V__ ?? 'version de développement'}</p>`;
    this.open('settings', 'Paramètres', 'gear', `<nav class="tabs">${tabs.map(([k, , l]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${setIcon(k, 26)}${l}</button>`).join('')}</nav><div class="sets">${body}</div>`, { cls: 'wide settings' });
    this.panel.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => (b.onclick = () => this.openSettings(b.dataset.tab!)));
    const rb = this.panel.querySelector<HTMLElement>('[data-reset]'); if (rb) rb.onclick = () => this.confirmReset();
    const eb = this.panel.querySelector<HTMLElement>('[data-export]'); if (eb) eb.onclick = () => { try { g.persist(); const r = exporterPartie(estTest()); this.toast(`Partie enregistrée dans « ${r.nom} » (dossier Téléchargements).`); } catch (e) { this.toast('L\'enregistrement n\'a pas marché. Réessaie dans un instant.'); } };
    this.panel.querySelectorAll<HTMLElement>('[data-copie]').forEach((b) => (b.onclick = () => { const c = copiesDeSecours(estTest())[+b.dataset.copie!]; if (c) this.confirmImport(c.P, c.titre); }));
    const ib = this.panel.querySelector<HTMLElement>('[data-import]'), fi = this.panel.querySelector<HTMLInputElement>('.pt-file');
    if (ib && fi) { ib.onclick = () => fi.click(); fi.onchange = async () => { const f = fi.files?.[0]; if (!f) return; const P = lireFichier(await f.text()); if (typeof P === 'string') { this.toast(P); return; } this.confirmImport(P); }; }
    this.panel.querySelectorAll<HTMLInputElement>('input[type=range]').forEach((r) => (r.oninput = () => { (r.nextElementSibling as HTMLElement).textContent = r.value; g.setSetting(r.dataset.k!, +r.value); }));
    this.panel.querySelectorAll<HTMLElement>('.seg button').forEach((b) => (b.onclick = () => { const k = b.dataset.k!, v = b.dataset.v!; if (k === 'fullscreen') { (v === '1' ? document.documentElement.requestFullscreen?.() : document.exitFullscreen?.())?.catch?.(() => {}); setTimeout(() => this.openSettings(tab), 300); return; } g.setSetting(k, k === 'quality' ? v : +v); this.openSettings(tab); }));
  }

  /** recharger une partie depuis un fichier : on montre ce qu'elle contient, on confirme, on garde une copie de secours, on relance */
  confirmImport(P: Partie, copie = '') {
    let nom = '', poufs = ''; try { const sv = JSON.parse(P.cles['ile-save']); nom = sv?.name ?? sv?.nom ?? ''; poufs = sv?.money != null ? Number(sv.money).toLocaleString('fr-FR') : ''; } catch { /* */ }
    const quand = (() => { try { return new Date(P.date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }); } catch { return P.date; } })();
    const m = document.createElement('div'); m.className = 'rz-veil';
    m.innerHTML = `<div class="rz-card"><h2>${copie ? 'Revenir à cette copie ?' : 'Charger cette partie ?'}</h2><ul>${copie ? `<li>${esc(copie)}</li>` : ''}${nom ? `<li>Personnage : <b>${esc(nom)}</b></li>` : ''}${poufs ? `<li>${poufs} Poufs</li>` : ''}${P.date ? `<li>Enregistrée le ${esc(quand)}</li>` : ''}${P.test !== estTest() ? `<li>Elle vient du jeu ${P.test ? 'TEST' : 'normal'} : elle sera chargée ici quand même.</li>` : ''}<li>La partie actuelle est remplacée. Une copie de secours est gardée.</li></ul>
      <div class="c2-btns"><button class="no">Annuler</button><button class="yes">Charger la partie</button></div></div>`;
    m.querySelector<HTMLElement>('.no')!.onclick = () => m.remove();
    m.querySelector<HTMLElement>('.yes')!.onclick = () => { try { (this.g.net as any).wiped = true; importerPartie(P, estTest()); m.innerHTML = '<div class="rz-card"><h2>Partie chargée</h2><p>Le jeu redémarre…</p></div>'; setTimeout(() => location.reload(), 500); } catch { m.remove(); this.toast('Le chargement n\'a pas marché. Le navigateur manque peut-être de place.'); } };
    m.addEventListener('keydown', (e) => e.stopPropagation()); document.body.append(m);
  }
  confirmReset() {
    const g = this.g; const duo = g.net.online;
    const m = document.createElement('div'); m.className = 'rz-veil';
    const step1 = () => { m.innerHTML = `<div class="rz-card"><div class="rz-ico">!</div><h2>Tout recommencer ?</h2>
      <ul><li>Ton personnage, ton sac, tes Poufs et ta maison seront <b>effacés</b>.</li><li>L'île, ses arbres coupés, ses constructions, le musée et les habitants repartent de <b>zéro</b>.</li>${duo ? '<li><b>L\'île est partagée :</b> l\'autre joueur la perdra aussi. Prévenez-vous avant !</li>' : ''}<li>C'est <b>définitif</b> : impossible de revenir en arrière.</li></ul>
      <label class="rz-chk"><input type="checkbox"> J'ai bien compris, tout sera perdu</label>
      <div class="c2-btns"><button class="no">Non, je garde mon île</button><button class="yes rz-red" disabled>Continuer</button></div></div>`;
      const cb = m.querySelector<HTMLInputElement>('input')!, y = m.querySelector<HTMLButtonElement>('.yes')!; cb.onchange = () => (y.disabled = !cb.checked);
      m.querySelector<HTMLElement>('.no')!.onclick = () => m.remove(); y.onclick = step2; };
    const step2 = () => { m.innerHTML = `<div class="rz-card"><h2>Dernière vérification</h2><p>Écris <b>RECOMMENCER</b> pour confirmer.</p><input class="rz-in" autocomplete="off" spellcheck="false" placeholder="RECOMMENCER">
      <div class="c2-btns"><button class="no">Annuler</button><button class="yes rz-red" disabled>Tout effacer</button></div></div>`;
      const inp = m.querySelector<HTMLInputElement>('.rz-in')!, y = m.querySelector<HTMLButtonElement>('.yes')!;
      inp.oninput = () => (y.disabled = inp.value.trim().toUpperCase() !== 'RECOMMENCER'); inp.onkeydown = (e) => e.stopPropagation(); setTimeout(() => inp.focus(), 30);
      m.querySelector<HTMLElement>('.no')!.onclick = () => m.remove();
      y.onclick = async () => { m.innerHTML = `<div class="rz-card"><h2>On efface tout…</h2><p>Retour au début dans un instant.</p></div>`; await g.net.wipe(); setTimeout(() => location.reload(), 400); }; };
    m.addEventListener('keydown', (e) => e.stopPropagation()); step1(); document.body.append(m);
  }

  // ---------- établi et coffre ----------
  /** objectifs à tampons (22/12) : grande fenêtre de cartes pastel, d'après les références de la créatrice */
  openObjectifs() {
    const draw = () => {
      const o = objectifsHtml(this.g);
      this.open('objectifs', 'Objectifs', 'star', o.html, { cls: 'wide objwin' });
      this.panel.querySelectorAll<HTMLElement>('[data-claim]').forEach((b) => (b.onclick = () => { const gain = claimStamp(this.g, b.dataset.claim!); if (gain) { this.g.sfx.play('coin'); this.toast(`Joli tampon ! +${money(gain)} Poufs`); this.refresh(); } draw(); }));
    };
    this.rerender = draw; draw();
  }
  openCraft() {
    // établi façon fiche (22/12) : grille d'objets à gauche, fiche de la recette choisie à droite avec ses ingrédients
    // 9.3 (22/12) : on compte aussi ce qu'il y a dans les coffres de l'île, et on peut fabriquer plusieurs à la fois ; onglets par famille (interface 2e version)
    const g: any = this.g; let sel = 0, qty = 1; let cat = 'tout';
    const CATS: [string, string, (id: string) => boolean][] = [['tout', 'Tout', () => true], ['maison', 'Maison', (id) => id.startsWith('f_')], ['jardin', 'Jardin', (id) => id.startsWith('o_') && !/ruche|miel/.test(id)], ['miel', 'Ruches et miel', (id) => /ruche|miel/.test(id)]];
    const draw = () => {
      const max = (r: typeof RECIPES[number]) => g.craftMax37(r) as number;
      const inCat = CATS.find((c) => c[0] === cat)![2];
      if (!inCat(RECIPES[sel].out)) { sel = Math.max(0, RECIPES.findIndex((q) => inCat(q.out))); qty = 1; }
      const r = RECIPES[sel]; const d = itemDef(r.out); const mx = max(r); qty = Math.max(1, Math.min(qty, Math.max(1, mx))); const ok = mx >= qty;
      const tabs = `<nav class="cr-tabs">${CATS.map(([k, l, f]) => `<button data-cat="${k}" class="${k === cat ? 'on' : ''}">${l} <small>${RECIPES.filter((q) => f(q.out)).length}</small></button>`).join('')}</nav>`;
      const cells = RECIPES.map((q, k) => !inCat(q.out) ? '' : `<button class="cr-cell${k === sel ? ' sel' : ''}${max(q) ? ' ok' : ''}" data-k="${k}" title="${esc(itemDef(q.out).name)}">${thumb(q.out)}${max(q) ? '<i class="cr-ok"></i>' : ''}</button>`).join('');
      const needs = r.needs.map(([id, n]) => { const bag = g.count(id), ch = g.inChests37(id), have = bag + ch, want = n * qty;
        return `<div class="cr-need${have >= want ? ' ok' : ''}">${thumb(id)}<span>${esc(itemDef(id).name)}${ch ? `<small class="cr-ch">dont ${Math.min(ch, 999)} au coffre</small>` : ''}</span><i></i><b>${Math.min(have, 999)} / ${want}</b></div>`; }).join('');
      const per = r.n ?? 1;
      const qrow = mx > 1 ? `<div class="cr-qty"><button class="cr-q" data-q="-1" ${qty <= 1 ? 'disabled' : ''}>−</button><span>${qty}</span><button class="cr-q" data-q="1" ${qty >= mx ? 'disabled' : ''}>+</button><button class="cr-q cr-max" data-q="max" ${qty >= mx ? 'disabled' : ''}>Max (${mx})</button></div>` : '';
      const label = !mx ? 'Il manque des matériaux' : 'Fabriquer' + (qty * per > 1 ? ' ×' + qty * per : '');
      const side = `<div class="cr-sheet"><div class="cr-big">${thumb(r.out, 'big')}</div><h4>${esc(d.name)}${per > 1 ? ' ×' + per : ''}</h4><p class="small">Il te faut :</p><div class="cr-needs">${needs}</div>${qrow}<button class="btn" data-craft ${ok ? '' : 'disabled'}>${label}</button></div>`;
      this.open('craft', 'Établi', 'hammer', `${tabs}<div class="craft2"><div class="cr-grid">${cells}</div>${side}</div>`, { cls: 'wide craftwin', foot: `<span class="small">Les matériaux de ton sac et de tes coffres comptent. Bois, branches, pierres, argile, fer, herbes : ramasse-les sur l'île !</span> <button class="btn soft sm" data-skins>${icon('star', 18)} Personnaliser mes outils</button>` });
      fillThumbs(this.panel);
      this.panel.querySelectorAll<HTMLElement>('.cr-cell').forEach((b) => (b.onclick = () => { if (sel !== +b.dataset.k!) qty = 1; sel = +b.dataset.k!; this.g.sfx.play('blip'); draw(); }));
      this.panel.querySelectorAll<HTMLElement>('[data-cat]').forEach((b) => (b.onclick = () => { cat = b.dataset.cat!; this.g.sfx.play('blip'); draw(); }));
      this.panel.querySelectorAll<HTMLButtonElement>('.cr-q').forEach((b) => (b.onclick = () => { const v = b.dataset.q!; qty = v === 'max' ? mx : qty + +v; this.g.sfx.play('tick'); draw(); }));
      const c = this.panel.querySelector<HTMLButtonElement>('[data-craft]'); if (c) c.onclick = async () => { c.disabled = true; await g.craftMany37(r, qty); qty = 1; if (this.panelKind === 'craft') draw(); };
      const b = this.panel.querySelector<HTMLElement>('[data-skins]'); if (b) b.onclick = () => this.openToolSkins();
    };
    this.rerender = draw; draw();
  }
  /** couleurs des outils : manche, métal et accents (300 Poufs le changement) */
  openToolSkins() {
    const g = this.g; const PRICE = 300;
    this.listWin('skins', 'Personnaliser mes outils', 'star', () => TOOLS.filter((t) => t.id !== 'none').map((t) => { const cur = ((g.save as any).toolSkin ?? {})[t.id] | 0; const c: any = {
      html: `<div class="cthumb">${thumb('tool:' + t.id + (cur ? '#' + cur : ''))}</div><div class="ctitle">${esc(t.name.replace(/ \(.*\)/, ''))}</div><div class="small">${esc(TOOL_SKINS[cur].name)}</div><div class="tswatches">${TOOL_SKINS.map((v, i) => `<button class="sw ${i === cur ? 'on' : ''}" data-act="s${i}" title="${esc(v.name)}" style="background:linear-gradient(135deg,#${v.h.toString(16).padStart(6, '0')} 55%,#${v.m.toString(16).padStart(6, '0')} 55%)"></button>`).join('')}</div>` };
      TOOL_SKINS.forEach((v, i) => (c['s' + i] = () => { if (i === cur) return; if (g.save.money < PRICE) return this.toast(`Repeindre un outil coûte ${PRICE} Poufs.`); g.save.money -= PRICE; g.setToolSkin(t.id, i); this.toast(`${t.name.replace(/ \(.*\)/, '')} : ${v.name} !`); this.refresh(); this.rerender?.(); }));
      return c; }), 190, 230, () => `${icon('coin', 22)}<b>${money(g.save.money)}</b> <span class="small">· ${PRICE} Poufs par changement de couleur · aussi au comptoir de la boutique</span>`, () => fillThumbs(this.panel));
  }
  openChest(key: string, nom = 'Coffre') {
    const g = this.g; let all = false;
    const draw = () => {
      const bag = g.save.inv.filter(Boolean), box = g.chestItems(key);
      const cell = (it: { id: string; n: number }, side: string) => `<button class="slot" data-side="${side}" data-id="${it.id}" title="${esc(itemDef(it.id).name)}">${thumb(it.id)}${it.n > 1 ? `<b class="n">${it.n}</b>` : ''}</button>`;
      const pad = (n: number, max: number) => Array.from({ length: Math.max(0, max - n) }, () => '<div class="slot empty"></div>').join('');
      this.open('chest', key === 'couple' ? 'Coffre commun' : nom, 'bag', `<div class="chest"><div><h4>Mon sac</h4><div class="slots mini">${bag.map((it) => cell(it, 'bag')).join('')}${pad(bag.length, 20)}</div></div>
        <div class="chest-mid">${icon('right', 26)}${icon('left', 26)}</div>
        <div><h4>${key === 'couple' ? 'Coffre partagé' : nom} <small>${box.length}/40</small></h4><div class="slots mini">${box.slice(0, 20).map((it) => cell(it, 'box')).join('')}${pad(Math.min(20, box.length), 20)}</div></div></div>`,
        { foot: `<label class="small"><input type="checkbox" ${all ? 'checked' : ''} data-all> Déplacer toute la pile</label> <span class="small">· clique sur un objet pour le ranger ou le reprendre</span>`, cls: 'wide' });
      this.panel.querySelectorAll<HTMLElement>('.slot[data-id]').forEach((b) => (b.onclick = () => { g.chestMove(key, b.dataset.side === 'bag', b.dataset.id!, all); draw(); }));
      this.panel.querySelector<HTMLInputElement>('[data-all]')!.onchange = (e) => { all = (e.target as HTMLInputElement).checked; };
      fillThumbs(this.panel);
    };
    this.rerender = draw; draw();
  }

  // ---------- téléphone ----------
  togglePhone() { if (this.dialogOpen) return; if (this.panelKind.startsWith('phone')) return this.closeAll(); this.openPhoneApp(''); }
  openPhoneApp(app: string, sub = '') {
    const g = this.g, s = g.save, se = seasonOf();
    if (app === 'objectifs') return this.openObjectifs();
    const apps: [string, string, string, string][] = [['carte', 'map', 'Carte', 'linear-gradient(#93d06e,#6db14e)'], ['demandes', 'list', 'Demandes', 'linear-gradient(#ffd66a,#efb53a)'], ['garde', 'shirt', 'Garde-robe', 'linear-gradient(#f7a0bc,#e57699)'], ['encyclo', 'book', 'Encyclo', 'linear-gradient(#86baf0,#5f98dc)'], ['musee', 'museum', 'Musée', 'linear-gradient(#bda4ee,#9a7fd6)'], ['projets', 'path', 'Construire', 'linear-gradient(#f2b27a,#de8a4e)'], ['amis', 'house', 'Habitants', 'linear-gradient(#f79a8a,#e9705f)'], ['joueurs', 'users', 'Joueurs', 'linear-gradient(#6fd2d0,#3fb1b0)'], ['amenager', 'hammer', 'Aménager', 'linear-gradient(#a7b6cc,#8094b2)'], ['catalogue', 'bag', 'Catalogue', 'linear-gradient(#ffb7d0,#f08aae)'], ['reglages', 'gear', 'Paramètres', 'linear-gradient(#cfa47a,#b0855a)'], ['objectifs', 'star', 'Objectifs', '']];
    if (app === 'amenager') { this.closeAll(); g.toggleDeco(); return; }
    if (app === 'reglages') { this.openSettings('son'); return; }
    if (!sub) this.page = 0;
    const frame = (title: string, body: string) => {
      this.panelKind = 'phone'; this.panel.className = 'win phone'; this.panel.style.setProperty('--ac', appColor(app || 'telephone')); this.panel.dataset.app = app || 'home'; this.veil.classList.remove('hidden'); this.root.classList.add('modal'); this.root.classList.remove('bagmode');
      // même heure que l'horloge du jeu (avant : l'heure du PC, différente)
      this.panel.innerHTML = `<div class="ph-top"><span>${fmtHour(gameTime().h)}</span><span class="ph-title">${esc(title)}</span><span>●●●</span></div><div class="ph-body">${stripEmoji(body)}</div><div class="ph-bot">${app ? `<button class="ph-back">${icon('left', 22)} Retour</button>` : ''}<button class="ph-home" aria-label="Fermer"></button></div>`;
      this.panel.querySelector<HTMLElement>('.ph-back')?.addEventListener('click', () => this.openPhoneApp(''));
      this.panel.querySelector<HTMLElement>('.ph-home')!.onclick = () => this.closeAll();
      fillThumbs(this.panel);
    };
    const paged = (cards: Card[], cols: number, rows: number) => { const p = this.pages(cards, cols, rows, 'cards mini'); return p; };
    this.rerender = () => this.openPhoneApp(app, 'x');
    if (!app) {
      // accueil du téléphone : applis rangées par thème
      if (sub !== 'pg' && sub !== 'x') this.page = 0;
      this.pageCount = 1; apps.push(['relief', 'map', 'Paysage', '#418777']);
      const sections: [string, number[]][] = [['Mon quotidien', [0, 2, 9, 1, 11]], ['Mon île', [5, 8, 12, 6]], ['Collections et amis', [3, 4, 7, 10]]];
      if (g.interiorBld?.kind === 'house' && !g.interiorBld.villager && g.has('pieces20')) { apps.push(['pieces20', 'house', 'Pièces', '#97633e']); sections.unshift(['Ma maison', [13]]); }
      const ORDER = ['carte', 'demandes', 'objectifs', 'garde', 'catalogue', 'projets', 'amis', 'courrier', 'encyclo', 'musee', 'amenager', 'relief', 'joueurs', 'reglages', 'catalogue22', 'keys22', 'pieces20'];
      const LBL: Record<string, string> = { courrier: 'Courrier', catalogue22: 'Tout le catalogue', keys22: 'Touches' };
      const all = ORDER.map((k) => apps.find((a) => a[0] === k) ?? (LBL[k] ? [k, '', LBL[k], ''] : null)).filter(Boolean) as string[][];
      const PER = 9; this.pageCount = Math.ceil(all.length / PER); this.page = Math.min(this.page, this.pageCount - 1);
      const pg = all.slice(this.page * PER, this.page * PER + PER);
      frame('Mon téléphone', `<div class="apps flat big">${pg.map(([key, , label], n) => `<button data-app="${key}" data-label="${esc(label)}" style="--ac:${appColor(key)};--d:${n * 30}ms"><i style="position:relative;background:${appColor(key)}">${appIcon(key, 60)}${key === 'courrier' && g.amitie.nonLues() ? `<em class="am-point">${g.amitie.nonLues()}</em>` : ''}</i><span>${label}</span></button>`).join('')}</div><div class="ph-dots">${Array.from({ length: this.pageCount }, (_, k) => `<button data-pg="${k}" class="${k === this.page ? 'on' : ''}" aria-label="Page ${k + 1}"></button>`).join('')}</div>`);
      const tt = this.panel.querySelector<HTMLElement>('.ph-title')!;
      this.panel.querySelectorAll<HTMLElement>('[data-label]').forEach((b) => { b.onmouseenter = () => { tt.textContent = b.dataset.label!; this.g.sfx.play('blip'); }; b.onmouseleave = () => (tt.textContent = 'Mon téléphone'); });
      this.panel.querySelectorAll<HTMLElement>('[data-pg]').forEach((b) => (b.onclick = () => { this.page = +b.dataset.pg!; this.g.sfx.play('blip'); this.openPhoneApp('', 'pg'); }));
      this.panel.querySelector<HTMLElement>('.ph-body')!.onwheel = (e) => { const d = Math.sign(e.deltaY); if (d && this.page + d >= 0 && this.page + d < this.pageCount) { this.page += d; this.openPhoneApp('', 'pg'); } };
      this.panel.querySelectorAll<HTMLElement>('[data-app]').forEach((b) => (b.onclick = () => this.openPhoneApp(b.dataset.app!))); return;
    }
    if (app === 'keys22') { frame('Commandes', '<p><b>I</b> Sac · <b>Tab</b> Outils · <b>T</b> Téléphone</p><p><b>Espace</b> Interagir, acheter ou s’asseoir</p><p><b>X</b> Ranger le meuble devant soi</p><p><b>M</b> Aménager · <b>Espace</b> Prendre ou poser · <b>R</b> Tourner · <b>Échap</b> Annuler</p><p>En boutique, vise un objet central et appuie sur Espace. Bastien rachète les objets et vend des plans. Lison vend les graines.</p>'); return; }
    if (app === 'catalogue22') {
      let page = 0; const all = [...ITEMS].sort((a, b) => (a.kind === 'furniture' ? 0 : 1) - (b.kind === 'furniture' ? 0 : 1) || a.name.localeCompare(b.name, 'fr'));
      const draw = () => { const max = Math.ceil(all.length / 9);
        frame('Catalogue', `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">${all.slice(page * 9, page * 9 + 9).map((x) => `<div class="card" style="font-size:12px;padding:4px">${thumb(x.id)}<b>${esc(x.name)}</b></div>`).join('')}</div><button class="btn prev22">‹</button> ${page + 1} / ${max} <button class="btn next22">›</button>`);
        this.panel.querySelector<HTMLElement>('.prev22')!.onclick = () => { page = (page + max - 1) % max; draw(); };
        this.panel.querySelector<HTMLElement>('.next22')!.onclick = () => { page = (page + 1) % max; draw(); }; };
      draw(); return;
    }
    if (app === 'carte') { this.pageCount = 1; frame('Carte de l\'île', `<canvas class="map" width="${W * 6}" height="${H * 6}"></canvas><p class="small center">Toi en corail · ta maison en jaune · tes amis en orange</p>`); this.drawMap(this.panel.querySelector('canvas')!); return; }
    if (app === 'demandes') { this.pageCount = 1; const jobs = g.jobs();
      frame('Demandes', `<div class="note"><b>Mme Brindille</b><p>${esc(g.questSummary())}</p></div>
        <h4 class="ph-h">Petits boulots du jour</h4>${jobs.length ? `<div class="jb-list">${jobs.map((j) => `<div class="jb ${j.done ? 'done' : ''}">${PORTRAITS[j.v.species] ? `<img class="jb-ava" src="${PORTRAITS[j.v.species]}" alt="">` : ''}<div class="jb-t"><b>${esc(j.v.name)}</b><small>voudrait</small></div><div class="jb-it">${thumb(j.id)}<span>${esc(itemDef(j.id).name)}<i>×${j.n}</i></span></div>${j.done ? `<span class="jb-ok">${icon('check', 14)} Fait</span>` : `<span class="jb-pay">${icon('coin', 16)}${money(j.pay)}</span>`}</div>`).join('')}</div>` : '<p class="small">Quand des habitants vivront sur l\'île, ils te proposeront des petits boulots payés en Poufs.</p>'}`); return; }
    if (app === 'joueurs') {
      this.pageCount = 1; const sh: any = g.shared; const names: Record<string, string> = { ...(sh.names ?? {}) }; for (const [id, r] of g.remotes) names[id] = r.name;
      const others = Object.keys(names).filter((id) => id !== g.net.me); const mine: string[] = (sh.perms ?? {})[g.net.me] ?? [];
      const couple = sh.couple as string[] | null;
      const n = g.net; const last = esc(localStorage.getItem('ile-dernier-code') ?? '');
      const duo = n.mode === 'claude' ? `<p class="small">${n.online ? 'Connecté·e à l\'île partagée (jusqu\'à 8 joueurs).' : 'Mode solo.'}</p>`
        : n.mode === 'host' ? `<div class="note"><b>Ton île est ${n.online ? 'ouverte' : 'en cours d\'ouverture…'}</b><p>Code à donner à ton amie : <b class="duo-code">${esc(n.code)}</b></p><p class="small">Elle ouvre le même fichier du jeu sur son ordinateur, puis téléphone, appli Joueurs, « Rejoindre », et tape ce code. Ton île reste ouverte tant que ton jeu est lancé.</p><button class="btn soft sm" data-net="close">Fermer mon île</button></div>`
        : n.mode === 'guest' ? `<div class="note"><b>Tu es sur l'île de ${esc(n.hostName || 'ton amie')}</b><p class="small">Code ${esc(n.code)} · ${n.online ? 'connecté·e' : 'connexion perdue, on réessaie…'}. Ce que tu gagnes ici reste ici ; ta propre île t'attend.</p><button class="btn soft sm" data-net="leave">Revenir sur mon île</button></div>`
        : `<div class="note"><b>Jouer à deux, chacun sur son ordinateur</b><p class="small">L'une ouvre son île et reçoit un code ; l'autre rejoint avec ce code. Il faut internet, et le même fichier du jeu des deux côtés.</p>
            <p><button class="btn sm" data-net="open">Ouvrir mon île à une amie</button></p>
            <p><input class="duo-in" maxlength="8" placeholder="Code de l'île" value="${last}" style="width:9em;text-transform:uppercase"> <button class="btn soft sm" data-net="join">Rejoindre</button></p></div>`;
      frame('Joueurs', `${duo}
        <div class="plist"><div>${PORTRAITS[s.look?.species] ? `<img class="pl-ava" src="${PORTRAITS[s.look.species]}" alt="">` : icon('person', 22)}<b>${esc(s.name)}</b><span>toi</span></div>
        ${others.map((id) => `<div>${icon('people', 22)}<b>${esc(names[id])}</b><span>${g.remotes.has(id) ? 'sur l\'île' : 'absent·e'}${couple?.includes(id) && couple.includes(g.net.me) ? ' · maison commune' : ''}</span><button class="btn ${mine.includes(id) ? '' : 'soft'} sm" data-perm="${id}">${mine.includes(id) ? icon('check', 16) + ' Accès donné' : 'Donner l\'accès'}</button>${n.mode === 'host' ? `<button class="btn ${g.rightsOf(id) === 'visite' ? 'soft' : ''} sm" data-droit="${id}" title="Modifier l'île : construire, poser, couper, creuser">${g.rightsOf(id) === 'visite' ? 'Visite seulement' : icon('check', 16) + ' Peut modifier l\'île'}</button>` : ''}</div>`).join('') || '<p class="small">Personne d\'autre n\'est encore venu sur ton île.</p>'}</div>
        <p class="small">L'accès permet d'entrer chez toi, d'ouvrir tes coffres et de déplacer tes meubles.${n.mode === 'host' ? ' « Visite seulement » : ton amie se promène, cueille et pêche, mais ne peut rien construire ni changer sur ton île.' : ''}${n.mode === 'guest' ? (g.rightsOf(n.me) === 'visite' ? ' Tu es en visite : tu peux te promener, cueillir et pêcher, mais pas modifier cette île.' : ' Tu peux modifier cette île comme ton amie.') : ''}</p>`);
      this.panel.querySelectorAll<HTMLElement>('[data-droit]').forEach((b) => (b.onclick = () => { const id = b.dataset.droit!; const R = sh.rights ?? (sh.rights = {}); if (R[id] === 'visite') delete R[id]; else R[id] = 'visite'; g.pushShared(); this.openPhoneApp('joueurs', 'x'); }));
      this.panel.querySelectorAll<HTMLElement>('[data-net]').forEach((b) => (b.onclick = () => {
        const a = b.dataset.net;
        if (a === 'open') { n.openIsland(); this.openPhoneApp('joueurs', 'x'); }
        else if (a === 'close') { n.closeIsland(); this.toast('Ton île est fermée. Tu joues en solo.'); setTimeout(() => this.openPhoneApp('joueurs', 'x'), 400); }
        else if (a === 'join') { const c = (this.panel.querySelector<HTMLInputElement>('.duo-in')?.value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 4) return this.toast('Écris le code que ton amie t\'a donné.'); if (c === n.code || c === localStorage.getItem('ile-code')) return this.toast('Ça, c\'est le code de ton île !'); g.persist(); localStorage.setItem('ile-rejoindre', c); this.toast('On part sur l\'île de ton amie…', true); setTimeout(() => location.reload(), 900); }
        else if (a === 'leave') { g.persist(); n.leaveIsland(); this.toast('Retour sur ton île…', true); setTimeout(() => location.reload(), 900); }
      }));
      const inp = this.panel.querySelector<HTMLInputElement>('.duo-in'); if (inp) { inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') this.panel.querySelector<HTMLElement>('[data-net="join"]')?.click(); }; inp.onkeyup = (e) => e.stopPropagation(); }
      this.panel.querySelectorAll<HTMLElement>('[data-perm]').forEach((b) => (b.onclick = () => { const id = b.dataset.perm!; const P = sh.perms ?? (sh.perms = {}); const l: string[] = P[g.net.me] ?? (P[g.net.me] = []); const i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else l.push(id); g.pushShared(); this.openPhoneApp('joueurs', 'x'); }));
      return;
    }
    if (app === 'relief') {
      this.pageCount = 1;
      frame('Paysage', `<p>Vise une case libre devant toi. Espace modifie la case, Échap quitte le mode.</p><div class="apps">${[['eau', 'Creuser une rivière'], ['terre', 'Combler l’eau'], ['haut', 'Monter le sol'], ['bas', 'Abaisser le sol'], ['rampe', 'Retirer une rampe'], ['annuler', 'Sol d’origine']].map(([id, label]) => `<button data-sol="${id}"><i style="background:#e4f1dc">${ileIcon(id, 40)}</i><span>${label}</span></button>`).join('')}</div>`);
      this.panel.querySelectorAll<HTMLElement>('[data-sol]').forEach((b) => (b.onclick = () => { if (g.interior || g.where !== 'home') return this.toast('Ça se fait dehors, sur ton île.'); (g as any).startPlacing('relief', b.dataset.sol); }));
      return;
    }
    if (app === 'pieces20') {
      frame('Ma maison', `<div class="apps">${[['', 'Séjour'], ['atelier', 'Atelier'], ['haut', 'Étage']].map(([id, label]) => `<button data-piece="${id}"><i style="background:#e5c494">${icon('house' as any, 30)}</i><span>${label}</span></button>`).join('')}</div>`);
      this.panel.querySelectorAll<HTMLElement>('[data-piece]').forEach((b) => (b.onclick = () => (g as any).changeRoom20(b.dataset.piece)));
      return;
    }
    if (app === 'projets') { this.pageCount = 1; const can = g.has('chemins'); frame('Construire', can ? `<p class="small bt-h">Choisis un motif, puis appuie sur ${this.root.classList.contains('tactile') ? 'le bouton A' : 'Espace'} devant toi.</p><div class="bt-grid">${Object.entries(PATHS).filter(([k]) => k === 'terre' || g.has(k)).map(([k, p]) => `<button class="bt-cell" data-path="${k}">${pathIcon(p.color, p.color2, p.pat ?? 0, 72)}<span>${p.name}</span></button>`).join('')}${g.has('clotures') ? `<button class="bt-cell" data-fence="1">${upIcon('clotures', 72)}<span>Clôture</span></button>` : ''}</div>` : '<div class="note">Débloque le <b>permis de chemins</b> à la mairie pour tracer des chemins !</div>'); this.panel.querySelectorAll<HTMLElement>('[data-path]').forEach((b) => (b.onclick = () => g.startPlacing('path', b.dataset.path!))); this.panel.querySelector<HTMLElement>('[data-fence]')?.addEventListener('click', () => g.startPlacing('fence', 'bois')); return; }
    if (app === 'encyclo' || app === 'musee') {
      const tab = (this as any).encTab ?? 'fish';
      const arr = app === 'musee' ? MUSEUM_IDS.map((id) => ({ id, name: itemDef(id).name, got: !!g.shared.museum[id], sub: g.shared.museum[id] ? 'don de ' + g.shared.museum[id] : '' })) : (tab === 'fish' ? FISH : BUGS).map((c) => ({ id: c.id, name: c.name, got: s.caught.includes(c.id), sub: c.seasons.map((x) => SEASON_LABEL[x].slice(0, 3)).join(' ') + (c.night ? ' · nuit' : '') + (c.hours ? ' · ' + hoursLabel(c) : '') + ' · ' + rarity(c), now: c.seasons.includes(se) && hourOk(c, gameTime().h) }));
      const p = paged(arr.map((c: any) => ({ cls: (c.got ? 'got' : '') + (c.now ? ' now' : ''), html: `${c.got ? thumb(c.id) : `<div class="sil">${thumb(c.id)}</div>`}<div class="ctitle">${c.got ? esc(c.name) : '???'}</div><small>${esc(c.sub)}</small>` })), 3, 3);
      frame(app === 'musee' ? `Musée · ${Object.keys(g.shared.museum).length}/${MUSEUM_IDS.length}` : 'Encyclopédie', (app === 'encyclo' ? `<nav class="tabs small"><button data-et="fish" class="${tab === 'fish' ? 'on' : ''}">Poissons</button><button data-et="bug" class="${tab === 'bug' ? 'on' : ''}">Insectes</button></nav>` : '') + p.html); p.bind();
      this.panel.querySelectorAll<HTMLElement>('[data-et]').forEach((b) => (b.onclick = () => { (this as any).encTab = b.dataset.et; this.page = 0; this.openPhoneApp(app, 'x'); })); return;
    }
    if (app === 'catalogue') {   // tout le mobilier et la déco extérieure, en vignettes 3D ; commande livrée dans le sac
      const tab = (this as any).catTab ?? 'in'; const hx = (c: number) => '#' + c.toString(16).padStart(6, '0');
      const nav = `<nav class="tabs small"><button data-ct="in" class="${tab === 'in' ? 'on' : ''}">Intérieur</button><button data-ct="out" class="${tab === 'out' ? 'on' : ''}">Extérieur</button><button data-ct="murs" class="${tab === 'murs' ? 'on' : ''}">Murs, sols, rideaux</button><button data-ct="all" class="${tab === 'all' ? 'on' : ''}">Tout</button></nav>`;
      if (tab === 'murs') {
        const hb = g.island?.buildings.find((b: any) => b.kind === 'house' && b.owner === g.net.me); const st = hb ? (g.edits['style:' + hb.id] ?? {}) : {};
        const pick = (patch: any, price: number, nm: string) => { if (!hb) return this.toast('Il te faut d\'abord une maison !'); if (g.save.money < price) return this.toast('Il te manque quelques Poufs.'); g.save.money -= price; g.net.edit('style:' + hb.id, { ...(g.edits['style:' + hb.id] ?? {}), ...patch }); this.refresh(); g.persist(); this.toast(`${nm} posé chez toi !`); this.openPhoneApp('catalogue', 'x'); };
        const cards = [...WALLPAPERS.map((w, k) => ({ cls: st.wall === k || (st.wall == null && k === 0) ? 'own' : '', get html() { return `<div class="wallprev" style="background:url(${vignette(false, w[1], w[2], w[3])}) center/cover"></div><div class="ctitle">Mur · ${esc((w[0] as any))}</div><small>${w[4] ? money((w[4] as any)) + ' Poufs' : 'gratuit'}</small>`; }, on: () => pick({ wall: k }, (w[4] as any), 'Papier peint ' + w[0]) })),
          ...FLOORINGS.map((f, k) => ({ cls: st.floor === k || (st.floor == null && k === 0) ? 'own' : '', get html() { return `<div class="wallprev" style="background:url(${vignette(true, f[1], f[2], f[4])}) center/cover"></div><div class="ctitle">Sol · ${esc((f[0] as any))}</div><small>${f[3] ? money((f[3] as any)) + ' Poufs' : 'gratuit'}</small>`; }, on: () => pick({ floor: k }, (f[3] as any), 'Sol ' + f[0]) })),
          ...CURTAIN_CHOICES.map(([nm, c, pr], k) => ({ cls: st.curtain === k ? 'own' : '', get html() { const h = '#' + c.toString(16).padStart(6, '0'); return `<div class="wallprev" style="background:repeating-linear-gradient(90deg, ${h} 0 9px, rgba(0,0,0,0.12) 9px 11px, ${h} 11px 18px), ${h}"></div><div class="ctitle">Rideaux · ${esc(nm)}</div><small>${pr ? money(pr) + ' Poufs' : 'gratuit'}</small>`; }, on: () => pick({ curtain: k }, pr, 'Rideaux ' + nm) }))];
        cards.forEach((c: any) => (c.cls = 'mur ' + c.cls));   // cartes plus hautes (3 × 2) : la vignette de couleur a la place de s'afficher
        const p = paged(cards as any, 3, 2); frame('Catalogue · murs, sols et rideaux', nav + '<p class="small">Touche pour l\'appliquer chez toi.</p>' + p.html); p.bind();
        this.panel.querySelectorAll<HTMLElement>('[data-ct]').forEach((b) => (b.onclick = () => { (this as any).catTab = b.dataset.ct; this.page = 0; this.openPhoneApp('catalogue', 'x'); })); return;
      }
      const list = OBJECTS.filter((o) => tab === 'in' ? /^f_/.test(o.id) || !o.outdoor : tab === 'out' ? o.outdoor && !/^f_/.test(o.id) : true).filter((o, i, a) => a.findIndex((x) => x.id === o.id) === i);
      const p = paged(list.map((o) => ({ html: `${thumb(o.id)}<div class="ctitle">${esc(o.name)}</div><small>${icon('coin', 14)} ${money(o.price)}</small>`, on: () => { if (g.save.money < o.price) return this.toast('Il te manque quelques Poufs pour commander.'); if (!g.give(o.id)) return this.toast('Ton sac est plein.'); g.save.money -= o.price; this.refresh(); g.persist(); this.toast(`${o.name} commandé : il t'attend dans ton sac.`); } }) as any), 3, 3);
      frame(`Catalogue · ${list.length} objets`, nav + `<p class="small">Touche un objet pour le commander.</p>` + p.html); p.bind();
      this.panel.querySelectorAll<HTMLElement>('[data-ct]').forEach((b) => (b.onclick = () => { (this as any).catTab = b.dataset.ct; this.page = 0; this.openPhoneApp('catalogue', 'x'); })); fillThumbs(this.panel); return;
    }
    if (app === 'amis' || app === 'courrier') return appAmis(this, app, sub, { frame, paged, retour: () => this.openPhoneApp(app, 'x') });
    if (app === 'garde') {
      const L = s.look; const tab = (this as any).gTab ?? 'tenue'; const o: any[] = [...(L.outfit ?? ['none', 0x78bef0, 0xffffff, 'uni'])];
      const upd = (f: (o: any[]) => void) => { const L2 = { ...s.look }; const oo: any[] = [...(L2.outfit ?? ['tshirt', 0x78bef0, 0xffffff, 'uni'])]; while (oo.length < 4) oo.push(oo.length === 2 ? 0xffffff : 'uni'); f(oo); (L2 as any).outfit = oo[0] === 'none' ? undefined : oo; g.setLook(L2); this.openPhoneApp('garde', 'x'); };
      let body = `<nav class="tabs small">${[['tenue', 'Tenue'], ['motif', 'Motif'], ['couleurs', 'Couleurs'], ['acc', 'Accessoire']].map(([k, l]) => `<button data-gt="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</nav>`;
      const LK = (over: any) => ({ species: L.species, ...over });
      if (tab === 'tenue') body += `<div class="gr-grid">${OUTFITS.filter((x) => (s.outfits ?? []).includes(x.id)).map((x) => `<button data-of="${x.id}" class="gr-cell ${x.id === (o[0] ?? 'none') ? 'on' : ''}">${x.id === 'none' ? '<i class="gr-none"></i>' : `<img src="${lookThumb(LK({ outfit: [x.id, o[1] ?? 0x78bef0, o[2] ?? 0xffffff, o[3] ?? 'uni'], acc: [] }))}" alt="">`}<span>${esc(x.name)}</span></button>`).join('')}</div>`;
      if (tab === 'motif') body += `<div class="chips">${PATTERNS.map(([k, l]) => `<button data-pat="${k}" class="${k === (o[3] ?? 'uni') ? 'on' : ''}">${l}</button>`).join('')}</div>`;
      if (tab === 'couleurs') body += `<p class="small">Couleur principale</p><div class="swatches">${COLORS.map((c) => `<button data-c1="${c}" class="${c === o[1] ? 'on' : ''}" style="background:${hex(c)}"></button>`).join('')}</div><p class="small">Deuxième couleur</p><div class="swatches">${COLORS.map((c) => `<button data-c2="${c}" class="${c === o[2] ? 'on' : ''}" style="background:${hex(c)}"></button>`).join('')}</div>`;
      if (tab === 'acc') { const A = L.acc?.[0]; body += `<div class="gr-grid"><button data-acc="none" class="gr-cell ${!L.acc?.length ? 'on' : ''}"><i class="gr-none"></i><span>Aucun</span></button>${ACCS.filter((a) => (s.accs ?? []).includes(a.id) || ['bow', 'glasses'].includes(a.id)).map((a) => `<button data-acc="${a.id}" class="gr-cell ${A?.[0] === a.id ? 'on' : ''}"><img src="${lookThumb(LK({ outfit: undefined, acc: [[a.id, /glasses/.test(a.id) ? 0x3c322e : (A?.[0] === a.id ? A[1] : (o[1] ?? 0xf0705f))]] }), a.id !== 'scarf')}" alt=""><span>${esc(a.name)}</span></button>`).join('')}</div>`;
        if (A) body += `<p class="small">Couleur de l'accessoire</p><div class="swatches">${[...COLORS, 0x3c322e, 0xd2aa46].map((c) => `<button data-ac="${c}" class="${c === A[1] ? 'on' : ''}" style="background:${hex(c)}"></button>`).join('')}</div>${A[0] === 'scarf' ? `<p class="small">Motif de l'écharpe</p><div class="chips">${PATTERNS.map(([k, l]) => `<button data-apat="${k}" class="${k === (A[2] ?? 'rayures') ? 'on' : ''}">${l}</button>`).join('')}</div>` : ''}`;
        body += `<p class="small">D'autres accessoires chez Lison !</p>`; }
      this.pageCount = 1; frame('Garde-robe', body);
      this.panel.querySelectorAll<HTMLElement>('[data-gt]').forEach((b) => (b.onclick = () => { (this as any).gTab = b.dataset.gt; this.openPhoneApp('garde', 'x'); }));
      this.panel.querySelectorAll<HTMLElement>('[data-of]').forEach((b) => (b.onclick = () => upd((x) => (x[0] = b.dataset.of))));
      this.panel.querySelectorAll<HTMLElement>('[data-pat]').forEach((b) => (b.onclick = () => upd((x) => (x[3] = b.dataset.pat))));
      this.panel.querySelectorAll<HTMLElement>('[data-c1]').forEach((b) => (b.onclick = () => upd((x) => (x[1] = +b.dataset.c1!))));
      this.panel.querySelectorAll<HTMLElement>('[data-c2]').forEach((b) => (b.onclick = () => upd((x) => (x[2] = +b.dataset.c2!))));
      this.panel.querySelectorAll<HTMLElement>('[data-acc]').forEach((b) => (b.onclick = () => { const L2 = { ...s.look }; (L2 as any).acc = b.dataset.acc === 'none' ? [] : [[b.dataset.acc!, /glasses/.test(b.dataset.acc!) ? 0x3c322e : (L2.outfit?.[1] ?? 0xf0705f)]]; g.setLook(L2); this.openPhoneApp('garde', 'x'); }));
      const updAcc = (f: (a: any[]) => void) => { const L2 = { ...s.look }; const a: any[] = [...((L2.acc ?? [])[0] ?? [])]; if (!a.length) return; f(a); (L2 as any).acc = [a]; g.setLook(L2); this.openPhoneApp('garde', 'x'); };
      this.panel.querySelectorAll<HTMLElement>('[data-ac]').forEach((b) => (b.onclick = () => updAcc((a) => (a[1] = +b.dataset.ac!))));
      this.panel.querySelectorAll<HTMLElement>('[data-apat]').forEach((b) => (b.onclick = () => updAcc((a) => (a[2] = b.dataset.apat))));
    }
  }
  drawMap(c: HTMLCanvasElement) {
    const isl = this.g.island; const trees: [number, number, string][] = [];
    for (const t of isl.things.values()) if (t.type === 'tree') trees.push([t.i, t.j, t.data?.kind ?? 'round']);
    const COL: Record<string, string> = { house: '#f08a5a', mairie: '#5fa8d8', musee: '#a98ee0', boutique: '#7cc25a', tente: '#3fa98c', aeroport: '#4a8fd1' };
    const blds = isl.buildings.map((b: any) => { const c = toCell(b.door.x, b.door.z - b.h / 2); return { i: c.i, j: c.j, w: b.w, h: b.h, col: b.kind === 'house' && b.owner === this.g.net.me ? '#ffc94a' : COL[b.kind] ?? '#c98a5c' }; });
    const { P } = paintCurrent(c, { trees, buildings: blds }); const x = c.getContext('2d')!;
    for (const r of this.g.remotes.values()) { const p = toCell(r.toy.root.position.x, r.toy.root.position.z); const [px, py] = P(p.i, p.j); pin(x, px, py, '#f0a050', r.name); }
    const me = toCell(this.g.pos.x, this.g.pos.z); const [px, py] = P(me.i, me.j); pin(x, px, py, '#f07f72', 'Toi');
  }
}

// ---------- écrans d'accueil (plein écran, sans défilement) ----------
/** le maire propose quatre îles : on en choisit une et on lui donne un nom */
export function islandPicker(onDone: (cfg: { seed: number; name: string }) => void) {
  const wrap = h('div', 'screen picker');
  // 4 îles bien différentes : on écarte une île qui ressemble trop (mêmes rivières, collines, forme) à une déjà choisie
  const seeds: number[] = []; const sigs: any[] = [];
  for (let t = 0; t < 70 && seeds.length < 6; t++) { const sd = 1 + Math.floor(Math.random() * 99999); const s = islandSig(sd);
    const diff = (o: any) => (o.rivers !== s.rivers ? 1 : 0) + (o.hills !== s.hills ? 1 : 0) + (o.shape !== s.shape ? 1 : 0) + ((o.ponds > 0) !== (s.ponds > 0) ? 1 : 0);
    if (sigs.every((o) => diff(o) >= (t < 45 ? 2 : 1))) { seeds.push(sd); sigs.push(s); } }
  while (seeds.length < 6) seeds.push(1 + Math.floor(Math.random() * 99999));
  wrap.innerHTML = `<div class="pk-panel"><div class="pk-bar"><span class="pk-logo">${icon('leaf', 26)}</span>Agence Brindille</div><h1 class="pk-title">Choisis ton île !</h1>
  <div class="isles">${seeds.map((_, n) => `<button class="isle" data-n="${n}"><div class="isle-map"><canvas width="460" height="410"></canvas><i class="pin">${icon('check', 22)}</i></div><span class="isle-lbl">Île ${['du Matin', 'des Galets', 'aux Lucioles', 'du Vent', 'des Coquillages', 'aux Mûres'][n]}</span></button>`).join('')}</div><div class="pk-bar low"></div></div>
  <div class="sc-foot"><label class="field">${icon('map', 24)}<input id="inm" maxlength="24" placeholder="Nom de ton île" value="Petite Île à Deux"></label><select class="btn" aria-label="Drapeau" id="flag22"><option value="0">Vague turquoise</option><option value="1">Soleil corail</option><option value="2">Sapin émeraude</option><option value="3">Lune indigo</option></select><button class="btn more">${icon('leaf', 20)} D'autres îles</button><button class="btn big go" disabled>Choisir cette île ${icon('right', 22)}</button></div>`;
  document.body.append(wrap); backdrop(wrap);
  wrap.querySelectorAll<HTMLCanvasElement>('.isle canvas').forEach((c, n) => setTimeout(() => { paintIsland(c, seeds[n]); c.parentElement!.classList.add('ready'); }, 60 + n * 30));
  let pick = -1; const go = wrap.querySelector<HTMLButtonElement>('.go')!;
  wrap.querySelectorAll<HTMLElement>('.isle').forEach((b) => (b.onclick = () => { pick = +b.dataset.n!; wrap.querySelectorAll('.isle').forEach((x) => x.classList.toggle('on', x === b)); go.disabled = false; }));
  go.onclick = () => { if (pick < 0) return; const name = (wrap.querySelector('#inm') as HTMLInputElement).value.trim().slice(0, 24) || 'Petite Île à Deux'; const flag22 = Number((wrap.querySelector('#flag22') as HTMLSelectElement).value); wrap.remove(); onDone({ seed: seeds[pick], name, flag22 } as any); };
  wrap.querySelector<HTMLButtonElement>('.more')!.onclick = () => { wrap.remove(); islandPicker(onDone); };
}
export function creator(onDone: (name: string, look: any) => void, current?: { name: string; look: any }) {
  const wrap = h('div', 'screen creator2');
  const o = current?.look?.outfit;
  const LIST = PLAYABLE.filter((q) => !['fawn', 'axolotl', 'duckling'].includes(q.id));   // 18 animaux : la grille est pleine
  let sp = current?.look?.species ?? 'fox', outfit = o?.[0] ?? 'tshirt', col = o?.[1] ?? 0x78bef0, col2 = o?.[2] ?? 0xffffff, pat = o?.[3] ?? 'uni', acc = current?.look?.acc?.[0]?.[0] ?? 'none';
  let tab = 'animal';
  const BASE = [['tshirt', 'T-shirt'], ['dress', 'Robe'], ['overalls', 'Salopette'], ['sweater', 'Pull'], ['hoodie', 'Sweat'], ['shirt', 'Chemise'], ['skirtset', 'Jupe plissée'], ['none', 'Rien']] as [string, string][];
  const ACC_LIST: [string, string][] = [['none', 'Rien'], ['strawhat', 'Chapeau de paille'], ['cap', 'Casquette'], ['beanie', 'Bonnet'], ['bow', 'Nœud'], ['glasses', 'Lunettes'], ['flowercrown', 'Couronne'], ['scarf', 'Écharpe'], ['beret', 'Béret'], ['bucket', 'Bob'], ['sunhat', 'Capeline']];
  wrap.innerHTML = `<div class="c2-bg"></div><div class="c2-stage"><canvas width="560" height="620"></canvas>
     <label class="c2-name"><small>Je m'appelle</small><input id="nm" maxlength="16" value="${esc(current?.name ?? '')}" placeholder="Ton prénom"></label></div>
   <div class="c2-panel"><div class="c2-top"><span class="c2-leaf"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M5 19c0-9 6-14 15-14-1 9-6 15-15 14z" fill="#78c050"/><path d="M6 18c3-4 6-7 10-9" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg></span>${current ? 'Mon look' : 'Passeport d\'île'}</div>
   <nav class="c2-tabs"></nav><div class="c2-body"></div><button class="c2-go">${current ? 'Valider' : 'C\'est parti !'}</button></div>`;
  document.body.append(wrap);
  const cv = wrap.querySelector<HTMLCanvasElement>('.c2-stage canvas')!; const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true;
  const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xffffff, 0xd8c8a8, 1.15)); const dl = new THREE.DirectionalLight(0xfff4e4, 1.6); dl.position.set(2, 4, 3); dl.castShadow = true; dl.shadow.mapSize.set(1024, 1024); dl.shadow.radius = 5; scene.add(dl);
  // socle en bois clair, bord arrondi, ombre douce
  const ped = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0xd9b07a, roughness: 0.7 }), top = new THREE.MeshStandardMaterial({ color: 0xf4e6c8, roughness: 0.8 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.14, 48), wood); base.position.y = -0.07; base.receiveShadow = true; ped.add(base);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.6, 0.02, 48), top); disc.position.y = 0.005; disc.receiveShadow = true; ped.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.022, 10, 64), wood); rim.rotation.x = Math.PI / 2; rim.position.y = 0.012; ped.add(rim); scene.add(ped);
  const cam = new THREE.PerspectiveCamera(27, 560 / 620, 0.1, 20); cam.position.set(0, 1.15, 3.9); cam.lookAt(0, 0.42, 0);
  let toy: Toy | null = null; let alive = true; let spin = 0.3, drag = false, lx = 0;
  cv.addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', (e) => { if (drag) { spin += (e.clientX - lx) * 0.012; lx = e.clientX; } }); cv.addEventListener('pointerup', () => (drag = false));
  const look = (over: any = {}) => { const L = { species: sp, outfit: outfit === 'none' ? undefined : [outfit, col, col2, pat], acc: acc === 'none' ? [] : [[acc, acc === 'glasses' ? 0x3c322e : col]], ...over }; return L; };
  const rebuild = () => { if (toy) scene.remove(toy.root); toy = new Toy(look() as any); toy.root.traverse((m: any) => { if (m.isMesh) m.castShadow = true; }); scene.add(toy.root); toy.act('wave'); toy.setMood('happy', 1.2); };
  // vignettes rendues sur TON animal (tenues, accessoires), mises en cache
  const thumbs = new Map<string, string>(); const tcam = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
  const thumb = (key: string, L: any, headOnly: boolean) => { const k = sp + ':' + key + ':' + col + ':' + col2 + ':' + pat; if (thumbs.has(k)) return thumbs.get(k)!;
    const t = new Toy(L); t.update(0.016); const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0xd8c8a8, 1.2)); const d2 = new THREE.DirectionalLight(0xffffff, 1.5); d2.position.set(2, 3, 4); sc.add(d2); sc.add(t.root); t.root.rotation.y = -0.35;
    if (headOnly) { tcam.position.set(0.3, 0.95, 1.55); tcam.lookAt(0, 0.7, 0); } else { tcam.position.set(0.35, 0.75, 2.6); tcam.lookAt(0, 0.45, 0); }
    const W0 = cv.width, H0 = cv.height; r.setSize(160, 160, false); r.setClearColor(0, 0); r.render(sc, tcam); const url = cv.toDataURL('image/png'); r.setSize(W0, H0, false); thumbs.set(k, url); return url; };
  const tabsEl = wrap.querySelector('.c2-tabs')!, body = wrap.querySelector<HTMLElement>('.c2-body')!;
  const TABS: [string, string][] = [['animal', 'Animal'], ['tenue', 'Tenue'], ['couleurs', 'Couleurs'], ['acc', 'Accessoire']];
  const draw = () => {
    tabsEl.innerHTML = TABS.map(([k, l]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('');
    tabsEl.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.tab!; draw(); }));
    if (tab === 'animal') body.innerHTML = `<div class="c2-grid g6">${LIST.map((q) => `<button data-sp="${q.id}" class="cell ${q.id === sp ? 'on' : ''}"><img src="${PORTRAITS[q.id] ?? ''}" alt=""><span>${esc(q.label)}</span></button>`).join('')}</div>`;
    if (tab === 'tenue') body.innerHTML = `<div class="c2-grid g3 tall">${BASE.map(([k, l]) => `<button data-of="${k}" class="cell ${k === outfit ? 'on' : ''}">${k === 'none' ? '<i class="c2-none">Aucune</i>' : `<img src="${thumb('of:' + k, look({ outfit: [k, col, col2, pat], acc: [] }), false)}" alt="">`}<span>${l}</span></button>`).join('')}</div>`;
    if (tab === 'couleurs') { const sw = (cur: number, key: string) => `<div class="c2-sws">${COLORS.map((c) => `<button data-${key}="${c}" class="${c === cur ? 'on' : ''}" style="background:${hex(c)}"></button>`).join('')}</div>`;
      body.innerHTML = `<h3>Couleur principale</h3>${sw(col, 'c')}<h3>Motif</h3><div class="c2-pats">${PATTERNS.map(([k, l]) => `<button data-pat="${k}" class="${k === pat ? 'on' : ''}"><b class="pt-${k}" style="--a:${hex(col)};--b:${hex(col2)}"></b><span>${l}</span></button>`).join('')}</div><h3>Couleur du motif</h3>${sw(col2, 'c2')}`; }
    if (tab === 'acc') body.innerHTML = `<div class="c2-grid g4 tall">${ACC_LIST.map(([k, l]) => `<button data-ac="${k}" class="cell ${k === acc ? 'on' : ''}">${k === 'none' ? '<i class="c2-none">Rien</i>' : `<img src="${thumb('ac:' + k, look({ outfit: undefined, acc: [[k, k === 'glasses' ? 0x3c322e : col]] }), k !== 'scarf')}" alt="">`}<span>${l}</span></button>`).join('')}</div>`;
    const bind = (sel: string, f: (v: string) => void) => body.querySelectorAll<HTMLElement>(sel).forEach((b) => (b.onclick = () => { f(Object.values(b.dataset)[0]!); rebuild(); draw(); }));
    bind('[data-sp]', (v) => (sp = v)); bind('[data-of]', (v) => (outfit = v)); bind('[data-pat]', (v) => (pat = v)); bind('[data-c]', (v) => (col = +v)); bind('[data-c2]', (v) => (col2 = +v)); bind('[data-ac]', (v) => (acc = v));
  };
  rebuild(); requestAnimationFrame(draw);
  const clock = new THREE.Clock(); const loop = () => { if (!alive) return; requestAnimationFrame(loop); const dt = clock.getDelta(); if (!drag) spin += dt * 0.35; if (toy) { toy.root.rotation.y = spin; toy.update(dt); } r.setClearColor(0, 0); r.render(scene, cam); };
  loop();
  // confirmation avant de partir
  wrap.querySelector<HTMLElement>('.c2-go')!.onclick = () => {
    const nm = (wrap.querySelector('#nm') as HTMLInputElement).value.trim() || 'Moi';
    const m = h('div', 'c2-confirm', `<div class="c2-card"><h2>${current ? 'Garder ce nouveau look ?' : 'On part à l\'aventure ?'}</h2><p>${current ? 'Tu pourras encore le changer plus tard dans ta maison.' : `<b>${esc(nm)}</b> va s'envoler vers son île. Ton personnage te plaît comme ça ?`}</p>
      <div class="c2-btns"><button class="no">Encore un petit changement</button><button class="yes">${current ? 'Oui, je garde' : 'Oui, c\'est parti !'}</button></div></div>`);
    wrap.append(m); m.querySelector<HTMLElement>('.no')!.onclick = () => m.remove();
    m.querySelector<HTMLElement>('.yes')!.onclick = () => { alive = false; r.dispose(); wrap.remove(); onDone(nm, look()); };
  };
}
