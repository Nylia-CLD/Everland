import { chromium } from 'playwright';
const U = 'http://127.0.0.1:8080/Petite%20Ile%20a%20Deux%20-%20TEST.html';
const S = 'signal=127.0.0.1:9000';
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const mk = async (name, skew = 0) => { const c = await b.newContext({ viewport: { width: 480, height: 320 } }); if (skew) await c.addInitScript((s) => { const R = Date; class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + s); } static now() { return R.now() + s; } } window.Date = D; }, skew); const p = await c.newPage(); p.on('pageerror', (e) => console.log(name, 'PAGEERR', e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/GL_|WebGL|Could not connect/.test(m.text())) console.log(name, 'ERR', m.text().slice(0, 200)); }); return p; };
const wait = (p, fn, arg, t = 120000) => p.waitForFunction(fn, arg, { timeout: t, polling: 500 });
const ok = (c, m) => console.log((c ? 'OK   ' : 'ECHEC') + ' ' + m);
const H = await mk('HOTE'); await H.goto(U + '?heberger=1&' + S);
await wait(H, () => window.__game?.started && __game.island.buildings.length > 3 && __game.net.online);
await H.waitForTimeout(2000);
const code = await H.evaluate(() => __game.net.code);
const G = await mk('INVITE', 2 * 3600e3 + 17 * 60e3); await G.goto(U + '?ami=' + code + '&' + S);
await wait(G, () => window.__game?.started && __game.net.online);
await G.waitForTimeout(8000);
// horloge
const th = await Promise.all([H.evaluate(() => Date.now()), G.evaluate(() => Date.now())]);
ok(Math.abs(th[0] - th[1]) < 3000, `horloge de l'invitée recalée sur l'hôte (écart ${Math.round((th[1] - th[0]) / 1000)} s, son PC avait 2 h 17 d'avance)`);
// objets qui tombent
const r = await H.evaluate(() => { const g = __game; const t = [...g.island.things.values()].find((x) => x.type === 'tree' && x.data.fruit && x.data.fruit !== 'pousse_poufs' && !g.island.edits['shook:' + x.i + ',' + x.j]); if (!t) return null; g.dropFruits(t); return t.data.fruit; });
await H.waitForTimeout(7000);
const kh = await H.evaluate(() => __game.island.drops.map((d) => d.key).filter((k) => String(k).includes(':')).sort());
const kg = await G.evaluate(() => __game.island.drops.map((d) => d.key).filter((k) => String(k).includes(':')).sort());
ok(r && kh.length >= 3 && JSON.stringify(kh) === JSON.stringify(kg), `fruits (${r}) tombés chez l'hôte vus chez l'invitée : ${kh.length} / ${kg.length}`);
const ft = await G.evaluate(() => [...__game.island.things.values()].filter((x) => x.type === 'tree' && x.mesh.getObjectByName('fruits_tombent')).length);
ok(ft === 0, 'pas de faux fruits en double chez l\'invitée');
// ramassage simultané d'un même fruit
const k0 = kh[0];
const res = await Promise.all([H.evaluate((k) => __game.net.op('pick', { k }), k0), G.evaluate((k) => __game.net.op('pick', { k }), k0)]);
ok(res.filter((x) => x === true).length === 1, 'même fruit demandé par les deux : un seul l\'obtient ' + JSON.stringify(res));
// ramassage réel par l'invitée
const k1 = kh[1];
await G.evaluate(() => { for (let k = 0; k < 8; k++) __game.ui.closeDialog(); __game.ui.closeAll(); });
const before = await G.evaluate((f) => __game.count(f), r);
await G.waitForFunction((k) => (__game.island.drops.find((q) => q.key === k)?.t ?? 1) >= 1, k1, { timeout: 60000 });
await G.evaluate((k) => { const d = __game.island.drops.find((q) => q.key === k); __game.pos.copy(d.mesh.position); __game.collectDrops(); }, k1);
await G.waitForTimeout(1500);
const after = await G.evaluate((f) => __game.count(f), r);
const goneH = await H.evaluate((k) => !__game.island.drops.some((q) => q.key === k), k1);
ok(after === before + 1 && goneH, `l'invitée ramasse un fruit : +${after - before} dans son sac, disparu chez l'hôte : ${goneH}`);
// liberté : l'hôte ouvre un menu puis entre dans un bâtiment, l'invitée bouge
await H.evaluate(() => __game.ui.openPhoneApp('carte'));
const g0 = await G.evaluate(() => [__game.pos.x, __game.pos.z]);
await G.evaluate(() => __game.keys.add('arrowup')); await G.waitForTimeout(9000); await G.evaluate(() => __game.keys.delete('arrowup'));
const g1 = await G.evaluate(() => [__game.pos.x, __game.pos.z]);
ok(Math.hypot(g1[0] - g0[0], g1[1] - g0[1]) > 0.3, 'l\'invitée marche pendant que l\'hôte est dans un menu (' + Math.hypot(g1[0] - g0[0], g1[1] - g0[1]).toFixed(2) + ' m)');
await H.waitForTimeout(1500);
const seen = await H.evaluate(() => { const r = [...__game.remotes.values()][0]; return r ? [r.target.x, r.target.z] : null; });
ok(seen && Math.hypot(seen[0] - g1[0], seen[1] - g1[1]) < 0.6, 'l\'hôte voit l\'invitée à jour même menu ouvert');
const entered = await H.evaluate(() => { __game.ui.closeAll(); const b = __game.island.buildings.find((x) => x.kind === 'mairie') || __game.island.buildings.find((x) => x.kind === 'house'); __game.enter(b); return b?.kind; });
await H.waitForTimeout(4000);
const inside = await H.evaluate(() => !!__game.interior);
const gStill = await G.evaluate(() => __game.started && !__game.interior);
await G.evaluate(() => __game.keys.add('arrowdown')); await G.waitForTimeout(9000); await G.evaluate(() => __game.keys.delete('arrowdown'));
const g2 = await G.evaluate(() => [__game.pos.x, __game.pos.z]);
ok(inside && gStill && Math.hypot(g2[0] - g1[0], g2[1] - g1[1]) > 0.2, `hôte dans ${entered} : l'invitée reste dehors et joue normalement`);
const hiddenOnG = await G.evaluate(() => __game.remotes.size);
ok(hiddenOnG === 0, 'l\'invitée ne voit plus l\'hôte dehors pendant qu\'elle est dans le bâtiment');
await G.screenshot({ path: '/tmp/t/duo2-invitee.png' });
await b.close();
