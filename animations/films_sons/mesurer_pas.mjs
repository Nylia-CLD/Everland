// Mesure les bruits de pas (force, crête, hauteur, durée) et écrit un fichier d'écoute.
// node animations/films_sons/mesurer_pas.mjs [dossier]   (Node 22 lit le TypeScript directement)
import fs from 'fs'; import path from 'path'; import { registerHooks } from 'module';
registerHooks({ resolve: (s, c, n) => { try { return n(s, c); } catch (e) { return n(s + '.ts', c); } } });
const { rendrePas, SOLS, VARIANTES } = await import('../../game/src/son/pas.ts'); const { force, filtre } = await import('../../game/src/son/dsp.ts');
const sr = 48000, dir = process.argv[2] || '/tmp/sons'; fs.mkdirSync(dir, { recursive: true });
export function wav(f, x) { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF'); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-1, Math.min(1, x[i])) * 32767, 44 + i * 2); fs.writeFileSync(f, b); }
const bandes = [100, 200, 400, 800, 1600, 3200, 6400], prof = {};
let t0 = performance.now(), ms = 0; const suite = [];
for (const s of SOLS) {
  const v = []; for (let k = 0; k < VARIANTES; k++) { const a = performance.now(); v.push(rendrePas(s, k, sr)); ms += performance.now() - a; }
  const E = bandes.map((f) => { let e = 0; for (const x of v) { const y = filtre(Float32Array.from(x), sr, 'bande', f, 1.4); for (const q of y) e += q * q; } return e; }); const T = E.reduce((a, b) => a + b, 0); prof[s] = E.map((e) => e / T);
  const crete = Math.max(...v.map((x) => Math.max(...x.map(Math.abs)))), F = v.map((x) => force(x, sr));
  const dur = v.map((x) => { let tot = 0, c = 0; for (const q of x) tot += q * q; for (let i = 0; i < x.length; i++) { c += x[i] * x[i]; if (c > 0.95 * tot) return i / sr; } });
  const ok = v.every((x) => x.every(Number.isFinite));
  console.log(s.padEnd(14), 'crête', crete.toFixed(2), 'force', Math.min(...F).toFixed(3) + '-' + Math.max(...F).toFixed(3), 'durée', (Math.max(...dur) * 1000).toFixed(0) + 'ms', ok ? '' : 'NaN!', prof[s].map((e) => (e * 100).toFixed(0).padStart(3)).join(''));
  // écoute : 6 pas de marche puis 6 de course
  const seq = new Float32Array(sr * 5.2); for (let k = 0; k < 12; k++) { const t = k < 6 ? k * 0.42 : 2.52 + (k - 6) * 0.27, x = v[(k * 5 + (k > 5)) % VARIANTES], g = (k < 6 ? 0.6 : 1) * (k % 2 ? 0.95 : 1.05); for (let i = 0; i < x.length; i++) seq[Math.floor(t * sr) + i] += x[i] * g; }
  wav(path.join(dir, 'pas_' + s + '.wav'), seq);
}
let pire = [9, '']; for (const a of SOLS) for (const b of SOLS) if (a < b) { const d = prof[a].reduce((t, e, i) => t + Math.abs(e - prof[b][i]), 0) / 2; if (d < pire[0]) pire = [d, a + ' / ' + b]; if (d < 0.2) console.log('proches :', a, b, d.toFixed(2)); }
console.log('sols les plus proches :', pire[1], pire[0].toFixed(2), '| calcul total', ms.toFixed(0), 'ms pour', SOLS.length * VARIANTES);
