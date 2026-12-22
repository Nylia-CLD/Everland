// Le musicien : choisit l'air selon la saison, l'heure ou le bâtiment, passe de l'un à l'autre en douceur,
// et laisse un silence entre deux tours pour qu'on entende l'île.
import { gameTime } from '../core/clock';
import { AIRS, partition, type Instr, type Moment, type Note } from './partitions';
import { SR_MUS, hauteur, rendreNote } from './instruments';
import { musiqueMeuble } from '../game/meubles89';

interface EnCours { cle: string; air: string; moment: Moment; tour: number; notes: Note[]; duree: number; t0: number; k: number; bus: GainNode }
const AVANCE = 1.6;   // secondes programmées d'avance : la musique ne saute pas si le jeu ralentit
const BATIMENTS = new Set(['boutique', 'musee', 'mairie', 'aeroport']);

export class Musicien {
  private sons = new Map<string, AudioBuffer>(); private joue: EnCours | null = null; private repos = 0; private sortie: AudioNode | null = null; private voulu = '';
  constructor(private g: any, private noter: (n: string, v: number) => void) { setInterval(() => { try { this.tic(); } catch (e) { console.error('[son] musique', e); } }, 250); }

  /** « saison:moment » dehors et dans les maisons, « bâtiment:jour » dans un lieu qui a son propre air */
  choisir(): string {
    const g = this.g, I = g.interior?.kind; if (I && BATIMENTS.has(I)) return I + ':jour';
    const h: number = (window as any).__forceHour ?? (g.alwaysDay ? 13 : gameTime().h), m: Moment = h >= 5 && h < 9.5 ? 'matin' : h >= 9.5 && h < 17 ? 'jour' : h >= 17 && h < 21 ? 'soir' : 'nuit';
    const s = g.theme?.ground === 'snow' ? 'hiver' : g.island.season; return (AIRS[s] ? s : 'printemps') + ':' + m;
  }
  private son(c: AudioContext, i: Instr, n: number) { const k = i + n; let b = this.sons.get(k); if (!b) { const x = rendreNote(i, n); b = c.createBuffer(1, x.length, SR_MUS); b.getChannelData(0).set(x); this.sons.set(k, b); } return b; }
  /** petite salle : deux échos courts, assourdis */
  private salle(c: AudioContext): AudioNode {
    const e = c.createGain(), bas = c.createBiquadFilter(); bas.type = 'lowpass'; bas.frequency.value = 2200; e.connect(this.g.sfx.musicBus); e.connect(bas);
    for (const [d, v, p] of [[0.31, 0.2, -0.4], [0.47, 0.14, 0.4]]) { const r = c.createDelay(1), gn = c.createGain(), st = c.createStereoPanner(); r.delayTime.value = d; gn.gain.value = v; st.pan.value = p; bas.connect(r).connect(gn).connect(st).connect(this.g.sfx.musicBus); }
    return e;
  }
  private commencer(c: AudioContext, cle: string, tour: number, dans: number) {
    const [air, moment] = cle.split(':') as [string, Moment], p = partition(air, moment, tour), bus = c.createGain(); this.sortie ??= this.salle(c); bus.connect(this.sortie);
    // les sons manquants sont calculés un par un avant le départ
    const vus = new Set<string>(), manque: [Instr, number][] = []; for (const n of p.notes) { const h = hauteur(n.i, n.n), k = n.i + h; if (!vus.has(k) && !this.sons.has(k)) manque.push([n.i, h]); vus.add(k); }
    const E: EnCours = { cle, air, moment, tour, ...p, t0: c.currentTime + Math.max(dans, manque.length * 0.045 + 0.3), k: 0, bus }; this.joue = E; this.noter('air_' + cle + '_' + tour, 1);
    const suite = () => { const q = manque.shift(); if (!q || this.joue !== E) return; this.son(c, q[0], q[1]); setTimeout(suite, 25); }; suite();
  }
  private arreter(c: AudioContext, tau: number) { const E = this.joue; if (!E) return; this.joue = null; E.bus.gain.setTargetAtTime(0, c.currentTime, tau); setTimeout(() => E.bus.disconnect(), tau * 8000 + AVANCE * 1000); }

  tic() {
    const g = this.g, S = g.sfx, c: AudioContext | null = S.ctx; if (!c || c.state !== 'running' || !S.musiqueOn || !g.started || !g.island) return;
    if (!S.music || !S.on) return this.arreter(c, 0.4);
    if (musiqueMeuble(g)) return this.arreter(c, 0.6);   // une radio ou un tourne-disque joue dans la maison
    const cle = this.choisir(), now = c.currentTime, stable = cle === this.voulu; this.voulu = cle;
    if (stable && this.joue && this.joue.cle !== cle) { const lieu = BATIMENTS.has(cle.split(':')[0]) || BATIMENTS.has(this.joue.air); this.arreter(c, lieu ? 0.5 : 1.6); this.commencer(c, cle, 0, lieu ? 1.2 : 5); }
    if (!this.joue) { if (this.repos > now && stable) return; if (stable) this.commencer(c, cle, this.tours, 0.8); return; }
    const E = this.joue;
    while (E.k < E.notes.length && E.t0 + E.notes[E.k].t < now + AVANCE) { const n = E.notes[E.k++], t = E.t0 + n.t; if (t > now - 0.15) this.note(c, E.bus, n, Math.max(t, now)); }
    if (now > E.t0 + E.duree + 1.5) { this.tours = E.tour + 1; this.joue = null; setTimeout(() => E.bus.disconnect(), 6000); this.repos = now + (BATIMENTS.has(E.air) ? 3 : 14 + Math.random() * 20); }
  }
  private tours = 0;
  private note(c: AudioContext, bus: GainNode, n: Note, t: number) {
    const h = hauteur(n.i, n.n), s = c.createBufferSource(), gn = c.createGain(); s.buffer = this.son(c, n.i, h); s.playbackRate.value = Math.pow(2, (n.n - h) / 12);
    const v = n.v * (0.93 + Math.random() * 0.14); gn.gain.setValueAtTime(v, t);
    if (n.i === 'nappe' || n.i === 'ocarina') { const rel = n.i === 'nappe' ? 0.2 : 0.035; gn.gain.setTargetAtTime(0, t + n.d, rel); s.connect(gn).connect(bus); s.start(t); s.stop(t + n.d + rel * 8); return; }
    s.connect(gn).connect(bus); s.start(t);
  }
}
