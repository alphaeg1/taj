// الألماظة: الدخلة، والنقلة بين الأقسام. الصور من tools/diamond.py
window.GEM=(()=>{const S=340,C=6,F=36,H=document.documentElement,im=new Image,nm=new Image;im.src='icons/diamond.webp';nm.src='icons/taj-gold.webp';
const ready=Promise.all([im.decode(),nm.decode()]),ok=()=>im.complete&&im.naturalWidth>0,wait=t=>new Promise(r=>setTimeout(r,t));ready.catch(()=>{});
const draw=(c,i)=>{const x=c.getContext('2d');i=Math.max(0,Math.min(F-1,Math.round(i)));x.clearRect(0,0,S,S);x.drawImage(im,i%C*S,Math.floor(i/C)*S,S,S,0,0,S,S)};
const spin=(c,a,b,t)=>{const s=performance.now(),f=n=>{const p=Math.min(1,(n-s)/t);draw(c,a+(b-a)*p);if(p<1)requestAnimationFrame(f)};draw(c,a);requestAnimationFrame(f)};
// ستارة فيها فتحة بأوجه، زي ضلوع الحجر
const hole=(r,x,y)=>{let p='';for(let i=0;i<=16;i++){const a=i/16*6.28319+.19635;p+=`,${(x+Math.cos(a)*r).toFixed(1)}px ${(y+Math.sin(a)*r).toFixed(1)}px`}return`polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0${p},0 0)`};
const geo=(e,c)=>{const w=e.clientWidth,h=e.clientHeight,x=c.offsetLeft+c.offsetWidth/2,y=c.offsetTop+c.offsetHeight/2,g=c.offsetWidth/2.32;return{x,y,g,R:Math.hypot(Math.max(x,w-x),Math.max(y,h-y))*1.06}};
const star=(e,c,dx,dy,t,z=1)=>{const s=document.createElement('i');s.className='gs';e.append(s);s.style.left=c.offsetLeft+(.5+dx)*c.offsetWidth+'px';s.style.top=c.offsetTop+(.5+dy)*c.offsetWidth+'px';s.animate([{transform:'scale(0) rotate(0)'},{transform:`scale(${z}) rotate(50deg)`},{transform:'scale(0) rotate(100deg)'}],{duration:520,delay:t,fill:'both',easing:'ease-in-out'}).onfinish=()=>s.remove()};
const out=(e,c,v,t,z=1)=>{const o=geo(e,c),k=o.R/o.g,E='cubic-bezier(.6,0,.35,1)';c.animate([{transform:`scale(${z})`,opacity:1},{opacity:1,offset:.12},{opacity:0,offset:.62},{transform:`scale(${k})`,opacity:0}],{duration:t,fill:'both',easing:E});return v.animate([{clipPath:hole(o.g*z*.9,o.x,o.y)},{clipPath:hole(o.R,o.x,o.y)}],{duration:t,fill:'both',easing:E}).finished};
const clean=e=>e.getAnimations({subtree:true}).forEach(a=>a.cancel());
async function intro(){const e=document.getElementById('in');if(!e||!H.classList.contains('intro'))return;const end=()=>{H.classList.remove('intro');clean(e)};
 try{await Promise.race([ready,wait(4000).then(()=>{throw 0})])}catch{return end()}
 const[v,c,b,s]=e.children,run=intro.n=(intro.n||0)+1,on=()=>run===intro.n&&H.classList.contains('intro');v.style.clipPath='none';
 c.animate([{opacity:0,transform:'translateY(26px) scale(.72)'},{opacity:1,transform:'none'}],{duration:700,fill:'both',easing:'cubic-bezier(.2,.8,.2,1)'});spin(c,0,F-1,1950);
 b.animate([{clipPath:'inset(-10% -5% -10% 105%)'},{clipPath:'inset(-10% -5% -10% -5%)'}],{duration:800,delay:420,fill:'both',easing:'cubic-bezier(.5,0,.2,1)'});s.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:500,delay:900,fill:'both'});
 star(e,c,-.27,-.09,430,1);star(e,c,.3,-.02,860,.8);star(e,c,-.05,-.2,1330,1.25);
 await wait(1800);if(!on())return;for(const x of[b,s])x.animate([{opacity:1},{opacity:0}],{duration:260,fill:'forwards'});v.style.clipPath='';
 await out(e,c,v,900);if(on())end()}
// بين الأقسام: الستارة تلم على الألماظة، القطع تتبدّل، وتفتح
let busy=0;async function pass(top,f){const e=document.getElementById('dr');if(busy||!ok())return f();busy=1;let did=0;const go=()=>{if(!did){did=1;f()}};
 try{e.style.top=top+'px';e.style.display='block';const[v,c]=e.children,o=geo(e,c),z=.62;spin(c,12,F-1,860);
 c.animate([{opacity:0,transform:'scale(1.7)'},{opacity:1,transform:`scale(${z})`}],{duration:360,fill:'both',easing:'cubic-bezier(.3,0,.2,1)'});await v.animate([{clipPath:hole(o.R,o.x,o.y)},{clipPath:hole(0,o.x,o.y)}],{duration:360,fill:'both',easing:'cubic-bezier(.5,0,.3,1)'}).finished;
 go();star(e,c,-.12,-.1,0,.9);star(e,c,.15,.03,130,.7);await wait(270);await out(e,c,v,620,z)}finally{go();e.style.display='none';clean(e);busy=0}}
document.getElementById('in').onclick=()=>{H.classList.remove('intro')};intro();return{intro,pass}})();
