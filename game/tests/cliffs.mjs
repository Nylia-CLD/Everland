import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4196', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 560 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4196/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 200000 }); await p.waitForTimeout(2500);
const spots = await p.evaluate(() => { const g = window.__game; g.setSetting?.('alwaysDay', 1); for (let k = 0; k < 8; k++) g.ui.closeDialog(); const M = window.__map; const out = []; for (let j = 4; j < M.H - 4; j += 3) for (let i = 4; i < M.W - 4; i += 3) { const a = window.__hAt(M.toWorld(i, j).x, M.toWorld(i, j).z), c = window.__hAt(M.toWorld(i, j + 2).x, M.toWorld(i, j + 2).z); if (c - a > 1.2) out.push([i, j]); } const pick = []; for (let k = 0; k < 6; k++) pick.push(out[Math.floor((k + 0.5) * out.length / 6)]); return { n: out.length, pick, ramps: M.getRamps().length }; });
console.log(JSON.stringify(spots));
let k = 0; for (const [i, j] of spots.pick) { await p.evaluate(([i, j]) => { const g = window.__game, M = window.__map; const w = M.toWorld(i, j - 2); const q = g.island.standNear(w.x, w.z); g.pos.copy(q); g.player.root.position.copy(q); g.camDist = 11; g.camH = 7; }, [i, j]); await p.waitForTimeout(1800); await p.screenshot({ path: `/tmp/C_${k++}.png` }); }
await p.evaluate(() => { const g = window.__game; g.toggleTopView(true); g.topH = 70; }); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/C_top.png' });
console.log('ERR', errs.join('\n')); await b.close(); srv.kill();
