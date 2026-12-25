# خامة الخشب المرسومة (مش صورة): ألياف وحلقات ومسام، وبتتكرر من غير لزقة باينة
import numpy as np,cairocffi as C,sys
from PIL import Image
W,H=1040,1280;S=2;r=np.random.default_rng(11);T=2*np.pi
def U(x,y): # حقل الألياف: بيلف على نفسه أفقي ورأسي
    X=x/W;Y=y/H;u=5*X
    for kx,ky,a,p in((1,0,.55,.4),(2,0,.22,2.1),(3,0,.10,4.0),(1,1,.075,1.0),(2,-1,.05,5.2),(1,-2,.022,.7)):u=u+a*np.cos(T*(kx*X+ky*Y)+p)
    return u
def hx(h):return np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
y,x=np.mgrid[0:H*S,0:W*S]/S;u=U(x,y);f=u%1
sm=lambda a,b,t:np.clip((t-a)/(b-a),0,1)**2*(3-2*np.clip((t-a)/(b-a),0,1))
base,dk,lt=hx('#4b251b'),hx('#371810'),hx('#5a2f23')
ring=sm(.25,.93,f)*(1-sm(.93,.985,f))          # الحلقة تغمق بالراحة وتقف فجأة
pl=.5+.5*np.sin(T*(u/5*3)+1.3)                  # ألواح أفتح وأغمق
c=base+(lt-base)*(.55*pl*(1-ring))[...,None]+(dk-base)*(.5*ring)[...,None]
for n,w,k in((4,.07,.22),(11,.10,.16),(23,.2,.09)):         # خطوط رفيعة جوّه الحلقة
    q=np.abs((u*n)%1-.5)*2;c+=(dk-c)*(k*(1-sm(0,w*2,q)))[...,None]
im=Image.fromarray(np.clip(c,0,255).astype('uint8')).resize((W,H),Image.LANCZOS)
a=np.dstack([np.asarray(im)[...,::-1],np.full((H,W),255,'uint8')]).copy();sf=C.ImageSurface.create_for_data(a,C.FORMAT_ARGB32,W,H);g=C.Context(sf)
def pore(x0,y0,L,w,col,al): # شرطة مسحوبة ماشية مع الألياف
    P=[(x0,y0)];n=14
    for i in range(n):
        X,Y=P[-1];e=1.;ux=(U(X+e,Y)-U(X-e,Y))/2;uy=(U(X,Y+e)-U(X,Y-e))/2;s=L/n;P.append((X-np.clip(uy/max(ux,2e-3),-.45,.45)*s,Y+s))
    t=np.linspace(0,1,n+1);wd=w*np.sin(np.pi*t**.7)
    for ox in(-W,0,W):
        for oy in(-H,0):
            g.move_to(P[0][0]+ox,P[0][1]+oy)
            for (X,Y),d in zip(P,wd):g.line_to(X+d+ox,Y+oy)
            for (X,Y),d in zip(P[::-1],wd[::-1]):g.line_to(X-d+ox,Y+oy)
            g.close_path()
    g.set_source_rgba(*(hx(col)/255),al);g.fill()
n=0
while n<620:
    X,Y=r.uniform(0,W),r.uniform(0,H);k=U(X,Y)%1
    if r.random()>.3+.7*k:continue            # المسام بتتجمع في الجزء الغامق
    pore(X,Y,*(lambda q:(60+200*q,1.1+2.3*q*r.uniform(.6,1.1)))(r.random()**1.7),'#230d07',r.uniform(.5,.9));n+=1
for _ in range(90):pore(r.uniform(0,W),r.uniform(0,H),r.uniform(40,170),r.uniform(.6,1.4),'#7d4a37',r.uniform(.2,.4))
sf.flush();o=Image.fromarray(a[...,2::-1].copy());o.save(sys.argv[1],quality=74,method=6);print(o.size)
