import { chromium } from 'playwright'; import { spawn } from 'child_process'; import fs from 'fs';
const srv = spawn('npx', ['vite', '--port', '4193', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader'] });
const p = await b.newPage(); await p.goto('http://localhost:4193/tests/blank.html').catch(() => {});
const seeds = process.argv.slice(2).map(Number);
const res = await p.evaluate(async (seeds) => { const M = await import('/src/world/map.ts'); const out = []; for (const s of seeds) { const px = M.preview({ kind: 'home', seed: s }); const ramps = M.getRamps().map((r) => Math.hypot(r.u1 - r.u0, r.v1 - r.v0).toFixed(1)); const c = document.createElement('canvas'); c.width = M.W; c.height = M.H; c.getContext('2d').putImageData(new ImageData(px, M.W, M.H), 0, 0); const c2 = document.createElement('canvas'); c2.width = M.W * 4; c2.height = M.H * 4; const x = c2.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, c2.width, c2.height); x.fillStyle = '#000'; x.font = '20px sans-serif'; x.fillText('seed ' + s + ' ramps ' + ramps.join(','), 8, 24); out.push(c2.toDataURL()); } return out; }, seeds);
res.forEach((d, k) => fs.writeFileSync(`/tmp/M_${seeds[k]}.png`, Buffer.from(d.split(',')[1], 'base64')));
await b.close(); srv.kill();
