// @ts-nocheck — code géométrique écrit en JS simple (pas de types utiles ici)
/* =====================================================================
 Petite Île à Deux — RÉCOLTES DU POTAGER EN VRAIE 3D  (produits3d)
 ---------------------------------------------------------------------
 Appelé au début de itemMesh() (props.ts), qui fabrique le modèle d'un objet
 (sac, main, sol, vignettes). Si l'id n'est pas géré ici, on renvoie null
 et le jeu garde son ancien modèle.

 Modèles refaits (d'après le vrai légume, stylisés « cosy cartoon ») :
   fraise, melon, pasteque, aubergine, poivron, radis, betterave,
   courgette, ble, myrtille, carotte, navet, chou, canne
 Tailles (hauteur ou longueur) réalistes les unes par rapport aux autres,
 un peu agrandies pour les petits fruits (lisibilité, comme dans les jeux cosy).
 Convention : le légume est posé sur y = 0, centré en x/z.
 ===================================================================== */
import * as THREE from 'three';
import { softLook } from './props';
import { grainAuto } from './grainMeubles';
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

// ---------- les légumes ----------
const B: Record<string, () => any> = {};

// FRAISE : 3 fraises en cœur, rouge brillant, akènes jaunes, collerette verte
function oneStrawberry(seed, s) {
  var g = new T.Group(), R = rnd(seed);
  var geo = lathe([[0, 0], [0.018, 0.004], [0.034, 0.02], [0.046, 0.045], [0.05, 0.065], [0.047, 0.08], [0.036, 0.09], [0.012, 0.094], [0, 0.094]], 28);
  deform(geo, function (v, a, h) { var k = 1 + 0.05 * Math.sin(a * 2 + seed) ; v.x *= k; v.z *= k * 0.94; });
  paint(geo, function (v, a, h) {
    var t = h / 0.094; var c = mix(col(0xc8102e), col(0xff4a4a), t * 0.6);
    if (t > 0.9) c = mix(c, col(0xff8a6a), (t - 0.9) * 5);
    return c;
  });
  g.add(mesh(geo, vmat(0.32)));
  // akènes (graines)
  var gm = mat(0xf4d35e, 0.5), sg = new T.Sphere(0.0042, 6, 4);
  for (var i = 0; i < 46; i++) {
    var h = 0.012 + (i / 46) * 0.07, a = i * 2.399 + R() * 0.2;
    var rr = [[0, 0], [0.018, 0.004], [0.034, 0.02], [0.046, 0.045], [0.05, 0.065], [0.047, 0.08]];
    var r = 0; for (var k = 1; k < rr.length; k++) if (h <= rr[k][1]) { var u = (h - rr[k - 1][1]) / (rr[k][1] - rr[k - 1][1]); r = rr[k - 1][0] + (rr[k][0] - rr[k - 1][0]) * u; break; }
    if (!r) r = 0.047;
    var m = mesh(sg, gm, Math.cos(a) * r * 0.99, h, Math.sin(a) * r * 0.99); m.scale.set(1, 1.5, 1); g.add(m);
  }
  calyx(g, 7, 0.04, 0.018, 0x4f9a35, 0.09, -1.35, seed, 0.006);
  stem(g, [[0, 0.088, 0], [0.003, 0.105, 0], [0.01, 0.118, 0.002]], 0.0035, 0x5b8f2e);
  var w = new T.Group(); w.add(g); w.scale.setScalar(s || 1); return w;
}
B.fraise = function () {
  var grp = new T.Group();
  var a = oneStrawberry(11, 1.25); a.rotation.set(0, 0.3, 0); grp.add(a);
  var b = oneStrawberry(23, 1.05); b.position.set(0.075, -0.0, 0.03); b.rotation.set(0, 1.6, -0.95); b.position.y = 0.035; grp.add(b);
  var c = oneStrawberry(37, 1.0); c.position.set(-0.065, 0.03, 0.04); c.rotation.set(0.2, -1.2, 1.0); grp.add(c);
  return grp;
};

// MELON (charentais) : vert pâle grisé, 10 sillons vert foncé, brodé léger, queue
B.melon = function () {
  var g = new T.Group();
  var geo = new T.Sphere(0.11, 48, 32);
  deform(geo, function (v, a) { var rib = Math.pow(Math.abs(Math.cos(a * 5)), 0.35); var k = 0.94 + 0.06 * rib; v.x *= k; v.z *= k; v.y *= 0.9; v.y += 0.099; });
  paint(geo, function (v, a, h) {
    var suture = 1 - Math.pow(Math.abs(Math.cos(a * 5)), 0.25);
    var c = mix(col(0xb9c46e), col(0x93a650), 0.5 + 0.5 * noise3(v.x * 3, v.y * 3, v.z * 3));
    c = mix(c, col(0x3f6a2c), smooth(0.5, 0.8, suture));
    var net = Math.abs(Math.sin(v.x * 140 + Math.sin(v.y * 90) * 2) * Math.sin(v.z * 140 + Math.sin(v.y * 70) * 2));
    c = mix(c, col(0xe2dca0), smooth(0.85, 1, net) * 0.45);
    return c;
  });
  g.add(mesh(geo, vmat(0.7)));
  stem(g, [[0, 0.19, 0], [0.006, 0.215, 0.004], [0.02, 0.228, 0.01]], 0.009, 0x7b8a3c, 0.8);
  leaf(g, 0.07, 0.06, 0.5, 'ronde', 0x5f9a3a, 0x3d7a2a, 0.01, 0.2, 0.01, 1.2, -0.3, 0, 5);
  return g;
};

// PASTÈQUE : ovale, rayures vert foncé irrégulières sur fond vert clair, tache claire au sol
B.pasteque = function () {
  var g = new T.Group();
  var geo = new T.Sphere(0.13, 56, 36);
  deform(geo, function (v) { v.x *= 1.32; v.y *= 0.95; v.y += 0.124; });
  paint(geo, function (v) {
    var lat = v.x / (0.13 * 1.32); // le long de l'axe x (fruit couché)
    var ang = Math.atan2(v.z, v.y - 0.124);
    var wob = Math.sin(lat * 7 + ang * 2) * 0.22 + Math.sin(lat * 17 - ang) * 0.08;
    var stripe = Math.cos(ang * 8 + wob * 3);
    var c = stripe > 0.15 ? col(0x1f5a24) : col(0x8fc25e);
    // bords des rayures en dents
    if (stripe > -0.15 && stripe <= 0.15) c = mix(col(0x8fc25e), col(0x2f6c2c), 0.5 + 0.5 * Math.sin(lat * 60 + ang * 4));
    c = mix(c, col(0x76ad4c), 0.12 + 0.12 * noise3(v.x * 5, v.y * 5, v.z * 5));
    // tache de terrain (dessous), jaune pâle
    var spot = smooth(0.06, 0.0, v.y) * smooth(0.1, 0.0, Math.abs(v.z));
    c = mix(c, col(0xe9dc8a), spot * 0.9);
    return c;
  });
  g.add(mesh(geo, vmat(0.38)));
  // petite queue sèche en tire-bouchon
  stem(g, [[0.168, 0.13, 0], [0.18, 0.14, 0.004], [0.188, 0.148, -0.006], [0.198, 0.156, 0.004]], 0.006, 0x8a7a3a, 0.8);
  g.scale.multiplyScalar(1.3);
  return g;
};

// AUBERGINE : poire allongée violet très foncé et brillant, gros calice vert à sépales pendants
B.aubergine = function () {
  var g = new T.Group();
  var geo = lathe([[0, 0], [0.03, 0.004], [0.055, 0.02], [0.068, 0.05], [0.07, 0.085], [0.062, 0.13], [0.05, 0.17], [0.04, 0.2], [0.032, 0.225], [0.022, 0.24], [0, 0.245]], 40);
  deform(geo, function (v, a, h) { var bend = Math.pow(h / 0.245, 2) * 0.03; v.x += bend; });
  paint(geo, function (v, a, h) { var t = h / 0.245; return mix(col(0x3a0f45), col(0x5e2468), 0.3 + 0.4 * Math.max(0, Math.cos(a - 0.6)) * (1 - t)); });
  var body = mesh(geo, vmat(0.18)); g.add(body);
  // calice
  var cap = mesh(lathe([[0.04, 0.0], [0.036, 0.01], [0.026, 0.02], [0.012, 0.026], [0, 0.027]], 24), mat(0x5a8a3a, 0.7), 0.03, 0.222, 0);
  g.add(cap);
  calyx(g, 5, 0.06, 0.035, 0x5d9440, 0.236, -1.9, 4, 0.016);
  g.children.slice(-5).forEach(function (m) { m.position.x += 0.03; });
  stem(g, [[0.03, 0.24, 0], [0.034, 0.27, 0.002], [0.045, 0.292, 0.004]], 0.009, 0x5f8a3c, 0.75);
  g.rotation.z = -0.08;
  var w = new T.Group(); w.add(g); g.rotation.z = Math.PI / 2 - 0.15; g.position.set(0.12, 0.068, 0); // couchée comme posée sur le sol
  return w;
};

// POIVRON (jaune) : 4 lobes, très brillant, tige épaisse verte
B.poivron = function () {
  var g = new T.Group();
  var geo = lathe([[0, 0.008], [0.03, 0.0], [0.055, 0.012], [0.068, 0.04], [0.07, 0.075], [0.068, 0.11], [0.058, 0.135], [0.03, 0.146], [0.012, 0.14], [0, 0.136]], 48);
  deform(geo, function (v, a, h) {
    var lob = Math.pow(Math.abs(Math.cos(a * 2)), 0.5);
    var k = 0.88 + 0.12 * lob; v.x *= k; v.z *= k;
    if (h < 0.02) v.y -= (0.012 * lob) * (1 - h / 0.02); // 4 bosses en bas
  });
  paint(geo, function (v, a, h) { return mix(col(0xf5b80f), col(0xffd84a), 0.25 + 0.45 * Math.max(0, Math.cos(a + 0.8)) * (h / 0.146)); });
  g.add(mesh(geo, vmat(0.15)));
  g.add(mesh(lathe([[0.028, 0], [0.026, 0.008], [0.015, 0.012], [0, 0.013]], 16), mat(0x4e7f2f, 0.6), 0, 0.134, 0));
  stem(g, [[0, 0.14, 0], [0.002, 0.165, 0], [0.012, 0.185, 0.004]], 0.009, 0x4e7f2f, 0.55);
  return g;
};

// RADIS : botte de 3 radis rose-rouge au bout blanc, avec leurs fanes et un brin de raphia
function oneRadish(seed) {
  var g = new T.Group();
  var geo = lathe([[0, -0.045], [0.004, -0.03], [0.012, -0.012], [0.024, 0.0], [0.03, 0.016], [0.028, 0.034], [0.018, 0.046], [0.006, 0.05], [0, 0.05]], 22);
  paint(geo, function (v, a, h) { return mix(col(0xf5efe6), mix(col(0xd8173f), col(0xff4f73), 0.3 + 0.3 * Math.cos(a)), smooth(-0.006, 0.012, h)); });
  g.add(mesh(geo, vmat(0.35)));
  var R = rnd(seed);
  for (var i = 0; i < 3; i++) {
    var a = i * 2.1 + R();
    stem(g, [[0, 0.048, 0], [Math.cos(a) * 0.01, 0.09, Math.sin(a) * 0.01], [Math.cos(a) * 0.02, 0.13, Math.sin(a) * 0.02]], 0.003, 0xb03a5a, 0.7);
    leaf(g, 0.075, 0.045, 0.7, 'dentelee', 0x5fa33e, 0x3e7d2a, Math.cos(a) * 0.02, 0.13, Math.sin(a) * 0.02, Math.PI / 2 - a, -1.05 + R() * 0.3, 0, seed + i);
  }
  return g;
}
B.radis = function () {
  var g = new T.Group();
  var p = [[-0.03, 0.045, 0.01, 0.28], [0.028, 0.045, 0.012, -0.28], [0.0, 0.048, -0.026, 0.05]];
  p.forEach(function (q, i) { var r = oneRadish(5 + i * 7); r.position.set(q[0], q[1], q[2]); r.rotation.z = q[3]; r.rotation.x = q[2] * -6; g.add(r); });
  // lien de raphia autour des tiges
  var t = mesh(new T.Torus(0.017, 0.004, 6, 16), mat(0xd9b46a, 0.85), 0, 0.12, 0); t.rotation.x = Math.PI / 2; g.add(t);
  g.scale.multiplyScalar(1.1);
  return g;
};

// BETTERAVE : boule pourpre avec racine pivot, fanes vertes à nervures rouges
B.betterave = function () {
  var g = new T.Group();
  var geo = lathe([[0, -0.03], [0.006, -0.01], [0.02, 0.006], [0.045, 0.03], [0.058, 0.06], [0.055, 0.09], [0.04, 0.11], [0.02, 0.12], [0, 0.122]], 32);
  deform(geo, function (v, a, h) { var n = 1 + 0.04 * noise3(v.x * 20, v.y * 20, v.z * 20); v.x *= n; v.z *= n; });
  paint(geo, function (v, a, h) {
    var c = mix(col(0x5a1030), col(0x8c1e48), 0.5 + 0.5 * noise3(v.x * 40, v.y * 25, v.z * 40));
    var ring = Math.abs(Math.sin(h * 320)); c = mix(c, col(0x6a3a3a), smooth(0.92, 1, ring) * 0.4);
    return c;
  });
  var b = mesh(geo, vmat(0.55)); b.position.y = 0.03; g.add(b);
  stem(g, [[0, 0.0, 0], [0.002, -0.025, 0.004], [0.006, -0.05, 0.0]], 0.0025, 0x8e5a50, 0.8).position.y = 0.03;
  var R = rnd(9);
  for (var i = 0; i < 4; i++) {
    var a = i * 1.6 + 0.3, x = Math.cos(a) * 0.012, z = Math.sin(a) * 0.012;
    stem(g, [[x, 0.145, z], [x * 2, 0.19, z * 2], [x * 4, 0.24, z * 4]], 0.0045, 0xa8174a, 0.6);
    leaf(g, 0.12, 0.075, 0.6, 'ovale', 0x3f8a3c, 0x2a6a2c, x * 4, 0.24, z * 4, Math.PI / 2 - a, -0.75 + R() * 0.3, 0, 30 + i);
  }
  return g;
};

// COURGETTE : longue, vert foncé mouchetée de vert clair, 5 côtes légères, pédoncule côtelé
B.courgette = function () {
  var g = new T.Group();
  var geo = lathe([[0, 0], [0.018, 0.004], [0.03, 0.02], [0.034, 0.06], [0.034, 0.16], [0.03, 0.22], [0.024, 0.255], [0.016, 0.268], [0, 0.27]], 40);
  deform(geo, function (v, a, h) { var k = 1 + 0.035 * Math.cos(a * 5); v.x *= k; v.z *= k; v.x += Math.pow(h / 0.27 - 0.5, 2) * -0.03; });
  paint(geo, function (v, a, h) {
    var c = col(0x23512a);
    var fleck = noise3(v.x * 90, v.y * 22, v.z * 90);
    c = mix(c, col(0x6aa04c), smooth(0.45, 0.75, fleck) * 0.75);
    c = mix(c, col(0x3c7a35), smooth(0.85, 1, Math.cos(a * 5)) * 0.5);
    if (h < 0.01) c = mix(col(0xbfb46a), c, h / 0.01);
    return c;
  });
  g.add(mesh(geo, vmat(0.3)));
  var st = mesh(new T.Cyl(0.009, 0.014, 0.035, 6), mat(0x6f8f48, 0.75), 0, 0.285, 0); g.add(st);
  var w = new T.Group(); w.add(g); g.rotation.z = Math.PI / 2; g.position.set(0.14, 0.034, 0); g.rotation.y = 0.0;
  return w;
};

// BLÉ : gerbe de 9 épis dorés liée par une ficelle
B.ble = function () {
  var g = new T.Group(), R = rnd(17);
  var spike = new T.Sphere(0.0075, 8, 6), sm = mat(0xe3b553, 0.7), sm2 = mat(0xcf9a38, 0.75), aw = mat(0xeed08a, 0.8);
  for (var i = 0; i < 9; i++) {
    var a = i * 2.4, r = i ? 0.012 + (i % 3) * 0.004 : 0, lean = r * 6;
    var bx = Math.cos(a) * r, bz = Math.sin(a) * r;
    var tx = bx + Math.cos(a) * (0.03 + lean * 0.04), tz = bz + Math.sin(a) * (0.03 + lean * 0.04);
    var top = 0.27 + R() * 0.03;
    stem(g, [[bx * 0.6, 0, bz * 0.6], [bx, 0.11, bz], [(bx + tx) / 2, 0.2, (bz + tz) / 2], [tx, top, tz]], 0.0038, 0xd8b25e, 0.8);
    // épi : grains alternés
    for (var k = 0; k < 12; k++) {
      var y = top + 0.006 + k * 0.0068, side = (k % 2 ? 1 : -1);
      var m = mesh(spike, k % 3 ? sm : sm2, tx + side * 0.0045 * Math.cos(a + 1.57), y, tz + side * 0.0045 * Math.sin(a + 1.57));
      m.scale.set(0.9, 1.5, 0.8); m.rotation.z = side * 0.35; g.add(m);
      if (k % 2 === 0) { var b = mesh(new T.Cyl(0.0006, 0.0006, 0.03, 3), aw, tx + side * 0.008 * Math.cos(a + 1.57), y + 0.015, tz + side * 0.008 * Math.sin(a + 1.57)); b.rotation.z = side * 0.4; g.add(b); }
    }
  }
  var t = mesh(new T.Torus(0.022, 0.0045, 6, 18), mat(0xb5824a, 0.9), 0, 0.1, 0); t.rotation.x = Math.PI / 2; g.add(t);
  var t2 = mesh(new T.Torus(0.0225, 0.003, 6, 18), mat(0x9c6a38, 0.9), 0, 0.108, 0); t2.rotation.x = Math.PI / 2; g.add(t2);
  var w = new T.Group(); w.add(g); g.rotation.z = -1.35; g.position.set(-0.12, 0.03, 0);
  w.scale.multiplyScalar(1.35);
  return w;
};

// MYRTILLE : barquette en bois remplie de myrtilles bleu poudré avec leur couronne
B.myrtille = function () {
  var g = new T.Group(), wood = mat(0xd7b27a, 0.85), wood2 = mat(0xc39a62, 0.85);
  var W = 0.15, D = 0.12, H = 0.05, th = 0.006;
  g.add(mesh(new T.Box(W, th, D), wood2, 0, th / 2, 0));
  [[0, D / 2, W, 0], [0, -D / 2, W, 0], [W / 2, 0, D, 1], [-W / 2, 0, D, 1]].forEach(function (s) {
    for (var k = 0; k < 2; k++) {
      var b = mesh(new T.Box(s[3] ? th : s[2], 0.018, s[3] ? s[2] : th), k ? wood : wood2, s[0], 0.014 + k * 0.024, s[1]);
      g.add(b);
    }
  });
  var R = rnd(41), bg = new T.Sphere(0.0125, 12, 9), cg = new T.Cone(0.006, 0.006, 5);
  var bm = [mat(0x3d4f8f, 0.62), mat(0x4a5d9c, 0.6), mat(0x34406f, 0.65), mat(0x5a6aa6, 0.6)], cm = mat(0x262a45, 0.8);
  for (var i = 0; i < 46; i++) {
    var x = (R() - 0.5) * (W - 0.03), z = (R() - 0.5) * (D - 0.03);
    var y = 0.02 + R() * 0.02 + (1 - Math.min(1, (x * x + z * z) * 120)) * 0.025;
    var m = mesh(bg, bm[i % 4], x, y, z); m.scale.set(1, 0.85, 1); m.rotation.set(R() * 3, R() * 3, 0); g.add(m);
    var c = mesh(cg, cm, 0, 0.0115, 0); c.rotation.x = Math.PI; m.add(c);
  }
  return g;
};

// CAROTTE : botte de 2 carottes effilées à anneaux, fanes plumeuses
function oneCarrot(seed, len) {
  var g = new T.Group(), L = len || 0.22;
  var geo = lathe([[0, 0], [0.004, 0.01], [0.012, L * 0.3], [0.02, L * 0.7], [0.024, L * 0.92], [0.02, L * 0.99], [0, L]], 24);
  deform(geo, function (v, a, h) { var b = Math.pow(1 - h / L, 2) * 0.012; v.x += b * Math.sin(seed); v.z += b * Math.cos(seed); });
  paint(geo, function (v, a, h) {
    var ring = smooth(0.8, 1, Math.abs(Math.sin(h * 260 + Math.sin(a * 3) * 0.5)));
    var c = mix(col(0xe8701c), col(0xf79a3a), 0.3 + 0.4 * Math.max(0, Math.cos(a)));
    c = mix(c, col(0xb4561a), ring * 0.55);
    if (h > L * 0.95) c = mix(c, col(0x8f8a3a), (h - L * 0.95) / (L * 0.05));
    return c;
  });
  g.add(mesh(geo, vmat(0.55)));
  var R = rnd(seed * 13 + 1);
  for (var i = 0; i < 5; i++) {
    var a = i * 1.25 + R() * 0.4, tip = [Math.cos(a) * 0.04, L + 0.1 + R() * 0.03, Math.sin(a) * 0.04];
    stem(g, [[0, L - 0.003, 0], [tip[0] * 0.3, L + 0.05, tip[2] * 0.3], tip], 0.0022, 0x4e8d32, 0.7);
    for (var k = 0; k < 4; k++) { // folioles plumeuses
      var u = 0.45 + k * 0.17, px = tip[0] * u, py = L + (tip[1] - L) * u, pz = tip[2] * u;
      for (var sd = -1; sd <= 1; sd += 2)
        leaf(g, 0.03, 0.016, 0.3, 'dentelee', 0x62a83c, 0x3f8a2c, px, py, pz, Math.PI / 2 - a + sd * 1.0, -0.55 - k * 0.12, 0, i * 9 + k + sd);
    }
  }
  return g;
}
B.carotte = function () {
  var g = new T.Group();
  var a = oneCarrot(1, 0.22); a.rotation.z = Math.PI / 2 + 0.12; a.position.set(0.13, 0.026, 0.02); g.add(a);
  var b = oneCarrot(4, 0.19); b.rotation.z = Math.PI / 2 - 0.05; b.rotation.y = 0.35; b.position.set(0.12, 0.024, -0.025); g.add(b);
  g.scale.multiplyScalar(1.3);
  return g;
};

// NAVET : boule blanche au collet violet dégradé, petite racine, fanes
B.navet = function () {
  var g = new T.Group();
  var geo = lathe([[0, -0.02], [0.006, -0.008], [0.025, 0.006], [0.048, 0.03], [0.055, 0.055], [0.05, 0.08], [0.036, 0.095], [0.014, 0.102], [0, 0.103]], 32);
  paint(geo, function (v, a, h) {
    var t = smooth(0.035, 0.075, h + 0.006 * Math.sin(a * 3));
    return mix(col(0xf3efe6), mix(col(0x8a3b8f), col(0xb05fae), 0.5 + 0.5 * Math.cos(a)), t);
  });
  var b = mesh(geo, vmat(0.45)); b.position.y = 0.02; g.add(b);
  stem(g, [[0, 0.0, 0], [0.003, -0.03, 0], [0.008, -0.06, 0.004]], 0.0022, 0xd8cfc0, 0.8).position.y = 0.02;
  var R = rnd(3);
  for (var i = 0; i < 4; i++) {
    var a = i * 1.57 + 0.4;
    stem(g, [[0, 0.12, 0], [Math.cos(a) * 0.012, 0.16, Math.sin(a) * 0.012], [Math.cos(a) * 0.025, 0.2, Math.sin(a) * 0.025]], 0.004, 0x7fae5a, 0.7);
    leaf(g, 0.11, 0.06, 0.6, 'dentelee', 0x5c9e3c, 0x3a7a2a, Math.cos(a) * 0.025, 0.2, Math.sin(a) * 0.025, Math.PI / 2 - a, -0.7 + R() * 0.3, 0, 60 + i);
  }
  return g;
};

// CHOU : pomme serrée vert tendre, grandes feuilles extérieures veinées qui s'ouvrent
B.chou = function () {
  var g = new T.Group();
  var head = new T.Sphere(0.085, 40, 28);
  deform(head, function (v) { var n = 1 + 0.012 * noise3(v.x * 14, v.y * 14, v.z * 14); v.multiplyScalar(n); v.y = v.y * 0.92 + 0.09; });
  paint(head, function (v, a, h) {
    var vein = smooth(0.9, 1, Math.abs(Math.sin(a * 7 + h * 30)));
    return mix(mix(col(0xa9cf78), col(0xd3e8a6), smooth(0.08, 0.17, h)), col(0xeef5d2), vein * 0.5);
  });
  g.add(mesh(head, vmat(0.55)));
  // feuilles enveloppantes : calottes ouvertes
  var R = rnd(77);
  for (var i = 0; i < 7; i++) {
    var a = i * 2.4 + (i < 4 ? 0 : 0.8), tilt = i < 4 ? 0.35 : 0.75, r = i < 4 ? 0.088 : 0.1;
    var lg = new T.Sphere(r, 28, 18, 0, Math.PI * 1.05, 0, Math.PI * 0.6);
    deform(lg, function (v) { var n = 1 + 0.025 * Math.sin(Math.atan2(v.z, v.x) * 9 + i) + 0.012 * noise3(v.x * 12 + i, v.y * 12, v.z * 12); v.multiplyScalar(n); });
    paint(lg, function (v, aa, h) {
      var vein = smooth(0.96, 1, Math.abs(Math.sin(aa * 4.5)));
      return mix(mix(col(i < 4 ? 0x8cc260 : 0x5f9a45), col(0x4a8240), smooth(r * 0.3, r, h)), col(0xdde9b0), vein * 0.6);
    });
    var m = mesh(lg, vmat(0.6, { side: 2 }), 0, 0.085, 0);
    m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2 + tilt + R() * 0.1, a, 0);
    m.scale.set(1, 1, 0.9);
    g.add(m);
  }
  return g;
};

// CANNE À SUCRE : 3 tronçons de tige à nœuds, liés, feuilles longues au sommet
B.canne = function () {
  var g = new T.Group(), R = rnd(5);
  for (var s = 0; s < 3; s++) {
    var a = s * 2.1, x = Math.cos(a) * 0.018, z = Math.sin(a) * 0.018, L = 0.34 - s * 0.03;
    var seg = new T.Group(); seg.position.set(x, 0, z); seg.rotation.z = (R() - 0.5) * 0.08;
    var n = 5;
    for (var k = 0; k < n; k++) {
      var h = L / n, c = k % 2 ? 0xb9a356 : 0xc8b35c;
      var cy = mesh(new T.Cyl(0.015, 0.0145, h - 0.006, 12), mat(c, 0.45), 0, k * h + h / 2, 0); seg.add(cy);
      var nd = mesh(new T.Torus(0.0148, 0.0035, 6, 14), mat(0x8a7a3a, 0.6), 0, (k + 1) * h - 0.002, 0); nd.rotation.x = Math.PI / 2; seg.add(nd);
      var ring = mesh(new T.Cyl(0.0152, 0.0152, 0.004, 12), mat(0x7f6f3f, 0.6), 0, k * h + 0.003, 0); seg.add(ring);
    }
    // extrémité coupée claire
    seg.add(mesh(new T.Cyl(0.0135, 0.0135, 0.002, 12), mat(0xf1e6be, 0.8), 0, 0.0005, 0));
    for (var f = 0; f < 3; f++)
      leaf(seg, 0.16, 0.022, 0.8, 'lance', 0x7aa842, 0x4f8a2e, 0, L, 0, f * 2.1 + s, -0.5 - R() * 0.4, 0, s * 5 + f);
    g.add(seg);
  }
  var t = mesh(new T.Torus(0.036, 0.005, 6, 18), mat(0xb5824a, 0.9), 0, 0.12, 0); t.rotation.x = Math.PI / 2; g.add(t);
  var w = new T.Group(); w.add(g); g.rotation.z = -1.25; g.position.set(-0.17, 0.03, 0);
  w.scale.multiplyScalar(1.15);
  return w;
};

export const PRODUITS3D = Object.keys(B);
/** Modèle 3D d'une récolte du potager, ou null si l'id n'est pas géré ici. */
export function produceMesh(id: string): THREE.Group | null {
if (!B[id]) return null;
try { const o = bake(B[id]()); grainAuto(o, 1, 0.45); o.userData.produit3d = id; return o; }   // 23/12 (8.2) : grain fin de peau (pores, fibres)
catch (e) { console.error('[produits3d] ' + id, e); return null; }
}

/** Fusionne toutes les pièces d'un même matériau en un seul mesh (peu d'appels de dessin, utile au potager). */
function bake(root: THREE.Object3D): THREE.Group {
  root.updateMatrixWorld(true);
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>();
  root.traverse((o: any) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    g.deleteAttribute('uv');
    const ng = g.index ? g : g;
    (by.get(o.material) ?? by.set(o.material, []).get(o.material)).push(ng);
  });
  const out = new THREE.Group();
  for (const [m, list] of by) {
    const merged = list.length > 1 ? mergeGeometries(list, false) : list[0];
    if (!merged) continue;
    const me = new THREE.Mesh(merged, m); me.castShadow = true; me.receiveShadow = true; out.add(me);
  }
  return out;
}
