import { chromium } from 'playwright';
import { spawn } from 'child_process';
const [W, H, out, mode] = [+process.argv[2] || 1280, +process.argv[3] || 720, process.argv[4] || '/tmp/g.png', process.argv[5] || 'game'];
const srv = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
await p.goto('http://localhost:4173/');
await p.waitForSelector('.creator2', { timeout: 60000 });
if (mode === 'creator') { await p.waitForTimeout(800); await p.screenshot({ path: out }); }
else {
  await p.fill('#nm', 'Lynda'); await p.click('.c2-go'); await p.click('.c2-confirm .yes');
  await p.waitForTimeout(2500);
  if (mode.startsWith('walk')) { await p.keyboard.down('ArrowUp'); await p.waitForTimeout(1500); await p.keyboard.up('ArrowUp'); }
  if (mode === 'phone') { await p.keyboard.press('t'); await p.waitForTimeout(400); await p.click('[data-app="carte"]'); await p.waitForTimeout(400); }
  if (mode === 'top') { await p.evaluate(() => { const g = window.__game; g.alwaysDay = true; g.camDist = 60; g.camH = 70; }); await p.waitForTimeout(2500); }
  if (mode === 'day') { await p.evaluate(() => { const g = window.__game; g.alwaysDay = true; }); await p.waitForTimeout(1500); }
  if (mode === 'inv') { await p.keyboard.press('2'); await p.waitForTimeout(500); }
  await p.screenshot({ path: out });
  const info = await p.evaluate(() => { const g = window.__game; return { pos: g.pos.toArray().map((v) => +v.toFixed(2)), buildings: g.island.buildings.map((b) => b.kind), npcs: g.npcs.length, things: g.island.things.size, tri: g.renderer.info.render.triangles, calls: g.renderer.info.render.calls }; });
  console.log(JSON.stringify(info));
}
console.log('ERR', errs.slice(0, 8).join('\n'));
await b.close(); srv.kill();
