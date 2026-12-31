// ======================================================================
//   Web Push من غير مكتبات: تشفير الرسالة (RFC 8291 / aes128gcm) وتوقيع VAPID (RFC 8292) بـ WebCrypto.
//   شغال في Deno (Supabase Edge) وفي Node للاختبار: node tests/push.mjs
// ======================================================================
const te = new TextEncoder(), S = globalThis.crypto.subtle;
export const b64u = (b) => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64u = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hkdf(salt, ikm, info, len) { const k = await S.importKey('raw', ikm, 'HKDF', false, ['deriveBits']); return new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8)); }

// مفاتيح VAPID: بتتعمل مرة واحدة على السيرفر وبتتحفظ هناك بس
export async function newKeys() { const k = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); return { pub: b64u(await S.exportKey('raw', k.publicKey)), jwk: await S.exportKey('jwk', k.privateKey) }; }
export async function vapid(endpoint, keys, sub, now = Date.now()) {
  const h = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), c = b64u(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub })));
  const k = await S.importKey('jwk', keys.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), s = await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(`${h}.${c}`)); return `vapid t=${h}.${c}.${b64u(s)}, k=${keys.pub}`;
}
export async function encrypt(text, p256dh, auth, test) {
  const ua = unb64u(p256dh), secret = unb64u(auth); if (ua.length !== 65 || ua[0] !== 4 || secret.length !== 16) throw new Error('اشتراك غير صحيح');
  const me = test ? test.pair : await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), salt = test ? test.salt : crypto.getRandomValues(new Uint8Array(16)), pub = new Uint8Array(await S.exportKey('raw', me.publicKey));
  const shared = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, me.privateKey, 256));
  const ikm = await hkdf(secret, shared, cat(te.encode('WebPush: info\0'), ua, pub), 32), cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const body = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv: nonce }, await S.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), cat(te.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, pub.length]), pub, body);
}
// خدمات الإشعارات المعروفة بس (علشان محدش يستخدم السيرفر يبعت طلبات لعناوين تانية)
export function okEndpoint(u) { try { const x = new URL(u); return x.protocol === 'https:' && !x.port && !x.username && /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(x.hostname) && u.length < 1000; } catch (e) { return false; } }
export async function send(sub, msg, keys, contact, f = fetch) {
  if (!okEndpoint(sub.endpoint)) return 400;
  const r = await f(sub.endpoint, { method: 'POST', redirect: 'manual', headers: { Authorization: await vapid(sub.endpoint, keys, contact), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '43200', Urgency: 'high' }, body: await encrypt(JSON.stringify(msg), sub.p256dh, sub.auth) });
  try { await r.body?.cancel(); } catch (e) { /* مش مهم */ } return r.status;
}
// 3 إشعارات أو أكتر في نفس الوقت = رسالة واحدة. site علشان اللينك
export function digest(list, name) {
  if (list.length < 3) return list.map((x) => ({ t: x.t, b: x.b, g: x.k }));
  const l = [...list].sort((a, b) => b.hot - a.hot), seen = new Set(), t = l.map((x) => x.t).filter((x) => !seen.has(x) && seen.add(x));
  return [{ t: `🔔 ${list.length}${list.length > 10 ? ' حاجة' : ' حاجات'} محتاجاك في ${name}`, b: t.slice(0, 4).join('\n') + (t.length > 4 ? '\n…' : ''), g: 'digest' }];
}
export const hourCairo = (ms) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hourCycle: 'h23' }).format(ms));
