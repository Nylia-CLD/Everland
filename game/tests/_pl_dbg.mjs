import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4196', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
await p.goto('http://localhost:4196/planche.html'); for (let k = 0; k < 6; k++) { await p.waitForTimeout(10000); const r = await p.evaluate(() => !!window.__ready); if (r) { console.log('ready après', (k + 1) * 10, 's'); break; } } console.log(errs.slice(0, 5)); await b.close(); srv.kill();
