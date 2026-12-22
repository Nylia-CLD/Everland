import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs'; import { SPOT } from './spot.mjs';
const { browser, page } = await open(process.env.HTML || '/tmp/out6/Petite Ile a Deux - TEST.html'); await prep(page);
await page.evaluate(`{ const g = window.__game; const L = ${SPOT}; g.pos.set(L.x, 0, L.z); g.pos.y = window.__hAt(g.pos.x, g.pos.z); g.player.root.position.copy(g.pos); g.camYaw = 0; g.player.setTool('none');
  window.__cam = { yaw: Math.PI / 2 + 0.25, d: 4.2, h: 1.2, ly: 0.45 }; document.querySelectorAll('.toast').forEach(e => e.remove()); }`);
await step(page, 20);
const A = (s) => page.evaluate(s);
// marche vers la gauche (x−), demi-tour, course, arrêt
const plan = [[0.3, () => A("window.__game.keys.add('arrowleft')")], [2.4, () => A("window.__game.keys.delete('arrowleft'); window.__game.keys.add('arrowup')")], [3.0, () => A("window.__game.keys.delete('arrowup'); window.__game.keys.add('arrowright')")],
  [3.4, () => A("window.__game.keys.add('shift')")], [5.6, () => A("window.__game.keys.clear()")]];
const done = new Set();
const d = await film(page, 'marche', 7, { each: async (t) => { await A('window.__cam.yaw = window.__game.player.root.rotation.y + 1.45'); for (const [k, [at, f]] of plan.entries()) if (!done.has(k) && t >= at) { done.add(k); await f(); } } });
gif(d, '/tmp/h/marche.gif', { fps: 25, w: 460 });
await browser.close();
