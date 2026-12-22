// Vérifie les sons dans le vrai jeu (île TEST) : bruits de pas en marchant, ambiance selon le lieu, l'heure, l'intérieur ; enregistre ce qu'on entend.
// node animations/films_sons/essai_jeu.mjs "<HTML TEST>" [dossier] [lieux|marche]   (les deux moitiés peuvent tourner en même temps)
import fs from 'fs'; import { chromium } from 'playwright';
const HTML = process.argv[2], dir = process.argv[3] || '/tmp/sons'; fs.mkdirSync(dir, { recursive: true });
const partie = process.argv[4] || 'tout';
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling'] });
const p = await b.newPage({ viewport: { width: 480, height: 320 } }); const err = [];
p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text().slice(0, 200)); });
await p.goto('file://' + HTML); await p.waitForFunction(() => window.__game?.started && window.__game.island?.buildings?.length > 3, null, { timeout: 120000 });
const ev = (f, a) => p.evaluate(f, a), dodo = (ms) => p.waitForTimeout(ms);
await ev(() => { const g = window.__game; g.setSetting('quality', 'basse'); g.setSetting('music', 0); g.ui.closeDialog(); }); await p.mouse.click(240, 160); await dodo(9000);   // le temps de fabriquer les sons
await ev(() => { const g = __game; g.ui.closeAll(); g.post = null; g.renderer.render = () => {};   /* pas d'image : le jeu tourne à vitesse réelle */ const c = g.sfx.ctx, d = c.createMediaStreamDestination(); for (const n of [g.sfx.master, g.sfx.ambBus]) n.connect(d); window.__rec = d.stream; });
const enregistrer = async (nom, ms, pendant) => { await ev(() => { const m = (window.__mr = new MediaRecorder(window.__rec, { audioBitsPerSecond: 160000 })); window.__ch = []; m.ondataavailable = (e) => window.__ch.push(e.data); m.start(); });
  await pendant?.(); await dodo(ms); const s = await ev(() => new Promise((r) => { __mr.onstop = async () => { const u = new Uint8Array(await new Blob(__ch).arrayBuffer()); let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); r(btoa(t)); }; __mr.stop(); })); fs.writeFileSync(`${dir}/jeu_${nom}.webm`, Buffer.from(s, 'base64')); };
const lieux = await ev(() => { const g = __game, M = __map, o = {}, C = M.cell; const ok = (x, z) => { const s = g.island.canStand(x, z, __hAt(x, z), false); return s.ok && !s.swim; };
  const pres = (kind, n) => { let best = null; for (let j = 3; j < M.H - 3; j++) for (let i = 3; i < M.W - 3; i++) { const k = C[j * M.W + i]; if (kind === 'sea' ? k !== 'sand' : k !== 'grass' && k !== 'sand') continue; const w = M.toWorld(i, j); if (!ok(w.x, w.z)) continue; for (const [a, c] of [[n, 0], [-n, 0], [0, n], [0, -n]]) if (C[(j + c) * M.W + i + a] === kind) best = w; } return best; };
  o.plage = pres('sea', 1); o.riviere = pres('river', 1); const f = g.island.falls[0]?.position; if (f) for (let r = 1; r < 5 && !o.cascade; r += 0.5) for (let a = 0; a < 6.3; a += 0.4) { const x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r; if (ok(x, z)) { o.cascade = { x, z }; break; } }
  let m = -1; for (let j = 3; j < M.H - 3; j++) for (let i = 3; i < M.W - 3; i++) { const k = j * M.W + i; if (C[k] !== 'grass') continue; let d = 99; for (let b = -18; b <= 18; b += 2) for (let a = -18; a <= 18; a += 2) { const q = C[(j + b) * M.W + i + a]; if (!q || q === 'sea' || q === 'river' || q === 'pond') d = Math.min(d, Math.hypot(a, b)); } const w = M.toWorld(i, j); if (d > m && ok(w.x, w.z)) { m = d; o.foret = w; } } return o; });
console.log('lieux', JSON.stringify(lieux));
const aller = (l) => ev((l) => { const g = __game; g.pos.set(l.x, __hAt(l.x, l.z), l.z); g.player.root.position.copy(g.pos); g.ui.closeAll(); }, l);
const etat = () => ev(() => Object.fromEntries(Object.entries(__son.ambiance.etat).filter(([, v]) => v > 0.005).map(([k, v]) => [k, +v.toFixed(2)])));
for (const [nom, l, h, saison] of [['plage', lieux.plage, 12, 'ete'], ['riviere', lieux.riviere, 12, 'printemps'], ['cascade', lieux.cascade, 12, 'ete'], ['foret_matin', lieux.foret, 6.8, 'printemps'], ['nuit_ete', lieux.foret, 23, 'ete'], ['nuit_hiver', lieux.foret, 23, 'hiver']]) {
  if (partie === 'marche') break;
  if (!l) { console.log(nom, 'lieu absent'); continue; } await ev(([h, s]) => { window.__forceHour = h; __game.island.season = s; __son.journal.length = 0; }, [h, saison]); await aller(l); await dodo(2500); await enregistrer(nom, 9000);
  console.log(nom, JSON.stringify(await etat()), 'joués :', (await ev(() => __son.journal.map((j) => j.n + '@' + j.v.toFixed(2) + (j.pan < -0.1 ? 'G' : j.pan > 0.1 ? 'D' : '')))).join(' ')); }
// marche dehors puis dans la maison
if (partie !== 'lieux') {
const marche = (nom) => enregistrer(nom, 0, async () => { await ev(() => { __son.journal.length = 0; __game.ui.closeDialog(); __game.ui.closeAll(); }); for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']) { await p.keyboard.down(k); await dodo(1800); await p.keyboard.up(k); } });
const pas = () => ev(() => { const o = {}; for (const j of __son.journal) if (j.n.startsWith('pas_')) o[j.n] = (o[j.n] || 0) + 1; return o; });
await ev(() => { window.__forceHour = 12; }); await aller(lieux.foret); await marche('marche_herbe'); console.log('pas dehors', await pas());
await aller(lieux.plage); await marche('marche_plage'); console.log('pas plage', await pas());
await ev(() => { const g = __game; g.enter(g.island.buildings.find((b) => b.kind === 'house' && b.owner === g.net.me && !b.villager) ?? g.island.buildings.find((b) => b.kind === 'mairie')); }); await p.waitForFunction(() => __game.interior, null, { timeout: 15000 }); await dodo(3000);
await marche('marche_dedans'); console.log('dedans', await ev(() => __game.interior.kind), await pas(), JSON.stringify(await etat()));
}
console.log('erreurs', err.length, [...new Set(err)].slice(0, 5)); await b.close();
