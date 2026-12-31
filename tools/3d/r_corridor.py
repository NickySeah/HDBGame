from rk import *
R=Room('corridor'); m=R.m; SPP=40; L=14; H=2.66
wallm=m('plaster',2.2,'#e9e1cd',.95); fl=m('cement',1.6,'#cfc8ba',.7); par=m('plaster',2.2,'#d9a585',.95); white=m('flat',1,'#e9e7e0',.45); oak=m('oak',1,'#a9764c',.45); steel=m('flat',1,'#c6c9cb',.35)
S=lambda a,mat,w=1.4:R.sheet(a,mat,'wall',False,w); g=np.linspace
S([[(x,0,z) for x in(-L/2,L/2)] for z in(1.45,-1.05)],fl,2); S([[(x,H,z) for x in(-L/2,L/2)] for z in(-1.05,1.6)],m('plaster',3,'#f2efe6',.95),1)
def wall(a,b,y0,y1): S([[(a,y,-1.05),(b,y,-1.05)] for y in(y0,y1)],wallm)
holes=[(-4.1,-3.14,0,2.12),(-2.65,-1.45,1.0,2.05),(-.5,.5,0,2.14),(1.45,2.65,1.0,2.05),(3.14,4.1,0,2.12)]
xs=sorted({-L/2,L/2,*[h[0] for h in holes],*[h[1] for h in holes]})
for a,b in zip(xs,xs[1:]):
    h=next((h for h in holes if h[0]<=a and b<=h[1]),None)
    if not h: wall(a,b,0,H); continue
    if h[2]>0: wall(a,b,0,h[2])
    wall(a,b,h[3],H)
    for x,d in((h[0],1),(h[1],-1)): S([[(x,y,-1.05),(x,y,-1.2)][::d] for y in(h[2],h[3])],wallm,1)
    S([[(h[0],h[3],-1.05),(h[1],h[3],-1.05)],[(h[0],h[3],-1.2),(h[1],h[3],-1.2)]],wallm,1)
    if h[2]>0: S([[(h[0],h[2],-1.2),(h[1],h[2],-1.2)],[(h[0],h[2],-1.05),(h[1],h[2],-1.05)]],m('cement',1,'#cfc8ba',.7),1)
# parapet with a rail, painted band and drain
R.box(L,1.02,.12,par,(0,.51,1.45),.008,weight=1.4); R.box(L,.07,.2,m('cement',1.5,'#d8d2c6',.8),(0,1.055,1.45),.012); R.box(L,.012,.14,m('cement',1,'#a59f94',.9),(0,.004,1.3),.0)
for x in(-5.6,-2.0,2.0,5.6): R.box(.3,H,.22,wallm,(x,H/2,1.5),.008)
# neighbours: gate over a wooden door, louvres, number plates
def neighbour(x,tint):
    R.box(.94,2.1,.045,m('oak',1,tint,.45),(x,1.05,-1.17),.004); gm=m('flat',1,'#6a5444',.4)
    for i in range(9): R.cyl(.008,.008,2.02,gm,(x-.42+i*.105,1.04,-1.07),(0,0,0),6)
    for y in(.06,.5,1.05,1.6,2.05): R.box(.9,.025,.02,gm,(x,y,-1.07),.002)
    R.box(.1,.12,.03,gm,(x+.36,1.05,-1.05),.003)
neighbour(-3.62,'#8a5d3e'); neighbour(3.62,'#b98a66')
for x in(-2.05,2.05):
    for q in(-.6,.6): R.box(.045,1.05,.07,steel,(x+q*.98,1.525,-1.1),.003)
    for y in(1.02,2.03): R.box(1.2,.045,.07,steel,(x,y,-1.1),.003)
    R.box(.04,1.05,.07,steel,(x,1.525,-1.1),.003)
    for k in(-.3,.3):
        for i in range(8): R.box(.54,.1,.006,m('flat',1,'#9fb4b4',.12),(x+k,1.1+i*.123,-1.1),0,(-.7,0,0),name='louvre')
    for i in range(9): R.cyl(.006,.006,1.0,m('flat',1,'#d8d6d0',.4),(x-.52+i*.13,1.52,-1.035),(0,0,0),6)
    R.box(1.24,1.06,.01,m('flat',1,'#3a3e40',.9),(x,1.52,-1.19),0)
# our own door frame, mat, number
for q in(-.49,.49): R.box(.05,2.14,.16,oak,(q,1.07,-1.12),.004)
R.box(1.03,.05,.16,oak,(0,2.13,-1.12),.004); R.box(.75,.016,.45,m('cloth',.1,'#7d5a42',1),(0,.008,-.72),.004); R.box(.24,.12,.012,white,(.72,1.72,-1.04),.003); R.box(.07,.1,.02,white,(.66,1.25,-1.04),.004); R.box(.16,.42,.1,m('flat',1,'#b9bcbb',.45),(-.85,1.65,-1.0),.006)
# electrical riser, pipes, lights
R.box(.7,2.3,.06,m('flat',1,'#d7d3c8',.5),(5.0,1.15,-1.02),.004); R.cyl(.035,.035,H,m('flat',1,'#dedbd2',.5),(-4.75,H/2,-.98),(0,0,0),12)
for x in(-3.6,0,3.6): R.box(.62,.06,.12,m('flat',1,'#fdfdf8',.5,1.5),(x,H-.035,.25),.01)
R.model('plant.floor-02',(-1.12,0,-.78),.4,.62,3000); R.model('plant.floor-tall',(1.3,0,-.74),1.2,.72,4000); R.model('planter.box-low',(2.5,0,-.8),0,.8,1800); R.model('plant.table',(-1.0,1.09,1.45),0,1.1,1500); R.model('plant.table',(1.1,1.09,1.45),1,1.2,1500)
rk_=m('oak',1,'#c99f7a',.6); R.box(.75,.02,.28,rk_,(-2.35,.42,-.88),.003); R.box(.75,.02,.28,rk_,(-2.35,.16,-.88),.003); [R.box(.02,.44,.28,rk_,(-2.35+q,.22,-.88),.003) for q in(-.365,.365)]
for i,c in enumerate(['#8c3b2f','#e8e4da','#2f3b4a','#c9b08a']): 
    for q in(-.035,.035): R.box(.055,.05,.23,m('flat',1,c,.7),(-2.62+i*.18+q,.195+.26*(i%2),-.87),.02)
# the hall behind the door
S([[(x,0.002,z) for x in(-1.4,1.4)] for z in(-1.05,-4)],m('floor',1.2,'#ffffff',.25),1.2); S([[(-1.4,y,-4),(1.4,y,-4)] for y in(0,H)],m('plaster',2.5,'#f4f2ec',.95),1); S([[(-1.4,y,z) for z in(-1.2,-4)] for y in(0,H)],m('plaster',2.5,'#f4f2ec',.95),1); S([[(1.4,y,z) for z in(-4,-1.2)] for y in(0,H)],m('plaster',2.5,'#f4f2ec',.95),1); S([[(x,H,z) for x in(-1.4,1.4)] for z in(-4,-1.2)],m('plaster',2.5,'#f4f2ec',.95),.6)
# a door that opens
R.group='door'; D=m('oak',1.1,'#d9ab84',.4); R.box(.92,2.08,.045,D,(0,1.05,-1.12),.004,weight=1.3); 
for y,h in((1.55,.75),(.6,.75)):
    for a in((.62,.02,.012,0,h/2),(.62,.02,.012,0,-h/2)): R.box(a[0],a[1],a[2],D,(a[3],y+a[4],-1.093),.003)
    for q in(-.31,.31): R.box(.02,h,.012,D,(q,y,-1.093),.003)
R.cyl(.012,.012,.12,steel,(.36,1.02,-1.055),(0,0,math.pi/2),10); R.box(.045,.16,.012,steel,(.4,1.0,-1.09),.003); R.cyl(.006,.006,.02,m('flat',1,'#2a2a2a',.4),(0,1.52,-1.09),(math.pi/2,0,0),8)
R.group=None; R.unwrap(1024); R.win=None
k=m('flat',1,'#888888'); n0=len(R.objs); R.box(L+4,.3,3.4,k,(0,H+.2,.05),0); R.box(L+4,.3,6,k,(0,-.18,-1),0); R.box(.3,H+1,3,k,(-L/2-.2,H/2,0),0); R.box(.3,H+1,3,k,(L/2+.2,H/2,0),0); R.box(3.4,H,.2,k,(-0,H/2,-4.15),0); R.hide+=R.objs[n0:]; del R.objs[n0:]
R.sky('#fff',0,((.45,.55,.72),'#fff0dc',10,.012)); R.area((0,2.4,4.6),(0,-.18,-1),18,3.4,'#dbe7f6',900); R.area((0,-.2,3.6),(0,.6,-1),16,2,'#c9c4a8',90); R.area((0,H-.05,-2.6),(0,-1,0),1.8,1.8,'#fff0d8',55)
R.bake('day',SPP,exposure=1.15,hide=('door',)); 
for o in R.objs:
    pass
R.bake('shut',SPP,exposure=1.15); R.export()
