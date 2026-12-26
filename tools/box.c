// علبة المجوهرات: خشب ماهوجني محمر بحليات دهب، بتتفتح ويطلع منها كلمة تاج ومجوهرات دهب. gcc -O3 -march=native -ffast-math -fopenmp
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
typedef struct{float x,y,z;}V;
static inline V v3(float x,float y,float z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}static inline V mul(V a,float k){return v3(a.x*k,a.y*k,a.z*k);}static inline V mm(V a,V b){return v3(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline float len(V a){return sqrtf(dot(a,a));}static inline V nrm(V a){return mul(a,1/len(a));}
static inline float mx(float a,float b){return a>b?a:b;}static inline float mn(float a,float b){return a<b?a:b;}static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline float smax(float a,float b,float k){float h=mx(k-fabsf(a-b),0)/k;return mx(a,b)+h*h*k*.25f;}
static float hs(float n){float s=sinf(n*127.1f)*43758.5453f;return s-floorf(s);}
static float ns(float x,float y){float i=floorf(x),j=floorf(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);float n=i+j*57;return(hs(n)*(1-a)+hs(n+1)*a)*(1-b)+(hs(n+57)*(1-a)+hs(n+58)*a)*b;}
static float TH,CY,CA,CT,ST,CCA,SCA,GLOW,CV;
#define NP 44
static V PP[NP],PN[NP];static float PR[NP];static int PK[NP];
static inline float rr(float x,float z,float w,float d,float r){float a=fabsf(x)-w+r,b=fabsf(z)-d+r;float m=mx(a,b);return mn(m,0)+sqrtf(mx(a,0)*mx(a,0)+mx(b,0)*mx(b,0))-r;}
static inline float bx(float e,float y,float y0,float y1){float h=mx(y0-y,y-y1);return mn(mx(e,h),0)+sqrtf(mx(e,0)*mx(e,0)+mx(h,0)*mx(h,0));}
#define M(d,m)if((d)<b){b=d;*mat=m;}
// 1 خشب 2 دهب 3 مخمل
static inline V lidp(V p){float y=p.y-.9f,z=p.z+.75f;return v3(p.x,y*CT-z*ST,y*ST+z*CT);}
// كلمة «تاج» مجسّمة: المسافة من حرف الكلمة محسوبة في tools/box.py
#define GN 512
static float G[GN*GN],GS;static float FA;
static float word(V p){float X=p.x*CCA-(p.z-.12f)*SCA,Z=p.x*SCA+(p.z-.12f)*CCA,Y=p.y-CY;const float K=1.10f;
 float ox=mx(fabsf(X)-.62f,0),oy=mx(fabsf(Y)-.66f,0),oz=mx(fabsf(Z)-.14f,0);float o=sqrtf(ox*ox+oy*oy+oz*oz);if(o>.12f)return o;
 float u=cl((X/K*GS+.5f)*GN-.5f,0,GN-1.01f),v=cl((.5f-Y/K*GS)*GN-.5f,0,GN-1.01f);int i=u,j=v;float a=u-i,b=v-j;float d=((G[j*GN+i]*(1-a)+G[j*GN+i+1]*a)*(1-b)+(G[j*GN+GN+i]*(1-a)+G[j*GN+GN+i+1]*a)*b)*K+o;
 float h=.045f+.058f*sqrtf(cl(-d/.062f,0,1));float w=fabsf(Z)-h;float q=mn(mx(d,w),0)+sqrtf(mx(d,0)*mx(d,0)+mx(w,0)*mx(w,0))-.006f;return q*.62f;}
// مجوهرات بتطلع مع الكلمة: 0 غويشة 1 دبلة 2 سلسلة خرز 3 عملة
#define NJ 9
static const float JJ[NJ][7]={{-.86f,1.98f,.25f,0,.21f,.9f,.3f},{.88f,2.12f,.15f,2,.23f,.7f,-.5f},{-.98f,1.42f,.42f,2,.17f,.5f,.7f},{.98f,1.52f,.40f,0,.17f,1.0f,-.4f},{-.60f,2.50f,.05f,1,.115f,.6f,.5f},{.56f,2.58f,.05f,3,.115f,1.2f,-.3f},{-.70f,1.22f,.55f,3,.10f,1.1f,.4f},{.68f,1.18f,.55f,1,.105f,.8f,-.6f},{.0f,2.72f,-.1f,0,.13f,.8f,.2f}};
static V JP[NJ],JN[NJ],JT[NJ],JB[NJ];
static float jew(V p){float b=1e9f;for(int i=0;i<NJ;i++){V q=sub(p,JP[i]);float R=JJ[i][4],l=len(q)-R-.06f;if(l>.1f){b=mn(b,l);continue;}float h=dot(q,JN[i]),x=dot(q,JT[i]),z=dot(q,JB[i]),r=sqrtf(x*x+z*z),d;int k=JJ[i][3];
  if(k==0){float e=(fabsf(h)-.022f);d=bx(fabsf(r-R)-.004f,h,-.03f,.03f)-.012f;float a=sqrtf((r-R-.01f)*(r-R-.01f)+e*e*0+ (fabsf(h)-.036f)*(fabsf(h)-.036f))-.014f;d=mn(d,a);}
  else if(k==1){d=sqrtf((r-R)*(r-R)+h*h*.6f)-.021f;float y=x-R-.02f;d=mn(d,sqrtf(y*y+z*z+h*h)-.044f);}
  else if(k==2){float n=26,s=6.2831853f/n,a=atan2f(z,x);a-=floorf(a/s+.5f)*s;d=sqrtf((r*cosf(a)-R)*(r*cosf(a)-R)+r*r*sinf(a)*sinf(a)+h*h)-R*.105f;}
  else{d=bx(r-R+.008f,h,-.012f,.012f)-.008f;float a=sqrtf((r-R*.93f)*(r-R*.93f)+(fabsf(h)-.02f)*(fabsf(h)-.02f))-.012f;float c=sqrtf((r-R*.45f)*(r-R*.45f)+(fabsf(h)-.02f)*(fabsf(h)-.02f))-.008f;d=mn(d,mn(a,c));}
  b=mn(b,d);}return b*.85f;}
static float map(V p,int*mat){float b=1e9f;*mat=0;float e=rr(p.x,p.z,1.1f,.75f,.09f);
 float g=bx(e,p.y,-.12f,.95f);
 if(g<.25f){float o=bx(e+.03f,p.y,.03f,.87f)-.03f;float in=smax(e+.10f,.13f-p.y,.05f);float d=mx(o,-in);int m=(e<-.085f&&p.y>.1f)?3:1;M(d,m);
  float a=sqrtf(e*e+(p.y-.045f)*(p.y-.045f))-.045f;M(a,2);a=sqrtf((e+.05f)*(e+.05f)*.55f+(p.y-.895f)*(p.y-.895f))-.026f;M(a,2);
  float fx=fabsf(p.x)-1.0f,fz=fabsf(p.z)-.65f;a=sqrtf(fx*fx+fz*fz+(p.y+.05f)*(p.y+.05f))-.085f;M(a,2);
  if(TH>.02f&&e<.05f&&p.y>.1f){for(int i=0;i<NP;i++){V q=sub(p,PP[i]);float h=dot(q,PN[i]);float r=sqrtf(mx(dot(q,q)-h*h,0));float d;if(PK[i]==0)d=len(q)-PR[i];else if(PK[i]==1)d=sqrtf((r-PR[i])*(r-PR[i])+h*h)-.028f;else{float w=r-PR[i];d=bx(w+.01f,h,-.016f,.016f)-.01f;float rg=sqrtf((r-PR[i]*.8f)*(r-PR[i]*.8f)+(h-.022f)*(h-.022f))-.011f;d=mn(d,rg);}M(d,2);}}
 }else M(g-.1f,1);
 V q=lidp(p);float e2=rr(q.x,q.z-.75f,1.1f,.75f,.09f);g=bx(e2,q.y,-.05f,.5f);
 if(g<.25f){float dome=q.y-(.40f-.16f*(q.z-.75f)*(q.z-.75f)/.5625f*.62f-.03f*q.x*q.x);float o=smax(mx(e2+.0f,-q.y),dome*.93f,.10f);float in=smax(e2+.10f,dome+.10f,.06f);float d=mx(o,-in);int m=(e2<-.085f&&dome<-.085f)?3:1;M(d,m);
  float a=sqrtf(e2*e2+(q.y-.045f)*(q.y-.045f))-.04f;M(a,2);
  a=sqrtf((e2+.02f)*(e2+.02f)+(q.y-.21f)*(q.y-.21f))-.014f;M(a,2);
  V c=v3(q.x,q.y+.02f,q.z-1.52f);float r=sqrtf(c.x*c.x+c.y*c.y);a=bx(r-.115f,c.z,-.03f,.03f)-.012f;M(a,2);a=sqrtf((r-.10f)*(r-.10f)+(c.z-.045f)*(c.z-.045f))-.016f;M(a,2);a=sqrtf(c.x*c.x+c.y*c.y+(c.z-.03f)*(c.z-.03f))-.05f;M(a,2);
 }else M(g-.1f,1);
 if(CV>0){float d=word(p);M(d,2);if(CV<2){d=jew(p);M(d,2);}}
 return b;}
static V env(V d){float s=.05f+.16f*ss(-.5f,.9f,d.y);float a=0;
 a+=2.5f*ss(.50f,.72f,dot(d,nrm(v3(-.55f,.75f,.45f))))*ss(-1,.2f,d.y);           // لوحة فوق شمال
 a+=1.5f*ss(.84f,.95f,dot(d,nrm(v3(.92f,.22f,.35f))));                            // شريط يمين
 a+=1.1f*ss(.86f,.97f,dot(d,nrm(v3(-.95f,.05f,.30f))));
 a+=.55f*ss(.80f,.98f,dot(d,nrm(v3(0,.18f,1))));                                  // قدام
 a+=.8f*ss(.75f,.95f,dot(d,nrm(v3(.3f,.6f,-.75f))));
 return v3((s+a)*1.02f,(s+a)*.97f,(s*.9f+a*.88f));}
static V nor(V p){int m;const float h=.0012f;V n=v3(0,0,0);float k[4][3]={{1,-1,-1},{-1,-1,1},{-1,1,-1},{1,1,1}};for(int i=0;i<4;i++){V e=v3(k[i][0],k[i][1],k[i][2]);n=add(n,mul(e,map(add(p,mul(e,h)),&m)));}return nrm(n);}
static float march(V o,V d,float t,float T,int*m,int N){for(int i=0;i<N&&t<T;i++){float h=map(add(o,mul(d,t)),m);if(h<.0009f*(1+t*.2f))return t;t+=h*.92f;}return-1;}
static float shd(V o,V d,float T){float r=1,t=.03f;int m;for(int i=0;i<26&&t<T;i++){float h=map(add(o,mul(d,t)),&m);r=mn(r,9*h/t);t+=cl(h,.02f,.3f);if(r<.02f)return 0;}return r;}
static V shade(V o,V d,int dep,float*al){int m;float t=march(o,d,dep?.02f:3.2f,12,&m,dep?70:150);if(t<0){*al=0;return dep?env(d):v3(0,0,0);}*al=1;
 V p=add(o,mul(d,t)),n=nor(p);float c=mx(-dot(d,n),0);V r=add(d,mul(n,2*c));V L=nrm(v3(-.5f,.85f,.55f));V gl=v3(0,.72f,0);V gd=sub(gl,p);float g2=dot(gd,gd);gd=nrm(gd);
 int mi;float ao=1;for(int i=1;i<4;i++)ao-=mx(0,(.055f*i-map(add(p,mul(n,.055f*i)),&mi))*(i==1?2.6f:i==2?1.5f:.9f));ao=cl(ao,.12f,1);
 V W=v3(1.0f,.70f,.34f);float wg=GLOW*mx(dot(n,gd)*.75f+.25f,0)/(.25f+g2*1.5f);
 if(m==2){float a;V R=dep<2?shade(add(p,mul(n,.01f)),r,dep+1,&a):env(r);if(dep<2&&a>0)R=add(R,mul(env(r),.10f));float f=powf(1-c,5);V F=v3(1.0f,.66f+.3f*f,.25f+.6f*f);V k=mm(R,F);k=mul(k,.45f+.55f*ao);return add(k,add(v3(.045f,.026f,.008f),mul(v3(1,.62f,.22f),wg*.75f)));}
 float sh=dep<1?shd(add(p,mul(n,.01f)),L,4):.7f;float df=mx(dot(n,L),0)*sh*1.05f+.20f+.12f*n.y;
 if(m==3){V b=v3(.15f,.012f,.018f);float rim=powf(1-c,2.2f)*.35f;return add(mul(b,(df*.8f+rim)*ao),mul(mm(b,W),wg*3.2f*ao));}
 V q=p;if(p.y>.87f||TH>.02f){V l=lidp(p);float e=rr(p.x,p.z,1.1f,.75f,.09f);if(p.y>.88f||e>.03f)q=v3(l.x,l.y+2,l.z-.75f);}
 float gx=q.x*1.1f+(fabsf(n.x)>.7f?q.z*1.6f+9:0),gy=(q.y+q.z*.9f)*30;float w=ns(gx+.8f*ns(gx*1.5f,gy*.12f),gy+2.2f*ns(gx*.9f+4,gy*.16f));float w2=ns(gx*5,gy*7);float k=.42f+.78f*w+.16f*w2;
 V b=mm(v3(.30f,.066f,.026f),v3(k,k*k*.98f,k*k));
 // حلية دهب مطعّمة في الوش
 if(p.z>.73f&&p.y<.88f&&n.z>.8f){float e=rr(p.x,p.y-.47f,.93f,.27f,.06f);if(fabsf(e)<.011f||fabsf(e+.045f)<.0045f){V E=env(r);return add(mul(mm(E,v3(1,.72f,.34f)),.75f),v3(.20f,.115f,.035f));}}
 float a;V R=dep<1?shade(add(p,mul(n,.01f)),r,2,&a):env(r);float f=.045f+.955f*powf(1-c,5);return add(add(mul(b,df*ao*1.25f),mul(mm(b,W),wg*1.2f)),mul(R,f*.8f));}
int main(int c,char**v){int WW=atoi(v[1]),HH=atoi(v[2]),F0=atoi(v[3]),F1=atoi(v[4]),F=atoi(v[5]),Q=atoi(v[6]);int only=c>7;float*B=malloc(WW*HH*16);{FILE*g=fopen("/tmp/word.sdf","rb");fread(&GS,4,1,g);fread(G,4,GN*GN,g);fclose(g);}
 for(int i=0;i<NP;i++){float a=hs(i+1.3f)*6.283f,r=sqrtf(hs(i*3.1f+7));float x=cosf(a)*r*.86f,z=sinf(a)*r*.50f;float hgt=.50f+.20f*(1-r*r);PK[i]=i%4==0?1:i%4==3?0:2;PR[i]=PK[i]==0?.065f+.02f*hs(i+9):PK[i]==1?.17f+.05f*hs(i+4):.135f;PP[i]=v3(x,hgt+.05f*hs(i*2.7f),z);PN[i]=nrm(v3((hs(i*5.1f)-.5f)*1.5f,1,(hs(i*6.3f)-.35f)*1.7f));}
 for(int fr=F0;fr<F1;fr++){float t=(float)fr/(F-1);float o=ss(.10f,.62f,t);TH=o*108*M_PI/180;CT=cosf(TH);ST=sinf(TH);GLOW=1.15f*ss(.12f,.45f,t);float u=ss(.30f,.92f,t);CY=.18f+1.66f*u;CV=t>.16f;CA=-1.15f*(1-ss(.34f,1.f,t));if(only){TH=108*M_PI/180;CT=cosf(TH);ST=sinf(TH);CV=2;CA=0;}
  for(int i=0;i<NJ;i++){float k=ss(.34f+.028f*i,.80f+.022f*i,t),e=1-k;V T=v3(JJ[i][0],JJ[i][1],JJ[i][2]);JP[i]=v3(T.x*(.55f+.45f*k),.34f+(T.y-.34f)*k,T.z*k+.1f*e);float a1=JJ[i][5]+2.6f*e+.5f*t,a2=JJ[i][6]-1.9f*e+.45f*t;JN[i]=nrm(v3(sinf(a2),cosf(a1),sinf(a1)*cosf(a2)));JT[i]=nrm(sub(v3(1,0,0),mul(JN[i],JN[i].x)));V n=JN[i],q=JT[i];JB[i]=v3(n.y*q.z-n.z*q.y,n.z*q.x-n.x*q.z,n.x*q.y-n.y*q.x);}
  CCA=cosf(CA);SCA=sinf(CA);
  V ro=v3(0,3.05f,7.4f),ta=v3(0,1.22f,0),f=nrm(sub(ta,ro)),rt=v3(1,0,0),up=v3(0,-f.z,f.y);up=v3(0,-f.z,f.y);if(up.y<0)up=mul(up,-1);float zf=4.55f;
  #pragma omp parallel for schedule(dynamic,2)
  for(int y=0;y<HH;y++)for(int x=0;x<WW;x++){V s=v3(0,0,0);float A=0;for(int k=0;k<Q*Q;k++){float px=((x+(k%Q+.5f)/Q)/WW*2-1),py=-((y+(k/Q+.5f)/Q)/HH*2-1)*HH/WW;V d=nrm(add(add(mul(f,zf),mul(rt,px)),mul(up,py)));float a;V q=shade(ro,d,0,&a);if(only&&a>0){float tt;int m;tt=march(ro,d,3.2f,12,&m,150);V h=add(ro,mul(d,tt));if(word(h)>.004f)a=0;}if(a>0){s=add(s,v3(mn(q.x,3),mn(q.y,3),mn(q.z,3)));A+=1;}}
   float*b=B+(y*WW+x)*4,i=1.f/(Q*Q);b[0]=s.x*i;b[1]=s.y*i;b[2]=s.z*i;b[3]=A*i;}
  fwrite(B,16,WW*HH,stdout);fflush(stdout);}
 return 0;}
