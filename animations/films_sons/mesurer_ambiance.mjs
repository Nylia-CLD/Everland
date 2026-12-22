// Mesure l'ambiance (force, crête, temps de calcul, raccord des boucles) et écrit un WAV par son.
import fs from 'fs'; import path from 'path'; import { registerHooks } from 'module';
registerHooks({ resolve: (s, c, n) => { try { return n(s, c); } catch (e) { return n(s + '.ts', c); } } });
const A = await import('../../game/src/son/ambiance.ts'), { force, filtre } = await import('../../game/src/son/dsp.ts');
const sr = A.SR_AMB, dir = process.argv[2] || '/tmp/sons'; fs.mkdirSync(dir, { recursive: true });
const wav = (f, x) => { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF'); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-1, Math.min(1, x[i])) * 32767, 44 + i * 2); fs.writeFileSync(path.join(dir, f), b); };
const bandes = [150, 300, 600, 1200, 2400, 4800];
const dire = (nom, x, ms) => { const E = bandes.map((f) => filtre(Float32Array.from(x), sr, 'bande', f, 1.4).reduce((a, v) => a + v * v, 0)), T = E.reduce((a, b) => a + b, 0); let p = 0; for (const v of x) p = Math.max(p, Math.abs(v));
  console.log(nom.padEnd(16), (x.length / sr).toFixed(1) + 's', 'crête', p.toFixed(2), 'force', force(x, sr).toFixed(3), 'calcul', ms.toFixed(0) + 'ms', x.every(Number.isFinite) ? '' : 'NaN!', E.map((e) => (e / T * 100).toFixed(0).padStart(3)).join('')); };
for (const b of A.BOUCLES) { const t = performance.now(), x = A.rendreBoucle(b), ms = performance.now() - t; dire(b, x, ms);
  let d = 0, m = 0; for (let i = 1; i < x.length; i++) d = Math.max(d, Math.abs(x[i] - x[i - 1])); m = Math.abs(x[0] - x[x.length - 1]); if (m > d) console.log('  RACCORD BRUSQUE', m, d); wav('amb_' + b + '.wav', x); }
for (let k = 0; k < 3; k++) { const t = performance.now(), x = A.rendreVague(k); dire('vague' + k, x, performance.now() - t); wav('amb_vague' + k + '.wav', x); }
for (const v of A.VOIX) { const t = performance.now(), x = A.rendreVoix(v, 0); dire(v, x, performance.now() - t); wav('amb_' + v + '.wav', x); }
