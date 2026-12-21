import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4187', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 640 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
await p.goto('http://localhost:4187/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 200000 }); await p.waitForTimeout(2000);
await p.evaluate(() => { const g = window.__game; g.setSetting('alwaysDay', true); for (let k = 0; k < 8; k++) g.ui.closeDialog(); });
const kinds = process.argv.slice(2);
for (const kind of kinds) { await p.evaluate((kind) => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); const b = g.island.buildings.find((x) => x.kind === kind); if (b) g.enter(b); }, kind); await p.waitForTimeout(3500);
  for (const [k, [dx, dz]] of [[0, 2.5], [-2.5, -0.5], [2.5, -0.5]].entries()) { await p.evaluate(([dx, dz]) => { const g = window.__game; if (!g.interior) return; g.pos.set(3000 + dx, g.pos.y, 3000 + dz); g.player.root.position.copy(g.pos); }, [dx, dz]); await p.waitForTimeout(1500); await p.screenshot({ path: `/tmp/I_${kind}${k}.png` }); }
  await p.evaluate(() => { const g = window.__game; if (g.interior) g.exitInterior(); }); await p.waitForTimeout(2500); }
console.log('ERR', errs.join('\n')); await b.close(); srv.kill();
