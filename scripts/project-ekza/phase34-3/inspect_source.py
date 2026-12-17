"""Trusted local code only. No asset scripts, paths, add-ons, UI or save operations."""
import collections
from pathlib import Path
import hashlib
import json
import sys
import math
out,name,mode,expected=sys.argv[sys.argv.index('--')+1:]
out=Path(out)
src=Path.cwd()/'input.blend'
if hashlib.sha256(src.read_bytes()).hexdigest()!=expected:
    raise ValueError('Input does not match static inspection')

import bpy
if bpy.app.version[:3]!=(4,5,18) or not bpy.app.background:
    raise RuntimeError('Wrong Blender runtime')

prefs=bpy.context.preferences
prefs.filepaths.use_scripts_auto_execute=False
# --offline-mode locks the preference. Verify effective state below.
if prefs.filepaths.use_scripts_auto_execute or bpy.app.online_access or len(prefs.autoexec_paths):
    raise RuntimeError('Unsafe preferences')
print('Factory background, autoexec off, online off, no trust exceptions',flush=True)
bpy.ops.wm.open_mainfile(filepath=str(src),load_ui=False,use_scripts=False)
if bpy.context.preferences.filepaths.use_scripts_auto_execute or bpy.app.online_access:
    raise RuntimeError('Unsafe load')
if bpy.data.libraries or any(t.use_module for t in bpy.data.texts):
    raise RuntimeError('Unexpected library or registered script')
if 'MCPREP_PT_wold' in dir(bpy.types):
    raise RuntimeError('Unexpected panel registered')

def curves(action):
    return [f for layer in action.layers for strip in layer.strips
            for bag in strip.channelbags for f in bag.fcurves]

def describe_action(a):
    fc=curves(a)
    return dict(name=a.name,range=list(a.frame_range),asset=bool(a.asset_data),
                curves=len(fc),muted=sum(f.mute for f in fc),
                keys=sum(len(f.keyframe_points) for f in fc),slots=[s.identifier for s in a.slots])

def describe_rig(o):
    ad=o.animation_data
    return dict(name=o.name,bones=len(o.pose.bones),deform=sum(b.use_deform for b in o.data.bones),
                constraints=dict(collections.Counter(c.type for b in o.pose.bones for c in b.constraints)),
                active=ad.action.name if ad and ad.action else None,
                nla=[(t.name,n.action and n.action.name,n.frame_start,n.frame_end,n.repeat)
                     for t in ad.nla_tracks for n in t.strips] if ad else [],
                hierarchy={b.name:b.parent and b.parent.name for b in o.data.bones})

def write(tag,value):
    with Path(tag+'.json').open('x',encoding='utf-8') as f:
        json.dump(value,f,ensure_ascii=True,allow_nan=False,separators=(',',':'))

scene=bpy.context.scene
info=dict(asset=name,sha256=expected,version=bpy.app.version_string,background=bpy.app.background,
          online=bpy.app.online_access,autoexec=bpy.context.preferences.filepaths.use_scripts_auto_execute,
          autoexecFail=bpy.app.autoexec_fail,texts=[(t.name,t.use_module) for t in bpy.data.texts],
          libraries=len(bpy.data.libraries),fps=scene.render.fps/scene.render.fps_base,
          scenes=[(s.name,s.frame_start,s.frame_end) for s in bpy.data.scenes],
          actions=[describe_action(a) for a in bpy.data.actions],
          rigs=[describe_rig(o) for o in bpy.data.objects if o.type=='ARMATURE'],
          props=[(o.name,o.type,o.parent and o.parent.name,o.parent_bone) for o in bpy.data.objects
                 if any(token in o.name.lower() for token in ('sword','weapon','item','prop','blade'))])
info['marked']=[(o.name,o.bl_rna.identifier) for group in (bpy.data.collections,bpy.data.objects,bpy.data.actions,bpy.data.scenes) for o in group if o.asset_data]
info['linkage']={o.name:[c.name for c in o.users_collection] for o in bpy.data.objects if o.type=='ARMATURE'}
info['sceneRigs']=[o.name for o in scene.objects if o.type=='ARMATURE']
info['layers']=[(c.name,c.hide_viewport,c.hide_render) for c in bpy.data.collections]
write('inventory',info)
if mode in ('sample','expand'):
    if name!='wood' or info['autoexecFail']:
        raise RuntimeError('Unauthorized sample')
    clips={'M03':'Walk cycle 2 (L)','M04':'Run cycle 1 (L)','M14':'Sword swing horizontal (L)'}
    if mode=='expand':
        clips={'M11':'Waving (L)','M16':'Cheer/Yay (L)','M17':'Collapse on knees',
               'M18':'Fall on back','M19':'Backflip (L)'}
    roles=['Root','Pelvis','Hip','Torso','Head']+[b+'.'+side for side in 'RL' for b in
            ('Top Leg','Bottom Leg','Fancy Feet','Top Arm','Bottom Arm','Hand')]
    def vec(v):
        return [round(x,6) for x in v]
    for key,label in clips.items():
        c=bpy.data.collections[label]
        rig=bpy.data.objects[label]
        if not c.asset_data or rig.name not in c.all_objects:
            raise ValueError(label)
        from mathutils import Matrix
        from array import array
        def show(layer):
            if layer.collection==c or any(show(child) for child in layer.children):
                layer.exclude=False
                layer.hide_viewport=False
                return True
            return False
        if not show(bpy.context.view_layer.layer_collection):
            raise RuntimeError('Missing collection')
        parts=['head','torso','arm.r','arm.l','leg.r','leg.l','face']
        meshes=[next(o for o in c.all_objects if o.name=='BPS v4 - mesh '+part or o.name.rpartition('.')[0]=='BPS v4 - mesh '+part and o.name.rpartition('.')[2].isdigit()) for part in parts]
        if key=='M14':
            prop=c.all_objects['sword reference.007']
            assert prop.parent==rig and prop.parent_bone=='Hand.R' and len(prop.constraints)==0
            ad=prop.animation_data
            if ad:
                print('PROPINFO', [f.data_path for f in ad.drivers],len(ad.nla_tracks),flush=True)
                assert not ad.action and not len(ad.nla_tracks) and all(f.data_path.startswith('hide_') for f in ad.drivers)
            meshes.append(prop)
        for o in [rig]+meshes:
            o.hide_set(False)
        bpy.context.view_layer.update()
        graph=bpy.context.evaluated_depsgraph_get()
        assert all(o.visible_get() for o in [rig]+meshes)
        B=Matrix(((1,0,0),(0,0,1),(0,-1,0)))
        def quat(m):
            q=m.to_quaternion().normalized()
            return vec((q.x,q.y,q.z,q.w))
        def rotation(m):
            return m.to_quaternion().to_matrix()
        scale=.624/(B@(rig.matrix_world@rig.data.bones['Pelvis'].head_local)).y
        def pos(p):
            return vec((B@p)*scale)
        rest={b:rotation(rig.matrix_world@rig.data.bones[b].matrix_local) for b in roles}
        a=rig.animation_data.action
        start,end=map(int,a.frame_range)
        assert start==0 and end==dict(M03=29,M04=20,M14=44,M11=60,M16=60,M17=75,M18=55,M19=47)[key] and info['fps']==30
        rows=[]
        topology=[]
        with Path(key+'.bin').open('xb') as stream:
            for i in range(end*2+1):
                scene.frame_set(i//2,subframe=(i%2)*.5)
                obj=rig.evaluated_get(graph)
                m=obj.matrix_world
                row=dict(frame=i/2,joints={})
                for b in roles:
                    bone=obj.pose.bones[b]
                    delta=B@rotation(m@bone.matrix)@rest[b].transposed()@B.transposed()
                    row['joints'][b]=[pos(m@bone.head),quat(delta),pos(m@bone.tail)]
                for j,o in enumerate(meshes):
                    evaluated=o.evaluated_get(graph)
                    g=evaluated.data
                    mw=evaluated.matrix_world
                    verts=[pos(mw@v.co) for v in g.vertices]
                    if i==0:
                        g.calc_loop_triangles()
                        topology.append([len(verts),[k for tri in g.loop_triangles for k in tri.vertices]])
                    assert len(verts)==topology[j][0]
                    array('f',(x for v in verts for x in v)).tofile(stream)
                    if j>=4 and j<=5:
                        row.setdefault('floor',[]).append(min(v[1] for v in verts))
                    if j==7:
                        row['prop']=[pos(mw.translation),quat(B@rotation(mw))]
                        if i==0:
                            row['bounds']=[vec(p) for p in o.bound_box]
                            row['size']=vec(mw.to_scale()*scale)
                rows.append(row)
        write(key,dict(scale=scale,rows=rows,topology=topology))
if mode=='study':
    if info['autoexecFail']:
        raise RuntimeError('External execution requirement')
    if name=='wood':
        outdata={}
        for key,label in [('M03','Walk cycle 2 (L)'),('M14','Sword swing horizontal (L)')]:
            obj=bpy.data.objects[label]
            assert bpy.data.collections[label].asset_data
            fc=curves(obj.animation_data.action)
            outdata[key]=dict(interpolation=dict(collections.Counter(k.interpolation for f in fc for k in f.keyframe_points)),
                              changes=[f.data_path for f in fc if 'constraint' in f.data_path or 'IK' in f.data_path and '["' in f.data_path],
                              nla=len(obj.animation_data.nla_tracks))
        write('details',outdata)
    else:
        from mathutils import Matrix
        from array import array
        B=Matrix(((1,0,0),(0,0,1),(0,-1,0)))
        body=bpy.data.objects['Player.arma']
        legs=bpy.data.objects['steve.legs.MCH_arma']
        def V(x):return [round(f,7) for f in x]
        def rot(m):return m.to_quaternion().to_matrix()
        def pose(o,n):
            b=o.pose.bones[n]
            m=o.matrix_world
            q=(B@rot(m@b.matrix)@rot(m@b.bone.matrix_local).transposed()@B.transposed()).to_quaternion()
            return [V(B@(m@b.head)),V([q.x,q.y,q.z,q.w]),V(B@(m@b.tail))]
        parts=['head','body','arms','legs']
        rows=[]
        topology=[]
        end=25 if name=='walk_cycle_loop_animated_root' else 94 if name=='walk_cycle_root_static' else 21
        samples=60 if end==25 else end-1
        with Path('study.bin').open('xb') as stream:
            for i in range(samples+1):
                t=1+i*(end-1)/samples
                scene.frame_set(int(t),subframe=t-int(t))
                graph=bpy.context.evaluated_depsgraph_get()
                o=body.evaluated_get(graph)
                leg=legs.evaluated_get(graph)
                joints={b:pose(o,b) for b in ['MAIN','BodyCenter','hips','upperBody','neck']+
                        [n+'.'+side for side in 'RL' for n in ('upper','lower','wrist','foot','thigh_IK','shin_IK')]}
                joints.update({b:pose(leg,b) for b in ['thigh.R','shin.R','thigh.L','shin.L']})
                rows.append(joints)
                for k,part in enumerate(parts):
                    obj=bpy.data.objects['Player.'+part].evaluated_get(graph)
                    g=obj.data
                    if i==0:
                        g.calc_loop_triangles()
                        topology.append([len(g.vertices),[j for tri in g.loop_triangles for j in tri.vertices]])
                    assert len(g.vertices)==topology[k][0]
                    array('f',(x for v in g.vertices for x in B@(obj.matrix_world@v.co))).tofile(stream)
        write('study',dict(topology=topology,rows=rows))

if mode=='face':
    if name!='wood' or info['autoexecFail']:
        raise RuntimeError('Unauthorized face study')
    label='Laughint (W/Face) (L)'
    rig=bpy.data.objects[label]
    c=rig.users_collection[0]
    def reveal(layer):
        if layer.collection==c or any(reveal(ch) for ch in layer.children):
            layer.exclude=False
            layer.hide_viewport=False
            return True
        return False
    assert reveal(bpy.context.view_layer.layer_collection)
    objects=[o for o in c.all_objects if o.type=='MESH' and (o.parent==rig or o.find_armature()==rig) and o.name.startswith(tuple('BPS v4 - mesh '+x for x in ('face','head','eye','teeth','pupil')))]
    for ob in objects+[rig]:ob.hide_set(False)
    bpy.context.view_layer.update()
    action=rig.animation_data.action
    def describe(o):
        sk=o.data.shape_keys
        return dict(name=o.name,keys=[b.name for b in sk.key_blocks] if sk else [],
            groups=[g.name for g in o.vertex_groups],materials=[m.name if m else '' for m in o.data.materials],
            modifiers=[m.type for m in o.modifiers],
            drivers=[(f.data_path,[v.targets[0].bone_target for v in f.driver.variables]) for f in sk.animation_data.drivers] if sk and sk.animation_data else [])
    write('face',dict(meshes=[describe(o) for o in objects],action=describe_action(action),
          tracks={f.data_path:len(f.keyframe_points) for f in curves(action)},objects=[o.name for o in c.all_objects if o.type=='MESH']))

    from mathutils import Matrix
    B=Matrix(((1,0,0),(0,0,1),(0,-1,0)))
    snapshots=[]
    for frame in [0,16,31,46,60,75]:
        scene.frame_set(frame)
        graph=bpy.context.evaluated_depsgraph_get()
        ar=rig.evaluated_get(graph)
        unpose=rig.data.bones['Head'].matrix_local@ar.pose.bones['Head'].matrix.inverted()@ar.matrix_world.inverted()
        pieces=[]
        for o in objects:
            obj=o.evaluated_get(graph)
            g=obj.data
            g.calc_loop_triangles()
            coords=[list(B@(unpose@obj.matrix_world@v.co)) for v in g.vertices]
            assert len(coords)<50000
            pieces.append(dict(name=o.name,xyz=coords,tri=[[t.material_index,*t.vertices] for t in g.loop_triangles],
                values=[b.value for b in g.shape_keys.key_blocks] if g.shape_keys else []))
        snapshots.append(dict(frame=frame,pieces=pieces))
    def influence(o):
        sk=o.data.shape_keys
        return {k.name:[sum(abs(a.co[j]-b.co[j])>.00001 for a,b in zip(k.data,sk.key_blocks[0].data)) for j in range(3)]
                for k in sk.key_blocks} if sk else {}
    write('poses',dict(frames=snapshots,keys={o.name:influence(o) for o in objects},
        moving=[(f.data_path,f.array_index,len(f.keyframe_points)) for f in curves(action)
            if len(f.keyframe_points)>2 and max(k.co.y for k in f.keyframe_points)-min(k.co.y for k in f.keyframe_points)>.00001]))
