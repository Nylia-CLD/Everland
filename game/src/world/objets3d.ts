// @ts-nocheck — code géométrique écrit en JS simple (pas de types utiles ici)
/* =====================================================================
   Petite Île à Deux — OBJETS DU SAC EN VRAIE 3D  (objets3d), 2e lot
   ---------------------------------------------------------------------
   Appelé au tout début de itemMesh() (props.ts). Si l'id n'est pas géré ici,
   on renvoie null et le jeu garde son ancien modèle.
   Refaits : citron, banane, pop-corn, biscuit, brochette (ces 3 derniers
   n'avaient pas de modèle : cube bleu), pierre, fer, or, pépite, bois,
   coquillage, Saint-Jacques, nacre, argile, truffe, pelote de laine, pousse de bambou.
   Même méthode que produits3d.ts : objet réel, stylisé cosy, pièces fusionnées.
   ===================================================================== */
import * as THREE from 'three';
import { softLook } from './props';
import { grainAuto } from './grainMeubles';
import { fleur3d } from './fleurs3d';
import { flowerSpecies } from '../core/data';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const T: any = { Group: THREE.Group, Mesh: THREE.Mesh, Mat: THREE.MeshStandardMaterial, Lathe: THREE.LatheGeometry, Sphere: THREE.SphereGeometry, Cyl: THREE.CylinderGeometry, Cone: THREE.ConeGeometry, Torus: THREE.TorusGeometry, Box: THREE.BoxGeometry, V2: THREE.Vector2, V3: THREE.Vector3, Color: THREE.Color, BufGeo: THREE.BufferGeometry, BufAttr: THREE.BufferAttribute, Tube: THREE.TubeGeometry, Curve: THREE.CatmullRomCurve3 };
const MATS: any = {};

// ---------- petits outils ----------
function col(hex) { return new T.Color(hex); }
function mat(hex, rough, opts) {
  var k = hex + ':' + rough + ':' + JSON.stringify(opts || {});
  if (!MATS[k]) {
    var o = { color: hex, roughness: rough == null ? 0.6 : rough, metalness: 0 };
    for (var p in opts) o[p] = opts[p];
    MATS[k] = softLook(new T.Mat(o), 0.18);
  }
  return MATS[k];
}
function vmat(rough, opts) { // matériau à couleurs par sommet
  var o = { vertexColors: true }; for (var p in opts) o[p] = opts[p];
  return mat(0xffffff, rough, o);
}
function mesh(geo, m, x, y, z) {
  var me = new T.Mesh(geo, m);
  me.position.set(x || 0, y || 0, z || 0);
  me.castShadow = true; me.receiveShadow = true;
  return me;
}
function rnd(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function noise3(x, y, z) { // bruit doux sans dépendance
  return Math.sin(x * 12.9 + y * 4.1) * 0.5 + Math.sin(y * 9.7 + z * 7.3) * 0.3 + Math.sin(z * 15.1 + x * 3.3) * 0.2;
}
// Tour (lathe) : profil [[rayon, hauteur], ...] du bas vers le haut
function lathe(prof, seg) {
  var pts = prof.map(function (p) { return new T.V2(Math.max(p[0], 0.0001), p[1]); });
  return new T.Lathe(pts, seg || 32);
}
// Déforme chaque sommet : f(v, angle, hauteur) modifie v (Vector3)
function deform(geo, f) {
  var p = geo.attributes.position, v = new T.V3();
  for (var i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    f(v, Math.atan2(v.z, v.x), v.y, i);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  p.needsUpdate = true; geo.computeVertexNormals(); return geo;
}
// Couleurs par sommet : f(v, angle, hauteur) renvoie un T.Color
function paint(geo, f) {
  var p = geo.attributes.position, n = p.count, a = new Float32Array(n * 3), v = new T.V3();
  for (var i = 0; i < n; i++) {
    v.fromBufferAttribute(p, i);
    var c = f(v, Math.atan2(v.z, v.x), v.y, i);
    a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new T.BufAttr(a, 3)); return geo;
}
function mix(c1, c2, t) { return c1.clone().lerp(c2, Math.max(0, Math.min(1, t))); }
function smooth(e0, e1, x) { var t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

// Feuille : bande pliée le long de la nervure, courbée vers le bas.
// len, wid, courbure, couleur, forme ('ovale' | 'lance' | 'ronde' | 'dentelee')
function leafGeo(len, wid, curl, shape, c1, c2, seed) {
  var N = 10, pos = [], colr = [], idx = [], R = rnd(seed || 7);
  var cA = col(c1), cB = col(c2 || c1), cV = col(c2 || c1).lerp(col(0xf2f5c0), 0.35);
  for (var i = 0; i <= N; i++) {
    var t = i / N, w;
    if (shape === 'lance') w = Math.sin(Math.PI * Math.pow(t, 0.7)) * (1 - t * 0.5);
    else if (shape === 'ronde') w = Math.sin(Math.PI * Math.pow(t, 0.55));
    else w = Math.sin(Math.PI * Math.pow(t, 0.8));
    if (shape === 'dentelee') w *= 0.82 + 0.18 * Math.abs(Math.sin(t * 22));
    w *= wid * 0.5;
    var y = Math.sin(t * curl) * len * 0.35 - t * t * curl * len * 0.25;
    var z = t * len;
    var fold = w * 0.35;
    // gauche, milieu, droite
    pos.push(-w, y + fold, z, 0, y, z, w, y + fold, z);
    var shade = mix(cA, cB, t * 0.8 + R() * 0.1);
    colr.push(shade.r, shade.g, shade.b, cV.r, cV.g, cV.b, shade.r, shade.g, shade.b);
    if (i < N) {
      var a = i * 3, b = a + 3;
      idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
    }
  }
  var g = new T.BufGeo();
  g.setAttribute('position', new T.BufAttr(new Float32Array(pos), 3));
  g.setAttribute('color', new T.BufAttr(new Float32Array(colr), 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function leaf(grp, len, wid, curl, shape, c1, c2, x, y, z, yaw, pitch, roll, seed) {
  var m = mesh(leafGeo(len, wid, curl, shape, c1, c2, seed), vmat(0.65, { side: 2 }), x, y, z);
  m.rotation.order = 'YXZ'; m.rotation.set(pitch || 0, yaw || 0, roll || 0);
  grp.add(m); return m;
}
// Tige courbe (tube) le long de points
function stem(grp, pts, r, hex, rough) {
  var curve = new T.Curve(pts.map(function (p) { return new T.V3(p[0], p[1], p[2]); }));
  var m = mesh(new T.Tube(curve, 12, r, 6, false), mat(hex, rough == null ? 0.7 : rough));
  grp.add(m); return m;
}
function sphere(grp, r, hex, rough, x, y, z, sx, sy, sz, seg) {
  var m = mesh(new T.Sphere(r, seg || 16, seg ? Math.round(seg * 0.75) : 12), mat(hex, rough), x, y, z);
  m.scale.set(sx || 1, sy || 1, sz || 1); grp.add(m); return m;
}
// Calice en étoile (sépales) : fraise, tomate, aubergine, poivron
function calyx(grp, n, len, wid, hex, y, droop, seed, r0) {
  var R = rnd(seed || 3);
  for (var i = 0; i < n; i++) {
    var a = i / n * Math.PI * 2 + R() * 0.3;
    leaf(grp, len * (0.85 + R() * 0.3), wid, 0.6, 'lance', hex, 0x3f7a2a,
      Math.sin(a) * (r0 || 0), y, Math.cos(a) * (r0 || 0), a, droop + R() * 0.25, 0, i + (seed || 0));
  }
}

// ---------- les objets du sac ----------
const B: Record<string, () => any> = {};
T.Ico = THREE.IcosahedronGeometry;

// Surface paramétrique (u,v ∈ [0,1]) → BufferGeometry indexée
function param(nu, nv, f) {
  var pos = [], idx = [], v3 = new T.V3();
  for (var j = 0; j <= nv; j++) for (var i = 0; i <= nu; i++) { f(i / nu, j / nv, v3); pos.push(v3.x, v3.y, v3.z); }
  for (var j2 = 0; j2 < nv; j2++) for (var i2 = 0; i2 < nu; i2++) {
    var a = j2 * (nu + 1) + i2, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  var g = new T.BufGeo(); g.setAttribute('position', new T.BufAttr(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function lump(r, detail, amp, freq, seed) { // caillou bosselé
  var g = new T.Ico(r, detail || 3); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  deform(g, function (v) { var n = noise3(v.x * freq + seed, v.y * freq, v.z * freq - seed); v.multiplyScalar(1 + amp * n); });
  return g;
}

// CITRON : ovale à bouts pointus, peau grenue, petite feuille
// ---------- Fleurs rares (21/12) : vraie rose, vraie tulipe, vrai lys (avant : la même marguerite pour les trois) ----------
// Pétale : surface le long de +y (0 → len), creusée en x (cup), tête recourbée vers +z (curl). Dégradé base → pointe.
function petalGeo(len, wid, cup, curl, c0, c1, shape) {
  var NX = 6, NY = 10, pos = [], colr = [], idx = [], a = col(c0), b = col(c1);
  for (var j = 0; j <= NY; j++) {
    var t = j / NY, w;
    if (shape === 'pointe') w = Math.sin(Math.PI * Math.pow(t, 0.6)) * (1 - 0.6 * t * t);
    else if (shape === 'lance') w = Math.sin(Math.PI * Math.pow(t, 0.75));
    else w = Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(t, 0.5) * 0.92)), 0.6); // rond (rose, tulipe)
    w *= wid * 0.5;
    var bend = curl * t * t, y = len * t * Math.cos(bend * 0.5), z0 = len * t * Math.sin(bend * 0.5);
    for (var i = 0; i <= NX; i++) {
      var u = i / NX * 2 - 1, x = u * w;
      pos.push(x, y, z0 - cup * (1 - u * u) * w * 0.9 + cup * w * 0.45);
      var c = a.clone().lerp(b, Math.pow(t, 0.8)).multiplyScalar(0.9 + 0.1 * (1 - Math.abs(u)));
      colr.push(c.r, c.g, c.b);
    }
  }
  for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) { var q = j * (NX + 1) + i; idx.push(q, q + 1, q + NX + 1, q + 1, q + NX + 2, q + NX + 1); }
  var g = new T.BufGeo(); g.setAttribute('position', new T.BufAttr(new Float32Array(pos), 3)); g.setAttribute('color', new T.BufAttr(new Float32Array(colr), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function petal(grp, geo, yaw, tilt, y, r0, m) {
  var p = mesh(geo, m || vmat(0.5, { side: 2 }), Math.sin(yaw) * r0, y, Math.cos(yaw) * r0);
  p.rotation.order = 'YXZ'; p.rotation.set(tilt, yaw, 0); grp.add(p); return p;
}
function flowerTrio(head, leafCol) {
  var g = new T.Group(), H = [[0, 0.3, 0.0, 0], [-0.07, 0.22, -0.03, 1.9], [0.07, 0.2, 0.035, 4.1]];
  H.forEach(function (h, k) {
    stem(g, [[h[0] * 0.3, 0, h[2] * 0.3], [h[0] * 0.7, h[1] * 0.5, h[2] * 0.7], [h[0], h[1], h[2]]], 0.0045, leafCol, 0.7);
    var hd = head(k); hd.scale.setScalar(1.3); hd.position.set(h[0], h[1], h[2]); hd.rotation.y = h[3]; g.add(hd);
    var lg = petalGeo(0.09, 0.022, 0.35, 0.9, new THREE.Color(leafCol).multiplyScalar(0.8).getHex(), leafCol, 'lance');
    petal(g, lg, h[3] + 0.6, 0.75, h[1] * 0.25, 0.004).position.x += h[0] * 0.4;
  });
  return g;
}
function roseHead(hex) {
  var g = new T.Group(), base = new THREE.Color(hex).multiplyScalar(0.55).getHex(), tip = new THREE.Color(hex).lerp(new THREE.Color(0xffffff), 0.2).getHex();
  var rings = [[4, 0.024, 0.03, 1.4, 0.05, 0.0, 0.003], [5, 0.032, 0.038, 1.1, 0.3, 0.2, 0.005], [5, 0.038, 0.044, 0.8, 0.6, 0.5, 0.007], [6, 0.042, 0.048, 0.5, 1.0, 0.9, 0.009]];
  rings.forEach(function (r, ri) {
    var geo = petalGeo(r[1], r[2], r[3], -r[5], base, tip, 'rond');
    for (var i = 0; i < r[0]; i++) petal(g, geo, i / r[0] * Math.PI * 2 + ri * 0.6, r[4], 0.0, r[6]);
  });
  sphere(g, 0.014, new THREE.Color(hex).multiplyScalar(0.7).getHex(), 0.5, 0, 0.016, 0, 1, 1.2, 1);
  var sep = petalGeo(0.025, 0.008, 0.2, 0.8, 0x3d7a34, 0x5a9a48, 'pointe'); for (var i = 0; i < 5; i++) petal(g, sep, i / 5 * Math.PI * 2 + 0.3, 2.1, 0.004, 0.004);
  return g;
}
function tulipHead(hex) {
  var g = new T.Group(), base = new THREE.Color(hex).multiplyScalar(0.6).getHex(), tip = new THREE.Color(hex).lerp(new THREE.Color(0x8a5a9a), 0.25).getHex();
  var geo = petalGeo(0.058, 0.04, 1.1, -0.35, base, tip, 'rond');
  for (var i = 0; i < 6; i++) petal(g, geo, i / 6 * Math.PI * 2 + (i % 2) * 0.0, i % 2 ? 0.2 : 0.12, 0, i % 2 ? 0.012 : 0.008, mat(0xffffff, 0.25, { vertexColors: true, side: 2, metalness: 0.05 }));
  return g;
}
function lilyHead(hex) {
  var g = new T.Group(), base = new THREE.Color(hex).lerp(new THREE.Color(0xb8d070), 0.3).getHex(), tip = new THREE.Color(hex).getHex();
  var geo = petalGeo(0.07, 0.036, 0.6, 1.6, base, tip, 'pointe');
  for (var i = 0; i < 6; i++) petal(g, geo, i / 6 * Math.PI * 2 + (i % 2) * 0.5, 0.42, 0, 0.004);
  for (i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2 + 0.25, e = [Math.sin(a) * 0.018, 0.042, Math.cos(a) * 0.018]; stem(g, [[0, 0.004, 0], [e[0] * 0.5, 0.03, e[2] * 0.5], e], 0.0012, 0xd8e8a0, 0.6); sphere(g, 0.0045, 0xc0602a, 0.7, e[0], e[1], e[2], 1, 0.6, 1.6, 8); }
  stem(g, [[0, 0.004, 0], [0, 0.03, 0.002], [0, 0.056, 0.004]], 0.0016, 0xc8e090, 0.6); sphere(g, 0.004, 0x8aa050, 0.6, 0, 0.057, 0.004, 1, 1, 1, 8);
  return g;
}
B.rose_bleue = function () { return flowerTrio(function () { var h = roseHead(0x4a7af0); h.rotation.x = 0.15; return h; }, 0x4f8c3a); };
B.tulipe_noire = function () { return flowerTrio(function () { return tulipHead(0x2a1a38); }, 0x5a9a4a); };
B.lys_dore = function () { return flowerTrio(function () { var h = lilyHead(0xf2c230); h.rotation.x = 0.35; return h; }, 0x4f8c3a); };

B.citron = function () {
  var g = new T.Group();
  var geo = lathe([[0, -0.085], [0.012, -0.078], [0.03, -0.065], [0.052, -0.035], [0.062, 0], [0.052, 0.035], [0.03, 0.065], [0.012, 0.078], [0, 0.088]], 36);
  deform(geo, function (v) { var n = 1 + 0.012 * noise3(v.x * 90, v.y * 90, v.z * 90); v.x *= n; v.z *= n; });
  paint(geo, function (v, a, h) { var c = mix(col(0xf2c714), col(0xffe14a), 0.4 + 0.4 * Math.cos(a - 0.5)); return mix(c, col(0x9aa52a), smooth(0.07, 0.088, Math.abs(h)) * 0.6); });
  var m = mesh(geo, vmat(0.45)); m.rotation.z = Math.PI / 2; m.position.y = 0.062; g.add(m);
  leaf(g, 0.07, 0.035, 0.4, 'ovale', 0x3f8a32, 0x2c6a26, -0.086, 0.075, 0, Math.PI / 2 + 0.4, -0.35, 0, 3);
  return g;
};

// BANANE : régime de 3 bananes courbes à 5 pans, bouts bruns, queue commune verte
function oneBanana(seed) {
  var L = 0.2, R0 = 0.019, g;
  var geo = new T.Cyl(1, 1, 1, 5, 24, false);
  deform(geo, function (v) {
    var t = v.y + 0.5, taper = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 0.45) * (t > 0.93 ? 0.55 : 1);
    var r = R0 * Math.max(taper, t < 0.05 ? 0.35 : 0.2), ang = (t - 0.5) * 1.5;
    var x = v.x * r, z = v.z * r, R = 0.16; // courbe dans le plan xy
    var cx = Math.sin(ang) * (R + x), cy = R - Math.cos(ang) * (R + x);
    v.set(cx, cy, z);
  });
  paint(geo, function (v, a, h) {
    var c = mix(col(0xf6cf2e), col(0xffe36a), 0.5 + 0.3 * Math.cos(a));
    var tip = Math.abs(v.x) > 0.105 ? 1 : 0;
    return tip ? (v.x > 0 ? col(0x5a3a1e) : col(0x8fa83a)) : c;
  });
  g = mesh(geo, vmat(0.5));
  return g;
}
B.banane = function () {
  var g = new T.Group();
  for (var i = 0; i < 3; i++) { var b = oneBanana(i); b.position.set(0.0, 0.02 + i * 0.002, (i - 1) * 0.034); b.rotation.set((i - 1) * 0.22, (i - 1) * 0.12, 0); g.add(b); }
  stem(g, [[-0.115, 0.04, 0], [-0.13, 0.055, 0], [-0.14, 0.075, 0]], 0.012, 0x7f8c3a, 0.7);
  g.position.y = 0.0;
  return g;
};

// POP-CORN : pot en carton rayé rouge et blanc, débordant de grains soufflés
B.popcorn25 = function () {
  var g = new T.Group();
  var cup = lathe([[0, 0], [0.045, 0], [0.047, 0.004], [0.062, 0.14], [0.058, 0.14], [0.043, 0.006], [0, 0.006]], 40);
  paint(cup, function (v, a) { return Math.cos(a * 6) > 0 ? col(0xe0332e) : col(0xfaf3e6); });
  g.add(mesh(cup, vmat(0.7, { side: 2 })));
  var R = rnd(8), pm = [mat(0xfff3cf, 0.8), mat(0xffe9a8, 0.8), mat(0xf7d985, 0.8)];
  var pg = new T.Ico(0.012, 1);
  for (var i = 0; i < 55; i++) {
    var a = R() * 6.28, rr = Math.sqrt(R()) * 0.056, y = 0.125 + R() * 0.035 + (0.056 - rr) * 0.5;
    var p = new T.Group(); p.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
    for (var k = 0; k < 3; k++) { var m = mesh(pg, pm[(i + k) % 3], (R() - 0.5) * 0.012, (R() - 0.5) * 0.01, (R() - 0.5) * 0.012); m.scale.setScalar(0.7 + R() * 0.5); p.add(m); }
    g.add(p);
  }
  return g;
};

// BISCUIT : 2 cookies dorés aux pépites de chocolat, bord craquelé
function cookie(seed) {
  var g = new T.Group(), R = rnd(seed);
  var geo = lathe([[0, 0], [0.052, 0.0], [0.06, 0.006], [0.062, 0.012], [0.058, 0.018], [0.03, 0.021], [0, 0.022]], 40);
  deform(geo, function (v) { var n = noise3(v.x * 45 + seed, v.y * 30, v.z * 45); v.y += n * 0.0025 * (v.y > 0.01 ? 1 : 0); var k = 1 + 0.04 * noise3(v.x * 20, 0, v.z * 20 + seed); v.x *= k; v.z *= k; });
  paint(geo, function (v, a, h) { var r = Math.hypot(v.x, v.z); return mix(mix(col(0xd99a4a), col(0xb06a2a), smooth(0.04, 0.062, r)), col(0xe8b46a), 0.4 + 0.4 * noise3(v.x * 60, v.y * 60, v.z * 60)); });
  g.add(mesh(geo, vmat(0.85)));
  var ch = mat(0x4a2614, 0.45), cg = lump(0.0075, 1, 0.25, 200, seed);
  for (var i = 0; i < 9; i++) { var a = i * 2.4 + R(), r = 0.01 + R() * 0.04; var m = mesh(cg, ch, Math.cos(a) * r, 0.02, Math.sin(a) * r); m.scale.set(1, 0.7, 1); g.add(m); }
  return g;
}
B.biscuit25 = function () {
  var g = new T.Group();
  var a = cookie(3); g.add(a);
  var b = cookie(9); b.position.set(0.025, 0.04, 0.01); b.rotation.set(0.5, 0.6, 0.15); g.add(b);
  return g;
};

// BROCHETTE GRILLÉE : pique en bois, morceaux grillés (viande, poivrons, oignon), traces de grill
B.grillade22 = function () {
  var g = new T.Group();
  var sk = mesh(new T.Cyl(0.0035, 0.0035, 0.34, 6), mat(0xd9b27a, 0.8), 0, 0, 0); sk.rotation.z = Math.PI / 2; g.add(sk);
  var tip = mesh(new T.Cone(0.0035, 0.02, 6), mat(0xd9b27a, 0.8), 0.18, 0, 0); tip.rotation.z = -Math.PI / 2; g.add(tip);
  var kinds = ['viande', 'poivron_r', 'viande', 'oignon', 'viande', 'poivron_v', 'viande'];
  kinds.forEach(function (k, i) {
    var x = -0.105 + i * 0.035, piece;
    if (k === 'viande') {
      var geo = lump(0.024, 2, 0.12, 60, i);
      deform(geo, function (v) { v.x *= 0.8; v.y *= 0.9; });
      paint(geo, function (v) { var mark = smooth(0.8, 1, Math.abs(Math.sin((v.x + v.z) * 160))) * (Math.abs(v.y) < 0.02 ? 1 : 0.3); return mix(mix(col(0x8a4a24), col(0xb2662f), 0.5 + 0.5 * noise3(v.x * 80, v.y * 80, v.z * 80)), col(0x3a1a0c), mark * 0.85); });
      piece = mesh(geo, vmat(0.55));
    } else if (k === 'oignon') {
      piece = mesh(new T.Cyl(0.024, 0.024, 0.014, 18), mat(0xf1dfe8, 0.5)); piece.rotation.z = Math.PI / 2;
      var r2 = mesh(new T.Torus(0.017, 0.0025, 6, 18), mat(0xd9a8c8, 0.5)); r2.rotation.y = Math.PI / 2; piece.add(r2);
    } else {
      piece = mesh(new T.Box(0.012, 0.042, 0.042), mat(k === 'poivron_r' ? 0xd8281e : 0x3f8a2a, 0.3)); piece.rotation.x = 0.3;
    }
    piece.position.set(x, 0, 0); g.add(piece);
  });
  g.rotation.y = 0.4; g.position.y = 0.03;
  var w = new T.Group(); w.add(g); return w;
};

// PIERRE : galet gris bosselé, grain moucheté
B.pierre = function () {
  var g = new T.Group();
  var geo = lump(0.1, 3, 0.18, 9, 1.3); deform(geo, function (v) { v.y *= 0.72; v.y += 0.07; });
  paint(geo, function (v) { var n = noise3(v.x * 70, v.y * 70, v.z * 70); var c = mix(col(0x8d8d94), col(0xb4b2ac), 0.5 + 0.5 * noise3(v.x * 12, v.y * 12, v.z * 12)); return mix(c, n > 0.6 ? col(0x5d5c60) : col(0xd8d6cc), Math.abs(n) > 0.6 ? 0.5 : 0); });
  g.add(mesh(geo, vmat(0.9)));
  return g;
};
// minerai : roche sombre + éclats (fer : gris bleuté métallique ; or : pépites dorées)
function ore(metalHex, rockHex, n, seed) {
  var g = new T.Group();
  var geo = lump(0.095, 2, 0.22, 8, seed); deform(geo, function (v) { v.y *= 0.78; v.y += 0.07; });
  paint(geo, function (v) { return mix(col(rockHex), col(0x3c3a3a), 0.5 + 0.5 * noise3(v.x * 25, v.y * 25, v.z * 25)); });
  g.add(mesh(geo, vmat(0.92)));
  var R = rnd(seed * 7 + 1), mm = mat(metalHex, 0.22, { metalness: 0.15, emissive: metalHex, emissiveIntensity: 0.18 });   // 22/12 (8.1) : plus de vrai métal (sans reflet il paraissait brun-noir)
  for (var i = 0; i < n; i++) {
    var a = R() * 6.28, e = R() * 1.2 - 0.2, d = new T.V3(Math.cos(a) * Math.cos(e), Math.sin(e) * 0.78, Math.sin(a) * Math.cos(e)).normalize();
    var c = mesh(new T.Ico(0.018 + R() * 0.016, 0), mm, d.x * 0.088, 0.07 + d.y * 0.075, d.z * 0.088);
    c.rotation.set(R() * 3, R() * 3, R() * 3); c.scale.set(1, 1.3, 1); g.add(c);
  }
  return g;
}
B.fer = function () { return ore(0x9aa6b8, 0x5a5652, 9, 2); };
B.or = function () { return ore(0xffc22e, 0x6a5a48, 8, 5); };
// PÉPITE D'OR : grosse pépite arrondie, bosselée, très brillante
B.pepite = function () {
  var g = new T.Group();
  var geo = lump(0.07, 3, 0.28, 14, 4.2); deform(geo, function (v) { v.x *= 1.25; v.y *= 0.75; v.y += 0.05; });
  g.add(mesh(geo, mat(0xffbf1f, 0.22, { metalness: 0.9 })));
  return g;
};

// BOIS : 2 bûches fendues, écorce à sillons, cernes sur les faces coupées
function log(L, r, seed) {
  var geo = new T.Cyl(r, r, L, 24, 6, false);
  deform(geo, function (v) { var a = Math.atan2(v.z, v.x); var side = Math.hypot(v.x, v.z) > r * 0.99 && Math.abs(v.y) < L / 2 - 1e-4; if (side) { var k = 1 + 0.06 * Math.abs(Math.sin(a * 9 + v.y * 20 + seed)) + 0.03 * noise3(v.x * 40, v.y * 10, v.z * 40); v.x *= k; v.z *= k; } });
  paint(geo, function (v) {
    var rr = Math.hypot(v.x, v.z);
    if (Math.abs(v.y) > L / 2 - 1e-4) { // face coupée
      var ring = 0.5 + 0.5 * Math.sin(rr / r * 34 + noise3(v.x * 30, 0, v.z * 30));
      var c = mix(col(0xe7c48a), col(0xc99a5c), ring * 0.6);
      return rr > r * 0.9 ? col(0x5e3e26) : c;
    }
    return mix(col(0x5e3e26), col(0x8a6440), 0.5 + 0.5 * noise3(v.x * 60, v.y * 14, v.z * 60));
  });
  var m = mesh(geo, vmat(0.9)); m.rotation.z = Math.PI / 2; return m;
}
B.bois = function () {
  var g = new T.Group();
  var a = log(0.24, 0.045, 1); a.position.set(0, 0.045, -0.04); g.add(a);
  var b = log(0.22, 0.042, 4); b.position.set(0.01, 0.045, 0.045); b.rotation.y = 0.12; g.add(b);
  var c = log(0.23, 0.04, 7); c.position.set(-0.005, 0.12, 0.003); c.rotation.y = -0.06; g.add(c);
  return g;
};

// COQUILLAGES : coque à côtes (coquillage), Saint-Jacques en éventail à oreilles, huître nacrée avec perle (nacre)
function fanShell(R, ribs, bulge, c1, c2, ears, seed) {
  // calotte de sphère dont le pôle = charnière : les côtes rayonnent depuis la charnière
  var geo = new T.Sphere(R, 72, 18, 0, Math.PI * 2, 0, Math.PI * 0.5);
  deform(geo, function (v) {
    var phi = Math.atan2(v.z, v.x), th = Math.acos(Math.max(-1, Math.min(1, v.y / R)));
    var k = 1 + 0.045 * Math.pow(Math.abs(Math.cos(phi * ribs * 0.5)), 0.7) * (th / (Math.PI * 0.5));
    v.x *= k; v.z *= k; v.y = v.y * bulge / R;
    var t = Math.max(0, Math.min(1, (v.z / R + 1) / 2)); v.x *= 0.25 + 0.9 * Math.pow(t, 0.8); v.z = -R + (v.z + R) * 0.9;
  });
  paint(geo, function (v) {
    var phi = Math.atan2(v.z, v.x), rr = Math.hypot(v.x, v.z) / R;
    var c = mix(col(c1), col(c2), 0.5 + 0.5 * Math.sin(rr * 12));
    return mix(c, col(0xfff4ec), Math.pow(Math.abs(Math.cos(phi * ribs * 0.5)), 6) * 0.35 * rr);
  });
  var cap = mesh(geo, vmat(0.45, { side: 2 }));
  // la charnière va derrière : on étire vers l'avant
  cap.scale.set(1, 1, 1);
  var g = new T.Group(); g.add(cap);
  if (ears) for (var s = -1; s <= 1; s += 2) { var e = mesh(new T.Box(0.024, 0.006, 0.018), mat(c1, 0.5), s * 0.016, 0.0, -R * 0.98); e.rotation.y = s * 0.3; g.add(e); }
  return g;
}
B.coquillage = function () { var g = fanShell(0.07, 18, 0.045, 0xffc4b8, 0xe9806e, false, 1); g.position.set(0, 0.0, 0); var w = new T.Group(); w.add(g); return w; };
B.saint_jacques = function () { var g = fanShell(0.085, 22, 0.032, 0xffc08a, 0xd9643a, true, 2); g.position.set(0, 0.0, 0); var w = new T.Group(); w.add(g); return w; };
B.nacre = function () {
  var g = new T.Group();
  var bot = lump(0.07, 3, 0.1, 20, 3); deform(bot, function (v) { v.y = -Math.abs(v.y) * 0.4 + 0.025; v.z *= 1.25; });
  paint(bot, function (v) { return v.y > 0.02 ? mix(col(0xeae6f4), col(0xc8e2f0), 0.5 + 0.5 * Math.sin(v.x * 80 + v.z * 60)) : mix(col(0x7a7068), col(0xa89c8c), 0.5 + 0.5 * noise3(v.x * 40, v.y * 40, v.z * 40)); });
  g.add(mesh(bot, vmat(0.25)));
  var top = lump(0.068, 3, 0.1, 18, 7); deform(top, function (v) { v.y = Math.abs(v.y) * 0.35; v.z *= 1.25; });
  paint(top, function (v) { return mix(col(0x847a70), col(0xb2a898), 0.5 + 0.5 * noise3(v.x * 50, v.y * 50, v.z * 50)); });
  var t = mesh(top, vmat(0.85)); t.position.set(0, 0.03, -0.06); t.rotation.x = -1.05; g.add(t);
  g.add(mesh(new T.Sphere(0.016, 20, 14), mat(0xfbf6f0, 0.15, { metalness: 0.1 }), 0, 0.038, 0.01));
  return g;
};

// ARGILE : motte d'argile humide avec une tranche nette
B.argile = function () {
  var g = new T.Group();
  var geo = lump(0.085, 3, 0.12, 10, 2); deform(geo, function (v) { v.y *= 0.65; if (v.x > 0.05) v.x = 0.05 + (v.x - 0.05) * 0.15; v.y += 0.055; });
  paint(geo, function (v) { return v.x > 0.048 ? col(0xc87a52) : mix(col(0xa9603c), col(0xc07850), 0.5 + 0.5 * noise3(v.x * 30, v.y * 30, v.z * 30)); });
  g.add(mesh(geo, vmat(0.35)));
  return g;
};

// TRUFFE : boule noire à verrues + une tranche marbrée
B.truffe = function () {
  var g = new T.Group();
  var geo = new T.Ico(0.055, 4); geo.deleteAttribute('normal'); geo.deleteAttribute('uv'); geo = mergeVertices(geo);
  deform(geo, function (v) { var n = Math.abs(Math.sin(v.x * 230) * Math.sin(v.y * 230) * Math.sin(v.z * 230)); v.multiplyScalar(1 + 0.05 * n + 0.08 * noise3(v.x * 18, v.y * 18, v.z * 18)); v.y += 0.05; });
  paint(geo, function (v) { return mix(col(0x241a16), col(0x3e2e26), 0.5 + 0.5 * noise3(v.x * 90, v.y * 90, v.z * 90)); });
  g.add(mesh(geo, vmat(0.8)));
  var sl = mesh(new T.Cyl(0.038, 0.038, 0.008, 18), null, 0.07, 0.006, 0.04);
  var sg = new T.Cyl(0.038, 0.038, 0.008, 24); paint(sg, function (v) { return mix(col(0x4a362c), col(0xd8c6b0), smooth(0.7, 1, Math.abs(Math.sin(v.x * 140 + Math.sin(v.z * 90) * 2)))); });
  sl = mesh(sg, vmat(0.7), 0.075, 0.006, 0.035); g.add(sl);
  return g;
};

// PELOTE DE LAINE : boule enroulée de fils + bout de fil qui pend
B.laine = function () {
  var g = new T.Group(), c = mat(0xf6e6ee, 0.95), c2 = mat(0xeed6e2, 0.95), R = rnd(4);
  g.add(mesh(new T.Sphere(0.068, 24, 18), c2, 0, 0.07, 0));
  for (var i = 0; i < 26; i++) {
    var t = mesh(new T.Torus(0.069, 0.0045, 5, 40), i % 2 ? c : c2, 0, 0.07, 0);
    t.rotation.set(R() * Math.PI, R() * Math.PI, R() * Math.PI); g.add(t);
  }
  stem(g, [[0.05, 0.03, 0.05], [0.08, 0.008, 0.07], [0.12, 0.004, 0.06], [0.15, 0.004, 0.09]], 0.004, 0xf6e6ee, 0.95);
  return g;
};

// POUSSE DE BAMBOU : pousse conique à gaines superposées, brun doré et vert
B.pousse = function () {
  var g = new T.Group();
  for (var k = 0; k < 6; k++) {
    var h0 = k * 0.03, r0 = 0.05 * (1 - k / 7), h = 0.11 - k * 0.008;
    var geo = lathe([[r0, 0], [r0 * 0.7, h * 0.6], [0.002, h]], 20);
    deform(geo, function (v, a) { v.x += Math.cos(a) * 0.002; v.y += Math.max(0, Math.cos(a + k * 2.4)) * 0.02 * (v.y / h); });
    paint(geo, function (v, a, hh) { return mix(col(k < 3 ? 0x9a6a3a : 0xb08a4a), col(k < 3 ? 0xc8a060 : 0x8fb04a), hh / h); });
    var m = mesh(geo, vmat(0.7, { side: 2 }), 0, h0, 0); m.rotation.y = k * 2.4; g.add(m);
  }
  return g;
};


// ---------- 3e lot ----------
// texture dessinée sur canvas (mise en cache)
const TEX: Record<string, THREE.Texture> = {};
function canvasTex(key, w, h, draw) {
  if (TEX[key]) return TEX[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (TEX[key] = t);
}
function hexCss(h) { return '#' + (h >>> 0).toString(16).padStart(6, '0'); }
function texMat(tex, rough, opts) { const o = { map: tex, roughness: rough, metalness: 0 }; for (const k in opts) o[k] = opts[k]; return softLook(new T.Mat(o), 0.15); }

// TICKET : billet en carton crème, talon détachable pointillé, bande colorée, coins découpés
B.ticket = function () {
  const tex = canvasTex('ticket', 512, 256, function (c, w, h) {
    c.fillStyle = '#fbf1d6'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#e05a4a'; c.fillRect(0, 0, w, 46); c.fillRect(0, h - 46, w, 46);
    c.fillStyle = '#2e6f8e'; c.fillRect(360, 46, 6, h - 92);
    c.setLineDash([10, 10]); c.strokeStyle = '#8a6a4a'; c.lineWidth = 4; c.beginPath(); c.moveTo(372, 50); c.lineTo(372, h - 50); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#5a3a24'; c.font = 'bold 64px sans-serif'; c.textAlign = 'center'; c.fillText('BILLET', 180, 140);
    c.font = '28px sans-serif'; c.fillText('Petite Île à Deux', 180, 184);
    c.font = 'bold 40px sans-serif'; c.fillText('N°', 440, 120); c.fillText('07', 440, 170);
    c.fillStyle = '#e8b84a'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(30 + i * 60, h - 23, 9, 0, 6.3); c.fill(); }
  });
  const sh = new THREE.Shape(), W = 0.2, H = 0.1, n = 0.012;
  sh.moveTo(-W / 2 + n, -H / 2); sh.lineTo(W / 2 - n, -H / 2); sh.absarc(W / 2, -H / 2, n, Math.PI, Math.PI / 2, true);
  sh.lineTo(W / 2, H / 2 - n); sh.absarc(W / 2, H / 2, n, -Math.PI / 2, -Math.PI, true); sh.lineTo(-W / 2 + n, H / 2);
  sh.absarc(-W / 2, H / 2, n, 0, -Math.PI / 2, true); sh.lineTo(-W / 2, -H / 2 + n); sh.absarc(-W / 2, -H / 2, n, Math.PI / 2, 0, true);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: false, curveSegments: 6 });
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + W / 2) / W, (p.getY(i) + H / 2) / H);
  const m = mesh(geo, texMat(tex, 0.85)); m.rotation.x = -Math.PI / 2 + 0.25; m.position.y = 0.03;
  const g = new T.Group(); g.add(m); return g;
};

// CADEAU : boîte en papier à pois, ruban croisé, gros nœud à deux boucles et pans
B.cadeau = function () {
  const tex = canvasTex('cadeau', 256, 256, function (c, w, h) {
    c.fillStyle = '#f08a8a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff3e6';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { c.beginPath(); c.arc(16 + x * 32 + (y % 2) * 16, 16 + y * 32, 6, 0, 6.3); c.fill(); }
  });
  const g = new T.Group(), S = 0.16, rib = mat(0xf6d34a, 0.35), paper = texMat(tex, 0.7);
  g.add(mesh(new T.Box(S, S * 0.8, S), paper, 0, S * 0.4, 0));
  g.add(mesh(new T.Box(S * 1.06, S * 0.16, S * 1.06), paper, 0, S * 0.82, 0)); // couvercle
  g.add(mesh(new T.Box(S * 1.075, S * 0.905, 0.022), rib, 0, S * 0.452, 0));
  g.add(mesh(new T.Box(0.022, S * 0.905, S * 1.075), rib, 0, S * 0.452, 0));
  for (const s of [-1, 1]) {
    const loop = mesh(new T.Torus(0.035, 0.009, 8, 20), rib, s * 0.035, S * 0.92 + 0.022, 0); loop.scale.set(1.2, 0.8, 0.6); loop.rotation.set(0, 0, s * 0.5); g.add(loop);
    const tail = mesh(new T.Box(0.018, 0.005, 0.06), rib, s * 0.02, S * 0.91, 0.04); tail.rotation.set(0.3, s * 0.5, 0); g.add(tail);
  }
  g.add(mesh(new T.Sphere(0.014, 12, 10), rib, 0, S * 0.92 + 0.012, 0));
  return g;
};

// CRISTAL DE GLACE : amas de prismes hexagonaux pointus, bleu glacier translucide
B.cristal = function () {
  const g = new T.Group(), R = rnd(12), m1 = mat(0xbfe8ff, 0.08, { transparent: true, opacity: 0.82, emissive: 0x2a6a9a, emissiveIntensity: 0.15 }), m2 = mat(0xe4f6ff, 0.05, { transparent: true, opacity: 0.88 });
  const base = lump(0.06, 2, 0.15, 12, 3); deform(base, function (v) { v.y *= 0.4; v.y += 0.015; });
  paint(base, function (v) { return mix(col(0x9aa8b6), col(0xd8e2ea), 0.5 + 0.5 * noise3(v.x * 40, v.y * 40, v.z * 40)); });
  g.add(mesh(base, vmat(0.8)));
  for (let i = 0; i < 7; i++) {
    const r = 0.012 + R() * 0.014, L = 0.08 + R() * 0.12 - (i ? 0 : -0.05);
    const prism = lathe([[r, 0], [r, L], [0, L + r * 2.2]], 6); prism.computeVertexNormals();
    const c = mesh(prism, i % 2 ? m1 : m2);
    const a = i * 2.3, tilt = i ? 0.35 + R() * 0.35 : 0.05;
    c.position.set(Math.cos(a) * 0.025 * (i ? 1 : 0), 0.02, Math.sin(a) * 0.025 * (i ? 1 : 0));
    c.rotation.order = 'YXZ'; c.rotation.set(tilt, -a + Math.PI / 2, 0); g.add(c);
  }
  return g;
};

// FLOCON GÉANT : étoile à 6 branches avec ramifications, glace blanche nacrée, épaisse
B.flocon = function () {
  const g = new T.Group(), m = mat(0xf4fbff, 0.2, { emissive: 0x9fd4ff, emissiveIntensity: 0.12 });
  const arm = new T.Group();
  arm.add(mesh(new T.Box(0.012, 0.012, 0.13), m, 0, 0, 0.065));
  for (const [z, l] of [[0.05, 0.04], [0.085, 0.03], [0.11, 0.018]]) for (const s of [-1, 1]) {
    const b = mesh(new T.Box(0.008, 0.01, l), m, s * l * 0.35, 0, z + l * 0.35); b.rotation.y = s * 0.9; arm.add(b);
  }
  const tip = mesh(new T.Ico(0.012, 0), m, 0, 0, 0.135); arm.add(tip);
  for (let i = 0; i < 6; i++) { const a = arm.clone(); a.rotation.y = i * Math.PI / 3; g.add(a); }
  const hex = mesh(new T.Cyl(0.028, 0.028, 0.016, 6), m); g.add(hex);
  g.rotation.x = Math.PI / 2 - 0.35; g.position.y = 0.14;
  const w = new T.Group(); w.add(g); return w;
};

// CHAMPIGNONS
function shroom(capHex, capHex2, stemHex, capR, capH, stemH, spots, seed) {
  const g = new T.Group();
  const st = lathe([[capR * 0.42, 0], [capR * 0.36, stemH * 0.3], [capR * 0.3, stemH * 0.85], [capR * 0.32, stemH]], 18);
  deform(st, function (v) { const k = 1 + 0.04 * noise3(v.x * 50, v.y * 20, v.z * 50 + seed); v.x *= k; v.z *= k; });
  paint(st, function (v, a, h) { return mix(col(stemHex), col(0xffffff), 0.2 + 0.3 * (h / stemH)); });
  g.add(mesh(st, vmat(0.75)));
  const cap = lathe([[0, capH * 0.05], [capR * 0.35, 0.0], [capR * 0.9, capH * 0.05], [capR, capH * 0.25], [capR * 0.9, capH * 0.65], [capR * 0.55, capH * 0.95], [0, capH]], 36);
  paint(cap, function (v, a, h) { return h < capH * 0.08 ? col(0xf2e2c8) : mix(col(capHex2), col(capHex), smooth(0.1, 0.7, h / capH)); });
  const c = mesh(cap, vmat(0.45)); c.position.y = stemH * 0.95; g.add(c);
  if (spots) {
    const R = rnd(seed), sm = mat(0xfffaf0, 0.6);
    for (let i = 0; i < spots; i++) {
      const a = R() * 6.28, f = 0.3 + R() * 0.55; const rr = capR * Math.sqrt(Math.max(0, 1 - Math.pow((f - 0.25) / 0.78, 2))) * 0.97, y = stemH * 0.95 + capH * f;
      const s = mesh(new T.Sphere(capR * (0.08 + R() * 0.06), 8, 6), sm, Math.cos(a) * rr, y, Math.sin(a) * rr); s.scale.set(1, 0.45, 1);
      s.lookAt(new THREE.Vector3(Math.cos(a) * rr * 3, y + capH, Math.sin(a) * rr * 3)); g.add(s);
    }
  }
  return g;
}
B.champi_rouge = function () {
  const g = shroom(0xd8281e, 0xff6a4a, 0xf3ead8, 0.085, 0.07, 0.09, 16, 3);
  const ring = mesh(new T.Cyl(0.034, 0.028, 0.012, 18, 1, true), mat(0xf6efe0, 0.7, { side: 2 }), 0, 0.07, 0); g.add(ring);
  const s = shroom(0xd8281e, 0xff6a4a, 0xf3ead8, 0.045, 0.04, 0.05, 7, 9); s.position.set(0.075, 0, 0.04); s.rotation.z = -0.2; g.add(s);
  return g;
};
B.champi_brun = function () { // cèpe : chapeau brun bombé, pied ventru clair réticulé
  const g = shroom(0x8a5228, 0xb87a44, 0xe8d6b0, 0.075, 0.075, 0.07, 0, 4);
  const s = shroom(0x7a4824, 0xa86a38, 0xe8d6b0, 0.045, 0.045, 0.045, 0, 8); s.position.set(-0.07, 0, 0.035); s.rotation.z = 0.18; g.add(s);
  return g;
};
B.champi_rare = function () { // champignon lumineux : petit bouquet bleu clair qui brille
  const g = new T.Group();
  [[0, 0, 0, 1], [0.05, 0, 0.03, 0.7], [-0.045, 0, 0.035, 0.6], [0.01, 0, -0.05, 0.55]].forEach(function (p, i) {
    const s = shroom(0x6ad8ff, 0xc8f6ff, 0xe8fbff, 0.05 * p[3], 0.045 * p[3], 0.11 * p[3], 0, 20 + i);
    s.position.set(p[0], 0, p[2]); s.rotation.z = (i % 2 ? 1 : -1) * 0.15 * i; g.add(s);
  });
  g.traverse(function (o) { if (o.isMesh) o.material = mat(0xffffff, 0.35, { vertexColors: true, emissive: 0x2ab8e8, emissiveIntensity: 0.55 }); });
  return g;
};

// SACHETS DE GRAINES : enveloppe en papier, rabat plié, illustration de la plante (fleur, légume, arbre, tournesol)
export function seedPacket(id: string, color: number, kind: string) {
  const key = 'graine:' + kind + ':' + color;
  const tex = canvasTex(key, 256, 340, function (c, w, h) {
    c.fillStyle = '#f7ecd2'; c.fillRect(0, 0, w, h);
    c.fillStyle = hexCss(color); c.fillRect(0, 0, w, 54); c.fillRect(0, h - 30, w, 30);
    c.strokeStyle = '#8a6a4a'; c.lineWidth = 3; c.strokeRect(14, 70, w - 28, h - 116);
    c.fillStyle = '#d9ecc6'; c.fillRect(16, 72, w - 32, h - 120);
    const cx = w / 2, cy = 190;
    // tige + feuilles
    c.strokeStyle = '#4e8a32'; c.lineWidth = 8; c.beginPath(); c.moveTo(cx, 290); c.lineTo(cx, cy + 10); c.stroke();
    c.fillStyle = '#5fa03c';
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * 28, 255, 30, 12, s * -0.5, 0, 6.3); c.fill(); }
    if (kind === 'veg') {
      c.fillStyle = hexCss(color); c.beginPath(); c.arc(cx, cy, 46, 0, 6.3); c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(cx - 16, cy - 16, 13, 0, 6.3); c.fill();
      c.fillStyle = '#3f7a2a'; c.beginPath(); c.ellipse(cx + 12, cy - 50, 22, 9, -0.5, 0, 6.3); c.fill();
    } else if (kind === 'sun') {
      c.fillStyle = '#ffc928'; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; c.beginPath(); c.ellipse(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40, 22, 9, a, 0, 6.3); c.fill(); }
      c.fillStyle = '#6a3a1a'; c.beginPath(); c.arc(cx, cy, 28, 0, 6.3); c.fill();
    } else if (kind === 'tree') {
      c.fillStyle = '#8a5a34'; c.fillRect(cx - 9, cy, 18, 90);
      c.fillStyle = '#4e9a3a'; for (const [x, y, r] of [[0, -20, 44], [-34, 8, 32], [34, 8, 32]]) { c.beginPath(); c.arc(cx + x, cy + y, r, 0, 6.3); c.fill(); }
    } else {
      c.fillStyle = hexCss(color); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; c.beginPath(); c.arc(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30, 24, 0, 6.3); c.fill(); }
      c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(cx, cy, 18, 0, 6.3); c.fill();
    }
    c.fillStyle = '#ffffff'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText('GRAINES', cx, 38);
  });
  const g = new T.Group(), W = 0.15, H = 0.2, D = 0.022;
  const geo = new T.Box(W, H, D, 6, 8, 1); // UV de la face avant seulement : les autres faces prennent le papier
  const front = mesh(geo, [mat(0xf2e4c4, 0.8), mat(0xf2e4c4, 0.8), mat(color, 0.7), mat(0xf2e4c4, 0.8), texMat(tex, 0.75), mat(0xeadbb8, 0.8)], 0, H / 2, 0);
  // gonflement léger (sachet plein)
  deform(geo, function (v) { const k = 1 - Math.pow(Math.abs(v.y) / (H / 2), 4); v.z *= 1 + 0.6 * k * (1 - Math.pow(Math.abs(v.x) / (W / 2), 2)); });
  g.add(front);
  const flap = mesh(new T.Box(W * 1.01, 0.03, 0.006), mat(color, 0.6), 0, H + 0.005, -0.006); flap.rotation.x = -0.5; g.add(flap);
  g.rotation.x = -0.25; const w = new T.Group(); w.add(g); return w;
}

// POUSSE DORÉE : jeune arbre à Poufs, tige fine et feuilles d'or, motte de terre
B.pousse_poufs = function () {
  const g = new T.Group();
  const soil = lump(0.05, 2, 0.15, 14, 2); deform(soil, function (v) { v.y *= 0.45; v.y += 0.015; });
  paint(soil, function (v) { return mix(col(0x5a3a22), col(0x7a5232), 0.5 + 0.5 * noise3(v.x * 40, v.y * 40, v.z * 40)); });
  g.add(mesh(soil, vmat(0.95)));
  stem(g, [[0, 0.03, 0], [0.006, 0.09, 0], [-0.004, 0.15, 0.004], [0.002, 0.2, 0]], 0.0045, 0x8a6a2a, 0.6);
  for (let i = 0; i < 5; i++) {
    const y = 0.08 + i * 0.028, a = i * 2.4;
    leaf(g, 0.06 - i * 0.004, 0.035, 0.5, 'ovale', 0xffcf3a, 0xe0a020, Math.cos(a) * 0.004, y, Math.sin(a) * 0.004, a, -0.5, 0, 40 + i);
  }
  g.traverse(function (o) { if (o.isMesh && o.material.vertexColors && o.material.side === 2) o.material = mat(0xffffff, 0.3, { vertexColors: true, side: 2, metalness: 0.4, emissive: 0x6a4a00, emissiveIntensity: 0.25 }); });
  return g;
};

// ---------- décos posables (taille réelle, en mètres) ----------
// COFFRE : planches de chêne, ferrures forgées rivetées, couvercle bombé, serrure
B.deco_coffre = function () {
  const g = new T.Group(), W = 0.86, D = 0.56, H = 0.42;
  const oak = [mat(0x9a6236, 0.75), mat(0x8a5630, 0.78), mat(0xa86c3c, 0.72)], iron = mat(0x3a3836, 0.45, { metalness: 0.7 }), rivet = mat(0x6a6660, 0.3, { metalness: 0.8 });
  for (let i = 0; i < 4; i++) { // planches horizontales de la caisse
    const h = H / 4, y = h * (i + 0.5);
    g.add(mesh(new T.Box(W, h - 0.008, D), oak[i % 3], 0, y, 0));
  }
  const lid = new T.Cyl(D / 2, D / 2, W, 20, 1, false, 0, Math.PI);
  paint(lid, function (v) { return mix(col(0x9a6236), col(0x7e4e2a), 0.5 + 0.5 * Math.sin(Math.atan2(v.x, v.z) * 10)); });
  const L = mesh(lid, vmat(0.75)); L.rotation.z = Math.PI / 2; L.scale.set(0.55, 1, 1); L.position.y = H; g.add(L);
  for (const x of [-0.3, 0, 0.3]) {
    g.add(mesh(new T.Box(0.06, H + 0.004, D + 0.012), iron, x, H / 2, 0));
    const arc = mesh(new T.Torus(D / 2 + 0.004, 0.012, 6, 20, Math.PI), iron, x, H, 0); arc.rotation.y = Math.PI / 2; arc.scale.set(1, 0.55, 1); g.add(arc);
    for (const y of [0.06, H - 0.06]) for (const z of [-1, 1]) g.add(mesh(new T.Sphere(0.011, 8, 6), rivet, x, y, z * (D / 2 + 0.008)));
  }
  for (const s of [-1, 1]) for (const z of [-1, 1]) g.add(mesh(new T.Box(0.07, 0.07, 0.07), iron, s * (W / 2 - 0.03), 0.035, z * (D / 2 - 0.03)));
  g.add(mesh(new T.Box(0.12, 0.14, 0.03), mat(0xc9962e, 0.3, { metalness: 0.75 }), 0, H - 0.02, D / 2 + 0.01));
  { const key = mesh(new T.Cyl(0.012, 0.012, 0.02, 8), mat(0x2a2624, 0.5), 0, H - 0.04, D / 2 + 0.03); key.rotation.x = Math.PI / 2; g.add(key); } // (avant : tournait tout le coffre)
  for (const s of [-1, 1]) { const h = mesh(new T.Torus(0.045, 0.01, 6, 14, Math.PI), iron, s * (W / 2 + 0.012), H * 0.7, 0); h.rotation.set(0, Math.PI / 2, Math.PI); g.add(h); }
  return g;
};
// POUBELLE DU PARC : corbeille ronde en lattes de bois, cerclages de fer, couvercle à toit pointu
B.deco_poubelle = function () {
  const g = new T.Group(), R = 0.22, H = 0.62, n = 14, wood = [mat(0x8f6a3e, 0.8), mat(0xa47a48, 0.78)], iron = mat(0x2f3a33, 0.4, { metalness: 0.65 });
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const sl = mesh(new T.Box(0.085, H, 0.022), wood[i % 2], Math.cos(a) * R, H / 2 + 0.04, Math.sin(a) * R); sl.rotation.y = -a + Math.PI / 2; g.add(sl); }
  for (const y of [0.12, H * 0.55, H - 0.01]) { const t = mesh(new T.Torus(R + 0.014, 0.012, 6, 32), iron, 0, y, 0); t.rotation.x = Math.PI / 2; g.add(t); }
  g.add(mesh(new T.Cyl(R - 0.01, R - 0.01, 0.02, 24), mat(0x3a2a1c, 0.9), 0, 0.05, 0));
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; g.add(mesh(new T.Box(0.04, 0.05, 0.04), iron, Math.cos(a) * R * 0.9, 0.025, Math.sin(a) * R * 0.9)); }
  const roof = mesh(new T.Cone(R + 0.05, 0.16, 8), mat(0x36463a, 0.5, { metalness: 0.5 }), 0, H + 0.12 + 0.08, 0); g.add(roof);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; g.add(mesh(new T.Cyl(0.008, 0.008, 0.12, 6), iron, Math.cos(a) * (R + 0.01), H + 0.06, Math.sin(a) * (R + 0.01))); }
  g.add(mesh(new T.Sphere(0.025, 10, 8), mat(0xc9962e, 0.3, { metalness: 0.75 }), 0, H + 0.29, 0));
  return g;
};
// PAS JAPONAIS : 3 pierres plates naturelles, à fleur du sol (on marche dessus)
B.deco_paves = function () {
  const g = new T.Group();
  [[-0.2, -0.2, 0.2, 1], [0.18, -0.05, 0.17, 2], [-0.05, 0.24, 0.16, 3]].forEach(function (p) {
    const geo = lump(p[2], 2, 0.16, 9, p[3]); deform(geo, function (v) { v.y = Math.max(-0.01, v.y) * 0.22; });
    paint(geo, function (v) { const n = noise3(v.x * 40, v.y * 40, v.z * 40); return mix(mix(col(0x8e8a82), col(0xb8b2a6), 0.5 + 0.5 * noise3(v.x * 9, 0, v.z * 9)), n > 0.55 ? col(0x6a8a4a) : col(0xcfc8b8), Math.abs(n) > 0.55 ? 0.35 : 0); });
    const m = mesh(geo, vmat(0.9), p[0], 0.0, p[1]); m.rotation.y = p[3] * 1.3; g.add(m);
  });
  return g;
};

// ---------- 4e lot ----------
// LAMPE DE CHEVET : pied balustre en céramique émaillée, col en laiton, abat-jour plissé en tissu, lueur chaude
B.deco_lampe = function () {
  const g = new T.Group();
  const base = lathe([[0, 0], [0.075, 0], [0.078, 0.012], [0.06, 0.03], [0.085, 0.09], [0.095, 0.15], [0.075, 0.22], [0.035, 0.26], [0.028, 0.29], [0, 0.29]], 40);
  paint(base, function (v, a, h) { return mix(col(0x5f8f7a), col(0x8fc0a8), smooth(0.05, 0.2, h) * (0.5 + 0.5 * Math.cos(a - 0.7))); });
  g.add(mesh(base, vmat(0.2)));
  const brass = mat(0xc99a3e, 0.3, { metalness: 0.8 });
  g.add(mesh(new T.Cyl(0.009, 0.012, 0.12, 10), brass, 0, 0.35, 0));
  g.add(mesh(new T.Cyl(0.03, 0.03, 0.012, 16), brass, 0, 0.295, 0));
  const shade = lathe([[0.15, 0.36], [0.085, 0.52]], 64); shade.computeVertexNormals();
  deform(shade, function (v, a) { const k = 1 + 0.025 * Math.abs(Math.sin(a * 14)); v.x *= k; v.z *= k; });
  paint(shade, function (v, a, h) { return mix(col(0xfff0d0), col(0xf6dcae), 0.5 + 0.5 * Math.sin(a * 14)); });
  g.add(mesh(shade, mat(0xffffff, 0.85, { vertexColors: true, side: 2, emissive: 0xffc070, emissiveIntensity: 0.25 })));
  for (const y of [0.362, 0.518]) { const t = mesh(new T.Torus(y < 0.4 ? 0.152 : 0.087, 0.005, 6, 48), mat(0xd9a05a, 0.6), 0, y, 0); t.rotation.x = Math.PI / 2; g.add(t); }
  g.add(mesh(new T.Sphere(0.03, 12, 10), mat(0xfff6dc, 0.2, { emissive: 0xffd890, emissiveIntensity: 1.2 }), 0, 0.42, 0));
  return g;
};
// TABOURET : assise ronde en bois tourné, 3 pieds écartés, barreau circulaire
B.deco_tabouret = function () {
  const g = new T.Group(), wood = mat(0xa8743e, 0.7), dark = mat(0x8a5c30, 0.75);
  const seat = lathe([[0, 0.43], [0.17, 0.43], [0.18, 0.44], [0.18, 0.46], [0.17, 0.47], [0, 0.472]], 36);
  paint(seat, function (v) { const r = Math.hypot(v.x, v.z); return mix(col(0xb27c44), col(0x93622f), 0.5 + 0.5 * Math.sin(r * 120 + noise3(v.x * 20, 0, v.z * 20))); });
  g.add(mesh(seat, vmat(0.65)));
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2;
    stem(g, [[Math.cos(a) * 0.1, 0.43, Math.sin(a) * 0.1], [Math.cos(a) * 0.15, 0.2, Math.sin(a) * 0.15], [Math.cos(a) * 0.19, 0.0, Math.sin(a) * 0.19]], 0.018, 0xa8743e, 0.7);
  }
  const ring = mesh(new T.Torus(0.15, 0.011, 6, 30), dark, 0, 0.18, 0); ring.rotation.x = Math.PI / 2; g.add(ring);
  return g;
};
// PORTILLON : poteaux à chapeau, barreaux arrondis, écharpe en Z, gonds et loquet en fer
B.deco_portillon = function () {
  const g = new T.Group(), wood = mat(0xd9a15a, 0.7), wood2 = mat(0xc48c48, 0.72), iron = mat(0x2e2c2a, 0.45, { metalness: 0.7 });
  for (const s of [-1, 1]) {
    g.add(mesh(new T.Box(0.1, 1.0, 0.1), wood2, s * 0.44, 0.5, 0));
    { const cap = mesh(new T.Cone(0.08, 0.08, 4), wood, s * 0.44, 1.04, 0); cap.rotation.y = Math.PI / 4; g.add(cap); }
  }
  const n = 6, w = 0.78;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n), h = 0.72 + 0.08 * Math.sin((i + 0.5) / n * Math.PI);
    g.add(mesh(new T.Box(0.085, h, 0.03), i % 2 ? wood : wood2, x, 0.12 + h / 2, 0));
    { const top = mesh(new T.Cyl(0.0425, 0.0425, 0.03, 12, 1, false, 0, Math.PI), i % 2 ? wood : wood2, x, 0.12 + h, 0); top.rotation.set(Math.PI / 2, 0, Math.PI / 2); g.add(top); }
  }
  for (const y of [0.25, 0.7]) g.add(mesh(new T.Box(w, 0.07, 0.03), wood2, 0, y, -0.03));
  const br = mesh(new T.Box(0.06, 0.58, 0.03), wood2, 0, 0.475, -0.03); br.rotation.z = Math.atan2(w - 0.1, 0.45); g.add(br);
  for (const y of [0.25, 0.7]) g.add(mesh(new T.Box(0.14, 0.025, 0.01), iron, -0.33, y, -0.05));
  g.add(mesh(new T.Box(0.06, 0.04, 0.03), iron, 0.37, 0.55, 0.03));
  g.add(mesh(new T.Torus(0.025, 0.006, 6, 14), iron, 0.33, 0.5, 0.035));
  return g;
};
// SAC DE POUFS : grand sac en toile de jute, col froncé lié d'une corde, étoile brodée, pièces qui débordent
B.sac_poufs = function () {
  const tex = canvasTex('jute', 256, 256, function (c, w, h) {
    c.fillStyle = '#c9a26a'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) { c.fillStyle = y % 8 ? 'rgba(120,80,40,.18)' : 'rgba(255,240,200,.12)'; c.fillRect(0, y, w, 2); }
    for (let x = 0; x < w; x += 4) { c.fillStyle = x % 8 ? 'rgba(120,80,40,.14)' : 'rgba(255,240,200,.1)'; c.fillRect(x, 0, 2, h); }
    // étoile à 16 branches brodée (symbole des Poufs)
    const cx = w * 0.5, cy = h * 0.55; c.fillStyle = '#e8b52a'; c.strokeStyle = '#8a5a1a'; c.lineWidth = 3; c.beginPath();
    for (let i = 0; i < 32; i++) { const r = i % 2 ? 16 : 36, a = i / 32 * Math.PI * 2 - Math.PI / 2; c.lineTo(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r); }
    c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff0b0'; c.beginPath(); c.ellipse(cx, cy, 4, 8, 0, 0, 6.3); c.fill();
  });
  const g = new T.Group();
  const geo = lathe([[0, 0], [0.12, 0.004], [0.19, 0.04], [0.215, 0.12], [0.2, 0.22], [0.13, 0.3], [0.07, 0.34], [0.065, 0.37], [0.11, 0.42], [0.13, 0.45]], 48);
  deform(geo, function (v, a, h) { const k = 1 + 0.04 * Math.sin(a * 7 + h * 10) * smooth(0.25, 0.45, h) + 0.03 * noise3(v.x * 12, v.y * 12, v.z * 12); v.x *= k; v.z *= k; });
  const sack = mesh(geo, texMat(tex, 0.95, { side: 2 })); sack.rotation.y = -Math.PI; g.add(sack); // étoile devant (+z)
  const rope = mesh(new T.Torus(0.072, 0.012, 6, 24), mat(0x9a6a36, 0.9), 0, 0.345, 0); rope.rotation.x = Math.PI / 2; g.add(rope);
  stem(g, [[0.06, 0.345, 0.03], [0.1, 0.3, 0.06], [0.12, 0.22, 0.07]], 0.009, 0x9a6a36, 0.9);
  const gold = mat(0xffc93a, 0.35, { metalness: 0.35, emissive: 0x6a4a00, emissiveIntensity: 0.2 }), R = rnd(16);
  for (let i = 0; i < 9; i++) { const c = mesh(new T.Cyl(0.032, 0.032, 0.008, 16), gold, (R() - 0.5) * 0.12, 0.43 + R() * 0.02, (R() - 0.5) * 0.12); c.rotation.set(R() - 0.5, 0, R() - 0.5); g.add(c); }
  for (let i = 0; i < 4; i++) { const a = 0.6 + i * 0.5; const c = mesh(new T.Cyl(0.032, 0.032, 0.008, 16), gold, Math.cos(a) * 0.27, 0.004 + (i % 2) * 0.008, Math.sin(a) * 0.27); c.rotation.set(0, 0, i % 2 ? 0.05 : 0); g.add(c); }
  return g;
};

/** Petite tente canadienne d'exposition (accueil du camping) : toile tendue sur faîtière, entrée ouverte, piquets et haubans. Taille ~0.9 m. */
export function miniTent(color: number): THREE.Group {
  const g = new T.Group(), L = 0.8, Wd = 0.7, H = 0.6;
  const canvas = mat(color, 0.85, { side: 2 }), dark = mat(new THREE.Color(color).multiplyScalar(0.7).getHex(), 0.9, { side: 2 }), wood = mat(0x8a5a36, 0.7), rope = mat(0xe8dcc0, 0.9), peg = mat(0x9aa0a8, 0.4, { metalness: 0.6 });
  g.add(mesh(new T.Box(Wd + 0.16, 0.01, L + 0.2), mat(0x6a7a4a, 0.95), 0, 0.005, 0)); // tapis de sol
  const slope = Math.hypot(Wd / 2, H), ang = Math.atan2(H, Wd / 2);
  for (const s of [-1, 1]) { // deux pans, légèrement creusés
    const geo = new T.Box(slope, 0.012, L, 8, 1, 6);
    deform(geo, (v) => { const u = 1 - Math.pow(v.x / (slope / 2), 2), w = 1 - Math.pow(v.z / (L / 2), 2); v.y -= 0.025 * u * w; });
    const pan = mesh(geo, canvas, s * Wd / 4, H / 2, 0); pan.rotation.z = -s * ang; g.add(pan);
  }
  const back = new THREE.Shape(); back.moveTo(-Wd / 2, 0); back.lineTo(Wd / 2, 0); back.lineTo(0, H); back.lineTo(-Wd / 2, 0);
  const bk = mesh(new THREE.ShapeGeometry(back), dark, 0, 0.005, -L / 2); g.add(bk);
  for (const s of [-1, 1]) { // rabats de l'entrée roulés le long des bords, attachés en bas
    const roll = mesh(new T.Cyl(0.026, 0.03, slope * 0.55, 10), canvas, s * Wd * 0.36, H * 0.26, L / 2 + 0.01); roll.rotation.z = s * (Math.PI / 2 - ang); g.add(roll);
    const tie = mesh(new T.Torus(0.03, 0.005, 6, 12), rope, s * Wd * 0.33, H * 0.3, L / 2 + 0.01); tie.rotation.z = s * (Math.PI / 2 - ang); tie.rotation.x = Math.PI / 2; g.add(tie);
  }
  for (const z of [-1, 1]) { g.add(mesh(new T.Cyl(0.012, 0.012, H + 0.06, 8), wood, 0, (H + 0.06) / 2, z * (L / 2 + 0.005))); }
  { const ridge = mesh(new T.Cyl(0.008, 0.008, L + 0.04, 6), wood, 0, H + 0.002, 0); ridge.rotation.x = Math.PI / 2; g.add(ridge); }
  for (const z of [-1, 1]) { // haubans avant/arrière + piquets
    stem(g, [[0, H + 0.05, z * (L / 2 + 0.01)], [0, H * 0.5, z * (L / 2 + 0.17)], [0, 0.02, z * (L / 2 + 0.32)]], 0.003, 0xe8dcc0, 0.9);
    g.add(mesh(new T.Cyl(0.006, 0.003, 0.05, 6), peg, 0, 0.02, z * (L / 2 + 0.32)));
    for (const s of [-1, 1]) { g.add(mesh(new T.Cyl(0.005, 0.003, 0.04, 6), peg, s * (Wd / 2 + 0.06), 0.02, z * L * 0.38)); stem(g, [[s * Wd * 0.42, H * 0.15, z * L * 0.38], [s * (Wd / 2 + 0.06), 0.03, z * L * 0.38]], 0.0025, 0xe8dcc0, 0.9); }
  }
  return g;
}

export const OBJETS3D = Object.keys(B);
/** Modèle de déco posable refait ici (deco.ts), ou null. */
export function decoMesh(id: string): THREE.Group | null { return objetMesh('deco_' + id); }
/** Modèle 3D d'un objet du sac (2e lot), ou null si l'id n'est pas géré ici. */
// ---------- 22/12 (8.1) : objets du sac jugés ratés sur la planche, refaits ----------
// PÉPITE D'OR (v2) : avant, métal sans reflet = bloc brun-noir à pointes. Pépite lisse et arrondie, or chaud brillant, creux plus sombres.
B.pepite = function () {
  var g = new T.Group();
  var geo = lump(0.07, 4, 0.2, 11, 4.2); deform(geo, function (v) { v.x *= 1.3; v.z *= 1.05; v.y *= 0.72; v.y += 0.05; });
  paint(geo, function (v) { var n = noise3(v.x * 30, v.y * 30, v.z * 30); var top = smooth(0.02, 0.1, v.y); return mix(mix(col(0xb87408), col(0xffc83a), smooth(-0.6, 0.6, n)), col(0xfff0a0), top * 0.3); });
  g.add(mesh(geo, vmat(0.2, { metalness: 0.25, emissive: 0x5a3c00, emissiveIntensity: 0.35 })));
  var R = rnd(9), m2 = mat(0xffe27a, 0.18, { metalness: 0.2, emissive: 0x6a4a00, emissiveIntensity: 0.3 });
  for (var i = 0; i < 3; i++) { var a = i * 2.2 + 0.4, s = mesh(lump(0.022 + R() * 0.01, 2, 0.2, 9, i + 3), m2, Math.cos(a) * 0.1, 0.018, Math.sin(a) * 0.08); s.scale.y = 0.7; g.add(s); }
  return g;
};

// CREVETTE : avant, un poisson rose. Corps en segments courbés en C, éventail de queue, tête pointue, yeux, antennes, pattes.
B.crevette = function () {
  var g = new T.Group(), Rr = 0.075, N = 7;
  var cA = mat(0xff8a6a, 0.45), cB = mat(0xffb59a, 0.45), dark = mat(0x2a1a14, 0.3);
  var tan = new T.V3();
  for (var k = 0; k < N; k++) {
    var t = k / (N - 1), a = -0.2 + t * 3.3, r = 0.034 * (1 - t * 0.55);
    var s = sphere(g, r, k % 2 ? 0xffb59a : 0xff8a6a, 0.45, Math.cos(a) * Rr, 0.04 + r * 0.6, Math.sin(a) * Rr, 1, 0.85, 1.35, 16);
    s.rotation.y = -a;
    // bande claire sous chaque segment (ventre)
  }
  // tête (carapace) au début de la courbe, pointe (rostre) vers l'avant
  var a0 = -0.45, hx = Math.cos(a0) * Rr, hz = Math.sin(a0) * Rr;
  var head = sphere(g, 0.04, 0xff7a5a, 0.4, hx, 0.064, hz, 1.05, 0.95, 1.4, 18); head.rotation.y = -a0;
  tan.set(-Math.sin(a0), 0, Math.cos(a0)).multiplyScalar(-1);   // direction de la tête (sens opposé à la courbe)
  var tip = new T.V3(hx, 0.075, hz).addScaledVector(tan, 0.065);
  stem(g, [[hx, 0.08, hz], [tip.x, tip.y + 0.01, tip.z]], 0.006, 0xff7a5a, 0.4);
  var side = new T.V3(Math.cos(a0), 0, Math.sin(a0));
  for (var sd of [-1, 1]) {
    var e = new T.V3(hx, 0.09, hz).addScaledVector(tan, 0.03).addScaledVector(side, sd * 0.022);
    g.add(mesh(new T.Sphere(0.009, 10, 8), dark, e.x, e.y, e.z));
    var a1 = e.clone().addScaledVector(tan, 0.08).addScaledVector(side, sd * 0.04); a1.y += 0.03;
    var a2 = e.clone().addScaledVector(tan, 0.16).addScaledVector(side, sd * 0.11); a2.y += 0.0;
    stem(g, [[e.x, e.y, e.z], [a1.x, a1.y, a1.z], [a2.x, a2.y, a2.z]], 0.0025, 0xd85a3a, 0.5);
  }
  // pattes sous le corps
  for (var k2 = 0; k2 < 5; k2++) { var a3 = 0.2 + k2 * 0.4; for (var sd2 of [-1, 1]) { var p = new T.V3(Math.cos(a3) * (Rr + sd2 * 0.012), 0.03, Math.sin(a3) * (Rr + sd2 * 0.012)); var q = p.clone(); q.x += Math.cos(a3) * sd2 * 0.02; q.z += Math.sin(a3) * sd2 * 0.02; q.y = 0.004; stem(g, [[p.x, p.y, p.z], [q.x, q.y, q.z]], 0.003, 0xff9a7a, 0.5); } }
  // queue en éventail au bout de la courbe
  var aT = -0.2 + 3.3 + 0.25, tx = Math.cos(aT) * Rr * 0.95, tz = Math.sin(aT) * Rr * 0.95;
  for (var f = -2; f <= 2; f++) { var fan = sphere(g, 0.026, f % 2 ? 0xff8a6a : 0xffc2a8, 0.45, tx, 0.03, tz, 0.55, 0.18, 1.2, 12); fan.rotation.y = -aT - f * 0.32; fan.position.x += Math.cos(aT + f * 0.32) * 0.02; fan.position.z += Math.sin(aT + f * 0.32) * 0.02; }
  return g;
};

// BOUTEILLE DE LAIT : avant, un tube et un bouchon bleu. Bouteille en verre épais à épaule ronde, lait blanc, capsule en alu, étiquette.
B.lait = function () {
  var g = new T.Group();
  var prof = [[0, 0], [0.052, 0.002], [0.058, 0.012], [0.06, 0.03], [0.06, 0.11], [0.056, 0.135], [0.042, 0.16], [0.03, 0.18], [0.028, 0.2], [0.031, 0.205], [0.031, 0.212], [0, 0.212]];
  g.add(mesh(lathe(prof, 32), mat(0xfdfbf4, 0.25, { emissive: 0xffffff, emissiveIntensity: 0.06 })));
  var cap = mesh(new T.Cyl(0.033, 0.033, 0.012, 24), mat(0x6aa8d8, 0.3), 0, 0.212, 0); g.add(cap);
  var capTop = mesh(new T.Sphere(0.033, 20, 8, 0, 6.29, 0, 0.5), mat(0x6aa8d8, 0.3), 0, 0.212, 0); capTop.scale.y = 0.3; g.add(capTop);
  var tex = canvasTex('lait-etiquette', 512, 128, function (c, w, h) {
    c.fillStyle = '#f7f0dc'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#4a8cc8'; c.fillRect(0, 0, w, 16); c.fillRect(0, h - 16, w, 16);
    c.fillStyle = '#3a6fa0'; c.font = 'bold 60px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (var x of [128, 384]) c.fillText('LAIT', x, h / 2 + 4);
    c.fillStyle = '#7cbf5a'; for (var x2 of [30, 226, 286, 482]) { c.beginPath(); c.arc(x2, h / 2, 10, 0, 7); c.fill(); }
  });
  var lab = new T.Cyl(0.0615, 0.0615, 0.05, 40, 1, true); g.add(mesh(lab, texMat(tex, 0.6, { side: 2 }), 0, 0.07, 0));
  return g;
};

// TRÈFLE À QUATRE FEUILLES : avant, 4 galets plats. Quatre feuilles en cœur avec le croissant pâle, tige courbe.
B.trefle = function () {
  var g = new T.Group();
  var sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.02, 0.012, 0.06, 0.03, 0.06, 0.06); sh.bezierCurveTo(0.06, 0.085, 0.03, 0.09, 0.0, 0.07); sh.bezierCurveTo(-0.03, 0.09, -0.06, 0.085, -0.06, 0.06); sh.bezierCurveTo(-0.06, 0.03, -0.02, 0.012, 0, 0);
  var geo = new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 14 });
  geo.deleteAttribute('uv');
  paint(geo, function (v) { var d = Math.hypot(v.x, v.y - 0.02); var band = Math.abs(d - 0.038) < 0.007 && v.y > 0.028 && Math.abs(v.x) > 0.008 ? 1 : 0; if (Math.abs(v.x) < 0.0035 && v.y < 0.06) return col(0x2f7a28); return band ? col(0xd2f0a8) : mix(col(0x2f8a2a), col(0x6cc24a), smooth(0, 0.07, d)); });
  var lm = vmat(0.55);
  for (var k = 0; k < 4; k++) { var ya = k * Math.PI / 2 + Math.PI / 4, l = mesh(geo, lm, -Math.sin(ya) * 0.012, 0.2, -Math.cos(ya) * 0.012); l.rotation.order = 'YXZ'; l.rotation.set(-Math.PI / 2 + 0.35, ya, 0); g.add(l); }
  stem(g, [[0, 0.2, 0], [0.015, 0.12, 0.01], [0.0, 0.05, 0.03], [-0.02, 0.005, 0.05]], 0.006, 0x4f9a3a, 0.6);
  return g;
};

// FRIANDISES DES ANIMAUX : avant, 8 bocaux identiques avec une étiquette qui flottait à côté.
// Bocal en verre à col, couvercle en bois et ficelle, étiquette collée autour, et un contenu différent pour chacun.
function treatJar(key, labelHex, fill) {
  var g = new T.Group();
  var prof = [[0, 0], [0.07, 0.002], [0.078, 0.015], [0.08, 0.04], [0.08, 0.15], [0.074, 0.17], [0.062, 0.18], [0.062, 0.195], [0, 0.195]];
  var glass = mat(0xe8f4f6, 0.08, { transparent: true, opacity: 0.32, depthWrite: false });
  g.add(mesh(lathe(prof, 32), glass));
  var lid = mesh(new T.Cyl(0.068, 0.068, 0.028, 28), mat(0xc58a52, 0.7), 0, 0.207, 0); g.add(lid);
  var knob = sphere(g, 0.02, 0xa8703e, 0.6, 0, 0.226, 0, 1, 0.55, 1, 14);
  var twine = mesh(new T.Torus(0.064, 0.004, 6, 28), mat(0xd9c08a, 0.9), 0, 0.186, 0); twine.rotation.x = Math.PI / 2; g.add(twine);
  var tex = canvasTex('friandise-' + key, 512, 96, function (c, w, h) {
    c.fillStyle = hexCss(labelHex); c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff8e8'; c.fillRect(0, 10, w, h - 20);
    c.fillStyle = hexCss(labelHex);
    for (var x of [64, 192, 320, 448]) { c.beginPath(); c.arc(x, h / 2 + 8, 14, 0, 7); c.fill(); for (var j = -1; j <= 1; j += 1) { c.beginPath(); c.arc(x + j * 15, h / 2 - 12 - (j ? 0 : 5), 7, 0, 7); c.fill(); } }
  });
  g.add(mesh(new T.Cyl(0.0815, 0.0815, 0.055, 40, 1, true), texMat(tex, 0.7, { side: 2 }), 0, 0.085, 0));
  var R = rnd(key.length * 13 + 7);
  fill(g, R, function () { var a = R() * 6.28, r = Math.sqrt(R()) * 0.06; return [Math.cos(a) * r, Math.sin(a) * r]; });
  return g;
}
B.friandise_lion = function () { return treatJar('lion', 0xe0a030, function (g, R, P) { var m = mat(0xd4943a, 0.8), m2 = mat(0xa8682a, 0.8); for (var i = 0; i < 46; i++) { var p = P(), b = mesh(new T.Box(0.024, 0.016, 0.024), i % 3 ? m : m2, p[0], 0.015 + R() * 0.12, p[1]); b.rotation.set(R() * 3, R() * 3, R() * 3); g.add(b); } }); };
B.friandise_panda = function () { return treatJar('panda', 0x6ab04a, function (g, R, P) { g.add(mesh(new T.Cyl(0.075, 0.075, 0.08, 28), mat(0xf0a828, 0.2, { transparent: true, opacity: 0.85 }), 0, 0.045, 0)); for (var i = 0; i < 9; i++) { var p = P(), b = mesh(new T.Cyl(0.008, 0.008, 0.1, 8), mat(0x8cc85a, 0.6), p[0], 0.1, p[1]); b.rotation.set(R() * 0.6 - 0.3, 0, R() * 0.6 - 0.3); g.add(b); } }); };
B.friandise_renard = function () { return treatJar('renard', 0xd8503a, function (g, R, P) { for (var i = 0; i < 40; i++) { var p = P(); sphere(g, 0.014, i % 4 ? 0xc8283a : 0x4a4a9a, 0.3, p[0], 0.015 + R() * 0.13, p[1]); } }); };
B.friandise_cerf = function () { return treatJar('cerf', 0x5a9a5a, function (g, R, P) { for (var i = 0; i < 16; i++) { var p = P(), s = mesh(lump(0.026, 2, 0.3, 30, i), mat(i % 3 ? 0x5a9a3a : 0x86b84a, 0.95), p[0], 0.02 + R() * 0.12, p[1]); g.add(s); } }); };
B.friandise_chat = function () { return treatJar('chat', 0x6aa8d8, function (g, R, P) { var C = [0xff9ab0, 0x9ad0f0, 0xfff0a0]; for (var i = 0; i < 22; i++) { var p = P(), y = 0.015 + R() * 0.13, c = C[i % 3], s = sphere(g, 0.014, c, 0.3, p[0], y, p[1], 1.6, 0.8, 0.9, 10); var ry = R() * 6.28; s.rotation.y = ry; var t2 = mesh(new T.Cone(0.01, 0.014, 6), mat(c, 0.3), p[0] - Math.cos(ry) * 0.026, y, p[1] + Math.sin(ry) * 0.026); t2.rotation.set(0, ry, Math.PI / 2); g.add(t2); } }); };
B.friandise_chien = function () { return treatJar('chien', 0xb8784a, function (g, R, P) { var m = mat(0xe2b878, 0.8); for (var i = 0; i < 14; i++) { var p = P(), y = 0.02 + R() * 0.12, o = new T.Group(); o.add(mesh(new T.Cyl(0.006, 0.006, 0.03, 8), m)); for (var e of [-1, 1]) for (var s2 of [-1, 1]) o.add(mesh(new T.Sphere(0.007, 8, 6), m, s2 * 0.005, e * 0.016, 0)); o.position.set(p[0], y, p[1]); o.rotation.set(R() * 3, R() * 3, R() * 3); g.add(o); } }); };
B.friandise_vache = function () { return treatJar('vache', 0xe8c84a, function (g, R, P) { var m = mat(0xe8cf6a, 0.9), m2 = mat(0xc8a848, 0.9); for (var i = 0; i < 70; i++) { var p = P(), s = mesh(new T.Cyl(0.002, 0.002, 0.07, 4), i % 3 ? m : m2, p[0] * 0.9, 0.02 + R() * 0.13, p[1] * 0.9); s.rotation.set(R() * 3, R() * 3, R() * 3); g.add(s); } }); };
B.friandise_alpaga = function () { return treatJar('alpaga', 0x9a7ac8, function (g, R, P) { for (var i = 0; i < 18; i++) { var p = P(), y = 0.02 + R() * 0.12; leaf(g, 0.04, 0.016, 0.4, 'lance', 0x5a9a4a, 0x8ac06a, p[0], y, p[1], R() * 6.28, R() * 2 - 1, 0, i + 1); if (i % 3 === 0) sphere(g, 0.008, 0xa87ad8, 0.5, p[0], y + 0.01, p[1]); } }); };

// NOIX DE COCO (8.2) : avant, une boule brune lisse. Coque ovale à fibres, trois « yeux » au sommet (même fruit qui tombe du palmier : rien à côté).
B.coco = function () {
  var g = new T.Group();
  var geo = new T.Sphere(0.1, 36, 26); geo.deleteAttribute('uv');
  deform(geo, function (v) { v.y *= 1.08; var a = Math.atan2(v.z, v.x); var k = 1 + 0.025 * Math.sin(a * 3) + 0.012 * noise3(v.x * 80, v.y * 30, v.z * 80); v.x *= k; v.z *= k; v.y += 0.108; });
  paint(geo, function (v) { var a = Math.atan2(v.z, v.x), f = 0.5 + 0.5 * Math.sin(a * 46 + noise3(v.x * 20, v.y * 20, v.z * 20) * 3); return mix(mix(col(0x5a3418), col(0x9a6a3e), f * 0.7), col(0x3a2210), smooth(0.17, 0.21, v.y) * 0.6); });
  g.add(mesh(geo, vmat(0.95)));
  for (var i = 0; i < 3; i++) { var a = i * 2.09 + 0.3; g.add(mesh(new T.Sphere(0.011, 10, 8), mat(0x2a160a, 0.8), Math.cos(a) * 0.022, 0.212, Math.sin(a) * 0.022)); }
  return g;
};
// ŒUFS DE DINO (8.2) : avant, deux galets dans une assiette plate. Nid de brindilles et trois gros œufs mouchetés.
B.oeuf = function () {
  var g = new T.Group(), R = rnd(31);
  for (var r = 0; r < 4; r++) for (var i = 0; i < 9; i++) { var a = i / 9 * 6.28 + r * 0.4, a2 = a + 0.9, rr = 0.15 - r * 0.012, y = 0.012 + r * 0.018;
    stem(g, [[Math.cos(a) * rr, y, Math.sin(a) * rr], [Math.cos(a + 0.45) * (rr + 0.012), y + 0.01, Math.sin(a + 0.45) * (rr + 0.012)], [Math.cos(a2) * rr, y, Math.sin(a2) * rr]], 0.008, r % 2 ? 0x8a5e34 : 0xb08050, 0.9); }
  g.add(mesh(new T.Cyl(0.13, 0.11, 0.02, 24), mat(0xc8a46a, 0.95), 0, 0.01, 0));
  var eggProf = [[0, 0], [0.03, 0.004], [0.05, 0.03], [0.056, 0.06], [0.05, 0.1], [0.032, 0.13], [0, 0.142]];
  var E = [[-0.045, -0.02, 0.35, 0.2], [0.05, -0.015, -0.3, 1.4], [0.0, 0.05, 0.1, 2.6]];
  E.forEach(function (e, k) {
    var geo = lathe(eggProf, 28); geo.deleteAttribute('uv');
    paint(geo, function (v) { var n = noise3(v.x * 70 + k, v.y * 70, v.z * 70 - k); return n > 0.55 ? col(k === 1 ? 0x7aa86a : 0xc07a4a) : mix(col(0xfaf1dc), col(k === 1 ? 0xd8ecd0 : 0xf2dcc0), 0.5 + 0.3 * n); });
    var m = mesh(geo, vmat(0.45), e[0], 0.02, e[1]); m.rotation.set(e[2], e[3], e[2] * 0.6); g.add(m);
  });
  return g;
};

export function objetMesh(id: string, def?: any): THREE.Group | null {
  if (id.startsWith('graine_') && def && !B[id]) {
    const kind = id === 'graine_tournesol' ? 'sun' : def.plant === 'veg' ? 'veg' : def.plant === 'tree' ? 'tree' : 'flower';
    try { const o = seedPacket(id, def.color ?? 0xf0c060, kind); o.userData.objet3d = id; return o; } catch (e) { console.error('[objets3d] ' + id, e); return null; }
  }
  if (def && def.kind === 'flower' && !B[id] && !id.startsWith('graine_')) {   // 22/12 (8.2) : fleurs cueillies = la vraie espèce (tulipe, rose, cosmos, pensée, anémone, lys, jacinthe, chrysanthème) comme plantée sur l'île ; avant, la même marguerite plate pour toutes
    try { const o = fleur3d(def.color ?? 0xff8ab4, 1, flowerSpecies(id) ?? 'cosmos'); o.userData.objet3d = id; return o; } catch (e) { console.error('[objets3d] ' + id, e); return null; }
  }
  if (!B[id]) return null;
  try { const o = bake(B[id]()); grainAuto(o, BOIS_PLANCHES.test(id) ? 3 : 1); o.userData.objet3d = id; return o; }   // 23/12 : grain de matière (peau, écorce, pierre ; métal brossé ; planches pour le bois travaillé)
  catch (e) { console.error('[objets3d] ' + id, e); return null; }
}

const BOIS_PLANCHES = /^deco_(coffre|tabouret|portillon)$/;

/** Fusionne toutes les pièces d'un même matériau en un seul mesh (peu d'appels de dessin, utile au potager). */
function bake(root: THREE.Object3D): THREE.Group {
  root.updateMatrixWorld(true);
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>();
  root.traverse((o: any) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (!o.material.map) g.deleteAttribute('uv');
    const ng = g.index ? g : g;
    (by.get(o.material) ?? by.set(o.material, []).get(o.material)).push(ng);
  });
  const out = new THREE.Group();
  for (const [m, list] of by) {
    const mixed = list.some((g) => !g.index) && list.some((g) => g.index);
    const L2 = mixed ? list.map((g) => (g.index ? g.toNonIndexed() : g)) : list;
    const merged = L2.length > 1 ? mergeGeometries(L2, false) : L2[0];
    if (!merged) continue;
    const me = new THREE.Mesh(merged, m); me.castShadow = true; me.receiveShadow = true; out.add(me);
  }
  return out;
}

export { T as T3, col, mat, vmat, mesh, rnd, noise3, lathe, deform, paint, mix, smooth, stem, lump, bake };
