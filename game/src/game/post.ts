// Rendu « cosy » : occlusion ambiante douce (GTAO), léger bloom sur les lumières, étalonnage chaud
// (saturation, contraste doux, vignette) et ciel en dégradé avec nuages.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const Grade = {
  uniforms: { tDiffuse: { value: null }, sat: { value: 1.14 }, warm: { value: 0.035 }, vig: { value: 0.32 }, night: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float sat,warm,vig,night;varying vec2 vUv;
  void main(){vec4 c=texture2D(tDiffuse,vUv);float l=dot(c.rgb,vec3(.299,.587,.114));
  c.rgb=mix(vec3(l),c.rgb,sat);c.rgb+=vec3(warm,warm*.45,-warm*.4)*(1.-l);
  c.rgb=mix(c.rgb,smoothstep(0.,1.,c.rgb),.18);
  c.rgb=mix(c.rgb,mix(vec3(l),c.rgb,.55)*vec3(.82,.9,1.18)+vec3(.0,.01,.035),night*.75);
  vec2 q=vUv-.5;c.rgb*=1.-dot(q,q)*vig;gl_FragColor=c;}`,
};

export class Post {
  composer: EffectComposer; ao: GTAOPass | null = null; bloom: UnrealBloomPass;
  constructor(private r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, ao: boolean) {
    const s = r.getSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(s.x, s.y, { type: ao ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: ao ? 4 : 2 });   // moins coûteux hors qualité haute
    this.composer = new EffectComposer(r, rt);
    this.composer.addPass(new RenderPass(scene, cam));
    if (ao) { this.ao = new GTAOPass(scene, cam, s.x, s.y); this.ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: 12 }); (this.ao as any).blendIntensity = 0.8; this.composer.addPass(this.ao);
      // l'eau (transparente) ne doit pas produire d'occlusion : sinon une bande sombre apparaît le long des plages
      const ov = (this.ao as any).overrideVisibility.bind(this.ao); (this.ao as any).overrideVisibility = () => { ov(); scene.traverse((o: any) => { if (o.userData?.noAO || o.isSprite || (o.material && !Array.isArray(o.material) && o.material.transparent && o.material.depthWrite === false)) o.visible = false; }); }; }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(s.x / 2, s.y / 2), 0.22, 0.5, 0.9); this.bloom.enabled = ao; this.composer.addPass(this.bloom);   // le halo lumineux coûte cher : seulement en qualité haute (sinon saccades sur les petites cartes graphiques)
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(Grade); this.composer.addPass(this.grade);
  }
  grade: ShaderPass;
  setSize(w: number, h: number) { this.composer.setPixelRatio(this.r.getPixelRatio()); this.composer.setSize(w, h); }
  render() { this.composer.render(); }
}

/** dôme de ciel : dégradé horizon → zénith, voile de nuages qui défile */
export function skyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x6ec3ee) }, hor: { value: new THREE.Color(0xd8f1fb) }, t: { value: 0 }, night: { value: 0 } },
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 top,hor;uniform float t,night;varying vec3 vP;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p*=2.;a*=.5;}return s;}
    void main(){float y=max(vP.y,0.);vec3 c=mix(hor,top,pow(y,.6));
    vec2 uv=vP.xz/(vP.y+.25)*1.6+vec2(t*.004,t*.002);float cl=smoothstep(.5,.8,fb(uv));
    c=mix(c,mix(vec3(1.),vec3(.55,.6,.75),night),cl*.75*smoothstep(0.,.25,y));
    vec2 sp=floor(vP.xz/(vP.y+.35)*260.);float st=step(.9975,h(sp))*night*smoothstep(.1,.4,y)*(1.-cl);
    c+=vec3(1.,.97,.9)*st*(.6+.4*sin(t*2.+h(sp)*40.));
    gl_FragColor=vec4(c,1.);}`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), mat); m.renderOrder = -10; m.frustumCulled = false;
  return m;
}
