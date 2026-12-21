import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4189', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 600 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 150)); });
await p.goto('http://localhost:4189/?test=1'); await p.waitForFunction(() => window.__game?.island?.buildings?.length > 3, null, { timeout: 300000 }); await p.waitForTimeout(2000);
const r = await p.evaluate(async () => {
  const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); window.__forceHour = 12; const M = window.__map; const out = {};
  // cherche une case au pied d'une falaise : devant (+z ou -z, ±x) le terrain monte d'environ 1
  const H = (x, z) => g.island.heightAt ? g.island.heightAt(x, z) : 0; const hA = window.__hAt || H;
  let spot = null;
  for (let x = -30; x <= 30 && !spot; x += 0.5) for (let z = -30; z <= 30 && !spot; z += 0.5) for (const [f, dx, dz] of [[0, 0, 1], [Math.PI, 0, -1], [Math.PI / 2, 1, 0], [-Math.PI / 2, -1, 0]]) {
    const y0 = hA(x, z), y1 = hA(x + dx * 1.5, z + dz * 1.5); if (y1 - y0 > 0.9 && y1 - y0 < 2.5 && g.island.canStand(x, z, y0, false).ok && g.island.canStand(x + dx * 1.5, z + dz * 1.5, y1, false).ok && !g.island.waterAt?.(x, z)) { spot = { x, z, f, y0 }; break; } }
  if (!spot) return { err: 'pas de falaise trouvée' };
  g.pos.set(spot.x, spot.y0, spot.z); g.player.root.position.copy(g.pos); g.facing = spot.f; g.save.tool = 'ladder'; g.player.setTool('ladder'); out.y0 = +g.pos.y.toFixed(2);
  g.lastAct = 0; g.action(); out.ladders = g.ladders.length; const L = g.ladders[0]; out.a = L && [L.a.x, L.a.y, L.a.z].map((v) => +v.toFixed(2)); out.b = L && [L.b.x, L.b.y, L.b.z].map((v) => +v.toFixed(2)); out.pos = [g.pos.x, g.pos.y, g.pos.z].map((v) => +v.toFixed(2)); await new Promise((r) => setTimeout(r, 1500));
  g.save.tool = 'net'; g.player.setTool('net'); g.lastAct = 0; out.near1 = !!g.ladderNear(); out.pos1 = [g.pos.x, g.pos.y, g.pos.z].map((v) => +v.toFixed(2)); g.action(); out.ma = g.moveAnim && [g.moveAnim.to.x, g.moveAnim.to.y, g.moveAnim.to.z].map((v) => +v.toFixed(2)); for (let k = 0; k < 100 && g.moveAnim; k++) await new Promise((r) => setTimeout(r, 200)); out.yTop = +g.pos.y.toFixed(2);
  g.lastAct = 0; out.near2 = !!g.ladderNear(); g.action(); for (let k = 0; k < 100 && g.moveAnim; k++) await new Promise((r) => setTimeout(r, 200)); out.yBack = +g.pos.y.toFixed(2);
  return out; });
console.log(JSON.stringify(r)); await p.evaluate(() => { const g = window.__game; g.camera.zoom = 2; g.camera.updateProjectionMatrix(); }); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/lad1.png' });
console.log(JSON.stringify(await p.evaluate(async () => { const g = window.__game; g.save.tool = 'ladder'; g.player.setTool('ladder'); g.lastAct = 0; g.action(); await new Promise((r) => setTimeout(r, 400)); return { apresReprise: g.ladders.length }; })));
await p.evaluate(() => { const g = window.__game; g.save.tool = 'can'; g.player.setTool('can'); g.facing = 0.6; g.waterFlowers(); }); await p.waitForTimeout(500); console.log('gouttes', await p.evaluate(() => { const g = window.__game; let n = 0; g.scene.traverse((o) => { if (o.isMesh && o.geometry?.parameters?.radius === 0.032) n++; }); const t = g.player.toolSlot.children[0]; return { n, spout: !!t?.userData?.spout, kids: g.player.toolSlot.children.length }; })); await p.screenshot({ path: '/tmp/water1.png' });
console.log('errs', errs); await b.close(); srv.kill();
