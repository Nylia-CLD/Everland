// Petits oiseaux posés sur l'herbe et la plage (23/12) : ils sautillent, picorent, regardent autour d'eux, et s'envolent quand on s'approche.
// Décor seulement : chaque joueur voit les siens, rien n'est enregistré. Quatre objets dessinés en tout, quel que soit le nombre d'oiseaux.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { heightAt, toCell } from './map';
import type { Island } from './island';

const N = 9, AILE_Y = 0.115;
/** couleurs : dos, ventre, ailes */
const HERBE = [[0x6f8fb5, 0xf6d36a, 0x4d6f9c], [0x9a7350, 0xf0dcbc, 0x7a5638], [0x8c7a62, 0xe8805a, 0x6e5d49]], SABLE = [[0xb9ab96, 0xfbf6ec, 0x948670], [0xd9dde2, 0xffffff, 0x9aa6b4]];

function boule(rx: number, ry: number, rz: number, x: number, y: number, z: number, k: (y: number, z: number) => number) {
  const g = new THREE.SphereGeometry(1, 14, 10); g.scale(rx, ry, rz); const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let n = 0; n < p.count; n++) c[n * 3] = k(p.getY(n) / ry, p.getZ(n) / rz); g.translate(x, y, z); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
/** pièce d'une seule couleur ; code 0 dos, 1 ventre, 2 aile, 3 bec et pattes, 4 œil */
const peint = (g: THREE.BufferGeometry, code: number) => { const c = new Float32Array(g.attributes.position.count * 3); for (let n = 0; n < c.length; n += 3) c[n] = code / 4; g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const fond = (L: THREE.BufferGeometry[]) => mergeGeometries(L.map((g) => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('uv'); return h; }))!;

function formes() {
  const ventre = (y: number, z: number) => (y < 0.12 - 0.35 * Math.min(0, z) * -1 && z > -0.75 ? 0.25 : 0);
  const queue = new THREE.SphereGeometry(1, 10, 6); queue.scale(0.026, 0.008, 0.062); { const q = queue.attributes.position; for (let n = 0; n < q.count; n++) q.setX(n, q.getX(n) * (1 - q.getZ(n) * 8)); }   // éventail : plus large au bout
  queue.rotateX(0.24); queue.translate(0, 0.118, -0.122);
  const patte = (s: number) => { const j = new THREE.CylinderGeometry(0.005, 0.005, 0.05, 5); j.translate(s * 0.025, 0.026, 0.005); const d = new THREE.BoxGeometry(0.022, 0.006, 0.036); d.translate(s * 0.025, 0.004, 0.014); return [peint(j, 3), peint(d, 3)]; };
  const corps = fond([boule(0.068, 0.066, 0.092, 0, 0.105, 0, ventre), peint(queue, 2), ...patte(-1), ...patte(1)]);
  // tête : origine au cou, pour picorer
  const bec = new THREE.ConeGeometry(0.014, 0.036, 7); bec.rotateX(Math.PI / 2); bec.translate(0, 0.028, 0.066);
  const oeil = (s: number) => { const o = new THREE.SphereGeometry(0.0095, 8, 6); o.translate(s * 0.036, 0.04, 0.036); return peint(o, 4); };
  const tete = fond([boule(0.053, 0.05, 0.05, 0, 0.034, 0.01, (y, z) => (z > 0.25 && y < 0.1 ? 0.25 : 0)), peint(bec, 3), oeil(-1), oeil(1)]);
  // aile gauche : origine à l'épaule, étendue vers +x ; repliée par la pose
  const s = new THREE.Shape(); s.moveTo(0, 0.04); s.quadraticCurveTo(0.09, 0.075, 0.175, -0.02); s.quadraticCurveTo(0.1, -0.075, 0, -0.06); s.closePath();
  const a = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 1, curveSegments: 6 }); a.rotateX(Math.PI / 2); const aile = fond([peint(a, 2)]);
  // aile droite : vraie forme en miroir (une échelle négative retournerait les faces : dessous noir)
  const droite = aile.clone(), q = droite.attributes.position, n = droite.attributes.normal;
  for (let k = 0; k < q.count; k += 3) for (const w of [q, n]) { const T = [0, 2, 1].map((v) => [-w.getX(k + v), w.getY(k + v), w.getZ(k + v)] as const); T.forEach((v, e) => w.setXYZ(k + e, ...v)); }
  return { corps, tete, aile, droite };
}

type Oiseau = { p: THREE.Vector3; de: THREE.Vector3; a: THREE.Vector3; cap: number; veut: number; etat: 'absent' | 'sol' | 'saut' | 'vol' | 'arrive'; t: number; duree: number; pic: number; tourne: number; v: THREE.Vector3; ph: number; tel: number };

export class PetitsOiseaux {
  group = new THREE.Group();
  private L: Oiseau[] = []; private m: THREE.InstancedMesh[] = []; private dos: THREE.InstancedBufferAttribute; private ven: THREE.InstancedBufferAttribute; private ail: THREE.InstancedBufferAttribute; private vu = -1; private attente = 1.5; private centre = new THREE.Vector3();
  constructor() {
    this.group.name = 'oiseaux'; const f = formes(), at = () => new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); this.dos = at(); this.ven = at(); this.ail = at();
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.85, vertexColors: true });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 cDos, cVen, cAil;').replace('#include <color_vertex>', 'float q = color.r * 4.0; vColor = q < 0.5 ? cDos : q < 1.5 ? cVen : q < 2.5 ? cAil : q < 3.5 ? vec3(0.78, 0.36, 0.07) : vec3(0.012);'); };
    mat.customProgramCacheKey = () => 'oiseaux';
    for (const g of [f.corps, f.tete, f.aile, f.droite]) { const h = g.clone(); h.setAttribute('cDos', this.dos); h.setAttribute('cVen', this.ven); h.setAttribute('cAil', this.ail); const o = new THREE.InstancedMesh(h, mat, N); o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; o.raycast = () => {}; this.m.push(o); this.group.add(o); }
    for (let k = 0; k < N; k++) this.L.push({ p: new THREE.Vector3(), de: new THREE.Vector3(), a: new THREE.Vector3(), cap: 0, veut: 0, etat: 'absent', t: 0, duree: 1, pic: 0, tourne: 0, v: new THREE.Vector3(), ph: Math.random() * 9, tel: 0 });
  }
  /** case libre et plate, loin de l'eau et des bords */
  private libre(ile: Island, x: number, z: number, marge: boolean) {
    const c = toCell(x, z); if (!ile.free(c.i, c.j)) return false; const y = heightAt(x, z), r = marge ? 0.9 : 0.3;
    for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const d = toCell(x + a, z + b); if (!ile.free(d.i, d.j) || Math.abs(heightAt(x + a, z + b) - y) > 0.12) return false; } return true;
  }
  /** une petite bande se pose, plutôt devant la caméra (vers -z) */
  private bande(ile: Island, pos: THREE.Vector3) {
    for (let e = 0; e < 14; e++) { const an = Math.PI * (1.12 + 0.76 * Math.random()), d = 6 + Math.random() * 5, x = pos.x + Math.cos(an) * d, z = pos.z + Math.sin(an) * d; if (!this.libre(ile, x, z, true)) continue;
      const c = toCell(x, z), plage = ile.solSable(c.i, c.j), T = plage ? SABLE : HERBE, q = T[Math.floor(Math.random() * T.length)], n = 3 + Math.floor(Math.random() * 3), C = new THREE.Color(); this.centre.set(x, 0, z); let mis = 0;
      for (let k = 0; k < N && mis < n; k++) { const o = this.L[k]; if (o.etat !== 'absent') continue; let ok = false;
        for (let u = 0; u < 8 && !ok; u++) { const a = Math.random() * 6.283, r = 0.35 + Math.random() * 1.3; o.a.set(x + Math.cos(a) * r, 0, z + Math.sin(a) * r); ok = this.libre(ile, o.a.x, o.a.z, false) && !this.L.some((w) => w !== o && w.etat !== 'absent' && Math.hypot(w.a.x - o.a.x, w.a.z - o.a.z) < 0.35); }
        if (!ok) continue; o.a.y = heightAt(o.a.x, o.a.z); const v = Math.random() * 6.283; o.de.copy(o.a).add(new THREE.Vector3(Math.cos(v) * 7, 5 + Math.random() * 2, -4 - Math.random() * 4)); o.p.copy(o.de); o.etat = 'arrive'; o.t = -mis * 0.28; o.duree = 2.1; o.cap = o.veut = Math.atan2(o.a.x - o.de.x, o.a.z - o.de.z); o.tel = 0.9 + Math.random() * 0.2;
        [this.dos, this.ven, this.ail].forEach((at, w) => { C.set(q[w]); at.setXYZ(k, C.r, C.g, C.b); at.needsUpdate = true; }); mis++; }
      return mis > 0; }
    return false;
  }
  /** jour : 0 nuit, 1 jour ; calme : pas de grosse pluie */
  update(t: number, pos: THREE.Vector3, ile: Island | null, jour: number, calme: boolean) {
    this.group.visible = !!ile; if (!ile) { this.vu = -1; return; }
    const dt = this.vu < 0 ? 0 : Math.min(0.1, Math.max(0, t - this.vu)); this.vu = t; const ok = jour > 0.3 && calme;
    if (this.L.every((o) => o.etat === 'absent')) { this.attente -= dt; if (ok && this.attente <= 0) this.attente = this.bande(ile, pos) ? 7 + Math.random() * 9 : 1.5; }
    // l'un s'effraie, les voisins suivent
    let peur = false; for (const o of this.L) if ((o.etat === 'sol' || o.etat === 'saut') && (Math.hypot(o.p.x - pos.x, o.p.z - pos.z) < 2.7 || !ok)) peur = true;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S = new THREE.Vector3(), P = new THREE.Vector3(), base = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    this.L.forEach((o, k) => {
      const loin = Math.hypot(o.p.x - pos.x, o.p.z - pos.z); let bat = 0, ouvre = 0, penche = 0, hoche = 0, tourne = 0; o.t += dt;
      if (o.etat === 'sol' || o.etat === 'saut') {
        if (loin > 26) o.etat = 'absent';
        else if (peur && loin < 6.5) { o.etat = 'vol'; o.t = -Math.random() * 0.25; const a = Math.atan2(o.p.x - pos.x, o.p.z - pos.z) + (Math.random() - 0.5) * 0.9; o.v.set(Math.sin(a) * 3.4, 2.5 + Math.random() * 0.7, Math.cos(a) * 3.4); o.veut = a; }
      }
      if (o.etat === 'sol') { o.p.y = heightAt(o.p.x, o.p.z);
        if (o.pic > 0) { o.pic -= dt; hoche = Math.abs(Math.sin(o.pic * 9)); }   // picore par petits coups
        else tourne = o.tourne;
        if (o.t > o.duree) { o.t = 0; const r = Math.random(); o.tourne = (Math.random() - 0.5) * 1.6; o.duree = 0.5 + Math.random() * 1.6;
          if (r < 0.42) { o.pic = 0.7 + Math.random() * 0.7; o.duree = o.pic + 0.3; }
          else if (r < 0.85) { for (let e = 0; e < 5; e++) { const a = o.cap + (Math.random() - 0.5) * 2.6, d = 0.16 + Math.random() * 0.16, x = o.p.x + Math.sin(a) * d, z = o.p.z + Math.cos(a) * d;
              if (Math.hypot(x - this.centre.x, z - this.centre.z) < 2.3 && this.libre(ile, x, z, false) && !this.L.some((w) => w !== o && w.etat !== 'absent' && Math.hypot(w.p.x - x, w.p.z - z) < 0.24)) { o.de.copy(o.p); o.a.set(x, heightAt(x, z), z); o.veut = a; o.etat = 'saut'; o.duree = 0.2; break; } } } } }
      else if (o.etat === 'saut') { const u = Math.min(1, o.t / o.duree); o.p.lerpVectors(o.de, o.a, u); o.p.y += Math.sin(u * Math.PI) * 0.07; penche = -0.25 * Math.cos(u * Math.PI); if (u >= 1) { o.etat = 'sol'; o.t = 0; o.duree = Math.random() < 0.55 ? 0.06 : 0.5 + Math.random(); } }
      else if (o.etat === 'vol') { if (o.t > 0) { o.p.addScaledVector(o.v, dt); o.v.x *= 1 + 0.5 * dt; o.v.z *= 1 + 0.5 * dt; ouvre = Math.min(1, o.t * 7); bat = Math.sin(o.t * 46 + o.ph); penche = -0.45; } else penche = 0.25; if (o.t > 3.4) o.etat = 'absent'; }
      else if (o.etat === 'arrive') { const u = Math.max(0, Math.min(1, o.t / o.duree)), e = 1 - (1 - u) * (1 - u); o.p.lerpVectors(o.de, o.a, e); o.p.y = o.a.y + (o.de.y - o.a.y) * Math.pow(1 - u, 1.6); ouvre = u < 0.97 ? 1 : 0; bat = Math.sin(o.t * (30 + 16 * u) + o.ph); penche = -0.15 - 0.45 * u * (u < 0.97 ? 1 : 0); if (peur) this.fuir(o, pos); else if (u >= 1) { o.etat = 'sol'; o.t = 0; o.duree = 0.4 + Math.random(); } }
      if (o.etat === 'absent' || (o.etat === 'arrive' && o.t < 0)) { for (const g of this.m) g.setMatrixAt(k, zero); return; }
      let d = o.veut - o.cap; d = Math.atan2(Math.sin(d), Math.cos(d)); o.cap += d * Math.min(1, dt * 14);
      const taille = 1.25 * o.tel, resp = 1 + 0.015 * Math.sin(t * 5 + o.ph);
      base.compose(o.p, Q.setFromEuler(E.set(penche + hoche * 0.55, o.cap, 0)), S.set(taille, taille * resp, taille)); this.m[0].setMatrixAt(k, base);
      M.compose(P.set(0, 0.148 - hoche * 0.02, 0.05), Q.setFromEuler(E.set(-penche * 0.7 + hoche * 0.75, tourne, 0)), S.set(1, 1, 1)); this.m[1].setMatrixAt(k, M.premultiply(base));
      for (const s of [1, -1]) {   // repliées : le long du corps ; ouvertes : à plat, avec le battement
        if (ouvre) E.set(0, 0, s * bat * 0.95); else E.set(-1.95, s * 1.62, 0); M.compose(P.set(s * (ouvre ? 0.045 : 0.058), AILE_Y + (ouvre ? 0.02 : 0.014), ouvre ? 0.01 : 0.022), Q.setFromEuler(E), ouvre ? S.set(1, 1, 1) : S.set(0.8, 1, 0.68)); this.m[s > 0 ? 2 : 3].setMatrixAt(k, M.premultiply(base)); }
    });
    for (const g of this.m) g.instanceMatrix.needsUpdate = true;
  }
  private fuir(o: Oiseau, pos: THREE.Vector3) { const a = Math.atan2(o.p.x - pos.x, o.p.z - pos.z); o.etat = 'vol'; o.t = 0; o.v.set(Math.sin(a) * 3.4, 2.6, Math.cos(a) * 3.4); o.veut = a; }
}
