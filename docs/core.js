// المحرك المشترك: التخزين على الجهاز، والطابور، والمزامنة
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Math.round(n||0).toLocaleString('en-US'),egp=n=>num(n)+' ج';
// السعر قبل الخصم: بيظهر مشطوب بس لو أكبر من سعر البيع
const pctP=(p,x)=>Math.max(1,Math.round(p*(100-x)/100)),off=p=>p.op>p.p?Math.min(99,Math.max(1,Math.round((1-p.p/p.op)*100))):0,was=p=>off(p)?`<span class="was">بدل <s>${egp(p.op)}</s></span>`:'',prc=p=>egp(p.p)+(off(p)?' '+was(p):''),opOf=(o,p)=>{const v=int(o);if(v&&v<=p)throw Error('السعر قبل الخصم لازم يكون أكبر من سعر البيع');return v};
const uid=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');
const norm=s=>String(s??'').trim().toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const int=(s,d=0)=>{const n=parseInt(norm(s).replace(/[^0-9]/g,''),10);return Number.isFinite(n)?n:d};
// كل قسم: الاسم، اسم القطعة الواحدة، الحرف. المكان في القايمة هو رقم القسم على السيرفر، فممنوع يتغير. ترتيب العرض في SHOW
const CT=[['خواتم','خاتم','R'],['سلاسل','سلسلة','C'],['أساور','إسورة','A'],['حلقات','حلق','E'],['غوايش','غويشة','BC'],['خلاخيل','خلخال','ANK'],['أطقم','طقم','T'],['أخرى','قطعة',''],['كوليهات','كوليه','K'],['هاندتشن','هاندتشن','H'],['ساعات حريمي','ساعة حريمي','W'],['غوايش استلس','غويشة استلس','B'],['انسيالات','انسيال','N'],['دبل','دبلة','D'],['تونزات','تونز','T'],['محابس','محبس','M'],['انسيالات رجالي','انسيال رجالي','NM'],['ساعات رجالي','ساعة رجالي','WM'],['دبلة ومحبس','دبلة ومحبس','DM'],['مشربية','مشربية','S'],['دبلة فضة','دبلة فضة','DF'],['خاتم فضة رجالي','خاتم فضة رجالي','RFM'],['سلسلة فضة','سلسلة فضة','CF'],['خاتم فضة حريمي','خاتم فضة حريمي','RF']];
const CATS=CT.map(x=>x[0]),ONE=CT.map(x=>x[1]),PX=i=>CT[i]?.[2]||'',OTHER=7,SHOW=[0,4,1,6,8,9,10,11,2,12,5,3,13,14,15,16,17,18,19,20,21,22,23];
const SIZED=new Set([0,13,15,18,20,21,23]),SILV=new Set([20,21,22,23]),clOf=(c,cl)=>cl||(SILV.has(c)?2:0);
// الأقسام بترتيب العرض. «أخرى» القديمة بتظهر بس لو فيها قطع
const ords=has=>[...SHOW,...CATS.map((_,i)=>i).filter(i=>i>=BASE),...(has?.(OTHER)?[OTHER]:[])],catL=i=>CATS[i]+(PX(i)?' '+PX(i):'');
// الأقسام اللي صاحب المحل بيضيفها بتتحط بعد الأساسية، فأرقام الأقسام القديمة ما بتتغيرش
// القسم الجديد بيتكتب اسمه وبعده حرفه، زي: بروشات BR
const splitC=s=>{const m=/^(.*\S)\s+([A-Za-z]{1,4})$/.exec(String(s).trim());return m?[m[1],m[1],m[2].toUpperCase()]:[s,s,'']};
const BASE=CT.length,setCats=c=>{const a=(c?.cats||[]).map(splitC);CT.splice(BASE,99,...a);CATS.splice(BASE,99,...a.map(x=>x[0]));ONE.splice(BASE,99,...a.map(x=>x[1]))};
async function catOp(s,i){const[n,,x]=splitC(s||'');if(!x||n.length<2)throw Error('اكتب اسم القسم وبعده حرفه بالإنجليزي، زي: بروشات BR');const h=CATS.findIndex(y=>norm(y)===norm(n));if(h>=0&&h!==i+BASE)return i==null?h:Promise.reject(Error('القسم ده موجود'));const w=CT.findIndex((y,k)=>y[2]===x&&k!==i+BASE);if(w>=0)throw Error(`الحرف ${x} مستخدم في قسم «${CATS[w]}». اختار حرف تاني.`);const[r]=await call('ops',[{id:uid(),k:'cat',n:n+' '+x,i}]);if(!r.ok)throw Error(r.err);D.cfg.cats=r.cats;setCats(D.cfg);return CATS.indexOf(n)}
// البحث بحرف القسم لوحده يجيب القسم كله
const byPx=(s,c)=>{const h=CT.some(x=>x[2]&&x[2].toLowerCase()===s);return h?PX(c).toLowerCase()===s:null};
const cd=p=>p.hc||p.code; // الكود الظاهر: حرف القسم ورقمه
const CLR=['Gold','Silver'],opt=x=>[x.cl,x.sz&&'مقاس '+x.sz].filter(Boolean).join('، ');
const PAY=['كاش','فيزا','إنستاباي','اتصالات كاش'],ST=['جديد','يُجهَّز','خرج للتوصيل','تم التسليم'],stName=o=>o.st<0?'ملغي':o.st===2&&!o.ship?'جاهز للاستلام':ST[o.st];
const ls={get:(k,d=null)=>{try{return JSON.parse(localStorage.getItem('taj-'+k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem('taj-'+k,JSON.stringify(v))}catch{}},del:k=>{try{localStorage.removeItem('taj-'+k)}catch{}}};
const VER=39,verS=(VER/10).toFixed(1); // رقم النسخة: زوّده مع كل تحديث
const DESK=window.tajDesk||null;
const API=()=>ls.get('api')||(window.TAJ||{}).api||(/^https?:$/.test(location.protocol)&&!location.hostname.endsWith('github.io')?location.origin:'');
const pic=(p,z='s')=>p.img?`<img src="${API()}/i/${esc(p.img)}.${z}" alt="" loading="lazy" decoding="async">`:p.blob?`<img src="${p.blob}" alt="">`:'<span class="noimg"></span>';
class ApiErr extends Error{constructor(m,s){super(m);this.s=s}}
const flying=new Set;
async function call(p,body,o={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),o.ms||20000);flying.add(c);let r,tx;try{r=await fetch(API()+'/api/'+p,{method:body!==undefined?'POST':'GET',body:body===undefined?undefined:o.raw?body:JSON.stringify(body),signal:c.signal,headers:{...(body!==undefined?{'content-type':o.raw?'text/plain':'application/json'}:{}),...(ls.get('tok')&&!o.pub?{authorization:'Bearer '+ls.get('tok')}:{})}});tx=await r.text()}catch{throw new ApiErr('النت ضعيف أو مقطوع',0)}finally{clearTimeout(t);flying.delete(c)}
 let j;try{j=JSON.parse(tx)}catch{throw new ApiErr('السيرفر لم يرد كما يجب',r.status===200?502:r.status)}if(!r.ok)throw new ApiErr(j.err||'حصل عطل',r.status);return j}
async function derive(u,pw){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode('taj:'+u.trim().toLowerCase()),iterations:200000},k,256);return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
// IndexedDB
let dbp;const idb=()=>dbp||=new Promise((ok,no)=>{const r=indexedDB.open('taj',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('p',{keyPath:'id'});d.createObjectStore('kv');d.createObjectStore('q',{keyPath:'n',autoIncrement:true})};r.onsuccess=()=>{const d=r.result;d.onclose=()=>dbp=null;d.onversionchange=()=>{d.close();dbp=null};ok(d)};r.onerror=()=>no(r.error)});
const late=(p,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('التخزين لا يرد')),ms);p.then(x=>{clearTimeout(t);ok(x)},e=>{clearTimeout(t);no(e)})});
const tx1=async(s,m,f)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction(s,m),r=f(t.objectStore(s));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error||Error('التخزين فشل'))})};
const tx=async(s,m,f)=>{try{return await late(tx1(s,m,f),9000)}catch(e){if(e?.name==='QuotaExceededError')throw e;dbp=null;return late(tx1(s,m,f),9000)}};
const kv={get:k=>tx('kv','readonly',s=>s.get(k)),set:(k,v)=>tx('kv','readwrite',s=>{s.put(v,k)})};
// غامق وفاتح: اختيار كل جهاز لوحده
const HT=document.documentElement,modeI=()=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HT.dataset.m==='dark'?'M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 0 0 0-9M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600L19 19M19 5l-1.400 1.400M6.400 17.600L5 19':'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z'}"/></svg>`,modeT=()=>HT.dataset.m==='dark'?'الوضع الفاتح':'الوضع الغامق',modeB=()=>`<button class="md" data-a="mode" aria-label="${modeT()}" title="${modeT()}">${modeI()}</button>`,modeC=()=>{const c=document.querySelector('meta[name=theme-color]');if(c&&!/^#2a/.test(c.content))c.content=HT.dataset.m==='dark'?'#1a1210':'#f8f5f1'};
// الحالة
const D={v:0,p:new Map,o:new Map,s:new Map,e:new Map,cfg:{},q:[],on:navigator.onLine,me:ls.get('me'),dev:ls.get('dev',0),upd(){},net(){},out(){}};
let pend=new Map;
const lkey=x=>[x.id,x.p,x.cl||'',x.sz||''].join('|'),sumL=l=>l.reduce((a,x)=>a+x.p*x.q,0);
// مرتجع جزء من فاتورة: نفس حساب السيرفر بالظبط
function applyRet(s,r,ts){const it=s.it.map(x=>({...x})),back=[];for(const y of r){const x=it.find(x=>lkey(x)===lkey(y));if(!x||x.q<y.q)return s;x.q-=y.q;back.push({...x,q:y.q})}const left=it.filter(x=>x.q>0);if(!left.length)return applyVoid(s,ts);const G=sumL(s.it),a=G?Math.round(sumL(back)*s.t/G):0,t=s.t-a;return{...s,it:left,t,d:sumL(left)-t,rt:[...(s.rt||[]),{ts,a,it:back,u:D.me?.name}]}}
const applyVoid=(s,ts)=>s.void?s:{...s,void:1,rt:[...(s.rt||[]),{ts,a:s.t,all:1,u:D.me?.name}]};
function calc(){pend=new Map;const S=new Map,cur=i=>S.get(i)||D.s.get(i)||D.q.find(x=>x.o.id===i)?.o;const a=(i,n)=>pend.set(i,(pend.get(i)||0)+n);for(const{o}of D.q){if(o.k==='sale')o.it.forEach(x=>a(x.id,-x.q));if(o.k==='adj')a(o.pid,o.dq);if(o.k==='void')cur(o.sale)?.it.forEach(x=>a(x.id,x.q));if(o.k==='ret'){const s=cur(o.sale);if(s){S.set(o.sale,applyRet(s,o.r,o.ts));o.r.forEach(x=>a(x.id,x.q))}}if(o.k==='ost'&&o.st===-1)D.o.get(o.oid)?.it.forEach(x=>a(x.id,x.q))}}
const qty=p=>p.q+(pend.get(p.id)||0);
const products=()=>{const m=new Map(D.p);for(const{o,blob}of D.q)if(o.k==='prod'){const b=m.get(o.pid)||{id:o.pid,code:'—',n:'',c:0,p:0,cost:0,q:0,img:'',ok:1,del:0,v:9e15,bc:'',hc:''};m.set(o.pid,{...b,...o.f,...(blob?{img:'',blob}:{})})}for(const{o}of D.q)if(o.k==='bulk')for(const i of o.ids)if(m.has(i)){const b=m.get(i);m.set(i,o.f.pct?{...b,bp:b.bp||b.p,op:b.op>b.p?b.op:b.p,p:pctP(b.p,o.f.pct)}:o.f.unp?(b.bp?{...b,p:b.bp,op:0,bp:0}:b):{...b,...o.f})}for(const{o}of D.q)if(o.k==='codes'&&m.has(o.pid))m.set(o.pid,{...m.get(o.pid),bc:o.bc,hc:o.hc});return[...m.values()].filter(p=>!p.del).sort((a,b)=>b.v-a.v||b.code-a.code)};
const prod=i=>{const p=D.p.get(i);if(p&&!D.q.some(x=>x.o.pid===i&&(x.o.k==='prod'||x.o.k==='codes')||x.o.k==='bulk'&&x.o.ids.includes(i)))return p;return products().find(p=>p.id===i)};
const sales=()=>{const V=D.q.filter(x=>x.o.k==='void'||x.o.k==='ret').map(x=>x.o),l=[...D.s.values()];for(const{o}of D.q)if(o.k==='sale'&&!D.s.has(o.id))l.push({...o,t:o.t,u:D.me?.name,src:0,void:0,wait:1});return l.map(s=>V.reduce((s,o)=>o.sale!==s.id?s:o.k==='void'?applyVoid(s,o.ts):applyRet(s,o.r,o.ts),s)).sort((a,b)=>b.ts-a.ts)};
const exps=()=>[...D.e.values(),...D.q.filter(x=>x.o.k==='exp'&&!D.e.has(x.o.id)).map(x=>({...x.o,wait:1}))].sort((a,b)=>b.ts-a.ts);
const orders=()=>{const st=new Map(D.q.filter(x=>x.o.k==='ost').map(x=>[x.o.oid,x.o.st]));return[...D.o.values()].map(o=>st.has(o.id)?{...o,st:st.get(o.id)}:o).sort((a,b)=>b.ts-a.ts)};
const find=(l,s,c=-1)=>{s=norm(s);return l.filter(p=>(c<0||p.c===c)&&(!s||(byPx(s,p.c)??(String(p.code).startsWith(s)||norm(p.bc).startsWith(s)||norm(p.hc).startsWith(s)||norm(p.n).includes(s)))))};
async function load(){for(const p of await tx('p','readonly',s=>s.getAll()))D.p.set(p.id,p);const m=await kv.get('m');if(m){D.v=m.v;D.ep=m.ep;D.cfg=m.cfg||{};setCats(D.cfg);m.o.forEach(x=>D.o.set(x.id,x));m.s.forEach(x=>D.s.set(x.id,x));m.e.forEach(x=>D.e.set(x.id,x))}
 D.q=await tx('q','readonly',s=>s.getAll());for(const x of D.q)if(x.pic)x.blob='data:image/jpeg;base64,'+x.pic.s;calc()}
async function push(o,pic){o={id:uid(),ts:Date.now(),...o};const r={o,...(pic?{pic}:{})};r.n=await tx('q','readwrite',s=>s.add(r));if(pic)r.blob='data:image/jpeg;base64,'+pic.s;D.q.push(r);calc();D.upd();tick();return o}
const rm=async l=>{if(!l.length)return;await tx('q','readwrite',s=>{l.forEach(x=>s.delete(x.n))});D.q=D.q.filter(x=>!l.includes(x));calc()};
let busy=null,again=0,since=0;
// لو الرفع واقف من زمان أو التطبيق كان في الخلفية: الغي القديم وابدأ من جديد. كل عملية ليها رقم، فمش هتتسجل مرتين
const wake=()=>{flying.forEach(c=>c.abort());setTimeout(tick,400)};
let hid=0;
const tick=()=>{if(busy){if(Date.now()-since>90000)flying.forEach(c=>c.abort());again=1;return busy}since=Date.now();return busy=(async()=>{await null; // لازم: من غيرها الخروج المبكر بيسيب busy مقفولة للأبد والرفع يقف
 const t0=D.on;let ch=0;try{if(!D.me||!ls.get('tok'))return;
  const done=[];
  while(1){const w=D.q.filter(x=>!done.includes(x));if(!w.length)break;let b=[];
   if(w[0].pic&&!w[0].o.f.img){const x=w[0];const r=await call(`img?id=${x.o.id}&n=${x.pic.s.length}`,x.pic.s+x.pic.l,{ms:75000,raw:1});x.o.f.img=r.img;await tx('q','readwrite',s=>{const{blob,...y}=x;s.put(y)});b=[x]}
   else{for(const x of w){if(b.length===20||(x.pic&&!x.o.f.img))break;b.push(x)}}
   const r=await call('ops',b.map(x=>x.o),{ms:40000});if(!Array.isArray(r)||r.length!==b.length)throw new ApiErr('رد غير مكتمل من السيرفر',502);const bad=[];r.forEach((y,i)=>{if(y.ok)done.push(b[i]);else{bad.push(b[i]);toast((b[i].o.k==='sale'?'فاتورة '+b[i].o.no+': ':'')+y.err)}});if(bad.length){const f=(await kv.get('bad'))||[];await kv.set('bad',[...f,...bad.map((x,i)=>({o:x.o,at:Date.now()}))].slice(-50));await rm(bad)}ch=1;D.net()}
  let r;do{r=await call('sync?v='+D.v);if(r.p.length||r.o.length||r.s.length||r.e.length||r.v!==D.v||done.length)ch=1;const fresh=r.o.filter(o=>o.st===0&&!D.o.has(o.id));
   // صاحب المحل صفّر الحسابات: امسح الفواتير والوردية القديمة من الجهاز ده كمان
   if((r.ep||0)!==(D.ep||0)){D.s.clear();D.o.clear();D.e.clear();const w=ls.get('shift');if(w&&w.a<r.ep)ls.del('shift');if(D.ep!=null)ls.set('no',1000);ch=1}D.ep=r.ep||0;
   r.p.forEach(p=>D.p.set(p.id,p));r.o.forEach(o=>D.o.set(o.id,{...o,it:JSON.parse(o.it)}));r.s.forEach(s=>D.s.set(s.id,{...s,it:JSON.parse(s.it),rt:JSON.parse(s.rt||'[]')}));r.e.forEach(e=>D.e.set(e.id,e));D.cfg=r.cfg;setCats(D.cfg);D.v=r.v;
   if(r.p.length)await tx('p','readwrite',s=>{r.p.forEach(p=>s.put(p))});if(fresh.length&&D.ready)D.onOrder?.(fresh)}while(r.more);
  if(ch){const old=Date.now()-3*864e5;for(const m of[D.s,D.e])for(const[k,x]of m)if(x.ts<old)m.delete(k);for(const[k,x]of D.o)if((x.st<0||x.st>2)&&x.ts<old)D.o.delete(k);
   await kv.set('m',{v:D.v,ep:D.ep,cfg:D.cfg,o:[...D.o.values()],s:[...D.s.values()],e:[...D.e.values()]})}
  await rm(done);D.on=true;D.ready=1;D.err=''}
 catch(e){if(e.s===401){ls.del('tok');kv.set('auth',null).catch(()=>{});D.out(e.message)}else{D.on=false;D.err=e.message||String(e)}if(!(e instanceof ApiErr))console.error(e)}
 finally{busy=null;D.net();if(ch||t0!==D.on)D.upd();if(again){again=0;if(D.on)tick()}}})()};
async function enter(r){const same=ls.get('last')===r.me.u;if(!same){await tx('p','readwrite',s=>{s.clear()});await tx('kv','readwrite',s=>{s.clear()});D.p.clear();D.o.clear();D.s.clear();D.e.clear();D.v=0;D.ep=undefined}ls.set('last',r.me.u);ls.set('tok',r.tok);ls.set('me',r.me);if(!same||!ls.get('dev'))ls.set('dev',r.dev);D.me=r.me;D.dev=ls.get('dev');D.ready=0;await kv.set('auth',{tok:r.tok,me:r.me,dev:D.dev}).catch(()=>{})}
async function leave(){if(D.q.length)return toast(`فيه ${D.q.length} عملية لم تُرفع بعد. وصّل النت الأول ثم اخرج.`);call('logout',{}).catch(()=>{});ls.del('tok');ls.del('me');await kv.set('auth',null).catch(()=>{});D.me=null;shut();D.out()}
// الدخول مرة واحدة: محفوظ في مكانين على الجهاز، ولو واحد اتمسح يرجع من التاني
async function remember(){if(ls.get('tok')&&ls.get('me')){D.me=ls.get('me');kv.set('auth',{tok:ls.get('tok'),me:D.me,dev:ls.get('dev')}).catch(()=>{});return}const a=await kv.get('auth').catch(()=>null);if(a?.tok){ls.set('tok',a.tok);ls.set('me',a.me);ls.set('dev',a.dev);ls.set('last',a.me.u);D.me=a.me;D.dev=a.dev}}
// تصغير الصورة على الجهاز: نسخة صغيرة للعرض ونسخة كبيرة للتفاصيل
async function shrink(f){const u=URL.createObjectURL(f);try{const m=new Image();m.src=u;await m.decode();const mk=(w,q)=>{const k=Math.min(1,w/Math.max(m.naturalWidth,m.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(m.naturalWidth*k);c.height=Math.round(m.naturalHeight*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(m,0,0,c.width,c.height);const d=c.toDataURL('image/jpeg',q).split(',')[1];c.width=c.height=0;return d};let l=mk(1000,.78);if(l.length>3e5)l=mk(900,.62);return{s:mk(340,.7),l}}finally{URL.revokeObjectURL(u)}}
// واجهة مشتركة
let tt;function toast(t){const e=$('#toast');e.textContent=t;e.className='on';clearTimeout(tt);tt=setTimeout(()=>e.className='',3800)}
function sheet(x,cls=''){const s=$('#sheet');s.hidden=false;s.innerHTML=`<div class="bk" data-a="shut"></div><div class="pn ${cls}" role="dialog" aria-modal="true"><button class="x" data-a="shut" aria-label="إغلاق">×</button>${x}</div>`;document.documentElement.style.overflow='hidden'}
function shut(){$('#sheet').hidden=true;$('#sheet').innerHTML='';document.documentElement.style.overflow=''}
const ios=new Map;function page(h,list,tpl,empty){ios.get(h.id)?.disconnect();let i=0;h.innerHTML='';const more=()=>{h.querySelector('.sen')?.remove();h.insertAdjacentHTML('beforeend',list.slice(i,i+30).map(tpl).join(''));i+=30;if(i<list.length){const s=document.createElement('div');s.className='sen';h.append(s);io.observe(s)}};const io=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting))more()},{rootMargin:'800px'});ios.set(h.id,io);if(!list.length)h.innerHTML=empty?`<p class="mt">${empty}</p>`:'';else more()}
const press=b=>$$('button',b.parentNode).forEach(x=>x.setAttribute('aria-pressed',x===b));
function sure(b,f){if(b.dataset.y)return f();b.dataset.y=1;const t=b.textContent;b.textContent='اضغط للتأكيد';setTimeout(()=>{if(b.isConnected){delete b.dataset.y;b.textContent=t}},3500)}
const A={shut};document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&A[b.dataset.a])A[b.dataset.a](b.dataset.i,b,e)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden)shut()});
const F={};document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,b=$('button:not([type=button])',f);if(!F[f.dataset.f]||f.dataset.w)return;f.dataset.w=1;if(b)b.disabled=true;try{await F[f.dataset.f](Object.fromEntries(new FormData(f)),f)}catch(x){const m=$('.err',f);m?m.textContent=x.message:toast(x.message)}finally{delete f.dataset.w;if(b)b.disabled=false}});
A.me=()=>sheet(`<h2>${esc(D.me.name)}</h2><p>حسابك محفوظ على الجهاز ده، ومش محتاج تسجّل دخول كل مرة.</p><button class="gold big" style="margin-top:16px" data-a="shut">رجوع</button>${updH()}<button style="width:100%;margin-top:10px;color:#b3132c" data-a="out">تسجيل الخروج من الحساب</button>`);A.out=(i,b)=>sure(b,leave);
const netHtml=()=>{const w=D.q.length;return`<button class="net ${!D.on?'off':w?'q':''}" data-a="net">${!D.on?(w?`من غير نت، ${w} في الانتظار`:'من غير نت'):w?`يُرفع ${w}`:'متصل'}</button>`};A.net=()=>{wake();toast(!D.on?`${D.err||'مفيش نت'}. بيحاول تاني دلوقتي.`:D.q.length?`بيترفع دلوقتي، فاضل ${D.q.length}. سيب التطبيق مفتوح.`:'كله اترفع ومتسجل على السيرفر.')};
// الدخول
let setup=false;async function loginView(msg=''){const v=$('#v');v.className='';$('#top')?.replaceChildren();const need=!API();setup=false;if(!need)try{setup=(await call('state',undefined,{pub:1})).setup}catch(e){if(!msg)msg=e.message}
 v.innerHTML=`<div class="login"><form data-f="login"><b class="lg">تاج</b>${setup?'<p>أول تشغيل: اعمل الحساب الرئيسي. احفظ كلمة السر كويس.</p>':''}${need||DESK?`<label>رابط السيرفر<input name="api" type="url" dir="ltr" placeholder="https://taj.xxxx.workers.dev" value="${esc(API())}" ${need?'required':''}></label>`:''}${setup?'<label>اسمك<input name="name" required></label>':''}<label>اسم المستخدم<input name="u" dir="ltr" autocapitalize="none" autocomplete="username" required placeholder="بالإنجليزي"></label><label>كلمة السر<input name="pw" type="password" dir="ltr" autocomplete="${setup?'new-password':'current-password'}" minlength="${setup?8:1}" required></label><p class="err" role="alert">${esc(msg)}</p><button class="gold big">${setup?'أنشئ الحساب الرئيسي':'دخول'}</button></form></div>`}
F.login=async d=>{if(d.api){const a=new URL(d.api);if(a.protocol!=='https:'&&a.hostname!=='localhost')throw Error('الرابط لازم يبدأ بـ https');const ch=a.origin!==API();ls.set('api',a.origin);if(ch){const s=(await call('state',undefined,{pub:1})).setup;if(s!==setup)return loginView()}}
 const key=await derive(d.u,d.pw),r=await call(setup?'setup':'login',{u:d.u,name:d.name,key},{pub:1});if(D.q.length&&ls.get('last')!==r.me.u)throw Error(`فيه ${D.q.length} عملية لم تُرفع من حساب ${ls.get('last')}. ادخل بيه الأول.`);await enter(r);await start()};
A.mode=()=>{HT.dataset.m=HT.dataset.m==='dark'?'light':'dark';ls.set('mode-'+HT.dataset.app,HT.dataset.m);$$('[data-a=mode]').forEach(b=>{b.innerHTML=modeI();b.title=modeT();b.setAttribute('aria-label',modeT())});modeC()};modeC();
// التحديث: البرنامج والتطبيقات بيدوّروا لوحدهم، ويتحدّثوا وهم فاضيين. البيانات والدخول ما بيتأثروش
const UPD={ready:0,at:0};let acted=Date.now();for(const e of['pointerdown','keydown','input'])document.addEventListener(e,()=>acted=Date.now(),true);
UPD.check=async()=>{UPD.at=Date.now();if(DESK){if(!DESK.update)return{old:1};const r=await DESK.update();UPD.ready=r.ready;return r}const r=await fetch(`../app.json?t=${Date.now()}`,{cache:'no-store'});if(!r.ok)throw Error('مفيش رد');const v=(await r.json()).v;UPD.ready=v>VER?v:0;return{ready:UPD.ready}};
UPD.go=()=>{ls.set('upd',{v:UPD.ready,at:Date.now()});DESK?DESK.apply():location.reload()};
UPD.auto=()=>{const l=ls.get('upd');if(UPD.ready&&!(l&&l.v===UPD.ready&&Date.now()-l.at<9e5)&&$('#sheet').hidden&&Date.now()-acted>20000&&!D.q.length&&(!D.idle||D.idle())&&D.me)UPD.go()};
UPD.poll=()=>{if(Date.now()-UPD.at>9e4&&!document.hidden)UPD.check().catch(()=>{});UPD.auto()};
// تحديث البرنامج نفسه (ملف ويندوز): بينزل من جوّه البرنامج، ويتأكد إنه وصل سليم. من نسخة 4 بيتركّب ويفتح لوحده
UPD.shell=DESK?DESK.shell||(DESK.labels?3:DESK.update?2:1):0;UPD.ex=null;UPD.exL=async()=>{const x=(await(await fetch('../app.json',{cache:'no-store'})).json()).setup;UPD.ex=DESK&&x&&x.shell>UPD.shell?x:null;$$('.exb').forEach(e=>e.outerHTML=exH())};if(DESK)UPD.exL().catch(()=>{});
const exH=()=>`<div class="exb">${UPD.ex?`<p style="margin:10px 0">البرنامج نفسه له تحديث، ومن غيره الملصقات مش هتطبع صح. بياناتك هتفضل زي ما هي.</p><button class="gold big" data-a="exg">نزّل تحديث البرنامج</button>`:''}</div>`;
A.exg=async(i,b)=>{const x=UPD.ex;if(!x||UPD.busy)return;UPD.busy=1;b.disabled=true;const pr=n=>{const e=$('[data-a=exg]');if(e){e.disabled=true;e.textContent=`بينزل ${Math.floor(n*100)}%`}};pr(0);try{
 if(DESK.setup){DESK.onSetup(pr);const r=await DESK.setup();if(!r.ok)throw Error(r.err);return}
 const r=await fetch(x.url,{cache:'no-store'});if(!r.ok)throw Error('السيرفر ما ردش');const rd=r.body.getReader(),c=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;c.push(value);n+=value.length;pr(Math.min(1,n/x.size))}
 const bl=new Blob(c,{type:'application/octet-stream'}),h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await bl.arrayBuffer()))].map(v=>v.toString(16).padStart(2,'0')).join('');if(h!==x.sha)throw Error('الملف وصل ناقص. جرّب تاني');
 const a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download='Taj-Cashier-Setup.exe';a.click();sheet(`<h2>التحديث نزل</h2><p style="margin:10px 0">1. هيسألك تحفظه فين: اختار سطح المكتب، واحفظ.</p><p style="margin:10px 0">2. دوس مرتين على الملف <bdi>Taj-Cashier-Setup.exe</bdi>. البرنامج هيقفل ويتحدّث ويفتح تاني.</p><p style="margin:10px 0">دي آخر مرة تعمل كده. بعدها كله من الزرار.</p><button class="gold big" data-a="shut">تمام</button>`)
 }catch(e){toast('التحديث ما نزلش: '+e.message)}finally{UPD.busy=0;$$('.exb').forEach(e=>e.outerHTML=exH())}};
const updH=()=>`<p class="cnt">النسخة ${verS}${DESK?`، وبرنامج الكمبيوتر رقم ${UPD.shell}`:''}. البرنامج بيتحدّث لوحده وانت مش شغال عليه.</p><button class="ghost2" data-a="upd">دوّر على تحديث دلوقتي</button>${DESK?exH():''}`;
A.upd=async(i,b)=>{if(UPD.ready)return UPD.go();const t=b.textContent;b.disabled=true;b.textContent='بيدوّر…';try{const r=await UPD.check();if(r.need)toast('التحديث ده محتاج ملف تثبيت جديد.');else if(UPD.ready){toast('نزل تحديث. بيتركّب…');return setTimeout(UPD.go,900)}else toast(`معاك آخر نسخة (${verS})`)}catch{toast('ما قدرش يوصل للتحديثات. اتأكد من النت.')}finally{b.disabled=false;b.textContent=t}};
let start;async function run(app){D.out=m=>loginView(m||'');start=app;await load();await remember();if(D.me&&ls.get('tok'))app();else loginView();addEventListener('online',tick);document.addEventListener('visibilitychange',()=>{if(document.hidden){hid=Date.now();return}busy&&hid&&Date.now()-hid>1500?wake():tick()});addEventListener('pageshow',e=>{if(e.persisted)wake()});setInterval(()=>{if(!document.hidden||DESK)tick()},10000);DESK?.ok?.();const l=ls.get('upd');if(l&&l.v===VER&&!l.t){ls.set('upd',{...l,t:1});toast(`البرنامج اتحدّث للنسخة ${verS}`)}setTimeout(UPD.poll,4000);setInterval(UPD.poll,15000);navigator.storage?.persist?.();if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)&&!DESK)navigator.serviceWorker.register(window.SW||'../sw.js').catch(()=>{})}
