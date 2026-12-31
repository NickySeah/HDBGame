import sys,json,math;sys.path.insert(0,'/tmp/mh')
import numpy as np, bpy
from mathutils import Vector
from mhp import load
A='/tmp/mh/npm/ara3d-data/package/assets/'; TX=A+'textures/'
DT={'Float32Array':'<f4','Uint32Array':'<u4','Uint16Array':'<u2','Uint8Array':'u1','Int16Array':'<i2','Int8Array':'i1'}
def pack(f):
    h,b,o=load(f); return h['meta'],{a['name']:np.frombuffer(b,DT[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
BM,B=pack(A+'base.pack'); TM,TG=pack(A+'targets.pack')
NZ=np.load('/tmp/mh/mhpy/makehuman/data/targets.npz')
def tgt(name):
    d=np.zeros((19158,3),'f4'); d[NZ[f'targets/{name}.index']]=NZ[f'targets/{name}.vector'].astype('f4')*.001; return d
def shape(sex,opts):
    v=B['positions'].reshape(-1,3).copy()
    for r,w in opts['race'].items(): v+=w*tgt(f'macrodetails/{r}-{sex}-young')
    v+=tgt(f'macrodetails/universal-{sex}-young-averagemuscle-averageweight')*opts.get('avg',1)
    if opts.get('slim'): v+=(tgt(f'macrodetails/universal-{sex}-young-averagemuscle-minweight')-tgt(f'macrodetails/universal-{sex}-young-averagemuscle-averageweight'))*opts['slim']
    for t,w in opts.get('t',{}).items(): v+=w*tgt(t)
    return v
def fit(P,m,v):
    r=P['refs'].reshape(-1,3); w=P['weights'].reshape(-1,3); o=P['offsets'].reshape(-1,3); s=m['scale']
    sc=np.array([abs(v[a][k]-v[b][k])/d for k,(a,b,d) in enumerate(s)])
    return (v[r]*w[:,:,None]).sum(1)+o*sc
UN='expression/units/asian/'
FACES={
 'smile':{'mouth-corner-puller':.55,'mouth-upward-retraction':.04,'mouth-compression':.12,'eye-left-slit':.22,'eye-right-slit':.22},
 'sad':{'mouth-depression':.75,'mouth-compression':.3,'eyebrows-left-inner-up':1,'eyebrows-right-inner-up':1,'eye-left-closure':.18,'eye-right-closure':.18},
 'wow':{'mouth-open':.42,'mouth-parling':.08,'mouth-corner-puller':.28,'eyebrows-left-up':.6,'eyebrows-right-up':.6,'eyebrows-left-inner-up':.6,'eyebrows-right-inner-up':.6,'eye-left-opened-up':.8,'eye-right-opened-up':.8},
 'blink':{'eye-left-closure':1,'eye-right-closure':1},
}
def w_base():
    off=B['wOff'];return [[(int(B['wBone'][j]),float(B['wVal'][j])) for j in range(off[i],off[i+1])] for i in range(19158)]
WB=w_base()
bones=BM['bones']; bi={b['name']:i for i,b in enumerate(bones)}
def merged(n):
    if n.startswith('breast'): return 'spine02'
    if n.startswith('pelvis'): return 'root'
    if n.startswith('toe'): return 'foot.'+n[-1]
    if n.startswith('metacarpal'): return 'wrist.'+n[-1]
    if n.startswith(('upperarm02','lowerarm02','upperleg02','lowerleg02')): return n.replace('02','01')
    if n in('neck02','neck03'): return 'neck01'
    if n.startswith('shoulder01'): return 'clavicle.'+n[-1]
    if n in('spine04',): return 'spine05'
    if n in('spine02',): return 'spine03'
    p=n
    while p:
        if p=='head': return 'head'
        p=bones[bi[p]]['parent']
    return n
def M(n):
    for _ in range(4):
        k=merged(n)
        if k==n: return n
        n=k
    return n
def build(sex,opts,out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    v0=shape(sex,opts); mn=v0[B['regions']==B['regions'][0]][:,1].min() if False else None
    # joint positions
    J=lambda n,v: v[BM['joints'][n]].mean(0)
    morph={k:v0+sum(w*tgt(UN+t) for t,w in d.items()) for k,d in FACES.items()}
    faces=B['faceVerts'].reshape(-1,4); used=np.unique(faces); g=v0[used][:,1].min()
    S=.1
    W=lambda p: Vector((p[0]*S,-p[2]*S,(p[1]-g)*S))
    arm=bpy.data.armatures.new('rig'); ao=bpy.data.objects.new('rig',arm); bpy.context.collection.objects.link(ao); bpy.context.view_layer.objects.active=ao
    bpy.ops.object.mode_set(mode='EDIT'); keep=[b for b in bones if M(b['name'])==b['name']]; eb={}
    for b in keep:
        e=arm.edit_bones.new(b['name']); e.head=W(J(b['head'],v0)); e.tail=W(J(b['tail'],v0))
        if (e.tail-e.head).length<.01: e.tail=e.head+Vector((0,0,.03))
        eb[b['name']]=e
    for b in keep:
        p=b['parent']
        if p: eb[b['name']].parent=eb[M(p)]
    bpy.ops.object.mode_set(mode='OBJECT')
    def material(name,img,alpha=False,rough=.6,normal=None):
        m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; bs=n['Principled BSDF']; bs.inputs['Roughness'].default_value=rough
        if img:
            t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img); m.node_tree.links.new(t.outputs[0],bs.inputs['Base Color'])
            if alpha: m.node_tree.links.new(t.outputs[1],bs.inputs['Alpha']); m.surface_render_method='DITHERED'
        if normal:
            t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(normal); t.image.colorspace_settings.name='Non-Color'; q=n.new('ShaderNodeNormalMap'); m.node_tree.links.new(t.outputs[0],q.inputs[1]); m.node_tree.links.new(q.outputs[0],bs.inputs['Normal'])
        m.use_backface_culling=not alpha
        return m
    def add(name,verts,polys,puv,uv,mats,weights,morphs=None,pick=None):
        me=bpy.data.meshes.new(name); ids=sorted({i for p in polys for i in p}); mp={i:k for k,i in enumerate(ids)}
        me.from_pydata([W(verts[i]) for i in ids],[],[[mp[i] for i in p] for p in polys]); u=me.uv_layers.new(name='UVMap'); k=0
        for q in puv:
            for t in q: u.data[k].uv=uv[t]; k+=1
        for m in mats: me.materials.append(m)
        if pick:
            for f,q in zip(me.polygons,puv): f.material_index=pick(uv[list(q)].mean(0))
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
        o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
        gs={}
        for i in ids:
            for b,w in weights[i].items():
                if w>.004:
                    if b not in gs: gs[b]=o.vertex_groups.new(name=b)
                    gs[b].add([mp[i]],w,'REPLACE')
        if morphs:
            o.shape_key_add(name='Basis')
            for k,mv in morphs.items():
                sk=o.shape_key_add(name=k)
                sk.data.foreach_set('co',np.array([W(mv[i]) for i in ids],'f4').ravel())
        o.parent=ao; mod=o.modifiers.new('a','ARMATURE'); mod.object=ao
        print(name,len(ids),'verts',sum(len(p)-2 for p in polys),'tris'); return o
    wb=[]
    for l in WB:
        d={}
        for b,w in l: n=M(bones[b]['name']); d[n]=d.get(n,0)+w
        wb.append(d)
    def proxy(f,name,mats,pick=None,morph_=False,wmin=None):
        m,P=pack(A+'proxies/'+f+'.pack'); pv=fit(P,m,v0); r=P['refs'].reshape(-1,3); w=np.abs(P['weights'].reshape(-1,3)); ws=[]
        for a,b in zip(r,w):
            d={}
            for i,x in zip(a,b):
                for n,y in wb[i].items(): d[n]=d.get(n,0)+y*x
            s=sum(d.values()) or 1; ws.append({n:y/s for n,y in d.items()})
        polys=[];puv=[];k=0
        for n in P['faceSizes']:
            n=int(n); a=[int(x) for x in P['faceVerts'][k:k+n]];b=[int(x) for x in P['faceUVs'][k:k+n]]; k+=4
            if len(a)==4 and a[3]==a[2] or len(a)==4 and a[3]==a[0]: a=a[:3];b=b[:3]
            if len(set(a))<3: continue
            if name=='shoes' and sex=='female' and min((pv[i][1]-g)*S for i in a)>.088: continue # the sock hides under the jeans
            polys.append(a);puv.append(b)
        mm={k:fit(P,m,x) for k,x in morph.items()} if morph_ else None
        if name=='teeth': # set back a little, so they stay behind the lips
            for q in [pv]+list((mm or {}).values()): q[:,2]-=.075
        return add(name,pv,polys,puv,P['uvs'].reshape(-1,2),mats,ws,mm,pick),set(P['deleteVerts'].tolist())
    dele=set()
    o=opts['outfit']; top=material('top',o['top'],rough=.9,normal=TX+o['n']); jeans=material('jeans',o['jeans'],rough=.85,normal=TX+o['n'])
    _,d=proxy(o['id'],'clothes',[top,jeans],pick=lambda c:0 if o['is_top'](c) else 1); dele|={i for i in d}
    _,d=proxy(opts['shoes'],'shoes',[material('shoes',opts['shoetex'],rough=.7)]); dele|=d
    for i,h in enumerate(opts['hair']): proxy(h[0],f'hair{i}',[material(f'hair{i}',h[1],True,.55)])
    proxy('eyes_low-poly','eyes',[material('eyes',TX+'eyes_darkbrown.png',True,.12)],morph_=False)
    proxy('eyebrows_'+opts['brow'],'brows',[material('brows',brow(opts['brow']),True,.8)],morph_=True)
    proxy('eyelashes_'+opts['lash'],'lashes',[material('lashes',TX+'eyelashes_'+opts['lash']+'.png',True,.8)],morph_=True)
    proxy('teeth_teeth_base','teeth',[material('teeth',TX+'teeth_teeth_base.png',True,.3)],morph_=True)
    fu=B['faceUVs'].reshape(-1,4); ok=[i for i,f in enumerate(faces) if not all(int(x) in dele for x in f)]
    fl=lambda a:[int(x) for x in a]
    P=[];Q=[]
    for i in ok:
        a=fl(faces[i]);b=fl(fu[i])
        if a[3]==a[0] or a[3]==a[2]: a=a[:3];b=b[:3]
        P.append(a);Q.append(b)
    if sex=='female': # slim the ankles so that they stay inside the hem of the jeans
        idx=np.arange(13380); idx=idx[(v0[idx,1]-g)*S<.34]; idx=idx[np.isin(idx,used)]
        for side in(1,-1):
            q=idx[v0[idx,0]*side>0]; hh=(v0[q,1]-g)*S
            for vv in [v0]+list(morph.values()):
                for lo in np.arange(.06,.34,.02):
                    k=q[(hh>=lo)&(hh<lo+.02)]
                    if len(k)>3: c=vv[k][:,[0,2]].mean(0); vv[np.ix_(k,[0,2])]=c+(vv[k][:,[0,2]]-c)*.72
    add('skin',v0,P,Q,B['uvs'].reshape(-1,2),[material('skin',opts['skin'],rough=.52)],wb,morph)
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_morph=True,export_morph_normal=False,export_skins=True,export_animations=False,export_yup=True,export_apply=False,export_image_format='NONE',export_materials='PLACEHOLDER')
    print(out,'height',float((v0[used][:,1].max()-g)*S))
from PIL import Image,ImageFilter
def tops(sex,f,logo,box):
    """Plain, greyscale T-shirt cloth that the game tints, and dark jeans."""
    d=Image.open(TX+f+'_dye.jpg').convert('L').resize((512,512)); a=np.asarray(d,'f4').copy(); H=512
    a[int(.1*H):int(.31*H),int(.47*H) if sex=='m' else int(.65*H):int(.67*H) if sex=='m' else int(.9*H)]=np.median(a[int(.1*H):int(.3*H),int(.05*H):int(.25*H)]); d=Image.fromarray(a.astype('u1')); med=np.median(a[int(.1*H):int(.3*H),int(.05*H):int(.25*H)]); bl=np.asarray(d.filter(ImageFilter.GaussianBlur(6)),'f4'); det=np.clip(a-bl,-14,8)
    c=np.clip(225+(bl-med)*.0+det*1.2,120,255); p=f'/tmp/mh/out/{sex}_top.png'; Image.fromarray(c.astype('u1')).convert('RGB').save(p)
    j=Image.open(TX+f+'.jpg').convert('RGB').resize((1024,1024)); x=np.asarray(j,'f4')/255; m=((x[:,:,2]-x[:,:,0])>.06).astype('f4'); m[:int(.38*1024)]=0
    for _ in range(3): m=np.minimum(m,np.asarray(Image.fromarray((m*255).astype('u1')).filter(ImageFilter.MinFilter(3)),'f4')/255)
    f0=x*m[:,:,None];acc=f0.copy();ww=m.copy()
    for rad in(3,8,20,60):
        bl2=np.stack([np.asarray(Image.fromarray(f0[:,:,c]).filter(ImageFilter.GaussianBlur(rad))) if False else __import__('scipy.ndimage',fromlist=['x']).gaussian_filter(f0[:,:,c],rad) for c in range(3)],-1); bw=__import__('scipy.ndimage',fromlist=['x']).gaussian_filter(m,rad); hole=(ww<.5)&(bw>.004); acc[hole]=(bl2/np.maximum(bw,1e-6)[:,:,None])[hole]; ww[hole]=1
    x=acc; x=x*np.array([.62,.6,.62]); q=f'/tmp/mh/out/{sex}_jeans.jpg'; Image.fromarray((x*255).astype('u1')).save(q,quality=92); return p,q
def brow(b):
    a=np.asarray(Image.open(TX+f'eyebrows_{b}.png').convert('RGBA'),'f4').copy(); a[:,:,:3]=(30,24,22); a[:,:,3]=np.clip(a[:,:,3]*1.5,0,255); p=f'/tmp/mh/out/brow_{b}.png'; Image.fromarray(a.astype('u1')).save(p); return p
def hairtex(h,ext='png'):
    im=Image.open(TX+f'hair_{h}.{ext}').convert('RGBA').resize((1024,1024)); a=np.asarray(im,'f4').copy(); l=a[:,:,:3].mean(2,keepdims=True); l=l/max(1,np.percentile(l[a[:,:,3]>128],60)); base=np.array([30,24,22.])
    a[:,:,:3]=np.clip(base*(.35+.65*l),0,255); p=f'/tmp/mh/out/hair_{h}.png'; Image.fromarray(a.astype('u1')).save(p); return p
def skin(f,hi):
    im=Image.open(TX+f).convert('RGB'); print(f,im.size); p='/tmp/mh/out/'+f; im.resize((hi,hi),3).save(p,quality=95); return p
if __name__=='__main__':
    mt,mj=tops('m','outfit_male_casualsuit04',0,0); ft,fj=tops('f','outfit_female_casualsuit01',0,0)
    H=[('hair_culturalibre_hair_05','culturalibre_hair_05','jpg'),('hair_culturalibre_hair_01','culturalibre_hair_01','png'),('hair_toigo_blunt_bob_with_bangs','toigo_blunt_bob_with_bangs','png'),('hair_rehmanpolanski_hair_bun_brown','rehmanpolanski_hair_bun_brown','png')]
    import os
    hs=[]
    for h in (sys.argv[1].split(',') if len(sys.argv)>1 else ['culturalibre_hair_02','culturalibre_hair_01','culturalibre_hair_05','ponytail01']):
        e='png' if os.path.exists(TX+f'hair_{h}.png') else 'jpg'; hs.append(('hair_'+h,hairtex(h,e)))
    build('male',{'race':{'asian':.62,'caucasian':.38},'slim':.35,'t':{'nose/nose-scale-horiz-decr':.35,'head/head-fat-decr':.35,'chin/chin-prominent-incr':.15},'outfit':{'id':'outfit_male_casualsuit04','n':'outfit_male_casualsuit04_normal.jpg','top':mt,'jeans':mj,'is_top':lambda c:c[1]>.6},'shoes':'shoes_shoes04','shoetex':TX+'outfit_shoes04.jpg','hair':hs,'brow':'eyebrow001','lash':'eyelashes02','skin':skin('skin_young_asian_male.jpg',2048)},'/tmp/mh/out/m.glb')
    build('female',{'race':{'asian':.65,'caucasian':.35},'slim':.35,'t':{'nose/nose-scale-horiz-decr':.45,'head/head-oval':.4,'mouth/mouth-scale-horiz-decr':.15},'outfit':{'id':'outfit_female_casualsuit01','n':'outfit_female_casualsuit01_normal.jpg','top':ft,'jeans':fj,'is_top':lambda c:c[1]>.585 or (c[0]>.728 and c[1]<.425)},'shoes':'shoes_shoes04','shoetex':TX+'outfit_shoes04.jpg','hair':hs,'brow':'eyebrow006','lash':'eyelashes01','skin':skin('skin_young_asian_female.jpg',2048)},'/tmp/mh/out/f.glb')
