# تلاوات

موقع تلاوات وقراء مع لوحة تحكم. Astro (SSR) + SQLite المدمج في Node، ويحتاج Node 22.13 أو أحدث.

## التشغيل
```bash
npm install
npm run seed          # اختياري: بيانات تجريبية بنغمة بدل التلاوة
npm run create-admin
npm run build && npm start   # http://localhost:4321
```
لوحة التحكم: `/admin`

## النشر
- شغّله خلف HTTPS. للتجربة على HTTP من جهاز آخر استخدم `COOKIE_SECURE=false`.
- خلف وكيل عكسي اضبط `security.allowedDomains` في `astro.config.mjs` بنطاقك.
- قاعدة البيانات في `data/tilawat.db`، فاحتفظ بنسخ احتياطية منها.
- ملفات الصوت المرفوعة محلياً تحفظ في `public/uploads/`؛ انسخ هذا المجلد احتياطياً مع قاعدة البيانات.
- الرفع يقبل MP3 وWAV وOGG وM4A وFLAC بحد أقصى 100MiB للملف.
- حدّ محاولات الدخول محفوظ في الذاكرة لعملية واحدة.
- أضف تلاوات تسمح شروط مصدرها باستخدامها.
