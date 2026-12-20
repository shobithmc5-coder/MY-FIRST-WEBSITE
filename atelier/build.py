"""Run with Blender --background --factory-startup --python atelier/build.py."""
import bpy, json, struct, traceback
from math import exp, sin, cos, pi
from pathlib import Path
from mathutils import Vector
import numpy as np

folder=Path(__file__).resolve().parent
assets=folder.parent/'assets/models'
log=(folder/'build.log').open('w')
def report(*args):
    print(*args,file=log,flush=True)

def smooth(a,b,x):
    u=max(0,min(1,(x-a)/(b-a)))
    return u*u*(3-2*u)

def bell(x,c,w):
    return exp(-((x-c)/w)**2)

def sculpt(co,part,male):
    x,y,z=co
    s=1 if x>=0 else -1
    u=abs(x)
    if part=='Legs':
        knee=bell(z,.525,.069)
        shin=bell(z,.35,.107)
        axis=.13-.021*bell(z,.585,.105)
        x+=s*(.008*bell(z,.555,.068)-.013*bell(z,.418,.093))
        x+=(u-axis)*s*(.055*bell(z,.65,.072)-.065*shin-.07*knee)
        # Kneecap, tibial ridge and calf planes.
        front=smooth(-.01,-.052,y)
        y+=.005*shin-.009*bell(z,.512,.03)*front*bell(u,axis,.032)
        y-=.004*front*bell(u,axis-.008,.012)*shin
        y+=.004*bell(u,axis-.022,.027)*bell(z,.39,.068)*smooth(.01,.052,y)
    if part=='Skin' and z<1.50:
        arm=smooth(.162,.213,u)*smooth(.78,.88,z)
        gain=arm*(.20*bell(z,1.287,.104)+.13*bell(z,1.03,.074))*(1 if male else .58)
        x+=s*(u-(.187+.29*(1.4-z)))*gain
        y+=(y+.025)*gain
    if part=='Top':
        if male:
            z-=.029*smooth(1.39,1.476,z)
        else:
            z-=.028*(1-smooth(1.186,1.26,z))*smooth(.21,.15,u)
        # Gathered fabric near the side seams, underarm, and ribbed hem.
        stress=bell(z,1.105 if male else 1.23,.078)*smooth(.025,.14,u)
        fold=.0021*stress*sin(156*z+34*u+6*sin(11*y))
        fold+=.0024*bell(z,1.32,.075)*sin(104*z-38*u)*smooth(.06,.18,u)
        if not male:
            fold*=.56
        x+=s*fold
        y+=fold*(1 if y>0 else -1)
    if part=='Trousers':
        lo=.678 if male else .722
        hem=1-smooth(lo,lo+.135,z)
        x-=(x-s*.108)*hem*.115
        y*=1-.105*hem
        z+=hem*(.034 if male else .018)
        side=smooth(.09,.17,u)
        ease=.0012*sin(144*z+26*u+8*y)*bell(z,.84,.074)*side
        y+=ease
        x+=s*ease
    return Vector((x,y,z))

def cavity_map(name):
    raw=(assets/(name+'.glb')).read_bytes()
    length=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+length])
    acc=doc['accessors'][0]
    view=doc['bufferViews'][acc['bufferView']]
    pts=np.frombuffer(raw,dtype='<f4',count=acc['count']*3,offset=28+length+view.get('byteOffset',0)+acc.get('byteOffset',0)).reshape((-1,3))
    return {(round(float(x),5),round(float(-z),5),round(float(y),5)):v/255 for (x,y,z),v in zip(pts,(assets/(name+'.ao')).read_bytes())}

def studio():
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=24
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1000
    scene.render.resolution_y=1250
    scene.render.resolution_percentage=100
    scene.world=bpy.data.worlds.new('Warm studio')
    scene.world.color=(.42,.4,.38)
    target=Vector((0,0,.86))
    for pos,energy,size in [((-2,-3,3.4),240,2.1),((3,-1,1.9),100,2.7),((1,2,3),300,1.5)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        light=bpy.context.object
        light.data.energy=energy
        light.data.size=size
        light.rotation_euler=(target-light.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add(location=(0,-4.2,1.06))
    camera=bpy.context.object
    camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.lens=76
    scene.camera=camera
    bpy.ops.mesh.primitive_plane_add(size=100,location=(0,0,-.001))
    floor=bpy.context.object
    floor.name='Studio floor'
    floor.hide_select=True
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_perspective='CAMERA'
            area.spaces.active.overlay.show_overlays=False

def build(name):
    male=name=='male'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.import_scene.gltf(filepath=str(assets/(name+'.glb')))
    obj=max((ob for ob in bpy.context.scene.objects if ob.type=='MESH'),key=lambda o:len(o.data.vertices))
    mesh=obj.data
    obj.name='AURYZE_'+name
    bpy.context.view_layer.objects.active=obj
    parts={}
    for f in mesh.polygons:
        f.use_smooth=True
        for k in f.vertices:
            parts[k]=mesh.materials[f.material_index].name.split('.')[0]
    ao=cavity_map(name)
    values=[]
    for v in mesh.vertices:
        p=v.co.copy()
        part=parts[v.index]
        values.append(ao.get(tuple(round(a,5) for a in p),1))
        delta=sculpt(p,part,male)-p
        if delta.length>0:
            for key in mesh.shape_keys.key_blocks:
                key.data[v.index].co+=delta
            v.co=p+delta
    # Embed the original occlusion into colour data before Blender reindexes the vertices.
    colors=mesh.color_attributes.get('Color')
    for loop in mesh.loops:
        c=colors.data[loop.index]
        weight=.26 if parts[loop.vertex_index]=='Eyes' else .82
        f=1-weight*(1-values[loop.vertex_index])
        c.color=(*(a*f for a in c.color[:3]),c.color[3])
    report(name,len(mesh.vertices),len(mesh.shape_keys.key_blocks),sum(a<.98 for a in values))
    for mat in mesh.materials:
        bsdf=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        part=mat.name.split('.')[0]
        bsdf.inputs['Roughness'].default_value=.27 if part=='Eyes' else .58 if part=='Skin' else .77
        if part in ('Top','Trousers'):
            tint=((.035,.063,.094) if male else (.205,.088,.095)) if part=='Top' else ((.028,.075,.195) if male else (.051,.039,.052))
            base=bsdf.inputs['Base Color']
            if not base.is_linked:
                base.default_value=(*tint,1)
        if part=='Skin':
            bsdf.inputs['Subsurface Weight'].default_value=.055
    mesh.update()
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    obj.parent.select_set(True)
    bpy.ops.file.pack_all()
    bpy.ops.export_scene.gltf(filepath=str(assets/(name+'-atelier.glb')),export_format='GLB',use_selection=True,export_animations=False,export_morph=True,export_morph_normal=False,export_skins=True,export_yup=True)
    studio()
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)
    report('exported',name)
try:
    for sex in ('male','female'):
        build(sex)
except Exception:
    traceback.print_exc(file=log)
    raise
finally:
    log.close()
