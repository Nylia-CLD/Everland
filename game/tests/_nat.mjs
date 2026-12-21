import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4187', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 680 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
await p.goto('http://localhost:4187/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 300000 }); await p.waitForTimeout(1500);
const info = await p.evaluate(() => { window.__forceHour = 11; const g = window.__game, I = g.island; window.__itemColor = (it) => ({ rouge: 0xe0303a, blanche: 0xfbf8f0, jaune: 0xffd23a })[it.split('_')[2]]; for (let k = 0; k < 8; k++) g.ui.closeDialog();
  // cherche un coin dégagé de 9×7 cases près du joueur
  const pc = g.frontCell(0); let best = null;
  for (let r = 0; r < 30 && !best; r++) for (let a = -r; a <= r && !best; a++) for (const [di, dj] of [[a, -r], [a, r], [-r, a], [r, a]]) { const i0 = pc.i + di, j0 = pc.j + dj; let ok = true; for (let x = 0; x < 9 && ok; x++) for (let y = 0; y < 7 && ok; y++) { const q = I.at(i0 + x, j0 + y), q0 = I.at(i0, j0); if (I.cellAt(q.x, q.z) !== 'grass' || Math.abs(q.y - q0.y) > 0.05 || I.occ[(j0 + y) * 122 + i0 + x] === 3) ok = false; } if (ok) { best = [i0, j0]; break; } }
  if (!best) return 'pas de place'; const [i0, j0] = best;
  const put = (k, i, j) => I.setObj('t' + k + i + j, { k, i: i0 + i, j: j0 + j, r: 0 });
  for (let x = -1; x < 10; x++) for (let y = -1; y < 8; y++) I.clearArea?.(i0 + x, j0 + y, 1, 1);
  put('o_ruche_bois', 1, 1); put('o_ruche_bleue', 3, 1); put('o_ruche_bois', 5, 1); put('o_etal_miel', 6, 4); put('o_tonneau', 1, 4); put('o_pots_miel', 2, 4);
  const sp = ['tulipe', 'rose', 'cosmos', 'pensee', 'anemone', 'lys', 'jacinthe', 'chrysantheme']; const cols = ['rouge', 'blanche', 'jaune', 'rose', 'orange', 'violette', 'bleue'];
  for (let x = 0; x < 9; x++) { const s = sp[x % 8]; const sd = window.__M?.D ?? null; for (const y of [0, 6]) { const c = ['rouge', 'blanche', 'jaune'][(x + y) % 3]; const it = 'fl_' + s + '_' + c; I.addFlower(i0 + x, j0 + y, window.__itemColor(it), it); const t = I.things.get(I.key('flower', i0 + x, j0 + y)); } }
  I.addTree(i0 - 3, j0 + 2, 'fruit', 'pousse_poufs'); I.addTree(i0 + 11, j0 + 2, 'fruit', 'pomme');
  const p0 = I.at(i0 + 4, j0 + 3); g.pos.set(p0.x, p0.y, p0.z + 4.5); g.player.root.position.copy(g.pos); return [i0, j0]; });
console.log('place', info); await p.waitForTimeout(3500); await p.screenshot({ path: '/tmp/nat1.png' });
await p.evaluate(() => { const g = window.__game; g.camDist = 22; g.camH = 14; g.pos.z -= 0; }); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/nat2.png' });
console.log('errs', errs.slice(0, 4)); await b.close(); srv.kill();
