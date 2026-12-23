// 6.2 : se coucher, s'endormir sous la couverture, se lever (lit posé dans la maison du joueur)
import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
const { browser, page } = await open(); await prep(page);
const BED = process.env.BED || 'f_bed_double_B';
await page.evaluate(() => { const g = window.__game; const b = g.island.buildings.find(b => b.kind === 'house' && !b.villager); window.__HB = b; g.enter(b); });
for (let i = 0; i < 10; i++) { await page.waitForTimeout(300); await step(page, 3); }
await page.evaluate((id) => { const g = window.__game, I = g.interior, T3 = window.__dbg.THREE;
  g.edits['int:' + window.__HB.id] = [{ id, x: 0, z: -1, r: 0 }]; g.refreshInterior();
  const m = I.furnGroup.children[0]; m.updateWorldMatrix(true, true); const bb = new T3.Box3().setFromObject(m); const c = bb.getCenter(new T3.Vector3());
  g.pos.set(c.x + 0.3, g.pos.y, bb.max.z + 0.7); g.player.root.position.copy(g.pos); g.facing = Math.PI; g.player.root.rotation.y = Math.PI;
  document.querySelectorAll('.hud, .toast, #hint').forEach(e => e.style.display = 'none');
  window.__cam = { t: () => ({ x: c.x, y: bb.min.y, z: c.z }), yaw: 0.65, d: 3.8, h: 1.9, ly: 0.35 }; }, BED);
await step(page, 15);
const d = await film(page, 'lit2', 9, { fps: 25, each: async (t, i) => {
  if (i === 8) await page.evaluate(() => window.__game.useSeat());
  if (i === 180) await page.evaluate(() => window.__game.standUp());
} });
gif(d, '/tmp/h/lit-couverture.gif', { fps: 25, w: 480 });
await browser.close();
