// Les sons de l'île. Ce module ne modifie pas le jeu : il écoute ce qui s'y passe.
//  - ambiance (mer, rivières, vent, oiseaux, grillons…) : voir chef.ts et ambiance.ts.
//  - musique : voir musique.ts, partitions.ts (les airs) et instruments.ts.
//  - objets posés qui font un son (horloge, fontaine, ruche, manège…) : objets.ts.
//  - boutons et petits gestes : gestes.ts ; voix des habitants : voix.ts.
//  - bruits de pas : animPersos.ts appelle window.__sonPas(ev) au moment exact où un pied touche le sol.
import * as THREE from 'three';
import { INT_ORIGIN, FLOORINGS } from '../world/interior';
import { ChefAmbiance } from './chef';
import { Objets } from './objets';
import { Gestes } from './gestes';
import { VoixHabitants } from './voix';
import { Musicien } from './musique';
import { rendrePas, SOLS, VARIANTES, type Sol } from './pas';

export interface EvPas { sol: string; pied: 'gauche' | 'droit'; course: boolean; vitesse: number; volume: number; role: string; x: number; z: number }
const TAPIS = /rug|tapis/i;

export class SonIle {
  private pas = new Map<string, AudioBuffer>();
  private dernier: Record<string, number> = {};
  /** ce qui a été joué récemment, pour les tests */
  journal: { n: string; v: number; pan: number; t: number }[] = [];
  ambiance: ChefAmbiance; musique: Musicien; objets: Objets; gestes: Gestes; voix: VoixHabitants;
  constructor(public g: any) {
    this.ambiance = new ChefAmbiance(g, (x, z) => this.cote(x, z), (n, v, p) => this.noter(n, v, p));
    this.musique = new Musicien(g, (n, v) => this.noter(n, v));
    this.objets = new Objets(g, (x, z) => this.cote(x, z)); this.gestes = new Gestes(g, (n, v) => this.noter(n, v)); this.voix = new VoixHabitants(g, (n, v) => this.noter(n, v));
    (window as any).__sonPas = (ev: EvPas) => this.jouerPas(ev);
    this.preparer();
  }
  private noter(n: string, v: number, pan = 0) { this.journal.push({ n, v, pan, t: performance.now() }); if (this.journal.length > 400) this.journal.shift(); }

  /** fabrique les pas un par un pendant les temps libres : aucun à-coup au premier pas */
  private preparer() {
    const todo = SOLS.flatMap((s) => Array.from({ length: VARIANTES }, (_, k) => [s, k] as const));
    const suite = () => { const c: AudioContext | null = this.g.sfx.ctx; if (c) { const q = todo.shift(); if (!q) return; this.tampon(c, q[0], q[1]); } setTimeout(suite, c ? 25 : 500); };
    suite();
  }
  private tampon(c: AudioContext, sol: Sol, k: number): AudioBuffer {
    const cle = sol + k; let b = this.pas.get(cle);
    if (!b) { const x = rendrePas(sol, k, c.sampleRate); b = c.createBuffer(1, x.length, c.sampleRate); b.getChannelData(0).set(x); this.pas.set(cle, b); }
    return b;
  }

  /** animPersos ne connaît que « bois » à l'intérieur : on précise tapis, moquette et carrelage */
  solInterieur(x: number, z: number): Sol {
    const g = this.g, I = g.interior; if (!I) return 'bois';
    const lx = x - INT_ORIGIN.x, lz = z - INT_ORIGIN.z;
    for (const m of I.furnGroup?.children ?? []) {
      const f = m.userData.furn; if (!f || !TAPIS.test(f.id)) continue;
      const t = (m.userData.tapis ??= new THREE.Box3().setFromObject(m));   // les tapis ne bougent pas une fois posés (la pièce est refaite sinon)
      if (x > t.min.x && x < t.max.x && z > t.min.z && z < t.max.z) return 'tapis';
    }
    if (I.kind === 'mairie' && Math.abs(lx) < 1 && Math.abs(lz - 0.9) < 1) return 'tapis';
    if (I.kind !== 'house') return 'bois';
    const style = g.edits?.['style:' + g.interiorBld?.id], genre = style?.floor != null ? FLOORINGS[style.floor]?.[4] : 0;
    return genre === 'moquette' ? 'tapis' : ['damier', 'carreaux', 'tomettes', 'dalles', 'ciment', 'terrazzo'].includes(genre as string) ? 'pierre' : 'bois';
  }

  jouerPas(ev: EvPas) {
    const S = this.g.sfx; if (!S.on || !(ev.volume > 0)) return;
    const c: AudioContext | null = S.ctx; if (!c || c.state !== 'running') return;   // le navigateur n'autorise le son qu'après un premier clic
    const sol = (this.g.interior ? this.solInterieur(ev.x, ev.z) : (SOLS as readonly string[]).includes(ev.sol) ? ev.sol : 'herbe') as Sol;
    let k = Math.floor(Math.random() * (VARIANTES - 1)); if (k >= (this.dernier[sol] ?? VARIANTES)) k++; this.dernier[sol] = k;   // jamais deux fois la même d'affilée
    const src = c.createBufferSource(); src.buffer = this.tampon(c, sol, k);
    src.playbackRate.value = (ev.pied === 'gauche' ? 0.97 : 1.03) * (0.97 + Math.random() * 0.06) * (ev.course ? 1.04 : 1);
    const v = ev.volume * (0.85 + Math.random() * 0.3), gn = c.createGain(); gn.gain.value = v;
    const pan = ev.role === 'player' ? (ev.pied === 'gauche' ? -0.06 : 0.06) : this.cote(ev.x, ev.z);
    const p = c.createStereoPanner(); p.pan.value = pan;
    src.connect(gn).connect(p).connect(S.master); src.start();
    this.noter('pas_' + sol, v, pan);
  }

  private droite = new THREE.Vector3();
  /** à gauche (-1) ou à droite (+1) de l'écran, pour un point du monde */
  cote(x: number, z: number): number {
    const p = this.g.interior && x < 1500 ? this.g.outPos : this.g.player.root.position, d = this.droite.setFromMatrixColumn(this.g.camera.matrixWorld, 0);
    const dx = x - p.x, dz = z - p.z, L = Math.hypot(dx, dz); if (L < 0.5) return 0;
    return Math.max(-0.8, Math.min(0.8, ((dx * d.x + dz * d.z) / L) * Math.min(1, L / 6)));
  }
}
