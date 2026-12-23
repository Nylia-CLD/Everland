// TEST DE DÉMARRAGE, obligatoire avant chaque livraison (23/12) :
//   node game/tests/demarrage.mjs                 les 2 HTML à la racine, tous les jours de la semaine + fêtes
//   node game/tests/demarrage.mjs --rapide        aujourd'hui, demain et samedi seulement
//   node game/tests/demarrage.mjs dossier/        les 2 HTML d'un autre dossier
// Pour chaque cas : partie neuve (vraie création du personnage), puis rechargement de la page (partie existante).
// Vérifie : le jeu démarre, le personnage est affiché à l'écran, il avance avec les touches, aucune erreur.
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { existsSync } from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const chrome = existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {};
const args = process.argv.slice(2), rapide = args.includes('--rapide'), dir = path.resolve(args.find((a) => !a.startsWith('--')) ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'));
const now = new Date(), jour = (n) => { const d = new Date(now); d.setDate(d.getDate() + n); return d; }, le = (m, d, h = 15) => new Date(now.getFullYear(), m - 1, d, h, 10);
// le premier « jour de semaine » (0 = dimanche) du mois : visiteuse (mercredi à vendredi) et concours (samedi) à chaque saison
const sem = (m, j, h = 15) => { const d = le(m, 1, h); while (d.getDay() !== j) d.setDate(d.getDate() + 1); return d; };
const sam = jour((6 - now.getDay() + 7) % 7);
const dates = rapide ? [now, jour(1), sam] : [0, 1, 2, 3, 4, 5, 6].map(jour).concat([le(4, 20), le(7, 21, 23), le(10, 31, 0), le(12, 24, 8), le(1, 1, 0), sem(5, 4), sem(8, 6), sem(10, 5, 0), sem(3, 3, 0)]);
const cas = []; dates.forEach((d, i) => { if (!cas.some((c) => +c.d === +d)) { if (rapide || i % 2) cas.push({ d, f: 'jeu' }); if (rapide || i % 2 === 0) cas.push({ d, f: 'TEST' }); } });
if (!rapide) for (const f of ['jeu', 'TEST']) if (!cas.some((c) => +c.d === +now && c.f === f)) cas.unshift({ d: now, f });
for (const f of ['jeu', 'TEST']) cas.push({ d: now, f, panne: true });   // une surprise du jour en panne ne doit pas empêcher de jouer
const decale = (ms) => { const D = Date, o = ms; window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + o); } static now() { return D.now() + o; } }; };

async function etat(p) {
  return p.evaluate(() => {
    const g = window.__game; if (!g?.started) return { ok: false, pourquoi: 'la partie ne démarre pas' };
    const r = g.player?.root, V = g.pos.clone(); V.y += 0.6; g.camera.updateMatrixWorld(); const q = V.project(g.camera);
    let vis = !!r; for (let o = r; o; o = o.parent) if (!o.visible) vis = false;
    let top = r; while (top?.parent) top = top.parent;
    if (!vis || top !== g.scene) return { ok: false, pourquoi: 'personnage non affiché' };
    if (Math.abs(q.x) > 0.9 || Math.abs(q.y) > 0.9 || q.z > 1) return { ok: false, pourquoi: 'personnage hors de l\'écran' };
    return { ok: true, x: g.pos.x, z: g.pos.z };
  });
}
async function joue(p, err) {
  await p.waitForFunction(() => window.__game?.started, null, { timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(5000);
  // ferme les bulles d'accueil comme une joueuse
  const bulles = async () => { for (let k = 0; k < 12 && await p.evaluate(() => window.__game?.ui?.dialogOpen); k++) { await p.keyboard.press('Space'); await p.waitForTimeout(500); } };
  await bulles();
  const a = await etat(p); if (!a.ok) return a.pourquoi;
  let d = 0; for (const t of ['KeyS', 'KeyD', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyW', 'KeyA']) { await bulles(); await p.keyboard.down(t); await p.waitForTimeout(2500); await p.keyboard.up(t); const b = await etat(p); if (!b.ok) return b.pourquoi; d = Math.max(d, Math.hypot(b.x - a.x, b.z - a.z)); if (d > 0.25) break; }
  if (d <= 0.25) return 'le personnage n\'avance pas avec les touches';
  return err.length ? 'erreur : ' + err[0] : '';
}
let rate = 0;
async function un(c) {
  const b = await chromium.launch({ ...chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 800, height: 500 } }), err = [];
  p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => m.type() === 'error' && err.push(m.text().slice(0, 300)));
  await p.addInitScript(decale, +c.d - +now);
  if (c.panne) await p.addInitScript(() => { const t = setInterval(() => { const g = window.__game; if (g) { clearInterval(t); g.spawnDaily = g.spawnAnimals = () => { throw new Error('panne volontaire'); }; } }, 1); });
  let r = '', etape = 'partie neuve';
  try {
    await p.goto(pathToFileURL(path.join(dir, `Petite Ile a Deux - ${c.f}.html`)).href);
    if (c.f === 'jeu') {
      await p.waitForSelector('.c2-go', { timeout: 60000 }); await p.waitForTimeout(500); await p.locator('input:visible').first().fill('Lili'); await p.locator('.c2-go').click({ force: true }); await p.waitForTimeout(500);
      await p.locator('.c2-confirm .yes').click({ force: true }); await p.waitForSelector('.isle'); await p.waitForTimeout(500); await p.locator('.isle').first().click({ force: true }); await p.locator('.go').first().click({ force: true });
    }
    r = await joue(p, c.panne ? [] : err);
    if (!r) { etape = 'partie existante'; await p.evaluate(() => window.__game.persist()); await p.waitForTimeout(1500); await p.reload(); r = await joue(p, c.panne ? [] : err); }
  } catch (e) { r = 'erreur : ' + ((!c.panne && err[0]) || e.message.split('\n')[0]); }
  if (r) rate++; console.log((r ? 'RATÉ ' : 'ok   ') + c.f.padEnd(5) + c.d.toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric' }) + (c.panne ? ', surprises en panne' : '') + (r ? ` (${etape}) : ${r}` : '')); await b.close();
}
const nom = (c) => `${c.f} ${c.d.getDate()}/${c.d.getMonth() + 1}${c.panne ? ' panne' : ''}`, filtre = args.find((a) => a.startsWith('--cas='))?.slice(6).split(',');   // --cas="jeu 31/10,TEST 23/12 panne"
if (filtre) cas.splice(0, cas.length, ...cas.filter((c) => filtre.includes(nom(c))));
const file = [...cas]; await Promise.all([0, 1].map(async () => { while (file.length) await un(file.shift()); }));
console.log(rate ? `\n${rate} démarrage(s) raté(s) sur ${cas.length} : NE PAS LIVRER` : `\n${cas.length} démarrages réussis : on peut livrer`); process.exit(rate ? 1 : 0);
