import * as THREE from 'three';
import { M, box, cyl, rbox } from './props';
import { natureTree, natureBush, flowerClump } from './nature';
import { objDef } from './deco';
import { seasonOf } from '../core/data';
import { isNight } from './cosy';

// Abords des intérieurs (22/12, « trop de décor vide autour des bâtiments quand on est dedans ») :
// la caméra voit maintenant autour de la pièce coupée. Au lieu d'une pelouse plate et du noir,
// on montre le jardin du bâtiment : herbe texturée, façade extérieure des murs, allée de dalles,
// placette, lanternes, bancs, massifs de fleurs, buissons et une ceinture d'arbres qui ferme la vue.
// Rien de tout cela n'est solide : on ne peut de toute façon pas sortir de la pièce à pied.

const rnd = (s: number) => () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647);

let grassT: THREE.CanvasTexture | null = null;
function grassTex() {
  if (grassT) return grassT;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#7fb257';
  c.fillRect(0, 0, 128, 128);
  const r = rnd(5);
  // taches douces de teintes différentes, puis brins
  for (let k = 0; k < 40; k++) {
    c.fillStyle = ['#88bb5e', '#76a94f', '#8cc066', '#6f9f4a'][k % 4] + '88';
    c.beginPath();
    c.ellipse(r() * 128, r() * 128, 6 + r() * 14, 4 + r() * 10, r() * 3, 0, 7);
    c.fill();
  }
  for (let k = 0; k < 900; k++) {
    const x = r() * 128,
      y = r() * 128;
    c.strokeStyle = ['#9ccd70', '#6a9a45', '#a8d57c', '#5f8f40'][k % 4];
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (r() - 0.5) * 2.5, y - 2 - r() * 3);
    c.stroke();
  }
  grassT = new THREE.CanvasTexture(cv);
  grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping;
  grassT.colorSpace = THREE.SRGBColorSpace;
  return grassT;
}

let stoneT: THREE.CanvasTexture | null = null;
/** pierre de taille claire pour l'extérieur des murs */
function stoneTex() {
  if (stoneT) return stoneT;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#b9a98c';
  c.fillRect(0, 0, 128, 128);
  const r = rnd(9);
  for (let row = 0; row < 8; row++) {
    let x = row % 2 ? -12 : 0;
    while (x < 128) {
      const w = 22 + r() * 14;
      const v = 200 + Math.floor(r() * 30);
      c.fillStyle = `rgb(${v},${v - 12},${v - 32})`;
      c.fillRect(x + 1, row * 16 + 1, w - 2, 14);
      x += w;
    }
  }
  stoneT = new THREE.CanvasTexture(cv);
  stoneT.wrapS = stoneT.wrapT = THREE.RepeatWrapping;
  stoneT.colorSpace = THREE.SRGBColorSpace;
  return stoneT;
}

function put(g: THREE.Group, id: string, x: number, z: number, ry = 0) {
  const od = objDef(id);
  if (!od) return;
  const m = od.make();
  m.position.set(x, 0, z);
  m.rotation.y = ry;
  g.add(m);
}

export interface AbordsOpts {
  hgt?: number;
  sides?: boolean; // jardin et arbres sur les côtés et derrière (non pour le musée, dont les salles se suivent)
  back?: boolean;
  seed?: number;
  doorX?: number; // position de la porte (0 = milieu du mur avant)
  skin?: boolean; // parement de pierre sur l'extérieur des murs (non pour le chalet en rondins et la tente)
  centre?: 'fontaine' | 'feu'; // milieu de la placette
  pins?: boolean; // forêt de sapins (camping)
}

/** remplace la pelouse plate posée par room() par un vrai jardin autour de la pièce */
export function abords(g: THREE.Group, w: number, d: number, opts: AbordsOpts = {}) {
  const olds: THREE.Object3D[] = [];
  g.traverse((o) => o.name === 'lawn32' && olds.push(o));
  for (const o of olds) o.removeFromParent();
  const hgt = opts.hgt ?? 2.8,
    sides = opts.sides ?? true,
    back = opts.back ?? sides,
    r = rnd(opts.seed ?? Math.floor(w * 97 + d * 13));
  const season = seasonOf();
  const out = new THREE.Group();
  out.name = 'abords22';
  g.add(out);
  const front = d / 2 + 0.2,
    dx = opts.doorX ?? 0;
  // --- herbe texturée sous et autour de la pièce
  const gw = sides ? w + 90 : w + 12,
    gz0 = back ? -d / 2 - 45 : front - 0.2,
    gz1 = front + (sides ? 45 : 13);
  const gt = grassTex().clone();
  gt.needsUpdate = true;
  gt.repeat.set(gw / 4, (gz1 - gz0) / 4);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(gw, gz1 - gz0), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 }));
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(0, -0.07, (gz0 + gz1) / 2);
  grass.receiveShadow = true;
  out.add(grass);
  // --- façade extérieure des murs (pierre + soubassement) : quand la caméra tourne, plus de papier peint dehors
  const st = stoneTex();
  const skin = (len: number) => {
    const t = st.clone();
    t.needsUpdate = true;
    t.repeat.set(len / 2.2, hgt / 1.1);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  };
  const plinth = M(0x7d7062, 0.9),
    cap = M(0xd9cdb4, 0.7);
  const skinOn = opts.skin ?? true;
  if (back && skinOn) {
    out.add(box(skin(w + 0.5), 0, hgt / 2, -d / 2 - 0.23, w + 0.5, hgt, 0.04));
    out.add(box(plinth, 0, 0.2, -d / 2 - 0.27, w + 0.6, 0.4, 0.06));
    out.add(box(cap, 0, hgt + 0.04, -d / 2 - 0.1, w + 0.6, 0.08, 0.3));
  }
  if (sides && skinOn)
    for (const s of [-1, 1]) {
      out.add(box(skin(d + 0.5), s * (w / 2 + 0.23), hgt / 2, 0, 0.04, hgt, d + 0.5));
      out.add(box(plinth, s * (w / 2 + 0.27), 0.2, 0, 0.06, 0.4, d + 0.6));
      out.add(box(cap, s * (w / 2 + 0.1), hgt + 0.04, 0, 0.3, 0.08, d + 0.6));
    }
  // --- allée de dalles irrégulières jusqu'à une placette ronde
  const slab = M(0xd8cdb6, 0.9),
    slab2 = M(0xcabda2, 0.9);
  for (let k = 0; k < 6; k++) {
    const z = front + 0.55 + k * 0.78;
    for (const sx of [-1, 1]) {
      const s = rbox(k % 2 ? slab : slab2, dx + sx * 0.36 + (r() - 0.5) * 0.08, -0.06, z + (r() - 0.5) * 0.08, 0.62 + r() * 0.12, 0.05, 0.6, 0.06);
      s.rotation.y = (r() - 0.5) * 0.25;
      out.add(s);
    }
  }
  const plazaZ = front + 6.4;
  const plaza = cyl(slab2, dx, -0.06, plazaZ, 2.1, 0.05, 2.1, 28);
  out.add(plaza);
  out.add(cyl(M(0x9c8f7a, 0.9), dx, -0.07, plazaZ, 2.25, 0.04, 2.25, 28));
  if (opts.centre === 'feu') put(out, 'g_feu_de_camp', dx, plazaZ);
  else {
    // petite fontaine ronde au milieu de la placette
    out.add(cyl(M(0xcfc3aa, 0.7), dx, -0.02, plazaZ, 0.75, 0.38, 0.8, 20));
    out.add(cyl(M(0x6fb3c9, 0.2, { emissive: 0x1d5468, emissiveIntensity: 0.25 }), dx, 0.3, plazaZ, 0.66, 0.04, 0.66, 20));
    out.add(cyl(M(0xcfc3aa, 0.7), dx, 0.3, plazaZ, 0.09, 0.55, 0.13, 10));
    out.add(cyl(M(0xcfc3aa, 0.7), dx, 0.82, plazaZ, 0.26, 0.06, 0.12, 14));
  }
  // --- lanternes de part et d'autre de l'entrée, bancs autour de la placette
  put(out, 'g_lanterne_pierre', dx - 2.1, front + 1.5);
  put(out, 'g_lanterne_pierre', dx + 2.1, front + 1.5);
  const bench = opts.pins ? 'g_banc_rondin' : 'g_banc_fer_noir';
  put(out, bench, dx - 2.9, plazaZ, Math.PI / 2);
  put(out, bench, dx + 2.9, plazaZ, -Math.PI / 2);
  put(out, 'g_lampadaire_noir', dx - 2.6, plazaZ - 2.1);
  put(out, 'g_lampadaire_noir', dx + 2.6, plazaZ - 2.1);
  // --- massifs de fleurs devant le muret de façade, des deux côtés de la porte
  const cols = [0xf7a1b6, 0xfff09a, 0xffffff, 0xc9a2f2, 0xff9f7a, 0xf46a6a];
  const sp = ['tulipe', 'rose', 'cosmos', 'pensee', 'anemone', 'lys'];
  const bedM = M(0x6a4a33, 1);
  for (const s of [-1, 1]) {
    const x0 = 1.2,
      x1 = Math.min(w / 2 + 0.2 - s * dx, 9);
    out.add(box(bedM, dx + s * (x0 + x1) / 2, -0.04, front + 0.55, x1 - x0, 0.06, 0.6));
    for (let x = x0 + 0.25, k = 0; x < x1; x += 0.42, k++) {
      const f = flowerClump(cols[(k + (s > 0 ? 3 : 0)) % cols.length], k * 17 + (s > 0 ? 5 : 0), sp[k % sp.length]);
      f.position.set(dx + s * x, 0, front + 0.55 + (k % 2 ? 0.12 : -0.12));
      f.scale.multiplyScalar(0.8);
      out.add(f);
    }
  }
  // --- arbres et buissons : quelques modèles partagés, dessinés en « instances » (un seul envoi à la carte graphique
  //     par morceau de modèle) et en version allégée pour les arbres : beaucoup plus léger qu'un modèle complet par arbre.
  const protos = new Map<string, THREE.Object3D>(),
    placed = new Map<string, THREE.Matrix4[]>();
  const up = new THREE.Vector3(0, 1, 0);
  const place = (key: string, make: () => THREE.Object3D, x: number, z: number, sc: number) => {
    if (!protos.has(key)) protos.set(key, make());
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(up, r() * 6.28), new THREE.Vector3(sc, sc, sc));
    (placed.get(key) ?? placed.set(key, []).get(key)!).push(m);
  };
  const bush = (seed: number, x: number, z: number, sc = 1) => place('b' + (Math.abs(seed) % 4), () => natureBush(Math.abs(seed) % 4), x, z, sc);
  // buissons le long des murs extérieurs, haie basse au fond de la vue
  if (sides)
    for (const s of [-1, 1])
      for (let z = -d / 2 + 0.6, k = 0; z < front; z += 1.9, k++) {
        bush(k * 3 + (s > 0 ? 7 : 0), s * (w / 2 + 0.95), z, 0.85 + r() * 0.25);
        if (k % 2 === 0) {
          const f = flowerClump(cols[k % cols.length], k * 7 + 3, sp[(k + 2) % sp.length]);
          f.position.set(s * (w / 2 + 1.75), 0, z + 0.7);
          out.add(f);
        }
      }
  for (let x = -w / 2 - 6; x < w / 2 + 6; x += 1.8) {
    if (Math.abs(x - dx) < 1.6) continue; // l'allée continue au loin
    bush(Math.floor(x * 7 + 50), x, front + 11.5, 1);
  }
  // ceinture d'arbres qui ferme la vue (derrière, sur les côtés, aux coins de l'allée) : 3 modèles d'arbres validés, inchangés
  const tree = (x: number, z: number, k: number) => {
    const v = k % 3,
      kind = opts.pins ? (v === 0 ? 'round' : 'pine') : v === 0 ? 'cherry' : 'round';
    place('t' + kind + v, () => {
      const t = natureTree(kind, season, v * 7 + 3);
      // version allégée du modèle quand il en a une (niveau « lo » du LOD)
      let lod: any = null;
      t.traverse((o: any) => o.isLOD && !lod && (lod = o));
      return lod && lod.levels.length > 1 ? lod.levels[lod.levels.length - 1].object : t;
    }, x, z, 0.9 + r() * 0.25);
  };
  let k = 0;
  // deux rangées décalées : un vrai bois autour, la vue ne tombe plus dans le noir
  if (back)
    for (const [dz, step] of [[3.2, 3.6], [7.5, 5.4]] as const)
      for (let x = -w / 2 - 4 - dz; x <= w / 2 + 4 + dz; x += step) tree(x + (r() - 0.5), -d / 2 - dz - r(), k++);
  if (sides)
    for (const s of [-1, 1])
      for (const [off, step] of [[3.6, 3.8], [8, 5.6]] as const)
        for (let z = -d / 2 - 1; z < front + 12; z += step) tree(s * (w / 2 + off + r()), z + (r() - 0.5), k++);
  if (!sides) for (let x = -w / 2 - 4; x <= w / 2 + 4; x += 5.2) if (Math.abs(x - dx) > 7) tree(x + (r() - 0.5), front + 5 + r() * 2, k++);
  for (const s of [-1, 1]) {
    tree(dx + s * Math.min(w / 2 + 1.5, 8), front + 3.6, k++);
    tree(dx + s * 5.5, front + 13.5, k++);
    tree(dx + s * 9.5, front + 14.5, k++);
  }
  for (const [key, list] of placed) {
    const proto = protos.get(key)!;
    proto.position.set(0, 0, 0);
    proto.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(proto.matrixWorld).invert();
    proto.traverse((o: any) => {
      if (!o.isMesh || !o.visible) return;
      const rel = inv.clone().multiply(o.matrixWorld);
      const im = new THREE.InstancedMesh(o.geometry, o.material, list.length);
      list.forEach((m, n) => im.setMatrixAt(n, m.clone().multiply(rel)));
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = o.castShadow;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      im.name = 'inst_' + key;
      out.add(im);
    });
  }
  // la nuit, le jardin s'assombrit et bleuit comme dehors (l'intérieur reste éclairé) ; lanternes et lampadaires gardent leur lueur
  if (isNight()) {
    const tint = new THREE.Color(0.34, 0.4, 0.62),
      done = new Map<THREE.Material, THREE.Material>();
    out.traverse((o: any) => {
      if (!o.isMesh) return;
      const one = (m: any) => {
        if (!m || !m.color) return m;
        let c = done.get(m);
        if (!c) {
          c = m.clone();
          // ce qui luit (verre des lanternes, lampadaires) n'est pas assombri : il brille davantage la nuit
          if (m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.9 && (m.emissiveIntensity ?? 1) > 0.3) (c as any).emissiveIntensity = Math.max(1.4, (m.emissiveIntensity ?? 1) * 2.5);
          else (c as any).color.multiply(tint);
          done.set(m, c!);
        }
        return c;
      };
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    });
  }
  return out;
}
