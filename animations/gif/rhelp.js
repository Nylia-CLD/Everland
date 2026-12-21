async function place(tool, x, z, facing){
  await p.evaluate(([tool,x,z,f])=>{ const g=window.__game; g.save.tool=tool; g.player.setTool(g.toolKey?g.toolKey():tool);
    if(x!=null){ g.pos.set(x, window.__hAt(x,z), z); g.player.root.position.copy(g.pos);} g.facing=f; g.player.root.rotation.y=f; g.busy=false; g.lastAct=0; g.moveAnim=null; },[tool,x,z,facing]);
}
async function cam(side, dist, h, fwd, lookH){   // caméra fixe, de côté par rapport au regard initial
  await p.evaluate(([side,dist,h,fwd,lookH])=>{ const g=window.__game; const P0=g.pos.clone(), f=g.facing; const V=P0.constructor;
    const q=P0.clone().add(new V(Math.sin(f)*fwd,0,Math.cos(f)*fwd)); const a=f+side;
    g.updateCamera=function(){ const c=this.camera; c.position.set(q.x+Math.sin(a)*dist,q.y+h,q.z+Math.cos(a)*dist); c.lookAt(q.x,q.y+lookH,q.z); }; },[side,dist,h,fwd,lookH]);
}
async function spot(){ return p.evaluate(()=>{ const g=window.__game, M=window.__map; const things=[...g.island.things.values()].map(t=>t.mesh.position); let best=null;
    for(let j=3;j<M.H-3;j++)for(let i=3;i<M.W-3;i++){ let ok=true; for(let dj=-3;dj<=3&&ok;dj++)for(let di=-3;di<=3&&ok;di++){ const k=M.idx(i+di,j+dj); if(M.cell[k]!=='grass'||g.island.occ[k]) ok=false;} if(!ok) continue;
      const w=M.toWorld(i,j); if(things.some(q=>Math.hypot(q.x-w.x,q.z-w.z)<3.2)) continue; const d=Math.hypot(w.x-g.pos.x,w.z-g.pos.z); if(!best||d<best.d) best={d,x:w.x,z:w.z}; }
    return best; }); }
