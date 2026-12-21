import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
const { browser, page } = await open();
await prep(page);
await page.evaluate(() => { const g = window.__game; let L = null; for (let q = 0; q < 12; q++) { const x = 16.8 - Math.cos(0.9) * q, z = 36.25 - Math.sin(0.9) * q; const s = g.island.canStand(x, z, 0.5, false); if (s.ok && !s.swim) { L = { x: x - Math.cos(0.9) * 3, z: z - Math.sin(0.9) * 3 }; break; } } g.pos.set(L.x, 0, L.z); g.pos.y = window.__hAt(g.pos.x, g.pos.z); g.player.root.position.copy(g.pos); g.facing = 0.4; g.player.root.rotation.y = 0.4; g.player.setTool('none'); window.__cam = { yaw: 0.4, d: 3.0, h: 1.3, ly: 0.55 }; document.querySelectorAll('.toast').forEach(e => e.remove()); if (!g.has('combi')) g.give('combi'); g.save.suitOn = false; });
await step(page, 20);
const A = (s) => page.evaluate(s);
const plan = [[0.2, () => A("window.__game.player.act('wave')")], [1.9, () => A("window.__game.player.act('jump')")], [2.8, () => A("window.__game.player.act('no')")],
  [3.9, () => A("{const S=window.__game.player.__ap; S.still=9; S.fid={kind:'stretch',t:0,dur:2.2,dir:1};}")], [6.3, () => A("{const S=window.__game.player.__ap; S.fid={kind:'look',t:0,dur:3.2,dir:1};}")],
  [9.6, () => A("window.__game.toggleSuit()")], [11.2, () => A("window.__game.toggleSuit()")]];
const done = new Set();
const d = await film(page, 'gestes', 12.6, { each: async (t) => { for (const [k, [at, f]] of plan.entries()) if (!done.has(k) && t >= at) { done.add(k); await f(); } await A("document.querySelectorAll('.toast').forEach(e => e.remove())"); } });
gif(d, '/tmp/h/gestes.gif', { fps: 25, w: 460 });
await browser.close();
