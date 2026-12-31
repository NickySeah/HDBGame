from rk import *
R=Room('flat'); m=R.m; SPP=40
wall=m('plaster',2.5,'#f1eee7',.95); R.shell(5.8,4.6,2.6,wall,m('floor',1.2,'#ffffff',.22),window=(.3,1.45,2.5,1.4))
oak=m('oak',1.4,'#f6dcc0',.5); white=m('flat',1,'#f1f0ec',.35)
def G(i): R.group=i if isinstance(i,str) else f'i{i}'
R.box(.08,.12,.012,white,(-2.895,1.2,.9),.002,(0,math.pi/2,0)); R.box(.012,.09,.14,white,(2.893,.3,.4),.002); R.box(.45,.3,.1,m('flat',1,'#dcdad4',.5),(2.5,2.25,-2.25),.006)
G(0); R.model('sofa.three-seat',(-1.7,0,-1.52),0,.86,3000,1.1); 
G(1); R.box(2.0,.016,1.45,m('cloth',.1,'#cdbfaa',1),(-.35,.008,-.2),.005,weight=1.3); R.box(1.8,.002,.03,m('cloth',.1,'#8c7a64',1),(-.35,.0175,.4),0); R.box(1.8,.002,.03,m('cloth',.1,'#8c7a64',1),(-.35,.0175,-.8),0)
G(2); R.model('light.pendant-modern',(.3,1.78,.1),0,.86,2200)
G(3); cab=m('flat',1,'#6f8478',.45); R.box(1.7,.84,.58,cab,(2.0,.46,-1.98),.004); R.box(1.74,.03,.62,m('terrazzo',.9,'#ffffff',.2),(2.0,.895,-1.98),.005); R.box(1.7,.06,.5,m('flat',1,'#3a3d3e',.6),(2.0,.05,-2.0),0)
for i in range(3): R.box(.555,.76,.018,cab,(1.435+i*.565,.48,-1.68),.004); R.box(.012,.14,.02,m('flat',1,'#c9a45c',.3,0,1),(1.66+i*.565-.0,.7,-1.665),.003)
R.box(1.15,.56,.32,oak,(2.28,1.86,-2.12),.004); R.box(.57,.54,.015,oak,(1.99,1.86,-1.955),.003); R.box(.57,.54,.015,oak,(2.57,1.86,-1.955),.003)
R.lathe([(.001,0),(.1,0),(.105,.1),(.098,.1),(.001,.02)],m('flat',1,'#a8472f',.3),(1.55,.94,-1.98)); R.lathe([(.001,.1),(.1,.1),(.09,.12),(.02,.135),(.02,.155),(.001,.155)],m('flat',1,'#a8472f',.3),(1.55,.94,-1.98)); R.lathe([(.001,0),(.07,0),(.08,.12),(.05,.18),(.03,.19),(.001,.19)],m('flat',1,'#c9ccce',.25,0,1),(2.2,.91,-2.0))
G(4); R.model('art.frame-landscape',(-1.7,1.32,-2.27),0,1.3,500); R.model('decor.pillows',(-1.62,.38,-1.42),0,.95,1600)
G(5); R.model('plant.floor-tall',(-2.45,0,.1),0,1.05,5000)
G(6); R.model('table.coffee-round',(-.9,0,-.62),0,.62,1800) if False else R.model('plant.floor-02',(-.32,0,-1.95),.5,.85,3500)
G(7); R.model('shelf.display-oak',(2.68,0,-.3),-math.pi/2,1,2400); R.model('decor.vase-ceramic',(2.68,1.556,-.55),0,.7,900); R.model('plant.table',(2.68,1.556,-.05),0,1,1200)
card=m('flat',1,'#b98d5f',.9); tape=m('flat',1,'#d9c49c',.4)
G('boxes'); 
for (w,h,d,x,y,z,r) in((.55,.4,.45,2.2,.2,.55,.1),(.45,.34,.4,2.22,.575,.55,.35),(.5,.36,.42,1.62,.18,.35,-.2),(.6,.3,.4,2.45,.15,1.15,.0)): R.box(w,h,d,card,(x,y,z),.004,(0,r,0)); R.box(w+.002,.003,.05,tape,(x,y+h/2,z),0,(0,r,0)); 
G('noodles'); R.box(.75,.22,.5,card,(0,.11,.55),.004); 
for x in(-.17,.17): R.lathe([(.001,0),(.042,0),(.056,.105),(.058,.107),(.053,.107),(.001,.09)],m('flat',1,'#efe9dc',.6),(x,.222,.55),20); R.lathe([(.047,.035),(.0545,.085)],m('flat',1,'#b8372a',.6),(x,.222,.55),20); R.cyl(.05,.05,.002,m('flat',1,'#c9882f',.3),(x,.317,.55),(0,0,0),20); [R.cyl(.0025,.0035,.2,m('oak',1,'#ffe0c0',.6),(x+.02*q,.39,.55),(.2*q+.5,0,.3),6) for q in(0,1)]
R.group=None; R.unwrap(1024)
allg=['i%d'%i for i in range(8)]+['boxes','noodles']
def hide(n): return tuple(g for i,g in enumerate(allg[:8]) if i>=n)+(('boxes',) if n>=8 else ())
back=lambda c,p:R.area((0,1.9,3.5),(0,-.25,-1),4,1.4,c,p)
for n in(0,3,5,8):
    R.sky('#dce8fa',190,((.45,.62,-.8),'#fff0d8',10,.01)); back('#f3efe8',36); R.bake(f'day{n}',SPP,exposure=1.35,hide=hide(n)+('noodles',))
    R.sky('#33426e',6); back('#ffd9b0',8 if n>2 else 5); R.point((.3,1.86 if n>2 else 2.4,.1),'#ffcf98',46 if n>2 else 34,.1); R.bake(f'night{n}',SPP,exposure=1.45,hide=hide(n))
R.export()
