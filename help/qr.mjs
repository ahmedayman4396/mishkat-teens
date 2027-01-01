// بيرسم QR لينكات تمارين التدريب (help/qr.js) — بيتشغل لو اتضافت فئة جديدة في help/training.js:   MODS=… node help/qr.mjs   (npm i qrcode-generator)
import { createRequire } from 'module'; import fs from 'fs';
const qrcode = createRequire(process.env.MODS || import.meta.url)('qrcode-generator'), T = createRequire(import.meta.url)('./training.js'), BASE = 'https://ahmedayman4396.github.io/mishkat-teens/', out = {};
export const link = (id, s) => `${BASE}training.html?try=${id}&s=${s}`;
for (const t of T.tracks) for (const s of t.sites) { const q = qrcode(0, 'M'); q.addData(link(t.id, s)); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; } out[t.id + '|' + s] = [n, d]; }
{ const q = qrcode(0, 'M'); q.addData(BASE + 'manual/'); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; } out.man = [n, d]; }   // المانيوال المفتوح
fs.writeFileSync(new URL('./qr.js', import.meta.url), '// بيتعمل لوحده من help/qr.mjs\nvar QR = ' + JSON.stringify(out) + ';\n'); console.log(Object.keys(out).length, 'QR');
