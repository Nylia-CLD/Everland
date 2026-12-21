import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4193', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 650 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
await p.goto('http://localhost:4193/?test=1&vide=1&saison=ete&seed=' + (process.env.SEED ?? '84555')); await p.waitForFunction(() => window.__game?.island, null, { timeout: 200000 }); await p.waitForTimeout(2500);
await p.evaluate((y) => { window.__yaw = y; const g = window.__game; g.setSetting('alwaysDay', true); for (let k = 0; k < 8; k++) g.ui.closeDialog(); document.querySelectorAll('.toast,.dialog').forEach((e) => e.remove()); }, +(process.env.YAW ?? 0));
const shots = process.env.SHOTS ? JSON.parse(process.env.SHOTS) : [['plage', 'airport', 0, 3, 14, 8], ['etang', 'pond', 0, -4, 10, 6]];
for (const [name, what, di, dj, cd, ch] of shots) {
  const ok = await p.evaluate(([what, di, dj, cd, ch]) => { const g = window.__game, M = window.__map; let i, j;
    if (what === 'airport') { i = M.SPOTS.airport.i; j = M.SPOTS.airport.j; } else { let f = null; for (let jj = 0; jj < M.H && !f; jj++) for (let ii = 0; ii < M.W; ii++) if (M.cell[M.idx(ii, jj)] === what) { f = [ii, jj]; break; } if (!f) return false; [i, j] = f; }
    const w = M.toWorld(i + di, j + dj); const q = g.island.standNear(w.x, w.z); g.pos.copy(q); g.player.root.position.copy(q); g.camDist = cd; g.camH = ch; g.camYaw = window.__yaw ?? 0; return true; }, [what, di, dj, cd, ch]);
  if (!ok) { console.log('pas de', what); continue; }
  await p.waitForTimeout(2500); await p.screenshot({ path: `/tmp/S_${name}.png` });
}
console.log('errs', errs.slice(0, 3)); await b.close(); srv.kill();
