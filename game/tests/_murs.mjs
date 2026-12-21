import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4198', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 760 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4198/?test=1'); await p.waitForFunction(() => window.__game?.island?.objs?.size > 5, null, { timeout: 300000 }); await p.waitForTimeout(2500);
await p.evaluate(() => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); g.ui.catTab = "murs"; g.ui.page = 1; g.ui.openPhoneApp('catalogue', 'x'); }); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/murs1.png' });
const r = await p.evaluate(() => { const g = window.__game; const cs = document.querySelectorAll('.ph-body .card[data-ci]'); g.ui.page = 0; g.ui.openPhoneApp("catalogue", "x"); document.querySelectorAll(".ph-body .card[data-ci]")[5]?.click(); g.ui.page = 1; g.ui.openPhoneApp('catalogue', 'x'); const c2 = document.querySelectorAll('.ph-body .card[data-ci]'); c2[6]?.click(); g.ui.closeAll();
  const hb = g.island.buildings.find((x) => x.kind === 'house' && x.owner === g.net.me); g.enter(hb); return g.edits['style:' + hb.id]; });
await p.waitForTimeout(3000); await p.screenshot({ path: '/tmp/murs2.png' }); console.log(JSON.stringify(r), 'ERR', errs.join(' | ')); await b.close(); srv.kill();
