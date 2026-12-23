// (23/12, intégration) même rôle que grain.ts mais venu de la PR 129 : grain() pour les meubles, outils et vêtements. Renommé car la PR 125 avait déjà créé grain.ts (detailler pour les intérieurs).
/** Matière procédurale partagée (outils, meubles) : bois veiné, cuir/peinture grenés, or brossé. */
import * as THREE from 'three';

/* 23/12 — matière des outils : veinage du bois, grain du cuir et de la peinture, brossé de l'or.
 * Calculé dans le shader à partir de la position dans l'objet (pas besoin d'UV ni d'image) ; s'efface tout seul
 * quand l'outil est petit à l'écran pour ne pas scintiller. Le vernis (clearcoat) reste lisse par-dessus. */
const GRAIN_GLSL = `varying vec3 vGp; varying vec3 vGn;
float gH3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float gN3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gH3(i), gH3(i + vec3(1,0,0)), f.x), mix(gH3(i + vec3(0,1,0)), gH3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(gH3(i + vec3(0,0,1)), gH3(i + vec3(1,0,1)), f.x), mix(gH3(i + vec3(0,1,1)), gH3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float gAA(float fq) { return clamp(1.6 - length(fwidth(vGp)) * fq * 1.6, 0.0, 1.0); }`;
const GRAIN_CODE = [
  /* 0 bois : fines fibres le long du manche (axe y), cernes ondulés, pores */
  `float gw = gN3(vec3(vGp.x * 150.0, vGp.y * 9.0, vGp.z * 150.0)) * gAA(150.0), gw2 = gN3(vec3(vGp.x * 420.0, vGp.y * 25.0, vGp.z * 420.0)) * gAA(420.0);
   float grg = 0.5 + 0.5 * sin((vGp.x * 0.7 + vGp.z) * 70.0 + gN3(vGp * 18.0) * 9.0);
   float gH = 0.6 * smoothstep(0.25, 0.75, gw) + 0.15 * gw2 + 0.45 * pow(grg, 2.0) * gAA(70.0);
   diffuseColor.rgb *= 0.66 + 0.4 * gH; float gR = (0.5 - gw2) * 0.14, gK = 0.8;`,
  /* 1 cuir / peinture satinée : petit grain régulier */
  `float gp = gN3(vGp * 300.0) * gAA(300.0), gp2 = gN3(vGp * 90.0) * gAA(90.0);
   float gH = 0.65 * smoothstep(0.3, 0.7, gp) + 0.35 * gp2;
   diffuseColor.rgb *= 0.94 + 0.08 * smoothstep(0.25, 0.75, gp2) + 0.04 * gp; float gR = (gp - 0.5) * 0.2, gK = 0.45;`,
  /* 2 or : brossé fin et petits coups de marteau */
  `float gb = gN3(vec3(vGp.x * 700.0, vGp.y * 22.0, vGp.z * 700.0)) * gAA(700.0), gm = gN3(vGp * 160.0) * gAA(160.0);
   float gH = 0.4 * gb + 0.6 * gm;
   diffuseColor.rgb *= 0.95 + 0.1 * gb; float gR = (gb - 0.5) * 0.16, gK = 0.35;`,
  /* 3 bois des meubles : fibres le long des planches (dessus : selon x ; côtés : selon y) */
  `vec3 gq = abs(vGn.y) > 0.6 ? vec3(vGp.y * 150.0, vGp.x * 9.0, vGp.z * 150.0) : vGp * vec3(150.0, 9.0, 150.0);
   float gw = gN3(gq) * gAA(150.0), gw2 = gN3(gq * vec3(2.8, 2.8, 2.8)) * gAA(420.0);
   float grg = 0.5 + 0.5 * sin((gq.x * 0.7 + gq.z) * 0.47 + gN3(gq * 0.12) * 9.0);
   float gH = 0.6 * smoothstep(0.25, 0.75, gw) + 0.15 * gw2 + 0.45 * pow(grg, 2.0) * gAA(70.0);
   diffuseColor.rgb *= 0.76 + 0.34 * gH; float gR = (0.5 - gw2) * 0.14, gK = 0.7;`,
  /* 4 tissu : trame tissée (fils qui passent dessus/dessous), sur le plan qui fait face à la surface, et irrégularités du fil */
  `vec3 gan = abs(vGn); vec2 guv = (gan.x > gan.y && gan.x > gan.z ? vGp.yz : (gan.y > gan.z ? vGp.xz : vGp.xy)) * 120.0;
   float gwa = gAA(120.0), gwx = 0.5 + 0.5 * sin(guv.x * 6.2832), gwy = 0.5 + 0.5 * sin(guv.y * 6.2832);
   float gsel = step(0.5, fract((floor(guv.x) + floor(guv.y)) * 0.5));
   float gH = mix(gwx, gwy, gsel) * gwa, gsl = gN3(vGp * 40.0);
   diffuseColor.rgb *= 0.9 + 0.14 * gH + 0.06 * (gsl - 0.5); float gR = (0.5 - gH) * 0.1, gK = 0.5;`,
  /* 5 pelage : poils courts couchés (bruit étiré vers le bas), touffes douces ; reste discret pour garder la peluche lisse de loin */
  `float gf = gN3(vec3(vGp.x * 340.0, vGp.y * 70.0, vGp.z * 340.0)) * gAA(340.0), gt = gN3(vGp * 45.0) * gAA(45.0);
   float gH = 0.6 * smoothstep(0.2, 0.8, gf) + 0.4 * gt;
   diffuseColor.rgb *= 0.95 + 0.07 * gt + 0.05 * (gf - 0.5); float gR = (gf - 0.5) * 0.08, gK = 0.3;`,
  /* 6 écailles : rangées d'écailles arrondies qui se chevauchent, sur le plan qui fait face à la surface ; bord un peu plus sombre */
  `vec3 gan6 = abs(vGn); vec2 gq = (gan6.x > gan6.y && gan6.x > gan6.z ? vGp.zy : (gan6.y > gan6.z ? vGp.xz : vGp.xy)) * 90.0;
   gq.x += 0.5 * mod(floor(gq.y), 2.0); vec2 gc = fract(gq) - vec2(0.5, 0.0); float gd = length(gc * vec2(1.0, 1.3));
   float ga6 = gAA(90.0), gH = (1.0 - smoothstep(0.35, 0.55, gd)) * ga6;
   diffuseColor.rgb *= 0.9 + 0.12 * gH; float gR = (0.5 - gH) * 0.12, gK = 0.4;`
];
export function grain<T extends THREE.Material>(m: T, kind: 0 | 1 | 2 | 3 | 4 | 5 | 6): T {
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGp; varying vec3 vGn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position; vGn = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GRAIN_GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + GRAIN_CODE[kind])
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + gR, 0.04, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 gsx = normalize(dFdx(-vViewPosition)), gsy = normalize(dFdy(-vViewPosition)); vec3 r1 = cross(gsy, normal), r2 = cross(normal, gsx);
          float gdet = dot(gsx, r1) * faceDirection; vec3 ggr = sign(gdet) * (dFdx(gH) * r1 + dFdy(gH) * r2) * gK; normal = normalize(abs(gdet) * normal - ggr); }`);
  };
  m.customProgramCacheKey = () => prevKey + '|grain' + kind;
  m.userData = { ...m.userData, detail: 'grain' + kind };   // detailler() (grain.ts, intérieurs) laisse ces matières telles quelles : pas de double détail
  return m;
}

/** 23/12 (étape 8, objets du sac et récoltes) : pose la matière sur un objet déjà construit.
 *  Chaque matière reçoit une copie avec grain (mise en cache) : le métal (metalness >= 0.12) prend le brossé (2),
 *  le reste la sorte demandée (1 = grain fin de peau, d'écorce ou de pierre ; 3 = planches). On laisse tel quel
 *  ce qui a une image, de la transparence, ce qui luit (hors métal) ou qui a déjà une matière. */
const autoCache = new Map<string, THREE.Material>();
export function grainAuto(root: THREE.Object3D, kind: 0 | 1 | 3 | 4 | 6 = 1, minRough = 0) {   // minRough : les matières plus brillantes (peau lisse et vernie : poivron, aubergine) restent lisses
  const one = (m: any) => {
    if (!m || !m.isMeshStandardMaterial || m.map || m.transparent || m.userData?.detail) return m;
    const metal = (m.metalness ?? 0) >= 0.12;
    if (!metal && (m.roughness ?? 1) < minRough) return m;
    if (!metal && m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.05 && m.emissiveIntensity > 0.05) return m;
    const k = metal ? 2 : kind, key = m.uuid + ':' + k;
    let w = autoCache.get(key); if (!w) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; w = grain(c, k); autoCache.set(key, w); } return w;   // clone() ne garde pas l'effet doux (softLook) : on le recopie
  };
  root.traverse((o: any) => { if (o.isMesh && !o.isSkinnedMesh) o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); });
  return root;
}
