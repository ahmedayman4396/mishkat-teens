// الاستخدام: headersToKeys = لكل تاب {اسم العمود: المفتاح} من T في Code.gs، headers = <teens|dar>_snapshot_tabs.headers، snapRows = [[tab,row_num,data]] من <teens|dar>_snapshot_rows لنفس run_id
// اتجرب 30 ديسمبر 2026 على نسخة تينز 27 ودار 25
// يرجّع بيانات البوابة من نسخة ليلية (headers + rows بأسامي الأعمدة بالعربي) لشكل portal.rows — من غير ما يكتب على الأصل
export function restore(headersToKeys, headers, snapRows) {
  const iso = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/, out = {};
  for (const [tab, r, data] of snapRows) {
    const map = headersToKeys[tab]; if (!map) throw new Error('تاب مش معروف: ' + tab);
    const o = {};
    const keys = Object.values(map);
    headers[tab].forEach((h, i) => { if (!h) return; const k = h in map ? map[h] : keys[i], v = data[h];   // اسم العمود اتغيّر = نمشي بترتيبه
      if (!k) throw new Error('عمود مش معروف: ' + tab + ' / ' + h); o[k] = typeof v === 'string' && iso.test(v) ? { $d: Date.parse(v) } : v === null || v === undefined ? '' : v; });
    (out[tab] = out[tab] || []).push([r, o]);
  }
  return out;
}
