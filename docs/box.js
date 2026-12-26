// الدخلة: علبة مجوهرات بتتفتح ويطلع منها اسم تاج ومجوهرات، وبعدها البوابة تتفتح. والأقسام: باب من نفس خشب العلبة. الصور من tools/box.py و tools/jewel.py
window.BOX=(()=>{const W=380,S=448,C=10,F=60,H=document.documentElement,im=new Image,nm=new Image,wd=new Image,lf=new Image,WY=.347;im.src='icons/box.webp';nm.src='icons/taj-gold.webp';wd.src='icons/taj-word.webp';lf.src='icons/leaf.webp';
const ready=Promise.all([im.decode(),wd.decode(),lf.decode()]),wait=t=>new Promise(r=>setTimeout(r,t));ready.catch(()=>{});
const put=(x,i)=>x.drawImage(im,i%C*W,Math.floor(i/C)*S,W,S,0,0,W,S);
const draw=(c,f)=>{const x=c.getContext('2d');x.clearRect(0,0,W,S);put(x,Math.max(0,Math.min(F-1,Math.round(f))))};
let run=0;async function intro(){const e=document.getElementById('in');if(!e||!H.classList.contains('intro'))return;const me=++run,on=()=>me===run&&H.classList.contains('intro'),end=()=>{H.classList.remove('intro');e.getAnimations({subtree:true}).forEach(a=>a.cancel())};
 try{await Promise.race([ready,wait(4500).then(()=>{throw 0})])}catch{return end()}if(!on())return;
 const[ga,gb,dk,c,m,b,s]=e.children,A=(x,k,d,g,l=0)=>x.animate(k,{duration:d,delay:l,fill:'both',easing:g||'ease'});draw(c,0);
 // 1: العلبة تطلع وتتفتح، ويطلع منها الاسم والمجوهرات
 A(c,[{opacity:0,transform:'translateY(70px)'},{opacity:1,transform:'none'}],800,'cubic-bezier(.2,.75,.2,1)');await wait(450);
 const t0=performance.now(),D=2350,f=n=>{if(!on())return;const p=Math.max(0,Math.min(1,(n-t0)/D));draw(c,p*(F-1));if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f);A(s,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],600,'ease-out',1500);
 await wait(D+420);if(!on())return;
 // 2: العلبة تختفي، النور ييجي على البوابة، والاسم يقف في نصها
 const dy=e.clientHeight*.5-(c.offsetTop+c.offsetHeight*WY);A(b,[{opacity:1,transform:'none'},{opacity:1,transform:`translateY(${dy}px) scale(1.35)`}],700,'cubic-bezier(.5,0,.15,1)');A(m,[{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'none'}],520,'cubic-bezier(.2,.8,.2,1)',220);A(c,[{opacity:1},{opacity:0}],380);A(s,[{opacity:1},{opacity:0}],250);A(dk,[{opacity:1},{opacity:0}],650,'ease-out');
 await wait(900);if(!on())return;
 // 3: البوابة تتفتح على المحل
 const O='cubic-bezier(.6,0,.25,1)';A(b,[{opacity:1,transform:`translateY(${dy}px) scale(1.35)`},{opacity:0,transform:`translateY(${dy}px) scale(1.7)`}],420,'ease-in');A(m,[{opacity:1,transform:'none'},{opacity:0,transform:'scale(1.26)'}],420,'ease-in');A(ga,[{transform:'none',opacity:1},{opacity:1,offset:.75},{transform:'rotateY(98deg)',opacity:0}],1250,O,120);await A(gb,[{transform:'none',opacity:1},{opacity:1,offset:.75},{transform:'rotateY(-98deg)',opacity:0}],1250,O,120).finished;if(on())end()}
let busy=0;
async function pass(top,f){const e=document.getElementById('dr');if(busy||!lf.complete||!lf.naturalWidth||!nm.naturalWidth)return f();busy=1;let did=0;const go=()=>{if(!did){did=1;f()}};
 try{e.style.top=top+'px';e.style.display='block';const[a,b,m]=e.children,mv=(x,o,t,g,d=0)=>x.animate(o,{duration:t,delay:d,fill:'both',easing:g}).finished,I='cubic-bezier(.5,0,.25,1)',O='cubic-bezier(.65,0,.2,1)',T=x=>({transform:x});
 mv(m,[{opacity:0,transform:'scale(.8)'},{opacity:1,transform:'none'}],320,'cubic-bezier(.2,.8,.2,1)',300);await Promise.all([mv(a,[T('translateX(-101%)'),T('none')],430,I),mv(b,[T('translateX(101%)'),T('none')],430,I)]);
 go();await wait(330);mv(m,[{opacity:1},{opacity:0}],200,'ease-in');await Promise.all([mv(a,[T('none'),T('translateX(-101%)')],640,O,90),mv(b,[T('none'),T('translateX(101%)')],640,O,90)])}finally{go();e.style.display='none';e.getAnimations({subtree:true}).forEach(a=>a.cancel());busy=0}}
document.getElementById('in').onclick=()=>{H.classList.remove('intro')};intro();return{intro,pass}})();
