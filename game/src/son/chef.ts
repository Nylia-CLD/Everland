// Le chef d'orchestre de l'ambiance : il regarde où est la joueuse, l'heure, la saison et la météo, puis règle chaque son.
// Lié au jeu par : g.pos / g.outPos, g.camera, g.island (things, falls, fountains, lamps), cell[] (terrain), g.updateLight (heure).
import { cell, idx, inside, toCell, toWorld } from '../world/map';
import { gameTime } from '../core/clock';
import { BOUCLES, SR_AMB, VOIX, rendreBoucle, rendreVague, rendreVoix, type Boucle, type Voix } from './ambiance';

interface Piste { gain: GainNode; pan: StereoPannerNode; src: AudioBufferSourceNode }
interface Lieu { d: number; x: number; z: number }
const TIC = 0.3;   // secondes entre deux réglages (le vrai temps écoulé est mesuré : un PC lent n'espace pas les vagues)
const doux = (a: number, b: number, v: number) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
/** 1 tout près, 0 à partir de r mètres */
const proche = (l: Lieu | null, r: number, plein = 1) => (l ? (1 - doux(plein, r, l.d)) ** 1.5 : 0);
const hasard = (a: number, b: number) => a + Math.random() * (b - a);

export class ChefAmbiance {
  private pistes = new Map<Boucle, Piste>();
  private tampons = new Map<string, AudioBuffer>();
  private filtre!: BiquadFilterNode; private bus!: GainNode; private pret = false;
  private arbres: { x: number; z: number }[] = []; private arbresT = 0; private arbresIle: any = null;
  private vagueT = 2; private voixT = 3; private nuitT = 12; private t = Math.random() * 100; private avant = 0;
  private mer: Lieu | null = null; private riviere: Lieu | null = null; private mare: Lieu | null = null; private cx = 1e9; private cz = 1e9; private terrain: any = null;
  /** dernier état calculé, pour les tests */
  etat: Record<string, number> = {};
  /** force du vent, 0 à 1. window.__vent (0 à 1), s'il existe, commande : ainsi on entend la même brise que celle qui se voit. */
  vent = 0.4;

  constructor(private g: any, private cote: (x: number, z: number) => number, private noter: (n: string, v: number, pan?: number) => void) {
    setInterval(() => { try { this.tic(); } catch (e) { console.error('[son] ambiance', e); } }, TIC * 1000);
  }

  /** monte les bus au premier clic, puis fabrique les sons un par un */
  private monter(c: AudioContext) {
    this.pret = true;
    this.filtre = c.createBiquadFilter(); this.filtre.type = 'lowpass'; this.filtre.frequency.value = 12000; this.filtre.Q.value = 0.4;
    this.bus = c.createGain(); this.bus.gain.value = 0; this.filtre.connect(this.bus).connect(this.g.sfx.ambBus);
    const todo: (() => void)[] = [
      ...BOUCLES.map((b) => () => this.lancer(c, b)),
      ...[0, 1, 2].map((k) => () => { this.tampon(c, 'vague' + k, () => rendreVague(k)); }),
      ...VOIX.flatMap((v) => [0, 1, 2, 3].map((k) => () => { this.tampon(c, v + k, () => rendreVoix(v, k)); })),
    ];
    const suite = () => { const f = todo.shift(); if (!f) return; try { f(); } catch (e) { console.error('[son]', e); } setTimeout(suite, 120); };
    suite();
  }
  private tampon(c: AudioContext, cle: string, f: () => Float32Array) {
    let b = this.tampons.get(cle); if (!b) { const x = f(); b = c.createBuffer(1, x.length, SR_AMB); b.getChannelData(0).set(x); this.tampons.set(cle, b); } return b;
  }
  private lancer(c: AudioContext, b: Boucle) {
    const src = c.createBufferSource(), gain = c.createGain(), pan = c.createStereoPanner(); src.buffer = this.tampon(c, b, () => rendreBoucle(b)); src.loop = true; gain.gain.value = 0;
    src.connect(gain).connect(pan).connect(this.filtre); src.start(0, Math.random() * src.buffer.duration); this.pistes.set(b, { gain, pan, src });
  }
  private regler(b: Boucle, v: number, l?: { x: number; z: number } | null, lent = 0.6) {
    this.etat[b] = v; const p = this.pistes.get(b); if (!p) return; const t = this.g.sfx.ctx.currentTime;
    p.gain.gain.setTargetAtTime(v, t, lent); p.pan.pan.setTargetAtTime(l ? this.cote(l.x, l.z) : 0, t, 0.25);
  }
  private jouer(cle: string, v: number, x: number, z: number, vitesse = 1) {
    const c: AudioContext = this.g.sfx.ctx, b = this.tampons.get(cle); if (!b || v < 0.01) return;
    const s = c.createBufferSource(), gn = c.createGain(), p = c.createStereoPanner(), pan = this.cote(x, z); s.buffer = b; s.playbackRate.value = vitesse; gn.gain.value = v; p.pan.value = pan;
    s.connect(gn).connect(p).connect(this.filtre); s.start(); this.noter(cle, v, pan);
  }

  /** eau la plus proche, sans refaire le calcul tant qu'on ne bouge pas d'une case */
  private chercherEau(x: number, z: number) {
    const o = toCell(x, z); if (o.i === this.cx && o.j === this.cz && this.terrain === this.g.island) return; this.cx = o.i; this.cz = o.j; this.terrain = this.g.island;
    const R = 26, best: Record<string, Lieu | null> = { sea: null, river: null, pond: null }; let mx = 0, mz = 0, mw = 0;
    for (let j = o.j - R; j <= o.j + R; j++) for (let i = o.i - R; i <= o.i + R; i++) {
      if (!inside(i, j)) continue; const k = cell[idx(i, j)]; if (k !== 'sea' && k !== 'river' && k !== 'pond') continue;
      const w = toWorld(i, j), d = Math.hypot(w.x - x, w.z - z); if (d > R) continue;
      if (k === 'sea') { const q = 1 / (4 + d * d); mx += (w.x - x) * q; mz += (w.z - z) * q; mw += q; }
      const b = best[k]; if (!b || d < b.d) best[k] = { d, x: w.x, z: w.z };
    }
    this.riviere = best.river; this.mare = best.pond;
    const s = best.sea; this.mer = s && { d: s.d, x: x + mx / mw * 3, z: z + mz / mw * 3 };   // la mer est large : on prend sa direction moyenne
  }
  private listerArbres() {
    this.arbres = []; for (const t of this.g.island.things.values()) if (t.type === 'tree' && t.data?.kind !== 'stump' && t.mesh) this.arbres.push({ x: t.mesh.position.x, z: t.mesh.position.z });
  }
  private plusProche(l: Iterable<any>, x: number, z: number): Lieu | null { let b: Lieu | null = null; for (const o of l) { const p = o.position ?? o, d = Math.hypot(p.x - x, p.z - z); if (!b || d < b.d) b = { d, x: p.x, z: p.z }; } return b; }

  tic() {
    const g = this.g, S = g.sfx, c: AudioContext | null = S.ctx; if (!c || c.state !== 'running' || !g.started || !g.island) return;
    if (!this.pret) this.monter(c);
    const now = c.currentTime, dt = Math.min(2, Math.max(0, now - (this.avant || now))); this.avant = now; this.t += dt; const dedans = !!g.interior, P = dedans ? g.outPos : g.pos, x = P.x, z = P.z;
    // dans une pièce, on entend l'île à travers les murs ; pendant un dialogue, elle se fait plus discrète
    this.bus.gain.setTargetAtTime(!S.on || document.hidden ? 0 : (dedans ? 0.4 : 1) * (g.ui?.dialogOpen ? 0.7 : 1), now, 0.35);
    this.filtre.frequency.setTargetAtTime(dedans ? 520 : 12000 - 9000 * Math.max(0, Math.min(1, +(window as any).__neige || 0)), now, 0.25);   // la neige qui tombe assourdit tout

    const W = window as any, h: number = W.__forceHour ?? (g.alwaysDay ? 13 : gameTime().h), nuit = 1 - doux(5, 6.5, h) * (1 - doux(18.6, 20, h)), aube = doux(5, 5.8, h) * (1 - doux(8, 9.5, h));
    const neige = g.theme?.ground === 'snow', saison: string = neige ? 'hiver' : g.island.season, pluie = Math.max(0, Math.min(1, +W.__pluie || 0)), flocons = Math.max(0, Math.min(1, +W.__neige || 0));
    this.chercherEau(x, z); this.arbresT -= dt; if (this.arbresT <= 0 || this.arbresIle !== g.island) { this.arbresT = 6; this.arbresIle = g.island; this.listerArbres(); }
    const autour = this.arbres.filter((a) => Math.hypot(a.x - x, a.z - z) < 26), feuillage = Math.min(1, autour.reduce((s, a) => s + 1 / (6 + (a.x - x) ** 2 + (a.z - z) ** 2), 0) * 4);

    // vent : une brise qui va et vient, plus forte au bord de la mer, en hauteur et en hiver
    const brise = 0.5 + 0.3 * Math.sin(this.t * 0.21) + 0.2 * Math.sin(this.t * 0.083 + 2) * Math.sin(this.t * 0.37);
    this.vent = Number.isFinite(W.__vent) ? Math.max(0, Math.min(1, W.__vent)) : brise;
    const mer = proche(this.mer, 24, 2), hauteur = Math.min(1, Math.max(0, P.y) / 4.5);
    this.regler('vent', (0.1 + 0.34 * this.vent) * (0.55 + 0.25 * mer + 0.35 * hauteur + (saison === 'hiver' ? 0.25 : 0)), null, 1.2);
    this.regler('feuilles', this.vent ** 1.5 * feuillage * ({ printemps: 0.7, ete: 0.8, automne: 0.95, hiver: 0.2 } as any)[saison], null, 0.9);
    this.regler('mer', 0.5 * mer, this.mer);
    this.regler('riviere', 0.6 * proche(this.riviere, 13), this.riviere);
    const chute = this.plusProche(g.island.falls ?? [], x, z), jet = this.plusProche(g.island.fountains ?? [], x, z);
    const eauVive = proche(chute, 17), eauJet = 0.45 * proche(jet, 9); this.regler('cascade', Math.max(0.8 * eauVive, eauJet), 0.8 * eauVive >= eauJet ? chute : jet);
    const feu = this.plusProche((g.island.lamps ?? []).filter((l: any) => l.light.intensity > 0 && /barbecue|feu_de_camp/.test(g.island.objs.get(l.id)?.k)).map((l: any) => l.light), x, z);
    this.regler('feu', 0.7 * proche(feu, 8), feu);
    this.regler('grillons', nuit * (1 - pluie) * ({ printemps: 0.25, ete: 0.5, automne: 0.32, hiver: 0 } as any)[saison] * (0.8 + 0.2 * Math.sin(this.t * 0.3)) * (1 - 0.6 * mer), null, 1.5);
    this.regler('pluie', 0.8 * pluie, null, 1.5);

    // les vagues arrivent une par une, chacune un peu ailleurs sur le rivage
    if ((this.vagueT -= dt) <= 0) { this.vagueT = hasard(4.2, 7.5); const m = this.mer; if (m && mer > 0.03) this.jouer('vague' + Math.floor(hasard(0, 3)), 0.85 * mer * hasard(0.7, 1.05), m.x + hasard(-4, 4), m.z + hasard(-4, 4), hasard(0.9, 1.1)); }
    // le jour : oiseaux, surtout à l'aube et au printemps, silencieux sous la pluie ou la neige
    if ((this.voixT -= dt) <= 0) {
      const vie = ({ printemps: 1, ete: 0.75, automne: 0.5, hiver: 0.25 } as any)[saison] * (1 + aube) * (1 - 0.85 * Math.max(pluie, flocons)); this.voixT = hasard(2.2, 6.5) / Math.max(0.25, vie);
      if (nuit < 0.5) {
        const arb = autour.length ? autour[Math.floor(Math.random() * autour.length)] : null;
        const choix: Voix[] = saison === 'hiver' ? ['mesange', 'moineau'] : saison === 'printemps' ? ['merle', 'merle', 'mesange', 'moineau', 'coucou'] : saison === 'ete' ? ['merle', 'moineau', 'mesange', 'tourterelle'] : ['mesange', 'moineau', 'tourterelle'];
        if (this.mer && mer > 0.25 && Math.random() < 0.4) this.chanter('goeland', this.mer.x + hasard(-9, 9), this.mer.z + hasard(-9, 9), x, z, 0.5);
        else if (arb) this.chanter(choix[Math.floor(Math.random() * choix.length)], arb.x, arb.z, x, z, 0.9);
      }
    }
    // la nuit : une chouette de temps en temps, des grenouilles près de l'eau douce à la belle saison
    if ((this.nuitT -= dt) <= 0) {
      this.nuitT = hasard(7, 20);
      if (nuit > 0.6) { const eau = this.mare && (!this.riviere || this.mare.d < this.riviere.d) ? this.mare : this.riviere;
        if ((saison === 'printemps' || saison === 'ete') && eau && eau.d < 14 && Math.random() < 0.7) { this.chanter('grenouille', eau.x, eau.z, x, z, 0.6); this.nuitT *= 0.5; }
        else if (autour.length && Math.random() < 0.45) { const a = autour[Math.floor(Math.random() * autour.length)]; this.chanter('chouette', a.x, a.z, x, z, 0.75); } }
    }
    Object.assign(this.etat, { h, nuit, pluie, brise: this.vent, dedans: +dedans });
  }
  private chanter(v: Voix, ax: number, az: number, x: number, z: number, fort: number) { const d = Math.hypot(ax - x, az - z); this.jouer(v + Math.floor(hasard(0, 4)), fort / (1 + (d / 12) ** 2), ax, az, hasard(0.95, 1.05)); }
}
