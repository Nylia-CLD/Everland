let granitIle;
function Nh(a,e){
 if(!granitIle){
 const [data,idx]=GRANITJSON,g=new Dt,xyz=[],rgb=[],uv=[]
 for(let i=0;i<data.length;i+=6){
 let [x,y,z,r,h,b]=data.slice(i,i+6)
 xyz.push(x,y,z);rgb.push(r,h,b);uv.push(x+.47*z,z+.74*y)
 }
 for(let [k,d,n] of [['position',xyz,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(k,new Ut(new Float32Array(d),n))
 g.setIndex(idx);g.computeVertexNormals()
 let canvas=document.createElement('canvas');canvas.width=canvas.height=256
 let c=canvas.getContext('2d'),rand=Di(92)
 c.fillStyle='#eeeeee';c.fillRect(0,0,256,256)
 for(let i=0;i<16500;i++){
 c.fillStyle=['#79533555','#38405766','#ffffff','#fffde8'][i%4]
 c.fillRect(rand()*256,rand()*256,.5+rand()*1.7,.5+rand())
 }
 let t=new Bt(canvas);t.wrapS=t.wrapT=qt
 granitIle=new O(g,new Qe({vertexColors:true,map:t,bumpMap:t,bumpScale:.008,roughness:.96}))
 granitIle.castShadow=granitIle.receiveShadow=true;granitIle.name='Granit du cap'
 }
 let rock=granitIle.clone();rock.rotation.y=a*1.7;return rock
}
function atelierIle(type,w=1.74,col=0xf5dfbd){
 const g=new W,wood=S(0x754028),oak=S(0xba7843),end=S(0xe4ae6d),iron=S(0x313236),cream=S(col),gold=S(0xdeae57)
 function put(x){g.add(x);return x}
 const box=(m,x,y,z,a,b,c,r=.018)=>put(_(m,x,y,z,a,b,c,r))
 const post=(m,x,y,z,r,h)=>put(J(m,x,y,z,r,h))
 const rail=(m,x,y,z,r,h,axis='z')=>{let u=post(m,x,0,z,r,h);u.position.y=y;u.rotation[axis]=Math.PI/2;return u}
 const ball=(m,...p)=>put(ue(m,...p))
 if(type==='rondins'){
 let l=w/2-.07,N=Math.round(w/.62)
 for(let x of [-l,l]){
 for(let z of [-.235,.235]){
 let h=z<0?.91:.58;post(wood,x,0,z,.062,h);post(end,x,h,z,.054,.007)
 }
 rail(wood,x,.56,0,.048,.5,'x')
 }
 for(let [y,z] of [[.28,.21],[.28,-.21],[.854,-.23]])rail(wood,0,y,z,.057,2*l)
 for(let i=1;i<N*3;i++)post(wood,(i/(N*3)-.5)*2*l,.3,-.23,.032,.55)
 let a=(w-.27)/N
 for(let i=0;i<N;i++){
 let x=a*(i-(N-1)/2)
 box(cream,x,.342,.038,a-.052,.104,.4,.046)
 box(S(0xd0a47d),x,.387,.038,a-.018,.008,.435,.022)
 }
 }else if(type==='diner'){
 box(iron,0,.04,0,1.52,.23,.64)
 box(cream,0,.27,.09,1.58,.16,.51,.075)
 for(let i=-3;i<=3;i++)box(i%2?cream:S(0xffefd2),i*.223,.29,-.25,.211,.68,.15,.024)
 for(let x of [-.824,.824])box(cream,x,.21,0,.1,.4,.68,.044)
 }else if(type==='commode'||type==='armoire'){
 let h=type==='commode'?.8:1.55,d=h<1?1.54:.81
 for(let x of [-1,1]) for(let z of [-.29,.29])post(iron,x*(d/2-.04),0,z,.035,h+.1)
 box(wood,0,.12,0,d-.1,h-.1,.58);box(oak,0,h,0,d,.066,.64)
 for(let i=0;i<(h<1?3:2);i++){
 let x=h<1?0:(i-.5)*.33,y=h<1?.145+i*.28:.16
 box(oak,x,y,.3,h<1?d-.18:.3,h<1?.25:1.27,.045,.009)
 if(h<1)for(let k of [-.4,.4])box(iron,k,y+.13,.34,.23,.028,.04,.008)
 else box(iron,x*.43,.78,.34,.023,.24,.035,.008)
 }
 }else if(type==='lanterne'){
 for(let y of [0,.12,.66])box(wood,0,y,0,.46,.046,.46)
 box(S(0xffe6a3,.8,{emissive:0x80521e}),0,.16,0,.35,.51,.35)
 for(let x of [-.2,.2])for(let z of [-.2,.2])post(wood,x,.04,z,.022,.76)
 for(let y of [.23,.31,.59])box(oak,0,y,0,.388,.019,.388,.009)
 }else if(type==='champignon'){
 put(J(S(0xffe1b4),0,0,0,.17,.42,.112))
 ball(cream,0,.43,0,.37,.23,.37)
 for(let i=0;i<7;i++){let t=i*6.283/7;ball(S(0xffefcf),.25*Math.cos(t),.581,.25*Math.sin(t),.054,.019,.054)}
 ball(S(0xffefcf),0,.65,0,.067,.017,.067)
 }else if(type==='livres'){
 for(let i=0;i<5;i++){
 let o=new W,m=S([0x824238,0x446764,0xcb8d40,0x38435c,0x8c3541][i])
 for(let y of [0,.085])o.add(j(m,0,y,0,.5,.014,.37))
 o.add(j(end,0,.041,0,.47,.074,.35),j(m,0,.041,.18,.5,.09,.024))
 for(let x of [-.2,.2])o.add(j(gold,x,.041,.194,.013,.08,.008))
 o.rotation.y=.27*Math.sin(i*4);o.position.y=.01+i*.1;put(o)
 }
 }else if(type==='cadeaux'){
 for(let [x,z,size,color] of [[-.16,-.1,.42,0xba2427],[.22,.05,.31,0x29664a],[-.07,.23,.21,0xffe6c6]]){
 let m=S(color),ribbon=color===0xffe6c6?S(0xd43727):gold
 box(m,x,.014,z,size,size,size,.012);box(m,x,size*.81,z,size+.024,size*.18,size+.024,.012)
 for(let t of [0,Math.PI/2]){
 let band=put(j(ribbon,x,size*.52,z,size*.14,size+.026,size+.045));band.rotation.y=t
 }
 for(let k of [-1,1]){let loop=put(new O(new Ft(size*.108,size*.032,6,14),ribbon));loop.position.set(x+k*size*.105,size*1.14,z);loop.rotation.z=k*.4}
 }
 }else if(type==='ours'){
 const fur=S(0xab6846),sn=S(0xefc798)
 ball(fur,0,.32,0,.24,.307,.185);ball(sn,0,.309,.077,.184,.236,.127)
 ball(fur,0,.69,0,.29,.26,.23);ball(sn,0,.632,.19,.132,.096,.073)
 ball(iron,0,.665,.265,.045,.032,.02)
 for(let k of [-1,1]){
 ball(fur,k*.213,.878,0,.099);ball(sn,k*.213,.878,.064,.061,.061,.03)
 ball(iron,k*.105,.734,.208,.023);ball(S(0xffffff),k*.105+.005,.74,.23,.006)
 ball(fur,k*.205,.132,.172,.137,.134,.18);ball(sn,k*.205,.13,.313,.094,.084,.034)
 ball(fur,k*.245,.34,0,.086,.173,.1).rotation.z=k*.38
 ball(S(0xa32a32),k*.061,.47,.147,.069,.049,.043)
 }
 ball(S(0xc7383a),0,.473,.18,.036)
 }else if(type==='bambou'){
 for(let i=-6;i<=6;i++){
 let x=i*.14,m=S(i%2?0xa9a95a:0xc2b875)
 post(m,x,0,0,.067,1.1);post(end,x,1.1,0,.058,.006)
 for(let y of [.23,.7])post(S(0x878048),x,y+i%3*.045,0,.07,.02)
 }
 for(let y of [.16,.9])rail(wood,0,y,.083,.045,1.82)
 }else if(type==='horloge'){
 let blue=S(0x244775)
 box(blue,0,.02,0,.55,.08,.28)
 rail(blue,0,.406,0,.366,.15,'x');rail(S(0xffedc5),0,.406,.08,.314,.03,'x')
 for(let i=0;i<12;i++){
 let t=i*Math.PI/6;put(j(blue,.266*Math.sin(t),.406+.266*Math.cos(t),.099,.012,.05,.01)).rotation.z=-t
 }
 for(let [t,h] of [[1.05,.236],[-1.1,.16]])put(j(blue,h/2*Math.sin(t),.406+h/2*Math.cos(t),.112,.022,h,.014)).rotation.z=-t
 ball(gold,0,.406,.13,.03)
 }else if(type==='tonneau'){
 for(let i=0;i<16;i++){
 let t=i*Math.PI/8
 put(j(i%2?oak:wood,.303*Math.sin(t),.41,.303*Math.cos(t),.121,.82,.04)).rotation.y=t
 }
 post(end,0,.785,0,.29,.02)
 for(let y of [.05,.19,.59,.73])post(iron,0,y,0,.347,.048)
 }else if(type==='bibliotheque'){
 box(wood,0,0,-.17,1.53,1.47,.05)
 for(let x of [-.745,.745])box(oak,x,0,0,.07,1.47,.42)
 for(let i=0;i<4;i++){
 let y=i*.47;box(oak,0,y,0,1.61,.062,.46)
 if(i===3)continue
 for(let k=0;k<12;k++){
 let x=k*.115-.632,h=.24+.11*Math.abs(Math.sin(k*57+i))
 put(j(S([0x713239,0x4a7263,0xba9042,0x344459,0x8c5635][(i*4+k)%5]),x,y+.068+h/2,.016,.105,h,.302))
 put(j(gold,x,y+.035+h,.17,.1,.012,.007))
 }
 }
 }else if(type.startsWith('tapis')){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=384
 let c=canvas.getContext('2d')
 for(let x=0;x<8;x++)for(let y=0;y<8;y++){
 c.fillStyle=type==='tapissauge'?'#ebd9b6':type==='tapispatch'?['#ee938a','#94c6b5','#e7c576','#f4e3bf','#739da2'][(x+y*3+Math.floor(x/2)*Math.floor(y/2))%5]:y%2?'#fff5de':'#415163'
 c.fillRect(x*48,y*48,48,48)
 if(type==='tapissauge'){
 c.save();c.translate(x*48+24,y*48+24);c.rotate((x+y)%2?.66:-.66)
 c.fillStyle=(x+y)%2?'#7b9553':'#4c7348';c.beginPath();c.ellipse(0,0,10,23,0,0,7);c.fill();c.fillStyle='#e3d8ac';c.fillRect(0,-18,1,42);c.restore()
 }
 }
 c.strokeStyle='#644733';c.lineWidth=7;c.strokeRect(0,0,384,384);c.strokeStyle='#fff4c6';c.lineWidth=3;c.setLineDash([5,4]);c.strokeRect(8,8,368,368)
 let tex=new Bt(canvas);tex.colorSpace=ct
 put(j(new Qe({map:tex,roughness:1}),0,.01,0,1.88,.018,1.88))
 }else if(type==='ammonite'){
 post(wood,0,0,0,.393,.083);post(oak,0,.083,0,.37,.025)
 post(iron,0,.1,0,.017,.325)
 box(gold,0,.02,.39,.189,.053,.012,.003)
 for(let i=0;i<78;i++){
 let t=i*.172,r=.029*Math.exp(.167*t)
 let rib=ball(S(i%3?0xb89767:0xc2a677),r*Math.cos(t),.51+r*Math.sin(t),0,r*.39+.01,r*.184+.014,r*.39+.02)
 rib.rotation.z=t+.16
 }
 }else if(type==='retro'){
 box(iron,0,.018,0,.74,.064,.53)
 post(iron,0,.07,0,.095,.57)
 box(S(0xb9c0c6,.4,{metalness:.45}),0,.63,0,1.49,.044,.74,.06)
 box(S(0xd54239),0,.682,0,1.46,.036,.71,.055)
 }else if(type==='table'){
 for(let x of [-.75,.75])for(let z of [-.31,.31])box(iron,x,0,z,.055,.69,.055,.009)
 for(let z of [-.31,.31])box(iron,0,.61,z,1.54,.06,.055)
 for(let i=-1;i<=1;i++)box(i?oak:end,0,.69,i*.275,1.79,.069,.254)
 }
 return g
}

