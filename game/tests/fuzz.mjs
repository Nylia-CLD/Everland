import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4196', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1000, height: 600 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:4196/'); await p.waitForSelector('.creator2', { timeout: 120000 });
await p.fill('#nm', 'Test'); await p.click('.c2-go'); await p.click('.c2-confirm .yes');
await p.waitForSelector('.isle', { timeout: 30000 }); await p.waitForTimeout(400); await p.click('.isle[data-n="2"]'); await p.click('.go'); await p.waitForTimeout(4000);
const r = await p.evaluate(async () => {
  const g = window.__game; g.renderer.render = () => {}; if (g.post) g.post.render = () => {}; const tools = ['none', 'net', 'rod', 'shovel', 'axe', 'can', 'sling', 'pole', 'ladder']; let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const log = { steps: 0, enters: 0, catches: 0, digs: 0 };
  for (const id of ['plan_maison', 'plan_rampe', 'friandise_lion', 'pomme', 'buisson', 'pousse', 'graine_carotte']) g.give(id);
  g.save.money = 50000;
  for (let s = 0; s < 800; s++) {
    if (g.ui.dialogOpen && rnd() < 0.7) { const btn = document.querySelector('.choices button'); if (btn && rnd() < 0.5) btn.click(); else g.ui.closeDialog(); }
    if (g.ui.blocking() && rnd() < 0.3) g.ui.closeAll?.();
    const t = tools[Math.floor(rnd() * tools.length)]; if (rnd() < 0.05) { g.save.tool = t; g.player.setTool(t); }
    const a = rnd() * 6.28; g.joy = { on: true, x: Math.cos(a), y: Math.sin(a) };
    for (let k = 0; k < 10; k++) g.frame();
    g.joy = { on: false, x: 0, y: 0 };
    if (rnd() < 0.3) { try { g.action(); } catch (e) { return 'action: ' + e.message + ' tool=' + g.save.tool; } }
    if (rnd() < 0.02) { try { g.useItem(Math.floor(rnd() * g.save.inv.length)); } catch (e) { return 'use: ' + e.message; } }
    if (rnd() < 0.01 && g.placing) g.cancelPlacing();
    if (rnd() < 0.01 && g.interior) g.exitInterior();
    if (rnd() < 0.005) g.toggleDeco?.();
    if (g.interior) log.enters++;
    log.steps++;
  }
  return log;
});
console.log(JSON.stringify(r));
console.log('ERR', errs.slice(0, 10).join('\n'));
await b.close(); srv.kill();
