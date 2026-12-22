import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
const { browser, page } = await open(); await prep(page);
const r = await page.evaluate(() => { const g = window.__game; let o = null; for (const id of ['test_banc2']) { const m = g.island.objs.get(id)?.mesh; if (!m) continue; const f2x = Math.sin(m.rotation.y), f2z = Math.cos(m.rotation.y); let ok = true; for (let u = 0.6; u < 2.2; u += 0.4) if (!g.island.canStand(m.position.x + f2x * u, m.position.z + f2z * u, m.position.y, false).ok) ok = false; if (ok) { o = m; break; } } if (!o) return 'aucun banc libre'; const ry = o.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry);
  const ns = g.npcs.filter(n => !n.staff && !n.quad); const n = ns[0], m = ns[1]; if (!n) return 'pas d habitant';
  n.toy.root.visible = true; n.toy.root.position.set(o.position.x + fx * 2.1 + fz * 0.6, o.position.y, o.position.z + fz * 2.1 - fx * 0.6); n.home = o.position.clone(); n.target = null; n.wait = 3;
  window.__N = n; g.pos.set(o.position.x + fx * 2.0 - fz * 1.8, 0, o.position.z + fz * 2.0 + fx * 1.8); g.pos.y = window.__hAt(g.pos.x, g.pos.z); g.player.root.position.copy(g.pos); g.facing = Math.atan2(o.position.x - g.pos.x, o.position.z - g.pos.z); g.player.root.rotation.y = g.facing; g.player.setTool('none');
  if (m) { m.toy.root.visible = true; m.toy.root.visible = false; }
  window.__cam = { t: () => o.position.clone().add(new (g.pos.constructor)(fx * 1.6, 0, fz * 1.6)), yaw: ry + 0.35, d: 5.6, h: 2.6, ly: 0.3 }; document.querySelectorAll('.toast').forEach(e => e.remove()); return [n.id, m && m.id]; });
console.log(r);
await step(page, 5);
const A = (s) => page.evaluate(s);
const done = new Set(); const plan = [[0.4, () => A("console.log('[anim-persos] banc', window.__animPersosAPI.goBench(window.__N, 30))")]];
const d = await film(page, 'banc', 9, { fps: 20, each: async (t) => { for (const [k, [at, f]] of plan.entries()) if (!done.has(k) && t >= at) { done.add(k); await f(); } } });
gif(d, '/tmp/h/banc.gif', { fps: 20, w: 460 });
await browser.close();
