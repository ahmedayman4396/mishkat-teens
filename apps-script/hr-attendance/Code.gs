/**
 * حضور المربين - HR  |  Web App
 * الشيت: «حضور المربين - HR»
 * الأدوار: أدمن، منسق (يسجّل)، HR ومدير (يشوفوا بس)
 * أول مرة: شغّل setup() من المحرر مرة واحدة.
 */

const SHEET_ID = '1fwqm2kLpEEy1nBPk7NZ66jIJzxDvjSWfepcyU3E76d8';
// الواجهة على GitHub Pages (بتتجنب مشكلة تعدد حسابات جوجل على المتصفح)
const APP_URL = 'https://ahmedayman4396.github.io/mishkat-teens/hr.html';
const APP_VERSION = 'hr-1.0';
const ALL = 'الكل';

const T = {
  coaches: 'المربين',
  sessions: 'سجل الحلقات',
  maqraa: 'سجل المقرأة',
  lists: 'القوائم',
  users: 'المستخدمين',
  terms: 'الترمات',
  acts: 'الأنشطة'
};

// أعمدة التابات (من 0)
const S = { term: 0, week: 1, date: 2, branch: 3, dept: 4, group: 5, coach: 6, status: 7, sub: 8, by: 9, notes: 10, hours: 11, act: 12 };
const M = { term: 0, week: 1, date: 2, branch: 3, coach: 4, att: 5, hours: 6, by: 7, notes: 8 };
const C = { name: 0, branch: 1, dept: 2, coord: 3, start: 4, status: 5, notes: 6, type: 7 };
const U = { name: 0, code: 1, role: 2, dept: 3, branch: 4, active: 5, email: 6 };
const TR = { term: 0, dept: 1, start: 2, weeks: 3, hours: 4 };
const CONTRACTS = ['فول تايم', 'بارت تايم'];
const MONTH_DAY = 25; // يوم التقرير الشهري: الفترة من 25 الشهر اللي فات لحد 24 الشهر ده

const ST = { present: 'حضر', weak: 'مربي ضعاف', floater: 'فلوتر', sub: 'مربي بديل', apol: 'اعتذر بإبلاغ', absent: 'غاب بدون إبلاغ', cancel: 'الحلقة ملغية' };
// الحالات اللي بتتحسب حضور وساعات
const WORK = [ST.present, ST.weak, ST.floater, ST.sub];
function isWork_(st) { return WORK.indexOf(st) >= 0; }
const ROLE_MAP = { 'أدمن': 'admin', 'منسق': 'coord', 'HR': 'hr', 'مدير': 'director' };

/* ===================== Web ===================== */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('حضور المربين - HR')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** الواجهة على GitHub Pages بتكلّم السيرفر هنا: {code, action, payload} */
function doPost(e) {
  let out;
  try {
    const b = JSON.parse(e.postData.contents);
    out = api(b.code, b.action, b.payload);
  } catch (err) {
    out = JSON.stringify({ ok: false, error: 'طلب غير مفهوم' });
  }
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}

/** نقطة الدخول الوحيدة من الواجهة */
function api(code, action, payload) {
  try {
    const user = auth_(code);
    const fn = ACTIONS[action];
    if (!fn) throw new Error('أمر غير معروف');
    return JSON.stringify({ ok: true, data: fn(user, payload || {}) });
  } catch (err) {
    return JSON.stringify({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

const ACTIONS = {
  bootstrap: bootstrap_,
  weekSessions: weekSessions_,
  saveSessions: saveSessions_,
  deleteSession: deleteSession_,
  weekMaqraa: weekMaqraa_,
  saveMaqraa: saveMaqraa_,
  deleteMaqraa: deleteMaqraa_,
  saveCoach: saveCoach_,
  report: report_,
  monthly: monthlyApi_,
  adminData: adminData_,
  saveUser: saveUser_,
  saveTerm: saveTerm_,
  addListItem: addListItem_,
  runMonthlyNow: runMonthlyNow_,
  deleteTerm: deleteTerm_,
  deleteCoach: deleteCoach_,
  deleteUser: deleteUser_,
  removeListItem: removeListItem_,
  gridWeek: gridWeek_,
  saveGrid: saveGrid_,
  saveActivity: saveActivity_,
  deleteActivity: deleteActivity_,
  coachReport: coachReport_
};

/* ===================== Helpers ===================== */

function ss_() { return SpreadsheetApp.openById(SHEET_ID); }

function sh_(name) {
  const s = ss_().getSheetByName(name);
  if (!s) throw new Error('التاب مش موجود: ' + name + ' (شغّل setup)');
  return s;
}

function read_(name) {
  const s = sh_(name);
  const lr = s.getLastRow(), lc = Math.max(s.getLastColumn(), 1);
  if (lr < 2) return [];
  return s.getRange(2, 1, lr - 1, lc).getValues()
    .map((r, i) => ({ r: r, n: i + 2 }))
    .filter(x => x.r.some(v => v !== '' && v !== null));
}

function str_(v) {
  if (v instanceof Date) return fmtDate_(v);
  return String(v == null ? '' : v).trim();
}

function fmtDate_(d) {
  if (!(d instanceof Date) || isNaN(d)) return '';
  return Utilities.formatDate(d, 'Africa/Cairo', 'yyyy-MM-dd');
}

function parseDate_(s) {
  s = str_(s);
  if (!s) return '';
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) throw new Error('التاريخ مش مظبوط');
  return new Date(+m[1], +m[2] - 1, +m[3], 12, 0, 0);
}

function now_() { return Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm'); }

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('السيستم مشغول، جرّب تاني بعد ثواني');
  try { return fn(); } finally { lock.releaseLock(); }
}

function need_(v, label) {
  if (v === undefined || v === null || String(v).trim() === '') throw new Error('ناقص: ' + label);
  return String(v).trim();
}

/* ===================== Auth & scope ===================== */

function auth_(code) {
  code = String(code || '').trim();
  if (!code) throw new Error('اكتب الكود');
  // hr-2.0: حد للمحاولات الغلط (100 في 10 دقايق للنظام كله، وكل غلطة بتستنى ثانية)
  const cache = CacheService.getScriptCache(), fails = Number(cache.get('hrFails')) || 0;
  if (fails >= 100) throw new Error('محاولات دخول غلط كتير — استنى 10 دقايق وجرّب تاني');
  const u = read_(T.users).find(x => str_(x.r[U.code]) === code);
  if (!u) { cache.put('hrFails', String(fails + 1), 600); Utilities.sleep(1000); throw new Error('الكود غلط'); }
  if (str_(u.r[U.active]) === 'لا') throw new Error('الحساب ده متوقف');
  const role = ROLE_MAP[str_(u.r[U.role])];
  if (!role) throw new Error('الدور مش متحدد للحساب ده');
  return {
    name: str_(u.r[U.name]),
    role: role,
    dept: str_(u.r[U.dept]) || ALL,
    branch: str_(u.r[U.branch]) || ALL
  };
}

function canEdit_(u) { return u.role === 'admin' || u.role === 'coord'; }

function inScope_(u, branch, dept) {
  return (u.branch === ALL || u.branch === branch) && (u.dept === ALL || u.dept === dept);
}

function mustEdit_(u, branch, dept) {
  if (!canEdit_(u)) throw new Error('الحساب ده للمشاهدة بس');
  if (!inScope_(u, branch, dept)) throw new Error('مش مسموحلك تسجّل لـ ' + dept + ' - ' + branch);
}

/* ===================== Bootstrap ===================== */

function lists_() {
  const s = sh_(T.lists);
  const lr = s.getLastRow(), lc = s.getLastColumn();
  const v = s.getRange(1, 1, Math.max(lr, 1), Math.max(lc, 1)).getValues();
  const out = {};
  v[0].forEach((h, c) => {
    h = str_(h);
    if (!h) return;
    out[h] = v.slice(1).map(r => str_(r[c])).filter(Boolean);
  });
  return out;
}

function terms_() {
  const s = ss_().getSheetByName(T.terms);
  if (!s) return [];
  return read_(T.terms).map(x => ({
    term: str_(x.r[TR.term]),
    dept: str_(x.r[TR.dept]),
    start: x.r[TR.start] instanceof Date ? fmtDate_(x.r[TR.start]) : str_(x.r[TR.start]),
    weeks: Number(x.r[TR.weeks]) || 14,
    hours: x.r[TR.hours] === '' || x.r[TR.hours] == null ? '' : Number(x.r[TR.hours]) || ''
  })).filter(t => t.term);
}

function coaches_(u) {
  return read_(T.coaches).map(x => ({
    n: x.n,
    name: str_(x.r[C.name]),
    branch: str_(x.r[C.branch]),
    dept: str_(x.r[C.dept]),
    coord: str_(x.r[C.coord]),
    start: x.r[C.start] instanceof Date ? fmtDate_(x.r[C.start]) : str_(x.r[C.start]),
    status: str_(x.r[C.status]) || 'نشط',
    notes: str_(x.r[C.notes]),
    type: str_(x.r[C.type])
  })).filter(c => c.name && coachInScope_(u, c.branch, c.dept));
}

function uniq_(a) { return a.filter((v, i) => v && a.indexOf(v) === i); }

/** خانة فيها أكتر من قيمة: «تينز، دار مشكاة» (المربي اللي شغال في أكتر من قسم أو فرع) */
function parts_(v) { return str_(v).split(/[،,]/).map(s => s.trim()).filter(Boolean); }
function joinParts_(a) { return uniq_(a.map(s => str_(s))).join('، '); }
function hasPart_(v, x) { return parts_(v).indexOf(x) >= 0; }
function coachInScope_(u, branch, dept) {
  return parts_(branch).some(b => parts_(dept).some(d => inScope_(u, b, d)));
}

function bootstrap_(u) {
  ensureActivities_();
  const L = lists_();
  const tNames = terms_().map(t => t.term);
  L['الترمات'] = uniq_((L['الترمات'] || []).concat(tNames));
  L['المنسقين'] = uniq_((L['المنسقين'] || []).concat(
    read_(T.users).filter(x => str_(x.r[U.role]) === 'منسق').map(x => str_(x.r[U.name]))));
  return {
    version: APP_VERSION,
    user: u,
    lists: {
      branches: L['الفروع'] || [],
      depts: L['الأقسام'] || [],
      sessionStatus: (function (a) { WORK.slice().reverse().forEach(w => { if (a.indexOf(w) < 0) a.splice(1, 0, w); }); return a; })((L['حالة الحلقة'] || [ST.present, ST.apol, ST.absent, ST.cancel]).slice()),
      maqraaStatus: L['حضور المقرأة'] || [ST.present, ST.apol, ST.absent],
      coachStatus: L['حالة المربي'] || ['نشط', 'متوقف'],
      terms: L['الترمات'] || [],
      coords: L['المنسقين'] || [],
      contracts: CONTRACTS
    },
    monthDay: MONTH_DAY,
    terms: terms_(),
    activities: activities_(),
    coaches: coaches_(u)
  };
}

/* ===================== Sessions ===================== */

function sKey_(term, week, branch, dept, coach, group) {
  return [term, week, branch, dept, coach, group].map(v => String(v == null ? '' : v).trim()).join('|');
}

function sessionObj_(x) {
  const r = x.r;
  return {
    term: str_(r[S.term]), week: Number(r[S.week]) || 0, date: str_(r[S.date]),
    branch: str_(r[S.branch]), dept: str_(r[S.dept]), group: str_(r[S.group]),
    coach: str_(r[S.coach]), status: str_(r[S.status]), sub: str_(r[S.sub]),
    by: str_(r[S.by]), notes: str_(r[S.notes]),
    hours: r[S.hours] === '' || r[S.hours] == null ? '' : Number(r[S.hours]) || 0,
    act: str_(r[S.act]) || HALAQA,
    dateObj: r[S.date] instanceof Date ? r[S.date] : null
  };
}

function hoursVal_(v, who) {
  v = str_(v);
  if (v === '') return '';
  const h = Number(v);
  if (isNaN(h) || h < 0 || h > 24) throw new Error('عدد الساعات مش مظبوط' + (who ? ' لـ ' + who : ''));
  return h;
}

function weekSessions_(u, p) {
  const term = need_(p.term, 'الترم'), week = Number(need_(p.week, 'الأسبوع'));
  const branch = need_(p.branch, 'الفرع'), dept = need_(p.dept, 'القسم');
  if (!inScope_(u, branch, dept)) throw new Error('مش مسموحلك تشوف القسم ده');
  return read_(T.sessions).map(sessionObj_)
    .filter(s => s.term === term && s.week === week && s.branch === branch && s.dept === dept)
    .map(s => { delete s.dateObj; s.key = sKey_(s.term, s.week, s.branch, s.dept, s.coach, s.group); return s; });
}

function termHours_(term) {
  const t = terms_().find(x => x.term === term);
  return t && t.hours !== '' ? t.hours : '';
}

function saveSessions_(u, p) {
  const term = need_(p.term, 'الترم'), week = Number(need_(p.week, 'الأسبوع'));
  const branch = need_(p.branch, 'الفرع'), dept = need_(p.dept, 'القسم');
  mustEdit_(u, branch, dept);
  if (!(week >= 1 && week <= 30)) throw new Error('رقم الأسبوع مش مظبوط');
  const date = parseDate_(need_(p.date, 'تاريخ الحلقة'));
  const statuses = bootstrap_(u).lists.sessionStatus;
  const defHours = termHours_(term);
  const items = (p.items || []).filter(it => it && it.coach && it.status);
  if (!items.length) throw new Error('مفيش حاجة تتحفظ');

  return withLock_(() => {
    const sh = sh_(T.sessions);
    const idx = {};
    read_(T.sessions).forEach(x => {
      const s = sessionObj_(x);
      idx[sKey_(s.term, s.week, s.branch, s.dept, s.coach, s.group)] = x.n;
    });
    const by = u.name + ' — ' + now_();
    const appends = [];
    let updated = 0;
    const seen = {};

    items.forEach(it => {
      const coach = need_(it.coach, 'اسم المربي');
      const group = str_(it.group);
      const status = need_(it.status, 'الحالة');
      if (statuses.indexOf(status) < 0) throw new Error('حالة غير معروفة: ' + status);
      let sub = str_(it.sub);
      if (status === ST.present || status === ST.cancel) sub = '';
      if (sub && sub === coach) throw new Error('البديل ما ينفعش يبقى هو نفس المربي (' + coach + ')');

      const newKey = sKey_(term, week, branch, dept, coach, group);
      if (seen[newKey]) throw new Error('فيه صفين لنفس المربي ونفس المجموعة: ' + coach + ' ' + group);
      seen[newKey] = true;

      let hours = hoursVal_(it.hours, coach);
      if (status === ST.cancel) hours = '';
      else if (hours === '') hours = defHours;
      const row = [term, week, date, branch, dept, group, coach, status, sub, by, str_(it.notes), hours];
      const origRow = it.origKey ? idx[it.origKey] : undefined;
      const clashRow = idx[newKey];
      if (clashRow && clashRow !== origRow) {
        if (!origRow) { // صف جديد لنفس المفتاح = تحديث
          sh.getRange(clashRow, 1, 1, row.length).setValues([row]); updated++; return;
        }
        throw new Error('المربي ' + coach + ' متسجل بالفعل في نفس المجموعة والأسبوع');
      }
      if (origRow) { sh.getRange(origRow, 1, 1, row.length).setValues([row]); updated++; }
      else appends.push(row);
    });

    if (appends.length) {
      const start = sh.getLastRow() + 1;
      sh.getRange(start, 1, appends.length, appends[0].length).setValues(appends);
      sh.getRange(start, S.date + 1, appends.length, 1).setNumberFormat('yyyy-mm-dd');
    }
    return { added: appends.length, updated: updated };
  });
}

function deleteSession_(u, p) {
  const key = need_(p.key, 'المفتاح');
  return withLock_(() => {
    const x = read_(T.sessions).find(x => {
      const s = sessionObj_(x);
      return sKey_(s.term, s.week, s.branch, s.dept, s.coach, s.group) === key;
    });
    if (!x) throw new Error('الصف ده مش موجود (يمكن اتمسح)');
    const s = sessionObj_(x);
    mustEdit_(u, s.branch, s.dept);
    sh_(T.sessions).deleteRow(x.n);
    return { deleted: 1 };
  });
}

/* ===================== Maqraa ===================== */

function mKey_(term, week, branch, coach) {
  return [term, week, branch, coach].map(v => String(v == null ? '' : v).trim()).join('|');
}

function maqraaObj_(x) {
  const r = x.r;
  return {
    term: str_(r[M.term]), week: Number(r[M.week]) || 0, date: str_(r[M.date]),
    branch: str_(r[M.branch]), coach: str_(r[M.coach]), att: str_(r[M.att]),
    hours: r[M.hours] === '' ? '' : Number(r[M.hours]) || 0,
    by: str_(r[M.by]), notes: str_(r[M.notes]),
    dateObj: r[M.date] instanceof Date ? r[M.date] : null
  };
}

function coachDept_(u) {
  const map = {};
  read_(T.coaches).forEach(x => { map[str_(x.r[C.name])] = { branch: str_(x.r[C.branch]), dept: str_(x.r[C.dept]) }; });
  return map;
}

function weekMaqraa_(u, p) {
  const term = need_(p.term, 'الترم'), week = Number(need_(p.week, 'الأسبوع'));
  const branch = need_(p.branch, 'الفرع'), dept = need_(p.dept, 'القسم');
  if (!inScope_(u, branch, dept)) throw new Error('مش مسموحلك تشوف القسم ده');
  const cd = coachDept_(u);
  return read_(T.maqraa).map(maqraaObj_)
    .filter(m => m.term === term && m.week === week && m.branch === branch &&
      (!cd[m.coach] || hasPart_(cd[m.coach].dept, dept)))
    .map(m => { delete m.dateObj; m.key = mKey_(m.term, m.week, m.branch, m.coach); return m; });
}

function saveMaqraa_(u, p) {
  const term = need_(p.term, 'الترم'), week = Number(need_(p.week, 'الأسبوع'));
  const branch = need_(p.branch, 'الفرع'), dept = need_(p.dept, 'القسم');
  mustEdit_(u, branch, dept);
  const date = parseDate_(need_(p.date, 'تاريخ المقرأة'));
  const statuses = bootstrap_(u).lists.maqraaStatus;
  const items = (p.items || []).filter(it => it && it.coach && it.att);
  if (!items.length) throw new Error('مفيش حاجة تتحفظ');

  return withLock_(() => {
    const sh = sh_(T.maqraa);
    const idx = {};
    read_(T.maqraa).forEach(x => { const m = maqraaObj_(x); idx[mKey_(m.term, m.week, m.branch, m.coach)] = x.n; });
    const by = u.name + ' — ' + now_();
    const appends = [];
    let updated = 0;
    items.forEach(it => {
      if (statuses.indexOf(it.att) < 0) throw new Error('حالة غير معروفة: ' + it.att);
      const hours = it.att === ST.present ? hoursVal_(it.hours, it.coach) : '';
      const row = [term, week, date, branch, str_(it.coach), it.att, hours, by, str_(it.notes)];
      const n = idx[mKey_(term, week, branch, it.coach)];
      if (n) { sh.getRange(n, 1, 1, row.length).setValues([row]); updated++; }
      else appends.push(row);
    });
    if (appends.length) {
      const start = sh.getLastRow() + 1;
      sh.getRange(start, 1, appends.length, appends[0].length).setValues(appends);
      sh.getRange(start, M.date + 1, appends.length, 1).setNumberFormat('yyyy-mm-dd');
    }
    return { added: appends.length, updated: updated };
  });
}

function deleteMaqraa_(u, p) {
  const key = need_(p.key, 'المفتاح');
  return withLock_(() => {
    const x = read_(T.maqraa).find(x => { const m = maqraaObj_(x); return mKey_(m.term, m.week, m.branch, m.coach) === key; });
    if (!x) throw new Error('الصف ده مش موجود');
    const m = maqraaObj_(x);
    const cd = coachDept_(u)[m.coach];
    mustEdit_(u, m.branch, cd ? cd.dept : (u.dept === ALL ? '' : u.dept));
    sh_(T.maqraa).deleteRow(x.n);
    return { deleted: 1 };
  });
}

/* ===================== Coaches ===================== */

function saveCoach_(u, p) {
  const name = need_(p.name, 'اسم المربي');
  const branches = uniq_([].concat(p.branch || []).map(str_));
  const depts = uniq_([].concat(p.dept || []).map(str_));
  if (!canEdit_(u)) throw new Error('الحساب ده للمشاهدة بس');
  if (!branches.length) throw new Error('اختار فرع واحد على الأقل');
  if (!depts.length) throw new Error('اختار قسم واحد على الأقل');
  branches.forEach(b => depts.forEach(d => {
    if (!inScope_(u, b, d)) throw new Error('مش مسموحلك تضيف مربي لـ ' + d + ' - ' + b);
  }));
  const type = str_(p.type);
  if (type && CONTRACTS.indexOf(type) < 0) throw new Error('نوع التعاقد مش معروف');
  return withLock_(() => {
    const sh = sh_(T.coaches);
    const rows = read_(T.coaches);
    const orig = str_(p.orig);
    const existing = rows.find(x => str_(x.r[C.name]) === (orig || name));
    if (!orig && existing) {
      // نفس الشخص شغال في قسم أو فرع تاني: بنضيفله القسم والفرع بدل ما نكرره
      const eb = str_(existing.r[C.branch]), ed = str_(existing.r[C.dept]);
      if (branches.every(b => hasPart_(eb, b)) && depts.every(d => hasPart_(ed, d)))
        throw new Error('المربي ده موجود بالفعل في نفس القسم والفرع');
      const r = existing.r.slice();
      r[C.branch] = joinParts_(parts_(eb).concat(branches));
      r[C.dept] = joinParts_(parts_(ed).concat(depts));
      if (!str_(r[C.type]) && type) r[C.type] = type;
      sh.getRange(existing.n, 1, 1, r.length).setValues([r]);
      return { coaches: coaches_(u), msg: 'المربي ده كان موجود في قسم أو فرع تاني، واتضاف لقسمك كمان (سجل واحد)' };
    }
    if (orig && !existing) throw new Error('المربي ده مش موجود');
    if (orig && orig !== name && rows.some(x => str_(x.r[C.name]) === name)) throw new Error('فيه مربي تاني بنفس الاسم');
    let fb = branches, fd = depts;
    if (existing) {
      if (!coachInScope_(u, existing.r[C.branch], existing.r[C.dept])) throw new Error('المربي ده تبع قسم أو فرع تاني');
      // الأقسام والفروع اللي برا صلاحيات المنسق بتفضل زي ما هي
      if (u.role !== 'admin') {
        fb = uniq_(fb.concat(parts_(existing.r[C.branch]).filter(b => u.branch !== ALL && b !== u.branch)));
        fd = uniq_(fd.concat(parts_(existing.r[C.dept]).filter(d => u.dept !== ALL && d !== u.dept)));
      }
    }
    if (orig && orig !== name) {
      renameInCol_(T.sessions, S.coach, orig, name);
      renameInCol_(T.sessions, S.sub, orig, name);
      renameInCol_(T.maqraa, M.coach, orig, name);
    }
    const row = [name, joinParts_(fb), joinParts_(fd), str_(p.coord), parseDate_(p.start), str_(p.status) || 'نشط', str_(p.notes), type];
    if (existing) sh.getRange(existing.n, 1, 1, row.length).setValues([row]);
    else {
      const n = sh.getLastRow() + 1;
      sh.getRange(n, 1, 1, row.length).setValues([row]);
      sh.getRange(n, C.start + 1).setNumberFormat('yyyy-mm-dd');
    }
    return { coaches: coaches_(u), msg: 'اتحفظ' };
  });
}

/* ===================== Report ===================== */

function report_(u, p) {
  const term = need_(p.term, 'الترم');
  let branch = str_(p.branch) || ALL, dept = str_(p.dept) || ALL;
  if (u.branch !== ALL) branch = u.branch;
  if (u.dept !== ALL) dept = u.dept;
  const okB = b => branch === ALL || hasPart_(b, branch);
  const okD = d => dept === ALL || hasPart_(d, dept);

  const t = terms_().find(x => x.term === term);
  const sessions = read_(T.sessions).map(sessionObj_).filter(s => s.act === HALAQA && s.term === term && okB(s.branch) && okD(s.dept));
  const coachInfo = {};
  read_(T.coaches).forEach(x => {
    coachInfo[str_(x.r[C.name])] = { branch: str_(x.r[C.branch]), dept: str_(x.r[C.dept]), status: str_(x.r[C.status]) };
  });
  const maq = read_(T.maqraa).map(maqraaObj_).filter(m => {
    if (m.term !== term || !okB(m.branch)) return false;
    const ci = coachInfo[m.coach];
    return !ci || okD(ci.dept);
  });

  let weeks = t ? t.weeks : 14;
  sessions.concat(maq).forEach(x => { if (x.week > weeks) weeks = x.week; });

  const rows = {};
  const get = name => {
    if (!rows[name]) {
      const ci = coachInfo[name] || {};
      rows[name] = {
        name: name, branch: ci.branch || '', dept: ci.dept || '', status: ci.status || '',
        cells: Array.from({ length: weeks }, () => []),
        mq: Array.from({ length: weeks }, () => ''),
        tot: { att: 0, asSub: 0, subbed: 0, apol: 0, absent: 0, canc: 0, sHours: 0, mq: 0, mqApol: 0, mqAbs: 0, hours: 0 }
      };
    }
    return rows[name];
  };

  Object.keys(coachInfo).forEach(n => {
    const ci = coachInfo[n];
    if (okB(ci.branch) && okD(ci.dept) && ci.status !== 'متوقف') get(n);
  });

  sessions.forEach(s => {
    if (!s.coach || s.week < 1) return;
    const w = s.week - 1;
    const R = get(s.coach);
    const g = s.group ? ' ' + s.group : '';
    const h = Number(s.hours) || 0;
    if (isWork_(s.status)) { R.cells[w].push({ c: s.status === ST.weak ? 'W' : s.status === ST.floater ? 'F' : s.status === ST.sub ? 'S' : 'P', t: s.status + g }); R.tot.att++; if (s.status === ST.sub) R.tot.asSub++; R.tot.sHours += h; }
    else if (s.status === ST.cancel) { R.cells[w].push({ c: 'C', t: 'ملغية' + g }); R.tot.canc++; }
    else {
      const isApol = s.status === ST.apol;
      if (isApol) R.tot.apol++; else R.tot.absent++;
      if (s.sub) R.tot.subbed++;
      R.cells[w].push({ c: isApol ? 'A' : 'X', t: s.status + (s.notes ? ' — السبب: ' + s.notes : '') + (s.sub ? ' — البديل: ' + s.sub : '') + g });
      if (s.sub) {
        const SR = get(s.sub);
        SR.cells[w].push({ c: 'S', t: 'بديل عن ' + s.coach + g });
        SR.tot.att++; SR.tot.asSub++; SR.tot.sHours += h;
      }
    }
  });

  maq.forEach(m => {
    if (!m.coach || m.week < 1) return;
    const R = get(m.coach);
    const w = m.week - 1;
    if (m.att === ST.present) { R.mq[w] = 'P'; R.tot.mq++; R.tot.hours += Number(m.hours) || 0; }
    else if (m.att === ST.apol) { R.mq[w] = 'A'; R.tot.mqApol++; }
    else { R.mq[w] = 'X'; R.tot.mqAbs++; }
  });

  const list = Object.keys(rows).map(k => rows[k])
    .sort((a, b) => (a.branch + a.dept + a.name).localeCompare(b.branch + b.dept + b.name, 'ar'));
  return { term: term, branch: branch, dept: dept, weeks: weeks, start: t ? t.start : '', rows: list, generated: now_() };
}

/* ===================== التقرير الشهري (يوم 25) ===================== */

/** الفترة: من 25 الشهر اللي قبله لحد 24 الشهر ده. month = 'yyyy-MM' */
function period_(month) {
  const m = String(month || '').match(/^(\d{4})-(\d{2})$/);
  if (!m) throw new Error('اختار الشهر');
  const y = +m[1], mo = +m[2] - 1;
  const start = new Date(y, mo - 1, MONTH_DAY, 0, 0, 0);
  const end = new Date(y, mo, MONTH_DAY - 1, 23, 59, 59);
  return { month: m[1] + '-' + m[2], start: start, end: end, from: fmtDate_(start), to: fmtDate_(end) };
}

function monthly_(u, month, branch, dept, from, to) {
  let P;
  if (from && to) {
    const a = parseDate_(from), b = parseDate_(to);
    a.setHours(0, 0, 0); b.setHours(23, 59, 59);
    if (a > b) throw new Error('تاريخ البداية بعد تاريخ النهاية');
    P = { month: fmtDate_(a) + ' → ' + fmtDate_(b), start: a, end: b, from: fmtDate_(a), to: fmtDate_(b) };
  } else P = period_(month);
  branch = branch || ALL; dept = dept || ALL;
  if (u && u.branch !== ALL) branch = u.branch;
  if (u && u.dept !== ALL) dept = u.dept;
  const okB = b => branch === ALL || hasPart_(b, branch);
  const okD = d => dept === ALL || hasPart_(d, dept);
  const inP = d => d instanceof Date && d >= P.start && d <= P.end;

  const info = {};
  read_(T.coaches).forEach(x => {
    info[str_(x.r[C.name])] = {
      branch: str_(x.r[C.branch]), dept: str_(x.r[C.dept]),
      status: str_(x.r[C.status]), type: str_(x.r[C.type]) || 'غير محدد'
    };
  });
  const acts = activities_().map(a => a.name).filter(n => n !== HALAQA);
  const addAct = n => { if (acts.indexOf(n) < 0) acts.push(n); };

  const rows = {};
  const get = name => {
    if (!rows[name]) {
      const ci = info[name] || { branch: '', dept: '', status: '', type: 'غير محدد' };
      rows[name] = {
        name: name, branch: ci.branch, dept: ci.dept, type: ci.type, status: ci.status,
        own: 0, asSub: 0, sHours: 0, reasons: [], weak: 0, floater: 0, apol: 0, absent: 0, canc: 0, noHours: 0, act: {}, total: 0
      };
    }
    return rows[name];
  };
  Object.keys(info).forEach(n => {
    const ci = info[n];
    if (ci.status !== 'متوقف' && okB(ci.branch) && okD(ci.dept)) get(n);
  });

  let undated = 0;
  read_(T.sessions).map(sessionObj_).forEach(s => {
    if (!okB(s.branch) || !okD(s.dept) || !s.coach) return;
    if (!s.dateObj) { undated++; return; }
    if (!inP(s.dateObj)) return;
    const h = Number(s.hours) || 0;
    const R = get(s.coach);
    if (s.status === ST.apol || s.status === ST.absent)
      R.reasons.push(s.date.slice(8) + '/' + s.date.slice(5, 7) + (s.act !== HALAQA ? ' ' + s.act : '') + ' ' + (s.status === ST.apol ? 'اعتذر' : 'غاب') + ': ' + (s.notes || 'من غير سبب'));
    if (s.status === ST.weak) R.weak++;
    if (s.status === ST.floater) R.floater++;
    if (s.status === ST.sub && s.act !== HALAQA) R.subOther = (R.subOther || 0) + 1;
    if (s.act !== HALAQA) {
      addAct(s.act);
      if (isWork_(s.status)) R.act[s.act] = (R.act[s.act] || 0) + h;
      return;
    }
    if (isWork_(s.status)) { if (s.status === ST.sub) R.asSub++; else R.own++; R.sHours += h; if (s.hours === '') R.noHours++; }
    else if (s.status === ST.cancel) R.canc++;
    else {
      if (s.status === ST.apol) R.apol++; else R.absent++;
      if (s.sub) { const SR = get(s.sub); SR.asSub++; SR.sHours += h; if (s.hours === '') SR.noHours++; }
    }
  });

  // سجل المقرأة القديم (لو فيه حاجة) بيتحسب تحت «مقرأة»
  read_(T.maqraa).map(maqraaObj_).forEach(m => {
    if (!okB(m.branch) || !m.coach) return;
    const ci = info[m.coach];
    if (ci && !okD(ci.dept)) return;
    if (!m.dateObj) { undated++; return; }
    if (!inP(m.dateObj) || m.att !== ST.present) return;
    addAct('مقرأة');
    const R = get(m.coach);
    R.act['مقرأة'] = (R.act['مقرأة'] || 0) + (Number(m.hours) || 0);
  });

  const r2 = v => Math.round(v * 100) / 100;
  const order = { 'فول تايم': 0, 'بارت تايم': 1, 'غير محدد': 2 };
  const list = Object.keys(rows).map(k => rows[k]);
  list.forEach(r => {
    r.reasons.sort(); r.reasonText = r.reasons.join(' • ');
    r.sHours = r2(r.sHours);
    acts.forEach(a => { r.act[a] = r2(r.act[a] || 0); });
    r.total = r2(r.sHours + acts.reduce((t, a) => t + r.act[a], 0));
  });
  list.sort((a, b) => (order[a.type] - order[b.type]) || (a.branch + a.dept + a.name).localeCompare(b.branch + b.dept + b.name, 'ar'));

  const groups = {};
  list.forEach(r => {
    const g = groups[r.type] || (groups[r.type] = { type: r.type, coaches: 0, sessions: 0, sHours: 0, act: {}, total: 0 });
    g.coaches++; g.sessions += r.own + r.asSub; g.sHours = r2(g.sHours + r.sHours); g.total = r2(g.total + r.total);
    acts.forEach(a => { g.act[a] = r2((g.act[a] || 0) + r.act[a]); });
  });

  return {
    month: P.month, from: P.from, to: P.to, branch: branch, dept: dept, acts: acts,
    rows: list, groups: Object.keys(groups).map(k => groups[k]).sort((a, b) => order[a.type] - order[b.type]),
    undated: undated, generated: now_()
  };
}

function monthlyApi_(u, p) { return monthly_(u, p.month, p.branch, p.dept, p.from, p.to); }

/** بيتشغّل تلقائي يوم 25: بيعمل تاب «تقرير شهري yyyy-MM» ويبعت إيميل للـ HR والمديرين */
function monthlyReport() {
  const now = new Date();
  const month = Utilities.formatDate(now, 'Africa/Cairo', 'yyyy-MM');
  return buildMonthly_(month, true);
}

/** لو عايز تعمل تقرير شهر معيّن يدوي من المحرر: runMonthlyFor('2026-12') */
function runMonthlyFor(month) { return buildMonthly_(month || Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM'), false); }

function buildMonthly_(month, sendMail) {
  const R = monthly_(null, month, ALL, ALL);
  const ss = ss_();
  const name = 'تقرير شهري ' + R.month;
  let sh = ss.getSheetByName(name);
  if (sh) sh.clear(); else sh = ss.insertSheet(name);
  sh.setRightToLeft(true);

  const actH = R.acts.map(a => 'ساعات ' + a);
  const head = ['المربي', 'الفرع', 'القسم', 'نوع التعاقد', 'حلقات حضرها', 'منها بديل', 'ساعات الحلقات']
    .concat(actH, ['إجمالي الساعات', 'مربي ضعاف (مرات)', 'فلوتر (مرات)', 'اعتذر بإبلاغ', 'غاب بدون إبلاغ', 'ملغية', 'حلقات من غير ساعات', 'أسباب الاعتذار والغياب']);
  const W = head.length;
  const pad = a => a.concat(new Array(Math.max(0, W - a.length)).fill(''));
  const out = [
    pad(['التقرير الشهري — حضور المربين']),
    pad(['الفترة: من ' + R.from + ' لحد ' + R.to, '', '', '', 'اتعمل: ' + R.generated]),
    pad([]),
    head
  ];
  R.rows.forEach(r => out.push([r.name, r.branch, r.dept, r.type, r.own + r.asSub, r.asSub, r.sHours]
    .concat(R.acts.map(a => r.act[a]), [r.total, r.weak, r.floater, r.apol, r.absent, r.canc, r.noHours, r.reasonText])));
  out.push(pad([]));
  out.push(pad(['الملخص حسب نوع التعاقد']));
  const sumHead = ['نوع التعاقد', 'عدد المربين', 'الحلقات', 'ساعات الحلقات'].concat(actH, ['إجمالي الساعات']);
  out.push(pad(sumHead));
  R.groups.forEach(g => out.push(pad([g.type, g.coaches, g.sessions, g.sHours].concat(R.acts.map(a => g.act[a]), [g.total]))));

  sh.getRange(1, 1, out.length, W).setValues(out);
  sh.getRange(1, 1).setFontSize(14).setFontWeight('bold');
  sh.getRange(4, 1, 1, W).setFontWeight('bold').setBackground('#1f4e5f').setFontColor('#ffffff');
  const sumRow = 4 + R.rows.length + 3;
  sh.getRange(sumRow - 1, 1).setFontWeight('bold');
  sh.getRange(sumRow, 1, 1, sumHead.length).setFontWeight('bold').setBackground('#e8f0f2');
  sh.setFrozenRows(4);
  sh.autoResizeColumns(1, W);

  if (sendMail) {
    const to = read_(T.users).filter(x => {
      const role = str_(x.r[U.role]);
      return str_(x.r[U.active]) !== 'لا' && str_(x.r[U.email]).indexOf('@') > 0 &&
        (role === 'HR' || role === 'مدير' || role === 'أدمن');
    }).map(x => str_(x.r[U.email]));
    if (to.length) {
      const td = 'style="border:1px solid #ccc;padding:4px 8px"';
      let html = '<div dir="rtl" style="font-family:Arial">' +
        '<h3>التقرير الشهري لحضور المربين — ' + R.month + '</h3>' +
        '<p>الفترة من ' + R.from + ' لحد ' + R.to + '</p><table style="border-collapse:collapse"><tr>' +
        sumHead.map(x => '<th ' + td + '>' + x + '</th>').join('') + '</tr>';
      R.groups.forEach(g => {
        html += '<tr>' + [g.type, g.coaches, g.sessions, g.sHours].concat(R.acts.map(a => g.act[a]), ['<b>' + g.total + '</b>'])
          .map(x => '<td ' + td + '>' + x + '</td>').join('') + '</tr>';
      });
      html += '</table><p><a href="' + APP_URL + '">افتح التقرير كامل بالمربين من التطبيق (تبويب «التقرير الشهري»)</a></p>';
      if (R.undated) html += '<p style="color:#b00">تنبيه: فيه ' + R.undated + ' صف من غير تاريخ ومش داخلين في التقرير.</p>';
      html += '</div>';
      MailApp.sendEmail({ to: to.join(','), subject: 'تقرير حضور المربين الشهري — ' + R.month, htmlBody: html });
    }
  }
  return name;
}

/** شغّلها مرة واحدة من المحرر: التقرير يتعمل يوم 25 من كل شهر الساعة 9 الصبح */
function installMonthlyTrigger() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'monthlyReport')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('monthlyReport').timeBased().onMonthDay(MONTH_DAY).atHour(9).inTimezone('Africa/Cairo').create();
  Logger.log('اتركّب: يوم ' + MONTH_DAY + ' من كل شهر الساعة 9 الصبح');
}

/* ===================== الإعدادات (للأدمن من التطبيق) ===================== */

function mustAdmin_(u) { if (u.role !== 'admin') throw new Error('الإعدادات للأدمن بس'); }

function usersList_() {
  return read_(T.users).map(x => ({
    n: x.n, name: str_(x.r[U.name]), code: str_(x.r[U.code]), role: str_(x.r[U.role]),
    dept: str_(x.r[U.dept]) || ALL, branch: str_(x.r[U.branch]) || ALL,
    active: str_(x.r[U.active]) !== 'لا', email: str_(x.r[U.email])
  }));
}

function newCode_(used) {
  let c;
  do { c = String(Math.floor(10000000 + Math.random() * 90000000)); } while (used[c]);
  return c;
}

function adminData_(u) {
  mustAdmin_(u);
  return { users: usersList_(), terms: terms_(), lists: bootstrap_(u).lists, url: APP_URL };
}

function saveUser_(u, p) {
  mustAdmin_(u);
  const name = need_(p.name, 'الاسم');
  const roleAr = need_(p.role, 'الدور');
  if (!ROLE_MAP[roleAr]) throw new Error('دور غير معروف');
  const email = str_(p.email);
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('الإيميل مش مظبوط');
  return withLock_(() => {
    const sh = sh_(T.users);
    const list = usersList_();
    const used = {};
    list.forEach(x => { if (x.code) used[x.code] = x.n; });
    const n = Number(p.n) || 0;
    const cur = n ? list.find(x => x.n === n) : null;
    if (n && !cur) throw new Error('المستخدم ده مش موجود');
    if (list.some(x => x.name === name && x.n !== n)) throw new Error('فيه مستخدم بنفس الاسم');
    if (cur && cur.name === u.name && (roleAr !== 'أدمن' || p.active === false))
      throw new Error('ما ينفعش تشيل صلاحية الأدمن عن حسابك أو توقفه');
    let code = cur ? cur.code : '';
    const own = str_(p.code);   // hr-2.1: كود من اختيار الأدمن (نفس كود تينز ودار مثلًا)
    if (own && own !== code) {
      if (!/^[A-Za-z0-9\u0621-\u064A][^\s]{7,19}$/.test(own)) throw new Error('كود الدخول من 8 لـ 20 حرف أو رقم، من غير مسافات');
      if (used[own]) throw new Error('الكود ده مستخدم لحد تاني — اختار غيره');
      code = own;
    } else if (p.newCode || !code) code = newCode_(used);
    const row = [name, code, roleAr, str_(p.dept) || ALL, str_(p.branch) || ALL, p.active === false ? 'لا' : 'نعم', email];
    const rn = cur ? cur.n : sh.getLastRow() + 1;
    sh.getRange(rn, U.code + 1).setNumberFormat('@');
    sh.getRange(rn, 1, 1, row.length).setValues([row]);
    return { users: usersList_(), saved: { name: name, code: code, self: !!cur && cur.name === u.name } };
  });
}

function saveTerm_(u, p) {
  mustAdmin_(u);
  const term = need_(p.term, 'اسم الترم');
  const weeks = Number(p.weeks) || 14;
  if (weeks < 1 || weeks > 30) throw new Error('عدد الأسابيع مش مظبوط');
  const hours = hoursVal_(p.hours);
  return withLock_(() => {
    const sh = sh_(T.terms);
    const orig = str_(p.orig);
    const all = read_(T.terms);
    const ex = all.find(x => str_(x.r[TR.term]) === (orig || term));
    if (!orig && ex) throw new Error('الترم ده موجود بالفعل');
    if (orig && !ex) throw new Error('الترم ده مش موجود');
    if (orig && orig !== term) {
      if (all.some(x => str_(x.r[TR.term]) === term)) throw new Error('فيه ترم بالاسم ده');
      renameInCol_(T.sessions, S.term, orig, term);
      renameInCol_(T.maqraa, M.term, orig, term);
      removeFromList_('الترمات', orig);
    }
    const row = [term, str_(p.dept), parseDate_(p.start), weeks, hours];
    const rn = ex ? ex.n : sh.getLastRow() + 1;
    sh.getRange(rn, 1, 1, row.length).setValues([row]);
    sh.getRange(rn, TR.start + 1).setNumberFormat('yyyy-mm-dd');
    addToList_('الترمات', term);
    return terms_();
  });
}

/** بيضيف قيمة في عمود من تاب القوائم لو مش موجودة */
function addToList_(header, value) {
  const s = sh_(T.lists);
  const lc = Math.max(s.getLastColumn(), 1);
  const heads = s.getRange(1, 1, 1, lc).getValues()[0].map(str_);
  let c = heads.indexOf(header) + 1;
  if (!c) { c = lc + 1; s.getRange(1, c).setValue(header); }
  const lr = Math.max(s.getLastRow(), 1);
  const vals = s.getRange(1, c, lr, 1).getValues().map(r => str_(r[0]));
  if (vals.indexOf(value) > 0) return false;
  let last = 0;
  vals.forEach((v, i) => { if (v) last = i; });
  s.getRange(last + 2, c).setValue(value);
  return true;
}

function addListItem_(u, p) {
  mustAdmin_(u);
  const header = need_(p.list, 'القائمة');
  if (['الفروع', 'الأقسام'].indexOf(header) < 0) throw new Error('القائمة دي ما بتتعدلش من هنا');
  const value = need_(p.value, 'القيمة');
  withLock_(() => addToList_(header, value));
  return bootstrap_(u).lists;
}

function runMonthlyNow_(u, p) {
  mustAdmin_(u);
  const name = buildMonthly_(need_(p.month, 'الشهر'), !!p.send);
  return { tab: name, url: ss_().getUrl() };
}

/* ===================== جدول الأسبوع (التسجيل البسيط زي الشيت) ===================== */

const DAY_NAMES = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];

/** السبت اللي بيبدأ بيه أسبوع التاريخ ده */
function weekStart_(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 1) % 7));
  return x;
}

function gridWeek_(u, p) {
  ensureActivities_();
  const branch = need_(p.branch, 'الفرع'), dept = need_(p.dept, 'القسم');
  const act = str_(p.activity) || HALAQA;
  if (!inScope_(u, branch, dept)) throw new Error('مش مسموحلك تشوف القسم ده');
  const s0 = weekStart_(parseDate_(need_(p.date, 'التاريخ')));
  const days = [];
  for (let i = 0; i < 6; i++) { // السبت لحد الخميس
    const d = new Date(s0); d.setDate(s0.getDate() + i);
    const ds = fmtDate_(d);
    if (act === HALAQA && d.getDay() === 6) WAVES.forEach((w, j) => days.push({ date: ds, key: ds + '#' + (j + 1), wave: j + 1, name: DAY_NAMES[6] + ' ' + w }));
    else days.push({ date: ds, key: ds, name: DAY_NAMES[d.getDay()] });
  }
  const inWeek = {};
  days.forEach(d => inWeek[d.date] = true);
  const cells = {}, cellHours = {}, cellNotes = {}, withRecords = {}, dayHours = {}, freq = {};
  read_(T.sessions).map(sessionObj_).forEach(s => {
    if (s.branch !== branch || s.dept !== dept || s.act !== act || !inWeek[s.date]) return;
    const col = colKey_(s);
    const k = s.coach + '|' + col;
    cells[k] = s.status; cellHours[k] = s.hours; if (s.notes) cellNotes[k] = s.notes;
    withRecords[s.coach] = true;
    if (s.hours !== '' && isWork_(s.status)) {
      const f = freq[col] || (freq[col] = {});
      f[s.hours] = (f[s.hours] || 0) + 1;
    }
  });
  // مدة اليوم = أكتر مدة متكررة (عشان اللي جه ساعة واحدة ما يغيّرش مدة اليوم)
  Object.keys(freq).forEach(d => {
    const f = freq[d];
    dayHours[d] = Number(Object.keys(f).sort((a, b) => (f[b] - f[a]) || (b - a))[0]);
  });
  const names = read_(T.coaches).filter(x => {
    const nm = str_(x.r[C.name]);
    return nm && hasPart_(x.r[C.branch], branch) && hasPart_(x.r[C.dept], dept) &&
      (str_(x.r[C.status]) !== 'متوقف' || withRecords[nm]);
  }).map(x => str_(x.r[C.name]));
  Object.keys(withRecords).forEach(n => { if (names.indexOf(n) < 0) names.push(n); });
  names.sort((a, b) => a.localeCompare(b, 'ar'));
  return { days: days, coaches: names, cells: cells, cellHours: cellHours, cellNotes: cellNotes, dayHours: dayHours, activity: act };
}

/* السبت فيه حلقتين (ويف 1 وويف 2)، بتتخزن في عمود «المجموعة» */
const WAVES = ['ويف 1', 'ويف 2'];
function colKey_(s) {
  if (s.act !== HALAQA || !(s.dateObj instanceof Date) || s.dateObj.getDay() !== 6) return s.date;
  return s.date + '#' + (s.group === WAVES[1] ? 2 : 1);
}

function saveGrid_(u, p) {
  ensureActivities_();
  const branch = need_(p.branch, 'الفرع'), dept = need_(p.dept, 'القسم');
  mustEdit_(u, branch, dept);
  const act = str_(p.activity) || HALAQA;
  const A = activities_().find(x => x.name === act);
  if (!A) throw new Error('النشاط ده مش موجود');
  let term = str_(p.term), t = null;
  if (act === HALAQA) {
    need_(term, 'الترم');
    t = terms_().find(x => x.term === term);
    if (!t) throw new Error('الترم ده مش موجود');
  } else if (term) t = terms_().find(x => x.term === term) || null;
  const start = t && t.start ? parseDate_(t.start) : null;
  const dayHours = p.dayHours || {};
  const statuses = bootstrap_(u).lists.sessionStatus;
  const cells = (p.cells || []).filter(c => c && c.coach && c.date);
  if (!cells.length) throw new Error('مفيش حاجة تتحفظ');
  return withLock_(() => {
    const sh = sh_(T.sessions);
    const idx = {};
    read_(T.sessions).forEach(x => {
      const s = sessionObj_(x);
      const k = s.branch + '|' + s.dept + '|' + s.coach + '|' + colKey_(s) + '|' + s.act;
      if (!idx[k]) idx[k] = x;
    });
    const by = u.name + ' — ' + now_();
    const appends = [], toDelete = [];
    cells.forEach(c => {
      const status = str_(c.status);
      if (status && statuses.indexOf(status) < 0) throw new Error('حالة غير معروفة: ' + status);
      const col = str_(c.date), ds = col.split('#')[0], wave = Number(col.split('#')[1]) || 0;
      const date = parseDate_(ds);
      const group = act === HALAQA && date.getDay() === 6 ? WAVES[(wave || 1) - 1] || WAVES[0] : '';
      const week = start ? Math.floor((date - start) / 864e5 / 7) + 1 : '';
      let hours;
      const own = str_(c.hours);
      if (own !== '' && isWork_(status)) hours = hoursVal_(own, str_(c.coach));
      else if (act === HALAQA) hours = status === ST.cancel ? '' : t.hours;
      else {
        const dh = str_(dayHours[col]);
        hours = dh !== '' ? hoursVal_(dh) : A.hours;
        if (isWork_(status) && !(Number(hours) > 0)) throw new Error('اكتب مدة «' + act + '» يوم ' + ds + ' (فوق العمود)');
      }
      const ex = idx[branch + '|' + dept + '|' + str_(c.coach) + '|' + (group ? ds + '#' + (WAVES.indexOf(group) + 1) : ds) + '|' + act];
      if (!status) { if (ex) toDelete.push(ex.n); return; }
      const why = (status === ST.apol || status === ST.absent) ? str_(c.reason).slice(0, 200) : '';
      if (ex) {
        const r = ex.r.slice();
        while (r.length < S.act + 1) r.push('');
        r[S.term] = term; r[S.week] = week; r[S.date] = date; r[S.status] = status;
        if (isWork_(status) || status === ST.cancel) r[S.sub] = '';
        r[S.by] = by; r[S.hours] = hours; r[S.act] = act; r[S.group] = group; r[S.notes] = why;
        sh.getRange(ex.n, 1, 1, r.length).setValues([r]);
      } else {
        appends.push([term, week, date, branch, dept, group, str_(c.coach), status, '', by, why, hours, act]);
      }
    });
    if (appends.length) {
      const st = sh.getLastRow() + 1;
      sh.getRange(st, 1, appends.length, appends[0].length).setValues(appends);
      sh.getRange(st, S.date + 1, appends.length, 1).setNumberFormat('yyyy-mm-dd');
    }
    toDelete.sort((a, b) => b - a).forEach(n => sh.deleteRow(n));
    return { saved: cells.length };
  });
}

/* ===================== الأنشطة (حلقة، مقرأة، ليسون بلان، تدريب…) ===================== */

const HALAQA = 'حلقة';

function activities_() {
  const s = ss_().getSheetByName(T.acts);
  const list = s ? read_(T.acts).map(x => ({
    name: str_(x.r[0]),
    hours: x.r[1] === '' || x.r[1] == null ? '' : Number(x.r[1]) || ''
  })).filter(a => a.name) : [];
  if (!list.some(a => a.name === HALAQA)) list.unshift({ name: HALAQA, hours: '' });
  return list;
}

function ensureActivities_() {
  const ss = ss_();
  if (!ss.getSheetByName(T.acts)) {
    const s = ss.insertSheet(T.acts);
    s.setRightToLeft(true);
    s.getRange(1, 1, 1, 2).setValues([['النشاط', 'المدة الافتراضية (ساعات)']])
      .setFontWeight('bold').setBackground('#1f4e5f').setFontColor('#ffffff');
    s.setFrozenRows(1);
    s.getRange(2, 1, 4, 2).setValues([[HALAQA, ''], ['مقرأة', ''], ['ليسون بلان', ''], ['تدريب', '']]);
  }
  const sh = sh_(T.sessions);
  if (sh.getMaxColumns() < S.act + 1 || !str_(sh.getRange(1, S.act + 1).getValue())) ensureHeader_(T.sessions, S.act + 1, 'النشاط');
}

function saveActivity_(u, p) {
  mustAdmin_(u);
  ensureActivities_();
  const name = need_(p.name, 'اسم النشاط');
  const hours = hoursVal_(p.hours);
  const orig = str_(p.orig);
  return withLock_(() => {
    const sh = sh_(T.acts);
    const rows = read_(T.acts);
    if (orig) {
      const ex = rows.find(x => str_(x.r[0]) === orig);
      if (!ex) throw new Error('النشاط ده مش موجود');
      if (orig === HALAQA && name !== HALAQA) throw new Error('«حلقة» ما ينفعش يتغيّر اسمها');
      if (orig !== name) {
        if (rows.some(x => str_(x.r[0]) === name)) throw new Error('فيه نشاط بالاسم ده');
        renameInCol_(T.sessions, S.act, orig, name);
      }
      sh.getRange(ex.n, 1, 1, 2).setValues([[name, hours]]);
    } else {
      if (rows.some(x => str_(x.r[0]) === name)) throw new Error('فيه نشاط بالاسم ده');
      sh.getRange(sh.getLastRow() + 1, 1, 1, 2).setValues([[name, hours]]);
    }
    return activities_();
  });
}

function deleteActivity_(u, p) {
  mustAdmin_(u);
  const name = need_(p.name, 'النشاط');
  if (name === HALAQA) throw new Error('«حلقة» ما ينفعش تتمسح');
  return withLock_(() => {
    const n = countInCol_(T.sessions, S.act, name);
    if (n) throw new Error('«' + name + '» عليه ' + n + ' تسجيل، فما ينفعش يتمسح.');
    deleteRowsWhere_(T.acts, 0, name);
    return activities_();
  });
}

/* ===================== تقرير مربي واحد ===================== */

function coachReport_(u, p) {
  const name = need_(p.name, 'المربي');
  const info = read_(T.coaches).find(x => str_(x.r[C.name]) === name);
  if (!info) throw new Error('المربي ده مش موجود');
  if (!coachInScope_(u, info.r[C.branch], info.r[C.dept])) throw new Error('مش مسموحلك تشوف المربي ده');
  const a = parseDate_(need_(p.from, 'من')), b = parseDate_(need_(p.to, 'لحد'));
  a.setHours(0, 0, 0); b.setHours(23, 59, 59);
  if (a > b) throw new Error('تاريخ البداية بعد تاريخ النهاية');
  const acts = activities_().map(x => x.name);
  const r2 = v => Math.round(v * 100) / 100;
  const newBucket = key => ({ key: key, act: {}, weak: 0, floater: 0, sub: 0, apol: 0, absent: 0, canc: 0, total: 0 });
  const weeks = {}, months = {}, events = [];
  const tot = newBucket('total');
  const credit = (d, act, h) => {
    if (acts.indexOf(act) < 0) acts.push(act);
    const wk = fmtDate_(weekStart_(d)), mo = Utilities.formatDate(d, 'Africa/Cairo', 'yyyy-MM');
    [weeks[wk] || (weeks[wk] = newBucket(wk)), months[mo] || (months[mo] = newBucket(mo)), tot].forEach(B => {
      const x = B.act[act] || (B.act[act] = { n: 0, h: 0 });
      x.n++; x.h = r2(x.h + h); B.total = r2(B.total + h);
    });
  };
  const miss = (d, field) => {
    const wk = fmtDate_(weekStart_(d)), mo = Utilities.formatDate(d, 'Africa/Cairo', 'yyyy-MM');
    [weeks[wk] || (weeks[wk] = newBucket(wk)), months[mo] || (months[mo] = newBucket(mo)), tot].forEach(B => B[field]++);
  };
  read_(T.sessions).map(sessionObj_).forEach(s => {
    if (!s.dateObj || s.dateObj < a || s.dateObj > b) return;
    const h = Number(s.hours) || 0;
    if (s.coach === name) {
      if (isWork_(s.status)) {
        credit(s.dateObj, s.act, h);
        if (s.status === ST.weak) miss(s.dateObj, 'weak');
        if (s.status === ST.floater) miss(s.dateObj, 'floater');
        if (s.status === ST.sub) miss(s.dateObj, 'sub');
        if (s.status !== ST.present) events.push({ date: s.date, act: s.act, what: s.status + ' — ' + h + ' ساعة' });
      }
      else if (s.status === ST.cancel) { miss(s.dateObj, 'canc'); events.push({ date: s.date, act: s.act, what: 'ملغية' }); }
      else {
        miss(s.dateObj, s.status === ST.apol ? 'apol' : 'absent');
        events.push({ date: s.date, act: s.act, what: s.status + (s.notes && s.status !== ST.cancel ? ' — السبب: ' + s.notes : '') + (s.sub ? ' — نزل بديل: ' + s.sub : '') });
      }
    } else if (s.sub === name && !isWork_(s.status) && s.status !== ST.cancel) {
      credit(s.dateObj, s.act, h);
      events.push({ date: s.date, act: s.act, what: 'نزل بديل عن ' + s.coach });
    }
  });
  read_(T.maqraa).map(maqraaObj_).forEach(m => {
    if (m.coach !== name || !m.dateObj || m.dateObj < a || m.dateObj > b || m.att !== ST.present) return;
    credit(m.dateObj, 'مقرأة', Number(m.hours) || 0);
  });
  const sortK = o => Object.keys(o).sort().map(k => o[k]);
  events.sort((x, y) => x.date.localeCompare(y.date));
  return {
    name: name, branch: str_(info.r[C.branch]), dept: str_(info.r[C.dept]), type: str_(info.r[C.type]) || 'غير محدد',
    coord: str_(info.r[C.coord]), from: fmtDate_(a), to: fmtDate_(b), acts: acts,
    weeks: sortK(weeks), months: sortK(months), total: tot, events: events, generated: now_()
  };
}

/* ===================== حذف وإعادة تسمية (من التطبيق) ===================== */

function renameInCol_(name, col, from, to) {
  const s = sh_(name), lr = s.getLastRow();
  if (lr < 2) return 0;
  const rng = s.getRange(2, col + 1, lr - 1, 1);
  const v = rng.getValues();
  let n = 0;
  v.forEach(r => { if (str_(r[0]) === from) { r[0] = to; n++; } });
  if (n) rng.setValues(v);
  return n;
}

function countInCol_(name, col, val) {
  const s = sh_(name), lr = s.getLastRow();
  if (lr < 2) return 0;
  return s.getRange(2, col + 1, lr - 1, 1).getValues().filter(r => str_(r[0]) === val).length;
}

function countPartsInCol_(name, col, val) {
  const s = sh_(name), lr = s.getLastRow();
  if (lr < 2) return 0;
  return s.getRange(2, col + 1, lr - 1, 1).getValues().filter(r => hasPart_(r[0], val)).length;
}

/** بيشيل كل الصفوف اللي قيمتها في العمود ده = val، والباقي بيطلع لفوق */
function deleteRowsWhere_(name, col, val) {
  const s = sh_(name), lr = s.getLastRow(), lc = s.getLastColumn();
  if (lr < 2) return 0;
  const rng = s.getRange(2, 1, lr - 1, lc);
  const v = rng.getValues();
  const keep = v.filter(r => str_(r[col]) !== val);
  const n = v.length - keep.length;
  if (!n) return 0;
  rng.clearContent();
  if (keep.length) s.getRange(2, 1, keep.length, lc).setValues(keep);
  return n;
}

/** بيشيل قيمة من عمود في تاب القوائم والباقي بيطلع لفوق */
function removeFromList_(header, value) {
  const s = sh_(T.lists), lc = Math.max(s.getLastColumn(), 1);
  const c = s.getRange(1, 1, 1, lc).getValues()[0].map(str_).indexOf(header) + 1;
  if (!c) return false;
  const lr = Math.max(s.getLastRow(), 1);
  const vals = s.getRange(1, c, lr, 1).getValues().map(r => str_(r[0]));
  const i = vals.indexOf(value, 1);
  if (i < 1) return false;
  s.getRange(i + 1, c).deleteCells(SpreadsheetApp.Dimension.ROWS);
  return true;
}

function deleteTerm_(u, p) {
  mustAdmin_(u);
  const term = need_(p.term, 'الترم');
  return withLock_(() => {
    const count = countInCol_(T.sessions, S.term, term) + countInCol_(T.maqraa, M.term, term);
    if (count && !p.withRecords) return { blocked: true, count: count };
    deleteRowsWhere_(T.sessions, S.term, term);
    deleteRowsWhere_(T.maqraa, M.term, term);
    deleteRowsWhere_(T.terms, TR.term, term);
    removeFromList_('الترمات', term);
    return { deleted: count };
  });
}

function deleteCoach_(u, p) {
  const name = need_(p.name, 'اسم المربي');
  return withLock_(() => {
    const ex = read_(T.coaches).find(x => str_(x.r[C.name]) === name);
    if (!ex) throw new Error('المربي ده مش موجود');
    if (!canEdit_(u) || !coachInScope_(u, ex.r[C.branch], ex.r[C.dept])) throw new Error('مش مسموحلك تمسح المربي ده');
    if (u.role !== 'admin' && (parts_(ex.r[C.branch]).length > 1 || parts_(ex.r[C.dept]).length > 1))
      throw new Error('المربي ده مشترك مع قسم أو فرع تاني، الأدمن بس يقدر يمسحه');
    const count = countInCol_(T.sessions, S.coach, name) + countInCol_(T.sessions, S.sub, name) + countInCol_(T.maqraa, M.coach, name);
    if (count && u.role !== 'admin') throw new Error('المربي ده ليه ' + count + ' تسجيل، فالأدمن بس يقدر يمسحه نهائي. أو غيّر حالته لـ «متوقف».');
    if (count && !p.withRecords) return { blocked: true, count: count };
    if (count) {
      // مسح نهائي: تسجيلاته بتتمسح، والحلقات اللي كان فيها بديل لحد تاني بتفضل من غير اسم البديل
      deleteRowsWhere_(T.sessions, S.coach, name);
      renameInCol_(T.sessions, S.sub, name, '');
      deleteRowsWhere_(T.maqraa, M.coach, name);
    }
    sh_(T.coaches).deleteRow(read_(T.coaches).find(x => str_(x.r[C.name]) === name).n);
    return coaches_(u);
  });
}

function deleteUser_(u, p) {
  mustAdmin_(u);
  const n = Number(p.n) || 0;
  return withLock_(() => {
    const cur = usersList_().find(x => x.n === n);
    if (!cur) throw new Error('المستخدم ده مش موجود');
    if (cur.name === u.name) throw new Error('ما ينفعش تمسح حسابك');
    sh_(T.users).deleteRow(cur.n);
    return usersList_();
  });
}

function removeListItem_(u, p) {
  mustAdmin_(u);
  const header = need_(p.list, 'القائمة');
  const value = need_(p.value, 'القيمة');
  const col = { 'الفروع': [C.branch, S.branch, U.branch], 'الأقسام': [C.dept, S.dept, U.dept] }[header];
  if (!col) throw new Error('القائمة دي ما بتتعدلش من هنا');
  withLock_(() => {
    const used = countPartsInCol_(T.coaches, col[0], value) + countInCol_(T.sessions, col[1], value) + countInCol_(T.users, col[2], value)
      + (header === 'الفروع' ? countInCol_(T.maqraa, M.branch, value) : 0);
    if (used) throw new Error('«' + value + '» مستخدم في ' + used + ' مكان (مربين أو حلقات أو مستخدمين)، فما ينفعش يتمسح.');
    removeFromList_(header, value);
  });
  return bootstrap_(u).lists;
}

/* ===================== Setup (من المحرر) ===================== */

/** بتضيف عنوان عمود لو مش موجود */
function ensureHeader_(name, col, title) {
  const s = sh_(name);
  if (s.getMaxColumns() < col) s.insertColumnsAfter(s.getMaxColumns(), col - s.getMaxColumns());
  const c = s.getRange(1, col);
  if (!str_(c.getValue())) {
    c.setValue(title);
    const prev = s.getRange(1, col - 1);
    prev.copyFormatToRange(s, col, col, 1, 1);
  }
}

/** شغّلها مرة واحدة: بتعمل تاب المستخدمين والترمات وتديك كود الأدمن */
function setup() {
  const ss = ss_();
  let us = ss.getSheetByName(T.users);
  if (!us) {
    us = ss.insertSheet(T.users);
    us.getRange(1, 1, 1, 7).setValues([['الاسم', 'الكود', 'الدور', 'القسم', 'الفرع', 'نشط', 'الإيميل (للتقرير الشهري)']])
      .setFontWeight('bold').setBackground('#1f4e5f').setFontColor('#ffffff');
    us.setFrozenRows(1);
    us.setRightToLeft(true);
    us.getRange('B:B').setNumberFormat('@');
    us.getRange(2, 1, 1, 7).setValues([['أحمد أيمن', '', 'أدمن', ALL, ALL, 'نعم', '']]);
  }
  ensureHeader_(T.users, U.email + 1, 'الإيميل (للتقرير الشهري)');

  // أعمدة جديدة في التابات الأصلية (بتتضاف في الآخر، فالمعادلات ما بتتأثرش)
  ensureHeader_(T.sessions, S.hours + 1, 'الساعات');
  ensureHeader_(T.coaches, C.type + 1, 'نوع التعاقد');
  const L = lists_();
  const dv = (vals) => SpreadsheetApp.newDataValidation().requireValueInList(vals, true).setAllowInvalid(false).build();
  us.getRange('C2:C500').setDataValidation(dv(Object.keys(ROLE_MAP)));
  us.getRange('D2:D500').setDataValidation(dv([ALL].concat(L['الأقسام'] || [])));
  us.getRange('E2:E500').setDataValidation(dv([ALL].concat(L['الفروع'] || [])));
  us.getRange('F2:F500').setDataValidation(dv(['نعم', 'لا']));
  sh_(T.coaches).getRange(2, C.type + 1, 999, 1).setDataValidation(dv(CONTRACTS));

  let ts = ss.getSheetByName(T.terms);
  if (!ts) {
    ts = ss.insertSheet(T.terms);
    ts.getRange(1, 1, 1, 5).setValues([['الترم', 'القسم', 'تاريخ البداية', 'عدد الأسابيع', 'مدة الحلقة (ساعات)']])
      .setFontWeight('bold').setBackground('#1f4e5f').setFontColor('#ffffff');
    ts.setFrozenRows(1);
    ts.setRightToLeft(true);
    const terms = L['الترمات'] || [];
    if (terms.length) ts.getRange(2, 1, terms.length, 5).setValues(terms.map(t => [t, '', '', 14, '']));
    ts.getRange('C2:C200').setNumberFormat('yyyy-mm-dd');
  }
  ensureHeader_(T.terms, TR.hours + 1, 'مدة الحلقة (ساعات)');

  generateCodes();
  installMonthlyTrigger();
  Logger.log('تمام. افتح تاب «المستخدمين» تلاقي كودك، وضيف المنسقين والـ HR والمديرين وشغّل generateCodes().');
}

/** بتملى أي كود فاضي في تاب المستخدمين بكود 8 أرقام مش متكرر */
function generateCodes() {
  const sh = sh_(T.users);
  const lr = sh.getLastRow();
  if (lr < 2) return;
  const rng = sh.getRange(2, 1, lr - 1, 2);
  const v = rng.getValues();
  const used = {};
  v.forEach(r => { if (str_(r[1])) used[str_(r[1])] = true; });
  let made = 0;
  v.forEach(r => {
    if (str_(r[0]) && !str_(r[1])) {
      let c;
      do { c = String(Math.floor(10000000 + Math.random() * 90000000)); } while (used[c]);
      used[c] = true; r[1] = c; made++;
    }
  });
  sh.getRange(2, 2, v.length, 1).setNumberFormat('@').setValues(v.map(r => [String(r[1])]));
  Logger.log('اتعمل ' + made + ' كود جديد');
}
