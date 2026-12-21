#!/usr/bin/env node
/*
 * Lance des parties jouées par des bots, dans un navigateur sans fenêtre, puis écrit un rapport.
 *
 *   node lancer.mjs                         → 1 partie de chaque profil, 90 s chacune
 *   node lancer.mjs --parties 40 --duree 300 --paralleles 4
 *   node lancer.mjs --profils peche,bucheron --ile neuve
 *
 * Options :
 *   --parties N      nombre total de parties (réparties entre les profils)      [nb de profils]
 *   --duree S        durée de chaque partie en secondes (temps réel)              [90]
 *   --paralleles K   parties en même temps (≈ nombre de cœurs du processeur)     [3]
 *   --profils a,b    profils à lancer (voir PROFILS plus bas)                     [tous]
 *   --ile test|neuve|mix  île TEST décorée, île neuve créée de zéro, ou mélange  [mix]
 *   --dossier-html d dossier des 2 HTML (par défaut la racine du dépôt) ; ou --html-test f / --html-neuve f
 *   --graine N       graine de départ (même graine = mêmes choix des bots)        [1]
 *   --captures 0|1   prendre des captures d'écran des bugs                        [1]
 *   --sortie dossier dossier du rapport                                           [rapports/<date>]
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ecrireRapport } from './rapport.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const RACINE = path.resolve(ICI, '..');

import { PROFILS } from './profils-liste.mjs';

// ---------- options ----------
const argv = process.argv.slice(2); const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const profils = (opt('profils', Object.keys(PROFILS).join(','))).split(',').map((s) => s.trim()).filter(Boolean);
for (const p of profils) if (!PROFILS[p]) { console.error('Profil inconnu : ' + p + '. Profils : ' + Object.keys(PROFILS).join(', ')); process.exit(1); }
const nb = +opt('parties', profils.length);
const duree = +opt('duree', 90);
const paralleles = +opt('paralleles', Math.max(1, Math.min(6, os.cpus().length - 1)));
const ileOpt = opt('ile', 'mix');
const graine0 = +opt('graine', 1);
const captures = opt('captures', '1') !== '0';
const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 16);
const sortie = path.resolve(ICI, opt('sortie', path.join('rapports', stamp)));
const HTML = {
  // --dossier-html : dossier qui contient les 2 HTML (ex. une version construite ailleurs) ; sinon --html-test / --html-neuve un par un
  test: path.resolve(RACINE, opt('html-test', path.join(opt('dossier-html', '.'), 'Petite Ile a Deux - TEST.html'))),
  neuve: path.resolve(RACINE, opt('html-neuve', path.join(opt('dossier-html', '.'), 'Petite Ile a Deux - jeu.html'))),
};
for (const f of Object.values(HTML)) if (!fs.existsSync(f)) { console.error('HTML introuvable : ' + f); process.exit(1); }
fs.mkdirSync(path.join(sortie, 'parties'), { recursive: true });
fs.mkdirSync(path.join(sortie, 'captures'), { recursive: true });

// ---------- plan des parties ----------
const plan = [];
for (let k = 0; k < nb; k++) {
  const profil = profils[k % profils.length]; const graine = graine0 + k * 7919;
  let ile = ileOpt === 'mix' ? PROFILS[profil].ile : ileOpt;
  if (ile === 'mix') ile = (graine % 3 === 0) ? 'neuve' : 'test';
  if (profil === 'banal') ile = 'neuve';   // une partie banale commence toujours de zéro
  plan.push({ n: k + 1, profil, graine, ile, duree: Math.round(duree * (PROFILS[profil].dureeX ?? 1)) });
}
console.log(`🤖 ${nb} parties · ${duree} s chacune · ${paralleles} en parallèle · profils : ${profils.join(', ')}`);
console.log(`   durée estimée ≈ ${Math.ceil((nb / paralleles) * (duree + 25) / 60)} min · rapport : ${path.relative(process.cwd(), sortie)}`);

const BOT = fs.readFileSync(path.join(ICI, 'navigateur', 'bot.js'), 'utf8');
const PROF = fs.readFileSync(path.join(ICI, 'navigateur', 'profils.js'), 'utf8');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });

async function demarrer(page, r) {
  await page.goto(pathToFileURL(HTML[r.ile]).href);
  if (r.ile === 'test') {
    // l'île TEST se construit quelques secondes après le démarrage : on attend le musée
    await page.waitForFunction(() => window.__game?.started && window.__game.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 240000 });
  }
  else {
    await page.waitForSelector('.creator2', { timeout: 240000 });
    // création du personnage : un nom et une île au hasard (selon la graine)
    const noms = ['Lou', 'Noé', 'Mila', 'Sacha', 'Inès', 'Tom', 'Zoé', 'Nils'];
    await page.fill('#nm', noms[r.graine % noms.length]);
    // varier un peu l'apparence en cliquant sur des pastilles du créateur
    const pastilles = await page.$$('.creator2 button:not(.c2-go), .creator2 .sw, .creator2 [data-v]');
    for (let k = 0; k < Math.min(6, pastilles.length); k++) { const el = pastilles[(r.graine * (k + 3)) % pastilles.length]; await el.click({ timeout: 1000 }).catch(() => {}); }
    await page.click('.c2-go'); await page.click('.c2-confirm .yes');
    await page.waitForSelector('.isle', { timeout: 60000 }); await page.waitForTimeout(400);
    const iles = await page.$$('.isle'); r.choixIle = r.graine % Math.max(1, iles.length);
    await iles[r.choixIle].click(); await page.click('.go');
    await page.waitForFunction(() => window.__game?.started, null, { timeout: 240000 });
  }
  await page.waitForTimeout(2500);
  await page.addScriptTag({ content: BOT });
  await page.addScriptTag({ content: PROF });
  await page.evaluate(({ graine, profil, duree }) => {
    const g = window.__game, B = window.__bots;
    // pas d'image dessinée pendant la partie : beaucoup plus rapide (le jeu tourne quand même normalement)
    B.render = g.renderer.render.bind(g.renderer); g.renderer.render = () => {};
    if (g.post?.render) { B.postRender = g.post.render.bind(g.post); g.post.render = () => {}; }
    B.seed(graine); B.log.profil = profil; B.finAt = performance.now() / 1000 + duree;
    for (let k = 0; k < 8; k++) g.ui.closeDialog?.();
  }, { graine: r.graine, profil: r.profil, duree: r.duree });
}

async function capture(page, f, file) {
  if (!f.pos || f.pos.lieu !== 'île') return null;
  await page.evaluate(({ x, z }) => {
    const g = window.__game, B = window.__bots; B.expectTeleport = true;
    for (let k = 0; k < 8; k++) g.ui.closeDialog?.(); g.ui.closeAll?.();
    g.pos.set(x, window.__hAt(x, z), z + 0.01); g.player.root.position.copy(g.pos);
    g.renderer.render = B.render; if (B.postRender) g.post.render = B.postRender;
  }, f.pos);
  await page.waitForTimeout(900);
  await page.screenshot({ path: file, type: 'jpeg', quality: 70 });
  await page.evaluate(() => { const g = window.__game; g.renderer.render = () => {}; if (g.post?.render) g.post.render = () => {}; });
  return path.basename(file);
}

async function jouer(r) {
  const t0 = Date.now(); const ctx = await browser.newContext({ viewport: { width: 1000, height: 600 } });
  const page = await ctx.newPage(); const erreurs = [];
  page.on('pageerror', (e) => erreurs.push('PAGE ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]?.trim()));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text().slice(0, 300)); });
  page.on('crash', () => erreurs.push('CRASH : la page du jeu a planté'));
  let res = { ...r, erreurs, ok: false };
  try {
    await demarrer(page, r);
    const n0 = await page.evaluate(() => window.__bots.scanIle());
    const jeu = page.evaluate((p) => window.__bots.profils[p]().then(() => 'fini', (e) => 'ERREUR BOT ' + e.message), r.profil);
    const fin = await Promise.race([jeu, new Promise((ok) => setTimeout(() => ok('temps dépassé'), (r.duree + 90) * 1000))]);
    await page.evaluate(() => { window.__bots.arret = true; window.__bots.stop(); });
    await page.evaluate(() => window.__bots.scanIle()).catch(() => {});
    res = { ...res, ...(await page.evaluate(() => window.__bots.rapport())), issue: fin, objetsScannes: n0, ok: true };
    if (captures) {
      const graves = [...Object.values(res.findings).filter((f) => f.gravite === 'bloquant' || f.gravite === 'bug').slice(0, 3), ...Object.values(res.findings).filter((f) => f.gravite === 'gene' && /collision|camera|placement/.test(f.type)).slice(0, 2)];
      for (const [k, f] of graves.entries()) f.capture = await capture(page, f, path.join(sortie, 'captures', `p${r.n}-${r.profil}-${k + 1}.jpg`)).catch(() => null);
    }
  } catch (e) { res.issue = 'ERREUR ' + e.message.split('\n')[0]; }
  res.dureeReelle = Math.round((Date.now() - t0) / 1000);
  fs.writeFileSync(path.join(sortie, 'parties', `partie-${String(r.n).padStart(4, '0')}-${r.profil}.json`), JSON.stringify(res, null, 1));
  const nbF = Object.keys(res.findings ?? {}).length;
  console.log(`  #${r.n} ${r.profil.padEnd(10)} île ${r.ile.padEnd(5)} → ${res.issue} · ${nbF} problèmes · ${erreurs.length} erreurs JS · ${res.dureeReelle}s`);
  await ctx.close().catch(() => {});
  return res;
}

// ---------- file d'attente ----------
const resultats = []; let next = 0;
await Promise.all(Array.from({ length: paralleles }, async () => { while (next < plan.length) { const r = plan[next++]; resultats.push(await jouer(r)); } }));
await browser.close();
const fichier = ecrireRapport(resultats, sortie, { duree, profils, PROFILS });
console.log('📄 Rapport : ' + path.relative(process.cwd(), fichier));
