// Détecteur de saccades : joue une session scriptée à 60 images/s (horloge virtuelle) et mesure,
// image par image, la position réelle (monde) de la tête, des mains, des pieds, du corps et de la caméra.
// Une « saccade » = une image où un point saute beaucoup plus loin que dans les images voisines.
import { open } from './base.mjs';
import fs from 'fs';
const { browser, page } = await open(process.env.HTML || '/tmp/out/Petite Ile a Deux - TEST.html', 400, 300);
await page.evaluate(() => { window.__forceHour = 11; window.__vt.go(); for (let i = 0; i < 5; i++) window.__vt.step(1 / 60); });
const E = (f, a) => page.evaluate(f, a);
// enregistreur dans la page
await E(() => {
  const g = window.__game, T = g.player; const V = new (g.camera.position.constructor)();
  const pts = { tete: T.head, mainG: T.armL, mainD: T.armR, piedG: T.legL, piedD: T.legR, corps: T.body };
  const tip = (o, y) => { o.updateWorldMatrix(true, false); return V.set(0, y, 0).applyMatrix4(o.matrixWorld).toArray(); };
  window.__rec = { seg: '', rows: [], pas: {} };
  window.addEventListener('pas', (e) => { if (e.detail.role !== 'player') return; const k = window.__rec.seg + ':' + e.detail.sol; window.__rec.pas[k] = (window.__rec.pas[k] || 0) + 1; });
  window.__snap = () => { const r = { s: window.__rec.seg };
    for (const [k, o] of Object.entries(pts)) if (o) r[k] = tip(o, k.startsWith('main') || k.startsWith('pied') ? -0.25 : 0.1);
    r.cam = g.camera.position.toArray(); r.ry = T.root.rotation.y; window.__rec.rows.push(r); };
});
const step = async (secs, every) => { const n = Math.round(secs * 60); for (let i = 0; i < n; i++) { if (every) await every(i); await E(() => { window.__vt.step(1 / 60); window.__snap(); }); } };
const seg = (s) => E((s) => { window.__rec.seg = s; }, s);
const key = (k, on) => E(([k, on]) => { const K = window.__game.keys; on ? K.add(k) : K.delete(k); }, [k, on]);

await seg('repos'); await step(1.5);
await seg('marche'); await key('arrowup', true); await step(2);
await seg('arret'); await key('arrowup', false); await step(1.2);
await seg('course'); await key('arrowup', true); await key('shift', true); await step(2);
await seg('virage'); await key('arrowleft', true); await step(1.2); await key('arrowleft', false);
await seg('arret_course'); await key('arrowup', false); await key('shift', false); await step(1.2);
await seg('demi_tour'); await key('arrowdown', true); await step(1.2); await key('arrowdown', false); await step(0.8);
// parler
await E(() => { const g = window.__game; const n = g.npcs[0]; n.toy.root.visible = true; g.save.tool = 'none'; const p = n.toy.root.position; g.pos.set(p.x + 0.6, p.y, p.z + 1.0); g.player.root.position.copy(g.pos); });
await step(0.6);
await seg('parler'); await E(() => window.__game.action()); await step(1.5);
for (let i = 0; i < 4; i++) { await E(() => { const u = window.__game.ui; u.advance(); u.advance(); }); await step(0.9); }
await E(() => window.__game.ui.closeDialog()); await seg('fin_dialogue'); await step(1.2);
// porte
await E(() => { const g = window.__game; const b = g.island.buildings.find(b => b.kind === 'boutique'); window.__B = b; g.pos.set(b.door.x, 0, b.door.z + 1.6); g.pos.y = window.__hAt(g.pos.x, g.pos.z); g.player.root.position.copy(g.pos); g.facing = Math.PI; g.player.root.rotation.y = Math.PI; });
await step(0.8);
await seg('vers_porte'); await key('arrowup', true); await step(0.7); await key('arrowup', false);
await seg('entrer'); await E(() => window.__game.enter(window.__B)); await step(3);
await seg('sortir'); await E(() => window.__game.exitInterior()); await step(3);
// banc
await E(() => { const g = window.__game; const o = g.island.objs.get('test_banc1'); const m = o.mesh; const ry = m.rotation.y; g.pos.set(m.position.x + Math.sin(ry) * 1.2, m.position.y, m.position.z + Math.cos(ry) * 1.2); g.pos.y = window.__hAt(g.pos.x, g.pos.z); g.player.root.position.copy(g.pos); g.facing = ry + Math.PI; g.player.root.rotation.y = g.facing; });
await step(0.8);
await seg('s_asseoir'); console.log('siège', await E(() => window.__game.useSeat())); await step(3);
await seg('se_lever'); await E(() => window.__game.standUp()); await step(1.5);
// mer
const w = await E(() => { const g = window.__game; const p = g.pos; let best = null;
  for (let r = 8; r < 60 && !best; r += 1) for (let a = 0; a < 6.28; a += 0.1) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; const s = g.island.canStand(x, z, -0.2, true); if (s.ok && s.swim) { let ok = true; for (let q = 1; q <= 9; q++) { const s2 = g.island.canStand(x + Math.cos(a) * q, z + Math.sin(a) * q, -0.2, true); if (!(s2.ok && s2.swim)) { ok = false; break; } } if (ok) { best = { x, z, y: s.y, a }; break; } } }
  return best; });
await E((w) => { const g = window.__game; if (!g.has('combi')) g.give('combi'); g.save.suitOn = true; g.player.setWetsuit(true); g.pos.set(w.x, w.y, w.z); g.player.root.position.copy(g.pos); g.setSwim(true); g.facing = Math.atan2(Math.cos(w.a), Math.sin(w.a)); g.player.root.rotation.y = g.facing; g.camYaw = Math.atan2(-Math.cos(w.a), -Math.sin(w.a)); }, w);
await step(1);
await seg('nage_sur_place'); await step(1.5);
await seg('nage'); await key('arrowup', true); await step(2.5);
await seg('arret_nage'); await key('arrowup', false); await step(1.5);
await seg('plongee'); await E(() => window.__game.dive()); await step(2.5);
await seg('apres'); await step(1);

const rows = await E(() => window.__rec.rows);
console.log('pas', JSON.stringify(await E(() => window.__rec.pas)));
fs.writeFileSync('/tmp/h/saccades.json', JSON.stringify(rows));
// analyse
const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const keys = ['tete', 'mainG', 'mainD', 'piedG', 'piedD', 'corps', 'cam'];
const out = [];
for (const k of keys) for (let i = 2; i < rows.length - 2; i++) {
  const a = rows[i - 1][k], b = rows[i][k]; if (!a || !b) continue;
  const v = d(a, b), vp = d(rows[i - 2][k], a), vn = d(b, rows[i + 1][k]);
  // saut : bien plus grand que la moyenne des voisins (on ignore les téléportations voulues > 1 m)
  if (v > 0.035 && v > 2.6 * Math.max(vp, vn, 0.004) && v < 1.0) out.push({ i, t: (i / 60).toFixed(2), seg: rows[i].s, k, saut: v.toFixed(3), avant: vp.toFixed(3), apres: vn.toFixed(3) });
}
// rotation du perso
for (let i = 2; i < rows.length - 2; i++) { const w = (x) => Math.atan2(Math.sin(x), Math.cos(x)); const v = Math.abs(w(rows[i].ry - rows[i - 1].ry)), vp = Math.abs(w(rows[i - 1].ry - rows[i - 2].ry)), vn = Math.abs(w(rows[i + 1].ry - rows[i].ry)); if (v > 0.12 && v > 2.6 * Math.max(vp, vn, 0.01) && v < 3) out.push({ i, t: (i / 60).toFixed(2), seg: rows[i].s, k: 'rotation', saut: v.toFixed(3), avant: vp.toFixed(3), apres: vn.toFixed(3) }); }
console.log('images', rows.length, 'saccades', out.length);
const bySeg = {}; for (const o of out) (bySeg[o.seg] ||= []).push(o);
for (const [s, l] of Object.entries(bySeg)) { console.log('==', s, l.length); for (const o of l.slice(0, 8)) console.log('  ', o.t, o.k, o.saut, '(avant', o.avant, 'après', o.apres + ')'); }
await browser.close();
