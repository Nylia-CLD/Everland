import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4188', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 640 } });
const errs = []; p.on('pageerror', (e) => errs.push('PAGE ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
const ev = (f, a) => p.evaluate(f, a);
const shot = async (n, w = 1500) => { await p.waitForTimeout(w); await p.screenshot({ path: `/tmp/D${n}.png` }); };
await p.goto('http://localhost:4188/'); await p.waitForSelector('.creator2', { timeout: 120000 });
await p.fill('#nm', 'Lynda'); await p.click('.c2-go'); await p.click('.c2-confirm .yes');
await p.waitForSelector('.isle', { timeout: 30000 }); await p.waitForTimeout(400);
await p.click('.isle[data-n="1"]'); await p.click('.go'); await p.waitForTimeout(3000);
await shot('intro', 1500);
const intro = await ev(() => { const g = window.__game; const t = []; return { tent: g.built('tente'), mayorOut: !!g.mayorOut, plan: g.count('plan_maison'), dialog: document.querySelector('.dialog')?.textContent?.slice(0, 160) }; });
console.log('intro', JSON.stringify(intro));
await ev(() => { const g = window.__game; g.setSetting('alwaysDay', 1); for (let k = 0; k < 6; k++) g.ui.closeDialog(); });
// poser la tente via le flux normal
const tent = await ev(() => { const g = window.__game; g.moveTent(); const st = window.__map; for (let k = 0; k < 40; k++) { g.movePlaceholder?.(); } return !!g.placing; });
await ev(() => { const g = window.__game; g.action(); }); await p.waitForTimeout(800);
const door = await ev(() => { const g = window.__game; for (let k = 0; k < 6; k++) g.ui.closeDialog(); const t = g.island.buildings.find((b) => b.id === 'tente'); const q = g.island.standNear(t.door.x, t.door.z + 2.2); g.pos.copy(q); g.player.root.position.copy(q); return [t.door.x, t.door.z]; });
for (let k = 0; k < 90; k++) { await ev(() => { const g = window.__game; g.joy = { on: true, x: 0, y: -1 }; g.movePlayer(1 / 60); g.player.anim.speed = 1; g.updateHint(); }); if (await ev(() => !!window.__game.interior)) break; }
console.log('auto-door', await ev(() => !!window.__game.interior));
await ev(() => { const g = window.__game; g.joy = { on: false, x: 0, y: 0 }; });
console.log('tent placed', await ev(() => ({ tent: window.__game.built('tente'), mayorOut: !!window.__game.mayorOut })));
// ponts automatiques
console.log('bridges', await ev(() => [...window.__game.island.things.values()].filter((t) => t.type === 'bridge').length));
await ev(() => { const g = window.__game; const br = [...g.island.things.values()].find((t) => t.type === 'bridge'); if (br) { const q = g.island.standNear(br.mesh.position.x, br.mesh.position.z + 3); g.pos.copy(q); g.player.root.position.copy(q); g.camDist = 9; g.camH = 6; } }); await shot('bridge');
// aéroport : valises + avion
await ev(() => { const g = window.__game; const a = g.island.buildings.find((x) => x.id === 'aeroport'); const main = g.island.decks.find((d) => d.x1 - d.x0 > 12); g.pos.set(main.x1 - 1.5, 0.24, main.z1 - 1.5); g.player.root.position.copy(g.pos); g.camDist = 8; g.camH = 4; g.camYaw = -0.6; }); await shot('air', 2000);
await ev(() => { const g = window.__game; const main = g.island.decks.find((d) => d.x1 - d.x0 > 12); g.pos.set((main.x0 + main.x1) / 2 + 2, 0.24, main.z1 - 1.2); g.player.root.position.copy(g.pos); g.camDist = 7; g.camH = 2.5; g.camYaw = Math.PI; }); await shot('plane', 2000);
// rampe : monter jusqu'en haut
const ramp = await ev(() => { const g = window.__game; const M = window.__map; g.camYaw = 0;
  let spot = null; for (let j = 20; j < 80 && !spot; j++) for (let i = 10; i < 100; i++) { const c = M.cell; const k = M.idx(i, j); if (c[k] === 'grass' && c[M.idx(i, j + 2)] === 'cliff' && c[M.idx(i, j + 5)] === 'grass' && M.level[M.idx(i, j + 5)] === M.level[k] + 1 && c[M.idx(i - 3, j)] === 'grass' && c[M.idx(i + 3, j)] === 'grass') { spot = [i, j]; break; } }
  if (!spot) return 'no spot'; const w = M.toWorld(spot[0], spot[1]); const q = g.island.standNear(w.x, w.z); g.pos.copy(q); g.player.root.position.copy(q); g.facing = Math.PI;
  g.give('plan_rampe'); g.useItem(g.save.inv.findIndex((s) => s && s.id === 'plan_rampe')); return { spot, y0: g.pos.y };
});
await p.waitForTimeout(3500);
const up = await ev(() => { const g = window.__game; const y0 = g.pos.y; const z0 = g.pos.z; for (let k = 0; k < 600; k++) { if (g.ui.dialogOpen) g.ui.closeDialog(); g.joy = { on: true, x: 0, y: -1 }; g.movePlayer(1 / 60); } g.joy = { on: false, x: 0, y: 0 }; return { y0, y1: g.pos.y, dz: z0 - g.pos.z }; });
console.log('ramp', JSON.stringify(ramp), 'up', JSON.stringify(up));
await ev(() => { const g = window.__game; g.camDist = 9; g.camH = 6; }); await shot('ramp');
console.log('ERR', errs.slice(0, 5).join('\n'));
await b.close(); srv.kill();
