from pathlib import Path
import tempfile,subprocess
D=Path(tempfile.gettempdir())/'ile19qa'
files={}
for mode in ['TEST','jeu']:
 f=Path('Petite Ile a Deux - '+mode+'.html')
 src=D/('before33'+mode+'.html')
 if not src.exists():src.write_bytes(f.read_bytes())
 s=src.read_bytes().decode()
 def sub(x,y):
  global s
  assert x in s,x[:70]
  s=s.replace(x,y)
 def span(x,y,z):
  global s
  i=s.index(x);j=s.index(y,i+len(x));s=s[:i]+z+s[j:]

 sub('c(-35,-7,6.55,8)','c(-35,-7,6.55,8)')
 sub('m(g,[-1,1]),m(A,[1]),m(p,[-1]),','m(g,[-1,1]),m(A,[-1,1]),m(p,[-1,1]),')
 sub('e.add(j(d,V,s/2,(ne+Ae)/2,.3,s,Ae-ne)),e.add(j(l,V,.5,(ne+Ae)/2,.36,1,Ae-ne)),e.add(j(h,V,1.02,(ne+Ae)/2,.4,.06,Ae-ne)),','e.add(j(S(0x45646b),V,s/2,(ne+Ae)/2,.3,s,Ae-ne)),')
 sub('e.add(j(d,V,3.1+(s-3.1)/2,0,.3,s-3.1,3.2)),e.add(j(h,V,3.05,0,.42,.14,3.4));','')
 sub('e.add(j(l,0,.5,-6.95,14,1,.08)),e.add(j(h,0,1.02,-6.92,14,.06,.12));','e.add(j(S(0xc3b89e),0,.28,-6.91,13.97,.56,.11));')
 sub('for(let [x,z,w] of [[0,-6.87,13.8],[17.46,-6.87,20.7],[74,-6.87,75.6]])','for(let [x,z,w] of [[74,-6.87,75.6]])')
 sub('),e.add(Se),e.add(j(S(Ae==="Océan"?', '),Ae==="Océan"&&e.add(Se),e.add(j(S(Ae==="Océan"?')
 sub('Q(-14,-5.7,12.4,1.9,"Océan",K),Q(-15.3,3.8,10.8,1.6,"Eau douce",Z.filter(x=>x.where!=="mer"))','Q(-17.96,-5.46,6.78,2.38,"Océan",K),Q(-10.96,-5.46,5.92,2.38,"Eau douce",Z)')
 sub('it.scale.multiplyScalar(ye.look.shape==="fish"?1.1:.76)','it.scale.multiplyScalar(ye.look.shape==="fish"?.82:.61)')
 sub('rx:oe/2-.45,rz:ne/2-.35','rx:oe/2-.69,rz:ne/2-.57')
 sub('for(const F of[-2.2]){const V=atelierIle("rondins",2.4);','''for(const F of[4.6]){const V=new W;V.add(_(S(0x376b74),0,.37,0,2.46,.13,.51,.055));for(let side of [-1,1])V.add(j(S(0xb7c9c4),side*.89,.19,0,.135,.38,.43));''')
 span('ce=[[10.4',';ce.forEach','ce=[[10.2,-4.55,4,2],[15.05,-4.55,4,2],[19.9,-4.55,4,2],[24.75,-4.55,4,2],[12.625,3.45,4,2],[17.475,3.45,4,2],[22.325,3.45,4,2]]')
 sub('Ne.rotation.y=-Math.PI/2,e.add(Ne)','''Ne.rotation.y=-Math.PI/2,e.add(Ne)
 ;let guide=Qt("Jardin  →",2.05);guide.position.set(26.65,2.62,-1.62);e.add(guide)
 for(let x of [24,25,26,27])for(let sign of [-1,1]){let arrow=j(S(0x397863),x,.027,sign*.15,.373,.027,.088);arrow.rotation.y=sign*.83;e.add(arrow)}
 ;e.add(j(S(0x456953),27.94,1.26,0,.09,2.52,2.1)),e.add(j(S(0xdac095),27.85,2.53,0,.23,.09,2.4))''')
 sub('{const oe=new O(new zt(30,.2,22)','''const startGarden=e.children.length;{const oe=new O(new zt(30,.2,22)''')
 sub('const Ce=Hs(76,t,','const startUpper=e.children.length;const Ce=Hs(76,t,')
 sub('e.add(j(S(0x102537),0,-.36,0,350,.16,120))','''let zones=[new W,new W,new W]
 e.children.slice().forEach((v,k)=>zones[k<startGarden?0:k<startUpper?1:2].add(v))
 e.add(...zones);r.zones33=zones
 let low=zones[0],dark=S(0x234d57),stone=S(0x83998c)
 for(let [side,x,mat] of [[-1,-35,dark],[1,28,stone]]){
 let wall=j(mat,x+side*.12,5,0,.24,10,14.4);low.add(wall)
 for(let z of [-6.85,-1.3,1.3,6.85])low.add(j(S(0xd2c399),x-side*.016,2.56,z,.108,5.12,.12))
 }
 for(let [x,w,mat] of [[-21,28,dark],[0,14,S(0xdcd4c1)],[17.5,21,stone]]){
 low.add(j(mat,x,5,-7.24,w+.02,10,.16))
 }
 let south=j(dark,-3.5,5,7.13,63,.24*42,.24);low.add(south);r.south33=south
 for(let [idx,x,w] of [[0,-3.5,63],[2,74,76]])zones[idx].add(j(S(0x254751),x,-.15,10.05,w,.25,6.1))
 e.add(j(S(0x102537),0,-.36,0,350,.16,120))''')
 span('if(!room.ranges29)','this.scene.fog.color.set(0x16333f)','''let active=x< -42?1:up?2:0
 room.zones33.forEach((v,i)=>v.visible=i===active)
 room.south33.visible=Math.cos(yaw)<-.05
 ''')
 sub('let cam=this.camera;cam.position.set(t.x+Math.sin(yaw)*dist,t.y+height*zoom,t.z+Math.cos(yaw)*dist)','''let cam=this.camera
 if(m){
 let garden=x< -42,lo=garden?-71.25:up?36:-35,hi=garden?-48.6:up?112:28
 let pad=Math.min((hi-lo)/3.2,dist*.56*cam.aspect),cx=Math.max(lo+pad,Math.min(hi-pad,x)),z=t.z-dt.z
 let fx=x+(cx-x)*.67,fz=Math.max(-3.15,Math.min(3.55,z))
 if(Math.abs(Math.sin(yaw))>.18){fx=x;fz=z}
 cam.position.set(dt.x+fx+Math.sin(yaw)*dist,t.y+height*zoom,dt.z+fz+Math.cos(yaw)*dist)
 cam.lookAt(dt.x+fx,t.y+focus,dt.z+fz)
 cam.near=.075;cam.fov=49;cam.updateProjectionMatrix();return}
 cam.position.set(t.x+Math.sin(yaw)*dist,t.y+height*zoom,t.z+Math.cos(yaw)*dist)''')
 sub('if(this.seat)return this.standUp();{const i=performance.now()', '''if(this.seat)return this.standUp();if(this.interior?.kind==="musee"&&this.passage33())return;{const i=performance.now()''')
 sub('interiorAction(){const e=this.interior,t=this.interiorBld;', '''passage33(push=false){
 let x=this.pos.x-dt.x,z=this.pos.z-dt.z
 let door=this.interior.spots.find(v=>v.manual22&&Math.abs(z-v.z)<1.48&&Math.abs(x-v.x)<1.49)
 if(!door||this.moveAnim||this.ui.blocking())return false
 let sign=door.x>0?1:-1
 if(push&&(Math.sin(this.facing)*sign<.68||sign*(x-door.x)<.36||!(this.joy.on||["q","d","a","arrowleft","arrowright","z","s","w","arrowup","arrowdown"].some(k=>this.keys.has(k)))))return false
 if(this.busy||performance.now()<(this.cool33||0))return false
 this.cool33=performance.now()+900;this.stairsLock=false;this.takeStairs(door.data);return true}
 interiorAction(){const e=this.interior,t=this.interiorBld;''')
 sub('this.stairsLock=!1}const t=this.intNpc;', 'this.stairsLock=!1;if(n.kind==="musee"&&!r)this.passage33(true)}const t=this.intNpc;')

 sub('e.add(j(S(0x102537),0,-.36,0,350,.16,120))','zones[0].add(j(S(0x173444),0,-.36,0,150,.16,120));zones[2].add(j(S(0x173444),74,-.36,0,150,.16,120))')
 sub('new zt(30,.2,22),S(8176746,.95)','new zt(58,.2,58),S(8176746,.95)')
 sub('sand=S(0xb99f79)','sand=S(0xa6bcb5)')
 sub('[[10.2,-4.55','[[10.2,-4.55')
 sub(',3.45,4,2]',',4.21,4,2]')
 sub('j(X,F,ke,V-ne/2,oe-.06,.035,.035)','j(X,F,ke,V-ne/2,oe-.06,.022,.022)')
 sub('const re=J(S(8016438,.8),F-.3,.6+.2,V,.04,oe*.7,.03,8);re.rotation.z=Math.PI/2-.25,re.position.x=F,re.position.y=.6+.45,e.add(re),','''const re=J(S(8016438,.8),0,0,0,.053,oe*.62,.034,8);re.rotation.z=Math.PI/2-.125,re.position.set(F,1.01,V-.17),e.add(re),''')
 sub('if(Math.abs(Math.sin(yaw))>.18){fx=x;fz=z}', '''let sx=Math.sin(yaw),sz=Math.cos(yaw),blend=Math.min(1,Math.abs(sx)*2)
 fx+=(x-fx)*blend;fz+=(z-fz)*blend
 let travel=dist,limit=(margin,rate)=>{if(rate>.001)travel=Math.min(travel,Math.max(.13,margin/rate))}
 if(!garden){
 limit(hi-fx-.25,sx);limit(fx-lo-.25,-sx);limit(fz+6.6,-sz)
 if(!up){
 for(let plane of [-7,7])if((plane-fx)*sx>0&&Math.abs(z)>1.24)limit(Math.abs(plane-fx)-.22,Math.abs(sx))
 }
 }
 let lift=Math.sqrt(Math.max(0,dist*dist-travel*travel))
 dist=travel; height=Math.hypot(height*zoom-focus,lift)/zoom+focus/zoom
 if(travel<.7){fx=x;fz=z}
 ''')
 sub('room.south33.visible=Math.cos(yaw)<-.05','room.south33.visible=Math.cos(yaw)<-.05')
 sub('if(this.interior?.kind==="musee"){this.scene.background.set(0x16333f);','if(this.interior?.kind==="musee"){this.hemi.intensity=Math.max(1.05,this.hemi.intensity);this.scene.background.set(0x16333f);')
 sub('room.zones33.forEach((v,i)=>v.visible=i===active)','room.zones33.forEach((v,i)=>v.visible=i===active)')
 sub('for(let [x,w,mat] of [[-21,28,dark]', 'for(let [x,w,mat] of [[-21,28,dark]')
 sub('low.add(j(mat,x,5,-7.24,w+.02,10,.16))','low.add(j(mat,x,5,-7.24,w+.02,10,.16))')
 sub('cam.near=.075;cam.fov=49;cam.updateProjectionMatrix();return','cam.near=.075;cam.fov=49;cam.updateProjectionMatrix();return')
 script=D/(mode+'33.mjs')
 script.write_bytes(s.split('<script type="module">')[1].split('</script>')[0].encode())
 subprocess.run(['node','--check',str(script)],check=True)
 assert f.read_bytes()==src.read_bytes() or f.read_bytes()==(D/('last33'+mode)).read_bytes()
 files[f]=(s.encode(),mode)
for f,(s,mode) in files.items():
 (D/('last33'+mode)).write_bytes(s)
 f.write_bytes(s)
 print(f,len(s))
