"""أيقونات تاج: الاسم متوسّط بالحبر نفسه مش بسطر الخط. python3 tools/icons.py"""
import base64,os,sys
from playwright.sync_api import sync_playwright as P
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','docs');b=lambda f:base64.b64encode(open(os.path.join(R,f),'rb').read()).decode()
J="""async([fr,fa,wd,list])=>{for(const[n,u]of[['R',fr],['A',fa]]){const f=new FontFace(n,`url(data:font/woff2;base64,${u})`,n==='R'?{weight:'700'}:{weight:'100 900'});await f.load();document.fonts.add(f)}
const im=new Image;im.src='data:image/webp;base64,'+wd;await im.decode();const out={};
const ink=(g,t,f)=>{g.font=f;g.textAlign='left';g.direction='rtl';const c=document.createElement('canvas');c.width=c.height=1400;const q=c.getContext('2d',{willReadFrequently:true});q.font=f;q.direction='rtl';q.textAlign='center';q.fillText(t,700,800);const d=q.getImageData(0,0,1400,1400).data;let a=1e4,b=0,x=1e4,y=0;for(let i=0;i<1400;i++)for(let j=0;j<1400;j++)if(d[(i*1400+j)*4+3]>40){a=Math.min(a,i);b=Math.max(b,i);x=Math.min(x,j);y=Math.max(y,j)}return{c,x,y:a,w:y-x+1,h:b-a+1}};
const tint=(o,col)=>{const c=document.createElement('canvas');c.width=o.w;c.height=o.h;const q=c.getContext('2d');q.drawImage(o.c,-o.x,-o.y);q.globalCompositeOperation='source-in';q.fillStyle=col;q.fillRect(0,0,o.w,o.h);return c};
for(const[n,bg,fg,lb,sz]of list){const c=document.createElement('canvas');c.width=c.height=sz;const g=c.getContext('2d');g.imageSmoothingQuality='high';if(bg==='mask'){g.fillStyle='#000';g.fillRect(0,0,sz,sz)}else if(bg==='wood')g.drawImage(im,0,0,Math.min(im.width,im.height),Math.min(im.width,im.height),0,0,sz,sz);else{g.fillStyle=bg;g.fillRect(0,0,sz,sz)}
const T=ink(g,'تاج','700 520px R'),t=tint(T,fg),h=sz*(lb?.46:.58),w=T.w*h/T.h;if(!lb){g.drawImage(t,(sz-w)/2,(sz-h)/2,w,h)}else{const L=ink(g,lb,'600 300px A'),l=tint(L,fg),k=sz*.13/300,lh=L.h*k,lw=L.w*k,gap=sz*.075,y=(sz-h-gap-lh)/2;g.drawImage(t,(sz-w)/2,y,w,h);g.drawImage(l,(sz-lw)/2,y+h+gap,lw,lh)}out[n]=c.toDataURL('image/png').split(',')[1]}return out}"""
L=[['/tmp/taj-mask','mask','#fff','',1024]]
for s in(180,192,512):L+=[[f'site-{s}','wood','#e6c883','',s],[f'desk-{s}','wood','#e6c883','الكاشير',s],[f'owner-{s}','#c59b45','#2a1712','الإدارة',s],[f'stock-{s}','#fffcf3','#2a1712','المخزن',s]]
with P() as p:
    br=p.chromium.launch();g=br.new_page();o=g.evaluate(J,[b('fonts/ruqaa.woff2'),b('fonts/alex-ar.woff2'),b('icons/desk-wood.webp'),L])
    for n,d in o.items():open((n if n[0]=='/' else os.path.join(R,'icons',n))+'.png','wb').write(base64.b64decode(d))
