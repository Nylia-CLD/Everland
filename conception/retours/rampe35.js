function rampDeco35(n){
 /* rampe plus jolie (lot 35) : marches de pierre arrondies plus nombreuses, légèrement irrégulières, avec bordures de pierre des deux côtés */
 const grp=new W,du=n.u1-n.u0,dv=n.v1-n.v0,len=Math.hypot(du,dv),yaw=Math.atan2(du,-dv),count=Math.max(4,Math.round(len/.42)),au=du/len,av=dv/len,pu=-av,pv=au
 const stones=[S(13221806,.85),S(12432032,.85),S(13945528,.85),S(11971232,.9)],kerb=S(9867904,.92),step=len/count
 for(let l=0;l<count;l++){
  const h=(l+.5)/count,u=n.u0+du*h,v=n.v0+dv*h,p=bn(u-.5,v-.5),y=_e(p.x,p.z),jit=((l*7919)%13-6)/150
  const slab=_(stones[(l*5)%4],p.x,y-.04,p.z,n.w*.84,.13,step*.88,.045);slab.rotation.y=yaw+jit;slab.castShadow=slab.receiveShadow=!0;grp.add(slab)
  for(const side of[-1,1]){const ku=u+pu*side*(n.w/2-.04),kv=v+pv*side*(n.w/2-.04),kp=bn(ku-.5,kv-.5),ky=_e(kp.x,kp.z),curb=_(kerb,kp.x,ky+.01,kp.z,.17,.2,step*.97,.035);curb.rotation.y=yaw;curb.castShadow=curb.receiveShadow=!0;grp.add(curb)}
 }
 return grp
}
function ladder35(height){
 /* échelle en bois (lot 35) : deux montants, un barreau tous les ~28 cm selon la hauteur, chevilles et patins */
 const grp=new W,rail=S(9067051,.82),rung=S(11039818,.75),iron=S(4868682,.5),count=Math.max(5,Math.round(height/.28))
 for(const side of[-1,1]){const r=_(rail,side*.23,0,0,.075,height,.06,.02);r.castShadow=!0;grp.add(r);grp.add(_(iron,side*.23,0,0,.1,.06,.08,.015))}
 for(let k=0;k<count;k++){const y=(k+.7)*height/(count+.4),b=_(rung,0,y-.022,0,.52,.045,.05,.018);b.rotation.y=((k*37)%5-2)*.012;b.castShadow=!0;grp.add(b);for(const side of[-1,1])grp.add(_(iron,side*.23,y-.015,.032,.03,.03,.012,.006))}
 return grp
}
