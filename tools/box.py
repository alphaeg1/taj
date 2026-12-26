"""علبة المجوهرات اللي بتتفتح في الدخلة، وكلمة تاج اللي بتطلع منها، واسم تاج للأختام. python3 tools/box.py /tmp/taj-mask.png"""
import numpy as np,cv2,subprocess,os,sys
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H);import jewel as J
W,HH,F,C=380,448,60,10
def run(w,h,a,b,q,*x):return np.frombuffer(subprocess.run(['/tmp/box',*map(str,(w,h,a,b,F,q)),*x],capture_output=True,check=True).stdout,np.float32).reshape(-1,h,w,4)
def tone(d):
    c=d[...,:3]/np.maximum(d[...,3:],1e-3)*.62;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return np.dstack([np.clip(c,0,1)[...,::-1]**(1/1.75),np.clip(d[...,3],0,1)])
def sdf(mask):
    t=cv2.imread(mask,0);y,x=np.where(t>60);t=t[y.min():y.max()+1,x.min():x.max()+1];h,w=t.shape;S=int(max(h,w)*1.14);M=np.zeros((S,S),np.uint8);M[(S-h)//2:(S-h)//2+h,(S-w)//2:(S-w)//2+w]=t
    M=cv2.resize(M,(1024,1024),interpolation=cv2.INTER_CUBIC)>127;D=lambda m:cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5);d=(D(~M)-D(M))*(S/1024)/h;d=cv2.resize(cv2.GaussianBlur(d.astype(np.float32),(0,0),2.2),(512,512),interpolation=cv2.INTER_AREA)
    open('/tmp/word.sdf','wb').write(np.float32(h/S).tobytes()+d.tobytes())
def main():
    sdf(sys.argv[1]);subprocess.run(['gcc','-O3','-march=native','-ffast-math','-fopenmp','-w','-o','/tmp/box',H+'/box.c','-lm'],check=True)
    if len(sys.argv)>2:
        cv2.imwrite('/tmp/pv.png',np.hstack([(lambda q:(q[...,:3]*q[...,3:]+np.array([.03,.04,.07])*(1-q[...,3:]))*255)(tone(run(W,HH,int(f),int(f)+1,2)[0])) for f in sys.argv[2:]]).astype(np.uint8));return
    o=np.zeros((HH*(F//C),W*C,4),np.uint8);d=run(W,HH,0,F,3)
    for i in range(F):y,x=divmod(i,C);o[y*HH:y*HH+HH,x*W:x*W+W]=(tone(d[i])*255+.5).astype(np.uint8)
    f=J.OUT+'/box.webp';cv2.imwrite(f,o,[cv2.IMWRITE_WEBP_QUALITY,56]);print(o.shape,os.path.getsize(f)//1024,'KB')
    # الكلمة لوحدها بنفس مكانها في آخر صورة، عشان تطير للبوابة
    f=J.OUT+'/taj-word.webp';cv2.imwrite(f,(tone(run(W*2,HH*2,F-1,F,3,'word')[0])*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80]);print(os.path.getsize(f)//1024,'KB')
def name(mask):
    k,ss=2.4,2;t=cv2.imread(mask,0);yy,xx=np.where(t>60);t=t[yy.min():yy.max()+1,xx.min():xx.max()+1];h=130;w=h*t.shape[1]/t.shape[0];Cv=J.Cv(w+20,h+20,k*ss)
    t=cv2.resize(t,(int(w*k*ss),int(h*k*ss)),interpolation=cv2.INTER_AREA);M=np.zeros((Cv.H,Cv.W),np.uint8);o=int(10*k*ss);M[o:o+t.shape[0],o:o+t.shape[1]]=t;M=M>127
    z=cv2.distanceTransform(M.astype(np.uint8),cv2.DIST_L2,5)/(k*ss);q=np.clip(z/5.4,0,1);z=cv2.GaussianBlur((np.sqrt(1-(1-q)**2)*5.4).astype(np.float32),(0,0),2);gy,gx=np.gradient(z,1/(k*ss));nz=1/np.sqrt(1+gx*gx+gy*gy)
    Cv.put(M,J.gold(-gx*nz,-gy*nz,nz)**.7);J.save(Cv,'taj-gold.webp',ss,3)
if __name__=='__main__':main();name(sys.argv[1])
