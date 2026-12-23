# سيستم تاج
- `docs/` موقع العملاء، و`docs/stock/` تطبيق المخزن على الموبايل، و`docs/admin/` الكاشير والحساب الرئيسي
- `src/worker.js` السيرفر (Cloudflare Workers + D1، من غير فيزا)
- `desktop/` برنامج ويندوز 10 و11. البناء: `sh desktop/build.sh`

التشغيل على Cloudflare: اربط المستودع من Workers، وأمر النشر `npx wrangler deploy`. القواعد الخمسة بتتعمل لوحدها مع أول نشر.
لو الموقع على GitHub Pages: اختار مجلد `/docs`، واكتب رابط السيرفر في `docs/config.js`.
