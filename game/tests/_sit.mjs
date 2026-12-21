import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4196', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 600 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4196/?test=1'); await p.waitForFunction(() => window.__game?.island?.objs?.size > 5, null, { timeout: 300000 }); await p.waitForTimeout(1500);
const ids = await p.evaluate(() => [...window.__game.island.objs.keys()].filter((k) => /banc|tente|pique/.test(window.__game.island.edits['obj:' + k]?.k ?? '')));
const res = [];
for (const [n, id] of ids.slice(0, 3).entries()) {
  res.push(await p.evaluate((id) => { const g = window.__game; window.__forceHour = 11; for (let k = 0; k < 8; k++) g.ui.closeDialog(); const o = g.island.objs.get(id); const r = o.mesh.rotation.y; const P = o.mesh.position; g.pos.set(P.x + Math.sin(r) * 1.2, g.pos.y, P.z + Math.cos(r) * 1.2); g.player.root.position.copy(g.pos); g.facing = r + Math.PI; g.player.root.rotation.y = g.facing; g.lastAct = 0; g.action(); g.camDist = 4; g.camH = 1.8; g.camYaw = g.facing; return id + ':' + g.island.edits['obj:' + id].k + ' seat=' + JSON.stringify(g.seat); }, id));
  await p.waitForTimeout(2500); await p.screenshot({ path: `/tmp/sit${n}.png` });
  await p.evaluate(() => window.__game.standUp());
}
console.log(res.join(' | '), errs.slice(0, 2)); await b.close(); srv.kill();
