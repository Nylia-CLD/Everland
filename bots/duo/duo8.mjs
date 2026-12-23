// Essai à deux n° 8 (23/12) : nouveautés essayées seulement en solo par les autres fils.
// Cueillette et ramassage en même temps (une seule reçoit), assise et couchée vues par l'autre, place prise,
// porte qui s'ouvre devant l'autre, couleur d'outil et tenue vues par l'autre, visiteuse au même endroit, parvis identiques.
// Lancement : voir LISEZMOI.md (serveur PeerJS local + jeu TEST servi en local). Une seule fenêtre 480×320 par joueuse.
import { chromium } from 'playwright';
const U = 'http://127.0.0.1:8080/Petite%20Ile%20a%20Deux%20-%20TEST.html';
const S = 'signal=127.0.0.1:9000';
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let errs = 0;
const mk = async (name) => { const c = await b.newContext({ viewport: { width: 480, height: 320 } }); const p = await c.newPage(); p.on('pageerror', (e) => { errs++; console.log(name, 'PAGEERR', e.message); }); return p; };
const wait = (p, fn, arg, t = 240000) => p.waitForFunction(fn, arg, { timeout: t, polling: 500 });
const ok = (c, m) => console.log((c ? 'OK   ' : 'ECHEC') + ' ' + m);
const H = await mk('HOTE'); await H.goto(U + '?heberger=1&' + S);
await wait(H, () => window.__game?.started && window.__game.island.buildings.length > 3 && window.__game.net.online);
await H.waitForTimeout(3000);
const code = await H.evaluate(() => __game.net.code);
const G = await mk('INVITE'); await G.goto(U + '?ami=' + code + '&' + S);
await wait(G, () => window.__game?.started && __game.island?.buildings.length > 3);
await G.waitForTimeout(5000);
const calme = (p) => p.evaluate(() => { for (let k = 0; k < 6; k++) __game.ui.closeDialog(); __game.ui.closeAll(); __game.busy = false; });
await calme(H); await calme(G);

// 1. parvis identiques
const pv = (p) => p.evaluate(() => JSON.stringify([...__game.island.parvis.entries()].sort()));
ok(await pv(H) === await pv(G), 'parvis des bâtiments identiques chez les deux');

// 2. même légume mûr cueilli en même temps : une seule le reçoit
const cel = await H.evaluate(() => { const g = __game, isl = g.island; const W = window.__map ?? null;
  for (let r = 3; r < 14; r++) for (let a = 0; a < 24; a++) { const x = g.pos.x + Math.cos(a / 24 * 6.283) * r, z = g.pos.z + Math.sin(a / 24 * 6.283) * r;
    const c = { i: Math.round(x), j: Math.round(z) }; const t = isl.things; let libre = true;
    for (const k of t.keys()) if (k.endsWith(':' + c.i + ',' + c.j)) { libre = false; break; }
    if (libre && isl.occ[c.j * 1 + 0] !== undefined) { try { const w = isl.at(c.i, c.j); if (w && Math.abs(w.y - g.pos.y) < 1.5) return c; } catch { /* */ } } }
  return null; });
await H.evaluate((c) => __game.net.edit('plant:' + c.i + ',' + c.j, { kind: 'veg', t: Date.now() - 6 * 3600e3, veg: 'fraise' }), cel);
await H.waitForTimeout(2500);
const mur = await Promise.all([H, G].map((p) => p.evaluate((c) => __game.island.things.get('plant:' + c.i + ',' + c.j)?.data?.stage ?? -1, cel)));
const prepa = (p) => p.evaluate((c) => { const g = __game; const w = g.island.at(c.i, c.j); g.pos.set(w.x, w.y, w.z + 1); g.player.root.position.copy(g.pos); g.frontCell = () => c; window.__f0 = g.count('fraise'); }, cel);
await prepa(H); await prepa(G);
await Promise.all([H.evaluate(() => __game.action()), G.evaluate(() => __game.action())]);
await H.waitForTimeout(4000);
const gain = await Promise.all([H, G].map((p) => p.evaluate(() => { delete __game.frontCell; return __game.count('fraise') - window.__f0; })));
const reste = await Promise.all([H, G].map((p) => p.evaluate((c) => !!__game.island.things.get('plant:' + c.i + ',' + c.j), cel)));
ok(mur[0] === 2 && mur[1] === 2 && (gain[0] > 0) !== (gain[1] > 0) && !reste[0] && !reste[1], `fraises mûres cueillies en même temps : hôte +${gain[0]}, invitée +${gain[1]}, plante partie des deux côtés (${!reste[0] && !reste[1]})`);

// 3. même coquillage (ou fleur) ramassé en même temps
const tk = await H.evaluate(() => { for (const [k, t] of __game.island.things) if (t.type === 'shell' || t.type === 'flower') return k; return null; });
if (tk) {
  const avant = await Promise.all([H, G].map((p) => p.evaluate(() => __game.save.inv.reduce((s, x) => s + (x.n ?? 1), 0))));
  await Promise.all([H, G].map((p) => p.evaluate((k) => { const t = __game.island.things.get(k); if (t) __game.pickUp(t); }, tk)));
  await H.waitForTimeout(4000);
  const apres = await Promise.all([H, G].map((p) => p.evaluate(() => __game.save.inv.reduce((s, x) => s + (x.n ?? 1), 0))));
  const d = [apres[0] - avant[0], apres[1] - avant[1]];
  ok(d[0] + d[1] === 1, `« ${tk} » ramassé en même temps : hôte +${d[0]}, invitée +${d[1]}`);
} else console.log('     (pas de coquillage ni de fleur sur cette île)');
await calme(H); await calme(G);

// 4. assise et couchée vues par l'autre, place prise
const banc = await H.evaluate(() => { for (const [k, ob] of __game.island.objs) if (/banc|bench|chaise|chair|tabouret|stool/.test(ob.k) && ob.mesh.visible) return k; return null; });
if (banc) {
  const assis = await H.evaluate((k) => { const g = __game, ob = g.island.objs.get(k), p = ob.mesh.position, f = ob.mesh.rotation.y;
    g.pos.set(p.x + Math.sin(f) * 0.7, p.y, p.z + Math.cos(f) * 0.7); g.facing = f + Math.PI; g.player.root.position.copy(g.pos); return !!g.useSeat() && !!g.seat; }, banc);
  await H.waitForTimeout(3500);
  const vu = await G.evaluate(() => { const r = [...__game.remotes.values()][0]; return r ? { sit: r.toy.anim.sit, y: +r.toy.root.position.y.toFixed(2) } : null; });
  ok(assis && vu?.sit === true, `l'hôte s'assoit sur « ${banc} » : l'invitée la voit assise (${JSON.stringify(vu)})`);
  const prise = await G.evaluate((k) => { const g = __game, ob = g.island.objs.get(k); if (!ob) return 'banc absent'; const p = ob.mesh.position, f = ob.mesh.rotation.y;
    g.pos.set(p.x + Math.sin(f) * 0.7, p.y, p.z + Math.cos(f) * 0.7); g.facing = f + Math.PI; g.player.root.position.copy(g.pos); g.useSeat(); const r = !!g.seat; window.__dbgPlace = [...g.remotes.values()].map((x) => [x.sit, +x.target.x.toFixed(2), +x.target.z.toFixed(2), +g.pos.x.toFixed(2), +g.pos.z.toFixed(2)]); if (g.seat) g.standUp(); return r; }, banc);
  ok(prise === false, 'l\'invitée ne peut pas s\'asseoir à la même place (message « déjà installée ») ' + JSON.stringify(await G.evaluate(() => window.__dbgPlace)));
  await H.evaluate(() => __game.standUp()); await H.waitForTimeout(3000);
  ok(await G.evaluate(() => [...__game.remotes.values()][0]?.toy.anim.sit === false), 'l\'hôte se lève : l\'invitée la voit debout');
} else console.log('     (pas de banc ni de chaise dehors sur cette île)');
await H.evaluate(() => { __game.seat = { lie: true, old: __game.pos.clone(), release27: true }; __game.player.root.rotation.x = -Math.PI / 2; });
await H.waitForTimeout(3000);
const rx = await G.evaluate(() => +([...__game.remotes.values()][0]?.toy.root.rotation.x ?? 0).toFixed(2));
ok(rx < -1.4, `l'hôte couchée : l'invitée la voit couchée (rotation ${rx})`);
await H.evaluate(() => { __game.seat = null; __game.player.root.rotation.x = 0; }); await H.waitForTimeout(2000);
ok(await G.evaluate(() => Math.abs([...__game.remotes.values()][0]?.toy.root.rotation.x ?? 1) < 0.01), 'l\'hôte se relève : l\'invitée la voit debout');

// 6. couleur d'outil et tenue vues par l'autre
await H.evaluate(() => { __game.setToolSkin('shovel', 3); __game.save.tool = 'shovel'; __game.player.setTool(__game.toolKey()); });
await H.waitForTimeout(2500);
ok(await G.evaluate(() => [...__game.remotes.values()][0]?.toy.tool) === 'shovel#3', 'pelle de couleur n° 3 de l\'hôte : l\'invitée la voit');
await H.evaluate(() => { const L = { ...__game.save.look, outfit: ['overalls', 0x3a7ad0, 0xffd060] }; __game.setLook(L); });
await H.waitForTimeout(3000);
const tenue = await G.evaluate(() => JSON.parse([...__game.remotes.values()][0]?.lookKey ?? '{}').outfit?.[0]);
ok(tenue === 'overalls', `nouvelle tenue de l'hôte vue par l'invitée (${tenue})`);

// 7. visiteuse de la semaine (mercredi à vendredi) au même endroit
const vis = await Promise.all([H, G].map((p) => p.evaluate(() => { const v = __game.visitor40; return v ? [v.name, +v.home?.x?.toFixed?.(1) || +v.toy.root.position.x.toFixed(1), +v.toy.root.position.z.toFixed(1)] : null; })));
const jour = await H.evaluate(() => new Date().getDay());
if (jour >= 3 && jour <= 5 && vis[0]) ok(vis[1] && vis[0][0] === vis[1][0] && Math.hypot(vis[0][1] - vis[1][1], vis[0][2] - vis[1][2]) < 1, `visiteuse du jour au même endroit : ${JSON.stringify(vis)}`);
else if (jour >= 3 && jour <= 5) console.log('     (visiteuse prévue mais pas de place libre près du camping sur cette île TEST, chez l\'hôte aussi :', JSON.stringify(vis), ')');
else console.log('     (pas de visiteuse aujourd\'hui, jour', jour, ')');

// 8. porte qui s'ouvre devant l'autre
const bid = await H.evaluate(() => { const g = __game; const bs = g.island.buildings.filter((b) => b.door && b.group && b.kind !== 'mairie'); const b = bs.find((b) => { let n = 0; b.group.traverse((o) => { if (o.name === 'porte') n++; }); return n; }); if (!b) return null;
  g.pos.set(b.door.x + 25, g.pos.y, b.door.z + 25); return b.id; });
if (bid) {
  await G.evaluate((id) => { const g = __game, b = g.island.buildings.find((x) => x.id === id); const z = b.door.z + 2.2; g.pos.set(b.door.x, g.island.at(Math.round(b.door.x), Math.round(z)).y, z); g.player.root.position.copy(g.pos); g.facing = Math.PI; g.player.root.rotation.y = Math.PI; g.keys.add('arrowup'); }, bid);
  let ouverte = false;
  for (let k = 0; k < 16 && !ouverte; k++) { await H.waitForTimeout(500); ouverte = await H.evaluate((id) => !!__game.island.buildings.find((x) => x.id === id).__dOpen, bid); }
  await G.evaluate(() => __game.keys.delete('arrowup'));
  ok(ouverte, `l'invitée marche vers la porte de « ${bid} » : la porte s'ouvre aussi chez l'hôte (restée loin)`);
} else console.log('     (aucun bâtiment avec une porte qui s\'ouvre)');
await calme(G);

ok(errs === 0, `aucune erreur JavaScript (${errs})`);
await b.close();
