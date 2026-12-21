import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4194', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 760 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4194/?test=1&vide=1'); await p.waitForFunction(() => window.__game?.island, null, { timeout: 300000 });
await p.evaluate(async (FN) => { document.querySelectorAll('.toast,.dialog').forEach((e) => e.remove()); const U = await import('/src/ui/ui.ts'); U[FN](() => {}); }, process.env.FN ?? 'islandPicker');
await p.waitForTimeout(6000); await p.screenshot({ path: '/tmp/P.png' });
if (process.env.TABS) { for (const t of ['tenue', 'couleurs', 'acc']) { await p.click(`[data-tab=${t}]`); await p.waitForTimeout(2500); await p.screenshot({ path: `/tmp/P_${t}.png` }); } await p.click('.c2-go'); await p.waitForTimeout(800); await p.screenshot({ path: '/tmp/P_ok.png' }); } console.log('errs', errs.slice(0, 3)); await b.close(); srv.kill();
