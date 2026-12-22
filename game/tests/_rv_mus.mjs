import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const url of process.argv.slice(2)) {
const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(url); await p.waitForFunction(() => window.__game?.started && window.__game.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 300000 });
await p.waitForTimeout(2000);
const t0 = Date.now();
await p.evaluate(() => { const g = window.__game; for (let k = 0; k < 10; k++) g.ui.closeDialog?.(); g.enter(g.island.buildings.find((q) => q.kind === 'musee')); });
try { await p.waitForFunction(() => window.__game.interior && !window.__game.entering, null, { timeout: 60000 }); console.log(url.slice(-30), 'entré en', Date.now() - t0, 'ms', await p.evaluate(() => window.__game.interior.kind)); } catch { console.log('pas entré', await p.evaluate(() => [!!window.__game.interior, window.__game.entering])); }
console.log(errs.slice(0, 3));
}
await b.close();
