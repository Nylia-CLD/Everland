from pathlib import Path
import tempfile,subprocess
D=Path(tempfile.gettempdir())/'ile19qa'
files={}
for mode in ['TEST','jeu']:
 f=Path('Petite Ile a Deux - '+mode+'.html')
 src=D/('before28'+mode+'.html')
 if not src.exists():src.write_bytes(f.read_bytes())
 s=src.read_bytes().decode()
 def sub(x,y):
  global s
  assert x in s,x[:70]
  s=s.replace(x,y)
 def span(x,y,z):
  global s
  i=s.index(x);j=s.index(y,i+len(x));s=s[:i]+z+s[j:]
 span('function reef26(group','let shoal=new W','''function reef26(group,x,z,w,sea,tunnel=false){
 let seed=sea?286:153,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let coords=[],rgb=[],idx=[],tau=Math.PI*2
 function surface(c,n,m,fn){
 let at=coords.length/3,base=new fe(c)
 for(let row=0;row<=m;row++)for(let col=0;col<=n;col++){
 let [X,Y,Z,k]=fn(col/n,row/m);coords.push(X,Y,Z);rgb.push(base.r*k,base.g*k,base.b*k)
 if(row&&col){let i=at+row*(n+1)+col;idx.push(i-n-2,i-1,i,i-n-2,i,i-n-1)}
 }}
 function rock(X,Y,Z,r,h,c){
 let phase=rand()*6
 surface(c,14,9,(q,v)=>{
 let a=tau*q,t=Math.PI*(v-.5),s=r*Math.pow(Math.max(0,Math.cos(t)),.61)*(1+.12*Math.sin(3*a+phase)+.057*Math.cos(a*5+t*4))
 return [X+s*Math.cos(a)+v*r*.14,Y+h*Math.sin(t)*(.91+.075*Math.cos(a*4+phase)),Z+.71*s*Math.sin(a),(.51+.57*v)*(.81+.19*rand())]})}
 function twig(X,Y,Z,H,a,c,depth){
 let L=Math.sin(a)*H,B=Math.cos(a)*H
 surface(c,6,4,(q,v)=>{let r=H*(.135-.115*v);return[X+L*v+r*Math.cos(q*tau),Y+B*v-r*Math.sin(a)*Math.cos(q*tau),Z+r*Math.sin(q*tau),.6+v*.78]})
 if(depth)for(let k of [-1,1]){let t=k===1?.87:.65;twig(X+L*t,Y+B*t,Z,H*(.58+rand()*.23),a*.68+k*(.35+rand()*.51),c,depth-1)}
 }
 function grass(X,Y,Z,h,n){
 for(let k=0;k<n;k++){
 let a=k*2.4,H=h*(.55+rand()*.58),lean=.44*Math.cos(a),r=.033+.041*rand()
 surface([0x319678,0x68bf75,0x136969,0x449e96][k%4],2,10,(q,v)=>{
 let t=(q-.5)*2*r*Math.pow(Math.sin(Math.PI*v),.55)
 return[X+H*(v*lean+.079*Math.sin(v*7+a)*v)+t,Y+H*v,Z+v*.17*Math.sin(a)+Math.abs(t)*.5,.36+v*.71+(q===.5?.24:0)]})
 }}
 function fan(X,Y,Z,r,c){
 for(let k=0;k<4;k++){
 let R=r*(1-k*.19),f=k*.7
 surface(c,30,5,(q,v)=>{let a=tau*q,s=v*R*(1+.09*Math.sin(7*a+f))
 return[X+s*Math.cos(a),Y+k*r*.27+v*v*r*(.31+.105*Math.sin(a*5+f)),Z+s*.74*Math.sin(a),v===1?1.58:.35+.56*v]})}}
 let floor=sea?0xd4c699:0x9f8969
 surface(floor,140,21,(q,v)=>[x+(q-.5)*(w-.08),.666+.024*Math.sin(q*45+v*5)+.043*(1-v),z+(v-.5)*1.48,.88+.1*Math.sin(q*42+v*11)+.09*rand()])
 for(let j=0;j<90;j++)rock(x+(rand()-.5)*(w-.36),.681,z+(rand()-.5)*1.33,.012+rand()*.047,.01+.023*rand(),j%2?0x968577:0xc2b098)
 for(let [pos,size] of [[-.413,.85],[-.231,1.05],[-.083,.4],[.151,.78],[.302,1.14],[.416,.51]]){
 let X=x+w*pos,H=size*.74,Z=z-.24
 rock(X,.69,Z,.736,H,sea?0x345076:0x485c57)
 rock(X-.34,.69,Z+.31,.45,H*.65,sea?0x48597a:0x58675a)
 rock(X+.34,.69,Z+.34,.325,H*.47,sea?0x243b59:0x4a514b)
 grass(X-.45,.68,z-.47,H*(sea?1.35:1.88),sea?5:12)
 if(sea){
 for(let k=-2;k<=2;k++)twig(X,.68+H*.69,Z,H*.45,k*.38,pos<0?0xff8167:0xf099ac,3)
 fan(X-.27,.65+H*.52,Z+.29,.303,pos>.2?0x7d67dd:0x299eaf)
 fan(X+.28,.67+H*.37,Z+.35,.218,0xf5a342)
 for(let j=0;j<9;j++){let a=j*2.4,s=.15*rand(),l=.12+.21*rand()
 surface(j%2?0x855bd1:0x5b45bc,10,5,(q,v)=>{let t=q*tau,b=v===1?.032:.044
 return[X-.52+Math.sin(a)*(s+.067*v)+b*Math.cos(t),.67+l*(v===1?.92:v*1.25),Z+.63+s*Math.cos(a)+b*Math.sin(t),v===1?.32:.54+v]})}
 }else{grass(X+.35,.68,Z+.49,.53,8);grass(X-.18,.68,Z+.37,.37,11)}
 }
 let geo=new Dt;geo.setIndex(idx);geo.setAttribute("position",new Ut(new Float32Array(coords),3));geo.setAttribute("color",new Ut(new Float32Array(rgb),3));geo.computeVertexNormals()
 let garden=new O(geo,new Qe({vertexColors:true,side:bt,roughness:.89}));garden.name="Jardin sous-marin";group.add(garden)
 if(sea&&!tunnel){
 ''')
 span('for(let ye=0;ye<Math.round(Math.max(oe,ne)*1.6);','reef26(e,F,V,oe','')
 span('for(let k=0;k<29;k++){\n let x=tx-4.45','\n }\n e','''let reef=new W;reef26(reef,tx,0,9.87,side<0,true);reef.position.set(0,-.65,side*4.8);reef.scale.y=1.39;e.add(reef)
 ''')
 sub('let slope=Math.atan(peak/half)','''let vertices=[],indices=[],tones=[]
 function shingle(d,x0,x1,z0,z1,tint){
 let m=vertices.length/3,shade=slate.clone().multiplyScalar(tint)
 for(let row=0;row<=4;row++)for(let col=0;col<=8;col++){
 let q=col/8,t=row/4,round=Math.sin(Math.PI*q),u=x0+(x1-x0)*t+round*.063*t*t
 let y=base+peak+.178-peak*u/half+.064*t+.032*round+.12*(u/half)**4
 let v=(.69+.38*round+.17*t)*(row===4?1.09:1)
 vertices.push(d*u,y,z0+(z1-z0)*q);tones.push(shade.r*v,shade.g*v,shade.b*v)
 let i=m+row*9+col;if(row&&col)indices.push(i-10,i-1,i,i-10,i,i-9)
 }}
 let slope=Math.atan(peak/half)''')
 span('tile(tier?wood:trim,len/2','if(!tier){window26','''let rows=tier?8:7
 for(let k=0;k<rows;k++){
 let width=(half+(tier===2?.014:.193))/rows
 for(let col=0;col<9;col++)shingle(d,k*width,(k+1)*width,-1.435+col*.32,-1.115+col*.32,.94+.09*Math.sin(col*47+k*21))
 }
 for(let k=0;k<12;k++){
 let at=q=>new R(d*q*(half+(tier===2?.025:.23)),base+peak+.078-peak*q*(1+(tier===2?.025:.23)/half)+.119*q**4,1.421)
 let start=at(k/12),end=at((k+1)/12),m=start.clone().lerp(end,.5)
 let trimPiece=box(tier?wood:trim,m.x,m.y,m.z,start.distanceTo(end)+.019,.143,.112)
 trimPiece.rotation.z=Math.atan2(end.y-start.y,end.x-start.x)
 }
 ''')
 sub('if(tier)for(let y of [1.89,2.5])','''let geo=new Dt;geo.setIndex(indices);geo.setAttribute("position",new Ut(new Float32Array(vertices),3));geo.setAttribute("color",new Ut(new Float32Array(tones),3));geo.computeVertexNormals()
 let top=new O(geo,new Qe({vertexColors:true,side:bt,roughness:.83}));top.castShadow=top.receiveShadow=true;home.add(top)
 let ridge=J(roof,0,0,0,.094,2.93,.094,14);ridge.rotation.x=Math.PI/2;ridge.position.set(0,base+peak+.174,0);home.add(ridge)
 if(tier)for(let y of [1.89,2.5])''')
 sub('J(stone,x,0,.49,.411','J(S(0xe4cfae),x,0,.49,.411')
 sub('for(let i=0;i<7;i++)home.add(J(roof,x,3.13+.157*i,.49,.465-.062*i,.192,.395-.061*i,24))','''for(let i=0;i<7;i++)home.add(J(S(slate.clone().multiplyScalar(.78+i*.047).getHex()),x,3.13+.157*i,.49,.487-.065*i,.162,.384-.06*i,24))''')
 sub('arch(0,.154,1.209,.495,1.013,wood);','''for(let d of [-1,1]){
 let x=d*(tier===2?1.395:tier?1.28:.974),y=tier===2?.49:tier?.448:.67,z=tier===2?1.069:tier?1.206:1.381
 home.add(_(S(0x9d573c),x,y-.16,z,.592,.171,.221,.039),_(S(0xc87a54),x,y-.038,z,.637,.053,.249,.018))
 for(let i=0;i<5;i++){
 let flower=Ko([0xffae51,0xff796f,0xfff1bf,0xe55556,0xffd185][i],i+4,["tulipe","cosmos","rose"][i%3]);flower.scale.multiplyScalar(.32);flower.position.set(x+(i-2)*.111,y,z+.03*Math.sin(i));home.add(flower)}
 let shrub=go(42+d);shrub.scale.multiplyScalar(.53);shrub.position.set(d*(tier?1.27:1.1),.027,1.38);home.add(shrub)
 }
 if(!tier)for(let k=0;k<11;k++){
 let a=Math.PI*(k+.5)/11;let wedge=_(S([0xad8a68,0x92755c,0xc0a27d][k%3]),.552*Math.cos(a),1.167+.552*Math.sin(a)-.075,1.244,.143,.157,.148,.029)
 wedge.rotation.z=a;home.add(wedge)}
 arch(0,.154,1.209,.495,1.013,wood);''')
 sub('S(tier?0x855234:0xb96226)','S(tier===2?0x435369:tier?0x855234:0xc67635)')
 sub('for(let y of [.442,1.147])box(iron,.164,y,1.36,.51,.054,.042)','''for(let y of [.442,1.147]){box(iron,.265,y,1.36,.294,.044,.036);home.add(ue(iron,.12,y,1.363,.045,.045,.023))}
 let wreath=new O(new Ft(.137,.031,7,24),S(0x41633b));wreath.position.set(0,1.115,1.398);home.add(wreath)
 for(let i=0;i<12;i++){let a=i*Math.PI/6;home.add(ue(S([0xd84337,0xfadd99,0x7d9e45][i%3]),.135*Math.cos(a),1.115+.135*Math.sin(a),1.424,.031,.034,.024))}''')
 sub('for(let row=0;row<=4;row++)for(let col=0;col<=8;col++){','for(let row=0;row<=5;row++)for(let col=0;col<=8;col++){')
 sub('let q=col/8,t=row/4,round','let q=col/8,t=Math.min(4,row)/4,round')
 sub('+.178-peak*u/half+.064*t+.032*round+.12*(u/half)**4','+.119-peak*u/half+.055*t+.021*round+.054*(u/half)**4-(row===5?.103:0)')
 sub('*(row===4?1.09:1)','*(row===5?.48:row===4?1.09:1)')
 sub('tile(wood,len/2,.016,0,len,.143,2.74)','''tile(wood,len/2,.016,0,len,.143,2.74)
 tile(roof,len/2,.075,0,len,.109,2.815)
 let edgeX=half+(tier===2?.014:.193)
 box(wood,d*(edgeX-.022),base-peak*(edgeX-half)/half+.045,0,.108,.27,2.826)''')
 sub('base+peak+.078-peak*q','base+peak+.114-peak*q')
 sub('+.119*q**4','+.065*q**4')
 sub('ridge.position.set(0,base+peak+.174','ridge.position.set(0,base+peak+.136')
 sub('box(stone,.73,base+peak-.31,-.52,.343,.928,.387);box(wood,.73,base+peak+.17,-.52,.407,.088,.43)','box(zs("briques",0xa35f48,.4,.92),.56,base+peak-.34,-.52,.343,1.22,.387);box(trim,.56,base+peak+.239,-.52,.407,.096,.43);box(wood,.56,base+peak+.29,-.52,.282,.024,.293)')
 sub('J(roof,0,0,0,.094,2.93','J(roof,0,0,0,.094,2.93')
 sub('j(S(15259816,.95),F,.55+.05,V,oe-.06,.1,ne-.06)','j(S(Ae==="Océan"?0xd4c699:0x9f8969,.95),F,.565,V,oe-.06,.065,ne-.06)')
 sub('.666+.024*Math.sin(q*45+v*5)+.043*(1-v),z+(v-.5)*1.48','.666+.024*Math.sin(q*45+v*5)+.043*(1-v)-.054*(v**20),z+(v-.5)*(sea?1.86:1.55)')
 sub('let X=x+w*pos,H=size*.74,Z=z-.24','let X=x+w*pos,H=size*.68,Z=z-.209')
 sub('let geo=new Dt;geo.setIndex(idx);geo.setAttribute("position",new Ut(new Float32Array(coords)','''for(let m=0;m<17;m++){
 let a=m*2.39,X=x+w*(rand()-.5)*.91
 if(Math.abs(X-x)<.69)continue
 let Z=z+.49+rand()*.138
 if(!sea||m%3===0)grass(X,.658,Z,.13+rand()*.2,6)
 else for(let j=0;j<7;j++){
 let t=j*tau/7,sz=.052+.044*rand()
 let X1=X+.108*Math.sin(t),Z1=Z+.096*Math.cos(t)
 surface(m%2?0xf57467:0x3782c8,12,6,(q,v)=>{
 let r=sz*(v===1?.36:.74+.38*Math.sin(q*tau*4)*v)
 return[X1+r*Math.sin(q*tau),.655+sz*(v===1?.89:v*1.76),Z1+r*Math.cos(q*tau),v===1?.36:v+.57]})
 }}
 let geo=new Dt;geo.setIndex(idx);geo.setAttribute("position",new Ut(new Float32Array(coords)''')
 script=D/(mode+'28.mjs')
 script.write_bytes(s.split('<script type="module">')[1].split('</script>')[0].encode())
 subprocess.run(['node','--check',str(script)],check=True)
 assert f.read_bytes()==src.read_bytes() or f.read_bytes()==(D/('last28'+mode)).read_bytes()
 files[f]=(s.encode(),mode)
for f,(s,mode) in files.items():
 (D/('last28'+mode)).write_bytes(s)
 f.write_bytes(s)
 print(f,len(s))
