from pathlib import Path
import tempfile,subprocess
D=Path(tempfile.gettempdir())/'ile19qa'
files={}
for mode in ['TEST','jeu']:
 f=Path('Petite Ile a Deux - '+mode+'.html')
 src=D/('before22'+mode+'.html')
 if not src.exists():src.write_bytes(f.read_bytes())
 s=src.read_bytes().decode()
 def sub(x,y):
  global s
  assert x in s,x[:70]
  s=s.replace(x,y)
 def span(x,y,z):
  global s
  i=s.index(x);j=s.index(y,i+len(x));s=s[:i]+z+s[j:]
 sub('canStand(e,t,n,i){','''blocked22(x,z){
 for(let ob of this.objs.values()){
 if(!ob.mesh.visible||/rug|tapis|chemin|paves|dalle|paillasson/.test(ob.k))continue
 let b=ob.box22??=new an().setFromObject(ob.mesh),p=ob.mesh.position
 if(x<b.min.x-.09||x>b.max.x+.09||z<b.min.z-.09||z>b.max.z+.09)continue
 if(/arche|guirlande/.test(ob.k)&&Math.abs(ob.r%2?z-p.z:x-p.x)<(ob.r%2?b.max.z-b.min.z:b.max.x-b.min.x)*.285)continue
 return true
 }return false}
 canStand(e,t,n,i){if(this.blocked22(e,t))return{ok:false,y:0,swim:false};''')
 sub('this.objs.set(e,{id:e,k:t.k','r.updateWorldMatrix(true,true);this.objs.set(e,{id:e,k:t.k')
 sub('this.scene.remove(n.mesh);for(let u=0;u<n.w','this.anims=this.anims.filter(a=>{let b=a.o;while(b&&b!==n.mesh)b=b.parent;return !b});this.hives=this.hives.filter(h=>h!==n.mesh);this.scene.remove(n.mesh);for(let u=0;u<n.w')
 sub('obj:test_banc2",{k:"o_banc_parc",i:d-4,j:f-1,r:1','obj:test_banc2",{k:"o_banc_parc",i:d-4,j:f-1,r:3')
 sub('obj:test_banc3",{k:"o_banc_parc",i:d+3,j:f-1,r:3','obj:test_banc3",{k:"o_banc_parc",i:d+3,j:f-1,r:1')
 sub('ST_miel",{height:1.75','ST_miel",{height:2.2')
 sub('t==="x"&&this.carry&&this.decoStow()','t==="x"&&!e.repeat&&(this.carry?this.decoStow():this.stow22())')
 sub('decoStow(){','''stow22(){if(this.seat||this.placing||this.ui.blocking()||this.busy||this.fishing)return
 const target=this.decoTarget();if(!target||!["obj","furn"].includes(target.type))return this.ui.toast("Place-toi face à un meuble à ranger.")
 this.decoAction();if(this.carry)this.decoStow()}
 decoStow(){''')
 sub('this.useHive()||this.useLamp()', 'this.useHive()||this.fire22()||this.useLamp()')
 sub('useLamp(){','''front22(){if(this.interior)return null
 for(let d of [.52,.88,1.22,1.5]){let c=this.frontCell(d),o=this.island.objs.get(this.island.objAt.get(Le(c.i,c.j)));if(o)return o}return null}
 fire22(){let o=this.front22();if(!o||!/feu_de_camp|barbecue/.test(o.k))return false
 let key="fire22:"+o.id,on=this.edits[key]??!o.k.includes("barbecue"),cook=["carotte","mais","citrouille","sardine","pomme"].filter(x=>this.count(x)>0)
 let options=[[on?"Éteindre":"Allumer",()=>{this.doEdit(key,on?0:1);this.sfx.play("pop")}]]
 if(on&&o.k.includes("barbecue"))for(let id of cook)options.push(["Griller · "+tt(id).name,()=>{if(!this.count(id))return;this.take(id,1);if(!this.give("grillade22")){this.give(id);return}this.persist();this.player.act("raise");this.ui.toast("Grillade prête !")}])
 options.push(["Fermer",()=>{}]);this.ui.say(tt(o.k).name,on?(cook.length?"Le feu est prêt.":"Apporte une carotte, du maïs, une pomme, une citrouille ou une sardine."):"Le feu est éteint.",null,"smile",options);return true}
 useLamp(){''')
 sub('Gs=[Ee("peche"','Gs=[Ee("grillade22","Brochette grillée",450,"🍢","produit"),Ee("peche"')
 sub('r.rotation.y=-t.r*Math.PI/2,this.scene.add(r)', '''if(t.k.includes("barbecue")){let top=new an().setFromObject(r).max.y-c.y;for(let j=-1;j<=1;j++){let fire=ue(S(j?0xff862c:0xffdd52,.5,{emissive:0xff6200,emissiveIntensity:1}),j*.095,top+.035,0,.065,.13,.06);fire.name="flame";r.add(fire)}}
 r.rotation.y=-t.r*Math.PI/2,this.scene.add(r)''')
 sub('this.objs.set(e,{id:e,k:t.k','''let fires=[];r.traverse(q=>{if(/^flame|^fire/.test(q.name)||q.isPointLight)fires.push(q)});this.objs.set(e,{fires,id:e,k:t.k''')
 sub('animate(e){for(const t of this.falls)','''animate(e){for(let o of this.objs.values()){
 if(o.fires?.length)for(let f of o.fires)f.visible=!!(this.edits["fire22:"+o.id]??!o.k.includes("barbecue"))
 if(o.k.includes("buisson"))o.mesh.rotation.z=.022*Math.sin(e*1.35+o.i)
 }for(const t of this.falls)''')
 sub('const n=!this.island.edits["lampoff:"+t];return this.doEdit("lampoff:"+t,n?1:null)','const n=this.island.lamps.find(l=>l.id===t).light.intensity>0;return this.doEdit("lampoff:"+t,n?1:2)')
 sub('const n=!!this.island.edits["lampoff:"+t.id],i=!n&&e>.35;t.light.intensity=i?9*(window.__lampMult??1)*Math.min(1,(e-.35)*3):0','const state=this.island.edits["lampoff:"+t.id],n=state===1,i=!n&&(state===2||e>.35);t.light.intensity=i?7*(window.__lampMult??1)*(state===2?1:Math.min(1,(e-.35)*3)):0')
 sub('u==="lamp"&&h.isMesh&&l.push(h)','u==="lamp"&&h.isMesh&&(h.material=h.material.clone(),l.push(h))')
 sub('e!==this.hint&&(this.hint=e,this.ui.setHint(e)','''if(!this.interior&&!this.deco&&!this.seat){const obj=this.front22();if(obj)e=(/banc|pique_nique|tabouret/.test(obj.k)?"Espace · S’asseoir   ":/lampadaire|guirlande|feu_de_camp|barbecue/.test(obj.k)?"Espace · Utiliser   ":"")+"X · Ranger   M · Déplacer"}e!==this.hint&&(this.hint=e,this.ui.setHint(e)''')
 sub('v&&v.kind==="mer"&&!this.island.canStand(b.x','v&&v.kind==="mer"&&!this.island.decks.some(d=>this.pos.x>d.x0-1&&this.pos.x<d.x1+1&&this.pos.z>d.z0-1&&this.pos.z<d.z1+1)&&!this.island.canStand(b.x')
 sub('a/6e4%lh','a/36e4%lh')
 sub('s<Math.min(14,o*.3)||o-s<5','s<Math.min(15,o*.4)||o-s<Math.min(11,o*.34)')
 span('this.dock.insertAdjacentHTML("beforebegin",','this.dock.append(t)','''this.dock.insertAdjacentHTML("beforebegin",`<button aria-label="Téléphone (T)" class="tel22" style="position:fixed;left:18px;top:17px;width:62px;height:62px;border:4px solid #fff4d8;border-radius:50%;background:#76c8b3;color:white;box-shadow:0 4px #74563855;cursor:pointer;pointer-events:auto">${at("phone",34)}<b style="position:absolute;right:-6px;bottom:-4px;padding:2px 6px;border-radius:9px;color:#68472a;background:#fff2d6">T</b></button>`),this.dock.previousElementSibling.onclick=()=>this.togglePhone(),''')
 sub('</style></head>','.ui.modal .tel22,.ui.talking .tel22{display:none}</style></head>')
 sub('r("Mon téléphone",sections.map','''r("Mon téléphone",`<button class="btn" data-app="catalogue22">Catalogue · ${Gs.length} objets</button> <button class="btn" data-app="keys22">Touches</button>`+sections.map''')
 sub('if(e==="carte"){this.pageCount','''if(e==="keys22"){r("Commandes","<p><b>I</b> Sac · <b>Tab</b> Outils · <b>T</b> Téléphone</p><p><b>Espace</b> Interagir, acheter ou s’asseoir</p><p><b>X</b> Ranger le meuble devant soi</p><p><b>M</b> Aménager · <b>Espace</b> Prendre ou poser · <b>R</b> Tourner · <b>Échap</b> Annuler</p><p>En boutique, vise un objet central et appuie sur Espace. Bastien rachète les objets et vend des plans. Lison vend les graines.</p>");return}
 if(e==="catalogue22"){let page=0,all=[...Gs].sort((a,b)=>(a.kind==="furniture"?0:1)-(b.kind==="furniture"?0:1)||a.name.localeCompare(b.name,"fr")),draw=()=>{let max=Math.ceil(all.length/9);r("Catalogue",`<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">${all.slice(page*9,page*9+9).map(x=>`<div class="card" style="font-size:12px;padding:4px">${Ls(x.id)}<b>${Mt(x.name)}</b></div>`).join("")}</div><button class="btn prev22">‹</button> ${page+1} / ${max} <button class="btn next22">›</button>`);this.panel.querySelector(".prev22").onclick=()=>{page=(page+max-1)%max;draw()};this.panel.querySelector(".next22").onclick=()=>{page=(page+1)%max;draw()}};draw();return}
 if(e==="carte"){this.pageCount''')
 sub('A.position.set(7.5,1.9,5.6+.47),s.add(A)','A.position.set(7.5,2.52,5.09),s.add(A);for(let x of [6.8,8.2])s.add(J(l,x,.84,5.06,.027,1.68))')
 sub('g.position.set(t+i/2+.02,1.85,n),g.rotation.y=Math.PI/2,a.add(g),a.add(j(S(9067062,.7),t+i/2,1.85,n,.03,.26,.94))','g.position.set(t,1.97,n+.19),a.add(g)')
 sub('label:`${tt(g).name} — ${tt(g).price} Poufs`','label:`Acheter ${tt(g).name} · ${tt(g).price} Poufs`')
 sub('h-.08,h+.08,.6,s+.35,2,l*9+4,[16747188,16765498],.5','h-.12,h+.12,.6,s+.35,4,l*9+4,[16747188,16765498,16777215],.85')
 sub('const a=new W,e=tc("#d2a06c","#a8764a",10);e.repeat.set(3.2,2.5)','const a=new W,e=tc("#cd965e","#8d5736",12);e.repeat.set(2,2)')
 sub('b,-1.8,v,.15,1.8,.15,10','b,-3,v,.31,3,.32,12')
 sub('v.repeat.set(1,3);const y=new O(new zt(1.6','v.repeat.set(1,2);for(let z=6.1;z<11;z+=.25){b.add(j(S(0x714628),1.1,.082,z,1.6,.006,.014));for(let x of [.51,1.69])b.add(J(S(0x583f30),x,.082,z+.105,.015,.006))}const y=new O(new zt(1.6')
 sub('n.position.set(-1.2,.09,-1)','n.position.set(-.6,.09,-1)')
 sub('h(-1.2,-1,2.8,1.9)','h(-.6,-1,2.8,1.9)')
 sub('new R(c-1.2,.24,r+.8+.7)','new R(c-.6,.24,r+.8+.7)')
 sub('value="Petite Île à Deux"></label><button','''value="Petite Île à Deux"></label><select class="btn" aria-label="Drapeau" id="flag22"><option value="0">🌊 Vague turquoise</option><option value="1">☀️ Soleil corail</option><option value="2">🌲 Sapin émeraude</option><option value="3">🌙 Lune indigo</option></select><button''')
 sub('e.remove(),a({seed:t[i],name:o})','let flag22=Number(e.querySelector("#flag22").value);e.remove(),a({seed:t[i],name:o,flag22})')
 sub('t&&this.setSharedState(t)}setSharedState','if(t)this.setSharedState(t);if(this.shared.flag22==null&&e.flag22!=null){this.shared.flag22=e.flag22;this.pushShared()}}setSharedState')
 sub('e.kind==="mairie"?t=Lp()','e.kind==="mairie"?t=Lp(false,this.shared.flag22??0)')
 sub('function Lp(a=!1){','function Lp(a=!1,flag22=0){')
 span('const f=j(S(d<0?15757407:4881112','}for(const d of[-1,1]){const f=is(1.3','''const f=is(.79,.58,256,(ctx,w,h)=>{ctx.fillStyle=["#188f99","#da6550","#397953","#52579d"][flag22];ctx.fillRect(0,0,w,h);ctx.fillStyle="#ffefab";ctx.font="bold "+Math.floor(h*.72)+"px Georgia";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(["≋","☀","♠","☾"][flag22],w/2,h/2)});f.position.set(d*2.15,2,-3.6);e.add(f)''')
 sub('this.ui.chooseIsland(i=>this.buyTrip(i))','this.buyTrip(this.random22())')
 sub('buyTrip(e){','''random22(){let season=ja(),hour=Lr().h,pool=[];for(let t of Lm){if(t.id==="givree"&&season!=="hiver"||t.id==="champignons"&&season!=="automne")continue;let w=({bambou:4,tropicale:hour>=18?2:4,fleurs:season==="printemps"?6:3,fossiles:1,champignons:3,givree:3})[t.id]||1;for(let j=0;j<w;j++)pool.push(t)}return pool[Math.floor(Math.random()*pool.length)]}
 buyTrip(e){''')
 sub('Partir en voyage",()=>this.buyTrip','Île surprise · 800 Poufs",()=>this.buyTrip')
 sub('const t=new Date,i=["fleuriste","tisserande","colporteur"][(t.getDate()+t.getMonth())%3];if((t.getDate()+this.seed)%2===0)','''const t=new Date,i=t.getDay()===0?"navets":["fleuriste","tisserande","colporteur","maraicher","plans","antiquaire"][Math.floor(e()*6)];if(i==="navets"?t.getHours()>=6&&t.getHours()<13:e()<.8)''')
 sub('c=i==="fleuriste"?"Capucine la fleuriste"','c=i==="navets"?"Ninon · Navets":i==="maraicher"?"Émile · Verger":i==="plans"?"Alix · Plans":i==="antiquaire"?"Mona · Art":i==="fleuriste"?"Capucine la fleuriste"')
 sub('const u=i==="fleuriste"?["graine_rose"','const u=i==="navets"?["navet","graine_navet"]:i==="maraicher"?Gs.filter(x=>x.kind==="fruit"||x.id.startsWith("graine_")).map(x=>x.id):i==="plans"?Gs.filter(x=>x.id.startsWith("plan_")).map(x=>x.id):i==="antiquaire"?Gs.filter(x=>/statue|tableau|picture|peinture/.test(x.id+x.name.toLowerCase())).map(x=>x.id):i==="fleuriste"?["graine_rose"')
 sub('d=[];for(;d.length<Math.min(5,u.length);){const f=u[Math.floor(e()*u.length)];d.includes(f)||d.push(f)}this.merchant','d=[...new Set(u)].filter(x=>Gs.some(y=>y.id===x)).map(x=>[x,e()+(this.count(x)?2:0)]).sort((a,b)=>a[1]-b[1]).slice(0,5).map(x=>x[0]);this.merchant')
 sub('}[e.kind],i=()=>[...e.stock.map','}[e.kind]??"Voici mes trouvailles du jour !",i=()=>[...e.stock.map')
 sub('t=14,n=60,i=-60,s=5','t=14,n=84,i=-60,s=5')
 sub('c(-47,-32,-8,8),c(28,n-24','c(-47,-35,-8,8),c(28,n-48')
 sub('Hs(25,t,[1985126','Hs(28,t,[1985126')
 sub('A.position.x=-19.5','A.position.x=-21')
 sub('c(-32,-7,6.2,8)','c(-35,-7,6.55,8)')
 sub('Q(-15.3,4.7,10.8,1.85','Q(-15.3,3.8,10.8,1.6')
 sub('for(const F of[2.45]){const V=atelierIle','for(const F of[-2.2]){const V=atelierIle')
 sub('c(tx-5,tx+5,z-2.27,z+2.27)','''c(tx-5,tx+5,z-2.27,z+2.27)
 if(side===1){e.add(j(steel,-26.7,.013,0,10,.024,3.28));for(let q of [-1,1])e.add(j(light,-26.7,.03,q*1.41,10,.012,.08));let pane=Qt("Belvédère · Retour au hall",2.4);pane.rotation.y=Math.PI/2;pane.position.set(-34.82,2.4,0);e.add(pane);r.spots.push({x:-34,z:0,r:.84,kind:"stairs",manual22:true,label:"Retourner au hall",data:{x:-5.5,z:0,txt:"Hall du musée"}})}''')
 sub('const Ce=Hs(52,t,[15919836,14997698,"stripes"],[13150332,11570788],6,!1);Ce.position.x=n+2','const Ce=Hs(76,t,[0xcebc9c,0xc0ad8e,"stripes"],[0xa88460,0x966d50],6,!1);Ce.position.x=n-10')
 sub('x:n-22.15','x:n-46.15')
 sub('const F=n-23.9','const F=n-47.9')
 sub('x:n-23.3','x:n-47.3')
 sub('L.position.set(4,.3,-4.9)','L.position.set(4.44,.3,-4.62)')
 sub('4,0,-4.9,4.6,.3,1.8,.04)),c(1.7,6.3,-5.9,-3.9)','4.44,0,-4.62,4.38,.3,1.85,.04)),c(2.25,6.63,-5.55,-3.69)')
 sub('r:.8,kind:"stairs",label:"Entrer dans le jardin','r:.5,manual22:true,kind:"stairs",label:"Entrer dans le jardin')
 sub('kind:"stairs",label:"Retour au musée"','kind:"stairs",manual22:true,label:"Retour au musée"')
 sub('n.spots.filter(c=>c.kind==="stairs")','n.spots.filter(c=>c.kind==="stairs"&&!c.manual22)')
 sub('if(i.kind==="stairs")return this.takeStairs(i.data)','if(i.kind==="stairs")return i.manual22&&Math.hypot(this.pos.x-dt.x-i.x,this.pos.z-dt.z-i.z)>1.05?this.ui.toast("Approche-toi de la porte."):this.takeStairs(i.data)')
 sub('this.pos.copy(n),this.player.root.position.copy(n),this.facing=0,this.moveAnim','this.pos.copy(n),this.player.root.position.copy(n),this.facing=0,this.player.root.rotation.y=0,this.camYaw=0,this.moveAnim')
 sub('e.add(j(h,27.85,1.3,0,.14,2.6,2.3))','e.add(j(S(0x507765),27.94,2.5,0,.11,5,14),j(h,27.85,1.3,0,.14,2.6,2.3))')
 sub('const oe=n-21.5+V*3.6,ne=6.1','const oe=n-44+V*3.15,ne=4.96')
 sub('Ie.scale.setScalar(1.05)','Ie.scale.setScalar(["moai","olmeque","victoire","guerrier"].includes(F)?1.35:1.05)')
 sub('new ts(16773336,12,14,1.6)','new ts(0xffe6bf,7,14,1.6)')
 sub('new zt(a+.4,i,.2),h','new zt(a-.015,i,.2),h')
 sub('new zt(.2,i,e+.2),f','new zt(.2,i,e-.015),f')
 sub('const ge=Qt("Galerie des fossiles",3.6);','''if(kt("SKEL_diplo")){
 let long=Ea("SKEL_diplo");long.position.set(48.9,.31,-3.65);e.add(long,_(Xe,48.9,0,-3.65,20.1,.24,3,.12),_(H,48.9,.24,-3.65,19.94,.07,2.91,.1));c(38.85,58.95,-5.15,-2.15);
 r.spots.push({x:49,z:-1.55,r:2,kind:"exhibit",label:"Diplodocus · Sa longue queue équilibre son cou. Reconstitution stylisée."})
 }
 for(let [x,z,w] of [[0,-6.87,13.8],[17.46,-6.87,20.7],[74,-6.87,75.6]]){
 for(let [y,mat,th] of [[.25,H,.46],[.51,xe,.055],[3.82,H,.18],[3.96,xe,.055]])e.add(j(mat,x,y,z,w,th,.12))
 for(let i=1;i<w/3;i++)e.add(j(H,x-w/2+i*3,2.13,z,.075,3.24,.083))}
 for(let x of [44,53,66,79,91,103]){let strip=J(S(0xb78a52),x,.008,0,.72,.01,.72,8);e.add(strip,J(S(0x425960),x,.02,0,.61,.009,.61,8));for(let h=0;h<8;h++)e.add(j(xe,x+Math.sin(h*.785)*.29,.032,Math.cos(h*.785)*.29,.045,.009,.42)).children.at(-1).rotation.y=h*.785}
 const ge=Qt("Galerie des fossiles",3.6);''')
 sub('const u=new Bt(o);return u.colorSpace=ct,Vf.set(i,u)','''r.save();r.lineCap="round";for(let k=0;k<11;k++){let y=8+k*24;r.strokeStyle="rgba(44,29,25,.52)";r.lineWidth=2.2;r.beginPath();r.moveTo(0,128);r.quadraticCurveTo(104,104+k*5,256,y);r.stroke();r.strokeStyle="rgba(255,244,184,.4)";r.lineWidth=.85;r.stroke()}for(let d=0;d<1500;d++){r.fillStyle=d%2?"#fff4bf35":"#2d25411f";r.fillRect((d*17.64)%256,128+127*Math.sin(d*1.65),1.25,1.8)}r.restore();const u=new Bt(o);return u.colorSpace=ct,Vf.set(i,u)''')
 sub('for(let p of [-1,1])box(wood,x+p*.78,1.94,-6.31,.063,2,.07)','')
 sub("bench(atelierIle('diner',1.74,0x317776)","bench(atelierIle('rondins',1.74)")
 sub('box(wood,4.45,.79,-4.34,2.42,1.58,.24)','box(wood,4.45,.94,-4.34,2.42,1.26,.15);for(let x of [3.32,5.58]){box(dark,x,.8,-4.34,.075,1.6,.1);box(wood,x,.045,-4.34,.19,.09,.55)}')
 sub('for(let [t,h] of [[1.05,.236],[-1.1,.16]])put(j(blue,h/2*Math.sin(t),.406+h/2*Math.cos(t),.112,.022,h,.014)).rotation.z=-t','''for(let [period,h] of [[1,.236],[12,.16]]){let hub=new W;hub.position.set(0,.406,.112);hub.add(j(blue,0,h/2,0,.022,h,.014));hub.name="aiguille22";hub.userData.period=period;g.add(hub)}''')
 sub('this.island.animate(this.t),this.interior?.animate20','''this.island.animate(this.t);if(this.interior&&this.interior.clock22!==Math.floor(this.t)){this.interior.clock22=Math.floor(this.t);let hour=Lr().h;this.interior.group.traverse(o=>{if(o.name==="aiguille22")o.rotation.z=-hour*Math.PI*2/o.userData.period})}this.interior?.animate20''')
 import base64
 p=s.index('base64,',s.index('skel:"data:model/gltf'))+7
 s=s[:p]+base64.b64encode(Path("blender/galerie22.glb").read_bytes()).decode()+s[s.index('"',p):]
 span('if(e==="crepi"){for(const M of[-s/2','const g=({bois:1.04','''for(const side of [-1,1])Nt(n,h,side*1.41,1.195,c+.013,.085,1.79,.04);''')
 sub('l=cp[e][Math.floor(i()*cp[e].length)],h=S(e==="bois"?16775406:e==="crepi"?6964784:15919832,.7)','l=({bois:0xdcb98a,pierre:0xd6c6ae,crepi:0xffe6c2,briques:0xdfb9a4})[e],h=S(0xffe9bd,.78)')
 sub('function Hx(a,e,t=0){','function Hx(a,e,t=0){a=new fe(a).lerp(new fe(0x826957),.28).getHex();')
 sub('new Ft(.16,.035,8,20),h','new Ft(.24,.038,8,32),h')
 sub('new Jn(.15,20),S(10143964','new Jn(.236,32),S(10143964')
 span('const v=[3832458,9058874','const y=[5937802','''const door22=(width,depth,z,mat)=>{let path=new Zt;path.moveTo(-width,0);path.lineTo(width,0);path.lineTo(width,.91);path.absarc(0,.91,width,0,Math.PI,false);path.closePath();let door=new O(new ri(path,{depth,bevelSize:.014,bevelThickness:.012,bevelSegments:2,curveSegments:18}),mat);door.position.set(0,.29,c+z);n.add(door)}
 door22(.474,.06,.008,h);door22(.39,.038,.076,S(0x77452f))
 for(let i=-2;i<=2;i++){let x=i*.132,H=.91+Math.sqrt(.39**2-x*x);Nt(n,S(0x57321e),x,.29+H/2,c+.132,.009,H,.006)}
 n.add(ue(S(0xe4aa51,.25),.25,.84,c+.174,.049))
 for(let [radius,zz,col] of [[.167,.14,0xecc68b],[.131,.15,0x446d78]]){let win=new O(new Jn(radius,24),S(col));win.position.set(0,1.245,c+zz);n.add(win)}
 ''')
 span('C)for(const P of[-1,1]){const L=new W;Nt(L,S(y','z&&(Nt(I,S(10115638','false){}')
 sub('0,0,.012,.52,.56,.03','0,0,.034,.52,.56,.025')
 sub('0,0,.035,.035,.56,.02','0,0,.055,.035,.56,.018')
 sub('0,0,.035,.52,.035,.02','0,0,.056,.52,.035,.018')
 sub('n.add(Em(a,1.76,1.88));for(const sign','void 0;for(const sign')
 span(' const roof=Nt(n,S(a),0,1.746',';for(const M of[-1,1])n.add(_a(M*1.5','')
 sub('this.island.animate(this.t);if(this.interior','''this.island.animate(this.t);if(!this.interior&&this.fc%32===2){for(let building of this.island.buildings)if(building.kind==="house"){let on=building.villager?this.isHome(building.villager):this.isNight();if(building.lit22!==on){building.lit22=on;building.group.traverse(o=>{if(o.name==="vitre"){o.material=o.material.clone();o.material.emissive.setHex(0xffbf55);o.material.emissiveIntensity=on?1.1:0;o.material.color.setHex(on?0xffdda1:0x567985)}})}}}if(this.interior''')
 sub('for(let o of this.objs.values()){\n if(o.fires','''for(let a of this.things.values())if(a.type==="tree"&&Math.abs(a.mesh.rotation.z)<.03)a.mesh.rotation.z=.009*Math.sin(e*1.23+a.i*.6+a.j*.41)
 for(let o of this.objs.values()){
 if(o.fires''')
 sub('Gs=[Ee("grillade22"','''Gs=[Ee("citron","Citron",180,"🍋","fruit",{color:0xf9d43d,plant:"tree"}),Ee("graine_chou","Graines de chou",135,"🌱","misc",{plant:"veg",color:0x90ba63}),Ee("chou","Chou",245,"🥬","food",{color:0x8ab35e}),Ee("graine_canne","Bouture de canne à sucre",180,"🌱","misc",{plant:"veg",color:0xb1b946}),Ee("canne","Canne à sucre",260,"🌾","food",{color:0xb2be48}),Ee("grillade22"''')
 sub('const Mp={carotte:', 'const Mp={chou:{name:"Chou",c:0x96ba66,leaf:0x538943,shape:"round"},canne:{name:"Canne à sucre",c:0xd0b660,leaf:0x90ac41,shape:"tall"},carotte:')
 sub('const o=e===2;if(t.shape==="root")','''const o=e===2;if(a==="canne"){for(let x of [-.135,0,.135]){let h=(x===0?1.15:.83)*(o?1:.45);n.add(J(S(0xadc354),x,0,x,.044,h,.033));for(let i=1;i<5;i++)n.add(J(S(0x7d9139),x,i*h/5,x,.049,.022));for(let side of [-1,1])n.add(ue(s,x+side*.095,h+.07,x,.039,.21,.03)).children.at(-1).rotation.z=-side*.64}return n}if(a==="chou"&&o){for(let i=0;i<13;i++){let u=i*2.4,r=i*.016;n.add(ue(S(i<6?0xb0cb67:0x70a353),Math.cos(u)*r,.2-i*.006,Math.sin(u)*r,.115,.145,.09)).children.at(-1).rotation.y=-u}return n}if(t.shape==="root")''')
 sub('i=["peche","pomme","orange","poire"]','i=["peche","pomme","orange","poire","citron"]')
 sub('if(u&&(e!=="hiver"||i)&&kt("F_"+u))','if(u&&(u==="citron"||kt("F_"+u)))')
 sub('const g=mt("F_"+u),A=f.getWorldPosition','const g=u==="citron"?ue(S(0xffd333),0,0,0,.102,.136,.092):mt("F_"+u),A=f.getWorldPosition')
 sub('g.scale.setScalar(i?1.7:1.55),d.add(g)','g.scale.multiplyScalar(i?1.7:1.55),d.add(g)')
 sub('if(!e.data.fruit||this.island.season==="hiver"&&!this.theme)return!1','if(!e.data.fruit)return!1')
 sub('r=o==="coco"||o==="banane"?2:3','r=3')
 sub('n.data.kind==="stump"||n.data.kind==="palm"||n.data.kind==="banana")return;if(this.dropFruits(n)','n.data.kind==="stump")return;if(this.dropFruits(n)')
 sub('this.island.edits["lampoff:"+t.id],n=state===1,i=!n&&(state===2||e>.35)','this.island.edits["lampoff:"+t.id],obj=this.island.objs.get(t.id),fire=/barbecue|feu_de_camp/.test(obj?.k),n=state===1,i=fire?(this.island.edits["fire22:"+t.id]??!obj.k.includes("barbecue")):!n&&(state===2||e>.35)')
 sub('state===2?1:Math.min(1,(e-.35)*3)','state===2||fire?1:Math.min(1,(e-.35)*3)')
 sub('[[-6,-6.1],[6,-6.1],[-6,5.6]','[[-6,-6.1],[-6,5.6]')
 sub('re.position.set(F,V,oe),re.rotation.y=Ie,e.add(re)','''re.position.set(F,V,oe),re.rotation.y=Ie;re.add(j(S(0x71442b),0,0,-.045,ne,Ae,.071));e.add(re)''')
 sub('t.t+e*1.6','t.t+e*(t.slow?.61:1.6)')
 span('function np(){const a=new W;','function bx(a)', '''function paquet22(){let p=new W,gold=S(0xffcf56),rose=S(0xc94848);p.add(_(rose,0,-.16,0,.36,.28,.36,.028),_(S(0xe56451),0,.085,0,.397,.065,.397,.019),j(gold,0,0,0,.405,.324,.055),j(gold,0,0,0,.055,.326,.405));for(let a of [-1,1]){let bow=new O(new Ft(.068,.015,6,16),gold);bow.scale.y=.56;bow.rotation.z=a*.55;bow.position.set(.063*a,.204,0);p.add(bow)}return p}
 function np(){let b=new W;b.add(ue(S(0xef655e,.22),0,1,0,.425,.49,.425),ue(S(0xffdfca),-.176,1.22,.303,.045,.089,.025),J(S(0xffecd4),0,.17,0,.008,.42),paquet22());return b}''')
 sub('const s=tt(e),o=s0(e,s);o.scale','const s=tt(e),o=e==="cadeau"?paquet22():s0(e,s);o.scale')
 span('const t=np(),n=this.pos.z+','popBalloon(e=!1)', '''let route=null;for(let k=0;k<20;k++){let z=this.pos.z+(Math.random()-.5)*16,start=null;for(let x=this.pos.x-18;x<this.pos.x+18;x+=.5){let cell=this.island.cellAt(x,z);if(!cell||cell==="sea"){start=null;continue}start??=x;if(x-start>=9&&(!route||route.end-route.x<x-start))route={x:start,end:x,z,y:6}}}
 if(!route){this.balloonT=8;return}route.mesh=np();this.scene.add(route.mesh);this.balloon=route}
 if(this.balloon){let b=this.balloon;b.x+=e*.38;b.mesh.position.set(b.x,b.y+Math.sin(this.t*.9)*.25,b.z);b.mesh.rotation.z=Math.sin(this.t*.9)*.07;if(b.x>b.end||this.island.cellAt(b.x,b.z)==="sea"){this.scene.remove(b.mesh);this.balloon=null;this.balloonT=60+Math.random()*60}}}''')
 sub('const h=i0("coco",1.1);h.position.set(r.x+Math.cos(l*2.1)*.17,r.y-.16,r.z+Math.sin(l*2.1)*.17)','const h=i0("coco",1.62);h.position.set(r.x+Math.cos(l*2.1)*.35,r.y-.38,r.z+Math.sin(l*2.1)*.35)')
 sub('const t=Hs(9,7,[15259316,14205596,"stripes"],[9071178,8018492],3.2,!0)','const t=Hs(9,7,[0xc08557,0xba7c51,"plain"],[0xa66c46,0x875338],3.2,!0)')
 span('const i=is(2.2,1.3,256','const s=er();s.position.set(-3.8','''const cedar=S(0x653a2a),pine=S(0x355d4a),oak=S(0xbb8354),linen=S(0xffebbe)
 for(let k=0;k<13;k++){let y=.1+k*.245;t.add(j(k%2?oak:S(0xb37b50),0,y,-3.45,9,.232,.101));for(let v of [-1,1])t.add(j(k%2?oak:S(0xb37b50),v*4.44,y,0,.1,.232,7))}
 for(let x of [-4.3,-1.23,1.28,4.3])t.add(j(cedar,x,1.58,-3.28,.17,3.16,.19))
 let map=is(2.3,1.49,512,(c,w,h)=>{c.fillStyle="#dfebbd";c.fillRect(0,0,w,h);c.lineWidth=35;c.strokeStyle="#81b7c1";c.beginPath();c.moveTo(20,0);c.bezierCurveTo(180,80,-80,211,118,h);c.stroke();c.lineWidth=16;c.strokeStyle="#e1ae6d";c.beginPath();c.moveTo(270,h);c.lineTo(270,165);c.lineTo(414,165);c.lineTo(414,84);c.moveTo(270,165);c.lineTo(148,165);c.stroke()
 for(let x of [140,270,403])for(let y of [95,240]){c.beginPath();c.moveTo(x-31,y+12);c.lineTo(x,y-38);c.lineTo(x+31,y+12);c.fillStyle=y<150?"#9e5636":"#33745d";c.fill();c.fillStyle="#ffedba";c.fillRect(x-6,y-9,12,21)}
 for(let i=0;i<36;i++){c.fillStyle=["#567d46","#689658","#537859"][i%3];c.beginPath();c.arc(25+i*13,15+9*Math.sin(i),14,0,7);c.fill()}c.fillStyle="#644632";c.font="bold 23px Georgia";c.fillText("Accueil",287,h-21)})
 map.position.set(-2.72,1.98,-3.23);t.add(j(cedar,-2.72,1.98,-3.31,2.52,1.68,.105),map)
 let sign=Qt("Plan du camping",1.59);sign.position.set(-2.72,2.98,-3.18);t.add(sign)
 t.add(_(cedar,2.81,.06,-2.92,2.28,2.21,.68,.038),_(oak,2.81,2.26,-2.92,2.42,.095,.8,.04))
 for(let i of [-1,1]){t.add(j(oak,2.81+i*.5,1.14,-2.56,.94,2,.07),j(pine,2.81+i*.5,1.42,-2.509,.78,1.12,.038),ue(S(0xe4b365),2.81+i*.134,.85,-2.46,.06));for(let j1=0;j1<5;j1++)t.add(j(cedar,2.81+i*.5,.31+j1*.09,-2.51,.76,.019,.02))}
 n.solids.push({x0:1.6,x1:4,z0:-3.5,z1:-2.45});n.benches=[];''')
 span('const u=new W;u.add(_(S(5933674','u.position.set(c,0,l),u.rotation.y=h,u.name="seat_fauteuil"','''const u=bo("f_armchair_pillows").make();u.scale.setScalar(.85);u.userData.furn={id:"fauteuil"};n.benches.push(u);''')
 sub('t.add(_(S(9067062,.7),-2.2,0,-.9,.9,.42,.6,.04)),t.add(j(S(15260856,.8),-2.3,.43,-.9,.45,.01,.32))','t.add(J(cedar,-2.2,0,-.9,.28,.4),J(oak,-2.2,.4,-.9,.46,.085),J(linen,-2.2,.485,-.9,.089,.136))')
 sub('M6(){const a=new W,e=S','M6(){const a=new W;for(let i=0;i<8;i++){let wood=S(i%2?0xa35e37:0xb8764b);for(let x of [-1,1])a.add(j(wood,x*1.25,.25+i*.12,1.518,1.44,.113,.025))}const e=S')
 sub('if(i==="camping"&&s==="size")','if(i==="camping"&&(s==="size"||s==="style"))')
 sub('const o=S(9067062,.85),r=S(15259824,.9),c=S(6176290,.85),l=','const look22=this.edits["camping:style"]??0,o=S([9067062,0x784c35,0x315849][look22],.85),r=S([15259824,0xc49160,0xe5d5a5][look22],.9),c=S(6176290,.85),l=')
 sub('s.add(new O(new Hi(k,6,.016,5,!1),r))','if(look22===1){const bar=j(r,(p+M)/2,(E+v)/2+T,(m+w)/2,1.25,.124,.088);bar.rotation.y=-Math.atan2(w-m,M-p);s.add(bar)}else s.add(new O(new Hi(k,6,look22===2?.036:.021,5,!1),r))')
 sub('r.push(["Taille de l\'espace du camping"', '''r.push(["Style de clôture",()=>this.ui.say(i.name,"Quelle clôture souhaites-tu ?",n,"smile",["Corde naturelle","Lisses en bois","Vert sapin"].map((label,id)=>[label,()=>this.net.edit("camping:style",id)]))]),r.push(["Taille de l'espace du camping"''')
 sub('if(!ht(t+h,n+u))return"Hors de l\'île.";const d=Le(t+h,n+u)','''if(!ht(t+h,n+u))return"Hors de l'île.";let q22=bn(t+h,n+u);if(this.solids.some(b=>b.tag==="campPerimeter"&&q22.x>b.x0-.54&&q22.x<b.x1+.54&&q22.z>b.z0-.54&&q22.z<b.z1+.54))return"Éloigne cet objet de la clôture.";const d=Le(t+h,n+u)''')
 sub('t("camping:lvl",2),c&&','t("camping:lvl",2),e.buildCampArea(),c&&')
 sub('[-4+f*4,7],[-4+f*4,8],[7,f*3],[-5,f*3]','[-1+f*3,5],[-4+f*4,7],[-4+f*4,8],[7,f*3],[-5,f*3],[-6,f*3],[6,f*3]')
 sub('if(i==="bridge"){t&&!this.things.has(e)&&this.addBridge(e,t);return}', '''if(i==="bridge"){if(t?.removed22){let old=this.things.get(e);if(!old)return;this.scene.remove(old.mesh);this.things.delete(e);this.bridgeList=this.bridgeList.filter(b=>b.key!==e);for(let index of old.cells22||[])if(this.occ[index]===2){this.occ[index]=0;this.occY[index]=0}}else if(t&&!this.things.has(e))this.addBridge(e,t);return}''')
 sub('addBridge(e,t){const n=Math.hypot','addBridge(e,t){let cells22=new Set;const n=Math.hypot')
 sub('this.occ[A]=2,this.occY[A]','cells22.add(A),this.occ[A]=2,this.occY[A]')
 sub('type:"bridge",i:c.i,j:c.j,mesh:s,data:t','type:"bridge",cells22,i:c.i,j:c.j,mesh:s,data:t')
 sub('const target=this.decoTarget();if(!target','''if(!this.interior&&this.where==="home"){let b=this.island.bridgeList.find(b=>Math.min(Math.hypot(this.pos.x-b.x0,this.pos.z-b.z0),Math.hypot(this.pos.x-b.x0-b.dx*b.len,this.pos.z-b.z0-b.dz*b.len))<1.6);if(b&&!this.front22()){if(yn(this.pos.x,this.pos.z))return this.ui.toast("Remonte sur la rive.");return this.ui.say("Pont","Récupérer le pont en kit pour le placer ailleurs ?",null,"smile",[["Ranger",()=>{if(this.island.things.has(b.key)&&this.give("plan_pont"))this.net.edit(b.key,{removed22:true})}],["Annuler",()=>{}]])}}
 const target=this.decoTarget();if(!target''')
 sub('const bo=a=>o0.find','''function wheel22(){
 let root=new W,rotor=new W,blue=S(0x235065),red=S(0xc85845),cream=S(0xffe6b3),gold=S(0xe4aa51),cars=[]
 root.add(_(blue,0,0,0,4.52,.23,1.63,.085),_(gold,0,.23,0,4.38,.06,1.53,.04))
 for(let i of [-1,1])for(let z of [-.61,.61]){let leg=j(blue,.55*i,1.57,z,.135,2.88,.125);leg.rotation.z=i*.398;root.add(leg)}
 rotor.position.y=2.91;root.add(rotor)
 for(let z of [-.41,.41]){let ring=new O(new Ft(1.91,.068,8,56),red);ring.position.z=z;rotor.add(ring)}
 for(let i=0;i<10;i++){let a=i*Math.PI/5,x=1.91*Math.sin(a),y=1.91*Math.cos(a),pod=new W,m=S([0xb64238,0x37868c,0xebb446,0x6478a1,0x75a055][i%5])
 let spoke=j(cream,x/2,y/2,0,.058,1.91,.055);spoke.rotation.z=-a;rotor.add(spoke)
 pod.position.set(x,y,0);pod.add(_(m,0,-.55,0,.73,.265,.65,.082),_(cream,0,-.29,0,.746,.055,.67,.06),_(m,0,-.042,0,.77,.07,.7,.08))
 for(let sign of [-1,1])pod.add(j(blue,sign*.285,-.13,0,.035,.28,.05))
 rotor.add(pod);cars.push(pod)}
 rotor.add(ue(gold,0,0,0,.28,.28,.62));root.tick22=angle=>{rotor.rotation.z=angle;for(let p of cars)p.rotation.z=-angle};root.cars22=cars;return root}
 o0.push(et("o_roue22","Grande roue du port","🎡",12500,5,2,wheel22,"out"))
 const bo=a=>o0.find''')
 sub('if(o.fires?.length)','''if(o.mesh.tick22){if(!this.edits["pause22:"+o.id])o.angle22=(o.angle22||0)+Math.min(.08,Math.max(0,e-(o.prev22??e)))*.32;o.prev22=e;o.mesh.tick22(o.angle22||0)}
 if(o.fires?.length)''')
 sub('if(!o||!/feu_de_camp|barbecue/.test(o.k))','''if(o?.mesh.tick22){let key="pause22:"+o.id;this.ui.say("Grande roue","Que veux-tu faire ?",null,"smile",[[this.edits[key]?"Relancer":"Arrêter",()=>this.doEdit(key,this.edits[key]?null:1)],["Monter",()=>{let pod=o.mesh.cars22.reduce((a,b)=>a.getWorldPosition(new R).y<b.getWorldPosition(new R).y?a:b);this.seat={old:this.pos.clone(),pod};this.player.anim.sit=true;this.ui.setHint("Espace · Descendre")}],["Fermer",()=>{}]]);return true}if(!o||!/feu_de_camp|barbecue/.test(o.k))''')
 sub('movePlayer(e){if(this.moveAnim)','''movePlayer(e){if(this.seat?.pod){let p=this.seat.pod;if(!p.parent?.parent?.parent)return this.standUp();p.getWorldPosition(this.pos);this.pos.y-=.24;this.pos.z+=.22;this.player.root.position.copy(this.pos);return}if(this.moveAnim)''')
 sub('g_banc_fer_noir'+'",i:d-1,j:f+3,r:2','g_banc_fer_noir",i:d-1,j:f+3,r:2')
 sub('["Plans de construction",()=>this.ui.say("Bastien"','["Grande roue · 12 500 Poufs",()=>this.buyItem("o_roue22")],["Plans de construction",()=>this.ui.say("Bastien"')
 sub('lampadaire|guirlande|feu_de_camp|barbecue/.test(obj.k)','lampadaire|guirlande|feu_de_camp|barbecue|roue22/.test(obj.k)')
 sub('if(this.carry)this.decoStow()','if(this.carry){this.decoStow();if(this.carry){this.hidden.visible=true;this.hidden=null;this.carry=null}}')
 sub('const e=this.frontCell(1);if(ht(e.i,e.j)){const i=this.island.objAt.get(Le(e.i,e.j));if(i){const s=this.island.objs.get(i);return{type:"obj"','const e=this.frontCell(1);if(ht(e.i,e.j)){const i=this.front22()?.id;if(i){const s=this.island.objs.get(i);return{type:"obj"')
 sub('o.position.set(0,3.36,s+.16)','o.position.set(0,3.36,s+.232)')
 sub('s-.25,.28,.3','s-.25,.28,.3') if 's-.25,.28,.3' in s else None
 sub('Math.min(2,window.devicePixelRatio||1)','Math.min(1.5,window.devicePixelRatio||1)')
 sub('e.quality==="haute"?4096:e.quality==="moyenne"?2048:1024','e.quality==="haute"?2048:e.quality==="moyenne"?1536:1024')
 sub('this.water?.animate(this.t),this.island.animate(this.t);','''if(!this.interior){this.water?.animate(this.t);this.island.animate(this.t)}if(this.where==="home"&&this.fc%120===0&&!this.interior&&!this.ui.blocking()){let stamp=_t()+"-"+new Date().getHours();if(this.day22&&stamp!==this.day22)this.spawnDaily();this.day22=stamp}''')
 sub('if(!ob.mesh.visible||/rug','if(!ob.mesh.visible||Math.abs(x-ob.mesh.position.x)>ob.w+1||Math.abs(z-ob.mesh.position.z)>ob.h+1||/rug')
 sub('g.position.set(t,1.97,n+.19)','g.position.set(t,1.97,n+.29)')
 sub('const re=is(ne,Ae,128,(Se,Ge,ye)=>{const Ue','const re=is(ne,Ae,384,(Se,Ge,ye)=>{const Ue')
 sub('}});re.position.set(F,V,oe),re.rotation.y=Ie;','''}
 if(Oe%3===0){Se.fillStyle=ve;Se.fillRect(0,0,Ge,ye);Se.fillStyle="#fff1bc";Se.beginPath();Se.arc(Ge*.71,ye*.24,ye*.135,0,7);Se.fill()
 for(let n=0;n<4;n++){Se.fillStyle=["#8a8397","#686886","#476072","#314859"][n];Se.beginPath();Se.moveTo(0,ye);for(let x=0;x<=Ge;x+=3)Se.lineTo(x,ye*(.42+.103*n+.09*Math.sin(x*.021+Oe+n)+.02*Ue(x)));Se.lineTo(Ge,ye);Se.fill()}
 for(let i=0;i<34;i++){let x=Ge*Ue(i),y=ye*(.85+.17*Ue(i+5));Se.fillStyle="#213e3e";for(let k=0;k<4;k++){let w=5+k*3;Se.beginPath();Se.moveTo(x-w,y);Se.lineTo(x,y-38);Se.lineTo(x+w,y);Se.fill();y+=12}}}
 for(let k=0;k<5000;k++){Se.fillStyle=k%2?"#fbe39818":"#39223916";Se.fillRect(Ge*Ue(k),ye*Ue(k+2011),1+5*Ue(k+18),1.75)}
 });re.position.set(F,V,oe),re.rotation.y=Ie;''')
 sub('r.x+Math.cos(l*2.1)*.35,r.y-.38,r.z+Math.sin(l*2.1)*.35','r.x+Math.cos(l*2.1)*.35,r.y-.49,r.z+Math.sin(l*2.1)*.36+.19')
 sub('t==="x"&&!e.repeat','t==="x"&&!e.repeat')
 sub('if(this.seat||this.placing||this.ui.blocking()||this.busy||this.fishing)return','if(this.where!=="home"||this.seat||this.placing||this.ui.blocking()||this.busy||this.fishing)return')
 span('function d6(a,e){','function f6(a){', '''function d6(a,stage){
 const n=new W,parts=[],colors=[],earth=S(0x814528,.98)
 n.add(_(earth,0,-.045,0,.948,.108,.947,.044))
 function piece(c,x,y,z,w,h,d,az=0,tilt=0,lean=0){
 let q=new W;q.position.set(x,y,z);q.rotation.order="YXZ";q.rotation.set(tilt,az,lean,"YXZ");q.scale.set(w,h,d);q.updateMatrix();parts.push(q.matrix);colors.push(new fe(c))}
 for(let i=0;i<34;i++){let x=.84*((i*.618)%1-.5),z=.84*((i*.317)%1-.5);piece([0x965736,0xab6942,0x6a381e][i%3],x,.072,z,.022+i%5*.007,.013,.024,i)}
 for(let i of [-1,0,1])piece(0x925432,i*.285,.069,0,.154,.054,.446)
 function leaf(x,y,z,l,w,rise,angle,c){
 let h=l*Math.cos(rise),sx=Math.sin(angle),sz=Math.cos(angle)
 piece(c,x+sx*h*.48,y+Math.sin(rise)*l*.52,z+sz*h*.48,w,.026,l*.59,angle,-rise)
 piece(0xb7d26a,x+sx*h*.41,y+.019+Math.sin(rise)*l*.43,z+sz*h*.41,.009,.009,l*.43,angle,-rise)}
 const greens=[0x418440,0x639f39,0x8dbf43,0x4b983c]
 if(stage===0){for(let q of [-1,1])leaf(0,.134,0,.18,.066,.45,1.3*q,greens[q+1])}
 else if(a==="carotte"||a==="navet"){
 for(let [x,z] of [[-.206,-.16],[.197,-.166],[.02,.216]]){
 let carrot=a==="carotte",y=stage===2?.223:.13
 if(stage===2){piece(carrot?0xf37923:0xffe6be,x,.165,z,.136,.128,.136);piece(carrot?0xff972e:0xe9a4bb,x,.226,z,.117,.059,.119)}
 for(let i=0;i<7;i++){let t=i*2.4;leaf(x,y+.04,z,(stage===2?.31:.21)+.026*(i%3),carrot?.046:.074,.6+i*.127,t,greens[i%4])}}}
 else if(a==="chou"||a==="citrouille"){
 for(let i=0;i<11;i++)leaf(0,.12,0,.39,.148,.22+.18*Math.cos(i),i*2.4,greens[i%4])
 if(a==="chou"){for(let i=0;i<17;i++){let t=i*2.4,r=i*.012;piece([0xbee069,0x88bf53,0x67a950][Math.floor(i/6)],Math.sin(t)*r,.34-.005*i,Math.cos(t)*r,.125,.164,.081,t,.1-i*.045)}}
 else if(stage===2){for(let i=0;i<9;i++){let t=i*.698;piece(i%2?0xf98b23:0xf59a25,Math.sin(t)*.143,.314,Math.cos(t)*.143,.117,.194,.153,t)}piece(0x65713d,.012,.51,0,.042,.098,.04,0,0,-.23)}}
 else if(a==="tomate"){
 piece(0x87603a,0,.49,0,.026,.441,.026)
 for(let i=0;i<12;i++){let t=i*2.4;leaf(0,.16+.05*i,0,.36,.096,.32,t,greens[i%4]);if(stage===2&&i%2===0){let x=.232*Math.sin(t),z=.232*Math.cos(t),y=.204+.048*i;piece(i===10?0xf79723:0xeb3c23,x,y,z,.114,.11,.114);for(let q=0;q<4;q++)piece(0x4f912f,x,y+.099,z,.025,.016,.085,q*.79)}}
 }else{
 for(let k of [-1,0,1]){let x=k*.216,z=k===0?-.134:.087,h=(k===0?1.13:.88)*(stage===2?1:.61)
 piece(0x91ac31,x,h/2+.065,z,.056,h/2+.045,.054)
 for(let j=1;j<=6;j++){if(a==="canne")piece(0x6e893a,x,.07+h*j/7,z,.066,.022,.066)
 leaf(x,.116+h*j/7,z,.37,.056,.22+.1*j,j*2.4+k,greens[j%4])}
 if(a==="mais"&&stage===2){piece(0xffbf22,x,.59*h,z+.085,.083,.194,.084,0,-.23);for(let i=0;i<6;i++)piece(0xffdd59,x,.45*h+.044*i,z+.154,.064,.021,.022)}}}
 let crop=new lu(new nt(1,9,7),new Qe({roughness:.82}),parts.length);for(let i=0;i<parts.length;i++){crop.setMatrixAt(i,parts[i]);crop.setColorAt(i,colors[i])}crop.castShadow=crop.receiveShadow=true;n.add(crop);return n}
''')
 sub('e.add(m);e.name=a;return e}const wr','''if(a.startsWith("SKEL_"))m.traverse(obj=>{
 if(!obj.isMesh)return
 let mat=obj.material;if(mat.color?.getHex()<0x302010)return
 if(!obj.geometry.attributes.color){let p=obj.geometry.attributes.position,arr=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),v=.7+.12*Math.sin(x*11+y*15-z*9)+.09*Math.sin(x*55+z*28)+.085*Math.sin(y*131-z*55+i*.052);arr.set([v,v*.94,v*.81],3*i)}
 obj.geometry.setAttribute("color",new Ut(arr,3))}
 obj.material=new Qe({color:a.endsWith("stego")?0xbe835a:a.endsWith("brachio")?0xd4b68e:0xd9ad76,vertexColors:true,roughness:.48,metalness:.14})
 });e.add(m);e.name=a;return e}const wr''')
 sub('const Ce=Hs(76,t,[0xcebc9c,0xc0ad8e,"stripes"],[0xa88460,0x966d50],6,!1)','const Ce=Hs(76,t,[0x274551,0x24414f,"plain"],[0x31464b,0x354a50],10,!1)')
 sub('const Xe=S(4861470,.5),H=S(6964784,.5)','const Xe=S(0x15232b,.48),H=S(0x36454b,.62)')
 sub('const oe=n-44+V*3.15,ne=4.96','const oe=n-47+V*2.85,ne=6.11')
 sub('for(let [x,z,w] of [[0,-6.87','''if(kt("SKEL_brachio")){
 let high=Ea("SKEL_brachio");high.position.set(49,.32,3.04);high.rotation.y=Math.PI;e.add(high,_(Xe,49,0,3.04,13.2,.26,3.01,.14),_(H,49,.24,3.04,13,.08,2.93,.11));c(42.4,55.6,1.535,4.545)
 r.spots.push({x:49,z:1.04,r:2.55,kind:"exhibit",label:"Brachiosaure · Observez les longs membres antérieurs."})}
 for(let i=0;i<2;i++){let z=i?1.27:-1.84;e.add(j(S(0xb78a52),49,.012,z,25,.016,.045))}
 for(let i=0;i<14;i++){let x=37.75+i*3.54;e.add(j(S(0x152831),x,2.18,-6.68,.056,1.07,.057));for(let j1 of [1.71,2.12,2.57])e.add(j(S(0x557178,.42),x+1.77,j1,-6.68,3.54,.034,.034))}
 for(let [x,z,lum] of [[43,1,13],[52,-1.7,19],[68,-2.7,16],[78,1.3,11]]){let lamp=new ts(0xffc478,lum,9,1.72);lamp.position.set(x,.85,z);e.add(lamp,J(Xe,x,0,z,.113,.19),J(S(0xffdfa1,.28,{emissive:0xffbb60,emissiveIntensity:1.25}),x,.19,z,.09,.028))}
 for(let [x,z,w] of [[0,-6.87''')
 sub('for(const F of[n-18,n-10,n-2,n+8,n+15,n+22])','for(const F of[44,54,n-18,n-10,n-2,n+8,n+15,n+22])')
 sub('this.sky.visible=!this.interior;const r=', '''if(this.interior?.kind==="musee"&&this.pos.x-dt.x>35&&this.pos.x-dt.x<86){this.hemi.color.set(0x94bbca);this.hemi.intensity=.48;this.sun.intensity=.69;this.sun.color.set(0xffcd94);this.scene.background.set(0x16333f)}
 this.sky.visible=!this.interior;const r=''')
 sub('if(this.aim&&this.player){const u=this.aimDir()', '''if(this.interior?.kind==="musee"&&t.x-dt.x>36&&t.x-dt.x<85){
 const dir=this.view22?1:-1;let goal=new R(t.x,t.y+4.9,t.z-dir*9)
 if(this.side22!==dir){this.camera.position.copy(goal);this.side22=dir}
 this.camera.position.lerp(goal,Math.min(1,e*5));this.camera.lookAt(t.x,t.y+(dir>0?3.2:1.75),t.z+dir*1.65);return}
 this.side22=0;this.view22=false;if(this.aim&&this.player){const u=this.aimDir()''')
 sub(',t==="v"&&(this.camMode=', ';if(t==="v"&&this.side22){this.view22=!this.view22;return}t==="v"&&(this.camMode=')
 sub('if(this.aim&&this.player){const u=this.aimDir()', 'if(this.aim&&this.player){const u=this.aimDir()')
 sub('const dir=this.view22?1:-1;let goal=new R(t.x,t.y+4.9,t.z-dir*9)','''const dir=this.view22?1:-1;let goal=new R(t.x+1.5,t.y+4.9,t.z-dir*12)
 if(this.camera.near!==10.95){this.camera.near=10.95;this.camera.fov=42;this.camera.updateProjectionMatrix()}''')
 sub('this.camera.position.lerp(goal,Math.min(1,e*5));this.camera.lookAt(t.x,t.y+(dir>0?3.2:1.75)','this.camera.position.copy(goal);this.camera.lookAt(t.x,t.y+(dir>0&&t.x-dt.x<58?4:2)')
 sub('this.side22=0;this.view22=false;','if(this.side22){this.camera.near=.3;this.camera.fov=38;this.camera.updateProjectionMatrix();this.camera.position.set(t.x,t.y+7,t.z+8)}this.side22=0;this.view22=false;')
 sub('const c=this.interior?0:this.camYaw','const c=this.interior?(this.view22?Math.PI:0):this.camYaw')
 sub('e!==this.hint&&(this.hint=e,this.ui.setHint(e)','if(this.side22)e=(e?e+"   ·   ":"")+"V · Voir l’autre rangée";e!==this.hint&&(this.hint=e,this.ui.setHint(e)')
 sub('if(kt("SKEL_brachio")){','''e.add(j(S(0x203b49),60,5.1,7.14,48,10.2,.18))
 for(let i=0;i<14;i++){let x=37.6+i*3.48;e.add(j(S(0x334d58),x,4.85,6.99,.1,9.7,.1));for(let y of [1.73,2.1,2.46,7.17])e.add(j(S(0x56787e),x+1.74,y,6.91,3.48,.038,.045));e.add(J(S(0xffdc92,.32,{emissive:0xffae51,emissiveIntensity:1.2}),x,7.1,6.8,.062,.1,.041))}
 if(kt("SKEL_brachio")){''')
 sub('if(t==="v"&&this.side22)','if(t==="v"&&this.side22)')
 sub('if(!ob.mesh.visible||Math.abs','if(!ob.mesh.visible||Math.abs')
 sub('if(!this.interior&&this.fc%32===2)','if(!this.interior&&this.fc%32===2)')
 sub('this.player.anim.speed=1,this.moveAnim.after20=t','this.player.root.rotation.y=Math.PI,this.player.anim.speed=1,this.moveAnim.after20=t')
 sub('this.ui.setHint("Espace · Descendre")','this.ui.setHint("Espace · Descendre")')
 sub('Ee("ticket","Billet d\'avion",1e3','Ee("ticket","Billet d\'avion",800')
 sub('["Île surprise · 800 Poufs",()=>this.buyTrip(this.random22())]','[this.count("ticket")?"Embarquer avec mon billet":"Île surprise · 800 Poufs",()=>this.buyTrip(this.random22())],["Acheter un billet · 800 Poufs",()=>{if(this.save.money<800)return this.ui.toast("Il manque des Poufs.");if(this.give("ticket")){this.save.money-=800;this.persist();this.ui.refresh();this.ui.toast("Billet dans le sac.")}}]')
 sub('buyTrip(e){if(!this.traveling){if(this.save.money<800)','buyTrip(e){if(!this.traveling){if(this.count("ticket")){this.take("ticket",1);this.travel(e);return}if(this.save.money<800)')
 sub('for(const d of[...bs,...As])this.shared.museum','''{
 let farm=null,score=Infinity
 for(let x=3;x<be-9;x++)for(let y=3;y<He-7;y++){let dist=Math.hypot(x-s.i,y-s.j);if(dist>=score||e.canBuild(x,y,6,4))continue;let free=true
 for(let k=0;k<6;k++)for(let j=0;j<4;j++){let id=Le(x+k,y+j),p=bn(x+k,y+j);if(e.occ[id]||We[id]!=="grass"||!e.canStand(p.x,p.z,_e(p.x,p.z),false).ok||e.things.has("plant:"+(x+k)+","+(y+j))||e.things.has("path:"+(x+k)+","+(y+j)))free=false}
 if(free){farm={x,y};score=dist}}
 if(farm){this.farm22=farm;["carotte","tomate","chou","citrouille","canne","mais"].forEach((veg,k)=>{for(let j of [1,2])t("plant:"+(farm.x+k)+","+(farm.y+j),{kind:"veg",veg,t:Date.now()-86400000})})}
 }for(const d of[...bs,...As])this.shared.museum''')
 sub('"graine_carotte","ticket","lait"','"graine_carotte","citron","o_roue22","ticket","lait"')
 sub('if(this.side22)e=(e?e+"   ·   ":"")+"V · Voir l’autre rangée"','if(this.side22)e=(e?e+"   ·   ":"")+"V · Voir l’autre rangée"')
 sub('let pod=o.mesh.cars22.reduce','let pod=o.mesh.cars22.reduce')
 sub('this.pos.z+=.22;this.player.root.position','this.pos.z+=.27;this.player.root.position')
 sub('if(this.busy||this.moveAnim)return;if(this.seat)return this.standUp();','if(this.busy||this.moveAnim)return;if(this.seat)return this.standUp();')
 sub('const n=this.interior,i=this.pos.x-dt.x','const n=this.interior,i=this.pos.x-dt.x')
 sub('blocked22(x,z){','blocked22(x,z){')
 sub('this.island.lamps.find(l=>l.id===t).light.intensity>0','this.island.lamps.find(l=>l.id===t).light.intensity>0')
 script=D/(mode+'22.mjs')
 script.write_bytes(s.split('<script type="module">')[1].split('</script>')[0].encode())
 subprocess.run(['node','--check',str(script)],check=True)
 assert f.read_bytes()==src.read_bytes() or f.read_bytes()==(D/('last22'+mode)).read_bytes()
 files[f]=(s.encode(),mode)
for f,(s,mode) in files.items():
 (D/('last22'+mode)).write_bytes(s)
 f.write_bytes(s)
 print(f,len(s))
