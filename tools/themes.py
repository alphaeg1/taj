# ألوان الموقع المرقّمة: بيولّد docs/themes.css وخامة الخشب لكل لون
from pathlib import Path;from PIL import Image;import numpy as np
D=Path(__file__).parent.parent/'docs'
rgb=lambda h:[int(h[i:i+2],16) for i in(1,3,5)];mix=lambda a,b,t:'#%02x%02x%02x'%tuple(round(x+(y-x)*t) for x,y in zip(rgb(a),rgb(b)))
def lum(h):return sum(w*(c/12.92 if c<=.03928 else((c+.055)/1.055)**2.4) for w,c in zip((.2126,.7152,.0722),[v/255 for v in rgb(h)]))
cr=lambda a,b:(max(lum(a),lum(b))+.05)/(min(lum(a),lum(b))+.05)
def fit(c,bg,to,m=4.6):
    t=0
    while cr(c,bg)<m and t<1:t+=.05;c=mix(c,to,.08)
    return c
W='#ffffff'
T={ # رقم: اسم، أغمق خلفية، لون وسط، دهبي، دهبي فاتح، الراس، خشب (غامق، أساسي، فاتح)، الباب، ظل الباب، خلفية الدخلة، الوضع
1:('إسبريسو ودهبي','#1a1210','#6d4a3a','#c8a867','#e6d3a3','#211411',None,'#f6f1e8','#ebe3d5','#211411','dark'),
2:('أسود ملكي ودهبي','#0c0c0d','#515156','#d4af61','#eed9a2','#111112',('#0b0a0b','#1d1c1e','#2b2a2d'),'#19191b','#101011','#040404','dark'),
3:('نبيتي غامق ودهبي','#120509','#652431','#d6ae6c','#f0d7a8','#1d070d',('#200409','#3b0c16','#521621'),'#4a0f1b','#3a0b14','#0e0306','dark'),
4:('كحلي ودهبي','#0a1120','#3b5685','#d3b06e','#efdcae','#0d1830',('#0a1530','#162a4f','#213a69'),'#182c55','#122245','#060b17','dark'),
5:('كريمي ودهبي','#1c1611','#857660','#b98f3e','#e9d6a6','#fbf5e6',('#d9caa8','#f1e7cf','#faf4e5'),'#fbf5e6','#f2e8d2','#150e09','light'),
6:('جرافيت وروز جولد','#151517','#5c5c64','#d9a48f','#f2d2c5','#1c1c1f',('#17171a','#2c2c31','#3d3d44'),'#313137','#27272b','#0f0f11','dark'),
7:('برقوقي ودهبي','#160c1b','#66427c','#d8b574','#f1dfb3','#211230',('#1e0c2b','#3a1f4e','#512f69'),'#47275f','#3a1e4f','#10071a','dark'),
8:('فضي لؤلؤي ودهبي','#17191d','#7d8592','#c4a157','#ecdcb0','#272a31',('#1d2026','#343842','#484d59'),'#eef0f2','#dfe2e6','#1b1d22','light'),
9:('ماهوجني محمر ودهبي','#190a07','#86402b','#d3a355','#f0d7a3','#2b0f0a',('#360f08','#64200f','#84331b'),'#6a2414','#551a0d','#110604','dark'),
10:('خشب ورد وروز جولد','#170b0b','#7c423d','#dcab82','#f5d9c2','#271111',('#2c0f0f','#532221','#6e3532'),'#562220','#451a19','#100707','dark'),
11:('خشب جوز ودهبي','#170d09','#82543d','#cfa45f','#edd7a8','#27160f',('#2e180f','#562f1e','#73432d'),'#5a3322','#47271a','#100805','dark'),
12:('كرز دافي ودهبي','#1b0e07','#965430','#e0b160','#f5dfae','#381809',('#491c0b','#743416','#904923'),'#7d3a1b','#652d13','#120804','dark')}
out=['/* مولّد من tools/themes.py */'];meta={}
for n,(name,B,M,G,L,bar,wood,d1,d2,ib,pref) in T.items():
    lb=lum(bar)>.5;q=f'html[data-app=site][data-t="{n}"]';v=lambda d:';'.join(f'--{k}:{x}' for k,x in d.items())
    base=dict(g=G,gl=L,bar=bar,barT='#3a332d' if lb else '#efe9e2',barG=mix(G,'#5a3d00',.35) if lb else G,barI='#0000000d' if lb else '#ffffff12',barP='#6d645c' if lb else mix(M,W,.62),b9=bar if not lb else '#2a2622',
      ht='#2b2420' if lb else mix(L,W,.3),hp='#4f4740' if lb else mix(M,W,.8),gm='#f6ecd6' if lb else mix(B,M,.22),gt='#2b2420' if lb else mix(L,W,.25),gp='#5f564e' if lb else mix(M,W,.7),mn=mix(L,G,.3) if lb else mix(B,M,.6),
      ib=ib,il=G,it=fit(G,d1,'#000000' if lum(d1)>.4 else W,4.5),iS=mix(ib,'#000000',.62) if lum(ib)>.5 else mix(M,W,.7),d1=d1,d2=d2,wdf=(wood or (0,'#43221a'))[1])
    if wood:base['wd']=f'{wood[1]} url(icons/wood-{n}.webp) 50% 0/520px auto'
    tx=mix(B,'#000000',.1);s1='#fdf9ef' if n==5 else mix(W,M,.05)
    light=dict(s1=s1,w='#f8f1e0' if n==5 else W,w2=W,im=mix(W,M,.13),s2=mix(W,M,.22),s5=fit(mix(M,B,.15),s1,'#000000'),tx=tx,tx2=mix(tx,M,.35),kg=fit(mix(G,'#5a2f00',.45),s1,'#000000',5),b5=fit(mix(G,'#5a2f00',.45),s1,'#000000',5))
    w=mix(B,M,.13);dark=dict(s1=B,w=w,w2=mix(B,M,.2),im=mix(B,M,.3),s2=mix(B,M,.45),s5=fit(mix(M,W,.5),w,W,5),tx='#f7f4ef',tx2=mix(M,W,.78),kg=mix(G,L,.35),b5=mix(G,L,.35),b9=bar if not lb else '#1f1f22')
    if lb:dark|=dict(bar='#1f1f22',barT='#efe9e2',barG=G,barI='#ffffff12',barP='#b9b5b0',gm='#26262a',gt=L,gp='#c9c5bf',mn='#45454b')
    for a,b,k in((light['tx'],s1,'tx'),(dark['s5'],w,'s5d'),(light['s5'],s1,'s5'),(light['kg'],s1,'kg'),(dark['kg'],w,'kgd'),(base['ht'],(wood or('#5a2f23',0,'#5a2f23'))[2 if not lb else 0],'ht'),(base['hp'],(wood or('#5a2f23',0,'#5a2f23'))[2 if not lb else 0],'hp'),(base['gp'],base['gm'],'gp'),('#241510',G,'btn')):
        if cr(a,b)<4.5:print(n,k,round(cr(a,b),2))
    out+=[f'{q}{{{v(base)};{v(light)}}}',f'{q}[data-m=dark]{{{v(dark)}}}'];meta[n]=[name,bar,G,d1 if n not in(1,) else '#43221a',pref]
    if wood:
        a=np.asarray(Image.open(D/'icons/desk-wood.webp').convert('L')).astype(float);lo,hi=np.percentile(a,[2,98]);t=np.clip((a-lo)/(hi-lo),0,1)[...,None];c=[np.array(rgb(h),float) for h in wood]
        o=np.where(t<.55,c[0]+(c[1]-c[0])*(t/.55),c[1]+(c[2]-c[1])*((t-.55)/.45));Image.fromarray(np.clip(o,0,255).astype('uint8')).save(D/f'icons/wood-{n}.webp',quality=70,method=6)
(D/'themes.css').write_text('\n'.join(out)+'\n')
import json;print(json.dumps(meta,ensure_ascii=False))
