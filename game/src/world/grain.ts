// Matière vue de près pour le décor des intérieurs (23/12, demande de la créatrice : « améliore toutes les textures »).
// Les meubles et les murs fixes étaient des aplats de couleur, ou un veinage étiré sur toute la longueur d'une boîte.
// Ici chaque matière sans image reçoit un détail projeté dans l'espace du monde (projection sur les 3 axes) :
// il garde la même taille quelle que soit la boîte (1 m de bois montre toujours ~1 m de veines) et ne s'étire jamais.
// Familles devinées d'après la couleur et la matière : bois, marbre ou pierre claire, tissu, métal, peinture.
import * as THREE from 'three';

type Kind = 'bois' | 'marbre' | 'tissu' | 'metal' | 'peint';
const N = 256;
/** générateur pseudo-aléatoire stable */
const alea = (g: number) => () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** bruit lissé qui se raccorde sur les bords (grille de P cases) */
function bruit(P: number, seed: number) {
  const R = alea(seed), g = Array.from({ length: P * P }, R), at = (i: number, j: number) => g[((j % P) + P) % P * P + ((i % P) + P) % P];
  return (x: number, y: number) => { const u = (x / N) * P, v = (y / N) * P, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
    return (at(i, j) * (1 - su) + at(i + 1, j) * su) * (1 - sv) + (at(i, j + 1) * (1 - su) + at(i + 1, j + 1) * su) * sv; };
}
/** image en niveaux de gris, moyenne ~0.5 (le shader la ramène autour de 1) */
function img(f: (x: number, y: number) => number) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d')!, d = c.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = Math.max(0, Math.min(255, Math.round(f(x, y) * 255))), k = (y * N + x) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255; }
  c.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
}
const TEX: Partial<Record<Kind, THREE.Texture>> = {};
function tex(k: Kind) {
  if (TEX[k]) return TEX[k]!;
  let t: THREE.Texture;
  if (k === 'bois') {
    // veines dans le sens de la longueur (axe u), légèrement ondulées, cernes plus sombres, pores fins
    const a = bruit(4, 11), b = bruit(16, 12), c = bruit(64, 13);
    t = img((x, y) => { const w = y / N * 9 * Math.PI * 2 + a(x, y) * 7 + b(x * 0.25, y) * 2; const anneau = Math.pow(0.5 + 0.5 * Math.sin(w), 6); return 0.56 - anneau * 0.2 + (c(x * 0.06, y) - 0.5) * 0.16 + (b(x, y) - 0.5) * 0.1; });
  } else if (k === 'marbre') {
    // veines fines et sombres dans un fond nuageux
    const a = bruit(4, 21), b = bruit(8, 22), c = bruit(32, 23);
    t = img((x, y) => { const f = a(x, y) * 0.6 + b(x, y) * 0.3 + c(x, y) * 0.1, v = 1 - Math.pow(Math.abs(Math.sin((x / N + f * 1.6) * Math.PI * 3)), 0.18); return 0.54 + (b(x, y) - 0.5) * 0.12 - v * 0.38; });
  } else if (k === 'tissu') {
    // trame toile : fils croisés, un sur deux en relief, petites irrégularités
    const a = bruit(32, 31);
    t = img((x, y) => { const cx = x % 8, cy = y % 8, dessus = ((x >> 3) + (y >> 3)) % 2 === 0, fil = dessus ? Math.sin((cy + 0.5) / 8 * Math.PI) : Math.sin((cx + 0.5) / 8 * Math.PI); return 0.36 + fil * 0.26 + (a(x, y) - 0.5) * 0.12; });
  } else if (k === 'metal') {
    // brossé : stries fines dans le sens u
    const a = bruit(128, 41), b = bruit(8, 42);
    t = img((x, y) => 0.5 + (a(x * 0.03, y) - 0.5) * 0.4 + (b(x, y) - 0.5) * 0.12);
  } else {
    // peinture ou enduit : léger grain et nuances
    const a = bruit(8, 51), b = bruit(64, 52);
    t = img((x, y) => 0.5 + (a(x, y) - 0.5) * 0.22 + (b(x, y) - 0.5) * 0.16);
  }
  return (TEX[k] = t);
}
// taille d'une répétition (m) et force du détail
const ECHELLE: Record<Kind, number> = { bois: 1 / 1.1, marbre: 1 / 1.6, tissu: 1 / 0.07, metal: 1 / 0.5, peint: 1 / 0.9 };
const FORCE: Record<Kind, number> = { bois: 0.55, marbre: 0.5, tissu: 0.42, metal: 0.3, peint: 0.16 };

function famille(m: THREE.MeshStandardMaterial): Kind {
  const hsl = { h: 0, s: 0, l: 0 }; m.color.getHSL(hsl);
  if ((m.metalness ?? 0) >= 0.3) return 'metal';
  if (hsl.h > 0.025 && hsl.h < 0.14 && hsl.s > 0.25 && hsl.l > 0.12 && hsl.l < 0.64) return 'bois';
  if (hsl.l > 0.72 && hsl.s < 0.45 && (m.roughness ?? 1) < 0.72) return 'marbre';
  if ((m.roughness ?? 1) >= 0.86) return 'tissu';
  return 'peint';
}

/** donne une matière vue de près à tout le décor sans image d'un intérieur (hors personnages, lumières, vitres) */
export function detailler(root: THREE.Object3D) {
  const done = new Map<THREE.Material, THREE.Material>();
  const visit = (o: any) => {
    if (o.userData?.actor || o.isSkinnedMesh || o.isSprite || o.name === 'abords22') return;   // personnages, et jardin autour (dallages pris pour du bois) : on n'y touche pas
    if (o.isMesh && o.geometry?.attributes?.normal) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const out = mats.map((m: any) => {
        if (!m || !m.isMeshStandardMaterial || m.map || m.transparent || m.vertexColors || m.userData?.detail) return m;
        if (m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.05 && m.emissiveIntensity > 0.05) return m;   // ce qui luit reste lisse
        if (done.has(m)) return done.get(m);
        const k = famille(m), w = m.clone() as THREE.MeshStandardMaterial, before = m.onBeforeCompile, key = (m.customProgramCacheKey?.() ?? '') + '|det';
        w.userData = { ...m.userData, detail: k };
        const U = { dMap: { value: tex(k) }, dEch: { value: ECHELLE[k] }, dForce: { value: FORCE[k] } };
        w.onBeforeCompile = (sh: any, r: any) => {
          before?.call(m, sh, r);
          Object.assign(sh.uniforms, U);
          sh.vertexShader = 'varying vec3 vDW;\nvarying vec3 vDN;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec4 dW = vec4(transformed, 1.0); vec3 dN = objectNormal;
  #ifdef USE_INSTANCING
  dW = instanceMatrix * dW; dN = mat3(instanceMatrix) * dN;
  #endif
  dW = modelMatrix * dW; vDW = dW.xyz; vDN = normalize(mat3(modelMatrix) * dN);`);
          sh.fragmentShader = 'uniform sampler2D dMap;\nuniform float dEch;\nuniform float dForce;\nvarying vec3 vDW;\nvarying vec3 vDN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 bw = pow(abs(normalize(vDN)), vec3(4.0)); bw /= (bw.x + bw.y + bw.z + 1e-5); vec3 p = vDW * dEch;
    float dd = texture2D(dMap, p.zy).r * bw.x + texture2D(dMap, p.xz).r * bw.y + texture2D(dMap, p.xy).r * bw.z;
    diffuseColor.rgb *= 1.0 + (dd * 2.0 - 1.0) * dForce; }`);
        };
        w.customProgramCacheKey = () => key + k;
        done.set(m, w); return w;
      });
      o.material = Array.isArray(o.material) ? out : out[0];
    }
    for (const c of o.children) visit(c);
  };
  visit(root);
}
