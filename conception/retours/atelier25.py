from pathlib import Path
import tempfile,subprocess
D=Path(tempfile.gettempdir())/'ile19qa'
files={}
for mode in ['TEST','jeu']:
 f=Path('Petite Ile a Deux - '+mode+'.html')
 src=D/('before25'+mode+'.html')
 if not src.exists():src.write_bytes(f.read_bytes())
 s=src.read_bytes().decode()
 def sub(x,y):
  global s
  assert x in s,x[:70]
  s=s.replace(x,y)
 def span(x,y,z):
  global s
  i=s.index(x);j=s.index(y,i+len(x));s=s[:i]+z+s[j:]
 sub('if(kt("SKEL_brachio")){','''for(let [id,x,z,label] of [["para",59.3,3.55,"Parasaurolophus · Sa longue crête creuse prolonge le crâne."],["anky",73.93,3.55,"Ankylosaurus · Des plaques osseuses et une queue en massue."]]){
 if(!kt("SKEL_"+id))continue
 let animal=Ea("SKEL_"+id);animal.scale.setScalar(.71);animal.position.set(x,.32,z);animal.rotation.y=Math.PI
 e.add(animal,_(Xe,x,0,z,5.25,.26,2.38,.14),_(H,x,.24,z,5.18,.08,2.3,.09));c(x-2.625,x+2.625,z-1.19,z+1.19)
 r.spots.push({x,z:z-1.42,r:1.75,kind:"exhibit",label})}
 if(kt("SKEL_brachio")){''')
 sub('Math.abs(x-ob.mesh.position.x)>ob.w+1||Math.abs(z-ob.mesh.position.z)>ob.h+1||','')
 sub('let b=ob.box22??=new an().setFromObject(ob.mesh),p=ob.mesh.position','''let p=ob.mesh.position,key=ob.r+":"+p.x+":"+p.z
 if(ob.pose25!==key){ob.pose25=key;ob.mesh.updateWorldMatrix(true,true);ob.box22=new an().setFromObject(ob.mesh)}
 let b=ob.box22''')
 sub('x<b.min.x-.09||x>b.max.x+.09||z<b.min.z-.09||z>b.max.z+.09','x<b.min.x-.17||x>b.max.x+.17||z<b.min.z-.17||z>b.max.z+.17')
 sub('Gs=[Ee("citron"','''cultures25={fraise:["Fraise",0xe53539,"🍓"],melon:["Melon",0xabb34e,"🍈"],pasteque:["Pastèque",0x428742,"🍉"],aubergine:["Aubergine",0x713579,"🍆"],poivron:["Poivron",0xeeaf20,"🫑"],radis:["Radis",0xe84969,"🌱"],betterave:["Betterave",0x962c50,"🌱"],courgette:["Courgette",0x377c35,"🥒"],ble:["Blé",0xe4b451,"🌾"],myrtille:["Myrtille",0x56569b,"🫐"]},Gs=[Ee("citron"''')
 sub('Ee("graine_carotte",','''...Object.entries(cultures25).flatMap(([k,[v,color,icon]])=>[Ee("graine_"+k,"Semences · "+v,130,"🌱","misc",{plant:"veg",color}),Ee(k,v,235,icon,"food",{color})]),Ee("graine_carotte",''')
 sub('"graine_mais","o_buisson_fleuri"','"graine_mais","graine_canne","graine_chou",...Object.keys(cultures25).map(k=>"graine_"+k),"o_buisson_fleuri"')
 span(' else if(a==="tomate"){\n piece(0x87603a',' let crop=new lu',''' else if(["tomate","poivron","aubergine","myrtille"].includes(a)){
 let h=(a==="tomate"?1.54:1.06)*(stage===2?1:.56),color=cultures25[a]?.[1]??0xe93620
 if(a==="tomate")piece(0x976937,-.054,h*.55,0,.026,h*.57,.026)
 piece(0x477938,0,h*.5+.09,0,.034,h*.52,.034)
 for(let i=0;i<10;i++){
 let t=i*2.4,y=.13+h*(.24+i*.073),x=Math.sin(t),z=Math.cos(t)
 piece(0x548531,x*.148,y+.048,z*.148,.014,.017,.19,t,-.31)
 for(let j of [-1,1])leaf(x*.214,y+.066,z*.214,.21,.068,.25,t+j*.68,greens[i%4])
 if(stage===2&&i%2===0)for(let k=0;k<(a==="tomate"?3:a==="myrtille"?5:1);k++){
 let u=x*.31+.083*Math.cos(k*2.4),v=z*.31+.083*Math.sin(k*2.4),r=a==="myrtille"?.046:.093,b=y-.026-k*r*.61
 piece(0x548531,u*.5,y+.071,v*.5,.014,.014,Math.hypot(u,v)*.56,Math.atan2(u,v),-.18);piece(0x4d8437,u,(b+y+.1)/2,v,.009,(y+.11-b)/2,.009)
 piece(i===8&&a==="tomate"?0xef9127:color,u,b,v,r,r*(a==="aubergine"?1.83:1),r)
 for(let j=0;j<3;j++)piece(0x498032,u,b+r*.89,v,r*.24,.012,r*.74,j*1.04)
 }}}
 else if(a==="ble"||a==="mais"||a==="canne"){
 for(let k=0;k<(a==="ble"?13:3);k++){
 let x=.28*Math.cos(k*2.4),z=.26*Math.sin(k*2.4),h=(a==="ble"?1.03:a==="mais"?2.19:2.55)*(1-.065*(k%3))*(stage===2?1:.45)
 let w=a==="ble"?.014:a==="mais"?.037:.055
 for(let j=0;j<8;j++){
 let y=.08+h*(j+.5)/8
 piece(a==="ble"?0xd4ac46:0x96b449,x,y,z,w,h*.091,w)
 if(a==="canne")piece(0x647b2d,x,y+h/16,z,w*1.15,.021,w*1.15)
 if(a!=="ble"&&(a==="mais"||j>3))leaf(x,y,z,.54,.064,.08+j*.115,j*2.46+k,greens[j%4])
 }
 if(stage===2&&a!=="canne")for(let j=0;j<6;j++)piece(0xe4bd67,x+.022*Math.sin(j*3),h+.06+j*.031,z,.026,.057,.024,0,0,.35*Math.cos(j*3))
 if(stage===2&&a==="mais"){piece(0xffbf22,x,h*.62,z+.083,.081,.21,.08,0,.22);for(let i=0;i<8;i++)piece(0xffda49,x,h*.55+.04*i,z+.124+.008*i,.064,.023,.032);leaf(x,h*.52,z,.38,.081,1.1,.42,0x68a338)}
 }}
 else{
 let c=cultures25[a]?.[1]??0x83a745
 for(let j=0;j<10;j++)leaf(0,.12,0,.39,.11,.25+.25*(j%3),j*2.4,greens[j%4])
 if(stage===2)for(let i=0;i<(a==="fraise"?7:a==="melon"||a==="pasteque"?1:3);i++){
 let r=a==="fraise"?.074:a==="melon"||a==="pasteque"?.253:.112,x=r>.2?0:.26*Math.cos(i*2.4),z=r>.2?0:.26*Math.sin(i*2.4),y=r+.076
 piece(c,x,y,z,r,r,r*(a==="courgette"?2:1),i)
 if(r>.2)for(let j=0;j<10;j++)piece(a==="melon"?0xcaCA69:0x225635,.134*Math.sin(j*.628),y,.134*Math.cos(j*.628),.046,.246,.129,j*.628)
 else for(let j=0;j<3;j++)leaf(x,y+r*.76,z,.13,.042,.51,j*2.1,greens[j])
 }}
''')
 import base64
 p=s.index('base64,',s.index('skel:"data:model/gltf'))+7
 s=s[:p]+base64.b64encode(Path("blender/galerie25.glb").read_bytes()).decode()+s[s.index('"',p):]
 sub('E.globalAlpha=1,A=new Bt(w),A.colorSpace=ct,sp.set(g,A)','''for(let x of [64,192]){
 let side=x===64?1:-1
 E.globalAlpha=.72;E.strokeStyle="#342a20";E.lineWidth=1.15
 E.beginPath();E.moveTo(x-3*side,0);E.bezierCurveTo(x-6*side,6,x-5*side,9,x-1*side,11);E.stroke()
 E.beginPath();E.moveTo(x-27*side,19);E.bezierCurveTo(x-14*side,30,x+9*side,33,x+21*side,22);E.stroke()
 E.strokeStyle="#ffedc7";E.globalAlpha=.55;E.translate(0,1.3);E.stroke();E.translate(0,-1.3)
 }
 for(let k=0;k<4600;k++){
 let x=k*17.396%256,y=(k*69.21+Math.sin(k)*9)%128
 E.globalAlpha=.13;E.fillStyle=k%2?"#fff4cd":"#1c2432";E.fillRect(x,y,.76,.64)}
 E.globalAlpha=1,A=new Bt(w),A.colorSpace=ct,sp.set(g,A)''')
 sub('M*(e==="round"?.85:.52)','M*(e==="round"?.85:.72)')
 sub('const M=x*l*.34;s.add','const M=x*l*.446;s.add')
 sub('const y=c*.36;for(const x','''const y=c*.36;
 s.add(ue(S(0x573f33),0,-.004,c*.499,.009,.002,.004),ue(S(a.c2??0xdab599),0,-.008,c*.492,.009,.003,.008))
 for(const x''')
 sub('const bo=a=>o0.find','''function fete25(k){
 let g=new W,rouge=S(0xca4938),vanille=S(0xffe6ad),or=S(0xf1ad37),noir=S(0x243b45),bleu=S(0x38857c)
 if(k==="manege"){
 let rot=new W;g.add(rot,J(bleu,0,0,0,1.31,.19),J(or,0,.19,0,.116,1.98),J(rouge,0,2.1,0,1.42,.66,.07,32),ue(or,0,2.81,0,.115))
 g.cars22=[]
 for(let i=0;i<8;i++){
 let t=i*Math.PI/4,p=new W;p.position.set(.97*Math.sin(t),.48,.97*Math.cos(t));p.rotation.y=t;rot.add(p)
 p.add(J(or,0,-.31,0,.027,1.98),_(i%2?rouge:bleu,0,-.19,0,.51,.22,.52,.085),_(vanille,-.23,-.08,0,.09,.38,.5,.04))
 g.cars22.push(p);rot.add(ue(vanille,1.32*Math.sin(t),2.09,1.32*Math.cos(t),.093))}
 g.tick22=t=>rot.rotation.y=t*1.6
 }else if(k==="pop"){
 g.add(_(rouge,0,.28,0,1.37,.54,.73,.064),_(or,0,.8,0,1.48,.07,.8,.03))
 for(let i=-4;i<=4;i++)g.add(_(i%2?rouge:vanille,i*.17,1.64,0,.17,.16,.99,.04))
 for(let i of [-1,1]){for(let j of [-1,1])g.add(J(or,i*.62,.84,j*.31,.027,.85))
 let w=J(noir,i*.5,0,0,.26,.115);w.rotation.x=Math.PI/2;w.position.set(i*.5,.26,.32);g.add(w,ue(or,i*.5,.26,.44,.093,.093,.028))}
 g.add(_(S(0xceeaf1,.1,{transparent:true,opacity:.18}),0,.87,0,1.24,.72,.64,.04))
 for(let i=0;i<54;i++)g.add(ue(i%3?vanille:or,.51*Math.sin(i*37),.92+.19*(i%7)/7,.24*Math.cos(i*17),.068))
 }else{
 g.add(_(bleu,0,0,0,1.12,1.92,.76,.09),_(noir,0,.56,.39,.96,1.19,.042,.024),_(noir,0,.14,.39,.65,.24,.06,.02))
 for(let i=0;i<12;i++){let x=i%4*.212-.316,y=.65+Math.floor(i/4)*.36;g.add(J([rouge,or,bleu][i%3],x,y,.44,.074,.228),J(vanille,x,y+.226,.44,.073,.02),ue(or,x,y-.044,.44,.03))}}
 return g}
 for(let [k,v,icon,c,w,h] of [["pop","Chariot à pop-corn","🍿",1800,2,1],["manege","Carrousel des marées","🎠",7600,3,3],["snack","Distributeur de goûters","🍪",2100,1,1]])o0.push(et("o_"+k,v,icon,c,w,h,()=>fete25(k),"out"))
 const bo=a=>o0.find''')
 sub('fire22(){let o=this.front22();','''fire22(){let o=this.front22();if(o&&["o_pop","o_snack"].includes(o.k)){let id=o.k==="o_pop"?"popcorn25":"biscuit25";this.ui.say(tt(o.k).name,"Une petite pause ?",null,"happy",[[tt(id).name+" · 50 Poufs",()=>this.buyItem(id)],["Fermer",()=>{}]]);return true}''')
 sub('this.ui.say("Grande roue","Que veux-tu','this.ui.say(tt(o.k).name,"Que veux-tu')
 sub('Gs=[Ee("citron"','Gs=[Ee("popcorn25","Pop-corn",50,"🍿","food"),Ee("biscuit25","Biscuit",50,"🍪","food"),Ee("citron"')
 sub('["Grande roue · 12 500 Poufs",()=>this.buyItem("o_roue22")]','''["Fête foraine",()=>this.ui.say("Bastien","Quel équipement ?",n,"happy",["o_roue22","o_manege","o_pop","o_snack"].map(id=>[tt(id).name+" · "+tt(id).price,()=>this.buyItem(id)]))],["Potager",()=>{let page=j=>this.ui.say("Bastien","Semences · "+(1+j),n,"happy",[...Object.keys({...Mp,...cultures25}).slice(j*4,j*4+4).map(k=>["graine_"+k]).flat().map(id=>[tt(id).name+" · "+tt(id).price,()=>this.buyItem(id)]),["Suite",()=>page((j+1)%5)]]);page(0)}]''')
 sub('barbecue|roue22/.test(obj.k)','barbecue|roue22|o_pop|o_snack|o_manege/.test(obj.k)')
 sub('if(e.kind==="fish"&&t)return Da({...t,id:a},n??1);','')
 sub('function s0(a,e,t,n){','''function s0(a,e,t,n){if(e.kind==="fish"){let item=bs.find(f=>f.id===a);if(t||item?.look)return Da({...t??item.look,id:a},n??item.size??1)}
 if(cultures25[a]){let m=new W,c=cultures25[a][1];m.add(ue(S(c),0,.1,0,.112,a==="aubergine"?.19:.115,a==="courgette"?.21:.12),ue(S(0x579438),0,a==="aubergine"?.29:.21,0,.068,.018,.04));return m}''')
 script=D/(mode+'25.mjs')
 script.write_bytes(s.split('<script type="module">')[1].split('</script>')[0].encode())
 subprocess.run(['node','--check',str(script)],check=True)
 assert f.read_bytes()==src.read_bytes() or f.read_bytes()==(D/('last25'+mode)).read_bytes()
 files[f]=(s.encode(),mode)
for f,(s,mode) in files.items():
 (D/('last25'+mode)).write_bytes(s)
 f.write_bytes(s)
 print(f,len(s))
