// Objets d'extérieur vraiment utilisables (22/12) : la brouette qu'on pousse et qu'on remplit, les tables où l'on met le couvert.
import * as THREE from 'three';
import { itemDef } from '../core/data';
import { cell, heightAt, idx, inside, isWater, toCell } from '../world/map';
import { objDef } from '../world/deco';
import { itemMesh, cyl, M } from '../world/props';

const TABLE = /pique_nique|table_bois|^f_table_(medium|small|low)$|^f_ile_(table|retro)$/;
export const estTable = (k: string) => TABLE.test(k);
const PLACES = 4, ECART = 1.12;   // places à table ; distance entre la personne et le milieu de la brouette

/** où poser les assiettes sur une table, selon sa taille en cases (repère de la table) */
function places(k: string): [number, number][] { const d = objDef(k); const w = d?.w ?? 1, h = d?.h ?? 1; if (w === 1) return [[0, 0.02], [0.2, -0.14], [-0.2, -0.14], [0, 0.24]]; if (h === 1) return [[-0.42, 0.05], [0.42, 0.05], [0, 0.08], [0, -0.16]]; return [[-0.42, 0.19], [0.42, -0.19], [0.42, 0.19], [-0.42, -0.19]]; }

/** branche la brouette et les tables sur le jeu */
export function brancherUtiles(GP: any) {
  // ---------- brouette ----------
  GP.prendreBrouette = function (o: any) {
    if (!this.allowed(this.edits['obj:' + o.id]?.by)) return this.refuse('Cette brouette appartient à un autre joueur : il doit te donner l\'accès.');
    const m = objDef('g_brouette')!.make() as THREE.Object3D; this.scene.add(m);
    for (let a = 0; a < o.w; a++) for (let b = 0; b < o.h; b++) { const q = idx(o.i + a, o.j + b); if (this.island.objAt.get(q) === o.id) { this.island.objAt.delete(q); this.island.occ[q] = 0; } }
    o.mesh.visible = false; this.brouette = { id: o.id, o, m, roue: m.getObjectByName('roue'), y: null, vers: Math.atan2(o.mesh.position.x - this.pos.x, o.mesh.position.z - this.pos.z), t: 0, x: this.pos.x, z: this.pos.z };
    this.player.setTool('none'); this.sfx.play('pop'); this.ui.toast('Tu pousses la brouette. Espace pour la poser.');
  };
  /** case et sens où la brouette peut être posée, au plus près de l'endroit où elle roule */
  GP.placeBrouette = function () {
    const B = this.brouette, r0 = ((Math.round(-(this.facing + Math.PI / 2) / (Math.PI / 2)) % 4) + 4) % 4, cx = this.pos.x + Math.sin(this.facing) * ECART, cz = this.pos.z + Math.cos(this.facing) * ECART, c = toCell(cx, cz); let best: any = null, bd = 1.7;
    for (const r of [r0, (r0 + 2) % 4, (r0 + 1) % 4, (r0 + 3) % 4]) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
      const i = c.i + a, j = c.j + b, s = this.island.objCells('g_brouette', i, j, r); if (!inside(i, j) || !inside(i + s.w - 1, j + s.h - 1)) continue; const p = this.island.at(i, j, s.w, s.h), d = Math.hypot(p.x - cx, p.z - cz) + (r === r0 ? 0 : r === (r0 + 2) % 4 ? 0.5 : 0.8);
      const hx = s.w / 2 + 0.2, hz = s.h / 2 + 0.2; if (Math.abs(p.x - this.pos.x) < hx && Math.abs(p.z - this.pos.z) < hz) continue;   // jamais sur les pieds de la personne
      if (d < bd && !this.island.canPlaceObj('g_brouette', i, j, r, B.id)) { bd = d; best = { i, j, r }; }
    }
    return best;
  };
  /** pose la brouette ; `force` : si rien n'est libre, elle retourne d'où elle vient (on entre dans une maison, on part en voyage…) */
  GP.poserBrouette = function (force = false) {
    const B = this.brouette; if (!B) return true; const old = this.edits['obj:' + B.id], p = this.placeBrouette(); if (!p && !force) { this.refuse('Pas assez de place ici pour poser la brouette.'); return false; }
    this.brouette = null; this.player.anim.push = false; this.scene.remove(B.m); this.player.setTool(this.toolKey());
    if (!old) return true;   // quelqu'un l'a rangée entre-temps
    this.doEdit('obj:' + B.id, p ? { ...old, ...p } : { ...old }); this.sfx.play('pop'); return true;
  };
  const libre = (g: any, x: number, z: number) => { const c = toCell(x, z); if (!inside(c.i, c.j) || isWater(idx(c.i, c.j)) || cell[idx(c.i, c.j)] === 'cliff') return false; const blk = (window as any).__ileBlk; return Math.abs(heightAt(x, z) - g.pos.y) < 0.75 && g.island.canStand(x, z, heightAt(x, z), false).ok && !blk?.(x, z); };
  const bouge = GP.movePlayer;
  GP.movePlayer = function (dt: number) {
    this.majTables(dt); const B = this.brouette; if (!B) return bouge.call(this, dt);
    if (this.interior || this.where !== 'home' || this.swimming) { this.poserBrouette(true); return bouge.call(this, dt); }
    if (B.o.mesh.visible) B.o.mesh.visible = false; if (this.player.tool && this.player.tool !== 'none') this.player.setTool('none');
    const p0 = this.pos.clone(), f0 = this.facing, bout = (f: number) => libre(this, this.pos.x + Math.sin(f) * 1.62, this.pos.z + Math.cos(f) * 1.62), ok0 = bout(f0); this.pushSeat29 = 0; bouge.call(this, dt); if (this.brouette !== B) return;
    if (ok0 && !bout(this.facing)) { let f = this.facing; this.pos.copy(p0); if (!bout(f)) f = f0; this.facing = f; this.player.root.position.copy(this.pos); this.player.root.rotation.y = f; }   // la roue bute : on n'avance pas, on peut toujours tourner
    this.player.anim.push = true; let dv = this.facing - B.vers; dv = Math.atan2(Math.sin(dv), Math.cos(dv)); B.vers += dv * Math.min(1, dt * 12);
    const s = Math.sin(B.vers), c = Math.cos(B.vers), x = this.pos.x + s * ECART, z = this.pos.z + c * ECART, sur = (a: number, b: number) => (inside(toCell(a, b).i, toCell(a, b).j) ? heightAt(a, b) : this.pos.y);
    const yR = sur(this.pos.x + s * (ECART + 0.66), this.pos.z + c * (ECART + 0.66)), pente = Math.max(-0.35, Math.min(0.35, (yR - this.pos.y) / (ECART + 0.66))), v = Math.hypot(this.pos.x - B.x, this.pos.z - B.z), av = (this.pos.x - B.x) * s + (this.pos.z - B.z) * c; B.x = this.pos.x; B.z = this.pos.z; B.t += v;
    const y = yR + (this.pos.y - yR) * (0.66 / (ECART + 0.66)) + 0.012 + 0.006 * Math.sin(B.t * 17); B.y = B.y === null ? y : B.y + (y - B.y) * Math.min(1, dt * 16);
    B.m.position.set(x, B.y, z); B.m.rotation.set(0, B.vers + Math.PI / 2, 0); B.m.rotateZ(0.05 - pente); if (B.roue) B.roue.rotation.z += av / 0.215;
  };
  const agit = GP.action;
  GP.action = function () { if (this.brouette && !this.ui.dialogOpen) { const n = performance.now(); if (n - this.lastAct < 300) return; this.lastAct = n; this.poserBrouette(); return; } if (this.seat?.table && !this.ui.dialogOpen) { const o = this.seat.dedans ?? this.island?.objs.get(this.seat.table); if (o) return this.menuTable(o, true); } return agit.apply(this, arguments); };
  for (const n of ['enter', 'loadWorld']) { const f = GP[n]; if (f) GP[n] = function () { if (this.brouette) this.poserBrouette(true); return f.apply(this, arguments); }; }
  GP.menuBrouette = function (o: any) {
    const n = this.chestItems('obj:' + o.id).reduce((t: number, e: any) => t + e.n, 0);
    this.ui.say('Brouette', n ? `Elle transporte ${n} objet${n > 1 ? 's' : ''}.` : 'Elle peut transporter 40 sortes d\'objets.', null, 'smile', [
      ['Pousser', () => this.prendreBrouette(o)],
      ['Charger ou décharger', () => { if (!this.allowed(this.edits['obj:' + o.id]?.by)) return this.refuse('Cette brouette appartient à un autre joueur.'); this.ui.openChest('obj:' + o.id, 'Brouette'); }],
      ['Fermer', () => {}]]);
  };

  // ---------- tables ----------
  GP.surTable = function (id: string): string[] { return this.edits['table:' + id] ?? []; };
  /** table posée dans une maison : reconnue par sa place, comme ça tourner la table garde le couvert */
  GP.tableDedans = function (f: any) { return { id: `int:${this.interiorBld.id}:${f.x}:${f.z}`, k: f.id, dedans: true, f }; };
  /** avant de ranger ou de déplacer une table : ce qu'il y a dessus revient dans le sac (faux si le sac est plein) */
  GP.libereTable = function (f: any) { const o = TABLE.test(f.id) ? this.tableDedans(f) : null; if (!o || !this.surTable(o.id).length || this.debarrasser(o)) return true; this.refuse('Ton sac est plein : débarrasse d\'abord la table.'); return false; };
  /** la table est-elle toujours là ? */
  GP.tableLa = function (o: any) { return o.dedans ? !!this.interior && (this.edits['int:' + this.interiorBld.id] ?? []).some((f: any) => f.id === o.k && f.x === o.f.x && f.z === o.f.z) : this.island.objs.has(o.id); };
  GP.menuTable = function (o: any, assis = false) {
    const L = this.surTable(o.id), m: any[] = [];
    if (L.length < PLACES) m.push(['Poser à manger', () => this.poserTable(o, 0)]); if (L.length) m.push(['Se servir', () => this.servirTable(o)], ['Débarrasser', () => this.debarrasser(o)]);
    m.push(assis ? ['Se lever', () => this.standUp()] : ['Fermer', () => {}]); if (assis) m.push(['Rester à table', () => {}]);
    this.ui.say(itemDef(o.k)?.name ?? 'Table', L.length ? 'À table : ' + L.map((x) => itemDef(x).name).join(', ') + '.' : 'La table est vide. On met le couvert ?', null, 'smile', m);
  };
  GP.poserTable = function (o: any, page: number) {
    const ids = [...new Set<string>(this.save.inv.filter(Boolean).map((s: any) => s.id))].filter((x) => { const k = itemDef(x)?.kind; return k === 'food' || k === 'fruit'; }).sort((a, b) => +b.startsWith('plat26_') - +a.startsWith('plat26_'));   // les plats cuisinés d'abord
    if (!ids.length) return this.ui.toast('Tu n\'as rien à manger dans ton sac. Cuisine un plat ou cueille des fruits.');
    const n = Math.ceil(ids.length / 3), c: any[] = ids.slice(page * 3, page * 3 + 3).map((x) => [itemDef(x).name, () => { const L = this.surTable(o.id); if (L.length >= PLACES || !this.count(x) || !this.tableLa(o)) return; this.take(x, 1); this.doEdit('table:' + o.id, [...L, x]); this.persist(); this.sfx.play('pop'); this.player.act('pick'); }]);
    if (n > 1) c.push(['Suite', () => this.poserTable(o, (page + 1) % n)]); c.push(['Fermer', () => {}]); this.ui.say('Mettre le couvert', 'Que veux-tu poser sur la table ?', null, 'happy', c);
  };
  GP.servirTable = function (o: any) {
    const L = this.surTable(o.id); this.ui.say('Se servir', 'Qu\'est-ce qui te fait envie ?', null, 'happy', [...L.map((x, i) => [itemDef(x).name, () => {
      const N = [...this.surTable(o.id)]; if (N[i] !== x) return this.ui.toast('Quelqu\'un vient de se servir.'); if (!this.give(x)) return; N.splice(i, 1); this.doEdit('table:' + o.id, N.length ? N : null);
      const k = itemDef(x).kind; if (k === 'food') this.useItem(this.save.inv.findIndex((s: any) => s?.id === x)); else { this.take(x, 1); this.player.setMood('happy', 2); this.sfx.play('pop'); (window as any).__animPersosAPI?.startEat(this.player, x); this.ui.toast('Miam ! ' + itemDef(x).name); } this.persist(); }]), ['Fermer', () => {}]] as any);
  };
  GP.debarrasser = function (o: any) { const L = [...this.surTable(o.id)]; while (L.length && this.give(L[0])) L.shift(); this.doEdit('table:' + o.id, L.length ? L : null); this.persist(); return !L.length; };
  /** remet les assiettes à jour quand quelqu'un pose ou prend quelque chose (y compris l'autre joueur) */
  GP.majTables = function (dt: number) {
    this.tTables = (this.tTables ?? 0) - dt; if (this.tTables > 0 || !this.island || this.where !== 'home') return; this.tTables = 0.35;
    const dedans = this.interior?.kind === 'house' && this.interiorBld && !this.interiorBld.villager ? (this.interior.furnGroup?.children ?? []).filter((m: any) => m.userData.furn && TABLE.test(m.userData.furn.id)).map((m: any) => ({ ...this.tableDedans(m.userData.furn), mesh: m })) : null;
    for (const o of dedans ?? this.island.objs.values()) { if (!TABLE.test(o.k)) continue; const L = this.surTable(o.id), cle = L.join('|'); if ((o.mesh.userData.couvert ?? '') === cle) continue; o.mesh.userData.couvert = cle; const v = o.mesh.getObjectByName('couvert'); if (v) o.mesh.remove(v); if (!L.length) continue;
      const g = new THREE.Group(), P = places(o.k), k = 1 / o.mesh.scale.x, rc = new THREE.Raycaster(); g.name = 'couvert'; o.mesh.updateWorldMatrix(true, true);
      L.slice(0, PLACES).forEach((x, i) => { const [a, b] = P[i], q = new THREE.Vector3(a * k, 3, b * k).applyMatrix4(o.mesh.matrixWorld); rc.set(q, new THREE.Vector3(0, -1, 0)); const h = rc.intersectObject(o.mesh, true)[0]; if (!h) return; const y = o.mesh.worldToLocal(h.point.clone()).y, s = new THREE.Group();
        const plat = x.startsWith('plat26_');   // un plat cuisiné arrive avec son propre récipient
        if (!plat) s.add(cyl(M(0xfdf8ee, 0.5), 0, 0.002, 0, 0.085, 0.012, 0.115, 28), cyl(M(0x86b8cf, 0.5), 0, 0.0135, 0, 0.098, 0.002, 0.1, 28), cyl(M(0xfdf8ee, 0.5), 0, 0.015, 0, 0.088, 0.002, 0.088, 28)); const m = itemMesh(x, itemDef(x), undefined, undefined), bb = new THREE.Box3().setFromObject(m), z = bb.getSize(new THREE.Vector3()), e = (plat ? 0.27 : 0.17) / Math.max(z.x, z.y, z.z, 0.01), w = new THREE.Group(); m.position.sub(new THREE.Vector3((bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2)); w.add(m); w.scale.setScalar(e); w.position.y = plat ? 0.002 : 0.017; s.add(w);
        s.scale.setScalar(k); s.position.set(a * k, y, b * k); s.rotation.y = i * 1.3; g.add(s); });
      g.traverse((m: any) => { if (m.isMesh) m.castShadow = false; }); o.mesh.add(g); }
  };
  const refait = GP.refreshInterior;
  GP.refreshInterior = function () { refait.apply(this, arguments); this.tTables = 0; };   // meubles recréés : on remet le couvert tout de suite
  const assis = GP.useSeat;
  GP.useSeat = function () { if (this.brouette) return false; const o = this.interior ? null : this.nearSeat27(), r = assis.apply(this, arguments); if (r && this.seat && o && TABLE.test(o.k)) this.seat.table = o.id;
    if (r && this.seat && !this.seat.lie && this.interior?.kind === 'house' && !this.interiorBld?.villager) {   // chaise tirée devant une table : on peut manger assis
      let bd = 0.75; for (const m of this.interior.furnGroup?.children ?? []) { const f = m.userData.furn; if (!f || !TABLE.test(f.id)) continue; const d = new THREE.Box3().setFromObject(m).distanceToPoint(new THREE.Vector3(this.pos.x + Math.sin(this.facing) * 0.3, m.position.y + 0.3, this.pos.z + Math.cos(this.facing) * 0.3)); if (d < bd) { bd = d; this.seat.dedans = this.tableDedans(f); this.seat.table = this.seat.dedans.id; } }
    }
    return r; };
  const poste = GP.useStation;
  GP.useStation = function () {
    if (!this.interior && !this.deco && this.where === 'home') { const o = this.front22(); if (o?.k === 'g_brouette') return this.menuBrouette(o), true; if (o && TABLE.test(o.k)) return this.menuTable(o), true; }
    return poste.apply(this, arguments);
  };
  // déplacer une table mise dans une maison : le couvert revient d'abord dans le sac
  const deplace = GP.decoAction;
  GP.decoAction = function () { if (!this.carry && this.interior && this.interiorBld) { const t = this.decoTarget(), f = t?.type === 'furn' ? (this.edits['int:' + this.interiorBld.id] ?? [])[+t.id] : null; if (f && !this.libereTable(f)) return; } return deplace.apply(this, arguments); };
  // ranger une brouette pleine, un coffre plein ou une table mise ne doit rien faire perdre
  const range = GP.decoStow;
  GP.decoStow = function () {
    const C = this.carry; if (C?.type === 'obj') { const sh = this.shared.chests?.['obj:' + C.id]; if (sh?.length) { this.refuse(C.k === 'g_brouette' ? 'Vide d\'abord la brouette.' : 'Vide d\'abord le coffre.'); return; } if (this.surTable(C.id).length && !this.debarrasser({ id: C.id })) { this.refuse('Ton sac est plein : débarrasse d\'abord la table.'); return; } }
    return range.apply(this, arguments);
  };
}

