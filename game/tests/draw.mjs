import { chromium } from 'playwright'; import { spawn } from 'child_process'; import fs from 'fs';
const srv = spawn('npx', ['vite', '--port', '4177', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage(); await p.goto('http://localhost:4177/tests/blank.html');
const [gen, ...seeds] = process.argv.slice(2); const PX = +(process.env.PX ?? 8);
const res = await p.evaluate(async ([gen, seeds, PX]) => { const M = await import('/src/world/map.ts'); const A = await import('/src/ui/mapdraw.ts'); M.GEN.natural = gen.includes('nat'); const out = [];
  for (const s of seeds) { M.generate({ kind: 'home', seed: +s }); const cv = document.createElement('canvas'); A.drawIslandMap(cv, { px: PX, title: s === '84555' ? 'Île Doudou' : 'Île n°' + s }); out.push(cv.toDataURL('image/png')); } return out; }, [gen, seeds, PX]);
res.forEach((d, k) => fs.writeFileSync(`/tmp/D_${gen}_${seeds[k]}.png`, Buffer.from(d.split(',')[1], 'base64')));
await b.close(); srv.kill();
