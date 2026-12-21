import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4195', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); else console.log(m.text().slice(0, 300)); });
await p.goto('http://localhost:4195/planche.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 400000 });
const t0 = Date.now(); await p.evaluate(process.env.JS); await p.waitForTimeout(+(process.env.WAIT||0)); console.log('rendu', Date.now() - t0, 'ms');
await p.waitForTimeout(500); await p.screenshot({ path: process.env.OUT ?? '/tmp/planche.png', omitBackground: !!process.env.ALPHA }); console.log('errs', errs.slice(0, 3)); await b.close(); srv.kill();
