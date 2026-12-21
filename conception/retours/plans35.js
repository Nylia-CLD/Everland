 /* plans35 : aperçu des plans de construction (rampe, pont, bâtiments). 1) fantôme bleu transparent qui suit le joueur et se cale ; 2) Espace = aperçu réaliste + question avant de construire. */
 startPlan35(item){
  this.ui.closeAll();this.cancelPlacing()
  this.placing={kind:"plan35",plan:item==="plan_pont"?"pont":"rampe",item}
  this.ghostKey="";this.ui.setHint("✋ Avance vers l'endroit où construire · Échap pour annuler");this.ui.refresh()
 }
 planTarget35(){
  const pl=this.placing
  if(pl.kind==="build")return{build:this.buildTarget()}
  return pl.plan==="pont"?this.bridgeTarget35():this.rampTarget35()
 }
 grid35(){
  const sx=Math.sin(this.facing),sz=Math.cos(this.facing),ax=Math.abs(sx)>=Math.abs(sz),rot=this.placing?.rot35||0
  const base=ax?(sx>0?Math.PI/2:-Math.PI/2):(sz>0?0:Math.PI),ang=base+rot*Math.PI/180
  const dir=rot?new R(Math.sin(ang),0,Math.cos(ang)):ax?new R(Math.sign(sx),0,0):new R(0,0,Math.sign(sz))
  const cell=qn(this.pos.x,this.pos.z),mid=bn(cell.i,cell.j),uv=Dh(this.pos.x,this.pos.z)
  /* droit : axe sur une ligne de la grille (2 cases de large) ; en biais : départ et arrivée sur des coins de cases ; échelles : centre de la case */
  const line=rot?{u:Math.round(uv.u),v:Math.round(uv.v)}:ax?{u:cell.i+.5,v:Math.round(uv.v)}:{u:Math.round(uv.u),v:cell.j+.5}
  return{dir,ax,rot,cell,at:new R(mid.x,this.pos.y,mid.z),line}
 }
 rotPlan35(back){
  const pl=this.placing;if(!pl||pl.kind!=="plan35"||pl.wait35)return
  let rot=(pl.rot35||0)+(back?-15:15);if(rot>45)rot-=90;if(rot<=-45)rot+=90
  pl.rot35=rot;this.ghostKey="";this.sfx.play("pop");this.ui.toast(rot?"Angle : "+(rot>0?"+":"")+rot+"°":"Bien droit")
 }
 rampTarget35(){
  const grid=this.grid35(),here=grid.line,du=grid.dir.x,dv=-grid.dir.z,base=Js(here.u,here.v),hAt=k=>Js(here.u+du*k,here.v+dv*k)
  let edge=-1,sign=0
  for(let k=.3;k<=5;k+=.1){const cur=hAt(k);if(Math.abs(cur-base)>.7){edge=k;sign=Math.sign(cur-base);break}}
  if(edge<0)return{why:"Mets-toi face à une falaise (en bas ou en haut), assez près"}
  let far=edge,near=edge
  {let prev=hAt(edge);for(let k=edge+.1;k<=edge+5;k+=.1){const cur=hAt(k);if(Math.abs(cur-prev)<.004){far=k;break}prev=cur;far=k}}
  {let prev=hAt(edge);for(let k=edge-.1;k>=edge-5;k-=.1){const cur=hAt(k);if(Math.abs(cur-prev)<.004){near=k;break}prev=cur;near=k}}
  const a0=sign>0?Math.floor(near-.8):Math.ceil(far+.8),a1=sign>0?Math.ceil(far+.55):Math.floor(near-.55),snap=pt=>grid.rot?{u:Math.round(pt.u),v:Math.round(pt.v)}:pt
  const low=snap({u:here.u+du*(a0-sign*.3*!!grid.rot),v:here.v+dv*(a0-sign*.3*!!grid.rot)}),high=snap({u:here.u+du*(a1+sign*.3*!!grid.rot),v:here.v+dv*(a1+sign*.3*!!grid.rot)}),hl=Js(low.u,low.v),hh=Js(high.u,high.v),rise=hh-hl
  const ramp={u0:+low.u.toFixed(2),v0:+low.v.toFixed(2),u1:+high.u.toFixed(2),v1:+high.v.toFixed(2),w:1.8,h0:0,h1:0}
  if(rise<1.1||rise>1.95)return{why:"Une rampe relie deux niveaux qui se touchent : choisis une falaise d'un seul étage"}
  const grassy=(u,v)=>{const ci=Math.floor(u),cj=Math.floor(v);return ht(ci,cj)&&!Oo(Le(ci,cj))&&We[Le(ci,cj)]!=="sand"}
  if(!grassy(low.u,low.v)||!grassy(high.u,high.v))return{why:"Il faut de l'herbe en bas et en haut de la rampe",ramp}
  const len=Math.hypot(high.u-low.u,high.v-low.v),au=(high.u-low.u)/len,av=(high.v-low.v)/len,pu=-av,pv=au
  for(const side of[-1.3,-.65,.65,1.3]){
   const lu=low.u+pu*side,lv=low.v+pv*side,tu=high.u+pu*side,tv=high.v+pv*side
   if(Math.abs(Js(lu,lv)-hl)>.3||Math.abs(Js(tu,tv)-hh)>.3||!grassy(lu,lv)||!grassy(tu,tv))return{why:"Pas assez de place : il faut un morceau de falaise bien droit",ramp}
  }
  for(const other of wl())if(Math.hypot((other.u0+other.u1)/2-(low.u+high.u)/2,(other.v0+other.v1)/2-(low.v+high.v)/2)<5.5)return{why:"Il y a déjà une rampe juste à côté",ramp}
  for(let k=-.3;k<=len+.3;k+=.4)for(let side=-1;side<=1;side+=.5){const cu=Math.floor(low.u+au*k+pu*side),cv=Math.floor(low.v+av*k+pv*side);if(ht(cu,cv)&&this.island.occ[Le(cu,cv)])return{why:"Quelque chose gêne ici (arbre, rocher, objet ou bâtiment)",ramp}}
  return{ramp}
 }
 bridgeTarget35(){
  const grid=this.grid35(),dir=grid.dir,from=bn(grid.line.u-.5,grid.line.v-.5);let wet=-1
  for(let k=.4;k<=9;k+=.2){
   const x=from.x+dir.x*k,z=from.z+dir.z*k,wat=yn(x,z);if(wat&&wat.kind==="mer")break
   if(wat&&wet<0)wet=k
   if(!wat&&wet>=0){
    const t0=Math.max(0,Math.floor(wet-.5)),t1=Math.ceil(k+.5),snap=v=>grid.rot?new R(Math.round(v.x-oi)+oi,0,Math.round(v.z+ai)-ai):v
    const start=snap(new R(from.x+dir.x*t0,0,from.z+dir.z*t0)),end=snap(new R(from.x+dir.x*t1,0,from.z+dir.z*t1))
    if(Math.abs(_e(end.x,end.z)-_e(start.x,start.z))>.5||yn(end.x,end.z)||yn(start.x,start.z))break
    return{bridge:{x0:+start.x.toFixed(2),z0:+start.z.toFixed(2),x1:+end.x.toFixed(2),z1:+end.z.toFixed(2)}}
   }
  }
  return{why:"Mets-toi au bord d'une rivière, face à l'autre rive"}
 }
 tint35(obj,color,opacity,onTop){
  const mat=new on({color,transparent:!0,opacity,depthWrite:!onTop,depthTest:!onTop})
  let order=20
  obj.traverse(part=>{if(part.isMesh){part.material=onTop?mat.clone():mat;part.castShadow=!1;part.receiveShadow=!1;if(onTop){part.renderOrder=order;if(order++>20)part.material.color.offsetHSL(0,0,.15)}}})
  obj.userData.base35=opacity
  return obj
 }
 rampShape35(len,rise,width,real){
  const grp=new W,geo=new zt(width,rise+.12,len),pos=geo.attributes.position
  for(let k=0;k<pos.count;k++){const z=pos.getZ(k),y=pos.getY(k);if(y>0)pos.setY(k,z<0?-(rise+.12)/2+.12:y)}
  geo.computeVertexNormals();const body=new O(geo,new Qe({color:11107406,roughness:1}));body.position.set(0,(rise+.12)/2-.12,len/2);grp.add(body)
  const count=Math.max(4,Math.round(len/.42))
  for(let k=0;k<count;k++){const frac=(k+.5)/count,slab=new O(new zt(width*.86,.08,len/count*.8),S(13221806,.85));slab.position.set(0,rise*frac+.02,len*frac);grp.add(slab)}
  return real?grp:this.tint35(grp,5944575,.5)
 }
 terrain35(){
  const ground=this.world.getObjectByName("terrain")
  if(ground){this.world.remove(ground);ground.geometry.dispose();ground.material.dispose()}
  this.world.add(g6(this.island.season,"normal"))
 }
 carve35(r){
  this.uncarve35()
  const len=Math.hypot(r.u1-r.u0,r.v1-r.v0),au=(r.u1-r.u0)/len,av=(r.v1-r.v0)/len,h0=Jr(r.u0,r.v0),h1=Jr(r.u1,r.v1)
  const save={Ot:Ot.slice(),vi:vi.slice(),Ur:Ur.slice()}
  const minU=Math.min(r.u0,r.u1)-3,maxU=Math.max(r.u0,r.u1)+3,minV=Math.min(r.v0,r.v1)-3,maxV=Math.max(r.v0,r.v1)+3
  for(let row=Math.max(0,Math.floor(minV*Ze));row<=Math.min(Et-1,Math.ceil(maxV*Ze));row++)for(let col=Math.max(0,Math.floor(minU*Ze));col<=Math.min(Be-1,Math.ceil(maxU*Ze));col++){
   const cu=col/Ze,cv=row/Ze;if(Y1(cu,cv))continue
   const along=(cu-r.u0)*au+(cv-r.v0)*av,across=Math.abs(-(cu-r.u0)*av+(cv-r.v0)*au)
   if(along<-1||along>len+1||across>r.w/2+1)continue
   const mix=(1-un(r.w/2,r.w/2+.55,across))*(1-un(0,.7,-along))*(1-un(0,.7,along-len));if(mix<=0)continue
   const old=Jr(cu,cv),target=Za(h0,h1,un(0,1,along/len)*.25+Math.max(0,Math.min(1,along/len))*.75),delta=Za(old,target,mix)-old,idx=row*Be+col
   Ot[idx]+=delta;vi[idx]+=delta;Ur[idx]=Math.max(Ur[idx],mix)
  }
  this.carved35=save;this.terrain35()
  const grp=rampDeco35(r)
  return grp
 }
 uncarve35(){
  const save=this.carved35;if(!save)return
  Ot.set(save.Ot);vi.set(save.vi);Ur.set(save.Ur);this.carved35=null;this.terrain35()
 }
 planMesh35(t,real){
  const pl=this.placing
  if(t.build){const m=this.realBuild35(t.build);return real?m:this.tint35(m,5944575,.5)}
  if(t.ramp&&real)return this.carve35(t.ramp)
  if(t.ramp){
   const r=t.ramp,p0=bn(r.u0-.5,r.v0-.5),p1=bn(r.u1-.5,r.v1-.5),y0=_e(p0.x,p0.z),y1=_e(p1.x,p1.z),len=Math.hypot(p1.x-p0.x,p1.z-p0.z)
   const m=this.rampShape35(len,y1-y0,r.w,!0);m.position.set(p0.x,y0,p0.z);m.rotation.y=Math.atan2(p1.x-p0.x,p1.z-p0.z);return this.tint35(m,t.why?16738922:5944575,t.why?.4:.5,!0)
  }
  if(t.bridge){
   const b=t.bridge,len=Math.hypot(b.x1-b.x0,b.z1-b.z0),m=gx(len)
   m.position.set((b.x0+b.x1)/2,Math.max(_e(b.x0,b.z0),_e(b.x1,b.z1),(yn((b.x0+b.x1)/2,(b.z0+b.z1)/2)?.y??-5)+.045)+.08,(b.z0+b.z1)/2)
   m.rotation.y=-Math.atan2(b.z1-b.z0,b.x1-b.x0);return real?m:this.tint35(m,5944575,.5)
  }
  const grp=new W
  if(pl.plan==="pont"){const m=gx(4);m.rotation.y=-Math.PI/2;grp.add(m);return this.tint35(grp,10466504,.22)}
  grp.add(this.rampShape35(2.6,1.5,1.8,!0));return this.tint35(grp,10466504,.25,!0)
 }
 realBuild35(s){
  const kind=s.kind;let m
  if(kind==="mairie")m=jh();else if(kind==="boutique")m=r6();else if(kind==="musee"){m=Rl();m.scale.setScalar(.75)}
  else if(kind==="tente")m=ym();else if(kind==="camping")m=Uh(this.island.season==="hiver"?5933792:15769680,0)
  else{const color=this.placing?.bkind==="house"?hh(this.net.me)%12:0,front=[..."house_"+this.net.me.replace(/[^a-zA-Z0-9]/g,"").slice(0,24)].reduce((g,c)=>g*31+c.charCodeAt(0)>>>0,7)%4;m=maison26(Gh(Ep[color%Ep.length],front),0,Ep[color%Ep.length],3)}
  if(kind==="mairie"||kind==="boutique"){const size=new an().setFromObject(m).getSize(new R);m.scale.multiplyScalar(x6()/Math.max(size.x,.1))}
  const grp=new W;grp.add(m);grp.position.copy(this.island.at(s.i0,s.j0,s.w,s.h));return grp
 }
 planStep35(){
  const pl=this.placing
  if(pl.wait35){if(!this.ui.blocking())this.planResume35();return!0}
  if(pl.kind!=="plan35")return!1
  const t=this.planTarget35(),key=(t.why||"")+(t.ramp||t.bridge?JSON.stringify(t.ramp||t.bridge):"x")
  if(key!==this.ghostKey){
   this.ghost&&this.scene.remove(this.ghost);this.ghost=this.planMesh35(t,!1);this.scene.add(this.ghost);this.ghostKey=key
   this.ui.setHint(t.why?"✋ "+t.why+" · R : tourner · Échap pour annuler":"✅ Bon emplacement ! Espace : voir le résultat en vrai · R : tourner · Échap : annuler")
  }
  if(this.ghost?.userData.base35){const glow=this.ghost.userData.base35*(.8+.25*Math.sin(performance.now()/260));this.ghost.traverse(part=>{if(part.isMesh)part.material.opacity=glow})}
  if(t.why&&!t.ramp){const f=this.front(pl.plan==="pont"?2.4:1.6);this.ghost.position.set(f.x,_e(f.x,f.z)+.02,f.z);this.ghost.rotation.y=this.facing}
  return!0
 }
 planLook35(grp,s){
  if(!this.placing?.item||s.why)return
  this.tint35(grp,5944575,.5)
  this.ui.setHint("✅ Bon emplacement ! Espace : voir le résultat en vrai · Échap : annuler")
 }
 planPlace35(){
  const pl=this.placing;if(pl.wait35)return
  const t=this.planTarget35();if(t.why)return this.refuse(t.why+".")
  this.planConfirm35(t)
 }
 planConfirm35(t){
  const pl=this.placing;if(!pl||pl.wait35)return
  this.real35&&this.scene.remove(this.real35)
  this.real35=this.planMesh35(t,!0);this.scene.add(this.real35);this.ghost&&(this.ghost.visible=!1)
  pl.wait35=!0;this.sfx.play("pop")
  const what=t.ramp?"la rampe":t.bridge?"le pont":"le bâtiment"
  this.ui.say("Aperçu",`Voilà à quoi ressemblera ${what} en vrai. On construit ici ?`,null,"happy",[["Oui, construire ici",()=>this.planCommit35(t)],["Non, je cherche ailleurs",()=>this.planResume35()],["Annuler le plan",()=>this.cancelPlacing()]])
 }
 planResume35(){
  this.real35&&(this.scene.remove(this.real35),this.real35=null);this.uncarve35()
  const pl=this.placing;if(!pl)return
  pl.wait35=!1;this.ghost&&(this.ghost.visible=!0);this.ghostKey=""
  if(pl.kind==="build")this.ui.setHint("✅ Bon emplacement ! Espace : voir le résultat en vrai · Échap : annuler")
 }
 planCommit35(t){
  const pl=this.placing;if(!pl)return
  this.real35&&(this.scene.remove(this.real35),this.real35=null);this.uncarve35();pl.wait35=!1
  if(t.build){pl.ok35=!0;this.ghost&&(this.ghost.visible=!0);this.place();return}
  if(!this.count(pl.item)){this.cancelPlacing();return this.ui.toast("Tu n'as plus ce kit dans ton sac.")}
  this.take(pl.item,1);this.cancelPlacing();this.sfx.play("fanfare");this.player.act("raise")
  if(t.ramp){const all=this.edits.ramps??{add:[],off:[]};this.net.edit("ramps",{add:[...all.add??[],{...t.ramp,id:"u"+Date.now().toString(36)}],off:all.off??[]});this.ui.toast("Nouvelle rampe construite ! 🪜",!0)}
  else{this.net.edit("bridge:"+Date.now().toString(36),t.bridge);this.ui.toast("Le pont est construit ! 🌉",!0)}
 }

