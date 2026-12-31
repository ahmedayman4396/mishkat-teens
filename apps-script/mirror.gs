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
// v8.4: معايير أكتر لأنواع الحلقات والأقسام الجديدة، مهام إضافية بعد الحلقة، وجداول المهام والأنواع وقبل التسجيل
for (var y84 = 9; y84 <= 16; y84++) if (!T.evals.cols.some(function (c) { return c[0] === 'y' + y84; })) T.evals.cols.push(['y' + y84, 'نوع الحلقة: معيار ' + y84]);
for (var x84 = 7; x84 <= 10; x84++) if (!T.evals.cols.some(function (c) { return c[0] === 'x' + x84; })) T.evals.cols.push(['x' + x84, 'معيار ' + x84]);
for (var k84 = 1; k84 <= 4; k84++) if (!T.classLog.cols.some(function (c) { return c[0] === 'tk' + k84; })) T.classLog.cols.push(['tk' + k84, 'مهمة إضافية ' + k84]);
T.taskDefs = { name: 'مهام_الحلقة', cols: [['key', 'الكود'], ['name', 'المهمة'], ['icon', 'الأيقونة'], ['say', 'التذكير اللي بيوصل للمربي'], ['days', 'بعد الحلقة بكام يوم'], ['section', 'القسم (فاضي = الكل)'],
               ['once', 'مرة واحدة لو الحلقة على كذا يوم'], ['msg', 'رسالة جاهزة للأهالي'], ['active', 'شغالة'], ['from', 'من حلقات يوم'], ['to', 'لحد حلقات يوم']] };
T.stypes = { name: 'أنواع_الحلقات', cols: [['key', 'الكود'], ['name', 'النوع'], ['icon', 'الأيقونة'], ['section', 'القسم (فاضي = اللي ليه معايير للنوع ده)'], ['noQ', 'من غير تسميع'], ['trip', 'يوم نزول (حضور كل المربيين بساعاتهم)'], ['active', 'شغال']] };
T.leads = { name: 'قبل_التسجيل', cols: [['id', 'الرقم'], ['time', 'وقت الطلب'], ['by', 'كود اللي سجّل'], ['byName', 'اللي سجّل'], ['term', 'الترم'], ['student', 'كود الطالب'], ['studentName', 'اسم الطالب'], ['branch', 'الفرع'],
            ['wait', 'مستني مكان'], ['level', 'المستوى المطلوب'], ['day', 'اليوم المناسب'], ['note', 'ملاحظة'],
            ['tCls', 'مجموعة التجربة'], ['tSession', 'حلقة التجربة'], ['tRes', 'نتيجة التجربة'], ['tNote', 'رأي المربي'], ['tBy', 'المربي'],
            ['place', 'تحديد المستوى'], ['pLevel', 'مستوى القرآن'], ['pHifz', 'الحفظ (1–5)'], ['pTajweed', 'التجويد (1–5)'], ['pNote', 'ملاحظة قسم القرآن'], ['pBy', 'اللي حدد المستوى'], ['pAt', 'وقت التحديد'], ['closed', 'اتقفل'], ['reason', 'السبب']] };
// v8.5: التدريبات (أعمدة في الاجتماعات)، ما كملوش، ذاكرة الحلقات، ومتابعة الكو-كوتش
[['track', 'محور التدريب'], ['content', 'نوتس على المحتوى'], ['at', 'الساعة'], ['forTerm', 'التدريب لأنهي ترم (فاضي = من التاريخ)']].forEach(function (x) { if (!T.meet.cols.some(function (c) { return c[0] === x[0]; })) T.meet.cols.push(x); });
T.left = { name: 'ما_كملوش', cols: [['id', 'الرقم'], ['time', 'آخر تعديل'], ['by', 'كود اللي كتب'], ['byName', 'اللي كتب'], ['term', 'الترم'], ['student', 'كود الطالب'], ['studentName', 'اسم الطالب'], ['cls', 'كان في مجموعة'], ['branch', 'الفرع'], ['level', 'المستوى'],
           ['reason', 'السبب'], ['note', 'كلام الأهل'], ['back', 'ممكن يرجع؟'], ['coNote', 'هنعمل إيه (المنسق)'], ['coBy', 'المنسق']] };
T.sesMemo = { name: 'ذاكرة_الحلقات', cols: [['time', 'آخر تعديل'], ['by', 'كود اللي كتب'], ['byName', 'اللي كتب'], ['program', 'البرنامج'], ['level', 'المستوى'], ['session', 'الحلقة'], ['status', 'الحالة'], ['note', 'ملاحظة للي هيعملها']] };
T.coNotes = { name: 'متابعة_الكو_كوتش', cols: [['id', 'الرقم'], ['time', 'الوقت'], ['by', 'كود اللي كتب'], ['byName', 'اللي كتب'], ['term', 'الترم'], ['cls', 'المجموعة'], ['coach', 'كود الكو-كوتش'], ['coachName', 'الكو-كوتش'], ['did', 'عمل إيه في الحلقة'], ['good', 'عمله كويس'], ['next', 'يشتغل على إيه'], ['ready', 'جاهز يبقى كوتش؟']] };
T.leftRep = { name: 'تقارير_ما_كملوش', cols: [['id', 'الرقم'], ['time', 'وقت الإرسال'], ['by', 'كود المنسق'], ['byName', 'المنسق'], ['term', 'الترم'], ['branch', 'الفرع'], ['section', 'القسم'], ['all', 'كانوا كام'], ['back', 'رجعوا'], ['kids', 'ما كملوش'], ['wait', 'من غير سبب'], ['reasons', 'الأسباب'], ['acts', 'هنعمل إيه']] };
