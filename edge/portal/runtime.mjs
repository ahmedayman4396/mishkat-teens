// ======================================================================
//   مشغّل كود بوابة مشكاة (Code.gs) برّا جوجل — Supabase Edge (Deno) أو Node للاختبار.
//   نفس الكود بالظبط، ومعاه بدايل صغيرة لخدمات جوجل:
//   Date بتوقيت القاهرة، Utilities، Session، PropertiesService، CacheService، LockService، UrlFetchApp.
//   البيانات في الذاكرة (store)، وأي كتابة بتتسجل في ops عشان تتبعت لـ Supabase في الآخر.
// ======================================================================
import { createHmac } from 'node:crypto';
import { Buffer } from 'node:buffer';

export const TZ = 'Africa/Cairo';

// ---------- التوقيت: فرق القاهرة عن UTC لأي لحظة (فيها التوقيت الصيفي) ----------
const fmtCache = {};
function dtf(tz) {
  return fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short'
  }));
}
// أجزاء التاريخ في توقيت معين للحظة utc (ms)
function slowParts(ms, tz) {
  const o = {};
  for (const p of dtf(tz).formatToParts(new Date(ms))) o[p.type] = p.value;
  return { y: +o.year, m: +o.month - 1, d: +o.day, h: +o.hour, mi: +o.minute, s: +o.second };
}
// v8.4: فرق التوقيت بيتحسب مرة لكل ساعة ويفضل محفوظ (التوقيت الصيفي بيتغيّر على راس الساعة)، والباقي حساب عادي. كان نص وقت السيرفر رايح هنا.
const HOUR = 36e5, offCache = {};
function shiftMs(ms, tz) {
  const c = offCache[tz] || (offCache[tz] = new Map()), k = Math.floor(ms / HOUR); let v = c.get(k);
  if (v === undefined) { const t = k * HOUR, p = slowParts(t, tz); v = Date.UTC(p.y, p.m, p.d, p.h, p.mi, p.s) - t; if (c.size > 60000) c.clear(); c.set(k, v); }
  return v;
}
export function partsAt(ms, tz = TZ) {
  if (!Number.isFinite(ms)) throw new RangeError('Invalid time value');
  const x = new Date(ms + shiftMs(ms, tz));
  return { y: x.getUTCFullYear(), m: x.getUTCMonth(), d: x.getUTCDate(), h: x.getUTCHours(), mi: x.getUTCMinutes(), s: x.getUTCSeconds(), ms: x.getUTCMilliseconds(), wd: x.getUTCDay() };
}
// الفرق بالدقايق (زي getTimezoneOffset: UTC - local)
function offsetMin(ms, tz = TZ) {
  const p = partsAt(ms, tz);
  const asUtc = Date.UTC(p.y, p.m, p.d, p.h, p.mi, p.s, p.ms);
  return Math.round((ms - asUtc) / 60000);
}
// من أجزاء محلية (القاهرة) للحظة UTC
function localToUtc(y, m, d, h, mi, s, ms, tz = TZ) {
  const guess = Date.UTC(y, m, d, h, mi, s, ms);
  let off = offsetMin(guess, tz);
  let t = guess + off * 60000;
  const off2 = offsetMin(t, tz);
  if (off2 !== off) t = guess + off2 * 60000;
  return t;
}

const NativeDate = Date;
const LOCAL_ISO = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/;

// Date بتوقيت القاهرة: نفس اللحظة، بس كل الـ getters/setters المحلية بالقاهرة
export class CairoDate extends NativeDate {
  constructor(...a) {
    if (a.length === 0) { super(); return; }
    if (a.length === 1) {
      const v = a[0];
      if (typeof v === 'string') {
        const m = v.trim().match(LOCAL_ISO);
        if (m) { super(localToUtc(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0), +((m[7] || '0') + '00').slice(0, 3))); return; }
      }
      super(v instanceof NativeDate ? v.getTime() : v); return;
    }
    const [y, mo, d = 1, h = 0, mi = 0, s = 0, ms = 0] = a.map(Number);
    super(localToUtc(y, mo, d, h, mi, s, ms));
  }
  static now() { return NativeDate.now(); }
  static parse(s) { return new CairoDate(s).getTime(); }
  static UTC(...a) { return NativeDate.UTC(...a); }
  _p() { return partsAt(this.getTime()); }
  getFullYear() { return this._p().y; }
  getMonth() { return this._p().m; }
  getDate() { return this._p().d; }
  getDay() { return this._p().wd; }
  getHours() { return this._p().h; }
  getMinutes() { return this._p().mi; }
  getSeconds() { return this._p().s; }
  getMilliseconds() { return this._p().ms; }
  getYear() { return this._p().y - 1900; }
  getTimezoneOffset() { return offsetMin(this.getTime()); }
  _set(ch) {
    const p = this._p();
    Object.assign(p, ch);
    const t = localToUtc(p.y, p.m, p.d, p.h, p.mi, p.s, p.ms);
    this.setTime(t);
    return t;
  }
  setFullYear(y, m, d) { const c = { y }; if (m !== undefined) c.m = m; if (d !== undefined) c.d = d; return this._set(c); }
  setMonth(m, d) { const c = { m }; if (d !== undefined) c.d = d; return this._set(c); }
  setDate(d) { return this._set({ d }); }
  setHours(h, mi, s, ms) { const c = { h }; if (mi !== undefined) c.mi = mi; if (s !== undefined) c.s = s; if (ms !== undefined) c.ms = ms; return this._set(c); }
  setMinutes(mi, s, ms) { const c = { mi }; if (s !== undefined) c.s = s; if (ms !== undefined) c.ms = ms; return this._set(c); }
  setSeconds(s, ms) { const c = { s }; if (ms !== undefined) c.ms = ms; return this._set(c); }
  setMilliseconds(ms) { return this._set({ ms }); }
  toString() { const p = this._p(); return `${p.y}-${pad(p.m + 1)}-${pad(p.d)} ${pad(p.h)}:${pad(p.mi)}:${pad(p.s)} GMT+0${-offsetMin(this.getTime()) / 60}00 (Cairo)`; }
  toDateString() { const p = this._p(); return `${p.y}-${pad(p.m + 1)}-${pad(p.d)}`; }
}
function pad(n, w = 2) { return String(n).padStart(w, '0'); }

// ---------- Utilities ----------
// Java SimpleDateFormat (الأشكال اللي الكود بيستخدمها + شوية زيادة)
function formatDate(date, tz, fmt) {
  const p = partsAt(date.getTime(), tz || TZ);
  return String(fmt).replace(/yyyy|yy|MM|M|dd|d|HH|H|hh|h|mm|ss|SSS|a|EEE/g, (t) => {
    switch (t) {
      case 'yyyy': return String(p.y);
      case 'yy': return pad(p.y % 100);
      case 'MM': return pad(p.m + 1);
      case 'M': return String(p.m + 1);
      case 'dd': return pad(p.d);
      case 'd': return String(p.d);
      case 'HH': return pad(p.h);
      case 'H': return String(p.h);
      case 'hh': return pad(p.h % 12 || 12);
      case 'h': return String(p.h % 12 || 12);
      case 'mm': return pad(p.mi);
      case 'ss': return pad(p.s);
      case 'SSS': return pad(p.ms, 3);
      case 'a': return p.h < 12 ? 'AM' : 'PM';
      case 'EEE': return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][p.wd];
    }
  });
}
function parseDate(str, tz, fmt) {
  const s = String(str).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!m || (fmt.length > 10 && !m[4])) throw new Error('Unparseable date: ' + s);
  return new CairoDate(localToUtc(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0), 0, tz || TZ));
}
function toSignedBytes(buf) { return Array.from(buf, (b) => (b > 127 ? b - 256 : b)); }
function bytesToBuf(x) { return Buffer.from(Array.isArray(x) ? x.map((b) => b & 255) : x); }
const Utilities = {
  formatDate, parseDate,
  sleep(ms) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.min(ms, 2000)); } catch (e) {} },
  computeHmacSha256Signature(value, key) {
    return toSignedBytes(createHmac('sha256', bytesToBuf(typeof key === 'string' ? Buffer.from(key, 'utf8') : key)).update(typeof value === 'string' ? Buffer.from(value, 'utf8') : bytesToBuf(value)).digest());
  },
  base64DecodeWebSafe(s) { return toSignedBytes(Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64')); },
  newBlob(bytes) { return { getDataAsString() { return bytesToBuf(bytes).toString('utf8'); } }; },
};

// ---------- كاش للعدادات بس (محاولات الدخول الغلط). مفيش getAll، فكاش التابات (sc_) بيتقفل ----------
const smallCache = new Map();
const CacheService = {
  getScriptCache() {
    return {
      get(k) { const e = smallCache.get(k); if (!e) return null; if (e.exp < NativeDate.now()) { smallCache.delete(k); return null; } return e.v; },
      put(k, v, ttl) { smallCache.set(k, { v: String(v), exp: NativeDate.now() + (ttl || 600) * 1000 }); },
      remove(k) { smallCache.delete(k); },
    };
  },
};
// القفل: الكتابة بتتأكد من النسخة في الآخر (optimistic)، فالقفل هنا مش محتاج يعمل حاجة
const lockObj = { waitLock() {}, tryLock() { return true; }, releaseLock() {}, hasLock() { return true; } };
const LockService = { getScriptLock() { return lockObj; }, getUserLock() { return lockObj; }, getDocumentLock() { return lockObj; } };
const Session = { getScriptTimeZone() { return TZ; }, getActiveUser() { return { getEmail() { return ''; } }; } };
const Logger = { log(...a) { if (globalThis.__PORTAL_LOG__) console.log(...a); } };
const notHere = (name) => new Proxy({}, { get() { throw new Error(name + ' مش متاح برّا جوجل'); } });

// ---------- المخزن: نسخة من portal.rows في الذاكرة + تسجيل الكتابات ----------
// base: { tab: [[r, data], ...] } (مشترك، ما بيتغيّرش)، والطلب بيشتغل على نسخة منه
export function makeStore(base) {
  const tabs = new Map();      // tab -> Map(r -> data)  (نسخة الطلب، بتتعمل أول ما التاب يتلمس)
  const ops = [];
  function tab(name) {
    let t = tabs.get(name);
    if (!t) { t = new Map((base[name] || []).map((e) => [e[0], e[1]])); tabs.set(name, t); }
    return t;
  }
  function read(names) {
    const out = {};
    for (const n of names) {
      const t = tabs.get(n);
      if (t) out[n] = [...t.entries()].sort((a, b) => a[0] - b[0]);
      else out[n] = base[n] || [];
    }
    return out;
  }
  const rpc = {
    portal_read({ p_tabs }) { return read(p_tabs); },
    portal_append({ p_tab, p_rows }) {
      const t = tab(p_tab); let next = 1; for (const r of t.keys()) if (r > next) next = r; next += 1;
      const rs = p_rows.map((row, i) => { t.set(next + i, row); return next + i; });
      ops.push({ op: 'append', tab: p_tab, rows: p_rows.map((row, i) => [rs[i], row]) });
      return rs;
    },
    portal_update({ p_tab, p_r, p_data }) {
      const t = tab(p_tab); if (!t.has(p_r)) throw new Error(`portal_update: row ${p_tab}/${p_r} not found`);
      t.set(p_r, p_data); ops.push({ op: 'update', tab: p_tab, r: p_r, data: p_data }); return null;
    },
    portal_set_cell({ p_tab, p_r, p_key, p_value }) {
      const t = tab(p_tab); if (!t.has(p_r)) throw new Error(`portal_set_cell: row ${p_tab}/${p_r} not found`);
      t.set(p_r, { ...t.get(p_r), [p_key]: p_value }); ops.push({ op: 'set_cell', tab: p_tab, r: p_r, key: p_key, value: p_value }); return null;
    },
    portal_delete({ p_tab, p_rs }) {
      const t = tab(p_tab); let n = 0; for (const r of p_rs) if (t.delete(r)) n++;
      ops.push({ op: 'delete', tab: p_tab, rs: p_rs }); return n;
    },
  };
  return { rpc, ops };
}

// ---------- تحميل الكود ----------
const SHIM_NAMES = ['Date', 'Utilities', 'Session', 'PropertiesService', 'CacheService', 'LockService', 'UrlFetchApp',
  'Logger', 'SpreadsheetApp', 'ScriptApp', 'HtmlService', 'ContentService', 'DriveApp', 'MailApp', 'GmailApp'];
const TAIL = `
;return {
  call: function (fnName, args, tok, ip) {
    if (typeof CLIENT_IP_ !== 'undefined') CLIENT_IP_ = ip || '';
    CACHE_ = {}; SC_GEN_ = null; SS_ = null; if (typeof SB_CFG_ !== 'undefined') SB_CFG_ = null;
    ensureSchema_();
    AUTH_EMAIL_ = typeof verifyTok_ === 'function' ? verifyTok_(tok) : '';
    var fn = Object.prototype.hasOwnProperty.call(API_FUNCS, String(fnName)) ? API_FUNCS[fnName] : null;
    if (!fn) throw new Error('طلب غير معروف');
    return fn.apply(null, args || []);
  },
  schema: SCHEMA, appName: APP_NAME,
  evalIn: function (src) { return eval(src); }
};`;

// بيرجع factory: كل طلب بياخد نسخة جديدة من الكود (زي Apps Script بالظبط: متغيرات نضيفة كل مرة)
export function compile(codeText) {
  const body = codeText + TAIL;
  // eslint-disable-next-line no-new-func
  return new Function(...SHIM_NAMES, body);
}

export function instantiate(factory, { store, props = {} }) {
  const allProps = { STORE: 'supabase', SUPABASE_URL: 'mem://portal', SUPABASE_KEY: 'mem', ...props };
  const PropertiesService = {
    getScriptProperties() {
      return {
        getProperty(k) { return allProps[k] === undefined ? null : String(allProps[k]); },
        getProperties() { return { ...allProps }; },
        setProperty(k, v) { allProps[k] = String(v); return this; },
        deleteProperty(k) { delete allProps[k]; return this; },
      };
    },
  };
  const UrlFetchApp = {
    mem(name) { return store.rpc.portal_read({ p_tabs: [name] })[name]; },   // v8.4: التاب من الذاكرة على طول، من غير ما كل البيانات تتحول لنص وترجع مع كل طلب
    fetch(url, opts) {
      const m = String(url).match(/\/rest\/v1\/rpc\/([a-z_]+)$/);
      if (!m || !store.rpc[m[1]]) throw new Error('UrlFetchApp مش متاح: ' + url);
      const res = store.rpc[m[1]](JSON.parse(opts.payload || '{}'));
      const txt = res === null || res === undefined ? '' : JSON.stringify(res);
      return { getResponseCode() { return res === null ? 204 : 200; }, getContentText() { return txt; } };
    },
  };
  const shims = {
    Date: CairoDate, Utilities, Session, PropertiesService, CacheService, LockService, UrlFetchApp, Logger,
    SpreadsheetApp: notHere('SpreadsheetApp'), ScriptApp: notHere('ScriptApp'), HtmlService: notHere('HtmlService'),
    ContentService: notHere('ContentService'), DriveApp: notHere('DriveApp'), MailApp: notHere('MailApp'), GmailApp: notHere('GmailApp'),
  };
  return factory(...SHIM_NAMES.map((n) => shims[n]));
}
