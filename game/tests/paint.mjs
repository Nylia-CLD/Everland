import { chromium } from 'playwright'; import { spawn } from 'child_process'; import fs from 'fs';
const srv = spawn('npx', ['vite', '--port', '4179', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage(); await p.goto('http://localhost:4179/tests/blank.html');
const seeds = process.argv.slice(2).map(Number); const SC = +(process.env.SC ?? 6);
const res = await p.evaluate(async ([seeds, SC]) => { const A = await import('/src/ui/mapart.ts'); const M = await import('/src/world/map.ts'); const out = []; for (const s of seeds) { const cv = document.createElement('canvas'); cv.width = M.W * SC; cv.height = M.H * SC; const t0 = performance.now(); A.paintIsland(cv, s); out.push([cv.toDataURL('image/png'), performance.now() - t0]); } return out; }, [seeds, SC]);
res.forEach(([d, t], k) => { fs.writeFileSync(`/tmp/P_${seeds[k]}.png`, Buffer.from(d.split(',')[1], 'base64')); console.log(seeds[k], t.toFixed(0) + 'ms'); });
await b.close(); srv.kill();
