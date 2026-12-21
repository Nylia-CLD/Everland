import bpy, time
t=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1)
o=bpy.context.object
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.6, location=(0.8,0,0.3))
bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active=o; bpy.ops.object.join()
m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=0.04
s=o.modifiers.new('s','SMOOTH'); s.iterations=10
bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.modifier_apply(modifier='s')
print('verts',len(o.data.vertices))
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(island_margin=0.02); bpy.ops.object.mode_set(mode='OBJECT')
img=bpy.data.images.new('bake',512,512)
mat=bpy.data.materials.new('m'); mat.use_nodes=True; nt=mat.node_tree
bsdf=nt.nodes['Principled BSDF']; tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'],sep.inputs[0])
ramp=nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.interpolation='CONSTANT'; ramp.color_ramp.elements[0].color=(1,1,1,1); ramp.color_ramp.elements[1].position=0.5; ramp.color_ramp.elements[1].color=(0.05,0.05,0.05,1)
nt.links.new(sep.outputs['X'],ramp.inputs[0]); nt.links.new(ramp.outputs[0],bsdf.inputs['Base Color'])
it=nt.nodes.new('ShaderNodeTexImage'); it.image=img; nt.nodes.active=it
o.data.materials.append(mat)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=1
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=4)
img.filepath_raw='/home/claude/blender/bake.png'; img.file_format='PNG'; img.save()
nt.links.new(it.outputs[0],bsdf.inputs['Base Color'])
bpy.ops.export_scene.gltf(filepath='/home/claude/blender/t0.glb', export_format='GLB')
print('ok', round(time.time()-t,1),'s')
