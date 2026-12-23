#!/usr/bin/env node
/**
 * EXAMEN « comme un vrai joueur » : le jeu est AFFICHÉ (pas de dessin coupé), on joue au vrai clavier
 * et à la vraie souris, et on regarde ce que la créatrice voit :
 *   1. dialogues : chaque habitant, chaque réponse, en avançant vite (Espace répété), Échap / T / I pendant
 *      un dialogue, en marchant, outil en main, de nuit → plantages, dialogues qui ne se ferment pas, gels
 *   2. tailles : fruits dans l'arbre puis au sol, tous les objets comparés entre eux et au personnage
 *   3. outils en main : taille, main qui ne touche pas l'outil, outil dans la tête + photos de près
 *   4. intérieurs : objets coupés par la caméra quand on va au fond de la pièce (haut de l'écran)
 *   5. caméra : tour complet à la souris près des bâtiments et des arbres (sauts, caméra collée)
 * Usage : node examen.mjs [--html "../Petite Ile a Deux - TEST.html"] [--neuve "../Petite Ile a Deux - jeu.html"]
 *                         [--sortie rapports/<date>-examen] [--seulement dialogues,tailles,outils,interieurs,camera,neuve] [--tours 3]
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const k = process.argv.indexOf('--' + n); return k > 0 ? process.argv[k + 1] : d; };
const HTML = path.resolve(arg('html', path.join(ICI, '..', 'Petite Ile a Deux - TEST.html')));
const NEUVE = path.resolve(arg('neuve', path.join(ICI, '..', 'Petite Ile a Deux - jeu.html')));
const SORTIE = path.resolve(arg('sortie', path.join(ICI, 'rapports', new Date().toISOString().slice(0, 10) + '-examen')));
const LIEUX = arg('lieux', '') ? arg('lieux').split(',') : null;   // ex. --lieux aeroport,mairie
const TOURS = Math.max(1, +arg('tours', '3'));   // tours de caméra par lieu (médiane)
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const SEUL = arg('seulement', 'dialogues,tailles,outils,matieres,interieurs,camera,neuve').split(',');
fs.mkdirSync(path.join(SORTIE, 'photos'), { recursive: true });
const EXAM = fs.readFileSync(path.join(ICI, 'navigateur', 'examen.js'), 'utf8');

const F = []; // constats
const constat = (examen, gravite, titre, details = {}, photo = null) => { F.push({ examen, gravite, titre, details, photo }); console.log(`  [${gravite}] ${titre}`); };
const mesures = {};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
let erreurs = [];
async function ouvrir(html, neuve = false) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const page = await ctx.newPage(); erreurs = [];
  page.on('pageerror', (e) => erreurs.push({ t: Date.now(), m: e.message, pile: (e.stack || '').split('\n').slice(1, 3).join(' ').slice(0, 200) }));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push({ t: Date.now(), m: 'console : ' + m.text().slice(0, 250) }); });
  page.on('crash', () => erreurs.push({ t: Date.now(), m: 'CRASH : la page du jeu a planté' }));
  await page.goto(pathToFileURL(html).href);
  if (!neuve) await page.waitForFunction(() => window.__game?.started && window.__game.island?.buildings?.some((b) => b.kind === 'musee'), null, { timeout: 240000 });
  return { ctx, page };
}
const photo = async (page, nom) => { const f = path.join(SORTIE, 'photos', nom + '.jpg'); await page.screenshot({ path: f, type: 'jpeg', quality: 72 }); return 'photos/' + nom + '.jpg'; };
const injecter = async (page) => { await page.addScriptTag({ content: EXAM }); if (!(await page.evaluate(() => !!window.__exam))) throw new Error('examen.js n\'a pas pu démarrer dans la page : ' + (erreurs.at(-1)?.m ?? '?')); };
const etat = (page) => page.evaluate(() => window.__exam.etat());
const nouvellesErreurs = (depuis) => erreurs.filter((e) => e.t >= depuis);

// ======================================================================
// 1. DIALOGUES au vrai clavier
// ======================================================================
/** avance un dialogue jusqu'au bout comme un joueur ; renvoie ce qui s'est passé */
async function finirDialogue(page, { choix = 0, vite = false, max = 40 } = {}) {
  let n = 0, pareil = 0, dernier = '', premierChoix = true;
  while (n++ < max) {
    const s = await etat(page);
    if (!s.dialogue) return { ferme: true, n };
    const sig = s.texte + '|' + s.choix.join('/');
    pareil = sig === dernier ? pareil + 1 : 0; dernier = sig;
    if (pareil >= 8) return { ferme: false, bloque: true, s };
    if (s.choix.length) {
      const k = premierChoix ? Math.min(choix, s.choix.length - 1) : s.choix.findIndex((l) => /plus tard|au revoir|non merci|rien|pas maintenant|laisser|rester/i.test(l));
      premierChoix = false;
      // au clavier : flèche bas k fois puis Entrée (comme un joueur au clavier)
      for (let i = 0; i < Math.max(0, k); i++) { await page.keyboard.press('ArrowDown'); await wait(60); }
      await page.keyboard.press('Enter');
    } else await page.keyboard.press(' ');
    await wait(vite ? 70 : 420);
  }
  const s = await etat(page); return { ferme: !s.dialogue, n, bloque: s.dialogue, s };
}
async function versPnj(page, i) {
  return page.evaluate((i) => {
    const g = window.__game, n = g.npcs[i]; if (!n?.toy?.root?.visible && !n?.toy) return null;
    const q = n.toy.root.position; const X = window.__exam;
    if (Math.abs(q.x - 3000) < 200 !== !!g.interior) return null; // pas dans le même lieu
    X.place(q.x + 1.15, q.z + 0.3); g.player.root.rotation.y = Math.atan2(q.x - g.pos.x, q.z - g.pos.z); g.facing = g.player.root.rotation.y;
    return n.name;
  }, i);
}
async function examenDialogues(page, lieu) {
  const pnj = await page.evaluate(() => window.__game.npcs.map((n, i) => ({ i, nom: n.name, id: n.id })));
  mesures['habitants (' + lieu + ')'] = pnj.length;
  const scen = [
    ['normal', async (k) => finirDialogue(page, { choix: k })],
    ['avance vite (Espace répété)', async (k) => finirDialogue(page, { choix: k, vite: true })],
    ['Échap au milieu', async (k) => { await page.keyboard.press('Escape'); await wait(300); await page.keyboard.press('e'); await wait(300); return finirDialogue(page, { choix: k }); }],
    ['téléphone (T) au milieu', async (k) => { await page.keyboard.press('t'); await wait(400); await page.keyboard.press('t'); await wait(300); return finirDialogue(page, { choix: k }); }],
    ['sac (I) au milieu', async (k) => { await page.keyboard.press('i'); await wait(400); await page.keyboard.press('Escape'); await wait(300); return finirDialogue(page, { choix: k }); }],
  ];
  let nbDial = 0;
  for (const p of pnj) {
    for (let k = 0; k < 6; k++) {
      for (const [nomS, f] of (k === 0 ? scen : scen.slice(0, 2))) {
        await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 8; i++) g.ui.closeDialog?.(); g.ui.closeAll?.(); });
        const nom = await versPnj(page, p.i); if (!nom) break;
        await wait(250); const t0 = Date.now(); const f0 = (await etat(page)).frames;
        await page.keyboard.press('e'); await wait(500);
        const s0 = await etat(page);
        if (!s0.dialogue) { if (k === 0 && nomS === 'normal') mesures['habitants muets (Action ne lance pas de dialogue)'] = [...(mesures['habitants muets (Action ne lance pas de dialogue)'] ?? []), nom]; break; }
        if (k >= Math.max(1, s0.choix.length)) break;
        nbDial++;
        const r = await f(k);
        await wait(300);
        const s1 = await etat(page); const errs = nouvellesErreurs(t0);
        const ctx = `${nom}, réponse « ${s0.choix[k] ?? '—'} », ${nomS}`;
        if (errs.length) constat('dialogues', 'bloquant', `Erreur du jeu en parlant (${lieu}) : ${errs[0].m.slice(0, 120)}`, { où: ctx, pile: errs[0].pile }, await photo(page, `dial-err-${nbDial}`));
        if (r.bloque) constat('dialogues', 'bloquant', `Dialogue qui ne se ferme plus (${lieu})`, { où: ctx, texte: r.s?.texte }, await photo(page, `dial-bloque-${nbDial}`));
        if (s1.frames === f0) constat('dialogues', 'bloquant', `Le jeu ne tourne plus après un dialogue (${lieu})`, { où: ctx });
        if (s1.souci.length) constat('dialogues', 'bug', `Le jeu affiche « ${s1.souci[0].slice(0, 100)} »`, { où: ctx });
        if (!s1.dialogue && s1.bloque && !s1.panneau) constat('dialogues', 'bloquant', `Écran bloqué après un dialogue (plus rien ne répond, ${lieu})`, { où: ctx }, await photo(page, `dial-ecran-${nbDial}`));
      }
    }
  }
  // en marchant, outil en main, de nuit (1er habitant non-personnel qu'on trouve)
  for (const [nomS, prep, fin] of [
    ['en marchant', async () => { await page.keyboard.down('ArrowUp'); }, async () => { await page.keyboard.up('ArrowUp'); }],
    ['hache en main', async () => { await page.evaluate(() => window.__game.setTool?.('axe')); }, async () => { await page.evaluate(() => window.__game.setTool?.('none')); }],
    ['canne en main', async () => { await page.evaluate(() => window.__game.setTool?.('rod')); }, async () => { await page.evaluate(() => window.__game.setTool?.('none')); }],
    ['de nuit', async () => { await page.evaluate(() => { window.__forceHour = 23; }); }, async () => { await page.evaluate(() => { delete window.__forceHour; }); }],
  ]) {
    for (const p of pnj.slice(0, 8)) {
      await page.evaluate(() => { const g = window.__game; for (let i = 0; i < 8; i++) g.ui.closeDialog?.(); });
      if (!(await versPnj(page, p.i))) continue;
      const t0 = Date.now(); await prep(); await wait(200); await page.keyboard.press('e'); await wait(400); await fin();
      const r = await finirDialogue(page, { choix: 1 }); const errs = nouvellesErreurs(t0); nbDial++;
      if (errs.length) constat('dialogues', 'bloquant', `Erreur du jeu en parlant ${nomS} (${lieu}) : ${errs[0].m.slice(0, 120)}`, { où: p.nom, pile: errs[0].pile }, await photo(page, `dial-err-${nbDial}`));
      if (r.bloque) constat('dialogues', 'bloquant', `Dialogue qui ne se ferme plus ${nomS} (${lieu})`, { où: p.nom });
    }
  }
  mesures['dialogues joués (' + lieu + ')'] = nbDial;
}

// ======================================================================
// 2. TAILLES
// ======================================================================
async function examenTailles(page) {
  const H = await page.evaluate(() => window.__exam.tailleJoueur()); mesures['taille du personnage (m)'] = H;
  const arbres = await page.evaluate(() => window.__exam.arbresFruits());
  const lignes = [];
  for (const [fruit, a] of Object.entries(arbres)) {
    await page.evaluate(() => window.__exam.viderSol());
    const avant = await page.evaluate((c) => window.__exam.mesureArbre(c), a.cle);
    await page.evaluate((c) => window.__exam.secouer(c), a.cle);
    // on attend que les fruits aient fini de tomber (le jeu va moins vite sans carte graphique)
    let sol = []; for (let k = 0; k < 60; k++) { await wait(1000); if (k > 1 && !(await page.evaluate(() => window.__exam.chutesEnCours()))) break; }
    sol = await page.evaluate((f) => window.__exam.mesureSol(f), fruit);
    // photo : arbre, fruits par terre et personnage pour l'échelle
    await page.evaluate(({ x, z }) => { const X = window.__exam, h = window.__hAt(x, z); X.camPhoto(x + 0.6, h + 1.5, z + 5.2, x, h + 0.55, z + 1.2); }, a);
    await wait(500); const ph = await photo(page, 'taille-' + fruit); await page.evaluate(() => window.__exam.camJeu());
    const tSol = sol.length ? sol.map((s) => s.taille).sort((p, q) => p - q)[Math.floor(sol.length / 2)] : 0;
    lignes.push({ fruit, dansArbre: avant.dansArbre, auSol: tSol, nbSol: sol.length, rapportPerso: Math.round((tSol / H) * 100) / 100, ph });
    if (!sol.length) constat('tailles', 'bug', `Secouer le ${fruit} ne fait rien tomber`, {}, ph);
    else {
      if (avant.dansArbre && (tSol / avant.dansArbre < 0.65 || tSol / avant.dansArbre > 1.6)) constat('tailles', 'bug', `${fruit} : pas la même taille dans l'arbre (${avant.dansArbre} m) et au sol (${tSol} m)`, {}, ph);
      for (const s of sol) { if (s.bas > 0.12) { constat('tailles', 'gene', `${fruit} posé au sol mais qui flotte (${s.bas} m)`, {}, ph); break; } if (s.haut < 0.03) { constat('tailles', 'gene', `${fruit} enfoncé dans le sol`, {}, ph); break; } }
    }
  }
  mesures['fruits : arbre / sol'] = lignes;
  const moy = lignes.filter((l) => l.auSol).map((l) => l.auSol); const m = moy.sort((a, b) => a - b)[Math.floor(moy.length / 2)] ?? 0;
  for (const l of lignes) if (l.auSol && m && l.auSol < m * 0.6) constat('tailles', 'bug', `${l.fruit} minuscule au sol : ${l.auSol} m alors que les autres fruits font ~${m} m (${Math.round((l.auSol / H) * 100)} % de la taille du personnage)`, {}, l.ph);
  for (const l of lignes) if (l.auSol && m && l.auSol > m * 1.7) constat('tailles', 'gene', `${l.fruit} énorme au sol : ${l.auSol} m alors que les autres fruits font ~${m} m`, {}, l.ph);
  // tous les objets, par famille
  const objs = await page.evaluate(() => window.__exam.tousLesObjets());
  for (const o of objs.filter((o) => o.erreur)) constat('tailles', 'bug', `Le modèle de « ${o.nom ?? o.id} » plante : ${o.erreur.slice(0, 80)}`);
  const fam = {}; for (const o of objs.filter((o) => !o.erreur)) (fam[o.kind] ??= []).push(o);
  const tab = [];
  for (const [k, L] of Object.entries(fam)) {
    const med = [...L].map((o) => o.taille).sort((a, b) => a - b)[Math.floor(L.length / 2)];
    for (const o of L) {
      const r = o.taille / med; tab.push({ ...o, famille: k, mediane: med, rapport: Math.round(r * 100) / 100 });
      if (L.length >= 4 && r < 0.45 && k !== 'furniture') constat('tailles', 'gene', `« ${o.nom} » (${k}) beaucoup plus petit que les autres de sa famille : ${o.taille} m contre ~${med} m`);
      if (L.length >= 4 && r > 2.3 && k !== 'furniture') constat('tailles', 'gene', `« ${o.nom} » (${k}) beaucoup plus gros que les autres de sa famille : ${o.taille} m contre ~${med} m`);
      if (o.taille < 0.06) constat('tailles', 'gene', `« ${o.nom} » presque invisible par terre (${o.taille} m)`);
    }
  }
  // vrai test de chute, 24 objets à la fois
  const ids = objs.filter((o) => !o.erreur && o.kind !== 'furniture' && o.kind !== 'plan').map((o) => o.id);
  const sol = {};
  for (let k = 0; k < ids.length; k += 24) {
    await page.evaluate((L) => window.__exam.lacher(L), ids.slice(k, k + 24));
    let m = []; for (let q = 0; q < 90; q++) { await wait(1000); if (q > 1 && !(await page.evaluate(() => window.__exam.chutesEnCours()))) break; }
    m = await page.evaluate(() => window.__exam.mesureLaches());  // seulement les objets dont la chute est finie (d.t >= 1)
    for (const d of m) sol[d.id] = d;
    if (k === 0) await photo(page, 'chute-objets-1');
  }
  const nom = Object.fromEntries(objs.map((o) => [o.id, o.nom]));
  const flotte = Object.values(sol).filter((d) => d.bas > 0.08), enfonce = Object.values(sol).filter((d) => d.haut < Math.max(0.03, d.taille * 0.35) && d.bas < -0.02);
  if (flotte.length) constat('tailles', 'bug', `${flotte.length} objet(s) qui flottent après être tombés par terre`, { objets: flotte.slice(0, 25).map((d) => `${nom[d.id]} (${d.bas} m)`) });
  if (enfonce.length) constat('tailles', 'gene', `${enfonce.length} objet(s) à moitié enfoncés dans le sol après être tombés`, { objets: enfonce.slice(0, 25).map((d) => `${nom[d.id]} (dépasse de ${d.haut} m sur ${d.taille} m)`) });
  for (const t of tab) if (sol[t.id]) Object.assign(t, { sol: sol[t.id] });
  mesures['objets lâchés par terre'] = Object.keys(sol).length;
  fs.writeFileSync(path.join(SORTIE, 'tailles-objets.json'), JSON.stringify(tab, null, 1));
  mesures['objets mesurés'] = tab.length;
}

// ======================================================================
// 3. OUTILS EN MAIN
// ======================================================================
async function examenOutils(page) {
  const outils = await page.evaluate(() => window.__exam.outils());
  const L = [];
  await page.evaluate(() => { const g = window.__game, X = window.__exam; const w = X.zoneLibre(); if (w) X.place(w.x, w.z, 0); else X.place(g.pos.x, g.pos.z, 0); });
  for (const t of outils) {
    const m = await page.evaluate((t) => window.__exam.mesureOutil(t), t); L.push(m);
    if (m.main > 0.12) constat('outils', 'bug', `${t} : la main ne tient pas l'outil (${m.main} m entre la main et l'outil)`);
    if (m.dansTete > 0.03) constat('outils', 'bug', `${t} : l'outil traverse la tête (${Math.round(m.dansTete * 100)} % de l'outil est dans la tête)`, {}, 'photos/outil-' + t + '-face.jpg');
    if (m.devantVisage > 0.05) constat('outils', 'bug', `${t} : l'outil est tenu devant le visage (${Math.round(m.devantVisage * 100)} % de l'outil cache la figure)`, {}, 'photos/outil-' + t + '-face.jpg');
    if (m.rapport < 0.25) constat('outils', 'gene', `${t} : outil minuscule par rapport au personnage (${Math.round(m.rapport * 100)} % de sa taille)`);
    if (m.bas < -0.02) constat('outils', 'gene', `${t} : l'outil passe sous les pieds / dans le sol (${m.bas} m)`);
    // photos de près : de face (3/4) et de côté, puis pendant le geste
    await page.evaluate(() => { const g = window.__game, p = g.pos, X = window.__exam; X.camPhoto(p.x + 1.3, p.y + 1.3, p.z + 2.0, p.x, p.y + 0.6, p.z); });
    await wait(350); m.photoFace = await photo(page, 'outil-' + t + '-face');
    await page.evaluate(() => { const g = window.__game, p = g.pos, X = window.__exam; X.camPhoto(p.x + 2.3, p.y + 1.0, p.z - 0.2, p.x, p.y + 0.6, p.z); });
    await wait(300); m.photoCote = await photo(page, 'outil-' + t + '-cote');
    await page.evaluate(() => window.__exam.camJeu());
    await page.keyboard.press('e'); await wait(260);
    await page.evaluate(() => { const g = window.__game, p = g.pos, X = window.__exam; X.camPhoto(p.x + 1.6, p.y + 1.2, p.z + 1.8, p.x, p.y + 0.6, p.z); });
    await wait(120); m.photoGeste = await photo(page, 'outil-' + t + '-geste');
    await page.evaluate(() => { window.__exam.camJeu(); const g = window.__game; for (let i = 0; i < 6; i++) g.ui.closeDialog?.(); });
    await wait(900);
  }
  await page.evaluate(() => window.__game.setTool?.('none'));
  mesures['outils en main'] = L;
}


// ======================================================================
// 4 bis. MATIÈRES : chaque outil sur chaque matière (grille REGLES_COSY)
// ======================================================================
async function examenMatieres(page) {
  const cibles = await page.evaluate(() => window.__exam.cibles());
  const outils = ['none', ...(await page.evaluate(() => window.__exam.outils())).filter((t) => !/ladder|pole/.test(t))];
  mesures['matières trouvées'] = cibles.map((c) => c.matiere);
  const grille = {};
  for (const t of outils) for (const c of cibles) {
    await page.evaluate(({ c, t }) => window.__exam.viser(c, t), { c, t }); await wait(500);
    // le jeu va lentement sans carte graphique : on attend que le geste précédent soit fini
    await page.waitForFunction(() => !window.__game.busy && !window.__game.moveAnim , null, { timeout: 10000 }).catch(() => {});
    await page.evaluate(() => window.__exam.debutEv()); await page.keyboard.press('e'); await wait(2500);
    const e = await page.evaluate(() => window.__exam.finEv());
    if (e.dialogue) await finirDialogue(page, { choix: 99 });
    const k = `${t} → ${c.matiere}`; grille[k] = e;
    const sonore = e.sons.length || e.audio > 0;
    const rien = !sonore && !e.gestes.length && !e.messages.length && !e.effets && !e.tombes && !e.change && !e.dialogue;
    if (rien) constat('matieres', 'gene', `Outil « ${t === 'none' ? 'mains nues' : t} » sur ${c.matiere} : aucune réaction (ni geste, ni son, ni effet, ni message)`);
    else if (!sonore && e.gestes.length) constat('matieres', 'gene', `Outil « ${t === 'none' ? 'mains nues' : t} » sur ${c.matiere} : geste ou effet mais aucun son`);
  }
  // matières qui réagissent pareil (ex. pelle : sable = herbe)
  for (const t of outils) {
    const sig = (m) => { const e = grille[`${t} → ${m}`]; return e ? JSON.stringify([e.sons.sort(), e.gestes.sort(), e.messages, e.effets > 0]) : null; };
    for (const [a, b] of [['herbe', 'sable'], ['herbe', 'chemin posé'], ['arbre', 'caillou'], ['mur de bâtiment', 'caillou']]) {
      const sa = sig(a), sb = sig(b); if (sa && sb && sa === sb && sa !== JSON.stringify([[], [], [], false])) constat('matieres', 'gene', `Outil « ${t === 'none' ? 'mains nues' : t} » : ${b} réagit exactement comme ${a} (même son, même geste, même effet)`);
    }
  }
  mesures['matières (son / geste / message)'] = Object.fromEntries(Object.entries(grille).map(([k, e]) => [k, `sons ${e.sons.join(',') || '—'} (${e.audio} sons joués) · geste ${e.gestes.join(',') || '—'} · effets ${e.effets} · tombés ${e.tombes} · ${e.messages[0] ?? ''}`]));
}

// ======================================================================
// 4. INTÉRIEURS : objets coupés par la caméra
// ======================================================================
async function examenInterieurs(page) {
  const bats = await page.evaluate(() => window.__exam.batimentsAvecInterieur());
  const vus = new Set(); const res = []; const vides = []; const videPhoto = {};
  for (const b of bats) {
    if (vus.has(b.kind) && b.kind === 'house' && [...vus].filter((k) => k === 'house').length) continue; vus.add(b.kind);
    await page.evaluate((k) => window.__exam.entrer(k), b.k);
    try { await page.waitForFunction(() => window.__game.interior && !window.__game.entering, null, { timeout: 8000 }); } catch { constat('interieurs', 'bug', `Impossible d'entrer dans « ${b.kind} »`); continue; }
    await wait(1200);
    const P = await page.evaluate(() => window.__exam.piece());
    // on marche au vrai clavier vers le fond de la pièce (haut de l'écran), puis on regarde
    const points = [['fond', 0, -1], ['fond gauche', -1, -1], ['fond droite', 1, -1], ['milieu', 0, 0], ['devant', 0, 1]];
    let pire = null;
    for (const [nomP, sx, sz] of points) {
      await page.evaluate(({ sx, sz, P }) => { const X = window.__exam; X.place(P.ox + sx * (P.w / 2 - 1.3), P.oz + sz * (P.d / 2 - 1.4)); }, { sx, sz, P });
      await page.keyboard.down(sz < 0 ? 'ArrowUp' : 'ArrowDown'); await wait(500); await page.keyboard.up(sz < 0 ? 'ArrowUp' : 'ArrowDown'); await wait(1300);
      const c = await page.evaluate(() => window.__exam.coupes());
      const px = await page.evaluate((b) => window.__exam.analyse(b), (await page.screenshot({ type: 'png' })).toString('base64'));
      if (px && px.sombre > 18) { vides.push({ b: b.kind, nomP, px }); if (!videPhoto[b.kind]) videPhoto[b.kind] = { nomP, px, ph: await photo(page, `vide-${b.kind}-${nomP.replace(/ /g, '-')}`) }; }
      res.push({ batiment: P?.kind ?? b.kind, point: nomP, ...c, nb: c.objets.length });
      if (c.objets.length && (!pire || c.objets.length > pire.c.objets.length)) pire = { c, nomP, ph: await photo(page, `coupe-${b.kind}-${nomP.replace(/ /g, '-')}`) };
      else if (nomP === 'fond') await photo(page, `interieur-${b.kind}-fond`);
    }
    if (pire) constat('interieurs', 'bug', `${b.kind} : ${pire.c.objets.length} objet(s) coupé(s) par la caméra quand on va « ${pire.nomP} » (ils disparaissent en partie en bas de l'écran)`, { objets: pire.c.objets.slice(0, 6).map((o) => `${o.nom} (${o.taille} m, coupé sur ${o.coupe} m)`), planProche: pire.c.near, hauteurCamera: pire.c.camY }, pire.ph);
    await page.evaluate(() => window.__game.exitInterior()); await wait(2200);
  }
  for (const [k, v] of Object.entries(videPhoto)) constat('interieurs', 'bug', `${k} : grand vide noir à l'écran (${v.px.sombre} % de l'image) quand on va « ${v.nomP} » : la caméra montre l'extérieur de la pièce`, { endroits: vides.filter((q) => q.b === k).map((q) => q.nomP + ' ' + q.px.sombre + ' %') }, v.ph);
  mesures['intérieurs : objets coupés'] = res.map((r) => `${r.batiment} / ${r.point} : ${r.nb}`);
}

// ======================================================================
// 5. CAMÉRA : tour complet à la souris
// ======================================================================
async function examenCamera(page) {
  const spots = (await page.evaluate(() => window.__exam.spotsCamera())).slice(0, 8).filter((s) => !LIEUX || LIEUX.some((l) => s.nom.includes(l)));
  const res = []; let dRef = 0, pasRef = 0;
  for (const s of [{ nom: 'terrain dégagé (référence)', x: null }, ...spots]) {
    await page.evaluate((s) => { const g = window.__game, X = window.__exam; if (s.x != null) X.place(s.x, s.z); g.camYaw = 0; }, s);
    if (s.x == null) { // référence : on cherche une case dégagée près du départ
      await page.evaluate(() => { const g = window.__game, X = window.__exam; const b = g.island.buildings.find((q) => q.kind === 'musee'); X.place(b.door.x, b.door.z + 9); });
    }
    // on attend que la caméra ait fini de glisser depuis l'endroit précédent (machine lente : 1 à 2 images par seconde)
    { let a = null; for (let q = 0; q < 30; q++) { await wait(500); const b = await page.evaluate(() => window.__exam.cam()); if (a && Math.hypot(b.cx - a.cx, b.cy - a.cy, b.cz - a.cz) < 0.03) break; a = b; } }
    // 23/12 : la mesure d'un seul tour est bruitée (lissage en temps réel, machine lente) → TOURS tours par lieu, on garde la médiane
    const tours = [];
    for (let t = 0; t < TOURS; t++) {
      const pts = []; await page.mouse.move(800, 270); await page.mouse.down(); let mx = 800;
      for (let k = 0; k < 24; k++) { mx -= 22; if (mx < 120) { await page.mouse.up(); mx = 800; await page.mouse.move(mx, 270); await page.mouse.down(); mx -= 22; } await page.mouse.move(mx, 270); const f0 = await page.evaluate(() => window.__exam.framesJeu); await page.waitForFunction((f) => window.__exam.framesJeu >= f + 3, f0, { timeout: 5000 }).catch(() => {}); pts.push(await page.evaluate(() => window.__exam.cam())); }  // 3 images du jeu entre deux relevés
      await page.mouse.up();
      const pas = []; for (let k = 1; k < pts.length; k++) pas.push(Math.hypot(pts[k].cx - pts[k - 1].cx, pts[k].cy - pts[k - 1].cy, pts[k].cz - pts[k - 1].cz));
      const kS = pas.indexOf(Math.max(...pas)) + 1;
      tours.push({ pts, pas, saut: Math.max(...pas), kSaut: kS });
    }
    const medT = (f) => med(tours.map(f));
    const T0 = tours.slice().sort((x, y) => x.saut - y.saut)[Math.floor(tours.length / 2)];   // le tour médian sert pour la photo
    const pts = T0.pts, saut = medT((t) => t.saut), kSaut = T0.kSaut;
    if (s.x == null) pasRef = med(tours.flatMap((t) => t.pas));
    // sauts anormaux : pas plus de 2× le pas normal sur terrain dégagé, moyenne par tour
    const sauts = pasRef ? Math.round(tours.reduce((n, t) => n + t.pas.filter((j) => j > pasRef * 2).length, 0) / tours.length * 10) / 10 : 0;
    const dMin = medT((t) => Math.min(...t.pts.map((p) => p.d))), dMax = Math.max(...pts.map((p) => p.d));
    const tourne = Math.abs(pts.at(-1).yaw - pts[0].yaw);
    let ecart = 0; for (const p of pts) { const want = p.yaw; let e = Math.atan2(Math.sin(p.az - want), Math.cos(p.az - want)); ecart = Math.max(ecart, Math.abs(e)); }
    const colle = medT((t) => t.pts.filter((p) => p.d < (dRef || dMax) * 0.55).length / t.pts.length);
    if (s.x == null) dRef = dMax;
    const r = { lieu: s.nom, tours: TOURS, sautMax: Math.round(saut * 100) / 100, sautsParTour: sauts, distMin: Math.round(dMin * 10) / 10, distMax: Math.round(dMax * 10) / 10, colle: Math.round(colle * 100), ecartRotation: Math.round(ecart * 100) / 100, tourne: Math.round(tourne * 100) / 100 };
    res.push(r);
    if (s.x != null) {
      if (saut > 1.0 && sauts > 0) { await page.evaluate((y) => { window.__game.camYaw = y; }, pts[kSaut].yaw); await wait(900); constat('camera', 'bug', `Caméra qui saute de ${r.sautMax} m d'un coup en tournant ${s.nom} (médiane de ${TOURS} tours, ${sauts} saut(s) anormal(aux) par tour)`, r, await photo(page, 'camera-saut-' + res.length)); }
      if (colle > 0.25) { constat('camera', 'gene', `Caméra collée au personnage ${s.nom} pendant ${r.colle} % du tour (distance mini ${r.distMin} m au lieu de ${Math.round(dRef * 10) / 10} m)`, r, await photo(page, 'camera-colle-' + res.length)); }
      if (ecart > 0.7) constat('camera', 'bug', `La caméra ne suit plus la souris ${s.nom} (écart ${r.ecartRotation} rad)`, r);
    }
  }
  mesures['caméra (tour complet)'] = res;
  if (res.length > 1 && res[0].tourne < 3) constat('camera', 'bug', `Le glisser de la souris ne fait presque pas tourner la caméra (${res[0].tourne} rad pour un tour demandé)`);
}

// ======================================================================
// 6. PARTIE NEUVE au clavier : création, introduction, Mme Brindille
// ======================================================================
async function examenNeuve() {
  const { ctx, page } = await ouvrir(NEUVE, true);
  try {
    await page.waitForSelector('.creator2', { timeout: 240000 });
    await page.fill('#nm', 'Lou'); await page.click('.c2-go'); await page.click('.c2-confirm .yes');
    await page.waitForSelector('.isle', { timeout: 60000 }); await wait(400);
    await (await page.$$('.isle'))[1].click(); await page.click('.go');
    await page.waitForFunction(() => window.__game?.started, null, { timeout: 240000 }); await wait(2500);
    await injecter(page); await photo(page, 'neuve-arrivee');
    const r = await finirDialogue(page, { vite: true });
    if (r.bloque) constat('neuve', 'bloquant', 'Le dialogue d\'arrivée ne se ferme pas', {}, await photo(page, 'neuve-bloque'));
    // aller voir Mme Brindille (personnel de la mairie) et tout lui dire
    await examenDialogues(page, 'partie neuve');
    // 3 minutes de jeu libre au clavier : marcher, Action, ouvrir le sac, le téléphone
    const t0 = Date.now(); const keys = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];
    while (Date.now() - t0 < 180000) {
      const k = keys[Math.floor(Math.random() * 4)]; await page.keyboard.down(k); await wait(300 + Math.random() * 900); await page.keyboard.up(k);
      const x = Math.random(); if (x < 0.5) await page.keyboard.press('e'); else if (x < 0.6) { await page.keyboard.press('i'); await wait(500); await page.keyboard.press('Escape'); } else if (x < 0.65) { await page.keyboard.press('t'); await wait(500); await page.keyboard.press('t'); } else if (x < 0.7) await page.keyboard.press('Tab');
      await wait(200); const s = await etat(page); if (s.dialogue) { const q = await finirDialogue(page, { choix: Math.floor(Math.random() * 3) }); if (q.bloque) constat('neuve', 'bloquant', 'Dialogue bloqué pendant le jeu libre', { texte: q.s?.texte }); }
    }
    const errs = nouvellesErreurs(0);
    for (const e of errs.slice(0, 5)) constat('neuve', 'bloquant', 'Erreur du jeu (partie neuve) : ' + e.m.slice(0, 140), { pile: e.pile });
    const gel = await page.evaluate(() => window.__exam.gels); for (const g of gel.slice(0, 5)) constat('neuve', 'bug', `Jeu figé ${g.ms} ms (partie neuve)`, g);
  } catch (e) { constat('neuve', 'bloquant', 'Partie neuve impossible : ' + e.message.split('\n')[0]); }
  await ctx.close();
}

// ======================================================================
// ---------- rapport ----------
function ecrire() {
const ordre = { bloquant: 0, bug: 1, gene: 2 }; F.sort((a, b) => ordre[a.gravite] - ordre[b.gravite]);
const ic = { bloquant: '🔴', bug: '🟠', gene: '🟡' };
let md = `# Examen « comme un vrai joueur »\n\nJeu : \`${path.basename(HTML)}\` (+ partie neuve \`${path.basename(NEUVE)}\`), affiché en 960×540, clavier et souris réels.\n`;
md += `Date : ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC. ${F.length} constats.\n\n`;
md += `Raccourcis honnêtes : pour gagner du temps, le bot se place directement à côté de chaque habitant, dans chaque pièce et sous chaque arbre (téléportation), et pose la caméra à la main pour les photos de près. Tout le reste (parler, choisir, avancer, Échap, T, I, marcher, tourner la caméra) passe par le vrai clavier et la vraie souris.\n\n`;
for (const f of F) {
  md += `- ${ic[f.gravite]} **${f.titre}**${f.photo ? ` — [photo](${f.photo})` : ''}\n`;
  const d = Object.entries(f.details ?? {}).filter(([, v]) => v != null && v !== '').map(([k, v]) => `${k} : ${Array.isArray(v) ? v.join(' ; ') : typeof v === 'object' ? JSON.stringify(v) : v}`);
  if (d.length) md += `  - ${d.join(' · ').slice(0, 500)}\n`;
}
md += `\n## Mesures\n\n\`\`\`\n${JSON.stringify(mesures, null, 1).slice(0, 12000)}\n\`\`\`\n\nToutes les tailles d'objets : \`tailles-objets.json\`. Photos : dossier \`photos/\`.\n`;
fs.writeFileSync(path.join(SORTIE, 'EXAMEN.md'), md);
fs.writeFileSync(path.join(SORTIE, 'examen.json'), JSON.stringify({ constats: F, mesures }, null, 1));
console.log('📄 ' + path.relative(process.cwd(), path.join(SORTIE, 'EXAMEN.md')));
}
console.log('📋 Examen joueur — ' + path.basename(HTML) + ' → ' + path.relative(process.cwd(), SORTIE));
const { ctx, page } = await ouvrir(HTML);
await wait(2500); await injecter(page);
for (const [nom, f] of [['dialogues', () => examenDialogues(page, 'île TEST')], ['tailles', () => examenTailles(page)], ['outils', () => examenOutils(page)], ['matieres', () => examenMatieres(page)], ['interieurs', () => examenInterieurs(page)], ['camera', () => examenCamera(page)]]) {
  if (!SEUL.includes(nom)) continue;
  console.log('— ' + nom); await page.evaluate((n) => { window.__exam.etape = n; }, nom);
  try { await f(); } catch (e) { constat(nom, 'bug', 'L\'examen « ' + nom + ' » s\'est arrêté : ' + e.message.split('\n')[0]); }
  ecrire();
}
const gels = await page.evaluate(() => window.__exam.gels).catch(() => []);
const parEtape = {}; for (const g of gels) (parEtape[g.quand] ??= []).push(g.ms);
for (const [k, L] of Object.entries(parEtape)) constat('gels', L.some((v) => v > 2000) ? 'bug' : 'gene', `Jeu figé ${L.length} fois pendant « ${k || 'démarrage'} » (jusqu'à ${Math.max(...L)} ms, 4 fois plus qu'une image normale ou plus)`, { durées: L.slice(0, 12) });
if (await page.evaluate(() => window.__exam.contextePerdu).catch(() => 0)) constat('gels', 'bloquant', 'L\'affichage 3D a été perdu (contexte WebGL perdu)');
const errTest = [...new Set(erreurs.map((e) => e.m))]; for (const m of errTest.slice(0, 8)) if (!F.some((f) => f.titre.includes(m.slice(0, 60)))) constat('erreurs', 'bloquant', 'Erreur du jeu : ' + m.slice(0, 160));
await ctx.close();
if (SEUL.includes('neuve')) { console.log('— partie neuve'); await examenNeuve(); }
await browser.close();
ecrire();

