"""صور الألماظة اللي بتلف في الدخلة وبين الأقسام، واسم تاج دهب بارز. python3 tools/diamond.py /tmp/taj-mask.png"""
import numpy as np,cv2,subprocess,os,sys
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H);import jewel as J
S,F,C=340,36,6
def main():
    subprocess.run(['gcc','-O3','-march=native','-ffast-math','-fopenmp','-w','-o','/tmp/diamond',H+'/diamond.c','-lm'],check=True)
    d=np.frombuffer(subprocess.run(['/tmp/diamond',str(S),str(F),'3'],capture_output=True,check=True).stdout,np.float32).reshape(F,S,S,4)
    out=np.zeros((S*(F//C),S*C,4),np.uint8)
    for i in range(F):
        c=d[i,...,:3].copy();a=np.clip(d[i,...,3],0,1);b=cv2.GaussianBlur(np.maximum(c-2.2,0),(0,0),2.2)*.22+cv2.GaussianBlur(np.maximum(c-3,0),(0,0),9)*.16
        l=c.mean(-1,keepdims=True);c=l+(c-l)*.5;c=c+b;c=c/(1+c*.42)*1.36;c=np.clip(c,0,1)**(1/1.9)
        a2=np.clip(np.maximum(a,b.max(-1)*1.4),0,1);im=np.dstack([np.clip(c,0,1)[...,::-1],a2]);y,x=divmod(i,C);out[y*S:y*S+S,x*S:x*S+S]=(im*255+.5).astype(np.uint8)
    f=J.OUT+'/diamond.webp';cv2.imwrite(f,out,[cv2.IMWRITE_WEBP_QUALITY,48]);print(out.shape,os.path.getsize(f)//1024,'KB')
def name(mask):
    k,ss=2.4,2;t=cv2.imread(mask,0);yy,xx=np.where(t>60);t=t[yy.min():yy.max()+1,xx.min():xx.max()+1];h=130;w=h*t.shape[1]/t.shape[0];Cv=J.Cv(w+20,h+20,k*ss)
    t=cv2.resize(t,(int(w*k*ss),int(h*k*ss)),interpolation=cv2.INTER_AREA);M=np.zeros((Cv.H,Cv.W),np.uint8);o=int(10*k*ss);M[o:o+t.shape[0],o:o+t.shape[1]]=t;M=M>127
    z=cv2.distanceTransform(M.astype(np.uint8),cv2.DIST_L2,5)/(k*ss);q=np.clip(z/5.4,0,1);z=cv2.GaussianBlur((np.sqrt(1-(1-q)**2)*5.4).astype(np.float32),(0,0),2);gy,gx=np.gradient(z,1/(k*ss));nz=1/np.sqrt(1+gx*gx+gy*gy)
    Cv.put(M,J.gold(-gx*nz,-gy*nz,nz)**.7);J.save(Cv,'taj-gold.webp',ss,3)
if __name__=='__main__':main();name(sys.argv[1])
