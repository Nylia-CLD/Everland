// Bruitages synthétisés (aucun fichier). Pas, ambiance, musique, voix et boutons : dossier son/.
export class Sfx {
  ctx: AudioContext | null = null; master!: GainNode; musicBus!: GainNode; ambBus!: GainNode; on = true; music = true; sfxVol = 0.8; musVol = 0.6; ambVol = 0.7;
  ensure() {
    if (this.ctx) return this.ctx;
    try { this.ctx = new AudioContext(); const comp = this.ctx.createDynamicsCompressor(); this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(comp).connect(this.ctx.destination); this.musicBus = this.ctx.createGain(); this.musicBus.connect(comp); this.ambBus = this.ctx.createGain(); this.ambBus.connect(comp); this.setVolumes(); } catch { this.ctx = null; }
    return this.ctx;
  }
  setVolumes() { if (!this.ctx) return; this.master.gain.value = 0.6 * this.sfxVol; this.musicBus.gain.value = 0.6 * this.musVol; this.ambBus.gain.value = 1.2 * this.ambVol; }
  tone(f: number, d: number, type: OscillatorType = 'sine', v = 0.2, slide = 0, delay = 0, bus?: GainNode) {
    const c = this.ensure(); if (!c || !this.on) return; if (!Number.isFinite(f) || !Number.isFinite(slide) || !Number.isFinite(v)) return;
    const o = c.createOscillator(), g = c.createGain(); const t = c.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    o.connect(g).connect(bus ?? this.master); o.start(t); o.stop(t + d + 0.02);
  }
  noise(d: number, freq = 1200, v = 0.2, delay = 0) {
    const c = this.ensure(); if (!c || !this.on) return;
    const b = c.createBuffer(1, c.sampleRate * d, c.sampleRate); const a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
    const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; const g = c.createGain(); g.gain.value = v;
    s.connect(f).connect(g).connect(this.master); s.start(c.currentTime + delay);
  }
  /** moment du dernier bruitage : son/gestes.ts s'en sert pour ne jamais doubler un son */
  dernier = 0;
  play(n: string) {
    this.dernier = performance.now();
    switch (n) {
      case 'pop': this.tone(660, 0.08, 'sine', 0.2, 300); break;
      case 'coin': this.tone(988, 0.12, 'sine', 0.13); this.tone(1976, 0.06, 'sine', 0.03); this.tone(1319, 0.32, 'sine', 0.13, 0, 0.075); this.tone(2638, 0.12, 'sine', 0.03, 0, 0.075); break;
      case 'fanfare': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.15, 0, i * 0.09)); break;
      case 'whoosh': this.noise(0.18, 900, 0.15); break;
      case 'chop': this.noise(0.08, 400, 0.4); this.tone(180, 0.1, 'triangle', 0.2); break;
      case 'dig': this.noise(0.15, 300, 0.35); break;
      case 'clink': this.tone(1800, 0.12, 'triangle', 0.15); break;
      case 'rustle': this.noise(0.3, 2500, 0.12); break;
      case 'water': this.noise(0.6, 3000, 0.08); break;
      case 'splash': this.noise(0.35, 1500, 0.25); break;
      case 'nope': this.tone(440, 0.09, 'triangle', 0.12); this.tone(330, 0.14, 'triangle', 0.12, 0, 0.11); break;
      case 'cast': this.noise(0.22, 1400, 0.12); for (let k = 0; k < 6; k++) this.tone(2400, 0.015, 'square', 0.03, 0, 0.05 + k * 0.035); break;   // fouet + moulinet
      case 'net': this.noise(0.14, 4200, 0.16); this.noise(0.1, 2600, 0.08, 0.05); break;   // filet : souffle aigu et léger
      case 'lift': this.tone(520, 0.1, 'sine', 0.14, 360); this.noise(0.06, 2200, 0.05); break;   // on soulève un objet (aménagement)
      case 'place': this.noise(0.1, 260, 0.3); this.tone(150, 0.1, 'sine', 0.22); this.tone(784, 0.12, 'triangle', 0.07, 0, 0.07); this.tone(1047, 0.16, 'triangle', 0.06, 0, 0.13); break;   // posé : petit « toc » + tintement
      case 'tick': this.tone(900, 0.03, 'triangle', 0.09); this.tone(680, 0.03, 'triangle', 0.07, 0, 0.03); break;   // un cran de rotation
      case 'door': this.noise(0.05, 1900, 0.16); this.tone(210, 0.09, 'triangle', 0.16, -60, 0.015); for (let k = 0; k < 4; k++) this.tone(150 + k * 14, 0.11, 'triangle', 0.035, 25, 0.1 + k * 0.075); this.noise(0.12, 260, 0.35, 0.44); this.tone(125, 0.12, 'sine', 0.2, -45, 0.44); break;   // poignée, petit grincement, la porte se referme (le jeu demandait ce son mais il n'existait pas)
      case 'blip': this.tone(740, 0.05, 'sine', 0.12, 120); break;
    }
  }
  /** voix des habitants (son/voix.ts) ; sans nom de personnage (pont, panneau…), pas de voix */
  voix: { parler(texte: string, nom: string): void } | null = null;
  babble(text: string, _pitch: number, nom = '') { if (nom) this.voix?.parler(text, nom); }
  /** autorise la musique (appelé au premier clic). L'air est choisi par son/musique.ts selon la saison, l'heure et le lieu. */
  musiqueOn = false;
  startMusic(_season?: string) { if (this.ensure()) this.musiqueOn = true; }
}
