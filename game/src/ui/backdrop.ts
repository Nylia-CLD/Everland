// Fond animé des écrans d'accueil : lagon vu du dessus (caustiques, fond de sable, reflets, ombres de nuages).
// Petit shader WebGL plein écran ; s'arrête tout seul quand son parent quitte la page.
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision mediump float;uniform vec2 R;uniform float T;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
float caus(vec2 uv,float t){vec2 p=mod(uv*6.2832,6.2832)-250.;vec2 i=p;float c=1.,inten=.005;
 for(int k=0;k<4;k++){float tt=t*(1.-(3.5/float(k+1)));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));
 c+=1./length(vec2(p.x/(sin(i.x+tt)/inten),p.y/(cos(i.y+tt)/inten)));}
 c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}
void main(){vec2 uv=gl_FragCoord.xy/R.y;float t=T*.35;
 vec2 w=uv+.02*vec2(fb(uv*3.+t*.3),fb(uv*3.-t*.3));
 float sand=fb(w*4.)*.6+fb(w*18.)*.25;
 vec3 deep=vec3(.12,.58,.72),shal=vec3(.42,.84,.84),sd=vec3(.98,.9,.68);
 float g=smoothstep(-.2,1.2,gl_FragCoord.y/R.y+.15*fb(uv*1.5+t*.05));
 vec3 col=mix(shal,deep,g*.8);
 col=mix(col,sd,.22+.16*sand*(1.-g));
 float c=caus(w*.9,T*.6)+caus(w*.9+vec2(.37,.21),T*.6+1.3);
 col+=vec3(.8,1.,.95)*smoothstep(0.,1.4,c)*.22*(1.-g*.5);
 float cl=smoothstep(.45,.75,fb(uv*1.2+vec2(T*.02,T*.01)));col*=1.-cl*.16;
 vec2 q=gl_FragCoord.xy/R-.5;col*=1.-dot(q,q)*.55;
 gl_FragColor=vec4(col,1.);}`;

export function backdrop(parent: HTMLElement) {
  const cv = document.createElement('canvas'); cv.className = 'backdrop'; parent.prepend(cv);
  const gl = cv.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return;
  const sh = (t: number, s: string) => { const o = gl.createShader(t)!; gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T');
  const t0 = performance.now();
  const frame = () => {
    if (!cv.isConnected) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return; }
    const s = Math.min(1, 900 / Math.max(innerWidth, innerHeight)) * Math.min(devicePixelRatio, 1.5);   // résolution réduite : doux et léger
    const w = Math.round(cv.clientWidth * s), h = Math.round(cv.clientHeight * s);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(uR, w, h); gl.uniform1f(uT, (performance.now() - t0) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3); requestAnimationFrame(frame);
  };
  frame();
}

/** grain de papier généré une fois, exposé en variable CSS --grain */
export function makeGrain() {
  const c = document.createElement('canvas'); c.width = c.height = 220; const x = c.getContext('2d')!;
  const d = x.createImageData(220, 220);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = 120; d.data[i + 1] = 90; d.data[i + 2] = 50; d.data[i + 3] = v > 0.5 ? (v - 0.5) * 34 : 0; }
  x.putImageData(d, 0, 0);
  x.strokeStyle = 'rgba(150,110,60,.07)'; x.lineWidth = 0.8;
  for (let i = 0; i < 70; i++) { const a = Math.random() * 7, px = Math.random() * 220, py = Math.random() * 220, l = 4 + Math.random() * 10; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 1) * l * 0.5, py + Math.sin(a + 1) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`);
}
