import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4189', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 640 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message));
const ev = (f, a) => p.evaluate(f, a);
await p.goto('http://localhost:4189/'); await p.waitForSelector('.creator2', { timeout: 120000 });
await p.fill('#nm', 'Lynda'); await p.click('.c2-go'); await p.click('.c2-confirm .yes');
await p.waitForSelector('.isle', { timeout: 30000 }); await p.waitForTimeout(400);
await p.click('.isle[data-n="1"]'); await p.click('.go'); await p.waitForTimeout(3500);
await ev(() => { const g = window.__game; g.setSetting('alwaysDay', 1); for (let k = 0; k < 6; k++) g.ui.closeDialog(); const a = g.island.buildings.find((x) => x.id === 'aeroport'); g.enter(a); });
await p.waitForTimeout(3500); await p.screenshot({ path: '/tmp/A1.png' });
for (const [n, dx, dz] of [['A2', -4.5, -1.5], ['A3', 4.5, -1.5], ['A4', 0, -3.5]]) { await ev(([dx, dz]) => { const g = window.__game; g.pos.set(3000 + dx, g.pos.y, 3000 + dz); g.player.root.position.copy(g.pos); }, [dx, dz]); await p.waitForTimeout(1500); await p.screenshot({ path: `/tmp/${n}.png` }); }
console.log('ERR', errs.join('\n')); await b.close(); srv.kill();
