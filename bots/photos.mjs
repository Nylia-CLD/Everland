#!/usr/bin/env node
/*
 * « Tournée photo » : prend toujours les mêmes captures de tout le jeu, pour la critique visuelle
 * (apparence, modèles, animations, interface, cohérence). Comme les vues sont toujours les mêmes,
 * on peut comparer deux versions du jeu image par image.
 *
 *   node photos.mjs --sortie rapports/<série>/visuel
 *   node photos.mjs --dossier-html /chemin/vers/les/html --sortie /tmp/visuel
 *
 * Ensuite : Claude regarde chaque image et écrit CRITIQUE_VISUELLE.md (voir LISEZMOI).
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url)); const RACINE = path.resolve(ICI, '..');
const argv = process.argv.slice(2); const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const DH = opt('dossier-html', '.');
const TEST = path.resolve(RACINE, DH, 'Petite Ile a Deux - TEST.html'), NEUVE = path.resolve(RACINE, DH, 'Petite Ile a Deux - jeu.html');
const OUT = path.resolve(ICI, opt('sortie', path.join('rapports', new Date().toISOString().slice(0, 10) + '-visuel')));
fs.mkdirSync(OUT, { recursive: true });
const BOT = fs.readFileSync(path.join(ICI, 'navigateur', 'bot.js'), 'utf8'), PROF = fs.readFileSync(path.join(ICI, 'navigateur', 'profils.js'), 'utf8');
const liste = [];
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const W = 1280, H = 720;

async function photo(p, nom, legende, attente = 1600) {
  await p.waitForTimeout(attente);
  await p.screenshot({ path: path.join(OUT, nom + '.jpg'), type: 'jpeg', quality: 82 });
  liste.push({ nom: nom + '.jpg', legende }); console.log('  📷 ' + nom + ' — ' + legende);
}
const ev = (p, f, a) => p.evaluate(f, a);
// --haute : qualité « haute » forcée (sans carte graphique, « auto » passe en « basse » et coupe les matières fines)
const HAUTE = process.argv.includes('--haute');
const qualite = async (ctx) => { if (HAUTE) await ctx.addInitScript(() => { try { const s = JSON.parse(localStorage.getItem('ile-reglages') || '{}'); localStorage.setItem('ile-reglages', JSON.stringify({ ...s, quality: 'haute', qualV2: true })); } catch {} setInterval(() => { if (window.__matiere) window.__matiere.value = 1; }, 500); }); };
const calme = (p) => ev(p, () => { const g = window.__game; for (let k = 0; k < 10; k++) g.ui.closeDialog?.(); g.ui.closeAll?.(); });

// ---------- 1. nouvelle partie : création du personnage, choix de l'île, premiers pas ----------
{
  const ctx = await browser.newContext({ viewport: { width: W, height: H } }); await qualite(ctx); const p = await ctx.newPage();
  await p.goto(pathToFileURL(NEUVE).href); await p.waitForSelector('.creator2', { timeout: 240000 });
  await photo(p, '01-creation-personnage', 'Écran de création du personnage', 1500);
  await p.fill('#nm', 'Lou'); await p.click('.c2-go'); await p.waitForTimeout(400);
  await photo(p, '02-creation-confirmation', 'Confirmation du personnage', 300);
  await p.click('.c2-confirm .yes'); await p.waitForSelector('.isle', { timeout: 60000 });
  await photo(p, '03-choix-ile', 'Choix de l\'île', 800);
  await (await p.$$('.isle'))[1].click(); await p.click('.go');
  await p.waitForFunction(() => window.__game?.started, null, { timeout: 240000 });
  await photo(p, '04-arrivee', 'Arrivée sur une île neuve (premier dialogue)', 3500);
  await calme(p); await photo(p, '05-ile-neuve', 'Île neuve, juste après le premier dialogue', 1500);
  await ctx.close();
}

// ---------- 2. île TEST ----------
const ctx = await browser.newContext({ viewport: { width: W, height: H } }); await qualite(ctx); const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(pathToFileURL(TEST).href);
await p.waitForFunction(() => window.__game?.started && window.__game.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 240000 });
await p.waitForTimeout(3000); await calme(p);
const place = async (x, z, yaw = 0, dist = 13, h = 7) => ev(p, ([x, z, yaw, dist, h]) => { const g = window.__game; g.pos.set(x, window.__hAt(x, z), z); g.player.root.position.copy(g.pos); g.camYaw = yaw; g.camDist = dist; g.camH = h; }, [x, z, yaw, dist, h]);
const start = await ev(p, () => ({ x: window.__game.pos.x, z: window.__game.pos.z }));
for (const [h, nom, leg] of [[11, '10-place-jour', 'La place, de jour'], [18.5, '11-place-crepuscule', 'La place au crépuscule'], [22, '12-place-nuit', 'La place, de nuit (lampes)']]) {
  await ev(p, (h) => { window.__forceHour = h; }, h); await place(start.x, start.z); await photo(p, nom, leg, 2200);
}
await ev(p, () => { window.__forceHour = 11; });
// vue de dessus
await p.keyboard.press('g'); await photo(p, '13-vue-dessus', 'Vue de dessus (G) avec le quadrillage', 1500); await p.keyboard.press('g');

// bâtiments : façade + 2 vues dedans
const bats = await ev(p, () => [...new Set(window.__game.island.buildings.map((b) => b.kind))]);
let n = 20;
for (const kind of bats) {
  const ok = await ev(p, (kind) => { const g = window.__game; const B = g.island.buildings.find((x) => x.kind === kind); if (!B) return false; g.pos.set(B.door.x + 1.2, window.__hAt(B.door.x + 1.2, B.door.z + 5), B.door.z + 5); g.player.root.position.copy(g.pos); g.camYaw = 0; g.camDist = 13; g.camH = 7; return true; }, kind);
  if (!ok) continue;
  await photo(p, `${n}-${kind}-facade`, `Façade : ${kind}`, 2400);
  await ev(p, (kind) => { const g = window.__game; g.enter(g.island.buildings.find((x) => x.kind === kind)); }, kind);
  await p.waitForTimeout(4500);
  const I = await ev(p, () => { const g = window.__game; return g.interior ? { w: g.interior.w, d: g.interior.d } : null; });
  if (I) {
    await photo(p, `${n}-${kind}-dedans-entree`, `Intérieur : ${kind}, vue depuis l'entrée`, 800);
    await ev(p, (I) => { const g = window.__game; g.pos.z -= I.d / 2 - 1.5; g.player.root.position.copy(g.pos); }, I);
    await photo(p, `${n}-${kind}-dedans-fond`, `Intérieur : ${kind}, au milieu de la pièce`, 1800);
    await ev(p, () => { const g = window.__game; g.exitInterior?.(); }); await p.waitForTimeout(3500);
  }
  n++;
}
await calme(p); await place(start.x, start.z);

// personnage de près, avec un outil
await ev(p, () => { const g = window.__game; if (g.save.tools.includes('axe')) g.setTool('axe'); g.camDist = 5; g.camH = 2.6; });
await photo(p, '40-personnage-proche', 'Le personnage de près, hache en main', 2000);
// V fait le tour des vues : normale → de haut (iso) → épaule (tps) → première personne (fps) → normale. On vise l'épaule, puis on revient à la vue normale.
for (let k = 0; k < 4 && (await p.evaluate(() => window.__game.camMode)) !== 'tps'; k++) { await p.keyboard.press('v'); await p.waitForTimeout(300); }
await photo(p, '41-camera-3e-personne', 'Caméra derrière l\'épaule (V)', 2000);
for (let k = 0; k < 4 && (await p.evaluate(() => window.__game.camMode)) !== 'bas'; k++) { await p.keyboard.press('v'); await p.waitForTimeout(300); }
await ev(p, () => { const g = window.__game; g.camDist = 13; g.camH = 7; });

// interface
await p.keyboard.press('i'); await photo(p, '50-sac', 'Le sac (I)', 1200); await calme(p);
await p.keyboard.press('t'); await photo(p, '51-telephone', 'Le téléphone (T)', 1200); await calme(p);
await p.keyboard.press('Tab'); await photo(p, '52-roue-outils', 'La roue des outils (Tab)', 1000); await calme(p);
await p.keyboard.press('f'); await photo(p, '53-menu', 'Le menu (F)', 1000); await calme(p);
// notifications de ramassage
await ev(p, () => { const g = window.__game; g.give('bois'); setTimeout(() => g.give('bois'), 300); setTimeout(() => g.give('pomme'), 600); setTimeout(() => g.give('pierre'), 900); });
await photo(p, '54-notifications-ramassage', 'Notifications de ramassage (bois ×2, pomme, pierre)', 1300);
// dialogue avec un personnage
await p.addScriptTag({ content: BOT }); await p.addScriptTag({ content: PROF });
await ev(p, () => { window.__bots.seed(5); window.__bots.finAt = performance.now() / 1000 + 120; });
await ev(p, async () => { const B = window.__bots, g = window.__game; const nn = g.npcs.find((x) => x.toy.root.visible && !/maire/.test(x.id)) ?? g.npcs[0]; if (!nn) return; await B.approach(nn.toy.root.position, 1.2); await B.act(); });
await photo(p, '55-dialogue', 'Un dialogue avec un habitant', 1500); await calme(p);
// pêche : capture pendant la jauge
const peche = ev(p, () => window.__bots.activites.pecher(0.3).catch(() => {}));
let photoJauge = false;
for (let k = 0; k < 120 && !photoJauge; k++) { await p.waitForTimeout(500); const st = await ev(p, () => window.__game.fishing?.state); if (st === 'fight') { await photo(p, '60-peche-jauge', 'Pêche : le mini-jeu à jauge', 400); photoJauge = true; } else if (st === 'wait' && k % 10 === 0 && !liste.some((l) => l.nom.startsWith('59'))) await photo(p, '59-peche-attente', 'Pêche : le bouchon dans l\'eau', 0); }
await peche;
// arbre secoué / coupé
await ev(p, async () => { const B = window.__bots, g = window.__game; const t = B.nearestThing('tree', (x) => x.data?.kind !== 'stump'); if (!t) return; B.tool('axe'); await B.approach(t.mesh.position, 1.05); await B.act(); });
await photo(p, '61-hache', 'Coup de hache sur un arbre (animation)', 350);
await photo(p, '62-hache-apres', 'Juste après le coup de hache', 900);
await ctx.close(); await browser.close();

const md = ['# Tournée photo', '', `Version testée : ${path.relative(RACINE, TEST)} · ${new Date().toLocaleString('fr-FR')}`, '', ...liste.map((l) => `## ${l.legende}\n![](${l.nom})\n`)];
fs.writeFileSync(path.join(OUT, 'PHOTOS.md'), md.join('\n'));
console.log(`${liste.length} photos dans ${OUT} · erreurs JS : ${errs.length ? errs.slice(0, 3).join(' | ') : 'aucune'}`);
