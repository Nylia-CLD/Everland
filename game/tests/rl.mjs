import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4192', '--strictPort'], { cwd: '/home/claude/game', stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.goto('http://localhost:4192/?test=1&vide=1'); await p.waitForFunction(() => window.__game?.island, null, { timeout: 200000 });
console.log(await p.evaluate(() => { const M = window.__map, H = window.__hAt; const bad = {}; for (let j = 2; j < M.H - 2; j++) for (let i = 2; i < M.W - 2; i++) { const k = M.idx(i, j); const t = M.cell[k]; if (t !== 'grass' && t !== 'sand') continue; if ([[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].some(([a,b]) => M.level[M.idx(i+a,j+b)] !== M.level[k])) continue; const w = M.toWorld(i, j); const g = Math.max(Math.abs(H(w.x + 0.18, w.z) - H(w.x - 0.18, w.z)), Math.abs(H(w.x, w.z + 0.18) - H(w.x, w.z - 0.18))) / 0.36; if (g > 0.42) bad[t] = (bad[t] ?? 0) + 1; } return JSON.stringify(bad); }));
console.log(await p.evaluate(() => JSON.stringify(window.__map.getRamps().map((r) => [Math.hypot(r.u1 - r.u0, r.v1 - r.v0).toFixed(1), (r.h1 - r.h0).toFixed(2)]))));
await b.close(); srv.kill();
