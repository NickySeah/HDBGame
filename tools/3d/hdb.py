import sys;sys.path.insert(0,'/tmp/mh')
from bk import *
import numpy as np
s=reset(); s.cycles.samples=int(sys.argv[1]) if len(sys.argv)>1 else 32
W,F=3.3,2.8
wall=mat('wall','#e9e4d8',.9,.05,.13); paint=mat('paint','#f4f1ea',.85,.05,.2,mask=1); slab=mat('slab','#c9c5bc',.9,.08,.3); inner=mat('inner','#ddd6c6',.9,.05,.06); floorm=mat('floor','#8d8478',.9,.1)
frame=mat('frame','#c9ccce',.4,metal=.0); dark=mat('dark','#33363a',.5); glass=mat('glass','#4a5a66',.08,glass=1); glass2=mat('glass2','#6d7c86',.1,glass=1)
gate=mat('gate','#5b4a3f',.45); gate2=mat('gate2','#d6d3cc',.4); doorm=mat('door','#7a4a2c',.5,.12,scale=3); door2=mat('door2','#a8683c',.5,.12,scale=3); ac=mat('ac','#dcdad3',.5,.05,.12); fan=mat('fan','#4b4e50',.6); pole=mat('pole','#b9bcbf',.35)
curt=[mat('curt'+str(i),c,.95,.1,scale=14,glass=.6) for i,c in enumerate(['#d9cdb8','#8fa3b5','#c98f7a','#b7c0a0'])]
cloth=[mat('cl'+str(i),c,.95,.08) for i,c in enumerate(['#b8453c','#f2efe8','#3f5f8a','#d7a63d','#6b8f79','#22252b','#c9a3b0','#e6d7be'])]
pot=mat('pot','#a4583a',.9,.1); leaf=mat('leaf','#4a6b35',.8,.3,scale=20); leaf2=mat('leaf2','#6b8a45',.8,.3,scale=20)
def window(b,x0,x1,z0,z1,y,r,curtain=None,open_=None,n=3):
    """Sliding or casement window with a frame, dark glass and a curtain behind."""
    t=.045; d=.07
    b.quad([(x0,y+.05,z0),(x1,y+.05,z0),(x1,y+.05,z1),(x0,y+.05,z1)],glass if r.random()<.6 else glass2)
    if curtain is not None:
        k=(x1-x0)*r.uniform(.25,.5); m=curt[curtain]
        for a,c in((x0,x0+k),(x1-k*r.uniform(.4,1),x1)): b.quad([(a,y+.046,z0),(c,y+.046,z0),(c,y+.046,z1),(a,y+.046,z1)],m)
    b.box(x0-t,x0+.01,y-.02,y+d,z0-t,z1+t,frame,'b'); b.box(x1-.01,x1+t,y-.02,y+d,z0-t,z1+t,frame,'b'); b.box(x0,x1,y-.02,y+d,z1-.01,z1+t,frame,'blr'); b.box(x0,x1,y-.02,y+d,z0-t,z0+.01,frame,'blr')
    for i in range(1,n): x=x0+(x1-x0)*i/n; b.box(x-.02,x+.02,y-.005,y+d,z0,z1,frame,'bud')
def wall_with(b,holes,m,y,z0=0,z1=F,x0=-W/2,x1=W/2,depth=.12):
    """A wall with rectangular openings and real reveals."""
    xs=sorted({x0,x1,*[h[0] for h in holes],*[h[1] for h in holes]}); zs=sorted({z0,z1,*[h[2] for h in holes],*[h[3] for h in holes]})
    for i in range(len(xs)-1):
        for j in range(len(zs)-1):
            cx=(xs[i]+xs[i+1])/2; cz=(zs[j]+zs[j+1])/2
            if any(h[0]<cx<h[1] and h[2]<cz<h[3] for h in holes): continue
            b.quad([(xs[i],y,zs[j]),(xs[i+1],y,zs[j]),(xs[i+1],y,zs[j+1]),(xs[i],y,zs[j+1])],m)
    for h in holes:
        a,c,p,q=h; e=y+depth
        b.quad([(a,y,p),(a,e,p),(a,e,q),(a,y,q)][::-1],m); b.quad([(c,y,p),(c,e,p),(c,e,q),(c,y,q)],m); b.quad([(a,y,p),(c,y,p),(c,e,p),(a,e,p)],slab); b.quad([(a,y,q),(c,y,q),(c,e,q),(a,e,q)][::-1],m)
def corridor(b,r,v):
    D=1.35 # parapet at y=0, flats at y=D
    b.box(-W/2,W/2,-.06,.0,-.14,.1,slab,'lr'); b.quad([(-W/2,0,.1),(W/2,0,.1),(W/2,D,.1),(-W/2,D,.1)],floorm); b.quad([(-W/2,0,F-.14),(-W/2,D,F-.14),(W/2,D,F-.14),(W/2,0,F-.14)],inner)
    b.box(-W/2,W/2,-.04,.08,.1,1.12,paint,'lrd'); b.box(-W/2,W/2,-.09,.13,1.12,1.2,slab,'lr')
    b.box(-W/2-.12,-W/2+.12,-.05,.12,.1,F-.14,paint,'ud') # column between units
    dx=-.95 if v%2 else .5; wx=(-.1,1.35) if v%2 else (-1.4,-.05)
    wall_with(b,[(dx-.48,dx+.48,.1,2.2),(wx[0],wx[1],1.05,2.15)],inner,D,.1,F-.14)
    dm=doorm if r.random()<.6 else door2; b.quad([(dx-.48,D+.11,.1),(dx+.48,D+.11,.1),(dx+.48,D+.11,2.2),(dx-.48,D+.11,2.2)],dm)
    gm=gate if v%3 else gate2 # metal gate
    for i in range(7): x=dx-.44+i*.147; b.box(x-.012,x+.012,D+.005,D+.03,.14,2.16,gm,'bud')
    for z in(.18,.75,1.35,2.12): b.box(dx-.46,dx+.46,D,D+.03,z-.02,z+.02,gm,'blr')
    window(b,wx[0],wx[1],1.05,2.15,D+.03,r,curtain=r.randrange(4) if v!=1 else None,n=4)
    for i in range(6): z=1.17+i*.17; b.box(wx[0],wx[1],D-.02,D,z-.008,z+.008,gm,'blr')
    b.box(-.25,.25,.6,.72,F-.2,F-.14,ac,'u')
    if v==0:
        for x,h,m in((-1.2,.5,leaf),(-.95,.35,leaf2),(1.3,.6,leaf)): b.cyl(x,.35,.1,.32,.11,pot,8,.14); [b.quad([(x+.2*math.cos(a),.35+.2*math.sin(a),.3+h),(x-.05,.35,.3),(x+.05,.35,.3),(x+.25*math.cos(a+.7),.35+.25*math.sin(a+.7),.3+h*.8)],m) for a in(0,1,2,3,4,5)]
    if v==2: # washing on a rack above the parapet
        b.box(-1.3,1.2,-.02,.0,2.15,2.17,pole,'lr')
        x=-1.2
        while x<1: w=r.uniform(.28,.5); h=r.uniform(.4,.75); b.quad([(x,-.012,2.15-h),(x+w,-.012,2.15-h+r.uniform(-.03,.03)),(x+w,-.012,2.16),(x,-.012,2.16)],r.choice(cloth)); x+=w+.05
    if v==3: b.box(.9,1.3,.5,1.1,.1,.55,mat('rack','#8a5a38',.7,.1),'d'); [b.box(.95+.13*i,1.03+.13*i,.55,.75,.55,.63,cloth[(i*3)%8],'d') for i in range(3)]
def windows(b,r,v):
    big=v!=3; ho=[(-1.25,.45,.85,2.2),(.85,1.35,1.35,2.1)] if big else [(-.95,.95,.85,2.2)]
    wall_with(b,ho,wall,0)
    b.box(-W/2,W/2,-.05,.0,-.06,.08,slab,'lrb')
    for i,h in enumerate(ho): window(b,h[0],h[1],h[2],h[3],.05,r,curtain=r.randrange(4) if (i==0 and v!=2) else None,n=3 if i==0 else 1)
    b.box(ho[0][0]-.15,ho[0][1]+.15,-.42,0,2.3,2.38,paint,'b') # sun hood
    b.box(ho[0][0]-.12,ho[0][1]+.12,-.12,0,.76,.83,slab,'b')
    # feature strip
    b.box(-W/2,-W/2+.2,-.07,0,0,F,paint,'budr' if False else 'bud')
    if v in(0,2,3): # aircon on a ledge
        x=.62 if big else 1.15; b.box(x-.12,x+.75 if big else x+.45,-.62,0,.2,.28,slab,'b'); b.box(x-.02,x+.68 if big else x+.42,-.52,-.2,.3,.86,ac,''); 
        f=b.bm.faces.new([b.bm.verts.new((x+.3+.2*math.cos(t),-.523,.58+.2*math.sin(t))) for t in [2*math.pi*k/14 for k in range(14)]]); f.material_index=b.mi(fan)
        b.cyl(x+.6 if big else x+.38,-.05,.86,F,.022,ac,6)
    b.cyl(1.55,-.06,0,F,.05,ac,8)
    if v in(1,2): # bamboo poles with washing
        for k in range(3 if v==1 else 2):
            x=-1.05+k*.62; b.box(x-.015,x+.015,-2.1,0,.62,.65,pole,'b'); y=-1.95
            while y<-.35: w=r.uniform(.3,.5); h=r.uniform(.45,.85); b.quad([(x,y,.63-h),(x,y+w,.63-h),(x,y+w,.64),(x,y,.64)],r.choice(cloth)); y+=w+.04
mods=[]; r=random.Random(5)
for k,(fn,n) in enumerate(((corridor,4),(windows,4))):
    for v in range(n): b=B(); fn(b,r,v); mods.append(b.make(('c' if fn is corridor else 'w')+str(v)))
# end wall panel, roof edge and void deck column
b=B(); b.quad([(-W/2,0,0),(W/2,0,0),(W/2,0,F),(-W/2,0,F)],wall); b.box(-W/2,W/2,-.02,0,-.03,.03,slab,'lrb'); mods.append(b.make('end'))
b=B(); b.quad([(-W/2,0,0),(W/2,0,0),(W/2,0,F),(-W/2,0,F)],paint); b.box(-W/2,W/2,-.02,0,-.03,.03,slab,'lrb'); mods.append(b.make('endp'))
b=B(); b.box(-W/2,W/2,-.12,.15,0,.95,paint,'lrd'); b.box(-W/2,W/2,-.2,.25,.95,1.08,slab,'lr'); mods.append(b.make('roof'))
G=3.6; b=B(); b.box(-W/2-.22,-W/2+.22,.0,.44,0,G,wall,'ud'); b.quad([(-W/2,0,G-.12),(-W/2,3.2,G-.12),(W/2,3.2,G-.12),(W/2,0,G-.12)],inner); b.quad([(-W/2,3.2,0),(W/2,3.2,0),(W/2,3.2,G),(-W/2,3.2,G)],inner); b.quad([(-W/2,0,.02),(W/2,0,.02),(W/2,3.2,.02),(-W/2,3.2,.02)],floorm); b.box(-W/2,W/2,-.05,.12,G-.35,G+.02,slab,'lr'); mods.append(b.make('void'))
# atlas
ATL=2048
bpy.ops.object.select_all(action='DESELECT')
for o in mods: o.select_set(True)
bpy.context.view_layer.objects.active=mods[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0022,area_weight=0,scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0022,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
for i,o in enumerate(mods): print(o.name,len(o.data.polygons),sum(len(p.vertices)-2 for p in o.data.polygons)); o.location=(i*60,0,0)
# neighbours, so that corridors sit in shade as they do in a real block
for i,o in enumerate(mods[:-1]):
    for dx in(-1,0,1):
        for dz in(-1,0,1):
            if dx or dz:
                c=bpy.data.objects.new('n',o.data); c.location=(i*60+dx*W,0,dz*F); bpy.context.collection.objects.link(c); 
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=1
def bake(name,typ,size,**k):
    im=bpy.data.images.new(name,size,size,float_buffer=False); im.colorspace_settings.name='sRGB' if typ!='mask' else 'Non-Color'
    for m in bpy.data.materials:
        n=m.node_tree; t=n.nodes.get('BAKE') or n.nodes.new('ShaderNodeTexImage'); t.name='BAKE'; t.image=im; n.nodes.active=t
    bpy.ops.object.select_all(action='DESELECT')
    for o in mods: o.select_set(True)
    bpy.context.view_layer.objects.active=mods[0]
    if typ=='mask':
        for m in bpy.data.materials:
            n=m.node_tree; e=n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(m['mask'],m['glass'],m['rough'],1); n.links.new(e.outputs[0],n.nodes['Material Output'].inputs[0])
        bpy.ops.object.bake(type='EMIT',margin=6)
    else: bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT','COLOR'},margin=6,use_clear=True)
    im.filepath_raw=f'/tmp/mh/hdb/{name}.png'; im.file_format='PNG'; im.save()
bake('hdb_color','col',ATL); s.cycles.samples=4; bake('hdb_mask','mask',1024)
for o in list(bpy.data.objects):
    if o.name.startswith('n'): bpy.data.objects.remove(o)
for o in mods: o.location=(0,0,0)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath='/tmp/mh/hdb/hdb.glb',export_format='GLB',export_materials='NONE',export_yup=True)
