import { open } from './base.mjs'; import { prep, step, film, gif } from './lib.mjs';
const { browser, page } = await open();
await prep(page);
// 3 habitants de démonstration devant le joueur, sur un endroit dégagé près du départ
await page.evaluate(() => { const g = window.__game, Toy = window.__Toy; let L = null; for (let q = 0; q < 12; q++) { const x = 16.8 - Math.cos(0.9) * q, z = 36.25 - Math.sin(0.9) * q; const s = g.island.canStand(x, z, 0.5, false); if (s.ok && !s.swim) { L = { x: x - Math.cos(0.9) * 4, z: z - Math.sin(0.9) * 4 }; break; } } g.pos.set(L.x, 0, L.z); g.pos.y = window.__hAt(g.pos.x, g.pos.z); g.player.root.position.copy(g.pos); const p = g.pos.clone();
  const mk = (look, dx, name) => { const t = new Toy(look); t.root.position.set(p.x + dx, p.y, p.z - 1.75 + Math.abs(dx) * 0.35); g.scene.add(t.root); const n = { id: 'demo_' + name, name, toy: t, staff: true, pos: t.root.position.clone(), home: t.root.position.clone(), phrases: ['…'], target: null, wait: 0 }; g.npcs.push(n); return t; };
  window.__D = { a: mk({ species: 'bunny', outfit: ['dress', 0xffaabe], acc: [['bow', 0xf05a78]] }, -1.25, 'Praline'), b: mk({ species: 'piglet', outfit: ['dress', 0xfff0b4], acc: [['flowercrown']] }, 0, 'Rosalie'), c: mk({ species: 'hamster', outfit: ['sweater', 0x78be96, 0xfffaf0], acc: [['glasses', 0x3c322e]] }, 1.25, 'Noisette') };
  g.facing = Math.PI; g.player.root.rotation.y = Math.PI; window.__cam = { t: () => ({ x: p.x, y: p.y, z: p.z - 1.1 }), yaw: 0.12, d: 3.3, h: 2.7, ly: -0.25 };
  document.querySelectorAll('.toast').forEach(e => e.remove()); });
await step(page, 30);
const say = (who, txt, mood) => page.evaluate(([who, txt, mood]) => { const g = window.__game; const T = window.__D[who]; g.ui.say(T.__name || ({ a: 'Praline', b: 'Rosalie', c: 'Noisette' })[who], txt, T, mood); }, [who, txt, mood]);
const adv = () => page.evaluate(() => { const g = window.__game; g.ui.finishTyping?.(); g.ui.advance?.(); });
const plan = [[0.2, () => page.evaluate(() => window.__D.a.act('wave'))], [0.6, () => say('a', 'Coucou coucou ! Tu as vu ? J\'ai attrapé trois papillons ce matin !', 'happy')],
  [3.4, () => adv()], [3.5, () => say('b', 'Oh… les fleurs sont si jolies au bord de la rivière… je suis amoureuse !', 'love')],
  [6.6, () => adv()], [6.7, () => say('c', 'Quoi ?! Le musée a reçu un squelette de dinosaure ?', 'surprised')],
  [9.0, () => adv()], [9.1, () => say('a', 'Bon, je dois y aller. Explique-moi la pêche à jauge demain, d\'accord ?', 'smile')], [12.0, () => adv()]];
const done = new Set();
const d = await film(page, 'parler', 12.8, { fps: 20, each: async (t) => { for (const [k, [at, f]] of plan.entries()) if (!done.has(k) && t >= at) { done.add(k); await f(); } } });
gif(d, '/tmp/h/parler.gif', { fps: 20, w: 560 });
await browser.close();
