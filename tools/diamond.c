// ألماظة قطع برلنت بتتبّع الضوء جوّاها بجد (انكسار وانعكاس وتفريق ألوان). gcc -O3 -march=native -ffast-math -fopenmp
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
#define DOT(a,b)((a).x*(b).x+(a).y*(b).y+(a).z*(b).z)
static float PX[128],PY[128],PZ[128],PD[128];static int N=0;
static void P(float az,float an,float d,int dn){PX[N]=sinf(an)*cosf(az);PY[N]=sinf(an)*sinf(az);PZ[N]=(dn?-1:1)*cosf(an);PD[N++]=d;}
static V env3(V d){ // استوديو غامق فيه لوحات نور
  float v=.02f+.05f*fmaxf(0,d.z);float a=atan2f(d.y,d.x),r=0;
  if(d.z>.965f)r+=.12f;
  float k=a/6.2831853f*7;float f=fabsf(k-floorf(k)-.5f);if(d.z>.28f&&d.z<.86f&&f<.17f)r+=5.2f;
  float k2=a/6.2831853f*3+.21f;f=fabsf(k2-floorf(k2)-.5f);if(d.z>-.12f&&d.z<.22f&&f<.13f)r+=3.f;
  if(d.z<-.3f)v+=.05f;
  V c={v*1.02f+r,v+r*.985f,v*1.02f+r*.96f};return c;}
static float fres(float ci,float n1,float n2,float*ct){float s=n1/n2;float k=1-s*s*(1-ci*ci);if(k<=0){*ct=0;return 1;}*ct=sqrtf(k);float a=(n1*ci-n2**ct)/(n1*ci+n2**ct),b=(n1**ct-n2*ci)/(n1**ct+n2*ci);return .5f*(a*a+b*b);}
static int inside(V o,V d,float*t){float b=1e9f;int h=-1;for(int i=0;i<N;i++){float dn=PX[i]*d.x+PY[i]*d.y+PZ[i]*d.z;if(dn>1e-6f){float q=(PD[i]-(PX[i]*o.x+PY[i]*o.y+PZ[i]*o.z))/dn;if(q<b){b=q;h=i;}}}*t=b;return h;}
static int enter(V o,V d,float*t){float a=-1e9f,b=1e9f;int h=-1;for(int i=0;i<N;i++){float dn=PX[i]*d.x+PY[i]*d.y+PZ[i]*d.z,q=PD[i]-(PX[i]*o.x+PY[i]*o.y+PZ[i]*o.z);if(fabsf(dn)<1e-7f){if(q<0)return-1;continue;}q/=dn;if(dn<0){if(q>a){a=q;h=i;}}else if(q<b)b=q;}if(a>=b)return-1;*t=a;return h;}
int main(int c,char**v){int S=atoi(v[1]),F=atoi(v[2]),Q=atoi(v[3]);float D=M_PI/180,g=.03f,zt=g+.44f*tanf(34.5f*D);
 P(0,0,zt,0);for(int k=0;k<8;k++){P(k*45*D,34.5f*D,sinf(34.5f*D)+cosf(34.5f*D)*g,0);P((k*45+22.5f)*D,21.5f*D,sinf(21.5f*D)*.5174f+cosf(21.5f*D)*zt,0);P(k*45*D,40.9f*D,sinf(40.9f*D)+cosf(40.9f*D)*0,1);}
 for(int k=0;k<16;k++){float a=(k*22.5f+11.25f)*D;P(a,40.6f*D,sinf(40.6f*D)*.998f+cosf(40.6f*D)*g,0);P(a,42.1f*D,sinf(42.1f*D)*.998f,1);}
 for(int k=0;k<48;k++)P(k*7.5f*D,90*D,1,0);
 float*B=malloc(sizeof(float)*S*S*4);float ri[3]={2.410f,2.424f,2.450f};
 for(int fr=0;fr<F;fr++){float t=F>1?(float)fr/(F-1):0;float e=t<.12f?0:(t-.12f)/.88f;e=e*e*(3-2*e);float tl=(74*(1-e)+13*e)*D,ro=(t*150+8)*D;
  #pragma omp parallel for schedule(dynamic,4)
  for(int y=0;y<S;y++)for(int x=0;x<S;x++){float R[4]={0};for(int sy=0;sy<Q;sy++)for(int sx=0;sx<Q;sx++){float u=((x+(sx+.5f)/Q)/S*2-1)*1.16f,w=-((y+(sy+.5f)/Q)/S*2-1)*1.16f;
    // الكاميرا متوازية: up=ناحية الترابيزة لما تميل
    float ct=cosf(tl),st=sinf(tl);V d={0,-(-st),0};V f={0,st,-ct},up={0,ct,st},rt={1,0,0};float zc=-.27f*st;
    V o={rt.x*u+up.x*w-f.x*5,rt.y*u+up.y*w-f.y*5,rt.z*u+up.z*w-f.z*5+zc};(void)d;
    float cr=cosf(ro),sr=sinf(ro);V o2={o.x*cr+o.y*sr,-o.x*sr+o.y*cr,o.z},d2={f.x*cr+f.y*sr,-f.x*sr+f.y*cr,f.z};float th;int h=enter(o2,d2,&th);if(h<0)continue;R[3]+=1;
    #define W(q)(V){(q).x*cr-(q).y*sr,(q).x*sr+(q).y*cr,(q).z}
    for(int ch=0;ch<3;ch++){float n=ri[ch];V p={o2.x+d2.x*th,o2.y+d2.y*th,o2.z+d2.z*th},nm={PX[h],PY[h],PZ[h]};float ci=-DOT(d2,nm),ctt,fr0=fres(ci,1,n,&ctt);V rf={d2.x+2*ci*nm.x,d2.y+2*ci*nm.y,d2.z+2*ci*nm.z};V E=env3(W(rf));float L=fr0*(ch==0?E.x:ch==1?E.y:E.z),T=1-fr0;float s=1/n;V q={s*d2.x+(s*ci-ctt)*nm.x,s*d2.y+(s*ci-ctt)*nm.y,s*d2.z+(s*ci-ctt)*nm.z};
     for(int b=0;b<11&&T>.01f;b++){float tt;int k=inside(p,q,&tt);if(k<0)break;p.x+=q.x*tt;p.y+=q.y*tt;p.z+=q.z*tt;V m={PX[k],PY[k],PZ[k]};float c2=DOT(q,m),c3,f2=fres(c2,n,1,&c3);if(f2<1){V z={n*q.x+(c3-n*c2)*m.x,n*q.y+(c3-n*c2)*m.y,n*q.z+(c3-n*c2)*m.z};V G=env3(W(z));L+=T*(1-f2)*(ch==0?G.x:ch==1?G.y:G.z);}T*=f2;q.x-=2*c2*m.x;q.y-=2*c2*m.y;q.z-=2*c2*m.z;p.x+=q.x*1e-4f;p.y+=q.y*1e-4f;p.z+=q.z*1e-4f;}
     R[ch]+=L>7?7:L;}}
   for(int k=0;k<4;k++)B[(y*S+x)*4+k]=R[k]/(Q*Q);}
  fwrite(B,4,S*S*4,stdout);}
 return 0;}
