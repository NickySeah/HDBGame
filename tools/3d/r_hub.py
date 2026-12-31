from rk import *
R=Room('hub'); m=R.m; SPP=40
R.shell(7.4,5,3.0,m('plaster',3,'#e9ebea',.95),m('terrazzo',1.1,'#ffffff',.22),skirt=False)
oak=m('oak',1.6,'#f6dcc0',.5); white=m('flat',1,'#f3f2ee',.4); grey=m('flat',1,'#7b8084',.5); red=m('flat',1,'#b23a2e',.5)
for i in range(46): R.box(.05,2.35,.035,oak,(-3.6+.05+i*.16,1.175,-2.47),.003,weight=.8)
R.box(7.4,.62,.06,m('flat',1,'#2f3f4d',.6),(0,2.68,-2.46),.004)
# counter for two
R.box(2.8,.04,.86,white,(0,.735,.45),.012,weight=1.4); R.box(2.7,.68,.05,oak,(0,.36,.78),.006); 
for x in(-1.36,1.36): R.box(.05,.72,.8,oak,(x,.36,.45),.006)
for x in(-.42,.42): R.model('chair.arm-modern',(x,0,-.52),0,.86,2800)
R.box(1.62,.95,.05,m('flat',1,'#191b1e',.25),(-1.75,1.62,-2.4),.01)
R.model('plant.floor-tall',(-3.15,0,-1.8),0,1.15,4500); R.model('plant.floor-02',(3.2,0,-1.85),0,1.15,4500)
for i in range(3): R.model('chair.shell-stacking',(1.45+i*.62,0,-1.95),0,.86,1800)
# brochures, pen, tablet, card reader
R.box(.21,.004,.297,m('flat',1,'#f6f4ee',.8),(.25,.757,.42),.0,(0,.06,0)); R.box(.2,.002,.05,red,(.25,.761,.31),0,(0,.06,0)); R.cyl(.005,.005,.14,m('flat',1,'#22406e',.3),(.45,.762,.42),(math.pi/2,.5,0),8)
R.box(.24,.01,.17,m('flat',1,'#22262b',.2),(-.5,.76,.35),.004,(0,.15,0)); R.box(.22,.002,.15,m('flat',1,'#cfe0ee',.2,.8),(-.5,.7665,.35),0,(0,.15,0))
for i in range(4): R.box(.22,.32,.02,[red,m('flat',1,'#3c6d86',.5),m('flat',1,'#d6a644',.5),m('flat',1,'#5b7f58',.5)][i],(1.02+.0*i,.79+.0,.6-.03*i),.002,(-.25,0,0))
R.box(.92,1.25,.03,white,(.45,1.5,-2.43),.006)
glow=m('flat',1,'#ffffff',.6,6)
for z in(-1.3,.3,1.9): R.box(5.6,.03,.09,glow,(0,2.985,z),.004)
R.unwrap(1024)
R.sky('#fff',0); R.area((0,2.0,4.0),(0,-.25,-1),6.5,2.2,'#eaf1f8',130)
for z in(-1.3,.3,1.9): R.area((0,2.96,z),(0,-1,0),5.6,.09,'#fff4e6',34)
R.bake('day',SPP,exposure=1.35); R.export()
