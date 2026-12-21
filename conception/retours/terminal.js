function hw(){
 const g=Hs(18,13,[0xfff1d0,0xf6e8cb,"stripes"],[0xe8cda0,0xd4ac76],3.7),I=$o("aeroport","aeroport",18,13,g)
 const dark=S(0x224554),wood=S(0x955532),metal=S(0x75808a,.34,{metalness:.45}),ivory=S(0xffedcc),teal=S(0x328788),black=S(0x303238)
 const add=o=>(g.add(o),o),box=(m,...p)=>add(j(m,...p)),solid=(x,z,w,d)=>I.solids.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2})
 const sign=(txt,x,y,z,w)=>{let o=add(Qt(txt,w));o.position.set(x,y,z);return o}
 function put(obj,x,y,z,a=0){obj.position.set(x,y,z);obj.rotation.y=a;g.add(obj);return obj}
 I.benches=[]
 function bench(o,x,z,ang,w,d){put(o,x,0,z,ang);o.userData.furn={id:'banc'};I.benches.push(o);solid(x,z,w,d)}
 I.npc=Zo(g,I,0,-4.3,0x356373,0xffdb94,3.8);I.spots.push({x:0,z:-3.35,r:1.55,kind:'staff',label:'Parler à Capitaine Plume'})
 for(let x of [-1.34,1.34]){box(dark,x,.78,-4.35,.53,.35,.08);box(teal,x,.78,-4.30,.45,.26,.02)}
 for(let x of [-5.7,5.7]){
 put(is(4.2,1.96,512,Gm,.48),x,1.94,-6.45);put(Hh(4.2,1.96,0x356573,false),x,1.94,-6.4)
 for(let p of [-1,1])box(wood,x+p*.78,1.94,-6.31,.063,2,.07)
 }
 put(is(4,1.72,640,(c,w,h)=>{c.fillStyle='#15394b';c.fillRect(0,0,w,h);c.fillStyle='#ffd189';c.font='bold 34px Georgia';c.fillText('✈   DÉPARTS',32,50);c.font='24px Arial';['Île Fleurie       09 h 15       À l’heure','Île Mystère     11 h 40       À l’heure','Île Tropicale   13 h 05       Embarquement'].forEach((a,i)=>{c.fillStyle='#295669';c.fillRect(12,75+61*i,w-24,55);c.fillStyle='white';c.fillText(a,29,111+61*i)})},.22),0,2.1,-6.37)
 for(let z of [-3.1,-2.16]){for(let x of [-2.4,2.4]){add(J(metal,x,0,z,.045,.85));add(J(dark,x,0,z,.16,.048))} }
 for(let x of [-2.4,2.4]){box(teal,x,.75,-2.63,.036,.105,.95);solid(x,-2.63,.26,1.24)}
 for(let x of [-8.35,8.35])for(let z of [-5.83,5.7]){put(er(),x,0,z);solid(x,z,.59,.59)}
 // Salle d'attente
 box(S(0x458481),-5,.016,1.68,4.7,.027,4.05);box(ivory,-5,.035,1.68,4.44,.016,3.8)
 for(let p of [-1,1])bench(atelierIle('rondins',3.16),-5,1.68+p*1.41,p===1?Math.PI:0,3.18,.59)
 bench(atelierIle('diner',1.74,0x317776),-7.92,1.68,Math.PI/2,.84,1.78)
 put(atelierIle('table'),-5,.048,1.68).scale.set(.85,.57,.72);solid(-5,1.68,1.5,.57)
 put(atelierIle('livres'),-5.3,.49,1.68).scale.setScalar(.52);put(er(),-4.58,.49,1.68).scale.setScalar(.38)
 // Comptoir
 box(teal,6.45,.49,.18,1.05,.98,4.25);box(wood,6.45,1,.18,1.2,.1,4.36);solid(6.45,.18,1.19,4.36)
 for(let y of [1.32,1.98]){box(wood,8.78,y,.18,.44,.066,4.2);for(let z=-1.52;z<2;z+=.53){add(J(ivory,8.73,y+.033,z,.1,.19,.117));add(J(wood,8.73,y+.22,z,.12,.034))}}
 for(let z of [-1.3,-.31,.68,1.67]){
 let st=new W;st.add(J(metal,0,0,0,.219,.05),J(metal,0,.05,0,.044,.61),J(wood,0,.64,0,.248,.082),J(teal,0,.72,0,.22,.07));bench(st,5.15,z,Math.PI/2,.45,.45)
 add(J(ivory,6.15,1.06,z,.09,.13));add(J(wood,6.15,1.19,z,.077,.009));let ear=add(new O(new Ft(.045,.012,6,12),ivory));ear.position.set(6.24,1.13,z)
 }
 put(is(1.86,.94,384,(c,w,h)=>{c.fillStyle='#254940';c.fillRect(0,0,w,h);c.fillStyle='#fff4c9';c.font='bold 34px Georgia';c.fillText('Café du port',40,55);c.font='24px Georgia';c.fillText('Thé aux fleurs • Jus de pêche',25,117);c.fillText('Cookie au miel',25,156)}),8.94,2.86,0,-Math.PI/2)
 // Convoyeur horizontal
 const cx=-5.66,cz=-3.95
 function disk(rad,y,h,m){let o=add(J(m,cx,y,cz,rad,h,rad,72));o.scale.x=1.6;return o}
 disk(1.27,0,.42,metal);disk(1.3,.42,.074,dark);disk(1.254,.494,.048,black);disk(.587,.542,.076,metal);disk(.53,.618,.04,teal)
 solid(cx,cz,4.16,2.6)
 for(let jx=0;jx<64;jx++){let a=jx*Math.PI/32,dx=1.6*Math.cos(a),dz=Math.sin(a);box(metal,cx+dx*.92,.544,cz+dz*.92,.63*Math.hypot(dx,dz),.004,.012).rotation.y=-Math.atan2(dz,dx)}
 add(J(dark,cx,.65,cz,.046,1.09));sign('Bagages',cx,1.868,cz,1.65)
 const cases=[]
 for(let k=0;k<6;k++){
 let bag=add(new W),m=S([0xd75a42,0x388b8a,0xe6a43b,0x37628f,0x945465,0x788c55][k]);bag.add(_(m,0,.052,0,.54,.24,.347,.047))
 for(let a of [-1,1]){bag.add(j(ivory,.157*a,.176,0,.036,.298,.407));for(let b of [-1,1])bag.add(ue(black,.215*a,.047,.145*b,.044))}
 bag.add(j(wood,0,.304,0,.158,.046,.039),j(gold20(),.035,.188,.207,.086,.057,.015));cases.push(bag)
 }
 function gold20(){return S(0xf4bf60)}
 I.animate20=t=>cases.forEach((v,k)=>{let a=t*.22+k*Math.PI/3;v.position.set(cx+1.47*Math.cos(a),.548,cz+.919*Math.sin(a));v.rotation.y=-Math.atan2(.919*Math.cos(a),-1.47*Math.sin(a))});I.animate20(0)
 // Cartes et horloge
 box(wood,4.45,.79,-4.34,2.42,1.58,.24);solid(4.45,-4.34,2.42,.39)
 for(let y=0;y<2;y++){for(let k=0;k<5;k++)put(is(.39,.46,128,(c,w,h)=>{c.fillStyle=['#88c9dc','#f9b288','#a6b3db'][k%3];c.fillRect(0,0,w,h);c.fillStyle='#fff2ac';c.beginPath();c.arc(34+k*11,45,19,0,7);c.fill();c.fillStyle='#387479';c.beginPath();c.moveTo(0,115);c.lineTo(72,52+y*28);c.lineTo(w,111);c.lineTo(w,h);c.lineTo(0,h);c.fill();c.fillStyle='#329aba';c.fillRect(0,113,w,h);c.strokeStyle='white';c.lineWidth=12;c.strokeRect(0,0,w,h)}),3.57+k*.44,.65+y*.61,-4.191);box(ivory,4.45,.44+y*.61,-4.14,2.41,.069,.17)}
 sign('Cartes postales',4.45,1.84,-4.28,1.65);box(wood,4.45,1.7,-4.34,.09,.31,.05)
 I.spots.push({x:4.45,z:-3.66,r:1.18,kind:'look',label:'Voir les cartes',data:'Les criques et le phare de l’île au coucher du soleil.'})
 put(atelierIle("horloge"),-8.8,1.87,-1,Math.PI/2).scale.setScalar(1.42)
 for(let i=0;i<34;i++){let x=-8.25+i*.5,y=3.5-.29*Math.abs(Math.sin(i*Math.PI/11)),v=3.5-.29*Math.abs(Math.sin((i+1)*Math.PI/11));if(i<33)box(dark,x+.25,(y+v)/2,-6.12,.52,.021,.022).rotation.z=Math.atan2(v-y,.5);let flag=add(new O(new Ct(.135,.224,3),S([0xd95445,0xf3b24d,0x318e89][i%3])));flag.rotation.x=Math.PI;flag.position.set(x,y-.106,-6.12)}
 return I
}

