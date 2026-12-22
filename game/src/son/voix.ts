// La voix des habitants : un petit babil inventé. Chaque syllabe suit les lettres qui s'affichent, et s'arrête dès qu'on passe la réplique.
import { graine, entre, bruit, filtre, finir } from './dsp';

const SR = 24000;
/** h : hauteur (Hz) · t : taille de la bouche (grand = voix plus grave et ronde) · vie : ampleur du chant · deb : lettres par syllabe · air : souffle · grain : voix rocailleuse */
interface Timbre { h: number; t: number; vie: number; deb: number; air: number; grain: number }
const T = (h: number, t: number, vie: number, deb: number, air: number, grain: number): Timbre => ({ h, t, vie, deb, air, grain });
const PERSOS: Record<string, Timbre> = {
  Mochi: T(235, 1.12, 0.12, 4, 0.05, 0), Balun: T(205, 1.15, 0.07, 5, 0.16, 0), Caramel: T(330, 0.96, 0.22, 3, 0.03, 0.05), Praline: T(430, 0.86, 0.28, 3, 0.04, 0), Noisette: T(395, 0.88, 0.12, 3, 0.03, 0),
  Rosalie: T(365, 0.93, 0.2, 4, 0.13, 0), Gaston: T(215, 1.08, 0.14, 4, 0.02, 0.08), Pistache: T(180, 1.16, 0.06, 5, 0.08, 0.1), Oscar: T(260, 1.02, 0.18, 4, 0.03, 0.12), 'Pâquerette': T(340, 0.95, 0.2, 4, 0.03, 0.22),
  'Mme Brindille': T(290, 1, 0.12, 4, 0.05, 0), Bastien: T(200, 1.1, 0.16, 4, 0.03, 0.14), Lison: T(385, 0.9, 0.2, 3, 0.06, 0), 'Prof. Mottie': T(225, 1.05, 0.1, 5, 0.1, 0.06), 'Capitaine Plume': T(300, 0.98, 0.24, 3, 0.02, 0.05),
};
const timbre = (nom: string): Timbre => { if (PERSOS[nom]) return PERSOS[nom]; let s = 7; for (const c of nom) s = (s * 31 + c.charCodeAt(0)) >>> 0; const r = graine(s); const h = entre(r, 200, 410); return T(h, 1.25 - h / 1100, entre(r, 0.08, 0.24), 4, entre(r, 0.02, 0.12), entre(r, 0, 0.1)); };
/** deux premières résonances de la bouche pour chaque voyelle */
const VOY: Record<string, [number, number]> = { a: [760, 1350], e: [480, 1650], i: [330, 2150], o: [500, 950], u: [350, 1250] };
const voyelle = (s: string) => { for (const c of s.normalize('NFD').toLowerCase()) if (VOY[c]) return c; else if (c === 'y') return 'i'; return 'e'; };

export function rendreSyllabe(q: Timbre, v: string, consonne: string, ton: number, k = 0): Float32Array {
  const r = graine(k * 17 + v.charCodeAt(0) + consonne.charCodeAt(0) * 3), d = 0.085 + 0.012 * q.deb, n = Math.floor((d + 0.03) * SR), src = new Float32Array(n); let ph = 0, gr = 1;
  for (let i = 0; i < n; i++) { const t = i / SR, u = t / d, f = q.h * ton * (1 + 0.05 * Math.sin(Math.PI * Math.min(1, u)) - 0.04 * u); const p0 = ph % 1; ph += f / SR; if (ph % 1 < p0) gr = 1 - q.grain * r() * 2; let s = 0; for (let m = 1; m <= 9; m++) if (f * m < 5000) s += Math.sin(2 * Math.PI * m * ph) / (m * m * 0.55 + 0.6); src[i] = s * gr; }
  const a = bruit(n, r); for (let i = 0; i < n; i++) src[i] += a[i] * q.air * 1.2;
  const [f1, f2] = VOY[v], o = new Float32Array(n), A = filtre(src.slice(), SR, 'bande', f1 / q.t, 2.2), B = filtre(src.slice(), SR, 'bande', f2 / q.t, 4), doux = 'mnlrwjv'.includes(consonne), att = doux ? 0.028 : 0.009;
  for (let i = 0; i < n; i++) { const t = i / SR, e = Math.min(1, t / att) * Math.min(1, Math.max(0, (d + 0.03 - t) / 0.05)); o[i] = (0.35 * src[i] * 0.4 + A[i] + 0.55 * B[i]) * e * e; }
  if ('sczfxhg'.includes(consonne)) { const s = filtre(bruit(n, r), SR, 'bande', 3400, 1); for (let i = 0; i < 0.045 * SR; i++) o[i] += s[i] * 0.16 * Math.sin(Math.PI * i / (0.045 * SR)); }
  else if ('ptkqdb'.includes(consonne)) { const s = filtre(bruit(n, r), SR, 'bande', 1700, 1); for (let i = 0; i < 0.012 * SR; i++) o[i] += s[i] * 0.35 * (1 - i / (0.012 * SR)); }
  return finir(o, SR, 0.045, 0.4);
}

export interface Syl { a: number; v: string; c: string; ton: number }
/** découpe la réplique : une syllabe toutes les `deb` lettres d'un mot, silence à la ponctuation, la voix monte sur une question */
export function decouper(texte: string, q: Timbre): Syl[] {
  const S: Syl[] = [], r = graine(texte.length * 7 + (texte.charCodeAt(0) || 1)); let deb = 0;
  for (const ph of texte.match(/[^.!?…]+[.!?…]*/g) ?? []) {
    const L: Syl[] = [], fort = /!/.test(ph) ? 1.08 : 1;
    for (const m of ph.matchAll(/\p{L}+/gu)) for (let k = 0; k < m[0].length; k += q.deb) { if (k && m[0].length - k < 2) break; const s = m[0].slice(k, k + q.deb); L.push({ a: deb + m.index! + k, v: voyelle(s), c: s.normalize('NFD')[0].toLowerCase(), ton: 1 }); }
    L.forEach((x, i) => { const u = L.length < 2 ? 1 : i / (L.length - 1); x.ton = fort * (1 + q.vie * ((r() - 0.5) * 1.1 + 0.35 * Math.sin(u * 5)) + (/\?/.test(ph) ? (u > 0.7 ? 0.35 * (u - 0.7) / 0.3 : 0) : -0.12 * u)); });
    S.push(...L); deb += ph.length;
  }
  return S;
}

export class VoixHabitants {
  private cache = new Map<string, AudioBuffer>(); private file: Syl[] = []; private q: Timbre | null = null; private texte = ''; private nom = ''; private fin = 0;
  constructor(private g: any, private noter: (n: string, v: number) => void) { g.sfx.voix = this; setInterval(() => { try { this.suivre(); } catch (e) { console.error('[son] voix', e); this.file = []; } }, 25); }
  /** appelé par sfx.babble() au début de chaque réplique */
  parler(texte: string, nom: string) { this.texte = texte; this.nom = nom; this.q = timbre(nom); this.file = decouper(texte, this.q); this.fin = 0; }
  private suivre() {
    if (!this.file.length || !this.q) return; const ui = this.g.ui, S = this.g.sfx, c: AudioContext | null = S.ctx;
    if (!ui.dialogOpen || ui.fullText !== this.texte || ui.typing >= this.texte.length) { this.file = []; return; }   // réplique passée : la voix se tait
    let s: Syl | undefined; while (this.file.length && this.file[0].a <= ui.typing) s = this.file.shift();
    if (!s || !c || c.state !== 'running' || !S.on || c.currentTime < this.fin) return;
    const k = Math.floor(Math.random() * 2), cle = [this.nom, s.v, s.c, k].join(); let b = this.cache.get(cle);
    if (!b) { const x = rendreSyllabe(this.q, s.v, s.c, 1, k); b = c.createBuffer(1, x.length, SR); b.getChannelData(0).set(x); if (this.cache.size > 400) this.cache.clear(); this.cache.set(cle, b); }
    const src = c.createBufferSource(); src.buffer = b; src.playbackRate.value = s.ton; src.connect(S.master); src.start(); this.fin = c.currentTime + b.duration * 0.55; this.noter('voix_' + this.nom, 1);
  }
}
