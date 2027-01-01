// ======================================================================
//          نظام متابعة دار مشكاة — v5 (فروع + أقسام + ترمات + أدوار)
// ======================================================================
var APP_NAME = 'دار مشكاة';
var SHEET_ID = '__SHEET_ID__';
var PORTAL_URL = 'https://ahmedayman4396.github.io/mishkat-teens/';
var SCHEMA = '5.46';   // v5.46: تاب «اعتذارات_المربين» + إعداد kpiApologyPenalty
var VERSION_ = '5.30';

var SS_ = null;   // v5.30: الشيت بيتفتح مرة واحدة في الطلب
function ss_() { return SS_ || (SS_ = SpreadsheetApp.openById(SHEET_ID)); }

// ---------- الجداول: كل جدول = اسم التاب + أعمدته بالترتيب ----------
var T = {
  config:   { name: 'الإعدادات', cols: [['key', 'الإعداد'], ['value', 'القيمة'], ['note', 'الشرح']] },
  branches: { name: 'الفروع', cols: [['code', 'كود الفرع'], ['name', 'اسم الفرع']] },
  sections: { name: 'الأقسام', cols: [['code', 'كود القسم'], ['name', 'اسم القسم'], ['logo', 'اللوجو (اسم ملف أو رابط)'], ['color', 'اللون']] },
  levels:   { name: 'المستويات', cols: [['section', 'كود القسم'], ['name', 'المستوى'], ['age', 'السن المعتاد']] },
  programs: { name: 'البرامج', cols: [['code', 'كود البرنامج'], ['name', 'اسم البرنامج'], ['section', 'كود القسم'], ['type', 'النوع'],
              ['parts', 'الحلقة على أجزاء (نعم / لا)']] },   // v7.7: نعم = حلقة واحدة على كذا يوم (الأونلاين)
  terms:    { name: 'الترمات', cols: [['code', 'كود الترم'], ['program', 'كود البرنامج'], ['name', 'اسم الترم'], ['start', 'تاريخ البداية'],
              ['weeks', 'عدد الأسابيع'], ['days', 'حلقات في الأسبوع'], ['mid', 'أسبوع الميد'], ['final', 'أسبوع الفاينال'],
              ['supportWeeks', 'أسابيع دعم الحفظ'], ['status', 'الحالة'], ['familyWeeks', 'أسابيع نشاط الأسرة'], ['startWeek', 'أول أسبوع على السيستم'], ['hours', 'مدة الحلقة (ساعات)']] },   // v7.1
  cancelled:{ name: 'الحلقات_الملغاة', cols: [['term', 'كود الترم'], ['session', 'رقم الحلقة'], ['cls', 'المجموعة (فاضي = الكل)'], ['reason', 'السبب'], ['by', 'بواسطة']] },
  users:    { name: 'المستخدمين', cols: [['code', 'الكود'], ['name', 'الاسم'], ['email', 'الإيميل'], ['roles', 'الأدوار'],
              ['branch', 'الفرع (فاضي = الكل)'], ['section', 'القسم (فاضي = الكل)'], ['classes', 'المجموعات (فاضي = الكل)'],
              ['contract', 'نوع التعاقد'], ['active', 'نشط'], ['pin', 'كود الدخول (لو فاضي، بيدخل بالكود)'], ['gender', 'النوع (ذكر / أنثى)']] },   // v5.28
  classes:  { name: 'المجموعات', cols: [['name', 'اسم المجموعة'], ['branch', 'كود الفرع'], ['program', 'كود البرنامج'], ['level', 'المستوى'],
              ['coach', 'كود المربي'], ['assistant', 'كود المربي المساعد'], ['day', 'يوم الحلقة'],
              // v5.23: ساعة القرآن المشتركة (أعمدة في الآخر)
              ['quranSlot', 'ساعة القرآن'], ['quranTeach', 'المربي بيدرّس في ساعة القرآن'], ['quranTo', 'تحويل القرآن (المستوى: المجموعة)'],
              // v6.5: الفرونت ديسك بيقترح المربي والمنسق بيوافق
              ['proposedCoach', 'المربي المقترح (مستني موافقة المنسق)'], ['capacity', 'السعة'], ['gender', 'بنين / بنات / مختلط'], ['waGroup', 'لينك جروب الواتساب'], ['slot', 'الميعاد']] },   // v7.4
  students: { name: 'الطلاب', cols: [['code', 'كود الطالب'], ['name', 'اسم الطالب'], ['section', 'كود القسم'], ['branch', 'كود الفرع'],
              ['birth', 'تاريخ الميلاد (أو السنة)'], ['notes', 'ملاحظات'], ['gender', 'النوع (ولد / بنت)'], ['pemail', 'إيميل ولي الأمر'],   // v5.28 / v5.29
              ['phone', 'موبايل ولي الأمر'], ['phone2', 'موبايل تاني'], ['mother', 'اسم الأم'], ['source', 'جه منين']] },   // v6.5: الفرونت ديسك
  enroll:   { name: 'تسجيل_الترم', cols: [['term', 'كود الترم'], ['cls', 'المجموعة'], ['student', 'كود الطالب'], ['studentName', 'اسم الطالب'],
              ['quran', 'مستوى القرآن'], ['from', 'من حلقة'], ['status', 'الحالة'], ['until', 'انسحب من حلقة'], ['by', 'أضيف بواسطة'],
              ['movedTo', 'اتنقل لمجموعة'], ['quranClass', 'حلقة القرآن (لو غير التلقائي)']] },   // v5.24 / v5.25
  quranLevels: { name: 'مستويات_القرآن', cols: [['section', 'كود القسم'], ['name', 'المستوى'], ['type', 'النوع'], ['portion', 'المقرر']] },
  criteria: { name: 'المعايير', cols: [['band', 'الشريحة'], ['group', 'المجموعة'], ['key', 'كود المعيار'], ['name', 'المعيار'], ['framework', 'الإطار'],
              ['d1', 'وصف 1'], ['d2', 'وصف 2'], ['d3', 'وصف 3'], ['d4', 'وصف 4'], ['d5', 'وصف 5'],
              ['d0', 'وصف 0 (لو السلّم بيبدأ من صفر)'], ['active', 'نشط']] },   // v6.4 / v7.4
  ageBands: { name: 'خصائص_السن', cols: [['band', 'الشريحة'], ['from', 'من سن'], ['to', 'إلى سن'], ['cognitive', 'معرفيًا'],
              ['social', 'اجتماعيًا ووجدانيًا'], ['measure', 'طريقة القياس']] },
  projects: { name: 'المشاريع', cols: [['name', 'اسم المشروع'], ['term', 'كود الترم'], ['cls', 'المجموعة (فاضي = كل مجموعات الترم)'], ['due', 'موعد التسليم'], ['status', 'الحالة']] },
  evals:    { name: 'سجل_التقييمات', cols: [['time', 'وقت الإدخال'], ['coachCode', 'كود المربي'], ['coachName', 'اسم المربي'], ['term', 'الترم'],
              ['cls', 'المجموعة'], ['session', 'الحلقة'], ['week', 'الأسبوع'], ['date', 'تاريخ الحلقة'], ['student', 'كود الطالب'],
              ['studentName', 'اسم الطالب'], ['att', 'الحضور'], ['hifz', 'الحفظ'], ['tajweed', 'التجويد'], ['maani', 'المعاني'],
              ['maarifa', 'المعرفة'], ['wijdan', 'الوجدان'], ['amal', 'العمل'], ['family', 'نشاط الأسرة'],
              ['behavior', 'ملاحظة سلوكية'], ['notes', 'ملاحظات'], ['mode', 'نوع المربي'], ['guestFrom', 'زائر من مجموعة'],
              // v5.23: مجالات المحتوى الجديدة (Teens) + مين قيّم القرآن (أعمدة في الآخر)
              ['nafs', 'معرفة النفس'], ['allah', 'معرفة الله'], ['qlink', 'الصلة بالقرآن'], ['ask', 'التساؤل'], ['reflect', 'التأمل'], ['act', 'العمل (Teens)'],
              ['quranBy', 'قيّم القرآن'],
              // v6.4: معايير محتوى عامة للقسم (أساميها من تاب المعايير) + سبب الغياب + فرع الزائر
              ['x1', 'معيار 1'], ['x2', 'معيار 2'], ['x3', 'معيار 3'], ['x4', 'معيار 4'], ['x5', 'معيار 5'], ['x6', 'معيار 6'],
              ['absReason', 'سبب الغياب'], ['guestBranch', 'فرع الزائر'],
              // v8.1: معايير نوع الحلقة (مشروع / بريزنتيشن / نزول)
              ['y1', 'نوع الحلقة: معيار 1'], ['y2', 'نوع الحلقة: معيار 2'], ['y3', 'نوع الحلقة: معيار 3'], ['y4', 'نوع الحلقة: معيار 4'],
              ['y5', 'نوع الحلقة: معيار 5'], ['y6', 'نوع الحلقة: معيار 6'], ['y7', 'نوع الحلقة: معيار 7'], ['y8', 'نوع الحلقة: معيار 8']]
              // v8.4: معايير أكتر لأنواع الحلقات اللي الأدمن بيضيفها، ولأي قسم جديد
              .concat([9, 10, 11, 12, 13, 14, 15, 16].map(function (i) { return ['y' + i, 'نوع الحلقة: معيار ' + i]; }), [7, 8, 9, 10].map(function (i) { return ['x' + i, 'معيار ' + i]; })) },
  classLog: { name: 'سجل_الحلقات', cols: [['time', 'وقت الإدخال'], ['coachCode', 'كود المربي'], ['coachName', 'اسم المربي'], ['term', 'الترم'],
              ['cls', 'المجموعة'], ['session', 'الحلقة'], ['week', 'الأسبوع'], ['date', 'تاريخ الحلقة'], ['present', 'الحاضرين'], ['absent', 'الغياب'],
              ['newsletter', 'النيوزليتر'], ['encourage', 'تشجيع الطلاب'], ['reviewLinks', 'لينكات المراجعة'], ['mode', 'نوع المربي'], ['timing', 'التوقيت'],
              ['familyAsk', 'تذكير الأهالي بالتسميع'], ['coachSent', 'المربي قال إنه بعت (تفاصيل)'], ['stype', 'نوع الحلقة (فاضي = عادية)'],
              ['tk1', 'مهمة إضافية 1'], ['tk2', 'مهمة إضافية 2'], ['tk3', 'مهمة إضافية 3'], ['tk4', 'مهمة إضافية 4']] },   // v8.4
  projLog:  { name: 'سجل_المشاريع', cols: [['time', 'آخر تحديث'], ['coachName', 'اسم المربي'], ['term', 'الترم'], ['cls', 'المجموعة'], ['student', 'كود الطالب'],
              ['studentName', 'اسم الطالب'], ['project', 'المشروع'], ['status', 'الحالة'], ['knowledge', 'المعرفة'], ['understanding', 'الفهم'],
              ['character', 'الخُلق'], ['practice', 'الممارسة'], ['impact', 'الأثر'], ['evidence', 'الدليل']] },
  visits:   { name: 'سجل_الزيارات', cols: [['time', 'وقت الزيارة'], ['coordCode', 'كود المنسق'], ['coordName', 'اسم المنسق'], ['term', 'الترم'],
              ['cls', 'المجموعة'], ['coach', 'المربي'], ['week', 'الأسبوع'], ['punctuality', 'الالتزام بالوقت'], ['preparation', 'التحضير'],
              ['management', 'إدارة الحلقة'], ['engagement', 'تفاعل الطلاب'], ['notes', 'ملاحظات المنسق'],
              // v5.16: استمارة الزيارة الصفية (أعمدة في الآخر)
              ['id', 'رقم الزيارة'], ['date', 'تاريخ الزيارة'], ['kind', 'نوع الزيارة'], ['stage', 'الصف / المرحلة'], ['topic', 'الموضوع / النشاط'], ['nStudents', 'عدد الطلاب'],
              ['from', 'من'], ['to', 'إلى'], ['scores', 'الدرجات (تفاصيل)'], ['envAvg', 'متوسط البيئة الصفية'], ['stuAvg', 'متوسط الطلاب'], ['coachAvg', 'متوسط المربي'],
              ['avg', 'المتوسط العام'], ['summary', 'الملخص العام'], ['strengths', 'نقاط القوة'], ['improve', 'أولويات التحسين'], ['plan', 'خطوات التطوير والدعم'], ['followDate', 'أقرب موعد متابعة']] },
  audit:    { name: 'سجل_التعديلات', cols: [['time', 'الوقت'], ['by', 'بواسطة'], ['what', 'الجدول'], ['key', 'السجل'], ['field', 'الخانة'], ['from', 'كان'], ['to', 'بقى']] }
};
var GUIDE = 'الدليل';

// ---------- ثوابت ----------
var ROLES = { admin: 'أدمن', gm: 'مدير عام', bm: 'مدير فرع', quality: 'جودة', academic: 'هيد أكاديمي', content: 'مسؤول محتوى',
              coord: 'منسق', quranHead: 'هيد قرآن', quranCoord: 'منسق قرآن', behavior: 'أخصائي سلوك', coach: 'مربي', desk: 'فرونت ديسك', hr: 'HR' };   // v7.1: HR = الساعات بس
var ROLE_LIST = ['أدمن', 'مدير عام', 'مدير فرع', 'جودة', 'هيد أكاديمي', 'مسؤول محتوى', 'منسق', 'هيد قرآن', 'منسق قرآن', 'أخصائي سلوك', 'مربي', 'فرونت ديسك', 'HR'];
var FOLLOW_ROLES = ['أدمن', 'مدير عام', 'مدير فرع', 'جودة', 'هيد أكاديمي', 'منسق'];   // يشوفوا لوحة المتابعة
var ATTENDANCE = ['حاضر', 'متأخر', 'غائب', 'مستأذن', 'تعويضي'];
var RATED = ['حاضر', 'متأخر', 'تعويضي'];
var NOT_OBSERVED = 'لم يُلاحظ';
// v5.23: كل أعمدة المعايير في «سجل_التقييمات». المجموعة بتستخدم القرآن + محتوى قسمها (لو ليه معايير خاصة في تاب المعايير) أو المحتوى القديم
var LEGACY_CONTENT_ = ['maarifa', 'wijdan', 'amal'];
var NEW_CONTENT_ = ['nafs', 'allah', 'qlink', 'ask', 'reflect', 'act'];
var GEN_CONTENT_ = ['x1', 'x2', 'x3', 'x4', 'x5', 'x6', 'x7', 'x8', 'x9', 'x10'];   // v6.4: معايير عامة — اسمها ووصفها من تاب المعايير
var TYPE_CONTENT_ = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map(function (i) { return 'y' + i; });   // v8.1: معايير نوع الحلقة
var CRITERIA_KEYS = ['hifz', 'tajweed', 'maani'].concat(LEGACY_CONTENT_, NEW_CONTENT_, GEN_CONTENT_, TYPE_CONTENT_);
var QURAN_KEYS_ = ['hifz', 'tajweed', 'maani'];
var NA_ = 'NA';   // v5.23: المجال ما اتاخدش في الحلقة دي
var FOLLOWUPS = [['family', 'نشاط الأسرة']];   // بيظهر بس في الأسابيع المحددة في «أسابيع نشاط الأسرة» في تاب الترمات
// v5.33: «تشجيع الطلاب» اتشال (العمود فاضل في «سجل_الحلقات» علشان الترتيب، بس مش بيتستخدم)،
// والمهام بقت مسؤولية المنسق: المربي ما بيسجّلهاش، والمنسق بيراجع ويحط تم / لم يتم من صفحة المجموعة.
// القيمة الفاضية = «لسه المنسق ما راجعش».
// v8.0: كل مهمة ليها ميعاد بعد يوم الحلقة (تاني يوم / 3 أيام / 5 أيام — من الإعدادات)، والمنسق يقدر يحط «اتأخر» (نص درجة).
// v8.4: المهام بقت جدول بيتعدّل من «⚙️ الإعدادات ← مهام بعد الحلقة»: الاسم والميعاد والرسالة، ومهام جديدة (4 غير الأساسيين)، ووقف أي مهمة.
//       المهمة الجديدة بتبدأ من حلقات يوم ما اتضافت، والواقفة ما بتتطلبش من يوم ما وقفت، فالحلقات القديمة ما بتتأثرش.
T.taskDefs = { name: 'مهام_الحلقة', cols: [['key', 'الكود'], ['name', 'المهمة'], ['icon', 'الأيقونة'], ['say', 'التذكير اللي بيوصل للمربي'], ['days', 'بعد الحلقة بكام يوم'], ['section', 'القسم (فاضي = الكل)'],
               ['once', 'مرة واحدة لو الحلقة على كذا يوم'], ['msg', 'رسالة جاهزة للأهالي'], ['active', 'شغالة'], ['from', 'من حلقات يوم'], ['to', 'لحد حلقات يوم']] };
var TASK_KEYS_ = ['newsletter', 'reviewLinks', 'familyAsk'], TASK_FREE_ = ['tk1', 'tk2', 'tk3', 'tk4'];
var TASK_DFLT_ = [{ key: 'newsletter', name: 'النيوزليتر', icon: '📰', say: 'ابعت النيوزليتر', cfg: 'taskDayNews', once: 'نعم' }, { key: 'reviewLinks', name: 'لينكات المراجعة', icon: '🔗', say: 'ابعت لينكات المراجعة', cfg: 'taskDayLinks', once: 'لا' },
  { key: 'familyAsk', name: 'تذكير الأهالي بالتسميع', icon: '🎙️', say: 'فكّر الأهالي يبعتوا تسميع أطفالهم', cfg: 'taskDayAsk', once: 'نعم', from: '2027-01-01' }];   // التذكير بالتسميع بدأ مع الترم الثاني
function taskRows_() {
  var rs = rows_(T.taskDefs), by = {}; rs.forEach(function (r) { by[r.key] = r; });
  return TASK_DFLT_.map(function (d) { return by[d.key] || { key: d.key, name: d.name, icon: d.icon, say: d.say, days: Number(config_(d.cfg)) || 0, section: '', once: d.once, msg: '', active: 'نعم', from: d.from || '', to: '' }; })
    .concat(rs.filter(function (r) { return TASK_FREE_.indexOf(r.key) !== -1 && norm_(r.name); }));
}
// [الكود, الاسم, بيانات المهمة]
function tasks_() { var rs = rows_(T.taskDefs); return rs.defs || (rs.defs = taskRows_().map(function (r) { var o = { key: r.key, name: norm_(r.name), icon: norm_(r.icon) || '✅', say: norm_(r.say) || norm_(r.name), days: num_(r.days) || 0, section: norm_(r.section), once: r.once !== 'لا', msg: norm_(r.msg), on: r.active !== 'لا', from: norm_(r.from), to: norm_(r.to) }; return [o.key, o.name, o]; })); }
function task_(k) { return tasks_().filter(function (t) { return t[0] === k; })[0]; }
function taskOff_(t, lg) { var o = t[2], d = norm_(lg.date || lg.time).slice(0, 10), c; if (o.from && d < o.from || o.to && d >= o.to) return true; return !!(o.section && (c = classByName_(lg.cls)) && classSection_(c) !== o.section); }
function taskVal_(lg, k) { var v = norm_(lg[k]); if (v && k !== 'familyAsk') return v; var t = task_(k); return !t || taskOff_(t, lg) ? NA_TASK : v; }
function taskDue_(lg, k) { var d = asDate_(lg.date || lg.time), t = task_(k); return d && t ? addDays_(d, t[2].days) : null; }
// مستنية مراجعة المنسق = ميعادها جه ولسه فاضية (اللي ميعادها لسه ما جاش مش متأخرة على حد)
function taskWait_(lg) { var now = today_(); return tasks_().filter(function (t) { var d = taskDue_(lg, t[0]); return !taskVal_(lg, t[0]) && (!d || d <= now); }); }
function taskUnreviewed_(lg) { return taskWait_(lg).length > 0; }
function taskNotDone_(lg) { return tasks_().some(function (t) { return lg[t[0]] === NOT_DONE; }); }
var DONE = 'تم', NOT_DONE = 'لم يتم', LATE_TASK = 'اتأخر', NA_TASK = 'مش مطلوب';   // v6.4: مهمة مش مطلوبة في الجزء ده
var PROJECT_STATUSES = ['لم يبدأ', 'جاري', 'سلّم', 'متعثر'];
var PROJECT_DONE = 'سلّم';
var PROJECT_DIMS = [['impact', 'اتغير إيه؟']];   // المشروع بيتقاس بأثره بس (معنى الدرجات في «مقاييس_الدرجات»)
var VISIT_CRITERIA = [['punctuality', 'الالتزام بالوقت'], ['preparation', 'التحضير'], ['management', 'إدارة الحلقة'], ['engagement', 'تفاعل الطلاب']];
var ENROLLED = 'مسجل', PENDING = 'مستني تأكيد', WITHDRAWN = 'منسحب', MOVED = 'اتنقل';   // v5.24: اتنقل لمجموعة تانية
var DEFAULT_CONFIG = [
  ['onTimeHours', 13, 'ميعاد تسجيل الحلقة: كام ساعة بعد نهاية يوم الحلقة (13 = اليوم اللي بعدها الساعة 1 الضهر). بعده = متأخر (نص درجة)'],
  ['lateHours', 72, 'بعد كام ساعة يتحسب «فائت» بدل «متأخر»'],
  ['tasksDays', 10, 'المنسق يراجع مهام الحلقة (النيوزليتر، لينكات المراجعة، التذكير بالتسميع) في خلال كام يوم من الحلقة. بعدها بتظهر متأخرة عند الجودة'],
  ['taskDayNews', 1, 'النيوزليتر بيتبعت بعد الحلقة بكام يوم (1 = تاني يوم)'], ['taskDayLinks', 3, 'لينكات المراجعة بتتبعت بعد الحلقة بكام يوم'], ['taskDayAsk', 5, 'تذكير الأهالي يبعتوا تسميع أطفالهم بعد الحلقة بكام يوم'],
  ['coachEditHours', 48, 'المربي يقدر يعدّل حلقته بنفسه لحد كام ساعة بعد ما سجّلها (0 = مايقدرش)'],   // v5.37
  ['kpiW_log', 15, 'KPIs المربين — وزن الالتزام بتسجيل الحلقة في ميعادها (%)'],   // v5.42
  ['kpiW_asmt', 10, 'KPIs المربين — وزن تسليم التقييمات قبل الميعاد (%)'],
  ['kpiW_tasks', 10, 'KPIs المربين — وزن مهام الحلقة: النيوزليتر ولينكات المراجعة والتذكير بالتسميع (%). «اتأخر» بنص'],
  ['kpiW_meet', 10, 'KPIs المربين — وزن حضور الاجتماعات والتدريبات (%)'],
  ['kpiW_visit', 20, 'KPIs المربين — وزن الزيارات الصفية (%)'],
  ['kpiW_eval', 20, 'KPIs المربين — وزن تقييم المنسق (%)'],
  ['kpiW_att', 10, 'KPIs المربين — وزن حضور طلاب المجموعة (%)'],
  ['kpiWarnPenalty', 5, 'KPIs المربين — بيتخصم كام درجة عن كل إنذار'],
  ['kpiGreen', 85, 'KPIs المربين — من كام يبقى أخضر'],
  ['kpiYellow', 70, 'KPIs المربين — من كام يبقى أصفر (أقل منه أحمر)'],
  ['visitWeeks', 4, 'كل مجموعة لازم تتزار مرة كل كام أسبوع'],
  ['coachEvalWeeks', 4, 'كل مربي لازم المنسق يقيّمه مرة كل كام أسبوع (KPIs)'],   // v5.45
  ['kpiApologyPenalty', 3, 'KPIs المربين — بيتخصم كام درجة عن كل اعتذار عن حلقة (الأونلاين بدل الحضور = نص)'],   // v5.46
  ['supportThreshold', 2.5, 'اقتراح «يحتاج دعم في الحفظ» لو متوسط الحفظ أقل من'],
  ['minRatings', 3, 'أقل عدد تقييمات قبل أي حكم أو تنبيه']
];
var COLORS = { blue: '#007baf', green: '#b4d437', light: '#eef7fb', sample: '#fff8e6', border: '#d9e2e8' };


// ======================================================================
//                              قراءة وكتابة
// ======================================================================
function norm_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, tz_(), 'yyyy-MM-dd');
  return String(v == null ? '' : v).trim();
}
function tz_() { try { return Session.getScriptTimeZone() || 'Africa/Cairo'; } catch (e) { return 'Africa/Cairo'; } }
function list_(v) { return norm_(v).split(/[،,]/).map(function (x) { return x.trim(); }).filter(String); }
function num_(v) { var n = Number(v); return isFinite(n) && norm_(v) !== '' ? n : null; }

function sheetOf_(t) {
  var sh = ss_().getSheetByName(t.name);
  if (!sh) throw new Error('التاب «' + t.name + '» مش موجود — شغّل «تجهيز الشيت» من القائمة');
  return sh;
}

// v8.4: على Supabase البيانات في ذاكرة السيرفر، فبنقرا التاب المطلوب بس وعلى طول
function memRows_(t) {
  var out = [], keys = t.cols.map(function (c) { return c[0]; }), n = keys.length;
  UrlFetchApp.mem(t.name).forEach(function (e) {
    var d = e[1] || {}, o = { _r: e[0] }, empty = true;
    for (var i = 0; i < n; i++) { var x = d[keys[i]];
      if (typeof x === 'string') x = x.trim(); else if (x === undefined || x === null) x = ''; else if (typeof x === 'object' && x.$d !== undefined) x = new Date(x.$d); else x = norm_(x);
      if (empty && x !== '') empty = false; o[keys[i]] = x; }
    if (empty) return;
    if (t === T.enroll && o.student) { if (!o.status) o.status = ENROLLED; if (!o.from) o.from = '1'; }
    out.push(o);
  });
  if (t === T.terms) termsAuto_(out);
  return out;
}
// v8.4: فهرس على جدول (بيتعمل مرة في الطلب): بدل ما نلف على كل الصفوف لكل طفل أو مجموعة
function by_(t, a, b, x, y) {
  var rs = rows_(t), k = a + '|' + (b || ''), ix = (rs.ix = rs.ix || {})[k];
  if (!ix) { ix = rs.ix[k] = Object.create(null); rs.forEach(function (r) { var q = r[a] + '|' + (b ? r[b] : ''); (ix[q] = ix[q] || []).push(r); }); }
  return ix[x + '|' + (b ? y : '')] || [];
}
// كل صفوف الجدول كـ objects + رقم الصف (_r)
var CACHE_ = {};
function rows_(t) {
  if (CACHE_[t.name]) return CACHE_[t.name];
  if (sbOn_() && UrlFetchApp.mem) return CACHE_[t.name] = memRows_(t);   // v8.4
  var n = t.cols.length, out = [], vals = scGet_(t);
  if (!vals) {
    if (sbOn_()) vals = sbPrefetch_(t);   // v6.1: من Supabase — كل التابات الناقصة في طلب واحد (وبتتحط في الكاش)
    else {
      var sh = sheetOf_(t), last = sh.getLastRow();
      vals = last >= 2 ? sh.getRange(2, 1, last - 1, n).getValues() : [];
      scPut_(t, vals);
    }
  }
  if (vals.length) {
    vals.forEach(function (r, i) {
      var o = { _r: r.length > n ? r[n] : i + 2 }, empty = true;
      t.cols.forEach(function (c, j) {
        var v = r[j];
        o[c[0]] = v instanceof Date ? v : norm_(v);
        if (norm_(v) !== '') empty = false;
      });
      if (empty) return;
      // تسجيل الترم: لو الحالة أو «من حلقة» فاضيين نعتبره مسجل من أول حلقة
      if (t === T.enroll && o.student) { if (!o.status) o.status = ENROLLED; if (!o.from) o.from = '1'; }
      out.push(o);
    });
  }
  if (t === T.terms) termsAuto_(out);   // v7.6
  CACHE_[t.name] = out;
  return out;
}
// ======================================================================
//   v5.30: كاش جوجل للتابات (السرعة)
//   كل تاب بيتقري من الشيت مرة، ويتحفظ في كاش جوجل لحد 10 دقايق.
//   أي كتابة من البوابة بتغيّر «نسخة» التاب فالكاش القديم ما بيتقريش تاني،
//   وأي تعديل يدوي في الشيت (onEdit) بيعمل نفس الحاجة. ولو الكاش مش شغال لأي سبب: بنقرا من الشيت عادي.
// ======================================================================
var SC_TTL = 600, SC_CHUNK = 40000, SC_MAX_CHUNKS = 20;
var SC_GEN_ = null;   // نسخ التابات في الطلب ده
var SC_OFF_ = false;  // وقت «تجهيز الشيت»: من الشيت على طول
function sc_() { if (SC_OFF_) return null; try { var c = CacheService.getScriptCache(); return c && c.getAll ? c : null; } catch (e) { return null; } }
// أي «CACHE_ = {}» في الكود (بعد القفل مثلًا) = نقرا النسخ تاني علشان نشوف كتابة طلب تاني
function scGens_() {
  if (SC_GEN_ && CACHE_.__gen === SC_GEN_) return SC_GEN_;
  SC_GEN_ = {}; CACHE_.__gen = SC_GEN_;
  var c = sc_(); if (!c) return SC_GEN_;
  try {
    var keys = ['gen|*'].concat(Object.keys(T).map(function (k) { return 'gen|' + T[k].name; }));
    var got = c.getAll(keys) || {};
    keys.forEach(function (k) { SC_GEN_[k] = got[k] || ''; });
    if (!SC_GEN_['gen|*']) { SC_GEN_['gen|*'] = String(Date.now()); c.put('gen|*', SC_GEN_['gen|*'], 21600); }
  } catch (e) {}
  return SC_GEN_;
}
function scKey_(name) {
  var g = scGens_();
  if (g['gen|' + name] === undefined || g['gen|' + name] === null) g['gen|' + name] = '';
  return 'rows|' + (sbOn_() ? 'sb|' : '') + SCHEMA + '|' + g['gen|*'] + '|' + name + '|' + g['gen|' + name];
}
function scEnc_(vals) { return JSON.stringify(vals, function (k, v) { return this[k] instanceof Date ? { $d: this[k].getTime() } : v; }); }
function scDec_(s) { return JSON.parse(s, function (k, v) { return v && typeof v === 'object' && v.$d !== undefined && Object.keys(v).length === 1 ? new Date(v.$d) : v; }); }
function scGet_(t) {
  var c = sc_(); if (!c) return null;
  try {
    var key = scKey_(t.name), head = c.get(key);
    if (!head) return null;
    var n = Number(head), parts = [];
    if (!(n > 0)) return null;
    var keys = []; for (var i = 0; i < n; i++) keys.push(key + '#' + i);
    var got = c.getAll(keys) || {};
    for (var j = 0; j < n; j++) { if (got[keys[j]] == null) return null; parts.push(got[keys[j]]); }
    return scDec_(parts.join(''));
  } catch (e) { return null; }
}
function scPut_(t, vals) {
  var c = sc_(); if (!c) return;
  try {
    var s = scEnc_(vals), n = Math.max(1, Math.ceil(s.length / SC_CHUNK));
    if (n > SC_MAX_CHUNKS) return;   // تاب كبير قوي: يتقري من الشيت على طول
    var key = scKey_(t.name), o = {};
    for (var i = 0; i < n; i++) o[key + '#' + i] = s.slice(i * SC_CHUNK, (i + 1) * SC_CHUNK);
    c.putAll(o, SC_TTL);
    c.put(key, String(n), SC_TTL);
  } catch (e) {}
}
function scBump_(name) {
  if (SB_PRE_) delete SB_PRE_[name];   // v6.1
  var c = sc_(), v = String(Date.now()) + Math.random().toString(36).slice(2, 6);
  scGens_()['gen|' + name] = v;
  if (c) try { c.put('gen|' + name, v, 21600); } catch (e) {}
}
function scFlush_() {
  SB_PRE_ = null;   // v6.1
  var c = sc_(), v = String(Date.now()) + 'f';
  scGens_()['gen|*'] = v;
  if (c) try { c.put('gen|*', v, 21600); } catch (e) {}
}
// أي تعديل يدوي في الشيت: الكاش بتاع التاب ده بيتلغي
function onEdit(e) {
  try { var n = e && e.range ? e.range.getSheet().getName() : ''; if (n) scBump_(n); else scFlush_(); } catch (x) { try { scFlush_(); } catch (y) {} }
}
function toRow_(t, o) { return t.cols.map(function (c) { return o[c[0]] == null ? '' : o[c[0]]; }); }
function append_(t, objs) {
  if (!objs.length) return;
  if (sbOn_()) sbAppend_(t, objs.map(function (o) { return toRow_(t, o); }));
  else {
    var sh = sheetOf_(t);
    sh.getRange(sh.getLastRow() + 1, 1, objs.length, t.cols.length).setValues(objs.map(function (o) { return toRow_(t, o); }));
  }
  delete CACHE_[t.name]; scBump_(t.name);
}
function update_(t, o) {
  if (sbOn_()) sbRpc_('portal_update', { p_tab: t.name, p_r: o._r, p_data: sbObj_(t, toRow_(t, o)) });
  else sheetOf_(t).getRange(o._r, 1, 1, t.cols.length).setValues([toRow_(t, o)]);
  delete CACHE_[t.name]; scBump_(t.name);
}
function setCell_(t, r, key, value) {
  var idx = t.cols.map(function (c) { return c[0]; }).indexOf(key);
  if (sbOn_()) { if (idx < 0) throw new Error('setCell_: عمود مش موجود ' + key); sbRpc_('portal_set_cell', { p_tab: t.name, p_r: r, p_key: key, p_value: sbEnc_(sbCoerce_(value)) }); }
  else sheetOf_(t).getRange(r, idx + 1).setValue(value);
  delete CACHE_[t.name]; scBump_(t.name);
}

// ======================================================================
//   v6.0: التخزين في Supabase
//   لو خاصية المشروع STORE = supabase (ومعاها SUPABASE_URL و SUPABASE_KEY):
//   rows_ و append_ و update_ و setCell_ بيقروا ويكتبوا من Supabase (جدول portal.rows)
//   بدل الشيت، وكل صف محتفظ برقمه القديم في الشيت (_r).
//   الرجوع للشيت: خلّي STORE = sheet. الشيت بيتحدّث كل ليلة من Supabase (mirrorToSheet).
// ======================================================================
var SB_CFG_ = null;
var SB_STATS_ = { n: 0, ms: 0 };   // عدد طلبات Supabase ووقتها في الطلب ده (للقياس)
function sbCfg_() {
  if (SB_CFG_) return SB_CFG_;
  var p = PropertiesService.getScriptProperties().getProperties();
  SB_CFG_ = { store: String(p.STORE || 'sheet').trim(), url: String(p.SUPABASE_URL || '').trim().replace(/\/+$/, ''), key: String(p.SUPABASE_KEY || '').trim() };
  return SB_CFG_;
}
function sbOn_() { var c = sbCfg_(); return c.store === 'supabase' && !!c.url && !!c.key; }
function sbRpc_(fn, body) {
  var c = sbCfg_();
  if (!c.url || !c.key) throw new Error('Supabase مش متظبط: ناقص SUPABASE_URL أو SUPABASE_KEY في إعدادات المشروع');
  var h = { apikey: c.key };
  if (/^eyJ/.test(c.key)) h.Authorization = 'Bearer ' + c.key;
  var retry = fn === 'portal_read', tries = 0, res, code;
  while (true) {
    var t1 = Date.now();
    res = UrlFetchApp.fetch(c.url + '/rest/v1/rpc/' + fn, { method: 'post', contentType: 'application/json', headers: h, payload: JSON.stringify(body), muteHttpExceptions: true });
    SB_STATS_.n++; SB_STATS_.ms += Date.now() - t1;
    code = res.getResponseCode();
    if (code < 300) break;
    if (retry && (code >= 500 || code === 429) && ++tries < 3) { Utilities.sleep(400 * tries); continue; }
    throw new Error('Supabase ' + fn + ' (' + code + '): ' + res.getContentText().slice(0, 300));
  }
  var txt = res.getContentText();
  return txt ? JSON.parse(txt) : null;
}
// التاريخ بيتخزن {$d: ms} زي كاش جوجل
function sbEnc_(v) { return v instanceof Date ? { $d: v.getTime() } : (v == null ? '' : v); }
function sbDec_(v) { return v && typeof v === 'object' && v.$d !== undefined ? new Date(v.$d) : v; }
// زي الشيت: «'نص» بيتخزن من غير العلامة، والنص اللي شكله تاريخ بيتخزن تاريخ
var SB_DATE_RE_ = /^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2})?)?$/;
function sbCoerce_(v) {
  if (typeof v !== 'string') return v;
  if (v.charAt(0) === "'") return v.slice(1);
  var s = v.trim();
  if (!SB_DATE_RE_.test(s)) return v;
  s = s.replace('T', ' ');
  try { return Utilities.parseDate(s, tz_(), s.length > 16 ? 'yyyy-MM-dd HH:mm:ss' : s.length > 10 ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd'); } catch (e) { return v; }
}
function sbObj_(t, arr, raw) {
  var o = {};
  t.cols.forEach(function (c, j) { var v = sbEnc_(raw ? arr[j] : sbCoerce_(arr[j])); if (v !== '') o[c[0]] = v; });   // v8.4: الخانات الفاضية ما بتتخزنش (نص حجم البيانات كان خانات فاضية)
  return o;
}
// v6.1: أول ما تاب يبقى مش في الكاش، بنجيب كل التابات اللي مش في الكاش في طلب Supabase واحد،
// ونحطهم كلهم في كاش جوجل مرة واحدة. قبل كده كان طلب لكل تاب ورا بعض (2–4 ثواني).
var SB_PRE_ = null;
function sbPrefetch_(want) {
  if (!SB_PRE_ || CACHE_.__pre !== SB_PRE_) { SB_PRE_ = {}; CACHE_.__pre = SB_PRE_; }
  if (SB_PRE_[want.name]) return SB_PRE_[want.name];
  var missing = [want], c = sc_();
  if (c) {
    try {
      var all = Object.keys(T).map(function (k) { return T[k]; }).filter(function (t) { return t !== want && !CACHE_[t.name] && !SB_PRE_[t.name]; });
      var keys = all.map(function (t) { return scKey_(t.name); });
      var got = keys.length ? (c.getAll(keys) || {}) : {};
      all.forEach(function (t, i) { if (got[keys[i]] == null) missing.push(t); });
    } catch (e) { missing = [want]; }
  }
  var res = sbRpc_('portal_read', { p_tabs: missing.map(function (t) { return t.name; }) }) || {};
  missing.forEach(function (t) { SB_PRE_[t.name] = sbRows_(t, res[t.name] || []); });
  scPutMany_(missing);
  return SB_PRE_[want.name];
}
// زي scPut_ بس لكذا تاب في putAll واحدة
function scPutMany_(tabs) {
  var c = sc_(); if (!c) return;
  try {
    var o = {};
    tabs.forEach(function (t) {
      var s = scEnc_(SB_PRE_[t.name]), n = Math.max(1, Math.ceil(s.length / SC_CHUNK));
      if (n > SC_MAX_CHUNKS) return;
      var key = scKey_(t.name);
      for (var i = 0; i < n; i++) o[key + '#' + i] = s.slice(i * SC_CHUNK, (i + 1) * SC_CHUNK);
      o[key] = String(n);
    });
    if (Object.keys(o).length) c.putAll(o, SC_TTL);
  } catch (e) {}
}
function sbReadTab_(t) {
  var got = sbRpc_('portal_read', { p_tabs: [t.name] }) || {};
  return sbRows_(t, got[t.name] || []);
}
function sbRows_(t, arr) {
  return arr.map(function (e) {
    var d = e[1] || {};
    var row = t.cols.map(function (c) { var x = d[c[0]]; return x === undefined || x === null ? '' : sbDec_(x); });
    row.push(e[0]);
    return row;
  });
}
function sbAppend_(t, rows) {
  if (rows.length) sbRpc_('portal_append', { p_tab: t.name, p_rows: rows.map(function (r) { return sbObj_(t, r); }) });
}
// ---------- النقل والتأكد والنسخة الليلية (من المحرر) ----------
// بينقل كل التابات من الشيت لـ Supabase، وبيبدّل اللي في Supabase بالكامل. شغّله و STORE لسه sheet.
function migrateToSupabase() {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  var out = [];
  try {
    var ss = ss_();
    Object.keys(T).forEach(function (k) {
      var t = T[k], sh = ss.getSheetByName(t.name);
      if (!sh) { out.push(t.name + ': مفيش تاب'); return; }
      var n = t.cols.length, last = sh.getLastRow();
      var vals = last >= 2 ? sh.getRange(2, 1, last - 1, n).getValues() : [];
      var rows = [];
      vals.forEach(function (r, i) { if (r.some(function (x) { return norm_(x) !== ''; })) rows.push([i + 2, sbObj_(t, r, true)]); });
      var got = sbRpc_('portal_load', { p_tab: t.name, p_rows: rows });
      out.push(t.name + ': ' + rows.length + ' → ' + got);
    });
  } finally { lock.releaseLock(); }
  CACHE_ = {}; scFlush_();
  Logger.log(out.join('\n'));
  return out;
}
// بيقارن كل تاب: rows_ من الشيت ضد rows_ من Supabase، خانة بخانة
function verifySupabase() {
  var cfg = sbCfg_(), res = { sheet: {}, supabase: {} }, bad = [], same = 0;
  SC_OFF_ = true;
  try {
    ['sheet', 'supabase'].forEach(function (s) {
      SB_CFG_ = { store: s, url: cfg.url, key: cfg.key }; CACHE_ = {};
      if (s === 'supabase') { SC_OFF_ = false; SC_GEN_ = null; scFlush_(); }   // v6.1: نجرّب طريق الجلب المجمّع + الكاش
      Object.keys(T).forEach(function (k) {
        try { res[s][k] = rows_(T[k]); } catch (e) { res[s][k] = 'ERR ' + e.message; }
      });
    });
  } finally { SC_OFF_ = false; SB_CFG_ = null; CACHE_ = {}; }
  Object.keys(T).forEach(function (k) {
    var a = JSON.stringify(res.sheet[k]), b = JSON.stringify(res.supabase[k]);
    if (a === b) { same++; return; }
    var A = res.sheet[k], B = res.supabase[k], msg = T[k].name + ': ';
    if (!Array.isArray(A) || !Array.isArray(B)) msg += String(A).slice(0, 80) + ' | ' + String(B).slice(0, 80);
    else {
      msg += A.length + ' ضد ' + B.length;
      for (var i = 0; i < Math.max(A.length, B.length); i++) {
        var x = JSON.stringify(A[i]), y = JSON.stringify(B[i]);
        if (x !== y) { msg += ' — أول فرق: ' + String(x).slice(0, 200) + ' ≠ ' + String(y).slice(0, 200); break; }
      }
    }
    bad.push(msg);
  });
  var out = 'متطابق: ' + same + ' تاب، مختلف: ' + bad.length + (bad.length ? '\n' + bad.join('\n') : '');
  Logger.log(out);
  return out;
}
// نسخة ليلية: Supabase ← الشيت، كل صف في نفس رقمه. الشيت بيبقى للقراية والنسخ الاحتياطي.
function mirrorToSheet() {
  // v6.4: كل تاب لوحده (لو تاب وقع الباقي يكمل)، من غير ما يفضّي التاب قبل الكتابة، ومن غير قوايم منسدلة (الشيت بقى نسخة)،
  // وبيعمل التاب لو جديد، ولو تاب وقع التشغيل بيفشل في الآخر فجوجل بيبعت إيميل
  if (!sbOn_()) { Logger.log('STORE مش supabase — مفيش نسخ'); return; }
  var ss = ss_(), out = [], bad = [];
  Object.keys(T).forEach(function (k) {
    var t = T[k];
    try {
      var n = t.cols.length, data = sbReadTab_(t), sh = ss.getSheetByName(t.name);
      if (!sh) { if (!data.length) return; sh = ss.insertSheet(t.name); }
      if (sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());   // v7.7: أعمدة جديدة أكتر من عرض التاب
      var hdr = sh.getRange(1, 1, 1, n).getValues()[0];
      if (hdr.some(function (h) { return h === '' || h === null; })) sh.getRange(1, 1, 1, n).setValues([t.cols.map(function (c, i) { return hdr[i] || c[1]; })]);
      var maxR = 1; data.forEach(function (r) { if (r[n] > maxR) maxR = r[n]; });
      var grid = [];
      for (var i = 2; i <= maxR; i++) { var e = []; for (var j = 0; j < n; j++) e.push(''); grid.push(e); }
      data.forEach(function (r) { grid[r[n] - 2] = r.slice(0, n); });
      if (grid.length) { var rg = sh.getRange(2, 1, grid.length, n); rg.clearDataValidations(); rg.setValues(grid); }
      var last = sh.getLastRow(), keep = grid.length + 1;
      if (last > keep) sh.getRange(keep + 1, 1, last - keep, Math.max(n, sh.getLastColumn())).clearContent();
      out.push(t.name + ': ' + data.length);
    } catch (err) { bad.push(t.name + ': ' + (err.message || err)); }
  });
  Logger.log(out.join('\n') + (bad.length ? '\n\n⚠️ مشاكل:\n' + bad.join('\n') : ''));
  // لو فيه تاب ما اتنسخش: التشغيل بيتعلّم «فشل» وجوجل بيبعت إيميل لصاحب السكريبت (من غير صلاحيات جديدة)
  if (bad.length) throw new Error('النسخة الليلية: ' + bad.length + ' تاب ما اتنسخش — ' + bad.join(' | ').slice(0, 900));
}
// اختبار كتابة على تاب تجربة (zz_test) — مش بيلمس بيانات حقيقية
function sbSelfTest() {
  var cfg = sbCfg_(), t = { name: 'zz_test', cols: [['a', 'A'], ['d', 'D'], ['n', 'N']] }, log = [];
  SB_CFG_ = { store: 'supabase', url: cfg.url, key: cfg.key }; CACHE_ = {}; SC_OFF_ = true;
  try {
    sbRpc_('portal_load', { p_tab: t.name, p_rows: [] });
    append_(t, [{ a: 'x', d: new Date(2026, 11, 19), n: 5 }, { a: "'0123", d: '2026-12-20', n: '' }]);
    CACHE_ = {}; var rs = rows_(t);
    log.push('append: ' + rs.length + ' صف، أرقام ' + rs.map(function (r) { return r._r; }).join(','));
    log.push('تاريخ: ' + (rs[0].d instanceof Date) + ' / نص شكله تاريخ: ' + (rs[1].d instanceof Date) + ' / علامة: ' + rs[1].a);
    rs[0].a = 'y'; update_(t, rs[0]);
    setCell_(t, rs[1]._r, 'n', 7);
    CACHE_ = {}; rs = rows_(t);
    log.push('update: ' + rs[0].a + ' / setCell: ' + rs[1].n);
    append_(t, [{ a: 'z' }]); CACHE_ = {}; rs = rows_(t);
    log.push('صف تالت رقمه: ' + rs[2]._r);
    sbRpc_('portal_delete', { p_tab: t.name, p_rs: [rs[0]._r] }); CACHE_ = {}; rs = rows_(t);
    log.push('بعد المسح: ' + rs.length + ' صف');
    sbRpc_('portal_load', { p_tab: t.name, p_rows: [] });
  } finally { SB_CFG_ = null; CACHE_ = {}; SC_OFF_ = false; }
  Logger.log(log.join('\n'));
}
// قياس السرعة من المحرر: شاشات الأدمن، من غير كاش ومع الكاش
function sbProfile() {
  var admin = rows_(T.users).filter(function (u) { return /أدمن|admin/i.test(String(u.roles)) && u.active !== 'لا'; })[0];
  if (!admin) { Logger.log('مفيش أدمن'); return; }
  var code = loginKey_(admin), out = [];
  function run(label, f) {
    CACHE_ = {}; SC_GEN_ = null; SB_STATS_ = { n: 0, ms: 0 };
    var t = Date.now(), err = '';
    try { f(); } catch (e) { err = ' خطأ: ' + e.message; }
    out.push(label + ': ' + (Date.now() - t) + 'ms، Supabase ' + SB_STATS_.n + ' طلب = ' + SB_STATS_.ms + 'ms' + err);
  }
  ['followHome', 'followDashboard', 'adminData'].forEach(function (fnName) {
    scFlush_();
    run(fnName + ' (من غير كاش)', function () { API_FUNCS[fnName](code); });
    run(fnName + ' (بالكاش)', function () { API_FUNCS[fnName](code); });
  });
  Logger.log(out.join('\n'));
}
function installMirrorTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (tr) { if (tr.getHandlerFunction() === 'mirrorToSheet') ScriptApp.deleteTrigger(tr); });
  ScriptApp.newTrigger('mirrorToSheet').timeBased().atHour(2).everyDays(1).inTimezone('Africa/Cairo').create();
  Logger.log('النسخة الليلية متركّبة: كل يوم 2 الفجر');
}
function find_(t, pred) { var rs = rows_(t); for (var i = 0; i < rs.length; i++) if (pred(rs[i])) return rs[i]; return null; }
function config_(key) {
  var row = find_(T.config, function (r) { return r.key === key; });
  if (row && num_(row.value) !== null) return num_(row.value);
  for (var i = 0; i < DEFAULT_CONFIG.length; i++) if (DEFAULT_CONFIG[i][0] === key) return DEFAULT_CONFIG[i][1];
  return null;
}
function audit_(by, what, key, field, from, to) {
  append_(T.audit, [{ time: new Date(), by: by, what: what, key: key, field: field, from: from, to: to }]);
}


// ======================================================================
//                         المستخدمين والصلاحيات
// ======================================================================
// كود الدخول: لو الأدمن حط «كود دخول» بيبقى هو اللي بيدخل بيه، وكود المستخدم يفضل ثابت جوه السيستم
function loginKey_(r) { return norm_(r.pin) || norm_(r.code); }
var LOGIN_LOCK_MIN = 10;
var CLIENT_IP_ = '';   // v7.1: السيرفر بيحط عنوان الشبكة — القفل بيبقى على اللي بيخمّن بس، مش على الكل
function failKey_() { return 'loginFails' + (CLIENT_IP_ ? '|' + CLIENT_IP_ : ''); }
function failCount_() { try { return Number(CacheService.getScriptCache().get(failKey_())) || 0; } catch (e) { return 0; } }
function guardLogin_() {
  if (CACHE_.__guard) return;
  var max = Number(cfg_('loginMaxFails')) || 0;
  if (max && failCount_() >= max) throw new Error('محاولات دخول غلط كتير — الدخول متقفل ' + LOGIN_LOCK_MIN + ' دقايق، استنى وجرّب تاني');
  CACHE_.__guard = true;
}
function noteFail_() {
  try {
    var n = failCount_() + 1, max = Number(cfg_('loginMaxFails')) || 0;
    CacheService.getScriptCache().put(failKey_(), String(n), LOGIN_LOCK_MIN * 60);
    if (max && n === max) audit_('السيستم', 'الدخول', '', 'قفل مؤقت', '', n + ' محاولة بكود غلط — الدخول اتقفل ' + LOGIN_LOCK_MIN + ' دقايق');
  } catch (e) {}
  try { Utilities.sleep(800); } catch (e) {}
}
function userByCode_(code) {
  code = norm_(code);
  if (!code) return null;
  var u = find_(T.users, function (r) { return loginKey_(r) === code; });
  if (!u || u.active === 'لا') return null;
  return { code: u.code, name: u.name, roles: list_(u.roles), branch: list_(u.branch), section: list_(u.section),
           classes: list_(u.classes), contract: u.contract, _row: u };
}
function need_(code) {
  guardLogin_();
  var u = userByCode_(code);
  if (!u) { noteFail_(); throw new Error('الكود غير صحيح، سجّل الدخول مرة أخرى'); }
  return u;
}
function has_(u, roles) { return u.roles.some(function (r) { return roles.indexOf(r) !== -1; }); }
function isAdmin_(u) { return has_(u, [ROLES.admin]); }

var MAIN_ = 'أساسي', SMALL_ = 'صغير';   // نوع البرنامج. الصغير (رمضان، شتوي، صيفي) بيمشي جنب الترم الأساسي
function isSmall_(program) { return programOf_(program).type === SMALL_; }
function programOf_(code) { return find_(T.programs, function (p) { return p.code === code; }) || { code: code, name: code, section: '' }; }
function sectionOf_(code) { return find_(T.sections, function (s) { return s.code === code; }) || { code: code, name: code }; }
function classByName_(name) { return find_(T.classes, function (c) { return c.name === norm_(name); }); }
function classSection_(c) { return programOf_(c.program).section; }

// هل المجموعة ضمن نطاق المستخدم (فرع + قسم + مجموعات)؟
function inScope_(u, c) {
  if (isAdmin_(u) || has_(u, [ROLES.gm]) && !u.branch.length && !u.section.length) return true;   // v5.12.1: المدير العام بقسم = قسمه بس
  if (u.branch.length && u.branch.indexOf(c.branch) === -1) return false;
  if (u.section.length && u.section.indexOf(classSection_(c)) === -1) return false;
  if (u.classes.length && u.classes.indexOf(c.name) === -1) return false;
  return true;
}
function isClassCoach_(u, c) { return c.coach === u.code || c.assistant === u.code; }
function followClasses_(u) {
  if (!has_(u, FOLLOW_ROLES)) return [];
  return rows_(T.classes).filter(function (c) { return inScope_(u, c) && clsShown_(c); });
}
function needFollow_(u, clsName) {
  var c = classByName_(clsName);
  if (!c) throw new Error('المجموعة دي مش موجودة');
  if (!has_(u, FOLLOW_ROLES) || !inScope_(u, c)) throw new Error('المجموعة دي مش ضمن صلاحياتك');
  return c;
}


// ======================================================================
//                         الترمات والحلقات
// ======================================================================
// v7.6: 🔒 قفل الترم — المقفول بيفضل يتعرض (شهادات، درجات، تقارير، KPIs)، والتسجيل فيه مقفول.
//   VIEW_.on = الطلب ده من دوال العرض (VIEW_FUNCS_ آخر الملف) • VIEW_.term = ترم قديم متحدد بالاسم من «📚 الترمات اللي فاتت»
var VIEW_ = { on: false, term: '' };
function currentTerm_(programCode) {
  var ts = rows_(T.terms).filter(function (t) { return t.program === programCode; }), t = null;
  if (VIEW_.term) t = ts.filter(function (x) { return x.code === VIEW_.term; })[0];
  else t = ts.filter(function (x) { return x.status === 'حالي'; })[0] || (VIEW_.on && !isSmall_(programCode) ? lastClosed_(ts) : null);   // v7.7: البرنامج الصغير اللي خلص بيتفتح من «الترمات اللي فاتت» بس
  return t ? termInfo_(t) : null;
}
function termStart_(t) { var d = t.start instanceof Date ? t.start : (norm_(t.start) ? new Date(norm_(t.start)) : null); return d && !isNaN(d) ? startOfDay_(d) : null; }
function lastClosed_(ts) {
  return ts.filter(function (t) { return t.status === 'مقفول' && termStart_(t); }).sort(function (a, b) { return termStart_(b) - termStart_(a); })[0] || null;
}
// الترم القادم بيبقى «حالي» لوحده أول يوم فيه، والترم اللي قبله بيتقفل لوحده (في الذاكرة؛ الجدول زي ما هو)
// v7.7: والبرنامج الصغير (رمضان، شتوي، صيفي) بيتقفل لوحده بعد آخر أسبوع فيه بـ 7 أيام، لأن مفيش ترم بعده يقفله
function termsAuto_(ts) {
  var now = today_(), by = {}, small = {}; rows_(T.programs).forEach(function (p) { if (p.type === SMALL_) small[p.code] = true; });
  ts.forEach(function (t) {
    if (t.status !== 'حالي' && t.status !== 'قادم') return;
    var d = termStart_(t); if (t.status === 'قادم' && !(d && d <= now)) return;
    if (small[t.program] && d && now >= addDays_(d, ((num_(t.weeks) || 1) + 1) * 7)) { t.status = 'مقفول'; return; }
    (by[t.program] = by[t.program] || []).push({ t: t, d: d ? d.getTime() : 0 });
  });
  Object.keys(by).forEach(function (p) {
    by[p].sort(function (a, b) { return b.d - a.d; }).forEach(function (x, i) { var st = i ? 'مقفول' : 'حالي'; if (x.t.status !== st) x.t.status = st; });
  });
}
// آخر يوم في فترة الترم: اليوم اللي قبل بداية الترم اللي بعده (null = لسه مفيش ترم بعده بدأ)
function termTo_(term) {
  if (!term || !term.start) return null; var now = today_(), s0 = startOfDay_(term.start), n = null;
  rows_(T.terms).forEach(function (t) { var d = t.program === term.program && t.code !== term.code ? termStart_(t) : null; if (d && d > s0 && d <= now && (!n || d < n)) n = d; });
  return n ? addDays_(n, -1) : null;
}
var DAY_AR_ = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'], MONTH_AR_ = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
// v7.7: أرقام الترم للواجهة: أسابيع، حلقات في الأسبوع، ساعات، وآخر يوم
function planOut_(t) { var e = t.start ? addDays_(t.start, t.weeks * 7 - 1) : null; return { weeks: t.weeks, days: t.days, hours: t.hours, parts: t.parts, small: t.small, start: t.startStr, end: e ? norm_(e) : '', from: t.start ? dayTxt_(startOfDay_(t.start)) : '', to: e ? dayTxt_(e) : '' }; }
function dayTxt_(d) { return DAY_AR_[d.getDay()] + ' ' + d.getDate() + ' ' + MONTH_AR_[d.getMonth()]; }
function nextTerm_(program) {
  return rows_(T.terms).filter(function (t) { return t.program === program && t.status === 'قادم'; }).sort(function (a, b) { var x = termStart_(a), y = termStart_(b); return (x ? x.getTime() : 9e15) - (y ? y.getTime() : 9e15); })[0] || null;
}
function noTermMsg_(program) {
  var last = lastClosed_(rows_(T.terms).filter(function (t) { return t.program === program; })), up = nextTerm_(program), d = up ? termStart_(up) : null;
  return (last ? '🔒 «' + last.name + '» اتقفل، ومفيش تسجيل فيه' : 'مفيش ترم حالي للبرنامج ده') + (up ? '. «' + up.name + '»' + (d ? ' بيبدأ ' + dayTxt_(d) : ' لسه ما اتحددش تاريخ بدايته') : ' — كلّم الأدمن');
}
function soonMsg_(c) { var up = nextTerm_(c.program), d = up ? termStart_(up) : null; return up ? 'المجموعة دي لـ «' + up.name + '»' + (d ? '، وبيبدأ ' + dayTxt_(d) : '') : 'المجموعة دي مالهاش شغل في الترم ده'; }
// آخر مرة حصلت فيها حاجة (زيارة أو تقييم) في الترم ده. اللي حصل قبل بداية الترم بيتعد من أول الترم
function sinceIn_(last, start) { var a = last ? daysSince_(last) : null, b = start ? daysSince_(start) : null; return a === null ? b : b === null ? a : Math.min(a, b); }
// المجموعات اللي ليها شغل في كل ترم (أطفال متسجلين، أو اتفتحت له من الخطة)
var CLS_USE_ = null;
function clsUse_() {
  var e = rows_(T.enroll), sl = rows_(T.slots); if (CLS_USE_ && CLS_USE_.e === e && CLS_USE_.s === sl) return CLS_USE_.m;
  var m = Object.create(null), put = function (c, t) { if (c && t) (m[c] = m[c] || {})[t] = true; };
  e.forEach(function (r) { put(r.cls, r.term); }); sl.forEach(function (r) { if (r.status === SL_DONE_) put(r.cls, r.term); });
  CLS_USE_ = { e: e, s: sl, m: m }; return m;
}
// المجموعة تظهر في الترم المعروض؟ مجموعات الترم اللي فات ما بتزحمش الترم الجديد، والعكس
function clsShown_(c) {
  var t = currentTerm_(c.program), use = clsUse_()[c.name];
  var soon = function () { return Object.keys(use).some(function (k) { var x = find_(T.terms, function (r) { return r.code === k; }); return x && x.status === 'قادم'; }); };
  if (!t) return !VIEW_.term && (!use || !isSmall_(c.program) || soon());   // v7.7: برنامج صغير خلص، أو ترم قديم لبرنامج تاني
  if (use && use[t.code]) return true;
  if (t.status !== 'حالي') return false;      // بنعرض ترم مقفول: مجموعاته بس
  if (!use) return true;                       // لسه جديدة ومفيهاش أطفال
  return soon();
}
function termByCode_(code) {
  var t = find_(T.terms, function (r) { return r.code === code; });
  return t ? termInfo_(t) : null;
}
function termInfo_(t) {
  var weeks = num_(t.weeks) || 12, days = num_(t.days) || 1, prog = programOf_(t.program), parts = days > 1 && prog.parts === 'نعم';   // v7.7: parts = حلقة واحدة على كذا يوم (الأونلاين)
  var start = t.start instanceof Date ? t.start : (norm_(t.start) ? new Date(norm_(t.start)) : null);
  return { code: t.code, program: t.program, name: t.name, start: start, startStr: start ? norm_(start) : '',
           weeks: weeks, days: days, sessions: weeks * days, mid: num_(t.mid), final: num_(t.final),
           supportWeeks: list_(t.supportWeeks).map(Number), familyWeeks: list_(t.familyWeeks).map(Number), status: t.status, startWeek: num_(t.startWeek) || 1, hours: termHours_(t.hours, parts ? days : 1), parts: parts, small: prog.type === SMALL_ };
}
function weekOf_(term, n) { return Math.ceil(n / term.days); }
function weekNow_(term) {
  if (!term.start) return 1;
  var w = Math.floor((today_() - startOfDay_(term.start)) / (7 * 864e5)) + 1;
  return Math.max(1, Math.min(term.weeks, w));
}
function today_() { return startOfDay_(new Date()); }
function startOfDay_(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function parseDate_(s) {
  var m = norm_(s).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3]);
}
function cancelledSet_(term, clsName) {
  var set = {};
  rows_(T.cancelled).forEach(function (r) {
    if (r.term === term.code && (!r.cls || r.cls === clsName)) set[Number(r.session)] = r.reason || 'ملغية';
  });
  return set;
}
function classLogRows_(term, clsName) {
  return term ? by_(T.classLog, 'term', 'cls', term.code, clsName).slice() : [];   // برنامج من غير ولا ترم
}
// v7.4: الحلقة فيها أطفال متسجلين؟ من غيرهم (مجموعة اتفتحت للترم الجاي، أو أطفالها اتنقلوا كلهم) الحلقة ما بتتحسبش ناقصة على حد
function hasKids_(term, clsName, n) {
  var en = rows_(T.enroll), k = term.code + '|' + clsName;
  if (!en.spans) { en.spans = {}; en.forEach(function (e) { var out = e.status === WITHDRAWN || e.status === MOVED; if (!out && e.status !== ENROLLED && e.status !== PENDING) return;
    (en.spans[e.term + '|' + e.cls] = en.spans[e.term + '|' + e.cls] || []).push([num_(e.from) || 1, out && num_(e.until) !== null ? Number(e.until) : Infinity]); }); }
  return (en.spans[k] || []).some(function (s) { return s[0] <= n && n < s[1]; });
}
function sessionList_(term, clsName) {
  var cancelled = cancelledSet_(term, clsName), done = {};
  classLogRows_(term, clsName).forEach(function (r) { done[Number(r.session)] = r; });
  var nowWeek = weekNow_(term), out = [];
  for (var n = 1; n <= term.sessions; n++) {
    var w = weekOf_(term, n);
    out.push({ n: n, week: w, status: done[n] ? 'done' : (cancelled[n] ? 'cancelled' : (w < term.startWeek ? 'before' : (w <= nowWeek ? 'open' : 'future'))),
               reason: cancelled[n] || '', mid: w === term.mid, final: w === term.final, support: term.supportWeeks.indexOf(w) !== -1, family: term.familyWeeks.indexOf(w) !== -1 });
    if (out[out.length - 1].status === 'open' && !hasKids_(term, clsName, n)) { out[out.length - 1].status = 'before'; out[out.length - 1].none = true; }   // v7.4
    if (done[n] && norm_(done[n].stype)) out[out.length - 1].stype = norm_(done[n].stype);   // v8.1
    if (term.parts) out[out.length - 1].part = partOf_(term, n);   // v6.4 / v7.7
  }
  return out;
}
function defaultSession_(list) {
  for (var i = 0; i < list.length; i++) if (list[i].status === 'open') return list[i].n;
  if (!list.some(function (s) { return s.status === 'done'; })) { var none = list.filter(function (s) { return s.none; }).pop(); if (none) return none.n; }   // v7.4: لسه مفيش أطفال
  for (var j = 0; j < list.length; j++) if (list[j].status === 'future') return list[j].n;
  return list.length ? list[list.length - 1].n : 1;
}

// الطلاب المسجلين في المجموعة في حلقة معينة
function classRoster_(term, clsName, n) {
  return rows_(T.enroll).filter(function (e) {
    if (e.term !== term.code || e.cls !== clsName) return false;
    if ((e.status === WITHDRAWN || e.status === MOVED) && num_(e.until) !== null && Number(e.until) <= n) return false;
    if (e.status !== ENROLLED && e.status !== PENDING && e.status !== WITHDRAWN && e.status !== MOVED) return false;
    if (ROSTER_ONLY_ && ROSTER_ONLY_.cls === clsName && ROSTER_ONLY_.n === Number(n) && ROSTER_ONLY_.kids.indexOf(e.student) === -1) return false;   // v7.1
    return (num_(e.from) || 1) <= n;
  }).map(function (e) {
    return { code: e.student, name: e.studentName, quran: e.quran, quranClass: norm_(e.quranClass), pending: e.status === PENDING };
  });
}

// ---------- السن: المعيار بيتقاس على سن الطفل نفسه، مش على المجموعة ----------
// السن بيتحسب في أول الترم علشان الأوصاف ما تتغيرش في نص الترم
function ageAt_(birth, ref) {
  ref = ref || new Date();
  var b = birth instanceof Date ? birth : null, v = norm_(birth);
  if (!b) {
    var m = v.match(/^(\d{4})(?:-(\d{1,2})-(\d{1,2}))?$/);
    if (!m) return null;
    b = new Date(+m[1], m[2] ? +m[2] - 1 : 6, m[3] ? +m[3] : 1);   // سنة بس ← نص السنة
  }
  var a = ref.getFullYear() - b.getFullYear();
  if (ref.getMonth() < b.getMonth() || (ref.getMonth() === b.getMonth() && ref.getDate() < b.getDate())) a--;
  return a >= 2 && a <= 25 ? a : null;
}
function bandForAge_(age) {
  var rs = rows_(T.ageBands);
  for (var i = 0; i < rs.length; i++) {
    var f = num_(rs[i].from), t = num_(rs[i].to);
    if (f !== null && age >= f && (t === null || age <= t)) return rs[i].band;
  }
  return age <= 6 ? 'A' : age <= 9 ? 'B' : age <= 12 ? 'C' : 'D';
}
// سن المجموعة المعتاد (من تاب المستويات) — بيُستخدم بس لو تاريخ ميلاد الطالب مش متسجل
function typicalAge_(c) {
  var sec = classSection_(c);
  var lv = find_(T.levels, function (l) { return l.section === sec && l.name === c.level; });
  var m = lv ? norm_(lv.age).match(/\d+/) : null;
  return m ? Number(m[0]) : (sec === 'dar' ? 7 : 12);
}
function studentBand_(studentCode, c, term) {
  var st = find_(T.students, function (s) { return s.code === studentCode; });
  var ref = term && term.start ? term.start : new Date();
  var age = st ? ageAt_(st.birth, ref) : null, estimated = false;
  if (age === null) { age = typicalAge_(c); estimated = true; }
  return { band: bandForAge_(age), age: age, estimated: estimated };
}
function bandOf_(c) { return bandForAge_(typicalAge_(c)); }
// v5.23: sec = كود القسم. لو تاب المعايير فيه صفوف شريحتها = كود القسم (زي teens)، دي بتبقى معايير المحتوى للقسم ده
function criteriaFor_(band, sec, old) {   // old = والمتوقفة كمان (للحلقات القديمة)
  var all = rows_(T.criteria).filter(function (r) { return old || r.active !== 'لا'; }), rs = all.filter(function (r) { return r.band === band; });
  // v6.4: صفوف شريحتها = كود القسم بتغطي القسم كله (ممكن كمان معايير القرآن بسلّمها)
  var own = sec ? all.filter(function (r) { return r.band === sec && CRITERIA_KEYS.indexOf(r.key) !== -1; }) : [];
  var ownC = own.filter(function (r) { return QURAN_KEYS_.indexOf(r.key) === -1; });
  var keys = QURAN_KEYS_.concat(ownC.length ? ownC.map(function (r) { return r.key; }) : LEGACY_CONTENT_);
  return keys.map(function (k) {
    var mine = own.filter(function (x) { return x.key === k; })[0], r = mine || rs.filter(function (x) { return x.key === k; })[0];
    if (!r) return { key: k, group: '', name: k, framework: '', levels: ['', '', '', '', ''], max: 5 };
    var lv = [r.d1, r.d2, r.d3, r.d4, r.d5], mx = 5, mn = norm_(r.d0) ? 0 : 1;
    if (mine || mn === 0) { mx = 0; lv.forEach(function (t, i) { if (norm_(t)) mx = i + 1; }); mx = Math.max(mn + 1, mx, mine ? 2 : 1); lv = lv.slice(0, mx); }
    if (mn === 0) lv = [r.d0].concat(lv);
    var o = { key: k, group: r.group || (QURAN_KEYS_.indexOf(k) !== -1 ? 'قرآن' : 'محتوى'), name: r.name, framework: r.framework, levels: lv, max: mx };
    if (mn === 0) o.min = 0;
    if (mine && QURAN_KEYS_.indexOf(k) === -1) o.na = true;   // ممكن «NA» = المجال ما اتاخدش في الحلقة
    return o;
  });
}
// v8.1: 🎬 نوع الحلقة — «عادية» (الافتراضي) أو نوع ليه معاييره. النوع بيظهر لو تاب «المعايير» فيه صفوف شريحتها «كود القسم#النوع» (زي teens#project)
// القرآن زي ما هو في كل الأنواع. نوع الحلقة بيتسجل في «سجل_الحلقات»، ودرجاته في أعمدة y1–y8 لوحدها علشان ما تدخلش في متوسط معايير الحلقات العادية.
// v8.4: الأنواع بقت جدول بيتعدّل من «⚙️ الإعدادات ← أنواع الحلقات». نوع من غير معايير خاصة = معايير القسم العادية، بس الحلقة بتتعلّم باسمه.
T.stypes = { name: 'أنواع_الحلقات', cols: [['key', 'الكود'], ['name', 'النوع'], ['icon', 'الأيقونة'], ['section', 'القسم (فاضي = اللي ليه معايير للنوع ده)'], ['noQ', 'من غير تسميع'], ['trip', 'يوم نزول (حضور كل المربيين بساعاتهم)'], ['active', 'شغال']] };
var STYPE_DFLT_ = [['project', 'شغل مشروع', '🛠️'], ['present', 'بريزنتيشن', '🎤'], ['trip', 'نزول أو إيفنت', '🚌']];
function stypeRows_() {
  var rs = rows_(T.stypes), by = {}; rs.forEach(function (r) { by[r.key] = r; });
  return STYPE_DFLT_.map(function (d) { return by[d[0]] || { key: d[0], name: d[1], icon: d[2], section: '', noQ: d[0] === 'trip' ? 'نعم' : 'لا', trip: d[0] === 'trip' ? 'نعم' : 'لا', active: 'نعم' }; })
    .concat(rs.filter(function (r) { return norm_(r.key) && norm_(r.name) && !STYPE_DFLT_.some(function (d) { return d[0] === r.key; }); }));
}
function stypes_(old) { var rs = rows_(T.stypes); rs.defs = rs.defs || stypeRows_().map(function (r) { return [r.key, norm_(r.name), norm_(r.icon) || '🎬', { sec: list_(r.section), noQ: r.noQ === 'نعم', trip: r.trip === 'نعم', on: r.active !== 'لا' }]; }); return old ? rs.defs : rs.defs.filter(function (t) { return t[3].on; }); }
function isTrip_(name) { var n = norm_(name); return !!n && stypes_(true).some(function (t) { return t[3].trip && t[1] === n; }); }
function typeCrit_(band, sec, type, old) { return criteriaFor_(band, sec + '#' + type, old).filter(function (c) { return TYPE_CONTENT_.indexOf(c.key) !== -1; }); }
function typesFor_(sec, old) { var has = {}; rows_(T.criteria).forEach(function (r) { if (TYPE_CONTENT_.indexOf(r.key) !== -1 && (old || r.active !== 'لا')) has[r.band] = true; });
  return stypes_(old).filter(function (t) { return has[sec + '#' + t[0]] || t[3].sec.indexOf(sec) !== -1; }); }
function typedCrit_(band, sec, old) { var seen = {}; return typesFor_(sec, old).reduce(function (a, t) { return a.concat(typeCrit_(band, sec, t[0], old)); }, []).filter(function (c) { if (seen[c.key]) return false; seen[c.key] = true; return true; }); }
function sessTypes_(band, sec) { return typesFor_(sec).map(function (t) { return { key: t[0], name: t[1], icon: t[2], noQ: t[3].noQ, criteria: typeCrit_(band, sec, t[0]) }; }); }
function critOf_(crit, k) { return crit.filter(function (c) { return c.key === k; })[0] || null; }
// قيمة معيار من المربي: رقم صحيح من أقل درجة لأعلى درجة، أو «لم يُلاحظ»، أو NA (للمعايير اللي بتسمح بيه)
function critVal_(c, v) {
  if (v === NOT_OBSERVED) return NOT_OBSERVED;
  if (v === NA_ && c && c.na) return NA_;
  if (v === '' || v === null || v === undefined) return null;
  var x = Number(v), mx = c ? c.max || 5 : 5, mn = c && c.min === 0 ? 0 : 1;
  return x >= mn && x <= mx && Math.floor(x) === x ? x : null;
}
function ageBand_(band) {
  var r = find_(T.ageBands, function (x) { return x.band === band; });
  return r ? { band: band, ages: r.from + (r.to ? '–' + r.to : '+'), cognitive: r.cognitive, social: r.social, measure: r.measure } : null;
}
function bandsPack_(bands, sec) {
  var crit = {}, age = {};
  bands.forEach(function (b) { if (!crit[b]) { crit[b] = criteriaFor_(b, sec); age[b] = ageBand_(b); } });
  return { criteriaByBand: crit, ageBands: age };
}


// ======================================================================
//                                المشاريع
// ======================================================================
function activeProject_(term, clsName) {
  var general = null;
  var rs = rows_(T.projects);
  for (var i = 0; i < rs.length; i++) {
    var p = rs[i];
    if (p.term !== term.code || p.status !== 'مفتوح' || !p.name) continue;
    if (p.cls === clsName) return { name: p.name, due: norm_(p.due) };
    if (!p.cls && !general) general = { name: p.name, due: norm_(p.due) };
  }
  return general;
}
function projectStatus_(term, clsName, projectName) {
  var map = {};
  rows_(T.projLog).forEach(function (r) {
    if (r.term !== term.code || r.cls !== clsName || r.project !== projectName) return;
    var scores = {};
    PROJECT_DIMS.forEach(function (d) { if (num_(r[d[0]]) !== null) scores[d[0]] = Number(r[d[0]]); });
    map[r.student] = { status: r.status, scores: scores, evidence: r.evidence, _r: r._r };
  });
  return map;
}


// ======================================================================
//                              بوابة المربي
// ======================================================================
function branding_(u) {
  var secs = rows_(T.sections).map(function (s) { return { code: s.code, name: s.name, logo: s.logo, color: s.color }; });
  if (u.section.length) return secs.filter(function (s) { return u.section.indexOf(s.code) !== -1; });
  if (isAdmin_(u)) return secs;
  // v5.17: من غير قسم محدد = أقسام المجموعات اللي بيشتغل عليها (علشان المربي ما يشوفش لوجو قسم تاني)
  var used = {};
  rows_(T.classes).forEach(function (c) {
    if (isClassCoach_(u, c) || has_(u, FOLLOW_ROLES) && inScope_(u, c)) used[classSection_(c)] = 1;
  });
  var mine = secs.filter(function (s) { return used[s.code]; });
  return mine.length ? mine : secs;
}
function coachClassList_(u) {
  return rows_(T.classes).filter(function (c) { return isClassCoach_(u, c) && clsShown_(c); }).map(classCard_);
}
function classCard_(c) {
  var p = programOf_(c.program), term = currentTerm_(c.program);
  return { name: c.name, branch: c.branch, program: p.name, section: p.section, level: c.level,
           term: term ? term.name : '', hasTerm: !!term, soon: soonTerm_(c, term), past: term ? '' : pastTerm_(c) };
}

function login(code) {
  try { guardLogin_(); } catch (e) { return { success: false, message: e.message }; }
  var u = userByCode_(code);
  if (!u) { noteFail_(); return { success: false, message: 'الكود غير صحيح' }; }
  var views = [];
  if (has_(u, [ROLES.coach])) views.push('coach');
  if (has_(u, FOLLOW_ROLES)) views.push('follow');
  views = views.concat(opsViews_(u));
  if (isAdmin_(u)) views.push('admin');
  var out = { success: true, code: u.code, name: u.name, roles: u.roles, views: views, sections: branding_(u),
           classes: coachClassList_(u), attendance: ATTENDANCE, rated: RATED, notObserved: NOT_OBSERVED,
           followups: FOLLOWUPS, tasks: tasks_().map(function (t) { return [t[0], t[1], t[2].days, t[2].on ? 1 : 0, t[2].icon, t[2].msg]; }), tasksDays: config_('tasksDays'), projectStatuses: PROJECT_STATUSES, projectDims: PROJECT_DIMS,
           visitCriteria: VISIT_CRITERIA, roleList: ROLE_LIST, scales: scalesPack_(), names: placeNames_() };
  if (Number(cfg_('weakReport'))) out.weakReport = true;   // v6.4: تقرير الضعاف (دار)
  return out;
}

// v7.8: أسامي الفروع والأقسام، علشان يظهر «أكتوبر» و«التجمع» بدل OCT وTG
function placeNames_() {
  var o = {};
  [T.sections, T.branches].forEach(function (t) { rows_(t).forEach(function (r) { if (norm_(r.code)) o[norm_(r.code)] = norm_(r.name) || norm_(r.code); }); });
  return o;
}

// المجموعات اللي ممكن يغطيها كبديل (نفس الفرع)
function substituteClasses(code) {
  var u = need_(code);
  if (!has_(u, [ROLES.coach])) throw new Error('الخاصية دي للمربين');
  return rows_(T.classes).filter(function (c) {
    return !isClassCoach_(u, c) && currentTerm_(c.program) && clsShown_(c);   // v5.20: كل الفروع
  }).map(classCard_);
}

function coachClass_(u, clsName, asSubstitute) {
  var c = classByName_(clsName);
  if (!c) throw new Error('المجموعة دي مش موجودة');
  if (isClassCoach_(u, c)) return { c: c, mode: 'أساسي' };
  if (asSubstitute && has_(u, [ROLES.coach])) return { c: c, mode: 'بديل' };   // v5.20: البديل ممكن يبقى من أي فرع
  throw new Error('المجموعة دي مش ضمن مجموعاتك');
}

// v5.37: مهلة تعديل المربي لحلقته — بترجع الساعات الفاضلة (0 = خلصت / مش حلقته)
function coachEditLeft_(u, term, c, n) {
  var hrs = Number(config_('coachEditHours')) || 0; if (hrs <= 0) return 0;
  var log = find_(T.classLog, function (r) { return r.term === term.code && r.cls === c.name && Number(r.session) === Number(n); });
  if (!log || String(log.coachCode) !== String(u.code)) return 0;
  var t = log.time instanceof Date ? log.time : new Date(String(log.time).replace(' ', 'T'));
  if (isNaN(t)) return 0;
  var left = hrs - (Date.now() - t.getTime()) / 3600000;
  return left > 0 ? Math.round(left * 10) / 10 : 0;
}
function getSession(code, clsName, n, asSubstitute) {
  var u = need_(code), cc = coachClass_(u, clsName, asSubstitute), c = cc.c;
  var term = currentTerm_(c.program);
  if (!term) throw new Error(noTermMsg_(c.program));
  var closed = term.status !== 'حالي'; if (closed && !clsShown_(c)) throw new Error(soonMsg_(c));   // v7.6: مجموعة الترم الجاي
  var list = sessionList_(term, c.name);
  n = num_(n) || (closed ? (list.filter(function (x) { return x.status === 'done'; }).pop() || {}).n : 0) || defaultSession_(list);
  if (n < 1 || n > term.sessions) throw new Error('رقم الحلقة غلط');
  var s = list[n - 1];
  var band = bandOf_(c);
  var res = {
    cls: c.name, level: c.level, program: programOf_(c.program).name, section: classSection_(c), mode: cc.mode,
    term: { code: term.code, name: term.name, weeks: term.weeks, days: term.days, start: term.startStr, hours: term.hours },
    sessions: list, session: s, criteria: criteriaFor_(band, classSection_(c)),
    project: activeProject_(term, c.name), today: norm_(new Date()), shut: closed
  };
  res.projectStatus = res.project ? projectStatus_(term, c.name, res.project.name) : {};
  res.asmts = sessionAsmts_(term, c, n);   // v5.17
  res.absReasons = optionsPack_().absence || [];   // v6.4
  res.examOn = examOn_(c);   // v6.7.1
  res.focus = s.status === 'done' ? null : focusKeys_(res.criteria, term.parts ? s.week : n); // v7.4
  if (s.status !== 'done') { if (!res.asmts.length) res.types = sessTypes_(band, classSection_(c));   // v8.1
    res.critCount = critCount_(term, c.name, (res.types || []).reduce(function (a, t) { return a.concat(t.criteria); }, res.criteria)); }
  var sdl = schedDate_(term, c, n);   // v6.4: آخر ميعاد لتسجيل الحلقة «في ميعادها»
  if (sdl && s.status === 'open' && !closed) { var dl = new Date(sdl.getTime() + (24 + Number(config_('onTimeHours'))) * 36e5); res.deadline = { at: Utilities.formatDate(dl, tz_(), 'yyyy-MM-dd HH:mm'), passed: new Date() > dl }; }
  res.branches = rows_(T.branches).map(function (x) { return { code: x.code, name: x.name }; });
  if (s.status === 'done') {
    res.readonly = true;
    res.saved = savedSession_(term, c.name, n);
    res.editLeft = closed ? 0 : coachEditLeft_(u, term, c, n);   // v5.37
    res.criteria = criteriaUsed_(res.criteria, band, by_(T.evals, 'term', 'cls', term.code, c.name).filter(function (r) { return Number(r.session) === n; }), true);
  } else if (closed) { res.readonly = true; res.closed = true; res.students = [];   // v7.6: الترم اتقفل والحلقة دي ما اتسجلتش
  } else {
    res.readonly = false;
    res.students = classRoster_(term, c.name, n).map(function (st) {
      var b = studentBand_(st.code, c, term);
      st.band = b.band; st.age = b.age; st.ageEstimated = b.estimated;
      var mk = makeupsOf_(by_(T.evals, 'term', 'student', term.code, st.code).slice())[term.code + '|' + s.week];
      if (mk && mk.cls !== c.name) st.madeUp = mk;   // v5.20
      return st;
    });
    var pack = bandsPack_(res.students.map(function (x) { return x.band; }).concat(['A', 'B', 'C', 'D']), classSection_(c));
    res.criteriaByBand = pack.criteriaByBand; res.ageBands = pack.ageBands;
    if (s.support) res.supportInfo = supportForSession_(term, c.name, res.students);
  }
  var tr = trialsFor_(term, c.name, n); if (tr.length) { res.trials = tr; res.trialRes = LEAD_RES_; }   // v8.4
  return res;
}

// v5.20: الطفل عوّض في مجموعة تانية في نفس الأسبوع؟ → { cls, n, date } (الغياب في مجموعته بيتحسب معوَّض)
function makeupsOf_(evs) {
  var m = {}; evs.forEach(function (r) { if (r.att === 'تعويضي') m[r.term + '|' + Number(r.week)] = { cls: r.cls, n: Number(r.session), date: norm_(r.date), by: r.coachName }; });
  return m;
}
function isMadeUp_(r, mk) { var x = mk[r.term + '|' + Number(r.week)]; return r.att === 'غائب' && x && x.cls !== r.cls ? x : null; }
function savedSession_(term, clsName, n) {
  var log = find_(T.classLog, function (r) { return r.term === term.code && r.cls === clsName && Number(r.session) === n; });
  var evs = by_(T.evals, 'term', 'cls', term.code, clsName).filter(function (r) { return Number(r.session) === n; });
  return {
    coach: log ? log.coachName : '', mode: log ? log.mode : '', date: log ? norm_(log.date) : '', timing: log ? log.timing : '', stype: log ? norm_(log.stype) : '',
    present: log ? Number(log.present) || 0 : 0, absent: log ? Number(log.absent) || 0 : 0,
    tasks: log ? tasks_().reduce(function (o, t) { o[t[0]] = taskVal_(log, t[0]); return o; }, {}) : {},
    students: evs.map(function (r) {
      var o = { code: r.student, name: r.studentName, att: r.att, notes: r.notes, behavior: r.behavior, guestFrom: r.guestFrom, scores: {}, follow: {} };
      if (norm_(r.absReason)) o.absReason = norm_(r.absReason);
      CRITERIA_KEYS.forEach(function (k) { o.scores[k] = r[k]; });
      FOLLOWUPS.forEach(function (f) { o.follow[f[0]] = r[f[0]]; });
      return o;
    })
  };
}

// v5.39: ميعاد الحلقة في الجدول (أسبوعها + يوم المجموعة) — null لو الترم مالوش تاريخ بداية
function schedDate_(term, c, n) {
  if (!term.start) return null;
  var ws = addDays_(term.start, (weekOf_(term, n) - 1) * 7), dow = partDay_(term, c, n);
  return dow < 0 ? ws : addDays_(ws, (dow - ws.getDay() + 7) % 7);
}
// v6.4: الحلقة على كذا جزء (زي الأونلاين: «السبت + الخميس») — الترم فيه «حلقات في الأسبوع» = عدد الأجزاء،
// ويوم كل جزء من يوم المجموعة. الجزء الأول = أول يوم من الأيام ييجي من أول الأسبوع (من تاريخ بداية الترم).
function classDays_(c) { return norm_(c.day).split(/\s*[+،,\/]\s*|\s+و\s*/).map(dayIdx_).filter(function (d) { return d >= 0; }); }
function partDay_(term, c, n) {
  var ds = classDays_(c);
  if (!ds.length) return -1;
  if (ds.length === 1 || term.days < 2) return ds[0];
  var ws = addDays_(term.start, (weekOf_(term, n) - 1) * 7), w0 = ws.getDay();
  ds = ds.slice().sort(function (a, b) { return (a - w0 + 7) % 7 - (b - w0 + 7) % 7; });
  return ds[(n - 1) % term.days] !== undefined ? ds[(n - 1) % term.days] : ds[ds.length - 1];
}
function partOf_(term, n) { return term.days > 1 ? ((n - 1) % term.days) + 1 : 0; }
// v5.39: «التوقيت» كان بيتحسب من التاريخ اللي المربي كتبه (وغالبًا يوم التسجيل نفسه) → إعادة حسابه من ميعاد الحلقة
// ووقت الإدخال. بتشتغل كل setup، وبتعدّل بس الصفوف اللي توقيتها مختلف.
function migrate539_() {
  CACHE_ = {};
  var terms = {}, cls = {}, n = 0, ch = [];
  rows_(T.classes).forEach(function (c) { cls[c.name] = c; });
  rows_(T.classLog).forEach(function (r) {
    var term = terms.hasOwnProperty(r.term) ? terms[r.term] : (terms[r.term] = termByCode_(r.term)), c = cls[r.cls];
    var at = r.time instanceof Date ? r.time : (norm_(r.time) ? new Date(norm_(r.time).replace(' ', 'T')) : null);
    if (!term || !c || !at || isNaN(at)) return;
    var sd = schedDate_(term, c, Number(r.session)); if (!sd) return;
    var t = timing_(sd, at); if (t === r.timing) return;
    ch.push(r.cls + ' ح' + r.session + ': ' + r.timing + ' ← ' + t); r.timing = t; update_(T.classLog, r); n++;
  });
  if (n) audit_('النظام', T.classLog.name, 'v5.39', 'إعادة حساب «التوقيت» من ميعاد الحلقة', '', n + ' صف — ' + ch.join('، ').slice(0, 400));
}
// v5.39: dateObj = ميعاد الحلقة في الجدول (مش التاريخ اللي المربي كتبه — كان بيتكتب يوم التسجيل فتطلع «في ميعاده» دايمًا)
function timing_(dateObj, at) {
  var hours = ((at || new Date()) - dateObj) / 36e5 - 24;      // من نهاية يوم الحلقة
  if (hours <= config_('onTimeHours')) return 'في ميعاده';
  if (hours <= config_('lateHours')) return 'متأخر';
  return 'فائت';
}

function saveSession(code, clsName, n, data, asSubstitute) {
  var u = need_(code), cc = coachClass_(u, clsName, asSubstitute), c = cc.c;
  var term = currentTerm_(c.program);
  if (!term) throw new Error(noTermMsg_(c.program));
  n = num_(n);
  if (!n || n < 1 || n > term.sessions) throw new Error('رقم الحلقة غلط');
  data = data || {};
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    CACHE_ = {};
    var s = sessionList_(term, c.name)[n - 1];
    if (s.status === 'done') throw new Error('الحلقة دي اتسجلت قبل كده — تقدر تشوفها من «تقييماتي السابقة»');
    if (s.status === 'cancelled') throw new Error('الحلقة دي ملغية');
    if (s.status === 'before') throw new Error(s.none ? 'مفيش أطفال متسجلين في الحلقة دي' : 'الحلقة دي قبل ما نبدأ نستخدم السيستم — مش محتاجة تتسجل');
    var date = parseDate_(data.date) || today_();
    if (date > today_()) throw new Error('تاريخ الحلقة لسه مجاش');
    if (term.start && date < startOfDay_(term.start)) throw new Error('تاريخ الحلقة قبل بداية الترم');

    var roster = classRoster_(term, c.name, n), byCode = {};
    roster.forEach(function (r) { byCode[r.code] = r; });
    var items = data.students || [];
    var seen = {};
    items.forEach(function (it) { seen[norm_(it.code)] = true; });
    roster.forEach(function (r) { if (!seen[r.code]) throw new Error('بيانات الطالب ' + r.name + ' ناقصة'); });

    var now = new Date(), week = weekOf_(term, n), rowsOut = [], present = 0, absent = 0;
    var swa = sessionAsmts_(term, c, n), asw = swa.length > 0;   // v5.17: أسبوع تقييم = المحتوى في شاشة التقييم
    var aswQ = swa.some(function (a) { return a.nQuran > 0; });   // v5.17.1: القرآن بيفضل في الحلقة إلا لو التقييم فيه قرآن
    var project = activeProject_(term, c.name), projRows = [], secC = classSection_(c), critBy = {};
    var stp = norm_(data.stype) && !asw ? typesFor_(secC).filter(function (t) { return t[0] === norm_(data.stype); })[0] : null, noQ = !!(stp && data.noQ);   // v8.1: نوع الحلقة، و«من غير تسميع»
    if (norm_(data.stype) && !asw && !stp) throw new Error('نوع الحلقة مش موجود — حدّث الصفحة');
    var critFor = function (code) { var b = studentBand_(code, c, term).band; var tc = stp ? typeCrit_(b, secC, stp[0]) : []; return critBy[b] || (critBy[b] = tc.length ? criteriaFor_(b, secC).filter(function (x) { return QURAN_KEYS_.indexOf(x.key) !== -1; }).concat(tc) : criteriaFor_(b, secC)); };
    var guests = data.guests || [];
    items.concat(guests.map(function (g) { g._guest = true; return g; })).forEach(function (it) {
      var sc = norm_(it.code), info = byCode[sc], guestFrom = '';
      var gBranch = '';
      if (it._guest && it.ext) {   // v6.4: طالب من فرع تاني متسجل يدوي (الفرع + الاسم)
        var gName = norm_(it.name).replace(/\s+/g, ' ').slice(0, 80), gb = find_(T.branches, function (x) { return x.code === norm_(it.branch); });
        if (gName.length < 3) throw new Error('اكتب اسم الطالب الزائر');
        if (!gb) throw new Error('اختار فرع الطالب الزائر');
        sc = 'EXT:' + gb.code + ':' + gName; gBranch = gb.code;
        if (seen[sc]) throw new Error(gName + ' متسجل مرتين'); seen[sc] = true;
        info = { code: sc, name: gName }; guestFrom = 'من فرع ' + gb.name;
      } else if (it._guest) {
        var st = find_(T.students, function (x) { return x.code === sc; });
        if (!st) throw new Error('الطالب الزائر مش موجود');
        if (byCode[sc]) throw new Error(st.name + ' مسجل في المجموعة دي أصلًا');
        info = { code: sc, name: st.name };
        guestFrom = currentClassOf_(term.code, sc) || 'مجموعة تانية';
      }
      if (!info) throw new Error('طالب مش مسجل في المجموعة');
      var att = norm_(it.att);
      if (it._guest) att = 'تعويضي';
      if (ATTENDANCE.indexOf(att) === -1) throw new Error('اختار حالة الحضور للطالب ' + info.name);
      var row = { time: now, coachCode: u.code, coachName: u.name, term: term.code, cls: c.name, session: n, week: week, date: date,
                  student: sc, studentName: info.name, att: att, behavior: norm_(it.behavior), notes: norm_(it.notes),
                  mode: cc.mode, guestFrom: guestFrom, guestBranch: gBranch,
                  absReason: (att === 'غائب' || att === 'مستأذن') ? norm_(it.absReason).slice(0, 80) : '' };   // v6.4
      var rated = RATED.indexOf(att) !== -1, crit = critFor(sc), away = !it._guest && qAwayOf_(c, info) ? true : false;
      CRITERIA_KEYS.forEach(function (k) {
        var v = (it.scores || {})[k], cr = critOf_(crit, k);
        if (!rated || !cr) { row[k] = ''; return; }
        if (asw && (aswQ || QURAN_KEYS_.indexOf(k) === -1) && (v === undefined || v === null || v === '')) { row[k] = ''; return; }
        if (noQ && QURAN_KEYS_.indexOf(k) !== -1) { row[k] = away ? '' : NA_; return; }
        if (away && QURAN_KEYS_.indexOf(k) !== -1) { row[k] = ''; return; }   // v5.23: قرآنه مع مربي تاني في ساعة القرآن
        var x = critVal_(cr, v);
        if (x === null) throw new Error('تقييم ناقص للطالب ' + info.name + (cr.max !== 5 || cr.min === 0 ? ' («' + cr.name + '» من ' + (cr.min === 0 ? 0 : 1) + ' لـ ' + cr.max + ')' : ''));
        row[k] = x;
      });
      if (rated && away) { qFillFromX_(row, term, c.name, n); if (noQ && row.hifz === '') QURAN_KEYS_.forEach(function (k) { row[k] = NA_; }); }
      else if (rated && !(asw && aswQ) && !noQ) row.quranBy = u.name;
      FOLLOWUPS.forEach(function (f) {
        var v = norm_((it.follow || {})[f[0]]);
        row[f[0]] = (s.family && (v === DONE || v === NOT_DONE)) ? v : '';
      });
      if (rated) present++; else if (!it._guest) absent++;
      rowsOut.push(row);

      if (project && !it._guest) {
        var p = it.project || {}, pst = norm_(p.status);
        if (asw && !pst) return;
        if (PROJECT_STATUSES.indexOf(pst) === -1) throw new Error('اختار حالة المشروع للطالب ' + info.name);
        var pr = { time: now, coachName: u.name, term: term.code, cls: c.name, student: sc, studentName: info.name, project: project.name, status: pst,
                   evidence: pst === PROJECT_DONE ? norm_(p.evidence).slice(0, 500) : '' };
        PROJECT_DIMS.forEach(function (d) {
          if (pst !== PROJECT_DONE) { pr[d[0]] = ''; return; }
          var x = Number((p.scores || {})[d[0]]);
          if (!(x >= 1 && x <= 5)) throw new Error('تقييم المشروع («' + d[1] + '») ناقص للطالب ' + info.name);
          pr[d[0]] = x;
        });
        projRows.push(pr);
      }
    });

    var logRow = { time: now, coachCode: u.code, coachName: u.name, term: term.code, cls: c.name, session: n, week: week, date: date,
                   present: present, absent: absent, mode: cc.mode, timing: timing_(schedDate_(term, c, n) || date) };   // v5.39
    if (stp) logRow.stype = stp[1];   // v8.1
    tasks_().forEach(function (t) { logRow[t[0]] = ''; });   // v5.33: المنسق هو اللي بيراجع المهام
    // v6.4: الحلقة على جزئين: النيوزليتر في جزء واحد بس (إعداد newsletterPart)، ولينكات المراجعة في كل جزء
    if (term.days > 1 && partOf_(term, n) !== (Number(cfg_('newsletterPart')) || term.days)) tasks_().forEach(function (t) { if (t[2].once) logRow[t[0]] = NA_TASK; });   // v8.0: والتذكير بالتسميع مرة واحدة في الأسبوع برضه

    var supRows = s.support ? supportRows_(u, term, c, n, week, items, byCode) : [];
    append_(T.evals, rowsOut);
    if (!SPLIT_ || splitLog_(logRow)) append_(T.classLog, [logRow]);   // v7.1: المتقسّمة بتتقفل لما آخر مربي يسجّل
    if (supRows.length) append_(T.support, supRows);
    if (projRows.length) upsertProjects_(projRows);
    return { status: 'ok', present: present, absent: absent, timing: logRow.timing };
  } finally {
    lock.releaseLock();
  }
}

function upsertProjects_(items) {
  var existing = {};
  rows_(T.projLog).forEach(function (r) { existing[r.term + '|' + r.cls + '|' + r.project + '|' + r.student] = r; });
  var fresh = [];
  items.forEach(function (it) {
    var old = existing[it.term + '|' + it.cls + '|' + it.project + '|' + it.student];
    if (old) { it._r = old._r; update_(T.projLog, it); } else fresh.push(it);
  });
  append_(T.projLog, fresh);
}

function currentClassOf_(termCode, studentCode) {
  var live = liveTerms_();
  var e = find_(T.enroll, function (r) { return r.term === termCode && r.student === studentCode && r.status !== WITHDRAWN; }) ||
          find_(T.enroll, function (r) { return live[r.term] && r.student === studentCode && r.status !== WITHDRAWN && r.status !== 'مرفوض'; });
  return e ? e.cls : '';
}


// v5.31: المنسق / الإدارة يسجّلوا مهام الحلقة (v5.33: النيوزليتر ولينكات المراجعة — ودي مسؤوليتهم دلوقتي)
// على حلقة المربي سجّلها بس؛ تم ↔ لم يتم، وكل تغيير متسجل باسم اللي عمله.
function followSetTask(code, clsName, n, key, value) {
  var u = need_(code), c = needFollowEdit_(u, clsName);
  var t = tasks_().filter(function (x) { return x[0] === key; })[0];
  if (!t) throw new Error('المهمة دي مش موجودة');
  if ([DONE, LATE_TASK, NOT_DONE].indexOf(value) === -1) throw new Error('اختار: اتبعت، أو اتأخر، أو ما اتبعتش');
  var term = currentTerm_(c.program);
  if (!term) throw new Error(noTermMsg_(c.program));
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var log = find_(T.classLog, function (r) { return r.term === term.code && r.cls === c.name && Number(r.session) === Number(n); });
    if (!log) throw new Error('الحلقة دي لسه المربي ما سجّلهاش — المهام بتتسجل على الحلقة المتسجلة');
    var old = norm_(log[key]);
    if (old === value) return { status: 'same' };
    log[key] = value; update_(T.classLog, log);
    audit_(u.name, 'مهام الحلقة', c.name + ' ح' + n, t[1], old, value);
  } finally { lock.releaseLock(); }
  return { status: 'ok' };
}

// سجل الحلقات اللي اتسجلت (للقراءة فقط)
function myHistory(code, clsName, asSubstitute) {
  var u = need_(code), cc = coachClass_(u, clsName, asSubstitute), c = cc.c;
  var term = currentTerm_(c.program);
  if (!term) return { sessions: [] };
  return {
    term: term.name,
    sessions: classLogRows_(term, c.name).sort(function (a, b) { return Number(a.session) - Number(b.session); }).map(function (r) {
      var t = {}; tasks_().forEach(function (x) { t[x[0]] = taskVal_(r, x[0]); });
      return { n: Number(r.session), week: Number(r.week), date: norm_(r.date), coach: r.coachName, mode: r.mode,
               present: Number(r.present) || 0, absent: Number(r.absent) || 0, timing: r.timing, stype: norm_(r.stype), tasks: t };
    })
  };
}

// بحث عن طالب زائر (نفس الفرع)
function findStudents(code, query, clsName) {
  var u = need_(code);
  if (!has_(u, [ROLES.coach]) && !has_(u, FOLLOW_ROLES) && !isAdmin_(u)) throw new Error('البحث عن الطلاب للمربي والمنسق والإدارة');   // v7.6
  query = norm_(query);
  if (query.length < 2) return [];
  var c = clsName ? classByName_(clsName) : null, sec = c ? classSection_(c) : '';
  return rows_(T.students).filter(function (s) {
    return s.name.indexOf(query) !== -1 && (!u.branch.length || u.branch.indexOf(s.branch) !== -1) && (!sec || s.section === sec);
  }).slice(0, 15).map(function (s) {
    var cls = '';
    Object.keys(liveTerms_()).forEach(function (k) { if (!cls) cls = currentClassOf_(k, s.code); });
    var age = ageAt_(s.birth);
    return { code: s.code, name: s.name, cls: cls, age: age, band: age !== null ? bandForAge_(age) : '' };
  });
}

// المربي يضيف طالب جديد → بيظهر «مستني تأكيد» لحد ما المنسق يأكده
function requestStudent(code, clsName, name, n, birth) {
  var u = need_(code), cc = coachClass_(u, clsName, true), c = cc.c;
  name = norm_(name);
  if (name.length < 3) throw new Error('اكتب اسم الطالب كامل');
  var term = currentTerm_(c.program);
  if (!term) throw new Error(noTermMsg_(c.program));
  var dup = by_(T.enroll, 'term', 'cls', term.code, c.name).filter(function (e) { return e.studentName === name && e.status !== WITHDRAWN; });
  if (dup.length) throw new Error('الاسم ده موجود في المجموعة');
  var sc = newStudentCode_();
  append_(T.students, [{ code: sc, name: name, section: classSection_(c), branch: c.branch, birth: norm_(birth) }]);
  append_(T.enroll, [{ term: term.code, cls: c.name, student: sc, studentName: name, quran: '', from: num_(n) || 1, status: PENDING, by: u.name }]);
  return { code: sc, name: name, pending: true };
}
function newStudentCode_() {
  var max = 0;
  rows_(T.students).forEach(function (s) { var m = s.code.match(/^S(\d+)$/); if (m) max = Math.max(max, Number(m[1])); });
  return 'S' + ('0000' + (max + 1)).slice(-4);
}


// ======================================================================
//                    لوحة المتابعة (منسق / مدير / جودة)
// ======================================================================
function followHome(code) {
  var u = need_(code);
  var cls = followClasses_(u);
  var progs = {};
  cls.forEach(function (c) {
    if (progs[c.program]) return;
    var t = currentTerm_(c.program);
    progs[c.program] = t ? { program: programOf_(c.program).name, term: t.name, weeks: t.weeks, nowWeek: weekNow_(t) } : null;
  });
  return { classes: cls.map(function (c) { return c.name; }), programs: Object.keys(progs).map(function (k) { return progs[k]; }).filter(Boolean) };
}

function followDashboard(code, weekOffset) {
  var u = need_(code);
  var cls = followClasses_(u);
  var users = {};
  rows_(T.users).forEach(function (x) { users[x.code] = x.name; });
  var visits = {};
  rows_(T.visits).forEach(function (v) { visits[v.cls] = { week: v.week, by: v.coordName, term: v.term }; });
  var pendingByClass = {};
  rows_(T.enroll).forEach(function (e) { if (e.status === PENDING) pendingByClass[e.cls] = (pendingByClass[e.cls] || 0) + 1; });

  var out = cls.map(function (c) {
    var term = currentTerm_(c.program);
    var base = { name: c.name, branch: c.branch, level: c.level, program: programOf_(c.program).name,
                 coaches: [c.coach, c.assistant].filter(String).map(function (x) { return users[x] || x; }),
                 pending: pendingByClass[c.name] || 0, lastVisit: visits[c.name] || null };
    if (!term) { base.noTerm = true; return base; }
    var week = Math.max(1, Math.min(term.weeks, weekNow_(term) + (Number(weekOffset) || 0)));
    var list = sessionList_(term, c.name).filter(function (s) { return s.week === week; });
    var logs = {};
    classLogRows_(term, c.name).forEach(function (r) { logs[Number(r.session)] = r; });
    base.term = term.name; base.week = week;
    base.students = classRoster_(term, c.name, (week - 1) * term.days + 1).filter(function (s) { return !s.pending; }).length;
    base.sessions = list.map(function (s) {
      var r = logs[s.n];
      return { n: s.n, week: s.week, part: s.part, status: s.status, reason: s.reason, mid: s.mid, final: s.final,
               log: r ? { coach: r.coachName, mode: r.mode, present: Number(r.present) || 0, absent: Number(r.absent) || 0, timing: r.timing,
                          tasks: tasks_().reduce(function (o, t) { o[t[0]] = taskVal_(r, t[0]); return o; }, {}), wait: taskWait_(r).map(function (t) { return t[1]; }) } : null };
    });
    // v5.33: حلقات مهامها لسه ما اتراجعتش (المنسق)
    base.oldPendingTasks = classLogRows_(term, c.name).filter(function (r) { return Number(r.week) < week && taskUnreviewed_(r); }).length;
    return base;
  });
  return { classes: out };
}

function followClass(code, clsName) {
  var u = need_(code), c = needFollow_(u, clsName);
  var term = currentTerm_(c.program);
  var users = {};
  rows_(T.users).forEach(function (x) { users[x.code] = x.name; });
  var res = { cls: c.name, level: c.level, coaches: [c.coach, c.assistant].filter(String).map(function (x) { return users[x] || x; }), nums: term ? planOut_(term) : null, day: norm_(c.day), slot: norm_(c.slot),
              term: term ? term.name : '', closed: !!term && term.status !== 'حالي', students: [], pending: [], sessions: [] };
  if (!term) return res;
  if (res.closed && !clsShown_(c)) throw new Error(soonMsg_(c) + '. أطفالها من «🛎️ التسجيل والمجموعات»');
  rows_(T.enroll).forEach(function (e) {
    if (e.term !== term.code || e.cls !== c.name) return;
    var st = find_(T.students, function (x) { return x.code === e.student; });
    var age = st ? ageAt_(st.birth, term.start) : null;
    var o = { code: e.student, name: e.studentName, quran: e.quran, from: e.from, status: e.status, until: e.until, by: e.by, movedTo: e.movedTo || '',
              birth: st ? norm_(st.birth) : '', age: age, band: age !== null ? bandForAge_(age) : '', gender: st ? norm_(st.gender) : '', pemail: st ? norm_(st.pemail) : '' };
    if (e.status === PENDING) res.pending.push(o); else res.students.push(o);
  });
  res.sessions = sessionList_(term, c.name);
  res.quranLevels = rows_(T.quranLevels).filter(function (q) { return q.section === classSection_(c); }).map(function (q) { return q.name; });
  res.examSummary = classExamSummary_(term, c);
  res.tasksLog = classTasksLog_(term, c.name);   // v5.21.2
  return res;
}
// v5.21.2: مهام كل حلقة متسجلة (تم / لم يتم + اتأكدت إمتى لو اتأكدت بعدين) + توقيت التسجيل
function classTasksLog_(term, clsName) {
  var conf = {}, c = classByName_(clsName);
  rows_(T.audit).forEach(function (a) { if (a.what === 'مهام الحلقة') conf[a.key + '|' + a.field] = { at: norm_(a.time).slice(0, 10), by: a.by, to: a.to }; });   // v5.31: آخر تغيير (من المربي أو المنسق)
  return classLogRows_(term, clsName).map(function (lg) {
    var sd = c ? schedDate_(term, c, Number(lg.session)) : null;   // v5.39: ميعادها في الجدول
    var o = { n: Number(lg.session), lab: sLab_(term, Number(lg.session)), date: norm_(lg.date), sched: sd ? norm_(sd) : '', timing: lg.timing, coach: lg.coachName, mode: lg.mode, saved: norm_(lg.time).slice(0, 10), tasks: {} }, sent = jparse_(lg.coachSent, {});
    tasks_().forEach(function (t) { var cf = conf[clsName + ' ح' + lg.session + '|' + t[1]]; if (cf && cf.to !== lg[t[0]]) cf = null;
      var due = taskDue_(lg, t[0]), se = sent[t[0]] ? parseDate_(sent[t[0]]) : null;   // v8.0
      o.tasks[t[0]] = { v: taskVal_(lg, t[0]), due: due ? norm_(due).slice(0, 10) : '', wait: !!due && due > today_(), sent: se ? norm_(se).slice(0, 10) : '', off: se && due ? Math.max(0, Math.round((startOfDay_(se) - due) / 864e5)) : 0, at: cf ? cf.at : '', by: cf ? cf.by : '', sup: !!(cf && cf.by !== lg.coachName) }; });
    return o;
  }).sort(function (a, b) { return a.n - b.n; });
}

function followSession(code, clsName, n) {
  var u = need_(code), c = needFollow_(u, clsName);
  var term = currentTerm_(c.program);
  if (!term) throw new Error(noTermMsg_(c.program));
  var band = bandOf_(c);
  var tl = classTasksLog_(term, c.name).filter(function (x) { return x.n === Number(n); })[0] || null;
  return { cls: c.name, n: Number(n), criteria: criteriaUsed_(criteriaFor_(band, classSection_(c)), band, by_(T.evals, 'term', 'cls', term.code, c.name).filter(function (r) { return Number(r.session) === Number(n); }), true), saved: savedSession_(term, c.name, Number(n)), tasksLog: tl };
}

// تأكيد / رفض طالب جديد، أو تسجيل انسحاب
function setEnrollment(code, clsName, studentCode, action, value) {
  var u = need_(code), c = needFollowEdit_(u, clsName);
  var term = currentTerm_(c.program); if (!term) throw new Error(noTermMsg_(c.program));
  if (term.status !== 'حالي' && ['birth', 'gender', 'pemail'].indexOf(action) === -1) throw new Error(noTermMsg_(c.program));   // v7.6: بيانات الطفل بس (للشهادة)
  var e = find_(T.enroll, function (r) { return r.term === term.code && r.cls === c.name && r.student === norm_(studentCode); });
  if (!e) throw new Error('الطالب مش مسجل في المجموعة');
  var before = e.status;
  if (action === 'confirm') e.status = ENROLLED;
  else if (action === 'reject') e.status = 'مرفوض';
  else if (action === 'withdraw') {
    var n = num_(value);
    if (!n) throw new Error('حدد من أنهي حلقة انسحب');
    e.status = WITHDRAWN; e.until = n;
  } else if (action === 'quran') {
    e.quran = norm_(value);
  } else if (action === 'qclass') {   // v5.25: حلقة القرآن للطفل ده بالذات (فاضي = تلقائي حسب المستوى)
    var qv = norm_(value);
    if (qv && qv !== c.name && !qSlotClasses_(c).some(function (x) { return x.name === qv; })) throw new Error('المجموعة دي مش في نفس ساعة القرآن');
    before = norm_(e.quranClass); e.quranClass = qv;
    update_(T.enroll, e);
    audit_(u.name, 'تسجيل الترم', c.name + ' / ' + e.studentName, 'حلقة القرآن', before, qv || 'تلقائي');
    return { status: 'ok' };
  } else if (action === 'pemail') {   // v5.29: إيميل ولي الأمر (أكتر من واحد بـ ;)
    var ps = find_(T.students, function (x) { return x.code === e.student; }), pv = cleanEmails_(value);
    if (!ps) throw new Error('الطالب مش موجود');
    setCell_(T.students, ps._r, 'pemail', pv);
    audit_(u.name, 'الطلاب', e.studentName, 'إيميل ولي الأمر', norm_(ps.pemail) ? 'كان متسجل' : '', pv ? 'اتسجل' : 'اتمسح');
    return { status: 'ok', pemail: pv };
  } else if (action === 'gender') {   // v5.28: ولد / بنت (للشهادة: الطالب / الطالبة)
    var gs = find_(T.students, function (x) { return x.code === e.student; }), gv = norm_(value);
    if (gv && ['ولد', 'بنت'].indexOf(gv) === -1) throw new Error('اختار ولد أو بنت');
    if (!gs) throw new Error('الطالب مش موجود');
    setCell_(T.students, gs._r, 'gender', gv);
    audit_(u.name, 'الطلاب', e.studentName, 'النوع', norm_(gs.gender), gv);
    return { status: 'ok' };
  } else if (action === 'birth') {
    var st = find_(T.students, function (x) { return x.code === e.student; });
    var v = norm_(value);
    if (v && ageAt_(v) === null) throw new Error('اكتب تاريخ الميلاد زي 2019-05-14 أو السنة بس زي 2019');
    setCell_(T.students, st._r, 'birth', v);
    audit_(u.name, 'الطلاب', e.studentName, 'تاريخ الميلاد', norm_(st.birth), v);
    return { status: 'ok', age: ageAt_(v, term.start), band: ageAt_(v, term.start) !== null ? bandForAge_(ageAt_(v, term.start)) : '' };
  } else throw new Error('إجراء غير معروف');
  update_(T.enroll, e);
  audit_(u.name, 'تسجيل الترم', c.name + ' / ' + e.studentName, action, before, e.status + (action === 'quran' ? ' ' + e.quran : ''));
  return { status: 'ok' };
}

// تصحيح تقييم غلط (المنسق) + سجل تعديل — v5.37: والمربي لحلقته خلال المهلة (coachEditHours)
function correctEval(code, clsName, n, studentCode, field, value) {
  var u = need_(code), c, byCoach = false, term;
  try { c = needFollowEdit_(u, clsName); }
  catch (e) {
    var cc; try { cc = coachClass_(u, clsName, true); } catch (x) { throw e; }
    c = cc.c; term = currentTerm_(c.program);
    if (!term || !coachEditLeft_(u, term, c, n)) throw new Error('مهلة تعديل الحلقة خلصت — اطلب من المنسق يصححها');
    byCoach = true;
  }
  term = term || currentTerm_(c.program);
  var allowed = CRITERIA_KEYS.concat(['att', 'notes', 'behavior']).concat(FOLLOWUPS.map(function (f) { return f[0]; }));
  if (allowed.indexOf(field) === -1) throw new Error('الخانة دي مش قابلة للتعديل');
  var r = find_(T.evals, function (x) { return x.term === term.code && x.cls === c.name && Number(x.session) === Number(n) && x.student === norm_(studentCode); });
  if (!r) throw new Error('التقييم مش موجود');
  var v = value;
  if (CRITERIA_KEYS.indexOf(field) !== -1) {
    if (value !== '') {
      var bnd = studentBand_(r.student, c, term).band, cr = critOf_(criteriaFor_(bnd, classSection_(c)).concat(typedCrit_(bnd, classSection_(c), true)), field);
      v = critVal_(cr, value);
      if (v === null) throw new Error('الدرجة لازم من ' + (cr && cr.min === 0 ? 0 : 1) + ' لـ ' + (cr ? cr.max : 5) + (cr && cr.na ? ' أو NA' : ''));
    }
  } else if (field === 'att' && ATTENDANCE.indexOf(norm_(value)) === -1) throw new Error('حالة حضور غير صحيحة');
  var before = r[field];
  if (field === 'att' && norm_(value) === 'تعويضي' && r.att !== 'تعويضي') throw new Error('«تعويضي» للطالب الزائر بس');
  if (field === 'att') {   // v5.37: الحضور اتغير → الدرجات تتمسح لو بقى مش متقيّم، وعدد الحاضرين يتحسب تاني
    v = norm_(value);
    if (RATED.indexOf(v) === -1) CRITERIA_KEYS.forEach(function (k) { if (r[k] !== '' && r[k] !== undefined) setCell_(T.evals, r._r, k, ''); });
  }
  setCell_(T.evals, r._r, field, v);
  if (field === 'att') {
    CACHE_ = {};
    var evs = by_(T.evals, 'term', 'cls', term.code, c.name).filter(function (x) { return Number(x.session) === Number(n); });
    var lg = find_(T.classLog, function (x) { return x.term === term.code && x.cls === c.name && Number(x.session) === Number(n); });
    if (lg) { lg.present = evs.filter(function (x) { return RATED.indexOf(x.att) !== -1; }).length; lg.absent = evs.filter(function (x) { return RATED.indexOf(x.att) === -1 && x.att !== 'تعويضي'; }).length; update_(T.classLog, lg); }
  }
  audit_(u.name + (byCoach ? ' (المربي في المهلة)' : ''), 'سجل التقييمات', c.name + ' ح' + n + ' / ' + r.studentName, field, before, v);
  return { status: 'ok' };
}

function cancelSession(code, clsName, n, reason, allClasses) {
  var u = need_(code), c = needFollowEdit_(u, clsName);
  var term = currentTerm_(c.program);
  n = num_(n);
  if (!n || n > term.sessions) throw new Error('رقم الحلقة غلط');
  if (allClasses && !has_(u, [ROLES.admin, ROLES.bm, ROLES.gm])) throw new Error('إلغاء حلقة لكل المجموعات للأدمن ومدير الفرع بس');
  if (find_(T.classLog, function (r) { return r.term === term.code && r.cls === c.name && Number(r.session) === n; }))
    throw new Error('الحلقة دي اتسجلت فعلًا، ماينفعش تتلغي');
  append_(T.cancelled, [{ term: term.code, session: n, cls: allClasses ? '' : c.name, reason: norm_(reason) || 'ملغية', by: u.name }]);
  return { status: 'ok' };
}

function saveVisit(code, clsName, data) {
  var u = need_(code), c = needFollowEdit_(u, clsName);
  var term = currentTerm_(c.program);
  data = data || {};
  var row = { time: new Date(), coordCode: u.code, coordName: u.name, term: term ? term.code : '', cls: c.name,
              coach: norm_(data.coach), week: term ? weekNow_(term) : '', notes: norm_(data.notes) };
  VISIT_CRITERIA.forEach(function (k) {
    var x = Number((data.scores || {})[k[0]]);
    if (!(x >= 1 && x <= 5)) throw new Error('تقييم «' + k[1] + '» ناقص');
    row[k[0]] = x;
  });
  append_(T.visits, [row]);
  return { status: 'ok' };
}

// تقرير طالب: الحضور + متوسطات المعايير + آخر الحلقات + المتابعات + الملاحظات
function studentReport(code, studentCode, clsName) {   // v7.7: clsName = المجموعة اللي اتفتح منها (لو الطفل في برنامجين)
  var u = need_(code);
  studentCode = norm_(studentCode);
  var st = find_(T.students, function (s) { return s.code === studentCode; });
  if (!st) throw new Error('الطالب مش موجود');
  var enr = by_(T.enroll, 'student', '', studentCode).slice();
  var visible = enr.some(function (e) { var c = classByName_(e.cls); return c && has_(u, FOLLOW_ROLES) && inScope_(u, c); });
  if (!visible) throw new Error('الطالب ده مش ضمن صلاحياتك');
  var evs = by_(T.evals, 'student', '', studentCode).slice(), shown = '';
  // v7.6: أرقام التقرير للترم المعروض بس. الترمات اللي قبله في «رحلة الطالب»
  var inTs = enr.filter(function (e) { var c1 = classByName_(e.cls), t1 = c1 ? currentTerm_(c1.program) : null; return t1 && t1.code === e.term; });
  var inT = inTs.filter(function (e) { return clsName && e.cls === norm_(clsName); }).pop() || inTs.filter(function (e) { return !isSmall_(classByName_(e.cls).program); }).pop() || inTs.pop();
  if (inT) { evs = evs.filter(function (r) { return r.term === inT.term; }); shown = (termByCode_(inT.term) || {}).name || ''; }
  var att = {}; ATTENDANCE.forEach(function (a) { att[a] = 0; });
  var sums = {}, cnt = {};
  CRITERIA_KEYS.forEach(function (k) { sums[k] = 0; cnt[k] = 0; });
  var follow = {}; FOLLOWUPS.forEach(function (f) { follow[f[0]] = { done: 0, total: 0 }; });
  var notes = [], behavior = [], mk = makeupsOf_(evs), madeUp = 0;
  evs.forEach(function (r) {
    if (isMadeUp_(r, mk)) { madeUp++; return; }   // v5.20: غاب وعوّض في نفس الأسبوع = مش غياب
    if (att[r.att] !== undefined) att[r.att]++;
    CRITERIA_KEYS.forEach(function (k) { var x = num_(r[k]); if (x !== null) { sums[k] += x; cnt[k]++; } });
    FOLLOWUPS.forEach(function (f) { if (r[f[0]]) { follow[f[0]].total++; if (r[f[0]] === DONE) follow[f[0]].done++; } });
    if (r.notes) notes.push({ n: r.session, text: r.notes, coach: r.coachName });
    if (r.behavior) behavior.push({ n: r.session, text: r.behavior, coach: r.coachName });
  });
  var avg = {};
  CRITERIA_KEYS.forEach(function (k) { avg[k] = cnt[k] ? Math.round(sums[k] / cnt[k] * 10) / 10 : null; });
  var attended = att['حاضر'] + att['متأخر'] + att['تعويضي'];
  var last = inT || enr[enr.length - 1], c = last ? classByName_(last.cls) : null;
  var term0 = c ? currentTerm_(c.program) : null;
  var sb = c ? studentBand_(studentCode, c, term0) : { band: bandForAge_(ageAt_(st.birth) || 12), age: ageAt_(st.birth), estimated: false };
  var band = sb.band;
  // النمو: متوسط أول 3 تقييمات مقابل آخر 3
  var growth = {};
  CRITERIA_KEYS.forEach(function (k) {
    var xs = evs.map(function (r) { return num_(r[k]); }).filter(function (x) { return x !== null; });
    var min = config_('minRatings');
    if (xs.length >= min * 2) {
      var a = xs.slice(0, min), b = xs.slice(-min);
      growth[k] = Math.round((avg_(b) - avg_(a)) * 10) / 10;
    } else growth[k] = null;
  });
  return {
    student: st.name, code: st.code, term: shown, cls: last ? last.cls : '', quran: last ? last.quran : '', criteria: criteriaUsed_(criteriaFor_(band, c ? classSection_(c) : st.section), band, evs),
    age: sb.age, ageEstimated: sb.estimated, ageBand: ageBand_(band),
    total: evs.length - madeUp, madeUp: madeUp, attendance: att, attendanceRate: evs.length - madeUp ? Math.round(attended / (evs.length - madeUp) * 100) : null,
    averages: avg, counts: cnt, growth: growth, minRatings: config_('minRatings'), follow: follow,
    sessions: evs.slice(-10).reverse().map(function (r) {
      var o = { n: Number(r.session), week: Number(r.week), date: norm_(r.date), att: r.att, coach: r.coachName, guestFrom: r.guestFrom, cls: r.cls, madeUp: isMadeUp_(r, mk) };
      CRITERIA_KEYS.forEach(function (k) { o[k] = r[k]; });
      return o;
    }),
    notes: notes.slice(-6).reverse(), behavior: behavior.slice(-6).reverse(),
    exam: examReport_(studentCode, c ? classSection_(c) : (st.section || 'teens'), band),
    journey: studentJourney_(studentCode)   // v6.4
  };
}
// v5.23: معايير المجموعة + أي معايير قديمة ليها درجات متسجلة (علشان الحلقات اللي قبل التغيير تفضل ظاهرة)
// strict (حلقة واحدة): المحتوى اللي ليه درجات بس — علشان الحلقة القديمة تتعرض بمعاييرها
function criteriaUsed_(crit, band, evs, strict) {
  var used = function (k) { return evs.some(function (r) { return norm_(r[k]) !== ''; }); };
  var have = {}, base = crit;
  if (strict && evs.length) { var b2 = crit.filter(function (c) { return c.group === 'قرآن' || used(c.key); }), cur = crit.map(function (c) { return c.key; });
    if (b2.length > QURAN_KEYS_.length || CRITERIA_KEYS.some(function (k) { return cur.indexOf(k) === -1 && used(k); })) base = b2; }   // v7.5: حلقة كل معاييرها قديمة تتعرض من غير أعمدة الجديد الفاضية
  base.forEach(function (c) { have[c.key] = true; });
  var secs = rows_(T.sections).map(function (s) { return s.code; }), extra = secs.reduce(function (a, s) { return a.concat(criteriaFor_(band, s, true), typedCrit_(band, s, true)); }, criteriaFor_(band, '', true)).filter(function (c) {
    if (have[c.key] || !used(c.key)) return false; have[c.key] = true; return true; });
  return base.concat(extra);
}
function avg_(xs) { return xs.reduce(function (a, b) { return a + b; }, 0) / xs.length; }

function classStudents(code, clsName) {
  var u = need_(code), c = needFollow_(u, clsName);
  var term = currentTerm_(c.program);
  if (!term) return [];
  return by_(T.enroll, 'term', 'cls', term.code, c.name).filter(function (e) { return e.status !== 'مرفوض'; })
    .map(function (e) { return { code: e.student, name: e.studentName, status: e.status }; });
}


// ======================================================================
//                                الأدمن
// ======================================================================
function needAdmin_(code) {
  var u = need_(code);
  if (!isAdmin_(u)) throw new Error('الصفحة دي للأدمن بس');
  return u;
}
// v5.29: إيميلات ولي الأمر — بيقبل أكتر من إيميل مفصولين بـ ; أو , أو مسافة، وبيرجّعهم بـ «; »
function cleanEmails_(v) {
  var list = norm_(v).split(/[;,،\s]+/).filter(String);
  list.forEach(function (m) { if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) throw new Error('الإيميل ده شكله غلط: ' + m); });
  return list.filter(function (m, i) { return list.indexOf(m) === i; }).join('; ');
}
function adminData(code) {
  var me = needAdmin_(code);
  return {
    me: me.code, users: rows_(T.users).map(function (r) {
      var roles = list_(r.roles), key = loginKey_(r);
      return { code: r.code, name: r.name, email: r.email, roles: roles, branch: r.branch, section: r.section,
               classes: r.classes, contract: r.contract, active: r.active !== 'لا', pin: norm_(r.pin), gender: norm_(r.gender),
               weak: secureRoles_(roles) && key.length < secureLen_() };
    }),
    secureLen: secureLen_(), secureRoles: SECURE_ROLES,
    branches: rows_(T.branches).map(function (b) { return { code: b.code, name: b.name }; }),
    sections: rows_(T.sections).map(function (s) { return { code: s.code, name: s.name }; }),
    classes: rows_(T.classes).map(function (c) { return c.name; }),
    terms: rows_(T.terms).map(function (t) { var i = termInfo_(t); return { code: i.code, program: programOf_(i.program).name, name: i.name,
             start: i.startStr, weeks: i.weeks, days: i.days, mid: i.mid, final: i.final, status: i.status }; }),
    roles: ROLE_LIST
  };
}
function adminSaveUser(code, data) {
  var admin = needAdmin_(code);
  data = data || {};
  var uc = norm_(data.code), name = norm_(data.name);
  if (!/^\d{4,8}$/.test(uc)) throw new Error('الكود لازم 4 لـ 8 أرقام');
  if (name.length < 3) throw new Error('اكتب الاسم');
  var roles = (data.roles || []).filter(function (r) { return ROLE_LIST.indexOf(r) !== -1; });
  if (!roles.length) throw new Error('اختار دور واحد على الأقل');
  var row = find_(T.users, function (r) { return r.code === uc; });
  var pin = norm_(data.pin);
  if (pin) {
    if (!/^\S{4,20}$/.test(pin)) throw new Error('كود الدخول من 4 لـ 20 حرف أو رقم، من غير مسافات');
    if (/^\d+$/.test(pin) && (pin.charAt(0) === '0' || pin.length > 12)) throw new Error('كود الدخول لو أرقام بس: مايبدأش بصفر ومايزيدش عن 12 رقم');
  }
  var key = pin || uc;
  var clash = find_(T.users, function (r) { return r.code !== uc && (loginKey_(r) === key || (pin && norm_(r.code) === pin)); });
  if (clash) throw new Error('كود الدخول ده مينفعش لأنه نفس كود «' + clash.name + '» — اختار كود تاني');
  if (secureRoles_(roles) && key.length < secureLen_())
    throw new Error('الأدوار دي بتشوف بيانات حساسة — كود الدخول لازم يكون ' + secureLen_() + ' حروف/أرقام على الأقل (دوس 🎲 يطلعلك واحد)');
  var o = { code: uc, name: name, email: norm_(data.email), roles: roles.join('، '), branch: norm_(data.branch), section: norm_(data.section),
            classes: norm_(data.classes), contract: norm_(data.contract), active: data.active === false ? 'لا' : 'نعم', pin: pin,
            gender: ['ذكر', 'أنثى'].indexOf(norm_(data.gender)) !== -1 ? norm_(data.gender) : (row && data.gender === undefined ? norm_(row.gender) : '') };   // v5.28
  if (row) {
    if (data.isNew) throw new Error('الكود ده مستخدم لـ ' + row.name);
    if (uc === admin.code && roles.indexOf(ROLES.admin) === -1) throw new Error('ماينفعش تشيل دور الأدمن من نفسك');
    o._r = row._r; update_(T.users, o);
    audit_(admin.name, 'المستخدمين', uc, 'تعديل', row.name + ' (' + row.roles + ')', o.name + ' (' + o.roles + ')');
    if (norm_(row.pin) !== pin) audit_(admin.name, 'المستخدمين', uc, 'كود الدخول', norm_(row.pin) ? 'كان متحدد' : 'الكود العادي', pin ? 'اتغيّر' : 'رجع للكود العادي');
  } else {
    append_(T.users, [o]);
    audit_(admin.name, 'المستخدمين', uc, 'إضافة', '', o.name + ' (' + o.roles + ')');
  }
  return { status: 'ok', self: uc === admin.code ? key : '' };
}
var SECURE_ROLES = ['أدمن', 'مدير عام', 'مدير فرع', 'جودة', 'هيد أكاديمي', 'منسق', 'أخصائي سلوك'];
function secureRoles_(roles) { return roles.some(function (r) { return SECURE_ROLES.indexOf(r) !== -1; }); }
function secureLen_() { var n = Number(cfg_('secureCodeLen')); return n >= 4 ? n : 4; }
function adminSetActive(code, userCode, active) {
  var admin = needAdmin_(code);
  var row = find_(T.users, function (r) { return r.code === norm_(userCode); });
  if (!row) throw new Error('المستخدم مش موجود');
  if (row.code === admin.code && !active) throw new Error('ماينفعش توقف حسابك');
  setCell_(T.users, row._r, 'active', active ? 'نعم' : 'لا');
  audit_(admin.name, 'المستخدمين', row.code, 'نشط', row.active, active ? 'نعم' : 'لا');
  return { status: 'ok' };
}


// ======================================================================
//                                 الـ API
// ======================================================================
var API_FUNCS = {
  login: login, substituteClasses: substituteClasses, getSession: getSession, saveSession: saveSession, followSetTask: followSetTask,
  myHistory: myHistory, findStudents: findStudents, requestStudent: requestStudent,
  followHome: followHome, followDashboard: followDashboard, followClass: followClass, followSession: followSession,
  setEnrollment: setEnrollment, correctEval: correctEval, cancelSession: cancelSession, saveVisit: saveVisit,
  studentReport: studentReport, classStudents: classStudents,
  adminData: adminData, adminSaveUser: adminSaveUser, adminSetActive: adminSetActive
};

function doPost(e) {
  var out;
  try {
    CACHE_ = {}; SC_GEN_ = null; SS_ = null;
    var t0 = Date.now();
    ensureSchema_();
    var req = JSON.parse(e.postData.contents);
    AUTH_EMAIL_ = typeof verifyTok_ === 'function' ? verifyTok_(req.tok) : '';
    var fn = API_FUNCS[req.fn];
    if (!fn) throw new Error('طلب غير معروف');
    out = { ok: true, data: fn.apply(null, req.args || []), ms: Date.now() - t0 };
  } catch (err) {
    out = { ok: false, error: err.message || String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  var html = '<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>' +
    '<body style="font-family:Tahoma,sans-serif;text-align:center;padding:40px 16px"><p>البوابة على اللينك ده…</p>' +
    '<p><a href="' + PORTAL_URL + '" target="_top">افتح البوابة</a></p><script>window.top.location.href = "' + PORTAL_URL + '";</script></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle(APP_NAME).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('⚙️ ' + APP_NAME)
    .addItem('لينك البوابة', 'showPortalLink')
    .addItem('تجهيز / إصلاح الشيت', 'setup')
    .addToUi();
}
function showPortalLink() { alert_('لينك البوابة:\n\n' + PORTAL_URL); }
function alert_(msg) { try { SpreadsheetApp.getUi().alert(msg); } catch (e) { Logger.log(msg); } }
// ======================================================================
//              تجهيز الشيت + الترقية من v4 + البيانات المبدئية
// ======================================================================

// المعايير لكل شريحة سن: [الشريحة, المجموعة, الكود, الاسم, الإطار, وصف1..وصف5]
var CRITERIA_SEED = [
  // ---------- الشريحة A: 4–6 سنين (تمهيدي، أول، تاني) ----------
  ['A', 'قرآن', 'hifz', 'الحفظ', 'Dave', 'يسمع ويحاول يردد كلمات متفرقة', 'يردد مع المربي أغلب الآية', 'يردد مع المجموعة الآيات كاملة', 'يسمّع لوحده بمساعدة بسيطة (أول الكلمة)', 'يسمّع لوحده المقرر كامل'],
  ['A', 'قرآن', 'tajweed', 'النطق', 'Dave', 'نطق مش واضح لأغلب الحروف', 'محتاج تصحيح متكرر في حروف كتير', 'ينطق أغلب الحروف صح وهو بيقلّد', 'نطق واضح مع خطأ في حرف أو اتنين', 'نطق واضح وسليم ويقلّد المد صح'],
  ['A', 'قرآن', 'maani', 'المعاني', 'SOLO', 'مش عارف معنى أي كلمة', 'يشاور على صورة كلمة واحدة', 'يعرف معاني كلمتين أو تلاتة بالصور', 'يحكي معنى الآية ببساطة بمساعدة الصور', 'يربط المعنى بحاجة من حياته (من البيت)'],
  ['A', 'محتوى', 'maarifa', 'المعرفة', 'SOLO', 'مش فاكر النشاط', 'فاكر حاجة واحدة من النشاط', 'يجاوب سؤال مباشر بالإشارة أو بكلمة', 'يحكي الفكرة بجملة بسيطة', 'يدي مثال من حياته على الفكرة'],
  ['A', 'محتوى', 'wijdan', 'الوجدان', 'Krathwohl', 'مش مندمج ومحتاج حد جنبه', 'بيتفرج وبيسمع', 'يشارك لما المربي يطلب منه', 'يشارك بحماس من نفسه', 'مبسوط بالنشاط وبيشجع أصحابه'],
  ['A', 'محتوى', 'amal', 'العمل', 'Krathwohl', 'مش عارف المطلوب', 'يعرف المطلوب لما يتقاله', 'يقلّد السلوك بتذكير', 'يعمل السلوك المطلوب من نفسه في المجموعة', 'يكرره ويحكي إنه عمله في البيت'],
  // ---------- الشريحة B: 7–9 سنين (تالت، رابع، خامس) ----------
  ['B', 'قرآن', 'hifz', 'الحفظ', 'Dave', 'يردد مع المربي بس', 'يسمّع بتلقين مستمر', 'يسمّع لوحده بأخطاء يصححها بالتنبيه', 'يسمّع بثبات مع تنبيه أو اتنين', 'يسمّع بطلاقة من غير أخطاء'],
  ['B', 'قرآن', 'tajweed', 'التجويد', 'Dave', 'مش بيطبّق الأحكام', 'يطبّق حكم أحيانًا بعد التنبيه', 'يطبّق الأحكام الأساسية (مد، غنة) لما يركّز', 'يطبّقها بثبات مع خطأ نادر', 'يطبّقها تلقائي ويلاحظ خطأ غيره'],
  ['B', 'قرآن', 'maani', 'المعاني', 'SOLO', 'مش عارف المعنى', 'يعرف معنى كلمة واحدة', 'يعرف معاني كام كلمة منفصلة', 'يحكي معنى الآية بقصة أو مثال', 'يطلّع من الآية رسالة لنفسه'],
  ['B', 'محتوى', 'maarifa', 'المعرفة', 'SOLO', 'مش فاكر فكرة الحلقة', 'فاكر جزء واحد', 'فاكر كذا نقطة منفصلة', 'يحكي الفكرة مترابطة بمثال', 'يطبّق الفكرة على موقف جديد'],
  ['B', 'محتوى', 'wijdan', 'الوجدان', 'Krathwohl', 'مش منتبه', 'منتبه وبيسمع', 'يشارك لما يتطلب منه', 'يبادر ويعبّر عن رأيه وشعوره', 'القيمة ظاهرة في كلامه وبيشجع غيره'],
  ['B', 'محتوى', 'amal', 'العمل', 'Krathwohl', 'مش عارف المطلوب', 'يعرف المطلوب', 'يحاول يطبّق بتذكير', 'يطبّق بصورة واضحة', 'يبادر ويطبّق من غير ما حد يطلب'],
  // ---------- الشريحة C: 10–12 سنة (سادس، وأول سنة Teens) ----------
  ['C', 'قرآن', 'hifz', 'الحفظ', 'Dave', 'يردد مع المربي بس', 'يسمّع بتلقين مستمر', 'يسمّع لوحده بأخطاء متكررة يصححها بالتنبيه', 'يسمّع بثبات مع تنبيه أو اتنين', 'يسمّع بطلاقة ويبدأ من أي آية'],
  ['C', 'قرآن', 'tajweed', 'التجويد', 'Dave', 'مش بيطبّق الأحكام', 'يطبّق أحيانًا بعد التنبيه', 'يطبّق أغلب أحكام المقرر لما يركّز', 'يطبّق أحكام المقرر بثبات', 'تطبيق تلقائي، يعرف اسم الحكم ويصحّح لغيره'],
  ['C', 'قرآن', 'maani', 'المعاني', 'SOLO', 'مش عارف المعنى', 'يعرف معنى كلمة أو اتنين', 'يعرف معاني متفرقة من غير ربط', 'يربطهم في معنى عام بكلامه', 'يطبّق المعنى على موقف من حياته'],
  ['C', 'محتوى', 'maarifa', 'المعرفة', 'SOLO', 'مش فاكر فكرة الحلقة', 'فاكر جزء واحد', 'فاكر كذا نقطة منفصلة', 'يشرح الفكرة مترابطة بأسلوبه', 'يطبّقها على موقف جديد ويبرر'],
  ['C', 'محتوى', 'wijdan', 'الوجدان', 'Krathwohl', 'مش منتبه ولا متفاعل', 'منتبه وبيسمع', 'يشارك ويتفاعل لما يتطلب منه', 'يبادر ويعبّر عن قناعته بالقيمة', 'القيمة ظاهرة في كلامه وتصرفاته'],
  ['C', 'محتوى', 'amal', 'العمل', 'Krathwohl', 'مش عارف المطلوب', 'يعرف المطلوب', 'يحاول التطبيق', 'يطبّق بصورة واضحة', 'يبادر ويستخدم اللي اتعلمه في الخير'],
  // ---------- الشريحة D: 13+ (Teens) ----------
  ['D', 'قرآن', 'hifz', 'الحفظ', 'Dave', 'يردد مع المربي بس', 'يسمّع بتلقين مستمر', 'يسمّع لوحده بأخطاء متكررة يصححها بالتنبيه', 'يسمّع بثبات مع تنبيه أو اتنين', 'يسمّع بطلاقة بلا أخطاء ويبدأ من أي آية'],
  ['D', 'قرآن', 'tajweed', 'التجويد', 'Dave', 'ينطق الحكم صح وهو بيقلّد بس', 'يطبّق أحيانًا بعد التنبيه', 'يطبّق أغلب الأحكام لما يركّز', 'يطبّق الأحكام المقررة بثبات', 'تطبيق تلقائي ويصحّح لغيره'],
  ['D', 'قرآن', 'maani', 'المعاني', 'SOLO', 'مش عارف المعنى', 'يعرف معنى كلمة أو اتنين', 'يعرف معاني متفرقة من غير ربط', 'يربطهم في معنى عام بأسلوبه', 'يطبّق المعنى على موقف من حياته'],
  ['D', 'محتوى', 'maarifa', 'المعرفة', 'SOLO', 'مش فاكر فكرة الحلقة', 'فاكر جزء واحد', 'فاكر كذا نقطة منفصلة', 'يشرح الفكرة مترابطة بأسلوبه', 'يطبّق الفكرة على موقف جديد'],
  ['D', 'محتوى', 'wijdan', 'الوجدان', 'Krathwohl', 'مش منتبه ولا متفاعل', 'منتبه وبيسمع', 'يشارك ويتفاعل لما يتطلب منه', 'يبادر ويعبّر عن قناعته بالقيمة', 'القيمة ظاهرة في كلامه وتصرفاته ويشجّع غيره'],
  ['D', 'محتوى', 'amal', 'العمل', 'Krathwohl', 'مش عارف المطلوب', 'يعرف المطلوب', 'يحاول التطبيق', 'يطبّق بصورة واضحة', 'يبادر ويستخدم اللي اتعلمه في الخير']
];

var AGE_SEED = [
  ['A', 4, 6, 'شغوف بالتعلم وبيسأل كتير، محتاج توجيه في أول أي مهمة، بيتواصل أحسن في مجموعة صغيرة',
   'بيحب المغامرات اللي يقودها كبير، بيحب مسؤوليات على قده، بيتعلم يتعاون وأحيانًا أناني', 'ملاحظة بس جوه اللعب والنشاط، من غير أسئلة مكتوبة'],
  ['B', 7, 9, 'بيحب يحكي ويعبّر، بيبدأ يقدّر اختلاف الآراء، بيعتمد على نفسه أكتر، بيحب ألعاب حل المشكلات',
   'عايز استقلال، محتاج ينتمي لمجموعة، عنده حس صارم بالصح والغلط، بيحب يبقى له صاحب قريب', 'ملاحظة + أسئلة شفوية قصيرة'],
  ['C', 10, 12, 'بيسأل وعايز إجابات حقيقية، بيفهم وجهات نظر تانية، بيبدأ يكوّن رأي في قضايا المجتمع',
   'ممكن ينتقد زمايله والكبار، بيحب المجموعات المنظمة، جريء وتنافسي، عايز يأكد استقلاله', 'ملاحظة + أسئلة شفوية ومكتوبة بسيطة'],
  ['D', 13, '', 'قادر على التفكير المجرد، بيكوّن رأي في القضايا، محتاج وقت ومساحة للتأمل، بيفكر في دوره في المستقبل',
   'بيبني منظومته الأخلاقية، مش متأكد من مكانه، بيعتمد على أصحابه في تكوين هويته، عايز يأكد ذاته', 'أسئلة مفتوحة، Case Study، تأمل مكتوب']
];

var LEVELS_SEED = [
  ['dar', 'تمهيدي', '4'], ['dar', 'أول', '5'], ['dar', 'تاني', '6'], ['dar', 'تالت', '7'],
  ['dar', 'رابع', '8'], ['dar', 'خامس', '9'], ['dar', 'سادس', '10–11'],
  ['teens', 'السنة الأولى', '12'], ['teens', 'السنة التانية', '13'], ['teens', 'السنة التالتة فأكبر', '14+']
];


function setup() {
  if (sbOn_()) { alert_('البيانات دلوقتي على Supabase، والشيت نسخة للقراية بس — «تجهيز الشيت» مقفول. (v6.0)'); return; }
  var ss = ss_();
  CACHE_ = {}; scFlush_(); SC_OFF_ = true;   // v5.30: الإعداد بيكتب في الشيت مباشرة — من غير كاش، وفي الآخر الكاش كله يتلغي
  try { setupRun_(ss); } finally { SC_OFF_ = false; CACHE_ = {}; scFlush_(); }
}
function setupRun_(ss) {
  archiveV4_(ss);
  migrate51_(ss);
  Object.keys(T).forEach(function (k) { ensureTable_(ss, T[k]); });
  seed_(ss);
  seedOps_();
  migrate54_(ss);
  migrate57_(ss);
  migrate58_(ss);
  if (typeof migrate510_ === 'function') migrate510_(ss);
  if (typeof migrate513_ === 'function') migrate513_(ss);
  if (typeof migrate516_ === 'function') migrate516_(ss);
  if (typeof migrate519_ === 'function') migrate519_(ss);
  if (typeof migrate523_ === 'function') migrate523_(ss);
  if (typeof migrate524_ === 'function') migrate524_(ss);
  if (typeof migrate532_ === 'function') migrate532_(ss);
  if (typeof migrate539_ === 'function') migrate539_(ss);
  migrateV4Data_(ss);
  formatTables_(ss);
  writeGuide_(ss);
  orderSheets_(ss);
  installTrigger_();
  PropertiesService.getScriptProperties().setProperty('schema', SCHEMA);
}

function ensureSchema_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('schema') === SCHEMA) return;
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (props.getProperty('schema') === SCHEMA) return;
    setup();
  } finally {
    lock.releaseLock();
  }
}

function installTrigger_() {
  try {
    var exists = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'onOpen'; });
    if (!exists) ScriptApp.newTrigger('onOpen').forSpreadsheet(SHEET_ID).onOpen().create();
  } catch (e) { Logger.log(e); }
}

// تابات v4 اللي أساميها هتتكرر بتتحفظ باسم «v4 · …»
var V4_TABS = ['دليل الاستخدام', 'الإعدادات', 'المربين', 'الفصول', 'الطلاب', 'سجل_التقييمات', 'سجل_الحلقات', 'المنسقين', 'المشاريع', 'سجل_المشاريع', 'سجل_الزيارات'];
function v4Name_(n) { return 'v4 · ' + n; }
function archiveV4_(ss) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('v4archived') === '1') return;
  var isV4 = !!ss.getSheetByName('المربين') && !ss.getSheetByName(T.users.name);
  if (isV4) {
    V4_TABS.forEach(function (n) {
      var sh = ss.getSheetByName(n);
      if (sh && !ss.getSheetByName(v4Name_(n))) sh.setName(v4Name_(n));
    });
  }
  props.setProperty('v4archived', '1');
}

// v5.1: الجلسة اتسمت «حلقة» والحلقة (الجروب) اتسمت «مجموعة» + شيلنا الواجب وكتاب النشاط وخطة المنهج
function migrate51_(ss) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('m51') === '1') return;
  [['الحلقات', 'المجموعات'], ['الجلسات_الملغاة', 'الحلقات_الملغاة']].forEach(function (p) {
    var sh = ss.getSheetByName(p[0]);
    if (sh && !ss.getSheetByName(p[1])) sh.setName(p[1]);
  });
  var ev = ss.getSheetByName(T.evals.name);
  if (ev && ev.getLastColumn() > 0) {
    var head = ev.getRange(1, 1, 1, ev.getLastColumn()).getValues()[0].map(norm_);
    ['كتاب النشاط', 'الواجب'].forEach(function (h) {
      var i = head.indexOf(h);
      if (i !== -1) { ev.deleteColumn(i + 1); head.splice(i, 1); }
    });
  }
  var plan = ss.getSheetByName('خطة_المنهج');
  if (plan) ss.deleteSheet(plan);
  props.setProperty('m51', '1');
  CACHE_ = {};
}

// v5.4: المشروع بيتقاس بأثره بس + «أول أسبوع على السيستم» للترمات اللي بدأت قبل السيستم
function migrate54_(ss) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('m54') === '1') return;
  CACHE_ = {};
  var drop = { knowledge: 1, understanding: 1, character: 1, practice: 1 };
  rows_(T.scales).slice().reverse().forEach(function (r) {
    if (drop[r.key]) sheetOf_(T.scales).deleteRow(r._r);
  });
  CACHE_ = {};
  var im = find_(T.scales, function (r) { return r.key === 'impact'; });
  var lv = ['المشروع: اتغير إيه؟', 'مفيش تغيير', 'عرف المعلومة', 'جرّب يطبّق مرة', 'بقت عادة عنده', 'بقى بيأثر على غيره (أهله أو أصحابه)'];
  if (im) { im.name = lv[0]; im.d1 = lv[1]; im.d2 = lv[2]; im.d3 = lv[3]; im.d4 = lv[4]; im.d5 = lv[5]; update_(T.scales, im); }
  else append_(T.scales, [{ key: 'impact', band: '', name: lv[0], d1: lv[1], d2: lv[2], d3: lv[3], d4: lv[4], d5: lv[5] }]);
  CACHE_ = {};
  if (props.getProperty('schema')) rows_(T.terms).forEach(function (t) {    // سيستم شغال قبل كده بس، مش تجهيز جديد
    if (t.status === 'حالي' && !norm_(t.startWeek)) setCell_(T.terms, t._r, 'startWeek', weekNow_(termInfo_(t)));
  });
  props.setProperty('m54', '1');
  CACHE_ = {};
}

// v5.7: شيلنا التقييم الذاتي من الأثر، وخلّينا اسم الترم عام
function migrate57_(ss) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('m57') === '1') return;
  CACHE_ = {};
  var get = function (k) { return find_(T.config, function (r) { return r.key === k; }); };
  var sf = get('impSelf'); if (sf) sheetOf_(T.config).deleteRow(sf._r);
  CACHE_ = {};
  var g = get('impGrowth'), e = get('impExam');
  if (g && e && num_(g.value) === 35 && num_(e.value) === 25) { setCell_(T.config, g._r, 'value', 40); setCell_(T.config, e._r, 'value', 30); }
  rows_(T.terms).forEach(function (t) { if (norm_(t.name) === 'Discover – الترم الأول') setCell_(T.terms, t._r, 'name', 'الترم الأول'); });
  props.setProperty('m57', '1');
  CACHE_ = {};
}

function ensureTable_(ss, t) {
  var sh = ss.getSheetByName(t.name), isNew = false;
  if (!sh) { sh = ss.insertSheet(t.name); sh.setRightToLeft(true); isNew = true; }
  var headers = t.cols.map(function (c) { return c[1]; });
  if (sh.getMaxColumns() < headers.length) sh.insertColumnsAfter(sh.getMaxColumns(), headers.length - sh.getMaxColumns());   // v5.23
  var current = sh.getRange(1, 1, 1, headers.length).getValues()[0].map(norm_);
  if (isNew || current.join('|') !== headers.join('|')) {
    styleHeaderCell_(sh.getRange(1, 1, 1, headers.length).setValues([headers]));
    sh.setFrozenRows(1);
    sh.setRowHeight(1, 34);
    headers.forEach(function (h, i) { sh.setColumnWidth(i + 1, Math.max(90, Math.min(260, h.length * 11 + 40))); });
  }
  return { sheet: sh, isNew: isNew };
}

function isEmpty_(t) { CACHE_ = {}; return rows_(t).length === 0; }

function seedRows_(t, rows, sample) {
  if (!isEmpty_(t)) return false;
  var sh = sheetOf_(t);
  var r = sh.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  styleBody_(r);
  if (sample) r.setBackground(COLORS.sample);
  CACHE_ = {};
  return true;
}

function seed_(ss) {
  seedRows_(T.config, DEFAULT_CONFIG.map(function (r) { return r.slice(); }));
  seedRows_(T.branches, [['TG', 'التجمع'], ['OCT', 'أكتوبر']], true);
  seedRows_(T.sections, [['teens', 'مشكاة Teens', 'logo-teens.png', '#007baf'], ['dar', 'دار مشكاة', 'logo-dar.png', '#2e8b57']]);
  seedRows_(T.levels, LEVELS_SEED);
  seedRows_(T.programs, [['teens-main', 'Teens – البرنامج الأساسي', 'teens', 'أساسي'], ['dar-main', 'دار مشكاة – البرنامج الأساسي', 'dar', 'أساسي'],
                         ['teens-winter', 'وينتر Teens', 'teens', 'صغير']]);
  seedRows_(T.terms, [['T26-1', 'teens-main', 'الترم الأول', new Date(2026, 8, 10), 14, 1, 6, 14, '4, 7, 12', 'حالي', ''],
                      ['D26-1', 'dar-main', 'الترم الأول 2026', new Date(2026, 8, 12), 12, 1, 6, 12, '4, 7, 10', 'حالي', ''],
                      ['W27', 'teens-winter', 'وينتر 2027', new Date(2027, 0, 20), 2, 3, '', 2, '', 'قادم', '']], true);
  seedRows_(T.quranLevels, [['teens', 'جزء عم', 'أساسي', 'جزء عم'], ['teens', 'سورة الممتحنة', 'متقدم', 'سورة الممتحنة'],
                            ['dar', 'مقرر المستوى', 'أساسي', 'حسب خطة المنهج']]);
  seedRows_(T.criteria, CRITERIA_SEED);
  seedRows_(T.ageBands, AGE_SEED);
  seedExams_();
}

// ---------- نقل بيانات v4 ----------
function v4Rows_(ss, name, cols) {
  var sh = ss.getSheetByName(v4Name_(name));
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues().filter(function (r) { return norm_(r[0]) || norm_(r[1]); });
}
function migrateV4Data_(ss) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('v4migrated') === '1') return;
  CACHE_ = {};
  if (!isEmpty_(T.users)) { props.setProperty('v4migrated', '1'); return; }

  var users = [];
  v4Rows_(ss, 'المربين', 4).forEach(function (r) { if (norm_(r[0])) users.push([norm_(r[0]), norm_(r[1]), '', ROLES.coach, '', 'teens', '', '', 'نعم']); });
  v4Rows_(ss, 'المنسقين', 3).forEach(function (r) {
    var c = norm_(r[0]); if (!c) return;
    var ex = users.filter(function (u) { return u[0] === c; })[0];
    if (ex) ex[3] += '، ' + ROLES.coord;
    else users.push([c, norm_(r[1]), '', ROLES.coord, '', 'teens', list_(r[2]).join('، '), '', 'نعم']);
  });
  // أدمن مبدئي — الكود يتغير من شاشة الأدمن
  var adminCode = props.getProperty('adminCode') || String(100000 + Math.floor(Math.random() * 900000));
  props.setProperty('adminCode', adminCode);
  users.push([adminCode, 'الأدمن', '', ROLES.admin, '', '', '', '', 'نعم']);
  appendRaw_(T.users, users);

  var classes = v4Rows_(ss, 'الفصول', 4).filter(function (r) { return norm_(r[0]); })
    .map(function (r) { return [norm_(r[0]), 'TG', 'teens-main', 'السنة الأولى', norm_(r[1]), norm_(r[2]), norm_(r[3])]; });
  appendRaw_(T.classes, classes);

  var students = [], enroll = [], i = 0;
  v4Rows_(ss, 'الطلاب', 3).forEach(function (r) {
    var name = norm_(r[1]), cls = norm_(r[2]);
    if (!name) return;
    i++;
    var code = norm_(r[0]) || ('S' + ('0000' + i).slice(-4));
    students.push([code, name, 'teens', 'TG', '', '']);
    if (cls) enroll.push(['T26-1', cls, code, name, '', 1, ENROLLED, '', 'نقل من v4']);
  });
  appendRaw_(T.students, students);
  appendRaw_(T.enroll, enroll);

  // مجموعة تجريبية لدار مشكاة علشان تجربوا الشكل
  var coach = users.filter(function (u) { return u[3].indexOf(ROLES.coach) !== -1; })[0];
  if (coach) {
    appendRaw_(T.classes, [['مجموعة تجريبية – تاني', 'TG', 'dar-main', 'تاني', coach[0], '', '']], true);
    var kids = [['D0001', 'طفل تجريبي 1'], ['D0002', 'طفل تجريبي 2'], ['D0003', 'طفل تجريبي 3']];
    appendRaw_(T.students, [[kids[0][0], kids[0][1], 'dar', 'TG', '2021-03-01', ''], [kids[1][0], kids[1][1], 'dar', 'TG', '2018-01-15', ''],
                            [kids[2][0], kids[2][1], 'dar', 'TG', '', '']], true);
    appendRaw_(T.enroll, kids.map(function (k) { return ['D26-1', 'مجموعة تجريبية – تاني', k[0], k[1], 'مقرر المستوى', 1, ENROLLED, '', 'تجريبي']; }), true);
  }
  props.setProperty('v4migrated', '1');
  CACHE_ = {};
}
function appendRaw_(t, rows, sample) {
  if (!rows.length) return;
  var sh = sheetOf_(t);
  rows = rows.map(function (x) { x = x.slice(0, t.cols.length); while (x.length < t.cols.length) x.push(''); return x; });   // v5.50: صف أقصر من الأعمدة (تجهيز شيت جديد)
  if (sbOn_()) { sbAppend_(t, rows); delete CACHE_[t.name]; scBump_(t.name); return; }   // v6.0
  var r = sh.getRange(sh.getLastRow() + 1, 1, rows.length, t.cols.length).setValues(rows);
  styleBody_(r);
  if (sample) r.setBackground(COLORS.sample);
  CACHE_ = {};
}

// ---------- قوائم منسدلة وتنسيقات ----------
function colRange_(t, key, rows) {
  var idx = t.cols.map(function (c) { return c[0]; }).indexOf(key) + 1;
  return sheetOf_(t).getRange(2, idx, rows || 999, 1);
}
function listRule_(values, help) {
  return SpreadsheetApp.newDataValidation().requireValueInList(values, true).setAllowInvalid(false).setHelpText(help || '').build();
}
function rangeRule_(t, key, help) {
  return SpreadsheetApp.newDataValidation().requireValueInRange(colRange_(t, key), true).setAllowInvalid(false).setHelpText(help || '').build();
}
function formatTables_(ss) {
  ['code'].forEach(function (k) { colRange_(T.users, k).setNumberFormat('@'); });
  colRange_(T.classes, 'coach').setNumberFormat('@');
  colRange_(T.classes, 'assistant').setNumberFormat('@');
  colRange_(T.students, 'code').setNumberFormat('@');
  colRange_(T.enroll, 'student').setNumberFormat('@');
  colRange_(T.terms, 'start').setNumberFormat('yyyy-mm-dd');
  colRange_(T.terms, 'supportWeeks').setNumberFormat('@');
  colRange_(T.terms, 'familyWeeks').setNumberFormat('@');
  colRange_(T.support, 'time').setNumberFormat('yyyy-mm-dd hh:mm');
  colRange_(T.followups, 'time').setNumberFormat('yyyy-mm-dd hh:mm');
  colRange_(T.followups, 'nextDue').setNumberFormat('yyyy-mm-dd');
  colRange_(T.monthly, 'month').setNumberFormat('@');
  KIND_ORDER.forEach(function (k) { colRange_(T['case_' + k], 'time').setNumberFormat('yyyy-mm-dd'); colRange_(T['case_' + k], 'due').setNumberFormat('yyyy-mm-dd');
    colRange_(T['case_' + k], 'closedAt').setNumberFormat('yyyy-mm-dd'); });
  ['time'].forEach(function (k) { colRange_(T.evals, k).setNumberFormat('yyyy-mm-dd hh:mm'); colRange_(T.classLog, k).setNumberFormat('yyyy-mm-dd hh:mm'); });
  colRange_(T.evals, 'date').setNumberFormat('yyyy-mm-dd');
  colRange_(T.exams, 'time').setNumberFormat('yyyy-mm-dd hh:mm');
  colRange_(T.selfLog, 'time').setNumberFormat('yyyy-mm-dd hh:mm');
  colRange_(T.growth, 'section').setDataValidation(rangeRule_(T.sections, 'code'));
  colRange_(T.examTpl, 'section').setDataValidation(rangeRule_(T.sections, 'code'));
  colRange_(T.examTpl, 'exam').setDataValidation(listRule_(['ميد', 'فاينال']));
  colRange_(T.weights, 'section').setDataValidation(rangeRule_(T.sections, 'code'));
  colRange_(T.classLog, 'date').setNumberFormat('yyyy-mm-dd');

  colRange_(T.terms, 'status').setDataValidation(listRule_(['حالي', 'قادم', 'مقفول'], 'ترم واحد بس «حالي» لكل برنامج'));
  colRange_(T.terms, 'program').setDataValidation(rangeRule_(T.programs, 'code'));
  colRange_(T.programs, 'section').setDataValidation(rangeRule_(T.sections, 'code'));
  colRange_(T.programs, 'type').setDataValidation(listRule_(['أساسي', 'صغير']));
  colRange_(T.levels, 'section').setDataValidation(rangeRule_(T.sections, 'code'));
  colRange_(T.classes, 'branch').setDataValidation(rangeRule_(T.branches, 'code'));
  colRange_(T.classes, 'program').setDataValidation(rangeRule_(T.programs, 'code'));
  colRange_(T.classes, 'coach').setDataValidation(rangeRule_(T.users, 'code', 'كود المربي من تاب المستخدمين'));
  colRange_(T.students, 'section').setDataValidation(rangeRule_(T.sections, 'code'));
  colRange_(T.students, 'branch').setDataValidation(rangeRule_(T.branches, 'code'));
  colRange_(T.students, 'birth').setNumberFormat('@');
  colRange_(T.enroll, 'term').setDataValidation(rangeRule_(T.terms, 'code'));
  colRange_(T.enroll, 'cls').setDataValidation(rangeRule_(T.classes, 'name'));
  colRange_(T.enroll, 'status').setDataValidation(listRule_([ENROLLED, PENDING, WITHDRAWN, MOVED, 'مرفوض']));
  colRange_(T.users, 'contract').setDataValidation(listRule_(['فول تايم', 'بارت تايم', 'متطوع']));
  colRange_(T.users, 'active').setDataValidation(listRule_(['نعم', 'لا']));
  colRange_(T.projects, 'status').setDataValidation(listRule_(['مفتوح', 'مقفول']));
  colRange_(T.projects, 'term').setDataValidation(rangeRule_(T.terms, 'code'));
  colRange_(T.cancelled, 'term').setDataValidation(rangeRule_(T.terms, 'code'));

  if (T.meet) { colRange_(T.meet, 'date').setNumberFormat('yyyy-mm-dd'); colRange_(T.meetAtt, 'date').setNumberFormat('yyyy-mm-dd'); }
  [T.evals, T.classLog, T.projLog, T.visits, T.audit].forEach(function (t) {
    try {   // v5.10: حماية واحدة بس لكل تاب (قبل كده كانت بتتكرر مع كل تجهيز)
      var sh = sheetOf_(t), ps = sh.getProtections(SpreadsheetApp.ProtectionType.SHEET);
      if (!ps || !ps.length) sh.protect().setDescription('السجل بيتملي من البوابة').setWarningOnly(true);
    } catch (e) {}
  });
}

function orderSheets_(ss) {
  var order = [GUIDE, T.users.name, T.classes.name, T.students.name, T.enroll.name, T.terms.name, T.cancelled.name, T.projects.name,
               T.evals.name, T.classLog.name, T.projLog.name, T.visits.name, T.audit.name,
               T.branches.name, T.sections.name, T.programs.name, T.levels.name, T.quranLevels.name, T.criteria.name, T.ageBands.name,
               T.exams.name, T.selfLog.name, T.growth.name, T.examTpl.name, T.weights.name, T.scales.name,
               T.case_quran.name, (T.maqraa || {}).name, (T.qvisit || {}).name, (T.formItems || {}).name, (T.asmt || {}).name, (T.asmtScores || {}).name, (T.asmtSubmit || {}).name, (T.meet || {}).name, (T.meetAtt || {}).name, (T.certTpl || {}).name, (T.certVals || {}).name, (T.visitItems || {}).name, (T.warns || {}).name, (T.coordEval || {}).name, (T.coordItems || {}).name, (T.subs || {}).name, T.case_coachDev.name, T.case_childPlan.name, T.case_behavior.name, T.case_complaint.name, T.case_training.name,
               T.followups.name, T.support.name, T.qnotes.name, T.monthly.name, T.options.name, T.config.name];
  order.forEach(function (n, i) {
    var sh = ss.getSheetByName(n);
    if (sh) { ss.setActiveSheet(sh); ss.moveActiveSheet(i + 1); }
  });
}

function writeGuide_(ss) {
  var g = ss.getSheetByName(GUIDE);
  if (!g) { g = ss.insertSheet(GUIDE, 0); g.setRightToLeft(true); }
  g.clear();
  var admin = PropertiesService.getScriptProperties().getProperty('adminCode') || '';
  var lines = [
    [APP_NAME + ' — نظام المتابعة', 'title'],
    ['البوابة (لكل الأدوار): ' + PORTAL_URL, ''],
    ['كود الأدمن المبدئي: ' + admin + ' — غيّره من شاشة الأدمن أو من تاب «المستخدمين»', ''],
    ['', ''],
    ['التجهيز', 'h'],
    ['1) «الفروع» و«الأقسام» و«البرامج» و«المستويات»: الهيكل.', ''],
    ['2) «الترمات»: لكل برنامج ترم واحد «حالي» — الاسم، تاريخ البداية، عدد الأسابيع، الحلقات في الأسبوع، أسبوع الميد والفاينال، أسابيع دعم الحفظ.', ''],
    ['3) «المستخدمين»: الكود والاسم والأدوار (أكتر من دور مفصولين بفاصلة) والنطاق: الفرع / القسم / المجموعات (فاضي = الكل). أو من شاشة الأدمن في البوابة.', ''],
    ['4) «المجموعات»: الفرع والبرنامج والمستوى وكود المربي والمساعد.', ''],
    ['5) «الطلاب» + «تسجيل_الترم»: الطالب له ملف ثابت، وتسجيله في المجموعة بيتعمل لكل ترم (مستوى القرآن، من حلقة، الحالة).', ''],
    ['6) تاريخ الميلاد مهم: كل طفل بيتقيّم بأوصاف سنه هو (مش سن المجموعة). السن بيتحسب في أول الترم. لو مش متسجل بيتاخد السن المعتاد للمستوى مؤقتًا.', ''],
    ['', ''],
    ['أثناء الترم', 'h'],
    ['• المربي بيسجّل كل حلقة: الحضور، 6 معايير من 1 لـ 5 (أو «لم يُلاحظ»)، المتابعات، ومهام الحلقة. الحلقة بعد التسجيل للقراءة بس.', ''],
    ['• المربي البديل بيدخل بكوده ويختار «أنا بديل». الطالب الزائر بيتسجل «تعويضي» في ملفه. الطالب الجديد بيظهر «مستني تأكيد» للمنسق.', ''],
    ['• إلغاء حلقة: من لوحة المنسق، أو سطر في «الحلقات_الملغاة». الحلقة الملغية ما بتتحسبش غياب على حد.', ''],
    ['• أي تصحيح بيعمله المنسق بيتسجل في «سجل_التعديلات».', ''],
    ['', ''],
    ['المعايير والقياس', 'h'],
    ['• «المعايير»: لكل شريحة سن 6 معايير (حفظ، تجويد/نطق، معاني، معرفة، وجدان، عمل) ووصف لكل درجة مناسب للسن. تقدروا تعدلوا الأوصاف من هنا.', ''],
    ['• «أسابيع نشاط الأسرة» في تاب «الترمات»: أرقام الأسابيع اللي فيها نشاط أسرة مطلوب (زي 3, 8). المتابعة دي بتظهر للمربي في الأسابيع دي بس.', ''],
    ['• «خصائص_السن»: الشرائح (من سن – إلى سن) وخصائص كل سن — هي اللي بتحدد أنهي أوصاف تظهر لكل طفل.', ''],
    ['', ''],
    ['الميد والفاينال', 'h'],
    ['• أسبوع الميد والفاينال بيتحدد من «الترمات». الاختبار بيتسجل من البوابة (زرار «📝 الميد / الفاينال» جوه المجموعة) ويتحفظ في «سجل_الاختبارات».', ''],
    ['• «نماذج_الاختبارات»: عدد أسئلة المحتوى (من 1 لـ 3) لكل قسم أو مستوى، ونص الأسئلة لو حابين. كل سؤال بيتقيّم من 1 لـ 5.', ''],
    ['• «مجالات_النمو»: مجالات الاختبار (لحد 6) ووصف كل درجة. في دار مشكاة الأوصاف فاضية = بتتاخد من «المعايير» على حسب سن الطفل.', ''],
    ['• «أوزان_الاختبار»: وزن كل جزء في الدرجة النهائية (القرآن، الأسئلة، المجالات، المشروع). ممكن وزن مختلف لشريحة سن (عمود الشريحة). الأجزاء الفاضية بتتشال من الحساب.', ''],
    ['• مقيّم المحتوى افتراضيًا مربي المجموعة، ومقيّم القرآن بيتحدد لكل طفل. الاختبار بعد الحفظ للقراءة بس؛ التعديل من المنسق ويتسجل في «سجل_التعديلات».', ''],
    ['• «مقاييس_الدرجات»: معنى كل درجة من 1 لـ 5 في أسئلة الاختبار، الزيارة، والمشروع (ممكن وصف مختلف لشريحة سن). بيظهر تحت الزرار وفي «ⓘ معنى الدرجات».', ''],
    ['', ''],
    ['تقدّم الأطفال (v5.23)', 'h'],
    ['• صفحة «📈 تقدّم الأطفال» بدل ترتيب المربيين: لكل مجموعة متوسط كل مجال أول الترم ودلوقتي، ومين محتاج متابعة ومين بيتحسن، والحضور والخطط. مفيش ترتيب.', ''],
    ['• معايير محتوى Teens: صفوف «المعايير» اللي شريحتها teens (6 مجالات × 4 مستويات). المربي يقدر يختار NA لمجال ما اتاخدش في الحلقة.', ''],
    ['• ساعة القرآن: في «المجموعات» اكتب نفس اسم «ساعة القرآن» للمجموعات اللي بتتبادل (أولاد لوحدهم وبنات لوحدهم)، و«المربي بيدرّس في ساعة القرآن» = مستوى القرآن (زي جزء عم). لو فيه أكتر من مربي لنفس المستوى اكتب في «تحويل القرآن»: سورة الممتحنة: اسم المجموعة.', ''],
    ['• المواعيد (التسجيل المتأخر، المهام، الزيارات، المتابعات) بتظهر في لوحة الجودة بس.', ''],
    ['• المشروع بيتقاس بسؤال واحد «اتغير إيه؟» من 1 لـ 5 + دليل (موقف أو كلام ولي الأمر).', ''],
    ['• «أول أسبوع على السيستم» في «الترمات»: الأسابيع اللي قبله مش بتتحسب ولا بتظهر متأخرة. الميد في الترم ده = نقطة البداية للنمو.', ''],
    ['', ''],
    ['الأقسام', 'h'],
    ['• قسم القرآن: قايمة «يحتاج دعم في الحفظ» (المربي بيقرر في «أسابيع دعم الحفظ») + خطط القرآن ومتابعاتها.', ''],
    ['• القسم الأكاديمي: خطط تطوير المربين (لحد 3 دورات، وبعدها بتترفع للإدارة)، خطط الأطفال، حالات السلوك، شكاوى الأهل، التدريبات، والتقرير الشهري.', ''],
    ['• «الاختيارات»: قوائم الاختيار (نوع السلوك، الموقف، التدخل، موضوعات الشكاوى، الإجراءات…) — زوّد عليها براحتك.', ''],
    ['• لوحة الجودة: كل حاجة فات ميعادها من غير متابعة، لكل دور، والجودة تقدر تسيب ملاحظة.', ''],
    ['', ''],
    ['ملاحظات', 'h'],
    ['• الصفوف الصفرا بيانات تجريبية — امسحها قبل الاستخدام الفعلي.', ''],
    ['• التابات اللي اسمها «v4 · …» أرشيف النسخة القديمة (مقياس 1–3) — للرجوع بس.', ''],
    ['• متغيرش أسماء التابات ولا ترتيب الأعمدة.', '']
  ];
  if (g.getMaxRows() < lines.length + 2) g.insertRowsAfter(g.getMaxRows(), lines.length + 2 - g.getMaxRows());
  g.getRange(1, 1, lines.length, 1).setValues(lines.map(function (l) { return [l[0]]; }))
    .setFontFamily('Arial').setFontSize(11).setHorizontalAlignment('right').setVerticalAlignment('middle').setWrap(true);
  g.setColumnWidth(1, 820);
  lines.forEach(function (l, i) {
    var c = g.getRange(i + 1, 1);
    if (l[1] === 'title') { c.setFontSize(18).setFontWeight('bold').setFontColor('#ffffff').setBackground(COLORS.blue); g.setRowHeight(i + 1, 44); }
    else if (l[1] === 'h') { c.setFontSize(13).setFontWeight('bold').setFontColor(COLORS.blue).setBackground(COLORS.light); g.setRowHeight(i + 1, 28); }
  });
}

// ---------- تنسيق ----------
function styleHeaderCell_(range) {
  range.setBackground(COLORS.blue).setFontColor('#ffffff').setFontWeight('bold').setFontFamily('Arial')
       .setFontSize(11).setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true)
       .setBorder(true, true, true, true, true, true, COLORS.border, SpreadsheetApp.BorderStyle.SOLID);
}
function styleBody_(range) {
  range.setFontFamily('Arial').setFontSize(11).setHorizontalAlignment('center').setVerticalAlignment('middle')
       .setBorder(true, true, true, true, true, true, COLORS.border, SpreadsheetApp.BorderStyle.SOLID);
  return range;
}

// ======================================================================
//          الميد والفاينال + التقييم الذاتي (v5.2)
// ======================================================================
T.growth   = { name: 'مجالات_النمو', cols: [['section', 'كود القسم'], ['key', 'كود المجال'], ['name', 'المجال'],
               ['d1', 'وصف 1 (لم يظهر بعد)'], ['d2', 'وصف 2 (بداية الرحلة)'], ['d3', 'وصف 3 (يتطور)'], ['d4', 'وصف 4 (جيد)'], ['d5', 'وصف 5 (متقدم)'],
               ['selfQ', 'سؤال التقييم الذاتي']] };
T.examTpl  = { name: 'نماذج_الاختبارات', cols: [['section', 'كود القسم'], ['level', 'المستوى (فاضي = الكل)'], ['exam', 'الاختبار (فاضي = الاتنين)'],
               ['questions', 'عدد أسئلة المحتوى'], ['q1', 'سؤال 1'], ['q2', 'سؤال 2'], ['q3', 'سؤال 3'], ['surah', 'مقرر القرآن في الاختبار'],
               // v6.4: اختبار دار (شيت الأونلاين): محطات خُلُق القرآن 1–4، أسئلة قرآن بدرجاتها، من غير مجالات النمو
               ['q4', 'سؤال 4'], ['qLabel', 'اسم أسئلة المحتوى (مثلاً: محطات خُلُق القرآن)'], ['qMax', 'أعلى درجة لسؤال المحتوى (فاضي = 5)'],
               ['quranQs', 'أسئلة القرآن: حفظ+تجويد لكل سؤال (مثلاً: 5+0.5, 4+0.5, 5 — فاضي = حفظ/تجويد/معاني)'], ['growth', 'مجالات النمو في الاختبار؟ (لا = من غيرها)']] };
T.weights  = { name: 'أوزان_الاختبار', cols: [['section', 'كود القسم'], ['band', 'الشريحة (فاضي = الكل)'], ['component', 'كود الجزء'],
               ['name', 'الجزء'], ['weight', 'الوزن %']] };
T.exams    = { name: 'سجل_الاختبارات', cols: [['time', 'وقت الإدخال'], ['by', 'كود اللي سجّل'], ['byName', 'اللي سجّل'], ['term', 'الترم'],
               ['cls', 'المجموعة'], ['exam', 'الاختبار'], ['student', 'كود الطالب'], ['studentName', 'اسم الطالب'], ['band', 'الشريحة'],
               ['att', 'الحضور'], ['q1', 'س1'], ['q2', 'س2'], ['q3', 'س3'], ['hifz', 'الحفظ'], ['tajweed', 'التجويد'], ['maani', 'المعاني'],
               ['g1', 'مجال 1'], ['g2', 'مجال 2'], ['g3', 'مجال 3'], ['g4', 'مجال 4'], ['g5', 'مجال 5'], ['g6', 'مجال 6'], ['domains', 'المجالات'],
               ['contentEval', 'مقيّم المحتوى'], ['quranEval', 'مقيّم القرآن'], ['total', 'الدرجة النهائية %'], ['notes', 'ملاحظات'],
               ['q4', 'س4'], ['qMax', 'أعلى درجة للسؤال'], ['r1', 'قرآن س1'], ['r2', 'قرآن س2'], ['r3', 'قرآن س3'], ['rMax', 'درجات أسئلة القرآن'],
               ['quranPct', 'القرآن %'], ['qPct', 'المحتوى %'], ['topics', 'مواضيع الأسئلة'], ['t1', 'تجويد س1'], ['t2', 'تجويد س2'], ['t3', 'تجويد س3']] };
T.selfLog  = { name: 'التقييم_الذاتي', cols: [['time', 'وقت الإدخال'], ['by', 'كود اللي سجّل'], ['byName', 'اللي سجّل'], ['term', 'الترم'],
               ['cls', 'المجموعة'], ['student', 'كود الطالب'], ['studentName', 'اسم الطالب'], ['when', 'التوقيت'], ['mode', 'الشكل'],
               ['g1', 'مجال 1'], ['g2', 'مجال 2'], ['g3', 'مجال 3'], ['g4', 'مجال 4'], ['g5', 'مجال 5'], ['g6', 'مجال 6'], ['domains', 'المجالات'],
               ['note', 'كلمة الطالب']] };

T.scales   = { name: 'مقاييس_الدرجات', cols: [['key', 'كود المقياس'], ['band', 'الشريحة (فاضي = الكل)'], ['name', 'المقياس'],
               ['d1', 'وصف 1'], ['d2', 'وصف 2'], ['d3', 'وصف 3'], ['d4', 'وصف 4'], ['d5', 'وصف 5']] };

var EXAMS = ['ميد', 'فاينال'];
var EXAM_ATT = ['حاضر', 'غائب', 'مؤجل'];
var SELF_WHEN = ['بداية الترم', 'منتصف الترم', 'نهاية الترم'];
var MAX_DOMAINS = 6;

var GROWTH_SEED = [
  ['teens', 'self', 'معرفة النفس', 'ما بيوصفش نفسه', 'يصف نفسه بشكل سطحي', 'يحدد بعض صفاته', 'يفهم نقاط قوته واحتياجاته', 'يربطها بهويته وقيمه', 'أقدر أوصف نفسي ونقاط قوتي واللي محتاج أشتغل عليه'],
  ['teens', 'allah', 'معرفة الله', 'ما يعرفش الأسماء', 'يعرف أسماء فقط', 'يشرح بعض المعاني', 'يربط الاسم بحياته', 'يظهر أثر المعرفة في تفكيره وسلوكه', 'معرفتي بأسماء الله بتأثر في تفكيري وتصرفاتي'],
  ['teens', 'quran', 'الربط بالقرآن', 'مش متابع المعنى', 'يستقبل المعنى', 'يفهم المعنى', 'يربطه بنفسه', 'يحوله إلى عمل', 'بفهم معنى الآيات وبربطها بحياتي'],
  ['teens', 'ask', 'طرح الأسئلة', 'ما بيسألش', 'ينتظر الإجابة', 'يسأل عند التوجيه', 'يطرح أسئلة جيدة', 'يولّد أسئلته ويبحث عنها', 'بسأل أسئلة وبدوّر على إجاباتها'],
  ['teens', 'reflect', 'التأمل', 'ما بيعبّرش', 'يصف ما حدث', 'يعبّر عن شعوره', 'يستخلص معنى', 'يراجع نفسه ويستخرج تعلمًا', 'بقف مع نفسي وأطلّع درس من اللي حصل'],
  ['teens', 'action', 'العمل', 'مش عارف المطلوب', 'يعرف المطلوب', 'يحاول التطبيق', 'يطبّق بصورة واضحة', 'يبادر ويستخدم ما تعلمه في الخير', 'بطبّق اللي بتعلمه في حياتي'],
  // دار مشكاة: الأوصاف فاضية = بتتاخد من «المعايير» على حسب سن الطفل
  ['dar', 'maarifa', 'المعرفة', '', '', '', '', '', 'فاكر اللي اتعلمته في الحلقة'],
  ['dar', 'wijdan', 'الوجدان', '', '', '', '', '', 'بحب الحلقة وبحس إن ربنا قريب مني'],
  ['dar', 'amal', 'العمل', '', '', '', '', '', 'بعمل اللي اتعلمته في البيت']
];
var EXAM_TPL_SEED = [
  ['teens', '', '', 3, '', '', '', ''],
  ['dar', 'تمهيدي', '', 1, '', '', '', ''], ['dar', 'أول', '', 1, '', '', '', ''], ['dar', 'تاني', '', 1, '', '', '', ''],
  ['dar', 'تالت', '', 2, '', '', '', ''], ['dar', 'رابع', '', 2, '', '', '', ''], ['dar', 'خامس', '', 2, '', '', '', ''],
  ['dar', 'سادس', '', 3, '', '', '', '']
];
var WEIGHTS_SEED = [
  ['teens', '', 'quran', 'جزء القرآن في الاختبار', 15], ['teens', '', 'g:quran', 'الربط بالقرآن', 5],
  ['teens', '', 'g:allah', 'معرفة الله', 20], ['teens', '', 'questions', 'أسئلة المحتوى (معرفة وفهم + السيرة)', 25],
  ['teens', '', 'g:reflect', 'التأمل', 15], ['teens', '', 'g:action', 'العمل', 10], ['teens', '', 'project', 'المشروع', 10],
  ['teens', '', 'g:self', 'معرفة النفس', 0], ['teens', '', 'g:ask', 'طرح الأسئلة', 0],
  ['dar', '', 'quran', 'القرآن', 40], ['dar', '', 'questions', 'أسئلة المحتوى', 10], ['dar', '', 'g:maarifa', 'المعرفة', 10],
  ['dar', '', 'g:wijdan', 'الوجدان', 20], ['dar', '', 'g:amal', 'العمل', 20],
  ['dar', 'C', 'quran', 'القرآن', 35], ['dar', 'C', 'questions', 'أسئلة المحتوى', 10], ['dar', 'C', 'g:maarifa', 'المعرفة', 10],
  ['dar', 'C', 'g:wijdan', 'الوجدان', 20], ['dar', 'C', 'g:amal', 'العمل', 25]
];
// معنى كل درجة — اللي فاضي (زي 2 و4 في إجابة الصغيرين) مش بيتختار
var SCALES_SEED = [
  ['question', '', 'سؤال المحتوى', 'ما جاوبش، أو إجابة ملهاش علاقة بالسؤال', 'فاكر حاجة واحدة صح من الإجابة', 'فاكر أكتر من نقطة صح بس مش رابطهم ببعض', 'بيربط النقط ببعض ويشرح «ليه»', 'بيربط الإجابة بحياته أو بيدي مثال جديد من عنده'],
  ['question', 'A', 'سؤال المحتوى', 'ما جاوبش حتى بمساعدة', 'جاوب بمساعدة كبيرة (اختار من اتنين أو شاور)', 'جاوب بكلمة صح', 'جاوب بجملة صح لوحده', 'جاوب وادّى مثال من حياته (من البيت أو المدرسة)'],
  ['self', '', 'إجابة الطالب عن نفسه', 'لسه — شايف إن ده مش عنده', 'شوية — نادرًا', 'أحيانًا', 'غالبًا', 'دايمًا — وبيقدر يدي مثال'],
  ['self', 'A', 'إجابة الطالب عن نفسه', 'قال لأ / مش عارف', '', 'قال شوية / ساعات', '', 'قال آه أوي'],
  ['punctuality', '', 'الالتزام بالوقت', 'اتأخر أكتر من 15 دقيقة', 'اتأخر من 10 لـ 15 دقيقة', 'اتأخر حوالي 5 دقايق', 'بدأ في ميعاده', 'جه قبل الميعاد وجهّز المكان'],
  ['preparation', '', 'التحضير', 'مفيش تحضير', 'تحضير ناقص وارتجال كتير', 'محضّر الأساسي', 'محضّر كويس والأدوات جاهزة', 'محضّر بتميز وعنده بدائل للطلاب المختلفين'],
  ['management', '', 'إدارة الحلقة', 'الحلقة خارج السيطرة', 'بيسيطر بصعوبة وبعلو الصوت', 'مسيطر بس في وقت ضايع', 'الحلقة منظمة والوقت مستغل', 'منظمة والطلاب ملتزمين من نفسهم'],
  ['engagement', '', 'تفاعل الطلاب', 'معظم الطلاب مش متفاعلين', 'قلة بس اللي بتشارك', 'حوالي نص الطلاب متفاعلين', 'أغلب الطلاب متفاعلين', 'كل الطلاب متفاعلين وبيسألوا'],
  ['knowledge', '', 'المشروع: المعرفة', 'مفيش معلومة من الموضوع', 'معلومة واحدة', 'المعلومات الأساسية', 'معلومات صح ومفصلة', 'معلومات صح وزيادة من بحثه هو'],
  ['understanding', '', 'المشروع: الفهم', 'منقول من غير فهم', 'فاهم جزء', 'فاهم الفكرة الأساسية', 'بيشرحها بأسلوبه', 'بيربطها بأفكار تانية'],
  ['character', '', 'المشروع: الخُلق', 'مفيش قيمة ظاهرة', 'القيمة مذكورة بس', 'القيمة واضحة في المشروع', 'القيمة واضحة وبيشرح أهميتها', 'القيمة ظاهرة في تصرفه وهو بيعمل المشروع'],
  ['practice', '', 'المشروع: الممارسة', 'ما طبّقش', 'طبّق مرة بمساعدة', 'طبّق لوحده مرة', 'طبّق أكتر من مرة', 'بقت عادة وكمّل بعد المشروع'],
  ['impact', '', 'المشروع: الأثر', 'مفيش أثر', 'أثر بسيط عليه هو', 'أثر واضح عليه هو', 'أثر على أهله أو أصحابه', 'أثر على ناس أكتر وبيحكي عنه']
];
function scalesPack_() {
  var out = {};
  rows_(T.scales).forEach(function (r) { if (r.key) out[r.key + '|' + (r.band || '')] = [r.d1, r.d2, r.d3, r.d4, r.d5].map(norm_); });
  return out;
}
function seedExams_() {
  seedRows_(T.scales, SCALES_SEED);
  seedRows_(T.growth, GROWTH_SEED);
  seedRows_(T.examTpl, EXAM_TPL_SEED);
  seedRows_(T.weights, WEIGHTS_SEED);
}

// ---------- الإعدادات ----------
function domainsFor_(section, band) {
  var crit = null;
  return rows_(T.growth).filter(function (g) { return g.section === section; }).slice(0, MAX_DOMAINS).map(function (g) {
    var lv = [g.d1, g.d2, g.d3, g.d4, g.d5];
    if (!lv.some(String)) {
      crit = crit || criteriaFor_(band);
      var c = crit.filter(function (x) { return x.key === g.key; })[0];
      lv = c ? c.levels : lv;
    }
    return { key: g.key, name: g.name, levels: lv, selfQ: g.selfQ };
  });
}
// v6.7: أسئلة القرآن زي شيت دار: «5+0.5, 4+0.5, 5» = حفظ + تجويد لكل سؤال
function quranSpec_(v) {
  return String(v == null ? '' : v).split(/[,،]/).map(function (x) {
    var p = x.split('+').map(function (y) { return num_(norm_(y)); }), h = p[0] || 0, t = p[1] || 0;
    return { h: h, t: t, m: h + t };
  }).filter(function (x) { return x.m > 0; }).slice(0, 3);
}
// نسبة الحفظ ونسبة التجويد من أسئلة القرآن (null = مفيش)
function quranHT_(ex) {
  var S = quranSpec_(ex.rMax); if (!S.length) return null;
  var h = 0, hm = 0, t = 0, tm = 0;
  S.forEach(function (x, i) { var v = num_(ex['r' + (i + 1)]), tv = num_(ex['t' + (i + 1)]) || 0; if (v === null) return; h += v - tv; hm += x.h; t += tv; tm += x.t; });
  return { hifz: hm ? h / hm * 100 : null, tajweed: tm ? t / tm * 100 : null };
}
function examTpl_(c, exam) {
  var sec = classSection_(c);
  var rs = rows_(T.examTpl).filter(function (t) { return t.section === sec && (!t.exam || t.exam === exam); });
  var t = rs.filter(function (x) { return x.level === c.level; })[0] || rs.filter(function (x) { return !x.level; })[0];
  var n = t ? Math.max(0, Math.min(4, num_(t.questions) || 0)) : 2;
  var qs = []; for (var i = 1; i <= n; i++) qs.push(t ? norm_(t['q' + i]) : '');
  var o = { questions: n, texts: qs, surah: t ? t.surah : '' };
  if (t && num_(t.qMax)) o.qMax = Math.max(1, Math.min(10, num_(t.qMax)));   // v6.4
  if (t && norm_(t.qLabel)) o.qLabel = norm_(t.qLabel);
  var rq = t ? quranSpec_(t.quranQs) : [];
  if (rq.length) { o.quranQs = rq.map(function (x) { return x.m; }); o.quranParts = rq; }
  if (t && norm_(t.growth) === 'لا') o.noGrowth = true;
  if (o.qMax === 4) o.scale = stationScale_();   // v6.6
  if (o.qMax) {   // v6.6: اقتراحات المواضيع = كل مواضيع المستوى في النماذج
    o.bank = [];
    rows_(T.examTpl).forEach(function (x) { if (x.section === sec && x.level === c.level) ['q1', 'q2', 'q3', 'q4'].forEach(function (k) { var v = norm_(x[k]); if (v && o.bank.indexOf(v) === -1) o.bank.push(v); }); });
  }
  return o;
}
// v6.6: سطمبة ثابتة لخُلُق القرآن في الميد والفاينال لكل المستويات (من دليل التقييم): نفس السلم، والموضوع بس اللي بيتغيّر
var STATION_SCALE_ = ['متقن: يجاوب من نفسه إجابة كاملة، ويطبّق الفكرة على موقف جديد',
                      'متمكّن: يجاوب صح لوحده لما نسأله، من غير تلميح',
                      'في طور التطور: يوصل لجزء من الإجابة بتلميح أو تذكرة',
                      'في طور التعلّم: يجاوب بس لما نلقّنه الإجابة',
                      'لم يُظهر المهارة حتى بعد التلقين'];
function stationScale_() {
  var L = String(cfg_('stationScale') || '').split(/\s*\|\s*/).filter(Boolean);
  if (L.length !== 5) L = STATION_SCALE_;
  return L.map(function (d, i) { return { v: 4 - i, l: 'ABCDN'.charAt(i), d: d }; });
}
function topics_(v) { return norm_(v) === '' ? [] : String(v).split('|').map(function (x) { return norm_(x); }); }
// v6.4: تقدير بالحرف زي شيت دار (≥90 A، ≥80 B، ≥70 C، أقل D)
function letter_(pct) { return pct === null || pct === undefined ? 'N' : pct >= 90 ? 'A' : pct >= 80 ? 'B' : pct >= 70 ? 'C' : 'D'; }
function weightsFor_(section, band) {
  var rs = rows_(T.weights).filter(function (w) { return w.section === section; });
  var own = rs.filter(function (w) { return w.band === band; });
  return (own.length ? own : rs.filter(function (w) { return !w.band; }))
    .map(function (w) { return { component: w.component, name: w.name, weight: num_(w.weight) || 0 }; });
}
function quranKeysFor_(band) { return band === 'A' ? ['hifz', 'maani'] : ['hifz', 'tajweed', 'maani']; }

// ---------- الحساب ----------
function examParts_(r) {
  var qs = [r.q1, r.q2, r.q3, r.q4].map(num_).filter(function (x) { return x !== null; });
  var qr = [r.hifz, r.tajweed, r.maani].map(num_).filter(function (x) { return x !== null; });
  var keys = list_(r.domains), g = {};
  keys.forEach(function (k, i) { var v = num_(r['g' + (i + 1)]); if (v !== null) g[k] = v; });
  var qMax = num_(r.qMax), out = { questions: qs.length ? (qMax ? avg_(qs) / qMax * 5 : avg_(qs)) : null, quran: qr.length ? avg_(qr) : null, g: g };
  var rMax = quranSpec_(r.rMax);   // v6.4: أسئلة قرآن بدرجاتها
  if (rMax.length) {
    var got = 0, mx = 0, ps = [];
    rMax.forEach(function (x, i) { var v = num_(r['r' + (i + 1)]); if (v !== null) { got += v; mx += x.m; ps.push(v / x.m); } });
    out.quran = mx ? (rMax.length > 2 ? avg_(ps) : got / mx) * 5 : null;   // v6.7: زي الشيت — الفاينال متوسط نسب الأسئلة، والميد المجموع
  }
  return out;
}
function projectScore_(term, studentCode) {
  var p = rows_(T.projLog).filter(function (r) { return r.term === term.code && r.student === studentCode && r.status === PROJECT_DONE; }).pop();
  if (!p) return null;
  var xs = PROJECT_DIMS.map(function (d) { return num_(p[d[0]]); }).filter(function (x) { return x !== null; });
  return xs.length ? avg_(xs) : null;
}
// الدرجة النهائية = متوسط موزون للأجزاء الموجودة (الأوزان بتتظبط من «أوزان_الاختبار»)، من 100
function examTotal_(parts, weights, project) {
  var sum = 0, w = 0;
  weights.forEach(function (x) {
    if (!x.weight) return;
    var v = x.component === 'quran' ? parts.quran : x.component === 'questions' ? parts.questions : x.component === 'project' ? project
          : x.component.indexOf('g:') === 0 ? parts.g[x.component.slice(2)] : null;
    if (v === null || v === undefined) return;
    sum += v * x.weight; w += x.weight;
  });
  return w ? Math.round(sum / w / 5 * 100) : null;
}

// ---------- الصلاحيات ----------
function examAccess_(u, clsName, asSubstitute) {
  var c = classByName_(clsName);
  if (!c) throw new Error('المجموعة دي مش موجودة');
  var follow = has_(u, FOLLOW_ROLES) && inScope_(u, c);
  if (isClassCoach_(u, c) || follow) return { c: c, follow: follow };
  if (asSubstitute && has_(u, [ROLES.coach])) return { c: c, follow: false };
  throw new Error('المجموعة دي مش ضمن مجموعاتك');
}
function evaluators_(c) {
  return rows_(T.users).filter(function (x) {
    if (x.active === 'لا') return false;
    var br = list_(x.branch);
    return (!br.length || br.indexOf(c.branch) !== -1) && list_(x.roles).some(function (r) { return [ROLES.coach, ROLES.coord, ROLES.quranHead, ROLES.quranCoord, ROLES.academic, ROLES.content].indexOf(r) !== -1; });
  }).map(function (x) { return x.name; });
}
function rosterAll_(term, clsName) {
  return by_(T.enroll, 'term', 'cls', term.code, clsName).filter(function (e) { return (e.status === ENROLLED || e.status === PENDING); })
    .map(function (e) { return { code: e.student, name: e.studentName, quran: e.quran }; });
}
function defaultExam_(term) {
  var w = weekNow_(term);
  return term.final && w >= term.final ? 'فاينال' : (term.mid && w >= term.mid && (!term.final || w < term.final) ? 'ميد' : (w > (term.mid || 0) ? 'فاينال' : 'ميد'));
}

// ---------- الاختبار ----------
function examForm(code, clsName, exam, asSubstitute) {
  var u = need_(code), a = examAccess_(u, clsName, asSubstitute), c = a.c;
  var term = currentTerm_(c.program);
  if (!term) throw new Error(noTermMsg_(c.program));
  exam = EXAMS.indexOf(exam) !== -1 ? exam : defaultExam_(term);
  var sec = classSection_(c), tpl = examTpl_(c, exam);
  var saved = {};
  rows_(T.exams).filter(function (r) { return r.term === term.code && r.cls === c.name && r.exam === exam; })
    .forEach(function (r) { saved[r.student] = examView_(r); if (tpl.qMax && topics_(r.topics).length) for (var i = 0; i < tpl.questions; i++) tpl.texts[i] = topics_(r.topics)[i] || ''; });
  var bands = {};
  var students = rosterAll_(term, c.name).map(function (st) {
    var b = studentBand_(st.code, c, term);
    st.band = b.band; st.age = b.age; st.ageEstimated = b.estimated;
    if (!bands[b.band]) bands[b.band] = { domains: domainsFor_(sec, b.band), quran: criteriaFor_(b.band).filter(function (x) { return x.group === 'قرآن'; }),
                                         quranKeys: quranKeysFor_(b.band), weights: weightsFor_(sec, b.band) };
    if (tpl.noGrowth) bands[b.band].domains = [];   // v6.4
    return st;
  });
  return { cls: c.name, level: c.level, section: sec, term: term.name, exam: exam, exams: EXAMS, week: { mid: term.mid, final: term.final, now: weekNow_(term) },
           tpl: tpl, students: students, bands: bands, saved: saved, evaluators: evaluators_(c), canEdit: a.follow,
           me: u.name, defaultContentEval: (rows_(T.users).filter(function (x) { return x.code === c.coach; })[0] || {}).name || u.name, att: EXAM_ATT };
}
function examView_(r) {
  var p = examParts_(r);
  var v = { att: r.att, q: [r.q1, r.q2, r.q3], hifz: r.hifz, tajweed: r.tajweed, maani: r.maani, g: p.g, contentEval: r.contentEval, quranEval: r.quranEval,
           total: num_(r.total), notes: r.notes, by: r.byName, time: norm_(r.time), parts: { questions: round1_(p.questions), quran: round1_(p.quran) } };
  if (norm_(r.q4) !== '') v.q.push(r.q4);   // v6.4
  if (topics_(r.topics).length) v.topics = topics_(r.topics);   // v6.6
  if (norm_(r.rMax)) {
    var S = quranSpec_(r.rMax);
    v.r = [r.r1, r.r2, r.r3].slice(0, S.length); v.rMax = S.map(function (x) { return x.m; });
    v.t = [r.t1, r.t2, r.t3].slice(0, S.length); v.ht = quranHT_(r);
    v.htL = { hifz: v.ht.hifz === null ? '' : letter_(Math.round(v.ht.hifz)), tajweed: v.ht.tajweed === null ? '' : letter_(Math.round(v.ht.tajweed)) };
    v.quranPct = num_(r.quranPct); v.qPct = num_(r.qPct);
    v.letters = { quran: letter_(v.quranPct), questions: letter_(v.qPct), total: letter_(v.total) };
  }
  return v;
}
function round1_(x) { return x === null || x === undefined ? null : Math.round(x * 10) / 10; }
function scoreMax_(v, max, label, step) {   // v6.4: درجة من 0 لـ max (بخطوة نص لأسئلة القرآن)
  var x = Number(v);
  if (v === '' || v === null || v === undefined || !(x >= 0 && x <= max) || Math.round(x / step) * step !== x) throw new Error('ناقص أو غلط: ' + label + ' (من 0 لـ ' + max + ')');
  return x;
}
function score15_(v, label) {
  var x = Number(v);
  if (!(x >= 1 && x <= 5 && Math.floor(x) === x)) throw new Error('ناقص: ' + label);
  return x;
}

function saveExam(code, clsName, exam, studentCode, data, asSubstitute) {
  var u = need_(code), a = examAccess_(u, clsName, asSubstitute), c = a.c;
  if (isQualityOnly_(u)) throw new Error('الجودة بتتابع بس — التعديل في المجموعات للمنسق والإدارة');   // v5.19
  if (EXAMS.indexOf(exam) === -1) throw new Error('اختار الاختبار');
  var term = currentTerm_(c.program);
  if (!term) throw new Error(noTermMsg_(c.program));
  studentCode = norm_(studentCode); data = data || {};
  var st = rosterAll_(term, c.name).filter(function (s) { return s.code === studentCode; })[0];
  if (!st) throw new Error('الطالب مش مسجل في المجموعة دي');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var old = find_(T.exams, function (r) { return r.term === term.code && r.cls === c.name && r.exam === exam && r.student === studentCode; });
    if (old && !a.follow) throw new Error('اختبار ' + st.name + ' اتسجل قبل كده — التعديل من المنسق');
    var sec = classSection_(c), b = studentBand_(studentCode, c, term), tpl = examTpl_(c, exam);
    var att = EXAM_ATT.indexOf(data.att) !== -1 ? data.att : EXAM_ATT[0];
    var row = { time: old && old.time ? old.time : new Date(), by: u.code, byName: u.name, term: term.code, cls: c.name, exam: exam, student: studentCode, studentName: st.name,
                band: b.band, att: att, notes: norm_(data.notes).slice(0, 500) };
    var domains = domainsFor_(sec, b.band);
    row.domains = domains.map(function (d) { return d.key; }).join(', ');
    if (att === 'حاضر') {
      var q = data.q || [], ql = tpl.qMax ? 'سؤال خُلُق القرآن ' : 'سؤال ';
      if (tpl.qMax) { row.qMax = tpl.qMax; for (var i = 0; i < tpl.questions; i++) row['q' + (i + 1)] = scoreMax_(q[i], tpl.qMax, ql + (i + 1), 1);
        if (tpl.questions) {   // v6.6: الموضوع اللي اتسأل فيه فعلًا
          var tp = Array.isArray(data.topics) ? data.topics : tpl.texts, ts = [];
          for (var j = 0; j < tpl.questions; j++) ts.push(norm_(tp[j]).replace(/\|/g, '/').slice(0, 80));
          if (ts.some(function (x) { return x; })) row.topics = ts.join(' | ');
        } }
      else for (var z = 0; z < tpl.questions; z++) row['q' + (z + 1)] = score15_(q[z], 'سؤال ' + (z + 1));
      if (tpl.quranQs) {   // v6.4
        var rh = data.h || [], rt = data.t || [];   // v6.7: الحفظ لوحده والتجويد لوحده
        row.rMax = tpl.quranParts.map(function (x) { return x.h + (x.t ? '+' + x.t : ''); }).join(', ');
        tpl.quranParts.forEach(function (x, i) {
          var hv = x.h ? scoreMax_(rh[i], x.h, 'حفظ سؤال القرآن ' + (i + 1), 0.25) : 0, tv = x.t ? scoreMax_(rt[i], x.t, 'تجويد سؤال القرآن ' + (i + 1), 0.25) : 0;
          row['r' + (i + 1)] = hv + tv; row['t' + (i + 1)] = x.t ? tv : '';
        });
      } else {
        var qn = { hifz: 'الحفظ', tajweed: 'التجويد', maani: 'المعاني' };
        quranKeysFor_(b.band).forEach(function (k) { row[k] = score15_(data[k], qn[k]); });
      }
      var g = data.g || {};
      if (!tpl.noGrowth) domains.forEach(function (d, i) { row['g' + (i + 1)] = score15_(g[d.key], d.name); });
      else row.domains = '';
      row.contentEval = norm_(data.contentEval) || u.name;
      row.quranEval = norm_(data.quranEval) || row.contentEval;
      row.total = examTotal_(examParts_(row), weightsFor_(sec, b.band), projectScore_(term, studentCode));
      if (tpl.quranQs || tpl.qMax) {   // v6.4: نسبة كل جزء لوحده زي شيت دار
        var pp = examParts_(row);
        if (pp.quran !== null) row.quranPct = Math.round(pp.quran / 5 * 100);
        if (pp.questions !== null) row.qPct = Math.round(pp.questions / 5 * 100);
      }
    }
    if (old) {
      row._r = old._r; update_(T.exams, row);
      audit_(u.name, 'سجل الاختبارات', c.name + ' / ' + exam + ' / ' + st.name, 'تعديل', old.total, row.total);
    } else append_(T.exams, [row]);
    return { status: 'ok', total: row.total == null ? null : row.total };
  } finally { lock.releaseLock(); }
}

// ---------- التقييم الذاتي ----------
function selfView_(r) {
  var g = {}; list_(r.domains).forEach(function (k, i) { var v = num_(r['g' + (i + 1)]); if (v !== null) g[k] = v; });
  return { g: g, note: r.note, by: r.byName, mode: r.mode, time: norm_(r.time) };
}

// ---------- للتقرير ----------
function examReport_(studentCode, sec, band) {
  var exams = rows_(T.exams).filter(function (r) { return r.student === studentCode; });
  var selfs = rows_(T.selfLog).filter(function (r) { return r.student === studentCode; });
  var domains = domainsFor_(sec, band);
  var lastExam = exams.filter(function (r) { return r.att === 'حاضر'; }).pop();
  var coachG = lastExam ? examParts_(lastExam).g : {};
  var firstSelf = selfs.length ? selfView_(selfs[0]).g : {}, lastSelf = selfs.length ? selfView_(selfs[selfs.length - 1]).g : {};
  return {
    exams: exams.map(function (r) { var v = examView_(r); v.exam = r.exam; v.term = r.term; v.cls = r.cls; return v; }),
    selfs: selfs.map(function (r) { var v = selfView_(r); v.when = r.when; v.term = r.term; return v; }),
    profile: domains.map(function (d) {
      return { key: d.key, name: d.name, coach: coachG[d.key] == null ? null : coachG[d.key],
               self: lastSelf[d.key] == null ? null : lastSelf[d.key], selfStart: firstSelf[d.key] == null ? null : firstSelf[d.key] };
    }),
    profileFrom: lastExam ? lastExam.exam : '', selfCount: selfs.length
  };
}
function classExamSummary_(term, c) {
  var n = rosterAll_(term, c.name).length, out = {};
  EXAMS.forEach(function (e) { out[e] = { done: 0, total: n }; });
  rows_(T.exams).forEach(function (r) { if (r.term === term.code && r.cls === c.name && out[r.exam]) out[r.exam].done++; });
  var self = {}; SELF_WHEN.forEach(function (w) { self[w] = 0; });
  rows_(T.selfLog).forEach(function (r) { if (r.term === term.code && r.cls === c.name && self[r.when] !== undefined) self[r.when]++; });
  return { exams: out, self: self, students: n, on: examOn_(c) };
}
// v6.7.1: القسم بيختبر من شاشة الميد / الفاينال (نموذجه فيه درجات خُلُق القرآن) — غير كده من «📝 التقييمات»
function examOn_(c) { return !!examTpl_(c, 'ميد').qMax || !!examTpl_(c, 'فاينال').qMax; }

API_FUNCS.examForm = examForm;
API_FUNCS.saveExam = saveExam;
// v5.7: التقييم الذاتي اتشال من البوابة (الدوال فاضلة للرجوع للبيانات القديمة بس)

// ======================================================================
//   v5.4: قسم القرآن + الخطط والحالات + الجودة + الليدربورد + التقرير الشهري
// ======================================================================

// ---------- إعدادات إضافية (بتتضاف لتاب «الإعدادات» لو مش موجودة) ----------
var OPS_CONFIG = [
  ['overdueDays', 3, 'المتابعة اللي فات ميعادها بكام يوم تظهر للجودة'],
  ['supportNoPlanDays', 7, 'طالب «يحتاج دعم» من غير خطة قرآن بعد كام يوم يظهر للجودة'],
  ['examEntryDays', 7, 'الميد والفاينال لازم يتسجلوا خلال كام يوم من آخر أسبوع الاختبار'],
  ['impGrowth', 40, 'الأثر: وزن نمو درجات الطلاب (أول 3 حلقات مقابل آخر 3)'],
  ['impExam', 30, 'الأثر: وزن الفرق بين الميد والفاينال'],
  ['impPlans', 15, 'الأثر: وزن نتايج الخطط والحالات (قرآن، أكاديمي، سلوك)'],
  ['impRetention', 15, 'الأثر: وزن استمرار الطلاب وحضورهم'],
  ['lbTop', 10, 'المربي بيشوف أول كام في الليدربورد'],
  ['secureCodeLen', 8, 'أقل طول لكود الدخول للأدوار اللي بتشوف بيانات حساسة (الأدمن والمديرين والجودة والهيد والمنسق والسلوك). 4 = من غير شرط'],
  ['loginMaxFails', 30, 'لو حصل كام محاولة بكود غلط في 10 دقايق، الدخول يتقفل 10 دقايق (0 = من غير قفل)']
];
function cfg_(key) {
  var d = null; for (var i = 0; i < OPS_CONFIG.length; i++) if (OPS_CONFIG[i][0] === key) { d = OPS_CONFIG[i][1]; break; }
  if (typeof d === 'string') {   // v7.1: إعداد نص (زي أسماء سلم الزيارة) — كان بيتجاهل ويرجع للافتراضي
    var row = find_(T.config, function (r) { return r.key === key; }), s = row ? norm_(row.value) : ''; return s !== '' ? s : d;
  }
  var v = config_(key);
  return v !== null ? v : d;
}
function ensureConfigKeys_() {
  var have = {};
  rows_(T.config).forEach(function (r) { have[r.key] = true; });
  var add = DEFAULT_CONFIG.concat(OPS_CONFIG).filter(function (r) { return !have[r[0]]; })
    .map(function (r) { return { key: r[0], value: r[1], note: r[2] }; });
  append_(T.config, add);
}

// ---------- الجداول ----------
T.support  = { name: 'سجل_دعم_الحفظ', cols: [['time', 'الوقت'], ['by', 'كود المربي'], ['byName', 'المربي'], ['term', 'الترم'], ['cls', 'المجموعة'],
               ['session', 'الحلقة'], ['week', 'الأسبوع'], ['student', 'كود الطالب'], ['studentName', 'اسم الطالب'], ['decision', 'يحتاج دعم في الحفظ؟'],
               ['avgHifz', 'متوسط الحفظ وقتها']] };
T.followups= { name: 'المتابعات', cols: [['time', 'الوقت'], ['by', 'كود'], ['byName', 'بواسطة'], ['kind', 'النوع'], ['caseId', 'رقم الخطة/الحالة'],
               ['action', 'الإجراء'], ['note', 'الملاحظة'], ['result', 'النتيجة'], ['next', 'الخطوة الجاية'], ['nextDue', 'المتابعة الجاية']] };
T.options  = { name: 'الاختيارات', cols: [['list', 'القائمة'], ['value', 'الاختيار']] };
T.qnotes   = { name: 'ملاحظات_الجودة', cols: [['time', 'الوقت'], ['by', 'كود'], ['byName', 'بواسطة'], ['ref', 'البند'], ['title', 'الوصف'], ['note', 'الملاحظة']] };
T.monthly  = { name: 'التقارير_الشهرية', cols: [['month', 'الشهر'], ['scope', 'النطاق'], ['time', 'آخر تعديل'], ['byName', 'بواسطة'],
               ['achievements', 'الإنجازات'], ['challenges', 'التحديات'], ['recommendations', 'التوصيات']] };

var OPTIONS_SEED = [
  ['btype', 'عدوانية جسدية'], ['btype', 'ألفاظ غير لائقة'], ['btype', 'مقاطعة وفوضى'], ['btype', 'عدم الالتزام بالتعليمات'], ['btype', 'انسحاب وعدم مشاركة'], ['btype', 'إتلاف أدوات'], ['btype', 'أخرى'],
  ['situation', 'وقت التسميع'], ['situation', 'الشغل الجماعي'], ['situation', 'وقت الراحة'], ['situation', 'لما يتطلب منه حاجة'], ['situation', 'الانتقال بين الأنشطة'], ['situation', 'مع زميل معين'],
  ['freq', 'نادرًا'], ['freq', 'أحيانًا'], ['freq', 'كل حلقة'], ['freq', 'أكتر من مرة في الحلقة'],
  ['severity', 'بسيط (يقف بالتنبيه)'], ['severity', 'متوسط (يعطّل الحلقة)'], ['severity', 'شديد (أذى لنفسه أو لغيره)'],
  ['intervention', 'تشجيع ومدح'], ['intervention', 'اتفاق سلوكي مع الطفل'], ['intervention', 'تغيير مكان الجلوس'], ['intervention', 'مسؤولية في الحلقة'], ['intervention', 'تواصل مع ولي الأمر'], ['intervention', 'جلسة مع أخصائي السلوك'],
  ['ctopic', 'مستوى الطفل'], ['ctopic', 'الحفظ'], ['ctopic', 'تعامل المربي'], ['ctopic', 'زملاء الحلقة'], ['ctopic', 'المحتوى'], ['ctopic', 'أخرى'],
  ['quranAction', 'تواصل مع ولي الأمر'], ['quranAction', 'حصة تسميع إضافية'], ['quranAction', 'تنبيه للمربي'], ['quranAction', 'تغيير المقرر'], ['quranAction', 'أخرى'],
  ['childAction', 'نشاط فردي'], ['childAction', 'تواصل مع ولي الأمر'], ['childAction', 'تنبيه للمربي'], ['childAction', 'أخرى'],
  ['coachAction', 'زيارة متابعة'], ['coachAction', 'جلسة توجيه'], ['coachAction', 'تدريب'], ['coachAction', 'نموذج يحضره'], ['coachAction', 'أخرى'],
  ['complaintAction', 'تواصل مع ولي الأمر'], ['complaintAction', 'اجتماع'], ['complaintAction', 'تنبيه للمربي'], ['complaintAction', 'أخرى'],
  ['trainingAction', 'متابعة تطبيق'], ['trainingAction', 'زيارة'], ['trainingAction', 'أخرى']
];
// v6.4: قوائم تقرير الضعاف (من شيت دار) — بتتضاف لو القايمة مش موجودة، وبتتعدّل من «📋 القوائم»
var WEAK_OPTIONS = [
  ['weakType', 'حفظ'], ['weakType', 'تلاوة'], ['weakType', 'حفظ وتلاوة'], ['weakType', 'خُلُق القرآن'], ['weakType', 'قرآن وخُلُق القرآن'],
  ['weakReason', 'غياب'], ['weakReason', 'تأخير'], ['weakReason', 'لغة'], ['weakReason', 'سلوك'], ['weakReason', 'أخرى'],
  ['akhlaqSign', 'لا يطبّق الخلق المرتبط بالآية'], ['akhlaqSign', 'يعرف التوجيه ولا ينعكس على سلوكه'], ['akhlaqSign', 'يكرر السلوك الخاطئ رغم التذكير'],
  ['akhlaqSign', 'يحتاج تذكيرًا مستمرًا'], ['akhlaqSign', 'لا يظهر أثر الآيات في تعامله'], ['akhlaqSign', 'لا ينطبق'],
  ['akhlaqCause', 'الاكتفاء بالحفظ دون التطبيق'], ['akhlaqCause', 'ضعف الفهم العملي'], ['akhlaqCause', 'قلة التدريب على مواقف حياتية'],
  ['akhlaqCause', 'عدم الاستمرارية في التذكير'], ['akhlaqCause', 'ضعف المتابعة المنزلية'],
  ['akhlaqFix', 'ربط الآية بموقف يومي'], ['akhlaqFix', 'تكرار الآية عند حدوث السلوك'], ['akhlaqFix', 'نموذج عملي من المربي'], ['akhlaqFix', 'تمثيل مواقف'], ['akhlaqFix', 'تواصل مع ولي الأمر'],
  ['akhlaqNow', 'تعزيز أي محاولة تطبيق'], ['akhlaqNow', 'واجب سلوكي بسيط'], ['akhlaqNow', 'إشراك ولي الأمر'],
  ['yesNo', 'نعم'], ['yesNo', 'لا']
];
function ensureWeakOptions_() {
  var have = {}; rows_(T.options).forEach(function (r) { have[r.list] = true; });
  var add = WEAK_OPTIONS.filter(function (o) { return !have[o[0]]; }).map(function (o) { return { list: o[0], value: o[1] }; });
  if (add.length) { append_(T.options, add); CACHE_ = {}; }
}

var R_ = ROLES;
var PLAN_RESULTS = ['اتحقق', 'اتحقق جزئيًا', 'ما اتحققش'];
var OPEN = 'مفتوحة', CLOSED = 'مقفولة', ESCALATED = 'مرفوعة للإدارة';
// كل نوع: التاب + الخانات + مين يعدّل ومين يشوف
var KINDS = {
  quran:    { tab: 'خطط_القرآن', title: 'خطة قرآن', icon: '📖', subject: 'student', plan: true, due: 7, action: 'quranAction',
              fields: [['goal', 'الهدف', 'text'], ['weeks', 'المدة (أسابيع)', 'number'], ['owner', 'المسؤول', 'user']],
              fuResults: ['تم', 'جزئي', 'لم يتم'], edit: [R_.quranHead, R_.quranCoord], view: [R_.academic, R_.quality, R_.gm, R_.bm, R_.coord], coachRead: true },
  coachDev: { tab: 'خطط_تطوير_المربين', title: 'خطة تطوير مربي', icon: '🌱', subject: 'coach', plan: true, cycles: 3, due: 14, action: 'coachAction',
              fields: [['strengths', 'نقاط القوة', 'text'], ['improve', 'المحتاج تحسين', 'text'], ['goals', 'الأهداف', 'text'], ['steps', 'الخطوات', 'text']],
              fuResults: ['تم', 'جزئي', 'لم يتم'], edit: [R_.academic, R_.coord], view: [R_.quality, R_.gm, R_.bm], selfRead: true },
  childPlan:{ tab: 'خطط_الأطفال', title: 'خطة طفل أكاديمية', icon: '🧒', subject: 'student', plan: true, due: 14, action: 'childAction',
              fields: [['skill', 'المهارة', 'text'], ['current', 'المستوى الحالي', 'text'], ['goal', 'الهدف', 'text'], ['activities', 'الأنشطة', 'text'],
                       ['weeks', 'المدة (أسابيع)', 'number'], ['owner', 'المسؤول', 'user']],
              fuResults: ['تم', 'جزئي', 'لم يتم'], edit: [R_.academic, R_.coord, R_.content], view: [R_.quality, R_.gm, R_.bm], coachRead: true },
  behavior: { tab: 'حالات_السلوك', title: 'حالة سلوك', icon: '⚑', subject: 'student', plan: false, due: 14, action: 'intervention',
              fields: [['btype', 'نوع السلوك', 'select:btype'], ['situation', 'الموقف (بيحصل إمتى)', 'select:situation'], ['freq', 'التكرار', 'select:freq'],
                       ['severity', 'الشدة', 'select:severity'], ['replacement', 'السلوك البديل المطلوب', 'text'], ['intervention', 'التدخل', 'select:intervention']],
              fuResults: ['تحسن ملحوظ', 'تحسن جزئي', 'لا تغيير', 'زاد'], fuNext: ['استمرار', 'تعديل الخطة', 'تحويل لأخصائي السلوك', 'إغلاق'],
              edit: [R_.behavior, R_.academic, R_.coord], view: [R_.quality, R_.gm, R_.bm] },
  complaint:{ tab: 'الشكاوى', title: 'شكوى ولي أمر', icon: '📞', subject: 'student', plan: false, due: 7, action: 'complaintAction',
              fields: [['cdate', 'تاريخ الشكوى', 'date'], ['topic', 'الموضوع', 'select:ctopic'], ['details', 'التفاصيل', 'text'], ['owner', 'المسؤول', 'user']],
              fuResults: ['اتحلت', 'جاري', 'محتاجة تصعيد'], edit: [R_.coord, R_.academic], view: [R_.quality, R_.gm, R_.bm] },   // v5.19: الجودة بتتفرج بس
  // v6.4: تقرير الضعاف (شيت دار): المربي بيكتبه الأسبوع 3، والمتابعة الأسبوع 8 و12 (🟢 / 🟡 / 🔴)
  weak:     { tab: 'تقارير_الضعاف', title: 'تقرير الضعاف', icon: '📉', subject: 'student', plan: false, due: 35, action: 'akhlaqFix', coachOwn: true,
              fields: [['wtype', 'نوع الضعف', 'select:weakType'], ['reason', 'السبب', 'select:weakReason'], ['details', 'الشرح', 'text'],
                       ['signs', 'مظاهر الضعف في خُلُق القرآن', 'select:akhlaqSign'], ['cause', 'السبب المحتمل (خُلُق القرآن)', 'select:akhlaqCause'],
                       ['solutions', 'الحلول والاقتراحات', 'text'], ['nowAct', 'كيف نعمل بالآية الآن؟', 'select:akhlaqNow'], ['needFollow', 'يحتاج متابعة؟', 'select:yesNo']],
              fuResults: ['🟢 ممتاز', '🟡 جيد', '🔴 يحتاج إلى تحسين'], edit: [R_.coach, R_.coord, R_.academic, R_.quranHead, R_.quranCoord], view: [R_.quality, R_.gm, R_.bm] },
  training: { tab: 'التدريبات', title: 'تدريب', icon: '🎓', subject: 'none', plan: false, due: 30, action: 'trainingAction',
              fields: [['month', 'الشهر', 'month'], ['topic', 'الموضوع', 'text'], ['goals', 'الأهداف', 'text'], ['tdate', 'ميعاد التنفيذ', 'date'],
                       ['attendees', 'المطلوبين / الحضور', 'text'], ['materials', 'المواد', 'text'], ['impact', 'الأثر', 'text']],
              fuResults: ['اتطبّق', 'اتطبّق جزئيًا', 'ما اتطبّقش'], edit: [R_.academic], view: [R_.coord, R_.quality, R_.gm, R_.bm] }
};
var KIND_ORDER = ['quran', 'coachDev', 'childPlan', 'behavior', 'complaint', 'training', 'weak'];
var CASE_COMMON = [['id', 'الرقم'], ['time', 'وقت الفتح'], ['by', 'كود اللي فتحها'], ['byName', 'فتحها'], ['term', 'الترم'], ['subject', 'الكود'],
                   ['subjectName', 'الاسم'], ['cls', 'المجموعة'], ['branch', 'الفرع'], ['section', 'القسم'], ['status', 'الحالة'], ['due', 'المتابعة الجاية'],
                   ['cycle', 'الدورة'], ['result', 'النتيجة'], ['closedAt', 'اتقفلت'], ['mgmt', 'رد الإدارة']];
KIND_ORDER.forEach(function (k) {
  var K = KINDS[k];
  T['case_' + k] = { name: K.tab, cols: CASE_COMMON.concat(K.fields.map(function (f) { return [f[0], f[1]]; })) };
});
function seedOps_() {
  seedRows_(T.options, OPTIONS_SEED);
  ensureConfigKeys_();
}
function optionsPack_(defaults) {
  var o = {};
  rows_(T.options).forEach(function (r) { if (r.list && r.value) (o[r.list] = o[r.list] || []).push(r.value); });
  // v6.4: القوائم الجديدة ليها قيم افتراضية لحد ما تتكتب في «الاختيارات» (من غير كتابة في قراءة)
  (defaults || []).forEach(function (d) { if (!o['_' + d[0]] && o[d[0]]) return; o['_' + d[0]] = 1; (o[d[0]] = o[d[0]] || []).push(d[1]); });
  Object.keys(o).forEach(function (k) { if (k.charAt(0) === '_') delete o[k]; });
  return o;
}

// ---------- مساعدات ----------
function addDays_(d, n) { var x = startOfDay_(d); x.setDate(x.getDate() + n); return x; }
function daysSince_(d) { var x = d instanceof Date ? d : parseDate_(norm_(d)); return x ? Math.floor((today_() - startOfDay_(x)) / 864e5) : null; }
function asDate_(v) { return v instanceof Date ? v : parseDate_(norm_(v)); }
function scopeOk_(u, rec) {
  if (isAdmin_(u) || (has_(u, [R_.gm]) && !u.branch.length && !u.section.length)) return true;
  if (u.branch.length && rec.branch && u.branch.indexOf(rec.branch) === -1) return false;
  if (u.section.length && rec.section && u.section.indexOf(rec.section) === -1) return false;
  if (u.classes.length && rec.cls && u.classes.indexOf(rec.cls) === -1) return false;
  return true;
}
function mainLive_(live) { var ks = Object.keys(live); return live[ks.filter(function (k) { return !live[k].small; })[0] || ks[0]] || null; }   // v7.7: الترم الأساسي قبل البرنامج الصغير
function liveTerms_() {   // v7.6: في العرض = الترم المعروض (الحالي، أو آخر واحد اتقفل، أو اللي اتحدد)
  var o = {}, seen = {}; rows_(T.terms).forEach(function (t) { if (seen[t.program]) return; seen[t.program] = true; var x = currentTerm_(t.program); if (x) o[x.code] = x; }); return o;
}
function studentPlace_(studentCode) {
  var live = liveTerms_();
  var es = rows_(T.enroll).filter(function (r) { return live[r.term] && r.student === studentCode && (r.status === ENROLLED || r.status === PENDING); }), e = es.filter(function (r) { return !live[r.term].small; })[0] || es[0];   // v7.7
  if (!e) return null;
  var c = classByName_(e.cls);
  return c ? { term: live[e.term], cls: c.name, c: c, branch: c.branch, section: classSection_(c), name: e.studentName, quran: e.quran } : null;
}
function coachClasses_(code) { return rows_(T.classes).filter(function (c) { return c.coach === code || c.assistant === code; }); }
function usersByCode_() { var m = {}; rows_(T.users).forEach(function (x) { m[x.code] = x; }); return m; }
function canEditKind_(u, kind) { if (kind === 'weak' && !Number(cfg_('weakReport'))) return false; return isAdmin_(u) || has_(u, KINDS[kind].edit); }
function canViewKind_(u, kind) { if (kind === 'weak' && !Number(cfg_('weakReport'))) return false; return canEditKind_(u, kind) || has_(u, KINDS[kind].view); }
// v6.4: المربي (من غير دور متابعة) بيشوف ويكتب لطلاب مجموعاته بس في الأنواع اللي فيها coachOwn
function coachOnly_(u) { return has_(u, [R_.coach]) && !has_(u, FOLLOW_ROLES) && !isAdmin_(u); }
function ownClass_(u, cls) { var c = cls && classByName_(cls); return !!(c && isClassCoach_(u, c)); }
function caseVisible_(u, kind, rec) {
  var K = KINDS[kind];
  if (K.coachOwn && coachOnly_(u)) return ownClass_(u, rec.cls) ? 'full' : '';
  if (canViewKind_(u, kind) && scopeOk_(u, rec)) return 'full';
  if (K.selfRead && rec.subject === u.code) return 'read';
  if (K.coachRead && rec.cls) { var c = classByName_(rec.cls); if (c && isClassCoach_(u, c)) return 'read'; }
  return '';
}
function nextId_(kind) {
  var mx = 0;
  rows_(T['case_' + kind]).forEach(function (r) { var n = Number(String(r.id).replace(/\D/g, '')); if (n > mx) mx = n; });
  return ({ quran: 'Q', coachDev: 'D', childPlan: 'K', behavior: 'B', complaint: 'S', training: 'T', weak: 'W' })[kind] + (mx + 1);
}
function caseView_(kind, r, level) {
  var K = KINDS[kind], o = { kind: kind, id: r.id, time: norm_(r.time), byName: r.byName, subject: r.subject, subjectName: r.subjectName, cls: r.cls,
    status: r.status, due: norm_(r.due), cycle: num_(r.cycle), result: r.result, closedAt: norm_(r.closedAt), mgmt: r.mgmt, level: level, f: {} };
  K.fields.forEach(function (f) { o.f[f[0]] = norm_(r[f[0]]); });
  var d = daysSince_(r.due);
  o.overdue = r.status === OPEN && d !== null && d > 0;
  return o;
}

// ---------- الخطط والحالات ----------
function casesHome(code) {
  var u = need_(code), kinds = [];
  KIND_ORDER.forEach(function (k) {
    if (!canViewKind_(u, k)) return;
    var K = KINDS[k], rs = rows_(T['case_' + k]).filter(function (r) { return K.coachOwn && coachOnly_(u) ? ownClass_(u, r.cls) : scopeOk_(u, r); });
    kinds.push({ kind: k, title: K.title, icon: K.icon, canEdit: canEditKind_(u, k), open: rs.filter(function (r) { return r.status === OPEN; }).length,
                 total: rs.length, closed: rs.filter(function (r) { return r.status !== OPEN && r.status !== ESCALATED; }).length,   // v5.23: اللي اتقفل بيفضل ظاهر
                 overdue: rs.filter(function (r) { return r.status === OPEN && (daysSince_(r.due) || 0) > 0; }).length,
                 escalated: rs.filter(function (r) { return r.status === ESCALATED && !r.mgmt; }).length });
  });
  return { kinds: kinds, canReport: has_(u, [R_.academic, R_.gm, R_.bm, R_.quality, R_.admin]) };
}
function caseMeta(code, kind) {
  var u = need_(code);
  if (!KINDS[kind] || !canViewKind_(u, kind)) throw new Error('القسم ده مش ضمن صلاحياتك');
  var K = KINDS[kind], subjects = [];
  if (K.subject === 'student') {
    var live = liveTerms_(), seen = {};
    rows_(T.enroll).forEach(function (e) {
      if (!live[e.term] || seen[e.student] || (e.status !== ENROLLED && e.status !== PENDING)) return;
      var c = classByName_(e.cls); if (!c || !(K.coachOwn && coachOnly_(u) ? isClassCoach_(u, c) : inScope_(u, c))) return;
      seen[e.student] = true; subjects.push({ code: e.student, name: e.studentName, cls: e.cls });
    });
  } else if (K.subject === 'coach') {
    rows_(T.users).forEach(function (x) {
      if (x.active === 'لا' || list_(x.roles).indexOf(R_.coach) === -1) return;
      var cs = coachClasses_(x.code).filter(function (c) { return inScope_(u, c); });
      var br = list_(x.branch);
      if (cs.length || isAdmin_(u) || (!u.branch.length || !br.length || br.some(function (b) { return u.branch.indexOf(b) !== -1; })))
        subjects.push({ code: x.code, name: x.name, cls: cs.map(function (c) { return c.name; }).join('، ') });
    });
  }
  var owners = rows_(T.users).filter(function (x) { return x.active !== 'لا'; }).map(function (x) { return x.name; });
  return { kind: kind, title: K.title, icon: K.icon, subject: K.subject, plan: !!K.plan, cycles: K.cycles || 0, fields: K.fields, options: optionsPack_(kind === 'weak' ? WEAK_OPTIONS : null),
           action: K.action, fuResults: K.fuResults, fuNext: K.fuNext || [], planResults: PLAN_RESULTS, subjects: subjects, owners: owners,
           canEdit: canEditKind_(u, kind), due: K.due };
}
function caseList(code, kind, filter) {
  var u = need_(code);
  if (!KINDS[kind]) throw new Error('نوع غير معروف');
  var out = [];
  rows_(T['case_' + kind]).forEach(function (r) {
    var lv = caseVisible_(u, kind, r); if (!lv) return;
    if (filter === 'open' && r.status !== OPEN && !(r.status === ESCALATED && !r.mgmt)) return;
    if (filter === 'closed' && (r.status === OPEN || r.status === ESCALATED)) return;
    out.push(caseView_(kind, r, lv));
  });
  out.sort(function (a, b) { return (b.overdue - a.overdue) || (a.due < b.due ? -1 : 1); });
  return { kind: kind, items: out.reverse().reverse() };
}
function caseGet(code, kind, id) {
  var u = need_(code), r = find_(T['case_' + kind], function (x) { return x.id === norm_(id); });
  if (!r) throw new Error('مش موجودة');
  var lv = caseVisible_(u, kind, r); if (!lv) throw new Error('مش ضمن صلاحياتك');
  var o = caseView_(kind, r, lv);
  o.followups = rows_(T.followups).filter(function (f) { return f.kind === kind && f.caseId === r.id; }).map(function (f) {
    return { time: norm_(f.time), byName: f.byName, action: f.action, note: f.note, result: f.result, next: f.next, nextDue: norm_(f.nextDue) };
  });
  o.history = rows_(T['case_' + kind]).filter(function (x) { return x.subject && x.subject === r.subject && x.id !== r.id; })
    .map(function (x) { return { id: x.id, status: x.status, result: x.result, cycle: num_(x.cycle), time: norm_(x.time) }; });
  var K = KINDS[kind], opts = optionsPack_(kind === 'weak' ? WEAK_OPTIONS : null);
  o.meta = { title: K.title, icon: K.icon, plan: !!K.plan, cycles: K.cycles || 0, fields: K.fields, actions: opts[K.action] || [], options: opts,
             fuResults: K.fuResults, fuNext: K.fuNext || [], planResults: PLAN_RESULTS, due: K.due, subject: K.subject };
  o.canEdit = lv === 'full' && canEditKind_(u, kind);
  o.canMgmt = r.status === ESCALATED && has_(u, [R_.gm, R_.bm, R_.admin]);
  o.canFollow = o.canEdit || (lv === 'read' && KINDS[kind].coachRead && r.status === OPEN);   // المربي يسجّل اللي نفّذه
  return o;
}
function caseSave(code, kind, data) {
  var u = need_(code), K = KINDS[kind];
  if (!K || !canEditKind_(u, kind)) throw new Error('مش مسموحلك تفتح ' + (K ? K.title : 'ده'));
  data = data || {};
  var f = data.f || {}, t = T['case_' + kind];
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    if (data.id) {
      var old = find_(t, function (x) { return x.id === norm_(data.id); });
      if (!old) throw new Error('مش موجودة');
      if (caseVisible_(u, kind, old) !== 'full') throw new Error('مش ضمن صلاحياتك');
      K.fields.forEach(function (fd) {
        var v = norm_(f[fd[0]]).slice(0, 1000);
        if (v !== norm_(old[fd[0]])) { audit_(u.name, K.tab, old.id, fd[1], norm_(old[fd[0]]), v); old[fd[0]] = v; }
      });
      update_(t, old);
      return { id: old.id };
    }
    var rec = { id: nextId_(kind), time: new Date(), by: u.code, byName: u.name, status: OPEN, due: addDays_(new Date(), num_(data.dueDays) || K.due), cycle: '' };
    if (K.subject === 'student') {
      var pl = studentPlace_(norm_(data.subject));
      if (!pl) throw new Error('اختار طالب مسجل في ترم حالي');
      if (K.coachOwn && coachOnly_(u) ? !isClassCoach_(u, pl.c) : (!inScope_(u, pl.c) && !isAdmin_(u))) throw new Error('الطالب ده مش ضمن صلاحياتك');
      rec.subject = norm_(data.subject); rec.subjectName = pl.name; rec.cls = pl.cls; rec.branch = pl.branch; rec.section = pl.section; rec.term = pl.term.code;
    } else if (K.subject === 'coach') {
      var cu = find_(T.users, function (x) { return x.code === norm_(data.subject); });
      if (!cu) throw new Error('اختار المربي');
      var cs = coachClasses_(cu.code);
      rec.subject = cu.code; rec.subjectName = cu.name; rec.cls = cs.map(function (c) { return c.name; }).join('، ');
      rec.branch = cs.length ? cs[0].branch : list_(cu.branch)[0] || ''; rec.section = cs.length ? classSection_(cs[0]) : list_(cu.section)[0] || '';
      if (K.cycles) {
        var prev = rows_(t).filter(function (x) { return x.subject === cu.code && x.status === OPEN; });
        if (prev.length) throw new Error(cu.name + ' عنده خطة مفتوحة (' + prev[0].id + ') — كمّل عليها أو اقفلها الأول');
        rec.cycle = num_(data.cycle) || 1;
      }
    } else {
      rec.branch = u.branch[0] || ''; rec.section = u.section[0] || '';
    }
    K.fields.forEach(function (fd) { rec[fd[0]] = norm_(f[fd[0]]).slice(0, 1000); });
    var need = K.fields[0];
    if (!rec[need[0]]) throw new Error('اكتب «' + need[1] + '»');
    append_(t, [rec]);
    return { id: rec.id };
  } finally { lock.releaseLock(); }
}
function caseFollow(code, kind, id, data) {
  var u = need_(code), K = KINDS[kind], t = T['case_' + kind];
  data = data || {};
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var r = find_(t, function (x) { return x.id === norm_(id); });
    if (!r) throw new Error('مش موجودة');
    var g = caseGet(code, kind, id);
    if (!g.canFollow) throw new Error('مش مسموحلك تسجّل متابعة هنا');
    if (r.status !== OPEN) throw new Error('الخطة دي مقفولة');
    var note = norm_(data.note).slice(0, 1000), action = norm_(data.action), result = norm_(data.result), next = norm_(data.next);
    if (!note && !action) throw new Error('اكتب اللي اتعمل');
    var nd = parseDate_(data.nextDue) || addDays_(new Date(), K.due);
    append_(T.followups, [{ time: new Date(), by: u.code, byName: u.name, kind: kind, caseId: r.id, action: action, note: note, result: result, next: next, nextDue: nd }]);
    CACHE_ = {};
    r = find_(t, function (x) { return x.id === norm_(id); });
    r.due = nd;
    if (kind === 'behavior' && next === 'إغلاق') { r.status = CLOSED; r.result = result; r.closedAt = new Date(); }
    update_(t, r);
    return { status: 'ok', closed: r.status === CLOSED };
  } finally { lock.releaseLock(); }
}
function caseClose(code, kind, id, result, note) {
  var u = need_(code), K = KINDS[kind], t = T['case_' + kind];
  if (!canEditKind_(u, kind)) throw new Error('القفل للمسؤول بس');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var r = find_(t, function (x) { return x.id === norm_(id); });
    if (!r || caseVisible_(u, kind, r) !== 'full') throw new Error('مش ضمن صلاحياتك');
    if (r.status !== OPEN) throw new Error('مقفولة قبل كده');
    result = norm_(result);
    if (K.plan && PLAN_RESULTS.indexOf(result) === -1) throw new Error('اختار النتيجة');
    if (!K.plan && !result) throw new Error('اكتب النتيجة');
    r.result = result; r.closedAt = new Date(); r.status = CLOSED;
    var out = { status: 'ok' };
    if (K.cycles && result !== PLAN_RESULTS[0]) {
      var cyc = num_(r.cycle) || 1;
      if (cyc >= K.cycles) { r.status = ESCALATED; out.escalated = true; }
      else out.nextCycle = cyc + 1;
    }
    update_(t, r);
    if (note) append_(T.followups, [{ time: new Date(), by: u.code, byName: u.name, kind: kind, caseId: r.id, note: norm_(note).slice(0, 1000), result: result }]);
    return out;
  } finally { lock.releaseLock(); }
}
function caseMgmt(code, kind, id, response) {
  var u = need_(code), t = T['case_' + kind];
  if (!has_(u, [R_.gm, R_.bm, R_.admin])) throw new Error('رد الإدارة للمدير بس');
  CACHE_ = {};
  var r = find_(t, function (x) { return x.id === norm_(id); });
  if (!r || r.status !== ESCALATED) throw new Error('مش مرفوعة للإدارة');
  if (!norm_(response)) throw new Error('اكتب الرد');
  r.mgmt = norm_(response).slice(0, 1000) + ' — ' + u.name; update_(t, r);
  return { status: 'ok' };
}
// المطلوب من المربي: الخطط المفتوحة على طلابه + خطة تطويره
function myTodo(code) {
  var u = need_(code), out = [];
  ['quran', 'childPlan', 'coachDev'].forEach(function (k) {
    rows_(T['case_' + k]).forEach(function (r) {
      if (r.status !== OPEN && r.status !== ESCALATED) return;
      var lv = caseVisible_(u, k, r);
      if (lv === 'read' || (lv === 'full' && r.subject === u.code)) out.push(caseView_(k, r, 'read'));
    });
  });
  return out;
}

// ---------- قسم القرآن ----------
function isQuranRole_(u) { return isAdmin_(u) || has_(u, [R_.quranHead, R_.quranCoord, R_.academic]); }
function quranAvgs_(evs) {
  var o = {};
  ['hifz', 'tajweed', 'maani'].forEach(function (k) {
    var xs = evs.map(function (r) { return num_(r[k]); }).filter(function (x) { return x !== null; });
    o[k] = xs.length ? Math.round(avg_(xs.slice(-3)) * 10) / 10 : null;
    o[k + 'All'] = xs.length ? Math.round(avg_(xs) * 10) / 10 : null;
    o[k + 'N'] = xs.length;
  });
  return o;
}
function lastExamQuran_(studentCode) {
  var e = rows_(T.exams).filter(function (r) { return r.student === studentCode && r.att === 'حاضر'; }).pop();
  if (!e) return null;
  var p = examParts_(e);
  return { exam: e.exam, quran: p.quran == null ? null : Math.round(p.quran * 10) / 10 };
}
function supportSuggest_(term, clsName, studentCode) {
  var evs = by_(T.evals, 'term', 'student', term.code, studentCode).filter(function (r) { return num_(r.hifz) !== null; });
  var a = quranAvgs_(evs), min = config_('minRatings');
  return { avgHifz: a.hifz, n: a.hifzN, lastExam: lastExamQuran_(studentCode),
           suggest: a.hifzN >= min && a.hifz !== null && a.hifz < config_('supportThreshold') };
}
function latestSupport_() {
  var m = {};
  rows_(T.support).forEach(function (r) { m[r.term + '|' + r.student] = r; });
  return m;
}
function quranHome(code) {
  var u = need_(code);
  if (!isQuranRole_(u)) throw new Error('الصفحة دي لقسم القرآن');
  var live = liveTerms_(), sup = latestSupport_(), plans = {};
  rows_(T.case_quran).forEach(function (r) { if (r.status === OPEN) plans[r.subject] = r.id; });
  var list = [], classes = [];
  rows_(T.classes).forEach(function (c) {
    var term = currentTerm_(c.program);
    if (!term || !inScope_(u, c) || !clsShown_(c)) return;
    var studs = classRoster_(term, c.name, term.sessions), cnt = 0;
    studs.forEach(function (st) {
      var s = sup[term.code + '|' + st.code], sg = supportSuggest_(term, c.name, st.code);
      var yes = s && s.decision === 'نعم';
      if (yes) cnt++;
      if (yes || sg.suggest) list.push({ code: st.code, name: st.name, cls: c.name, quran: st.quran, decision: s ? s.decision : '', decidedBy: s ? s.byName : '',
        decidedAt: s ? norm_(s.time) : '', avgHifz: sg.avgHifz, n: sg.n, lastExam: sg.lastExam, plan: plans[st.code] || '',
        waiting: yes && !plans[st.code] ? daysSince_(s.time) : null });
    });
    classes.push({ name: c.name, level: c.level, program: programOf_(c.program).name, students: studs.length, support: cnt,
                   supportWeeks: term.supportWeeks });
  });
  list.sort(function (a, b) { return (b.decision === 'نعم') - (a.decision === 'نعم') || (a.plan ? 1 : 0) - (b.plan ? 1 : 0); });
  return { list: list, classes: classes, canPlan: canEditKind_(u, 'quran'), threshold: config_('supportThreshold') };
}
function quranClass(code, clsName) {
  var u = need_(code);
  if (!isQuranRole_(u)) throw new Error('الصفحة دي لقسم القرآن');
  var c = classByName_(clsName);
  if (!c || !inScope_(u, c)) throw new Error('المجموعة دي مش ضمن صلاحياتك');
  var term = currentTerm_(c.program);
  if (!term) throw new Error(noTermMsg_(c.program));
  var sup = latestSupport_(), evs = by_(T.evals, 'term', 'cls', term.code, c.name).slice();
  var sessions = {};
  evs.forEach(function (r) { sessions[Number(r.session)] = true; });
  var ns = Object.keys(sessions).map(Number).sort(function (a, b) { return a - b; }).slice(-6);
  var students = classRoster_(term, c.name, term.sessions).map(function (st) {
    var mine = evs.filter(function (r) { return r.student === st.code; });
    var per = {};
    mine.forEach(function (r) { per[Number(r.session)] = { att: r.att, hifz: r.hifz, tajweed: r.tajweed, maani: r.maani }; });
    var s = sup[term.code + '|' + st.code], b = studentBand_(st.code, c, term);
    return { code: st.code, name: st.name, quran: st.quran, band: b.band, avg: quranAvgs_(mine), per: per, decision: s ? s.decision : '', lastExam: lastExamQuran_(st.code) };
  });
  return { cls: c.name, level: c.level, term: term.name, sessions: ns, students: students, names: criteriaFor_('B').filter(function (x) { return x.group === 'قرآن'; }).map(function (x) { return [x.key, x.name]; }) };
}

// ---------- الأثر (الليدربورد) ----------
// الأثر = التغيير في الطفل: نمو درجاته، الفرق بين الميد والفاينال، نتايج الخطط، استمراره وحضوره.
// المواعيد مش داخلة هنا — مكانها لوحة الجودة.
function clamp_(x) { return Math.max(0, Math.min(100, x)); }
function studentImpact_(term, clsName, studentCode) {
  var evs = by_(T.evals, 'term', 'student', term.code, studentCode).filter(function (r) { return r.cls === clsName; });
  var min = config_('minRatings'), out = {};
  // 1) نمو درجات الحلقات: متوسط آخر 3 ناقص أول 3 في كل معيار
  var gs = [];
  CRITERIA_KEYS.forEach(function (k) {
    var xs = evs.map(function (r) { return num_(r[k]); }).filter(function (x) { return x !== null; });
    if (xs.length < min * 2) return;
    var a = avg_(xs.slice(0, min)), b = avg_(xs.slice(-min)), g = b - a;
    if (a >= 4.5 && b >= 4.5) g = Math.max(g, 0.5);          // حافظ على مستوى عالي = أثر برضه
    gs.push(g);
  });
  if (gs.length) { out.growth = avg_(gs); out.growthPct = clamp_(50 + out.growth * 25); }
  // 2) الميد ← الفاينال
  var ex = {};
  rows_(T.exams).forEach(function (r) { if (r.term === term.code && r.student === studentCode && r.att === 'حاضر' && num_(r.total) !== null) ex[r.exam] = num_(r.total); });
  if (ex['ميد'] != null && ex['فاينال'] != null) { out.exam = ex['فاينال'] - ex['ميد']; out.examPct = clamp_(50 + out.exam * 2.5); }
  // 3) الحضور والاستمرار
  var rated = evs.filter(function (r) { return RATED.indexOf(r.att) !== -1; }).length;
  var en = find_(T.enroll, function (e) { return e.term === term.code && e.cls === clsName && e.student === studentCode; });
  if (evs.length) out.attendance = rated / evs.length * 100;
  out.stayed = !(en && en.status === WITHDRAWN);
  return out;
}
function coachImpact_(term, coachCode) {
  var cls = coachClasses_(coachCode).filter(function (c) { return c.program === term.program && c.coach === coachCode; });
  if (!cls.length) return null;
  var parts = { growth: [], exam: [], plans: [], retention: [] }, kids = 0;
  cls.forEach(function (c) {
    by_(T.enroll, 'term', 'cls', term.code, c.name).filter(function (e) { return (e.status === ENROLLED || e.status === WITHDRAWN); }).forEach(function (e) {
      kids++;
      var im = studentImpact_(term, c.name, e.student);
      if (im.growthPct != null) parts.growth.push(im.growthPct);
      if (im.examPct != null) parts.exam.push(im.examPct);
      if (im.attendance != null || !im.stayed) parts.retention.push(im.stayed ? (im.attendance == null ? 100 : im.attendance) : 0);
    });
    ['quran', 'childPlan', 'behavior'].forEach(function (k) {
      rows_(T['case_' + k]).forEach(function (r) {
        if (r.cls !== c.name || r.status === OPEN || asDate_(r.time) < (term.start || 0)) return;
        var good = r.result === PLAN_RESULTS[0] || r.result === 'تحسن ملحوظ' ? 100 : (r.result === PLAN_RESULTS[1] || r.result === 'تحسن جزئي' ? 50 : 0);
        parts.plans.push(good);
      });
    });
  });
  var W = { growth: cfg_('impGrowth'), exam: cfg_('impExam'), plans: cfg_('impPlans'), retention: cfg_('impRetention') };
  var sum = 0, w = 0, view = {};
  Object.keys(parts).forEach(function (k) {
    if (!parts[k].length) { view[k] = null; return; }
    var v = avg_(parts[k]); view[k] = Math.round(v); sum += v * W[k]; w += W[k];
  });
  // من غير نمو أو اختبارات مفيش أثر نحكم بيه لسه
  if (!w || (view.growth == null && view.exam == null)) return { kids: kids, pct: null, parts: view };
  return { kids: kids, pct: Math.round(sum / w * 10) / 10, parts: view };
}
function leaderboard(code) {
  var u = need_(code), users = usersByCode_(), live = liveTerms_(), boards = [], overall = {};
  var full0 = has_(u, FOLLOW_ROLES) || isAdmin_(u);
  Object.keys(live).forEach(function (tc) {
    var term = live[tc], rowsOut = [], seen = {}, pending = [];
    rows_(T.classes).forEach(function (c) {
      if (c.program !== term.program || !c.coach || seen[c.coach] || !users[c.coach]) return;
      seen[c.coach] = true;
      var im = coachImpact_(term, c.coach);
      if (!im) return;
      if (im.pct === null) { pending.push({ code: c.coach, name: users[c.coach].name, kids: im.kids }); return; }
      rowsOut.push({ code: c.coach, name: users[c.coach].name, pct: im.pct, kids: im.kids, parts: im.parts });
      var o = overall[c.coach] = overall[c.coach] || { code: c.coach, name: users[c.coach].name, s: 0, n: 0 };
      o.s += im.pct * im.kids; o.n += im.kids;
    });
    if (rowsOut.length || pending.length) boards.push({ program: programOf_(term.program).name, term: term.name, rows: rank_(rowsOut),
      pending: full0 ? pending : pending.filter(function (p) { return p.code === u.code; }) });
  });
  var ov = Object.keys(overall).map(function (k) { var o = overall[k]; return { code: o.code, name: o.name, pct: Math.round(o.s / o.n * 10) / 10 }; });
  var full = has_(u, FOLLOW_ROLES) || isAdmin_(u), top = cfg_('lbTop');
  function cut(rs) { if (full) return rs; var me = rs.filter(function (r) { return r.code === u.code; })[0];
    var t = rs.slice(0, top); if (me && t.indexOf(me) === -1) t.push(me); return t.map(function (r) { var o = Object.assign({}, r); if (r.code !== u.code) { delete o.parts; o.code = ''; } return o; }); }   // v7.1: من غير كود (ممكن يكون كود الدخول)
  boards.forEach(function (b) { b.total = b.rows.length; b.rows = cut(b.rows); });
  ov = rank_(ov);
  return { boards: boards, overall: cut(ov), overallTotal: ov.length, me: u.code, full: full,
           weights: { growth: cfg_('impGrowth'), exam: cfg_('impExam'), plans: cfg_('impPlans'), retention: cfg_('impRetention') } };
}
function rank_(rs) {
  rs.sort(function (a, b) { return b.pct - a.pct; });
  rs.forEach(function (r, i) { r.rank = i && rs[i - 1].pct === r.pct ? rs[i - 1].rank : i + 1; });
  return rs;
}

// ---------- لوحة الجودة ----------
function canQuality_(u) { return isAdmin_(u) || has_(u, [R_.quality, R_.gm, R_.bm, R_.academic]); }
function qualityBoard(code) {
  var u = need_(code);
  if (!canQuality_(u)) throw new Error('اللوحة دي للجودة والإدارة');
  var items = [], users = usersByCode_(), OD = cfg_('overdueDays');
  function push(role, ref, title, detail, days, rec) {
    if (rec && !scopeOk_(u, rec)) return;
    items.push({ role: role, ref: ref, title: title, detail: detail, days: days });
  }
  var visits = {}, evalCoaches = {};
  rows_(T.visits).forEach(function (v) { var d = asDate_(v.time); if (!visits[v.cls] || d > visits[v.cls]) visits[v.cls] = d; });
  rows_(T.classes).forEach(function (c) {
    var term = currentTerm_(c.program);
    if (!term || !inScope_(u, c) || !clsShown_(c)) return;
    var coach = users[c.coach] ? users[c.coach].name : c.coach;
    var nowW = weekNow_(term);
    var miss = sessionList_(term, c.name).filter(function (s) { return s.status === 'open' && s.week < nowW; });
    if (miss.length) push('المربي', 'eval|' + c.name, coach + ' (' + c.name + '): ' + (miss.length === 1 ? 'حلقة ما اتسجلتش' : miss.length + ' حلقات ما اتسجلتش'),
                          'الحلقات: ' + miss.map(function (s) { return s.n; }).join('، '), (nowW - miss[0].week) * 7);
    classLogRows_(term, c.name).forEach(function (lg) {
      var age = daysSince_(lg.time);
      if (taskUnreviewed_(lg) && age > config_('tasksDays'))   // v5.33: المنسق ما راجعش المهام (النيوزليتر، لينكات المراجعة) في ميعادها
        push('المنسق', 'tasks|' + c.name + '|' + lg.session, c.name + ': راجع مهام حلقة ' + lg.session + ' (' + coach + ')',
             taskWait_(lg).map(function (t) { return t[1]; }).join('، ') + ' — من صفحة المجموعة ← ✅ مهام الحلقات', age);
    });
    var lv = visits[c.name], lim = config_('visitWeeks') * 7, since = sinceIn_(lv, term.start);
    if (since !== null && since > lim) push('المنسق', 'visit|' + c.name, c.name + ': ما اتزارتش من ' + since + ' يوم', lv ? 'آخر زيارة ' + norm_(lv) : 'مفيش زيارات من بداية الترم', since - lim);
    [c.coach, c.assistant].forEach(function (x) { if (x && (!evalCoaches[x] || term.start < evalCoaches[x])) evalCoaches[x] = term.start; });
  });
  // v5.45: تقييم المنسق لكل مربي (الأساسي والمساعد) — 25% من KPIs المربين، فلازم يتعمل بانتظام
  var lastEval = {}; rows_(T.coachEval).forEach(function (r) { var d = asDate_(r.time); if (d && (!lastEval[r.coach] || d > lastEval[r.coach])) lastEval[r.coach] = d; });
  Object.keys(evalCoaches).forEach(function (x) {
    var le = lastEval[x], lim2 = config_('coachEvalWeeks') * 7, since2 = sinceIn_(le, evalCoaches[x]), nm = users[x] ? users[x].name : x;
    if (since2 !== null && since2 > lim2) push('المنسق', 'ceval|' + x, nm + ': ما اتعملهوش تقييم منسق من ' + since2 + ' يوم',
      (le ? 'آخر تقييم ' + norm_(le).slice(0, 10) : 'مفيش تقييم من بداية الترم') + ' — من «👥 المربين» ← ملف المربي ← 📝 تقييم جديد للمنسق', since2 - lim2);
  });
  // الخطط والحالات
  var roleOf = { quran: 'قسم القرآن', coachDev: 'الهيد', childPlan: 'الهيد', behavior: 'السلوك والشكاوى', complaint: 'السلوك والشكاوى', training: 'الهيد' };
  KIND_ORDER.forEach(function (k) {
    rows_(T['case_' + k]).forEach(function (r) {
      var d = daysSince_(r.due);
      if (r.status === OPEN && d !== null && d > OD) push(roleOf[k], 'case|' + k + '|' + r.id, KINDS[k].title + ' ' + r.id + (r.subjectName ? ' — ' + r.subjectName : '') + ': المتابعة فات ميعادها',
                                                     'الميعاد كان ' + norm_(r.due) + (r.f && r.f.owner ? '' : ''), d, r);
      if (r.status === ESCALATED && !r.mgmt) push('الإدارة', 'esc|' + k + '|' + r.id, KINDS[k].title + ' ' + r.id + ' — ' + r.subjectName + ': مرفوعة للإدارة بعد 3 دورات', 'مستنية رد الإدارة', daysSince_(r.closedAt), r);
    });
  });
  var sup = latestSupport_(), plans = {}, liveQ = liveTerms_();
  rows_(T.case_quran).forEach(function (r) { plans[r.subject] = true; });
  Object.keys(sup).forEach(function (k) {
    var s = sup[k], d = daysSince_(s.time);
    if (s.decision === 'نعم' && liveQ[s.term] && !plans[s.student] && d > cfg_('supportNoPlanDays')) {   // v7.6: اللي في ترم اتقفل ما بيفضلش متأخر
      var c = classByName_(s.cls);
      push('قسم القرآن', 'support|' + s.student, s.studentName + ': «يحتاج دعم في الحفظ» من غير خطة', s.cls + ' — قرار ' + s.byName + ' يوم ' + norm_(s.time), d, c ? { branch: c.branch, section: classSection_(c), cls: c.name } : null);
    }
  });
  var notes = {};
  rows_(T.qnotes).forEach(function (n) { (notes[n.ref] = notes[n.ref] || []).push({ byName: n.byName, note: n.note, time: norm_(n.time) }); });
  items.forEach(function (it) { it.notes = notes[it.ref] || []; });
  items.sort(function (a, b) { return (b.days || 0) - (a.days || 0); });
  return { items: items, canNote: has_(u, [R_.quality, R_.admin, R_.gm, R_.bm]) };
}
function qualityNote(code, ref, title, note) {
  var u = need_(code);
  if (!has_(u, [R_.quality, R_.admin, R_.gm, R_.bm])) throw new Error('الملاحظات للجودة والإدارة');
  if (!norm_(note)) throw new Error('اكتب الملاحظة');
  append_(T.qnotes, [{ time: new Date(), by: u.code, byName: u.name, ref: norm_(ref), title: norm_(title).slice(0, 300), note: norm_(note).slice(0, 1000) }]);
  return { status: 'ok' };
}

// ---------- التقرير الشهري ----------
function monthKey_(v) { return v instanceof Date ? monthOf_(v) : norm_(v).replace(/^'/, ''); }
function monthOf_(d) { d = asDate_(d); return d ? d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) : ''; }
function monthlyReport(code, month) {
  var u = need_(code);
  if (!has_(u, [R_.academic, R_.gm, R_.bm, R_.quality, R_.admin])) throw new Error('التقرير للهيد والإدارة');
  month = /^\d{4}-\d{2}$/.test(norm_(month)) ? norm_(month) : monthOf_(new Date());
  var inM = function (d) { return monthOf_(d) === month; };
  var clsOk = {};
  rows_(T.classes).forEach(function (c) { if (inScope_(u, c)) clsOk[c.name] = true; });
  var logs = rows_(T.classLog).filter(function (r) { return clsOk[r.cls] && inM(r.date); });
  var evs = rows_(T.evals).filter(function (r) { return clsOk[r.cls] && inM(r.date); });
  var present = evs.filter(function (r) { return RATED.indexOf(r.att) !== -1; }).length;
  var crit = {};
  CRITERIA_KEYS.forEach(function (k) { var xs = evs.map(function (r) { return num_(r[k]); }).filter(function (x) { return x !== null; }); crit[k] = xs.length ? Math.round(avg_(xs) * 10) / 10 : null; });
  var kinds = KIND_ORDER.filter(function (k) { return k !== "weak" || Number(cfg_("weakReport")); }).map(function (k) {
    var rs = rows_(T['case_' + k]).filter(function (r) { return scopeOk_(u, r); });
    return { kind: k, title: KINDS[k].title, opened: rs.filter(function (r) { return inM(r.time); }).length,
             closed: rs.filter(function (r) { return inM(r.closedAt); }).length, open: rs.filter(function (r) { return r.status === OPEN; }).length,
             achieved: rs.filter(function (r) { return inM(r.closedAt) && (r.result === PLAN_RESULTS[0] || r.result === 'اتحلت'); }).length,
             followups: rows_(T.followups).filter(function (f) { return f.kind === k && inM(f.time); }).length };
  });
  var scope = [u.branch.join('،') || 'كل الفروع', u.section.join('،') || 'كل الأقسام'].join(' / ');
  var saved = find_(T.monthly, function (r) { return monthKey_(r.month) === month && r.scope === scope; }) || {};
  return {
    month: month, scope: scope, scopeName: (function (nm) { return [u.branch.map(nm).join('، ') || 'كل الفروع', u.section.map(nm).join('، ') || 'كل الأقسام'].join(' / '); })(function (x) { return placeNames_()[x] || x; }),
    sessions: { total: logs.length, onTime: logs.filter(function (r) { return r.timing === 'في ميعاده'; }).length,
                late: logs.filter(function (r) { return r.timing !== 'في ميعاده'; }).length, substitute: logs.filter(function (r) { return r.mode === 'بديل'; }).length },
    attendance: evs.length ? Math.round(present / evs.length * 100) : null, evals: evs.length, criteria: crit,
    criteriaNames: (function () { var seen = {}; return rows_(T.sections).reduce(function (a, s) { return a.concat(criteriaFor_('D', s.code, true), typedCrit_('D', s.code, true)); }, []).concat(criteriaFor_('B')).filter(function (c) { if (seen[c.key] || crit[c.key] === null || crit[c.key] === undefined) return false; seen[c.key] = true; return true; }).map(function (c) { return [c.key, c.name, c.max]; }); })(),   // v7.4
    visits: rows_(T.visits).filter(function (v) { return clsOk[v.cls] && inM(v.time); }).length,
    behaviorNotes: evs.filter(function (r) { return r.behavior; }).length,
    exams: rows_(T.exams).filter(function (r) { return clsOk[r.cls] && inM(r.time); }).length,
    support: rows_(T.support).filter(function (r) { return clsOk[r.cls] && inM(r.time) && r.decision === 'نعم'; }).length,
    kinds: kinds,
    text: { achievements: saved.achievements || '', challenges: saved.challenges || '', recommendations: saved.recommendations || '', by: saved.byName || '', time: norm_(saved.time) },
    canEdit: has_(u, [R_.academic, R_.admin, R_.gm, R_.bm])
  };
}
function saveMonthly(code, month, text) {
  var u = need_(code);
  if (!has_(u, [R_.academic, R_.admin, R_.gm, R_.bm])) throw new Error('التعديل للهيد والإدارة');
  if (!/^\d{4}-\d{2}$/.test(norm_(month))) throw new Error('الشهر غلط');
  var scope = [u.branch.join('،') || 'كل الفروع', u.section.join('،') || 'كل الأقسام'].join(' / ');
  text = text || {};
  var row = { month: norm_(month), scope: scope, time: new Date(), byName: u.name, achievements: norm_(text.achievements).slice(0, 3000),
              challenges: norm_(text.challenges).slice(0, 3000), recommendations: norm_(text.recommendations).slice(0, 3000) };
  var old = find_(T.monthly, function (r) { return monthKey_(r.month) === norm_(month) && r.scope === scope; });
  if (old) { row._r = old._r; update_(T.monthly, row); } else append_(T.monthly, [row]);
  return { status: 'ok' };
}

// ---------- دعم الحفظ من شاشة المربي ----------
function supportForSession_(term, clsName, students) {
  var sup = latestSupport_(), o = {};
  students.forEach(function (st) { var s = supportSuggest_(term, clsName, st.code), last = sup[term.code + '|' + st.code]; s.last = last ? last.decision : ''; o[st.code] = s; });
  return o;
}
function supportRows_(u, term, c, n, week, items, byCode) {
  var out = [];
  items.forEach(function (it) {
    var sc = norm_(it.code), info = byCode[sc];
    if (!info) return;
    var v = norm_(it.support);
    if (v !== 'نعم' && v !== 'لأ') throw new Error('حدد «يحتاج دعم في الحفظ؟» للطالب ' + info.name);
    var sg = supportSuggest_(term, c.name, sc);
    out.push({ time: new Date(), by: u.code, byName: u.name, term: term.code, cls: c.name, session: n, week: week, student: sc, studentName: info.name, decision: v, avgHifz: sg.avgHifz == null ? '' : sg.avgHifz });
  });
  return out;
}

// ---------- البرامج والترمات من شاشة الأدمن ----------
// v7.7: كل ترم أو برنامج (رمضان، شتوي، صيفي) لازم يتحددله: كام أسبوع، كام حلقة في الأسبوع، ومدة الحلقة بالساعات. الأرقام مكانها الترم بس.
function planCheck_(d) {
  var w = num_(d.weeks), n = num_(d.days), h = num_(d.hours);
  if (!(w >= 1 && w <= 52 && w % 1 === 0)) throw new Error('اكتب عدد الأسابيع (من 1 لـ 52)');
  if (!(n >= 1 && n <= 7 && n % 1 === 0)) throw new Error('اكتب كام حلقة في الأسبوع (من 1 لـ 7)');
  if (!(h > 0 && h <= 12)) throw new Error('اكتب مدة الحلقة بالساعات (زي 2 أو 3.5)');
  return { weeks: w, days: n, hours: h };
}
function planMiss_(t, start) { return [['weeks', 'عدد الأسابيع'], ['days', 'حلقات الأسبوع'], ['hours', 'مدة الحلقة']].filter(function (k) { return !(num_(t[k[0]]) > 0); }).map(function (k) { return k[1]; }).concat(start ? [] : ['تاريخ البداية']); }
function adminTerms(code) {
  needAdmin_(code);
  var kids = {}, last = {}, now = today_();
  rows_(T.enroll).forEach(function (e) { if (e.status === ENROLLED || e.status === PENDING) (kids[e.term] = kids[e.term] || {})[e.student] = true; });
  rows_(T.classLog).forEach(function (r) { last[r.term] = Math.max(last[r.term] || 0, Number(r.session) || 0); });
  return { terms: rows_(T.terms).map(function (t) { var i = termInfo_(t), p = planOut_(i), off = i.status === 'مقفول';
             return { code: i.code, program: i.program, name: i.name, start: i.startStr, weeks: i.weeks, days: i.days, mid: i.mid || '', final: i.final || '',
                      supportWeeks: norm_(t.supportWeeks), familyWeeks: norm_(t.familyWeeks), status: i.status, startWeek: num_(t.startWeek) || '', hours: i.hours === null ? '' : i.hours,
                      parts: i.parts, end: p.end, from: p.from, to: p.to, over: !off && i.status === 'حالي' && !!p.end && parseDate_(p.end) < now, kids: Object.keys(kids[i.code] || {}).length, logged: last[i.code] || 0,
                      miss: off ? [] : planMiss_(t, i.start), odd: off ? [] : Object.keys(classesIn_(i)).filter(function (n) { var c = classByName_(n), k = c ? classDays_(c).length : 0; return k && k !== i.days; }) }; }),   // odd = مجموعات أيامها مش بعدد حلقات الأسبوع
           programs: rows_(T.programs).map(function (p) { return { code: p.code, name: p.name, section: p.section, sectionName: sectionOf_(p.section).name, small: p.type === SMALL_, parts: p.parts === 'نعم' }; }),
           sections: (function () { var all = rows_(T.sections), on = {}; rows_(T.terms).forEach(function (t) { if (t.status !== 'مقفول') on[programOf_(t.program).section] = true; });
             var l = all.filter(function (s) { return on[s.code]; }); return (l.length ? l : all).map(function (s) { return { code: s.code, name: s.name }; }); })(), stdHours: Number(cfg_('sessionHours')) || '' };
}
// كود الترم بيتعمل لوحده: T27-1، D27-1 … والبرامج الصغيرة S27-1
function newTermCode_(prog, start) {
  var RE = /^([A-Za-z]+)(\d\d)-(\d+)$/, ts = rows_(T.terms).map(function (t) { return { p: t.program, m: norm_(t.code).match(RE) }; }).filter(function (x) { return x.m; }), mine = ts.filter(function (x) { return x.p === prog.code; }).pop();
  var pre = mine ? mine.m[1] : prog.type === SMALL_ ? 'S' : (norm_(prog.section).charAt(0) || 'T').toUpperCase(), yy = String((start || today_()).getFullYear()).slice(-2), n = 0;
  ts.forEach(function (x) { if (x.m[1] === pre && x.m[2] === yy) n = Math.max(n, Number(x.m[3])); });
  return pre + yy + '-' + (n + 1);
}
function adminSaveTerm(code, data) {
  var admin = needAdmin_(code);
  data = data || {};
  var prog = find_(T.programs, function (p) { return p.code === norm_(data.program); }); if (!prog) throw new Error('اختار البرنامج');
  if (!norm_(data.name)) throw new Error('اكتب اسم الترم');
  var status = ['حالي', 'قادم', 'مقفول'].indexOf(norm_(data.status)) !== -1 ? norm_(data.status) : 'قادم';
  var start = parseDate_(data.start); if (!start && (norm_(data.start) || status !== 'قادم')) throw new Error('اكتب تاريخ البداية');   // القادم ممكن يتحدد تاريخه بعدين
  var pl = planCheck_(data), weeks = pl.weeks, tc = norm_(data.code) || (data.isEdit ? '' : newTermCode_(prog, start));
  if (!/^[A-Za-z0-9_-]{2,20}$/.test(tc)) throw new Error('كود الترم حروف إنجليزي وأرقام (زي T27-1)');
  var wk = function (v, l) { var x = num_(v); if (x === null) return ''; if (!(x >= 1 && x <= weeks)) throw new Error(l + ' لازم يكون جوه الترم'); return x; };
  var wl = function (v, l) { var xs = list_(v); xs.forEach(function (x) { wk(x, l); }); return xs.join(', '); };
  var row = { hours: pl.hours, code: tc, program: prog.code, name: norm_(data.name), start: start || '', weeks: weeks, days: pl.days,
              mid: wk(data.mid, 'أسبوع الميد'), final: wk(data.final, 'أسبوع الفاينال'), supportWeeks: wl(data.supportWeeks, 'أسابيع الدعم'),
              status: status, familyWeeks: wl(data.familyWeeks, 'أسابيع نشاط الأسرة'), startWeek: wk(data.startWeek, 'أول أسبوع على السيستم') };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var old = find_(T.terms, function (t) { return t.code === tc; }), top = 0; if (old && !data.isEdit) throw new Error('الكود ده مستخدم لترم تاني'); if (!old && data.isEdit) throw new Error('الترم مش موجود — حدّث الصفحة');
    if (old) {   // v7.7: الحلقات المتسجلة أرقامها محسوبة من عدد حلقات الأسبوع
      rows_(T.classLog).forEach(function (r) { if (r.term === tc) top = Math.max(top, Number(r.session) || 0); });
      if (top && (num_(old.days) || 1) !== pl.days) throw new Error('فيه حلقات متسجلة في الترم ده، فعدد حلقات الأسبوع ما بيتغيّرش');
      if (top > weeks * pl.days) throw new Error('حلقة ' + top + ' متسجلة خلاص، فالترم ما ينفعش يبقى أقل من ' + Math.ceil(top / pl.days) + ' أسبوع');
      if (norm_(old.program) !== prog.code && (top || rows_(T.enroll).some(function (e) { return e.term === tc; }))) throw new Error('الترم ده فيه أطفال أو حلقات، فبرنامجه ما بيتغيّرش');
    }
    if (status === 'حالي') rows_(T.terms).forEach(function (t) {
      if (t.program === row.program && t.code !== tc && t.status === 'حالي') { var ns = termStart_(t);
        if (ns && ns > startOfDay_(start) && ns <= today_()) throw new Error('«' + t.name + '» شغال دلوقتي، ولو فتحت القديم هيتقفل على الكل. القديم بيتعرض بس من «📚 الترمات اللي فاتت»');   // v7.6
        setCell_(T.terms, t._r, 'status', 'مقفول'); audit_(admin.name, 'الترمات', t.code, 'الحالة', 'حالي', 'مقفول'); }
    });
    CACHE_ = {};
    if (old) {
      var o2 = {}; ['weeks', 'days', 'hours', 'status', 'mid', 'final'].forEach(function (k) { if (norm_(old[k]) !== norm_(row[k])) o2[k] = norm_(old[k]) + ' ← ' + norm_(row[k]); }); if (norm_(old.start) !== norm_(row.start)) o2.start = norm_(old.start) + ' ← ' + norm_(row.start);
      row._r = old._r; update_(T.terms, row); audit_(admin.name, 'الترمات', tc, 'تعديل', '', row.name + (Object.keys(o2).length ? ' — ' + Object.keys(o2).map(function (k) { return k + ': ' + o2[k]; }).join('، ') : ''));
    } else { append_(T.terms, [row]); audit_(admin.name, 'الترمات', tc, 'إضافة', '', row.name + ' — ' + weeks + ' أسبوع × ' + pl.days + ' × ' + pl.hours + ' س'); }
  } finally { lock.releaseLock(); }
  return { status: 'ok', code: tc };
}
// برنامج جديد = اسمه وقسمه ونوعه + أول ترم ليه بأرقامه، في خطوة واحدة. ولبرنامج موجود: الاسم والنوع بس (الأرقام في الترم)
function adminSaveProgram(code, d) {
  var admin = needAdmin_(code); d = d || {};
  var name = norm_(d.name).replace(/\s+/g, ' ').slice(0, 80), pc = norm_(d.code), type = norm_(d.type) === SMALL_ ? SMALL_ : MAIN_; if (name.length < 3) throw new Error('اكتب اسم البرنامج');
  var pl = pc ? null : planCheck_(d), start = norm_(d.start) ? parseDate_(d.start) : null; if (norm_(d.start) && !start) throw new Error('تاريخ البداية غلط');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var ps = rows_(T.programs), old = pc ? ps.filter(function (p) { return p.code === pc; })[0] : null, sec = old ? old.section : norm_(d.section); if (pc && !old) throw new Error('البرنامج مش موجود — حدّث الصفحة');
    if (!find_(T.sections, function (s) { return s.code === sec; })) throw new Error('اختار القسم');
    if (ps.some(function (p) { return p !== old && p.section === sec && nameKey_(p.name) === nameKey_(name); })) throw new Error('فيه برنامج بنفس الاسم');
    if (old) {
      var mine = {}; rows_(T.terms).forEach(function (t) { if (t.program === pc) mine[t.code] = true; });
      if (type !== (old.type === SMALL_ ? SMALL_ : MAIN_) && rows_(T.classLog).some(function (r) { return mine[r.term]; })) throw new Error('البرنامج ده عليه حلقات متسجلة، فنوعه ما بيتغيّرش');
      [['name', name], ['type', type]].forEach(function (x) { if (norm_(old[x[0]]) === x[1]) return; audit_(admin.name, 'البرامج', pc, x[0], norm_(old[x[0]]), x[1]); setCell_(T.programs, old._r, x[0], x[1]); });
      return { status: 'ok', code: pc };
    }
    var n = 1; while (ps.some(function (p) { return p.code === sec + '-p' + n; })) n++;
    var row = { code: sec + '-p' + n, name: name, section: sec, type: type, parts: pl.days > 1 && d.parts ? 'نعم' : 'لا' };
    var term = { code: newTermCode_(row, start), program: row.code, name: (type === SMALL_ ? name : 'الترم الأول') + (/\d{4}/.test(name) ? '' : ' ' + (start || today_()).getFullYear()), start: start || '', weeks: pl.weeks, days: pl.days, hours: pl.hours, status: 'قادم' };
    append_(T.programs, [row]); append_(T.terms, [term]);
    audit_(admin.name, 'البرامج', row.code, 'إضافة', '', name + ' — ' + pl.weeks + ' أسبوع × ' + pl.days + ' × ' + pl.hours + ' س');
    return { status: 'ok', code: row.code, term: term.code };
  } finally { lock.releaseLock(); }
}
// برنامج اتعمل بالغلط: بيتمسح هو وترماته لو مفيهمش ولا مجموعة ولا طفل ولا حلقة
function adminDropProgram(code, pc) {
  var admin = needAdmin_(code), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var p = find_(T.programs, function (x) { return x.code === norm_(pc); }), mine = {}; if (!p) throw new Error('البرنامج مش موجود — حدّث الصفحة');
    var ts = rows_(T.terms).filter(function (t) { return t.program === p.code; }); ts.forEach(function (t) { mine[t.code] = true; });
    if (rows_(T.classes).some(function (c) { return c.program === p.code; })) throw new Error('البرنامج ده فيه مجموعات، فمش هينفع يتمسح');
    if ([T.enroll, T.classLog, T.slots].some(function (t) { return rows_(t).some(function (r) { return mine[r.term] && r.status !== SL_OFF_; }); })) throw new Error('البرنامج ده عليه شغل متسجل، فمش هينفع يتمسح');
    if (rows_(T.programs).length < 2) throw new Error('ده البرنامج الوحيد');
    if (ts.length) delRows_(T.terms, ts.map(function (t) { return t._r; })); delRows_(T.programs, [p._r]);
    audit_(admin.name, 'البرامج', p.code, 'مسح', p.name + (ts.length ? ' (' + ts.length + ' ترم)' : ''), '');
    return { status: 'ok' };
  } finally { lock.releaseLock(); }
}


// ---------- الصفحات حسب الدور ----------
function opsViews_(u) {
  var v = [];
  if (isQuranRole_(u)) v.push('quran');
  if (KIND_ORDER.some(function (k) { return canViewKind_(u, k) && !(KINDS[k].coachOwn && coachOnly_(u)); })) v.push('acad');
  if (canQuality_(u)) v.push('quality');
  if (deskTab_(u)) v.push('desk');   // v6.5 / v7.4: والمنسق (من غير فلوس)
  if (has_(u, [ROLES.coach]) || has_(u, FOLLOW_ROLES)) v.push('board');   // v7.8: نفس اللي progress() بتعرض لهم مجموعات. كانت بتظهر فاضية لقسم القرآن والسلوك والمحتوى
  return v;
}

API_FUNCS.casesHome = casesHome; API_FUNCS.caseMeta = caseMeta; API_FUNCS.caseList = caseList; API_FUNCS.caseGet = caseGet;
API_FUNCS.caseSave = caseSave; API_FUNCS.caseFollow = caseFollow; API_FUNCS.caseClose = caseClose; API_FUNCS.caseMgmt = caseMgmt;
API_FUNCS.myTodo = myTodo; API_FUNCS.quranHome = quranHome; API_FUNCS.quranClass = quranClass;    // v7.6: leaderboard اتقفلت (الواجهة ما بتستخدمهاش من v5.23)
API_FUNCS.qualityBoard = qualityBoard; API_FUNCS.qualityNote = qualityNote; API_FUNCS.monthlyReport = monthlyReport; API_FUNCS.saveMonthly = saveMonthly;
API_FUNCS.adminTerms = adminTerms; API_FUNCS.adminSaveTerm = adminSaveTerm; API_FUNCS.adminSaveProgram = adminSaveProgram; API_FUNCS.adminDropProgram = adminDropProgram;   // v7.7

// ======================================================================
//   v5.5: الدخول بحساب Google للبيانات الحساسة (خطط المربين، السلوك، الشكاوى)
//   سكريبت «مشكاة — دخول Google» المنفصل بيعرف الإيميل ويدي ختم موقّع، وهنا بنتأكد منه.
// ======================================================================
var AUTH_SECRET = '__AUTH_SECRET__';
var AUTH_EMAIL_ = '';
var GOOGLE_REQUIRED = 'GOOGLE_REQUIRED|البيانات دي حساسة — ادخل بحساب Google الأول (الإيميل المسجّل عند الأدمن)';
OPS_CONFIG.push(['googleSensitive', 1, 'خطط المربين والسلوك والشكاوى محتاجة دخول بحساب Google (1 = أيوه، 0 = لأ)']);
OPS_CONFIG.push(['authUrl', '', 'لينك سكريبت «مشكاة — دخول Google» (لو فاضي، الدخول بـ Google مش شغال)']);
function authUrl_() { var r = find_(T.config, function (x) { return x.key === 'authUrl'; }); return r ? norm_(r.value) : ''; }
KINDS.coachDev.sensitive = true; KINDS.behavior.sensitive = true; KINDS.complaint.sensitive = true;

function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function verifyTok_(tok) {
  try {
    var p = String(tok || '').split('.');
    if (p.length !== 2) return '';
    var payload = Utilities.newBlob(Utilities.base64DecodeWebSafe(p[0])).getDataAsString();
    if (hex_(Utilities.computeHmacSha256Signature(payload, AUTH_SECRET)) !== p[1]) return '';
    var a = payload.split('|');
    if (!(Number(a[1]) > Date.now())) return '';
    return String(a[0] || '').trim().toLowerCase();
  } catch (e) { return ''; }
}
function userEmail_(u) { return norm_(u._row && u._row.email).toLowerCase(); }
function googleOn_() { return !!cfg_('googleSensitive') && /^https:\/\/script\.google\.com\//.test(authUrl_()); }
function googleOk_(u) { if (!googleOn_()) return true; var e = userEmail_(u); return !!(e && AUTH_EMAIL_ && e === AUTH_EMAIL_); }
function needGoogle_(u, kind) { if (KINDS[kind] && KINDS[kind].sensitive && !googleOk_(u)) throw new Error(GOOGLE_REQUIRED); }

function authStatus(code) {
  var u = need_(code);
  return { on: googleOn_(), signedIn: AUTH_EMAIL_, registered: userEmail_(u), ok: googleOk_(u), url: authUrl_() };
}

// نلف الدوال اللي فيها بيانات حساسة
['caseMeta', 'caseList', 'caseGet', 'caseSave', 'caseFollow', 'caseClose', 'caseMgmt'].forEach(function (n) {
  var f = API_FUNCS[n];
  API_FUNCS[n] = function (code, kind) { needGoogle_(need_(code), kind); return f.apply(null, arguments); };
});
(function () {
  var home = API_FUNCS.casesHome, todo = API_FUNCS.myTodo, qb = API_FUNCS.qualityBoard, lg = API_FUNCS.login;
  API_FUNCS.casesHome = function (code) {
    var u = need_(code), r = home(code), ok = googleOk_(u);
    r.kinds.forEach(function (k) { if (KINDS[k.kind].sensitive && !ok) { k.locked = true; k.open = null; k.overdue = 0; k.escalated = 0; } });
    r.auth = authStatus(code);
    return r;
  };
  API_FUNCS.myTodo = function (code) {
    var u = need_(code), list = todo(code);
    if (googleOk_(u)) return list;
    var hidden = list.filter(function (x) { return KINDS[x.kind].sensitive; }).length;
    list = list.filter(function (x) { return !KINDS[x.kind].sensitive; });
    if (hidden) list.push({ kind: 'locked', id: '', hidden: hidden });
    return list;
  };
  API_FUNCS.qualityBoard = function (code) {
    var u = need_(code), r = qb(code);
    if (googleOk_(u)) return r;
    var before = r.items.length;
    r.items = r.items.filter(function (it) { var p = it.ref.split('|'); return !((p[0] === 'case' || p[0] === 'esc') && KINDS[p[1]] && KINDS[p[1]].sensitive); });
    r.hiddenSensitive = before - r.items.length;
    return r;
  };
  API_FUNCS.login = function (code) {
    var r = lg(code);
    if (r && r.success) r.auth = { on: googleOn_(), url: authUrl_() };
    return r;
  };
})();
API_FUNCS.authStatus = authStatus;

// ======================================================================
//   v5.8: نماذج قسم القرآن — تقييم مربي المقرأة + زيارة فصل القرآن
//   + أوصاف التقييم اليومي (الحفظ والتجويد والمعاني) من دليل قسم القرآن
// ======================================================================
T.formItems = { name: 'بنود_نماذج_القرآن', cols: [['form', 'النموذج'], ['axis', 'المحور'], ['key', 'كود البند'], ['name', 'البند'], ['max', 'الدرجة القصوى'],
                                                ['d1', 'وصف 1'], ['d2', 'وصف 2'], ['d3', 'وصف 3'], ['d4', 'وصف 4']] };

var QFORMS = {
  maqraa: { title: 'تقييم مربي المقرأة', icon: '🕌', target: 'coach',
            keys: ['attend', 'reading', 'prep', 'outputs'] },
  qvisit: { title: 'زيارة فصل القرآن', icon: '🏫', target: 'class',
            keys: ['recite', 'pace', 'split', 'iqraa', 'correct', 'tools', 'repeat', 'link', 'diff', 'adab', 'time', 'measure'] }
};
T.maqraa = { name: 'تقييم_مربي_المقرأة', cols: [['time', 'وقت الإدخال'], ['by', 'كود اللي قيّم'], ['byName', 'اللي قيّم'], ['date', 'تاريخ المقرأة'],
             ['coach', 'كود المربي'], ['coachName', 'المربي'], ['attend', 'حضور المقرأة'], ['reading', 'مستوى القراءة بالتجويد'], ['prep', 'التحضير'],
             ['outputs', 'إرسال نواتج التعلم'], ['total', 'المجموع'], ['max', 'من'], ['pct', '%'], ['notes', 'ملاحظات']] };
T.qvisit = { name: 'زيارات_القرآن', cols: [['time', 'وقت الإدخال'], ['by', 'كود الزائر'], ['byName', 'الزائر'], ['date', 'تاريخ الزيارة'], ['term', 'الترم'],
             ['cls', 'المجموعة'], ['coach', 'كود المربي'], ['coachName', 'المربي'],
             ['recite', 'صحة التلاوة'], ['pace', 'مرتبة التلاوة'], ['split', 'تقسيم الآيات'], ['iqraa', 'نسبة الإقراء'], ['correct', 'تصحيح الأخطاء'],
             ['tools', 'توظيف الوسائل'], ['repeat', 'منهجية التكرار'], ['link', 'الربط بين الآيات'], ['diff', 'مراعاة الفروق الفردية'],
             ['adab', 'تفعيل آداب الحلقة'], ['time2', 'إدارة الوقت'], ['measure', 'قياس الحفظ'],
             ['total', 'المجموع'], ['max', 'من'], ['pct', '%'], ['notes', 'ملاحظات']] };
// «time» محجوز لوقت الإدخال، فبند إدارة الوقت بيتخزن في العمود time2
function qcol_(k) { return k === 'time' ? 'time2' : k; }

var QFORM_SEED = [
  ['maqraa', 'المقرأة', 'attend', 'حضور المقرأة', 1, 'حضر', '', '', ''],
  ['maqraa', 'المقرأة', 'reading', 'مستوى القراءة بأحكام التجويد', 3, 'قراءة يغلب عليها اللحن', 'قراءة سليمة غالبًا مع بعض اللحون', 'قراءة سليمة من اللحون الجلية والخفية', ''],
  ['maqraa', 'المقرأة', 'prep', 'تحضير أحكام التجويد ومعاني الكلمات', 1, 'حضّر', '', '', ''],
  ['maqraa', 'المقرأة', 'outputs', 'إرسال نواتج التعلم على جروب المقرأة', 1, 'أرسل', '', '', ''],

  ['qvisit', 'الأداء القرآني', 'recite', 'صحة التلاوة', 4, 'تلاوة تغلب عليها اللحون الجلية', 'تلاوة سليمة غالبًا من اللحون الجلية، ومعظمها لحون خفية',
   'تلاوة سليمة من اللحون الجلية، مع عدد بسيط من اللحون الخفية يتم تداركها بالتكرار', 'تلاوة سليمة من اللحون الجلية والخفية'],
  ['qvisit', 'الأداء القرآني', 'pace', 'مرتبة التلاوة', 4, 'يتلو بسرعة لا تناسب سياق التعلم وتؤثر على متابعة المتعلمين', 'يتلو بمرتبة التحقيق أحيانًا وبسرعة أغلب الوقت',
   'يراعي مرتبة التحقيق أثناء التلاوة، مع سرعة بسيطة أحيانًا', 'يراعي مرتبة التحقيق أثناء التلاوة مع صوت واضح ومخارج سليمة'],
  ['qvisit', 'الأداء القرآني', 'split', 'تقسيم الآيات', 4, 'لا يراعي تقسيم الآيات داخل الحلقة', 'يقسم بعض الآيات، والتقسيم لا يلائم معظم مستويات المتعلمين',
   'يقسم معظم الآيات بطريقة تلائم المستوى العمري والأكاديمي للمتعلم', 'يقسم كل الآيات بطريقة تلائم المستوى العمري والأكاديمي للمتعلم'],
  ['qvisit', 'الأداء القرآني', 'iqraa', 'نسبة الإقراء', 4, 'لا يتأكد من إقراء المتعلمين بشكل فردي', 'يقوم بإقراء بعض المتعلمين فقط',
   'يتأكد من إقراء معظم المتعلمين داخل الحلقة', 'يتأكد من إقراء جميع المتعلمين داخل الحلقة'],
  ['qvisit', 'الأداء القرآني', 'correct', 'تصحيح الأخطاء', 4, 'لا ينتبه للأخطاء أو يغفل عن تصحيحها بالكلية', 'يلاحظ بعض اللحون الجلية والخفية ويصحح بعضها خلال الحلقة',
   'يلاحظ كافة اللحون الجلية والخفية ويصحح معظمها خلال الحلقة', 'يلاحظ كافة اللحون الجلية والخفية ويصححها كلها خلال الحلقة'],
  ['qvisit', 'استراتيجيات التحفيظ', 'tools', 'توظيف الوسائل', 4, 'لا يستخدم وسائل أو أنشطة داعمة للحفظ أو يستخدمها بطريقة غير مناسبة، لا تسهم في حفظ الآيات وتثبيتها ولا يتفاعل معها المتعلمون',
   'يستخدم وسائل أو أنشطة محدودة لا تراعي أنماط التعلم المختلفة، مما يقلل من فاعليتها في حفظ وتثبيت الآيات، وتحظى بتفاعل ضعيف لدى المتعلمين',
   'يوظف وسائل وأنشطة تراعي أنماط التعلم المختلفة (البصري، والسمعي، والحركي)، وتساعد بفاعلية على حفظ وتثبيت الآيات، كما تحقق تفاعلًا جيدًا لدى معظم المتعلمين',
   'يوظف وسائل وأنشطة تراعي أنماط التعلم المختلفة (البصري، والسمعي، والحركي)، وتساعد بفاعلية على حفظ وتثبيت الآيات، كما تحقق تفاعلًا جيدًا لدى جميع المتعلمين'],
  ['qvisit', 'استراتيجيات التحفيظ', 'repeat', 'منهجية التكرار', 4, 'لا يراعي تكرار الآيات ولا ينوع بين الأساليب المختلفة', 'يكرر بعض الآيات بعدد مناسب لمستوى المتعلمين، ولا ينوع بين أساليب التكرار بشكل فعال',
   'يكرر جميع الآيات بعدد مناسب لمستوى المتعلمين، وينوع بين التكرار الجماعي والثنائي والفردي غالبًا بطريقة تساعد المتعلمين على إتقان الحفظ',
   'يكرر جميع الآيات بعدد مناسب لمستوى المتعلمين، وينوع بين التكرار الجماعي والثنائي والفردي بطريقة تساعد المتعلمين على إتقان الحفظ'],
  ['qvisit', 'استراتيجيات التحفيظ', 'link', 'الربط بين الآيات', 4, 'لا يربط بين الآيات وبعضها ويرددها بشكل منفصل', 'لا يربط بين آيات الماضي والآيات الجديدة، وأحيانًا يراعي وصل آيات الحلقة الواحدة ببعضها أثناء الترديد',
   'يربط دائمًا بين آيات الماضي والآيات الجديدة، كما يراعي وصل آيات الحلقة الواحدة ببعضها غالبًا أثناء الترديد', 'يربط دائمًا بين آيات الماضي والآيات الجديدة، كما يراعي وصل آيات الحلقة الواحدة ببعضها أثناء الترديد'],
  ['qvisit', 'استراتيجيات التحفيظ', 'diff', 'مراعاة الفروق الفردية', 4, 'لا يراعي الفروق الفردية، ويستخدم الأسلوب نفسه مع جميع الطلاب', 'يراعي الفروق الفردية بصورة محدودة، ويطبق الأسلوب نفسه مع معظم الطلاب',
   'يراعي الفروق الفردية ويكيف التكرار وقدر الحفظ وتقسيم الآية غالبًا وفق مستوى كل طالب', 'يراعي الفروق الفردية دائمًا ويكيف التكرار وقدر الحفظ وتقسيم الآية وفق مستوى كل طالب'],
  ['qvisit', 'إدارة الحلقة', 'adab', 'تفعيل آداب الحلقة', 4, 'لا يوجد لديه نظام واضح ولا يراعي تهيئة البيئة التربوية المناسبة', 'لديه قواعد واضحة، يشارك بعض المتعلمين في المحافظة عليها، والبيئة التربوية ليست الأنسب لمدارسة القرآن',
   'لديه قواعد واضحة وثابتة، يشارك معظم المتعلمين في المحافظة عليها، ويهيئ بيئة تربوية مناسبة لمدارسة القرآن', 'لديه قواعد واضحة وثابتة، يشارك جميع المتعلمين في المحافظة عليها، ويهيئ بيئة تربوية مناسبة لمدارسة القرآن'],
  ['qvisit', 'إدارة الحلقة', 'time', 'إدارة الوقت', 4, 'لا يراعي التوازن بين أوقات الحفظ والمراجعة والتسميع، ويترك المتعلمين بدون أية أنشطة أثناء انتظار دورهم',
   'يوزع الوقت بطريقة غير متوازنة، ونادرًا ما يستخدم أنشطة لاستثمار وقت انتظار المتعلمين', 'يوازن بين أوقات الحفظ والمراجعة والتسميع، وأحيانًا يستثمر وقت انتظار المتعلمين بأنشطة داعمة للتفاعل',
   'يوازن بين أوقات الحفظ والمراجعة والتسميع، ويستثمر وقت انتظار الطلاب بأنشطة داعمة للتفاعل'],
  ['qvisit', 'مخرجات التعلم', 'measure', 'قياس الحفظ', 4, 'لا يقيم مستوى المتعلم، ولا يقدم تغذية راجعة إلا نادرًا',
   'يقيم مستوى الحفظ بتسميع الماضي القريب والماضي البعيد والحفظ الجديد لبعض المتعلمين، ولا يستثمر نتائج التقويم في تقديم التغذية الراجعة والتوجيه',
   'يقيم مستوى الحفظ بتسميع الماضي القريب والماضي البعيد والحفظ الجديد لجميع المتعلمين، ويستثمر نتائج التقويم في تقديم التغذية الراجعة والتوجيه للبعض فقط',
   'يقيم مستوى الحفظ بتسميع الماضي القريب والماضي البعيد والحفظ الجديد، ويستثمر نتائج التقويم في تقديم التغذية الراجعة والتوجيه لجميع المتعلمين']
];

// أوصاف التقييم اليومي من دليل قسم القرآن (لكل الشرائح). المعاني على 3 مستويات = 1 / 3 / 5
var QURAN_DAILY = {
  hifz: ['ضعيف — لا يأتي بالآيات مطلقًا، مع قدرته على الترديد وراء المربي',
         'مقبول (60%) — لا يحافظ على ترتيب معظم الآيات ويحتاج إلى مساعدة في الغالب',
         'جيد (70%) — يحافظ على تسميع جميع الآيات بالترتيب الصحيح مع حاجته للتذكير بكلمة عن كل آية تقريبًا',
         'جيد جدًا (80%) — يحافظ على تسميع جميع الآيات بالترتيب الصحيح مع حاجته للمساعدة مرة أو مرتين',
         'ممتاز (100%) — يحافظ على تسميع جميع الآيات بالترتيب الصحيح بدون أية مساعدة'],
  tajweed: ['ضعيف — يغلب على التسميع اللحون الجلية والخفية',
            'مقبول — توجد بعض اللحون الجلية، كما تغلب عليه اللحون الخفية',
            'جيد — يخلو التسميع من أية لحون جلية، لكن تغلب عليه اللحون الخفية',
            'جيد جدًا — يخلو التسميع من أية لحون جلية، مع وجود بعض اللحون الخفية',
            'ممتاز — يخلو التسميع من أية لحون جلية أو خفية'],
  maani: ['ضعيف — لا يدرك أيًا من المفردات', '', 'جيد — يدرك بعض المفردات', '', 'ممتاز — يدرك كل المفردات المقررة لديه']
};
function migrate58_(ss) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('m58') === '1') return;
  CACHE_ = {};
  rows_(T.criteria).forEach(function (r) {
    var lv = QURAN_DAILY[r.key];
    if (!lv) return;
    r.d1 = lv[0]; r.d2 = lv[1]; r.d3 = lv[2]; r.d4 = lv[3]; r.d5 = lv[4]; r.framework = 'دليل قسم القرآن';
    update_(T.criteria, r);
  });
  seedRows_(T.formItems, QFORM_SEED);
  props.setProperty('m58', '1');
  CACHE_ = {};
}

function canQForm_(u) { return isAdmin_(u) || has_(u, [R_.quranHead, R_.quranCoord]); }
function canSeeQForm_(u) { return isQuranRole_(u) || canQForm_(u); }
function qItems_(form) {
  return rows_(T.formItems).filter(function (r) { return r.form === form; }).map(function (r) {
    return { key: r.key, axis: r.axis, name: r.name, max: num_(r.max) || 4, levels: [r.d1, r.d2, r.d3, r.d4].map(norm_) };
  });
}
function userBranchOk_(u, w) {
  if (!u.branch.length) return true;
  var b = list_(w.branch);
  return !b.length || b.some(function (x) { return u.branch.indexOf(x) !== -1; });
}
function qCoaches_(u) {
  var seen = {}, out = [];
  rows_(T.users).forEach(function (w) {
    if (w.active === 'لا' || list_(w.roles).indexOf(ROLES.coach) === -1 || !userBranchOk_(u, w)) return;
    seen[w.code] = 1; out.push({ code: w.code, name: w.name });
  });
  return out;
}
function qformMeta(code, form) {
  var u = need_(code), F = QFORMS[form];
  if (!F) throw new Error('نموذج غير معروف');
  if (!canSeeQForm_(u)) throw new Error('الصفحة دي لقسم القرآن');
  var users = {}; rows_(T.users).forEach(function (w) { users[w.code] = w.name; });
  return { form: form, title: F.title, icon: F.icon, target: F.target, items: qItems_(form), canEdit: canQForm_(u),
           coaches: qCoaches_(u),
           classes: rows_(T.classes).filter(function (c) { return inScope_(u, c); }).map(function (c) { return { name: c.name, coach: c.coach, coachName: users[c.coach] || c.coach }; }),
           today: Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd') };
}
function qformSave(code, form, data) {
  var u = need_(code), F = QFORMS[form];
  if (!F) throw new Error('نموذج غير معروف');
  if (!canQForm_(u)) throw new Error('التسجيل لمنسق القرآن أو هيد القرآن بس');
  data = data || {};
  var items = qItems_(form), s = data.s || {}, total = 0, max = 0;
  var row = { time: new Date(), by: u.code, byName: u.name, date: norm_(data.date) || Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd'), notes: norm_(data.notes) };
  items.forEach(function (it) {
    var v = num_(s[it.key]), lo = form === 'maqraa' ? 0 : 1;
    if (v === null || v < lo || v > it.max || Math.round(v) !== v) throw new Error('قيّم «' + it.name + '»');
    row[qcol_(it.key)] = v; total += v; max += it.max;
  });
  var users = {}; rows_(T.users).forEach(function (w) { users[w.code] = w; });
  if (F.target === 'coach') {
    var w = users[norm_(data.coach)];
    if (!w || qCoaches_(u).every(function (x) { return x.code !== w.code; })) throw new Error('اختار المربي');
    row.coach = w.code; row.coachName = w.name;
  } else {
    var c = classByName_(norm_(data.cls));
    if (!c || !inScope_(u, c)) throw new Error('اختار المجموعة');
    var term = currentTerm_(c.program);
    row.cls = c.name; row.term = term ? term.code : ''; row.coach = c.coach; row.coachName = users[c.coach] ? users[c.coach].name : c.coach;
  }
  row.total = total; row.max = max; row.pct = max ? Math.round(total / max * 100) : '';
  append_(form === 'maqraa' ? T.maqraa : T.qvisit, [row]);
  return { status: 'ok', total: total, max: max, pct: row.pct };
}
function qformList(code, form) {
  var u = need_(code), F = QFORMS[form];
  if (!F) throw new Error('نموذج غير معروف');
  if (!canSeeQForm_(u)) throw new Error('الصفحة دي لقسم القرآن');
  var okCoach = {}; qCoaches_(u).forEach(function (c) { okCoach[c.code] = 1; });
  var items = qItems_(form);
  var rows = rows_(form === 'maqraa' ? T.maqraa : T.qvisit).filter(function (r) {
    if (F.target === 'class') { var c = classByName_(r.cls); return c ? inScope_(u, c) : isAdmin_(u); }
    return okCoach[r.coach] || isAdmin_(u);
  });
  var by = {};
  rows.forEach(function (r) {
    var k = r.coach, b = by[k] = by[k] || { coach: k, name: r.coachName, n: 0, sum: 0, last: '' };
    b.n++; b.sum += num_(r.pct) || 0; var d = norm_(r.date); if (d > b.last) b.last = d;
  });
  var summary = Object.keys(by).map(function (k) { var b = by[k]; return { coach: b.coach, name: b.name, n: b.n, avg: Math.round(b.sum / b.n), last: b.last }; })
    .sort(function (a, b) { return b.avg - a.avg; });
  var list = rows.slice(-60).reverse().map(function (r) {
    var o = { date: norm_(r.date), byName: r.byName, coachName: r.coachName, cls: r.cls || '', total: r.total, max: r.max, pct: r.pct, notes: r.notes, s: {} };
    items.forEach(function (it) { o.s[it.key] = r[qcol_(it.key)]; });
    return o;
  });
  return { form: form, title: F.title, icon: F.icon, items: items, summary: summary, list: list, canEdit: canQForm_(u) };
}
// المربي يشوف تقييمات المقرأة والزيارات بتاعته
function myQuranEvals(code) {
  var u = need_(code), out = {};
  ['maqraa', 'qvisit'].forEach(function (f) {
    var items = qItems_(f);
    out[f] = rows_(f === 'maqraa' ? T.maqraa : T.qvisit).filter(function (r) { return r.coach === u.code; }).slice(-10).reverse().map(function (r) {
      var o = { date: norm_(r.date), byName: r.byName, cls: r.cls || '', total: r.total, max: r.max, pct: r.pct, notes: r.notes, s: {} };
      items.forEach(function (it) { o.s[it.key] = r[qcol_(it.key)]; });
      return o;
    });
    out[f + 'Items'] = items;
  });
  return out;
}
API_FUNCS.qformMeta = qformMeta; API_FUNCS.qformSave = qformSave; API_FUNCS.qformList = qformList; API_FUNCS.myQuranEvals = myQuranEvals;

// ======================================================================
//   v5.9: التقييمات العامة — المنسق بيبني التقييم (المجالات + السلّم)، والمربي بيدخل الدرجات
//   منفصلة تمامًا عن تقييم الحلقة وتقييم القرآن. للمتابعة الداخلية: مفيش ترتيب للطلاب.
// ======================================================================
T.asmt = { name: 'التقييمات', cols: [['id', 'الرقم'], ['created', 'وقت الإنشاء'], ['by', 'كود اللي أنشأه'], ['byName', 'أنشأه'], ['name', 'اسم التقييم'],
           ['program', 'كود البرنامج'], ['levels', 'المستويات (فاضي = الكل)'], ['classes', 'المجموعات (فاضي = الكل)'], ['term', 'الترم'], ['week', 'الأسبوع'],
           ['date', 'التاريخ'], ['kind', 'النوع'], ['min', 'أقل درجة'], ['max', 'أعلى درجة'], ['labels', 'معاني الدرجات'], ['domains', 'المجالات'],
           ['due', 'موعد التسليم'], ['status', 'الحالة'],
           ['session', 'الحلقة'], ['dueHours', 'التسليم بعد الحلقة (ساعة)']] };   // v5.12: أعمدة في الآخر
T.asmtScores = { name: 'درجات_التقييمات', cols: [['time', 'آخر تعديل'], ['asmt', 'رقم التقييم'], ['term', 'الترم'], ['cls', 'المجموعة'], ['student', 'كود الطالب'],
                 ['studentName', 'اسم الطالب'], ['by', 'كود اللي سجّل'], ['byName', 'اللي سجّل'], ['att', 'الحالة'], ['summary', 'الدرجات'],
                 ['total', 'المجموع'], ['max', 'من'], ['pct', '%'], ['complete', 'مكتمل'], ['data', 'التفاصيل'],
                 ['pctQ', '% القرآن'], ['pctC', '% المحتوى']] };   // v5.11: نسبة لكل قسم (أعمدة في الآخر)
T.asmtSubmit = { name: 'تسليم_التقييمات', cols: [['time', 'وقت التسليم'], ['asmt', 'رقم التقييم'], ['cls', 'المجموعة'], ['by', 'كود اللي سلّم'], ['byName', 'اللي سلّم'], ['late', 'متأخر']] };

var ASMT_KINDS = ['منتصف', 'نهائي', 'آخر'];
var ASMT_ATT = ['حاضر', 'غائب', 'لم يُقيَّم'];

function canCreateAsmt_(u) { return isAdmin_(u) || has_(u, [R_.coord, R_.academic, R_.content, R_.gm, R_.bm]); }
function canSeeAllAsmt_(u) { return canCreateAsmt_(u) || has_(u, [R_.quality]); }
function jparse_(s, d) { try { var v = JSON.parse(norm_(s)); return v == null ? d : v; } catch (e) { return d; } }

function asmtDef_(r) {
  var min = num_(r.min), max = num_(r.max);
  if (min === null) min = 1; if (max === null) max = 4;
  return { id: r.id, name: r.name, program: r.program, programName: programOf_(r.program).name, levels: list_(r.levels), classes: list_(r.classes),
           term: r.term, week: r.week, date: norm_(r.date), kind: r.kind, min: min, max: max, labels: jparse_(r.labels, []),
           domains: jparse_(r.domains, []).map(function (d) { d.g = dGroup_(d); return d; }), due: norm_(r.due), status: r.status || 'مفتوح', byName: r.byName,
           session: num_(r.session), dueHours: num_(r.dueHours), _r: r._r };
}
function asmtClasses_(a) {
  return rows_(T.classes).filter(function (c) {
    return c.program === a.program && (!a.levels.length || a.levels.indexOf(c.level) !== -1) && (!a.classes.length || a.classes.indexOf(c.name) !== -1);
  });
}
// الفصول اللي المستخدم يشوفها في التقييم ده
function asmtMyClasses_(u, a) {
  return asmtClasses_(a).filter(function (c) { return (isClassCoach_(u, c) || (canSeeAllAsmt_(u) && inScope_(u, c))) && clsShown_(c); });
}
function asmtGet_(id) { var r = find_(T.asmt, function (x) { return x.id === norm_(id); }); if (!r) throw new Error('التقييم مش موجود'); return asmtDef_(r); }
// v5.10: المجال ممكن يبقى ليه سلّم خاص (زي الحفظ 1–5 والمعاني 1–3)، وإلا بياخد سلّم التقييم
function dScale_(a, d) {
  var mn = num_(d.min), mx = num_(d.max);
  if (mn !== null && mx !== null && mx > mn) return { min: mn, max: mx, labels: d.labels || [], own: true };
  return { min: a.min, max: a.max, labels: a.labels || [], own: false };
}
// v5.49: سلّم البند ممكن أعلى درجة فيه تبقى بكسر (زي التجويد من 1.5) لو البند بيقبل نص أو ربع، والمدى لحد 20 (زي الحفظ من 12)
function checkItemScale_(min, max, step, label) {
  var st = step === 0.5 || step === 0.25 ? step : 1;
  if (min === null || max === null || Math.round(min) !== min || min < 0 || max <= min || max - min > 20 || !onStep_(max, st))
    throw new Error('سلّم «' + label + '»: أقل درجة رقم صحيح، وأعلى درجة ' + (st === 1 ? 'رقم صحيح' : 'مضاعف ' + (st === 0.5 ? 'النص' : 'الربع')) + '، والفرق بينهم من 1 لـ 20');
}
function lvCount_(min, max) { return Math.floor(max - min + 1e-9) + 1; }   // v5.49: عدد الدرجات الصحيحة في السلّم (1.5 → 0 و1)
function checkScale_(min, max, label) {
  if (min === null || max === null || Math.round(min) !== min || Math.round(max) !== max || min < 0 || max <= min || max - min > 10)
    throw new Error((label ? 'سلّم «' + label + '»: ' : 'السلّم: ') + 'أقل وأعلى درجة أرقام صحيحة، والفرق بينهم من 1 لـ 10');
}
// مجالات القرآن الجاهزة من تاب «المعايير» (أوصاف دليل قسم القرآن)
function quranPreset_() {
  return criteriaFor_('D').filter(function (c) { return c.group === 'قرآن'; }).map(function (c) {
    var lv = c.levels.map(norm_), three = lv[0] && !lv[1] && lv[2] && !lv[3] && lv[4];
    var labels = three ? [lv[0], lv[2], lv[4]] : lv;
    return { name: c.name, min: 1, max: labels.length, labels: labels };
  });
}
// كل مجال يا «قرآن» (ثابت من دليل قسم القرآن) يا «محتوى».
// v5.12: المحتوى بياخد سلّم التقييم (المنسق بيحدده — دلوقتي 1–4)، وكل معيار ممكن يبقى ليه وصف لكل درجة (rub)
var SCALE_NAMES = { 4: ['بداية الرحلة', 'يتطور', 'جيد', 'متقدم'], 5: ['لم يظهر بعد', 'بداية الرحلة', 'يتطور', 'جيد', 'متقدم'] };
// قوالب معاني الدرجات حسب نوع المعيار — كل مستوى بيكمّل اللي قبله، والأعلى = نقل الفكرة لموقف جديد/حياته.
// بنقيس اللي بيتشاف أو بيتقال (مش النية). السلّم من 5 بيبدأ بـ «لم يظهر بعد»، ومن 4 بيبدأ من «بداية الرحلة».
var ASMT_TEMPLATES = [
  { key: 'know', name: 'فهم مفهوم (أعرف)', frame: 'SOLO + أوجه الفهم (Wiggins & McTighe)',
    l5: ['مش قادر يقول حاجة صح عن الفكرة، أو كلامه ملوش علاقة', 'يقول معلومة واحدة صح (تعريف محفوظ أو كلمة) من غير شرح',
         'يذكر كذا معلومة صح بس منفصلين، ولسه مش بكلامه', 'يشرح الفكرة بكلامه ويربط أجزاءها، ويجاوب «ليه» بمثال',
         'يطبّق الفكرة على موقف جديد أو على حياته، ويطلّع سؤال أو استنتاج من عنده'],
    l4: ['يقول معلومة واحدة صح أو تعريف محفوظ، أو محتاج مساعدة كبيرة', 'يذكر كذا معلومة صح بس منفصلين، ولسه مش بكلامه',
         'يشرح الفكرة بكلامه ويربط أجزاءها، ويجاوب «ليه» بمثال', 'يطبّق الفكرة على موقف جديد أو على حياته، ويطلّع سؤال أو استنتاج من عنده'] },
  { key: 'live', name: 'أثر وسلوك (أعيش)', frame: 'Krathwohl الوجداني (يستجيب ← يقدّر ← يتمثّل) — الدليل موقف شافه المربي أو حكاه الطالب بتفاصيل',
    l5: ['مفيش أي موقف أو كلام بيبيّن إن الفكرة وصلت لحياته', 'بيتكلم عن الفكرة لما يتسأل، من غير موقف حقيقي من حياته',
         'يحكي موقف أو اتنين طبّق فيهم الفكرة، غالبًا بتذكير أو تشجيع', 'بيطبّقها من نفسه في مواقف مختلفة، وده باين في تصرفه أو كلامه عن نفسه',
         'بقت جزء ثابت من تصرفه حتى في المواقف الصعبة، وبيشجّع غيره عليها'],
    l4: ['بيتكلم عن الفكرة لما يتسأل، ولسه مفيش موقف حقيقي من حياته', 'يحكي موقف أو اتنين طبّقها فيهم، غالبًا بتذكير',
         'بيطبّقها من نفسه في مواقف مختلفة، وده باين في تصرفه أو كلامه عن نفسه', 'بقت جزء ثابت من تصرفه حتى في المواقف الصعبة، وبيشجّع غيره'] },
  { key: 'model', name: 'سيرة وقدوة (رسولي)', frame: 'التعلّم بالقدوة (Bandura) + وجه المنظور (Wiggins)',
    l5: ['مش فاكر الموقف، أو بيخلطه بحاجة تانية', 'يحكي جزء من الموقف (مين وإيه اللي حصل)', 'يحكي الموقف كامل بالترتيب، بس من غير الخُلق أو السبب',
         'يشرح الحكمة من تصرّف النبي ﷺ زي ما اتشرحت وإيه الخُلق، ويقول لو كان من الحاضرين كان هيتعلّم إيه', 'ينقل التصرف لموقف من حياته («لو أنا في … هعمل …»)، أو حكى إنه عمل كده فعلًا'],
    l4: ['فاكر جزء من الموقف بس، أو بيخلط في أحداثه', 'يحكي الموقف كامل بالترتيب، من غير الخُلق أو السبب',
         'يشرح الحكمة من تصرّف النبي ﷺ زي ما اتشرحت، وإيه الخُلق اللي فيه', 'ينقل التصرف لموقف من حياته ويقول هيقتدي بيه إزاي، أو حكى إنه عمل كده فعلًا'] },
  { key: 'ayah', name: 'تدبّر آية (آيتي)', frame: 'سلّم التدبّر: المفردات ← المعنى ← الرسالة ← الربط بالنفس ← العمل (الحفظ مش هنا — مكانه قسم القرآن)',
    l5: ['مش عارف الآية بتتكلم عن إيه', 'يعرف معنى الكلمات المهمة في الآية', 'يقول المعنى الإجمالي للآية بكلامه زي ما اتشرح',
         'يطلّع فايدة من المعنى المشروح ويربطها بحياته', 'حوّل الفايدة لخطوة محددة عملها أو ناوي يعملها'],
    l4: ['يعرف معنى بعض الكلمات، أو مش واضح له الآية بتتكلم عن إيه', 'يقول المعنى الإجمالي للآية بكلامه زي ما اتشرح',
         'يطلّع فايدة من المعنى المشروح ويربطها بحياته', 'حوّل الفايدة لخطوة محددة عملها أو ناوي يعملها'] },
  { key: 'skill', name: 'مهارة', frame: 'Dave (يقلّد ← يعمل لوحده ← بدقة ← بإتقان وينقلها)',
    l5: ['مش بيعمل المهارة حتى بمساعدة', 'بيقلّدها ورا المربي خطوة بخطوة', 'بيعملها لوحده بأخطاء ويصلّحها بالتنبيه', 'بيعملها لوحده صح وبثبات',
         'بيعملها بإتقان في مواقف جديدة، ويقدر يعلّمها لغيره'],
    l4: ['بيقلّدها ورا المربي خطوة بخطوة', 'بيعملها لوحده بأخطاء ويصلّحها بالتنبيه', 'بيعملها لوحده صح وبثبات', 'بيعملها بإتقان في مواقف جديدة، ويقدر يعلّمها لغيره'] }
];
function dGroup_(d) {
  if (d.g === 'quran' || d.g === 'content') return d.g;
  var own = num_(d.min) !== null && num_(d.max) !== null;   // تقييم قديم (v5.10): مجال قرآن جاهز = اسمه من الدليل وليه سلّم خاص
  return own && quranPreset_().some(function (q) { return q.name === d.name; }) ? 'quran' : 'content';
}
// v5.17: تقييمات الحلقة دي (أسبوع الميد/الفاينال) — المربي بيسجّل التقييم بدل تقييم الحلقة العادي
function sessionAsmts_(term, c, n) {
  var wk = weekOf_(term, n);
  return rows_(T.asmt).map(asmtDef_).filter(function (a) {
    if (a.term && a.term !== term.code) return false;
    if (a.program !== c.program || (a.levels.length && a.levels.indexOf(c.level) === -1) || (a.classes.length && a.classes.indexOf(c.name) === -1)) return false;
    return a.session ? a.session === n : (num_(a.week) === wk && (a.kind === 'منتصف' || a.kind === 'نهائي'));
  }).map(function (a) {
    var seen = {}, done = rows_(T.asmtScores).filter(function (r) {   // v5.51: كل طالب يتحسب مرة
      if (r.asmt !== a.id || r.cls !== c.name || seen[r.student]) return false;
      return (seen[r.student] = true);
    }).length;
    var sub = find_(T.asmtSubmit, function (r) { return r.asmt === a.id && r.cls === c.name; });
    return { id: a.id, name: a.name, kind: a.kind, min: a.min, max: a.max, status: a.status, done: done, submitted: !!sub,
             nQuran: a.domains.filter(function (d) { return d.g === 'quran'; }).length };
  });
}
function asmtLate_(a) { var d = parseDate_(a.due); return !!(d && today_() > d); }
// v5.12: موعد التسليم ممكن يبقى «بعد الحلقة رقم N بكام ساعة» — بيتحسب لكل مجموعة على حسب يوم حلقتها
function dayIdx_(name) {
  var n = norm_(name).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه');
  var m = [['احد', 0], ['الحد', 0], ['اثن', 1], ['اتن', 1], ['ثلاث', 2], ['تلات', 2], ['ربع', 3], ['خميس', 4], ['جمع', 5], ['سبت', 6]];
  for (var i = 0; i < m.length; i++) if (n.indexOf(m[i][0]) !== -1) return m[i][1];
  return -1;
}
// v5.35: التاريخ = ميعاد الحلقة في الجدول (أسبوعها + يوم المجموعة)، مش التاريخ اللي المربي كتبه وهو بيسجّل
// (كتير بيتكتب يوم التسجيل نفسه). التاريخ المتسجل بيتستخدم بس لو الترم مالوش تاريخ بداية.
function sessionDate_(term, c, n) {
  var log = find_(T.classLog, function (r) { return r.term === term.code && r.cls === c.name && Number(r.session) === n; });
  var d = log ? (log.date instanceof Date ? startOfDay_(log.date) : parseDate_(norm_(log.date))) : null;
  if (term.start) {
    var ws = addDays_(term.start, (weekOf_(term, n) - 1) * 7), dow = partDay_(term, c, n);
    return { date: dow < 0 ? ws : addDays_(ws, (dow - ws.getDay() + 7) % 7), logged: !!log, logDate: d };
  }
  return d ? { date: d, logged: true, logDate: d } : null;
}
// آخر يوم للتسليم للمجموعة دي (أو الموعد الثابت لو مفيش حلقة)
function asmtDueFor_(a, c) {
  if (a.session && a.dueHours) {
    var term = termByCode_(a.term), sd = term ? sessionDate_(term, c, a.session) : null;
    if (sd) return { day: addDays_(sd.date, Math.ceil(a.dueHours / 24)), session: norm_(sd.date), logged: sd.logged };
  }
  var f = parseDate_(a.due);
  return f ? { day: f, session: '', logged: false } : null;
}
function asmtLateCls_(a, c) { var d = asmtDueFor_(a, c); return !!(d && today_() > d.day); }
function dueStr_(a, c) { var d = asmtDueFor_(a, c); return d ? norm_(d.day) : ''; }

// حساب درجة طالب
function asmtCalc_(a, att, data) {
  if (att !== 'حاضر') return { total: '', max: '', pct: '', complete: att, pctQ: '', pctC: '' };
  var total = 0, max = 0, wsum = 0, wscore = 0, missing = 0, grp = { quran: [0, 0], content: [0, 0] }, pts = asmtHasPts_(a);
  var cnt = { quran: [0, 0], content: [0, 0] };   // v5.35: [عدد البنود، المتسجل منها] لكل قسم
  a.domains.forEach(function (d) {
    var x = data[d.k], v = x ? num_(x.v) : null, w = num_(d.w) || 1, s = dScale_(a, d), g = grp[dGroup_(d)], cn = cnt[dGroup_(d)];
    cn[0]++; if (v !== null) cn[1]++;
    if (v === null) { missing++; return; }
    total += v; max += s.max; wsum += w; wscore += w * (v / Math.max(1, s.max));
    // v5.32: نسبة القسم = مجموع الدرجات ÷ مجموع الدرجات النهائية (القرآن: حفظ 8 + تجويد 1 + معاني 1 = من 10)
    //        إلا لو التقييم فيه أوزان (درجات) للبنود — ساعتها بالأوزان زي الأول
    if (pts) { g[0] += w; g[1] += w * (v / Math.max(1, s.max)); } else { g[0] += s.max; g[1] += v; }
  });
  var gp = function (g) { return g[0] ? Math.round(g[1] / g[0] * 100) : ''; };
  if (asmtHasPts_(a)) { total = Math.round(wscore * 10) / 10; max = wsum; }   // v5.18: فيه درجات للبنود → المجموع بالدرجات
  var pc = pts ? (wsum ? Math.round(wscore / wsum * 100) : '') : (max ? Math.round(total / max * 100) : '');   // v5.32: % = المجموع ÷ من (زي اللي مكتوب جنبها)
  // v5.35: قسم كامل فاضي (حضر القرآن بس مثلًا) = الطفل غاب عن القسم ده — يعتبر مكتمل لو كل قسم يا كامل يا فاضي كله
  //        وقسم واحد على الأقل متسجل. القسم الفاضي بيطلع N في الشهادة.
  var skip = [], filled = 0, partial = false;
  ['quran', 'content'].forEach(function (k) { var c = cnt[k]; if (!c[0]) return; if (c[1] === c[0]) filled++; else if (c[1] === 0) skip.push(k); else partial = true; });
  var done = !missing || (!partial && filled > 0);
  return { total: max ? total : '', max: max || '', pct: pc, complete: done ? 'نعم' : 'غير مكتمل', skip: done && missing ? skip : [],
           pctQ: gp(grp.quran), pctC: gp(grp.content) };
}
function dStep_(d) { var x = num_(d.step); return x === 0.5 || x === 0.25 ? x : 1; }
function onStep_(v, st) { var q = v / st; return Math.abs(q - Math.round(q)) < 1e-9; }
function fmtV_(v) { var n = Number(v), f = n - Math.floor(n), b = Math.floor(n), k = f === 0.5 ? '½' : f === 0.25 ? '¼' : f === 0.75 ? '¾' : '';
  return k ? '\u2066' + (b ? b : '') + k + '\u2069' : String(v); }
// v5.22: البنود اللي تخص طالب بمستوى القرآن ده (البند من غير مستوى = للكل)
function dFor_(d, ql) { return !norm_(d.ql) || norm_(d.ql) === norm_(ql); }
function asmtFor_(a, ql) { var o = {}; Object.keys(a).forEach(function (k) { o[k] = a[k]; }); o.domains = a.domains.filter(function (d) { return dFor_(d, ql); }); return o; }
function enrollQuran_(term, clsName) { var m = {}; rows_(T.enroll).forEach(function (e) { if (e.term === term && (!clsName || e.cls === clsName)) m[e.cls + '|' + e.student] = e.quran; }); return m; }
// v5.22: لو فيه أجزاء لمستوى قرآن معيّن، الدرجة النهائية بتختلف — نعرض اللي فعلًا اتحسب
function asmtMaxTxt_(a, done) {
  var all = a.domains.reduce(function (t, d) { return t + (num_(d.w) || 1); }, 0);
  if (!a.domains.some(function (d) { return norm_(d.ql); })) return all;
  var ms = []; (done || []).forEach(function (r) { var m = num_(r.max); if (m !== null && ms.indexOf(m) === -1) ms.push(m); });
  return ms.length ? ms.sort(function (x, y) { return x - y; }).join(' / ') : all;
}
function asmtHasPts_(a) { return a.domains.some(function (d) { return num_(d.w) !== null; }); }
function dTitle_(d) { return (d.sec ? d.sec + ': ' : '') + d.name; }
function asmtSummary_(a, att, data) {
  if (att !== 'حاضر') return att;
  return a.domains.map(function (d) { var x = data[d.k]; return dTitle_(d) + ' ' + (x && num_(x.v) !== null ? fmtV_(x.v) + (x.up ? '↑' : '') : '—'); }).join(' • ');
}

function asmtHome(code) {
  var u = need_(code), all = canSeeAllAsmt_(u);
  var scores = {}, subs = {};
  rows_(T.asmtScores).forEach(function (s) { var k = s.asmt + '|' + s.cls; (scores[k] = scores[k] || []).push(s); });
  rows_(T.asmtSubmit).forEach(function (s) { subs[s.asmt + '|' + s.cls] = s; });
  var list = [], users = usersByCode_();
  rows_(T.asmt).forEach(function (r) {
    var a = asmtDef_(r), term = currentTerm_(a.program);
    if (term && a.term && a.term !== term.code) return;   // v7.6: القديم من «📚 الترمات اللي فاتت»
    var cls = asmtMyClasses_(u, a);
    if (!cls.length && !(all && isAdmin_(u))) return;
    var cl = cls.map(function (c) {
      var t = term && term.code === a.term ? term : null, roster = t ? classRoster_(t, c.name, t.sessions).filter(function (s) { return !s.pending; }) : [];
      var sc = scores[a.id + '|' + c.name] || [], done = sc.filter(function (s) { return s.att !== 'حاضر' || s.complete === 'نعم'; }).length;
      var sub = subs[a.id + '|' + c.name];
      return { name: c.name, coach: users[c.coach] ? users[c.coach].name : '', students: roster.length, done: done, submitted: !!sub, late: !sub && asmtLateCls_(a, c), due: dueStr_(a, c), mine: isClassCoach_(u, c) };   // v5.26: اسم المربي
    });
    list.push({ id: a.id, name: a.name, kind: a.kind, program: a.programName, term: a.term, week: a.week, date: a.date, due: a.due, session: a.session, dueHours: a.dueHours, status: a.status,
                domains: a.domains.length, scale: a.min + '–' + a.max, nQuran: a.domains.filter(function (d) { return d.g === 'quran'; }).length,
                nContent: a.domains.filter(function (d) { return d.g !== 'quran'; }).length, classes: cl, byName: a.byName });
  });
  list.reverse();
  var exams = [];   // v6.7.1
  rows_(T.classes).forEach(function (c) {
    var mine = isClassCoach_(u, c); if ((!mine && !(all && has_(u, FOLLOW_ROLES) && inScope_(u, c))) || !clsShown_(c)) return;
    var term = currentTerm_(c.program); if (!term || !examOn_(c) || !(term.mid || term.final)) return;   // v7.7
    var x = classExamSummary_(term, c).exams, wk = weekNow_(term);
    exams.push({ cls: c.name, level: c.level, coach: users[c.coach] ? users[c.coach].name : '', mine: mine, mid: x['ميد'], final: x['فاينال'], midWeek: term.mid, finalWeek: term.final, week: wk });
  });
  var shut = VIEW_.term || !rows_(T.terms).some(function (t) { return t.status === 'حالي'; });   // v7.6
  return { list: list, canCreate: canCreateAsmt_(u) && !shut, canCopy: canCreateAsmt_(u) && !!VIEW_.term, rd: !!shut && canCreateAsmt_(u), closed: !!shut, canSeeAll: all, exams: exams };
}

function asmtMeta(code) {
  var u = need_(code);
  if (!canCreateAsmt_(u)) throw new Error('إنشاء التقييمات للمنسق والهيد والإدارة');
  var progs = rows_(T.programs).map(function (p) {
    var t = currentTerm_(p.code);
    return { code: p.code, name: p.name, section: p.section, term: t ? { code: t.code, name: t.name, weeks: t.weeks, days: t.days, mid: t.mid, final: t.final, now: weekNow_(t) } : null,
             levels: rows_(T.levels).filter(function (l) { return l.section === p.section; }).map(function (l) { return l.name; }),
             quranLevels: rows_(T.quranLevels).filter(function (q) { return q.section === p.section; }).map(function (q) { return q.name; }),
             classes: rows_(T.classes).filter(function (c) { return c.program === p.code && inScope_(u, c); }).map(function (c) { return { name: c.name, level: c.level }; }) };
  }).filter(function (p) { return p.term; });
  return { programs: progs, kinds: ASMT_KINDS, quranPreset: quranPreset_(), templates: ASMT_TEMPLATES, scaleNames: SCALE_NAMES };
}

// v5.32.1: و«%» الكلية كمان = المجموع ÷ من
// v5.32: نسبة القرآن / المحتوى اتحسبت غلط (متوسط البنود بدل المجموع ÷ النهاية) — إعادة حساب كل الدرجات المسجلة مرة واحدة
function migrate532_() {
  CACHE_ = {};
  var defs = {}; rows_(T.asmt).forEach(function (r) { defs[r.id] = asmtDef_(r); });
  var eqs = {}, n = 0;
  rows_(T.asmtScores).forEach(function (s) {
    var d = defs[s.asmt]; if (!d || s.att !== 'حاضر') return;
    var eq = eqs[s.term] || (eqs[s.term] = enrollQuran_(s.term));
    var dt = jparse_(s.data, {}), na = asmtFor_(d, eq[s.cls + '|' + s.student]), cc = asmtCalc_(na, s.att, dt);
    if (!Object.keys(dt).filter(function (k) { return k !== '_n'; }).length) return;   // «لسه» ما يتلمسش
    if (String(cc.pctQ) === String(s.pctQ) && String(cc.pctC) === String(s.pctC) && String(cc.pct) === String(s.pct) && cc.complete === s.complete) return;
    s.pctQ = cc.pctQ; s.pctC = cc.pctC; s.pct = cc.pct; s.complete = cc.complete; update_(T.asmtScores, s); n++;   // v5.35: + «مكتمل» (قسم كامل فاضي)
  });
  if (n) audit_('النظام', 'درجات_التقييمات', 'v5.35', 'إعادة حساب النسب و«مكتمل»', '', n + ' صف');
}
// v5.32: السلّم العام يبدأ من صفر بدل 1 حتى بعد ما الدرجات اتسجلت — الدرجات المسجلة زي ما هي،
// ومعنى كل درجة (اسمها ووصفها) فاضل زي ما هو؛ بيتزوّد مستوى «0» في الأول بس. النسب ما بتتغيرش (الدرجة ÷ النهاية).
function asmtMinZero(code, id, label) {
  var u = need_(code);
  if (!canCreateAsmt_(u)) throw new Error('تعديل التقييمات للمنسق والهيد والإدارة');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var r = find_(T.asmt, function (x) { return x.id === norm_(id); });
    if (!r) throw new Error('التقييم مش موجود');
    var a = asmtDef_(r);
    if (a.min !== 1) throw new Error('السلّم مش بادئ من 1');
    var lb = norm_(label) || 'لم يظهر بعد';
    var labels = (a.labels || []).slice(); while (labels.length < a.max - a.min + 1) labels.push('');
    var doms = jparse_(r.domains, []);
    var n = 0;
    doms.forEach(function (d) {
      if (dScale_(a, d).own) return;   // البنود اللي ليها سلّمها (زي القرآن) ما بتتغيرش
      if (Array.isArray(d.rub) && d.rub.length) d.rub = [''].concat(d.rub);
      n++;
    });
    r.min = 0; r.labels = JSON.stringify([lb].concat(labels)); r.domains = JSON.stringify(doms);
    update_(T.asmt, r);
    audit_(u.name, 'التقييمات', r.id, 'السلّم يبدأ من صفر', '1', '0 (' + n + ' بند)');
    return { status: 'ok', items: n };
  } finally { lock.releaseLock(); }
}
API_FUNCS.asmtMinZero = asmtMinZero;

function asmtSave(code, data) {
  var u = need_(code);
  if (!canCreateAsmt_(u)) throw new Error('إنشاء التقييمات للمنسق والهيد والإدارة');
  data = data || {};
  var name = norm_(data.name); if (name.length < 3) throw new Error('اكتب اسم التقييم');
  var prog = find_(T.programs, function (p) { return p.code === norm_(data.program); }); if (!prog) throw new Error('اختار البرنامج');
  var term = currentTerm_(prog.code); if (!term) throw new Error(noTermMsg_(prog.code));
  var kind = ASMT_KINDS.indexOf(norm_(data.kind)) !== -1 ? norm_(data.kind) : 'آخر';
  // v5.12: السلّم بيتحدد مع كل تقييم (أقل وأعلى درجة + اسم كل درجة)، والقرآن بيتاخد من دليل قسم القرآن زي ما هو
  var min = num_(data.min), max = num_(data.max);
  if (min === null && max === null) { min = 1; max = 4; }
  checkScale_(min, max);
  var nLv = max - min + 1, labels = (data.labels || []).slice(0, nLv).map(function (t) { return norm_(t).slice(0, 100); });
  var preset = {}; quranPreset_().forEach(function (q) { preset[q.name] = q; });
  // v5.18: الامتحان generic — أجزاء/أسئلة (sec) جوه كل جزء بنود؛ كل بند: قرآن أو محتوى، درجته (w)، وسلّمه الخاص لو عايز
  var seen = {}, keys = {}, stamp = Date.now().toString(36).slice(-3), domains = (data.domains || []).map(function (d, i) {
    var n = norm_(d.name).slice(0, 80), w = num_(d.w), sec = norm_(d.sec).slice(0, 80), quran = d.g === 'quran' || (!d.g && dGroup_(d) === 'quran');
    if (!n) return null;
    var id = sec + '|' + n + '|' + (quran ? norm_(d.ql) : '');
    if (seen[id]) throw new Error('البند «' + n + '» متكرر' + (sec ? ' في «' + sec + '»' : ''));
    seen[id] = 1;
    if (w !== null && w <= 0) throw new Error('درجة البند «' + n + '» لازم أكبر من صفر');
    var o = { k: norm_(d.k) || ('d' + (i + 1) + '_' + stamp), name: n, desc: norm_(d.desc).slice(0, 300), w: w === null ? '' : w, g: quran ? 'quran' : 'content' };
    if (keys[o.k]) o.k = 'd' + (i + 1) + '_' + stamp; keys[o.k] = 1;
    if (sec) o.sec = sec;
    if (quran && norm_(d.ql)) o.ql = norm_(d.ql).slice(0, 60);   // v5.22: البند ده لمستوى قرآن معيّن بس (فاضي = الكل)
    if (!quran && d.ch) o.ch = 1;   // v5.23: البند مش ظاهر في جدول الشهادة
    if (!quran && norm_(d.cl)) o.cl = norm_(d.cl).slice(0, 40);   // v5.23: اسمه في الشهادة
    var mn = num_(d.min), mx = num_(d.max), q = preset[n], stp0 = num_(d.step);
    if (mn !== null || mx !== null) {          // سلّم خاص بالبند
      checkItemScale_(mn, mx, stp0, n);   // v5.49
      o.min = mn; o.max = mx; o.labels = (d.labels || []).slice(0, lvCount_(mn, mx)).map(function (t) { return norm_(t).slice(0, 100); });
    } else if (quran && q) { o.min = q.min; o.max = q.max; o.labels = q.labels.slice(); }   // بنود دليل القرآن بسلّمها
    var lv = o.min !== undefined ? lvCount_(o.min, o.max) : nLv;
    var rub = (d.rub || []).slice(0, lv).map(function (t) { return norm_(t).slice(0, 400); });
    if (rub.some(String)) { while (rub.length < lv) rub.push(''); o.rub = rub; }
    if (norm_(d.tpl)) o.tpl = norm_(d.tpl).slice(0, 20);
    var stp = num_(d.step); if (stp === 0.5 || stp === 0.25) o.step = stp;   // v5.21: نص أو ربع درجة (للميد والفاينال)
    return o;
  }).filter(Boolean);
  if (!domains.length) throw new Error('ضيف مجال واحد على الأقل');
  var levels = (data.levels || []).map(norm_).filter(String), classes = (data.classes || []).map(norm_).filter(String);
  var row = { name: name, program: prog.code, levels: levels.join('، '), classes: classes.join('، '), term: term.code, week: num_(data.week) || '',
              date: norm_(data.date), kind: kind, min: min, max: max, labels: JSON.stringify(labels), domains: JSON.stringify(domains),
              due: norm_(data.due), status: norm_(data.status) === 'مقفول' ? 'مقفول' : 'مفتوح', session: '', dueHours: '' };
  var sess = num_(data.session), hrs = num_(data.dueHours);
  if (sess !== null || hrs !== null) {      // التسليم بعد الحلقة
    if (!(sess >= 1 && sess <= term.sessions && Math.round(sess) === sess)) throw new Error('رقم الحلقة لازم من 1 لـ ' + term.sessions);
    if (!(hrs >= 1 && hrs <= 24 * 30)) throw new Error('التسليم بعد الحلقة بكام ساعة؟ (من 1 لـ ' + 24 * 30 + ')');
    row.session = sess; row.dueHours = hrs; row.due = '';
    if (!row.week) row.week = weekOf_(term, sess);
  }
  if (!asmtClasses_(asmtDef_(row)).length) throw new Error('مفيش مجموعات بالمستوى أو الاختيار ده في البرنامج');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    if (data.id) {
      var old = find_(T.asmt, function (x) { return x.id === norm_(data.id); });
      if (!old) throw new Error('التقييم مش موجود');
      var oldDef = asmtDef_(old), used = rows_(T.asmtScores).some(function (s) { return s.asmt === old.id; });
      if (used) {   // بعد ما الدرجات تبدأ: مينفعش نغيّر السلّم أو نشيل مجالات
        if (oldDef.min !== min || oldDef.max !== max) throw new Error('فيه درجات متسجلة — مينفعش تغيّر السلّم');
        var keep = {}; domains.forEach(function (d) { keep[d.k] = d; });
        if (oldDef.domains.some(function (d) { return !keep[d.k]; })) throw new Error('فيه درجات متسجلة — مينفعش تشيل مجال (ممكن تعدّل اسمه أو تزوّد)');
        var newDef = { min: min, max: max, labels: labels };
        var sRows = rows_(T.asmtScores).filter(function (sr) { return sr.asmt === old.id; });   // v5.21: شيل الكسور بس لو مفيش درجات بكسور
        domains.forEach(function (d) { sRows.forEach(function (sr) { var x = jparse_(sr.data, {})[d.k]; if (x && num_(x.v) !== null && !onStep_(num_(x.v), dStep_(d))) throw new Error('فيه درجات بكسور في «' + d.name + '» — مينفعش تقلل الكسور'); }); });
        oldDef.domains.forEach(function (d) {
          var so = dScale_(oldDef, d), sn = dScale_(newDef, keep[d.k]);
          if (so.min !== sn.min || so.max !== sn.max) throw new Error('فيه درجات متسجلة — مينفعش تغيّر سلّم «' + d.name + '»');
        });
      }
      row.id = old.id; row.created = old.created; row.by = old.by; row.byName = old.byName; row._r = old._r;
      update_(T.asmt, row); audit_(u.name, 'التقييمات', old.id, 'تعديل', '', name);
      if (used) {   // v5.18: الدرجات أو البنود اتغيّرت → نعيد حساب المجموع والنسب للي اتسجل
        CACHE_ = {}; var nd = asmtDef_(row), eq = enrollQuran_(old.term);
        rows_(T.asmtScores).filter(function (s) { return s.asmt === old.id; }).forEach(function (s) {
          var dt = jparse_(s.data, {}), na = asmtFor_(nd, eq[s.cls + '|' + s.student]), cc = asmtCalc_(na, s.att, dt);
          update_(T.asmtScores, Object.assign({}, s, { summary: asmtSummary_(na, s.att, dt), total: cc.total, max: cc.max, pct: cc.pct, pctQ: cc.pctQ, pctC: cc.pctC,
                                  complete: s.att === 'حاضر' && s.complete !== 'لسه' ? cc.complete : s.complete }));
        });
      }
    } else {
      var n = 0; rows_(T.asmt).forEach(function (x) { var m = String(x.id).match(/^E(\d+)$/); if (m) n = Math.max(n, Number(m[1])); });
      row.id = 'E' + (n + 1); row.created = new Date(); row.by = u.code; row.byName = u.name;
      append_(T.asmt, [row]);
    }
  } finally { lock.releaseLock(); }
  return { status: 'ok', id: row.id };
}

function asmtCheckClass_(u, a, clsName) {
  var c = asmtClasses_(a).filter(function (x) { return x.name === norm_(clsName); })[0];
  if (!c) throw new Error('المجموعة دي مش ضمن التقييم ده');
  var coach = isClassCoach_(u, c), staff = canSeeAllAsmt_(u) && inScope_(u, c);
  if (!coach && !staff) throw new Error('المجموعة دي مش ضمن مجموعاتك');
  return { c: c, coach: coach, canEdit: coach || canCreateAsmt_(u) };
}

function asmtGet(code, id, clsName) {
  var u = need_(code), a = asmtGet_(id), ck = asmtCheckClass_(u, a, clsName);
  var term = currentTerm_(a.program);
  if (!term || term.code !== a.term) throw new Error('الترم بتاع التقييم ده مش الترم الحالي');
  var roster = classRoster_(term, ck.c.name, term.sessions).filter(function (s) { return !s.pending; });
  var saved = {};
  rows_(T.asmtScores).forEach(function (s) { if (s.asmt === a.id && s.cls === ck.c.name) saved[s.student] = { att: s.att, data: jparse_(s.data, {}), total: s.total, max: s.max, pct: s.pct, complete: s.complete }; });
  var sub = find_(T.asmtSubmit, function (s) { return s.asmt === a.id && s.cls === ck.c.name; });
  delete a._r;
  return { a: a, cls: ck.c.name, students: roster.map(function (s) { return { code: s.code, name: s.name, quran: s.quran || '' }; }), saved: saved,
           submitted: sub ? { by: sub.byName, time: norm_(sub.time), late: sub.late } : null, late: asmtLateCls_(a, ck.c), due: dueStr_(a, ck.c),
           canEdit: ck.canEdit && a.status !== 'مقفول' && term.status === 'حالي' };
}

// rows: [{student, att, data:{k:{v, up, n}}}] — submit = تسليم نهائي
// v5.51: الأحدث بين صفين لنفس الطالب (بوقت آخر تعديل، ولو متساويين: الصف الأحدث في الشيت)
function asmtNewer_(x, y) {
  var tx = x.time instanceof Date ? x.time.getTime() : 0, ty = y.time instanceof Date ? y.time.getTime() : 0;
  return tx !== ty ? tx > ty : x._r > y._r;
}
// v5.51: بيفضّي صفوف الدرجات المكررة (من غير ما يشيلها، عشان أرقام الصفوف ما تتحركش)
function clearAsmtRows_(rows, by) {
  if (!rows.length) return;
  if (sbOn_()) sbRpc_('portal_delete', { p_tab: T.asmtScores.name, p_rs: rows.map(function (r) { return r._r; }) });   // v6.0
  else {
    var sh = sheetOf_(T.asmtScores), n = T.asmtScores.cols.length;
    rows.forEach(function (r) { sh.getRange(r._r, 1, 1, n).clearContent(); });
  }
  delete CACHE_[T.asmtScores.name]; scBump_(T.asmtScores.name);
  audit_(by || 'النظام', 'درجات_التقييمات', 'v5.51', 'مسح صفوف مكررة',
         rows.map(function (r) { return r.asmt + '|' + r.cls + '|' + r.student + ' (صف ' + r._r + ')'; }).join('، ').slice(0, 1000), rows.length + ' صف');
}
function asmtScore(code, id, clsName, rows, submit) {
  var u = need_(code), a = asmtGet_(id), ck = asmtCheckClass_(u, a, clsName);
  if (!ck.canEdit) throw new Error('مش مسموحلك تسجّل هنا');
  if (a.status === 'مقفول') throw new Error('التقييم ده اتقفل');
  var term = currentTerm_(a.program);
  if (!term || term.code !== a.term) throw new Error(term ? 'الترم بتاع التقييم ده مش الترم الحالي' : noTermMsg_(a.program));
  var roster = {}; classRoster_(term, ck.c.name, term.sessions).forEach(function (s) { if (!s.pending) roster[s.code] = s; });
  var keys = {}; a.domains.forEach(function (d) { keys[d.k] = d; });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {}; SC_OFF_ = true;   // v5.51: وقت التسجيل بنقرا الدرجات من الشيت مباشرة مش من كاش جوجل
    var existing = {}, dups = [];
    rows_(T.asmtScores).forEach(function (s) {
      if (s.asmt !== a.id || s.cls !== ck.c.name) return;
      var p = existing[s.student];   // v5.51: لو الطالب متسجل مرتين: نخلي الأحدث ونفضّي القديم
      if (p) { var keepS = asmtNewer_(s, p); dups.push(keepS ? p : s); if (!keepS) return; }
      existing[s.student] = s;
    });
    clearAsmtRows_(dups, u.name);
    var add = [];
    (rows || []).forEach(function (r) {
      var st = roster[norm_(r.student)];
      if (!st) return;
      var att = ASMT_ATT.indexOf(norm_(r.att)) !== -1 ? norm_(r.att) : 'حاضر', data = {};
      var sa = asmtFor_(a, st.quran);   // v5.22: بنود مستوى القرآن بتاع الطالب بس
      Object.keys(r.data || {}).forEach(function (k) {
        if (!keys[k] || !dFor_(keys[k], st.quran)) return;
        var x = r.data[k] || {}, v = num_(x.v), s = dScale_(a, keys[k]);
        if (v !== null && (v < s.min || v > s.max || !onStep_(v, dStep_(keys[k])))) throw new Error('درجة غلط عند ' + st.name + ' في «' + keys[k].name + '»');
        var o = {}; if (v !== null) o.v = v; if (x.up && v !== null && v < s.max && dStep_(keys[k]) === 1) o.up = 1; if (norm_(x.n)) o.n = norm_(x.n).slice(0, 300);
        if (Object.keys(o).length) data[k] = o;
      });
      var empty = att === 'حاضر' && !Object.keys(data).length;
      if (norm_(r.note)) data._n = norm_(r.note).slice(0, 300);   // v5.12: ملاحظة/دليل للطالب كله
      var old = existing[st.code];
      if (empty && !data._n && !old) return;
      var calc = asmtCalc_(sa, att, data);
      var row = { time: new Date(), asmt: a.id, term: a.term, cls: ck.c.name, student: st.code, studentName: st.name, by: u.code, byName: u.name,
                  att: att, summary: asmtSummary_(sa, att, data), total: calc.total, max: calc.max, pct: calc.pct,
                  complete: att === 'حاضر' ? (empty ? 'لسه' : calc.complete) : att, data: JSON.stringify(data), pctQ: calc.pctQ, pctC: calc.pctC };
      if (old) { row._r = old._r; update_(T.asmtScores, row); } else add.push(row);
      existing[st.code] = row;
    });
    if (add.length) append_(T.asmtScores, add);
    if (submit) {
      var missing = Object.keys(roster).filter(function (k) { var s = existing[k]; return !(s && (s.att !== 'حاضر' || s.complete === 'نعم')); })
        .map(function (k) { return roster[k].name; });
      if (missing.length) throw new Error('لسه ناقص: ' + missing.join('، ') + ' — كمّل الدرجات أو اختار «غائب» / «لم يُقيَّم»');
      CACHE_ = {};
      if (!find_(T.asmtSubmit, function (s) { return s.asmt === a.id && s.cls === ck.c.name; }))
        append_(T.asmtSubmit, [{ time: new Date(), asmt: a.id, cls: ck.c.name, by: u.code, byName: u.name, late: asmtLateCls_(a, ck.c) ? 'نعم' : 'لا' }]);
    }
  } finally { SC_OFF_ = false; lock.releaseLock(); }
  return { status: 'ok', submitted: !!submit };
}

// إحصائيات مجموعة من الصفوف
function asmtStats_(a, rows) {
  var doms = a.domains.map(function (d) {
    var s = dScale_(a, d), low = s.min + 1, span = Math.max(1, s.max - s.min), vs = [];
    rows.forEach(function (r) { if (r.att !== 'حاضر') return; var x = jparse_(r.data, {})[d.k]; var v = x ? num_(x.v) : null; if (v !== null) vs.push(v); });
    var avg = vs.length ? Math.round(avg_(vs) * 100) / 100 : null;
    return { k: d.k, name: d.name, sec: d.sec || '', w: num_(d.w), g: dGroup_(d), n: vs.length, avg: avg, min: s.min, max: s.max, low: vs.filter(function (v) { return v <= low; }).length, norm: avg === null ? null : (avg - s.min) / span };
  });
  var scored = doms.filter(function (d) { return d.avg !== null; }), weakest = null;
  scored.forEach(function (d) { if (!weakest || d.norm < weakest.norm) weakest = d; });
  if (weakest) weakest = { name: (weakest.sec ? weakest.sec + ': ' : '') + weakest.name };
  var done = rows.filter(function (r) { return r.att === 'حاضر' && r.complete === 'نعم'; });
  var pcts = done.filter(function (r) { return num_(r.pct) !== null; }).map(function (r) { return num_(r.pct); });
  var gAvg = function (k) { var xs = done.map(function (r) { return num_(r[k]); }).filter(function (x) { return x !== null; }); return xs.length ? Math.round(avg_(xs)) : null; };
  return { domains: doms, weakest: weakest && scored.length > 1 ? weakest.name : '', students: rows.filter(function (r) { return r.att === 'حاضر'; }).length,
           absent: rows.filter(function (r) { return r.att === 'غائب'; }).length, notRated: rows.filter(function (r) { return r.att === 'لم يُقيَّم'; }).length,
           avgPct: pcts.length ? Math.round(avg_(pcts)) : null, avgPctQ: gAvg('pctQ'), avgPctC: gAvg('pctC'),
           pts: asmtHasPts_(a) ? { avg: done.length ? Math.round(avg_(done.map(function (r) { return num_(r.total) || 0; })) * 10) / 10 : null,
                                   max: asmtMaxTxt_(a, done) } : null };
}

function asmtReport(code, id) {
  var u = need_(code), a = asmtGet_(id), cls = asmtMyClasses_(u, a);
  if (!cls.length) throw new Error('مفيش مجموعات ليك في التقييم ده');
  var term = currentTerm_(a.program), all = canSeeAllAsmt_(u);
  var byCls = {}; rows_(T.asmtScores).forEach(function (s) { if (s.asmt === a.id) (byCls[s.cls] = byCls[s.cls] || []).push(s); });
  var subs = {}; rows_(T.asmtSubmit).forEach(function (s) { if (s.asmt === a.id) subs[s.cls] = s; });
  var users = {}; rows_(T.users).forEach(function (w) { users[w.code] = w.name; });
  var classes = cls.map(function (c) {
    var rs = byCls[c.name] || [], t = term && term.code === a.term ? term : null;
    var roster = t ? classRoster_(t, c.name, t.sessions).filter(function (s) { return !s.pending; }) : [];
    var st = asmtStats_(a, rs), sub = subs[c.name];
    var names = {}; rs.forEach(function (r) { names[r.student] = r; });
    return { name: c.name, coach: users[c.coach] || c.coach, stats: st, roster: roster.length,
             done: rs.filter(function (r) { return r.att !== 'حاضر' || r.complete === 'نعم'; }).length,
             submitted: sub ? { by: sub.byName, time: norm_(sub.time), late: sub.late === 'نعم' } : null, late: !sub && asmtLateCls_(a, c), due: dueStr_(a, c),
             students: roster.map(function (s) { var r = names[s.code]; return { name: s.name, att: r ? r.att : '', note: r ? (jparse_(r.data, {})._n || '') : '', summary: r ? r.summary : '', pct: r ? r.pct : '', total: r ? r.total : '', max: r ? r.max : '', pctQ: r ? r.pctQ : '', pctC: r ? r.pctC : '', complete: r ? r.complete : 'لسه' }; }) };
  });
  var allRows = []; cls.forEach(function (c) { allRows = allRows.concat(byCls[c.name] || []); });
  delete a._r;
  return { a: a, classes: classes, program: all && cls.length > 1 ? asmtStats_(a, allRows) : null, late: asmtLate_(a), canEdit: canCreateAsmt_(u) };
}

// مقارنة تقييمين (المجالات بتتطابق بالاسم) — النمو لكل طالب
function asmtCompare(code, idA, idB, clsName) {
  var u = need_(code), A = asmtGet_(idA), B = asmtGet_(idB);
  if (A.program !== B.program) throw new Error('التقييمين لازم يكونوا لنفس البرنامج');
  var ck = asmtCheckClass_(u, B, clsName);
  var same = function (x, d) { return x.name === d.name && (x.sec || '') === (d.sec || ''); };
  var common = A.domains.filter(function (d) { return B.domains.some(function (x) { return same(x, d); }); }).map(function (d) {
    return { name: dTitle_(d), ka: d.k, kb: B.domains.filter(function (x) { return same(x, d); })[0].k };
  });
  if (!common.length) throw new Error('مفيش مجالات مشتركة بين التقييمين (بالاسم)');
  var get = function (X) { var m = {}; rows_(T.asmtScores).forEach(function (s) { if (s.asmt === X.id && s.cls === ck.c.name) m[s.student] = s; }); return m; };
  var ma = get(A), mb = get(B), term = currentTerm_(B.program);
  var roster = term ? classRoster_(term, ck.c.name, term.sessions).filter(function (s) { return !s.pending; }) : [];
  var students = roster.map(function (s) {
    var ra = ma[s.code], rb = mb[s.code], da = ra ? jparse_(ra.data, {}) : {}, db = rb ? jparse_(rb.data, {}) : {};
    return { name: s.name, attA: ra ? ra.att : '', attB: rb ? rb.att : '', pctA: ra ? ra.pct : '', pctB: rb ? rb.pct : '',
             d: common.map(function (c) { var va = da[c.ka] && ra.att === 'حاضر' ? num_(da[c.ka].v) : null, vb = db[c.kb] && rb.att === 'حاضر' ? num_(db[c.kb].v) : null;
               return { a: va, b: vb, diff: va !== null && vb !== null ? vb - va : null }; }) };
  });
  var avgDiff = common.map(function (c, i) { var ds = students.map(function (s) { return s.d[i].diff; }).filter(function (x) { return x !== null; }); return ds.length ? Math.round(avg_(ds) * 100) / 100 : null; });
  return { a: { id: A.id, name: A.name, kind: A.kind, min: A.min, max: A.max }, b: { id: B.id, name: B.name, kind: B.kind, min: B.min, max: B.max },
           cls: ck.c.name, domains: common.map(function (c) { return c.name; }), avgDiff: avgDiff, students: students };
}

function asmtSetStatus(code, id, status) {
  var u = need_(code);
  if (!canCreateAsmt_(u)) throw new Error('للمنسق والهيد والإدارة');
  var r = find_(T.asmt, function (x) { return x.id === norm_(id); }); if (!r) throw new Error('التقييم مش موجود');
  setCell_(T.asmt, r._r, 'status', status === 'مقفول' ? 'مقفول' : 'مفتوح');
  return { status: 'ok' };
}

API_FUNCS.asmtHome = asmtHome; API_FUNCS.asmtMeta = asmtMeta; API_FUNCS.asmtSave = asmtSave; API_FUNCS.asmtGet = asmtGet;
API_FUNCS.asmtScore = asmtScore; API_FUNCS.asmtReport = asmtReport; API_FUNCS.asmtCompare = asmtCompare; API_FUNCS.asmtSetStatus = asmtSetStatus;
// تاب «التقييمات» بيظهر للمربي واللي بيعمل التقييمات أو بيتابعها
(function () {
  var lg = API_FUNCS.login;
  API_FUNCS.login = function (code) {
    var r = lg(code);
    if (r && r.success) {
      var u = userByCode_(code);
      if (u && (has_(u, [ROLES.coach]) || canSeeAllAsmt_(u))) { var i = r.views.indexOf('follow'); i = i === -1 ? r.views.indexOf('coach') : i; r.views.splice(i + 1, 0, 'asmt'); }
    }
    return r;
  };
})();

// ======================================================================
//   v5.10: حضور المربين — المقرأة، ميتينج الـ Lesson Plan، التدريبات، وأي اجتماع تاني
//   المنسق بيسجّل الاجتماع (النوع + التاريخ) وقدام كل مربي: حضر / اعتذر / ما حضرش
// ======================================================================
T.meet = { name: 'اجتماعات_المربين', cols: [['id', 'الرقم'], ['time', 'وقت الإدخال'], ['by', 'كود اللي سجّل'], ['byName', 'اللي سجّل'], ['date', 'تاريخ الاجتماع'],
           ['kind', 'النوع'], ['title', 'اسم الاجتماع'], ['branch', 'الفرع'], ['section', 'القسم'], ['notes', 'ملاحظات'],
           ['mode', 'الشكل (حضور / أونلاين)'], ['hours', 'المدة (ساعات)'],   // v5.33 / v7.1: أعمدة في الآخر
           ['track', 'محور التدريب'], ['content', 'نوتس على المحتوى'], ['at', 'الساعة'],   // v8.5
           ['forTerm', 'التدريب لأنهي ترم (فاضي = من التاريخ)']] };   // v8.6
T.meetAtt = { name: 'حضور_المربين', cols: [['time', 'آخر تعديل'], ['meet', 'رقم الاجتماع'], ['date', 'تاريخ الاجتماع'], ['kind', 'النوع'], ['coach', 'كود المربي'],
              ['coachName', 'المربي'], ['att', 'الحضور'], ['note', 'ملاحظة'], ['byName', 'اللي سجّل'], ['hours', 'ساعاته (لو غير مدة الاجتماع)']] };   // v8.3

var MEET_KINDS = ['المقرأة', 'ميتينج الـ Lesson Plan', 'تدريب', 'اجتماع تاني'];
var MEET_ATT = ['حضر', 'اعتذر', 'ما حضرش'];
var MEET_OTHER = 'اجتماع تاني';
var MEET_MODES = ['حضور', 'أونلاين'];   // v5.33
// v5.33: الفروع اللي المستخدم يقدر يسجّل لها اجتماع ('' = كل الفروع — للي مالوش فرع محدد)
function meetBranches_(u) {
  var all = rows_(T.branches).map(function (b) { return { code: b.code, name: b.name }; });
  return u.branch.length ? all.filter(function (b) { return u.branch.indexOf(b.code) !== -1; }) : all;
}
// فروع المربي: فروع مجموعاته، ولو مالوش مجموعات فرعه في المستخدمين
function coachBranches_(x, cs) { var b = []; cs.forEach(function (c) { if (c.branch && b.indexOf(c.branch) === -1) b.push(c.branch); }); return b.length ? b : list_(x.branch); }

function canEditMeet_(u) { return isAdmin_(u) || has_(u, [R_.coord, R_.academic, R_.gm, R_.bm, R_.quranHead, R_.quranCoord]); }
function canSeeMeet_(u) { return canEditMeet_(u) || has_(u, [R_.quality]); }
function meetKinds_() { var o = optionsPack_().meetKind; o = o && o.length ? o : MEET_KINDS; return o.indexOf(TRIP_KIND) === -1 ? o.concat([TRIP_KIND]) : o; }
// v8.3: 🚌 يوم النزول: قايمة واحدة لكل المربيين بساعاتهم الفعلية.
//   ساعات اليوم بتحل محل مدة الحلقة العادية (ما بتتحسبش مرتين)، ومش بتدخل في الـ KPI «الاجتماعات».
var TRIP_KIND = 'يوم نزول';
function attHours_(r, m) { var h = num_(r.hours); return h !== null ? h : m ? num_(m.hours) : null; }
// أيام نزول اتسجلت في حلقات المجموعات (نوع الحلقة) ولسه مفيش قايمة حضور للمربيين
function tripTodo_(u) {
  var now = today_(), from = addDays_(now, -21), days = {}, cls = {}, have = rows_(T.meet).filter(function (m) { return m.kind === TRIP_KIND; });
  rows_(T.classes).forEach(function (c) { cls[c.name] = c; });
  rows_(T.classLog).forEach(function (r) { var c = cls[r.cls], d = norm_(r.date).slice(0, 10); if (!isTrip_(r.stype) || !c || !inScope_(u, c) || !inRange_(r.date, from, now)) return;
    if (have.some(function (m) { return norm_(m.date) === d && (!norm_(m.branch) || norm_(m.branch) === c.branch); })) return;
    var k = d + '|' + c.branch; days[k] = days[k] || { date: d, branch: c.branch, cls: [] }; if (days[k].cls.indexOf(c.name) === -1) days[k].cls.push(c.name); });
  return Object.keys(days).sort().reverse().map(function (k) { return days[k]; });
}

// المربين اللي في نطاق المستخدم: اللي بيدرّسوا مجموعة في نطاقه، أو من غير مجموعات وفرعهم مناسب
function meetCoaches_(u) {
  var out = [];
  rows_(T.users).forEach(function (x) {
    if (x.active === 'لا' || list_(x.roles).indexOf(R_.coach) === -1) return;
    var cs = coachClasses_(x.code), mine = cs.filter(function (c) { return inScope_(u, c); });
    var ok = isAdmin_(u) || mine.length || (!cs.length && userBranchOk_(u, x));
    if (ok) out.push({ code: x.code, name: x.name, cls: mine.filter(clsShown_).map(function (c) { return c.name; }).join('، '), br: coachBranches_(x, cs) });
  });
  return out;
}
function meetView_(m, rows) {
  var mine = rows.filter(function (r) { return r.meet === m.id; });
  var bn = {}; rows_(T.branches).forEach(function (b) { bn[b.code] = b.name; });
  return { id: m.id, date: norm_(m.date), kind: m.kind, title: m.title, notes: m.notes, byName: m.byName,
           branch: m.branch || '', branchName: m.branch ? bn[m.branch] || m.branch : 'كل الفروع', mode: m.mode || '', hours: num_(m.hours),   // v5.33
           present: mine.filter(function (r) { return r.att === MEET_ATT[0]; }).length, total: mine.length, track: norm_(m.track), content: norm_(m.content), at: norm_(m.at), forTerm: m.kind === TRAIN_KIND ? norm_(m.forTerm) : '' };   // v8.5
}

function meetHome(code, key) {
  var u = need_(code);
  if (!canSeeMeet_(u)) throw new Error('الصفحة دي للمنسق والإدارة');
  var coaches = meetCoaches_(u), okCoach = {};
  coaches.forEach(function (c) { okCoach[c.code] = 1; });
  var att = rows_(T.meetAtt), kinds = meetKinds_();
  var meetings = rows_(T.meet).filter(function (m) { return scopeOk_(u, m); });
  var per = null, periods = [];   // v7.0: التدريب والمقرأة قبل الترم بيتحسبوا على الترم الجاي
  if (key !== undefined) {
    var progs = meetPrograms_(u), now = today_(), many = progs.length > 1;
    progs.forEach(function (p) { meetPeriods_(p).forEach(function (x) { periods.push(x); }); });
    periods.forEach(function (x) { x.n = meetings.filter(function (m) { return meetIn_(m, x); }).length; x.now = inRange_(now, x.from, x.to); });
    periods = periods.filter(function (x) { return x.n || x.now || x.next && x.ready || x.start && x.start > now; });   // v8.6.1: أي ترم جديد اتعمل بيظهر في الاختيارات على طول
    var gen = key === TRAIN_GEN, genN = meetings.filter(trainGen_).length;   // v8.6: التدريب العام مش بتاع أي ترم
    if (key !== 'all' && !gen) per = periods.filter(function (x) { return x.key === key; })[0] || periods.filter(function (x) { return x.now; })[0] || null;
    if (per) meetings = meetings.filter(function (m) { return meetIn_(m, per); }); else if (gen) meetings = meetings.filter(trainGen_);
    var dupN = {}; periods.forEach(function (x) { dupN[x.name] = (dupN[x.name] || 0) + 1; });   // اسم البرنامج بيتكتب بس لو فيه ترمين بنفس الاسم
    periods = periods.map(function (x) { var pr = programOf_(x.program); return { key: x.key, name: x.name + (many && dupN[x.name] > 1 && pr ? ' — ' + pr.name : ''), n: x.n, now: x.now, from: x.from ? norm_(x.from) : '', to: x.to ? norm_(x.to) : '', start: x.start ? norm_(x.start) : '' }; });
    if (genN || gen) periods.push({ key: TRAIN_GEN, name: 'تدريب عام', n: genN, now: false, from: '', to: '', start: '', gen: true });
  }
  var seenMeet = {}; meetings.forEach(function (m) { seenMeet[m.id] = 1; });
  // ملخص لكل مربي: حضر كام من كام في كل نوع
  var sum = {};
  coaches.forEach(function (c) { sum[c.code] = { code: c.code, name: c.name, cls: c.cls, kinds: {} }; });
  att.forEach(function (r) {
    if (!seenMeet[r.meet] || !sum[r.coach]) return;
    var k = sum[r.coach].kinds[r.kind] = sum[r.coach].kinds[r.kind] || { yes: 0, excused: 0, total: 0, last: '' };
    k.total++; if (r.att === MEET_ATT[0]) k.yes++; else if (r.att === MEET_ATT[1]) k.excused++;
    var d = norm_(r.date); if (d > k.last) k.last = d;
  });
  var tp = meetPrograms_(u), list = meetings.map(function (m) { var v = meetView_(m, att); if (m.kind === TRAIN_KIND) v.forName = trainTermName_(m, tp); return v; })
    .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; }).slice(0, 80);
  var res = { canEdit: canEditMeet_(u), canKpi: canEvalCoach_(u), kinds: kinds, att: MEET_ATT, other: MEET_OTHER, coaches: coaches, modes: MEET_MODES,
           branches: meetBranches_(u), allBranches: !u.branch.length, tracks: trainSug_(u),
           summary: Object.keys(sum).map(function (k) { return sum[k]; }), meetings: list, today: norm_(today_()) };
  res.forOpts = trainForOpts_(tp); res.forMany = tp.length > 1; res.gen = TRAIN_GEN;   // v8.6
  res.trip = TRIP_KIND; res.tripTodo = canEditMeet_(u) ? tripTodo_(u) : [];   // v8.3
  res.lastHours = {}; rows_(T.meet).forEach(function (m) { if (num_(m.hours) !== null) res.lastHours[m.kind] = num_(m.hours); });   // v7.1: آخر مدة لكل نوع
  if (key !== undefined) { res.periods = periods; res.period = per ? per.key : gen ? TRAIN_GEN : 'all'; }
  return res;
}

function meetGet(code, id) {
  var u = need_(code);
  if (!canSeeMeet_(u)) throw new Error('الصفحة دي للمنسق والإدارة');
  var m = find_(T.meet, function (x) { return x.id === norm_(id); });
  if (!m || !scopeOk_(u, m)) throw new Error('الاجتماع مش موجود أو مش ضمن صلاحياتك');
  var o = meetView_(m, rows_(T.meetAtt));
  o.rows = rows_(T.meetAtt).filter(function (r) { return r.meet === m.id; }).map(function (r) { return { coach: r.coach, coachName: r.coachName, att: r.att, note: r.note, hours: num_(r.hours) }; });
  o.canEdit = canEditMeet_(u);
  return o;
}

// data: { id?, date, kind, title, notes, rows: [{coach, att, note}] }
function meetSave(code, data) {
  var u = need_(code);
  if (!canEditMeet_(u)) throw new Error('تسجيل الحضور للمنسق والإدارة');
  data = data || {};
  var date = parseDate_(data.date);
  if (!date) throw new Error('اختار تاريخ الاجتماع');
  var kind = norm_(data.kind), plan = date > today_();   // v8.5: التدريب بس ممكن يتحدد ميعاده قبلها، والحضور يتسجل في يومه
  if (plan && kind !== TRAIN_KIND) throw new Error('تاريخ الاجتماع لسه مجاش');
  var train = kind === TRAIN_KIND ? { track: norm_(data.track), content: norm_(data.content).slice(0, 2000), at: norm_(data.at) } : null;
  if (train && data.forTerm !== undefined) { train.forTerm = norm_(data.forTerm); if (train.forTerm && train.forTerm !== TRAIN_GEN && !trainForOpts_(meetPrograms_(u)).some(function (x) { return x.v === train.forTerm; }) && !(data.id && (find_(T.meet, function (x) { return x.id === norm_(data.id); }) || {}).forTerm === train.forTerm)) throw new Error('اختار التدريب لأنهي ترم من القايمة'); }
  if (train && train.track) { train.track = train.track.slice(0, 80); var same_ = trainSug_(u).filter(function (x) { return nameKey_(x) === nameKey_(train.track); })[0]; if (same_) train.track = same_; }   // v8.7: الموضوع المنسق بيكتبه زي ما هو عايز. لو نفس موضوع قديم بفرق همزة أو مسافة بياخد نفس الاسم
  if (train && train.at && !/^([01]\d|2[0-3]):[0-5]\d$/.test(train.at)) throw new Error('اكتب ساعة التدريب صح');
  if (meetKinds_().indexOf(kind) === -1) throw new Error('اختار نوع الاجتماع');
  var title = norm_(data.title).slice(0, 200);
  if (kind === MEET_OTHER && !title) throw new Error('اكتب اسم الاجتماع');
  if (kind === TRIP_KIND && !title) throw new Error('اكتب المكان أو اسم اليوم');
  var mode = norm_(data.mode);
  var oldPage = data.mode === undefined;   // الصفحة القديمة (قبل v5.33) ما بتبعتش الشكل — ما نوقفهاش
  if (!oldPage && MEET_MODES.indexOf(mode) === -1) throw new Error('اختار الاجتماع حضور ولا أونلاين');
  var hrs = num_(data.hours);   // v7.1
  if (data.hours !== undefined && !(plan && hrs === null) && !(hrs > 0 && hrs <= 24)) throw new Error('اكتب المدة بالساعات (زي 1 أو 2.5)');
  var br = norm_(data.branch), okBr = meetBranches_(u).map(function (b) { return b.code; });
  if (!br && u.branch.length === 1) br = u.branch[0];
  if (br && okBr.indexOf(br) === -1) throw new Error('الفرع ده مش ضمن صلاحياتك');
  if (!br && u.branch.length) throw new Error('اختار الفرع');   // «كل الفروع» للي مالوش فرع محدد بس
  var coaches = {}; meetCoaches_(u).forEach(function (c) { coaches[c.code] = c; });
  var items = [], seen = {};
  (data.rows || []).forEach(function (r) {
    var c = coaches[norm_(r.coach)], a = norm_(r.att);
    if (!c || seen[c.code]) return;
    if (!a) return;                                   // اللي ما اتحددش حضوره ما بيتسجلش
    if (MEET_ATT.indexOf(a) === -1) throw new Error('حالة حضور غلط عند ' + c.name);
    var h = a === MEET_ATT[0] ? num_(r.hours) : null; if (h !== null && !(h > 0 && h <= 24)) throw new Error('ساعات ' + c.name + ' مش مظبوطة');   // v8.3
    seen[c.code] = 1; items.push({ c: c, att: a, note: norm_(r.note).slice(0, 300), hours: h === null || h === hrs ? '' : h });
  });
  if (plan) items = []; else if (!items.length) throw new Error('حدد حضور مربي واحد على الأقل');
  var ds = norm_(date);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var m;
    if (data.id) {
      m = find_(T.meet, function (x) { return x.id === norm_(data.id); });
      if (!m || !scopeOk_(u, m)) throw new Error('الاجتماع مش موجود أو مش ضمن صلاحياتك');
      var before = norm_(m.date) + ' ' + m.kind + ' ' + m.title + ' ' + (m.branch || 'كل الفروع') + ' ' + (m.mode || '') + (num_(m.hours) !== null ? ' ' + num_(m.hours) + ' ساعة' : '');
      m.date = date; m.kind = kind; m.title = title; m.notes = norm_(data.notes).slice(0, 1000); if (!oldPage) { m.branch = br; m.mode = mode; } if (data.hours !== undefined) m.hours = hrs;
      if (train && data.track !== undefined) { m.track = train.track; m.content = train.content; m.at = train.at; }
      if (train && train.forTerm !== undefined && norm_(m.forTerm) !== train.forTerm) { if (norm_(m.forTerm) || train.forTerm !== trainAuto_(m)) audit_(u.name, T.meet.name, m.id, 'التدريب لأنهي ترم', norm_(m.forTerm) || 'من التاريخ', train.forTerm || 'من التاريخ'); m.forTerm = train.forTerm; }
      update_(T.meet, m);
      var after = ds + ' ' + kind + ' ' + title + ' ' + (br || 'كل الفروع') + ' ' + mode + (num_(m.hours) !== null ? ' ' + num_(m.hours) + ' ساعة' : '');
      if (before !== after) audit_(u.name, T.meet.name, m.id, 'تعديل', before, after);
    } else {
      var dup = find_(T.meet, function (x) { return norm_(x.date) === ds && x.kind === kind && norm_(x.title) === title && norm_(x.branch) === br && scopeOk_(u, x); });
      if (dup) throw new Error('الاجتماع ده متسجل قبل كده (' + dup.id + ') — افتحه من القايمة وعدّل');
      var n = 0; rows_(T.meet).forEach(function (x) { var mm = String(x.id).match(/^M(\d+)$/); if (mm) n = Math.max(n, Number(mm[1])); });
      m = { id: 'M' + (n + 1), time: new Date(), by: u.code, byName: u.name, date: date, kind: kind, title: title,
            branch: br, section: u.section[0] || '', notes: norm_(data.notes).slice(0, 1000), mode: mode, hours: hrs === null ? '' : hrs, track: train ? train.track : '', content: train ? train.content : '', at: train ? train.at : '', forTerm: train ? train.forTerm || '' : '' };
      append_(T.meet, [m]);
    }
    CACHE_ = {};
    var old = {};
    rows_(T.meetAtt).forEach(function (r) { if (r.meet === m.id) old[r.coach] = r; });
    var add = [];
    items.forEach(function (it) {
      var row = { time: new Date(), meet: m.id, date: date, kind: kind, coach: it.c.code, coachName: it.c.name, att: it.att, note: it.note, byName: u.name, hours: it.hours };
      var o = old[it.c.code];
      if (o) {
        if (o.att !== it.att) audit_(u.name, T.meetAtt.name, m.id + ' / ' + it.c.name, 'الحضور', o.att, it.att);
        if (String(attHours_(o, m)) !== String(attHours_(row, m)) && it.att === MEET_ATT[0] && o.att === it.att) audit_(u.name, T.meetAtt.name, m.id + ' / ' + it.c.name, 'الساعات', norm_(o.hours) || 'مدة اليوم', norm_(it.hours) || 'مدة اليوم');
        row._r = o._r; update_(T.meetAtt, row);
      } else add.push(row);
    });
    if (add.length) append_(T.meetAtt, add);
    // لو التاريخ أو النوع اتغيّر، صفوف المربين اللي ما اتبعتوش تتحدث برضه
    if (data.id) Object.keys(old).forEach(function (k) {
      if (seen[k]) return; var o = old[k];
      if (norm_(o.date) !== ds || o.kind !== kind) { o.date = date; o.kind = kind; update_(T.meetAtt, o); }
    });
    return { status: 'ok', id: m.id, saved: items.length };
  } finally { lock.releaseLock(); }
}

// المربي يشوف حضوره هو
function myMeetings(code) {
  var u = need_(code), kinds = {};
  var rows = rows_(T.meetAtt).filter(function (r) { return r.coach === u.code; });
  var titles = {}, modes = {}, ms = {}; rows_(T.meet).forEach(function (m) { titles[m.id] = m.title; modes[m.id] = m.mode || ''; ms[m.id] = m; });
  rows.forEach(function (r) { var k = kinds[r.kind] = kinds[r.kind] || { yes: 0, total: 0 }; k.total++; if (r.att === MEET_ATT[0]) k.yes++; });
  var tp = trainProgs_(u);
  return { next: trainNext_(u), kinds: kinds, list: rows.map(function (r) { return { forName: ms[r.meet] && r.kind === TRAIN_KIND ? trainTermName_(ms[r.meet], tp) : '', date: norm_(r.date), kind: r.kind, title: titles[r.meet] || '', mode: modes[r.meet] || '', att: r.att, note: r.note, hours: r.att === MEET_ATT[0] ? attHours_(r, ms[r.meet]) : null, track: norm_((ms[r.meet] || {}).track), content: norm_((ms[r.meet] || {}).content) }; })
                                   .sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 40) };
}

// v5.10: أنواع الاجتماعات في «الاختيارات» علشان تقدر تزوّد عليها
function migrate510_(ss) {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('m510') === '1') return;
  CACHE_ = {};
  if (!rows_(T.options).some(function (r) { return r.list === 'meetKind'; }))
    append_(T.options, MEET_KINDS.map(function (k) { return { list: 'meetKind', value: k }; }));
  props.setProperty('m510', '1');
  CACHE_ = {};
}

API_FUNCS.meetHome = meetHome; API_FUNCS.meetGet = meetGet; API_FUNCS.meetSave = meetSave; API_FUNCS.myMeetings = myMeetings;
(function () {
  var lg = API_FUNCS.login;
  API_FUNCS.login = function (code) {
    var r = lg(code);
    if (r && r.success) {
      var u = userByCode_(code);
      if (u && canSeeMeet_(u)) { var i = r.views.indexOf('asmt'); r.views.splice(i === -1 ? r.views.length : i + 1, 0, 'meet'); }
    }
    return r;
  };
})();

// ======================================================================
//   v5.13: الشهادات — شهادة ميد + شهادة فاينال + شهادة الترم كله لكل طالب
//   التقدير بالكلام بس (ممتاز / جيد جدا / جيد / مقبول) — من غير أرقام ولا ترتيب.
//   القرآن: من «سجل_الاختبارات» (الحفظ + التجويد + المعاني من 5)، ولو مش موجود من نسبة القرآن في التقييم.
//   المنهج: من التقييمات العامة (النوع منتصف / نهائي) — نسبة المحتوى.
// ======================================================================
// v5.23: التقدير بالحروف في كل الشهادات: A من 90%، B من 80%، C من 70%، D أقل، N غياب
var CERT_CONFIG = [
  ['certA', 90, 'الشهادات: تقدير A من النسبة دي وأعلى'],
  ['certB', 80, 'الشهادات: تقدير B من النسبة دي وأعلى'],
  ['certC', 70, 'الشهادات: تقدير C من النسبة دي وأعلى (أقل منها = D، والغياب = N)']
];
var CERT_ABSENT = 'N';
var CERT_KINDS = { mid: { exam: 'ميد', asmt: 'منتصف' }, final: { exam: 'فاينال', asmt: 'نهائي' } };
var CERT_ALL_KINDS = ['mid', 'final', 'all'];

// ---------- v5.14: قالب الشهادة (الأدمن بيعدّله) + خانات زيادة لكل طالب ----------
T.certTpl  = { name: 'قالب_الشهادات', cols: [['section', 'كود القسم'], ['tpl', 'القالب (بيتعدّل من البوابة)'], ['time', 'آخر تعديل'], ['by', 'بواسطة']] };
T.certVals = { name: 'بيانات_الشهادات', cols: [['term', 'الترم'], ['cls', 'المجموعة'], ['student', 'كود الطالب'], ['studentName', 'اسم الطالب'],
               ['kind', 'الشهادة'], ['field', 'الخانة'], ['value', 'القيمة'], ['by', 'بواسطة'], ['time', 'آخر تعديل']] };
var CERT_KIND_AR = { mid: 'الميد', final: 'الفاينال', all: 'الترم كله' };
var CERT_DESIGNS_ = ['panels', 'growth', 'journey', 'frame'];   // v7.5: أشكال الشهادة (الرسم في index.html)
function certDefaultTpl_(section) {
  return { titles: { mid: 'تقييم منتصف الفصل الدراسي للسنة الأكاديمية {العام}', final: 'تقييم نهاية الفصل الدراسي للسنة الأكاديمية {العام}', all: 'الشهادة الختامية للترم' },
           tables: { quran: 'تقييم القرآن', content: section === 'dar' ? 'تقييم خلق القرآن' : 'تقييم المحتوى' },   // v5.23: عناوين جداول شهادة الميد والفاينال
           nameLine: 'اسم {الطالب}: {الاسم}',   // v5.27: اسم الطفل في سطر لوحده تحت العنوان (v5.27.2: الطالب / الطالبة)
           info: [{ label: 'المستوى', value: '{المستوى}' }, { label: 'اليوم', value: '{اليوم}' }],   // v5.23: سطر البيانات (v5.27: من غير المربي والاسم)
           intro: 'تشهد {القسم} بأن {الطالب}', line: '{أتم} {الفترة} — {البرنامج}', yearLine: 'العام الدراسي {العام}',
           boxes: [{ key: 'quran', label: 'القرآن الكريم', show: true }, { key: 'content', label: 'المنهج', show: true }, { key: 'overall', label: 'التقدير العام', show: true }],
           extra: [], note: '', details: { content: false, quran: false }, design: {},
           sig1: { label: '{مربي} المجموعة', name: '{المربي}' }, sig2: { label: 'مسؤول البرنامج', name: '' }, footer: '{التاريخ}' };
}
function certStr_(v, max) { return norm_(v).slice(0, max || 160); }
function certCleanTpl_(t, section) {
  var d = certDefaultTpl_(section); t = t || {};
  var o = { titles: {}, intro: t.intro != null ? certStr_(t.intro) : d.intro, line: t.line != null ? certStr_(t.line) : d.line,
            yearLine: t.yearLine != null ? certStr_(t.yearLine) : d.yearLine, note: certStr_(t.note, 240), footer: t.footer != null ? certStr_(t.footer) : d.footer };
  CERT_ALL_KINDS.forEach(function (k) { o.titles[k] = certStr_((t.titles || {})[k], 90) || d.titles[k]; });
  // v5.23: العناوين القديمة («شهادة منتصف الترم») بتتحول للتصميم الجديد
  if (o.titles.mid === 'شهادة منتصف الترم') o.titles.mid = d.titles.mid;
  if (o.titles.final === 'شهادة نهاية الترم') o.titles.final = d.titles.final;
  o.nameLine = t.nameLine != null ? certStr_(t.nameLine, 80) : d.nameLine;
  if (o.nameLine === 'اسم {الطفل}: {الاسم}') o.nameLine = d.nameLine;   // v5.27.2
  var oldInfo = t.nameLine == null && t.info;   // v5.27: قالب قديم — الاسم بقى سطر لوحده والمربي في التوقيع بس
  o.info = (oldInfo ? t.info.filter(function (x) { var v = norm_((x || {}).value); return v.indexOf('{الاسم}') === -1 && v.indexOf('{المربي}') === -1; }) : (t.info || d.info)).slice(0, 4).map(function (x) { return { label: certStr_((x || {}).label, 40), value: certStr_((x || {}).value, 60) }; }).filter(function (x) { return x.label || x.value; });
  o.tables = { quran: certStr_((t.tables || {}).quran, 40) || d.tables.quran, content: certStr_((t.tables || {}).content, 40) || d.tables.content };
  o.boxes = d.boxes.map(function (b) { var x = (t.boxes || []).filter(function (y) { return y && y.key === b.key; })[0] || {};
    return { key: b.key, label: certStr_(x.label, 40) || b.label, show: x.show === undefined ? true : !!x.show }; });
  var seen = {};
  o.extra = (t.extra || []).filter(function (x) { return x && norm_(x.label); }).slice(0, 4).map(function (x, i) {
    var key = /^x\d+$/.test(norm_(x.key)) && !seen[x.key] ? norm_(x.key) : ''; if (!key) { var n = 1; while (seen['x' + n]) n++; key = 'x' + n; } seen[key] = 1;
    var kinds = (x.kinds || CERT_ALL_KINDS).filter(function (k) { return CERT_ALL_KINDS.indexOf(k) !== -1; });
    return { key: key, label: certStr_(x.label, 40), type: x.type === 'text' ? 'text' : 'student', text: certStr_(x.text, 80), kinds: kinds.length ? kinds : CERT_ALL_KINDS.slice() }; });
  var sg = function (a, b) { a = a || {}; return { label: a.label != null ? certStr_(a.label, 50) : b.label, name: a.name != null ? certStr_(a.name, 50) : b.name }; };
  o.sig1 = sg(t.sig1, d.sig1); o.sig2 = sg(t.sig2, d.sig2);
  o.details = { content: !!(t.details && t.details.content), quran: !!(t.details && t.details.quran) };   // v5.15: تفاصيل التقييم معيار معيار
  o.design = {}; CERT_ALL_KINDS.forEach(function (k) { var v = norm_((t.design || {})[k]); if (CERT_DESIGNS_.indexOf(v) !== -1) o.design[k] = v; });   // v7.5
  if (!o.boxes.some(function (b) { return b.show; }) && !o.extra.length) throw new Error('لازم تسيب خانة تقدير واحدة على الأقل');
  return o;
}
function certTplOf_(section) {
  var r = find_(T.certTpl, function (x) { return x.section === section; });
  try { return certCleanTpl_(r ? JSON.parse(norm_(r.tpl)) : null, section); } catch (e) { return certCleanTpl_(null, section); }
}
function termNo_(name) { var m = norm_(name).match(/الأول|الاول|الثاني|التاني|الثالث|التالت|الصيفي/), fix = { 'الاول': 'الأول', 'التاني': 'الثاني', 'التالت': 'الثالث' }; return m ? fix[m[0]] || m[0] : norm_(name); }
function certTplFor_(section, term) { return JSON.parse(JSON.stringify(certTplOf_(section)).split('{الفصل}').join(JSON.stringify(termNo_(term.name)).slice(1, -1))); }   // v7.6.1
function certTpl(code, section) {
  var u = need_(code);
  if (!canCert_(u)) throw new Error('الشهادات للإدارة والمنسقين');
  return { section: section, tpl: certTplOf_(section), def: certDefaultTpl_(section), canEdit: isAdmin_(u), cols: certSampleCols_(section) };
}
// v5.25.1: معاينة القالب بخانات المحتوى الحقيقية (من آخر ميد / فاينال للقسم في الترم الحالي)
function certSampleCols_(section) {
  var out = {};
  Object.keys(CERT_KINDS).forEach(function (k) {
    var best = null;
    rows_(T.classes).forEach(function (c) {
      if (classSection_(c) !== section) return;
      var term = currentTerm_(c.program); if (!term) return;
      var a = certAsmt_(term, c, CERT_KINDS[k].asmt); if (a && (!best || (asDate_(a.date) || 0) > (asDate_(best.date) || 0))) best = a;
    });
    out[k] = best ? certCols_(best) : [];
    if (!best) { var xc = rows_(T.classes).filter(function (c) { return classSection_(c) === section; })[0]; if (xc) out[k] = certExamCols_(examTpl_(xc, CERT_KINDS[k].exam)); }   // v6.7
  });
  return out;
}
function certTplSave(code, section, tpl) {
  var u = needAdmin_(code);
  section = norm_(section);
  if (!find_(T.sections, function (s) { return s.code === section; })) throw new Error('القسم مش موجود');
  var clean = tpl === null ? null : certCleanTpl_(tpl, section);
  var row = find_(T.certTpl, function (x) { return x.section === section; });
  var o = { section: section, tpl: clean ? JSON.stringify(clean) : '', time: new Date(), by: u.name };
  if (row) { o._r = row._r; update_(T.certTpl, o); } else append_(T.certTpl, [o]);
  audit_(u.name, 'قالب_الشهادات', section, clean ? 'تعديل' : 'رجوع للأصلي', '', '');
  return { tpl: certTplOf_(section) };
}
function certValsSave(code, clsName, kind, rows) {
  var u = need_(code);
  if (!canCert_(u)) throw new Error('الشهادات للإدارة والمنسقين');
  var c = classByName_(clsName);
  if (!c || !inScope_(u, c)) throw new Error('المجموعة دي مش ضمن صلاحياتك');
  if (CERT_ALL_KINDS.indexOf(kind) === -1) throw new Error('نوع الشهادة غلط');
  var term = currentTerm_(c.program); if (!term) throw new Error(noTermMsg_(c.program));
  var tpl = certTplOf_(programOf_(c.program).section), fields = {};
  tpl.extra.forEach(function (x) { if (x.type === 'student' && x.kinds.indexOf(kind) !== -1) fields[x.key] = x; });
  var roster = {}; rosterAll_(term, c.name).forEach(function (s) { roster[s.code] = s; });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var have = {}; rows_(T.certVals).forEach(function (r) { if (r.term === term.code && r.cls === c.name && r.kind === kind) have[r.student + '|' + r.field] = r; });
    var add = [], n = 0;
    (rows || []).forEach(function (r) {
      var st = roster[norm_(r.student)], f = fields[norm_(r.field)]; if (!st || !f) return;
      var v = certStr_(r.value, 80), old = have[st.code + '|' + f.key];
      if (old) { if (norm_(old.value) !== v) { old.value = v; old.by = u.name; old.time = new Date(); update_(T.certVals, old); n++; } }
      else if (v) { add.push({ term: term.code, cls: c.name, student: st.code, studentName: st.name, kind: kind, field: f.key, value: v, by: u.name, time: new Date() }); n++; }
    });
    if (add.length) append_(T.certVals, add);
    return { saved: n };
  } finally { lock.releaseLock(); }
}

function canCert_(u) { return isAdmin_(u) || has_(u, [R_.gm, R_.bm, R_.coord, R_.academic]); }
function certCfg_(key) {
  var row = find_(T.config, function (r) { return r.key === key; });
  if (row && num_(row.value) !== null) return num_(row.value);
  for (var i = 0; i < CERT_CONFIG.length; i++) if (CERT_CONFIG[i][0] === key) return CERT_CONFIG[i][1];
  return null;
}
function certGrade_(pct) {
  if (pct === null || pct === undefined || pct === '') return '';
  pct = Math.round(pct);
  if (pct >= certCfg_('certA')) return 'A';
  if (pct >= certCfg_('certB')) return 'B';
  if (pct >= certCfg_('certC')) return 'C';
  return 'D';
}
function certAvg_(xs) { xs = xs.filter(function (x) { return x !== null && x !== undefined; }); return xs.length ? avg_(xs) : null; }
function certYear_(term) {
  if (!term || !term.start) return '';
  var y = term.start.getFullYear(), m = term.start.getMonth();
  return m >= 7 ? y + '/' + (y + 1) : (y - 1) + '/' + y;
}

// التقييم العام اللي بيتاخد منه المنهج: آخر تقييم من النوع ده للترم والمجموعة
// v5.47: لو فيه أكتر من تقييم من نفس النوع (مثلًا المحتوى في ح12 والقرآن في ح13) بيتدمجوا في تقييم واحد للشهادة
function certAsmt_(term, c, kind) {
  var list = rows_(T.asmt).filter(function (r) { return r.term === term.code && r.kind === kind; }).map(asmtDef_)
    .filter(function (a) { return asmtClasses_(a).some(function (x) { return x.name === c.name; }); });
  if (!list.length) return null;
  if (list.length === 1) return list[0];
  var last = list[list.length - 1], m = {};
  Object.keys(last).forEach(function (k) { m[k] = last[k]; });
  m.parts = list; m.ids = list.map(function (a) { return a.id; });
  m.name = list.map(function (a) { return a.name; }).join(' + ');
  m.domains = [];
  list.forEach(function (a) {
    a.domains.forEach(function (d) {
      var o = {}; Object.keys(d).forEach(function (k) { o[k] = d[k]; });
      if (num_(o.min) === null || num_(o.max) === null) { o.min = a.min; o.max = a.max; o.labels = (a.labels || []).slice(); }   // كل بند بسلّم تقييمه
      m.domains.push(o);
    });
  });
  return m;
}
// v5.47: درجات الطلاب في تقييم الشهادة — ولو مدموج: المحتوى من تقييمه والقرآن من تقييمه
function certScores_(a, clsName) {
  var out = {};
  if (!a) return out;
  if (!a.ids) { rows_(T.asmtScores).forEach(function (s) { if (s.asmt === a.id && s.cls === clsName) out[s.student] = s; }); return out; }
  var by = {};
  rows_(T.asmtScores).forEach(function (s) { if (s.cls === clsName && a.ids.indexOf(s.asmt) !== -1) (by[s.student] = by[s.student] || {})[s.asmt] = s; });
  Object.keys(by).forEach(function (st) {
    var rs = a.ids.map(function (id) { return by[st][id]; }).filter(Boolean);
    var data = {}, pctC = '', pctQ = '', here = false, allIn = rs.length === a.ids.length, done = true;
    rs.forEach(function (s) {
      if (s.att && s.att !== 'حاضر') return;
      here = true;
      var d = jparse_(s.data, {}); Object.keys(d).forEach(function (k) { data[k] = d[k]; });
      if (num_(s.pctC) !== null) pctC = s.pctC;
      if (num_(s.pctQ) !== null) pctQ = s.pctQ;
      if (s.complete !== 'نعم') done = false;
    });
    // غاب عن جزء واحد = «مكتمل» من غير درجة الجزء ده → N فيه بس • الجزء اللي لسه ما اترصدش = فاضي (مستني)
    out[st] = { student: st, att: here ? 'حاضر' : (rs[0].att || 'غائب'), data: JSON.stringify(data), pctC: pctC, pctQ: pctQ, pct: '',
                complete: allIn && done ? 'نعم' : '' };
  });
  return out;
}
// نتيجة جزء واحد (ميد أو فاينال) لطالب: { quran, content, overall } كل واحد { pct, att }
function certPart_(term, c, k, student, asmtScores, a, ql) {
  var K = CERT_KINDS[k], out = { quran: null, content: null, absent: false };
  var ex = rows_(T.exams).filter(function (r) { return r.term === term.code && r.exam === K.exam && r.student === student; }).pop();
  if (ex) {
    if (ex.att && ex.att !== 'حاضر') { out.quranAtt = ex.att; if (!a && examTpl_(c, K.exam).qMax) out.contentAtt = ex.att; }   // v6.7
    else {
      if (num_(ex.qMax)) { var eq = examParts_(ex).questions; if (eq !== null) out.content = Math.round(eq / 5 * 100); }
      var qp = examParts_(ex).quran; if (qp !== null) out.quran = Math.round(qp / 5 * 100); }
  }
  var s = asmtScores[student];
  if (s) {
    if (s.att && s.att !== 'حاضر') { out.contentAtt = s.att;
      if (!ex && out.quran === null && a && a.domains.some(function (d) { return dGroup_(d) === 'quran'; })) out.quranAtt = s.att; }   // v5.23: غاب عن التقييم كله
    else {
      var pc = num_(s.pctC), pq = num_(s.pctQ), p = num_(s.pct);
      var xc = pc !== null ? pc : (pq === null ? p : null); if (xc !== null || !(ex && num_(ex.qMax))) out.content = xc;
      if (out.quran === null && pq !== null && !out.quranAtt) out.quran = pq;
      // v5.35: حضر بس قسم كامل فاضي (مكتمل) = غاب عن القسم ده → N، والتقدير العام N
      if (s.complete === 'نعم' && a) {
        var sa = ql === undefined ? a : asmtFor_(a, ql), hasG = function (g) { return sa.domains.some(function (d) { return dGroup_(d) === g; }); };
        if (pc === null && pq !== null && hasG('content')) { out.content = null; out.contentAtt = 'غائب'; out.skipped = true; }
        if (pq === null && out.quran === null && !ex && pc !== null && hasG('quran')) { out.quranAtt = 'غائب'; out.skipped = true; }
      }
    }
  }
  out.overall = out.skipped ? null : certAvg_([out.quran, out.content]);
  return out;
}
function certView_(p) {
  var g = function (v, att) { return v !== null && v !== undefined ? certGrade_(v) : (att ? CERT_ABSENT : ''); };
  // v5.24.1: الطفل اللي ما اتقيّمش خالص (غاب عن الامتحان كله) ما بتطلعلوش شهادة لحد ما يمتحن — N بس للجزء اللي مالوش درجة
  var has = function (v) { return v !== null && v !== undefined; };
  if (!has(p.quran) && !has(p.content)) return { quran: '', content: '', overall: '', none: !!(p.quranAtt || p.contentAtt) };
  return { quran: g(p.quran, p.quranAtt), content: g(p.content, p.contentAtt), overall: has(p.overall) ? certGrade_(p.overall) : (p.skipped ? CERT_ABSENT : '') };
}

function certClasses(code) {
  var u = need_(code);
  if (!canCert_(u)) throw new Error('الشهادات للإدارة والمنسقين');
  var asm = {}; rows_(T.asmt).forEach(function (r) { asm[r.term] = true; });
  return rows_(T.classes).filter(function (c) { var t = inScope_(u, c) ? currentTerm_(c.program) : null; return t && clsShown_(c) && (!t.small || t.mid || t.final || asm[t.code]); }).map(function (c) {   // v7.7
    var p = programOf_(c.program), t = currentTerm_(c.program);
    return { name: c.name, branch: c.branch, program: p.name, section: p.section, term: t.name, level: c.level };
  });
}
function certData(code, clsName) {
  var u = need_(code);
  if (!canCert_(u)) throw new Error('الشهادات للإدارة والمنسقين');
  var c = classByName_(clsName);
  if (!c || !inScope_(u, c)) throw new Error('المجموعة دي مش ضمن صلاحياتك');
  var term = currentTerm_(c.program);
  if (!term) throw new Error(noTermMsg_(c.program));
  var prog = programOf_(c.program), sec = sectionOf_(prog.section), users = {}, ugen = {};
  rows_(T.users).forEach(function (x) { users[x.code] = x.name; ugen[x.code] = norm_(x.gender); });
  var sgen = {}, smail = {}; rows_(T.students).forEach(function (x) { sgen[x.code] = norm_(x.gender); smail[x.code] = norm_(x.pemail); });
  // v5.28: الطالب/الطالبة من نوع الطفل، والمربي/المربية من نوع المربي — ولو مش متسجل: من اسم المجموعة (بنات / بنين) وإلا «/ة»
  var byName = /بنات/.test(c.name) ? true : (/بنين|ولاد/.test(c.name) ? false : null);
  var gOf = function (v, f, m) { return v === f ? true : v === m ? false : byName; };
  var src = {}, scores = {}, asm = {}, cols = {}, dates = {}, auto = {}, setD = {};
  Object.keys(CERT_KINDS).forEach(function (k) {
    var a = certAsmt_(term, c, CERT_KINDS[k].asmt); src[k] = a ? a.name : ''; asm[k] = a;
    cols[k] = a ? certCols_(a) : [];
    var xd = null;   // v6.7: من غير تقييم عام — الشهادة من اختبار الميد / الفاينال نفسه
    if (!a) {
      var xs = rows_(T.exams).filter(function (r) { return r.term === term.code && r.cls === c.name && r.exam === CERT_KINDS[k].exam && num_(r.qMax); });
      cols[k] = certExamCols_(examTpl_(c, CERT_KINDS[k].exam));
      if (xs.length) { src[k] = 'اختبار ' + CERT_KINDS[k].exam; xd = xs[xs.length - 1].time; }
    }
    // v5.27: تاريخ الشهادة = اللي اتحدد للمجموعة، وإلا يوم حلقة التقييم للمجموعة دي (سبت / خميس)، وإلا تاريخ التقييم
    var sd = a && num_(a.session) ? sessionDate_(term, c, Number(a.session)) : null;
    auto[k] = sd ? norm_(sd.date) : (a ? norm_(a.date) : (xd ? norm_(xd) : ''));
    var ov = find_(T.certVals, function (r) { return r.term === term.code && r.cls === c.name && r.student === '*' && r.kind === k && r.field === 'date'; });
    setD[k] = ov ? norm_(ov.value) : '';
    dates[k] = setD[k] || auto[k];
    scores[k] = certScores_(a, c.name);   // v5.47
  });
  var students = rosterAll_(term, c.name).map(function (st) {
    var mid = certPart_(term, c, 'mid', st.code, scores.mid, asm.mid, st.quran), fin = certPart_(term, c, 'final', st.code, scores.final, asm.final, st.quran);
    var all = { quran: certAvg_([mid.quran, fin.quran]), content: certAvg_([mid.content, fin.content]) };
    all.overall = certAvg_([all.quran, all.content]);
    var det = { mid: certDetails_(term, 'mid', st.code, asm.mid, scores.mid[st.code]), final: certDetails_(term, 'final', st.code, asm.final, scores.final[st.code]) };
    det.all = det.final.content.length || det.final.quran.length ? det.final : det.mid;
    var tab = { mid: certTable_(term, 'mid', st, asm.mid, scores.mid[st.code], mid), final: certTable_(term, 'final', st, asm.final, scores.final[st.code], fin) };
    return { code: st.code, name: st.name, g: gOf(sgen[st.code], 'بنت', 'ولد'), pemail: smail[st.code] || '', quranLevel: st.quran || '', mid: certView_(mid), final: certView_(fin), all: certView_(all), det: det, tab: tab };
  });
  return { cls: c.name, branch: c.branch, level: c.level, program: prog.name, section: prog.section, sectionName: sec.name,
           term: term.name, year: certYear_(term), coach: users[c.coach] || '', assistant: users[c.assistant] || '',
           girls: byName, coachG: gOf(ugen[c.coach], 'أنثى', 'ذكر'),
           sources: src, bands: [certCfg_('certA'), certCfg_('certB'), certCfg_('certC')], students: students, cols: cols, dates: dates, dateAuto: auto, dateSet: setD,
           tpl: certTplFor_(prog.section, term), vals: certVals_(term, c), canEditTpl: isAdmin_(u) };
}
// v5.15: تفاصيل التقييم — اسم كل معيار ومستوى الطالب فيه بالكلام (من غير أرقام)
function certDetails_(term, k, student, a, score) {
  var out = { content: [], quran: [] };
  if (a && score && (!score.att || score.att === 'حاضر')) {
    var data = jparse_(score.data, {});
    a.domains.forEach(function (d) {
      var x = data[d.k]; if (!x || x.v === undefined || x.v === null || x.v === '') return;
      var S = dScale_(a, d), lab = (S.labels || a.labels || [])[Math.floor(Number(x.v)) - S.min];
      lab = String(lab || '').split(' — ')[0].replace(/\s*\(\d+%\)/, '');   // v5.18: الكلمة بس من غير الوصف أو النسبة
      (dGroup_(d) === 'quran' ? out.quran : out.content).push({ n: dTitle_(d), l: lab || certGrade_((Number(x.v) - S.min) / Math.max(1, S.max - S.min) * 100) });
    });
  }
  var ex = rows_(T.exams).filter(function (r) { return r.term === term.code && r.exam === CERT_KINDS[k].exam && r.student === student; }).pop();
  var ht = ex && (!ex.att || ex.att === 'حاضر') ? quranHT_(ex) : null;   // v6.7
  if (!out.quran.length && ht) [['hifz', 'الحفظ'], ['tajweed', 'التجويد']].forEach(function (q) { if (ht[q[0]] !== null) out.quran.push({ n: q[1], l: certGrade_(ht[q[0]]) }); });
  else if (!out.quran.length && ex && (!ex.att || ex.att === 'حاضر')) [['hifz', 'الحفظ'], ['tajweed', 'التجويد'], ['maani', 'المعاني']].forEach(function (q) {
    var v = num_(ex[q[0]]); if (v !== null) out.quran.push({ n: q[1], l: certGrade_(v / 5 * 100) });
  });
  return out;
}
// v5.23: جدول الشهادة (ميد / فاينال)
// القرآن: الحفظ والتجويد والمعاني (كل بنود الحفظ في الأسئلة كلها مع بعض، وكذلك التجويد والمعاني) + التقدير
// المحتوى: بنود المحتوى في التقييم (اللي ظاهرة في الشهادة، باسمها في الشهادة) — كل بند بحرفه
var CERT_Q = [['hifz', /حفظ|تسميع/], ['tajweed', /تجويد|نطق|تلاوة/], ['maani', /معان|معنى|فهم/]];
// v5.29: بنود المحتوى اللي ليها نفس «اسمه في الشهادة» بتتجمع في خانة واحدة (متوسط البنود)
function certCols_(a) {
  var out = [], by = {};
  a.domains.filter(function (d) { return dGroup_(d) !== 'quran' && !d.ch; }).forEach(function (d) {
    var label = norm_(d.cl) || d.name;
    if (by[label]) { by[label].ks.push(d.k); return; }
    by[label] = { k: d.k, label: label, ks: [d.k] }; out.push(by[label]);
  });
  return out;
}
// v6.7: خانات خُلُق القرآن في الشهادة من أسئلة الاختبار (كل سؤال بحرفه)
var CERT_XQ = ['السؤال الأول', 'السؤال الثاني', 'السؤال الثالث', 'السؤال الرابع'];
function certExamCols_(tpl) {
  if (!tpl || !tpl.qMax) return [];
  return CERT_XQ.slice(0, tpl.questions).map(function (l, i) { return { k: 'xq' + (i + 1), label: l, ks: [] }; });
}
function certXLetter_(v, max) { v = num_(v); return v === null ? '' : max === 4 ? 'NDCBA'.charAt(v) : certGrade_(v / max * 100); }
function certPctOf_(a, ds, data) {
  var w = 0, got = 0, pts = asmtHasPts_(a);   // v5.32: من غير أوزان = مجموع الدرجات ÷ مجموع النهايات
  ds.forEach(function (d) { var x = data[d.k], v = x ? num_(x.v) : null; if (v === null) return; var S = dScale_(a, d), wt = num_(d.w) || 1;
    if (pts) { w += wt; got += wt * v / Math.max(1, S.max); } else { w += S.max; got += v; } });
  return w ? got / w * 100 : null;
}
function certStep_(p) { return Math.max(0, Math.min(4, Math.round(p / 25))); }
function certTable_(term, k, st, a, score, part) {
  var out = { quran: {}, content: {}, absent: false, st: { quran: {}, content: {} } };   // v7.5: st = الخطوة من 4 لكل بند (لشكل «خطوات النمو»)
  var qAbs = part.quranAtt, cAbs = part.contentAtt;
  // القرآن من «سجل_الاختبارات» لو موجود
  var ex = rows_(T.exams).filter(function (r) { return r.term === term.code && r.exam === CERT_KINDS[k].exam && r.student === st.code; }).pop();
  var ht = ex && (!ex.att || ex.att === 'حاضر') ? quranHT_(ex) : null;   // v6.7: دار
  if (quranSpec_(ex ? ex.rMax : '').length || (!a && examTpl_(classByName_(ex ? ex.cls : '') || {}, CERT_KINDS[k].exam).quranQs)) out.noMaani = true;
  if (ht) ['hifz', 'tajweed'].forEach(function (q) { if (ht[q] !== null) { out.quran[q] = certGrade_(ht[q]); out.st.quran[q] = certStep_(ht[q]); } });
  if (ex && num_(ex.qMax) && (!ex.att || ex.att === 'حاضر')) CERT_XQ.forEach(function (l, i) { var L = certXLetter_(ex['q' + (i + 1)], num_(ex.qMax)); if (L) { out.content['xq' + (i + 1)] = L; out.st.content['xq' + (i + 1)] = certStep_(num_(ex['q' + (i + 1)]) / num_(ex.qMax) * 100); } });
  if (!ht && ex && (!ex.att || ex.att === 'حاضر')) CERT_Q.forEach(function (q) { var v = num_(ex[q[0]]); if (v !== null) { out.quran[q[0]] = certGrade_(v / 5 * 100); out.st.quran[q[0]] = certStep_(v / 5 * 100); } });
  if (a && score && (!score.att || score.att === 'حاضر')) {
    var data = jparse_(score.data, {}), sa = asmtFor_(a, st.quran);
    var qd = sa.domains.filter(function (d) { return dGroup_(d) === 'quran'; });
    if (!Object.keys(out.quran).length) CERT_Q.forEach(function (q) {
      var p = certPctOf_(sa, qd.filter(function (d) { return q[1].test(d.name); }), data); if (p !== null) { out.quran[q[0]] = certGrade_(p); out.st.quran[q[0]] = certStep_(p); } });
    certCols_(a).forEach(function (cc) { var ds = a.domains.filter(function (x) { return cc.ks.indexOf(x.k) !== -1; }); var p = certPctOf_(a, ds, data); out.content[cc.k] = p === null ? '' : certGrade_(p); if (p !== null) out.st.content[cc.k] = certStep_(p); });
  } else if (a && score && score.att && score.att !== 'حاضر') { cAbs = cAbs || score.att; }
  var abs = function (o, keys) { keys.forEach(function (x) { if (!o[x]) o[x] = CERT_ABSENT; }); };
  if (qAbs) abs(out.quran, CERT_Q.map(function (q) { return q[0]; }).concat(['overall']));
  if (cAbs && !a) abs(out.content, CERT_XQ.map(function (l, i) { return 'xq' + (i + 1); }));   // v6.7
  if (cAbs && a) abs(out.content, certCols_(a).map(function (cc) { return cc.k; }));
  out.quran.overall = part.quran !== null && part.quran !== undefined ? certGrade_(part.quran) : (qAbs ? CERT_ABSENT : '');
  out.contentOverall = part.content !== null && part.content !== undefined ? certGrade_(part.content) : (cAbs ? CERT_ABSENT : '');
  out.absent = !!(qAbs && cAbs);
  return out;
}
// v5.29: لزق إيميلات أولياء الأمور مرة واحدة (اسم الطفل + الإيميل) — بيطابق بالاسم جوه المجموعات اللي في نطاقك
function parentEmailsBulk(code, rows, dry) {
  var u = need_(code);
  if (!canCert_(u)) throw new Error('الشهادات للإدارة والمنسقين');
  if (!Array.isArray(rows) || !rows.length) throw new Error('مفيش بيانات');
  if (rows.length > 2000) throw new Error('كتير — قسّمهم');
  var idx = {};
  rows_(T.classes).filter(function (c) { return inScope_(u, c); }).forEach(function (c) {
    var term = currentTerm_(c.program); if (!term) return;
    classRoster_(term, c.name, 999).forEach(function (st) { var k = nameKey_(st.name); (idx[k] = idx[k] || []).push({ code: st.code, name: st.name, cls: c.name }); });
  });
  var res = { ok: [], notFound: [], twice: [], bad: [] }, plan = [];
  rows.forEach(function (r) {
    var nm = norm_(r && r.name), em;
    if (!nm) return;
    try { em = cleanEmails_(r.email); } catch (e) { res.bad.push({ name: nm, email: norm_(r.email) }); return; }
    if (!em) { res.bad.push({ name: nm, email: '' }); return; }
    var hit = idx[nameKey_(nm)] || [];
    var uniq = hit.filter(function (h, i) { return hit.map(function (x) { return x.code; }).indexOf(h.code) === i; });
    if (!uniq.length) res.notFound.push(nm);
    else if (uniq.length > 1) res.twice.push({ name: nm, classes: uniq.map(function (h) { return h.cls; }) });
    else { plan.push({ code: uniq[0].code, email: em }); res.ok.push({ name: uniq[0].name, cls: uniq[0].cls, email: em }); }
  });
  if (dry || !plan.length) return res;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    plan.forEach(function (p) { var st = find_(T.students, function (x) { return x.code === p.code; }); if (st) setCell_(T.students, st._r, 'pemail', p.email); });
    audit_(u.name, 'الطلاب', 'إيميلات أولياء الأمور', 'لزق', '', plan.length + ' طفل');
  } finally { lock.releaseLock(); }
  res.saved = plan.length;
  return res;
}
API_FUNCS.parentEmailsBulk = parentEmailsBulk;
// v5.27: تاريخ الشهادة لمجموعة (ميد / فاينال) — فاضي = يرجع تلقائي (يوم حلقة التقييم)
function certDateSave(code, clsName, kind, date) {
  var u = need_(code);
  if (!canCert_(u)) throw new Error('الشهادات للإدارة والمنسقين');
  var c = classByName_(clsName);
  if (!c || !inScope_(u, c)) throw new Error('المجموعة دي مش ضمن صلاحياتك');
  if (!CERT_KINDS[kind]) throw new Error('نوع الشهادة غلط');
  var term = currentTerm_(c.program); if (!term) throw new Error(noTermMsg_(c.program));
  var v = norm_(date);
  if (v && !(/^\d{4}-\d{2}-\d{2}$/.test(v) && parseDate_(v) && norm_(parseDate_(v)) === v)) throw new Error('التاريخ غلط');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var old = find_(T.certVals, function (r) { return r.term === term.code && r.cls === c.name && r.student === '*' && r.kind === kind && r.field === 'date'; });
    if (old) { old.value = v; old.by = u.name; old.time = new Date(); update_(T.certVals, old); }
    else if (v) append_(T.certVals, [{ term: term.code, cls: c.name, student: '*', studentName: 'تاريخ الشهادة', kind: kind, field: 'date', value: v, by: u.name, time: new Date() }]);
    audit_(u.name, 'بيانات_الشهادات', c.name, 'تاريخ ' + CERT_KIND_AR[kind], old ? norm_(old.value) : '', v || 'تلقائي');
  } finally { lock.releaseLock(); }
  return { status: 'ok' };
}
API_FUNCS.certDateSave = certDateSave;
// v7.5: شكل الشهادة لمجموعة (أو لكل مجموعات المنسق في نفس البرنامج) — فاضي = شكل القسم
function certDesignSave(code, clsName, kind, design, all) {
  var u = need_(code), c = classByName_(clsName); if (!canCert_(u)) throw new Error('الشهادات للإدارة والمنسقين');
  if (!c || !inScope_(u, c)) throw new Error('المجموعة دي مش ضمن صلاحياتك');
  if (CERT_ALL_KINDS.indexOf(kind) === -1) throw new Error('نوع الشهادة غلط');
  var v = norm_(design); if (v && CERT_DESIGNS_.indexOf(v) === -1) throw new Error('اختار شكل من القايمة');
  var term = currentTerm_(c.program); if (!term) throw new Error(noTermMsg_(c.program));
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var list = all ? rows_(T.classes).filter(function (x) { return x.program === c.program && inScope_(u, x); }).map(function (x) { return x.name; }) : [c.name], have = {}, add = [];
    rows_(T.certVals).forEach(function (r) { if (r.term === term.code && r.student === '*' && r.kind === kind && r.field === 'design') have[r.cls] = r; });
    list.forEach(function (n) { var old = have[n]; if (old) { if (norm_(old.value) !== v) { old.value = v; old.by = u.name; old.time = new Date(); update_(T.certVals, old); } }
      else if (v) add.push({ term: term.code, cls: n, student: '*', studentName: 'شكل الشهادة', kind: kind, field: 'design', value: v, by: u.name, time: new Date() }); });
    if (add.length) append_(T.certVals, add);
    audit_(u.name, 'بيانات_الشهادات', all ? list.length + ' مجموعة' : c.name, 'شكل شهادة ' + CERT_KIND_AR[kind], '', v || 'شكل القسم');
    return { status: 'ok', count: list.length };
  } finally { lock.releaseLock(); }
}
API_FUNCS.certDesignSave = certDesignSave;
function certVals_(term, c) {
  var o = {};
  rows_(T.certVals).forEach(function (r) { if (r.term === term.code && r.cls === c.name) { var a = o[r.student] = o[r.student] || {}; (a[r.kind] = a[r.kind] || {})[r.field] = norm_(r.value); } });
  return o;
}
function migrate513_(ss) {   // v5.23: بيضيف كمان certA / certB / certC
  var have = {};
  rows_(T.config).forEach(function (r) { have[r.key] = true; });
  var add = CERT_CONFIG.filter(function (r) { return !have[r[0]]; }).map(function (r) { return { key: r[0], value: r[1], note: r[2] }; });
  if (add.length) append_(T.config, add);
  CACHE_ = {};
}

API_FUNCS.certClasses = certClasses; API_FUNCS.certData = certData; API_FUNCS.certTpl = certTpl; API_FUNCS.certTplSave = certTplSave; API_FUNCS.certValsSave = certValsSave;
(function () {
  var lg = API_FUNCS.login;
  API_FUNCS.login = function (code) {
    var r = lg(code);
    if (r && r.success) {
      var u = userByCode_(code);
      if (u && canCert_(u) && r.views.indexOf('cert') === -1) { var i = r.views.indexOf('meet'); if (i === -1) i = r.views.indexOf('asmt'); r.views.splice(i === -1 ? r.views.length : i + 1, 0, 'cert'); }
    }
    return r;
  };
})();

// ======================================================================
//   v5.30: الدرجات بالحروف لكل المجموعات مرة واحدة (من غير ما تدخل مجموعة مجموعة)
//   قسم القرآن: القرآن بس • المنسقين والإدارة: القرآن والمحتوى
//   مجمّعة بالحرف (A / B / C / D / N) — جوه كل حرف بالمجموعة وبعدين بالاسم (مش ترتيب للطلاب)
// ======================================================================
var GB_ORDER = ['A', 'B', 'C', 'D', CERT_ABSENT, ''];
function certXName_(c, k) { return examTpl_(c, CERT_KINDS[k].exam).qMax ? 'اختبار ' + CERT_KINDS[k].exam : ''; }   // v6.7
function gradeBoard(code, kind) {
  var u = need_(code), full = canCert_(u), qOnly = !full && isQuranRole_(u);
  if (!full && !qOnly) throw new Error('الصفحة دي لقسم القرآن والمنسقين والإدارة');
  kind = CERT_ALL_KINDS.indexOf(kind) === -1 ? 'mid' : kind;
  var users = usersByCode_(), cls = {}, rows = [], groups = [];
  rows_(T.classes).forEach(function (c) { cls[c.name] = c; });
  var enr = {};
  rows_(T.classes).forEach(function (c) {
    var term = currentTerm_(c.program);
    if (!term || !inScope_(u, c) || !clsShown_(c)) return;
    var asm = {}, scores = {};
    Object.keys(CERT_KINDS).forEach(function (k) {
      var a = certAsmt_(term, c, CERT_KINDS[k].asmt); asm[k] = a; scores[k] = certScores_(a, c.name);   // v5.47
    });
    if (!enr[term.code]) { enr[term.code] = {}; rows_(T.enroll).forEach(function (e) { if (e.term === term.code) enr[term.code][e.cls + '|' + e.student] = e; }); }
    var prog = programOf_(c.program), coach = users[c.coach] ? users[c.coach].name : '';
    groups.push({ name: c.name, branch: c.branch, program: prog.name, coach: coach, mid: asm.mid ? asm.mid.name : certXName_(c, 'mid'), final: asm.final ? asm.final.name : certXName_(c, 'final') });
    rosterAll_(term, c.name).forEach(function (st) {
      var mid = certPart_(term, c, 'mid', st.code, scores.mid, asm.mid, st.quran), fin = certPart_(term, c, 'final', st.code, scores.final, asm.final, st.quran), p;
      if (kind === 'all') { p = { quran: certAvg_([mid.quran, fin.quran]), content: certAvg_([mid.content, fin.content]),
                                  quranAtt: mid.quranAtt && fin.quranAtt, contentAtt: mid.contentAtt && fin.contentAtt }; }
      else p = kind === 'mid' ? mid : fin;
      var e = enr[term.code][c.name + '|' + st.code] || {}, qc = qRoute_(c, st.quran, e.quranClass), qx = cls[qc] || c;
      var g = function (v, att) { return v !== null && v !== undefined ? certGrade_(v) : (att ? CERT_ABSENT : ''); };
      var r = { code: st.code, name: st.name, cls: c.name, branch: c.branch, program: prog.name, coach: coach,
                level: st.quran || '', qcls: qc, qcoach: users[qx.coach] ? users[qx.coach].name : '', q: g(p.quran, p.quranAtt) };
      if (!qOnly) r.c = g(p.content, p.contentAtt);
      rows.push(r);
    });
  });
  return { kind: kind, quranOnly: qOnly, bands: [certCfg_('certA'), certCfg_('certB'), certCfg_('certC')], groups: groups, rows: rows };
}
API_FUNCS.gradeBoard = gradeBoard;

// ======================================================================
//   v5.38: «إزاي بنقيّم» — ورقة عامة للأهل (واحدة للمجموعة، مش لكل طفل)
//   بتتعمل تلقائي من تعريف التقييم نفسه: البنود، معنى كل مستوى، درجات القرآن، وحدود التقديرات
// ======================================================================
function certGuide(code, clsName, kind) {
  var u = need_(code);
  if (!canCert_(u)) throw new Error('الشهادات للإدارة والمنسقين');
  var c = classByName_(clsName); if (!c) throw new Error('المجموعة دي مش موجودة');
  if (!inScope_(u, c)) throw new Error('المجموعة دي مش ضمن صلاحياتك');
  var term = currentTerm_(c.program); if (!term) throw new Error(noTermMsg_(c.program));
  if (!CERT_KINDS[kind]) throw new Error('اختار الميد أو الفاينال');
  var a = certAsmt_(term, c, CERT_KINDS[kind].asmt);
  var xt = a ? null : examTpl_(c, CERT_KINDS[kind].exam);   // v6.7: دار — من نموذج الاختبار
  if (!a && !(xt && xt.qMax)) throw new Error('مفيش تقييم ' + (kind === 'mid' ? 'منتصف' : 'نهاية') + ' للمجموعة دي');
  if (!a) a = { name: 'اختبار ' + CERT_KINDS[kind].exam, domains: [] };
  var content = [], byLabel = {}, quran = [], byQ = {};
  a.domains.forEach(function (d) {
    var S = dScale_(a, d);
    if (dGroup_(d) === 'quran') {
      var qk = norm_(d.ql) || norm_(d.sec) || 'القرآن';
      if (!byQ[qk]) { byQ[qk] = { level: qk, items: [], total: 0 }; quran.push(byQ[qk]); }
      byQ[qk].items.push({ name: d.name, max: S.max, desc: norm_(d.desc) }); byQ[qk].total += S.max;
      return;
    }
    var lb = norm_(d.cl) || d.name;
    if (!byLabel[lb]) { byLabel[lb] = { label: lb, items: [] }; content.push(byLabel[lb]); }
    var levels = [];
    for (var v = S.min; v <= S.max; v++) levels.push({ v: v, name: norm_((S.labels || [])[v - S.min]), text: norm_((d.rub || [])[v - S.min]) });
    byLabel[lb].items.push({ name: d.name, desc: norm_(d.desc), min: S.min, max: S.max, levels: levels });
  });
  if (xt) {
    if (xt.scale && xt.questions) content.push({ label: 'خُلُق القرآن', items: [{ name: 'خُلُق القرآن', desc: '', min: 0, max: 4,
      levels: xt.scale.slice().reverse().map(function (x) { var i = x.d.indexOf(':'); return { v: x.v, name: x.l + (i > 0 ? ' — ' + x.d.slice(0, i) : ''), text: i > 0 ? norm_(x.d.slice(i + 1)) : x.d }; }) }] });
    var qp = xt.quranParts || [], sh = 0, st = 0; qp.forEach(function (x) { sh += x.h; st += x.t; });
    if (qp.length) quran.push({ level: 'القرآن', items: [{ name: 'الحفظ', max: sh, desc: '' }].concat(st ? [{ name: 'التجويد', max: st, desc: '' }] : []), total: sh + st });
  }
  var prog = programOf_(c.program), sec = sectionOf_(prog.section);
  return { kind: kind, asmt: a.name, program: prog.name, section: prog.section, sectionName: sec.name, term: term.name, year: certYear_(term),
           bands: [certCfg_('certA'), certCfg_('certB'), certCfg_('certC')], content: content, quran: quran, cls: c.name };
}
API_FUNCS.certGuide = certGuide;

// ======================================================================
//   v5.16: استمارة الزيارة الصفية (Class Visit Form) — للمنسق لمتابعة المربي والحلقة
//   واحدة للدار كله (دار مشكاة و Teens). 3 محاور: البيئة الصفية / الطلاب / المربي.
//   السلّم: 4 متميز، 3 جيد، 2 نام، 1 يحتاج إلى دعم، N/O لم تتم ملاحظته (مش بيدخل في المتوسط).
// ======================================================================
T.visitItems = { name: 'بنود_زيارة_الفصل', cols: [['section', 'المحور'], ['key', 'كود البند'], ['name', 'البند'], ['hint', 'التوضيح'], ['active', 'نشط']] };
var VISIT_KINDS = ['رسمية', 'دعم صفي', 'متابعة'];
var VISIT_SECTIONS = [['env', 'أولًا: البيئة الصفية'], ['stu', 'ثانيًا: الطلاب'], ['coach', 'ثالثًا: المربي']];
var VISIT_SCALE = [[4, 'متميز', 'الممارسة واضحة ومتقنة وتظهر بفعالية'], [3, 'جيد', 'الممارسة متحققة بالمستوى المتوقع'],
                   [2, 'نام', 'الممارسة متحققة جزئيًا وتحتاج إلى تحسين'], [1, 'يحتاج إلى دعم', 'الممارسة غائبة أو غير فعالة رغم وجود فرصة مناسبة'],
                   ['NO', 'لم تتم ملاحظته', 'لم تتوفر فرصة كافية للملاحظة']];
var VISIT_SEED = [
  ['env', 'e1', 'استخدام مصادر التعلم', 'حسية / قرآنية / فيديو ...'], ['env', 'e2', 'تنظيم الطاولات', 'يدعم التفاعل والأنشطة'],
  ['env', 'e3', 'مرونة الحركة', 'إمكانية تنوع أماكن العمل'], ['env', 'e4', 'مخرجات الطلاب على الحوائط', 'أعمال تعكس تعلمهم'],
  ['env', 'e5', 'وضوح المساحات', 'سهلة الاستخدام'], ['env', 'e6', 'سهولة الوصول للأدوات', 'يستخدمها الطلاب باستقلالية'],
  ['env', 'e7', 'تنظيم الخامات', 'منظمة وسهلة إعادتها'], ['env', 'e8', 'سلامة البيئة', 'آمنة ومناسبة لأعمار الطلاب'],
  ['env', 'e9', 'دعم الاستقلالية', 'البيئة تسمح باختيار الأدوات وتنفيذ المهام'],
  ['stu', 's1', 'الاندماج', 'انتباه، اهتمام، مبادرة'], ['stu', 's2', 'الاستفسار وطرح الأسئلة', 'طرح أسئلة واستكشاف'],
  ['stu', 's3', 'الحركة', 'مناسبة وتدعم النشاط'], ['stu', 's4', 'التفاعل بين الطلاب', 'تعاون ومناقشة إيجابية'],
  ['stu', 's5', 'الاستقلالية', 'محاولة الحل قبل طلب المساعدة'], ['stu', 's6', 'احترام الآخرين', 'استماع واحترام الآراء المختلفة'],
  ['stu', 's7', 'تحمل المسؤولية', 'الالتزام بالأدوات والمهام'], ['stu', 's8', 'الاستجابة للتحديات', 'محاولة متكررة والاستفادة من التوجيه'],
  ['coach', 'c1', 'التواصل والحضور', 'نبرة الصوت، توزيع النظرات، الحضور الفعال'], ['coach', 'c2', 'إتاحة المشاركة', 'فرص متوازنة وتشجيع التعبير'],
  ['coach', 'c3', 'تعزيز الانضباط', 'أساليب إيجابية واحترام الطلاب'], ['coach', 'c4', 'وضوح التعليمات', 'واضحة ومحددة ومتدرجة'],
  ['coach', 'c5', 'تقديم الدعم', 'مناسب ويشجع الاستقلالية'], ['coach', 'c6', 'جودة الأسئلة', 'مفتوحة وتشجع التفكير'],
  ['coach', 'c7', 'مراعاة الفروق الفردية', 'تعديل الدعم حسب احتياج الطلاب'], ['coach', 'c8', 'التحقق من التعلم', 'أسئلة، ملاحظة، مخرجات'],
  ['coach', 'c9', 'التفاعل العاطفي', 'بيئة آمنة ومحفزة'], ['coach', 'c10', 'إدارة الوقت', 'توزيع مناسب للأنشطة']
];
function visitItems_() {
  var secName = {}; VISIT_SECTIONS.forEach(function (x) { secName[x[1]] = x[0]; secName[x[0]] = x[0]; });
  return rows_(T.visitItems).filter(function (r) { return r.key && r.name && r.active !== 'لا'; })
    .map(function (r) { return { section: secName[r.section] || r.section, key: r.key, name: r.name, hint: r.hint || '' }; })
    .filter(function (r) { return VISIT_SECTIONS.some(function (x) { return x[0] === r.section; }); });
}
function visitAvg_(xs) { xs = xs.filter(function (v) { return typeof v === 'number'; }); return xs.length ? Math.round(avg_(xs) * 100) / 100 : ''; }
function visitList_(lines, n) { return (lines || []).map(function (x) { return norm_(x).slice(0, 300); }).filter(String).slice(0, n); }

function visitMeta(code) {
  var u = need_(code);
  if (!has_(u, FOLLOW_ROLES)) throw new Error('الزيارات للمنسقين والإدارة');
  return { kinds: VISIT_KINDS, sections: VISIT_SECTIONS, scale: visitScale_(), items: visitItems_() };
}
function saveVisit2(code, clsName, data) {
  var u = need_(code), c = needFollowEdit_(u, clsName);
  var term = currentTerm_(c.program);
  data = data || {};
  if (VISIT_KINDS.indexOf(data.kind) === -1) throw new Error('اختار نوع الزيارة');
  var coach = norm_(data.coach); if (!coach) throw new Error('اختار المربي');
  var items = visitItems_(), sc = data.scores || {}, out = {}, miss = [], by = { env: [], stu: [], coach: [] };
  items.forEach(function (it) {
    var x = sc[it.key] || {}, v = x.v === 'NO' ? 'NO' : Number(x.v);
    if (v !== 'NO' && !(v >= 1 && v <= 4)) { miss.push(it.name); return; }
    out[it.key] = { v: v }; var note = norm_(x.n).slice(0, 300); if (note) out[it.key].n = note;
    by[it.section].push(v);
  });
  if (miss.length) throw new Error('ناقص تقييم: ' + miss.slice(0, 4).join('، ') + (miss.length > 4 ? ' و' + (miss.length - 4) + ' كمان' : '') + ' — اختار درجة أو N/O');
  var plan = (data.plan || []).map(function (p) { return { action: norm_(p.action).slice(0, 200), support: norm_(p.support).slice(0, 200), date: norm_(p.date).slice(0, 10) }; })
    .filter(function (p) { return p.action || p.support; }).slice(0, 3);
  var dates = plan.map(function (p) { return p.date; }).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }).sort();
  var all = by.env.concat(by.stu, by.coach);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var n = 0; rows_(T.visits).forEach(function (r) { var m = norm_(r.id).match(/^V(\d+)$/); if (m) n = Math.max(n, Number(m[1])); });
    var row = { time: new Date(), coordCode: u.code, coordName: u.name, term: term ? term.code : '', cls: c.name, coach: coach, week: term ? weekNow_(term) : '',
                notes: '', id: 'V' + (n + 1), date: norm_(data.date) || norm_(today_()), kind: data.kind, stage: norm_(data.stage).slice(0, 80), topic: norm_(data.topic).slice(0, 120),
                nStudents: num_(data.nStudents) === null ? '' : num_(data.nStudents), from: norm_(data.from).slice(0, 5), to: norm_(data.to).slice(0, 5), scores: JSON.stringify(out),
                envAvg: visitAvg_(by.env), stuAvg: visitAvg_(by.stu), coachAvg: visitAvg_(by.coach), avg: visitAvg_(all),
                summary: norm_(data.summary).slice(0, 1500), strengths: JSON.stringify(visitList_(data.strengths, 3)), improve: JSON.stringify(visitList_(data.improve, 3)),
                plan: JSON.stringify(plan), followDate: dates[0] || '' };
    append_(T.visits, [row]);
    return { id: row.id, avg: row.avg };
  } finally { lock.releaseLock(); }
}
function visitView_(r, items) {
  if (!norm_(r.id)) return { id: 'r' + r._r, old: true, date: norm_(r.time).slice(0, 10), by: r.coordName, coach: r.coach, week: r.week, kind: 'زيارة قديمة',
    oldScores: VISIT_CRITERIA.map(function (k) { return [k[1], r[k[0]]]; }), summary: r.notes };
  return { id: r.id, date: norm_(r.date), by: r.coordName, coach: r.coach, week: r.week, kind: r.kind, stage: r.stage, topic: r.topic, nStudents: r.nStudents, from: visitTime_(r.from), to: visitTime_(r.to),
           scores: jparse_(r.scores, {}), avgs: { env: r.envAvg, stu: r.stuAvg, coach: r.coachAvg, all: r.avg }, summary: r.summary,
           strengths: jparse_(r.strengths, []), improve: jparse_(r.improve, []), plan: jparse_(r.plan, []), followDate: norm_(r.followDate), cls: r.cls };
}
function visitTime_(v) { return v instanceof Date ? Utilities.formatDate(v, tz_(), 'HH:mm') : norm_(v); }   // الشيت ممكن يحوّل «10:00» لوقت
function visitHistory(code, clsName) {
  var u = need_(code), c = needFollow_(u, clsName);
  return rows_(T.visits).filter(function (r) { return r.cls === c.name; }).map(function (r) { return visitView_(r); }).reverse();
}
function migrate516_(ss) {
  if (isEmpty_(T.visitItems)) append_(T.visitItems, VISIT_SEED.map(function (x) {
    var sec = VISIT_SECTIONS.filter(function (s) { return s[0] === x[0]; })[0][1];
    return { section: sec, key: x[1], name: x[2], hint: x[3], active: 'نعم' }; }));
  CACHE_ = {};
}
API_FUNCS.saveVisit = saveVisit2; API_FUNCS.visitMeta = visitMeta; API_FUNCS.visitHistory = visitHistory;

// ======================================================================
//   v5.19: متابعة المنسقين (للجودة) + إنذارات المربين
//   - المنسق (والهيد والإدارة) بيدّي المربي: تنبيه ← إنذار أول ← إنذار نهائي، والمربي بيشوفه ويأكّد إنه اطّلع
//   - الجودة بتتابع المنسقين بأرقام من السيستم وبتقيّمهم وقت ما تحب (بنود من الشيت، 1–4 + N/O)
//   - الجودة مشاهدة بس في المجموعات (مش بتعدّل في حاجة تخص الحلقات أو الطلاب)
// ======================================================================
T.warns = { name: 'إنذارات_المربين', cols: [['id', 'الرقم'], ['time', 'وقت التسجيل'], ['by', 'كود اللي سجّل'], ['byName', 'اللي سجّل'],
            ['term', 'الترم'], ['coach', 'كود المربي'], ['coachName', 'المربي'], ['cls', 'المجموعة'], ['level', 'الدرجة'], ['reason', 'السبب'],
            ['details', 'التفاصيل'], ['date', 'تاريخ الواقعة'], ['seen', 'المربي اطّلع'], ['seenNote', 'رد المربي'], ['status', 'الحالة']] };
T.coordItems = { name: 'بنود_تقييم_المنسق', cols: [['section', 'المحور'], ['key', 'كود البند'], ['name', 'البند'], ['hint', 'التوضيح'], ['active', 'نشط']] };
T.coordEval = { name: 'تقييم_المنسقين', cols: [['id', 'الرقم'], ['time', 'وقت التقييم'], ['by', 'كود اللي قيّم'], ['byName', 'اللي قيّم'],
                ['coord', 'كود المنسق'], ['coordName', 'المنسق'], ['from', 'من'], ['to', 'إلى'], ['scores', 'الدرجات (تفاصيل)'], ['avg', 'المتوسط'],
                ['metrics', 'أرقام الفترة'], ['strengths', 'نقاط القوة'], ['improve', 'أولويات التحسين'], ['plan', 'خطة المتابعة'], ['notes', 'ملاحظات']] };

var WARN_LEVELS = ['تنبيه', 'إنذار أول', 'إنذار نهائي'];
var WARN_REASONS = ['تأخير تسجيل الحلقات', 'مهام الحلقة ما اتعملتش', 'غياب عن المقرأة / الاجتماع', 'التأخير عن ميعاد الحلقة', 'التحضير', 'التعامل مع الطلاب', 'عدم تنفيذ خطة الدعم', 'أخرى'];
// v6.4: أسماء سلم الزيارة بتتغير من الإعدادات (دار: فعال جدًا / فعال / يحتاج للتطوير / غير مطابق للمعايير)
function visitScale_() {
  var L = String(cfg_('visitLabels') || '').split(/\s*[،,]\s*/).filter(Boolean);
  if (L.length !== 4) return VISIT_SCALE;
  return VISIT_SCALE.map(function (x, i) { return i < 4 ? [x[0], L[i], x[2]] : x; });
}
OPS_CONFIG.push(['stationScale', '', 'سلم خُلُق القرآن في الميد والفاينال: 5 أوصاف من A لـ N مفصولة بعلامة | (فاضي = وصف دليل التقييم)']);
OPS_CONFIG.push(['visitLabels', '', 'أسماء سلم الزيارة الصفية من 4 لـ 1 مفصولة بفاصلة (فاضي = متميز، جيد، نام، يحتاج إلى دعم)']);
var COORD_SCALE = VISIT_SCALE;   // 4 متميز … 1 يحتاج إلى دعم + N/O
var COORD_SEED = [
  ['أولًا: المتابعة الميدانية', 'f1', 'انتظام الزيارات الصفية', 'بيزور كل مجموعاته في الميعاد ومن غير ما مجموعة تتنسي'],
  ['أولًا: المتابعة الميدانية', 'f2', 'جودة استمارة الزيارة', 'ملاحظات وأدلة واضحة ونقاط قوة وأولويات تحسين'],
  ['أولًا: المتابعة الميدانية', 'f3', 'متابعة خطة الدعم بعد الزيارة', 'بيرجع للمربي في موعد المتابعة ويشوف اتنفذ إيه'],
  ['ثانيًا: متابعة المربيين', 'c1', 'متابعة تسجيل الحلقات', 'بيتابع المتأخرين في التسجيل أول بأول'],
  ['ثانيًا: متابعة المربيين', 'c2', 'متابعة مهام الحلقة', 'النيوزليتر والتشجيع واللينكات ما بتفضلش «لم يتم»'],
  ['ثانيًا: متابعة المربيين', 'c3', 'الإنذارات في وقتها وبسبب واضح', 'متدرّجة (تنبيه ← إنذار أول ← نهائي) وموثّقة بتفاصيل'],
  ['ثانيًا: متابعة المربيين', 'c4', 'دعم المربي بعد الإنذار', 'خطة تطوير أو تدريب أو متابعة، مش إنذار وبس'],
  ['ثالثًا: الطلاب والأهل', 's1', 'تأكيد الطلاب الجداد والانسحابات', 'في وقتها ومن غير ما حد يفضل «مستني تأكيد»'],
  ['ثالثًا: الطلاب والأهل', 's2', 'متابعة الحالات والشكاوى', 'المتابعات في مواعيدها والقفل بنتيجة'],
  ['رابعًا: التواصل والتقارير', 'r1', 'التواصل مع الإدارة والجودة', 'بيرفع المشاكل بدري وبيرد على ملاحظات الجودة'],
  ['رابعًا: التواصل والتقارير', 'r2', 'التقرير الشهري', 'في ميعاده وكامل']
];

// ---------- صلاحيات ----------
function isQualityOnly_(u) { return has_(u, [R_.quality]) && !has_(u, FOLLOW_ROLES.filter(function (r) { return r !== R_.quality; })); }
// تعديل في المجموعات (تقييم حلقة / إلغاء / تأكيد / انسحاب / زيارة): المتابعة ما عدا الجودة
function needFollowEdit_(u, clsName) {
  var c = needFollow_(u, clsName);
  if (isQualityOnly_(u)) throw new Error('الجودة بتتابع بس — التعديل في المجموعات للمنسق والإدارة');
  return c;
}
function canWarn_(u) { return isAdmin_(u) || has_(u, [R_.coord, R_.academic, R_.bm, R_.gm]); }
function canCoordBoard_(u) { return isAdmin_(u) || has_(u, [R_.quality, R_.gm, R_.bm]); }
function canEvalCoord_(u) { return isAdmin_(u) || has_(u, [R_.quality]); }
function userFromRow_(r) {
  return { code: r.code, name: r.name, roles: list_(r.roles), branch: list_(r.branch), section: list_(r.section), classes: list_(r.classes) };
}
// نطاق المنسق كمنسق بس (لو عنده دور أدمن أو مدير، أرقامه بتتحسب على فرعه/قسمه/مجموعاته مش على الكل)
function asCoord_(r) { var cu = userFromRow_(r); cu.roles = [R_.coord]; return cu; }

// ---------- الإنذارات ----------
function warnView_(r) {
  return { id: r.id, time: norm_(r.time), by: r.byName, coach: r.coach, coachName: r.coachName, cls: r.cls, level: r.level, reason: r.reason,
           details: r.details, date: norm_(r.date), seen: norm_(r.seen), seenNote: r.seenNote, status: r.status || 'ساري' };
}
function coachWarns_(coachCode, termCode) {
  return rows_(T.warns).filter(function (r) { return r.coach === coachCode && (!termCode || r.term === termCode) && r.status !== 'ملغي'; });
}
function nextWarnLevel_(list) {
  var top = -1; list.forEach(function (r) { top = Math.max(top, WARN_LEVELS.indexOf(r.level)); });
  return WARN_LEVELS[Math.min(top + 1, WARN_LEVELS.length - 1)];
}
// إنذارات مجموعة (للمنسق في صفحة المجموعة)
function classWarns(code, clsName) {
  var u = need_(code), c = needFollow_(u, clsName), term = currentTerm_(c.program), users = usersByCode_();
  var coaches = [c.coach, c.assistant].filter(String).map(function (k) {
    var list = coachWarns_(k, term ? term.code : '');
    return { code: k, name: users[k] ? users[k].name : k, next: nextWarnLevel_(list), list: list.map(warnView_).reverse() };
  });
  return { coaches: coaches, levels: WARN_LEVELS, reasons: WARN_REASONS, canWarn: canWarn_(u) && !(term && term.status !== 'حالي') };
}
function saveWarn(code, clsName, data) {
  var u = need_(code), c = needFollow_(u, clsName);
  if (!canWarn_(u)) throw new Error('الإنذارات للمنسق والهيد والإدارة');
  data = data || {};
  var coach = norm_(data.coach);
  if ([c.coach, c.assistant].indexOf(coach) === -1 || !coach) throw new Error('اختار مربي المجموعة');
  if (WARN_LEVELS.indexOf(data.level) === -1) throw new Error('اختار الدرجة');
  if (WARN_REASONS.indexOf(data.reason) === -1) throw new Error('اختار السبب');
  var details = norm_(data.details).slice(0, 1000);
  if (details.length < 5) throw new Error('اكتب التفاصيل (حصل إيه وإمتى)');
  var term = currentTerm_(c.program), cu = find_(T.users, function (x) { return x.code === coach; });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var n = 0; rows_(T.warns).forEach(function (r) { var m = norm_(r.id).match(/^W(\d+)$/); if (m) n = Math.max(n, Number(m[1])); });
    var row = { id: 'W' + (n + 1), time: new Date(), by: u.code, byName: u.name, term: term ? term.code : '', coach: coach, coachName: cu ? cu.name : coach,
                cls: c.name, level: data.level, reason: data.reason, details: details, date: norm_(data.date) || norm_(today_()), seen: '', seenNote: '', status: 'ساري' };
    append_(T.warns, [row]);
    audit_(u.name, 'إنذارات_المربين', row.id, 'إضافة', '', row.level + ' — ' + row.coachName);
    return { id: row.id };
  } finally { lock.releaseLock(); }
}
function cancelWarn(code, id, why) {
  var u = need_(code);
  if (!canWarn_(u)) throw new Error('للمنسق والهيد والإدارة');
  var r = find_(T.warns, function (x) { return x.id === norm_(id); }); if (!r) throw new Error('الإنذار مش موجود');
  var c = classByName_(r.cls); if (!c || !inScope_(u, c)) throw new Error('مش ضمن صلاحياتك');
  if (r.by !== u.code && !has_(u, [R_.gm, R_.bm, R_.admin])) throw new Error('اللي سجّل الإنذار أو الإدارة بس يلغوه');
  setCell_(T.warns, r._r, 'status', 'ملغي');
  audit_(u.name, 'إنذارات_المربين', r.id, 'إلغاء', r.level, norm_(why).slice(0, 200) || 'ملغي');
  return { status: 'ok' };
}
// المربي: إنذاراته + تأكيد الاطّلاع
function myWarns(code) {
  var u = need_(code);
  return rows_(T.warns).filter(function (r) { return r.coach === u.code && r.status !== 'ملغي'; }).map(warnView_).reverse();
}
function ackWarn(code, id, note) {
  var u = need_(code);
  var r = find_(T.warns, function (x) { return x.id === norm_(id) && x.coach === u.code; });
  if (!r) throw new Error('الإنذار مش موجود');
  if (!norm_(r.seen)) {
    r.seen = new Date(); r.seenNote = norm_(note).slice(0, 500);
    update_(T.warns, r);
  }
  return { status: 'ok' };
}

// ---------- متابعة المنسقين (أرقام من السيستم) ----------
function inRange_(d, from, to) { d = asDate_(d); if (!d) return false; d = startOfDay_(d); return (!from || d >= from) && (!to || d <= to); }
function coordMetrics_(cu, from, to) {
  var classes = rows_(T.classes).filter(function (c) { return currentTerm_(c.program) && inScope_(cu, c) && clsShown_(c); });
  var names = {}; classes.forEach(function (c) { names[c.name] = c; });
  var lim = config_('visitWeeks') * 7, last = {}, myVisits = [];
  rows_(T.visits).forEach(function (v) {
    if (!names[v.cls]) return;
    var d = asDate_(v.date || v.time); if (d && (!last[v.cls] || d > last[v.cls])) last[v.cls] = d;
    if (v.coordCode === cu.code && inRange_(v.date || v.time, from, to)) myVisits.push(v);
  });
  var notVisited = classes.filter(function (c) { var t = currentTerm_(c.program), d = last[c.name], since = sinceIn_(d, t.start); return since !== null && since > lim; }).map(function (c) { return c.name; });
  var followDue = myVisits.filter(function (v) { return norm_(v.followDate) && daysSince_(v.followDate) > 0; }).length;
  // تسجيل الحلقات في مجموعاته
  var logs = 0, onTime = 0, missing = 0, tasksOpen = 0;
  classes.forEach(function (c) {
    var t = currentTerm_(c.program), nowW = weekNow_(t);
    missing += sessionList_(t, c.name).filter(function (s) { return s.status === 'open' && s.week < nowW; }).length;
    classLogRows_(t, c.name).forEach(function (lg) {
      if (!inRange_(lg.date || lg.time, from, to)) return;
      logs++; if (lg.timing === 'في ميعاده') onTime++;
      if (taskUnreviewed_(lg) && daysSince_(lg.time) > config_('tasksDays')) tasksOpen++;   // v5.33: مهام ما راجعهاش في ميعادها
    });
  });
  // إنذارات اداها
  var warns = rows_(T.warns).filter(function (r) { return r.by === cu.code && r.status !== 'ملغي' && inRange_(r.time, from, to); });
  var byLevel = {}; WARN_LEVELS.forEach(function (l) { byLevel[l] = 0; }); warns.forEach(function (r) { byLevel[r.level] = (byLevel[r.level] || 0) + 1; });
  // طلاب مستنيين تأكيد في مجموعاته
  var pending = rows_(T.enroll).filter(function (e) { return names[e.cls] && e.status === PENDING && liveTerms_()[e.term]; }).length;
  // متابعات حالات فات ميعادها (اللي فتحها)
  var OD = cfg_('overdueDays'), casesLate = 0;
  KIND_ORDER.forEach(function (k) { rows_(T['case_' + k]).forEach(function (r) { var d = daysSince_(r.due); if (r.by === cu.code && r.status === OPEN && d !== null && d > OD) casesLate++; }); });
  var coachSet = {}; classes.forEach(function (c) { [c.coach, c.assistant].forEach(function (k) { if (k) coachSet[k] = 1; }); });
  // v5.45: مربيين في مجموعاته ما اتعملهمش تقييم منسق من coachEvalWeeks أسابيع
  var lastE = {}; rows_(T.coachEval).forEach(function (r) { var d = asDate_(r.time); if (d && (!lastE[r.coach] || d > lastE[r.coach])) lastE[r.coach] = d; });
  var t0 = null; classes.forEach(function (c) { var t = currentTerm_(c.program); if (t.start && (!t0 || t.start < t0)) t0 = t.start; });
  var users0 = {}; rows_(T.users).forEach(function (x) { users0[x.code] = x.name; });
  var notEvaluated = Object.keys(coachSet).filter(function (k) { var d = sinceIn_(lastE[k], t0); return d !== null && d > config_('coachEvalWeeks') * 7; })
    .map(function (k) { return users0[k] || k; });
  return { groups: classes.length, coaches: Object.keys(coachSet).length, visits: myVisits.length, notVisited: notVisited, notEvaluated: notEvaluated, followDue: followDue,
           logs: logs, onTimePct: logs ? Math.round(onTime / logs * 100) : null, missing: missing, tasksOpen: tasksOpen,
           warns: warns.length, warnsByLevel: byLevel, warnsUnseen: warns.filter(function (r) { return !norm_(r.seen); }).length,
           pending: pending, casesLate: casesLate };
}
function coordList_(u) {
  return rows_(T.users).filter(function (r) { return r.active !== 'لا' && list_(r.roles).indexOf(R_.coord) !== -1; }).map(asCoord_).filter(function (cu) {
    if (isAdmin_(u) || has_(u, [R_.gm]) && !u.branch.length && !u.section.length) return true;
    if (u.branch.length && cu.branch.length && !cu.branch.some(function (b) { return u.branch.indexOf(b) !== -1; })) return false;
    if (u.section.length && cu.section.length && !cu.section.some(function (s) { return u.section.indexOf(s) !== -1; })) return false;
    return true;
  });
}
function evalView_(r, items) {
  return { id: r.id, time: norm_(r.time), by: r.byName, coord: r.coord, coordName: r.coordName, from: norm_(r.from), to: norm_(r.to), scores: jparse_(r.scores, {}),
           avg: r.avg, metrics: jparse_(r.metrics, {}), strengths: jparse_(r.strengths, []), improve: jparse_(r.improve, []), plan: r.plan, notes: r.notes };
}
function coordBoard(code, from, to) {
  var u = need_(code);
  if (!canCoordBoard_(u)) throw new Error('متابعة المنسقين للجودة والإدارة');
  var f = parseDate_(norm_(from)), t = parseDate_(norm_(to));
  var evals = {}; rows_(T.coordEval).forEach(function (r) { evals[r.coord] = r; });
  var list = coordList_(u).map(function (cu) {
    var e = evals[cu.code];
    return { code: cu.code, name: cu.name, branch: cu.branch.join('، '), section: cu.section.join('، '), m: coordMetrics_(cu, f, t),
             lastEval: e ? { date: norm_(e.time).slice(0, 10), avg: e.avg, by: e.byName } : null };
  });
  return { list: list, from: norm_(from), to: norm_(to), canEval: canEvalCoord_(u) };
}
function coordDetail(code, coordCode, from, to) {
  var u = need_(code), self = u.code === norm_(coordCode);
  if (!canCoordBoard_(u) && !self) throw new Error('متابعة المنسقين للجودة والإدارة');
  var cu = self ? asCoord_(u._row || find_(T.users, function (x) { return x.code === u.code; })) : coordList_(u).filter(function (x) { return x.code === norm_(coordCode); })[0];
  if (!cu) throw new Error('المنسق ده مش ضمن صلاحياتك');
  var f = parseDate_(norm_(from)), t = parseDate_(norm_(to)), users = usersByCode_();
  var classes = rows_(T.classes).filter(function (c) { return currentTerm_(c.program) && inScope_(cu, c) && clsShown_(c); }).map(function (c) {
    return { name: c.name, coach: users[c.coach] ? users[c.coach].name : c.coach }; });
  var warns = rows_(T.warns).filter(function (r) { return r.by === cu.code && r.status !== 'ملغي'; }).map(warnView_).reverse();
  var visits = rows_(T.visits).filter(function (v) { return v.coordCode === cu.code; }).map(function (v) {
    return { date: norm_(v.date || v.time).slice(0, 10), cls: v.cls, coach: v.coach, kind: v.kind || 'زيارة قديمة', avg: v.avg, followDate: norm_(v.followDate) }; }).reverse();
  var evs = rows_(T.coordEval).filter(function (r) { return r.coord === cu.code; }).map(function (r) { return evalView_(r); }).reverse();
  return { code: cu.code, name: cu.name, m: coordMetrics_(cu, f, t), classes: classes, warns: warns, visits: visits.slice(0, 30), evals: evs,
           canEval: canEvalCoord_(u) && !self, self: self };
}
function coordItems_() {
  return rows_(T.coordItems).filter(function (r) { return r.key && r.name && r.active !== 'لا'; }).map(function (r) { return { section: r.section, key: r.key, name: r.name, hint: r.hint || '' }; });
}
function coordEvalMeta(code) {
  var u = need_(code);
  if (!canEvalCoord_(u) && !canCoordBoard_(u) && !has_(u, [R_.coord])) throw new Error('تقييم المنسقين للجودة');
  var secs = []; coordItems_().forEach(function (i) { if (secs.indexOf(i.section) === -1) secs.push(i.section); });
  return { items: coordItems_(), sections: secs, scale: COORD_SCALE };
}
function saveCoordEval(code, coordCode, data) {
  var u = need_(code);
  if (!canEvalCoord_(u)) throw new Error('تقييم المنسقين للجودة');
  var cu = coordList_(u).filter(function (x) { return x.code === norm_(coordCode); })[0];
  if (!cu) throw new Error('المنسق ده مش ضمن صلاحياتك');
  data = data || {};
  var items = coordItems_(), sc = data.scores || {}, out = {}, miss = [], vals = [];
  items.forEach(function (it) {
    var x = sc[it.key] || {}, v = x.v === 'NO' ? 'NO' : Number(x.v);
    if (v !== 'NO' && !(v >= 1 && v <= 4)) { miss.push(it.name); return; }
    out[it.key] = { v: v }; var note = norm_(x.n).slice(0, 300); if (note) out[it.key].n = note;
    if (v !== 'NO') vals.push(v);
  });
  if (miss.length) throw new Error('ناقص تقييم: ' + miss.slice(0, 4).join('، ') + (miss.length > 4 ? ' و' + (miss.length - 4) + ' كمان' : '') + ' — اختار درجة أو N/O');
  var f = parseDate_(norm_(data.from)), t = parseDate_(norm_(data.to));
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var n = 0; rows_(T.coordEval).forEach(function (r) { var m = norm_(r.id).match(/^Q(\d+)$/); if (m) n = Math.max(n, Number(m[1])); });
    var row = { id: 'Q' + (n + 1), time: new Date(), by: u.code, byName: u.name, coord: cu.code, coordName: cu.name, from: norm_(data.from), to: norm_(data.to),
                scores: JSON.stringify(out), avg: vals.length ? Math.round(avg_(vals) * 100) / 100 : '', metrics: JSON.stringify(coordMetrics_(cu, f, t)),
                strengths: JSON.stringify(visitList_(data.strengths, 3)), improve: JSON.stringify(visitList_(data.improve, 3)),
                plan: norm_(data.plan).slice(0, 1000), notes: norm_(data.notes).slice(0, 1500) };
    append_(T.coordEval, [row]);
    return { id: row.id, avg: row.avg };
  } finally { lock.releaseLock(); }
}
function migrate519_(ss) {
  if (isEmpty_(T.coordItems)) append_(T.coordItems, COORD_SEED.map(function (x) { return { section: x[0], key: x[1], name: x[2], hint: x[3], active: 'نعم' }; }));
  CACHE_ = {};
}

// الدخول: المنسق بيشوف تقييماته، والجودة/الإدارة بيشوفوا «متابعة المنسقين» جوه ✅ الجودة
(function () {
  var lg = API_FUNCS.login;
  API_FUNCS.login = function (code) {
    var r = lg.apply(null, arguments);
    if (r && r.success) {
      var u = userByCode_(code);
      if (u) { r.qualityOnly = isQualityOnly_(u); r.coordBoard = canCoordBoard_(u); r.canWarn = canWarn_(u); r.isCoord = has_(u, [R_.coord]); r.userCode = u.code;
        r.myWarns = has_(u, [ROLES.coach]) ? coachWarns_(u.code).filter(function (w) { return !norm_(w.seen); }).length : 0; }
    }
    return r;
  };
})();
API_FUNCS.classWarns = classWarns; API_FUNCS.saveWarn = saveWarn; API_FUNCS.cancelWarn = cancelWarn; API_FUNCS.myWarns = myWarns; API_FUNCS.ackWarn = ackWarn;
API_FUNCS.coordBoard = coordBoard; API_FUNCS.coordDetail = coordDetail; API_FUNCS.coordEvalMeta = coordEvalMeta; API_FUNCS.saveCoordEval = saveCoordEval;

// ======================================================================
//   v5.20: المربي البديل
//   - المنسق (أو الهيد/الإدارة) بيحدد مربي بديل لحلقة معيّنة — من أي فرع
//   - البديل بيلاقيها في «مجموعاتي» ويفتح الحلقة على طول
//   - «🔁 أنا مربي بديل النهارده» لسه موجود، وبيعرض مجموعات كل الفروع
// ======================================================================
T.subs = { name: 'المربين_البدلاء', cols: [['id', 'الرقم'], ['time', 'وقت التسجيل'], ['by', 'كود اللي حدد'], ['byName', 'اللي حدد'], ['term', 'الترم'],
           ['cls', 'المجموعة'], ['session', 'الحلقة'], ['coach', 'كود البديل'], ['coachName', 'البديل'], ['reason', 'السبب'], ['status', 'الحالة'],
           // v6.4: تقييم البديل (شيت دار — 5 بنود: اتعمل / ما اتعملش)
           ['e1', 'تحضير الفصل'], ['e2', 'تطبيق الدرس'], ['e3', 'حضور المتعلمين'], ['e4', 'تقييم المتعلمين'], ['e5', 'التواصل مع المتغيبين'],
           ['evalBy', 'قيّمه'], ['evalScore', 'تقييم البديل %']] };
var SUB_EVAL = [['e1', 'تحضير الفصل'], ['e2', 'تطبيق الدرس'], ['e3', 'حضور المتعلمين'], ['e4', 'تقييم المتعلمين'], ['e5', 'التواصل مع المتغيبين']];

// v5.46: اعتذارات المربين — كل اعتذار عن حلقة بيتسجل هنا (بيتخصم من KPIs المربي)
//   «نزل بديل» بيتسجل لوحده مع تحديد البديل • «أونلاين بدل الحضور» = نص اعتذار • «المساعد غطّى لوحده»
T.apol = { name: 'اعتذارات_المربين', cols: [['id', 'الرقم'], ['time', 'وقت التسجيل'], ['by', 'كود اللي سجّل'], ['byName', 'اللي سجّل'], ['term', 'الترم'],
           ['cls', 'المجموعة'], ['session', 'الحلقة'], ['coach', 'كود المربي'], ['coachName', 'المربي'], ['kind', 'النوع'], ['reason', 'السبب'], ['sub', 'رقم البديل'], ['status', 'الحالة'],
           // v6.4: تفاصيل الاعتذار (شيت دار)
           ['notice', 'توقيت الاعتذار'], ['approved', 'موافقة المنسق'], ['action', 'الإجراء'], ['makeup', 'الحلقة التعويضية (المكان واليوم والتاريخ)'], ['parentsOk', 'موافقة أولياء الأمور %']] };
var APOL_OPTIONS = [
  ['apolNotice', 'قبل أسبوعين'], ['apolNotice', 'قبل أسبوع'], ['apolNotice', 'قبل 48 ساعة'], ['apolNotice', 'قبل 24 ساعة'], ['apolNotice', 'نفس اليوم'],
  ['apolAction', 'توفير مربي بديل'], ['apolAction', 'تأجيل لحلقة تعويضية'], ['apolAction', 'إسناد الحلقة للمربي المساعد'], ['apolAction', 'إسناد الحلقة للمنسق'],
  ['apolAction', 'إسناد الحلقة للشيخ'], ['apolAction', 'إسناد الحلقة للمدير']
];
function ensureListOptions_(list) {
  var have = {}; rows_(T.options).forEach(function (r) { have[r.list] = true; });
  var add = list.filter(function (o) { return !have[o[0]]; }).map(function (o) { return { list: o[0], value: o[1] }; });
  if (add.length) { append_(T.options, add); CACHE_ = {}; }
}
// v6.4: تفاصيل الاعتذار: التوقيت، موافقة المنسق، الإجراء، الحلقة التعويضية
function apolDetails(code, id, data) {
  var u = need_(code);
  if (!canAssignSub_(u) || isQualityOnly_(u)) throw new Error('للمنسق والهيد والإدارة');
  var r = find_(T.apol, function (x) { return x.id === norm_(id); }); if (!r) throw new Error('مش موجود');
  needFollowEdit_(u, r.cls);
  data = data || {};
  var o = optionsPack_(APOL_OPTIONS), out = {};
  out.notice = norm_(data.notice); if (out.notice && (o.apolNotice || []).indexOf(out.notice) === -1) throw new Error('اختار توقيت الاعتذار من القايمة');
  out.action = norm_(data.action); if (out.action && (o.apolAction || []).indexOf(out.action) === -1) throw new Error('اختار الإجراء من القايمة');
  out.approved = ['نعم', 'لا', ''].indexOf(norm_(data.approved)) !== -1 ? norm_(data.approved) : '';
  out.makeup = norm_(data.makeup).slice(0, 300);
  var p = norm_(data.parentsOk); out.parentsOk = p === '' ? '' : Math.max(0, Math.min(100, Number(p) || 0));
  Object.keys(out).forEach(function (k) { if (norm_(r[k]) !== norm_(out[k])) { audit_(u.name, T.apol.name, r.id, k, norm_(r[k]), norm_(out[k])); r[k] = out[k]; } });
  update_(T.apol, r);
  return { status: 'ok' };
}
// v6.4: تقييم المربي البديل بعد الحلقة (5 بنود 0/1)
function subEvalSave(code, id, vals) {
  var u = need_(code);
  if (!canAssignSub_(u) || isQualityOnly_(u)) throw new Error('للمنسق والهيد والإدارة');
  var r = find_(T.subs, function (x) { return x.id === norm_(id); }); if (!r) throw new Error('مش موجود');
  needFollowEdit_(u, r.cls);
  vals = vals || {}; var n = 0;
  SUB_EVAL.forEach(function (e) { var v = Number(vals[e[0]]) ? 1 : 0; r[e[0]] = v; n += v; });
  r.evalBy = u.name; r.evalScore = Math.round(n / SUB_EVAL.length * 100);
  update_(T.subs, r);
  audit_(u.name, T.subs.name, r.id, 'تقييم البديل', '', r.evalScore + '%');
  return { status: 'ok', score: r.evalScore };
}
API_FUNCS.apolDetails = apolDetails; API_FUNCS.subEvalSave = subEvalSave;
var APOL_KINDS = { 'نزل بديل': 1, 'أونلاين بدل الحضور': 0.5, 'الكو-كوتش غطّى لوحده': 1, 'المساعد غطّى لوحده': 1 };   // v8.5: «المساعد» اسمه القديم، بيفضل للمتسجل قبل كده
function apolAdd_(u, term, c, n, coachCode, kind, reason, subId) {
  var users = {}; rows_(T.users).forEach(function (x) { users[x.code] = x.name; });
  var k = 0; rows_(T.apol).forEach(function (r) { var m = norm_(r.id).match(/^A(\d+)$/); if (m) k = Math.max(k, Number(m[1])); });
  rows_(T.apol).forEach(function (r) { if (r.status !== 'ملغي' && r.term === term.code && r.cls === c.name && Number(r.session) === n && r.coach === coachCode) setCell_(T.apol, r._r, 'status', 'ملغي'); });
  var row = { id: 'A' + (k + 1), time: new Date(), by: u.code, byName: u.name, term: term.code, cls: c.name, session: n, coach: coachCode, coachName: users[coachCode] || coachCode,
              kind: kind, reason: norm_(reason).slice(0, 300), sub: subId || '', status: 'ساري' };
  append_(T.apol, [row]);
  audit_(u.name, T.apol.name, row.id, 'اعتذار', '', c.name + ' ح' + n + ' — ' + row.coachName + ' (' + kind + ')');
  return row;
}
function saveApology(code, clsName, n, coachCode, kind, reason) {
  var u = need_(code), c = needFollowEdit_(u, clsName);
  if (!canAssignSub_(u)) throw new Error('تسجيل الاعتذار للمنسق والهيد والإدارة');
  var term = currentTerm_(c.program); if (!term) throw new Error(noTermMsg_(c.program));
  n = num_(n); if (!n || n < 1 || n > term.sessions) throw new Error('رقم الحلقة لازم من 1 لـ ' + term.sessions);
  if (sessionList_(term, c.name)[n - 1].status === 'cancelled') throw new Error('الحلقة دي ملغية');
  coachCode = norm_(coachCode); if (coachCode !== c.coach && coachCode !== c.assistant) throw new Error('اختار مربي المجموعة اللي اعتذر');
  kind = norm_(kind); if (!APOL_KINDS[kind] || kind === 'نزل بديل') throw new Error('اختار نوع الاعتذار');
  if (/غطّى لوحده$/.test(kind) && !c.assistant) throw new Error('المجموعة دي مالهاش كو-كوتش');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { CACHE_ = {}; return { id: apolAdd_(u, term, c, n, coachCode, kind, reason, '').id }; } finally { lock.releaseLock(); }
}
function cancelApology(code, id) {
  var u = need_(code);
  if (!canAssignSub_(u) || isQualityOnly_(u)) throw new Error('للمنسق والهيد والإدارة');
  var r = find_(T.apol, function (x) { return x.id === norm_(id); }); if (!r) throw new Error('مش موجود');
  needFollowEdit_(u, r.cls);
  setCell_(T.apol, r._r, 'status', 'ملغي');
  audit_(u.name, T.apol.name, r.id, 'إلغاء', r.kind, 'ملغي');
  return { status: 'ok' };
}
API_FUNCS.saveApology = saveApology; API_FUNCS.cancelApology = cancelApology;
function canAssignSub_(u) { return isAdmin_(u) || has_(u, [R_.coord, R_.academic, R_.bm, R_.gm]); }
function activeCoaches_() {
  return rows_(T.users).filter(function (r) { return r.active !== 'لا' && list_(r.roles).indexOf(ROLES.coach) !== -1; })
    .map(function (r) { return { code: r.code, name: r.name, branch: r.branch }; })
    .sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
}
function subView_(r) { var v = { id: r.id, cls: r.cls, session: Number(r.session), coach: r.coach, coachName: r.coachName, by: r.byName, reason: r.reason, time: norm_(r.time) };
  if (norm_(r.evalBy)) { v.eval = {}; SUB_EVAL.forEach(function (e) { v.eval[e[0]] = Number(r[e[0]]) ? 1 : 0; }); v.evalScore = num_(r.evalScore); v.evalBy = r.evalBy; }   // v6.4
  return v; }
function liveSubs_(term, clsName) {
  return rows_(T.subs).filter(function (r) { return r.status !== 'ملغي' && r.term === term.code && (!clsName || r.cls === clsName); });
}
function classSubs(code, clsName) {
  var u = need_(code), c = needFollow_(u, clsName), term = currentTerm_(c.program);
  var done = {}; if (term) sessionList_(term, c.name).forEach(function (s) { done[s.n] = s.status; });
  var list = term ? liveSubs_(term, c.name).map(function (r) { var v = subView_(r); v.done = done[v.session] === 'done'; return v; }).reverse() : [];
  var users = {}; rows_(T.users).forEach(function (x) { users[x.code] = x.name; });
  var staff = [{ code: c.coach, name: (users[c.coach] || c.coach) + ' (أساسي)' }]; if (c.assistant) staff.push({ code: c.assistant, name: (users[c.assistant] || c.assistant) + ' (كو-كوتش)' });
  var apols = term ? rows_(T.apol).filter(function (r) { return r.status !== 'ملغي' && r.term === term.code && r.cls === c.name; })
    .map(function (r) { var a = { id: r.id, session: Number(r.session), coachName: r.coachName, kind: r.kind, reason: r.reason, by: r.byName, sub: r.sub };
      ['notice', 'approved', 'action', 'makeup', 'parentsOk'].forEach(function (k) { if (norm_(r[k]) !== '') a[k] = norm_(r[k]); });   // v6.4
      return a; }).reverse() : [];
  var shut = !!term && term.status !== 'حالي';   // v7.6
  var res = { list: list, coaches: canAssignSub_(u) && !isQualityOnly_(u) && !shut ? activeCoaches_().filter(function (x) { return x.code !== c.coach && x.code !== c.assistant; }) : [],
           canAssign: canAssignSub_(u) && !isQualityOnly_(u) && !shut, sessions: term ? term.sessions : 0, staff: staff, apols: apols, kinds: Object.keys(APOL_KINDS).filter(function (k) { return k !== 'نزل بديل' && k !== 'المساعد غطّى لوحده' && (k !== 'الكو-كوتش غطّى لوحده' || c.assistant); }) };   // v5.46;
  if (res.canAssign) { var op = optionsPack_(APOL_OPTIONS); res.apolOpts = { notice: op.apolNotice || [], action: op.apolAction || [] }; res.subEval = SUB_EVAL; }   // v6.4
  return res
}
function assignSub(code, clsName, n, coachCode, reason, apolCoach) {
  var u = need_(code), c = needFollowEdit_(u, clsName);
  if (!canAssignSub_(u)) throw new Error('تحديد البديل للمنسق والهيد والإدارة');
  var term = currentTerm_(c.program); if (!term) throw new Error(noTermMsg_(c.program));
  n = num_(n);
  if (!n || n < 1 || n > term.sessions) throw new Error('رقم الحلقة لازم من 1 لـ ' + term.sessions);
  var st = sessionList_(term, c.name)[n - 1];
  if (st.status === 'done' && (!isExt_(coachCode) || classLogRows_(term, c.name).some(function (r) { return Number(r.session) === n && r.mode === 'بديل'; }))) throw new Error('الحلقة دي اتسجلت خلاص');
  if (st.status === 'cancelled') throw new Error('الحلقة دي ملغية');
  var ext = isExt_(coachCode);   // v7.2: مربي خارجي
  var cu = ext ? extCoach_(coachCode) : find_(T.users, function (x) { return x.code === norm_(coachCode) && x.active !== 'لا' && list_(x.roles).indexOf(ROLES.coach) !== -1; });
  if (!cu) throw new Error('اختار المربي البديل');
  if (cu.code === c.coach || cu.code === c.assistant) throw new Error('ده مربي المجموعة نفسها');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    liveSubs_(term, c.name).forEach(function (r) { if (Number(r.session) === n) setCell_(T.subs, r._r, 'status', 'ملغي'); });   // بديل واحد للحلقة
    var k = 0; rows_(T.subs).forEach(function (r) { var m = norm_(r.id).match(/^B(\d+)$/); if (m) k = Math.max(k, Number(m[1])); });
    var row = { id: 'B' + (k + 1), time: new Date(), by: u.code, byName: u.name, term: term.code, cls: c.name, session: n, coach: cu.code, coachName: cu.name,
                reason: norm_(reason).slice(0, 300), status: 'ساري' };
    append_(T.subs, [row]);
    audit_(u.name, 'المربين_البدلاء', row.id, 'تحديد', '', c.name + ' ح' + n + ' ← ' + cu.name);
    // v5.46: البديل = اعتذار من مربي المجموعة (الأساسي، أو المساعد لو اتحدد)
    var who = norm_(apolCoach) === c.assistant && c.assistant ? c.assistant : c.coach;
    if (who) apolAdd_(u, term, c, n, who, 'نزل بديل', reason, row.id);
    return { id: row.id };
  } finally { lock.releaseLock(); }
}
function cancelSub(code, id) {
  var u = need_(code);
  if (!canAssignSub_(u) || isQualityOnly_(u)) throw new Error('للمنسق والهيد والإدارة');
  var r = find_(T.subs, function (x) { return x.id === norm_(id); }); if (!r) throw new Error('مش موجود');
  needFollowEdit_(u, r.cls);
  setCell_(T.subs, r._r, 'status', 'ملغي');
  rows_(T.apol).forEach(function (a) { if (a.sub === r.id && a.status !== 'ملغي') setCell_(T.apol, a._r, 'status', 'ملغي'); });   // v5.46
  return { status: 'ok' };
}
// للمربي: الحلقات اللي هو بديل فيها ولسه ما اتسجلتش
function mySubs_(u) {
  var out = [];
  rows_(T.subs).forEach(function (r) {
    if (r.status === 'ملغي' || r.coach !== u.code) return;
    var c = classByName_(r.cls), term = c ? currentTerm_(c.program) : null;
    if (!term || term.code !== r.term) return;
    var s = sessionList_(term, c.name)[Number(r.session) - 1];
    if (!s || s.status === 'done' || s.status === 'cancelled') return;
    var card = classCard_(c); card.session = Number(r.session); card.week = s.week; card.by = r.byName; card.reason = r.reason; card.branchName = c.branch;
    out.push(card);
  });
  return out;
}
(function () {
  var lg = API_FUNCS.login;
  API_FUNCS.login = function (code) {
    var r = lg.apply(null, arguments);
    if (r && r.success) { var u = userByCode_(code); if (u && has_(u, [ROLES.coach])) r.subs = mySubs_(u); }
    return r;
  };
})();
API_FUNCS.classSubs = classSubs; API_FUNCS.assignSub = assignSub; API_FUNCS.cancelSub = cancelSub;
API_FUNCS.mySubs = function (code) { return mySubs_(need_(code)); };

// ======================================================================
//   v5.23
//   1) ساعة القرآن المشتركة: أول ساعة في الحلقة الأطفال بيتوزعوا على المربيين حسب مستوى القرآن
//      - في «المجموعات»: «ساعة القرآن» (اسم واحد للمجموعات اللي بتتبادل — أولاد لوحدهم وبنات لوحدهم)
//        و«المربي بيدرّس في ساعة القرآن» (مستوى القرآن) و«تحويل القرآن» (لو فيه أكتر من مربي لنفس المستوى)
//      - الطفل بيروح للمربي اللي بيدرّس مستواه، ومربيه الأساسي بيشوف قرآنه للقراءة بس
//      - الحضور للمربي الأساسي بس. مربي القرآن عنده «غاب عن القرآن»
//   2) معايير المحتوى الجديدة لـ Teens (6 مجالات × 4 مستويات + NA)
// ======================================================================
T.quranX = { name: 'قرآن_ساعة_القرآن', cols: [['time', 'وقت الإدخال'], ['coachCode', 'كود المربي'], ['coachName', 'المربي'], ['term', 'الترم'],
             ['hostCls', 'مجموعة المربي'], ['cls', 'مجموعة الطالب'], ['session', 'حلقة الطالب'], ['week', 'الأسبوع'], ['date', 'التاريخ'],
             ['student', 'كود الطالب'], ['studentName', 'اسم الطالب'], ['status', 'الحالة'], ['hifz', 'الحفظ'], ['tajweed', 'التجويد'], ['maani', 'المعاني']] };
var Q_ABSENT = 'غاب عن القرآن';

var TEENS_CONTENT_SEED = [
  ['teens', 'محتوى', 'nafs', 'معرفة النفس', 'Formation', 'بداية الرحلة — يصف نفسه بشكل سطحي', 'يتطور — يحدد بعض صفاته', 'جيد — يفهم نقاط قوته واحتياجاته', 'متقدم — يربطها بهويته وقيمه', ''],
  ['teens', 'محتوى', 'allah', 'معرفة الله', 'Formation', 'بداية الرحلة — يعرف الأسماء فقط', 'يتطور — يشرح بعض المعاني', 'جيد — يربط الاسم بحياته', 'متقدم — يظهر أثر المعرفة في تفكيره وسلوكه', ''],
  ['teens', 'محتوى', 'qlink', 'الصلة بالقرآن', 'Formation', 'بداية الرحلة — يستقبل المعنى', 'يتطور — يفهم المعنى', 'جيد — يربطه بنفسه', 'متقدم — يحوّله إلى عمل', ''],
  ['teens', 'محتوى', 'ask', 'التساؤل', 'Formation', 'بداية الرحلة — ينتظر الإجابة', 'يتطور — يسأل عند التوجيه', 'جيد — يطرح أسئلة جيدة', 'متقدم — يولّد أسئلته ويبحث عنها', ''],
  ['teens', 'محتوى', 'reflect', 'التأمل', 'Formation', 'بداية الرحلة — يصف ما حدث', 'يتطور — يعبّر عن شعوره', 'جيد — يستخلص معنى', 'متقدم — يراجع نفسه ويستخرج تعلّمًا', ''],
  ['teens', 'محتوى', 'act', 'العمل', 'Formation', 'بداية الرحلة — يعرف المطلوب', 'يتطور — يحاول التطبيق', 'جيد — يطبّق بصورة واضحة', 'متقدم — يبادر ويستخدم ما تعلّمه في الخير', '']
];
// v8.1: معايير نوع الحلقة في تينز (نفس سلّم 1–4)
var TYPE_SEED = [
  ['teens#project', 'محتوى', 'y1', 'تحمّل المسؤولية', 'Project', 'بداية الرحلة — لا يعرف المطلوب منه', 'يتطور — يعمل جزءه بتذكير', 'جيد — ينجز جزءه في وقته من نفسه', 'متقدم — ينجزه ويتابع ما ينقص المجموعة', ''],
  ['teens#project', 'محتوى', 'y2', 'التعاون', 'Project', 'بداية الرحلة — يعمل وحده أو يترك العمل لغيره', 'يتطور — يشارك عندما يُطلب منه', 'جيد — يسمع غيره ويساعد من نفسه', 'متقدم — يساعد المجموعة تحل خلافًا أو تشرك الكل', ''],
  ['teens#present', 'محتوى', 'y3', 'وضوح الفكرة', 'Presentation', 'بداية الرحلة — يقرأ المكتوب', 'يتطور — يشرح جزءه بكلامه', 'جيد — يشرح الفكرة وسببها بمثال', 'متقدم — يربطها بما تعلمه في الترم وبأثرها على الناس', ''],
  ['teens#present', 'محتوى', 'y4', 'الرد على الأسئلة', 'Presentation', 'بداية الرحلة — لا يجيب أو يخرج عن السؤال', 'يتطور — إجابة قصيرة بمساعدة', 'جيد — يجيب بوضوح، أو يقول «لا أعرف» وكيف سيعرف', 'متقدم — يجيب ويضيف مثالًا أو فكرة جديدة', ''],
  ['teens#present', 'محتوى', 'y5', 'دوره في العمل', 'Presentation', 'بداية الرحلة — لا يوضح ماذا عمل', 'يتطور — يذكر دوره بشكل عام', 'جيد — يحكي ما عمله وقرارًا أخذه', 'متقدم — يوضح كيف ساعد جزؤه باقي المجموعة، وماذا يغيّر لو كرره', ''],
  ['teens#trip', 'محتوى', 'y6', 'الالتزام', 'Field visit', 'بداية الرحلة — يحتاج متابعة طول الوقت', 'يتطور — يلتزم بتذكير', 'جيد — يلتزم بالمواعيد والتعليمات من نفسه', 'متقدم — يساعد غيره على الالتزام', ''],
  ['teens#trip', 'محتوى', 'y7', 'التعامل مع الناس', 'Field visit', 'بداية الرحلة — يحتاج تنبيهًا متكررًا على أسلوبه مع الناس', 'يتطور — يتعامل باحترام عندما يُوجَّه', 'جيد — يسمع ويتكلم باحترام من نفسه', 'متقدم — يراعي مشاعر الناس وكرامتهم', ''],
  ['teens#trip', 'محتوى', 'y2', 'التعاون', 'Field visit', 'بداية الرحلة — يعمل وحده أو يترك العمل لغيره', 'يتطور — يشارك عندما يُطلب منه', 'جيد — يسمع غيره ويساعد من نفسه', 'متقدم — يساعد المجموعة تحل خلافًا أو تشرك الكل', '']
];
function migrate523_(ss) {
  CACHE_ = {};
  if (!rows_(T.criteria).some(function (r) { return r.band === 'teens'; })) {
    append_(T.criteria, TEENS_CONTENT_SEED.concat(TYPE_SEED).map(function (x) { var o = {}; T.criteria.cols.forEach(function (c, i) { o[c[0]] = x[i]; }); return o; }));
  }
  CACHE_ = {};
}

// ---------- التوزيع ----------
function qParseTo_(c) {
  var m = {};
  norm_(c.quranTo).split(/[،,\n;؛]/).forEach(function (p) { var i = p.indexOf(':'); if (i > 0) m[p.slice(0, i).trim()] = p.slice(i + 1).trim(); });
  return m;
}
function qSlotClasses_(c) {
  var s = norm_(c.quranSlot); if (!s) return [];
  return rows_(T.classes).filter(function (x) { return norm_(x.quranSlot) === s && x.program === c.program; });
}
// الطفل (مستوى القرآن بتاعه) بياخد القرآن في أنهي مجموعة؟ (اسم مجموعته لو مع مربيه)
// v5.25: qc = حلقة القرآن المختارة للطفل ده بالذات (بتغلب التوزيع حسب المستوى)
function qRoute_(c, level, qc) {
  level = norm_(level); qc = norm_(qc);
  if (!norm_(c.quranSlot)) return c.name;
  var mates = qSlotClasses_(c).filter(function (x) { return x.name !== c.name; });
  if (qc === c.name) return c.name;
  if (qc && mates.some(function (x) { return x.name === qc; })) return qc;
  if (!level || norm_(c.quranTeach) === level) return c.name;
  var to = qParseTo_(c)[level];
  if (to && mates.some(function (x) { return x.name === to; })) return to;
  var cands = mates.filter(function (x) { return norm_(x.quranTeach) === level; });
  return cands.length ? cands[0].name : c.name;
}
function qAwayOf_(c, st) { var to = qRoute_(c, st.quran, st.quranClass); return to !== c.name ? to : null; }
function qSessionFor_(term, clsName, week) {
  var s = sessionList_(term, clsName).filter(function (x) { return x.week === week && x.status !== 'cancelled'; })[0];
  return s ? s.n : null;
}
function qRowOf_(term, clsName, n, student) {
  return find_(T.quranX, function (r) { return r.term === term.code && r.cls === clsName && Number(r.session) === Number(n) && r.student === student; });
}
function qNum_(v) { var n = num_(v); return n === null ? v : n; }
function qScores_(x) { return { status: x.status, hifz: qNum_(x.hifz), tajweed: qNum_(x.tajweed), maani: qNum_(x.maani), by: x.coachName, cls: x.hostCls }; }
// صف الحلقة بتاع الطفل (مجموعته) بياخد درجات القرآن من مربي ساعة القرآن لو اتسجلت
function qFillFromX_(row, term, clsName, n) {
  var x = qRowOf_(term, clsName, n, row.student);
  if (!x) return;
  QURAN_KEYS_.forEach(function (k) { row[k] = x.status === Q_ABSENT ? Q_ABSENT : qNum_(x[k]); });
  row.quranBy = x.coachName;
}

// الضيوف: أطفال المجموعات التانية في نفس الساعة اللي بياخدوا قرآن عند المجموعة دي
function qGuests_(term, host, n) {
  var week = weekOf_(term, n), out = [];
  qSlotClasses_(host).forEach(function (g) {
    if (g.name === host.name) return;
    var hn = qSessionFor_(term, g.name, week); if (!hn) return;
    var evs = {}; rows_(T.evals).forEach(function (r) { if (r.term === term.code && r.cls === g.name && Number(r.session) === hn) evs[r.student] = r; });
    classRoster_(term, g.name, hn).forEach(function (st) {
      if (qRoute_(g, st.quran, st.quranClass) !== host.name) return;
      var ev = evs[st.code], b = studentBand_(st.code, g, term), x = qRowOf_(term, g.name, hn, st.code);
      out.push({ code: st.code, name: st.name, cls: g.name, n: hn, quran: st.quran, band: b.band, age: b.age, ageEstimated: b.estimated,
                 homeAtt: ev ? ev.att : '', absent: ev ? RATED.indexOf(ev.att) === -1 : false, saved: x ? qScores_(x) : null });
    });
  });
  return out;
}
// أطفال المجموعة اللي بياخدوا القرآن مع مربي تاني
function qAway_(term, c, n, roster) {
  var users = usersByCode_(), o = {};
  roster.forEach(function (st) {
    var to = qAwayOf_(c, st); if (!to) return;
    var tc = classByName_(to), x = qRowOf_(term, c.name, n, st.code);
    o[st.code] = { cls: to, coach: tc && users[tc.coach] ? users[tc.coach].name : '', saved: x ? qScores_(x) : null };
  });
  return o;
}

function saveQuranGuests_(u, term, host, n, items, dry) {
  var guests = {}; qGuests_(term, host, n).forEach(function (g) { guests[g.code] = g; });
  var date = today_(), saved = 0, skipped = [];
  (items || []).forEach(function (it) {
    var g = guests[norm_(it.code)];
    if (!g) throw new Error('الطالب ده مش من ضيوف ساعة القرآن عندك');
    if (g.absent) { skipped.push(g.name); return; }   // غايب في مجموعته = مش بيتقيّم
    var stt = norm_(it.status) === Q_ABSENT ? Q_ABSENT : 'حاضر', crit = criteriaFor_(g.band);
    var row = { time: new Date(), coachCode: u.code, coachName: u.name, term: term.code, hostCls: host.name, cls: g.cls, session: g.n, week: weekOf_(term, g.n),
                date: date, student: g.code, studentName: g.name, status: stt };
    QURAN_KEYS_.forEach(function (k) {
      if (stt === Q_ABSENT) { row[k] = ''; return; }
      var v = critVal_(critOf_(crit, k), (it.scores || {})[k]);
      if (v === null || v === NA_) throw new Error('تقييم القرآن ناقص للطالب ' + g.name);
      row[k] = v;
    });
    if (dry) return;
    var old = qRowOf_(term, g.cls, g.n, g.code);
    if (old) { row._r = old._r; update_(T.quranX, row); } else append_(T.quranX, [row]);
    CACHE_ = {};
    // لو مربيه سجّل الحلقة خلاص: الدرجات بتتنقل لصف الطفل في «سجل_التقييمات»
    var ev = find_(T.evals, function (r) { return r.term === term.code && r.cls === g.cls && Number(r.session) === g.n && r.student === g.code; });
    if (ev && RATED.indexOf(ev.att) !== -1) {
      QURAN_KEYS_.forEach(function (k) { setCell_(T.evals, ev._r, k, stt === Q_ABSENT ? Q_ABSENT : row[k]); });
      setCell_(T.evals, ev._r, 'quranBy', u.name);
    }
    saved++;
  });
  return { saved: saved, skipped: skipped };
}
function saveQuranGuests(code, clsName, n, items, asSubstitute) {
  var u = need_(code), cc = coachClass_(u, clsName, asSubstitute), c = cc.c, term = currentTerm_(c.program);
  if (!term) throw new Error(noTermMsg_(c.program));
  n = num_(n); if (!n || n < 1 || n > term.sessions) throw new Error('رقم الحلقة غلط');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { CACHE_ = {}; return saveQuranGuests_(u, term, c, n, items); } finally { lock.releaseLock(); }
}

// توزيع ساعة القرآن لمجموعة (للمتابعة)
function qPlan_(term, c) {
  if (!norm_(c.quranSlot)) return null;
  var users = usersByCode_(), mates = qSlotClasses_(c);
  var n = (sessionList_(term, c.name).filter(function (s) { return s.status !== 'before' && s.status !== 'cancelled'; }).pop() || { n: 1 }).n;
  var mine = classRoster_(term, c.name, n);
  return { slot: c.quranSlot, teach: norm_(c.quranTeach), coach: users[c.coach] ? users[c.coach].name : '',
           mates: mates.map(function (x) { return { cls: x.name, teach: norm_(x.quranTeach), coach: users[x.coach] ? users[x.coach].name : '' }; }),
           kids: mine.map(function (st) { var to = qRoute_(c, st.quran, st.quranClass), auto = qRoute_(c, st.quran); return { code: st.code, name: st.name, quran: st.quran || '', to: to === c.name ? '' : to, qc: st.quranClass || '', auto: auto === c.name ? '' : auto }; }),
           noLevel: mine.filter(function (st) { return !st.quran; }).length };
}

// ---------- ربط الشاشات ----------
(function () {
  var gs = API_FUNCS.getSession;
  API_FUNCS.getSession = function (code, clsName, n, asSubstitute) {
    var r = gs.apply(null, arguments);
    var c = classByName_(r.cls), term = currentTerm_(c.program), sn = r.session.n;
    if (norm_(c.quranSlot)) {
      r.qGuests = qGuests_(term, c, sn);
      r.qAway = qAway_(term, c, sn, r.students || classRoster_(term, c.name, sn));
      r.qTeach = norm_(c.quranTeach);
      r.qCrit = {}; r.qGuests.forEach(function (g) { if (!r.qCrit[g.band]) r.qCrit[g.band] = criteriaFor_(g.band).filter(function (x) { return x.group === 'قرآن'; }); });
    }
    return r;
  };
  var ss = API_FUNCS.saveSession;
  API_FUNCS.saveSession = function (code, clsName, n, data, asSubstitute) {
    var q = (data || {}).qGuests || [], u, cc, term;
    if (q.length) { u = need_(code); cc = coachClass_(u, clsName, asSubstitute); term = currentTerm_(cc.c.program); CACHE_ = {}; saveQuranGuests_(u, term, cc.c, num_(n), q, true); }
    var r = ss.apply(null, arguments);
    if (q.length) {
      var lock = LockService.getScriptLock(); lock.waitLock(20000);
      try { CACHE_ = {}; r.quran = saveQuranGuests_(u, term, cc.c, num_(n), q); } finally { lock.releaseLock(); }
    }
    return r;
  };
  var fc = API_FUNCS.followClass;
  API_FUNCS.followClass = function (code, clsName) {
    var r = fc.apply(null, arguments), c = classByName_(clsName), term = c ? currentTerm_(c.program) : null;
    if (term) { r.qPlan = qPlan_(term, c); r.qPending = qPending_(term, c); }
    return r;
  };
})();
// حلقات اتسجلت والطفل حاضر بس قرآنه لسه ما اتسجلش عند مربي ساعة القرآن
function qPending_(term, c) {
  if (!norm_(c.quranSlot)) return [];
  var out = [];
  rows_(T.evals).forEach(function (r) {
    if (r.term !== term.code || r.cls !== c.name || RATED.indexOf(r.att) === -1 || norm_(r.hifz) !== '' || r.guestFrom) return;
    var en = find_(T.enroll, function (e) { return e.term === term.code && e.cls === c.name && e.student === r.student; });
    var to = en ? qRoute_(c, en.quran, en.quranClass) : c.name; if (to === c.name) return;
    out.push({ n: Number(r.session), name: r.studentName, to: to, days: daysSince_(r.date) || 0 });
  });
  return out;
}
API_FUNCS.saveQuranGuests = saveQuranGuests;

// ======================================================================
//   v5.23: «📈 تقدّم الأطفال» (بدل ترتيب المربيين)
//   لكل مجموعة: كل مجال اتغير قد إيه من أول الترم لدلوقتي، مين محتاج متابعة ومين بيتحسن، الحضور، والخطط
//   مفيش أرقام مجمّعة ولا ترتيب
// ======================================================================
function classProgress_(term, c) {
  var users = usersByCode_(), min = config_('minRatings'), band = bandOf_(c), sec = classSection_(c);
  var evs = by_(T.evals, 'term', 'cls', term.code, c.name).filter(function (r) { return !r.guestFrom; })
    .sort(function (a, b) { return Number(a.session) - Number(b.session); });
  var hasData = function (k) { return evs.some(function (r) { return num_(r[k.key]) !== null; }); };
  var crit = criteriaUsed_(criteriaFor_(band, sec), band, evs, true).filter(hasData);
  // v5.26.2: Teens بالمعايير الجديدة بس (حتى لو لسه ما اتقيّمتش). القديمة (المعرفة/الوجدان/العمل) محفوظة في الشيت ومش بتتعرض هنا
  var cur = criteriaFor_(band, sec);
  if (cur.some(function (k) { return NEW_CONTENT_.indexOf(k.key) !== -1; })) crit = cur;
  var sess = []; evs.forEach(function (r) { var n = Number(r.session); if (sess.indexOf(n) === -1) sess.push(n); });
  var mean = function (rs, k) { var xs = rs.map(function (r) { return num_(r[k]); }).filter(function (x) { return x !== null; }); return xs.length ? avg_(xs) : null; };
  var r1 = function (x) { return x === null ? null : Math.round(x * 10) / 10; };
  var first = sess.slice(0, min), last = sess.slice(-min), cmp = sess.length >= min + 1;
  var inS = function (list) { return evs.filter(function (r) { return list.indexOf(Number(r.session)) !== -1; }); };
  var domains = crit.map(function (k) {
    var a = cmp ? mean(inS(first), k.key) : null, b = mean(inS(last), k.key);
    return { key: k.key, name: k.name, group: k.group, max: k.max || 5, start: r1(a), now: r1(b), diff: a !== null && b !== null ? r1(b - a) : null, old: !!k.old };
  });
  var roster = classRoster_(term, c.name, term.sessions), mk = {};
  var kids = roster.map(function (st) {
    var mine = evs.filter(function (r) { return r.student === st.code; });
    mk = makeupsOf_(by_(T.evals, 'term', 'student', term.code, st.code));
    var counted = mine.filter(function (r) { return !isMadeUp_(r, mk); }), att = counted.filter(function (r) { return RATED.indexOf(r.att) !== -1; }).length;
    var why = [], up = [], sev = 0;
    crit.forEach(function (k) {
      if (k.old) return;   // v5.26: المعايير القديمة مش بتدخل في «محتاج متابعة»
      var xs = mine.map(function (r) { return num_(r[k.key]); }).filter(function (x) { return x !== null; });
      if (xs.length < min) return;
      var now = avg_(xs.slice(-min)), mx = k.max || 5, low = 1 + (mx - 1) * 0.25;
      if (now <= low) { why.push(k.name + ' ' + r1(now) + ' من ' + mx); sev += 2; }
      // v7.6: الاتجاه من كل تقييمات الترم (مش أول 3 مقابل آخر 3)، وكل ما التقييمات أقل لازم الفرق يبقى أكبر
      if (xs.length >= min * 2) { var g = trend_(xs), nx = xs.length, gap = Math.max(1, 1.5 * Math.sqrt(12 * (nx - 1) / (nx * (nx + 1))));
        if (g <= -gap) { why.push(k.name + ' بينزل (' + r1(g) + ')'); sev += 1; } else if (g >= gap) up.push(k.name + ' +' + r1(g)); }
    });
    var rate = counted.length ? Math.round(att / counted.length * 100) : null;
    var low0 = rate !== null && counted.length >= min && rate < 70;
    return { name: st.name, att: rate, attLow: low0, abs: counted.length - att, of: counted.length, why: why, sev: sev, up: up };
  });
  var plans = { open: 0, closed: 0 };
  ['quran', 'childPlan', 'behavior'].forEach(function (k) {
    if (!T['case_' + k]) return;
    rows_(T['case_' + k]).forEach(function (r) { if (r.cls !== c.name || asDate_(r.time) < (term.start || 0)) return; if (r.status === OPEN) plans.open++; else plans.closed++; });
  });
  var counted = evs.filter(function (r) { return !r.guestFrom; }), pres = counted.filter(function (r) { return RATED.indexOf(r.att) !== -1; }).length;
  return { cls: c.name, level: c.level, coach: users[c.coach] ? users[c.coach].name : '', sessions: sess.length, compare: cmp, first: first, last: last,
           att: counted.length ? Math.round(pres / counted.length * 100) : null, domains: domains,
           needs: kids.filter(function (k) { return k.why.length || k.attLow; }).sort(function (a, b) { return (b.sev > 0) + b.attLow - (a.sev > 0) - a.attLow || b.sev - a.sev || (a.att === null ? 101 : a.att) - (b.att === null ? 101 : b.att); }), improving: kids.filter(function (k) { return k.up.length; }), kids: kids.length, plans: plans };
}
function trend_(xs) { var n = xs.length, m = (n - 1) / 2, a = avg_(xs), p = 0, q = 0; xs.forEach(function (x, i) { p += (i - m) * (x - a); q += (i - m) * (i - m); }); return q ? p / q * (n - 1) : 0; }   // v7.6.2
function progress(code) {
  var u = need_(code), seen = {}, list = [];
  var add = function (c) { if (!c || seen[c.name]) return; var term = currentTerm_(c.program); if (!term) return; seen[c.name] = true; list.push(classProgress_(term, c)); };
  coachClasses_(u.code).filter(clsShown_).forEach(add);   // v7.7
  if (has_(u, FOLLOW_ROLES) || isAdmin_(u)) followClasses_(u).forEach(add);
  return { groups: list, minRatings: config_('minRatings'), attMin: 70 };
}
API_FUNCS.progress = progress;

// ======================================================================
//   v5.24
//   1) نقل طفل لمجموعة تانية (تاريخه بيفضل معاه)
//   2) البوابة بتغطي الشيت: إضافة طالب / تعديل اسمه، وإضافة مجموعة / تغيير مربيها — كل حاجة في «سجل_التعديلات»
//   3) ⬇️ Excel: نسخة من البيانات اللي في نطاق المستخدم (الشيت الأصلي ما بيتلمسش)
//   4) ملف المربي: حضوره، متابعته للحلقات، الزيارات، الشكاوى، الإنذارات، التدريب، خطة التطوير، وتقييمه
//   5) الشكاوى وخطط القرآن في أيقونات لوحدها
// ======================================================================
T.coachItems = { name: 'بنود_تقييم_المربي', cols: [['section', 'المحور'], ['key', 'كود البند'], ['name', 'البند'], ['hint', 'التوضيح'], ['active', 'نشط']] };
T.coachEval = { name: 'تقييم_المربين', cols: [['id', 'الرقم'], ['time', 'وقت التقييم'], ['by', 'كود اللي قيّم'], ['byName', 'اللي قيّم'],
                ['coach', 'كود المربي'], ['coachName', 'المربي'], ['from', 'من'], ['to', 'إلى'], ['scores', 'الدرجات (تفاصيل)'], ['avg', 'المتوسط'],
                ['metrics', 'أرقام الفترة'], ['strengths', 'نقاط القوة'], ['improve', 'أولويات التحسين'], ['plan', 'خطة المتابعة'], ['notes', 'ملاحظات']] };
var COACH_SEED = [
  ['أولًا: الالتزام والتحضير', 'p1', 'الالتزام بمواعيد الحلقة', 'بيوصل قبل الحلقة وبيبدأ وبيخلص في ميعاده'],
  ['أولًا: الالتزام والتحضير', 'p2', 'التحضير للحلقة', 'جاهز بالخطة والأنشطة والأدوات'],
  ['أولًا: الالتزام والتحضير', 'p3', 'حضور المقرأة والاجتماعات والتدريبات', 'بيحضر وبيعتذر قبلها لو مش هيقدر'],
  ['ثانيًا: إدارة الحلقة', 'm1', 'إدارة الوقت والانضباط', 'الحلقة ماشية بنظام من غير ما يضيع وقت'],
  ['ثانيًا: إدارة الحلقة', 'm2', 'التفاعل مع الطلاب', 'بيشارك كل الطلاب ويسمعهم ويشجعهم'],
  ['ثانيًا: إدارة الحلقة', 'm3', 'تطبيق المنهج', 'بيطبّق أنشطة المنهج وأهدافه'],
  ['ثالثًا: المتابعة والتوثيق', 'f1', 'تسجيل الحلقات في ميعادها', 'التقييمات بتتسجل في نفس اليوم أو اللي بعده'],
  ['ثالثًا: المتابعة والتوثيق', 'f2', 'مهام الحلقة', 'النيوزليتر والتشجيع ولينكات المراجعة في وقتها'],
  ['ثالثًا: المتابعة والتوثيق', 'f3', 'التواصل مع أولياء الأمور', 'بيرد في وقته وبيبلّغ بأي حاجة مهمة'],
  ['رابعًا: النمو المهني', 'g1', 'الاستفادة من الملاحظات والتدريب', 'بيطبّق اللي اتقاله في الزيارة أو التدريب'],
  ['رابعًا: النمو المهني', 'g2', 'القدوة والسلوك', 'تعامله وكلامه قدوة للطلاب']
];
function migrate524_(ss) {
  if (isEmpty_(T.coachItems)) append_(T.coachItems, COACH_SEED.map(function (x) { return { section: x[0], key: x[1], name: x[2], hint: x[3], active: 'نعم' }; }));
  CACHE_ = {};
}

// ---------- 1) نقل طفل ----------
function moveTargets_(u, c) {
  return rows_(T.classes).filter(function (x) { return x.name !== c.name && x.program === c.program && inScope_(u, x) && clsShown_(x); }).map(function (x) { return x.name; });
}
function moveStudent(code, clsName, studentCode, toCls, fromN) {
  var u = need_(code), c = needFollowEdit_(u, clsName), term = currentTerm_(c.program);
  if (!term) throw new Error(noTermMsg_(c.program));
  var to = classByName_(norm_(toCls));
  if (!to || to.name === c.name) throw new Error('اختار المجموعة الجديدة');
  if (to.program !== c.program) throw new Error('المجموعة الجديدة لازم تبقى في نفس البرنامج');
  if (!inScope_(u, to) || isQualityOnly_(u)) throw new Error('المجموعة الجديدة مش ضمن صلاحياتك');
  var n = num_(fromN);
  if (!n || n < 1 || n > term.sessions) throw new Error('من أنهي حلقة؟ (1 لـ ' + term.sessions + ')');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var e = find_(T.enroll, function (r) { return r.term === term.code && r.cls === c.name && r.student === norm_(studentCode) && (r.status === ENROLLED || r.status === PENDING); });
    if (!e) throw new Error('الطالب مش مسجل في المجموعة دي');
    if (n <= (num_(e.from) || 1)) throw new Error('الطفل لسه داخل المجموعة من حلقة ' + (num_(e.from) || 1) + ' — اختار حلقة بعدها، أو امسحه من «تسجيل_الترم»');
    // الحلقات اللي اتسجلت له بعد النقل في مجموعته القديمة؟
    var after = by_(T.evals, 'term', 'cls', term.code, c.name).filter(function (r) { return r.student === e.student && Number(r.session) >= n; });
    if (after.length) throw new Error('فيه حلقات اتسجلت للطفل في المجموعة دي من حلقة ' + n + ' — اختار حلقة بعدها');
    var before = e.status;
    setCell_(T.enroll, e._r, 'status', MOVED); setCell_(T.enroll, e._r, 'until', n); setCell_(T.enroll, e._r, 'movedTo', to.name);
    var ex = find_(T.enroll, function (r) { return r.term === term.code && r.cls === to.name && r.student === e.student; });
    if (ex) { ex.status = ENROLLED; ex.from = n; ex.until = ''; ex.movedTo = ''; ex.by = u.name; update_(T.enroll, ex); }
    else append_(T.enroll, [{ term: term.code, cls: to.name, student: e.student, studentName: e.studentName, quran: e.quran, from: n, status: ENROLLED, by: u.name + ' (نقل من ' + c.name + ')' }]);
    audit_(u.name, 'تسجيل الترم', e.studentName, 'نقل', c.name + ' (' + before + ')', to.name + ' من ح' + n);
    return { status: 'ok', to: to.name, from: n };
  } finally { lock.releaseLock(); }
}

// ---------- 2) الطلاب والمجموعات من البوابة ----------
function addStudent(code, clsName, data) {
  var u = need_(code), c = needFollowEdit_(u, clsName), term = currentTerm_(c.program);
  if (!term) throw new Error(noTermMsg_(c.program));
  data = data || {};
  var name = norm_(data.name).replace(/\s+/g, ' ');
  if (name.length < 3) throw new Error('اكتب اسم الطالب كامل');
  if (rows_(T.enroll).some(function (e) { return e.term === term.code && e.cls === c.name && e.studentName === name && (e.status === ENROLLED || e.status === PENDING); })) throw new Error('الاسم ده موجود في المجموعة');
  var birth = norm_(data.birth);
  if (birth && ageAt_(birth, term.start) === null) throw new Error('تاريخ الميلاد مش مظبوط (زي 2014-05-20 أو السنة بس)');
  var ql = norm_(data.quran);
  if (ql && !rows_(T.quranLevels).some(function (q) { return q.section === classSection_(c) && q.name === ql; })) throw new Error('مستوى القرآن مش موجود');
  var from = num_(data.from) || 1;
  if (from < 1 || from > term.sessions) throw new Error('من حلقة: 1 لـ ' + term.sessions);
  // v6.4: الطالب اللي راجع ياخد نفس الكود — ولو فيه اسم قريب في السيستم بنسأل الأول
  var ex = norm_(data.existing);
  if (ex) {
    var es = find_(T.students, function (x) { return x.code === ex; });
    if (!es) throw new Error('الطالب ده مش موجود');
    if (rows_(T.enroll).some(function (e) { return e.term === term.code && e.student === ex && (e.status === ENROLLED || e.status === PENDING); }))
      throw new Error(es.name + ' مسجل في الترم ده في مجموعة تانية — انقله بدل ما تضيفه');
    var lk = LockService.getScriptLock(); lk.waitLock(20000);
    try {
      CACHE_ = {};
      if (birth && !norm_(es.birth)) setCell_(T.students, es._r, 'birth', birth);
      if (es.branch !== c.branch || es.section !== classSection_(c)) { setCell_(T.students, es._r, 'branch', c.branch); setCell_(T.students, es._r, 'section', classSection_(c)); }
      append_(T.enroll, [{ term: term.code, cls: c.name, student: ex, studentName: es.name, quran: ql, from: from, status: ENROLLED, by: u.name }]);
      audit_(u.name, 'الطلاب', ex, 'رجوع', '', es.name + ' — ' + c.name);
      return { code: ex, name: es.name, returning: true };
    } finally { lk.releaseLock(); }
  }
  if (!data.force) {
    var dups = similarStudents_(name, birth);
    if (dups.length) return { dups: dups };
  }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var sc = newStudentCode_();
    append_(T.students, [{ code: sc, name: name, section: classSection_(c), branch: c.branch, birth: birth, gender: ['ولد', 'بنت'].indexOf(norm_(data.gender)) !== -1 ? norm_(data.gender) : '' }]);
    append_(T.enroll, [{ term: term.code, cls: c.name, student: sc, studentName: name, quran: ql, from: from, status: ENROLLED, by: u.name }]);
    audit_(u.name, 'الطلاب', sc, 'إضافة', '', name + ' — ' + c.name);
    return { code: sc, name: name };
  } finally { lock.releaseLock(); }
}
// v6.4: تطابق الأسماء (همزات، ة/ه، ى/ي، مسافات) — نفس الاسم أو أول 3 أسماء، ولو تاريخ الميلاد مختلف بوضوح يبقى مش هو
function nameKey_(n) { return norm_(n).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ًٌٍَُِّْـ]/g, '').replace(/\s+/g, ' ').trim(); }
function similarStudents_(name, birth) {
  var k = nameKey_(name), t3 = k.split(' ').slice(0, 3).join(' '), out = [];
  var by = function (b) { var m = String(norm_(b)).match(/(\d{4})/); return m ? m[1] : ''; };
  rows_(T.students).forEach(function (s) {
    var sk = nameKey_(s.name);
    if (!(sk === k || (t3.split(' ').length === 3 && sk.split(' ').slice(0, 3).join(' ') === t3))) return;
    if (birth && s.birth && by(birth) && by(s.birth) && by(birth) !== by(s.birth)) return;
    var last = by_(T.enroll, 'student', '', s.code).slice().pop();
    var tm = last ? find_(T.terms, function (t) { return t.code === last.term; }) : null;
    out.push({ code: s.code, name: s.name, birth: norm_(s.birth), branch: s.branch, lastCls: last ? last.cls : '', lastTerm: tm ? tm.name : (last ? last.term : '') });
  });
  return out.slice(0, 8);
}
// v6.4: دمج طالبين مكررين (للأدمن): كل سجلات الكود القديم بتتنقل للكود اللي هيفضل، والقديم بيتعلّم «مدموج»
function mergeStudents(code, keep, drop) {
  var u = needAdmin_(code);
  keep = norm_(keep); drop = norm_(drop);
  if (!keep || !drop || keep === drop) throw new Error('اختار طالبين مختلفين');
  var a = find_(T.students, function (x) { return x.code === keep; }), b = find_(T.students, function (x) { return x.code === drop; });
  if (!a || !b) throw new Error('الكود مش موجود');
  var live = liveTerms_();
  var both = rows_(T.enroll).filter(function (e) { return live[e.term] && (e.status === ENROLLED || e.status === PENDING) && (e.student === keep || e.student === drop); });
  if (both.some(function (e) { return e.student === keep; }) && both.some(function (e) { return e.student === drop; })) throw new Error('الاتنين مسجلين في الترم الحالي — اسحب واحد الأول');
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  var moved = 0;
  try {
    Object.keys(T).forEach(function (k) {
      var t = T[k]; if (!t || !t.cols || t === T.students) return;
      var keys = t.cols.map(function (c) { return c[0]; });
      var col = keys.indexOf('student') !== -1 ? 'student' : (/^case_/.test(k) && keys.indexOf('subject') !== -1 && KINDS[k.slice(5)] && KINDS[k.slice(5)].subject === 'student' ? 'subject' : '');
      if (!col) return;
      CACHE_ = {};
      rows_(t).forEach(function (r) { if (r[col] === drop) { setCell_(t, r._r, col, keep); if (keys.indexOf('studentName') !== -1) setCell_(t, r._r, 'studentName', a.name); moved++; } });
    });
    CACHE_ = {};
    if (!norm_(a.birth) && norm_(b.birth)) setCell_(T.students, a._r, 'birth', b.birth);
    setCell_(T.students, b._r, 'name', b.name + ' (مدموج في ' + keep + ')');
    audit_(u.name, 'الطلاب', drop, 'دمج', drop, keep + ' — ' + moved + ' سجل');
  } finally { lock.releaseLock(); }
  return { status: 'ok', moved: moved };
}
API_FUNCS.mergeStudents = mergeStudents;
// v6.4: رحلة الطالب على كل الترمات (تمهيدي … تينز) — سطر لكل ترم
function studentJourney_(studentCode) {
  var terms = {}; rows_(T.terms).forEach(function (t) { terms[t.code] = t; });
  var users = {}; rows_(T.users).forEach(function (x) { users[x.code] = x.name; });
  var evs = by_(T.evals, 'student', '', studentCode).slice();
  var exs = rows_(T.exams).filter(function (r) { return r.student === studentCode && r.att === 'حاضر'; });
  var seen = {};
  return by_(T.enroll, 'student', '', studentCode).slice().map(function (e) {
    var key = e.term + '|' + e.cls; if (seen[key]) return null; seen[key] = 1;
    var c = classByName_(e.cls), t = terms[e.term] || {}, ev = evs.filter(function (r) { return r.term === e.term; });
    var n = ev.length, at = ev.filter(function (r) { return r.att === 'حاضر' || r.att === 'متأخر' || r.att === 'تعويضي'; }).length;
    var m = function (k) { var xs = ev.map(function (r) { return num_(r[k]); }).filter(function (x) { return x !== null; }); return xs.length ? Math.round(avg_(xs) * 10) / 10 : null; };
    var o = { term: t.name || e.term, termCode: e.term, status: t.status || '', cls: e.cls, level: c ? c.level : '', branch: c ? c.branch : '', coach: c ? (users[c.coach] || '') : '',
              enroll: e.status, quran: e.quran || '', sessions: n, attRate: n ? Math.round(at / n * 100) : null, hifz: m('hifz'), tajweed: m('tajweed'), exams: {} };
    exs.filter(function (r) { return r.term === e.term; }).forEach(function (r) { o.exams[r.exam] = num_(r.total); });
    return o;
  }).filter(Boolean);
}
function renameStudent(code, clsName, studentCode, name) {
  var u = need_(code), c = needFollowEdit_(u, clsName);
  name = norm_(name).replace(/\s+/g, ' ');
  if (name.length < 3) throw new Error('اكتب الاسم كامل');
  var st = find_(T.students, function (x) { return x.code === norm_(studentCode); });
  if (!st) throw new Error('الطالب مش موجود');
  if (!rows_(T.enroll).some(function (e) { return e.student === st.code && e.cls === c.name; })) throw new Error('الطالب مش في المجموعة دي');
  var before = st.name;
  setCell_(T.students, st._r, 'name', name);
  rows_(T.enroll).forEach(function (e) { if (e.student === st.code) setCell_(T.enroll, e._r, 'studentName', name); });
  audit_(u.name, 'الطلاب', st.code, 'الاسم', before, name);
  return { status: 'ok' };
}
function canManageClasses_(u) { return isAdmin_(u) || has_(u, [R_.gm, R_.bm]) || (has_(u, [R_.coord]) && !!Number(cfg_('coordClasses'))); }   // v6.5.2: المنسق كمان لو الإعداد شغال
var CLASS_EDIT = ['branch', 'program', 'level', 'coach', 'assistant', 'day', 'slot', 'quranSlot', 'quranTeach', 'quranTo'];
function classAdmin(code) {
  var u = need_(code);
  if (!canManageClasses_(u)) throw new Error('إدارة المجموعات للأدمن والمديرين والمنسق (لو مسموحله)');
  var users = usersByCode_();
  var coaches = rows_(T.users).filter(function (x) { return x.active !== 'لا' && list_(x.roles).indexOf(R_.coach) !== -1; }).map(function (x) { return { code: x.code, name: x.name, branch: x.branch }; })
    .sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
  var classes = rows_(T.classes).filter(function (c) { return inScope_(u, c); }).map(function (c) {
    var t = currentTerm_(c.program), o = { name: c.name, coachName: users[c.coach] ? users[c.coach].name : c.coach, assistantName: users[c.assistant] ? users[c.assistant].name : c.assistant,
      kids: t ? rosterAll_(t, c.name).length : 0, past: clsPast_(c) };
    CLASS_EDIT.forEach(function (k) { o[k] = norm_(c[k]); });
    return o; });
  return { classes: classes, coaches: coaches,
           branches: rows_(T.branches).filter(function (b) { return !u.branch.length || u.branch.indexOf(b.code) !== -1; }).map(function (b) { return { code: b.code, name: b.name }; }),
           programs: rows_(T.programs).filter(function (p) { return !u.section.length || u.section.indexOf(p.section) !== -1; }).map(function (p) {
             var pl = progPlan_(p.code) || {};
             return { code: p.code, name: p.name, section: p.section, nDays: pl.days || 1, parts: !!pl.parts, small: p.type === SMALL_,   // v7.7
                      levels: rows_(T.levels).filter(function (l) { return l.section === p.section; }).map(function (l) { return l.name; }),
                      quranLevels: rows_(T.quranLevels).filter(function (q) { return q.section === p.section; }).map(function (q) { return q.name; }) }; }),
           days: classDayOptions_() };
}
// v6.5: البرنامج اللي حلقته على جزئين (الأونلاين) ليه أزواج أيام ثابتة. v7.7: غير كده كل برنامج ليه أيام بعدد حلقاته في الأسبوع
var DAYS7_ = ['السبت', 'الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة'], DAY_PAIRS_ = ['السبت + الخميس', 'الأحد + التلات', 'الاتنين + الأربع'];
function classDayOptions_() {
  return rows_(T.terms).some(function (t) { return (t.status === 'حالي' || t.status === 'قادم') && termInfo_(t).parts; }) ? DAY_PAIRS_.concat(DAYS7_) : DAYS7_;
}
// أرقام البرنامج دلوقتي: الترم الحالي أو الجاي (null = لسه مالوش ترم)
function progPlan_(program) {
  var t = rows_(T.terms).filter(function (x) { return x.program === program && x.status === 'حالي'; })[0] || nextTerm_(program); return t ? termInfo_(t) : null;
}
function daysTxt_(n) { return n === 2 ? 'يومين' : n + ' أيام'; }
// أيام مظبوطة لمجموعة في الترم ده: العدد صح ومن غير تكرار، ومترتبة من السبت
function dayFix_(plan, day) {
  if (!plan) return norm_(day);
  var ds = norm_(day).split(/\s*[+،,]\s*/).filter(String), n = plan.days || 1;
  if (ds.length !== n || ds.some(function (x, i) { return DAYS7_.indexOf(x) === -1 || ds.indexOf(x) !== i; })) throw new Error(n === 1 ? 'اختار اليوم' : plan.parts ? 'اختار ' + daysTxt_(n) + ' الحلقة' : 'البرنامج ده ' + (n === 2 ? 'حلقتين' : n + ' حلقات') + ' في الأسبوع. اختار ' + daysTxt_(n));
  return ds.sort(function (a, b) { return DAYS7_.indexOf(a) - DAYS7_.indexOf(b); }).join(' + ');
}
function saveClass(code, data, isNew) {
  var u = need_(code);
  if (!canManageClasses_(u)) throw new Error('إدارة المجموعات للأدمن والمديرين والمنسق (لو مسموحله)');
  data = data || {};
  var name = norm_(data.name).replace(/\s+/g, ' ');
  if (name.length < 2) throw new Error('اكتب اسم المجموعة');
  var users = usersByCode_(), isCoach = function (k) { return users[k] && list_(users[k].roles).indexOf(R_.coach) !== -1; };
  var row = { name: name }; CLASS_EDIT.forEach(function (k) { row[k] = norm_(data[k]).slice(0, 120); });
  if (!find_(T.branches, function (b) { return b.code === row.branch; })) throw new Error('اختار الفرع');
  var prog = find_(T.programs, function (p) { return p.code === row.program; }); if (!prog) throw new Error('اختار البرنامج');
  if (row.coach && !isCoach(row.coach)) throw new Error('اختار المربي من القايمة');
  if (row.assistant && !isCoach(row.assistant)) throw new Error('اختار الكو-كوتش من القايمة');
  if (row.coach && row.coach === row.assistant) throw new Error('المربي والكو-كوتش نفس الشخص');
  if (!inScope_(u, row)) throw new Error('الفرع أو القسم ده مش ضمن صلاحياتك');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var old = find_(T.classes, function (c) { return c.name === name; });
    if (row.day && !(old && norm_(old.day) === row.day)) row.day = dayFix_(progPlan_(row.program), row.day);   // v7.7
    if (isNew) {
      if (old) throw new Error('فيه مجموعة بنفس الاسم');
      append_(T.classes, [row]);
      audit_(u.name, 'المجموعات', name, 'إضافة', '', [row.program, row.coach].join(' / '));
    } else {
      if (!old) throw new Error('المجموعة مش موجودة');
      if (!inScope_(u, old)) throw new Error('المجموعة دي مش ضمن صلاحياتك');
      if (row.program !== old.program && rows_(T.enroll).some(function (e) { return e.cls === name; })) throw new Error('فيه طلاب متسجلين — مينفعش تغيّر البرنامج');
      CLASS_EDIT.forEach(function (k) { if (k === 'slot' && data.slot === undefined) return; if (norm_(old[k]) !== row[k]) { audit_(u.name, 'المجموعات', name, k, norm_(old[k]), row[k]); setCell_(T.classes, old._r, k, row[k]); } });
    }
    return { status: 'ok' };
  } finally { lock.releaseLock(); }
}

// ---------- 3) ⬇️ Excel ----------
function exportData(code, clsName) {
  var u = need_(code);
  if (!has_(u, FOLLOW_ROLES) && !isAdmin_(u)) throw new Error('التحميل للمتابعة والإدارة');
  var ok = {};
  if (clsName) { ok[needFollow_(u, clsName).name] = true; }
  else followClasses_(u).forEach(function (c) { ok[c.name] = true; });
  var live = liveTerms_();
  var pick = function (t, filter) {
    var rs = rows_(t).filter(filter);
    var cs = t.cols.filter(function (c) { return c[0] !== 'coachSent' && (TYPE_CONTENT_.concat(GEN_CONTENT_.slice(6), TASK_FREE_).indexOf(c[0]) === -1 || rs.some(function (r) { return norm_(r[c[0]]) !== ''; })); });   // v8.0: عمود داخلي / v8.1: معايير نوع الحلقة لو اتسجل فيها
    var nm = {}, gn = {}; rows_(T.criteria).forEach(function (r) { if (TYPE_CONTENT_.indexOf(r.key) !== -1) nm[r.key] = r.name; else if (GEN_CONTENT_.indexOf(r.key) !== -1) gn[r.key] = gn[r.key] && gn[r.key] !== r.name ? '-' : r.name; });
    Object.keys(gn).forEach(function (k) { if (gn[k] !== '-') nm[k] = gn[k]; }); if (t === T.classLog) tasks_().forEach(function (x) { nm[x[0]] = x[1]; });   // v8.4: اسم المعيار والمهمة بدل «معيار 1»
    return [cs.map(function (c) { return nm[c[0]] || c[1]; })].concat(rs.map(function (r) { return cs.map(function (c) { var v = r[c[0]]; return v instanceof Date ? norm_(v) : v; }); }));
  };
  var inCls = function (r) { return ok[r.cls] && (!r.term || live[r.term] || !Object.keys(live).length); };
  var sheets = [
    { name: 'المجموعات', rows: pick(T.classes, function (r) { return ok[r.name]; }) },
    { name: 'الطلاب', rows: pick(T.enroll, inCls) },
    { name: 'الحلقات', rows: pick(T.classLog, inCls) },
    { name: 'التقييمات', rows: pick(T.evals, inCls) },
    { name: 'الزيارات', rows: pick(T.visits, function (r) { return ok[r.cls]; }) },
    { name: 'الإنذارات', rows: pick(T.warns, function (r) { return ok[r.cls] && r.status !== 'ملغي'; }) }
  ];
  if (canViewKind_(u, 'complaint')) sheets.push({ name: 'الشكاوى', rows: pick(T.case_complaint, function (r) { return ok[r.cls] && scopeOk_(u, r); }) });
  if (canViewKind_(u, 'quran')) sheets.push({ name: 'خطط القرآن', rows: pick(T.case_quran, function (r) { return ok[r.cls] && scopeOk_(u, r); }) });
  if (canSeeMeet_(u) && !clsName) {
    var mine = {}; meetCoaches_(u).forEach(function (c) { mine[c.code] = 1; });
    sheets.push({ name: 'حضور المربين', rows: pick(T.meetAtt, function (r) { return mine[r.coach]; }) });
  }
  return { file: (clsName ? clsName : 'مشكاة') + ' - ' + norm_(today_()), sheets: sheets };
}

// ---------- 4) ملف المربي ----------
function canCoachProfile_(u) { return canSeeMeet_(u); }
function canEvalCoach_(u) { return isAdmin_(u) || has_(u, [R_.coord, R_.academic, R_.quality, R_.gm, R_.bm]); }
function coachRowOk_(u, coachCode) { return meetCoaches_(u).some(function (c) { return c.code === coachCode; }); }
function coachItems_() {
  return rows_(T.coachItems).filter(function (r) { return r.key && r.name && r.active !== 'لا'; }).map(function (r) { return { section: r.section, key: r.key, name: r.name, hint: r.hint || '' }; });
}
function coachEvalMeta(code) {
  var u = need_(code);
  if (!canCoachProfile_(u)) throw new Error('تقييم المربين للمتابعة والإدارة');
  var secs = []; coachItems_().forEach(function (i) { if (secs.indexOf(i.section) === -1) secs.push(i.section); });
  return { items: coachItems_(), sections: secs, scale: COORD_SCALE };
}
function coachMetrics_(coachCode, from, to, mp) {   // mp = فترة الترم: التدريب بيتحسب على الترم اللي اتحدد له (v8.6)
  var tf = mp ? trainForMap_() : null;
  var cls = coachClasses_(coachCode).filter(function (c) { return currentTerm_(c.program) && clsShown_(c); });
  var logs = 0, onTime = 0, late = 0, missed = 0, missing = 0, tasksOpen = 0, subs = 0;
  cls.forEach(function (c) {
    var t = currentTerm_(c.program), nowW = weekNow_(t);
    if (c.coach === coachCode) missing += sessionList_(t, c.name).filter(function (s) { return s.status === 'open' && s.week < nowW; }).length;
    classLogRows_(t, c.name).forEach(function (lg) {
      if (!inRange_(lg.date || lg.time, from, to)) return;
      if (lg.coachCode !== coachCode && !(c.coach === coachCode && lg.mode !== 'بديل')) return;
      logs++; if (lg.timing === 'في ميعاده') onTime++; else if (lg.timing === 'متأخر') late++; else missed++;
      if (taskNotDone_(lg)) tasksOpen++;   // v5.33: المنسق راجع ولقاها «ما اتبعتش»
    });
  });
  rows_(T.classLog).forEach(function (lg) { if (lg.coachCode === coachCode && lg.mode === 'بديل' && inRange_(lg.date || lg.time, from, to)) subs++; });
  var att = { yes: 0, excused: 0, no: 0 };
  rows_(T.meetAtt).forEach(function (r) { if (r.coach !== coachCode || r.kind === TRIP_KIND || !(tf && tf[r.meet] ? (mp.live ? !!mp.live[tf[r.meet]] : tf[r.meet] === mp.key) : inRange_(r.date, from, to))) return; if (r.att === MEET_ATT[0]) att.yes++; else if (r.att === MEET_ATT[1]) att.excused++; else att.no++; });
  var warns = coachWarns_(coachCode).filter(function (r) { return inRange_(r.time, from, to); });
  return { groups: cls.length, logs: logs, onTimePct: logs ? Math.round(onTime / logs * 100) : null, late: late, missed: missed, missing: missing, tasksOpen: tasksOpen,
           subs: subs, meetYes: att.yes, meetExcused: att.excused, meetNo: att.no, warns: warns.length };
}
function coachProfile(code, coachCode, from, to) {
  var u = need_(code);
  if (!canCoachProfile_(u)) throw new Error('ملف المربي للمتابعة والإدارة');
  coachCode = norm_(coachCode);
  var cu = find_(T.users, function (x) { return x.code === coachCode; });
  if (!cu || !coachRowOk_(u, coachCode)) throw new Error('المربي ده مش ضمن صلاحياتك');
  var f = parseDate_(norm_(from)), t = parseDate_(norm_(to));
  var cls = coachClasses_(coachCode), names = {}; cls.forEach(function (c) { names[c.name] = c; });
  var meet = {}; rows_(T.meetAtt).forEach(function (r) { if (r.coach !== coachCode) return; var k = meet[r.kind] = meet[r.kind] || { yes: 0, excused: 0, total: 0, list: [] };
    k.total++; if (r.att === MEET_ATT[0]) k.yes++; else if (r.att === MEET_ATT[1]) k.excused++; k.list.push({ date: norm_(r.date), att: r.att, note: r.note }); });
  Object.keys(meet).forEach(function (k) { meet[k].list.sort(function (a, b) { return a.date < b.date ? 1 : -1; }); meet[k].list = meet[k].list.slice(0, 8); });
  var visits = rows_(T.visits).filter(function (v) { return names[v.cls] && (!v.coach || v.coach === cu.name || names[v.cls].coach === coachCode); }).map(function (v) {
    return { date: norm_(v.date || v.time).slice(0, 10), cls: v.cls, by: v.coordName, kind: v.kind || 'زيارة', avg: v.avg, followDate: norm_(v.followDate), summary: v.summary }; }).reverse();
  var caseList = function (k, pred) { if (!canViewKind_(u, k)) return null; return rows_(T['case_' + k]).filter(pred).filter(function (r) { return caseVisible_(u, k, r); })
    .map(function (r) { return { id: r.id, time: norm_(r.time).slice(0, 10), name: r.subjectName, cls: r.cls, status: r.status, result: r.result, cycle: r.cycle }; }).reverse(); };
  var complaints = caseList('complaint', function (r) { return names[r.cls]; });
  var dev = caseList('coachDev', function (r) { return r.subject === coachCode; });
  var training = caseList('training', function (r) { return String(r.attendees || '').indexOf(cu.name) !== -1; });
  var evs = rows_(T.coachEval).filter(function (r) { return r.coach === coachCode; }).map(function (r) {
    return { id: r.id, time: norm_(r.time), by: r.byName, from: norm_(r.from), to: norm_(r.to), scores: jparse_(r.scores, {}), avg: r.avg, metrics: jparse_(r.metrics, {}),
             strengths: jparse_(r.strengths, []), improve: jparse_(r.improve, []), plan: r.plan, notes: r.notes }; }).reverse();
  var users = usersByCode_();
  return { code: cu.code, name: cu.name, branch: cu.branch, contract: cu.contract, m: coachMetrics_(coachCode, f, t), from: norm_(from), to: norm_(to),
           classes: cls.filter(clsShown_).map(function (c) { return { name: c.name, role: c.coach === coachCode ? 'أساسي' : 'كو-كوتش', level: c.level, other: users[c.coach === coachCode ? c.assistant : c.coach] ? users[c.coach === coachCode ? c.assistant : c.coach].name : '' }; }),
           meet: meet, visits: visits.slice(0, 30), complaints: complaints, warns: coachWarns_(coachCode).map(warnView_).reverse(), training: training, dev: dev, evals: evs,
           canEval: canEvalCoach_(u) && u.code !== coachCode, canDev: canEditKind_(u, 'coachDev') };
}
function saveCoachEval(code, coachCode, data) {
  var u = need_(code);
  if (!canEvalCoach_(u)) throw new Error('تقييم المربين للمنسق والهيد والجودة والإدارة');
  coachCode = norm_(coachCode);
  if (coachCode === u.code) throw new Error('مينفعش تقيّم نفسك');
  var cu = find_(T.users, function (x) { return x.code === coachCode; });
  if (!cu || !coachRowOk_(u, coachCode)) throw new Error('المربي ده مش ضمن صلاحياتك');
  data = data || {};
  var items = coachItems_(), sc = data.scores || {}, out = {}, miss = [], vals = [];
  items.forEach(function (it) {
    var x = sc[it.key] || {}, v = x.v === 'NO' ? 'NO' : Number(x.v);
    if (v !== 'NO' && !(v >= 1 && v <= 4)) { miss.push(it.name); return; }
    out[it.key] = { v: v }; var note = norm_(x.n).slice(0, 300); if (note) out[it.key].n = note;
    if (v !== 'NO') vals.push(v);
  });
  if (miss.length) throw new Error('ناقص تقييم: ' + miss.slice(0, 4).join('، ') + (miss.length > 4 ? ' و' + (miss.length - 4) + ' كمان' : '') + ' — اختار درجة أو N/O');
  var f = parseDate_(norm_(data.from)), t = parseDate_(norm_(data.to));
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var n = 0; rows_(T.coachEval).forEach(function (r) { var m = norm_(r.id).match(/^M(\d+)$/); if (m) n = Math.max(n, Number(m[1])); });
    var row = { id: 'M' + (n + 1), time: new Date(), by: u.code, byName: u.name, coach: cu.code, coachName: cu.name, from: norm_(data.from), to: norm_(data.to),
                scores: JSON.stringify(out), avg: vals.length ? Math.round(avg_(vals) * 100) / 100 : '', metrics: JSON.stringify(coachMetrics_(cu.code, f, t)),
                strengths: JSON.stringify(visitList_(data.strengths, 3)), improve: JSON.stringify(visitList_(data.improve, 3)),
                plan: norm_(data.plan).slice(0, 1000), notes: norm_(data.notes).slice(0, 1500) };
    append_(T.coachEval, [row]);
    audit_(u.name, 'تقييم_المربين', row.id, 'إضافة', '', cu.name + ' — ' + row.avg);
    return { id: row.id, avg: row.avg };
  } finally { lock.releaseLock(); }
}

// ---------- ربط ----------
(function () {
  var fc = API_FUNCS.followClass;
  API_FUNCS.followClass = function (code, clsName) {
    var r = fc.apply(null, arguments), u = need_(code), c = classByName_(clsName);
    r.moveTargets = c && !isQualityOnly_(u) ? moveTargets_(u, c) : [];
    r.canEdit = !isQualityOnly_(u);
    return r;
  };
  var fh = API_FUNCS.followHome;
  API_FUNCS.followHome = function (code) {
    var r = fh.apply(null, arguments), u = need_(code);
    r.canClasses = canManageClasses_(u); r.canExport = true;
    return r;
  };
  var lg = API_FUNCS.login;
  API_FUNCS.login = function (code) {
    var r = lg.apply(null, arguments);
    if (r && r.success) {
      var u = userByCode_(code);
      if (u) {
        var at = r.views.indexOf('acad') !== -1 ? r.views.indexOf('acad') + 1 : r.views.length;
        if (canViewKind_(u, 'quran')) r.views.splice(at, 0, 'qplans');
        if (canViewKind_(u, 'complaint')) r.views.splice(at, 0, 'complaints');
        var others = KIND_ORDER.filter(function (k) { return k !== 'quran' && k !== 'complaint' && canViewKind_(u, k); });
        if (!others.length) r.views = r.views.filter(function (v) { return v !== 'acad'; });
        r.canClasses = canManageClasses_(u);
      }
    }
    return r;
  };
})();
API_FUNCS.moveStudent = moveStudent; API_FUNCS.addStudent = addStudent; API_FUNCS.renameStudent = renameStudent;
API_FUNCS.classAdmin = classAdmin; API_FUNCS.saveClass = saveClass; API_FUNCS.exportData = exportData;
API_FUNCS.coachProfile = coachProfile; API_FUNCS.coachEvalMeta = coachEvalMeta; API_FUNCS.saveCoachEval = saveCoachEval;


// ======================================================================
//   v5.42: 📊 KPIs المربين — درجة من 100 لكل مربي في فترة (شهر أو الترم كله)
//   كل KPI نسبة من 100، والدرجة = متوسط موزون للـ KPIs اللي ليها بيانات (الأوزان في «الإعدادات»)،
//   وبعدين بيتخصم عن كل إنذار. للمنسق والهيد والجودة والإدارة بس — المربي ما بيشوفش.
// ======================================================================
var KPI_DEFS = [['log', 'تسجيل الحلقات وتقييمها في الميعاد'], ['asmt', 'تسليم تقييم الميد / الفاينال'], ['tasks', 'مهام الحلقة (النيوزليتر واللينكات والتسميع)'], ['meet', 'حضور الاجتماعات والتدريبات'],
                ['visit', 'الزيارات الصفية'], ['eval', 'تقييم المنسق'], ['att', 'حضور طلاب المجموعة']];
// v5.44: المجموعة اللي فيها مربي أساسي ومساعد = فريق واحد: بنود المجموعة (الحلقات، التقييمات، المهام، حضور الطلاب، الزيارات)
// بتتحسب للمجموعة كلها وتتحط للاتنين بنفس الرقم، مهما مين فيهم اللي سجّل. البنود الشخصية (الاجتماعات، تقييم المنسق، الإنذارات) لكل واحد لوحده.
// حلقات «بديل»: بتتحسب للمربي البديل اللي سجّلها، مش لفريق المجموعة.
function coachKpi_(coachCode, from, to, mp) {   // mp = فترة اجتماعات الترم (v7.0)
  var cls = coachClasses_(coachCode).filter(function (c) { return currentTerm_(c.program) && clsShown_(c); }), names = {}, k = {}, info = {};
  cls.forEach(function (c) { names[c.name] = c; });
  var users = {}; rows_(T.users).forEach(function (x) { users[x.code] = x.name; });
  var partners = []; cls.forEach(function (c) { [c.coach, c.assistant].forEach(function (x) { if (x && x !== coachCode && partners.indexOf(users[x] || x) === -1) partners.push(users[x] || x); }); });
  var pct = function (a, b) { return b ? Math.round(a / b * 100) : null; };
  // حلقات الفريق (مش بديل) + الحلقات اللي هو سجّلها بديل في مجموعات تانية
  var logs = [];
  cls.forEach(function (c) { classLogRows_(currentTerm_(c.program), c.name).forEach(function (lg) { if (lg.mode !== 'بديل' || lg.coachCode === coachCode) logs.push(lg); }); });
  rows_(T.classLog).forEach(function (lg) { if (lg.mode === 'بديل' && lg.coachCode === coachCode && !names[lg.cls]) logs.push(lg); });
  logs = logs.filter(function (lg) { return inRange_(lg.date || lg.time, from, to); });
  // 1) الالتزام: في ميعادها = 1، متأخر = ½، فائت أو ما اتسجلتش = 0
  var on = 0, late = 0, missed = 0, miss = 0;
  logs.forEach(function (lg) { if (lg.timing === 'في ميعاده') on++; else if (lg.timing === 'متأخر') late++; else missed++; });
  // v6.4: الحلقة اللي ما اتسجلتش بتتحسب على طول بعد الميعاد (اليوم اللي بعدها الساعة 1 الضهر): نص لحد «فائت»، وبعدها صفر
  var pend = 0;
  cls.forEach(function (c) { var t = currentTerm_(c.program), nowW = weekNow_(t);
    sessionList_(t, c.name).forEach(function (s) { if (s.status !== 'open') return;
      var d = schedDate_(t, c, s.n);
      if (!d) { if (s.week < nowW) miss++; return; }
      if (!inRange_(d, from, to)) return;
      var tm = timing_(d); if (tm === 'في ميعاده') return;
      if (tm === 'متأخر') pend++; else miss++; }); });
  k.log = pct(on + (late + pend) / 2, logs.length + miss + pend);
  info.log = logs.length + miss + pend ? (logs.length + miss + pend) + ' حلقة: ' + on + ' في ميعادها، ' + late + ' متأخر، ' + missed + ' فائت' +
    (pend ? '، ' + pend + ' عدّى ميعادها ولسه ما اتسجلتش' : '') + (miss ? '، ' + miss + ' ما اتسجلتش' : '') : '';
  // 2) تقييم الميد / الفاينال (من «📝 التقييمات»): في الميعاد = 1، متأخر = ½، ما اتسلّمش بعد الميعاد = 0
  var subs = {}; rows_(T.asmtSubmit).forEach(function (s) { subs[s.asmt + '|' + s.cls] = s; });
  var aGot = 0, aN = 0, aLate = 0, aMiss = 0, aNames = [];
  rows_(T.asmt).forEach(function (r) { var a = asmtDef_(r);
    asmtClasses_(a).forEach(function (c) { if (!names[c.name]) return;
      var due = asmtDueFor_(a, c), sub = subs[a.id + '|' + c.name]; if (!due || !inRange_(due.day, from, to)) return;
      if (sub) { aN++; if (sub.late === 'نعم') { aGot += 0.5; aLate++; } else aGot++; }
      else if (today_() > due.day) { aN++; aMiss++; } else return;
      if (aNames.indexOf(a.kind || a.name) === -1) aNames.push(a.kind || a.name); }); });
  // v7.1: دار — درجات الميد والفاينال نفسها (سجل_الاختبارات): كل طفل في الميعاد = 1، متأخر = ½، ناقص بعد الميعاد = 0
  var exGot = 0, exN = 0, exTxt = [];
  cls.forEach(function (c) { if (!examOn_(c)) return; var t = currentTerm_(c.program);
    [['ميد', t.mid], ['فاينال', t.final]].forEach(function (e) {
      if (!e[1] || e[1] < t.startWeek || !examTpl_(c, e[0]).qMax) return;
      var last = schedDate_(t, c, e[1] * t.days); if (!last || !inRange_(last, from, to)) return;
      var lim = addDays_(last, (Number(cfg_('examDays')) || 7) + 1), kids = rosterAll_(t, c.name), got = {}, ok = 0, lt = 0; if (!kids.length) return;
      rows_(T.exams).forEach(function (r) { if (r.term === t.code && r.cls === c.name && r.exam === e[0]) got[r.student] = r; });
      kids.forEach(function (x) { var r = got[x.code], at = r ? asDate_(r.time) : null; if (!r) return; if (at && at >= lim) lt++; else ok++; });
      if (new Date() < lim && ok + lt < kids.length) return;   // لسه في الميعاد
      exN++; exGot += (ok + lt / 2) / kids.length;
      exTxt.push(e[0] + (cls.length > 1 ? ' (' + c.name + ')' : '') + ': ' + ok + ' من ' + kids.length + ' في الميعاد' + (lt ? '، ' + lt + ' متأخر' : '') + (kids.length - ok - lt ? '، ' + (kids.length - ok - lt) + ' ناقص' : '')); }); });
  k.asmt = pct(aGot + exGot, aN + exN);
  info.asmt = aN ? aN + ' تقييم (' + aNames.join('، ') + '): ' + (aN - aLate - aMiss) + ' في الميعاد' + (aLate ? '، ' + aLate + ' متأخر' : '') + (aMiss ? '، ' + aMiss + ' ما اتسلّمش' : '') : '';
  if (exTxt.length) info.asmt = (info.asmt ? info.asmt + ' • ' : '') + exTxt.join(' • ');
  // 3) مهام الحلقة اللي المنسق راجعها + 7) حضور الطلاب
  var tDone = 0, tN = 0, tLate = 0, pres = 0, abs = 0;
  logs.forEach(function (lg) {
    tasks_().forEach(function (tk) { var v = taskVal_(lg, tk[0]); if (!v || v === NA_TASK) return; tN++; if (v === DONE) tDone++; else if (v === LATE_TASK) { tDone += 0.5; tLate++; } });   // v8.0: اتأخر = نص
    pres += Number(lg.present) || 0; abs += Number(lg.absent) || 0; });
  k.tasks = pct(tDone, tN); info.tasks = tN ? (tDone - tLate / 2) + ' من ' + tN + ' اتبعت' + (tLate ? '، ' + tLate + ' اتأخر' : '') : '';
  var m = mp ? coachMetrics_(coachCode, mp.from, mp.to, mp) : coachMetrics_(coachCode, from, to);   // من هنا بنستخدم الاجتماعات بس
  // 4) الاجتماعات: حضر ÷ (حضر + غاب) — المعتذر ما بيتحسبش
  k.meet = pct(m.meetYes, m.meetYes + m.meetNo); info.meet = (m.meetYes + m.meetNo + m.meetExcused) ? 'حضر ' + m.meetYes + '، غاب ' + m.meetNo + (m.meetExcused ? '، اعتذر ' + m.meetExcused : '') : '';
  // 5) الزيارات الصفية (متوسط من 4)
  var vs = [], lastV = '';
  rows_(T.visits).forEach(function (v) { if (!names[v.cls]) return;   // v5.44: زيارات المجموعة للفريق كله
    var vd = norm_(v.date || v.time).slice(0, 10); if (vd > lastV) lastV = vd;
    if (!inRange_(v.date || v.time, from, to)) return; var a = Number(v.avg); if (a > 0) vs.push(a); });
  var vAvg = vs.length ? vs.reduce(function (a, b) { return a + b; }, 0) / vs.length : null;
  k.visit = vAvg == null ? null : Math.min(100, Math.round(vAvg / 4 * 100)); info.visit = (vs.length ? vs.length + ' زيارة، المتوسط ' + Math.round(vAvg * 10) / 10 + ' من 4. ' : '') + (lastV ? 'آخر زيارة ' + lastV : 'ما اتزارش لسه');   // v5.45
  // 6) تقييم المنسق (متوسط من 4)
  var lastE = ''; rows_(T.coachEval).forEach(function (r) { if (r.coach === coachCode) { var ed0 = norm_(r.time).slice(0, 10); if (ed0 > lastE) lastE = ed0; } });
  var es = rows_(T.coachEval).filter(function (r) { return r.coach === coachCode && inRange_(r.time, from, to) && Number(r.avg) > 0; }).map(function (r) { return Number(r.avg); });
  var eAvg = es.length ? es.reduce(function (a, b) { return a + b; }, 0) / es.length : null;
  k.eval = eAvg == null ? null : Math.round(eAvg / 4 * 100); info.eval = (es.length ? es.length + ' تقييم، المتوسط ' + Math.round(eAvg * 10) / 10 + ' من 4. ' : '') + (lastE ? 'آخر تقييم ' + lastE : 'ما اتقيّمش لسه');   // v5.45
  // 7) حضور طلاب مجموعته في حلقاته
  k.att = pct(pres, pres + abs); info.att = (pres + abs) ? pres + ' حضور من ' + (pres + abs) : '';
  // الدرجة
  var wSum = 0, sSum = 0;
  KPI_DEFS.forEach(function (d) { var w = Number(config_('kpiW_' + d[0])) || 0; if (k[d[0]] == null || !w) return; wSum += w; sSum += w * k[d[0]]; });
  var xk = kpiExtra_(coachCode, from, to);   // v7.1: البنود الإضافية
  var shutK = cls.length > 0 && cls.every(function (c) { return currentTerm_(c.program).status !== 'حالي'; });   // v7.6
  kpiItems_().forEach(function (x) { var o = xk[x.id], w = num_(x.w) || 0, key = 'x_' + x.id; k[key] = o && o.n ? Math.round(o.sum / o.n) : null; if (shutK && k[key] === null) return;
    info[key] = o ? (o.n ? 'اتسجل ' + o.n + ' مرة' : '') + (o.miss ? (o.n ? '، ' : '') + '⏳ ' + o.miss + ' ناقص' : '') : ''; if (k[key] === null || !w) return; wSum += w; sSum += w * k[key]; });
  var warns = coachWarns_(coachCode).filter(function (r) { return inRange_(r.time, from, to); }).length;
  // v5.46: اعتذارات المربي عن حلقات في الفترة (بميعاد الحلقة) — كل اعتذار بيخصم، والأونلاين بدل الحضور نص
  var apN = 0, apW = 0;
  rows_(T.apol).forEach(function (r) { if (r.status === 'ملغي' || r.coach !== coachCode) return;
    var c0 = names[r.cls] || classByName_(r.cls), t0a = c0 ? currentTerm_(c0.program) : null, d0 = c0 && t0a && t0a.code === r.term ? schedDate_(t0a, c0, Number(r.session)) : null;
    if (!inRange_(d0 || r.time, from, to)) return; apN++; apW += APOL_KINDS[r.kind] || 1; });
  info.apol = apN ? apN + ' اعتذار' + (apW !== apN ? ' (= ' + apW + ')' : '') : '';
  var wAll = 0, nAll = 0, nGot = 0;   // v7.6: الدرجة ما بتظهرش لحد ما يبقى فيه بيانات كفاية، علشان المقارنة تبقى عادلة
  KPI_DEFS.map(function (d) { return [d[0], Number(config_('kpiW_' + d[0])) || 0]; }).concat(kpiItems_().map(function (x) { return ['x_' + x.id, num_(x.w) || 0]; })).forEach(function (x) { if (!x[1] || shutK && x[0].indexOf('x_') === 0 && k[x[0]] == null) return; wAll += x[1]; nAll++; if (k[x[0]] != null) nGot++; });
  var cover = wAll ? Math.round(wSum / wAll * 100) : 0, need = Number(cfg_('kpiMinData')) || 0;
  var score = wSum ? Math.max(0, Math.round(sSum / wSum - warns * (Number(config_('kpiWarnPenalty')) || 0) - apW * (Number(config_('kpiApologyPenalty')) || 0))) : null;
  var vLim = config_('visitWeeks') * 7, eLim = config_('coachEvalWeeks') * 7, t0 = null;
  cls.forEach(function (c) { var t = currentTerm_(c.program); if (t && t.start && (!t0 || t.start < t0)) t0 = t.start; });
  var due = function (last, lim) { var d = sinceIn_(last, t0); return d !== null && d > lim; };
  return { kpi: k, info: info, warns: warns, apol: apN, apolW: apW, score: cover < need ? null : score, cover: { pct: cover, got: nGot, all: nAll, few: cover < need }, partners: partners,
           visitDue: cls.length ? due(lastV, vLim) : false, evalDue: cls.length ? due(lastE, eLim) : false };   // v5.45
}
function coachKpis(code, period) {
  var u = need_(code);
  if (!canEvalCoach_(u)) throw new Error('KPIs المربين للمنسق والهيد والجودة والإدارة');
  var live = liveTerms_(), term = mainLive_(live), last = termTo_(term);   // v7.6
  var months = [];
  if (term && term.start) { var d = new Date(term.start.getFullYear(), term.start.getMonth(), 1), end = last || today_();
    while (d <= end) { months.push(d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2)); d = new Date(d.getFullYear(), d.getMonth() + 1, 1); } }
  period = norm_(period) || 'term';
  var from = null, to = null, mm = period.match(/^(\d{4})-(\d{2})$/);
  if (mm) { from = new Date(+mm[1], +mm[2] - 1, 1); to = new Date(+mm[1], +mm[2], 0); } else period = 'term';
  if (!mm && term && term.start) { from = startOfDay_(term.start); to = last; }
  var mp = period === 'term' && term && term.start ? meetPeriods_(term.program).filter(function (x) { return x.key === term.code; })[0] || null : null;   // v7.0
  if (mp) { mp.live = {}; mp.live[mp.key] = true; Object.keys(live).forEach(function (k) { mp.live[k] = true; }); }   // v8.6: تدريب اتحدد لترم أي برنامج شغال دلوقتي (دار أو الأونلاين) بيتحسب
  var list = meetCoaches_(u).map(function (c) { var x = coachKpi_(c.code, from, to, mp); x.code = c.code; x.name = c.name; x.cls = c.cls; return x; });
  list.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
  var its = kpiItems_().filter(function (x) { return !term || term.status === 'حالي' || list.some(function (c) { return c.kpi['x_' + x.id] != null; }); });   // v7.6
  return { period: period, months: months, defs: KPI_DEFS.map(function (d) { return { key: d[0], name: d[1], w: Number(config_('kpiW_' + d[0])) || 0 }; }).concat(its.map(function (x) { return { key: 'x_' + x.id, name: x.name, w: num_(x.w) || 0, extra: true, when: KPI_WHEN[x.when] + (x.when === 'weeks' ? ' (' + norm_(x.weeks) + ')' : ''), note: x.note }; })), admin: isAdmin_(u), minData: Number(cfg_('kpiMinData')) || 0,
           visitWeeks: config_('visitWeeks'), evalWeeks: config_('coachEvalWeeks'), penalty: Number(config_('kpiWarnPenalty')) || 0, apolPenalty: Number(config_('kpiApologyPenalty')) || 0, green: Number(config_('kpiGreen')) || 85, yellow: Number(config_('kpiYellow')) || 70, list: list };
}
API_FUNCS.coachKpis = coachKpis;
OPS_CONFIG.push(['kpiMinData', 60, 'درجة الـ KPI بتظهر لما يبقى فيه بيانات لـ % من مجموع الأوزان (أقل من كده: «لسه بدري»). 0 = تظهر دايمًا']);

// ======================================================================
//   v6.4: ⚙️ إعدادات النظام من البوابة — كل جداول الإعدادات بتتعدّل من غير الشيت
//   (الإعدادات العامة، القوائم، المعايير، المستويات، الفروع، البنود، الاستبيانات …)
// ======================================================================
var CFG_LIST_NAMES_ = {
  absence: 'أسباب الغياب', weakType: 'نوع الضعف', weakReason: 'سبب الضعف', akhlaqSign: 'مظاهر ضعف خُلُق القرآن', akhlaqCause: 'أسباب ضعف خُلُق القرآن',
  akhlaqFix: 'مقترحات تحسين خُلُق القرآن', akhlaqNow: 'كيف نعمل بالآية الآن', yesNo: 'نعم / لا', apolNotice: 'توقيت الاعتذار', apolAction: 'إجراء الاعتذار', btype: 'نوع السلوك', situation: 'موقف السلوك', freq: 'تكرار السلوك', severity: 'شدة السلوك', intervention: 'التدخل في السلوك',
  trainTrack: 'اقتراحات مواضيع التدريب', leftReason: 'أسباب إن الطفل ما كملش', coTask: 'شغل الكو-كوتش في الحلقة',   // v8.5
  ctopic: 'موضوع الشكوى', quranAction: 'إجراء خطة القرآن', childAction: 'إجراء خطة الطفل', coachAction: 'إجراء خطة المربي',
  complaintAction: 'إجراء الشكوى', trainingAction: 'إجراء التدريب', meetKind: 'أنواع اجتماعات المربين'
};
// v8.4: كل جدول بقى ليه وصف للشاشة: كل صف كارت، وكل خانة سؤال عادي (اختيار / نعم أو لا / رقم / كلام)، والأكواد بتتعمل لوحدها.
//   f: { خانة: { l: الاسم, t: yn|sel|multi|long|num|date|color|icon|key, o: اختيارات, h: توضيح, req, once: ما بتتغيّرش بعد الحفظ, adv: في «تفاصيل أكتر» } }
//   by = الخانة اللي بتقسّم الصفحة، head = عنوان الكارت، sub = السطر اللي تحته، off = خانة الشغال والواقف، used(صف) = ليه مايتمسحش، ren(قديم، جديد، صف) = تغيير الاسم في كل حتة
var YN_ = { t: 'yn', l: 'شغال؟' }, KEY_ = { t: 'key' }, LV_ = function (n, o) { var f = {}; for (var i = 1; i <= n; i++) f['d' + i] = { t: 'long', lv: i }; return Object.assign(f, o || {}); };
function cnt_(t, f) { return rows_(t).filter(f).length; }
function usedMsg_(l) { l = l.filter(function (x) { return x[0]; }); return l.length ? 'مستخدم في ' + l.map(function (x) { return x[0] + ' ' + x[1]; }).join(' و') : ''; }
function freeKey_(all, k, pre) { var mx = 0; all.forEach(function (r) { var m = norm_(r[k]).match(/^([A-Za-z_]*?)(\d+)$/); if (m && (!pre || m[1] === pre)) mx = Math.max(mx, +m[2]); }); return (pre || 'k') + (mx + 1); }
// كود بند جديد في محور: نفس حرف باقي المحور (e1, e2 ← e3)، ومحور جديد بياخد حرف لوحده
function itemKey_(o, all) { var m = null, used = {}; all.forEach(function (r) { var x = norm_(r.key).match(/^([a-z]+)\d+$/); if (x) { used[x[1]] = 1; if (r.section === o.section) m = x[1]; } }); if (!m) m = 'abcdfghijklmnoqrstuvwxyz'.split('').filter(function (c) { return !used[c]; })[0] || 'z'; return freeKey_(all, 'key', m); }
function uniqVals_(t, k) { var o = []; rows_(t).forEach(function (r) { var v = norm_(r[k]); if (v && o.indexOf(v) === -1) o.push(v); }); return o; }
function reAll_(t, f, set) { rows_(t).filter(f).forEach(function (r) { set(r); update_(t, r); }); }
function cfgTables_() {
  var secs = rows_(T.sections).map(function (x) { return [x.code, x.name]; }), brs = rows_(T.branches).map(function (x) { return [x.code, x.name]; }), progs = rows_(T.programs).map(function (x) { return [x.code, x.name]; }),
      lvs = uniqVals_(T.levels, 'name'), bands = rows_(T.ageBands).map(function (x) { return [x.band, 'سن ' + x.from + (x.to ? ' لـ ' + x.to : ' وأكبر')]; }), all1 = [['', 'الكل']], pair = function (l) { return l.map(function (x) { return [x, x]; }); };
  var axis = function (names) { return { section: { l: 'المحور', t: 'sel', o: pair(names), req: 1 }, key: KEY_, name: { l: 'البند', req: 1 }, hint: { l: 'توضيح صغير تحت البند', t: 'long' }, active: YN_ }; };
  return [
    { id: 'sections', grp: 'place', t: T.sections, ic: '🎓', title: 'الأقسام', say: 'تينز، دار… وقسم جديد بنسخة من معايير قسم موجود', head: ['name'], copy: true,
      f: { code: { l: 'كود مختصر بالإنجليزي', once: 1, h: 'زي teens. لو سبته فاضي السيستم بيعمله.' }, name: { req: 1 }, logo: { l: 'لينك اللوجو', adv: 1, h: 'لينك صورة بيبدأ بـ https' }, color: { t: 'color' } }, mk: function (o, all) { if (!norm_(o.code)) o.code = freeKey_(all, 'code', 'sec'); },
      used: function (r) { return usedMsg_([[cnt_(T.programs, function (x) { return x.section === r.code; }), 'برنامج'], [cnt_(T.students, function (x) { return x.section === r.code; }), 'طفل']]); } },
    { id: 'branches', grp: 'place', t: T.branches, ic: '🏢', title: 'الفروع', say: 'اسم كل فرع، وفرع جديد', head: ['name'],
      f: { code: { l: 'كود مختصر بالإنجليزي', once: 1, h: 'زي OCT. لو سبته فاضي السيستم بيعمله.' }, name: { req: 1 } }, mk: function (o, all) { if (!norm_(o.code)) o.code = freeKey_(all, 'code', 'BR'); },
      used: function (r) { return usedMsg_([[cnt_(T.classes, function (x) { return x.branch === r.code; }), 'مجموعة'], [cnt_(T.users, function (x) { return list_(x.branch).indexOf(r.code) !== -1; }), 'مستخدم']]); } },
    { id: 'levels', grp: 'place', t: T.levels, ic: '🎚️', title: 'المستويات', say: 'مستويات كل قسم وسن كل مستوى', by: 'section', head: ['name'], sub: ['age'],
      f: { section: { l: 'القسم', t: 'sel', o: secs, req: 1 }, name: { req: 1 }, age: { l: 'السن المعتاد (سنين)', t: 'num' } },
      ren: function (a, b, r) { reAll_(T.classes, function (c) { return c.level === a && classSection_(c) === r.section; }, function (c) { c.level = b; }); reAll_(T.examTpl, function (x) { return x.level === a && x.section === r.section; }, function (x) { x.level = b; });
        reAll_(T.asmt, function (x) { return list_(x.levels).indexOf(a) !== -1; }, function (x) { x.levels = list_(x.levels).map(function (l) { return l === a ? b : l; }).join('، '); }); reAll_(T.config, function (x) { return x.key === 'ageLevels'; }, function (x) { x.value = norm_(x.value).split(',').map(function (p) { var q = p.split(':'); return q[1] && q[1].trim() === a ? q[0] + ':' + b : p; }).join(','); }); },
      used: function (r) { return usedMsg_([[cnt_(T.classes, function (c) { return c.level === r.name && classSection_(c) === r.section; }), 'مجموعة']]); } },
    { id: 'criteria', grp: 'lesson', t: T.criteria, ic: '⭐', title: 'معايير الحلقة', say: 'اللي المربي بيقيّم عليه كل حلقة، ومعنى كل درجة', by: 'band', head: ['name'], sub: ['framework'], off: 'active', note: 'السلّم بياخد عدد الدرجات اللي ليها وصف. لو معيار مش محتاجه، وقّفه بدل ما تمسحه علشان الحلقات القديمة تفضل بأساميها.',
      f: LV_(5, { band: { l: 'بيتستخدم في', t: 'sel', once: 1, req: 1, o: secs.reduce(function (o, x) { return o.concat([x], stypes_(true).map(function (t) { return [x[0] + '#' + t[0], x[1] + ' — حلقة ' + t[1]]; })); }, []).concat(bands.map(function (b) { return [b[0], 'القرآن والأساسي — ' + b[1]]; })) }, group: { l: 'المجموعة', t: 'key' }, key: KEY_, name: { l: 'المعيار', req: 1 }, framework: { l: 'سطر توضيح للمربي', t: 'long' }, d0: { l: 'وصف درجة صفر (لو السلّم بيبدأ من صفر)', t: 'long', adv: 1 }, active: YN_ }),
      mk: critKey_, used: function (r) { var sec = norm_(r.band).split('#')[0], isSec = secs.some(function (x) { return x[0] === sec; }); if (!isSec) return QURAN_KEYS_.indexOf(r.key) !== -1 || LEGACY_CONTENT_.indexOf(r.key) !== -1 ? 'معيار أساسي' : '';
        var ok = {}; rows_(T.classes).forEach(function (c) { if (classSection_(c) === sec) ok[c.name] = 1; }); return rows_(T.evals).some(function (e) { return ok[e.cls] && norm_(e[r.key]) !== ''; }) ? 'اتقيّم بيه أطفال' : ''; } },
    { id: 'stypes', grp: 'lesson', t: T.stypes, rows: stypeRows_, ic: '🎬', title: 'أنواع الحلقات', say: 'مشروع، بريزنتيشن، نزول… وأي نوع جديد', head: ['icon', 'name'], off: 'active', note: 'بعد ما تضيف نوع، ممكن تكتبله معايير خاصة من «⭐ معايير الحلقة». من غير معايير خاصة بيتقيّم بمعايير القسم العادية.',
      f: { key: KEY_, name: { req: 1 }, icon: { t: 'icon' }, section: { l: 'يظهر في', t: 'multi', o: secs, h: 'النوع اللي ليه معايير خاصة بقسم بيظهر فيه لوحده.' }, noQ: { l: 'من غير تسميع؟' }, trip: { l: 'يوم نزول؟', h: 'أيوه = بيطلب حضور كل المربيين وساعاتهم في صفحة المربيين.' }, active: YN_ }, yn: ['noQ', 'trip'],
      mk: function (o, all) { o.key = freeKey_(all, 'key', 't'); }, ren: function (a, b) { reAll_(T.classLog, function (x) { return norm_(x.stype) === a; }, function (x) { x.stype = b; }); },
      used: function (r) { if (STYPE_DFLT_.some(function (d) { return d[0] === r.key; })) return 'نوع أساسي'; return usedMsg_([[cnt_(T.classLog, function (x) { return norm_(x.stype) === norm_(r.name); }), 'حلقة']]); } },
    { id: 'tasks', grp: 'lesson', t: T.taskDefs, rows: taskRows_, ic: '✅', title: 'مهام بعد الحلقة', say: 'النيوزليتر، لينكات المراجعة… الميعاد والتذكير، ومهام جديدة', head: ['icon', 'name'], sub: ['days'], off: 'active', note: 'المهمة الجديدة بتبدأ من حلقات النهارده، والقديم ما بيتأثرش. لحد 4 مهام غير الأساسيين.',
      f: { key: KEY_, name: { l: 'المهمة', req: 1 }, icon: { t: 'icon' }, say: { l: 'التذكير اللي بيوصل للمربي', h: 'زي: ابعت النيوزليتر' }, days: { l: 'بعد الحلقة بكام يوم؟', t: 'num', req: 1, h: '1 = تاني يوم' }, section: { l: 'لأنهي قسم؟', t: 'sel', o: all1.concat(secs) }, once: { l: 'الحلقة اللي على كذا يوم: مرة واحدة بس؟', adv: 1 }, msg: { l: 'رسالة جاهزة المربي ينسخها للأهالي', t: 'long' }, active: YN_, from: KEY_, to: KEY_ }, yn: ['once'],
      mk: function (o, all) { var k = TASK_FREE_.filter(function (x) { return !all.some(function (r) { return r.key === x; }); })[0]; if (!k) throw new Error('وصلت لأقصى عدد مهام (4 غير الأساسيين). عدّل اسم مهمة واقفة وشغّلها بدل ما تضيف'); o.key = k; if (!norm_(o.from)) o.from = norm_(today_()).slice(0, 10); },
      pre: function (o, old) { var t = norm_(today_()).slice(0, 10); if (old && old.active !== 'لا' && o.active === 'لا') o.to = t; else if (old && old.active === 'لا' && o.active !== 'لا') { o.from = t; o.to = ''; } },
      used: function (r) { if (TASK_FREE_.indexOf(r.key) === -1) return 'مهمة أساسية'; return usedMsg_([[cnt_(T.classLog, function (x) { return norm_(x[r.key]) !== ''; }), 'حلقة']]); } },
    { id: 'ageBands', grp: 'lesson', t: T.ageBands, ic: '👶', title: 'خصائص السن', say: 'اللي بيظهر للمربي عن سن أطفاله', head: ['from', 'to'], headT: 'سن {from} لـ {to}', nodel: true, noadd: true,
      f: { band: KEY_, from: { t: 'num' }, to: { t: 'num' }, cognitive: { t: 'long' }, social: { t: 'long' }, measure: { l: 'طريقة القياس المناسبة', t: 'long' } } },
    { id: 'quranLevels', grp: 'quran', t: T.quranLevels, ic: '📖', title: 'مستويات القرآن', say: 'المستويات والمقرر بتاع كل واحد', by: 'section', head: ['name'], sub: ['portion'],
      f: { section: { l: 'القسم', t: 'sel', o: secs, req: 1 }, name: { req: 1 }, type: { t: 'pick', o: uniqVals_(T.quranLevels, 'type') }, portion: { l: 'المقرر', t: 'long' } },
      ren: function (a, b) { reAll_(T.enroll, function (x) { return x.quran === a; }, function (x) { x.quran = b; }); reAll_(T.classes, function (x) { return norm_(x.quranTo).indexOf(a) !== -1; }, function (x) { x.quranTo = norm_(x.quranTo).split(a).join(b); }); reAll_(T.asmt, function (x) { return norm_(x.domains).indexOf('"ql":' + JSON.stringify(a)) !== -1; }, function (x) { x.domains = x.domains.split('"ql":' + JSON.stringify(a)).join('"ql":' + JSON.stringify(b)); }); },
      used: function (r) { return usedMsg_([[cnt_(T.enroll, function (x) { return x.quran === r.name && x.status === ENROLLED; }), 'طفل']]); } },
    { id: 'formItems', grp: 'quran', t: T.formItems, ic: '📗', title: 'بنود نماذج القرآن', say: 'المقرأة وزيارة القرآن', by: 'form', head: ['name'], sub: ['axis'],
      f: LV_(4, { form: { l: 'النموذج', t: 'sel', o: Object.keys(QFORMS).map(function (k) { return [k, QFORMS[k].title]; }), req: 1 }, axis: { l: 'المحور', t: 'pick', o: uniqVals_(T.formItems, 'axis'), req: 1 }, key: KEY_, name: { l: 'البند', req: 1 }, max: { t: 'num', req: 1 } }), mk: function (o, all) { o.key = freeKey_(all, 'key', 'n'); } },
    { id: 'examTpl', grp: 'exam', t: T.examTpl, ic: '📝', title: 'نماذج الميد والفاينال', say: 'عدد الأسئلة والمقرر لكل مستوى', by: 'section', head: ['level', 'exam'], empty: 'كل المستويات',
      f: { section: { l: 'القسم', t: 'sel', o: secs, req: 1 }, level: { l: 'المستوى', t: 'sel', o: all1.concat(pair(lvs)) }, exam: { l: 'الاختبار', t: 'sel', o: [['', 'الميد والفاينال']].concat(pair(EXAMS)) }, questions: { t: 'num' }, surah: { t: 'long' }, q1: { t: 'long' }, q2: { t: 'long' }, q3: { t: 'long' }, q4: { t: 'long' }, qLabel: { adv: 1 }, qMax: { t: 'num', adv: 1 }, quranQs: { adv: 1 }, growth: { l: 'فيه مجالات النمو؟', adv: 1 } }, yn: ['growth'] },
    { id: 'weights', grp: 'exam', t: T.weights, ic: '⚖️', title: 'أوزان الاختبار', say: 'كل جزء بكام في المية', by: 'section', head: ['name'], sub: ['weight'], sum: 'weight', noadd: true, nodel: true,
      f: { section: { l: 'القسم', t: 'sel', o: secs, once: 1 }, band: { l: 'السن', t: 'sel', o: all1.concat(bands), once: 1 }, component: KEY_, name: { l: 'الجزء' }, weight: { t: 'num', req: 1 } } },
    { id: 'growth', grp: 'exam', t: T.growth, ic: '🌱', title: 'مجالات النمو', say: 'المجالات اللي بتتقاس في الميد والفاينال', by: 'section', head: ['name'],
      f: LV_(5, { section: { l: 'القسم', t: 'sel', o: secs, req: 1 }, key: KEY_, name: { l: 'المجال', req: 1 }, selfQ: { l: 'سؤال التقييم الذاتي', t: 'long', adv: 1 } }), mk: function (o, all) { o.key = freeKey_(all, 'key', 'g'); },
      used: function (r) { return rows_(T.weights).some(function (w) { return w.section === r.section && w.component === 'g:' + r.key; }) ? 'ليه وزن في الاختبار' : ''; } },
    { id: 'scales', grp: 'exam', t: T.scales, ic: '📏', title: 'مقاييس الدرجات', say: 'معنى كل درجة في الأسئلة والمشاريع', head: ['name', 'band'], noadd: true, nodel: true, f: LV_(5, { key: KEY_, band: { l: 'السن', t: 'sel', o: all1.concat(bands), once: 1 }, name: { l: 'المقياس' } }) },
    { id: 'visitItems', grp: 'people', t: T.visitItems, ic: '🏫', title: 'بنود الزيارة الصفية', say: 'اللي المنسق بيقيّمه لما يزور حلقة', by: 'section', head: ['name'], sub: ['hint'], off: 'active', f: axis(VISIT_SECTIONS.map(function (x) { return x[1]; })), mk: function (o, all) { o.key = itemKey_(o, all); } },
    { id: 'coachItems', grp: 'people', t: T.coachItems, ic: '👤', title: 'بنود تقييم المربي', say: 'تقييم المنسق للمربي (KPIs)', by: 'section', head: ['name'], sub: ['hint'], off: 'active', f: axis(uniqVals_(T.coachItems, 'section')), mk: function (o, all) { o.key = itemKey_(o, all); } },
    { id: 'coordItems', grp: 'people', t: T.coordItems, ic: '🧭', title: 'بنود تقييم المنسقين', say: 'تقييم الإدارة للمنسق', by: 'section', head: ['name'], sub: ['hint'], off: 'active', f: axis(uniqVals_(T.coordItems, 'section')), mk: function (o, all) { o.key = itemKey_(o, all); } },
    { id: 'options', grp: 'lists', t: T.options, rows: optRows_, ic: '📋', title: 'القوايم', say: 'أسباب الغياب، أنواع السلوك، طرق الدفع…', by: 'list', head: ['value'], lists: CFG_LIST_NAMES_, f: { list: { l: 'القايمة', t: 'sel', once: 1, req: 1, o: Object.keys(CFG_LIST_NAMES_).map(function (k) { return [k, CFG_LIST_NAMES_[k]]; }) }, value: { l: 'الاختيار', req: 1 } } },
    { id: 'surveyQ', grp: 'lists', t: T.surveyQ, ic: '🗳️', title: 'أسئلة الاستبيانات', say: 'استبيان المربي بعد الحلقة، واستبيان أولياء الأمور', by: 'survey', head: ['text'], off: 'active',
      f: { survey: { l: 'الاستبيان', t: 'sel', once: 1, req: 1, o: Object.keys(SURVEY_NAMES).map(function (k) { return [k, SURVEY_NAMES[k]]; }) }, order: { t: 'num' }, key: KEY_, text: { l: 'السؤال', t: 'long', req: 1 }, type: { l: 'شكل الإجابة', t: 'sel', req: 1, o: [['scale', 'من 1 لـ 5'], ['nps', 'من 0 لـ 10 (هترشحنا لحد؟)'], ['choice', 'اختيارات'], ['text', 'كلام'], ['name', 'اسم الطفل'], ['level', 'المستوى'], ['branch', 'الفرع']] },
        options: { l: 'الاختيارات', t: 'long', h: 'افصل بينهم بـ ، (لو شكل الإجابة «اختيارات»)' }, required: { l: 'لازم يجاوب؟' }, branchOnly: { l: 'يظهر لفرع', t: 'sel', o: all1.concat(brs), adv: 1 }, active: YN_ }, yn: ['required'],
      mk: function (o, all) { o.key = freeKey_(all, 'key', 'q'); if (num_(o.order) === null) o.order = Math.max.apply(null, [0].concat(all.filter(function (x) { return x.survey === o.survey; }).map(function (x) { return num_(x.order) || 0; }))) + 1; } },
    { id: 'prices', grp: 'desk', t: T.prices, ic: '💰', title: 'أسعار الاشتراك', say: 'سعر كل برنامج وفرع وترم', head: ['program', 'price'], sub: ['branch', 'term'], note: 'لو فيه أكتر من سعر ينفع، الأدق (اللي محدد فرع وترم) هو اللي بيتاخد.',
      f: { program: { l: 'البرنامج', t: 'sel', o: progs, req: 1 }, branch: { l: 'الفرع', t: 'sel', o: all1.concat(brs) }, term: { l: 'الترم', t: 'sel', o: all1.concat(rows_(T.terms).filter(function (x) { return x.status !== 'مقفول'; }).map(function (x) { return [x.code, x.name]; })) }, price: { t: 'num', req: 1 }, note: { t: 'long' } } },
    { id: 'config', grp: 'numbers', t: T.config, ic: '🔧', title: 'المواعيد والأرقام', say: 'كل رقم السيستم ماشي عليه: المواعيد، الأوزان، الإشعارات', fixed: true, edit: ['value'], groups: cfgGroups_ }
  ].filter(function (x) { return x.t; });
}
var CFG_GRP_ = [['place', '🏢 المكان'], ['lesson', '📚 الحلقة'], ['quran', '📖 القرآن'], ['exam', '📝 الاختبارات'], ['people', '👤 تقييم الفريق'], ['lists', '📋 القوايم والاستبيانات'], ['desk', '💰 الفرونت ديسك'], ['numbers', '🔧 الأرقام']];
// القوايم اللي لسه ما اتكتبتش في الجدول بتظهر باختياراتها الافتراضية، وأول تعديل في القايمة بيكتبها كلها
function optRows_() { var rs = rows_(T.options), has = {}; rs.forEach(function (r) { has[r.list] = 1; }); return rs.concat(OPT_DFLT_().filter(function (d) { return !has[d[0]] && CFG_LIST_NAMES_[d[0]]; }).map(function (d) { return { list: d[0], value: d[1], key: d[0] + '|' + d[1] }; })); }
function OPT_DFLT_() { return WEAK_OPTIONS.concat(APOL_OPTIONS, DESK_OPTIONS, ABS_OPTIONS, MEET_KINDS.map(function (x) { return ['meetKind', x]; }), V85_OPTIONS_); }
// كود المعيار الجديد: أول كود فاضي في القسم (x1–x10)، ولو لنوع حلقة y1–y16 من اللي مش مستخدم في أي نوع في القسم
function critKey_(o, all) {
  var sec = norm_(o.band).split('#')[0], typed = norm_(o.band).indexOf('#') !== -1; if (!rows_(T.sections).some(function (x) { return x.code === sec; })) throw new Error('المعيار الجديد بيتضاف لقسم أو لنوع حلقة');
  var used = {}; all.forEach(function (r) { if (norm_(r.band).split('#')[0] === sec) used[r.key] = 1; });
  o.key = (typed ? TYPE_CONTENT_ : GEN_CONTENT_).filter(function (k) { return !used[k]; })[0]; if (!o.key) throw new Error('القسم ده وصل لأقصى عدد معايير. شغّل معيار واقف وعدّله بدل ما تضيف'); o.group = 'محتوى';
}
// ---------- «المواعيد والأرقام»: كل إعداد في مجموعته وبشكله ----------
var CFG_KIND_ = { googleSensitive: 'yn', parentSurveyOpen: 'yn', weakReport: 'yn', frontDesk: 'yn', coordClasses: 'yn', joinCounts: 'yn', notify: 'yn', authUrl: 'text', stationScale: 'text', visitLabels: 'text', ageLevels: 'text' };
var CFG_HIDE_ = ['taskDayNews', 'taskDayLinks', 'taskDayAsk'];   // مكانهم «مهام بعد الحلقة»
function cfgGroups_() {
  var G = [['⏰ المواعيد', ['onTimeHours', 'lateHours', 'coachEditHours', 'tasksDays', 'examDays', 'examEntryDays', 'overdueDays', 'supportNoPlanDays', 'visitWeeks', 'coachEvalWeeks']], ['📚 الحلقة', ['sessionHours', 'critFocus', 'minRatings', 'supportThreshold', 'newsletterPart', 'joinCounts', 'ageLevels']],
    ['📈 درجة المربي (KPIs)', KPI_DEFS.map(function (d) { return 'kpiW_' + d[0]; }).concat(['kpiWarnPenalty', 'kpiApologyPenalty', 'kpiGreen', 'kpiYellow', 'kpiMinData'])], ['🧩 حاجات بتشتغل وتقفل', ['notify', 'notifyHour', 'frontDesk', 'coordClasses', 'weakReport', 'parentSurveyOpen']],
    ['📜 تقديرات الشهادات', ['certExcellent', 'certVeryGood', 'certGood', 'certA', 'certB', 'certC']], ['🔐 الدخول والأمان', ['secureCodeLen', 'loginMaxFails', 'googleSensitive', 'authUrl']]], seen = {};
  G.forEach(function (g) { g[1].forEach(function (k) { seen[k] = 1; }); }); return G.concat([['🗃️ باقي الإعدادات', rows_(T.config).map(function (r) { return r.key; }).filter(function (k) { return !seen[k] && CFG_HIDE_.indexOf(k) === -1; })]]);
}
function cfgDef_(id) { var d = cfgTables_().filter(function (x) { return x.id === id; })[0]; if (!d) throw new Error('جدول مش معروف'); return d; }
function cfgVal_(v) { return v instanceof Date ? norm_(v) : v == null ? '' : v; }
function cfgRows_(d) { return d.rows ? d.rows() : rows_(d.t); }
function cfgList(code) {
  needAdmin_(code);
  return cfgTables_().map(function (d) { return { id: d.id, ic: d.ic, title: d.title, say: d.say, grp: d.grp, n: d.id === 'config' ? 0 : cfgRows_(d).length, words: d.id === 'options' ? Object.keys(CFG_LIST_NAMES_).map(function (k) { return CFG_LIST_NAMES_[k]; }).join(' ') : d.id === 'config' ? rows_(T.config).map(function (r) { return r.note; }).join(' ').slice(0, 6000) : '' }; }).concat({ id: '_grp', list: CFG_GRP_ });
}
function cfgGet(code, id) {
  needAdmin_(code);
  var d = cfgDef_(id), f = d.f || {}, yn = d.yn || [];
  return { id: d.id, ic: d.ic, title: d.title, say: d.say || '', note: d.note || '', fixed: !!d.fixed, noadd: !!(d.noadd || d.fixed), nodel: !!(d.nodel || d.fixed), lists: d.lists || null, by: d.by || '', head: d.head || [], headT: d.headT || '', sub: d.sub || [], off: d.off || '', sum: d.sum || '', empty: d.empty || '', copy: !!d.copy, groups: d.groups ? d.groups() : null, kinds: d.id === 'config' ? CFG_KIND_ : null,
           cols: d.t.cols.map(function (c) { var x = Object.assign({ k: c[0], l: c[1] }, f[c[0]] || {}); if (yn.indexOf(c[0]) !== -1) x.t = 'yn'; if (d.edit && d.edit.indexOf(c[0]) === -1) x.ro = true; return x; }),
           rows: cfgRows_(d).filter(function (r) { return d.id !== 'config' || CFG_HIDE_.indexOf(r.key) === -1; }).filter(function (r) { var o = ((d.by === 'section' || d.by === 'band') && f[d.by] || {}).o; return !o || o.some(function (x) { return x[0] === norm_(r[d.by]); }); }).map(function (r) { var o = { _r: r._r || '', _d: r._r ? '' : r.key }; d.t.cols.forEach(function (c) { o[c[0]] = cfgVal_(r[c[0]]); }); return o; }) };
}
// rows: [{ _r (فاضي = جديد), _d (صف افتراضي لسه ما اتكتبش), del: true?, ...الخانات }]
function cfgSave(code, id, rowsIn) {
  var u = needAdmin_(code), d = cfgDef_(id), keys = d.t.cols.map(function (c) { return c[0]; });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {}; d = cfgDef_(id);
    var f = d.f || {}, cur = {}, dfl = {}, all = cfgRows_(d); all.forEach(function (r) { if (r._r) cur[r._r] = r; else dfl[r.key] = r; });
    var adds = [], dels = [], n = 0, rens = [], lab = function (k) { return (f[k] || {}).l || d.t.cols.filter(function (c) { return c[0] === k; })[0][1]; };
    if (id === 'options') {   // أول تعديل في قايمة افتراضية: القايمة كلها بتتكتب
      var touch = {}; (rowsIn || []).forEach(function (x) { var l = x._d ? norm_(x._d).split('|')[0] : norm_(x.list); if (l && !rows_(T.options).some(function (r) { return r.list === l; })) touch[l] = 1; });
      if (Object.keys(touch).length) { append_(T.options, optRows_().filter(function (r) { return !r._r && touch[r.list]; }).map(function (r) { return { list: r.list, value: r.value }; })); var by = {}; rows_(T.options).forEach(function (r) { by[r.list + '|' + r.value] = r; cur[r._r] = r; }); (rowsIn || []).forEach(function (x) { if (x._d && by[x._d]) { x._r = by[x._d]._r; x._d = ''; } }); all = rows_(T.options); }
    }
    (rowsIn || []).forEach(function (x) {
      var r = x._r ? cur[Number(x._r)] : x._d ? dfl[x._d] : null;
      if ((x._r || x._d) && !r) throw new Error('فيه صف اتغيّر من مكان تاني — افتح الجدول تاني');
      if (x.del) { if (d.fixed || d.nodel) throw new Error('الجدول ده مايتمسحش منه'); var why = r && d.used ? d.used(r) : ''; if (why) throw new Error('«' + norm_(r.name || r.value || r.text) + '» مايتمسحش: ' + why + (d.off ? '. وقّفه بدل ما تمسحه' : '')); if (r && r._r) dels.push(r._r); return; }
      var o = {}; keys.forEach(function (k) {
        var v = x[k], m = f[k] || {}; if (v === undefined) v = r ? r[k] : '';
        if (r && (d.edit && d.edit.indexOf(k) === -1 || m.t === 'key' || m.once)) v = r[k];
        v = typeof v === 'string' ? v.trim().slice(0, 2000) : v;
        if (typeof v === 'string' && v !== '' && /^-?\d+(\.\d+)?$/.test(v) && !/^0\d/.test(v)) v = Number(v);
        if (m.t === 'num' && norm_(v) !== '' && num_(v) === null) throw new Error('«' + lab(k) + '» لازم يبقى رقم');
        if (m.t === 'sel' && norm_(v) !== '' && (m.o || []).length && !m.o.some(function (q) { return norm_(q[0]) === norm_(v); }) && !(r && norm_(r[k]) === norm_(v))) throw new Error('اختار «' + lab(k) + '» من القايمة');
        o[k] = v; });
      if (!keys.some(function (k) { return norm_(o[k]) !== ''; })) return;
      keys.forEach(function (k) { if ((f[k] || {}).req && norm_(o[k]) === '' && (!r || norm_(r[k]) !== '')) throw new Error('اكتب «' + lab(k) + '»'); });
      if (id === 'config') { var kd = CFG_KIND_[r.key]; if (kd !== 'text' && num_(r.value) !== null && num_(o.value) === null) throw new Error('«' + norm_(r.note).slice(0, 60) + '» لازم يبقى رقم'); if (kd === 'yn' && [0, 1].indexOf(Number(o.value)) === -1) throw new Error('الإعداد ده 1 أو 0 بس'); }
      if (d.f && f.code) { o.code = norm_(o.code); if (o.code && !r && !/^[A-Za-z][A-Za-z0-9_-]{0,11}$/.test(o.code)) throw new Error('الكود حروف إنجليزي وأرقام بس، من غير مسافات (لحد 12)'); }
      if (d.pre) d.pre(o, r);
      if (r) {
        var ch = keys.filter(function (k) { return norm_(o[k]) !== norm_(r[k]); });
        if (!ch.length) return;
        if (f.name && norm_(o.name) !== norm_(r.name) && all.some(function (z) { return z !== r && norm_(z.name) === norm_(o.name) && (!d.by || z[d.by] === r[d.by]); })) throw new Error('فيه «' + norm_(o.name) + '» تاني في نفس المكان');
        ch.forEach(function (k) { audit_(u.name, d.t.name, r._r || r.key, k, r[k], o[k]); });
        if (d.ren && ch.indexOf('name') !== -1 && norm_(r.name)) rens.push([norm_(r.name), norm_(o.name), r]);
        if (r._r) { o._r = r._r; update_(d.t, o); n++; } else { append_(d.t, [o]); n++; }
      } else { if (d.fixed || d.noadd) throw new Error('الجدول ده مايتزودش فيه');
        if (f.name && all.concat(adds).some(function (z) { return norm_(z.name) === norm_(o.name) && (!d.by || norm_(z[d.by]) === norm_(o[d.by])); })) throw new Error('فيه «' + norm_(o.name) + '» قبل كده');
        if (d.mk) d.mk(o, all.concat(adds)); if (f.code && all.concat(adds).some(function (z) { return norm_(z.code).toLowerCase() === norm_(o.code).toLowerCase(); })) throw new Error('الكود «' + o.code + '» مستخدم قبل كده');
        if (d.off && norm_(o[d.off]) === '') o[d.off] = 'نعم'; adds.push(o); }
    });
    rens.forEach(function (x) { d.ren(x[0], x[1], x[2]); });
    if (adds.length) { append_(d.t, adds); adds.forEach(function (o) { audit_(u.name, d.t.name, 'جديد', '', '', keys.map(function (k) { return norm_(o[k]); }).filter(String).join(' | ').slice(0, 300)); }); }
    if (dels.length) {
      dels.forEach(function (rr) { audit_(u.name, d.t.name, rr, 'مسح', keys.map(function (k) { return norm_(cur[rr][k]); }).filter(String).join(' | ').slice(0, 300), ''); });
      delRows_(d.t, dels);
    }
    return { changed: n, added: adds.length, deleted: dels.length };
  } finally { lock.releaseLock(); }
}
// v8.4: قسم جديد بنسخة من قسم موجود: المستويات، مستويات القرآن، المعايير (وأنواع الحلقات)، مجالات النمو، نماذج الاختبارات وأوزانها. من غير أطفال ولا مجموعات.
var SEC_COPY_ = [['levels', 'مستوى'], ['quranLevels', 'مستوى قرآن'], ['growth', 'مجال نمو'], ['examTpl', 'نموذج اختبار'], ['weights', 'وزن']];
function sectionCopy(code, from, data) {
  var u = needAdmin_(code), d = data || {}, name = norm_(d.name).slice(0, 60), kc = norm_(d.code); if (!name) throw new Error('اكتب اسم القسم الجديد');
  if (kc && !/^[A-Za-z][A-Za-z0-9_-]{0,11}$/.test(kc)) throw new Error('الكود حروف إنجليزي وأرقام بس، من غير مسافات (لحد 12)');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {}; var all = rows_(T.sections), src = all.filter(function (x) { return x.code === from; })[0]; if (!src) throw new Error('اختار القسم اللي هننسخ منه');
    if (all.some(function (x) { return norm_(x.name) === name; })) throw new Error('فيه قسم باسم «' + name + '» قبل كده'); if (!kc) kc = freeKey_(all, 'code', 'sec'); if (all.some(function (x) { return norm_(x.code).toLowerCase() === kc.toLowerCase(); })) throw new Error('الكود «' + kc + '» مستخدم قبل كده');
    var out = [], cp = function (t, f, set) { var rs = rows_(t).filter(f).map(function (r) { var o = {}; t.cols.forEach(function (c) { o[c[0]] = r[c[0]]; }); set(o); return o; }); append_(t, rs); return rs.length; };
    append_(T.sections, [{ code: kc, name: name, logo: norm_(d.logo), color: norm_(d.color) || src.color }]);
    SEC_COPY_.forEach(function (x) { var n = cp(T[x[0]], function (r) { return r.section === from; }, function (o) { o.section = kc; }); if (n) out.push(n + ' ' + x[1]); });
    var nc = cp(T.criteria, function (r) { return norm_(r.band).split('#')[0] === from; }, function (o) { o.band = kc + norm_(o.band).slice(from.length); }); if (nc) out.push(nc + ' معيار');
    reAll_(T.stypes, function (r) { return list_(r.section).indexOf(from) !== -1; }, function (r) { r.section = list_(r.section).concat(kc).join('، '); });
    audit_(u.name, T.sections.name, 'جديد', 'نسخة من ' + from, '', name + ' (' + kc + ')'); return { code: kc, name: name, copied: out };
  } finally { lock.releaseLock(); }
}
API_FUNCS.sectionCopy = sectionCopy;
function delRows_(t, rs) {
  if (!rs.length) return;
  if (sbOn_()) sbRpc_('portal_delete', { p_tab: t.name, p_rs: rs });
  else { var sh = sheetOf_(t); rs.slice().sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); }); }
  delete CACHE_[t.name]; scBump_(t.name);
}
API_FUNCS.cfgList = cfgList; API_FUNCS.cfgGet = cfgGet; API_FUNCS.cfgSave = cfgSave;

// ---------- v6.4: طلاب حضروا من فرع تاني (متسجلين يدوي) — بيشوفهم كل المنسقين ----------
function outsideGuests(code, onlyOpen) {
  var u = need_(code);
  if (!has_(u, FOLLOW_ROLES)) throw new Error('الصفحة دي للمنسقين والإدارة');
  var live = liveTerms_();
  var br = {}; rows_(T.branches).forEach(function (b) { br[b.code] = b.name; });
  var out = rows_(T.evals).filter(function (r) { return norm_(r.guestBranch) && (live[r.term] || !onlyOpen); }).map(function (r) {
    var c = classByName_(r.cls), crit = c ? criteriaFor_(bandOf_(c), classSection_(c)).concat(typedCrit_(bandOf_(c), classSection_(c), true)) : [];
    return { name: r.studentName, branch: r.guestBranch, branchName: br[r.guestBranch] || r.guestBranch, cls: r.cls, term: r.term, session: Number(r.session),
             date: norm_(r.date), coach: r.coachName, att: r.att,
             scores: crit.filter(function (k) { return norm_(r[k.key]) !== ''; }).map(function (k) { return { name: k.name, v: r[k.key], max: k.max }; }),
             notes: norm_(r.notes), behavior: norm_(r.behavior) };
  });
  out.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  return { list: out, branches: rows_(T.branches).map(function (b) { return { code: b.code, name: b.name }; }) };
}
API_FUNCS.outsideGuests = outsideGuests;

// ======================================================================
//   v6.4: 🗳️ الاستبيانات — استبيان المربي بعد الحلقة (اختياري) + استبيان أولياء الأمور آخر الترم
//   الأسئلة في «أسئلة_الاستبيانات» وبتتعدّل من ⚙️ الإعدادات في البوابة
// ======================================================================
T.surveyQ = { name: 'أسئلة_الاستبيانات', cols: [['survey', 'الاستبيان (coach / parent)'], ['order', 'الترتيب'], ['key', 'كود السؤال'], ['text', 'السؤال'],
              ['type', 'النوع'], ['options', 'الاختيارات (مفصولة بـ ،)'], ['required', 'إجباري'], ['branchOnly', 'يظهر لفرع (فاضي = الكل)'], ['active', 'نشط']] };
T.surveyA = { name: 'ردود_الاستبيانات', cols: [['time', 'الوقت'], ['survey', 'الاستبيان'], ['term', 'الترم'], ['cls', 'المجموعة'], ['session', 'الحلقة'],
              ['level', 'المستوى'], ['branch', 'الفرع'], ['coachCode', 'كود المربي'], ['coachName', 'المربي'], ['child', 'اسم الطفل'], ['answers', 'الإجابات']] };
var SURVEY_TYPES = ['scale', 'nps', 'choice', 'text', 'name', 'level', 'branch'];
var SURVEY_NAMES = { coach: 'استبيان المربي بعد الحلقة', parent: 'استبيان أولياء الأمور' };
function surveyQs_(sv) {
  return rows_(T.surveyQ).filter(function (r) { return r.survey === sv && norm_(r.key) && norm_(r.text) && r.active !== 'لا' && SURVEY_TYPES.indexOf(norm_(r.type)) !== -1; })
    .sort(function (a, b) { return (num_(a.order) || 0) - (num_(b.order) || 0); })
    .map(function (r) { return { key: norm_(r.key), text: norm_(r.text), type: norm_(r.type), req: r.required === 'نعم',
      options: norm_(r.options) ? norm_(r.options).split(/[،,]/).map(function (x) { return x.trim(); }).filter(String) : [], branchOnly: norm_(r.branchOnly) }; });
}
function surveyClean_(qs, ans, branch) {
  var out = {}; ans = ans || {};
  qs.forEach(function (q) {
    if (q.branchOnly && q.branchOnly !== branch) return;
    var v = ans[q.key], t = q.type;
    if (t === 'scale' || t === 'nps') { var x = num_(v); var mx = t === 'scale' ? 5 : 10, mn = t === 'scale' ? 1 : 0;
      if (x === null || x < mn || x > mx || Math.round(x) !== x) { if (q.req) throw new Error('جاوب: ' + q.text); return; } out[q.key] = x; return; }
    v = norm_(v).replace(/\s+/g, ' ').slice(0, t === 'text' ? 1000 : 120);
    if (t === 'choice' && v && q.options.indexOf(v) === -1) v = '';
    if (!v) { if (q.req) throw new Error('جاوب: ' + q.text); return; }
    out[q.key] = v;
  });
  return out;
}
// ---------- المربي ----------
function coachSurveyMeta(code) { need_(code); return { questions: surveyQs_('coach') }; }
function coachSurveySave(code, clsName, n, ans, asSubstitute) {
  var u = need_(code), cc = coachClass_(u, clsName, asSubstitute), c = cc.c, term = currentTerm_(c.program);
  if (!term) throw new Error(noTermMsg_(c.program));
  var qs = surveyQs_('coach'); if (!qs.length) return { ok: false };
  var a = surveyClean_(qs, ans, c.branch);
  if (!Object.keys(a).length) return { ok: false };
  var old = find_(T.surveyA, function (r) { return r.survey === 'coach' && r.term === term.code && r.cls === c.name && Number(r.session) === Number(n) && r.coachCode === u.code; });
  var row = { time: new Date(), survey: 'coach', term: term.code, cls: c.name, session: Number(n), level: c.level, branch: c.branch, coachCode: u.code, coachName: u.name, child: '', answers: JSON.stringify(a) };
  if (old) { row._r = old._r; update_(T.surveyA, row); } else append_(T.surveyA, [row]);
  return { ok: true };
}
// ---------- أولياء الأمور (لينك عام من غير كود) ----------
function parentSurveyMeta() {
  if (Number(cfg_('parentSurveyOpen')) !== 1) return { closed: true, app: APP_NAME };
  var lv = []; rows_(T.levels).forEach(function (l) { if (l.name && lv.indexOf(l.name) === -1) lv.push(l.name); });
  return { app: APP_NAME, questions: surveyQs_('parent'), levels: lv, branches: rows_(T.branches).map(function (b) { return { code: b.code, name: b.name }; }) };
}
function parentSurveySave(data) {
  if (Number(cfg_('parentSurveyOpen')) !== 1) throw new Error('الاستبيان مقفول حاليًا');
  data = data || {};
  if (norm_(data.hp)) return { ok: true };   // فخ للروبوتات
  var qs = surveyQs_('parent'), ans = data.answers || {}, meta = {};
  qs.forEach(function (q) { if (q.type === 'name' || q.type === 'level' || q.type === 'branch') meta[q.type] = norm_(ans[q.key]); });
  var br = find_(T.branches, function (b) { return b.code === meta.branch; });
  var a = surveyClean_(qs, ans, br ? br.code : '');
  if (meta.name !== undefined && norm_(meta.name).length < 3) throw new Error('اكتب اسم الطفل');
  var cache = CacheService.getScriptCache(), k = ('psv_' + norm_(meta.name).replace(/\s+/g, '') + '|' + (meta.level || '')).slice(0, 200);
  if (cache.get(k)) throw new Error('الاستبيان ده اتبعت خلاص — شكرًا لكم');
  var term = (mainLive_(liveTerms_()) || {}).code || '';
  append_(T.surveyA, [{ time: new Date(), survey: 'parent', term: term, cls: '', session: '', level: meta.level || '', branch: br ? br.code : '', coachCode: '',
                        coachName: norm_(data.coach || '').slice(0, 80), child: norm_(meta.name || '').slice(0, 120), answers: JSON.stringify(a) }]);
  try { cache.put(k, '1', 21600); } catch (e) {}
  return { ok: true };
}
// ---------- النتايج (الأدمن والمنسقين والإدارة) ----------
function surveyResults(code, sv) {
  var u = need_(code);
  if (!has_(u, FOLLOW_ROLES)) throw new Error('النتايج للمنسقين والإدارة');
  if (!SURVEY_NAMES[sv]) throw new Error('استبيان مش معروف');
  var br = {}; rows_(T.branches).forEach(function (b) { br[b.code] = b.name; });
  var rows = rows_(T.surveyA).filter(function (r) { return r.survey === sv && (isAdmin_(u) || !u.branch.length || !r.branch || u.branch.indexOf(r.branch) !== -1); })
    .map(function (r) { var a = {}; try { a = JSON.parse(r.answers || '{}'); } catch (e) {}
      return { time: Utilities.formatDate(r.time instanceof Date ? r.time : new Date(r.time), tz_(), 'yyyy-MM-dd HH:mm'), term: r.term, cls: r.cls, session: num_(r.session), level: r.level,
               branch: r.branch, branchName: br[r.branch] || r.branch, coach: r.coachName, child: r.child, a: a }; });
  var qs = rows_(T.surveyQ).filter(function (r) { return r.survey === sv && norm_(r.key); }).sort(function (a, b) { return (num_(a.order) || 0) - (num_(b.order) || 0); })
    .map(function (r) { return { key: norm_(r.key), text: norm_(r.text), type: norm_(r.type) }; });
  return { survey: sv, title: SURVEY_NAMES[sv], questions: qs, rows: rows, open: Number(cfg_('parentSurveyOpen')) === 1 };
}
API_FUNCS.coachSurveyMeta = coachSurveyMeta; API_FUNCS.coachSurveySave = coachSurveySave;
API_FUNCS.parentSurveyMeta = parentSurveyMeta; API_FUNCS.parentSurveySave = parentSurveySave; API_FUNCS.surveyResults = surveyResults;
OPS_CONFIG.push(['parentSurveyOpen', 0, 'استبيان أولياء الأمور مفتوح؟ (1 = مفتوح، 0 = مقفول) — افتحه آخر أسبوع في الترم']);

OPS_CONFIG.push(['newsletterPart', 0, 'الحلقة اللي على جزئين (الأونلاين): النيوزليتر بيتبعت في أنهي جزء (0 = آخر جزء)']);

OPS_CONFIG.push(['weakReport', 0, 'تقرير الضعاف (الأسبوع 3) ومتابعته (8 و12): 1 = شغال']);


// ======================================================================
//   v6.5: الفرونت ديسك — التسجيل والتسكين والاشتراكات والمدفوعات
//   - الفرونت ديسك بيدوّر على الطالب (القديم بياخد نفس كوده)، بيسجّله ويسكّنه في مجموعة
//   - بيعمل مجموعات ويقترح المربي، والمنسق بيوافق
//   - الاشتراك بالترم: سعر (من جدول الأسعار وبيتغير)، خصم بسبب، أقساط مرنة، ملاحظة للفرونت ديسك بس
//   - كل دفعة ليها إيصال برقم، ورقم فاتورة Zoho. مفيش مسح: التصحيح بيتسجل «استرداد»
//   - المربي والمنسق الأكاديمي ما بيشوفوش الفلوس
// ======================================================================
T.prices = { name: 'أسعار_الاشتراك', cols: [['program', 'كود البرنامج'], ['branch', 'كود الفرع (فاضي = الكل)'], ['term', 'كود الترم (فاضي = الكل)'],
             ['price', 'السعر'], ['note', 'ملاحظة']] };
T.fees = { name: 'اشتراكات_الطلاب', cols: [['time', 'آخر تعديل'], ['byName', 'بواسطة'], ['term', 'الترم'], ['student', 'كود الطالب'], ['studentName', 'اسم الطالب'],
           ['cls', 'المجموعة'], ['branch', 'الفرع'], ['price', 'السعر'], ['discount', 'الخصم %'], ['discountReason', 'سبب الخصم'], ['net', 'المطلوب'],
           ['installments', 'عدد الأقساط'], ['note', 'ملاحظة (للفرونت ديسك بس)']] };
T.pays = { name: 'المدفوعات', cols: [['no', 'رقم الإيصال'], ['time', 'وقت التسجيل'], ['by', 'كود اللي استلم'], ['byName', 'اللي استلم'], ['term', 'الترم'],
           ['student', 'كود الطالب'], ['studentName', 'اسم الطالب'], ['branch', 'الفرع'], ['kind', 'النوع (دفع / استرداد)'], ['amount', 'المبلغ'],
           ['method', 'طريقة الدفع'], ['date', 'تاريخ الدفع'], ['zoho', 'رقم فاتورة Zoho'], ['note', 'ملاحظة']] };
var DESK_EDIT = [ROLES.desk, ROLES.admin], DESK_VIEW = [ROLES.desk, ROLES.admin, ROLES.gm, ROLES.bm];
var DESK_OPTIONS = [
  ['payMethod', 'كاش'], ['payMethod', 'إنستاباي'], ['payMethod', 'فودافون كاش'], ['payMethod', 'تحويل بنكي'], ['payMethod', 'فيزا'], ['payMethod', 'فوري'],
  ['source', 'الترم اللي فات'], ['source', 'قديم'], ['source', 'صيفي'], ['source', 'جديد'], ['source', 'قائمة انتظار'], ['source', 'سوشيال ميديا'],
  ['discountReason', 'خصم إخوات'], ['discountReason', 'منحة'], ['discountReason', 'موظف'], ['discountReason', 'تسجيل مبكر'], ['discountReason', 'أخرى']
];
CFG_LIST_NAMES_.payMethod = 'طرق الدفع'; CFG_LIST_NAMES_.source = 'الطالب جه منين'; CFG_LIST_NAMES_.discountReason = 'أسباب الخصم';
OPS_CONFIG.push(['frontDesk', 0, 'الفرونت ديسك (التسجيل والاشتراكات والمدفوعات): 1 = شغال']);
OPS_CONFIG.push(['ageLevels', '48:تمهيدي, 59:أول, 71:تاني, 83:تالت, 95:رابع, 107:خامس, 119:سادس, 143:تينز',
                 'المستوى من السن بالشهور في أول الترم (أقل حد لكل مستوى). أقل من أول رقم = سنه صغير']);
// v6.5.2: الفلوس للفرونت ديسك والأدمن والمديرين. اللي معاه دور «منسق» ما يشوفهاش حتى لو معاه «مدير فرع» كمان
function canDeskView_(u) { return has_(u, DESK_EDIT) || (has_(u, DESK_VIEW) && !has_(u, [ROLES.coord])); }
OPS_CONFIG.push(['coordClasses', 0, 'المنسق يعمل المجموعات ويعدّلها ويحدد المربي بنفسه: 1 = أيوه']);
function deskOn_() { return !!Number(cfg_('frontDesk')); }
function needDesk_(code, edit) {
  var u = need_(code);
  if (!deskOn_()) throw new Error('الفرونت ديسك مش شغال');
  if (!(edit ? has_(u, DESK_EDIT) : canDeskView_(u))) throw new Error(edit ? 'ده للفرونت ديسك' : 'مش ضمن صلاحياتك');
  return u;
}
function deskBranchOk_(u, branch) { return isAdmin_(u) || !u.branch.length || !branch || u.branch.indexOf(branch) !== -1; }
function monthsAt_(birth, ref) {
  var v = norm_(birth), m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  var b = new Date(+m[1], +m[2] - 1, +m[3]); ref = ref || new Date();
  var mo = (ref.getFullYear() - b.getFullYear()) * 12 + ref.getMonth() - b.getMonth() - (ref.getDate() < b.getDate() ? 1 : 0);
  return mo >= 0 && mo < 400 ? mo : null;
}
function levelForMonths_(mo) {
  if (mo === null) return '';
  var map = String(cfg_('ageLevels') || '').split(/\s*[،,]\s*/).map(function (x) { var p = x.split(':'); return { m: Number(p[0]), l: norm_(p[1]) }; })
    .filter(function (x) { return x.m >= 0 && x.l; }).sort(function (a, b) { return a.m - b.m; });
  if (!map.length) return '';
  if (mo < map[0].m) return 'سنه صغير';
  var l = ''; map.forEach(function (x) { if (mo >= x.m) l = x.l; });
  return l;
}
function priceFor_(program, branch, term) {
  var best = null, score = -1;
  rows_(T.prices).forEach(function (p) {
    if (p.program !== program) return;
    if (norm_(p.branch) && p.branch !== branch) return;
    if (norm_(p.term) && p.term !== term) return;
    var sc = (norm_(p.branch) ? 1 : 0) + (norm_(p.term) ? 2 : 0);
    if (sc > score && num_(p.price) !== null) { score = sc; best = num_(p.price); }
  });
  return best;
}
function deskTerms_() {
  return rows_(T.terms).filter(function (t) { return t.status === 'حالي' || t.status === 'قادم'; }).map(function (t) {
    var i = termInfo_(t); return { code: i.code, name: i.name, program: i.program, programName: programOf_(i.program).name, status: i.status, start: i.startStr }; });
}
function feeView_(f, pays, term) {
  var paid = 0; pays.forEach(function (p) { paid += (p.kind === 'استرداد' ? -1 : 1) * (num_(p.amount) || 0); });
  var net = f ? num_(f.net) : null, n = f ? Math.max(1, num_(f.installments) || 1) : 1;
  var st = !f ? 'NP' : net === 0 ? 'FR' : paid >= net ? 'FP' : paid > 0 ? 'PP' : 'NP';
  var o = { price: f ? num_(f.price) : null, discount: f ? num_(f.discount) || 0 : 0, discountReason: f ? norm_(f.discountReason) : '', net: net, installments: n,
            note: f ? norm_(f.note) : '', paid: paid, remaining: net === null ? null : Math.max(0, net - paid), status: st };
  // الأقساط متوزعة بالتساوي على مدة الترم — المتأخر = المفروض يتدفع لحد النهارده ناقص المدفوع
  if (net && term && term.start) {
    var span = term.weeks * 7, due = 0, next = null;
    for (var k = 0; k < n; k++) {
      var d = addDays_(term.start, Math.round(span * k / n)), part = Math.round(net / n * 100) / 100;
      if (d <= today_()) due += part; else if (!next) next = { date: norm_(d), amount: part };
    }
    o.overdue = Math.max(0, Math.round(due - paid)); o.next = next;
  }
  return o;
}
var FEE_LABEL = { FP: 'دفع كامل', PP: 'دفع جزئي', NP: 'ما دفعش', FR: 'منحة / مجاني' };
function payView_(p) { return { no: p.no, time: norm_(p.time), byName: p.byName, kind: p.kind, amount: num_(p.amount), method: p.method, date: norm_(p.date), zoho: p.zoho, note: p.note, term: p.term }; }

function deskHome(code, termCode) {
  var u = needDeskTab_(code, false), money = canDeskView_(u), terms = deskTerms_().filter(function (x) { return deskScope_(u, '', x.program); });
  // v7.8: اللي بيفتح الأول = برنامج فيه مجموعات في فرعه (مش الأونلاين عند فرونت أكتوبر أو التجمع)، والأساسي قبل رمضان والصيفي، والحالي قبل القادم
  var mine = {}, pos = {}; rows_(T.classes).forEach(function (c) { if (deskBranchOk_(u, c.branch)) mine[c.program] = true; }); rows_(T.programs).forEach(function (p, i) { pos[p.code] = i; });
  terms.forEach(function (x, i) { x.ord = (mine[x.program] ? 0 : 4e6) + (isSmall_(x.program) ? 2e6 : 0) + (pos[x.program] || 0) * 1e4 + (x.status === 'حالي' ? 0 : 1e3) + i; });
  terms.sort(function (a, b) { return a.ord - b.ord; }); terms.forEach(function (x) { delete x.ord; });
  var t = terms.filter(function (x) { return x.code === norm_(termCode); })[0] || terms[0];
  var users = usersByCode_(), out = { terms: terms, term: t ? t.code : '', canEdit: has_(u, DESK_EDIT) || canPlan_(u), money: money, options: optionsPack_(DESK_OPTIONS), branches: rows_(T.branches).filter(function (b) { return deskBranchOk_(u, b.code); }).map(function (b) { return { code: b.code, name: b.name }; }) };
  if (!money) out.options = { source: out.options.source };
  if (!t) { out.classes = []; out.owing = []; out.today = []; out.slots = []; return out; }
  var term = termByCode_(t.code), on = classesIn_(term);
  var enr = rows_(T.enroll).filter(function (e) { return e.term === t.code && (e.status === ENROLLED || e.status === PENDING); });
  out.classes = rows_(T.classes).filter(function (c) { return c.program === t.program && deskBranchOk_(u, c.branch); }).map(function (c) {
    return { name: c.name, branch: c.branch, level: c.level, day: c.day, slot: norm_(c.slot), gender: c.gender || '', capacity: num_(c.capacity), wa: c.waGroup || '',
             coach: users[c.coach] ? users[c.coach].name : '', on: !!on[c.name],
             count: enr.filter(function (e) { return e.cls === c.name; }).length };
  });
  if (money) {
  var fees = {}; rows_(T.fees).forEach(function (f) { if (f.term === t.code) fees[f.student] = f; });
  var pays = {}; rows_(T.pays).forEach(function (p) { if (p.term === t.code) (pays[p.student] = pays[p.student] || []).push(p); });
  var tot = { net: 0, paid: 0, students: 0, byStatus: { FP: 0, PP: 0, NP: 0, FR: 0 } };
  out.owing = [];
  enr.forEach(function (e) {
    var c = classByName_(e.cls); if (!c || !deskBranchOk_(u, c.branch)) return;
    var v = feeView_(fees[e.student], pays[e.student] || [], term);
    tot.students++; tot.byStatus[v.status]++; tot.net += v.net || 0; tot.paid += v.paid;
    if (v.status === 'NP' || (v.overdue || 0) > 0) out.owing.push({ code: e.student, name: e.studentName, cls: e.cls, status: v.status, statusName: FEE_LABEL[v.status],
      remaining: v.remaining, overdue: v.overdue || 0, noFee: !fees[e.student] });
  });
  out.owing.sort(function (a, b) { return (b.overdue || 0) - (a.overdue || 0); });
  out.totals = tot;
  var td = norm_(today_());
  out.today = rows_(T.pays).filter(function (p) { return norm_(p.date) === td && deskBranchOk_(u, p.branch); }).map(payView_);
  }
  out.days = classDayOptions_(); out.twoParts = term.parts; out.nums = planOut_(term);   // v7.7
  if (money) out.noFees = !Object.keys(fees).length && !Object.keys(pays).length;   // لسه مفيش اشتراكات في الترم ده
  out.levels = termLevels_(term); Object.assign(out, planPack_(u, term));   // v7.4
  return out;
}
function deskSearch(code, q) {
  var u = needDeskTab_(code, false); q = norm_(q);
  if (q.length < 2) return [];
  var k = nameKey_(q);   // v7.2: مفيش أرقام تليفونات في السيستم، فالبحث بالاسم أو الكود
  return rows_(T.students).filter(function (s) {
    return nameKey_(s.name).indexOf(k) !== -1 || s.code === q.toUpperCase();
  }).slice(0, 20).map(function (s) {
    var last = by_(T.enroll, 'student', '', s.code).slice().pop();
    var tm = last ? find_(T.terms, function (t) { return t.code === last.term; }) : null;
    return { code: s.code, name: s.name, birth: norm_(s.birth), branch: s.branch, lastCls: last ? last.cls : '', lastTerm: tm ? tm.name : '' };
  });
}
function deskStudent(code, studentCode, termCode) {
  var u = needDeskTab_(code, false), money = canDeskView_(u), s = find_(T.students, function (x) { return x.code === norm_(studentCode); });
  if (!s) throw new Error('الطالب مش موجود');
  var term = termByCode_(norm_(termCode));
  var mo = monthsAt_(s.birth, term && term.start ? term.start : new Date());
  var e = term ? by_(T.enroll, 'term', 'student', term.code, s.code).filter(function (x) { return (x.status === ENROLLED || x.status === PENDING); }).pop() : null;
  var f = term ? find_(T.fees, function (x) { return x.term === term.code && x.student === s.code; }) : null;
  var ps = rows_(T.pays).filter(function (p) { return p.student === s.code; });
  var c = e ? classByName_(e.cls) : null;
  var sugg = term ? priceFor_(term.program, c ? c.branch : s.branch, term.code) : null;
  // الإخوات (v7.2): نفس اسم الأب والجد (الاسم من غير أول كلمة)، مش بالموبايل
  var dad = function (n) { var w = nameKey_(n).split(' ').filter(String); return w.length > 2 ? w.slice(1).join(' ') : ''; }, dk = dad(s.name), sib = [];
  if (dk) rows_(T.students).forEach(function (x) { if (x.code !== s.code && dad(x.name) === dk) sib.push({ code: x.code, name: x.name }); });
  if (!money) return { code: s.code, name: s.name, birth: norm_(s.birth), gender: s.gender || '', mother: s.mother || '', source: s.source || '', pemail: s.pemail || '', branch: s.branch, months: mo, level: levelForMonths_(mo), siblings: sib,   // v7.4: المنسق من غير فلوس
           term: term ? term.code : '', cls: e ? e.cls : '', enrollStatus: e ? e.status : '', journey: studentJourney_(s.code), canEdit: canPlan_(u), money: false };
  return { money: true, canPay: has_(u, DESK_EDIT), code: s.code, name: s.name, birth: norm_(s.birth), gender: s.gender || '', mother: s.mother || '', source: s.source || '',
           pemail: s.pemail || '', branch: s.branch, months: mo, level: levelForMonths_(mo), siblings: sib,
           term: term ? term.code : '', cls: e ? e.cls : '', enrollStatus: e ? e.status : '', suggestedPrice: sugg,
           fee: feeView_(f, ps.filter(function (p) { return term && p.term === term.code; }), term), hasFee: !!f,
           pays: ps.map(payView_).reverse(), journey: studentJourney_(s.code), canEdit: has_(u, DESK_EDIT) || canPlan_(u) };
}
function deskSaveStudent(code, data) {
  var u = needDeskTab_(code, true); data = data || {};
  var name = norm_(data.name).replace(/\s+/g, ' ');
  if (name.length < 3) throw new Error('اكتب اسم الطالب كامل');
  var birth = norm_(data.birth);
  if (birth && ageAt_(birth) === null) throw new Error('تاريخ الميلاد مش مظبوط (زي 2018-05-20)');
  var branch = norm_(data.branch);
  if (branch && !find_(T.branches, function (b) { return b.code === branch; })) throw new Error('اختار الفرع');
  if (branch && !deskBranchOk_(u, branch)) throw new Error('الفرع ده مش ضمن صلاحياتك');
  var f = { name: name, birth: birth, gender: ['ولد', 'بنت'].indexOf(norm_(data.gender)) !== -1 ? norm_(data.gender) : '',
            mother: norm_(data.mother).slice(0, 80), source: norm_(data.source).slice(0, 60), pemail: norm_(data.pemail).slice(0, 120) };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    if (data.code) {
      var s = find_(T.students, function (x) { return x.code === norm_(data.code); });
      if (!s) throw new Error('الطالب مش موجود');
      Object.keys(f).forEach(function (k) { if (norm_(s[k]) !== norm_(f[k])) { audit_(u.name, 'الطلاب', s.code, k, norm_(s[k]), norm_(f[k])); s[k] = f[k]; } });
      if (branch) s.branch = branch;
      update_(T.students, s);
      if (s.name !== name) rows_(T.enroll).forEach(function (e) { if (e.student === s.code) setCell_(T.enroll, e._r, 'studentName', name); });
      return { code: s.code };
    }
    if (!data.force) { var d = similarStudents_(name, birth); if (d.length) return { dups: d }; }
    var sc = newStudentCode_(), rec = { code: sc, branch: branch, section: '' };
    Object.keys(f).forEach(function (k) { rec[k] = f[k]; });
    append_(T.students, [rec]);
    audit_(u.name, 'الطلاب', sc, 'تسجيل', '', name);
    return { code: sc };
  } finally { lock.releaseLock(); }
}
function deskEnroll(code, studentCode, termCode, clsName, from) {
  var u = needDeskTab_(code, true), s = find_(T.students, function (x) { return x.code === norm_(studentCode); });
  if (!s) throw new Error('الطالب مش موجود');
  var term = termByCode_(norm_(termCode)); if (!term) throw new Error('اختار الترم');
  var c = classByName_(clsName); if (!c || c.program !== term.program) throw new Error('اختار مجموعة من برنامج الترم ده');
  if (!deskScope_(u, c.branch, c.program)) throw new Error('المجموعة دي مش ضمن فرعك');
  from = num_(from) || 1; if (from < 1 || from > term.sessions) throw new Error('من حلقة: 1 لـ ' + term.sessions);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var cur = by_(T.enroll, 'term', 'student', term.code, s.code).filter(function (e) { return (e.status === ENROLLED || e.status === PENDING); });
    if (cur.some(function (e) { return e.cls === c.name; })) throw new Error(s.name + ' متسكّن في المجموعة دي خلاص');
    if (cur.length) throw new Error(s.name + ' متسكّن في ' + cur[0].cls + ' — النقل من صفحة المجموعة (المنسق)');
    var cap = num_(c.capacity), n = by_(T.enroll, 'term', 'cls', term.code, c.name).filter(function (e) { return (e.status === ENROLLED || e.status === PENDING); }).length;
    if (cap && n >= cap) throw new Error('المجموعة كاملة (' + cap + ')');
    s.branch = c.branch; s.section = classSection_(c); update_(T.students, s);
    var ld = rows_(T.leads).filter(function (x) { return x.student === s.code && x.term === term.code && x.place === PLACE_DONE_; }).pop();   // v8.4: المستوى اللي قسم القرآن حدده
    append_(T.enroll, [{ term: term.code, cls: c.name, student: s.code, studentName: s.name, quran: ld ? ld.pLevel : '', from: from, status: ENROLLED, by: deskBy_(u) }]);
    audit_(u.name, 'تسجيل_الترم', s.code, 'تسكين', '', s.name + ' — ' + c.name);
    return { status: 'ok' };
  } finally { lock.releaseLock(); }
}
function deskFee(code, studentCode, termCode, data) {
  var u = needDesk_(code, true); data = data || {};
  var s = find_(T.students, function (x) { return x.code === norm_(studentCode); }); if (!s) throw new Error('الطالب مش موجود');
  var term = termByCode_(norm_(termCode)); if (!term) throw new Error('اختار الترم');
  var price = num_(data.price); if (price === null || price < 0) throw new Error('اكتب السعر');
  var disc = num_(data.discount) || 0; if (disc < 0 || disc > 100) throw new Error('الخصم من 0 لـ 100%');
  var reason = norm_(data.discountReason).slice(0, 120); if (disc > 0 && !reason) throw new Error('اكتب سبب الخصم');
  var inst = num_(data.installments) || 1; if (inst < 1 || inst > 12) throw new Error('الأقساط من 1 لـ 12');
  var e = by_(T.enroll, 'term', 'student', term.code, s.code).filter(function (x) { return (x.status === ENROLLED || x.status === PENDING); }).pop();
  var c = e ? classByName_(e.cls) : null;
  var row = { time: new Date(), byName: u.name, term: term.code, student: s.code, studentName: s.name, cls: e ? e.cls : '', branch: c ? c.branch : s.branch,
              price: price, discount: disc, discountReason: reason, net: Math.round(price * (100 - disc)) / 100, installments: inst, note: norm_(data.note).slice(0, 500) };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var old = find_(T.fees, function (x) { return x.term === term.code && x.student === s.code; });
    if (old) { audit_(u.name, T.fees.name, s.code + ' ' + term.code, 'الاشتراك', old.net + ' (' + (old.discount || 0) + '%)', row.net + ' (' + disc + '%)'); row._r = old._r; update_(T.fees, row); }
    else append_(T.fees, [row]);
  } finally { lock.releaseLock(); }
  return { status: 'ok', net: row.net };
}
function deskPay(code, studentCode, termCode, data) {
  var u = needDesk_(code, true); data = data || {};
  var s = find_(T.students, function (x) { return x.code === norm_(studentCode); }); if (!s) throw new Error('الطالب مش موجود');
  var term = termByCode_(norm_(termCode)); if (!term) throw new Error('اختار الترم');
  var amount = num_(data.amount); if (!(amount > 0)) throw new Error('اكتب المبلغ');
  var kind = norm_(data.kind) === 'استرداد' ? 'استرداد' : 'دفع';
  var method = norm_(data.method); if ((optionsPack_(DESK_OPTIONS).payMethod || []).indexOf(method) === -1) throw new Error('اختار طريقة الدفع');
  var date = parseDate_(data.date) || today_();
  if (kind === 'استرداد' && !norm_(data.note)) throw new Error('اكتب سبب الاسترداد');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var mx = 0; rows_(T.pays).forEach(function (p) { var m = norm_(p.no).match(/^R(\d+)$/); if (m) mx = Math.max(mx, Number(m[1])); });
    var e = by_(T.enroll, 'term', 'student', term.code, s.code).slice().pop(), c = e ? classByName_(e.cls) : null;
    var row = { no: 'R' + ('0000' + (mx + 1)).slice(-5), time: new Date(), by: u.code, byName: u.name, term: term.code, student: s.code, studentName: s.name,
                branch: c ? c.branch : s.branch, kind: kind, amount: amount, method: method, date: date, zoho: norm_(data.zoho).slice(0, 40), note: norm_(data.note).slice(0, 300) };
    append_(T.pays, [row]);
    audit_(u.name, T.pays.name, row.no, kind, '', amount + ' — ' + s.name);
    return { status: 'ok', no: row.no };
  } finally { lock.releaseLock(); }
}
function deskReceipt(code, no) {
  needDesk_(code, false);
  var p = find_(T.pays, function (x) { return x.no === norm_(no); }); if (!p) throw new Error('الإيصال مش موجود');
  var t = find_(T.terms, function (x) { return x.code === p.term; }), f = find_(T.fees, function (x) { return x.term === p.term && x.student === p.student; });
  var term = t ? termInfo_(t) : null, v = feeView_(f, rows_(T.pays).filter(function (x) { return x.term === p.term && x.student === p.student; }), term);
  var e = by_(T.enroll, 'term', 'student', p.term, p.student).slice().pop();
  return { pay: payView_(p), student: p.studentName, code: p.student, term: t ? t.name : p.term, program: t ? programOf_(t.program).name : '', cls: e ? e.cls : '',
           branch: (find_(T.branches, function (b) { return b.code === p.branch; }) || {}).name || p.branch, fee: v, app: APP_NAME };
}
API_FUNCS.deskHome = deskHome; API_FUNCS.deskSearch = deskSearch; API_FUNCS.deskStudent = deskStudent; API_FUNCS.deskSaveStudent = deskSaveStudent;
API_FUNCS.deskEnroll = deskEnroll; API_FUNCS.deskFee = deskFee; API_FUNCS.deskPay = deskPay; API_FUNCS.deskReceipt = deskReceipt;

// v6.5.3: للأدمن: المجموعات اللي اتعملت أو اتغيّر مربيها آخر 7 أيام (غير اللي هو عملها بنفسه) — إشعار مش موافقة
function classNews(code) {
  var u = needAdmin_(code), users = usersByCode_(), cls = {}, out = {};
  rows_(T.classes).forEach(function (c) { cls[c.name] = c; });
  var nm = function (k) { return k && users[k] ? users[k].name : ''; };   // الأكواد ما بتتبعتش — الاسم بس
  rows_(T.audit).forEach(function (a) {
    if (a.what !== 'المجموعات' || a.by === u.name || !cls[a.key]) return;
    var d = daysSince_(a.time); if (d === null || d > 7) return;
    var made = a.field === 'إضافة' || a.field === 'إنشاء', coach = a.field === 'coach' || a.field === 'موافقة المربي';
    if (!made && !coach) return;
    var c = cls[a.key], o = out[a.key] = out[a.key] || { cls: a.key, branch: c.branch, level: c.level, day: c.day, coach: nm(c.coach), isNew: false };
    if (made) o.isNew = true; else o.from = nm(norm_(a.from));
    o.by = a.by; o.at = norm_(a.time); o.t = a.time instanceof Date ? a.time.getTime() : 0;
  });
  return Object.keys(out).map(function (k) { return out[k]; }).sort(function (a, b) { return b.t - a.t; }).slice(0, 30);
}
API_FUNCS.classNews = classNews;

// ======================================================================
//   v7.0: 🔔 «غابوا مرتين ورا بعض» — المربي بيكلّم الأهل ويقفل الموضوع بنوت، والمنسق بيتابع
//   - كل «فترة غياب» = غيابين أو أكتر ورا بعض من غير حضور بينهم، من الحلقات المتسجلة في الترم الحالي.
//   - «غائب» بس بيتعدّ. «مستأذن» لا بيتعدّ ولا بيقطع العدّ. اللي عوّض في نفس الأسبوع = حضر.
//   - الموضوع بيفضل مفتوح قدام المربي لحد ما يقفله بنوت، حتى لو الطفل رجع حضر.
//   - بعد القفل: لو غاب مرتين كمان ورا بعض، بيتفتح تاني.
//   - التبليغ والنوت والقفل سطور في سجل_التعديلات: key = الترم|الطالب، field = آخر حلقة غابها وقتها، from = النوع، to = النص.
// ======================================================================
var ABS_MIN_ = 2, ABS_WHAT_ = 'متابعة الغياب', ABS_ON_ = 'اتبلّغ الفرونت ديسك', ABS_OFF_ = 'اتلغى التبليغ';
var ABS_NOTE_ = 'نوت', ABS_CLOSE_ = 'قفل: ', ABS_P_ = 'كلّم الأهل', ABS_D_ = 'بلّغ الفرونت ديسك', ABS_SEP_ = ' • ';
var ABS_OPTIONS = [['absClose', 'هيرجع الحلقة الجاية'], ['absClose', 'هيعوّض مع مجموعة تانية'], ['absClose', 'غايب لفترة (سفر / مرض / امتحانات)'],
  ['absClose', 'هيوقف أو هينسحب'], ['absClose', 'رجع وحضر'], ['absClose', 'أخرى']];
function absOutcomes_() { return optionsPack_(ABS_OPTIONS).absClose || []; }
function absKey_(termCode, studentCode) { return termCode + '|' + studentCode; }
function absEvents_() {
  var m = {};
  rows_(T.audit).forEach(function (a) {
    if (a.what !== ABS_WHAT_) return;
    var parts = String(a.from).split(ABS_SEP_), e = { n: Number(String(a.field).replace(/\D/g, '')), by: a.by, at: norm_(a.time).slice(0, 10) };
    if (parts[0] === ABS_NOTE_ || parts[0].indexOf(ABS_CLOSE_) === 0) {
      e.type = parts[0] === ABS_NOTE_ ? 'note' : 'close'; e.text = norm_(a.to); e.parents = parts.indexOf(ABS_P_) > 0; e.desk = parts.indexOf(ABS_D_) > 0;
      if (e.type === 'close') e.outcome = parts[0].slice(ABS_CLOSE_.length);
    } else e.type = a.to === ABS_ON_ ? 'told' : 'off';
    (m[a.key] = m[a.key] || []).push(e);
  });
  return m;
}
// يوم الحلقة من جدول المجموعة (التاريخ المتسجل ساعات بيبقى يوم التسجيل نفسه)
function absDate_(term, r) {
  var c = classByName_(r.cls), d = c ? schedDate_(term, c, Number(r.session)) : null;
  return norm_(d || r.date).slice(0, 10);
}
// كل فترات الغياب (مرتين أو أكتر ورا بعض) لأطفال المجموعات دي في الترم الحالي
function absRuns_(classes) {
  var users = usersByCode_(), byKid = {}, left = {}, out = [], events = absEvents_(), now = today_();
  rows_(T.enroll).forEach(function (e) { if (e.status === MOVED || e.status === WITHDRAWN) left[absKey_(e.term, e.student) + '|' + e.cls] = true; });   // مجموعته القديمة لو اتنقل
  rows_(T.evals).forEach(function (r) { var k = absKey_(r.term, r.student); (byKid[k] = byKid[k] || []).push(r); });
  classes.forEach(function (c) {
    var term = currentTerm_(c.program); if (!term) return;
    var sess = null, seen = {}, over = term.start ? now >= addDays_(startOfDay_(term.start), term.weeks * 7) : false;
    rows_(T.enroll).forEach(function (e) {
      if (e.term !== term.code || e.cls !== c.name || (e.status !== ENROLLED && e.status !== PENDING)) return;
      var key = absKey_(term.code, e.student), evs = byKid[key]; if (!evs || seen[key]) return;
      seen[key] = true;
      evs = evs.filter(function (r) { return r.cls === c.name || r.att === 'تعويضي' || left[key + '|' + r.cls]; });
      evs.sort(function (a, b) { return Number(a.session) - Number(b.session); });
      var mk = makeupsOf_(evs), runs = [], cur = null;
      evs.forEach(function (r) {
        var made = isMadeUp_(r, mk);
        if (r.att === 'غائب' && !made) { cur = cur || { rows: [], absN: [] }; cur.rows.push(r); cur.absN.push(Number(r.session)); }
        else if (r.att === 'مستأذن') { if (cur) cur.rows.push(r); }
        else if (cur) { cur.back = r; cur.how = made || r.att === 'تعويضي' ? 'عوّض' : 'حضر'; runs.push(cur); cur = null; }
      });
      if (cur) runs.push(cur);
      runs = runs.filter(function (x) { return x.absN.length >= ABS_MIN_; });
      if (!runs.length) return;
      sess = sess || sessionList_(term, c.name);
      var lab = function (n) { var s = sess[n - 1]; return s && s.part ? s.week + '.' + s.part : String(n); }, from = num_(e.from) || 1;
      var evl = events[key] || [];
      runs.forEach(function (x, i) {
        var first = x.absN[0], next = runs[i + 1] ? runs[i + 1].absN[0] : Infinity, last = x.absN[x.absN.length - 1];
        while (x.back && x.rows[x.rows.length - 1].att === 'مستأذن') x.rows.pop();
        var mine = evl.filter(function (v) { return v.n >= first && v.n < next; }), closed = null, told = null;
        mine.forEach(function (v) {
          if (v.type === 'off') told = null; else if (v.type === 'told' || v.desk) told = v;
          if (v.type === 'close') closed = v;
        });
        var after = function (v) { return x.absN.filter(function (n) { return n > v.n; }).length; };
        var open = !closed || after(closed) >= ABS_MIN_, again = !!closed && open;
        if (again && told && told.n <= closed.n) told = null;   // اتفتح تاني = محتاج تبليغ جديد
        // حلقات ميعادها عدّى ولسه ما اتسجلتش من أول الغياب: ممكن يكون حضرها
        var miss = x.back ? [] : sess.filter(function (s) {
          if (s.status !== 'open' || s.n <= first || s.n < from) return false;
          var d = schedDate_(term, c, s.n); return !d || startOfDay_(d) < now;
        });
        out.push({
          code: e.student, name: e.studentName, cls: c.name, branch: c.branch, level: c.level, term: term.code, over: over, day: norm_(c.day), count: x.absN.length, first: first, last: last,
          coaches: [c.coach, c.assistant].filter(String).map(function (k) { return users[k] ? users[k].name : k; }),
          sessions: x.rows.map(function (r) { return { n: Number(r.session), lab: lab(Number(r.session)), date: absDate_(term, r), att: r.att, reason: norm_(r.absReason), cls: r.cls === c.name ? '' : r.cls }; }),
          missing: miss.map(function (s) { return lab(s.n); }), current: !x.back,
          back: x.back ? { lab: lab(Number(x.back.session)), date: absDate_(term, x.back), how: x.how } : null,
          open: open, again: again, told: told ? { by: told.by, at: told.at, more: after(told) } : null,
          closed: closed && !open ? { by: closed.by, at: closed.at, outcome: closed.outcome, text: closed.text } : null,
          notes: mine.filter(function (v) { return v.text; }).map(function (v) { return { type: v.type, by: v.by, at: v.at, text: v.text, outcome: v.outcome || '', parents: v.parents, desk: v.desk }; })
        });
      });
    });
  });
  return out;
}
function absSort_(list) { return list.sort(function (a, b) { return b.count - a.count || (a.cls < b.cls ? -1 : a.cls > b.cls ? 1 : 0) || (a.name < b.name ? -1 : 1); }); }
// المنسق والإدارة
function absenceWatch(code) {
  var u = need_(code);
  if (!has_(u, FOLLOW_ROLES)) throw new Error('الصفحة دي للمتابعة والإدارة');
  var list = absRuns_(followClasses_(u)).filter(function (x) {
    if (x.over) return x.current;
    return x.open || x.current || daysSince_(parseDate_(x.closed.at)) <= 30;
  });
  return { list: absSort_(list), min: ABS_MIN_, canEdit: !isQualityOnly_(u), outcomes: absOutcomes_() };
}
// المربي: المواضيع المفتوحة في مجموعاته هو
function absenceMine(code) {
  var u = need_(code);
  if (!has_(u, [ROLES.coach])) return { list: [], outcomes: [] };
  return { list: absSort_(absRuns_(rows_(T.classes).filter(function (c) { return isClassCoach_(u, c); })).filter(function (x) { return x.open && !x.over; })), outcomes: absOutcomes_() };
}
function absFind_(c, studentCode, n) {   // فترة الغياب اللي فيها الحلقة n (أو آخر فترة)
  var l = absRuns_([c]).filter(function (y) { return y.code === norm_(studentCode) && (n == null || y.first <= n); });
  return l[l.length - 1] || null;
}
// on = true: «بلّغت الفرونت ديسك» • on = false: تراجع
function setAbsenceTold(code, clsName, studentCode, on) {
  var u = need_(code), c = needFollowEdit_(u, clsName);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var x = absFind_(c, studentCode, null);
    if (!x || !x.current) throw new Error('الطفل ده ما بقاش في القايمة — حدّث الصفحة');
    if (on ? x.told && !x.told.more : !x.told) return { status: 'ok', same: true };   // ضغطتين أو حد تاني سبق
    audit_(u.name, ABS_WHAT_, absKey_(x.term, x.code), 'ح' + x.last, on ? x.count + ' غياب' : '', on ? ABS_ON_ : ABS_OFF_);
    return { status: 'ok' };
  } finally { lock.releaseLock(); }
}
// نوت المربي (أو المنسق): data = { close, outcome, note, parents, desk }. من غير قفل الموضوع بيفضل مفتوح.
function saveAbsenceNote(code, clsName, studentCode, n, data) {
  var u = need_(code), c = classByName_(clsName);
  if (!c || !isClassCoach_(u, c)) c = needFollowEdit_(u, clsName);
  data = data || {};
  var note = norm_(data.note).replace(/\s+/g, ' ').slice(0, 800), close = !!data.close, outcome = norm_(data.outcome);
  if (note.length < 5) throw new Error('اكتب النوت: الأهل قالوا إيه؟');
  if (close && absOutcomes_().indexOf(outcome) === -1) throw new Error('اختار الموضوع اتقفل على إيه');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var x = absFind_(c, studentCode, num_(n));
    if (!x) throw new Error('الموضوع ده ما بقاش موجود — حدّث الصفحة');
    if (!x.open) return { status: 'ok', same: true };   // اتقفل خلاص
    // v7.2: مفيش أرقام في السيستم. المربي بيكلّم الأهل من موبايل الفرونت ديسك، فالمكالمة = الفرونت ديسك عرف
    if (close && x.current && !data.parents) throw new Error('علّم إنك اتصلت بالأهل من عند الفرونت ديسك الأول');
    audit_(u.name, ABS_WHAT_, absKey_(x.term, x.code), 'ح' + x.last, [close ? ABS_CLOSE_ + outcome : ABS_NOTE_].concat(data.parents ? [ABS_P_] : [], data.desk || data.parents ? [ABS_D_] : []).join(ABS_SEP_), note);
    return { status: 'ok', closed: close };
  } finally { lock.releaseLock(); }
}
API_FUNCS.absenceWatch = absenceWatch; API_FUNCS.absenceMine = absenceMine; API_FUNCS.setAbsenceTold = setAbsenceTold; API_FUNCS.saveAbsenceNote = saveAbsenceNote;

// ======================================================================
//   v7.0: 🧮 كل مربي اشتغل كام حلقة في فترة (شهر عادي أو شهر المرتبات 25–24)
//   - الحلقة بتتحسب للي نزلها فعلًا: لو فيه بديل فهي للبديل، واللي اعتذر ما بتتحسبلوش («أونلاين بدل الحضور» = نزل).
//   - مجموعة فيها أساسي ومساعد: بتتحسب للاتنين، إلا اللي اعتذر.
//   - الأونلاين: كل جزء = حلقة. الملغية وأسابيع «قبل السيستم» مش محسوبة.
//   - اليوم من جدول المجموعة. اللي ميعادها عدّى وما اتسجلتش بتظهر لوحدها ومش داخلة في العدد.
// ======================================================================
function coachSessions(code, from, to) {
  var u = need_(code);
  if (!canHours_(u)) throw new Error('الصفحة دي للمنسق والهيد والجودة والإدارة والـ HR');
  var f = parseDate_(norm_(from)), t = parseDate_(norm_(to));
  if (!f || !t || t < f || (t - f) / 864e5 > 400) throw new Error('اختار فترة صح');
  var users = usersByCode_(), now = today_(), cls = {}, terms = {}, mine = {}, box = {}, subs = {}, apol = {}, logs = {}, pairs = {}, ext = [], spl = {}, joinC = Number(cfg_('joinCounts')) === 1, r2 = function (x) { return Math.round(x * 100) / 100; };
  rows_(T.split).forEach(function (r) { if (r.status !== 'ملغي') { var k = r.term + '|' + r.cls + '|' + Number(r.session); (spl[k] = spl[k] || []).push(r); } });   // v7.1
  var K = function (a, b, n) { return a + '|' + b + '|' + Number(n); }, trips = {};
  rows_(T.meetAtt).forEach(function (r) { if (r.kind === TRIP_KIND && r.att === MEET_ATT[0]) (trips[r.coach] = trips[r.coach] || []).push(asDate_(r.date)); });   // v8.3
  var inTrip = function (who, d, lg) { return (trips[who] || []).some(function (x) { return x && (norm_(x).slice(0, 10) === norm_(lg.date || d).slice(0, 10) || isTrip_(lg.stype) && Math.abs(x - d) <= 6 * 864e5); }); };
  rows_(T.classes).forEach(function (c) { cls[c.name] = c; });
  meetCoaches_(u).forEach(function (c) { mine[c.code] = true; });
  var termOf = function (k) { return terms.hasOwnProperty(k) ? terms[k] : (terms[k] = termByCode_(k)); };
  rows_(T.subs).forEach(function (r) { if (r.status !== 'ملغي') subs[K(r.term, r.cls, r.session)] = r; });
  rows_(T.apol).forEach(function (r) { if (r.status !== 'ملغي') { var k = K(r.term, r.cls, r.session); (apol[k] = apol[k] || []).push(r); } });
  rows_(T.classLog).forEach(function (r) { logs[K(r.term, r.cls, r.session)] = r; pairs[r.term + '|' + r.cls] = true; });
  rows_(T.enroll).forEach(function (r) { if (r.term && r.cls) pairs[r.term + '|' + r.cls] = true; });
  var get = function (k, c) {
    if (!k || (!mine[k] && !(c && inScope_(u, c)))) return null;
    return box[k] = box[k] || { code: k, name: users[k] ? users[k].name : extName_(k) || k, contract: users[k] ? norm_(users[k].contract) : isExt_(k) ? 'خارجي' : '', main: 0, sub: 0, online: 0, apol: 0, missing: 0, join: 0, hS: 0, hM: 0, noH: 0, groups: {}, meets: {}, rows: [] };
  };
  Object.keys(pairs).forEach(function (p) {
    var i = p.indexOf('|'), term = termOf(p.slice(0, i)), c = cls[p.slice(i + 1)];
    if (!term || !c || term.status === 'قادم') return;
    sessionList_(term, c.name).forEach(function (s) {
      if (s.status !== 'done' && s.status !== 'open') return;
      var k = K(term.code, c.name, s.n), lg = logs[k], d = schedDate_(term, c, s.n) || (lg ? asDate_(lg.date || lg.time) : null);
      if (!d || !inRange_(d, f, t) || (!lg && startOfDay_(d) >= now)) return;
      var aps = apol[k] || [], away = {}, on = {};
      aps.forEach(function (a) { if (a.kind === 'أونلاين بدل الحضور') on[a.coach] = true; else away[a.coach] = true; });
      var gp = spl[k];
      var sb = gp ? '' : lg && lg.mode === 'بديل' ? lg.coachCode : subs[k] ? subs[k].coach : '';
      var lead = lg && !gp && lg.mode !== 'بديل' && lg.coachCode !== c.coach && lg.coachCode !== c.assistant ? lg.coachCode : c.coach;   // مربي قديم للمجموعة
      var team = [lead, coIn_(c, d) ? c.assistant : ''].filter(function (x, j, a) { return x && a.indexOf(x) === j; });
      if ((sb || gp) && !Object.keys(away).length) away[lead] = true;
      var H = term.hours, why = {}; aps.forEach(function (a) { why[a.coach] = a.reason; });
      var base = { cls: c.name, lab: s.part ? s.week + '.' + s.part : String(s.n), date: norm_(d).slice(0, 10) };
      var put = function (who, kind, part) {
        var b = get(who, c); if (!b) return;
        var r = { cls: base.cls, lab: base.lab, date: base.date, kind: kind };
        if (kind === 'apol') { b.apol++; if (why[who]) r.why = why[who]; }
        else if (kind === 'join') { r.kids = part.kids; if (part.done) { b.join++; if (joinC) { if (H === null) b.noH++; else { b.hS += H; r.h = H; } b.groups[c.name] = (b.groups[c.name] || 0) + 1; } } else { b.missing++; r.miss = true; } }
        else if (!lg) { b.missing++; r.miss = true; }
        else { b[kind === 'sub' ? 'sub' : 'main']++; b.groups[c.name] = (b.groups[c.name] || 0) + 1; if (on[who]) { b.online++; r.online = true; } if (inTrip(who, d, lg)) r.trip = true; else if (H === null) b.noH++; else { b.hS += H; r.h = H; } }
        b.rows.push(r);
      };
      team.forEach(function (x) { if (away[x] && x !== sb) put(x, 'apol'); else if (x !== sb) put(x, x === lead ? 'main' : 'assist'); });
      if (gp) gp.forEach(function (g) { put(g.coach, 'join', { kids: list_(g.kids).length, done: g.status === 'اتسجل' }); });   // v7.1
      else if (sb) put(sb, 'sub');
      else if (lg && inScope_(u, c) && aps.some(function (a) { return a.kind === 'نزل بديل'; })) ext.push(base);   // البديل مش على السيستم
    });
  });
  // التدريب والمقرأة وباقي الاجتماعات في نفس الفترة
  var mt = {}; rows_(T.meet).forEach(function (m) { mt[m.id] = m; });
  rows_(T.meetAtt).forEach(function (r) {
    if (!mine[r.coach] || !inRange_(r.date, f, t)) return;
    var b = get(r.coach, null); if (!b) return;
    var m = b.meets[r.kind] = b.meets[r.kind] || { yes: 0, all: 0, h: 0 }, q = mt[r.meet], h = attHours_(r, q), yes = r.att === MEET_ATT[0]; m.all++;
    if (yes) { m.yes++; if (h === null) b.noH++; else { m.h = r2(m.h + h); b.hM += h; } }   // v7.1: ساعات المقرأة والليسون بلان والتدريب
    b.rows.push({ kind: 'meet', cls: r.kind + (q && norm_(q.title) ? ' — ' + norm_(q.title) : ''), lab: '', date: norm_(r.date).slice(0, 10), att: r.att, h: yes && h !== null ? h : undefined, why: yes ? undefined : norm_(r.note) || undefined });
  });
  // المربيين اللي معاهم مجموعات دلوقتي ولسه مالهمش حلقات في الفترة
  var have = {};
  rows_(T.classes).forEach(function (c) { if (!currentTerm_(c.program) || !clsShown_(c)) return; [c.coach, c.assistant].forEach(function (x) { if (x) { have[x] = (have[x] || 0) + 1; if (mine[x]) get(x, c); } }); });
  var list = Object.keys(box).map(function (k) { var b = box[k]; b.total = b.main + b.sub + (joinC ? b.join : 0); b.now = have[k] || 0; b.hS = r2(b.hS); b.hM = r2(b.hM); b.hours = r2(b.hS + b.hM);
    b.groups = Object.keys(b.groups).map(function (g) { return { cls: g, n: b.groups[g] }; });
    b.rows.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : x.cls < y.cls ? -1 : 1; }); return b; });
  list.sort(function (a, b) { return b.total - a.total || b.missing - a.missing || (a.name < b.name ? -1 : 1); });
  return { from: norm_(f), to: norm_(t), list: list, ext: ext, kinds: meetKinds_(), joinCounts: joinC };
}
API_FUNCS.coachSessions = coachSessions;

// ======================================================================
//   v7.0: 🎓 التدريب والمقرأة قبل بداية الترم بيتحسبوا على الترم الجاي لوحدهم
//   - كل ترم ليه فترة اجتماعات: من تاني يوم بعد نهاية الترم اللي قبله (نفس البرنامج) لحد نهايته.
//   - لو الترم الجاي لسه ما اتعملش، بيتجمعوا تحت «الترم الجاي»، وأول ما يتعمل بياخدوا اسمه.
// ======================================================================
function meetPeriods_(progCode) {
  var ts = rows_(T.terms).filter(function (t) { return t.program === progCode && t.code; }).map(termInfo_);
  ts.forEach(function (t) { t.s = t.start ? startOfDay_(t.start) : null; t.end = t.s ? addDays_(t.s, t.weeks * 7) : null; });   // end = أول يوم بعد الترم
  var dated = ts.filter(function (t) { return t.s; }).sort(function (a, b) { return a.s - b.s; }), out = [], prev = null;
  dated.forEach(function (t) {
    out.push({ key: t.code, name: t.name, program: progCode, from: prev ? (prev.end < t.s ? prev.end : t.s) : null, to: addDays_(t.end, -1), start: t.s });
    prev = t;
  });
  var up = ts.filter(function (t) { return !t.s && t.status !== 'مقفول'; })[0];   // ترم متعمل ومن غير تاريخ
  out.push({ key: up ? up.code : 'next:' + progCode, name: up ? up.name : 'الترم الجاي', program: progCode, from: prev ? prev.end : null, to: null, start: null, next: true, ready: !!up || !prev || prev.s <= today_() });
  return out;
}
function inPeriod_(d, p) { return inRange_(d, p.from, p.to); }
function meetPrograms_(u) {
  var ps = {}; rows_(T.classes).forEach(function (c) { if (c.program && inScope_(u, c)) ps[c.program] = true; });
  if (!Object.keys(ps).length) rows_(T.programs).forEach(function (p) {   // لسه مفيش مجموعات (زي الأونلاين دلوقتي)
    if (u.section.length && u.section.indexOf(p.section) === -1) return;
    if (rows_(T.terms).some(function (t) { return t.program === p.code && t.status !== 'مقفول'; })) ps[p.code] = true; });
  return Object.keys(ps).filter(function (k) { var p = programOf_(k); return !p || p.type !== 'صغير' || Object.keys(ps).length === 1; });
}

// ======================================================================
//   v7.1: 🤝 المربي اعتذر ومفيش بديل: الحلقة بتتضم على مجموعة تانية، أو أطفالها بيتقسموا على كذا مربي
//   - المنسق بيختار الحلقة ومين ياخد مين. كل مربي بيلاقي الأطفال اللي معاه في «مجموعاتي» ويسجّلهم.
//   - الدرجات والحضور بيتسجلوا في مجموعة الطفل الأصلية (تقاريره وغيابه ما بيتأثروش).
//   - الحلقة بتتقفل «اتسجلت» لما كل المربيين يخلصوا اللي عليهم. المربي الأساسي بيتسجل عليه اعتذار.
// ======================================================================
T.split = { name: 'ضم_وتقسيم_الحلقات', cols: [['id', 'الرقم'], ['time', 'وقت التسجيل'], ['by', 'كود اللي وزّع'], ['byName', 'اللي وزّع'], ['term', 'الترم'], ['cls', 'المجموعة'], ['session', 'الحلقة'],
            ['into', 'اتضمت على مجموعة'], ['coach', 'كود المربي'], ['coachName', 'المربي'], ['kids', 'أكواد الأطفال'], ['reason', 'السبب'], ['status', 'الحالة'],
            ['doneAt', 'اتسجلت'], ['present', 'حاضر'], ['absent', 'غايب']] };
T.trash = { name: 'حلقات_اتمسحت', cols: [['id', 'الرقم'], ['time', 'وقت المسح'], ['by', 'كود اللي مسح'], ['byName', 'اللي مسح'], ['term', 'الترم'], ['cls', 'المجموعة'], ['session', 'الحلقة'],
            ['coachName', 'اللي كان مسجّلها'], ['reason', 'السبب'], ['status', 'الحالة'], ['snap', 'نسخة قبل المسح']] };
var JOIN_KIND = 'اتضمت أو اتقسمت';
APOL_KINDS[JOIN_KIND] = 1;
var ROSTER_ONLY_ = null;   // { cls, n, kids } — وقت ما المربي بيفتح أو يسجّل الأطفال اللي معاه بس
var SPLIT_ = null;
function nextRowId_(t, p) { var k = 0; rows_(t).forEach(function (r) { var m = norm_(r.id).match(new RegExp('^' + p + '(\\d+)$')); if (m) k = Math.max(k, Number(m[1])); }); return p + (k + 1); }
function splitRows_(termCode, clsName, n) {
  return rows_(T.split).filter(function (r) { return r.status !== 'ملغي' && r.term === termCode && (!clsName || r.cls === clsName) && (!n || Number(r.session) === Number(n)); });
}
function splitMine_(u, rows) {
  return rows.filter(function (r) { var c = classByName_(r.into); return r.coach === u.code || (c && isClassCoach_(u, c)); })[0] || null;
}
function sLab_(term, n) { return term.parts ? weekOf_(term, n) + '.' + partOf_(term, n) : String(n); }
function classTeam_(c, users) { return [c.coach, c.assistant].filter(function (x, i, a) { return x && a.indexOf(x) === i; }).map(function (x) { return users[x] ? users[x].name : x; }); }

function splitMeta(code, clsName, n) {
  var u = need_(code), c = needFollowEdit_(u, clsName); if (!canAssignSub_(u)) throw new Error('للمنسق والهيد والإدارة');
  var term = currentTerm_(c.program); if (!term) throw new Error(noTermMsg_(c.program));
  n = num_(n); if (!n || n < 1 || n > term.sessions) throw new Error('اختار الحلقة');
  var users = usersByCode_(), days = norm_(c.day), wk = weekOf_(term, n);
  var cand = rows_(T.classes).filter(function (x) { return x.name !== c.name && x.coach && x.program === c.program && (x.branch === c.branch || inScope_(u, x)) && clsShown_(x); }).map(function (x) {
    return { cls: x.name, coach: x.coach, coachName: classTeam_(x, users).join(' + '), level: x.level, day: x.day, branch: x.branch,
             same: (x.branch === c.branch ? 4 : 0) + (x.level === c.level ? 2 : 0) + (norm_(x.day) === days && days ? 1 : 0), kids: classRoster_(term, x.name, n).length }; });
  cand.sort(function (a, b) { return b.same - a.same || (a.cls < b.cls ? -1 : 1); });
  var live = splitRows_(term.code, c.name, n);
  return { cls: c.name, session: n, week: wk, lab: sLab_(term, n), level: c.level, day: c.day, kids: classRoster_(term, c.name, n).map(function (k) { return { code: k.code, name: k.name }; }), cand: cand.slice(0, 60),
           now: live.map(function (r) { return { into: r.into, coachName: r.coachName, kids: list_(r.kids), done: r.status === 'اتسجل' }; }) };
}
// parts: [{ into, kids: [أكواد] }]
function splitSave(code, clsName, n, parts, reason) {
  var u = need_(code), c = needFollowEdit_(u, clsName); if (!canAssignSub_(u)) throw new Error('للمنسق والهيد والإدارة');
  var term = currentTerm_(c.program); if (!term) throw new Error(noTermMsg_(c.program));
  n = num_(n); if (!n || n < 1 || n > term.sessions) throw new Error('اختار الحلقة');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var st = sessionList_(term, c.name)[n - 1];
    if (st.status === 'done') throw new Error('الحلقة دي اتسجلت خلاص');
    if (st.status === 'cancelled') throw new Error('الحلقة دي ملغية');
    if (st.status === 'before') throw new Error('الحلقة دي قبل ما نبدأ نستخدم السيستم');
    var old = splitRows_(term.code, c.name, n);
    if (old.some(function (r) { return r.status === 'اتسجل'; })) throw new Error('فيه مربي سجّل الأطفال اللي معاه خلاص — امسح الحلقة الأول لو عايز توزّعها من جديد');
    var kids = {}, names = {}; classRoster_(term, c.name, n).forEach(function (k) { kids[k.code] = ''; names[k.code] = k.name; });
    if (!Object.keys(kids).length) throw new Error('المجموعة دي مفيهاش أطفال');
    var users = usersByCode_(), seen = {}, rows = [];
    parts = (Array.isArray(parts) ? parts : []).filter(function (p) { return p && (p.kids || []).length; });
    if (!parts.length) throw new Error('اختار مين هياخد الأطفال');
    if (parts.length > 5) throw new Error('أقصى حاجة 5 مربيين');
    parts.forEach(function (p) {
      var x = classByName_(p.into);
      if (!x || x.name === c.name || x.program !== c.program || !(x.branch === c.branch || inScope_(u, x))) throw new Error('اختار مجموعة صح');
      if (!x.coach || !users[x.coach]) throw new Error('مجموعة ' + x.name + ' مالهاش مربي');
      if (isClassCoach_({ code: x.coach }, c)) throw new Error('ده مربي المجموعة نفسها');
      if (seen[x.coach]) throw new Error(users[x.coach].name + ' متكرر — اختار مجموعة واحدة ليه'); seen[x.coach] = 1;
      p.kids.forEach(function (k) { k = norm_(k); if (kids[k] === undefined) throw new Error('فيه طفل مش في المجموعة دي'); if (kids[k]) throw new Error(names[k] + ' متوزع مرتين'); kids[k] = x.name; });
      rows.push({ time: new Date(), by: u.code, byName: u.name, term: term.code, cls: c.name, session: n, into: x.name, coach: x.coach, coachName: users[x.coach].name,
                  kids: p.kids.map(norm_).join(', '), reason: norm_(reason).slice(0, 300), status: 'مستني', doneAt: '', present: '', absent: '' });
    });
    var left = Object.keys(kids).filter(function (k) { return !kids[k]; });
    if (left.length) throw new Error('لسه ما اتحددش مين هياخد: ' + left.map(function (k) { return names[k]; }).join('، '));
    old.forEach(function (r) { setCell_(T.split, r._r, 'status', 'ملغي'); });
    // لو كان متحدد بديل للحلقة، بيتلغي هو واعتذاره
    liveSubs_(term, c.name).forEach(function (r) { if (Number(r.session) !== n) return; setCell_(T.subs, r._r, 'status', 'ملغي');
      rows_(T.apol).forEach(function (a) { if (a.sub === r.id && a.status !== 'ملغي') setCell_(T.apol, a._r, 'status', 'ملغي'); }); });
    rows.forEach(function (r) { r.id = nextRowId_(T.split, 'G'); append_(T.split, [r]); });
    if (c.coach) apolAdd_(u, term, c, n, c.coach, JOIN_KIND, reason, rows[0].id);
    audit_(u.name, T.split.name, rows.map(function (r) { return r.id; }).join('، '), 'توزيع', '', c.name + ' ح' + n + ' ← ' + rows.map(function (r) { return r.coachName + ' (' + list_(r.kids).length + ')'; }).join('، '));
    return { status: 'ok', parts: rows.length };
  } finally { lock.releaseLock(); }
}
function splitCancel(code, clsName, n) {
  var u = need_(code), c = needFollowEdit_(u, clsName); if (!canAssignSub_(u)) throw new Error('للمنسق والهيد والإدارة');
  var term = currentTerm_(c.program); if (!term) throw new Error(noTermMsg_(c.program));
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var rs = splitRows_(term.code, c.name, num_(n)); if (!rs.length) throw new Error('مفيش توزيع للحلقة دي');
    if (rs.some(function (r) { return r.status === 'اتسجل'; })) throw new Error('فيه مربي سجّل الأطفال اللي معاه — امسح الحلقة بدل الإلغاء');
    var ids = rs.map(function (r) { return r.id; });
    rs.forEach(function (r) { setCell_(T.split, r._r, 'status', 'ملغي'); });
    rows_(T.apol).forEach(function (a) { if (ids.indexOf(a.sub) !== -1 && a.status !== 'ملغي') setCell_(T.apol, a._r, 'status', 'ملغي'); });
    audit_(u.name, T.split.name, ids.join('، '), 'إلغاء', c.name + ' ح' + n, 'ملغي');
    return { status: 'ok' };
  } finally { lock.releaseLock(); }
}
// المربي: أطفال معاه من مجموعة تانية ولسه ما سجّلهمش + الحلقات اللي هو بديل فيها
function myExtra(code) {
  var u = need_(code), users = usersByCode_(), joins = [];
  if (!has_(u, [ROLES.coach])) return { subs: [], joins: [] };
  var live = liveTerms_();
  rows_(T.split).forEach(function (r) {
    if (r.status !== 'مستني' || !live[r.term] || !splitMine_(u, [r])) return;
    var c = classByName_(r.cls), term = live[r.term]; if (!c) return;
    var s = sessionList_(term, c.name)[Number(r.session) - 1]; if (!s || s.status === 'done' || s.status === 'cancelled') return;
    joins.push({ cls: r.cls, session: Number(r.session), lab: sLab_(term, Number(r.session)), into: r.into, kids: list_(r.kids).length, lead: classTeam_(c, users).join(' + '), by: r.byName, reason: r.reason, open: s.status === 'open' });
  });
  return { subs: mySubs_(u), joins: joins };
}
// بيتنادي من saveSession قبل كتابة سجل الحلقة: بيرجع true لو ده آخر مربي (يبقى الحلقة تتقفل)
function splitLog_(logRow) {
  var S = SPLIT_, others = S.rows.filter(function (r) { return r.id !== S.mine.id; });
  var m = Object.assign({}, S.mine, { status: 'اتسجل', doneAt: new Date(), present: logRow.present, absent: logRow.absent }); update_(T.split, m);
  if (others.some(function (r) { return r.status !== 'اتسجل'; })) return false;
  others.forEach(function (r) { logRow.present += Number(r.present) || 0; logRow.absent += Number(r.absent) || 0; });
  logRow.coachName = S.rows.map(function (r) { return r.coachName; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(' + ');
  return true;
}
(function () {
  var gs = API_FUNCS.getSession, ss = API_FUNCS.saveSession;
  var find = function (code, clsName, n) {   // توزيع للحلقة دي؟ (من غير ما نغيّر أي رسالة خطأ أصلية)
    n = num_(n); var c = n ? classByName_(clsName) : null, term = c ? currentTerm_(c.program) : null; if (!term) return null;
    var rows = splitRows_(term.code, c.name, n); if (!rows.length) return null;
    var u = need_(code); return { u: u, c: c, term: term, n: n, rows: rows, mine: splitMine_(u, rows) };
  };
  var info = function (r) { return { into: r.into, coachName: r.coachName, kids: list_(r.kids).length, done: r.status === 'اتسجل' }; };
  API_FUNCS.getSession = function (code, clsName, n, asSubstitute) {
    var S = find(code, clsName, n), r;
    if (S && S.mine) {
      ROSTER_ONLY_ = { cls: S.c.name, n: S.n, kids: list_(S.mine.kids) };
      try { r = gs.call(null, code, clsName, n, true); } finally { ROSTER_ONLY_ = null; }
      if (S.mine.status === 'اتسجل' && !r.readonly) { r.readonly = true; r.saved = savedSession_(S.term, S.c.name, S.n); r.saved.coach = S.mine.coachName; r.saved.date = norm_(S.mine.doneAt).slice(0, 10); r.saved.present = Number(S.mine.present) || 0; r.saved.absent = Number(S.mine.absent) || 0; r.saved.timing = 'اتسجلت'; }
      if (r.saved) r.saved.students = r.saved.students.filter(function (x) { return list_(S.mine.kids).indexOf(x.code) !== -1; });
      r.mode = 'ضم'; r.editLeft = 0; r.join = { into: S.mine.into, parts: S.rows.map(info) };
      r.sessions = r.sessions.filter(function (x) { return x.n === S.n; });
    } else { r = gs.apply(null, arguments);
      var sp = splitRows_(r.term.code, r.cls, r.session.n); if (sp.length) r.splitOut = sp.map(info); }
    var lc = classByName_(r.cls), us = usersByCode_(); if (lc) { r.team = classTeam_(lc, us); if (r.mode !== 'أساسي') r.lead = r.team.join(' + '); }
    return r;
  };
  API_FUNCS.saveSession = function (code, clsName, n, data, asSubstitute) {
    var S = find(code, clsName, n); if (!S) return ss.apply(null, arguments);
    if (!S.mine) throw new Error('الحلقة دي أطفالها متوزعين على: ' + S.rows.map(function (r) { return r.coachName; }).join('، ') + '. كل مربي بيسجّل اللي معاه.');
    if (S.mine.status === 'اتسجل') throw new Error('سجّلت الأطفال اللي معاك خلاص — التعديل من المنسق');
    data = Object.assign({}, data || {}, { guests: [], qGuests: [] });
    ROSTER_ONLY_ = { cls: S.c.name, n: S.n, kids: list_(S.mine.kids) }; SPLIT_ = S;
    try { var r = ss.call(null, code, clsName, n, data, true); r.join = true; return r; } finally { ROSTER_ONLY_ = null; SPLIT_ = null; }
  };
  var cs = API_FUNCS.classSubs;
  API_FUNCS.classSubs = function (code, clsName) {
    var r = cs.apply(null, arguments), c = classByName_(clsName), term = c ? currentTerm_(c.program) : null, by = {};
    if (term) splitRows_(term.code, c.name).forEach(function (x) { var k = Number(x.session); (by[k] = by[k] || { session: k, lab: sLab_(term, k), by: x.byName, reason: x.reason, parts: [] }).parts.push(info(x)); });
    r.splits = Object.keys(by).map(function (k) { return by[k]; }); r.kinds = (r.kinds || []).filter(function (k) { return k !== JOIN_KIND; });
    return r;
  };
  var sa = API_FUNCS.saveApology;
  API_FUNCS.saveApology = function (code, clsName, n, coachCode, kind) { if (norm_(kind) === JOIN_KIND) throw new Error('استخدم «ضم أو تقسيم الحلقة»'); return sa.apply(null, arguments); };
  var as = API_FUNCS.assignSub;
  API_FUNCS.assignSub = function (code, clsName, n) {
    var S = find(code, clsName, n); if (S) throw new Error('الحلقة دي متوزعة على مربيين تانيين — الغي التوزيع الأول'); return as.apply(null, arguments); };
  // اختيار البديل: المربي لازم يشوف هو بديل مين
  API_FUNCS.substituteClasses = function (code) {
    var out = substituteClasses(code), us = usersByCode_(), today = today_().getDay();
    out.forEach(function (o) { var c = classByName_(o.name); o.team = classTeam_(c, us); o.day = norm_(c.day); o.today = classDays_(c).indexOf(today) !== -1; });
    out.sort(function (a, b) { return (b.today ? 1 : 0) - (a.today ? 1 : 0); });
    return out;
  };
  // «معاك مين» في مجموعات المربي
  var lg = API_FUNCS.login;
  API_FUNCS.login = function (code) {
    var r = lg.apply(null, arguments); if (!r || !r.success) return r;
    var u = userByCode_(code), us = usersByCode_();
    (r.classes || []).forEach(function (o) { var c = classByName_(o.name), m = [c.coach, c.assistant].filter(function (x, i, a) { return x && x !== u.code && a.indexOf(x) === i; }); if (m.length) o.mates = m.map(function (x) { return us[x] ? us[x].name : x; }); });
    if (hrOnly_(u)) r.views = ['hours']; else if (has_(u, [ROLES.hr])) r.views.push('hours');
    return r;
  };
})();
API_FUNCS.splitMeta = splitMeta; API_FUNCS.splitSave = splitSave; API_FUNCS.splitCancel = splitCancel; API_FUNCS.myExtra = myExtra;

// ======================================================================
//   v7.1: 🗑️ المنسق يمسح حلقة اتسجلت غلط (مثلًا بديل دخل مجموعة غلط) — وممكن ترجع زي ما كانت
// ======================================================================
function sessionRows_(term, c, n) {
  var ok = function (r) { return r.term === term.code && r.cls === c.name && Number(r.session) === n; }, week = weekOf_(term, n);
  var q = term.days === 1 ? rows_(T.quranX).filter(function (r) { return r.term === term.code && r.hostCls === c.name && r.cls !== c.name && Number(r.week) === week; }) : [];
  return { classLog: rows_(T.classLog).filter(ok), evals: rows_(T.evals).filter(ok), support: rows_(T.support).filter(ok),
           surveyA: T.surveyA ? rows_(T.surveyA).filter(function (r) { return r.survey === 'coach' && ok(r); }) : [], quranX: q };
}
function sessionDelete(code, clsName, n, reason) {
  var u = need_(code), c = needFollowEdit_(u, clsName); if (!canAssignSub_(u)) throw new Error('مسح الحلقة للمنسق والهيد والإدارة');
  var term = currentTerm_(c.program); if (!term) throw new Error(noTermMsg_(c.program));
  n = num_(n); if (!n || n < 1 || n > term.sessions) throw new Error('رقم الحلقة غلط');
  reason = norm_(reason).slice(0, 300); if (reason.length < 3) throw new Error('اكتب سبب المسح');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var S = sessionRows_(term, c, n), log = S.classLog[0], parts = splitRows_(term.code, c.name, n);
    if (!log && !S.evals.length) throw new Error('الحلقة دي مش متسجلة');
    var who = log ? log.coachName + (log.mode === 'بديل' ? ' (بديل)' : '') : parts.filter(function (r) { return r.status === 'اتسجل'; }).map(function (r) { return r.coachName; }).join(' + ');
    // درجات ساعة القرآن اللي المربي ده سجّلها لأطفال مجموعات تانية: بترجع فاضية في مجموعاتهم
    var back = [];
    S.quranX.forEach(function (x) { var ev = find_(T.evals, function (r) { return r.term === x.term && r.cls === x.cls && Number(r.session) === Number(x.session) && r.student === x.student; });
      if (!ev || ev.quranBy !== x.coachName) return; var o = { r: ev._r, cls: ev.cls, session: Number(ev.session), student: ev.student, v: { quranBy: ev.quranBy } }; QURAN_KEYS_.forEach(function (k) { o.v[k] = ev[k]; }); back.push(o); });
    var snap = { rows: S, back: back, parts: parts.map(function (r) { return { id: r.id, status: r.status, doneAt: r.doneAt, present: r.present, absent: r.absent }; }) };
    var row = { id: nextRowId_(T.trash, 'X'), time: new Date(), by: u.code, byName: u.name, term: term.code, cls: c.name, session: n, coachName: who, reason: reason, status: 'ممسوحة', snap: scEnc_(snap) };
    append_(T.trash, [row]);
    Object.keys(S).forEach(function (k) { delRows_(T[k], S[k].map(function (r) { return r._r; })); });
    back.forEach(function (o) { Object.keys(o.v).forEach(function (k) { setCell_(T.evals, o.r, k, ''); }); });
    parts.forEach(function (r) { if (r.status === 'اتسجل') update_(T.split, Object.assign({}, r, { status: 'مستني', doneAt: '', present: '', absent: '' })); });
    audit_(u.name, T.trash.name, row.id, 'مسح حلقة', c.name + ' ح' + n + ' — ' + who + ' — ' + S.evals.length + ' طفل', reason);
    return { status: 'ok', id: row.id };
  } finally { lock.releaseLock(); }
}
function sessionRestore(code, id) {
  var u = need_(code); if (!canAssignSub_(u) || isQualityOnly_(u)) throw new Error('للمنسق والهيد والإدارة');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var t = find_(T.trash, function (r) { return r.id === norm_(id); }); if (!t || t.status !== 'ممسوحة') throw new Error('مش موجودة أو رجعت خلاص');
    var c = needFollowEdit_(u, t.cls), term = currentTerm_(c.program); if (!term || term.code !== t.term) throw new Error('الترم بتاعها خلص');
    var n = Number(t.session), now = sessionRows_(term, c, n);
    if (now.classLog.length || now.evals.length) throw new Error('الحلقة دي اتسجلت من جديد — امسح الجديدة الأول لو عايز ترجّع القديمة');
    var snap = scDec_(t.snap), NUM = ['session', 'week', 'present', 'absent'].concat(CRITERIA_KEYS);
    Object.keys(snap.rows).forEach(function (k) { append_(T[k], snap.rows[k].map(function (r) { var o = Object.assign({}, r); delete o._r;
      NUM.forEach(function (f) { if (norm_(o[f]) !== '' && num_(o[f]) !== null) o[f] = num_(o[f]); }); return o; })); });
    (snap.back || []).forEach(function (o) { var ev = find_(T.evals, function (r) { return r.term === t.term && r.cls === o.cls && Number(r.session) === o.session && r.student === o.student; });
      if (ev) Object.keys(o.v).forEach(function (k) { var n = num_(o.v[k]); setCell_(T.evals, ev._r, k, n === null ? o.v[k] : n); }); });
    (snap.parts || []).forEach(function (p) { var r = find_(T.split, function (x) { return x.id === p.id && x.status !== 'ملغي'; }); if (r) update_(T.split, Object.assign({}, r, p)); });
    setCell_(T.trash, t._r, 'status', 'رجعت'); audit_(u.name, T.trash.name, t.id, 'رجوع حلقة', '', c.name + ' ح' + n);
    return { status: 'ok' };
  } finally { lock.releaseLock(); }
}
// المنسق: حلقات سجّلها بديل (آخر أسبوعين) + حلقات اتمسحت
function subLog(code) {
  var u = need_(code), cls = {}, since = addDays_(today_(), -14), users = usersByCode_(), out = [], del = [], canEdit = canAssignSub_(u) && !isQualityOnly_(u);
  followClasses_(u).forEach(function (c) { var t = currentTerm_(c.program); if (t) cls[c.name] = { c: c, t: t }; });
  var asg = {}; rows_(T.subs).forEach(function (r) { if (r.status !== 'ملغي') asg[r.term + '|' + r.cls + '|' + Number(r.session)] = r; });
  rows_(T.classLog).forEach(function (r) {
    var x = cls[r.cls]; if (!x || x.t.code !== r.term || r.mode !== 'بديل' || !inRange_(r.time, since, null)) return;
    var n = Number(r.session), a = asg[r.term + '|' + r.cls + '|' + n], sp = splitRows_(r.term, r.cls, n).length > 0;
    out.push({ cls: r.cls, n: n, lab: sLab_(x.t, n), date: norm_(schedDate_(x.t, x.c, n) || r.date).slice(0, 10), coach: r.coachName, lead: classTeam_(x.c, users).join(' + '), split: sp,
               self: !sp && !(a && a.coach === r.coachCode), by: a ? a.byName : '', present: Number(r.present) || 0, absent: Number(r.absent) || 0 });
  });
  rows_(T.trash).forEach(function (r) { var x = cls[r.cls]; if (!x || x.t.code !== r.term || r.status !== 'ممسوحة' || !inRange_(r.time, since, null)) return;
    del.push({ id: r.id, cls: r.cls, lab: sLab_(x.t, Number(r.session)), coach: r.coachName, by: r.byName, time: norm_(r.time).slice(0, 10), reason: r.reason }); });
  out.sort(function (a, b) { return (b.self ? 1 : 0) - (a.self ? 1 : 0) || (a.date < b.date ? 1 : -1); });
  return { list: out, deleted: del.reverse(), canEdit: canEdit };
}
API_FUNCS.sessionDelete = sessionDelete; API_FUNCS.sessionRestore = sessionRestore; API_FUNCS.subLog = subLog;

// ======================================================================
//   v7.1: ⏱️ الـ HR: حساب عنده دور «HR» بيشوف صفحة الحلقات والساعات بس (من غير أسماء أطفال ولا درجات)
// ======================================================================
function hrOnly_(u) { return has_(u, [ROLES.hr]) && !u.roles.some(function (r) { return r !== ROLES.hr && ROLE_LIST.indexOf(r) !== -1; }); }
function canHours_(u) { return canEvalCoach_(u) || has_(u, [ROLES.hr]); }
OPS_CONFIG.push(['joinCounts', 0, 'الأطفال اللي اتضموا على مربي من مجموعة تانية: 1 = تتحسب له حلقة وساعاتها زيادة، 0 = بتظهر لوحدها ومش بتتحسب']);
OPS_CONFIG.push(['examDays', 7, 'KPIs: الميد والفاينال يتسجلوا في الميعاد لحد كام يوم بعد آخر حلقة في أسبوع الامتحان']);

// ======================================================================
//   v7.1: 🎯 KPIs مرنة — بنود جديدة بيضيفها الأدمن بوزنها ووقتها (أسابيع معينة / كل أسبوع / كل شهر / مرة في الترم)،
//   للترم ده أو كل الترمات. المنسق بيسجّل لكل مربي: تم / جزئي / لأ، والبند بيدخل في الدرجة من 100.
// ======================================================================
T.kpiX = { name: 'بنود_KPI_إضافية', cols: [['id', 'الرقم'], ['time', 'وقت الإضافة'], ['byName', 'اللي ضاف'], ['name', 'البند'], ['note', 'الشرح'], ['w', 'الوزن'], ['when', 'الوقت'], ['weeks', 'الأسابيع'], ['term', 'الترم (فاضي = طول السنة)'], ['program', 'البرنامج (فاضي = الكل)'], ['active', 'نشط']] };
T.kpiS = { name: 'درجات_KPI_إضافية', cols: [['time', 'الوقت'], ['by', 'كود اللي سجّل'], ['byName', 'اللي سجّل'], ['item', 'رقم البند'], ['term', 'الترم'], ['point', 'الميعاد'], ['date', 'تاريخ الميعاد'], ['coach', 'كود المربي'], ['coachName', 'المربي'], ['v', 'الدرجة'], ['note', 'ملاحظة']] };
var KPI_WHEN = { weeks: 'أسابيع معينة', weekly: 'كل أسبوع', monthly: 'كل شهر', term: 'مرة في الترم' };
var KPI_VALS = { '100': 'تم', '50': 'جزئي', '0': 'لأ' };
var MONTHS_ = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
function kpiItems_(term) { return rows_(T.kpiX).filter(function (x) { return x.active !== 'لا' && (!term || ((!x.term || x.term === term.code) && (!x.program || x.program === term.program))); }); }
function kpiPoints_(x, term) {   // كل المواعيد اللي البند بيتسجل فيها في الترم ده
  if (!term.start) return [];
  var s0 = startOfDay_(term.start), out = [], wk = function (w) { return { k: 'W' + w, w: w, l: 'أسبوع ' + w, from: addDays_(s0, (w - 1) * 7), to: addDays_(s0, w * 7 - 1) }; }, end = addDays_(s0, term.weeks * 7 - 1);
  if (x.when === 'weeks') list_(x.weeks).map(Number).forEach(function (w) { if (w >= 1 && w <= term.weeks) out.push(wk(w)); });
  else if (x.when === 'weekly') for (var w = term.startWeek || 1; w <= term.weeks; w++) out.push(wk(w));
  else if (x.when === 'monthly') { var d = new Date(s0.getFullYear(), s0.getMonth(), 1); while (d <= end) { var e = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      out.push({ k: 'M' + d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2), l: MONTHS_[d.getMonth()], from: d < s0 ? s0 : d, to: e > end ? end : e }); d = new Date(d.getFullYear(), d.getMonth() + 1, 1); } }
  else out.push({ k: 'T', l: 'الترم كله', from: s0, to: end });
  return out;
}
function coachTerms_(coachCode) { var o = {}; coachClasses_(coachCode).forEach(function (c) { var t = currentTerm_(c.program); if (t) o[t.code] = t; }); return Object.keys(o).map(function (k) { return o[k]; }); }
// درجات البنود الإضافية لمربي في فترة
function kpiExtra_(coachCode, from, to) {
  var out = {}, now = today_(), ts = coachTerms_(coachCode), S = {};
  if (!rows_(T.kpiX).length) return out;
  rows_(T.kpiS).forEach(function (r) { if (r.coach === coachCode) S[r.item + '|' + r.term + '|' + r.point] = r; });
  ts.forEach(function (t) { kpiItems_(t).forEach(function (x) {
    var o = out[x.id] = out[x.id] || { sum: 0, n: 0, miss: 0 };
    kpiPoints_(x, t).forEach(function (p) { if (p.from > now || (from && p.to < from) || (to && p.from > to)) return;
      var r = S[x.id + '|' + t.code + '|' + p.k]; if (r && num_(r.v) !== null) { o.sum += Number(r.v); o.n++; } else if (p.to < now && !kpiOff_(coachCode, t, p)) o.miss++; }); }); });
  return out;
}
function kpiAdmin(code) {
  needAdmin_(code);
  return { base: KPI_DEFS.map(function (d) { return { key: d[0], name: d[1], w: Number(config_('kpiW_' + d[0])) || 0 }; }), when: KPI_WHEN,
           items: rows_(T.kpiX).map(function (x) { return { id: x.id, name: x.name, note: x.note, w: num_(x.w) || 0, when: x.when, weeks: norm_(x.weeks), term: x.term, program: x.program, active: x.active !== 'لا' }; }),
           terms: rows_(T.terms).filter(function (t) { return t.status !== 'مقفول'; }).map(function (t) { return { code: t.code, name: t.name, program: t.program, weeks: num_(t.weeks) || 0 }; }),
           programs: rows_(T.programs).map(function (p) { return { code: p.code, name: p.name }; }) };
}
function kpiWeights(code, ws) {
  var u = needAdmin_(code), n = 0; ws = ws || {};
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    KPI_DEFS.forEach(function (d) { if (ws[d[0]] === undefined) return; var v = num_(ws[d[0]]); if (v === null || v < 0 || v > 100) throw new Error('وزن «' + d[1] + '» من 0 لـ 100');
      var key = 'kpiW_' + d[0], old = Number(config_(key)) || 0; if (old === v) return; n++;
      var r = find_(T.config, function (x) { return x.key === key; }); if (r) setCell_(T.config, r._r, 'value', v); else append_(T.config, [{ key: key, value: v, note: (DEFAULT_CONFIG.filter(function (x) { return x[0] === key; })[0] || [])[2] || '' }]);
      audit_(u.name, T.config.name, key, 'القيمة', old, v); CACHE_ = {}; });
    return { changed: n };
  } finally { lock.releaseLock(); }
}
function kpiItemSave(code, d) {
  var u = needAdmin_(code); d = d || {};
  var name = norm_(d.name).slice(0, 80), w = num_(d.w), when = norm_(d.when), weeks = list_(d.weeks).map(Number);
  if (name.length < 2) throw new Error('اكتب اسم البند'); if (w === null || w < 0 || w > 100) throw new Error('الوزن من 0 لـ 100'); if (!KPI_WHEN[when]) throw new Error('اختار البند بيتسجل إمتى');
  if (when === 'weeks') { if (!weeks.length || weeks.some(function (x) { return !(x >= 1 && x <= 52 && Math.floor(x) === x); })) throw new Error('اكتب أرقام الأسابيع (زي 3, 7)'); weeks = weeks.filter(function (x, i, a) { return a.indexOf(x) === i; }).sort(function (a, b) { return a - b; }); } else weeks = [];
  var term = norm_(d.term), prog = norm_(d.program);
  if (term && !find_(T.terms, function (t) { return t.code === term; })) throw new Error('الترم مش موجود'); if (prog && !find_(T.programs, function (p) { return p.code === prog; })) throw new Error('البرنامج مش موجود');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var o = { name: name, note: norm_(d.note).slice(0, 300), w: w, when: when, weeks: weeks.join(', '), term: term, program: prog, active: d.active === false ? 'لا' : 'نعم' }, old = d.id ? find_(T.kpiX, function (x) { return x.id === norm_(d.id); }) : null;
    if (d.id && !old) throw new Error('البند مش موجود');
    if (find_(T.kpiX, function (x) { return x.name === name && x.active !== 'لا' && (!old || x.id !== old.id); })) throw new Error('فيه بند بنفس الاسم');
    if (old) { Object.keys(o).forEach(function (k) { if (norm_(old[k]) !== norm_(o[k])) audit_(u.name, T.kpiX.name, old.id, k, norm_(old[k]), norm_(o[k])); }); update_(T.kpiX, Object.assign({}, old, o)); return { id: old.id }; }
    o.id = nextRowId_(T.kpiX, 'K'); o.time = new Date(); o.byName = u.name; append_(T.kpiX, [o]); audit_(u.name, T.kpiX.name, o.id, 'إضافة', '', name + ' — ' + w + '% — ' + KPI_WHEN[when]);
    return { id: o.id };
  } finally { lock.releaseLock(); }
}
// المنسق: مواعيد البنود الإضافية ومين اتسجل له ومين لأ
function kpiTrack(code) {
  var u = need_(code); if (!canEvalCoach_(u)) throw new Error('KPIs المربين للمنسق والهيد والجودة والإدارة');
  var now = today_(), S = {}, out = [], live = liveTerms_(); rows_(T.kpiS).forEach(function (r) { S[r.item + '|' + r.term + '|' + r.point + '|' + r.coach] = r; });
  var by = {}; meetCoaches_(u).forEach(function (c) { if (c.code === u.code) return; coachTerms_(c.code).forEach(function (t) { (by[t.code] = by[t.code] || []).push({ code: c.code, name: c.name }); }); });
  Object.keys(by).forEach(function (tc) { var t = live[tc]; if (!t) return; var cs = by[tc];
    kpiItems_(t).forEach(function (x) { kpiPoints_(x, t).forEach(function (p) { if (p.from > now) return;
      var rows = cs.map(function (c) { var r = S[x.id + '|' + tc + '|' + p.k + '|' + c.code]; var o = { code: c.code, name: c.name, v: r && num_(r.v) !== null ? Number(r.v) : null, note: r ? r.note : '', by: r ? r.byName : '' }, off = o.v === null ? kpiOff_(c.code, t, p) : ''; if (off) o.off = off; return o; });
      out.push({ item: x.id, name: x.name, note: x.note, w: num_(x.w) || 0, term: tc, termName: t.name, point: p.k, label: p.l, now: p.to >= now, to: norm_(p.to), rows: rows, left: rows.filter(function (r) { return r.v === null && !r.off; }).length }); }); }); });
  out.sort(function (a, b) { return a.to < b.to ? 1 : a.to > b.to ? -1 : a.name < b.name ? -1 : 1; });
  return { list: out, vals: KPI_VALS, items: kpiItems_().length, admin: isAdmin_(u) };
}
function kpiMark(code, item, termCode, point, coachCode, v, note) {
  var u = need_(code); if (!canEvalCoach_(u)) throw new Error('KPIs المربين للمنسق والهيد والجودة والإدارة');
  coachCode = norm_(coachCode); if (coachCode === u.code) throw new Error('ما ينفعش تقيّم نفسك');
  var c = meetCoaches_(u).filter(function (x) { return x.code === coachCode; })[0]; if (!c) throw new Error('المربي ده مش في نطاقك');
  var t = coachTerms_(coachCode).filter(function (x) { return x.code === norm_(termCode); })[0]; if (!t) throw new Error('الترم ده مش حالي للمربي');
  var x = kpiItems_(t).filter(function (y) { return y.id === norm_(item); })[0]; if (!x) throw new Error('البند مش موجود أو متوقف');
  var p = kpiPoints_(x, t).filter(function (y) { return y.k === norm_(point); })[0]; if (!p || p.from > today_()) throw new Error('الميعاد ده لسه مجاش');
  v = v === null || v === '' || v === undefined ? '' : String(v); if (v !== '' && KPI_VALS[v] === undefined) throw new Error('اختار تم أو جزئي أو لأ');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var old = find_(T.kpiS, function (r) { return r.item === x.id && r.term === t.code && r.point === p.k && r.coach === coachCode; });
    var row = { time: new Date(), by: u.code, byName: u.name, item: x.id, term: t.code, point: p.k, date: p.from, coach: coachCode, coachName: c.name, v: v === '' ? '' : Number(v), note: norm_(note === undefined && old ? old.note : note).slice(0, 200) };
    if (old) { if (norm_(old.v) !== norm_(row.v)) audit_(u.name, T.kpiS.name, x.name + ' / ' + c.name + ' / ' + p.l, 'الدرجة', norm_(old.v), norm_(row.v)); row._r = old._r; update_(T.kpiS, row); } else append_(T.kpiS, [row]);
    return { status: 'ok' };
  } finally { lock.releaseLock(); }
}
API_FUNCS.kpiAdmin = kpiAdmin; API_FUNCS.kpiWeights = kpiWeights; API_FUNCS.kpiItemSave = kpiItemSave; API_FUNCS.kpiTrack = kpiTrack; API_FUNCS.kpiMark = kpiMark;

// ======================================================================
//   v7.2: 👤 مربي خارجي كبديل (مش مستخدم على السيستم)
//   - المنسق بيكتب اسمه من «المربي البديل» في صفحة المجموعة. الحلقة وساعاتها بتتحسب له باسمه، وبيتسجل اعتذار على مربي المجموعة.
//   - الحضور والدرجات بيسجّلها مربي المجموعة. وينفع يتحدد بعد ما الحلقة اتسجلت كمان.
//   - في المربين_البدلاء: coach = «XC:الاسم».
// ======================================================================
var EXT_ = 'XC:';
function isExt_(k) { return String(k).indexOf(EXT_) === 0; }
function extName_(k) { return isExt_(k) ? String(k).slice(EXT_.length) + ' (خارجي)' : ''; }
function extCoach_(k) {   // بيرجّع { code, name } بعد تنضيف الاسم
  var n = norm_(String(k).slice(EXT_.length)).replace(/[|~:]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (n.length < 3) throw new Error('اكتب اسم المربي الخارجي');
  var key = nameKey_(n);
  if (activeCoaches_().some(function (x) { return nameKey_(x.name) === key; })) throw new Error(n + ' متسجل على السيستم. اختاره من قايمة المربيين');
  var old = rows_(T.subs).filter(function (r) { return isExt_(r.coach) && nameKey_(String(r.coach).slice(EXT_.length)) === key; })[0];   // نفس الشخص بنفس الكتابة
  if (old) n = String(old.coach).slice(EXT_.length);
  return { code: EXT_ + n, name: n + ' (خارجي)' };
}
function extSubOf_(term, clsName, n) { return liveSubs_(term, clsName).filter(function (r) { return Number(r.session) === Number(n) && isExt_(r.coach); })[0] || null; }
(function () {
  var cs = API_FUNCS.classSubs, gs = API_FUNCS.getSession;
  API_FUNCS.classSubs = function () {
    var r = cs.apply(null, arguments); r.list.forEach(function (x) { if (isExt_(x.coach)) x.ext = true; });
    if (r.canAssign) { var seen = {}; r.exts = []; rows_(T.subs).forEach(function (s) { if (!isExt_(s.coach) || seen[s.coach]) return; seen[s.coach] = true; r.exts.push(String(s.coach).slice(EXT_.length)); }); }
    return r;
  };
  API_FUNCS.getSession = function () {
    var r = gs.apply(null, arguments), c = r && r.term ? classByName_(r.cls) : null;
    if (c && r.mode === 'أساسي' && r.session) { var x = extSubOf_(termByCode_(r.term.code), c.name, r.session.n); if (x) r.ext = String(x.coach).slice(EXT_.length); }
    return r;
  };
})();

// ======================================================================
//   v7.2: ⏱️ المدة العادية للحلقة (تينز 3 ساعات، دار 3.5) — لو خانة المدة في الترم فاضية. حلقة الجزئين بتتقسم عليهم.
// ======================================================================
OPS_CONFIG.push(['sessionHours', 0, 'المدة العادية للحلقة بالساعات (تينز 3، دار 3.5). بتتاخد لو خانة المدة في الترم فاضية. 0 = من غير مدة']);
function termHours_(h, days) {
  h = num_(h); if (h !== null) return h;
  var s = Number(cfg_('sessionHours')); return s > 0 ? Math.round(s / (days || 1) * 100) / 100 : null;
}

// ======================================================================
//   v7.2: 🏖️ إجازة — إلغاء حلقات كل المجموعات اللي ميعادها في فترة، مرة واحدة، وممكن ترجع
//   - في نطاق المنسق أو الإدارة. الحلقة المتسجلة أو المتوزعة على مربيين ما بتتلغيش.
// ======================================================================
function holidayNeed_(code) {
  var u = need_(code); if (!canAssignSub_(u) || isQualityOnly_(u)) throw new Error('الإجازات للمنسق والهيد والإدارة'); return u;
}
function holidayFind_(u, f, t) {
  var out = [];
  followClasses_(u).forEach(function (c) {
    var term = currentTerm_(c.program); if (!term || !term.start) return;
    sessionList_(term, c.name).forEach(function (s) {
      if (s.status === 'cancelled' || s.status === 'before') return;
      var d = schedDate_(term, c, s.n); if (!d || !inRange_(d, f, t)) return;
      out.push({ cls: c.name, branch: c.branch, term: term.code, n: s.n, lab: sLab_(term, s.n), date: norm_(d).slice(0, 10), noDay: !classDays_(c).length, exam: s.mid ? 'ميد' : s.final ? 'فاينال' : '',
                 why: s.status === 'done' ? 'اتسجلت خلاص' : splitRows_(term.code, c.name, s.n).length ? 'متوزعة على مربيين' : '' });
    });
  });
  return out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.cls < b.cls ? -1 : 1; });
}
function holidayRange_(from, to) {
  var f = parseDate_(norm_(from)), t = parseDate_(norm_(to || from));
  if (!f || !t || t < f) throw new Error('اختار أول وآخر يوم في الإجازة');
  if ((t - f) / 864e5 > 45) throw new Error('الإجازة أطول من 45 يوم. قسّمها');
  return [f, t];
}
function holidayPlan(code, from, to) { var u = holidayNeed_(code), r = holidayRange_(from, to); return { list: holidayFind_(u, r[0], r[1]) }; }
function holidaySave(code, from, to, reason, picks) {
  var u = holidayNeed_(code), r = holidayRange_(from, to); reason = norm_(reason).replace(/\s+/g, ' ').slice(0, 120);
  if (reason.length < 3) throw new Error('اكتب اسم الإجازة');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var want = {}, rows = []; (picks || []).forEach(function (p) { want[p.cls + '|' + Number(p.n)] = true; });
    holidayFind_(u, r[0], r[1]).forEach(function (x) { if (want[x.cls + '|' + x.n] && !x.why) rows.push({ term: x.term, session: x.n, cls: x.cls, reason: reason, by: u.name }); });
    if (!rows.length) throw new Error('اختار حلقة واحدة على الأقل');
    append_(T.cancelled, rows);
    audit_(u.name, T.cancelled.name, norm_(r[0]).slice(0, 10) + ' ← ' + norm_(r[1]).slice(0, 10), 'إجازة', '', reason + ' — ' + rows.length + ' حلقة');
    return { status: 'ok', count: rows.length, skipped: Object.keys(want).length - rows.length };
  } finally { lock.releaseLock(); }
}
function holidayRows_(u) {   // الحلقات الملغية في الترم الحالي لمجموعاته (الملغية لكل المجموعات مرة واحدة = صف من غير مجموعة: ما بتترجعش من هنا)
  var by = {}; followClasses_(u).forEach(function (c) { var t = currentTerm_(c.program); if (t) by[t.code + '|' + c.name] = { c: c, t: t }; });
  return rows_(T.cancelled).map(function (r) { var x = by[r.term + '|' + r.cls]; if (!x) return null; var n = Number(r.session), d = schedDate_(x.t, x.c, n);
    return { r: r._r, cls: r.cls, n: n, lab: sLab_(x.t, n), date: d ? norm_(d).slice(0, 10) : '', reason: r.reason, by: r.by }; }).filter(Boolean);
}
function holidayList(code) {
  var u = holidayNeed_(code), g = {}, out = [];
  holidayRows_(u).forEach(function (x) { var k = x.reason + '|' + x.by; if (!g[k]) out.push(g[k] = { reason: x.reason, by: x.by, items: [] }); g[k].items.push({ cls: x.cls, n: x.n, lab: x.lab, date: x.date }); });
  out.forEach(function (x) { x.items.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.cls < b.cls ? -1 : 1; }); x.from = x.items[0].date; x.to = x.items[x.items.length - 1].date; });
  return { list: out.sort(function (a, b) { return a.to < b.to ? 1 : -1; }) };
}
function holidayUndo(code, picks) {
  var u = holidayNeed_(code), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var want = {}; (picks || []).forEach(function (p) { want[p.cls + '|' + Number(p.n)] = true; });
    var hit = holidayRows_(u).filter(function (x) { return want[x.cls + '|' + x.n]; });
    if (!hit.length) throw new Error('الحلقات دي رجعت خلاص — حدّث الصفحة');
    delRows_(T.cancelled, hit.map(function (x) { return x.r; }));
    audit_(u.name, T.cancelled.name, hit.length + ' حلقة', 'رجوع حلقات ملغية', hit[0].reason, hit.map(function (x) { return x.cls + ' ح' + x.n; }).join('، ').slice(0, 400));
    return { status: 'ok', count: hit.length };
  } finally { lock.releaseLock(); }
}
API_FUNCS.holidayPlan = holidayPlan; API_FUNCS.holidaySave = holidaySave; API_FUNCS.holidayList = holidayList; API_FUNCS.holidayUndo = holidayUndo;

// ======================================================================
//   v7.3: 💬 رسالة جاهزة لكل مربي باللي ناقصه — المنسق بيبعتها من واتساب بنفسه (مفيش أرقام ولا أسامي أطفال فيها)
//   - حلقات ميعادها عدّى وما اتسجلتش (على اللي المفروض يسجّلها: البديل، أو اللي اتضموا عليه، أو مربي المجموعة)
//   - غياب مرتين ورا بعض لسه مفتوح • تقييم أو درجات امتحان ما اتسلّمتش
// ======================================================================
function coachNudges(code) {
  var u = need_(code); if (!canAssignSub_(u) || isQualityOnly_(u)) throw new Error('الصفحة دي للمنسق والهيد والإدارة');
  var box = nudgeBox_(followClasses_(u), u.code), list = Object.keys(box).map(function (k) { return box[k]; });
  list.sort(function (a, b) { return b.items.length - a.items.length || (a.name < b.name ? -1 : 1); });
  return { list: list };
}
// { كود المربي: { code, name, items } } — v8.0: لوحدها علشان الإشعارات بتستخدمها كمان
function nudgeBox_(cls, skip) {
  var users = usersByCode_(), now = today_(), box = {}, asm = rows_(T.asmt).map(asmtDef_).filter(function (a) { return a.status !== 'مقفول'; }), sent = {}, abs = {};
  rows_(T.asmtSubmit).forEach(function (s) { sent[s.asmt + '|' + s.cls] = true; });
  absRuns_(cls).forEach(function (x) { if (x.open && !x.over) abs[x.cls] = (abs[x.cls] || 0) + 1; });
  var put = function (who, it) { var x = users[who]; if (!x || x.active === 'لا' || who === skip) return; (box[who] = box[who] || { code: who, name: x.name, items: [] }).items.push(it); };
  cls.forEach(function (c) {
    var term = currentTerm_(c.program); if (!term || !term.start) return;
    var team = [c.coach, c.assistant].filter(function (x, i, a) { return x && a.indexOf(x) === i; }), days = classDays_(c).length, away = {}, subs = {};
    rows_(T.apol).forEach(function (r) { if (r.status !== 'ملغي' && r.term === term.code && r.cls === c.name && r.kind !== 'أونلاين بدل الحضور') away[Number(r.session) + '|' + r.coach] = true; });
    liveSubs_(term, c.name).forEach(function (r) { if (!isExt_(r.coach)) subs[Number(r.session)] = r.coach; });
    sessionList_(term, c.name).forEach(function (s) {
      if (s.status !== 'open') return;
      var d = schedDate_(term, c, s.n), sp = splitRows_(term.code, c.name, s.n), lab = sLab_(term, s.n);
      if (days ? startOfDay_(d) >= now : s.week >= weekNow_(term)) return;   // ميعادها لسه ما عدّاش
      var here = team.filter(function (x) { return !away[s.n + '|' + x]; });
      (sp.length ? sp.filter(function (r) { return r.status !== 'اتسجل'; }).map(function (r) { return r.coach; }) : subs[s.n] ? [subs[s.n]] : here.length ? here : team)
        .forEach(function (w) { put(w, { k: 'log', cls: c.name, n: s.n, lab: lab, date: days ? norm_(d).slice(0, 10) : '', as: sp.length ? 'ضم' : subs[s.n] ? 'بديل' : '' }); });
    });
    if (abs[c.name]) team.forEach(function (w) { put(w, { k: 'abs', cls: c.name, n: abs[c.name] }); });
    // v8.0: مهام ميعادها عدّى، والمنسق لسه ما راجعهاش والمربي ما قالش إنه بعتها
    if (c.coach) classLogRows_(term, c.name).forEach(function (lg) { var sent = jparse_(lg.coachSent, {}), late = tasks_().filter(function (t) { var d = taskDue_(lg, t[0]); return !taskVal_(lg, t[0]) && !sent[t[0]] && d && d < now && daysSince_(d) < 7; });
      if (late.length) put(c.coach, { k: 'task', cls: c.name, lab: sLab_(term, Number(lg.session)), what: late.map(function (t) { return t[1]; }) }); });
    asm.forEach(function (a) {
      if (a.program !== c.program || (a.term && a.term !== term.code) || (a.levels.length && a.levels.indexOf(c.level) === -1) || (a.classes.length && a.classes.indexOf(c.name) === -1) || sent[a.id + '|' + c.name]) return;
      var due = asmtDueFor_(a, c); if (!due) return;
      var from = due.session ? parseDate_(due.session) : addDays_(due.day, -3); if (now <= from && now <= due.day) return;   // الامتحان لسه ما اتعملش
      team.forEach(function (w) { put(w, { k: 'asmt', cls: c.name, name: a.name, due: norm_(due.day).slice(0, 10), late: now > due.day }); });
    });
    if (examOn_(c)) [['ميد', term.mid], ['فاينال', term.final]].forEach(function (e) {
      if (!e[1] || e[1] < term.startWeek || !examTpl_(c, e[0]).qMax) return;
      var last = schedDate_(term, c, e[1] * term.days); if (!last || startOfDay_(last) >= now) return;
      var got = {}; rows_(T.exams).forEach(function (r) { if (r.term === term.code && r.cls === c.name && r.exam === e[0]) got[r.student] = true; });
      var left = rosterAll_(term, c.name).filter(function (x) { return !got[x.code]; }).length; if (!left) return;
      var due = addDays_(last, Number(cfg_('examDays')) || 7);
      team.forEach(function (w) { put(w, { k: 'exam', cls: c.name, name: e[0], n: left, due: norm_(due).slice(0, 10), late: now > due }); });
    });
  });
  return box;
}
API_FUNCS.coachNudges = coachNudges;

// ======================================================================
//   v8.0: 🔔 الإشعارات — المربي: النيوزليتر (تاني يوم) ولينكات المراجعة (3 أيام) وتذكير الأهالي بالتسميع (5 أيام)، والحاجات المهمة.
//                      المنسق: الحاجات المهمة في مجموعاته.
//   - كل إشعار: { key, hot (مهم), icon, title, text, go (يفتح إيه), act (زرار «بعتها»), push: [{ s, at }], pt (كلام الموبايل لو text فيه أسامي) }
//   - at = الوقت اللي يتبعت فيه على الموبايل (0 = أول ما يظهر). الدالة المجدولة notify بتبعت كل (key + s) مرة واحدة بس.
//   - pt من غير أسامي أطفال ولا تفاصيل تنبيه، لأنه بيظهر على شاشة الموبايل وهي مقفولة.
// ======================================================================
OPS_CONFIG.push(['notify', 1, '🔔 الإشعارات: 1 = شغالة، 0 = مقفولة']);
OPS_CONFIG.push(['notifyHour', 11, '🔔 إشعار المهام (النيوزليتر واللينكات والتسميع) بيتبعت الساعة كام في يومه']);
function atHour_(d, h) { var x = startOfDay_(d); x.setHours(h); return x.getTime(); }
function dm_(d) { return d.getDate() + '/' + (d.getMonth() + 1); }
function dueWord_(d) { var n = Math.round((startOfDay_(d) - today_()) / 864e5); return n === 0 ? 'النهارده' : n === 1 ? 'بكرة' : n === -1 ? 'امبارح' : dayTxt_(d); }

function coachAlerts_(u, next) {
  var out = [], now = new Date(), nowD = today_(), H = Number(cfg_('notifyHour')) || 11, live = liveTerms_(), seen = {}, mine = [];
  var addC = function (c) { if (c && !seen[c.name] && clsShown_(c)) { seen[c.name] = true; mine.push(c); } };
  rows_(T.classes).forEach(function (c) { if (isClassCoach_(u, c) && currentTerm_(c.program)) addC(c); });
  var own = mine.slice(), subs = mySubs_(u), joins = myExtra(u.code_ || '') .joins;
  subs.forEach(function (s) { addC(classByName_(s.name)); }); joins.forEach(function (j) { addC(classByName_(j.cls)); });
  // 1) بديل أو أطفال من مجموعة تانية
  subs.forEach(function (s) { var c = classByName_(s.name), term = currentTerm_(c.program); if (!term) return; var d = schedDate_(term, c, s.session); if (d && startOfDay_(d) < nowD) return;
    out.push({ key: 'sub|' + s.name + '|' + s.session, hot: true, icon: '🔁', title: 'إنت بديل ' + (d ? dueWord_(d) : 'في حلقة'), text: s.name + ' • حلقة ' + sLab_(term, s.session) + (norm_(c.slot) ? ' • ' + norm_(c.slot) : '') + (s.reason ? ' • ' + s.reason : ''),
               go: { v: 'session', cls: s.name, n: s.session, sub: 1 }, push: [{ s: 'a', at: 0 }].concat(d ? [{ s: 'b', at: atHour_(d, 10) }] : []), pt: s.name + ' • حلقة ' + sLab_(term, s.session), d: d ? d.getTime() : 0 }); });
  joins.forEach(function (j) { out.push({ key: 'join|' + j.cls + '|' + j.session + '|' + j.into, hot: true, icon: '🤝', title: 'معاك أطفال من مجموعة تانية', text: j.cls + ' • حلقة ' + j.lab + ' • مع مجموعتك ' + j.into, go: { v: 'coach' }, push: [{ s: 'a', at: 0 }] }); });
  // 2) حلقات ما اتسجلتش، والميد والفاينال
  var box = nudgeBox_(mine)[u.code];
  (box ? box.items : []).forEach(function (i) {
    if (i.k === 'log') { var d = i.date ? parseDate_(i.date) : null, dl = d ? new Date(startOfDay_(d).getTime() + (24 + Number(config_('onTimeHours'))) * 36e5) : null, ok = dl && now <= dl;
      out.push({ key: 'log|' + i.cls + '|' + i.n, hot: true, icon: '📋', title: 'سجّل حلقة ' + i.lab + (ok ? ' قبل الساعة ' + (dl.getHours() % 12 || 12) + (dl.getHours() >= 12 ? ' الضهر' : ' الصبح') : ''), text: i.cls + (d ? ' • ' + dayTxt_(d) : '') + (ok ? '' : ' • عدّى ميعادها، سجّلها دلوقتي'),
                 go: { v: 'session', cls: i.cls, n: i.n, sub: i.as === 'بديل' ? 1 : 0 }, push: d ? [{ s: 'a', at: atHour_(addDays_(d, 1), 10) }, { s: 'b', at: atHour_(addDays_(d, 1), 18) }] : [], d: d ? d.getTime() : 0 }); }
    if (i.k === 'asmt' || i.k === 'exam') { var due = parseDate_(i.due), left = Math.round((due - nowD) / 864e5);
      out.push({ key: i.k + '|' + i.cls + '|' + i.name, hot: left <= 1, icon: '📝', title: i.k === 'asmt' ? i.name + ': لسه ما اتسلّمش' : 'درجات ال' + i.name + ' ناقصة ' + i.n, text: i.cls + ' • ' + (i.late ? 'الميعاد كان ' : 'آخر ميعاد ') + dueWord_(due), go: i.k === 'asmt' ? { v: 'asmt' } : { v: 'session', cls: i.cls, n: null, sub: 0 },
                 push: [{ s: 'a', at: atHour_(addDays_(due, -1), H) }, { s: 'b', at: atHour_(addDays_(due, 1), H) }], d: due.getTime() }); }
  });
  // 3) غياب مرتين ورا بعض
  absRuns_(own).forEach(function (x) { if (!x.open || x.over) return;
    out.push({ key: 'abs|' + x.cls + '|' + x.code + '|' + x.first, hot: true, icon: '📞', title: 'طفل غاب ' + (x.count === 2 ? 'مرتين' : x.count + ' مرات') + ' ورا بعض', text: x.name + ' • ' + x.cls + ' • كلّم الأهل من عند الفرونت ديسك', go: { v: 'abs' }, push: [{ s: 'a', at: 0 }], pt: x.cls + ' • كلّم الأهل من عند الفرونت ديسك' }); });
  // 4) تنبيه أو إنذار لسه ما اطّلعش عليه
  rows_(T.warns).forEach(function (w) { if (w.coach !== u.code || w.status === 'ملغي' || norm_(w.seen) || !live[w.term]) return;
    out.push({ key: 'warn|' + w.id, hot: true, icon: '⚠️', title: 'رسالة من ' + w.byName, text: w.level + ' • ' + w.reason, go: { v: 'warn' }, push: [{ s: 'a', at: 0 }], pt: 'افتح السيستم علشان تشوفها' }); });
  // 5) مهام بعد الحلقة: النيوزليتر، لينكات المراجعة، التذكير بالتسميع
  own.forEach(function (c) { if (c.coach !== u.code) return; var term = currentTerm_(c.program);
    classLogRows_(term, c.name).forEach(function (lg) { var sent = jparse_(lg.coachSent, {}), n = Number(lg.session);
      tasks_().forEach(function (t) { var v = taskVal_(lg, t[0]), due = taskDue_(lg, t[0]), say = [t[2].icon, t[2].say]; if (!due || sent[t[0]] && v !== NOT_DONE) return;
        var late = daysSince_(due); if (!v && due > nowD) { next.push({ icon: say[0], title: say[1], text: c.name + ' • حلقة ' + sLab_(term, n), when: dueWord_(due), d: due.getTime() }); return; }
        if (v === NOT_DONE ? late > 10 : v || late >= 7) return;
        out.push({ key: 'task|' + term.code + '|' + c.name + '|' + n + '|' + t[0], hot: late > 0, icon: say[0], title: say[1] + (late > 0 ? '' : ' النهارده'), text: c.name + ' • حلقة ' + sLab_(term, n) + (v === NOT_DONE ? ' • المنسق كتب إنها ما اتبعتش' : late > 0 ? ' • كان ميعادها ' + dueWord_(due) : ''),
                   act: { cls: c.name, n: n, k: t[0] }, push: [{ s: 'a', at: atHour_(due, H) }, { s: 'b', at: atHour_(addDays_(due, 1), H) }], tk: t[0], d: due.getTime() }); }); }); });
  // 6) دار: تقرير الضعاف في الأسبوع 3
  if (Number(cfg_('weakReport'))) own.forEach(function (c) { if (c.coach !== u.code) return; var term = currentTerm_(c.program), w = weekNow_(term); if (w !== 3) return;
    if (rows_(T.case_weak).some(function (r) { return r.cls === c.name && asDate_(r.time) >= term.start; })) return;
    out.push({ key: 'weak|' + term.code + '|' + c.name, hot: false, icon: '📉', title: 'الأسبوع ده تقرير الضعاف', text: c.name + ' • لو عندك طفل محتاج متابعة اكتب تقريره', go: { v: 'weak' }, push: [{ s: 'a', at: 0 }] }); });
  return out;
}

function coordAlerts_(u) {
  var out = [], now = new Date(), nowD = today_(), cls = followClasses_(u), users = usersByCode_(), H = Number(cfg_('notifyHour')) || 11, box = nudgeBox_(cls), got = {};
  Object.keys(box).forEach(function (k) { box[k].items.forEach(function (i) {
    if (i.k === 'log' && i.date) { var d = parseDate_(i.date), dl = startOfDay_(d).getTime() + (24 + Number(config_('onTimeHours'))) * 36e5; if (now.getTime() <= dl) return;
      var key = 'clog|' + i.cls + '|' + i.n; if (got[key]) return; got[key] = true;
      out.push({ key: key, hot: true, icon: '📋', title: 'حلقة عدّى ميعادها وما اتسجلتش', text: i.cls + ' • حلقة ' + i.lab + ' (' + dm_(d) + ') • ' + box[k].name, go: { v: 'class', cls: i.cls }, push: [{ s: 'a', at: atHour_(addDays_(d, 1), 15) }], d: d.getTime() }); }
    if ((i.k === 'asmt' || i.k === 'exam') && i.late) { var due = parseDate_(i.due), k2 = 'c' + i.k + '|' + i.cls + '|' + i.name; if (got[k2]) return; got[k2] = true;
      out.push({ key: k2, hot: true, icon: '📝', title: 'درجات اتأخرت: ' + i.name, text: i.cls + ' • ' + box[k].name + ' • الميعاد كان ' + dueWord_(due), go: { v: i.k === 'asmt' ? 'asmt' : 'class', cls: i.cls }, push: [{ s: 'a', at: atHour_(addDays_(due, 1), H) }], d: due.getTime() }); } }); });
  absRuns_(cls).forEach(function (x) { if (!x.open || x.over || x.told && !x.told.more) return;
    out.push({ key: 'cabs|' + x.cls + '|' + x.code + '|' + x.first, hot: true, icon: '📞', title: 'طفل غاب ' + (x.count === 2 ? 'مرتين' : x.count + ' مرات') + ' ورا بعض', text: x.name + ' • ' + x.cls + ' • ' + x.coaches.join('، '), go: { v: 'follow' }, push: [{ s: 'a', at: 0 }], pt: x.cls + ' • ' + x.coaches.join('، ') }); });
  if (canViewKind_(u, 'complaint')) rows_(T.case_complaint).forEach(function (r) { if (r.status !== OPEN || !scopeOk_(u, r)) return; var due = asDate_(r.due); if (!due || startOfDay_(due) > nowD) return; var late = daysSince_(due);
    out.push({ key: 'comp|' + r.id + '|' + norm_(r.due).slice(0, 10), hot: true, icon: '📣', title: 'شكوى ' + r.id + ': المتابعة ' + (late > 0 ? 'اتأخرت' : 'النهارده'), text: r.subjectName + (r.cls ? ' • ' + r.cls : ''), go: { v: 'complaints' }, push: [{ s: 'a', at: atHour_(due, H) }], pt: r.cls || 'افتح السيستم علشان تشوفها', d: due.getTime() }); });
  var names = {}; cls.forEach(function (c) { var t = currentTerm_(c.program); if (t) names[c.name] = t.code; });
  var pend = rows_(T.enroll).filter(function (e) { return e.status === PENDING && names[e.cls] === e.term; });
  pend.forEach(function (e) { out.push({ key: 'pend|' + e.term + '|' + e.cls + '|' + e.student, hot: false, icon: '🆕', title: 'طالب مستني تأكيدك', text: e.studentName + ' • ' + e.cls, go: { v: 'class', cls: e.cls }, push: [{ s: 'a', at: 0 }], pt: e.cls }); });
  var p = planTodo(u.code_);
  if (p.noCoach) out.push({ key: 'nocoach|' + p.noCoach, hot: true, icon: '👤', title: p.noCoach === 1 ? 'مجموعة من غير مربي' : 'مجموعات من غير مربي: ' + p.noCoach, text: 'حدد المربي من «🛎️ التسجيل والمجموعات»', go: { v: 'desk' }, push: [{ s: 'a', at: 0 }] });
  if (p.ask) out.push({ key: 'ask|' + p.ask + '|' + p.term, hot: false, icon: '💡', title: p.ask === 1 ? 'اقتراح مجموعة مستني ردك' : 'اقتراحات مجموعات: ' + p.ask, text: 'من الفرونت ديسك', go: { v: 'desk' }, push: [{ s: 'a', at: 0 }] });
  if (p.next && !p.next.small && p.next.left) { var st = new Date(p.next.at), in_ = Math.round((startOfDay_(st) - nowD) / 864e5);
    if (in_ <= 14) out.push({ key: 'next|' + p.next.code, hot: in_ <= 7, icon: '🗓️', title: p.next.name + ' بيبدأ ' + dueWord_(st), text: 'لسه ' + p.next.left + ' من ' + p.next.all + ' طفل من غير مجموعة', go: { v: 'desk' }, push: [{ s: 'a', at: atHour_(addDays_(st, -7), H) }, { s: 'b', at: atHour_(addDays_(st, -2), H) }], d: st.getTime() }); }
  // المراجعة بتتأخر عادي: بتظهر في الجرس بس، من غير إشعار على الموبايل
  var wait = 0, first = ''; cls.forEach(function (c) { var t = currentTerm_(c.program); if (t) classLogRows_(t, c.name).forEach(function (lg) { if (taskWait_(lg).some(function (k) { return daysSince_(taskDue_(lg, k[0])) >= 2; })) { wait++; first = first || c.name; } }); });
  if (wait) out.push({ key: 'rev|' + wait, hot: false, icon: '✅', title: 'مهام مستنية مراجعتك: ' + (wait === 1 ? 'حلقة' : wait === 2 ? 'حلقتين' : wait + (wait > 10 ? ' حلقة' : ' حلقات')), text: 'النيوزليتر، لينكات المراجعة، والتذكير بالتسميع', go: wait === 1 ? { v: 'class', cls: first } : { v: 'follow' }, push: [] });
  return out;
}
function myAlerts(code) {
  var u = need_(code), coach = has_(u, [ROLES.coach]), coord = has_(u, [ROLES.coord]) || isAdmin_(u), more = has_(u, [ROLES.desk, R_.quranHead, R_.quranCoord]), top = !coord && has_(u, [ROLES.gm, ROLES.academic]), on = !!Number(cfg_('notify')); u.code_ = code;
  var next = [], list = !on ? [] : (coach ? coachAlerts_(u, next) : []).concat(coord ? coordAlerts_(u) : [], coach || coord || more ? leadAlerts_(u) : [], coach || coord || more || top ? v85Alerts_(u, coach, coord) : []);
  if (coach && coord) { var c = {}; list.forEach(function (x) { if (/^(log|asmt|exam|abs)\|/.test(x.key)) c['c' + x.key] = true; }); list = list.filter(function (x) { return !c[x.key]; }); }   // نفس الحاجة ما تتكررش لو هو المربي والمنسق
  list.sort(function (a, b) { return (b.hot ? 1 : 0) - (a.hot ? 1 : 0) || (a.d || 9e15) - (b.d || 9e15); });
  next.sort(function (a, b) { return a.d - b.d; });
  return { on: on && (coach || coord || more && rows_(T.leads).length > 0 || (more || top) && list.length > 0), coach: coach, list: list, next: next.slice(0, 6) };
}
API_FUNCS.myAlerts = myAlerts;
// لدالة الإشعارات notify بس (مش متاحة من البوابة): مين صاحب الكود، والإشعارات اللي وقتها جه لكل مشترك
function pushWho_(code) { return need_(code).code; }
function pushDue_(codes) {
  var now = Date.now(), out = {}, by = {}; rows_(T.users).forEach(function (r) { by[norm_(r.code)] = r; });
  codes.forEach(function (c) { var r = by[c], l = []; if (!r || r.active === 'لا') { out[c] = null; return; }   // حساب اتقفل: الاشتراك يتمسح
    var al; try { al = myAlerts(loginKey_(r)).list; } catch (e) { out['!'] = String(e && e.message || e); out[c] = l; return; }   // عطل في حساب واحد ما يوقفش إشعارات الباقي ('!' بتتسجل في الأخطاء)
    al.forEach(function (x) { x.push.forEach(function (p) { if (p.at > now || p.at && now - p.at > 20 * 36e5) return; l.push({ k: x.key + '#' + p.s, t: x.icon + ' ' + x.title, b: x.pt || x.text, hot: x.hot ? 1 : 0 }); }); });
    out[c] = l; });
  return out;
}

// المربي: «✅ بعتها» — بتوقف التذكير، وبتظهر للمنسق جنب المهمة (المنسق هو اللي بيعتمد)
function taskSent(code, clsName, n, key, undo) {
  var u = need_(code), c = classByName_(clsName); if (!c || !isClassCoach_(u, c)) throw new Error('المجموعة دي مش ضمن مجموعاتك');
  if (!task_(key)) throw new Error('المهمة دي مش موجودة');
  var term = currentTerm_(c.program); if (!term) throw new Error(noTermMsg_(c.program));
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var lg = find_(T.classLog, function (r) { return r.term === term.code && r.cls === c.name && Number(r.session) === Number(n); });
    if (!lg) throw new Error('الحلقة دي لسه ما اتسجلتش');
    var s = jparse_(lg.coachSent, {}); if (undo) delete s[key]; else if (!s[key] || lg[key] === NOT_DONE) s[key] = norm_(today_()).slice(0, 10);
    if (lg[key] === NOT_DONE && !undo) lg[key] = '';   // المنسق كان كاتب «ما اتبعتش»: ترجع له يراجعها
    lg.coachSent = JSON.stringify(s); update_(T.classLog, lg);
  } finally { lock.releaseLock(); }
  return { status: 'ok' };
}
API_FUNCS.taskSent = taskSent;

// ======================================================================
//   v7.3: ✅ «الكل تم» في بنود الـ KPI الإضافية — والمربي اللي ما كانش عنده حلقة في الأسبوع ده ما بيتسجلوش حاجة
// ======================================================================
// الأسبوع ده المربي كان نازل؟ '' = أيوه • 'اعتذر' • 'مفيش حلقة' (ملغية أو قبل السيستم)
function kpiOff_(coachCode, term, p) {
  if (p.k.charAt(0) !== 'W') return '';
  var all = 0, off = 0;
  coachClasses_(coachCode).forEach(function (c) { if (c.program !== term.program) return;
    sessionList_(term, c.name).forEach(function (s) { if (s.week !== p.w || s.status === 'cancelled' || s.status === 'before') return; all++;
      if (rows_(T.apol).some(function (r) { return r.status !== 'ملغي' && r.term === term.code && r.cls === c.name && Number(r.session) === s.n && r.coach === coachCode; })) off++; }); });
  return !all ? 'مفيش حلقة' : off === all ? 'اعتذر' : '';
}
function kpiMarkAll(code, item, termCode, point) {
  var u = need_(code); if (!canEvalCoach_(u)) throw new Error('KPIs المربين للمنسق والهيد والجودة والإدارة');
  var card = kpiTrack(code).list.filter(function (x) { return x.item === norm_(item) && x.term === norm_(termCode) && x.point === norm_(point); })[0];
  if (!card) throw new Error('البند ده ما بقاش موجود — حدّث الصفحة');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var have = {}; rows_(T.kpiS).forEach(function (r) { if (r.item === card.item && r.term === card.term && r.point === card.point) have[r.coach] = r; });
    var add = [], t = termByCode_(card.term), x = find_(T.kpiX, function (r) { return r.id === card.item; }), p = kpiPoints_(x, t).filter(function (q) { return q.k === card.point; })[0];
    card.rows.forEach(function (c) { var old = have[c.code]; if (c.off || (old && num_(old.v) !== null)) return;
      if (old) { old.v = 100; old.by = u.code; old.byName = u.name; old.time = new Date(); update_(T.kpiS, old); }
      else add.push({ time: new Date(), by: u.code, byName: u.name, item: x.id, term: t.code, point: p.k, date: p.from, coach: c.code, coachName: c.name, v: 100, note: '' }); });
    if (add.length) append_(T.kpiS, add);
    return { status: 'ok', count: add.length };
  } finally { lock.releaseLock(); }
}
API_FUNCS.kpiMarkAll = kpiMarkAll;

// ======================================================================
//   v7.4: 🏫 فتح المجموعات والتسكين — شغل مشترك بين الفرونت ديسك والمنسق
//   - المنسق بيحدد «متاح يتفتح»: المستوى واليوم والميعاد والفرع. الفرونت ديسك بيفتح منه على طول.
//   - الفرونت ديسك يقترح مجموعة مش في المتاح. المنسق يوافق (فبتتفتح) أو يرفض بسبب.
//   - المربي بيحدده المنسق بس. الاتنين بيسجّلوا الأطفال ويسكّنوهم. الفلوس للفرونت ديسك والإدارة بس.
// ======================================================================
T.slots = { name: 'خطة_المجموعات', cols: [['id', 'الرقم'], ['time', 'وقت الإضافة'], ['by', 'كود اللي ضاف'], ['byName', 'اللي ضاف'], ['term', 'الترم'], ['branch', 'الفرع'], ['level', 'المستوى'],
            ['day', 'اليوم'], ['slot', 'الميعاد'], ['gender', 'بنين / بنات / مختلط'], ['capacity', 'السعة'], ['kids', 'عدد المهتمين'], ['note', 'ملاحظة'], ['from', 'جه من'], ['status', 'الحالة'],
            ['cls', 'المجموعة اللي اتفتحت'], ['decidedBy', 'اللي قرر'], ['decidedAt', 'وقت القرار'], ['reason', 'سبب الرفض']] };
var SL_OPEN_ = 'متاحة', SL_ASK_ = 'مقترحة', SL_DONE_ = 'اتفتحت', SL_NO_ = 'مرفوضة', SL_OFF_ = 'ملغية', SL_PLAN_ = 'المنسق', SL_DESK_ = 'الفرونت ديسك';
function canPlan_(u) { return canAssignSub_(u) && !isQualityOnly_(u); }
function deskTab_(u) { return deskOn_() && (canDeskView_(u) || canPlan_(u)); }
function needDeskTab_(code, edit) {   // الجزء المشترك (من غير فلوس)
  var u = need_(code);
  if (!deskOn_()) throw new Error('الفرونت ديسك مش شغال');
  if (!(edit ? has_(u, DESK_EDIT) || canPlan_(u) : deskTab_(u))) throw new Error('ده للفرونت ديسك والمنسق');
  return u;
}
function deskScope_(u, branch, program) { var p = programOf_(program); return deskBranchOk_(u, branch) && (isAdmin_(u) || !u.section.length || !p || u.section.indexOf(p.section) !== -1); }
function deskBy_(u) { return u.name + (canPlan_(u) ? '' : ' (فرونت ديسك)'); }
function termLevels_(term) { var s = programOf_(term.program).section; return rows_(T.levels).filter(function (l) { return l.section === s; }).map(function (l) { return l.name; }); }
function liveTerm_(code) { var t = termByCode_(norm_(code)); if (!t || (t.status !== 'حالي' && t.status !== 'قادم')) throw new Error('اختار ترم حالي أو قادم'); return t; }
function cleanName_(s) { return norm_(s).replace(/:/g, '.').replace(/[|,،;؛~]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); }
// اسم مقترح للمجموعة: تينز «T1_السبت_بنات07»، ودار «أول – السبت 9.00 – أكتوبر»
function suggestName_(r, taken) {
  var term = termByCode_(r.term), sec = programOf_(term.program).section, have = {}; rows_(T.classes).forEach(function (c) { have[c.name] = true; }); Object.keys(taken || {}).forEach(function (k) { have[k] = true; });
  // v7.7: مجموعات البرنامج الصغير بتبدأ باسمه (رمضان_T1_بنات01). أيام كتير ما بتتكتبش في الاسم (ظاهرة تحته)
  var sm = term.small ? cleanName_(programOf_(term.program).name).replace(/^(ال)?برنامج\s+/, '').replace(/_/g, ' ') : '', dn = term.days > 1 && !term.parts ? '' : cleanName_(String(r.day).replace(/\s*\+\s*/g, ' و'));
  if (sec === 'teens') {
    var y = (sm ? sm + '_' : '') + 'T' + (termLevels_(term).indexOf(r.level) + 1 || 1), g = norm_(r.gender) && r.gender !== 'مختلط' ? r.gender : 'مختلط', mx = 0;
    Object.keys(have).forEach(function (n) { var m = n.match(/_([^_\d]+)(\d+)$/); if (n.indexOf(y + '_') === 0 && m && m[1] === g) mx = Math.max(mx, Number(m[2])); });
    return y + '_' + (dn ? dn + '_' : '') + g + ('0' + (mx + 1)).slice(-2);
  }
  var b = find_(T.branches, function (x) { return x.code === r.branch; }), base = cleanName_((sm ? sm + ' – ' : '') + r.level + (dn ? ' – ' + dn : '') + (norm_(r.slot) ? ' ' + r.slot : '') + (norm_(r.gender) && r.gender !== 'مختلط' ? ' ' + r.gender : '') + ' – ' + (b ? b.name : r.branch));
  if (!have[base]) return base; for (var i = 2; ; i++) if (!have[base + ' ' + i]) return base + ' ' + i;
}
function shareDay_(a, b) { var x = classDays_({ day: a }), y = classDays_({ day: b }); return x.some(function (d) { return y.indexOf(d) !== -1; }); }
function slotKey_(s) { return norm_(s).replace(/\s+/g, ''); }
// المجموعات الشغالة في الترم: فيها أطفال متسجلين، أو اتفتحت له من الخطة (المجموعة ممكن تفضل من ترم لترم)
function classesIn_(term) {
  var on = {}; rows_(T.enroll).forEach(function (e) { if (e.term === term.code && (e.status === ENROLLED || e.status === PENDING)) on[e.cls] = true; });
  rows_(T.slots).forEach(function (r) { if (r.term === term.code && r.status === SL_DONE_) on[r.cls] = true; }); return on;
}
// v7.7: ومعاها مجموعات البرامج التانية اللي في نفس الفترة (برنامج رمضان جنب الترم الأساسي)، علشان نعرف مين مشغول إمتى
function classesNear_(term) {
  var on = classesIn_(term), end = function (t) { return t.start ? addDays_(t.start, t.weeks * 7) : null; }, a = term.start, b = end(term);
  rows_(T.terms).forEach(function (r) {
    if (r.code === term.code || (r.status !== 'حالي' && r.status !== 'قادم')) return;
    var x = termInfo_(r); if (a && x.start && (x.start >= b || a >= end(x))) return;
    Object.keys(classesIn_(x)).forEach(function (k) { on[k] = true; });
  });
  return on;
}
// مجموعة للترم الجاي ولسه مالهاش أطفال في الترم الحالي (بتظهر للمربي بميعادها)
function soonTerm_(c, term) {
  if (term && classesIn_(term)[c.name]) return '';
  var t = rows_(T.terms).filter(function (x) { return x.status === 'قادم' && x.program === c.program; }).map(termInfo_).filter(function (x) { return classesIn_(x)[c.name]; })[0]; return t ? t.name : '';
}
// v7.6: مجموعة شغلها كله في ترم خلص: اسم الترم ده
function pastTerm_(c) {
  var use = clsUse_()[c.name] || {}, ts = rows_(T.terms).filter(function (t) { return use[t.code]; });
  if (ts.some(function (t) { return t.status !== 'مقفول'; })) return ''; var l = lastClosed_(ts); return l ? l.name : '';
}
function clsPast_(c) { return pastTerm_(c); }
// مجموعة تانية لنفس المربي في نفس اليوم والميعاد (لو ميعاد أي واحدة فاضي = ممكن يتعارضوا)
function coachClash_(coach, c, on) {
  return coachClasses_(coach).filter(function (x) { return x.name !== c.name && on[x.name] && shareDay_(x.day, c.day) && (!slotKey_(x.slot) || !slotKey_(c.slot) || slotKey_(x.slot) === slotKey_(c.slot)); })[0] || null;
}
function needCoachUser_(k) { k = norm_(k); var x = find_(T.users, function (y) { return y.code === k && y.active !== 'لا' && list_(y.roles).indexOf(ROLES.coach) !== -1; }); if (!x) throw new Error('اختار المربي'); return x; }
function slotCheck_(u, d) {
  var term = liveTerm_(d.term), branch = norm_(d.branch), day = norm_(d.day), lv = norm_(d.level), g = norm_(d.gender), cap = num_(d.capacity), kids = num_(d.kids);
  if (!find_(T.branches, function (b) { return b.code === branch; }) || !deskScope_(u, branch, term.program)) throw new Error('اختار الفرع');
  if (termLevels_(term).indexOf(lv) === -1) throw new Error('اختار المستوى');
  day = dayFix_(term, day);   // v7.7
  if (g && ['بنين', 'بنات', 'مختلط'].indexOf(g) === -1) throw new Error('اختار بنين أو بنات أو مختلط');
  if (cap !== null && !(cap >= 1 && cap <= 60)) throw new Error('السعة من 1 لـ 60');
  return { term: term.code, branch: branch, level: lv, day: day, slot: norm_(d.slot).slice(0, 30), gender: g, capacity: cap === null ? '' : cap, kids: kids > 0 ? kids : '', note: norm_(d.note).slice(0, 200) };
}
function slotSave(code, d) {   // المنسق: «متاحة» (ممكن كذا مجموعة مرة واحدة) • الفرونت ديسك: «مقترحة»
  var u = needDeskTab_(code, true), plan = canPlan_(u), o = slotCheck_(u, d || {}), n = plan ? num_(d.count) || 1 : 1; if (!(n >= 1 && n <= 10)) throw new Error('العدد من 1 لـ 10');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    if (!plan) {
      var same = rows_(T.slots).filter(function (r) { return r.term === o.term && r.branch === o.branch && r.level === o.level && r.day === o.day && slotKey_(r.slot) === slotKey_(o.slot) && (!r.gender || !o.gender || r.gender === o.gender); });
      if (same.some(function (r) { return r.status === SL_OPEN_; })) throw new Error('المجموعة دي متاحة خلاص. افتحها من «متاح يتفتح»');
      if (same.some(function (r) { return r.status === SL_ASK_; })) throw new Error('فيه اقتراح زيه مستني المنسق');
    }
    var k = Number(nextRowId_(T.slots, 'M').slice(1)), rows = [];
    for (var i = 0; i < n; i++) rows.push(Object.assign({ id: 'M' + (k + i), time: new Date(), by: u.code, byName: u.name, from: plan ? SL_PLAN_ : SL_DESK_, status: plan ? SL_OPEN_ : SL_ASK_, cls: '', decidedBy: '', decidedAt: '', reason: '' }, o));
    append_(T.slots, rows);
    audit_(u.name, T.slots.name, rows[0].id, plan ? 'متاح يتفتح' : 'اقتراح', '', o.level + ' • ' + o.day + (o.slot ? ' ' + o.slot : '') + ' • ' + o.branch + (n > 1 ? ' × ' + n : ''));
    return { status: 'ok', id: rows[0].id, count: n, asked: !plan };
  } finally { lock.releaseLock(); }
}
function slotRow_(id) { var r = find_(T.slots, function (x) { return x.id === norm_(id); }); if (!r) throw new Error('مش موجودة — حدّث الصفحة'); return r; }
function slotGate_(u, r) { var t = liveTerm_(r.term); if (!deskScope_(u, r.branch, t.program)) throw new Error('المجموعة دي مش ضمن صلاحياتك'); return t; }
// فتح مجموعة من «متاح يتفتح»، أو موافقة المنسق على اقتراح. المربي من المنسق بس (وممكن يتحدد بعدين).
function slotOpen(code, id, d) {
  var u = needDeskTab_(code, true), plan = canPlan_(u); d = d || {};
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var r = slotRow_(id), term = slotGate_(u, r);
    if (r.status === SL_ASK_ && !plan) throw new Error('الاقتراح مستني موافقة المنسق');
    if (r.status !== SL_OPEN_ && r.status !== SL_ASK_) throw new Error(r.status === SL_DONE_ ? 'اتفتحت خلاص: ' + r.cls : 'ما بقتش متاحة');
    r.day = dayFix_(term, r.day);   // v7.7: عدد حلقات الأسبوع اتغيّر بعد ما اتكتبت الخطة
    var name = cleanName_(d.name) || suggestName_(r); if (name.length < 2) throw new Error('اكتب اسم المجموعة'); if (classByName_(name)) throw new Error('الاسم ده مستخدم لمجموعة تانية');
    var row = { name: name, branch: r.branch, program: term.program, level: r.level, coach: '', assistant: '', day: r.day, slot: r.slot, capacity: r.capacity, gender: r.gender, waGroup: norm_(d.wa).slice(0, 200) };
    if (plan && norm_(d.coach)) { row.coach = needCoachUser_(d.coach).code; var cl = coachClash_(row.coach, row, classesNear_(term)); if (cl && !d.force) return { warn: 'المربي عنده ' + cl.name + ' في نفس اليوم' + (slotKey_(cl.slot) && slotKey_(row.slot) ? ' والميعاد' : '') }; }
    append_(T.classes, [row]);
    var asked = r.status === SL_ASK_; r.status = SL_DONE_; r.cls = name; r.decidedBy = u.name; r.decidedAt = new Date(); update_(T.slots, r);
    audit_(u.name, 'المجموعات', name, 'إنشاء', '', (asked ? 'موافقة على اقتراح ' + r.byName : 'من المتاح') + ' (' + r.id + ')');
    return { status: 'ok', cls: name, coach: !!row.coach };
  } finally { lock.releaseLock(); }
}
function slotReject(code, id, reason) {
  var u = needDeskTab_(code, true); if (!canPlan_(u)) throw new Error('الرفض للمنسق'); reason = norm_(reason).slice(0, 200); if (reason.length < 3) throw new Error('اكتب سبب الرفض للفرونت ديسك');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { CACHE_ = {}; var r = slotRow_(id); slotGate_(u, r); if (r.status !== SL_ASK_) throw new Error('الاقتراح ده اتقرر فيه خلاص');
    r.status = SL_NO_; r.reason = reason; r.decidedBy = u.name; r.decidedAt = new Date(); update_(T.slots, r); audit_(u.name, T.slots.name, r.id, 'رفض', r.level + ' • ' + r.day, reason); return { status: 'ok' };
  } finally { lock.releaseLock(); }
}
function slotCancel(code, id) {   // المنسق يلغي المتاح • صاحب الاقتراح يسحبه
  var u = needDeskTab_(code, true), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { CACHE_ = {}; var r = slotRow_(id); slotGate_(u, r);
    if (r.status === SL_OPEN_ ? !canPlan_(u) : !(r.status === SL_ASK_ && (canPlan_(u) || r.by === u.code))) throw new Error(r.status === SL_OPEN_ ? 'المتاح بيلغيه المنسق' : 'ما ينفعش تتلغي');
    r.status = SL_OFF_; r.decidedBy = u.name; r.decidedAt = new Date(); update_(T.slots, r); audit_(u.name, T.slots.name, r.id, 'إلغاء', r.level + ' • ' + r.day, ''); return { status: 'ok' };
  } finally { lock.releaseLock(); }
}
function classAssign(code, termCode, clsName, coach, force) {
  var u = needDeskTab_(code, true); if (!canPlan_(u)) throw new Error('المربي بيحدده المنسق');
  var x = needCoachUser_(coach), term = liveTerm_(termCode), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { CACHE_ = {}; var c = classByName_(clsName); if (!c) throw new Error('المجموعة مش موجودة'); if (!inScope_(u, c)) throw new Error('المجموعة دي مش ضمن صلاحياتك');
    if (x.code === norm_(c.assistant)) throw new Error('ده الكو-كوتش في نفس المجموعة'); if (x.code === norm_(c.coach)) return { status: 'ok', same: true };
    var cl = coachClash_(x.code, c, classesNear_(term)); if (cl && !force) return { warn: x.name + ' عنده ' + cl.name + ' في نفس اليوم' + (slotKey_(cl.slot) && slotKey_(c.slot) ? ' والميعاد' : '') };
    audit_(u.name, 'المجموعات', c.name, 'coach', norm_(c.coach), x.code); setCell_(T.classes, c._r, 'coach', x.code);
    return { status: 'ok' };
  } finally { lock.releaseLock(); }
}
// تعديل مجموعة: السعة وبنين/بنات ولينك الواتساب للاتنين. المستوى واليوم والميعاد للمنسق.
function deskClassSave(code, d) {
  var u = needDeskTab_(code, true), lock = LockService.getScriptLock(); lock.waitLock(20000); d = d || {};
  try { CACHE_ = {}; var c = classByName_(d.name); if (!c) throw new Error('المجموعة مش موجودة'); if (!deskScope_(u, c.branch, c.program)) throw new Error('المجموعة دي مش ضمن صلاحياتك');
    var cap = num_(d.capacity), next = { capacity: cap === null ? '' : cap, gender: norm_(d.gender), waGroup: norm_(d.waGroup).slice(0, 200) };
    if (cap !== null && !(cap >= 1 && cap <= 60)) throw new Error('السعة من 1 لـ 60');
    if (canPlan_(u)) { next.level = norm_(d.level); next.day = norm_(d.day); next.slot = norm_(d.slot).slice(0, 30); if (!next.level || !next.day) throw new Error('اختار المستوى واليوم'); if (next.day !== norm_(c.day)) next.day = dayFix_(progPlan_(c.program), next.day); }
    Object.keys(next).forEach(function (k) { if (norm_(c[k]) === norm_(next[k])) return; audit_(u.name, 'المجموعات', c.name, k, norm_(c[k]), norm_(next[k])); setCell_(T.classes, c._r, k, next[k]); });
    return { status: 'ok' };
  } finally { lock.releaseLock(); }
}
function classDrop(code, clsName) {   // مجموعة اتفتحت بالغلط: لو مفيهاش ولا طفل ولا حلقة
  var u = needDeskTab_(code, true), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { CACHE_ = {}; var c = classByName_(clsName); if (!c) throw new Error('المجموعة مش موجودة'); if (!deskScope_(u, c.branch, c.program)) throw new Error('المجموعة دي مش ضمن صلاحياتك');
    var r = rows_(T.slots).filter(function (x) { return x.cls === c.name && x.status === SL_DONE_; }).pop();
    if (!canPlan_(u) && (!r || norm_(c.coach))) throw new Error('المجموعة دي بيمسحها المنسق');
    if (rows_(T.enroll).some(function (e) { return e.cls === c.name; })) throw new Error('فيها أطفال متسجلين، فمش هينفع تتمسح');
    if (rows_(T.classLog).some(function (l) { return l.cls === c.name; })) throw new Error('فيها حلقات متسجلة، فمش هينفع تتمسح');
    delRows_(T.classes, [c._r]); if (r) { r.status = r.from === SL_PLAN_ ? SL_OPEN_ : SL_OFF_; r.cls = ''; update_(T.slots, r); }
    audit_(u.name, 'المجموعات', c.name, 'مسح', c.level + ' • ' + c.day, ''); return { status: 'ok', back: !!r && r.status === SL_OPEN_ };
  } finally { lock.releaseLock(); }
}
// الخطة: المتاح، والاقتراحات، والمجموعات اللي من غير مربي، والمربيين ومجموعاتهم (للمنسق)
function planPack_(u, term) {
  var plan = canPlan_(u), users = usersByCode_(), taken = {}, since = addDays_(today_(), -21), bn = {}; rows_(T.branches).forEach(function (b) { bn[b.code] = b.name; });
  var slots = rows_(T.slots).filter(function (r) { return r.term === term.code && deskScope_(u, r.branch, term.program) && (r.status === SL_OPEN_ || r.status === SL_ASK_ || (r.status === SL_NO_ && inRange_(r.decidedAt, since, null))); }).map(function (r) {
    var o = { id: r.id, status: r.status, branch: r.branch, branchName: bn[r.branch] || r.branch, level: r.level, day: r.day, slot: norm_(r.slot), gender: norm_(r.gender), capacity: num_(r.capacity), kids: num_(r.kids), note: norm_(r.note), by: r.byName, mine: r.by === u.code, reason: norm_(r.reason), decidedBy: r.decidedBy };
    if (r.status !== SL_NO_) { o.name = suggestName_(r, taken); taken[o.name] = true; } return o; });
  var out = { plan: plan, slots: slots };
  if (plan) { var on = classesNear_(term);   // v7.7
    out.team = activeCoaches_().map(function (x) { return { code: x.code, name: x.name, branch: x.branch, groups: coachClasses_(x.code).filter(function (c) { return on[c.name]; }).map(function (c) { return { cls: c.name, day: c.day, slot: norm_(c.slot) }; }) }; }); }
  return out;
}
// عدد اللي مستني المنسق — بيظهر فوق في المتابعة
// v7.6.2: الترم الجاي — كام طفل من الترم اللي قبله لسه ما اتسكّنش (في نطاق المستخدم)
function nextPlan_(u) {
  var out = null;
  rows_(T.terms).forEach(function (t) {
    var d = t.status === 'قادم' ? termStart_(t) : null; if (!d || d > addDays_(today_(), 30) || out && out.at <= d.getTime()) return;   // آخر شهر قبل البداية بس
    if (isSmall_(t.program)) { var inC = {}, kd = {}; if (!deskScope_(u, '', t.program)) return;   // v7.7: برنامج صغير — كام مجموعة وكام طفل لحد دلوقتي
      Object.keys(classesIn_(t)).forEach(function (n) { var c = classByName_(n); if (c && deskScope_(u, c.branch, c.program)) inC[n] = true; });
      rows_(T.enroll).forEach(function (e) { if (e.term === t.code && inC[e.cls] && (e.status === ENROLLED || e.status === PENDING)) kd[e.student] = true; });
      out = { at: d.getTime(), code: t.code, name: t.name, day: dayTxt_(d), small: true, groups: Object.keys(inC).length, kids: Object.keys(kd).length }; return; }
    var prev = prevTerm_(termInfo_(t)); if (!prev) return;
    var on = function (e) { return e.status === ENROLLED || e.status === PENDING; }, placed = {}, all = 0, left = 0;
    rows_(T.enroll).forEach(function (e) { if (e.term === t.code && on(e)) placed[e.student] = true; });
    rows_(T.enroll).forEach(function (e) { if (e.term !== prev.code || !on(e)) return; var c = classByName_(e.cls); if (!c || !deskScope_(u, c.branch, c.program)) return; all++; if (!placed[e.student]) left++; });
    if (all) out = { at: d.getTime(), code: t.code, name: t.name, day: dayTxt_(d), all: all, left: left };
  });
  return out;
}
function planTodo(code) {
  var u = need_(code); if (!deskOn_() || !canPlan_(u)) return { ask: 0, noCoach: 0 };
  var live = {}, prog = {}; rows_(T.terms).forEach(function (t) { if (t.status === 'حالي' || t.status === 'قادم') { live[t.code] = t.program; prog[t.program] = true; } });
  var asks = rows_(T.slots).filter(function (r) { return r.status === SL_ASK_ && live[r.term] && deskScope_(u, r.branch, live[r.term]); });
  return { next: nextPlan_(u), ask: asks.length, term: asks.length ? asks[0].term : '',
           noCoach: rows_(T.classes).filter(function (c) { return !norm_(c.coach) && prog[c.program] && inScope_(u, c); }).length };
}
// أطفال مجموعة (اسم وكود بس)
function deskRoster(code, termCode, clsName) {
  var u = needDeskTab_(code, false), c = classByName_(clsName), term = termByCode_(norm_(termCode)); if (!c || !term) throw new Error('المجموعة مش موجودة'); if (!deskScope_(u, c.branch, c.program)) throw new Error('المجموعة دي مش ضمن صلاحياتك');
  return { name: c.name, kids: rosterAll_(term, c.name).map(function (k) { return { code: k.code, name: k.name }; }) };
}
// ↩️ أطفال الترم اللي قبله اللي لسه ما اتسكّنوش في الترم ده
function prevTerm_(term) {
  var ts = rows_(T.terms).filter(function (t) { return t.program === term.program && t.code !== term.code; }).map(termInfo_).filter(function (t) { return t.start && (!term.start || t.start < term.start); });
  return ts.sort(function (a, b) { return b.start - a.start; })[0] || null;
}
// v7.7: الأطفال بييجوا منين؟ الترم الأساسي ← الترم اللي قبله. البرنامج الصغير ← الترم الأساسي في نفس القسم وقتها (الطفل بيبقى في الاتنين)
function carryFrom_(term) {
  if (!term.small) { var p = prevTerm_(term); return p ? [p] : []; }
  var sec = programOf_(term.program).section, has = {}; rows_(T.enroll).forEach(function (e) { if (e.status === ENROLLED || e.status === PENDING) has[e.term] = true; });
  return rows_(T.programs).filter(function (x) { return x.section === sec && x.type !== SMALL_; }).map(function (x) {
    return rows_(T.terms).filter(function (t) { return t.program === x.code && has[t.code]; }).map(termInfo_).filter(function (t) { return t.status === 'حالي' || t.start && (!term.start || t.start <= term.start); })
      .sort(function (a, b) { return (b.start || 0) - (a.start || 0); })[0]; }).filter(Boolean);
}
function carryList(code, termCode) {
  var u = needDeskTab_(code, false), term = liveTerm_(termCode), prevs = carryFrom_(term), from = {}; if (!prevs.length) return { prev: '', groups: [] };
  prevs.forEach(function (p) { from[p.code] = true; });
  var now = {}, g = {}; rows_(T.enroll).forEach(function (e) { if (e.term === term.code && (e.status === ENROLLED || e.status === PENDING)) now[e.student] = true; });
  rows_(T.enroll).forEach(function (e) { if (!from[e.term] || (e.status !== ENROLLED && e.status !== PENDING) || now[e.student]) return; var c = classByName_(e.cls); if (!c || !deskScope_(u, c.branch, c.program)) return;
    (g[e.cls] = g[e.cls] || []).push({ code: e.student, name: e.studentName }); });
  return { prev: prevs.map(function (p) { return p.name; }).join(' و'), pick: term.small, groups: Object.keys(g).sort().map(function (k) { return { cls: k, kids: g[k] }; }) };
}
function carrySave(code, termCode, clsName, kids) {
  var u = needDeskTab_(code, true), term = liveTerm_(termCode), prevs = carryFrom_(term), c = classByName_(clsName), from = {}; if (!prevs.length) throw new Error('مفيش ترم قبله');
  prevs.forEach(function (p) { from[p.code] = true; });
  if (!c || c.program !== term.program || !deskScope_(u, c.branch, c.program)) throw new Error('اختار المجموعة');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var want = {}, busy = {}, here = 0, rows = []; (kids || []).forEach(function (k) { want[norm_(k)] = true; });
    rows_(T.enroll).forEach(function (e) { if (e.term === term.code && (e.status === ENROLLED || e.status === PENDING)) { busy[e.student] = true; if (e.cls === c.name) here++; } });
    rows_(T.enroll).forEach(function (e) { if (!from[e.term] || !want[e.student] || busy[e.student] || (e.status !== ENROLLED && e.status !== PENDING)) return; busy[e.student] = true;
      rows.push({ term: term.code, cls: c.name, student: e.student, studentName: e.studentName, quran: norm_(e.quran), from: 1, status: ENROLLED, by: deskBy_(u) }); });
    if (!rows.length) throw new Error('اختار طفل واحد على الأقل');
    var cap = num_(c.capacity); if (cap && here + rows.length > cap) throw new Error('المجموعة سعتها ' + cap + ' وفيها ' + here + '. اخترت ' + rows.length);
    append_(T.enroll, rows); audit_(u.name, 'تسجيل_الترم', c.name, 'تسكين', '', rows.length + ' من ' + prevs.map(function (p) { return p.name; }).join(' و'));
    return { status: 'ok', count: rows.length };
  } finally { lock.releaseLock(); }
}
API_FUNCS.slotSave = slotSave; API_FUNCS.slotOpen = slotOpen; API_FUNCS.slotReject = slotReject; API_FUNCS.slotCancel = slotCancel; API_FUNCS.classAssign = classAssign; API_FUNCS.classDrop = classDrop;
API_FUNCS.planTodo = planTodo; API_FUNCS.deskClassSave = deskClassSave; API_FUNCS.deskRoster = deskRoster; API_FUNCS.carryList = carryList; API_FUNCS.carrySave = carrySave;

// ======================================================================
//   v7.4: 🎯 معايير المحتوى generic — نفس المعايير كل حلقة، والمربي بيبص على أهداف الحلقة في الخطة ويقيّم عليها
//   - critFocus: كام معيار في الحلقة (السيستم بيرشّحهم بالدور كل أسبوع، والمربي يقدر يبدّل)
// ======================================================================
OPS_CONFIG.push(['critFocus', 0, 'كام معيار محتوى المربي يقيّمه في الحلقة (السيستم بيختارهم بالدور كل أسبوع). 0 = كلهم']);
// كل معيار محتوى اتقيّم في كام حلقة للمجموعة دي في الترم (علشان المربي يوازن)
function critCount_(term, clsName, crit) {
  var out = {}, seen = {}, ks = crit.filter(function (c) { return c.na; }).map(function (c) { out[c.key] = 0; return c.key; });
  if (ks.length) rows_(T.evals).forEach(function (r) { if (r.term !== term.code || r.cls !== clsName) return; ks.forEach(function (k) { var id = k + '|' + r.session; if (!seen[id] && num_(r[k]) !== null) { seen[id] = true; out[k]++; } }); });
  return out;
}
function focusKeys_(crit, week) {
  var n = Number(cfg_('critFocus')) || 0, ks = crit.filter(function (c) { return c.na; }).map(function (c) { return c.key; }), out = []; if (n < 1 || ks.length <= n) return null;
  for (var i = 0; i < n; i++) out.push(ks[((week - 1) * n + i) % ks.length]); return out;
}

// ======================================================================
//   v7.6: 🔒 الترم المقفول — دوال العرض بتشتغل على آخر ترم اتقفل لحد ما الجديد يبدأ، أو على ترم قديم متحدد ({ __vt: كود الترم } آخر خانة في الطلب)
//   أي تسجيل على مجموعة ترمها اتقفل بيترفض برسالة واضحة. بيانات الطفل (الاسم والميلاد والإيميل) وتفاصيل الشهادة بتتعدل عادي.
// ======================================================================
var VIEW_FUNCS_ = {}; ('followHome followDashboard followClass followSession classStudents studentReport getSession myHistory progress findStudents ' +
  'certClasses certData certGuide gradeBoard certValsSave certDateSave certDesignSave parentEmailsBulk setEnrollment renameStudent ' +
  'asmtHome asmtGet asmtReport asmtCompare examForm coachKpis coachProfile coordBoard coordDetail monthlyReport exportData quranHome quranClass ' +
  'classWarns classSubs subLog visitHistory outsideGuests surveyResults coachSessions caseMeta caseSave caseGet caseFollow parentSurveySave').split(' ').forEach(function (n) { VIEW_FUNCS_[n] = 1; });
Object.keys(API_FUNCS).forEach(function (name) {
  var fn = API_FUNCS[name], view = !!VIEW_FUNCS_[name];
  API_FUNCS[name] = function () {
    var a = [].slice.call(arguments), v = a[a.length - 1], vt = '';
    if (v && typeof v === 'object' && !Array.isArray(v) && typeof v.__vt === 'string') { a.pop(); vt = norm_(v.__vt); }
    if (vt) {
      var t = find_(T.terms, function (x) { return x.code === vt; });
      if (!t || t.status !== 'مقفول') throw new Error('الترم ده مش مقفول — حدّث الصفحة');
      if (!view) throw new Error('إنت بتتفرج على ترم مقفول. ارجع للترم الحالي الأول');
    }
    VIEW_.on = view; VIEW_.term = vt;
    try {
      if (!view && typeof a[1] === 'string' && a[1] && name !== 'classDrop') { var c = classByName_(a[1]); if (c && !currentTerm_(c.program)) throw new Error(noTermMsg_(c.program)); }
      return fn.apply(null, a);
    } finally { VIEW_.on = false; VIEW_.term = ''; }
  };
});
// حالة الترم للواجهة: الحالي، أو اللي اتقفل والجاي، والترمات القديمة اللي فيها بيانات في نطاقه
function termInfoFor_(u) {
  var progs = {}, had = {}, admin = isAdmin_(u), mine = rows_(T.classes).filter(function (c) { return admin || isClassCoach_(u, c) || has_(u, FOLLOW_ROLES) && inScope_(u, c); });
  if (!mine.length) mine = rows_(T.classes).filter(function (c) { return !u.section.length || u.section.indexOf(classSection_(c)) !== -1; });   // من غير مجموعات (زي الـ HR): قسمه كله
  mine.forEach(function (c) { progs[c.program] = true; Object.keys(clsUse_()[c.name] || {}).forEach(function (k) { had[k] = true; }); });
  var ts = rows_(T.terms).filter(function (t) { return progs[t.program]; });
  var big = function (l) { var m = l.filter(function (t) { return !isSmall_(t.program); }); return m.length ? m : l; };   // v7.7
  var now = big(ts.filter(function (t) { return t.status === 'حالي'; }))[0], last = lastClosed_(big(ts.filter(function (t) { return had[t.code]; }))), up = null;
  Object.keys(progs).forEach(function (p) { var x = nextTerm_(p); if (x && (!up || (termStart_(x) || 9e15) < (termStart_(up) || 9e15))) up = x; });
  var d = up ? termStart_(up) : null;
  return { now: now ? now.name : '', closed: !now && last ? last.name : '', next: up ? { name: up.name, day: d ? dayTxt_(d) : '' } : null,
           old: ts.filter(function (t) { return t.status === 'مقفول' && had[t.code]; }).sort(function (a, b) { return (termStart_(b) || 0) - (termStart_(a) || 0); }).map(function (t) {
             return { code: t.code, name: t.name, mine: mine.filter(function (c) { return isClassCoach_(u, c) && (clsUse_()[c.name] || {})[t.code]; }).map(function (c) { return c.name; }) }; }) };
}
(function () {
  var lg = API_FUNCS.login;
  API_FUNCS.login = function (code) {
    var r = lg.apply(null, arguments);
    if (r && r.success) { var u = userByCode_(code); r.term = termInfoFor_(u); r.viewFns = VIEW_FUNCS_; }
    return r;
  };
})();

// ======================================================================
//   v7.6: 🔑 أكواد دخول جديدة لكذا مستخدم مرة واحدة (الأدمن). الأكواد بتتعمل على جهاز الأدمن، والقديمة بتبطل على طول.
// ======================================================================
function adminSetPins(code, pins) {
  var admin = needAdmin_(code), ks = Object.keys(pins || {}); if (!ks.length) throw new Error('اختار مستخدم واحد على الأقل');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {};
    var us = rows_(T.users), by = {}, taken = {}; us.forEach(function (x) { by[x.code] = x; taken[norm_(x.code)] = true; if (!(x.code in pins) && norm_(x.pin)) taken[norm_(x.pin)] = true; });
    ks.forEach(function (k) {
      var x = by[k], p = norm_(pins[k]); if (!x) throw new Error('مستخدم مش موجود — حدّث الصفحة'); if (x.code === admin.code) throw new Error('كودك إنت غيّره من «تعديل» جنب اسمك');
      if (!/^[1-9]\d{7,11}$/.test(p)) throw new Error('الكود لازم 8 أرقام على الأقل'); if (taken[p]) throw new Error('كود متكرر — جرّب تاني'); taken[p] = true;
    });
    ks.forEach(function (k) { setCell_(T.users, by[k]._r, 'pin', norm_(pins[k])); });
    audit_(admin.name, 'المستخدمين', ks.length + ' مستخدم', 'أكواد دخول جديدة', '', ks.map(function (k) { return by[k].name; }).join('، ').slice(0, 400));
    return { status: 'ok', count: ks.length };
  } finally { lock.releaseLock(); }
}
API_FUNCS.adminSetPins = adminSetPins;

// ======================================================================
//   v8.3: 🩺 صحة السيستم (الأدمن بس) + تبليغ أخطاء الصفحة. الأرقام والسجل نفسه في القاعدة (portal.errors)،
//   وedge/portal/index.ts بيضيفهم على الرد. هنا الصلاحية بس.
// ======================================================================
API_FUNCS.sysHealth = function (code) { needAdmin_(code); return { errors: [], days: [], size: 0, rows: 0, backup: null, push: null, devices: 0 }; };
API_FUNCS.clientErr = function (code) { need_(code); return { status: 'ok' }; };

// ======================================================================
//   v8.4: 🌱 قبل التسجيل — قايمة الانتظار، حلقة التجربة، وتحديد مستوى القرآن
//   طلب واحد لكل طفل في الترم. الفرونت ديسك أو المنسق بيفتحه، والمربي بيقول رأيه في حلقة التجربة، وقسم القرآن بيحدد المستوى.
//   الطلب بيتقفل لوحده لما الطفل يتسكّن، ومستوى القرآن بيتكتب في تسكينه. أرقام التليفونات عند الفرونت ديسك، مش هنا.
// ======================================================================
T.leads = { name: 'قبل_التسجيل', cols: [['id', 'الرقم'], ['time', 'وقت الطلب'], ['by', 'كود اللي سجّل'], ['byName', 'اللي سجّل'], ['term', 'الترم'], ['student', 'كود الطالب'], ['studentName', 'اسم الطالب'], ['branch', 'الفرع'],
            ['wait', 'مستني مكان'], ['level', 'المستوى المطلوب'], ['day', 'اليوم المناسب'], ['note', 'ملاحظة'],
            ['tCls', 'مجموعة التجربة'], ['tSession', 'حلقة التجربة'], ['tRes', 'نتيجة التجربة'], ['tNote', 'رأي المربي'], ['tBy', 'المربي'],
            ['place', 'تحديد المستوى'], ['pLevel', 'مستوى القرآن'], ['pHifz', 'الحفظ (1–5)'], ['pTajweed', 'التجويد (1–5)'], ['pNote', 'ملاحظة قسم القرآن'], ['pBy', 'اللي حدد المستوى'], ['pAt', 'وقت التحديد'], ['closed', 'اتقفل'], ['reason', 'السبب']] };
var LEAD_RES_ = ['مناسب للمجموعة', 'محتاج مستوى تاني', 'محتاج وقت تاني', 'ما جاش'], PLACE_ASK_ = 'مطلوب', PLACE_DONE_ = 'اتحدد';
function leadTerm_(r) { var t = termByCode_(r.term); return t && (t.status === 'حالي' || t.status === 'قادم') ? t : null; }
function leadIn_(r) { return by_(T.enroll, 'term', 'student', r.term, r.student).some(function (e) { return e.status === ENROLLED || e.status === PENDING; }); }
function leadsOpen_() { return rows_(T.leads).filter(function (r) { return !norm_(r.closed) && leadTerm_(r) && !leadIn_(r); }); }
function notFor_(st) { return st.gender === 'بنت' ? 'بنين' : st.gender === 'ولد' ? 'بنات' : '-'; }
// المجموعات اللي فيها مكان وتنفع للطفل: نفس الفرع والمستوى واليوم (لو محددين)، وبنين أو بنات
function leadSeats_(r, term, on) {
  var st = find_(T.students, function (x) { return x.code === r.student; }) || {}, g = notFor_(st);
  return rows_(T.classes).filter(function (c) { return c.program === term.program && on[c.name] && (!r.branch || c.branch === r.branch) && (!norm_(r.level) || c.level === r.level) && (!norm_(r.day) || classDays_(c).indexOf(dayIdx_(r.day)) !== -1) && norm_(c.gender) !== g; })
    .map(function (c) { var n = by_(T.enroll, 'term', 'cls', term.code, c.name).filter(function (e) { return e.status === ENROLLED || e.status === PENDING; }).length, cap = num_(c.capacity); return { cls: c.name, left: cap ? cap - n : null, n: n, day: c.day, slot: norm_(c.slot) }; })
    .filter(function (x) { return x.left > 0; });   // من غير سعة متسجلة ما نقدرش نقول فيه مكان
}
function leadView_(r, seats) {
  var term = termByCode_(r.term), st = find_(T.students, function (x) { return x.code === r.student; }) || {}, c = norm_(r.tCls) ? classByName_(r.tCls) : null, d = c && num_(r.tSession) ? schedDate_(term, c, Number(r.tSession)) : null, mo = monthsAt_(st.birth, term.start || new Date());
  return { id: r.id, student: r.student, name: r.studentName, months: mo, gender: norm_(st.gender), branch: r.branch, at: norm_(r.time), by: r.byName, wait: r.wait === 'نعم', level: norm_(r.level), day: norm_(r.day), note: norm_(r.note),
           trial: c ? { cls: c.name, n: Number(r.tSession), date: d ? norm_(d).slice(0, 10) : '', res: norm_(r.tRes), note: norm_(r.tNote), by: norm_(r.tBy) } : null,
           place: norm_(r.place) ? { done: r.place === PLACE_DONE_, level: norm_(r.pLevel), hifz: num_(r.pHifz), tajweed: num_(r.pTajweed), note: norm_(r.pNote), by: norm_(r.pBy) } : null, seats: seats || [] };
}
function leadScope_(u, r) { var t = termByCode_(r.term); return !!t && deskScope_(u, r.branch, t.program); }
function leadList(code, termCode) {
  var u = needDeskTab_(code, false), term = termByCode_(norm_(termCode)); if (!term) return { list: [], res: LEAD_RES_ };
  var on = classesIn_(term);
  return { res: LEAD_RES_, list: leadsOpen_().filter(function (r) { return r.term === term.code && leadScope_(u, r); }).map(function (r) { return leadView_(r, leadSeats_(r, term, on)); }) };
}
// بيانات طلب طفل واحد + الحلقات اللي ينفع يجرّب فيها
function leadGet(code, studentCode, termCode) {
  var u = needDeskTab_(code, false), term = termByCode_(norm_(termCode)), s = find_(T.students, function (x) { return x.code === norm_(studentCode); }); if (!s || !term) throw new Error('الطالب أو الترم مش موجود');
  var r = leadsOpen_().filter(function (x) { return x.student === s.code && x.term === term.code; })[0], on = classesIn_(term), t0 = today_(), trials = [];
  if (term.status === 'حالي') rows_(T.classes).forEach(function (c) { if (c.program !== term.program || !on[c.name] || norm_(c.gender) === notFor_(s) || !deskScope_(u, c.branch, c.program)) return;
    var x = sessionList_(term, c.name).filter(function (z) { var d = schedDate_(term, c, z.n); return z.status !== 'cancelled' && z.status !== 'done' && z.status !== 'before' && d && startOfDay_(d) >= t0; }).slice(0, 2);
    x.forEach(function (z) { trials.push({ cls: c.name, level: c.level, n: z.n, date: norm_(schedDate_(term, c, z.n)).slice(0, 10), slot: norm_(c.slot) }); }); });
  trials.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  return { lead: r ? leadView_(r, leadSeats_(r, term, on)) : null, levels: termLevels_(term), days: classDayOptions_(), trials: trials, res: LEAD_RES_ };
}
function leadSave(code, studentCode, termCode, d) {
  var u = needDeskTab_(code, true), term = liveTerm_(termCode), s = find_(T.students, function (x) { return x.code === norm_(studentCode); }); d = d || {}; if (!s) throw new Error('الطالب مش موجود');
  if (!d.wait && !norm_(d.tCls) && !d.place) throw new Error('اختار: مستني مكان، أو حلقة تجربة، أو تحديد مستوى');
  if (norm_(d.level) && termLevels_(term).indexOf(norm_(d.level)) === -1) throw new Error('اختار المستوى من القايمة');
  var tc = norm_(d.tCls) ? classByName_(d.tCls) : null, tn = num_(d.tSession); if (norm_(d.tCls) && (!tc || tc.program !== term.program || !tn || !sessionList_(term, tc.name).some(function (x) { return x.n === tn && x.status !== 'cancelled'; }))) throw new Error('اختار حلقة التجربة من القايمة');
  var branch = tc ? tc.branch : norm_(s.branch) || (u.branch.length === 1 ? u.branch[0] : ''); if (!deskScope_(u, branch, term.program)) throw new Error('الفرع ده مش ضمن صلاحياتك');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    CACHE_ = {}; var r = leadsOpen_().filter(function (x) { return x.student === s.code && x.term === term.code; })[0], old = r;
    if (!r && leadIn_({ term: term.code, student: s.code })) throw new Error(s.name + ' متسكّن في الترم ده خلاص');
    r = r || { id: nextRowId_(T.leads, 'L'), time: new Date(), by: u.code, byName: deskBy_(u), term: term.code, student: s.code };
    r.studentName = s.name; r.branch = branch; r.wait = d.wait ? 'نعم' : ''; r.level = norm_(d.level); r.day = norm_(d.day).slice(0, 40); r.note = norm_(d.note).slice(0, 300);
    if (norm_(r.tCls) !== (tc ? tc.name : '') || Number(r.tSession) !== Number(tn || 0)) { r.tCls = tc ? tc.name : ''; r.tSession = tc ? tn : ''; r.tRes = ''; r.tNote = ''; r.tBy = ''; }
    if (d.place && !norm_(r.place)) r.place = PLACE_ASK_; else if (!d.place && r.place === PLACE_ASK_) r.place = '';
    if (old) update_(T.leads, r); else append_(T.leads, [r]);
    return { status: 'ok', id: r.id };
  } finally { lock.releaseLock(); }
}
function leadEdit_(id, ok, fn) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { CACHE_ = {}; var r = find_(T.leads, function (x) { return x.id === norm_(id); }); if (!r || norm_(r.closed)) throw new Error('الطلب ده اتقفل — حدّث الصفحة'); if (!ok(r)) throw new Error('الطلب ده مش ضمن صلاحياتك'); fn(r); update_(T.leads, r); return { status: 'ok' }; } finally { lock.releaseLock(); }
}
function leadClose(code, id, why) { var u = needDeskTab_(code, true); if (norm_(why).length < 3) throw new Error('اكتب السبب'); return leadEdit_(id, function (r) { return leadScope_(u, r); }, function (r) { r.closed = 'نعم'; r.reason = norm_(why).slice(0, 200); audit_(u.name, T.leads.name, r.student, 'اتقفل', '', r.reason); }); }
// المربي: رأيه في طفل التجربة
function trialsFor_(term, cls, n) { return rows_(T.leads).filter(function (r) { return !norm_(r.closed) && r.term === term.code && r.tCls === cls && Number(r.tSession) === Number(n); }).map(function (r) { var v = leadView_(r); return { id: r.id, name: r.studentName, months: v.months, gender: v.gender, note: v.note, res: v.trial.res, tNote: v.trial.note }; }); }
function trialSave(code, id, res, note) { var u = need_(code); if (LEAD_RES_.indexOf(res) === -1) throw new Error('اختار رأيك'); return leadEdit_(id, function (r) { var c = classByName_(r.tCls); return c && (isAdmin_(u) || isClassCoach_(u, c) || mySubs_(u).some(function (s) { return s.name === c.name && Number(s.session) === Number(r.tSession); })); }, function (r) { r.tRes = res; r.tNote = norm_(note).slice(0, 400); r.tBy = u.name; }); }
// قسم القرآن: اللي مستنيين تحديد مستوى
function canPlace_(u) { return isQuranRole_(u); }
function placeScope_(u, r) { var t = termByCode_(r.term), p = t ? programOf_(t.program) : null; return !!t && (!u.branch.length || !r.branch || u.branch.indexOf(r.branch) !== -1) && (!u.section.length || !p || u.section.indexOf(p.section) !== -1); }
function placeList(code) {
  var u = need_(code); if (!canPlace_(u)) throw new Error('الصفحة دي لقسم القرآن'); var ask = [], done = [];
  leadsOpen_().forEach(function (r) { if (!norm_(r.place) || !placeScope_(u, r)) return; var v = leadView_(r), t = termByCode_(r.term), sec = programOf_(t.program).section; v.term = t.name; v.levels = rows_(T.quranLevels).filter(function (q) { return q.section === sec; }).map(function (q) { return q.name; }); v.seats = undefined; (r.place === PLACE_DONE_ ? done : ask).push(v); });
  return { ask: ask, done: done.slice(-20).reverse() };
}
function placeSave(code, id, d) {
  var u = need_(code); if (!canPlace_(u)) throw new Error('تحديد المستوى لقسم القرآن'); d = d || {};
  return leadEdit_(id, function (r) { return placeScope_(u, r); }, function (r) { var t = termByCode_(r.term), sec = programOf_(t.program).section, lv = norm_(d.level), ok = rows_(T.quranLevels).some(function (q) { return q.section === sec && q.name === lv; }); if (!ok) throw new Error('اختار المستوى');
    var sc = function (v) { var x = num_(v); if (x === null) return ''; if (x < 1 || x > 5 || x % 1) throw new Error('الدرجة من 1 لـ 5'); return x; };
    r.place = PLACE_DONE_; r.pLevel = lv; r.pHifz = sc(d.hifz); r.pTajweed = sc(d.tajweed); r.pNote = norm_(d.note).slice(0, 400); r.pBy = u.name; r.pAt = new Date(); });
}
API_FUNCS.leadList = leadList; API_FUNCS.leadGet = leadGet; API_FUNCS.leadSave = leadSave; API_FUNCS.leadClose = leadClose; API_FUNCS.trialSave = trialSave; API_FUNCS.placeList = placeList; API_FUNCS.placeSave = placeSave;
function kidAge_(mo) { return mo == null ? '' : Math.floor(mo / 12) + ' سنة'; }
// إشعارات: المربي (طفل تجربة جاي، ورأيه بعدها)، قسم القرآن (مستنيين تحديد)، الفرونت ديسك والمنسق (مكان فضي أو رد وصل)
function leadAlerts_(u) {
  var out = [], open = rows_(T.leads).length ? leadsOpen_() : []; if (!open.length) return out; var nowD = today_(), coach = has_(u, [ROLES.coach]), quran = has_(u, [R_.quranHead, R_.quranCoord]), desk = has_(u, [ROLES.desk]), plan = has_(u, [ROLES.coord]) && canPlan_(u), H = Number(cfg_('notifyHour')) || 11, on = {}, H1 = [{ s: 'a', at: 0 }];
  open.forEach(function (r) { var term = termByCode_(r.term), c = norm_(r.tCls) ? classByName_(r.tCls) : null, d = c ? schedDate_(term, c, Number(r.tSession)) : null;
    if (coach && c && isClassCoach_(u, c) && !norm_(r.tRes) && d && daysSince_(d) < 7) { var past = startOfDay_(d) < nowD, st = find_(T.students, function (x) { return x.code === r.student; }) || {};
      out.push({ key: 'trial|' + r.id + '|' + r.tSession + (past ? '|r' : ''), hot: true, icon: '🎈', title: past ? 'رأيك في طفل التجربة؟' : 'طفل تجربة معاك ' + dueWord_(d), text: r.studentName + (st.birth ? ' • ' + kidAge_(monthsAt_(st.birth, new Date())) : '') + ' • ' + c.name, go: { v: 'session', cls: c.name, n: Number(r.tSession), sub: 0 }, push: past ? [{ s: 'a', at: atHour_(addDays_(d, 1), 10) }] : H1, pt: c.name, d: d.getTime() }); }
    if (quran && r.place === PLACE_ASK_ && placeScope_(u, r)) out.push({ key: 'place|' + r.id, hot: false, icon: '📖', title: 'طفل مستني تحديد مستوى قرآن', text: r.studentName + ' • ' + term.name, go: { v: 'quran' }, push: H1, pt: 'افتح «📖 القرآن» علشان تحدد مستواه' });
    if ((desk || plan) && leadScope_(u, r)) { on[term.code] = on[term.code] || classesIn_(term); var seats = r.wait === 'نعم' ? leadSeats_(r, term, on[term.code]) : [];
      if (seats.length) out.push({ key: 'seat|' + r.id + '|' + seats[0].cls, hot: true, icon: '🪑', title: 'فضي مكان لطفل مستني', text: r.studentName + ' • ' + seats[0].cls, go: { v: 'desk' }, push: H1, pt: seats[0].cls });
      if (desk && norm_(r.tRes)) out.push({ key: 'tres|' + r.id, hot: false, icon: '🎈', title: 'المربي ردّ على حلقة التجربة', text: r.studentName + ' • ' + r.tRes, go: { v: 'desk' }, push: H1, pt: r.tRes });
      if (desk && r.place === PLACE_DONE_) out.push({ key: 'pdone|' + r.id, hot: false, icon: '📖', title: 'مستوى القرآن اتحدد', text: r.studentName + ' • ' + r.pLevel, go: { v: 'desk' }, push: H1, pt: r.pLevel }); }
  });
  return out;
}
// v8.4: 💾 كل بيانات السيستم Excel للأدمن: من غير اسم = قايمة الجداول، وباسم = صفوف الجدول. day = من نسخة ليلة فاتت (السيرفر بيحط البيانات القديمة مكان الحالية)
function exportTabs_() { return Object.keys(T).map(function (k) { return T[k]; }); }
function exportRows_(name) {
  var t = exportTabs_().filter(function (x) { return x.name === name; })[0]; if (!t) throw new Error('الجدول ده مش موجود');
  var cs = t.cols.filter(function (c) { return c[0] !== 'pin' && c[0] !== 'coachSent' && !(t === T.users && c[0] === 'code'); }), who = {}; rows_(T.users).forEach(function (u) { if (u.code) who[u.code] = u.name; });   // كود المستخدم ما بيطلعش في الملف: بيتكتب اسمه مكانه
  return [cs.map(function (c) { return c[1]; })].concat(rows_(t).map(function (r) { return cs.map(function (c) { var v = r[c[0]]; return v instanceof Date ? Utilities.formatDate(v, tz_(), 'yyyy-MM-dd HH:mm').replace(' 00:00', '') : v == null ? '' : typeof v === 'string' ? swapText_(v, who) : v; }); }));
}
// الخطط والحالات الحساسة بنفس شرط شاشاتها (دخول بحساب Google لو متفعّل): من غيره بتتشال من الملف، والشاشة بتقول
function exportAll(code, name, day) {
  var u = needAdmin_(code), hid = {}; KIND_ORDER.forEach(function (k) { if (KINDS[k].sensitive && !googleOk_(u)) hid[KINDS[k].tab] = KINDS[k].title; });
  if (!norm_(name)) return { tables: exportTabs_().map(function (t) { return { name: t.name, n: rows_(t).length }; }).filter(function (x) { return x.n && !hid[x.name]; }), hidden: Object.keys(hid).map(function (k) { return hid[k]; }) };
  if (hid[name]) throw new Error(GOOGLE_REQUIRED); return { name: name, rows: day ? [] : exportRows_(name) };
}
API_FUNCS.exportAll = exportAll;

// ======================================================================
//   v8.5: 🎓 التدريبات (حضور وميعاد ونوتس على المحتوى) • ↩️ ما كملوش • 💡 ذاكرة الحلقات • 🤝 الكو-كوتش
// ======================================================================
var TRAIN_KIND = 'تدريب';
var V85_OPTIONS_ = [['trainTrack', 'المنهج'], ['trainTrack', 'استراتيجيات التعلم'], ['trainTrack', 'القرآن'], ['trainTrack', 'إدارة الحلقة'],
  ['leftReason', 'المواعيد مش مناسبة'], ['leftReason', 'المصاريف'], ['leftReason', 'المكان بعيد'], ['leftReason', 'الطفل مش عايز يكمل'], ['leftReason', 'المستوى أو المجموعة مش مناسبين'], ['leftReason', 'ملاحظة على الحلقات'],
  ['leftReason', 'دراسة وامتحانات'], ['leftReason', 'سفر أو نقل سكن'], ['leftReason', 'ظرف عائلي'], ['leftReason', 'راح مكان تاني'], ['leftReason', 'ما ردّوش علينا'], ['leftReason', 'سبب تاني'],
  ['coTask', 'استقبال الأطفال'], ['coTask', 'قرآن مع مجموعة صغيرة'], ['coTask', 'قدّم جزء من المحتوى'], ['coTask', 'قاد نشاط'], ['coTask', 'الصلاة والبريك'], ['coTask', 'قاد الحلقة كلها']];
function optList_(k) { return optionsPack_(V85_OPTIONS_)[k] || []; }
function trainTracks_() { return optList_('trainTrack'); }
// v8.7: اقتراحات بس، مش شرط: اللي اتكتب قبل كده (الأحدث الأول)، وبعده قايمة الأدمن
function trainSug_(u) { var o = []; rows_(T.meet).filter(function (m) { return m.kind === TRAIN_KIND && norm_(m.track) && scopeOk_(u, m); }).sort(function (a, b) { return norm_(a.date) < norm_(b.date) ? 1 : -1; }).forEach(function (m) { var k = norm_(m.track); if (o.indexOf(k) === -1) o.push(k); }); trainTracks_().forEach(function (k) { if (o.indexOf(k) === -1) o.push(k); }); return o.slice(0, 40); }
function editRow_(t, fn) { var lock = LockService.getScriptLock(); lock.waitLock(20000); try { CACHE_ = {}; return fn(); } finally { lock.releaseLock(); } }

// ---------- 🎓 التدريبات ----------
// v8.6: التدريب ده لأنهي ترم؟ اللي المنسق اختاره، أو «عام» (مش بتاع أي ترم)، أو من التاريخ لو ما اختارش (زي القديم)
var TRAIN_GEN = 'عام';
function trainGen_(m) { return m.kind === TRAIN_KIND && norm_(m.forTerm) === TRAIN_GEN; }
function meetIn_(m, p) { var f = m.kind === TRAIN_KIND ? norm_(m.forTerm) : ''; return f ? f === p.key : inPeriod_(m.date, p); }
function trainForMap_() { if (!CACHE_['#tf']) { var o = CACHE_['#tf'] = {}; rows_(T.meet).forEach(function (m) { if (m.kind === TRAIN_KIND && norm_(m.forTerm)) o[m.id] = norm_(m.forTerm); }); } return CACHE_['#tf']; }
function trainProgs_(u) {   // برامج المربي: من مجموعاته، أو البرامج اللي ليها ترم مفتوح في قسمه
  var ps = {}; coachClasses_(u.code).forEach(function (c) { if (c.program && !isSmall_(c.program)) ps[c.program] = true; });
  if (!Object.keys(ps).length) rows_(T.terms).forEach(function (t) { var p = programOf_(t.program); if (t.code && t.status !== 'مقفول' && !isSmall_(t.program) && (!(u.section || []).length || p && u.section.indexOf(p.section) !== -1)) ps[t.program] = true; });
  return Object.keys(ps);
}
function trainTermName_(m, progs) {
  var f = norm_(m.forTerm); if (f) { var t = f === TRAIN_GEN ? null : termByCode_(f); return t ? t.name : f; }
  var o = []; progs.forEach(function (p) { var pr = programOf_(p); if (norm_(m.section) && pr && pr.section && pr.section !== m.section) return; if (norm_(m.branch)) { var cl = rows_(T.classes).filter(function (c) { return c.program === p; }); if (cl.length && !cl.some(function (c) { return c.branch === m.branch; })) return; } meetPeriods_(p).forEach(function (x) { if (inPeriod_(m.date, x) && o.indexOf(x.name) === -1) o.push(x.name); }); });
  return o.join(' / ');
}
function trainAuto_(m) { var k = []; rows_(T.terms).forEach(function (t) { if (t.code && k.indexOf(t.program) === -1) k.push(t.program); }); var hit = []; k.forEach(function (p) { meetPeriods_(p).forEach(function (x) { if (inPeriod_(m.date, x)) hit.push(x.key); }); }); return hit.length === 1 ? hit[0] : ''; }
// اختيارات الفورم: كل ترمات كل برنامج في نطاقه، الأحدث الأول. أي ترم الأدمن يعمله بيظهر هنا لوحده. v = '' للترم اللي لسه ما اتعملش (بيتحسب من التاريخ)
function trainForOpts_(progs) {
  var out = [], many = progs.length > 1;
  progs.forEach(function (p) { var pr = programOf_(p), xs = meetPeriods_(p);
    xs.forEach(function (x) { var nx = String(x.key).indexOf('next:') === 0; if (nx && many) return; out.push({ v: nx ? '' : x.key, l: x.name, p: pr ? pr.name : '', from: x.from ? norm_(x.from).slice(0, 10) : '', to: x.to ? norm_(x.to).slice(0, 10) : '', next: nx }); }); });
  out.forEach(function (o) { if (many && out.some(function (q) { return q !== o && q.l === o.l && q.p !== o.p; })) o.dup = true; }); out.forEach(function (o) { if (o.dup) o.l += ' — ' + o.p; delete o.dup; delete o.p; });
  return out.reverse();
}
// مين حضر إيه في كل محور قبل أول حلقة. key = فترة الترم (نفس فترات «حضور المربين»)
function trainHome(code, key) {
  var u = need_(code), mh = meetHome(code, key || ''), per = null, tr = trainTracks_(), now = today_(), gen = mh.period === TRAIN_GEN, tp = meetPrograms_(u), pn = {};
  meetPrograms_(u).forEach(function (p) { meetPeriods_(p).forEach(function (x) { if (x.key === mh.period) per = x; }); });
  var ms = rows_(T.meet).filter(function (m) { return m.kind === TRAIN_KIND && scopeOk_(u, m) && (gen ? trainGen_(m) : !per || meetIn_(m, per)); }), by = {}, extra = false; ms.forEach(function (m) { by[m.id] = m; if (!norm_(m.track)) extra = true; else if (tr.indexOf(m.track) === -1) tr.push(m.track); });
  var used = {}, cs = {}; mh.coaches.forEach(function (c) { cs[c.code] = { code: c.code, name: c.name, cls: c.cls, t: {} }; });
  rows_(T.meetAtt).forEach(function (r) { var m = by[r.meet], c = cs[r.coach]; if (!m || !c) return; var k = norm_(m.track) || '-', x = c.t[k] = c.t[k] || { yes: 0, no: 0, last: '' }, d = norm_(m.date).slice(0, 10); used[k] = true; if (r.att === MEET_ATT[0]) { x.yes++; if (d > x.last) x.last = d; } else x.no++; });
  var att = rows_(T.meetAtt), list = ms.map(function (m) { var v = meetView_(m, att), d = startOfDay_(asDate_(m.date)); v.plan = d > now; v.need = d <= now && !v.total; v.forName = trainTermName_(m, tp); return v; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  var tracks = tr.filter(function (k) { return ms.some(function (m) { return norm_(m.track) === k; }); }); if (extra) tracks.push('-');
  // عدد التدريبات بس جنب كل ترم، و«تدريب عام» ظاهر دايمًا
  rows_(T.meet).forEach(function (m) { if (m.kind !== TRAIN_KIND || !scopeOk_(u, m)) return; if (trainGen_(m)) { pn[TRAIN_GEN] = (pn[TRAIN_GEN] || 0) + 1; return; } tp.forEach(function (p) { meetPeriods_(p).forEach(function (x) { if (meetIn_(m, x)) pn[x.key] = (pn[x.key] || 0) + 1; }); }); });
  var ps = mh.periods.filter(function (x) { return !x.gen && (pn[x.key] || x.key === mh.period || String(x.key).indexOf('next:') !== 0); }).map(function (x) { return { key: x.key, name: x.name, n: pn[x.key] || 0, now: x.now }; }).concat([{ key: TRAIN_GEN, name: 'تدريب عام', n: pn[TRAIN_GEN] || 0, gen: true }]);
  return { canEdit: mh.canEdit, periods: ps, period: mh.period, start: per && per.start ? norm_(per.start).slice(0, 10) : '', tracks: tracks, coaches: Object.keys(cs).map(function (k) { return cs[k]; }), list: list, meet: mh, allTracks: trainSug_(u) };
}
// التدريبات الجاية اللي تخص المربي: كل الفروع، أو فرع من فروعه
function trainNext_(u) {
  var tp = trainProgs_(u), now = today_(), br = coachBranches_(find_(T.users, function (x) { return x.code === u.code; }) || {}, coachClasses_(u.code)), secs = u.section || [];
  return rows_(T.meet).filter(function (m) { var d = m.kind === TRAIN_KIND ? asDate_(m.date) : null; return d && startOfDay_(d) >= now && (!norm_(m.branch) || !br.length || br.indexOf(m.branch) !== -1) && (!norm_(m.section) || !secs.length || secs.indexOf(m.section) !== -1); })
    .map(function (m) { return { id: m.id, date: norm_(m.date).slice(0, 10), title: norm_(m.title), track: norm_(m.track), at: norm_(m.at), mode: norm_(m.mode), hours: num_(m.hours), content: norm_(m.content), forName: trainTermName_(m, tp) }; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
}
// التدريب اللي اتحدد ميعاده وما اتعملش: بيتمسح طول ما محدش اتسجل حضوره
function trainDrop(code, id) {
  var u = need_(code); if (!canEditMeet_(u)) throw new Error('للمنسق والإدارة');
  return editRow_(T.meet, function () { var m = find_(T.meet, function (x) { return x.id === norm_(id); }); if (!m || m.kind !== TRAIN_KIND || !scopeOk_(u, m)) throw new Error('التدريب مش موجود'); if (rows_(T.meetAtt).some(function (r) { return r.meet === m.id; })) throw new Error('التدريب ده متسجل فيه حضور'); audit_(u.name, T.meet.name, m.id, 'اتلغى', norm_(m.date).slice(0, 10) + ' ' + norm_(m.title), ''); delRows_(T.meet, [m._r]); return { status: 'ok' }; });
}
API_FUNCS.trainHome = trainHome; API_FUNCS.trainDrop = trainDrop;

// ---------- ↩️ ما كملوش ----------
// الطفل كان في الترم اللي فات ومش في الترم ده، أو انسحب في النص. الفرونت ديسك بيكتب السبب، والمنسق بيشوف التقرير ويكتب هيعمل إيه. من غير أرقام تليفونات ولا فلوس.
T.left = { name: 'ما_كملوش', cols: [['id', 'الرقم'], ['time', 'آخر تعديل'], ['by', 'كود اللي كتب'], ['byName', 'اللي كتب'], ['term', 'الترم'], ['student', 'كود الطالب'], ['studentName', 'اسم الطالب'], ['cls', 'كان في مجموعة'], ['branch', 'الفرع'], ['level', 'المستوى'],
           ['reason', 'السبب'], ['note', 'كلام الأهل'], ['back', 'ممكن يرجع؟'], ['coNote', 'هنعمل إيه (المنسق)'], ['coBy', 'المنسق']] };
var LEFT_BACK_ = ['أيوه', 'ممكن', 'لأ'];
function leftSee_(u) { return deskTab_(u) || has_(u, FOLLOW_ROLES); }
// السبب بيكتبه الفرونت ديسك. فرع لسه مالوش حساب فرونت ديسك (زي الأونلاين): المنسق هو اللي بيكتب
function deskFor_(branch) { return rows_(T.users).some(function (x) { return x.active !== 'لا' && list_(x.roles).indexOf(ROLES.desk) !== -1 && (!list_(x.branch).length || !branch || list_(x.branch).indexOf(branch) !== -1); }); }
function leftEdit_(u, branch) { return deskOn_() && has_(u, DESK_EDIT) || canPlan_(u) && (!deskOn_() || !deskFor_(branch)); }
// المسؤول العام عن القسم (تينز / دار / الأونلاين): منسق أو مدير عام أو أكاديمي من غير فرع محدد. تقرير المنسق بيوصله جوه السيستم
T.leftRep = { name: 'تقارير_ما_كملوش', cols: [['id', 'الرقم'], ['time', 'وقت الإرسال'], ['by', 'كود المنسق'], ['byName', 'المنسق'], ['term', 'الترم'], ['branch', 'الفرع'], ['section', 'القسم'], ['all', 'كانوا كام'], ['back', 'رجعوا'], ['kids', 'ما كملوش'], ['wait', 'من غير سبب'], ['reasons', 'الأسباب'], ['acts', 'هنعمل إيه']] };
function leftBoss_(u, sec) { return isAdmin_(u) || has_(u, [ROLES.coord, ROLES.gm, ROLES.academic]) && !u.branch.length && (!u.section.length || !sec || u.section.indexOf(sec) !== -1); }
function leftBosses_(sec, but) { return rows_(T.users).filter(function (x) { if (x.active === 'لا' || x.code === but) return false; var ro = list_(x.roles), se = list_(x.section); return !list_(x.branch).length && [ROLES.coord, ROLES.gm, ROLES.academic, ROLES.admin].some(function (k) { return ro.indexOf(k) !== -1; }) && (!se.length || se.indexOf(sec) !== -1); }).map(function (x) { return x.name; }); }
function leftSend(code, termCode) {
  var u = need_(code), term = termByCode_(norm_(termCode)); if (!term || !canPlan_(u)) throw new Error('التقرير بيبعته المنسق'); var sec = programOf_(term.program).section, to = leftBosses_(sec, u.code); if (!to.length) throw new Error('مفيش منسق عام أو مدير عام على السيستم. الأدمن يضيفه من غير فرع');
  var k = leftKids_(u, term), rec = {}, rs = {}, acts = [], wait = 0; rows_(T.left).forEach(function (r) { if (r.term === term.code) rec[r.student] = r; });
  k.kids.forEach(function (x) { var r = rec[x.code]; if (!r || !norm_(r.reason)) { wait++; return; } rs[r.reason] = (rs[r.reason] || 0) + 1; var a = norm_(r.coNote); if (a && acts.indexOf(r.reason + ': ' + a) === -1) acts.push(r.reason + ': ' + a); });
  return editRow_(T.leftRep, function () { var r = find_(T.leftRep, function (x) { return x.term === term.code && x.by === u.code; }), old = r; r = r || { id: nextRowId_(T.leftRep, 'R'), term: term.code, by: u.code };
    r.time = new Date(); r.byName = u.name; r.branch = Object.keys(k.br).join('، '); r.section = sec; r.all = k.all; r.back = k.back; r.kids = k.kids.length; r.wait = wait; r.reasons = JSON.stringify(rs); r.acts = acts.join('\n').slice(0, 3000);
    if (old) update_(T.leftRep, r); else append_(T.leftRep, [r]); return { status: 'ok', to: to }; });
}
API_FUNCS.leftSend = leftSend;
function leftScope_(u, c) { return !!c && (deskTab_(u) ? deskScope_(u, c.branch, c.program) : inScope_(u, c)); }
function leftTerms_(u) {   // الترمات الأساسية اللي ليها ترم قبلها: الجاي والحالي الأول، وبعدهم القديم
  var ord = { 'حالي': 0, 'قادم': 1, 'مقفول': 2 }, now = today_();
  return rows_(T.terms).filter(function (t) { return t.code && !isSmall_(t.program); }).map(termInfo_).filter(function (t) { return prevTerm_(t) && rows_(T.classes).some(function (c) { return c.program === t.program && leftScope_(u, c); }); })
    .sort(function (a, b) { return (ord[a.status] - ord[b.status]) || (b.start || 0) - (a.start || 0); });
}
function leftKids_(u, term) {
  var prev = prevTerm_(term), on = function (e) { return e.status === ENROLLED || e.status === PENDING; }, here = {}, seen = {}, out = [], all = 0, back = 0, br = {}, lv = {}; if (!prev) return { kids: [], all: 0, back: 0, br: br, lv: lv };
  rows_(T.enroll).forEach(function (e) { if (e.term === term.code && on(e)) here[e.student] = true; });
  var add = function (e, kind) { var c = classByName_(e.cls); if (seen[e.student] || !leftScope_(u, c)) return; seen[e.student] = true; all++; var b = br[c.branch] = br[c.branch] || { all: 0, back: 0 }, l = lv[c.level] = lv[c.level] || { all: 0, back: 0 }; b.all++; l.all++;
    if (here[e.student]) { back++; b.back++; l.back++; return; } out.push({ code: e.student, name: e.studentName, cls: e.cls, branch: c.branch, level: c.level, kind: kind }); };
  rows_(T.enroll).forEach(function (e) { if (e.term === prev.code && on(e)) add(e, 'ما سجّلش'); });
  rows_(T.enroll).forEach(function (e) { if (e.status === WITHDRAWN && (e.term === prev.code || e.term === term.code)) add(e, 'انسحب'); });
  return { kids: out, all: all, back: back, br: br, lv: lv, prev: prev };
}
function leftHome(code, termCode) {
  var u = need_(code); if (!leftSee_(u)) throw new Error('الصفحة دي للفرونت ديسك والمنسق والإدارة');
  var ts = leftTerms_(u), term = ts.filter(function (t) { return t.code === norm_(termCode); })[0]; if (!term) term = ts.filter(function (t) { return t.status === 'قادم' && t.start && t.start <= addDays_(today_(), 45); })[0] || ts[0];
  if (!term) return { terms: [], kids: [] };
  var k = leftKids_(u, term), rec = {}, bn = {}, cb = {}; rows_(T.branches).forEach(function (b) { bn[b.code] = b.name; }); rows_(T.left).forEach(function (r) { if (r.term === term.code) rec[r.student] = r; });
  k.kids.forEach(function (x) { var r = rec[x.code] || {}; x.reason = norm_(r.reason); x.note = norm_(r.note); x.back = norm_(r.back); x.by = norm_(r.byName); x.at = norm_(r.time).slice(0, 10); x.co = norm_(r.coNote); x.coBy = norm_(r.coBy); x.branchName = bn[x.branch] || x.branch; if (cb[x.branch] === undefined) cb[x.branch] = leftEdit_(u, x.branch); x.can = cb[x.branch]; });
  var sec = programOf_(term.program).section, boss = leftBoss_(u, sec), mineR = find_(T.leftRep, function (q) { return q.term === term.code && q.by === u.code; });
  var reps = !boss ? [] : rows_(T.leftRep).filter(function (q) { return q.term === term.code && q.by !== u.code; }).map(function (q) { return { by: q.byName, at: norm_(q.time).slice(0, 10), branch: list_(q.branch).map(function (z) { return bn[z] || z; }).join('، '), all: num_(q.all), back: num_(q.back), kids: num_(q.kids), wait: num_(q.wait), reasons: jparse_(q.reasons, {}), acts: norm_(q.acts) }; });
  var arr = function (o, nm) { return Object.keys(o).sort().map(function (q) { return { name: nm ? nm[q] || q : q, all: o[q].all, back: o[q].back }; }); };
  return { terms: ts.map(function (t) { return { code: t.code, name: t.name + (ts.some(function (z) { return z.code !== t.code && z.program !== t.program; }) ? ' — ' + programOf_(t.program).name : '') }; }), term: term.code, termName: term.name, prevName: k.prev ? k.prev.name : '', start: term.start ? norm_(term.start).slice(0, 10) : '', begun: !!term.start && term.start <= today_(),
           all: k.all, back: k.back, kids: k.kids, byBranch: arr(k.br, bn), byLevel: arr(k.lv), reasons: optList_('leftReason'), backs: LEFT_BACK_, canEdit: k.kids.some(function (x) { return x.can; }) || deskOn_() && has_(u, DESK_EDIT), canCo: canPlan_(u),
           boss: boss, reports: reps, to: canPlan_(u) && !boss ? leftBosses_(sec, u.code) : [], sent: mineR ? norm_(mineR.time).slice(0, 10) : '' };
}
function leftSave(code, termCode, student, d) {
  var u = need_(code), term = termByCode_(norm_(termCode)); d = d || {}; if (!term || !leftSee_(u)) throw new Error('مش ضمن صلاحياتك');
  var k = leftKids_(u, term).kids.filter(function (x) { return x.code === norm_(student); })[0]; if (!k) throw new Error('الطفل ده اتسكّن خلاص، أو مش ضمن صلاحياتك');
  var co = d.co !== undefined; if (co ? !canPlan_(u) : !leftEdit_(u, k.branch)) throw new Error(co ? 'الجزء ده للمنسق' : 'السبب بيكتبه الفرونت ديسك');
  var re = norm_(d.reason), bk = norm_(d.back); if (!co) { if (optList_('leftReason').indexOf(re) === -1) throw new Error('اختار السبب'); if (bk && LEFT_BACK_.indexOf(bk) === -1) throw new Error('اختار: ممكن يرجع؟'); if (/\d{8,}/.test(norm_(d.note).replace(/[\s-]/g, ''))) throw new Error('من غير أرقام تليفونات'); }
  return editRow_(T.left, function () {
    var r = find_(T.left, function (x) { return x.term === term.code && x.student === k.code; }), old = r; r = r || { id: nextRowId_(T.left, 'F'), term: term.code, student: k.code };
    r.studentName = k.name; r.cls = k.cls; r.branch = k.branch; r.level = k.level;
    if (co) { r.coNote = norm_(d.co).slice(0, 500); r.coBy = r.coNote ? u.name : ''; } else { r.time = new Date(); r.by = u.code; r.byName = u.name; r.reason = re; r.note = norm_(d.note).slice(0, 600); r.back = bk; }
    if (old) update_(T.left, r); else append_(T.left, [r]); return { status: 'ok' }; });
}
API_FUNCS.leftHome = leftHome; API_FUNCS.leftSave = leftSave;

// ---------- 💡 ذاكرة الحلقات ----------
// استبيان المربي بعد الحلقة متجمع لكل حلقة في كل مستوى، من كل الفروع والترمات. متوسطات وكلام من غير أسامي، ومعاه ملاحظة للي هيعملها الترم الجاي.
T.sesMemo = { name: 'ذاكرة_الحلقات', cols: [['time', 'آخر تعديل'], ['by', 'كود اللي كتب'], ['byName', 'اللي كتب'], ['program', 'البرنامج'], ['level', 'المستوى'], ['session', 'الحلقة'], ['status', 'الحالة'], ['note', 'ملاحظة للي هيعملها']] };
var MEMO_ST_ = ['محتاجة تعديل', 'اتعدّلت', 'تمام زي ما هي'];
function canMemo_(u) { return has_(u, FOLLOW_ROLES.concat([ROLES.content])); }
function memoProgs_(u) { return rows_(T.programs).filter(function (p) { return p.code && (isAdmin_(u) || !u.section.length || u.section.indexOf(p.section) !== -1) && (!u.branch.length || rows_(T.classes).some(function (c) { return c.program === p.code && u.branch.indexOf(c.branch) !== -1; })); }); }
function sesMemory(code, program, level) {
  var u = need_(code); if (!canMemo_(u)) throw new Error('الصفحة دي للمنسق والأكاديمي والمحتوى والإدارة');
  var cl = {}, ps = memoProgs_(u), rs = [], cnt = {}; rows_(T.classes).forEach(function (c) { cl[c.name] = c; });
  rows_(T.surveyA).forEach(function (r) { var c = r.survey === 'coach' ? cl[r.cls] : null; if (!c || !num_(r.session)) return; rs.push({ p: c.program, l: norm_(r.level) || c.level, n: Number(r.session), r: r }); cnt[c.program] = (cnt[c.program] || 0) + 1; });
  var pr = ps.filter(function (p) { return p.code === norm_(program); })[0] || ps.slice().sort(function (a, b) { return (cnt[b.code] || 0) - (cnt[a.code] || 0); })[0]; if (!pr) return { programs: [], levels: [], list: [] };
  var lv = rows_(T.levels).filter(function (l) { return l.section === pr.section; }).map(function (l) { return l.name; }), lc = {}; rs.forEach(function (x) { if (x.p === pr.code) lc[x.l] = (lc[x.l] || 0) + 1; });
  var L = lv.indexOf(norm_(level)) !== -1 ? norm_(level) : lv.slice().sort(function (a, b) { return (lc[b] || 0) - (lc[a] || 0); })[0] || '', qs = surveyQs_('coach'), ts = {}, by = {};
  rows_(T.terms).forEach(function (t) { ts[t.code] = t.name; }); var term = currentTerm_(pr.code) || rows_(T.terms).filter(function (t) { return t.program === pr.code; }).map(termInfo_).slice(-1)[0];
  var at = function (n) { return by[n] = by[n] || { n: n, lab: term ? sLab_(term, n) : String(n), count: 0, terms: [], sum: {}, ch: {}, notes: [], memo: null }; };
  rs.forEach(function (x) { if (x.p !== pr.code || x.l !== L) return; var o = at(x.n), a = jparse_(x.r.answers, {}), tn = ts[x.r.term] || ''; o.count++; if (tn && o.terms.indexOf(tn) === -1) o.terms.push(tn);
    qs.forEach(function (q) { var v = a[q.key]; if (v == null || v === '') return; if (q.type === 'scale' || q.type === 'nps') { var s = o.sum[q.key] = o.sum[q.key] || [0, 0]; s[0] += Number(v); s[1]++; } else if (q.type === 'choice') { var h = o.ch[q.key] = o.ch[q.key] || {}; h[v] = (h[v] || 0) + 1; } else if (q.type === 'text') o.notes.push({ t: tn, x: String(v) }); }); });
  rows_(T.sesMemo).forEach(function (r) { if (r.program === pr.code && r.level === L) at(Number(r.session)).memo = { status: norm_(r.status), note: norm_(r.note), by: r.byName, at: norm_(r.time).slice(0, 10) }; });
  return { programs: ps.map(function (p) { return { code: p.code, name: p.name, n: cnt[p.code] || 0 }; }), program: pr.code, levels: lv.map(function (l) { return { name: l, n: lc[l] || 0 }; }), level: L, max: term ? term.sessions : 0, status: MEMO_ST_, canEdit: canMemo_(u) && !isQualityOnly_(u),
           q: qs.filter(function (q) { return q.type === 'scale' || q.type === 'nps' || q.type === 'choice'; }).map(function (q) { return { key: q.key, text: q.text, type: q.type }; }),
           list: Object.keys(by).map(Number).sort(function (a, b) { return a - b; }).map(function (n) { var o = by[n], av = {}; Object.keys(o.sum).forEach(function (k) { av[k] = Math.round(o.sum[k][0] / o.sum[k][1] * 10) / 10; }); return { n: o.n, lab: o.lab, count: o.count, terms: o.terms, avg: av, ch: o.ch, notes: o.notes, memo: o.memo }; }) };
}
function sesMemoSave(code, program, level, n, d) {
  var u = need_(code); d = d || {}; if (!canMemo_(u) || isQualityOnly_(u) || !memoProgs_(u).some(function (p) { return p.code === norm_(program); })) throw new Error('مش ضمن صلاحياتك');
  var st = norm_(d.status), sec = programOf_(program).section; n = num_(n); if (st && MEMO_ST_.indexOf(st) === -1) throw new Error('اختار الحالة'); if (!(n >= 1 && n <= 200) || !rows_(T.levels).some(function (l) { return l.section === sec && l.name === norm_(level); })) throw new Error('اختار المستوى والحلقة');
  return editRow_(T.sesMemo, function () { var r = find_(T.sesMemo, function (x) { return x.program === norm_(program) && x.level === norm_(level) && Number(x.session) === n; }), old = r; r = r || { program: norm_(program), level: norm_(level), session: n }; r.time = new Date(); r.by = u.code; r.byName = u.name; r.status = st; r.note = norm_(d.note).slice(0, 1000); if (old) update_(T.sesMemo, r); else append_(T.sesMemo, [r]); return { status: 'ok' }; });
}
API_FUNCS.sesMemory = sesMemory; API_FUNCS.sesMemoSave = sesMemoSave;
// المربي بيلاقي الملاحظة أول الحلقة
(function () { var gs = API_FUNCS.getSession; API_FUNCS.getSession = function (code, clsName) { var r = gs.apply(null, arguments), c = r && r.session ? classByName_(clsName) : null; if (c) { var m = find_(T.sesMemo, function (x) { return x.program === c.program && x.level === c.level && Number(x.session) === Number(r.session.n) && norm_(x.note); }); if (m) r.memo = norm_(m.note); } return r; }; })();

// ---------- 🤝 الكو-كوتش ----------
// الكو-كوتش = خانة «assistant» في المجموعة: بينزل مع المربي بنفس صلاحياته في المجموعة دي. هنا التعيين والمتابعة لحد ما يبقى كوتش.
T.coNotes = { name: 'متابعة_الكو_كوتش', cols: [['id', 'الرقم'], ['time', 'الوقت'], ['by', 'كود اللي كتب'], ['byName', 'اللي كتب'], ['term', 'الترم'], ['cls', 'المجموعة'], ['coach', 'كود الكو-كوتش'], ['coachName', 'الكو-كوتش'], ['did', 'عمل إيه في الحلقة'], ['good', 'عمله كويس'], ['next', 'يشتغل على إيه'], ['ready', 'جاهز يبقى كوتش؟']] };
var CO_READY_ = ['لسه بيتعلم', 'قرّب', 'جاهز يبقى كوتش'];
function coStaff_(u) { return isAdmin_(u) || has_(u, [ROLES.coord, ROLES.academic, ROLES.gm, ROLES.bm]); }
function coReady_(code) { var r = rows_(T.coNotes).filter(function (x) { return x.coach === code && norm_(x.ready); }).slice(-1)[0]; return r ? r.ready : ''; }
// الكو-كوتش اتعيّن من صفحة «الكو-كوتش» يوم كذا: الحلقات اللي قبلها ما بتتحسبلوش (ساعات ولا عدد). من غير سجل = معاهم من الأول
function coSince_(c) { var a = norm_(c.assistant), m = CACHE_['#co']; if (!a) return null; if (!m) { m = CACHE_['#co'] = {}; rows_(T.audit).forEach(function (r) { if (r.field === 'الكو-كوتش') m[r.key] = r; }); } var x = m[c.name]; return x && norm_(x.to) === a ? startOfDay_(asDate_(x.time)) : null; }
function coIn_(c, d) { if (!norm_(c.assistant)) return false; var s = coSince_(c); return !s || !d || startOfDay_(d) >= s; }
function t12_(t) { if (!t) return ''; var h = Number(t.slice(0, 2)), m = t.slice(3, 5); return (h % 12 || 12) + (m === '00' ? '' : ':' + m) + (h < 12 ? ' الصبح' : ' بعد الضهر'); }
function coTerm_(c, on) { var t = null; rows_(T.terms).forEach(function (r) { if (r.program !== c.program || r.status !== 'حالي' && r.status !== 'قادم') return; if (!on[r.code]) on[r.code] = classesIn_(termInfo_(r)); if (on[r.code][c.name] && (!t || r.status === 'حالي')) t = r; }); return t; }
function coNoteView_(r) { return { id: r.id, at: norm_(r.time).slice(0, 10), by: r.byName, cls: r.cls, did: list_(r.did), good: norm_(r.good), next: norm_(r.next), ready: norm_(r.ready) }; }
function coHome(code) {
  var u = need_(code), staff = has_(u, FOLLOW_ROLES), users = usersByCode_(), on = {}, list = [], free = [], was = [], tn = {}; rows_(T.terms).forEach(function (t) { tn[t.code] = t.name; });
  if (!staff && !has_(u, [ROLES.coach])) throw new Error('الصفحة دي للمنسق والمربي');
  rows_(T.classes).forEach(function (c) {
    var see = staff && inScope_(u, c) || isClassCoach_(u, c); if (!see) return; var t = coTerm_(c, on), a = norm_(c.assistant);
    if (!t) return; if (!a) { if (staff) free.push({ cls: c.name, coach: users[c.coach] ? users[c.coach].name : '' }); return; }
    var term = termInfo_(t), ns = rows_(T.coNotes).filter(function (r) { return r.coach === a; }), off = {}; rows_(T.apol).forEach(function (r) { if (r.status !== 'ملغي' && r.term === term.code && r.cls === c.name && r.coach === a) off[Number(r.session)] = true; });
    var past = rows_(T.classes).filter(function (x) { return x.name !== c.name && x.assistant === a && !coTerm_(x, on); }).length;
    list.push({ code: a, name: users[a] ? users[a].name : a, cls: c.name, term: t.name, coach: users[c.coach] ? users[c.coach].name : '', done: classLogRows_(term, c.name).filter(function (lg) { return lg.mode !== 'بديل' && !off[Number(lg.session)] && coIn_(c, asDate_(lg.date || lg.time)); }).length, since: coSince_(c) ? norm_(coSince_(c)).slice(0, 10) : '', past: past, ready: coReady_(a), me: a === u.code, can: a !== u.code && (coStaff_(u) || c.coach === u.code), notes: ns.map(coNoteView_).reverse() });
  });
  // كانوا كو-كوتش في مجموعة قديمة، ودلوقتي كوتش
  if (staff) { var seen = {}; rows_(T.classes).forEach(function (c) { var a = norm_(c.assistant); if (!a || seen[a] || coTerm_(c, on) || !inScope_(u, c) || !users[a]) return; var now = coachClasses_(a).filter(function (x) { return x.coach === a && coTerm_(x, on); })[0]; seen[a] = true; was.push({ name: users[a].name, cls: c.name, now: now ? now.name : '', ready: coReady_(a) }); }); }
  return { staff: staff, canSet: staff && canPlan_(u), list: list, free: free, was: was, tasks: optList_('coTask'), ready: CO_READY_, canReady: coStaff_(u), coaches: staff && canPlan_(u) ? activeCoaches_().filter(function (x) { return !u.branch.length || !list_(x.branch).length || list_(x.branch).some(function (b) { return u.branch.indexOf(b) !== -1; }); }) : [] };
}
function coSet(code, clsName, coach, force) {
  var u = need_(code); if (!canPlan_(u)) throw new Error('الكو-كوتش بيحدده المنسق'); var x = norm_(coach) ? needCoachUser_(coach) : null;
  return editRow_(T.classes, function () { var c = classByName_(clsName), t = c ? coTerm_(c, {}) : null; if (!c || !inScope_(u, c)) throw new Error('المجموعة دي مش ضمن صلاحياتك'); if (!t) throw new Error('المجموعة دي مش في ترم حالي أو قادم'); if (x && x.code === norm_(c.coach)) throw new Error(x.name + ' هو مربي المجموعة نفسها');
    if (x) { var cl = coachClash_(x.code, c, classesNear_(termInfo_(t))); if (cl && !force) return { warn: x.name + ' عنده ' + cl.name + ' في نفس اليوم' + (slotKey_(cl.slot) && slotKey_(c.slot) ? ' والميعاد' : '') }; }
    audit_(u.name, 'المجموعات', c.name, 'الكو-كوتش', norm_(c.assistant), x ? x.code : ''); setCell_(T.classes, c._r, 'assistant', x ? x.code : ''); return { status: 'ok' }; });
}
function coNote(code, coach, clsName, d) {
  var u = need_(code), c = classByName_(clsName), a = norm_(coach); d = d || {}; if (!c || norm_(c.assistant) !== a || !a) throw new Error('الكو-كوتش ده مش في المجموعة دي'); if (a === u.code) throw new Error('الملاحظات بيكتبها المربي أو المنسق');
  if (!(coStaff_(u) && inScope_(u, c)) && c.coach !== u.code) throw new Error('مش ضمن صلاحياتك'); var tasks = optList_('coTask'), did = (d.did || []).map(norm_).filter(function (x) { return tasks.indexOf(x) !== -1; }), good = norm_(d.good).slice(0, 500), next = norm_(d.next).slice(0, 500), rd = coStaff_(u) ? norm_(d.ready) : '';
  if (rd && CO_READY_.indexOf(rd) === -1) throw new Error('اختار الحالة'); if (!did.length && !good && !next && !rd) throw new Error('اكتب حاجة واحدة على الأقل'); var t = coTerm_(c, {}), x = usersByCode_()[a];
  return editRow_(T.coNotes, function () { append_(T.coNotes, [{ id: nextRowId_(T.coNotes, 'K'), time: new Date(), by: u.code, byName: u.name, term: t ? t.code : '', cls: c.name, coach: a, coachName: x ? x.name : '', did: did.join('، '), good: good, next: next, ready: rd }]); return { status: 'ok' }; });
}
API_FUNCS.coHome = coHome; API_FUNCS.coSet = coSet; API_FUNCS.coNote = coNote;

// الواجهة بتظهر زراير v8.5 لو السيرفر رجّع x85 • co = المربي في مجموعة فيها كو-كوتش (أو هو الكو-كوتش)
(function () { var lg = API_FUNCS.login; API_FUNCS.login = function (code) { var r = lg.apply(null, arguments); if (r && r.success) { var u = userByCode_(code); r.x85 = 1; r.mem = u && canMemo_(u) ? 1 : 0; if (u && has_(u, [ROLES.coach])) { var on = {}; r.co = rows_(T.classes).some(function (c) { return norm_(c.assistant) && isClassCoach_(u, c) && coTerm_(c, on); }) ? 1 : 0; } } return r; }; })();
// في قايمة «حدد المربي»: الكو-كوتش اللي بقى جاهز متعلّم عليه
(function () { var dh = API_FUNCS.deskHome; API_FUNCS.deskHome = function () { var r = dh.apply(null, arguments); if (r && r.team && rows_(T.coNotes).length) r.team.forEach(function (x) { if (coReady_(x.code) === CO_READY_[2] && !x.groups.length) x.name += ' 🌳 (كو-كوتش جاهز)'; }); return r; }; })();
// ---------- 🔔 تنبيهات v8.5 ----------
function v85Alerts_(u, coach, coord) {
  var out = [], now = today_(), H = Number(cfg_('notifyHour')) || 11, H1 = [{ s: 'a', at: 0 }];
  if (coach) { trainNext_(u).forEach(function (m) { var d = parseDate_(m.date), t = [m.track, m.title].filter(Boolean).join(' • '); if (d > addDays_(now, 14)) return;
      out.push({ key: 'train|' + m.id + '|' + m.date, hot: d <= addDays_(now, 1), icon: '🎓', title: 'تدريب ' + dueWord_(d) + (m.at ? ' الساعة ' + t12_(m.at) : ''), text: (t || 'تدريب المربيين') + (m.forName ? ' • ' + (m.forName === TRAIN_GEN ? 'تدريب عام' : m.forName) : '') + (m.mode ? ' • ' + m.mode : ''), go: { v: 'mymeet' }, push: H1.concat([{ s: 'b', at: atHour_(addDays_(d, -1), H) }]), d: d.getTime() }); });
    var ns = rows_(T.coNotes).filter(function (r) { return r.coach === u.code && daysSince_(asDate_(r.time)) < 7; }).slice(-1)[0]; if (ns) out.push({ key: 'conote|' + ns.id, hot: false, icon: '🤝', title: 'ملاحظة جديدة على شغلك مع المجموعة', text: ns.byName + ' • ' + ns.cls, go: { v: 'co' }, push: H1, pt: ns.cls }); }
  if (coord) rows_(T.meet).forEach(function (m) { if (m.kind !== TRAIN_KIND || !scopeOk_(u, m)) return; var d = asDate_(m.date); if (!d || startOfDay_(d) > now || daysSince_(d) > 14 || rows_(T.meetAtt).some(function (r) { return r.meet === m.id; })) return;
    out.push({ key: 'trainatt|' + m.id, hot: true, icon: '🎓', title: 'سجّل حضور التدريب', text: [norm_(m.track), norm_(m.title), dueWord_(startOfDay_(d))].filter(Boolean).join(' • '), go: { v: 'train' }, push: [{ s: 'a', at: atHour_(d, 18) }], d: d.getTime() }); });
  rows_(T.leftRep).forEach(function (q) { var at = asDate_(q.time); if (q.by === u.code || !at || daysSince_(at) > 14 || !leftBoss_(u, q.section)) return; out.push({ key: 'leftrep|' + q.id + '|' + norm_(at).slice(0, 10), hot: false, icon: '📬', title: 'تقرير «ما كملوش» من ' + q.byName, text: 'رجع ' + q.back + ' من ' + q.all, go: { v: 'left' }, push: H1 }); });
  var desk = deskOn_() && has_(u, [ROLES.desk]); if (desk || coord && canPlan_(u)) { leftTerms_(u).filter(function (t) { return t.start && t.status !== 'مقفول' && now >= addDays_(t.start, -7) && now < addDays_(t.start, 60); }).forEach(function (t) {
      var ks = leftKids_(u, t).kids, rec = {}, wait = 0, got = 0; if (!ks.length) return; rows_(T.left).forEach(function (r) { if (r.term === t.code) rec[r.student] = r; }); ks.forEach(function (k) { var r = rec[k.code]; if (!r || !norm_(r.reason)) { if (leftEdit_(u, k.branch)) wait++; } else if (!norm_(r.coNote)) got++; });
      if (wait) out.push({ key: 'left|' + t.code + '|' + wait, hot: false, icon: '↩️', title: 'اسأل أهاليهم ما كملوش ليه: ' + wait, text: t.name, go: { v: 'left' }, push: [] });
      if (coord && got) out.push({ key: 'leftco|' + t.code + '|' + got, hot: false, icon: '↩️', title: 'أسباب جديدة لأطفال ما كملوش: ' + got, text: 'الفرونت ديسك كتبها، ومستنية ردك', go: { v: 'left' }, push: H1, pt: t.name }); }); }
  return out;
}

// ======================================================================
//   v7.1: 🔒 كود المستخدم الداخلي ممكن يكون هو كود دخوله، فما بيخرجش من السيرفر لحد غير الأدمن.
//   الشاشات بتستلم بداله «~U» + رقم صف المستخدم، والسيرفر بيرجّعه للكود لما ييجي في أي طلب.
//   أول خانة في الطلب (كود اللي داخل) ما بتتترجمش، فالبديل ده ما ينفعش للدخول.
//   لازم الجزء ده يفضل آخر حاجة في الملف (بيلف كل الـ API).
// ======================================================================
function codeMaps_() {
  var m = { out: Object.create(null), in: Object.create(null) };
  rows_(T.users).forEach(function (u) { if (!u.code) return; m.out[u.code] = '~U' + u._r; m.in['~U' + u._r] = u.code; });
  return m;
}
function swapText_(s, map) { return map[s] || (/\d{6}|~U\d/.test(s) ? s.replace(/~U\d+|\d{6,}/g, function (x) { return map[x] || x; }) : s); }   // «كود|حاجة تانية» كمان
function swapDeep_(o, map) {
  if (typeof o === 'string') return swapText_(o, map);
  if (!o || typeof o !== 'object' || typeof o.getTime === 'function') return o;
  if (Array.isArray(o)) return o.map(function (x) { return swapDeep_(x, map); });
  var r = {}; Object.keys(o).forEach(function (k) { r[swapText_(k, map)] = swapDeep_(o[k], map); }); return r;
}
Object.keys(API_FUNCS).forEach(function (name) {
  var fn = API_FUNCS[name];
  API_FUNCS[name] = function () {
    var args = [].slice.call(arguments), rest = args.slice(1);
    if (rest.length && JSON.stringify(rest).indexOf('~U') !== -1) { var i = codeMaps_().in; args = [args[0]].concat(rest.map(function (x) { return swapDeep_(x, i); })); }
    var out = fn.apply(null, args), u = typeof args[0] === 'string' || typeof args[0] === 'number' ? userByCode_(args[0]) : null;
    return !u || isAdmin_(u) ? out : swapDeep_(out, codeMaps_().out);
  };
});
