import * as THREE from 'three';
import { W, H, OX, OY, S, NX, NY, hG, wG, mG, dG, rG, fbm, cell, idx, inside, rivers, SEA_Y, heightAt, toWorld, def, LH, sandWidth, CX, CY, coast, level } from './map';
import type { Season } from '../core/data';

const GRASS: Record<Season, [number, number, number, number]> = {
  printemps: [0x8ad46e, 0xa6e27e, 0x74c260, 0xb8e488], ete: [0x6ec85a, 0x88d66a, 0x58b44c, 0x9ad874],
  automne: [0x9cc85a, 0xbcca62, 0x84b450, 0xd0c060], hiver: [0x8fbf86, 0xa2c98e, 0x7fb07c, 0xb0d29a],
};
const col = (h: number) => new THREE.Color(h);
export type Ground = 'normal' | 'snow' | 'dark' | 'tropical';

let TERR_GEO: THREE.BufferGeometry | null = null; let ORIG_COL: Float32Array | null = null;
/** chemins « peints » dans le sol : la terre / le sable remplacent l'herbe avec un bord irrégulier et doux, sans carrés */
const PAINT = new Map<string, { i: number; j: number; c: THREE.Color; c2: THREE.Color; pat?: number }>();
let PAT_ARR: Float32Array | null = null, PAT_C2: Float32Array = new Float32Array(0);
function paintRegion(col: Float32Array, i0: number, j0: number, i1: number, j1: number) {
  if (!ORIG_COL) return; const tmp = new THREE.Color();
  for (let gj = Math.max(0, j0 * S); gj <= Math.min(NY - 1, j1 * S); gj++) for (let gi = Math.max(0, i0 * S); gi <= Math.min(NX - 1, i1 * S); gi++) {
    const u = gi / S, v = gj / S, k = gj * NX + gi, p = k * 3; let w = 0, best: { c: THREE.Color; c2: THREE.Color; pat?: number } | null = null;
    const n = fbm(u * 1.9 + 3.1, v * 1.9 - 7.3);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ci = Math.floor(u) + a, cj = Math.floor(v) + b; const P2 = PAINT.get(ci + ',' + cj); if (!P2) continue;
      const d = Math.hypot(u - (ci + 0.5), v - (cj + 0.5)) - 0.5;   /* disques qui se fondent : bords arrondis et irréguliers, jamais de carrés */
      const ww = 1 - THREE.MathUtils.smoothstep(d, -0.05 + 0.25 * n, 0.35 + 0.4 * n); if (ww > w) { w = ww; best = P2; } }
    tmp.setRGB(ORIG_COL[p], ORIG_COL[p + 1], ORIG_COL[p + 2]);
    if (best && w > 0) { const pt = best.pat ?? 0; const n2 = fbm(u * 6.0, v * 6.0); const pc = pt ? best.c.clone() : best.c.clone().lerp(best.c2, THREE.MathUtils.smoothstep(n2, 0.4, 0.7)); pc.multiplyScalar(0.92 + 0.12 * n); tmp.lerp(pc, Math.min(1, w)); }
    if (PAT_ARR) { PAT_ARR[k * 2] = best && w > 0 ? (best.pat ?? 0) : 0; PAT_ARR[k * 2 + 1] = best ? Math.min(1, w) : 0; if (best && best.pat) { PAT_C2[k * 3] = best.c2.r; PAT_C2[k * 3 + 1] = best.c2.g; PAT_C2[k * 3 + 2] = best.c2.b; } }
    col[p] = tmp.r; col[p + 1] = tmp.g; col[p + 2] = tmp.b; }
}
function repaintAllPaths(col: Float32Array) { for (const q of PAINT.values()) paintRegion(col, q.i - 1, q.j - 1, q.i + 2, q.j + 2); }
export function paintPath(i: number, j: number, color: number | null, color2?: number, pat = 0) {
  const key = i + ',' + j; if (color === null) PAINT.delete(key); else PAINT.set(key, { i, j, c: new THREE.Color(color), c2: new THREE.Color(color2 ?? color), pat });
  const ca = TERR_GEO?.attributes.color as THREE.BufferAttribute | undefined; if (!ca) return;
  paintRegion(ca.array as Float32Array, i - 1, j - 1, i + 2, j + 2); ca.needsUpdate = true; (TERR_GEO!.attributes.pat as THREE.BufferAttribute).needsUpdate = true; (TERR_GEO!.attributes.patc as THREE.BufferAttribute).needsUpdate = true;
}
/** aplanit le sol sous un bâtiment (rectangle monde x0..x1, z0..z1) à la hauteur y, avec un raccord doux sur 'margin' mètres */
export function flattenTerrain(x0: number, z0: number, x1: number, z1: number, y: number, margin = 1.2) {
  const pos = TERR_GEO?.attributes.position as THREE.BufferAttribute | undefined; let n = 0;
  const gi0 = Math.max(0, Math.floor((x0 - margin - OX) * S)), gi1 = Math.min(NX - 1, Math.ceil((x1 + margin - OX) * S));
  const gj0 = Math.max(0, Math.floor((-z1 - margin - OY) * S)), gj1 = Math.min(NY - 1, Math.ceil((-z0 + margin - OY) * S));
  for (let gj = gj0; gj <= gj1; gj++) for (let gi = gi0; gi <= gi1; gi++) {
    const x = OX + gi / S, z = -(OY + gj / S); const dx = Math.max(0, x0 - x, x - x1), dz = Math.max(0, z0 - z, z - z1); const d = Math.hypot(dx, dz); if (d > margin) continue;
    const w = d <= 0 ? 1 : 1 - THREE.MathUtils.smoothstep(d, 0, margin); const k = gj * NX + gi; if (mG[k] > 0.3 && d > 0) continue;   // on ne touche pas aux falaises voisines
    hG[k] = hG[k] + (y - hG[k]) * w; if (pos) pos.setY(k, hG[k]); n++; }
  if (pos && n) { pos.needsUpdate = true; TERR_GEO!.computeVertexNormals(); }
}

/** sol lisse : une grille de 3 points par mètre, couleurs fondues (herbe, sable mouillé, falaises à strates) */
export function buildTerrain(season: Season, ground: Ground = 'normal') {
  const pos = new Float32Array(NX * NY * 3), colors = new Float32Array(NX * NY * 3);
  let g = GRASS[season];
  if (ground === 'snow') g = GRASS.hiver;
  if (ground === 'tropical') g = [0x5cc85a, 0x7ad868, 0x48b44a, 0x8ae070];
  if (ground === 'dark') g = [0x7aa85a, 0x8ab868, 0x6a9a4e, 0x96b070];
  const sand = col(ground === 'tropical' ? 0xfff0c4 : 0xf6e2a8), sandWet = col(0xdcc08a), cliffA = col(ground === 'dark' ? 0x6a5a52 : 0x948676), cliffB = col(ground === 'dark' ? 0x4a3c38 : 0x74685c), cliffC = col(0xb88a5a);
  const bed = col(0x7aa898), deep = col(0x2a7cac), lagoon = col(0x6ad0c8), dirt = col(0xb89060);
  const tmp = new THREE.Color(), gc = [col(g[0]), col(g[1]), col(g[2]), col(g[3])];
  const snowCliff = ground === 'snow';
  for (let gj = 0; gj < NY; gj++) for (let gi = 0; gi < NX; gi++) {
    const k = gj * NX + gi, x = OX + gi / S, z = -(OY + gj / S), h = hG[k], d = dG[k];
    const p = k * 3; pos[p] = x; pos[p + 1] = h; pos[p + 2] = z;
    // herbe : trois échelles de bruit pour des taches douces
    const n1 = fbm(x * 0.09, z * 0.09), n2 = fbm(x * 0.35 + 9, z * 0.35), n3 = fbm(x * 1.3, z * 1.3);
    tmp.copy(gc[0]).lerp(gc[1], THREE.MathUtils.smoothstep(n1, 0.45, 0.7)).lerp(gc[2], THREE.MathUtils.smoothstep(n2, 0.55, 0.8) * 0.7).lerp(gc[3], THREE.MathUtils.smoothstep(n3, 0.6, 0.85) * 0.35);
    // sable
    const sw = sandWidth(gi / S, gj / S);
    const sandy = 1 - THREE.MathUtils.smoothstep(d, sw - 0.1, sw + 0.9);
    if (sandy > 0) { const sc = sand.clone().lerp(sandWet, 1 - THREE.MathUtils.smoothstep(h, -0.2, 0.06)); sc.offsetHSL(0, 0, (n3 - 0.5) * 0.04); tmp.lerp(sc, sandy); }
    if (h < -0.2) tmp.copy(sandWet).lerp(lagoon, THREE.MathUtils.smoothstep(-h, 0.2, 0.55)).lerp(deep, Math.max(THREE.MathUtils.smoothstep(-h, 0.6, 1.4), THREE.MathUtils.smoothstep(-d, 2.5, 8)));   // le large rejoint le fond uni : plus de cassure de couleur au bord de la carte
    // chaque étage un peu différent (le haut plus doré), pour bien lire le relief
    const lv = Math.max(0, Math.round((h - 0.55) / LH)); if (lv > 0 && sandy < 0.5) { tmp.offsetHSL(-0.012 * lv, 0.03 * lv, -0.035 * lv); }
    // pente : falaise à strates
    const sl = gi > 0 && gj > 0 && gi < NX - 1 && gj < NY - 1 ? Math.max(Math.abs(hG[k + 1] - hG[k - 1]), Math.abs(hG[k + NX] - hG[k - NX])) * S / 2 : 0;
    const cliffy = THREE.MathUtils.smoothstep(sl, 1.0, 1.8) * (1 - rG[k]);   // le haut de la pente reste herbeux (rebord comme dans AC)
    if (cliffy > 0 && h > -0.25) { const band = 0.5 + 0.5 * Math.sin(h * 2.6 + n2 * 2); const cc = cliffA.clone().lerp(cliffB, band * 0.7).lerp(cliffC, THREE.MathUtils.smoothstep(n3, 0.7, 0.9) * 0.4); if (snowCliff) cc.lerp(col(0xc8d0d6), 0.25); tmp.lerp(cc, cliffy); }
    // liseré clair en haut des falaises et ombre au pied
    // (liseré supprimé : il créait des dents de scie au bord des falaises)
    // bord de falaise : liseré d'herbe plus sombre
    
    // rampe : terre tassée au milieu
    if (rG[k] > 0.2) { tmp.lerp(dirt, THREE.MathUtils.smoothstep(rG[k], 0.35, 0.7) * 0.75); }
    // lit des rivières
    if (mG[k] > 0.05) tmp.lerp(bed, THREE.MathUtils.smoothstep(mG[k], 0.2, 0.7));
    colors[p] = tmp.r; colors[p + 1] = tmp.g; colors[p + 2] = tmp.b;
  }
  const index = new Uint32Array((NX - 1) * (NY - 1) * 6); let q = 0;
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; if (Math.abs(hG[a] - hG[a + NX + 1]) <= Math.abs(hG[a + 1] - hG[a + NX])) { index[q++] = a; index[q++] = a + NX + 1; index[q++] = a + NX; index[q++] = a; index[q++] = a + 1; index[q++] = a + NX + 1; } else { index[q++] = a; index[q++] = a + 1; index[q++] = a + NX; index[q++] = a + 1; index[q++] = a + NX + 1; index[q++] = a + NX; } }
  const geo = new THREE.BufferGeometry(); TERR_GEO = geo; ORIG_COL = colors.slice(); PAT_ARR = new Float32Array(NX * NY * 2); PAT_C2 = new Float32Array(NX * NY * 3); repaintAllPaths(colors);
  geo.setAttribute('pat', new THREE.BufferAttribute(PAT_ARR, 2)); geo.setAttribute('patc', new THREE.BufferAttribute(PAT_C2, 3));
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1)); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 });
  const det = detailTex();
  mat.onBeforeCompile = (sh) => {
    // sols des chemins : vrais motifs (pavés, briques, dalles, planches, gravier, chevrons, pierre de taille) avec joints
    sh.vertexShader = sh.vertexShader.replace('#include <color_pars_vertex>', '#include <color_pars_vertex>\nattribute vec2 pat; attribute vec3 patc; varying vec2 vPat; varying vec3 vPatC;').replace('#include <color_vertex>', '#include <color_vertex>\nvPat = pat; vPatC = patc;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_pars_fragment>', `#include <color_pars_fragment>
      varying vec2 vPat; varying vec3 vPatC;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec2 h22(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      // voronoï : x = distance au joint, y = identifiant de la pierre
      vec2 vor(vec2 p, float jit) { vec2 g = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0; float id = 0.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)); vec2 r = o + 0.5 + (h22(g + o) - 0.5) * jit - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; id = h21(g + o); } else if (d < d2) d2 = d; }
        return vec2(sqrt(d2) - sqrt(d1), id); }
      // renvoie (joint 0..1, teinte de la pierre 0..1)
      vec2 pattern(float k, vec2 p) {
        if (k < 1.5) { vec2 v = vor(p * 3.4, 0.75); return vec2(1.0 - smoothstep(0.04, 0.13, v.x), v.y); }                      // pavés
        if (k < 2.5) { vec2 q = p * vec2(4.0, 8.0); q.x += step(1.0, mod(floor(q.y), 2.0)) * 0.5; vec2 f = fract(q); float m = min(min(f.x, 1.0 - f.x) * 0.5, min(f.y, 1.0 - f.y)); return vec2(1.0 - smoothstep(0.02, 0.07, m), h21(floor(q))); }   // briques
        if (k < 3.5) { vec2 v = vor(p * 1.5, 0.95); return vec2(1.0 - smoothstep(0.03, 0.09, v.x), v.y); }                      // dalles irrégulières
        if (k < 4.5) { vec2 q = p * vec2(1.2, 5.0); q.x += h21(vec2(0.0, floor(q.y))) * 3.0; vec2 f = fract(q); float m = min(min(f.x, 1.0 - f.x) * 0.25, min(f.y, 1.0 - f.y)); return vec2(1.0 - smoothstep(0.015, 0.05, m), h21(floor(q))); }   // planches
        if (k < 5.5) { vec2 v = vor(p * 14.0, 1.0); return vec2((1.0 - smoothstep(0.05, 0.2, v.x)) * 0.7, v.y); }               // gravier
        if (k < 6.5) { vec2 q = p * 5.0; float b = floor(q.x + q.y); vec2 r = mod(floor(q), 2.0); float dir = mod(floor(q.x) + floor(q.y), 2.0); vec2 f = fract(vec2(dir > 0.5 ? q.x * 0.5 + q.y * 0.5 : q.x * 0.5 - q.y * 0.5, dir > 0.5 ? q.y : q.x)); float m = min(min(f.x, 1.0 - f.x), min(fract(q.x), 1.0 - fract(q.x)) * 0.0 + min(fract(q.y), 1.0 - fract(q.y)) * 0.6 + 0.4 * min(f.y, 1.0 - f.y)); return vec2(1.0 - smoothstep(0.03, 0.09, m), h21(floor(q) + b)); }   // chevrons
        vec2 q = p * vec2(1.6, 2.6); q.x += step(1.0, mod(floor(q.y), 2.0)) * 0.5; vec2 f = fract(q); float m = min(min(f.x, 1.0 - f.x) * 0.6, min(f.y, 1.0 - f.y)); return vec2(1.0 - smoothstep(0.02, 0.06, m), h21(floor(q)));   // pierre de taille
      }`).replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
      { float pk = floor(vPat.x + 0.5); float pw = smoothstep(0.3, 0.75, vPat.y);
        if (pk > 0.5 && pw > 0.001) { vec2 pt = pattern(pk, vWP.xz); vec3 base = diffuseColor.rgb;
          vec3 stone = mix(base, vPatC, smoothstep(0.35, 1.0, pt.y) * 0.85) * (0.9 + 0.18 * pt.y);
          vec3 joint = base * 0.45;
          diffuseColor.rgb = mix(base, mix(stone, joint, pt.x), pw); } }`);
    sh.uniforms.tDet = { value: det }; sh.uniforms.snow = { value: season === 'hiver' ? 1 : 0 }; sh.uniforms.grid = GRID_U; sh.uniforms.rkA = { value: new THREE.Vector3(cliffA.r, cliffA.g, cliffA.b) }; sh.uniforms.rkB = { value: new THREE.Vector3(cliffB.r, cliffB.g, cliffB.b) }; sh.uniforms.rkS = { value: snowCliff ? 1 : 0 };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform sampler2D tDet; uniform float snow; uniform float grid; uniform vec3 rkA; uniform vec3 rkB; uniform float rkS;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float d1 = texture2D(tDet, vWP.xz * 0.045).r, d2 = texture2D(tDet, vWP.xz * 0.23 + 0.37).g, d3 = texture2D(tDet, vWP.xz * 0.9).b;
      float flatk = smoothstep(0.55, 0.9, vWN.y);
      diffuseColor.rgb *= mix(0.9, 1.1, d1) * mix(0.94, 1.06, d2) * mix(1.0, mix(0.93, 1.05, d3), flatk);
      // herbe : petits brins plus foncés ou plus clairs, et de rares points de couleur (fleurettes)
      float gk = flatk * smoothstep(0.03, 0.12, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
      if (gk > 0.01) {
        vec2 q = vWP.xz * 5.0; vec2 qi = floor(q); vec2 qf = fract(q) - 0.5; float h = fract(sin(dot(qi, vec2(127.1, 311.7))) * 43758.5453); float h2 = fract(h * 17.13);
        vec2 dq = qf - vec2(h - 0.5, h2 - 0.5) * 0.5; float blade = 1.0 - smoothstep(0.0, 1.0, length(dq * vec2(6.0, 1.7)));
        diffuseColor.rgb *= 1.0 - blade * 0.2 * gk * step(0.4, h);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.2, blade * gk * step(h, 0.15));
        vec2 p2 = vWP.xz * 1.7; vec2 pi2 = floor(p2); float hh = fract(sin(dot(pi2, vec2(41.3, 289.1))) * 15731.7);
        if (hh > 0.94) { vec2 pf = fract(p2) - 0.5 - (vec2(fract(hh * 7.1), fract(hh * 3.3)) - 0.5) * 0.6; float dot1 = 1.0 - smoothstep(0.035, 0.055, length(pf));
          vec3 fcol = hh > 0.975 ? vec3(1.0, 0.93, 0.5) : (hh > 0.957 ? vec3(1.0) : vec3(1.0, 0.72, 0.82)); diffuseColor.rgb = mix(diffuseColor.rgb, fcol, dot1 * gk * (1.0 - snow)); }
      }
      if (grid > 0.0) { vec2 gq = abs(fract(vWP.xz) - 0.5); float gl = smoothstep(0.455, 0.49, max(gq.x, gq.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.98, 0.9), gl * 0.55 * grid * flatk); }
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 1.04, 0.9), (d1 - 0.5) * 0.6);
      // falaises : roche franche dès que la pente est forte (fini le dégradé vert/marron flou au bord)
      float rk = (1.0 - smoothstep(0.38, 0.5, vWN.y)) * smoothstep(-0.15, 0.25, vWP.y);
      if (rk > 0.001) { vec3 rock = mix(rkA, rkB, (0.5 + 0.5 * sin(vWP.y * 2.6 + d2 * 3.0)) * 0.7) * mix(0.9, 1.1, d1); rock = mix(rock, vec3(0.6, 0.64, 0.68), rkS * 0.25); diffuseColor.rgb = mix(diffuseColor.rgb, rock, rk); }
      // falaises : pierres empilées (rangées horizontales décalées, joints plus sombres)
      float cl = max(rk, 1.0 - smoothstep(0.2, 0.4, vWN.y)) * smoothstep(0.05, 0.25, vWP.y);
      if (cl > 0.01) {
        // roche de falaise : couches horizontales douces + colonnes arrondies (pas de briques), plus sombre dans les creux
        float hz = (vWP.x * 0.83 + vWP.z * 0.57); float colN = sin(hz * 2.3 + sin(vWP.y * 1.7) * 0.8) * 0.5 + 0.5; float col2 = sin(hz * 5.1 + 1.3) * 0.5 + 0.5;
        float strata = sin(vWP.y * 9.0 + sin(hz * 1.3) * 1.2) * 0.5 + 0.5; float lev = fract(vWP.y / 1.5);
        vec3 base = mix(vec3(0.54, 0.47, 0.41), vec3(0.7, 0.63, 0.55), colN * 0.7 + d1 * 0.3);
        vec3 stone = base * mix(0.82, 1.06, strata) * mix(0.86, 1.04, col2) * (1.0 - 0.25 * smoothstep(0.86, 1.0, 1.0 - abs(colN - 0.5) * 2.0));
        stone = mix(stone, stone * 0.75, smoothstep(0.0, 0.12, 0.12 - lev) );
        diffuseColor.rgb = mix(diffuseColor.rgb, stone, cl);
      }
      // neige douce : givre léger partout + plaques aux bords irréguliers et fondus (plus d'effet « autocollant »)
      float snField = d1 + (d2 - 0.5) * 0.35 + (d3 - 0.5) * 0.18 - (1.0 - flatk) * 0.5;
      float snPatch = smoothstep(0.46, 0.74, snField);
      float sn = snow * clamp(0.16 * flatk + 0.8 * snPatch, 0.0, 0.92) * smoothstep(-0.02, 0.12, vWP.y);
      vec3 snowCol = mix(vec3(0.80, 0.86, 0.95), vec3(0.97, 0.985, 1.0), smoothstep(0.46, 0.8, snField)) * mix(0.96, 1.03, d3);
      diffuseColor.rgb = mix(diffuseColor.rgb, snowCol, sn);`);
  };
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.name = 'terrain';
  return mesh;
}

// texture d'eau qui défile (reflets dessinés)
function waterTexture(streaks = 40) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < streaks; k++) {
    const x = Math.random() * 128, y = Math.random() * 128, w = 6 + Math.random() * 16;
    g.fillStyle = 'rgba(205,242,255,0.95)'; g.beginPath(); g.ellipse(x, y, w, 1.5, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse((x + 64) % 128, y, w, 1.5, 0, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** quadrillage d'aménagement (vue de dessus) */
export const GRID_U = { value: 0 };
export function buildWater(season: Season, ground: Ground = 'normal') {
  const group = new THREE.Group(); group.name = 'water';
  const winter = season === 'hiver' || ground === 'snow';
  const tex = waterTexture(); tex.repeat.set(40, 40);
  const seaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, transparent: true, opacity: 0.74, roughness: 0.15, metalness: 0.05, depthWrite: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshBasicMaterial({ color: 0x2a7cac })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.64; group.add(floor);
  // mer façon AC : couleur selon la profondeur (turquoise clair près du sable → bleu au large) + lignes de vagues qui longent la côte
  const dep = new Uint8Array(NX * NY); for (let k = 0; k < NX * NY; k++) dep[k] = Math.round(255 * Math.max(0, Math.min(1, (SEA_Y - hG[k]) / 1.6)));
  const depTex = new THREE.DataTexture(dep, NX, NY, THREE.RedFormat, THREE.UnsignedByteType); depTex.unpackAlignment = 1; depTex.magFilter = depTex.minFilter = THREE.LinearFilter; depTex.needsUpdate = true;
  const seaT = { value: 0 };
  seaMat.onBeforeCompile = (sh) => {
    sh.uniforms.depTex = { value: depTex }; sh.uniforms.seaT = seaT; sh.uniforms.gridO = { value: new THREE.Vector4(OX, OY, NX, NY) }; sh.uniforms.gridS = { value: S };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSeaP;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSeaP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSeaP; uniform sampler2D depTex; uniform float seaT; uniform vec4 gridO; uniform float gridS;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 gq = vec2((vSeaP.x - gridO.x) * gridS, (-vSeaP.z - gridO.y) * gridS) / gridO.zw; float d = (gq.x < 0.0 || gq.y < 0.0 || gq.x > 1.0 || gq.y > 1.0) ? 1.0 : texture2D(depTex, gq).r;
        float far = smoothstep(0.0, 1.0, d);
        vec3 shallow = vec3(0.55, 0.9, 0.86), mid = vec3(0.3, 0.76, 0.84), deepc = vec3(0.18, 0.52, 0.76);
        vec3 sc = mix(shallow, mid, smoothstep(0.0, 0.35, d)); sc = mix(sc, deepc, smoothstep(0.35, 1.0, d));
        float wl = sin(d * 26.0 - seaT * 1.6 + sin(vSeaP.x * 0.35 + vSeaP.z * 0.2) * 0.8); float line = smoothstep(0.82, 0.97, wl) * (1.0 - smoothstep(0.08, 0.45, d)) * step(0.015, d);
        float shore = 1.0 - smoothstep(0.0, 0.035, d);
        diffuseColor.rgb = mix(sc * mix(0.94, 1.06, diffuseColor.r), vec3(1.0), max(line * 0.75, shore * 0.85));
        diffuseColor.a = mix(0.55, 0.92, far) + line * 0.3;`);
  };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.y = SEA_Y; sea.renderOrder = 1; sea.userData.noAO = true; group.add(sea);
  // écume du rivage : une bande blanche qui respire au bord du sable
  const fpos: number[] = [], fcol: number[] = [], fidx: number[] = []; const fmap = new Int32Array(NX * NY).fill(-1);
  const addV = (k: number, y: number, a: number) => { if (fmap[k] >= 0) return fmap[k]; const gi = k % NX, gj = Math.floor(k / NX); fpos.push(OX + gi / S, y, -(OY + gj / S)); fcol.push(1, 1, 1, a); fmap[k] = fpos.length / 3 - 1; return fmap[k]; };
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const ks = [j * NX + i, j * NX + i + 1, (j + 1) * NX + i, (j + 1) * NX + i + 1];
    if (!ks.some((k) => hG[k] > SEA_Y - 0.28 && hG[k] < SEA_Y + 0.1 && mG[k] < 0.3)) continue;
    const a = ks.map((k) => { const dd = Math.abs(hG[k] - (SEA_Y - 0.02)); return Math.max(0, 1 - dd / 0.07) * (mG[k] < 0.3 ? 1 : 0); });
    const v = ks.map((k, n) => addV(k, SEA_Y + 0.012, a[n]));
    fidx.push(v[0], v[1], v[2], v[1], v[3], v[2]);
  }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fpos, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(fcol, 4)); fg.setIndex(fidx); fg.computeVertexNormals();
  const foamMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false });
  const foam = new THREE.Mesh(fg, foamMat); foam.renderOrder = 2; foam.userData.noAO = true; group.add(foam);
  // eau douce : même grille que le sol, surface qui suit la rivière et descend en cascade
  const riverTex = waterTexture(26); riverTex.repeat.set(0.35, 0.35);
  const wpos: number[] = [], wcol: number[] = [], widx: number[] = []; const wmap = new Int32Array(NX * NY).fill(-1);
  const tmp = new THREE.Color(), white = new THREE.Color(0xf4fdff), edgeC = new THREE.Color(winter ? 0x8ccfe0 : 0x74d6e8), deepC = new THREE.Color(winter ? 0x2f7fa4 : 0x2384b0);
  const wv = (k: number) => {
    if (wmap[k] >= 0) return wmap[k]; const gi = k % NX, gj = Math.floor(k / NX);
    const sl = gi > 0 && gj > 0 && gi < NX - 1 && gj < NY - 1 ? Math.max(Math.abs(wG[k + 1] - wG[k - 1]), Math.abs(wG[k + NX] - wG[k - NX])) * S / 2 : 0;
    // rivière lisible : bords clairs, milieu profond, liseré d'écume, cascade blanche
    const mm = mG[k]; tmp.copy(edgeC).lerp(deepC, THREE.MathUtils.smoothstep(mm, 0.45, 0.95));
    const fb = THREE.MathUtils.smoothstep(mm, 0.12, 0.28) * (1 - THREE.MathUtils.smoothstep(mm, 0.32, 0.5)); tmp.lerp(white, fb * 0.6);
    tmp.lerp(white, THREE.MathUtils.smoothstep(sl, 0.35, 0.9) * THREE.MathUtils.smoothstep(wG[k], SEA_Y + 0.3, SEA_Y + 0.6));   // pas de cascade blanche à l'embouchure
    wpos.push(OX + gi / S, Math.max(wG[k], SEA_Y - 0.005), -(OY + gj / S)); const al = Math.min(1, mG[k] * 2.2) * THREE.MathUtils.smoothstep(wG[k], SEA_Y + 0.04, SEA_Y + 0.4); wcol.push(tmp.r, tmp.g, tmp.b, al); wmap[k] = wpos.length / 3 - 1; return wmap[k];
  };
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const ks = [j * NX + i, j * NX + i + 1, (j + 1) * NX + i, (j + 1) * NX + i + 1];
    if (!ks.some((k) => mG[k] > 0.02)) continue;
    if (ks.every((k) => wG[k] < SEA_Y - 0.05)) continue;
    const v = ks.map(wv); widx.push(v[0], v[1], v[2], v[1], v[3], v[2]);
  }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(wcol, 4)); wg.setIndex(widx);
  const uv: number[] = []; for (let n = 0; n < wpos.length; n += 3) uv.push(wpos[n], wpos[n + 2]); wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); wg.computeVertexNormals();
  const fresh = new THREE.MeshStandardMaterial({ vertexColors: true, map: riverTex, transparent: true, opacity: 0.93, roughness: 0.1, metalness: 0.05, depthWrite: false });
  const fm = new THREE.Mesh(wg, fresh); fm.renderOrder = 1; fm.userData.noAO = true; group.add(fm);
  // pieds de cascade : écume et bruine
  const foamBalls: THREE.Mesh[] = []; const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, transparent: true, opacity: 0.9 }); const ballGeo = new THREE.SphereGeometry(0.2, 10, 8);
  for (const r of rivers) {
    let prev: { x: number; z: number; y: number } | null = null;
    for (let n = 0; n < r.pts.length - 1; n++) for (let t = 0; t < 1; t += 0.2) {
      const u = r.pts[n][0] + (r.pts[n + 1][0] - r.pts[n][0]) * t, v = r.pts[n][1] + (r.pts[n + 1][1] - r.pts[n][1]) * t;
      const x = OX + u, z = -(OY + v); const gi = Math.round(u * S), gj = Math.round(v * S); if (gi < 1 || gj < 1 || gi >= NX - 1 || gj >= NY - 1) continue;
      const y = wG[gj * NX + gi];
      if (prev && prev.y - y > 0.35 && y > SEA_Y + 0.3) for (let s = 0; s < 7; s++) { const b = new THREE.Mesh(ballGeo, ballMat); b.position.set(x + (Math.random() - 0.5) * r.w * 1.6, y + 0.05, z + (Math.random() - 0.5) * 0.9); b.scale.set(1, 0.55, 1); b.userData.ph = Math.random() * 6; group.add(b); foamBalls.push(b); }
      prev = { x, z, y };
    }
  }
  return { group, animate: (t: number) => {
    tex.offset.set(t * 0.004, t * 0.006); riverTex.offset.set(t * 0.02, t * 0.45); seaT.value = t; foamMat.opacity = 0.55 + Math.sin(t * 1.3) * 0.3;
    for (const b of foamBalls) { const s = 0.8 + Math.sin(t * 6 + b.userData.ph) * 0.25; b.scale.set(s, s * 0.55, s); }
  } };
}

/** petits détails posés par milliers (touffes d'herbe, trèfles, galets, feuilles mortes) — instanciés pour rester légers */
/** texture de détail tuilable (r : grandes taches, g : touffes, b : brins fins) */
let _det: THREE.Texture | null = null;
function detailTex() {
  if (_det) return _det;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d')!; const img = x.createImageData(N, N);
  const L = (f: number, seed: number) => { const g = new Float32Array(f * f); let s = seed; for (let i = 0; i < f * f; i++) { s = (s * 16807) % 2147483647; g[i] = s / 2147483647; } return (u: number, v: number) => { const X = u * f, Y = v * f, i = Math.floor(X), j = Math.floor(Y), tx = X - i, ty = Y - j, a = (ii: number, jj: number) => g[((jj % f + f) % f) * f + ((ii % f + f) % f)]; const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty); return (a(i, j) * (1 - sx) + a(i + 1, j) * sx) * (1 - sy) + (a(i, j + 1) * (1 - sx) + a(i + 1, j + 1) * sx) * sy; }; };
  const A = [L(4, 11), L(8, 23), L(16, 37)], B = [L(16, 5), L(32, 9)], C = [L(64, 3), L(128, 7)];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N, k = (j * N + i) * 4;
    img.data[k] = (A[0](u, v) * 0.5 + A[1](u, v) * 0.3 + A[2](u, v) * 0.2) * 255; img.data[k + 1] = (B[0](u, v) * 0.6 + B[1](u, v) * 0.4) * 255; img.data[k + 2] = (C[0](u, v) * 0.5 + C[1](u, v) * 0.5) * 255; img.data[k + 3] = 255; }
  x.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; _det = t; return t;
}
export class Decor {
  group = new THREE.Group(); private sets: { mesh: THREE.InstancedMesh; pts: THREE.Vector3[] }[] = [];
  constructor(season: Season, ground: Ground = 'normal', seed = 1) {
    let s = seed * 9973 + 17; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const winter = season === 'hiver' || ground === 'snow';
    const grassCol = winter ? 0x8cb886 : season === 'automne' ? 0xa8b45a : ground === 'tropical' ? 0x48b44a : 0x5eb04e;
    // touffe : 5 brins
    const blades: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 5; k++) { const b = new THREE.ConeGeometry(0.035, 0.24 + (k % 2) * 0.08, 3); b.translate(Math.cos(k * 1.3) * 0.07, 0.12, Math.sin(k * 1.3) * 0.07); b.rotateZ((k - 2) * 0.12); blades.push(b); }
    const tuft = mergeGeos(blades);
    const clover = new THREE.CircleGeometry(0.16, 7); clover.rotateX(-Math.PI / 2); clover.translate(0, 0.015, 0);
    const pebble = new THREE.IcosahedronGeometry(0.06, 1); pebble.scale(1.2, 0.5, 1); pebble.translate(0, 0.012, 0);
    const leaf = new THREE.CircleGeometry(0.07, 5); leaf.rotateX(-Math.PI / 2); leaf.translate(0, 0.02, 0);
    const spots = (n: number, ok: (c: string, x: number, z: number) => boolean) => { const out: THREE.Vector3[] = []; for (let t = 0; t < n * 6 && out.length < n; t++) { const x = OX + R() * W, z = -(OY + R() * H); const { i, j } = { i: Math.floor(x - OX), j: Math.floor(-z - OY) }; if (!inside(i, j)) continue; const y = heightAt(x, z); const sl = Math.max(Math.abs(heightAt(x + 0.35, z) - y), Math.abs(heightAt(x - 0.35, z) - y), Math.abs(heightAt(x, z + 0.35) - y), Math.abs(heightAt(x, z - 0.35) - y)); if (sl > 0.12) continue; if (ok(cell[idx(i, j)], x, z)) out.push(new THREE.Vector3(x, y, z)); } return out; };
    const add = (geo: THREE.BufferGeometry, color: number, pts: THREE.Vector3[], scale = [0.7, 1.3], flat = false) => {
      const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: flat ? THREE.DoubleSide : THREE.FrontSide }), pts.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), c = new THREE.Color();
      pts.forEach((p, n) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28); const k = scale[0] + R() * (scale[1] - scale[0]); sc.set(k, k, k); m.compose(p, q, sc); mesh.setMatrixAt(n, m); c.setHex(color).offsetHSL((R() - 0.5) * 0.03, 0, (R() - 0.5) * 0.08); mesh.setColorAt(n, c); });
      mesh.receiveShadow = true; this.group.add(mesh); this.sets.push({ mesh, pts });
    };
    // Plus de touffes ni de cailloux décoratifs : tout ce qui dépasse du sol doit pouvoir se ramasser (demande joueuse).
    void tuft; void pebble; void grassCol;
    add(clover, ground === 'tropical' ? 0x4aa850 : 0x5fae55, spots(140, (c) => c === 'grass'), [0.35, 0.6], true);
    if (season === 'automne' && ground !== 'snow') { add(leaf, 0xe08a3a, spots(700, (c) => c === 'grass'), [0.7, 1.3], true); add(leaf, 0xc8502a, spots(400, (c) => c === 'grass'), [0.7, 1.3], true); }
    if (season === 'printemps' && ground !== 'snow') add(leaf, 0xffc8d8, spots(500, (c) => c === 'grass'), [0.5, 1], true);
    
  }
  /** retire les détails sous un bâtiment */
  clearRect(x0: number, z0: number, x1: number, z1: number) {
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const s of this.sets) { let ch = false; s.pts.forEach((p, n) => { if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) { s.mesh.setMatrixAt(n, zero); ch = true; } }); if (ch) s.mesh.instanceMatrix.needsUpdate = true; }
  }
}
export function mergeGeos(list: THREE.BufferGeometry[]) {
  const pos: number[] = [], nor: number[] = [], ind: number[] = []; let off = 0;
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); const p = g.getAttribute('position'), n = g.getAttribute('normal'); for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); ind.push(off + i); } off += p.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setIndex(ind); return out;
}
export { toWorld, def };

// --- ajout reporté depuis le HTML (21/12) ---
export function grow26(level_) {
  if (!level_ || def.kind !== 'home') return;
  for (let j = 1; j < NY - 1; j++)
    for (let i = 1; i < NX - 1; i++) {
      let k = j * NX + i,
        x = i / S,
        z = j / S,
        d = dG[k],
        edge = Math.min(x, W - x, z, H - z);
      if (d > 5 || edge < 1 || mG[k] > 0.01) continue;
      let side = THREE.MathUtils.smoothstep(Math.abs(x - CX), 11, 23),
        north = 1 - THREE.MathUtils.smoothstep(z, CY - 22, CY - 10);
      let add = Math.min(6, level_) * 3.2 * Math.max(side, north) * THREE.MathUtils.smoothstep(edge, 1, 6);
      if (add < 0.05) continue;
      let dist = Math.min(d + add, edge - 2.6);
      if (dist <= d) continue;
      let h = -0.89 + 1.43 * THREE.MathUtils.smoothstep(dist, -3, 1.8);
      dG[k] = dist;
      hG[k] = Math.max(hG[k], h);
      wG[k] = hG[k] - 0.24;
    }
  for (let z = 1; z < H - 1; z++)
    for (let x = 1; x < W - 1; x++) {
      let k = (z * S + (S >> 1)) * NX + x * S + (S >> 1),
        i = idx(x, z);
      if (!['sea', 'sand'].includes(cell[i]) || hG[k] < -0.13 || mG[k] > 0.01) continue;
      if (dG[k] > 1.6 && hG[k] >= 0.49) {
        cell[i] = 'grass';
        level[i] = 1;
      } else cell[i] = 'sand';
      coast[i] = dG[k];
    }
}
