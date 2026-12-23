// 6.2 : chaque siège et chaque lit du catalogue, posé dans la maison du joueur.
// Mesure : rotation max par image (demi-tour instantané ?), pose finale vue de côté, puis on se relève.
import { open } from './base.mjs'; import { prep, step } from './lib.mjs'; import fs from 'fs';
const { browser, page } = await open(); await prep(page);
const SEAT = /banc|pique_nique|table_bois|tabouret|chaise|chair|canape|sofa|couch|fauteuil|rondin|stool|bench|(^|_)lit|bed|couchette/;
const ids = await page.evaluate((src) => { const R = new RegExp(src); return window.__dbg.OBJECTS.map(o => o.id).filter(i => R.test(i)); }, SEAT.source);
console.log('sièges', ids.length, ids.join(' '));
const hb = await page.evaluate(() => { const g = window.__game; const b = g.island.buildings.find(b => b.kind === 'house' && !b.villager); window.__HB = b; g.enter(b); return b && b.id; });
for (let i = 0; i < 10; i++) { await page.waitForTimeout(300); await step(page, 3); }
fs.mkdirSync('/tmp/h/sieges', { recursive: true });
if (process.env.YAW) await page.evaluate((y) => { window.__YAW = +y; }, process.env.YAW);
const res = [];
for (const id of (process.env.ONLY ? ids.filter(i => i.includes(process.env.ONLY)) : ids)) {
  const info = await page.evaluate((id) => { const g = window.__game, I = g.interior; if (!I) return { err: 'pas dedans' };
    g.edits['int:' + window.__HB.id] = [{ id, x: 0, z: -1, r: 0 }]; g.refreshInterior();
    const m = I.furnGroup.children[0]; if (!m) return { err: 'pas de meuble' }; m.updateWorldMatrix(true, true);
    const bb = new window.__dbg.THREE.Box3().setFromObject(m);
    // le joueur arrive de face, dos au meuble ? non : face au meuble (cas courant), à 0,9 m devant
    g.standUp && g.seat && g.standUp(); const c = bb.getCenter(new window.__dbg.THREE.Vector3()); g.pos.set(c.x, g.pos.y, bb.max.z + 0.55); g.player.root.position.copy(g.pos); g.facing = Math.PI; g.player.root.rotation.y = Math.PI;
    window.__cam = { t: () => ({ x: c.x, y: bb.min.y, z: c.z }), yaw: window.__YAW ?? 0.75, d: 3.6, h: 1.5, ly: 0.45 };
    return { box: [bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z].map(v => +v.toFixed(2)) }; }, id);
  if (info.err) { console.log(id, info.err); continue; }
  await step(page, 15);
  const ok = await page.evaluate(() => !!window.__game.useSeat());
  let maxd = 0, prev = null; 
  for (let k = 0; k < 90; k++) { await step(page, 1, 1 / 60); const ry = await page.evaluate(() => window.__game.player.root.rotation.y); if (prev !== null) { const d = Math.abs(Math.atan2(Math.sin(ry - prev), Math.cos(ry - prev))); maxd = Math.max(maxd, d); } prev = ry; }
  await step(page, 20);
  await page.screenshot({ path: `/tmp/h/sieges/${id}.jpg`, type: 'jpeg', quality: 80, clip: { x: 200, y: 120, width: 500, height: 400 } });
  const lie = await page.evaluate(() => window.__game.seat && window.__game.seat.lie);
  await page.evaluate(() => window.__game.standUp && window.__game.standUp()); await step(page, 30);
  res.push({ id, ok, lie, maxTourParImage: +maxd.toFixed(3) }); console.log(JSON.stringify(res.at(-1)));
}
fs.writeFileSync('/tmp/h/sieges.json', JSON.stringify(res, null, 1));
await browser.close();
