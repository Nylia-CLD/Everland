/**
 * Amitié (feuille de route 6.11) : petites demandes, cadeaux, lettres, souvenirs, anniversaires. Textes : core/amis.ts.
 * Tout est propre à la personne qui joue, dans sa sauvegarde :
 *   friends[id] = points · amis[id] = { n: palier fêté, gouts: objets adorés déjà découverts } · anniv = « mois-jour »
 *   lettres = courrier reçu · aVenir = lettres qui arriveront un autre jour · souvenirs = album
 *   daily : « dem:id » 1 acceptée, 2 objet retrouvé, 3 finie · « cadeau:id » · « fete:id »
 */
import * as THREE from 'three';
import { AMIS, PALIERS, niveauDe, type Demande } from '../core/amis';
import { itemDef, STAFF, VILLAGERS } from '../core/data';
import type { Mood, Toy } from '../actors/toy';

type Choix = [string, () => void];
type Dire = (t: string, ch?: Choix[], mood?: Mood) => void;
export interface Lettre { de: string; j: string; t: string; don?: string; pris?: boolean; lu?: boolean }
export interface Souvenir { de: string; j: string; t: string }
type Mission = { sorte: 'objet'; d: Demande } | { sorte: 'mot'; a: string } | { sorte: 'perdu' };

const today = () => new Date().toDateString();
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; };
const nomDe = (id: string) => VILLAGERS.find((v) => v.id === id)?.name ?? (STAFF as any)[id]?.name ?? id;
/** partie neuve : une lettre et un cadeau le lendemain, puis une autre le jour suivant */
export function lettresAccueil(nom: string): Lettre[] {
  const j = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toDateString(); };
  return [
    { de: 'boutique', j: j(0), t: `${nom},\nfruits, poissons, coquillages, cailloux : je rachète presque tout, et cher !\nChaque matin, la mer dépose aussi une bouteille sur la plage. Ouvre l'œil !`, don: 'cadeau' },
    { de: 'mairie', j: j(1), t: `${nom},\ntu as bien travaillé, alors voici un billet d'avion. Le Capitaine Plume t'attend à l'aéroport.\nLà-bas vivent des bestioles qu'on ne voit nulle part ailleurs !`, don: 'ticket' },
  ];
}
export const dateCourte = (j: string) => { const d = new Date(j); return isNaN(+d) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); };
/** jour qui sert de référence pour les anniversaires (`window.__jour` pour les essais) */
const jour = () => { const d = (window as any).__jour ? new Date((window as any).__jour) : new Date(); return d; };
export const estFete = (id: string, d = jour()) => !!AMIS[id] && AMIS[id].anniv[0] === d.getMonth() + 1 && AMIS[id].anniv[1] === d.getDate();
const plat = (id: string) => /^plat26_/.test(id);

export class Amitie {
  private t = 0;
  /** objets égarés posés sur l'île : id de l'habitant → objet 3D */
  private perdus = new Map<string, THREE.Object3D>();
  constructor(private g: any) {}

  private get s(): any { const s = this.g.save; s.friends ??= {}; s.daily ??= {}; s.amis ??= {}; s.lettres ??= []; s.aVenir ??= []; s.souvenirs ??= []; return s; }
  private tx(t: string, ami = '') { return t.replace(/\{nom\}/g, this.g.save.name).replace(/\{ami\}/g, nomDe(ami)); }
  points(id: string) { return this.s.friends[id] ?? 0; }
  niveau(id: string) { return niveauDe(this.points(id)); }
  maFete() { const d = jour(); return this.s.anniv === `${d.getMonth() + 1}-${d.getDate()}`; }

  souvenir(id: string, t: string) { const S: Souvenir[] = this.s.souvenirs; if (S.some((x) => x.de === id && x.t === t)) return; S.push({ de: id, j: today(), t }); if (S.length > 160) S.shift(); }
  gagner(id: string, pts: number) {
    const s = this.s, A = (s.amis[id] ??= { n: niveauDe(s.friends[id] ?? 0), gouts: [] }); s.friends[id] = (s.friends[id] ?? 0) + pts;
    const n = niveauDe(s.friends[id]);
    if (n > A.n) {
      const nom = this.g.npcs.find((x: any) => x.id === id)?.name ?? nomDe(id);
      A.n = n; this.g.ui.toast(`${nom} et toi : « ${PALIERS[n][1]} »`, true); this.g.sfx.play('fanfare');
      this.souvenir(id, `Entre ${nom} et toi : « ${PALIERS[n][1]} ».`);
      // un palier se fête : un petit colis arrive demain
      // (campeurs, visiteuses et personnel n'ont pas de fiche d'ami : pas de colis. Avant, leur parler à ce moment-là faisait planter la conversation)
      const D = AMIS[id]?.dons; if (D) s.aVenir.push({ de: id, j: today(), t: this.tx(`{nom},\nje voulais marquer le coup. ${n >= 4 ? 'Tu fais un peu partie de ma maison, maintenant.' : 'Ça me fait du bien de te connaître.'}\nC'est peu de chose, mais ça vient du cœur.`), don: D[(n * 3) % D.length] });
    }
    this.g.persist();
  }

  // ---------- petites demandes : une par jour et par habitant ----------
  mission(id: string): Mission {
    const F = AMIS[id], h = hash('demande' + id + today()), autres = this.g.villagersIn().filter((v: string) => v !== id && AMIS[v]), k = h % 6;
    if (k === 0) return { sorte: 'perdu' };
    if (k === 1 && autres.length) return { sorte: 'mot', a: autres[(h >>> 4) % autres.length] };
    return { sorte: 'objet', d: F.demandes[(h >>> 6) % F.demandes.length] };
  }
  etat(id: string): number { return this.s.daily['dem:' + id] ?? 0; }
  private finir(id: string, dire: Dire, merci: string, souvenir: string) {
    this.s.daily['dem:' + id] = 3; const D = AMIS[id].dons, don = D[hash('don' + id + today()) % D.length];
    this.gagner(id, 3); this.souvenir(id, souvenir); this.g.sfx.play('fanfare');
    dire(this.tx(merci), undefined, 'love');
    if (this.g.bagRoom([don]) && this.g.give(don)) dire(`Tiens, c'est pour toi : ${itemDef(don).name.toLowerCase()}. J'y tiens !`, undefined, 'happy');
    else this.s.aVenir.push({ de: id, j: today(), t: this.tx('{nom},\nton sac était plein, alors j\'ai mis ton cadeau dans l\'enveloppe.\nMerci encore pour ton aide.'), don });
    this.g.persist();
  }
  /** direction en mots, depuis la maison de l'habitant */
  private vers(id: string, p: THREE.Vector3) {
    const h = this.g.npcs.find((n: any) => n.id === id)?.home ?? this.g.pos, dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz);
    const c = ['à l\'est', 'au sud-est', 'au sud', 'au sud-ouest', 'à l\'ouest', 'au nord-ouest', 'au nord', 'au nord-est'][Math.round(((Math.atan2(dz, dx) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 4)) % 8];
    return `${d < 14 ? 'pas loin' : d < 26 ? 'à quelques minutes' : 'assez loin'} de chez moi, ${c}`;
  }
  private lieuPerdu(id: string) {
    const n = this.g.npcs.find((x: any) => x.id === id), C = this.g.chemins; if (!n) return null;
    let h = hash('perdu' + id + today());
    for (let k = 0; k < 60; k++) { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; const a = (h % 6283) / 1000, d = 10 + ((h >>> 13) % 22), q = C.proche(n.home.x + Math.cos(a) * d, n.home.z + Math.sin(a) * d, 0.6); if (q && C.relie(n.home, q)) return q; }
    return C.proche(n.home.x + 3, n.home.z + 3, 3);
  }
  private poserPerdu(id: string) {
    if (this.perdus.has(id)) return; const p = this.lieuPerdu(id); if (!p) return;
    const g = baluchon([0xe58fa6, 0x6fb0d8, 0x9a86cf, 0x7dbb7f][hash(id) % 4]); g.rotation.y = (hash(id) % 60) / 10;
    g.position.copy(p); this.g.world.add(g); this.perdus.set(id, g);
  }
  private oterPerdu(id: string) { this.perdus.get(id)?.removeFromParent(); this.perdus.delete(id); }

  /** sujets de conversation liés à l'amitié */
  sujets(n: { id: string; name: string; toy: Toy }, dire: Dire): Choix[] {
    const id = n.id, F = AMIS[id], s = this.s, L: Choix[] = []; if (!F) return L;
    // un mot à transmettre à cet habitant
    for (const de of this.g.villagersIn()) {
      if (de === id || !AMIS[de] || this.etat(de) !== 1) continue; const m = this.mission(de);
      if (m.sorte === 'mot' && m.a === id) L.push([`Un mot de ${nomDe(de)}`, () => { this.gagner(id, 1); s.daily['dem:' + de] = 3; this.gagner(de, 3); this.souvenir(de, `Tu as porté un mot de ${nomDe(de)} à ${n.name}.`); this.g.persist(); dire(this.tx(F.recu, de), undefined, 'love'); }]);
    }
    if (estFete(id) && !s.daily['fete:' + id]) L.push(['Joyeux anniversaire !', () => { s.daily['fete:' + id] = 1; this.gagner(id, 4); this.souvenir(id, `L'anniversaire de ${n.name}, fêté ensemble.`); (window as any).__animPersosAPI?.sparkles(n.toy.root.position, 24); n.toy.act('jump'); dire(this.tx(F.fete), undefined, 'love'); }]);
    const m = this.mission(id), e = this.etat(id);
    if (e === 0) L.push(['Tu as besoin d\'aide ?', () => {
      const texte = m.sorte === 'objet' ? m.d.texte : m.sorte === 'mot' ? this.tx(F.mot, m.a) : F.perdu.texte;
      dire(this.tx(texte), [['Je m\'en occupe !', () => {
        s.daily['dem:' + id] = 1; this.g.persist();
        if (m.sorte === 'perdu') { this.poserPerdu(id); const p = this.perdus.get(id); dire(p ? `Je crois que c'était ${this.vers(id, p.position)}. Cherche un petit baluchon qui brille.` : 'Merci ! Ouvre l\'œil.', undefined, 'happy'); }
        else dire(m.sorte === 'mot' ? 'Merci ! Rien ne presse, un mot gentil voyage à son rythme.' : `Merci ! ${this.g.count(m.d.id) >= m.d.n ? 'Mais… tu as déjà tout dans ton sac !' : 'Prends ton temps, je ne bouge pas. Enfin, un peu.'}`, undefined, 'love');
      }], ['Pas aujourd\'hui', () => dire('Pas de souci, rien ne presse !')]]);
    }]);
    else if (e < 3 && m.sorte === 'objet') { const d = m.d, a = this.g.count(d.id), nm = itemDef(d.id).name; L.push([a >= d.n ? `Voilà pour toi : ${nm} ×${d.n}` : 'À propos de ta demande', () => { if (this.g.count(d.id) >= d.n) { this.g.take(d.id, d.n); this.finir(id, dire, d.merci, `Tu as rendu service à ${n.name} : ${nm.toLowerCase()} ×${d.n}.`); } else dire(`Il me faudrait ${d.n} × ${nm.toLowerCase()}. Tu en as ${a} pour l'instant. Rien ne presse !`); }]); }
    else if (e === 2) L.push([`J'ai retrouvé quelque chose !`, () => { this.finir(id, dire, F.perdu.merci, `Tu as retrouvé ${F.perdu.nom}.`); }]);
    else if (e === 1 && m.sorte === 'perdu') L.push(['À propos de ta demande', () => { this.poserPerdu(id); const p = this.perdus.get(id); dire(p ? `Tu cherches toujours ? C'était ${this.vers(id, p.position)}.` : 'Tu cherches toujours ? Merci !'); }]);
    else if (e === 1 && m.sorte === 'mot') L.push(['À propos de ta demande', () => dire(`Le mot est pour ${nomDe(m.a)}. Rien ne presse !`)]);
    if (!s.daily['cadeau:' + id] && this.offrables().length) L.push(['Offrir un cadeau', () => this.choisirCadeau(n, dire, 0)]);
    return L;
  }

  // ---------- cadeaux : un par jour et par habitant ----------
  private offrables(): string[] {
    const OK = ['fruit', 'food', 'flower', 'shell', 'fish', 'bug', 'fossil', 'material', 'furniture'];
    return [...new Set((this.g.save.inv as any[]).filter((x) => x && (OK.includes(itemDef(x.id).kind) || x.id.startsWith('graine_') || x.id === 'cadeau')).map((x) => x.id as string))];
  }
  gout(id: string, objet: string): 'adore' | 'aime' | 'bof' {
    const F = AMIS[id], k = itemDef(objet).kind;
    if (F.adore.includes(objet) || F.adore.includes('#' + k) || (plat(objet) && F.adore.includes('#plat')) || (objet.startsWith('graine_') && F.adore.includes('#graine'))) return 'adore';
    if (/^(herbe|branche|pierre|bois|argile)$/.test(objet)) return 'bof';
    return F.aime.includes(k) || objet === 'cadeau' || k === 'furniture' ? 'aime' : 'bof';
  }
  private choisirCadeau(n: { id: string; name: string; toy: Toy }, dire: Dire, page: number) {
    // d'abord ce dont on sait déjà que ça lui plaît
    const connus: string[] = this.s.amis[n.id]?.gouts ?? [], L = this.offrables().sort((a, b) => +connus.includes(b) - +connus.includes(a)), P = 4, vue = L.slice(page * P, page * P + P);
    const ch: Choix[] = vue.map((x) => [itemDef(x).name + (connus.includes(x) ? ' (adoré)' : ''), () => this.offrir(n, x, dire)]);
    if (L.length > P) ch.push(['Voir autre chose', () => this.choisirCadeau(n, dire, (page + 1) * P < L.length ? page + 1 : 0)]);
    ch.push(['Finalement non', () => dire('Pas de souci !')]);
    dire('Pour moi ? Qu\'est-ce que c\'est ?', ch, 'surprised');
  }
  private offrir(n: { id: string; name: string; toy: Toy }, x: string, dire: Dire) {
    const id = n.id, s = this.s, F = AMIS[id]; if (this.g.count(x) < 1) return; this.g.take(x, 1); s.daily['cadeau:' + id] = 1;
    const G = this.gout(id, x), fete = estFete(id) ? 2 : 1, nm = itemDef(x).name, A = (s.amis[id] ??= { n: this.niveau(id), gouts: [] });
    if (G === 'adore') { if (!A.gouts.includes(x)) A.gouts.push(x); this.souvenir(id, `${n.name} adore : ${nm.toLowerCase()}.`); (window as any).__animPersosAPI?.heart(n.toy.root.position.clone().add(new THREE.Vector3(0, 1.15, 0))); n.toy.act('jump'); }
    this.gagner(id, (G === 'adore' ? 4 : G === 'aime' ? 2 : 1) * fete); this.g.sfx.play(G === 'adore' ? 'fanfare' : 'pop');
    dire(this.tx(F.cadeau[G]), undefined, G === 'adore' ? 'love' : G === 'aime' ? 'happy' : 'smile');
    // un cadeau adoré : remerciement par courrier le lendemain
    if (G === 'adore') { const D = F.dons; s.aVenir.push({ de: id, j: today(), t: this.tx(`{nom},\nje pense encore à ton cadeau (${nm.toLowerCase()}).\nVoilà un petit quelque chose en retour.`), don: D[hash('retour' + id + today()) % D.length] }); }
    this.g.persist(); this.g.ui.refresh();
  }

  // ---------- courrier ----------
  nonLues() { return (this.s.lettres as Lettre[]).filter((l) => !l.lu).length; }
  private livrer(L: Lettre) { const B: Lettre[] = this.s.lettres; B.unshift(L); if (B.length > 60) { const k = B.map((x) => x.lu && (!x.don || x.pris)).lastIndexOf(true); B.splice(k > 0 ? k : B.length - 1, 1); } }
  private courrier() {
    const s = this.s, j = jour().toDateString(); if (s.courrier === j) return; const premier = s.courrier === undefined; s.courrier = j;
    const ici: string[] = this.g.villagersIn().filter((v: string) => AMIS[v]); const de: string[] = [];
    const attend = (x: Lettre) => +new Date(x.j) >= +new Date(today());   // écrite aujourd'hui, ou prévue plus tard
    for (const L of (s.aVenir as Lettre[]).filter((x) => !attend(x))) { this.livrer({ ...L, j }); de.push(L.de); }
    s.aVenir = (s.aVenir as Lettre[]).filter(attend);
    const amis = ici.filter((v) => this.niveau(v) >= 1).sort((a, b) => hash(a + j) - hash(b + j));
    if (this.maFete()) for (const v of amis.slice(0, 4)) { const D = AMIS[v].dons; this.livrer({ de: v, j, t: this.tx('Joyeux anniversaire, {nom} !\nToute l\'île pense à toi aujourd\'hui, et moi un peu plus fort que les autres.'), don: D[hash(v + j) % D.length] }); de.push(v); }
    else if (!premier && amis.length && hash('lettre' + j) % 10 < 7) {
      // une lettre surprise d'un ami, sans jamais répéter tant qu'il en reste
      const v = amis[0], A = (s.amis[v] ??= { n: this.niveau(v), gouts: [] }), T = AMIS[v].lettres, k = (A.lettre ?? hash(v) % T.length) % T.length; A.lettre = k + 1;
      const D = AMIS[v].dons; this.livrer({ de: v, j, t: this.tx(T[k]), don: hash('don' + v + j) % 10 < 6 ? D[hash(j + v) % D.length] : undefined }); de.push(v);
    }
    const demain = new Date(jour()); demain.setDate(demain.getDate() + 1);
    for (const v of ici) if (estFete(v, demain)) { this.livrer({ de: v, j, t: this.tx('{nom},\ndemain, c\'est mon anniversaire ! Passe me voir, il y aura du monde et du gâteau.') }); de.push(v); }
    if (de.length) this.g.ui.toast(de.length === 1 ? `Une lettre de ${nomDe(de[0])} t'attend dans le téléphone (Courrier).` : `${de.length} lettres t'attendent dans le téléphone (Courrier).`, true);
    for (const v of ici) if (estFete(v)) this.g.ui.toast(`Aujourd'hui, c'est l'anniversaire de ${nomDe(v)} !`, true);
    this.g.persist();
  }
  /** prend le cadeau d'une lettre ; false si le sac est plein */
  prendre(k: number) { const L: Lettre = this.s.lettres[k]; if (!L?.don || L.pris) return false; if (!this.g.bagRoom([L.don])) { this.g.ui.toast('Ton sac est plein : le cadeau t\'attend dans l\'enveloppe.'); return false; } if (!this.g.give(L.don)) return false; L.pris = true; this.g.persist(); return true; }

  /** plusieurs fois par seconde, dehors et sur son île */
  tick(dt: number) {
    if ((this.t -= dt) > 0) return; this.t = 0.4; const g = this.g; if (!g.started || !g.save || g.interior) return;
    if (g.where !== 'home') { for (const id of [...this.perdus.keys()]) this.oterPerdu(id); return; }
    const s = this.s;
    if (!g.ui.dialogOpen) this.courrier();
    for (const id of g.villagersIn() as string[]) {
      if (!AMIS[id]) continue;
      const cherche = this.etat(id) === 1 && this.mission(id).sorte === 'perdu';
      if (cherche && !this.perdus.has(id)) this.poserPerdu(id); else if (!cherche && this.perdus.has(id)) this.oterPerdu(id);
      const o = this.perdus.get(id); if (!o) continue; if (!o.parent) g.world.add(o);
      const d = o.position.distanceTo(g.pos);
      if (d < 22 && Math.random() < 0.3) (window as any).__animPersosAPI?.sparkles(o.position.clone().add(new THREE.Vector3(0, 0.1, 0)), 3);
      if (d < 0.95 && !g.ui.dialogOpen) { s.daily['dem:' + id] = 2; this.oterPerdu(id); g.player.act('pickup'); g.sfx.play('fanfare'); g.ui.toast(`Tu as retrouvé ${AMIS[id].perdu.nom} ! Va vite lui rendre.`, true); g.persist(); }
    }
  }
}

/** petit chapeau de fête pour l'anniversaire */
export function chapeauFete(HY: number) {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
  x.fillStyle = '#f28aa5'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff3d0'; for (let k = 0; k < 12; k++) { x.beginPath(); x.arc(8 + (k % 4) * 16 + (k > 3 && k < 8 ? 8 : 0), 12 + Math.floor(k / 4) * 20, 4, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 22), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })), pom = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffd766, roughness: 0.9 }));
  cone.castShadow = true; cone.position.y = 0.1; pom.position.y = 0.205; g.add(cone, pom); g.position.set(0.06, HY, 0); g.rotation.z = -0.2; g.name = 'chapeauFete'; return g;
}

/** baluchon de tissu à pois, noué d'un ruban : l'objet égaré d'un habitant */
function baluchon(couleur: number) {
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d')!;
  x.fillStyle = '#' + new THREE.Color(couleur).getHexString(); x.fillRect(0, 0, 256, 128); x.fillStyle = '#fff6e2'; for (let r = 0; r < 5; r++) for (let k = 0; k < 9; k++) { x.beginPath(); x.ellipse(k * 32 + (r % 2 ? 16 : 0), 14 + r * 26, 5, 6, 0, 0, 7); x.fill(); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.RepeatWrapping; tx.anisotropy = 4;
  // du dessous vers l'ourlet : ventre rond, col serré, corolle ouverte
  const P = new THREE.SplineCurve([[0.001, 0], [0.1, 0.004], [0.16, 0.05], [0.165, 0.11], [0.12, 0.175], [0.045, 0.215], [0.04, 0.235], [0.075, 0.275], [0.115, 0.31]].map(([a, b]) => new THREE.Vector2(a, b))).getPoints(40);
  const geo = new THREE.LatheGeometry(P, 56), q = geo.attributes.position as THREE.BufferAttribute;
  // plis du tissu, plus marqués près du nœud et sur la corolle
  for (let k = 0; k < q.count; k++) { const X = q.getX(k), Y = q.getY(k), Z = q.getZ(k), a = Math.atan2(Z, X), f = 1 + Math.sin(a * 9) * (Y > 0.22 ? 0.13 : 0.05 * Math.max(0, Y - 0.05) / 0.16); q.setXYZ(k, X * f, Y + (Y > 0.26 ? Math.sin(a * 4 + 1) * 0.016 : 0), Z * f); }
  geo.computeVertexNormals();
  const sac = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.85, side: THREE.DoubleSide })), or = new THREE.MeshStandardMaterial({ color: 0xffd45e, roughness: 0.55 });
  sac.castShadow = sac.receiveShadow = true; g.add(sac);
  const met = (G: THREE.BufferGeometry, px: number, py: number, pz: number, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(G, or); o.position.set(px, py, pz); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
  met(new THREE.TorusGeometry(0.046, 0.013, 10, 28), 0, 0.224, 0, Math.PI / 2);
  for (const s of [-1, 1]) { met(new THREE.TorusGeometry(0.03, 0.01, 10, 22), s * 0.036, 0.232, 0.055, 0, 0, s * 0.35).scale.set(1.15, 0.8, 1.3); met(new THREE.CapsuleGeometry(0.009, 0.06, 4, 8), s * 0.026, 0.185, 0.082, 0.55, 0, s * 0.45); }
  met(new THREE.SphereGeometry(0.016, 14, 10), 0, 0.228, 0.06);
  return g;
}
