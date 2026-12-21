import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
const { browser, page } = await open();
await prep(page);
await page.evaluate(() => { const g = window.__game; const b = g.island.buildings.find(b => b.kind === 'boutique'); window.__B = b;
  const a = b.ry ?? 0; // la porte regarde vers +z du bâtiment en général : on se place 1,6 m devant
  g.pos.set(b.door.x, 0, b.door.z + 1.6); g.pos.y = window.__hAt(g.pos.x, g.pos.z); g.player.root.position.copy(g.pos); g.facing = Math.PI; g.player.root.rotation.y = Math.PI;
  window.__cam = { yaw: 0.5, d: 4.2, h: 2.0, ly: 0.5 }; document.querySelectorAll('.toast').forEach(e => e.remove()); });
await step(page, 20);
const A = (s) => page.evaluate(s);
const plan = [[0.3, () => A("window.__game.keys.add('arrowup')")], [1.0, () => A("window.__game.keys.delete('arrowup'); window.__game.enter(window.__B)")],
  [1.6, () => A("window.__cam = null")], [4.0, () => A("window.__game.exitInterior()")], [4.6, () => A("window.__cam = { yaw: 0.5, d: 4.2, h: 2.0, ly: 0.5 }")]];
const done = new Set();
const d = await film(page, 'porte', 6.4, { fps: 20, each: async (t) => { for (const [k, [at, f]] of plan.entries()) if (!done.has(k) && t >= at) { done.add(k); await f(); } } });
gif(d, '/tmp/h/porte.gif', { fps: 20, w: 480 });
await browser.close();
