import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4199', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 700 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4199/?test=1'); await p.waitForFunction(() => window.__game?.island?.objs?.size > 5, null, { timeout: 300000 }); await p.waitForTimeout(2500);
for (const k of (process.env.KINDS ?? 'mairie,musee,boutique').split(',')) {
  await p.evaluate((k) => { const g = window.__game; window.__forceHour = 11; for (let q = 0; q < 8; q++) g.ui.closeDialog(); const bd = g.island.buildings.find((x) => x.kind === k); const d = bd.door;
    g.pos.set(d.x + 1.5, g.pos.y, d.z + 4); g.player.root.position.copy(g.pos); g.camDist = 11; g.camH = 4; return [d.x, d.z]; }, k);
  await p.waitForTimeout(5000); await p.screenshot({ path: `/tmp/bf_${k}.png` }); }
console.log('ERR', errs.join(' | ')); await b.close(); srv.kill();
