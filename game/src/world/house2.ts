// Maisons des joueurs et des habitants, refaites en vraie 3D : murs texturés (briques, bardage bois, pierre, crépi),
// relief (bumpMap), colombages, fenêtres à volets et jardinières, porte en planches, toit de tuiles ou d'ardoises,
// cheminée, perron en pierre, lanterne, boîte aux lettres, fleurs et buissons de l'île.
import * as THREE from 'three';
import { hingeDoor } from './portes';
import { M, roofMat, sph } from './props';
import { mailbox, flowerRow, shrub } from './deco';

export type Facade = 'briques' | 'bois' | 'pierre' | 'crepi';
export const FACADES: Facade[] = ['briques', 'bois', 'pierre', 'crepi'];
export const FACADE_NAME: Record<Facade, string> = { briques: 'Briques', bois: 'Bardage bois', pierre: 'Pierre', crepi: 'Crépi et colombages' };

const texCache = new Map<string, { map: THREE.Texture; bump: THREE.Texture }>();
function rng(seed: number) { let s = seed || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const hex = (c: THREE.Color) => '#' + c.getHexString();

/** textures 512 px dessinées à la main : couleur + relief (gris : clair = en avant, sombre = joints) */
function wallTex(kind: Facade, tint: number) {
  const key = kind + tint; const hit = texCache.get(key); if (hit) return hit;
  const N = 512; const cv = document.createElement('canvas'), bv = document.createElement('canvas'); cv.width = cv.height = bv.width = bv.height = N;
  const c = cv.getContext('2d')!, b = bv.getContext('2d')!; const R = rng(kind.length * 977 + tint % 997); const base = new THREE.Color(tint);
  const shade = (k: number, jit = 0.08) => hex(base.clone().multiplyScalar(k * (1 - jit / 2 + R() * jit)));
  if (kind === 'briques') {
    c.fillStyle = '#cfc6b6'; c.fillRect(0, 0, N, N); b.fillStyle = '#202020'; b.fillRect(0, 0, N, N);
    const bh = N / 16, bw = N / 4;   // 16 rangs × 4 briques par tuile (≈ 22 cm × 7 cm à l'échelle du mur)
    for (let r = 0; r < 16; r++) for (let k = -1; k < 5; k++) { const x = k * bw + (r % 2 ? bw / 2 : 0) + 2, y = r * bh + 2, w = bw - 4, h = bh - 4;
      c.fillStyle = shade(0.82 + R() * 0.3, 0.12); c.fillRect(x, y, w, h);
      for (let q = 0; q < 14; q++) { c.fillStyle = `rgba(0,0,0,${R() * 0.12})`; c.fillRect(x + R() * w, y + R() * h, 2 + R() * 5, 1 + R() * 3); }   // grain de la terre cuite
      c.fillStyle = 'rgba(255,255,255,0.1)'; c.fillRect(x, y, w, 2);
      const g = b.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#d8d8d8'); g.addColorStop(1, '#a8a8a8'); b.fillStyle = g; b.fillRect(x, y, w, h); }
  } else if (kind === 'bois') {
    const rows = 10, rh = N / rows;   // bardage à clin horizontal
    for (let r = 0; r < rows; r++) { const y = r * rh; const g = c.createLinearGradient(0, y, 0, y + rh); g.addColorStop(0, shade(1.05, 0.1)); g.addColorStop(0.85, shade(0.92, 0.1)); g.addColorStop(1, shade(0.62, 0)); c.fillStyle = g; c.fillRect(0, y, N, rh);
      for (let q = 0; q < 10; q++) { c.strokeStyle = `rgba(70,40,20,${0.08 + R() * 0.14})`; c.lineWidth = 0.8 + R() * 1.2; c.beginPath(); const yy = y + 3 + R() * (rh - 8); c.moveTo(0, yy); for (let x = 0; x <= N; x += 16) c.lineTo(x, yy + Math.sin(x * 0.02 + q) * 1.5); c.stroke(); }
      const jx = R() * N; c.fillStyle = 'rgba(40,25,10,0.45)'; c.fillRect(jx, y, 3, rh);   // aboutement des planches
      const bg = b.createLinearGradient(0, y, 0, y + rh); bg.addColorStop(0, '#9a9a9a'); bg.addColorStop(0.9, '#e0e0e0'); bg.addColorStop(1, '#303030'); b.fillStyle = bg; b.fillRect(0, y, N, rh); }
  } else if (kind === 'pierre') {
    c.fillStyle = '#9a9286'; c.fillRect(0, 0, N, N); b.fillStyle = '#202020'; b.fillRect(0, 0, N, N);
    let y = 0; while (y < N) { const h = 40 + R() * 34; let x = -R() * 60; while (x < N) { const w = 60 + R() * 90;
        const pad = 4; c.fillStyle = shade(0.78 + R() * 0.34, 0.1); c.beginPath(); c.roundRect(x + pad, y + pad, w - pad * 2, Math.min(h, N - y) - pad * 2, 9); c.fill();
        for (let q = 0; q < 20; q++) { c.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '255,255,255'},${R() * 0.1})`; c.beginPath(); c.arc(x + R() * w, y + R() * h, 1 + R() * 4, 0, 7); c.fill(); }
        if (R() < 0.12) { c.fillStyle = 'rgba(90,120,60,0.35)'; c.beginPath(); c.arc(x + w * 0.3, y + h * 0.8, 10 + R() * 10, 0, 7); c.fill(); }   // un peu de mousse
        const g = b.createRadialGradient(x + w / 2, y + h / 2, 4, x + w / 2, y + h / 2, w / 1.5); g.addColorStop(0, '#f0f0f0'); g.addColorStop(1, '#8a8a8a'); b.fillStyle = g; b.beginPath(); b.roundRect(x + pad, y + pad, w - pad * 2, Math.min(h, N - y) - pad * 2, 9); b.fill();
        x += w; } y += h; }
  } else {
    c.fillStyle = hex(base); c.fillRect(0, 0, N, N); b.fillStyle = '#808080'; b.fillRect(0, 0, N, N);
    for (let q = 0; q < 2600; q++) { const x = R() * N, y = R() * N, r = 1 + R() * 3; const v = R(); c.fillStyle = `rgba(${v < 0.5 ? '0,0,0' : '255,255,255'},${0.04 + R() * 0.05})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); b.fillStyle = v < 0.5 ? '#606060' : '#a0a0a0'; b.beginPath(); b.arc(x, y, r, 0, 7); b.fill(); }
  }
  const map = new THREE.CanvasTexture(cv), bump = new THREE.CanvasTexture(bv); map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  const out = { map, bump }; texCache.set(key, out); return out;
}
/** matériau de mur avec la bonne répétition pour un mur de w × h mètres (une tuile ≈ 0,9 m) */
export function wallMat(kind, tint, w, h) {
  const t = wallTex(kind, tint),
    map = t.map.clone(),
    bump = t.bump.clone(),
    tile = kind === 'pierre' ? 1.3 : kind === 'bois' ? 1.2 : 0.95;
  for (const x of [map, bump]) (x.repeat.set(w / tile, h / tile), (x.needsUpdate = true));
  return new THREE.MeshStandardMaterial({ map: map, bumpMap: bump, bumpScale: kind === 'crepi' ? 0.025 : 0.065, roughness: kind === 'bois' ? 0.7 : 0.9 });
}
const box = (g: THREE.Object3D, m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };

const TINT: Record<Facade, number[]> = { briques: [0xb86a50, 0xa85a44, 0xc8805a], bois: [0xc8a070, 0x8aa0a8, 0x9ab48a, 0xd8c4a0], pierre: [0xd8ccb4, 0xc8c0b0, 0xe0d4bc], crepi: [0xfff2dc, 0xf8e4d0, 0xe8f0e4, 0xfae6b8] };

export function house2(roofColor, facade, seed = 0) {
  roofColor = new THREE.Color(roofColor).lerp(new THREE.Color(0x826957), 0.28).getHex();
  const g = new THREE.Group(),
    R = rng(seed * 31 + 7),
    W = 2.88,
    D = 2.36,
    H = 1.79,
    F = D / 2,
    tint = { bois: 0xdcb98a, pierre: 0xd6c6ae, crepi: 0xffe6c2, briques: 0xdfb9a4 }[facade],
    trim = M(0xffe9bd, 0.78),
    stone = M(12103326, 0.9),
    dark = M(3811872, 0.8),
    sb = wallMat('pierre', 11577496, W + 0.12, 0.3);
  (box(g, sb, 0, 0.15, 0, W + 0.12, 0.3, D + 0.12),
    box(g, wallMat(facade, tint, W, H), 0, 0.3 + H / 2, F - 0.06, W, H, 0.12),
    box(g, wallMat(facade, tint, W, H), 0, 0.3 + H / 2, -F + 0.06, W, H, 0.12));
  for (const s of [-1, 1]) box(g, wallMat(facade, tint, D, H), s * (W / 2 - 0.06), 0.3 + H / 2, 0, 0.12, H, D - 0.24);
  for (const side of [-1, 1]) box(g, trim, side * 1.41, 1.195, F + 0.013, 0.085, 1.79, 0.04);
  const rh = { bois: 1.04, pierre: 1.24, crepi: 1.34, briques: 1.16 }[facade],
    over = 0.19,
    rm = roofMat(roofColor, facade === 'pierre' || (facade === 'bois' && R() < 0.5) ? 'ardoise' : 'tuiles');
  for (const x of [-1, 1]) {
    const d = Math.hypot(W / 2 + over, rh * (1 + (2 * over) / W)) + 0.055,
      k = rm.clone();
    ((k.map = rm.map.clone()), k.map.repeat.set(d * 2.4, (D + over * 2) * 2.4), (k.map.needsUpdate = true));
    const p = box(g, k, x * (W / 4 + over / 2), 0.3 + H + rh / 2 - (over * rh) / W + 0.022, 0, d, 0.127, D + over * 2);
    ((p.rotation.z = -x * Math.atan2(rh, W / 2)),
      (box(g, trim, x * (W / 2 + over - 0.04), 0.3 + H - (over * rh) / (W / 2) + 0.02, 0, 0.05, 0.12, D + over * 2 + 0.02).rotation.z =
        -x * Math.atan2(rh, W / 2)));
  }
  const ridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, D + over * 2 + 0.04, 10),
    M(new THREE.Color(roofColor).multiplyScalar(0.7).getHex(), 0.7),
  );
  ((ridge.rotation.x = Math.PI / 2), (ridge.position.y = 0.3 + H + rh + 0.06), g.add(ridge));
  const gable = new THREE.Shape();
  (gable.moveTo(-W / 2, 0), gable.lineTo(W / 2, 0), gable.lineTo(0, rh), gable.closePath());
  for (const sx of [-1, 1]) {
    const sz = new THREE.Mesh(new THREE.ShapeGeometry(gable), wallMat(facade === 'crepi' ? 'crepi' : facade, tint, W, rh)),
      mm = sz.geometry.attributes.uv,
      P = sz.geometry.attributes.position;
    for (let i = 0; i < mm.count; i++) mm.setXY(i, (P.getX(i) + W / 2) / W, P.getY(i) / rh);
    (sz.position.set(0, 0.3 + H, sx * (F - 0.005)), sx < 0 && (sz.rotation.y = Math.PI), (sz.castShadow = true), g.add(sz));
  }
  {
    const sx = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.038, 8, 32), trim);
    (sx.position.set(0, 0.3 + H + 0.42, F + 0.02), g.add(sx));
    const sz = new THREE.Mesh(new THREE.CircleGeometry(0.236, 32), M(10143964, 0.15, { emissive: 5929610, emissiveIntensity: 0.2 }));
    (sz.position.set(0, 0.3 + H + 0.42, F + 0.012), g.add(sz));
  }
  {
    const sx = wallMat(facade === 'bois' || facade === 'crepi' ? 'briques' : facade, facade === 'pierre' ? tint : 12085840, 0.4, 1);
    (box(g, sx, W * 0.27, 0.3 + H + rh * 0.75, -0.35, 0.34, 1, 0.34), box(g, stone, W * 0.27, 0.3 + H + rh * 0.75 + 0.52, -0.35, 0.42, 0.07, 0.42));
  }
  const door22 = (width, depth, flowers, mat) => {
    let path = new THREE.Shape();
    path.moveTo(-width, 0);
    path.lineTo(width, 0);
    path.lineTo(width, 0.91);
    path.absarc(0, 0.91, width, 0, Math.PI, false);
    path.closePath();
    let door = new THREE.Mesh(new THREE.ExtrudeGeometry(path, { depth, bevelSize: 0.014, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 18 }), mat);
    door.position.set(0, 0.29, F + flowers);
    g.add(door);
  };
  door22(0.474, 0.06, 0.008, trim);
  door22(0.39, 0.038, 0.076, M(0x77452f));
  for (let i = -2; i <= 2; i++) {
    let x = i * 0.132,
      H = 0.91 + Math.sqrt(0.39 ** 2 - x * x);
    box(g, M(0x57321e), x, 0.29 + H / 2, F + 0.132, 0.009, H, 0.006);
  }
  g.add(sph(M(0xe4aa51, 0.25), 0.25, 0.84, F + 0.174, 0.049));
  for (let [radius, zz, col] of [
    [0.167, 0.14, 0xecc68b],
    [0.131, 0.15, 0x446d78],
  ]) {
    let win = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), M(col));
    win.position.set(0, 1.245, F + zz);
    g.add(win);
  }
  hingeDoor(g, { x0: -0.4, x1: 0.4, y0: 0.27, y1: 1.62, zMin: F + 0.05, zBack: F + 0.085, hinge: 'g' });   // la porte s'ouvre vraiment (portes.ts)
  const shutC = [5937802, 4879016, 12081738, 6982218, 15786176][Math.floor(R() * 5)],
    windowAt = (s, len, uv, ry, shutters, z) => {
      const w = new THREE.Group();
      box(w, trim, 0, 0, 0, 0.64, 0.68, 0.05);
      const gl = box(w, M(9356508, 0.08, { emissive: 16767136, emissiveIntensity: 0.18 }), 0, 0, 0.034, 0.52, 0.56, 0.025);
      if (
        ((gl.name = 'vitre'),
        box(w, trim, 0, 0, 0.055, 0.035, 0.56, 0.018),
        box(w, trim, 0, 0, 0.056, 0.52, 0.035, 0.018),
        box(w, trim, 0, -0.36, 0.05, 0.74, 0.05, 0.12),
        false)
      ) {
      }
      (z &&
        (box(w, M(10115638, 0.8), 0, -0.48, 0.14, 0.68, 0.16, 0.18),
        w.add(flowerRow(-0.26, 0.26, -0.4, 0.14, 4, Math.round(s * 10 + seed), [16747188, 16765498, 16513264, 14692410], 0.36))),
        w.position.set(s, len, uv),
        (w.rotation.y = ry),
        (w.scale.x = ry === 0 ? 0.855 : 1),
        g.add(w));
    };
  for (const sz of [-1, 1]) windowAt(sz * 0.94, 0.3 + 0.95, F + 0.057, 0, true, true);
  for (const o of [-1, 1]) windowAt(o * (W / 2 + 0.03), 0.3 + 0.95, 0, (o * Math.PI) / 2, false, false);
  (windowAt(0, 0.3 + 0.95, -F - 0.03, Math.PI, true, false),
    box(g, stone, 0, 0.15, F + 0.18, 1.1, 0.3, 0.3),
    box(g, stone, 0, 0.075, F + 0.45, 1.3, 0.15, 0.26),
    box(g, M(13148256, 0.95), 0, 0.31, F + 0.2, 0.6, 0.02, 0.3),
    box(g, dark, 0.5, 0.3 + 1.15, F + 0.1, 0.05, 0.05, 0.14),
    box(g, M(16773296, 0.3, { emissive: 16765040, emissiveIntensity: 0.7 }), 0.5, 0.3 + 1.02, F + 0.17, 0.12, 0.18, 0.12),
    box(g, dark, 0.5, 0.3 + 1.13, F + 0.17, 0.16, 0.03, 0.16),
    undefined);
  for (const sign of [-1, 1]) {
    const length = Math.hypot(W / 2 + over, rh * (1 + (2 * over) / W)),
      theta = -sign * Math.atan2(rh, W / 2);
    for (let z of [-1, 1])
      box(g, trim, sign * (W / 4 + over / 2), 0.3 + H + rh / 2 - (over * rh) / W + 0.021, z * (F + over + 0.018), length + 0.04, 0.139, 0.058).rotation.z =
        theta;
    for (let row = 1; row <= 7; row++) {
      const x = ((W / 2 + over) * row) / 8;
      box(
        g,
        M(new THREE.Color(roofColor).multiplyScalar(0.73).getHex()),
        sign * x,
        0.3 + H + rh - (x * 2 * rh) / W + 0.106,
        0,
        0.034,
        0.027,
        D + 2 * over,
      ).rotation.z = theta;
    }
  }
  for (const cm of [-1, 1]) (g.add(shrub(cm * 1.5, 0, F + 0.35, 0.5, cm * 3 + seed)), g.add(shrub(cm * 1.45, 0, -0.6, 0.42, cm * 5 + seed + 11)));
  return (
    g.add(flowerRow(-1.1, -0.65, 0, F + 0.32, 3, seed + 4, [16747188, 16765498, 16513264], 0.42)),
    g.traverse((dm) => {
      (dm as any).isMesh && ((dm.castShadow = true), (dm.receiveShadow = true));
    }),
    g
  );
}
