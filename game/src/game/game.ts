import { insecteMesh } from '../world/insectes3d';
import { poissonMesh } from '../world/poissons3d';
import { RayGrid } from '../world/rayGrid';
import { Menage } from '../world/menage';
import { QualiteAuto, carteGraphique, finesse, type Niveau } from './qualite';
import { Chemins } from './chemins';
import { Vie } from './vieHabitants';
import { parole, possibles } from './parler';
import { Amitie, lettresAccueil } from './amitie';
import { aRecuperer } from '../ui/objectifs';
import * as THREE from 'three';
import { Island, today, daysSince, Bld, BSIZE, rngFrom, fruitOf, ROOFS, museumWidth, rampDeco35, ladder35 } from '../world/island';
import { METEO, Meteo } from '../world/meteo';
import { Lueurs } from '../world/lueurs';
import { VITRINE } from '../world/airport';
import { DetailsVivants } from '../world/details3d';
import { PetitsOiseaux } from '../world/oiseaux3d';
import { ICI } from '../world/vent';
import { oublierChemins, buildTerrain, buildWater, grow26 } from '../world/terrain';
import { MATIERE } from '../world/sols';
import { generate, toCell, toWorld, inside, idx, cell, level, W, H, heightAt, waterAt, SPOTS, coastAt, isWater, RAMP_EDITS, naturalH, worldToUV, getRamps, SEA_Y, ponds, LH, NX, S, hG, mG, wG, NY, landH, lerp, rG, rampAt } from '../world/map';
import { CAMPEURS } from '../actors/habitants3d';
import { Toy, Look, Mood, toolMesh } from '../actors/toy';
import * as P from '../world/props';
import { estTable } from './utiles';
import { balloon, M, bridge, museumBuilding, tent, itemMesh } from '../world/props';
import * as D from '../world/deco';
import { mayorTent3 } from '../world/tent';
import { poufId, isPouf } from '../world/poufs';
import { merchantStall, VEG } from '../world/garden';
import { Post, skyDome, TONE } from './post';
import { gameTime } from '../core/clock';
import { loadModels } from '../world/models';
import { starterFurniture } from '../world/cosy';
import { FORM_COL, dressForm, INT_ORIGIN, Interior, houseInterior, rhabiller, mairieInterior, shopInterior, museumInterior, airportInterior, tentInterior, campReceptionInterior, woodify, addFurn } from '../world/interior';
import { Net, Peer } from '../core/net';
import { animalModel, animateAnimal } from '../world/animals';
import { ANIMALS, VILLAGERS, STAFF, VISITORS, FISH, BUGS, Critter, hourOk, itemDef, seasonOf, TOOLS, UPGRADES, THEMES, Theme, FURNITURE, OUTFITS, SPECIES_BY_ID, ITEMS, MUSEUM_IDS, ACCS, rarity, cultures25, plats26 } from '../core/data';
import type { UI } from '../ui/ui';
import { Sfx } from '../core/sfx';
import { CURTAIN_CHOICES, recolorerRideaux } from '../world/cosy';
import { utiliserMeuble, restaurerMeubles } from './meubles89';
import { GLASS, VITRE, bottle, objDef, maison26, playerHouse, shopFront, townHall2 } from '../world/deco';
import { sst } from '../ui/mapart';

export interface Save {
  [key: string]: any;
  name: string; look: Look; money: number; inv: { id: string; n: number }[]; tools: string[]; tool: string; bag: number;
  upgrades: string[]; caught: string[]; friends: Record<string, number>; day: string; daily: Record<string, number>; x?: number; z?: number; created: number;
  outfits?: string[]; housePlan?: boolean; v?: number; island?: number; accs?: string[];
}
export interface Shared { [key: string]: any; museum: Record<string, string>; upgrades: string[]; quest: { mairieGiven?: boolean; decoGiven?: boolean; museeGiven?: boolean; boutiqueGiven?: boolean; parcelsGiven?: boolean; campingGiven?: boolean; musee: string[]; bois: number; pierre: number } }
const ANIMALS_OFF = true;
const SPEED = 3.2, RUN = 5.8;
const BUFF40: Record<string, string> = { vitesse: 'Tu cours plus vite', peche: 'Les poissons se laissent attraper plus facilement', chance: 'Les bestioles rares se montrent plus souvent' };
const hashStr = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

class NPC {
  [key: string]: any;
  toy: Toy; target: THREE.Vector3 | null = null; wait = Math.random() * 3; home: THREE.Vector3;
  constructor(public id: string, public name: string, look: Look, public pos: THREE.Vector3, public phrases: string[], public staff = false) {
    this.toy = new Toy(look); this.toy.root.position.copy(pos); this.home = pos.clone();
  }
}

/** libère la mémoire graphique d'un décor qu'on quitte (intérieurs) : sinon chaque visite s'accumule.
 *  Sans risque pour les objets partagés : three.js les renvoie simplement à la carte graphique s'ils resservent. */
function freeGpu(root: THREE.Object3D) {
  const mats = new Set<THREE.Material>(), texs = new Set<THREE.Texture>();
  root.traverse((o: any) => { if (o.geometry) o.geometry.dispose(); const m = o.material; for (const x of Array.isArray(m) ? m : m ? [m] : []) mats.add(x); });
  for (const m of mats) { for (const v of Object.values(m as any)) if ((v as any)?.isTexture) texs.add(v as THREE.Texture); m.dispose(); }
  for (const t of texs) t.dispose();
  root.traverse((o: any) => { o.skeleton?.dispose(); if (o.isInstancedMesh) o.dispose(); });   // bras articulés et objets en série
}
export class Game {
  [key: string]: any; // champs ajoutés au fil des lots (HTML), typés librement
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera: THREE.PerspectiveCamera;
  island!: Island; net = new Net(); sfx = new Sfx(); world = new THREE.Group();
  player!: Toy; pos = new THREE.Vector3(); facing = 0; swimming = false;
  npcs: NPC[] = []; remotes = new Map<string, { toy: Toy; target: THREE.Vector3; ry: number; name: string; label: HTMLElement; chat?: HTMLElement; chatT?: number; lookKey: string }>();
  peers: Peer[] = [];
  save!: Save; shared: Shared = { museum: {}, upgrades: [], quest: { musee: [], bois: 0, pierre: 0 } };
  edits: Record<string, any> = {};
  keys = new Set<string>(); joy = { x: 0, y: 0, on: false }; ui!: UI;
  post: Post | null = null; postKey = ''; sky = skyDome(); clock = new THREE.Clock(); t = 0; sun!: THREE.DirectionalLight; hemi!: THREE.HemisphereLight;
  water: { group: THREE.Group; animate: (t: number) => void } | null = null;
  bugs: { mesh: THREE.Object3D; c: Critter; base: THREE.Vector3; ph: number; flee: number; mode: string }[] = [];
  fishSh: { mesh: THREE.Object3D; c: Critter; base: THREE.Vector3; ph: number; kind: string; target?: THREE.Vector3 }[] = [];
  balloon: { mesh: THREE.Object3D; x: number; z: number; y: number } | null = null; balloonT = 40;
  fishing: { state: 'wait' | 'approach' | 'nibble' | 'bite' | 'gone' | 'empty' | 'fight' | 'escaped'; [k: string]: any; t: number; bob: THREE.Object3D; line: THREE.Line; target: THREE.Vector3; sh?: any; nibbles: number } | null = null;
  placing: { kind: 'path' | 'fence' | 'build' | 'furn' | 'plan35'; style?: string; bkind?: string; item?: string; [k: string]: any } | null = null; ghost: THREE.Object3D | null = null; ghostKey = '';
  busy = false; started = false; hint = '';
  chemins = new Chemins(this); vie = new Vie(this); amitie = new Amitie(this);
  growT = 0; camYaw = 0; camDist = 14; camH = 7.2; camMode: 'bas' | 'iso' | 'tps' | 'fps' = 'bas'; camPitch = 0;
  where: 'home' | 'myst' = 'home'; theme: Theme | null = null; interior: Interior | null = null; interiorBld: Bld | null = null; intNpc: Toy | null = null; outPos = new THREE.Vector3();
  moveAnim: { from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number; arc: number } | null = null;
  respawnT = 8; homeCheckT = 0; exiting = false; intNpc2: Toy | null = null;
  deco = false; carry: { type: 'obj' | 'bld' | 'furn' | 'new'; id: string; k: string; r: number; item?: string; orig?: string } | null = null;

  constructor(canvas) {
    ((this.canvas = canvas),
      (this.scene = new THREE.Scene()),
      (this.net = new Net()),
      (this.sfx = new Sfx()),
      (this.world = new THREE.Group()),
      (this.pos = new THREE.Vector3()),
      (this.facing = 0),
      (this.swimming = false),
      (this.npcs = []),
      (this.remotes = new Map()),
      (this.peers = []),
      (this.shared = { museum: {}, upgrades: [], quest: { musee: [], bois: 0, pierre: 0 } }),
      (this.edits = {}),
      (this.keys = new Set()),
      (this.joy = { x: 0, y: 0, on: false }),
      (this.post = null),
      (this.postKey = ''),
      (this.sky = skyDome()),
      (this.clock = new THREE.Clock()),
      (this.t = 0),
      (this.water = null),
      (this.bugs = []),
      (this.fishSh = []),
      (this.balloon = null),
      (this.balloonT = 40),
      (this.fishing = null),
      (this.placing = null),
      (this.ghost = null),
      (this.ghostKey = ''),
      (this.busy = false),
      (this.started = false),
      (this.hint = ''),
      (this.growT = 0),
      (this.camYaw = 0),
      (this.camDist = 14),
      (this.camH = 7.2),
      (this.camMode = 'bas'),
      (this.camPitch = 0),
      (this.where = 'home'),
      (this.theme = null),
      (this.interior = null),
      (this.interiorBld = null),
      (this.intNpc = null),
      (this.outPos = new THREE.Vector3()),
      (this.moveAnim = null),
      (this.respawnT = 8),
      (this.homeCheckT = 0),
      (this.exiting = false),
      (this.intNpc2 = null),
      (this.deco = false),
      (this.carry = null),
      (this.seed = 0),
      (this.islandName = ''),
      (this.waterCells = null),
      (this.topView = false),
      (this.cursor = null),
      (this.doorLock = null),
      (this.stairsLock = false),
      (this.fc = 0),
      (this.trimmed = new WeakSet()),
      (this.lastAct = 0),
      (this.daily = []),
      (this.bottlePos = null),
      (this.merchant = null),
      (this.animals = []),
      (this.luresReady = 0),
      (this.lureCheckT = 0),
      (this.bubbles = []),
      (this.bubbleT = 0),
      (this.seat = null),
      (this.faded = new Map()),
      (this.fadeTick = 0),
      (this.ladders = []),
      (this.campCheckT = 1),
      (this.campSig = ''),
      (this.entering = false),
      (this.exitHold = 0),
      (this.traveling = false),
      (this.rampRebuild = false),
      (this.mayorOut = null),
      (this.guide = null),
      (this.decoRing = null),
      (this.hidden = null),
      (this.safeErr = new Set()),
      (this.alwaysDay = false),
      (this.settings = (() => {
        const d = { music: 60, amb: 70, sfx: 80, quality: 'auto', shadows: true, cam: 14, alwaysDay: false, textSpeed: 2, hints: false };
        try {
          const s = { ...d, ...JSON.parse(localStorage.getItem('ile-reglages') || '{}') };
          // 10.6 : l'ancien défaut « moyenne » passe en « auto » une fois (elle peut toujours choisir à la main)
          s.qualV2 || (s.quality === 'moyenne' && (s.quality = 'auto'), (s.qualV2 = true));
          return (s.hintsV2 || ((s.hints = false), (s.hintsV2 = true)), s);
        } catch {
          return d;
        }
      })()),
      (this.aim = null),
      (this.topH = 26),
      (this.mouseXY = null),
      (this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' })),
      this.renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)),
      (this.renderer.shadowMap.enabled = true),
      (this.renderer.shadowMap.type = THREE.PCFShadowMap),
      (this.renderer.outputColorSpace = THREE.SRGBColorSpace),
      (this.renderer.toneMapping = TONE),
      (this.renderer.toneMappingExposure = 1.05),
      (this.camera = new THREE.PerspectiveCamera(38, 1, 0.3, 400)),
      (this.scene.fog = new THREE.Fog(12576501, 45, 120)));
    // la carte graphique peut lâcher l'image (écran noir ou figé) : on sauvegarde, on prévient, et three.js redessine tout quand elle revient
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); try { this.persist(); this.ui?.toast('Petite coupure, ça revient…'); } catch { /* */ } });
  }

  // ---------- démarrage ----------
  async init(ui) {
    ((this.ui = ui),
      (this.scene.background = new THREE.Color(11460854)),
      (this.hemi = new THREE.HemisphereLight(16777215, 10141832, 0.75)),
      this.scene.add(this.hemi),
      (this.sun = new THREE.DirectionalLight(16773336, 1.9)),
      (this.sun.castShadow = true),
      this.sun.shadow.mapSize.set(2048, 2048));
    const sc = this.sun.shadow.camera;
    ((sc.left = -22),
      (sc.right = 22),
      (sc.top = 22),
      (sc.bottom = -22),
      (sc.near = 1),
      (sc.far = 80),
      (this.sun.shadow.bias = -0.0013),
      (this.sun.shadow.normalBias = 0.12),
      this.scene.add(this.sun, this.sun.target, this.world, this.sky),
      (this.sun.shadow.radius = 2.2),
      (this.sun.shadow.normalBias = 0.12),
      await loadModels('./', (f) => this.ui.loadingProgress?.(f)),
      (this.net.onEdit = (k, v) => this.onEdit(k, v)),
      (this.net.onPeers = (peers) => {
        ((this.peers = peers), this.updatePeers());
      }),
      (this.net.onEmote = (from, d) => this.remoteEmote(from, d)),
      (this.net.onOp = (op, a) => (op === 'chest' ? this.chestOp(a) : op === 'pick' ? this.pickOp(a) : null)),
      this.duoDrops(),
      (this.net.onCheck = (k, v, from) => this.checkEdit(k, v, from)),
      (this.net.onLocalCheck = (k, v) => this.checkVisitor(k, v, this.net.me)),
      (this.net.onRefused = (k, v, cur, why) => this.editRefused(k, v, cur, why)),
      (this.net.onStatus = (t, big) => this.ui?.toast(t, !!big)),
      await this.net.init(),
      window.addEventListener('resize', () => this.resize()),
      this.resize(),
      this.applySettings(),
      this.bindInput());
    let lastErr = '';
    const loop = () => {
      requestAnimationFrame(loop);
      try {
        this.frame();
      } catch (e) {
        const m = String(e?.message ?? e);
        if (m !== lastErr) {
          ((lastErr = m), console.error(e));
          try {
            this.ui?.toast('Petit souci : ' + m.slice(0, 120));
          } catch {}
        }
        try {
          (this.updateCamera(0.016), this.renderer.render(this.scene, this.camera));
        } catch {}
      }
    };
    loop();
  }
  seed = 0; islandName = '';
  /** l'île choisie (graine + nom) : même île pour tous les joueurs de la partie */
  async setIsland(cfg, onStep?: (p: number, label?: string) => void) {
    ((this.seed = cfg.seed), (this.islandName = cfg.name));
    await this.loadWorldAsync(null, onStep);
    this.net.startIsland(cfg.seed);
    const sh = await this.net.shared('shared_' + cfg.seed, null);
    if (sh) this.setSharedState(sh);
    if (this.shared.flag22 == null && cfg.flag22 != null) {
      this.shared.flag22 = cfg.flag22;
      this.pushShared();
    }
  }
  setSharedState(v: any) { this.shared = { ...v, museum: v.museum ?? {}, upgrades: v.upgrades ?? [], quest: { musee: [], bois: 0, pierre: 0, ...(v.quest ?? {}) }, perms: v.perms ?? {}, couple: v.couple ?? null, chests: v.chests ?? {} } as any; const mu: any = this.shared.museum; if (mu.citron && !mu.papillon_citron) { mu.papillon_citron = mu.citron; delete mu.citron; } }
  /** a-t-on le droit d'utiliser ce qui appartient à `owner` ? (soi-même, accès donné, ou maison commune) */
  allowed(owner?: string) { if (!owner || owner === this.net.me) return true; const P = (this.shared as any).perms ?? {}; if ((P[owner] ?? []).includes(this.net.me)) return true; const c = (this.shared as any).couple; return !!c && c.includes(owner) && c.includes(this.net.me); }
  /** fusion de l'état partagé reçu avec le nôtre : ce qui ne fait que s'ajouter (musée, améliorations, quêtes, noms, animaux) est gardé des deux côtés */
  mergeShared(mine: any, theirs: any) {
    if (!theirs || typeof theirs !== 'object') return theirs; if (!mine || typeof mine !== 'object') return theirs;
    const out: any = { ...theirs };
    const uni = (a: any, b: any) => [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])];
    out.museum = { ...(mine.museum ?? {}), ...(theirs.museum ?? {}) };
    out.upgrades = uni(mine.upgrades, theirs.upgrades);
    out.animals = uni(mine.animals, theirs.animals); if (!out.animals.length && !theirs.animals) delete out.animals;
    out.names = { ...(mine.names ?? {}), ...(theirs.names ?? {}) };
    if (mine.note72 || theirs.note72) out.note72 = Math.max(mine.note72 ?? 0, theirs.note72 ?? 0);
    const lv: any = { ...(mine.love ?? {}) }; for (const [a, n] of Object.entries(theirs.love ?? {})) lv[a] = Math.max(lv[a] ?? 0, n as number); out.love = lv;
    const qm = mine.quest ?? {}, qt = theirs.quest ?? {}; const q: any = { ...qm, ...qt };
    for (const f of ['mairieGiven', 'decoGiven', 'museeGiven', 'boutiqueGiven', 'parcelsGiven', 'campingGiven']) q[f] = !!(qm[f] || qt[f]);
    q.musee = uni(qm.musee, qt.musee); q.bois = Math.max(qm.bois ?? 0, qt.bois ?? 0); q.pierre = Math.max(qm.pierre ?? 0, qt.pierre ?? 0); out.quest = q;
    return out;
  }
  pushShared() { this.net.setShared('shared_' + this.seed, this.shared); }
  onEdit(k, v) {
    this.ui?.minimap?.touch();
    if (k === 'shared:shared_' + this.seed) {
      // à deux : on fusionne au lieu d'écraser (un don au musée, une quête, un animal apprivoisé ne se perdent plus si on agit en même temps)
      const before = Object.keys(this.shared.museum ?? {}).length;
      const merged = this.mergeShared(this.shared, v);
      const mode = this.net.mode;
      // deux ordinateurs : l'île de celle qui héberge fait foi. Les coffres ne changent que par ses soins (chestOp), jamais par un envoi en bloc.
      if (mode === 'host') { merged.chests = (this.shared as any).chests ?? {}; merged.rights = (this.shared as any).rights ?? {}; if ((this.shared as any).perms?.[this.net.me]) (merged.perms ??= {})[this.net.me] = (this.shared as any).perms[this.net.me];   // droits et accès de l'hôte : seule l'hôte les change
         this.setSharedState(merged); this.pushShared(); if (Object.keys(this.shared.museum ?? {}).length !== before) this.refreshMuseum(); return; }   // à deux aussi, le don de l'autre se voit tout de suite au musée
      this.setSharedState(merged);
      if (mode === 'guest') { if (this.ui?.panelKind === 'chest' && !this.ui.panel.classList.contains('hidden')) this.ui.rerender?.(); if (Object.keys(this.shared.museum ?? {}).length !== before) this.refreshMuseum(); return; }
      if (this.started && JSON.stringify(merged) !== JSON.stringify(v)) this.pushShared();
      if (Object.keys(this.shared.museum ?? {}).length !== before) this.refreshMuseum(); // musée : dons visibles tout de suite
      return;
    }
    if (!k.startsWith('shared:') && ((this.edits[k] = v), this.where === 'home')) {
      this.interior?.kind === 'house' && 'style:' + this.interior.id === k && rhabiller(this.interior, v as any);
      this.interior?.kind === 'house' && 'style:' + this.interior.id === k && (v as any)?.curtain != null && CURTAIN_CHOICES[(v as any).curtain] && recolorerRideaux(this.interior.group, CURTAIN_CHOICES[(v as any).curtain][1]);   // rideaux (7.7)   // papier peint choisi au catalogue : visible tout de suite
      if (k.startsWith('meuble:')) { if (this.interior) restaurerMeubles(this); return; }   // lampe allumée, frigo ouvert… par l'autre joueuse (8.9)
      if (k.startsWith('int:')) {
        this.interior && 'int:' + this.interior.id === k && this.refreshInterior();
        return;
      }
      if (k.startsWith('relief:')) {
        this.relief20();
        return;
      }
      if (k === 'ramps' || k === 'coast26') {
        this.interior ? (this.rampRebuild = true) : this.rebuildHome();
        return;
      }
      if (k.startsWith('ladder:')) {
        this.syncLadders35();
        return;
      }
      this.island.applyEdit(k, v);
    }
  }
  private menage = new Menage(); private menageT = 0;
  // ---------- objets tombés par terre : ils survivent à un voyage, à un changement du terrain et à un rechargement ----------
  /** ce qui est par terre sur notre île ; `k` (nom de l'objet à deux) ne vaut que pour la partie en cours */
  private solIle: { id: string; n: number; x: number; z: number; k?: string }[] | null = null;
  /** ce qu'on a laissé par terre sur une île de voyage et qui rentre avec nous */
  private solVoyage: { id: string; n: number }[] = [];
  auSol() { return (this.island?.drops ?? []).filter((d: any) => !d.claim && !this.picked.has(d.key)).map((d: any) => ({ id: d.id as string, n: d.n as number, x: +d.to.x.toFixed(2), z: +d.to.z.toFixed(2), k: String(d.key).includes(':') ? String(d.key) : undefined })); }
  /** avant de quitter l'île affichée ou de la reconstruire */
  private garderAuSol() { if (!this.island) return; if (this.where === 'home') this.solIle = this.auSol(); else this.solVoyage.push(...this.island.drops.map((d) => ({ id: d.id, n: d.n }))); }
  private poserAuSol(id: string, n: number, x: number, z: number, k?: string) {
    const to = new THREE.Vector3(x, heightAt(x, z), z), from = to.clone(); from.y += 0.25;
    this.dropFromNet = true;   // l'autre joueuse les a déjà
    try { this.island.drop(id, from, to, n); if (k) this.island.drops[this.island.drops.length - 1].key = k; } finally { this.dropFromNet = false; }
  }
  /** notre île vient d'être reconstruite : on y remet ce qui était par terre */
  private remettreAuSol() {
    const L = this.solIle ?? (this.net.mode === 'guest' ? [] : this.save?.sol ?? []); this.solIle = null;
    for (const o of L) if (o && itemDef(o.id) && Number.isFinite(o.x) && Number.isFinite(o.z) && !(o.k && this.picked.has(o.k))) this.poserAuSol(o.id, o.n || 1, o.x, o.z, o.k);
  }
  /** retour de voyage : ce qui était resté par terre là-bas rentre avec nous (s'il manque de la place, il attend qu'on en fasse) */
  private rentrerAuSol() { const L = this.solVoyage; this.solVoyage = []; for (const o of L) if (isPouf(o.id)) this.save.money += o.n; else this.donner(o.id, o.n); }
  /** construit l'île principale (theme = null) ou une île à thème */
  loadWorld(theme) {
    for (const _ of this.worldSteps(theme)) { /* tout d'un coup */ }
  }
  /** même chose que loadWorld, mais en laissant le navigateur redessiner entre les étapes (écran de chargement fluide) */
  async loadWorldAsync(theme, onStep?: (p: number, label?: string) => void) {
    for (const [p, label] of this.worldSteps(theme)) {
      try { onStep?.(p, label); } catch { /* */ }
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    }
  }
  /** construction de l'île découpée en étapes : chaque `yield` donne [avancement 0..1, texte] */
  private *worldSteps(theme): Generator<[number, string?]> {
    yield [0.03, 'Génération du terrain…'];
    oublierChemins();
    if (this.started) this.garderAuSol();
    this.menage.noter(this.scene, performance.now() / 1000);   // l'ancienne île sera libérée une fois la nouvelle prête
    (this.world.clear(),
      this.npcs.forEach((n) => n.toy.root.removeFromParent()),
      (this.npcs = []),
      (this.mayorOut = null),
      this.guide && (this.scene.remove(this.guide), (this.guide = null)),
      this.bugs.forEach((b) => b.mesh.removeFromParent()),
      (this.bugs = []),
      this.fishSh.forEach((f) => f.mesh.removeFromParent()),
      (this.fishSh = []),
      (this.waterCells = null),
      this.ladders.forEach((L) => L.mesh.removeFromParent()),
      (this.ladders = []),
      (this.theme = theme),
      (this.where = theme ? 'myst' : 'home'));
    {
      const re = this.edits.ramps ?? {};
      ((RAMP_EDITS.add = theme ? [] : (re.add ?? [])),
        (RAMP_EDITS.off = theme ? [] : (re.off ?? [])),
        (RAMP_EDITS.blockers = theme
          ? []
          : Object.entries(this.edits)
              .filter(([k, v]) => k.startsWith('bld:') && v && v.kind)
              .map(([, v]) => {
                const sz = BSIZE[v.kind === 'parcel' ? 'house' : v.kind] ?? [3, 3];
                return { i: v.i, j: v.j, w: sz[0], h: sz[1] };
              })));
    }
    yield [0.06, 'Génération du terrain…'];
    (generate(
      theme
        ? { kind: 'mystery', theme: theme.id, seed: hashStr(theme.id + today()) % 97, hill: theme.hill, pond: theme.pond, river: theme.river }
        : { kind: 'home', seed: this.seed },
    ),
      (this.island = new Island()));
    yield [0.3, 'Plantation des arbres et des fleurs…'];
    const season = this.island.season,
      ground = theme?.ground ?? 'normal';
    this.island.onBuilt = (b) => this.onBuilt(b);
    this.island.align27 = () => this.align27();
    this.island.build(theme);
    yield [0.55, 'Pose des chemins et des maisons…'];
    !theme && grow26(this.edits.coast26);
    this.world.add(buildTerrain(theme ? (theme.ground === 'snow' ? 'hiver' : 'ete') : season, ground));
    yield [0.72, 'Remplissage des rivières…'];
    if (
      ((this.water = buildWater(theme ? 'ete' : season, ground)),
      this.world.add(this.water.group),
      this.world.add(this.island.scene),
      this.island.decor && (this.island.decor.group.visible = this.qEff() !== 'basse'),
      !theme)
    )
      for (const [k, v] of Object.entries(this.edits)) k.startsWith('int:') || this.island.applyEdit(k, v);
    if (!theme) this.relief20();
    if ((!theme && this.started && this.syncMayorOutside(), theme)) {
      const p = this.island.buildings
        .find((b) => b.kind === 'hydravion')
        .door.clone()
        .add(new THREE.Vector3(1.6, 0, -4.2));
      // le pilote attend sur la plage, à côté du ponton (avant : à côté de la rambarde, en l'air au-dessus de l'eau)
      p.copy(this.island.standNear(p.x, p.z));
      const n = new NPC('pilote', 'Capitaine Plume', { species: 'duckling', outfit: ['coat', 4876976, 16777215], acc: [['cap', 4876976]], hab: 'plume' }, p, [], true);
      (this.npcs.push(n), this.scene.add(n.toy.root));
    }
    yield [0.86, 'Réveil des habitants…'];
    // un souci avec une surprise du jour ne doit jamais empêcher la partie de commencer
    this.safe('bestioles', () => this.spawnCritters());
    yield [0.93, 'Réveil des habitants…'];
    (this.safe('surprises du jour', () => this.spawnDaily()), this.safe('animaux', () => this.spawnAnimals()), (this.scene.background as any)?.set?.(11460854));
    if (!theme) this.safe('échelles', () => this.syncLadders35());   // les échelles posées restent après un rechargement de l'île
    if (!theme) this.safe('objets au sol', () => this.remettreAuSol());
    this.menage.passer(this.scene, performance.now() / 1000, 0);
  }
  onBuilt(b: Bld) {
    if (this.started) this.syncMayorOutside();
    if (!b) return;
    if (b.kind === 'house' && b.villager) {
      const old = this.npcs.find((n) => n.id === b.villager); if (old) { old.home = b.door.clone().add(new THREE.Vector3(0.9, 0, 1.4)); old.toy.root.position.copy(old.home); old.target = null; return; }
      const v = VILLAGERS.find((x) => x.id === b.villager); if (!v) return;
      const p = b.door.clone().add(new THREE.Vector3(0.9, 0, 1.4)); p.y = heightAt(p.x, p.z);
      const n = new NPC(v.id, v.name, { species: v.species, outfit: v.outfit, acc: v.acc, hab: v.id }, p, v.phrases); this.npcs.push(n); this.scene.add(n.toy.root);
      n.toy.root.visible = !this.isHome(v.id);
    }
    if (this.started && b.owner === this.net.me) this.ui.toast('Ta maison est prête. Bienvenue chez toi !', true);
  }
  isHome(vid: string) { return this.vie.chezLui(vid); }
  newSave(name: string, look: Look): Save { return { name, look, money: 1000, inv: [], tools: TOOLS.map((t) => t.id), tool: 'none', bag: 20, upgrades: [], caught: [], friends: {}, day: today(), daily: {}, created: Date.now(), outfits: ['tshirt', 'dress', 'overalls', 'sweater', 'none'], v: 2, aVenir: lettresAccueil(name) } as Save; }
  /** complète et installe la partie. À appeler AVANT de construire l'île : visiteuses, marchands et fêtes du jour la lisent
   *  (23/12 : sans elle, le jeu ne démarrait plus du mercredi au samedi, personnage absent) */
  prepareSave(save: Save, seed = this.seed) {
    if (!save.v || save.v < 2) { save.tools = TOOLS.map((t) => t.id); save.outfits = save.outfits ?? ['tshirt', 'dress', 'overalls', 'sweater', 'none']; save.v = 2; save.x = undefined; save.z = undefined; }
    // une sauvegarde d'une ancienne version sans numéro d'île garde son sac et ses Poufs (avant : tout était remis à zéro)
    if (save.island == null && (save as any).created) save.island = seed;
    if (save.island !== seed) { Object.assign(save, { money: 1000, inv: [], upgrades: [], caught: [], friends: {}, daily: {}, housePlan: false, x: undefined, z: undefined, bag: 20, sol: [], attente: [], island: seed }); }
    save.tools = TOOLS.map((t) => t.id); save.accs ??= [];
    // sauvegarde ancienne ou incomplète : on complète ce qui manque (sinon parler à un habitant faisait planter la conversation)
    save.friends ??= {}; save.daily ??= {}; save.inv ??= []; save.upgrades ??= []; save.caught ??= []; save.outfits ??= ['tshirt', 'dress', 'overalls', 'sweater', 'none']; save.tool ??= 'none'; save.name ||= 'Moi'; save.money ??= 1000; save.bag ??= 20;
    // 21/12 : le papillon Citron avait le même id que le fruit citron (une prise devenait un citron dans le sac). Ancien id dans l'encyclopédie → nouvel id.
    if (save.caught?.includes('citron')) save.caught = [...new Set(save.caught.map((c: string) => (c === 'citron' ? 'papillon_citron' : c)))];
    this.save = save; if (save.day !== today()) { save.day = today(); save.daily = {}; }
  }
  start(save: Save) {
    this.prepareSave(save);
    if (this.player) this.player.root.removeFromParent();
    this.player = new Toy({ ...save.look, wetsuit: !!(save as any).suitOn }); this.scene.add(this.player.root);
    const st = SPOTS.start; const s0 = this.island.at(st.i, st.j); let p = save.x !== undefined ? new THREE.Vector3(save.x, 0, save.z) : s0;
    p = this.island.standNear(p.x, p.z); this.pos.copy(p); this.player.root.position.copy(p); this.facing = Math.PI;
    this.player.setTool(this.toolKey()); this.started = true; this.persist(); this.ui.refresh(); this.warmMuseum();
    this.player.setMood('happy', 1.5); this.player.act('wave');
    this.net.myName = save.name;
    // hors de Claude, l'identifiant du joueur changeait à chaque chargement : on rend sa maison à la joueuse (une seule maison « solo » sans propriétaire actuel)
    if (this.net.mode === 'solo' || this.net.mode === 'host') {
      const mine = this.island.buildings.some((b) => b.kind === 'house' && b.owner === this.net.me);
      const olds = this.island.buildings.filter((b) => b.kind === 'house' && !b.villager && String(b.owner ?? '').startsWith('solo-'));
      if (!mine && olds.length === 1 && this.edits['bld:' + olds[0].id]) this.net.edit('bld:' + olds[0].id, { ...this.edits['bld:' + olds[0].id], owner: this.net.me, ownerName: save.name });
    }
    if (this.net.joinError) { const t = this.net.joinError; this.net.joinError = ''; setTimeout(() => this.ui.toast(t, true), 2500); }
    else if (this.net.mode === 'guest') setTimeout(() => this.ui.toast(`Bienvenue sur l'île de ${this.net.hostName || 'ton amie'} ! Pour rentrer, ouvre l'appli Joueurs.`, true), 2500);
    const myHouse = this.island.buildings.find((b) => b.owner === this.net.me);
    { const sh: any = this.shared; sh.names = sh.names ?? {}; if (sh.names[this.net.me] !== save.name) { sh.names[this.net.me] = save.name; this.pushShared(); } }
    if (!(save as any).gotBench) { (save as any).gotBench = true; setTimeout(() => { if ([this.donner('o_etabli'), this.donner('o_coffre')].every(Boolean)) { this.persist(); this.ui.toast('Un établi et un coffre t\'attendent dans ton sac. Bienvenue !', true); } }, 6000); }
    const tentFree = !this.built('tente') && !this.built('mairie');
    this.syncMayorOutside();
    if (!myHouse && !save.housePlan && !this.count('plan_maison')) setTimeout(() => {
      if (this.built('mairie') && this.island.buildings.some((b) => b.owner === this.net.me)) return;   // île TEST : déjà tout installé
      // le plan de la maison s'obtient en allant voir Mme Brindille (dehors au tout début, ou à la mairie ensuite)
      this.ui.say('Bienvenue', tentFree ? `Bienvenue sur ${this.islandName || 'l\'île'}, ${save.name} ! Mme Brindille, qui s'occupe de l'île, t'attend juste à côté : va lui parler (avance vers elle, puis Espace).` : `Bienvenue sur ${this.islandName || 'l\'île'}, ${save.name} ! Va voir Mme Brindille à la mairie : elle a le plan de ta maison pour toi.`, null, 'happy');
    }, 900);
    else this.ui.toast(`Bon retour sur l'île, ${save.name} !`);
  }
  /** garde les réglages de la carte graphique déjà préparés : sinon ils étaient jetés en quittant une pièce, puis tout était recalculé à l'entrée suivante */
  private keptProg = 0;
  private keepPrograms() {
    const L = this.renderer.info.programs; if (!L || L.length === this.keptProg) return; this.keptProg = L.length;
    if (L.length < 400) for (const q of L as any[]) if (!q.kept22) { q.kept22 = true; q.usedTimes++; }
  }
  /** 10.6 : niveau d'image réellement utilisé (« auto » = celui choisi par la mesure) */
  qAuto?: QualiteAuto;
  qEff(): Niveau { const q = this.settings?.quality; if (q === 'basse' || q === 'moyenne' || q === 'haute') return q; return (this.qAuto ??= new QualiteAuto(carteGraphique(this.renderer))).niveau; }
  qT = 0;
  /** mesure les vraies images par seconde (pas le dt plafonné du jeu) et ajuste le niveau en « auto » */
  qTick() { const t = performance.now(), d = this.qT ? (t - this.qT) / 1000 : 0; this.qT = t; if (this.settings.quality !== 'auto' || !this.started || document.hidden) return; if (this.qEff() && this.qAuto!.mesure(d)) this.applySettings(); }
  resize() { const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight; const pr = finesse(this.qEff(), w, h); this.renderer.getPixelRatio() !== pr && this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.post?.setSize(w, h); }
  persist() { if (!this.save || !this.started) return;   // avant le démarrage, la position n'est pas encore connue
    if (this.where === 'home' && !this.interior) { this.save.x = this.pos.x; this.save.z = this.pos.z; } if (this.where === 'home') this.save.sol = this.auSol().slice(-300).map(({ k, ...o }) => o); this.net.save(this.save); }
  doEdit(k: string, v: any) { if (this.where === 'home') this.net.edit(k, v); else this.island.applyEdit(k, v); }
  built(kind: string) { return this.island && this.where === 'home' ? this.island.buildings.some((b) => b.kind === kind) : !!Object.values(this.edits).find((v: any) => v && v.kind === kind); }
  villagersIn() { return Object.values(this.edits).filter((v: any) => v && v.villager).map((v: any) => v.villager as string); }

  spawnCritters() {
    const se = seasonOf(), night = this.isNight(), th = this.theme?.id;
    const okC = (c: Critter) => (th ? (c.only === th || (!c.only && c.seasons.includes(se))) : (!c.only && c.seasons.includes(se))) && (!c.night || night) && hourOk(c, gameTime().h);
    const bugs = BUGS.filter((c) => okC(c) && (!c.cond || c.cond === 'souche'));
    for (let n = 0; n < 18 && bugs.length; n++) this.spawnBug(bugs);
    for (let n = 0; n < 24; n++) this.spawnFish(FISH.filter(okC));
    // 9.8 : sur une île de voyage, chaque bestiole exclusive se montre au moins une fois (avant : les plus rares pouvaient manquer tout le voyage)
    if (th) for (const c of [...BUGS, ...FISH].filter((x) => x.only === th && !x.cond)) {
      if (this.bugs.some((b) => b.c === c) || this.fishSh.some((f) => f.c === c)) continue;
      if (BUGS.includes(c)) this.spawnBug([c]); else this.spawnFishOf40(c);
    }
  }
  /** un poisson précis : on remplace une ombre de même eau par lui */
  spawnFishOf40(c: Critter) { const f = this.fishSh.find((x) => x.kind === c.where && !x.c.only); if (f) f.c = c; }
  /** insectes à dénicher : ils sortent quand on secoue un arbre ou qu'on frappe un rocher (pas à chaque fois) */
  surpriseBug(cond: 'secoue' | 'rocher', at: THREE.Vector3) {
    if (this.where !== 'home' && !this.theme) return; const se = seasonOf(); const night = this.isNight();
    const pool = BUGS.filter((c) => c.cond === cond && c.seasons.includes(se) && (!c.night || night) && hourOk(c, gameTime().h)); if (!pool.length || Math.random() > 0.14) return;
    const c = this.pickRare40(pool); if (Math.random() > this.rareW40(c) + 0.2) return;
    const base = at.clone().add(new THREE.Vector3(0.9, 0, 0.9)); base.y = heightAt(base.x, base.z);
    const m = P.bugMesh(c.look); m.scale.multiplyScalar(P.BUG_WORLD); this.scene.add(m); this.bugs.push({ mesh: m, c, base, ph: 0, flee: 0, mode: 'sol' });
    this.ui.toast(cond === 'secoue' ? `Oh ! Quelque chose est tombé de l'arbre…` : `Oh ! Quelque chose est sorti de sous le rocher…`);
  }
  spawnBug(pool: Critter[]) {
    const c = this.pickRare40(pool);
    const things = [...this.island.things.values()];
    let base: THREE.Vector3 | null = null; let mode = c.where;
    if (c.where === 'fleur') { const f = things.filter((t) => t.type === 'flower'); if (f.length) { const fl = f[Math.floor(Math.random() * f.length)].mesh; base = fl.position.clone(); base.y = Math.max(base.y + 0.22, new THREE.Box3().setFromObject(fl).max.y - 0.02); } else mode = 'air'; }   // posé sur la fleur, pas dedans
    if (c.where === 'arbre') { const f = things.filter((t) => t.type === 'tree' && t.data.kind !== 'stump' && t.data.kind !== 'bamboo'); if (f.length) { const t = f[Math.floor(Math.random() * f.length)]; base = t.mesh.position.clone().add(new THREE.Vector3(0, 0.75, 0)); const tr = new THREE.Raycaster(new THREE.Vector3(base.x, base.y, base.z + 1.2), new THREE.Vector3(0, 0, -1), 0, 1.2).intersectObject(t.mesh, true)[0]; base.z = tr ? tr.point.z + 0.005 : base.z + 0.3; } else mode = 'air'; }   // sur l'écorce, quelle que soit la grosseur du tronc
    if (c.where === 'souche') { const f = things.filter((t) => t.type === 'tree' && t.data.kind === 'stump'); if (!f.length) return; base = f[Math.floor(Math.random() * f.length)].mesh.position.clone().add(new THREE.Vector3(0, 0.32, 0)); mode = 'rocher'; }
    if (c.where === 'rocher') { const f = things.filter((t) => t.type === 'rock'); if (f.length) { const rk = f[Math.floor(Math.random() * f.length)].mesh; const bb = new THREE.Box3().setFromObject(rk); base = rk.position.clone(); base.y = bb.max.y - 0.03; } else return; }
    for (let k = 0; !base && k < 60; k++) {
      const i = Math.floor(Math.random() * W), j = Math.floor(Math.random() * H); if (!inside(i, j)) continue; const t = cell[idx(i, j)];
      if (c.where === 'plage') { if (t === 'sand' && this.island.flat(i, j, 'sand')) base = this.island.at(i, j); continue; }
      if (c.where === 'eau') { if (t === 'river' || t === 'pond') { const w = toWorld(i, j); const wa = waterAt(w.x, w.z); if (wa) base = new THREE.Vector3(w.x, wa.y + 0.02, w.z); } }
      else if (t === 'grass') { const q = this.island.at(i, j); if (mode === 'air' && things.some((o) => (o.type === 'tree' || o.type === 'rock') && Math.hypot(o.mesh.position.x - q.x, o.mesh.position.z - q.z) < 3.4)) continue; base = q; }   // les insectes volants tournent loin des arbres (ils ne passent plus à travers)
    }
    if (!base) return;
    const m = P.bugMesh(c.look); m.scale.multiplyScalar(P.BUG_WORLD); this.scene.add(m); this.bugs.push({ mesh: m, c, base, ph: Math.random() * 6, flee: 0, mode });
  }
  waterCells: Record<string, [number, number][]> | null = null;
  // ---------- 9.5 (22/12) : des plats utiles — manger un plat cuisiné donne un petit coup de pouce pendant 8 minutes ----------
  /** effet d'un plat : poisson ou citron = pêche facile ; fruits = chance (raretés plus fréquentes) ; légumes et pain = course rapide */
  dishBuff40(id: string): 'vitesse' | 'peche' | 'chance' | null {
    const m = /^plat26_(\d+)$/.exec(id); if (!m) return id === 'grillade22' ? 'vitesse' : null;
    const items = plats26[+m[1]]?.[2] ?? [];
    if (items.some((k) => k === 'sardine' || k === 'citron')) return 'peche';
    if (items.some((k) => ['pomme', 'poire', 'cerise', 'fraise', 'myrtille', 'melon', 'pasteque'].includes(k))) return 'chance';
    return 'vitesse';
  }
  /** effet en cours (ou rien) */
  buff40(): string { const b = (this.save as any)?.buff40; return b && b.until > Date.now() ? b.k : ''; }
  /** poids d'une bestiole au tirage : plus elle est rare, moins elle sort ; la chance double les raretés */
  rareW40(c: Critter) { const r = c.rare ?? 1; return this.buff40() === 'chance' && r < 1 ? Math.min(1, r * 2) : r; }
  pickRare40(pool: Critter[]) { const tot = pool.reduce((a, c) => a + this.rareW40(c), 0); let rr = Math.random() * tot; for (const x of pool) { rr -= this.rareW40(x); if (rr <= 0) return x; } return pool[pool.length - 1]; }
  spawnFish(pool: Critter[]) {
    // cases d'eau rangées par type (mer, rivière, étang) : chaque type a son quota, sinon les petits étangs ne reçoivent jamais de poisson
    if (!this.waterCells) { const wc: Record<string, [number, number][]> = { mer: [], riviere: [], etang: [] }; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (!inside(i, j) || !isWater(idx(i, j))) continue; const w = toWorld(i, j); const wa = waterAt(w.x, w.z); if (wa && wc[wa.kind]) wc[wa.kind].push([i, j]); } this.waterCells = wc; }
    const nb = (k: string) => this.fishSh.filter((f) => f.kind === k).length; const nPond = Math.min(8, Math.max(2, Math.round(this.waterCells.etang.length / 10)));
    const want = this.waterCells.etang.length && nb('etang') < nPond ? 'etang' : this.waterCells.riviere.length && nb('riviere') < 8 ? 'riviere' : 'mer';
    const cells = this.waterCells[want];
    for (let k = 0; k < 40; k++) {
      const [i, j] = cells.length ? cells[Math.floor(Math.random() * cells.length)] : [Math.floor(Math.random() * W), Math.floor(Math.random() * H)]; if (!inside(i, j)) continue; const kk = idx(i, j);
      if (!isWater(kk) || this.island.occ[kk] === 2) continue;
      const w = toWorld(i, j); const wa = waterAt(w.x, w.z); if (!wa) continue;
      if (wa.kind === 'mer' && (coastAt(w.x, w.z) < -6 || coastAt(w.x, w.z) > -1.4)) continue;
      if (this.fishSh.some((o) => Math.hypot(o.base.x - w.x, o.base.z - w.z) < (wa.kind === 'mer' ? 3.0 : wa.kind === 'etang' ? 1.4 : 2.0))) continue;   // les ombres ne se superposent pas
      { let ok = true; for (let a = 0; a < 8 && ok; a++) { const rr = wa.kind === 'mer' ? 1.15 : wa.kind === 'etang' ? 0.5 : 0.75; const q = waterAt(w.x + Math.cos(a * 0.785) * rr, w.z + Math.sin(a * 0.785) * rr); if (!q || q.kind !== wa.kind) ok = false; } if (!ok) continue; }   // ombre entièrement dans l'eau, loin du bord
      const p2 = pool.filter((f) => f.where === wa.kind || (f.where === 'etang' && wa.kind === 'riviere' && !ponds.length)); if (!p2.length) continue;
      const c = this.pickRare40(p2); const sh = P.fishShadow(c.size ?? 1); sh.position.set(w.x, wa.y + 0.01, w.z); this.scene.add(sh);
      this.fishSh.push({ mesh: sh, c, base: new THREE.Vector3(w.x, wa.y + 0.01, w.z), ph: Math.random() * 6, kind: wa.kind }); return;
    }
  }
  isNight() { return gameTime().phase !== 'jour'; }   // aube et crépuscule comptent : les créatures nocturnes y apparaissent aussi
  isTwilight() { const p = gameTime().phase; return p === 'aube' || p === 'crepuscule'; }

  // ---------- entrées ----------
  bindInput() {
    (addEventListener('keydown', (e) => {
      if ((e.target as any)?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if ((this.keys.add(k), !!this.started)) {
        if (k === ' ' && this.slingReady()) {
          (e.preventDefault(), !e.repeat && this.startAim());
          return;
        }
        if (k === ' ' || k === 'e' || k === 'enter') {
          if ((e.preventDefault(), e.repeat && !this.ui.dialogOpen)) return;
          this.ui.dialogOpen ? this.ui.advance() : this.action();
        }
        // pendant un dialogue, les raccourcis (téléphone, sac, roue, gestes, outils…) sont ignorés : ils s'ouvraient derrière la bulle et le jeu restait bloqué ensuite
        if (this.ui.dialogOpen) {
          if (k === 'tab') e.preventDefault();
          if (k === 'escape' && !e.repeat) this.ui.escapeDialog();
          return;
        }
        if (
          (k === 'tab' && (e.preventDefault(), this.ui.toggleWheel()),
          k === 'i' && this.ui.toggleInventory(),
          (k === 't' || k === 'p') && this.ui.togglePhone(),
          k === 'escape')
        ) {
          if (this.ui.escape()) return;
          if (this.placing) return this.cancelPlacing();
          if (this.carry) return this.cancelCarry36();
          if (this.deco) return this.toggleDeco();
          this.ui.togglePause();
        }
        if (k === 'c' && !this.interior) {
          let obj = this.front22();
          if (obj?.k.includes('barbecue')) {
            if (this.edits['fire22:' + obj.id]) this.cook26();
            else this.ui.toast('Espace pour allumer le barbecue.');
            return;
          }
        }
        (k === 'c' && this.ui.toggleEmotes(), k === 'f' && this.ui.toggleMenu());
        if (k === 'v') { this.cycleCam(); return; }
        (k >= '1' && k <= '9' && this.setTool(TOOLS[+k - 1]?.id ?? 'none'),
          k === 'm' && this.toggleDeco(),
          k === 'g' && !this.interior && (this.placing || this.deco) && this.toggleTopView(),
          k === 'h' && !this.interior && (this.placing || this.deco) && this.toggleGrid(),
          k === 'x' && !e.repeat && (this.carry ? this.decoStow() : this.stow22()),
          k === 'r' && (this.placing as any)?.kind === 'plan35' && !e.repeat && this.rotPlan35(e.shiftKey),
          k === 'r' && this.carry && !e.repeat && (e.preventDefault(), this.rotCarry36(e.shiftKey)));
      }
    }),
      addEventListener('keyup', (e) => {
        const k = e.key.toLowerCase();
        (this.keys.delete(k), k === ' ' && this.aim && this.releaseAim());
      }),
      // fenêtre quittée (Alt+Tab…) : on relâche toutes les touches, sinon le personnage continue de marcher tout seul
      addEventListener('blur', () => { this.keys.clear(); this.joy.on = false; }),
      document.addEventListener('visibilitychange', () => { if (document.hidden) { this.keys.clear(); this.joy.on = false; this.persist?.(); } }),
      addEventListener('pagehide', () => { try { this.persist(); } catch { /* */ } }));
    {
      let drag = false,
        lx = 0,
        ly = 0;
      (this.canvas.addEventListener('pointerdown', (e) => {
        if (this.topView && !this.interior && !this.ui.blocking() && e.button === 0) {
          (this.aimTop(e.clientX, e.clientY), this.action());
          return;
        }
        this.ui.blocking() || e.pointerType === 'touch' || ((drag = true), (lx = e.clientX), (ly = e.clientY));
      }),
        addEventListener('pointerup', () => (drag = false)),
        addEventListener('pointermove', (e) => {
          if (this.aim) {
            ((this.aim.yaw -= e.movementX * 0.004), (this.aim.pitch = Math.max(0.15, Math.min(1.35, this.aim.pitch - e.movementY * 0.004))));
            return;
          }
          if (this.topView && !this.interior) {
            this.aimTop(e.clientX, e.clientY);
            return;
          }
          if (!drag) return;
          const dx = e.clientX - lx,
            dy = e.clientY - ly;
          lx = e.clientX;
          ly = e.clientY;
          if (this.interior) {
            this.roomYaw29 = (this.roomYaw29 || 0) - dx * 0.006;
            return;
          }
          ((this.camInputT = this.camRotT = performance.now()), (this.camYaw -= dx * 0.006), this.camMode === 'fps' && (this.camPitch = Math.max(-0.9, Math.min(0.7, this.camPitch - dy * 0.004))));
        }),
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault()));
      this.bindTouchCam();
    }
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.ui.blocking()) {
          if (this.interior) {
            this.roomZoom29 = Math.min(1.28, Math.max(0.69, (this.roomZoom29 || 1) + Math.sign(e.deltaY) * 0.07));
            return;
          }
          if (this.topView) {
            this.topH += Math.sign(e.deltaY) * 3;
            return;
          }
          ((this.camInputT = performance.now()), (this.camDist = Math.max(8, Math.min(24, this.camDist + Math.sign(e.deltaY)))), (this.camH = this.camDist * 0.52));
        }
      },
      { passive: true },
    );
  }
  /** lance-pierre en main et rien à ramasser tout près : Espace (ou A au doigt) maintenu = viser, relâché = tirer */
  slingReady() {
    return !this.ui.dialogOpen && !this.interior && this.save.tool === 'slingshot' && !this.ui.blocking() && !this.busy && !this.aim &&
      !this.island.drops.some((d) => Math.hypot(d.mesh.position.x - this.pos.x, d.mesh.position.z - this.pos.z) < 1.8);
  }
  /** touche V (ou bouton « Vue » au doigt) : change de vue ; dans une maison, fait le tour de la pièce */
  cycleCam() {
    if (this.interior) { this.roomYaw29 = (this.roomYaw29 || 0) + Math.PI; return; }
    // 22/12 : vue par défaut « bas » (caméra basse derrière le personnage, on voit le ciel et l'horizon) ; l'ancienne vue haute reste dans le cycle.
    this.camMode = this.camMode === 'bas' ? 'iso' : this.camMode === 'iso' ? 'tps' : this.camMode === 'tps' ? 'fps' : 'bas';
    (this.camMode === 'tps' || this.camMode === 'fps') && (this.camYaw = this.facing + Math.PI);
    this.camPitch = 0;
    const doigt = matchMedia('(pointer: coarse)').matches;
    this.ui.toast({ bas: 'Vue normale', iso: 'Vue de haut', tps: 'Vue derrière l\'épaule', fps: doigt ? 'Vue à la première personne (glisse le doigt pour regarder)' : 'Vue à la première personne (glisse la souris pour regarder)' }[this.camMode]);
  }
  /** 10.7 (22/12) : caméra au doigt. Un doigt qui glisse sur l'écran tourne la caméra (comme la souris), deux doigts pincent pour zoomer.
   *  Le joystick et les boutons sont des éléments à part : leurs doigts n'arrivent jamais ici. */
  bindTouchCam() {
    const pts = new Map<number, { x: number; y: number }>(); let pinch0 = 0, dist0 = 0;
    const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    const zoomRef = () => (this.interior ? this.roomZoom29 || 1 : this.topView ? this.topH : this.camDist);
    this.canvas.style.touchAction = 'none';
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || this.ui.blocking()) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { pinch0 = gap(); dist0 = zoomRef(); }
    });
    addEventListener('pointermove', (e) => {
      const P = pts.get(e.pointerId); if (!P || e.pointerType !== 'touch') return;
      const dx = e.clientX - P.x, dy = e.clientY - P.y; P.x = e.clientX; P.y = e.clientY;
      if (this.ui.blocking()) return;
      if (pts.size >= 2) {
        const k = pinch0 / Math.max(20, gap()); // doigts qui s'écartent → k < 1 → on se rapproche
        if (this.interior) this.roomZoom29 = Math.min(1.28, Math.max(0.69, dist0 * k));
        else if (this.topView) this.topH = Math.max(12, Math.min(80, dist0 * k));
        else { this.camInputT = performance.now(); this.camDist = Math.max(8, Math.min(24, dist0 * k)); this.camH = this.camDist * 0.52; }
        return;
      }
      if (this.aim) { this.aim.yaw -= dx * 0.006; this.aim.pitch = Math.max(0.15, Math.min(1.35, this.aim.pitch - dy * 0.006)); return; }
      if (this.topView && !this.interior) return;
      if (this.interior) { this.roomYaw29 = (this.roomYaw29 || 0) - dx * 0.008; return; }
      this.camYaw -= dx * 0.008; this.camInputT = this.camRotT = performance.now();
      if (this.camMode === 'fps') this.camPitch = Math.max(-0.9, Math.min(0.7, this.camPitch - dy * 0.006));
    });
    const up = (e: PointerEvent) => { if (pts.delete(e.pointerId) && pts.size === 2) { pinch0 = gap(); dist0 = zoomRef(); } };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  /** outil tenu + variante de couleur choisie à l'établi (« axe#3 ») */
  toolKey(id = this.save.tool) { const v = ((this.save as any).toolSkin ?? {})[id] | 0; return v && id !== 'none' ? id + '#' + v : id; }
  setToolSkin(id: string, v: number) { const S = this.save as any; S.toolSkin ??= {}; S.toolSkin[id] = v; if (this.save.tool === id) this.player.setTool(this.toolKey()); this.persist(); }
  setTool(id: string) {
    if (this.busy || this.interior) return; if (id !== 'none' && id === this.save.tool) id = 'none';
    if (!this.save.tools.includes(id)) return;
    this.save.tool = id; this.player.setTool(this.toolKey());
    if (id !== 'none') { this.player.act('raise'); this.player.setMood('happy', 1.1); this.sfx.play('pop'); }
    this.ui.refresh(); this.persist();
  }

  // ---------- action (Espace) ----------
  dir() { return new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing)); }
  front(d = 1.0) { return new THREE.Vector3(this.pos.x + Math.sin(this.facing) * d, 0, this.pos.z + Math.cos(this.facing) * d); }
  frontCell(d = 1.0) { if (this.topView && this.cursor && (this.placing || this.deco)) return toCell(this.cursor.x, this.cursor.z); const f = this.front(d); return toCell(f.x, f.z); }
  topView = false; cursor: THREE.Vector3 | null = null;
  /** vue de dessus avec quadrillage, pour aménager l'île : on vise à la souris, clic = poser */
  /** quadrillage visible en mode construction / aménagement (touche H), sans passer en vue de dessus */
  gridOn = false;
  toggleGrid(on = !this.gridOn) { this.gridOn = on; this.island?.setGrid(on || this.topView); this.ui.toast(on ? 'Quadrillage affiché (H pour le cacher). 1 case = 1 mètre.' : 'Quadrillage caché.'); }
  /** dans une maison : centre de la case (1 m) la plus proche, comme dehors (plus de demi-cases) */
  cellSnap(v: number, size: number) { return Math.floor(v + size / 2) - size / 2 + 0.5; }
  /** minuit passé pendant qu'on joue : les limites « une fois par jour » repartent à zéro, nouvelles surprises du jour */
  checkNewDay() { if (!this.save || !this.started) return; if (this.shared?.quest && this.shared.museum) this.syncQuestMuseum(); const d = today(); if (this.save.day === d) return; this.save.day = d; this.save.daily = {}; this.persist(); if (this.where !== 'home') return; if (this.interior) this.rampRebuild = true; else { this.aube = true; this.spawnDaily(); } }
  /** le jour a changé pendant la partie : l'île est refaite (coquillages, fruits, étoiles à creuser, saison) dès qu'on est tranquille.
   *  Avant, il fallait recharger la page pour les voir. */
  private aube = false;
  private leverJour() {
    if (!this.aube || this.interior || this.where !== 'home') return;
    if (this.ui.blocking() || this.busy || this.placing || this.deco || this.fishing || this.swimming || this.seat || this.entering || this.traveling || this.topView) return;
    this.aube = false; this.ui.fade(() => { if (!this.interior && this.where === 'home') this.rebuildHome(); }, 'Un nouveau jour se lève…');
  }
  /** les insectes et poissons qui ne sont plus de leur heure (nuit / jour) ou de leur saison s'en vont tout seuls */
  critterTimeCheck() {
    const se = seasonOf(), night = this.isNight(), th = this.theme?.id;
    const ok = (c: Critter) => (th ? c.only === th || (!c.only && c.seasons.includes(se)) : !c.only && c.seasons.includes(se)) && (!c.night || night) && !((c as any).day && night) && hourOk(c, gameTime().h);
    for (const b of this.bugs) if (!b.flee && !ok(b.c) && Math.random() < 0.5) b.flee = 0.01;
    for (let n = this.fishSh.length - 1; n >= 0; n--) { const f = this.fishSh[n]; if (ok(f.c) || f === this.fishing?.sh) continue; this.scene.remove(f.mesh); this.fishSh.splice(n, 1); }
  }
  /** caché derrière un arbre ou une maison : on voit la silhouette du personnage à travers (pas de transparence du décor, refusée).
   *  La silhouette est dessinée juste avant le personnage, seulement là où le décor le cache. */
  private silMat: THREE.MeshBasicMaterial | null = null; private silT = 0;
  _silRc: THREE.Raycaster | null = null;
  updateSilhouette() {
    // 22/12 : la silhouette ne s'affiche plus que si un BÂTIMENT cache le personnage (avant : dès qu'un feuillage passait devant,
    // et parfois sans rien devant). Test toutes les 6 images sur les boîtes des bâtiments (camObs) ; jamais à l'intérieur.
    if (this.silMat && this.silT % 6 === 0) this.safe('silhouette', () => {
      let hid = false;
      if (!this.interior && this.island && this.camNear.length) {
        const c = this.camera.position;
        for (const dy of [0.4, 0.95]) { const o = new THREE.Vector3(this.pos.x, this.pos.y + dy, this.pos.z); if (this.camHit(c, o) < c.distanceTo(o) - 0.25) { hid = true; break; } }
      }
      // 3.2 (22/12 soir) : feuillage d'un arbre qui cache TOUT le personnage (tête et taille) → silhouette aussi.
      // Les arbres ne bougent jamais la caméra et ne deviennent pas transparents (règles de la créatrice) : la silhouette suffit à ne pas le perdre.
      if (!hid && !this.interior && this.island) {
        const c = this.camera.position, P = this.pos;
        const trees: THREE.Object3D[] = []; for (const t of this.island.things.values() as any) { if (t.type === 'tree' && t.mesh?.visible && Math.hypot(t.mesh.position.x - P.x, t.mesh.position.z - P.z) < 9) trees.push(t.mesh); }
        if (trees.length) {
          const rc = (this._silRc ??= new THREE.Raycaster());
          hid = [0.45, 1.0].every((dy) => { const o = new THREE.Vector3(P.x, P.y + dy, P.z), d = o.clone().sub(c), L = d.length(); rc.set(c, d.divideScalar(L)); rc.near = 0.1; rc.far = L - 0.3; return rc.intersectObjects(trees, true).some((h: any) => h.object.visible && h.object.isMesh); });
        }
      }
      this.silMat!.visible = hid;
    });
    if ((this.silT = (this.silT + 1) % 30) !== 1 && (this.player.root as any).userData.silOk) return;
    this.silMat ??= new THREE.MeshBasicMaterial({ color: 0xffe7b0, depthWrite: false, depthFunc: THREE.GreaterDepth, fog: false });
    this.player.root.traverse((o: any) => {
      if (!o.isMesh || o.userData.isSil || o.userData.sil) return;
      o.renderOrder = 1000;   // tout le corps (même les maillages animés) passe après la silhouette : plus de tache crème sur la tête quand l'outil passe derrière
      if (o.isSkinnedMesh) return; const m = new THREE.Mesh(o.geometry, this.silMat!); m.userData.isSil = true; m.renderOrder = 999; m.castShadow = m.receiveShadow = false; m.raycast = () => {}; o.add(m); o.userData.sil = m;
    });
    (this.player.root as any).userData.silOk = true;
  }
  toggleTopView(on = !this.topView) { this.topView = on; this.cursor = on ? this.pos.clone() : null; this.island?.setGrid(on || this.gridOn); this.ghostKey = ''; this.ui.setTopView?.(on); if (on) this.ui.toast(matchMedia('(pointer: coarse)').matches ? 'Vue de dessus : touche l\'endroit choisi pour poser.' : 'Vue de dessus : vise avec la souris, clic pour poser, molette pour zoomer, G pour revenir.'); }
  nearest(types: string[], r = 1.6) {
    let best: any = null, bd = r; const f = this.front(0.7);
    // index par type, refait une fois par image (avant : toute l'île parcourue à chaque appel, plusieurs fois par image)
    const T: any = this; if (T._nearFc !== this.fc || T._nearIsl !== this.island) { const m = new Map<string, any[]>(); for (const t of this.island.things.values()) { let l = m.get(t.type); if (!l) m.set(t.type, (l = [])); l.push(t); } T._nearIdx = m; T._nearFc = this.fc; T._nearIsl = this.island; }
    for (const ty of types) for (const t of T._nearIdx.get(ty) ?? []) { if (this.island.things.get(t.key) !== t) continue; const d = Math.hypot(t.mesh.position.x - f.x, t.mesh.position.z - f.z); if (d < bd) { bd = d; best = t; } }
    return best;
  }
  nearestNPC(r = 1.8) { let best: NPC | null = null, bd = r; for (const n of this.npcs) { if (!n.toy.root.visible) continue; const d = n.toy.root.position.distanceTo(this.pos); if (d < bd) { bd = d; best = n; } } return best; }
  doorLock: string | null = null;
  stairsLock = false;
  /** escalier du musée : on change d'étage en marchant dessus (ou avec Espace) */
  takeStairs(to) {
    if (this.stairsLock || this.moveAnim) return;
    this.stairsLock = true;
    const go = () => {
      (this.sfx.play('door'),
        this.ui.fade(() => {
          if (to.descend) {
            const top = new THREE.Vector3(INT_ORIGIN.x + to.descend.x, INT_ORIGIN.y + to.descend.y, INT_ORIGIN.z + to.descend.z);
            (this.pos.copy(top),
              this.player.root.position.copy(top),
              (this.facing = 0),
              (this.player.root.rotation.y = 0),
              (this.camYaw = 0),
              (this.moveAnim = { from: top.clone(), to: new THREE.Vector3(INT_ORIGIN.x + to.x, INT_ORIGIN.y, INT_ORIGIN.z + to.z), t: 0, dur: 1.4, arc: 0 }),
              (this.player.anim.speed = 1));
          } else
            (this.pos.set(INT_ORIGIN.x + to.x, INT_ORIGIN.y, INT_ORIGIN.z + to.z),
              this.player.root.position.copy(this.pos),
              (this.facing = to.face ?? Math.PI));
          (this.camera.position.set(this.pos.x, this.pos.y + 7, this.pos.z + 9), to.txt && this.ui.toast(to.txt));
        }));
    };
    if (to.climb) {
      const top = new THREE.Vector3(INT_ORIGIN.x + to.climb.x, INT_ORIGIN.y + to.climb.y, INT_ORIGIN.z + to.climb.z);
      this.facing = Math.PI;
      const f0 = to.from;
      (f0 && (this.pos.set(INT_ORIGIN.x + f0.x, INT_ORIGIN.y, INT_ORIGIN.z + f0.z), this.player.root.position.copy(this.pos)),
        (this.moveAnim = { from: this.pos.clone(), to: top, t: 0, dur: 1.5, arc: 0 }),
        (this.player.root.rotation.y = Math.PI),
        (this.player.anim.speed = 1),
        ((this.moveAnim as any).after20 = go));
    } else go();
  }
  fc = 0; private trimmed = new WeakSet<THREE.Object3D>();
  /** les petits objets (fleurs, herbes, coquillages, petits détails) n'ont pas besoin de projeter d'ombre */
  trimShadows() { const sp = new THREE.Sphere(); const sc = new THREE.Vector3(); this.scene.traverse((o: any) => { if (!o.isMesh || !o.castShadow || this.trimmed.has(o)) return; this.trimmed.add(o); if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); sp.copy(o.geometry.boundingSphere); o.getWorldScale(sc); const r = sp.radius * Math.max(sc.x, sc.y, sc.z); if (r < 0.32 && !o.isSkinnedMesh) { let p = o.parent, isActor = false; while (p) { if (p.userData?.actor || p.userData?.animal) { isActor = true; break; } p = p.parent; } if (!isActor) o.castShadow = false; } }); }
  /** un habitant (corps ~0,4) a-t-il la place ici ? (pour ne plus rentrer dans les murs) */
  roomFor(x: number, z: number, y: number, r: number) { for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; if (!this.island.canStand(x + Math.cos(a) * r, z + Math.sin(a) * r, y, false).ok) return false; } return true; }
  nearDoor() { return this.island.buildings.find((b) => Math.hypot(b.door.x - this.pos.x, b.door.z - this.pos.z) < 1.5); }
  lastAct = 0;
  /** action impossible : le personnage fait « non » de la tête + message */
  refuse(msg: string) { this.player.act('no'); this.sfx.play('nope'); this.ui.toast(msg); }
  action() {
    if (this.ui.dialogOpen) return;   // un appui gardé en mémoire ne doit pas relancer une action (ou un 2e dialogue) pendant qu'on parle
    // appui pendant un geste (coup de hache, pelle…) : gardé en mémoire et joué dès que le geste finit,
    // au lieu d'être ignoré sans rien dire (signalé par les bots : « la hache ne donne rien »)
    if (this.busy || this.moveAnim) {
      this.actQueued = performance.now();
      if (!this.actQT) this.actQT = setInterval(() => {
        if (performance.now() - this.actQueued > 900) { clearInterval(this.actQT); this.actQT = 0; return; }
        if (!this.busy && !this.moveAnim) { clearInterval(this.actQT); this.actQT = 0; this.lastAct = 0; this.action(); }
      }, 40);
      return;
    }
    if (this.seat) return this.standUp();
    if (this.interior?.kind === 'musee' && this.passage33()) return;
    {
      const now = performance.now();
      if (now - this.lastAct < 300) return;
      this.lastAct = now;
    }
    if (this.fishing) return this.pecheAction(); // pêche à jauge (PR 2)
    {
      const L = this.ladderNear();
      if (L) return this.climbLadder(L);   // Espace = grimper ; X = reprendre l'échelle
    }
    if (this.placing) return this.place();
    if (this.deco && (this.carry || this.decoTarget())) return this.decoAction();
    if (this.interior && !this.deco && utiliserMeuble(this)) return;   // lampe, frigo, tiroir, cuisinière, radio, siège (8.9)
    // hache en main juste devant un arbre : on coupe, même si un feu de camp ou un objet est posé à côté (avant, l'action allumait/éteignait le feu sans rien dire)
    const axeTree = !this.interior && (this.save.tool === 'axe' || this.save.tool === 'axe_pierre') && this.nearest(['tree'], 1.1);
    if (!axeTree && this.useStation()) return;
    if (!this.interior && this.bottlePos && this.bottlePos.distanceTo(this.pos) < 1.4) {
      this.readBottle();
      return;
    }
    if (!this.interior && this.merchant && this.merchant.npc.toy.root.position.distanceTo(this.pos) < 1.8) {
      this.talkMerchant();
      return;
    }
    if (!this.interior) {
      const an = this.animals.find((x) => x.npc.toy.root.position.distanceTo(this.pos) < 1.5);
      if (an) {
        this.talkAnimal(an);
        return;
      }
    }
    if (!this.interior) {
      const c = this.frontCell(1),
        pl = this.island.things.get('plant:' + c.i + ',' + c.j);
      if (pl && pl.data?.kind === 'veg' && pl.data.stage === 2) {
        const n = 2 + Math.floor(Math.random() * 2);
        if (!this.bagRoom(Array(n).fill(pl.data.veg))) return this.ui.toast('Ton sac est plein.');
        return void this.claimDuo('plant:' + c.i + ',' + c.j + '@' + (pl.data.t ?? ''), () => {
          if (!this.give(pl.data.veg, n)) return this.ui.toast('Ton sac est plein.');
          (this.doEdit('plant:' + c.i + ',' + c.j, null),
            this.player.act('pick'),
            this.sfx.play('pop'),
            this.persist());
        });
      }
    }
    if (this.interior) return this.interiorAction();
    if (this.swimming) {
      this.dive();
      return;
    }
    const tool = this.save.tool,
      npc = this.nearestNPC();
    if (npc && (tool === 'none' || npc.toy.root.position.distanceTo(this.pos) < 1.3)) return this.talkTo(npc);
    const bld = this.nearDoor();
    if (bld && this.facingDoor(bld)) return this.ui.toast('Pousse un peu la porte.');
    {
      const pick = this.nearest(['shell', 'special', 'flower', 'weed'], 1.1);
      if (
        pick &&
        !(tool === 'can' && pick.type === 'flower') &&
        !(tool === 'shovel' && this.island.things.get('dig:' + this.frontCell(1).i + ',' + this.frontCell(1).j))
      )
        return this.pickUp(pick);
    }
    if (tool === 'none') {
      const tree = this.nearest(['tree'], 1.4);
      if (tree) return this.shake(tree);
      const berry = this.nearest(['berry'], 1.3);
      if (berry) {
        if (this.island.edits['picked:' + berry.i + ',' + berry.j] === today()) {
          this.ui.toast("Plus de baies aujourd'hui : reviens demain !");
          return;
        }
        return void this.claimDuo('picked:' + berry.i + ',' + berry.j + '@' + today(), () => {
          if (!this.give(berry.data.fruit, 3)) return;
          (this.player.act('pickup'),
            this.sfx.play('rustle'),
            this.doEdit('picked:' + berry.i + ',' + berry.j, today()),
            berry.mesh.getObjectByName('fruits')?.removeFromParent());
        });
      }
      const bush = this.nearest(['bush'], 1.3);
      if (bush) {
        return void this.claimDuo('gone:' + bush.i + ',' + bush.j, () => {
          if (!this.give('buisson')) return;
          (this.player.act('pickup'),
            this.sfx.play('rustle'),
            this.doEdit('gone:' + bush.i + ',' + bush.j, 1));
        });
      }
      {
        const c = this.frontCell(1),
          pl = this.island.things.get('plant:' + c.i + ',' + c.j);
        if (pl && pl.data?.kind === 'bush') {
          return void this.claimDuo('plant:' + c.i + ',' + c.j + '@' + (pl.data.t ?? ''), () => {
            if (!this.give('buisson')) return;
            this.doEdit('plant:' + c.i + ',' + c.j, null);
          });
        }
      }
      return bld ? this.enter(bld) : this.bareTouch ? this.bareTouch() : this.player.act('jump');   // mains nues : réponse selon la matière (animations/anim_outils.js)
    }
    if (tool === 'shovel') return this.dig();
    if (tool === 'rod') return this.cast();
    if (tool === 'net') return this.swingNet();
    if (tool === 'axe' || tool === 'axe_pierre') return this.chop(tool === 'axe_pierre');
    if (tool === 'can') return this.waterFlowers();
    if (tool === 'ladder') return this.useLadder();
    if (tool === 'pole') return this.usePole();
    if (tool === 'slingshot') return this.shoot();
  }
  facingDoor(b: Bld) { const dx = b.door.x - this.pos.x, dz = b.door.z - this.pos.z; return Math.hypot(dx, dz) < 0.7 || Math.cos(Math.atan2(dx, dz) - this.facing) > 0.2; }
  /** donne à coup sûr : si le sac est plein, l'objet attend et arrive tout seul dès qu'il y a de la place (avant : cadeaux, plans et bois étaient perdus) */
  donner(id: string, n = 1): boolean {
    if (this.bagRoom(Array(n).fill(id)) && this.give(id, n)) return true;
    (this.save.attente ??= []).push({ id, n }); this.persist();
    this.ui.toast(`Ton sac est plein : ${itemDef(id).name} t'attend. Fais de la place pour le recevoir.`, true); return false;
  }
  /** remet ce qui attendait, dans l'ordre, tant que le sac a de la place */
  recevoirAttente() {
    const A = this.save?.attente; if (!A?.length || !this.started) return;
    while (A.length && this.bagRoom(Array(A[0].n).fill(A[0].id))) { const o = A.shift()!; if (!this.give(o.id, o.n)) { A.unshift(o); break; } }
  }
  give(id: string, n = 1): boolean {
    if (id === 'sac_poufs') { this.save.money += 10000 * n; this.sfx.play('coin' as any); (window as any).__ilePickup?.('__poufs', 10000 * n); this.ui.refresh(); return true; }
    const d = itemDef(id); const stack = d.kind !== 'fish' && d.kind !== 'bug' && d.kind !== 'furniture' && d.kind !== 'plan';
    const slot = stack ? this.save.inv.find((s) => s.id === id && s.n + n <= 30) : null;   // une pile ne dépasse jamais 30
    if (slot) slot.n += n; else { if (this.save.inv.length >= this.save.bag) { this.ui.toast('Ton sac est plein.'); return false; } this.save.inv.push({ id, n }); }
    (window as any).__ilePickup?.(id, n); // notification de ramassage en bas à droite
    this.ui.refresh(); this.persist(); return true;
  }
  /** nombre de cases de sac nécessaires pour recevoir ces objets (les objets empilables vont sur une pile existante) */
  slotsNeeded(ids: string[]): number {
    const piles = this.save.inv.map((s) => ({ id: s.id, n: s.n })); let need = 0;
    for (const id of ids) {
      if (id === 'sac_poufs') continue;
      const d = itemDef(id), stack = d.kind !== 'fish' && d.kind !== 'bug' && d.kind !== 'furniture' && d.kind !== 'plan';
      const p = stack ? piles.find((s) => s.id === id && s.n < 30) : null;
      if (p) p.n++; else { need++; piles.push({ id, n: 1 }); }
    }
    return need;
  }
  /** vrai si tous ces objets rentrent dans le sac */
  bagRoom(ids: string[]): boolean { return this.save.inv.length + this.slotsNeeded(ids) <= this.save.bag; }
  take(id: string, n = 1) { let left = n; for (let i = this.save.inv.length - 1; i >= 0 && left > 0; i--) { const s = this.save.inv[i]; if (s.id !== id) continue; const k = Math.min(left, s.n); s.n -= k; left -= k; if (s.n <= 0) this.save.inv.splice(i, 1); } this.ui.refresh(); this.persist(); return left === 0; }

  // ---------- surprises du jour : bouteille à la mer, marchand ambulant ----------
  daily: THREE.Object3D[] = []; bottlePos: THREE.Vector3 | null = null; merchant: { npc: NPC; kind: string; stock: string[] } | null = null;
  // ---------- 9.7 (22/12) : marchands à jour fixe, stock tourné vers ce qui manque, visiteuse de passage trois jours ----------
  /** emploi du temps des marchands : un par jour de la semaine (dimanche matin : les navets) */
  static MERCH40 = ['navets', 'fleuriste', 'tisserande', 'colporteur', 'maraicher', 'plans', 'antiquaire'];
  static MERCH_NAME40: Record<string, string> = { navets: 'Ninon et ses navets (le matin)', fleuriste: 'Capucine la fleuriste', tisserande: 'Mme Laine la tisserande', colporteur: 'Barnabé le colporteur', maraicher: 'Émile et son verger', plans: 'Alix et ses plans', antiquaire: 'Mona et ses œuvres d\u2019art' };
  scheduleText40() { const J = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']; return [1, 2, 3, 4, 5, 6, 0].map((d) => `${J[d]} : ${(Game as any).MERCH_NAME40[(Game as any).MERCH40[d]]}`).join(' · '); }
  /** ce que la joueuse possède déjà (sac, maison, île) : les marchands proposent d'abord le reste */
  owned40() { const s = new Set<string>(this.save.inv.map((x) => x.id)); for (const [k, v] of Object.entries(this.edits)) { if (k.startsWith('int:') && Array.isArray(v)) for (const m of v as any[]) s.add(m.id); if (k.startsWith('obj:') && v && (v as any).k) s.add((v as any).k); } return s; }
  /** visiteuses : une par semaine, du mercredi au vendredi, près du camping (ou de la mairie) */
  static VISIT40 = [
    { id: 'v_ambre', name: 'Ambre la voyageuse', look: { species: 'fox', outfit: ['coat', 0xd98a4a, 0xffffff], acc: [['backpack', 0x6aa060]] }, gift: ['f_pictureframe_standing_A', 'f_lamp_table'] },
    { id: 'v_pio', name: 'Pio le photographe', look: { species: 'penguin', outfit: ['sweater', 0x4a6ad0, 0xffffff], acc: [['cap', 0xf0c040]] }, gift: ['f_pictureframe_large_A', 'f_book_set'] },
    { id: 'v_mirabelle', name: 'Mirabelle la botaniste', look: { species: 'hedgehog', outfit: ['dress', 0x8ac06a, 0xffffff], acc: [['flowercrown']] }, gift: ['f_cactus_medium_A', 'f_cactus_small_A'] },
    { id: 'v_oscar', name: 'Oscar le marin', look: { species: 'otter', outfit: ['overalls', 0x2a4a8a, 0xffffff], acc: [['cap', 0x2a4a8a]] }, gift: ['f_shelf_B_small_decorated', 'f_chair_stool_wood'] },
  ];
  visitor40: NPC | null = null;
  visitInfo40() {
    if (!this.save) return null;   // appelé avant que la partie soit chargée (bloquait le démarrage le mercredi, 23/12)
    const now = new Date(), wd = now.getDay(), day = wd - 3; if (day < 0 || day > 2) return null;
    const week = Math.floor((Date.now() / 86400000 + 3) / 7), V = (Game as any).VISIT40, v = V[week % V.length], se = seasonOf();
    const pool = [...FISH, ...BUGS].filter((c) => !c.only && c.seasons.includes(se) && (c.rare ?? 1) >= 0.5 && !c.night).map((c) => c.id).concat(['pomme', 'poire', 'cerise', 'coco']);
    const want = pool[hashStr(v.id + week) % pool.length], gift = v.gift[week % v.gift.length];
    const S: any = this.save; if (!S.visit40 || S.visit40.w !== week) S.visit40 = { w: week, met: false, done: false };
    return { v, day, want, gift, st: S.visit40 };
  }
  spawnVisitor40() {
    if (this.visitor40) { this.visitor40.toy.root.removeFromParent(); this.npcs = this.npcs.filter((n) => n !== this.visitor40); this.visitor40 = null; }
    if (this.where !== 'home' || !this.island) return; const vi = this.visitInfo40(); if (!vi) return;
    const hub = this.island.buildings.find((b) => b.kind === 'camping') ?? this.island.buildings.find((b) => b.kind === 'mairie') ?? this.island.buildings.find((b) => b.kind === 'tente'); if (!hub) return;
    let spot: THREE.Vector3 | null = null;
    for (const [dx, dz] of [[-3, 3], [3, 3.5], [-6, 4], [6, 4], [0, 7], [-2, 8]]) { const c = toCell(hub.door.x + dx, hub.door.z + dz); if (inside(c.i, c.j) && cell[idx(c.i, c.j)] === 'grass' && !this.island.occ[idx(c.i, c.j)]) { spot = this.island.at(c.i, c.j); break; } }
    if (!spot) return;
    const n = new NPC('visiteur40', vi.v.name, vi.v.look as any, spot, [], true); this.npcs.push(n); this.scene.add(n.toy.root); this.visitor40 = n;
  }
  talkVisitor40(n: NPC) {
    const vi = this.visitInfo40(); if (!vi) return this.ui.say(n.name, 'Je dois repartir, mon bateau m\u2019attend !', n.toy, 'smile');
    const { v, day, want, gift, st } = vi, wn = itemDef(want).name, leave = day === 2 ? 'Je repars demain matin.' : day === 1 ? 'Je reste jusqu\u2019à vendredi.' : 'Je reste trois jours, jusqu\u2019à vendredi.';
    const say = (t: string, ch?: any, mood: any = 'happy') => this.ui.say(v.name, t, n.toy, mood, ch);
    if (!st.met) { st.met = true; this.persist(); return say(`Bonjour ! Je suis ${v.name}, de passage sur votre île. ${leave} Tu sais ce qui me ferait plaisir ? Voir de près : ${wn}. Si tu en trouves, apporte-le-moi !`); }
    if (st.done) return say(day === 2 ? 'Je repars demain matin. Merci pour tout, je penserai à votre île !' : 'Merci encore ! Ton île est vraiment accueillante.', undefined, 'love');
    if (this.count(want)) return say(`Oh, tu as trouvé : ${wn} ?`, [[`Lui donner ${wn}`, () => {
      if (!this.bagRoom([gift]) && this.count(want) !== 1) return this.ui.toast('Fais une petite place dans ton sac pour son cadeau.');
      this.take(want, 1); this.donner(gift); st.done = true; this.persist(); this.sfx.play('fanfare'); this.player.act('jump');
      say(`Merveilleux ! Tiens, c'est pour toi : ${itemDef(gift).name}. Je l'avais dans mon sac depuis le début du voyage.`, undefined, 'love');
    }], ['Pas tout de suite', () => {}]]);
    return say(`Toujours pas de ${wn} ? Ce n'est pas grave. ${leave}`, undefined, 'smile');
  }
  // ---------- 9.9 (22/12) : un petit événement chaque samedi, une fête par saison ----------
  static FEST40 = [
    { id: 'fleurs', name: 'la fête des fleurs', m: 4, d: 20, col: [0xff8ab4, 0xffd23a, 0xffffff], gifts: [['graine_rose', 5], ['o_buisson_fleuri', 1]], line: 'C\u2019est la fête des fleurs ! Toute l\u2019île sent bon le printemps.' },
    { id: 'port', name: 'la fête du port', m: 7, d: 21, col: [0xffb040, 0xff6a5a, 0x6ad0ff], gifts: [['o_lampadaire', 1], ['cadeau', 1]], line: 'C\u2019est la fête du port ! Ce soir, les lanternes s\u2019allument sur la place.' },
    { id: 'recoltes', name: 'la fête des récoltes', m: 10, d: 31, col: [0xff8a2a, 0xa05ad0, 0xffd23a], gifts: [['citrouille', 3], ['plat26_6', 1]], line: 'C\u2019est la fête des récoltes ! Citrouilles et velouté pour tout le monde.' },
    { id: 'lumieres', name: 'la fête des lumières', m: 12, d: 24, col: [0xffd86a, 0xff6a6a, 0x8ae08a], gifts: [['f_lamp_standing', 1], ['cadeau', 2]], line: 'C\u2019est la fête des lumières ! Les guirlandes brillent sur toute l\u2019île.' },
  ];
  /** la fête d'aujourd'hui, ou null */
  festToday40() { const d = new Date(); return (Game as any).FEST40.find((f: any) => f.m === d.getMonth() + 1 && f.d === d.getDate()) ?? null; }
  /** la prochaine fête et dans combien de jours */
  nextFest40() { const now = new Date(); now.setHours(0, 0, 0, 0); let best: any = null, bd = 1e9; for (const f of (Game as any).FEST40) { let t = new Date(now.getFullYear(), f.m - 1, f.d); if (t < now) t = new Date(now.getFullYear() + 1, f.m - 1, f.d); const dd = Math.round((+t - +now) / 86400000); if (dd < bd) { bd = dd; best = f; } } return { f: best, days: bd }; }
  /** l'événement du samedi : une semaine pêche, une semaine insectes, une semaine fleurs */
  weekEvent40() {
    const d = new Date(); if (d.getDay() !== 6) return null;
    const week = Math.floor((Date.now() / 86400000 + 3) / 7), E = [{ k: 'fish', name: 'le tournoi de pêche', goal: 5, what: 'poissons' }, { k: 'bug', name: 'la chasse aux insectes', goal: 5, what: 'insectes' }, { k: 'flower', name: 'la cueillette de fleurs', goal: 8, what: 'fleurs' }][week % 3];
    const S: any = this.save; if (!S.event40 || S.event40.day !== today()) S.event40 = { day: today(), k: E.k, n: 0, done: false };
    return { ...E, st: S.event40 };
  }
  /** appelé à chaque prise / cueillette : fait avancer l'événement du samedi */
  eventTick40(kind: string) {
    const e = this.weekEvent40(); if (!e || e.k !== kind || e.st.done) return;
    e.st.n++; if (e.st.n < e.goal) { this.ui.toast(`${e.name[0].toUpperCase() + e.name.slice(1)} : ${e.st.n} / ${e.goal} ${e.what}`); return; }
    e.st.done = true; this.donner('cadeau', 2); this.donner('ticket', 1); this.sfx.play('fanfare'); this.player.act('jump'); this.persist();
    this.ui.toast(`Bravo pour ${e.name} ! Mme Brindille t'envoie deux cadeaux et un billet d'avion.`, true);
  }
  /** décor de fête autour de la place : piquets et guirlande d'ampoules qui brillent */
  festDecor40(f: any, hub: any) {
    const g = new THREE.Group(), cx = hub.door.x, cz = hub.door.z + 7, R = 6.5, N = 10, posts: THREE.Vector3[] = [];
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.8 });
    for (let k = 0; k < N; k++) {
      const a = (k / N) * Math.PI * 2, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, c = toCell(x, z);
      let busy = !inside(c.i, c.j) || !!waterAt(x, z);
      for (let di = -1; di <= 1 && !busy; di++) for (let dj = -1; dj <= 1 && !busy; dj++) busy = !inside(c.i + di, c.j + dj) || !!this.island.occ[idx(c.i + di, c.j + dj)];   // jamais collé à un bâtiment
      if (busy) { posts.push(null as any); continue; }
      const y = heightAt(x, z), post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 8), wood); post.position.set(x, y + 1.1, z); post.castShadow = true; g.add(post); posts.push(new THREE.Vector3(x, y + 2.15, z));
    }
    const flagGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.13, 0, 0), new THREE.Vector3(0.13, 0, 0), new THREE.Vector3(0, -0.3, 0)]); flagGeo.computeVertexNormals();
    const flagMats = f.col.map((c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, side: THREE.DoubleSide }));
    const bulbGeo = new THREE.SphereGeometry(0.07, 10, 8), mats = f.col.map((c: number) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.3 }));
    for (let k = 0; k < N; k++) {
      const a = posts[k], b = posts[(k + 1) % N]; if (!a || !b) continue;
      const L = a.distanceTo(b), n = Math.max(6, Math.round(L * 3));
      for (let s = 1; s < n; s++) {
        const t = s / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 0.45;
        const m = new THREE.Mesh(bulbGeo, mats[(k * 7 + s) % mats.length]); m.position.copy(p); g.add(m);
        if (s % 2) { const fl = new THREE.Mesh(flagGeo, flagMats[(k + s) % flagMats.length]); fl.position.copy(p); fl.position.y -= 0.02; fl.lookAt(p.x + (b.z - a.z), p.y, p.z - (b.x - a.x)); g.add(fl); }   // fanions entre les ampoules
      }
    }
    this.scene.add(g); this.daily.push(g);
  }
  festStart40() {
    const f = this.festToday40(), hub = this.island?.buildings.find((b) => b.kind === 'mairie') ?? this.island?.buildings.find((b) => b.kind === 'tente');
    if (f && hub) { this.festDecor40(f, hub); setTimeout(() => this.ui.toast(`${f.line} Va voir Mme Brindille, elle a un cadeau pour toi.`, true), 3000); return; }
    const n = this.nextFest40(); if (n.days <= 3) setTimeout(() => this.ui.toast(`Plus que ${n.days} jour${n.days > 1 ? 's' : ''} avant ${n.f.name} !`), 3000);
    const e = this.weekEvent40(); if (e && !e.st.done) setTimeout(() => this.ui.toast(`Aujourd'hui, c'est ${e.name} : ${e.goal} ${e.what} et Mme Brindille t'offre des cadeaux.`, true), 4500);
  }
  /** cadeau de fête, une fois par fête et par an, chez Mme Brindille */
  festGift40(): string | null {
    const f = this.festToday40(); if (!f) return null; const S: any = this.save, key = f.id + new Date().getFullYear(); S.fest40 = S.fest40 ?? {};
    if (S.fest40[key]) return `${f.line} Profite bien de la fête !`;
    const items = f.gifts.flatMap(([id, n]: [string, number]) => Array(n).fill(id)); if (!this.bagRoom(items)) return 'J\u2019ai un cadeau de fête pour toi, mais ton sac est plein ! Fais un peu de place et reviens me voir.';
    for (const [id, n] of f.gifts) this.donner(id, n); S.fest40[key] = true; this.persist(); this.sfx.play('fanfare');
    return `${f.line} Voici ton cadeau : ${f.gifts.map(([id, n]: [string, number]) => (n > 1 ? n + ' ' : '') + itemDef(id).name).join(' et ')}.`;
  }
  spawnDaily() {
    for (const o of this.daily) o.removeFromParent();
    if (
      ((this.daily = []),
      (this.bottlePos = null),
      this.merchant && (this.merchant.npc.toy.root.removeFromParent(), (this.npcs = this.npcs.filter((n) => n !== this.merchant.npc)), (this.merchant = null)),
      this.where !== 'home')
    )
      return;
    this.spawnVisitor40(); this.festStart40();
    const r = rngFrom('jour' + this.seed + today());
    if (!this.edits['bottle:' + today()]) {
      const cand = [];
      for (let j = 1; j < H - 1; j++)
        for (let i = 1; i < W - 1; i++)
          cell[idx(i, j)] === 'sand' &&
            (cell[idx(i + 1, j)] === 'sea' || cell[idx(i - 1, j)] === 'sea' || cell[idx(i, j + 1)] === 'sea' || cell[idx(i, j - 1)] === 'sea') &&
            !this.island.occ[idx(i, j)] &&
            cand.push([i, j]);
      if (cand.length) {
        const [i, j] = cand[Math.floor(r() * cand.length)],
          p = this.island.at(i, j),
          b = bottle();
        (b.position.copy(p).add(new THREE.Vector3(0, 0.08, 0)), (b.rotation.y = r() * 6), this.scene.add(b), this.daily.push(b), (this.bottlePos = p.clone()));
      }
    }
    const d = new Date(),
      kind = (Game as any).MERCH40[d.getDay()];   // 9.7 : un marchand précis chaque jour (avant : tiré au hasard, absent 1 jour sur 5)
    if (kind === 'navets' ? d.getHours() >= 6 && d.getHours() < 13 : true) {
      const hub = this.island.buildings.find((b) => b.kind === 'mairie') ?? this.island.buildings.find((b) => b.kind === 'tente');
      if (!hub) return;
      let spot = null;
      for (const [dx, dz] of [
        [4.5, 2],
        [-4.5, 2],
        [5, 5],
        [-5, 5],
        [0, 6],
      ]) {
        const c = toCell(hub.door.x + dx, hub.door.z + dz);
        if (inside(c.i, c.j) && cell[idx(c.i, c.j)] === 'grass' && !this.island.occ[idx(c.i, c.j)]) {
          spot = this.island.at(c.i, c.j);
          break;
        }
      }
      if (!spot) return;
      const look =
          kind === 'fleuriste'
            ? { species: 'sheep', outfit: ['dress', 16228540], acc: [['flowercrown']], hab: 'capucine' }
            : kind === 'tisserande'
              ? { species: 'koala', outfit: ['sweater', 6990056, 16774880], acc: [['glasses', 3945006]], hab: 'tissa' }
              : { species: 'badger', outfit: ['overalls', 16774880, 9071178], acc: [['cap', 8176218]], hab: 'barnabe' },
        name =
          kind === 'navets'
            ? 'Ninon · Navets'
            : kind === 'maraicher'
              ? 'Émile · Verger'
              : kind === 'plans'
                ? 'Alix · Plans'
                : kind === 'antiquaire'
                  ? 'Mona · Art'
                  : kind === 'fleuriste'
                    ? 'Capucine la fleuriste'
                    : kind === 'tisserande'
                      ? 'Mme Laine la tisserande'
                      : 'Barnabé le colporteur',
        stall = merchantStall(kind === 'fleuriste' ? 16228540 : kind === 'tisserande' ? 6990056 : 8176218);
      (stall.position.copy(spot), (stall.rotation.y = Math.atan2(hub.door.x - spot.x, hub.door.z - spot.z) * 0), this.scene.add(stall), this.daily.push(stall));
      const npc = new NPC('marchand', name, (look as any), spot.clone().add(new THREE.Vector3(0, 0, 0.9)), [], true);
      (this.npcs.push(npc), this.scene.add(npc.toy.root));
      const pool =
          kind === 'navets'
            ? ['navet', 'graine_navet']
            : kind === 'maraicher'
              ? ITEMS.filter((x) => x.kind === 'fruit' || x.id.startsWith('graine_')).map((x) => x.id)
              : kind === 'plans'
                ? ITEMS.filter((x) => x.id.startsWith('plan_')).map((x) => x.id)
                : kind === 'antiquaire'
                  ? ITEMS.filter((x) => /statue|tableau|picture|peinture/.test(x.id + x.name.toLowerCase())).map((x) => x.id)
                  : kind === 'fleuriste'
                    ? [
                        'graine_rose',
                        'graine_jaune',
                        'graine_blanche',
                        'graine_orange',
                        'graine_violette',
                        'graine_carotte',
                        'graine_tomate',
                        'graine_citrouille',
                        'graine_navet',
                        'graine_mais',
                        'graine_canne',
                        'graine_chou',
                        ...Object.keys(cultures25).map((k) => 'graine_' + k),
                        'o_buisson_fleuri',
                      ]
                    : kind === 'tisserande'
                      ? [
                          'f_rug_oval_A',
                          'f_rug_rectangle_stripes_A',
                          'f_armchair_pillows',
                          'f_couch_pillows',
                          'f_bed_single_B',
                          'f_pictureframe_standing_A',
                        ].filter((x) => ITEMS.some((it) => it.id === x))
                      : ['o_lampadaire', 'o_boite', 'o_paves', 'o_haie', 'o_buisson', 'f_cactus_medium_A', 'f_lamp_table', 'graine_carotte'],
        owned = this.owned40(),
        stock = [...new Set(pool)]
          .filter((x) => ITEMS.some((y) => y.id === x))
          .map((x) => [x, r() + (owned.has(x) ? 2 : 0)])   // 9.7 : ce qu'on n'a pas encore passe devant
          .sort((a, b) => (a[1] as any) - (b[1] as any))
          .slice(0, 5)
          .map((x) => x[0]);
      this.merchant = ({ npc: npc, kind: kind, stock: stock } as any);
    }
  }
  animals: { npc: NPC; a: typeof ANIMALS[number]; tame: boolean }[] = [];
  luresReady = 0; lureCheckT = 0;
  spawnAnimals() {
    for (const x of this.animals) { x.npc.toy.root.removeFromParent(); this.npcs = this.npcs.filter((n) => n !== x.npc); } this.animals = [];
    if (this.where !== 'home' || ANIMALS_OFF) return;   // animaux en pause (demandé) : on les reverra plus tard
    const sh: any = this.shared; const tamed: string[] = sh.animals ?? []; const r = rngFrom('animaux' + this.seed + today());
    const grass: [number, number][] = []; for (let j = 2; j < H - 2; j += 2) for (let i = 2; i < W - 2; i += 2) if (cell[idx(i, j)] === 'grass' && !this.island.occ[idx(i, j)]) grass.push([i, j]);
    if (!grass.length) return;
    const home = this.island.buildings.find((b) => b.kind === 'house' && b.owner === this.net.me) ?? this.island.buildings.find((b) => b.kind === 'tente');
    const wild = ANIMALS.filter((a) => !tamed.includes(a.id) && !a.lure); const todays = [...wild].sort(() => r() - 0.5).slice(0, 3);   // toujours 3 animaux de la ferme en balade, près du village
    const add = (a: typeof ANIMALS[number], tame: boolean, p: THREE.Vector3) => { const npc = new NPC('animal:' + a.id, a.name, { species: a.species, acc: [] } as any, p, [], false); for (const ch of npc.toy.root.children) ch.visible = false; const q = animalModel(a.species); npc.toy.root.add(q); (npc as any).quad = q; this.npcs.push(npc); this.scene.add(npc.toy.root); this.animals.push({ npc, a, tame }); };
    { const st = SPOTS.start; const near = grass.filter(([i, j]) => Math.hypot(i - st.i, j - st.j) < 22 && Math.hypot(i - st.i, j - st.j) > 5); const pool2 = near.length > 6 ? near : grass; for (const a of todays) { const [i, j] = pool2[Math.floor(r() * pool2.length)]; add(a, false, this.island.at(i, j)); } }
    // animaux attirés par une friandise : ils arrivent quelques minutes après qu'on a posé la gamelle, puis vivent près d'elle
    this.luresReady = 0;
    for (const [k, v] of Object.entries(this.edits)) { if (!k.startsWith('lure:') || !v) continue; const a = ANIMALS.find((x) => x.id === (v as any).a); if (!a) continue; const [li, lj] = k.slice(5).split(',').map(Number);
      const ripe = Date.now() - (v as any).t > 4 * 60 * 1000; if (!ripe) continue; this.luresReady++;
      const base = this.island.at(li, lj); const q = this.island.standNear(base.x + 1.2, base.z + 0.8); add(a, tamed.includes(a.id), q); }
    for (const id of tamed) { const a = ANIMALS.find((x) => x.id === id); if (!a || a.lure) continue; const base = home ? home.door.clone().add(new THREE.Vector3((r() - 0.5) * 6, 0, 2 + r() * 3)) : this.pos.clone(); const c = toCell(base.x, base.z); if (!inside(c.i, c.j) || cell[idx(c.i, c.j)] !== 'grass') continue; add(a, true, this.island.at(c.i, c.j)); }
  }
  __testAnimals(x: number, z: number) { const list = ANIMALS; list.forEach((a, k) => { const px = x - 6 + (k % 7) * 1.8, pz = z + Math.floor(k / 7) * 2; const npc = new NPC('animal:' + a.id, a.name, { species: a.species, acc: [] } as any, new THREE.Vector3(px, heightAt(px, pz), pz), [], false); for (const ch of npc.toy.root.children) ch.visible = false; const q = animalModel(a.species); npc.toy.root.add(q); (npc as any).quad = q; this.npcs.push(npc); this.scene.add(npc.toy.root); this.animals.push({ npc, a, tame: false }); }); }
  talkAnimal(x: { npc: NPC; a: typeof ANIMALS[number]; tame: boolean }) {
    const sh: any = this.shared; sh.love = sh.love ?? {}; const a = x.a, T = x.npc.toy; const food = itemDef(a.food).name;
    const q: any = (x.npc as any).quad; const anim = (st: string, d: number) => q?.userData?.cmd?.(st, d);
    // le chat (et les animaux qui savent le faire) réagit vraiment : ronronne, mange dans sa gamelle
    if (q?.userData?.isCat) {
      (this as any).catSeen = true;
      const has = this.count(a.food) > 0 || this.count('friandise_chat') > 0; const love = sh.love[a.id] ?? 0;
      const feed = () => { const it = this.count(a.food) > 0 ? a.food : 'friandise_chat'; this.take(it, 1); anim('eat', 5); this.sfx.play('pop'); this.ui.toast(`${a.name} croque ${itemDef(it).name.toLowerCase()} avec appétit.`);
        if (!x.tame) { sh.love[a.id] = love + 1; if (love + 1 >= 3) { sh.animals = [...(sh.animals ?? []), a.id]; x.tame = true; this.sfx.play('fanfare'); setTimeout(() => this.ui.say(a.name, `Miaou ! ${a.name} a décidé de rester avec toi. 💕 Il viendra se frotter à toi tous les jours.`, T, 'love'), 5200); } else setTimeout(() => this.ui.toast(`${a.name} t'aime un peu plus.`), 5200); this.pushShared(); } };
      const pet = () => { anim('pet', 5); this.sfx.play('pop'); this.ui.toast(`${a.name} ronronne, les yeux fermés.`); };
      const opts: [string, () => void][] = [['Le caresser', pet], ...(has ? [[`Lui donner : ${this.count(a.food) > 0 ? food : 'friandise'}`, feed]] as [string, () => void][] : []), ['Le laisser tranquille', () => {}]];
      if (x.tame) { const key = 'ani:' + a.id + ':' + today(); if (!this.edits[key]) opts.unshift(['Prendre son cadeau du jour', () => { this.net.edit(key, 1); this.give(a.gift); this.ui.toast(`${a.name} t'offre : ${itemDef(a.gift).name}.`); anim('pet', 3); }]); }
      return this.ui.say(a.name, x.tame ? `Miaou ! ${a.name} vient se frotter contre tes jambes.` : `Un ${a.label} ! Il te regarde avec ses grands yeux verts… Il adore ${food.toLowerCase()}. (${love}/3)`, T, 'smile', opts);
    }
    if (x.tame) {
      const key = 'ani:' + a.id + ':' + today(); const got = this.edits[key];
      return this.ui.say(a.name, got ? `${a.name} se blottit contre toi. 💕` : `${a.name} est tout content de te voir ! Il t'a gardé un petit cadeau.`, T, 'love', got ? undefined : [['Prendre le cadeau', () => { if (Math.random() < 0.06) { const lures = ANIMALS.filter((z) => z.lure && z.id !== a.id).map((z) => z.lure!); const lu = lures[Math.floor(Math.random() * lures.length)]; if (this.give(lu)) this.ui.toast(`${a.name} t'a aussi rapporté ${itemDef(lu).name}.`, true); } if (!this.give(a.gift)) return this.ui.toast('Ton sac est plein.'); this.doEdit(key, true); this.sfx.play('pop'); this.ui.toast(`${a.name} t'offre : ${itemDef(a.gift).name}.`); this.persist(); }], ['Lui faire un câlin', () => { this.player.act('raise'); this.ui.toast(`${a.name} adore les câlins.`); }]]);
    }
    const love = sh.love[a.id] ?? 0; const has = this.count(a.food) > 0;
    this.ui.say(a.name, `Tu as trouvé ${a.label} ! Il a l'air un peu timide… Il raffole des ${food.toLowerCase()}s, paraît-il. (${love}/3)`, T, 'smile', [
      ...(has ? [[`Lui donner : ${food}`, () => { this.take(a.food, 1); sh.love[a.id] = love + 1; this.sfx.play('pop');
        if (love + 1 >= 3) { sh.animals = [...(sh.animals ?? []), a.id]; x.tame = true; this.pushShared(); this.sfx.play('fanfare'); this.ui.say(a.name, (a.lure ? `${a.name} est apprivoisé ! Il va vivre près de sa gamelle : tu peux lui construire un enclos avec des barrières. Il t'offrira un cadeau chaque jour. 💕` : `${a.name} est apprivoisé ! Il va s'installer près de ta maison et t'offrira un cadeau chaque jour. 💕`), T, 'love'); }
        else { this.pushShared(); this.ui.say(a.name, `Il grignote avec plaisir ! Encore ${3 - love - 1} et il voudra rester avec toi. (${love + 1}/3)`, T, 'happy'); } }] as [string, () => void]] : []),
      ['Le caresser doucement', () => this.ui.toast('Il frémit de bonheur… et il aimerait bien un petit en-cas.')],
      ['Le laisser tranquille', () => {}],
    ]);
  }
  /** petits boulots du jour : chaque habitant demande quelque chose, payé en Poufs */
  jobOf(vid: string) { const r = rngFrom('job' + vid + today()); const pool: [string, number, number][] = [['bois', 3, 700], ['pierre', 3, 750], ['coquillage', 2, 600], ['branche', 5, 400], ['argile', 2, 800], ['carotte', 2, 900], ['tomate', 2, 950], ['herbe', 6, 350], ['fer', 1, 1200], ['pomme_pin', 3, 500]];
    const [id, n, pay] = pool[Math.floor(r() * pool.length)]; return { id, n, pay, done: !!this.edits['job:' + vid + ':' + today()] }; }
  jobs() { return this.villagersIn().map((vid) => ({ v: VILLAGERS.find((x) => x.id === vid)!, ...this.jobOf(vid) })).filter((j) => j.v); }
  // ---------- plongée : bulles dans la mer, on plonge avec Espace quand on nage ----------
  bubbles: { p: THREE.Vector3; mesh: THREE.Object3D }[] = []; bubbleT = 0;
  updateBubbles(dt: number) {
    if (!this.swimming || this.interior) { if (this.bubbles.length && !this.swimming) { this.bubbles.forEach((b) => b.mesh.removeFromParent()); this.bubbles = []; } return; }
    this.bubbleT -= dt;
    if (this.bubbleT <= 0 && this.bubbles.length < 5) { this.bubbleT = 2.5; for (let t = 0; t < 12; t++) { const a = Math.random() * 6.28, r = 3 + Math.random() * 9; const x = this.pos.x + Math.cos(a) * r, z = this.pos.z + Math.sin(a) * r; { const cc = toCell(x, z); if (!inside(cc.i, cc.j) || cell[idx(cc.i, cc.j)] !== 'sea' || heightAt(x, z) > -0.4) continue; }
      const m = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07 + k * 0.02, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, roughness: 0.1 })); b.position.set((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4); b.userData.ph = Math.random() * 6; m.add(b); }
      m.position.set(x, -0.05, z); this.scene.add(m); this.bubbles.push({ p: new THREE.Vector3(x, 0, z), mesh: m }); break; } }
    for (const b of this.bubbles) b.mesh.children.forEach((c: any) => { c.position.y = 0.05 + Math.abs(Math.sin(this.t * 3 + c.userData.ph)) * 0.18; });
  }
  dive() {
    const near = this.bubbles.find((b) => Math.hypot(b.p.x - this.pos.x, b.p.z - this.pos.z) < 1.6);
    this.player.act('dig'); this.sfx.play('splash'); this.busy = true; const y0 = this.player.root.position.y; let k = 0;
    const iv = setInterval(() => { k++; this.player.root.position.y = y0 - Math.sin((k / 20) * Math.PI) * 0.9; if (k >= 20) { clearInterval(iv); this.busy = false;
      if (!near) return this.ui.toast('Rien ici… cherche les bulles à la surface !');
      near.mesh.removeFromParent(); this.bubbles = this.bubbles.filter((b) => b !== near);
      const pool: [string, number][] = [['crevette', 30], ['oursin', 22], ['saint_jacques', 18], ['concombre', 14], ['poulpe', 9], ['hippocampe', 5]]; let r = Math.random() * 100, id = 'crevette'; for (const [x, w] of pool) { r -= w; if (r <= 0) { id = x; break; } }
      if (!this.give(id)) return this.ui.toast('Ton sac est plein.'); this.persist(); this.showOff(id, `Tu as attrapé : ${itemDef(id).name} !`); } }, 40);
  }
  readBottle() {
    if (!this.bottlePos) return false;
    this.doEdit('bottle:' + today(), true);
    for (const o of this.daily) o.position.distanceTo(this.bottlePos) < 0.3 && o.removeFromParent();
    this.bottlePos = null;
    const notes = [
        '« À qui trouvera cette bouteille : prends soin de ton île, elle te le rendra. »',
        "« Il paraît qu'à l'aube, des papillons dorés dansent près des cascades… »",
        "« Un petit cadeau d'une île lointaine. Bonne journée ! »",
        "« Si tu lis ceci, souris. Voilà, c'est fait 💛 »",
        '« Plante des carottes près de la rivière : les lapins en raffolent… »',
      ],
      gifts = ['o_buisson_fleuri', 'graine_citrouille', 'f_pictureframe_standing_A', 'cadeau', 'pouf_bourse', 'o_paves', 'graine_tomate'],
      r = rngFrom('bouteille' + today()),
      note = notes[Math.floor(r() * notes.length)];
    let gift = gifts[Math.floor(r() * gifts.length)];
    if ((this.player.act('raise'), this.sfx.play('fanfare'), gift === 'pouf_bourse'))
      ((this.save.money += 1e3), this.ui.say('Bouteille à la mer', note + ' Il y a aussi une bourse : +1 000 Poufs !', null));
    else {
      const lures = this.donner(gift);
      this.ui.say(
        'Bouteille à la mer',
        note + (lures ? ` Il y a aussi un cadeau : ${itemDef(gift).name} !` : ' Il y a aussi un cadeau : il arrivera dès que ton sac aura de la place.'),
        null,
      );
    }
    return (this.persist(), this.ui.refresh(), true);
  }
  talkMerchant() {
    const m = this.merchant,
      T = m.npc.toy,
      intro =
        {
          fleuriste: "Bonjour ! Des graines et des fleurs toutes fraîches, rien que pour aujourd'hui !",
          tisserande: 'Bienvenue ! Mes tapis et mes coussins sont tissés à la main.',
          colporteur: "Hé ! J'ai des trouvailles de toutes les îles. Ça t'intéresse ?",
        }[m.kind] ?? 'Voici mes trouvailles du jour !',
      offer = () => [
        ...m.stock.map((id) => [
          `${itemDef(id).name} · ${(itemDef(id).price || 300).toLocaleString('fr-FR')} Poufs`,
          () => {
            const price = itemDef(id).price || 300;
            if (this.save.money < price) return this.ui.say(m.npc.name, 'Oh… il te manque quelques Poufs.', T, 'sad');
            if (!this.give(id)) return this.ui.say(m.npc.name, 'Ton sac est plein.', T);
            ((this.save.money -= price),
              this.sfx.play('coin'),
              this.persist(),
              this.ui.refresh(),
              this.ui.say(m.npc.name, 'Merci beaucoup ! Autre chose ?', T, 'happy', (offer() as any)));
          },
        ]),
        ['Au revoir', () => this.ui.say(m.npc.name, 'À la prochaine ! Je repars ce soir.', T, 'happy')],
      ];
    this.ui.say(m.npc.name, intro, T, 'happy', (offer() as any));
  }
  /** établi / coffre devant soi (dehors ou dans une maison) */
  stationAhead(): { k: string; key: string; owner?: string } | null {
    if (this.interior && this.interiorBld) { const b = this.interiorBld; const f = this.front(0.8).sub(INT_ORIGIN); const list: any[] = this.edits['int:' + b.id] ?? [];
      const hit = list.find((it) => (it.id === 'o_etabli' || it.id === 'o_coffre') && Math.hypot(it.x - f.x, it.z - f.z) < 1.2); return hit ? { k: hit.id, key: 'house:' + b.id, owner: b.owner } : null; }
    const c = this.frontCell(1.0); if (!inside(c.i, c.j)) return null; const id = this.island.objAt.get(idx(c.i, c.j)); if (!id) return null; const o = this.island.objs.get(id); if (!o || (o.k !== 'o_etabli' && o.k !== 'o_coffre')) return null;
    return { k: o.k, key: 'obj:' + id, owner: this.edits['obj:' + id]?.by };
  }
  /** ruche ouvragée devant soi : un pot de miel par jour si des fleurs poussent autour */
  useHive(): boolean {
    if (this.deco || this.interior) return false; const c = this.frontCell(1.0); if (!inside(c.i, c.j)) return false; const id = this.island.objAt.get(idx(c.i, c.j)); const o = id ? this.island.objs.get(id) : null;
    if (!o || !o.k.startsWith('o_ruche')) return false;
    let fl = 0; for (const t of this.island.things.values()) if (t.type === 'flower' && Math.abs(t.i - o.i) <= 4 && Math.abs(t.j - o.j) <= 4) fl++;
    this.player.act('raise');
    if (fl < 3) { this.ui.toast('Les abeilles aimeraient au moins 3 fleurs autour de la ruche.'); return true; }
    if (!this.dailyCount('miel' + id, 1)) { this.ui.toast('Les abeilles travaillent. Le prochain pot sera prêt demain.'); return true; }
    if (this.give('miel')) setTimeout(() => this.showOff('miel', 'Un pot de miel tout frais !'), 400); return true;
  }
  /** allumer / éteindre une lampe, une lanterne, une guirlande posée devant soi */
  useLamp() {
    if (this.deco || this.interior) return false;
    const c = this.frontCell(1);
    if (!inside(c.i, c.j)) return false;
    const id = this.front22()?.id ?? this.island.objAt.get(idx(c.i, c.j));
    if (!id || !this.island.lamps.some((l) => l.id === id)) return false;
    const off = this.island.lamps.find((l) => l.id === id).light.intensity > 0;
    return (this.doEdit('lampoff:' + id, off ? 1 : 2), this.sfx.play('pop'), this.ui.toast(off ? '💡 Lumière éteinte' : '💡 Lumière allumée'), true);
  }
  seat: { lie: boolean } | null = null;
  /** s'asseoir (bancs, tables, tabourets, chaises, canapés, fauteuils, rondins) ou s'allonger (lits) */
  useSeat() {
    const SEAT = /banc|pique_nique|tabouret|chaise|chair|canape|sofa|couch|fauteuil|stool|bench|lit|bed|couchette/, // 23/12 : ni la table en bois de fer (pas de banc), ni la clôture en rondins
      LIE = /(^|_)lit|bed|couchette/;
    let obj = null,
      k = '';
    if (this.interior) {
      const fg = this.interior.furnGroup;
      {
        let best = 1.02;
        for (const m of [...(fg?.children || []), ...(this.interior.benches || [])]) {
          const f = m.userData.furn;
          if (!f || !SEAT.test(f.id)) continue;
          m.updateWorldMatrix(true, true);
          const bb = new THREE.Box3().setFromObject(m),
            d = Math.hypot(Math.max(0, bb.min.x - this.pos.x, this.pos.x - bb.max.x), Math.max(0, bb.min.z - this.pos.z, this.pos.z - bb.max.z));
          d < best && ((best = d), (obj = m), (k = f.id));
        }
      }
    } else {
      let ob = this.nearSeat27();
      if (ob) {
        obj = ob.mesh;
        k = ob.k;
      }
    }
    if (!obj) return false;
    const bb = new THREE.Box3().setFromObject(obj),
      ctr = bb.getCenter(new THREE.Vector3()),
      hgt = bb.max.y - bb.min.y,
      lie = LIE.test(k),
      ry = obj.rotation.y,
      tableSeat = /pique_nique/.test(k),
      fx = Math.sin(ry),
      fz = Math.cos(ry);
    let off = lie ? 0 : 0.08;
    tableSeat && (off = 0.55 * (Math.sign((this.pos.x - ctr.x) * fx + (this.pos.z - ctr.z) * fz) || 1));
    let y = bb.min.y + (lie ? Math.min(0.55, hgt * 0.55) : tableSeat ? 0.42 : Math.min(0.5, hgt * 0.42));
    {
      const dd = new THREE.Raycaster(),
        c = Math.abs(fx) > 0.5 ? bb.max.x - bb.min.x : bb.max.z - bb.min.z,
        id = tableSeat ? Math.sign(off) : 1,
        o = lie
          ? [0]
          : tableSeat
            ? [0.5, 0.55, 0.6, 0.45, 0.65].map((v) => v * id)
            : [0.12, 0.08, 0.16, 0.04, 0.2, 0, 0.24].map((v) => v * Math.max(1, c / 0.6));
      for (const o_ of o) {
        const p = new THREE.Vector3(ctr.x + fx * o_, bb.max.y + 0.5, ctr.z + fz * o_);
        dd.set(p, new THREE.Vector3(0, -1, 0));
        const hit = dd.intersectObject(obj, true)[0];
        if (hit && hit.point.y < bb.min.y + (lie ? 0.9 : /tabouret|stool/.test(k) ? 0.95 : 0.62) && hit.point.y > bb.min.y + 0.15) {
          ((off = o_), (y = hit.point.y + 0.02));
          break;
        }
      }
    }
    // 23/12 : allongé, les pieds sont à la position du joueur et la tête (oreilles comprises) s'étend sur ~1,33 m vers la tête du lit :
    // on recule vers le pied du lit pour que la tête se pose sur l'oreiller au lieu de traverser la tête de lit
    const lenL = Math.abs(fx) > 0.5 ? bb.max.x - bb.min.x : bb.max.z - bb.min.z,
      lieOff = lie ? Math.max(0, Math.min(1.38 - lenL / 2, lenL / 2 - 0.1)) : 0;
    const o2 = off + lieOff + (lie || tableSeat ? 0 : 0.04),
      old = this.pos.clone(),
      shift = lie
        ? 0
        : Math.min(
            0.5 * Math.max(0, Math.abs(fx) > 0.5 ? bb.max.z - bb.min.z - 0.55 : bb.max.x - bb.min.x - 0.55),
            Math.max(
              -0.5 * Math.max(0, Math.abs(fx) > 0.5 ? bb.max.z - bb.min.z - 0.55 : bb.max.x - bb.min.x - 0.55),
              (old.x - ctr.x) * fz - (old.z - ctr.z) * fx,
            ),
          );
    // à deux : la place est déjà prise par l'autre joueuse (avant, on s'asseyait l'une dans l'autre)
    { const tx = ctr.x + fx * o2 + shift * fz, tz = ctr.z + fz * o2 - shift * fx;
      for (const [, r] of this.remotes) if (((r as any).sit || (r as any).lie) && Math.hypot(r.target.x - tx, r.target.z - tz) < (lie ? 0.6 : 0.45)) { this.ui.toast(`${r.name} est déjà installé·e ici.`); return true; } }
    return (
      this.pos.set(ctr.x + fx * o2 + shift * fz, y, ctr.z + fz * o2 - shift * fx),
      this.player.root.position.copy(this.pos),
      (this.facing = tableSeat ? Math.atan2(-fx * Math.sign(off), -fz * Math.sign(off)) : ry),
      (this.player.root.rotation.y = this.facing),
      (this.player.anim.sit = !lie),
      (this.player.anim.speed = 0),
      lie && ((this.player.root.rotation.x = -Math.PI / 2), (this.pos.y += 0.25), this.player.root.position.copy(this.pos)),
      (this.seat = ({ lie: lie, old, release27: true } as any))
    );
    this.moveAnim = { from: old.clone(), to: this.pos.clone(), t: 0, dur: 0.32, arc: 0.27 };
    this.pos.copy(old);
    this.player.root.position.copy(old);
    this.pushSeat29 = 0;
    this.ui.setHint('Assis · relâche puis bouge pour te lever');
    return true;
    (this.ui.setHint(lie ? '😴 Allongé·e · bouge pour te lever' : '🪑 Assis·e · bouge pour te lever'), true);
  }
  standUp() {
    if (!this.seat) return;
    const lie = this.seat.lie,
      origin = (this.seat as any).old;
    ((this.seat = null),
      (this.player.anim.sit = false),
      (this.player.root.rotation.x = 0),
      this.pos.copy(origin),
      this.player.root.position.copy(this.pos),
      this.ui.setHint(''));
  }
  useStation() {
    if (!this.deco && this.interiorBld && this.interior) {
      let p = this.front(0.8).sub(INT_ORIGIN);
      if ((this.edits['int:' + this.interiorBld.id] ?? []).some((k) => k.id === 'o_four26' && Math.hypot(k.x - p.x, k.z - p.z) < 1.36)) {
        this.cook26();
        return true;
      }
    }
    if (this.useHive() || this.fire22() || this.useLamp()) return true;
    if (this.deco) return false;
    const st = this.stationAhead();
    if (!st) return false;
    if (st.k === 'o_etabli') return (this.player.act('raise'), this.ui.openCraft(), true);
    if (!this.allowed(st.owner)) return (this.sfx.play('clink'), this.ui.toast('Ce coffre est à quelqu\'un d\'autre.'), true);
    const c = this.shared.couple,
      key = st.key.startsWith('house:') && c && c.includes(this.net.me) ? 'couple' : st.key;
    return (this.sfx.play('door'), this.ui.openChest(key), true);
  }
  craft(r: { out: string; n?: number; needs: [string, number][] }) { void this.craftMany37(r, 1); return true; }
  // ---------- 9.3 fabrication confortable (22/12) : on fabrique avec le sac ET les coffres de l'île, plusieurs à la fois ----------
  /** coffres de l'île que je peux utiliser (les miens, ceux partagés avec moi, le coffre du couple) */
  myChests37(): string[] {
    if (this.where !== 'home') return [];
    const sh: any = this.shared, all = Object.keys(sh.chests ?? {}), c = sh.couple;
    return all.filter((key) => {
      if (key === 'couple') return !!c && c.includes(this.net.me);
      if (key.startsWith('obj:')) { const id = key.slice(4); return this.island?.objs.has(id) && this.allowed(this.edits[key]?.by); }
      if (key.startsWith('house:')) { const b = this.island?.buildings.find((x) => x.id === key.slice(6)); return !!b && this.allowed(b.owner); }
      return false;
    });
  }
  /** combien de cet objet il y a dans mes coffres */
  inChests37(id: string) { let n = 0; for (const k of this.myChests37()) for (const e of this.chestItems(k)) if (e.id === id) n += e.n; return n; }
  /** combien de fois on peut fabriquer cette recette avec le sac + les coffres */
  craftMax37(r: { needs: [string, number][] }) { return Math.max(0, Math.min(...r.needs.map(([id, n]) => Math.floor((this.count(id) + this.inChests37(id)) / n)))); }
  crafting37 = false;
  /** fabriquer « times » fois : on prend d'abord dans le sac, puis dans les coffres ; rien n'est perdu si ça échoue */
  async craftMany37(r: { out: string; n?: number; needs: [string, number][] }, times: number): Promise<boolean> {
    if (this.crafting37) return false; times = Math.max(1, Math.floor(times));
    if (this.craftMax37(r) < times) { this.refuse('Il manque des matériaux.'); return false; }
    const total = (r.n ?? 1) * times;
    this.crafting37 = true;
    const fromBag: [string, number][] = [], fromChest: { key: string; id: string; n: number }[] = [];
    try {
      // 1. ce qui vient du sac, ce qui viendra des coffres
      for (const [id, per] of r.needs) {
        let need = per * times; const b = Math.min(need, this.count(id)); if (b) fromBag.push([id, b]); need -= b;
        for (const key of this.myChests37()) { if (need <= 0) break; const e = this.chestItems(key).find((x) => x.id === id); if (!e) continue; const k = Math.min(need, e.n); fromChest.push({ key, id, n: k }); need -= k; }
      }
      // 2. le sac doit pouvoir recevoir le résultat une fois les matériaux du sac utilisés
      for (const [id, n] of fromBag) this.take(id, n);
      if (!this.bagRoom(Array(total).fill(r.out))) { for (const [id, n] of fromBag) this.donner(id, n); this.refuse('Ton sac est plein : fais de la place avant de fabriquer.'); return false; }
      // 3. on retire des coffres (à deux, c'est l'île de l'hôte qui tranche) ; si quelqu'un a pris entre-temps, on remet tout
      const got: { key: string; id: string; n: number }[] = [];
      let short = false;
      for (const c of fromChest) { const g = +(await this.net.op('chest', { key: c.key, id: c.id, n: -c.n })) || 0; if (g) got.push({ key: c.key, id: c.id, n: g }); if (g < c.n) { short = true; break; } }
      if (short) {
        for (const c of got) await this.net.op('chest', { key: c.key, id: c.id, n: c.n });
        for (const [id, n] of fromBag) this.donner(id, n);
        this.refuse(this.net.mode === 'guest' && !this.net.online ? 'Pas de connexion avec ton amie : les coffres sont fermés.' : 'Un coffre vient de changer : réessaie.'); return false;
      }
      // 4. le résultat, par piles de 30 au plus
      let left = total; const d = itemDef(r.out), stack = d.kind !== 'fish' && d.kind !== 'bug' && d.kind !== 'furniture' && d.kind !== 'plan';
      while (left > 0) { const k = stack ? Math.min(30, left) : 1; if (!this.give(r.out, k)) break; left -= k; }
      this.sfx.play('fanfare'); this.player.act('raise');
      const fromC = fromChest.length ? ' Une partie venait de tes coffres.' : '';
      this.ui.toast(`Et voilà : ${d.name}${total > 1 ? ' ×' + total : ''} !${fromC}`);
      this.persist(); this.ui.refresh(); return true;
    } finally { this.crafting37 = false; }
  }
  chestItems(key: string): { id: string; n: number }[] { const sh: any = this.shared; sh.chests = sh.chests ?? {}; return sh.chests[key] ?? (sh.chests[key] = []); }
  /** coffre : dépôt (n > 0) ou retrait (n < 0). Tranché par l'île (chez celle qui héberge quand on joue à deux) :
   *  renvoie combien d'objets ont vraiment été déposés ou retirés, pour qu'aucun objet ne soit perdu ni dupliqué. */
  chestOp(a: any): number {
    const key = String(a?.key ?? ''), id = String(a?.id ?? ''), n = Math.trunc(+a?.n || 0); if (!key || !id || !n) return 0;
    const items = this.chestItems(key); const e = items.find((x) => x.id === id);
    if (n > 0) { if (!e && items.length >= 40) return 0; if (e) e.n += n; else items.push({ id, n }); }
    else { if (!e) return 0; const got = Math.min(e.n, -n); e.n -= got; if (e.n <= 0) items.splice(items.indexOf(e), 1); this.pushShared(); return got; }
    this.pushShared(); return n;
  }
  chestBusy = false;
  async chestMove(key: string, fromBag: boolean, id: string, all: boolean) {
    if (this.chestBusy) return; this.chestBusy = true;
    try {
      const items = this.chestItems(key);
      if (fromBag) {
        const n = all ? this.count(id) : 1; if (!n) return; if (items.length >= 40 && !items.find((x) => x.id === id)) return this.ui.toast('Le coffre est plein.');
        this.take(id, n); this.persist();
        const ok = +(await this.net.op('chest', { key, id, n })) || 0;
        if (ok < n) { this.donner(id, n - ok); this.ui.toast(this.net.mode === 'guest' && !this.net.online ? 'Pas de connexion avec ton amie : l\'objet reste dans ton sac.' : 'Le coffre est plein.'); }
      } else {
        const e = items.find((x) => x.id === id); if (!e) return; const want = all ? e.n : 1;
        const d = itemDef(id); const stack = d.kind !== 'fish' && d.kind !== 'bug' && d.kind !== 'furniture' && d.kind !== 'plan';
        if (this.save.inv.length >= this.save.bag && !(stack && this.save.inv.some((s) => s.id === id && s.n + want <= 30))) return this.ui.toast('Ton sac est plein.');
        const got = +(await this.net.op('chest', { key, id, n: -want })) || 0;
        if (!got) { if (this.net.mode === 'guest') this.ui.toast(this.net.online ? 'Cet objet vient d\'être pris par quelqu\'un d\'autre.' : 'Pas de connexion avec ton amie.'); return; }
        if (!this.give(id, got)) await this.net.op('chest', { key, id, n: got });   // sac plein entre-temps : on le remet dans le coffre
      }
      this.sfx.play('pop'); this.persist(); this.ui.refresh();
    } finally { this.chestBusy = false; if (this.ui.panelKind === 'chest' && !this.ui.panel.classList.contains('hidden')) this.ui.rerender?.(); }
  }
  count(id: string) { return this.save.inv.filter((s) => s.id === id).reduce((a, s) => a + s.n, 0); }
  /** le personnage brandit sa trouvaille au-dessus de sa tête, puis la range dans sa poche */
  showOff(id: string, text: string, first = false) {
    const def = itemDef(id); const c = [...FISH, ...BUGS].find((x) => x.id === id);
    const mesh = P.worldItem(id, def, c?.look, c?.size); if (def.kind === 'fish') { mesh.rotation.z = Math.PI / 2; mesh.rotation.y = Math.PI / 2; }
    if (def.kind === 'bug') mesh.rotation.x = 0.95;   // montré de dessus, ailes visibles
    if (id === 'etoile') mesh.rotation.x = 1.2;
    this.busy = true; this.player.hold(mesh); this.player.act('showoff'); this.player.setMood('happy', 1.8);
    this.sfx.play(def.kind === 'fish' || def.kind === 'bug' || def.kind === 'fossil' ? 'fanfare' : 'pop');
    this.ui.toast(text + (first ? ' (nouveau !)' : ''), true);
    setTimeout(() => this.player.act('pocket'), 1350);
    setTimeout(() => { this.busy = false; }, 1850);
  }
  pickUp(t: any) {
    // à deux : une seule des deux joueuses ramasse le coquillage, la fleur… (avant : les deux le recevaient en même temps)
    if (!t.__claimed) return void this.claimDuo(t.type + ':' + t.i + ',' + t.j + '@' + today(), () => this.pickUp({ ...t, __claimed: true }));
    if (t.type === 'shell') { const id = t.data.kind; if (!this.give(id)) return; this.player.act('pickup'); this.doEdit('picked:' + t.i + ',' + t.j, today()); setTimeout(() => this.showOff(id, `J'ai trouvé : ${itemDef(id).name} !`), 350); return; }
    if (t.type === 'special') { const id = t.data.item; if (!this.give(id)) return; this.player.act('pickup'); this.doEdit('picked:' + t.i + ',' + t.j, today()); setTimeout(() => this.showOff(id, `J'ai trouvé : ${itemDef(id).name} !`), 350); return; }
    if (t.type === 'flower') { const id = t.data.item; if (!this.give(id)) return; this.player.act('pickup'); this.sfx.play('pop'); this.eventTick40('flower'); this.doEdit('gone:' + t.i + ',' + t.j, 1); return; }
    if (t.type === 'weed') { if (!this.give('herbe')) return; this.player.act('pickup'); this.sfx.play('rustle'); this.doEdit('gone:' + t.i + ',' + t.j, 1); return; }
  }
  dailyCount(k: string, max: number) { const n = this.save.daily[k] ?? 0; if (n >= max) return false; this.save.daily[k] = n + 1; return true; }
  /** arbres, rochers, bâtiments, objets posés entre la caméra et le perso : ils deviennent transparents pour qu'on voie derrière */
  private faded = new Map<THREE.Object3D, number>(); private fadeTick = 0;
  fadeOccluders(dt: number) {
    if (true) {   // demandé : plus jamais de transparence derrière les maisons ou les arbres
 for (const [o] of this.faded) this.setFade(o, 1); this.faded.clear(); return; }
    const want = new Set<THREE.Object3D>();
    if ((this.fadeTick = (this.fadeTick + 1) % 3) === 0 || this.faded.size) {
      const C = this.camera.position, P = this.player.root.position; const dx = P.x - C.x, dz = P.z - C.z, L2 = dx * dx + dz * dz || 1;
      const test = (o: THREE.Object3D, rad: number, top: number) => { const t = ((o.position.x - C.x) * dx + (o.position.z - C.z) * dz) / L2; if (t < 0.02 || t > 0.97) return; const qx = C.x + dx * t, qz = C.z + dz * t; if (Math.hypot(o.position.x - qx, o.position.z - qz) > rad) return; const lineY = C.y + (P.y + 0.7 - C.y) * t; if (o.position.y + top < lineY - 0.2) return; want.add(o); };
      for (const t of this.island.things.values()) { if (t.type === 'tree') { if (Math.hypot(t.mesh.position.x - P.x, t.mesh.position.z - P.z) > 1.1) test(t.mesh, 1.2, 4); } else if (t.type === 'rock' || t.type === 'bush') test(t.mesh, 0.8, 1); }
      for (const b of this.island.buildings) test(b.group, Math.max(b.w, b.h) * 0.6, 5);
      for (const o of this.island.objs.values()) test(o.mesh, 0.6 + Math.max(o.w, o.h) * 0.5, 2.5);
    }
    for (const o of want) if (!this.faded.has(o)) this.faded.set(o, 1);
    for (const [o, a] of this.faded) { const tgt = want.has(o) ? 0.3 : 1; const na = a + Math.sign(tgt - a) * Math.min(Math.abs(tgt - a), dt * 4); this.faded.set(o, na); this.setFade(o, na); if (na >= 1 && !want.has(o)) this.faded.delete(o); }
  }
  setFade(o: THREE.Object3D, a: number) {
    o.traverse((m: any) => { if (!m.isMesh) return; if (!m.userData.mat0) { if (a >= 1) return; m.userData.mat0 = m.material; m.material = Array.isArray(m.material) ? m.material.map((x: any) => x.clone()) : m.material.clone(); for (const x of [m.material].flat()) { x.transparent = true; x.depthWrite = false; } }
      for (const x of [m.material].flat()) x.opacity = a;
      if (a >= 1) { for (const x of [m.material].flat()) x.dispose(); m.material = m.userData.mat0; delete m.userData.mat0; } });
  }
  shake(tree: any) {
    this.player.act('shake'); this.sfx.play('rustle'); tree.mesh.rotation.z = 0.08; setTimeout(() => (tree.mesh.rotation.z = 0), 300);
    if (tree.data.kind === 'stump') return;
    this.surpriseBug('secoue', tree.mesh.position);
    if (this.dropFruits(tree)) return;
    if (this.wildHive(tree, 0.04)) return;
    if (tree.data.kind === 'pine' && this.island.season !== 'ete' && this.dailyCount('cone' + tree.i + ',' + tree.j, 1)) { const from = tree.mesh.position.clone().add(new THREE.Vector3(0, 2, 0)); const to = this.front(0.6); to.y = heightAt(to.x, to.z) + 0.1; this.island.drop('pomme_pin', from, to); }
    else if (Math.random() < 0.3 && this.dailyCount('branch' + tree.i + ',' + tree.j, 1)) { const from = tree.mesh.position.clone().add(new THREE.Vector3(0, 2, 0)); const to = this.front(0.6); to.y = heightAt(to.x, to.z) + 0.1; this.island.drop('branche', from, to); }
  }
  /** fruits : 3 par arbre (2 pour cocos/bananes), qui repoussent en 3 jours ; arbre à poufs : 3 sacs, une seule fois */
  dropFruits(tree, claimed = false) {
    if (!tree.data.fruit) return false;
    const key = 'shook:' + tree.i + ',' + tree.j,
      sv = this.island.edits[key];
    if (sv && (sv === 'fini' || daysSince(sv) < 3)) return false;
    // à deux : si les deux secouent le même arbre au même moment, un seul fait tomber les fruits (sinon ils tombaient en double)
    if (!claimed && this.where === 'home' && this.duo()) { this.net.op('pick', { k: key + '@' + today() + '@' + (sv ?? '') }).then((ok) => { if (ok !== false) this.dropFruits(tree, true); }); return true; }
    const fid0 = tree.data.fruit,
      money = fid0 === 'pousse_poufs',
      fid = money ? 'sac_poufs' : fid0;
    // les fruits qui pendent dans l'arbre tombent eux-mêmes, depuis leur vraie place (21/12)
    const FG = tree.mesh.getObjectByName('fruits'), FL: { m: THREE.Object3D; p: THREE.Vector3 }[] = [];
    if (FG) { tree.mesh.updateMatrixWorld(true); for (const q of [...FG.children]) { const sz = new THREE.Box3().setFromObject(q).getSize(new THREE.Vector3()); FL.push({ m: q, p: q.getWorldPosition(new THREE.Vector3()), s: Math.max(sz.x, sz.y, sz.z) } as any); } FG.name = 'fruits_tombent'; }
    const n = money ? 3 : Math.max(3, Math.min(8, FL.length));
    (this.island as any).__shookLocal = tree.i + ',' + tree.j; this.doEdit(key, money ? 'fini' : today()); (this.island as any).__shookLocal = '';
    for (let k = 0; k < n; k++) {
      const F = FL[k % Math.max(1, FL.length)], real = F && k < FL.length, a = this.facing + Math.PI + (k - 1) * 0.8,
        from = real ? F.p.clone() : tree.mesh.position.clone().add(new THREE.Vector3(Math.sin(a) * 0.7, 2.2, Math.cos(a) * 0.7)),
        to = new THREE.Vector3(from.x + (from.x - tree.mesh.position.x) * 0.35, 0, from.z + (from.z - tree.mesh.position.z) * 0.35);
      to.y = heightAt(to.x, to.z) + 0.1;
      setTimeout(() => {
        if (real) F.m.removeFromParent();
        this.island.drop(fid, from, to);
        const D: any = this.island.drops[this.island.drops.length - 1];
        if (D) { D.fall = 1; if (F && (F as any).s > 1e-3) {   // aussi les fruits « en plus » (arbre qui en porte moins de 3) : avant, ils gardaient la taille du sac × 1,3, plus gros que ceux de l'arbre
          // 22/12 : même taille visible que dans l'arbre (avant : on copiait l'échelle brute, le citron devenait minuscule)
          D.mesh.updateMatrixWorld(true); const sz = new THREE.Box3().setFromObject(D.mesh).getSize(new THREE.Vector3()), m = Math.max(sz.x, sz.y, sz.z); if (m > 1e-4) D.mesh.scale.multiplyScalar((F as any).s / m); } }
      }, 180 + k * 170 + Math.random() * 90);
    }
    if (FG) setTimeout(() => { for (const q of FL.slice(n)) q.m.removeFromParent(); FG.children.length || FG.removeFromParent(); }, 180 + n * 170 + 200);
    return (money && this.ui.toast("L'arbre doré laisse tomber des Poufs !"), true);
  }
  /** très rarement, une ruche sauvage tombe d'un arbre feuillu */
  wildHive(tree: any, chance: number): boolean {
    if (tree.data.kind === 'pine' || tree.data.kind === 'palm' || tree.data.kind === 'bamboo' || this.island.season === 'hiver') return false;
    if (Math.random() > chance || !this.dailyCount('ruche', 1)) return false;
    const from = tree.mesh.position.clone().add(new THREE.Vector3(0, 2.2, 0)); const to = this.front(0.7); to.y = heightAt(to.x, to.z) + 0.1;
    this.island.drop('ruche_sauvage', from, to); this.sfx.play('rustle'); this.ui.toast('Bzzz… une ruche sauvage est tombée !'); return true;
  }
  chop(soft = false) {
    const rk = this.nearest(['rock'], 1.5);
    if (rk) return (this.player.act('chop'), this.hitRock(rk));
    const tree = this.nearest(['tree'], 1.4);
    if ((this.player.act('chop'), !tree)) return this.sfx.play('whoosh');
    setTimeout(() => {
      if ((this.sfx.play('chop'), (tree.mesh.rotation.z = 0.1), setTimeout(() => (tree.mesh.rotation.z = 0), 200), tree.data.kind === 'stump')) return void this.ui.toast('Une souche : la pelle l\'enlève.');
      if ((this.dropFruits(tree), this.wildHive(tree, 0.03), tree.data.kind === 'bamboo')) {
        this.dailyCount('bam' + tree.i + ',' + tree.j, 2) && this.donner('bambou');
        return;
      }
      const k = 'wood' + tree.i + ',' + tree.j;
      this.dailyCount(k, 3)
        ? this.donner('bois')
        : soft
          ? this.ui.toast('La hache de pierre prend du bois sans couper l\'arbre. Il en aura encore demain.')
          : this.dailyCount('fell' + tree.i + ',' + tree.j, 1)
            ? this.ui.toast("Encore un coup pour abattre l'arbre…")
            : (this.doEdit('tree:' + tree.i + ',' + tree.j, 'stump'),
              this.donner('bois', 2),
              this.ui.toast("L'arbre est tombé. La pelle enlève la souche."),
              this.player.setMood('surprised', 1));
    }, 300);
  }
  dig() {
    this.player.act('dig'); this.busy = true; setTimeout(() => (this.busy = false), 600);
    const { i, j } = this.frontCell(1.0); if (!inside(i, j)) return;
    const k = idx(i, j);
    const stump = this.island.things.get('tree:' + i + ',' + j);
    if (stump && stump.data.kind === 'stump') return void this.claimDuo('stump:' + i + ',' + j, () => { this.doEdit('tree:' + i + ',' + j, 'none'); this.donner('bois'); });
    const rock = this.nearest(['rock'], 1.5);
    if (rock) return this.hitRock(rock);
    if (cell[k] === 'ramp' && this.removeRampHere()) return;
    // la pelle explique toujours pourquoi elle ne fait rien (signalé par les bots)
    { const tr = this.island.things.get('tree:' + i + ',' + j); if (tr && tr.data.kind !== 'stump') return void this.ui.toast('Pour un arbre, secoue-le les mains vides ou prends la hache.'); }
    if (isWater(k) || cell[k] === 'sea' || cell[k] === 'river' || cell[k] === 'pond') return void this.ui.toast('Pas de trou dans l\'eau !');
    const dig = this.island.things.get('dig:' + i + ',' + j);
    setTimeout(() => this.sfx.play('dig'), 250);
    if (dig) { const it = dig.data.item; return void this.claimDuo('dig:' + i + ',' + j + '@' + today(), () => { if (this.give(it)) { this.doEdit('picked:' + i + ',' + j, today()); setTimeout(() => this.showOff(it, `J'ai déterré : ${itemDef(it).name} !`), 600); } }); }
    const money = this.island.things.get('money:' + i + ',' + j);
    if (money) return void this.claimDuo('money:' + i + ',' + j + '@' + today(), () => { this.save.money += 1000; this.doEdit('picked:' + i + ',' + j, today()); this.ui.refresh(); const seed = Math.random() < 0.3 && this.give('pousse_poufs'); setTimeout(() => this.showOff(seed ? 'pousse_poufs' : 'pepite', seed ? '1 000 Poufs… et une Pousse dorée ! Plante-la : elle donnera 30 000 Poufs.' : '1 000 Poufs dans le trou brillant !'), 600); return; });
    const bush = this.island.things.get('bush:' + i + ',' + j) ?? this.nearest(['bush'], 1.2);
    if (bush) { if (!this.give('buisson')) return; this.doEdit('gone:' + bush.i + ',' + bush.j, 1); this.ui.toast('Buisson déterré, prêt à replanter.'); return; }
    const plant = this.island.things.get('plant:' + i + ',' + j); if (plant) { if (plant.data?.kind === 'bush' && !this.give('buisson')) return; this.doEdit('plant:' + i + ',' + j, null); this.ui.toast(plant.data?.kind === 'bush' ? 'Buisson déterré.' : 'Plante déterrée.'); return; }
    if (this.island.things.get('hole:' + i + ',' + j)) { this.doEdit('hole:' + i + ',' + j, null); return; }
    if ((cell[k] === 'grass' || cell[k] === 'sand') && this.island.occ[k] === 0 && !this.island.things.get('path:' + i + ',' + j) && !this.island.parvis.has(i + ',' + j)) this.doEdit('hole:' + i + ',' + j, 1);
    else this.ui.toast(this.island.things.get('path:' + i + ',' + j) || this.island.parvis.has(i + ',' + j) ? 'Ici le sol est posé, on n\'y creuse pas.' : 'La pelle ne passe pas ici.');
  }
  /** taper un rocher : il tremble, le personnage recule, un minerai saute au sol */
  hitRock(rock: any) {
    setTimeout(() => this.surpriseBug('rocher', rock.mesh.position), 700);
    this.busy = true; setTimeout(() => (this.busy = false), 500);
    setTimeout(() => {
      this.sfx.play('clink'); this.player.act('recoil'); const m = rock.mesh; const p0 = m.position.clone(); let n = 0; const shake = () => { if (n++ > 6) { m.position.copy(p0); return; } m.position.x = p0.x + (n % 2 ? 0.07 : -0.07); requestAnimationFrame(shake); }; shake();
      const max = rock.data.money ? 8 : 6; if (!this.dailyCount('rock' + rock.i + ',' + rock.j, max)) { this.ui.toast('Ce rocher se repose jusqu\'à demain.'); return; }
      const r = Math.random(); const n2 = this.save.daily['rock' + rock.i + ',' + rock.j];
      const it = rock.data.money ? 'POUF' : r < 0.46 ? 'pierre' : r < 0.72 ? 'argile' : r < 0.92 ? 'fer' : r < 0.97 ? 'or' : 'pepite';   // équilibre 21/12 : l'or (2 500 Poufs) moins fréquent
      const a = this.facing + Math.PI + (Math.random() - 0.5) * 2.2; const from = m.position.clone().add(new THREE.Vector3(0, 0.6, 0)); const to = new THREE.Vector3(m.position.x + Math.sin(a) * 1.1, 0, m.position.z + Math.cos(a) * 1.1); to.y = heightAt(to.x, to.z) + 0.1;
      // rocher à Poufs : 15 500 par jour au lieu de 31 700 (les bots gagnaient 15 000 Poufs/min)
      { const amt = [100, 200, 400, 800, 1500, 2500, 4000, 6000][Math.min(7, n2 - 1)]; this.island.drop(it === 'POUF' ? poufId(amt) : it, from, to, it === 'POUF' ? amt : 1); }
    }, 250);
  }
  /** filet d'eau visible qui sort du bec de l'arrosoir pendant l'arrosage */
  sprinkle() {
    const tool = this.player.toolSlot.children[0]; const sp = tool?.userData.spout as THREE.Vector3 | undefined; if (!sp) return;
    const geo = new THREE.SphereGeometry(0.032, 6, 5), mat = new THREE.MeshStandardMaterial({ color: 0x8fd0ff, emissive: 0x2a6a9a, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.9 });
    const drops: { m: THREE.Mesh; v: THREE.Vector3; t: number }[] = []; const t0 = performance.now(); let last = t0;
    const step = () => {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; const age = (now - t0) / 1000;
      if (age > 0.15 && age < 1.0) for (let k = 0; k < 2; k++) {   // on émet depuis le bec, vers l'avant et le bas
        const w = tool.localToWorld(sp.clone()); const fwd = new THREE.Vector3(Math.sin(this.facing), 0, Math.cos(this.facing));
        const m = new THREE.Mesh(geo, mat); m.position.copy(w); this.scene.add(m);
        drops.push({ m, v: fwd.multiplyScalar(0.6 + Math.random() * 0.3).add(new THREE.Vector3((Math.random() - 0.5) * 0.35, -0.2 - Math.random() * 0.3, (Math.random() - 0.5) * 0.35)), t: 0 });
      }
      for (const d of drops) { d.t += dt; d.v.y -= 6 * dt; d.m.position.addScaledVector(d.v, dt); const s = 1 - d.t * 0.8; d.m.scale.set(s * 0.8, s * 1.4, s * 0.8); }
      for (let i = drops.length - 1; i >= 0; i--) if (drops[i].t > 0.55 || drops[i].m.position.y < this.pos.y - 0.05) { this.scene.remove(drops[i].m); drops.splice(i, 1); }
      if (age < 1.7) requestAnimationFrame(step); else { for (const d of drops) this.scene.remove(d.m); geo.dispose(); mat.dispose(); }
    };
    requestAnimationFrame(step);
  }
  waterFlowers() {
    this.player.act('water'); this.sfx.play('water'); this.sprinkle();
    const f = this.nearest(['flower', 'plant'], 1.6); if (!f) return;
    if (f.type === 'plant') { this.doEdit('plant:' + f.i + ',' + f.j, { ...f.data, t: f.data.t - 4 * 60 * 1000 }); this.ui.toast('La plante a bien bu, elle poussera plus vite.'); }
    else { f.mesh.scale.setScalar(1.15); setTimeout(() => f.mesh.scale.setScalar(1), 600); this.ui.toast('Les fleurs ont bien bu.'); }
  }
  swingNet() {
    this.player.act('swing'); this.sfx.play('net');
    const f = this.front(1.0);
    const bug = this.bugs.find((b) => !b.flee && Math.hypot(b.mesh.position.x - f.x, b.mesh.position.z - f.z) < 1.3);
    if (!bug) return;
    if (!this.bagRoom([bug.c.id])) { this.ui.toast('Sac plein : l\'insecte s\'envole.'); bug.flee = 0.01; return; }   // pas d'insecte perdu
    this.bugs.splice(this.bugs.indexOf(bug), 1);   // retiré tout de suite : un 2e coup de filet ne peut plus le reprendre
    setTimeout(() => { this.scene.remove(bug.mesh); this.catchCritter(bug.c); }, 350);
  }
  catchCritter(c: Critter) {
    if (!this.give(c.id)) return;
    const first = !this.save.caught.includes(c.id); if (first) this.save.caught.push(c.id);
    this.eventTick40(FISH.includes(c) ? 'fish' : 'bug');
    { const r = rarity(c); this.showOff(c.id, `J'ai attrapé : ${c.name} ! (${r}${r === 'Collector' ? ' 🌟✨✨' : r === 'Très rare' ? ' ✨✨' : r === 'Rare' ? ' ✨' : ''})`, first); }
  }
  // ---------- pêche : il faut viser une ombre ----------
  cast() {
    const w = this.island.nearWater(this.pos.x, this.pos.z, this.dir());
    this.player.act('cast'); this.sfx.play('cast');
    if (!w) { this.refuse('Mets-toi face à l\'eau pour lancer.'); return; }
    const bob = P.bobber(); bob.position.copy(w.p); this.scene.add(bob);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), w.p]), new THREE.LineBasicMaterial({ color: 0xffffff }));
    this.scene.add(line);
    const sh = this.fishSh.filter((f) => f.mesh.position.distanceTo(w.p) < 2.4).sort((a, b) => a.mesh.position.distanceTo(w.p) - b.mesh.position.distanceTo(w.p))[0];
    // le poisson ne vient pas tout de suite : il doit d'abord remarquer le bouchon (plus long pour les gros / rares)
    const shy = sh ? (sh.c?.rare && sh.c.rare < 0.5 ? 2.5 : 0) + (sh.c?.size ?? 1) * 0.8 : 0;
    this.fishing = { state: sh ? 'wait' : 'empty', t: sh ? 1.8 + Math.random() * 3.2 + shy : 0, bob, line, target: w.p.clone(), sh, nibbles: 2 + Math.floor(Math.random() * 3) };
    this.ui.setHint(sh ? 'Patience… attends qu\'un poisson remarque le bouchon.' : 'Aucune ombre par ici… vise une ombre de poisson ! (Espace pour ramener)');
  }
  reel() {
    const F = this.fishing!; F.fg?.off?.(); F.fg = null; this.scene.remove(F.bob, F.line); this.fishing = null; this.player.anim.action = ''; this.ui.setHint('');
    if (F.state === 'bite' && F.sh && !this.bagRoom([F.sh.c.id])) { this.ui.toast('Sac plein : le poisson repart dans l\'eau.'); F.sh.target = undefined; }
    else if (F.state === 'bite' && F.sh) { this.scene.remove(F.sh.mesh); this.fishSh.splice(this.fishSh.indexOf(F.sh), 1); this.pecheSaut(F, F.sh.c); }
    else if (F.state === 'empty') { /* rien */ }
    else { if (F.sh && F.state !== 'approach') { F.sh.target = undefined; F.sh.base.add(new THREE.Vector3((Math.random() - 0.5) * 3, 0, (Math.random() - 0.5) * 3)); } this.ui.toast(F.state === 'gone' ? 'Trop tard, il s\'est enfui !' : F.state === 'escaped' ? 'Oh non… le poisson s\'est décroché !' : 'Trop tôt… le poisson a eu peur.'); this.player.setMood('sad', 1.2); }
  }
  updateFishing(dt: number) {
    const F = this.fishing; if (!F) return;
    const hand = new THREE.Vector3(); this.player.hand.getWorldPosition(hand); hand.y += 0.7;
    (F.line.geometry as THREE.BufferGeometry).setFromPoints([hand, F.bob.position]);
    if (F.state === 'fight') { this.pecheTick(F, dt); return; }
    const by = F.target.y + Math.sin(this.t * 3) * 0.015;
    if (F.state === 'empty') { F.bob.position.y = by; return; }
    const sh = F.sh; F.t -= dt;
    if (F.state === 'wait') { F.bob.position.y = by; if (F.t <= 0) { if (sh.mesh.position.distanceTo(F.target) < 3.2) { F.state = 'approach'; F.t = 0.6; this.ui.setHint('Un poisson a vu le bouchon… attends qu\'il morde, puis Espace !'); } else { F.state = 'empty'; this.ui.setHint('Le poisson s\'est éloigné… Espace pour ramener.'); } } return; }
    if (F.state === 'approach') { // l'ombre nage vers le bouchon
      sh.target = F.target; const p = sh.mesh.position; const d = Math.hypot(F.target.x - p.x, F.target.z - p.z);
      if (d > 0.25) { p.x += (F.target.x - p.x) / d * dt * 0.45; p.z += (F.target.z - p.z) / d * dt * 0.45; sh.mesh.rotation.y = Math.atan2(F.target.x - p.x, F.target.z - p.z) + Math.PI; }
      else if (F.t <= 0) { F.state = 'nibble'; F.t = 0.7; }
      F.bob.position.y = by;
    } else if (F.state === 'nibble') {
      F.bob.position.y = F.target.y - (F.t > 0.5 ? 0.04 : 0); if (F.t > 0.5 && F.t - dt <= 0.5) this.sfx.play('pop');
      if (F.t <= 0) { F.nibbles--; if (F.nibbles <= 0) { F.state = 'bite'; F.t = 1.5; /* fenêtre de réaction quand ça mord (était 0,85 s) */ F.bob.position.y = F.target.y - 0.14; this.sfx.play('splash'); this.ui.setHint('Ça mord ! ESPACE !'); this.player.setMood('surprised', 0.9); } else F.t = 0.6 + Math.random() * 0.8; }
    } else if (F.state === 'bite') { if (F.t <= 0) { F.state = 'gone'; F.bob.position.y = by; sh.target = undefined; this.ui.setHint('Raté… Espace pour ramener.'); } }
    else F.bob.position.y = by;
  }
  // ---------- échelle et perche ----------
  /** échelles posées contre les falaises : a = pied (en bas), b = sommet (en haut) */
  ladders: { mesh: THREE.Object3D; a: THREE.Vector3; b: THREE.Vector3; key35?: string }[] = [];
  ladderNear() { const p = this.pos; return this.ladders.find((L) => [L.a, L.b].some((q) => Math.abs(q.y - p.y) < 0.5 && Math.hypot(q.x - p.x, q.z - p.z) < 0.95)); }
  useLadder() {
    const g35 = this.grid35(), d = g35.dir, p = g35.at; // lot 35 : échelle calée sur la grille
    for (const dist of [1, 2, 3]) {
      const tx = p.x + d.x * dist, tz = p.z + d.z * dist; const th = heightAt(tx, tz); const diff = th - p.y;
      if (Math.abs(diff) > 0.8 && Math.abs(diff) < 3.0) {
        const ok = this.island.canStand(tx, tz, th, false);
        if (ok.ok) {   // on pose l'échelle contre la paroi, côté bas, et elle reste là
          const up = diff > 0; const a = up ? p.clone() : new THREE.Vector3(tx, th, tz), b = up ? new THREE.Vector3(tx, th, tz) : p.clone();
          const key = this.ladderKey35(), m = this.makeLadder35(a, b);
          for (const L of [...this.ladders] as any[]) if (L.key35 === key) { this.scene.remove(L.mesh); this.ladders.splice(this.ladders.indexOf(L), 1); }   // une échelle par joueur : la reposer la déplace
          this.scene.add(m); this.ladders.push({ mesh: m, a, b, key35: key, __aoPlaced: true } as any);
          this.net.edit(key, { a: [a.x, a.y, a.z].map((n) => +n.toFixed(2)), b: [b.x, b.y, b.z].map((n) => +n.toFixed(2)) });   // elle reste posée (et l'autre joueur la voit)
          this.player.act('raise'); this.sfx.play('rustle'); this.ui.toast('Échelle posée ! Espace pour grimper.'); return;
        }
      }
    }
    this.refuse('Mets-toi juste devant une falaise pour poser l\'échelle.');
  }
  /** pont dont on est à un bout (pour le ranger avec X) */
  bridgeEnd35() {
    return this.island.bridgeList.find(
      (b) => Math.min(Math.hypot(this.pos.x - b.x0, this.pos.z - b.z0), Math.hypot(this.pos.x - b.x0 - b.dx * b.len, this.pos.z - b.z0 - b.dz * b.len)) < 1.6,
    );
  }
  ladderKey35() { return 'ladder:' + String(this.net.me).replace(/[^a-zA-Z0-9]/g, '').slice(0, 24); }
  /** modèle d'échelle posée de a (pied) à b (sommet), penchée contre la paroi */
  makeLadder35(a: THREE.Vector3, b: THREE.Vector3) {
    const H = b.y - a.y, m = new THREE.Group(), lad = ladder35(H + 0.45);
    m.add(lad);
    const dirAB = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize(); let face = 0.2; while (face < 1.6 && heightAt(a.x + dirAB.x * face, a.z + dirAB.z * face) < a.y + 0.12) face += 0.05;   // où commence la paroi
    m.position.copy(a.clone().addScaledVector(dirAB, Math.max(0.1, face - 0.18))); m.rotation.y = Math.atan2(dirAB.x, dirAB.z); lad.rotation.x = 0.1;
    m.traverse((o: any) => { if (o.isMesh) o.castShadow = true; });
    return m;
  }
  /** échelles enregistrées dans les modifications de l'île (ladder:<joueur>) → posées dans la scène */
  syncLadders35() {
    if (this.where !== 'home') return;
    const want = Object.entries(this.edits).filter(([k, v]) => k.startsWith('ladder:') && v && (v as any).a && (v as any).b) as [string, any][];
    const same = (L, v) => L.a.distanceTo(new THREE.Vector3(...v.a)) < 0.05 && L.b.distanceTo(new THREE.Vector3(...v.b)) < 0.05;
    for (const L of [...this.ladders] as any[]) { const w = want.find(([k]) => k === L.key35); if (L.key35 && (!w || !same(L, w[1]))) { this.scene.remove(L.mesh); this.ladders.splice(this.ladders.indexOf(L), 1); } }
    for (const [k, v] of want) {
      if ((this.ladders as any[]).some((L) => L.key35 === k)) continue;
      const a = new THREE.Vector3(...v.a), b = new THREE.Vector3(...v.b), m = this.makeLadder35(a, b);
      this.scene.add(m); this.ladders.push({ mesh: m, a, b, key35: k, __aoPlaced: k === this.ladderKey35() } as any);
    }
  }
  climbLadder(L: { a: THREE.Vector3; b: THREE.Vector3 }) {
    const atTop = Math.abs(this.pos.y - L.b.y) < 0.5; const to = (atTop ? L.a : L.b).clone();
    this.facing = Math.atan2(L.b.x - L.a.x, L.b.z - L.a.z) + (atTop ? Math.PI : 0);
    this.player.act('climb'); this.sfx.play('rustle'); this.moveAnim = { from: this.pos.clone(), to, t: 0, dur: 1.1, arc: 0.15 };
  }
  takeLadder(L: { mesh: THREE.Object3D }) { const key = (L as any).key35; this.scene.remove(L.mesh); this.ladders.splice(this.ladders.indexOf(L as any), 1); if (key) this.net.edit(key, null); this.player.act('raise'); this.sfx.play('pop'); this.ui.toast('Tu as repris ton échelle.'); }
  usePole() {
    const d = this.dir(); const p = this.pos; let water = false, w0 = 0;
    for (let dist = 0.6; dist <= 4.6; dist += 0.2) {
      const tx = p.x + d.x * dist, tz = p.z + d.z * dist; const w = waterAt(tx, tz);
      if (w) { if (w.kind === 'mer') break; if (!water) w0 = dist; water = true; if (dist - w0 > 3.1) break; continue; }   // pas plus de ~3 cases d'eau
      if (!water) { if (dist > 2.2) break; continue; }
      const th = heightAt(tx, tz); const st = this.island.canStand(tx + d.x * 0.3, tz + d.z * 0.3, th, false);
      if (Math.abs(th - p.y) < 0.6 && st.ok) { this.player.act('vault'); this.sfx.play('whoosh'); this.moveAnim = { from: p.clone(), to: new THREE.Vector3(tx + d.x * 0.3, th, tz + d.z * 0.3), t: 0, dur: 0.85, arc: 1.4 }; return; }
      break;
    }
    this.refuse('La perche sert à sauter par-dessus une rivière étroite : mets-toi face à la rive.');
  }
  // ---------- habitants ----------
  campCheckT = 1; campSig = '';
  /** un campeur devant chaque tente posée sur l'île (visiteurs de passage) */
  syncCampers() {
    if (this.where !== 'home' || this.interior) return;
    const tents = [...this.island.objs.values()].filter((o: any) => /^g_tent|^g_tipi/.test(o.k)); const sig = tents.map((o: any) => o.id + ':' + o.i + ':' + o.j + ':' + o.r).join('|');
    if (sig === this.campSig) return; this.campSig = sig;
    this.npcs.filter((n) => n.id.startsWith('campeur_')).forEach((n) => n.toy.root.removeFromParent()); this.npcs = this.npcs.filter((n) => !n.id.startsWith('campeur_'));
    const SP = ['badger', 'beaver', 'otter', 'mouse', 'axolotl', 'fawn', 'piglet', 'puppy', 'sheep', 'hedgehog', 'frog', 'redpanda'];
    const NM = ['Bruyère', 'Galet', 'Myrtille', 'Pépin', 'Sorbier', 'Lichen', 'Prunelle', 'Caillou', 'Fougère', 'Brindon', 'Cerise', 'Ondin'];
    const COL = [0xf0705f, 0x78bef0, 0x8ad08a, 0xffd060, 0xc8a0f0, 0xf0a050];
    const LINES = ['Je dors sous la tente ce soir : on entend la mer d\'ici !', 'J\'ai fait le tour de l\'île à pied. Quelle belle balade !', 'Le matin, la rosée sur la toile brille comme des perles.', 'Tu veux une guimauve grillée ? Bon… je n\'ai plus de feu, mais l\'idée est là !', 'Je repars bientôt, mais je reviendrai, c\'est promis.', 'J\'ai vu une étoile filante hier soir au-dessus du camping !', 'Mon sac est plein de coquillages pour ma collection.'];
    tents.forEach((o: any, k: number) => { const h = (o.i * 31 + o.j * 17) >>> 0; const sp = SP[h % SP.length]; const name = NM[(h >> 3) % NM.length];
      const c = o.mesh.position.clone(); const a = (o.r ?? 0) * Math.PI / 2; const d = Math.max(o.w, o.h) / 2 + 0.75; const p = c.add(new THREE.Vector3(Math.sin(a) * d + 0.5 * Math.cos(a), 0, Math.cos(a) * d - 0.5 * Math.sin(a)));
      if (!this.island.canStand(p.x, p.z, o.mesh.position.y + 0.5, false).ok) return;
      p.y = heightAt(p.x, p.z);
      const lines = [LINES[h % LINES.length], LINES[(h >> 2) % LINES.length], `Je m'appelle ${name}. Je campe ici quelques jours !`];
      const n = new NPC('campeur_' + o.id, name, { species: sp, outfit: ['tshirt', COL[h % COL.length], 0xffffff, ['uni', 'rayures', 'pois'][h % 3]], acc: [['backpack', COL[(h >> 2) % COL.length]]], hab: CAMPEURS[k % CAMPEURS.length] }, p, lines, true);
      n.toy.root.rotation.y = a; this.npcs.push(n); this.scene.add(n.toy.root); });
  }
  talkTo(n: NPC) {
    n.toy.root.rotation.set(0, Math.atan2(this.pos.x - n.toy.root.position.x, this.pos.z - n.toy.root.position.z), 0); n.target = null;
    this.player.root.rotation.y = this.facing = Math.atan2(n.toy.root.position.x - this.pos.x, n.toy.root.position.z - this.pos.z);
    if (n.id === 'maire_dehors' && !this.save.housePlan && !this.count('plan_maison') && !this.island.buildings.some((b) => b.kind === 'house' && b.owner === this.net.me)) {
      const T = n.toy; this.ui.say(STAFF.mairie.name, `Bonjour ${this.save.name} ! Je suis Mme Brindille, je m'occupe de l'île et de ses habitants. Bienvenue chez toi !`, T, 'happy');
      if (this.give('plan_maison')) { this.save.housePlan = true; this.persist(); }
      this.ui.say(STAFF.mairie.name, 'Voici le plan de ta maison 🏠 ! Installe-la où tu veux : ouvre ton sac, choisis le plan et « Utiliser ». Appuie sur G pour voir l\'île du dessus avec le quadrillage. Vert = possible.', T, 'happy');
      return this.ui.say(STAFF.mairie.name, 'Et il faut aussi une mairie ! Pour commencer, une simple tente ; on construira un vrai bâtiment plus tard. Où veux-tu qu\'on l\'installe ?', T, 'smile', [['Je choisis l\'endroit', () => this.moveTent()], ['Plus tard', () => this.ui.say(STAFF.mairie.name, 'D\'accord ! Je t\'attends ici : reviens me parler quand tu veux.', T, 'smile')]]);
    }
    if (n.id === 'maire_dehors') { const ch: [string, () => void][] = [['Installer la mairie', () => this.moveTent()]]; if (!this.island.buildings.some((b) => b.owner === this.net.me) && !this.count('plan_maison')) ch.push(['Plan de ma maison', () => { if (this.give('plan_maison')) { this.save.housePlan = true; this.persist(); this.ui.toast('Plan de ta maison reçu !'); } }]); ch.push(['Rien pour l\'instant', () => {}]); return this.ui.say(STAFF.mairie.name, 'Alors, où installe-t-on la mairie ? Choisis l\'endroit, je m\'occupe du reste !', n.toy, 'smile', ch); }
    if (n.id === 'visiteur40') return this.talkVisitor40(n);
    if (n.id === 'pilote') return this.ui.say('Capitaine Plume', 'Prêt·e à rentrer à la maison ? Pense à remplir ton sac avant !', n.toy, 'smile', [['Rentrer sur notre île', () => this.travel(null)], ['Rester encore un peu', () => {}]]);
    if (n.id.startsWith('campeur_')) { n.toy.talk?.(1.4); return this.ui.say(n.name, n.phrases[Math.floor(Math.random() * n.phrases.length)], n.toy, 'happy'); }
    this.converser(n);
  }
  /** conversation avec un habitant, dehors ou chez lui (accueil = première phrase imposée) */
  converser(n: { id: string; name: string; toy: Toy }, accueil?: string) {
    if (!this.save.friends[n.id]) this.amitie.souvenir(n.id, `Ta première rencontre avec ${n.name}.`);
    if (this.dailyCount('talk' + n.id, 1)) this.amitie.gagner(n.id, 1);
    const f = this.save.friends[n.id] ?? 0;
    const phrase = (this.amitie.maFete() && this.dailyCount('mafete' + n.id, 1) ? `Joyeux anniversaire, ${this.save.name} !` : null) ?? accueil ?? parole(this, n.id);
    n.toy.setMood('happy', 1.2); n.toy.act('wave');
    const say = (t: string, ch?: [string, () => void][], mood: Mood = 'smile') => this.ui.say(n.name, t, n.toy, mood, ch);
    const job = VILLAGERS.some((x) => x.id === n.id) ? this.jobOf(n.id) : null;
    const topics: [string, () => void][] = [
      ...this.amitie.sujets(n, say),
      ...(job && !job.done ? [[`Petit boulot : ${itemDef(job.id).name} ×${job.n}`, () => { if (this.count(job.id) >= job.n) say(`Oh, tu as ${job.n} ${itemDef(job.id).name.toLowerCase()} pour moi ? Je te donne ${job.pay} Poufs, d'accord ?`, [['Marché conclu !', () => { this.take(job.id, job.n); this.save.money += job.pay; this.doEdit('job:' + n.id + ':' + today(), true); this.amitie.gagner(n.id, 1); this.sfx.play('coin'); this.persist(); this.ui.refresh(); say(`Merci mille fois ! Voici tes ${job.pay} Poufs. 💛`, undefined, 'love'); }], ['Finalement non', () => say('Pas de souci !')]]); else { const nm = itemDef(job.id).name.toLowerCase(), have = this.count(job.id), k = 'jobask' + n.id; const asked = this.save.daily[k] ?? 0; this.save.daily[k] = asked + 1;   // la demande complète une seule fois par jour, ensuite des rappels courts et variés
          say(!asked ? `Aujourd'hui, j'aurais besoin de ${job.n} × ${nm}. Je paie ${job.pay} Poufs ! Tu en as ${have} pour l'instant.` : [`Toujours partant·e pour mes ${nm} ? Tu en as ${have} sur ${job.n}.`, `Plus que ${Math.max(0, job.n - have)} ${nm} et c'est bon !`, `Je t'attends avec mes ${job.pay} Poufs, pas de presse 😊`][asked % 3]); } }] as [string, () => void]] : []),
...(possibles(this, n.id, 'cava').length ? [['Comment ça va ?', () => say(parole(this, n.id, 'cava') ?? 'Très bien !', undefined, 'happy')]] as [string, () => void][] : []),
      ...(this.amitie.niveau(n.id) >= 1 && possibles(this, n.id, 'secret').length ? [['Raconte-moi un secret', () => say(parole(this, n.id, 'secret') ?? 'Chut…', undefined, 'happy')]] as [string, () => void][] : []),
      ['À plus tard !', () => say('À bientôt ! 👋')],
    ];
    if (topics.length > 7) { const k = topics.findIndex((t) => t[0] === 'Comment ça va ?'); if (k >= 0) topics.splice(k, 1); }   // la liste reste lisible sur un petit écran
    // tout a déjà été dit aujourd'hui : pas de phrase répétée, juste un sourire
    say(phrase ?? `(${n.name} te sourit. Vous vous êtes déjà tout raconté pour aujourd'hui.)`, topics, f >= 16 ? 'love' : 'smile');
  }
  // ---------- entrer dans les bâtiments ----------
  entering = false; exitHold = 0;
  enter(b) {
    if (this.exiting || this.interior || this.entering) return;
    if (b.kind === 'hydravion') {
      const pl = this.npcs.find((n) => n.id === 'pilote');
      pl && this.talkTo(pl);
      return;
    }
    if (b.kind === 'house' && b.villager && !this.isHome(b.villager)) {
      const v = VILLAGERS.find((x) => x.id === b.villager);
      this.ui.toast(`${v?.name ?? "L'habitant"} est sorti. La porte est fermée.`);
      return;
    }
    if (b.kind === 'house' && !b.villager && b.owner && !this.allowed(b.owner)) {
      const who = [...this.remotes.entries()].find(([id]) => id === b.owner)?.[1]?.name ?? 'son propriétaire';
      (this.ui.toast(`C'est chez ${who}. Demande-lui d'entrer depuis l'appli Joueurs.`), this.sfx.play('clink'));
      return;
    }
    let I;
    const shopDaily = () => {
        const r = rngFrom('shop' + today()),
          ids = FURNITURE.map((f) => f.id),
          out = [];
        for (; out.length < 6 && ids.length >= 6;) {
          const id = ids[Math.floor(r() * ids.length)];
          out.includes(id) || out.push(id);
        }
        return out;
      },
      seedsToday = () => {
        const r = rngFrom('seeds' + today());
        return ITEMS.filter((x) => x.id.startsWith('graine_'))
          .map((x) => x.id)
          .filter(() => r() < 0.7)
          .slice(0, 4);
      };
    // maison neuve du joueur : quelques meubles de départ (lit, table, fauteuil, lampe…) pour qu'elle ne soit pas vide ; ils se déplacent et se rangent comme les autres
    if (b.kind === 'house' && !b.villager && b.owner === this.net.me && this.where === 'home' && this.edits['int:' + b.id] === undefined) {
      const big = this.has('agrandir');
      this.net.edit('int:' + b.id, starterFurniture(big ? 15 : 10, big ? 15 : 10));
    }
    // la pièce se construit une fois l'écran noir (avant, le musée figeait le jeu une demi-seconde devant la porte)
    const make = () => (b.kind === 'mairie'
      ? (I = mairieInterior(false, this.shared.flag22 ?? 0))
      : b.kind === 'tente'
        ? (I = mairieInterior(true))
        : b.kind === 'boutique'
          ? (I = shopInterior(shopDaily(), seedsToday()))
          : b.kind === 'musee'
            ? (I = museumInterior(this.shared.museum))
            : b.kind === 'aeroport'
              ? (I = airportInterior())
              : b.kind === 'camping'
                ? (I = (this.island.edits['camping:lvl'] ?? 0) >= 2 ? campReceptionInterior(this.island) : tentInterior())
                : (I = houseInterior(b.id, this.has('agrandir') && !b.villager, this.edits['int:' + b.id] ?? [], b.villager, this.edits['style:' + b.id])));
    this.entering = true;
    this.sfx.play('door');
    this.ui.fade(() => {
      this.entering = false;
      if (this.interior) return;
      make();
      this.goInside(I, b);
      return this.prepareRoom();
    });
  }
  /** prépare en douceur, un par moment libre, les bêtes exposées au musée (sinon toutes à la première visite) */
  warmMuseum() {
    const ids = Object.keys(this.shared.museum ?? {}), libre = (f: () => void) => { const w: any = window; w.requestIdleCallback ? w.requestIdleCallback(f) : setTimeout(f, 200); };
    ids.push(...Object.keys(FORM_COL).map((k) => 'tenue:' + k));   // vêtements de la vitrine de la boutique, en premier
    const un = () => { const id = ids.pop(); if (!id) return; if (!this.interior) try { id.startsWith('tenue:') ? dressForm(id.slice(6)) : insecteMesh(id) ?? poissonMesh(id); } catch { /* */ } else ids.push(id); setTimeout(() => libre(un), 120); };
    setTimeout(() => libre(un), 6000);
  }
  private prep = false;
  /** la carte graphique prépare les matières de la pièce en arrière-plan, sous l'écran noir (avant : tout d'un coup à la première image, le jeu se figeait) */
  async prepareRoom() {
    const I = this.interior, r = this.renderer, image = () => new Promise<void>((k) => { requestAnimationFrame(() => k()); setTimeout(k, 400); });
    this.prep = true;
    try {
      await image(); await image();   // la lumière de la pièce est en place, sans dessiner
      if (this.interior === I && I) {
        const avant = r.getRenderTarget(); if (this.post) r.setRenderTarget(this.post.composer.renderTarget1);   // mêmes réglages de couleur que le vrai dessin
        // groupe provisoire « invisible » : sans cela three.js compte deux fois les lampes de la pièce et prépare les mauvaises matières
        const lot = new THREE.Object3D(); lot.visible = false; lot.children = [I.group, this.player.root, this.intNpc?.root, this.intNpc2?.root].filter(Boolean) as THREE.Object3D[];
        const pret = r.compileAsync(lot, this.camera, this.scene);
        r.setRenderTarget(avant);
        await Promise.race([pret, new Promise((k) => setTimeout(k, 4000))]);
      }
    } catch (e) { console.warn(e); } finally { this.prep = false; }
    await image(); await image();   // première image de la pièce (textures) dessinée encore sous le noir
  }
  goInside(I, b) {
    // même nombre de lampes dans toutes les petites pièces : la carte graphique réutilise les matières déjà préparées
    { let n = 0; I.group.traverse((o: any) => { if (o.isPointLight && o.visible) n++; }); for (; n < 2; n++) { const l = new THREE.PointLight(0xffffff, 0, 1); l.position.y = -5; I.group.add(l); } }
    (woodify(I.group),
      this.cancelPlacing(),
      this.outPos.copy(this.pos),
      (this.roomYaw29 = 0),
      (this.roomZoom29 = 1),
      (this.interior = I),
      (this.interiorBld = b),
      restaurerMeubles(this),
      I.group.position.copy(INT_ORIGIN),
      this.scene.add(I.group),
      (this.world.visible = false),
      document.body.classList.add('inside21'),
      this.npcs.forEach((n) => (n.toy.root.visible = false)),
      this.bugs.forEach((x) => (x.mesh.visible = false)),
      this.fishSh.forEach((x) => (x.mesh.visible = false)),
      this.balloon && (this.balloon.mesh.visible = false),
      (this.scene.background as any).set(2761264),
      ((this.scene.fog as any).far = 400),
      this.player.setTool('none'),
      this.setSwim(false));
    let look = null,
      name = '';
    if (
      (I.kind === 'mairie' &&
        ((look = { species: STAFF.mairie.species, outfit: ['coat', 15757407, 16777215], acc: [['glasses', 3945006]], hab: 'brindille' }), (name = STAFF.mairie.name)),
      I.kind === 'boutique' && ((look = { species: STAFF.boutique.species, outfit: ['overalls', 6990456, 16777215], hab: 'bastien' }), (name = STAFF.boutique.name)),
      I.kind === 'musee' && ((look = { species: STAFF.musee.species, outfit: ['sweater', 9071312, 16777215], hab: 'mottie' }), (name = STAFF.musee.name)),
      I.kind === 'aeroport' && ((look = { species: 'duckling', outfit: ['coat', 4876976, 16777215], acc: [['cap', 4876976]], hab: 'plume' }), (name = 'Capitaine Plume')),
      I.kind === 'camping')
    ) {
      const v = VISITORS[this.island.season];
      ((look = { species: v.species, acc: [['backpack', 6990456]], hab: v.hab }), (name = v.name));
    }
    if (I.kind === 'house' && b.villager) {
      const v = VILLAGERS.find((x) => x.id === b.villager);
      ((look = { species: v.species, outfit: v.outfit, acc: v.acc, hab: v.id }), (name = v.name));
    }
    if (look && I.npc) {
      const t = new Toy(look);
      (t.root.position.copy(I.npc).add(INT_ORIGIN), (t.root.userData.name = name), this.scene.add(t.root), (this.intNpc = t), (I.group.userData.npcToy = t));
    }
    if (I.npc2) {
      const t2 = new Toy({ species: STAFF.boutique2.species, outfit: ['dress', 9097354, 16777215, 'vichy'], acc: [['bow', 15757407]], hab: 'lison' });
      (t2.root.position.copy(I.npc2).add(INT_ORIGIN),
        (t2.root.userData.name = STAFF.boutique2.name),
        I.group.add(t2.root),
        t2.root.position.copy(I.npc2),
        (this.intNpc2 = t2));
    }
    const p = I.spawn.clone().add(INT_ORIGIN);
    (this.pos.copy(p),
      (this.facing = Math.PI),
      this.player.root.position.copy(p),
      this.camera.position.set(p.x, p.y + 8, p.z + 8),
      this.ui.toast(b.name + (b.owner === this.net.me ? ' (chez toi !)' : '')),
      I.kind === 'house' &&
        b.owner === this.net.me &&
        this.dailyCount('housetip', 1) &&
        this.ui.toast('Pour décorer, choisis un meuble dans ton sac puis « Poser ».'));
  }
  exitInterior() {
    if (!this.interior || this.exiting) return;
    if (this.interiorBld?.main20) return this.changeRoom20('');
    this.exiting = true;
    const b = this.interiorBld;
    (this.sfx.play('door'),
      (this.doorLock = b.id),
      this.ui.fade(() => {
        if (((this.exiting = false), !this.interior)) return;
        (this.scene.remove(this.interior.group),
          freeGpu(this.interior.group),
          this.intNpc && (this.scene.remove(this.intNpc.root), freeGpu(this.intNpc.root)),
          this.intNpc2 && (this.scene.remove(this.intNpc2.root), freeGpu(this.intNpc2.root)),
          (this.intNpc = null),
          (this.intNpc2 = null),
          (this.interior = null),
          (this.interiorBld = null),
          (this.carry = null),
          (this.deco = false),
          (this.world.visible = true),
          document.body.classList.remove('inside21'),
          this.bugs.forEach((x) => (x.mesh.visible = true)),
          this.fishSh.forEach((x) => (x.mesh.visible = true)),
          this.balloon && (this.balloon.mesh.visible = true),
          this.npcs.forEach((n) => (n.toy.root.visible = n.staff || !this.isHome(n.id))),
          ((this.scene.fog as any).far = 120));
        const p = b.door.clone();
        p.z += 0.4;
        const ok = this.island.canStand(p.x, p.z, p.y, false);
        // devant la porte il n'y a pas de sol (eau, falaise…) : on ressort à l'endroit sûr le plus proche
        if (!ok.ok) p.copy(this.island.standNear(p.x, p.z));
        ((p.y = ok.ok ? ok.y : p.y),
          this.pos.copy(p),
          (this.facing = 0),
          this.player.root.position.copy(p),
          this.player.setTool(this.toolKey()),
          this.camera.position.set(p.x, p.y + 9, p.z + 8),
          this.rampRebuild && this.rebuildHome());
      }));
  }
  refreshInterior() {
    const I = this.interior, b = this.interiorBld; if (!I || !b || I.kind !== 'house' || b.villager) return;
    I.furnGroup!.clear(); I.solids.length = 0; for (const f of this.edits['int:' + b.id] ?? []) addFurn(I, f);
    restaurerMeubles(this);
  }
  interiorAction() {
    const I = this.interior,
      b = this.interiorBld;
    let passage = I.spots.find((s) => s.manual22 && Math.hypot(this.pos.x - INT_ORIGIN.x - s.x, this.pos.z - INT_ORIGIN.z - s.z) < 1.32);
    if (passage) return this.takeStairs(passage.data);
    this.pos.clone().sub(INT_ORIGIN);
    const f = this.front(0.8).sub(INT_ORIGIN);
    if (this.intNpc && this.intNpc.root.position.distanceTo(this.pos) < 2) return this.talkInside(I.kind, b);
    if (this.intNpc2 && this.intNpc2.root.getWorldPosition(new THREE.Vector3()).distanceTo(this.pos) < 1.8)
      return this.ui.say(STAFF.boutique2.name, 'Coucou ! Des graines ou un accessoire ?', null, 'happy', [
        ['Graines', () => this.ui.openSeeds()],
        ['Accessoires', () => this.ui.openAccs()],
        ['Au revoir', () => {}],
      ]);
    const sp = I.spots
      .filter((a) => Math.hypot(a.x - f.x, a.z - f.z) < a.r + 0.5)
      .sort((o, c) => Math.hypot(o.x - f.x, o.z - f.z) - Math.hypot(c.x - f.x, c.z - f.z))[0];
    if (sp) {
      if (sp.kind === 'stairs')
        return sp.manual22 && Math.hypot(this.pos.x - INT_ORIGIN.x - sp.x, this.pos.z - INT_ORIGIN.z - sp.z) > 1.05
          ? this.ui.toast('Approche-toi de la porte.')
          : this.takeStairs(sp.data);
      if (sp.kind === 'staff') return this.talkInside(I.kind, b);
      if (sp.kind === 'staff2')
        return this.ui.say(STAFF.boutique2.name, "Coucou ! Moi, je m'occupe des graines et des accessoires. Des fleurs pour ton jardin ?", null, 'happy', [
          ['Graines', () => this.ui.openSeeds()],
          ['Accessoires', () => this.ui.openAccs()],
          ['Au revoir', () => {}],
        ]);
      if (sp.kind === 'buy')
        return this.ui.say('Bastien', `${itemDef(sp.id).name}, pour ${itemDef(sp.id).price} Poufs. Tu le prends ?`, this.intNpc, 'smile', [
          ['Acheter', () => this.buyItem(sp.id)],
          ['Non merci', () => {}],
        ]);
      if (sp.kind === 'outfit') {
        const list = OUTFITS.find((x) => x.id === sp.id);
        return this.save.outfits?.includes(list.id)
          ? this.ui.toast("Tu l'as déjà ! Elle t'attend dans la Garde-robe.")
          : this.ui.say('Bastien', `${list.name}, pour ${list.price} Poufs ?`, this.intNpc, 'smile', [
              ['Acheter', () => this.buyOutfit(list.id, list.price)],
              ['Non merci', () => {}],
            ]);
      }
      if (sp.kind === 'upgrades') return this.ui.openShop('up', this.intNpc);
      if (sp.kind === 'exhibit') return this.ui.toast(sp.label);
      if (sp.kind === 'look') return this.ui.toast(sp.data);
      if (sp.kind === 'board')
        return this.ui.say('Gazette de l’île', 'Que veux-tu consulter ?', null, 'smile', [
          ['Projets', () => this.ui.say('Projets', this.questSummary(), null, 'smile')],
          ['Défi du jour', () => this.defiDuJour()],
          ['Note de l\u2019île', () => this.noteIle()],
          [
            'Fêtes',
            () =>
              this.ui.say(
                'Fêtes',
                (() => { const n = this.nextFest40(); return (n.days === 0 ? `Aujourd'hui, c'est ${n.f.name} !` : `Prochaine fête : ${n.f.name}, dans ${n.days} jour${n.days > 1 ? 's' : ''}.`) + ' Chaque samedi : tournoi de pêche, chasse aux insectes ou cueillette de fleurs, à tour de rôle. '; })() +
                'Idées de décor pour la saison : ' +
                  ({
                    hiver: 'guirlandes et cadeaux',
                    automne: 'citrouilles et champignons',
                    printemps: 'pique-nique et fleurs',
                    été: 'fête du port et lanternes',
                  }[this.island.season] || 'fête des fleurs'),
                null,
                'happy',
              ),
          ],
          ['Fermer', () => {}],
        ]);
    }
    if (I.kind === 'house' && !b.villager) {
      const s = this.edits['int:' + b.id] ?? [];
      let best = -1,
        bd = 1;
      if (
        (s.forEach((m, n) => {
          const d = Math.hypot(m.x - f.x, m.z - f.z);
          d < bd && ((bd = d), (best = n));
        }),
        best >= 0)
      ) {
        const m = s[best];
        return this.ui.say('', `${itemDef(m.id).name}`, null, 'smile', [
          ...(estTable(m.id) ? [['Mettre le couvert, manger', () => (this as any).menuTable((this as any).tableDedans(m))] as [string, () => void]] : []),
          [
            'Tourner',
            () => {
              const l = [...(this.edits['int:' + b.id] ?? [])]; const at = this.furnIndex(l, { orig: JSON.stringify(m) });
              if (at < 0) return this.ui.toast('Quelqu\'un vient de déplacer ce meuble.');
              ((l[at] = { ...m, r: (m.r + Math.PI / 2) % (Math.PI * 2) }), this.net.edit('int:' + b.id, l));
            },
          ],
          [
            'Ranger dans le sac',
            () => {
              const l = [...(this.edits['int:' + b.id] ?? [])]; const at = this.furnIndex(l, { orig: JSON.stringify(m) });
              if (at < 0) return this.ui.toast('Quelqu\'un vient de déplacer ce meuble.');
              if (!(this as any).libereTable(m)) return;
              if (this.give(m.id)) { l.splice(at, 1); this.net.edit('int:' + b.id, l); }
            },
          ],
          ['Laisser', () => {}],
        ]);
      }
    }
  }
  talkInside(kind, b) {
    const toy = this.intNpc;
    if (kind === 'mairie' || kind === 'tente') return this.mayorTalk(toy);
    if (kind === 'boutique')
      return this.ui.say(
        STAFF.boutique.name,
        "Bienvenue à la boutique ! Je rachète tout ce que tu trouves, et j'ai de nouveaux meubles chaque jour. " + this.marketNews40(),
        toy,
        'happy',
        [
          ['Vendre', () => this.ui.openShop('sell', toy)],
          [
            'Fête foraine',
            () =>
              this.ui.say(
                'Bastien',
                'Quel équipement ?',
                toy,
                'happy',
                ['o_roue22', 'o_manege', 'o_pop', 'o_snack'].map((id) => [itemDef(id).name + ' · ' + itemDef(id).price, () => this.buyItem(id)]),
              ),
          ],
          [
            'Potager',
            () =>
              this.ui.say('Bastien', 'Pour le jardin ou la cuisine ?', toy, 'happy', [
                ...(['o_four26', 'o_rondin26', 'o_corde26'].map((id) => [itemDef(id).name + ' · ' + itemDef(id).price, () => this.buyItem(id)]) as any),
                [
                  ('Semences' as any),
                  () => {
                    let page = (j) =>
                      this.ui.say('Bastien', 'Semences · ' + (1 + j), toy, 'happy', [
                        ...(Object.keys({ ...VEG, ...cultures25 })
                          .slice(j * 4, j * 4 + 4)
                          .map((k) => ['graine_' + k])
                          .flat()
                          .map((id) => [itemDef(id).name + ' · ' + itemDef(id).price, () => this.buyItem(id)]) as any),
                        [('Suite' as any), ((() => page((j + 1) % 5)) as any)],
                      ]);
                    page(0);
                  },
                ],
              ]),
          ],
          [
            'Plans de construction',
            () =>
              this.ui.say('Bastien', 'Quel plan veux-tu acheter ?', toy, 'happy', [
                ['Pont · 2 500 Poufs', () => this.buyKit('plan_pont', 2500)],
                ['Rampe · 3 000 Poufs', () => this.buyKit('plan_rampe', 3000)],
                ['Annuler', () => {}],
              ]),
          ],
          ['Articles spéciaux', () => this.ui.openShop('up', toy)],
          ['Repeindre mes outils', () => this.ui.openToolSkins()],
          ['Au revoir', () => {}],
        ],
      );
    if (kind === 'musee' && this.syncQuestMuseum())
      return this.ui.say(STAFF.musee.name, "Ah, bienvenue au musée ! Tu m'apportes un fossile, un poisson ou un insecte ?", toy, 'smile', [
        ['Faire un don', () => this.ui.openMuseum(toy)],
        ['Voir la collection', () => this.ui.openPhoneApp('musee')],
        ['Au revoir', () => {}],
      ]);
    if (kind === 'aeroport')
      return this.ui.say(
        'Capitaine Plume',
        "Coin coin ! Mon hydravion t'emmène sur une petite île à thème, pleine de choses qu'on ne trouve pas ici. Le billet coûte 800 Poufs." + (this.tripMissing40() ? ` Il reste ${this.tripMissing40()} bestioles des îles lointaines à rapporter au musée !` : ''),
        toy,
        'happy',
        [
          [this.count('ticket') ? 'Embarquer avec mon billet' : 'Île surprise · 800 Poufs', () => this.buyTrip(this.random22())],
          [
            'Acheter un billet · 800 Poufs',
            () => {
              if (this.save.money < 800) return this.ui.toast('Il te manque quelques Poufs.');
              if (this.give('ticket')) {
                this.save.money -= 800;
                this.persist();
                this.ui.refresh();
                this.ui.toast('Billet dans le sac.');
              }
            },
          ],
          ['Pas maintenant', () => {}],
        ],
      );
    if (kind === 'camping') {
      const t = VISITORS[this.island.season],
        lvl = this.island.edits['camping:lvl'] ?? 0,
        up = [
          [2e4, 'Aménager une place (bancs, lanternes, panneau)', 'Une vraie place de camping ! Les campeurs vont adorer.'],
          [6e4, 'Construire la réception (petite maison)', 'Une réception en briques ! On pourra y organiser tout le camping.'],
        ],
        ch = [];
      return (
        lvl < 2 &&
          ch.push([
            `Améliorer : ${up[lvl][1]} – ${up[lvl][0].toLocaleString('fr-FR')} Poufs`,
            () => {
              if ((((((((this.save.money as any) < up[lvl][0]) as any)) as any)) as any)) return this.ui.toast('Il te manque quelques Poufs.');
              ((this.save.money -= (up[lvl][0] as any)),
                this.ui.refresh(),
                this.net.edit('camping:lvl', lvl + 1),
                this.ui.say(t.name, up[lvl][2] + ' Ressors pour voir le résultat.', toy, 'love'));
            },
          ]),
        ch.push([
          'Style de clôture',
          () =>
            this.ui.say(
              t.name,
              'Quelle clôture souhaites-tu ?',
              toy,
              'smile',
              ['Corde naturelle', 'Lisses en bois', 'Vert sapin'].map((label, id) => [label, () => this.net.edit('camping:style', id)]),
            ),
        ]),
        ch.push([
          "Taille de l'espace du camping",
          () => {
            const cur = this.island.edits['camping:size'] ?? 0;
            this.ui.say(
              t.name,
              'Quelle place veux-tu donner au camping ? La clôture de corde suivra.',
              toy,
              'smile',
              ['Petit', 'Moyen', 'Grand'].map((nm, k) => [
                nm + (k === cur ? ' (actuel)' : ''),
                () => {
                  (this.net.edit('camping:size', k), this.ui.toast(`Camping : ${nm.toLowerCase()}.`));
                },
              ]),
            );
          },
        ]),
        lvl >= 1 &&
          ch.push([
            'Acheter une tente à installer (4 000 Poufs)',
            () =>
              this.ui.say(
                t.name,
                'Quelle couleur ? Tu pourras la poser où tu veux autour du camping.',
                toy,
                'happy',
                ['jaune', 'bleue', 'verte'].map((c) => [
                  `Tente ${c}`,
                  () => {
                    if (this.save.money < 4e3) return this.ui.toast('Il te manque quelques Poufs.');
                    this.give('g_tente_' + c) &&
                      ((this.save.money -= 4e3), this.ui.refresh(), this.ui.toast('⛺ Tente ' + c + ' dans ton sac : pose-la où tu veux.'));
                  },
                ]),
              ),
          ]),
        ch.push(['Au revoir', () => {}]),
        this.ui.say(t.name, lvl >= 2 ? 'Bienvenue à la réception du camping ! Ici, on organise les emplacements et les tentes.' : t.line, toy, 'happy', ch)
      );
    }
    if (kind === 'house' && b.villager) {
      const v = VILLAGERS.find((x) => x.id === b.villager)!;
      // l'accueil une fois par jour, ensuite une vraie conversation
      const bonjour = (this.save.friends[v.id] ?? 0) >= 8 ? `Oh, ${this.save.name} ! Ça me fait tellement plaisir que tu passes. Fais comme chez toi !` : 'Bienvenue chez moi ! C\'est petit, mais c\'est douillet.';
      return this.converser({ id: v.id, name: v.name, toy: toy! }, this.dailyCount('visite' + v.id, 1) ? bonjour : undefined);
    }
  }
  // ---------- la mairie : demandes du maire, plans de construction ----------
  // ---------- 9.1 (22/12) : toujours savoir quoi faire ensuite — un objectif court, affiché quand on s'arrête ----------
  /** l'objectif du moment, en quelques mots ; talk = il faut parler à Mme Brindille (la flèche jaune la montre) */
  nextGoal38(): { text: string; talk?: boolean } | null {
    if (!this.save || !this.island || this.where !== 'home') return null;
    const q = this.shared.quest, me = this.net.me, house = this.island.buildings.some((b) => b.kind === 'house' && b.owner === me), nb = this.villagersIn().length;
    if (!house && !this.count('plan_maison') && !this.save.housePlan) return { text: 'Va parler à Mme Brindille', talk: true };
    if (!house && this.count('plan_maison')) return { text: 'Pose ta maison : ouvre ton sac et utilise le plan' };
    if (!this.built('mairie')) return this.count('plan_mairie') ? { text: 'Pose la mairie (le plan est dans ton sac)' } : q.mairieGiven ? { text: 'Pose la mairie' } : { text: 'Va voir Mme Brindille', talk: true };
    const permis = UPGRADES.find((u) => u.id === 'chemins')!, tampons = this.save.money < permis.cost ? aRecuperer(this) : 0;
    if (this.amitie.nonLues()) return { text: 'Du courrier pour toi : téléphone, Courrier' };
    if (tampons) return { text: `${tampons.toLocaleString('fr-FR')} Poufs t'attendent : téléphone, Objectifs` };
    if (!this.built('boutique') && q.boutiqueGiven) return { text: this.count('plan_boutique') ? 'Pose la boutique (le plan est dans ton sac)' : 'Pose la boutique' };
    if (!this.built('musee')) {
      if (q.museeGiven) return { text: this.count('plan_musee') ? 'Pose le musée (le plan est dans ton sac)' : 'Pose le musée' };
      const have = new Set(this.save.inv.filter((s) => itemDef(s.id).museum && !q.musee.includes(s.id)).map((s) => s.id)).size;
      if (q.musee.length + have >= 4 || have > 0) return { text: `Apporte tes trouvailles à Mme Brindille (${q.musee.length}/4)`, talk: true };
      return { text: `Musée : trouve des poissons, insectes ou fossiles (${q.musee.length}/4)` };
    }
    if (!q.parcelsGiven) return { text: 'Parle à Mme Brindille : des habitants veulent venir', talk: true };
    if (nb < 3) return { text: `Pose les parcelles des nouveaux habitants (${nb}/3)` };
    if (!this.built('camping')) return q.campingGiven ? { text: 'Pose le camping' } : { text: 'Parle à Mme Brindille du camping', talk: true };
    if (!this.has(permis.id)) return this.save.money < permis.cost
      ? { text: `Premier projet : ${this.save.money.toLocaleString('fr-FR')} / ${permis.cost.toLocaleString('fr-FR')} Poufs. Vends tes trouvailles à Bastien` }
      : { text: 'Achète le permis de chemins à Mme Brindille', talk: true };
    if (this.count('ticket')) return { text: 'Utilise ton billet d\u2019avion à l\u2019aéroport' };
    if (this.bottlePos) return { text: 'Une bouteille s\u2019est échouée sur la plage' };
    const job = this.jobs().find((x) => !x.done); if (job) return { text: `${job.v.name} cherche : ${itemDef(job.id).name} ×${job.n} (${job.pay} Poufs)` };
    const all = new Set([...ITEMS.filter((x) => x.museum).map((x) => x.id), ...FISH.map((x) => x.id), ...BUGS.map((x) => x.id)]).size, got = new Set([...Object.keys(this.shared.museum), ...(q.musee ?? [])]).size;   // + les 4 trouvailles données à Mme Brindille
    if (got < all) return { text: `Musée : ${got} trouvailles sur ${all}. Cherche-en une nouvelle` };
    return { text: 'Ton île est à toi : décore-la comme tu l\u2019aimes' };
  }
  private g38: { t: number; v: { text: string; talk?: boolean } | null } = { t: -9, v: null };
  /** même chose, recalculé au plus deux fois par seconde */
  goal38() { if (this.t - this.g38.t > 0.5 || this.t < this.g38.t) this.g38 = { t: this.t, v: this.nextGoal38() }; return this.g38.v; }
  questSummary() {
    const q = this.shared.quest; const lines: string[] = [];
    if (!this.built('mairie')) lines.push(q.mairieGiven ? (this.count('plan_mairie') ? '🏛️ Poser la mairie (plan dans le sac).' : '🏛️ Poser la mairie.') : '🏛️ Récupérer les plans auprès de Mme Brindille.');
    if (!this.built('boutique')) { if (q.boutiqueGiven) lines.push(this.count('plan_boutique') ? '🛒 Poser la boutique (plan dans le sac).' : '🛒 Poser la boutique.'); }   // avant : « plan dans le sac » alors qu'il n'était pas encore donné
    else if (this.built('mairie') && !this.built('musee')) lines.push(q.museeGiven ? '🦕 Poser le musée.' : `🦕 Musée : apporter 4 trouvailles différentes (poissons, insectes, fossiles) — ${q.musee.length}/4.`);
    else if (this.built('musee') && !q.parcelsGiven) lines.push('🏡 Nouveaux habitants : parler à Mme Brindille.');
    else if (q.parcelsGiven && this.villagersIn().length < 3) lines.push(`🏡 Poser les parcelles (${this.villagersIn().length}/3 habitants installés).`);
    else if (this.villagersIn().length >= 3 && !this.built('camping')) lines.push(q.campingGiven ? '⛺ Poser le camping.' : '⛺ Camping : parler à Mme Brindille.');
    if (!lines.length) lines.push('✨ L\'île grandit ! Ponts, chemins et parcelles à la mairie.');
    return lines.join(' ').replace(/(?:[\u2600-\u27BF\u{1F000}-\u{1FAFF}]\uFE0F?\s*)/gu, '');   // aucun emoji dans l'interface
  }
  /** façade (briques, bois, pierre, crépi) puis couleur du toit de sa maison : 5 000 Poufs */
  renovateHouse(id, toy) {
    const name = STAFF.mairie.name,
      key = 'bld:' + id,
      v0 = this.island.edits[key];
    if (!v0) return;
    const PRICE = 5e3,
      FAC = ['Briques', 'Bois', 'Pierre', 'Crépi'],
      ROOF = ['Tuiles orange', 'Ardoise bleue', 'Violet', 'Vert', 'Ocre', 'Rose', 'Turquoise', 'Brun', 'Bleu lavande', 'Rouge', 'Vert pomme', 'Terre cuite'],
      apply = (patch) => {
        if (this.save.money < PRICE) return this.ui.toast('Les travaux coûtent 5 000 Poufs.');
        ((this.save.money -= PRICE),
          this.net.edit(key, { ...this.island.edits[key], ...patch }),
          this.ui.refresh(),
          this.persist(),
          this.sfx.play('fanfare'),
          this.ui.toast('Les travaux sont finis, va voir ta maison !'));
      };
    this.ui.say(name, 'Des travaux ? Que veux-tu changer ? (5 000 Poufs)', toy, 'happy', [
      ...(((v0.tier26 || 0) < 2
        ? [
            [
              v0.tier26 ? 'Transformer en château' : 'Maison à colombages',
              () => {
                if (!this.built(v0.tier26 ? 'musee' : 'boutique')) return this.ui.toast(v0.tier26 ? 'Construis le musée.' : 'Construis la boutique.');
                apply({ tier26: (v0.tier26 || 0) + 1 });
              },
            ],
          ]
        : []) as any),
      [
        ('La façade' as any),
        ((() =>
          this.ui.say(
            name,
            'Quelle façade te ferait plaisir ?',
            toy,
            'smile',
            FAC.map((f, k) => [f + (v0.facade === k ? ' (actuelle)' : ''), () => apply({ facade: k })]),
          )) as any),
      ],
      [
        ('Le toit' as any),
        ((() =>
          this.ui.say(
            name,
            'Quelle couleur de toit ?',
            toy,
            'smile',
            [0, 1, 3, 4, 9, 11].map((k) => [ROOF[k] + ((v0.color ?? 0) % 12 === k ? ' (actuelle)' : ''), () => apply({ color: k })]),
          )) as any),
      ],
      [("Rien pour l'instant" as any), ((() => {}) as any)],
    ]);
  }
  mayorTalk(toy) {
    const name = STAFF.mairie.name,
      q = this.shared.quest,
      me = this.net.me,
      myHouse = this.island?.buildings.some((b) => b.owner === me),
      say = (t, choices, mood = 'smile') => this.ui.say(name, t, toy, (mood as any), choices),
      gifts = [];
    // Plans de départ : on ne redonne pas le plan d'un bâtiment déjà construit ou déjà dans le sac,
    // et on ne marque « donné » que si tout a pu rentrer dans le sac (sinon les plans étaient perdus pour toujours).
    let bagFull = 0;
    if (!q.mairieGiven) {
      const ids = ['plan_mairie', 'plan_boutique'].filter((id) => !this.built(id.slice(5)) && !this.count(id));
      if (this.bagRoom(ids)) {
        for (const id of ids) this.give(id) && gifts.push(itemDef(id).name);
        ((q.mairieGiven = true), (q.boutiqueGiven = true));
      } else bagFull = Math.max(bagFull, this.slotsNeeded(ids));
    }
    if (!q.decoGiven) {
      const ids = ['o_fontaine', 'o_banc', 'o_banc', 'o_lampadaire', 'o_lampadaire'];
      if (this.bagRoom(ids)) {
        for (const id of ids) this.give(id) && gifts.push(itemDef(id).name);
        q.decoGiven = true;
      } else bagFull = Math.max(bagFull, this.slotsNeeded(ids));
    }
    if (bagFull && !gifts.length)
      return (say as any)(`J'ai des choses pour toi, mais ton sac est plein ! Libère ${bagFull} place${bagFull > 1 ? 's' : ''} dans ton sac et reviens me voir.`);
    if (
      (!myHouse &&
        !this.save.housePlan &&
        !this.count('plan_maison') &&
        this.give('plan_maison') &&
        (gifts.push('le plan de ta maison'), (this.save.housePlan = true), this.persist()),
      gifts.length)
    )
      return (
        this.pushShared(),
        say(
          `Voici pour toi : ${[...new Set(gifts)].join(', ')} ! Tu choisis où tout installer : ouvre ton sac et appuie sur « Utiliser » ou « Poser ». Un aperçu vert veut dire que c'est possible.${bagFull ? ` J'ai encore de la décoration pour toi : libère ${bagFull} place${bagFull > 1 ? 's' : ''} et reviens me voir.` : ''}`,
          undefined,
          'happy',
        ),
        (say as any)(
          "Astuce : avec la touche M (ou l'appli Aménager du téléphone), tu peux ensuite déplacer, tourner ou ranger tout ce que tu as posé, même les bâtiments !",
        )
      );
    const choices = [];
    (this.built('mairie') && !this.built('musee') && !q.museeGiven
      ? choices.push(['Pour le musée', () => this.questMusee(toy)])
      : this.built('musee') && this.built('boutique') && !q.parcelsGiven
        ? choices.push([
            'Nouveaux habitants',
            () => {
              this.bagRoom(['plan_parcelle', 'plan_parcelle', 'plan_parcelle']) && this.give('plan_parcelle') && this.give('plan_parcelle') && this.give('plan_parcelle')
                ? ((q.parcelsGiven = true),
                  this.pushShared(),
                  say("Trois familles veulent s'installer ! Voici trois kits de parcelle : pose-les où tu veux.", undefined, 'happy'))
                : (say as any)('Il te faut 3 places libres dans ton sac.');
            },
          ])
        : this.villagersIn().length >= 3 &&
          !this.built('camping') &&
          !q.campingGiven &&
          choices.push([
            'Le camping',
            () => {
              this.give('plan_camping') &&
                ((q.campingGiven = true),
                this.pushShared(),
                say('Voici le plan du camping : des visiteurs différents viendront selon les saisons.', undefined, 'happy'));
            },
          ]),
      !this.count('plan_maison') &&
        !myHouse &&
        choices.push([
          'Plan de ma maison',
          () => {
            ((this.save.housePlan = false), this.mayorTalk(toy));
          },
        ]),
      choices.push(['Agrandir l’île', () => this.coast26()], ["Projets de l'île", () => this.ui.upgradeList('mairie', toy)]));
    {
      const sh = this.shared,
        others = Object.keys(sh.names ?? {}).filter((id) => id !== this.net.me),
        c = sh.couple;
      c && c.includes(this.net.me)
        ? choices.push([
            'Maison commune',
            () =>
              say(
                "Votre maison commune est active : vous entrez tous les deux chez l'un et chez l'autre, et vos coffres sont partagés. Voulez-vous y mettre fin ?",
                [
                  [
                    'Oui, séparer',
                    () => {
                      ((sh.couple = null), this.pushShared(), (say as any)("C'est noté, chacun retrouve sa maison."));
                    },
                  ],
                  ['Non, on garde', () => say('Parfait ! 💛', undefined, 'love')],
                ],
              ),
          ])
        : others.length &&
          this.built('mairie') &&
          choices.push([
            'Maison commune',
            () =>
              say(
                'Vous voulez vivre ensemble ? Choisis avec qui partager ta maison : vous aurez accès aux deux maisons, aux coffres en commun, et votre maison sera agrandie.',
                [
                  ...others.slice(0, 3).map((id) => [
                    sh.names[id],
                    () => {
                      ((sh.couple = [this.net.me, id]),
                        sh.upgrades.includes('agrandir') || sh.upgrades.push('agrandir'),
                        this.pushShared(),
                        this.sfx.play('fanfare'),
                        say(
                          `C'est fait : ${sh.names[id]} et toi partagez maintenant une maison commune, plus grande, avec un coffre à deux.`,
                          undefined,
                          'love',
                        ));
                    },
                  ]),
                  ['Plus tard', () => (say as any)('Reviens quand vous serez prêts !')],
                ],
              ),
          ]);
    }
    if (!this.built('mairie')) choices.push(['Déplacer ta tente', () => this.moveTent()]);
    else {
      const NAMES = { mairie: 'La mairie', musee: 'Le musée', boutique: 'La boutique', camping: 'Le camping', house: 'Ma maison' },
        list = this.island.buildings
          .filter((b) => NAMES[b.kind] && (b.kind !== 'house' || b.villager || b.owner === this.net.me))
          .map((b) => (b.kind === 'house' && b.villager ? Object.assign(b, {}) : b));
      list.length &&
        choices.push([
          'Déplacer un bâtiment',
          () =>
            say('Quel bâtiment veux-tu déplacer ? Les travaux sont gratuits.', [
              ...list
                .slice(0, 10)
                .map((b) => [
                  b.kind === 'house' && b.villager ? 'Maison de ' + (VILLAGERS.find((v) => v.id === b.villager)?.name ?? 'un habitant') : NAMES[b.kind],
                  () => this.moveBuilding(b.id, b.kind),
                ]),
              ['Rien', () => {}],
            ]),
        ]);
    }
    (choices.push([
      'Acheter un kit',
      () =>
        say('Que veux-tu construire ?', [
          ['Kit de pont (2 500 Poufs)', () => this.buyKit('plan_pont', 2500)],
          ['Kit de rampe (3 000 Poufs)', () => this.buyKit('plan_rampe', 3e3)],
          [
            "Parcelle d'habitant (8 000 Poufs)",
            () => {
              if (!this.shared.quest.parcelsGiven && !(this.built('musee') && this.built('boutique'))) return (say as any)("D'abord, il faut le musée et la boutique !");
              if (this.villagersIn().length + this.count('plan_parcelle') >= VILLAGERS.length)
                return (say as any)('Tous les habitants intéressés ont déjà une parcelle !');
              this.buyKit('plan_parcelle', 8e3);
            },
          ],
          ['Rien', () => {}],
        ]),
    ]),
      this.built('boutique') || choices.push(['Vendre (en attendant la boutique)', () => this.ui.openShop('sell', toy)]),
      0);
    const hb = this.island?.buildings.find((b) => b.kind === 'house' && b.owner === me);
    (hb && choices.push(['Rénover ma maison', () => this.renovateHouse(hb.id, toy)]), (this.festToday40() && choices.push(['La fête !', () => say(this.festGift40()!, undefined, 'happy')])), choices.push(['Qui vient sur la place ?', () => say('Chaque jour, un marchand s\'installe près de la mairie. ' + this.scheduleText40() + '. Et du mercredi au vendredi, une visiteuse passe souvent nous voir !', undefined)]), choices.push(['Au revoir', () => {}]), say(`Bonjour ${this.save.name} ! ${this.questSummary()}`, choices));
  }
  buyKit(id: string, cost: number) { if (this.save.money < cost) return this.ui.toast(`Il te manque ${cost - this.save.money} Poufs.`); if (!this.give(id)) return; this.save.money -= cost; this.sfx.play('coin'); this.ui.refresh(); this.persist(); this.ui.toast(`${itemDef(id).name} rangé dans ton sac.`, true); }
  /** les 4 trouvailles données à Mme Brindille pour faire venir le Prof. Mottie sont exposées au musée
   *  (avant, une fois le musée posé, l'objectif affichait « 0 trouvailles » alors qu'on en avait donné 4) */
  syncQuestMuseum() { const q = this.shared.quest, m = this.shared.museum; let ch = false; for (const id of q?.musee ?? []) if (!m[id]) { m[id] = this.save.name; ch = true; } if (ch) this.pushShared(); return true; }
  questMusee(toy: Toy) {
    const q = this.shared.quest; const want = this.save.inv.filter((s) => itemDef(s.id).museum && !q.musee.includes(s.id));
    if (!want.length) return this.ui.say(STAFF.mairie.name, `Pour convaincre le Prof. Mottie de venir, il me faut 4 trouvailles différentes : poissons, insectes ou fossiles. On en a ${q.musee.length}/4. Prends le filet, la canne et la pelle !`, toy, 'smile');
    // tout ce qui est utile d'un coup (avant : une seule trouvaille par conversation, il fallait reparler 4 fois à Mme Brindille)
    const ids = [...new Set(want.map((x) => x.id))].slice(0, 4 - q.musee.length);
    const done = q.musee.length + ids.length >= 4;
    // le plan doit pouvoir rentrer : une case se libère si une trouvaille donnée était seule dans sa case
    if (done && !ids.some((id) => this.count(id) === 1) && !this.bagRoom(['plan_musee'])) return this.ui.say(STAFF.mairie.name, "Ton sac est plein ! Libère une place pour le plan du musée et reviens me voir.", toy, 'smile');
    for (const id of ids) { q.musee.push(id); this.take(id, 1); }
    this.syncQuestMuseum();
    const names = ids.map((id) => itemDef(id).name); const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' et ' + names[names.length - 1] : names[0];
    if (done) { q.museeGiven = true; this.pushShared(); this.donner('plan_musee'); return this.ui.say(STAFF.mairie.name, `${list} ! Ça fait 4 ! Le Prof. Mottie arrive : voici le plan du musée. Pose-le où tu veux sur l'île !`, toy, 'happy'); }
    this.pushShared(); this.ui.say(STAFF.mairie.name, `Oh, ${list} ! Merci ! Encore ${4 - q.musee.length} et on pourra construire le musée.`, toy, 'happy');
  }
  questBoutique(toy: Toy) {
    const q = this.shared.quest; const b = Math.min(15 - q.bois, this.count('bois')), p = Math.min(10 - q.pierre, this.count('pierre'));
    if (q.bois + b >= 15 && q.pierre + p >= 10 && !this.bagRoom(['plan_boutique']) && !(this.count('bois') === b && b > 0) && !(this.count('pierre') === p && p > 0)) return this.ui.say(STAFF.mairie.name, 'Ton sac est plein ! Libère une place pour le plan de la boutique et reviens me voir.', toy, 'smile');
    if (b > 0) { this.take('bois', b); q.bois += b; } if (p > 0) { this.take('pierre', p); q.pierre += p; }
    if (q.bois >= 15 && q.pierre >= 10) { q.boutiqueGiven = true; this.pushShared(); this.donner('plan_boutique'); return this.ui.say(STAFF.mairie.name, 'Tout y est ! Bastien le castor ouvre sa boutique chez nous. Voici le plan : à toi de choisir l\'endroit !', toy, 'happy'); }
    this.pushShared(); this.ui.say(STAFF.mairie.name, `Pour la boutique, il faut 15 bois (${q.bois}/15) et 10 pierres (${q.pierre}/10). Coupe du bois avec la hache et tape les rochers avec la pelle !`, toy, b || p ? 'happy' : 'smile');
  }
  // ---------- voyages ----------
  traveling = false;
  /** 9.8 (22/12) : ce qu'on vient chercher sur une île de voyage — ses bestioles exclusives, et celles qui manquent au musée */
  tripNews40(t: any) {
    const ex = [...FISH, ...BUGS].filter((c) => c.only === t.id), miss = ex.filter((c) => !this.shared.museum[c.id]);
    if (!ex.length) return '';
    return miss.length ? `À trouver ici et nulle part ailleurs : ${miss.map((c) => c.name).join(', ')}.` : `Tu as déjà donné au musée tout ce qui vit ici : ${ex.map((c) => c.name).join(', ')}.`;
  }
  /** combien de bestioles des îles de voyage manquent encore au musée */
  tripMissing40() { return [...FISH, ...BUGS].filter((c) => c.only && !this.shared.museum[c.id]).length; }
  buyTrip(t) {
    if (!this.traveling) {
      if (this.count('ticket')) {
        this.take('ticket', 1);
        this.travel(t);
        return;
      }
      if (this.save.money < 800) return this.refuse('Il te manque des Poufs pour le billet (800 Poufs).');
      ((this.save.money -= 800), this.ui.refresh(), this.persist(), this.travel(t));
    }
  }
  travel(t) {
    this.traveling ||
      ((this.traveling = true),
      this.ui.fade(
        () => {
          ((this.traveling = false),
            this.interior &&
              (this.scene.remove(this.interior.group),
              freeGpu(this.interior.group),
              this.intNpc && this.scene.remove(this.intNpc.root),
              this.intNpc2 && this.scene.remove(this.intNpc2.root),
              (this.intNpc = null),
              (this.intNpc2 = null),
              (this.carry = null),
              (this.deco = false),
              (this.interior = null),
              (this.interiorBld = null),
              (this.world.visible = true),
              document.body.classList.remove('inside21'),
              ((this.scene.fog as any).far = 120)),
            this.cancelPlacing(),
            this.fishing && this.reel(),
            // on ne part pas assis·e ni en train de nager ou de passer une porte
            this.seat && this.standUp(),
            (this.exitHold = 0),
            (this.pushDoor29 = 0),
            (this.doorLock = null),
            this.swimming && this.setSwim(false),
            this.loadWorld(t));
          let p;
          if (t) {
            const a = SPOTS.arrive ?? SPOTS.start,
              q = this.island.at(a.i, a.j);
            p = this.island.standNear(q.x, q.z);
          } else ((p = this.island.buildings.find((b) => b.kind === 'aeroport').door.clone()), (p.z += 0.8));
          ((p.y = this.island.canStand(p.x, p.z, p.y, false).y),
            this.pos.copy(p),
            this.player.root.position.copy(p),
            (this.facing = 0),
            this.player.setTool(this.toolKey()),
            this.camera.position.set(p.x, p.y + 9, p.z + 8),
            t || this.rentrerAuSol(),
            this.ui.toast(t ? `Bienvenue sur ${t.name} ! ${t.desc} ${this.tripNews40(t)}` : 'De retour sur notre île !', true),
            this.persist(),
            this.ui.refresh());
        },
        t ? `En route vers ${t.name}…` : 'Retour à la maison…',
        true,
      ));
  }
  // ---------- économie ----------
  // ---------- 9.6 (22/12) : des prix qui varient un peu chaque jour, et un « article du jour » mieux payé ----------
  /** multiplicateur du jour pour une famille d'objets (poissons, insectes, fruits, plats…), entre 0,85 et 1,2, le même pour les deux joueuses */
  dayMult40(kind: string) { if (kind === 'furniture' || kind === 'plan') return 1; const h = hashStr(today() + ':' + kind) % 1000; return Math.round((0.85 + (h / 1000) * 0.35) * 100) / 100; }
  /** article du jour : une bestiole ou un produit payé 1,5 fois */
  featured40(): string { const pool = [...FISH, ...BUGS].filter((c) => !c.only).map((c) => c.id).concat(['pomme', 'poire', 'cerise', 'coco', 'citron', 'fraise', 'tomate', 'melon']); return pool[hashStr('vedette:' + today()) % pool.length]; }
  sellPrice40(id: string) { const d = itemDef(id); return Math.max(1, Math.round(d.price * (d.kind === 'furniture' ? 0.25 : 1) * this.dayMult40(d.kind) * (id === this.featured40() ? 1.5 : 1))); }
  /** une phrase pour Bastien : la famille la mieux payée aujourd'hui et l'article du jour */
  marketNews40() {
    const K: Record<string, string> = { fish: 'les poissons', bug: 'les insectes', fruit: 'les fruits', food: 'les plats et légumes', fossil: 'les fossiles', material: 'les matériaux', shell: 'les coquillages' };
    const best = Object.keys(K).sort((a, b) => this.dayMult40(b) - this.dayMult40(a))[0], pct = Math.round((this.dayMult40(best) - 1) * 100);
    return `Aujourd'hui, ${K[best]} se vendent bien${pct > 0 ? ` (+${pct} %)` : ''}, et je paie très cher : ${itemDef(this.featured40()).name}.`;
  }
  sell(i: number, all = false) {
    const s = this.save.inv[i]; if (!s) return; const def = itemDef(s.id); if (def.kind === 'plan') { this.ui.toast('Garde ce plan pour construire, il ne se vend pas.'); return; } const n = all ? s.n : 1;
    this.save.money += this.sellPrice40(s.id) * n; s.n -= n; if (s.n <= 0) this.save.inv.splice(i, 1);
    this.sfx.play('coin'); this.ui.refresh(); this.persist();
  }
  buyItem(id: string) { const p = itemDef(id).price; if (this.save.money < p) return this.ui.toast(`Il te manque ${p - this.save.money} Poufs.`); if (!this.give(id)) return; this.save.money -= p; this.sfx.play('coin'); this.ui.refresh(); this.persist(); this.ui.toast(`${itemDef(id).name} est dans ton sac ! Pose-le chez toi.`, true); }
  buyOutfit(id: string, price: number) { if (this.save.money < price) return this.ui.toast(`Il te manque ${price - this.save.money} Poufs.`); this.save.money -= price; (this.save.outfits ??= []).push(id); this.sfx.play('coin'); this.ui.refresh(); this.persist(); this.ui.toast('Nouvelle tenue ! Enfile-la depuis la Garde-robe.', true); }
  setLook(look: Look) { this.save.look = look; const p = this.player.root.position.clone(); this.player.root.removeFromParent(); this.player = new Toy({ ...look, wetsuit: !!(this.save as any).suitOn }); this.player.root.position.copy(p); this.scene.add(this.player.root); this.player.setTool(this.interior ? "none" : this.toolKey()); this.player.act('wave'); this.player.setMood('happy', 1.5); this.persist(); }
  // Reconstruit le musée autour du joueur pour que le don apparaisse tout de suite
  // (avant, il fallait ressortir et revenir pour voir le nouvel objet exposé).
  refreshMuseum() {
    const old = this.interior;
    if (!old || old.kind !== 'musee' || this.where !== 'home') return;
    const I = museumInterior(this.shared.museum);
    woodify(I.group);
    I.group.position.copy(INT_ORIGIN);
    this.scene.remove(old.group);
    this.scene.add(I.group);
    freeGpu(old.group);
    this.interior = I;
  }
  /** 9.4 (22/12) : un don au musée qui fait plaisir — un petit mot sur la trouvaille, où on en est, et un merci aux paliers */
  donateLine40(id: string, def: any): string {
    const got = MUSEUM_IDS.filter((x) => this.shared.museum[x]).length, all = MUSEUM_IDS.length;
    const c = [...FISH, ...BUGS].find((x) => x.id === id);
    const WHERE: Record<string, string> = { mer: 'en mer', etang: 'dans les étangs', riviere: 'dans la rivière', air: 'en plein vol', fleur: 'sur les fleurs', eau: 'au bord de l\u2019eau', arbre: 'sur les troncs', sol: 'dans l\u2019herbe', plage: 'sur la plage', rocher: 'sous les rochers', souche: 'sur les vieilles souches' };
    const SE: Record<string, string> = { printemps: 'au printemps', ete: 'en été', automne: 'en automne', hiver: 'en hiver' };
    let fact = '';
    if (c) { const se = c.seasons.length >= 4 ? 'toute l\u2019année' : c.seasons.map((x) => SE[x]).join(' et '); fact = `On le trouve ${WHERE[c.where] ?? 'sur l\u2019île'}, ${se}${c.night ? ', la nuit' : c.hours ? `, entre ${c.hours[0]} h et ${c.hours[1]} h` : ''}${c.rare && c.rare < 0.3 ? ' — et il se montre rarement !' : '.'}`; }
    else if (def.kind === 'fossil') fact = 'Il a dormi sous la terre pendant des millions d\u2019années.';
    let line = `Oh ! ${def.name} ! Merveilleux, je l'expose tout de suite. ${fact} Le musée a maintenant ${got} trouvaille${got > 1 ? 's' : ''} sur ${all}.`;
    // paliers : tous les 10 dons, un billet d'avion pour aller chercher d'autres trésors ; une collection complète, trois
    const doneFish = FISH.every((x) => this.shared.museum[x.id]), doneBug = BUGS.every((x) => this.shared.museum[x.id]), doneFos = ITEMS.filter((x) => x.kind === 'fossil').every((x) => this.shared.museum[x.id]);
    const full = c ? (FISH.includes(c) ? doneFish && 'tous les poissons' : doneBug && 'tous les insectes') : def.kind === 'fossil' && doneFos && 'tous les fossiles';
    if (full) { this.donner('ticket', 3); this.sfx.play('fanfare'); line += ` Tu as trouvé ${full} ! Tiens, trois billets d'avion pour te remercier.`; }
    else if (got % 10 === 0) { this.donner('ticket', 1); line += ` ${got} trouvailles, quel beau palier ! Tiens, un billet d'avion pour aller en chercher d'autres.`; }
    this.player.act('jump'); this.player.setMood?.('happy' as any, 2.5);
    return line;
  }
  donate(i: number): string {
    const s = this.save.inv[i]; if (!s) return ''; const def = itemDef(s.id);
    if (!def.museum) return 'Ça, ça ne va pas au musée.';
    if (this.shared.museum[s.id]) return `Nous avons déjà ${def.name}, merci !`;
    this.shared.museum[s.id] = this.save.name; this.pushShared();
    s.n -= 1; if (s.n <= 0) this.save.inv.splice(i, 1); this.ui.refresh(); this.persist(); this.sfx.play('fanfare');
    this.refreshMuseum();
    return this.donateLine40(s.id, def);
  }
  buy(id) {
    const u = UPGRADES.find((x) => x.id === id);
    return u
      ? (u.where === 'mairie' ? this.shared.upgrades.includes(id) : this.save.upgrades.includes(id))
        ? "Tu l'as déjà !"
        : u.needs && !u.needs.every((n) => this.shared.upgrades.includes(n) || this.save.upgrades.includes(n))
          ? id === 'pieces20'
            ? 'Commence par agrandir la maison.'
            : 'Il faut d’abord le permis de chemins.'
          : this.save.money < u.cost
            ? `Il te manque ${u.cost - this.save.money} Poufs.`
            : ((this.save.money -= u.cost),
              u.where === 'mairie' ? (this.shared.upgrades.push(id), this.pushShared()) : this.save.upgrades.push(id),
              id === 'sac30' && (this.save.bag = 30),
              this.sfx.play('fanfare'),
              this.ui.refresh(),
              this.persist(),
              `Et voilà : ${u.name} ! ${u.desc}`)
      : '';
  }
  has(up: string) { return this.save.upgrades.includes(up) || this.shared.upgrades.includes(up); }
  useItem(i) {
    const s = this.save.inv[i];
    if (!s) return;
    const def = itemDef(s.id);
    if (s.id.startsWith('friandise_')) {
      return this.ui.toast('Les animaux ne passeront plus te voir.');
      if (this.where !== 'home' || this.interior) return this.ui.toast('La friandise se pose dehors, sur ton île.');
      const a = ANIMALS.find((x) => x.lure === s.id);
      if (!a) return;
      if ((this.shared.animals ?? []).includes(a.id)) return this.ui.toast(`${a.name} vit déjà sur l'île !`);
      const { i: ci, j: cj } = this.frontCell(1.2);
      return !inside(ci, cj) || cell[idx(ci, cj)] !== 'grass' || this.island.occ[idx(ci, cj)]
        ? this.ui.toast("Pose la gamelle sur de l'herbe libre, devant toi.")
        : (this.take(s.id, 1),
          this.ui.closeAll(),
          this.doEdit('lure:' + ci + ',' + cj, { a: a.id, t: Date.now(), col: def.color ?? 15777856 }),
          this.sfx.play('pop'),
          this.ui.say(
            'Friandise',
            `Tu poses ${def.name} dans une petite gamelle… Une bonne odeur se répand. Reviens d'ici quelques minutes : quelqu'un pourrait bien venir goûter !`,
            null,
            'happy',
          ));
    }
    if (def.kind === 'plan') {
      if (this.where !== 'home' || this.interior) return this.ui.toast('Les plans se posent dehors, sur ton île.');
      if (s.id === 'plan_pont' || s.id === 'plan_rampe') return this.startPlan35(s.id); // lot 35 : aperçu avant de construire
      const bkind =
        s.id === 'plan_maison'
          ? 'house'
          : s.id === 'plan_mairie'
            ? 'mairie'
            : s.id === 'plan_musee'
              ? 'musee'
              : s.id === 'plan_boutique'
                ? 'boutique'
                : s.id === 'plan_camping'
                  ? 'camping'
                  : 'parcel';
      (this.ui.closeAll(),
        (this.placing = { kind: 'build', bkind: bkind, item: s.id }),
        this.ui.setHint("Choisis l'emplacement : aperçu vert = possible · Espace pour construire · Échap pour annuler"),
        this.ui.refresh());
      return;
    }
    if (def.kind === 'furniture') {
      const od = objDef(s.id);
      if (!this.interior) {
        if (this.where !== 'home') return this.ui.toast('Ici, on ne décore pas : c\'est chez quelqu\'un d\'autre.');
        if (od && !od.outdoor) return this.ui.toast("Ce meuble se pose à l'intérieur de ta maison.");
        (this.ui.closeAll(),
          (this.deco = true),
          (this.carry = { type: 'new', id: 'o' + Date.now().toString(36), k: s.id, r: 0, item: s.id }),
          this.ui.setHint('Espace : poser · R : tourner · H : quadrillage · Échap : annuler'));
        return;
      }
      const b = this.interiorBld;
      if (!b || b.kind !== 'house' || b.villager) return this.ui.toast('Les meubles se posent dans ta maison.');
      if (this.where === 'home') {   // 21/12 nuit : aperçu avant de poser, comme dehors (avant : posé d'un coup devant soi)
        this.ui.closeAll(); this.deco = true;
        this.carry = { type: 'new', id: 'f' + Date.now().toString(36), k: s.id, r: (((Math.round(this.facing / (Math.PI / 2)) + 2) % 4) + 4) % 4, item: s.id };
        this.ghostKey = ''; this.sfx.play('lift'); this.ui.refresh();
        return;
      }
      const f = this.front(1.1).sub(INT_ORIGIN),
        x = this.cellSnap(f.x, this.interior.w),
        z = this.cellSnap(f.z, this.interior.d),
        I = this.interior;
      if (Math.abs(x) > I.w / 2 - 0.5 || z < -I.d / 2 + 0.4 || z > I.d / 2 - 1) return this.ui.toast('Un peu plus vers le centre de la pièce.');
      const r = Math.round(this.facing / (Math.PI / 2)) * (Math.PI / 2) + Math.PI,
        list = [...(this.edits['int:' + b.id] ?? []), { id: s.id, x: x, z: z, r: r }];
      (this.take(s.id, 1), this.net.edit('int:' + b.id, list), this.sfx.play('pop'), this.ui.closeAll());
      return;
    }
    if (def.plant) {
      if (this.interior) return this.ui.toast('Ça se plante dehors !');
      const { i: ci, j: cj } = this.frontCell(1);
      if (!inside(ci, cj)) return;
      const k = idx(ci, cj),
        needSand = def.plant === 'palm';
      {
        let nearB = false;
        for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) this.island.occ[idx(ci + a, cj + b)] === 3 && (nearB = true);
        if (nearB && (def.plant === 'tree' || def.plant === 'palm' || def.plant === 'bush')) {
          this.refuse("Trop près d'un bâtiment : l'arbre n'aurait pas la place de pousser.");
          return;
        }
      }
      if (
        this.island.occ[k] ||
        cell[k] !== (needSand ? 'sand' : 'grass') ||
        this.island.things.has('plant:' + ci + ',' + cj) ||
        this.island.things.has('flower:' + ci + ',' + cj)
      ) {
        this.ui.toast(needSand ? 'La noix de coco se plante sur le sable.' : "Ça se plante sur un coin d'herbe libre.");
        return;
      }
      const v =
        def.plant === 'veg'
          ? { kind: 'veg', t: Date.now(), veg: s.id.replace('graine_', '') }
          : def.plant === 'tree'
            ? { kind: 'tree', t: Date.now(), fruit: s.id }
            : def.plant === 'palm'
              ? { kind: 'palm', t: Date.now() }
              : def.plant === 'bamboo'
                ? { kind: 'bamboo', t: Date.now() }
                : def.plant === 'bush'
                  ? { kind: 'bush', t: Date.now() }
                  : { kind: 'flower', t: Date.now(), item: s.id };
      (this.doEdit('plant:' + ci + ',' + cj, v),
        this.take(s.id, 1),
        this.player.act('dig'),
        this.sfx.play('dig'),
        this.ui.toast(
          def.plant === 'bush'
            ? 'Buisson planté 🌳'
            : def.plant === 'veg'
              ? 'Graines semées 🌱 (récolte dans 20 min, plus vite si tu arroses)'
              : def.plant === 'flower'
                ? "Fleur plantée 🌱 (elle fleurit en 10 min, plus vite si tu l'arroses)"
                : 'Tu as planté une pousse 🌱 (elle grandit en 10 min)',
        ),
        this.ui.closeAll());
      return;
    }
    if (def.id === 'cadeau') {
      this.take('cadeau', 1);
      const L = [
          'pepite',
          'etoile',
          'conque',
          'm_ours',
          'm_radio',
          'm_plante',
          'or',
          'fer',
          'o_lampadaire',
          'f_lamp_table',
          'f_cactus_medium_A',
          'graine_violette',
          'o_buisson_fleuri',
        ].filter((x) => {
          try {
            return !!itemDef(x);
          } catch {
            return false;
          }
        }),
        it = L[Math.floor(Math.random() * L.length)];
      (this.donner(it), this.ui.closeAll(), this.showOff(it, `Le cadeau contenait : ${itemDef(it).name} !`));
      return;
    }
    if (def.kind === 'food') {
      this.take(def.id, 1); this.player.setMood('happy', 2); this.sfx.play('pop');
      const k = this.dishBuff40(def.id);
      if (k) { (this.save as any).buff40 = { k, until: Date.now() + 8 * 60 * 1000, name: def.name }; this.persist(); this.ui.toast(`Miam ! ${def.name}. ${BUFF40[k]} pendant 8 minutes.`); }
      else this.ui.toast(`Miam ! ${def.name}`);
      return;
    }
    this.ui.toast('Celui-là se vend à la boutique, ou se confie au musée.');
  }
  rampRebuild = false;
  /** reconstruit l'île principale (après l'ajout / le retrait d'une rampe) en gardant le joueur à sa place */
  rebuildHome() { const p = this.pos.clone(); this.loadWorld(null); const q = this.island.standNear(p.x, p.z); this.pos.copy(q); this.player.root.position.copy(q); this.rampRebuild = false; }
  placeRamp(slot: number) {
    const d = this.dir(); const p = this.pos; const o = worldToUV(p.x, p.z); const du = d.x, dv = -d.z;
    const h0 = naturalH(o.u, o.v); let te = -1, sign = 0;
    for (let t = 0.3; t <= 5; t += 0.1) { const h = naturalH(o.u + du * t, o.v + dv * t); if (Math.abs(h - h0) > 0.7) { te = t; sign = Math.sign(h - h0); break; } }
    if (te < 0) return this.ui.toast('Approche-toi tout près d’une falaise, puis sors le kit de rampe.');
    // fin de la pente de la falaise : là où le sol redevient plat (le haut de la rampe doit être sur du plat, sinon on reste bloqué)
    let tf = te; { let prev = naturalH(o.u + du * te, o.v + dv * te); for (let t = te + 0.1; t <= te + 5; t += 0.1) { const h = naturalH(o.u + du * t, o.v + dv * t); if (Math.abs(h - prev) < 0.004) { tf = t; break; } prev = h; tf = t; } }
    let ts = te; { let prev = naturalH(o.u + du * te, o.v + dv * te); for (let t = te - 0.1; t >= te - 5; t -= 0.1) { const h = naturalH(o.u + du * t, o.v + dv * t); if (Math.abs(h - prev) < 0.004) { ts = t; break; } prev = h; ts = t; } }
    const lowT = sign > 0 ? ts - 0.8 : tf + 0.8, highT = sign > 0 ? tf + 0.55 : ts - 0.55;
    const a = { u: o.u + du * lowT, v: o.v + dv * lowT }, b = { u: o.u + du * highT, v: o.v + dv * highT };
    const ha = naturalH(a.u, a.v), hb = naturalH(b.u, b.v);
    if (hb - ha < 1.1 || hb - ha > 1.95) return this.ui.toast('Une rampe ne monte que d\'un étage : choisis une falaise plus basse.');
    for (const q of [a, b]) { const c = { i: Math.floor(q.u), j: Math.floor(q.v) }; if (!inside(c.i, c.j) || isWater(idx(c.i, c.j)) || cell[idx(c.i, c.j)] === 'sand') return this.ui.toast('Il faut de l\'herbe en bas et en haut de la rampe.'); }
    const cur = this.edits['ramps'] ?? { add: [], off: [] };
    const r = { u0: +a.u.toFixed(2), v0: +a.v.toFixed(2), u1: +b.u.toFixed(2), v1: +b.v.toFixed(2), w: 1.8, h0: 0, h1: 0, id: 'u' + Date.now().toString(36) };
    this.take(this.save.inv[slot].id, 1); this.ui.closeAll(); this.sfx.play('fanfare'); this.player.act('raise');
    this.net.edit('ramps', { add: [...(cur.add ?? []), r], off: cur.off ?? [] }); this.ui.toast('Nouvelle rampe, ça grimpe !', true);
  }
  /** retirer la rampe sous / devant le joueur (on récupère le kit) */
  removeRampHere() {
    const o = worldToUV(this.pos.x, this.pos.z); let best: any = null, bd = 3.5;
    for (const r of getRamps()) { const mu = (r.u0 + r.u1) / 2, mv = (r.v0 + r.v1) / 2; const dd = Math.hypot(o.u - mu, o.v - mv); if (dd < bd) { bd = dd; best = r; } }
    if (!best) return false;
    this.ui.say('Rampe', 'Retirer cette rampe ? Tu récupères le kit pour la reposer ailleurs.', null, 'smile', [['Oui, la retirer', () => { if (!this.give('plan_rampe')) return; const cur = this.edits['ramps'] ?? { add: [], off: [] }; const add = (cur.add ?? []).filter((x: any) => x.id !== best.id); const off = best.id.startsWith('d') ? [...(cur.off ?? []), best.id] : (cur.off ?? []); this.net.edit('ramps', { add, off }); }], ['Non', () => {}]]);
    return true;
  }
  placeBridge(slot: number) {
    const d = this.dir(); const p = this.pos; let start: THREE.Vector3 | null = null;
    for (let dist = 0.4; dist <= 9; dist += 0.2) {
      const x = p.x + d.x * dist, z = p.z + d.z * dist; const w = waterAt(x, z);
      if (w && w.kind === 'mer') break;
      if (w && !start) start = new THREE.Vector3(p.x + d.x * Math.max(0, dist - 0.7), 0, p.z + d.z * Math.max(0, dist - 0.7));
      if (!w && start) { const e = new THREE.Vector3(x + d.x * 0.7, 0, z + d.z * 0.7); if (Math.abs(heightAt(e.x, e.z) - heightAt(start.x, start.z)) > 0.5) break; const s = this.save.inv[slot]; this.take(s.id, 1); this.net.edit('bridge:' + Date.now().toString(36), { x0: +start.x.toFixed(2), z0: +start.z.toFixed(2), x1: +e.x.toFixed(2), z1: +e.z.toFixed(2) }); this.sfx.play('fanfare'); this.ui.closeAll(); this.ui.toast('Le pont est prêt, tu peux traverser !', true); return; }
    }
    this.ui.toast('Mets-toi au bord d\'une rivière, face à l\'autre rive, puis sors le kit de pont.');
  }
  // ---------- placements ----------
  /** choisir (ou changer) l'emplacement de la tente de Mme Brindille */
  /** VERSION TEST : l'île « terminée » (tous les bâtiments, musée rempli, habitants, animaux, argent) pour tout voir et tout tester */
  setupTestWorld() {
    const I = this.island,
      ed = (k, v) => {
        if (k.startsWith('lure:')) return;
        (k.startsWith('obj:') && v && (I as any).canPlaceObj(v.k, v.i, v.j, v.r ?? 0)) || this.net.edit(k, v);
      },
      taken = [],
      spot = (w, h, near) => {
        for (let r = 0; r < 40; r++)
          for (let a = 0; a < Math.max(1, r * 8); a++) {
            const ang = (a / Math.max(1, r * 8)) * Math.PI * 2,
              i0 = Math.round(near.i + Math.cos(ang) * r) - (w >> 1),
              j0 = Math.round(near.j + Math.sin(ang) * r) - (h >> 1);
            if (!I.canBuild(i0, j0, w, h) && !taken.some((t) => i0 < t.i + t.w && i0 + w > t.i && j0 < t.j + t.h && j0 + h > t.j))
              return (taken.push({ i: i0, j: j0, w: w, h: h }), { i: i0, j: j0 });
          }
        for (let r = 0; r < 45; r++)
          for (let a = 0; a < Math.max(1, r * 8); a++) {
            const ang = (a / Math.max(1, r * 8)) * Math.PI * 2,
              i0 = Math.round(near.i + Math.cos(ang) * r) - (w >> 1),
              j0 = Math.round(near.j + Math.sin(ang) * r) - (h >> 1);
            if (
              I.terrainOk(i0, j0, w, h, false) &&
              !I.buildings.some((b) => i0 < b.i + b.w + 1 && i0 + w > b.i - 1 && j0 < b.j + b.h + 2 && j0 + h > b.j - 1) &&
              !taken.some((t) => i0 < t.i + t.w && i0 + w > t.i && j0 < t.j + t.h && j0 + h > t.j)
            )
              return (taken.push({ i: i0, j: j0, w: w, h: h }), I.clearSolids(i0, j0, w, h), { i: i0, j: j0 });
          }
        return null;
      },
      st = SPOTS.start,
      put = (id, kind, extra = {}, near = st) => {
        const [w, h] = BSIZE[kind === 'parcel' ? 'house' : kind],
          sp = spot(w + 2, h + 2, near);
        return (sp && ed('bld:' + id, { kind: kind, i: sp.i + 1, j: sp.j + 1, ...extra }), sp ? { i: sp.i + 1, j: sp.j + 1 } : null);
      };
    put('mairie', 'mairie', {}, { i: st.i, j: st.j + 8 });
    const mus = put('musee', 'musee', {}, { i: st.i - 14, j: st.j + 6 });
    put('boutique', 'boutique', {}, { i: st.i + 14, j: st.j + 6 });
    const camp = put('camping', 'camping', {}, { i: st.i + 20, j: st.j - 4 });
    (ed('camping:lvl', 2),
      I.buildCampArea(),
      (I.layout26 = false),
      camp &&
        ['jaune', 'bleue', 'verte'].forEach((c, n) => {
          for (const [di, dj] of [
            [-1 + n * 3, 5],
            [-4 + n * 4, 7],
            [-4 + n * 4, 8],
            [7, n * 3],
            [-5, n * 3],
            [-6, n * 3],
            [6, n * 3],
            ...Array.from({ length: 225 }, (_, j) => [(j % 15) - 5, Math.floor(j / 15) - 5]).sort(
              ([i, t], [a, t_]) => Math.hypot(i - 1, t - 5) - Math.hypot(a - 1, t_ - 5),
            ),
          ]) {
            const i = camp.i + di,
              j = camp.j + dj;
            if (!(I as any).canPlaceObj('g_tente_' + c, i, j, 0)) {
              ed('obj:test_tente' + n, { k: 'g_tente_' + c, i: i, j: j, r: 0 });
              break;
            }
          }
        }),
      (I.layout26 = false),
      I.buildCampArea(),
      put(
        'house_' + this.net.me.replace(/[^a-zA-Z0-9]/g, '').slice(0, 24),
        'house',
        { owner: this.net.me, ownerName: this.save.name, color: 3 },
        { i: st.i - 8, j: st.j - 8 },
      ),
      VILLAGERS.slice(0, 6).forEach((vl, k) => put('house_v_' + vl.id, 'house', { villager: vl.id, color: k + 2 }, { i: st.i - 20 + k * 8, j: st.j - 16 })));
    const nearB = (i0, j0, w, h) => I.buildings.some((b) => i0 < b.i + b.w + 2 && i0 + w > b.i - 2 && j0 < b.j + b.h + 3 && j0 + h > b.j - 2),
      bTaken = taken.slice();
    let plz = null;
    if (mus) {
      const c0 = { i: mus.i + 3, j: mus.j + 10 };
      e: for (let r = 0; r < 40; r++)
        for (let a = 0; a < Math.max(1, r * 8); a++) {
          const ang = (a / Math.max(1, r * 8)) * Math.PI * 2,
            i = Math.round(c0.i + Math.cos(ang) * r),
            j = Math.round(c0.j + Math.sin(ang) * r);
          if (
            I.terrainOk(i - 4, j - 4, 9, 9, false) &&
            !nearB(i - 5, j - 5, 11, 11) &&
            !taken.some((i_) => i - 5 < i_.i + i_.w && i + 5 > i_.i && j - 5 < i_.j + i_.h && j + 5 > i_.j)
          ) {
            ((plz = { i: i, j: j }), taken.push({ i: i - 5, j: j - 5, w: 11, h: 11 }));
            break e;
          }
        }
    }
    if (mus && plz) {
      const ci = plz.i,
        cj = plz.j;
      (I.clearSolids(ci - 5, cj - 5, 11, 11), I.clearSolids(ci + 4, cj - 4, 9, 8));
      const free = (a, b) => !bTaken.some((d) => a >= d.i && a < d.i + d.w && b >= d.j && b < d.j + d.h);
      for (let a = -4; a <= 4; a++)
        for (let b = -4; b <= 4; b++) {
          const a_ = Math.hypot(a, b);
          a_ <= 4.2 && free(ci + a, cj + b) && ed('path:' + (ci + a) + ',' + (cj + b), a_ <= 2.2 ? 'pierre_taillee' : 'paves_ocre');
        }
      (ed('obj:test_cerf', { k: 'o_statue_cerf', i: ci - 1, j: cj - 1, r: 0 }),
        ed('obj:test_banc1', { k: 'g_banc_fer_noir', i: ci - 1, j: cj + 3, r: 0 }),
        ed('obj:test_banc2', { k: 'o_banc_parc', i: ci - 4, j: cj - 1, r: 3 }),
        ed('obj:test_banc3', { k: 'o_banc_parc', i: ci + 3, j: cj - 1, r: 1 }));
      for (const [k, n] of [
        [-3, -3],
        [3, -3],
        [-3, 3],
        [3, 3],
      ])
        ed('obj:test_lamp' + k + n, { k: 'g_lampadaire_noir', i: ci + k, j: cj + n, r: 0 });
      const show = [
        'g_fontaine_etages',
        'g_lanterne_pierre',
        'g_lanterne_mousse',
        'g_parterre_rouge',
        'g_parterre_bleu',
        'g_parterre_rose',
        'g_nain_rouge',
        'g_nain_bleu',
        'g_flamant_rose',
        'g_brouette',
        'g_arche_pierre',
        'g_haie',
        'g_pique_nique_nature',
        'g_feu_de_camp',
        'g_tente_jaune',
        'g_barbecue_rouge',
      ];
      show.forEach((a, b) => {
        const ang = (b / show.length) * Math.PI * 2,
          i = Math.round(ci + Math.cos(ang) * 9),
          j = Math.round(cj + Math.sin(ang) * 9);
        free(i, j) && ed('obj:test_show' + b, { k: a, i: i, j: j, r: 0 });
      });
      for (const [a, b] of [
        [-6, -1],
        [6, -1],
        [-4, -3],
        [4, -3],
        [-4, 3],
        [4, 3],
        [0, 6],
        [-2, 5],
        [2, 5],
      ])
        free(ci + a, cj + b) && ed('obj:test_bush' + a + b, { k: 'o_buisson', i: ci + a, j: cj + b, r: 0 });
      for (const [r, a] of [
        [-5, 2],
        [-5, -2],
        [5, 2],
        [5, -2],
        [-3, 5],
        [3, 5],
        [-1, 6],
        [1, 6],
      ])
        ed('plant:' + (ci + r) + ',' + (cj + a), {
          kind: 'flower',
          t: Date.now() - 864e5,
          item: ['fl_lys_blanche', 'fl_tulipe_blanche', 'fl_rose_blanche', 'fl_anemone_blanche'][(r + a + 8) % 4],
        });
      let bi = ci + 9,
        bj = cj - 2;
      e: for (let k = 0; k < 30; k++)
        for (let n = 0; n < Math.max(1, k * 8); n++) {
          const y = (n / Math.max(1, k * 8)) * Math.PI * 2,
            x = Math.round(ci + 9 + Math.cos(y) * k),
            j = Math.round(cj + Math.sin(y) * k);
          if (
            I.terrainOk(x - 2, j - 3, 11, 9, false) &&
            !nearB(x - 2, j - 3, 11, 9) &&
            !taken.some((t) => x - 2 < t.i + t.w && x + 9 > t.i && j - 3 < t.j + t.h && j + 6 > t.j)
          ) {
            ((bi = x), (bj = j), taken.push({ i: x - 2, j: j - 3, w: 11, h: 9 }), I.clearSolids(x - 2, j - 3, 11, 9));
            break e;
          }
        }
      (['o_ruche_bois', 'o_ruche_bleue', 'o_ruche_noyer', 'o_ruche_jaune'].forEach((a, b) =>
        ed('obj:test_ruche' + b, { k: a, i: bi + (b % 2) * 2, j: bj + Math.floor(b / 2) * 2, r: 0 }),
      ),
        ed('obj:test_etal', { k: 'o_etal_miel', i: bi + 5, j: bj, r: 0 }),
        ed('obj:test_tonneau', { k: 'o_tonneau', i: bi + 5, j: bj + 2, r: 0 }),
        ed('obj:test_pot', { k: 'o_pots_miel', i: bi + 6, j: bj + 2, r: 0 }));
      for (let b = -1; b <= 7; b++)
        for (const v of [-2, 5])
          ed('plant:' + (bi + b) + ',' + (bj + v), {
            kind: 'flower',
            t: Date.now() - 864e5,
            item: 'fl_' + ['tulipe', 'cosmos', 'pensee', 'jacinthe'][(b + 8) % 4] + '_' + ['rouge', 'jaune', 'blanche'][(b + v + 9) % 3],
          });
    }
    {
      let farm = null,
        score = Infinity;
      for (let x = 3; x < W - 9; x++)
        for (let y = 3; y < H - 7; y++) {
          let dist = Math.hypot(x - st.i, y - st.j);
          if (dist >= score || I.canBuild(x, y, 6, 4)) continue;
          let free = true;
          for (let k = 0; k < 6; k++)
            for (let j = 0; j < 4; j++) {
              let id = idx(x + k, y + j),
                i = toWorld(x + k, y + j);
              if (
                I.occ[id] ||
                cell[id] !== 'grass' ||
                !I.canStand(i.x, i.z, heightAt(i.x, i.z), false).ok ||
                I.things.has('plant:' + (x + k) + ',' + (y + j)) ||
                I.things.has('path:' + (x + k) + ',' + (y + j))
              )
                free = false;
            }
          if (free) {
            farm = { x, y };
            score = dist;
          }
        }
      if (farm) {
        this.farm22 = farm;
        ['carotte', 'tomate', 'chou', 'citrouille', 'canne', 'mais'].forEach((veg, k) => {
          for (let j of [1, 2]) ed('plant:' + (farm.x + k) + ',' + (farm.y + j), { kind: 'veg', veg, t: Date.now() - 86400000 });
        });
      }
    }
    for (const c of [...FISH, ...BUGS]) this.shared.museum[c.id] = this.save.name;
    for (const it of ITEMS) it.museum && it.kind !== 'fish' && it.kind !== 'bug' && (this.shared.museum[it.id] = this.save.name);
    this.shared.animals = ANIMALS.filter((a) => !a.lure).map((a) => a.id);
    this.shared.animals = [];
    // île TEST : toute l'histoire est déjà faite, Mme Brindille ne redonne plus les plans de départ ni les parcelles
    Object.assign(this.shared.quest, { mairieGiven: true, boutiqueGiven: true, decoGiven: true, museeGiven: true, parcelsGiven: true, campingGiven: true });
    (this.pushShared(), (this.save.money = 999999), (this.save.housePlan = true), (this.save.upgrades = UPGRADES.map((ci) => ci.id)), (this.save.bag = 40));
    for (const a of [
      'sardine',
      'sardine',
      'sardine',
      'sardine',
      'plan_rampe',
      'plan_pont',
      'plan_parcelle',
      'pomme',
      'thon',
      'carotte',
      'buisson',
      'graine_carotte',
      'citron',
      'o_roue22',
      'ticket',
      'lait',
    ])
      this.give(a);
    (this.persist(), this.spawnAnimals(), this.syncMayorOutside(), this.ui.toast('Version test : île terminée, musée rempli, 999 999 Poufs.', true));
  }
  mayorOut: NPC | null = null;
  guide: THREE.Group | null = null;
  /** flèche jaune qui sautille au-dessus de Mme Brindille tant qu'on n'a pas récupéré le plan de sa maison */
  updateGuide(dt: number) {
    let at: THREE.Vector3 | null = null;
    if (this.where === 'home' && !this.interior && this.save && ((!this.save.housePlan && !this.count('plan_maison') && !this.island.buildings.some((b) => b.kind === 'house' && b.owner === this.net.me)) || this.goal38()?.talk)) {
      if (this.mayorOut) at = this.mayorOut.toy.root.position.clone().add(new THREE.Vector3(0, 2.1, 0));
      else { const t = this.island.buildings.find((b) => b.kind === 'mairie' || b.kind === 'tente'); if (t) at = t.door.clone().add(new THREE.Vector3(0, 2.4, 0)); }
    }
    if (!at && (this as any).testCat && !(this as any).catSeen && this.where === 'home' && !this.interior) { const c = this.animals.find((x) => x.a.id === 'chat'); if (c) at = c.npc.toy.root.position.clone().add(new THREE.Vector3(0, 1.0, 0)); }
    if (!at) { if (this.guide) this.guide.visible = false; return; }
    if (!this.guide) { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xffd040, emissive: 0xffb000, emissiveIntensity: 0.6, roughness: 0.4 }); const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 16), m); c.rotation.x = Math.PI; g.add(c); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 12), m); st.position.y = 0.32; g.add(st); this.scene.add(g); this.guide = g; }
    this.guide.visible = true; this.guide.position.copy(at); this.guide.position.y += Math.abs(Math.sin(this.t * 3)) * 0.25; this.guide.rotation.y += dt * 2;
  }
  /** Mme Brindille attend dehors tant que la mairie (tente) n'est pas posée */
  syncMayorOutside() {
    const need = this.where === 'home' && !this.built('tente') && !this.built('mairie');
    if (need && !this.mayorOut) { const st = SPOTS.start; const w = this.island.at(st.i, st.j); const p = this.island.standNear(w.x + 1.6, w.z - 1.2);
      const n = new NPC('maire_dehors', STAFF.mairie.name, { species: STAFF.mairie.species, outfit: ['coat', 0xf0705f, 0xffffff], acc: [['glasses', 0x3c322e]], hab: 'brindille' } as any, p, [], true); this.npcs.push(n); this.scene.add(n.toy.root); this.mayorOut = n; }
    if (!need && this.mayorOut) { this.scene.remove(this.mayorOut.toy.root); this.npcs = this.npcs.filter((x) => x !== this.mayorOut); this.mayorOut = null; }
  }
  moveTent() {
    const go = () => { this.ui.closeDialog(); this.ui.closeAll(); this.placing = { kind: 'build', bkind: 'tente' }; this.ui.setHint('Choisis l\'emplacement de la tente : aperçu vert = possible · Espace pour l\'installer · Échap pour annuler'); this.ui.refresh(); };
    if (this.interior) { this.exitInterior(); setTimeout(go, 900); } else go();
  }
  moveBuilding(id: string, kind: string) {
    const go = () => { this.ui.closeDialog(); this.ui.closeAll(); this.placing = { kind: 'build', bkind: kind, move: id } as any; this.ui.setHint('Choisis le nouvel emplacement : aperçu vert = possible · Espace pour déménager · Échap pour annuler'); this.ui.refresh(); };
    if (this.interior) { this.exitInterior(); setTimeout(go, 900); } else go();
  }
  startPlacing(kind: 'path' | 'fence', style: string) { this.placing = { kind, style }; this.ui.closeAll(); this.ui.setHint('Mode construction : Espace pour poser / retirer · Échap pour quitter'); this.ui.refresh(); }
  cancelPlacing() {
    this.real35 && (this.scene.remove(this.real35), (this.real35 = null)), this.uncarve35?.();
    if (this.topView && !this.deco) this.toggleTopView(false); this.placing = null; if (this.ghost) { this.scene.remove(this.ghost); this.ghost = null; this.ghostKey = ''; } this.ui.setHint(''); this.ui.refresh(); }
  /** partie neuve : quand l'endroit visé est refusé, dire où se trouve la place libre la plus proche (simple texte, la caméra et le perso ne bougent pas) */
  freeSpotHint(w: number, h: number, ti: number, tj: number): string {
    if (this.topView) return ' · Bouge la souris vers une zone dégagée';
    // on cherche autour de l'aperçu (là où irait le bâtiment), et on dit de combien le déplacer
    const g0 = this.island.at(ti, tj, w, h); let best: THREE.Vector3 | null = null, bd = 1e9;
    for (let r = 1; r <= 24 && !best; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r || (di + dj) % 2) continue;
      if (this.island.canBuild(ti + di, tj + dj, w, h)) continue;
      const q = this.island.at(ti + di, tj + dj, w, h), d = Math.hypot(q.x - g0.x, q.z - g0.z); if (d < bd) { bd = d; best = q; }
    }
    if (!best) return ' · Cherche un grand terrain plat et dégagé';
    return this.dirHint(g0, best);
  }
  /** où se trouve la place libre, vu de la caméra */
  dirHint(g0: THREE.Vector3, best: THREE.Vector3): string {
    const f = new THREE.Vector3(); this.camera.getWorldDirection(f); f.y = 0; f.normalize();
    const dx = best.x - g0.x, dz = best.z - g0.z, bd = Math.hypot(dx, dz), fwd = dx * f.x + dz * f.z, right = dx * -f.z + dz * f.x;
    const where = Math.abs(fwd) >= Math.abs(right) ? (fwd > 0 ? 'en avançant' : 'en reculant') : right > 0 ? 'vers la droite' : 'vers la gauche';
    return ` · Place libre ${Math.max(1, Math.round(bd))} m plus loin ${where}`;
  }
  buildTarget() {
    const P2 = this.placing!; const kind = P2.bkind === 'parcel' ? 'house' : P2.bkind!; const [w, h] = BSIZE[kind];
    const c = this.frontCell(h / 2 + 1.8); const i0 = c.i - Math.floor(w / 2), j0 = c.j - Math.floor(h / 2);
    const why = this.island.canBuild(i0, j0, w, h); if (!why) return { kind, w, h, i0, j0, why };
    // endroit refusé : l'aperçu glisse tout seul vers la place libre la plus proche, jamais sur le personnage
    const p = toCell(this.pos.x, this.pos.z), s = this.island.findSpot(i0, j0, w, h, 10, (i, j) => p.i < i - 1 || p.i > i + w || p.j < j - 1 || p.j > j + h);
    return s ? { kind, w, h, i0: s.i, j0: s.j, why: '', ou: this.topView ? '' : this.dirHint(this.pos, this.island.at(s.i, s.j, w, h)) } : { kind, w, h, i0, j0, why };
  }
  place() {
    const P2 = this.placing;
    if (P2.kind === 'plan35') return this.planPlace35();
    if (P2.wait35) return;
    if (P2.kind === 'build') {
      const t = this.buildTarget();
      if (t.why) {
        if (P2.item) return this.refuse(t.why);
        (this.ui.toast(t.why), this.sfx.play('clink'));
        return;
      }
      if (P2.item && !P2.ok35) return this.planConfirm35({ build: t });
      if ((P2 as any).move) {
        const id = (P2 as any).move,
          v0 = this.island.edits['bld:' + id] ?? { kind: P2.bkind };
        (this.net.edit('bld:' + id, { ...v0, i: t.i0, j: t.j0 }),
          this.cancelPlacing(),
          this.sfx.play('fanfare'),
          this.player.act('raise'),
          setTimeout(() => this.ui.toast('Déménagement terminé.', true), 600));
        return;
      }
      if (P2.bkind === 'tente') {
        (this.net.edit('bld:tente', { kind: 'tente', i: t.i0, j: t.j0 }),
          this.cancelPlacing(),
          this.sfx.play('fanfare'),
          this.player.act('raise'),
          setTimeout(() => this.ui.toast('Mme Brindille a planté sa tente.', true), 600));
        return;
      }
      const me = this.net.me;
      let v = { kind: t.kind, i: t.i0, j: t.j0 },
        id = t.kind;
      if (
        (P2.bkind === 'house' &&
          ((id = 'house_' + me.replace(/[^a-zA-Z0-9]/g, '').slice(0, 24)), (v = ({ ...v, owner: me, ownerName: this.save.name, color: hashStr(me) % 12 } as any))),
        P2.bkind === 'parcel' && !(P2 as any).chosen)
      ) {
        const used = this.villagersIn(),
          pool = VILLAGERS.filter((x) => !used.includes(x.id));
        if (!pool.length) {
          this.ui.toast('Tout le monde a déjà une maison !');
          return;
        }
        let n = Math.floor(Math.random() * pool.length);
        const ask = () => {
          const c = pool[n % pool.length],
            T = new Toy({ species: c.species, outfit: c.outfit, acc: c.acc, hab: c.id });
          this.ui.say(
            c.name,
            `Bonjour ! Je suis ${c.name}, ${SPECIES_BY_ID[c.species].label.toLowerCase()} ${c.trait}. J'aimerais beaucoup m'installer ici… Tu veux bien de moi ?`,
            T,
            'happy',
            [
              [
                'Bienvenue !',
                () => {
                  (((P2 as any).chosen = c.id), this.place());
                },
              ],
              [
                "Voir quelqu'un d'autre",
                () => {
                  (n++, ask());
                },
              ],
              ['Pas maintenant', () => this.ui.toast('La parcelle reste disponible : pose-la quand tu veux.')],
            ],
          );
        };
        ask();
        return;
      }
      if (P2.bkind === 'parcel') {
        const vill = VILLAGERS.find((x) => x.id === (P2 as any).chosen);
        ((id = 'house_v_' + vill.id), (v = ({ ...v, villager: vill.id, color: VILLAGERS.indexOf(vill) + 2 } as any)));
      }
      if (
        (this.take(P2.item, 1),
        this.net.edit('bld:' + id, v),
        this.cancelPlacing(),
        this.sfx.play('fanfare'),
        this.player.act('raise'),
        this.player.setMood('happy', 2),
        P2.bkind === 'parcel')
      ) {
        const vill = VILLAGERS.find((x) => x.id === (v as any).villager);
        setTimeout(() => this.ui.toast(`${vill.name} s'installe sur l'île !`, true), 900);
      } else
        P2.bkind !== 'house' &&
          setTimeout(
            () =>
              this.ui.toast(
                `${t.kind === 'mairie' ? 'La mairie' : t.kind === 'musee' ? 'Le musée' : t.kind === 'boutique' ? 'La boutique' : 'Le camping'} est construit${t.kind === 'mairie' || t.kind === 'boutique' ? 'e' : ''} ! Va jeter un œil à l'intérieur.`,
                true,
              ),
            700,
          );
      return;
    }
    const { i: i, j: j } = this.frontCell(1);
    if (!inside(i, j)) return;
    const k = idx(i, j);
    if ((P2.kind as any) === 'relief') return this.terrain20(P2.style, i, j);
    if (cell[k] === 'sand' && !this.island.edits[P2.kind + ':' + i + ',' + j]) return this.ui.toast('Le sable ne tient pas : construis sur l\'herbe.');
    if (P2.kind === 'path') {
      if (cell[k] !== 'grass' && cell[k] !== 'sand') return;
      const key = 'path:' + i + ',' + j,
        cur = this.island.edits[key];
      (this.net.edit(key, cur === P2.style ? null : P2.style), this.sfx.play('pop'));
    } else if (P2.kind === 'fence') {
      if (cell[k] !== 'grass') return this.ui.toast('Les clôtures se posent sur l\'herbe.');
      const key = 'fence:' + i + ',' + j,
        cur = this.island.edits[key];
      if (!cur && this.island.occ[k]) return;
      (this.net.edit(key, cur ? null : Math.abs(Math.sin(this.facing)) > 0.7 ? 'v' : 'h'), this.sfx.play('pop'));
    }
  }
  updateGhost() {
    if (this.planStep35()) return;
    const P2 = this.placing!;
    if (P2.kind === 'build') {
      const t = this.buildTarget(); const key = t.kind + ':' + t.i0 + ',' + t.j0 + ':' + (t.why ? 0 : 1) + (t.ou ?? '');
      if (key !== this.ghostKey) {
        if (this.ghost) this.scene.remove(this.ghost);
        const model = t.kind === 'tente' ? mayorTent3() : t.kind === 'house' ? D.playerHouse(0xffffff) : t.kind === 'mairie' ? D.townHall2() : t.kind === 'musee' ? P.museumBuilding() : t.kind === 'boutique' ? P.shopBuilding() : P.tent(0xffffff);
        const g = new THREE.Group(); g.add(P.ghost(model, !t.why)); const pad = new THREE.Mesh(new THREE.BoxGeometry(t.w, 0.06, t.h), new THREE.MeshBasicMaterial({ color: t.why ? 0xff6a6a : 0x6af08a, transparent: true, opacity: 0.5, depthWrite: false })); pad.position.y = 0.05; g.add(pad);
        g.position.copy(this.island.at(t.i0, t.j0, t.w, t.h)); this.scene.add(g); this.ghost = g; this.ghostKey = key;
        this.ui.setHint(t.why ? '✋ ' + t.why + this.freeSpotHint(t.w, t.h, t.i0, t.j0) : '✅ Emplacement possible' + (t.ou ?? '') + ' · Espace pour construire · Échap pour annuler');
        this.planLook35(g, t);
      }
      return;
    }
    const { i, j } = this.frontCell(1.0); if (!inside(i, j)) return;
    if (!this.ghost) { this.ghost = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })); this.scene.add(this.ghost); }
    const p = this.island.at(i, j); this.ghost.position.set(p.x, p.y + 0.05, p.z);
  }
  // ---------- aménagement : déplacer, tourner, ranger ----------
  toggleDeco() {
    if (this.deco) { if (this.topView) this.toggleTopView(false); this.deco = false; this.carry = null; if (this.ghost) { this.scene.remove(this.ghost); this.ghost = null; this.ghostKey = ''; } this.restoreCarried(); this.ui.setHint(''); this.ui.refresh(); this.ui.toast('Voilà, c’est rangé.'); return; }
    if (this.where !== 'home') return this.ui.toast('On aménage seulement ton île.');
    if (this.interior && (this.interiorBld?.kind !== 'house' || this.interiorBld?.villager)) return this.ui.toast('On aménage seulement ta maison et ton île.');
    this.cancelPlacing(); this.deco = true; this.ui.refresh();
    this.ui.toast('Aménagement : l\'objet entouré de jaune se prend avec Espace.');
  }
  decoRing: THREE.Object3D | null = null;
  /** anneau jaune sous l'objet qu'on peut prendre (mode aménagement, mains vides) */
  updateDecoRing() {
    const dt = Math.min(0.05, Math.max(0, this.t - (this.ringT36 ?? this.t))); this.ringT36 = this.t;
    if (this.fx36.length) this.tickFx36(dt);
    if (!this.carry && this.hint36) { this.hint36 = ''; this.ui.setHint(''); }
    const show = this.deco && !this.carry; const t = show ? this.decoTarget() : null;
    if (!t) { if (this.decoRing) this.decoRing.visible = false; if (this.ringKey36) { this.ringKey36 = ''; if (!this.carry) this.ui.setHint(''); } return; }
    if (!this.decoRing) {
      // anneau doré plus épais, avec un liseré blanc, dessiné par-dessus le sol (21/12 nuit : l'ancien se perdait dans l'herbe)
      const g = new THREE.Group(), mk = (r0: number, r1: number, c: number, o: number) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide })); m.renderOrder = 30; return m; };
      g.add(mk(0.8, 1, 0xffc93a, 0.9), mk(1, 1.06, 0xffffff, 0.9)); g.rotation.x = -Math.PI / 2; this.decoRing = g as any; this.scene.add(g);
    }
    const b = new THREE.Box3().setFromObject(t.mesh); const c = b.getCenter(new THREE.Vector3()); const s = Math.max(0.55, Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.6);
    this.decoRing!.visible = true; this.decoRing!.position.set(c.x, b.min.y + 0.06, c.z); this.decoRing!.scale.setScalar(s * (1 + Math.sin(this.t * 5) * 0.05)); this.decoRing!.rotation.z = this.t * 0.6;
    const key = t.type + ':' + t.id;
    if (key !== this.ringKey36) { this.ringKey36 = key; this.ui.setHint('✋ Espace : prendre ' + this.decoName36(t.k) + (t.type === 'bld' ? ' (déménager)' : '')); }
  }
  ringT36?: number; ringKey36 = '';
  hidden: THREE.Object3D | null = null;
  restoreCarried() { if (this.hidden) { this.hidden.visible = true; this.hidden = null; } }
  decoTarget() {
    if (this.interior) {
      const b = this.interiorBld,
        list = this.edits['int:' + b.id] ?? [],
        f = this.front(0.9).sub(INT_ORIGIN);
      let best = -1,
        bd = 1.1;
      if (
        (list.forEach((m, n) => {
          const d = Math.hypot(m.x - f.x, m.z - f.z);
          d < bd && ((bd = d), (best = n));
        }),
        best < 0)
      )
        return null;
      const mesh = this.interior.furnGroup.children.find((c) => c.userData.furn === list[best]) ?? this.interior.furnGroup.children[best];
      return { type: 'furn', id: String(best), orig: JSON.stringify(list[best]), k: list[best].id, r: (Math.round(list[best].r / (Math.PI / 4)) / 2) % 4, mesh: mesh };
    }
    const c = this.frontCell(1);
    if (inside(c.i, c.j)) {
      const id = this.front22()?.id;
      if (id) {
        const o = this.island.objs.get(id);
        return { type: 'obj', id: id, k: o.k, r: o.r, mesh: o.mesh };
      }
    }
    const f = this.front(1.2),
      b = this.island.buildings.find(
        (x) =>
          !['aeroport', 'tente', 'hydravion'].includes(x.kind) &&
          f.x > x.group.position.x - x.w / 2 - 0.6 &&
          f.x < x.group.position.x + x.w / 2 + 0.6 &&
          f.z > x.group.position.z - x.h / 2 - 0.6 &&
          f.z < x.group.position.z + x.h / 2 + 1,
      );
    return b ? { type: 'bld', id: b.id, k: b.kind, r: 0, mesh: b.group } : null;
  }
  decoAction() {
    if (!this.carry) { const t = this.decoTarget(); if (!t) return this.ui.toast('Rien à déplacer ici.'); const own = t.type === 'obj' ? this.edits['obj:' + t.id]?.by : t.type === 'bld' ? this.island.buildings.find((x) => x.id === t.id)?.owner : undefined; if (!this.allowed(own)) return this.refuse('Cet objet appartient à un autre joueur : il doit te donner l\'accès.'); this.carry = { type: t.type, id: t.id, k: t.k, r: t.r, by: t.type === 'obj' ? this.edits['obj:' + t.id]?.by : undefined, orig: (t as any).orig } as any; this.hidden = t.mesh; t.mesh.visible = false; this.ghostKey = ''; this.from36 = new THREE.Box3().setFromObject(t.mesh).getCenter(new THREE.Vector3()).setY(t.mesh.getWorldPosition(new THREE.Vector3()).y); this.player.act('pickup'); this.sfx.play('lift'); return; }
    const C = this.carry;
    if (this.interior) {
      const b = this.interiorBld!; const d36 = this.decoCells36(); const x = d36.lx, z = d36.lz;
      if (d36.why) return this.refuse(d36.why);
      const list: any[] = [...(this.edits['int:' + b.id] ?? [])]; const it = { id: C.k, x, z, r: C.r * Math.PI / 2 };
      if (C.type === 'furn') { const at = this.furnIndex(list, C); if (at >= 0) list[at] = it; else list.push(it); } else { list.push(it); if (C.item) this.take(C.item, 1); }
      this.net.edit('int:' + b.id, list); this.carry = null; this.hidden = null; this.placedFx36(); if (C.type === 'new') this.deco = false; return;
    }
    if (C.type === 'bld') { const [w, h] = BSIZE[C.k]; const c = this.frontCell(h / 2 + 1.8); const i0 = c.i - Math.floor(w / 2), j0 = c.j - Math.floor(h / 2); const why = this.island.canBuild(i0, j0, w, h, C.id); if (why) return this.refuse(why); const old = this.edits['bld:' + C.id] ?? { kind: C.k }; this.hidden = null; this.net.edit('bld:' + C.id, { ...old, kind: C.k, i: i0, j: j0 }); }
    else { const c = this.frontCell(1.3); const why = this.island.canPlaceObj(C.k, c.i, c.j, C.r, C.type === 'obj' ? C.id : undefined); if (why) return this.refuse(why); this.hidden = null; if (C.item) this.take(C.item, 1); this.net.edit('obj:' + C.id, { k: C.k, i: c.i, j: c.j, r: C.r, by: (C as any).by ?? this.net.me }); }
    this.carry = null; this.placedFx36();
    if (C.type === 'new') this.deco = false;
  }
  /** position actuelle du meuble porté dans la liste : retrouvé par son contenu, car à deux la liste a pu changer entre-temps */
  furnIndex(list: any[], C: any) { if (C.orig) { const i = list.findIndex((m) => JSON.stringify(m) === C.orig); if (i >= 0) return i; return -1; } return +C.id < list.length ? +C.id : -1; }
  decoStow() {
    const C = this.carry!; if (C.type === 'new') { this.carry = null; this.deco = false; this.ui.setHint(''); return; }
    if (C.type === 'bld') { const b = this.island.buildings.find((x) => x.id === C.id); if (b?.villager) return this.ui.toast('La maison d\'un habitant ne se range pas, mais elle se déplace.'); const plan = C.k === 'house' ? 'plan_maison' : 'plan_' + C.k; if (!this.give(plan)) return; this.net.edit('bld:' + C.id, null); }
    else if (C.type === 'furn') { const b = this.interiorBld!; const list: any[] = [...(this.edits['int:' + b.id] ?? [])]; const at = this.furnIndex(list, C); if (at < 0) { this.carry = null; this.hidden = null; return this.ui.toast('Quelqu\'un vient de déplacer ce meuble.'); } if (!this.give(C.k)) return; list.splice(at, 1); this.net.edit('int:' + b.id, list); }
    else { if (!this.give(C.k)) return; this.net.edit('obj:' + C.id, null); }
    this.hidden = null; this.carry = null; if (this.ghost) { this.scene.remove(this.ghost); this.ghost = null; this.ghostKey = ''; } this.ui.toast('Rangé dans ton sac.'); this.sfx.play('pop');
  }
  // ---------- aménagement (21/12 nuit) : aperçu bleu calé sur les cases, glisse, quart de tour animé, refus clairs ----------
  from36: THREE.Vector3 | null = null; hint36 = ''; fx36: { o: THREE.Object3D; t: number; dur: number; kind: string }[] = []; lastT36 = 0;
  /** nom lisible d'un objet, d'un meuble ou d'un bâtiment */
  decoName36(k: string) { return D.objDef(k)?.name ?? ({ house: 'Maison', mairie: 'Mairie', musee: 'Musée', boutique: 'Boutique', tente: 'Tente', parcel: 'Maison' } as any)[k] ?? itemDef(k)?.name ?? 'Objet'; }
  /** taille d'un meuble d'intérieur en cases, selon son quart de tour */
  furnSize36(k: string, quarter: number) { const d = D.objDef(k); let w = d?.w ?? 1, h = d?.h ?? 1; if (Math.round(quarter) % 2) [w, h] = [h, w]; return { w, h }; }
  /** centre calé sur la grille de la pièce : sur une case (taille impaire) ou sur une ligne (taille paire) */
  snap36(v: number, size: number, n: number) { return n % 2 ? this.cellSnap(v, size) : Math.round(v + size / 2) - size / 2; }
  /** intérieur : pourquoi on ne peut pas poser ici (vide = possible) */
  intWhy36(x: number, z: number) {
    const I = this.interior, C = this.carry; if (!I || !C) return '';
    const { w, h } = this.furnSize36(C.k, C.r), e = 0.01;
    if (Math.abs(x) + w / 2 > I.w / 2 + e || z - h / 2 < -I.d / 2 - e) return 'Trop près du mur.';
    if (z + h / 2 > I.d / 2 - 1 + e) return 'Laisse le passage devant la porte libre.';
    const list: any[] = this.edits['int:' + this.interiorBld.id] ?? [], me = C.type === 'furn' ? this.furnIndex(list, C) : -1, rug = (k: string) => /rug|tapis/i.test(k);
    if (rug(C.k)) return '';   // un tapis se glisse sous les meubles
    for (let n = 0; n < list.length; n++) {
      const m = list[n]; if (n === me || rug(m.id)) continue;
      const s = this.furnSize36(m.id, Math.round((m.r ?? 0) / (Math.PI / 2)));
      if (Math.abs(m.x - x) < (w + s.w) / 2 - 0.05 && Math.abs(m.z - z) < (h + s.h) / 2 - 0.05) return 'Il y a déjà un meuble ici (' + this.decoName36(m.id) + ').';
    }
    return '';
  }
  /** où irait l'objet porté : position, cases couvertes, raison d'un refus */
  decoCells36() {
    const C = this.carry!; const cells: { x: number; z: number; y: number }[] = [];
    if (this.interior) {
      const I = this.interior, f = this.front(1.1).sub(INT_ORIGIN), { w, h } = this.furnSize36(C.k, C.r);
      const lx = this.snap36(f.x, I.w, w), lz = this.snap36(f.z, I.d, h);
      for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) cells.push({ x: INT_ORIGIN.x + lx - w / 2 + 0.5 + a, z: INT_ORIGIN.z + lz - h / 2 + 0.5 + b, y: INT_ORIGIN.y + 0.03 });
      return { pos: new THREE.Vector3(INT_ORIGIN.x + lx, INT_ORIGIN.y, INT_ORIGIN.z + lz), cells, why: this.intWhy36(lx, lz), lx, lz, key: 'i' + lx + ',' + lz + ',' + C.r };
    }
    let i0: number, j0: number, w: number, h: number, why: string;
    if (C.type === 'bld') { [w, h] = BSIZE[C.k]; const c = this.frontCell(h / 2 + 1.8); i0 = c.i - Math.floor(w / 2); j0 = c.j - Math.floor(h / 2); why = this.island.canBuild(i0, j0, w, h, C.id) || ''; }
    else { const c = this.frontCell(1.3); i0 = c.i; j0 = c.j; ({ w, h } = this.island.objCells(C.k, c.i, c.j, C.r)); why = this.island.canPlaceObj(C.k, c.i, c.j, C.r, C.type === 'obj' ? C.id : undefined) || ''; }
    for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) { const p = toWorld(i0 + a, j0 + b); cells.push({ x: p.x, z: p.z, y: heightAt(p.x, p.z) + 0.05 }); }
    return { pos: this.island.at(i0, j0, w, h), cells, why, lx: 0, lz: 0, key: i0 + ',' + j0 + ',' + C.r };
  }
  /** dalles lumineuses sous l'objet porté (même dessin que l'aperçu des plans) */
  decoTiles36(cells: { x: number; z: number; y: number }[], ok: boolean) {
    if (!this.tileTex35) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; g.fillStyle = 'rgba(255,255,255,.28)'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; g.beginPath(); (g as any).roundRect(5, 5, 54, 54, 12); g.fill(); g.stroke(); this.tileTex35 = new THREE.CanvasTexture(c); }
    const grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: this.tileTex35, color: ok ? 0x8fd8ff : 0xff8a80, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), geo = new THREE.PlaneGeometry(0.92, 0.92);
    for (const c of cells) { const t = new THREE.Mesh(geo, mat); t.rotation.x = -Math.PI / 2; t.position.set(c.x, c.y, c.z); t.renderOrder = 30; grp.add(t); }
    grp.userData.tiles36 = true; return grp;
  }
  /** teinte de l'aperçu : bleu (ou rouge) translucide mais éclairé, pour qu'on lise la forme de l'objet */
  tint36(obj: THREE.Object3D, ok: boolean) {
    const col = ok ? 0x8fd8ff : 0xff8a80, mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.7, transparent: true, opacity: 0.62, depthWrite: false });
    obj.traverse((o: any) => { if (o.isMesh) { o.material = mat; o.castShadow = false; o.receiveShadow = false; o.renderOrder = 25; } }); return obj;
  }
  clearGhost36() { if (this.ghost) { this.scene.remove(this.ghost); this.ghost.traverse((o: any) => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m: any) => m?.dispose?.()); }); this.ghost = null; this.ghostKey = ''; } }
  /** tourner l'objet porté d'un quart de tour (R, Maj+R, bouton Tourner) */
  rotCarry36(back = false) {
    const C = this.carry; if (!C) return;
    if (C.type === 'bld') return this.refuse('Les bâtiments restent toujours bien droits.');
    C.r = (((Math.round(C.r) + (back ? 3 : 1)) % 4) + 4) % 4; this.ghostKey = ''; this.sfx.play('tick');
    const hold = this.ghost?.userData.hold36; if (hold) hold.userData.spin36 = (hold.userData.spin36 ?? 0) + (back ? -1 : 1) * Math.PI / 2;
  }
  /** Échap en portant un objet : il retourne à sa place (avant : quittait tout le mode aménagement) */
  cancelCarry36() {
    const C = this.carry; if (!C) return; this.carry = null; this.restoreCarried(); this.clearGhost36(); this.from36 = null;
    if (C.type === 'new') this.deco = false; this.sfx.play('whoosh'); this.ui.toast(C.type === 'new' ? 'Rangé dans le sac.' : 'Remis à sa place.'); this.ui.refresh();
  }
  /** objet posé : petit anneau qui s'élargit + étincelles + son « toc » */
  placedFx36() {
    const at = this.ghost?.userData.hold36?.getWorldPosition(new THREE.Vector3()) ?? this.front(1.2);
    this.clearGhost36(); this.from36 = null; this.sfx.play('place');
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 40), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(at.x, at.y + 0.06, at.z); this.scene.add(ring); this.fx36.push({ o: ring, t: 0, dur: 0.5, kind: 'ring' });
    for (let k = 0; k < 7; k++) { const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffe27a : 0xffffff, transparent: true, depthWrite: false })); const a = k / 7 * Math.PI * 2; sp.position.set(at.x + Math.cos(a) * 0.4, at.y + 0.3, at.z + Math.sin(a) * 0.4); sp.userData.v = new THREE.Vector3(Math.cos(a) * 1.3, 2.2 + (k % 3) * 0.5, Math.sin(a) * 1.3); this.scene.add(sp); this.fx36.push({ o: sp, t: 0, dur: 0.6, kind: 'spark' }); }
    this.ui.refresh();
  }
  tickFx36(dt: number) {
    this.fx36 = this.fx36.filter((f) => {
      f.t += dt; const k = f.t / f.dur; const m: any = (f.o as any).material;
      if (f.kind === 'ring') { f.o.scale.setScalar(1 + k * 1.6); m.opacity = 0.9 * (1 - k); }
      else { const v = f.o.userData.v; v.y -= 9 * dt; f.o.position.addScaledVector(v, dt); f.o.rotation.y += dt * 8; m.opacity = 1 - k * k; }
      if (k >= 1) { this.scene.remove(f.o); (f.o as any).geometry.dispose(); m.dispose(); return false; }
      return true;
    });
  }
  updateDecoGhost() {
    const C = this.carry; if (!C) { if (this.ghost) this.clearGhost36(); return; }
    const dt = Math.min(0.05, Math.max(0, this.t - this.lastT36)); this.lastT36 = this.t;
    const d = this.decoCells36(), ok = !d.why, name = this.decoName36(C.k);
    const hint = ok ? '✋ ' + name + ' · Espace : poser · R : tourner' + (C.type === 'new' ? '' : ' · X : ranger dans le sac') + ' · Échap : annuler' : '✋ Pas ici : ' + d.why.replace(/^[^\p{L}]+/u, '');
    if (hint !== this.hint36) { this.hint36 = hint; this.ui.setHint(hint); }
    const mk = C.type + ':' + C.k + ':' + ok;
    if (!this.ghost || this.ghost.userData.mk !== mk) {
      const prev: THREE.Object3D | undefined = this.ghost?.userData.hold36, from = prev ? prev.position.clone() : this.from36 ?? null, spin = prev?.userData.spin36 ?? 0;
      this.clearGhost36();
      const base = C.type === 'bld' ? (C.k === 'house' ? D.playerHouse(0xffffff) : C.k === 'mairie' ? D.townHall2() : C.k === 'musee' ? P.museumBuilding() : C.k === 'boutique' ? P.shopBuilding() : P.tent(0xffffff)) : (D.objDef(C.k)?.make() ?? P.furniture(C.k));
      const root = new THREE.Group(), hold = new THREE.Group(), turn = new THREE.Group();
      turn.add(this.tint36(base, ok));
      // reflet très léger visible à travers le personnage : avec la caméra basse, l'objet porté est souvent caché par sa tête (22/12)
      const xr = base.clone(), xm = new THREE.MeshBasicMaterial({ color: ok ? 0xbfe9ff : 0xffb3ab, transparent: true, opacity: 0.22, depthTest: false, depthWrite: false });
      xr.traverse((o: any) => { if (o.isMesh) { o.material = xm; o.renderOrder = 24; } }); turn.add(xr); hold.add(turn); root.add(hold); root.userData.mk = mk; root.userData.hold36 = hold; root.userData.turn36 = turn;
      hold.position.copy(from ?? d.pos); hold.userData.spin36 = spin; hold.userData.born36 = from && !prev ? 0 : 1;   // on part de l'endroit où l'objet était posé
      this.scene.add(root); this.ghost = root;
    }
    const root = this.ghost!, hold: THREE.Object3D = root.userData.hold36, turn: THREE.Object3D = root.userData.turn36;
    if (this.ghostKey !== d.key + ok) {   // dalles refaites seulement quand on change de case
      root.children.filter((c) => c.userData.tiles36).forEach((c) => { root.remove(c); c.traverse((o: any) => o.isMesh && o.material.dispose()); });
      root.add(this.decoTiles36(d.cells, ok)); this.ghostKey = d.key + ok;
    }
    // glisse en douceur vers la case visée, flotte un peu, finit son quart de tour
    const lift = C.type === 'bld' ? 0.12 : 0.18 + Math.sin(this.t * 3) * 0.04, tgt = d.pos.clone(); tgt.y += lift;
    hold.position.lerp(tgt, 1 - Math.exp(-dt * 16));
    hold.userData.spin36 *= Math.exp(-dt * 14); if (Math.abs(hold.userData.spin36) < 0.002) hold.userData.spin36 = 0;
    turn.rotation.y = -C.r * Math.PI / 2 + hold.userData.spin36;
    if (hold.userData.born36 < 1) { hold.userData.born36 = Math.min(1, hold.userData.born36 + dt * 5); }
    const s = 0.9 + 0.1 * Math.min(1, hold.userData.born36); hold.scale.setScalar(s);
  }
  // ---------- multijoueur ----------
  whereKey() { return this.interior ? (this.where === 'home' ? 'home' : 'myst:' + this.theme?.id + ':' + today()) + ':int:' + this.interior.id : this.where === 'home' ? 'home' : 'myst:' + this.theme?.id + ':' + today(); }
  updatePeers() {
    const seen = new Set<string>(); const here = this.whereKey();
    for (const p of this.peers) {
      if (p.you || !p.look) continue;
      if ((p.where ?? 'home') !== here) continue;
      seen.add(p.id);
      let r = this.remotes.get(p.id); const lk = JSON.stringify(p.look);
      if (r && r.lookKey !== lk) { this.scene.remove(r.toy.root); r.label.remove(); this.remotes.delete(p.id); r = undefined; }
      if (!r) { const toy = new Toy(p.look); this.scene.add(toy.root); r = { toy, target: new THREE.Vector3(p.x, p.y, p.z), ry: p.ry, name: String(p.name ?? 'Ami·e').slice(0, 20), label: this.ui.makeLabel(String(p.name ?? 'Ami·e').slice(0, 20)), lookKey: lk }; toy.root.position.copy(r.target); this.remotes.set(p.id, r); this.ui.toast(`${r.name} est là !`); }
      r.target.set(p.x, p.y, p.z); r.ry = p.ry; r.toy.anim.speed = p.speed; r.toy.anim.swim = !!p.swim;
      if (p.tool !== r.toy.tool) r.toy.setTool(p.tool);
      // assise ou allongée chez l'autre aussi (avant : l'autre la voyait debout, flottant au-dessus du banc ou du lit)
      (r as any).sit = !!p.sit; (r as any).lie = !!p.lie; r.toy.anim.sit = !!p.sit && !p.swim;
      { const rx = p.lie ? -Math.PI / 2 : 0; if (r.toy.root.rotation.x !== rx) r.toy.root.rotation.x = rx; }
      if (p.action && p.action !== r.toy.anim.action && ['raise', 'dig', 'chop', 'swing', 'cast', 'shake', 'wave', 'water', 'pickup', 'jump', 'showoff', 'pocket', 'climb', 'vault', 'dive', 'no'].includes(p.action)) r.toy.act(p.action);
      if (p.mood && p.mood !== r.toy.mood) r.toy.setMood(p.mood as Mood, 2);
      if ((r as any).wetOn !== !!p.swim) { (r as any).wetOn = !!p.swim; r.toy.setWetsuit(!!p.swim); }   // avant : combinaison reconstruite à chaque message de l'autre joueur
    }
    for (const [id, r] of this.remotes) if (!seen.has(id)) { this.scene.remove(r.toy.root); r.label.remove(); r.chat?.remove(); this.remotes.delete(id); }
    this.ui.refresh();
  }
  /** à deux, chez l'hôte : un objet ou un bâtiment de l'invitée ne doit pas tomber sur ce qui vient d'être posé au même endroit */
  /** droits sur l'île choisis par l'hôte pour chaque joueuse : 'ami' (tout, par défaut) ou 'visite' (se promener, cueillir, pêcher, mais ne rien construire ni changer) */
  rightsOf(id: string): 'ami' | 'visite' { return (this.shared as any).rights?.[id] === 'visite' ? 'visite' : 'ami'; }
  visitorOk(k: string, v: any, from: string) {
    if (/^(picked|shook|ani|job|bottle|lure|lampoff|gone|meuble):/.test(k)) return true;   // cueillir, ramasser, s'occuper des animaux, petits boulots
    if (k.startsWith('int:')) { const b = this.island?.buildings.find((x) => 'int:' + x.id === k); return !!b && b.owner === from; }   // chez soi
    if (k.startsWith('bld:')) { const cur = this.edits[k]; return (v && v.owner === from && v.kind === 'house') || (!!cur && cur.owner === from && cur.kind === 'house'); }
    return false;
  }
  checkVisitor(k: string, v: any, from: string): string | null {
    if (this.net.mode === 'claude' || from === this.ownerOfIsland()) return null;
    return this.rightsOf(from) === 'visite' && !this.visitorOk(k, v, from) ? 'visite' : null;
  }
  ownerOfIsland() { return this.net.mode === 'guest' ? '' : this.net.me; }
  checkEdit(k: string, v: any, from = ''): string | null {
    if (from && this.checkVisitor(k, v, from)) return 'visite';
    if (this.where !== 'home' || !this.island || !v || typeof v !== 'object') return null;
    try {
      if (k.startsWith('obj:') && v.k != null && v.i != null) return (this.island as any).canPlaceObj(v.k, v.i, v.j, v.r ?? 0, k.slice(4)) || null;
      if (k.startsWith('bld:') && v.kind && v.i != null && !this.edits[k]) { const sz = BSIZE[v.kind === 'parcel' ? 'house' : v.kind]; if (sz) return this.island.canBuild(v.i, v.j, sz[0], sz[1], k.slice(4)) || null; }
    } catch { /* en cas de doute, on accepte */ }
    return null;
  }
  editRefused(k: string, v: any, cur: any, why: string) {
    // l'objet ou le plan revient dans le sac (il avait été posé depuis le sac)
    if (cur == null && v) { const it = k.startsWith('obj:') ? v.k : k.startsWith('bld:') ? (v.kind === 'house' ? 'plan_maison' : 'plan_' + v.kind) : ''; if (it && itemDef(it).icon !== '❔') this.donner(it); }
    if (why === 'visite') return this.ui.toast(`${this.net.hostName || 'Ton amie'} t'accueille en visite : promène-toi, cueille et pêche à ta guise.`, true);
    this.ui.toast('Quelqu\'un vient de construire juste là : ' + (why || 'la place est prise') + ' Ton objet est revenu dans ton sac.', true);
  }
  // ---------- objets tombés, à deux : chacune voit les mêmes, et un seul joueur peut ramasser chacun ----------
  dropN = 0; dropFromNet = false; picked = new Set<string>();
  /** à deux, sur l'île : l'île (l'hôte) dit qui arrive la première ; seule celle-là fait l'action (cueillir, ramasser, déterrer…).
   *  Seule, ou sur une île de voyage : l'action se fait tout de suite, comme avant. */
  claimDuo(key: string, fn: () => void) {
    if (this.where !== 'home' || !this.duo()) return fn();
    this.net.op('pick', { k: key }).then((ok) => { if (ok !== false) fn(); else this.ui.toast('Trop tard, quelqu\'un vient de le prendre !'); });
  }
  duo() { const m = this.net.mode; return (m === 'host' || m === 'guest' || m === 'claude') && this.net.online; }
  duoDrops() {
    const G = this, od = (Island.prototype as any).drop;
    if ((Island.prototype as any).__duo) return; (Island.prototype as any).__duo = true;
    (Island.prototype as any).drop = function (id: string, from: THREE.Vector3, to: THREE.Vector3, n = 1) {
      const r = od.call(this, id, from, to, n); const D: any = this.drops[this.drops.length - 1];
      if (D && !G.dropFromNet && this === G.island && G.where === 'home' && G.duo()) {
        D.key = G.net.me + ':' + (++G.dropN);
        G.net.emote({ drop: { id, n, k: D.key, f: [from.x, from.y, from.z], t: [D.to.x, D.to.y, D.to.z], s: D.slow ? 1 : 0 } });
      }
      return r;
    };
    (window as any).__ileDuoDrops = () => this.duo();
  }
  /** l'île tranche : ce premier ramassage gagne, le second reçoit « non » */
  pickOp(a: any) { const k = String(a?.k ?? ''); if (!k || this.picked.has(k)) return false; this.picked.add(k); if (this.picked.size > 3000) this.picked = new Set([...this.picked].slice(-1500)); return true; }
  remoteDrop(d: any) {
    if (d.drop) {
      const x = d.drop; if (this.where !== 'home' || !this.island || !Array.isArray(x.f) || !Array.isArray(x.t)) return;
      this.dropFromNet = true;
      try { this.island.drop(String(x.id), new THREE.Vector3(x.f[0], x.f[1], x.f[2]), new THREE.Vector3(x.t[0], x.t[1], x.t[2]), +x.n || 1); const D: any = this.island.drops[this.island.drops.length - 1]; if (D) { D.key = String(x.k); if (x.s) D.slow = true; } }
      finally { this.dropFromNet = false; }
    }
    if (d.pick) { const k = String(d.pick); this.picked.add(k); const i = this.island?.drops.findIndex((q: any) => q.key === k) ?? -1; if (i >= 0) { this.island.scene.remove(this.island.drops[i].mesh); this.island.drops.splice(i, 1); } }
  }
  remoteEmote(from: string, d: any) {
    if (d && (d.drop || d.pick)) return this.remoteDrop(d);
    const r = this.remotes.get(from); if (!r || !d) return;
    if (d.chat) { r.chat?.remove(); r.chat = this.ui.makeBubble(String(d.chat).slice(0, 80)); r.chatT = 5; r.toy.talk(1.4); }
    if (d.emote) this.applyEmote(r.toy, String(d.emote));
  }
  applyEmote(toy: Toy, e: string) {
    const map: Record<string, [string, Mood]> = { coucou: ['wave', 'happy'], joie: ['jump', 'happy'], amour: ['wave', 'love'], surprise: ['jump', 'surprised'], triste: ['', 'sad'], colere: ['', 'angry'], dodo: ['', 'sleepy'], rire: ['jump', 'happy'] };
    const m = map[e]; if (!m) return; if (m[0]) toy.act(m[0]); toy.setMood(m[1], 2.5);
  }
  emote(e: string) { this.applyEmote(this.player, e); this.net.emote({ emote: e }); this.sfx.play('pop'); }
  chat(text: string) { if (!text.trim()) return; this.ui.selfBubble(text.slice(0, 80)); this.player.talk(1.4); this.net.emote({ chat: text.slice(0, 80) }); }

  // ---------- boucle ----------
  private safeErr = new Set<string>();
  /** une partie qui plante ne doit pas figer tout le jeu : erreur signalée une fois, le reste continue */
  safe(part: string, f: () => void) { try { f(); } catch (e: any) { const m = part + ' : ' + String(e?.message ?? e); if (!this.safeErr.has(m)) { this.safeErr.add(m); console.error(e); try { this.ui?.toast('Petit souci (' + m.slice(0, 120) + ')'); } catch { /* */ } } } }
  frame() {
    const vrai = this.clock.getDelta(), dt = Math.min(0.05, vrai);
    if (((this.t += dt), !this.island)) {
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (
      ((this.fc = (this.fc + 1) % 1e5),
      (this.fc & 31) === 1 && this.trimShadows(),
      (this.menageT -= vrai) <= 0 && !this.prep && ((this.menageT = 20), this.safe('ménage', () => this.menage.passer(this.scene, performance.now() / 1000))),
      (this.renderer.shadowMap.autoUpdate = false),
      (this.renderer.shadowMap.needsUpdate = !this.interior),
      this.safe('anim', () => {
        if (!this.interior) {
          this.water?.animate(this.t);
          (ICI.x = this.pos.x), (ICI.z = this.pos.z);
          this.island.animate(this.t);
        }
        if (this.where === 'home' && this.fc % 120 === 0 && !this.interior && !this.ui.blocking()) {
          let stamp = today() + '-' + new Date().getHours();
          if (this.day22 && stamp !== this.day22) this.spawnDaily();
          this.day22 = stamp;
        }
        if (!this.interior && this.fc % 32 === 2) {
          for (let building of this.island.buildings)
            if (building.kind === 'house') {
              let on = building.villager ? this.isHome(building.villager) : this.isNight();
              if (building.lit22 !== on) {
                building.lit22 = on;
                building.group.traverse((d) => {
                  if (d.name === 'vitre') {
                    (d as any).material = (d as any).material.clone();
                    (d as any).material.emissive.setHex(0xffbf55);
                    (d as any).material.emissiveIntensity = on ? 1.1 : 0;
                    (d as any).material.color.setHex(on ? 0xffdda1 : 0x567985);
                  }
                });
              }
            }
        }
        if (this.interior && this.interior.clock22 !== Math.floor(this.t)) {
          this.interior.clock22 = Math.floor(this.t);
          let hour = gameTime().h;
          this.interior.group.traverse((wr) => {
            if (wr.name === 'aiguille22') wr.rotation.z = (-hour * Math.PI * 2) / wr.userData.period;
          });
        }
        (this.interior?.animate20?.(this.t), this.updateLight());
      }),
      this.started &&
        (this.safe('joueur', () => this.movePlayer(dt)),
        this.safe('pêche', () => this.updateFishing(dt)),
        this.interior ||
          this.safe('objets', () => {
            (this.updateBalloon(dt), this.island.updateDrops(Math.min(0.5, vrai)), this.collectDrops());
          })),
      this.interior)
    ) {
      {
        const I = this.interior,
          lx = this.pos.x - INT_ORIGIN.x,
          lz = this.pos.z - INT_ORIGIN.z,
          near = I.spots.filter((p) => p.kind === 'stairs' && !p.manual22).find((p) => Math.hypot(p.x - lx, p.z - lz) < 0.75);
        near
          ? !this.stairsLock &&
            this.player.anim.speed > 0.05 &&
            (!near.data?.climb || (Math.cos(this.facing) < -0.6 && Math.abs(lx - near.x) < 0.6)) &&
            this.takeStairs(near.data)
          : (this.stairsLock = false);
        if (I.kind === 'musee' && !near) this.passage33(true);
      }
      const npc = this.intNpc;
      if (npc) {
        const want = Math.atan2(this.pos.x - npc.root.position.x, this.pos.z - npc.root.position.z);
        ((npc.root.rotation.y += (want - npc.root.rotation.y) * Math.min(1, dt * 3)), npc.update(dt));
      }
      (this.interior.live29 ??= (() => {
        let list = [];
        this.interior.group.traverse((v) => {
          if (/^(rack|swim2|crawl|flutter|banc26|weed|fall|jetW|swim|flame|prop|spin|belt|bag)/.test(v.name)) list.push(v);
        });
        return list;
      })()).forEach((o) => {
        if ((o.name === 'rack' && (o.rotation.y += dt * 0.4), o.name === 'swim2')) {
          const u = o.userData;
          if (!u.tx || Math.hypot(u.tx - o.position.x, u.tz - o.position.z) < 0.15 || (u.wait -= dt) < -6) {
            const a = Math.random() * Math.PI * 2,
              r = Math.sqrt(Math.random());
            ((u.tx = u.cx + Math.cos(a) * u.rx * r),
              (u.tz = u.cz + Math.sin(a) * u.rz * r),
              (u.ty = u.y + (Math.random() - 0.5) * 0.35),
              (u.v = 0.15 + Math.random() * 0.45),
              (u.wait = Math.random() < 0.3 ? 0.6 + Math.random() * 1.6 : 0));
          }
          u.wait > 0
            ? ((u.wait -= dt), (u.cur = (u.cur ?? 0) * (1 - Math.min(1, dt * 2))))
            : (u.cur = (u.cur ?? 0) + (u.v - (u.cur ?? 0)) * Math.min(1, dt * 1.5));
          let z = Math.atan2(u.tx - o.position.x, u.tz - o.position.z) - o.rotation.y;
          ((z = Math.atan2(Math.sin(z), Math.cos(z))), (o.rotation.y += z * Math.min(1, dt * 2.2)));
          const sp = u.cur * (Math.cos(z) > 0 ? Math.cos(z) : 0.15);
          ((o.position.x += Math.sin(o.rotation.y) * sp * dt),
            (o.position.z += Math.cos(o.rotation.y) * sp * dt),
            (o.position.y += ((u.ty ?? u.y) - o.position.y) * Math.min(1, dt * 0.8)));
          const ex = (o.position.x - u.cx) / Math.max(0.1, u.rx),
            ez = (o.position.z - u.cz) / Math.max(0.1, u.rz),
            e = Math.hypot(ex, ez);
          (e > 1 && ((o.position.x = u.cx + (ex / e) * u.rx), (o.position.z = u.cz + (ez / e) * u.rz), (u.tx = 0)),
            (o.rotation.z = Math.sin(this.t * (4 + u.cur * 8) + u.off * 9) * 0.06));
          // 22/12 : les poissons d'un même bassin s'écartent au lieu de se traverser (rayon tiré de leur boîte, voisins du même bassin)
          if (u.rad29 === undefined) {
            const sz = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
            u.rad29 = Math.max(0.08, Math.min(0.9, Math.max(sz.x, sz.z) * 0.38));
            u.mates29 = this.interior.live29.filter((v) => v !== o && v.name === 'swim2' && v.userData.cx === u.cx && v.userData.cz === u.cz);
          }
          for (const v of u.mates29) {
            const dx = o.position.x - v.position.x, dy = (o.position.y - v.position.y) * 1.6, dz = o.position.z - v.position.z, d = Math.hypot(dx, dy, dz), need = u.rad29 + (v.userData.rad29 ?? u.rad29);
            if (d < need && d > 1e-4) {
              const k = ((need - d) / d) * Math.min(1, dt * 3);
              o.position.x += dx * k; o.position.z += dz * k; o.position.y += (dy / 1.6) * k;
              if (Math.sin(o.rotation.y) * -dx + Math.cos(o.rotation.y) * -dz > 0) ((u.tx = 0), (u.ty = u.y + (dy >= 0 ? 0.25 : -0.25)));   // il nage vers l'autre : nouveau but, un peu plus haut ou plus bas
            }
          }
          const tail = o.getObjectByName('tail');
          tail && (tail.rotation.y = (tail.userData.rest24 ??= tail.rotation.y) + Math.sin(this.t * (6 + u.cur * 14) + u.off) * 0.39);
        } else if (o.name === 'crawl') {
          const u = o.userData;
          // 23/12 : deux insectes d'un même terrarium ne se chevauchent plus (ils s'écartent et changent de but)
          u.mates23 ??= this.interior.live29.filter((v) => v !== o && v.name === 'crawl' && v.userData.x0 === u.x0 && v.userData.z0 === u.z0);
          for (const v of u.mates23) { const dx = o.position.x - v.position.x, dz = o.position.z - v.position.z, dd = Math.hypot(dx, dz); if (dd < 0.22 && dd > 1e-4) { const k = ((0.22 - dd) / dd) * Math.min(1, dt * 4); o.position.x += dx * k; o.position.z += dz * k; if (dd < 0.15) u.tx = 0; } }
          if (
            ((!u.tx || Math.hypot(u.tx - o.position.x, u.tz - o.position.z) < 0.04) &&
              ((u.tx = u.x0 + (Math.random() - 0.5) * u.w),
              (u.tz = u.z0 + (Math.random() - 0.5) * u.d),
              (u.wait = Math.random() < 0.5 ? Math.random() * 2.5 : 0)),
            u.wait > 0)
          )
            u.wait -= dt;
          else {
            let d = Math.atan2(u.tx - o.position.x, u.tz - o.position.z) - o.rotation.y;
            ((d = Math.atan2(Math.sin(d), Math.cos(d))),
              (o.rotation.y += d * Math.min(1, dt * 4)),
              Math.abs(d) < 0.6 && ((o.position.x += Math.sin(o.rotation.y) * u.sp * dt), (o.position.z += Math.cos(o.rotation.y) * u.sp * dt)));
          }
          const wl = o.getObjectByName('wl'),
            o_ = o.getObjectByName('wr');
          if (wl && o_) {
            const f = u.wait > 0 ? Math.sin(this.t * 2 + u.ph) * 0.25 : 0;
            ((wl.rotation.z = f), (o_.rotation.z = -f));
          }
        } else if (o.name === 'flutter') {
          const u = o.userData;
          {
            const wl = o.getObjectByName('wl'),
              wr = o.getObjectByName('wr');
            if (wl && wr) {
              const f = Math.sin(this.t * 14 + u.ph * 5) * 0.85;
              ((wl.rotation.z = f), (wr.rotation.z = -f));
            }
          }
          u.ph += dt * u.sp;
          const x = u.cx + Math.cos(u.ph) * u.rx + Math.sin(u.ph * 2.3) * 0.3,
            o_ = u.cz + Math.sin(u.ph * 1.3) * u.rz;
          ((o.rotation.y = Math.atan2(x - o.position.x, o_ - o.position.z)),
            o.position.set(x, u.cy + Math.sin(u.ph * 3.1) * 0.25 + Math.abs(Math.sin(this.t * 14 + u.ph)) * 0.04, o_));
        } else if (o.name === 'banc26') {
          o.rotation.y = Math.sin(this.t * 0.23) * 0.69;
          o.position.x = -14 + 2.6 * Math.sin(this.t * 0.26);
          o.rotation.z = 0.13 * Math.sin(this.t);
        } else if (o.name === 'weed') o.rotation.z = Math.sin(this.t * 1.1 + o.userData.ph) * 0.12;
        else if (o.name === 'fall') {
          const m = o.material;
          m.map && (m.map.offset.y = (this.t * 0.51) % 1);
        } else o.name === 'jetW' && (o.scale.y = 1 + Math.sin(this.t * 7 + o.userData.ph) * 0.08);
        if (o.name === 'swim') {
          const ph = this.t + (o.userData.swim ?? 0);
          (o.userData.ax === 'x' ? (o.position.x += Math.sin(ph) * dt * 0.15) : (o.position.z += Math.sin(ph) * dt * 0.15),
            (o.rotation.y = (o.userData.ry ?? Math.PI / 2) + Math.sin(ph) * 0.3));
        }
      });
    } else {
      this.chemins.tick(dt);
      this.safe('vie des habitants', () => this.vie.tick());
      this.safe('amitié', () => this.amitie.tick(dt));
      for (const n of this.npcs) this.safe('pnj', () => this.updateNPC(n, dt));
      if (
        (this.safe('animaux', () => {
          for (const x of this.animals) {
            const q = x.npc.quad;
            q && animateAnimal(q, x.npc.toy.root.position, dt, this.isNight());
          }
        }),
        this.safe('guide', () => this.updateGuide(dt)),
        !this.interior && this.started)
      ) {
        const c = toCell(this.pos.x, this.pos.z);
        if (!isFinite(this.pos.x + this.pos.z + this.pos.y) || c.i < -60 || c.j < -60 || c.i > W + 60 || c.j > H + 60 || this.pos.y < -6) {
          const q = this.island.standNear(toWorld(SPOTS.start.i, SPOTS.start.j).x, toWorld(SPOTS.start.i, SPOTS.start.j).z);
          (this.pos.copy(q), this.player.root.position.copy(q), this.ui.toast("Oups, retour sur l'île !"));
        }
      }
      if ((this.safe('bestioles', () => this.updateCritters(dt)), (this.homeCheckT -= dt), this.homeCheckT <= 0)) {
        this.homeCheckT = 20;
        for (const n of this.npcs) n.staff || (n.toy.root.visible = !this.isHome(n.id));
        this.safe('nouveau jour', () => { this.checkNewDay(); this.leverJour(); });
        this.safe('objets en attente', () => this.recevoirAttente());
        this.safe('bêtes hors saison', () => this.critterTimeCheck());
      }
      ((this.campCheckT -= dt), this.campCheckT <= 0 && ((this.campCheckT = 2), this.safe('campeurs', () => this.syncCampers())));
    }
    for (const [, r] of this.remotes) {
      r.toy.root.position.lerp(r.target, Math.min(1, dt * 10));
      let k = r.ry - r.toy.root.rotation.y;
      ((k = Math.atan2(Math.sin(k), Math.cos(k))),
        (r.toy.root.rotation.y += k * Math.min(1, dt * 10)),
        r.toy.update(dt),
        this.ui.placeLabel(r.label, r.toy.root.position, 1.35, this.camera),
        r.chat && ((r.chatT -= dt), this.ui.placeLabel(r.chat, r.toy.root.position, 1.75, this.camera), r.chatT <= 0 && (r.chat.remove(), (r.chat = undefined))));
    }
    (this.player &&
      this.safe('perso', () => {
        (this.player.update(dt),
          this.updateSilhouette(),
          this.ui.tickSelf(this.player.root.position, this.camera, dt),
          this.ui.tickHud(dt, this.player.anim.speed > 0.05 || !!this.fishing));
      }),
      this.safe('caméra', () => this.updateCamera(dt)),
      this.safe('fondu', () => this.fadeOccluders(dt)),
      this.sky.position.copy(this.camera.position),
      this.prep || (this.post ? this.post.render() : this.renderer.render(this.scene, this.camera)),
      this.prep ? (this.qT = 0) : this.qTick(),
      this.keepPrograms(),
      this.started &&
        (this.net.sendPresence({
          name: this.save.name,
          look: this.save.look,
          where: this.whereKey(),
          x: +this.pos.x.toFixed(2),
          y: +this.pos.y.toFixed(2),
          z: +this.pos.z.toFixed(2),
          ry: +this.facing.toFixed(2),
          speed: +this.player.anim.speed.toFixed(2),
          swim: this.swimming,
          action: this.player.anim.action,
          mood: this.player.mood,
          tool: this.interior ? 'none' : this.toolKey(),
          sit: !!this.player.anim.sit,
          lie: !!(this.seat as any)?.lie,
        }),
        this.updateHint()));
  }
  updateCritters(dt: number) {
    const running = this.player && this.player.anim.speed > 1.4;
    for (let n = this.bugs.length - 1; n >= 0; n--) {
      const b = this.bugs[n]; b.ph += dt; const m = b.mesh;
      if (b.flee > 0) { b.flee += dt; m.position.y += dt * 2.5; m.position.x += dt * 2; if (b.flee > 2.5) { this.scene.remove(m); this.bugs.splice(n, 1); } continue; }
      if (b.mode === 'air') { m.position.set(b.base.x + Math.sin(b.ph * 0.7) * 1.5, b.base.y + 0.9 + Math.sin(b.ph * 2) * 0.3, b.base.z + Math.cos(b.ph * 0.5) * 1.5); }
      else if (b.mode === 'eau') { const air = b.c.look.shape !== 'strider'; m.position.set(b.base.x + Math.sin(b.ph * 0.6) * 0.8, b.base.y + (air ? 0.5 + Math.sin(b.ph * 3) * 0.1 : 0), b.base.z + Math.cos(b.ph * 0.4) * 0.8); }
      else if (b.mode === 'plage') { const x = b.base.x + Math.sin(b.ph * 0.5) * 1.4, z = b.base.z + Math.sin(b.ph * 0.23) * 0.4; m.position.set(x, heightAt(x, z) + 0.02, z); }
      else if (b.mode === 'sol') { const x = b.base.x + Math.sin(b.ph * 0.3) * 1.2, z = b.base.z + Math.cos(b.ph * 0.2) * 1.2; m.position.set(x, heightAt(x, z) + 0.02 + Math.max(0, Math.sin(b.ph * 4)) * (b.c.look.shape === 'grasshopper' ? 0.15 : 0), z); }
      else { m.position.copy(b.base); if (b.mode === 'arbre') m.rotation.set(Math.PI / 2, Math.PI, 0); }   // sur un tronc : tête en haut, dos vers nous
      { const u = m.userData; if (u.lx !== undefined) { const dx = m.position.x - u.lx, dz = m.position.z - u.lz; if (dx * dx + dz * dz > 1e-7) { const want = Math.atan2(dx, dz) + (b.mode === 'plage' ? Math.PI / 2 : 0); /* regarde où il va ; le crabe marche de côté */ let a = want - m.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); m.rotation.y += a * Math.min(1, dt * 8); } } u.lx = m.position.x; u.lz = m.position.z; }
      const wl = m.getObjectByName('wl'), wr = m.getObjectByName('wr'); if (wl && wr && (b.mode === 'air' || b.mode === 'eau')) { wl.rotation.z = Math.sin(b.ph * 25) * 0.8; wr.rotation.z = -wl.rotation.z; }
      else if (wl && wr && /butterfly|moth/.test(b.c.look.shape)) { wr.rotation.z = 0.55 + Math.sin(b.ph * 2.4) * 0.5; wl.rotation.z = -wr.rotation.z; }   // posé : les ailes s'ouvrent et se ferment doucement
      if (running && m.position.distanceTo(this.pos) < 2.6) { b.flee = 0.01; }
    }
    for (const b of this.bugs) if (b.c.rare && b.c.rare < 0.5 && !b.mesh.userData.sp) { b.mesh.userData.sp = 1; }
    for (const f of this.fishSh) { if (f.target) continue; f.ph += dt; const am = f.kind === 'mer' ? 0.7 : 0.3; const x = f.base.x + Math.sin(f.ph * 0.4) * am, z = f.base.z + Math.cos(f.ph * 0.33) * am; const dx = x - f.mesh.position.x, dz = z - f.mesh.position.z; f.mesh.position.x = x; f.mesh.position.z = z; if (Math.abs(dx) + Math.abs(dz) > 1e-4) f.mesh.rotation.y = Math.atan2(dx, dz) + Math.PI; }
    this.updateBubbles(dt);
    this.growT = (this.growT ?? 0) - dt;
    if (this.growT <= 0 && this.island && !this.interior) { this.growT = 15;   // les plantes poussent pendant qu'on joue
      for (const t of [...this.island.things.values()]) if (t.type === 'plant' && t.data) { const v = t.data; const age = Date.now() - v.t;
        const st = v.kind === 'veg' ? (age > 20 * 60 * 1000 ? 2 : age > 10 * 60 * 1000 ? 1 : 0) : (age > 10 * 60 * 1000 ? 2 : 0);
        if (st !== (v.stage ?? 0)) { const { stage, ...raw } = v; this.island.applyEdit(t.key, raw); } }
    }
    this.respawnT -= dt;
    if (this.respawnT <= 0) {
      this.respawnT = this.isTwilight() ? 4 : 8; const se = seasonOf(), night = this.isNight(), th = this.theme?.id;
      const okC = (c: Critter) => (th ? (c.only === th || (!c.only && c.seasons.includes(se))) : (!c.only && c.seasons.includes(se))) && (!c.night || night) && hourOk(c, gameTime().h);
      if (this.fishSh.length < 24) this.spawnFish(FISH.filter(okC));
      if (this.bugs.length < (this.isTwilight() ? 26 : 18)) { const pool = BUGS.filter(okC); if (pool.length) this.spawnBug(pool); }
    }
  }
  alwaysDay = false;
  settings: { music: number; amb: number; sfx: number; quality: string; shadows: boolean; cam: number; alwaysDay: boolean; textSpeed: number; hints: boolean } = (() => { const d = { music: 60, amb: 70, sfx: 80, quality: 'auto', shadows: true, cam: 14, alwaysDay: false, textSpeed: 2, hints: false }; try { const s = { ...d, ...JSON.parse(localStorage.getItem('ile-reglages') || '{}') }; if (!s.hintsV2) { s.hints = false; s.hintsV2 = true; } return s; } catch { return d; } })();
  setSetting(k: string, v: any) { (this.settings as any)[k] = k === 'shadows' || k === 'alwaysDay' || k === 'hints' || k === 'clockAlways' || k === 'moneyAlways' ? !!v : v; try { localStorage.setItem('ile-reglages', JSON.stringify(this.settings)); } catch { /* */ } this.applySettings(); }
  applySettings() {
    const S = this.settings;
    ((this.sfx.musVol = S.music / 100), (this.sfx.ambVol = S.amb / 100), (this.sfx.sfxVol = S.sfx / 100), this.sfx.setVolumes());
    const Q = this.qEff();
    MATIERE.value = Q === 'basse' ? 0 : 1; // grain et relief fins du sol : seulement si la machine suit
    if ((this.resize(), this.sun)) {
      this.sun.castShadow = S.shadows;
      const m = Q === 'haute' ? 2048 : Q === 'moyenne' ? 1536 : 1024;
      this.sun.shadow.mapSize.x !== m && (this.sun.shadow.mapSize.set(m, m), this.sun.shadow.map?.dispose(), (this.sun.shadow.map = null));
    }
    (this.island?.decor && (this.island.decor.group.visible = Q !== 'basse'),
      (this.camDist = S.cam),
      (this.camH = S.cam * 0.52),
      (this.alwaysDay = S.alwaysDay));
    const key = Q;
    key !== this.postKey &&
      ((this.postKey = key), (this.post = key === 'basse' ? null : new Post(this.renderer, this.scene, this.camera, key === 'haute')), this.resize());
  }
  /** lampes posées : allumées la nuit (sauf si on les a éteintes), éteintes le jour */
  updateLamps(night) {
    for (const l of this.island.lamps) {
      const state = this.island.edits['lampoff:' + l.id],
        obj = this.island.objs.get(l.id),
        fire = /barbecue|feu_de_camp/.test(obj?.k),
        off = state === 1,
        on = fire ? (this.island.edits['fire22:' + l.id] ?? !obj.k.includes('barbecue')) : !off && (state === 2 || night > 0.35);
      l.light.intensity = on ? 7 * ((window as any).__lampMult ?? 1) * (state === 2 || fire ? 1 : Math.min(1, (night - 0.35) * 3)) : 0;
      for (const m of l.glow) {
        const mt = m.material;
        (mt as any).emissive && ((mt as any).emissive.setHex(16760944), ((mt as any).emissiveIntensity = off ? 0 : on ? 2.4 : 0.15));
      }
    }
    const dark = Math.max(0, Math.min(1, (night - 0.3) * 2));
    // toutes les lampes sont lues dans une seule carte de lumière (lueurs.ts) : plus aucune vraie lumière à calculer dehors
    if (!this.lueurs) { this.lueurs = new Lueurs(); this.scene.add(this.lueurs.group); }
    for (const l of this.island.lamps) l.light.visible = false;
    const o = toWorld(0, H - 1); this.lueurs.update(this.t, dark, () => this.island.lueurs(), this.island.cleLueurs(), o.x - 0.5, o.z - 0.5, W, H);
  }
  lueurs?: Lueurs; meteo?: Meteo; details?: DetailsVivants; oiseaux?: PetitsOiseaux;
  /** averse, neige, arc-en-ciel : ciel couvert, lumière plus douce et plus grise */
  updateMeteo(day: number, hor: THREE.Color, top: THREE.Color, u: any) {
    if (!this.meteo) { this.meteo = new Meteo(); this.scene.add(this.meteo.group); }
    const ile = this.theme ? (this.theme.ground === 'snow' ? 'hiver' : 'ete') : this.island.season;
    this.meteo.update(this.t, this.pos, this.camera.position, ile, day, !this.interior);
    if (!this.details) { this.details = new DetailsVivants(); this.scene.add(this.details.group); } this.details.update(this.t, this.pos, ile, day, !this.interior, this.island.buildings);
    if (!this.oiseaux) { this.oiseaux = new PetitsOiseaux(); this.scene.add(this.oiseaux.group); } this.oiseaux.update(this.t, this.pos, this.interior ? null : this.island, day, Math.max(METEO.pluie.value, METEO.neige.value) < 0.35);
    const g = Math.max(METEO.pluie.value, METEO.neige.value * 0.7), m = Math.max(g, METEO.mouille.value * 0.35), C = (x: number) => new THREE.Color(x);
    u.couv.value = m; u.phase.value = ((Date.now() / 86400000 - 10962.76) / 29.530588) % 1; u.arc.value = METEO.arc.value;
    if (m > 0.005) { const nuit = 0.16 + 0.84 * day;
      hor.lerp(C(0xb4c6d4).multiplyScalar(nuit), g * 0.8); top.lerp(C(0x7f9ab4).multiplyScalar(nuit), g * 0.85); u.hor.value.copy(hor); u.top.value.copy(top); u.lit.value.lerp(C(0xd3dde6).multiplyScalar(nuit), g * 0.8); u.shade.value.lerp(C(0x93a6b8).multiplyScalar(nuit), g * 0.8);
      (this.scene.background as THREE.Color).copy(hor); this.scene.fog!.color.copy(hor); this.sun.intensity *= 1 - 0.55 * g; this.sun.color.lerp(C(0xdde8f2), g * 0.6); this.hemi.intensity *= 1 + 0.12 * g; }
    METEO.ciel.value.copy(hor).lerp(top, 0.35);
  }
  updateLight() {
    const h = (window as any).__forceHour ?? (this.alwaysDay || this.interior ? 13 : gameTime().h),
      ss = (a, b, x) => {
        const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return t * t * (3 - 2 * t);
      },
      day = ss(5, 7.2, h) * (1 - ss(16.8, 19, h)),
      gold = Math.min(1, Math.exp(-Math.pow((h - 6.2) / 1, 2)) + Math.exp(-Math.pow((h - 17.8) / 1, 2))),
      night = 1 - day,
      C = (x) => new THREE.Color(x);
    if (this.interior) this.lueurs?.eteindre();
    if (this.interior)
      ((this.sun.intensity = 0.9),
        (this.hemi.intensity = 1.1),
        this.sun.color.set(16773336),
        this.hemi.color.set(16777215),
        this.hemi.groundColor.set(10141832),
        (this.renderer.toneMappingExposure = 1.35),
        this.post && (this.post.grade.uniforms.night.value = 0));
    else {
      ((this.sun.intensity = 0.62 + 1.78 * day * (1 - gold * 0.3) + 1.15 * gold * (1 - 0.55 * day)),
        (this.hemi.intensity = 1.28 - 0.13 * day + 0.12 * gold),
        this.sun.color.copy(C(11846911).lerp(C(16773336), day)).lerp(C(0xffa566), gold * 0.9),
        this.hemi.color.copy(C(0x8fa8f0).lerp(C(0xdcecff), day)).lerp(C(0xf4cfb6), gold * 0.62),
        this.hemi.groundColor.copy(C(0x46568c).lerp(C(0xa8c48c), day)).lerp(C(0xc89a90), gold * 0.5));
      const winter = this.island.season === 'hiver' || this.theme?.ground === 'snow',
        hor = C(2897254)
          .lerp(C(winter ? 0xd3ecfa : 0xb9e6fb), day)
          .lerp(C(0xffb48a), gold * 0.85),
        top = C(923192)
          .lerp(C(winter ? 0x5fb0ea : 0x3f9cec), day)
          .lerp(C(0x9a86d8), gold * 0.7);
      (this.scene.background.copy((hor as any)), this.scene.fog.color.copy(hor));
      const u = this.sky.material.uniforms;
      (u.hor.value.copy(hor),
        u.top.value.copy(top),
        u.lit.value.copy(C(0x6f7fae).lerp(C(0xffffff), day)).lerp(C(0xffd2b0), gold * 0.85),
        u.shade.value.copy(C(0x2c3a68).lerp(C(0xb4d2f0), day)).lerp(C(0xdc8aa8), gold * 0.8),
        (u.night.value = night),
        (u.t.value = this.t),
        (this.renderer.toneMappingExposure = 1.3),
        this.updateMeteo(day, hor, top, u),
        this.updateLamps(night),
        (GLASS.emissiveIntensity = 0.12 + 1.1 * night),
        (VITRE.emissiveIntensity = 0.38 + 0.75 * night),
        (VITRINE.emissiveIntensity = 0.16 + 0.44 * night),
        this.post && (this.post.grade.uniforms.night.value = 0.5 * night * (1 - 0.7 * gold)));
    }
    if (this.interior?.kind === 'musee') {
      this.hemi.intensity = Math.max(1.05, this.hemi.intensity);
      (this.scene.background as any).set(0x16333f);
      this.scene.fog.color.set(0x16333f);
    }
    if (this.interior?.kind === 'musee' && this.pos.x - INT_ORIGIN.x > 35) {
      this.hemi.color.set(0x94bbca);
      this.hemi.intensity = 0.48;
      this.sun.intensity = 0.69;
      this.sun.color.set(0xffcd94);
      (this.scene.background as any).set(0x16333f);
    }
    this.sky.visible = !this.interior;
    const sunH = ((h - 6) / 12) * Math.PI,
      up = night > 0.6 ? 0.75 : Math.max(0.18, Math.sin(Math.min(Math.PI, Math.max(0, sunH)))),
      az = night > 0.6 ? 0.6 : sunH,
      c = this.pos;
    (this.sun.position.set(c.x + Math.cos(az) * 22, c.y + 4 + up * 24, c.z + 10 + Math.sin(az) * 4), this.sun.target.position.copy(c));
    const step = 44 / this.sun.shadow.mapSize.x,
      v = this.sun.position.clone().sub(c).normalize(),
      right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), v).normalize(),
      up_ = new THREE.Vector3().crossVectors(v, right);
    for (const axis of [right, up_]) {
      let dist = axis.dot(c),
        gap = Math.round(dist / step) * step - dist;
      this.sun.position.addScaledVector(axis, gap);
      this.sun.target.position.addScaledVector(axis, gap);
    }
  }
  movePlayer(dt) {
    if ((this.seat as any)?.pod) {
      let I = (this.seat as any).pod;
      if (!I.parent?.parent?.parent) return this.standUp();
      if (I.userData.siege) {   // place assise prévue dans le modèle (dos d'un animal du carrousel, banquette d'une nacelle)
        I.updateWorldMatrix(true, false);
        this.pos.copy(I.userData.siege).applyMatrix4(I.matrixWorld);
        const v = new THREE.Vector3(0, 0, 1).transformDirection(I.matrixWorld);
        this.facing = Math.atan2(v.x, v.z);
        this.player.root.rotation.y = this.facing;
      } else {
        I.getWorldPosition(this.pos);
        this.pos.y -= 0.24;
        this.pos.z += 0.27;
      }
      this.player.root.position.copy(this.pos);
      return;
    }
    if (this.moveAnim) {
      const A = this.moveAnim;
      A.t += dt;
      const e = Math.min(1, A.t / A.dur),
        s = e * e * (3 - 2 * e);
      (this.pos.lerpVectors(A.from, A.to, s),
        (this.pos.y += Math.sin(e * Math.PI) * A.arc),
        this.player.root.position.copy(this.pos),
        e >= 1 && ((this.moveAnim = null), this.pos.copy(A.to), (A as any).after20?.()));
      return;
    }
    if (this.ui.blocking() || this.fishing || this.busy) {
      this.player.anim.speed = 0;
      return;
    }
    if (this.aim) {
      const K0 = this.keys,
        A = this.aim;
      ((K0.has('arrowleft') || K0.has('q') || K0.has('a')) && (A.yaw += dt * 1.4),
        (K0.has('arrowright') || K0.has('d')) && (A.yaw -= dt * 1.4),
        (K0.has('arrowup') || K0.has('z') || K0.has('w')) && (A.pitch = Math.min(1.35, A.pitch + dt * 0.9)),
        (K0.has('arrowdown') || K0.has('s')) && (A.pitch = Math.max(0.15, A.pitch - dt * 0.9)),
        (this.facing = A.yaw),
        (this.player.root.rotation.y = A.yaw),
        (this.player.anim.speed = 0));
      return;
    }
    let ix = 0,
      iz = 0;
    const K = this.keys;
    ((K.has('arrowup') || K.has('z') || K.has('w')) && (iz -= 1),
      (K.has('arrowdown') || K.has('s')) && (iz += 1),
      (K.has('arrowleft') || K.has('q') || K.has('a')) && (ix -= 1),
      (K.has('arrowright') || K.has('d')) && (ix += 1),
      this.joy.on && ((ix = this.joy.x), (iz = this.joy.y)));
    const len = Math.hypot(ix, iz);
    if (len < 0.1) {
      this.pushSeat29 = 0;
      this.pushDoor29 = 0;
    }
    if (this.seat)
      if (len > 0.1 && !(this.seat as any).release27) this.standUp();
      else {
        if (len <= 0.1) (this.seat as any).release27 = false;
        this.player.anim.speed = 0;
        return;
      }
    const run = K.has('shift') || (this.joy.on && len > 0.9),
      sp = len > 0.1 ? (run ? RUN : SPEED) * Math.min(1, len) * (this.buff40() === 'vitesse' ? 1.2 : 1) : 0;
    if (sp > 0) {
      const yw = this.interior ? this.roomYaw29 || 0 : this.camYaw,
        cy = Math.cos(yw),
        sy = Math.sin(yw),
        dx = (ix * cy + iz * sy) / Math.max(1, len),
        dz = (-ix * sy + iz * cy) / Math.max(1, len);
      let d = Math.atan2(dx, dz) - this.facing;
      ((d = Math.atan2(Math.sin(d), Math.cos(d))), (this.facing += d * Math.min(1, dt * 14)));
      const step = sp * (this.swimming ? 0.6 : 1) * dt;
      if (this.interior) {
        const swimOk = this.interior,
          tryI = (mx, mz) => {
            const nx = this.pos.x + mx - INT_ORIGIN.x,
              nz = this.pos.z + mz - INT_ORIGIN.z;
            return nz > swimOk.exitZ
              ? Math.abs(nx) < 1.5 && this.pos.y - INT_ORIGIN.y < 0.4 && dz > 0.35 && ((this.exitHold += dt), this.exitHold > 0.45)
                ? ((this.exitHold = 0), this.exitInterior(), true)
                : false
              : Math.abs(nx) > swimOk.w / 2 - 0.48 ||
                  nz < -swimOk.d / 2 + 0.48 ||
                  (nz > swimOk.d / 2 - 0.46 && Math.abs(nx) >= 1.5) ||
                  swimOk.solids.some((r) => nx > r.x0 - 0.27 && nx < r.x1 + 0.27 && nz > r.z0 - 0.27 && nz < r.z1 + 0.27) ||
                  (this.intNpc && Math.hypot(nx + INT_ORIGIN.x - this.intNpc.root.position.x, nz + INT_ORIGIN.z - this.intNpc.root.position.z) < 0.5)
                ? false
                : ((this.pos.x += mx), (this.pos.z += mz), true);
          },
          eh = this.exitHold;
        (tryI(dx * step, dz * step) || tryI(dx * step, 0) || tryI(0, dz * step),
          this.exitHold === eh && eh > 0 && dz <= 0.35 && (this.exitHold = 0),
          (this.pos.y = INT_ORIGIN.y));
      } else {
        const p = this.has('combi') && !!this.save.suitOn,
          tryMove = (mx, mz) => {
            const nx = this.pos.x + mx,
              nz = this.pos.z + mz,
              probe = this.island.canStand(nx + Math.sign(mx) * 0.25, nz + Math.sign(mz) * 0.25, this.pos.y, p, true),
              at = this.island.canStand(nx, nz, this.pos.y, p);
            for (const n of this.npcs) {
              if (!n.toy.root.visible) continue;
              const q = n.toy.root.position,
                d1 = Math.hypot(q.x - nx, q.z - nz);
              if (d1 < 0.62 && d1 < Math.hypot(q.x - this.pos.x, q.z - this.pos.z)) return false;
            }
            for (const [, r] of this.remotes) {
              if (!r.toy.root.visible) continue;
              const q = r.toy.root.position;
              if (Math.abs(q.y - this.pos.y) > 1) continue;
              const d1 = Math.hypot(q.x - nx, q.z - nz);
              if (d1 < 0.62 && d1 < Math.hypot(q.x - this.pos.x, q.z - this.pos.z)) return false;
            }
            // dehors : la carte de collisions empêche d'entrer dans les murs (on peut toujours sortir d'une zone pleine)
            const blk = (window as any).__ileBlk;
            return at.ok && probe.ok && !(blk && blk(nx, nz) && !blk(this.pos.x, this.pos.z))
              ? ((this.pos.x = nx),
                (this.pos.z = nz),
                (this.pos.y += (at.y - this.pos.y) * Math.min(1, dt * 18)),
                at.swim !== this.swimming && this.setSwim(at.swim),
                true)
              : false;
          };
        if (
          (tryMove(dx * step, dz * step) || tryMove(dx * step, 0) || tryMove(0, dz * step),
          !p && (this.save.tutoMer ?? 0) < (this.has('combi') ? 2 : 1) && !this.ui.dialogOpen)
        ) {
          const f = this.front(0.7),
            w = waterAt(f.x, f.z);
          w &&
            w.kind === 'mer' &&
            !this.island.decks.some((d) => this.pos.x > d.x0 - 1 && this.pos.x < d.x1 + 1 && this.pos.z > d.z0 - 1 && this.pos.z < d.z1 + 1) &&
            !this.island.canStand(f.x, f.z, this.pos.y, false).ok &&
            !this.island.canStand(this.pos.x, this.pos.z, this.pos.y, true).swim &&
            ((this.save.tutoMer = this.has('combi') ? 2 : 1),
            this.persist(),
            this.ui.say(
              'Astuce',
              this.has('combi')
                ? "Pour aller dans la mer, mets d'abord ta combinaison : ouvre la roue des outils et choisis « Mettre la combinaison »."
                : "La mer est profonde ! Pour nager et plonger, il te faut la combinaison avec son masque. Tu la trouveras dans les articles spéciaux de la boutique, puis tu l'enfiles depuis la roue des outils.",
              null,
            ));
        }
      }
    } else if (!this.interior) {
      const at = this.island.canStand(this.pos.x, this.pos.z, this.pos.y, true);
      at.ok && (this.pos.y += (at.y - this.pos.y) * Math.min(1, dt * 18));
    }
    if (len > 0.1 && !this.deco && !this.placing && !this.swimming && !this.seat) {
      let spot = this.interior ? null : this.nearSeat27(),
        key = spot?.id;
      if (this.interior) {
        let p = this.pos,
          scores = Infinity;
        for (let b of [...(this.interior.benches || []), ...(this.interior.furnGroup?.children || [])]) {
          if (!/banc|pique|chair|fauteuil|tabouret|chaise|sofa|canape|couch|bench|bed|lit/.test(b.userData.furn?.id || '')) continue;
          b.updateWorldMatrix(true, true);
          let box = new THREE.Box3().setFromObject(b),
            v = box.clampPoint(p, new THREE.Vector3()).sub(p);
          v.y = 0;
          if (v.length() < 0.48 && v.length() < scores && v.x * Math.sin(this.facing) + v.z * Math.cos(this.facing) > 0.02) {
            key = b.uuid;
            scores = v.length();
          }
        }
      } else if (spot) {
        let v = spot.box22.clampPoint(this.pos, new THREE.Vector3()).sub(this.pos);
        v.y = 0;
        if (v.length() > 0.43 || v.x * Math.sin(this.facing) + v.z * Math.cos(this.facing) < 0.08) key = null;
      }
      if (key) {
        this.pushSeat29 = this.target29 === key ? (this.pushSeat29 || 0) + Math.min(0.08, dt) : 0;
        this.target29 = key;
        if (this.pushSeat29 > 0.43 && this.useSeat()) return;
      } else this.pushSeat29 = 0;
    }
    ((this.player.anim.speed = (sp / SPEED) * (sp > 0 ? 1 : 0)),
      (this.player.anim.swim = this.swimming),
      this.player.root.position.copy(this.pos),
      (this.player.root.rotation.y = this.facing),
      this.placing && this.updateGhost(),
      this.deco && this.updateDecoGhost(),
      this.updateDecoRing(),
      this.t % 3 < dt && this.persist());
  }
  /** mettre / retirer la combinaison de plongée (roue des outils) */
  toggleSuit() { if (!this.has('combi')) return; const S = this.save as any; if (this.swimming) return this.ui.toast('Sors de l\'eau pour enlever la combinaison.'); S.suitOn = !S.suitOn; this.player.setWetsuit(S.suitOn); if (S.suitOn) this.player.setTool('none'); else this.player.setTool(this.toolKey()); this.sfx.play('pop'); this.ui.toast(S.suitOn ? '🤿 Combinaison mise : tu peux aller dans la mer.' : '🤿 Combinaison retirée.'); this.persist(); }
  setSwim(on: boolean) { this.swimming = on; this.player.setWetsuit(on || !!(this.save as any).suitOn); if (on) { this.player.setTool('none'); this.sfx.play('splash'); } else this.player.setTool(this.toolKey()); }
  collectDrops() {
    for (let n = this.island.drops.length - 1; n >= 0; n--) { const d: any = this.island.drops[n]; if (d.t < 1) continue; if (Math.hypot(d.mesh.position.x - this.pos.x, d.mesh.position.z - this.pos.z) > 0.8) continue;
      if (String(d.key ?? '').includes(':') && this.where === 'home' && this.duo()) {
        // à deux : on demande d'abord à l'île si personne ne l'a ramassé avant nous (rien n'est donné deux fois)
        if (d.claim) continue; if (!isPouf(d.id) && !this.bagRoom(Array(d.n).fill(d.id))) { this.give(d.id, d.n); continue; }
        d.claim = 1; const D = d;
        this.net.op('pick', { k: D.key }).then((ok) => {
          const i = this.island.drops.indexOf(D); if (i >= 0) { this.island.scene.remove(D.mesh); this.island.drops.splice(i, 1); }
          if (ok === false) return;
          this.net.emote({ pick: D.key });
          if (isPouf(D.id)) { this.save.money += D.n; this.sfx.play('coin'); (window as any).__ilePickup?.('__poufs', D.n); this.ui.refresh(); this.persist(); } else { this.donner(D.id, D.n); this.sfx.play('pop'); }
        });
        this.player.act('pickup'); continue;
      }
      if (isPouf(d.id)) { this.save.money += d.n; this.sfx.play('coin'); (window as any).__ilePickup?.('__poufs', d.n); this.ui.refresh(); }
      else { if (!this.give(d.id, d.n)) continue; this.sfx.play('pop'); }
      this.island.scene.remove(d.mesh); this.island.drops.splice(n, 1); this.player.act('pickup'); }
  }
  aim: { yaw: number; pitch: number; el: HTMLElement } | null = null;
  aimDir() { const A = this.aim!; return new THREE.Vector3(Math.sin(A.yaw) * Math.cos(A.pitch), Math.sin(A.pitch), Math.cos(A.yaw) * Math.cos(A.pitch)); }
  /** lance-pierre : on garde Espace appuyé → la caméra regarde le ciel avec un viseur ; on relâche → tir */
  startAim() {
    let yaw = this.facing, pitch = 0.45; const b = this.balloon; if (b) { const dx = b.mesh.position.x - this.pos.x, dz = b.mesh.position.z - this.pos.z; yaw = Math.atan2(dx, dz); pitch = Math.max(0.15, Math.min(1.3, Math.atan2(b.mesh.position.y + 0.6 - this.pos.y - 1.5, Math.hypot(dx, dz)))); }
    const el = document.createElement('div'); el.className = 'viseur'; el.innerHTML = '<div class="vc"></div><div class="vt">Flèches / ZQSD : viser · relâche Espace : tirer</div>'; document.body.appendChild(el);
    this.aim = { yaw, pitch, el }; this.player.act('raise'); this.ui.setHint('');
  }
  releaseAim() {
    const A = this.aim; if (!A) return; A.el.remove(); const d = this.aimDir(); this.aim = null; this.shoot(d);
  }
  /** lance-pierre : tir dans la direction visée (ou vers le haut, devant soi) */
  shoot(dir?: THREE.Vector3) {
    // vrai tir : le caillou part dans la direction visée (vers le haut, un peu devant), ralentit et retombe ; il ne crève le ballon qu'en le touchant
    this.player.act('shoot'); this.sfx.play('whoosh');
    const stone = P.sph(P.M(0x8a8a96), 0, 0, 0, 0.05); const p = this.pos.clone().add(new THREE.Vector3(Math.sin(this.facing) * 0.25, 1.25, Math.cos(this.facing) * 0.25)); stone.position.copy(p); this.scene.add(stone);
    const d = (dir ?? new THREE.Vector3(Math.sin(this.facing) * 0.22, 1, Math.cos(this.facing) * 0.22)).clone().normalize(); const v = d.multiplyScalar(17);
    let last = performance.now(), age = 0;
    const fly = () => {
      const now = performance.now(), dt = Math.min(0.04, (now - last) / 1000); last = now; age += dt;
      v.y -= 9.8 * dt; stone.position.addScaledVector(v, dt);
      const b = this.balloon; if (b && stone.position.distanceTo(b.mesh.position.clone().add(new THREE.Vector3(0, 0.6, 0))) < 0.75) { this.scene.remove(stone); this.popBalloon(true); return; }
      if (age < 3 && stone.position.y > this.pos.y - 1) requestAnimationFrame(fly); else this.scene.remove(stone);
    };
    requestAnimationFrame(fly);
  }
  updateBalloon(dt) {
    if (((this.balloonT -= dt), !this.balloon && this.balloonT <= 0)) {
      let route = null;
      for (let k = 0; k < 20; k++) {
        let z = this.pos.z + (Math.random() - 0.5) * 16,
          start = null;
        for (let x = this.pos.x - 18; x < this.pos.x + 18; x += 0.5) {
          let cell = this.island.cellAt(x, z);
          if (!cell || cell === 'sea') {
            start = null;
            continue;
          }
          start ??= x;
          if (x - start >= 9 && (!route || route.end - route.x < x - start)) route = { x: start, end: x, z, y: 6 };
        }
      }
      if (!route) {
        this.balloonT = 8;
        return;
      }
      route.mesh = balloon();
      this.scene.add(route.mesh);
      this.balloon = route;
    }
    if (this.balloon) {
      let b = this.balloon;
      b.x += dt * 0.38;
      b.mesh.position.set(b.x, b.y + Math.sin(this.t * 0.9) * 0.25, b.z);
      b.mesh.rotation.z = Math.sin(this.t * 0.9) * 0.07;
      if (b.x > (b as any).end || this.island.cellAt(b.x, b.z) === 'sea') {
        this.scene.remove(b.mesh);
        this.balloon = null;
        this.balloonT = 60 + Math.random() * 60;
      }
    }
  }
  popBalloon(fromShot = false) {
    if (!this.balloon) { this.ui.toast('Aucun ballon en vue…'); return; }
    const b = this.balloon; if (!fromShot) { this.ui.toast('Sors le lance-pierre et vise le ballon quand il passe !'); return; }
    this.scene.remove(b.mesh); this.balloon = null; this.balloonT = 90; this.sfx.play('pop'); this.ui.toast('Pan ! Le cadeau tombe…');
    const pool = ['cadeau', 'or', 'fer', 'o_lampadaire', 'f_lamp_table', 'f_cactus_medium_A', 'graine_violette', 'o_buisson_fleuri'];
    void pool; const it = 'cadeau'; const to = new THREE.Vector3(b.x, 0, b.z); const st = this.island.canStand(to.x, to.z, heightAt(to.x, to.z), false); const land = st.ok ? to : this.front(1.2); land.y = heightAt(land.x, land.z) + 0.1;
    const g = P.balloon(); g.scale.setScalar(0.6); this.island.drop(it, new THREE.Vector3(b.x, b.y, b.z), land); const d: any = this.island.drops[this.island.drops.length - 1]; d.slow = true;
  }
  updateNPC(n: NPC, dt: number) {
    const T = n.toy; if (!T.root.visible) return;
    if (n.staff) { T.anim.speed = 0; if (this.started) { const d = this.pos.distanceTo(T.root.position); if (d < 6) { const want = Math.atan2(this.pos.x - T.root.position.x, this.pos.z - T.root.position.z); T.root.rotation.y += (want - T.root.rotation.y) * Math.min(1, dt * 3); } } T.update(dt); return; }
    if (this.ui.talkingTo === T) { T.anim.speed = 0; T.update(dt); return; }
    n.wait -= dt;
    if (!n.target && n.wait <= 0) {
      for (let tries = 0; tries < 8; tries++) {
        const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 7;
        const q = this.chemins.proche(n.home.x + Math.cos(a) * r, n.home.z + Math.sin(a) * r, 0.6);
        if (q) { n.target = q; break; }
      }
      n.wait = 2 + Math.random() * 5;
      if (Math.random() < 0.25) T.setMood((['happy', 'sleepy', 'surprised', 'love', 'smile'] as Mood[])[Math.floor(Math.random() * 5)], 2);
    }
    // marche avec recherche de chemin (chemins.ts) : contourne les obstacles et les gens
    if (n.target) this.chemins.marche(n, dt, (n as any).quad ? 0.35 + ((n as any).quad.userData?.stride ?? 0.3) * 1.3 : 1.5);
    else T.anim.speed = 0;
    T.update(dt);
  }
  topH = 26;
  mouseXY: [number, number] | null = null;
  aimTop(cx: number, cy: number) {
    this.mouseXY = [cx, cy];
    const r = this.canvas.getBoundingClientRect(); const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, this.camera); let y = this.pos.y; let hit = new THREE.Vector3();
    for (let k = 0; k < 4; k++) { const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y); if (!rc.ray.intersectPlane(pl, hit)) return; y = Math.max(SEA_Y, heightAt(hit.x, hit.z)); }
    this.cursor = hit.clone(); this.cursor.y = y;
  }
  /** Intérieurs : cache les murs (et ce qui est accroché dedans, hors de la pièce) qui sont entre la caméra et la pièce. */
  /** (22/12, 7.2) activité de la mairie : chaque jour, un défi d'apporter quelques objets de l'île contre des Poufs (une fois par jour) */
  /** note de l'île (7.2) : 1 à 5 étoiles selon fleurs, arbres, herbes folles, décor, lumières, chemins, habitants ; conseil sur le point le plus faible ; récompense quand la note monte */
  noteIle() {
    const T: Record<string, number> = {}; for (const x of this.island.things.values()) T[x.type] = (T[x.type] || 0) + 1;
    const habitants = this.island.buildings.filter((b) => b.kind === 'house' && b.villager).length, objs = this.island.objs.size, lamps = this.island.lamps.length;
    const tr = T.tree || 0, crit: [number, string][] = [
      [Math.min(1, (T.flower || 0) / 60), 'Plante plus de fleurs : les visiteurs adorent les massifs colorés.'],
      [tr < 50 ? tr / 50 : tr > 180 ? Math.max(0, 1 - (tr - 180) / 120) : 1, tr < 50 ? 'Plante quelques arbres : l\'île manque d\'ombre.' : 'Il y a beaucoup d\'arbres : dégage un peu pour qu\'on puisse se promener.'],
      [1 - Math.min(1, (T.weed || 0) / 40), 'Arrache les herbes folles : elles donnent un air négligé.'],
      [Math.min(1, objs / 40), 'Pose plus de décor dehors : bancs, clôtures, fontaines, jardinières.'],
      [Math.min(1, lamps / 8), 'Ajoute des lampadaires : l\'île est bien sombre la nuit.'],
      [Math.min(1, (T.path || 0) / 60), 'Trace des chemins entre les maisons et les bâtiments.'],
      [Math.min(1, habitants / 6), 'Invite de nouveaux habitants : l\'île sera plus vivante.'],
    ];
    const avg = crit.reduce((a, c) => a + c[0], 0) / crit.length, stars = Math.max(1, Math.min(5, Math.round(1 + avg * 4)));
    const weak = crit.slice().sort((a, b) => a[0] - b[0])[0];
    // la récompense est pour l'île : à deux, elle n'est donnée qu'une fois (meilleure note gardée dans l'état partagé)
    const best = Math.max((this.save as any).note72 ?? 1, (this.shared as any).note72 ?? 1), gain = stars > best ? (stars - best) * 1000 : 0;
    let txt = `Note de l'île : ${stars} étoile${stars > 1 ? 's' : ''} sur 5. `;
    txt += stars === 5 ? 'C\'est parfait ! L\'île est magnifique, tout le monde en parle.' : 'Conseil : ' + weak[1];
    if (gain) { (this.save as any).note72 = stars; (this.shared as any).note72 = stars; this.pushShared(); this.save.money += gain; this.sfx.play('coin' as any); this.persist(); this.ui.refresh(); txt += ` Pour te remercier d'avoir embelli l'île : ${gain.toLocaleString('fr-FR')} Poufs.`; }
    this.ui.say('Note de l\'île', txt, null, gain ? 'happy' : 'smile');
  }
  defiDuJour() {
    const L: [string, number][] = [['branche', 6], ['bois', 5], ['pierre', 4], ['coquillage', 5], ['pomme', 4], ['orange', 4], ['peche', 4], ['fraise', 6]];
    const r = rngFrom('defi' + this.seed + today());
    const [id, n] = L[Math.floor(r() * L.length)];
    const it = itemDef(id), name = it?.name ?? id, prize = 600 + n * 150;
    const daily = (this.save.daily ??= {});
    if (daily.defi22) return this.ui.say('Défi du jour', `Bravo, le défi d'aujourd'hui est réussi ! Reviens demain pour un nouveau défi.`, null, 'happy');
    const have = this.count(id);
    const txt = `Aujourd'hui, la mairie a besoin de ${n} × ${name}. Récompense : ${prize.toLocaleString('fr-FR')} Poufs. Tu en as ${have}.`;
    if (have < n) return this.ui.say('Défi du jour', txt + ' Reviens quand tu les as !', null, 'smile');
    this.ui.say('Défi du jour', txt, null, 'happy', [
      ['Donner', () => {
        if (!this.take(id, n)) return;
        daily.defi22 = 1;
        this.save.money += prize;
        this.sfx.play('coin' as any);
        this.persist();
        this.ui.refresh();
        this.ui.say('Mme Brindille', `Merci beaucoup ! Voici ${prize.toLocaleString('fr-FR')} Poufs. L'île te remercie.`, this.intNpc, 'happy');
      }],
      ['Plus tard', () => {}],
    ]);
  }
  cutWalls() {
    const I = this.interior; if (!I || !I.group) return;
    if (I.cut22 === undefined) {
      const L: { o: THREE.Object3D; side: string }[] = [], hw = I.w / 2, hd = I.d / 2, bb = new THREE.Box3(), c = new THREE.Vector3(), sz = new THREE.Vector3();
      I.group.updateMatrixWorld(true);
      I.group.traverse((o: any) => {
        if (!o.isMesh || (I.furnGroup && (o === I.furnGroup || I.furnGroup.getObjectById?.(o.id)))) return;
        bb.setFromObject(o); bb.getCenter(c); bb.getSize(sz); c.sub(INT_ORIGIN);
        if (sz.y < 1.2) return;   // seulement ce qui est haut (murs, piliers) ; pas le sol, l'herbe ni le muret
        // seulement ce qui est collé au mur (≤ 0,8 m dehors) : un lampadaire du jardin plus loin n'est pas un mur
        const near = (v: number, h: number) => v > h - 0.02 && v < h + 0.8;
        const side = near(c.x, hw) && sz.x < 0.6 ? 'xp' : near(-c.x, hw) && sz.x < 0.6 ? 'xn' : near(c.z, hd) && sz.z < 0.6 ? 'zp' : near(-c.z, hd) && sz.z < 0.6 ? 'zn' : '';
        side && L.push({ o, side });
      });
      I.cut22 = L;
    }
    const cx = this.camera.position.x - INT_ORIGIN.x, cz = this.camera.position.z - INT_ORIGIN.z, hw = I.w / 2, hd = I.d / 2;
    for (const { o, side } of I.cut22) o.visible = !(side === 'xp' ? cx > hw : side === 'xn' ? cx < -hw : side === 'zp' ? cz > hd : cz < -hd);
  }
  updateCamera(dt) {
    const target = this.player ? this.player.root.position : new THREE.Vector3(0, 0, 0);
    if (this.interior) {
      let m = this.interior.kind === 'musee',
        x = target.x - INT_ORIGIN.x,
        up = m && x > 35,
        yaw = this.roomYaw29 || 0,
        zoom = this.roomZoom29 || 1,
        dist = (up ? 11 : m ? 7.2 : 7.8) * zoom;
      let height = up ? 5.7 : m ? 4.7 : 6.7,
        focus = up ? 1.92 : 1.04;
      this.player.root.visible = true;
      this.side22 = 1;
      if (m) {
        let room = this.interior;
        let active = x < -42 ? 1 : up ? 2 : 0;
        room.zones33.forEach((v, i) => (v.visible = i === active));
        room.south33.visible = Math.cos(yaw) < -0.05;
        if (room.southUp) room.southUp.visible = Math.cos(yaw) < -0.05;
        this.scene.fog.color.set(0x16333f);
      }
      let cam = this.camera;
      if (m) {
        let garden = x < -42,
          lo = garden ? -71.25 : up ? 36 : -35,
          hi = garden ? -48.6 : up ? 112 : 28;
        let pad = Math.min((hi - lo) / 3.2, dist * 0.56 * cam.aspect),
          cx = Math.max(lo + pad, Math.min(hi - pad, x)),
          z = target.z - INT_ORIGIN.z;
        let fx = x + (cx - x) * 0.67,
          fz = Math.max(-3.15, Math.min(3.55, z));
        let sx = Math.sin(yaw),
          sz = Math.cos(yaw),
          blend = Math.min(1, Math.abs(sx) * 2);
        fx += (x - fx) * blend;
        fz += (z - fz) * blend;
        let travel = dist,
          limit = (margin, rate) => {
            if (rate > 0.001) travel = Math.min(travel, Math.max(0.13, margin / rate));
          };
        if (!garden) {
          limit(hi - fx - 0.25, sx);
          limit(fx - lo - 0.25, -sx);
          limit(fz + 6.6, -sz);
          if (!up) {
            for (let plane of [-7, 7]) if ((plane - fx) * sx > 0 && Math.abs(z) > 1.24) limit(Math.abs(plane - fx) - 0.22, Math.abs(sx));
          } else if ((86 - fx) * sx > 0) {
            // Cloison entre la galerie des fossiles et la salle des statues (x = 86) :
            // la caméra tournée ne doit pas passer derrière ce mur.
            limit(Math.abs(86 - fx) - 0.4, Math.abs(sx));
          }
        }
        let lift = Math.sqrt(Math.max(0, dist * dist - travel * travel));
        dist = travel;
        height = Math.hypot(height * zoom - focus, lift) / zoom + focus / zoom;
        if (travel < 0.7) {
          fx = x;
          fz = z;
        }

        cam.position.set(INT_ORIGIN.x + fx + Math.sin(yaw) * dist, target.y + height * zoom, INT_ORIGIN.z + fz + Math.cos(yaw) * dist);
        cam.lookAt(INT_ORIGIN.x + fx, target.y + focus, INT_ORIGIN.z + fz);
        cam.near = 0.075;
        cam.fov = 49;
        cam.updateProjectionMatrix();
        return;
      }
      cam.position.set(target.x + Math.sin(yaw) * dist, target.y + height * zoom, target.z + Math.cos(yaw) * dist);
      cam.lookAt(target.x, target.y + focus, target.z);
      // 22/12 : avant, le plan de coupe avant de la caméra était placé 2,55 m devant le personnage pour cacher les murs ;
      // il coupait aussi les meubles et étagères en bas de l'écran quand on montait vers le fond de la pièce.
      // Maintenant : coupe minimale, et seuls les murs situés du côté de la caméra sont cachés (vue en coupe).
      const near = 0.2;
      this.safe('murs en coupe', () => this.cutWalls());
      if (cam.near !== near || cam.fov !== 44) {
        cam.near = near;
        cam.fov = 44;
        cam.updateProjectionMatrix();
      }
      return;
    }
    if (this.side22) {
      this.camera.near = 0.3;
      this.camera.fov = 38;
      this.camera.updateProjectionMatrix();
      this.camera.position.set(target.x, target.y + 7, target.z + 8);
    }
    this.side22 = 0;
    this.view22 = false;
    if (this.aim && this.player) {
      // 22/12 : caméra derrière l'épaule droite, plus large et plus basse : on voit la tête, les bras levés, le lance-pierre et l'élastique,
      // et le viseur est posé là où partira la pierre (projection du point visé), au lieu d'une caméra qui ne montre que le ciel ;
      // la caméra monte moins que le tir (lp) : le perso reste dans l'image, le viseur aussi
      const A = this.aim, d = this.aimDir(), sy = Math.sin(A.yaw), cy = Math.cos(A.yaw),
        eye = new THREE.Vector3(target.x - sy * 3.6 + cy * 1.0, target.y + 1.6, target.z - cy * 3.6 - sy * 1.0),
        lp = Math.max(A.pitch * 0.15, A.pitch - 0.45), look = new THREE.Vector3(Math.sin(A.yaw) * Math.cos(lp), Math.sin(lp), Math.cos(A.yaw) * Math.cos(lp)),
        cam = this.camera;
      cam.position.lerp(eye, Math.min(1, dt * 8)); cam.lookAt(target.x + look.x * 8, target.y + 0.9 + look.y * 8, target.z + look.z * 8);   // regard vers un point 8 m devant le perso : on le voit de trois quarts dos, bras et lance-pierre compris
      if (Math.abs(cam.fov - 58) > 0.05) { cam.fov += (58 - cam.fov) * Math.min(1, dt * 8); cam.updateProjectionMatrix(); }
      const hit = new THREE.Vector3(target.x, target.y + 1.25, target.z).addScaledVector(d, 22).project(cam), vc = A.el.querySelector('.vc') as HTMLElement | null;
      if (vc && hit.z < 1) { vc.style.left = ((hit.x + 1) * 50).toFixed(2) + '%'; vc.style.top = ((1 - hit.y) * 50).toFixed(2) + '%'; }
      return;
    }
    if (Math.abs(this.camera.fov - 38) > 0.05) { this.camera.fov += (38 - this.camera.fov) * Math.min(1, dt * 6); this.camera.updateProjectionMatrix(); }
    const mode = this.interior ? 'iso' : this.camMode;
    if ((this.player && (this.player.root.visible = mode !== 'fps'), mode === 'tps')) {
      const want = new THREE.Vector3(target.x + Math.sin(this.camYaw) * 6.2, target.y + 2.7, target.z + Math.cos(this.camYaw) * 6.2),
        gh = heightAt(want.x, want.z);
      want.y < gh + 0.8 && (want.y = gh + 0.8);
      this.safe('caméra épaule', () => this.camWall(target, want, dt));
      (this.camera.position.lerp(want, Math.min(1, dt * 6)), this.camera.lookAt(target.x, target.y + 1.1, target.z));
      return;
    }
    if (mode === 'fps') {
      // en dialogue, la vue à la première personne se tourne vers la personne qui parle (sinon on ne voyait qu'un mur)
      const tt: any = this.ui.dialogOpen ? (this.ui as any).talkingTo : null;
      if (tt?.root) { const want = Math.atan2(target.x - tt.root.position.x, target.z - tt.root.position.z); this.camYaw += Math.atan2(Math.sin(want - this.camYaw), Math.cos(want - this.camYaw)) * Math.min(1, dt * 6); this.camPitch *= 1 - Math.min(1, dt * 6); }
      const eye = new THREE.Vector3(target.x, target.y + 1.05, target.z);
      this.camera.position.lerp(eye, Math.min(1, dt * 12));
      const fx = -Math.sin(this.camYaw),
        fz = -Math.cos(this.camYaw);
      ((this.facing = Math.atan2(fx, fz)),
        this.camera.lookAt(this.camera.position.x + fx, this.camera.position.y + Math.tan(this.camPitch), this.camera.position.z + fz));
      return;
    }
    if (this.topView && !this.interior) {
      const c = target;
      this.topH = Math.max(12, Math.min(48, this.topH));
      const want = new THREE.Vector3(c.x, target.y + this.topH, c.z + this.topH * 0.12);
      (this.camera.position.lerp(want, Math.min(1, dt * 5)),
        this.camera.lookAt(c.x, target.y, c.z),
        this.camera.updateMatrixWorld(),
        this.mouseXY && this.aimTop(this.mouseXY[0], this.mouseXY[1]));
      return;
    }
    const low = !this.interior && mode === 'bas',   // vue normale basse : plus loin à l'horizontale, moins haut, on regarde vers l'horizon
      k = Math.max(1, Math.min(1.9, 1.25 / (innerWidth / innerHeight))),
      dist = this.interior ? (this.interior.camFull ? 13 : 11) : low ? this.camDist * 0.8 : this.camDist,
      hgt = this.interior ? (this.interior.camFull ? 7.5 : 5) : low ? this.camDist * 0.26 : this.camH,
      yaw = this.interior ? 0 : this.camYaw,
      cx = target.x + Math.sin(yaw) * dist * 0.62 * k,
      cz = target.z + Math.cos(yaw) * dist * 0.62 * k,
      want = new THREE.Vector3(cx, target.y + hgt * k, cz),
      lead21 = this.interior && !this.interior.camFull ? Math.max(0, target.z - INT_ORIGIN.z - this.interior.d / 2 + 2.42) : 0;
    want.z -= lead21;
    // personnage déplacé d'un coup (téléportation, voyage, sortie d'un bâtiment) : la caméra se pose tout de suite à sa place
    // au lieu de glisser pendant plusieurs secondes à travers le décor (les bots mesuraient ce glissement comme un « saut »)
    const tp = this.camPrevT.distanceTo(target) > 4; this.camPrevT.copy(target);
    if (tp) { this.camClearN = 0; this.camObsT = 0; }
    const w0 = want.clone();
    if (!this.interior) this.safe('caméra libre', () => this.camClear(target, want, dt, low ? 6 : 2.5));
    if (tp && !this.interior) { this.camPull = this.camNeed; this.camClearN = 1; want.copy(w0); this.safe('caméra libre', () => this.camClear(target, want, dt, low ? 6 : 2.5)); }
    if (low) this.safe('caméra sol', () => this.camGround(target, want));
    if (tp && !this.interior) this.camera.position.copy(want);
    // même lissage qu'avant à 60 images/s, mais compté en temps réel : sur un PC lent la caméra ne traîne plus derrière la souris
    const nowL = performance.now(), rdtL = Math.min(0.25, Math.max(dt, (nowL - (this.camLerpT || nowL)) / 1000)); this.camLerpT = nowL;
    (this.interior && !this.interior.camFull && (want.x = INT_ORIGIN.x + (target.x - INT_ORIGIN.x) * 0.6),
      this.camera.position.lerp(want, 1 - Math.exp(-rdtL * 5)),
      this.camera.lookAt(
        this.interior && !this.interior.camFull ? INT_ORIGIN.x + (target.x - INT_ORIGIN.x) * 0.6 : target.x,
        target.y + (low ? 1.25 : 0.6),
        target.z - (this.interior ? 0.8 : 0) - lead21,
      ));
  }
  /** Caméra qui ne se laisse plus cacher le personnage par un BÂTIMENT (sans transparence).
   *  22/12, avis de la créatrice : « elle bloque mes mouvements de caméra à cause des nombreux obstacles ».
   *  Donc : seuls les bâtiments comptent (les arbres et petits obstacles ne déplacent plus la caméra, la silhouette
   *  montre le personnage derrière eux) ; dès qu'elle tourne ou zoome, c'est elle qui commande (l'aide s'efface
   *  et ne revient que 2,5 s après son dernier geste) ; l'aide est douce et limitée. */
  private camObs: THREE.Box3[] = []; private camObsT = 0; private camObsIsl: any = null; camPull = 0; camWallD = 99;
  private camLast = { yaw: 0, dist: 0, mode: '' }; private camTouch = 0;
  /** vrai pendant 2,5 s après que la joueuse a tourné ou zoomé la caméra */
  camInputT = -1e9;   // dernier geste (rotation, molette, pincer) : l'aide anti-toit se tait 2,5 s
  camRotT = -1e9;     // 23/12 : essai « aide active pendant la rotation » retiré (mesure des bots : sauts de 3 m et caméra sous le ponton)
  camManual() {
    // 22/12 soir : seulement un vrai geste (souris, molette, doigt). Avant, tout changement de camYaw / camDist comptait,
    // même posé par le jeu ou un test : l'aide restait coupée et le toit du musée cachait le personnage (photo des bots sur la place).
    return performance.now() - this.camInputT < 2500;
  }
  /** Caméra derrière l'épaule (V) : un mur de bâtiment entre le personnage et la caméra → la caméra se rapproche
   *  devant le mur (sans changer l'angle choisi), puis recule doucement. Les arbres ne comptent pas. */
  camWall(target: THREE.Vector3, want: THREE.Vector3, dt: number) {
    this.camObsUpdate(dt);
    if (this.interior) return;
    const head = new THREE.Vector3(target.x, target.y + 1.1, target.z), len = want.distanceTo(head); if (len < 0.01) return;
    const dir = want.clone().sub(head).normalize();
    // 22/12 : vrai lancer de rayon sur les murs (avant : des boîtes, qui rataient les murs du musée → caméra dans le mur, écran gris)
    const best = Math.max(0.15, Math.min(len, this.camHit(head, want) - 0.3));   // jamais à travers le mur, même s'il est tout près
    this.camWallD += (best - this.camWallD) * Math.min(1, dt * (best < this.camWallD ? 14 : 2));   // vite devant le mur (sans saut), doucement en reculant
    this.camWallD = Math.min(this.camWallD, best + 0.05);   // jamais derrière le mur, même pendant le rapprochement
    if (this.camWallD < len) {
      want.copy(head).addScaledVector(dir, this.camWallD);
    }
  }
  private camNear: THREE.Object3D[] = [];
  /** distance du point « from » au premier mur ou toit de bâtiment sur le segment vers « to » (Infinity si rien).
   *  Les sols et terrasses (face tournée vers le haut) ne comptent pas, ni les objets transparents. */
  camHit(from: THREE.Vector3, to: THREE.Vector3): number {
    // dans les deux sens : un toit ou un mur fait d'une seule face n'est vu que d'un côté par le rayon
    const len = from.distanceTo(to), back = this.camHit1(to, from, from.y);
    return Math.min(this.camHit1(from, to, from.y), back === Infinity ? Infinity : len - back);
  }
  private camHit1(from: THREE.Vector3, to: THREE.Vector3, baseY: number): number {
    if (!this.camNear.length) return Infinity;
    const len = from.distanceTo(to); if (len < 0.01) return Infinity;
    const dir = to.clone().sub(from).divideScalar(len); let best = Infinity;
    // sol, ponton, marche : ne comptent pas (face tournée vers le haut, près des pieds)
    for (const b of this.camNear) best = Math.min(best, this.rayGrid(b).cast(from, dir, 0.05, Math.min(len, best), (h) => !(Math.abs(h.ny) > 0.75 && h.y < baseY + 0.6)));
    return best;
  }
  /** grille de rayons d'un bâtiment (faite une fois, refaite s'il change) */
  rayGrid(o: any): RayGrid { if (!o._ray || o._rayN !== o.children.length || o._rayP !== o.position.x + o.position.z * 1000 + o.rotation.y * 7) { o._ray = new RayGrid(o); o._rayN = o.children.length; o._rayP = o.position.x + o.position.z * 1000 + o.rotation.y * 7; } return o._ray; }
  camObsUpdate(dt: number) {
    if ((this.camObsT -= dt) <= 0 || this.camObsIsl !== this.island) {
      this.camObsT = 0.5; this.camObsIsl = this.island;
      // bâtiments proches seulement (les rayons ne testent qu'eux)
      // distance à la boîte du bâtiment (pas à son centre : le musée est très grand)
      this.camNear = this.island.buildings.filter((b: any) => {
        if (!b.group || b.kind === 'hydravion') return false;
        if (!b._cbox || b._cboxG !== b.group || b._cboxN !== b.group.children.length) { b._cbox = new THREE.Box3().setFromObject(b.group); b._cboxG = b.group; b._cboxN = b.group.children.length; }
        return b._cbox.distanceToPoint(this.pos) < 20;
      }).map((b: any) => b.group);
      this.camObs = [];
    }
  }
  /** Vue basse : la caméra ne passe jamais sous le terrain, et une colline entre elle et le personnage la fait monter. */
  camGround(target: THREE.Vector3, want: THREE.Vector3) {
    const hy = target.y + 1.0; let need = want.y;
    for (let i = 1; i <= 8; i++) {
      const t = i / 8, x = target.x + (want.x - target.x) * t, z = target.z + (want.z - target.z) * t, g = heightAt(x, z) + (i === 8 ? 1.2 : 0.35);
      if (g > hy + (want.y - hy) * t) need = Math.max(need, hy + (g - hy) / t);   // hauteur qu'il faut au bout pour que la ligne passe au-dessus du sol ici
    }
    want.y = Math.min(need, target.y + 14);
  }
  private camNeed = 0; private camClearN = 0; private camUnder = false; private camPullT = 0; private camLerpT = 0; private camPrevT = new THREE.Vector3(1e9, 0, 0);
  camClear(target: THREE.Vector3, want: THREE.Vector3, dt: number, rise = 2.5) {
    this.camObsUpdate(dt);
    if (this.camManual()) this.camNeed = 0;
    else if (this.camClearN++ % 3 === 0) {   // rayons une image sur trois
      const head = new THREE.Vector3(target.x, target.y + 0.95, target.z), waist = new THREE.Vector3(target.x, target.y + 0.35, target.z), cand = new THREE.Vector3();
      const cut = (o: THREE.Vector3) => this.camHit(o, cand) < cand.distanceTo(o) - 0.1;
      const blocked = (f: number) => { cand.set(head.x + (want.x - head.x) * (1 - f), want.y + f * rise, head.z + (want.z - head.z) * (1 - f)); return cut(head) || cut(waist); };
      // jusqu'à presque au-dessus de la tête : collé au mur d'un grand bâtiment (musée), les crans d'avant ne suffisaient pas
      let need = 0, libre = false; for (const f of [0, 0.2, 0.35, 0.5, 0.65, 0.8, 0.92]) { need = f; if (!blocked(f)) { libre = true; break; } }
      this.camNeed = need; this.camUnder = !libre;
      // toujours caché (le personnage est sous un auvent, un porche) : la caméra vient tout près, à hauteur d'épaule, sous le toit
      if (!libre) for (const f of [0.6, 0.75, 0.88]) { cand.set(head.x + (want.x - head.x) * (1 - f), head.y + 0.5, head.z + (want.z - head.z) * (1 - f)); if (!cut(head)) { this.camNeed = f; break; } }
    }
    const need = this.camNeed;
    // temps réel (pas le dt plafonné du jeu) : sur un ordinateur lent la vue mettait plusieurs secondes à se dégager du toit
    const now = performance.now(), rdt = Math.min(0.25, Math.max(dt, (now - (this.camPullT || now)) / 1000)); this.camPullT = now;
    const tourne = now - this.camRotT < 600;   // pendant qu'elle tourne : plus doux, pour que la caméra glisse au lieu de sauter
    this.camPull += (need - this.camPull) * (1 - Math.exp(-rdt * (need > this.camPull ? (tourne ? 3 : 5) : 1.5)));   // vite pour dégager la vue, doux pour revenir
    const f = this.camPull; if (f < 0.01) return;
    want.set(target.x + (want.x - target.x) * (1 - f), this.camUnder ? want.y + (target.y + 1.45 - want.y) * Math.min(1, f / 0.6) : want.y + f * rise, target.z + (want.z - target.z) * (1 - f));
  }
  updateHint() {
    if (this.gridOn && !this.placing && !this.deco) { this.gridOn = false; this.island?.setGrid(this.topView); }   // le quadrillage s'éteint en quittant la construction
    if (this.fishing || this.placing || this.ui.blocking()) return;
    let h = '';
    if (this.interior) {
      const f = this.front(0.8).sub(INT_ORIGIN),
        I = this.interior;
      if (this.intNpc && this.intNpc.root.position.distanceTo(this.pos) < 2) h = `Espace : parler à ${this.intNpc.root.userData.name}`;
      else {
        const sp = I.spots.find((s) => Math.hypot(s.x - f.x, s.z - f.z) < s.r + 0.5);
        sp ? (h = (sp.kind === 'exhibit' ? '' : 'Espace : ') + sp.label) : this.pos.z - INT_ORIGIN.z > I.exitZ - 1.2 && (h = '↓ Sortir');
      }
    } else {
      if (!this.placing && !this.ui.blocking() && !this.busy && this.where === 'home') {
        if (this.doorLock) {
          const b0 = this.island.buildings.find((b) => b.id === this.doorLock);
          (!b0 || Math.hypot(b0.door.x - this.pos.x, b0.door.z - this.pos.z) > 1.3) && (this.doorLock = null);
        }
        // sens « vers l'intérieur » de la porte : b.inDir s'il est donné (aéroport : le centre du ponton n'est pas derrière la porte)
        const inward = (b) => (b.inDir ? b.inDir : { x: b.group.position.x - b.door.x, z: b.group.position.z - b.door.z });
        const bd = this.island.buildings.find((b) => {
          const ix = inward(b).x,
            iz = inward(b).z,
            L = Math.hypot(ix, iz) || 1,
            rx = this.pos.x - b.door.x,
            rz = this.pos.z - b.door.z,
            along = (rx * ix + rz * iz) / L,
            lat = Math.abs((rx * iz - rz * ix) / L);
          return along > -0.32 && along < 1.15 && lat < (b.doorHalf ?? 0.49); // aéroport : porte double plus large
        });
        if (bd && bd.id !== this.doorLock && this.player.anim.speed > 0.05) {
          const ix = inward(bd).x,
            iz = inward(bd).z,
            L = Math.hypot(ix, iz) || 1,
            fx = Math.sin(this.facing),
            fz = Math.cos(this.facing);
          if ((fx * ix + fz * iz) / L > 0.88) {
            // temps passé à pousser contre la porte, cumulé image par image (au plus 0,1 s par image) :
            // avant, une image lente (> 0,3 s, PC chargé) remettait le compteur à zéro et on ne pouvait plus entrer
            let now = performance.now();
            if (this.doorId29 !== bd.id || !this.pushDoor29) (this.pushDoor29 = 1), (this.lastDoor29 = now);
            this.pushDoor29 += Math.min(100, now - (this.lastDoor29 || now));
            this.doorId29 = bd.id;
            this.lastDoor29 = now;
            if (this.pushDoor29 > 1250) {
              this.pushDoor29 = 0;
              this.doorLock = bd.id;
              this.enter(bd);
              return;
            }
          } else this.pushDoor29 = 0;
        } else this.pushDoor29 = 0;
      }
      const npc = this.nearestNPC(),
        bld = this.nearDoor(),
        tool = this.save.tool;
      if (this.ladderNear())
        h = (Math.abs(this.pos.y - this.ladderNear().b.y) < 0.5 ? "Espace : descendre par l'échelle" : "Espace : grimper à l'échelle") + " · X : reprendre l'échelle";
      else if (!this.interior && this.where === 'home' && tool === 'none' && this.bridgeEnd35()) h = 'X : ranger le pont (tu récupères le kit)';
      else if (npc && tool === 'none') h = `Espace : parler à ${npc.name}`;
      else if (bld && tool === 'none')
        h = bld.kind === 'house' && bld.villager && !this.isHome(bld.villager) ? `${bld.name} (absent·e)` : `Avance dans l'entrée — ${bld.name}`;
      else if (tool !== 'can' && this.nearest(['weed', 'shell', 'special'], 1.1))
        h = this.nearest(['weed', 'shell', 'special'], 1.1).type === 'weed' ? 'Espace : arracher' : 'Espace : ramasser';
      else if (tool === 'none' && this.nearest(['berry'], 1.3)) h = 'Espace : cueillir les baies';
      else if (tool === 'none') {
        const s = this.nearest(['shell', 'special', 'flower', 'weed'], 1.1);
        s
          ? (h = s.type === 'weed' ? 'Espace : arracher' : s.type === 'flower' ? 'Espace : cueillir' : 'Espace : ramasser')
          : this.nearest(['tree'], 1.4)
            ? (h = "Espace : secouer l'arbre")
            : this.nearest(['bush'], 1.3) && (h = 'Espace : arracher le buisson');
      } else
        tool === 'rod'
          ? this.island.nearWater(this.pos.x, this.pos.z, this.dir()) && (h = 'Espace : lancer la ligne (vise une ombre)')
          : tool === 'shovel'
            ? (h = this.nearest(['bush'], 1.2) ? 'Espace : déterrer le buisson' : 'Espace : creuser')
            : (tool === 'axe' || tool === 'axe_pierre') && this.nearest(['tree'], 1.4)
              ? (h = 'Espace : couper')
              : tool === 'net'
                ? (h = 'Espace : coup de filet (approche doucement)')
                : tool === 'can'
                  ? (h = 'Espace : arroser')
                  : tool === 'ladder'
                    ? (h = "Espace face à une falaise : poser l'échelle")
                    : tool === 'pole' && (h = 'Espace face à une rivière : sauter à la perche');
    }
    if (!this.interior && !this.deco && !this.seat) {
      const obj = this.nearSeat27() ?? this.front22();
      if (obj)
        h =
          (/pique_nique/.test(obj.k)
            ? 'Espace · Mettre le couvert   Avance pour t’asseoir   '
            : /^f_(table_(medium|small|low)|ile_(table|retro))$|table_bois/.test(obj.k)
            ? 'Espace · Mettre le couvert   '
            : obj.k === 'g_brouette'
            ? 'Espace · Pousser ou charger   '
            : /banc|tabouret/.test(obj.k)
            ? 'Avance contre le siège pour t’asseoir   '
            : /lampadaire|guirlande|feu_de_camp|barbecue|roue22|o_pop|o_snack|o_manege/.test(obj.k)
              ? 'Espace · Utiliser   '
              : '') + 'X · Ranger   M · Déplacer';
    }
    if ((this as any).brouette) h = 'Espace · Poser la brouette';
    if (this.side22) h = (h ? h + '   ·   ' : '') + 'Glisser · Tourner   Molette · Zoom   V · Demi-tour';
    h !== this.hint && ((this.hint = h), this.ui.setHint(h));
  }

  // --- méthodes ajoutées dans le HTML (reportées le 21/12) ---
front22() {
    if (this.interior) return null;
    for (let d of [0.52, 0.88, 1.22, 1.5]) {
      let c = this.frontCell(d),
        o = this.island.objs.get(this.island.objAt.get(idx(c.i, c.j)));
      if (o) return o;
    }
    return null;
  }

cook26(page = 0) {
    let known = Math.min(plats26.length, 1 + Math.floor((this.save.cooked26 || 0) / 2));
    let grill = [
      ...new Set([
        ...Object.keys(VEG),
        ...Object.keys(cultures25),
        ...ITEMS.filter((o) => o.kind === 'fruit' || o.kind === 'fish').map((o) => o.id),
        'coco',
        'citron',
        'cerise',
        'pomme',
      ]),
    ].filter((k) => this.count(k) > 0);
    let choices = [
      ...plats26
        .slice(0, known)
        .map(([v, icon, items], i) => [v + ' · ' + items.map((k) => itemDef(k).name).join(' + ') + ' · ' + ({ vitesse: 'course rapide', peche: 'pêche facile', chance: 'chance' } as any)[this.dishBuff40('plat26_' + i)!], () => this.prepare26(items, 'plat26_' + i)]),
      ...grill.map((k) => ['Griller · ' + itemDef(k).name, () => this.prepare26([k], 'grillade22')]),
    ];
    let pages = Math.ceil(choices.length / 4),
      btn = choices.slice(page * 4, page * 4 + 4);
    if (pages > 1) btn.push(['Suite ' + (page + 1) + '/' + pages, () => this.cook26((page + 1) % pages)]);
    btn.push(['Fermer', () => {}]);
    this.ui.say(
      'Carnet de cuisine',
      known + ' / ' + plats26.length + ' recettes · ' + (known === plats26.length ? 'Toutes apprises !' : 'Une nouvelle recette tous les deux plats.'),
      null,
      'happy',
      (btn as any),
    );
  }

prepare26(items, id) {
    if (items.some((k) => this.count(k) < 1)) return this.ui.toast('Il manque un ingrédient ou deux.');
    for (let k of items) this.take(k, 1);
    if (!this.give(id)) {
      for (let k of items) this.donner(k);
      return this.ui.toast('Ton sac est plein.');
    }
    let n = (this.save.cooked26 = (this.save.cooked26 || 0) + 1);
    this.persist();
    this.ui.refresh();
    this.player.act('raise');
    this.save.daily['fait:cuisine'] = 1;
    this.ui.toast(itemDef(id).name + ' prêt !' + (n % 2 === 0 && plats26[n / 2] ? ' Nouvelle recette · ' + plats26[n / 2][0] : ''));
  }

fire22() {
    let o = this.front22();
    if (o?.k === 'o_fontaine') {
      let key = 'pause29:' + o.id;
      this.doEdit(key, this.edits[key] ? null : 1);
      this.sfx.play('pop');
      return true;
    }
    if (o?.k === 'o_four26') {
      this.cook26();
      return true;
    }
    if (o && ['o_pop', 'o_snack'].includes(o.k)) {
      let id = o.k === 'o_pop' ? 'popcorn25' : 'biscuit25';
      this.ui.say(itemDef(o.k).name, 'Une petite pause ?', null, 'happy', [
        [itemDef(id).name + ' · 50 Poufs', () => this.buyItem(id)],
        ['Fermer', () => {}],
      ]);
      return true;
    }
    if ((o?.mesh as any)?.tick22) {
      let key = 'pause22:' + o.id;
      this.ui.say(itemDef(o.k).name, 'Que veux-tu faire ?', null, 'smile', [
        [this.edits[key] ? 'Relancer' : 'Arrêter', () => this.doEdit(key, this.edits[key] ? null : 1)],
        [
          'Monter',
          () => {
            let pod = (o.mesh as any).cars22.reduce((a, b) => (a.getWorldPosition(new THREE.Vector3()).y < b.getWorldPosition(new THREE.Vector3()).y ? a : b));
            this.seat = ({ old: this.pos.clone(), pod } as any);
            this.player.anim.sit = true;
            this.ui.setHint('Espace · Descendre');
          },
        ],
        ['Fermer', () => {}],
      ]);
      return true;
    }
    if (!o || !/feu_de_camp|barbecue/.test(o.k)) return false;
    let key = 'fire22:' + o.id,
      on = this.edits[key] ?? !o.k.includes('barbecue');
    this.doEdit(key, on ? 0 : 1);
    this.sfx.play('pop');
    this.ui.toast(on ? 'Éteint' : o.k.includes('barbecue') ? 'Allumé · C pour cuisiner' : 'Allumé');
    return true;
  }

nearSeat27() {
    let nearest = null,
      best = 1.36;
    for (let ob of this.island.objs.values()) {
      if (!ob.mesh.visible || !/(banc|pique_nique|tabouret|chaise|chair|canape|sofa|couch|fauteuil|stool|bench|^f_lit|bed|couchette)/.test(ob.k))
        continue;
      let b = ((ob as any).box22 ??= new THREE.Box3().setFromObject(ob.mesh)),
        p = this.pos;
      let x = Math.max(b.min.x, Math.min(p.x, b.max.x)) - p.x,
        z = Math.max(b.min.z, Math.min(p.z, b.max.z)) - p.z;
      let d = Math.hypot(x, z),
        cos = (x * Math.sin(this.facing) + z * Math.cos(this.facing)) / (d || 1);
      if (d > 1.17 || (cos < 0.1 && d > 0.38) || Math.abs(p.y - b.min.y) > 0.9) continue;
      let score = d + 0.22 * (1 - cos);
      if (score < best) {
        best = score;
        nearest = ob;
      }
    }
    return nearest;
  }

align27() {
    if (this.alignPending || this.where !== 'home') return;
    this.alignPending = true;
    queueMicrotask(() => {
      try {
        let I = this.island,
          fence = I.solids.filter((v) => v.tag === 'campPerimeter');
        for (let ob of [...I.objs.values()]) {
          if (!/g_tente|g_tipi/.test(ob.k)) continue;
          let box = new THREE.Box3().setFromObject(ob.mesh).expandByScalar(0.49);
          if (!fence.length) continue;
          let min = Math.min(...fence.map((v) => v.x0)),
            max = Math.max(...fence.map((v) => v.x1)),
            back = Math.min(...fence.map((v) => v.z0)),
            front = Math.max(...fence.map((v) => v.z1));
          let fits = (x, z) => box.min.x + x > min && box.max.x + x < max && box.min.z + z > back && box.max.z + z < front;
          if (fits(0, 0) || box.min.x > max + 3 || box.max.x < min - 3 || box.min.z > front + 3 || box.max.z < back - 3) continue;
          let candidates = [];
          for (let a = -12; a <= 12; a++)
            for (let b = -12; b <= 12; b++) {
              let i = ob.i + a,
                j = ob.j + b;
              if (I.canPlaceObj(ob.k, i, j, ob.r, ob.id)) continue;
              let p = I.at(i, j, ob.w, ob.h);
              if (!fits(p.x - ob.mesh.position.x, p.z - ob.mesh.position.z)) continue;
              if ([...I.objs.values()].some((t) => t !== ob && /tente|tipi/.test(t.k) && p.distanceTo(t.mesh.position) < 2.18)) continue;
              candidates.push({ i, j, cost: a * a + b * b });
            }
          let cell = candidates.sort((a, b) => a.cost - b.cost)[0];
          if (cell) this.doEdit('obj:' + ob.id, { ...I.edits['obj:' + ob.id], k: ob.k, i: cell.i, j: cell.j, r: ob.r });
        }
      } finally {
        this.alignPending = false;
      }
    });
  }

passage33(push = false) {
    let x = this.pos.x - INT_ORIGIN.x,
      z = this.pos.z - INT_ORIGIN.z;
    let door = this.interior.spots.find((v) => v.manual22 && Math.abs(z - v.z) < 1.48 && Math.abs(x - v.x) < 1.49);
    if (!door || this.moveAnim || this.ui.blocking()) return false;
    let sign = door.x > 0 ? 1 : -1;
    if (
      push &&
      (Math.sin(this.facing) * sign < 0.68 ||
        sign * (x - door.x) < 0.36 ||
        !(this.joy.on || ['q', 'd', 'a', 'arrowleft', 'arrowright', 'z', 's', 'w', 'arrowup', 'arrowdown'].some((k) => this.keys.has(k))))
    )
      return false;
    if (this.busy || performance.now() < (this.cool33 || 0)) return false;
    this.cool33 = performance.now() + 900;
    this.stairsLock = false;
    this.takeStairs(door.data);
    return true;
  }

coast26() {
    let tier = this.edits.coast26 || 0,
      building = ['boutique', 'musee', 'camping', 'camping', 'camping', 'camping'][tier],
      cost = [8000, 16000, 32000, 42000, 54000, 68000][tier];
    if (!building) return this.ui.toast('Ta maison a toutes ses pièces.');
    if (!this.built(building))
      return this.ui.toast('Construis d’abord ' + { boutique: 'la boutique', musee: 'le musée', camping: 'le camping' }[building] + '.');
    this.ui.say(
      'Travaux du littoral',
      'Palier ' + (tier + 1) + ' sur 6 · Étendre les côtes pour ' + cost + ' Poufs ? Les travaux seront visibles dehors.',
      null,
      'happy',
      [
        [
          'Agrandir',
          () => {
            if ((this.edits.coast26 || 0) !== tier) return;
            if (this.save.money < cost) return this.ui.toast('Il te manque quelques Poufs.');
            this.save.money -= cost;
            this.doEdit('coast26', tier + 1);
            this.persist();
            this.ui.refresh();
          },
        ],
        ['Plus tard', () => {}],
      ],
    );
  }

random22() {
    let season = seasonOf(),
      hour = gameTime().h,
      pool = [];
    for (let t of THEMES) {
      if ((t.id === 'givree' && season !== 'hiver') || (t.id === 'champignons' && season !== 'automne')) continue;
      let w = { bambou: 4, tropicale: hour >= 18 ? 2 : 4, fleurs: season === 'printemps' ? 6 : 3, fossiles: 1, champignons: 3, givree: 3 }[t.id] || 1;
      for (let j = 0; j < w; j++) pool.push(t);
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

terrain20(style, i, jj) {
    if (this.interior || this.where !== 'home' || this.swimming) return this.ui.toast('Ça se fait dehors, sur ton île.');
    let id = idx(i, jj),
      cell_ = cell[id],
      island = this.island,
      key = 'relief:' + i + ',' + jj,
      center = toWorld(i, jj),
      msg = (t) => this.ui.toast(t);
    if (style === 'rampe') {
      this.cancelPlacing();
      if (!this.removeRampHere()) msg('Approche-toi de la rampe à retirer.');
      return;
    }
    if (
      !inside(i - 1, jj - 1) ||
      !inside(i + 1, jj + 1) ||
      ['sea', 'sand', 'ramp'].includes(cell_) ||
      island.occ[id] ||
      island.bridgeList.some((b) => {
        let dx = center.x - b.x0,
          dz = center.z - b.z0,
          t = dx * b.dx + dz * b.dz;
        return t >= -1 && t <= b.len + 1 && Math.abs(dx * b.dz - dz * b.dx) < 1.45;
      }) ||
      island.solids.some(
        (b) => b.tag === 'campPerimeter' && center.x > b.x0 - 0.55 && center.x < b.x1 + 0.55 && center.z > b.z0 - 0.55 && center.z < b.z1 + 0.55,
      ) ||
      island.things.has('path:' + i + ',' + jj) ||
      island.buildings.some((b) => Math.abs(center.x - b.door.x) < 1.2 && Math.abs(center.z - b.door.z) < 1.6)
    )
      return msg('Il faut une case libre, loin du sable, des rampes et des entrées.');
    if (Math.hypot(center.x - this.pos.x, center.z - this.pos.z) < 0.75) return msg('Recule d’un pas.');
    const water = cell_ === 'river' || cell_ === 'pond';
    if ((style === 'eau' && water) || (style === 'terre' && !water)) return msg('La case est déjà de ce type.');
    if (style === 'eau' && cell_ === 'cliff') return msg('Aplanis d’abord la falaise.');
    let level_ = level[id];
    if (style === 'haut' || style === 'bas') {
      if (water) return msg('Comble d’abord la rivière.');
      level_ += style === 'haut' ? 1 : -1;
      if (level_ < 1 || level_ > 4) return msg('Limite de hauteur atteinte.');
    }
    this.net.edit(key, style === 'annuler' ? null : { level: level_, water: style === 'eau' });
    this.sfx.play('pop');
  }

relief20() {
    const island = this.island;
    if (!island || this.where !== 'home') return;
    const values = Object.entries(this.edits).filter(([k, v]) => k.startsWith('relief:') && v);
    if (!values.length && !island.original20) return;
    let raw = (island.original20 ??= { h: hG.slice(), m: mG.slice(), w: wG.slice(), cells: cell.slice(), levels: level.slice() });
    hG.set(raw.h);
    mG.set(raw.m);
    wG.set(raw.w);
    for (let i = 0; i < cell.length; i++) {
      cell[i] = raw.cells[i];
      level[i] = raw.levels[i];
    }
    const verts = new Map();
    for (const [key, v] of values) {
      let [x, z] = key.slice(7).split(',').map(Number);
      if (!inside(x, z) || !Number.isInteger(v.level) || v.level < 1 || v.level > 4) continue;
      let id = idx(x, z);
      if (['sea', 'sand', 'ramp'].includes(raw.cells[id])) continue;
      cell[id] = v.water ? 'river' : 'grass';
      level[id] = v.level;
      for (let a = 0; a <= S; a++)
        for (let b = 0; b <= S; b++) {
          let k = (z * S + b) * NX + x * S + a,
            edge = a === 0 || b === 0 || a === S || b === S;
          let p = verts.get(k) || { sum: 0, count: 0, water: 0, total: edge ? (a % S === 0 && b % S === 0 ? 4 : 2) : 1 };
          p.sum += 0.54 + (v.level - 1) * LH;
          p.count++;
          p.water += v.water ? 1 : 0;
          verts.set(k, p);
        }
    }
    for (const [k, p] of verts) {
      let f = p.count / p.total,
        level = (raw.w[k] + 0.24) * (1 - f) + p.sum / p.total,
        m = raw.m[k] * (1 - f) + p.water / p.total;
      wG[k] = level - 0.24;
      mG[k] = m;
      hG[k] = level - 0.62 * m;
    }
    const ground = this.world.getObjectByName('terrain');
    if (ground) {
      this.world.remove(ground);
      (ground as any).geometry.dispose();
      (ground as any).material.dispose();
    }
    this.world.add(buildTerrain(island.season, 'normal'));
    this.world.remove(this.water.group);
    freeGpu(this.water.group);
    this.water = buildWater(island.season, 'normal');
    this.world.add(this.water.group);
    for (let o of [...island.scene.children])
      if (o.name === 'cascade' || o.name === 'foam') {
        island.scene.remove(o);
        o.traverse((k) => (k as any).geometry?.dispose());
        (o as any).material?.map?.dispose();
        (o as any).material?.dispose();
      }
    island.falls = [];
    island.foam = [];
    island.addFalls();
    this.waterCells = null;
    this.fishSh = this.fishSh.filter((f) => {
      let p = f.base,
        w = waterAt(p.x, p.z);
      if (this.fishing?.sh === f) return true;
      if (!w || w.kind !== f.kind) {
        f.mesh.removeFromParent();
        return false;
      }
      f.mesh.position.y = p.y = w.y + 0.01;
      return true;
    });
  }

changeRoom20(part) {
    const current = this.interiorBld;
    if (!current || current.kind !== 'house' || current.villager) return;
    if (this.seat) this.standUp();
    let main = current.main20 || current,
      building = part ? { ...main, id: main.id + '__' + part, main20: main } : main;
    const room = houseInterior(building.id, !part && this.has('agrandir'), this.edits['int:' + building.id] || [], null, this.edits['style:' + building.id]);
    woodify(room.group);
    this.ui.closeAll();
    this.decorating = false;
    this.cancelPlacing();
    this.deco = false;
    this.scene.remove(this.interior.group);
    freeGpu(this.interior.group);
    room.group.position.copy(INT_ORIGIN);
    this.scene.add(room.group);
    this.interior = room;
    this.interiorBld = building;
    restaurerMeubles(this);
    this.pos.copy(room.spawn).add(INT_ORIGIN);
    this.player.root.position.copy(this.pos);
    this.exitHold = 0;
    this.sfx.play('door');
    this.ui.toast(part === 'haut' ? 'Chambre à l’étage' : part === 'atelier' ? 'Atelier' : 'Séjour');
  }

stow22() {
    if (this.where !== 'home' || this.seat || this.placing || this.ui.blocking() || this.busy || this.fishing) return;
    { const L = this.ladderNear(); if (L && !this.interior) return this.takeLadder(L); }   // X près d'une échelle : on la reprend
    if (!this.interior && this.where === 'home') {
      let b = this.bridgeEnd35();
      if (b && !this.front22()) {
        if (waterAt(this.pos.x, this.pos.z)) return this.ui.toast('Remonte sur la rive.');
        return this.ui.say('Pont', 'Récupérer le pont en kit pour le placer ailleurs ?', null, 'smile', [
          [
            'Ranger',
            () => {
              if (this.island.things.has(b.key) && this.give('plan_pont')) this.net.edit(b.key, { removed22: true });
            },
          ],
          ['Annuler', () => {}],
        ]);
      }
    }
    const target = this.decoTarget();
    if (!target || !['obj', 'furn'].includes(target.type)) return this.ui.toast('Mets-toi face au meuble à ranger.');
    this.decoAction();
    if (this.carry) {
      this.decoStow();
      if (this.carry) {
        this.hidden.visible = true;
        this.hidden = null;
        this.carry = null;
      }
    }
  }

  // --- méthodes ajoutées dans le HTML (reportées le 21/12) ---
/* plans35 : aperçu des plans de construction (rampe, pont, bâtiments). 1) fantôme bleu transparent qui suit le joueur et se cale ; 2) Espace = aperçu réaliste + question avant de construire. */
  startPlan35(item) {
    this.ui.closeAll();
    this.cancelPlacing();
    this.placing = { kind: 'plan35', plan: item === 'plan_pont' ? 'pont' : 'rampe', item };
    this.ghostKey = '';
    this.ui.setHint("✋ Avance vers l'endroit où construire · Échap pour annuler");
    this.ui.refresh();
  }
  planTarget35() {
    const pl = this.placing;
    if (pl.kind === 'build') return { build: this.buildTarget() };
    return pl.plan === 'pont' ? this.bridgeTarget35() : this.rampTarget35();
  }
  grid35() {
    const sx = Math.sin(this.facing),
      sz = Math.cos(this.facing),
      ax = Math.abs(sx) >= Math.abs(sz),
      rot = (this.placing as any)?.rot35 || 0;
    const base = ax ? (sx > 0 ? Math.PI / 2 : -Math.PI / 2) : sz > 0 ? 0 : Math.PI,
      ang = base + (rot * Math.PI) / 180;
    const dir = rot ? new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang)) : ax ? new THREE.Vector3(Math.sign(sx), 0, 0) : new THREE.Vector3(0, 0, Math.sign(sz));
    const cell = toCell(this.pos.x, this.pos.z),
      mid = toWorld(cell.i, cell.j),
      uv = worldToUV(this.pos.x, this.pos.z);
    /* droit : axe sur une ligne de la grille (2 cases de large) ; en biais : départ sur un coin de case ; échelles : centre de la case */
    const line = rot ? { u: Math.round(uv.u), v: Math.round(uv.v) } : ax ? { u: cell.i + 0.5, v: Math.round(uv.v) } : { u: Math.round(uv.u), v: cell.j + 0.5 };
    return { dir, ax, rot, cell, at: new THREE.Vector3(mid.x, this.pos.y, mid.z), line };
  }
  /** R pendant l'aperçu d'une rampe ou d'un pont : crans de 15° (Maj+R dans l'autre sens) */
  rotPlan35(back?: boolean) {
    const pl = this.placing as any;
    if (!pl || pl.kind !== 'plan35' || pl.wait35) return;
    let rot = (pl.rot35 || 0) + (back ? -15 : 15);
    if (rot > 45) rot -= 90;
    if (rot <= -45) rot += 90;
    pl.rot35 = rot;
    this.ghostKey = '';
    this.sfx.play('pop');
    this.ui.toast(rot ? 'Angle : ' + (rot > 0 ? '+' : '') + rot + '°' : 'Bien droit');
  }
  rampTarget35() {
    const grid = this.grid35(),
      here = grid.line,
      du = grid.dir.x,
      dv = -grid.dir.z,
      base = naturalH(here.u, here.v),
      hAt = (k) => naturalH(here.u + du * k, here.v + dv * k);
    let edge = -1,
      sign = 0;
    for (let k = 0.3; k <= 5; k += 0.1) {
      const cur = hAt(k);
      if (Math.abs(cur - base) > 0.7) {
        edge = k;
        sign = Math.sign(cur - base);
        break;
      }
    }
    if (edge < 0) return { why: 'Mets-toi face à une falaise (en bas ou en haut), assez près' };
    let far = edge,
      near = edge;
    {
      let prev = hAt(edge);
      for (let k = edge + 0.1; k <= edge + 5; k += 0.1) {
        const cur = hAt(k);
        if (Math.abs(cur - prev) < 0.004) {
          far = k;
          break;
        }
        prev = cur;
        far = k;
      }
    }
    {
      let prev = hAt(edge);
      for (let k = edge - 0.1; k >= edge - 5; k -= 0.1) {
        const cur = hAt(k);
        if (Math.abs(cur - prev) < 0.004) {
          near = k;
          break;
        }
        prev = cur;
        near = k;
      }
    }
    const a0 = sign > 0 ? Math.floor(near - 0.8) : Math.ceil(far + 0.8),
      a1 = sign > 0 ? Math.ceil(far + 0.55) : Math.floor(near - 0.55);
    const snap = (pt) => (grid.rot ? { u: Math.round(pt.u), v: Math.round(pt.v) } : pt),
      out = grid.rot ? sign * 0.3 : 0;   // en biais : les deux bouts sur des coins de cases
    const low = snap({ u: here.u + du * (a0 - out), v: here.v + dv * (a0 - out) }),
      high = snap({ u: here.u + du * (a1 + out), v: here.v + dv * (a1 + out) }),
      hl = naturalH(low.u, low.v),
      hh = naturalH(high.u, high.v),
      rise = hh - hl;
    const ramp = { u0: +low.u.toFixed(2), v0: +low.v.toFixed(2), u1: +high.u.toFixed(2), v1: +high.v.toFixed(2), w: 1.8, h0: 0, h1: 0 };
    if (rise < 1.1 || rise > 1.95) return { why: "Une rampe relie deux niveaux qui se touchent : choisis une falaise d'un seul étage" };
    const grassy = (u, v) => {
      const ci = Math.floor(u),
        cj = Math.floor(v);
      return inside(ci, cj) && !isWater(idx(ci, cj)) && cell[idx(ci, cj)] !== 'sand';
    };
    if (!grassy(low.u, low.v) || !grassy(high.u, high.v)) return { why: "Il faut de l'herbe en bas et en haut de la rampe", ramp };
    const len = Math.hypot(high.u - low.u, high.v - low.v),
      au = (high.u - low.u) / len,
      av = (high.v - low.v) / len,
      pu = -av,
      pv = au;
    for (const side of [-1.3, -0.65, 0.65, 1.3]) {
      const lu = low.u + pu * side,
        lv = low.v + pv * side,
        tu = high.u + pu * side,
        tv = high.v + pv * side;
      if (Math.abs(naturalH(lu, lv) - hl) > 0.3 || Math.abs(naturalH(tu, tv) - hh) > 0.3 || !grassy(lu, lv) || !grassy(tu, tv))
        return { why: 'Pas assez de place : il faut un morceau de falaise bien droit', ramp };
    }
    for (const other of getRamps())
      if (Math.hypot((other.u0 + other.u1) / 2 - (low.u + high.u) / 2, (other.v0 + other.v1) / 2 - (low.v + high.v) / 2) < 5.5)
        return { why: 'Il y a déjà une rampe juste à côté', ramp };
    for (let k = -0.3; k <= len + 0.3; k += 0.4)
      for (let side = -1; side <= 1; side += 0.5) {
        const cu = Math.floor(low.u + au * k + pu * side),
          cv = Math.floor(low.v + av * k + pv * side);
        if (inside(cu, cv) && this.island.occ[idx(cu, cv)]) return { why: 'Quelque chose gêne ici (arbre, rocher, objet ou bâtiment)', ramp };
      }
    return { ramp };
  }
  bridgeTarget35() {
    const grid = this.grid35(),
      dir = grid.dir,
      from = toWorld(grid.line.u - 0.5, grid.line.v - 0.5);
    let wet = -1;
    for (let k = 0.4; k <= 9; k += 0.2) {
      const x = from.x + dir.x * k,
        z = from.z + dir.z * k,
        wat = waterAt(x, z);
      if (wat && wat.kind === 'mer') break;
      if (wat && wet < 0) wet = k;
      if (!wat && wet >= 0) {
        const t0 = Math.max(0, Math.floor(wet - 0.5)),
          t1 = Math.ceil(k + 0.5),
          snap = (w) => (grid.rot ? (() => { const uv = worldToUV(w.x, w.z), q = toWorld(Math.round(uv.u) - 0.5, Math.round(uv.v) - 0.5); return new THREE.Vector3(q.x, 0, q.z); })() : w),
          start = snap(new THREE.Vector3(from.x + dir.x * t0, 0, from.z + dir.z * t0)),
          end = snap(new THREE.Vector3(from.x + dir.x * t1, 0, from.z + dir.z * t1));
        if (Math.abs(heightAt(end.x, end.z) - heightAt(start.x, start.z)) > 0.5 || waterAt(end.x, end.z) || waterAt(start.x, start.z)) break;
        return { bridge: { x0: +start.x.toFixed(2), z0: +start.z.toFixed(2), x1: +end.x.toFixed(2), z1: +end.z.toFixed(2) } };
      }
    }
    return { why: "Mets-toi au bord d'une rivière, face à l'autre rive" };
  }
  tint35(obj, color, opacity, onTop) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: !onTop, depthTest: !onTop });
    let order = 20;
    obj.traverse((part) => {
      if (part.isMesh) {
        part.material = onTop ? mat.clone() : mat;
        part.castShadow = false;
        part.receiveShadow = false;
        if (onTop) {
          part.renderOrder = order;
          if (order++ > 20) part.material.color.offsetHSL(0, 0, 0.15);
        }
      }
    });
    obj.userData.base35 = opacity;
    return obj;
  }
  rampShape35(len, rise, width, real) {
    const grp = new THREE.Group(),
      geo = new THREE.BoxGeometry(width, rise + 0.12, len),
      pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const z = pos.getZ(k),
        y = pos.getY(k);
      if (y > 0) pos.setY(k, z < 0 ? -(rise + 0.12) / 2 + 0.12 : y);
    }
    geo.computeVertexNormals();
    const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 11107406, roughness: 1 }));
    body.position.set(0, (rise + 0.12) / 2 - 0.12, len / 2);
    grp.add(body);
    const count = Math.max(4, Math.round(len / 0.42));
    for (let k = 0; k < count; k++) {
      const frac = (k + 0.5) / count,
        slab = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, 0.08, (len / count) * 0.8), M(13221806, 0.85));
      slab.position.set(0, rise * frac + 0.02, len * frac);
      grp.add(slab);
    }
    const slope = Math.atan2(rise, len);   // bordures des deux côtés, comme la vraie rampe
    for (const side of [-1, 1]) {
      const kerb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, Math.hypot(len, rise)), M(13221806, 0.85));
      kerb.position.set(side * (width / 2 - 0.06), rise / 2 + 0.1, len / 2);
      kerb.rotation.x = -slope;
      grp.add(kerb);
    }
    return real ? grp : (this as any).tint35(grp, 5944575, 0.5);
  }
  terrain35() {
    const ground = this.world.getObjectByName('terrain');
    if (ground) {
      this.world.remove(ground);
      (ground as any).geometry.dispose();
      (ground as any).material.dispose();
    }
    this.world.add(buildTerrain(this.island.season, 'normal'));
  }
  carve35(r) {
    this.uncarve35();
    const len = Math.hypot(r.u1 - r.u0, r.v1 - r.v0),
      au = (r.u1 - r.u0) / len,
      av = (r.v1 - r.v0) / len,
      h0 = landH(r.u0, r.v0),
      h1 = landH(r.u1, r.v1);
    const save = { Ot: hG.slice(), vi: wG.slice(), Ur: rG.slice() };
    const minU = Math.min(r.u0, r.u1) - 3,
      maxU = Math.max(r.u0, r.u1) + 3,
      minV = Math.min(r.v0, r.v1) - 3,
      maxV = Math.max(r.v0, r.v1) + 3;
    for (let row = Math.max(0, Math.floor(minV * S)); row <= Math.min(NY - 1, Math.ceil(maxV * S)); row++)
      for (let col = Math.max(0, Math.floor(minU * S)); col <= Math.min(NX - 1, Math.ceil(maxU * S)); col++) {
        const cu = col / S,
          cv = row / S;
        if (rampAt(cu, cv)) continue;
        const along = (cu - r.u0) * au + (cv - r.v0) * av,
          across = Math.abs(-(cu - r.u0) * av + (cv - r.v0) * au);
        if (along < -1 || along > len + 1 || across > r.w / 2 + 1) continue;
        const mix = (1 - sst(r.w / 2, r.w / 2 + 0.55, across)) * (1 - sst(0, 0.7, -along)) * (1 - sst(0, 0.7, along - len));
        if (mix <= 0) continue;
        const old = landH(cu, cv),
          target = lerp(h0, h1, sst(0, 1, along / len) * 0.25 + Math.max(0, Math.min(1, along / len)) * 0.75),
          delta = lerp(old, target, mix) - old,
          idx = row * NX + col;
        hG[idx] += delta;
        wG[idx] += delta;
        rG[idx] = Math.max(rG[idx], mix);
      }
    this.carved35 = save;
    this.terrain35();
    const grp = rampDeco35(r);
    return grp;
  }
  uncarve35() {
    const save = this.carved35;
    if (!save) return;
    hG.set(save.Ot);
    wG.set(save.vi);
    rG.set(save.Ur);
    this.carved35 = null;
    this.terrain35();
  }
  /** cases de la grille occupées par la rampe ou le pont : petites dalles lumineuses (bleu = possible, rouge = refusé) */
  tileTex35?: THREE.CanvasTexture;
  footprint35(t) {
    const cells = new Map<string, { i: number; j: number }>();
    const add = (u: number, v: number) => { const i = Math.floor(u), j = Math.floor(v); if (inside(i, j)) cells.set(i + ',' + j, { i, j }); };
    if (t.ramp) {
      const r = t.ramp, len = Math.hypot(r.u1 - r.u0, r.v1 - r.v0), au = (r.u1 - r.u0) / len, av = (r.v1 - r.v0) / len;
      for (let k = 0; k <= len; k += 0.25) for (let side = -r.w / 2 + 0.15; side <= r.w / 2 - 0.15; side += 0.25) add(r.u0 + au * k - av * side, r.v0 + av * k + au * side);
    } else if (t.bridge) {
      const b = t.bridge, len = Math.hypot(b.x1 - b.x0, b.z1 - b.z0), dx = (b.x1 - b.x0) / len, dz = (b.z1 - b.z0) / len;
      for (let k = 0; k <= len; k += 0.25) for (let side = -0.75; side <= 0.75; side += 0.25) { const uv = worldToUV(b.x0 + dx * k - dz * side, b.z0 + dz * k + dx * side); add(uv.u, uv.v); }
    }
    if (!this.tileTex35) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
      g.fillStyle = 'rgba(255,255,255,.28)'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5;
      g.beginPath(); (g as any).roundRect(5, 5, 54, 54, 12); g.fill(); g.stroke();
      this.tileTex35 = new THREE.CanvasTexture(c);
    }
    const grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: this.tileTex35, color: t.why ? 0xff8a80 : 0x8fd8ff, transparent: true, opacity: 0.75, depthTest: false, depthWrite: false }), geo = new THREE.PlaneGeometry(0.9, 0.9);
    // hauteur de chaque dalle : sur la pente de la future rampe, ou au niveau du pont / du sol
    let yOf = (x: number, z: number) => heightAt(x, z) + 0.05;
    if (t.ramp) {
      const r = t.ramp, p0 = toWorld(r.u0 - 0.5, r.v0 - 0.5), p1 = toWorld(r.u1 - 0.5, r.v1 - 0.5), y0 = heightAt(p0.x, p0.z), y1 = heightAt(p1.x, p1.z), dx = p1.x - p0.x, dz = p1.z - p0.z, l2 = dx * dx + dz * dz || 1;
      yOf = (x, z) => y0 + (y1 - y0) * Math.max(0, Math.min(1, ((x - p0.x) * dx + (z - p0.z) * dz) / l2)) + 0.06;
    } else if (t.bridge) {
      const b = t.bridge, deck = Math.max(heightAt(b.x0, b.z0), heightAt(b.x1, b.z1));
      yOf = (x, z) => Math.max(heightAt(x, z), (waterAt(x, z)?.y ?? -5), deck - 0.6) + 0.05;
    }
    for (const { i, j } of cells.values()) {
      const c = toWorld(i, j), tile = new THREE.Mesh(geo, mat);
      tile.rotation.x = -Math.PI / 2; tile.position.set(c.x, yOf(c.x, c.z), c.z); tile.renderOrder = 30; tile.userData.keep35 = true; grp.add(tile);
    }
    return grp;
  }
  /** fantôme calé : forme teintée + cases de la grille ; il glisse d'une place à l'autre au lieu de sauter */
  planGhost35(t) {
    const shape = this.planMesh35(t, false), wrap = new THREE.Group();
    wrap.add(shape);
    if (t.ramp || t.bridge) wrap.add(this.footprint35(t));
    wrap.userData.base35 = shape.userData.base35;
    const c = new THREE.Box3().setFromObject(shape).getCenter(new THREE.Vector3());
    wrap.userData.center35 = c;
    const old = this.ghost?.userData.center35;
    if (old && old.distanceTo(c) < 4) wrap.userData.glide35 = old.clone().sub(c);
    wrap.userData.born35 = performance.now();
    return wrap;
  }
  planMesh35(t, real) {
    const pl = this.placing;
    if (t.build) {
      const m = this.realBuild35(t.build);
      return real ? m : (this as any).tint35(m, 5944575, 0.5);
    }
    if (t.ramp && real) return this.carve35(t.ramp);
    if (t.ramp) {
      const r = t.ramp,
        p0 = toWorld(r.u0 - 0.5, r.v0 - 0.5),
        p1 = toWorld(r.u1 - 0.5, r.v1 - 0.5),
        y0 = heightAt(p0.x, p0.z),
        y1 = heightAt(p1.x, p1.z),
        len = Math.hypot(p1.x - p0.x, p1.z - p0.z);
      const m = this.rampShape35(len, y1 - y0, r.w, true);
      m.position.set(p0.x, y0, p0.z);
      m.rotation.y = Math.atan2(p1.x - p0.x, p1.z - p0.z);
      return this.tint35(m, t.why ? 16738922 : 5944575, t.why ? 0.4 : 0.5, true);
    }
    if (t.bridge) {
      const b = t.bridge,
        len = Math.hypot(b.x1 - b.x0, b.z1 - b.z0),
        m = (bridge as any)(len);
      m.position.set(
        (b.x0 + b.x1) / 2,
        Math.max(heightAt(b.x0, b.z0), heightAt(b.x1, b.z1), (waterAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)?.y ?? -5) + 0.045) + 0.08,
        (b.z0 + b.z1) / 2,
      );
      m.rotation.y = -Math.atan2(b.z1 - b.z0, b.x1 - b.x0);
      return real ? m : (this as any).tint35(m, 5944575, 0.5);
    }
    const grp = new THREE.Group();
    if (pl.plan === 'pont') {
      const m = (bridge as any)(4);
      m.rotation.y = -Math.PI / 2;
      grp.add(m);
      return (this as any).tint35(grp, 10466504, 0.22);
    }
    grp.add(this.rampShape35(2.6, 1.5, 1.8, true));
    return this.tint35(grp, 10466504, 0.25, true);
  }
  realBuild35(s) {
    const kind = s.kind;
    let m;
    if (kind === 'mairie') m = townHall2();
    else if (kind === 'boutique') m = shopFront();
    else if (kind === 'musee') {
      m = museumBuilding();
      m.scale.setScalar(0.75);
    } else if (kind === 'tente') m = mayorTent3();
    else if (kind === 'camping') m = tent(this.island.season === 'hiver' ? 5933792 : 15769680, 0);
    else {
      const color = this.placing?.bkind === 'house' ? hashStr(this.net.me) % 12 : 0,
        front = [...('house_' + this.net.me.replace(/[^a-zA-Z0-9]/g, '').slice(0, 24))].reduce((g, c) => (g * 31 + c.charCodeAt(0)) >>> 0, 7) % 4;
      m = maison26(playerHouse(ROOFS[color % ROOFS.length], front), 0, ROOFS[color % ROOFS.length], 3);
    }
    if (kind === 'mairie' || kind === 'boutique') {
      const size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
      m.scale.multiplyScalar(museumWidth() / Math.max(size.x, 0.1));
    }
    const grp = new THREE.Group();
    grp.add(m);
    grp.position.copy(this.island.at(s.i0, s.j0, s.w, s.h));
    return grp;
  }
  planStep35() {
    const pl = this.placing;
    if (pl.wait35) {
      if (!this.ui.blocking()) this.planResume35();
      return true;
    }
    if (pl.kind !== 'plan35') return false;
    const t = this.planTarget35(),
      key = ((t as any).why || '') + ((t as any).ramp || (t as any).bridge ? JSON.stringify((t as any).ramp || (t as any).bridge) : 'x');
    if (key !== this.ghostKey) {
      const next = this.planGhost35(t);
      this.ghost && this.scene.remove(this.ghost);
      this.ghost = next;
      this.scene.add(this.ghost);
      this.ghostKey = key;
      const ang = pl.rot35 ? ' (' + (pl.rot35 > 0 ? '+' : '') + pl.rot35 + '°)' : '';
      this.ui.setHint((t as any).why ? '✋ ' + (t as any).why + ' · R : tourner' + ang + ' · Échap pour annuler' : '✅ Bon emplacement ! Espace : voir le résultat en vrai · R : tourner' + ang + ' · Échap : annuler');
    }
    if (this.ghost?.userData.base35) {
      const age = (performance.now() - (this.ghost.userData.born35 ?? 0)) / 1000,
        appear = Math.min(1, age / 0.18),
        glow = this.ghost.userData.base35 * appear * (0.82 + 0.2 * Math.sin(performance.now() / 260));
      this.ghost.traverse((part) => {
        if ((part as any).isMesh && !part.userData.keep35) (part as any).material.opacity = glow;
      });
      const gl = this.ghost.userData.glide35;
      if (gl) { const e = Math.min(1, age / 0.16), k = 1 - (1 - (1 - e) * (1 - e)); this.ghost.position.copy(gl).multiplyScalar(k); if (e >= 1) this.ghost.userData.glide35 = null; }
    }
    if ((t as any).why && !(t as any).ramp) {
      const f = this.front(pl.plan === 'pont' ? 2.4 : 1.6);
      this.ghost.position.set(f.x, heightAt(f.x, f.z) + 0.02, f.z);
      this.ghost.rotation.y = this.facing;
    }
    return true;
  }
  planLook35(grp, s) {
    if (!this.placing?.item || s.why) return;
    (this as any).tint35(grp, 5944575, 0.5);
    this.ui.setHint('✅ Bon emplacement !' + (s.ou ?? '') + ' · Espace : voir le résultat en vrai · Échap : annuler');
  }
  planPlace35() {
    const pl = this.placing;
    if (pl.wait35) return;
    const t = this.planTarget35();
    if ((t as any).why) return this.refuse((t as any).why + '.');
    this.planConfirm35(t);
  }
  planConfirm35(t) {
    const pl = this.placing;
    if (!pl || pl.wait35) return;
    this.real35 && this.scene.remove(this.real35);
    this.real35 = this.planMesh35(t, true);
    this.scene.add(this.real35);
    this.ghost && (this.ghost.visible = false);
    pl.wait35 = true;
    this.sfx.play('pop');
    const what = t.ramp ? 'la rampe' : t.bridge ? 'le pont' : 'le bâtiment';
    this.ui.say('Aperçu', `Voilà à quoi ressemblera ${what} en vrai. On construit ici ?`, null, 'happy', [
      ['Oui, construire ici', () => this.planCommit35(t)],
      ['Non, je cherche ailleurs', () => this.planResume35()],
      ['Annuler le plan', () => this.cancelPlacing()],
    ]);
  }
  planResume35() {
    this.real35 && (this.scene.remove(this.real35), (this.real35 = null));
    this.uncarve35();
    const pl = this.placing;
    if (!pl) return;
    pl.wait35 = false;
    this.ghost && (this.ghost.visible = true);
    this.ghostKey = '';
    if (pl.kind === 'build') this.ui.setHint('✅ Bon emplacement ! Espace : voir le résultat en vrai · Échap : annuler');
  }
  planCommit35(t) {
    const pl = this.placing;
    if (!pl) return;
    this.real35 && (this.scene.remove(this.real35), (this.real35 = null));
    this.uncarve35();
    pl.wait35 = false;
    if (t.build) {
      pl.ok35 = true;
      this.ghost && (this.ghost.visible = true);
      this.place();
      return;
    }
    if (!this.count(pl.item)) {
      this.cancelPlacing();
      return this.ui.toast("Tu n'as plus ce kit dans ton sac.");
    }
    this.take(pl.item, 1);
    this.cancelPlacing();
    this.sfx.play('fanfare');
    this.player.act('raise');
    if (t.ramp) {
      const all = this.edits.ramps ?? { add: [], off: [] };
      this.net.edit('ramps', { add: [...(all.add ?? []), { ...t.ramp, id: 'u' + Date.now().toString(36) }], off: all.off ?? [] });
      this.ui.toast('Nouvelle rampe, ça grimpe !', true);
    } else {
      this.net.edit('bridge:' + Date.now().toString(36), t.bridge);
      this.ui.toast('Le pont est prêt, tu peux traverser !', true);
    }
  }

  // --- méthodes ajoutées dans le HTML (reportées le 21/12) ---
pecheAction() {
    const f = this.fishing;
    if (f.state === 'fight') return;
    if (f.state === 'bite' && f.sh) return this.pecheJauge(f);
    this.reel();
  }
  pecheJauge(f) {
    const c = f.sh.c || {},
      d = Math.max(0, Math.min(1, ((c.size ?? 1) - 1) * 0.25 + (c.rare ? (1 - c.rare) * 0.55 : 0)));
    f.state = 'fight';
    const g: any = (f.fg = { d, zone: 0.5, zv: 0, zt: 0.5, zT: 0.4, w: (0.3 - 0.13 * d) * (this.buff40() === 'peche' ? 1.3 : 1), hook: 0.5, hv: 0, p: 0.35, hold: false, t: 0, was: true });
    const el = document.createElement('div');
    el.className = 'pecheJ';
    el.innerHTML =
      '<style>.pecheJ{position:fixed;left:50%;bottom:64px;transform:translate(-50%);width:min(460px,88vw);z-index:60;pointer-events:none;background:#fdf6e8f5;color:#4a3320;border-radius:22px;padding:9px 16px 10px;box-shadow:0 0 0 2.5px #7a5332,0 0 0 5px #fff6e4,0 12px 24px -8px #3c230f80;font-weight:800;text-align:center;font-size:15px;user-select:none}.pecheJ .pj-t{margin-bottom:8px}.pecheJ .pj-bar{position:relative;height:42px;border-radius:14px;overflow:hidden;background:linear-gradient(#5fb7d6,#2f7fa6);box-shadow:inset 0 0 0 3px #7a5332,inset 0 6px 10px #00000030}.pecheJ .pj-zone{position:absolute;top:3px;bottom:3px;border-radius:10px;background:linear-gradient(#8fe07acc,#4fb04acc);box-shadow:inset 0 0 0 2px #2f7a2b}.pecheJ .pj-fish{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:20px;opacity:.75;filter:brightness(.35) saturate(0)}.pecheJ .pj-hook{position:absolute;top:-2px;width:26px;height:46px;transform:translate(-50%);transition:filter .15s}.pecheJ .pj-hook.in{filter:drop-shadow(0 0 5px #fff6a8)}.pecheJ .pj-g{margin-top:9px;height:12px;border-radius:8px;background:#e9dcc3;box-shadow:inset 0 0 0 2px #7a5332;overflow:hidden}.pecheJ .pj-g i{display:block;height:100%;width:35%;border-radius:8px;background:linear-gradient(90deg,#f2c14e,#6cc04a)}.pecheJ .pj-h{margin-top:7px;font-size:12.5px;font-weight:700;opacity:.85}.pecheJ kbd{background:#ffd35a;border-radius:6px;padding:1px 6px;box-shadow:inset 0 -2px 0 #d9a92c}.pecheJ.out .pj-bar{box-shadow:inset 0 0 0 3px #c0442f,inset 0 6px 10px #00000030}</style><div class="pj-t">Ça mord !</div><div class="pj-bar"><div class="pj-zone"><span class="pj-fish"></span></div><svg class="pj-hook" viewBox="0 0 26 46"><line x1="17" y1="0" x2="17" y2="10" stroke="#fff" stroke-width="1.5"/><circle cx="17" cy="13" r="3" fill="none" stroke="#4b5560" stroke-width="2.6"/><path d="M17 16 V31 A6.5 6.5 0 0 1 4 31 V26 L8 29.5" fill="none" stroke="#4b5560" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 16 V31 A6.5 6.5 0 0 1 4 31 V26 L8 29.5" fill="none" stroke="#c9d3dc" stroke-width="1.2" stroke-linecap="round"/></svg></div><div class="pj-g"><i></i></div><div class="pj-h">Maintiens <kbd>Espace</kbd> pour tirer</div>';
    document.body.append(el);
    g.el = el;
    g.zoneEl = el.querySelector('.pj-zone');
    g.hookEl = el.querySelector('.pj-hook');
    g.gEl = el.querySelector('.pj-g i');
    const dn = (v) => {
        if (v.target?.closest?.('.win,.dialog,.dock,.tel22,.joy,.wheel')) return;
        g.hold = true;
      },
      up = () => {
        g.hold = false;
      };
    addEventListener('pointerdown', dn, true);
    addEventListener('pointerup', up, true);
    addEventListener('pointercancel', up, true);
    g.off = () => {
      removeEventListener('pointerdown', dn, true);
      removeEventListener('pointerup', up, true);
      removeEventListener('pointercancel', up, true);
      el.remove();
    };
    this.ui.setHint('');
    this.sfx.play('splash');
    this.player.setMood('surprised', 0.9);
    this.pecheDraw(g, true);
  }
  pecheDraw(g, i) {
    g.zoneEl.style.left = (g.zone - g.w / 2) * 100 + '%';
    g.zoneEl.style.width = g.w * 100 + '%';
    g.hookEl.style.left = g.hook * 100 + '%';
    g.gEl.style.width = Math.max(0, Math.min(1, g.p)) * 100 + '%';
    g.hookEl.classList.toggle('in', i);
    g.el.classList.toggle('out', !i);
  }
  pecheTick(f, dt) {
    const g = f.fg;
    if (!g || this.ui.blocking()) return;
    dt = Math.min(dt, 0.05);
    g.t += dt;
    const k = this.keys,
      hold = g.hold || k.has(' ') || k.has('e');
    if (((g.zT -= dt), g.zT <= 0)) {
      g.zT = (0.45 + Math.random() * 1.1) * (1 - 0.35 * g.d);
      g.zt = g.w / 2 + Math.random() * (1 - g.w);
      Math.random() < 0.25 * g.d && (g.zv += (Math.random() - 0.5) * 2.2 * g.d);
    }
    g.zv += ((g.zt - g.zone) * (3 + 6 * g.d) - g.zv * (2.4 - 0.9 * g.d)) * dt;
    g.zone += g.zv * dt;
    g.zone < g.w / 2 && ((g.zone = g.w / 2), (g.zv = 0));
    g.zone > 1 - g.w / 2 && ((g.zone = 1 - g.w / 2), (g.zv = 0));
    g.hv += (hold ? 2.6 : -2.6) * dt;
    g.hv *= 1 - dt * 0.8;
    g.hook += g.hv * dt;
    g.hook < 0 && ((g.hook = 0), (g.hv = -g.hv * 0.3));
    g.hook > 1 && ((g.hook = 1), (g.hv = -g.hv * 0.3));
    const i = Math.abs(g.hook - g.zone) <= g.w / 2;
    g.p += i ? (0.3 - 0.08 * g.d) * dt : -(0.17 + 0.12 * g.d) * dt;
    i && !g.was && this.sfx.play('pop');
    g.was = i;
    this.pecheDraw(g, i);
    f.bob.position.y = f.target.y - 0.1 + Math.sin(g.t * (i ? 14 : 24)) * (i ? 0.025 : 0.05);
    const s = f.sh.mesh.position;
    s.x += (f.target.x + (g.zone - 0.5) * 0.9 - s.x) * Math.min(1, dt * 6);
    s.z += (f.target.z + Math.sin(g.t * 3) * 0.25 - s.z) * Math.min(1, dt * 6);
    if (g.p >= 1) {
      f.state = 'bite';
      this.reel();
    } else if (g.p <= 0) {
      f.state = 'escaped';
      this.reel();
    }
  }
  pecheSaut(f, c) {
    const o = itemMesh(c.id, itemDef(c.id), c.look, c.size);
    o.scale.multiplyScalar(1.25);
    this.scene.add(o);
    const a = f.target.clone();
    a.y -= 0.15;
    const h = new THREE.Vector3();
    this.player.hand.getWorldPosition(h);
    h.y += 0.35;
    const top = Math.max(a.y, h.y) + 1.5 + 0.25 * (c.size ?? 1),
      D = 0.95,
      geo = new THREE.SphereGeometry(0.035, 6, 5),
      mat = new THREE.MeshStandardMaterial({ color: 9425151, emissive: 2779802, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.85 }),
      dr = [];
    const drop = (p, n, up) => {
      for (let k = 0; k < n; k++) {
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(p);
        this.scene.add(m);
        const an = Math.random() * 6.283,
          sp = 0.6 + Math.random() * 1.4;
        dr.push({ m, v: new THREE.Vector3(Math.cos(an) * sp, up * (1.2 + Math.random() * 2.2), Math.sin(an) * sp), t: 0 });
      }
    };
    drop(a, 18, 1.6);
    this.sfx.play('splash');
    this.busy = true;
    this.player.act('raise');
    this.player.setMood('happy', 1.5);
    this.facing = Math.atan2(a.x - this.pos.x, a.z - this.pos.z);
    const t0 = performance.now();
    let last = t0,
      fin = false;
    const step = () => {
      const now = performance.now(),
        dt = Math.min(0.05, (now - last) / 1e3);
      last = now;
      const u = Math.min(1, (now - t0) / 1e3 / D);
      if (!fin) {
        const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        this.player.hand.getWorldPosition(h);
        h.y += 0.35;
        o.position.set(a.x + (h.x - a.x) * e, a.y + (h.y - a.y) * e + 4 * u * (1 - u) * (top - Math.max(a.y, h.y)), a.z + (h.z - a.z) * e);
        o.rotation.set(Math.sin(now / 45) * 0.35, Math.atan2(h.x - a.x, h.z - a.z) + Math.PI / 2 + Math.sin(now / 70) * 0.6, Math.PI / 2 - (u - 0.5) * 2.4);
        Math.random() < 0.35 && drop(o.position, 1, 0.2);
        if (u >= 1) {
          fin = true;
          this.scene.remove(o);
          this.busy = false;
          this.catchCritter(c);
        }
      }
      for (const d of dr) {
        ((d.t += dt), (d.v.y -= 7 * dt), d.m.position.addScaledVector(d.v, dt));
        const k = Math.max(0.2, 1 - d.t * 0.9);
        d.m.scale.set(k * 0.8, k * 1.4, k * 0.8);
      }
      for (let k = dr.length - 1; k >= 0; k--) (dr[k].t > 1.1 || dr[k].m.position.y < a.y - 0.3) && (this.scene.remove(dr[k].m), dr.splice(k, 1));
      if (!fin || dr.length) requestAnimationFrame(step);
      else (geo.dispose(), mat.dispose());
    };
    requestAnimationFrame(step);
  }
}
export { level, SPOTS };
