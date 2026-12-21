// Tente des services (Mme Brindille) : pavillon de fête rayé sur plancher rond, intérieur chaleureux.
import * as THREE from 'three';
import { M, sph, box, cyl } from './props';
import { model } from './models';
import { sign } from './deco';

const TEAL = 0x3fa98c, CREAM = 0xfff4dc, CORAL = 0xf0785f, GOLD = 0xf6c04a, WOOD = 0xb07a4a, WOOD_D = 0x7a4f2e;

export function plankTex(c1 = '#c99462', c2 = '#a8764a', n = 8) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d')!;
  x.fillStyle = c1; x.fillRect(0, 0, 256, 256);
  const h = 256 / n;
  for (let j = 0; j < n; j++) {
    const sh = (Math.sin(j * 12.9) * 0.5 + 0.5) * 0.12; x.fillStyle = `rgba(80,40,10,${sh})`; x.fillRect(0, j * h, 256, h);
    x.fillStyle = c2; x.fillRect(0, j * h, 256, 2.5);
    const off = (j * 97) % 256; x.fillRect(off, j * h, 2.5, h); x.fillRect((off + 128) % 256, j * h, 2.5, h);
    x.strokeStyle = 'rgba(90,50,20,.12)'; x.lineWidth = 1; for (let k = 0; k < 3; k++) { x.beginPath(); const y = j * h + 6 + k * (h / 3.5); x.moveTo(0, y); x.bezierCurveTo(80, y + 3, 170, y - 3, 256, y + 1); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** tissu rayé (texture) : bandes verticales, léger tissage */
function stripeTex(a: number, b: number, n: number) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const x = cv.getContext('2d')!; const hx = (c: number) => '#' + c.toString(16).padStart(6, '0');
  const w = 512 / n; for (let i = 0; i < n; i++) { x.fillStyle = hx(i % 2 ? b : a); x.fillRect(i * w, 0, w + 1, 64); }
  x.fillStyle = 'rgba(255,255,255,.06)'; for (let j = 0; j < 64; j += 3) x.fillRect(0, j, 512, 1);
  x.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 512; i += 3) x.fillRect(i, 0, 1, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
function lantern(glow = true) {
  const g = new THREE.Group();
  g.add(cyl(M(0x3a2a22, 0.5), 0, 0.26, 0, 0.09, 0.04, 0.11, 8));
  g.add(cyl(M(0xffe6a0, 0.3, { emissive: 0xffb84a, emissiveIntensity: glow ? 1.4 : 0.3, transparent: true, opacity: 0.92 }), 0, 0.02, 0, 0.1, 0.24, 0.1, 8));
  g.add(cyl(M(0x3a2a22, 0.5), 0, 0, 0, 0.11, 0.03, 0.11, 8));
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12), M(0x3a2a22, 0.5)); r.position.y = 0.34; g.add(r);
  return g;
}
function bunting(a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number) {
  const g = new THREE.Group(); const cols = [CORAL, GOLD, 0x6cc4d8, CREAM, 0x8fd07a];
  const pts: THREE.Vector3[] = []; for (let k = 0; k <= 20; k++) { const t = k / 20; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; pts.push(p); }
  const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.01, 4), M(0x6b4a2e)); g.add(line);
  const tri = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.09, 0, 0), new THREE.Vector3(0.09, 0, 0), new THREE.Vector3(0, -0.2, 0)]); tri.computeVertexNormals();
  for (let k = 1; k < n; k++) { const t = k / n; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; const f = new THREE.Mesh(tri, M(cols[k % cols.length], 0.7, { side: THREE.DoubleSide })); f.position.copy(p); f.lookAt(p.clone().add(new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3(0, 1, 0)))); g.add(f); }
  return g;
}
function potPlant(s = 1) {
  const g = new THREE.Group(); g.add(cyl(M(0xd07850, 0.7), 0, 0, 0, 0.16 * s, 0.26 * s, 0.2 * s, 12)); g.add(cyl(M(0xb8603e, 0.7), 0, 0.24 * s, 0, 0.21 * s, 0.05 * s, 0.21 * s, 12));
  const p = model('Bush_Common_Flowers', { width: 0.55 * s }); p.position.y = 0.26 * s; g.add(p); return g;
}
function crate(s = 1) {
  const g = new THREE.Group(); const m = M(0xc89060, 0.8), d = M(WOOD_D, 0.8);
  g.add(box(m, 0, 0.25 * s, 0, 0.5 * s, 0.5 * s, 0.5 * s));
  for (const y of [0.04, 0.46]) g.add(box(d, 0, y * s, 0, 0.52 * s, 0.06 * s, 0.52 * s));
  return g;
}

/** extérieur : ~4 × 4 m, porte vers +z */
export function mayorTent3() {
  const g = new THREE.Group();
  // plancher rond en lattes, marche à l'avant
  const pt = plankTex(); pt.repeat.set(2.2, 2.2);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.3, 0.22, 40), [new THREE.MeshStandardMaterial({ color: 0x9a6a40, roughness: 0.9 }), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.85 }), new THREE.MeshStandardMaterial({ color: 0x9a6a40 })]);
  deck.position.y = 0.11; deck.receiveShadow = true; deck.castShadow = true; g.add(deck);
  g.add(box(M(0xb8845a, 0.85), 0, 0.06, 2.35, 1.3, 0.12, 0.45));
  // murs rayés (ouverts devant)
  const wt = stripeTex(TEAL, CREAM, 20); const wallM = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.85, side: THREE.DoubleSide });
  const open = 0.62; const walls = new THREE.Mesh(new THREE.CylinderGeometry(1.92, 1.95, 1.45, 40, 1, true, open, Math.PI * 2 - open * 2), wallM); walls.position.y = 0.22 + 0.72; walls.castShadow = true; walls.receiveShadow = true; g.add(walls);
  // toit conique rayé + lambrequin festonné
  const rt = stripeTex(CREAM, TEAL, 16); const roofM = new THREE.MeshStandardMaterial({ map: rt, roughness: 0.8, side: THREE.DoubleSide });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.55, 40, 1, true), roofM); roof.position.y = 1.67 + 0.77; roof.castShadow = true; g.add(roof);
  const semi = new THREE.CircleGeometry(0.2, 12, Math.PI, Math.PI);
  for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; const s = new THREE.Mesh(semi, M(k % 2 ? CORAL : GOLD, 0.7, { side: THREE.DoubleSide })); s.position.set(Math.sin(a) * 2.33, 1.67, Math.cos(a) * 2.33); s.rotation.y = a; g.add(s); }
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.33, 0.04, 6, 48), M(CORAL, 0.6)); rim.rotation.x = Math.PI / 2; rim.position.y = 1.68; g.add(rim);
  // mât, boule dorée, fanion
  g.add(cyl(M(WOOD_D), 0, 3.15, 0, 0.04, 0.7, 0.04, 6)); g.add(sph(M(GOLD, 0.3, { metalness: 0.4 }), 0, 3.22, 0, 0.11));
  const fl = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.6, -0.12, 0), new THREE.Vector3(0, -0.26, 0)]), M(CORAL, 0.7, { side: THREE.DoubleSide })); fl.geometry.computeVertexNormals(); fl.position.set(0.03, 3.82, 0); fl.name = 'flag'; g.add(fl);
  // rideaux noués de chaque côté de l'entrée
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.4, 10, 1, true), M(CREAM, 0.85, { side: THREE.DoubleSide })); c.position.set(s * Math.sin(open) * 1.93, 0.95, Math.cos(open) * 1.93); c.rotation.z = s * 0.12; c.scale.set(1, 1, 0.5); g.add(c);
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 12), M(CORAL)); tie.position.set(c.position.x, 0.9, c.position.z); tie.rotation.x = Math.PI / 2; g.add(tie);
  }
  // intérieur sombre doux (visible par l'ouverture)
  const inner = new THREE.Mesh(new THREE.CircleGeometry(1.9, 32), M(0x5a3f2a, 0.95)); inner.rotation.x = -Math.PI / 2; inner.position.y = 0.225; g.add(inner);
  const glow = new THREE.PointLight(0xffc070, 3, 4, 2); glow.position.set(0, 1.2, 0.6); g.add(glow);
  // enseigne suspendue
  const board = new THREE.Group(); board.add(box(M(WOOD, 0.8), 0, 0, 0, 1.5, 0.42, 0.06)); board.add(box(M(WOOD_D, 0.8), 0, 0, -0.005, 1.6, 0.5, 0.04));
  const sg = sign('Mairie', 1.4); sg.position.z = 0.035; board.add(sg); board.position.set(0, 1.95, 2.18); board.rotation.x = -0.12; g.add(board);
  for (const s of [-1, 1]) g.add(cyl(M(0x6b4a2e), s * 0.6, 2.15, 2.15, 0.008, 0.3, 0.008, 4));
  // horloge de mairie au-dessus de l'entrée
  { const ck = new THREE.Group(); const face = cyl(M(0xfffaf0, 0.35), 0, 0, 0, 0.3, 0.06, 0.3, 28); face.rotation.x = Math.PI / 2; ck.add(face);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 8, 28), M(GOLD, 0.3, { metalness: 0.5 })); ck.add(ring);
    ck.add(box(M(0x3a2a22), 0, 0.07, 0.05, 0.03, 0.16, 0.02)); ck.add(box(M(0x3a2a22), 0.06, 0, 0.05, 0.15, 0.03, 0.02));
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ck.add(box(M(0x8a6a4a), Math.sin(a) * 0.23, Math.cos(a) * 0.23, 0.05, 0.025, 0.025, 0.01)); }
    ck.position.set(0, 2.62, 1.6); ck.rotation.x = -0.5; g.add(ck); }
  // panneau d'affichage communal à droite
  { const nb = new THREE.Group(); nb.add(cyl(M(WOOD_D), -0.45, 0, 0, 0.04, 1.3, 0.04, 6)); nb.add(cyl(M(WOOD_D), 0.45, 0, 0, 0.04, 1.3, 0.04, 6)); nb.add(box(M(WOOD, 0.8), 0, 1.05, 0, 1.05, 0.62, 0.06)); nb.add(box(M(0xfff6e0, 0.9), -0.2, 1.08, 0.04, 0.34, 0.4, 0.01)); nb.add(box(M(0xcfe8ff, 0.9), 0.22, 1.02, 0.04, 0.3, 0.3, 0.01)); nb.add(box(M(0xffd25e, 0.9), 0.24, 1.25, 0.04, 0.22, 0.12, 0.01));
    nb.position.set(2.45, 0, 1.6); nb.rotation.y = -0.5; g.add(nb); }
  // boîte aux lettres, pots fleuris autour du plancher, guirlande lumineuse sous le lambrequin
  { const mb = new THREE.Group(); mb.add(cyl(M(WOOD_D), 0, 0, 0, 0.04, 0.85, 0.04, 6)); mb.add(box(M(CORAL, 0.6), 0, 0.95, 0, 0.32, 0.26, 0.42)); mb.add(sph(M(CORAL, 0.6), 0, 1.08, 0, 0.16, 0.1, 0.21)); mb.add(box(M(GOLD, 0.4), 0.18, 1.05, -0.1, 0.02, 0.18, 0.05)); mb.position.set(-2.35, 0, 1.75); mb.rotation.y = 0.5; g.add(mb); }
  for (const a of [1.75, 2.2, -1.75, -2.2]) { const pp = potPlant(0.85); pp.position.set(Math.sin(a) * 2.15, 0.22, Math.cos(a) * 2.15); g.add(pp); }
  for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.55) continue; const b = sph(M([0xfff0a0, 0xffc0d0, 0xa0e0ff][k % 3], 0.3, { emissive: [0xffd040, 0xff7aa0, 0x5ac0ff][k % 3], emissiveIntensity: 0.9 }), Math.sin(a) * 2.28, 1.55 - (k % 2) * 0.05, Math.cos(a) * 2.28, 0.045); g.add(b); }
  // poteaux à lanternes et guirlande
  for (const s of [-1, 1]) { const x = s * 1.25, z = 2.35; g.add(cyl(M(WOOD_D, 0.8), x, 0, z, 0.06, 1.9, 0.07, 8)); g.add(box(M(WOOD_D), x + s * 0.12, 1.85, z, 0.3, 0.05, 0.05)); const l = lantern(); l.position.set(x + s * 0.24, 1.5, z); g.add(l); }
  g.add(bunting(new THREE.Vector3(-1.25, 1.9, 2.35), new THREE.Vector3(0, 2.9, 1.2), 0.15, 6));
  g.add(bunting(new THREE.Vector3(1.25, 1.9, 2.35), new THREE.Vector3(0, 2.9, 1.2), 0.15, 6));
  // décor : caisses, plantes, tonneau, paillasson
  const c1 = crate(); c1.position.set(-1.75, 0.22, 1.1); c1.rotation.y = 0.4; g.add(c1); const c2 = crate(0.7); c2.position.set(-1.6, 0.72, 1.15); c2.rotation.y = -0.2; g.add(c2);
  const p1 = potPlant(1.1); p1.position.set(1.7, 0.22, 1.2); g.add(p1); const p2 = potPlant(0.8); p2.position.set(0.8, 0, 2.75); g.add(p2); const p3 = potPlant(0.8); p3.position.set(-0.8, 0, 2.75); g.add(p3);
  const mat = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), M(0xe8a060, 0.95)); mat.rotation.x = -Math.PI / 2; mat.scale.set(1.4, 0.8, 1); mat.position.set(0, 0.23, 1.55); g.add(mat);
  g.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

/** intérieur : pièce ronde 7 × 6, plancher, toile rayée au fond, guirlandes lumineuses */
export function tentRoom3() {
  const g = new THREE.Group();
  const pt = plankTex('#d6a370', '#b07e52'); pt.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 0.2, 48), [M(0x8a5a36), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.85 }), M(0x8a5a36)]); floor.scale.z = 0.86; floor.position.y = -0.1; floor.receiveShadow = true; g.add(floor);
  // toile du fond (demi-cylindre) + demi-toit
  const wt = stripeTex(TEAL, CREAM, 14); wt.repeat.set(1, 1);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 3.85, 2.3, 40, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9, side: THREE.DoubleSide })); wall.scale.z = 0.86; wall.position.y = 1.15; wall.receiveShadow = true; g.add(wall);
  const rt = stripeTex(CREAM, TEAL, 12);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.9, 1.8, 40, 1, true, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ map: rt, roughness: 0.9, side: THREE.DoubleSide })); roof.scale.z = 0.86; roof.position.y = 2.3 + 0.9; g.add(roof);
  for (let k = 0; k < 20; k++) { const a = Math.PI / 2 + (k + 0.5) / 20 * Math.PI; const s = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12, Math.PI, Math.PI), M(k % 2 ? CORAL : GOLD, 0.7, { side: THREE.DoubleSide })); s.position.set(Math.sin(a) * 3.8, 2.3, Math.cos(a) * 3.8 * 0.86); s.rotation.y = a; g.add(s); }
  // mât central (au fond)
  g.add(cyl(M(WOOD_D, 0.8), 0, 0, -2.6, 0.09, 3.6, 0.1, 10));
  // guirlande d'ampoules
  const bulbs = new THREE.Group();
  for (let side = -1; side <= 1; side += 2) for (let k = 0; k <= 10; k++) { const t = k / 10; const x = side * t * 3.3, z = -2.6 + t * 1.2, y = 3.4 - t * 1.3 - Math.sin(t * Math.PI) * 0.25; bulbs.add(sph(M(0xfff0b0, 0.3, { emissive: 0xffc860, emissiveIntensity: 1.6 }), x, y, z, 0.05)); }
  g.add(bulbs);
  // bunting le long de la toile
  g.add(bunting(new THREE.Vector3(-3.5, 2.05, -1.0), new THREE.Vector3(0, 2.15, -3.2), 0.18, 7));
  g.add(bunting(new THREE.Vector3(3.5, 2.05, -1.0), new THREE.Vector3(0, 2.15, -3.2), 0.18, 7));
  // lanternes posées, plantes, caisses
  for (const [x, z] of [[-3.0, -1.2], [3.0, -1.2]]) { const l = lantern(); l.position.set(x, 0, z); l.scale.setScalar(1.4); g.add(l); }
  const pl = potPlant(1.4); pl.position.set(-2.9, 0, 0.6); g.add(pl); const pl2 = potPlant(1.2); pl2.position.set(3.0, 0, 0.5); g.add(pl2);
  const cr = crate(1.1); cr.position.set(2.6, 0, -2.0); cr.rotation.y = 0.3; g.add(cr); const cr2 = crate(0.8); cr2.position.set(2.62, 0.55, -2.0); cr2.rotation.y = -0.2; g.add(cr2);
  // tableau d'affichage sur chevalet
  const easel = new THREE.Group(); for (const s of [-1, 1]) { const l = box(M(WOOD_D), s * 0.35, 0.7, 0, 0.06, 1.5, 0.06); l.rotation.z = s * 0.12; easel.add(l); }
  easel.add(box(M(0xc89060, 0.9), 0, 1.0, 0.04, 0.95, 0.75, 0.05)); easel.add(box(M(0xe8d8b8, 0.95), 0, 1.0, 0.07, 0.85, 0.65, 0.01));
  for (const [x, y, c] of [[-0.2, 1.15, 0xfff3a8], [0.18, 1.12, 0xffc8c0], [0, 0.85, 0xc8eaff]] as [number, number, number][]) { const n = box(M(c, 0.9), x, y, 0.085, 0.28, 0.22, 0.005); n.rotation.z = (x * 3) % 0.3; easel.add(n); }
  easel.position.set(-2.4, 0, -1.9); easel.rotation.y = 0.6; g.add(easel);
  // tapis rond
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), M(0xe9a46a, 0.95)); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, -0.2); rug.scale.set(1, 0.75, 1); g.add(rug);
  const rug2 = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.3, 40), M(CREAM, 0.95)); rug2.rotation.x = -Math.PI / 2; rug2.position.set(0, 0.015, -0.2); rug2.scale.set(1, 0.75, 1); g.add(rug2);
  // lumière chaude
  const l = new THREE.PointLight(0xffd8a0, 16, 12, 1.5); l.position.set(0, 2.8, 0); g.add(l);
  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.6), M(0xc8925a, 0.9)); mat.position.set(0, 0.015, 2.7); g.add(mat);
  g.traverse((o: any) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
