// Essai 10.5 : la partie n'est jamais perdue (ancienne sauvegarde, sauvegarde abîmée, fichier abîmé,
// import qui échoue à moitié, nouvelle version, navigateur plein). Une seule fenêtre, jeu TEST servi en local :
//   (cd /dossier/des/html && python3 -m http.server 8080) ; node bots/duo/sauvegarde.mjs
import { chromium } from 'playwright';
const U = 'http://127.0.0.1:8080/Petite%20Ile%20a%20Deux%20-%20TEST.html';
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const c = await b.newContext({ viewport: { width: 480, height: 320 }, acceptDownloads: true });
const p = await c.newPage();
let errs = 0; p.on('pageerror', (e) => { errs++; console.log('PAGEERR', e.message); });
const ok = (v, m) => console.log((v ? 'OK   ' : 'ECHEC') + ' ' + m);
const pret = async () => { await p.waitForFunction(() => window.__game?.started && window.__game.island.buildings.length > 3, null, { timeout: 240000, polling: 500 }); await p.waitForTimeout(2500); };
const charge = async () => { await p.goto(U); await pret(); };
// le jeu TEST range tout sous « TEST:… » et remplace getItem/setItem : on passe par les vraies fonctions qu'il garde
const ls = (k) => p.evaluate((k) => __ileRawGet.call(localStorage, k), k);
const sv = async () => JSON.parse(await ls('TEST:ile-save'));
const texte = (t, ms = 15000) => p.waitForFunction((t) => document.body.innerText.includes(t), t, { timeout: ms, polling: 300 }).then(() => true, () => false);
const fermer = () => p.evaluate(() => { for (let k = 0; k < 6; k++) __game.ui.closeDialog?.(); document.querySelectorAll('.rz-veil').forEach((x) => x.remove()); });
const ouvrirPartie = () => p.evaluate(() => __game.ui.openSettings('partie'));

// 0. départ propre
await p.goto('http://127.0.0.1:8080/'); await p.evaluate(() => localStorage.clear());
await charge(); await fermer();
await p.evaluate(() => { __game.save.money = 4321; __game.persist(); });
ok((await sv()).money === 4321, 'partie de départ enregistrée (4321 Poufs)');
ok(!(await ls('TEST:ile-secours-version')), 'pas de copie inutile au tout premier lancement');

// 1. nouvelle version du jeu : copie de secours avant qu'elle touche à la partie
await p.evaluate(() => __ileRawSet.call(localStorage, 'TEST:ile-version-jouee', 'une ancienne version'));
await charge(); await fermer();
const cv = JSON.parse(await ls('TEST:ile-secours-version') || 'null');
ok(cv && JSON.parse(cv.cles['ile-save']).money === 4321 && !cv.cles['ile-secours-version'], 'nouvelle version : copie de secours faite (4321 Poufs), sans copie emboîtée');
ok((await sv()).money === 4321, 'nouvelle version : la partie est intacte');

// 2. sauvegarde d'une ancienne version (sans numéro d'île ni v) : sac et Poufs gardés
await p.evaluate(() => { __game.net.wiped = true; const s = JSON.parse(__ileRawGet.call(localStorage, 'TEST:ile-save')); delete s.island; delete s.v; s.money = 7777; s.inv = [{ id: 'bois', n: 5 }]; __ileRawSet.call(localStorage, 'TEST:ile-save', JSON.stringify(s)); });
await charge(); await fermer();
{ const s = await sv(); ok(s.money === 7777 && s.inv.some((x) => x.id === 'bois'), `ancienne sauvegarde : ${s.money} Poufs et le bois gardés`); }

// 3. sauvegarde abîmée (coupure pendant l'écriture) : reprise depuis la copie, l'abîmée gardée à part
await p.evaluate(() => { __game.net.wiped = true; __ileRawSet.call(localStorage, 'TEST:ile-save', '{"name":"Testeuse","money":77'); });
await charge();
const vu = await texte('abîmée');
{ const s = await sv(); ok(vu && s.money === 4321 && s.name === 'Testeuse', `sauvegarde abîmée : message montré (${vu}) et personnage repris (${s.money} Poufs)`); }
ok((await ls('TEST:ile-save-abimee'))?.includes('"money":77'), 'la sauvegarde abîmée est gardée à part');
await fermer();

// 4. fichier abîmé ou étranger à l'import : rien ne change
await p.evaluate(() => { __game.save.money = 5000; __game.persist(); });
for (const [nom, contenu, attendu] of [['coupe.json', '{"format":"petite-ile-a-deux/partie","cles":{"ile-save":"{\\"na', 'illisible'], ['autre.json', '{"bonjour":1}', 'pas une partie'], ['vide.json', '{"format":"petite-ile-a-deux/partie","v":1,"cles":{}}', 'pas de personnage'], ['abime.json', '{"format":"petite-ile-a-deux/partie","v":1,"cles":{"ile-save":"{pas du json"}}', 'abîmée']]) {
  await ouvrirPartie();
  await p.setInputFiles('.pt-file', { name: nom, mimeType: 'application/json', buffer: Buffer.from(contenu) });
  const m = await texte(attendu, 6000); await fermer();
  ok(m && (await sv()).money === 5000, `fichier « ${nom} » refusé avec un message (« ${attendu} »), partie intacte`);
  await p.waitForTimeout(500);
}

// 5. export puis import qui échoue au milieu (navigateur plein) : la partie actuelle revient exactement
await ouvrirPartie();
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-export]')]);
const fichier = JSON.parse(await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8'));
ok(JSON.parse(fichier.cles['ile-save']).money === 5000 && Object.keys(fichier.cles).some((k) => k.startsWith('ile-edits-')), `export : ${dl.suggestedFilename()} (${Object.keys(fichier.cles).length} clés, île comprise)`);
await fermer();
const autre = JSON.parse(JSON.stringify(fichier)); { const s = JSON.parse(autre.cles['ile-save']); s.money = 999; autre.cles['ile-save'] = JSON.stringify(s); }
const avant = await p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('TEST:ile-') && !k.includes('secours') && !k.includes('version-jouee')) o[k] = __ileRawGet.call(localStorage, k); } return o; });
await p.evaluate(() => { let n = 0; const vrai = window.__ileRawSet; window.__ileRawSet = function (k, v) { if (++n === 4) { window.__ileRawSet = vrai; throw new DOMException('plein', 'QuotaExceededError'); } return vrai.call(this, k, v); }; });
await ouvrirPartie();
await p.setInputFiles('.pt-file', { name: 'ma-partie.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(autre)) });
await p.waitForSelector('.rz-veil .yes'); await p.click('.rz-veil .yes');
const echec = await texte('pas marché', 6000);
const apres = await p.evaluate((ks) => Object.fromEntries(ks.map((k) => [k, __ileRawGet.call(localStorage, k)])), Object.keys(avant));
const egal = Object.keys(avant).every((k) => avant[k] === apres[k]);
ok(echec && egal, `import coupé au milieu : message (${echec}), ${Object.keys(avant).length} clés de la partie remises à l'identique (${egal})`);
await p.evaluate(() => { __game.net.wiped = false; }); await fermer();

// 6. vrai import, puis retour à la copie « avant le dernier import »
await ouvrirPartie();
await p.setInputFiles('.pt-file', { name: 'ma-partie.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(autre)) });
await p.waitForSelector('.rz-veil .yes'); await Promise.all([p.waitForEvent('load', { timeout: 60000 }), p.click('.rz-veil .yes')]);
await pret(); await fermer();
ok((await sv()).money === 999, 'import : la partie du fichier est chargée (999 Poufs)');
await ouvrirPartie();
const titres = await p.$$eval('.pt-copie b', (l) => l.map((x) => x.textContent));
console.log('     copies proposées :', titres.join(' | '));
const i = titres.indexOf('Avant le dernier import');
await p.click(`[data-copie="${i}"]`); await p.waitForSelector('.rz-veil .yes');
await Promise.all([p.waitForEvent('load', { timeout: 60000 }), p.click('.rz-veil .yes')]);
await pret(); await fermer();
ok((await sv()).money === 5000, 'retour à la copie d\'avant l\'import : 5000 Poufs retrouvés');

// 7. navigateur plein pendant le jeu : les copies de secours sont libérées, sinon un message prévient
await p.evaluate(() => { const bloc = 'x'.repeat(256 * 1024); let n = 0; try { for (;;) { localStorage.setItem('__plein' + n++, bloc); } } catch { /* plein */ } });
await p.evaluate(() => { __game.save.money = 6060; __game.save.gros = 'y'.repeat(40000); __game.persist(); });
const enreg = (await sv()).money === 6060, alerte = await texte('navigateur est plein', 3000);
ok(enreg || alerte, `navigateur plein : ${enreg ? 'partie enregistrée après avoir libéré les copies de secours' : 'message affiché à la joueuse'}`);
await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.includes('__plein')) localStorage.removeItem(k); delete __game.save.gros; __game.persist(); });
ok(errs === 0, `aucune erreur JavaScript (${errs})`);
await b.close();
