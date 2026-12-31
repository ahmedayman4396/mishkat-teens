# مركز الشرح ودليل المدرّب (v8.4)

- **مركز الشرح** `help.html`: موقع لوحده للتلات أنظمة، بنفس كود الدخول، وبيتفتح كمان جوه السيستم من «❓ إزاي؟». كل حساب بيشوف أسئلة دوره. مين يفتح دليل مين غير دوره: `SEES` في أول `help.html` (المنسق ← المربي، الإدارة ← المربي والمنسق، الأدمن ← الكل). الإخفاء في العرض بس: الملفات نفسها على موقع عام، وكلها ببيانات متألفة.
- **دليل المدرّب** `training.html`: للأدمن. المحتوى في `help/training.js`.
- **العروض** `present.html`: عرض لكل فئة (البورد، الإدارة، المنسقين، المربيين، القرآن، الجودة، الأكاديمي، الفرونت ديسك، أولياء الأمور، الكل). المحتوى في `help/present.js`، واللايف نفس نسخة التدريب وخطواته من `help/tasks.mjs`. لينك مباشر: `present.html?who=coach&s=teens&len=short`. التجربة بالمتصفح: `python3 tests/present.py 8200 board,coach` بعد `node tests/server.mjs help`.
- **وضع التدريب** `present.html?m=train&who=coach&s=teens`: تدريب كامل على الشاشة لكل فئة (مربي، منسق، قرآن، جودة، فرونت ديسك، HR، أونلاين، إدارة، أدمن). الشرايح بتتعمل لوحدها من خطة `help/training.js` وخطوات `help/tasks.mjs`، ومعاها QR للتمارين (`node help/qr.mjs` لو ضفت فئة جديدة).
- **نسخة التدريب** `training.html?as=coord&s=teens` للعرض، و`training.html?try=coach&s=teens` تمارين للمتدربين من غير كود. نفس `edge/Code.gs` شغال جوه المتصفح (`demo/engine.js`) على بيانات وهمية (`demo/teens.json`، `demo/dar.json`).

| عايز | تعمل إيه |
|---|---|
| تعدّل كلام أو تضيف سؤال | `help/tasks.mjs` (الشرح في أول الملف)، وبعده صوّر من جديد |
| تصوّر من جديد بعد تعديل في الواجهة | `npm i playwright-core sharp @fontsource/cairo` مرة واحدة، وبعدها `node help/build.mjs` (أو `node help/build.mjs teens session,absent` لأسئلة معينة) |
| تعمل الفيديوهات من جديد | `npm i playwright-core sharp @fontsource/cairo @napi-rs/canvas` ومعاهم ffmpeg، وبعدها `CAP=/tmp/cap node help/build.mjs` وبعده `CAP=/tmp/cap node help/video.mjs` (ممكن `teens session` لسؤال واحد). `FRAMES=/tmp/x` بيطلّع صور للمراجعة قبل الرندر |
| تعدّل خطة تدريب أو تمرين أو سؤال صعب | `help/training.js` (الشرح في أول الملف) |
| تحدّث نسخة التدريب بعد أي تعديل في السيرفر أو البيانات الوهمية | `npm i esbuild` مرة، وبعدها `node demo/build.mjs` |
| تتأكد إن المانيوال ماشي مع السيستم | `node tests/run.mjs` بيقول لو زرار مكتوب في المانيوال مابقاش موجود، أو لو سؤال اتعدّل وما اتصوّرش |

- كل الصور من النسخة التجريبية (`tests/server.mjs help`، `help-dar`، `hr`)، بأسماء وأكواد متألفة. ممنوع صورة من السيستم الشغال.
- `help/teens.json` و`dar.json` و`hr.json` و`help/img/` بيتعملوا لوحدهم. ما تعدّلش فيهم بإيدك.
- لو الأمر قال ❌ على خطوة: الزرار اتغيّر اسمه أو مكانه. عدّل `hi` و`do` في الخطوة دي.
- كل فيديوهات الدور ورا بعض: `help.html?s=teens#play`.
- لينك سؤال معين: `help.html?s=teens#absent-twice` (و`s=dar` و`s=hr`). ما تغيّرش `id` بعد ما يتنشر، علشان اللينكات اللي اتبعتت.
