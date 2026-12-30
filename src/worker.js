import { NC, NMS, NPX } from './names.js';
// سيرفر تاج: مخزن واحد يقرأ منه الموقع والكاشير وتطبيق المخزن
const SHARD_MAX = 470e6, DAY_REQ = 1e5;
const H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'x-content-type-options': 'nosniff' };
const json = (o, s = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status: s, headers: { ...H, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
class E extends Error { constructor(m, s = 400) { super(m); this.s = s } }
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const rid = (n = 16) => hex(crypto.getRandomValues(new Uint8Array(n)));
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
const dayOf = ts => fmt.format(new Date(ts));
const int = (x, lo = 0, hi = 1e7) => { const n = Math.round(Number(x)); if (!Number.isFinite(n) || n < lo || n > hi) throw new E('رقم غير صحيح'); return n };
const str = (x, n = 120) => String(x ?? '').trim().slice(0, n);
const okId = x => { if (!/^[\w-]{6,60}$/.test(x || '')) throw new E('معرّف غير صحيح'); return x };

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, x TEXT)`,
  `CREATE TABLE IF NOT EXISTS seq(i INTEGER PRIMARY KEY, v INTEGER, code INTEGER, ono INTEGER, dev INTEGER)`,
  `INSERT OR IGNORE INTO seq VALUES(1,1,10000,500,0)`,
  `CREATE TABLE IF NOT EXISTS users(u TEXT PRIMARY KEY, name TEXT, role TEXT, salt TEXT, hash TEXT, ok INTEGER)`,
  `CREATE TABLE IF NOT EXISTS sess(t TEXT PRIMARY KEY, u TEXT, exp INTEGER)`,
  `CREATE TABLE IF NOT EXISTS prods(id TEXT PRIMARY KEY, code INTEGER, n TEXT, c INTEGER, p INTEGER, cost INTEGER, q INTEGER, img TEXT, ok INTEGER, del INTEGER, v INTEGER, ts INTEGER)`,
  `CREATE INDEX IF NOT EXISTS prods_v ON prods(v)`,
  `CREATE TABLE IF NOT EXISTS sales(id TEXT PRIMARY KEY, no TEXT, ts INTEGER, day TEXT, it TEXT, t INTEGER, d INTEGER, cost INTEGER, pay INTEGER, src INTEGER, ph TEXT, u TEXT, void INTEGER, v INTEGER)`,
  `CREATE INDEX IF NOT EXISTS sales_v ON sales(v)`,
  `CREATE TABLE IF NOT EXISTS exp(id TEXT PRIMARY KEY, ts INTEGER, day TEXT, t TEXT, a INTEGER, u TEXT, v INTEGER)`,
  `CREATE INDEX IF NOT EXISTS exp_v ON exp(v)`,
  `CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, no INTEGER, ts INTEGER, name TEXT, ph TEXT, ad TEXT, ship INTEGER, note TEXT, it TEXT, t INTEGER, st INTEGER, v INTEGER)`,
  `CREATE INDEX IF NOT EXISTS orders_v ON orders(v)`,
  `CREATE INDEX IF NOT EXISTS orders_ph ON orders(ph,st)`,
  `CREATE TABLE IF NOT EXISTS moves(id INTEGER PRIMARY KEY, pid TEXT, dq INTEGER, why TEXT, u TEXT, ts INTEGER)`,
  `CREATE TABLE IF NOT EXISTS shifts(id TEXT PRIMARY KEY, a INTEGER, b INTEGER, x TEXT, u TEXT)`,
  `CREATE TABLE IF NOT EXISTS daily(day TEXT PRIMARY KEY, s INTEGER, c INTEGER, n INTEGER, e INTEGER)`,
  `CREATE TABLE IF NOT EXISTS dcat(day TEXT, c INTEGER, s INTEGER, PRIMARY KEY(day,c))`,
  `CREATE TABLE IF NOT EXISTS ops(id TEXT PRIMARY KEY)`,
  `CREATE TABLE IF NOT EXISTS guard(x INTEGER NOT NULL CHECK(x>=0))`,
  `CREATE TABLE IF NOT EXISTS store(n INTEGER PRIMARY KEY, bytes INTEGER, cnt INTEGER)`,
  `CREATE TABLE IF NOT EXISTS rl(k TEXT PRIMARY KEY, n INTEGER, exp INTEGER)`,
  `CREATE TABLE IF NOT EXISTS use(day TEXT PRIMARY KEY, n INTEGER)`,
];
const ADD = [`ALTER TABLE prods ADD COLUMN bp INTEGER DEFAULT 0`, `ALTER TABLE prods ADD COLUMN bo INTEGER DEFAULT 0`, `ALTER TABLE prods ADD COLUMN op INTEGER DEFAULT 0`, `ALTER TABLE prods ADD COLUMN bc TEXT DEFAULT ''`, `ALTER TABLE prods ADD COLUMN hc TEXT DEFAULT ''`, `ALTER TABLE prods ADD COLUMN cl INTEGER DEFAULT 0`, `ALTER TABLE sales ADD COLUMN rt TEXT DEFAULT '[]'`, `ALTER TABLE prods ADD COLUMN z INTEGER DEFAULT 0`, `CREATE INDEX IF NOT EXISTS orders_st ON orders(st)`, `CREATE INDEX IF NOT EXISTS prods_bc ON prods(bc)`, `CREATE INDEX IF NOT EXISTS prods_hc ON prods(hc)`];
const build = async env => { await env.DB.batch(SCHEMA.map(q => env.DB.prepare(q))); for (const q of ADD) await env.DB.prepare(q).run().catch(e => { if (!/duplicate column/i.test(e.message)) throw e }) }; // الجداول بتتعمل أول مرة بس

// عدّاد الطلبات اليومي: بيتجمّع في الذاكرة ويتكتب كل 25 طلب
let hits = 0;
const count = (env, ctx) => { if (++hits >= 25) { const n = hits; hits = 0; ctx.waitUntil(env.DB.prepare('INSERT INTO use VALUES(?,?) ON CONFLICT(day) DO UPDATE SET n=n+excluded.n').bind(new Date().toISOString().slice(0, 10), n).run().catch(() => {})) } };

async function limit(env, k, max, sec) {
  const now = Math.floor(Date.now() / 1000), key = await sha(k);
  const r = await env.DB.prepare(`INSERT INTO rl VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN exp<?3 THEN 1 ELSE n+1 END, exp=CASE WHEN exp<?3 THEN ?2 ELSE exp END RETURNING n`).bind(key, now + sec, now).first();
  if (r.n > max) throw new E('محاولات كثيرة. انتظر قليلًا ثم جرّب من جديد.', 429);
}
async function who(req, env, ...roles) {
  const t = (req.headers.get('authorization') || '').slice(7); if (!t) throw new E('سجّل الدخول أولًا', 401);
  const r = await env.DB.prepare('SELECT u.u,u.name,u.role,s.exp FROM sess s JOIN users u ON u.u=s.u WHERE s.t=? AND s.exp>? AND u.ok=1').bind(await sha(t), Date.now()).first();
  if (!r) throw new E('انتهى الدخول. سجّل من جديد.', 401);
  if (r.exp < Date.now() + 300 * 864e5) await env.DB.prepare('UPDATE sess SET exp=? WHERE t=?').bind(Date.now() + 365 * 864e5, await sha(t)).run(); // طول ما الجهاز بيستخدم، الدخول بيتجدد
  if (roles.length && !roles.includes(r.role)) throw new E('حسابك لا يسمح بهذه العملية', 403);
  return r;
}
async function session(env, u) {
  const t = rid(32), r = await env.DB.batch([env.DB.prepare('INSERT INTO sess VALUES(?,?,?)').bind(await sha(t), u.u, Date.now() + 365 * 864e5), env.DB.prepare('DELETE FROM sess WHERE exp<?').bind(Date.now()), env.DB.prepare('UPDATE seq SET dev=dev+1 RETURNING dev')]);
  return { tok: t, me: { u: u.u, name: u.name, role: u.role }, dev: r[2].results[0].dev };
}
const okKey = k => { if (!/^[0-9a-f]{64}$/.test(k || '')) throw new E('كلمة السر غير صحيحة'); return k };
const okUser = u => { u = str(u, 30).toLowerCase(); if (!/^[a-z0-9._-]{3,30}$/.test(u)) throw new E('اسم المستخدم حروف إنجليزية وأرقام، 3 على الأقل'); return u };
async function putUser(env, b, role) { const salt = rid(); return env.DB.prepare('INSERT INTO users VALUES(?,?,?,?,?,1) ON CONFLICT(u) DO UPDATE SET name=excluded.name,role=excluded.role,salt=excluded.salt,hash=excluded.hash,ok=1').bind(okUser(b.u), str(b.name, 40) || okUser(b.u), role, salt, await sha(salt + okKey(b.key))) }

const bump = db => db.prepare('UPDATE seq SET v=v+1');
const V = '(SELECT v FROM seq)';
const isDup = e => /UNIQUE constraint failed: ops\.id/.test(e.message + (e.cause?.message || ''));
const isGuard = e => /constraint failed: (guard|x)/i.test(e.message + (e.cause?.message || ''));

// الصف العام للعميل: من غير تكلفة ومن غير العدد الحقيقي فوق 9
const PUB = `json_array(id,code,n,c,p,CASE WHEN ok=1 AND del=0 THEN max(0,min(q,9)) ELSE 0 END,img,cl,hc,CASE WHEN op>p THEN op ELSE 0 END)`;
async function cat(env, since) {
  const db = env.DB, q = () => db.batch([
    db.prepare(`SELECT x FROM meta WHERE k='cfg'`), db.prepare(`SELECT x FROM meta WHERE k='snapv'`),
    db.prepare(`SELECT ${PUB} j, v FROM prods WHERE v>max(?, coalesce((SELECT CAST(x AS INTEGER) FROM meta WHERE k='snapv'),0)) ORDER BY v LIMIT 301`).bind(since), db.prepare('SELECT v FROM seq')]);
  let r = await q(), sv = r[1].results[0]?.x;
  if (sv == null || r[2].results.length > 300) {
    await db.batch([
      db.prepare(`INSERT OR REPLACE INTO meta SELECT 'snap', json_group_array(json(j)) FROM (SELECT ${PUB} j FROM prods WHERE ok=1 AND del=0 AND q>0 ORDER BY ts DESC)`),
      db.prepare(`INSERT OR REPLACE INTO meta SELECT 'snapv', CAST(v AS TEXT) FROM seq`)]);
    r = await q(); sv = r[1].results[0].x;
  }
  let snap = 'null';
  if (since < +sv) snap = (await db.prepare(`SELECT x FROM meta WHERE k='snap'`).first()).x;
  return `{"v":${r[3].results[0].v},"cfg":${oldSite(r[0].results[0]?.x || '{}')},"snap":${snap},"d":[${r[2].results.map(x => x.j).join(',')}]}`;
}

// نسخة الموقع القديمة (قبل 4.8) ما تعرفش co و hp. بتعرض cfg.note في آخر الصفحة، فبنبعت فيه الشكل. النسخة الجديدة (فيها #clo) ما بتتأثرش
const OLD = 'body:not(:has(#clo)) ', CLOSED = 'الطلبات من الموقع مش متاحة دلوقتي';
function oldSite(x) { const c = JSON.parse(x); if (!c.co && !c.hp) return x; let r = '';
  if (c.hp) r += `${OLD}.it .pc{font-size:0}${OLD}.it .pc>em{font-size:13px}${OLD}:is(.sale,.was,.dl,.sum,.tl[data-i=off],.tl[data-i=low],.gmr span,form[data-f=pick] .gold b,#sheet .ln small){display:none!important}`;
  if (c.co) r += `${OLD}:is(.plus,.nav [data-a=cart],.facts,.ht p,form[data-f=pick],form[data-f=order]){display:none!important}${OLD}.nav{grid-template-columns:repeat(3,1fr)}${OLD}#hm::before,${OLD}#sheet .pn:has(form)::after{content:"${CLOSED}";display:block;padding:12px 16px;text-align:center;font-size:15px;color:var(--kg);background:var(--cd);border:1px solid var(--ln)}${OLD}#sheet .pn:has(form)::after{margin-top:18px;border-radius:4px}`;
  return JSON.stringify({ ...c, note: `<style>${r}</style>` }) }

async function order(req, env) {
  const b = await req.json(), db = env.DB, id = okId(b.id);
  const old = await db.prepare('SELECT no,t,st FROM orders WHERE id=?').bind(id).first(); if (old) return { ok: 1, ...old };
  const name = str(b.name, 60), ph = str(b.ph, 11), ad = str(b.ad, 200), ship = b.ship ? 1 : 0;
  if (name.length < 2) throw new E('اكتب الاسم'); if (!/^01[0125]\d{8}$/.test(ph)) throw new E('رقم الموبايل 11 رقمًا ويبدأ بـ 01'); if (ship && ad.length < 5) throw new E('اكتب عنوان التوصيل');
  const m = new Map(), L = (Array.isArray(b.it) ? b.it : []).slice(0, 30).map(x => ({ id: okId(x.id), q: int(x.q, 1, 10), cl: CLR.includes(x.cl) ? x.cl : '', sz: str(x.sz, 12) })); for (const x of L) m.set(x.id, x.q + (m.get(x.id) || 0));
  if (!m.size) throw new E('السلة فارغة'); if ([...m.values()].reduce((a, c) => a + c, 0) > 20) throw new E('الحد الأقصى 20 قطعة في الطلب الواحد');
  if (JSON.parse((await db.prepare(`SELECT x FROM meta WHERE k='cfg'`).first())?.x || '{}').co) throw new E('الطلبات من الموقع مش متاحة دلوقتي');
  await limit(env, 'o' + (req.headers.get('cf-connecting-ip') || ''), 6, 3600);
  const opn = await db.prepare('SELECT count(*) n FROM orders WHERE ph=? AND st=0').bind(ph).first(); if (opn.n >= 2) throw new E('عندك طلبان لم يتأكدا بعد. انتظر اتصال المحل.');
  const ids = [...m.keys()], rows = (await db.prepare(`SELECT id,code,n,c,p,cost,q,cl,hc FROM prods WHERE ok=1 AND del=0 AND id IN (${ids.map(() => '?')})`).bind(...ids).all()).results;
  const short = ids.filter(i => { const p = rows.find(r => r.id === i); return !p || p.q < m.get(i) });
  if (short.length) return { ok: 0, short: short.map(i => ({ id: i, q: Math.max(0, rows.find(r => r.id === i)?.q || 0) })) };
  for (const x of L) { const r = rows.find(r => r.id === x.id); if (r.cl && x.cl && CLR[r.cl - 1] !== x.cl) throw new E(`«${r.n || r.code}» متاحة ${CLR[r.cl - 1]} بس. احذفها من السلة واختارها من جديد.`) }
  const it = L.map(x => { const r = rows.find(r => r.id === x.id); return { id: r.id, k: r.hc || r.code, n: r.n, c: r.c, p: r.p, q: x.q, ...(x.cl ? { cl: x.cl } : {}), ...(x.sz ? { sz: x.sz } : {}) } }), fee = ship ? JSON.parse((await db.prepare(`SELECT x FROM meta WHERE k='cfg'`).first())?.x || '{}').fee | 0 : 0, t = it.reduce((a, x) => a + x.p * x.q, 0) + fee, ts = Date.now();
  try {
    const r = await db.batch([db.prepare('INSERT INTO ops VALUES(?)').bind(id), bump(db),
      ...ids.flatMap(i => [db.prepare('INSERT INTO guard VALUES((SELECT q-? FROM prods WHERE id=? AND ok=1 AND del=0))').bind(m.get(i), i), db.prepare(`UPDATE prods SET q=q-?, v=${V} WHERE id=?`).bind(m.get(i), i)]),
      db.prepare('DELETE FROM guard'), db.prepare('UPDATE seq SET ono=ono+1 RETURNING ono'),
      db.prepare(`INSERT INTO orders VALUES(?,(SELECT ono FROM seq),?,?,?,?,?,?,?,?,0,${V})`).bind(id, ts, name, ph, ad, ship, str(b.note, 200), JSON.stringify(it), t)]);
    return { ok: 1, no: r[r.length - 2].results[0].ono, t, st: 0 };
  } catch (e) { if (isDup(e)) return { ok: 1, ...(await db.prepare('SELECT no,t,st FROM orders WHERE id=?').bind(id).first()) }; if (isGuard(e)) return { ok: 0, short: ids.map(i => ({ id: i, q: null })) }; throw e }
}

// تسجيل بيع: الفاتورة وخصم المخزن وأرقام اليوم مع بعض، يا كلهم يا ولا حاجة
async function saleStmts(db, s, u, src, stock) {
  const rows = (await db.prepare(`SELECT id,code,hc,n,c,cost FROM prods WHERE id IN (${s.it.map(() => '?')})`).bind(...s.it.map(x => x.id)).all()).results;
  const it = s.it.map(x => { const r = rows.find(r => r.id === x.id); if (!r) throw new E('منتج غير موجود'); return { id: r.id, k: r.hc || r.code, n: r.n, c: r.c, p: x.p, q: x.q, ...(x.cl ? { cl: x.cl } : {}), ...(x.sz ? { sz: x.sz } : {}) } });
  const g = it.reduce((a, x) => a + x.p * x.q, 0), d = Math.min(s.d, g), t = g - d, cost = it.reduce((a, x) => a + rows.find(r => r.id === x.id).cost * x.q, 0), day = dayOf(s.ts);
  return [bump(db), ...(stock ? it.map(x => db.prepare(`UPDATE prods SET q=q-?, v=${V} WHERE id=?`).bind(x.q, x.id)) : []),
    db.prepare(`INSERT INTO sales(id,no,ts,day,it,t,d,cost,pay,src,ph,u,void,v) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,0,${V})`).bind(s.id, s.no, s.ts, day, JSON.stringify(it), t, d, cost, s.pay, src, s.ph, u.name), ...tally(db, day, it, t, cost, g, 1)];
}
const tally = (db, day, it, t, cost, g, k, n = k) => { const c = {}; it.forEach(x => c[x.c] = (c[x.c] || 0) + x.p * x.q);
  return [db.prepare('INSERT INTO daily VALUES(?,?,?,?,0) ON CONFLICT(day) DO UPDATE SET s=s+excluded.s,c=c+excluded.c,n=n+excluded.n').bind(day, t * k, cost * k, n),
    ...Object.entries(c).map(([i, x]) => db.prepare('INSERT INTO dcat VALUES(?,?,?) ON CONFLICT(day,c) DO UPDATE SET s=s+excluded.s').bind(day, +i, Math.round(g ? x * t / g : 0) * k))] };
const CLR = ['Gold', 'Silver'];
// كود القطعة: حرف القسم وبعده رقم بالترتيب. الترتيب هنا زي ترتيب CT في core.js
const BPX = ['R', 'C', 'A', 'E', 'BC', 'ANK', 'T', '', 'K', 'H', 'W', 'B', 'N', 'D', 'T', 'M', 'NM', 'WM', 'DM', 'S', 'DF', 'RFM', 'CF', 'RF'];
const pxOf = async (db, c) => c < BPX.length ? BPX[c] : /\s([A-Z]{1,4})$/.exec(JSON.parse((await db.prepare(`SELECT x FROM meta WHERE k='cfg'`).first())?.x || '{}').cats?.[c - BPX.length] || '')?.[1] || '';
const nextHc = x => x ? `(SELECT '${x}'||(coalesce(max(CAST(substr(hc,${x.length + 1}) AS INTEGER)),0)+1) FROM prods WHERE hc GLOB '${x}[0-9]*')` : `''`;
// مرة واحدة بس: القطع اللي اترفعت قبل الترقيم تاخد أكوادها
let filled = false;
// تسمية وتوزيع «منتجات جديده» مرة واحدة بطلب صاحب المحل. القديم محفوظ في meta.nm1. الاسم أو القسم اللي هو كتبه ما بيتغيّرش
let named = false;
async function nameNew(db) { if (named) return; const m = (await db.prepare(`SELECT (SELECT 1 FROM meta WHERE k='nm1') d,(SELECT x FROM meta WHERE k='cfg') x`).first()); if (m.d) { named = true; return }
  const cats = JSON.parse(m.x || '{}').cats || [], px = c => c < BPX.length ? BPX[c] : /\s([A-Z]{1,4})$/.exec(cats[c - BPX.length] || '')?.[1] || '', ix = x => { for (let i = 0; i < BPX.length + cats.length; i++) if (px(i) === x) return i; return -1 }, nw = ix('NEW'); if (nw < 0) return;
  const rows = (await db.prepare(`SELECT id,code,n,c,hc FROM prods WHERE del=0 AND (n='' OR c=?) ORDER BY code`).bind(nw).all()).results, mx = {}, up = [], old = [];
  for (const { hc } of (await db.prepare(`SELECT hc FROM prods WHERE hc<>''`).all()).results) { const h = /^([A-Z]+)(\d+)$/.exec(hc); if (h) mx[h[1]] = Math.max(mx[h[1]] || 0, +h[2]) }
  for (const p of rows) { const n = p.n || NMS[p.code] || NC[p.code]?.[0] || ''; let c = p.c, hc = p.hc; if (p.c === nw) { const x = NC[p.code]?.[1] || NPX.find(([k]) => n.startsWith(k))?.[1], t = x ? ix(x) : -1; if (t >= 0) { c = t; if (!hc || /^NEW\d+$/.test(hc)) hc = x + (mx[x] = (mx[x] || 0) + 1) } }
    if (n !== p.n || c !== p.c) { up.push({ i: p.id, n, c, h: hc }); old.push([p.id, p.n, p.c, p.hc]) } }
  await db.batch([db.prepare(`INSERT INTO meta VALUES('nm1',?)`).bind(JSON.stringify(old)), bump(db), db.prepare(`UPDATE prods SET n=w.n,c=w.c,hc=w.h,v=${V} FROM (SELECT json_extract(value,'$.i') i,json_extract(value,'$.n') n,json_extract(value,'$.c') c,json_extract(value,'$.h') h FROM json_each(?)) w WHERE prods.id=w.i`).bind(JSON.stringify(up))]).catch(e => { if (!/UNIQUE/.test(e.message)) throw e }); named = true }
async function fill(db) { if (filled) return; if (!(await db.prepare(`SELECT 1 FROM meta WHERE k='hc1'`).first())) { const r = (await db.prepare(`SELECT id,c FROM prods WHERE del=0 AND hc='' ORDER BY code LIMIT 500`).all()).results, a = []; for (const p of r) { const x = await pxOf(db, p.c); if (x) a.push(db.prepare(`UPDATE prods SET hc=${nextHc(x)},v=${V} WHERE id=? AND hc=''`).bind(p.id)) } await db.batch([db.prepare(`INSERT INTO meta VALUES('hc1','1')`), bump(db), ...a]).catch(e => { if (!/UNIQUE/.test(e.message)) throw e }) } filled = true }
// المرتجع مسموح 12 ساعة بس من وقت البيع، وفوقها 5 دقايق لفرق ساعات الأجهزة
const RET_MS = 432e5, inTime = (o, s) => { if (tsOk(o.ts) - s.ts > RET_MS + 3e5) throw new E('فات أكتر من 12 ساعة على الفاتورة، والمرتجع اتقفل') };
const need = (u, ...r) => { if (!r.includes(u.role)) throw new E('حسابك لا يسمح بهذه العملية', 403) };
const tsOk = x => { const n = Number(x), now = Date.now(); return n > now - 90 * 864e5 && n < now + 36e5 ? Math.round(n) : now };
async function op(env, u, o) {
  const db = env.DB, id = okId(o.id), P = (s, ...a) => db.prepare(s).bind(...a); let st, res = {};
  // عملية اتعملت من غير نت قبل التصفير ووصلت بعده: المخزن يتخصم، والفلوس ما ترجعش للحسابات الجديدة
  const before = ['sale', 'exp', 'shift'].includes(o.k) && tsOk(o.k === 'shift' ? o.b : o.ts) < +((await P(`SELECT x FROM meta WHERE k='ep'`).first())?.x || 0);
  if (o.k === 'sale') { need(u, 'owner', 'cashier');
    if (!Array.isArray(o.it) || !o.it.length || o.it.length > 40) throw new E('الفاتورة فارغة أو أكبر من 40 صنفًا');
    st = await saleStmts(db, { id, no: str(o.no, 20), ts: tsOk(o.ts), it: o.it.map(x => ({ id: okId(x.id), p: int(x.p), q: int(x.q, 1, 999) })), d: int(o.d || 0), pay: int(o.pay, 0, 3), ph: str(o.ph, 11) }, u, 0, true) }
  else if (o.k === 'void') { need(u, 'owner', 'cashier'); const s = await P('SELECT * FROM sales WHERE id=?', okId(o.sale)).first(); if (!s) throw new E('الفاتورة غير موجودة'); inTime(o, s); const it = JSON.parse(s.it), g = it.reduce((a, x) => a + x.p * x.q, 0);
    st = [P('INSERT INTO guard VALUES((SELECT CASE void WHEN 0 THEN 1 END FROM sales WHERE id=?))', s.id), P('DELETE FROM guard'), bump(db), P(`UPDATE sales SET void=1,rt=json_insert(coalesce(rt,'[]'),'$[#]',json(?)),v=${V} WHERE id=?`, JSON.stringify({ ts: tsOk(o.ts), a: s.t, all: 1, u: u.name }), s.id), ...it.map(x => P(`UPDATE prods SET q=q+?,v=${V} WHERE id=?`, x.q, x.id)), ...tally(db, s.day, it, s.t, s.cost, g, -1)] }
  else if (o.k === 'ret') { need(u, 'owner', 'cashier'); // مرتجع جزء من الفاتورة. الخصم بيتوزع بنسبة القطع، زي applyRet في core.js
    const s = await P('SELECT * FROM sales WHERE id=?', okId(o.sale)).first(); if (!s) throw new E('الفاتورة غير موجودة'); if (s.void) throw new E('الفاتورة دي مرتجعة بالكامل'); inTime(o, s); if (!Array.isArray(o.r) || !o.r.length || o.r.length > 40) throw new E('اختار القطع المرتجعة');
    const was = JSON.parse(s.it), it = was.map(x => ({ ...x })), key = x => [x.id, x.p, x.cl || '', x.sz || ''].join('|'), back = [];
    for (const y of o.r) { const x = it.find(x => key(x) === key(y)), q = int(y.q, 1, 999); if (!x || x.q < q) throw new E('القطعة دي اترجعت قبل كده'); x.q -= q; back.push({ ...x, q }) }
    const left = it.filter(x => x.q > 0); if (!left.length) return op(env, u, { ...o, k: 'void' });
    const sum = l => l.reduce((a, x) => a + x.p * x.q, 0), G = sum(was), g = sum(back), a = G ? Math.round(g * s.t / G) : 0, t = s.t - a, ids = [...new Set(back.map(x => x.id))];
    const cs = (await P(`SELECT id,cost FROM prods WHERE id IN (${ids.map(() => '?')})`, ...ids).all()).results, cost = Math.min(s.cost, back.reduce((z, x) => z + (cs.find(c => c.id === x.id)?.cost || 0) * x.q, 0));
    st = [P('INSERT INTO guard VALUES((SELECT CASE WHEN void=0 AND it=? THEN 1 END FROM sales WHERE id=?))', s.it, s.id), P('DELETE FROM guard'), bump(db),
      P(`UPDATE sales SET it=?,t=?,d=?,cost=cost-?,rt=json_insert(coalesce(rt,'[]'),'$[#]',json(?)),v=${V} WHERE id=?`, JSON.stringify(left), t, sum(left) - t, cost, JSON.stringify({ ts: tsOk(o.ts), a, it: back, u: u.name }), s.id),
      ...back.map(x => P(`UPDATE prods SET q=q+?,v=${V} WHERE id=?`, x.q, x.id)), ...tally(db, s.day, back, a, cost, g, -1, 0)] }
  else if (o.k === 'exp') { need(u, 'owner', 'cashier'); const ts = tsOk(o.ts), a = int(o.a, 1), day = dayOf(ts);
    st = [bump(db), P(`INSERT INTO exp VALUES(?,?,?,?,?,?,${V})`, id, ts, day, str(o.t, 80), a, u.name), P('INSERT INTO daily VALUES(?,0,0,0,?) ON CONFLICT(day) DO UPDATE SET e=e+excluded.e', day, a)] }
  else if (o.k === 'adj') { need(u, 'owner', 'stock'); const dq = int(o.dq, -99999, 99999); st = [bump(db), P(`UPDATE prods SET q=q+?,v=${V} WHERE id=?`, dq, okId(o.pid)), P('INSERT INTO moves(pid,dq,why,u,ts) VALUES(?,?,?,?,?)', o.pid, dq, str(o.why, 60), u.name, Date.now())] }
  else if (o.k === 'prod') { need(u, 'owner', 'stock'); const pid = okId(o.pid), f = o.f || {}, img = f.img == null ? null : (/^\d+-[\w-]{6,60}$/.test(f.img) ? f.img : ''), old = await P('SELECT img,c,hc FROM prods WHERE id=?', pid).first();
    if (!old) st = [bump(db), P('UPDATE seq SET code=code+1'), P(`INSERT INTO prods(id,code,n,c,p,cost,q,img,ok,del,v,ts,cl,op,hc) VALUES(?,(SELECT code FROM seq),?,?,?,?,?,?,1,0,${V},?,?,?,${nextHc(await pxOf(db, int(f.c || 0, 0, 99)))})`, pid, str(f.n, 80), int(f.c || 0, 0, 99), int(f.p, 1), int(f.cost || 0), int(f.q || 0, 0, 99999), img || '', Date.now(), int(f.cl || 0, 0, 2), int(f.op || 0))];
    else { const set = [], a = []; const S = (k, x) => { set.push(k + '=?'); a.push(x) }; if ('n' in f) S('n', str(f.n, 80)); if ('c' in f) S('c', int(f.c, 0, 99)); if ('cl' in f) S('cl', int(f.cl, 0, 2)); if ('p' in f) { S('p', int(f.p, 1)); S('bp', 0) } if ('op' in f) { S('op', int(f.op)); S('bo', int(f.op)) } if ('cost' in f) S('cost', int(f.cost)); if ('ok' in f) S('ok', f.ok ? 1 : 0); if (img) S('img', img); if ('del' in f) S('del', f.del ? 1 : 0); if (!set.length) return res;
      let nh = ''; if ('c' in f && int(f.c, 0, 99) !== old.c) { const was = await pxOf(db, old.c), x = await pxOf(db, int(f.c, 0, 99)); if (x && x !== was && (!old.hc || new RegExp(`^${was}\\d+$`).test(old.hc))) nh = ',hc=' + nextHc(x) } // نقلها لقسم تاني: تاخد كود القسم الجديد
      st = [bump(db), P(`UPDATE prods SET ${set}${nh},v=${V} WHERE id=?`, ...a, pid)]; if (old.img && ((img && img !== old.img) || f.del)) res.drop = old.img } }
  // نفس التعديل أو المسح على قطع كتير: أوامر قليلة مهما كان العدد، عشان حد الخطة المجانية (50 أمر في الطلب)
  else if (o.k === 'bulk') { need(u, 'owner', 'stock'); if (!Array.isArray(o.ids) || !o.ids.length || o.ids.length > 500) throw new E('اختار من قطعة لـ 500 قطعة'); const f = o.f || {}, ids = JSON.stringify([...new Set(o.ids.map(okId))]), IN = 'id IN (SELECT value FROM json_each(?))', set = [], a = [], S = (k, x) => { set.push(k + '=?'); a.push(x) };
    const rows = (await P(`SELECT id,c,hc,img FROM prods WHERE del=0 AND ${IN} ORDER BY code`, ids).all()).results; if (!rows.length) return res; st = [bump(db)];
    if (f.del) { st.push(P(`UPDATE prods SET del=1,v=${V} WHERE ${IN}`, ids)); res.drops = rows.map(r => r.img).filter(Boolean) }
    // خصم بالنسبة فوق السعر الحالي. bp/bo بيحفظوا السعرين قبل أول نسبة عشان نرجّعهم
    else if ('pct' in f) { const x = int(f.pct, 1, 90); st.push(P(`UPDATE prods SET bo=CASE WHEN bp>0 THEN bo ELSE op END,bp=CASE WHEN bp>0 THEN bp ELSE p END,op=CASE WHEN op>p THEN op ELSE p END,p=max(1,CAST(round(p*${100 - x}/100.0) AS INTEGER)),v=${V} WHERE del=0 AND ${IN}`, ids)) }
    else if (f.unp) st.push(P(`UPDATE prods SET p=bp,op=bo,bp=0,bo=0,v=${V} WHERE del=0 AND bp>0 AND ${IN}`, ids));
    else { if ('n' in f) S('n', str(f.n, 80)); if ('c' in f) S('c', int(f.c, 0, 99)); if ('cl' in f) S('cl', int(f.cl, 0, 2)); if ('p' in f) { S('p', int(f.p, 1)); S('bp', 0) } if ('op' in f) { S('op', int(f.op)); S('bo', int(f.op)) } if ('cost' in f) S('cost', int(f.cost)); if ('ok' in f) S('ok', f.ok ? 1 : 0); if ('q' in f) { const q = int(f.q, 0, 99999); st.push(P(`INSERT INTO moves(pid,dq,why,u,ts) SELECT id,?-q,'تعديل جماعي',?,? FROM prods WHERE del=0 AND q<>? AND ${IN}`, q, u.name, Date.now(), q, ids)); S('q', q) }
      if (!set.length) return res; st.push(P(`UPDATE prods SET ${set},v=${V} WHERE del=0 AND ${IN}`, ...a, ids));
      if ('c' in f) { const x = await pxOf(db, int(f.c, 0, 99)), was = {}; for (const c of new Set(rows.map(r => r.c))) was[c] = await pxOf(db, c); const mv = rows.filter(r => x && r.c !== int(f.c, 0, 99) && was[r.c] !== x && (!r.hc || new RegExp(`^${was[r.c]}\\d+$`).test(r.hc))).map(r => r.id);
        if (mv.length) st.push(P(`UPDATE prods SET hc=w.h FROM (SELECT value id,'${x}'||(key+1+(SELECT coalesce(max(CAST(substr(hc,${x.length + 1}) AS INTEGER)),0) FROM prods WHERE hc GLOB '${x}[0-9]*')) h FROM json_each(?)) w WHERE prods.id=w.id`, JSON.stringify(mv))) } } }
  else if (o.k === 'cat') { need(u, 'owner', 'stock'); const n = str(o.n, 30), get = async () => JSON.parse((await P(`SELECT x FROM meta WHERE k='cfg'`).first())?.x || '{}').cats || [], a = await get(); if (n.length < 2) throw new E('اكتب اسم القسم');
    if (a.some((x, i) => x === n && i !== o.i)) return { cats: a }; if (o.i == null && a.length >= 40) throw new E('وصلت لأقصى عدد أقسام');
    const i = o.i == null ? '#' : int(o.i, 0, a.length - 1);
    await db.batch([P('INSERT INTO ops VALUES(?)', id), bump(db), P(`INSERT OR IGNORE INTO meta VALUES('cfg','{}')`), P(`UPDATE meta SET x=json_set(x,'$.cats',json(coalesce(json_extract(x,'$.cats'),'[]'))) WHERE k='cfg'`), P(`UPDATE meta SET x=json_set(x,'$.cats[${i}]',?) WHERE k='cfg'`, n)]); return { cats: await get() } }
  else if (o.k === 'codes') { const pid = okId(o.pid), cl = x => { x = str(x, 40).toUpperCase(); if (x && !/^[A-Z0-9][A-Z0-9 ._\/-]*$/.test(x)) throw new E('الكود أرقام أو حروف إنجليزية بس'); return x }, bc = cl(o.bc), hc = cl(o.hc).replace(/ /g, ''), row = await P('SELECT c FROM prods WHERE id=?', pid).first(); if (!row) throw new E('القطعة غير موجودة'); const auto = hc ? '' : await pxOf(db, row.c);
    for (const x of new Set([bc, hc])) if (x) { const w = await P(`SELECT code,n FROM prods WHERE id<>? AND del=0 AND (bc=? OR hc=? OR code=?)`, pid, x, x, /^\d{1,9}$/.test(x) ? +x : -1).first(); if (w) throw new E(`الكود ${x} متسجل على قطعة تانية: ${w.n || w.code}`) }
    st = [bump(db), P(`UPDATE prods SET bc=?,hc=${auto ? nextHc(auto) : '?'},v=${V} WHERE id=?`, ...(auto ? [bc] : [bc, hc]), pid)] }
  else if (o.k === 'ost') { need(u, 'owner', 'cashier'); const r = await P('SELECT * FROM orders WHERE id=?', okId(o.oid)).first(); if (!r) throw new E('الطلب غير موجود'); const to = int(o.st, -1, 3), it = JSON.parse(r.it);
    if (r.st < 0 || r.st > 2 || (to !== -1 && to !== r.st + 1)) throw new E('حالة الطلب اتغيّرت من جهاز آخر');
    st = [P('INSERT INTO guard VALUES((SELECT CASE st WHEN ? THEN 1 END FROM orders WHERE id=?))', r.st, r.id), P('DELETE FROM guard')];
    if (to === 3) st.push(...await saleStmts(db, { id: 'w-' + r.id, no: 'W-' + r.no, ts: tsOk(o.ts), it, d: 0, pay: int(o.pay || 0, 0, 3), ph: r.ph }, u, 1, false)); else st.push(bump(db));
    if (to === -1) st.push(...it.map(x => P(`UPDATE prods SET q=q+?,v=${V} WHERE id=?`, x.q, x.id)));
    st.push(P(`UPDATE orders SET st=?,v=${V} WHERE id=?`, to, r.id)) }
  else if (o.k === 'shift') { need(u, 'owner', 'cashier'); st = [P('INSERT INTO shifts VALUES(?,?,?,?,?)', id, tsOk(o.a), tsOk(o.b), JSON.stringify(o.x || {}).slice(0, 2000), u.name)] }
  // قفل الطلبات (co) وإخفاء الأسعار (hp) من على الموقع
  else if (o.k === 'site') { need(u, 'owner', 'stock'); st = [bump(db), P(`INSERT OR IGNORE INTO meta VALUES('cfg','{}')`), ...['co', 'hp'].filter(k => k in o).map(k => P(`UPDATE meta SET x=json_set(x,'$.${k}',?) WHERE k='cfg'`, o[k] ? 1 : 0))] }
  else if (o.k === 'cfg') { need(u, 'owner'); const c = o.c || {}; st = [bump(db), P(`INSERT OR REPLACE INTO meta VALUES('cfg',json_set(?,'$.co',coalesce((SELECT json_extract(x,'$.co') FROM meta WHERE k='cfg'),0),'$.hp',coalesce((SELECT json_extract(x,'$.hp') FROM meta WHERE k='cfg'),0),'$.cats',json(coalesce((SELECT json_extract(x,'$.cats') FROM meta WHERE k='cfg'),'[]'))))`, JSON.stringify({ ph: str(c.ph, 15), wa: str(c.wa, 15), ad: str(c.ad, 120), fee: int(c.fee || 0, 0, 5000), fb: url(c.fb), ig: url(c.ig), tt: url(c.tt), tg: url(c.tg), goal: int(c.goal || 0, 0, 1e9), xgoal: int(c.xgoal || 0, 0, 1e9) }))] }
  else throw new E('عملية غير معروفة');
  if (before) st = o.k === 'sale' ? [bump(db), ...o.it.map(x => P(`UPDATE prods SET q=q-?,v=${V} WHERE id=?`, x.q, x.id))] : [];
  try { await db.batch([P('INSERT INTO ops VALUES(?)', id), ...st]) } catch (e) { if (isDup(e)) return { dup: 1 }; if (isGuard(e)) throw new E('العملية اتسجلت قبل كده من جهاز آخر'); throw e }
  // الصورة ما تتمسحش طول ما فيه قطعة تانية لسه بتستخدمها
  const dl = [res.drop, ...(res.drops || [])].filter(Boolean); if (dl.length) { const used = new Set((await P('SELECT DISTINCT img FROM prods WHERE del=0 AND img IN (SELECT value FROM json_each(?))', JSON.stringify(dl)).all()).results.map(r => r.img)), l = dl.filter(x => !used.has(x)); if (l.length) await dropImgs(env, l) }
  return {};
}
const url = x => { x = str(x, 200); return /^https:\/\//.test(x) ? x : '' };

const shards = env => { const a = []; for (let i = 1; env['IMG' + i]; i++) a.push(env['IMG' + i]); return a };
const picReady = new Set();
// مفيش أي مسح تلقائي لصور أو منتجات، بطلب صاحب المحل. المسح بإيد حد من جوه السيستم وبس. ممنوع ترجّعه
// تصفير الحسابات: كل اللي فيه فلوس بيتمسح، والقطع وصورها وأسعارها وأكوادها وأعدادها بتفضل
async function wipe(env, u, b) {
  const db = env.DB; await limit(env, 'w' + u.u, 6, 900); const r = await db.prepare('SELECT * FROM users WHERE u=?').bind(u.u).first(); if (await sha(r.salt + okKey(b.key)) !== r.hash) throw new E('كلمة السر غير صحيحة');
  const n = (await db.prepare('SELECT count(*) n FROM orders WHERE st BETWEEN 0 AND 2').first()).n; if (n) throw new E(`فيه ${n} طلب من الموقع لسه مفتوح وقطعه محجوزة. سلّمه أو الغيه الأول.`);
  const ep = Date.now(); await db.batch([db.prepare('INSERT INTO guard VALUES((SELECT CASE count(*) WHEN 0 THEN 1 END FROM orders WHERE st BETWEEN 0 AND 2))'), db.prepare('DELETE FROM guard'), ...['sales', 'orders', 'exp', 'shifts', 'daily', 'dcat'].map(t => db.prepare('DELETE FROM ' + t)), db.prepare(`INSERT OR REPLACE INTO meta VALUES('ep',?)`).bind(String(ep)), db.prepare('UPDATE seq SET v=v+1,ono=500')]); return { ep };
}
async function space(env) { const n = shards(env).length, r = (await env.DB.prepare('SELECT * FROM store').all()).results, u = await env.DB.prepare('SELECT n FROM use WHERE day=?').bind(new Date().toISOString().slice(0, 10)).first(); const used = r.reduce((a, x) => a + x.bytes, 0), cnt = r.reduce((a, x) => a + x.cnt, 0), avg = cnt > 20 ? used / cnt : 2e5; return { used, max: n * SHARD_MAX, cnt, left: Math.max(0, Math.floor((n * SHARD_MAX * .95 - used) / avg)), req: u?.n || 0, reqMax: DAY_REQ, by: r } }
async function putImg(env, req) {
  let b; const Q = new URL(req.url).searchParams;
  if (Q.has('n')) { const t = await req.text(), n = int(Q.get('n'), 1, 7e5); b = { id: Q.get('id'), s: t.slice(0, n), l: t.slice(n) } } else b = await req.json(); // النص الخام أخف على السيرفر من JSON
  okId(b.id); for (const k of ['s', 'l']) if (typeof b[k] !== 'string' || !b[k].startsWith('/9j/') || b[k].length > 7e5 || !/^[A-Za-z0-9+/=]*$/.test(b[k].slice(0, 200))) throw new E('الصورة غير صالحة');
  const sp = await space(env); if (sp.used > sp.max * .95) throw new E('مساحة الصور امتلأت. احذف صورًا قديمة أو زوّد المساحة.', 507);
  const S = shards(env), z = b.s.length + b.l.length; let i = S.findIndex((_, k) => (sp.by.find(x => x.n === k + 1)?.bytes || 0) + z < SHARD_MAX); if (i < 0) throw new E('مساحة الصور امتلأت', 507);
  if (!picReady.has(i)) { await S[i].prepare('CREATE TABLE IF NOT EXISTS pics(id TEXT PRIMARY KEY, z INTEGER, s TEXT, l TEXT)').run(); picReady.add(i) }
  const r = await S[i].prepare('INSERT OR IGNORE INTO pics VALUES(?,?,?,?)').bind(b.id, z, b.s, b.l).run();
  if (r.meta.changes) await env.DB.prepare('INSERT INTO store VALUES(?,?,1) ON CONFLICT(n) DO UPDATE SET bytes=bytes+excluded.bytes,cnt=cnt+1').bind(i + 1, z).run();
  return { img: `${i + 1}-${b.id}` };
}
async function dropImgs(env, l) { const by = {}; for (const i of l) { const m = i.match(/^(\d+)-(.+)$/); if (m && env['IMG' + m[1]]) (by[m[1]] ||= []).push(m[2]) }
  for (const [n, ids] of Object.entries(by)) { const r = (await env['IMG' + n].prepare('DELETE FROM pics WHERE id IN (SELECT value FROM json_each(?)) RETURNING z').bind(JSON.stringify(ids)).all()).results; if (r.length) await env.DB.prepare('UPDATE store SET bytes=bytes-?,cnt=cnt-? WHERE n=?').bind(r.reduce((a, x) => a + x.z, 0), r.length, +n).run() } }
async function dropImg(env, img) { const [, n, id] = img.match(/^(\d+)-(.+)$/) || [], d = env['IMG' + n]; if (!d) return; const r = await d.prepare('DELETE FROM pics WHERE id=? RETURNING z').bind(id).first(); if (r) await env.DB.prepare('UPDATE store SET bytes=bytes-?,cnt=cnt-1 WHERE n=?').bind(r.z, +n).run() }
async function getImg(env, path) {
  const m = path.match(/^\/i\/(\d+)-([\w-]{6,60})\.(s|l)$/), d = m && env['IMG' + m[1]]; if (!d) return new Response('', { status: 404, headers: H });
  const r = await d.prepare(`SELECT ${m[3]} x FROM pics WHERE id=?`).bind(m[2]).first(); if (!r) return new Response('', { status: 404, headers: H });
  return new Response(Buffer.from(r.x, 'base64'), { headers: { ...H, 'content-type': 'image/jpeg', 'cache-control': 'public,max-age=31536000,immutable' } });
}

async function sync(env, u, v) {
  const db = env.DB, L = 1000, own = u.role !== 'cashier', y = dayOf(Date.now() - 864e5), money = u.role !== 'stock';
  const r = await db.batch([db.prepare('SELECT v FROM seq'), db.prepare(`SELECT id,code,n,c,p,${own ? 'cost' : '0'} cost,q,img,ok,del,v,bc,hc,cl,op,bp FROM prods WHERE v>? ORDER BY v LIMIT ${L}`).bind(v), db.prepare(`SELECT (SELECT x FROM meta WHERE k='cfg') x,(SELECT x FROM meta WHERE k='ep') ep`),
    ...(money ? [db.prepare(`SELECT * FROM orders WHERE v>? AND (st BETWEEN 0 AND 2 OR ts>?)`).bind(v, Date.now() - 7 * 864e5), db.prepare('SELECT id,no,ts,it,t,d,pay,src,ph,u,void,v,rt FROM sales WHERE v>? AND ts>?').bind(v, Date.now() - 3 * 864e5), db.prepare('SELECT * FROM exp WHERE v>? AND ts>?').bind(v, Date.now() - 3 * 864e5)] : [])]);
  let p = r[1].results, to = r[0].results[0].v, more = false;
  if (p.length === L) { const last = p[L - 1].v, cut = p.filter(x => x.v < last); if (cut.length) p = cut; more = true; to = p[p.length - 1].v }
  return { v: to, more, ep: +(r[2].results[0]?.ep || 0), cfg: JSON.parse(r[2].results[0]?.x || '{}'), p, o: r[3]?.results || [], s: r[4]?.results || [], e: r[5]?.results || [] };
}

async function api(req, env, url) {
  const p = url.pathname.slice(5), post = req.method === 'POST', db = env.DB, ip = req.headers.get('cf-connecting-ip') || '';
  if (p === 'pub/cat' || p === 'sync') await nameNew(db).catch(e => console.error(e));
  if (p === 'pub/cat') return cat(env, int(url.searchParams.get('v') || 0, 0, 1e12));
  if (p === 'pub/order' && post) return order(req, env);
  if (p.startsWith('pub/order/')) { const r = await db.prepare('SELECT no,st,t,ship FROM orders WHERE id=?').bind(okId(p.slice(10))).first(); if (!r) throw new E('الطلب غير موجود', 404); return r }
  if (p === 'state') return { setup: !(await db.prepare(`SELECT 1 FROM users LIMIT 1`).first()) };
  if (p === 'setup' && post) { const b = await req.json(), s = rid(), k = okKey(b.key), u = okUser(b.u), name = str(b.name, 40) || u; const r = await db.prepare(`INSERT INTO users SELECT ?,?,'owner',?,?,1 WHERE NOT EXISTS(SELECT 1 FROM users)`).bind(u, name, s, await sha(s + k)).run(); if (!r.meta.changes) throw new E('الحساب الرئيسي موجود بالفعل', 409); return session(env, { u, name, role: 'owner' }) }
  if (p === 'login' && post) { const b = await req.json(), u = okUser(b.u); await limit(env, 'l' + ip + u, 10, 900); const r = await db.prepare('SELECT * FROM users WHERE u=? AND ok=1').bind(u).first(); if (!r || await sha(r.salt + okKey(b.key)) !== r.hash) throw new E('الاسم أو كلمة السر غير صحيحة', 401); return session(env, r) }
  const u = await who(req, env);
  if (p === 'sync') await fill(db);
  if (p === 'sync') return sync(env, u, int(url.searchParams.get('v') || 0, 0, 1e12));
  if (p === 'ops' && post) { const a = await req.json(); if (!Array.isArray(a) || a.length > 20) throw new E('دفعة غير صحيحة'); const out = []; for (const o of a) try { out.push({ ok: 1, ...await op(env, u, o) }) } catch (e) { if (!(e instanceof E)) throw e; out.push({ ok: 0, err: e.message }) } return out }
  if (p === 'img' && post) { need(u, 'owner', 'stock'); return putImg(env, req) }
  if (p === 'space') { need(u, 'owner', 'stock'); return space(env) }
  if (p === 'logout' && post) { await db.prepare('DELETE FROM sess WHERE t=?').bind(await sha(req.headers.get('authorization').slice(7))).run(); return {} }
  need(u, 'owner');
  if (p === 'wipe' && post) return wipe(env, u, await req.json());
  if (p === 'report') { const from = dayOf(Date.now() - 400 * 864e5), m = dayOf(Date.now()).slice(0, 8) + '01', r = await db.batch([db.prepare('SELECT * FROM daily WHERE day>=? ORDER BY day').bind(from), db.prepare('SELECT c,sum(s) s FROM dcat WHERE day>=? GROUP BY c').bind(m), db.prepare('SELECT * FROM shifts ORDER BY b DESC LIMIT 20')]); return { today: dayOf(Date.now()), daily: r[0].results, cats: r[1].results, shifts: r[2].results } }
  if (p === 'users') { if (post) { const b = await req.json(), x = okUser(b.u); if (b.off) { if (x === u.u) throw new E('لا يمكن إيقاف حسابك'); await db.batch([db.prepare('UPDATE users SET ok=0 WHERE u=?').bind(x), db.prepare('DELETE FROM sess WHERE u=?').bind(x)]) } else { if (!['cashier', 'stock', 'owner'].includes(b.role)) throw new E('اختر نوع الحساب'); if (x === u.u && b.role !== 'owner') throw new E('لا يمكن تغيير نوع حسابك'); await (await putUser(env, b, b.role)).run(); if (x !== u.u) await db.prepare('DELETE FROM sess WHERE u=?').bind(x).run() } } return (await db.prepare('SELECT u,name,role FROM users WHERE ok=1').all()).results }
  throw new E('غير موجود', 404);
}
// لو قاعدة البيانات اتهزت لحظة، بنعيد المحاولة. آمن لأن كل بيع وطلب ليه رقم ومش بيتسجل مرتين
export default { async fetch(req, env, ctx) {
  const url = new URL(req.url), p = url.pathname;
  if (req.method === 'OPTIONS') return new Response(null, { headers: { ...H, 'access-control-max-age': '86400' } });
  const isApi = p.startsWith('/api/'), isImg = p.startsWith('/i/'); if (!isApi && !isImg) return env.ASSETS.fetch(req);
  let body; if (req.method === 'POST') body = await req.text();
  for (let n = 0; ; n++) try {
    if (isImg) { const r = await getImg(env, p); count(env, ctx); return r }
    const r = json(await api(new Request(req.url, { method: req.method, headers: req.headers, body }), env, url)); count(env, ctx); return r;
  } catch (e) {
    if (e instanceof E) return json({ err: e.message }, e.s);
    const m = String(e?.message || e) + ' ' + String(e?.cause?.message || ''); console.error('خطأ: ' + p + ' ' + m);
    if (/daily|free tier/i.test(m)) return json({ err: 'وصلنا للحد اليومي المجاني. يرجع يشتغل بعد نص الليل.', code: m.slice(0, 160) }, 503);
    if (n < 3) { if (/no such (table|column)/i.test(m)) await build(env).catch(() => {}); else await new Promise(r => setTimeout(r, 120 * 3 ** n)); continue }
    return json({ err: 'السيرفر مشغول لحظة. هيحاول تاني لوحده.', code: m.slice(0, 160) }, 503);
  }
} };
