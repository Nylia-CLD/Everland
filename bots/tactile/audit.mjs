// Audit 10.7 : chaque fenêtre du jeu sur un téléphone (écran tactile) : texte coupé, boutons hors de l'écran, boutons trop petits.
// Jeu TEST servi en local (python3 -m http.server 8080 dans le dossier des HTML).  node bots/tactile/audit.mjs [dossier-photos]
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
const OUT = process.argv[2] ?? '/tmp/tactile'; fs.mkdirSync(OUT, { recursive: true });
const U = 'http://127.0.0.1:8080/Petite%20Ile%20a%20Deux%20-%20TEST.html';
const TELS = [['iphone-couche', { ...devices['iPhone 13 landscape'], deviceScaleFactor: 1 }], ['android-petit', { viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }]];
const SEUL = process.env.TEL;
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ECRANS = [
  ['jeu', ''], ['menu', 'ui.toggleMenu()'], ['sac', 'ui.toggleInventory()'], ['roue', 'ui.toggleWheel()'], ['telephone', 'ui.togglePhone()'],
  ...['carte', 'catalogue', 'courrier', 'demandes', 'encyclo', 'joueurs', 'musee', 'objectifs', 'projets', 'amis', 'garde', 'amenager', 'relief', 'pieces20', 'keys22', 'catalogue22', 'reglages'].map((a) => ['tel-' + a, `ui.togglePhone(); ui.openPhoneApp('${a}')`]),
  ...['son', 'graph', 'jeu', 'commandes', 'partie'].map((t) => ['param-' + t, `ui.openSettings('${t}')`]),
  ['boutique', 'ui.openShop()'], ['mairie', 'ui.openMairie()'], ['graines', 'ui.openSeeds()'], ['accessoires', 'ui.openAccs()'], ['musee', 'ui.openMuseum()'],
  ['gestes', 'ui.toggleEmotes()'], ['pause', 'ui.togglePause()'], ['objectifs', 'ui.openObjectifs()'], ['etabli', 'ui.openCraft()'], ['couleurs-outils', 'ui.openToolSkins()'],
  ['dialogue', `ui.say('Mme Brindille', 'Bonjour ! Voici une phrase assez longue pour voir si le texte tient bien dans la bulle sur un petit écran de téléphone couché.', null, 'happy')`],
  ['question', `ui.say('Mme Brindille', 'Tu veux le plan de ta maison ?', null, 'happy', [['Oui, avec plaisir', () => {}], ['Pas maintenant', () => {}], ['Raconte-moi encore', () => {}]])`],
  ['confirmer-reset', `ui.confirmReset()`],
];
const MESURE = () => {
  const vw = innerWidth, vh = innerHeight, out = { hors: [], coupe: [], petit: [] };
  const nom = (e) => (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : e.tagName.toLowerCase()) + (e.textContent ? ' « ' + e.textContent.trim().replace(/\s+/g, ' ').slice(0, 30) + ' »' : '');
  const vis = (e) => { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.offsetParent !== null || s.position === 'fixed'; };
  const defile = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowY + s.overflowX)) return true; } return false; };
  const cliquables = [...document.querySelectorAll('button, a, input, select, [data-tab], [onclick], .slot, .bt-cell')].filter(vis);
  for (const e of cliquables) {
    if (e.closest('.hidden')) continue;
    const r = e.getBoundingClientRect();
    if ((r.right > vw + 1 || r.bottom > vh + 1 || r.left < -1 || r.top < -1) && !defile(e)) out.hors.push(nom(e) + ` [${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}]`);
    if ((r.width < 34 || r.height < 34) && e.type !== 'range' && e.type !== 'file' && r.width > 0) out.petit.push(nom(e) + ` ${Math.round(r.width)}×${Math.round(r.height)}`);
  }
  for (const e of document.querySelectorAll('body *')) {
    if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    if (!vis(e) || e.closest('.hidden')) continue;
    const s = getComputedStyle(e);
    const cx = e.scrollWidth > e.clientWidth + 2 && /(hidden|clip)/.test(s.overflowX), cy = e.scrollHeight > e.clientHeight + 2 && /(hidden|clip)/.test(s.overflowY);
    if ((cx || cy) && e.clientWidth > 0) out.coupe.push(nom(e) + (s.textOverflow === 'ellipsis' ? ' (…)' : ''));
    const r = e.getBoundingClientRect(); if ((r.right > vw + 2 || r.bottom > vh + 2) && !defile(e) && r.width < vw * 2) out.hors.push('texte ' + nom(e));
  }
  for (const k of Object.keys(out)) out[k] = [...new Set(out[k])].slice(0, 12);
  return out;
};
for (const [tel, dev] of TELS) {
  if (SEUL && SEUL !== tel) continue;
  const c = await b.newContext(dev); const p = await c.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(U); await p.waitForFunction(() => window.__game?.started && __game.island.buildings.length > 3, null, { timeout: 300000, polling: 500 });
  await p.waitForTimeout(4000);
  const rapport = [];
  const FILTRE = process.env.ECRANS?.split(',');
  for (const [n, js] of ECRANS.filter(([e]) => !FILTRE || FILTRE.includes(e))) {
    await p.evaluate(() => { const ui = __game.ui; for (let k = 0; k < 6; k++) ui.closeDialog?.(); ui.closeAll?.(); if (__game.deco) __game.toggleDeco(); if (__game.placing) __game.cancelPlacing(); document.querySelectorAll('.rz-veil').forEach((x) => x.remove()); });
    await p.waitForTimeout(400);
    let err = ''; if (js) try { await p.evaluate(`(() => { const ui = __game.ui; ${js}; })()`); } catch (e) { err = String(e.message).split('\n')[0]; }
    await p.waitForTimeout(900);
    const m = await p.evaluate(MESURE);
    await p.screenshot({ path: `${OUT}/${tel}-${n}.jpg`, type: 'jpeg', quality: 70 });
    rapport.push({ n, err, ...m });
    console.log(`${tel} ${n}${err ? ' ERREUR ' + err : ''}\n  hors écran: ${m.hors.join(' | ') || '-'}\n  coupé: ${m.coupe.join(' | ') || '-'}\n  petit: ${m.petit.join(' | ') || '-'}`);
  }
  fs.writeFileSync(`${OUT}/${tel}.json`, JSON.stringify({ rapport, errs }, null, 1));
  if (errs.length) console.log(tel, 'erreurs JS', errs.slice(0, 5));
  await c.close();
}
await b.close();
