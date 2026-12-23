import * as THREE from 'three';
import { solidBoxOf } from './solidBox';
import { miniTent } from './objets3d';
import * as P from './props';
import * as D from './deco';
import { model, hasModel, rawModel } from './models';
import { tentRoom3 } from './tent';
import * as SK from './skeleton';
import { natureTree, natureBush, flowerClump, atelierIle } from './nature';
import { cell as MCELL, level as MLEVEL, W as MW, H as MH, H, W, cell, idx, level } from './map';
import { spriteMesh, spriteInfo } from './spriteobj';
import { FISH, BUGS, itemDef, FURNITURE, OUTFITS, VILLAGERS, ACCS } from '../core/data';
import { M, box, bugMesh, cyl, fishMesh, fossilMesh, furniture, rbox, realFish, sph } from './props';
import { mammoth, pterosaur } from './skeleton';
import { objDef, sign, windowPane } from './deco';
import { cosyRoom, CURTAIN_CHOICES, isNight } from './cosy';
import { dressShop, dressMairie, dressMuseumHall, dressAirport, dressCampReception, wallClock } from './shopdeco';
import { abords } from './abords';
import { solTex, murTex, rugosite, type SolKind, type MurKind } from './matieres';
import { tapisHabitant } from './tapis3d';
import { detailler } from './grain';
import { comptoir, tapisRond, grandTapis, cheminMarche, estrade, panneauxSocle } from './publics3d';
const posé = (o: THREE.Object3D, x: number, z: number, y = 0.002) => (o.position.set(x, y, z), o);
import { dressVillager, STYLE_HABITANT } from './villagerdeco';
import { Toy } from '../actors/toy';

// Intérieurs : une pièce coupée (murs du fond et des côtés), posée loin de l'île. Le joueur entre par le bas.
export const INT_ORIGIN = new THREE.Vector3(3000, 0, 3000);
export interface Spot { [key: string]: any; x: number; z: number; r: number; kind: string; id?: string; label: string; data?: any }
export interface Interior { [key: string]: any; camFull?: boolean; npc2?: THREE.Vector3; group: THREE.Group; w: number; d: number; solids: { x0: number; x1: number; z0: number; z1: number }[]; spawn: THREE.Vector3; exitZ: number; spots: Spot[]; npc?: THREE.Vector3; furnGroup?: THREE.Group; kind: string; id: string }

function room(w, d, wall, floor, hgt = 2.8, exitMat = true) {
  const g = new THREE.Group(),
    ft = solTex(floor[0], floor[1], floor[2]);
  ft.repeat.set(w / 2, d / 2);
  const f = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), new THREE.MeshStandardMaterial({ map: ft, roughness: rugosite(floor[2]) }));
  ((f.position.y = -0.1), (f.receiveShadow = true), g.add(f));
  const wt = murTex(wall[0], wall[1], wall[2]);
  wt.repeat.set(w / 1.5, hgt / 1.5);
  const wm = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9 }),
    back = new THREE.Mesh(new THREE.BoxGeometry(w - 0.015, hgt, 0.2), wm);
  (back.position.set(0, hgt / 2, -d / 2 - 0.1), (back.receiveShadow = true), g.add(back));
  const wt2 = wt.clone();
  (wt2.repeat.set(d / 1.5, hgt / 1.5), (wt2.needsUpdate = true));
  const wm2 = new THREE.MeshStandardMaterial({ map: wt2, roughness: 0.9 });
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.2, hgt, d - 0.015), wm2);
    (side.position.set(s * (w / 2 + 0.1), hgt / 2, 0), (side.receiveShadow = true), g.add(side));
  }
  g.userData.matieres = { sol: f.material, murs: [wm, wm2] };
  const sk = M(16777215, 0.6);
  g.add(box(sk, 0, 0.08, -d / 2 + 0.02, w, 0.16, 0.04));
  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.6), M(13144666, 0.9));
  (mat.position.set(0, 0.015, d / 2 - 0.3), exitMat && g.add(mat));
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.25, 3), M(16777215, 0.5));
  ((arrow.rotation.x = Math.PI / 2), arrow.position.set(0, 0.05, d / 2 - 0.3), exitMat && g.add(arrow));
  // Devant la porte : un muret coupé (avec l'ouverture de la porte) puis l'herbe du jardin et un chemin de dalles.
  // Avant, la caméra voyait le vide noir sous la pièce : une grande bande noire en bas de l'écran à l'entrée.
  const lowM = wm, gap = 1.3, seg = (w + 0.4 - gap) / 2;
  for (const s of [-1, 1]) g.add(box(lowM, s * (gap / 2 + seg / 2), 0.17, d / 2 + 0.1, seg, 0.34, 0.2));
  // pelouse simple (remplacée par un vrai jardin quand l'intérieur appelle abords(), voir abords.ts)
  const lawn = new THREE.Group();
  lawn.name = 'lawn32';
  g.add(lawn);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(w + 12, 9), new THREE.MeshStandardMaterial({ color: 0x86b85a, roughness: 1 }));
  (grass.rotation.x = -Math.PI / 2), grass.position.set(0, -0.06, d / 2 + 0.2 + 4.5), (grass.receiveShadow = true), lawn.add(grass);
  const slabM = M(0xd8cdb6, 0.9);
  for (let k = 0; k < 5; k++) lawn.add(box(slabM, (k % 2 ? 0.08 : -0.08), -0.03, d / 2 + 0.75 + k * 0.9, 0.95, 0.05, 0.6));
  const l = new THREE.PointLight(16773336, 14, 14, 1.6);
  return (l.position.set(0, hgt - 0.3, 0), g.add(l), g);
}
const make = (kind: string, id: string, w: number, d: number, g: THREE.Group): Interior => ({ group: g, w, d, solids: [], spawn: new THREE.Vector3(0, 0, d / 2 - 1.0), exitZ: d / 2 - 0.2, spots: [], kind, id });
function solidOf(I: Interior, o: THREE.Object3D, sx: number, sz: number) { I.solids.push({ x0: o.position.x - sx / 2, x1: o.position.x + sx / 2, z0: o.position.z - sz / 2, z1: o.position.z + sz / 2 }); }
function counter(color = 0xc8925a) { const g = new THREE.Group(); g.add(P.rbox(P.M(color, 0.7), 0, 0, 0, 2.6, 0.55, 0.7, 0.06)); g.add(P.rbox(P.M(0xfff6ea, 0.6), 0, 0.55, 0, 2.7, 0.08, 0.8, 0.04)); return g; }

/** maison d'un joueur (aménageable) ou d'un habitant */
/** papiers peints et sols de la maison du joueur (choisis dans le catalogue du téléphone) */
export const WALLPAPERS: [string, number, number, MurKind, number][] = [
  ['Crème rayé', 16774886, 16771276, 'stripes', 0],
  ['Ciel à pois', 15135999, 13691130, 'dots', 600],
  ['Rose rayé', 16773364, 16767202, 'stripes', 600],
  ['Menthe à pois', 15661286, 14479308, 'dots', 600],
  ['Lavande', 15525114, 15525114, 'plain', 800],
  ['Jaune soleil rayé', 16773824, 16770186, 'stripes', 800],
  ['Brique rose', 15250592, 14195334, 'brique', 1200],
  ['Nuit étoilée', 2765920, 15786122, 'etoiles', 1500],
  ['Sauge', 13162680, 13162680, 'plain', 800],
  ['Terracotta', 15247480, 14192224, 'stripes', 1e3],
  ['Lin bleu', 0xc5dbe3, 0xe5edf1, 'stripes', 600],
  ['Boiserie noyer', 0x78503b, 0x966347, 'planches', 800],
  ['Pêche à pois', 0xf4c6ae, 0xffeed1, 'dots', 600],
  ['Encre marine', 0x263957, 0x324766, 'stripes', 800],
  ['Jade à pois', 0x52847a, 0x91bc9e, 'dots', 800],
  // 22/12 (8.8) : toujours ajouter à la fin, le numéro de la ligne est enregistré dans les maisons
  ['Feuillage sauge', 0xf3eddb, 0x7f9f77, 'feuilles', 1000],
  ['Jungle du soir', 0x2f4f4a, 0x6f9f80, 'feuilles', 1400],
  ['Fleurs corail', 0xfdf1e4, 0xec8f7c, 'fleurs', 1000],
  ['Jardin bleu', 0xdfeaf0, 0x6f93bf, 'fleurs', 1000],
  ['Citronnier', 0xf2f3df, 0xf4cf4f, 'citrons', 1200],
  ['Petits nuages', 0xa9d3e6, 0xfbfdfd, 'nuages', 1000],
  ['Vichy tomate', 0xfdf4e6, 0xe07a66, 'vichy', 800],
  ['Vichy menthe', 0xf6f7ea, 0x7fb8a0, 'vichy', 800],
  ['Brique blanche', 0xf2ebe0, 0xe0d5c6, 'brique', 1200],
  ['Pierre de moulin', 0xd9ccb4, 0xb09f86, 'pierre', 1600],
  ['Pierre de la crique', 0xb5bdc0, 0x8a969c, 'pierre', 1600],
  ['Planches blanchies', 0xefe6d6, 0xd6c6ac, 'planches', 1000],
];
export const FLOORINGS: [string, number, number, number, SolKind?][] = [
  ['Parquet miel', 14198904, 12094044, 0],
  ['Parquet noyer', 10512964, 8278578, 800],
  ['Parquet clair', 15257512, 13940878, 800],
  ['Damier noir et blanc', 16052456, 3816e3, 1e3, 'damier'],
  ['Carreaux bleus', 14674676, 6986440, 1e3, 'carreaux'],
  ['Tomettes', 13136460, 11033146, 1200, 'tomettes'],
  ['Moquette rose', 16040140, 15247544, 900, 'moquette'],
  ['Damier vert sauge', 15265500, 9087096, 1200, 'damier'],
  ['Parquet tressé miel', 0xd2995b, 0xad6a38, 1000, 'tresse'],
  ['Parquet tressé fumé', 0x795044, 0x56352c, 1000, 'tresse'],
  ['Parquet tressé blond', 0xeac690, 0xd3a16b, 1000, 'tresse'],
  ['Ardoise', 0x61676e, 0x444c57, 900, 'carreaux'],
  ['Damier terracotta', 0xf2d6af, 0xb46447, 900, 'damier'],
  ['Moquette indigo', 0x394975, 0x2d375d, 900, 'moquette'],
  // 22/12 (8.8) : toujours ajouter à la fin
  ['Bâtons rompus miel', 0xd9a566, 0xb27a42, 1200, 'baton'],
  ['Bâtons rompus noyer', 0x8f6147, 0x6b4431, 1200, 'baton'],
  ['Dalles de pierre', 0xcfc4b0, 0xa89a85, 1400, 'dalles'],
  ['Dalles moussues', 0xaab79f, 0x7f8f7a, 1400, 'dalles'],
  ['Carreaux de ciment bleus', 0xf2ecdd, 0x5b86a0, 1600, 'ciment'],
  ['Carreaux de ciment ocre', 0xf6ead0, 0xc77f52, 1600, 'ciment'],
  ['Terrazzo pêche', 0xf5e6d8, 0xcf9a86, 1500, 'terrazzo'],
  ['Moquette sauge', 0xa9bd97, 0x8aa27a, 900, 'moquette'],
];
/** change le papier peint et le sol de la pièce où l'on se trouve, sans en sortir */
export function rhabiller(I: Interior, style: { wall?: number; floor?: number }) {
  const m = I.group.userData.matieres, W2 = WALLPAPERS[style?.wall ?? -1], F2 = FLOORINGS[style?.floor ?? -1]; if (!m) return;
  const mettre = (mat: THREE.MeshStandardMaterial, t: THREE.Texture) => { t.repeat.copy(mat.map!.repeat); mat.map!.dispose(); mat.map = t; };
  if (W2) for (const w of m.murs) mettre(w, murTex(W2[1], W2[2], W2[3]));
  if (F2) { mettre(m.sol, solTex(F2[1], F2[2], F2[4])); m.sol.roughness = rugosite(F2[4]); }
}
export function houseInterior(id, big, furn, villager, style) {
  // maisons des joueurs bien plus grandes dedans que dehors (demandé le 21/12) : 10×10 cases, 15×15 une fois agrandie ; les habitants gardent leur pièce
  const w = villager ? (big ? 10 : 7) : big ? 15 : 10,
    d = villager ? (big ? 9 : 7) : big ? 15 : 10,
    vi = villager ? VILLAGERS.findIndex((v) => v.id === villager) : -1,
    palettes = [
      [16774886, 16771276, 'stripes', 14198904, 12094044],
      [15135999, 13691130, 'dots', 13144160, 11039816],
      [16773364, 16767202, 'stripes', 14729370, 12623994],
      [15661286, 14479308, 'dots', 12091472, 9987128],
    ],
    pal = palettes[Math.max(0, vi) % palettes.length].slice();
  if (style?.wall != null && WALLPAPERS[style.wall]) {
    const W2 = WALLPAPERS[style.wall];
    ((pal[0] = W2[1]), (pal[1] = W2[2]), (pal[2] = W2[3]));
  }
  let fk;
  const vs = villager ? STYLE_HABITANT[villager] : undefined;   // 7.8 : papier peint, sol et rideaux propres à chaque habitant
  if (vs) { ((pal[0] = vs.mur[0]), (pal[1] = vs.mur[1]), (pal[2] = vs.mur[2]), (pal[3] = vs.sol[0]), (pal[4] = vs.sol[1]), (fk = vs.sol[2])); }
  if (style?.floor != null && FLOORINGS[style.floor]) {
    const F2 = FLOORINGS[style.floor];
    ((pal[3] = F2[1]), (pal[4] = F2[2]), (fk = F2[4]));
  }
  const g = room(w, d, [pal[0], pal[1], pal[2]], [pal[3], pal[4], fk]),
    I = make('house', id, w, d, g),
    fg = new THREE.Group();
  (g.add(fg), (I.furnGroup = fg));
  const list = villager ? villagerFurniture(vi) : furn;
  for (const f of list) addFurn(I, f);
  // pièce chaleureuse : lambris, colombages, vraies fenêtres à rideaux, appliques, tableau, paillasson (rien de solide, rien au plafond)
  cosyRoom(g, w, d, [...String(id)].reduce((v, x) => (v * 31 + x.charCodeAt(0)) >>> 0, 17), { art: !villager, curtain: villager ? vs?.rideau : CURTAIN_CHOICES[style?.curtain ?? -1]?.[1] });   // rideaux choisis au catalogue (7.7)
  // jardin de la maison tout autour (herbe, allée, fleurs, buissons, arbres) au lieu du vide
  abords(g, w, d, { seed: [...String(id)].reduce((v, x) => (v * 17 + x.charCodeAt(0)) >>> 0, 3) % 997 + 1 });
  if (villager) dressVillager(g, (x0, x1, z0, z1) => I.solids.push({ x0, x1, z0, z1 }), villager, w, d);
  if (villager) {
    let seed = [...String(villager)].reduce((v, x) => (v * 31 + x.charCodeAt(0)) >>> 0, 73);
    let palette = ['#5b9290', '#986056', '#7a7296', '#497561', '#c88949'],
      ink = palette[seed % 5];
    let art = canvasPlane(1.59, 1.24, 384, (c, w, h) => {
      c.fillStyle = '#633f2b';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff1d2';
      c.fillRect(11, 11, w - 22, h - 22);
      c.fillStyle = ink;
      c.fillRect(23, 23, w - 46, h - 46);
      c.fillStyle = '#ffce80';
      c.beginPath();
      c.arc(80 + (seed % 210), 89, 37, 0, 7);
      c.fill();
      for (let k = 0; k < 3; k++) {
        c.fillStyle = ['#f1bd86', '#ba7659', '#24484c'][k];
        c.beginPath();
        c.moveTo(23, h - 23);
        for (let x = 23; x <= w - 23; x++) c.lineTo(x, h * 0.52 + k * 36 + 27 * Math.sin(seed + k * 2 + x * 0.021));
        c.lineTo(w - 23, h - 23);
        c.fill();
      }
    });
    art.position.set(0, 1.9, -d / 2 + 0.065);
    g.add(art);
    const rug = tapisHabitant(ink);   // vrai tapis tissé à franges (avant : une plaque unie avec deux traits)
    rug.position.z = 0.42;
    g.add(rug);
    I.npc = new THREE.Vector3(0.8, 0, 0.2);
  }
  return I;
}
export function addFurn(I: Interior, f: { id: string; x: number; z: number; r: number }) {
  const od = D.objDef(f.id);
  const m = od ? od.make() : P.furniture(f.id); m.position.set(f.x, 0, f.z); m.rotation.y = f.r; m.userData.furn = f; I.furnGroup!.add(m);
  // on bute sur ce qui se voit, pas sur la taille des cases ; rien si l'objet est plat (tapis) ou en hauteur
  const b = solidBoxOf(f.id, m); if (!b) return;
  const side = Math.abs(Math.sin(f.r)) > 0.5, push = (x0: number, x1: number, z0: number, z1: number) => I.solids.push({ x0: f.x + x0, x1: f.x + x1, z0: f.z + z0, z1: f.z + z1 });
  if (/arche|guirlande/.test(f.id)) {   // on passe dessous : seuls les deux montants bloquent
    const t = 0.28; if (side) { push(b.min.x, b.max.x, b.min.z, b.min.z + t); push(b.min.x, b.max.x, b.max.z - t, b.max.z); } else { push(b.min.x, b.min.x + t, b.min.z, b.max.z); push(b.max.x - t, b.max.x, b.min.z, b.max.z); }
  } else push(b.min.x, b.max.x, b.min.z, b.max.z);
}
function villagerFurniture(vi: number) {
  const beds = ['f_bed_single_A', 'f_bed_single_B', 'f_bed_double_A', 'f_bed_double_B'], seats = ['f_couch', 'f_couch_pillows', 'f_armchair', 'f_armchair_pillows'], shelves = ['f_shelf_B_large_decorated', 'f_cabinet_medium_decorated', 'f_cabinet_small_decorated', 'f_shelf_B_small_decorated'];
  const p = <T,>(a: T[], n = 0) => a[(vi + n) % a.length];
  return [{ id: p(beds), x: -2.2, z: -2.0, r: 0 }, { id: p(['f_rug_oval_A', 'f_rug_rectangle_stripes_A']), x: 0.2, z: 0.6, r: 0 }, { id: 'f_table_small', x: 0.2, z: 0.4, r: 0 }, { id: p(['f_chair_A', 'f_chair_A_wood', 'f_chair_C']), x: -0.6, z: 0.4, r: Math.PI / 2 }, { id: p(seats), x: 2.2, z: -2.4, r: 0 }, { id: p(shelves), x: 2.6, z: 1.0, r: -Math.PI / 2 }, { id: p(['f_cactus_medium_A', 'f_lamp_standing', 'f_cactus_small_A'], 1), x: -2.8, z: 2.0, r: 0 }, { id: 'f_lamp_table', x: -1.2, z: -2.6, r: 0 }];
}

export function mairieInterior(tent = false, flag22 = 0) {
  const g = tent ? tentRoom3() : room(11, 8, [16183264, 15260868, 'stripes'], [13146730, 11041872], 3.3),
    I = make('mairie', 'mairie', tent ? 7 : 11, tent ? 6 : 8, g),
    put = (id, x, z, r = 0, solid = true) => {
      const od = objDef(id),
        m = od.make();
      return (
        m.position.set(x, 0, z),
        (m.rotation.y = r),
        g.add(m),
        solid && I.solids.push({ x0: x - od.w * 0.45, x1: x + od.w * 0.45, z0: z - od.h * 0.45, z1: z + od.h * 0.45 }),
        m
      );
    };
  if (tent) {
    ((I.npc = reception(g, I, 0, -1.4, 11566674, 15983556, 2.4)),
      put('f_book_set', 1.9, -2.6, 0, false),
      put('f_rug_oval_A', 0, 0.9, 0, false),
      put('f_armchair_pillows', -2.2, 1.7, 0.9),
      put('f_table_small', -1.4, 2.25, 0));
    {
      const lt = put('f_lamp_table', -1.4, 2.25, 0, false);
      ((lt.position.y = 0.5), lt.scale.setScalar(0.55));
    }
    return (
      put('f_shelf_B_small_decorated', -1.9, -2.55, 0.35),
      put('f_pictureframe_standing_A', 2.1, 1.9, -0.7, false),
      put('f_cactus_small_A', 2.5, 1.5, 0),
      put('f_chair_stool_wood', 1.6, 2.2, 0),
      put('f_lamp_table' in {} ? 'f_lamp_table' : 'f_cactus_small_A', -2.9, -0.2, 0, false),
      I.solids.push(
        { x0: -3.3, x1: -2.5, z0: 0.2, z1: 1 },
        { x0: 2.6, x1: 3.4, z0: 0.1, z1: 0.9 },
        { x0: 2.2, x1: 3, z0: -2.4, z1: -1.6 },
        { x0: -2.8, x1: -2, z0: -2.3, z1: -1.5 },
      ),
      I.spots.push({ x: 0, z: -0.6, r: 1.2, kind: 'staff', label: 'Parler à Mme Brindille' }),
      I
    );
  }
  const wood = M(9067062, 0.7),
    woodL = M(12094042, 0.8),
    solid = (x0, x1, z0, z1) => I.solids.push({ x0: x0, x1: x1, z0: z0, z1: z1 });
  (g.add(box(woodL, 0, 0.5, -3.97, 11, 1, 0.05)), g.add(box(wood, 0, 1.02, -3.94, 11, 0.06, 0.08)));
  for (const sx of [-1, 1]) (g.add(box(woodL, sx * 5.47, 0.5, 0, 0.05, 1, 8)), g.add(box(wood, sx * 5.44, 1.02, 0, 0.08, 0.06, 8)));
  // 23/12 (7.2) : le lambris était une planche plate : panneaux à cadre en relief, plinthe et cimaise moulurées
  {
    const pan = M(0xb8844e, 0.75), cad = M(0x8a5a32, 0.7);
    const rangee = (n: number, L: number, place: (t: number, o: THREE.Object3D) => void) => { for (let k = 0; k < n; k++) { const t = -L / 2 + (k + 0.5) * (L / n); const a = rbox(cad, 0, 0.14, 0, L / n - 0.1, 0.72, 0.02, 0.008), b = rbox(pan, 0, 0.2, 0, L / n - 0.22, 0.6, 0.032, 0.012); place(t, a); place(t, b); } };
    rangee(13, 11, (t, o) => { o.position.x = t; o.position.z = -3.94; g.add(o); });
    for (const sx of [-1, 1]) rangee(9, 8, (t, o) => { o.rotation.y = Math.PI / 2; o.position.x = sx * 5.44; o.position.z = t; g.add(o); });
    g.add(box(cad, 0, 0.06, -3.93, 11, 0.12, 0.04));
    for (const sx of [-1, 1]) g.add(box(cad, sx * 5.43, 0.06, 0, 0.04, 0.12, 8));
  }
  ((I.npc = reception(g, I, 0, -2.3, 9067062, 15983556, 3)),
    I.spots.push({ x: 0, z: -1.4, r: 1.2, kind: 'staff', label: 'Parler à Mme Brindille' }),
    g.add(rbox(M(16774880, 0.9), 0.7, 0.49, -2.25, 0.4, 0.06, 0.3, 0.01)),
    g.add(cyl(M(3816e3, 0.4), -0.9, 0.49, -2.3, 0.08, 0.12, 0.08, 10)));
  for (let k = 0; k < 3; k++) g.add(cyl(M([15761266, 6992096, 16765024][k], 0.5), -0.9 + (k - 1) * 0.03, 0.55, -2.3, 0.008, 0.18, 0.008, 5));
  const map = canvasPlane(2.2, 1.4, 512, (x, W_, H_) => {
    ((x.fillStyle = '#efe0bc'), x.fillRect(0, 0, W_, H_));
    const pad = 14,
      sc = Math.min((W_ - pad * 2) / W, (H_ - pad * 2 - 18) / H),
      ox = (W_ - W * sc) / 2,
      oy = pad + 16;
    ((x.fillStyle = '#86c6dc'), x.fillRect(ox, oy, W * sc, H * sc));
    const col = (c, lv) =>
      c === 'sea'
        ? null
        : c === 'sand'
          ? '#f1dca0'
          : c === 'river' || c === 'pond'
            ? '#5aaed6'
            : c === 'cliff'
              ? '#8a7a5a'
              : c === 'ramp'
                ? '#c9b27a'
                : ['#8fd07a', '#78bc66', '#64a856', '#53964a', '#45843e'][Math.min(4, Math.max(0, lv - 1))];
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const c = col(cell[idx(i, j)], level[idx(i, j)]);
        c && ((x.fillStyle = c), x.fillRect(ox + i * sc, oy + (H - 1 - j) * sc, sc + 0.6, sc + 0.6));
      }
    ((x.strokeStyle = '#7a5a3a'),
      (x.lineWidth = 5),
      x.strokeRect(5, 5, W_ - 10, H_ - 10),
      (x.lineWidth = 1.5),
      x.strokeRect(11, 11, W_ - 22, H_ - 22),
      (x.fillStyle = '#5a3e26'),
      (x.font = 'bold 18px Georgia, serif'),
      (x.textAlign = 'center'),
      x.fillText("Plan de l'île", W_ / 2, 26),
      x.save(),
      x.translate(W_ - 40, H_ - 40),
      (x.fillStyle = '#5a3e26'),
      x.beginPath(),
      x.moveTo(0, -18),
      x.lineTo(5, 0),
      x.lineTo(0, 18),
      x.lineTo(-5, 0),
      x.closePath(),
      x.fill(),
      (x.font = 'bold 11px Georgia'),
      x.fillText('N', 0, -22),
      x.restore());
  });
  (map.position.set(0, 2.05, -3.88), g.add(map), g.add(box(wood, 0, 2.05, -3.93, 2.36, 1.56, 0.04)));
  for (const sx of [-1, 1]) {
    (g.add(cyl(M(13148240, 0.3, { metalness: 0.6 }), sx * 1.75, 0, -3.6, 0.03, 2.4, 0.03, 8)),
      g.add(sph(M(13148240, 0.3, { metalness: 0.6 }), sx * 1.75, 2.42, -3.6, 0.06)));
    const fl = canvasPlane(0.79, 0.58, 256, (ctx, w, h) => {
      ctx.fillStyle = ['#188f99', '#da6550', '#397953', '#52579d'][flag22];
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffefab';
      ctx.font = 'bold ' + Math.floor(h * 0.72) + 'px Georgia';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(['≋', '☀', '♠', '☾'][flag22], w / 2, h / 2);
    });
    fl.position.set(sx * 2.15, 2, -3.6);
    g.add(fl);
  }
  for (const sx of [-1, 1]) {
    const wv = canvasPlane(1.3, 1.3, 256, seaView, 0.5);
    (wv.position.set(sx * 3.6, 2, -3.895), g.add(wv));
    const fr = windowPane(1.3, 1.3, 16775406, false);
    (fr.position.set(sx * 3.6, 2, -3.88), g.add(fr));
    for (const k of [-1, 1]) g.add(box(M(6986378, 0.9), sx * 3.6 + k * 0.79, 1.99, -3.73, 0.31, 1.77, 0.09));
    g.add(box(wood, sx * 3.6, 2.91, -3.78, 2.1, 0.08, 0.24));
  }
  const bench = atelierIle('rondins', 1.94);
  bench.position.set(-4.2, 0, 0.8);
  bench.rotation.y = Math.PI / 2;
  bench.userData.furn = { id: 'banc' };
  I.benches = [bench];
  g.add(bench);
  (solid(-4.55, -3.85, -0.25, 1.85),
    g.add(cyl(woodL, -3.2, 0, 0.8, 0.35, 0.42, 0.35, 18)),
    solid(-3.55, -2.85, 0.45, 1.15),
    g.add(rbox(M(15761266, 0.8), -3.25, 0.42, 0.75, 0.28, 0.02, 0.2, 0.01)));
  const board = rbox(M(0x24584f), 0, 0, 0, 0.09, 1.38, 1.86, 0.04);
  (board.position.set(-5.35, 0.88, 2.6), g.add(board));
  for (let k = 0; k < 4; k++) {   // les 4 rubriques du panneau (mêmes que le menu)
    const pst = sign(['Projets', 'Défi du jour', 'Note de l’île', 'Fêtes'][k], 0.62);
    ((pst.rotation.y = Math.PI / 2), pst.position.set(-5.265, 2.03 - k * 0.32, 2.6), pst.scale.setScalar(1.45), g.add(pst));
  }
  I.spots.push({ x: -4.6, z: 2.6, r: 1, kind: 'board', label: "Panneau d'affichage" });
  {
    const lib = atelierIle('bibliotheque');
    lib.rotation.y = -Math.PI / 2;
    lib.position.set(5.11, 0, -1.6);
    lib.scale.set(1.06, 1.38, 1.25);
    g.add(lib);
  }
  solid(4.8, 5.4, -2.5, -0.7);
  for (let k = 0; k < 2; k++) {
    g.add(rbox(M(10133674, 0.5, { metalness: 0.3 }), 5.15, 0, 0.6 + k * 0.6, 0.5, 1.1, 0.55, 0.03));
    for (let k_ = 0; k_ < 3; k_++) g.add(box(M(6975608, 0.5), 4.89, 0.25 + k_ * 0.33, 0.6 + k * 0.6, 0.02, 0.04, 0.2));
  }
  (solid(4.85, 5.45, 0.3, 1.5),
    g.add(posé(tapisRond(2, [0xf3e6c8, 0x9a3a44, 0x4f9a48, 0xd8b25a]), 0, 1)));
  for (const [k, W] of [
    [-5, -3.4],
    [5, 3.6],
    [-4.9, 3.65],
  ]) {
    const pl = pottedPalm();
    (pl.position.set(k, 0, W), pl.scale.setScalar(0.8), g.add(pl), solid(k - 0.3, k + 0.3, W - 0.3, W + 0.3));
  }
  const sg = sign('Bienvenue à la mairie !', 2.2);
  dressMairie(g, solid);
  {
    // boîte à idées : une idée d'activité sur l'île, différente chaque jour
    const IDEES = [
      'Idée du jour : planter une rangée de fleurs le long de la rivière.',
      'Idée du jour : organiser un pique-nique près de la fontaine.',
      'Idée du jour : attraper un papillon pour le musée.',
      'Idée du jour : décorer l’entrée de ta maison avec des lanternes.',
      'Idée du jour : pêcher au bout du ponton au coucher du soleil.',
      'Idée du jour : offrir un fruit à un habitant que tu connais peu.',
      'Idée du jour : chercher un fossile près des falaises.',
    ];
    const day = Math.floor(Date.now() / 86400000);
    I.spots.push({ x: -2.6, z: 3.75, r: 0.6, kind: 'look', label: 'Lire la boîte à idées', data: IDEES[day % IDEES.length] });
  }
  return (sg.position.set(0, 3.22, -3.84), g.add(sg), abords(g, 11, 8, { hgt: 3.3, seed: 3 }), I);
}
function tentRoom() { const g = new THREE.Group(); const f = new THREE.Mesh(new THREE.BoxGeometry(7, 0.2, 6), P.M(0x9a7a5a, 0.9)); f.position.y = -0.1; f.receiveShadow = true; g.add(f); const t = new THREE.Mesh(new THREE.ConeGeometry(5, 3.6, 8, 1, true), P.M(0x5ab48a, 0.8, { side: THREE.BackSide })); t.position.y = 1.8; g.add(t); const l = new THREE.PointLight(0xffe0b0, 12, 12, 1.6); l.position.set(0, 2.6, 0); g.add(l); const mat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.6), P.M(0xc8925a, 0.9)); mat.position.set(0, 0.015, 2.7); g.add(mat); return g; }
/** rangée de produits posés sur une étagère (boîtes, bocaux, conserves, sachets) le long de x ou z */
function stock(g, x, y, z, width, alongZ, seed) {
  let m = M(0xf6e2b9),
    metal = M(0xb8874e);
  for (let k = 0; k < Math.floor(width / 0.315); k++) {
    let t = M([0x974936, 0x537150, 0xba7b42, 0x546989, 0x695144][(seed + k) % 5]),
      p = x - width / 2 + 0.16 + k * 0.315,
      y_ = (seed + k) % 3;
    g.add(
      cyl(t, p, y, z, 0.095, y_ === 1 ? 0.238 : 0.173, 0.092),
      cyl(m, p, y + 0.042, z, 0.099, 0.083),
      cyl(metal, p, y + (y_ === 1 ? 0.239 : 0.174), z, 0.101, 0.032),
      sph(t, p, y + 0.084, z + 0.096, 0.033, 0.03, 0.008),
    );
    if (y_ === 1) g.add(cyl(t, p, y + 0.269, z, 0.044, 0.069), cyl(metal, p, y + 0.338, z, 0.051, 0.033));
  }
}
/** gondole de magasin : meuble double face à 3 étagères garnies, avec une affichette en bout */
function gondola(g, I, x, z, len, alongZ, label, seed, sides = 2) {
  const wood = M(13144666, 0.7),
    back = M(16050904, 0.8),
    dep = sides === 2 ? 0.7 : 0.4,
    W = len,
    D0 = dep;
  (g.add(rbox(wood, x, 0, z, W, 0.12, D0, 0.03)), g.add(box(back, x, 0.85, z, len, 1.5, 0.05)));
  for (const yy of [0.12, 0.6, 1.08, 1.56])
    for (const sd of sides === 2 ? [-1, 1] : [1]) {
      const off = sd * (dep / 2 - 0.15) * (sides === 1 ? 0 : 1) + (sides === 1 ? 0.12 : 0);
      (g.add(box(wood, x, yy + 0.02, z + off, len, 0.04, 0.3)),
        yy < 1.5 && stock(g, x, yy + 0.04, z + off, len - 0.1, alongZ, seed + Math.round(yy * 10) + (sd > 0 ? 3 : 0)));
    }
  const sg = sign(label, 0.9);
  (sg.position.set(x, 1.97, z + 0.29), g.add(sg), I.solids.push({ x0: x - W / 2, x1: x + W / 2, z0: z - D0 / 2, z1: z + D0 / 2 }));
}
/** lampe suspendue */
function hangLamp(g, x, z, top, col = 15779984) {
  return;
  (g.add(cyl(M(3816e3, 0.5), x, top - 0.3, z, 0.01, 0.3)),
    g.add(cyl(M(col, 0.6, { emissive: 16767136, emissiveIntensity: 0.5 }), x, top - 0.52, z, 0.26, 0.22, 0.09, 16)));
}

export function shopInterior(daily, seeds) {
  const g = room(24, 16, [16775402, 16180940, 'stripes'], [15128252, 13679772], 3.8),
    I = make('boutique', 'boutique', 24, 16, g),
    solid = (x0, x1, z0, z1) => I.solids.push({ x0: x0, x1: x1, z0: z0, z1: z1 }),
    metal = M(12107980, 0.3, { metalness: 0.6 }),
    woodS = M(11565642, 0.7);
  ((I.npc = reception(g, I, -8, -6.4, 13138500, 16181972, 3)),
    g.add(rbox(M(3816e3, 0.5), -7.1, 0.49, -6.6, 0.45, 0.22, 0.35, 0.04)),
    g.add(rbox(M(9097440, 0.3, { emissive: 4894928, emissiveIntensity: 0.4 }), -7.1, 0.71, -6.68, 0.3, 0.14, 0.04, 0.01)));
  stock(g, -8.8, 0.49, -6.56, 1.12, 0, 5);
  I.spots.push({ x: -8, z: -5.6, r: 1.2, kind: 'staff', label: 'Parler à Bastien' });
  {
    const k = sign('Caisse', 1.2);
    (k.position.set(-8, 2.6, -7.94), g.add(k));
  }
  gondola(g, I, 0, -7.28, 9, false, 'Épicerie', 3, 1);
  {
    const s1 = sign('Chez Bastien & Lison', 3.6);
    (s1.position.set(0, 3.1, -7.94), g.add(s1));
  }
  ((I.npc2 = reception(g, I, 8, -6.4, 8038490, 16181972, 2.6)),
    I.spots.push({ x: 8, z: -5.4, r: 1.1, kind: 'staff2', label: 'Parler à Lison (graines et accessoires)' }),
    g.add(box(M(9067062, 0.7), 9.6, 1.45, -7.9, 3.6, 1.9, 0.06)));
  const SEEDF = [
    ['#f07f72', '#ffe8e0', 'tulipe'],
    ['#ffd060', '#fff6d8', 'tournesol'],
    ['#c8a0f0', '#f4ecff', 'lys'],
    ['#f4a6c0', '#ffeef4', 'rose'],
    ['#6ab0e0', '#e8f6ff', 'jacinthe'],
    ['#ffffff', '#eef6e8', 'cosmos'],
    ['#ffa050', '#fff0e0', 'souci'],
    ['#8ad07a', '#eefae8', 'herbe'],
  ];
  for (let sg = 0; sg < 4; sg++)
    for (let k = 0; k < 8; k++) {
      const [fc, bg, nm] = SEEDF[(sg * 3 + k) % SEEDF.length],
        pk = seedPacket(fc, bg, nm);
      (pk.position.set(8.25 + k * 0.38, 0.75 + sg * 0.44, -7.84), g.add(pk));
    }
  seeds.forEach((r, n) => {
    const it = itemDef(r),
      c = '#' + new THREE.Color(it.color ?? 15761266).getHexString(),
      pk = seedPacket(c, '#fff8ea', it.name.replace(/^Graines? (de |d')?/i, ''));
    (pk.position.set(6.9 + n * 0.42, 0.665, -6.18), (pk.rotation.x = -0.5), g.add(pk)); // posés sur le comptoir, appuyés en arrière
  });
  {
    const id = sign('Graines', 1.4);
    (id.position.set(9.6, 2.65, -7.88), g.add(id));
  }
  {
    (g.add(rbox(woodS, 7.5, 0, 0.5, 0.9, 0.12, 5, 0.03)), g.add(box(M(15660264, 0.8), 7.5, 0.95, 0.5, 0.05, 1.7, 5)));
    for (const yy of [0.14, 0.72, 1.3])
      for (const sd of [-1, 1]) {
        g.add(box(woodS, 7.5 + sd * 0.22, yy, 0.5, 0.42, 0.04, 5));
        for (let k = 0; k < 9; k++) {
          const pz = -1.65 + k * 0.54,
            px = 7.5 + sd * 0.25,
            y = yy + 0.02,
            kind = (k + (yy > 1 ? 2 : yy > 0.5 ? 1 : 0) + (sd > 0 ? 1 : 0)) % 4;
          if (kind === 0) {
            g.add(cyl(M(13137226, 0.8), px, y, pz, 0.12, 0.2, 0.09, 14));
            const b = natureBush(k * 3 + (sd > 0 ? 7 : 0));
            (b.scale.multiplyScalar(0.24), b.position.set(px, y + 0.2, pz), g.add(b));
          } else if (kind === 1) {
            const cn = new THREE.Group();
            cn.add(cyl(M([5939274, 4881112, 15757407][k % 3], 0.5), 0, 0, 0, 0.1, 0.18, 0.08, 12));
            const sp2 = cyl(M([5939274, 4881112, 15757407][k % 3], 0.5), 0.12, 0.12, 0, 0.012, 0.22, 0.02, 6);
            ((sp2.rotation.z = -1), cn.add(sp2));
            const hd = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 14, Math.PI), M(3816e3, 0.5));
            (hd.position.set(-0.02, 0.2, 0), cn.add(hd), cn.position.set(px, y, pz), (cn.rotation.y = sd > 0 ? 0 : Math.PI), g.add(cn));
          } else if (kind === 2) {
            let pot = pottedPalm();
            pot.scale.setScalar(0.52);
            pot.position.set(px, y, pz);
            g.add(pot);
          } else {
            g.add(cyl(M(14205082, 0.8), px, y, pz, 0.1, 0.16, 0.1, 12));
            const f = flowerClump([16747188, 16765498, 16513264, 9065168][k % 4], k * 5 + 1, ['tulipe', 'cosmos', 'rose', 'pensee'][k % 4]);
            (f.scale.multiplyScalar(0.4), f.position.set(px, y + 0.16, pz), g.add(f));
          }
        }
      }
    const sg = sign('Jardin', 1);
    (sg.position.set(7.5, 1.92, 3.072), g.add(cyl(woodS, 7.5, 1.4, 3, 0.026, 0.55)), g.add(sg), solid(7.5 - 0.5, 7.5 + 0.5, 0.5 - 5 / 2, 0.5 + 5 / 2));
  }
  {
    for (let k = 0; k < 3; k++) {
      let z = -10.15 + k * 1.58,
        cl = dressForm(['dress', 'kimono', 'coat'][k], 1.5);   // vitrine : robe à pois, yukata, manteau
      cl.position.set(z, 0.17, -0.82);
      g.add(cl);
    }
    g.add(
      rbox(woodS, -8.56, 0, -0.82, 4.84, 0.165, 1.18, 0.042),
      box(M(0xa6e3ef, 0.16, { transparent: true, opacity: 0.105, depthWrite: false }), -8.56, 1.25, -0.82, 4.74, 2.21, 1.12),
    );
    for (let x of [-10.94, -6.18]) g.add(cyl(metal, x, 0.16, -0.25, 0.026, 2.25));
    g.add(box(woodS, -8.56, 2.38, -0.82, 4.85, 0.093, 1.2));
    solid(-11, -6.12, -1.43, -0.21);
    OUTFITS.filter((rz) => rz.price > 0).forEach((o, n) => {
      const x = -10.6 + (n % 6) * 0.85,
        xx = 3.8 + Math.floor(n / 6) * 1.1,
        man = new THREE.Group();
      man.add(dressForm(o.id));   // le vrai vêtement, pas une veste recolorée
      ((man.position.set(x, 0, xx)),
        g.add(man),
        I.solids.push({ x0: x - 0.2, x1: x + 0.2, z0: xx - 0.2, z1: xx + 0.2 }),
        I.spots.push({ x: x, z: xx + 0.5, r: 0.35, kind: 'outfit', id: o.id, label: `${o.name} — ${o.price} Poufs` }));
    });
    const s2 = new THREE.Group();
    (s2.add(cyl(woodS, 0, 0, 0, 0.25, 0.08, 0.3, 14)), s2.add(cyl(woodS, 0, 0, 0, 0.03, 1.5, 0.03, 6)));
    for (let o = 0; o < 4; o++) {
      const a = (o * Math.PI) / 2,
        arm = cyl(woodS, Math.cos(a) * 0.15, 1.2 + (o % 2) * 0.2, Math.sin(a) * 0.15, 0.015, 0.3, 0.015, 5);
      (arm.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2), s2.add(arm));
      const k = new THREE.Group();
      (k.add(cyl(M([15255664, 15761266, 4879080, 5939274][o], 0.7), 0, 0, 0, 0.14, 0.1, 0.12, 16)),
        k.add(cyl(M([15255664, 15761266, 4879080, 5939274][o], 0.7), 0, 0, 0, 0.24, 0.015, 0.24, 20)),
        k.position.set(Math.cos(a) * 0.3, 1.33 + (o % 2) * 0.2, Math.sin(a) * 0.3),
        s2.add(k));
    }
    (s2.position.set(-5.4, 0, 4.6), g.add(s2), solid(-5.7, -5.1, 4.3, 4.9));
    {
      (g.add(posé(comptoir(2.6, 9067062, 16181972, 0.755, false), -3.6, 2.2, 0)),   // 23/12 : meuble des accessoires mouluré comme les comptoirs
        solid(-3.6 - 1.35, -3.6 + 1.35, 2.2 - 0.5, 2.2 + 0.5));
      const kinds = ['strawhat', 'cap', 'beanie', 'glasses', 'bow', 'flowercrown', 'scarf'],
        z = [15255664, 4879080, 15761266, 3945006, 15223402, 16747188, 5939274];
      kinds.forEach((k, n) => {
        if (!hasModel('ACC_' + k)) return;
        const x = -3.6 - 1.1 + (n % 4) * 0.72,
          x_ = 2.2 + (n < 4 ? -0.2 : 0.25),
          head = new THREE.Group();
        (head.add(cyl(M(6964784, 0.6), 0, 0, 0, 0.12, 0.03, 0.12, 14)),
          head.add(cyl(M(6964784, 0.6), 0, 0, 0, 0.02, 0.18, 0.02, 6)),
          k !== 'scarf' && head.add(sph(M(15918804, 0.7), 0, 0.33, 0, 0.17, 0.15, 0.16)));
        const m = rawModel('ACC_' + k);
        (m.traverse((o) => {
          (o as any).isMesh && /^tint/.test(o.name) && (((o as any).material = (o as any).material.clone()), (o as any).material.color.set(z[n]));
        }),
          m.scale.setScalar(k === 'scarf' ? 0.55 : 0.48),
          m.position.set(0, k === 'scarf' ? 0.12 : k === 'glasses' ? 0.33 : 0.36, k === 'glasses' ? 0.05 : 0),
          head.add(m),
          head.position.set(x, 0.8, x_),
          g.add(head),
          I.spots.push({ x: x, z: 2.2 + 0.9, r: 0.35, kind: 'exhibit', label: 'Accessoires : demande à Lison' }));
      });
      const sa = sign('Accessoires', 1.2);
      (sa.position.set(-3.6, 1.75, 1.74), g.add(cyl(woodS, -3.6, 0.81, 1.68, 0.028, 1)), g.add(sa));
    }
    const ms = sign('Mode', 1);
    (ms.position.set(-8.5, 2.41, -0.162), g.add(ms));
  }
  {
    daily.forEach((id, index) => {
      const od = objDef(id),
        hat = od ? od.make() : furniture(id),
        b = new THREE.Box3().setFromObject(hat),
        sz = b.getSize(new THREE.Vector3()),
        scale = Math.min(1, 1.84 / sz.x, 1.46 / sz.z, 1.86 / sz.y);
      hat.scale.multiplyScalar(scale);
      b.setFromObject(hat);
      const row = Math.floor(index / 3),
        x = [-2.07, 1.3, 4.62][index % 3],
        z = -3.85 + row * 3.64,
        pw = 2.27,
        pd = 1.83;
      g.add(posé(estrade(pw, pd, 11565642, [0xc98a90, 0x7fa892, 0xcfae72][row % 3]), x, z, 0));   // 23/12 : vraie estrade (bois mouluré, feutrine, laiton) au lieu de deux pavés
      const c = b.getCenter(new THREE.Vector3());
      (hat.position.set(x - c.x, 0.25 - b.min.y, z - c.z), g.add(hat));
      const tag = sign(itemDef(id).price + ' P', 0.88);
      tag.position.set(x, 0.176, z + pd / 2 + 0.04);
      ((tag.rotation.x = -0.24),
        g.add(tag),
        solid(x - pw / 2, x + pw / 2, z - pd / 2, z + pd / 2),
        I.spots.push({ x, z: z + pd / 2 + 0.5, r: 0.8, kind: 'buy', id: id, label: `Acheter ${itemDef(id).name} · ${itemDef(id).price} Poufs` }));
    });
    const k = sign('Nouveautés du jour', 2.2);
    (k.position.set(0.6, 3.1, -7.9), (k.visible = false), g.add(k));
  }
  {
    const nv = posé(comptoir(2.4, 0x4f7fa8, 0xf2e6cc, 0.785, false), 7.5, 5.6, 0);   // 23/12 : meuble mouluré peint en bleu
    (g.add(nv), g.add(box(M(14218495, 0.05, { transparent: true, opacity: 0.22, depthWrite: false }), 7.5, 1.37, 5.6, 2.35, 1.04, 0.7)));
    const suit = new THREE.Group();
    suit.add(rbox(M(1976900, 0.4), 0, 0, 0, 0.42, 0.55, 0.16, 0.08));
    for (const cols of [-1, 1])
      (suit.add(rbox(M(1976900, 0.4), cols * 0.27, 0.12, 0, 0.12, 0.42, 0.12, 0.05)),
        suit.add(rbox(M(1976900, 0.4), cols * 0.1, -0.42, 0, 0.16, 0.45, 0.14, 0.05)));
    (suit.add(box(M(3844320, 0.5), 0, 0.2, 0.085, 0.43, 0.06, 0.01)),
      suit.add(box(M(14211288, 0.3, { metalness: 0.6 }), 0, 0.1, 0.085, 0.02, 0.4, 0.01)),
      suit.position.set(7.5 - 0.6, 1.155, 5.6),
      suit.scale.setScalar(0.72),
      g.add(suit));
    for (const [m, c] of [
      [0.2, 15769680],
      [0.8, 5939274],
    ]) {
      const bp = new THREE.Group();
      (bp.add(rbox(M(c, 0.7), 0, 0, 0, 0.34, 0.42, 0.2, 0.08)),
        bp.add(rbox(M(new THREE.Color(c).multiplyScalar(0.75).getHex(), 0.7), 0, 0.26, 0.02, 0.34, 0.16, 0.22, 0.06)),
        bp.add(rbox(M(new THREE.Color(c).multiplyScalar(0.85).getHex(), 0.7), 0, 0.05, 0.11, 0.24, 0.16, 0.06, 0.03)));
      for (const sx of [-0.1, 0.1]) bp.add(box(M(3816e3, 0.6), sx, 0.2, -0.11, 0.04, 0.38, 0.02));
      (bp.position.set(7.5 + m, 0.85, 5.6), g.add(bp));
    }
    (solid(7.5 - 1.2, 7.5 + 1.2, 5.6 - 0.45, 5.6 + 0.45),
      I.spots.push({ x: 7.5, z: 5.6 - 0.9, r: 0.9, kind: 'upgrades', label: 'Articles spéciaux (combinaison, sacs)' }));
    const sg = sign('Plongée et sacs', 1.8);
    (sg.position.set(7.5, 2.52, 5.09), g.add(sg));
    for (let x of [6.8, 8.2]) g.add(cyl(woodS, x, 0.84, 5.06, 0.027, 1.68));
  }
  for (const [hs, z] of [
    [-11.2, -7.2],
    [11.2, 7.2],
    [-3, 7.2],
    [11.2, -2.8],
  ]) {
    const st = pottedPalm();
    (st.position.set(hs, 0, z), st.scale.setScalar(0.8), g.add(st), solid(hs - 0.3, hs + 0.3, z - 0.3, z + 0.3));
  }
  for (const cx of [-8, -3, 2, 7]) for (const z of [-4, 0.5, 5]) hangLamp(g, cx, z, 3.8);
  dressShop(g, solid, 24, 16, 3.8);
  return (g.add(box(M(14206116, 0.9), 0, 0.012, 6.6, 2.4, 0.02, 2.4)), abords(g, 24, 16, { hgt: 3.8, seed: 7 }), I);
}
/** sachet de graines illustré : fond clair, fleur dessinée, nom */
const seedTexC = new Map<string, THREE.Material>();
function seedPacket(fc: string, bg: string, nm: string) {
  const key = fc + bg + nm; let m = seedTexC.get(key);
  if (!m) { const cv = document.createElement('canvas'); cv.width = 96; cv.height = 128; const c = cv.getContext('2d')!; c.fillStyle = bg; c.fillRect(0, 0, 96, 128); c.fillStyle = '#7ab85a'; c.fillRect(0, 96, 96, 32);
    c.strokeStyle = '#4a8a3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(48, 96); c.lineTo(48, 52); c.stroke(); c.fillStyle = '#5aa04a'; c.beginPath(); c.ellipse(36, 78, 11, 5, -0.6, 0, 7); c.fill(); c.beginPath(); c.ellipse(60, 70, 11, 5, 0.6, 0, 7); c.fill();
    c.fillStyle = fc; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; c.beginPath(); c.ellipse(48 + Math.cos(a) * 12, 42 + Math.sin(a) * 12, 9, 6, a, 0, 7); c.fill(); }
    c.fillStyle = '#f6c030'; c.beginPath(); c.arc(48, 42, 7, 0, 7); c.fill(); c.strokeStyle = '#6a4a2a'; c.lineWidth = 3; c.strokeRect(2, 2, 92, 124);
    c.fillStyle = '#ffffff'; c.font = 'bold 13px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText(nm.slice(0, 11), 48, 118);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }); seedTexC.set(key, m); }
  const o = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.02), m); return o;
}
/** vêtement sur cintre : t-shirt, pull, robe ou chemise découpés dans une vraie silhouette, motif éventuel */
function garment(seed: number, col?: number) {
  const g = new THREE.Group(); const kinds = ['tee', 'robe', 'pull', 'chemise']; const kind = kinds[seed % 4]; const c = col ?? [0xf07f72, 0x78bef0, 0xffd060, 0x8ad08a, 0xc8a0f0, 0xf4a6c0, 0xffffff, 0x3a4a6a][(seed * 3) % 8];
  const S = new THREE.Shape();
  if (kind === 'robe') { S.moveTo(-0.07, 0); S.lineTo(-0.1, -0.03); S.lineTo(-0.09, -0.18); S.quadraticCurveTo(-0.2, -0.45, -0.24, -0.62); S.lineTo(0.24, -0.62); S.quadraticCurveTo(0.2, -0.45, 0.09, -0.18); S.lineTo(0.1, -0.03); S.lineTo(0.07, 0); S.quadraticCurveTo(0, -0.04, -0.07, 0); }
  else { const L = kind === 'pull' ? 0.46 : 0.42, sl = kind === 'tee' ? 0.12 : 0.3; S.moveTo(-0.06, 0); S.lineTo(-0.15, -0.02); S.lineTo(-0.15 - sl * 0.7, -0.03 - sl * 0.55); S.lineTo(-0.15 - sl * 0.7 + 0.08, -0.08 - sl * 0.6); S.lineTo(-0.15, -0.12); S.lineTo(-0.15, -L); S.lineTo(0.15, -L); S.lineTo(0.15, -0.12); S.lineTo(0.15 + sl * 0.7 - 0.08, -0.08 - sl * 0.6); S.lineTo(0.15 + sl * 0.7, -0.03 - sl * 0.55); S.lineTo(0.15, -0.02); S.lineTo(0.06, 0); S.quadraticCurveTo(0, -0.05, -0.06, 0); }
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d')!; x.fillStyle = '#' + new THREE.Color(c).getHexString(); x.fillRect(0, 0, 64, 64);
  const pat: number = seed % 5; x.fillStyle = 'rgba(255,255,255,0.75)'; if (pat === 1) { for (let k = 0; k < 8; k++) x.fillRect(0, k * 8, 64, 3); } else if (pat === 2) { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) { x.beginPath(); x.arc(i * 8 + 4, j * 8 + 4, 1.8, 0, 7); x.fill(); } } else if (pat === 3) { x.fillStyle = 'rgba(0,0,0,0.15)'; for (let k = 0; k < 4; k++) { x.fillRect(k * 16, 0, 6, 64); x.fillRect(0, k * 16, 64, 6); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
  const geo = new THREE.ExtrudeGeometry(S, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 8 }); geo.translate(0, 0, -0.015);
  const cl = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 })); cl.position.y = -0.04; cl.castShadow = true; g.add(cl);
  if (kind === 'chemise') { g.add(P.box(P.M(0xffffff, 0.6), 0, -0.25, 0.028, 0.012, 0.36, 0.005)); for (let k = 0; k < 4; k++) g.add(P.sph(P.M(0xffffff, 0.4), 0, -0.12 - k * 0.08, 0.034, 0.008)); }
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 5, 10, Math.PI * 1.3), P.M(0xb8c0cc, 0.3, { metalness: 0.6 })); hook.position.y = 0.03; g.add(hook);
  const bar = P.cyl(P.M(0x9a7a5a, 0.6), 0, -0.03, 0, 0.008, 0.3, 0.008, 6); bar.rotation.z = Math.PI / 2; bar.position.set(0, -0.03, 0); g.add(bar);
  return g;
}
/** sol de terrarium peint : terre, gravillons, brindilles et taches de mousse (image, donc pas de veinage de bois) */
let _solT: THREE.MeshStandardMaterial | null = null;
function solTerrarium() {
  if (_solT) return _solT; const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d')!; let sd = 5; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  x.fillStyle = '#5a3e28'; x.fillRect(0, 0, N, N);
  for (let k = 0; k < 900; k++) { x.fillStyle = `rgba(${R() < 0.5 ? '40,26,16' : '120,90,60'},${0.15 + R() * 0.3})`; x.beginPath(); x.arc(R() * N, R() * N, 2 + R() * 7, 0, 7); x.fill(); }
  for (let k = 0; k < 260; k++) { const g = 140 + R() * 60; x.fillStyle = `rgb(${g},${g - 8},${g - 20})`; x.beginPath(); x.ellipse(R() * N, R() * N, 1.5 + R() * 3, 1 + R() * 2.5, R() * 3, 0, 7); x.fill(); }
  for (let k = 0; k < 18; k++) { x.fillStyle = `rgba(${90 + R() * 30},${130 + R() * 30},60,0.55)`; const cx = R() * N, cy = R() * N; for (let q = 0; q < 14; q++) { x.beginPath(); x.arc(cx + (R() - 0.5) * 40, cy + (R() - 0.5) * 30, 4 + R() * 6, 0, 7); x.fill(); } }
  x.strokeStyle = 'rgba(150,110,70,0.8)'; for (let k = 0; k < 40; k++) { x.lineWidth = 1 + R() * 2; const a = R() * N, b = R() * N, t = R() * 6; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(t) * 30, b + Math.sin(t) * 30); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); t.anisotropy = 8;
  return (_solT = new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
}
/** MUSÉE : rez-de-chaussée (grand hall + aile Aquarium à gauche + aile Insectes à droite) et 1er étage (galerie des fossiles) */
export function museumInterior(museum) {
  const g = new THREE.Group(),
    D0 = 14,
    UP = 84,
    AV = -60,
    HT = 5,
    VW_IN = 12,
    I = make('musee', 'musee', 2 * (UP + 30), D0, g);
  I.camFull = true;
  const block = (x0, x1, z0, z1) => I.solids.push({ x0: x0, x1: x1, z0: z0, z1: z1 }),
    wood = M(6964784, 0.6),
    woodL = M(9068094, 0.6),
    gold = M(14201434, 0.3, { metalness: 0.6 }),
    cream = M(16051420, 0.7),
    marbleW = M(15525076, 0.5),
    hall = room(14, D0, [16183266, 15458508, 'stripes'], [15656662, 14076596], HT);
  g.add(hall);
  const aqua = room(28, D0, [1985126, 2381690, 'plain'], [2901590, 2374730], HT, false);
  ((aqua.position.x = -21), g.add(aqua));
  const ins = room(21, D0, [15659744, 14673608, 'dots'], [13351060, 12035198], HT, false);
  ((ins.position.x = 17.5), g.add(ins));
  const noSide = (r, which) => {
    for (const c of [...r.children]) {
      const m = c,
        gp = m.geometry?.parameters;
      gp && gp.width === 0.2 && Math.abs(gp.height - HT) < 0.01 && which.includes(Math.sign(m.position.x)) && r.remove(m);
    }
  };
  (noSide(hall, [-1, 1]), noSide(aqua, [-1, 1]), noSide(ins, [-1, 1]), block(-47, -35, -8, 8), block(28, UP - 48, -8, 8), block(UP + 28, UP + 31, -8, 8));
  // 23/12 (7.3) : les cloisons du hall étaient des aplats bleu-vert : soubassement à panneaux, grands cadres moulurés, cimaise
  const cloison = (x: number, z0: number, z1: number) => {
    const L = z1 - z0, n = Math.max(1, Math.round(L / 1.8)), pl = L / n, cr = M(0xe9dcc0, 0.55), fd = M(0x3e5c63, 0.7), bas = M(0x36525a, 0.7);
    for (const f of [-1, 1]) {
      const fx = x + f * 0.155;
      for (let k = 0; k < n; k++) { const zc = z0 + (k + 0.5) * pl;
        g.add(box(cr, fx, 0.62, zc, 0.02, 0.86, pl - 0.16), box(bas, fx + f * 0.008, 0.62, zc, 0.02, 0.7, pl - 0.3));
        g.add(box(cr, fx, 2.55, zc, 0.02, 2.4, pl - 0.24), box(fd, fx + f * 0.008, 2.55, zc, 0.02, 2.24, pl - 0.4)); }
      g.add(box(cr, fx + f * 0.01, 1.17, (z0 + z1) / 2, 0.05, 0.07, L), box(cr, fx + f * 0.01, 3.95, (z0 + z1) / 2, 0.05, 0.1, L), box(M(0x2a3e44, 0.7), fx + f * 0.01, 0.08, (z0 + z1) / 2, 0.04, 0.16, L));
    }
  };
  for (const sx of [-1, 1]) {
    const x = sx * 7;
    for (const [z0, z1] of [
      [-7, -1.6],
      [1.6, 7],
    ])
      (g.add(box(M(0x45646b), x, HT / 2, (z0 + z1) / 2, 0.3, HT, z1 - z0)), block(x - 0.2, x + 0.2, z0, z1), cloison(x, z0, z1));
    for (const z of [-1.6, 1.6])
      (g.add(cyl(marbleW, x, 0, z, 0.16, 3, 0.14, 16)), g.add(box(woodL, x, 2.98, z, 0.42, 0.12, 0.42)), g.add(box(woodL, x, 0.06, z, 0.42, 0.12, 0.42)));
    const sg = sign(sx < 0 ? '← Aquarium' : 'Insectes →', 2.2);
    (sg.position.set(x - sx * 0.17, 3.75, 0), (sg.rotation.y = (-sx * Math.PI) / 2), g.add(sg));
  }
  (g.add(box(M(0xc3b89e), 0, 0.28, -6.91, 13.97, 0.56, 0.11)));
  const N = 10,
    rise = 0.21,
    run = 0.34,
    z0s = -2.7,
    wS = 3.2;
  // 22/12 : marches d'escalier d'honneur : nez arrondi qui déborde, contremarche plus sombre à panneau,
  // tapis à motif qui descend sur la contremarche, tringle de laiton à chaque pied de marche
  const runT = cheminMarche([0xa8343e, 0x6e1f2a, 0xe0b45a, 0xf2d79a]), runR = M(0x8e2a35, 0.95), riserM = M(0xd9cfbd, 0.5), riserP = M(0xc9bda6, 0.55), laiton = M(0xd8aa48, 0.3, { metalness: 0.45 });
  for (let k = 0; k < N; k++) {
    const z = z0s - k * run, yT = (k + 1) * rise;
    g.add(rbox(marbleW, 0, 0, z - run / 2, wS, yT, run, 0.02));
    const nose = cyl(marbleW, 0, yT - 0.035, z + 0.01, 0.035, wS + 0.04, 0.035, 12); nose.rotation.z = Math.PI / 2; nose.position.set(0, yT - 0.035, z + 0.01); g.add(nose);
    g.add(box(riserM, 0, yT - rise / 2 - 0.02, z + 0.004, wS - 0.02, rise - 0.07, 0.01));
    for (const sx of [-1, 1]) g.add(box(riserP, sx * (wS / 2 - 0.36), yT - rise / 2 - 0.02, z + 0.011, 0.5, rise - 0.12, 0.006));
    g.add(box(runT, 0, yT + 0.008, z - run / 2 + 0.03, 1.8, 0.016, run - 0.02));
    g.add(box(runR, 0, yT - rise / 2 + 0.01, z + 0.05, 1.8, rise - 0.02, 0.012));
    const nr = cyl(runR, 0, yT - 0.02, z + 0.045, 0.045, 1.8, 0.045, 10); nr.rotation.z = Math.PI / 2; nr.position.set(0, yT - 0.02, z + 0.045); g.add(nr);
    const rod = cyl(laiton, 0, yT - rise + 0.03, z + 0.075, 0.013, 1.96, 0.013, 8); rod.rotation.z = Math.PI / 2; rod.position.set(0, yT - rise + 0.03, z + 0.075); g.add(rod);
    for (const sx of [-1, 1]) g.add(sph(laiton, sx * 0.99, yT - rise + 0.03, z + 0.075, 0.024), box(laiton, sx * 0.97, yT - rise + 0.03, z + 0.04, 0.02, 0.03, 0.06));
  }
  const zTop = z0s - N * run,
    yTop = N * rise;
  (g.add(rbox(marbleW, 0, 0, (zTop - 6.9) / 2, wS + 0.6, yTop, Math.abs(-6.9 - zTop), 0.02)),
    g.add(posé(grandTapis(1.8, Math.abs(-6.9 - zTop) - 0.05, [0xa8343e, 0x6e1f2a, 0xe0b45a, 0xf2d79a], 'chemin'), 0, (zTop - 6.9) / 2, yTop + 0.002)));
  const L = Math.hypot(N * run, yTop),
    ang = Math.atan2(yTop, N * run),
    stoneB = M(15525076, 0.55),
    stoneD = M(14208698, 0.6);
  for (const sx of [-1, 1]) {
    const x = sx * (wS / 2 + 0.12),
      strg = box(stoneD, x, yTop / 2 - 0.05, z0s - (N * run) / 2, 0.24, 0.55, L + 0.1);
    ((strg.rotation.x = ang), g.add(strg));
    const rail = box(stoneB, x, yTop / 2 + 0.98, z0s - (N * run) / 2, 0.26, 0.14, L + 0.2);
    ((rail.rotation.x = ang), g.add(rail));
    const rail2 = box(stoneD, x, yTop / 2 + 0.9, z0s - (N * run) / 2, 0.2, 0.05, L + 0.2);
    ((rail2.rotation.x = ang), g.add(rail2));
    for (let k = 0; k < N * 2; k++) {
      const z = z0s - ((k + 0.5) * run) / 2,
        y0 = Math.min(yTop, (Math.floor(k / 2) + 1) * rise);
      (g.add(cyl(stoneB, x, y0, z, 0.045, 0.1, 0.045, 10)),
        g.add(sph(stoneB, x, y0 + 0.3, z, 0.075, 0.2, 0.075)),
        g.add(cyl(stoneB, x, y0 + 0.1, z, 0.035, 0.6, 0.035, 10)));
    }
    for (const [z, y] of [
      [z0s + 0.2, 0],
      [zTop - 0.05, yTop],
    ])
      (g.add(rbox(stoneD, x, y, z, 0.42, 1.2, 0.42, 0.03)),
        g.add(rbox(stoneB, x, y + 1.2, z, 0.5, 0.1, 0.5, 0.03)),
        g.add(sph(stoneB, x, y + 1.42, z, 0.15)),
        g.add(rbox(stoneB, x, y, z, 0.5, 0.12, 0.5, 0.03)));
  }
  const dz = -6.86;
  (g.add(box(woodL, 0, yTop + 1.2, dz, 2.3, 2.4, 0.12)),
    g.add(box(wood, -0.53, yTop + 1.12, dz + 0.07, 0.98, 2.16, 0.06)),
    g.add(box(wood, 0.53, yTop + 1.12, dz + 0.07, 0.98, 2.16, 0.06)));
  for (const sx of [-1, 1]) {
    for (const yy of [0.62, 1.55]) g.add(box(woodL, sx * 0.53, yTop + yy, dz + 0.11, 0.7, 0.7, 0.03));
    (g.add(sph(gold, sx * 0.1, yTop + 1.1, dz + 0.13, 0.05)), g.add(box(cream, sx * 1.25, yTop + 1.25, dz + 0.04, 0.22, 2.5, 0.16)));
  }
  g.add(box(cream, 0, yTop + 2.55, dz + 0.05, 2.9, 0.26, 0.2));
  const up1 = sign('Galerie des fossiles', 2.2);
  (up1.position.set(0, yTop + 2.95, dz + 0.12),
    g.add(up1),
    block(-wS / 2 - 0.2, wS / 2 + 0.2, -7, z0s - 0.05),
    I.spots.push({
      x: 0,
      z: z0s + 0.35,
      r: 0.8,
      kind: 'stairs',
      label: 'Monter au 1er étage — Galerie des fossiles',
      data: { x: UP - 46.15, z: 0, txt: '1er étage — Galerie des fossiles', climb: { x: 0, y: yTop, z: zTop - 0.25 }, from: { x: 0, z: z0s + 0.15 } },
    }),
    (I.npc = reception(g, I, -4, -2.2, 8016438, 15983556, 2.6)),
    I.spots.push({ x: -4, z: -1.1, r: 1.1, kind: 'staff', label: 'Parler au Prof. Mottie' }),
    g.add(posé(grandTapis(2.2, 9, [0xa8343e, 0x6e1f2a, 0xe0b45a, 0xf2d79a], 'chemin'), 0, 2.3)));
  const mam = hasModel('SKEL_mammouth') ? wrapM('SKEL_mammouth') : mammoth();
  (mam.position.set(4.44, 0.3, -4.62),
    (mam.rotation.y = Math.PI),
    mam.scale.setScalar(hasModel('SKEL_mammouth') ? 0.58 : 0.62),
    g.add(mam),
    g.add(rbox(M(4861470, 0.5), 4.44, 0, -4.62, 4.38, 0.3, 1.85, 0.04)),
    block(2.25, 6.63, -5.55, -3.69),
    I.spots.push({ x: 4, z: -3, r: 0.8, kind: 'exhibit', label: 'Squelette de mammouth laineux (collection du musée)' }));
  for (const [x, z] of [
    [-6, -6.1],
    [-6, 5.6],
    [6, 5.6],
  ]) {
    const pl = pottedPalm();
    (pl.position.set(x, 0, z), g.add(pl), block(x - 0.35, x + 0.35, z - 0.35, z + 0.35));
  }
  dressMuseumHall(g, block);
  for (const x of [-3.5, 3.5]) {
    const l = new THREE.PointLight(16773336, 8, 12, 1.6);
    (l.position.set(x, 4.2, 1), g.add(l));
  }
  const fishOk = FISH.filter((f) => museum[f.id]),
    tank = (cx, cz, lx, lz, title, list) => {
      let l = M(0x102541),
        h = M(0x183853);
      g.add(rbox(l, cx, 0, cz, lx + 0.3, 0.55, lz + 0.3, 0.04));
      panneauxSocle(g, cx, cz, lx + 0.3, lz + 0.3, 0, 0.55, 0x183a5e, 0x0c1e36);   // 23/12 : socle à panneaux et filet doré (était un bloc bleu nuit uni)
      for (const [ox, oz, wx, wz] of [
        [0, -lz / 2, lx + 0.3, 0.15],
        [0, lz / 2, lx + 0.3, 0.15],
        [-lx / 2, 0, 0.15, lz + 0.3],
        [lx / 2, 0, 0.15, lz + 0.3],
      ])
        g.add(box(h, cx + ox, 0.55 + 2.4 + 0.06, cz + oz, ox ? wx : wx - 0.31, 0.12, wz));
      for (let offset of [0]) {
        let lamp = new THREE.PointLight(title === 'Océan' ? 0x57b9ff : 0x84fadc, 1.9, 3.8, 1.45);
        lamp.position.set(cx + lx * offset, 2.78, cz + 0.15);
        g.add(lamp);
      }
      const deep = new THREE.Mesh(
        new THREE.BoxGeometry(lx, 2.4, lz),
        new THREE.MeshStandardMaterial({ color: 0x3179bf, transparent: true, opacity: 0.14, roughness: 0.05, depthWrite: false }),
      );
      (deep.position.set(cx, 0.55 + 2.4 / 2, cz), (deep.renderOrder = 2), g.add(deep));
      const back = canvasPlane(lx > lz ? lx : lz, 2.4, 1536, (x, W2, H2) => {
        const gr = x.createLinearGradient(0, 0, 0, H2);
        (gr.addColorStop(0, title === 'Océan' ? '#112f72' : '#42c6bb'),
          gr.addColorStop(0.53, title === 'Océan' ? '#143785' : '#166b84'),
          gr.addColorStop(1, '#081e46'),
          (x.fillStyle = gr),
          x.fillRect(0, 0, W2, H2),
          undefined);
        for (let k = 0; k < 23; k++) {
          let x_ = (W2 * k) / 23,
            grad = x.createLinearGradient(x_, 0, x_ + 40, H2);
          grad.addColorStop(0, '#a4faff50');
          grad.addColorStop(1, '#57cbff00');
          x.save();
          x.filter = 'blur(9px)';
          x.fillStyle = grad;
          x.beginPath();
          x.moveTo(x_, 0);
          x.lineTo(x_ + 10 + (k % 4) * 6, 0);
          x.lineTo(x_ + 87, H2);
          x.lineTo(x_ + 39, H2);
          x.fill();
          x.restore();
        }
        for (let j = 0; j < 1200; j++) {
          let x_ = W2 * ((j * 0.618033) % 1),
            y = H2 * ((j * 0.883) % 1);
          x.fillStyle = j % 3 ? '#acf6ff33' : '#59d6ff66';
          x.fillRect(x_, y, 1 + (j % 3), 1);
        }
        for (let j = 0; j < 7; j++) {
          let x_ = (W2 * (j + 0.5)) / 7;
          x.strokeStyle = '#59d3ff33';
          x.lineWidth = 4;
          x.beginPath();
          x.arc(x_, H2 * 0.164, H2 * 0.102, 0, Math.PI * 2);
          x.stroke();
        }
      });
      (lx > lz
        ? back.position.set(cx, 0.55 + 2.4 / 2, cz - lz / 2 + 0.02)
        : (back.position.set(cx - lx / 2 + 0.02, 0.55 + 2.4 / 2, cz), (back.rotation.y = Math.PI / 2)),
        title === 'Océan' && g.add(back),
        g.add(box(M(title === 'Océan' ? 0xd4c699 : 0x9f8969, 0.95), cx, 0.565, cz, lx - 0.06, 0.065, lz - 0.06)));
      reef26(g, cx, cz, lx, title === 'Océan');
      const pl = sign(title, 1.8);
      (lx > lz ? pl.position.set(cx, 0.55 - 0.22, cz + lz / 2 + 0.17) : (pl.position.set(cx + lx / 2 + 0.17, 0.55 - 0.22, cz), (pl.rotation.y = Math.PI / 2)),
        g.add(pl),
        block(cx - lx / 2 - 0.2, cx + lx / 2 + 0.2, cz - lz / 2 - 0.2, cz + lz / 2 + 0.2),
        list.forEach((k, t) => {
          const px = (k.size ?? 1) <= 1,
            pz = 1,
            k_ = Math.min(k.size ?? 1, 2.4) * (px ? 0.85 : 1),
            ph = t * 1.7 + Math.random(),
            sp = 0.25 + Math.random() * 0.2,
            yy = 1.28 + ((t * 0.618) % 1) * 1.12,
            dir = t % 2 ? 1 : -1;
          for (let q = 0; q < pz; q++) {
            const m = fishMesh({ ...k.look, id: k.id }, k_);
            m.rotation.y = dir * 1.35;
            m.scale.multiplyScalar(k.look.shape === 'fish' ? 0.82 : 0.61);
            (m.position.set(cx + (lx - 1.42) * ((t + 0.5) / list.length - 0.5) + 0.22 * (q - 1), yy, cz + (lz / 2 - 0.41) * Math.cos(t * 5)),
              (m.name = 'swim2'),
              (m.userData = { cx: cx, cz: cz, rx: lx / 2 - 0.69, rz: lz / 2 - 0.57, y: yy + q * 0.12, ph: ph - q * 0.09, sp: sp * dir, off: q * 0.14 }),
              g.add(m));
          }
          const t_ = (t + 0.5) / Math.max(1, list.length);
          I.spots.push(
            lx > lz
              ? { x: cx - lx / 2 + t_ * lx, z: cz + lz / 2 + 0.7, r: 0.5, kind: 'exhibit', label: `${k.name} — don de ${museum[k.id]}` }
              : { x: cx + lx / 2 + 0.7, z: cz - lz / 2 + t_ * lz, r: 0.5, kind: 'exhibit', label: `${k.name} — don de ${museum[k.id]}` },
          );
        }));
    },
    sea = fishOk.filter((f) => f.where === 'mer' && (f.size ?? 1) < 3),
    fresh = fishOk.filter((f) => f.where !== 'mer'),
    bigF = fishOk.filter((f) => f.where === 'mer' && (f.size ?? 1) >= 3);
  (tank(-17.96, -5.46, 6.78, 2.38, 'Océan', sea), tank(-10.96, -5.46, 5.92, 2.38, 'Eau douce', fresh), tunnel20(g, block, I, bigF));
  for (const z of [4.6]) {
    const bn = new THREE.Group();
    bn.add(rbox(M(0x376b74), 0, 0.37, 0, 2.46, 0.13, 0.51, 0.055));
    for (let side of [-1, 1]) bn.add(box(M(0xb7c9c4), side * 0.89, 0.19, 0, 0.135, 0.38, 0.43));
    bn.position.set(-13.2, 0, z);
    bn.userData.furn = { id: 'banc' };
    (I.benches ??= []).push(bn);
    (g.add(bn), block(-14.5, -11.9, z - 0.25, z + 0.25));
  }
  const lA = new THREE.PointLight(10148095, 10, 14, 1.6);
  (lA.position.set(-14, 3.6, 0), g.add(lA));
  const bugsOk = BUGS.filter((b) => museum[b.id]),
    flyers = bugsOk.filter((b) => b.where === 'air' || b.look.shape === 'butterfly'),
    walkers = bugsOk.filter((b) => !flyers.includes(b)),
    glassT = M(15268095, 0.03, { transparent: true, opacity: 0.16, depthWrite: false }),
    frameT = M(3811872, 0.5),
    tanks = [
      [10.2, -4.55, 4, 2],
      [15.05, -4.55, 4, 2],
      [19.9, -4.55, 4, 2],
      [24.75, -4.55, 4, 2],
      [12.625, 4.21, 4, 2],
      [17.475, 4.21, 4, 2],
      [22.325, 4.21, 4, 2],
    ];
  (tanks.forEach(([x, z, w, d], ti) => {
    panneauxSocle(g, x, z, w + 0.2, d + 0.2, 0, 0.6, 0x7a5636, 0x4e3420, false);   // 23/12 : meuble à panneaux
    (g.add(rbox(M(6964784, 0.6), x, 0, z, w + 0.2, 0.6, d + 0.2, 0.05)),
      g.add(box(M(9068094, 0.6), x, 0.633, z, w + 0.26, 0.052, d + 0.26)),
      g.add(box(solTerrarium(), x, 0.735, z, w - 0.07, 0.16, d - 0.07)));
    // 23/12 : habitat plus riche (le sol était un aplat brun) : cailloux, coussins de mousse, écorce, feuilles mortes
    for (let k = 0; k < 4; k++) { const px = x - w / 2 + 0.5 + ((k * 0.37 + ti * 0.21) % 1) * (w - 1), pz = z + ((k % 2 ? 1 : -1) * (d / 2 - 0.35)) * 0.8; g.add(sph(M([0x9a958c, 0xb8b0a2, 0x7f7a72][k % 3], 0.9), px, 0.82, pz, 0.09 + (k % 2) * 0.05, 0.05, 0.07 + (k % 3) * 0.02)); }
    for (let k = 0; k < 3; k++) { const px = x - w / 2 + 0.7 + k * (w - 1.4) / 2, pz = z + (k === 1 ? -d / 2 + 0.4 : d / 2 - 0.45); g.add(sph(M([0x5f8a3a, 0x7a9a40, 0x4f7a3a][k], 0.98), px, 0.815, pz, 0.24, 0.06, 0.17)); }
    const ec = cyl(M(0x6a4a30, 0.95), 0, 0, 0, 0.11, 0.55, 0.11, 10, ); ec.rotation.set(0, 0.5 + ti, Math.PI / 2); ec.scale.set(1, 1, 0.45); ec.position.set(x + w / 4, 0.83, z + d / 5); g.add(ec);
    for (let k = 0; k < 10; k++) { const lf = new THREE.Mesh(new THREE.CircleGeometry(0.045, 7), M([0xb0743a, 0xc8923e, 0x8a5a2a, 0xa8682e][k % 4], 0.95)); lf.scale.set(1, 1.7, 1); lf.rotation.set(-Math.PI / 2, 0, k * 1.9); lf.position.set(x - w / 2 + 0.25 + ((k * 0.618 + ti * 0.3) % 1) * (w - 0.5), 0.817, z - d / 2 + 0.2 + ((k * 0.382 + ti * 0.17) % 1) * (d - 0.4)); g.add(lf); }
    for (let k = 0; k < 5; k++) {
      const px = x - w / 2 + 0.3 + (k * (w - 0.6)) / 4,
        pz = z - d / 2 + 0.25 + (((k * 7 + ti) % 3) * (d - 0.5)) / 2,
        f = natureBush(ti * 11 + k);
      (f.scale.multiplyScalar(0.28 + (k % 2) * 0.08), f.position.set(px, 0.6 + 0.16, pz), g.add(f));
    }
    for (let k = 0; k < 4; k++) {
      const px = x - w / 2 + 0.4 + (k * (w - 0.8)) / 3,
        pz = z - d / 2 + 0.25 + (k % 2) * (d - 0.5);
      g.add(cyl(M(5147198, 0.8), px, 0.6 + 0.16, pz, 0.015, 0.5 + (k % 2) * 0.25));
      const b = flowerClump([16513264, 16765498, 16747188, 9065168][(k + ti) % 4], ti * 5 + k, ['cosmos', 'anemone', 'pensee', 'rose'][(k + ti) % 4]);
      (b.scale.multiplyScalar(0.6), b.position.set(px, 0.6 + 0.16, pz), g.add(b));
    }
    const br = cyl(M(8016438, 0.8), 0, 0, 0, 0.053, w * 0.62, 0.034, 8);
    ((br.rotation.z = Math.PI / 2 - 0.125), br.position.set(x, 1.01, z - 0.17), g.add(br), g.add(box(glassT, x, 1.275, z, w - 0.026, 1.15, d - 0.026)));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(frameT, x + (sx * w) / 2, 1.26, z + (sz * d) / 2, 0.055, 1.19, 0.055));
    for (const yy of [0.692, 1.867])
      (g.add(box(frameT, x, yy, z - d / 2, w - 0.06, 0.035, 0.035)), // même épaisseur que les autres barres : la vitre du fond n'est plus collée à la barre (scintillement)
        g.add(box(frameT, x, yy, z + d / 2, w - 0.06, 0.035, 0.035)),
        g.add(box(frameT, x - w / 2, yy, z, 0.035, 0.035, d - 0.06)),
        g.add(box(frameT, x + w / 2, yy, z, 0.035, 0.035, d - 0.06)));
    block(x - w / 2 - 0.15, x + w / 2 + 0.15, z - d / 2 - 0.15, z + d / 2 + 0.15);
  }),
    [...walkers]
      .sort((p, q) => (p.id < q.id ? -1 : 1))
      .map((b, n) => ({ b: b, h: (n * 2654435761) % 997 }))
      .sort((p, q) => p.h - q.h)
      .map((x) => x.b)
      .forEach((b, n, all) => {
        const [x, z, w, d] = tanks[n % tanks.length],
          k = Math.floor(n / tanks.length),
          a = x - w / 2 + 0.35 + ((k % 5) * (w - 0.7)) / 4,
          c = z - d / 2 + 0.3 + (Math.floor(k / 5) % 2) * (d - 0.6),
          m = bugMesh(b.look);
        (m.scale.multiplyScalar(2.2),
          m.position.set(a, 0.839, c),
          (m.rotation.y = Math.random() * 6),
          (m.name = 'crawl'),
          (m.userData = { x0: x, z0: z, w: w - 0.6, d: d - 0.45, sp: 0.06 + Math.random() * 0.08, ph: Math.random() * 6 }),
          g.add(m),
          // Étiquette côté allée (z ≈ 0) et une place différente par insecte dans le terrarium :
          // avant, les terrariums de devant avaient leurs étiquettes derrière la vitre, et deux insectes partageaient la même place.
          (() => {
            const per = Math.ceil(all.length / tanks.length),
              sx = x - w / 2 + ((k + 0.5) * w) / per;
            I.spots.push({ x: sx, z: z < 0 ? z + d / 2 + 0.55 : z - d / 2 - 0.55, r: Math.min(0.35, w / per / 2), kind: 'exhibit', label: `${b.name} — don de ${museum[b.id]}` });
          })());
      }),
    g.add(box(M(0x507765), 27.94, 2.5, 0, 0.11, 5, 14), box(woodL, 27.85, 1.3, 0, 0.14, 2.6, 2.3)),
    g.add(box(M(13627135, 0.05, { transparent: true, opacity: 0.45 }), 27.78, 1.22, 0, 0.04, 2.3, 1.9)));
  for (const z of [-0.95, 0, 0.95]) g.add(box(woodL, 27.75, 1.22, z, 0.05, 2.3, 0.06));
  const sgv = sign('Jardin aux papillons', 2.4);
  (sgv.position.set(27.75, 2.95, 0), (sgv.rotation.y = -Math.PI / 2), g.add(sgv));
  let guide = sign('Jardin  →', 2.05);
  guide.position.set(26.65, 2.62, -1.62);
  g.add(guide);
  for (let x of [24, 25, 26, 27])
    for (let sign of [-1, 1]) {
      let arrow = box(M(0x397863), x, 0.027, sign * 0.15, 0.373, 0.027, 0.088);
      arrow.rotation.y = sign * 0.83;
      g.add(arrow);
    }
  (g.add(box(M(0x456953), 27.94, 1.26, 0, 0.09, 2.52, 2.1)),
    g.add(box(M(0xdac095), 27.85, 2.53, 0, 0.23, 0.09, 2.4)),
    I.spots.push({
      x: 26.95,
      z: 0,
      r: 0.95,
      manual22: true,
      kind: 'stairs',
      label: 'Entrer dans le jardin aux papillons',
      data: { x: AV - VW_IN + 3.2, z: 0, txt: 'Jardin aux papillons' },
    }));
  for (const [x, z] of [
    [8.2, 5.2],
    [19.8, 5.4],
  ]) {
    const pl = pottedPalm();
    (pl.position.set(x, 0, z), g.add(pl), block(x - 0.35, x + 0.35, z - 0.35, z + 0.35));
  }
  const startGarden = g.children.length;
  {
    const grass = new THREE.Mesh(new THREE.BoxGeometry(58, 0.2, 58), M(8176746, 0.95));
    (grass.position.set(AV, -0.1, 0), (grass.receiveShadow = true), g.add(grass));
    const sky = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.MeshBasicMaterial({ color: 10475765, side: THREE.BackSide }));
    (sky.position.set(AV, 0, 0), g.add(sky));
    const stone = M(15129798, 0.75),
      stoneD = M(13616042, 0.8),
      water = M(8177896, 0.08, { transparent: true, opacity: 0.85 });
    for (let a = 0; a < 4; a++) {
      let angle = (a * Math.PI) / 2;
      for (let k = 0; k < 11; k++) {
        let d = 2.77 + k * 0.69,
          side = 0.6 * Math.sin(k * 0.5) * Math.min(1, k * 0.3),
          x = AV + Math.cos(angle) * d + Math.sin(angle) * side,
          z = Math.sin(angle) * d - Math.cos(angle) * side;
        if (Math.abs(z) > 7) continue;
        let stone_ = rbox(k % 3 ? stone : stoneD, x, 0.012, z, 0.637, 0.04, 1.55, 0.098);
        stone_.rotation.y = -angle + 0.09 * Math.sin(k);
        g.add(stone_);
      }
    }
    const fx = AV,
      fz = 0,
      oct = (small, school, wd, m) => {
        const o = new THREE.Mesh(new THREE.CylinderGeometry(small, small, school, 8), m);
        return (o.position.set(fx, wd + school / 2, fz), (o.rotation.y = Math.PI / 8), g.add(o), o);
      };
    (oct(2.1, 0.55, 0, stone),
      oct(2, 0.04, 0.57, water),
      oct(0.35, 1, 0.5, stone),
      oct(1, 0.25, 1.35, stone),
      oct(0.85, 0.05, 1.56, water),
      oct(0.2, 0.7, 1.6, stone),
      oct(0.55, 0.18, 2.2, stone),
      oct(0.45, 0.04, 2.36, water),
      g.add(sph(stone, fx, 2.5, fz, 0.14)));
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.6, 8), M(14677247, 0.05, { transparent: true, opacity: 0.6 }));
    (jet.position.set(fx, 2.75, fz), g.add(jet));
    for (let r = 0; r < 0; r++) {
      const ring = (r / 8) * Math.PI * 2,
        sc = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.9, 6), M(14677247, 0.05, { transparent: true, opacity: 0.45 }));
      (sc.position.set(fx + Math.cos(ring) * 0.8, 1.15, fz + Math.sin(ring) * 0.8), sc.rotation.set(Math.sin(ring) * 0.4, 0, -Math.cos(ring) * 0.4), g.add(sc));
    }
    {
      const r = fallTex();
      for (const [h, y, h_] of [
        [0.55, 2.2, 0.81],
        [1, 1.35, 0.94],
        [0, 0, 0],
      ]) {
        if (!h) continue;
        const fm = new THREE.MeshStandardMaterial({
          map: r.clone(),
          color: 15268095,
          transparent: true,
          opacity: 0.6,
          roughness: 0.1,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        ((fm.map.needsUpdate = true), fm.map.repeat.set(6, 1));
        const c = new THREE.Mesh(new THREE.CylinderGeometry(h + 0.03, h + 0.1, h_, 32, 1, true), fm);
        (c.position.set(fx, y + 0.18 - h_ / 2, fz), (c.name = 'fall'), g.add(c));
      }
      ((jet.name = 'jetW'), (jet.userData.ph = 0));
    }
    block(fx - 2.25, fx + 2.25, fz - 2.25, fz + 2.25);
    const fl = [16748464, 16767050, 16777215, 13146864, 16738906, 9097471, 16752704];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6,
        sp = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 6.9, 0.5, 40, 1, true, -a - 0.38 + Math.PI / 2, 0.76), stone);
      (sp.position.set(fx, 0.25, fz), g.add(sp));
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 5.8, 0.5, 40, 1, true, -a - 0.38 + Math.PI / 2, 0.76), stone);
      (inner.position.set(fx, 0.25, fz), g.add(inner));
      for (let q = 0; q < 16; q++) {
        const aa = a - 0.34 + (q / 15) * 0.68,
          rr = 6.05 + (q % 3) * 0.3,
          px = fx + Math.cos(aa) * rr,
          pz = fz + Math.sin(aa) * rr,
          f = flowerClump(fl[(q + k) % fl.length], q * 7 + k * 31, ['tulipe', 'rose', 'cosmos', 'pensee', 'anemone', 'lys'][(q + k) % 6]);
        if ((f.scale.multiplyScalar(0.85), f.position.set(px, 0.46, pz), (f.rotation.y = q), g.add(f), q % 4 === 0)) {
          const b = natureBush(q + k * 9);
          (b.scale.multiplyScalar(0.55), b.position.set(px, 0.45, pz), g.add(b));
        }
      }
      const ba = a + Math.PI / 6;
      if (Math.abs(Math.cos(ba) + 1) < 0.05) continue;
      const bx = fx + Math.cos(ba) * 6.2,
        bz = fz + Math.sin(ba) * 6.2,
        bench = atelierIle('rondins', 1.56);
      bench.position.set(bx, 0, bz);
      bench.rotation.y = -ba - Math.PI / 2;
      bench.userData.furn = { id: 'banc' };
      (I.benches ??= []).push(bench);
      g.add(bench);
    }
    for (let wt = 0; wt < 6; wt++) {
      const r = (wt / 6) * Math.PI * 2 + Math.PI / 6,
        y0 = 5.75,
        r1 = 6.95;
      block(
        fx + Math.min(Math.cos(r - 0.38) * y0, Math.cos(r + 0.38) * r1, Math.cos(r) * r1) - 0.2,
        fx + Math.max(Math.cos(r - 0.38) * y0, Math.cos(r + 0.38) * r1, Math.cos(r) * r1) + 0.2,
        fz + Math.min(Math.sin(r - 0.38) * r1, Math.sin(r + 0.38) * r1, Math.sin(r) * y0) - 0.2,
        fz + Math.max(Math.sin(r - 0.38) * r1, Math.sin(r + 0.38) * r1, Math.sin(r) * y0) + 0.2,
      );
    }
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * Math.PI * 2,
        bed = 24 / 2 + 0.8,
        rz = 16 / 2 + 0.8,
        tx = fx + Math.cos(a) * bed,
        tz = fz + Math.sin(a) * rz,
        t = natureTree(k % 4 === 0 ? 'cherry' : 'round', k % 4 === 0 ? 'printemps' : 'ete', k * 3);
      (t.position.set(tx, 0, tz), t.scale.multiplyScalar(0.9), g.add(t));
      {
        const b = natureBush(k * 5 + 2);
        (b.scale.multiplyScalar(1.5), b.position.set(fx + Math.cos(a + 0.12) * (bed - 1.1), 0, fz + Math.sin(a + 0.12) * (rz - 1.1)), g.add(b));
      }
    }
    for (const [k, a] of [
      [AV - 8, -5],
      [AV + 8, -5],
      [AV - 8, 5],
      [AV + 8, 5],
    ])
      (g.add(cyl(M(2763310, 0.4), k, 0, a, 0.05, 2)),
        g.add(rbox(M(16773296, 0.3, { emissive: 16765040, emissiveIntensity: 0.6 }), k, 2, a, 0.24, 0.3, 0.24, 0.04)),
        g.add(box(M(2763310, 0.4), k, 2.32, a, 0.32, 0.04, 0.32)),
        block(k - 0.15, k + 0.15, a - 0.15, a + 0.15));
    (block(AV - 24 / 2 - 3, AV - 24 / 2 + 0.75, -16 / 2 - 3, 16 / 2 + 3),
      block(AV + 24 / 2 - 0.6, AV + 24 / 2 + 3, -16 / 2 - 3, 16 / 2 + 3),
      block(AV - 24 / 2, AV + 24 / 2, -16 / 2 - 3, -16 / 2 + 0.6),
      block(AV - 24 / 2, AV + 24 / 2, 16 / 2 - 0.6, 16 / 2 + 3),
      flyers.forEach((k, a) => {
        for (let r0 = 0; r0 < (k.look.shape === 'butterfly' ? 2 : 1); r0++) {
          const m = bugMesh(k.look);
          (m.scale.multiplyScalar(1.3),
            (m.name = 'flutter'),
            (m.userData = {
              cx: AV - 9 + Math.random() * 18,
              cz: -5 + Math.random() * 10,
              cy: 0.9 + Math.random() * 1.6,
              rx: 1 + Math.random() * 2,
              rz: 0.8 + Math.random() * 1.6,
              ph: Math.random() * 6,
              sp: 0.35 + Math.random() * 0.35,
            }),
            g.add(m));
        }
        I.spots.push({ x: AV - 9 + (a % 9) * 2.2 + (Math.floor(a / 9) % 2) * 1.1, z: 6.2, r: 0.4, kind: 'exhibit', label: `${k.name} — don de ${museum[k.id]}` });
      }));
    const n = new THREE.PointLight(16774360, 16, 30, 1.2);
    (n.position.set(AV, 6, 0), g.add(n));
    {
      const x = AV - 12 + 0.7;
      for (const sz of [-1, 1]) (g.add(rbox(stone, x, 0, sz * 1.1, 0.5, 2.6, 0.5, 0.04)), g.add(rbox(stoneD, x, 2.6, sz * 1.1, 0.6, 0.15, 0.6, 0.03)));
      const z = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.2, 10, 24, Math.PI), stone);
      (z.position.set(x, 2.7, 0), (z.rotation.y = Math.PI / 2), g.add(z), g.add(box(M(6964784, 0.6), x - 0.1, 1.2, 0, 0.08, 2.4, 1.7)));
      const rx = sign('← Retour au musée', 2);
      (rx.position.set(x + 0.3, 3.3, 0),
        (rx.rotation.y = Math.PI / 2),
        g.add(rx),
        I.spots.push({
          x: x + 0.9,
          z: 0,
          r: 0.8,
          kind: 'stairs',
          manual22: true,
          label: 'Retour au musée',
          data: { x: 26.15, z: 0, txt: 'Aile des insectes' },
        }));
    }
  }
  const startUpper = g.children.length;
  // (22/12, 7.3) galerie moins sombre : murs bleu-vert plus clairs, parquet chaud au lieu du sol presque noir
  const gal = room(76, D0, [0x3d6a76, 0x386270, 'plain'], [0x8a6e52, 0x7a5f46], 10, false);
  ((gal.position.x = UP - 10), g.add(gal));
  // 23/12 (7.4) : mur du fond de la galerie (aplat bleu-vert) : soubassement à panneaux, grands cadres clairs, cimaise et plinthe, entre les pilastres
  {
    const zf = -D0 / 2 + 0.13, cr = M(0xd9cba8, 0.55), fd = M(0x467782, 0.7), bas = M(0x2f5560, 0.7);
    for (let i = 0; i < 14; i++) { const xc = 37.6 + i * 3.48 + 1.74;
      g.add(box(cr, xc, 0.62, zf, 3.2, 0.86, 0.02), box(bas, xc, 0.62, zf + 0.008, 3.0, 0.7, 0.02));
      g.add(box(cr, xc, 3.0, zf, 3.0, 3.4, 0.02), box(fd, xc, 3.0, zf + 0.008, 2.8, 3.24, 0.02)); }
    g.add(box(cr, 61.95, 1.17, zf + 0.015, 48.7, 0.07, 0.05), box(cr, 61.95, 4.9, zf + 0.015, 48.7, 0.1, 0.05), box(M(0x24414a, 0.7), 61.95, 0.08, zf + 0.012, 48.7, 0.16, 0.04));
  }
  {
    const x = UP - 47.9;
    (g.add(box(woodL, x, 1.3, 0, 0.14, 2.6, 2.3)),
      g.add(box(wood, x + 0.05, 1.2, -0.53, 0.06, 2.2, 0.98)),
      g.add(box(wood, x + 0.05, 1.2, 0.53, 0.06, 2.2, 0.98)));
    for (const z of [-0.12, 0.12]) g.add(sph(gold, x + 0.1, 1.15, z, 0.05));
    const dn = sign("Escalier — Hall d'entrée", 2.2);
    (dn.position.set(x + 0.12, 2.95, 0),
      (dn.rotation.y = Math.PI / 2),
      g.add(dn),
      I.spots.push({
        x: UP - 47.3,
        z: 0,
        r: 0.7,
        kind: 'stairs',
        label: 'Redescendre au hall',
        data: { x: 0, z: z0s + 2.2, txt: 'Rez-de-chaussée', descend: { x: 0, y: yTop, z: zTop - 0.25 } },
      }));
  }
  const plinthW = M(0x4a3a2e, 0.55),
    plinthT = M(0x5a7680, 0.6),
    brass = M(14201434, 0.3, { metalness: 0.6 }),
    big = [
      ['dent', () => wrapM('SKEL_trex'), UP - 15.6, -4, 0, 'Tyrannosaure (grandeur nature, 12 m)'],
      ['fossile', () => wrapM('SKEL_stego'), UP - 4.2, -4, 0, 'Stégosaure (grandeur nature, 8,5 m)'],
      ['crane', () => wrapM('SKEL_tricera'), UP - 16.8, 3.4, Math.PI, 'Tricératops (grandeur nature, 8,5 m)'],
      ['ammonite', () => wrapM('SKEL_cerf'), UP - 5.2, 3.6, Math.PI, 'Mégacéros, le cerf géant'],
    ];
  for (const [id, mk, x, z, ry, nm] of big)
    if (museum[(id as any)]) {
      const o = (mk as any)();
      ((o.rotation.y = ry), o.position.set(x, 0.32, z), g.add(o));
      const bb = new THREE.Box3().setFromObject(o),
        w = bb.max.x - bb.min.x + 0.6,
        d = bb.max.z - bb.min.z + 0.6,
        cx = (bb.max.x + bb.min.x) / 2,
        fc = (bb.max.z + bb.min.z) / 2;
      (g.add(rbox(plinthW, cx, 0, fc, w, 0.26, d, 0.04)),
        g.add(rbox(plinthT, cx, 0.24, fc, w - 0.1, 0.08, d - 0.1, 0.03)),
        g.add(box(brass, cx, 0.14, fc + d / 2 + 0.005, 0.7, 0.14, 0.02)),
        block(cx - w / 2, cx + w / 2, fc - d / 2, fc + d / 2),
        I.spots.push({ x: cx, z: fc + d / 2 + 0.6, r: 1.6, kind: 'exhibit', label: `${nm} — reconstitué grâce au don de ${museum[(id as any)]}` }));
    } else {
      g.add(rbox(plinthW, (x as any), 0, (z as any), 4, 0.3, 2, 0.06));
      const sg = sign('Bientôt : ' + nm, 1.8);
      (sg.position.set((x as any), 0.75, (((((((z as any) + 1.02) as any)) as any)) as any)), g.add(sg), block((x as any) - 2, (((((((x as any) + 2) as any)) as any)) as any), (z as any) - 1, (((((((z as any) + 1) as any)) as any)) as any)));
    }
  if (museum.plume) {
    const pt = pterosaur();
    (pt.position.set(UP - 11, 4.1, 1),
      (pt.rotation.y = 0.4),
      g.add(pt),
      I.spots.push({ x: UP - 11, z: 2.6, r: 1.2, kind: 'exhibit', label: `Ptérosaure (en vol !) — don de ${museum.plume}` }));
  }
  ['ammonite', 'trilobite', 'oeuf', 'plume', 'dent', 'crane', 'fossile'].forEach((id, n) => {
    const x = UP - 47 + n * 2.85,
      z = 6.11;
    if (
      (g.add(cyl(plinthW, x, 0, z, 0.4, 0.9, 0.46, 24)),
      g.add(cyl(brass, x, 0.9, z, 0.48, 0.04, 0.48, 24)),
      g.add(box(M(14218495, 0.05, { transparent: true, opacity: 0.18, depthWrite: false }), x, 1.25, z, 0.72, 0.66, 0.72)),
      block(x - 0.46, x + 0.46, z - 0.46, z + 0.46),
      museum[id])
    ) {
      const m = fossilMesh(id);
      (m.scale.setScalar(2),
        m.position.set(x, 0.96 - new THREE.Box3().setFromObject(m).min.y, z),
        g.add(m),
        I.spots.push({ x: x, z: z - 0.85, r: 0.6, kind: 'exhibit', label: `${itemDef(id).name} — don de ${museum[id]}` }));
    }
  });
  if (hasModel('SKEL_diplo')) {
    let long = wrapM('SKEL_diplo');
    long.position.set(48.9, 0.31, -3.65);
    g.add(long, rbox(plinthW, 48.9, 0, -3.65, 20.1, 0.24, 3, 0.12), rbox(plinthT, 48.9, 0.24, -3.65, 19.94, 0.07, 2.91, 0.1));
    block(38.85, 58.95, -5.15, -2.15);
    I.spots.push({ x: 49, z: -1.55, r: 2, kind: 'exhibit', label: 'Diplodocus · Sa longue queue équilibre son cou. Reconstitution stylisée.' });
  }
  // Mur sud de la galerie des fossiles : regroupé pour être masqué quand la caméra regarde depuis le sud
  // (sinon l'étage s'affichait tout noir : la caméra se trouvait derrière ce mur).
  const southUp = new THREE.Group();
  southUp.name = 'southUp';
  southUp.add(box(M(0x203b49), 60, 5.1, 7.14, 48, 10.2, 0.18));
  for (let i = 0; i < 14; i++) {
    let x = 37.6 + i * 3.48;
    southUp.add(box(M(0x334d58), x, 4.85, 6.99, 0.1, 9.7, 0.1));
    for (let y of [1.73, 2.1, 2.46, 7.17]) southUp.add(box(M(0x56787e), x + 1.74, y, 6.91, 3.48, 0.038, 0.045));
    southUp.add(cyl(M(0xffdc92, 0.32, { emissive: 0xffae51, emissiveIntensity: 1.2 }), x, 7.1, 6.8, 0.062, 0.1, 0.041));
  }
  g.add(southUp);
  I.southUp = southUp;
  for (let [id, x, z, label] of [
    ['para', 59.3, 3.55, 'Parasaurolophus · Sa longue crête creuse prolonge le crâne.'],
    ['anky', 74.18, 3.55, 'Ankylosaurus · Des plaques osseuses et une queue en massue.'],
  ]) {
    if (!hasModel('SKEL_' + id)) continue;
    let animal = wrapM('SKEL_' + id);
    animal.scale.setScalar(0.71);
    animal.position.set((x as any), 0.32, (z as any));
    animal.rotation.y = Math.PI;
    g.add(animal, rbox(plinthW, (x as any), 0, (z as any), 5.25, 0.26, 2.38, 0.14), rbox(plinthT, (x as any), 0.24, (z as any), 5.18, 0.08, 2.3, 0.09));
    block((x as any) - 2.625, (((((((x as any) + 2.625) as any)) as any)) as any), (z as any) - 1.19, (((((((z as any) + 1.19) as any)) as any)) as any));
    I.spots.push(({ x, z: (z as any) - 1.42, r: 1.75, kind: 'exhibit', label } as any));
  }
  if (hasModel('SKEL_brachio')) {
    let high = wrapM('SKEL_brachio');
    high.position.set(49, 0.32, 3.04);
    high.rotation.y = Math.PI;
    g.add(high, rbox(plinthW, 49, 0, 3.04, 13.2, 0.26, 3.01, 0.14), rbox(plinthT, 49, 0.24, 3.04, 13, 0.08, 2.93, 0.11));
    block(42.4, 55.6, 1.535, 4.545);
    I.spots.push({ x: 49, z: 1.04, r: 2.55, kind: 'exhibit', label: 'Brachiosaure · Observez les longs membres antérieurs.' });
  }
  for (let i = 0; i < 2; i++) {
    let z = i ? 1.27 : -1.84;
    g.add(box(M(0xb78a52), 49, 0.012, z, 25, 0.016, 0.045));
  }
  for (let i = 0; i < 14; i++) {
    let x = 37.75 + i * 3.54;
    g.add(box(M(0x152831), x, 2.18, -6.68, 0.056, 1.07, 0.057));
    for (let j1 of [1.71, 2.12, 2.57]) g.add(box(M(0x557178, 0.42), x + 1.77, j1, -6.68, 3.54, 0.034, 0.034));
  }
  for (let [x, z, lum] of [
    [43, 1, 13],
    [52, -1.7, 19],
    [68, -2.7, 16],
    [78, 1.3, 11],
  ]) {
    let lamp = new THREE.PointLight(0xffc478, lum, 9, 1.72);
    lamp.position.set(x, 0.85, z);
    g.add(lamp, cyl(plinthW, x, 0, z, 0.113, 0.19), cyl(M(0xffdfa1, 0.28, { emissive: 0xffbb60, emissiveIntensity: 1.25 }), x, 0.19, z, 0.09, 0.028));
  }
  for (let [x, z, w] of [[74, -6.87, 75.6]]) {
    for (let [y, mat, th] of [
      [0.25, plinthT, 0.46],
      [0.51, brass, 0.055],
      [3.82, plinthT, 0.18],
      [3.96, brass, 0.055],
    ])
      g.add(box((mat as any), x, (y as any), z, w, (th as any), 0.12));
    for (let i = 1; i < w / 3; i++) g.add(box(plinthT, x - w / 2 + i * 3, 2.13, z, 0.075, 3.24, 0.083));
  }
  for (let z of [-1.04, 1.04]) g.add(box(brass, 61, 0.015, z, 47, 0.012, 0.046));
  const ttl = sign('Galerie des fossiles', 3.6);
  (ttl.position.set(UP - 11, 5, -6.88), g.add(ttl));
  for (const [z0, z1] of [
    [-7, -2.2],
    [2.2, 7],
  ])
    (g.add(box(M(15919836, 0.8), UP + 2, 3, (z0 + z1) / 2, 0.4, 6, z1 - z0)), block(UP + 1.75, UP + 2.25, z0, z1));
  g.add(box(M(15919836, 0.8), UP + 2, 4.9, 0, 0.4, 2.2, 4.4));
  {
    const ar = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 8, 24, Math.PI), M(15260868, 0.6));
    (ar.position.set(UP + 2, 3.6, 0), (ar.rotation.y = Math.PI / 2), g.add(ar));
  }
  for (const z of [-2.2, 2.2])
    (g.add(cyl(M(16183524, 0.5), UP + 2, 0, z, 0.2, 3.6, 0.18, 16)), g.add(rbox(M(15260868, 0.6), UP + 2, 0, z, 0.5, 0.2, 0.5, 0.03)));
  const marbleF = new THREE.Mesh(
    new THREE.BoxGeometry(25.6, 0.02, 13.8),
    new THREE.MeshStandardMaterial({
      map: (() => {
        let canvas = document.createElement('canvas');
        canvas.width = canvas.height = 256;
        let ctx = canvas.getContext('2d');
        ctx.fillStyle = '#dac7a4';
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 2; i++)
          for (let j = 0; j < 2; j++) {
            ctx.fillStyle = i === j ? '#496264' : '#576e70';
            ctx.fillRect(i * 128 + 1, j * 128 + 1, 126, 126);
            ctx.strokeStyle = '#bca87a';
            ctx.strokeRect(i * 128 + 7, j * 128 + 7, 114, 114);
          }
        ctx.translate(128, 128);
        ctx.rotate(0.785);
        ctx.fillStyle = '#daa854';
        ctx.fillRect(-14, -14, 28, 28);
        let tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      })(),
      roughness: 0.4,
    }),
  );
  (marbleF.material.map.repeat.set(8, 4), marbleF.position.set(UP + 15, 0.012, 0), g.add(marbleF));
  const red = M(0x365660, 0.8),
    goldM = M(14201434, 0.3, { metalness: 0.6 });
  (g.add(box(red, UP + 15, 3, -6.88, 25.6, 6, 0.06)), g.add(box(red, UP + 27.88, 3, 0, 0.06, 6, 13.8)));
  for (const y of [1, 4.6]) (g.add(box(goldM, UP + 15, y, -6.84, 25.6, 0.06, 0.05)), g.add(box(goldM, UP + 27.84, y, 0, 0.05, 0.06, 13.8)));
  (g.add(box(M(5909026, 0.6), UP + 15, 0.5, -6.84, 25.6, 1, 0.06)), g.add(box(M(5909026, 0.6), UP + 27.84, 0.5, 0, 0.06, 1, 13.8)));
  const paint = (x, y, z, w, h, ry, seed) => {
    const pic = canvasPlane(w, h, 384, (c, W2, cz) => {
      const sl = (n) => Math.abs(Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453) % 1,
        b = c.createLinearGradient(0, 0, 0, cz);
      (b.addColorStop(0, ['#9cc8e8', '#f0c890', '#c8b0e0', '#a8d0c0'][seed % 4]),
        b.addColorStop(1, '#f6ead0'),
        (c.fillStyle = b),
        c.fillRect(0, 0, W2, cz),
        (c.fillStyle = ['#5a8a4a', '#7a6a4a', '#4a6a8a', '#6a8a5a'][seed % 4]),
        c.beginPath(),
        c.moveTo(0, cz * 0.7));
      for (let arch = 0; arch <= 8; arch++) c.lineTo((arch / 8) * W2, cz * (0.55 + sl(arch) * 0.2));
      if ((c.lineTo(W2, cz), c.lineTo(0, cz), c.fill(), seed % 3 === 0))
        ((c.fillStyle = '#e8d0a8'),
          c.beginPath(),
          c.ellipse(W2 / 2, cz * 0.45, W2 * 0.16, cz * 0.22, 0, 0, 7),
          c.fill(),
          (c.fillStyle = '#3a2a20'),
          c.beginPath(),
          c.ellipse(W2 / 2, cz * 0.32, W2 * 0.17, cz * 0.14, 0, 3.1, 6.3),
          c.fill(),
          (c.fillStyle = '#4a3a6a'),
          c.fillRect(W2 * 0.3, cz * 0.62, W2 * 0.4, cz * 0.38));
      else {
        c.fillStyle = '#ffffff99';
        for (let k = 0; k < 3; k++) (c.beginPath(), c.ellipse(W2 * sl(k + 10), cz * 0.2 * sl(k + 20) + 10, 18, 7, 0, 0, 7), c.fill());
      }
      if (seed % 3 === 0) {
        c.fillStyle = b;
        c.fillRect(0, 0, W2, cz);
        c.fillStyle = '#fff1bc';
        c.beginPath();
        c.arc(W2 * 0.71, cz * 0.24, cz * 0.135, 0, 7);
        c.fill();
        for (let n = 0; n < 4; n++) {
          c.fillStyle = ['#8a8397', '#686886', '#476072', '#314859'][n];
          c.beginPath();
          c.moveTo(0, cz);
          for (let x = 0; x <= W2; x += 3) c.lineTo(x, cz * (0.42 + 0.103 * n + 0.09 * Math.sin(x * 0.021 + seed + n) + 0.02 * sl(x)));
          c.lineTo(W2, cz);
          c.fill();
        }
        for (let i = 0; i < 34; i++) {
          let x = W2 * sl(i),
            y = cz * (0.85 + 0.17 * sl(i + 5));
          c.fillStyle = '#213e3e';
          for (let k = 0; k < 4; k++) {
            let w = 5 + k * 3;
            c.beginPath();
            c.moveTo(x - w, y);
            c.lineTo(x, y - 38);
            c.lineTo(x + w, y);
            c.fill();
            y += 12;
          }
        }
      }
      for (let k = 0; k < 5000; k++) {
        c.fillStyle = k % 2 ? '#fbe39818' : '#39223916';
        c.fillRect(W2 * sl(k), cz * sl(k + 2011), 1 + 5 * sl(k + 18), 1.75);
      }
    });
    (pic.position.set(x, y, z), (pic.rotation.y = ry));
    pic.add(box(M(0x71442b), 0, 0, -0.045, w, h, 0.071));
    // Tableaux du côté sud : masqués avec le mur sud quand la caméra regarde depuis le sud (ils cachaient la salle).
    const holder = z > 6 && I.southUp ? I.southUp : g;
    holder.add(pic);
    const fr = M(13146682, 0.35, { metalness: 0.5 });
    for (const [dx, dy, H2, R] of [
      [0, h / 2 + 0.06, w + 0.24, 0.12],
      [0, -h / 2 - 0.06, w + 0.24, 0.12],
      [-w / 2 - 0.06, 0, 0.12, h],
      [w / 2 + 0.06, 0, 0.12, h],
    ]) {
      const gx = box(fr, 0, 0, 0, H2, R, 0.08);
      (gx.position.set(x + Math.cos(ry) * dx, y + dy, z - Math.sin(ry) * dx), (gx.rotation.y = ry), holder.add(gx));
    }
  };
  ([
    [UP + 5, 2.9, -6.8, 1.6, 1.2, 0, 1],
    [UP + 9.5, 3, -6.8, 2.2, 1.6, 0, 3],
    [UP + 20.5, 3, -6.8, 2.2, 1.6, 0, 2],
    [UP + 25, 2.8, -6.8, 1.2, 1.6, 0, 6],
    [UP + 27.8, 2.9, -3.5, 1.6, 1.2, -Math.PI / 2, 4],
    [UP + 27.8, 3, 0, 2, 1.4, -Math.PI / 2, 9],
    [UP + 27.8, 2.9, 3.5, 1.4, 1.8, -Math.PI / 2, 5],
    [UP + 6, 2.9, 6.8, 1.8, 1.3, Math.PI, 7],
    [UP + 15, 3, 6.8, 2.4, 1.6, Math.PI, 8],
    [UP + 24, 2.9, 6.8, 1.8, 1.3, Math.PI, 10],
  ].forEach(([x, y, z, w, h, ry, sd]) => paint(x, y, z, w, h, ry, sd)),
    g.add(rbox(M(15130320, 0.4), UP + 15, 0, -5.4, 14, 0.45, 2.6, 0.03)));
  for (let k = 0; k < 2; k++) g.add(rbox(M(14537924, 0.4), UP + 15, 0, -3.95 + k * 0.32, 6, 0.3 - k * 0.15, 0.34, 0.02));
  block(UP + 8, UP + 22, -6.8, -4.1);
  for (let [x, z, title, style] of [
    [93, 4.9, 'Les marées', 0],
    [99, -1.73, 'Oiseau des îles', 1],
    [104, -1.73, 'Les embruns', 2],
  ]) {
    g.add(rbox(M(0x1f393d), (x as any), 0.022, (z as any), 1.22, 0.72, 1.22, 0.045), rbox(goldM, (x as any), 0.74, (z as any), 1.25, 0.04, 1.25, 0.02));
    let marble = M(0xe1d7c3, 0.45),
      bronze = M(0xb98744, 0.33, { metalness: 0.55 });
    if (style === 1) {
      g.add(sph(marble, (x as any), 1.32, (z as any), 0.3, 0.62, 0.31), sph(bronze, (((((((x as any) + 0.16) as any)) as any)) as any), 1.93, (z as any), 0.185));
      for (let i of [-1, 1])
        for (let q = 0; q < 5; q++) {
          let wing = sph(marble, (((((((x as any) + i * (0.29 + q * 0.087)) as any)) as any)) as any), 1.95 - q * 0.084, (z as any), 0.106, 0.89 - q * 0.082, 0.156);
          wing.rotation.z = -i * (0.25 + 0.13 * q);
          g.add(wing);
        }
    } else
      for (let j1 = 0; j1 < 3; j1++) {
        let t = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.115, 10, 35), j1 === 1 ? bronze : marble);
        t.scale.y = 1.5;
        t.position.set((x as any), 1.58 + 0.21 * j1, (z as any));
        t.rotation.set(0.28 * j1, 0.83 * j1 + (style as any), 0.17 * (style as any));
        g.add(t);
      }
    block((x as any) - 0.61, (((((((x as any) + 0.61) as any)) as any)) as any), (z as any) - 0.61, (((((((z as any) + 0.61) as any)) as any)) as any));
    I.spots.push(({ x, z: (((((((z as any) + 1) as any)) as any)) as any), r: 0.8, kind: 'exhibit', label: (title as any), data: title + ' · Marbre et bronze' } as any));
  }
  const stat = [
    ['david', UP + 15, -5.6, 0, 0.45],
    ['victoire', UP + 10.5, -5.5, 0.3, 0.45],
    ['venus', UP + 19.5, -5.5, -0.3, 0.45],
    ['discobole', UP + 7, -1.2, 0.5, 0],
    ['penseur', UP + 23.5, -1.2, -0.6, 0],
    ['buste', UP + 5, 5.4, 0.4, 0],
    ['louve', UP + 12, 5.2, Math.PI / 2 + 0.35, 0],
    ['moai', UP + 26.3, -4.8, -0.6, 0],
    ['olmeque', UP + 26.3, 4.6, -2.3, 0],
    ['guerrier', UP + 3.8, -4.6, 0.5, 0],
    ['nefertiti', UP + 18.5, 5.4, -0.25, 0],
    ['dogu', UP + 22.5, 5.4, -0.3, 0],
  ];
  for (const [nm, x, z, ry, y] of stat) {
    if (!hasModel('STA_' + nm)) continue;
    const o = wrapM('STA_' + nm);
    (o.position.set((x as any), (y as any), (z as any)), (o.rotation.y = (ry as any)), o.scale.setScalar(['moai', 'olmeque', 'victoire', 'guerrier'].includes((nm as any)) ? 1.35 : 1.05), g.add(o));
    const rr = ['olmeque', 'moai', 'penseur', 'louve'].includes((nm as any)) ? 0.7 : 0.5;
    (y === 0 && block((x as any) - rr, (((((((x as any) + rr) as any)) as any)) as any), (z as any) - rr, (((((((z as any) + rr) as any)) as any)) as any)),
      I.spots.push({
        x: (x as any),
        z: (((((((z as any) + 1.1) as any)) as any)) as any),
        r: 0.7,
        kind: 'exhibit',
        label:
          (({
            david: 'Le Jeune Homme (marbre)',
            victoire: 'La Victoire ailée (marbre)',
            venus: 'La Vénus (marbre)',
            discobole: 'Le Discobole (marbre)',
            penseur: 'Le Penseur (bronze)',
            buste: 'Buste antique (marbre)',
            louve: 'La Louve et les jumeaux (bronze)',
            moai: 'Moaï (tuf volcanique)',
            olmeque: 'Tête olmèque colossale (basalte)',
            guerrier: 'Guerrier en terre cuite',
            nefertiti: 'Buste de Néfertiti (calcaire peint)',
            dogu: 'Dogū (terre cuite)',
          }[nm] ?? nm) as any),
      }));
  }
  for (const k of [0, 1, 3, 4]) {
    const x = UP + 9 + k * 3;
    (g.add(cyl(goldM, x, 0, -3.3, 0.04, 0.9)), g.add(sph(goldM, x, 0.92, -3.3, 0.06)));
  }
  for (const k of [0, 3]) {
    const rope = cyl(M(9050658, 0.7), UP + 10.5 + k * 3, 0.75, -3.3, 0.025, 3);
    ((rope.rotation.z = Math.PI / 2), (rope.position.y = 0.78), g.add(rope));
  }
  for (let k = 0; k < 3; k++) {
    const bx = UP + 9 + k * 6;
    (g.add(rbox(M(5913126, 0.6), bx, 0.38, 3.2, 1.6, 0.1, 0.5, 0.03)), g.add(box(M(0x39716c, 0.8), bx, 0.45, 3.2, 1.5, 0.05, 0.44)));
    for (const sx of [-0.7, 0.7]) g.add(box(goldM, bx + sx, 0.19, 3.2, 0.06, 0.38, 0.4));
  }
  const ttl2 = sign('Salle des statues', 3.2);
  (ttl2.position.set(UP + 15, 5.25, -6.8), g.add(ttl2));
  for (const x of [44, 54, UP - 18, UP - 10, UP - 2, UP + 8, UP + 15, UP + 22]) {
    const l = new THREE.PointLight(0xffe6bf, 12, 16, 1.5);
    (l.position.set(x, 5.4, 0), g.add(l));
  }
  let zones = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
  g.children.slice().forEach((v, k) => zones[k < startGarden ? 0 : k < startUpper ? 1 : 2].add(v));
  g.add(...zones);
  I.zones33 = zones;
  let low = zones[0],
    dark = M(0x234d57),
    stone = M(0x83998c);
  for (let [side, x, mat] of [
    [-1, -35, dark],
    [1, 28, stone],
  ]) {
    let wall = box((mat as any), (((((x as any) + (side as any) * 0.12) as any)) as any), 5, 0, 0.24, 10, 14.4);
    low.add(wall);
    for (let z of [-6.85, -1.3, 1.3, 6.85]) low.add(box(M(0xd2c399), (x as any) - (side as any) * 0.016, 2.56, z, 0.108, 5.12, 0.12));
  }
  for (let [x, w, mat] of [
    [-21, 28, dark],
    [0, 14, M(0xdcd4c1)],
    [17.5, 21, stone],
  ]) {
    low.add(box((mat as any), (x as any), 5, -7.24, (((((((w as any) + 0.02) as any)) as any)) as any), 10, 0.16));
  }
  let south = box(dark, -3.5, 5, 7.13, 63, 0.24 * 42, 0.24);
  low.add(south);
  I.south33 = south;
  zones[2].add(box(M(0x254751), 74, -0.15, 10.05, 76, 0.25, 6.1));
  // devant le rez-de-chaussée : le jardin du musée (herbe, allée, placette, fleurs, arbres) au lieu d'une dalle sombre
  {
    const front = new THREE.Group();
    front.position.x = -3.5;
    zones[0].add(front);
    for (const z of zones) z.traverse((o) => o.name === 'lawn32' && (o.visible = false));
    abords(front, 63, 14, { hgt: 10, sides: false, back: false, doorX: 3.5, seed: 11 });
  }
  zones[0].add(box(M(0x173444), 0, -0.36, 0, 150, 0.16, 120));
  zones[2].add(box(M(0x173444), 74, -0.36, 0, 150, 0.16, 120));
  for (let m of g.children) if ((m as any).isPointLight) m.castShadow = false;
  return I;
}
/** comptoir d'accueil bas + estrade derrière : le personnage dépasse bien du comptoir */
function reception(g: THREE.Group, I: Interior, x: number, z: number, wood: number, top: number, wdt = 2.6) {
  const desk = comptoir(wdt, wood, top); // 22/12 : comptoir mouluré (publics3d.ts)
  desk.position.set(x, 0, z); g.add(desk); I.solids.push({ x0: x - wdt / 2 - 0.05, x1: x + wdt / 2 + 0.05, z0: z - 0.45, z1: z + 0.4 });
  const st = P.rbox(P.M(wood, 0.85), x, 0, z - 0.85, wdt + 0.2, 0.16, 1.0, 0.04); g.add(st); I.solids.push({ x0: x - wdt / 2 - 0.1, x1: x + wdt / 2 + 0.1, z0: z - 1.35, z1: z - 0.35 });
  return new THREE.Vector3(x, 0.16, z - 0.8);
}
/** rangée de sièges d'aéroport reliés (cadre métal, coussins bleus) — devant = +z */
function seatRow(n: number, col: number) {
  const g = new THREE.Group(); const metal = P.M(0xb8c0cc, 0.35, { metalness: 0.5 }), cush = P.M(col, 0.7), W = n * 0.62;
  g.add(P.rbox(metal, 0, 0.24, 0, W + 0.1, 0.06, 0.12, 0.02)); for (const x of [-W / 2 + 0.15, W / 2 - 0.15]) { g.add(P.cyl(metal, x, 0, 0, 0.035, 0.26, 0.035, 8)); g.add(P.rbox(metal, x, 0, 0, 0.36, 0.03, 0.3, 0.015)); }
  for (let k = 0; k < n; k++) { const x = -W / 2 + 0.31 + k * 0.62; g.add(P.rbox(cush, x, 0.3, 0.02, 0.54, 0.1, 0.48, 0.05)); const bk = P.rbox(cush, x, 0.36, -0.22, 0.54, 0.5, 0.09, 0.04); bk.rotation.x = -0.12; g.add(bk); }
  for (let k = 0; k <= n; k++) { const x = -W / 2 + k * 0.62; g.add(P.rbox(metal, x, 0.42, 0.0, 0.06, 0.04, 0.4, 0.015)); g.add(P.cyl(metal, x, 0.3, 0.12, 0.02, 0.12, 0.02, 6)); }
  return g;
}
/** grand palmier en pot */
/** texture de filet d'eau qui tombe (rayures claires), défilée par le jeu */
let FALL_T: THREE.CanvasTexture | null = null;
function fallTex() { if (!FALL_T) { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const c = cv.getContext('2d')!; c.fillStyle = 'rgba(200,235,255,0.5)'; c.fillRect(0, 0, 64, 64); for (let k = 0; k < 14; k++) { c.fillStyle = `rgba(255,255,255,${0.4 + (k % 3) * 0.2})`; c.fillRect((k * 23) % 64, (k * 37) % 64, 2 + (k % 3), 18 + (k % 4) * 8); } FALL_T = new THREE.CanvasTexture(cv); FALL_T.wrapS = FALL_T.wrapT = THREE.RepeatWrapping; } return FALL_T; }
function pottedPalm() {
  const pot = new THREE.Group();
  pot.add(
    cyl(M(0xb8674b), 0, 0, 0, 0.19, 0.39, 0.273, 24),
    cyl(M(0xe4b48a), 0, 0.365, 0, 0.296, 0.057, 0.296, 24),
    cyl(M(0x4c3826), 0, 0.418, 0, 0.255, 0.014),
  );
  for (let k = 0; k < 5; k++) {
    let stem = flowerClump([0xe87168, 0xffcf65, 0xfff0ce, 0xbf85cc, 0xdf5360][k], 13 * k + 4, ['rose', 'cosmos', 'tulipe', 'pensee', 'rose'][k]);
    stem.scale.multiplyScalar(0.67 + 0.12 * (k % 3));
    stem.position.set(0.13 * Math.sin(k * 1.257), 0.424, 0.13 * Math.cos(k * 1.257));
    stem.rotation.y = k * 1.257;
    pot.add(stem);
  }
  return pot;
}
function pottedPalmOld() {
  const g = new THREE.Group(); g.add(P.cyl(P.M(0xe8dccb, 0.7), 0, 0, 0, 0.3, 0.5, 0.24, 16)); g.add(P.cyl(P.M(0x6a4a32, 0.9), 0, 0.475, 0, 0.26, 0.035, 0.26, 16));
  g.add(P.cyl(P.M(0x9a7a52, 0.8), 0, 0.5, 0, 0.05, 1.1, 0.07, 8));
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; const l = P.sph(P.M(k % 2 ? 0x5fae55 : 0x4f9a48, 0.7), Math.cos(a) * 0.38, 1.5 + (k % 3) * 0.04, Math.sin(a) * 0.38, 0.42, 0.06, 0.13); l.rotation.y = -a; l.rotation.z = -0.45 * Math.sign(Math.cos(a) || 1); l.castShadow = false; l.receiveShadow = false; g.add(l); }
  return g;
}
/** recolore doucement un meuble (pour des couleurs assorties) */
function tintObj(o: THREE.Object3D, col: number, amt = 0.85) { const c = new THREE.Color(col); o.traverse((m: any) => { if (m.isMesh && m.material && !Array.isArray(m.material) && m.material.color) { m.material = m.material.clone(); m.material.color.lerp(c, amt); } }); return o; }
/** panneau peint sur canvas (fenêtre avec vue, tableau des départs, menu…) */
function canvasPlane(w: number, h: number, px: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void, glow = 0) {
  const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(px * h / w); const x = cv.getContext('2d')!; draw(x, cv.width, cv.height);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: glow ? 0xffffff : 0x000000, emissiveMap: glow ? t : null, emissiveIntensity: glow }));
}
const seaView = (x: CanvasRenderingContext2D, W: number, H: number) => {
  if (isNight()) {   // 22/12 : la nuit, les fenêtres des lieux publics montrent la mer sous la lune (plus de ciel bleu à 22 h)
    const sky = x.createLinearGradient(0, 0, 0, H * 0.62); sky.addColorStop(0, '#1a2550'); sky.addColorStop(1, '#3a4a7e'); x.fillStyle = sky; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff6d8'; for (let k = 0; k < 40; k++) { const sx = ((k * 0.618) % 1) * W, sy = ((k * 0.377) % 1) * H * 0.55, r = k % 5 ? 1 : 1.8; x.fillRect(sx, sy, r, r); }
    x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(W * 0.74, H * 0.2, W * 0.065, 0, 7); x.fill(); x.fillStyle = '#2a3866'; x.beginPath(); x.arc(W * 0.765, H * 0.185, W * 0.058, 0, 7); x.fill();
    const sea = x.createLinearGradient(0, H * 0.62, 0, H); sea.addColorStop(0, '#24406e'); sea.addColorStop(1, '#152a50'); x.fillStyle = sea; x.fillRect(0, H * 0.62, W, H);
    x.fillStyle = '#1e3a2a'; x.beginPath(); x.ellipse(W * 0.3, H * 0.63, W * 0.12, H * 0.06, 0, Math.PI, 0); x.fill();
    x.fillStyle = 'rgba(255,240,190,.55)'; for (let k = 0; k < 8; k++) { const yy = H * (0.66 + k * 0.042); x.fillRect(W * (0.72 - 0.02 * (k % 3)), yy, W * (0.05 + 0.012 * (k % 3)), 2); }
    return;
  }
  const sky = x.createLinearGradient(0, 0, 0, H * 0.62); sky.addColorStop(0, '#8fd0f4'); sky.addColorStop(1, '#d8f0fa'); x.fillStyle = sky; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(255,255,255,.9)'; for (const [cx, cy, r] of [[0.2, 0.18, 0.06], [0.28, 0.2, 0.05], [0.7, 0.12, 0.05], [0.78, 0.15, 0.06]]) { x.beginPath(); x.arc(cx * W, cy * H, r * W, 0, 7); x.fill(); }
  const sea = x.createLinearGradient(0, H * 0.62, 0, H); sea.addColorStop(0, '#4ab8d8'); sea.addColorStop(1, '#2a8cb8'); x.fillStyle = sea; x.fillRect(0, H * 0.62, W, H);
  x.fillStyle = '#6ac06a'; x.beginPath(); x.ellipse(W * 0.72, H * 0.63, W * 0.12, H * 0.06, 0, Math.PI, 0); x.fill(); x.fillStyle = '#f6e2a8'; x.fillRect(W * 0.6, H * 0.62, W * 0.24, H * 0.012);
  x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 2; for (let k = 0; k < 7; k++) { x.beginPath(); const yy = H * (0.7 + k * 0.04); x.moveTo(W * (0.1 + (k % 3) * 0.2), yy); x.lineTo(W * (0.2 + (k % 3) * 0.2), yy); x.stroke(); }
};
export function airportInterior() {
  const rk = room(18, 13, [0xfff1d0, 0xf6e8cb, 'stripes'], [0xe8cda0, 0xd4ac76], 3.7),
    I = make('aeroport', 'aeroport', 18, 13, rk);
  const dark = M(0x224554),
    wood = M(0x955532),
    metal = M(0x75808a, 0.34, { metalness: 0.45 }),
    ivory = M(0xffedcc),
    teal = M(0x328788),
    black = M(0x303238);
  const add = (woodL) => (rk.add(woodL), woodL),
    box_ = (x1, ...x0) => add((box as any)(x1, ...(x0 as any))),
    solid = (k, z, x2, cafe) => I.solids.push({ x0: k - x2 / 2, x1: k + x2 / 2, z0: z - cafe / 2, z1: z + cafe / 2 });
  const sign_ = (txt, a, r, z, w) => {
    let o = add(sign(txt, w));
    o.position.set(a, r, z);
    return o;
  };
  function put(obj, title, k, z, a = 0) {
    obj.position.set(title, k, z);
    obj.rotation.y = a;
    rk.add(obj);
    return obj;
  }
  I.benches = [];
  function bench(o, x, z, ang, w, d) {
    put(o, x, 0, z, ang);
    o.userData.furn = { id: 'banc' };
    I.benches.push(o);
    solid(x, z, w, d);
  }
  I.npc = reception(rk, I, 0, -4.3, 0x356373, 0xffdb94, 3.8);
  I.spots.push({ x: 0, z: -3.35, r: 1.55, kind: 'staff', label: 'Parler à Capitaine Plume' });
  for (let x of [-1.34, 1.34]) {
    box_(dark, x, 0.665, -4.35, 0.53, 0.35, 0.08);
    box_(teal, x, 0.665, -4.3, 0.45, 0.26, 0.02);
  }
  for (let x of [-5.7, 5.7]) {
    put(canvasPlane(4.2, 1.96, 512, seaView, 0.48), x, 1.94, -6.45);
    put(windowPane(4.2, 1.96, 0x356573, false), x, 1.94, -6.4);
  }
  put(
    canvasPlane(
      4,
      1.72,
      640,
      (sg, w, r1) => {
        sg.fillStyle = '#15394b';
        sg.fillRect(0, 0, w, r1);
        sg.fillStyle = '#ffd189';
        sg.font = 'bold 34px Georgia';
        sg.fillText('✈   DÉPARTS', 32, 50);
        sg.font = '24px Arial';
        ['Île Fleurie       09 h 15       À l’heure', 'Île Mystère     11 h 40       À l’heure', 'Île Tropicale   13 h 05       Embarquement'].forEach(
          (a, I) => {
            sg.fillStyle = '#295669';
            sg.fillRect(12, 75 + 61 * I, w - 24, 55);
            sg.fillStyle = 'white';
            sg.fillText(a, 29, 111 + 61 * I);
          },
        );
      },
      0.22,
    ),
    0,
    2.1,
    -6.37,
  );
  for (let z of [-3.1, -2.16]) {
    for (let x of [-2.4, 2.4]) {
      add(cyl(metal, x, 0, z, 0.045, 0.85));
      add(cyl(dark, x, 0, z, 0.16, 0.048));
    }
  }
  for (let x of [-2.4, 2.4]) {
    box_(teal, x, 0.75, -2.63, 0.036, 0.105, 0.95);
    solid(x, -2.63, 0.26, 1.24);
  }
  for (let x of [-8.35, 8.35])
    for (let z of [-5.83, 5.7]) {
      put(pottedPalm(), x, 0, z);
      solid(x, z, 0.59, 0.59);
    }
  // Salle d'attente
  add(posé(grandTapis(4.7, 4.05, [0xf3ead6, 0x458481, 0xe08a5a, 0xe2b860], 'kilim'), -5, 1.68)); // 22/12 : tapis tissé
  for (let sx of [-1, 1]) bench(atelierIle('rondins', 3.16), -5, 1.68 + sx * 1.41, sx === 1 ? Math.PI : 0, 3.18, 0.59);
  bench(atelierIle('rondins', 1.74), -7.92, 1.68, Math.PI / 2, 0.84, 1.78);
  put(atelierIle('table'), -5, 0.048, 1.68).scale.set(0.85, 0.57, 0.72);
  solid(-5, 1.68, 1.5, 0.57);
  put(atelierIle('livres'), -5.3, 0.49, 1.68).scale.setScalar(0.52);
  put(pottedPalm(), -4.58, 0.49, 1.68).scale.setScalar(0.38);
  // Comptoir
  box_(teal, 6.45, 0.49, 0.18, 1.05, 0.98, 4.25);
  panneauxSocle(rk, 6.45, 0.18, 1.05, 4.25, 0, 0.92, 0x3d9a98, 0x25686a);   // 23/12 (7.5) : façade du bar à panneaux et filet doré (était un bloc uni)
  box_(wood, 6.45, 1, 0.18, 1.2, 0.1, 4.36);
  solid(6.45, 0.18, 1.19, 4.36);
  for (let k of [1.32, 1.98]) {
    box_(wood, 8.78, k, 0.18, 0.44, 0.066, 4.2);
    for (let z = -1.52; z < 2; z += 0.53) {
      add(cyl(ivory, 8.73, k + 0.033, z, 0.1, 0.19, 0.117));
      add(cyl(wood, 8.73, k + 0.22, z, 0.12, 0.034));
    }
  }
  for (let z of [-1.3, -0.31, 0.68, 1.67]) {
    let st = new THREE.Group();
    st.add(cyl(metal, 0, 0, 0, 0.219, 0.05), cyl(metal, 0, 0.05, 0, 0.044, 0.61), cyl(wood, 0, 0.64, 0, 0.248, 0.082), cyl(M(0x328788, 0.92), 0, 0.72, 0, 0.22, 0.07), sph(M(0x25686a, 0.9), 0, 0.79, 0, 0.03, 0.012, 0.03));   // coussin en tissu capitonné
    bench(st, 5.15, z, Math.PI / 2, 0.45, 0.45);
    st.userData.furn = { id: 'tabouret' }; // tabouret haut du bar : on s'assoit dessus, pas dedans
    add(cyl(ivory, 6.15, 1.06, z, 0.09, 0.13));
    add(cyl(M(0x3a1c12), 6.15, 1.19, z, 0.077, 0.009));
    let ear = add(new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), ivory));
    ear.position.set(6.24, 1.13, z);
  }
  put(
    canvasPlane(1.86, 0.94, 384, (c, w, h) => {
      c.fillStyle = '#254940';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff4c9';
      c.font = 'bold 34px Georgia';
      c.fillText('Café du port', 40, 55);
      c.font = '24px Georgia';
      c.fillText('Thé aux fleurs • Jus de pêche', 25, 117);
      c.fillText('Cookie au miel', 25, 156);
    }),
    8.94,
    2.86,
    0,
    -Math.PI / 2,
  );
  // Convoyeur horizontal
  const cx = -5.66,
    cz = -3.95;
  function disk(rad, c2, h, vw) {
    let o = add(cyl(vw, cx, c2, cz, rad, h, rad, 72));
    o.scale.x = 1.6;
    return o;
  }
  disk(1.27, 0, 0.42, metal);
  disk(1.3, 0.42, 0.074, dark);
  disk(1.254, 0.494, 0.048, black);
  disk(0.587, 0.542, 0.076, metal);
  disk(0.53, 0.618, 0.04, teal);
  solid(cx, cz, 4.16, 2.6);
  for (let jx = 0; jx < 64; jx++) {
    let a = (jx * Math.PI) / 32,
      dx = 1.6 * Math.cos(a),
      dz = Math.sin(a);
    box_(metal, cx + dx * 0.92, 0.544, cz + dz * 0.92, 0.63 * Math.hypot(dx, dz), 0.004, 0.012).rotation.y = -Math.atan2(dz, dx);
  }
  add(cyl(dark, cx, 0.65, cz, 0.046, 1.09));
  sign_('Bagages', cx, 1.868, cz, 1.65);
  const cases = [];
  for (let k = 0; k < 6; k++) {
    let bag = add(new THREE.Group()),
      W = M([0xd75a42, 0x388b8a, 0xe6a43b, 0x37628f, 0x945465, 0x788c55][k]);
    bag.add(rbox(W, 0, 0.052, 0, 0.54, 0.24, 0.347, 0.047));
    for (let a of [-1, 1]) {
      bag.add(box(ivory, 0.157 * a, 0.176, 0, 0.036, 0.298, 0.407));
      for (let z0 of [-1, 1]) bag.add(sph(black, 0.215 * a, 0.047, 0.145 * z0, 0.044));
    }
    bag.add(box(wood, 0, 0.304, 0, 0.158, 0.046, 0.039), box(gold20(), 0.035, 0.188, 0.207, 0.086, 0.057, 0.015));
    cases.push(bag);
  }
  function gold20() {
    return M(0xf4bf60);
  }
  I.animate20 = (t) =>
    cases.forEach((z1, k) => {
      let a = t * 0.22 + (k * Math.PI) / 3;
      z1.position.set(cx + 1.47 * Math.cos(a), 0.548, cz + 0.919 * Math.sin(a));
      z1.rotation.y = -Math.atan2(0.919 * Math.cos(a), -1.47 * Math.sin(a));
    });
  I.animate20(0);
  // Cartes et horloge
  box_(wood, 4.45, 0.94, -4.34, 2.42, 1.26, 0.15);
  for (let x of [3.32, 5.58]) {
    box_(dark, x, 0.8, -4.34, 0.075, 1.6, 0.1);
    box_(wood, x, 0.045, -4.34, 0.19, 0.09, 0.55);
  }
  solid(4.45, -4.34, 2.42, 0.39);
  for (let y = 0; y < 2; y++) {
    for (let k = 0; k < 5; k++)
      put(
        canvasPlane(0.39, 0.46, 128, (c, w, h) => {
          c.fillStyle = ['#88c9dc', '#f9b288', '#a6b3db'][k % 3];
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#fff2ac';
          c.beginPath();
          c.arc(34 + k * 11, 45, 19, 0, 7);
          c.fill();
          c.fillStyle = '#387479';
          c.beginPath();
          c.moveTo(0, 115);
          c.lineTo(72, 52 + y * 28);
          c.lineTo(w, 111);
          c.lineTo(w, h);
          c.lineTo(0, h);
          c.fill();
          c.fillStyle = '#329aba';
          c.fillRect(0, 113, w, h);
          c.fillStyle = '#ffe9ae';
          for (let j = 0; j < 4; j++) c.fillRect(12 + j * 23, 120 + (j % 2) * 8, 17, 2);
          if (k % 2) {
            c.fillStyle = '#fef4d4';
            c.fillRect(48, 50, 14, 52);
            c.fillStyle = '#b84231';
            c.fillRect(44, 48, 22, 9);
            c.fillRect(48, 74, 14, 9);
          } else {
            c.fillStyle = '#194958';
            for (let i = 0; i <= k; i++) {
              let x = 22 + i * 19;
              c.beginPath();
              c.moveTo(x, 112);
              c.lineTo(x + 10, 68 + i * 4);
              c.lineTo(x + 19, 112);
              c.fill();
            }
          }
          c.strokeStyle = 'white';
          c.lineWidth = 12;
          c.strokeRect(0, 0, w, h);
        }),
        3.57 + k * 0.44,
        0.65 + y * 0.61,
        -4.191,
      );
    box_(ivory, 4.45, 0.44 + y * 0.61, -4.14, 2.41, 0.069, 0.17);
  }
  sign_('Cartes postales', 4.45, 1.84, -4.28, 1.65);
  box_(wood, 4.45, 1.7, -4.34, 0.09, 0.31, 0.05);
  I.spots.push({ x: 4.45, z: -3.66, r: 1.18, kind: 'look', label: 'Voir les cartes', data: 'Les criques et le phare de l’île au coucher du soleil.' });
  // (22/12, 7.5) vraie horloge murale ronde dont les aiguilles suivent l'heure du jeu, au lieu de la pendule de table collée au mur
  put(wallClock(0.42), -8.97, 2.2, -1, Math.PI / 2);
  for (let i = 0; i < 34; i++) {
    let x = -8.25 + i * 0.5,
      y = 3.5 - 0.29 * Math.abs(Math.sin((i * Math.PI) / 11)),
      cu = 3.5 - 0.29 * Math.abs(Math.sin(((i + 1) * Math.PI) / 11));
    if (i < 33) box_(dark, x + 0.25, (y + cu) / 2, -6.12, 0.52, 0.021, 0.022).rotation.z = Math.atan2(cu - y, 0.5);
    let flag = add(new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.224, 3), M([0xd95445, 0xf3b24d, 0x318e89][i % 3])));
    flag.rotation.x = Math.PI;
    flag.position.set(x, y - 0.106, -6.12);
  }
  (dressAirport(rk, (x0, x1, z0, z1) => I.solids.push({ x0, x1, z0, z1 })), abords(rk, 18, 13, { hgt: 3.7, seed: 5 }));
  return I;
}
export function tentInterior(): Interior {
  const g = new THREE.Group(); const w = 5, d = 5, solTente: any[] = [], I_solid = (x0: number, x1: number, z0: number, z1: number) => solTente.push({ x0, x1, z0, z1 });
  const f = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), P.M(0x8a6a4a, 0.9)); f.position.y = -0.1; g.add(f);
  const t = new THREE.Mesh(new THREE.ConeGeometry(3.6, 3.4, 4, 1, true), P.M(0xf0a050, 0.8, { side: THREE.BackSide })); t.position.y = 1.7; t.rotation.y = Math.PI / 4; g.add(t);
  const l = new THREE.PointLight(0xffd8a0, 10, 10, 1.6); l.position.set(0, 2.2, 0); g.add(l);
  const lan = P.furniture('m_lanterne'); lan.position.set(1.5, 0, -1.2); g.add(lan); const bag = P.furniture('m_coffre'); bag.position.set(-1.4, 0, -1.2); g.add(bag);
  // 23/12 : la tente du début n'était qu'un plancher nu avec un coffre et une lanterne : tapis tissé, sac de couchage roulé,
  // caisse-table avec théière et tasses, tabouret pliant, sac à dos, guirlande de fanions le long du bas de la toile
  g.add(posé(grandTapis(2.6, 1.8, [0xe9d3a8, 0xa84e2a, 0x3f6e48, 0xe8a23a], 'kilim'), 0, 0.5));
  const toile = M(0x3f6e8a, 0.95), toile2 = M(0xe8c070, 0.95), bois = M(0xa0703f, 0.8);
  const sac = new THREE.Group(); sac.add(rbox(toile, 0, 0, 0, 0.7, 0.12, 1.5, 0.05), rbox(toile2, 0, 0.12, -0.55, 0.62, 0.1, 0.36, 0.05));
  const roul = cyl(toile, 0, 0, 0, 0.13, 0.7, 0.13, 14); roul.rotation.z = Math.PI / 2; roul.position.set(0, 0.13, 0.72); sac.add(roul);
  sac.position.set(-1.55, 0, 0.75); g.add(sac); I_solid(-1.9, -1.2, 0, 1.5);
  const tab = new THREE.Group(); tab.add(rbox(bois, 0, 0, 0, 0.62, 0.38, 0.44, 0.02));
  for (const sx of [-1, 1]) tab.add(box(M(0x7a5133, 0.8), sx * 0.2, 0.2, 0.225, 0.14, 0.04, 0.01));
  tab.add(cyl(M(0x4f8a6a, 0.5), 0.08, 0.38, 0, 0.09, 0.12, 0.07, 14), sph(M(0x4f8a6a, 0.5), 0.08, 0.52, 0, 0.03), cyl(M(0xf2e4c8, 0.6), -0.16, 0.38, 0.08, 0.035, 0.07, 0.035, 10), cyl(M(0xd86a4a, 0.6), -0.18, 0.38, -0.1, 0.035, 0.07, 0.035, 10));
  const bec = cyl(M(0x4f8a6a, 0.5), 0.19, 0.44, 0, 0.012, 0.09, 0.02, 6); bec.rotation.z = -1.0; bec.position.set(0.2, 0.44, 0); tab.add(bec);
  tab.position.set(0.9, 0, 0.6); g.add(tab); I_solid(0.55, 1.25, 0.35, 0.85);
  const tb = new THREE.Group(); for (const sx of [-1, 1]) { const p = box(bois, sx * 0.1, 0.17, 0, 0.03, 0.38, 0.03); p.rotation.z = sx * 0.4; tb.add(p); }
  tb.add(box(toile2, 0, 0.33, 0, 0.32, 0.03, 0.26)); tb.position.set(0.95, 0, 1.25); g.add(tb);
  const dos = new THREE.Group(); dos.add(rbox(M(0xb0443a, 0.85), 0, 0, 0, 0.36, 0.5, 0.24, 0.08), rbox(M(0x8a3028, 0.85), 0, 0.12, 0.13, 0.26, 0.2, 0.06, 0.04), cyl(toile, 0, 0.5, 0, 0.07, 0.05, 0.07, 10));
  dos.position.set(-0.5, 0, -1.6); dos.rotation.y = 0.3; g.add(dos);
  for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9, x = -1.35 + t * 2.7, fl = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 3), M([0xd86a4a, 0xe8c070, 0x4f9a68, 0x5a8ac8][k % 4], 0.9)); fl.rotation.x = Math.PI; fl.position.set(x, 1.28 - Math.sin(t * Math.PI) * 0.1, -1.5); g.add(fl); }
  const I = make('camping', 'camping', w, d, g); I.solids.push({ x0: -1.9, x1: -0.9, z0: -1.5, z1: -0.9 }, ...solTente); I.npc = new THREE.Vector3(0, 0, -0.6);
  abords(g, w, d, { skin: false, centre: 'feu', pins: true, seed: 13 });
  return I;
}

/** camping niveau 3 : la réception (comptoir, plan du camping, tentes à installer) */
export function campReceptionInterior(island) {
  const g = room(9, 7, [0xc08557, 0xba7c51, 'plain'], [0xa66c46, 0x875338], 3.2, true),
    I = make('camping', 'camping', 9, 7, g);
  I.npc = reception(g, I, 0, -2.2, 8015920, 13144666, 3);
  const cedar = M(0x653a2a),
    pine = M(0x355d4a),
    oak = M(0xbb8354),
    linen = M(0xffebbe);
  for (let k = 0; k < 13; k++) {
    let y = 0.1 + k * 0.245;
    g.add(box(k % 2 ? oak : M(0xb37b50), 0, y, -3.45, 9, 0.232, 0.101));
    for (let v of [-1, 1]) g.add(box(k % 2 ? oak : M(0xb37b50), v * 4.44, y, 0, 0.1, 0.232, 7));
  }
  for (let x of [-4.3, -1.23, 1.28, 4.3]) g.add(box(cedar, x, 1.58, -3.28, 0.17, 3.16, 0.19));
  let map = canvasPlane(2.3, 1.49, 512, (H, w, k) => {
    let fence = island?.solids.filter((c) => c.tag === 'campPerimeter');
    if (fence?.length) {
      let X = Math.min(...fence.map((x) => x.x0)),
        Z = Math.min(...fence.map((st) => st.z0)),
        dx = Math.max(...fence.map((rk) => rk.x1)) - X,
        dz = Math.max(...fence.map((o) => o.z1)) - Z,
        k_ = Math.min((w - 38) / dx, (k - 38) / dz);
      H.fillStyle = '#f8eaca';
      H.fillRect(0, 0, w, k);
      H.translate((w - dx * k_) / 2, (k - dz * k_) / 2);
      H.scale(k_, k_);
      H.translate(-X, -Z);
      H.fillStyle = '#b6ce89';
      H.fillRect(X, Z, dx, dz);
      H.fillStyle = '#775333';
      for (let v of fence) H.fillRect(v.x0, v.z0, Math.max(0.22, v.x1 - v.x0), Math.max(0.22, v.z1 - v.z0));
      let hut = island.buildings.find((o) => o.kind === 'camping').group.position;
      H.fillStyle = '#be6541';
      H.fillRect(hut.x - 2, hut.z - 1.5, 4, 3);
      H.fillStyle = '#fff6d8';
      H.font = 'bold .7px Arial';
      H.textAlign = 'center';
      H.fillText('Accueil', hut.x, hut.z + 0.24);
      for (let ob of island.objs.values()) {
        let { x, z } = ob.mesh.position;
        if (x < X || x > X + dx || z < Z || z > Z + dz) continue;
        H.fillStyle = /tente|tipi/.test(ob.k) ? '#226257' : '#d89845';
        H.beginPath();
        H.moveTo(x, z - 0.72);
        H.lineTo(x + 0.72, z + 0.5);
        H.lineTo(x - 0.72, z + 0.5);
        H.fill();
      }
      return;
    }
    H.fillStyle = '#dfebbd';
    H.fillRect(0, 0, w, k);
    H.lineWidth = 35;
    H.strokeStyle = '#81b7c1';
    H.beginPath();
    H.moveTo(20, 0);
    H.bezierCurveTo(180, 80, -80, 211, 118, k);
    H.stroke();
    H.lineWidth = 16;
    H.strokeStyle = '#e1ae6d';
    H.beginPath();
    H.moveTo(270, k);
    H.lineTo(270, 165);
    H.lineTo(414, 165);
    H.lineTo(414, 84);
    H.moveTo(270, 165);
    H.lineTo(148, 165);
    H.stroke();
    for (let x of [140, 270, 403])
      for (let y of [95, 240]) {
        H.beginPath();
        H.moveTo(x - 31, y + 12);
        H.lineTo(x, y - 38);
        H.lineTo(x + 31, y + 12);
        H.fillStyle = y < 150 ? '#9e5636' : '#33745d';
        H.fill();
        H.fillStyle = '#ffedba';
        H.fillRect(x - 6, y - 9, 12, 21);
      }
    for (let plan = 0; plan < 36; plan++) {
      H.fillStyle = ['#567d46', '#689658', '#537859'][plan % 3];
      H.beginPath();
      H.arc(25 + plan * 13, 15 + 9 * Math.sin(plan), 14, 0, 7);
      H.fill();
    }
    H.fillStyle = '#644632';
    H.font = 'bold 23px Georgia';
    H.fillText('Accueil', 287, k - 21);
  });
  map.position.set(-2.72, 1.98, -3.23);
  g.add(box(cedar, -2.72, 1.98, -3.31, 2.52, 1.68, 0.105), map);
  let sign_ = sign('Plan du camping', 1.59);
  sign_.position.set(-2.72, 2.98, -3.18);
  g.add(sign_);
  g.add(rbox(cedar, 2.81, 0.06, -2.92, 2.28, 2.21, 0.68, 0.038), rbox(oak, 2.81, 2.26, -2.92, 2.42, 0.095, 0.8, 0.04));
  for (let i of [-1, 1]) {
    g.add(
      box(oak, 2.81 + i * 0.5, 1.14, -2.56, 0.94, 2, 0.07),
      box(pine, 2.81 + i * 0.5, 1.42, -2.509, 0.78, 1.12, 0.038),
      sph(M(0xe4b365), 2.81 + i * 0.134, 0.85, -2.46, 0.06),
    );
    for (let j1 = 0; j1 < 5; j1++) g.add(box(cedar, 2.81 + i * 0.5, 0.31 + j1 * 0.09, -2.51, 0.76, 0.019, 0.02));
  }
  I.solids.push({ x0: 1.6, x1: 4, z0: -3.5, z1: -2.45 });
  I.benches = [];
  const palm = pottedPalm();
  (palm.position.set(-3.8, 0, 2.4), g.add(palm), I.solids.push({ x0: -4.1, x1: -3.5, z0: 2.1, z1: 2.7 }));
  {
    const o = M(11051156, 0.9);
    g.add(rbox(cedar, -4.2, 0, -1.2, 0.7, 1.53, 1.6, 0.05), rbox(oak, -4.2, 1.54, -1.2, 0.84, 0.105, 1.72, 0.04));
    for (let i = 0; i < 6; i++)
      (g.add(box(i % 2 ? oak : cedar, -4.15, 0.135 + i * 0.243, -0.382, 0.59, 0.22, 0.036)),
        g.add(box(M(2759188, 0.9), -3.86, 0.45, -1.2, 0.04, 0.6, 0.8)),
        g.add(rbox(M(6964784, 0.7), -4.15, 1.4, -1.2, 0.85, 0.1, 1.8, 0.03)));
    for (let t = 0; t < 3; t++) {
      // flamme en cône orangé et cœur jaune, sans éclairage (avec l'éclairage doux, les boules sortaient roses)
      const cols = new THREE.Mesh(new THREE.ConeGeometry(0.07 + (t % 2) * 0.02, 0.3 + (t === 1 ? 0.12 : 0), 10), new THREE.MeshBasicMaterial({ color: 0xff7414 }));
      cols.position.set(-3.74, 0.32 + (t === 1 ? 0.05 : 0), -1.2 + (t - 1) * 0.13);
      const coeur = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 8), new THREE.MeshBasicMaterial({ color: 0xffd040 })); coeur.position.y = -0.05; cols.add(coeur);
      ((cols.name = 'flame'), g.add(cols));
    }
    // 23/12 (7.6) : la cheminée était un coffre en bois avec une lueur ; les flammes étaient cachées dans le coffre.
    // Entourage de pierres rondes, âtre sombre, bûches et braises devant, pierre de foyer au sol ; flammes ramenées devant.
    {
      const pierres = [M(0x9a948a, 0.9), M(0x8a847a, 0.9), M(0xaaa398, 0.9), M(0x7e786e, 0.9)];
      let q = 0;
      for (let y = 0.12; y < 1.3; y += 0.17) for (let z = -1.95; z <= -0.45; z += 0.19) {
        const inOpen = y < 0.86 && Math.abs(z + 1.2) < 0.42; if (inOpen) continue;
        g.add(sph(pierres[q++ % 4], -3.82, y + ((q * 7) % 3) * 0.01, z + ((q * 5) % 3 - 1) * 0.02, 0.05, 0.085 + (q % 3) * 0.01, 0.1 + (q % 2) * 0.012));
      }
      g.add(box(M(0x2a1a14, 0.95), -3.83, 0.45, -1.2, 0.03, 0.82, 0.84));                      // âtre sombre
      for (const [dz, r] of [[-0.12, 0.3], [0.12, -0.3]]) { const b = cyl(M(0x6a4428, 0.9), 0, 0, 0, 0.055, 0.6, 0.06, 9); b.rotation.set(Math.PI / 2, r, 0); b.position.set(-3.74, 0.14, -1.2 + dz); g.add(b); }   // bûches croisées
      g.add(sph(new THREE.MeshBasicMaterial({ color: 0xc8380c }), -3.74, 0.1, -1.2, 0.18, 0.04, 0.22));   // braises
      g.add(rbox(M(0x8e887e, 0.85), -3.55, 0, -1.2, 0.55, 0.05, 1.5, 0.03));                   // pierre de foyer
    }
    I.solids.push({ x0: -4.5, x1: -3.3, z0: -2, z1: -0.4 });
    const W = new THREE.PointLight(16748608, 3, 5, 1.6);
    (W.position.set(-3.5, 0.6, -1.2), g.add(W), g.add(posé(tapisRond(1.3, [0xe9d3a8, 0xa84e2a, 0x3f6e48, 0xe8a23a]), -2.55, 1.3)));
    for (const [k, f, ry] of [
      [-2.55, 0.18, 0],
      [-1.42, 1.3, -Math.PI / 2],
    ]) {
      const x = objDef('f_armchair_pillows').make();
      x.scale.setScalar(0.85);
      x.userData.furn = { id: 'fauteuil' };
      I.benches.push(x);
      (x.position.set(k, 0, f),
        (x.rotation.y = ry),
        (x.name = 'seat_fauteuil'),
        g.add(x),
        I.solids.push({ x0: k - 0.45, x1: k + 0.45, z0: f - 0.45, z1: f + 0.45 }));
    }
    (g.add(cyl(cedar, -2.55, 0, 1.3, 0.28, 0.4), cyl(oak, -2.55, 0.4, 1.3, 0.46, 0.085), cyl(linen, -2.55, 0.485, 1.3, 0.089, 0.136)),
      I.solids.push({ x0: -3, x1: -2.1, z0: 0.99, z1: 1.61 }));
  }
  {
    const o = new THREE.Group();
    o.add(rbox(M(9067062, 0.7), 0, 0, 0, 0.7, 1.3, 0.3, 0.03));
    for (let x = 0; x < 3; x++)
      for (let z = 0; z < 3; z++) {
        const b = box(M([9097338, 16765024, 6992096, 15761266][(x + z) % 4], 0.7), -0.22 + z * 0.22, 0.4 + x * 0.33, 0.16, 0.18, 0.26, 0.02);
        ((b.rotation.x = -0.2), o.add(b));
      }
    (o.position.set(3.6, 0, 2.6), g.add(o), I.solids.push({ x0: 3.2, x1: 4, z0: 2.4, z1: 2.8 }));
    for (const [r, k] of [
      [1, 15253568],
      [2.2, 4881104],
    ]) {
      const t = miniTent(k); // petite tente canadienne d'exposition (avant : pyramide)
      ((t.rotation.y = 0), t.position.set(r, 0, 2.9), g.add(t), I.solids.push({ x0: r - 0.4, x1: r + 0.4, z0: 2.5, z1: 3.3 }));
    }
    const col = canvasPlane(1.6, 1, 256, (x, c, H) => {
      ((x.fillStyle = '#b8875a'), x.fillRect(0, 0, c, H));
      for (let ch = 0; ch < 6; ch++) {
        const y = 14 + (ch % 3) * 80,
          sz = 12 + Math.floor(ch / 3) * 60;
        ((x.fillStyle = '#fff'),
          x.fillRect(y, sz, 70, 52),
          (x.fillStyle = ['#7ac0e0', '#8ad07a', '#f0c070', '#e0a0c0', '#9ad8b0', '#f0a070'][ch]),
          x.fillRect(y + 4, sz + 4, 62, 36),
          (x.fillStyle = '#5a8a4a'),
          x.beginPath(),
          x.moveTo(y + 4, sz + 40),
          x.lineTo(y + 30, sz + 18),
          x.lineTo(y + 66, sz + 40),
          x.fill());
      }
    });
    (col.position.set(4.46, 1.7, -0.5), (col.rotation.y = -Math.PI / 2), g.add(col));
    // (22/12) plus de lanternes pendues au plafond : remplacées par des appliques murales dans dressCampReception
  }
  dressCampReception(g, (x0, x1, z0, z1) => I.solids.push({ x0, x1, z0, z1 }));
  abords(g, 9, 7, { hgt: 3.2, skin: false, centre: 'feu', pins: true, seed: 17 });
  return I;
}

/** matière vue de près (bois veiné, marbre, tissu, métal brossé, enduit) pour tout le décor sans image d'un intérieur.
 *  Nom gardé (appelé par game.ts à chaque entrée) ; le travail est fait par detailler() de grain.ts (23/12). */
export function woodify(root: THREE.Object3D) { detailler(root); }

/** modèle Blender enveloppé dans un groupe : on peut le tourner/placer sans casser sa rotation d'origine */
export function wrapM(name: string) {
  // modèle recentré et posé au sol ; squelettes : teinte d'os patinée (couleurs par sommet)
  const g = new THREE.Group(), m = rawModel(name), box = new THREE.Box3().setFromObject(m), mid = box.getCenter(new THREE.Vector3());
  m.position.set(-mid.x, 0.035 - box.min.y, -mid.z);
  if (name.startsWith('SKEL_')) m.traverse((obj: any) => {
    if (!obj.isMesh) return; const mat = obj.material; if (mat.color?.getHex() < 0x302010) return;
    if (!obj.geometry.attributes.color) { const p = obj.geometry.attributes.position, arr = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), v = 0.7 + 0.12 * Math.sin(x * 11 + y * 15 - z * 9) + 0.09 * Math.sin(x * 55 + z * 28) + 0.085 * Math.sin(y * 131 - z * 55 + i * 0.052); arr.set([v, v * 0.94, v * 0.81], 3 * i); }
      obj.geometry.setAttribute('color', new THREE.BufferAttribute(arr, 3)); }
    obj.material = new THREE.MeshStandardMaterial({ color: name.endsWith('stego') ? 0xbe835a : name.endsWith('brachio') ? 0xd4b68e : 0xd9ad76, vertexColors: true, roughness: 0.48, metalness: 0.14 });
  });
  g.add(m); g.name = name; return g;
}

// --- ajouts reportés depuis le HTML (21/12) ---
/** buste de couturière qui porte le VRAI vêtement du jeu (le même que sur la joueuse) : corps en lin crème,
 *  sans tête ni jambes, sur un pied en bois (7.1). Origine au sol. */
export const FORM_COL: Record<string, [number, number, string]> = {
  hoodie: [0x6aa3d2, 0xf2e4c8, 'uni'], hawaii: [0xf07f72, 0xfff3d6, 'fleurs'], kimono: [0x3c4f86, 0xf2c0c8, 'fleurs'], coat: [0xb0443a, 0x5a3a2a, 'uni'],
  shirt: [0xa8c8e8, 0xffffff, 'vichy'], skirtset: [0xc85a6a, 0xfff3e0, 'vichy'],
  raincoat: [0xf2c43a, 0xffffff, 'uni'], dress: [0x86a874, 0xffffff, 'pois'], sweater: [0xeab345, 0xf2e4c8, 'uni'], tshirt: [0x9ccbe0, 0xffffff, 'rayures'], overalls: [0x5a7fb0, 0xf0705f, 'uni'],
};
export function dressForm(kind: string, scale = 1.25) {
  const g = new THREE.Group(), [c1, c2, pat] = FORM_COL[kind] ?? [0xc04b48, 0xffffff, 'uni'];
  const t = new Toy({ species: 'panda' }); const skin = new Set<THREE.Object3D>(); t.root.traverse((o) => skin.add(o));
  t.addOutfit(kind, c1, c2, pat);
  const linen = M(0xeadbc0, 0.85), woodF = M(0xaf7847, 0.5);
  t.head.visible = false; t.legL.visible = false; t.legR.visible = false; t.tail.visible = false;
  t.root.traverse((o: any) => { if (o.isMesh && skin.has(o)) o.material = linen; });
  t.root.scale.setScalar(scale); t.root.position.y = 0.62; g.add(t.root);
  const top = 0.62 + 0.5 * scale;
  g.add(cyl(woodF, 0, top - 0.02, 0, 0.035, 0.05), sph(woodF, 0, top + 0.04, 0, 0.04));                 // bouchon du cou
  g.add(cyl(woodF, 0, 0.04, 0, 0.022, 0.62 + 0.16 * scale), cyl(woodF, 0, 0.0, 0, 0.17, 0.045, 0.2, 14));   // pied
  for (const a of [0, 2.1, 4.2]) { const l = cyl(woodF, Math.sin(a) * 0.1, 0.03, Math.cos(a) * 0.1, 0.014, 0.05); g.add(l); }
  g.userData.form71 = kind; return g;
}

export function mannequin20(k, color) {
  const obj = new THREE.Group(),
    fabric = M(color ?? [0xc04b48, 0x35857d, 0xeabf62, 0x536aa0][k % 4]),
    band = M(0xffe6bf),
    wood = M(0xaf7847),
    dress = k % 3 === 1;
  obj.add(
    cyl(fabric, 0, -0.45, 0, 0.175, 0.397, 0.148, 18),
    sph(fabric, 0, -0.105, 0, 0.202, 0.084, 0.144),
    cyl(band, 0, -0.062, 0, 0.099, 0.039),
    cyl(wood, 0, -0.024, 0, 0.069, 0.08),
  );
  if (dress) obj.add(cyl(fabric, 0, -0.626, 0, 0.264, 0.36, 0.15, 18));
  for (let a of [-1, 1]) {
    let arm = cyl(fabric, 0, 0, 0, 0.076, k % 2 ? 0.33 : 0.191, 0.093, 14);
    arm.position.set(0.215 * a, k % 2 ? -0.225 : -0.15, 0);
    arm.rotation.z = a * 0.43;
    obj.add(arm);
  }
  for (let i = 0; i < 3; i++) obj.add(sph(band, 0, -0.104 - i * 0.083, 0.16, 0.017));
  obj.add(cyl(band, 0, -0.349, 0, dress ? 0.187 : 0.179, 0.031));
  obj.scale.z = 0.82;
  return obj;
}

export function shark20(size) {
  let g = new THREE.Group(),
    gray = M(0x456479, 0.52),
    belly = M(0xdce9ea, 0.61),
    black = M(0x162935),
    white = M(0xbdd2d7);
  const pts = [],
    col = [],
    idx = [],
    sections = [
      [-1.38, 0.054, 0.072, 0.07],
      [-1.08, 0.085, 0.104, 0.04],
      [-0.65, 0.145, 0.165, 0.018],
      [-0.16, 0.228, 0.255, 0],
      [0.22, 0.246, 0.253, 0.003],
      [0.51, 0.196, 0.183, 0.015],
      [0.74, 0.139, 0.108, 0.028],
      [0.9, 0.05, 0.055, 0.04],
      [0.925, 0.003, 0.012, 0.04],
    ];
  sections.forEach(([z, w, h, dy], i) => {
    for (let k = 0; k < 24; k++) {
      let a = (k * Math.PI) / 12,
        y = Math.sin(a);
      pts.push(w * Math.cos(a), dy + h * y, z);
      let color = new THREE.Color(0x304960).lerp(new THREE.Color(0x8eabba), Math.min(1, (1 - y) * 0.72));
      if (y < -0.22) color.set(0xd7e3df);
      col.push(color.r, color.g, color.b);
      let f = i * 24 + k,
        t = i * 24 + ((k + 1) % 24);
      if (i) idx.push(f - 24, t - 24, f, t - 24, t, f);
    }
  });
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48 })));
  function fin(points) {
    let shape = new THREE.Shape();
    (shape.moveTo as any)(...(points[0] as any));
    for (let p of points.slice(1)) (shape.lineTo as any)(...(p as any));
    shape.closePath();
    let m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelThickness: 0.006, bevelSize: 0.009, bevelSegments: 2 }), gray);
    m.rotation.y = -Math.PI / 2;
    g.add(m);
    return m;
  }
  fin([
    [0.16, 0.205],
    [-0.17, 0.57],
    [-0.195, 0.35],
    [-0.29, 0.21],
  ]);
  fin([
    [-0.81, 0.123],
    [-0.96, 0.237],
    [-0.96, 0.1],
  ]);
  fin([
    [-1.18, 0.08],
    [-1.79, 0.57],
    [-1.64, 0.225],
    [-1.46, 0.06],
    [-1.63, -0.225],
    [-1.36, -0.09],
  ]);
  for (let side of [-1, 1]) {
    let wing = fin([
      [0.27, 0],
      [-0.26, 0.515],
      [-0.11, 0.16],
      [-0.19, 0],
    ]);
    wing.rotation.order = 'ZYX';
    wing.rotation.z = side * 1.86;
    wing.position.set(side * 0.165, -0.078, 0);
    g.add(sph(black, 0.152 * side, 0.052, 0.695, 0.026, 0.027, 0.039), sph(white, 0.174 * side, 0.064, 0.709, 0.007));
    for (let i = 0; i < 5; i++) {
      let b = sph(black, side * (0.231 - i * 0.008), -0.019, 0.254 + 0.046 * i, 0.007, 0.072, 0.007);
      b.rotation.x = -0.18;
    }
  }
  g.add(sph(black, 0, -0.067, 0.703, 0.134, 0.009, 0.038));
  g.scale.setScalar(size);
  return g;
}

export function tunnel20(e, c, r, stock) {
  const water = new THREE.MeshStandardMaterial({
      color: 0x188caa,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      roughness: 0.19,
      side: THREE.DoubleSide,
    }),
    steel = M(0x24445a, 0.34),
    light = M(0x8cdbe2, 0.3, { emissive: 0x296776 }),
    sand = M(0xa6bcb5);
  const tx = -26.7;
  for (let side of [-1, 1]) {
    let z = side * 3.93;
    e.add(
      box(water, tx, 2.38, z, 9.96, 4.76, 4.52),
      box(sand, tx, 0.14, z, 9.96, 0.28, 4.5),
      box(steel, tx, 0.26, side * 1.685, 10, 0.51, 0.09),
      box(light, tx, 0.54, side * 1.685, 10, 0.05, 0.08),
    );
    c(tx - 5, tx + 5, z - 2.27, z + 2.27);
    if (side === 1) {
      // sol du tunnel : reflets d'eau (caustiques) qui ondulent, comme la lumière qui traverse les bassins
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d')!;
      cx.fillStyle = '#000'; cx.fillRect(0, 0, 128, 128); cx.strokeStyle = 'rgba(140,230,240,0.9)'; cx.lineWidth = 1.5;
      const rr = (k: number) => ((Math.sin(k * 91.7) * 43758.5) % 1 + 1) % 1;
      for (let k = 0; k < 26; k++) { const x0 = rr(k) * 128, y0 = rr(k + 50) * 128, rad = 10 + rr(k + 99) * 16; for (const dx of [-128, 0, 128]) for (const dy of [-128, 0, 128]) { cx.beginPath(); for (let a = 0; a <= 6.3; a += 0.45) { const q = rad * (0.75 + 0.25 * Math.sin(a * 3 + k)); a === 0 ? cx.moveTo(x0 + dx + Math.cos(a) * q, y0 + dy + Math.sin(a) * q) : cx.lineTo(x0 + dx + Math.cos(a) * q, y0 + dy + Math.sin(a) * q); } cx.closePath(); cx.stroke(); } }
      const caus = new THREE.CanvasTexture(cv); caus.wrapS = caus.wrapT = THREE.RepeatWrapping; caus.repeat.set(3.4, 1.1);
      const floorM = new THREE.MeshStandardMaterial({ color: 0x24445a, roughness: 0.34, emissive: 0x3aa8b8, emissiveMap: caus, emissiveIntensity: 0.26 });
      e.add(box(floorM, -26.7, 0.013, 0, 10, 0.024, 3.28)); r.caustics20 = caus;
      for (let q of [-1, 1]) e.add(box(light, -26.7, 0.03, q * 1.41, 10, 0.012, 0.08));
      let pane = sign('Belvédère · Retour au hall', 2.4);
      pane.rotation.y = Math.PI / 2;
      pane.position.set(-34.82, 2.4, 0);
      e.add(pane);
      r.spots.push({ x: -34, z: 0, r: 0.84, kind: 'stairs', manual22: true, label: 'Retourner au hall', data: { x: -5.5, z: 0, txt: 'Hall du musée' } });
    }
    let reef = new THREE.Group();
    reef26(reef, tx, 0, 9.87, side < 0, true);
    reef.position.set(0, -0.65, side * 4.8);
    reef.scale.y = side === 1 ? 1 : 1.39;   // bassin côté caméra plus bas : on voit le tunnel et la joueuse à travers
    e.add(reef);
  }
  e.add(box(water, tx, 4.01, 0, 9.96, 1.46, 3.34));
  for (let i = 0; i < 6; i++) {
    let x = tx - 4.96 + i * 1.984;
    for (let sign of [-1, 1]) e.add(cyl(steel, x, 0, sign * 1.63, 0.068, 1.6));
    let rim = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.074, 8, 36, Math.PI), steel);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(x, 1.6, 0);
    e.add(rim);
  }
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 9.95, 32, 1, true, 0, Math.PI), water);
  glass.rotation.z = Math.PI / 2;
  glass.position.set(tx, 1.6, 0);
  e.add(glass);
  let plaque = sign('Tunnel du grand large', 3.3);
  plaque.position.set(-21.61, 3.62, 0);
  plaque.rotation.y = Math.PI / 2;
  e.add(plaque);
  for (let k = 0; k < stock.length; k++) {
    let fish = stock[k],
      o = fishMesh({ ...fish.look, id: fish.id }, Math.min(fish.size, 2.4)),
      j = k >> 1,
      // 22/12 : chaque poisson a son couloir (profondeur dans le bassin × hauteur), pour que deux poissons ne se traversent plus
      z = (k % 2 ? -1 : 1) * (3.35 + (j % 3) * 0.55);
    o.position.set(tx, 1.66, z);
    o.name = 'swim2';
    o.userData = { cx: tx, cz: z, rx: 3.26, rz: 0.2, y: 1.45 + (Math.floor(j / 3) % 4) * 0.52, ph: k, sp: 0.32, off: 0 };
    e.add(o);
    r.spots.push({ x: tx - 4 + (k % 7) * 1.25, z: Math.sign(z) * 1.2, r: 0.65, kind: 'exhibit', label: fish.name + ' · Grand large' });
  }
  let sharks = [shark20(1.1), shark20(0.93)];
  e.add(...sharks);
  // colonnes de bulles qui montent du récif (petites perles blanches opaques)
  const bubM = M(0xe8fbff, 0.15, { emissive: 0x3a8a98 }), bubbles: THREE.Mesh[] = [];
  for (const [bx, bz] of [[tx - 3.6, -4.6], [tx + 1.2, -3.4], [tx + 3.9, 4.9], [tx - 1.5, 3.6]])
    for (let q = 0; q < 7; q++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.035 + (q % 3) * 0.012, 8, 6), bubM); b.userData.b20 = { x: bx, z: bz, ph: q / 7 }; bubbles.push(b); e.add(b); }
  r.animate20 = (t) => {
    if (r.caustics20) { r.caustics20.offset.set(t * 0.03, Math.sin(t * 0.4) * 0.05); }
    for (const b of bubbles) { const B = b.userData.b20, u = (t * 0.16 + B.ph) % 1; b.position.set(B.x + Math.sin(t * 2 + B.ph * 9) * 0.05, 0.4 + u * 4.2, B.z); }
    sharks.forEach((v, k) => {
      let a = t * 0.228 + k * Math.PI;
      v.position.set(tx + 3.03 * Math.sin(a), 3.91 + 0.1 * Math.sin(a * 2), 4.56 * Math.cos(a));
      v.rotation.y = Math.atan2(3.03 * Math.cos(a), -4.56 * Math.sin(a));
      v.rotation.z = 0.074 * Math.sin(a);
    });
  };
  r.animate20(0);
  r.spots.push({ x: -22.3, z: 0, r: 0.84, kind: 'exhibit', label: 'Requins du tunnel · Résidents du bassin marin' });
}

export function reef26(group, x, z, w, sea, tunnel = false) {
  let seed = sea ? 286 : 153,
    rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let coords = [],
    rgb = [],
    idx = [],
    tau = Math.PI * 2;
  function surface(c, n, m, fn) {
    let at = coords.length / 3,
      base = new THREE.Color(c);
    for (let row = 0; row <= m; row++)
      for (let col = 0; col <= n; col++) {
        let [X, Y, Z, k] = fn(col / n, row / m);
        coords.push(X, Y, Z);
        rgb.push(base.r * k, base.g * k, base.b * k);
        if (row && col) {
          let i = at + row * (n + 1) + col;
          idx.push(i - n - 2, i - 1, i, i - n - 2, i, i - n - 1);
        }
      }
  }
  function rock(X, Y, Z, r, h, c) {
    let phase = rand() * 6;
    surface(c, 14, 9, (q, v) => {
      let a = tau * q,
        t = Math.PI * (v - 0.5),
        s = r * Math.pow(Math.max(0, Math.cos(t)), 0.61) * (1 + 0.12 * Math.sin(3 * a + phase) + 0.057 * Math.cos(a * 5 + t * 4));
      return [
        X + s * Math.cos(a) + v * r * 0.14,
        Y + h * Math.sin(t) * (0.91 + 0.075 * Math.cos(a * 4 + phase)),
        Z + 0.71 * s * Math.sin(a),
        (0.51 + 0.57 * v) * (0.81 + 0.19 * rand()),
      ];
    });
  }
  function twig(X, Y, Z, H, a, c, depth) {
    let L = Math.sin(a) * H,
      B = Math.cos(a) * H;
    surface(c, 6, 4, (q, v) => {
      let r = H * (0.135 - 0.115 * v);
      return [X + L * v + r * Math.cos(q * tau), Y + B * v - r * Math.sin(a) * Math.cos(q * tau), Z + r * Math.sin(q * tau), 0.6 + v * 0.78];
    });
    if (depth)
      for (let k of [-1, 1]) {
        let t = k === 1 ? 0.87 : 0.65;
        twig(X + L * t, Y + B * t, Z, H * (0.58 + rand() * 0.23), a * 0.68 + k * (0.35 + rand() * 0.51), c, depth - 1);
      }
  }
  function grass(X, Y, Z, h, n) {
    for (let k = 0; k < n; k++) {
      let a = k * 2.4,
        H = h * (0.55 + rand() * 0.58),
        lean = 0.44 * Math.cos(a),
        r = 0.033 + 0.041 * rand();
      surface([0x319678, 0x68bf75, 0x136969, 0x449e96][k % 4], 2, 10, (q, v) => {
        let t = (q - 0.5) * 2 * r * Math.pow(Math.sin(Math.PI * v), 0.55);
        return [
          X + H * (v * lean + 0.079 * Math.sin(v * 7 + a) * v) + t,
          Y + H * v,
          Z + v * 0.17 * Math.sin(a) + Math.abs(t) * 0.5,
          0.36 + v * 0.71 + (q === 0.5 ? 0.24 : 0),
        ];
      });
    }
  }
  function fan(X, Y, Z, r, c) {
    for (let k = 0; k < 4; k++) {
      let R = r * (1 - k * 0.19),
        f = k * 0.7;
      surface(c, 30, 5, (q, v) => {
        let a = tau * q,
          s = v * R * (1 + 0.09 * Math.sin(7 * a + f));
        return [
          X + s * Math.cos(a),
          Y + k * r * 0.27 + v * v * r * (0.31 + 0.105 * Math.sin(a * 5 + f)),
          Z + s * 0.74 * Math.sin(a),
          v === 1 ? 1.58 : 0.35 + 0.56 * v,
        ];
      });
    }
  }
  let floor = sea ? 0xd4c699 : 0x9f8969;
  surface(floor, 140, 21, (q, v) => [
    x + (q - 0.5) * (w - 0.08),
    0.666 + 0.024 * Math.sin(q * 45 + v * 5) + 0.043 * (1 - v) - 0.054 * v ** 20,
    z + (v - 0.5) * (sea ? 1.86 : 1.55),
    0.88 + 0.1 * Math.sin(q * 42 + v * 11) + 0.09 * rand(),
  ]);
  for (let j = 0; j < 90; j++)
    rock(x + (rand() - 0.5) * (w - 0.36), 0.681, z + (rand() - 0.5) * 1.33, 0.012 + rand() * 0.047, 0.01 + 0.023 * rand(), j % 2 ? 0x968577 : 0xc2b098);
  for (let [pos, size] of [
    [-0.413, 0.85],
    [-0.231, 1.05],
    [-0.083, 0.4],
    [0.151, 0.78],
    [0.302, 1.14],
    [0.416, 0.51],
  ]) {
    let X = x + w * pos,
      H = size * 0.68,
      Z = z - 0.209;
    rock(X, 0.69, Z, 0.736, H, sea ? 0x345076 : 0x485c57);
    rock(X - 0.34, 0.69, Z + 0.31, 0.45, H * 0.65, sea ? 0x48597a : 0x58675a);
    rock(X + 0.34, 0.69, Z + 0.34, 0.325, H * 0.47, sea ? 0x243b59 : 0x4a514b);
    grass(X - 0.45, 0.68, z - 0.47, H * (sea ? 1.35 : 1.88), sea ? 5 : 12);
    if (sea) {
      for (let k = -2; k <= 2; k++) twig(X, 0.68 + H * 0.69, Z, H * 0.45, k * 0.38, pos < 0 ? 0xff8167 : 0xf099ac, 3);
      fan(X - 0.27, 0.65 + H * 0.52, Z + 0.29, 0.303, pos > 0.2 ? 0x7d67dd : 0x299eaf);
      fan(X + 0.28, 0.67 + H * 0.37, Z + 0.35, 0.218, 0xf5a342);
      for (let j = 0; j < 9; j++) {
        let a = j * 2.4,
          s = 0.15 * rand(),
          l = 0.12 + 0.21 * rand();
        surface(j % 2 ? 0x855bd1 : 0x5b45bc, 10, 5, (q, v) => {
          let t = q * tau,
            b = v === 1 ? 0.032 : 0.044;
          return [
            X - 0.52 + Math.sin(a) * (s + 0.067 * v) + b * Math.cos(t),
            0.67 + l * (v === 1 ? 0.92 : v * 1.25),
            Z + 0.63 + s * Math.cos(a) + b * Math.sin(t),
            v === 1 ? 0.32 : 0.54 + v,
          ];
        });
      }
    } else {
      grass(X + 0.35, 0.68, Z + 0.49, 0.53, 8);
      grass(X - 0.18, 0.68, Z + 0.37, 0.37, 11);
    }
  }
  for (let m = 0; m < 17; m++) {
    let a = m * 2.39,
      X = x + w * (rand() - 0.5) * 0.91;
    if (Math.abs(X - x) < 0.69) continue;
    let Z = z + 0.49 + rand() * 0.138;
    if (!sea || m % 3 === 0) grass(X, 0.658, Z, 0.13 + rand() * 0.2, 6);
    else
      for (let j = 0; j < 7; j++) {
        let t = (j * tau) / 7,
          sz = 0.052 + 0.044 * rand();
        let X1 = X + 0.108 * Math.sin(t),
          Z1 = Z + 0.096 * Math.cos(t);
        surface(m % 2 ? 0xf57467 : 0x3782c8, 12, 6, (q, v) => {
          let r = sz * (v === 1 ? 0.36 : 0.74 + 0.38 * Math.sin(q * tau * 4) * v);
          return [X1 + r * Math.sin(q * tau), 0.655 + sz * (v === 1 ? 0.89 : v * 1.76), Z1 + r * Math.cos(q * tau), v === 1 ? 0.36 : v + 0.57];
        });
      }
  }
  let geo = new THREE.BufferGeometry();
  geo.setIndex(idx);
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(coords), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rgb), 3));
  geo.computeVertexNormals();
  let garden = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.89 }));
  garden.name = 'Jardin sous-marin';
  group.add(garden);
  if (sea && !tunnel) {
    let shoal = new THREE.Group();
    shoal.name = 'banc26';
    shoal.position.set(x, 1.94, z);
    group.add(shoal);
    let fish = realFish({ id: 'sardine', c: 0x264f83, c2: 0xb0e2fc }, 'fish');
    fish.updateMatrixWorld(true);
    let poses = [];
    for (let j = 0; j < 41; j++) {
      let t = j * 2.39996,
        q = new THREE.Group(),
        r = Math.sqrt(((j * 73) % 149) / 149),
        a = Math.sin(t) * r;
      q.position.set(1.05 * a, 0.56 * Math.cos(t) * r, 0.35 * Math.sin(j * 73.26) * Math.sqrt(1 - r * r));
      q.rotation.set(0.19 * Math.sin(t), 1.53 + 0.46 * Math.cos(t), -0.15 * a);
      q.scale.setScalar(0.29 + 0.085 * Math.cos(j * 16));
      q.updateMatrix();
      poses.push(q.matrix);
    }
    fish.children.forEach((part) => {
      if (!(part as any).isMesh) return;
      let pack = new THREE.InstancedMesh((part as any).geometry, (part as any).material, poses.length);
      poses.forEach((v, i) => pack.setMatrixAt(i, v.clone().multiply(part.matrix)));
      shoal.add(pack);
    });
  }
}

export function potAncien() {
  const a = new THREE.Group();
  (a.add(cyl(M(13137226, 0.8), 0, 0, 0, 0.3, 0.5, 0.23, 20)),
    a.add(cyl(M(11558970, 0.8), 0, 0.46, 0, 0.33, 0.07, 0.33, 20)),
    a.add(cyl(M(4861984, 0.9), 0, 0.5, 0, 0.28, 0.02, 0.28, 16)));
  const e = natureBush(Math.floor(Math.random() * 50));
  (e.scale.multiplyScalar(0.62), (e.position.y = 0.5), a.add(e));
  for (let t = 0; t < 4; t++) {
    const n = (t / 4) * Math.PI * 2 + 0.4,
      i = flowerClump([16747188, 16513264, 16765498, 14692410][t], t * 7 + 3, ['rose', 'cosmos', 'tulipe', 'rose'][t]);
    (i.scale.multiplyScalar(0.7), i.position.set(Math.cos(n) * 0.16, 0.72, Math.sin(n) * 0.16), a.add(i));
  }
  return a;
}
