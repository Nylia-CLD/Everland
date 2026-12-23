// Premiers jours d'une partie neuve : node game/tests/debut.mjs [dossier des 2 HTML]
// 1. un bâtiment se pose presque partout du premier coup, 2. les objectifs mènent à l'argent, 3. du courrier arrive les jours 2 et 3.
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { existsSync } from 'fs';
import assert from 'assert';
const { chromium } = createRequire(import.meta.url)('playwright');
const chrome = existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {};
const dir = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'));
const b = await chromium.launch({ ...chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 800, height: 500 } }), p = await ctx.newPage(), err = [];
p.on('pageerror', (e) => err.push(e.message));
// l'horloge avance d'un nombre de jours choisi par le test, gardé d'un rechargement à l'autre
await p.addInitScript(() => { const D = Date, o = () => +(localStorage.getItem('test-jours') ?? 0) * 864e5; window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + o()); } static now() { return D.now() + o(); } }; });
const pret = () => p.waitForFunction(() => window.__game?.started, null, { timeout: 120000 });
await p.goto(pathToFileURL(path.join(dir, 'Petite Ile a Deux - jeu.html')).href);
await p.waitForSelector('.c2-go', { timeout: 60000 }); await p.waitForTimeout(500); await p.locator('input:visible').first().fill('Lili'); await p.locator('.c2-go').click({ force: true }); await p.waitForTimeout(500);
await p.locator('.c2-confirm .yes').click({ force: true }); await p.waitForSelector('.isle'); await p.waitForTimeout(500); await p.locator('.isle').first().click({ force: true }); await p.locator('.go').first().click({ force: true });
await pret(); await p.waitForTimeout(3000);

// 1. autour du départ, dans les 4 directions
const pose = await p.evaluate(() => {
  const g = window.__game, P0 = g.pos.clone(), F0 = g.facing, res = {};
  for (const kind of ['house', 'mairie', 'camping']) {
    let n = 0, avant = 0, apres = 0, dessus = 0;
    for (let dx = -12; dx <= 12; dx += 3) for (let dz = -12; dz <= 12; dz += 3) {
      const q = g.island.standNear(P0.x + dx, P0.z + dz); g.pos.copy(q);
      for (let a = 0; a < 4; a++) {
        g.facing = (a * Math.PI) / 2; g.placing = { kind: 'build', bkind: kind }; n++;
        const f = g.island.findSpot; g.island.findSpot = () => null; if (!g.buildTarget().why) avant++; g.island.findSpot = f;
        const t = g.buildTarget(); if (t.why) continue; apres++;
        const c = g.island.at(t.i0, t.j0, t.w, t.h); if (Math.abs(c.x - q.x) < t.w / 2 && Math.abs(c.z - q.z) < t.h / 2) dessus++;
      }
    }
    res[kind] = { avant: Math.round((avant / n) * 100), apres: Math.round((apres / n) * 100), dessus };
  }
  g.placing = null; g.pos.copy(P0); g.facing = F0; return res;
});
console.log('pose réussie du premier coup (%)', JSON.stringify(pose));
for (const r of Object.values(pose)) { assert(r.apres >= 80, 'trop de refus'); assert.equal(r.dessus, 0, 'bâtiment posé sur le personnage'); }

if (process.env.IMG) {
  await p.evaluate(() => { const g = window.__game; g.ui.closeDialog(); g.ui.closeAll(); g.placing = { kind: 'build', bkind: 'mairie', item: 'plan_mairie' }; for (let a = 0; a < 16 && !g.buildTarget().ou; a++) g.facing = (a * Math.PI) / 8; });
  await p.waitForTimeout(5000); await p.screenshot({ path: `${process.env.IMG}/pose.png` }); await p.evaluate(() => window.__game.cancelPlacing());
}

// 2. et 3. objectifs et courrier, jour après jour
const etat = () => p.evaluate(() => { const g = window.__game, s = g.save; return { but: g.nextGoal38()?.text, lettres: (s.lettres ?? []).map((l) => l.de + ':' + l.don), attente: (s.aVenir ?? []).length, poufs: s.money }; });
const batir = (k) => p.evaluate((k) => { const g = window.__game, st = g.island.buildings.find((x) => x.kind === 'mairie' || x.kind === 'aeroport') ?? { i: 30, j: 30 }, c = window.__case ?? st, [w, h] = k === 'house' ? [3, 3] : k === 'camping' ? [5, 5] : [7, 5], s = g.island.findSpot(c.i, c.j, w, h, 30); g.net.edit('bld:' + k, { kind: k, i: s.i, j: s.j, ...(k === 'house' ? { owner: g.net.me } : {}) }); }, k);
let e = await etat(); console.log('jour 1', e); assert.equal(e.lettres.length, 0); assert.equal(e.attente, 2); assert.match(e.but, /Brindille/);
await batir('house'); await batir('mairie'); await p.waitForTimeout(1500);
e = await etat(); console.log('mairie', e); assert.match(e.but, /300 Poufs t'attendent/);
const demain = async (n) => { await p.evaluate((n) => { window.__game.persist(); localStorage.setItem('test-jours', n); }, n); await p.waitForTimeout(1000); await p.reload(); await pret(); for (let k = 0; k < 40 && (await etat()).lettres.length < n; k++) { await p.keyboard.press('Space'); await p.waitForTimeout(700); } await p.waitForTimeout(3000); return etat(); };
e = await demain(1); console.log('jour 2', e); assert.deepEqual(e.lettres, ['boutique:cadeau']); assert.match(e.but, /courrier/i);
e = await demain(2); console.log('jour 3', e); assert.deepEqual(e.lettres, ['mairie:ticket', 'boutique:cadeau']); assert.equal(e.attente, 0);
for (const k of [0, 1]) {
  await p.evaluate((k) => { const u = window.__game.ui; u.openPhoneApp('courrier'); u.lettreVue = k; u.openPhoneApp('courrier', 'x'); }, k); await p.waitForTimeout(800);
  if (process.env.IMG) await p.screenshot({ path: `${process.env.IMG}/lettre${k}.png` });
  await p.locator('.am-prendre').click({ force: true }); await p.waitForTimeout(300);
}
e = await p.evaluate(() => { const g = window.__game; g.ui.closeAll?.(); return { ticket: g.count('ticket'), cadeau: g.count('cadeau'), nonLues: g.amitie.nonLues() }; });
console.log('cadeaux pris', e); assert.deepEqual(e, { ticket: 1, cadeau: 1, nonLues: 0 });

// fin de l'installation : premier projet, puis billet, bouteille, petits boulots
const suite = await p.evaluate(() => {
  const g = window.__game, out = []; g.built = () => true; g.villagersIn = () => ['a', 'b', 'c']; g.shared.quest.parcelsGiven = true; const jobs = g.jobs; g.jobs = () => [];
  g.save.stamps = Object.fromEntries(['poisson', 'insecte', 'musee', 'amitie', 'batir', 'habitants', 'poufs', 'sac'].map((k) => [k, 4]));
  const but = () => out.push(g.nextGoal38().text);
  g.save.money = 1000; but(); g.save.money = 6000; but(); g.shared.upgrades.push('chemins'); but(); g.take('ticket', 1); g.bottlePos = g.pos; but(); g.bottlePos = null; g.jobs = () => [{ v: { name: 'Zoé' }, id: 'bois', n: 3, pay: 700, done: false }]; but(); g.jobs = () => []; but(); return out;
});
console.log(suite); ['Premier projet', 'permis de chemins', 'billet', 'bouteille', 'Zoé cherche', 'Musée'].forEach((m, i) => assert.match(suite[i], new RegExp(m)));
assert.deepEqual(err, []); await b.close(); console.log('premiers jours : tout est bon');
