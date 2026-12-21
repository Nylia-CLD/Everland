// Test multijoueur : deux joueurs (deux onglets) avec une fausse plateforme (room + db) partagée par BroadcastChannel / localStorage.
import { chromium } from 'playwright';
import { spawn } from 'child_process';
const srv = spawn('npx', ['vite', 'preview', '--port', '4195', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1000, height: 600 } });
await ctx.addInitScript(() => {
  const me = sessionStorage.getItem('mockid') || ('u' + Math.random().toString(36).slice(2, 7)); sessionStorage.setItem('mockid', me);
  { const gi = Storage.prototype.getItem, si = Storage.prototype.setItem; const map = (k) => (k === 'ile-save' ? me + ':' + k : k); Storage.prototype.getItem = function (k) { return gi.call(this, map(k)); }; Storage.prototype.setItem = function (k, v) { return si.call(this, map(k), v); }; }
  const bc = new BroadcastChannel('mock'); const evs = {}; let peersCb = null; const peers = {};
  const fire = () => peersCb && peersCb({ peers: Object.entries(peers).map(([peer, presence]) => ({ peer, presence, isMe: peer === me, sameTab: peer === me })) });
  bc.onmessage = (e) => { const m = e.data; if (m.t === 'pres') { peers[m.peer] = m.p; fire(); } else if (m.t === 'ev') (evs[m.ev] || []).forEach((cb) => cb({ peer: m.peer, data: m.data, isMe: false })); else if (m.t === 'db') (dbSubs[m.path] || []).forEach((cb) => cb()); };
  const dbKey = (p) => 'mockdb:' + p; const read = (p) => JSON.parse(localStorage.getItem(dbKey(p)) || '{}'); const dbSubs = {};
  const coll = (path) => ({ doc: (id) => ({ set: async (v) => { const d = read(path); d[id] = v; localStorage.setItem(dbKey(path), JSON.stringify(d)); bc.postMessage({ t: 'db', path }); (dbSubs[path] || []).forEach((cb) => cb()); }, get: async () => ({ data: read(path)[id] ?? null }) }),
    onSnapshot: (cb) => { const run = () => cb(Object.entries(read(path)).map(([id, v]) => ({ id, data: v }))); (dbSubs[path] = dbSubs[path] || []).push(run); setTimeout(run, 50); return () => {}; } });
  const db = { collection: coll, doc: (p) => { const i = p.lastIndexOf('/'); return coll(p.slice(0, i)).doc(p.slice(i + 1)); } };
  const room = { presence: async (p) => { peers[me] = p; bc.postMessage({ t: 'pres', peer: me, p }); fire(); }, onPeers: (cb) => { peersCb = cb; }, on: (ev, cb) => { (evs[ev] = evs[ev] || []).push(cb); }, emit: async (ev, data) => { bc.postMessage({ t: 'ev', ev, peer: me, data }); } };
  window.claude = { use: async (n) => (n === 'room' ? room : n === 'db' ? db : n === 'user' ? { id: async () => me } : null) };
});
const errs = [];
const open = async (name, first) => {
  const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(name + ' PAGE ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(name + ' ' + m.text()); });
  await p.goto('http://localhost:4195/'); await p.waitForSelector('.creator2', { timeout: 120000 });
  await p.fill('#nm', name); await p.click('.c2-go'); await p.click('.c2-confirm .yes');
  if (first) { await p.waitForSelector('.isle', { timeout: 30000 }); await p.waitForTimeout(400); await p.click('.isle[data-n="1"]'); await p.click('.go'); }
  await p.waitForTimeout(5000); return p;
};
const talkMayor = async (p, pick) => { const log = []; await p.evaluate(() => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); const m = g.mayorOut ?? g.npcs.find((n) => /maire/.test(n.id)); if (m) { g.pos.copy(m.toy.root.position); g.pos.z += 1.2; g.talkTo(m); } });
  for (let k = 0; k < 25; k++) { await p.waitForTimeout(500); const st = await p.evaluate((pick) => { const d = document.querySelector('.dialog'); if (!d || !window.__game.ui.dialogOpen) return null; const bs = [...d.querySelectorAll('.choices button')]; const t = d.querySelector('p')?.textContent ?? ''; const b = bs.find((x) => x.textContent.includes(pick)) ?? bs[bs.length - 1]; if (bs.length) { b.click(); return t.slice(0, 70) + ' →[' + b.textContent + ']'; } window.__game.ui.finishTyping?.(); d.click(); return t.slice(0, 70); }, pick); if (st === null) break; log.push(st); }
  return log; };
const placeHouse = (p) => p.evaluate(() => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); const slot = g.save.inv.findIndex((s) => s && s.id === 'plan_maison'); if (slot < 0) return 'pas de plan';
  g.useItem(slot); g.topView = true; const M = window.__map; const st = g.pos;
  for (let r = 4; r < 30; r++) for (let a = 0; a < 24; a++) { const x = st.x + Math.cos(a / 24 * 6.28) * r, z = st.z + Math.sin(a / 24 * 6.28) * r; g.cursor = new (g.pos.constructor)(x, 0, z); const t = g.buildTarget(); if (!t.why) { g.action(); return 'posée'; } }
  return 'aucun endroit'; });
const A = await open('Lynda', true);
console.log('A maire', JSON.stringify(await talkMayor(A, 'Plus tard')), await A.evaluate(() => window.__game.count('plan_maison')));
const a1 = await A.evaluate(() => { const g = window.__game; return { seed: g.net.seed, tent: g.built('tente'), plan: g.count('plan_maison'), mayor: !!g.mayorOut }; });
console.log('A', JSON.stringify(a1));
// A installe la mairie (tente) puis sa maison
await A.evaluate(() => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); g.moveTent(); g.topView = true; const st = g.pos; for (let r = 5; r < 30; r++) for (let a = 0; a < 24; a++) { g.cursor = new (g.pos.constructor)(st.x + Math.cos(a / 24 * 6.28) * r, 0, st.z + Math.sin(a / 24 * 6.28) * r); if (!g.buildTarget().why) { g.action(); return; } } });
await A.waitForTimeout(800);
console.log('A maison', await placeHouse(A));
await A.waitForTimeout(1500);
const B = await open('Lucas', false);
await B.evaluate(() => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); const t = g.island.buildings.find((b) => b.kind === 'tente' || b.kind === 'mairie'); if (t) g.enter(t); }); await B.waitForTimeout(3000);
await B.evaluate(() => { const g = window.__game; if (g.intNpc) g.mayorTalk(g.intNpc.toy ?? g.intNpc); }); await B.waitForTimeout(1500);
console.log('B tente', await B.evaluate(() => [!!window.__game.interior, window.__game.count('plan_maison'), document.querySelector('.dialog p')?.textContent?.slice(0, 90)]));
await B.evaluate(() => { const g = window.__game; for (let k = 0; k < 8; k++) g.ui.closeDialog(); if (g.interior) g.exitInterior(); }); await B.waitForTimeout(2500);
console.log('B maire', JSON.stringify(await talkMayor(B, 'Plus tard')), await B.evaluate(() => window.__game.count('plan_maison')));
const b1 = await B.evaluate(() => { const g = window.__game; return { seed: g.net.seed, tent: g.built('tente'), houses: g.island.buildings.filter((x) => x.kind === 'house').map((x) => x.owner), plan: g.count('plan_maison'), dialog: document.querySelector('.dialog')?.textContent?.slice(0, 80) }; });
console.log('B', JSON.stringify(b1));
console.log('B maison', await placeHouse(B));
await B.waitForTimeout(2000);
const a2 = await A.evaluate(() => { const g = window.__game; return { houses: g.island.buildings.filter((x) => x.kind === 'house').map((x) => x.owner), peers: (g.peers ? g.peers.size ?? Object.keys(g.peers).length : 'n/a') }; });
console.log('A voit', JSON.stringify(a2));
await A.bringToFront(); await A.screenshot({ path: '/tmp/mpA.png' });
console.log('ERR', errs.slice(0, 8).join('\n'));
await b.close(); srv.kill();
