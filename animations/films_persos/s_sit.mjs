import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
const { browser, page } = await open();
await prep(page);
const ok = await page.evaluate(() => { const g = window.__game, M = window.__map; const id = 'test_banc1'; const o = g.island.objs.get(id); const m = o.mesh; const ry = m.rotation.y;
  const fx = Math.sin(ry), fz = Math.cos(ry); g.pos.set(m.position.x + fx * 1.2, m.position.y, m.position.z + fz * 1.2); g.pos.y = window.__hAt(g.pos.x, g.pos.z); g.player.root.position.copy(g.pos);
  g.facing = ry + Math.PI; g.player.root.rotation.y = g.facing; window.__cam = { t: () => ({ x: m.position.x, y: m.position.y, z: m.position.z }), yaw: ry + 0.7, d: 3.6, h: 1.7, ly: 0.45 }; document.querySelectorAll('.toast').forEach(e => e.remove()); return [m.position.x, m.position.z, ry]; });
console.log(ok);
await step(page, 30);
const d = await film(page, 'assis', 7.5, { each: async (t, i) => {
  if (i === 6) console.log('seat', await page.evaluate(() => window.__game.useSeat()));
  if (i === 140) await page.evaluate(() => window.__game.standUp());
} });
gif(d, '/tmp/h/assis.gif');
await browser.close();
