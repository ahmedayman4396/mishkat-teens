# السيرفر الجديد (Supabase Edge) — v6.2

نفس كود Apps Script (`Code.gs`) بيشتغل جوه Supabase Edge Function اسمها `portal`، من غير إعادة كتابة.

- `portal/runtime.mjs`: بدايل خدمات جوجل (Date بتوقيت القاهرة، Utilities، Properties، Cache، Lock، UrlFetchApp) + مخزن البيانات في الذاكرة.
- `portal/index.ts`: الـ Edge Function. بتقرا الكود من جدول `portal.code` والبيانات من `portal.rows`، وبتكتب بـ `portal_apply(version, ops)` في transaction واحدة (لو حد كتب في النص، الطلب بيتعاد).
- `golden.gs`: اختبار البصمة (كل شاشات القراية لكل مستخدم) عشان نقارن القديم بالجديد.

الكود نفسه (`Code.gs`) **مش هنا** لأن فيه `AUTH_SECRET`. بيترفع لجدول `portal.code` من محرر Apps Script.
