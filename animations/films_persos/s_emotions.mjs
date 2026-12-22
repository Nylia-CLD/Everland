// GIF : un habitant parle avec chaque humeur (gestes + bulle dessinée lisible de loin)
import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
import { SPOT } from './spot.mjs';
const { browser, page } = await open(process.env.HTML || '/tmp/out7/Petite Ile a Deux - TEST.html', 760, 520);
await prep(page);
const L = await page.evaluate(SPOT);
await page.evaluate((L) => { const g = window.__game; const n = g.npcs.find((n) => !n.staff) || g.npcs[0]; window.__N = n; n.toy.root.visible = true; n.target = null; n.wait = 99;
  n.toy.root.position.set(L.x, window.__hAt(L.x, L.z), L.z); n.toy.root.rotation.y = 0.5; g.pos.set(L.x + 6, window.__hAt(L.x + 6, L.z), L.z); g.player.root.position.copy(g.pos);
  window.__cam = { t: () => n.toy.root.position, yaw: 0.5, d: 3.4, h: 1.5, ly: 0.6 }; document.querySelectorAll('.toast').forEach(e => e.remove()); }, L);
await step(page, 20);
const moods = ['surprised', 'happy', 'sad', 'angry', 'love'];
const d = await film(page, 'emotions', moods.length * 2.1, { fps: 25, each: async (t, i) => {
  if (i % 52 === 2) await page.evaluate((m) => { const A = window.__animPersosAPI, T = window.__N.toy; T.setMood && T.setMood(m === 'surprised' ? 'surprised' : m, 2); T.talk && T.talk(1.4); A.st(T).speak = { t: 0, dur: 1.5, mood: m };
    const EM = { surprised: 'surpris', angry: 'fache', sad: 'triste', happy: 'note' }; if (EM[m]) A.emote(T, EM[m], m === 'happy' ? 1.3 : 1.7); }, moods[Math.floor(i / 52)]);
  await page.evaluate(() => { window.__N.target = null; document.querySelectorAll('.toast').forEach(e => e.remove()); });
} });
gif(d, '/tmp/h/emotions.gif', { fps: 25, w: 460 });
await browser.close();
