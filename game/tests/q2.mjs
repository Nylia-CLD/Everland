import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4194', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 560 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 300)); });
await p.goto('http://localhost:4194/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 200000 }); await p.waitForTimeout(2000);
for (const q of ['haute', 'basse']) { await p.evaluate((q) => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); g.settings.quality = q; g.applySettings?.(); const b = g.island.buildings.find((x) => x.villager); const s = g.island.standNear(b.door.x, b.door.z + 3); g.pos.copy(s); g.player.root.position.copy(s); g.camDist = 9; g.camH = 5; }, q); await p.waitForTimeout(3000); await p.screenshot({ path: `/tmp/Q_${q}.png` }); }
console.log(errs.slice(0, 10).join('\n')); await b.close(); srv.kill();
