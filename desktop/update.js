// تحديث البرنامج لوحده: بينزّل ملفات الواجهة من سيرفر المحل، يتأكد إن كل ملف وصل سليم، وبعدها يستخدمها.
// لو نسخة جديدة ما فتحتش مرتين، يرجع للنسخة اللي قبلها لوحده.
const path = require('path'), fs = require('fs'), { createHash } = require('crypto');
const BASE = process.env.TAJ_UPD || 'https://taj.mohamedalphaeg.workers.dev', SHELL = 4, BUILT = path.join(__dirname, 'ui');
module.exports = ({ app, net }) => {
  const root = () => path.join(app.getPath('userData'), 'updates'), stf = () => path.join(root(), 'state.json');
  const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return null } };
  const st = () => read(stf()) || { v: 0, prev: 0, fail: {} }, save = s => { fs.mkdirSync(root(), { recursive: true }); fs.writeFileSync(stf() + '.t', JSON.stringify(s)); fs.renameSync(stf() + '.t', stf()) };
  const vOf = d => read(path.join(d, 'app.json'))?.v || 0, at = v => path.join(root(), String(v)), sha = b => createHash('sha256').update(b).digest('hex');
  let cur = null, timer = null, busy = null;
  const pick = () => { const s = st(); for (const v of [s.v, s.prev]) if (v > vOf(BUILT) && (s.fail[v] || 0) < 2 && vOf(at(v)) === v) return at(v); return BUILT };
  const dir = () => cur ||= pick(), use = () => cur = pick();
  const watch = again => { clearTimeout(timer); if (dir() === BUILT) return; const v = vOf(dir()); timer = setTimeout(() => { const s = st(); s.fail[v] = (s.fail[v] || 0) + 1; save(s); use(); again() }, 25000) };
  const ok = () => { clearTimeout(timer); if (dir() !== BUILT) { const s = st(), v = vOf(dir()); if (s.fail[v]) { delete s.fail[v]; save(s) } } };
  const get = async u => { const r = await net.fetch(BASE + '/' + u, { cache: 'no-store', signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return Buffer.from(await r.arrayBuffer()) };
  async function run() {
    const now = vOf(dir()), m = JSON.parse((await get('app.json')).toString('utf8')), s = st();
    if (!Number.isInteger(m.v) || m.v <= now || (s.fail[m.v] || 0) >= 2) return { ready: 0 };
    if (m.shell > SHELL) return { ready: 0, need: 1 };
    if (vOf(at(m.v)) !== m.v) {
      const t = at(m.v) + '.t'; fs.rmSync(t, { recursive: true, force: true });
      for (const [f, h] of Object.entries(m.files)) { if (!/^[\w-]+(\/[\w-]+)*\.\w+$/.test(f)) throw new Error('اسم ملف غير سليم');
        let b = null; try { b = fs.readFileSync(path.join(dir(), f)) } catch {} if (!b || sha(b) !== h) b = await get(f === 'admin/index.html' ? 'admin/' : f); if (sha(b) !== h) throw new Error('ملف ناقص: ' + f);
        fs.mkdirSync(path.dirname(path.join(t, f)), { recursive: true }); fs.writeFileSync(path.join(t, f), b) }
      if (!m.files['admin/index.html'] || !m.files['core.js']) throw new Error('تحديث ناقص');
      fs.writeFileSync(path.join(t, 'app.json'), JSON.stringify(m)); fs.rmSync(at(m.v), { recursive: true, force: true }); fs.renameSync(t, at(m.v));
    }
    const s2 = st(), old = dir() === BUILT ? 0 : now; if (s2.v !== m.v) save({ v: m.v, prev: old, fail: s2.fail });
    for (const x of fs.readdirSync(root())) if (/^\d+/.test(x) && x !== String(m.v) && x !== String(old)) fs.rmSync(path.join(root(), x), { recursive: true, force: true });
    return { ready: m.v };
  }
  // تحديث ملف البرنامج نفسه: من مكان واحد ثابت بس، ولازم يطابق البصمة اللي على سيرفر المحل
  async function setup(tell) {
    const x = JSON.parse((await get('app.json')).toString('utf8')).setup || {}; if (!(x.shell > SHELL)) throw new Error('معاك آخر نسخة من البرنامج');
    if (!/^https:\/\/raw\.githubusercontent\.com\/alphaeg1\/taj\/[0-9a-f]{40}\/[\w-]+\.exe$/.test(x.url) || !/^[0-9a-f]{64}$/.test(x.sha)) throw new Error('رابط التحديث غير سليم');
    const r = await net.fetch(x.url, { cache: 'no-store' }); if (!r.ok) throw new Error('السيرفر ما ردش'); const c = []; let n = 0; for await (const b of r.body) { c.push(Buffer.from(b)); n += b.length; if (n > 2e8) throw new Error('الملف كبير'); tell(Math.min(1, n / x.size)) }
    const b = Buffer.concat(c); if (sha(b) !== x.sha) throw new Error('الملف وصل ناقص. جرّب تاني'); fs.mkdirSync(root(), { recursive: true }); const f = path.join(root(), 'setup.exe'); fs.writeFileSync(f, b); return f }
  return { setup, dir, use, watch, ok, check: () => busy ||= run().finally(() => busy = null) };
};
