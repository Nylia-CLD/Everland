// Vent de l'île : une seule brise partagée par les feuillages, les fleurs et les herbes, calculée par la carte graphique.
// Les formes des modèles ne changent pas : le pied reste fixe, seul le haut se balance de quelques centimètres.
import * as THREE from 'three';

/** horloge du vent (secondes) et force de la brise (1 = normale) */
export const WIND = { t: { value: 0 }, force: { value: 1 } };

/** force de la brise à l'instant, 0 à 1, près du joueur (lue par le son : window.__vent) */
export const ICI = { x: 0, z: 0 };
export const brise = (t: number) => Math.max(0, Math.min(1, WIND.force.value * (0.55 + 0.45 * Math.sin(ICI.x * 0.22 + ICI.z * 0.13 - t * 1.1) * Math.sin(ICI.z * 0.09 - t * 0.37)) * 0.8));

const PARS = '\nattribute float wh; uniform float windT; uniform float windF;';
const MOVE = `
  #ifdef USE_INSTANCING
  vec4 windP = modelMatrix * instanceMatrix * vec4(transformed, 1.0); // arbres dessinés en série (jardin des intérieurs)
  #else
  vec4 windP = modelMatrix * vec4(transformed, 1.0);
  #endif
  if (wh > 0.0) {
    // rafales : de longues vagues qui traversent l'île d'ouest en est ; frémissement : petit mouvement propre à chaque feuille
    float gust = 0.55 + 0.45 * sin(windP.x * 0.22 + windP.z * 0.13 - windT * 1.1) * sin(windP.z * 0.09 - windT * 0.37);
    float sway = sin(windT * 1.7 - windP.x * 0.35 - windP.z * 0.2) * 0.6 + 0.4;
    float flut = sin(windT * 5.3 + windP.x * 5.1 + windP.y * 4.3 + windP.z * 6.7);
    windP.xz += wh * windF * gust * (vec2(0.9, 0.35) * sway + vec2(0.22, -0.28) * flut);
    windP.y += wh * windF * gust * flut * 0.12;
  }
  vec4 mvPosition = viewMatrix * windP;
  gl_Position = projectionMatrix * mvPosition;`;

function patch(m: THREE.Material) {
  if (m.userData.wind) return; m.userData.wind = true;
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r); sh.uniforms.windT = WIND.t; sh.uniforms.windF = WIND.force;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + PARS).replace('#include <project_vertex>', MOVE);
  };
  const key = m.customProgramCacheKey.bind(m)(); m.customProgramCacheKey = () => 'vent|' + key; m.needsUpdate = true;
}

const v = new THREE.Vector3(), done = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** fait bouger au vent les pièces de `root` retenues par `pick` ; amplitude `amp` (m) atteinte à la hauteur `top` (m) */
export function windy(root: THREE.Object3D, amp: number, top: number, pick: (name: string) => boolean = () => true) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m4 = new THREE.Matrix4();
  root.traverse((o: any) => {
    if (!o.isMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.material.isMeshStandardMaterial) return;
    let nm = o.name; for (let p = o.parent; p && p !== root; p = p.parent) nm += ' ' + p.name; if (!pick(nm)) return;
    let g = done.get(o.geometry);
    if (!g) {
      const src = o.geometry as THREE.BufferGeometry, pos = src.attributes.position, h = new Float32Array(pos.count); m4.multiplyMatrices(inv, o.matrixWorld);
      for (let k = 0; k < pos.count; k++) { v.fromBufferAttribute(pos, k).applyMatrix4(m4); const u = Math.max(0, Math.min(1.3, v.y / top)); h[k] = amp * u * u; }
      g = new THREE.BufferGeometry(); g.index = src.index; for (const a of Object.keys(src.attributes)) g.setAttribute(a, src.attributes[a]); g.setAttribute('wh', new THREE.BufferAttribute(h, 1));
      g.boundingBox = src.boundingBox; g.boundingSphere = src.boundingSphere; g.userData = src.userData; done.set(src, g); done.set(g, g);
    }
    o.geometry = g; patch(o.material);
  });
  return root;
}
