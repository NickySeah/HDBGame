import numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter as gf
rs=np.random.RandomState(2); N=512; O='/home/user/HDBGame/public/3d/'
def fb(beta,seed,lo=0):
    r=np.random.RandomState(seed); f=np.fft.fftfreq(N)*N; k=np.sqrt(f[:,None]**2+f[None]**2); k[0,0]=1; s=np.fft.fft2(r.randn(N,N))*k**(-beta); s[k<lo]=0; x=np.real(np.fft.ifft2(s)); x-=x.mean(); return x/x.std()
def save(n,rgb,h=None,st=2,rough=None):
    Image.fromarray((np.clip(rgb,0,1)*255).astype('uint8')).save(O+n+'.webp',quality=72,method=6)
    if h is not None:
        dx=(np.roll(h,-1,1)-np.roll(h,1,1))*st; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*st; v=np.dstack([-dx,dy,np.ones_like(h)]); v/=np.linalg.norm(v,axis=2,keepdims=True); Image.fromarray(((v*.5+.5)*255).astype('uint8')).save(O+n+'_n.webp',quality=75,method=6)
def joints(k,w):
    x=np.arange(N)%(N//k); d=np.minimum(x,N//k-x); j=np.clip(1-d/w,0,1); return np.maximum(j[:,None]*np.ones(N),(j[None]*np.ones((N,1))))
def cell(k,seed,amp): r=np.random.RandomState(seed).randn(k,k)*amp; return np.kron(r,np.ones((N//k,N//k)))
c=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
# paving slabs, 4 x 4 of them
j=joints(4,2.6); g=fb(.35,1,20)*.028+fb(1.3,2)*.035+cell(4,3,.03); stain=np.clip(fb(1.5,9),0,3)*.02
save('paving',(c('#b9b2a4')*(1+g-stain)[...,None])*(1-.45*j)[...,None],-j*1.2+fb(.4,5,20)*.12,1.6)
# asphalt
g=fb(.05,4)*.11+fb(1.2,5)*.06; save('asphalt',c('#5d5e60')*(1+g)[...,None],fb(.15,4)*.3,1.2)
# large pale floor tiles, 2 x 2 of 60 cm
j=joints(2,1.6); vein=np.exp(-np.abs(fb(1.5,12))*9)*.05; g=fb(1.5,7)*.02+cell(2,8,.008)-vein
save('floor',(c('#e4dfd5')*(1+g)[...,None])*(1-.3*j)[...,None],-j*1.0,1.2)
# speckled mosaic tiles like an old coffee shop, 8 x 8
j=joints(8,1.4); ch=np.where((np.add.outer(np.arange(N)//64,np.arange(N)//64)%2)[...,None]==0,c('#d8cdb6'),c('#a9604a')); save('mosaic',ch*(1+fb(.3,14,15)*.05+cell(8,15,.03))[...,None]*(1-.35*j)[...,None],-j*1.0,1.2)
# terrazzo
base=np.ones((N,N,3))*c('#cfcac0'); yy,xx=np.mgrid[:N,:N]
for i in range(1500):
    x,y=rs.randint(0,N,2); r=rs.uniform(1.2,5.5); a=rs.uniform(0,3.14); q=rs.uniform(.5,1); dx=(xx-x+N//2)%N-N//2; dy=(yy-y+N//2)%N-N//2; m=((dx*np.cos(a)+dy*np.sin(a))**2/r**2+(dy*np.cos(a)-dx*np.sin(a))**2/(r*q)**2)<1; base[m]=c(['#8d8a84','#efebe2','#a78f77','#6f6b66','#d9b79a','#b9b3a7'][rs.randint(6)])
save('terrazzo',base*(1+fb(1.2,21)*.015)[...,None])
# painted plaster, near white so that it can be tinted
save('plaster',np.ones(3)*(.93+fb(1.4,31)*.012+fb(.4,32,30)*.007)[...,None],fb(.55,33,12)*.16,.8)
# woven cloth, near white
w=np.sin(np.arange(N)*2*np.pi*64/N); cl=.86+.05*np.outer(w,np.ones(N))*0+ .06*(np.sign(np.outer(w,w)))*np.abs(np.outer(w,w))**.5+fb(.9,41)*.02; save('cloth',np.ones(3)*cl[...,None],np.outer(w,w)*.5,.5)
# soil
g=fb(1.0,51)*.12+fb(.3,52,20)*.08; save('soil',c('#b07b52')*(1+g)[...,None],fb(1.,51)*1.2,1.2)
