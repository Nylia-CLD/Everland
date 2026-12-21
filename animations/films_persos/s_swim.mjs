import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
const { browser, page } = await open();
await prep(page);
// trouver un coin de mer près de la plage
const where = await page.evaluate(() => { const g = window.__game, M = window.__map; const p = g.pos; let best = null;
  for (let r = 8; r < 60 && !best; r += 1) for (let a = 0; a < 6.28; a += 0.1) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; const s = g.island.canStand(x, z, -0.2, true); if (s.ok && s.swim) { let okk = true; for (let q = 1; q <= 9; q++) { const s2 = g.island.canStand(x + Math.cos(a) * q, z + Math.sin(a) * q, -0.2, true); if (!(s2.ok && s2.swim)) { okk = false; break; } } if (okk) { best = { x, z, y: s.y, a }; break; } } }
  return best; });
console.log('mer', where);
await page.evaluate((w) => { const g = window.__game; if (!g.has('combi')) g.give('combi'); g.save.suitOn = true; g.player.setWetsuit(true);
  g.pos.set(w.x, w.y, w.z); g.player.root.position.copy(g.pos); g.setSwim(true); g.facing = Math.atan2(Math.cos(w.a), Math.sin(w.a)); g.player.root.rotation.y = g.facing; g.camYaw = Math.atan2(-Math.cos(w.a), -Math.sin(w.a)); window.__fixYaw = g.camYaw;
  window.__cam = { yaw: g.facing + 2.3, d: 3.4, h: 1.5, ly: 0.2 }; document.querySelectorAll('.toast').forEach(e => e.remove()); }, where);
await step(page, 40);
const camYaw = await page.evaluate(() => window.__game.camYaw);
console.log('camYaw', camYaw);
await page.evaluate(() => { const g = window.__game; const oc = g.updateCamera; g.updateCamera = function (dt) { g.camYaw = window.__fixYaw; return oc.call(this, dt); }; });
const d1 = await film(page, 'nage', 5.6, { each: async (t) => {
  if (Math.abs(t - 1.6) < 0.02) await page.evaluate(() => { const g = window.__game; g.keys.add('arrowup'); });
  if (Math.abs(t - 4.4) < 0.02) await page.evaluate(() => window.__game.keys.delete('arrowup'));
  await page.evaluate(() => { const g = window.__game; window.__cam.yaw = g.player.root.rotation.y + 1.15; });
} });
gif(d1, '/tmp/h/nage.gif', { fps: 25, w: 460 });
// plongée
await page.evaluate(() => { const g = window.__game; g.bubbles.forEach(b => b.mesh.removeFromParent()); g.bubbles = []; });
const d2 = await film(page, 'plongee', 2.3, { each: async (t) => { if (Math.abs(t - 0.3) < 0.02) await page.evaluate(() => window.__game.dive()); } });
gif(d2, '/tmp/h/plongee.gif', { fps: 25, w: 460 });
await browser.close();
