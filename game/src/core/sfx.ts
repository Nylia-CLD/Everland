// Bruitages synthétisés (aucun fichier) + petites voix « charabia » des habitants.
export class Sfx {
  ctx: AudioContext | null = null; master!: GainNode; musicBus!: GainNode; ambBus!: GainNode; on = true; music = true; sfxVol = 0.8; musVol = 0.6; ambVol = 0.7; private mt = 0; private musicTimer: any = null;
  ensure() {
    if (this.ctx) return this.ctx;
    try { this.ctx = new AudioContext(); const comp = this.ctx.createDynamicsCompressor(); this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(comp).connect(this.ctx.destination); this.musicBus = this.ctx.createGain(); this.musicBus.connect(comp); this.ambBus = this.ctx.createGain(); this.ambBus.connect(comp); this.setVolumes(); } catch { this.ctx = null; }
    return this.ctx;
  }
  setVolumes() { if (!this.ctx) return; this.master.gain.value = 0.6 * this.sfxVol; this.musicBus.gain.value = 1.0 * this.musVol; this.ambBus.gain.value = 1.2 * this.ambVol; }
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
  play(n: string) {
    switch (n) {
      case 'pop': this.tone(660, 0.08, 'sine', 0.2, 300); break;
      case 'coin': this.tone(988, 0.08, 'square', 0.08); this.tone(1319, 0.2, 'square', 0.08, 0, 0.08); break;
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
      case 'tick': this.tone(1500, 0.03, 'square', 0.04); this.tone(1100, 0.03, 'square', 0.03, 0, 0.03); break;   // un cran de rotation
      case 'door': this.noise(0.05, 1900, 0.16); this.tone(210, 0.09, 'triangle', 0.16, -60, 0.015); for (let k = 0; k < 4; k++) this.tone(150 + k * 14, 0.11, 'triangle', 0.035, 25, 0.1 + k * 0.075); this.noise(0.12, 260, 0.35, 0.44); this.tone(125, 0.12, 'sine', 0.2, -45, 0.44); break;   // poignée, petit grincement, la porte se referme (le jeu demandait ce son mais il n'existait pas)
      case 'blip': this.tone(1200, 0.04, 'square', 0.05); break;
    }
  }
  /** voix charabia : une syllabe par lettre, hauteur propre au personnage */
  babble(text: string, pitch: number) {
    const c = this.ensure(); if (!c || !this.on) return; if (!Number.isFinite(pitch) || pitch <= 0) pitch = 420;
    let t = 0; const letters = text.replace(/[^a-zA-Zéèàùâêîôûç]/g, '').slice(0, 40);
    for (const ch of letters) { const f = pitch * (0.85 + ((ch.charCodeAt(0) * 37) % 30) / 100); this.tone(f, 0.05, 'triangle', 0.07, -f * 0.2, t); t += 0.055; }
  }
  /** musique douce générée : nappes d'accords lentes, basse ronde et petite boîte à musique, filtrée + écho */
  private fx: AudioNode | null = null;
  private pad(f: number, t: number, d: number, v: number) {
    const c = this.ctx!; for (const [type, det, k] of [['sine', 0, 1], ['triangle', 6, 0.35], ['sine', -5, 0.6]] as const) {
      const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * k, t + d * 0.35); g.gain.setValueAtTime(v * k, t + d * 0.6); g.gain.linearRampToValueAtTime(0, t + d);
      o.connect(g).connect(this.fx!); o.start(t); o.stop(t + d + 0.05); }
  }
  private bell(f: number, t: number, v: number) {
    const c = this.ctx!; for (const [m, k, dd] of [[1, 1, 1.8], [2, 0.25, 0.7], [3, 0.08, 0.4]] as const) {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * k, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0005, t + dd);
      o.connect(g).connect(this.fx!); o.start(t); o.stop(t + dd + 0.05); }
  }
  startMusic(season: string) {
    if (this.musicTimer || !this.ensure()) return;
    const c = this.ctx!;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 0.3;
    const dl = c.createDelay(1); dl.delayTime.value = 0.43; const fb = c.createGain(); fb.gain.value = 0.32; const wet = c.createGain(); wet.gain.value = 0.28;
    lp.connect(this.musicBus); lp.connect(dl); dl.connect(fb).connect(dl); dl.connect(wet).connect(this.musicBus); this.fx = lp;
    const PROG: Record<string, number[][]> = {
      printemps: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]],
      ete: [[0, 4, 7, 9], [5, 9, 12, 16], [9, 12, 16, 19], [7, 11, 14, 17]],
      automne: [[9, 12, 16, 19], [5, 9, 12, 16], [0, 4, 7, 11], [7, 11, 14, 17]],
      hiver: [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]],
    };
    const prog = PROG[season] ?? PROG.printemps; const key = season === 'hiver' ? 2 : season === 'automne' ? -3 : season === 'ete' ? 0 : 5;
    const hz = (n: number) => 261.63 * Math.pow(2, (n + key) / 12);
    const PENTA = [0, 2, 4, 7, 9];
    const beat = 0.9; let step = 0; let last = 12;
    const tick = () => {
      if (!this.music || !this.on || !this.ctx) { step++; return; }
      const t = this.ctx.currentTime + 0.05; const bar = Math.floor(step / 4) % prog.length, b = step % 4; const ch = prog[bar];
      if (b === 0) { for (const n of ch) this.pad(hz(n - 12), t, beat * 4.4, 0.011); this.bell(hz(ch[0] - 24), t, 0.045); }
      if (b === 2 && Math.random() < 0.5) this.bell(hz(ch[0] - 24 + 7), t, 0.03);
      // mélodie : pas conjoints sur la pentatonique, notes de l'accord sur les temps forts, des silences
      if (Math.random() < (b === 0 ? 0.85 : 0.5)) {
        const cand: number[] = []; for (let o = 12; o <= 24; o += 12) for (const p2 of PENTA) cand.push(o + p2);
        const near = cand.filter((n) => Math.abs(n - last) <= 4 && (b !== 0 || ch.some((x) => (x - n) % 12 === 0)));
        const n = (near.length ? near : cand)[Math.floor(Math.random() * (near.length || cand.length))]; last = n;
        this.bell(hz(n), t, 0.028);
        if (Math.random() < 0.25) { const n2 = cand[Math.max(0, cand.indexOf(n) - 1)]; this.bell(hz(n2), t + beat / 2, 0.02); last = n2; }
      }
      step++;
    };
    this.musicTimer = setInterval(tick, beat * 1000);
  }
}
