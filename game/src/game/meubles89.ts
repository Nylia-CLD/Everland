// Meubles qu'on utilise (étape 8.9 de la feuille de route) : dans la maison, le bouton d'action devant un meuble
//  - lampes : allumer / éteindre (l'abat-jour s'éclaire ou s'éteint, pas de vraie lumière : elle gèlerait le jeu)
//  - frigo, commodes, petits meubles : ouvrir / fermer (porte ou tiroir qui bouge, ce qu'il y a dedans se voit)
//  - cuisinière : allumer les feux (petites flammes bleues + bruit de mijotage) ; une 2e fois : ouvrir le four
//  - radio, tourne-disque : faire jouer de la musique (le disque tourne, le cadran s'éclaire, l'air de fond se tait)
//  - chaises, canapés, lits : s'asseoir ou s'allonger (déjà possible en poussant dedans ; le bouton marche aussi)
// L'état (allumé, ouvert) est une modification de l'île « meuble:maison:x:z » (partagée à deux) ; ailleurs (îles de voyage) : save.meubles89.
import * as THREE from 'three';

const LAMPE = /^f_lamp|lampe|lampadaire|lanterne|bougie|etoile|soucoupe|chandelier/;
const OUVRIR = /^f_fridge|^f_cabinet|^f_nautique_coffre/;
const FEUX = /^f_stove/;
const MUSIQUE = /^f_radio|^f_phono|jukebox/;
const SIEGE = /banc|tabouret|chaise|chair|canape|sofa|couch|fauteuil|armchair|stool|bench|(^|_)lit|bed/;

type Etat = { on?: boolean; open?: boolean };
const cle = (g: any, f: any) => (g.interiorBld?.id ?? 'maison') + ':' + f.x + ':' + f.z;
function etats(g: any): Record<string, Etat> { return ((g.save as any).meubles89 ??= {}); }
// à deux : l'état d'un meuble de l'île est une modification partagée (« meuble:… »), pour que les deux joueuses voient la même lampe allumée
const partage = (g: any) => g.where === 'home' && !!g.net;
function lire(g: any, k: string): Etat { if (partage(g)) { const v = g.edits?.['meuble:' + k]; if (v) return { ...v }; } return { ...(etats(g)[k] ?? {}) }; }
function ecrire(g: any, k: string, e: Etat) { if (partage(g)) g.net.edit('meuble:' + k, { on: e.on, open: e.open }); else etats(g)[k] = e; }

/** le meuble juste devant le personnage (dans la maison), ou null */
export function meubleDevant(g: any): THREE.Object3D | null {
  const fg = g.interior?.furnGroup; if (!fg) return null;
  const P = g.front(0.55), b = new THREE.Box3(); let best: THREE.Object3D | null = null, bd = 0.5;
  for (const m of fg.children) { if (!m.userData.furn) continue; b.setFromObject(m);
    const d = Math.hypot(Math.max(0, b.min.x - P.x, P.x - b.max.x), Math.max(0, b.min.z - P.z, P.z - b.max.z)); if (d < bd) { bd = d; best = m; } }
  return best;
}

/** une lampe : son abat-jour garde sa lueur d'origine (matière copiée pour ce meuble seulement) */
function eclairer(m: THREE.Object3D, on: boolean) {
  m.traverse((o: any) => {
    if (!o.isMesh || o.parent?.userData?.mobile89) return; const mat = o.material; if (!mat?.emissive) return;
    if (!o.userData.lum89) { if (mat.emissive.getHex() === 0 || !(mat.emissiveIntensity > 0)) return; o.material = mat.clone(); o.userData.lum89 = { i: mat.emissiveIntensity, c: mat.color.getHex() }; }
    const L = o.userData.lum89; o.material.emissiveIntensity = on ? L.i : 0; o.material.color.setHex(on ? L.c : new THREE.Color(L.c).multiplyScalar(0.62).getHex());
  });
}
/** porte ou tiroir : petite animation vers l'état voulu */
function bouger(m: THREE.Object3D, open: boolean, vite = true) {
  m.traverse((p: any) => {
    const mv = p.userData?.mobile89; if (!mv) return; const from = p.userData.t89 ?? 0, to = open ? 1 : 0; const t0 = performance.now(), dur = vite ? 380 : 0;
    const pose = (t: number) => { p.userData.t89 = t; const e = t * t * (3 - 2 * t); if (mv.slide) p.position.z = (p.userData.z089 ??= p.position.z) + mv.slide * e; else if (mv.axis === 'x') p.rotation.x = (mv.angle ?? 1) * e; else p.rotation.y = (mv.angle ?? 1) * e; };
    if (!dur) return pose(to);
    const step = () => { const k = Math.min(1, (performance.now() - t0) / dur); pose(from + (to - from) * k); if (k < 1) requestAnimationFrame(step); }; step();
  });
  const dd = m.getObjectByName('dedans'); if (dd) { if (open) dd.visible = true; else setTimeout(() => { if (!(m.getObjectByName('porte')?.userData.t89 > 0.02)) dd.visible = false; }, 420); }
}
/** radio ou tourne-disque */
function jouer(m: THREE.Object3D, on: boolean) {
  m.userData.muet89 = !on;   // lu par son/objets.ts : pas de musique quand c'est éteint
  const c = m.getObjectByName('cadran'); if (c) c.traverse((o: any) => { if (o.isMesh && o.material?.emissive && o.material.color.getHex() !== 0xb0443a) o.material.emissiveIntensity = on ? 1.1 : 0; });
  const d = m.getObjectByName('disque') as any; if (d) { d.userData.tourne89 = on; if (!d.userData.tic89) { d.userData.tic89 = true; let last = performance.now(); d.traverse((o: any) => { if (o.isMesh) o.onBeforeRender = () => { const n = performance.now(), dt = Math.min(0.1, (n - last) / 1000); last = n; if (d.userData.tourne89) d.rotation.y -= dt * 3.5; }; }); } }
}
function feux(m: THREE.Object3D, on: boolean) { const f = m.getObjectByName('flammes'); if (f) f.visible = on; m.userData.muet89 = !on; }

/** remet chaque meuble de la maison dans l'état sauvegardé (appelé après la construction de l'intérieur) */
export function restaurerMeubles(g: any) {
  const fg = g.interior?.furnGroup; if (!fg || !g.save) return;
  for (const m of fg.children) { const f = m.userData.furn; if (!f?.id) continue; const e = lire(g, cle(g, f));
    if (LAMPE.test(f.id)) eclairer(m, e.on !== false);
    if (MUSIQUE.test(f.id)) jouer(m, !!e.on);
    if (FEUX.test(f.id)) feux(m, !!e.on);
    if (OUVRIR.test(f.id) || FEUX.test(f.id)) bouger(m, !!e.open, false);
  }
}

/** le bouton d'action devant un meuble de la maison ; true si quelque chose s'est passé */
export function utiliserMeuble(g: any): boolean {
  if (!g.interior?.furnGroup || g.deco || g.placing || g.carry) return false;
  const m = meubleDevant(g); if (!m) return false; const f = m.userData.furn, id: string = f.id; const k = cle(g, f), e = lire(g, k);
  const fin = (msg: string, son = 'pop', geste = 'raise') => { ecrire(g, k, e); g.player.act?.(geste); g.sfx.play(son); g.ui.toast(msg); g.persist(); return true; };
  if (LAMPE.test(id)) { e.on = e.on === false; eclairer(m, e.on); return fin(e.on ? 'Lampe allumée' : 'Lampe éteinte', 'tick'); }
  if (MUSIQUE.test(id)) { e.on = !e.on; jouer(m, e.on); return fin(e.on ? (/phono/.test(id) ? 'Le disque tourne…' : /jukebox/.test(id) ? 'Le juke-box joue un petit air…' : 'La radio joue un petit air…') : 'Musique arrêtée', 'tick'); }
  if (FEUX.test(id)) {   // 1er appui : les feux ; 2e : le four s'ouvre ; 3e : tout se referme et s'éteint
    if (!e.on && !e.open) { e.on = true; feux(m, true); return fin('Les feux sont allumés', 'tick'); }
    if (e.on && !e.open) { e.open = true; bouger(m, true); return fin('Le four est ouvert : la tarte est presque cuite', 'door'); }
    e.on = false; e.open = false; feux(m, false); bouger(m, false); return fin('Cuisinière éteinte et four fermé', 'door');
  }
  if (OUVRIR.test(id)) { e.open = !e.open; bouger(m, e.open); return fin(e.open ? (/fridge/.test(id) ? 'Le frigo est ouvert' : 'Le tiroir est ouvert') : (/fridge/.test(id) ? 'Le frigo est fermé' : 'Le tiroir est fermé'), 'door'); }
  if (SIEGE.test(id)) return !!g.useSeat();
  return false;
}

/** une radio ou un tourne-disque joue-t-il dans la pièce ? (la musique de fond se tait alors) */
export function musiqueMeuble(g: any): boolean {
  const fg = g.interior?.furnGroup; if (!fg) return false;
  return fg.children.some((m: any) => MUSIQUE.test(m.userData.furn?.id ?? '') && m.userData.muet89 === false);
}
