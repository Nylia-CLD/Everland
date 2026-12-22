// Les objets qui font un son quand on s'en approche : horloge, fontaine, ruche, cuisine, chariot à pop-corn, manège, distributeur, aquariums, feu.
// Pour ajouter un objet : une ligne dans REGLES (son id, ou le nom de sa pièce 3D dans un bâtiment), et au besoin un son dans rendreObjet.
import * as THREE from 'three';
import { graine, entre, bruit, filtre, souffle, resonance, bulle } from './dsp';
import { SR_AMB as SR, boucler, finir2, rendreBoucle } from './ambiance';
import { gameTime } from '../core/clock';

type Son = 'horloge' | 'fontaine' | 'abeilles' | 'mijote' | 'popcorn' | 'manege' | 'ronron' | 'aquarium' | 'feu';
/** id de l'objet → son, volume tout près, distance où il disparaît (m) */
const REGLES: [RegExp, Son, number, number][] = [
  [/horloge|^aiguille/, 'horloge', 0.3, 5], [/fontaine|^jetW$/, 'fontaine', 0.5, 9], [/^o_ruche/, 'abeilles', 0.22, 5], [/four26|f_stove|^stove|kettle/, 'mijote', 0.28, 4.5],
  [/^o_pop$/, 'popcorn', 0.4, 7], [/manege|roue22/, 'manege', 0.4, 14], [/o_snack|fridge/, 'ronron', 0.14, 3.5], [/^f_radio|^f_phono|jukebox/, 'manege', 0.4, 9], [/^swim\d*$/, 'aquarium', 0.3, 7],
];
const FEU_DEDANS: [RegExp, Son, number, number] = [/^flame/, 'feu', 0.55, 7];   // dehors, chef.ts s'occupe des feux (allumés ou éteints)

export function rendreObjet(n: Son): Float32Array {
  if (n === 'fontaine') return rendreBoucle('riviere'); if (n === 'feu') return rendreBoucle('feu');
  const r = graine(n.length * 131 + n.charCodeAt(1)), e = (a: number, b: number) => entre(r, a, b), D = { horloge: 2, abeilles: 6, mijote: 5, popcorn: 6, manege: 19.2, ronron: 4, aquarium: 6 }[n], x = new Float32Array(Math.floor((D + 0.5) * SR)), T = D + 0.5;
  const nappe = (f: number, q: number, v: number) => { const b = filtre(bruit(x.length, r), SR, 'bande', f, q); for (let i = 0; i < x.length; i++) x[i] += b[i] * v; };
  switch (n) {
    case 'horloge': for (let t = 0; t < T; t += 1) { const tac = t % 2; resonance(x, SR, t, tac ? 980 : 1240, 0.012, 0.5); resonance(x, SR, t, tac ? 410 : 480, 0.02, 0.4); souffle(x, SR, r, t, 0.0005, 0.003, 'bande', 2600, 1, 0.4); } break;
    case 'abeilles': for (const [f, v] of [[172, 1], [198, 0.7], [231, 0.45]]) { let ph = 0; const p = e(0, 6), w = Math.round(e(3, 6)) / D * 2 * Math.PI; for (let i = 0; i < x.length; i++) { const t = i / SR; ph += f * (1 + 0.03 * Math.sin(w * t + p)) / SR; const s = ph % 1; x[i] += (1 - 2 * s) * v * 0.3 * (0.6 + 0.4 * Math.sin(w * 0.5 * t + p * 2)); } } filtre(x, SR, 'bas', 1100, 0.7); break;
    case 'mijote': nappe(500, 0.7, 0.1); for (let k = 0; k < T * 11; k++) bulle(x, SR, e(0, T), e(180, 420), e(0.015, 0.03), e(0.1, 0.35)); break;
    case 'popcorn': nappe(2600, 0.6, 0.03); for (let k = 0; k < T * 4; k++) { const t = e(0, T); resonance(x, SR, t, e(380, 700), 0.01, e(0.3, 0.8), 260); souffle(x, SR, r, t, 0.0005, 0.005, 'bande', e(1500, 2600), 1, e(0.4, 0.9)); } break;
    case 'ronron': for (const [f, v] of [[100, 0.5], [200, 0.4], [300, 0.18]]) for (let i = 0; i < x.length; i++) x[i] += Math.sin(2 * Math.PI * f * i / SR) * v; nappe(420, 0.8, 0.15); break;
    case 'aquarium': nappe(380, 0.7, 0.12); for (let k = 0; k < T * 5; k++) { const t = e(0, T), f = e(420, 900); for (let q = 0; q < 1 + Math.floor(e(0, 4)); q++) bulle(x, SR, t + q * e(0.05, 0.09), f * (1 + q * 0.07), e(0.012, 0.025), e(0.1, 0.4)); } break;
    case 'manege': {   // petite valse de boîte à musique, écrite pour le jeu : 16 mesures à 3 temps
      const M = '5 8 10|9 7 5|8 6 4|5 0 0|5 8 10|12 11 9|8 7 9|8 0 0|10 0 9|8 0 6|7 8 9|10 0 5|6 8 6|5 8 10|9 7 9|8 0 0'.split('|'), A = [1, 5, 4, 1, 1, 5, 5, 1, 6, 4, 5, 1, 4, 1, 5, 1], g = [0, 2, 4, 5, 7, 9, 11], hz = (d: number) => 523.25 * Math.pow(2, (g[(d - 1) % 7] + 12 * Math.floor((d - 1) / 7)) / 12), b = D / 48;
      const vues = new Map<number, Float32Array>();   // chaque lame n'est calculée qu'une fois : pas d'à-coup en s'approchant
      const lame = (t: number, f: number, v: number) => { let q = vues.get(f); if (!q) { q = new Float32Array(Math.floor(1.7 * SR)); resonance(q, SR, 0, f, 0.34, 1); resonance(q, SR, 0, f * 3.01, 0.09, 0.2); vues.set(f, q); } const i0 = Math.floor(t * SR); for (let i = 0; i < q.length && i0 + i < x.length; i++) x[i0 + i] += q[i] * v; };
      for (let m = 0; m < 17; m++) { const k = m % 16; M[k].split(' ').forEach((d, q) => { if (+d) lame((m * 3 + q) * b, hz(+d), 0.6); }); lame(m * 3 * b, hz(A[k]) / 2, 0.45); lame((m * 3 + 1) * b, hz(A[k] + 2) / 2, 0.2); lame((m * 3 + 2) * b, hz(A[k] + 4) / 2, 0.2); }
      break; }
  }
  return finir2(boucler(x, D * SR), SR);
}

interface Source { x: number; z: number; son: Son; v: number; r: number }
export class Objets {
  private pistes = new Map<Son, { gain: GainNode; pan: StereoPannerNode }>(); private sources: Source[] = []; private lieu: any = null; private listeT = 0; private bus: GainNode | null = null;
  /** volume voulu de chaque son, pour les tests */
  etat: Record<string, number> = {};
  constructor(private g: any, private cote: (x: number, z: number) => number) { setInterval(() => { try { this.tic(); } catch (e) { console.error('[son] objets', e); } }, 300); }

  private lister() {
    const g = this.g, S: Source[] = (this.sources = []), I = g.interior, p = new THREE.Vector3();
    const voir = (nom: string, o: THREE.Object3D, regles = REGLES) => { if (o.userData.muet89) return true;   // cuisinière éteinte, radio arrêtée (game/meubles89.ts)
      const R = regles.find((q) => q[0].test(nom)); if (R) { o.getWorldPosition(p); S.push({ x: p.x, z: p.z, son: R[1], v: R[2], r: R[3] }); return true; } return false; };
    if (I) { const R = [...REGLES, FEU_DEDANS]; const visiter = (o: THREE.Object3D) => { if (voir(String(o.userData.furn?.id ?? o.name ?? ''), o, R)) return; o.children.forEach(visiter); }; I.group.children.forEach((o: THREE.Object3D) => { if (o.name !== 'abords') visiter(o); }); }   // « abords » : le jardin derrière les murs
    else for (const o of g.island.objs.values()) if (o.mesh) voir(o.k, o.mesh);
  }
  private piste(c: AudioContext, n: Son) {
    let p = this.pistes.get(n); if (p) return p; if (!this.bus) { this.bus = c.createGain(); this.bus.connect(this.g.sfx.ambBus); }
    const x = rendreObjet(n), b = c.createBuffer(1, x.length, SR), s = c.createBufferSource(), gain = c.createGain(), pan = c.createStereoPanner(); b.getChannelData(0).set(x); s.buffer = b; s.loop = true; if (n === 'fontaine') s.playbackRate.value = 1.25; gain.gain.value = 0;
    s.connect(gain).connect(pan).connect(this.bus); s.start(); p = { gain, pan }; this.pistes.set(n, p); return p;
  }
  private tic() {
    const g = this.g, S = g.sfx, c: AudioContext | null = S.ctx; if (!c || c.state !== 'running' || !g.started || !g.island || !g.player) return;
    const lieu = g.interior ?? g.island; if (lieu !== this.lieu || (this.listeT -= 0.3) <= 0) { this.lieu = lieu; this.listeT = 3; this.lister(); }
    const P = g.pos, mieux = new Map<Son, { v: number; s: Source }>(), h = (window as any).__forceHour ?? (g.alwaysDay ? 13 : gameTime().h);
    for (const s of this.sources) { const d = Math.hypot(s.x - P.x, s.z - P.z); if (d > s.r) continue;
      if (s.son === 'abeilles' && (g.island.season === 'hiver' || h < 7 || h > 19 || (+(window as any).__pluie || 0) > 0.3)) continue;   // les abeilles dorment
      const v = s.v * (1 - Math.max(0, d - 1) / (s.r - 1)) ** 1.5, m = mieux.get(s.son); if (!m || v > m.v) mieux.set(s.son, { v, s }); }
    for (const n of new Set([...this.pistes.keys(), ...mieux.keys()])) { const m = mieux.get(n), p = this.piste(c, n), v = m && S.on && !document.hidden ? m.v : 0; this.etat[n] = v; p.gain.gain.setTargetAtTime(v, c.currentTime, 0.35); if (m) p.pan.pan.setTargetAtTime(this.cote(m.s.x, m.s.z), c.currentTime, 0.25); }
  }
}
