"""Room kit: everything is placed in the game's own axes (x right, y up, z towards the camera), in metres."""
import sys;sys.path.insert(0,'/tmp/mh')
import bpy,bmesh,math,random,os,ctypes,subprocess,json,time
import numpy as np
from mathutils import Vector,Matrix
OUT='/home/user/HDBGame/public/3d/'; FIT='/tmp/mh/fit/'; TMP='/tmp/mh/room/'; os.makedirs(TMP,exist_ok=True)
T=lambda x,y,z:Vector((x,-z,y))
AVG={'oak':'#a8764e','floor':'#e0dbd1','mosaic':'#c19a80','terrazzo':'#c6c0b6','plaster':'#ececec','cloth':'#dcdcdc','cement':'#a09c95','paving':'#aaa497','flat':'#ffffff'}
def lin(h): h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
class Room:
    def __init__(s,name):
        bpy.ops.wm.read_factory_settings(use_empty=True); s.name=name; s.sc=bpy.context.scene; s.sc.render.engine='CYCLES'; s.sc.cycles.device='CPU'; s.sc.cycles.max_bounces=8; s.sc.cycles.diffuse_bounces=6; s.objs=[]; s.mats={}; s.imgs={}; s.r=random.Random(4); s.hide=[]; s.group=None
    # name = texture;tile size in metres;tint;roughness;glow
    def m(s,tex='flat',tile=1,tint='#ffffff',rough=.8,glow=0,metal=0):
        n=f'{tex};{tile};{tint};{rough};{glow};{metal}'
        if n in s.mats: return s.mats[n]
        m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; a=lin(AVG[tex]); t=lin(tint); b.inputs['Base Color'].default_value=[min(.86,x*y) for x,y in zip(a,t)]+[1]; b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=0
        if glow: b.inputs['Emission Color'].default_value=t+[1]; b.inputs['Emission Strength'].default_value=glow
        m['tile']=tile; s.mats[n]=m; return m
    def add(s,bm,name,mat,smooth=False,uv=True,weight=1):
        me=bpy.data.meshes.new(name); bm.normal_update(); L=bm.loops.layers.uv.get('UV0') or bm.loops.layers.uv.new('UV0')
        if uv:
            t=mat['tile']
            for f in bm.faces:
                n=f.normal; k=max(range(3),key=lambda i:abs(n[i]))
                for l in f.loops: c=l.vert.co; l[L].uv=((c.y if k==0 else c.x)/t,(c.y if k==2 else c.z)/t)
        for f in bm.faces: f.smooth=smooth
        bm.to_mesh(me); bm.free(); me.materials.append(mat); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); o['w']=weight; o['g']=s.group or ''; s.objs.append(o); return o
    def box(s,w,h,d,mat,at,r=.006,rot=(0,0,0),weight=1,name='box'):
        bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(w,d,h),verts=bm.verts)
        if r: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(r,w/2.1,h/2.1,d/2.1),segments=2 if r<.03 else 4,profile=.5,affect='EDGES')
        M=Matrix.Translation(T(*at))@Matrix.Rotation(rot[1],4,'Z')@Matrix.Rotation(-rot[2],4,'Y')@Matrix.Rotation(rot[0],4,'X'); L=bm.loops.layers.uv.new('UV0'); t=mat['tile']; bm.normal_update()
        for f in bm.faces:
            n=f.normal; k=max(range(3),key=lambda i:abs(n[i]))
            for l in f.loops: c=l.vert.co; l[L].uv=((c.y if k==0 else c.x)/t+at[0]*.37,(c.y if k==2 else c.z)/t+at[2]*.31)
        bm.transform(M); return s.add(bm,name,mat,r>=.012,False,weight)
    def cyl(s,r0,r1,h,mat,at,rot=(0,0,0),n=24,name='cyl',weight=1):
        bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r0,radius2=r1,depth=h); bm.transform(Matrix.Translation(T(*at))@Matrix.Rotation(rot[1],4,'Z')@Matrix.Rotation(-rot[2],4,'Y')@Matrix.Rotation(rot[0],4,'X')); o=s.add(bm,name,mat,True,True,weight); 
        for p in o.data.polygons:
            if len(p.vertices)>4: p.use_smooth=False
        return o
    def lathe(s,prof,mat,at,n=24,name='lathe',weight=1):
        bm=bmesh.new(); rows=[[bm.verts.new((r*math.cos(6.28319*i/n),r*math.sin(6.28319*i/n),y)) for i in range(n)] for r,y in prof]
        for a,b in zip(rows,rows[1:]):
            for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
        bm.transform(Matrix.Translation(T(*at))); return s.add(bm,name,mat,True,True,weight)
    def sheet(s,pts,mat,name='sheet',smooth=True,weight=1,cloth=False):
        """A grid of points as one surface."""
        bm=bmesh.new(); V=[[bm.verts.new(T(*p)) for p in row] for row in pts]
        for a,b in zip(V,V[1:]):
            for i in range(len(a)-1): bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
        if cloth:
            L=bm.loops.layers.uv.new('UV0'); t=mat['tile']; D=[0]
            for i in range(len(V[0])-1): D.append(D[-1]+(V[0][i].co-V[0][i+1].co).length)
            at={v:(D[i]/t,v.co.z/t) for r_ in V for i,v in enumerate(r_)}
            for f in bm.faces:
                for l in f.loops: l[L].uv=at[l.vert]
        o=s.add(bm,name,mat,smooth,not cloth,weight); o['cloth']=int(cloth); return o
    def curtain(s,x0,x1,y0,y1,z,mat,folds=9,amp=.045):
        n=folds*8; return s.sheet([[(x0+(x1-x0)*i/n,y,z+amp*(.75+.25*(y-y0)/(y1-y0))*math.sin(i/8*6.283+math.sin(i*.31)*.8)) for i in range(n+1)] for y in np.linspace(y0,y1,5)],mat,'curtain',cloth=True)
    def model(s,f,at,ry=0,scale=1,tris=3000,weight=1,mats=None,name=None):
        """A Poly Haven model, resting on the point `at`."""
        before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=FIT+f+'-lite.glb'); new=[o for o in bpy.data.objects if o not in before]; ms=[o for o in new if o.type=='MESH']; other=[o.name for o in new if o.type!='MESH']
        for o in ms: o.data=o.data.copy(); o.data.transform(o.matrix_world)
        for o in ms: o.parent=None; o.matrix_world=Matrix()
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ms]; bpy.context.view_layer.objects.active=ms[0]; bpy.ops.object.join() if len(ms)>1 else None
        o=ms[0]; [bpy.data.objects.remove(bpy.data.objects[x]) for x in other]
        while len(o.data.uv_layers)>1: o.data.uv_layers.remove(o.data.uv_layers[-1])
        o.data.uv_layers[0].name='UV0'; k=sum(len(p.vertices)-2 for p in o.data.polygons)
        if k>tris: d=o.modifiers.new('d','DECIMATE'); d.ratio=tris/k; bpy.ops.object.modifier_apply(modifier='d')
        v=np.array([x.co for x in o.data.vertices]); c=(v.min(0)+v.max(0))/2
        o.data.transform(Matrix.Translation(T(*at))@Matrix.Rotation(ry+math.pi,4,'Z')@Matrix.Scale(scale,4)@Matrix.Translation((-c[0],-c[1],-v[:,2].min())))
        for i,m in enumerate(o.data.materials):
            if m.name.startswith('img:'): continue
            im=None; alpha=False
            for n in m.node_tree.nodes:
                if n.type=='BSDF_PRINCIPLED':
                    l=n.inputs['Base Color'].links
                    q=l[0].from_node if l else None
                    while q and q.type!='TEX_IMAGE': q=next((i.links[0].from_node for i in q.inputs if i.links),None)
                    im=q.image if q else None; alpha=bool(n.inputs['Alpha'].links); n.inputs['Specular IOR Level'].default_value=0; n.inputs['Metallic'].default_value=0
                    for k in('Metallic','Roughness','Normal'): 
                        for l in list(n.inputs[k].links): m.node_tree.links.remove(l)
            key=f.replace('.','_')+('' if len(o.data.materials)==1 else str(i)); 
            if im: s.imgs[key]=im
            m.name=f'img:{key}:{int(alpha)}'
        o.name=name or f; o['w']=weight; o['g']=s.group or ''; s.objs.append(o)
        for p in o.data.polygons: p.use_smooth=True
        return o
    def shell(s,w,d,h,wall,floor,side=None,window=None,ceil=None,skirt=True,grille=False,curtain=None,sill=True):
        """Floor, three walls, ceiling and an optional window (x, y, width, height). The fourth wall exists only for the light."""
        side=side or wall; ceil=ceil or s.m('plaster',3,'#ffffff',.95); bm=lambda pts,mat,n,wt=1.15:s.sheet(pts,mat,n,False,wt)
        g=lambda a,b,n:np.linspace(a,b,n)
        bm([[(x,0,z) for x in(-w/2,w/2)] for z in(d/2+1.6,-d/2)],floor,'floor',1.6); bm([[(x,h,z) for x in(-w/2,w/2)] for z in(-d/2,d/2+1.6)],ceil,'ceiling',.8)
        bm([[(-w/2,y,z) for z in(d/2+1.6,-d/2)] for y in(0,h)],side,'wallL'); bm([[(w/2,y,z) for z in(-d/2,d/2+1.6)] for y in(0,h)],side,'wallR'); z=-d/2
        if window:
            x,y,ww,wh=window; a,b,c,e=x-ww/2,x+ww/2,y-wh/2,y+wh/2
            for p,q,u,v in((-w/2,a,0,h),(b,w/2,0,h),(a,b,0,c),(a,b,e,h)): bm([[(p,u,z),(q,u,z)],[(p,v,z),(q,v,z)]],wall,'wall')
            D=.14; fr=s.m('flat',1,'#d5d7d8',.4)
            for P in([[(a,c,z),(a,e,z)],[(a,c,z-D),(a,e,z-D)]],[[(b,e,z),(b,c,z)],[(b,e,z-D),(b,c,z-D)]],[[(a,e,z),(b,e,z)],[(a,e,z-D),(b,e,z-D)]],[[(b,c,z),(a,c,z)],[(b,c,z-D),(a,c,z-D)]]): bm(P,wall,'reveal',1)
            for q in(a+.025,b-.025): s.box(.05,wh,.06,fr,(q,y,z-.09),.004)
            for q in(c+.025,e-.025): s.box(ww,.05,.06,fr,(x,q,z-.09),.004)
            n=max(2,round(ww/.75))
            for i in range(1,n): s.box(.045,wh,.05,fr,(a+ww*i/n,y,z-.09+.012*(i%2)),.004)
            s.box(ww,.03,.05,fr,(x,c+wh*.3,z-.09),.004)
            if grille:
                gm=s.m('flat',1,'#c9ccce',.35)
                for i in range(1,round(ww/.14)): s.box(.012,wh,.012,gm,(a+i*ww/round(ww/.14),y,z-.03),0)
                for i in range(1,4): s.box(ww,.014,.014,gm,(x,c+wh*i/4,z-.026),0)
            if sill: s.box(ww+.12,.03,.2,s.m('flat',1,'#e9e6df',.4),(x,c+.006,z+.03),.006)
            if curtain:
                rod=s.m('flat',1,'#8d8f91',.4); s.cyl(.012,.012,ww+1.1,rod,(x,e+.16,z+.1),(0,0,math.pi/2))
                s.curtain(a-.45,a+.12,.12 if curtain[1] else c-.12,e+.15,z+.1,curtain[0]); s.curtain(b-.12,b+.45,.12 if curtain[1] else c-.12,e+.15,z+.1,curtain[0])
        else: bm([[(-w/2,0,z),(w/2,0,z)],[(-w/2,h,z),(w/2,h,z)]],wall,'wall')
        if skirt:
            k=s.m('flat',1,'#e6e2d9',.55)
            if not window or window[1]-window[3]/2>.1: s.box(w,.08,.014,k,(0,.04,z+.007),.003)
            s.box(.014,.08,d+1.6,k,(-w/2+.007,.04,.8),.003); s.box(.014,.08,d+1.6,k,(w/2-.007,.04,.8),.003)
        me=bpy.data.meshes.new('back'); zz=d/2+1.6; me.from_pydata([T(-w/2,0,zz),T(w/2,0,zz),T(w/2,h,zz),T(-w/2,h,zz)],[],[(0,1,2,3)]); me.materials.append(wall); o=bpy.data.objects.new('back',me); bpy.context.collection.objects.link(o); s.hide.append(o)
        s.dim=(w,d,h); s.win=window; k=s.m('flat',1,'#999999'); n0=len(s.objs)
        # thick shells outside the walls keep daylight from leaking in at the corners
        for a in((.5,h+1,d+4,-w/2-.27,h/2,.8),(.5,h+1,d+4,w/2+.27,h/2,.8),(w+1.5,.5,d+4,0,h+.27,.8),(w+1.5,.5,d+4,0,-.27,.8)): s.box(*a[:3],k,a[3:],0)
        if window:
            x,y,ww,wh=window; a,b,c,e=x-ww/2,x+ww/2,y-wh/2,y+wh/2; zz=-d/2-.07
            for p,q,u,v in((-w/2-.5,a-.012,-.4,h+.4),(b+.012,w/2+.5,-.4,h+.4),(a-.012,b+.012,-.4,c-.012),(a-.012,b+.012,e+.012,h+.4)): s.box(q-p,v-u,.1,k,((p+q)/2,(u+v)/2,zz),0)
        s.hide+=s.objs[n0:]; del s.objs[n0:]
    def aircon(s,at,ry=0): 
        g=s.m('flat',1,'#eeedea',.35); s.box(.86,.29,.21,g,at,.03,(0,ry,0)); s.box(.74,.012,.02,s.m('flat',1,'#5a5d60',.6),(at[0],at[1]-.12,at[2]+.105),0,(0,ry,0))
    def fan(s,at,blade='#8a5f3f'):
        """A ceiling fan with a lamp. The blades are a separate moving part."""
        w=s.m('flat',1,'#ddd9d0',.4); s.cyl(.012,.012,.32,w,(at[0],at[1]+.2,at[2])); s.cyl(.09,.09,.1,w,at); s.cyl(.05,.07,.05,w,(at[0],at[1]+.36,at[2])); s.cyl(.14,.12,.05,s.m('flat',1,'#fff2da',.5,s.lampglow),(at[0],at[1]-.08,at[2]))
        for i in range(3): a=i*2.094; o=s.box(.62,.012,.13,s.m('oak',1.2,'#c9a98a',.6),(at[0]+math.cos(a)*.4,at[1]+.02,at[2]-math.sin(a)*.4),.004,(.12,a,0)); o['g']='fan'
    lampglow=0
    # ---- light
    def sky(s,color,power,sun=None):
        for o in [o for o in bpy.data.objects if o.type=='LIGHT']: bpy.data.objects.remove(o)
        w=s.sc.world or bpy.data.worlds.new('w'); s.sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[1].default_value=0
        if s.win and power:
            x,y,ww,wh=s.win; s.area((x,y,-s.dim[1]/2-.2),(0,0,1),ww*1.05,wh*1.05,color,power)
        if sun:
            d,col,p,ang=sun; l=bpy.data.lights.new('sun','SUN'); l.energy=p; l.color=lin(col); l.angle=ang; o=bpy.data.objects.new('sun',l); o.rotation_euler=T(*d).to_track_quat('Z','Y').to_euler(); bpy.context.collection.objects.link(o)
    def area(s,at,dr,w,h,color,power,spread=math.pi):
        l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=w; l.size_y=h; l.energy=power; l.color=lin(color); l.spread=spread; o=bpy.data.objects.new('a',l); v=T(*dr); o.matrix_world=Matrix.Translation(T(*at))@v.to_track_quat('-Z','Y').to_matrix().to_4x4(); bpy.context.collection.objects.link(o); return o
    def point(s,at,color,power,r=.08):
        l=bpy.data.lights.new('p','POINT'); l.energy=power; l.color=lin(color); l.shadow_soft_size=r; o=bpy.data.objects.new('p',l); o.location=T(*at); bpy.context.collection.objects.link(o)
    # ---- atlas and bake
    def unwrap(s,size=1024):
        size=int(size*float(os.environ.get('Q','1'))); s.size=size; obs=s.objs
        for o in obs:
            if 'UV1' not in o.data.uv_layers: o.data.uv_layers.new(name='UV1')
            o.data.uv_layers.active=o.data.uv_layers['UV1']
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active=obs[0]
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.002,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
        for o in obs: # cloth keeps its own flat pattern, so no seams run across it
            if o.get('cloth'): a=np.empty(len(o.data.loops)*2,'f'); o.data.uv_layers['UV0'].data.foreach_get('uv',a); a=a.reshape(-1,2); a=(a-a.min(0))*.05; o.data.uv_layers['UV1'].data.foreach_set('uv',a.ravel())
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
        for o in obs:
            L=o.data.uv_layers['UV1'].data; a=np.empty(len(L)*2,'f'); L.foreach_get('uv',a); L.foreach_set('uv',a*o.get('w',1))
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=2.2/size,margin_method='ADD',rotate=True,scale=True); bpy.ops.object.mode_set(mode='OBJECT')
        print(s.name,'tris',sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in obs),'objects',len(obs),flush=True)
    def bake(s,tag,spp=96,rng=4.0,hide=(),exposure=1):
        t=time.time(); n=s.size; spp=max(12,int(spp*float(os.environ.get('Q','1'))**2)); im=bpy.data.images.new(tag,n,n,float_buffer=True); s.sc.cycles.samples=spp; s.sc.render.bake.margin=3
        for o in s.objs: o.hide_render=o['g'] in hide and o['g']!=''
        obs=[o for o in s.objs if not o.hide_render]
        for m in bpy.data.materials:
            if not m.node_tree: continue
            q=m.node_tree.nodes.get('BAKE') or m.node_tree.nodes.new('ShaderNodeTexImage'); q.name='BAKE'; q.image=im; m.node_tree.nodes.active=q
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active=obs[0]
        for o in obs: o.data.uv_layers.active=o.data.uv_layers['UV1']
        s.sc.cycles.sample_clamp_indirect=6; bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=3,use_clear=True)
        a=np.empty(n*n*4,'f'); im.pixels.foreach_get(a); a=a.reshape(n,n,4); rgb=denoise(np.ascontiguousarray(a[::-1,:,:3]))*exposure; bpy.data.images.remove(im)
        print('  ',tag,'mean',rgb[rgb.sum(2)>0].mean().round(3),'p99',np.percentile(rgb,99).round(2),f'{time.time()-t:.0f}s',flush=True)
        x=np.clip(rgb/rng,0,1); x=np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055); from PIL import Image; Image.fromarray((x*255+.5).astype('uint8')).save(OUT+f'{s.name}_{tag}.webp',quality=82,method=6)
    def export(s):
        for o in list(s.hide): bpy.data.objects.remove(o)
        # pull every patch of the light map in by a pixel, so edges never pick up the dark gap beside it
        for o in s.objs:
            me=o.data; L=me.uv_layers['UV1'].data; n=len(L); a=np.empty(n*2,'f'); L.foreach_get('uv',a); a=a.reshape(-1,2); par={}
            def find(x):
                while par.setdefault(x,x)!=x: par[x]=par[par[x]]; x=par[x]
                return x
            vi=[l.vertex_index for l in me.loops]; key=[(vi[i],round(float(a[i,0])*8192),round(float(a[i,1])*8192)) for i in range(n)]
            for p in me.polygons:
                k0=find(key[p.loop_start])
                for i in range(p.loop_start+1,p.loop_start+p.loop_total): par[find(key[i])]=k0
            isl={}
            for i in range(n): isl.setdefault(find(key[i]),[]).append(i)
            for ids in isl.values(): lo=a[ids].min(0); hi=a[ids].max(0); e=np.maximum(hi-lo,1e-6); q=np.clip(1-2*.9/s.size/e,.35,1); c=(lo+hi)/2; a[ids]=c+(a[ids]-c)*q
            L.foreach_set('uv',a.ravel())
        # one mesh for each group and material
        by={}
        for o in s.objs:
            me=o.data
            if len(me.materials)>1:
                bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; b=set(bpy.data.objects); g=o['g']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='MATERIAL'); bpy.ops.object.mode_set(mode='OBJECT'); parts=[o]+[x for x in bpy.data.objects if x not in b]
            else: parts=[o]
            for p in parts:
                m=p.data.materials[p.data.polygons[0].material_index]; by.setdefault((o['g'],m.name),[]).append(p)
        i=0
        for (g,mn),os_ in by.items():
            bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in os_]; bpy.context.view_layer.objects.active=os_[0]
            if len(os_)>1: bpy.ops.object.join()
            os_[0].name=f'{g or "still"}__{i}'; i+=1
        for im_key,im in s.imgs.items():
            p=TMP+im_key+'.png'
            if not os.path.exists(OUT+'f_'+im_key+'.webp') or True:
                from PIL import Image; w,h=im.size; a=np.empty(w*h*4,'f'); im.pixels.foreach_get(a); a=(a.reshape(h,w,4)[::-1]*255+.5).astype('uint8'); I=Image.fromarray(a); al=any(m.name==f'img:{im_key}:1' for m in bpy.data.materials); I=I if al else I.convert('RGB'); I.thumbnail((512,512)); I.save(OUT+'p_'+im_key+'.webp',quality=74,method=6)
        bpy.ops.object.select_all(action='SELECT'); f=TMP+s.name+'.glb'
        for m in bpy.data.materials:
            if m.node_tree: m.node_tree.nodes.clear()
        bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',export_yup=True,export_image_format='NONE'); print('draws',i,subprocess.run(['node','opt2.mjs',f,OUT+s.name+'.glb'],cwd='/tmp/mh/gt',capture_output=True,text=True).stderr[-300:],os.path.getsize(OUT+s.name+'.glb')//1024,'KB',flush=True)
_oidn=None
def denoise(a):
    global _oidn
    if _oidn is None:
        d='/tmp/mh/bl/lib/python3.13/site-packages/bpy/lib/'; ctypes.CDLL(d+'libOpenImageDenoise_core.so.2.5.0',mode=ctypes.RTLD_GLOBAL) if os.path.exists(d+'libOpenImageDenoise_core.so.2.5.0') else 0; _oidn=ctypes.CDLL(d+'libOpenImageDenoise.so.2')
    o=_oidn; v=ctypes.c_void_p; o.oidnNewDevice.restype=v; o.oidnNewFilter.restype=v; dev=v(o.oidnNewDevice(1)); o.oidnCommitDevice(dev); f=v(o.oidnNewFilter(dev,b'RT')); out=np.zeros_like(a); h,w,_=a.shape
    for n,b in((b'color',a),(b'output',out)): o.oidnSetSharedFilterImage(f,n,ctypes.c_void_p(b.ctypes.data),3,ctypes.c_size_t(w),ctypes.c_size_t(h),ctypes.c_size_t(0),ctypes.c_size_t(0),ctypes.c_size_t(0))
    o.oidnSetFilterBool(f,b'hdr',True); o.oidnCommitFilter(f); o.oidnExecuteFilter(f); e=ctypes.c_char_p(); 
    if o.oidnGetDeviceError(dev,ctypes.byref(e)): print('OIDN',e.value)
    return out if out.any() else a
