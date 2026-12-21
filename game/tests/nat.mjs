import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4189', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = [];
for (const sa of (process.env.SA ?? 'ete,hiver').split(',')) {
  const p = await b.newPage({ viewport: { width: 1000, height: 620 } }); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:4189/?test=1&vide=1&saison=' + sa); await p.waitForFunction(() => window.__game?.island, null, { timeout: 200000 }); await p.waitForTimeout(2500);
  await p.evaluate(() => { const g = window.__game; g.setSetting('alwaysDay', true); for (let k = 0; k < 8; k++) g.ui.closeDialog(); });
  // endroit avec beaucoup d'arbres variés
  const spot = await p.evaluate(() => { const g = window.__game; const T = [...g.island.things.values()]; let best = null, bs = -1; for (const t of T) { if (t.type !== 'tree') continue; const near = T.filter((u) => Math.hypot(u.i - t.i, u.j - t.j) < 7); const kinds = new Set(near.filter((u) => u.type === 'tree').map((u) => u.data.kind + (u.data.fruit ?? ''))); const sc = kinds.size * 3 + near.filter((u) => u.type === 'berry' || u.type === 'rock').length * 2; if (sc > bs) { bs = sc; best = t; } } const M = window.__map; const w = M.toWorld(best.i, best.j - 4); const q = g.island.standNear(w.x, w.z); g.pos.copy(q); g.player.root.position.copy(q); g.camDist = 17; g.camH = 9; g.ui.closeDialog(); document.querySelectorAll(".toast,.dialog").forEach((e) => e.remove()); return [best.i, best.j]; });
  await p.waitForTimeout(2500); await p.screenshot({ path: `/tmp/N_${sa}.png` });
  await p.close();
}
console.log('errs', errs.slice(0, 3)); await b.close(); srv.kill();
