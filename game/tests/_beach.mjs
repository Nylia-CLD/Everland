import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4187', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 600 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4187/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.length > 3, null, { timeout: 300000 }); await p.waitForTimeout(2000);
console.log(JSON.stringify(await p.evaluate(() => { const g = window.__game, I = g.island; const M = window.__mapmod; const out = { tests: 0, bloque: 0, ex: [], types: {} }; for (let x = -10; x <= 10; x += 1) out.types[I.cellAt(x, 0)] = 1;
  // pour des points de sable : peut-on s'y tenir, et y entrer depuis l'herbe voisine ?
  for (let x = -60; x <= 60; x += 0.7) for (let z = -55; z <= 55; z += 0.7) { const c = I.cellAt ? I.cellAt(x, z) : null; if (c !== 'sand') continue; if (!['grass'].includes(I.cellAt(x + 0.7, z)) && !['grass', 'plain', 'land'].includes(I.cellAt(x - 0.7, z)) && !['grass', 'plain', 'land'].includes(I.cellAt(x, z + 0.7)) && !['grass', 'plain', 'land'].includes(I.cellAt(x, z - 0.7))) continue; const h = window.__hAt ? window.__hAt(x, z) : I.at(0,0).y; const r = I.canStand(x, z, h, false); out.tests++; if (!r.ok) { out.bloque++; const gx = (I.canStand(x + 0.18, z, h, false).y - I.canStand(x - 0.18, z, h, false).y); if (out.ex.length < 6) out.ex.push([+x.toFixed(1), +z.toFixed(1), +r.y.toFixed(2), +gx.toFixed(2)]); } }
  return out; })));
console.log('errs', errs); await b.close(); srv.kill();
