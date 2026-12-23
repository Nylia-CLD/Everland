// longue partie à deux : récolter, construire, coffre, musée, entrer/sortir, voyager, coupure — puis on compare les deux îles et les sacs
import { chromium } from 'playwright';
const U = 'http://127.0.0.1:8080/Petite%20Ile%20a%20Deux%20-%20TEST.html';
const S = 'signal=127.0.0.1:9000';
const ROUNDS = +(process.env.TOURS ?? 6);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
const mk = async (name) => { const c = await b.newContext({ viewport: { width: 480, height: 320 } }); const p = await c.newPage(); p.on('pageerror', (e) => { errs.push(name + ' ' + e.message); console.log(name, 'PAGEERR', e.message); }); return p; };
const wait = (p, fn, arg, t = 150000) => p.waitForFunction(fn, arg, { timeout: t, polling: 500 });
let nOk = 0, nKo = 0; const ok = (c, m) => { c ? nOk++ : nKo++; console.log((c ? 'OK   ' : 'ECHEC') + ' ' + m); };
const H = await mk('HOTE'); await H.goto(U + '?heberger=1&' + S);
await wait(H, () => window.__game?.started && __game.island.buildings.length > 3 && __game.net.online);
await H.waitForTimeout(2000);
const code = await H.evaluate(() => __game.net.code);
const G = await mk('INVITE'); await G.goto(U + '?ami=' + code + '&' + S);
await wait(G, () => window.__game?.started && __game.net.online);
await G.waitForTimeout(5000);
for (const P of [H, G]) await P.evaluate(() => { for (let k = 0; k < 8; k++) __game.ui.closeDialog(); __game.ui.closeAll(); });
const gid = await G.evaluate(() => __game.net.me);
await H.evaluate((gid) => { const sh = __game.shared; sh.perms = sh.perms ?? {}; sh.perms[__game.net.me] = [gid]; __game.pushShared(); }, gid);
const free = (n) => { const g = __game, I = g.island, kind = 'g_tente_jaune'; let c = 0; for (let r = 3; r < 50; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const i = 60 + a, j = 70 + b; if (!I.canPlaceObj(kind, i, j, 0) && c++ === n) return { kind, i, j }; } };
const pick = async (P, k) => { await P.waitForFunction((k) => (__game.island.drops.find((q) => q.key === k)?.t ?? 1) >= 1, k, { timeout: 60000 }); return P.evaluate((k) => { const d = __game.island.drops.find((q) => q.key === k); if (!d) return null; const id = d.id, n0 = __game.count(id); __game.pos.copy(d.mesh.position); __game.collectDrops(); return [id, n0]; }, k); };
let gFruits = 0, hFruits = 0, chest = 0;
const t0 = Date.now();
for (let r = 0; r < ROUNDS; r++) {
  console.log(`--- tour ${r + 1} (${Math.round((Date.now() - t0) / 1000)} s)`);
  // récolte : l'hôte secoue, chacune ramasse un fruit
  const tk = await H.evaluate(() => { const g = __game; const t = [...g.island.things.values()].find((x) => x.type === 'tree' && x.data.fruit && x.data.fruit !== 'pousse_poufs' && !g.island.edits['shook:' + x.i + ',' + x.j]); if (!t) return null; g.dropFruits(t); return t.key; });
  if (tk) {
    await H.waitForTimeout(7000);
    const keys = await H.evaluate(() => __game.island.drops.map((d) => d.key).filter((k) => String(k).includes(':')));
    const kg = await G.evaluate(() => __game.island.drops.map((d) => d.key).filter((k) => String(k).includes(':')));
    ok(keys.length >= 2 && keys.every((k) => kg.includes(k)), `tour ${r + 1} : fruits vus des deux côtés (${keys.length})`);
    const a = await pick(G, keys[0]), c = await pick(H, keys[1]); await H.waitForTimeout(1500);
    const ga = await G.evaluate((id) => __game.count(id), a[0]), hc = await H.evaluate((id) => __game.count(id), c[0]);
    if (ga === a[1] + 1) gFruits++; if (hc === c[1] + 1) hFruits++;
    ok(ga === a[1] + 1 && hc === c[1] + 1, `tour ${r + 1} : chacune ramasse son fruit (+${ga - a[1]} / +${hc - c[1]})`);
    for (const P of [H, G]) await P.evaluate(() => { for (const d of [...__game.island.drops]) if (String(d.key).includes(':') && d.t >= 1) { __game.pos.copy(d.mesh.position); __game.collectDrops(); } });
    await H.waitForTimeout(1500);
  }
  // construction : chacune pose un objet, l'hôte déplace le sien
  const sg = await G.evaluate(free, r * 4), sh = await H.evaluate(free, r * 4 + 2);
  await G.evaluate(([s, r]) => __game.net.edit('obj:g' + r, { k: s.kind, i: s.i, j: s.j, r: 0, by: __game.net.me }), [sg, r]);
  await H.evaluate(([s, r]) => __game.net.edit('obj:h' + r, { k: s.kind, i: s.i, j: s.j, r: 0, by: __game.net.me }), [sh, r]);
  await H.waitForTimeout(1200);
  await H.evaluate(([s, r]) => __game.net.edit('obj:h' + r, { k: s.kind, i: s.i, j: s.j, r: 1, by: __game.net.me }), [sh, r]);
  // coffre : l'invitée dépose 2 bois, l'hôte en reprend 1
  await G.evaluate(() => __game.give('bois', 2));
  await G.evaluate(() => __game.chestMove('cLong', true, 'bois', false)); await G.evaluate(() => __game.chestMove('cLong', true, 'bois', false)); chest += 2;
  await H.waitForTimeout(1200);
  await H.evaluate(() => __game.chestMove('cLong', false, 'bois', false)); chest -= 1;
  // musée
  await G.evaluate((r) => { __game.shared.museum['long' + r] = 'Invite'; __game.pushShared(); }, r);
  // entrer / sortir de la maison de l'hôte
  const hid = await H.evaluate(() => __game.island.buildings.find((x) => x.kind === 'house' && !x.villager)?.id);
  await G.evaluate((id) => __game.enter(__game.island.buildings.find((x) => x.id === id)), hid);
  await wait(G, () => !!__game.interior, null, 60000); await G.waitForTimeout(2000);
  await G.evaluate(() => __game.exitInterior()); await wait(G, () => !__game.interior, null, 60000);
  if (r === 2) { // voyage
    await G.evaluate(() => __game.travel(__THEMES[1] ?? __THEMES[0])); await wait(G, () => __game.where !== 'home' && !__game.traveling);
    await H.evaluate((s) => __game.net.edit('obj:pendantvol', { k: s.kind, i: s.i, j: s.j, r: 0, by: __game.net.me }), await H.evaluate(free, 40));
    await G.waitForTimeout(3000); await G.evaluate(() => __game.travel(null)); await wait(G, () => __game.where === 'home' && !__game.traveling); await G.waitForTimeout(3000);
  }
  if (r === 3) { // coupure
    await G.evaluate(() => __game.net.hostConn.close());
    await G.waitForTimeout(1000);
    await G.evaluate((s) => __game.net.edit('obj:pendantcoupure', { k: s.kind, i: s.i, j: s.j, r: 0, by: __game.net.me }), await G.evaluate(free, 44));
    for (let k = 0; k < 14; k++) { if (await G.evaluate(() => __game.net.online)) break; await G.waitForTimeout(5000); }
    await G.waitForTimeout(3000);
  }
}
await H.waitForTimeout(4000);
// comparaison finale
const snap = () => { const g = __game; const E = {}; for (const k of Object.keys(g.edits).sort()) E[k] = g.edits[k]; const sh = g.shared; return { edits: JSON.stringify(E), museum: Object.keys(sh.museum ?? {}).sort().join(','), chests: JSON.stringify(sh.chests ?? {}), objs: [...g.island.objs.keys()].sort().join(','), online: g.net.online, remotes: g.remotes.size }; };
const A = await H.evaluate(snap), B = await G.evaluate(snap);
const diffKeys = (() => { const a = JSON.parse(A.edits), c = JSON.parse(B.edits); return [...new Set([...Object.keys(a), ...Object.keys(c)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(c[k])); })();
ok(diffKeys.length === 0, `mêmes modifications de l'île des deux côtés (${Object.keys(JSON.parse(A.edits)).length} clés ; écarts : ${diffKeys.slice(0, 6).join(' ') || 'aucun'})`);
ok(A.objs === B.objs, `mêmes objets posés à l'écran (${A.objs.split(',').length})`);
ok(A.museum === B.museum, 'même musée');
ok(A.chests === B.chests && JSON.parse(A.chests).cLong?.[0]?.n === chest, `même coffre, ${chest} bois attendus : ${JSON.stringify(JSON.parse(A.chests).cLong)}`);
ok(gFruits === ROUNDS && hFruits === ROUNDS, `aucun fruit perdu : invitée ${gFruits}/${ROUNDS}, hôte ${hFruits}/${ROUNDS}`);
ok(A.online && B.online && A.remotes === 1 && B.remotes === 1, 'toujours connectées et visibles l\'une pour l\'autre');
ok(errs.length === 0, 'aucune erreur JavaScript ' + errs.slice(0, 3).join(' | '));
console.log(`BILAN ${nOk} OK, ${nKo} ECHEC, ${Math.round((Date.now() - t0) / 60000)} min`);
await b.close();
