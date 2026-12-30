# قبل كل رفع: يكتب docs/app.json اللي البرامج بتعرف منه إن فيه تحديث. زوّد VER في docs/core.js الأول
import hashlib,json,re,pathlib
D=pathlib.Path(__file__).resolve().parent.parent/'docs'
v=int(re.search(r'const VER=(\d+)',(D/'core.js').read_text()).group(1))
f=sorted([*(D/'admin').glob('*'),*(D/'fonts').glob('*'),*(D/'icons').glob('desk-*'),D/'app.css',D/'core.js',D/'label.js',D/'config.js'])
(D/'app.json').write_text(json.dumps({'v':v,'shell':2,'setup':json.loads((D.parent/'desktop'/'setup.json').read_text()),'files':{str(x.relative_to(D)):hashlib.sha256(x.read_bytes()).hexdigest() for x in f}},indent=0))
s=(D/'sw.js').read_text();(D/'sw.js').write_text(re.sub(r"const V='taj-[^']+'",f"const V='taj-v{v}'",s))
# رقم النسخة على ملفات الموقع، عشان المتصفح ما يخلطش القديم بالجديد
h=(D/'index.html').read_text();(D/'index.html').write_text(re.sub(r'((?:src|href)="[\w-]+\.(?:js|css))(?:\?v=\d+)?"',lambda m:f'{m[1]}?v={v}"',h))
print('release',v)
# ملفات كل صفحة بتتحمّل مع بعض: اسم متكرر بين ملفين بيوقف الصفحة كلها، فنوقف الرفع لو حصل
import subprocess,sys,tempfile
for g in (['core.js','shopui.js','site.js','fx.js'],['core.js','stock/stock.js'],['core.js','label.js','admin/admin.js']):
    with tempfile.NamedTemporaryFile('w',suffix='.js',delete=False) as t:t.write('\n'.join((D/x).read_text() for x in g))
    r=subprocess.run(['node','--check',t.name],capture_output=True,text=True)
    if r.returncode:sys.exit('تعارض في '+' + '.join(g)+'\n'+r.stderr[:600])
