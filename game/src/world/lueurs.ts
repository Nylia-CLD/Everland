// Lumières chaudes de la nuit : lampadaires, lanternes et fenêtres éclairent vraiment le sol, les murs, les arbres et les personnages.
// Au lieu d'une vraie lumière par lampe (chère, limitée à 8), toutes les lampes de l'île sont écrites dans UNE carte vue du dessus
// (vers où est la lampe, sa hauteur, sa force). Chaque matériau la lit une seule fois : même coût pour 1 ou 200 lampes.
// À importer avant la création des matériaux (voir main.ts).
import * as THREE from 'three';

/** p : ampoule ; r : portée (m) ; k : force ; halo : taille de la lueur autour de l'ampoule (0 = aucune) */
export interface Lueur { x: number; y: number; z: number; r: number; k: number; halo: number }

const PAS = 0.25;
const U = { champ: { value: null as THREE.DataTexture | null }, champO: { value: new THREE.Vector2() }, champS: { value: new THREE.Vector2(1, 1) }, champK: { value: 0 } };

const C = THREE.ShaderChunk;
C.lights_pars_begin = `uniform sampler2D champ; uniform vec2 champO, champS; uniform float champK;\n` + C.lights_pars_begin;
C.lights_fragment_end = C.lights_fragment_end + `
if ( champK > 0.001 ) {
  vec3 lwP = cameraPosition - ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz;
  vec4 lc = texture2D( champ, ( lwP.xz - champO ) / champS );
  if ( lc.a > 0.002 ) {
    vec3 ld = vec3( lc.r, lc.b - lwP.y, lc.g ); float lr = length( ld ) + 0.001;
    vec3 lN = ( vec4( normal, 0.0 ) * viewMatrix ).xyz;
    float lf = lc.a / ( 1.0 + 0.22 * lr * lr ) * mix( 0.42, 1.0, smoothstep( -0.12, 0.75, dot( lN, ld / lr ) ) );   // 0.42 : le sol éclairé renvoie un peu de lumière, un personnage vu de dos sous une lampe n'est plus tout bleu
    float lum = dot( material.diffuseColor, vec3( 0.333 ) ), lq = lf * champK; lq *= smoothstep( 0.02, 0.5, lq );   // bord de flaque lisible, pas un voile qui s'étale
    float lk = lq / ( 1.0 + ( 0.5 + 1.1 * lum ) * lq );   // la neige et les murs clairs ne saturent pas
    reflectedLight.directDiffuse *= 1.0 - vec3( 0.1, 0.3, 0.75 ) * min( 1.0, lk ); reflectedLight.indirectDiffuse *= 1.0 - vec3( 0.1, 0.3, 0.75 ) * min( 1.0, lk );   // le bleu de la lune s'efface sous la lampe : doré, pas rose
    reflectedLight.directDiffuse += vec3( 1.0, 0.56, 0.17 ) * lk * mix( material.diffuseColor, vec3( lum * 1.35 ), 0.45 );   // un peu de la couleur de la lampe, même sur l'herbe verte
  }
}
`;

// tous les matériaux éclairés reçoivent les mêmes uniformes, y compris ceux qui ont déjà leur propre onBeforeCompile
const PERSO = new WeakMap<THREE.Material, any>(), HABILLE = new WeakMap<THREE.Material, any>(), rien = () => {};
for (const cls of [THREE.MeshStandardMaterial, THREE.MeshLambertMaterial, THREE.MeshPhongMaterial]) Object.defineProperty(cls.prototype, 'onBeforeCompile', {
  configurable: true,
  get(this: THREE.Material) {
    let f = HABILLE.get(this); if (f) return f; const perso = PERSO.get(this) ?? rien;
    f = function (this: any, s: any, r: any) { Object.assign(s.uniforms, U); perso.call(this, s, r); };
    f.toString = () => perso.toString();   // three.js s'en sert pour savoir si deux matériaux partagent le même programme
    HABILLE.set(this, f); return f;
  },
  set(this: THREE.Material, v: any) { PERSO.set(this, v); HABILLE.delete(this); },
});

export class Lueurs {
  group = new THREE.Group();
  private halos: THREE.Mesh | null = null; private cle = '';
  private mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: { value: 0 } },
    vertexShader: `attribute vec4 d; attribute vec2 cor; uniform float t; varying vec2 vC; varying float vF; void main() { vC = cor; vF = 0.94 + 0.06 * sin(t * 2.3 + d.x * 5.0 + d.z * 3.0); vec4 p = viewMatrix * vec4(d.xyz, 1.0); p.xyz *= 1.0 - 0.3 / max(0.5, length(p.xyz)); p.xy += cor * d.w; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float k; varying vec2 vC; varying float vF; void main() { float r = length(vC); float a = pow(max(0.0, 1.0 - r), 2.0) * 0.75 * vF * k; if (a < 0.003) discard; gl_FragColor = vec4(vec3(1.0, 0.62, 0.26) * a, 1.0); }` });
  constructor() { this.group.name = 'lueurs'; }

  /** à appeler à chaque image : `nuit` 0 à 1 ; la carte n'est refaite que si une lampe change */
  update(t: number, nuit: number, liste: () => Lueur[], cle: string, ox: number, oz: number, w: number, h: number) {
    U.champK.value = 2.1 * nuit; this.mat.uniforms.k.value = nuit; this.mat.uniforms.t.value = t; this.group.visible = nuit > 0.01;
    if (nuit > 0.01 && cle !== this.cle) { this.cle = cle; this.refaire(liste(), ox, oz, w, h); }
  }
  /** pas de lueur de l'île dans les bâtiments */
  eteindre() { U.champK.value = 0; this.group.visible = false; }

  private refaire(L: Lueur[], ox: number, oz: number, w: number, h: number) {
    const NX = Math.ceil(w / PAS), NY = Math.ceil(h / PAS), A = new Float32Array(NX * NY * 4), F = new Float32Array(NX * NY);
    for (const l of L) { const i0 = Math.max(0, Math.floor((l.x - l.r - ox) / PAS)), i1 = Math.min(NX - 1, Math.ceil((l.x + l.r - ox) / PAS)), j0 = Math.max(0, Math.floor((l.z - l.r - oz) / PAS)), j1 = Math.min(NY - 1, Math.ceil((l.z + l.r - oz) / PAS));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = l.x - (ox + (i + 0.5) * PAS), dz = l.z - (oz + (j + 0.5) * PAS), q = 1 - Math.hypot(dx, dz) / l.r; if (q <= 0) continue; const a = l.k * q * q * (3 - 2 * q), p = a * a + 1e-5, n = j * NX + i, k = n * 4; A[k] += dx * p; A[k + 1] += dz * p; A[k + 2] += l.y * p; A[k + 3] = Math.max(A[k + 3], a) + 0.35 * Math.min(A[k + 3], a); F[n] += p; } }
    const T = new Uint16Array(A.length), H = THREE.DataUtils.toHalfFloat; for (let n = 0; n < F.length; n++) { if (!F[n]) continue; const k = n * 4; for (let c = 0; c < 3; c++) T[k + c] = H(A[k + c] / F[n]); T[k + 3] = H(A[k + 3]); }
    U.champ.value?.dispose(); const tex = new THREE.DataTexture(T, NX, NY, THREE.RGBAFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
    U.champ.value = tex; U.champO.value.set(ox, oz); U.champS.value.set(NX * PAS, NY * PAS);
    if (this.halos) { this.halos.geometry.dispose(); this.group.remove(this.halos); this.halos = null; }
    const B = L.filter((l) => l.halo > 0); if (!B.length) return;
    const P = new Float32Array(B.length * 12), D = new Float32Array(B.length * 16), K = new Float32Array(B.length * 8), I: number[] = [];
    B.forEach((l, n) => { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], q) => { const v = n * 4 + q; P.set([l.x, l.y, l.z], v * 3); D.set([l.x, l.y, l.z, l.halo], v * 4); K.set([a, b], v * 2); }); I.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('d', new THREE.BufferAttribute(D, 4)); g.setAttribute('cor', new THREE.BufferAttribute(K, 2)); g.setIndex(I);
    this.halos = new THREE.Mesh(g, this.mat); this.halos.frustumCulled = false; this.halos.renderOrder = 5; this.halos.userData.noAO = true; this.halos.raycast = () => {}; this.group.add(this.halos);
  }
}
