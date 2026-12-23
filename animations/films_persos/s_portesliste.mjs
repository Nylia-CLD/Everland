// 6.3 : quels bâtiments ont une porte qui s'ouvre vraiment (pivot « porte ») ?
import { open } from './base.mjs'; import { prep, step } from './lib.mjs';
const { browser, page } = await open(); await prep(page);
await step(page, 30);
const r = await page.evaluate(() => { const g = window.__game; return g.island.buildings.map(b => { let n = 0; b.group && b.group.traverse(o => { if (o.name === 'porte') n++; }); return { id: b.id, kind: b.kind, vil: b.villager || '', door: !!b.door, portes: n }; }); });
for (const x of r) console.log(JSON.stringify(x));
await browser.close();
