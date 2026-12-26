// الدخلة: علبة مجوهرات بتتفتح ويطلع منها تاج دهب. والأقسام: باب من نفس خشب العلبة. الصور من tools/box.py و tools/jewel.py
window.BOX=(()=>{const W=380,S=448,C=10,F=60,H=document.documentElement,im=new Image,nm=new Image;im.src='icons/box.webp';nm.src='icons/taj-gold.webp';
const ready=Promise.all([im.decode(),nm.decode()]),wait=t=>new Promise(r=>setTimeout(r,t));ready.catch(()=>{});
const put=(x,i)=>x.drawImage(im,i%C*W,Math.floor(i/C)*S,W,S,0,0,W,S);
const draw=(c,f)=>{const x=c.getContext('2d');x.clearRect(0,0,W,S);put(x,Math.max(0,Math.min(F-1,Math.round(f))))};
let run=0;async function intro(){const e=document.getElementById('in');if(!e||!H.classList.contains('intro'))return;const me=++run,on=()=>me===run&&H.classList.contains('intro'),end=()=>{H.classList.remove('intro');e.getAnimations({subtree:true}).forEach(a=>a.cancel())};
 try{await Promise.race([ready,wait(4500).then(()=>{throw 0})])}catch{return end()}if(!on())return;
 const[c,b,s]=e.children,E='cubic-bezier(.2,.75,.2,1)';draw(c,0);c.animate([{opacity:0,transform:'translateY(70px)'},{opacity:1,transform:'none'}],{duration:850,fill:'both',easing:E});
 await wait(520);const t0=performance.now(),D=2250,f=n=>{if(!on())return;const p=Math.max(0,Math.min(1,(n-t0)/D));draw(c,p*(F-1));if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f);
 b.animate([{clipPath:'inset(-10% -5% -10% 105%)'},{clipPath:'inset(-10% -5% -10% -5%)'}],{duration:900,delay:1150,fill:'both',easing:'cubic-bezier(.5,0,.2,1)'});s.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:600,delay:1650,fill:'both'});
 await wait(2850);if(!on())return;await e.animate([{opacity:1},{opacity:0}],{duration:650,fill:'forwards',easing:'ease-in-out'}).finished;if(on())end()}
let busy=0;const lf=new Image;setTimeout(()=>{lf.src='icons/leaf.webp'},1500);
async function pass(top,f){const e=document.getElementById('dr');if(busy||!lf.complete||!lf.naturalWidth||!nm.naturalWidth)return f();busy=1;let did=0;const go=()=>{if(!did){did=1;f()}};
 try{e.style.top=top+'px';e.style.display='block';const[a,b,m]=e.children,mv=(x,o,t,g,d=0)=>x.animate(o,{duration:t,delay:d,fill:'both',easing:g}).finished,I='cubic-bezier(.5,0,.25,1)',O='cubic-bezier(.65,0,.2,1)',T=x=>({transform:x});
 mv(m,[{opacity:0,transform:'scale(.8)'},{opacity:1,transform:'none'}],320,'cubic-bezier(.2,.8,.2,1)',300);await Promise.all([mv(a,[T('translateX(-101%)'),T('none')],430,I),mv(b,[T('translateX(101%)'),T('none')],430,I)]);
 go();await wait(330);mv(m,[{opacity:1},{opacity:0}],200,'ease-in');await Promise.all([mv(a,[T('none'),T('translateX(-101%)')],640,O,90),mv(b,[T('none'),T('translateX(101%)')],640,O,90)])}finally{go();e.style.display='none';e.getAnimations({subtree:true}).forEach(a=>a.cancel());busy=0}}
document.getElementById('in').onclick=()=>{H.classList.remove('intro')};intro();return{intro,pass}})();
