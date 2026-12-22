// GIF : la porte s'ouvre vraiment quand on entre, puis se referme ; même chose en sortant
import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
const HTML = process.env.HTML || '/tmp/out3/Petite Ile a Deux - TEST.html';
const { browser, page } = await open(HTML, 760, 520);
await prep(page);
for (const kind of (process.env.KINDS || 'boutique,mairie').split(',')) {
  const ok = await page.evaluate((kind) => { const g = window.__game; const b = g.island.buildings.find(b => b.kind === kind); if (!b) return false; window.__B = b;
    g.pos.set(b.door.x, 0, b.door.z + 2.4); g.pos.y = window.__hAt(g.pos.x, g.pos.z); g.player.root.position.copy(g.pos); g.facing = Math.PI; g.player.root.rotation.y = Math.PI;
    const T = { x: b.door.x, y: b.door.y + 0.4, z: b.door.z - 0.3 }; window.__cam = { t: () => T, yaw: 0.55, d: 5.2, h: 1.7, ly: 0.6 }; document.querySelectorAll('.toast').forEach(e => e.remove());
    return (b.group.getObjectByName('porte') ? 'porte ok' : 'pas de porte'); }, kind);
  console.log(kind, ok); if (!ok) continue;
  await step(page, 20);
  const plan = [[0.2, "window.__game.keys.add('arrowup')"], [1.3, "window.__game.keys.delete('arrowup'); window.__game.enter(window.__B)"], [3.6, "window.__game.exitInterior()"]];
  const done = new Set();
  const d = await film(page, 'porte_' + kind, 6.2, { fps: 25, each: async (t) => { for (const [k, [at, f]] of plan.entries()) if (!done.has(k) && t >= at) { done.add(k); await page.evaluate(f); }
    await page.evaluate(() => { document.querySelectorAll('.toast').forEach(e => e.remove()); const g = window.__game; if (g.ui.dialogOpen) g.ui.closeDialog(); }); } });
  gif(d, `/tmp/h/porte_${kind}.gif`, { fps: 25, w: 460 });
}
await browser.close();
