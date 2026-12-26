"""إطار المجوهرات: دهب مصقول وأحجار بيضا، بيترسم بالحساب (مفيش صورة حد). python3 tools/jewel.py"""
import numpy as np, cv2, os
OUT=os.path.join(os.path.dirname(__file__),'..','docs','icons')
RG=np.array([[.13,.07,.02],[.36,.21,.06],[.66,.44,.16],[.86,.66,.32],[.97,.86,.58],[1,.98,.90]]);RP=[0,.2,.45,.66,.85,1]
def ramp(v):return np.stack([np.interp(v,RP,RG[:,i]) for i in range(3)],-1)
def gold(nx,ny,nz):
    ry=2*nz*ny;rx=2*nz*nx;l=-ry*.8-rx*.35
    v=.40+.26*l+.34*np.exp(-((l-.62)/.2)**2)-.26*np.exp(-((l+.12)/.16)**2)+.22*np.exp(-((l+.72)/.14)**2)
    return ramp(np.clip(v,0,1))
def h(a,b):return np.modf(np.abs(np.sin(a*12.9898+b*78.233)*43758.5453))[0]
class Cv:
    def __init__(s,w,ht,k):
        s.k=k;s.W,s.H=int(w*k),int(ht*k);y,x=np.mgrid[0:s.H,0:s.W].astype(np.float32);s.x=(x+.5)/k;s.y=(y+.5)/k;s.c=np.zeros((s.H,s.W,3),np.float32);s.a=np.zeros((s.H,s.W),bool)
    def put(s,m,c):s.c[m]=c[m] if c.ndim==3 else c;s.a|=m
def tube(C,u,w,ex,ey,m=True):
    q=np.clip(u/w,-1,1);C.put((np.abs(u)<w)&m,gold(ex*q,ey*q,np.sqrt(1-q*q*.98)))
def ball(C,dx,dy,r,ux,uy,tx,ty,m=True):
    q=(dx*dx+dy*dy)/r/r;a,b=dx/r,dy/r;C.put((q<1)&m,gold(a*tx+b*ux,a*ty+b*uy,np.sqrt(np.clip(1-q,0.02,1))))
def tone(v):
    v=np.clip(v,0,1)[...,None];return np.clip(np.array([.33,.38,.46])*(1-v)+np.array([1,1,1])*v+np.array([.0,.0,.02]),0,1)
def rnd(C,dx,dy,r,sid,ux,uy,tx,ty,m=True):
    """حجر مدور قطع برلنت"""
    q=np.hypot(dx,dy)/r;a=np.arctan2(dy,dx)+.2;e=a/(np.pi/4);i=np.floor(e);f=np.abs(e-i-.5)*2;t=.56*(.93+.07*f)
    tab=q<t;star=(q<t+.17*(1-f));kite=(q<.98-.42*f)
    fid=np.where(tab,10+np.floor(a/(np.pi/8))+40*(q<t*.5),np.where(star,100+i,np.where(kite,200+np.floor(e+.5),300+np.floor(e*2))))
    fa=np.where(star|~kite,(i+.5),np.floor(e+.5))*np.pi/4-.2;sx=np.cos(fa)*tx+np.sin(fa)*ux;sy=np.cos(fa)*ty+np.sin(fa)*uy
    li=-(sx*.45+sy*.85);hh=h(fid,sid)
    v=np.where(tab,.35+.75*(hh>.42)*(.7+.3*hh),.56+.34*li+.42*(hh-.5));C.put((q<1)&m,tone(v));C.put((q>=1)&(q<1.13)&m,gold(dx/r*tx+dy/r*ux,dx/r*ty+dy/r*uy,np.full_like(q,.6)))
def bag(C,dx,dy,a,b,sid,ux,uy,tx,ty,m=True,cut=0):
    """حجر مستطيل قطع سلم. cut للأركان المشطوفة"""
    ax,ay=np.abs(dx),np.abs(dy);d=np.minimum(a-ax,b-ay);dc=(a+b-cut-ax-ay)/1.4142 if cut else d+9;d2=np.minimum(d,dc);st=np.clip(np.floor(d2/(min(a,b)*.23)),0,3)
    side=np.where(dc<d,4+(dx>0)*2+(dy>0),np.where(a-ax<b-ay,(dx>0)*1,2+(dy>0)*1));sx=np.where(side<2,np.sign(dx),np.where(side<4,0,np.sign(dx)*.7));sy=np.where(side<2,0,np.where(side<4,np.sign(dy),np.sign(dy)*.7))
    X=sx*tx+sy*ux;Y=sx*ty+sy*uy;li=-(X*.45+Y*.85)*np.where(st%2==0,1,-.8);v=.56+.42*li+.22*(h(side+st*9,sid)-.5);top=st>=3
    g=(dx/a*.8+dy/b*.6);v=np.where(top,np.where(np.abs(g-.15)<.32,1,.62+.2*(g>0)),v)
    C.put((d2>0)&m,tone(v));C.put((d2<=0)&(d2>-.14*min(a,b)-.25)&m,gold(X,Y,np.full_like(v,.6)))
def band(C,s,u,ex,ey,L,hw):
    """شريط مرصّع: s على الطول، u للخارج"""
    tx,ty=-ey,ex;m=(s>=0)&(s<=L);C.put((np.abs(u)<hw*.9)&m,np.array([.20,.12,.04]))
    R=hw*.52;n=max(1,round(L/(R*5.05)));P=L/n;i=np.floor(s/P);p=(s-i*P)-P/2
    b=(P/2-R*1.13)*.86;q=np.where(p>0,p-P/2,p+P/2);j=np.where(p>0,i+1,i)
    bag(C,q,u,b,R*.8,j+.3,ex,ey,tx,ty,m);rnd(C,p,u,R*1.02,i+.7,ex,ey,tx,ty,m)
    for z in(-1,1):
        for w in(-1,1):ball(C,p-z*R*.92,u-w*R*.78,hw*.13,ex,ey,tx,ty,m)
    tube(C,u-hw*.80,hw*.17,ex,ey,m);tube(C,u+hw*.80,hw*.15,ex,ey,m)
    g=hw*.24;k=max(1,round(L/g));g=L/k;ball(C,(s%g)-g/2,u-hw*1.0,g*.56,ex,ey,tx,ty,m)
def head(C,cx,cy,z):
    """الحجر الكبير فوق القوس، وحواليه هالة"""
    X,Y=C.x-cx,C.y-cy;o=np.zeros_like(X);e=o+1
    A=lambda dx,dy:(dx,dy)
    r=np.hypot(X/10.6,Y/12.6)*z**-1;a=np.arctan2(Y/12.6,X/10.6);n=18;i=np.floor(a/(2*np.pi/n)+.5);ca,sa=np.cos(i*2*np.pi/n),np.sin(i*2*np.pi/n)
    C.put(r<1.24,np.array([.24,.14,.05]));rnd(C,X-ca*11.0*z,Y-sa*13.0*z,1.75*z,i,o,e,e,o)
    bag(C,X,Y,7.4*z,9.4*z,.21,o,e,e,o,True,5.2*z)
    for sx in(-1,1):
        for sy in(-1,1):ball(C,X-sx*5.9*z,Y-sy*7.9*z,1.25*z,o,e,e,o)
def save(C,name,ss,blur,q=88):
    a=C.a.astype(np.float32);w,ht=C.W//ss,C.H//ss
    c=cv2.resize(C.c*a[...,None],(w,ht),interpolation=cv2.INTER_AREA);A=cv2.resize(a,(w,ht),interpolation=cv2.INTER_AREA)
    sh=cv2.warpAffine(cv2.GaussianBlur(A,(0,0),blur),np.float32([[1,0,0],[0,1,blur*.9]]),(w,ht))*.62
    oa=A+sh*(1-A);c=c/np.maximum(oa,1e-4)[...,None];im=np.dstack([c[...,::-1],oa]);im=(np.clip(im,0,1)*255+.5).astype(np.uint8)
    f=os.path.join(OUT,name);cv2.imwrite(f,im,[cv2.IMWRITE_WEBP_QUALITY,q]);print(name,w,ht,os.path.getsize(f)//1024,'KB')
def arch(name,W,H,hw,ml,mt,mb,k,z,ss=2):
    """W×H مقاس الفتحة، والإطار بيركب على حرفها"""
    C=Cv(W+2*ml,H+mt+mb,k*ss);R=W/2+hw*.45;cx,cy=ml+W/2,mt+W/2;X,Y=C.x-cx,C.y-cy;r=np.hypot(X,Y);up=Y<0;leg=H-W/2+hw*.4
    u=np.where(up,r-R,np.abs(X)-R);ex=np.where(up,X/np.maximum(r,1e-3),np.sign(X));ey=np.where(up,Y/np.maximum(r,1e-3),0)
    th=np.arctan2(np.abs(X),-Y);s=np.where(up,th*R,R*np.pi/2+Y);sg=np.where(X<0,-1,1)
    # نص الشمال مراية لليمين: نفس الأحجار، والإضاءة صح
    band(C,s,u,ex,ey,R*np.pi/2+leg,hw)
    yb=mt+H+hw*.35;m=np.abs(X)<R+hw*1.35;o=np.zeros_like(X)
    tube(C,C.y-yb,hw*.42,o,o+1,m);tube(C,C.y-yb-hw*.62,hw*.24,o,o+1,np.abs(X)<R+hw*1.6)
    head(C,cx,mt-hw*.45-1*z,z);save(C,name,ss,hw*k*.28)
def ring(name,r0,hw,k,ss=2):
    S=2*(r0+hw*2);C=Cv(S,S,k*ss);X,Y=C.x-S/2,C.y-S/2;r=np.hypot(X,Y);band(C,(np.arctan2(X,-Y)%(2*np.pi))*r0,r-r0,X/r,Y/r,2*np.pi*r0,hw);save(C,name,ss,hw*k*.28);print('size',S)
if __name__=='__main__':arch('jewel-arch.webp',300,430,15,34,46,18,2.6,1.35)
