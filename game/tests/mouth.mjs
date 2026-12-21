import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4185', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1000, height: 600 } });
await p.goto('http://localhost:4185/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 200000 }); await p.waitForTimeout(2000);
const pts = await p.evaluate(() => { const g = window.__game; g.setSetting('alwaysDay', true); for (let k = 0; k < 8; k++) g.ui.closeDialog(); const M = window.__map; const out = []; for (let j = 0; j < 30; j++) for (let i = 0; i < M.W; i++) if (M.cell[M.idx(i, j)] === 'river') { out.push([i, j]); break; } return out.slice(0, 3); });
console.log(JSON.stringify(pts));
for (const [k, [i, j]] of pts.slice(0, 1).entries()) { await p.evaluate(([i, j]) => { const g = window.__game, M = window.__map; const w = M.toWorld(i, j + 3); const q = g.island.standNear(w.x + 2, w.z); g.pos.copy(q); g.player.root.position.copy(q); g.camDist = 10; g.camH = 8; }, [i, j]); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/mouth.png' }); }
await b.close(); srv.kill();
