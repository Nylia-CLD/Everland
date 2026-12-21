import { chromium } from 'playwright'; import { spawn } from 'child_process'; import fs from 'fs';
const srv = spawn('npx', ['vite', '--port', '4176', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage(); await p.goto('http://localhost:4176/tests/blank.html');
const seeds = process.argv.slice(2).map(Number); const PX = +(process.env.PX ?? 5);
const res = await p.evaluate(async ([seeds, PX]) => { const A = await import('/src/world/genac.ts'); return seeds.map((s) => { const cv = document.createElement('canvas'); A.drawAC(cv, A.genAC(s), PX, s === 84555 ? 'Doudou' : ''); return cv.toDataURL('image/png'); }); }, [seeds, PX]);
res.forEach((d, k) => fs.writeFileSync(`/tmp/AC_${seeds[k]}.png`, Buffer.from(d.split(',')[1], 'base64')));
await b.close(); srv.kill();
