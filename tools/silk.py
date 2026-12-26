"""خلفيات الموقع: حرير كريمي وحرير أسود ورق دهب، وضوء شباك على حيطة. كله محسوب، مفيش صور حد. python3 tools/silk.py"""
import numpy as np,cv2,os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','docs','icons')
W,H=1500,1700
rs=np.random.default_rng(11)
def nz(c,r,w=W,h=H,s=None):
    g=(s or rs).standard_normal((r+3,c+3)).astype(np.float32);b=cv2.resize(g,(w*(c+3)//c,h*(r+3)//r),interpolation=cv2.INTER_CUBIC);return b[:h,:w]
def fbm(c,r,o,g=.5):
    a=0;k=1
    for i in range(o):a=a+nz(c*2**i,r*2**i)*k;k*=g
    return a
y,x=np.mgrid[0:H,0:W].astype(np.float32);u=x/W;v=y/W
# طيّات القماش: موجات عريضة ملفوفة على بعض
q1=nz(2,2);q2=nz(3,3);q3=nz(3,2)
a=.62;p=u*np.cos(a)+v*np.sin(a);t=-u*np.sin(a)+v*np.cos(a)
w1=t+.13*q1+.05*q2+.10*np.sin(p*3.1+q3*.5)
def fold(z,s):z=z-np.floor(z);return np.where(z<s,.5-.5*np.cos(np.pi*z/s),.5+.5*np.cos(np.pi*(z-s)/(1-s)))
ht=.105*fold(w1*3.1+.15*q3,.68)+.040*fold(w1*7.3+.6*p+.35*q2,.6)*(.6+.4*np.tanh(q1))+.016*fold(w1*13+1.7*p+.5*q3,.55)*np.clip(.5+.6*q2,0,1)
ht=cv2.GaussianBlur(ht,(0,0),7);gy,gx=np.gradient(ht*W);k=1.15;n=1/np.sqrt(1+k*k*(gx*gx+gy*gy));nx,ny=-gx*k*n,-gy*k*n
L=np.array([-.45,-.62,.64]);L/=np.linalg.norm(L);dif=np.clip(nx*L[0]+ny*L[1]+n*L[2],0,1);hf=L+np.array([0,0,1]);hf/=np.linalg.norm(hf);sp=np.clip(nx*hf[0]+ny*hf[1]+n*hf[2],0,1)
sheen=sp**26*.55+sp**7*.25;ao=np.clip(.55+(ht-cv2.GaussianBlur(ht,(0,0),60))*9,0,1)
lum=np.clip(.10+.62*dif+.16*ao+.40*sheen,0,1.25)
# ورق الدهب: شريطين ممزوعين ماشيين مع الطيّة
edge=fbm(7,8,6,.62)*.020+fbm(40,44,3,.6)*.006
c1=t-(-.02+.42*p-.9*(p-.35)**2+.05*np.sin(p*6));wd1=.105*np.clip(1.15-np.abs(p-.28)/.62,0,1)
d1=np.abs(t-(.335+.16*np.sin(p*2.4+.4)))-(.088*np.clip((.92-p)/.35,0,1)*np.clip(p/.1+.6,0,1))+edge
d2=np.abs(t-(-.60+.10*np.sin(p*3.4)))-(.080*np.clip((1.05-p)/.3,0,1)*np.clip((p-.12)/.2,0,1))+edge*1.1
m=np.clip(-np.minimum(d1,d2)*W/2.2,0,1);m=cv2.GaussianBlur(m.astype(np.float32),(0,0),.7)
cr=fbm(16,18,5,.58);cr2=nz(60,18);r=ht*W+cr*1.7+cr2*.22+9*nz(7,8);r=cv2.GaussianBlur(r.astype(np.float32),(0,0),1.6);gy,gx=np.gradient(r);n2=1/np.sqrt(1+1.7*(gx*gx+gy*gy));gx2,gy2=-gx*1.3*n2,-gy*1.3*n2
g=-(gy2*.8+gx2*.5);val=np.clip(.50+.42*g+.30*np.exp(-((g-.5)/.2)**2)-.22*np.exp(-((g+.35)/.2)**2),0,1)
RP=[0,.25,.5,.72,.88,1];RG=np.array([[.22,.13,.04],[.47,.31,.11],[.73,.54,.24],[.89,.73,.42],[.97,.88,.66],[1,.98,.91]]);gold=np.stack([np.interp(val,RP,RG[:,i]) for i in range(3)],-1)
sh=cv2.warpAffine(cv2.GaussianBlur(m,(0,0),14),np.float32([[1,0,8],[0,1,12]]),(W,H))
def mix(P,C,z):return np.stack([np.interp(z,P,np.array(C)[:,i]) for i in range(3)],-1)
def out(n,c,q,s=1):
    c=c[14:-14,14:-14] if n[0]=='s' else c;c=(np.clip(c,0,1)*255+rs.random(c.shape)*.9).astype(np.uint8)[...,::-1];
    if s!=1:c=cv2.resize(c,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)
    f=OUT+'/'+n;cv2.imwrite(f,c,[cv2.IMWRITE_WEBP_QUALITY,q]);print(n,c.shape,os.path.getsize(f)//1024,'KB')
if __name__=='__main__':
    cream=mix([0,.3,.55,.8,1.05],[(.56,.48,.39),(.76,.69,.60),(.90,.86,.79),(.97,.95,.91),(1,.995,.98)],lum);cream*=(1-.34*sh*(1-m))[...,None]
    out('silk-l.webp',cream*(1-m[...,None])+gold*m[...,None],80,.8)
    l2=np.clip(.02+.20*dif**1.6+.75*sheen+.05*ao,0,1);blk=mix([0,.12,.35,.7,1],[(.022,.022,.024),(.055,.054,.055),(.13,.122,.113),(.33,.30,.262),(.6,.54,.46)],l2);blk*=(1-.5*sh*(1-m))[...,None]
    out('silk-d.webp',blk*(1-m[...,None])+(gold*.92)**1.18*m[...,None],80,.8)
    # ضوء شباك مايل على حيطة
    w,h=1200,900;yy,xx=np.mgrid[0:h,0:w].astype(np.float32);b=xx+yy*.62;pat=((b%430)<330)&(((yy-xx*.12)%360)<290);pat=cv2.GaussianBlur(pat.astype(np.float32),(0,0),16);fall=cv2.GaussianBlur(((b>380)&(b<1260)).astype(np.float32),(0,0),70);z=np.clip(pat*fall,0,1);pl=nz(90,70,w,h)*.006+nz(9,7,w,h)*.012
    out('light-l.webp',np.array([.80,.745,.665])*(1-z[...,None])+np.array([.965,.94,.895])*z[...,None]+pl[...,None],78)
    out('light-d.webp',np.array([.055,.055,.057])*(1-z[...,None])+np.array([.20,.175,.142])*z[...,None]+pl[...,None]*.6,78)
