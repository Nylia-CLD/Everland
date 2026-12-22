// Météo de l'île : averses douces, neige qui tombe en hiver, arc-en-ciel après la pluie. Purement décoratif : rien n'est jamais bloqué ni abîmé.
// Le temps qu'il fait dépend seulement de la date et de l'heure réelles : deux joueurs voient la même averse au même moment.
import * as THREE from 'three';
import { heightAt } from './map';

/** valeurs lues par les shaders : pluie et sol mouillé (0..1), couleur du ciel reflétée dans les flaques */
export const METEO = { pluie: { value: 0 }, mouille: { value: 0 }, neige: { value: 0 }, arc: { value: 0 }, ciel: { value: new THREE.Color(0xb9d2e6) } };
/** ronds dans l'eau quand il pleut (à ajouter aux shaders d'eau) : renvoie l'éclat du rond au point p */
export const RONDS_GLSL = `
  uniform float pluie;
  float rondsH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ronds(vec2 p, float t) { float s = 0.0; for (int k = 0; k < 2; k++) { vec2 q = p * (1.5 + 0.7 * float(k)) + float(k) * 7.3; vec2 g = floor(q); float h = rondsH(g); float u = fract(t * (0.9 + 0.3 * h) + h * 9.0); vec2 c = vec2(0.3) + 0.4 * vec2(h, fract(h * 17.3));
    float d = length(fract(q) - c); float r = u * 0.3; s += (1.0 - smoothstep(0.0, 0.035, abs(d - r))) * (1.0 - u) * step(h, 0.75); } return min(s, 1.0); }
`;

const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (n: number) => { const v = Math.sin(n * 91.345 + 12.7) * 47453.5453; return v - Math.floor(v); };
const RISQUE: Record<string, number> = { printemps: 0.3, ete: 0.18, automne: 0.36, hiver: 0.5 };
/** temps prévu à l'instant `ms` : au plus une averse par tranche de trois heures */
export function prevision(saison: string, ms = Date.now()) {
  const min = ms / 60000, bloc = Math.floor(min / 180), m = min - bloc * 180; const vide = { force: 0, mouille: 0, arc: 0 };
  if (hash(bloc) > (RISQUE[saison] ?? 0.25)) return vide;
  const deb = 8 + hash(bloc + 0.3) * 50, fin = deb + 35 + hash(bloc + 0.6) * 50, k = 0.55 + 0.45 * hash(bloc + 0.8);
  return { force: k * ss(deb, deb + 5, m) * (1 - ss(fin - 7, fin, m)), mouille: ss(deb + 1, deb + 8, m) * (1 - ss(fin + 4, fin + 24, m)), arc: ss(fin - 4, fin + 2, m) * (1 - ss(fin + 16, fin + 22, m)) };
}
const FORCE = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('meteo') : null;   // ?meteo=pluie | neige | arc | beau, pour les essais

/** gouttes, flocons et éclaboussures autour du joueur */
export class Meteo {
  group = new THREE.Group();
  private u = { t: { value: 0 }, c: { value: new THREE.Vector3() }, k: { value: 0 }, sn: { value: 0 }, jour: { value: 1 } };
  private chute: THREE.Mesh; private ecl: THREE.Mesh; private nais: THREE.BufferAttribute; private place: THREE.BufferAttribute; private n = 0;
  constructor() {
    const N = 1900, quad = [-1, 0, 1, 0, -1, 1, 1, 1], pos = new Float32Array(N * 12), cor = new Float32Array(N * 8), idx: number[] = [];
    for (let i = 0; i < N; i++) { const a = [Math.random(), Math.random(), Math.random()]; for (let q = 0; q < 4; q++) { pos.set(a, (i * 4 + q) * 3); cor.set([quad[q * 2], quad[q * 2 + 1]], (i * 4 + q) * 2); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('cor', new THREE.BufferAttribute(cor, 2)); g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u as any,
      vertexShader: `attribute vec2 cor; uniform float t, k, sn; uniform vec3 c; varying vec2 vC; varying float vA;
      void main() { vec3 B = vec3(30.0, 15.0, 30.0); float h = fract(position.x * 71.3 + position.z * 37.7); vC = cor;
        vec3 w = position * B; w.y -= t * mix(15.0 + 5.0 * h, 0.9 + 0.7 * h, sn); w.x += t * mix(1.6, 0.35, sn);
        vec3 o = c - B * vec3(0.5, 0.18, 0.5); w = o + mod(w - o, B);
        w.xz += sn * 0.45 * vec2(sin(t * 0.9 + h * 40.0), cos(t * 0.7 + h * 60.0));
        vec3 toC = cameraPosition - w; float d = length(toC); vec3 v = toC / d; vec3 fall = normalize(vec3(-0.1, 1.0, 0.0));
        vec3 side = normalize(cross(fall, v)); vec3 up = mix(fall, normalize(cross(v, side)), sn); float s = mix(0.010 + d * 0.0006, 0.034 + 0.04 * h, sn);
        vec3 p = w + side * cor.x * s + up * mix(cor.y * (0.34 + 0.2 * h), (cor.y * 2.0 - 1.0) * s, sn);
        vA = step(fract(h * 13.7), k) * smoothstep(1.2, 3.0, d) * (1.0 - smoothstep(21.0, 28.0, d));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); if (vA < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: `uniform float sn, jour; varying vec2 vC; varying float vA;
      void main() { float a = sn > 0.5 ? 1.0 - smoothstep(0.35, 1.0, length(vec2(vC.x, vC.y * 2.0 - 1.0))) : (1.0 - abs(vC.x)) * smoothstep(0.0, 0.25, vC.y) * smoothstep(1.0, 0.6, vC.y) * 0.5;
        vec3 col = sn > 0.5 ? vec3(0.96, 0.98, 1.0) : vec3(0.82, 0.92, 1.0); gl_FragColor = vec4(col * mix(0.5, 1.0, jour), a * vA * (sn > 0.5 ? 0.95 : 1.0)); }` });
    this.chute = new THREE.Mesh(g, mat); this.chute.frustumCulled = false; this.chute.renderOrder = 6; this.chute.userData.noAO = true;
    // éclaboussures : petites couronnes au sol, à la vraie hauteur du terrain
    const E = 90, ep = new Float32Array(E * 12), en = new Float32Array(E * 4).fill(-9), ec = new Float32Array(E * 8), ei: number[] = [];
    for (let i = 0; i < E; i++) { for (let q = 0; q < 4; q++) ec.set([quad[q * 2], quad[q * 2 + 1] * 2 - 1], (i * 4 + q) * 2); ei.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }
    const eg = new THREE.BufferGeometry(); this.place = new THREE.BufferAttribute(ep, 3); this.nais = new THREE.BufferAttribute(en, 1); eg.setAttribute('position', this.place); eg.setAttribute('nais', this.nais); eg.setAttribute('cor', new THREE.BufferAttribute(ec, 2)); eg.setIndex(ei);
    this.ecl = new THREE.Mesh(eg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u as any,
      vertexShader: 'attribute vec2 cor; attribute float nais; uniform float t; varying vec2 vC; varying float vU; void main() { vU = clamp((t - nais) / 0.42, 0.0, 1.0); vC = cor; vec3 p = position + vec3(cor.x, 0.0, cor.y) * (0.04 + 0.1 * vU); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'uniform float jour; varying vec2 vC; varying float vU; void main() { float d = length(vC); float a = (smoothstep(0.55, 0.8, d) * (1.0 - smoothstep(0.85, 1.0, d))) * (1.0 - vU) * 0.75; if (a < 0.01) discard; gl_FragColor = vec4(vec3(0.9, 0.96, 1.0) * mix(0.5, 1.0, jour), a); }' }));
    this.ecl.frustumCulled = false; this.ecl.renderOrder = 5; this.ecl.userData.noAO = true; this.group.add(this.chute, this.ecl); this.group.name = 'meteo';
  }
  /** à chaque image ; `dehors` faux dans les bâtiments et sur les îles de voyage enneigées ou tropicales */
  update(t: number, pos: THREE.Vector3, cam: THREE.Vector3, saison: string, jour: number, dehors: boolean) {
    const f = (window as any).__meteo ?? FORCE, p = f ? { force: f === 'pluie' || f === 'neige' ? 1 : 0, mouille: f === 'pluie' || f === 'arc' ? 1 : 0, arc: f === 'arc' ? 1 : 0 } : prevision(saison); const neige = f ? f === 'neige' : saison === 'hiver';
    METEO.pluie.value = neige ? 0 : p.force; METEO.neige.value = neige ? p.force : 0; METEO.mouille.value = neige ? 0 : p.mouille; METEO.arc.value = neige ? 0 : p.arc * jour;
    (window as any).__pluie = METEO.pluie.value; (window as any).__neige = METEO.neige.value;
    this.group.visible = dehors && p.force > 0.01; if (!this.group.visible) return;
    this.u.t.value = t; this.u.c.value.copy(pos).lerp(cam, 0.45); this.u.c.value.y = pos.y + 1.5; this.u.k.value = p.force; this.u.sn.value = neige ? 1 : 0; this.u.jour.value = jour;
    this.ecl.visible = !neige; if (neige) return;
    const E = this.nais.count / 4; for (let q = 0; q < 4; q++) { const i = this.n; if (t - this.nais.getX(i * 4) < 0.42 && t >= this.nais.getX(i * 4)) break; if (Math.random() > p.force) continue;
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 9, x = pos.x + Math.cos(a) * r, z = pos.z - 1.5 + Math.sin(a) * r, y = Math.max(-0.17, heightAt(x, z)) + 0.03;
      for (let c = 0; c < 4; c++) { this.place.setXYZ(i * 4 + c, x, y, z); this.nais.setX(i * 4 + c, t); } this.n = (this.n + 1) % E; }
    this.place.needsUpdate = this.nais.needsUpdate = true;
  }
}
