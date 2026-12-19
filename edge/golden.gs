
// ======================================================================
//   v6.2 (اختبار): «البصمة الذهبية» — كل شاشات القراية لكل مستخدم ومجموعة وحلقة
//   بتتشغّل هنا وفي السيرفر الجديد، وبتتقارن ببصمة (hash) لكل نتيجة.
//   أثناء الاختبار أي كتابة ممنوعة (sbRpc_ بترفض أي حاجة غير القراية).
// ======================================================================
function goldenHash_(s) {   // FNV-1a 32bit (نفس النتيجة في أي مكان)
  var h = 0x811c9dc5;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}
function goldenCalls_() {
  var users = rows_(T.users).filter(function (u) { return u.active !== 'لا' && loginKey_(u); });
  var classes = rows_(T.classes).map(function (c) { return c; });
  var asmts = rows_(T.asmt).map(function (a) { return a.id; });
  var students = rows_(T.students).map(function (s) { return s.code; });
  var meets = rows_(T.meet).map(function (m) { return m.id; });
  var sections = rows_(T.sections).map(function (s) { return s.code; });
  var kinds = Object.keys(KINDS);
  var calls = [];
  var plain = ['login', 'adminData', 'adminTerms', 'asmtHome', 'asmtMeta', 'authStatus', 'casesHome', 'certClasses', 'classAdmin',
    'followHome', 'leaderboard', 'meetHome', 'myMeetings', 'myQuranEvals', 'myTodo', 'myWarns', 'progress', 'qualityBoard',
    'quranHome', 'substituteClasses', 'visitMeta', 'coordBoard', 'coachKpis'];
  users.forEach(function (u) {
    var k = loginKey_(u), isBig = /أدمن|منسق|جودة|هيد|مدير/.test(String(u.roles));
    plain.forEach(function (f) { calls.push([f, [k]]); });
    [0, 1].forEach(function (off) { calls.push(['followDashboard', [k, off]]); });
    ['mid', 'final', 'all'].forEach(function (kd) { calls.push(['gradeBoard', [k, kd]]); });
    ['2026-11', '2026-12'].forEach(function (m) { calls.push(['monthlyReport', [k, m]]); calls.push(['coachKpis', [k, m]]); });
    ['maqraa', 'qvisit'].forEach(function (f) { calls.push(['qformMeta', [k, f]]); calls.push(['qformList', [k, f]]); });
    kinds.forEach(function (kd) { calls.push(['caseMeta', [k, kd]]); calls.push(['caseList', [k, kd, '']]); });
    sections.forEach(function (s) { calls.push(['certTpl', [k, s]]); });
    asmts.forEach(function (id) { calls.push(['asmtReport', [k, id]]); });
    meets.forEach(function (id) { calls.push(['meetGet', [k, id]]); });
    classes.forEach(function (c) {
      var mine = c.coach === u.code || c.assistant === u.code;
      if (!mine && !isBig) return;
      ['followClass', 'quranClass', 'classSubs', 'classWarns', 'visitHistory', 'certData', 'exportData'].forEach(function (f) { calls.push([f, [k, c.name]]); });
      calls.push(['myHistory', [k, c.name, false]]);
      calls.push(['findStudents', [k, 'م', c.name]]);
      ['mid', 'final'].forEach(function (kd) { calls.push(['certGuide', [k, c.name, kd]]); });
      asmts.forEach(function (id) { calls.push(['asmtGet', [k, id, c.name]]); });
      if (asmts.length > 1) calls.push(['asmtCompare', [k, asmts[0], asmts[1], c.name]]);
      for (var n = 1; n <= 14; n++) { calls.push(['followSession', [k, c.name, n]]); if (mine) calls.push(['getSession', [k, c.name, n, false]]); }
      calls.push(['examForm', [k, c.name, '', false]]);
    });
    if (isBig) {
      students.forEach(function (s) { calls.push(['studentReport', [k, s]]); });
      users.forEach(function (o) { calls.push(['coachProfile', [k, o.code, '', '']]); calls.push(['coordDetail', [k, o.code, '', '']]); });
    }
  });
  return calls;
}
// بيشغّل البصمة: from/to لتقسيم الشغل على كذا تشغيل. بيرجع { n, total, items: [[i, fn, hash, len]] }
function goldenRun_(from, to, keepFull) {
  var calls = goldenCalls_(), items = [], orig = sbRpc_;
  sbRpc_ = function (fn, body) { if (fn !== 'portal_read') throw new Error('READONLY ' + fn); return orig(fn, body); };
  var oldSleep = noteFail_;
  noteFail_ = function () {};   // من غير الانتظار والعداد بتوع الكود الغلط
  try {
    to = Math.min(to || calls.length, calls.length);
    CACHE_ = {}; SC_GEN_ = null; SS_ = null;   // الكاش مشترك بين النداءات (مفيش كتابة أثناء الاختبار)
    for (var i = from || 0; i < to; i++) {
      var c = calls[i], s;
      AUTH_EMAIL_ = '';
      try { s = JSON.stringify(API_FUNCS[c[0]].apply(null, c[1])); } catch (e) { s = 'ERR:' + (e && e.message || e); }
      items.push(keepFull ? [i, c[0], goldenHash_(s), s.length, s] : [i, c[0], goldenHash_(s), s.length]);
    }
  } finally { sbRpc_ = orig; noteFail_ = oldSleep; }
  return { total: calls.length, items: items };
}
// من المحرر: بيحفظ البصمات في Supabase (تاب zz_golden) على دفعات. لو الوقت خلص، شغّله تاني وهيكمّل من مكانه.
function goldenDump() {
  var props = PropertiesService.getScriptProperties(), t0 = Date.now();
  var from = Number(props.getProperty('GOLDEN_FROM2') || 0), total = from + 1, saved = 0;
  if (!from) sbRpc_('portal_load', { p_tab: 'zz_golden', p_rows: [] });
  while (from < total && Date.now() - t0 < 270000) {
    var r = goldenRun_(from, from + 300);
    total = r.total;
    sbRpc_('portal_append', { p_tab: 'zz_golden', p_rows: [{ from: from, items: r.items }] });
    saved += r.items.length; from += r.items.length || 300;
  }
  if (from >= total) props.deleteProperty('GOLDEN_FROM2'); else props.setProperty('GOLDEN_FROM2', String(from));
  Logger.log((from >= total ? 'خلص: ' : 'لسه — شغّله تاني: ') + from + ' من ' + total + ' (المرة دي ' + saved + ' في ' + (Date.now() - t0) + 'ms)');
}
// للفروق: النتيجة كاملة لأرقام معينة
function goldenFull(idsCsv) {
  var ids = String(idsCsv || PropertiesService.getScriptProperties().getProperty('GOLDEN_IDS') || '').split(',').map(Number);
  var out = [];
  ids.forEach(function (i) { var r = goldenRun_(i, i + 1, true); out.push(r.items[0]); });
  sbRpc_('portal_load', { p_tab: 'zz_golden_full', p_rows: [] });
  sbRpc_('portal_append', { p_tab: 'zz_golden_full', p_rows: out.map(function (x) { return { i: x[0], fn: x[1], h: x[2], s: x[4] }; }) });
  Logger.log('اتحفظ ' + out.length);
}
