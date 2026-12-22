// GIF : manger un biscuit (à deux mains, trois bouchées, miettes, tape sur le ventre)
import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
import { SPOT } from './spot.mjs';
const { browser, page } = await open(process.env.HTML || '/tmp/out4/Petite Ile a Deux - TEST.html', 760, 520);
await prep(page);
const L = await page.evaluate(SPOT);
await page.evaluate((L) => { const g = window.__game; g.pos.set(L.x, window.__hAt(L.x, L.z), L.z); g.player.root.position.copy(g.pos); g.facing = 0.4; g.player.root.rotation.y = 0.4;
  g.give(process?.x || 'biscuit25'); window.__cam = { yaw: 0.4 + 0.35, d: 2.6, h: 1.05, ly: 0.55 }; document.querySelectorAll('.toast').forEach(e => e.remove()); }, L).catch(async () => {
  await page.evaluate((L) => { const g = window.__game; g.pos.set(L.x, window.__hAt(L.x, L.z), L.z); g.player.root.position.copy(g.pos); g.facing = 0.4; g.player.root.rotation.y = 0.4; g.give('biscuit25'); window.__cam = { yaw: 0.75, d: 2.6, h: 1.05, ly: 0.55 }; }, L); });
await step(page, 20);
const d = await film(page, 'manger', 3.2, { fps: 25, each: async (t, i) => {
  if (i === 4) console.log('mange', await page.evaluate(() => { const g = window.__game; const i = g.save.inv.findIndex(s => s && s.id === 'biscuit25'); g.useItem(i); g.ui.closeAll && g.ui.closeAll(); return i; }));
  await page.evaluate(() => document.querySelectorAll('.toast').forEach(e => e.remove()));
} });
gif(d, '/tmp/h/manger.gif', { fps: 25, w: 460 });
await browser.close();
