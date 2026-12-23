const { app, BrowserWindow, protocol, ipcMain, Menu, shell, net } = require('electron');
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
ipcMain.on('apply', e => { if (own(e)) { U.use(); load() } });
ipcMain.on('ui-ok', e => { if (own(e)) U.ok() });
const own = e => win && e.sender === win.webContents;
ipcMain.handle('printers', async e => own(e) ? (await win.webContents.getPrintersAsync()).map(p => p.name) : []);
// الفاتورة تتصوّر الأول وبعدين تتطبع كصورة، عشان الخط العربي يطلع سليم على أي طابعة حرارية
async function shot(html, w) {
  const Z = 3, W = Math.ceil(w / 25.4 * 96) + 1, f = path.join(os.tmpdir(), `taj-${process.pid}-${Date.now()}`);
  const b = new BrowserWindow({ show: false, width: W * Z, height: 600, frame: false, webPreferences: { offscreen: true, sandbox: true, javascript: true } });
  try { fs.writeFileSync(f + '.html', html); await b.loadFile(f + '.html'); b.webContents.setZoomFactor(Z);
    await b.webContents.insertCSS('html{overflow:hidden}'); await new Promise(r => setTimeout(r, 120));
    const h = await b.webContents.executeJavaScript('document.fonts.ready.then(()=>Math.ceil(document.body.getBoundingClientRect().height))');
    b.setContentSize(W * Z, Math.min(16000, h * Z)); await new Promise(r => setTimeout(r, 350));
    return (await b.webContents.capturePage()).toPNG() } finally { b.destroy(); fs.rmSync(f + '.html', { force: true }) }
}
async function print(o) {
  const w = o.w === 48 ? 48 : 72, png = await shot(String(o.html), w); if (process.env.TAJ_SHOT) { fs.writeFileSync(process.env.TAJ_SHOT, png); return { ok: true } }
  const f = path.join(os.tmpdir(), `taj-p-${Date.now()}`), b = new BrowserWindow({ show: false, webPreferences: { sandbox: true } });
  try { fs.writeFileSync(f + '.png', png); fs.writeFileSync(f + '.html', `<!DOCTYPE html><style>@page{margin:0}body{margin:0;direction:ltr}img{display:block;width:${w}mm}</style><img src="${path.basename(f)}.png">`); await b.loadFile(f + '.html');
    const names = (await b.webContents.getPrintersAsync()).map(p => p.name); if (!names.length) return { ok: false, err: 'مفيش طابعة متعرّفة على الجهاز' }; if (o.printer && !names.includes(o.printer)) return { ok: false, err: 'الطابعة المختارة مش موجودة. اختارها من الإعدادات.' };
    return await new Promise(r => b.webContents.print({ silent: !!o.silent, deviceName: o.printer || '', printBackground: true, margins: { marginType: 'none' }, landscape: false }, (ok, err) => r({ ok: ok || /cancel/i.test(err || ''), err }))) }
  finally { b.destroy(); fs.rmSync(f + '.html', { force: true }); fs.rmSync(f + '.png', { force: true }) }
}
let q = Promise.resolve();
ipcMain.handle('print', (e, o) => { if (!own(e)) return { ok: false }; return q = q.then(() => print(o)).catch(x => ({ ok: false, err: x.message })) });
