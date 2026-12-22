/**
 * Déplacements des habitants (feuille de route 6.8).
 * Avant : ligne droite vers un point au hasard, arrêt net au premier obstacle.
 * Maintenant : recherche de chemin (A*) sur une grille de 0,5 m, chemins de l'île préférés à l'herbe,
 * virages arrondis, départ et arrêt en douceur, et on s'écarte des autres au lieu de les traverser.
 *
 * Pour envoyer quelqu'un quelque part : `n.target = new Vector3(...)` comme avant ; `n.target` redevient null
 * à l'arrivée, ou si l'endroit est inaccessible (`n.navFail` vaut alors true).
 */
import * as THREE from 'three';
import { W, H, heightAt } from '../world/map';

const S = 0.5, NX = Math.ceil((W + 8) / S), NZ = Math.ceil((H + 8) / S);
const X0 = -NX * S / 2, Z0 = -NZ * S / 2;
/** demi-largeur d'un habitant */
export const RAYON = 0.3;
const SQ = Math.SQRT2;
const DIR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, SQ], [1, -1, SQ], [-1, 1, SQ], [-1, -1, SQ]];

type Search = { goal: number; from: number; heap: number[]; f: number[]; g: Map<number, number>; par: Map<number, number>; done: Set<number>; n: number };
type Nav = { goal: THREE.Vector3; search: Search | null; path: THREE.Vector3[]; i: number; stuck: number; tries: number; v: number; side: number; best: number };

export class Chemins {
  private y = new Float32Array(NX * NZ);      // hauteur où l'on tient debout ; NaN = pas encore regardé ; -1e3 = interdit
  private cost = new Float32Array(NX * NZ);
  private sig = '';
  private sigT = 0;
  private sweep = 0;
  private frais = 0;             // cases vérifiées à la suite depuis le dernier changement de l'île
  private zone: Int32Array | null = null;   // numéro de la partie de l'île (séparées par une rivière sans pont, une falaise sans rampe)
  /** nœuds restant à explorer pendant cette image, partagés entre tous les habitants */
  private budget = 0;

  constructor(private g: any) { this.y.fill(NaN); }

  private id(x: number, z: number) {
    const a = Math.round((x - X0) / S), b = Math.round((z - Z0) / S);
    return a < 0 || b < 0 || a >= NX || b >= NZ ? -1 : b * NX + a;
  }
  private px(k: number) { return X0 + (k % NX) * S; }
  private pz(k: number) { return Z0 + Math.floor(k / NX) * S; }

  /** à appeler une fois par image */
  tick(dt: number) {
    this.budget = 260;
    // prépare la carte petit à petit : les recherches suivantes sont immédiates
    for (let k = 0; k < 14; k++) { this.sweep = (this.sweep + 1) % (NX * NZ); this.look(this.sweep); }
    if (!this.zone && (this.frais += 14) >= NX * NZ) this.zones();
    if ((this.sigT -= dt) > 0) return;
    this.sigT = 1;
    const I = this.g.island;
    // un arbre coupé, une clôture ou un meuble posé, un pont, un bâtiment déplacé : la carte est refaite (au fur et à mesure des besoins)
    let h = 0;
    for (const o of I.objs.values()) h = (h * 31 + (o.i ?? 0) * 7 + (o.j ?? 0) * 13 + (o.r ?? 0)) | 0;
    for (const b of I.buildings) h = (h * 31 + (b.i ?? 0) * 7 + (b.j ?? 0) * 13) | 0;
    let n = 0;   // seulement ce qui bloque ou attire (cueillir une fleur ne change pas les chemins)
    for (const t of I.things.values()) if (/^(tree|rock|bush|berry|fence|path)$/.test(t.type)) { n++; h = (h + t.i * 7919 + t.j * 104729) | 0; }
    const s = [n, I.objs.size, I.buildings.length, I.bridgeList.length, I.solids.length, I.decks.length, h].join();
    if (s !== this.sig) { this.sig = s; this.y.fill(NaN); this.zone = null; this.frais = 0; }
  }

  private taille: number[] = [];   // nombre de cases de chaque partie
  private zones() {
    const L = this.zone = new Int32Array(NX * NZ), Y = this.y; let c = 0; this.taille = [0]; const q: number[] = [];
    for (let k = 0; k < L.length; k++) {
      if (L[k] || !(this.look(k) > -1e3)) continue;
      L[k] = ++c; q.push(k); this.taille[c] = 0;
      while (q.length) { const u = q.pop()!; this.taille[c]++; for (const d of [1, -1, NX, -NX]) { const w = u + d; if (w >= 0 && w < L.length && !L[w] && this.look(w) > -1e3 && Math.abs(Y[w] - Y[u]) <= 0.5) { L[w] = c; q.push(w); } } }
    }
  }
  /** peut-on aller à pied de a à b ? (true tant que la carte n'est pas finie) */
  relie(a: THREE.Vector3, b: THREE.Vector3) {
    if (!this.zone) return true;
    const p = this.proche(a.x, a.z, 1.6), q = this.proche(b.x, b.z, 1.6);
    return !!p && !!q && this.zone[this.id(p.x, p.z)] === this.zone[this.id(q.x, q.z)];
  }

  /** hauteur du sol si un habitant peut se tenir en (x,z), sinon null */
  private stand(x: number, z: number): number | null {
    const I = this.g.island;
    let r = I.canStand(x, z, heightAt(x, z), false);
    if (!r.ok && r.y) r = I.canStand(x, z, r.y, false);   // pont ou ponton : plus haut que le terrain
    if (!r.ok || r.swim) return null;
    // sur un pont (92 cm de large) on ne vérifie que le milieu du corps, sinon les ponts en biais seraient infranchissables
    if (I.bridgeList.some((b: any) => { const rx = x - b.x0, rz = z - b.z0, t = rx * b.dx + rz * b.dz; return t > -0.4 && t < b.len + 0.4 && Math.abs(-rx * b.dz + rz * b.dx) < 0.46; })) return r.y;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (!I.canStand(x + Math.cos(a) * RAYON, z + Math.sin(a) * RAYON, r.y, false).ok) return null; }
    return (window as any).__ileBlk?.(x, z) ? null : r.y;
  }
  private look(k: number) {
    let y = this.y[k];
    if (y !== y) {
      this.budget -= 5;
      const x = this.px(k), z = this.pz(k), h = this.stand(x, z);
      y = this.y[k] = h ?? -1e3;
      if (h !== null) {
        const c = this.g.island;
        // sur un chemin posé c'est plus agréable : on y passe si le détour reste court
        this.cost[k] = c.pathAt?.(x, z) ? 1 : 1.5;
      }
    }
    return y;
  }
  libre(x: number, z: number) { const k = this.id(x, z); return k >= 0 && this.look(k) > -1e3; }

  /** case praticable la plus proche, à moins de `max` mètres */
  proche(x: number, z: number, max = 2, zone = 0): THREE.Vector3 | null {
    const k0 = this.id(x, z); if (k0 < 0) return null;
    const a0 = k0 % NX, b0 = Math.floor(k0 / NX), R = Math.ceil(max / S);
    let best = -1, bd = max * max + 0.01;
    for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) {
      if (a0 + a < 0 || b0 + b < 0 || a0 + a >= NX || b0 + b >= NZ) continue;
      const k = (b0 + b) * NX + a0 + a, dx = this.px(k) - x, dz = this.pz(k) - z, d = dx * dx + dz * dz;
      if (d >= bd || !(this.look(k) > -1e3)) continue;
      // jamais un recoin fermé (entre un mur et un arbre) ; si `zone` est donnée, seulement cette partie de l'île
      if (this.zone && (zone ? this.zone[k] !== zone : this.taille[this.zone[k]] < 40)) continue;
      bd = d; best = k;
    }
    return best < 0 ? null : new THREE.Vector3(this.px(best), this.y[best], this.pz(best));
  }

  private begin(from: THREE.Vector3, to: THREE.Vector3): Search | null {
    const b = this.proche(to.x, to.z, 1.6), a = this.proche(from.x, from.z, 1.6) ?? this.proche(from.x, from.z, 4);
    if (!a || !b || (this.zone && this.zone[this.id(a.x, a.z)] !== this.zone[this.id(b.x, b.z)])) return null;
    const s: Search = { goal: this.id(b.x, b.z), from: this.id(a.x, a.z), heap: [], f: [], g: new Map(), par: new Map(), done: new Set(), n: 0 };
    s.g.set(s.from, 0); this.push(s, s.from, 0);
    return s;
  }
  /** tas binaire : h = cases, f = estimation de chacune (même ordre) */
  private push(s: Search, k: number, f: number) {
    const h = s.heap, F = s.f; let i = h.push(k) - 1; F.push(f);
    while (i > 0) { const p = (i - 1) >> 1; if (F[p] <= f) break; h[i] = h[p]; F[i] = F[p]; i = p; }
    h[i] = k; F[i] = f;
  }
  private pop(s: Search) {
    const h = s.heap, F = s.f, top = h[0], k = h.pop()!, f = F.pop()!;
    if (h.length) {
      let i = 0;
      for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && F[c + 1] < F[c]) c++; if (F[c] >= f) break; h[i] = h[c]; F[i] = F[c]; i = c; }
      h[i] = k; F[i] = f;
    }
    return top;
  }
  /** avance la recherche ; true = trouvé, false = impossible, null = pas fini */
  private run(s: Search): boolean | null {
    const gx = s.goal % NX, gz = Math.floor(s.goal / NX);
    while (this.budget > 0) {
      if (!s.heap.length || s.n > 24000) return false;
      const k = this.pop(s); if (s.done.has(k)) continue;
      if (k === s.goal) return true;
      s.done.add(k); s.n++; this.budget--;
      const a = k % NX, b = Math.floor(k / NX), y = this.look(k), gk = s.g.get(k)!;
      for (const [da, db, l] of DIR) {
        const a2 = a + da, b2 = b + db; if (a2 < 0 || b2 < 0 || a2 >= NX || b2 >= NZ) continue;
        const q = b2 * NX + a2; if (s.done.has(q)) continue;
        const y2 = this.look(q); if (y2 <= -1e3 || Math.abs(y2 - y) > 0.5) continue;
        if (da && db && (this.look(b * NX + a2) <= -1e3 || this.look(b2 * NX + a) <= -1e3)) continue;   // ne coupe pas les coins
        const c = gk + l * this.cost[q], old = s.g.get(q);
        if (old !== undefined && old <= c) continue;
        s.g.set(q, c); s.par.set(q, k);
        const dx = Math.abs(a2 - gx), dz = Math.abs(b2 - gz);
        this.push(s, q, c + Math.max(dx, dz) + (SQ - 1) * Math.min(dx, dz));
      }
    }
    return null;
  }
  /** peut-on aller tout droit de a à b (sans quitter un chemin posé) ? */
  private droit(a: number, b: number) {
    const x0 = this.px(a), z0 = this.pz(a), dx = this.px(b) - x0, dz = this.pz(b) - z0, n = Math.ceil(Math.hypot(dx, dz) / 0.2);
    const c = Math.max(this.cost[a], this.cost[b]); let y = this.y[a];
    for (let i = 1; i <= n; i++) {
      const k = this.id(x0 + dx * i / n, z0 + dz * i / n), h = this.look(k);
      if (h <= -1e3 || Math.abs(h - y) > 0.5 || this.cost[k] > c) return false;
      y = h;
    }
    return true;
  }
  private trace(s: Search) {
    const L: number[] = []; for (let k: number | undefined = s.goal; k !== undefined; k = s.par.get(k)) L.push(k);
    L.reverse();
    const out: THREE.Vector3[] = []; let i = 0;
    while (i < L.length - 1) {
      let j = Math.min(L.length - 1, i + 24); while (j > i + 1 && !this.droit(L[i], L[j])) j--;
      out.push(new THREE.Vector3(this.px(L[j]), this.y[L[j]], this.pz(L[j]))); i = j;
    }
    return out;
  }

  private stop(n: any, fail: boolean) { n.nav = null; n.target = null; n.navFail = fail; n.toy.anim.speed = 0; }

  /** fait marcher `n` vers `n.target` pendant dt secondes ; vmax en m/s */
  marche(n: any, dt: number, vmax: number, anim = 0.5) {
    const T = n.toy, p: THREE.Vector3 = T.root.position;
    let V: Nav = n.nav;
    if (!V || !V.goal.equals(n.target)) {
      const s = this.begin(p, n.target);
      n.navFail = false;
      V = n.nav = { goal: n.target.clone(), search: s, path: [], i: 0, stuck: 0, tries: V && V.goal.equals(n.target) ? V.tries : 0, v: V?.v ?? 0, side: 0, best: 1e9 };
      if (!s) return this.stop(n, true);
    }
    if (V.search) {
      const r = this.run(V.search);
      if (r === null) { T.anim.speed = 0; V.v = 0; return; }
      if (!r) return this.stop(n, true);
      V.path = this.trace(V.search); V.search = null; V.i = 0; V.best = 1e9;
      if (!V.path.length) return this.stop(n, false);
    }
    const w = V.path[V.i], last = V.i === V.path.length - 1;
    let dx = w.x - p.x, dz = w.z - p.z; const d = Math.hypot(dx, dz);
    if (d < (last ? 0.12 : 0.3)) { V.i++; V.best = 1e9; if (last) return this.stop(n, false); return this.marche(n, dt, vmax, anim); }
    dx /= d; dz /= d;
    // les autres : on s'écarte d'un côté, et on laisse passer si la place manque
    let ox = 0, oz = 0, slow = 1;
    for (const o of this.gens(n)) {
      const ex = o.x - p.x, ez = o.z - p.z, e = Math.hypot(ex, ez);
      if (e > 1.5 || e < 1e-3 || Math.abs(o.y - p.y) > 1) continue;
      const front = (ex * dx + ez * dz) / e; if (front < 0.1) continue;
      if (!V.side) V.side = ex * dz - ez * dx > 0 ? -1 : 1;      // du côté où la personne n'est pas
      const k = (1.5 - e) * 1.5 * front; ox += dz * V.side * k; oz += -dx * V.side * k;
      if (e < 0.8) slow = Math.min(slow, 0.45);
    }
    if (!ox && !oz) V.side = 0;
    let mx = dx + ox, mz = dz + oz; const m = Math.hypot(mx, mz) || 1; mx /= m; mz /= m;
    // on tourne d'abord, on avance d'autant plus qu'on est de face
    let a = Math.atan2(mx, mz) - T.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a));
    T.root.rotation.x = T.root.rotation.z = 0;
    T.root.rotation.y += a * Math.min(1, dt * 7);
    const face = Math.max(0, Math.cos(a)), brake = last ? Math.min(1, 0.35 + d * 1.1) : 1;
    V.v += (vmax * face * face * brake * slow - V.v) * Math.min(1, dt * 6);
    const st = Math.min(V.v * dt, 0.2);
    let moved = false;
    for (const [ax, az] of [[mx, mz], [dx, dz], [mz, -mx], [-mz, mx]]) if ((moved = this.pas(n, p, ax * st, az * st))) break;
    if (!moved) V.v *= 0.5;
    T.anim.speed = moved ? anim * Math.max(0.3, V.v / vmax) : 0;
    // bloqué (quelqu'un reste devant, objet posé entre-temps) : nouveau chemin, puis on renonce
    if (d < V.best - 0.05) { V.best = d; V.stuck = 0; } else V.stuck += dt;
    if (V.stuck > 2.5) {
      const k = this.id(w.x, w.z); if (k >= 0) this.y[k] = NaN;
      if (++V.tries > 3) return this.stop(n, true);
      V.stuck = 0; V.best = 1e9; V.side = -V.side; V.search = this.begin(p, V.goal); if (!V.search) this.stop(n, true);
    }
  }
  private *gens(n: any) {
    const g = this.g;
    for (const o of g.npcs) if (o !== n && o.toy.root.visible) yield o.toy.root.position;
    if (g.where === 'home' && !g.interior && g.started) yield g.pos;
    for (const r of g.remotes.values()) if (r.toy.root.visible) yield r.toy.root.position;
  }
  private pas(n: any, p: THREE.Vector3, sx: number, sz: number) {
    const x = p.x + sx, z = p.z + sz, I = this.g.island, r = I.canStand(x, z, p.y, false);
    if (!r.ok || r.swim) return false;
    const blk = (window as any).__ileBlk; if (blk?.(x, z) && !blk(p.x, p.z)) return false;
    const L = Math.hypot(sx, sz) || 1, fx = x + sx / L * RAYON * 0.8, fz = z + sz / L * RAYON * 0.8;
    if (!I.canStand(fx, fz, r.y, false).ok && I.canStand(p.x + sx / L * 0.12, p.z + sz / L * 0.12, p.y, false).ok && this.libre(p.x, p.z)) return false;
    for (const o of this.gens(n)) { if (Math.abs(o.y - p.y) > 1) continue; const d = Math.hypot(o.x - x, o.z - z); if (d < 0.62 && d < Math.hypot(o.x - p.x, o.z - p.z)) return false; }
    p.x = x; p.z = z; p.y += (r.y - p.y) * 0.5; if (Math.abs(r.y - p.y) < 0.004) p.y = r.y;
    return true;
  }
}
