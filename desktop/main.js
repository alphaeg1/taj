const { app, BrowserWindow, protocol, ipcMain, Menu, shell, net, nativeImage } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os');
app.setAppUserModelId('eg.taj.cashier');
if (process.env.TAJ_DATA) app.setPath('userData', process.env.TAJ_DATA);
protocol.registerSchemesAsPrivileged([{ scheme: 'taj', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let win;
const U = require('./update.js')({ app, net });
function open() {
  win = new BrowserWindow({ width: 1280, height: 800, minWidth: 900, minHeight: 600, show: false, title: 'كاشير تاج', backgroundColor: '#232427', icon: path.join(__dirname, 'icon.ico'), autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
  win.once('ready-to-show', () => { win.maximize(); win.show() });
  win.on('page-title-updated', e => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' } });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('taj://app/')) e.preventDefault() });
  win.webContents.on('before-input-event', (e, i) => { if (i.type !== 'keyDown') return; const w = win.webContents, z = d => w.setZoomLevel(Math.max(-3, Math.min(3, d ? w.getZoomLevel() + d : 0)));
    if (i.key === 'F5') w.reload(); else if (i.key === 'F11') win.setFullScreen(!win.isFullScreen()); else if (i.control && (i.key === '+' || i.key === '=')) z(.5); else if (i.control && i.key === '-') z(-.5); else if (i.control && i.key === '0') z(0); else return; e.preventDefault() });
  load();
}
const load = () => { U.watch(load); win.loadURL('taj://app/admin/index.html') };
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } });
app.on('window-all-closed', () => app.quit());
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('taj', r => { const f = path.normalize(path.join(U.dir(), decodeURIComponent(new URL(r.url).pathname))); if (!f.startsWith(U.dir() + path.sep) || !fs.existsSync(f)) return new Response('', { status: 404 }); return new Response(fs.readFileSync(f), { headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' } }) });
  open();
  const c = () => U.check().catch(() => {}); setTimeout(c, 5000); setInterval(c, 18e5);
});
ipcMain.handle('update', e => own(e) ? U.check() : {});
ipcMain.handle('setup', async e => { if (!own(e)) return { ok: false }; try { const f = await U.setup(n => win.webContents.send('setup-p', n)); if (process.env.TAJ_UPD) return { ok: true, f };
  await new Promise((ok, no) => { const c = require('child_process').spawn(f, ['/S'], { detached: true, stdio: 'ignore' }); c.on('error', no); c.on('spawn', () => { c.unref(); ok() }) }); setTimeout(() => app.quit(), 300); return { ok: true } } catch (x) { return { ok: false, err: x.message } } });
ipcMain.on('apply', e => { if (own(e)) { U.use(); load() } });
ipcMain.on('ui-ok', e => { if (own(e)) U.ok() });
const own = e => win && e.sender === win.webContents;
ipcMain.handle('printers', async e => own(e) ? (await win.webContents.getPrintersAsync()).map(p => p.name) : []);
// طريقتين للفاتورة: text يبعت الكلام للطابعة حروف (الأوضح مع أغلب الطابعات)، وdots يرسمها نقطة بنقطة أبيض وأسود بدقة الطابعة (8 نقط في المللي)
const wait = ms => new Promise(r => setTimeout(r, ms));
async function dots(html, w) {
  const f = path.join(os.tmpdir(), `taj-${process.pid}-${Date.now()}`), W = w * 8, S = 2, b = new BrowserWindow({ show: false, width: W * S, height: 600, frame: false, webPreferences: { offscreen: true, sandbox: true } });
  try { fs.writeFileSync(f + '.html', html); await b.loadFile(f + '.html'); await b.webContents.insertCSS('html{overflow:hidden}'); b.webContents.setZoomFactor(W * S / (w / 25.4 * 96)); await wait(150);
    const h = await b.webContents.executeJavaScript('document.fonts.ready.then(()=>document.body.getBoundingClientRect().height)'), H = Math.min(8000, Math.ceil(h * W / (w / 25.4 * 96)));
    b.setContentSize(W * S, H * S); await wait(400); let im = await b.webContents.capturePage(); if (im.getSize().width !== W * S) im = im.resize({ width: W * S, height: H * S, quality: 'best' });
    const px = im.toBitmap(), IW = im.getSize().width, IH = Math.min(H, Math.floor(im.getSize().height / S)), out = Buffer.alloc(W * IH * 4, 255), lum = new Uint8Array(W * IH);
    for (let y = 0; y < IH; y++) for (let x = 0; x < W; x++) { let t = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = ((y * S + j) * IW + x * S + i) * 4; t += px[k] * .114 + px[k + 1] * .587 + px[k + 2] * .299 } lum[y * W + x] = t / (S * S) }
    // الحروف سودا صافية. والتظليل نقط متباعدة، وبعيدة عن الحروف عشان ما تلخبطش القراية
    const near = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < IH && lum[Y * W + X] < 200) return true } return false };
    for (let y = 0; y < IH; y++) for (let x = 0; x < W; x++) { const l = lum[y * W + x], on = l < 150 || (l < 245 && l >= 200 && ((x % 4 === 0 && y % 8 === 0) || (x % 4 === 2 && y % 8 === 4)) && !near(x, y)); if (on) { const k = (y * W + x) * 4; out[k] = out[k + 1] = out[k + 2] = 0 } }
    return nativeImage.createFromBitmap(out, { width: W, height: IH }).toPNG() } finally { b.destroy(); fs.rmSync(f + '.html', { force: true }) }
}
async function print(o) {
  const w = o.w === 48 ? 48 : 72, f = path.join(os.tmpdir(), `taj-p-${Date.now()}`), b = new BrowserWindow({ show: false, webPreferences: { sandbox: true } }), text = o.mode === 'text';
  try {
    if (text) fs.writeFileSync(f + '.html', String(o.html).replace('<html dir="rtl">', '<html>') + `<style>@page{margin:0}html,body{direction:ltr!important}body{margin:0!important;width:${w}mm!important}body>*{direction:rtl}</style>`);
    else { fs.writeFileSync(f + '.png', await dots(String(o.html), w)); if (process.env.TAJ_SHOT) { fs.copyFileSync(f + '.png', process.env.TAJ_SHOT); return { ok: true } } fs.writeFileSync(f + '.html', `<!DOCTYPE html><style>@page{margin:0}body{margin:0;direction:ltr}img{display:block;width:${w}mm;image-rendering:pixelated}</style><img src="${path.basename(f)}.png">`) }
    await b.loadFile(f + '.html'); await b.webContents.executeJavaScript('document.fonts.ready.then(()=>1)');
    if (process.env.TAJ_SHOT) { fs.writeFileSync(process.env.TAJ_SHOT + '.pdf', await b.webContents.printToPDF({ printBackground: true, margins: { top: 0, bottom: 0, left: 0, right: 0 } })); return { ok: true } }
    const names = (await b.webContents.getPrintersAsync()).map(p => p.name); if (!names.length) return { ok: false, err: 'مفيش طابعة متعرّفة على الجهاز' }; if (o.printer && !names.includes(o.printer)) return { ok: false, err: 'الطابعة المختارة مش موجودة. اختارها من الإعدادات.' };
    return await new Promise(r => b.webContents.print({ silent: !!o.silent, deviceName: o.printer || '', printBackground: true, margins: { marginType: 'none' }, landscape: false }, (ok, err) => r({ ok: ok || /cancel/i.test(err || ''), err })));
  } finally { b.destroy(); fs.rmSync(f + '.html', { force: true }); fs.rmSync(f + '.png', { force: true }) }
}
// أوامر مكن الملصقات (TSPL): المقاس والرسم بيروحوا للمكنة مباشرة، من غير إعدادات ورق ويندوز
function bits(im, W, H) { // كل نقطة طباعة بت واحد: صفر = أسود
  if (im.getSize().width !== W * 3) im = im.resize({ width: W * 3, height: H * 3, quality: 'best' });
  const px = im.toBitmap(), IW = im.getSize().width, IH = im.getSize().height, out = Buffer.alloc(W / 8 * H, 255);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const k = (Math.min(IH - 1, y * 3 + j) * IW + x * 3 + i) * 4; t += px[k] + px[k + 1] + px[k + 2] } if (t / 27 < 150) out[y * W / 8 + (x >> 3)] &= ~(128 >> (x & 7)) }
  return out }
function tspl(list, { w, h, cols, gap, vgap, flip }) {
  const c = [], t = s => c.push(Buffer.from(s, 'latin1')), pic = (b, k) => { t(`BITMAP ${k * (w + gap) * 8},0,${w},${h * 8},0,`); c.push(b); t('\r\n') };
  t(`\r\nSIZE ${w * cols + gap * (cols - 1)} mm,${h} mm\r\nGAP ${vgap} mm,0 mm\r\nDIRECTION ${flip ? 1 : 0},0\r\nREFERENCE 0,0\r\nSET TEAR ON\r\n`);
  if (cols === 1) for (const x of list) { t('CLS\r\n'); pic(x.b, 0); t(`PRINT 1,${x.n}\r\n`) }
  else { const a = list.flatMap(x => Array(x.n).fill(x.b)); for (let i = 0; i < a.length; i += cols) { t('CLS\r\n'); a.slice(i, i + cols).forEach(pic); t('PRINT 1,1\r\n') } }
  return Buffer.concat(c) }
const PS = `param([string]$p,[string]$f)
$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System;using System.Runtime.InteropServices;
public class RawP{
[StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]public class DI{[MarshalAs(UnmanagedType.LPWStr)]public string n;[MarshalAs(UnmanagedType.LPWStr)]public string o;[MarshalAs(UnmanagedType.LPWStr)]public string t;}
[DllImport("winspool.drv",EntryPoint="OpenPrinterW",SetLastError=true,CharSet=CharSet.Unicode)]public static extern bool OpenPrinter(string s,out IntPtr h,IntPtr d);
[DllImport("winspool.drv",SetLastError=true)]public static extern bool ClosePrinter(IntPtr h);
[DllImport("winspool.drv",EntryPoint="StartDocPrinterW",SetLastError=true,CharSet=CharSet.Unicode)]public static extern int StartDocPrinter(IntPtr h,int l,[In,MarshalAs(UnmanagedType.LPStruct)]DI d);
[DllImport("winspool.drv",SetLastError=true)]public static extern bool EndDocPrinter(IntPtr h);
[DllImport("winspool.drv",SetLastError=true)]public static extern bool StartPagePrinter(IntPtr h);
[DllImport("winspool.drv",SetLastError=true)]public static extern bool EndPagePrinter(IntPtr h);
[DllImport("winspool.drv",SetLastError=true)]public static extern bool WritePrinter(IntPtr h,byte[] b,int n,out int w);
public static int Send(string p,byte[] b){IntPtr h;if(!OpenPrinter(p,out h,IntPtr.Zero))return 1;try{DI d=new DI();d.n="labels";d.t="RAW";if(StartDocPrinter(h,1,d)==0)return 2;try{if(!StartPagePrinter(h))return 3;int w;bool k=WritePrinter(h,b,b.Length,out w);EndPagePrinter(h);return k&&w==b.Length?0:4;}finally{EndDocPrinter(h);}}finally{ClosePrinter(h);}}}
'@
exit [RawP]::Send($p,[IO.File]::ReadAllBytes($f))
`;
async function sendRaw(printer, buf) {
  if (process.env.LAB_RAW) { fs.writeFileSync(process.env.LAB_RAW, buf); return { ok: true } }
  if (!(await win.webContents.getPrintersAsync()).some(p => p.name === printer)) return { ok: false, err: 'مكنة الملصقات مش موجودة. اتأكد إنها شغالة واختارها من الإعدادات.' };
  const f = path.join(os.tmpdir(), `raw-${process.pid}-${Date.now()}`); fs.writeFileSync(f + '.bin', buf); fs.writeFileSync(f + '.ps1', '\ufeff' + PS.replace(/\n/g, '\r\n'));
  try { const code = await new Promise(r => { const c = require('child_process').spawn(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32\\WindowsPowerShell\\v1.0\\powershell.exe'), ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', f + '.ps1', '-p', printer, '-f', f + '.bin'], { windowsHide: true, timeout: 40000 }); c.on('error', () => r(-1)); c.on('exit', x => r(x ?? -2)) });
    return code === 0 ? { ok: true } : { ok: false, err: `المكنة ما استقبلتش (${code}). جرّب «طريقة 2» من الإعدادات.` } } finally { fs.rmSync(f + '.bin', { force: true }); fs.rmSync(f + '.ps1', { force: true }) }
}
// ملصقات الباركود: كل ملصق صورة بدقة مضبوطة، وكل صف ملصقات صفحة بمقاسه بالظبط
async function labels(o) {
  const num = (x, a, b) => { x = Number(x); if (!(x >= a && x <= b)) throw new Error('مقاس الملصق غير سليم'); return x };
  const w = num(o.w, 10, 110), h = num(o.h, 8, 150), cols = num(o.cols || 1, 1, 4), gap = num(o.gap || 0, 0, 10), list = (o.list || []).slice(0, 400), f = path.join(os.tmpdir(), `lab-${process.pid}-${Date.now()}`), tmp = [], seq = [];
  const raw = o.how !== 'win', maps = [];
  const cap = new BrowserWindow({ show: false, width: w * 24, height: h * 24, frame: false, webPreferences: { offscreen: true, sandbox: true } });
  try {
    for (let i = 0; i < list.length; i++) { const p = `${f}-${i}`; tmp.push(p + '.html', p + '.png'); fs.writeFileSync(p + '.html', `<!DOCTYPE html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden;background:#fff}</style>${list[i].html}`);
      await cap.loadFile(p + '.html'); cap.webContents.setZoomFactor(3); cap.setContentSize(w * 24, h * 24); await new Promise(r => setTimeout(r, 180)); await cap.webContents.executeJavaScript('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
      const im = await cap.webContents.capturePage(); if (raw) { maps.push(bits(im, w * 8, h * 8)); continue }
      fs.writeFileSync(p + '.png', im.toPNG()); for (let n = Math.min(1000, list[i].n | 0); n > 0 && seq.length < 1200; n--) seq.push(path.basename(p) + '.png') }
  } finally { cap.destroy() }
  if (raw) { for (const x of tmp) fs.rmSync(x, { force: true }); return sendRaw(o.printer, tspl(list.map((x, i) => ({ n: Math.min(1000, x.n | 0), b: maps[i] })), { w, h, cols, gap, vgap: num(o.vgap ?? 2, 0, 10), flip: !!o.rot })) }
  const rw = w * cols + gap * (cols - 1), pw = o.rot ? h : rw, ph = o.rot ? rw : h; let body = '';
  for (let i = 0; i < seq.length; i += cols) body += `<div class="p"><div class="r">${seq.slice(i, i + cols).map(s => `<img src="${s}">`).join('')}</div></div>`;
  const b = new BrowserWindow({ show: false, webPreferences: { sandbox: true } });
  try {
    tmp.push(f + '.html'); fs.writeFileSync(f + '.html', `<!DOCTYPE html><meta charset="utf-8"><style>@page{margin:0}body{margin:0;direction:ltr}.p{width:${pw}mm;height:${ph - .5}mm;overflow:hidden;position:relative;break-after:page}.p:last-child{break-after:auto}.r{position:absolute;top:0;left:0;display:flex;gap:${gap}mm;width:${rw}mm;height:${h}mm${o.rot ? `;transform-origin:0 0;transform:translateX(${h}mm) rotate(90deg)` : ''}}img{width:${w}mm;height:${h}mm;flex:none;image-rendering:pixelated}</style>${body}`);
    await b.loadFile(f + '.html');
    if (process.env.LAB_PDF) { fs.writeFileSync(process.env.LAB_PDF, await b.webContents.printToPDF({ printBackground: true, margins: { top: 0, bottom: 0, left: 0, right: 0 }, pageSize: { width: pw / 25.4, height: ph / 25.4 } })); return { ok: true } }
    const names = (await b.webContents.getPrintersAsync()).map(p => p.name); if (!names.includes(o.printer)) return { ok: false, err: 'مكنة الملصقات مش موجودة. اتأكد إنها شغالة واختارها من الإعدادات.' };
    return await new Promise(r => b.webContents.print({ silent: true, deviceName: o.printer, printBackground: true, margins: { marginType: 'none' }, landscape: false, ...(o.fit ? { usePrinterDefaultPageSize: true } : { pageSize: { width: Math.round(pw * 1000), height: Math.round(ph * 1000) } }) }, (ok, err) => r({ ok, err })));
  } finally { b.destroy(); for (const x of tmp) fs.rmSync(x, { force: true }) }
}
let q = Promise.resolve();
ipcMain.handle('labels', (e, o) => { if (!own(e)) return { ok: false }; return q = q.then(() => labels(o)).catch(x => ({ ok: false, err: x.message })) });
ipcMain.handle('print', (e, o) => { if (!own(e)) return { ok: false }; return q = q.then(() => print(o)).catch(x => ({ ok: false, err: x.message })) });
