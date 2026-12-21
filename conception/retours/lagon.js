function shark20(size){
 let g=new W,gray=S(0x456479,.52),belly=S(0xdce9ea,.61),black=S(0x162935),white=S(0xbdd2d7)
 const pts=[],col=[],idx=[],sections=[[-1.38,.054,.072,.07],[-1.08,.085,.104,.04],[-.65,.145,.165,.018],[-.16,.228,.255,0],[.22,.246,.253,.003],[.51,.196,.183,.015],[.74,.139,.108,.028],[.9,.05,.055,.04],[.925,.003,.012,.04]]
 sections.forEach(([z,w,h,dy],i)=>{for(let k=0;k<24;k++){let a=k*Math.PI/12,y=Math.sin(a);pts.push(w*Math.cos(a),dy+h*y,z);let color=new fe(0x304960).lerp(new fe(0x8eabba),Math.min(1,(1-y)*.72));if(y<-.22)color.set(0xd7e3df);col.push(color.r,color.g,color.b);let f=i*24+k,t=i*24+(k+1)%24;if(i)idx.push(f-24,t-24,f,t-24,t,f)}})
 let geo=new Dt;geo.setAttribute("position",new Ut(new Float32Array(pts),3));geo.setAttribute("color",new Ut(new Float32Array(col),3));geo.setIndex(idx);geo.computeVertexNormals();g.add(new O(geo,new Qe({vertexColors:true,roughness:.48})))
 function fin(points){let shape=new Zt;shape.moveTo(...points[0]);for(let p of points.slice(1))shape.lineTo(...p);shape.closePath();let m=new O(new ri(shape,{depth:.018,bevelThickness:.006,bevelSize:.009,bevelSegments:2}),gray);m.rotation.y=-Math.PI/2;g.add(m);return m}
 fin([[.16,.205],[-.17,.57],[-.195,.35],[-.29,.21]]);fin([[-.81,.123],[-.96,.237],[-.96,.1]])
 fin([[-1.18,.08],[-1.79,.57],[-1.64,.225],[-1.46,.06],[-1.63,-.225],[-1.36,-.09]])
 for(let side of [-1,1]){
 let wing=fin([[.27,0],[-.26,.515],[-.11,.16],[-.19,0]]);wing.rotation.order="ZYX";wing.rotation.z=side*1.86;wing.position.set(side*.165,-.078,0)
 g.add(ue(black,.152*side,.052,.695,.026,.027,.039),ue(white,.174*side,.064,.709,.007))
 for(let i=0;i<5;i++){let b=ue(black,side*(.231-i*.008),-.019,.254+.046*i,.007,.072,.007);b.rotation.x=-.18}
 }
 g.add(ue(black,0,-.067,.703,.134,.009,.038))
 g.scale.setScalar(size);return g
}
function tunnel20(e,c,r,stock){
 const water=new Qe({color:0x188caa,transparent:true,opacity:.26,depthWrite:false,roughness:.19,side:bt}),steel=S(0x24445a,.34),light=S(0x8cdbe2,.3,{emissive:0x296776}),sand=S(0xb99f79)
 const tx=-26.7
 for(let side of [-1,1]){
 let z=side*3.93;e.add(j(water,tx,2.38,z,9.96,4.76,4.52),j(sand,tx,.14,z,9.96,.28,4.5),j(steel,tx,.26,side*1.685,10,.51,.09),j(light,tx,.54,side*1.685,10,.05,.08))
 c(tx-5,tx+5,z-2.27,z+2.27)
 for(let k=0;k<29;k++){
 let x=tx-4.45+(k*1.73)%8.9,zz=z+1.48*Math.sin(k*57)
 let base=Nh(k);base.scale.setScalar(.38+k%5*.16);base.position.set(x,.26,zz);e.add(base)
 for(let jx=0;jx<4;jx++){let weed=ue(S([0x329d86,0x457569,0x7d9952,0x378384][jx]),x+jx*.063,.53,zz,.044,.27+.22*(1+Math.sin(k*5+jx)),.052);weed.rotation.z=(jx-2)*.24;e.add(weed)}
 }
 }
 e.add(j(water,tx,4.01,0,9.96,1.46,3.34))
 for(let i=0;i<6;i++){
 let x=tx-4.96+i*1.984
 for(let sign of [-1,1])e.add(J(steel,x,0,sign*1.63,.068,1.6))
 let rim=new O(new Ft(1.63,.074,8,36,Math.PI),steel);rim.rotation.y=Math.PI/2;rim.position.set(x,1.6,0);e.add(rim)
 }
 const glass=new O(new At(1.65,1.65,9.95,32,1,true,0,Math.PI),water);glass.rotation.z=Math.PI/2;glass.position.set(tx,1.6,0);e.add(glass)
 let plaque=Qt('Tunnel du grand large',3.3);plaque.position.set(-21.61,3.62,0);plaque.rotation.y=Math.PI/2;e.add(plaque)
 for(let k=0;k<stock.length;k++){
 let fish=stock[k],o=Da({...fish.look,id:fish.id},Math.min(fish.size,2.4)),z=k%2?-4:4
 o.position.set(tx,1.66,z);o.name='swim2';o.userData={cx:tx,cz:z,rx:3.26,rz:.94,y:1.55+k%3*.65,ph:k,sp:.32,off:0};e.add(o)
 r.spots.push({x:tx-4+(k%7)*1.25,z:Math.sign(z)*1.2,r:.65,kind:'exhibit',label:fish.name+' · Grand large'})
 }
 let sharks=[shark20(1.1),shark20(.93)];e.add(...sharks)
 r.animate20=t=>sharks.forEach((v,k)=>{let a=t*.228+k*Math.PI;v.position.set(tx+3.03*Math.sin(a),3.91+.1*Math.sin(a*2),4.56*Math.cos(a));v.rotation.y=Math.atan2(3.03*Math.cos(a),-4.56*Math.sin(a));v.rotation.z=.074*Math.sin(a)})
 r.animate20(0)
 r.spots.push({x:-22.3,z:0,r:.84,kind:'exhibit',label:'Requins du tunnel · Résidents du bassin marin'})
}

