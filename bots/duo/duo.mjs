import { chromium } from 'playwright';
const U = 'http://127.0.0.1:8080/Petite%20Ile%20a%20Deux%20-%20TEST.html';
const S = 'signal=127.0.0.1:9000';
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const mk = async (name) => { const c = await b.newContext({ viewport: { width: 480, height: 320 } }); const p = await c.newPage(); p.on('console', (m) => { if (/error|peer|warn/i.test(m.text()) && !/GL_|WebGL|THREE/.test(m.text())) console.log(name, m.type(), m.text().slice(0, 200)); }); p.on('pageerror', (e) => console.log(name, 'PAGEERR', e.message)); return p; };
const wait = async (p, fn, arg, t = 180000) => p.waitForFunction(fn, arg, { timeout: t, polling: 500 });
const ok = (c, m) => console.log((c ? 'OK   ' : 'ECHEC') + ' ' + m);
const H = await mk('HOTE'); await H.goto(U + '?heberger=1&' + S);
await wait(H, () => window.__game?.started && window.__game.island.buildings.length > 3 && window.__game.net.online);
await H.waitForTimeout(3000);
const code = await H.evaluate(() => window.__game.net.code); console.log('code', code);
const G = await mk('INVITE'); await G.goto(U + '?ami=' + code + '&' + S);
await wait(G, () => window.__game?.started);
const st = await G.evaluate(() => ({ mode: __game.net.mode, seed: __game.seed, n: Object.keys(__game.edits).length, b: __game.island.buildings.length }));
const hs = await H.evaluate(() => ({ seed: __game.seed, n: Object.keys(__game.edits).length, b: __game.island.buildings.length }));
console.log(st, hs); ok(st.mode === 'guest' && st.seed === hs.seed && st.n === hs.n, 'invitée sur la même île avec les mêmes modifications');
await G.waitForTimeout(4000);
const rem = [await H.evaluate(() => __game.remotes.size), await G.evaluate(() => __game.remotes.size)]; ok(rem[0] === 1 && rem[1] === 1, 'chacune voit l\'autre ' + rem);
// meubles en même temps
const hid = await H.evaluate(() => __game.island.buildings.find((b) => b.kind === 'house')?.id);
await Promise.all([H.evaluate((h) => { const l = [...(__game.edits['int:' + h] ?? [])]; l.push({ id: 'o_lit', x: 1, z: 1, r: 0 }); __game.net.edit('int:' + h, l); }, hid), G.evaluate((h) => { const l = [...(__game.edits['int:' + h] ?? [])]; l.push({ id: 'o_table', x: -1, z: 2, r: 0 }); __game.net.edit('int:' + h, l); }, hid)]);
await H.waitForTimeout(1500);
const fh = await H.evaluate((h) => JSON.stringify(__game.edits['int:' + h]), hid), fg = await G.evaluate((h) => JSON.stringify(__game.edits['int:' + h]), hid);
ok(fh === fg && fh.includes('o_lit') && fh.includes('o_table'), 'deux meubles posés en même temps : les deux restent ' + fh);
// déplacer un meuble chacune en même temps
await Promise.all([H.evaluate((h) => { const l = [...__game.edits['int:' + h]]; const i = l.findIndex((m) => m.id === 'o_lit'); l[i] = { ...l[i], x: 2 }; __game.net.edit('int:' + h, l); }, hid), G.evaluate((h) => { const l = [...__game.edits['int:' + h]]; const i = l.findIndex((m) => m.id === 'o_table'); l.splice(i, 1); __game.net.edit('int:' + h, l); }, hid)]);
await H.waitForTimeout(1500);
const fh2 = await H.evaluate((h) => JSON.stringify(__game.edits['int:' + h]), hid), fg2 = await G.evaluate((h) => JSON.stringify(__game.edits['int:' + h]), hid);
ok(fh2 === fg2 && fh2.includes('"x":2') && !fh2.includes('o_table'), 'l\'une déplace, l\'autre range : ' + fh2);
// coffre
const item = await G.evaluate(() => { __game.give('bois', 5); return 'bois'; });
await G.evaluate(() => __game.chestMove('cTest', true, 'bois', true));
await H.waitForTimeout(1000);
const inH = await H.evaluate(() => JSON.stringify(__game.shared.chests.cTest)); ok(inH.includes('"n":5'), 'dépôt de l\'invitée vu chez l\'hôte ' + inH);
const before = await Promise.all([H.evaluate(() => __game.count('bois')), G.evaluate(() => __game.count('bois'))]);
await Promise.all([H.evaluate(() => __game.chestMove('cTest', false, 'bois', true)), G.evaluate(() => __game.chestMove('cTest', false, 'bois', true))]);
await H.waitForTimeout(1500);
const after = await Promise.all([H.evaluate(() => __game.count('bois')), G.evaluate(() => __game.count('bois'))]);
const left = await G.evaluate(() => JSON.stringify(__game.shared.chests.cTest ?? []));
ok(after[0] - before[0] + after[1] - before[1] === 5 && left === '[]', `retrait en même temps : ${after[0] - before[0]} + ${after[1] - before[1]} = 5, coffre vide (${left})`);
// musée et pousse de l'état partagé de l'invitée (qui contient de vieux coffres)
await Promise.all([H.evaluate(() => { __game.shared.museum['f_test1'] = 'Hote'; __game.pushShared(); }), G.evaluate(() => { __game.shared.chests.cTest = [{ id: 'or', n: 99 }]; __game.shared.museum['f_test2'] = 'Invite'; __game.pushShared(); })]);
await H.waitForTimeout(1500);
const mu = await Promise.all([H.evaluate(() => JSON.stringify([__game.shared.museum, __game.shared.chests.cTest])), G.evaluate(() => JSON.stringify([__game.shared.museum, __game.shared.chests.cTest]))]);
const srt=(x)=>JSON.stringify(Object.keys(JSON.parse(x)[0]).sort()); ok(srt(mu[0]) === srt(mu[1]) && mu[0].includes('f_test1') && mu[0].includes('f_test2') && !mu[0].includes('"or"'), 'musée en même temps, coffre non écrasé : ' + mu[0].slice(-120));
// bâtiment posé par l'invitée
await G.evaluate(() => { const g = __game, I = g.island, kind = 'g_tente_jaune'; for (let r = 3; r < 40; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const i = Math.round(g.pos.x) + 61 + a, j = Math.round(g.pos.z) + 55 + b; if (!I.canPlaceObj(kind, i, j, 0)) { g.net.edit('obj:zz1', { k: kind, i, j, r: 0, by: g.net.me }); return; } } });
await H.waitForTimeout(1000); ok(await H.evaluate(() => !!__game.edits['obj:zz1']), 'objet posé par l\'invitée reçu chez l\'hôte');
// coupure : l'hôte recharge la page
await H.reload(); await wait(H, () => window.__game?.started && window.__game.net.online);
for (let k = 0; k < 12; k++) { await G.waitForTimeout(5000); console.log('t', k * 5, await G.evaluate(() => [__game.net.online, __game.remotes.size]), await H.evaluate(() => [__game.net.online, !!__game.edits['obj:zz1'], __game.remotes.size])); }
ok(await G.evaluate(() => __game.net.online), 'invitée reconnectée après rechargement de l\'hôte');
ok(await H.evaluate(() => !!__game.edits['obj:zz1'] && __game.remotes.size === 1), 'île de l\'hôte gardée après rechargement, invitée visible');
await G.screenshot({ path: '/tmp/t/invitee.png' }); await H.screenshot({ path: '/tmp/t/hote.png' });
await b.close();
