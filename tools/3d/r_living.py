from rk import *
R=Room('living'); m=R.m; SPP=44
wall=m('plaster',2.5,'#ebe6dc',.95); R.shell(5.6,4.2,2.6,wall,m('floor',1.2,'#ffffff',.22),window=(1.2,1.5,2.0,1.25),grille=True,curtain=(m('cloth',.3,'#d8cdb9',.95),True))
R.lampglow=2
oak=m('oak',1.4,'#f3d8bb',.5)
R.box(1.7,.04,.8,oak,(0,.73,.25),.008,weight=1.3)
for x in(-.76,.76):
    for z in(-.07,.57): R.box(.055,.71,.055,oak,(x,.355,z),.006)
R.box(1.5,.07,.02,oak,(0,.67,-.07),.003); R.box(1.5,.07,.02,oak,(0,.67,.57),.003)
for x in(-.38,.38): R.model('chair.dining',(x,0,-.42),math.pi if False else 0,1,2500)
# laptop, with its back to the camera
al=m('flat',1,'#b9bcc0',.35); R.box(.33,.014,.23,al,(0,.759,.14),.005); R.box(.33,.215,.008,al,(0,.868,.285),.005,(.28,0,0)); R.box(.31,.19,.002,m('flat',1,'#dfe9f7',.6,2.2),(0,.868,.2795),0,(.28,0,0))
R.lathe([(.001,0),(.036,0),(.04,.09),(.036,.09),(.034,.01)],m('flat',1,'#c4553a',.35),(.52,.752,.3)); R.box(.21,.003,.297,m('flat',1,'#f4f2ec',.9),(-.56,.753,.24),0,(0,.25,0)); R.box(.21,.003,.297,m('flat',1,'#f4f2ec',.9),(-.5,.757,.28),0,(0,-.12,0))
R.model('sofa.two-seat',(-1.72,0,-1.55),0,1,2600,1.1); R.model('decor.pillows',(-1.72,.42,-1.5),0,.9,1600); R.model('art.frame-landscape',(-1.72,1.35,-2.07),0,1.15,500); R.model('plant.floor-tall',(-.45,0,-1.72),.6,.95,5000)
R.model('shelf.display-oak',(2.27,0,-.95),-math.pi/2,1,2400); R.model('table.coffee-round',(-1.75,0,-.62),0,.62,1500)
R.aircon((-1.72,2.3,-1.98)); R.fan((0,2.13,.25))
R.box(.08,.12,.012,m('flat',1,'#f4f3ef',.4),(-2.795,1.2,.9),.002,(0,math.pi/2,0))
R.unwrap(1024)
def lamp(p): R.point((0,1.9,.25),'#ffd6a3',p,.12)
back=lambda c,p:R.area((0,1.9,3.3),(0,-.25,-1),4,1.4,c,p)
R.sky('#dce8fa',150,((.5,.62,-.75),'#fff0d8',10,.01)); back('#f3efe8',30); R.bake('day',SPP,exposure=1.5)
R.sky('#c9d3dd',70); back('#dfe2e4',14); lamp(8); R.bake('rain',SPP,exposure=1.5)
R.sky('#f0b08c',60,((.75,.24,-.7),'#ff9a5c',11,.012)); back('#ffd9bd',12); lamp(18); R.bake('dusk',SPP,exposure=1.5)
R.sky('#3a4a7a',6); back('#ffdfb8',7); lamp(48); R.bake('night',SPP,exposure=1.5)
R.export()
