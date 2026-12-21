from pathlib import Path
import tempfile,subprocess
D=Path(tempfile.gettempdir())/'ile19qa'
files={}
for mode in ['TEST','jeu']:
 f=Path('Petite Ile a Deux - '+mode+'.html')
 src=D/('before26'+mode+'.html')
 if not src.exists():src.write_bytes(f.read_bytes())
 s=src.read_bytes().decode()
 def sub(x,y):
  global s
  assert x in s,x[:70]
  s=s.replace(x,y)
 def span(x,y,z):
  global s
  i=s.index(x);j=s.index(y,i+len(x));s=s[:i]+z+s[j:]
 sub('function g6(a,e="normal"){','''function grow26(level){
 if(!level||ar.kind!=="home")return
 for(let j=1;j<Et-1;j++)for(let i=1;i<Be-1;i++){
 let k=j*Be+i,x=i/Ze,z=j/Ze,d=Ml[k],edge=Math.min(x,be-x,z,He-z)
 if(d>5||edge<1||Ri[k]>.01)continue
 let side=Pt.smoothstep(Math.abs(x-An),11,23),north=1-Pt.smoothstep(z,mn-22,mn-10)
 let add=Math.min(3,level)*3.2*Math.max(side,north)*Pt.smoothstep(edge,1,6)
 if(add<.05)continue
 let dist=Math.min(d+add,edge-2.6)
 if(dist<=d)continue
 let h=-.89+1.43*Pt.smoothstep(dist,-3,1.8)
 Ml[k]=dist;Ot[k]=Math.max(Ot[k],h);vi[k]=Ot[k]-.24
 }
 for(let z=1;z<He-1;z++)for(let x=1;x<be-1;x++){
 let k=(z*Ze+(Ze>>1))*Be+x*Ze+(Ze>>1),i=Le(x,z)
 if(!["sea","sand"].includes(We[i])||Ot[k]<-.13||Ri[k]>.01)continue
 if(Ml[k]>1.6&&Ot[k]>=.49){We[i]="grass";zn[i]=1}else We[i]="sand"
 bM[i]=Ml[k]
 }}
 function g6(a,e="normal"){''')
 sub('if(this.world.add(g6(e?', 'if(this.island.onBuilt=i=>this.onBuilt(i),this.island.build(e),!e&&grow26(this.edits.coast26),this.world.add(g6(e?')
 sub('this.world.add(this.water.group),this.island.onBuilt=i=>this.onBuilt(i),this.island.build(e),this.world.add(this.island.scene)','this.world.add(this.water.group),this.world.add(this.island.scene)')
 sub('if(e==="ramps"){','if(e==="ramps"||e==="coast26"){')
 sub('renovateHouse(e,t){','''coast26(){
 let tier=this.edits.coast26||0,building=["boutique","musee","camping"][tier],cost=[8000,16000,32000][tier]
 if(!building)return this.ui.toast("Les trois extensions sont terminées.")
 if(!this.built(building))return this.ui.toast("Construis d’abord "+({boutique:"la boutique",musee:"le musée",camping:"le camping"})[building]+".")
 this.ui.say("Travaux du littoral","Palier "+(tier+1)+" sur 3 · Étendre les côtes pour "+cost+" Poufs ? Les travaux seront visibles dehors.",null,"happy",[["Agrandir",()=>{
 if((this.edits.coast26||0)!==tier)return
 if(this.save.money<cost)return this.ui.toast("Poufs insuffisants.")
 this.save.money-=cost;this.doEdit("coast26",tier+1);this.persist();this.ui.refresh()
 }],["Plus tard",()=>{}]])}
 renovateHouse(e,t){''')
 sub('c.push(["Projets de l','c.push(["Agrandir l’île",()=>this.coast26()],["Projets de l')
 sub('function Gh(a,e=-1){','''function maison26(g,tier,color){
 if(!tier)return g
 let stone=S(0xe4caa2),timber=S(0x653f33),roof=S(color),glass=S(0xffdb87,.42,{emissive:0xffba57,emissiveIntensity:.23})
 g.scale.y=1.12
 for(let d of [-1,1]){
 let x=1.08*d,z=.64
 if(tier===1){
 g.add(_(stone,x,0,z,.82,2.53,1.38,.05))
 for(let i=0;i<7;i++)g.add(_(roof,x,2.48+i*.101,z,1.03-i*.126,.132,1.55,.045))
 for(let y of [.23,1.48,2.42])g.add(j(timber,x,y,1.35,.86,.077,.08))
 for(let a of [-1,1]){g.add(j(timber,x+a*.365,1.27,1.35,.073,2.45,.08));let b=j(timber,x,1.96,1.35,.058,1.14,.055);b.rotation.z=a*.65;g.add(b)}
 }else{
 g.add(J(stone,x,0,z,.481,3.04,.481,16),J(timber,x,2.86,z,.54,.16,.56),J(roof,x,3,z,.63,1.29,.038,18),ue(S(0xe9ac44),x,4.32,z,.077))
 for(let h of [.14,1.53,2.71])g.add(J(S(0xb69b7a),x,h,z,.498,.097))
 z-=.19
 }
 for(let y of tier===1?[.96]:[.96,2.17]){
 g.add(_(timber,x,y-.38,z+.755,.455,.762,.084,.04),_(glass,x,y-.3,z+.815,.36,.606,.045,.02),j(timber,x,y,z+.848,.035,.67,.04),j(timber,x,y,z+.848,.4,.035,.04))}
 }return g}
 function Gh(a,e=-1){''')
 sub('else c=Gh(Ep[','else c=maison26(Gh(Ep[')
 sub('>>>0,7)%4),l=s.villager','>>>0,7)%4),s.tier26,Ep[(s.color??0)%Ep.length]),l=s.villager')
 for k in ['s','t']:sub('${'+k+'.facade}:${'+k+'.color}`','${'+k+'.facade}:${'+k+'.color}:${'+k+'.tier26}`')
 sub('[["La façade",()=>','''[...((s.tier26||0)<2?[[s.tier26?"Transformer en château":"Maison à colombages",()=>{
 if(!this.built(s.tier26?"musee":"boutique"))return this.ui.toast(s.tier26?"Construis le musée.":"Construis la boutique.")
 l({tier26:(s.tier26||0)+1})}]]:[]),["La façade",()=>''')
 sub('Gs=[Ee("popcorn25"', '''plats26=[["Poêlée du jardin","🥘",["tomate","poivron"]],["Pain de campagne","🍞",["ble"]],["Confiture de fraises","🍓",["fraise","canne"]],["Ratatouille","🍲",["aubergine","tomate","courgette"]],["Tarte aux pommes","🥧",["pomme","ble"]],["Salade fraîche","🥗",["melon","pasteque"]]],Gs=[...plats26.map(([name,icon,ids],i)=>Ee("plat26_"+i,name,550*ids.length,icon,"food")),Ee("popcorn25"''')
 sub('"Brochette grillée",450,"🍢","produit"','"Brochette grillée",450,"🍢","food"')
 sub('fire22(){let o=this.front22();','''cook26(page=0){
 let known=Math.min(plats26.length,1+Math.floor((this.save.cooked26||0)/2))
 let grill=[...new Set([...Object.keys(Mp),...Object.keys(cultures25),...Gs.filter(o=>o.kind==="fruit"||o.kind==="fish").map(o=>o.id),"coco","citron","cerise","pomme"])].filter(k=>this.count(k)>0)
 let choices=[...plats26.slice(0,known).map(([v,icon,items],i)=>[icon+" "+v+" · "+items.map(k=>tt(k).name).join(" + "),()=>this.prepare26(items,"plat26_"+i)]),...grill.map(k=>["Griller · "+tt(k).name,()=>this.prepare26([k],"grillade22")])]
 let pages=Math.ceil(choices.length/4),btn=choices.slice(page*4,page*4+4)
 if(pages>1)btn.push(["Suite "+(page+1)+"/"+pages,()=>this.cook26((page+1)%pages)])
 btn.push(["Fermer",()=>{}]);this.ui.say("Carnet de cuisine",known+" / "+plats26.length+" recettes · "+(known===plats26.length?"Toutes apprises !":"Une nouvelle recette tous les deux plats."),null,"happy",btn)}
 prepare26(items,id){
 if(items.some(k=>this.count(k)<1))return this.ui.toast("Il manque des ingrédients.")
 for(let k of items)this.take(k,1)
 if(!this.give(id)){for(let k of items)this.give(k);return this.ui.toast("Ton sac est plein.")}
 let n=this.save.cooked26=(this.save.cooked26||0)+1
 this.persist();this.ui.refresh();this.player.act("raise");this.ui.toast(tt(id).name+" prêt !"+(n%2===0&&plats26[n/2]?" Nouvelle recette · "+plats26[n/2][0]:""))}
 fire22(){let o=this.front22();if(o?.k==="o_four26"){this.cook26();return true}''')
 span('if(on&&o.k.includes("barbecue"))for','options.push(["Fermer",()=>{}]);this.ui.say(tt(o.k)', '''if(on&&o.k.includes("barbecue"))options.push(["Cuisiner",()=>this.cook26()])
 ''')
 sub('on?(cook.length?"Le feu est prêt.":"Apporte une carotte, du maïs, une pomme, une citrouille ou une sardine.")','on?"Le feu est prêt."')
 sub('useStation(){if(this.useHive()', '''useStation(){if(!this.deco&&this.interiorBld&&this.interior){let p=this.front(.8).sub(dt);if((this.edits["int:"+this.interiorBld.id]??[]).some(k=>k.id==="o_four26"&&Math.hypot(k.x-p.x,k.z-p.z)<1.36)){this.cook26();return true}}
 if(this.useHive()''')
 sub('const bo=a=>o0.find','''function cuisine26(){
 let g=new W,d=S(0x293d44),c=S(0xfaf0cd),m=S(0xa5653e)
 g.add(_(S(0x588f83),0,0,0,1.76,.86,.81,.05),_(c,0,.86,0,1.86,.095,.91,.032),_(d,-.38,.13,.42,.76,.49,.05,.024),j(m,-.38,.56,.47,.56,.045,.055))
 for(let i of [-1,1]){g.add(_(m,.43,.406+i*.17,.424,.671,.307,.054,.022),ue(c,.43,.56+i*.17,.466,.042));for(let k of [-1,1])g.add(J(d,-.38+i*.204,.957,k*.19,.156,.023))}
 g.add(J(S(0xcf4e38),-.57,.98,.18,.165,.20,.18),J(c,-.57,1.18,.18,.19,.04),ue(d,-.57,1.243,.18,.05))
 return g}
 function clot26(rope){
 let g=new W,m=S(0x995834),c=S(0xe4ae6c)
 for(let x of rope?[-.82,.82]:[-.85,-.51,-.17,.17,.51,.85]){
 let h=rope?.89:.64+.04*Math.cos(x*7);g.add(J(m,x,0,0,.11,h,.106,12),J(c,x,h,0,.106,.019,.106,12))}
 if(rope)for(let y of [.39,.73])g.add(new O(new Hi(new os([new R(-.82,y,0),new R(0,y-.145,0),new R(.82,y,0)]),14,.025,7,false),S(0x48392f)))
 else g.add(j(m,0,.36,-.09,1.99,.115,.118))
 return g}
 o0.push(et("o_four26","Cuisine du verger","🍲",2300,2,1,cuisine26),et("o_rondin26","Clôture en rondins","🪵",340,2,1,()=>clot26(false),"out"),et("o_corde26","Clôture à cordes","🪢",390,2,1,()=>clot26(true),"out"))
 const bo=a=>o0.find''')
 sub('["Potager",()=>{let page=j=>','''["Potager",()=>this.ui.say("Bastien","Pour le jardin ou la cuisine ?",n,"happy",[...["o_four26","o_rondin26","o_corde26"].map(id=>[tt(id).name+" · "+tt(id).price,()=>this.buyItem(id)]),["Semences",()=>{let page=j=>''')
 sub('page(0)}],["Plans de construction"', 'page(0)}]])],["Plans de construction"')
 sub('g.position.set(p.x*(m*.86+.06),A.y+.42,p.z*(m*.86+.06)),g.rotation.y=Math.random()*6,g.scale.multiplyScalar(i?1.7:1.55),d.add(g)','''g.rotation.y=.35,g.scale.multiplyScalar(i?1.7:1.89)
 let index=d.children.length,side=[-1,0,1][index]
 g.position.set(side*.68,side?1.69:2.41,side?.81:.72)
 let stalk=J(S(0x67512a),0,.072,0,.009,.071);stalk.rotation.z=.24
 let leaf=ue(S(0x689335),.053,.133,0,.065,.016,.034);leaf.rotation.z=.34
 g.add(stalk,leaf);d.add(g)''')
 sub('i0("coco",1.62)','i0("coco",2.12)')
 sub('r.y-.49,r.z+Math.sin(l*2.1)*.36+.19','r.y-.35,r.z+Math.sin(l*2.1)*.29+.17')
 sub('let h=.084+.029*ridge+.009*noise','let h=.044+.009*ridge+.004*noise+.047*Math.exp(-13*(x*x+z*z))')
 sub('x*(1-.09*edge*Math.pow(z*2,6)),h*(1-edge)-.029*edge,z*(1-.09*edge*Math.pow(x*2,6))','x*1.004,h*(1-edge)+.014*edge,z*1.004')
 sub('new fe(0x885337).multiplyScalar(.96+.16*noise+.15*ridge-.23*edge)','new fe(0xab7450).multiplyScalar(.96+.075*noise+.046*ridge+.03*edge)')
 sub('x,.086+.026*Math.cos(x*20),z','x,.044+.009*Math.cos(x*20)+.047*Math.exp(-13*(x*x+z*z)),z')
 sub('i<10;i++){\n let t=i*2.4,y=.13+h','i<10;i++){\n let t=i*2.4,y=.13+h')
 sub('a==="tomate"?1.54:1.06','a==="tomate"?1.28:1.06')
 sub('i%2===0)for(let k=0;k<(a==="tomate"?3','i%2===0&&(a!=="tomate"||i===2||i===6))for(let k=0;k<(a==="tomate"?3')
 sub('a==="myrtille"?.046:.093','a==="myrtille"?.046:a==="tomate"?.127:.093')
 sub('leaf(x*.214,y+.066,z*.214,.21,.068,.25,t+j*.68,greens[i%4])','''{leaf(x*.214,y+.066,z*.214,.21,.086,.25,t+j*.68,greens[i%4]);leaf(x*.139,y+.059,z*.139,.195,.079,.35,t+j*1.24,greens[(i+1)%4])}''')
 sub('function cw(a){','''function reef26(group,x,z,w,sea){
 let colors=[0xf59879,0x9567db,0xf7ba53,0x27c6ba,0xe66b96],parts=[],shades=[]
 function piece(color,X,Y,Z,a,b,c,rot=0){
 let q=new W;q.position.set(X,Y,Z);q.scale.set(a,b,c);q.rotation.z=rot;q.updateMatrix();parts.push(q.matrix);shades.push(new fe(color))}
 for(let i=0;i<18;i++){
 let X=x+w*(i/18-.47),Z=z-.24+.36*Math.sin(i*9),h=.14+.25*(.5+.5*Math.sin(i*13))
 piece(0x334964,X,.66,Z,.35,h,.26,.23*Math.cos(i))
 for(let k=-2;k<=2;k++){
 let a=k*.29,L=sea?.17+.1*Math.cos(i+k):.4+.22*Math.sin(k*13+i)
 piece(sea?colors[i%5]:0x418c63,X+Math.sin(a)*L,.63+h+.73*L,Z+.092*Math.cos(k),.045,L,.048,-a)
 if(sea)piece(colors[(i+1)%5],X+.165*k,.72+h,Z+.13,.118,.043,.15,a)
 }}
 let coral=new lu(new nt(1,9,6),new Qe({roughness:.7}),parts.length);parts.forEach((v,i)=>{coral.setMatrixAt(i,v);coral.setColorAt(i,shades[i])});group.add(coral)
 if(sea){
 let shoal=new lu(new nt(1,8,5),S(0xadcfe5,.26,{metalness:.31}),82)
 shoal.name="banc26";shoal.position.set(x,1.94,z);group.add(shoal)
 for(let j=0;j<82;j++){let t=j*2.4,q=new W,r=.35+.52*(j%11)/11;q.position.set(Math.sin(t)*r,.41*Math.cos(j*.97),.43*Math.cos(t)*r);q.rotation.y=t+Math.PI/2;q.scale.set(.021,.031,.13);q.updateMatrix();shoal.setMatrixAt(j,q.matrix)}
 }}
 function cw(a){''')
 sub('const Ge=Qt(Ae,1.8);','reef26(e,F,V,oe,Ae==="Océan");const Ge=Qt(Ae,1.8);')
 sub('n.name==="weed")','n.name==="banc26"){n.rotation.y=this.t*.53;n.position.x=-14+2.6*Math.sin(this.t*.26)}else if(n.name==="weed")')
 sub('Me.addColorStop(0,"#5ac0e6"),Me.addColorStop(1,"#0f4a70")','Me.addColorStop(0,Ae==="Océan"?"#236aa6":"#42c6bb"),Me.addColorStop(.53,Ae==="Océan"?"#143785":"#166b84"),Me.addColorStop(1,"#081e46")')
 sub('ye.fillStyle="rgba(255,255,255,0.12)";for(let $e=0;$e<9;$e++)ye.fillRect(Math.random()*Ue,0,6+Math.random()*18,ve*.6)','''void 0;for(let k=0;k<23;k++){let x=Ue*k/23,grad=ye.createLinearGradient(x,0,x+40,ve);grad.addColorStop(0,"#a4faff50");grad.addColorStop(1,"#57cbff00");ye.fillStyle=grad;ye.beginPath();ye.moveTo(x,0);ye.lineTo(x+10+k%4*6,0);ye.lineTo(x+87,ve);ye.lineTo(x+39,ve);ye.fill()}''')
 sub('color:2788024,transparent:!0,opacity:.28','color:0x3179bf,transparent:!0,opacity:.14')
 sub('const it=Da({...ye.look,id:ye.id},$e);','const it=Da({...ye.look,id:ye.id},$e);it.scale.multiplyScalar(1.23);')
 sub('const y=c*.36;for','const y=c*.36;for') if False else None
 sub('for(let k=0;k<4600;k++){','''if(["dorade","perche","carpe","truite","thon","bar","rouget","saumon"].includes(t)){
 for(let x of [64,192]){let side=x===64?1:-1;for(let j=0;j<4;j++){E.beginPath();E.strokeStyle=j%2?"#143044":"#9de9ef";E.globalAlpha=.32;E.lineWidth=.85;E.moveTo(x,15+j*2);E.quadraticCurveTo(x+side*7,22+j,x+side*18,16+j*1.7);E.stroke()}
 for(let j=0;j<17;j++){E.strokeStyle="#d7f0db";E.globalAlpha=.38;E.lineWidth=.5;E.beginPath();E.moveTo(x,31+j*4);E.lineTo(x+side*4,32+j*4);E.stroke()}}}
 for(let k=0;k<4600;k++){''')
 sub('u=1.25;let h=[],front=t,best=-Infinity;', '''u=1.25;let h=[],front=t,best=-Infinity;
 const avoid=[...this.objs.values()].filter(o=>Math.abs(o.mesh.position.x-n.x)<t+5&&Math.abs(o.mesh.position.z-n.z)<t+5&&!/rug|tapis|paves|chemin/.test(o.k)).map(o=>new an().setFromObject(o.mesh))
 const clear26=(x,z,X=x,Z=z)=>!avoid.some(b=>Math.min(x,X)<b.max.x+.74&&Math.max(x,X)>b.min.x-.74&&Math.min(z,Z)<b.max.z+.74&&Math.max(z,Z)>b.min.z-.74)
 ''')
 sub('pts.filter(([x,z])=>!l(x,z)).length','pts.filter(([x,z],k)=>!l(x,z)||!clear26(x,z,...pts[(k+1)%pts.length])).length')
 sub('!f(p,m)&&l(p,m)','!f(p,m)&&l(p,m)&&clear26(p,m)')
 sub('if(!g[x])return;const[M,w]=h[x]', '''this.solids.push({tag:"campPerimeter",x0:p-.105,x1:p+.105,z0:m-.105,z1:m+.105})
 if(!g[x]||!clear26(p,m,...h[x]))return;const[M,w]=h[x]''')
 sub('if(l(n.x-1.3,A)&&l(n.x+1.3,A))','if(l(n.x-1.3,A)&&l(n.x+1.3,A)&&clear26(n.x-1.6,A,n.x+1.6,A))')
 sub('s.add(J(o,n.x+v*1.3,p,A,.1,2.5,.11,10));','this.solids.push({tag:"campPerimeter",x0:n.x+v*1.3-.13,x1:n.x+v*1.3+.13,z0:A-.13,z1:A+.13});s.add(J(o,n.x+v*1.3,p,A,.1,2.5,.11,10));')
 sub('if(i==="obj"){this.setObj(s,t);return}', '''if(i==="obj"){
 let rebuild=t?.k?.includes("tente")||this.objs.get(s)?.k.includes("tente")
 this.setObj(s,t);if(rebuild&&this.campArea)this.buildCampArea();return}''')
 sub('this.objCells(e,t,n,i);for(let h=0;', '''this.objCells(e,t,n,i);
 if(e.includes("tente")&&ht(t,n)&&ht(t+o-1,n+r-1)){
 let cache=this.tentBox26??=new Map,key=e+":"+i
 if(!cache.has(key)){let tent=bo(e).make();tent.rotation.y=-i*Math.PI/2;cache.set(key,new an().setFromObject(tent))}
 let b=cache.get(key).clone().translate(this.at(t,n,o,r)).expandByScalar(.62)
 if(this.solids.some(v=>v.tag==="campPerimeter"&&b.min.x<v.x1&&b.max.x>v.x0&&b.min.z<v.z1&&b.max.z>v.z0))return "Laisse un espace entre la toile et la clôture."
 }
 for(let h=0;''')
 sub('for(const z of[E,T]){const I=qn(z.x,z.z);this.clearArea','''let key26="bridge:auto"+t++
 let cx=(E.x+T.x)*.5,cz=(E.z+T.z)*.5
 let spans26=[-1,1].every(dir=>[1,2,3,4,5,6,7,8].every(dist=>[-2,-1,0,1,2].some(shift=>{
 let b=qn(cx-y*dist*dir+v*shift,cz+v*dist*dir+y*shift)
 return ht(b.i,b.j)&&We[Le(b.i,b.j)]==="river"})))
 if(!spans26||ms.some(q=>[q.pts[0],q.pts.at(-1)].some(([a,b])=>Math.hypot(p.x-.5+a-cx,p.z+.5-b-cz)<8.5))){e.push({x:m,z:b});i=0;continue}
 for(const z of[E,T]){const I=qn(z.x,z.z);this.clearArea''')
 sub('this.addBridge("bridge:auto"+t++,','this.addBridge(key26,')
 sub('it.position.set(F,q,V),it.name="swim2"','it.position.set(F+(oe/2-.72)*Math.sin(2.4*Ue+Je*.14),q,V+(ne/2-.41)*Math.cos(Ue*5)),it.name="swim2"')
 sub('let x=1.08*d,z=.64','let x=1.08*d,z=.82')
 sub('0,2.48+i*.101','0,2.48+i*.101') if False else None
 sub('for(let i=0;i<7;i++)g.add(_(roof,x,2.48+i*.101,z,1.03-i*.126,.132,1.55,.045))','''for(let a of [-1,1]){let pitch=j(roof,x+.262*a,2.78,z,.865,.105,1.56);pitch.rotation.z=-a*.89;g.add(pitch)}
 for(let i=0;i<8;i++)g.add(j(stone,x,2.55+i*.067,z,.83-i*.102,.079,1.37))''')
 sub('z-=.19','z-=.34')
 sub('t.name==="banc26"','') if False else None
 sub('let shoal=new lu(new nt(1,8,5),','''let body=new nt(1,10,8),points=body.attributes.position
 for(let k=0;k<points.count;k++){let z=points.getZ(k),y=points.getY(k),tail=z<-.68;points.setXYZ(k,points.getX(k)*(tail?.21:.96),tail?y*(z<-.88?4:.46):y,z<-.88?z*1.48:z)}
 body.computeVertexNormals()
 let shoal=new lu(body,''')
 sub('if(e.includes("tente")&&ht','if(!this.layout26&&e.includes("tente")&&ht')
 sub('if(this.solids.some(b=>b.tag==="campPerimeter"&&q22','if(!this.layout26&&this.solids.some(b=>b.tag==="campPerimeter"&&q22')
 sub('e.buildCampArea(),c&&["jaune"','e.buildCampArea(),e.layout26=true,c&&["jaune"')
 sub('[-6,f*3],[6,f*3]])','''[-6,f*3],[6,f*3],...Array.from({length:225},(_,v)=>[v%15-5,Math.floor(v/15)-5]).sort(([x,y],[a,b])=>Math.hypot(x-1,y-5)-Math.hypot(a-1,b-5))])''')
 sub('i:p,j:m,r:0});break}}}),o("house_"','i:p,j:m,r:0});break}}}),e.layout26=false,e.buildCampArea(),o("house_"')
 span("function maison26(g,tier,color){","function Gh(a,e=-1)",'''function maison26(g,tier,color){
 let home=new W,wood=S(0x533428),trim=S(0xf8dfb0),wall=zs("crepi",tier?0xffe6c6:0xffe8b7,2.4,2),light=S(0xffdf96,.4,{emissive:0xf9a859,emissiveIntensity:.38}),iron=S(0x393435),stone=zs("pierre",0xb29273,2,.48),slate=new fe(color).lerp(new fe(tier?0x974530:0x327965),.32),roof=S(slate.getHex()),gold=S(0xd79c4f)
 let front=1.16,base=tier?2.45:1.86,peak=tier?1.39:1.04,half=tier?1.08:1.34
 const box=(m,x,y,z,w,h,d)=>{let b=j(m,x,y,z,w,h,d);home.add(b);b.castShadow=b.receiveShadow=true;return b}
 function arch(x,y,z,w,h,m){
 let p=new Zt;p.moveTo(-w,0);p.lineTo(w,0);p.lineTo(w,h);p.absarc(0,h,w,0,Math.PI,false);p.closePath()
 let b=new O(new ri(p,{depth:.04,bevelThickness:.012,bevelSize:.014,bevelSegments:2,curveSegments:18}),m);b.position.set(x,y,z);home.add(b)}
 function window26(x,y,z,w){
 arch(x,y,z,w+.055,w*1.42,wood);arch(x,y+.046,z+.055,w,w*1.42-.046,light)
 box(wood,x,y+w*1.2,z+.112,.036,w*2.39,.035);box(wood,x,y+w*1.37,z+.11,w*2,.035,.042);box(wood,x,y,z+.08,w*2+.19,.065,.16)}
 let silhouette=new Zt;silhouette.moveTo(-half,0);silhouette.lineTo(half,0);silhouette.lineTo(half,base);silhouette.lineTo(0,base+peak);silhouette.lineTo(-half,base);silhouette.closePath()
 let core=new O(new ri(silhouette,{depth:2.27,bevelThickness:.02,bevelSize:.024,bevelSegments:2}),wall);core.position.z=-1.11;home.add(core)
 box(stone,0,.16,0,2*half+.07,.32,2.38)
 let slope=Math.atan(peak/half),len=Math.hypot(half,peak)+.24
 for(let d of [-1,1]){
 let a=-d*slope
 function tile(mat,L,y,z,w,h,depth){let b=box(mat,d*L*Math.cos(slope)+d*y*Math.sin(slope),base+peak-L*Math.sin(slope)+y*Math.cos(slope),z,w,h,depth);b.rotation.z=a}
 tile(wood,len/2,.016,0,len,.143,2.74)
 tile(tier?wood:trim,len/2,.04,1.396,len,.117,.088)
 let rows=tier?8:7
 for(let k=0;k<rows;k++)tile(k%2?roof:S(slate.clone().multiplyScalar(.87).getHex()),(k+.5)*len/rows,.145,0,len/rows+.026,.104,2.73)
 for(let k=0;k<rows;k++)tile(roof,(k+1)*len/rows,.192,0,.044,.069,2.76)
 if(!tier){window26(d*.974,.73,1.19,.176);for(let y of [.39,.69,1.48])home.add(_(stone,d*1.274,y,1.16,.22,.21,.17,.043))}
 else{
 box(wood,d*.883,1.26,1.205,.112,2.45,.113)
 box(wood,d*.58,2.94,1.205,.086,.78,.093)
 box(wood,d*.726,2.13,1.21,.067,.65,.085).rotation.z=-d*.48
 if(tier===1){
 box(wall,d*1.295,1.1,.02,.57,2.2,1.95)
 box(wood,d*1.55,1.13,1.012,.084,2.24,.088)
 for(let k of [-1,1])box(wood,d*1.286,1.69,1.03,.069,.936,.076).rotation.z=k*.49
 for(let y of [.24,1.25,2.12])box(wood,d*1.29,y,1.03,.58,.087,.09)
 window26(d*1.282,.5,1.06,.144)
 box(roof,d*1.313,2.38,0,.86,.154,2.36).rotation.z=-d*.54
 }else{
 let x=d*1.257
 home.add(J(stone,x,0,.49,.438,3.09,.438,24),J(wood,x,3,.49,.494,.14,.513,24))
 for(let i=0;i<7;i++)home.add(J(roof,x,3.13+.157*i,.49,.566-.076*i,.192,.47-.074*i,24))
 home.add(ue(gold,x,4.29,.49,.065));for(let y of [.57,1.96])window26(x,y,.932,.151)
 for(let y of [.22,1.58,2.91])home.add(J(trim,x,y,.49,.457,.087,.457,24))
 }}
 let x=d*.627
 box(iron,x,1.31,1.29,.142,.296,.147);box(light,x,1.31,1.316,.108,.223,.171);home.add(J(iron,x,1.46,1.31,.148,.115,.019,6))
 }
 if(tier)for(let y of [1.89,2.5])box(wood,0,y,1.21,1.94,.101,.116)
 window26(0,tier?2.64:1.888,1.202,tier?.287:.201)
 box(stone,.73,base+peak-.31,-.52,.343,.928,.387);box(wood,.73,base+peak+.17,-.52,.407,.088,.43)
 arch(0,.154,1.209,.495,1.013,wood);arch(0,.183,1.27,.421,.988,S(tier?0x855234:0xb96226))
 for(let k=-3;k<=3;k++){let x=k*.113,h=.973+Math.sqrt(.42**2-x*x);box(wood,x,.19+h/2,1.333,.009,h,.012)}
 for(let y of [.442,1.147])box(iron,.164,y,1.36,.51,.054,.042)
 home.add(ue(gold,-.295,.823,1.376,.057))
 for(let k=0;k<2;k++)home.add(_(stone,0,k*.105,1.388-k*.09,1.305-k*.14,.111,.49,.04))
 return home}
 ''')
 sub('it.position.set(F+(oe/2-.72)*Math.sin(2.4*Ue+Je*.14)','it.position.set(F+(oe/2-.72)*Math.sin(2.4*Ue+Je*.14+.71)')
 sub('function maison26(g,tier,color){','function maison26(g,tier,color,style=3){')
 sub('wall=zs("crepi",tier?0xffe6c6:0xffe8b7,2.4,2)','wall=zs(["briques","bois","pierre","crepi"][style%4],[0xe4ae88,0xe7bd91,0xdecdb3,0xffe8b7][style%4],2.4,2)')
 sub('s.tier26,Ep[(s.color??0)%Ep.length]),l=s.villager','s.tier26,Ep[(s.color??0)%Ep.length],s.facade??3),l=s.villager')
 span('let body=new nt(1,10,8),points=body.attributes.position',' }}\n function cw(a)', '''let shoal=new W
 shoal.name="banc26";shoal.position.set(x,1.94,z);group.add(shoal)
 let fish=Ex({id:"sardine",c:0x264f83,c2:0xb0e2fc},"fish")
 fish.updateMatrixWorld(true)
 let poses=[]
 for(let j=0;j<147;j++){
 let t=j*2.39996,q=new W,r=Math.sqrt((j*73%149)/149),a=Math.sin(t)*r
 q.position.set(1.05*a,.56*Math.cos(t)*r,.35*Math.sin(j*73.26)*Math.sqrt(1-r*r))
 q.rotation.set(.19*Math.sin(t),1.53+.46*Math.cos(t),-.15*a)
 q.scale.setScalar(.29+.085*Math.cos(j*16));q.updateMatrix();poses.push(q.matrix)}
 fish.children.forEach(part=>{if(!part.isMesh)return
 let pack=new lu(part.geometry,part.material,poses.length)
 poses.forEach((v,i)=>pack.setMatrixAt(i,v.clone().multiply(part.matrix)))
 shoal.add(pack)})
''')
 sub('n.rotation.y=this.t*.53;n.position.x=-14+2.6*Math.sin(this.t*.26)','n.rotation.y=Math.sin(this.t*.23)*.69;n.position.x=-14+2.6*Math.sin(this.t*.26);n.rotation.z=.13*Math.sin(this.t)')
 sub('let X=x+w*(i/18-.47),Z=z-.24+.36*Math.sin(i*9),h=.14+.25*(.5+.5*Math.sin(i*13))','let X=x+w*(i/18-.47),Z=z-.24+.36*Math.sin(i*9),h=.11+.49*Math.pow(Math.sin(i*.47),4);if(i%7===0||i%7===1)continue')
 sub('piece(0x334964,X,.66,Z,.35,h,.26,.23*Math.cos(i))','''for(let m=0;m<4;m++)piece([0x22344d,0x375369,0x395276,0x233d61][m],X+.17*Math.sin(m*2.1),.68+h*m*.24,Z+.11*Math.cos(m),.47-.044*m,.13+.27*h,.3,.29*Math.cos(i+m))''')
 sub('piece(sea?colors[i%5]:0x418c63,X+Math.sin(a)*L,.63+h+.73*L','piece(sea?colors[i%5]:0x418c63,X+Math.sin(a)*L,.71+h+.73*L')
 sub('if(sea)piece(colors[(i+1)%5],X+.165*k,.72+h,Z+.13,.118,.043,.15,a)','''if(sea){piece(colors[(i+1)%5],X+.132*k,.71+h,Z+.13,.118,.043,.15,a)
 for(let m of [-1,1])piece(colors[i%5],X+Math.sin(a)*L*1.3+m*.037,.71+h+L*1.34,Z+.092*Math.cos(k),.019,.091,.022,-a-m*.55)}''')
 sub('it.scale.multiplyScalar(1.23);it.position.set','it.rotation.y=je*1.35;it.scale.multiplyScalar(ye.look.shape==="fish"?1.43:.84);it.position.set')
 sub('q=.55+.5+Math.random()*(2.4-1)','q=1.28+((Ue*.618)%1)*1.12')
 sub('F+(oe/2-.72)*Math.sin(2.4*Ue+Je*.14+.71)','F+(oe-1.42)*((Ue+.5)/Ie.length-.5)+.22*(Je-1)')
 sub('function Da(a,e=1){','''function petit26(t,n,i,s){
 function fil(points,r,m){t.add(new O(new Hi(new os(points.map(([y,z])=>new R(0,y,z))),23,r,8,false),m))}
 fil([[.212,0],[.179,-.046],[.088,-.032],[.019,-.034],[-.056,.017],[-.086,.072],[-.051,.095],[-.023,.062],[-.046,.044]],.012,n)
 t.add(ue(n,0,.104,-.017,.041,.093,.052),ue(i,0,.101,.017,.031,.072,.022),ue(n,0,.218,.019,.042,.049,.058))
 fil([[.207,.042],[.197,.084],[.188,.141]],.014,n)
 for(let k=0;k<8;k++){let q=.05+k*.019;t.add(ue(n,0,q,-.068,.011,.014,.025))}
 for(let d of [-1,1])t.add(ue(i,.036*d,.226,.041,.013),ue(s,.043*d,.226,.043,.009),ue(n,.012*d,.264,-.002,.009,.021,.011))
 }
 function Da(a,e=1){''')
 span('else if(r==="horse"){t.add','else if(r==="flat"){const','''else if(r==="horse"){petit26(t,n,i,s)}''')
 sub('const ke=new O(new zt(oe,2.4,ne)','''for(let offset of [-.35,0,.35]){
 let lamp=new ts(Ae==="Océan"?0x57b9ff:0x84fadc,1.9,3.8,1.45);lamp.position.set(F+oe*offset,2.78,V+.15);e.add(lamp)}
 const ke=new O(new zt(oe,2.4,ne)''')
 sub('const N=bs.filter(F=>a[F.id]),Q=(F,V,oe,ne,Ae,Ie)=>{e.add(_(l,F','const N=bs.filter(F=>a[F.id]),Q=(F,V,oe,ne,Ae,Ie)=>{let l=S(0x102541),h=S(0x183853);e.add(_(l,F')
 sub('Me.addColorStop(0,Ae==="Océan"?"#236aa6"','Me.addColorStop(0,Ae==="Océan"?"#112f72"')
 sub('ye.fillStyle=grad;ye.beginPath()','ye.fillStyle=grad;ye.beginPath()')
 sub('let body=new nt(1,10,8)','') if False else None
 script=D/(mode+'26.mjs')
 script.write_bytes(s.split('<script type="module">')[1].split('</script>')[0].encode())
 subprocess.run(['node','--check',str(script)],check=True)
 assert f.read_bytes()==src.read_bytes() or f.read_bytes()==(D/('last26'+mode)).read_bytes()
 files[f]=(s.encode(),mode)
for f,(s,mode) in files.items():
 (D/('last26'+mode)).write_bytes(s)
 f.write_bytes(s)
 print(f,len(s))
