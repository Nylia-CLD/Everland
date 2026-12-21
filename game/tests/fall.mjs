import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4187', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 560 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4187/?test=1&vide=1&seed=' + (process.env.SEED ?? '84555')); await p.waitForFunction(() => window.__game?.island, null, { timeout: 200000 }); await p.waitForTimeout(3000);
await p.evaluate(() => { const g = window.__game; g.setSetting('alwaysDay', true); for (let k = 0; k < 8; k++) g.ui.closeDialog(); });
const falls = await p.evaluate(() => { const M = window.__map; const out = []; for (let j = 1; j < M.H - 1; j++) for (let i = 1; i < M.W - 1; i++) { const k = M.idx(i, j); if (M.cell[k] !== 'river') continue; const k2 = M.idx(i, j + 1); if (M.cell[k2] === 'river' && M.level[k2] !== M.level[k] && M.level[k] > 0) { if (out.every((o) => Math.hypot(o[0] - i, o[1] - j) > 10)) out.push([i, j, M.level[k], M.level[k2]]); } } return out; });
console.log(JSON.stringify(falls));
for (const [n, f] of falls.slice(0, 3).entries()) {
  await p.evaluate(([i, j]) => { const g = window.__game, M = window.__map; const w = M.toWorld(i, j - 5); const q = g.island.standNear(w.x + 3, w.z); g.pos.copy(q); g.player.root.position.copy(q); g.camDist = 13; g.camH = 7; }, f);
  await p.waitForTimeout(2500); await p.screenshot({ path: `/tmp/F_${n}.png` });
}
console.log('errs', errs.slice(0, 3)); await b.close(); srv.kill();
