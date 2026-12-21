import bpy as b, os, json, math, bmesh
from mathutils import Vector,noise
from math import sin,cos
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
pts=[(-.51,-.08),(-.39,-.32),(-.16,-.43),(.23,-.39),(.49,-.19),(.46,.19),(.19,.41),(-.29,.35)]
v=[]
for k,dx,dy,H in [(.92,0,0,[-.04]*8),(1,0,0,[.18,.13,.21,.14,.12,.19,.16,.12]),(.84,.018,.02,[.32,.37,.31,.36,.25,.38,.28,.39]),(.51,-.065,.01,[.42,.51,.55,.49,.42,.49,.53,.49])]:
 for i,(x,y) in enumerate(pts):v.append((k*x+dx,k*y+dy,H[i]))
v.append((-.09,-.01,.54))
F=[tuple(reversed(range(8)))]
for i in range(8):
 j=(i+1)%8
 for t in (0,8,16):
  a,c=i+t,j+t
  F.extend([(a,c,c+8),(a,c+8,a+8)] if i%2 else [(a,c,a+8),(a+8,c,c+8)])
 F.append((24+i,24+j,32))
me=b.data.meshes.new('Granit');me.from_pydata(v,[],F);me.update()
bm=bmesh.new();vs=[bm.verts.new(co) for co in v];bmesh.ops.convex_hull(bm,input=vs);bm.to_mesh(me);me.update()
a=b.data.objects.new('Granit du cap',me);S.collection.objects.link(a);a.select_set(True);b.context.view_layer.objects.active=a
m=a.modifiers.new('Cassures','BEVEL');m.width=.021;m.segments=3;m.angle_limit=.24
b.ops.object.modifier_apply(modifier=m.name)
me.remesh_voxel_size=.019
b.ops.object.voxel_remesh()
m=a.modifiers.new("Poli","SMOOTH");m.iterations=4;m.factor=.7;b.ops.object.modifier_apply(modifier=m.name)
me=a.data
def n(p):return noise.noise(p,noise_basis='PERLIN_NEW')
colors=me.color_attributes.new(name='Mineral',type='FLOAT_COLOR',domain='POINT')
def band(x):return max(0,1-abs(x))
data=[]
for vert in me.vertices:
 p=vert.co;x,y,z=p
 h=z+.19*x+.12*y+.034*n(p*6)+.009*n(p*22)
 seam=band((h-.245)/.022)*min(1,max(0,.7-2*x))
 light=band((h-.287)/.014)
 vert.co+=Vector((x,y,z-.19)).normalized()*(.014*n(p*8)+.004*n(p*29)-.009*seam)
 f=(.29+.19*n(p*4)+.159*n(p*17)+.096*n(p*42)-.168*seam+.136*light+.024*sin(h*76))*(.72+.28*min(1,max(0,z*4)))
 c=[f*.95,f,f*1.065]
 colors.data[vert.index].color=(*c,1)
 data.extend(round(t,4) for t in [p.x,p.z,-p.y,*c])
for face in me.polygons:face.use_smooth=True
me.update()
m=a.modifiers.new("Jeu","DECIMATE");m.ratio=.38;b.ops.object.modifier_apply(modifier=m.name)
me=a.data
data=[round(f,4) for u in me.vertices for f in (u.co.x,u.co.z,-u.co.y,*me.color_attributes["Mineral"].data[u.index].color[:3])]
json.dump([data,[i for t in me.loop_triangles for i in t.vertices]],open(root+'/blender/granit.json','w'),separators=(',',':'))
mat=b.data.materials.new('Gneiss');mat.use_nodes=True;nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF');vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Mineral';nt.links.new(vc.outputs[0],bs.inputs[0]);bs.inputs['Roughness'].default_value=.92
bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.008;bump.inputs['Strength'].default_value=.42
grain=nt.nodes.new('ShaderNodeTexNoise');grain.inputs['Scale'].default_value=92
nt.links.new(grain.outputs[0],bump.inputs['Height']);nt.links.new(bump.outputs[0],bs.inputs['Normal']);me.materials.append(mat)
def mat(name,c):
 m=b.data.materials.new(name);m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs[0].default_value=(*c,1);return m
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=root+'/blender/Pierre03.blend')
a.location.x=-.57
other=a.copy();S.collection.objects.link(other);other.location.x=.57;other.rotation_euler.z=2.3
b.ops.mesh.primitive_plane_add(size=200);b.context.object.data.materials.append(mat('Lin',(.79,.725,.59)))
S.world=b.data.worlds.new('Ciel');S.world.color=(.49,.53,.61)
for p,power,size in [((-3,-4,6),440,4),((2,3,4),310,3)]:
 b.ops.object.light_add(type='AREA',location=p);o=b.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(0,-6,4.4));S.camera=o=b.context.object;o.rotation_euler=(Vector((0,0,.23))-o.location).to_track_quat('-Z','Y').to_euler();o.data.type='ORTHO';o.data.ortho_scale=2.36
S.render.engine='CYCLES';S.cycles.samples=10;S.cycles.use_denoising=True
S.render.resolution_x=1400;S.render.resolution_y=560;S.render.resolution_percentage=100
S.render.filepath=root+'/planches/Pierre03.png';b.ops.render.render(write_still=True)






