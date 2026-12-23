// 6.5 : le corps de près, de profil : coudes qui plient, jambes sous la robe (marche, course, salut, saut).
// Le perso filmé est un faux « autre joueur » (game.peers) : on maîtrise exactement sa trajectoire et la caméra reste de profil.
import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
const { browser, page } = await open(); await prep(page);
await page.evaluate(() => { const g = window.__game; const x = -10, z = 8.5;
  g.pos.set(x, window.__hAt(x, z), z + 3); g.player.root.position.copy(g.pos);
  window.__P = { id: 'corps', name: '', look: { ...g.save.look }, x, y: window.__hAt(x, z), z, ry: -Math.PI / 2, speed: 0, swim: false, action: '', mood: 'smile', tool: 'none', where: 'home' };
  g.peers = [...(g.peers || []).filter(p => p.id !== 'corps'), window.__P]; g.updatePeers();
  window.__cam = { t: () => { const r = g.remotes.get('corps'); return r ? r.toy.root.position : g.pos; }, yaw: 0, d: 2.4, h: 0.7, ly: 0.42 };
  document.querySelectorAll('.toast, .label, .nm').forEach(e => e.remove()); });
await step(page, 20);
const d = await film(page, 'corps', 8, { fps: 25, each: async (t) => {
  await page.evaluate((t) => { const g = window.__game, P = window.__P;
    const v = t < 0.4 ? 0 : t < 2.6 ? 1.6 : t < 4.4 ? 3.6 : 0; P.speed = v; P.x -= v / 25; P.y = window.__hAt(P.x, P.z);
    P.ry = t < 4.6 ? -Math.PI / 2 : -Math.PI / 2 + Math.min(1, (t - 4.6) / 0.3) * (Math.PI / 2);   // se tourne vers la caméra pour saluer
    P.action = t >= 5.0 && t < 6.6 ? 'wave' : t >= 6.8 ? 'jump' : ''; g.updatePeers(); document.querySelectorAll('.toast').forEach(e => e.remove()); }, t); } });
gif(d, '/tmp/h/corps-profil.gif', { fps: 25, w: 460 });
await browser.close();
