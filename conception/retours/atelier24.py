from pathlib import Path
import tempfile,subprocess
D=Path(tempfile.gettempdir())/'ile19qa'
files={}
for mode in ['TEST','jeu']:
 f=Path('Petite Ile a Deux - '+mode+'.html')
 src=D/('before24'+mode+'.html')
 if not src.exists():src.write_bytes(f.read_bytes())
 s=src.read_bytes().decode()
 def sub(x,y):
  global s
  assert x in s,x[:70]
  s=s.replace(x,y)
 def span(x,y,z):
  global s
  i=s.index(x);j=s.index(y,i+len(x));s=s[:i]+z+s[j:]
 sub('return Da(t,n??1)','return Da({...t,id:a},n??1)')
 sub('u&&(u.rotation.y=Math.sin(this.t*(6+i.cur*14)+i.off)*.45)','u&&(u.rotation.y=(u.userData.rest24??=u.rotation.y)+Math.sin(this.t*(6+i.cur*14)+i.off)*.39)')
 sub('e==="long"?1.55:e==="eel"?2.1:e==="round"?.85:1+i(1)*.15','e==="long"?1.55:e==="eel"?2.1:e==="round"?.85:({thon:1.42,truite:1.22,saumon:1.31,clown:.82,dorade:.97,papillonmer:.74,maquereau:1.28})[t]??1+i(1)*.15')
 sub('e==="long"?.7:.8+i(2)*.55','e==="long"?.7:({dorade:1.42,papillonmer:1.56,maquereau:.78,saumon:.93,carpe:1.24,perche:1.18,truite:.9,sardine:.7})[t]??.8+i(2)*.55')
 sub('M<.18&&(w*=.55+M*2.5),w*=1-.55*Pt.smoothstep(M,.72,1)','M<.2&&(w=.11+.89*Math.pow(M/.2,.74)*.74),w=Math.max(w,.145*Pt.smoothstep(M,.65,.89))')
 sub('const I=a.c3!==void 0?i(3)','const I=({truite:"spots",omble:"spots",saumon:"speckle",arcenciel:"speckle",perche:"plain",clown:"plain",koi:"plain",maquereau:"plain",thon:"plain"})[t]??(a.c3!==void 0?i(3)')
 sub('i(4)<.45?"speckle":"plain";','i(4)<.45?"speckle":"plain");')
 sub('E.globalAlpha=.35,E.strokeStyle=T(new fe(a.c)', '''E.globalAlpha=.9;
 if(t==="clown"||t==="perche"||t==="maquereau"){
 let clown=t==="clown",mac=t==="maquereau"
 for(let j=0;j<(clown?3:mac?16:6);j++){
 let y=clown?[27,63,101][j]:29+j*(mac?4.7:13)
 E.beginPath()
 for(let x=clown?25:mac?76:49;x<=(clown?231:mac?180:207);x++){
 let q=Math.sin(x*.15+j)*2+Math.cos(x*.098)*2
 E.lineTo(x,y+q)}
 E.strokeStyle="#192e36";E.globalAlpha=clown?.96:.61;E.lineWidth=clown?14:mac?2:6;E.stroke()
 if(clown){E.strokeStyle="#fff7df";E.lineWidth=10;E.stroke()}
 }}
 if(t==="koi")for(let j=0;j<15;j++){
 E.fillStyle=j%4?"#db491f":"#293137";E.beginPath();E.ellipse(48+(j*67)%160,12+(j*31)%99,19,10,j,0,7);E.fill()}
 for(let x of [64,192]){
 E.strokeStyle=t==="arcenciel"?"#d86779":"#ffedbc";E.globalAlpha=.44;E.lineWidth=t==="arcenciel"?9:1
 E.beginPath();E.moveTo(x,29);E.quadraticCurveTo(x+(x<128?6:-6),63,x,114);E.stroke()}
 E.globalAlpha=.35,E.strokeStyle=T(new fe(a.c)''')
 sub('const x=i(5)>.45,M=new Zt','const x=!["clown","poissonrouge","papillonmer","medaka"].includes(t),M=new Zt')
 sub('w.scale.set(1,.7+r*.45,1).multiplyScalar(o>1.2?1.5:1.25)','w.scale.set(.93,.57+r*.28,1)')
 sub('const M=x*l*.42;s.add(ue(S(16052448,.15),M,v*.2,y,.026)),s.add(ue(S(657930,.05),M+x*.012,v*.2,y+.004,.017)),s.add(ue(new on({color:16777215}),M+x*.02,v*.27,y+.012,.005))','''const M=x*l*.34;s.add(ue(S(14662996,.24),M,v*.2,y,.009,.016,.016),ue(S(657930,.14),M+x*.005,v*.2,y+.002,.006,.011,.011),ue(new on({color:16777215}),M+x*.011,v*.24,y+.006,.0025))''')
 import base64
 p=s.index('base64,',s.index('skel:"data:model/gltf'))+7
 s=s[:p]+base64.b64encode(Path("blender/galerie24.glb").read_bytes()).decode()+s[s.index('"',p):]
 sub('C.position.set(0,v*.92,-c*.02)','C.position.set(0,v*.74,0)')
 sub('I.position.set(0,-v*.88,-c*.18)','I.position.set(0,-v*.56,-c*.145)')
 sub('w.name="tail",s.add(w)','''w.name="tail",s.add(w);
 const uv24=(mesh)=>{let geo=mesh.geometry;geo.computeBoundingBox();let {min,max}=geo.boundingBox,{uv,position}=geo.attributes;for(let k=0;k<uv.count;k++)uv.setXY(k,1-(position.getX(k)-min.x)/(max.x-min.x),(position.getY(k)-min.y)/(max.y-min.y))};uv24(w)''')
 sub('C.position.set(0,v*.74,0),s.add(C)','C.position.set(0,v*.74,0),uv24(C),s.add(C)')
 sub('I.position.set(0,-v*.56,-c*.145),s.add(I)','I.position.set(0,-v*.56,-c*.145),uv24(I),s.add(I)')
 sub('n.add(_(earth,0,-.045,0,.948,.108,.947,.044))','''if(!d6.soil24){
 const pos=[],rgb=[],idx=[],N=28
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
 let x=i/N-.5,z=j/N-.5,q=Math.max(Math.abs(x),Math.abs(z)),edge=Pt.smoothstep(q,.36,.5),noise=Math.sin(i*37+j*94+Math.cos(i*j)*2),ridge=Math.cos(x*20+Math.sin(z*12)*.15)
 let h=.084+.029*ridge+.009*noise
 pos.push(x*(1-.09*edge*Math.pow(z*2,6)),h*(1-edge)-.029*edge,z*(1-.09*edge*Math.pow(x*2,6)))
 let color=new fe(0x885337).multiplyScalar(.96+.16*noise+.15*ridge-.23*edge);rgb.push(color.r,color.g,color.b)
 if(i*j){let k=j*(N+1)+i;idx.push(k-N-2,k-1,k,k-N-2,k,k-N-1)}
 }
 let geo=new Dt;geo.setIndex(idx);geo.setAttribute("position",new Ut(new Float32Array(pos),3));geo.setAttribute("color",new Ut(new Float32Array(rgb),3));geo.computeVertexNormals()
 d6.soil24=new O(geo,new Qe({vertexColors:true,roughness:1}));d6.soil24.receiveShadow=true}
 n.add(d6.soil24.clone())''')
 sub('for(let i of [-1,0,1])piece(0x925432,i*.285,.069,0,.154,.054,.446)','')
 sub('x,.072,z,.022+i%5*.007,.013,.024,i)','x,.086+.026*Math.cos(x*20),z,.014+i%5*.004,.009,.017,i)')
 sub('let t=i*2.4;leaf(x,y+.04,z','let t=i*2.4+x*6;leaf(x,y+.04,z')
 script=D/(mode+'24.mjs')
 script.write_bytes(s.split('<script type="module">')[1].split('</script>')[0].encode())
 subprocess.run(['node','--check',str(script)],check=True)
 assert f.read_bytes()==src.read_bytes() or f.read_bytes()==(D/('last24'+mode)).read_bytes()
 files[f]=(s.encode(),mode)
for f,(s,mode) in files.items():
 (D/('last24'+mode)).write_bytes(s)
 f.write_bytes(s)
 print(f,len(s))
