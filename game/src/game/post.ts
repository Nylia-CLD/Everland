// Rendu « cosy » : occlusion ambiante douce (GTAO), léger bloom sur les lumières, étalonnage chaud
// (saturation, contraste doux, vignette) et ciel en dégradé avec nuages.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

/** Rendu des couleurs « neutre » (Khronos PBR Neutral) : garde les teintes franches et lumineuses de la palette,
 *  là où ACES grisait le ciel et noircissait les toits et les feuillages. */
const NEUTRAL = `vec3 neutralTM(vec3 c){float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));
  const float s=.76;if(p<s)return c;float d=1.-s;float n=1.-d*d/(p+d-s);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}`;
// ombres portées : 16 lectures voisines pondérées selon la position exacte dans la case de la carte d'ombre. Les 17 lectures d'origine étaient
// comparées sans adoucir entre deux cases, ce qui dessinait des marches et des hachures sur les murs clairs.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(/#if defined\( SHADOWMAP_TYPE_PCF \)[\s\S]*?#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)/, `#if defined( SHADOWMAP_TYPE_PCF )
			vec2 shP = shadowCoord.xy * shadowMapSize - 0.5, shF = fract( shP ), shB = ( floor( shP ) + 0.5 ) / shadowMapSize, shT = 1.0 / shadowMapSize;
			vec4 shX = vec4( 1.0 - shF.x, 1.0, 1.0, shF.x ), shY = vec4( 1.0 - shF.y, 1.0, 1.0, shF.y ); shadow = 0.0;
			for ( int j = 0; j < 4; j ++ ) {
				float shR = float( j ) - 1.0;
				shadow += shY[ j ] * dot( shX, vec4(
					texture2DCompare( shadowMap, shB + shT * vec2( -1.0, shR ), shadowCoord.z ), texture2DCompare( shadowMap, shB + shT * vec2( 0.0, shR ), shadowCoord.z ),
					texture2DCompare( shadowMap, shB + shT * vec2( 1.0, shR ), shadowCoord.z ), texture2DCompare( shadowMap, shB + shT * vec2( 2.0, shR ), shadowCoord.z ) ) );
			}
			shadow /= 9.0;
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )`);
// lumière rasante : une paroi presque parallèle au soleil passe en douceur à l'ombre (sinon l'ombre portée y dessine des hachures)
THREE.ShaderChunk.lights_physical_pars_fragment = THREE.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\n\tvec3 irradiance', 'float dotNL = dot( geometryNormal, directLight.direction ); dotNL = saturate( dotNL ) * smoothstep( 0.04, 0.24, dotNL );\n\n\tvec3 irradiance');
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', NEUTRAL + ' vec3 CustomToneMapping( vec3 color ) { return neutralTM( color * toneMappingExposure ); }');
export const TONE = THREE.CustomToneMapping;

/** dernière passe : tons, conversion écran et étalonnage en une seule fois (une passe plein écran de moins qu'avant) */
const Grade = {
  uniforms: { tDiffuse: { value: null }, expo: { value: 1 }, sat: { value: 1.0 }, warm: { value: 0.012 }, vig: { value: 0.16 }, night: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float sat,warm,vig,night,expo;varying vec2 vUv;
  ${NEUTRAL.replace('neutralTM', 'gradeTM')}
  void main(){vec4 c=texture2D(tDiffuse,vUv);c.rgb=gradeTM(max(c.rgb,0.)*expo);
  c.rgb=mix(c.rgb*12.92,1.055*pow(max(c.rgb,1e-5),vec3(.41666))-.055,step(.0031308,c.rgb));
  float l=dot(c.rgb,vec3(.299,.587,.114));
  c.rgb=mix(vec3(l),c.rgb,sat);c.rgb+=vec3(warm,warm*.45,-warm*.4)*(1.-l);
  c.rgb=mix(c.rgb,smoothstep(0.,1.,c.rgb),.16);
  c.rgb=mix(c.rgb,mix(vec3(l),c.rgb,.62)*vec3(.84,.92,1.2)+vec3(.0,.012,.04),night*.75);
  vec2 q=vUv-.5;c.rgb*=1.-dot(q,q)*vig;
  c.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c.rgb,1.);}`,   // léger tramage : pas de bandes dans le ciel
};

export class Post {
  composer: EffectComposer; ao: GTAOPass | null = null; bloom: UnrealBloomPass;
  constructor(private r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, ao: boolean) {
    const s = r.getSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: ao ? 4 : 2 });   // demi-flottant partout : les hautes lumières ne sont plus écrasées
    this.composer = new EffectComposer(r, rt);
    this.composer.addPass(new RenderPass(scene, cam));
    if (ao) { this.ao = new GTAOPass(scene, cam, s.x, s.y); this.ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: 12 }); (this.ao as any).blendIntensity = 0.8; this.composer.addPass(this.ao);
      // l'eau (transparente) ne doit pas produire d'occlusion : sinon une bande sombre apparaît le long des plages
      const ov = (this.ao as any).overrideVisibility.bind(this.ao); (this.ao as any).overrideVisibility = () => { ov(); scene.traverse((o: any) => { if (o.userData?.noAO || o.isSprite || (o.material && !Array.isArray(o.material) && o.material.transparent && o.material.depthWrite === false)) o.visible = false; }); }; }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(s.x / 2, s.y / 2), 0.22, 0.5, 0.9); this.bloom.enabled = ao; this.composer.addPass(this.bloom);   // le halo lumineux coûte cher : seulement en qualité haute (sinon saccades sur les petites cartes graphiques)
    this.grade = new ShaderPass(Grade); this.composer.addPass(this.grade);
  }
  grade: ShaderPass;
  setSize(w: number, h: number) { this.composer.setPixelRatio(this.r.getPixelRatio()); this.composer.setSize(w, h); }
  render() { this.grade.uniforms.expo.value = this.r.toneMappingExposure; this.composer.render(); }
}

/** dôme de ciel : dégradé horizon → zénith, cumulus dodus aux bords nets (éclairés côté soleil), étoiles la nuit */
export function skyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x3f9be8) }, hor: { value: new THREE.Color(0xc4e9fb) }, lit: { value: new THREE.Color(0xffffff) }, shade: { value: new THREE.Color(0xb9d3ee) }, t: { value: 0 }, night: { value: 0 }, couv: { value: 0 }, arc: { value: 0 }, phase: { value: 0.35 } },
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 top,hor,lit,shade;uniform float t,night,couv,arc,phase;varying vec3 vP;
    float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.7);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    // boules serrées : le contour bosselé d'un cumulus
    float puff(vec2 p){vec2 i=floor(p),f=fract(p);float m=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y));vec2 c=o+vec2(h(i+o),h(i+o+7.3))*.7+.15-f;m=max(m,1.-length(c)*1.05);}return max(m,0.);}
    float dens(vec2 p){float b=n(p*.55)*.62+n(p*1.25+4.)*.38;return b*1.02+puff(p*2.1)*.26+puff(p*4.6+3.)*.12-.86+couv*.42;}
    void main(){vec3 v=normalize(vP);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.48));
    vec2 uv=v.xz/(v.y+.34)*2.1+vec2(t*.006,t*.002);
    float d=dens(uv);float k=smoothstep(0.,.045,d);
    if(k>.001&&y>.0){vec2 q=uv+normalize(v.xz+1e-4)*.16;float up=n(q*.55)*.635+n(q*1.25+4.)*.388-.86+(d+.86-n(uv*.55)*.635-n(uv*1.25+4.)*.388);float th=clamp(d*3.2,0.,1.);
      float s=smoothstep(-.12,.2,d-up+.02)*.75+.25*th;   // dessus clair, dessous bleuté
      vec3 cc=mix(shade,lit,clamp(s+.15,0.,1.));cc=mix(cc,hor,(1.-smoothstep(.02,.3,y))*.45);
      c=mix(c,cc,k*.96*smoothstep(.015,.1,y));}
    vec2 sp=v.xz/(v.y+.35)*70.;vec2 si=floor(sp);float sh=h(si);float st=step(.965,sh)*(1.-smoothstep(.05,.16,length(fract(sp)-.5)))*night*smoothstep(.05,.3,y)*(1.-k);
    c+=vec3(1.,.97,.9)*st*(.65+.35*sin(t*1.7+sh*400.));
    // lune : la vraie phase du jour, mers grises, halo doux ; elle passe derrière les nuages
    if(night>.02){vec3 L=normalize(vec3(-.42,.30,-1.));vec3 X=normalize(cross(vec3(0.,1.,0.),L)),Y=cross(L,X);vec2 m=vec2(dot(v,X),dot(v,Y))/.05;float r=length(m);float on=step(0.,dot(v,L));
      c+=vec3(.55,.62,.85)*exp(-r*.55)*.2*night*on*(1.-k*.5);
      if(r<1.1){float z=sqrt(max(0.,1.-r*r));float ph=phase*6.2832;vec3 sl=vec3(-sin(ph),0.,-cos(ph));float li=smoothstep(-.06,.14,dot(vec3(m,z),sl));vec2 q=m*2.3+4.;float mer=smoothstep(.45,.7,n(q)*.65+n(q*2.3)*.35);
        vec3 mc=mix(vec3(.80,.77,.67),vec3(.50,.51,.54),mer*.8);float bd=1.-smoothstep(.96,1.02,r);c=mix(c,mix(c*1.25+vec3(.02,.025,.05),mc,li),bd*night*on*(1.-k*.75));}}
    // arc-en-ciel pastel après l'averse, au-dessus du nord-est
    if(arc>.01){float r=acos(clamp(dot(v,normalize(vec3(.35,-.12,-1.))),-1.,1.));float q=(r-.50)/.10;if(q>0.&&q<1.){vec3 ac=clamp(vec3(abs((1.-q)*.82*6.-3.)-1.,2.-abs((1.-q)*.82*6.-2.),2.-abs((1.-q)*.82*6.-4.)),0.,1.);ac=mix(vec3(1.),ac,.72);
      c=mix(c,ac,arc*.5*smoothstep(0.,.2,q)*smoothstep(1.,.8,q)*smoothstep(-.02,.12,v.y));}}
    gl_FragColor=vec4(c,1.);}`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), mat); m.renderOrder = -10; m.frustumCulled = false;
  return m;
}
