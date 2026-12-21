import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4192', '--strictPort'], { stdio: 'ignore', cwd: '/home/claude/game' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.goto('http://localhost:4192/?test=1'); await p.waitForFunction(() => window.__game?.island?.objs?.size > 5, null, { timeout: 300000 });
console.log(await p.evaluate(() => { const g = window.__game, I = g.island; const out = {}; for (let r = 0; r < 40; r += 4) { const k = I.canBuild(70 + r, 60, 7, 7); out[k] = (out[k] || 0) + 1; } const cnt = {}; for (let i = 0; i < 160; i += 2) for (let j = 0; j < 160; j += 2) { const k = String(I.canBuild(i, j, 7, 7)); cnt[k] = (cnt[k] || 0) + 1; } return JSON.stringify(cnt); }));
await b.close(); srv.kill();
