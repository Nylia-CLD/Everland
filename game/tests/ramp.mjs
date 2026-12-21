import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4185', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 640 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message));
const ev = (f, a) => p.evaluate(f, a);
await p.goto('http://localhost:4185/'); await p.waitForSelector('.creator2', { timeout: 120000 });
await p.fill('#nm', 'Lynda'); await p.click('.c2-go'); await p.click('.c2-confirm .yes');
await p.waitForSelector('.isle', { timeout: 30000 }); await p.waitForTimeout(400);
await p.click('.isle[data-n="1"]'); await p.click('.go'); await p.waitForTimeout(4500);
const r = await ev(async () => {
  const g = window.__game; g.ui.closeDialog(); g.setSetting('alwaysDay', 1); const M = window.__map;
  const before = (await import('/src/world/map.ts').catch(() => null)) ? 0 : 0;
  // trouver un pied de falaise : herbe niveau 1, falaise 2 cases au nord, herbe niveau 2 à 5 cases
  let spot = null; for (let j = 20; j < 80 && !spot; j++) for (let i = 10; i < 100; i++) { const c = M.cell, L = window.__game.island; const k = M.idx(i, j); if (c[k] === 'grass' && c[M.idx(i, j + 2)] === 'cliff' && c[M.idx(i, j + 5)] === 'grass' && M.level[M.idx(i, j + 5)] === M.level[k] + 1 && c[M.idx(i - 2, j)] === 'grass' && c[M.idx(i + 2, j)] === 'grass') { spot = [i, j]; break; } }
  if (!spot) return 'no spot';
  const w = M.toWorld(spot[0], spot[1]); const q = g.island.standNear(w.x, w.z); g.pos.copy(q); g.player.root.position.copy(q);
  g.give('plan_rampe'); const slot = g.save.inv.findIndex((s) => s.id === 'plan_rampe');
  const res = []; for (const f of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) { g.facing = f; const n0 = g.save.inv.filter((s) => s.id === 'plan_rampe').length; g.useItem(g.save.inv.findIndex((s) => s.id === 'plan_rampe')); const n1 = g.save.inv.filter((s) => s.id === 'plan_rampe').length; res.push([f, n0 - n1, [...document.querySelectorAll('.toast')].map((t) => t.textContent).slice(-1)[0], g.dir().x.toFixed(2), g.dir().z.toFixed(2)]); if (n0 - n1) break; }
  return { spot, res, edits: g.edits['ramps'] };
});
console.log(JSON.stringify(r));
await p.waitForTimeout(3000);
const r2 = await ev(() => { const g = window.__game; const M = window.__map; const o = g.pos; const c = M.cell; const { i, j } = { i: Math.floor(o.x - (-56)), j: Math.floor(-o.z - (-44)) }; let n = 0; for (let a = -3; a <= 3; a++) for (let bb = 0; bb <= 6; bb++) if (c[M.idx(i + a, j + bb)] === 'ramp') n++; return { rampCells: n, err: 0 }; });
console.log(JSON.stringify(r2));
await ev(() => { const g = window.__game; g.camDist = 9; g.camH = 6; });
await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/ramp.png' });
console.log('ERR', errs.join('\n'));
await b.close(); srv.kill();
