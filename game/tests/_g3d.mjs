import { chromium } from 'playwright'; import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', '--port', '4191', '--strictPort'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 4000));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 700 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://localhost:4191/?test=1'); await p.waitForFunction(() => window.__game?.island?.objs?.size > 5, null, { timeout: 300000 }); await p.waitForTimeout(2500);
const go = (o) => p.evaluate((o) => { const g = window.__game; window.__forceHour = o.h; for (let k = 0; k < 8; k++) g.ui.closeDialog(); let c;
  if (o.what === 'plaza') { const x = g.island.objs.get('test_cerf'); c = x.mesh.position; }
  else if (o.what === 'bridge') { const br = g.island.bridgeList[0]; c = { x: br.x0 + br.dx * br.len / 2, z: br.z0 + br.dz * br.len / 2 }; }
  else { const cb = g.island.buildings.find((b) => b.kind === 'camping'); if (!cb) return g.island.buildings.map((b) => b.kind).join(','); c = cb.door; }
  g.pos.set(c.x + o.dx, g.pos.y, c.z + o.dz); g.player.root.position.copy(g.pos); g.camDist = o.cam; g.camH = o.cam * 0.6; return { lamps: g.island.lamps.length, anims: g.island.anims.length, bridges: g.island.bridgeList.length }; }, o);
const info = [];
for (const [out, o] of [['/tmp/g1.png', { what: 'plaza', h: 11, dx: 0, dz: 4, cam: 17 }], ['/tmp/g2.png', { what: 'plaza', h: 22, dx: 0, dz: 4, cam: 17 }], ['/tmp/g3.png', { what: 'bridge', h: 11, dx: 1.5, dz: 2.5, cam: 6 }], ['/tmp/g4.png', { what: 'camp', h: 11, dx: -1.5, dz: 3.5, cam: 9 }]]) { info.push(await go(o)); await p.waitForTimeout(3500); await p.screenshot({ path: out }); }
// camping : avancer vers la porte et vérifier qu'on entre
await p.evaluate(() => { window.__forceHour = 22; }); await p.waitForTimeout(1500); const objs = await p.evaluate(() => { const g = window.__game; const root = (o) => { while (o.parent) o = o.parent; return o; }; return g.island.lamps.map((l) => { return (root(l.light) === g.scene ? 'S' : 'x') + l.id + ' ' + l.light.parent.parent?.type + ' ' + (g.interior ? 'IN' : 'out') + ' ' + l.light.intensity.toFixed(1) + ' d' + l.light.distance; return l.light.intensity.toFixed(1) + '@' + JSON.stringify(l.light.getWorldPosition(l.light.position.clone()).toArray().map((x) => +x.toFixed(1))); }).join(' '); }); console.log(objs);
const ent = info[3]?.lamps === undefined ? 'skip' : await p.evaluate(async () => { const g = window.__game; const d = g.island.buildings.find((b) => b.kind === 'camping').door; g.pos.set(d.x, g.pos.y, d.z + 0.6); g.player.root.position.copy(g.pos); g.facing = Math.PI; const nd = g.nearDoor(); if (nd) { try { await g.enter?.(nd); } catch (e) { return 'err ' + e.message; } } await new Promise((r) => setTimeout(r, 2500)); return { near: !!nd, kind: nd?.kind, inside: !!g.interior }; });
 console.log(JSON.stringify(info), JSON.stringify(ent), 'errs', errs.slice(0, 3)); await b.close(); srv.kill();
