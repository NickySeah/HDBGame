from rk import *
R=Room('bedroom'); m=R.m; SPP=int(sys.argv[1]) if len(sys.argv)>1 else 44
wall=m('plaster',2.5,'#e6ddcf',.95); R.shell(4.6,4,2.6,wall,m('oak',1.6,'#ffe0c4',.42),window=(1.0,1.5,1.7,1.25),grille=True,curtain=(m('cloth',.3,'#b9c4c6',.95),True))
wood=m('oak',1.3,'#f0d2b4',.55); X,Zb=-.75,-1.95
R.box(1.72,.28,2.1,wood,(X,.2,-.87),.015); R.box(1.8,1.0,.07,wood,(X,.52,-1.95),.015); R.box(1.8,.03,.09,wood,(X,1.03,-1.95),.01)
for x in(-.8,.8):
    for z in(-1.75,.1): R.box(.07,.1,.07,wood,(X+x,.04,z),.005)
sheet=m('cloth',.35,'#f3efe7',.95); R.box(1.6,.22,2.0,sheet,(X,.43,-.87),.06,weight=1.2)
# pillows
def pillow(x,y,z,rx,ry,mat,w=.66,d=.42,h=.17):
    pts=[]; n=14
    bm=bmesh.new(); V={}
    for sgn in(1,-1):
        for i in range(n+1):
            for j in range(n+1):
                u=i/n*2-1; v=j/n*2-1; e=(1-abs(u)**2.6)*(1-abs(v)**2.6); hh=max(0,e)**.42*h/2; k=1-.07*(1-abs(v)**2)*abs(u)**3; q=1-.09*(1-abs(u)**2)*abs(v)**3; wr=.004*math.sin(u*9+v*6)*e
                key=(i,j,sgn if 0<i<n and 0<j<n else 0)
                if key not in V: V[key]=bm.verts.new((u*w/2*k,v*d/2*q,sgn*(hh+wr) if key[2] else 0))
        for i in range(n):
            for j in range(n):
                f=[V[(a,b,sgn if 0<a<n and 0<b<n else 0)] for a,b in((i,j),(i+1,j),(i+1,j+1),(i,j+1))]; bm.faces.new(f if sgn>0 else f[::-1])
    L=bm.loops.layers.uv.new('UV0')
    for f in bm.faces:
        for l in f.loops: l[L].uv=(l.vert.co.x/.35,l.vert.co.y/.35)
    bm.transform(Matrix.Translation(T(x,y,z))@Matrix.Rotation(ry,4,'Z')@Matrix.Rotation(rx,4,'X')); return R.add(bm,'pillow',mat,True,False,1.2)
pc=m('cloth',.35,'#cfd6d8',.95); pillow(X-.4,.61,-1.6,.12,.05,pc); pillow(X+.4,.61,-1.58,.14,-.06,pc)
# duvet: real cloth dropped over the bed, once over two sleepers and once thrown back
def duvet(name,z0,z1,bodies):
    R.group=name; nx,nz=64,64; w=2.15; mat=m('cloth',.35,'#8ea3b3',.95)
    bm=bmesh.new(); V=[[bm.verts.new(T(X-w/2+w*i/nx,.98,z0+(z1-z0)*j/nz)) for i in range(nx+1)] for j in range(nz+1)]
    for j in range(nz):
        for i in range(nx): bm.faces.new((V[j][i],V[j+1][i],V[j+1][i+1],V[j][i+1]))
    L=bm.loops.layers.uv.new('UV0')
    for f in bm.faces:
        for l in f.loops: l[L].uv=(l.vert.co.x/.35,l.vert.co.y/.35)
    o=R.add(bm,name,mat,True,False,1.3); o['cloth']=1; col=[]
    def coll(ob): ob.modifiers.new('c','COLLISION'); ob.collision.thickness_outer=.012; ob.collision.cloth_friction=20; col.append(ob)
    def tmp(fn,**k):
        b=set(bpy.data.objects); fn(**k); ob=[q for q in bpy.data.objects if q not in b][0]; return ob
    bed=tmp(bpy.ops.mesh.primitive_cube_add); bed.scale=(.81,1.01,.285); bed.location=T(X,.285,-.87); bpy.context.view_layer.update(); bv=bed.modifiers.new('b','BEVEL'); bv.width=.05; bv.segments=3; coll(bed)
    for (x,y,z,a,b,c) in bodies:
        q=tmp(bpy.ops.mesh.primitive_uv_sphere_add,segments=20,ring_count=12); q.scale=(a,c,b); q.location=T(x,y,z); coll(q)
    fl=tmp(bpy.ops.mesh.primitive_plane_add,size=8); coll(fl)
    c=o.modifiers.new('cloth','CLOTH'); st=c.settings; st.quality=8; st.mass=.35; st.tension_stiffness=18; st.compression_stiffness=18; st.shear_stiffness=6; st.bending_stiffness=.45; st.air_damping=1.5; c.collision_settings.distance_min=.008; c.collision_settings.use_self_collision=False; c.point_cache.frame_end=70
    for f in range(1,71): R.sc.frame_set(f)
    bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.modifier_apply(modifier='cloth'); s2=o.modifiers.new('m','SMOOTH'); s2.iterations=2; d=o.modifiers.new('d','DECIMATE'); d.ratio=.55
    for q in('m','d'): bpy.ops.object.modifier_apply(modifier=q)
    for q in col: bpy.data.objects.remove(q)
    R.group=None; return o
B=lambda x:[(x,.62,-.95,.23,.13,.42),(x,.62,-.35,.19,.12,.55),(x+.02,.66,.02,.12,.13,.13)]
duvet('sleep',-1.28,.42,B(X-.38)+B(X+.38)); 
o=duvet('awake',-.75,.2,[(X-.3,.6,-.5,.35,.09,.12),(X+.45,.58,-.7,.2,.08,.2)])
R.model('table.side-low',(.52,0,-1.7),0,.86,1500); R.lathe([(.001,.0),(.075,0),(.08,.012),(.03,.03),(.045,.1),(.05,.15),(.02,.2),(.015,.26)],m('flat',1,'#d9cdbb',.5),(.45,.475,-1.72)); R.lathe([(.14,.0),(.1,.18)],m('flat',1,'#f5e6c8',.8,1.2),(.45,.71,-1.72))
# wardrobe with sliding doors
wd=m('oak',1.5,'#ffe9d2',.6); R.box(.6,2.25,1.7,wd,(1.99,1.125,-.95),.006)
for i,z in enumerate((-1.37,-.53)): R.box(.02,2.15,.84,m('flat',1,'#e8e4db',.5) if i else wd,(1.68-.012*i,1.13,z),.004); R.box(.012,.5,.02,m('flat',1,'#6a6d70',.35),(1.665-.012*i,1.1,z+(.36 if not i else -.36)),.003)
R.aircon((-.75,2.32,-1.88)); R.model('art.frame-landscape',(-.75,1.4,-1.965),0,1.0,600); R.model('chair.shell-stacking',(1.75,0,.65),-1.3,.85,2000); R.model('plant.table',(1.35,.86,-1.96),0,1,2500)
# rug
R.box(1.5,.018,1.0,m('cloth',.12,'#d8c4ad',1),(.75,.009,.35),.006,(0,.12,0)); R.box(.05,.09,.2,m('flat',1,'#f0efec',.4),(.68,.5,-1.72),.01)
R.unwrap(1024); R.area((0,2.3,2.8),(0,-.4,-1),3.5,1,'#ffe2c4',10)
S=((.55,.42,-1.0),'#ffb77c',9,.012)
def light(): R.sky('#cfdcf5',95,S); R.area((0,1.9,3.3),(0,-.25,-1),3.6,1.4,'#ffe0c4',16); R.point((.45,.8,-1.72),'#ffcf96',5,.05)
light(); EX=1.55; R.bake('dawn_sleep',SPP,exposure=EX,hide=('awake',)); light(); R.bake('dawn_awake',SPP,exposure=EX,hide=('sleep',)); R.export()
