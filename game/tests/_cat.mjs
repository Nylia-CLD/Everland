import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4197', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 760 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4197/?test=1'); await p.waitForFunction(() => window.__game?.island?.objs?.size > 5, null, { timeout: 300000 }); await p.waitForTimeout(2500);
for (const [t, out] of [['in', '/tmp/cat1.png'], ['out', '/tmp/cat2.png']]) {
  await p.evaluate((t) => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); g.ui.catTab = t; g.ui.page = 1; g.ui.openPhoneApp('catalogue', 'x'); }, t); await p.waitForTimeout(3500); await p.screenshot({ path: out }); }
const n0 = await p.evaluate(() => { const g = window.__game; const m = g.save.money; const c = document.querySelector('.ph-body .card[data-ci]'); c?.click(); return [m, g.save.money]; });
console.log('achat', JSON.stringify(n0), 'ERR', errs.join(' | ')); await b.close(); srv.kill();
