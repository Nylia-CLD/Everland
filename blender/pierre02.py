import bpy as b, math, random, os
from mathutils import Vector
from math import sin,cos,pi
r=random.Random(92)
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
def mat(name,c):
 m=b.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*c,1);m.node_tree.nodes.get("Principled BSDF").inputs[0].default_value=(*c,1);return m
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
L(noise(2.2),ramp.inputs[0])
for e,p,c in zip(ramp.color_ramp.elements,[.28,.72],[(.175,.19,.225),(.39,.365,.325)]):
 e.position=p;e.color=(*c,1)
L(ramp.outputs[0],bs.inputs[0])
bump=N.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.28;bump.inputs['Distance'].default_value=.013
L(noise(64),bump.inputs['Height']);L(bump.outputs[0],bs.inputs['Normal'])
def block(name,pts,h):
 verts=[]
 for z,k,dx in [(-.06,.88,0),(.24,1,0),(.72,.86,.06),(1,.54,.12)]:
  for x,y in pts:
   verts.append((x*k+dx,y*k,h*z+(.17*x+.06*y if z>0 else 0)))
 n=len(pts);faces=[tuple(reversed(range(n))),tuple(range(3*n,4*n))]
 for j in range(3):
  for i in range(n):
   a=j*n+i;d=j*n+(i+1)%n;faces.append((a,d,d+n,a+n))
 me=b.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
 o=b.data.objects.new(name,me);S.collection.objects.link(o);me.materials.append(stone)
 b.context.view_layer.objects.active=o
 m=o.modifiers.new('Poli','BEVEL');m.width=.145;m.segments=5;m.angle_limit=.18
 b.ops.object.modifier_apply(modifier=m.name)
 for p in me.polygons:p.use_smooth=True
 o.modifiers.new('Plans','WEIGHTED_NORMAL')
 return o
bs.inputs['Roughness'].default_value=.86
grain=N.new('ShaderNodeValToRGB')
L(noise(33),grain.inputs[0])
g=grain.color_ramp
g.elements[0].position=.26;g.elements[0].color=(.09,.085,.08,1)
g.elements[1].position=.75;g.elements[1].color=(.82,.655,.42,1)
for x in [.34,.64]:g.elements.new(x).color=(.28,.28,.28,1)
mix=N.new('ShaderNodeMixRGB');mix.blend_type='OVERLAY';mix.inputs[0].default_value=.46
L(ramp.outputs[0],mix.inputs[1]);L(grain.outputs[0],mix.inputs[2]);L(mix.outputs[0],bs.inputs[0])
a=block('Galet de rive',[(-1.04,-.16),(-.78,-.59),(-.23,-.81),(.52,-.72),(.91,-.39),(1,.12),(.63,.62),(-.06,.8),(-.67,.6)],.95)
a.select_set(True)
assert len(S.objects)==1
b.ops.wm.save_as_mainfile(filepath=root+'/blender/Pierre02.blend')
a.location.x=-1.15
other=a.copy();S.collection.objects.link(other);other.location.x=1.15;other.rotation_euler.z=2.3
b.ops.mesh.primitive_plane_add(size=200);b.context.object.data.materials.append(mat('Lin',(.79,.725,.59)))
S.world=b.data.worlds.new('Ciel');S.world.color=(.49,.53,.61)
for p,power,size in [((-3,-4,6),620,4),((2,3,4),310,3)]:
 b.ops.object.light_add(type='AREA',location=p);o=b.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(0,-6,4.4));S.camera=o=b.context.object;o.rotation_euler=(Vector((0,0,.43))-o.location).to_track_quat('-Z','Y').to_euler();o.data.type='ORTHO';o.data.ortho_scale=4.75
S.render.engine='CYCLES';S.cycles.samples=10;S.cycles.use_denoising=True
S.render.resolution_x=1400;S.render.resolution_y=560;S.render.resolution_percentage=100
S.render.filepath=root+'/planches/Pierre02.png';b.ops.render.render(write_still=True)


