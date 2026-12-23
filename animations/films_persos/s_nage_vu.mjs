// 6.4 : la nage et la plongée vues par l'autre joueur (faux pair injecté dans game.peers, même chemin que le réseau)
import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
const { browser, page } = await open(); await prep(page);
const where = await page.evaluate(() => { const g = window.__game; const p = g.pos; let best = null;
  for (let r = 8; r < 60 && !best; r += 1) for (let a = 0; a < 6.28; a += 0.1) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; const s = g.island.canStand(x, z, -0.2, true);
    if (s.ok && s.swim) { let ok = true; for (let q = 1; q <= 8; q++) { const s2 = g.island.canStand(x + Math.cos(a) * q * 0.5, z + Math.sin(a) * q * 0.5, -0.2, true); if (!s2.ok || !s2.swim) ok = false; } if (ok) { best = { x, z, a, y: s.y ?? 0 }; break; } } }
  return best; });
console.log('mer', JSON.stringify(where));
await page.evaluate((w) => { const g = window.__game;
  // le joueur local reste sur la plage et regarde ; l'amie nage devant lui
  const bx = w.x - Math.cos(w.a) * 3, bz = w.z - Math.sin(w.a) * 3; g.pos.set(bx, window.__hAt(bx, bz), bz); g.player.root.position.copy(g.pos);
  const look = { ...g.save.look, color: 0xc9a27a }; const ry = Math.atan2(Math.cos(w.a), Math.sin(w.a));
  window.__P = { id: 'amie', name: 'Amie', look, x: w.x, y: w.y, z: w.z, ry, speed: 0, swim: true, action: '', mood: 'smile', tool: 'none', where: 'home' };
  g.peers = [...(g.peers || []).filter(p => p.id !== 'amie'), window.__P]; g.updatePeers();
  window.__cam = { t: () => { const r = g.remotes.get('amie'); return r ? r.toy.root.position : g.pos; }, yaw: ry + 2.0, d: 3.6, h: 1.6, ly: 0.2 };
  document.querySelectorAll('.toast').forEach(e => e.remove()); }, where);
await step(page, 30);
const d = await film(page, 'nage_vu', 7, { fps: 25, each: async (t, i) => {
  await page.evaluate(([t, w]) => { const g = window.__game, P = window.__P; const k = Math.min(1, Math.max(0, (t - 0.8) / 2.4));
    P.x = w.x + Math.cos(w.a) * 2.2 * k; P.z = w.z + Math.sin(w.a) * 2.2 * k; P.speed = t > 0.8 && t < 3.2 ? 1.6 : 0;
    P.action = t > 4 && t < 4.2 ? 'dive' : (t > 4.2 ? P.action : ''); g.updatePeers(); }, [t, where]);
} });
gif(d, '/tmp/h/nage-vue-par-amie.gif', { fps: 25, w: 460 });
await browser.close();
