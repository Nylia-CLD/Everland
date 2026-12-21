from pathlib import Path
import tempfile,subprocess
D=Path(tempfile.gettempdir())/'ile19qa'
files={}
for mode in ['TEST','jeu']:
 f=Path('Petite Ile a Deux - '+mode+'.html')
 src=D/('before29'+mode+'.html')
 if not src.exists():src.write_bytes(f.read_bytes())
 s=src.read_bytes().decode()
 def sub(x,y):
  global s
  assert x in s,x[:70]
  s=s.replace(x,y)
 def span(x,y,z):
  global s
  i=s.index(x);j=s.index(y,i+len(x));s=s[:i]+z+s[j:]
 sub('if(this.useSeat()||this.useHive()', 'if(this.useHive()')
 sub('this.seat={lie:c,old,release27:this.keys.size>0||this.joy.on}', '''this.seat={lie:c,old,release27:true};this.moveAnim={from:old.clone(),to:this.pos.clone(),t:0,dur:.32,arc:.27};this.pos.copy(old);this.player.root.position.copy(old);this.pushSeat29=0;this.ui.setHint("Assis · relâche puis bouge pour te lever");return true;void 0''')
 sub('const s=Math.hypot(t,n);if(this.seat)', '''const s=Math.hypot(t,n);if(s<.1){this.pushSeat29=0;this.pushDoor29=0}if(this.seat)''')
 sub('this.player.anim.speed=r/Np*','''if(s>.1&&!this.deco&&!this.placing&&!this.swimming&&!this.seat){
 let spot=this.interior?null:this.nearSeat27(),key=spot?.id
 if(this.interior){
 let p=this.pos,scores=Infinity
 for(let b of [...(this.interior.benches||[]),...(this.interior.furnGroup?.children||[])]){
 if(!/banc|pique|chair|fauteuil|tabouret|chaise|sofa|canape|couch|bench|bed|lit/.test(b.userData.furn?.id||""))continue
 b.updateWorldMatrix(true,true);let box=new an().setFromObject(b),v=box.clampPoint(p,new R).sub(p);v.y=0
 if(v.length()<.48&&v.length()<scores&&v.x*Math.sin(this.facing)+v.z*Math.cos(this.facing)>.02){key=b.uuid;scores=v.length()}}
 }else if(spot){
 let v=spot.box22.clampPoint(this.pos,new R).sub(this.pos);v.y=0
 if(v.length()>.43||v.x*Math.sin(this.facing)+v.z*Math.cos(this.facing)<.08)key=null}
 if(key){this.pushSeat29=this.target29===key?(this.pushSeat29||0)+Math.min(.08,e):0;this.target29=key
 if(this.pushSeat29>.43&&this.useSeat())return}else this.pushSeat29=0}
 this.player.anim.speed=r/Np*''')
 sub('return d>.08&&d<1.2&&f<.55','return d>-.32&&d<1.15&&f<.49')
 sub('if((l*o+h*r)/c>.8){this.doorLock=s.id,this.enter(s);return}}}', '''if((l*o+h*r)/c>.88){
 let now=performance.now()
 if(this.doorId29!==s.id||now-(this.lastDoor29||0)>300||!this.pushDoor29)this.pushDoor29=now
 this.doorId29=s.id;this.lastDoor29=now
 if(now-this.pushDoor29>1250){this.pushDoor29=0;this.doorLock=s.id;this.enter(s);return}
 }else this.pushDoor29=0}else this.pushDoor29=0}''')
 sub('if(n&&this.facingDoor(n))return this.enter(n)','if(n&&this.facingDoor(n))return this.ui.toast("Avance contre la porte un instant.")')
 sub('Espace · S’asseoir','Avance contre le siège pour t’asseoir')
 span('let key="fire22:"+o.id',' useLamp(){','''let key="fire22:"+o.id,on=this.edits[key]??!o.k.includes("barbecue")
 this.doEdit(key,on?0:1);this.sfx.play("pop");this.ui.toast(on?"Éteint":o.k.includes("barbecue")?"Allumé · C pour cuisiner":"Allumé");return true}
 ''')
 sub('t==="c"&&this.ui.toggleEmotes()', '''if(t==="c"&&!this.interior){let obj=this.front22();if(obj?.k.includes("barbecue")){if(this.edits["fire22:"+obj.id])this.cook26();else this.ui.toast("Espace pour allumer le barbecue");return}}
 t==="c"&&this.ui.toggleEmotes()''')
 sub('if(e.preventDefault(),e.repeat&&!this.ui.dialogOpen)return','if(e.preventDefault(),e.repeat&&!this.ui.dialogOpen)return')
 sub('if(!e||this.interior)return;const s=i.clientX-t,o=i.clientY-n;t=i.clientX,n=i.clientY,this.camYaw-=s*.006','if(!e)return;const s=i.clientX-t,o=i.clientY-n;t=i.clientX;n=i.clientY;if(this.interior){this.roomYaw29=(this.roomYaw29||0)-s*.006;return}this.camYaw-=s*.006')
 sub('if(t==="v"&&this.side22){this.view22=!this.view22;return}','if(t==="v"&&this.interior){this.roomYaw29=(this.roomYaw29||0)+Math.PI;return}')
 sub('if(this.topView){this.topH+=Math.sign(e.deltaY)*3;return}', 'if(this.interior){this.roomZoom29=Math.min(1.28,Math.max(.69,(this.roomZoom29||1)+Math.sign(e.deltaY)*.07));return}if(this.topView){this.topH+=Math.sign(e.deltaY)*3;return}')
 sub('this.interior?(this.view22?Math.PI:0):this.camYaw','this.interior?(this.roomYaw29||0):this.camYaw')
 sub('this.interior=e,this.interiorBld=t,e.group.position','this.roomYaw29=0,this.roomZoom29=1,this.interior=e,this.interiorBld=t,e.group.position')
 span('if(this.interior?.kind==="musee"&&t.x-dt.x>36','if(this.aim&&this.player){const u=this.aimDir()', '''if(this.interior){
 let m=this.interior.kind==="musee",x=t.x-dt.x,up=m&&x>35,yaw=this.roomYaw29||0,zoom=this.roomZoom29||1,dist=(up?11:m?7.2:7.8)*zoom
 let height=up?5.7:m?4.7:6.7,focus=up?1.92:1.04
 this.player.root.visible=true;this.side22=1
 let cam=this.camera;cam.position.set(t.x+Math.sin(yaw)*dist,t.y+height*zoom,t.z+Math.cos(yaw)*dist)
 cam.lookAt(t.x,t.y+focus,t.z)
 let near=Math.max(.2,Math.hypot(dist,height*zoom-focus)-(m?1.87:2.55))
 if(cam.near!==near||cam.fov!==44){cam.near=near;cam.fov=44;cam.updateProjectionMatrix()}
 return}
 if(this.side22){this.camera.near=.3;this.camera.fov=38;this.camera.updateProjectionMatrix();this.camera.position.set(t.x,t.y+7,t.z+8)}this.side22=0;this.view22=false;''')
 sub('V · Voir l’autre rangée','Glisser · Tourner   Molette · Zoom   V · Demi-tour')
 sub('this.pos.x-dt.x>35&&this.pos.x-dt.x<86','this.pos.x-dt.x>35')
 sub('const e=this.interior,t=this.interiorBld;this.pos.clone().sub(dt);','''const e=this.interior,t=this.interiorBld;
 let passage=e.spots.find(s=>s.manual22&&Math.hypot(this.pos.x-dt.x-s.x,this.pos.z-dt.z-s.z)<1.32)
 if(passage)return this.takeStairs(passage.data)
 this.pos.clone().sub(dt);''')
 sub('x:27.2,z:0,r:.5','x:26.95,z:0,r:.95')

 sub('11.8,.4,4.34','11.8,2.77,4.34')
 sub('18.1,.4,4.44','18.1,2.77,4.44')
 sub('23.8,-.4,3.4','23.8,-2.36,3.4')
 sub('Me=ve?3:1','Me=1')
 sub('j<147;j++','j<41;j++')
 sub('for(let offset of [-.35,0,.35])','for(let offset of [0])')
 sub('it.scale.multiplyScalar(ye.look.shape==="fish"?1.43:.84)','it.scale.multiplyScalar(ye.look.shape==="fish"?1.1:.76)')
 sub('this.interior.group.traverse(n=>','''(this.interior.live29??=(()=>{let list=[];this.interior.group.traverse(v=>{if(v.name)list.push(v)});return list})()).forEach(n=>''')
 sub('V.position.set(F,5.4,0),e.add(V)}return r}', '''V.position.set(F,5.4,0),e.add(V)}
 e.add(j(S(0x102537),0,-.36,0,350,.16,120))
 for(let m of e.children)if(m.isPointLight)m.castShadow=false
 return r}''')
 sub('const t=[5,7.5,10][this.edits["camping:size"]??0]??5','const t=[7.5,8.75,10][this.edits["camping:size"]??0]??7.5')
 sub('const clear26=(x,z,X=x,Z=z)=>','''const rocks29=[...this.things.values()].filter(o=>o.type==="rock"&&Math.abs(o.mesh.position.x-n.x)<t+2&&Math.abs(o.mesh.position.z-n.z)<t+2).map(o=>new an().setFromObject(o.mesh).expandByScalar(.24))
 const clear26=(x,z,X=x,Z=z)=>''')
 sub('!l(x,z)).length;if(score>best)','!l(x,z)||rocks29.some(b=>x>b.min.x-.625&&x<b.max.x+.625&&z>b.min.z-.625&&z<b.max.z+.625)).length;if(score>best)')
 sub('if(!fence.some(v=>box.min.x<v.x1&&box.max.x>v.x0&&box.min.z<v.z1&&box.max.z>v.z0))continue','''if(!fence.length)continue
 let min=Math.min(...fence.map(v=>v.x0)),max=Math.max(...fence.map(v=>v.x1)),back=Math.min(...fence.map(v=>v.z0)),front=Math.max(...fence.map(v=>v.z1))
 let fits=(x,z)=>box.min.x+x>min&&box.max.x+x<max&&box.min.z+z>back&&box.max.z+z<front
 if(fits(0,0)||box.min.x>max+3||box.max.x<min-3||box.min.z>front+3||box.max.z<back-3)continue''')
 sub('let p=I.at(i,j,ob.w,ob.h)','let p=I.at(i,j,ob.w,ob.h);if(!fits(p.x-ob.mesh.position.x,p.z-ob.mesh.position.z))continue')
 sub('j:f+3,r:2}),t("obj:test_banc2','j:f+3,r:0}),t("obj:test_banc2')
 sub('side*.615,side?1.65:2.365,side?.802:.73','side*.59,side?1.65:2.365,side?.925:.86')
 sub('a.mesh.rotation.z=.009*Math.sin(e*1.23+a.i*.6+a.j*.41)','''{a.mesh.rotation.z=.009*Math.sin(e*1.23+a.i*.6+a.j*.41);if(a.front29===undefined)a.front29=a.mesh.getObjectByName("fruits")||null;if(a.front29)a.front29.rotation.y=-a.mesh.rotation.y}''')
 sub('window26(d*.974,.73,1.19,.176)','window26(d*.897,.76,1.224,.156)')
 sub('if(!tier){window26','if(d===1)box(wood,0,base+peak+.073,0,.179,.148,2.97);if(!tier){window26')
 sub('u.add(xn("SKEL_cerf")),u.scale.setScalar(.72)','u.add(Ea("SKEL_cerf")),u.scale.setScalar(.86)')
 span('for(let u=0;u<4;u++)a.add(_(S([15761266','a.add(j(n,h,2.22','''a.add(_(S(0x835337),h,1.29,s+.255,1.78,.205,.39,.035))
 for(let u=0;u<7;u++){let flower=Ko([0xffdb70,0xff9666,0xffecd4][u%3],u);flower.position.set(h-.72+.24*u,1.455,s+.27);flower.scale.multiplyScalar(.78);a.add(flower)}''')
 sub('function dw(){','function dw(island){')
 sub('>=2?dw():uw()', '>=2?dw(this.island):uw()')
 sub('[-2.2,-2.1,0],[-1,-1,-Math.PI/2]','[-2.55,.18,0],[-1.42,1.3,-Math.PI/2]')
 sub('-2.2,0,-1,1.3','-2.55,0,1.3,1.3')
 for y in ['0','.4','.485']:sub('-2.2,'+y+',-.9,','-2.55,'+y+',1.3,')
 sub('x0:-2.65,x1:-1.75,z0:-1.2,z1:-.6','x0:-3,x1:-2.1,z0:.99,z1:1.61')
 sub('let map=is(2.3,1.49,512,(c,w,h)=>{','''let map=is(2.3,1.49,512,(c,w,h)=>{
 let fence=island?.solids.filter(o=>o.tag==="campPerimeter")
 if(fence?.length){
 let X=Math.min(...fence.map(o=>o.x0)),Z=Math.min(...fence.map(o=>o.z0)),dx=Math.max(...fence.map(o=>o.x1))-X,dz=Math.max(...fence.map(o=>o.z1))-Z,k=Math.min((w-38)/dx,(h-38)/dz)
 c.fillStyle="#f8eaca";c.fillRect(0,0,w,h);c.translate((w-dx*k)/2,(h-dz*k)/2);c.scale(k,k);c.translate(-X,-Z);c.fillStyle="#b6ce89";c.fillRect(X,Z,dx,dz)
 c.fillStyle="#775333";for(let v of fence)c.fillRect(v.x0,v.z0,Math.max(.22,v.x1-v.x0),Math.max(.22,v.z1-v.z0))
 let hut=island.buildings.find(o=>o.kind==="camping").group.position;c.fillStyle="#be6541";c.fillRect(hut.x-2,hut.z-1.5,4,3);c.fillStyle="#fff6d8";c.font="bold .7px Arial";c.textAlign="center";c.fillText("Accueil",hut.x,hut.z+.24)
 for(let ob of island.objs.values()){let {x,z}=ob.mesh.position;if(x<X||x>X+dx||z<Z||z>Z+dz)continue;c.fillStyle=/tente|tipi/.test(ob.k)?"#226257":"#d89845";c.beginPath();c.moveTo(x,z-.72);c.lineTo(x+.72,z+.5);c.lineTo(x-.72,z+.5);c.fill()}return}
 ''')

 sub('p.position.set(A,1.15,1.62),a.add(p)}return a','''p.position.set(A,1.15,1.62),a.add(p)}
 for(let side of [-1,1]){
 for(let y of [.35,.58,.81,1.04,1.27])r(n,side*1.95,y,1.54,.18,.19,.23)
 r(n,side*1.3,.86,1.56,.04,.57,.05)
 for(let k=0;k<4;k++){let plant=Ko([0xffdf8a,0xd64638][k%2],k);plant.position.set(side*1.3-.26+k*.17,.58,1.62);plant.scale.multiplyScalar(.48);a.add(plant)}
 r(n,side*.54,.64,2.1,.084,1.18,.084)
 r(n,side*1.31,1.33,1.73,1.58,.11,.46)
 for(let i=0;i<8;i++)r(t,side*(.58+i*.2),1.54,1.923,.075,.39,.066)
 r(n,side*1.28,1.73,1.923,1.54,.077,.09)
 r(n,side*1.12,2.27,1.61,2.28,.14,.18).rotation.z=-side*.39
 }
 for(let k=0;k<9;k++)r(k%2?n:t,0,2.23+k*.095,1.59,2.1-k*.235,.097,.12)
 for(let side of [-1,1])r(s,side*.6,2.7,1.62,1.58,.12,1.03).rotation.z=-side*.68
 return a''')
 sub('r(n,side*1.12,2.27,1.61,2.28,.14,.18).rotation.z=-side*.39','r(n,side*1.53,2.16,1.61,1.38,.14,.18)')
 sub('t.add(_(o,-4.2,0,-1.2,.7,1.4,1.6,.05))','''t.add(_(cedar,-4.2,0,-1.2,.7,1.53,1.6,.05),_(oak,-4.2,1.54,-1.2,.84,.105,1.72,.04))
 for(let i=0;i<6;i++)t.add(j(i%2?oak:cedar,-4.15,.135+i*.243,-.382,.59,.22,.036))
 ''')
 sub('return n&&(d.npc=new R(.8,0,.2)),d','''if(n){
 let seed=[...String(n)].reduce((v,x)=>v*31+x.charCodeAt(0)>>>0,73)
 let palette=["#5b9290","#986056","#7a7296","#497561","#c88949"],ink=palette[seed%5]
 let art=is(1.59,1.24,384,(c,w,h)=>{
 c.fillStyle="#633f2b";c.fillRect(0,0,w,h);c.fillStyle="#fff1d2";c.fillRect(11,11,w-22,h-22)
 c.fillStyle=ink;c.fillRect(23,23,w-46,h-46);c.fillStyle="#ffce80";c.beginPath();c.arc(80+seed%210,89,37,0,7);c.fill()
 for(let k=0;k<3;k++){c.fillStyle=["#f1bd86","#ba7659","#24484c"][k];c.beginPath();c.moveTo(23,h-23);for(let x=23;x<=w-23;x++)c.lineTo(x,h*.52+k*36+27*Math.sin(seed+k*2+x*.021));c.lineTo(w-23,h-23);c.fill()}})
 art.position.set(0,1.9,-o/2+.065);u.add(art)
 let rug=_(S(parseInt(ink.slice(1),16)),0,.006,.42,2.44,.012,1.9,.005);u.add(rug)
 for(let z of [-.4,1.24])u.add(j(S(0xfde5b7),0,.02,z,2.36,.003,.055))
 d.npc=new R(.8,0,.2)}return d''')
 span('const r=_(S(3029556,.8),2.4,.25,s+1','for(const l of[-1,1]){const h=l*1.05','''for(let i=0;i<3;i++){let basket=Ko([0xffc740,0xf57785,0xfef1c8][i],i);basket.position.set(2.07+i*.23,.49,s+.62);a.add(basket)}
 a.add(_(t,2.3,.25,s+.62,.86,.27,.39,.045));''')
 sub('g.position.set(7.5-.6,1.3,5.6),g.scale.setScalar(.85)','g.position.set(7.5-.6,1.37,5.6),g.scale.setScalar(.72)')
 sub('7.5,1.25,5.6,2.35,.8,.85','7.5,1.37,5.6,2.35,1.04,.85')
 sub('b.position.set(7.5+p,.88,5.6)','b.position.set(7.5+p,1.08,5.6)')
 sub('const A=Qt("Articles spéciaux",1.8)','const A=Qt("Plongée et sacs",1.8)')
 span('n.add(_(S(Co,.85),0,0,0,5.4','const c=new W;c.add(_(S(ih','''n.add(_(S(0xf4e1b9),0,0,0,5.4,2.42,3.6,.13))
 {let teal=S(0x195963),ivory=S(0xffedcd),pane=S(0x376b79,.28,{emissive:0x345863,emissiveIntensity:.3}),wood=S(0x956039)
 n.add(_(teal,0,2.39,0,5.94,.26,4.14,.11),_(ivory,0,2.65,0,5.6,.085,3.89,.04),_(teal,0,2.73,0,4,.27,2.33,.092))
 for(let i=-3;i<=3;i++){let x=i*.719;n.add(j(pane,x,1.29,1.817,.69,1.63,.045),j(ivory,x-.353,1.29,1.86,.049,1.69,.06),j(wood,x,1.69,1.86,.73,.046,.048))}
 n.add(j(teal,0,1,1.89,1.44,2,.07),_(ivory,0,2,2.19,3.88,.129,1.16,.06),j(teal,0,1.941,2.77,3.8,.097,.08))
 for(let d of [-1,1]){n.add(j(pane,d*.34,1,1.94,.615,1.86,.04),j(ivory,d*.089,1,1.98,.034,.46,.05),J(teal,d*1.76,0,2.56,.072,2.02))
 for(let i=0;i<4;i++)n.add(j(wood,d*(2.02+i*.164),1.21,1.91,.068,2.38,.098))}
 for(let i=0;i<9;i++)n.add(j(wood,i*.41-1.64,1.964,2.32,.08,.115,.85))
 for(let x of [-5.6,5.6]){a.add(_(teal,x,.09,2.5,.75,.47,2,.08));for(let i=0;i<6;i++){let v=Ko([0xffb767,0xfffcde][i%2],i);v.position.set(x,.54,1.8+i*.29);a.add(v)}}
 for(let k=0;k<5;k++)a.add(j(ivory,-.6,.094,2.03+k*.79,.085,.006,.41))
 }
 ''')
 sub('c.position.set(0,3.51,2.12)','c.position.set(0,2.656,2.196)')
 sub('for(const b of[-.9,.9])n.add(J(S(Ta,.8),b,2.2,2.08,.04,1.3,.04,8));','')
 sub('J(wood,6.15,1.19,z,.077,.009)','J(S(0x3a1c12),6.15,1.19,z,.077,.009)')
 sub("c.fillRect(0,113,w,h);c.strokeStyle='white'","""c.fillRect(0,113,w,h);c.fillStyle='#ffe9ae';for(let j=0;j<4;j++)c.fillRect(12+j*23,120+(j%2)*8,17,2)
 if(k%2){c.fillStyle='#fef4d4';c.fillRect(48,50,14,52);c.fillStyle='#b84231';c.fillRect(44,48,22,9);c.fillRect(48,74,14,9)}else{c.fillStyle='#194958';for(let i=0;i<=k;i++){let x=22+i*19;c.beginPath();c.moveTo(x,112);c.lineTo(x+10,68+i*4);c.lineTo(x+19,112);c.fill()}}
 c.strokeStyle='white'""")
 span('o(4.85,5.45,.3,1.5),e.add(_(s,4.6','e.add(J(S(10107460,.95),0,0,1','o(4.85,5.45,.3,1.5),')
 sub('t.npc=Zo(e,t,0,-2.3,9067062,15983556,3)','''e.add(j(S(0x35615c),0,.23,-1.953,2.93,.435,.082),j(S(0xe4be77),0,.404,-1.902,2.97,.034,.035)),t.npc=Zo(e,t,0,-2.3,9067062,15983556,3)''')
 sub('We[y*be+x],zn[y*be+x]','We[Le(x,y)],zn[Le(x,y)]')
 sub('d.fillRect(m+x*p,b+y*p,p+.6,p+.6)','d.fillRect(m+x*p,b+(He-1-y)*p,p+.6,p+.6)')
 span('for(let x of [44,53,66,79,91,103])','const ge=Qt("Galerie des fossiles"','''for(let z of [-1.04,1.04])e.add(j(xe,61,.015,z,47,.012,.046))
 ''')
 sub('map:Fm(15657698,14472906),roughness:.35','''map:(()=>{let canvas=document.createElement("canvas");canvas.width=canvas.height=256;let ctx=canvas.getContext("2d");ctx.fillStyle="#dac7a4";ctx.fillRect(0,0,256,256)
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){ctx.fillStyle=i===j?"#496264":"#576e70";ctx.fillRect(i*128+1,j*128+1,126,126);ctx.strokeStyle="#bca87a";ctx.strokeRect(i*128+7,j*128+7,114,114)}
 ctx.translate(128,128);ctx.rotate(.785);ctx.fillStyle="#daa854";ctx.fillRect(-14,-14,28,28);let tex=Fm(15657698,14472906).clone();tex.image=canvas;tex.needsUpdate=true;return tex})(),roughness:.4''')
 sub('Ye.material.map.repeat.set(11,6)','Ye.material.map.repeat.set(8,4)')
 sub('const Fe=S(9054766,.8)','const Fe=S(0x365660,.8)')
 sub('S(9050658,.8),V,.45,3.2','S(0x39716c,.8),V,.45,3.2')
 sub('*.285)continue','*.222)continue')
 sub('mt("ST_miel",{height:2.2})','mt("ST_miel",{height:2.93})')
 sub('if(!spans26||ms.some','if((jt.source&&Math.hypot(cx-bn(jt.source.i,jt.source.j).x,cz-bn(jt.source.i,jt.source.j).z)<14)||!spans26||ms.some')
 sub('))){e.push({x:m,z:b});i=0;continue}', '))){t--;continue}')

 sub('this.renderer.shadowMap.needsUpdate=!0,this.safe("anim"', 'this.renderer.shadowMap.needsUpdate=!this.interior,this.safe("anim"')
 sub('this.player.root.visible=true;this.side22=1','''this.player.root.visible=true;this.side22=1
 if(m){
 let room=this.interior
 if(!room.ranges29){room.ranges29=[]
 for(let a of room.group.children){
 if(!a.visible||a.isLight||!a.position.x||a.name==="swim2"||a.name==="flutter"||a.name==="crawl")continue
 let rad=a.geometry?.parameters?.width??(a.isGroup?16:6)
 room.ranges29.push([a,a.position.x,18+rad*.6])}}
 if(room.col29!==Math.floor(x)){room.col29=Math.floor(x);for(let [o,c,w] of room.ranges29)o.visible=Math.abs(c-x)<w}
 this.scene.fog.color.set(0x16333f)
 }''')
 sub('if(v.name)list.push(v)','if(/^(rack|swim2|crawl|flutter|banc26|weed|fall|jetW|swim|flame|prop|spin|belt|bag)/.test(v.name))list.push(v)')
 sub('const t=this.island.objAt.get(Le(e.i,e.j));if(!t||!this.island.lamps','const t=this.front22()?.id??this.island.objAt.get(Le(e.i,e.j));if(!t||!this.island.lamps')
 sub('r.position.copy(c);if(/cloture','''r.position.copy(c);
 if(t.k==="o_statue_cerf")this.clearSolids(t.i-1,t.j-1,s+2,o+2,["tree","bush","stump","fruit"])
 if(/cloture''')
 sub('[-3.63,.02,3.68][index%3],M=-3.85+d*3.64','[-2.07,1.3,4.62][index%3],M=-3.85+d*3.64')
 sub('const bo=a=>o0.find','''for(let [k,title,size,price] of [["braise","Bivouac de poche",.72,990],["veillee","Feu de veillée",1.46,2600]]){
 o0.push(et("g_feu_de_camp_"+k,title,"🔥",price,size>1?2:1,size>1?2:1,()=>{let v=bo("g_feu_de_camp").make();v.scale.multiplyScalar(size);return v},"out"))}
 for(let f of o0.filter(v=>v.id==="g_feu_de_camp")){
 let make=f.make;f.make=()=>{let g=new W,b=make();g.add(b);let bounds=new an().setFromObject(b),rad=Math.max(bounds.max.x,bounds.max.z)*.95
 for(let i=0;i<11;i++){let p=i*2*Math.PI/11,k=ue(S([0x675e56,0x897c70,0x9c9084][i%3]),Math.cos(p)*rad,.058,Math.sin(p)*rad,rad*.18,.068+i%3*.009,rad*.271);k.rotation.y=-p;k.rotation.z=.19*Math.sin(i*3);g.add(k)}return g}}
 const bo=a=>o0.find''')
 sub('a.add(mt("fountain",{width:2.8}));','''let stone=S(0xe4d6bb),blue=S(0x51b5c5,.18),gold=S(0xc39552,.36)
 a.add(J(stone,0,0,0,1.38,.14,1.29,40),J(stone,0,.115,0,1.19,.24,1.29,40),J(blue,0,.35,0,1.213,.029,1.213,40),J(stone,0,.35,0,.31,.68,.155,24),J(stone,0,.91,0,.22,.21,.65,36),J(blue,0,1.116,0,.583,.028,.583,36),J(gold,0,1.13,0,.091,.32,.063,16))
 let cascade=new W;cascade.name="cascade29";a.add(cascade)
 for(let [rad,y] of [[1.27,.376],[.63,1.14]]){let ring=new O(new Ft(rad,.054,8,48),stone);ring.rotation.x=Math.PI/2;ring.position.y=y;a.add(ring)}
 for(let i=0;i<8;i++){let p=i*Math.PI/4;let flow=new os([[.49,1.126],[.67,1.19],[.82,1],[.89,.38]].map(([r,y])=>new R(r*Math.sin(p),y,r*Math.cos(p))))
 cascade.add(new O(new Hi(flow,10,.021,5,false),S(0x9de8ef,.2)),ue(S(0xccffff),.89*Math.sin(p),.38,.89*Math.cos(p),.095,.032,.093))}''')
 sub('t.k==="o_fontaine"&&this.fountains.push(r)','t.k==="o_fontaine"&&(r.userData.id29=e,this.fountains.push(r))')
 sub('for(const t of this.fountains)t6(t,e);','''for(const t of this.fountains){let on=!this.edits["pause29:"+t.userData.id29];t.getObjectByName("jets").visible=on;t.getObjectByName("cascade29").visible=on;if(on)t6(t,e)}''')
 sub('fire22(){let o=this.front22();','''fire22(){let o=this.front22();if(o?.k==="o_fontaine"){let key="pause29:"+o.id;this.doEdit(key,this.edits[key]?null:1);this.sfx.play("pop");return true}''')
 sub('const ee=[["david",n+15','''for(let [x,z,title,style] of [[93,4.9,"Les marées",0],[99,-1.73,"Oiseau des îles",1],[104,-1.73,"Les embruns",2]]){
 e.add(_(S(0x1f393d),x,.022,z,1.22,.72,1.22,.045),_(B,x,.74,z,1.25,.04,1.25,.02))
 let marble=S(0xe1d7c3,.45),bronze=S(0xb98744,.33,{metalness:.55})
 if(style===1){e.add(ue(marble,x,1.32,z,.3,.62,.31),ue(bronze,x+.16,1.93,z,.185))
 for(let i of [-1,1])for(let q=0;q<5;q++){let wing=ue(marble,x+i*(.29+q*.087),1.95-q*.084,z,.106,.89-q*.082,.156);wing.rotation.z=-i*(.25+.13*q);e.add(wing)}}
 else for(let j1=0;j1<3;j1++){let t=new O(new Ft(.55,.115,10,35),j1===1?bronze:marble);t.scale.y=1.5;t.position.set(x,1.58+.21*j1,z);t.rotation.set(.28*j1,.83*j1+style,.17*style);e.add(t)}
 c(x-.61,x+.61,z-.61,z+.61);r.spots.push({x,z:z+1,r:.8,kind:"exhibit",label:title,data:title+" · Marbre et bronze"})}
 const ee=[["david",n+15''')

 sub('this.campArea=s,this.scene.add(s);this.align27?.()', '''this.campArea=s,this.scene.add(s)
 const rails=this.solids.filter(v=>v.tag==="campPerimeter")
 for(let rock of [...this.things.values()]){
 if(rock.type!=="rock"||Math.abs(rock.mesh.position.x-n.x)>t+3||Math.abs(rock.mesh.position.z-n.z)>t+3)continue
 let box=new an().setFromObject(rock.mesh).expandByScalar(.24)
 let hits=(dx,dz)=>rails.some(v=>box.min.x+dx<v.x1&&box.max.x+dx>v.x0&&box.min.z+dz<v.z1&&box.max.z+dz>v.z0)
 if(!hits(0,0))continue
 search:for(let radius=1;radius<=16;radius++)for(let dx=-radius;dx<=radius;dx++)for(let dy=-radius;dy<=radius;dy++){
 if(Math.max(Math.abs(dx),Math.abs(dy))!==radius)continue
 let i=rock.i+dx,j=rock.j+dy
 if(!ht(i,j)||We[Le(i,j)]!=="grass"||this.occ[Le(i,j)])continue
 let p=this.at(i,j)
 if(Math.max(Math.abs(p.x-n.x),Math.abs(p.z-n.z))<t+1||hits(p.x-rock.mesh.position.x,p.z-rock.mesh.position.z)||this.blocked22(p.x,p.z)||this.solids.some(v=>p.x>v.x0-1&&p.x<v.x1+1&&p.z>v.z0-1&&p.z<v.z1+1))continue
 this.things.delete(rock.key);if(this.occ[Le(rock.i,rock.j)]===1)this.occ[Le(rock.i,rock.j)]=0
 rock.i=i;rock.j=j;rock.key=this.key("rock",i,j);rock.mesh.position.copy(p);this.things.set(rock.key,rock);this.occ[Le(i,j)]=1;break search
 }}
 this.align27?.()''')
 sub('t.add(f),l(u,i,.25,.25);const p=n.x+h*2.2','t.add(f),l(u,i-.26,.32,.61);const p=n.x+h*2.2')
 sub('if(this.interior?.kind==="musee"&&this.pos.x-dt.x>35)','if(this.interior?.kind==="musee"){this.scene.background.set(0x16333f);this.scene.fog.color.set(0x16333f)}if(this.interior?.kind==="musee"&&this.pos.x-dt.x>35)')
 sub('i=Math.max(_e(t.x0,t.z0),_e(t.x1,t.z1))+.08,s=gx(n)','i=Math.max(_e(t.x0,t.z0),_e(t.x1,t.z1),(yn((t.x0+t.x1)/2,(t.z0+t.z1)/2)?.y??-5)+.045)+.08,s=gx(n)')
 script=D/(mode+'29.mjs')
 script.write_bytes(s.split('<script type="module">')[1].split('</script>')[0].encode())
 subprocess.run(['node','--check',str(script)],check=True)
 assert f.read_bytes()==src.read_bytes() or f.read_bytes()==(D/('last29'+mode)).read_bytes()
 files[f]=(s.encode(),mode)
for f,(s,mode) in files.items():
 (D/('last29'+mode)).write_bytes(s)
 f.write_bytes(s)
 print(f,len(s))
