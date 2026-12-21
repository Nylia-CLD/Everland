import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4197', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1300, height: 760 } }); await p.goto('http://localhost:4197/?test=1'); await p.waitForFunction(() => window.__game?.island?.objs?.size > 5, null, { timeout: 300000 }); await p.waitForTimeout(1500);
const labels = await p.evaluate(() => { const g = window.__game; window.__forceHour = 12; for (let k = 0; k < 8; k++) g.ui.closeDialog();
  const kinds = ['terre', 'gravier', 'paves', 'paves_ocre', 'briques', 'briques_chevrons', 'dalles_pierre', 'dalles_ardoise', 'pierre_moussue', 'pierre_taillee', 'dalles', 'sable'];
  // trouver une grande zone d'herbe plate
  const I = g.island; let best = null;
  for (let i = 20; i < 140 && !best; i += 2) for (let j = 20; j < 140 && !best; j += 2) if (I.terrainOk(i, j, 26, 9, false)) best = { i, j };
  const { i, j } = best; I.clearSolids(i - 6, j - 6, 38, 22);
  kinds.forEach((k, n) => { const ci = i + 1 + (n % 6) * 4, cj = j + 1 + Math.floor(n / 6) * 4; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { if ((a === 0 || a === 2) && (b === 0 || b === 2)) continue; g.net.edit('path:' + (ci + a) + ',' + (cj + b), k); } });
  const c = I.at(i + 12, j + 4); g.pos.set(c.x, c.y, c.z + 2); g.player.root.position.copy(g.pos); g.camDist = 15; g.camH = 14; return kinds; });
await p.waitForTimeout(4000); await p.screenshot({ path: '/mnt/user-data/outputs/planches/sols.png' }); console.log(labels.join(', ')); await b.close(); srv.kill();
