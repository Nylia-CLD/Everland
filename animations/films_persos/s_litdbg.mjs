import { open } from './base.mjs'; import { prep, step } from './lib.mjs';
const { browser, page } = await open(); await prep(page);
await page.evaluate(() => { const g = window.__game; const b = g.island.buildings.find(b => b.kind === 'house' && !b.villager); window.__HB = b; g.enter(b); });
for (let i = 0; i < 10; i++) { await page.waitForTimeout(300); await step(page, 3); }
const r = await page.evaluate(() => { const g = window.__game, I = g.interior, T3 = window.__dbg.THREE;
  g.edits['int:' + window.__HB.id] = [{ id: 'f_bed_single_A', x: 0, z: -1, r: 0 }]; g.refreshInterior();
  const m = I.furnGroup.children[0]; m.updateWorldMatrix(true, true); const bb = new T3.Box3().setFromObject(m); const c = bb.getCenter(new T3.Vector3());
  g.pos.set(c.x, g.pos.y, bb.max.z + 0.55); g.player.root.position.copy(g.pos); g.facing = Math.PI; g.player.root.rotation.y = Math.PI;
  window.__BB = bb; return { bb: [bb.min.toArray(), bb.max.toArray()].map(a => a.map(v => +v.toFixed(2))) }; });
console.log(JSON.stringify(r));
await step(page, 10); await page.evaluate(() => window.__game.useSeat());
for (const n of [10, 30, 60, 120]) { await step(page, n === 10 ? 10 : n - 0, 1 / 60);
  console.log(n, JSON.stringify(await page.evaluate(() => { const T = window.__game.player, T3 = window.__dbg.THREE; const w = (o) => o.getWorldPosition(new T3.Vector3()).toArray().map(v => +v.toFixed(2));
    const pb = new T3.Box3().setFromObject(T.root);
    return { rx: +T.root.rotation.x.toFixed(2), ry: +T.root.rotation.y.toFixed(2), root: w(T.root), head: w(T.head), body: w(T.body), legL: w(T.legL), box: [pb.min.toArray(), pb.max.toArray()].map(a => a.map(v => +v.toFixed(2))), lie: T.__lie }; }))); }
await browser.close();
