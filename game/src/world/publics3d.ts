// Grands tapis et comptoirs des lieux publics (mairie, musée, boutique, aéroport, camping) — 22/12, demandé au fil
// « Remplir le vide autour des intérieurs » : les anciens étaient de simples pavés de couleur à côté des meubles refaits.
// Tapis : vraie épaisseur aux bords arrondis, dessin tissé (bordures à motifs, champ, médaillon), trame de laine, franges.
// Comptoirs : plinthe, panneaux moulurés entre pilastres, plateau en bois massif à bord arrondi et doucine dessous.
// Rien de transparent, rien au plafond.
import * as THREE from 'three';
import { M, box, cyl, rbox, sph } from './props';

type C2 = CanvasRenderingContext2D;
const hx = (c: number) => '#' + c.toString(16).padStart(6, '0');
/** couleurs d'un tapis : fond, bordure, motif, accent */
export type Pal = [number, number, number, number];
export type Genre = 'persan' | 'kilim' | 'chemin' | 'rond';
const cache = new Map<string, THREE.MeshStandardMaterial>();

/** petite rosace à n pétales centrée en (0,0) */
function rosace(x: C2, r: number, a: string, b: string, n = 8) {
  x.fillStyle = a; for (let k = 0; k < n; k++) { const t = (k / n) * Math.PI * 2; x.beginPath(); x.ellipse(Math.cos(t) * r * 0.55, Math.sin(t) * r * 0.55, r * 0.42, r * 0.2, t, 0, 7); x.fill(); }
  x.fillStyle = b; x.beginPath(); x.arc(0, 0, r * 0.3, 0, 7); x.fill();
}
/** losange plein */
function losange(x: C2, cx: number, cy: number, w: number, h: number) { x.beginPath(); x.moveTo(cx, cy - h); x.lineTo(cx + w, cy); x.lineTo(cx, cy + h); x.lineTo(cx - w, cy); x.closePath(); x.fill(); }
/** trame de laine par-dessus le dessin */
function laine(x: C2, W: number, H: number) {
  for (let j = 0; j < H; j += 6) for (let i = ((j / 6) % 2) * 4; i < W; i += 8) { x.fillStyle = 'rgba(50,30,20,0.09)'; x.fillRect(i, j + 4, 7, 2); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(i, j, 6, 2); }
}

/** dessin du tapis (une fois par genre, couleurs et proportions) */
export function tapisMat(genre: Genre, pal: Pal, ratio: number): THREE.MeshStandardMaterial {
  const key = genre + pal.join(',') + ':' + ratio.toFixed(2); let m = cache.get(key); if (m) return m;
  const W = 768, H = genre === 'rond' ? 768 : Math.max(160, Math.round(W / ratio)), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d')!, [fond, bord, motif, acc] = pal.map(hx);
  x.fillStyle = fond; x.fillRect(0, 0, W, H);
  if (genre === 'rond') {
    const R = W / 2; x.translate(R, R);
    const anneau = (r0: number, r1: number, c: string) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, r1, 0, Math.PI * 2); x.moveTo(r0, 0); x.arc(0, 0, r0, Math.PI * 2, 0, true); x.fill(); };
    anneau(R * 0.86, R, bord); anneau(R * 0.83, R * 0.86, acc); anneau(R * 0.6, R * 0.62, acc);
    for (let k = 0; k < 28; k++) { const t = (k / 28) * Math.PI * 2; x.save(); x.rotate(t); x.translate(R * 0.93, 0); x.fillStyle = motif; losange(x, 0, 0, 11, 15); x.restore(); }   // frise de losanges dans la bordure
    for (let k = 0; k < 16; k++) { const t = (k / 16) * Math.PI * 2; x.save(); x.rotate(t); x.translate(R * 0.72, 0); rosace(x, 30, motif, acc, 6); x.restore(); }          // couronne de rosaces
    x.fillStyle = acc; for (let k = 0; k < 40; k++) { const t = (k / 40) * Math.PI * 2; x.beginPath(); x.arc(Math.cos(t) * R * 0.51, Math.sin(t) * R * 0.51, 5, 0, 7); x.fill(); }
    x.fillStyle = acc; x.beginPath(); x.arc(0, 0, R * 0.42, 0, 7); x.fill(); x.fillStyle = fond; x.beginPath(); x.arc(0, 0, R * 0.38, 0, 7); x.fill();
    // emblème de l'île au centre : grande feuille avec sa nervure
    x.save(); x.rotate(-0.6); x.fillStyle = motif; x.beginPath(); x.moveTo(0, -R * 0.3); x.quadraticCurveTo(R * 0.2, 0, 0, R * 0.3); x.quadraticCurveTo(-R * 0.2, 0, 0, -R * 0.3); x.fill();
    x.strokeStyle = 'rgba(0,40,0,0.45)'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, -R * 0.26); x.lineTo(0, R * 0.36); x.stroke();
    for (let k = -2; k <= 2; k++) { const w = R * (0.085 - Math.abs(k) * 0.018); x.lineWidth = 3; x.beginPath(); x.moveTo(0, k * R * 0.08); x.lineTo(w, k * R * 0.08 - R * 0.06); x.moveTo(0, k * R * 0.08); x.lineTo(-w, k * R * 0.08 - R * 0.06); x.stroke(); }
    x.restore(); x.setTransform(1, 0, 0, 1, 0, 0);
  } else {
    const b = Math.round(Math.min(W, H) * (genre === 'chemin' ? 0.16 : 0.11));
    // bordure : fond de bordure, filets, frise de motifs
    x.fillStyle = bord; x.fillRect(0, 0, W, b); x.fillRect(0, H - b, W, b); x.fillRect(0, 0, b, H); x.fillRect(W - b, 0, b, H);
    x.strokeStyle = acc; x.lineWidth = 5; x.strokeRect(b * 0.12, b * 0.12, W - b * 0.24, H - b * 0.24); x.strokeRect(b - 4, b - 4, W - 2 * b + 8, H - 2 * b + 8);
    x.fillStyle = motif; const pas = b * 0.9;
    for (let t = b; t < W - b; t += pas) { losange(x, t + pas / 2, b / 2, pas * 0.32, b * 0.28); losange(x, t + pas / 2, H - b / 2, pas * 0.32, b * 0.28); }
    for (let t = b; t < H - b; t += pas) { losange(x, b / 2, t + pas / 2, b * 0.28, pas * 0.32); losange(x, W - b / 2, t + pas / 2, b * 0.28, pas * 0.32); }
    for (const [cx, cy] of [[b / 2, b / 2], [W - b / 2, b / 2], [b / 2, H - b / 2], [W - b / 2, H - b / 2]]) { x.save(); x.translate(cx, cy); rosace(x, b * 0.36, acc, fond, 6); x.restore(); }
    const x0 = b + 10, y0 = b + 10, w = W - 2 * x0, h = H - 2 * y0;
    if (genre === 'persan') {
      // champ : treillis de petits losanges, médaillon central et écoinçons
      x.fillStyle = motif; x.globalAlpha = 0.55; const s = 34;
      for (let j = y0 + s / 2; j < y0 + h; j += s) for (let i = x0 + s / 2 + ((Math.round((j - y0) / s) % 2) * s) / 2; i < x0 + w; i += s) losange(x, i, j, 6, 9);
      x.globalAlpha = 1;
      const mr = Math.min(w, h) * 0.32; x.save(); x.translate(W / 2, H / 2);
      x.fillStyle = bord; losange(x, 0, 0, mr * 1.5, mr); x.fillStyle = acc; losange(x, 0, 0, mr * 1.3, mr * 0.84); x.fillStyle = fond; losange(x, 0, 0, mr * 1.15, mr * 0.72);
      rosace(x, mr * 0.55, motif, bord, 8); x.restore();
      for (const [cx, cy, sx, sy] of [[x0, y0, 1, 1], [x0 + w, y0, -1, 1], [x0, y0 + h, 1, -1], [x0 + w, y0 + h, -1, -1]]) { x.fillStyle = bord; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + sx * mr * 0.9, cy); x.quadraticCurveTo(cx + sx * mr * 0.5, cy + sy * mr * 0.5, cx, cy + sy * mr * 0.9); x.fill(); }
    } else if (genre === 'kilim') {
      // bandes géométriques en travers, crochets et losanges
      const n = Math.max(3, Math.round(h / 70)), bh = h / n;
      for (let k = 0; k < n; k++) { const yy = y0 + k * bh; if (k % 2) { x.fillStyle = acc; x.fillRect(x0, yy + bh * 0.42, w, bh * 0.16); } else { x.fillStyle = motif; for (let i = x0 + bh * 0.5; i < x0 + w; i += bh) losange(x, i, yy + bh / 2, bh * 0.32, bh * 0.36); x.fillStyle = fond; for (let i = x0 + bh * 0.5; i < x0 + w; i += bh) losange(x, i, yy + bh / 2, bh * 0.12, bh * 0.14); } }
    } else {
      // chemin : médaillons alignés dans la longueur, petites fleurs entre
      const L = Math.max(w, h), along = h > w, n = Math.max(2, Math.round(L / (Math.min(w, h) * 1.4)));
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, cx = along ? W / 2 : x0 + t * w, cy = along ? y0 + t * h : H / 2, r = Math.min(w, h) * 0.34; x.save(); x.translate(cx, cy); x.fillStyle = acc; losange(x, 0, 0, along ? r : r * 1.3, along ? r * 1.3 : r); x.fillStyle = fond; losange(x, 0, 0, along ? r * 0.8 : r * 1.05, along ? r * 1.05 : r * 0.8); rosace(x, r * 0.5, motif, bord, 8); x.restore(); }
    }
  }
  laine(x, W, H);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  m = new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); cache.set(key, m); return m;
}

/** dalle de tapis : contour extrudé (2 cm), bords adoucis, dessin projeté sur le dessus */
function dalle(s: THREE.Shape, w: number, d: number, dessus: THREE.Material, tranche: number) {
  const e = 0.01, geo = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 2, curveSegments: 24 });
  const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / d + 0.5);
  geo.rotateX(-Math.PI / 2); geo.translate(0, e, 0); const m = new THREE.Mesh(geo, [dessus, M(tranche, 1)]); m.receiveShadow = true; return m;
}
const rect = (w: number, d: number, r: number) => { const s = new THREE.Shape(), a = w / 2, b = d / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
/** franges sur les deux petits côtés */
function franges(g: THREE.Group, w: number, d: number, c: number) {
  const longX = w >= d, L = longX ? d : w, n = Math.max(6, Math.round(L / 0.05)), geo = new THREE.CapsuleGeometry(0.008, 0.055, 2, 5); geo.rotateX(Math.PI / 2);
  const m = new THREE.InstancedMesh(geo, M(c, 1), n * 2), Mx = new THREE.Matrix4(), E = new THREE.Euler();
  for (let k = 0; k < n * 2; k++) { const s = k < n ? 1 : -1, i = k % n, t = -L / 2 + 0.04 + (i * (L - 0.08)) / (n - 1);
    Mx.makeRotationFromEuler(E.set(0, (longX ? Math.PI / 2 : 0) + Math.sin(k * 12.9) * 0.25, 0)); Mx.setPosition(longX ? s * (w / 2 + 0.028) : t, 0.008, longX ? t : s * (d / 2 + 0.028)); m.setMatrixAt(k, Mx); }
  m.receiveShadow = true; g.add(m);
}

/** grand tapis rectangulaire (origine au sol, centre) */
export function grandTapis(w: number, d: number, pal: Pal, genre: Exclude<Genre, 'rond'> = 'persan') {
  const g = new THREE.Group(), long = Math.max(w, d), court = Math.min(w, d);
  // le dessin est fait dans le sens de la largeur de la toile : on le tourne si le tapis est plus profond que large
  const mat = tapisMat(genre, pal, long / court), m = dalle(rect(long, court, Math.min(0.08, court * 0.1)), long, court, mat, pal[1]);
  if (d > w) m.rotation.y = Math.PI / 2;
  g.add(m); franges(g, w, d, 0xf2e8d2); return g;
}
/** tapis rond (origine au sol, centre) */
export function tapisRond(r: number, pal: Pal) {
  const g = new THREE.Group(), s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2, false);
  g.add(dalle(s, r * 2, r * 2, tapisMat('rond', pal, 1), pal[1]));
  // franges tout autour
  const n = Math.round((Math.PI * 2 * r) / 0.06), geo = new THREE.CapsuleGeometry(0.008, 0.05, 2, 5); geo.rotateX(Math.PI / 2);
  const im = new THREE.InstancedMesh(geo, M(0xf2e8d2, 1), n), Mx = new THREE.Matrix4(), E = new THREE.Euler();
  for (let k = 0; k < n; k++) { const t = (k / n) * Math.PI * 2; Mx.makeRotationFromEuler(E.set(0, -t + Math.PI / 2 + Math.sin(k * 7.1) * 0.2, 0)); Mx.setPosition(Math.cos(t) * (r + 0.026), 0.008, Math.sin(t) * (r + 0.026)); im.setMatrixAt(k, Mx); }
  im.receiveShadow = true; g.add(im); return g;
}
/** tissu de chemin d'escalier (petit motif répété), pour les marches */
export function cheminMarche(pal: Pal) { return tapisMat('chemin', pal, 1.8 / 0.34); }

/** comptoir d'accueil (origine au sol, centre ; devant = +z) : mêmes dimensions que l'ancien (plateau à 0,49 m) */
export function comptoir(wdt: number, wood: number, top: number, haut = 0.42, objets = true) {
  const g = new THREE.Group(), Wd = M(wood, 0.6), Wk = M(new THREE.Color(wood).multiplyScalar(0.72).getHex(), 0.65), Wl = M(new THREE.Color(wood).lerp(new THREE.Color(0xffffff), 0.12).getHex(), 0.55);
  const Tp = M(top, 0.45), Au = M(0xd4a636, 0.3, { metalness: 0.55 }), D = 0.62, H = haut;
  g.add(rbox(Wk, 0, 0, 0, wdt - 0.04, 0.06, D - 0.04, 0.015));                                  // plinthe en retrait
  g.add(rbox(Wd, 0, 0.06, -0.01, wdt, H - 0.06, D - 0.02, 0.03));                                // caisson
  const n = Math.max(2, Math.round(wdt / 0.62)), pw = wdt / n, zf = D / 2 - 0.01;
  for (let k = 0; k <= n; k++) { const x = -wdt / 2 + k * pw; g.add(rbox(Wl, x, 0.06, zf, 0.07, H - 0.07, 0.04, 0.012)); g.add(box(Wl, x, H - 0.05, zf + 0.012, 0.09, 0.025, 0.05)); }   // pilastres et chapiteaux
  for (let k = 0; k < n; k++) { const x = -wdt / 2 + (k + 0.5) * pw;                         // panneaux moulurés : cadre, panneau en relief, filet doré
    g.add(rbox(Wk, x, 0.1, zf - 0.004, pw - 0.1, H - 0.17, 0.02, 0.01));
    g.add(rbox(Wl, x, 0.13, zf + 0.008, pw - 0.18, H - 0.23, 0.025, 0.012));
    g.add(box(Au, x, 0.13 + (H - 0.23) / 2, zf + 0.022, pw - 0.3, 0.008, 0.004)); }
  g.add(box(Wl, 0, 0.065, zf + 0.02, wdt + 0.02, 0.03, 0.03));                                    // bandeau bas
  g.add(box(Wk, 0, H - 0.02, 0.0, wdt + 0.04, 0.03, D + 0.02));                                   // doucine sous le plateau
  g.add(rbox(Tp, 0, H, 0.02, wdt + 0.12, 0.065, D + 0.1, 0.02));                                  // plateau
  const nez = cyl(Tp, 0, H + 0.0325, D / 2 + 0.07, 0.034, wdt + 0.1, 0.034, 14); nez.rotation.z = Math.PI / 2; nez.position.set(0, H + 0.0325, D / 2 + 0.07); g.add(nez);   // bord avant arrondi
  if (!objets) return g;
  // sur le plateau : sonnette dorée sur son socle, registre ouvert, porte-plume
  g.add(cyl(Wk, wdt * 0.36, H + 0.065, 0.12, 0.05, 0.015, 0.05, 14), sph(Au, wdt * 0.36, H + 0.09, 0.12, 0.04, 0.03, 0.04), sph(Au, wdt * 0.36, H + 0.125, 0.12, 0.01));
  for (const sx of [-1, 1]) { const p = rbox(M(0xfff6e0, 0.9), -wdt * 0.25 + sx * 0.09, H + 0.065, 0.05, 0.17, 0.012, 0.24, 0.004); p.rotation.z = -sx * 0.06; g.add(p); }
  g.add(box(M(0x8a3a44, 0.8), -wdt * 0.25, H + 0.07, 0.05, 0.012, 0.014, 0.24));
  g.add(cyl(M(0x2e2a2a, 0.4), -wdt * 0.25 + 0.3, H + 0.065, -0.05, 0.025, 0.04, 0.03, 10));
  const pl = cyl(M(0xf2e4c8, 0.7), -wdt * 0.25 + 0.3, H + 0.1, -0.05, 0.004, 0.12, 0.003, 5); pl.rotation.z = 0.3; g.add(pl);
  return g;
}

/** feutrine : fibres fines et légers moirés (image claire teintée par la couleur), surpiqûre à 4 cm du bord */
const feutres = new Map<number, THREE.MeshStandardMaterial>();
let feutreT: THREE.CanvasTexture | null = null;
function feutreMat(c: number) {
  let m = feutres.get(c); if (m) return m;
  if (!feutreT) { const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d')!; x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, N, N); let sd = 9; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 5000; k++) { const a = R() * N, b = R() * N, t = R() * 6.3, l = 2 + R() * 5; x.strokeStyle = R() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(90,90,90,0.18)'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(t) * l, b + Math.sin(t) * l); x.stroke(); }
    for (let k = 0; k < 30; k++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '60,60,60'},0.05)`; x.beginPath(); x.arc(R() * N, R() * N, 15 + R() * 30, 0, 7); x.fill(); }
    feutreT = new THREE.CanvasTexture(cv); feutreT.wrapS = feutreT.wrapT = THREE.RepeatWrapping; feutreT.repeat.set(3, 3); feutreT.colorSpace = THREE.SRGBColorSpace; feutreT.anisotropy = 8; }
  m = new THREE.MeshStandardMaterial({ color: c, map: feutreT, roughness: 1 }); feutres.set(c, m); return m;
}

/** estrade de présentation de la boutique (origine au sol, centre ; dessus à 0,25 m comme l'ancien socle) :
 *  socle en bois à plinthe et panneaux, plateau garni de feutrine avec passepoil, coins en laiton */
export function estrade(pw: number, pd: number, wood: number, feutre: number) {
  const g = new THREE.Group(), Wd = M(wood, 0.6), Wk = M(new THREE.Color(wood).multiplyScalar(0.75).getHex(), 0.65), Wl = M(new THREE.Color(wood).lerp(new THREE.Color(0xffffff), 0.15).getHex(), 0.55);
  const F = feutreMat(feutre), Fp = M(new THREE.Color(feutre).multiplyScalar(0.82).getHex(), 0.9), Au = M(0xd4a636, 0.3, { metalness: 0.5 });
  g.add(rbox(Wk, 0, 0, 0, pw - 0.06, 0.04, pd - 0.06, 0.012));                       // plinthe en retrait
  g.add(rbox(Wd, 0, 0.04, 0, pw, 0.15, pd, 0.03));                                   // caisson
  for (const [sx, sz, w] of [[0, 1, pw], [0, -1, pw], [1, 0, pd], [-1, 0, pd]] as const) {   // panneaux moulurés sur les 4 faces
    const n = Math.max(1, Math.round(w / 0.7)), pl = (w - 0.12) / n;
    for (let k = 0; k < n; k++) { const t = -w / 2 + 0.06 + (k + 0.5) * pl, p = rbox(Wl, sz ? t : sx * (pw / 2 + 0.004), 0.065, sz ? sz * (pd / 2 + 0.004) : t, sz ? pl - 0.06 : 0.012, 0.09, sz ? 0.012 : pl - 0.06, 0.006); g.add(p); }
  }
  g.add(box(Wl, 0, 0.19 + 0.0125, 0, pw + 0.04, 0.025, pd + 0.04));                 // bandeau sous le plateau
  g.add(rbox(F, 0, 0.215, 0, pw - 0.1, 0.035, pd - 0.1, 0.03));                      // feutrine
  for (const [sz, w] of [[1, pw], [-1, pw]] as const) { const c = cyl(Fp, 0, 0, 0, 0.012, w - 0.12, 0.012, 8); c.rotation.z = Math.PI / 2; c.position.set(0, 0.235, sz * (pd / 2 - 0.05)); g.add(c); }   // passepoil
  for (const sx of [-1, 1]) { const c = cyl(Fp, 0, 0, 0, 0.012, pd - 0.12, 0.012, 8); c.rotation.x = Math.PI / 2; c.position.set(sx * (pw / 2 - 0.05), 0.235, 0); g.add(c); }
  // surpiqûre : un seul maillage instancié (pas des centaines de petites boîtes)
  const pts: [number, number, boolean][] = [];
  for (let k = 0; k < Math.round((pw - 0.3) / 0.06); k++) for (const sz of [-1, 1]) pts.push([-pw / 2 + 0.18 + k * 0.06, sz * (pd / 2 - 0.12), true]);
  for (let k = 0; k < Math.round((pd - 0.3) / 0.06); k++) for (const sx of [-1, 1]) pts.push([sx * (pw / 2 - 0.12), -pd / 2 + 0.18 + k * 0.06, false]);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M(0xfff4e0, 0.9), pts.length), Mx = new THREE.Matrix4();
  pts.forEach(([x, z, h], i) => { Mx.makeScale(h ? 0.03 : 0.006, 0.002, h ? 0.006 : 0.03); Mx.setPosition(x, 0.2515, z); im.setMatrixAt(i, Mx); }); g.add(im);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(Au, sx * (pw / 2 - 0.005), 0.12, sz * (pd / 2 - 0.005), 0.05, 0.2, 0.05));   // coins en laiton
  return g;
}

/** panneaux à cadre en relief sur les 4 faces d'un socle (x, z centre ; w × d ; de y0 à y0 + h) + filet doré et plinthe */
export function panneauxSocle(g: THREE.Object3D, x: number, z: number, w: number, d: number, y0: number, h: number, fond: number, cadre: number, dore = true) {
  const F = M(fond, 0.6), C = M(cadre, 0.55), Au = M(0xd4a636, 0.3, { metalness: 0.5 });
  for (const [sx, sz, L] of [[0, 1, w], [0, -1, w], [1, 0, d], [-1, 0, d]] as const) {
    const n = Math.max(1, Math.round(L / 1.0)), pl = (L - 0.1) / n;
    for (let k = 0; k < n; k++) {
      const t = -L / 2 + 0.05 + (k + 0.5) * pl, px = sz ? x + t : x + sx * (w / 2 + 0.035), pz = sz ? z + sz * (d / 2 + 0.035) : z + t;
      g.add(rbox(C, px, y0 + 0.09, pz, sz ? pl - 0.06 : 0.016, h - 0.2, sz ? 0.016 : pl - 0.06, 0.006));
      g.add(rbox(F, sz ? px : px + sx * 0.006, y0 + 0.13, sz ? pz + sz * 0.006 : pz, sz ? pl - 0.16 : 0.016, h - 0.28, sz ? 0.016 : pl - 0.16, 0.006));
    }
  }
  g.add(box(C, x, y0 + 0.03, z, w + 0.05, 0.06, d + 0.05));
  if (dore) g.add(box(Au, x, y0 + h - 0.05, z, w + 0.03, 0.018, d + 0.03));
}
