import * as THREE from 'three';
import { hullPoints, lowOf } from './pose';
import { solidBoxOf } from './solidBox';
import { W, H, cell, level, idx, inside, toWorld, toCell, heightAt, isWater, waterAt, coastAt, freshAt, SEA_Y, SPOTS, CX, CY, def, getRamps, rivers, GEN, worldToUV } from './map';
import * as P from './props';
import * as D from './deco';
import { wallMat } from './house2';
import { WATER_GLSL, snowRoof } from './terrain';
import { matiereMurs } from './murs';
import { METEO } from './meteo';
import type { Lueur } from './lueurs';
import { LOOKS, BOITE } from './maisonsHab';
import { ecume } from './details3d';
import * as I from './iles3d';
import { clotureBois, echelle, escalier } from './rampes3d';
import { archeCamping, piquet, receptionCamping } from './camping3d';
import { WIND, brise, windy } from './vent';
import * as N from './nature';
import { ROCHE, souche3d } from './roches3d';
import { blenderModel, flowerClump, natureRock, pebbles } from './nature';
import { mayorTent3 } from './tent';
import { airport3 } from './airport';
import { vegMesh, VEG_GROW_MS } from './garden';
import { Decor, Ground, GRID_U } from './terrain';
import { seasonOf, Season, VILLAGERS, Theme, itemDef, FLOWER_SPECIES, flowerSpecies } from '../core/data';
import { hasModel, rawModel } from './models';
import { flattenTerrain, paintPath } from './terrain';
import { M, PATHS, bakeStatic, box, bridge, cyl, fence, flower, hole, worldItem, groundItem, museumBuilding, pathTile, sapling, sph, tent, rbox } from './props';
import { animateFountain, animateMoney, boardwalk2, bush, flowerRow, maison26, objDef, playerHouse, shopFront, sign, townHall2 } from './deco';

export const daysSince = (s: string) => { const [y, m, d] = String(s).split('-').map(Number); if (!y) return 99; return Math.floor((Date.now() - new Date(y, m - 1, d).getTime()) / 86400000); };
export const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
export function rngFrom(seed: string) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export interface Thing { [key: string]: any; key: string; type: string; i: number; j: number; mesh: THREE.Object3D; data: any }
export interface Bld { [key: string]: any; id: string; name: string; kind: string; i: number; j: number; w: number; h: number; door: THREE.Vector3; group: THREE.Object3D; owner?: string; villager?: string }
let _museW = 0;
/** largeur de la façade du musée (référence de taille pour la mairie et la boutique) */
export function museumWidth() { if (!_museW) { const m = P.museumBuilding(); m.scale.setScalar(0.75); const s = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); _museW = Math.min(s.x, 7.2); } return _museW; }
export const BSIZE: Record<string, [number, number]> = { house: [3, 3], mairie: [7, 5], boutique: [7, 5], musee: [7, 5], camping: [5, 5], tente: [4, 4] };
export const ROOFS = [0xe8603a, 0x4a8ad8, 0x8a5ad0, 0x3aa86a, 0xe0a030, 0xd8508a, 0x3a9ab0, 0xa05a3a, 0x6a7ad8, 0xc84a4a, 0x5ab45a, 0xd07a3a];
const HOUSE_COLORS: [number, number, number][] = [[0xfff2dc, 0xf0705f, 0x6ea0e0], [0xdff2e6, 0x5a8ae0, 0xf0a050], [0xfff0b4, 0xb48cf0, 0x6ac08a], [0xffe0e6, 0xff8aa8, 0x8a6ae0], [0xe6eeff, 0x5ab4a0, 0xf07070], [0xf6e8d6, 0xc87a4a, 0x5a9ad0], [0xfffadc, 0x6ac0e0, 0xe08a5a], [0xeaf6d6, 0xe0a040, 0x8a5ac8], [0xffeede, 0x7a9a5a, 0xd06a8a], [0xe8e4ff, 0xe06a6a, 0x5aa0c8], [0xfff4e8, 0x4a8ac8, 0xf0c050], [0xf0fff4, 0xd87aa0, 0x6aa0e0]];
const FRUIT_OF: Record<number, string> = { 0xff9a7a: 'peche', 0xe84a4a: 'pomme', 0xffa040: 'orange', 0xd8203a: 'cerise' };
export const fruitOf = (c: number) => FRUIT_OF[c] ?? 'peche';

interface Rect { [key: string]: any; x0: number; x1: number; z0: number; z1: number; y: number }

/** saison fixe d'une île de voyage : neige, cerisiers en fleurs ou été */
const saisonIle = (t: Theme): Season => (t.ground === 'snow' ? 'hiver' : t.id === 'fleurs' ? 'printemps' : 'ete');

/** lumière donnée la nuit par certains objets : [x, y, z, portée, force, halo] dans le repère de l'objet */
const ECLAIRE: Record<string, [number, number, number, number, number, number][]> = {
  g_feu_de_camp: [[0, 0.5, 0, 6, 1.2, 0.55]], g_feu_de_camp_braise: [[0, 0.35, 0, 4.2, 0.95, 0.4]], g_feu_de_camp_veillee: [[0, 0.7, 0, 7.5, 1.35, 0.75]], g_barbecue: [[0, 0.75, 0, 3, 0.6, 0]],
  o_manege: [[0, 1.8, 1.2, 4.8, 0.8, 0], [1.1, 1.8, -0.6, 4.8, 0.8, 0], [-1.1, 1.8, -0.6, 4.8, 0.8, 0]], o_roue22: [[-1.2, 1.6, 0.5, 5, 0.7, 0], [1.2, 1.6, 0.5, 5, 0.7, 0], [0, 4.2, 0.5, 6, 0.6, 0]],
  o_snack: [[0, 1.0, 0.6, 3.4, 0.7, 0]], g_tente_bleue: [[0, 0.8, 0.5, 3.2, 0.7, 0.3]], g_pont_fer: [[-2.2, 1, 0.7, 3.6, 0.6, 0.3], [2.2, 1, 0.7, 3.6, 0.6, 0.3], [-2.2, 1, -0.7, 3.6, 0.6, 0.3], [2.2, 1, -0.7, 3.6, 0.6, 0.3]],
};
export class Island {
  [key: string]: any;
  scene = new THREE.Group();
  season: Season = seasonOf();
  occ = new Uint8Array(W * H);         // 0 libre, 1 bloqué (arbre, rocher, clôture), 2 pont, 3 bâtiment
  occY = new Float32Array(W * H);      // hauteur de marche sur les ponts
  things = new Map<string, Thing>();
  edits: Record<string, any> = {};
  buildings: Bld[] = [];
  objs = new Map<string, { id: string; k: string; i: number; j: number; r: number; w: number; h: number; mesh: THREE.Object3D }>();
  objAt = new Map<number, string>();
  drops: { mesh: THREE.Object3D; id: string; n: number; vy: number; t: number; key: string }[] = [];
  fountains: THREE.Object3D[] = []; hives: THREE.Object3D[] = []; anims: { o: THREE.Object3D; kind: string; ph: number }[] = []; lamps: { id: string; light: THREE.PointLight; glow: THREE.Mesh[]; mesh: THREE.Object3D }[] = []; flags: THREE.Object3D[] = []; glows: THREE.Object3D[] = [];
  decks: Rect[] = []; solids: Rect[] = [];
  flames: THREE.Object3D[] = []; spinners: THREE.Object3D[] = []; planes: THREE.Object3D[] = []; socks: THREE.Object3D[] = []; props: THREE.Object3D[] = [];
  decor!: Decor; theme: Theme | null = null;
  onBuilt: (b: Bld) => void = () => {};

  key(type: string, i: number, j: number) { return type + ':' + i + ',' + j; }
  at(i: number, j: number, w = 1, h = 1) { const p = toWorld(i, j); const x = p.x + (w - 1) / 2, z = p.z - (h - 1) / 2; return new THREE.Vector3(x, heightAt(x, z), z); }
  solSable(i: number, j: number) { return inside(i, j) && cell[idx(i, j)] === 'sand'; }
  free(i: number, j: number) { return inside(i, j) && this.occ[idx(i, j)] === 0 && (cell[idx(i, j)] === 'grass' || cell[idx(i, j)] === 'sand'); }
  clearAround(i: number, j: number, r: number) { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (!inside(i + a, j + b) || this.occ[idx(i + a, j + b)]) return false; } return true; }
  neighFree(i: number, j: number, r: number) { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (!inside(i + a, j + b)) return false; const k = idx(i + a, j + b); if (this.occ[k] || cell[k] !== 'grass') return false; } return true; }

  /** case plate (pas de pente, pas d'eau autour) : pour poser arbres, rochers, fleurs, trous… */
  flat(i: number, j: number, type: 'grass' | 'sand' = 'grass') {
    if (!inside(i - 1, j - 1) || !inside(i + 1, j + 1)) return false; const k0 = idx(i, j); if (cell[k0] !== type || this.occ[k0]) return false;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = idx(i + a, j + b); if (cell[k] === 'cliff' || cell[k] === 'ramp' || cell[k] === 'river' || cell[k] === 'pond' || cell[k] === 'sea' || level[k] !== level[k0]) return false; }
    const p = toWorld(i, j); const g = Math.abs(heightAt(p.x + 0.5, p.z) - heightAt(p.x - 0.5, p.z)) + Math.abs(heightAt(p.x, p.z + 0.5) - heightAt(p.x, p.z - 0.5)); return g < 0.18;
  }
  // ---------- règles de construction ----------
  /** peut-on construire ici ? footprint w×h, cases (i..i+w-1, j..j+h-1). Raison sinon. */
  canBuild(i: number, j: number, w: number, h: number, ignore?: string): string {
    // jamais devant la porte d'un autre bâtiment, et sa propre porte doit rester dégagée
    const hit = (ai: number, aj: number, aw: number, ah: number, bi: number, bj: number, bw: number, bh: number) => ai < bi + bw && bi < ai + aw && aj < bj + bh && bj < aj + ah;
    for (const b of this.buildings) { if (b.id === ignore || b.kind === 'aeroport' || b.kind === 'hydravion') continue; if (hit(i, j, w, h, b.i, b.j - 2, b.w, 2)) return 'Ça bloquerait l\'entrée d\'un bâtiment.'; if (hit(i, j - 2, w, 2, b.i, b.j, b.w, b.h)) return 'La porte serait bloquée par un autre bâtiment.'; }
    // on libère les cases du bâtiment qu'on déplace seulement ici, et on les remet toujours ensuite (avant, un « return » plus haut les laissait libres : bâtiment traversable)
    const saved: [number, number][] = []; if (ignore) { const b = this.buildings.find((x) => x.id === ignore); if (b) for (let a = 0; a < b.w; a++) for (let c = 0; c < b.h; c++) { const k = idx(b.i + a, b.j + c); saved.push([k, this.occ[k]]); this.occ[k] = 0; } }
    try { return this.canBuild0(i, j, w, h); } finally { for (const [k, v] of saved) this.occ[k] = v; }
  }
  canBuild0(i: number, j: number, w: number, h: number): string {
    if (!inside(i - 1, j - 2) || !inside(i + w, j + h)) return 'Trop près du bord de l\'île.';
    const L = level[idx(i, j)];
    for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) {
      const k = idx(i + a, j + b), c = cell[k];
      if (c === 'sea' || c === 'river' || c === 'pond') return 'On ne construit pas sur l\'eau.';
      if (c === 'sand') return 'Le sable ne tient pas : construis sur l\'herbe.';
      if (c === 'cliff' || c === 'ramp' || level[k] !== L) return 'Le terrain doit être plat (pas sur une colline).';
      if (this.occ[k] === 3) return 'Il y a déjà un bâtiment ici.';
      if (this.occ[k] === 1) return 'Un arbre ou un rocher gêne.';
      if (this.occ[k] === 4) return 'Un objet gêne : déplace-le d\'abord.';
      if (this.occ[k] === 2) return 'Pas sur un pont.';
      const t = this.things.get(this.key('plant', i + a, j + b)); if (t) return 'Une plantation gêne.';
    }
    for (let a = -1; a <= w; a++) for (let b = -1; b <= h; b++) if (this.things.has(this.key('tree', i + a, j + b))) return 'Un arbre est trop près : il passerait à travers le toit.';
    for (let a = -1; a <= w; a++) for (const b of [-1, h]) if (this.occ[idx(i + a, j + b)] === 3) return 'Laisse un peu de place entre les bâtiments.';
    for (let b = -1; b <= h; b++) for (const a of [-1, w]) if (this.occ[idx(i + a, j + b)] === 3) return 'Laisse un peu de place entre les bâtiments.';
    const dk = idx(i + Math.floor(w / 2), j - 1);
    if (this.occ[dk] === 1 || this.occ[dk] === 3 || isWater(dk) || cell[dk] === 'cliff') return 'L\'entrée doit rester dégagée.';
    return '';
  }
  /** le terrain seul (sans compter arbres/rochers, qu'on retire) convient-il à ce bâtiment ? */
  terrainOk(i, j, w, h, sandOk = false) {
    if (!inside(i - 1, j - 3) || !inside(i + w, j + h)) return false;
    const L = level[idx(i, j)];
    for (let a = -1; a <= w; a++)
      for (let b = -3; b <= h; b++) {
        const k = idx(i + a, j + b),
          c = cell[k];
        if (
          isWater(k) ||
          c === 'sea' ||
          c === 'river' ||
          c === 'pond' ||
          c === 'cliff' ||
          c === 'ramp' ||
          (a >= 0 && a < w && b >= 0 && (level[k] !== L || c === 'sand' || this.occ[k] === 3 || this.occ[k] === 2))
        )
          return false;
      }
    return true;
  }
  findSpot(i: number, j: number, w: number, h: number, maxR = 14, ok = (_i: number, _j: number) => true) {
    for (let r = 0; r <= maxR; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
      if (ok(i + a, j + b) && !this.canBuild(i + a, j + b, w, h)) return { i: i + a, j: j + b };
    }
    return null;
  }
  block(i: number, j: number, w: number, h: number, v = 1) { for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) if (inside(i + a, j + b)) this.occ[idx(i + a, j + b)] = v; }
  /** devant la porte : on enlève rochers, arbres, buissons… (sans toucher aux chemins du joueur) */
  clearFront(i: number, j: number, w: number) {
    for (let a = -1; a <= w; a++) for (let b = j - 3; b <= j - 1; b++) for (const ty of ['rock', 'tree', 'bush', 'weed', 'flower', 'shell', 'dig', 'money', 'hole']) {
      const t = this.things.get(this.key(ty, i + a, b)); if (!t) continue; this.scene.remove(t.mesh); this.things.delete(t.key); if (inside(i + a, b) && (ty === 'rock' || ty === 'tree' || ty === 'bush')) this.occ[idx(i + a, b)] = 0; }
    this.decor?.clearRect?.(this.at(i - 1, j - 1).x - 1, this.at(i, j - 1).z - 0.5, this.at(i + w, j - 3).x + 1, this.at(i, j - 3).z + 0.5);
  }
  /** retire arbres, rochers et buissons d'une zone (sous un bâtiment et sa bordure) */
  clearSolids(i: number, j: number, w: number, h: number, types = ['rock', 'tree', 'bush', 'stump', 'fruit']) {
    for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) for (const ty of types) {
      const t = this.things.get(this.key(ty, i + a, j + b)); if (!t) continue; this.scene.remove(t.mesh); this.things.delete(t.key); if (inside(i + a, j + b) && this.occ[idx(i + a, j + b)] === 1) this.occ[idx(i + a, j + b)] = 0; }
  }
  clearArea(i: number, j: number, w: number, h: number) {
    for (let a = -1; a <= w; a++) for (let b = -1; b <= h; b++) for (const ty of ['flower', 'weed', 'shell', 'dig', 'money', 'hole', 'path', 'special']) {
      if ((a < 0 || b < 0 || a >= w || b >= h) && ty !== 'special') continue; const t = this.things.get(this.key(ty, i + a, j + b)); if (t) { this.scene.remove(t.mesh); this.things.delete(t.key); }
    }
    const p0 = toWorld(i, j), p1 = toWorld(i + w - 1, j + h - 1);
    this.decor?.clearRect(p0.x - 0.6, p1.z - 0.6, p1.x + 0.6, p0.z + 0.6);
  }
  makeBuilding(kind, id, i, j, opts = {}) {
    const [w, h] = BSIZE[kind] ?? [3, 3];
    if (kind !== 'aeroport' && kind !== 'hydravion' && !this.terrainOk(i, j, w, h, kind === 'camping')) {
      e: for (let r = 1; r < 40; r++)
        for (let a = -r; a <= r; a++)
          for (let b = -r; b <= r; b++)
            if (Math.max(Math.abs(a), Math.abs(b)) === r && this.terrainOk(i + a, j + b, w, h, kind === 'camping')) {
              ((i += a), (j += b));
              break e;
            }
    }
    let g,
      name = '';
    if (kind === 'mairie') ((g = townHall2()), (name = 'Mairie'), this.flags.push(g.getObjectByName('flag')));
    else if (kind === 'tente') ((g = mayorTent3()), (name = 'Mairie (tente provisoire)'), this.flags.push(g.getObjectByName('flag')));
    else if (kind === 'boutique') ((g = shopFront()), (name = 'Boutique'));
    else if (kind === 'musee') ((g = D.museeFacade(museumBuilding())), g.scale.setScalar(0.75), (name = 'Musée'));
    else if (kind === 'camping' && (this.edits['camping:lvl'] ?? 0) >= 2) ((g = receptionCamping()), (name = 'Camping – Réception'));
    else if (kind === 'camping') {
      ((g = tent(this.season === 'hiver' ? 5933792 : 15769680, this.edits['camping:lvl'] ?? 0)), (name = 'Camping'));
      const fl = g.getObjectByName('flame');
      fl && ((fl.userData.bs = fl.scale.clone()), this.flames.push(fl));
    } else
      ((g = maison26(
        playerHouse(ROOFS[((opts as any).color ?? 0) % ROOFS.length], (opts as any).facade ?? [...String(id)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % 4),
        (opts as any).tier26,
        ROOFS[((opts as any).color ?? 0) % ROOFS.length],
        (opts as any).facade ?? 3,
        LOOKS[(opts as any).villager],
      )),
        (name = (opts as any).villager ? 'Maison de ' + (VILLAGERS.find((v) => v.id === (opts as any).villager)?.name ?? '') : 'Maison de ' + ((opts as any).ownerName ?? 'joueur')));
    let frontZ = NaN;
    if (kind === 'mairie' || kind === 'boutique') {
      const ref = museumWidth(),
        sz = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
      (g.scale.multiplyScalar(ref / Math.max(sz.x, 0.1)), (frontZ = new THREE.Box3().setFromObject(g).max.z));
    }
    (this.clearArea(i, j, w, h),
      this.clearFront(i, j, w),
      this.clearSolids(i - 1, j - 1, w + 2, h + 2),
      this.clearSolids(i - 2, j - 2, w + 4, h + 4, ['tree']),
      g.traverse((o) => { if (/^(FL2?|BU)_/.test(o.name)) o.traverse((c) => { c.name = ''; }); }),   // fleurs et buissons décoratifs : fondus avec le bâtiment (bien moins d'objets à dessiner)
      bakeStatic(g));
    const pos = this.at(i, j, w, h);
    if (this.season === 'hiver' && !this.theme) snowRoof(g, pos.y);
    matiereMurs(g, pos.y, kind === 'musee' ? 0.5 : 1, this.season === 'hiver' && !this.theme);
    (g.position.copy(pos),
      this.scene.add(g),
      this.block(i, j, w, h, 3),
      kind !== 'aeroport' &&
        kind !== 'hydravion' &&
        flattenTerrain(pos.x - w / 2 - 0.3, pos.z - h / 2 - 0.3, pos.x + w / 2 + 0.3, pos.z + h / 2 + 1.8, pos.y, 1.4));
    const door = new THREE.Vector3(pos.x, pos.y, pos.z + h / 2 + 0.7);
    (kind === 'camping' && door.set(pos.x, pos.y, pos.z + ((this.edits['camping:lvl'] ?? 0) >= 2 ? h / 2 + 0.6 : 2.08)),
      isNaN(frontZ) || (door.z = pos.z + Math.min(frontZ, h / 2) + 0.6),
      kind === 'tente' && door.set(pos.x, pos.y, pos.z + 2.4),
      kind === 'house' && door.set(pos.x, pos.y, pos.z + 2.3));
    if (LOOKS[(opts as any).villager]) this.solids.push({ x0: pos.x + BOITE.x - BOITE.r, x1: pos.x + BOITE.x + BOITE.r, z0: pos.z + BOITE.z - BOITE.r, z1: pos.z + BOITE.z + BOITE.r, y: 0, tag: id } as any);
    const b = { id: id, name: name, kind: kind, i: i, j: j, w: w, h: h, door: door, group: g, owner: (opts as any).owner, villager: (opts as any).villager };
    return (
      ((b as any).look = `${(opts as any).facade}:${(opts as any).color}:${(opts as any).tier26}`),
      this.buildings.push(b),
      kind === 'camping' && queueMicrotask(() => this.buildCampArea()),
      (kind === 'mairie' || kind === 'musee' || kind === 'boutique') && this.publicDecor(b),
      b
    );
  }
  /** toutes les lumières chaudes de la nuit : lampes posées allumées, lanternes des façades, fenêtres (voir lueurs.ts) */
  lueurs(): Lueur[] {
    const L: Lueur[] = [], add = (x: number, y: number, z: number, r: number, k: number, halo = 0) => L.push({ x, y, z, r, k, halo });
    for (const l of this.lamps) if (l.light.intensity > 0) { const p = l.light.position, haut = p.y - heightAt(p.x, p.z); add(p.x, p.y, p.z, Math.min(7, 3.6 + haut * 1.5), 1.15, Math.min(0.95, 0.45 + haut * 0.2)); }
    for (const b of this.buildings) { const p = b.group.position, d = b.door; if (b.kind === 'hydravion') continue;
      if (b.kind === 'house') { for (const s of [-1, 1]) { add(p.x + s * 0.63, p.y + 1.36, p.z + 1.62, 4.6, 0.55, 0.42); add(p.x + s * 1.95, p.y + 1.0, p.z, 2.8, 0.42); } add(p.x, p.y + 1.0, p.z - 1.9, 2.8, 0.42); continue; }
      if (b.kind === 'aeroport') for (const [x, z] of [[-6.1, 5.6], [6.1, 5.6], [6.1, -3.6]]) add(p.x + x, p.y + 2.15, p.z + z, 6.5, 1.1, 0.8);
      for (const s of [-1, 1]) add(d.x + s * 0.9, p.y + 1.75, d.z - 0.25, 5.6, 0.55);
      if (b.kind !== 'camping' && b.kind !== 'aeroport') { const w = b.w / 2; for (const s of [-1, 1]) { add(p.x + s * (w - 1), p.y + 1.3, d.z - 0.3, 3.4, 0.25); add(p.x + s * (w + 0.6), p.y + 1.3, p.z, 3.4, 0.4); } }
    }
    for (const q of this.lanternes) add(q.x, q.y, q.z, 4.6, 0.9, 0.6);
    for (const o of this.objsLumineux()) { const p = o.mesh.position; for (const [x, y, z, r, k, halo] of ECLAIRE[o.k.replace(/_(rouge|vert)$/, '')]) { const a = o.mesh.rotation.y, c = Math.cos(a), n = Math.sin(a); add(p.x + x * c + z * n, p.y + y, p.z - x * n + z * c, r, k, halo); } }
    return L;
  }
  /** feux allumés, manèges, distributeur, lanternes de tente et de pont : ils éclairent aussi autour d'eux */
  objsLumineux() { const R: any[] = []; for (const o of this.objs.values()) if (ECLAIRE[o.k.replace(/_(rouge|vert)$/, '')] && (!/feu_de_camp|barbecue/.test(o.k) || (this.edits['fire22:' + o.id] ?? !o.k.includes('barbecue')))) R.push(o); return R; }
  /** change dès qu'une lampe est posée, déplacée, allumée ou éteinte */
  cleLueurs() { let c = this.lanternes.length + '|'; for (const o of this.objsLumineux()) c += o.id + o.i + ',' + o.j + ',' + o.r + ';'; for (const l of this.lamps) if (l.light.intensity > 0) c += l.light.position.x.toFixed(1) + ',' + l.light.position.z.toFixed(1) + ';'; for (const b of this.buildings) c += b.id + b.group.position.x + ',' + b.group.position.z + ';'; return c; }
  lanternes: { x: number; y: number; z: number; tag: string }[] = [];
  /** parvis médiéval devant la mairie, le musée et la boutique : piliers de pierre à lanterne de part et d'autre de l'entrée, murets bas en pierre avec jardinières fleuries */
  /** parvis pavé devant un bâtiment public : peint dans le sol, un chemin posé par le joueur passe par-dessus */
  parvis = new Map<string, { id: string; style: string }>();
  private paverParvis(b: any) {
    const c = toCell(b.door.x, b.door.z), style = b.kind === 'boutique' ? 'paves_ocre' : 'pierre_taillee', d = PATHS[style];
    for (let n = 0; n < 5; n++) for (let i = c.i - 4; i <= c.i + 4; i++) {
      const j = b.j - 1 - n, ecart = Math.abs(this.at(i, j).x - b.door.x); if (!inside(i, j) || ecart > (n < 2 ? 2.6 : n < 4 ? 1.6 : 0.6)) continue;
      const k = idx(i, j), cle = i + ',' + j; if ((cell[k] !== 'grass' && cell[k] !== 'sand') || this.occ[k] === 3 || this.parvis.has(cle) || Math.abs(this.at(i, j).y - b.group.position.y) > 0.25) continue;
      this.parvis.set(cle, { id: b.id, style }); if (!this.things.has(this.key('path', i, j))) paintPath(i, j, d.color, d.color2, d.pat ?? 0);
      const w = this.things.get(this.key('weed', i, j)); if (w) { this.scene.remove(w.mesh); this.things.delete(w.key); }
    }
  }
  private retirerParvis(id: string) { for (const [cle, p] of this.parvis) if (p.id === id) { this.parvis.delete(cle); const [i, j] = cle.split(',').map(Number); if (!this.things.has(this.key('path', i, j))) paintPath(i, j, null); } }
  publicDecor(b) {
    this.paverParvis(b);
    if (b.kind === 'boutique') return;
    const G = new THREE.Group();
    G.name = 'parvis';
    const c = b.group.position,
      fz = c.z + b.h / 2 + 0.45,
      y = c.y,
      half = b.w / 2;
    wallMat('pierre', 14209216, 1, 1);
    const cap = M(12103840, 0.8),
      iron = M(2894378, 0.5),
      solid = (x, z, hw, hd) => this.solids.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd, y: 0, tag: b.id });
    for (const sx of [-1, 1]) {
      const px = c.x + sx * 1.75,
        pil = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.15, 0.36), wallMat('pierre', 14209216, 0.36, 1.15));
      (pil.position.set(px, y + 0.575, fz),
        (pil.castShadow = true),
        G.add(pil),
        G.add(box(cap, px, y + 1.17, fz, 0.46, 0.08, 0.46)),
        G.add(box(cap, px, y + 0.04, fz, 0.46, 0.08, 0.46)));
      const lan = new THREE.Group();
      lan.add(box(iron, 0, 0, 0, 0.24, 0.04, 0.24));
      for (const [a, b2] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ])
        lan.add(box(iron, a * 0.1, 0.16, b2 * 0.1, 0.025, 0.3, 0.025));
      const gl = box(
        new THREE.MeshStandardMaterial({ color: 16769696, emissive: 16756816, emissiveIntensity: 0.9, transparent: true, opacity: 0.9 }),
        0,
        0.16,
        0,
        0.17,
        0.26,
        0.17,
      );
      lan.add(gl);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 4), iron);
      ((roof.rotation.y = Math.PI / 4),
        (roof.position.y = 0.39),
        lan.add(roof),
        lan.position.set(px, y + 1.23, fz),
        this.lanternes.push({ x: px, y: y + 1.4, z: fz, tag: b.id }),
        G.add(lan),
        solid(px, fz - 0.26, 0.32, 0.61));
      const x0 = c.x + sx * 2.2,
        x1 = c.x + sx * Math.max(2.9, half - 0.2),
        len = Math.abs(x1 - x0);
      if (len < 0.5) continue;
      const mx = (x0 + x1) / 2,
        wall = new THREE.Mesh(new THREE.BoxGeometry(len, 0.5, 0.42), wallMat('pierre', 14209216, len, 0.5));
      (wall.position.set(mx, y + 0.25, fz),
        (wall.castShadow = true),
        G.add(wall),
        G.add(box(cap, mx, y + 0.53, fz, len + 0.06, 0.06, 0.5)),
        G.add(box(M(5913126, 0.95), mx, y + 0.58, fz, len - 0.1, 0.05, 0.3)),
        G.add(
          flowerRow(
            x0 + sx * 0.15,
            x1 - sx * 0.15,
            y + 0.58,
            fz,
            Math.max(2, Math.round(len / 0.35)),
            b.id.length * 7 + (sx > 0 ? 3 : 0),
            [15756920, 16765024, 16777215, 13148400, 15769680],
            0.45,
          ),
        ),
        solid(mx, fz, len / 2 + 0.05, 0.25));
    }
    matiereMurs(G, y, 0.7, this.season === 'hiver' && !this.theme);
    (this.scene.add(G), (b.extra = G));
  }
  /** espace du camping : clôture de corde sur piquets autour du camping (3 tailles), arche d'entrée en bois avec lanternes */
  campArea?: THREE.Group;
  buildCampArea() {
    this.solids = this.solids.filter((cj) => cj.tag !== 'campPerimeter');
    this.campArea && (this.scene.remove(this.campArea), (this.campArea = undefined));
    const cb = this.buildings.find((b) => b.kind === 'camping');
    if (!cb) return;
    const half = [7.5, 8.75, 10][this.edits['camping:size'] ?? 0] ?? 7.5,
      c = cb.group.position,
      y0 = c.y,
      G = new THREE.Group();
    G.name = 'campArea';
    const look22 = this.edits['camping:style'] ?? 0,
      wood = M([9067062, 0x784c35, 0x315849][look22], 0.85),
      rope = M([15259824, 0xc49160, 0xe5d5a5][look22], 0.9),
      dark = M(6176290, 0.85),
      okAt = (x, z) => {
        const { i: ci, j: y } = toCell(x, z);
        if (!inside(ci, y)) return false;
        const t = cell[idx(ci, y)];
        return (t !== 'grass' && t !== 'sand' && t !== 'ramp') || Math.abs(heightAt(x, z) - y0) > 0.5
          ? false
          : !this.buildings.some((b) => b !== cb && Math.abs(b.group.position.x - x) < b.w / 2 + 0.6 && Math.abs(b.group.position.z - z) < b.h / 2 + 0.6);
      },
      step = 1.25;
    let pts = [],
      front = half,
      best = -Infinity;
    const avoid = [...this.objs.values()]
      .filter((o) => Math.abs(o.mesh.position.x - c.x) < half + 5 && Math.abs(o.mesh.position.z - c.z) < half + 5 && !/rug|tapis|paves|chemin/.test(o.k))
      .map((o) => new THREE.Box3().setFromObject(o.mesh));
    const rocks29 = [...this.things.values()]
      .filter((o) => o.type === 'rock' && Math.abs(o.mesh.position.x - c.x) < half + 2 && Math.abs(o.mesh.position.z - c.z) < half + 2)
      .map((o) => new THREE.Box3().setFromObject(o.mesh).expandByScalar(0.24));
    const clear26 = (k2, b2, X = k2, Z = b2) =>
      !avoid.some(
        (k) => Math.min(k2, X) < k.max.x + 0.74 && Math.max(k2, X) > k.min.x - 0.74 && Math.min(b2, Z) < k.max.z + 0.74 && Math.max(b2, Z) > k.min.z - 0.74,
      );

    for (let L = half; L >= Math.max(2.5, cb.w / 2 + 0.1); L -= step)
      for (let H = half; H >= Math.max(2.5, cb.w / 2 + 0.1); H -= step)
        for (let B = half; B >= Math.max(2.5, cb.h / 2 + 0.1); B -= step)
          for (let F = half; F >= Math.max(3.75, cb.h / 2 + 0.5); F -= step) {
            let pts_ = [];
            for (let gl = -L; gl < H; gl += step) pts_.push([c.x + gl, c.z - B]);
            for (let z = -B; z < F; z += step) pts_.push([c.x + H, c.z + z]);
            for (let x = H; x > -L; x -= step) pts_.push([c.x + x, c.z + F]);
            for (let z = F; z > -B; z -= step) pts_.push([c.x - L, c.z + z]);
            let score =
              (L + H) * (F + B) -
              1000 *
                pts_.filter(
                  ([x, z]) => !okAt(x, z) || rocks29.some((sg) => x > sg.min.x - 0.625 && x < sg.max.x + 0.625 && z > sg.min.z - 0.625 && z < sg.max.z + 0.625),
                ).length;
            if (score > best) {
              best = score;
              pts = pts_;
              front = F;
            }
          }
    const gate = (k, z) => Math.abs(z - (c.z + front)) < 0.1 && Math.abs(k - c.x) < 1.22,
      ok = pts.map(([k, z]) => !gate(k, z) && okAt(k, z));
    pts.forEach(([k, z], b) => {
      if (!ok[b]) return;
      const sx = heightAt(k, z);
      G.add(piquet(wood, rope, k, sx, z, look22 === 1 ? [] : [0.62, 0.38], b));
      const x = (b + 1) % pts.length;
      this.solids.push(({ tag: 'campPerimeter', x0: k - 0.105, x1: k + 0.105, z0: z - 0.105, z1: z + 0.105 } as any));
      if (!ok[x]) return;
      const [x2, z2] = pts[x],
        y2 = heightAt(x2, z2);
      this.solids.push(({
        tag: 'campPerimeter',
        x0: Math.min(k, x2) - 0.09,
        x1: Math.max(k, x2) + 0.09,
        z0: Math.min(z, z2) - 0.09,
        z1: Math.max(z, z2) + 0.09,
      } as any));
      for (const hh of [0.62, 0.38]) {
        const a = new THREE.Vector3(k, sx + hh, z),
          z_ = new THREE.Vector3(x2, y2 + hh, z2),
          mid = a.clone().lerp(z_, 0.5);
        mid.y -= 0.05;
        const curve = new THREE.QuadraticBezierCurve3(a, mid, z_);
        if (look22 === 1) {
          const bar = box(rope, (k + x2) / 2, (y2 + sx) / 2 + hh, (z + z2) / 2, 1.25, 0.124, 0.088);
          bar.rotation.y = -Math.atan2(z2 - z, x2 - k);
          G.add(bar);
        } else G.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 6, look22 === 2 ? 0.036 : 0.026, 5, false), rope));
      }
    });
    const gz = c.z + front;
    if (okAt(c.x - 1.3, gz) && okAt(c.x + 1.3, gz)) {
      const k = heightAt(c.x, gz);
      for (const v of [-1, 1]) {
        this.solids.push(({ tag: 'campPerimeter', x0: c.x + v * 1.3 - 0.13, x1: c.x + v * 1.3 + 0.13, z0: gz - 0.13, z1: gz + 0.13 } as any));
      }
      const arche = archeCamping(wood, dark, rope); arche.position.set(c.x, k, gz); G.add(arche);
    }
    bakeStatic(G);
    ((this.campArea = G), this.scene.add(G));
    const rails = this.solids.filter((v) => v.tag === 'campPerimeter');
    for (let rock of [...this.things.values()]) {
      if (rock.type !== 'rock' || Math.abs(rock.mesh.position.x - c.x) > half + 3 || Math.abs(rock.mesh.position.z - c.z) > half + 3) continue;
      let box = new THREE.Box3().setFromObject(rock.mesh).expandByScalar(0.24);
      let hits = (dx, dz) => rails.some((v) => box.min.x + dx < v.x1 && box.max.x + dx > v.x0 && box.min.z + dz < v.z1 && box.max.z + dz > v.z0);
      if (!hits(0, 0)) continue;
      search: for (let radius = 1; radius <= 16; radius++)
        for (let dx = -radius; dx <= radius; dx++)
          for (let dy = -radius; dy <= radius; dy++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
            let i = rock.i + dx,
              j = rock.j + dy;
            if (!inside(i, j) || cell[idx(i, j)] !== 'grass' || this.occ[idx(i, j)]) continue;
            let x = this.at(i, j);
            if (
              Math.max(Math.abs(x.x - c.x), Math.abs(x.z - c.z)) < half + 1 ||
              hits(x.x - rock.mesh.position.x, x.z - rock.mesh.position.z) ||
              this.blocked22(x.x, x.z) ||
              this.solids.some((v) => x.x > v.x0 - 1 && x.x < v.x1 + 1 && x.z > v.z0 - 1 && x.z < v.z1 + 1)
            )
              continue;
            this.things.delete(rock.key);
            if (this.occ[idx(rock.i, rock.j)] === 1) this.occ[idx(rock.i, rock.j)] = 0;
            rock.i = i;
            rock.j = j;
            rock.key = this.key('rock', i, j);
            rock.mesh.position.copy(x);
            this.things.set(rock.key, rock);
            this.occ[idx(i, j)] = 1;
            break search;
          }
    }
    this.align27?.();
  }
  removeBuilding(id: string) { const n = this.buildings.findIndex((b) => b.id === id); if (n < 0) return; const b = this.buildings[n]; const ex = (b as any).extra as THREE.Object3D | undefined; if (ex) this.scene.remove(ex); this.retirerParvis(id); this.solids = this.solids.filter((r: any) => r.tag !== id); this.scene.remove(b.group); this.block(b.i, b.j, b.w, b.h, 0); this.buildings.splice(n, 1); this.lanternes = this.lanternes.filter((q) => q.tag !== id);
    if (b.kind === 'camping' && this.campArea) { this.scene.remove(this.campArea); this.campArea = undefined; }   // la clôture et l'arche partent avec le camping
    this.flags = this.flags.filter((f) => f && !(b.group as any).getObjectById?.(f.id)); }

  // ---------- construction de l'île ----------
  build(theme: Theme | null) {
    this.theme = theme;
    const ground: Ground = (theme?.ground as Ground) ?? 'normal';
    ROCHE.neige = ground === 'snow' || (!theme && this.season === 'hiver');
    this.decor = new Decor(theme ? saisonIle(theme) : this.season, ground, theme ? 7 : 1); this.scene.add(this.decor.group);
    if (!theme) this.buildHome(); else this.buildMystery(theme);
    this.buildSteps();
  }
  /** marches en pierre sur les rampes (plus lisible qu'une pente brune) */
  private buildSteps() {
    const g = new THREE.Group();
    for (const r of getRamps()) g.add(rampDeco35(r)); // lot 35 : marches arrondies + bordures
    this.scene.add(g);
  }
  private buildHome() {
    const R = rngFrom('petite-ile-v3-' + (def.seed ?? 0));
    // au début : seulement la tente des services, sur la place d'arrivée
    // au début : rien n'est construit. Mme Brindille attend sur la place d'arrivée ; c'est le joueur qui choisit où poser la mairie (tente) et sa maison.
    const st = SPOTS.start; const sp = this.findSpot(st.i - 2, st.j - 2, 4, 4) ?? st;
    SPOTS.start = { i: sp.i + 2, j: sp.j - 3 };
    this.buildAirport();
    if (GEN.ramps) this.autoBridges();
    this.addFalls();
    this.northRocks();
    // source de la rivière : quelques rochers moussus en arc, au pied de la falaise
    if (SPOTS.source && !this.theme) { const w = toWorld(SPOTS.source.i, SPOTS.source.j); for (let k = 0; k < 6; k++) { const a = Math.PI * (0.05 + k * 0.18); const r0 = D.rock(k + 3); r0.scale.multiplyScalar(0.55 + (k % 3) * 0.15); r0.position.set(w.x + Math.cos(a) * 1.5, heightAt(w.x + Math.cos(a) * 1.5, w.z - Math.sin(a) * 1.3) - 0.05, w.z - Math.sin(a) * 1.3); r0.rotation.y = k * 1.7; this.scene.add(r0); } }
    this.scatter(R, ['round', 'round', 'fruit', 'fruit', 'cherry', 'pine', 'birch'], 2600);
    this.dailyThings(false);
  }
  buildAirport() {
    const i = SPOTS.airport?.i ?? Math.round(CX - 16);
    let j = Math.round(CY);
    for (; j > 0 && cell[idx(i, j)] !== 'sea';) j--;
    const w = toWorld(i, j + 1),
      zb = w.z - 0.6,
      len = 9,
      bw = boardwalk2(len);
    (bw.position.set(w.x, 0.12, zb), this.scene.add(bw), this.decks.push({ x0: w.x - 0.9, x1: w.x + 0.9, z0: zb - 1.2, z1: zb + len + 0.3, y: 0.24 }));
    for (const sx of [-1, 1]) this.solids.push({ x0: w.x + sx * 1 - 0.14, x1: w.x + sx * 1 + 0.14, z0: zb - 0.4, z1: zb + len + 0.3, y: 0 });
    const zc = zb + len + 4,
      cx = w.x + 4,
      ap = bakeStatic(airport3());
    (ap.position.set(cx, 0.12, zc), this.scene.add(ap));
    {
      let tower = new THREE.Group(),
        red = M(0xcf4f42),
        lime = M(0xffedc9),
        slate = M(0x294251);
      tower.position.set(cx - 11, 0.005, zc + 10);
      tower.add(cyl(slate, 0, -1.7, 0, 2.6, 2.15, 2.24, 14));
      for (let k = 0; k < 5; k++) tower.add(cyl(k % 2 ? red : lime, 0, 0.45 + k * 1.14, 0, 1.32 - k * 0.1, 1.14, 1.22 - k * 0.1, 28));
      for (let k = 0; k < 3; k++) tower.add(box(slate, 0, 1.1 + k * 2.23, 1.27 - k * 0.195, 0.31, 0.52, 0.085));
      tower.add(
        cyl(slate, 0, 6.15, 0, 1.24, 0.18, 1.24, 32),
        cyl(M(0xffdd97, 0.25, { emissive: 0xffae38, emissiveIntensity: 1.55 }), 0, 6.33, 0, 0.66, 1.12, 0.66, 20),
        cyl(red, 0, 7.45, 0, 1.06, 0.79, 0.05, 24),
      );
      for (let k = 0; k < 12; k++) {
        let a = (k * Math.PI) / 6;
        tower.add(cyl(slate, Math.cos(a) * 1.14, 6.32, Math.sin(a) * 1.14, 0.026, 0.55));
        if (k % 2 === 0) tower.add(cyl(slate, Math.cos(a) * 0.67, 6.32, Math.sin(a) * 0.67, 0.04, 1.15));
      }
      let ring = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.04, 6, 36), slate);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 6.87;
      tower.add(ring);
      tower.name = 'Phare du large';
      this.scene.add(tower);
      this.solids.push(({ x0: cx - 13.2, x1: cx - 8.8, z0: zc + 7.8, z1: zc + 12.2 } as any));
    }
    (this.decks.push({ x0: cx - 6.5, x1: cx + 6.5, z0: zc - 4, z1: zc + 6, y: 0.24 }),
      this.decks.push({ x0: cx + 0.35, x1: cx + 1.85, z0: zc + 5.9, z1: zc + 10.9, y: 0.24 }));
    const box_ = (x, z, hw, hd) => this.solids.push({ x0: cx + x - hw, x1: cx + x + hw, z0: zc + z - hd, z1: zc + z + hd, y: 0 });
    (box_(-0.6, -1, 2.8, 1.9),
      box_(3.2, -2.3, 0.6, 0.6),
      box_(2.35, 2.7, 0.7, 0.35),
      box_(3.95, 2.7, 0.7, 0.35),
      box_(-5.6, 2.5, 0.42, 1.05), // jardinières de façade (on passait au travers)
      box_(5.6, 2.5, 0.42, 1.05),
      box_(2.45, 5.79, 0.12, 0.12), // poteau du panneau « Embarquement »
      box_(6.05, 4, 0.45, 0.5),
      box_(4.75, -3.5, 0.65, 0.35),
      box_(5.75, -2.2, 0.55, 0.12),
      box_(-6.1, 5.6, 0.25, 0.25),
      box_(6.1, 5.6, 0.25, 0.25),
      box_(6.1, -3.6, 0.25, 0.25),
      box_(5.9, 0.65, 0.45, 1.1),
      box_(-6.65, 1, 0.25, 5),
      box_(6.65, 1, 0.25, 5),
      box_(-2.95, 6.15, 3.55, 0.25),
      box_(4.55, 6.15, 1.95, 0.25),
      box_(0.25, 8.5, 0.12, 2.6),
      box_(1.95, 8.5, 0.12, 2.6),
      box_(1.1, 11, 0.9, 0.12),
      box_(-5.95, -4.15, 0.55, 0.25),
      box_(1.75, -4.15, 4.75, 0.25));
    const door = new THREE.Vector3(cx - 0.6, 0.24, zc + 0.8 + 0.7);
    this.buildings.push({ id: 'aeroport', name: 'Aéroport', kind: 'aeroport', i: i, j: j, w: 1, h: 1, door: door, group: ap, inDir: { x: 0, z: -1 }, doorHalf: 0.7 } as any);
    const pl = ap.getObjectByName('plane');
    pl && this.planes.push(pl);
    const sk = ap.getObjectByName('sock');
    sk && this.socks.push(sk);
    const pr = ap.getObjectByName('prop');
    pr && this.props.push(pr);
  }
  private buildMystery(t: Theme) {
    const R = rngFrom('myst-' + t.id + '-' + today());
    // ponton d'arrivée avec l'hydravion
    const d = SPOTS.dock; let j = d.j + 6; while (j > 0 && cell[idx(d.i, j)] !== 'sea') j--;
    const w = toWorld(d.i, j + 1); const dk = new THREE.Group(); const bw = D.boardwalk2(4); dk.add(bw); const pl0 = P.seaplane(0x4a96dc); pl0.position.set(-2.6, -0.5, 3.2); pl0.name = 'plane'; dk.add(pl0); dk.position.set(w.x, 0.08, w.z - 0.4); this.scene.add(dk);
    this.decks.push({ x0: w.x - 1, x1: w.x + 1, z0: w.z - 1.2, z1: w.z + 3.6, y: 0.15 });
    const pl = dk.getObjectByName('plane'); if (pl) this.planes.push(pl);
    this.buildings.push({ id: 'hydravion', name: 'Hydravion', kind: 'hydravion', i: d.i, j, w: 1, h: 1, door: new THREE.Vector3(w.x, 0.15, w.z + 2.6), group: dk });
    SPOTS.arrive = { i: d.i, j: j + 3 };
    this.reperes(t);
    this.scatter(R, t.trees, 1300);
    // spécialités : bambous en bosquets, fleurs rares en massifs d'une même couleur (avant : tout éparpillé au hasard)
    const massifs: { i: number; j: number; it: number }[] = [], nbM = t.id === 'bambou' ? 7 : 9;
    if (t.id === 'bambou' || t.id === 'fleurs') for (let q = 0; q < 3000 && massifs.length < nbM; q++) { const i = Math.floor(R() * W), jj = Math.floor(R() * H); if (inside(i, jj) && this.flat(i, jj) && massifs.every((m) => Math.hypot(m.i - i, m.j - jj) > 8)) massifs.push({ i, j: jj, it: massifs.length % 5 }); }
    for (const [kind, n] of t.specials) for (let c = 0, tries = 0; c < n && tries < 4000; tries++) {
      const m = (kind === 'bamboo' || kind === 'rareflower') && massifs.length ? massifs[c % massifs.length] : null, ray = 1 + 3 * Math.sqrt(R()), an = R() * Math.PI * 2;
      const i = m ? Math.round(m.i + Math.cos(an) * ray) : Math.floor(R() * W), jj = m ? Math.round(m.j + Math.sin(an) * ray) : Math.floor(R() * H); if (!inside(i, jj)) continue; const k = idx(i, jj);
      if (kind === 'coconut') { if (cell[k] === 'sand' && this.free(i, jj) && coastAt(toWorld(i, jj).x, toWorld(i, jj).z) > 1.3) { this.addTree(i, jj, 'palm', 'coco'); c++; } continue; }
      if (!this.flat(i, jj)) continue;
      if (kind === 'bamboo') { if (!this.neighFree(i, jj, 1)) continue; this.addTree(i, jj, 'bamboo'); c++; }   // une case libre autour : on circule dans le bosquet
      else if (kind === 'rock') { this.addRock(i, jj, c); c++; }
      else { this.addSpecial(kind, i, jj, m ? () => (m.it + 0.5) / 5 : R); c++; }
    }
    this.dailyThings(true);
  }
  /** grands repères propres à chaque île de voyage (mêmes endroits pour tout le monde, chaque jour) */
  private reperes(t: Theme) {
    const R = rngFrom('reperes-' + t.id), pris: [number, number][] = [];
    /** cherche une place plate et libre de w × h cases (une case de passage autour), loin des autres repères et de l'arrivée */
    const poser = (n: number, w: number, h: number, ecart: number, fait: (k: number) => THREE.Object3D, sol: 'grass' | 'sand' = 'grass', apres?: (i: number, j: number, m: THREE.Object3D) => void) => {
      for (let c = 0, q = 0; c < n && q < 6000; q++) { const i = Math.floor(R() * W), j = Math.floor(R() * H); let ok = pris.every(([a, b]) => Math.hypot(a - i, b - j) > ecart) && Math.hypot(SPOTS.arrive!.i - i, SPOTS.arrive!.j - j) > 5;
        const bd = sol === 'sand' ? 0 : 1; for (let a = -bd; ok && a < w + bd; a++) for (let b = -bd; ok && b < h + bd; b++) ok = this.flat(i + a, j + b, sol);
        if (ok && sol === 'sand') { const p = toWorld(i, j); ok = coastAt(p.x, p.z) > 0.6; } if (!ok) continue;
        const m = fait(c); this.prop('repere', i, j, m, w, h); pris.push([i, j]); apres?.(i, j, m); c++; } };
    const feu = (y: number) => (_i: number, _j: number, m: THREE.Object3D) => { this.lanternes.push({ x: m.position.x, y: m.position.y + y, z: m.position.z, tag: 'repere' }); };
    if (t.id === 'fossiles') poser(2, 6, 3, 12, () => I.squelette());
    if (t.id === 'champignons') poser(9, 2, 2, 6, (k) => { const m = I.champignons(k); m.rotation.y = R() * 6.28; m.scale.multiplyScalar(0.88); return m; });
    if (t.id === 'givree') { poser(1, 3, 4, 9, () => I.igloo()); poser(9, 2, 2, 5, (k) => { const m = I.cristaux(k); m.rotation.y = R() * 6.28; m.scale.multiplyScalar(0.8 + R() * 0.45); return m; }); }
    if (t.id === 'bambou') poser(7, 1, 1, 7, () => I.lanterne(), 'grass', feu(1.06));
    if (t.id === 'fleurs') { poser(2, 3, 1, 10, () => I.arche(), 'grass', (i, j) => { this.occ[idx(i + 1, j)] = 0; }); poser(16, 1, 1, 3, (k) => windy(I.buissonFleuri(k, false), 0.03, 0.8)); }
    if (t.id === 'tropicale') { poser(1, 3, 2, 6, () => { return I.barque(); }, 'sand', (_i, _j, m) => { const p = m.position, d = (dx: number, dz: number) => heightAt(p.x + dx, p.z + dz); m.rotation.set(-Math.atan2(d(0, 0.8) - d(0, -0.8), 1.6), 0, Math.atan2(d(1.1, 0) - d(-1.1, 0), 2.2)); m.position.y = Math.min(p.y, (d(1.1, 0) + d(-1.1, 0) + d(0, 0.8) + d(0, -0.8)) / 4); }); poser(14, 1, 1, 3, (k) => windy(I.buissonFleuri(k, true), 0.03, 0.8)); poser(16, 1, 1, 2.5, (k) => { const m = I.grandesFeuilles(k); m.rotation.y = R() * 6.28; m.scale.multiplyScalar(0.85 + R() * 0.3); return windy(m, 0.05, 0.9); }); }
  }
  scatter(R, kinds, n) {
    const fruits = ['peche', 'pomme', 'orange', 'poire', 'citron'],
      near = (i, j) => SPOTS.start && Math.hypot(i - SPOTS.start.i, j - SPOTS.start.j) < 7,
      treeAt = [...this.things.values()].filter((t) => t.type === 'tree').map((t) => [t.i, t.j]);
    for (let t = 0; t < n; t++) {
      const i = Math.floor(R() * W),
        j = Math.floor(R() * H);
      if (!inside(i, j)) continue;
      const k = idx(i, j),
        wp = toWorld(i, j);
      if (cell[k] === 'sand' && coastAt(wp.x, wp.z) > 1.2 && R() < 0.012 && this.flat(i, j, 'sand') && this.clearAround(i, j, 1) && !this.theme) {
        this.addRock(i, j, t);
        continue;
      }
      if (cell[k] === 'sand' && coastAt(wp.x, wp.z) > 1.4 && R() < 0.07 && this.flat(i, j, 'sand') && this.clearAround(i, j, 2)) {
        this.addTree(i, j, 'palm', R() < 0.6 ? 'coco' : undefined);
        continue;
      }
      if (
        !this.flat(i, j) ||
        !this.neighFree(i, j, 2) ||
        near(i, j) ||
        R() > (level[k] === 1 ? 0.3 : 0.5) ||
        treeAt.some(([a, b]) => (a - i) * (a - i) + (b - j) * (b - j) < 8)
      )
        continue;
      treeAt.push([i, j]);
      let kind = kinds[Math.floor(R() * kinds.length)];
      if ((level[k] >= 2 && R() < 0.45 && kinds.includes('pine') && (kind = 'pine'), kind === 'banana')) {
        this.addTree(i, j, 'banana', 'banane');
        continue;
      }
      if (kind === 'bamboo') {
        this.addTree(i, j, 'bamboo');
        continue;
      }
      this.addTree(i, j, kind, kind === 'fruit' ? fruits[Math.floor(R() * fruits.length)] : kind === 'cherry' ? 'cerise' : undefined);
    }
    for (let t = 0, c = 0; t < 6e3 && c < (this.theme ? 16 : 32); t++) {
      const i = Math.floor(R() * W),
        j = Math.floor(R() * H);
      inside(i, j) && this.flat(i, j) && this.neighFree(i, j, 1) && !near(i, j) && (this.addRock(i, j, c), c++);
    }
    const fc = this.theme?.id === 'fleurs' || this.theme?.ground === 'snow' ? [] : [16743080, 16773242, 16777215, 16751194, 13148400];
    for (let t = 0; t < 1200; t++) {
      const i = Math.floor(R() * W),
        j = Math.floor(R() * H);
      if (!this.flat(i, j) || near(i, j) || this.things.has(this.key('flower', i, j)) || this.things.has(this.key('weed', i, j))) continue;
      const r = R();
      if (r < 0.22 && fc.length && (this.season !== 'hiver' || this.theme)) {
        const sp = FLOWER_SPECIES[(Math.floor(i / 9) * 5 + Math.floor(j / 9) * 3 + 7) % FLOWER_SPECIES.length],
          c = sp.base[Math.floor(R() * sp.base.length)],
          it = 'fl_' + sp.id + '_' + c;
        this.addFlower(i, j, itemDef(it).color, it);
      } else if (r < 0.3) this.addWeed(i, j);
      else if (r < 0.315 && !this.theme && this.neighFree(i, j, 1)) this.addBerry(i, j, R() < 0.5 ? 'fraise' : 'framboise');
      else if (
        r < 0.36 &&
        !this.theme &&
        [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([a, b]) => inside(i + a, j + b) && ['river', 'pond'].includes(cell[idx(i + a, j + b)]))
      ) {
        const pb = pebbles(i * 31 + j);
        (pb.position.copy(this.at(i, j)),
          this.scene.add(pb),
          this.things.set(this.key('pebble', i, j), { key: this.key('pebble', i, j), type: 'pebble', i: i, j: j, mesh: pb, data: {} }));
      } else if (r < 0.34) {
        const b = bush();
        (b.position.copy(this.at(i, j)),
          (b.rotation.y = R() * 6),
          this.scene.add(b),
          (this.occ[idx(i, j)] = 1),
          this.things.set(this.key('bush', i, j), { key: this.key('bush', i, j), type: 'bush', i: i, j: j, mesh: b, data: {} }));
      }
    }
  }
  prop(type: string, i: number, j: number, mesh: THREE.Object3D, w: number, h: number) { mesh.position.copy(this.at(i, j, w, h)); this.scene.add(mesh); this.block(i, j, w, h); const t = { key: this.key(type, i, j), type, i, j, mesh, data: {} }; this.things.set(t.key, t); return t; }
  addRock(i: number, j: number, n: number) { const r = cell[idx(i, j)] === 'sand' ? N.natureRock(n + i, 'shore') : D.rock(n + i); r.position.copy(this.at(i, j)); r.rotation.y = n; this.scene.add(r); this.occ[idx(i, j)] = 1; this.things.set(this.key('rock', i, j), { key: this.key('rock', i, j), type: 'rock', i, j, mesh: r, data: { n } }); }
  addTree(i: number, j: number, kind: string, fruit?: string) {
    const key = this.key('tree', i, j);
    let t: THREE.Object3D; const se = this.theme ? saisonIle(this.theme) : this.season;
    if (kind === 'bamboo') t = P.bamboo(i + j);
    else if (kind === 'banana') t = P.bananaTree();
    else t = D.tree(kind, se as any, i * 7 + j * 3, fruit);
    P.bakeStatic(t); windy(t, kind === 'palm' || kind === 'bamboo' || kind === 'banana' ? 0.09 : 0.055, 3, (n) => !/trunk|tronc|fruit/i.test(n)); const p = this.at(i, j); t.position.copy(p); t.rotation.y = (i * 7 + j * 3) % 6;
    this.scene.add(t); this.occ[idx(i, j)] = 1;
    { // 22/12 : chaque fruit de l'arbre a la même taille visible qu'au sol (FRUIT_SIZE), quelle que soit l'échelle de l'arbre
      const fg = kind === 'pine' ? null : t.getObjectByName('fruits');
      if (fg) { t.updateMatrixWorld(true); for (const f of fg.children) { const sz = new THREE.Box3().setFromObject(f).getSize(new THREE.Vector3()), m = Math.max(sz.x, sz.y, sz.z); if (m > 1e-3) f.scale.multiplyScalar(P.FRUIT_SIZE / m); } } }
    this.things.set(key, { key, type: 'tree', i, j, mesh: t, data: { kind, fruit } });
  }
  addBerry(i: number, j: number, fruit: 'fraise' | 'framboise') { const key = this.key('berry', i, j); const picked = this.edits['picked:' + i + ',' + j] === today(); const m = N.berryBush(fruit, i * 7 + j, !picked && this.season !== 'hiver'); windy(m, 0.03, 0.8); m.position.copy(this.at(i, j)); m.rotation.y = i + j; this.scene.add(m); this.occ[idx(i, j)] = 1; this.things.set(key, { key, type: 'berry', i, j, mesh: m, data: { fruit } }); }
  /** une seule plante par case : la nouvelle remplace la mauvaise herbe */
  private clearPlant(i: number, j: number, types: string[]) { for (const ty of types) { const t = this.things.get(this.key(ty, i, j)); if (t) { this.scene.remove(t.mesh); this.things.delete(t.key); } } }
  addFlower(i: number, j: number, color: number, item?: string) {
    this.clearPlant(i, j, ['weed']);
    const key = this.key('flower', i, j); const f = D.flowerModel(color, i * 7 + j, flowerSpecies(item)); if (item) f.scale.setScalar(1.2); windy(f, 0.05, 0.6); f.position.copy(this.at(i, j)); this.scene.add(f);
    this.things.set(key, { key, type: 'flower', i, j, mesh: f, data: { color, item: item ?? (color === 0xfff07a ? 'fleur_jaune' : color === 0xffffff ? 'fleur_blanche' : 'fleur_rose') } });
  }
  addWeed(i: number, j: number) { if (this.edits['path:' + i + ',' + j] || this.parvis.has(i + ',' + j) || this.things.has(this.key('flower', i, j))) return; const key = this.key('weed', i, j); const m = D.weed(i + j); windy(m, 0.06, 0.5); m.rotation.y = i; m.position.copy(this.at(i, j)); this.scene.add(m); this.things.set(key, { key, type: 'weed', i, j, mesh: m, data: {} }); }
  addSpecial(kind: string, i: number, j: number, R: () => number) {
    this.clearPlant(i, j, ['weed', 'flower']);
    let mesh: THREE.Object3D, item = '';
    if (kind === 'shoot') { mesh = D.digStar(); item = 'pousse'; }
    else if (kind === 'mushroom') { item = R() < 0.1 ? 'champi_rare' : R() < 0.5 ? 'champi_rouge' : 'champi_brun'; mesh = groundItem(item, itemDef(item)); }
    else if (kind === 'crystal') { item = 'cristal'; mesh = groundItem(item, itemDef(item)); }
    else if (kind === 'snowflake') { item = 'flocon'; mesh = groundItem(item, itemDef(item)); this.spinners.push(mesh); }
    else if (kind === 'rareflower') { item = ['rose_bleue', 'tulipe_noire', 'lys_dore', 'fleur_rose', 'fleur_jaune'][Math.floor(R() * 5)]; this.addFlower(i, j, itemDef(item).color!, item); return; }
    else return;
    mesh.position.copy(this.at(i, j)); this.scene.add(mesh);
    const key = this.key(kind === 'shoot' ? 'dig' : 'special', i, j);
    this.things.set(key, { key, type: kind === 'shoot' ? 'dig' : 'special', i, j, mesh, data: { item } });
  }
  dailyThings(mystery: boolean) {
    const r = rngFrom(today() + (this.theme?.id ?? 'home'));
    let shells = 0, digs = 0; const nDig = mystery ? (this.theme?.id === 'fossiles' ? 14 : 6) : 5;
    const pool = this.theme ? this.theme.dig : ['fossile', 'ammonite', 'dent', 'trilobite', 'fossile', 'cadeau'];
    for (let n = 0; n < 6000 && (shells < 14 || digs < nDig); n++) {
      const i = Math.floor(r() * W), j = Math.floor(r() * H); if (!inside(i, j)) continue; const k = idx(i, j);
      if (cell[k] === 'sand' && shells < 14 && this.flat(i, j, 'sand') && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inside(i + a, j + b) && cell[idx(i + a, j + b)] === 'sea')) {   // coquillages au ras de l'eau
        const kind = r() < 0.12 ? 'conque' : r() < 0.3 ? 'etoile' : 'coquillage';
        const key = this.key('shell', i, j); if (this.things.has(key)) continue;
        const s = groundItem(kind, itemDef(kind)); s.position.copy(this.at(i, j)); s.rotation.y = r() * 6; this.scene.add(s);
        this.things.set(key, { key, type: 'shell', i, j, mesh: s, data: { kind } }); shells++;
      } else if (digs < nDig && this.flat(i, j) && this.neighFree(i, j, 1)) {
        const key = this.key('dig', i, j); if (this.things.has(key)) continue;
        // bien visible : pas sous / derrière un arbre (la caméra regarde vers le nord), pas collé à un bâtiment
        { const wp = this.at(i, j); let hidden = false; for (const t of this.things.values()) { if (t.type !== 'tree' && t.type !== 'rock') continue; const dx = t.mesh.position.x - wp.x, dz = t.mesh.position.z - wp.z; if (Math.hypot(dx, dz) < 2.6 || (dz > 0 && dz < 4.5 && Math.abs(dx) < 1.6)) { hidden = true; break; } } if (hidden) continue; }
        const d = D.digStar(); d.position.copy(this.at(i, j)); this.scene.add(d);
        this.things.set(key, { key, type: 'dig', i, j, mesh: d, data: { item: pool[digs % pool.length] } }); digs++;
      }
    }
    if (!mystery) for (let n = 0; n < 2000; n++) {
      const i = Math.floor(r() * W), j = Math.floor(r() * H);
      if (this.flat(i, j)) { const key = this.key('money', i, j); const m = D.moneyStar(); this.glows.push(m); m.position.copy(this.at(i, j)); this.scene.add(m); this.things.set(key, { key, type: 'money', i, j, mesh: m, data: {} }); break; }
    }
    const rocks = [...this.things.values()].filter((t) => t.type === 'rock'); if (rocks.length) rocks[Math.floor(r() * rocks.length)].data.money = true;
  }

  // ---------- modifications (synchronisées entre joueurs) ----------
  applyEdit(key, v) {
    this.edits[key] = v;
    const ci = key.indexOf(':'),
      type = key.slice(0, ci),
      rest = key.slice(ci + 1);
    if (type === 'bld') {
      const cur = this.buildings.find((b) => b.id === rest);
      if (
        (cur && v && cur.i === v.i && cur.j === v.j && cur.look === `${v.facade}:${v.color}:${v.tier26}`) ||
        (rest === 'tente' && this.buildings.some((b) => b.kind === 'mairie'))
      )
        return;
      if ((cur && this.removeBuilding(rest), (rest === 'mairie' || (v && v.kind === 'mairie')) && v && this.removeBuilding('tente'), !v)) {
        this.onBuilt(null);
        return;
      }
      const b = this.makeBuilding(v.kind, rest, v.i, v.j, v);
      this.onBuilt(b);
      return;
    }
    if (type === 'obj') {
      let rebuild = v?.k?.includes('tente') || this.objs.get(rest)?.k.includes('tente');
      this.setObj(rest, v);
      if (rebuild && this.campArea) this.buildCampArea();
      return;
    }
    if (type === 'camping' && (rest === 'size' || rest === 'style')) {
      this.buildCampArea();
      return;
    }
    if (type === 'camping') {
      const cb = this.buildings.find((b) => b.kind === 'camping');
      if (cb) {
        const bv = this.edits['bld:' + cb.id];
        if ((this.removeBuilding(cb.id), bv)) {
          const nb = this.makeBuilding('camping', cb.id, bv.i, bv.j, bv);
          this.onBuilt(nb);
        }
      }
      return;
    }
    if (type === 'lure') {
      const old = this.things.get(key);
      old && (this.scene.remove(old.mesh), this.things.delete(key));
      return;
    }
    if (type === 'bridge') {
      if (v?.removed22) {
        let old = this.things.get(key);
        if (!old) return;
        this.scene.remove(old.mesh);
        this.things.delete(key);
        this.bridgeList = this.bridgeList.filter((b) => b.key !== key);
        for (let index of old.cells22 || [])
          if (this.occ[index] === 2) {
            this.occ[index] = 0;
            this.occY[index] = 0;
          }
      } else if (v && !this.things.has(key)) this.addBridge(key, v);
      return;
    }
    const [si, sj] = rest.split(',').map(Number),
      t = this.things.get(key);
    if (type === 'tree') {
      const tr = this.things.get(this.key('tree', si, sj));
      if (v === 'stump' && tr && tr.data.kind !== 'stump') {
        this.scene.remove(tr.mesh);
        const s = souche3d(tr.data.kind);
        (s.position.copy(tr.mesh.position), this.scene.add(s), (tr.mesh = s), (tr.data.kind = 'stump'));
      }
      v === 'none' && tr && (this.scene.remove(tr.mesh), this.things.delete(tr.key), (this.occ[idx(si, sj)] = 0));
    }
    if (
      (type === 'shook' &&
        (v === 'fini' || daysSince(v) < 3) &&
        // les fruits restants tombent (au lieu de disparaître), aussi chez l'autre joueur
        ((window as any).__ileDuoDrops?.() && (this as any).__shookLocal !== si + ',' + sj ? this.things.get(this.key('tree', si, sj))?.mesh.getObjectByName('fruits')?.removeFromParent() : (window as any).__ileFruitFall?.(this, this.things.get(this.key('tree', si, sj))?.mesh.getObjectByName('fruits'))),   // à deux, ce sont les vrais fruits tombés qui arrivent (objets partagés)
      type === 'picked' && v === today())
    )
      for (const ty of ['shell', 'dig', 'money', 'special']) {
        const th = this.things.get(this.key(ty, si, sj));
        th && (this.scene.remove(th.mesh), this.things.delete(th.key));
      }
    if (type === 'gone' && v)
      for (const ty of ['flower', 'weed', 'bush']) {
        const th = this.things.get(this.key(ty, si, sj));
        th && (this.scene.remove(th.mesh), this.things.delete(th.key), ty === 'bush' && (this.occ[idx(si, sj)] = 0));
      }
    if (type === 'hole')
      if (v) {
        if (!this.things.has(key)) {
          const h = hole();
          (h.position.copy(this.at(si, sj)), this.scene.add(h), this.things.set(key, { key: key, type: 'hole', i: si, j: sj, mesh: h, data: {} }));
        }
      } else t && (this.scene.remove(t.mesh), this.things.delete(key));
    if (type === 'path') {
      const old = this.things.get(key);
      if ((old && (this.scene.remove(old.mesh), this.things.delete(key)), old?.data?.painted && paintPath(si, sj, null), v)) {
        const wd = this.things.get(this.key('weed', si, sj));
        wd && (this.scene.remove(wd.mesh), this.things.delete(wd.key));
      }
      const pv = !v && this.parvis.get(si + ',' + sj); if (pv) { const d = PATHS[pv.style]; paintPath(si, sj, d.color, d.color2, d.pat ?? 0); }
      if (v && PATHS[v]) {
        const d = PATHS[v];
        paintPath(si, sj, d.color, d.color2, d.pat ?? 0);
        const m = new THREE.Group();
        (this.scene.add(m), this.things.set(key, { key: key, type: 'path', i: si, j: sj, mesh: m, data: { kind: v, painted: true } }));
      } else if (v) {
        const p = pathTile(v);
        (p.position.copy(this.at(si, sj)), this.scene.add(p), this.things.set(key, { key: key, type: 'path', i: si, j: sj, mesh: p, data: { kind: v } }));
      }
    }
    if (type === 'fence') {
      const old = this.things.get(key);
      if ((old && (this.scene.remove(old.mesh), this.things.delete(key), (this.occ[idx(si, sj)] = 0)), v)) {
        const f = fence();
        (f.position.copy(this.at(si, sj)),
          (f.rotation.y = v === 'v' ? Math.PI / 2 : 0),
          this.scene.add(f),
          (this.occ[idx(si, sj)] = 1),
          this.things.set(key, { key: key, type: 'fence', i: si, j: sj, mesh: f, data: {} }));
      }
      for (const [a, b] of [
        [si, sj],
        [si + 1, sj],
        [si - 1, sj],
        [si, sj + 1],
        [si, sj - 1],
      ]) {
        let p = this.things.get('fence:' + a + ',' + b);
        if (!p) continue;
        let group = p.mesh;
        group.clear();
        group.rotation.y = 0;
        let sides = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].filter(([x, y]) => this.things.has('fence:' + (a + x) + ',' + (b + y)));
        if (!sides.length)
          sides =
            this.edits[p.key] === 'v'
              ? [
                  [0, 1],
                  [0, -1],
                ]
              : [
                  [1, 0],
                  [-1, 0],
                ];
        clotureBois(group, sides);
      }
    }
    if (type === 'plant') {
      const old = this.things.get(key);
      if ((old && (this.scene.remove(old.mesh), this.things.delete(key), this.occ[idx(si, sj)] === 1 && (this.occ[idx(si, sj)] = 0)), v)) {
        if (v.kind === 'veg') {
          const age = Date.now() - v.t,
            st = age > VEG_GROW_MS ? 2 : age > VEG_GROW_MS / 2 ? 1 : 0,
            m = vegMesh(v.veg, st);
          (m.position.copy(this.at(si, sj)),
            this.scene.add(m),
            this.things.set(key, { key: key, type: 'plant', i: si, j: sj, mesh: m, data: { ...v, stage: st } }));
          return;
        }
        if (v.kind === 'bush') {
          const m = bush();
          (m.position.copy(this.at(si, sj)),
            (m.rotation.y = si),
            this.scene.add(m),
            (this.occ[idx(si, sj)] = 1),
            this.things.set(key, { key: key, type: 'plant', i: si, j: sj, mesh: m, data: v }));
          return;
        }
        const grown = Date.now() - v.t > 10 * 60 * 1e3;
        if (grown && v.kind === 'tree') {
          this.addTree(si, sj, 'fruit', v.fruit);
          return;
        }
        if (grown && v.kind === 'palm') {
          this.addTree(si, sj, 'palm', 'coco');
          return;
        }
        if (grown && v.kind === 'bamboo') {
          this.addTree(si, sj, 'bamboo');
          return;
        }
        if (grown && v.kind === 'flower') {
          this.addFlower(si, sj, itemDef(v.item).color ?? 16743080, v.item);
          return;
        }
        const m = v.kind === 'flower' ? flower(itemDef(v.item).color ?? 16743080) : sapling();
        (v.kind === 'flower' && m.scale.setScalar(0.5),
          m.position.copy(this.at(si, sj)),
          this.scene.add(m),
          this.things.set(key, { key: key, type: 'plant', i: si, j: sj, mesh: m, data: v }),
          v.kind !== 'flower' && (this.occ[idx(si, sj)] = 1));
      }
    }
  }
  objCells(k: string, i: number, j: number, r: number) { const d = D.objDef(k); let w = d?.w ?? 1, h = d?.h ?? 1; if (r % 1 !== 0) { const m = Math.max(w, h); w = h = m; } else if (Math.round(r) % 2) [w, h] = [h, w]; return { w, h }; }
  canPlaceObj(k, i, j, r, ignore) {
    const { w: w, h: h } = this.objCells(k, i, j, r);
    if (!this.layout26 && /g_tente|g_tipi/.test(k) && inside(i, j) && inside(i + w - 1, j + h - 1)) {
      let cache = (this.tentBox26 ??= new Map()),
        key = k + ':' + r;
      if (!cache.has(key)) {
        let tent = objDef(k).make();
        tent.rotation.y = (-r * Math.PI) / 2;
        cache.set(key, new THREE.Box3().setFromObject(tent));
      }
      let b = cache
        .get(key)
        .clone()
        .translate(this.at(i, j, w, h))
        .expandByScalar(0.62);
      if (this.solids.some((v) => v.tag === 'campPerimeter' && b.min.x < v.x1 && b.max.x > v.x0 && b.min.z < v.z1 && b.max.z > v.z0))
        return 'Laisse un espace entre la toile et la clôture.';
    }
    for (let a = 0; a < w; a++)
      for (let b = 0; b < h; b++) {
        if (!inside(i + a, j + b)) return "Hors de l'île.";
        let q22 = toWorld(i + a, j + b);
        if (
          !this.layout26 &&
          this.solids.some((b) => b.tag === 'campPerimeter' && q22.x > b.x0 - 0.54 && q22.x < b.x1 + 0.54 && q22.z > b.z0 - 0.54 && q22.z < b.z1 + 0.54)
        )
          return 'Éloigne cet objet de la clôture.';
        const q = idx(i + a, j + b),
          c = cell[q];
        if (c === 'sand') return 'Le sable ne tient pas : construis sur l\'herbe.';
        if (c !== 'grass') return c === 'cliff' || c === 'ramp' ? 'Pas sur une pente.' : "Pas dans l'eau.";
        if (this.occ[q] === 4 && this.objAt.get(q) !== ignore) return 'Il y a déjà un objet ici.';
        if (this.occ[q] && this.occ[q] !== 4) return 'Quelque chose gêne ici.';
      }
    let hmin = 99,
      hmax = -99;
    for (let a = -1; a <= w; a++)
      for (let b = -1; b <= h; b++) {
        if (!inside(i + a, j + b)) return 'Trop près du bord.';
        const c = cell[idx(i + a, j + b)];
        if (isWater(idx(i + a, j + b)) || c === 'river' || c === 'sea' || c === 'pond') return "Trop près de l'eau.";
        if (c === 'cliff') return 'Trop près du bord de la falaise.';
        const y = heightAt(this.at(i + a, j + b).x, this.at(i + a, j + b).z);
        ((hmin = Math.min(hmin, y)), (hmax = Math.max(hmax, y)));
      }
    return hmax - hmin > 0.35 ? "Le sol n'est pas assez plat ici." : '';
  }
  setObj(id, v) {
    const old = this.objs.get(id);
    if (old && v && old.k === v.k && old.i === v.i && old.j === v.j && old.r === v.r && old.mesh.parent && old.mesh.visible) return;   // rien n'a changé : on ne recrée pas l'objet (ni sa lumière)
    if (old) {
      this.anims = this.anims.filter((a) => {
        let b = a.o;
        while (b && b !== old.mesh) b = b.parent;
        return !b;
      });
      this.hives = this.hives.filter((a) => a !== old.mesh);
      this.scene.remove(old.mesh);
      for (let a = 0; a < old.w; a++)
        for (let b = 0; b < old.h; b++) {
          const q = idx(old.i + a, old.j + b);
          this.objAt.get(q) === id && (this.objAt.delete(q), (this.occ[q] = 0));
        }
      this.objs.delete(id);
      const fi = this.fountains.indexOf(old.mesh);
      (fi >= 0 && this.fountains.splice(fi, 1), (this.lamps = this.lamps.filter((l) => (l.mesh !== old.mesh ? true : (this.scene.remove(l.light), false)))));
    }
    if (!v) return;
    const def0 = objDef(v.k);
    if (!def0) return;
    const { w: w, h: h } = this.objCells(v.k, v.i, v.j, v.r),
      mesh = def0.make(),
      p = this.at(v.i, v.j, w, h);
    mesh.position.copy(p);
    if (v.k === 'o_statue_cerf') this.clearSolids(v.i - 1, v.j - 1, w + 2, h + 2, ['tree', 'bush', 'stump', 'fruit']);
    if (!mesh.userData.bord && /cloture|treillis|grille|muret|haie|bambou|barriere|palissade|fence|corde/.test(v.k)) {
      let size = new THREE.Box3().setFromObject(mesh).getSize(new THREE.Vector3());
      if (size.x > 0.05) mesh.scale.x *= (Math.max(w, h) * 1.01) / size.x;
    }
    if (v.k.includes('barbecue')) {
      let top = mesh.userData.grille ? mesh.userData.grille * mesh.scale.y : new THREE.Box3().setFromObject(mesh).max.y - p.y;
      for (let j = -1; j <= 1; j++) {
        let fire = sph(M(j ? 0xff862c : 0xffdd52, 0.5, { emissive: 0xff6200, emissiveIntensity: 1 }), j * 0.095, top + 0.035, 0, 0.065, 0.13, 0.06);
        fire.name = 'flame';
        mesh.add(fire);
      }
    }
    ((mesh.rotation.y = (-v.r * Math.PI) / 2),
      this.scene.add(mesh),
      v.k === 'o_fontaine' && ((mesh.userData.id29 = id), this.fountains.push(mesh)),
      (this.anims = this.anims.filter((l) => l.o.parent)),
      (this.lamps = this.lamps.filter((c) => (c.mesh.parent ? true : (this.scene.remove(c.light), false)))));
    const glow = [];
    if (
      (mesh.traverse((bb) => {
        const kind = (bb.name || '').split('_')[0];
        (['water', 'jet', 'sway', 'flame', 'flameb', 'flamec'].includes(kind) &&
          ((bb.userData.bs = bb.scale.clone()),
          (bb.userData.br = bb.rotation.clone()),
          (bb.userData.by = bb.position.y),
          this.anims.push({ o: bb, kind: kind, ph: Math.random() * 6 })),
          kind === 'lamp' && (bb as any).isMesh && (((bb as any).material = (bb as any).material.clone()), glow.push(bb)));
      }),
      glow.length)
    ) {
      mesh.updateMatrixWorld(true);
      const k = new THREE.Box3();
      for (const m of glow) k.expandByObject(m);
      const ctr = k.getCenter(new THREE.Vector3());
      ctr.y -= 0.15;
      const L = new THREE.PointLight(16754768, 0, 8, 1.7);
      (L.position.copy(ctr), this.scene.add(L), this.lamps.push({ id: id, light: L, glow: glow, mesh: mesh }));
    }
    if (v.k.startsWith('o_ruche') && hasModel('BEE')) {
      for (let a = 0; a < 4; a++) {
        const b = rawModel('BEE');
        ((b.name = 'bee'),
          (b.userData = { ph: a * 1.6 + Math.random(), r: 0.35 + Math.random() * 0.25, h: 0.55 + Math.random() * 0.45, sp: 1.6 + Math.random() * 0.8 }),
          mesh.add(b));
      }
      this.hives.push(mesh);
    }
    this.clearArea(v.i, v.j, w, h);
    for (let h_ = 0; h_ < w; h_++)
      for (let b = 0; b < h; b++) {
        const q = idx(v.i + h_, v.j + b);
        ((this.occ[q] = 4), this.objAt.set(q, id));
      }
    mesh.updateWorldMatrix(true, true);
    let fires = [];
    mesh.traverse((q) => {
      if (/^flame|^fire/.test(q.name) || (q as any).isPointLight) fires.push(q);
    });
    this.objs.set(id, ({ fires, id: id, k: v.k, i: v.i, j: v.j, r: v.r, w: w, h: h, mesh: mesh } as any));
  }
  /** objet qui tombe et rebondit (fruit, minerai…) */
  drop(id, from, to, n = 1) {
    {
      const c0 = toCell(to.x, to.z),
        // cases occupées autour du point d'arrivée, calculées une seule fois (avant : tout l'inventaire de l'île parcouru pour chaque case testée)
        near = new Set<number>(),
        _n = (() => { for (const t of this.things.values()) if (t.type !== 'flower' && t.type !== 'weed' && Math.abs(t.i - c0.i) <= 4 && Math.abs(t.j - c0.j) <= 4) near.add(t.i * 100000 + t.j); })(),
        busy = (i, j) =>
          !inside(i, j) ||
          this.occ[idx(i, j)] ||
          isWater(idx(i, j)) ||
          cell[idx(i, j)] === 'sea' ||
          cell[idx(i, j)] === 'cliff' ||
          this.drops.some((d) => (d as any).ci === i && (d as any).cj === j && d.t < 9) ||
          near.has(i * 100000 + j);
      let best = null,
        bd = 1e9;
      for (let r = 0; r <= 3 && !best; r++)
        for (let a = -r; a <= r; a++)
          for (let b = -r; b <= r; b++) {
            if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
            const i = c0.i + a,
              j = c0.j + b;
            if (busy(i, j)) continue;
            const w = toWorld(i, j),
              d = Math.hypot(w.x - to.x, w.z - to.z);
            d < bd && ((bd = d), (best = [i, j]));
          }
      if (best) {
        const p = this.at(best[0], best[1]);
        ((to = new THREE.Vector3(p.x, p.y + 0.1, p.z)), (this._lastDropCell = best));
      }
    }
    const def0 = itemDef(id),
      m = worldItem(id, def0);
    (m.position.copy(from),
      this.scene.add(m),
      this.drops.push(({
        mesh: m,
        id: id,
        n: n,
        vy: 3.2,
        t: 0,
        key: from.x + ',' + to.x + ',' + Math.random(),
        ci: this._lastDropCell?.[0],
        cj: this._lastDropCell?.[1],
        to: to.clone(),
        from: from.clone(),
        upright: def0.kind === 'furniture' || id === 'cadeau',
      } as any)));
    m.traverse((o: any) => { if (o.isMesh) o.castShadow = true; });
  }
  /** pont posé sur une rivière : {x0,z0,x1,z1} en monde */
  /** petits ponts posés d'office sur les rivières, pour passer d'un côté de l'île à l'autre */
  autoBridges() {
    const placed = [];
    let n = 0;
    for (const r of rivers) {
      let since = 999,
        along = 0;
      const total = r.pts.slice(1).reduce((acc, p, q) => acc + Math.hypot(p[0] - r.pts[q][0], p[1] - r.pts[q][1]), 0);
      if (!(total < 14))
        for (let k = 0; k < r.pts.length - 1; k++) {
          const [au, av] = r.pts[k],
            [bu, bv] = r.pts[k + 1],
            L = Math.hypot(bu - au, bv - av);
          for (let t = 0; t < L; t += 1) {
            if (((since += 1), (along += 1), since < 17 || along < Math.min(15, total * 0.4) || total - along < Math.min(11, total * 0.34))) continue;
            const u = au + (bu - au) * (t / L),
              v = av + (bv - av) * (t / L),
              w0 = toWorld(0, 0),
              cx = w0.x - 0.5 + u,
              cz = w0.z + 0.5 - v;
            if (coastAt(cx, cz) < 9 || placed.some((p) => Math.hypot(p.x - cx, p.z - cz) < 17) || !waterAt(cx, cz)) continue;
            {
              const y0 = waterAt(cx, cz).y;
              let fall = false;
              for (let a = 0; a < 16 && !fall; a++)
                for (let rr = 1; rr <= 6.5 && !fall; rr += 0.5) {
                  const q = waterAt(cx + Math.cos(a * 0.39) * rr, cz + Math.sin(a * 0.39) * rr);
                  q && Math.abs(q.y - y0) > 0.25 && (fall = true);
                }
              if (fall) continue;
            }
            {
              let lo = 99,
                hi = -99;
              for (let a = 0; a < 12; a++)
                for (const rr of [2, 4]) {
                  const qx = cx + Math.cos(a * 0.52) * rr,
                    qz = cz + Math.sin(a * 0.52) * rr;
                  if (waterAt(qx, qz)) continue;
                  const h = heightAt(qx, qz);
                  ((lo = Math.min(lo, h)), (hi = Math.max(hi, h)));
                }
              if (hi - lo > 0.6) continue;
            }
            let px = 0,
              pz = 0,
              s0 = -1,
              s1 = -1,
              best = 99;
            for (let k = 0; k < 4; k++) {
              const ax = Math.cos((k * Math.PI) / 4),
                az = Math.sin((k * Math.PI) / 4);
              let e0 = -1,
                e1 = -1;
              for (let d = 0; d <= 7; d += 0.1)
                (e0 < 0 && !waterAt(cx - ax * d, cz - az * d) && (e0 = d), e1 < 0 && !waterAt(cx + ax * d, cz + az * d) && (e1 = d));
              e0 >= 0 && e1 >= 0 && e0 + e1 < best && ((best = e0 + e1), (px = ax), (pz = az), (s0 = e0), (s1 = e1));
            }
            if (
              s0 < 0 ||
              s1 < 0 ||
              s0 + s1 > 6 ||
              Math.abs(s0 - s1) > 1.6 ||
              ![1, -1].every((sign) =>
                [1, 2.4, 3.8].every((dist) => [-1, 0, 1].some((shift) => waterAt(cx - pz * sign * dist + px * shift, cz + px * sign * dist + pz * shift))),
              )
            )
              continue;
            const a = { x: cx - px * (s0 + 0.7), z: cz - pz * (s0 + 0.7) },
              b = { x: cx + px * (s1 + 0.7), z: cz + pz * (s1 + 0.7) };
            if (!(
              Math.abs(heightAt(a.x, a.z) - heightAt(b.x, b.z)) > 0.19 ||
              ![a, b].every((q) => {
                const c = toCell(q.x, q.z);
                return inside(c.i, c.j) && cell[idx(c.i, c.j)] === 'grass';
              })
            )) {
              let key26 = 'bridge:auto' + n++;
              let cx_ = (a.x + b.x) * 0.5,
                cz_ = (a.z + b.z) * 0.5;
              let spans26 = [-1, 1].every((dir) =>
                [1, 2, 3, 4, 5, 6, 7, 8].every((dist) =>
                  [-2, -1, 0, 1, 2].some((shift) => {
                    let b = toCell(cx_ - pz * dist * dir + px * shift, cz_ + px * dist * dir + pz * shift);
                    return inside(b.i, b.j) && cell[idx(b.i, b.j)] === 'river';
                  }),
                ),
              );
              if (
                (SPOTS.source && Math.hypot(cx_ - toWorld(SPOTS.source.i, SPOTS.source.j).x, cz_ - toWorld(SPOTS.source.i, SPOTS.source.j).z) < 14) ||
                !spans26 ||
                rivers.some((q) => [q.pts[0], (q.pts as any).at(-1)].some(([a, b]) => Math.hypot(w0.x - 0.5 + a - cx_, w0.z + 0.5 - b - cz_) < 8.5))
              ) {
                n--;
                continue;
              }
              for (const q of [a, b]) {
                const c = toCell(q.x, q.z);
                this.clearArea(c.i - 1, c.j - 1, 3, 3);
              }
              (this.addBridge(key26, { x0: +a.x.toFixed(2), z0: +a.z.toFixed(2), x1: +b.x.toFixed(2), z1: +b.z.toFixed(2) }),
                placed.push({ x: cx, z: cz }),
                (since = 0));
            }
          }
        }
    }
  }
  setGrid(on: boolean) { GRID_U.value = on ? 1 : 0; }
  bridgeList: { key: string; x0: number; z0: number; dx: number; dz: number; len: number; y: number }[] = [];
  addBridge(key, v) {
    let cells22 = new Set();
    const len = Math.hypot(v.x1 - v.x0, v.z1 - v.z0),
      y = Math.max(heightAt(v.x0, v.z0), heightAt(v.x1, v.z1), (waterAt((v.x0 + v.x1) / 2, (v.z0 + v.z1) / 2)?.y ?? -5) + 0.045) + 0.08,
      br = (bridge as any)(len);
    (br.position.set((v.x0 + v.x1) / 2, y, (v.z0 + v.z1) / 2), (br.rotation.y = -Math.atan2(v.z1 - v.z0, v.x1 - v.x0)), this.scene.add(br));
    const dx = (v.x1 - v.x0) / len,
      dz = (v.z1 - v.z0) / len;
    this.bridgeList.push({ key: key, x0: v.x0, z0: v.z0, dx: dx, dz: dz, len: len, y: y });
    for (let t = 0; t <= len; t += 0.25)
      for (let s = -0.9; s <= 0.9; s += 0.3) {
        const x = v.x0 + dx * t - dz * s,
          z = v.z0 + dz * t + dx * s,
          { i: i, j: j } = toCell(x, z);
        if (!inside(i, j)) continue;
        const k = idx(i, j),
          u = (t / len) * 2 - 1;
        (cells22.add(k), (this.occ[k] = 2), (this.occY[k] = Math.max(this.occY[k] || -9, y + 0.55 * (1 - u * u) + 0.01)));
      }
    const ci = toCell((v.x0 + v.x1) / 2, (v.z0 + v.z1) / 2);
    this.things.set(key, { key: key, type: 'bridge', cells22, i: ci.i, j: ci.j, mesh: br, data: v });
  }

  /** un point où l'on peut se tenir, au plus près de (x,z) */
  standNear(x: number, z: number) {
    for (let r = 0; r < 12; r += 0.5) for (let a = 0; a < 6.28; a += 0.5) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; const h = heightAt(px, pz); let s = this.canStand(px, pz, h, false); if (!s.ok && s.y > h) s = this.canStand(px, pz, s.y, false);   // ponton ou pont : on se tient dessus, pas au fond de l'eau
      if (s.ok) return new THREE.Vector3(px, s.y, pz); if (r === 0) break; }
    // rien autour (pleine mer) : on revient au point d'arrivée de l'île, jamais sous l'eau
    { const d = SPOTS.start, q = d && this.at(d.i, d.j); if (q && this.canStand(q.x, q.z, q.y, false).ok) return q; }
    return new THREE.Vector3(x, heightAt(x, z), z);
  }
  // ---------- déplacements ----------
  /** y a-t-il un chemin posé à cet endroit ? */
  pathAt(x: number, z: number) { const { i, j } = toCell(x, z); return this.things.has(this.key('path', i, j)); }
  /** le joueur peut-il se tenir en (x,z) ? (rivières interdites, mer seulement avec combinaison, falaises bloquées) */
  cellAt(x: number, z: number) { const { i, j } = toCell(x, z); return inside(i, j) ? cell[idx(i, j)] : null; }
  /** rectangle réellement occupé par les murs d'un bâtiment (tout ce qui dépasse 30 cm du sol), un peu élargi ; gardé en cache */
  wallRect(b: any): { x0: number; x1: number; z0: number; z1: number } | null {
    if (b._wall && b._wall.g === b.group) return b._wall.r;
    const g = b.group; if (!g) return null;
    g.updateMatrixWorld(true);
    const box = new THREE.Box3(), v = new THREE.Vector3(), y0 = g.position.y + 0.3;
    g.traverse((o: any) => {
      if (!o.isMesh || !o.visible || !o.geometry) return;
      const gb = o.geometry.boundingBox || (o.geometry.computeBoundingBox(), o.geometry.boundingBox);
      for (const xx of [gb.min.x, gb.max.x]) for (const yy of [gb.min.y, gb.max.y]) for (const zz of [gb.min.z, gb.max.z]) {
        v.set(xx, yy, zz).applyMatrix4(o.matrixWorld); if (v.y > y0) box.expandByPoint(v);
      }
    });
    if (box.isEmpty()) return null;
    const r = { x0: box.min.x - 0.08, x1: box.max.x + 0.08, z0: box.min.z - 0.08, z1: box.max.z + 0.08 };
    // maisons des habitants : murs et objets posés contre la façade, sans compter la boîte aux lettres (elle a sa propre collision)
    if (LOOKS[b.villager]) { const p = g.position; r.x0 = p.x - 1.64; r.x1 = p.x + 1.64; r.z1 = p.z + 1.8; }
    // modèle pas encore complet (chargement) : on garde toutes les cases, sans mémoriser
    if ((r.x1 - r.x0) * (r.z1 - r.z0) < 0.6 * b.w * b.h) return null;
    b._wall = { g, r };
    return r;
  }
  canStand(x, z, fromY, swimOk, probe27 = false) {
    if (!probe27 && this.blocked22(x, z)) return { ok: false, y: 0, swim: false };
    for (const r of this.solids) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return { ok: false, swim: false, y: 0 };
    for (const r of this.decks) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return { ok: Math.abs(fromY - r.y) < 0.7, swim: false, y: r.y };
    for (const b of this.bridgeList) {
      const rx = x - b.x0,
        rz = z - b.z0,
        t = rx * b.dx + rz * b.dz,
        sd = Math.abs(-rx * b.dz + rz * b.dx);
      if (!(t < -0.3 || t > b.len + 0.3 || sd > 1.35)) {
        if (sd < 0.46) {
          const u = Math.max(-1, Math.min(1, (t / b.len) * 2 - 1)),
            by = b.y + 0.55 * (1 - u * u) + 0.01,
            gy = heightAt(x, z),
            yy = t < 0.2 || t > b.len - 0.2 ? Math.max(by, gy) : by;
          return { ok: Math.abs(yy - fromY) < 0.6, swim: false, y: yy };
        }
        if (t > -0.25 && t < b.len + 0.25) return { ok: false, swim: false, y: 0 };
      }
    }
    const { i: i, j: j } = toCell(x, z);
    if (!inside(i, j)) return { ok: false, swim: false, y: 0 };
    const k = idx(i, j);
    if (this.occ[k] === 2 && waterAt(x, z)) return { ok: false, swim: false, y: 0 };
    if (this.occ[k] === 3) {
      let camp = this.buildings.find((t) => t.kind === 'camping' && i >= t.i && i < t.i + t.w && j >= t.j && j < t.j + t.h);
      if (!camp) {
        // Bâtiment : on bloque sur ses vrais murs et non sur toutes ses cases (avant : « mur invisible » de 40 à 70 cm autour de la mairie, du musée, de la boutique…)
        const bd = this.buildings.find((t) => i >= t.i && i < t.i + t.w && j >= t.j && j < t.j + t.h),
          r = bd && this.wallRect(bd);
        if (!r || (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1)) return { ok: false, swim: false, y: 0 };
      } else if ((this.edits['camping:lvl'] ?? 0) >= 2) {
        const r = this.wallRect(camp); if (!r || (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1)) return { ok: false, swim: false, y: 0 };
      } else if ((Math.abs(camp.group.position.x - x) < 1.63 && Math.abs(camp.group.position.z - z) < 1.59))
        return { ok: false, swim: false, y: 0 };
    }
    if (this.occ[k] === 1) return { ok: false, swim: false, y: 0 };
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const [ty, R] of [
          // un arbre, un rocher ou un buisson ne bloque que SA case (demandé le 21/12) : cercle de 0,5 m = demi-case, le feuillage peut dépasser
          ['tree', 0.5],
          ['rock', 0.5],
          ['bush', 0.5],
          ['berry', 0.5], // buissons à baies : on ne passe plus au travers
        ]) {
          const t = this.things.get(this.key((ty as any), i + a, j + b));
          if (t && (((((((Math.hypot(t.mesh.position.x - x, t.mesh.position.z - z) as any) < R) as any)) as any)) as any)) return { ok: false, swim: false, y: 0 };
        }
    const w = waterAt(x, z);
    if (w && w.kind !== 'mer') return { ok: false, swim: false, y: 0 };
    if (w && w.kind === 'mer') return !swimOk || coastAt(x, z) < -9 ? { ok: false, swim: false, y: 0 } : { ok: Math.abs(fromY - SEA_Y) < 0.9, swim: true, y: SEA_Y };
    const y = heightAt(x, z),
      g = Math.max(Math.abs(heightAt(x + 0.18, z) - heightAt(x - 0.18, z)), Math.abs(heightAt(x, z + 0.18) - heightAt(x, z - 0.18))) / 0.36;
    let onRamp = false;
    if (g > 0.4) {
      const q = worldToUV(x, z);
      for (const r of getRamps()) {
        const dx = r.u1 - r.u0,
          dy = r.v1 - r.v0,
          L2 = dx * dx + dy * dy || 1,
          b = ((q.u - r.u0) * dx + (q.v - r.v0) * dy) / L2;
        if (!(b < -0.15 || b > 1.15) && Math.abs((q.u - r.u0) * dy - (q.v - r.v0) * dx) / Math.sqrt(L2) < r.w * 0.5 + 0.3) {
          onRamp = true;
          break;
        }
      }
    }
    const beach =
      cell[k] === 'sand' ||
      (cell[k] === 'grass' &&
        (this.cellAt(x + 0.6, z) === 'sand' || this.cellAt(x - 0.6, z) === 'sand' || this.cellAt(x, z + 0.6) === 'sand' || this.cellAt(x, z - 0.6) === 'sand'));
    // pas de « fausse pente » : si aucune falaise n'est visible autour (même niveau, pas de case falaise), une pente douce se marche (bots : 207 blocages sans contour)
    let noCliff = false;
    if (g > 0.42 && g <= 0.9 && !onRamp && !beach) { noCliff = true; for (let a = -1; a <= 1 && noCliff; a++) for (let b = -1; b <= 1; b++) { if (!inside(i + a, j + b)) { noCliff = false; break; } const q = idx(i + a, j + b); if (cell[q] === 'cliff' || cell[q] === 'ramp' || level[q] !== level[k]) { noCliff = false; break; } } }
    return g > (onRamp ? 1.1 : beach || noCliff ? 0.9 : 0.42) || Math.abs(y - fromY) > 0.5 ? { ok: false, swim: false, y: y } : { ok: true, swim: false, y: y };
  }
  nearWater(x: number, z: number, dir: THREE.Vector3): { kind: 'mer' | 'riviere' | 'etang'; p: THREE.Vector3 } | null {
    for (let d = 1.4; d <= 3.4; d += 0.4) {
      const px = x + dir.x * d, pz = z + dir.z * d; const { i, j } = toCell(px, pz); if (inside(i, j) && this.occ[idx(i, j)] === 2) continue;
      if (this.decks.some((r) => px > r.x0 && px < r.x1 && pz > r.z0 && pz < r.z1)) continue;
      const w = waterAt(px, pz); if (w) return { kind: w.kind, p: new THREE.Vector3(px, w.y, pz) };
    }
    return null;
  }
  /** cascades : un rideau d'eau strié qui descend + de l'écume ronde au pied, à chaque marche de la rivière */
  falls: THREE.Mesh[] = [];
  fallT = { value: 0 };
  addFalls() {
    const found = [];
    for (let j = 1; j < H - 1; j++)
      for (let i = 1; i < W - 1; i++) {
        const k = idx(i, j);
        if (cell[k] === 'river')
          for (const [di, dj] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const k2 = idx(i + di, j + dj);
            (cell[k2] === 'river' || cell[k2] === 'sea' || cell[k2] === 'pond') &&
              level[k2] < level[k] &&
              (cell[k2] !== 'sea' ||
                [
                  [1, 0],
                  [-1, 0],
                  [0, 1],
                  [0, -1],
                ].some(([a, b2]) => cell[idx(i + a, j + b2)] === 'cliff')) &&
              found.every((f) => Math.hypot(f.i - i, f.j - j) > 3) &&
              found.push({ i: i, j: j, di: di, dj: dj, dl: level[k] - level[k2] });
          }
      }
    if (!found.length) return;
    // rideau d'eau : filets blancs qui descendent, mousse en haut et en bas, bords effrangés (dessinés dans le shader)
    const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.6,
        emissive: 0x52819b,
        emissiveIntensity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: true,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.seaT = this.fallT; sh.uniforms.pluie = METEO.pluie; sh.uniforms.tCau = { value: null };   // la chute n'utilise que les filets
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFu; varying vec3 vFp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFu = uv; vFp = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFu; varying vec3 vFp; uniform float seaT;\n' + WATER_GLSL).replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float ed = 1.0 - abs(vFu.x - 0.5) * 2.0; if (ed < 0.10 * wn2(vec2(vFp.y * 3.0 + seaT * 2.0, 1.0))) discard;
        float st = streaks(vFp.xy, seaT); float foam = max(0.35 * smoothstep(0.78, 0.92, vFu.y + 0.12 * wn1(vFp.x * 6.0)) * (1.0 - smoothstep(0.9, 1.0, vFu.y)), smoothstep(0.34, 0.04, vFu.y - 0.16 * wn2(vec2(vFp.x * 5.0, seaT * 2.2))));
        diffuseColor.rgb = mix(mix(vec3(0.24, 0.62, 0.80), vec3(0.45, 0.80, 0.90), ed), vec3(1.0), clamp(st * 0.85 + foam * 0.8 + (1.0 - smoothstep(0.0, 0.2, ed)) * 0.5, 0.0, 1.0));`,
      );
    };
    for (const f of found) {
      const a = toWorld(f.i, f.j),
        b = toWorld(f.i + f.di, f.j + f.dj),
        fw = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize(),
        sd = new THREE.Vector3(-fw.z, 0, fw.x),
        y0 = waterAt(a.x, a.z)?.y ?? heightAt(a.x, a.z);
      let ex = (a.x + b.x) / 2,
        ez = (a.z + b.z) / 2;
      for (let t = -0.4; t <= 1.6; t += 0.05) {
        const qx = a.x + fw.x * t,
          qz = a.z + fw.z * t,
          q = waterAt(qx, qz);
        if ((q ? q.y : heightAt(qx, qz)) < y0 - 0.12) {
          ((ex = qx - fw.x * 0.06), (ez = qz - fw.z * 0.06));
          break;
        }
      }
      let sur = false;
      { // sens réel de la chute : la pente de l'eau, pas l'axe de la case (avant : rideau de travers sur les côtes en biais)
        const Y = (x, z) => waterAt(x, z)?.y ?? NaN; let gx = 0, gz = 0; for (let q = 0; q < 16; q++) { const an = (q / 16) * Math.PI * 2, y = Y(ex + Math.cos(an) * 0.7, ez + Math.sin(an) * 0.7); if (!isNaN(y)) { gx -= Math.cos(an) * (y - y0); gz -= Math.sin(an) * (y - y0); } }
        const gl = Math.hypot(gx, gz); if (gl > 0.5 && (gx * fw.x + gz * fw.z) / gl > 0.3) { sur = true; fw.set(gx / gl, 0, gz / gl); sd.set(-fw.z, 0, fw.x); }
      }
      let ux = ex - fw.x * 0.25,
        uz = ez - fw.z * 0.25;
      const haut = (x: number, z: number) => { const q = waterAt(x, z); return !!q && q.y > y0 - 0.35; };
      // la case trouvée peut être au ras de la berge : on glisse de côté jusqu'à l'eau (avant : chute sans rideau ni écume)
      if (!haut(ux, uz)) for (let q = 1; q <= 24; q++) { const o = (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 0.2; if (haut(ux + sd.x * o, uz + sd.z * o)) { ex += sd.x * o; ez += sd.z * o; ux += sd.x * o; uz += sd.z * o; break; } }
      let l = 0,
        r = 0;
      for (; l < 4 && haut(ux - sd.x * (l + 0.05), uz - sd.z * (l + 0.05));) l += 0.05;
      for (; r < 4 && haut(ux + sd.x * (r + 0.05), uz + sd.z * (r + 0.05));) r += 0.05;
      ((ex += (sd.x * (r - l)) / 2), (ez += (sd.z * (r - l)) / 2));
      const width = Math.max(0.9, Math.min(5.5, l + r + 0.25));
      for (let t = -0.6; t <= 1.6; t += 0.05) if (!haut(ex + fw.x * t, ez + fw.z * t)) { ex += fw.x * (t - 0.06); ez += fw.z * (t - 0.06); break; }   // recalé sur l'arête une fois centré
      if (!waterAt(ex + fw.x * 0.7, ez + fw.z * 0.7) || !waterAt(ex - fw.x * 0.3, ez - fw.z * 0.3)) continue;
      {
        let best = 1e9,
          tx = 0,
          tz = 0;
        for (const rv of rivers)
          for (let q = 0; q < rv.pts.length - 1; q++) {
            const [a0, b0] = rv.pts[q],
              [a1, b1] = rv.pts[q + 1],
              pa = toWorld(a0 - 0.5, b0 - 0.5),
              pb = toWorld(a1 - 0.5, b1 - 0.5),
              mx = (pa.x + pb.x) / 2,
              mz = (pa.z + pb.z) / 2,
              d = Math.hypot(mx - ex, mz - ez);
            d < best && ((best = d), (tx = pb.x - pa.x), (tz = pb.z - pa.z));
          }
        const tl = Math.hypot(tx, tz) || 1;
        if (!sur && best < 4 && Math.abs((tx * fw.x + tz * fw.z) / tl) < 0.55) continue;
      }
      if (
        ![0.5, 0.9, 1.3].every((k) => {
          let water = waterAt(ex + fw.x * k, ez + fw.z * k);
          return water && water.y < y0 - 0.3 && water.y >= heightAt(ex + fw.x * k, ez + fw.z * k) - 0.1;
        })
      )
        continue;
      const top = y0 + 0.04,
        bot = (waterAt(ex + fw.x * 0.7, ez + fw.z * 0.7)?.y ?? heightAt(ex + fw.x * 0.7, ez + fw.z * 0.7)) + 0.02,
        h = Math.max(0.4, top - bot),
        geo = new THREE.PlaneGeometry(width, h, 10, 8),
        p = geo.attributes.position;
      for (let q = 0; q < p.count; q++) {
        const u = p.getX(q) / (width / 2),
          v = (p.getY(q) + h / 2) / h;
        p.setZ(q, (1 - u * u) * 0.12 + 0.36 * (1 - v * v * v) * (1 - 0.95 * Math.abs(u) ** 5) - 0.22 * Math.max(0, (v - 0.8) / 0.2) ** 2);   // l'eau arrive à plat puis se courbe
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      this.falls.push(m);
      ((m.name = 'cascade'), m.position.set(ex, bot + h / 2, ez), (m.rotation.y = Math.atan2(fw.x, fw.z)), this.scene.add(m));
      const e = ecume(width, h, this.fallT); e.position.set(ex, bot, ez); e.rotation.y = m.rotation.y; this.scene.add(e);
    }
  }
  /** rochers foncés en grand nombre au pied des falaises du nord (dans l'eau, le long de la côte) */
  northRocks() {
    if (!this.theme)
      for (let j = Math.floor(H * 0.5); j < H - 1; j++)
        for (let i = 1; i < W - 1; i++) {
          const k = idx(i, j);
          if (
            cell[k] !== 'sea' ||
            ![
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ].some(([a, b]) => cell[idx(i + a, j + b)] !== 'sea')
          )
            continue;
          const h = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453,
            r = h - Math.floor(h);
          if (r > 0.45) continue;
          { const q = toWorld(i, j); if (this.falls.some((f) => Math.hypot(f.position.x - q.x, f.position.z - q.z) < 2.9)) continue; }   // pas de rocher devant une cascade
          const m = natureRock(i * 7 + j, 'boulder'),
            nm = 'RD_' + (Math.floor(r * 100) % 3),
            o = m,
            w = toWorld(i, j);
          (o.position.set(w.x + (r - 0.2) * 0.6, heightAt(w.x, w.z) - 0.05, w.z), o.scale.setScalar(1.3 + r * 2.4), (o.rotation.y = r * 20), this.scene.add(o));
        }
  }
  foam: THREE.Object3D[] = [];
  animate(t) {
    WIND.t.value = t; (window as any).__vent = brise(t);   // le balancement des arbres se fait maintenant dans le shader (vent.ts)
    for (let a of this.things.values())
      if (a.type === 'tree' && Math.abs(a.mesh.rotation.z) < 0.03) {
        if (a.front29 === undefined) a.front29 = a.mesh.getObjectByName('fruits') || null;
        if (a.front29) a.front29.rotation.y = -a.mesh.rotation.y;
      }
    for (let sp of this.objs.values()) {
      if ((sp.mesh as any).tick22) {
        if (!this.edits['pause22:' + sp.id]) (sp as any).angle22 = ((sp as any).angle22 || 0) + Math.min(0.08, Math.max(0, t - ((sp as any).prev22 ?? t))) * 0.32;
        (sp as any).prev22 = t;
        (sp.mesh as any).tick22((sp as any).angle22 || 0);
      }
      if ((sp as any).fires?.length) for (let f of (sp as any).fires) f.visible = !!(this.edits['fire22:' + sp.id] ?? !sp.k.includes('barbecue'));
      if (sp.k.includes('buisson')) sp.mesh.rotation.z = 0.022 * Math.sin(t * 1.35 + sp.i);
    }
    this.fallT.value = t;
    for (const fall of this.falls) {
      for (let k of fall.children) {
        let [x, y, a, m] = k.userData.fall20,
          q = (a + t * 1.1) % 1;
        k.position.set((x * m) / 2, y * (0.5 - q), 0.15 * (1 - x * x) + 0.35 * q + 0.033);
        k.scale.y = 0.5 + q;
      }
    }
    for (const f of this.foam) {
      const s = 0.92 + 0.12 * Math.sin(t * 5 + f.userData.bob);
      f.scale.set(s, 0.6 * s, s);
    }
    for (const f of this.flames) {
      const bs = f.userData.bs ?? new THREE.Vector3(1, 1, 1);
      f.scale.set(bs.x * (1 + Math.sin(t * 9 + 1) * 0.08), bs.y * (1 + Math.sin(t * 12) * 0.15), bs.z * (1 + Math.sin(t * 9 + 1) * 0.08));
    }
    for (const s of this.spinners) s.rotation.y = t;
    for (const p of this.planes) ((p.position.y = -0.5 + Math.sin(t * 1.4) * 0.03), (p.rotation.z = Math.sin(t * 1.1) * 0.02));
    for (const s of this.socks) ((s.rotation.x = Math.sin(t * 2) * 0.2), (s.rotation.y = Math.sin(t * 0.7) * 0.3));
    for (const f of this.fountains) {
      let on = !this.edits['pause29:' + f.userData.id29];
      f.getObjectByName('jets').visible = on;
      f.getObjectByName('cascade29').visible = on;
      if (on) animateFountain(f, t);
    }
    for (const a of this.anims) {
      const o = a.o,
        bs = o.userData.bs,
        br = o.userData.br;
      if (a.kind === 'jet')
        o.scale.set(bs.x * (1 + Math.sin(t * 11 + a.ph) * 0.03), bs.y * (1 + Math.sin(t * 7 + a.ph) * 0.03), bs.z * (1 + Math.sin(t * 11 + a.ph) * 0.03));
      else if (a.kind === 'water') ((o.position.y = o.userData.by + Math.sin(t * 2.2 + a.ph) * 0.006), (o.rotation.y = br.y + t * 0.05));
      else if (a.kind === 'sway') ((o.rotation.z = br.z + Math.sin(t * 1.6 + a.ph) * 0.025), (o.rotation.x = br.x + Math.sin(t * 1.3 + a.ph * 2) * 0.02));
      else if (a.kind.startsWith('flame')) {
        const o_ = a.kind === 'flame' ? 9 : a.kind === 'flameb' ? 12.5 : 16,
          k = 1 + Math.sin(t * o_ + a.ph) * 0.14 + Math.sin(t * o_ * 2.3 + a.ph * 3) * 0.08 + Math.sin(t * 31 + a.ph) * 0.04;
        (o.scale.set(bs.x * (1 - (k - 1) * 0.6), bs.y * k, bs.z * (1 - (k - 1) * 0.6)),
          (o.rotation.y = br.y + Math.sin(t * 2.1 + a.ph) * 0.5),
          (o.rotation.z = br.z + Math.sin(t * o_ * 0.7 + a.ph) * 0.06),
          (o.rotation.x = br.x + Math.cos(t * o_ * 0.6 + a.ph) * 0.05));
      }
    }
    for (const h of this.hives)
      if (h.parent) {
        for (const b of h.children)
          if (b.name === 'bee') {
            const u = b.userData,
              a = t * u.sp + u.ph;
            (b.position.set(Math.cos(a) * u.r + Math.sin(a * 2.7) * 0.08, u.h + Math.sin(a * 3.1) * 0.12, Math.sin(a) * u.r * 0.8),
              (b.rotation.y = -a - Math.PI / 2));
          }
      }
    for (const f of this.flags) f && (f.rotation.y = Math.sin(t * 2.2) * 0.25);
    for (const g of this.glows) animateMoney(g, t);
    for (const p of this.props) p.rotation.z = t * 3;
  }
  updateDrops(dt) {
    for (const d of this.drops) {
      if (d.t >= 1) continue;
      // vraie gravité : chute, rebonds amortis, petit roulé (pickups.js)
      if (!(d as any).slow && (window as any).__ileDropStep) { (window as any).__ileDropStep(d, dt, heightAt); continue; }
      if ((d as any).slow && !(d as any).ph) { (d as any).ph = 1; (d as any).to.y += lowOf(hullPoints(d.mesh), d.mesh.quaternion) - 0.1; }   // cadeau du ballon : le fond touche le sol
      d.t = Math.min(1, d.t + dt * ((d as any).slow ? 0.61 : 1.6));
      const e = d.t;
      d.mesh.position.lerpVectors((d as any).from, (d as any).to, Math.min(1, e / 0.7));
      const f = Math.min(1, e / 0.7);
      ((d.mesh.position.y =
        (d as any).from.y +
        ((d as any).to.y - (d as any).from.y) * f +
        Math.sin(f * Math.PI) * 0.9 +
        (e > 0.7 ? Math.abs(Math.sin(((e - 0.7) / 0.3) * 2 * Math.PI)) * 0.22 * (1 - (e - 0.7) / 0.3) : 0)),
        (d.mesh.rotation.y += dt * 5));
    }
  }

  // --- méthodes ajoutées dans le HTML (reportées le 21/12) ---
blocked22(x, z) {
    for (let ob of this.objs.values()) {
      if (!ob.mesh.visible || /rug|tapis|chemin|paves|dalle|paillasson/.test(ob.k)) continue;
      let p = ob.mesh.position,
        key = ob.r + ':' + p.x + ':' + p.z;
      if ((ob as any).pose25 !== key) {
        (ob as any).pose25 = key;
        ob.mesh.updateWorldMatrix(true, true);
        (ob as any).box22 = new THREE.Box3().setFromObject(ob.mesh);
        // collision : seulement ce qui dépasse entre les chevilles et la tête (un parasol ne bloque que par son pied)
        (ob as any).box23 = solidBoxOf(ob.k, ob.mesh)?.clone().translate(p) ?? null;
      }
      let b = (ob as any).box23;
      if (!b) continue;
      if (ob.k === 'o_statue_cerf') {
        if (Math.hypot(x - p.x, z - p.z) < 1.94) return true;
        continue;
      }
      if (Math.hypot(Math.max(0, b.min.x - x, x - b.max.x), Math.max(0, b.min.z - z, z - b.max.z)) > 0.28) continue;
      if (/arche|guirlande/.test(ob.k) && Math.abs(ob.r % 2 ? z - p.z : x - p.x) < (ob.r % 2 ? b.max.z - b.min.z : b.max.x - b.min.x) * 0.222) continue;
      return true;
    }
    return false;
  }
}
export { def, freshAt };

// --- aperçu des plans (lot 35, PR 1) : rampe plus jolie ---
export function rampDeco35(n) { return escalier(n); }

/** échelle en bois (lot 35) : deux montants, un barreau tous les ~28 cm selon la hauteur, chevilles et patins en fer. rbox : y = bas de la pièce. */
export function ladder35(height: number) { return echelle(height); }
