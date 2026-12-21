// Une case conserve sa hauteur de plateau et son état d'eau séparément.
terrain20(style,i,jj){
 if(this.interior||this.where!=="home"||this.swimming)return this.ui.toast("Place-toi dehors, sur ton île.")
 let id=Le(i,jj),cell=We[id],island=this.island,key="relief:"+i+","+jj,center=bn(i,jj),msg=t=>this.ui.toast(t)
 if(style==="rampe"){this.cancelPlacing();if(!this.removeRampHere())msg("Approche-toi de la rampe à retirer.");return}
 if(!ht(i-1,jj-1)||!ht(i+1,jj+1)||["sea","sand","ramp"].includes(cell)||island.occ[id]||island.things.has("path:"+i+","+jj)||island.buildings.some(b=>Math.abs(center.x-b.door.x)<1.2&&Math.abs(center.z-b.door.z)<1.6))return msg("Il faut une case libre, loin du sable, des rampes et des entrées.")
 if(Math.hypot(center.x-this.pos.x,center.z-this.pos.z)<.75)return msg("Recule d’un pas.")
 const water=cell==="river"||cell==="pond"
 if(style==="eau"&&water||style==="terre"&&!water)return msg("La case est déjà de ce type.")
 if(style==="eau"&&cell==="cliff")return msg("Aplanis d’abord la falaise.")
 let level=zn[id]
 if(style==="haut"||style==="bas"){
 if(water)return msg("Comble d’abord la rivière.")
 level+=style==="haut"?1:-1
 if(level<1||level>4)return msg("Limite de hauteur atteinte.")
 }
 this.net.edit(key,style==="annuler"?null:{level,water:style==="eau"})
 this.sfx.play("pop")
}
relief20(){
 const island=this.island
 if(!island||this.where!=="home")return
 const values=Object.entries(this.edits).filter(([k,v])=>k.startsWith('relief:')&&v)
 if(!values.length&&!island.original20)return
 let raw=island.original20??={h:Ot.slice(),m:Ri.slice(),w:vi.slice(),cells:We.slice(),levels:zn.slice()}
 Ot.set(raw.h);Ri.set(raw.m);vi.set(raw.w)
 for(let i=0;i<We.length;i++){We[i]=raw.cells[i];zn[i]=raw.levels[i]}
 const verts=new Map()
 for(const [key,v] of values){
 let [x,z]=key.slice(7).split(',').map(Number)
 if(!ht(x,z)||!Number.isInteger(v.level)||v.level<1||v.level>4)continue
 let id=Le(x,z)
 if(island.occ[id]===2||["sea","sand","ramp"].includes(raw.cells[id]))continue
 We[id]=v.water?"river":"grass";zn[id]=v.level
 for(let a=0;a<=Ze;a++)for(let b=0;b<=Ze;b++){
 let k=(z*Ze+b)*Be+x*Ze+a,edge=a===0||b===0||a===Ze||b===Ze
 let p=verts.get(k)||{sum:0,count:0,water:0,total:edge?(a%Ze===0&&b%Ze===0?4:2):1}
 p.sum+=.54+(v.level-1)*rc;p.count++;p.water+=v.water?1:0;verts.set(k,p)
 }
 }
 for(const [k,p] of verts){
 let f=p.count/p.total,level=(raw.w[k]+.24)*(1-f)+p.sum/p.total,m=raw.m[k]*(1-f)+p.water/p.total
 vi[k]=level-.24;Ri[k]=m;Ot[k]=level-.62*m
 }
 const ground=this.world.getObjectByName('terrain')
 if(ground){this.world.remove(ground);ground.geometry.dispose();ground.material.dispose()}
 this.world.add(g6(island.season,"normal"))
 this.world.remove(this.water.group);Sr(this.water.group)
 this.water=A6(island.season,"normal");this.world.add(this.water.group)
 for(let o of [...island.scene.children])if(o.name==="cascade"||o.name==="foam")island.scene.remove(o)
 island.falls=[];island.foam=[];island.addFalls();this.waterCells=null
}
changeRoom20(part){
 const current=this.interiorBld
 if(!current||current.kind!=="house"||current.villager)return
 if(this.seat)this.standUp()
 let main=current.main20||current,building=part?{...main,id:main.id+"__"+part,main20:main}:main
 const room=iw(building.id,!part&&this.has("agrandir"),this.edits["int:"+building.id]||[],null,this.edits["style:"+building.id])
 this.ui.closeAll();this.decorating=false;this.cancelPlacing();this.deco=false
 this.scene.remove(this.interior.group);Sr(this.interior.group)
 room.group.position.copy(dt);this.scene.add(room.group);this.interior=room;this.interiorBld=building
 this.pos.copy(room.spawn).add(dt);this.player.root.position.copy(this.pos);this.exitHold=0;this.sfx.play("door")
 this.ui.toast(part==="haut"?"Chambre à l’étage":part==="atelier"?"Atelier":"Séjour")
}

