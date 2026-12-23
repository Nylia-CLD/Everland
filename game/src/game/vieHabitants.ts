/**
 * Vie quotidienne des habitants (feuille de route 6.9).
 * Chacun a ses heures de lever et de coucher, ses goûts, et change d'occupation toutes les 4 minutes réelles :
 * jardiner, pêcher, chasser les papillons, lire, s'asseoir, goûter, faire la sieste, regarder la mer ou les étoiles,
 * discuter à deux ou trois, rentrer chez soi (on passe par la porte), dormir.
 * L'emploi du temps ne dépend que de l'heure et de l'île : les deux joueurs voient la même chose.
 *
 * `n.vie` : { act, spot, phase: 'va' | 'fait', dedans, … } sur chaque habitant (NPC de VILLAGERS).
 */
import * as THREE from 'three';
import { gameTime } from '../core/clock';
import { itemDef } from '../core/data';
import { waterAt } from '../world/map';
import { METEO } from '../world/meteo';
import * as P from '../world/props';
import { chapeauFete, estFete } from './amitie';

export type Act = 'maison' | 'dormir' | 'jardin' | 'peche' | 'filet' | 'banc' | 'lire' | 'gouter' | 'sieste' | 'balade' | 'discute' | 'mer' | 'etoiles' | 'chante';
type Gouts = Partial<Record<Act, number>>;
/** lever et coucher en heures du jeu (un coucher après minuit s'écrit 24 et plus) */
export const RYTHME: Record<string, { lever: number; coucher: number; gouts: Gouts; miam: string }> = {
  mochi: { lever: 7.5, coucher: 21.5, miam: 'peche', gouts: { gouter: 5, sieste: 3, banc: 2, discute: 3, balade: 1.5, jardin: 1 } },
  balun: { lever: 9, coucher: 20.5, miam: 'poire', gouts: { sieste: 6, banc: 3, lire: 2, etoiles: 2, discute: 2, balade: 1, gouter: 2 } },
  caramel: { lever: 8, coucher: 24.5, miam: 'orange', gouts: { balade: 4, filet: 3, discute: 4, peche: 1, gouter: 1.5, etoiles: 1.5 } },
  praline: { lever: 6.5, coucher: 22, miam: 'cerise', gouts: { filet: 5, chante: 4, discute: 4, balade: 2, jardin: 1.5, gouter: 1 } },
  noisette: { lever: 7, coucher: 25, miam: 'pomme', gouts: { lire: 6, etoiles: 5, filet: 2, banc: 1, discute: 2, balade: 1 } },
  rosalie: { lever: 7, coucher: 22.5, miam: 'cerise', gouts: { jardin: 4, mer: 4, chante: 2, discute: 3, lire: 2, balade: 1.5 } },
  gaston: { lever: 7, coucher: 22, miam: 'poire', gouts: { balade: 4, mer: 3, banc: 3, lire: 3, discute: 3, gouter: 1 } },
  pistache: { lever: 6, coucher: 21, miam: 'pomme', gouts: { mer: 5, banc: 3, jardin: 2, sieste: 2, peche: 2, discute: 2, balade: 1 } },
  oscar: { lever: 4.5, coucher: 21, miam: 'orange', gouts: { peche: 9, mer: 3, sieste: 1.5, discute: 2, balade: 1, gouter: 1.5 } },
  paquerette: { lever: 6, coucher: 21.5, miam: 'peche', gouts: { jardin: 8, filet: 1.5, discute: 3, balade: 1.5, chante: 1, mer: 1 } },
};
/** ce qui se fait plutôt à un moment de la journée (sinon : 1) */
const MOMENT: Record<'matin' | 'midi' | 'aprem' | 'soir', Gouts> = {
  matin: { jardin: 2, peche: 1.6, balade: 1.5, filet: 1.4, sieste: 0, etoiles: 0, gouter: 0.4 },
  midi: { gouter: 5, maison: 2.5, banc: 1.5, discute: 1.4, sieste: 0.6, etoiles: 0, peche: 0.6, jardin: 0.5 },
  aprem: { sieste: 1.6, lire: 1.6, discute: 1.5, etoiles: 0 },
  soir: { discute: 2, mer: 2, etoiles: 3, chante: 1.5, banc: 1.3, maison: 1.5, jardin: 0.3, filet: 0.2, sieste: 0, gouter: 0.5 },
};
export const momentDe = (h: number) => (h < 11 ? 'matin' : h < 14 ? 'midi' : h < 18 ? 'aprem' : 'soir') as 'matin' | 'midi' | 'aprem' | 'soir';
const DEDANS = (a: Act) => a === 'maison' || a === 'dormir';
const CRENEAU = 240000;   // durée d'une occupation, en ms réelles

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; };
const alea = (graine: string) => { let a = hash(graine); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const heure = () => (window as any).__forceHour ?? gameTime().h;
const dort = (vid: string, h: number) => { const r = RYTHME[vid]; return h < r.lever ? h + 24 >= r.coucher : h >= r.coucher; };

let memo = { cle: '', plan: new Map<string, { act: Act; avec: string[] }>() };
/** qui fait quoi en ce moment, pour tous les habitants installés */
export function programme(vids: string[], creneau = Math.floor(Date.now() / CRENEAU), h = heure(), pluie = METEO.pluie.value > 0.3) {
  const m = momentDe(h), nuit = h >= 20 || h < 4.5, ids = [...vids].filter((v) => RYTHME[v]).sort();
  const cle = [creneau, m, nuit, pluie, ids, ids.map((v) => +dort(v, h)).join(''), ids.find((v) => estFete(v)) ?? '', h >= 11 && h < 20.5].join('|');
  if (memo.cle === cle) return memo.plan;
  const plan = new Map<string, { act: Act; avec: string[] }>(), bavards: string[] = [];
  for (const v of ids) {
    if (dort(v, h)) { plan.set(v, { act: 'dormir', avec: [] }); continue; }
    const r = alea(v + creneau), g: Gouts = { maison: 0.9, ...RYTHME[v].gouts }, L: [Act, number][] = [];
    for (const [a, w] of Object.entries(g) as [Act, number][]) {
      let k = w * (MOMENT[m][a] ?? 1);
      if (a === 'etoiles' && !nuit) k = 0;
      if (nuit && (a === 'filet' || a === 'jardin' || a === 'lire')) k = 0;
      // sous la pluie : à l'abri, sauf la pêche, l'eau et les amoureux de la pluie
      if (pluie) k *= a === 'maison' ? 5 : a === 'peche' ? 1.2 : a === 'mer' && v === 'pistache' ? 1 : a === 'balade' ? 0.5 : 0.1;
      L.push([a, k]);
    }
    let x = r() * L.reduce((s, q) => s + q[1], 0), act: Act = 'balade';
    for (const [a, k] of L) if ((x -= k) <= 0) { act = a; break; }
    if (act === 'discute') bavards.push(v);
    plan.set(v, { act, avec: [] });
  }
  // anniversaire : dans l'après-midi et en soirée, on se retrouve devant chez l'habitant fêté
  const roi = ids.find((v) => estFete(v) && plan.get(v)!.act !== 'dormir');
  if (roi && h >= 11 && h < 20.5 && !pluie) {
    const amis = ids.filter((v) => v !== roi && plan.get(v)!.act !== 'dormir').sort((a, b) => hash(a + creneau) - hash(b + creneau)).slice(0, 4), G = [roi, ...amis];
    if (G.length > 1) for (const v of G) { plan.set(v, { act: 'discute', avec: G }); const k = bavards.indexOf(v); if (k >= 0) bavards.splice(k, 1); }
  }
  // on se retrouve à deux ou à trois ; tout seul, on va se promener
  const r = alea('groupe' + creneau); bavards.sort((a, b) => hash(a + creneau) - hash(b + creneau));
  while (bavards.length) {
    const G = bavards.splice(0, bavards.length === 3 || (bavards.length > 4 && r() < 0.3) ? 3 : 2);
    for (const v of G) { if (G.length < 2) plan.set(v, { act: 'balade', avec: [] }); else plan.get(v)!.avec = G; }
  }
  memo = { cle, plan };
  return plan;
}

// ---------- petits objets ----------
const mat = (c: number, o: any = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
function livre(c: number) {
  const g = new THREE.Group(), M = mat(c), pa = mat(0xfff6e2);
  for (const s of [-1, 1]) {
    const f = new THREE.Group(); f.rotation.z = s * 0.22;
    const co = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.01, 0.15), M), p = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.016, 0.138), pa);
    co.position.set(s * 0.058, 0, 0); p.position.set(s * 0.055, 0.012, 0); f.add(co, p); g.add(f);
  }
  g.position.set(0, 0.375, 0.235); g.rotation.x = 0.75; return g;
}
function lanterne() {
  const g = new THREE.Group(), fer = mat(0x5a4636, { roughness: 0.5 });
  const verre = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.075, 12), mat(0xffd98a, { emissive: 0xffb545, emissiveIntensity: 1.6 }));
  const bas = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.016, 14), fer), toit = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.04, 14), fer);
  const anse = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.005, 6, 16, Math.PI), fer);
  bas.position.y = -0.046; toit.position.y = 0.055; anse.position.y = 0.07; g.add(verre, bas, toit, anse); g.position.y = -0.1;
  const tenue = new THREE.Group(); tenue.position.set(0.02, -0.235, 0.045); tenue.add(g); return tenue;
}
const COUV: Record<string, number> = { balun: 0x6e96dc, noisette: 0x5fae86, rosalie: 0xe58aa0, gaston: 0x7a5a8c };

// ---------- comportement ----------
const API = () => (window as any).__animPersosAPI;
const tourner = (T: any, ry: number, dt: number) => { let a = ry - T.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); T.root.rotation.y += a * Math.min(1, dt * 6); };

export class Vie {
  private absent = false;
  private vu = 0;
  constructor(private g: any) {}
  est(n: any) { return !n.staff && !!RYTHME[n.id]; }
  private maison(vid: string) { return this.g.island.buildings.find((b: any) => b.kind === 'house' && b.villager === vid); }
  private plan(vid: string) {
    const ids = this.g.npcs.filter((n: any) => this.est(n)).map((n: any) => n.id);
    return programme(ids).get(vid) ?? { act: 'balade' as Act, avec: [] as string[] };
  }
  /** l'habitant est-il chez lui ? (ce qu'on voit fait foi ; avant la première image : ce qui est prévu) */
  chezLui(vid: string) { const n = this.g.npcs.find((x: any) => x.id === vid); return n?.vie ? n.vie.dedans : !!RYTHME[vid] && DEDANS(this.plan(vid).act); }

  private objet(n: any, o: THREE.Object3D | null, ou: 'body' | 'armR' = 'body') {
    const V = n.vie; V.obj?.removeFromParent(); V.obj = o; if (!o) return;
    o.traverse((m: any) => { if (m.isMesh) m.castShadow = true; }); n.toy[ou].add(o);
  }
  private outil(n: any, k: string) { if (n.toy.tool !== k) n.toy.setTool(k); }
  /** range tout avant de changer d'occupation */
  private ranger(n: any) {
    const T = n.toy, V = n.vie; this.objet(n, null); this.outil(n, 'none'); this.sansLigne(n);
    if (V.sol) { T.anim.sit = false; V.sol = false; }
    if (n.__bench?.sitting) n.__bench.t = 0;
    if (T.anim.action === 'fish') T.anim.action = '';
    if (T.baseMood !== 'smile') T.setMood('smile');
  }
  private sansLigne(n: any) { const L = n.vie.ligne; if (L) { L.bob.removeFromParent(); L.fil.removeFromParent(); L.fil.geometry.dispose(); n.vie.ligne = null; } }

  // ---- où aller ? ----
  private pres(n: any, x: number, z: number, max = 1.2) { const q = this.g.chemins.proche(x, z, max); return q && this.g.chemins.relie(n.toy.root.position, q) ? q : null; }
  private autour(n: any, r: () => number, d0: number, d1: number, c: THREE.Vector3 = n.home) {
    for (let k = 0; k < 14; k++) { const a = r() * 6.283, d = d0 + r() * (d1 - d0), q = this.pres(n, c.x + Math.cos(a) * d, c.z + Math.sin(a) * d, 0.8); if (q) return q; }
    return null;
  }
  private plantes(n: any, re: RegExp, max: number) {
    const L: any[] = []; for (const t of this.g.island.things.values()) if (re.test(t.type) && t.mesh && Math.hypot(t.mesh.position.x - n.home.x, t.mesh.position.z - n.home.z) < max) L.push(t);
    return L;
  }
  /** se placer à côté de quelque chose, tourné vers lui */
  private aCote(n: any, p: THREE.Vector3, d: number, r: () => number) {
    const a0 = r() * 6.283;
    for (let k = 0; k < 8; k++) { const a = a0 + k * 0.785, q = this.pres(n, p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, 0.35); if (q && Math.hypot(q.x - p.x, q.z - p.z) > 0.45) return { p: q, ry: Math.atan2(p.x - q.x, p.z - q.z), vers: p.clone() }; }
    return null;
  }
  private bordEau(n: any, r: () => number) {
    const dir = new THREE.Vector3(), I = this.g.island;
    for (let k = 0; k < 40; k++) {
      const q = this.autour(n, r, 4, 34); if (!q || I.decks.some((d: any) => q.x > d.x0 && q.x < d.x1 && q.z > d.z0 && q.z < d.z1)) continue;   // au bord de l'eau, pas sur le ponton
      const a0 = r() * 6.283;
      for (let j = 0; j < 8; j++) {
        const a = a0 + j * 0.785; dir.set(Math.sin(a), 0, Math.cos(a));
        const w = I.nearWater(q.x, q.z, dir);
        // de l'eau franche, pas une berge : encore de l'eau un peu plus loin
        if (w && waterAt(w.p.x + dir.x * 0.7, w.p.z + dir.z * 0.7) && Math.abs(w.p.y - q.y) < 1.4) return { p: q, ry: a, vers: w.p.clone() };
      }
    }
    return null;
  }
  /** lieu de rencontre du moment, le même pour tout le monde : devant la boutique, la mairie, le musée ou le camping */
  private lieu(creneau: number) {
    const L = this.g.island.buildings.filter((b: any) => /^(boutique|mairie|musee|camping)$/.test(b.kind)).sort((a: any, b: any) => (a.id < b.id ? -1 : 1));
    return L.length ? (L[hash('lieu' + creneau) % L.length].door as THREE.Vector3).clone().add(new THREE.Vector3(0, 0, 3)) : null;
  }
  /** comme `autour`, mais pas collé à quelqu'un qui est déjà là ou qui y va */
  private place(n: any, r: () => number, d0: number, d1: number, c: THREE.Vector3) {
    for (let k = 0; k < 5; k++) { const q = this.autour(n, r, d0, d1, c); if (q && !this.g.npcs.some((x: any) => x !== n && x.vie && !x.vie.dedans && x.vie.spot?.p.distanceTo(q) < 1.1)) return q; }
    return null;
  }
  private choisir(n: any): { p: THREE.Vector3; ry?: number; vers?: THREE.Vector3 } | null {
    const V = n.vie, r = alea([n.id, V.creneau, V.act, V.tour].join()), un = (L: any[]) => L[Math.floor(r() * L.length)];
    const lieu = this.lieu(V.creneau), sort = lieu && hash('sortie' + n.id + V.creneau) % 100 < 55 ? lieu : null;   // une fois sur deux, on va là où il y a du monde
    switch (V.act as Act) {
      case 'jardin': case 'filet': {
        const L = this.plantes(n, V.act === 'jardin' ? /^(flower|plant|berry)$/ : /^flower$/, V.act === 'jardin' ? 16 : 24);
        for (let k = 0; k < 6 && L.length; k++) { const q = this.aCote(n, un(L).mesh.position, V.act === 'jardin' ? 0.85 : 1.1, r); if (q) return q; }
        break;
      }
      case 'sieste': {
        const L = this.plantes(n, /^tree$/, 20);
        for (let k = 0; k < 6 && L.length; k++) { const q = this.aCote(n, un(L).mesh.position, 0.95, r); if (q) return { p: q.p, ry: q.ry! + Math.PI }; }
        break;
      }
      case 'peche': case 'mer': { const q = this.bordEau(n, r); if (q) return q; break; }
      case 'discute': {
        // même lieu pour tout le groupe : près de chez le premier, en rond
        const G: string[] = V.avec, chef = this.g.npcs.find((x: any) => x.id === G[0]); if (!chef) break;
        const R = alea('rdv' + V.creneau + G[0]), q = (lieu && R() < 0.65 && this.autour(n, R, 0.5, 3.5, lieu)) || this.autour(n, R, 3, 9, chef.home); if (!q) break;
        const a = (G.indexOf(n.id) / G.length) * 6.283 + 0.6, d = G.length > 3 ? 1.05 : G.length > 2 ? 0.72 : 0.6, s = this.pres(n, q.x + Math.cos(a) * d, q.z + Math.sin(a) * d, 0.5);
        if (s) return { p: s, ry: Math.atan2(q.x - s.x, q.z - s.z) };
        break;
      }
      case 'etoiles': case 'gouter': case 'chante': case 'lire': case 'banc': { const q = (sort && this.place(n, r, 1.5, 5.5, sort)) || this.autour(n, r, 2.5, 9); if (q) return { p: q, ry: (r() - 0.5) * 2.2 }; break; }
    }
    const q = (sort && V.act === 'balade' && V.tour < 2 && this.place(n, r, 1, 6, sort)) || this.autour(n, r, 4, V.act === 'balade' ? 26 : 10); return q && { p: q };
  }

  // ---- entrer, sortir ----
  private seuil(n: any) { const b = this.maison(n.id); return b ? this.g.chemins.proche(b.door.x, b.door.z + 0.3, 1.6) : null; }
  private rentrer(n: any) { const V = n.vie; this.ranger(n); V.dedans = true; V.porte = null; V.phase = 'fait'; n.target = null; n.nav = null; n.toy.root.visible = false; }
  private sortir(n: any) {
    const V = n.vie, s = this.seuil(n); if (!s) return;
    // ne sort pas à travers quelqu'un qui attend devant la porte
    if (this.g.where === 'home' && !this.g.interior && this.g.pos.distanceTo(s) < 0.7) return;
    V.dedans = false; n.toy.root.position.copy(s); n.toy.root.rotation.y = 0; n.toy.root.visible = !this.g.interior; n.toy.anim.sit = false; V.phase = ''; V.pause = 0.5;
    // la porte s'ouvre et on avance depuis le seuil
    const b = this.maison(n.id); if (b && Math.abs(s.x - b.door.x) < 0.8) { b.__dHold = 1.5; V.porte = { t: 0, de: b.door.clone().add(new THREE.Vector3(0, 0, -1)).setY(s.y), a: s, sort: true }; n.toy.root.position.copy(V.porte.de); }
  }

  /** ouvre la porte et entre */
  private passer(n: any, s: THREE.Vector3 | null) {
    const b = this.maison(n.id), p = n.toy.root.position; if (!b || !s || Math.abs(p.x - b.door.x) > 1 || p.z < b.door.z - 0.3) return this.rentrer(n);
    b.__dHold = 1.5; n.vie.porte = { t: 0, de: p.clone(), a: b.door.clone().add(new THREE.Vector3(0, 0, -1)).setY(p.y), sort: false };
  }
  private franchir(n: any, dt: number) {
    const V = n.vie, D = V.porte, T = n.toy; D.t += dt; const u = Math.min(1, Math.max(0, (D.t - 0.35) / 1.1));
    tourner(T, D.sort ? 0 : Math.atan2(D.a.x - D.de.x, D.a.z - D.de.z), dt * 1.6); T.root.position.lerpVectors(D.de, D.a, u); { const v = D.sort ? 1 - u : u; T.root.position.y += 0.19 * THREE.MathUtils.smoothstep(v, 0.22, 0.5); }   // les marches du perron T.anim.speed = u > 0 && u < 1 ? 0.45 : 0;
    T.update(dt); this.pose(n, dt);
    if (u >= 1) { V.porte = null; if (!D.sort) this.rentrer(n); }
  }

  /** nouvelle occupation si l'heure a tourné */
  private maj(n: any) {
    const V = n.vie, p = this.plan(n.id), c = Math.floor(Date.now() / CRENEAU);
    if (V.act === p.act && V.creneau === c && String(V.avec) === String(p.avec)) return false;
    const suite = V.act === p.act && DEDANS(p.act);
    V.act = p.act; V.avec = p.avec; V.creneau = c; V.tour = 0; V.rate = 0;
    if (!suite) { this.ranger(n); V.phase = ''; n.target = null; }
    return true;
  }

  /** une fois par image, avant les habitants */
  tick() {
    const g = this.g; if (!g.started || !g.island) return;
    if (g.save?.daily && g.save.daily['fait:poufs0'] === undefined) g.save.daily['fait:poufs0'] = g.save.money;   // pour savoir si la journée a rapporté
    const loin = !!g.interior || g.where !== 'home';
    // dans un bâtiment, le jeu ne s'occupe plus de l'île : on le voit au temps écoulé
    const t = performance.now(); if (loin || t - this.vu > 1500) this.absent = true; this.vu = t;
    for (const n of g.npcs) {
      if (!this.est(n)) continue;
      if (!n.vie) { n.vie = { act: '', avec: [], creneau: -1, tour: 0, phase: '', dedans: false, t: 0, pause: 0, rate: 0, obj: null, ligne: null, sol: false }; this.maj(n); if (DEDANS(n.vie.act)) this.rentrer(n); else this.poser(n); continue; }
      if (loin) { if (g.interiorBld?.villager !== n.id) this.maj(n); continue; }
      if (this.absent) {   // retour dehors : ceux qu'on ne voit pas sont déjà là où ils devaient aller
        const V = n.vie, d = DEDANS(V.act), s = d ? this.seuil(n) : n.target;
        if (d !== V.dedans || n.target) { if (n.toy.root.position.distanceTo(g.pos) > 16 && !(s && g.pos.distanceTo(s) < 10)) d ? this.rentrer(n) : this.poser(n); }
        n.toy.root.visible = !V.dedans;
      }
      const fete = estFete(n.id); if (fete !== !!n.vie.chapeau) { if (fete) n.toy.head.add((n.vie.chapeau = chapeauFete(0.27))); else { n.vie.chapeau.removeFromParent(); n.vie.chapeau = null; } }
      if (n.vie.dedans) { this.maj(n); if (!DEDANS(n.vie.act)) this.sortir(n); }
    }
    if (!loin) this.absent = false;
  }
  /** place directement quelqu'un là où il doit être (début de partie, retour de voyage) */
  private poser(n: any) {
    const V = n.vie, s = this.choisir(n); V.dedans = false; n.toy.root.visible = !this.g.interior && this.g.where === 'home';
    if (!s || s.p.distanceTo(this.g.pos) < 1) { V.phase = ''; return; }
    n.toy.root.position.copy(s.p); if (s.ry !== undefined) n.toy.root.rotation.y = s.ry; V.spot = s; n.target = null; this.commencer(n);
  }

  // ---- une image de la vie d'un habitant ----
  update(n: any, dt: number, banc: (n: any, dt: number) => void) {
    const T = n.toy, V = n.vie, g = this.g;
    if (!T.root.visible) return;
    if (g.ui.talkingTo === T) { T.anim.speed = 0; if (V.ligne) this.fil(n, dt); T.update(dt); this.pose(n, dt); return; }
    if (V.porte) return this.franchir(n, dt);
    this.maj(n);
    if (V.pause > 0 && !n.__bench) { V.pause -= dt; T.anim.speed = 0; T.update(dt); this.pose(n, dt); return; }
    if (n.__bench) {   // en route vers un banc, ou assis dessus (animPersos.ts)
      const B = n.__bench; n.wait = 9; if (B.sitting && !B.vu) { B.vu = true; B.t = 45 + Math.random() * 40; this.debut(n); }
      banc(n, dt); if (!n.__bench) { this.objet(n, null); V.phase = ''; V.tour++; } this.pose(n, dt); return;
    }
    if (DEDANS(V.act)) {
      const s = this.seuil(n), d = s ? T.root.position.distanceTo(s) : 0;
      if (V.phase !== 'va') { V.phase = 'va'; V.rate = 0; n.target = s; }
      else if (!n.target) { if (d < 0.8 || !s || V.rate >= 3) return this.passer(n, s); V.rate++; n.target = s; }
    } else if (V.phase === '') {
      if ((V.act === 'banc' || V.act === 'lire') && API()?.goBench(n, 16)) { T.update(dt); return; }
      const s = this.choisir(n);
      if (s) { V.spot = s; n.target = s.p.clone(); V.phase = 'va'; } else V.pause = 4;
    } else if (V.phase === 'va' && !n.target) {
      if (T.root.position.distanceTo(V.spot.p) < 0.6) this.commencer(n);
      else if (++V.rate > 3) { V.rate = 0; V.tour++; V.phase = ''; V.pause = 5; }
      else if (n.navFail) { V.tour++; V.phase = ''; } else n.target = V.spot.p.clone();   // on l'a arrêté pour lui parler : il repart
    }
    if (n.target) {
      const pluie = METEO.pluie.value > 0.3;
      if (V.act === 'filet') this.outil(n, 'net'); else if (V.act === 'peche') this.outil(n, 'rod'); else if (V.act === 'jardin') this.outil(n, 'can');
      g.chemins.marche(n, dt, pluie ? 2.6 : n.id === 'pistache' || n.id === 'balun' ? 1.15 : 1.5, pluie ? 0.95 : 0.5);
    } else { T.anim.speed = 0; if (V.phase === 'fait') this.faire(n, dt); }
    const h = heure(), noir = (h >= 19 || h < 5.5) && !!n.target && T.tool === 'none';
    if (noir && !V.obj) { this.objet(n, lanterne(), 'armR'); V.lampe = true; } else if (!noir && V.lampe) { this.objet(n, null); V.lampe = false; }
    T.update(dt); this.pose(n, dt);
  }
  private commencer(n: any) {
    const V = n.vie, T = n.toy; V.phase = 'fait'; V.t = 0; V.k = 1.2; V.rate = 0;
    V.geste = !V.spot.vers && /^(jardin|filet|peche)$/.test(V.act) ? 'balade' : V.act;   // ni fleur ni eau à portée : on se promène
    if (V.lampe) { this.objet(n, null); V.lampe = false; }
    V.duree = (V.geste === 'balade' ? 3 : V.act === 'jardin' ? 9 : V.act === 'filet' ? 6 : 32) + Math.random() * 12;
    if (/^(lire|banc|gouter|sieste|etoiles)$/.test(V.act)) { T.anim.sit = true; V.sol = true; }
    this.debut(n);
  }
  /** ce qu'on sort en arrivant */
  private debut(n: any) {
    const V = n.vie, T = n.toy;
    if (V.act === 'lire') this.objet(n, livre(COUV[n.id] ?? 0xc9785a));
    if (V.act === 'gouter') { const o = P.itemMesh(RYTHME[n.id].miam, itemDef(RYTHME[n.id].miam), undefined, undefined); const b = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); o.scale.multiplyScalar(0.13 / Math.max(b.x, b.y, b.z)); const p = new THREE.Group(); p.add(o); p.position.set(0, 0.36, 0.22); this.objet(n, p); }
    if (V.act === 'sieste') T.setMood('sleepy');
    if (V.geste === 'peche') this.outil(n, 'rod');
  }
  private faire(n: any, dt: number) {
    const V = n.vie, T = n.toy, A = API(), p = T.root.position; V.t += dt; V.k -= dt;
    if (V.spot?.ry !== undefined) tourner(T, V.spot.ry, dt);
    const go = V.k <= 0;
    switch (V.geste as Act) {
      case 'jardin':
        this.outil(n, 'can');
        if (go && !T.anim.action) { T.act('water'); V.k = 2.4; V.goutte = 0.35; }
        if (V.goutte > 0 && (V.goutte -= dt) <= 0) A?.splash(V.spot.vers.clone().setY(p.y + 0.05), 0.16);
        break;
      case 'filet':
        if (go && !T.anim.action) { T.act('swing'); V.k = 2.2 + Math.random() * 1.5; if (Math.random() < 0.35) T.setMood('happy', 1.6); }
        break;
      case 'peche':
        if (!V.ligne) { if (V.t > 0.5) this.lancer(n); }
        else this.fil(n, dt);
        break;
      case 'discute': {
        const G = V.avec as string[], la = G.map((id) => this.g.npcs.find((x: any) => x.id === id)).filter((x: any) => x?.vie?.phase === 'fait' && x.toy.root.visible && x.toy.root.position.distanceTo(p) < 3);
        // chacun son tour, au même rythme pour tout le groupe
        const tour = Math.floor(Date.now() / 3200) % G.length;
        if (la.length > 1 && go && G[tour] === n.id) {
          const humeur = ['smile', 'happy', 'surprised', 'happy', 'love'][Math.floor(Math.random() * 5)];
          T.talk(2.2); A && (A.st(T).speak = { t: 0, dur: 2.3, mood: humeur }); if (humeur !== 'smile') T.setMood(humeur, 2.2); V.k = 2.8;
          for (const o of la) if (o !== n && Math.random() < 0.6) { A && (A.st(o.toy).nod = { t: -0.8 }); if (Math.random() < 0.3) o.toy.setMood('happy', 1.4); }
        }
        if (la.length < 2) V.t = Math.min(V.t, 5);
        V.duree = 999; break;
      }
      case 'sieste': if (go) { V.k = 1.3; V.z = ((V.z ?? 0) + 1) % 3; A?.zed(T.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.3, 0)), V.z); } V.duree = 999; break;
      case 'chante': if (go) { V.k = 2.6; T.setMood('happy', 2.2); T.talk(1.8); if (Math.random() < 0.5) A?.heart(T.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.3, 0))); } break;
      case 'gouter': if (go) { V.k = 2.4; V.croque = 0.7; T.setMood('happy', 1.2); } if (V.croque > 0) V.croque -= dt; break;
      case 'lire': case 'etoiles': case 'mer': V.duree = Math.max(V.duree, 60); if (go) { V.k = 7 + Math.random() * 6; if (Math.random() < 0.4) T.setMood(V.act === 'lire' ? 'surprised' : 'happy', 1.6); } break;
    }
    if (V.t > V.duree) { this.ranger(n); V.tour++; V.phase = ''; V.pause = 0.6; }
  }

  // ---- pêche : bouchon et fil ----
  private lancer(n: any) {
    const V = n.vie, T = n.toy; T.act('cast');
    const bob = P.bobber(), fil = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffffff }));
    fil.frustumCulled = false; bob.visible = fil.visible = false; this.g.scene.add(bob, fil);
    const m = T.toolSlot.children[0], b = new THREE.Box3(); let haut = 1;
    if (m) { m.updateMatrixWorld(true); const inv = m.matrixWorld.clone().invert(); m.traverse((o: any) => { if (o.isMesh) { o.geometry.boundingBox || o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld))); } }); haut = b.max.y; }
    V.ligne = { bob, fil, t: 0, haut, z: (b.min.z + b.max.z) / 2, prise: 9 + Math.random() * 16 };
  }
  private fil(n: any, dt: number) {
    const V = n.vie, T = n.toy, L = V.ligne, A = API(), eau: THREE.Vector3 = V.spot.vers, m = T.toolSlot.children[0]; if (!m) return;
    L.t += dt; m.updateWorldMatrix(true, false);
    const bout = m.localToWorld(new THREE.Vector3(0, L.haut, 0)), u = Math.min(1, Math.max(0, (L.t - 0.42) / 0.55));
    L.bob.visible = L.fil.visible = L.t > 0.42;
    L.bob.position.lerpVectors(bout, eau, u); L.bob.position.y += Math.sin(u * Math.PI) * 0.7 + (u >= 1 ? Math.sin(L.t * 2.1) * 0.012 : 0);
    if (u >= 1 && !L.plouf) { L.plouf = true; A?.splash(eau, 0.25); A?.ripple(eau, 0.2); }
    if (!T.anim.action) T.act('fish');
    if (L.t > L.prise) {   // ça mord : le bouchon plonge, on ferre
      L.bob.position.y -= 0.07 + Math.sin(L.t * 22) * 0.03;
      if (L.t > L.prise + 0.8) { A?.splash(eau, 0.5); this.sansLigne(n); T.anim.action = ''; T.act('pickup'); T.setMood(Math.random() < 0.7 ? 'happy' : 'surprised', 2.5); V.t = -2; V.duree = 60; return; }
    }
    const p = L.fil.geometry.attributes.position; p.setXYZ(0, bout.x, bout.y, bout.z); p.setXYZ(1, L.bob.position.x, L.bob.position.y + 0.03, L.bob.position.z); p.needsUpdate = true;
  }

  /** bras et tête pendant qu'on lit, qu'on mange, qu'on regarde le ciel (par-dessus l'animation normale) */
  private pose(n: any, dt: number) {
    const V = n.vie, T = n.toy; const veut = V.phase === 'fait' || n.__bench?.sitting ? (V.act === 'lire' && V.obj ? 1 : V.act === 'gouter' && V.obj ? 2 : V.act === 'etoiles' ? 3 : V.act === 'sieste' ? 4 : V.act === 'chante' ? 5 : 0) : 0;
    if (V.quoi !== veut && (V.p ?? 0) > 0.02) V.p = Math.max(0, V.p - dt * 4); else { V.quoi = veut; V.p = Math.min(1, (V.p ?? 0) + dt * 3); }
    const k = V.p * V.p * (3 - 2 * V.p), t = performance.now() / 1000, m = (o: any, a: string, v: number) => { o.rotation[a] += (v - o.rotation[a]) * k; };
    if (V.lampe) { m(T.armR, 'x', -0.55); if (V.obj) V.obj.rotation.x = -T.armR.rotation.x; }
    switch (V.quoi) {
      case 1: m(T.armL, 'x', -1.15); m(T.armR, 'x', -1.15); m(T.armL, 'z', 0.28); m(T.armR, 'z', -0.28); m(T.head, 'x', 0.24 + Math.sin(t * 0.5) * 0.03); m(T.head, 'y', Math.sin(t * 0.9) * 0.1); break;
      case 2: { const c = V.croque > 0 ? Math.sin(((0.7 - V.croque) / 0.7) * Math.PI) : 0; m(T.armL, 'x', -1.1 - c * 0.55); m(T.armR, 'x', -1.1 - c * 0.55); m(T.armL, 'z', 0.3); m(T.armR, 'z', -0.3); if (V.obj) V.obj.position.set(0, 0.36 + c * 0.17, 0.22 + c * 0.07); m(T.head, 'x', 0.12 * c); break; }
      case 3: m(T.head, 'x', -0.42 + Math.sin(t * 0.3) * 0.04); m(T.armL, 'x', 0.5); m(T.armR, 'x', 0.5); break;
      case 4: m(T.head, 'x', 0.3 + Math.sin(t * 1.4) * 0.035); m(T.head, 'z', 0.14); break;
      case 5: T.body.rotation.z += Math.sin(t * 2.4) * 0.07 * k; m(T.head, 'z', Math.sin(t * 2.4 + 0.5) * 0.12); m(T.armL, 'z', -0.5 - Math.sin(t * 2.4) * 0.2); m(T.armR, 'z', 0.5 - Math.sin(t * 2.4) * 0.2); break;
    }
  }
}

/** branche la vie quotidienne sur les habitants ; à appeler après animPersos.ts (les bancs restent gérés là-bas) */
export function brancherVie(GP: any) {
  const avant = GP.updateNPC;
  GP.updateNPC = function (n: any, dt: number) {
    if (this.started && this.where === 'home' && n.vie) return this.vie.update(n, dt, (x: any, d: number) => avant.call(this, x, d));
    return avant.call(this, n, dt);
  };
}
