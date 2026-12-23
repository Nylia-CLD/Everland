import './world/lueurs'; // en premier : prépare les matériaux à recevoir la lumière des lampes
import { animalModel } from './world/animals';
import { ART } from './ui/art';
// VERSION TEST (fichier « TEST » ou ?test=1) : sauvegarde à part, pas de multijoueur, île terminée
const TEST = (window as any).__ILE_TEST__ || /[?&]test=1/.test(location.search);
if (TEST) GEN.ramps = true;
{ const gm = /[?&]gen=([a-z,0-9.]+)/.exec(location.search); if (gm) { const G = (window as any).__GENOPT = gm[1].split(','); GEN.natural = G.includes('nat'); const c = G.find((x: string) => x.startsWith('c')); if (c) GEN.coast = +c.slice(1); } }
// la version TEST repart d'une île neuve à chaque nouvelle version du jeu (une vieille sauvegarde TEST ne doit jamais bloquer le lancement)
const TEST_V = String((window as any).__ILE_V__ ?? '2026-12-21a');   // change à chaque construction du jeu : l'île TEST repart bien de zéro à chaque nouvelle version
// 22/12 (10.5) : une nouvelle version ne doit plus rien effacer. On garde la partie TEST d'une version à l'autre ;
// on ne repart de zéro que si le lancement précédent n'a jamais abouti (vieille sauvegarde qui bloquerait le jeu).
// Dans ce cas la partie est gardée de côté dans « TEST:__secours » (Paramètres → Ma partie pour l'exporter).
if (TEST) { try {
  const nouvelle = localStorage.getItem('TEST:__version') !== TEST_V, bloque = localStorage.getItem('TEST:__boot') === 'en-cours';
  if (nouvelle && bloque) {
    const ks: string[] = [], copie: Record<string, string> = {};
    for (let k = 0; k < localStorage.length; k++) { const key = localStorage.key(k); if (key && key.startsWith('TEST:') && !key.startsWith('TEST:__')) ks.push(key); }
    ks.forEach((k) => { copie[k.slice(5)] = localStorage.getItem(k) ?? ''; localStorage.removeItem(k); });
    try { localStorage.setItem('TEST:__secours', JSON.stringify(copie)); } catch { /* */ }
  }
  localStorage.setItem('TEST:__version', TEST_V); localStorage.setItem('TEST:__boot', 'en-cours');
  // 23/12 : la vraie fonction, car getItem/setItem sont remplacés juste après (avant, « ok » allait dans « TEST:TEST:__boot » :
  // le lancement semblait toujours raté et la version suivante mettait la partie TEST de côté au lieu de la garder)
  const set0 = Storage.prototype.setItem;
  const ok = setInterval(() => { if ((window as any).__game?.started) { clearInterval(ok); try { set0.call(localStorage, 'TEST:__boot', 'ok'); } catch { /* */ } } }, 1000);
} catch { /* */ } }
if (TEST) { const gi = Storage.prototype.getItem, si = Storage.prototype.setItem; (window as any).__ileRawGet = gi; (window as any).__ileRawSet = si; Storage.prototype.getItem = function (k: string) { return gi.call(this, 'TEST:' + k); }; Storage.prototype.setItem = function (k: string, v: string) { return si.call(this, 'TEST:' + k, v); }; (window as any).claude = undefined; document.title = '[TEST] ' + document.title; }
// 10.5 : copie de secours à chaque nouvelle version, sauvegarde abîmée réparée (core/partie.ts)
const repare = gardeAuDemarrage(!!TEST);
{ let vu = 0; addEventListener('ile-sauvegarde-ko', () => { const t = performance.now(); if (vu && t - vu < 180000) return; vu = t; (window as any).__game?.ui?.toast?.('Le navigateur est plein : ta partie ne s\'enregistre plus. Va dans Paramètres → Ma partie → Exporter ma partie pour la garder.', true); }); }
for (const k of Object.keys(ART)) if (k.startsWith('ui_')) document.documentElement.style.setProperty('--' + k.split('_').join('-'), `url(${ART[k]})`);
import { getRamps, heightAt, level, cell, idx, W, H, toWorld, SPOTS, GEN } from './world/map';
import { THEMES, ITEMS, itemDef, ALL_CRITTERS, STAFF, VISITORS } from './core/data';
import { itemMesh } from './world/props';
import * as THREE from 'three';
import * as N from './world/nature';
import * as SK from './world/skeleton';
import * as R3 from './world/roches3d';
import { rawModel, hasModel } from './world/models';
import { Game } from './game/game';
import { UI, creator, islandPicker } from './ui/ui';
import { Toy } from './actors/toy';
import { thumb, fillThumbs } from './ui/thumbs';
import { icon } from './ui/icons';
import { SonIle } from './son';
import { gardeAuDemarrage } from './core/partie';
import './game/pickups.js';
import '../../animations/anim_outils.js';
import './actors/animPersos'; // animations des personnages : nage, plongée, dialogues, s'asseoir, portes, attente (21/12) // animations des outils (PR 3) : module autonome, utilisé tel quel // notifications de ramassage, chute des objets, carte de collisions (21/12)
import { brancherVie } from './game/vieHabitants';
brancherVie(Game.prototype);
import { brancherUtiles } from './game/utiles'; // brouette à pousser, tables à dresser
brancherUtiles(Game.prototype);
import { brancherFaits } from './game/parler';
brancherFaits(Game.prototype);

const app = document.getElementById('app')!;
import f1 from '@fontsource/fredoka/files/fredoka-latin-600-normal.woff2?inline';
import f2 from '@fontsource/fredoka/files/fredoka-latin-500-normal.woff2?inline';
import b1 from '@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2?inline';
import b2 from '@fontsource/baloo-2/files/baloo-2-latin-700-normal.woff2?inline';
import { makeGrain } from './ui/backdrop';
import { Loader } from './ui/loading';
import n1 from '@fontsource/nunito/files/nunito-latin-700-normal.woff2?inline';
import n2 from '@fontsource/nunito/files/nunito-latin-800-normal.woff2?inline';
import n3 from '@fontsource/nunito/files/nunito-latin-900-normal.woff2?inline';
// Fraunces « variable » : axes SOFT (arrondi) et WONK (plus vivant) utilisés par la refonte de l'interface (21/12)
import frv from '@fontsource-variable/fraunces/files/fraunces-latin-full-normal.woff2?inline';
import { maison26, OBJECTS } from './world/deco';
import { bakeStatic } from './world/props';
import { LOOKS } from './world/maisonsHab';
// polices chargées depuis le code (pas de réseau) : même rendu partout
const toBuf = (d: string) => { const b = atob(d.slice(d.indexOf(',') + 1)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const polices: Promise<unknown>[] = [];
for (const [fam, data, w] of [['Fraunces', frv, '100 900'], ['Nunito', n3, '900'], ['Baloo 2', b1, '800'], ['Baloo 2', b2, '700'], ['Fredoka', f1, '600'], ['Fredoka', f2, '500'], ['Nunito', n1, '700'], ['Nunito', n2, '800']] as [string, string, string][]) { try { const ff = new FontFace(fam, toBuf(data), { weight: w }); polices.push(ff.load().then((x) => (document as any).fonts.add(x)).catch(() => {})); } catch { /* */ } }
const loader = new Loader(Promise.all(polices)); makeGrain(); loader.set(0.02, 'On largue les amarres…');
const canvas = document.createElement('canvas'); canvas.className = 'game'; app.append(canvas);

function showErr(e: any) { const d = document.createElement('div'); d.className = 'errbox'; d.textContent = 'Oups, un souci : ' + String(e?.message ?? e) + ' — ' + String(e?.stack ?? '').split('\n').slice(1, 3).join(' '); document.body.append(d); setTimeout(() => d.remove(), 20000); }
addEventListener('error', (ev) => showErr(ev.error ?? ev.message));
addEventListener('unhandledrejection', (ev) => showErr((ev as any).reason));
(async () => {
  try {
    const game = new Game(canvas); (window as any).__game = game; (window as any).__son = new SonIle(game); (window as any).__ilePick = { thumb, fill: fillThumbs, def: itemDef, icon }; (window as any).__hAt = heightAt; (window as any).__atelier = { THREE, N, R3, SK, rawModel, hasModel };   // pour les planches de contrôle
    (window as any).__animalModel = animalModel; (window as any).__THEMES = THEMES; (window as any).__maison = (id: string) => { const m = maison26(null, 0, 0xe8603a, 3, LOOKS[id]); bakeStatic(m); return m; }; (window as any).__dbg = { ITEMS, itemDef, itemMesh, ALL_CRITTERS, OBJECTS, THREE }; (window as any).__Toy = Toy; (window as any).__map = { getRamps, level, cell, idx, W, H, toWorld, SPOTS };
    game.net.onReset = () => { game.ui.toast?.('L\'île vient d\'être recommencée à zéro : retour au début…', true); game.net.wiped = true; setTimeout(() => location.reload(), 3500); };
    const ui = new UI(game); ui.loadingProgress = (f: number) => loader.set(0.03 + f * 0.22, 'On prépare les arbres et les maisons…');
    await game.init(ui);
    loader.set(0.27, 'On retrouve ta partie…');
    const saved = await Promise.race([game.net.loadSave().catch(() => null), new Promise((r) => setTimeout(() => r('timeout'), 6000))]).then((v) => v === 'timeout' ? game.net.localSave() : v) as any;
    // un seul écran de chargement du début à la fin quand on reprend sa partie (avant : 0 → 100 %, puis de nouveau 0 → 100 %)
    let first: Loader | null = loader; const doneFirst = async () => { if (first) { const f = first; first = null; await f.done(); } };
    const begin = (save: any) => { game.start(save); if (repare) setTimeout(() => game.ui.toast(repare, true), 4000); const unlock = () => { game.sfx.ensure(); game.sfx.startMusic(game.island.season); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); }; addEventListener('pointerdown', unlock); addEventListener('keydown', unlock); };
    (window as any).__openCreator = () => creator((name, look) => { game.save.name = name; game.setLook(look); }, { name: game.save.name, look: game.save.look });
    let cfg: any = await game.net.shared('island', null);
    if (TEST && !cfg) { const sq = /[?&]seed=(\d+)/.exec(location.search); cfg = { seed: sq ? +sq[1] : 84555, name: 'Doudou (test)' }; game.net.setShared('island', cfg); }
    const go = async (save: any, finir?: () => void) => {
      if (!cfg || !cfg.seed) { await doneFirst(); cfg = await new Promise((res) => islandPicker(res)); game.net.setShared('island', cfg); }
      if (cfg.name === 'Petite Île à Deux') cfg.name = 'Everland';   // ancien nom proposé par défaut (la sauvegarde n'est pas touchée)
      const base = first ? 0.3 : 0, l2 = first ?? new Loader(); l2.cap(String(cfg.name)); first = null;
      const S = (p: number) => base + p * (1 - base); l2.set(S(0.04), 'Génération du terrain…');
      await new Promise((r) => setTimeout(r, 30));
      // l'île se construit par étapes ; la part de chacune suit le temps mesuré (l'arrivée et les maisons sont longues : la barre ne doit pas y attendre à 99 %)
      try { game.prepareSave(save, cfg.seed); await game.setIsland(cfg, (p, label) => l2.set(S(0.04 + p * 0.5), label)); l2.set(S(0.55), 'Réveil des habitants…');
        // les têtes sculptées (castor, hérisson…) demandent jusqu'à 1 s de calcul : on les prépare ici plutôt qu'au premier passage en boutique
        const cast = [...new Set([...Object.values(STAFF).map((x) => x.species), 'duckling', VISITORS[game.island.season].species])];
        for (let i = 0; i < cast.length; i++) { await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); try { new Toy({ species: cast[i] } as any); } catch (e) { console.warn(e); } l2.set(S(0.55 + 0.17 * (i + 1) / cast.length), 'Réveil des habitants…'); }
        // murs pour la caméra : préparés ici, sinon l'approche d'un bâtiment faisait saccader (vêtements de la vitrine : pendant les moments libres du jeu, warmMuseum)
        const prets: (() => void)[] = [...game.island.buildings.filter((b: any) => b.group && b.kind !== 'hydravion').map((b: any) => () => { game.rayGrid(b.group); })];
        for (let i = 0; i < prets.length; i++) { if (i % 3 === 0) await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); try { prets[i](); } catch (e) { console.warn(e); } l2.set(S(0.72 + 0.06 * (i + 1) / prets.length), 'Réveil des habitants…'); }
        l2.set(S(0.8), 'Arrivée sur l\'île…'); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
        begin(save); if (finir) { l2.set(S(0.84), 'Construction des maisons…'); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30))); finir(); }
        try { ui.minimap?.shoot(game, true); } catch (e) { console.warn('carte', e); }   // carte de l'île : première photo sous l'écran de chargement
      } catch (e) { console.error(e); showErr(e); if (game.island && !game.started) try { begin(save); } catch (e2) { console.error(e2); showErr(e2); } } finally { await l2.done(); }
    };
    const own = game.net.mode === 'guest' ? game.net.ownSave() : null;
    if (saved && saved.look) go(saved);
    else if (own && own.look) go(game.newSave(own.name, own.look));   // chez une amie : on arrive avec son propre personnage
    else if (TEST) { await go(game.newSave('Testeuse', { species: 'bunny', outfit: ['dress', 0xf07f72, 0x5a8ae0], acc: [['bow', 0xf07f72]] } as any),
      // l'île TEST est terminée sous l'écran de chargement (avant : on arrivait sur une île vide pendant 10 à 20 secondes)
      () => { if (!/[?&]vide=1/.test(location.search) && game.net.mode !== 'guest') game.setupTestWorld(); }); }
    else { await doneFirst(); creator((name, look) => go(game.newSave(name, look))); }
  } catch (e) {
    console.error(e);
    showErr(e);
  }
})();
