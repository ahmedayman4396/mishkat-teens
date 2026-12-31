// v7.1 + v7.4: تابات وأعمدة جديدة — علشان النسخة الليلية (mirrorToSheet) تنسخها من Supabase للشيت
T.split = { name: 'ضم_وتقسيم_الحلقات', cols: [['id', 'الرقم'], ['time', 'وقت التسجيل'], ['by', 'كود اللي وزّع'], ['byName', 'اللي وزّع'], ['term', 'الترم'], ['cls', 'المجموعة'], ['session', 'الحلقة'],
            ['into', 'اتضمت على مجموعة'], ['coach', 'كود المربي'], ['coachName', 'المربي'], ['kids', 'أكواد الأطفال'], ['reason', 'السبب'], ['status', 'الحالة'],
            ['doneAt', 'اتسجلت'], ['present', 'حاضر'], ['absent', 'غايب']] };
T.trash = { name: 'حلقات_اتمسحت', cols: [['id', 'الرقم'], ['time', 'وقت المسح'], ['by', 'كود اللي مسح'], ['byName', 'اللي مسح'], ['term', 'الترم'], ['cls', 'المجموعة'], ['session', 'الحلقة'],
            ['coachName', 'اللي كان مسجّلها'], ['reason', 'السبب'], ['status', 'الحالة'], ['snap', 'نسخة قبل المسح']] };
T.kpiX = { name: 'بنود_KPI_إضافية', cols: [['id', 'الرقم'], ['time', 'وقت الإضافة'], ['byName', 'اللي ضاف'], ['name', 'البند'], ['note', 'الشرح'], ['w', 'الوزن'], ['when', 'الوقت'], ['weeks', 'الأسابيع'], ['term', 'الترم (فاضي = طول السنة)'], ['program', 'البرنامج (فاضي = الكل)'], ['active', 'نشط']] };
T.kpiS = { name: 'درجات_KPI_إضافية', cols: [['time', 'الوقت'], ['by', 'كود اللي سجّل'], ['byName', 'اللي سجّل'], ['item', 'رقم البند'], ['term', 'الترم'], ['point', 'الميعاد'], ['date', 'تاريخ الميعاد'], ['coach', 'كود المربي'], ['coachName', 'المربي'], ['v', 'الدرجة'], ['note', 'ملاحظة']] };
if (!T.terms.cols.some(function (c) { return c[0] === 'hours'; })) T.terms.cols.push(['hours', 'مدة الحلقة (ساعات)']);
if (!T.meet.cols.some(function (c) { return c[0] === 'hours'; })) T.meet.cols.push(['hours', 'المدة (ساعات)']);
// v7.4
T.slots = { name: 'خطة_المجموعات', cols: [['id', 'الرقم'], ['time', 'وقت الإضافة'], ['by', 'كود اللي ضاف'], ['byName', 'اللي ضاف'], ['term', 'الترم'], ['branch', 'الفرع'], ['level', 'المستوى'],
            ['day', 'اليوم'], ['slot', 'الميعاد'], ['gender', 'بنين / بنات / مختلط'], ['capacity', 'السعة'], ['kids', 'عدد المهتمين'], ['note', 'ملاحظة'], ['from', 'جه من'], ['status', 'الحالة'],
            ['cls', 'المجموعة اللي اتفتحت'], ['decidedBy', 'اللي قرر'], ['decidedAt', 'وقت القرار'], ['reason', 'سبب الرفض']] };
if (!T.classes.cols.some(function (c) { return c[0] === 'slot'; })) T.classes.cols.push(['slot', 'الميعاد']);
if (!T.criteria.cols.some(function (c) { return c[0] === 'active'; })) T.criteria.cols.push(['active', 'نشط']);
// v7.7
if (!T.programs.cols.some(function (c) { return c[0] === 'parts'; })) T.programs.cols.push(['parts', 'الحلقة على أجزاء (نعم / لا)']);
// أعمدة اختبارات دار (v6.7) اللي كانت ناقصة من النسخة الليلية
[['topics', 'مواضيع الأسئلة'], ['t1', 'تجويد س1'], ['t2', 'تجويد س2'], ['t3', 'تجويد س3']].forEach(function (x) { if (!T.exams.cols.some(function (c) { return c[0] === x[0]; })) T.exams.cols.push(x); });
// v8.0: التذكير بالتسميع، وإمتى المربي قال إنه بعت كل مهمة
[['familyAsk', 'تذكير الأهالي بالتسميع'], ['coachSent', 'المربي قال إنه بعت (تفاصيل)']].forEach(function (x) { if (!T.classLog.cols.some(function (c) { return c[0] === x[0]; })) T.classLog.cols.push(x); });
// v8.1: نوع الحلقة ومعاييره
if (!T.classLog.cols.some(function (c) { return c[0] === 'stype'; })) T.classLog.cols.push(['stype', 'نوع الحلقة (فاضي = عادية)']);
// v8.3
if (!T.meetAtt.cols.some(function (c) { return c[0] === 'hours'; })) T.meetAtt.cols.push(['hours', 'ساعاته (لو غير مدة الاجتماع)']);
for (var y81 = 1; y81 <= 8; y81++) if (!T.evals.cols.some(function (c) { return c[0] === 'y' + y81; })) T.evals.cols.push(['y' + y81, 'نوع الحلقة: معيار ' + y81]);
