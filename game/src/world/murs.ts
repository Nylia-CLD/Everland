import * as THREE from 'three';
import { MATIERE, cartesSols } from './sols';
import { detailTex } from './terrain';
// Matière des bâtiments vue de près (23/12) : enduit grenu, veines du bois, pied de mur sali, coulures sous le toit, tuiles vieillies.
// Tout se calcule dans la matière, à partir de la position dans le monde : aucun triangle ni objet de plus.

const VERT = 'varying vec3 vMuP; varying vec3 vMuN;';
const COULEUR = `
  if (matF > 0.5) { vec3 an = abs(normalize(vMuN)); vec2 uv = an.y > 0.75 ? vMuP.xz : an.x > an.z ? vMuP.zy : vMuP.xy; uv.y += an.y > 0.75 ? 0.0 : 0.37 * vMuP.z * step(an.x, an.z);
    float pas = fwidth(vMuP.x) + fwidth(vMuP.y) + fwidth(vMuP.z), fin = 1.0 - smoothstep(0.03, 0.14, pas), ha = vMuP.y - muB, mur = 1.0 - smoothstep(0.25, 0.5, an.y), toit = smoothstep(0.3, 0.5, an.y) * smoothstep(1.4, 1.9, ha);
    float gr = texture2D(muG, mix(uv * 0.8, uv * vec2(1.5, 0.11), muW)).a - 0.5, ta = texture2D(muD, uv * 0.21 + 0.13).g, co = texture2D(muD, uv * vec2(0.55, 0.05)).g;
    vec3 c0 = diffuseColor.rgb;
    diffuseColor.rgb *= 1.0 + muF * fin * gr * mix(0.11, 0.42, muW);                                                     // grain de l'enduit, ou veines du bois
    diffuseColor.rgb *= mix(vec3(0.93, 0.915, 0.90), vec3(1.035, 1.03, 1.02), smoothstep(0.32, 0.68, ta));          // nuances larges : jamais un aplat
    diffuseColor.rgb = mix(diffuseColor.rgb, c0 * vec3(0.76, 0.73, 0.62), mur * (1.0 - smoothstep(0.05, 0.55 + 0.35 * ta, ha)) * 0.55);   // pied de mur
    diffuseColor.rgb *= 1.0 - 0.055 * muF * mur * (1.0 - muW) * smoothstep(0.55, 0.75, co) * smoothstep(0.8, 2.2, ha);     // coulures
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(c0 * 0.80, vec3(0.17, 0.23, 0.08), 0.35), toit * muF * smoothstep(0.56, 0.74, ta) * 0.45);       // toit : mousse et tuiles vieillies
    { float bord = texture2D(muD, vec2(an.x > an.z ? vMuP.z : vMuP.x, 0.37) * vec2(0.16, 1.0)).g, hn = 0.07 + 0.2 * smoothstep(0.25, 0.8, bord);   // l'hiver, neige accumulée au pied du mur
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.66, 0.76, 0.90), vec3(0.84, 0.88, 0.93), smoothstep(0.0, hn, ha)), muN * mur * step(c0.r, c0.g * 8.0) * (1.0 - smoothstep(hn - 0.035, hn, ha))); }   // step : sauf le tapis rouge
    muH = muF * fin * gr * mix(0.0042, 0.005, muW); }`;
const RELIEF = `
  if (muH != 0.0) { vec3 bx = dFdx(-vViewPosition), by = dFdy(-vViewPosition), r1 = cross(by, normal), r2 = cross(normal, bx); float dt = dot(bx, r1);
    normal = normalize(mix(normal, normalize(abs(dt) * normal - sign(dt) * (dFdx(muH) * r1 + dFdy(muH) * r2)), 0.8)); }`;

/** bois : brun ou orangé assez sombre */
function estBois(c: THREE.Color) { const h = { h: 0, s: 0, l: 0 }; c.getHSL(h, THREE.SRGBColorSpace); return h.h > 0.045 && h.h < 0.12 && h.s > 0.22 && h.l < 0.62; }

/** donne de la matière aux murs, boiseries et toits d'un bâtiment posé à la hauteur y0 (à appeler après snowRoof) ; force : 1 = enduit rustique, moins = pierre lisse */
export function matiereMurs(g: THREE.Object3D, y0: number, force = 1, neige = false) {
  const faits = new Map<THREE.Material, THREE.Material>(), muB = { value: y0 }, muF = { value: force }, muN = { value: neige ? 1 : 0 }, cs = cartesSols(), det = detailTex();
  const visite = (o: any) => {
    if (o.userData?.live || /porte/i.test(o.name)) return;   // ce qui bouge garde sa matière : le grain glisserait dessus
    const m = o.material as THREE.MeshStandardMaterial;
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(m) && m.isMeshStandardMaterial && !m.transparent && !m.alphaTest && m.roughness > 0.4 && m.metalness < 0.3 && !m.emissiveMap && m.emissive.getHex() === 0) {
      let c = faits.get(m) as THREE.MeshStandardMaterial;
      if (!c) { c = m.clone(); faits.set(m, c); const avant = m.onBeforeCompile, cle = m.customProgramCacheKey(), bois = { value: !m.map && estBois(m.color) ? 1 : 0 };
        c.onBeforeCompile = (sh, r) => { avant.call(c, sh, r); Object.assign(sh.uniforms, { muB, muW: bois, muF, muN, matF: MATIERE, muG: { value: cs.brins }, muD: { value: det } });
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', '#include <begin_vertex>\nvMuP = (modelMatrix * vec4(position, 1.0)).xyz; vMuN = mat3(modelMatrix) * normal;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + VERT + ' uniform float muB; uniform float muW; uniform float muN; uniform float muF; uniform float matF; uniform sampler2D muG; uniform sampler2D muD; float muH = 0.0;')
            .replace('#include <color_fragment>', '#include <color_fragment>' + COULEUR).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + RELIEF); };
        c.customProgramCacheKey = () => 'mur|' + cle; }
      o.material = c;
    }
    for (const e of o.children) visite(e);
  };
  visite(g);
}
