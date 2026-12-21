import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4188', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 680 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4188/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 300000 });

for (const [h, out] of [[11, '/tmp/mx_day.png'], [21, '/tmp/mx_night.png']]) { await p.evaluate((h) => { window.__forceHour = h; const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); const m = g.island.buildings.find((b) => b.kind === 'musee'); g.pos.set(m.door.x + 1.2, g.pos.y, m.door.z + 1.6); g.player.root.position.copy(g.pos); }, h); await p.waitForTimeout(3000); await p.screenshot({ path: out }); }
console.log('errs', errs.slice(0, 3)); await b.close(); srv.kill();
