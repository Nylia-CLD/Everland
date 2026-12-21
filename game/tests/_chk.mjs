import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4191', '--strictPort'], { stdio: 'ignore', cwd: '/home/claude/game' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 200)); });
await p.goto('http://localhost:4191/?test=1'); await p.waitForTimeout(60000);
console.log(await p.evaluate(() => { const g = window.__game; return g ? { b: g.island?.buildings?.map((x) => x.kind), objs: [...(g.island?.objs?.keys() ?? [])].slice(0, 20) } : 'no game'; }));
console.log(errs.slice(0, 6)); await b.close(); srv.kill();
