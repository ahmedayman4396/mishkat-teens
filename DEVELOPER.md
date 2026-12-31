# تسليم الديفلوبر (v8.3، 31 ديسمبر 2026)

الهدف: تراجع السيستم، وتقدر تشغّله على جهازك وتنشر تعديل من غير ما توقّف حد. الشرح بالعربي، والأسامي التقنية زي ما هي.

## 1. تشغيل في 5 دقايق (من غير أي مفاتيح)
محتاج Node 20 أو أحدث.

```bash
git clone https://github.com/ahmedayman4396/mishkat-teens && cd mishkat-teens
node tests/run.mjs                 # كل الاختبارات (~2,200)، من غير نت ولا قاعدة بيانات
node tests/server.mjs help         # تينز كاملة ببيانات وهمية: http://localhost:8200
node tests/server.mjs help-dar     # دار والأونلاين:           http://localhost:8200/?site=dar
node tests/server.mjs hr           # حضور المربين:             http://localhost:8200/hr.html
```

أكواد التجربة: أدمن `99999999`، منسق `60606060`، مربي `70010001`، جودة `90000003`، فرونت ديسك `90000009`. الباقي في `tests/world.mjs`.

## 2. الصورة الكبيرة

```
المتصفح (GitHub Pages)                    Supabase (مشروع لكل قسم)
index.html ──POST {fn, args, tok}──►  Edge Function «portal» ──► portal.code  (كود Code.gs)
help.html / training.html                     │                 portal.rows  (البيانات)
sw.js (إشعارات بس)                            │                 portal.meta  (رقم النسخة)
                                      Edge Function «notify» ◄── pg_cron كل ساعة
hr.html ──► Apps Script + Google Sheet (منفصل تمامًا)
```

| الجزء | المكان | ملاحظة |
|---|---|---|
| الواجهة | `index.html` | ملف واحد من غير build ولا framework. `?site=dar` بيغيّر المشروع والألوان |
| منطق السيستم كله | `edge/Code.gs` | اتكتب الأول لـ Apps Script، ولسه بنفس الأسلوب (ES5 غالبًا) |
| مشغّل الكود | `edge/portal/runtime.mjs` | بدايل صغيرة لخدمات جوجل: تاريخ بتوقيت القاهرة، Utilities، Lock، Cache، وجدول في الذاكرة |
| استقبال الطلبات | `edge/portal/index.ts` | بيحمّل الكود من `portal.code` والبيانات من `portal.rows`، وبيكتب في transaction واحدة |
| الإشعارات | `edge/notify/` | Web Push من غير مكتبات. مين يوصله إيه: `pushDue_` في `Code.gs` |
| حضور المربين | `hr.html` و`apps-script/hr-attendance/` | تطبيق لوحده بشيت لوحده |
| النسخة الليلية | `apps-script/mirror.gs` | شغالة من محرر Apps Script، مش من هنا |
| مركز الشرح ودليل المدرّب | `help/`، `training.html`، `demo/` | الشرح في `help/README.md` |

**المشاريع:** تينز `bggmcvxhcnmyubqhgoqj`، ودار (وجواها الأونلاين كفرع) `guzxcczxsykpfapvqict`. نفس الكود بالظبط، والفرق 4 ثوابت: `APP_NAME` و`SHEET_ID` و`PORTAL_URL` و`AUTH_SECRET`.

## 3. البيانات
- `portal.rows (tab, r, data jsonb)`: كل «تاب» جدول، و`r` رقم الصف. الأعمدة معرّفة في `var T = {…}` وامتداداتها في `Code.gs`. التواريخ متخزنة `{"$d": ms}`.
- أي تغيير في `portal.rows` بيزوّد `portal.meta.version` بـ trigger، وكل صف بياخد رقم الكتابة في `ver`، والممسوح بيتكتب في `portal.dels`. السيرفر بيقرا **اللي اتغيّر بس** (`edge/portal/snap.mjs`)، ولو عدد الصفوف ما ظبطش بيحمّل كله من الأول. مشروع جديد: `edge/portal/setup.sql` ثم `setup-v83.sql` ثم `edge/notify/setup.sql`.
- **سجل الأخطاء** `portal.errors`: `crash` و`db` و`client` (الصفحة) و`busy` و`slow` مشاكل حقيقية وبتوصل للأدمن إشعار، و`msg` = السيستم رفض وقال السبب. بيتعرض في «⚙️ الأدمن ← 🩺 صحة السيستم». ممنوع يتسجل فيه أي حاجة من محتوى الطلب.
- الكتابة بـ `portal_apply(version, ops)`: لو حد كتب في النص بترجع `-1` والطلب بيتعاد (لحد 4 مرات).
- كل الجداول عليها RLS ومن غير policies: مفيش وصول من المتصفح غير عن طريق الـ Edge Functions.
- **عمود جديد:** ضيفه في آخر `cols` في `Code.gs`، وفي `apps-script/mirror.gs`، وفي مشروعين Apps Script الشغالين، وإلا مش هيتنسخ بالليل.

## 4. الدخول والصلاحيات
- كل مستخدم بكود أرقام (`المستخدمين.pin`)، ومعاه أدوار وفروع وأقسام. الكود بيتبعت مع كل طلب، والسيرفر بيتأكد من الدور والنطاق في كل دالة (`need_`، `needFollow_`، `inScope_`، `coachClass_`).
- آخر جزء في `Code.gs` بيبدّل كود أي مستخدم بـ `~U<رقم الصف>` قبل ما يخرج لغير الأدمن. **لازم يفضل آخر حاجة في الملف.**
- محاولات غلط كتير = الدخول بيتقفل 10 دقايق لعنوان الشبكة.
- المنسق ما بيشوفش فلوس. ومفيش أرقام تليفونات في السيستم خالص (قرار من الإدارة).

## 5. تعديل ونشر
1. عدّل `edge/Code.gs` أو `index.html`.
2. `node tools/check.mjs` (كل الفحوصات بأمر واحد، وGitHub بيشغّله لوحده مع كل push). لو قال «نسخة التدريب مش آخر نسخة»: `npm i esbuild` ثم `node demo/build.mjs`.
3. `node tests/compare.mjs قديم.gs edge/Code.gs` بيوريك أي شاشة اتغيّرت من غير قصد.
4. **السيرفر:** `DB='postgresql://…' node edge/deploy.mjs` تجربة، وبعدها `--go`. بيعمل نسخة في `bak` لوحده، وبيقولك أمر الرجوع. تينز الأول، وبعده دار.
5. **الواجهة:** أي push على `main` بينزل على GitHub Pages في دقيقتين أو تلاتة. السيرفر ينزل الأول لو الواجهة محتاجاه.
6. **نسخة تجربة أونلاين:** `node tools/ship.mjs next` بيجهّز النسخة الجديدة ببيانات وهمية في `next/`، وبتتفتح من `next/training.html?as=coord&s=teens`. و`node tools/ship.mjs live` بيرفض لو فيه فحص وقع أو اللي هينزل مش هو اللي اتجرّب.
7. لو زرار اتغيّر: صوّر المانيوال من جديد (`help/README.md`).

الـ Edge Functions نفسها (`portal` و`notify`) بتتنشر بـ Supabase CLI ومن غير JWT (`--no-verify-jwt`)، لأن الدخول جوه الكود. نادر ما بتتغيّر.

## 6. النسخ الاحتياطي والرجوع
- كل ليلة حوالي 2:30: Supabase ← شيت جوجل مقفول. وبعدها حوالي 3:30: الشيت ← جداول `*_snapshot_rows` في Supabase (30 يوم + أول نسخة من كل شهر).
- رجوع البيانات: `edge/restore.mjs` (الشرح في أول الملف). اتجرب يوم 30 ديسمبر على القسمين.
- رجوع الكود: `node edge/deploy.mjs --back bak.<اسم النسخة>`.
- مفيش سيرفر احتياطي لو Supabase نفسها وقعت.

## 7. المطلوب من المراجعة
قايمة النقاط المطلوبة بتوصلك من الأدمن لوحدها، مش هنا، لأن الريبو عام. لو لقيت ثغرة: ابعتها للأدمن على الخاص، وما تفتحش Issue.

حاجات عامة رأيك مهم فيها: تقسيم `Code.gs` (حوالي 7,900 سطر) و`index.html` (حوالي 4,400) من غير تغيير في الشاشات، ونشر تلقائي بـ GitHub Action، ونقل حضور المربين من Apps Script.

## 8. قواعد
- ممنوع تجارب على المشاريع الشغالة. اشتغل على النسخة الوهمية، أو مشروع Supabase بتاعك.
- ممنوع أي بيانات أو صورة حقيقية في الريبو أو في محادثة.
- المفاتيح (`AUTH_SECRET`، مفاتيح Supabase، VAPID) في Supabase وApps Script بس. لو محتاج حاجة اطلب صلاحية بإيميلك، مش مفتاح.
- كل تعديل على البيانات من SQL يتكتب له صف في `سجل_التعديلات`.
- محتوى المنهج والمعايير بيتراجع تربويًا وشرعيًا قبل ما يتغيّر.

## 9. حاجات قديمة ممكن تتمسح
`apps-script/Code.gs` و`apps-script/Index.html` (نسخة ما قبل Supabase)، و`coordinator.html` (تحويل للينك قديم)، ودوال Supabase المقفولة `code-drop` و`portal-test` و`tz-probe`، وschema `draft` في تينز، وجداول `bak` بعد ما ترم 14 يناير يستقر.
