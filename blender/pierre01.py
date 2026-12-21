import bpy as b, math, random, os
from mathutils import Vector
from math import sin,cos,pi
r=random.Random(92)
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
def mat(name,c):
 m=b.data.materials.new(name);m.diffuse_color=(*c,1);m.node_tree.nodes.get("Principled BSDF").inputs[0].default_value=(*c,1);return m
stone=mat('Granit de rive',(.35,.34,.32))
stone.use_nodes=True
N=stone.node_tree.nodes
L=stone.node_tree.links.new
bs=N.get('Principled BSDF')
def noise(scale):
 a=N.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=scale
 L(tex.outputs['Object'],a.inputs[0]);return a.outputs[0]
tex=N.new('ShaderNodeTexCoord')
ramp=N.new('ShaderNodeValToRGB')
L(noise(3.6),ramp.inputs[0])
for e,p,c in zip(ramp.color_ramp.elements,[.28,.72],[(.18,.185,.21),(.49,.446,.379)]):
 e.position=p;e.color=(*c,1)
L(ramp.outputs[0],bs.inputs[0])
bump=N.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.28;bump.inputs['Distance'].default_value=.013
L(noise(64),bump.inputs['Height']);L(bump.outputs[0],bs.inputs['Normal'])
def block(name,pts,h):
 verts=[]
 for z,k,dx in [(-.06,.88,0),(.24,1,0),(.79,.88,-.04),(1,.67,-.08)]:
  for x,y in pts:
   verts.append((x*k+dx,y*k,h*z+(.09*x+.045*y if z>0 else 0)))
 n=len(pts);faces=[tuple(reversed(range(n))),tuple(range(3*n,4*n))]
 for j in range(3):
  for i in range(n):
   a=j*n+i;d=j*n+(i+1)%n;faces.append((a,d,d+n,a+n))
 me=b.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
 o=b.data.objects.new(name,me);S.collection.objects.link(o);me.materials.append(stone)
 b.context.view_layer.objects.active=o
 m=o.modifiers.new('Poli','BEVEL');m.width=.115;m.segments=5;m.angle_limit=.18
 b.ops.object.modifier_apply(modifier=m.name)
 for p in me.polygons:p.use_smooth=True
 o.modifiers.new('Plans','WEIGHTED_NORMAL')
 return o
a=block('Roche', [(-.98,-.25),(-.67,-.69),(-.1,-.8),(.45,-.58),(.64,.09),(.53,.57),(-.08,.75),(-.73,.54),(-1,.16)],.98)
d=block('Éclat', [(-.39,-.37),(-.04,-.56),(.34,-.4),(.45,.02),(.26,.41),(-.18,.49),(-.43,.2)],.63)
d.location=(.76,-.07,0)
moss=[mat('Mousse',c) for c in [(.094,.22,.035),(.19,.36,.047),(.31,.48,.074),(.44,.57,.11)]]
gold=mat('Lichen',(.76,.52,.17))
pale=mat('Quartz',(.77,.69,.52))
def oval(p,n,w,l,t,m,angle=0):
 b.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=p)
 o=b.context.object;o.scale=(w,l,t);o.data.materials.append(m)
 o.rotation_euler=n.to_track_quat('Z','Y').to_euler();o.rotation_euler.rotate_axis('Z',angle)
 for f in o.data.polygons:f.use_smooth=True
 return o
b.context.view_layer.update()
for obj,x,y,rad in [(a,-.41,.03,.35),(a,-.22,.25,.29),(a,-.5,-.29,.19),(a,.23,.37,.14),(d,.01,.14,.18)]:
 for i in range(62):
  ang=r.random()*2*pi;u=r.random()**.5
  hit,p,n,_=obj.ray_cast((x+cos(ang)*u*rad,y+sin(ang)*u*rad,2),(0,0,-1))
  if not hit:continue
  w=rad*r.uniform(.22,.41)*(1-.55*u)
  oval(p+obj.location,n,w,w*.87,w*.54,moss[r.choice([0,1,1,2])],ang)
  if i%3==0:
   for j in range(3):
    q=ang+j*2.094
    oval(p+obj.location+Vector((cos(q),sin(q),0))*w*.33+n*w*.46,n,w*.46,w*.22,w*.14,moss[r.choice([2,3])],q)
for obj in [a,d]:
 for i in range(48):
  q=r.uniform(0,6.28);v=Vector((cos(q),sin(q),r.uniform(-.1,1)))
  ok,p,n,_=obj.ray_cast(Vector((0,0,.37))+v*2,-v)
  if not ok:continue
  for j in range(5 if i%5==0 else 1):
   w=r.uniform(.007,.027)
   oval(p+obj.location+n.orthogonal().normalized()*j*.021,n,w,w*.68,.003,gold if i%5==0 else pale,q)
b.ops.object.select_all(action='SELECT')
b.context.view_layer.objects.active=a
b.ops.object.convert(target='MESH');b.ops.object.join()
a.name='Pierre des sous-bois 01'
b.ops.wm.save_as_mainfile(filepath=root+'/blender/Pierre01.blend')
a.location.x=-1.24
other=a.copy();S.collection.objects.link(other);other.location.x=1.27;other.rotation_euler.z=2.65
b.ops.mesh.primitive_plane_add(size=200);b.context.object.data.materials.append(mat('Lin',(.79,.725,.59)))
S.world=b.data.worlds.new('Ciel');S.world.color=(.49,.53,.61)
for p,power,size in [((-3,-4,6),620,4),((2,3,4),310,3)]:
 b.ops.object.light_add(type='AREA',location=p);o=b.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(0,-6,4.4));S.camera=o=b.context.object;o.rotation_euler=(Vector((0,0,.43))-o.location).to_track_quat('-Z','Y').to_euler();o.data.type='ORTHO';o.data.ortho_scale=5.1
S.render.engine='CYCLES';S.cycles.samples=6;S.cycles.use_denoising=True
S.render.resolution_x=1400;S.render.resolution_y=560;S.render.resolution_percentage=100
S.render.filepath=root+'/planches/Pierre01.png';b.ops.render.render(write_still=True)

