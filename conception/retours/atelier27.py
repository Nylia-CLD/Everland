from pathlib import Path
import tempfile,subprocess
D=Path(tempfile.gettempdir())/'ile19qa'
files={}
for mode in ['TEST','jeu']:
 f=Path('Petite Ile a Deux - '+mode+'.html')
 src=D/('before27'+mode+'.html')
 if not src.exists():src.write_bytes(f.read_bytes())
 s=src.read_bytes().decode()
 def sub(x,y):
  global s
  assert x in s,x[:70]
  s=s.replace(x,y)
 def span(x,y,z):
  global s
  i=s.index(x);j=s.index(y,i+len(x));s=s[:i]+z+s[j:]
 sub('pts.filter(([x,z],k)=>!l(x,z)||!clear26(x,z,...pts[(k+1)%pts.length]))','pts.filter(([x,z])=>!l(x,z))')
 sub('!f(p,m)&&l(p,m)&&clear26(p,m)','!f(p,m)&&l(p,m)')
 sub('if(!g[x]||!clear26(p,m,...h[x]))','if(!g[x])')
 sub('&&clear26(n.x-1.6,A,n.x+1.6,A)','')
 sub('this.campArea=s,this.scene.add(s)}removeBuilding','''this.campArea=s,this.scene.add(s);this.align27?.()}removeBuilding''')
 sub('this.island.onBuilt=i=>this.onBuilt(i),this.island.build(e)','''this.island.onBuilt=i=>this.onBuilt(i),this.island.align27=()=>this.align27(),this.island.build(e)''')
 sub('syncCampers(){','''align27(){
 if(this.alignPending||this.where!=="home")return
 this.alignPending=true;queueMicrotask(()=>{
 try{
 let I=this.island,fence=I.solids.filter(v=>v.tag==="campPerimeter")
 for(let ob of [...I.objs.values()]){
 if(!/g_tente|g_tipi/.test(ob.k))continue
 let box=new an().setFromObject(ob.mesh).expandByScalar(.49)
 if(!fence.some(v=>box.min.x<v.x1&&box.max.x>v.x0&&box.min.z<v.z1&&box.max.z>v.z0))continue
 let candidates=[]
 for(let a=-12;a<=12;a++)for(let b=-12;b<=12;b++){
 let i=ob.i+a,j=ob.j+b
 if(I.canPlaceObj(ob.k,i,j,ob.r,ob.id))continue
 let p=I.at(i,j,ob.w,ob.h)
 if([...I.objs.values()].some(t=>t!==ob&&/tente|tipi/.test(t.k)&&p.distanceTo(t.mesh.position)<2.18))continue
 candidates.push({i,j,cost:a*a+b*b})}
 let cell=candidates.sort((a,b)=>a.cost-b.cost)[0]
 if(cell)this.doEdit("obj:"+ob.id,{...I.edits["obj:"+ob.id],k:ob.k,i:cell.i,j:cell.j,r:ob.r})
 }
 }finally{this.alignPending=false}})}
 syncCampers(){''')
 sub('e.layout26=true,c&&','e.layout26=false,c&&')
 sub('if(!this.layout26&&e.includes("tente")','if(!this.layout26&&/g_tente|g_tipi/.test(e)')
 sub('blocked22(x,z){','blocked22(x,z){')
 sub('x<b.min.x-.17||x>b.max.x+.17||z<b.min.z-.17||z>b.max.z+.17','Math.hypot(Math.max(0,b.min.x-x,x-b.max.x),Math.max(0,b.min.z-z,z-b.max.z))>.23')
 sub('canStand(e,t,n,i){if(this.blocked22(e,t))','canStand(e,t,n,i,probe27=false){if(!probe27&&this.blocked22(e,t))')
 span('if(this.occ[r]===4){const ob=this.objs.get','if(this.occ[r]===2&&yn','')
 sub('x+Math.sign(v)*.25,this.pos.y,p),w=this.island.canStand','x+Math.sign(v)*.25,this.pos.y,p,true),w=this.island.canStand')
 sub('if(this.seat)if(s>.1)this.standUp();','if(this.seat)if(s>.1&&!this.seat.release27)this.standUp();')
 sub('else{this.player.anim.speed=0;return}const o=i.has("shift")','else{if(s<=.1)this.seat.release27=false;this.player.anim.speed=0;return}const o=i.has("shift")')
 sub('this.seat={lie:c,old}','this.seat={lie:c,old,release27:this.keys.size>0||this.joy.on}')
 sub('useSeat(){const e=', '''nearSeat27(){
 let nearest=null,best=1.18
 for(let ob of this.island.objs.values()){
 if(!ob.mesh.visible||!/(banc|pique_nique|table_bois|tabouret|chaise|chair|canape|sofa|couch|fauteuil|stool|bench|^f_lit|bed|couchette)/.test(ob.k))continue
 let b=ob.box22??=new an().setFromObject(ob.mesh),p=this.pos
 let x=Math.max(b.min.x,Math.min(p.x,b.max.x))-p.x,z=Math.max(b.min.z,Math.min(p.z,b.max.z))-p.z
 let d=Math.hypot(x,z),cos=(x*Math.sin(this.facing)+z*Math.cos(this.facing))/(d||1)
 if(d>.97||cos<.10&&d>.38||Math.abs(p.y-b.min.y)>.9)continue
 let score=d+.22*(1-cos)
 if(score<best){best=score;nearest=ob}}
 return nearest}
 useSeat(){const e=''')
 span('}else for(const p of[.9,1.4]){const m=this.frontCell','if(!n)return!1;const s=new an().setFromObject(n)','''}else{let ob=this.nearSeat27();if(ob){n=ob.mesh;i=ob.k}}''')
 sub('const obj=this.front22();if(obj)e=','const obj=this.nearSeat27()??this.front22();if(obj)e=')
 sub('if(this.useHive()||this.fire22()||this.useLamp()||this.useSeat())','if(this.useSeat()||this.useHive()||this.fire22()||this.useLamp())')
 sub('let nearest=null,best=1.18','let nearest=null,best=1.36')
 sub('if(d>.97||cos<.10','if(d>1.17||cos<.10')
 sub('let tier=this.edits.coast26||0,building=["boutique","musee","camping"][tier],cost=[8000,16000,32000][tier]','let tier=this.edits.coast26||0,building=["boutique","musee","camping","camping","camping","camping"][tier],cost=[8000,16000,32000,42000,54000,68000][tier]')
 sub('Les trois extensions','Les six extensions')
 sub('sur 3 · Étendre','sur 6 · Étendre')
 sub('Math.min(3,level)*3.2','Math.min(6,level)*3.2')
 sub('plats26=[','plats26=[')
 sub('["Salade fraîche","🥗",["melon","pasteque"]]', '''["Salade fraîche","🥗",["melon","pasteque"]],["Velouté de courge","🍲",["citrouille","carotte"]],["Pain au maïs","🌽",["mais","ble"]],["Tarte aux myrtilles","🥧",["myrtille","ble"]],["Coleslaw","🥗",["chou","carotte"]],["Poêlée de racines","🥘",["navet","betterave","radis"]],["Limonade","🍋",["citron","canne"]],["Sardines au citron","🐟",["sardine","citron"]],["Compote de poires","🍐",["poire","pomme"]],["Gâteau aux cerises","🍒",["cerise","ble","canne"]],["Soupe du soleil","🥣",["tomate","poivron","mais"]],["Tartines de fraises","🍓",["ble","fraise"]],["Gratin du verger","🍎",["pomme","poire","ble"]]''')
 sub('half=tier?1.08:1.34','half=tier===2?.865:tier?1.08:1.34')
 sub('let x=d*1.257','let x=d*1.395')
 sub('x,0,.49,.438,3.09,.438','x,0,.49,.411,3.09,.411')
 sub('x,3,.49,.494,.14,.513','x,3,.49,.434,.14,.444')
 sub('x,3.13+.157*i,.49,.566-.076*i,.192,.47-.074*i','x,3.13+.157*i,.49,.465-.062*i,.192,.395-.061*i')
 sub('window26(x,y,.932,.151)','window26(x,y,.91,.151)')
 sub('x,y,.49,.457,.087,.457','x,y,.49,.428,.087,.428')
 sub('box(wood,d*.883,1.26','box(wood,d*(tier===2?.819:.883),1.26')
 sub('if(tier)for(let y of [1.89,2.5])','if(tier)for(let y of [1.89,2.5])')
 sub('box(wood,d*.58,2.94','box(wood,d*(tier===2?.46:.58),2.94')
 sub('let x=d*.627','let x=d*.627')
 sub('box(wood,0,y,1.21,1.94,.101,.116)','box(wood,0,y,1.21,tier===2?1.73:1.94,.101,.116)')
 sub('for(let k=0;k<rows;k++)tile(roof,','for(let k=0;k<rows;k++)tile(roof,')
 sub('let x=d*1.395','''let x=d*1.395
 box(wall,d*1.11,1.07,.27,.54,2.14,1.03)
 box(wood,d*1.11,2.18,.27,.56,.11,1.07)''')
 sub('let u=-3.4,d=0;a.forEach(g=>{const A=bo(g),p=A?A.make():Ja(g),m=new an().setFromObject(p),b=m.getSize(new R),v=Math.max(1,b.x+.5),y=Math.max(.9,b.z+.5);if(u+v>4.8&&(u=-3.4,d++),d>2)return;const x=u+v/2,M=-3.2+d*3.4;u+=v+.9,','''a.forEach((g,index)=>{const A=bo(g),p=A?A.make():Ja(g),m=new an().setFromObject(p),b=m.getSize(new R),scale=Math.min(1,1.84/b.x,1.46/b.z,1.86/b.y)
 p.scale.multiplyScalar(scale);m.setFromObject(p)
 const d=Math.floor(index/3),x=[-3.63,.02,3.68][index%3],M=-3.85+d*3.64,v=2.27,y=1.83;
 ''')
 sub('E=Qt(tt(g).price+" P",.5)','E=Qt(tt(g).price+" P",.81)')
 sub('f.position.set(.6,3.1,-7.9),f.visible=!1','f.position.set(.6,3.1,-7.9),f.visible=!1')
 sub('a.add(Pl(Eu(12081470,"tuiles"),6.8','a.add(Pl(Eu(0x99523c,"tuiles"),6.8')
 sub('d=j(S(u%2?15757407:16775404,.7),h-.83','d=j(S(u%2?0x438476:0xffe6be,.7),h-.83')
 sub('a.add(j(S(15757407,.7),h,2.66,s+.93,1.98,.14,.03))','''for(let k=0;k<6;k++)a.add(_(S(k%2?0x438476:0xffe6be),h-.83+k*.33,2.51,s+.917,.329,.184,.076,.036))''')
 sub('g.scale.multiplyScalar(i?1.7:1.89)','g.scale.multiplyScalar(i?1.7:u==="cerise"?1.64:1.53)')
 sub('g.position.set(side*.68,side?1.69:2.41,side?.81:.72)','g.position.set(side*.615,side?1.65:2.365,side?.802:.73)')
 sub('g.add(stalk,leaf);d.add(g)','''let twig=new O(new Hi(new os([new R(0,.098,0),new R(-.012,.162,-.025),new R(-.035,.184,-.117)]),7,.008,5,false),S(0x71412b))
 let blade=ue(S(0x528734),-.075,.155,-.026,.082,.021,.044);blade.rotation.z=-.42;blade.rotation.y=.4
 g.add(twig,leaf,blade);d.add(g)''')
 sub('let h=.044+.009*ridge+.004*noise+.047*Math.exp(-13*(x*x+z*z))','let h=.036+.003*ridge+.002*noise+.063*Math.exp(-16*(x*x+z*z))')
 sub('x*1.004,h*(1-edge)+.014*edge,z*1.004','x,h*(1-edge)+.014*edge,z')
 sub('new fe(0xab7450).multiplyScalar(.96+.075*noise+.046*ridge+.03*edge)','new fe(0xad7957).multiplyScalar(.99+.034*noise+.023*ridge+.075*edge-.13*Math.exp(-60*(Math.hypot(x,z)-.31)**2))')
 span(' for(let i=0;i<34;i++){let x=.84',' const greens=[0x418440',''' let verts=[],normals27=[],faces=[]
 function leaf(x,y,z,l,w,rise,angle,c){
 let start=verts.length/3,dx=Math.sin(angle),dz=Math.cos(angle),long=a==="mais"||a==="canne",lobes=["tomate","carotte","navet","fraise"].includes(a)
 for(let row=0;row<=10;row++){
 let t=row/10,u=l*t,arc=rise+(long?.36:.25)-t*(long?.58:.33)
 let width=w*Math.sin(Math.PI*t)**.62*(lobes?1+.24*Math.cos(8*Math.PI*t):1)
 let forward=u*Math.cos(arc),elevation=u*Math.sin(arc)
 for(let k=-1;k<=1;k++){
 let side=k*width
 verts.push(x+forward*dx+side*dz,y+elevation+(1-Math.abs(k))*width*.31,z+forward*dz-side*dx)
 let shade=new fe(c).multiplyScalar((.76+t*.41)*(k===0?1.28:1))
 normals27.push(shade.r,shade.g,shade.b)
 let h=start+row*3+k+1
 if(row&&k>-1)faces.push(h-4,h-1,h,h-4,h,h-3)
 }}
 }
 ''')
 sub('let crop=new lu(new nt(1,9,7)','''if(verts.length){
 let geo=new Dt;geo.setIndex(faces);geo.setAttribute("position",new Ut(new Float32Array(verts),3));geo.setAttribute("color",new Ut(new Float32Array(normals27),3));geo.computeVertexNormals()
 let foliage=new O(geo,new Qe({vertexColors:true,side:bt,roughness:.71}));foliage.castShadow=foliage.receiveShadow=true;n.add(foliage)}
 if(!parts.length)return n
 let crop=new lu(new nt(1,13,9)''')
 sub('a==="tomate"?1.28:1.06','a==="tomate"?1.14:1.04')
 sub('let t=i*2.4,y=.13+h*(.24+i*.073)','let t=a==="tomate"&&i===2?-.69:a==="tomate"&&i===6?.73:i*2.4,y=.13+h*(.24+i*.073)')
 sub('let u=x*.31+.083*Math.cos(k*2.4),v=z*.31+.083*Math.sin(k*2.4)','let u=x*.26+(a==="tomate"?.134:.083)*Math.cos(k*2.4),v=z*.26+(a==="tomate"?.134:.083)*Math.sin(k*2.4)')
 sub('for(let j=0;j<3;j++)piece(0x498032,u,b+r*.89,v,r*.24,.012,r*.74,j*1.04)','for(let j=0;j<5;j++)leaf(u,b+r,v,r*.91,r*.27,-.28,j*1.257,0x437b36)')
 sub('const Se=is(oe>ne?oe:ne,2.4,64','const Se=is(oe>ne?oe:ne,2.4,128')
 sub('ye.lineTo(x+39,ve);ye.fill()}});oe>ne?', '''ye.lineTo(x+39,ve);ye.fill()}
 for(let j=0;j<1200;j++){let x=Ue*((j*.618033)%1),y=ve*((j*.883)%1)
 ye.fillStyle=j%3?"#acf6ff33":"#59d6ff66";ye.fillRect(x,y,1+j%3,1)}
 for(let j=0;j<7;j++){
 let x=Ue*(j+.5)/7;ye.strokeStyle="#59d3ff33";ye.lineWidth=4;ye.beginPath();ye.arc(x,ve*.164,ve*.102,0,Math.PI*2);ye.stroke()}
 });oe>ne?''')
 sub('let coral=new lu(new nt(1,9,6)','''for(let i=0;i<106;i++){
 let X=x+w*((i*.618)%1-.5)*.95,Z=z+.58*Math.sin(i*81)
 piece([0xd7b389,0x49768a,0x689ba3,0xf5c587][i%4],X,.655,Z,.026+.014*(i%4),.024,.044,i)}
 for(let i=0;i<11;i++){
 let X=x+w*(i/11-.44),Z=z+.49
 for(let k=0;k<8;k++){let a=k*.7854
 piece(sea?[0xd67189,0x9438ab,0xf99a55][i%3]:0x40775c,X+.095*Math.sin(a),.78,Z+.086*Math.cos(a),.038,.124,.036,-Math.sin(a)*.59)}
 piece(0xffc079,X,.753,Z,.086,.051,.081)}
 let coral=new lu(new nt(1,9,6)''')
 sub('const a=new W,e=S(11036730,.7),t=S(2763310,.45,{metalness:.5});for','const a=new W,e=S(11036730,.7),t=S(2763310,.45,{metalness:.5});for')
 sub('a.add(j(t,n*1.02,.62,.06,.06,.04,.4))}return a}const Jx','a.add(j(t,n*1.02,.62,.06,.06,.04,.4))}let holder=new W;a.rotation.y=Math.PI;holder.add(a);return holder}const Jx')
 sub('[[-5,0],[5,0],[-4,-3],[4,-3],[-4,3],[4,3],[0,5],[-2,5],[2,5]]','[[-6,-1],[6,-1],[-4,-3],[4,-3],[-4,3],[4,3],[0,6],[-2,5],[2,5]]')
 sub('let b=ob.box22\n if(Math.hypot','''let b=ob.box22
 if(ob.k==="o_statue_cerf"){if(Math.hypot(x-p.x,z-p.z)<1.94)return true;continue}
 if(Math.hypot''')
 sub('Math.hypot(half,peak)+.24','Math.hypot(half,peak)+(tier===2?.07:.24)')
 sub('const Se=is(oe>ne?oe:ne,2.4,128','const Se=is(oe>ne?oe:ne,2.4,1536')
 sub('let x=Ue*k/23,grad=ye.createLinearGradient(x,0,x+40,ve)','let x=Ue*k/23,grad=ye.createLinearGradient(x,0,x+40,ve)')
 sub('ye.fillStyle=grad;ye.beginPath();ye.moveTo(x,0);ye.lineTo(x+10+k%4*6,0);ye.lineTo(x+87,ve);ye.lineTo(x+39,ve);ye.fill()', '''ye.save();ye.filter="blur(9px)";ye.fillStyle=grad;ye.beginPath();ye.moveTo(x,0);ye.lineTo(x+10+k%4*6,0);ye.lineTo(x+87,ve);ye.lineTo(x+39,ve);ye.fill();ye.restore()''')
 sub('const E=Qt(tt(g).price+" P",.81);E.position.set(x+v/2-.3,.15,M+y/2+.01)','const E=Qt(tt(g).price+" P",.88);E.position.set(x,.176,M+y/2+.04);E.rotation.x=-.24')
 sub('s.add(E),r(x-v/2','s.add(E),r(x-v/2')
 sub('let h=.036+.003*ridge','let h=.036+.003*ridge')
 script=D/(mode+'27.mjs')
 script.write_bytes(s.split('<script type="module">')[1].split('</script>')[0].encode())
 subprocess.run(['node','--check',str(script)],check=True)
 assert f.read_bytes()==src.read_bytes() or f.read_bytes()==(D/('last27'+mode)).read_bytes()
 files[f]=(s.encode(),mode)
for f,(s,mode) in files.items():
 (D/('last27'+mode)).write_bytes(s)
 f.write_bytes(s)
 print(f,len(s))
