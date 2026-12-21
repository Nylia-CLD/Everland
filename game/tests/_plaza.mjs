import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4190', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 700 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4190/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee') && window.__game.island.objs.size > 2, null, { timeout: 300000 }); await p.waitForTimeout(2500);
const shots = [['/tmp/pl1.png', 0, 3, 16], ['/tmp/pl2.png', 10, 1.5, 14], ['/tmp/pl3.png', 4, 2, 30]];
for (const [out, dx, dz, cam] of shots) { await p.evaluate(([dx, dz, cam]) => { window.__forceHour = 11; const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); const o = g.island.objs.get('test_cerf'); const c = o ? o.mesh.position : g.island.buildings.find((b) => b.kind === 'musee').door; g.pos.set(c.x + dx, g.pos.y, c.z + dz); g.player.root.position.copy(g.pos); g.camDist = cam; g.camH = cam * 0.6; }, [dx, dz, cam]); await p.waitForTimeout(3500); await p.screenshot({ path: out }); }
console.log('errs', errs.slice(0, 3)); await b.close(); srv.kill();
