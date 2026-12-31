# السيرفر (Supabase Edge) — v8.2

نفس كود Apps Script (`Code.gs`) بيشتغل جوه Supabase Edge Function اسمها `portal`، من غير إعادة كتابة.

- `portal/runtime.mjs`: بدايل خدمات جوجل (Date بتوقيت القاهرة، Utilities، Properties، Cache، Lock، UrlFetchApp) + مخزن البيانات في الذاكرة.
- `portal/index.ts`: الـ Edge Function. بتقرا الكود من جدول `portal.code` والبيانات من `portal.rows`، وبتكتب بـ `portal_apply(version, ops)` في transaction واحدة (لو حد كتب في النص، الطلب بيتعاد).
- `notify/`: 🔔 إشعارات الموبايل (Web Push). `index.ts` الاشتراك والتجربة والتشغيل كل ساعة، و`push.mjs` التشفير والتوقيع من غير مكتبات، و`setup.sql` الجداول وpg_cron. مين يوصله إيه وإمتى: `pushDue_` في `Code.gs`. مفاتيح VAPID ومفتاح التشغيل بيتولدوا على السيرفر ومحفوظين في vault بس. النشر: ملف سطر واحد بيستورد `edge/notify/index.ts` من كوميت ثابت. الاختبار: `node tests/push.mjs` و`node tests/notify.mjs`.
- `golden.gs`: اختبار البصمة (كل شاشات القراية لكل مستخدم) عشان نقارن القديم بالجديد.

`Code.gs` هنا هو الأصل، ومكان `AUTH_SECRET` و`SHEET_ID` فيه علامات `__AUTH_SECRET__` و`__SHEET_ID__` (القيم الحقيقية في `portal.code` بس، وما تتكتبش في الريبو: الريبو عام).
النشر: `edge/deploy.mjs` (الخطوات في [DEVELOPER.md](../DEVELOPER.md)). بياخد نسخة الريبو + ثوابت كل مشروع (APP_NAME، SHEET_ID، PORTAL_URL، AUTH_SECRET) من الكود الشغال + `golden.gs` في الآخر، ويكتبها في `portal.code` (body وsha256)، والسيرفر بيحمّلها لوحده.
