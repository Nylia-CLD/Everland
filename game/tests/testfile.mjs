import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1000, height: 600 } }); const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
const url = 'file:///mnt/user-data/outputs/Petite%20Ile%20a%20Deux%20-%20TEST.html';
// simule une vieille sauvegarde TEST d'une version précédente
await p.goto(url); await p.evaluate(() => { localStorage.setItem('TEST:__version', 'vieux'); localStorage.setItem('TEST:ile-save', '{"look":{"species":"bunny"},"name":"Vieille","inv":"cassé"}'); });
for (let run = 0; run < 2; run++) {
  await p.goto(url); await p.waitForFunction(() => window.__game?.started && window.__game.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 200000 }).catch(() => {});
  await p.waitForTimeout(4000);
  const a = await p.evaluate(() => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); return { started: g.started, player: !!g.player?.root?.parent, pos: [g.pos.x.toFixed(1), g.pos.z.toFixed(1)], blds: g.island?.buildings?.length }; });
  await p.keyboard.down('s'); await p.waitForTimeout(2500); await p.keyboard.up('s');
  const z2 = await p.evaluate(() => window.__game.pos.z.toFixed(1));
  console.log('run', run, JSON.stringify(a), 'après marche z=', z2);
  await p.screenshot({ path: `/tmp/tf${run}.png` });
}
console.log('ERR', errs.slice(0, 8).join('\n')); await b.close();
