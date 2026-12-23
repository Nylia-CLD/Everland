// Petits détails vivants (22/12) : fumée des cheminées, mouettes au loin, feuilles / pétales / graines portés par la brise. Rien ne gêne le jeu.
import * as THREE from 'three';
import { METEO } from './meteo';

const quadGeo = (n: number, fill: (i: number) => number[]) => {
  const a = new Float32Array(n * 16), c = new Float32Array(n * 8), p = new Float32Array(n * 12), idx: number[] = [], Q = [-1, -1, 1, -1, -1, 1, 1, 1];
  for (let i = 0; i < n; i++) { const f = fill(i); for (let q = 0; q < 4; q++) { a.set(f, (i * 4 + q) * 4); c.set([Q[q * 2], Q[q * 2 + 1]], (i * 4 + q) * 2); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('d', new THREE.BufferAttribute(a, 4)); g.setAttribute('cor', new THREE.BufferAttribute(c, 2)); g.setIndex(idx); return g;
};
/** lumière du jour partagée (0 nuit, 1 jour) */
const JOUR = { value: 1 };
const TOP = new WeakMap<THREE.Object3D, THREE.Vector3>();
/** sommet de la cheminée : le point le plus haut du bâtiment (en repère du bâtiment) */
function sommet(g: THREE.Object3D) {
  let r = TOP.get(g); if (r) return r; g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), m = new THREE.Matrix4(), v = new THREE.Vector3(); let top = -9; const pts: THREE.Vector3[] = [];
  g.traverse((o: any) => { const p = o.isMesh && o.geometry?.attributes?.position; if (!p) return; m.multiplyMatrices(inv, o.matrixWorld); for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k).applyMatrix4(m); if (v.y > top - 0.06) { if (v.y > top) top = v.y; pts.push(v.clone()); } } });
  const b = new THREE.Box3(); for (const p of pts) if (p.y > top - 0.06) b.expandByPoint(p); r = b.getCenter(new THREE.Vector3()); r.y = top; TOP.set(g, r); return r;
}
/** mouette : corps fuselé et deux ailes pliées ; `aile` (0 au corps, 1 au bout) sert au battement */
function mouettes(n: number) {
  const pos: number[] = [], col: number[] = [], ai: number[] = [], id: number[] = []; const W = [0.97, 0.98, 1], G = [0.62, 0.68, 0.76], N = [0.2, 0.22, 0.27], O = [0.95, 0.62, 0.2];
  const T = (k: number, a: number[], b: number[], c: number[], q: number[], e = [0, 0, 0]) => { pos.push(...a, ...b, ...c); for (let z = 0; z < 3; z++) { col.push(...q); ai.push(e[z]); id.push(k); } };
  for (let k = 0; k < n; k++) { const R = 8; for (let s = 0; s < R; s++) { const a = (s / R) * 6.283, b = ((s + 1) / R) * 6.283, p = (x: number, r: number, z: number) => [Math.cos(x) * r, Math.sin(x) * r * 0.9, z]; const prof = [[0, 0.62], [0.09, 0.42], [0.14, 0.1], [0.1, -0.3], [0.02, -0.62]]; for (let q = 0; q < 4; q++) { const [r0, z0] = prof[q], [r1, z1] = prof[q + 1]; T(k, p(a, r0, z0), p(a, r1, z1), p(b, r1, z1), W); T(k, p(a, r0, z0), p(b, r1, z1), p(b, r0, z0), W); } }
    T(k, [-0.03, 0, 0.6], [0.03, 0, 0.6], [0, -0.02, 0.76], O); T(k, [0, 0, -0.45], [-0.13, 0.01, -0.82], [0.13, 0.01, -0.82], W);
    for (const s of [-1, 1]) { const A = [s * 0.08, 0.05, 0.26], B = [s * 0.08, 0.05, -0.16], C = [s * 0.75, 0.1, 0.36], D = [s * 0.7, 0.1, 0.02], E = [s * 1.45, 0.06, -0.12]; T(k, A, B, C, G, [0, 0, 0.5]); T(k, B, D, C, G, [0, 0.5, 0.5]); T(k, C, D, E, G, [0.5, 0.5, 1]); T(k, [s * 1.2, 0.075, 0.06], [s * 1.17, 0.075, -0.06], [s * 1.47, 0.06, -0.13], N, [0.82, 0.82, 1]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aile', new THREE.Float32BufferAttribute(ai, 1)); g.setAttribute('num', new THREE.Float32BufferAttribute(id, 1)); return g;
}
const FEUILLES: Record<string, number[]> = { printemps: [0xffc4d8, 0xffe1ea, 0xf7a9c4], ete: [0xffffff, 0xfdf6dc, 0xf2f7e4], automne: [0xe08a34, 0xc9512e, 0xe6b23c], hiver: [0xffffff, 0xf2f7ff, 0xffffff] };

export class DetailsVivants {
  group = new THREE.Group();
  private u = { t: { value: 0 }, c: { value: new THREE.Vector3() }, jour: JOUR, k: { value: 1 }, cA: { value: new THREE.Color() }, cB: { value: new THREE.Color() }, cC: { value: new THREE.Color() }, graine: { value: 0 } };
  private fumee: THREE.Mesh | null = null; private cle = ''; private oiseaux: THREE.Mesh; private feuilles: THREE.Mesh; private centre = new THREE.Vector3(NaN, 0, 0); private vu = 0;
  constructor() {
    this.group.name = 'vie';
    this.oiseaux = new THREE.Mesh(mouettes(6), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.u as any,
      vertexShader: `attribute vec3 color; attribute float aile, num; uniform float t; uniform vec3 c; varying vec3 vC; varying float vL;
      void main() { float s = num * 2.399; float R = 15.0 + 4.0 * num; float w = (0.10 + 0.012 * num) * (mod(num, 2.0) < 0.5 ? 1.0 : -1.0); float a = s + t * w; vec3 o = c + vec3(cos(a) * R, 10.5 + 1.1 * num + sin(t * 0.23 + s) * 1.2, -20.0 + sin(a) * R * 0.6);
        vec3 dir = normalize(vec3(-sin(a) * R, 0.0, cos(a) * R * 0.6) * sign(w)); vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), dir));
        float plane = smoothstep(-0.15, 0.35, sin(t * 0.37 + s * 3.0)); float bat = sin(t * 7.5 + s) * plane; vec3 p = position; p.y += aile * (0.10 + 0.55 * bat) + aile * aile * (0.12 - 0.35 * bat); p.x *= 1.0 - 0.18 * aile * abs(bat);
        float roll = 0.28 * sign(w); vec3 up = vec3(0.0, 1.0, 0.0); vec3 S2 = side * cos(roll) + up * sin(roll), U2 = up * cos(roll) - side * sin(roll);
        vec3 wp = o + (S2 * p.x + U2 * p.y + dir * p.z) * 0.95; vL = 0.82 + 0.18 * clamp(p.y * 2.0 + 0.5, 0.0, 1.0); vC = color; gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0); }`,
      fragmentShader: 'uniform float jour; varying vec3 vC; varying float vL; void main() { gl_FragColor = vec4(vC * vL * mix(vec3(0.3, 0.36, 0.55), vec3(1.0), jour), 1.0); }' }));
    this.feuilles = new THREE.Mesh(quadGeo(46, () => [Math.random(), Math.random(), Math.random(), Math.random()]), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: this.u as any,
      vertexShader: `attribute vec4 d; attribute vec2 cor; uniform float t, k; uniform vec3 c; varying vec2 vC; varying float vH, vA, vL;
      void main() { vec3 B = vec3(22.0, 6.5, 22.0); vec3 w = d.xyz * B; w.x += t * (0.55 + 0.35 * d.w); w.y -= t * (0.22 + 0.16 * d.w); vec3 o = c - vec3(11.0, 0.2, 13.0); vec3 q = mod(w - o, B); w = o + q; w.x += 0.4 * sin(t * 0.9 + d.w * 40.0); w.z += 0.5 * sin(t * 0.7 + d.w * 60.0);
        float a = t * (1.2 + d.w) + d.w * 30.0, b = t * 1.7 + d.x * 20.0; vec3 X = vec3(cos(a), 0.35 * sin(b), sin(a)), Y = vec3(-sin(a) * cos(b), sin(b), cos(a) * cos(b)); vec3 p = w + (X * cor.x * 0.6 + Y * cor.y) * (0.05 + 0.03 * d.w);
        vC = cor; vH = d.w; vL = 0.8 + 0.2 * abs(sin(b)); vA = step(d.x, k) * smoothstep(0.0, 1.2, q.y) * smoothstep(6.5, 5.3, q.y) * smoothstep(1.5, 3.0, length(cameraPosition - w)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float jour, graine; uniform vec3 cA, cB, cC; varying vec2 vC; varying float vH, vA, vL;
      void main() { float w = (1.0 - vC.y * vC.y) * (0.75 + 0.25 * vC.y); float a = graine > 0.5 ? (1.0 - smoothstep(0.2, 0.9, length(vC))) * 0.7 : 1.0 - smoothstep(w - 0.12, w, abs(vC.x)); if (a * vA < 0.02) discard;
        vec3 q = vH < 0.4 ? cA : vH < 0.75 ? cB : cC; if (graine < 0.5) q *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.12, abs(vC.x))); gl_FragColor = vec4(q * vL * mix(vec3(0.3, 0.36, 0.55), vec3(1.0), jour), a * vA); }` }));
    for (const m of [this.oiseaux, this.feuilles]) { m.frustumCulled = false; m.userData.noAO = true; m.raycast = () => {}; this.group.add(m); } this.feuilles.renderOrder = 5;
  }
  /** une seule nappe de fumée pour toutes les cheminées ; refaite quand un bâtiment change */
  private cheminees(blds: any[]) {
    const L = blds.filter((b) => b.kind === 'house' || (b.kind === 'camping' && sommet(b.group).y > 4)); const cle = L.map((b) => b.group.uuid).join(); if (cle === this.cle) return; this.cle = cle;
    if (this.fumee) { this.group.remove(this.fumee); this.fumee.geometry.dispose(); (this.fumee.material as THREE.Material).dispose(); this.fumee = null; } if (!L.length) return;
    const N = 16, P = L.map((b) => sommet(b.group).clone().applyMatrix4(b.group.matrixWorld));
    this.fumee = new THREE.Mesh(quadGeo(P.length * N, (i) => { const p = P[Math.floor(i / N)]; return [p.x, p.y, p.z, (i % N) / N + Math.floor(i / N) * 7]; }), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u as any,
      vertexShader: `attribute vec4 d; attribute vec2 cor; uniform float t; varying vec2 vC; varying float vU, vS, vP;   // vP : la fumée s'efface près de la caméra (elle mettait un voile blanc sur l'écran)
      void main() { float id = floor(d.w), ph = fract(d.w); float u = fract(t * 0.13 + ph + id * 0.173); vU = u; vS = ph * 20.0 + id; vC = cor; vec3 w = d.xyz + vec3(u * u * 1.5 + 0.12 * sin(t * 0.8 + u * 7.0 + id) * u, u * 2.1 + 0.02, 0.1 * sin(u * 9.0 + id) * u);
        vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); w += (r * cor.x + up * cor.y) * (0.12 + 0.38 * u); vP = smoothstep(3.5, 8.0, distance(w, cameraPosition)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: `uniform float jour; varying vec2 vC; varying float vU, vS, vP; void main() { float an = atan(vC.y, vC.x); float r = length(vC) * (1.0 + 0.1 * sin(an * 3.0 + vS) + 0.07 * sin(an * 5.0 - vS * 2.0)); float a = (1.0 - smoothstep(0.55, 0.95, r)) * smoothstep(0.0, 0.08, vU) * pow(1.0 - vU, 1.3) * 0.42 * vP; if (a < 0.01) discard;
        vec3 q = mix(vec3(0.78, 0.81, 0.88), vec3(1.0), smoothstep(-0.7, 0.5, vC.y + vC.x * 0.3)); gl_FragColor = vec4(q * mix(vec3(0.27, 0.31, 0.46), vec3(1.0), jour), a); }` }));
    this.fumee.frustumCulled = false; this.fumee.renderOrder = 4; this.fumee.userData.noAO = true; this.fumee.raycast = () => {}; this.group.add(this.fumee);
  }
  update(t: number, pos: THREE.Vector3, saison: string, jour: number, dehors: boolean, blds: any[]) {
    this.group.visible = dehors; if (!dehors) return; const u = this.u, C = FEUILLES[saison] ?? FEUILLES.ete;
    if (Math.abs(t - this.vu) > 1) { this.vu = t; this.cheminees(blds); }
    if (!(this.centre.distanceTo(pos) < 60)) this.centre.copy(pos); this.centre.lerp(pos, 0.004);   // les mouettes suivent de très loin, sans à-coup
    u.t.value = t; u.jour.value = Math.max(0, Math.min(1, jour)); u.c.value.copy(this.centre); const mauvais = Math.max(METEO.pluie.value, METEO.neige.value);
    this.oiseaux.visible = jour > 0.25 && mauvais < 0.35; this.feuilles.visible = mauvais < 0.5 && saison !== 'hiver';
    this.feuilles.onBeforeRender = () => { u.c.value.copy(pos); (this.feuilles.material as THREE.ShaderMaterial).uniformsNeedUpdate = true; }; this.oiseaux.onBeforeRender = () => { u.c.value.copy(this.centre); (this.oiseaux.material as THREE.ShaderMaterial).uniformsNeedUpdate = true; };
    u.k.value = saison === 'ete' ? 0.5 : 1; u.graine.value = saison === 'ete' ? 1 : 0; u.cA.value.set(C[0]); u.cB.value.set(C[1]); u.cC.value.set(C[2]);
  }
}

/** pied d'une cascade : brume qui monte et mousse qui s'étale en ronds sur l'eau (repère : milieu de la chute, +z vers l'aval) */
export function ecume(largeur: number, chute: number, temps: { value: number }) {
  const g = new THREE.Group(); g.name = 'ecume'; const n = Math.round(9 + largeur * 5), jour = JOUR;
  const br = new THREE.Mesh(quadGeo(n, (i) => [((i + 0.5) / n - 0.5) * largeur, 0, 0.34 + 0.22 * Math.random(), Math.random()]), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: temps, jour, h: { value: Math.min(1, 0.45 + chute * 0.25) } } as any,
    vertexShader: `attribute vec4 d; attribute vec2 cor; uniform float t, h; varying vec2 vC; varying float vU, vS;
    void main() { float u = fract(t * (0.42 + 0.2 * d.w) + d.w * 7.0); vU = u; vS = d.w * 30.0; vC = cor; vec4 w = modelMatrix * vec4(d.xyz + vec3(0.12 * sin(d.w * 40.0) * u, 0.02 + 0.42 * h * u, 0.38 * u), 1.0);
      vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); w.xyz += (r * cor.x + up * cor.y) * (0.13 + 0.2 * u) * (0.8 + 0.4 * d.w); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float jour; varying vec2 vC; varying float vU, vS; void main() { float an = atan(vC.y, vC.x); float r = length(vC) * (1.0 + 0.12 * sin(an * 3.0 + vS) + 0.08 * sin(an * 5.0 - vS)); float a = (1.0 - smoothstep(0.35, 0.95, r)) * smoothstep(0.0, 0.12, vU) * (1.0 - vU) * 0.75; if (a < 0.01) discard;
      gl_FragColor = vec4(mix(vec3(0.84, 0.94, 0.98), vec3(1.0), smoothstep(-0.6, 0.4, vC.y)) * mix(vec3(0.36, 0.44, 0.62), vec3(1.0), jour), a); }` }));
  const W = largeur * 1.25, L = 1.5, pg = new THREE.PlaneGeometry(W, L); pg.rotateX(-Math.PI / 2); pg.translate(0, 0.03, 0.32 + L / 2 - 0.25);
  const nap = new THREE.Mesh(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { t: temps, jour, W: { value: W } } as any,
    vertexShader: 'varying vec2 vU; void main() { vU = vec2(uv.x - 0.5, 1.0 - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t, jour, W; varying vec2 vU; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { vec2 p = vec2(vU.x * W, vU.y * 1.5); float bo = n(vec2(p.x * 3.0, p.y * 2.6 - t * 1.1)) * 0.6 + n(vec2(p.x * 6.5 + 3.0, p.y * 5.5 - t * 1.7)) * 0.4; float loin = p.y / 1.5 + 0.5 * pow(abs(vU.x) * 2.0, 3.0); float a = smoothstep(loin - 0.12, loin + 0.1, bo * 0.95 + 0.12) * (1.0 - smoothstep(0.6, 1.0, loin));
      gl_FragColor = vec4(vec3(0.97, 1.0, 1.0) * mix(vec3(0.36, 0.44, 0.62), vec3(1.0), jour), a * 0.85); }` }));
  br.renderOrder = 4; nap.renderOrder = 3; for (const m of [br, nap]) { m.frustumCulled = false; m.userData.noAO = true; m.raycast = () => {}; g.add(m); } return g;
}
