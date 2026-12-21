import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs'; import { SPOT } from './spot.mjs';
const { browser, page } = await open(); await prep(page);
await page.evaluate(`{ const g = window.__game; const L = ${SPOT}; g.pos.set(L.x, 0, L.z); g.pos.y = window.__hAt(g.pos.x, g.pos.z); g.player.root.position.copy(g.pos); g.facing = 0.3; g.player.root.rotation.y = 0.3; g.player.setTool('none');
  window.__cam = { yaw: 0.55, d: 2.6, h: 1.1, ly: 0.6 }; document.querySelectorAll('.toast').forEach(e => e.remove()); }`);
await step(page, 20);
const A = (s) => page.evaluate(s);
const plan = [[0.2, () => A("{const S=window.__game.player.__ap; S.still=9; S.fid={kind:'shiver',t:0,dur:2.4,dir:1};}")], [2.7, () => A("{const S=window.__game.player.__ap; S.fid={kind:'blow',t:0,dur:2.2,dir:1};}")],
  [5.0, () => A("{const S=window.__game.player.__ap; S.fid={kind:'fan',t:0,dur:2.4,dir:1};}")], [7.5, () => A("{const S=window.__game.player.__ap; S.fid={kind:'sniff',t:0,dur:2.2,dir:1};}")]];
const done = new Set();
const d = await film(page, 'saisons', 9.8, { each: async (t) => { for (const [k, [at, f]] of plan.entries()) if (!done.has(k) && t >= at) { done.add(k); await f(); } } });
gif(d, '/tmp/h/saisons.gif', { fps: 25, w: 420 });
await browser.close();
