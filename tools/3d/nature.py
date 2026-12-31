import sys;sys.path.insert(0,'/tmp/mh')
from bk import *
import numpy as np
s=reset(); r=random.Random(3)
P='/tmp/mh/npm/aframe-enviropacks/package/asset/'
def camera(size):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=size; o=bpy.data.objects.new('c',c); o.location=(0,0,10); bpy.context.collection.objects.link(o); s.camera=o
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.9
    l=bpy.data.lights.new('l','SUN'); l.energy=1.2; l.angle=.6; lo=bpy.data.objects.new('l',l); lo.rotation_euler=(.4,.3,0); bpy.context.collection.objects.link(lo)
def render(path,n,alpha):
    s.render.resolution_x=s.render.resolution_y=n; s.render.film_transparent=alpha; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA' if alpha else 'RGB'; s.render.filepath=path; bpy.ops.render.render(write_still=True)
# --- a tile of turf, 1.6 m wide, that repeats
camera(1.6); s.cycles.samples=32
greens=[mat('g'+str(i),c,.8) for i,c in enumerate(['#4f7a2a','#5d8a34','#6f9640','#8a9a4c','#446b26','#a39a5c'])]; soil=mat('soil','#4a3f28',1,.3,scale=30)
b=B(); b.quad([(-2,-2,0),(2,-2,0),(2,2,0),(-2,2,0)],soil); T=1.6
for i in range(26000):
    x,y=r.uniform(-.8,.8),r.uniform(-.8,.8); a=r.uniform(0,6.28); L=r.uniform(.025,.075); w=r.uniform(.002,.0045); h=r.uniform(.01,.045); m=greens[min(5,int(r.random()**1.5*6))]
    dx,dy=math.cos(a),math.sin(a)
    for ox in((0,) if abs(x)<.7 else (0,-T*np.sign(x))):
        for oy in((0,) if abs(y)<.7 else (0,-T*np.sign(y))):
            X,Y=x+ox,y+oy; b.quad([(X-dy*w,Y+dx*w,.0),(X+dy*w,Y-dx*w,.0),(X+dx*L*.6+dy*w*.7,Y+dy*L*.6-dx*w*.7,h),(X+dx*L,Y+dy*L,h*.8)],m)
g=b.make('turf'); render('/tmp/mh/out2/grass.png',1024,False); bpy.data.objects.remove(g)
# --- leaf spray card: small paired leaflets like a rain tree
s.camera.data.ortho_scale=1.7
lm=[mat('l'+str(i),c,.55) for i,c in enumerate(['#3f6b24','#4e7d2c','#5f8f36','#38602a','#77a044'])]; wood=mat('wood','#5a4630',.9)
b=B()
def leaflet(x,y,z,a,L,m):
    dx,dy=math.cos(a),math.sin(a); w=L*.27; t=r.uniform(-.25,.25)*L
    pts=[(x,y,z)]+[(x+dx*L*k-dy*w*q,y+dy*L*k+dx*w*q,z+t*k) for k,q in((.3,.8),(.65,1),(.92,.55),(1,0),(.92,-.55),(.65,-1),(.3,-.8))]
    f=b.bm.faces.new([b.bm.verts.new(p) for p in pts]); f.material_index=b.mi(m)
for tw in range(44):
    a0=tw*2.4+r.uniform(-.4,.4); q0=.5*math.sqrt(tw/44); x=q0*math.cos(a0); y=q0*math.sin(a0); a0+=r.uniform(-.8,.8); R=r.uniform(.22,.42); z=r.uniform(-.2,.2); n=int(R/.028); a=a0
    for i in range(n):
        x+=math.cos(a)*.028; y+=math.sin(a)*.028; a+=r.uniform(-.09,.09); L=r.uniform(.05,.085)*(1.1-.5*i/n)
        for sd in(1,-1): leaflet(x,y,z+r.uniform(0,.05),a+sd*r.uniform(.9,1.25),L,r.choice(lm))
    
g=b.make('spray'); render('/tmp/mh/out2/leaf.png',512,True); bpy.data.objects.remove(g)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
# --- trees: trunk and limbs with cards at the tips
def tree(name,seed,H,spread,crown,cards,umbrella):
    r=random.Random(seed); me=bmesh.new(); uv=me.loops.layers.uv.new('UVMap'); col=me.loops.layers.color.new('Col')
    tips=[]
    def limb(p,d,L,rad,depth):
        n=7 if depth==0 else 5; seg=4 if depth==0 else 3; rings=[]; q=Vector(p); d=Vector(d).normalized(); v=0
        for k in range(seg+1):
            t=k/seg; R=rad*(1-.38*t)*(1.35 if depth==0 and k==0 else 1); up=Vector((0,0,1)) if abs(d.z)<.9 else Vector((1,0,0)); A=d.cross(up).normalized(); Bb=d.cross(A)
            rings.append(([me.verts.new(q+A*R*math.cos(6.2832*i/n)+Bb*R*math.sin(6.2832*i/n)) for i in range(n)],v)); st=L/seg; q=q+d*st; v+=st; d=(d+Vector((r.uniform(-.16,.16),r.uniform(-.16,.16),r.uniform(-.05,.1)+(-.07 if umbrella and depth>0 else .03)))).normalized()
        for k in range(seg):
            a,va=rings[k]; c,vb=rings[k+1]
            for i in range(n):
                f=me.faces.new((a[i],a[(i+1)%n],c[(i+1)%n],c[i])); f.material_index=0; f.smooth=True
                for l,u in zip(f.loops,((i/n,va/2),((i+1)/n,va/2),((i+1)/n,vb/2),(i/n,vb/2))): l[uv].uv=u; l[col]=(1,1,1,1)
        end=q-d*(L/seg)
        if depth>=crown: tips.append((end,d)); return
        kids=r.choice((4,5)) if depth==0 else r.choice((2,3,3)); a0=r.uniform(0,6.28)
        for i in range(kids):
            a=a0+6.2832*i/kids+r.uniform(-.35,.35); out=Vector((math.cos(a),math.sin(a),0)); tilt=(.55 if depth==0 else .3) if umbrella else .8
            nd=(out*spread+Vector((0,0,tilt))+d*(.35 if depth==0 else .9)).normalized(); limb(end,nd,L*(.95 if depth==0 else .72)*r.uniform(.85,1.1),rad*.52,depth+1)
        if depth>0: tips.append((end,d))
    limb((0,0,0),(0.05,.03,1),H,.028*H*2.2,0)
    c=Vector((0,0,0)); 
    for t,_ in tips: c+=t
    c/=len(tips); c.z-=1.2; top=max(t.z for t,_ in tips); low=min(t.z for t,_ in tips)
    for t,d in tips:
        for k in range(cards):
            p=t+Vector((r.gauss(0,.62),r.gauss(0,.62),r.gauss(.1,.3))); S=r.uniform(.95,1.45); n=(Vector((r.gauss(0,.55),r.gauss(0,.55),1)) if r.random()<.62 else Vector((r.gauss(0,1),r.gauss(0,1),r.gauss(.2,.4)))).normalized(); A=n.cross(Vector((r.random(),r.random(),.1))).normalized(); Bb=n.cross(A)
            vs=[me.verts.new(p+A*x*S+Bb*y*S+n*(-.18*S)) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))]; mid=me.verts.new(p)
            sh=.42+.58*max(0,min(1,(p.z-low+.9)/(top-low+1.5)))*(.8+.2*min(1,(p-c).length/(spread*H)))
            for i in range(4):
                f=me.faces.new((vs[i],vs[(i+1)%4],mid)); f.material_index=1; f.smooth=True
                U=((0,0),(1,0),(1,1),(0,1)); 
                for l,u in zip(f.loops,(U[i],U[(i+1)%4],(.5,.5))): l[uv].uv=u; l[col]=(sh,sh,sh,1)
    m=bpy.data.meshes.new(name); me.to_mesh(m); m.materials.append(bpy.data.materials['wood']); m.materials.append(bpy.data.materials['l0'])
    # rounded normals so the crown is lit as one soft volume
    N=[]
    for poly in m.polygons:
        for li in poly.loop_indices:
            v=m.vertices[m.loops[li].vertex_index]
            if poly.material_index==1: n=(v.co-c); n.z*=1.4; N.append(tuple((n.normalized()+Vector((0,0,.35))).normalized()))
            else: N.append(tuple(v.normal))
    m.normals_split_custom_set(N); o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); print(name,sum(len(p.vertices)-2 for p in m.polygons),[round(x,1) for x in o.dimensions]); return o
tree('rain',4,3.1,1.35,2,6,True); tree('tall',9,2.9,.75,2,7,False)
# hedge: cards in a box, 2.4 m long
me=bmesh.new(); uv=me.loops.layers.uv.new('UVMap'); col=me.loops.layers.color.new('Col'); NN=[]
for i in range(70):
    p=Vector((r.uniform(-1.1,1.1),r.uniform(-.28,.28),r.uniform(.08,.62))); S=r.uniform(.22,.34); n=Vector((r.gauss(0,.4),p.y*3+r.gauss(0,.4),p.z+.1)).normalized(); A=n.cross(Vector((r.random(),r.random(),.1))).normalized(); Bb=n.cross(A); sh=.35+.65*p.z/.62
    f=me.faces.new([me.verts.new(p+A*x*S+Bb*y*S) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))]); f.material_index=1
    for l,u in zip(f.loops,((0,0),(1,0),(1,1),(0,1))): l[uv].uv=u; l[col]=(sh,sh,sh,1); NN.append(tuple(Vector((0,p.y*2,.8)).normalized()))
m=bpy.data.meshes.new('hedge'); me.to_mesh(m); m.materials.append(bpy.data.materials['wood']); m.materials.append(bpy.data.materials['l0']); m.normals_split_custom_set(NN); bpy.context.collection.objects.link(bpy.data.objects.new('hedge',m))
# --- a small hatchback, lofted from sections
def car():
    # x along the car; for each section: half width, bottom, belt height, roof height
    body=[(-1.98,.62,.42,.66),(-1.93,.78,.3,.82),(-1.6,.85,.24,.93),(-1.0,.87,.22,.96),(0,.875,.22,.95),(.85,.87,.22,.93),(1.4,.85,.24,.84),(1.8,.78,.28,.72),(1.95,.62,.4,.6)]
    bm=bmesh.new(); rows=[]
    for x,w,b0,h in body:
        pr=[(-w*.93,b0),(-w,b0+.12),(-w*1.0,(b0+h)/2),(-w*.985,h-.07),(-w*.9,h),(0,h+.025),(w*.9,h),(w*.985,h-.07),(w,(b0+h)/2),(w,b0+.12),(w*.93,b0)]; rows.append([bm.verts.new((x,y,z)) for y,z in pr])
    for a,c in zip(rows,rows[1:]):
        for i in range(len(a)-1): f=bm.faces.new((a[i],c[i],c[i+1],a[i+1])); f.material_index=0; f.smooth=True
    for e,flip in((rows[0],1),(rows[-1],0)): f=bm.faces.new(e if flip else e[::-1]); f.material_index=0
    # cabin
    cab=[(-1.86,.74,.88,.9),(-1.5,.68,.9,1.32),(-.95,.66,.92,1.47),(-.1,.66,.92,1.49),(.4,.66,.92,1.42),(1.12,.74,.88,.92)]; R=[]
    for x,w,b0,h in cab: k=.9 if h>1 else 1.0; R.append([bm.verts.new((x,y,z)) for y,z in((-w*1.12,b0),(-w*k,h-.07),(-w*k*.88,h),(w*k*.88,h),(w*k,h-.07),(w*1.12,b0))])
    for j,(a,c) in enumerate(zip(R,R[1:])):
        for i in range(5):
            f=bm.faces.new((a[i],c[i],c[i+1],a[i+1])); f.smooth=True; f.material_index=1 if (i in(0,4) and 0<j<4) or (i in(1,2,3) and j in(0,4)) else 0
    def add(x0,x1,y0,y1,z0,z1,m):
        v=[bm.verts.new((x,y,z)) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]
        for q in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)): bm.faces.new([v[k] for k in q]).material_index=m
    for y in(-1,1):
        add(1.72,1.9,y*.66-.13,y*.66+.13,.56,.68,2); add(-1.955,-1.85,y*.68-.1,y*.68+.1,.62,.82,3); add(.62,.76,y*.93-.07,y*.93+.07,.92,1.05,0)
        for x in(-1.25,1.28):
            for (rr,d,m) in((.315,.0,4),(.2,.012,5)):
                yy=y*(.885+d); vs=[bm.verts.new((x+rr*math.cos(t),yy,.315+rr*math.sin(t))) for t in [6.2832*i/18 for i in range(18)]]; f=bm.faces.new(vs if y<0 else vs[::-1]); f.material_index=m
                if m==4:
                    v2=[bm.verts.new((v.co.x,y*.66,v.co.z)) for v in vs]
                    for i in range(18): g=bm.faces.new((vs[i],v2[i],v2[(i+1)%18],vs[(i+1)%18])); g.material_index=4; g.smooth=True
    add(1.93,1.965,-.45,.45,.34,.5,4); add(-1.99,-1.97,-.26,.26,.5,.6,6)
    bm.normal_update(); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    m=bpy.data.meshes.new('car'); bm.to_mesh(m); 
    for n in('paint','cglass','lamp','tail','tyre','rim','plate'): m.materials.append(bpy.data.materials.new(n))
    o=bpy.data.objects.new('car',m); bpy.context.collection.objects.link(o); print('car',sum(len(p.vertices)-2 for p in m.polygons))
car()
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath='/tmp/mh/out2/nature.glb',export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True)
