import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
const { browser, page } = await open(); await prep(page);
const info = await page.evaluate(() => { const g = window.__game; g.isHome = () => true; const b = g.island.buildings.find(b => b.kind === 'house' && b.villager === 'mochi'); window.__B = b; g.enter(b); return b && b.id; });
console.log('maison', info);
for (let i = 0; i < 8; i++) { await page.waitForTimeout(400); await step(page, 3); }
const bed = await page.evaluate(() => { const g = window.__game; const I = g.interior; if (!I) return 'pas dedans'; const fg = I.furnGroup; const list = fg ? fg.children.map(m => m.userData.furn && m.userData.furn.id) : []; 
  const m = fg && fg.children.find(m => /(^|_)lit|bed|couchette/.test(m.userData.furn?.id || '')); if (!m) return list;
  const W = m.getWorldPosition(new (g.pos.constructor)()); const ry = m.rotation.y; g.pos.set(W.x + Math.sin(ry) * 1.0, g.pos.y, W.z + Math.cos(ry) * 1.0); g.player.root.position.copy(g.pos); g.facing = ry + Math.PI; g.player.root.rotation.y = g.facing;
  window.__cam = null; return [m.userData.furn.id, W.x, W.z]; });
console.log('lit', bed);
await step(page, 10);
const A = (s) => page.evaluate(s);
const done = new Set(); const plan = [[0.3, () => A("console.log('[anim-persos] seat', JSON.stringify(window.__game.useSeat()))")], [8.0, () => A("window.__game.standUp()")]];
const d = await film(page, 'lit', 9.2, { fps: 20, each: async (t) => { for (const [k, [at, f]] of plan.entries()) if (!done.has(k) && t >= at) { done.add(k); await f(); } } });
gif(d, '/tmp/h/lit.gif', { fps: 20, w: 420 });
await browser.close();
