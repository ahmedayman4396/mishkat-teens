// بيصوّر خطوات المانيوال من النسخة التجريبية وبيكتب help/teens.json و help/dar.json و help/hr.json و help/img/…
//   npm i playwright-core sharp @fontsource/cairo     وبعدين     node help/build.mjs [teens|dar|hr] [id1,id2]     (CHROME=/path/to/chrome لو مش في مكانه)
//   ROLES=1 node help/build.mjs     من غير تصوير: بيمشي خطوات كل سؤال بكل دور مكتوب له، ويقول لو دور مش شايف زرار من اللي في الشرح
//   CAP=/tmp/cap node help/build.mjs     بيحفظ كمان لقطات نضيفة لكل خطوة، وبعدها node help/video.mjs بيعمل منها الفيديوهات
// أي زرار أو كلام اتغيّر في الواجهة = الخطوة هتفشل هنا بدل ما المانيوال يفضل غلط.
import { createRequire } from 'module'; import { spawn } from 'child_process'; import crypto from 'crypto'; import fs from 'fs'; import path from 'path';
import { GROUPS, TASKS } from './tasks.mjs';
const req = createRequire(process.env.MODS || import.meta.url), { chromium } = req('playwright-core'), sharp = req('sharp');
const ROOT = new URL('..', import.meta.url).pathname, SITES = process.argv[2] ? process.argv[2].split(',') : ['teens', 'dar', 'hr'], ONLY = process.argv[3] ? process.argv[3].split(',') : null, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CODES = { admin: '99999999', gm: '90000001', bm: '90000002', quality: '90000003', academic: '90000004', content: '90000005', coord: '60606060', coordONL: '62626262', quranHead: '90000006', quranCoord: '90000007', behavior: '90000008', desk: '90000009', hr: '90000010', coach: '70010001', coachONL: '70010003', director: '90000001' };
const VARS = {
  teens: { G: 'T1_السبت_بنات03', K: 'ليلى سامح فؤاد', hi: 4, n: 8, n1: 7, guest: 'عمر', birth: '2013-05-20', h1: '2027-03-20', h2: '2027-03-26', month: '2027-02' },
  dar: { G: 'أول – السبت 9.00 – أكتوبر', K: 'ليلى سامح فؤاد', hi: 4, n: 5, n1: 4, guest: 'كنزي', birth: '2020-05-20', h1: '2027-03-20', h2: '2027-03-26', month: '2027-01' },
  hr: {} };
const WORLD = { teens: 'help', dar: 'help-dar', hr: 'hr' }, servers = {}; let port = 9000 + (process.pid * 10) % 20000;
async function server(mode) { if (servers[mode]) return servers[mode]; const p = ++port, c = spawn('node', [ROOT + 'tests/server.mjs', mode, String(p)], { stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((r, j) => { c.stdout.on('data', (d) => /localhost/.test(d) && r()); c.on('exit', () => j(new Error('server ' + mode))); }); c.removeAllListeners('exit'); return servers[mode] = { p, c }; }

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', env: { ...process.env, LANGUAGE: 'en_GB' }, args: ['--lang=en-GB', '--disable-background-networking', '--no-first-run', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] });
let CAIRO = ''; try { CAIRO = [400, 600, 700].flatMap((w) => ['arabic', 'latin'].map((l) => [w, l])).map(([w, l]) => `@font-face{font-family:Cairo;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(req.resolve(`@fontsource/cairo/files/cairo-${l}-${w}-normal.woff2`)).toString('base64')}) format('woff2');unicode-range:${l === 'arabic' ? 'U+0600-06FF,U+FE70-FEFF,U+200C-200E' : 'U+0000-00FF,U+2000-206F,U+2190-21FF,U+25A0-27BF'}}`).join(''); } catch (e) {}
const mark = (els, i) => { const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; }, all = els.filter(vis); all.filter((e) => e.parentElement === all[0].parentElement).forEach((e) => e.setAttribute('data-hr', i)); return all.length; };
const draw = (n) => { const out = []; for (let i = 0; i < n; i++) { const bs = [...document.querySelectorAll(`[data-hr="${i}"]`)].map((e) => e.getBoundingClientRect()), x = Math.min(...bs.map((b) => b.left)), y = Math.min(...bs.map((b) => b.top)); out.push({ x: x + scrollX, y: y + scrollY, w: Math.max(...bs.map((b) => b.right)) - x, h: Math.max(...bs.map((b) => b.bottom)) - y }); }
  for (const b of out) { const d = document.createElement('div'), L = Math.max(3, b.x - 5), W = Math.min(document.documentElement.clientWidth - 3, b.x + b.w + 5) - L; d.className = 'hr-ring'; d.style.cssText = `position:absolute;left:${L}px;top:${b.y - 5}px;width:${W}px;height:${b.h + 10}px;border:4px solid #ff6b00;border-radius:13px;box-shadow:0 0 0 4px rgba(255,107,0,.22);pointer-events:none;z-index:9999;box-sizing:border-box`; document.body.appendChild(d); }
  return { boxes: out, H: document.documentElement.scrollHeight, W: document.documentElement.clientWidth }; };
async function ring(pg, sels) { await pg.evaluate(() => { document.querySelectorAll('.hr-ring').forEach((e) => e.remove()); document.querySelectorAll('[data-hr]').forEach((e) => e.removeAttribute('data-hr')); }); for (let i = 0; i < sels.length; i++) if (!(await pg.locator(sels[i]).evaluateAll(mark, i))) throw new Error('مش ظاهر: ' + sels[i]); return pg.evaluate(draw, sels.length); }

const CAP = process.env.CAP && !process.env.ROLES ? process.env.CAP : ''; let made = 0, bad = [];
for (const site of SITES) {
  const HR = site === 'hr', V = VARS[site], fill = (s) => typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (m, k) => V[k] ?? m) : s, dir = `${ROOT}help/img/${site}/`; fs.mkdirSync(dir, { recursive: true });
  const file = `${ROOT}help/${site}.json`, prev = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : { tasks: [] }, out = [];
  for (const t0 of TASKS) for (const as of process.env.ROLES ? t0.r : [t0.as || t0.r[0]]) { const t = { ...t0, as };
    if ((t.s || (HR ? '' : site)) !== site) continue; const roles = t.r, steps = t.steps.filter((s) => !s.s || s.s === site);
    const rec = { id: t.id, g: t.g, r: roles, p: (t.p || '').split(' ').filter(Boolean), q: t.q, k: t.k || '', when: t.when && t.when[site] || t.when, steps: [], tips: t.tips, see: t.see };
    if (ONLY && !ONLY.includes(t.id)) { const o = prev.tasks.find((x) => x.id === t.id); out.push(o || { ...rec, steps: steps.map((s) => ({ t: s.t })) }); continue; }
    const cap = { site, id: t.id, q: t.q, when: typeof rec.when === 'string' ? rec.when : '', W: HR ? 460 : 390, steps: [], tips: t.tips || [] }, capDir = CAP && `${CAP}/${site}/${t.id}`, capEnd = () => { if (CAP) { fs.mkdirSync(capDir, { recursive: true }); fs.writeFileSync(capDir + '/meta.json', JSON.stringify(cap)); } }; if (CAP) fs.rmSync(capDir, { recursive: true, force: true });
    if (!steps.some((s) => s.hi)) { rec.steps = steps.map((s) => ({ t: s.t })); cap.steps = rec.steps; capEnd(); out.push(rec); continue; }
    const sv = await server(t.world || WORLD[site]), base = `http://localhost:${sv.p}`, q = new URLSearchParams(), of = (x) => x && typeof x === 'object' ? x[site] : x; if (of(t.scene)) q.set('scene', of(t.scene)); if (of(t.now)) q.set('now', of(t.now)); const info = await (await fetch(`${base}/reset?${q}`)).json();
    const ctx = await browser.newContext({ viewport: HR ? { width: 460, height: 1500 } : { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'en-GB', timezoneId: 'Africa/Cairo' }), pg = await ctx.newPage(); if (!t.bar) await pg.addInitScript(() => { try { for (const s of ['teens', 'dar']) localStorage.setItem('mk_push_no_' + s, '9e15'); } catch (e) {} }); pg.setDefaultTimeout(5000); pg.on('dialog', (d) => d.accept('')); pg.on('pageerror', (e) => bad.push(`${site}/${t.id}: JS ${e.message.slice(0, 120)}`));
    await pg.clock.setFixedTime(new Date(info.now)); let k = 0;
    try {
      await pg.goto(base + { teens: '/', dar: '/?site=dar', hr: '/hr.html' }[site]); await pg.addStyleTag({ content: '.sticky,th{position:static!important}.toast,#toast,#swr-bar{display:none!important}.scroll{max-height:none!important}.modal .card{max-height:none!important}' + (HR ? CAIRO : '') });
      if (t.open !== 'login') { await pg.fill('#code', CODES[as]); await pg.click(HR ? '#login button' : '#login-btn'); await pg.waitForSelector(HR ? '#app:not(.hide)' : '#v-app:not(.hidden)'); await sleep(900); }
      for (const s of steps) { k++;
        for (const [op, a, b, c] of s.do || []) { const sel = fill(a), val = fill(b);
          if (op === 'tab') { const b = pg.locator(`#tabs [data-v=${a}]`); if (await b.isVisible()) { await b.click(); await sleep(900); } } else if (op === 'click') { await pg.locator(sel).first().click(); await sleep(typeof b === 'number' ? b : 250); } else if (op === 'fill') { await pg.fill(sel, String(val)); await sleep(c || 150); } else if (op === 'select') { await pg.locator(sel).first().selectOption(typeof val === 'number' ? { index: val } : String(val)); await sleep(c || 200); } else if (op === 'js') { await pg.evaluate(sel); await sleep(typeof b === 'number' ? b : 200); } else if (op === 'wait') await sleep(a); }
        if (!s.hi) { rec.steps.push({ t: s.t }); cap.steps.push({ t: s.t }); continue; }
        await pg.evaluate(() => document.querySelectorAll('textarea').forEach((e) => { if (e.value.includes(location.origin)) e.value = e.value.split(location.origin).join('https://ahmedayman4396.github.io/mishkat-teens'); }));   // اللينك في رسايل الواتساب
        const R = await ring(pg, [].concat(s.hi).map(fill)); if (process.env.ROLES) { made++; continue; }
        const y0 = Math.min(...R.boxes.map((b) => b.y)), y1 = Math.max(...R.boxes.map((b) => b.y + b.h)), MAX = s.max || 560; let top = Math.max(0, y0 - (s.up ?? 95)), bot = Math.min(R.H, Math.min(y1 + (s.down ?? 80), y0 + MAX)); if (bot - top < 230) { const g = 230 - (bot - top); top = Math.max(0, top - g / 2); bot = Math.min(R.H, bot + g / 2); }
        const png = await pg.screenshot({ fullPage: true, clip: { x: 0, y: top, width: R.W, height: bot - top }, animations: 'disabled' }), img = await sharp(png).resize({ width: 700 }).webp({ quality: 76, effort: 6 }).toBuffer({ resolveWithObject: true }), name = `${t.id}-${k}.webp`;
        fs.writeFileSync(dir + name, img.data); rec.steps.push({ t: s.t, i: name + '?' + crypto.createHash('sha1').update(img.data).digest('hex').slice(0, 6), w: img.info.width, h: img.info.height }); made++;
        if (CAP) { await pg.evaluate(() => document.querySelectorAll('.hr-ring').forEach((e) => e.remove())); fs.mkdirSync(capDir, { recursive: true }); const oy = Math.max(0, y0 - 560), eh = Math.min(R.H, y1 + 620) - oy; await pg.screenshot({ path: `${capDir}/${k}.jpg`, type: 'jpeg', quality: 92, fullPage: true, clip: { x: 0, y: oy, width: R.W, height: eh }, animations: 'disabled' }); cap.steps.push({ t: s.t, img: k + '.jpg', oy, h: eh, H: R.H, boxes: R.boxes.map((b) => ({ x: b.x, y: b.y - oy, w: b.w, h: b.h })) }); }
      }
    } catch (e) { bad.push(`${site}/${t.id}${process.env.ROLES ? ' (' + as + ')' : ''} خطوة ${k}: ${String(e.message).split('\n')[0].slice(0, 170)}`); await pg.screenshot({ path: `/tmp/help-fail-${site}-${t.id}.png` }).catch(() => {}); }
    await ctx.close(); capEnd(); out.push(rec);
  }
  if (process.env.ROLES) continue;
  const keep = new Set(out.flatMap((t) => t.steps.filter((s) => s.i).map((s) => s.i.split('?')[0]))); if (!ONLY) for (const f of fs.readdirSync(dir)) if (!keep.has(f)) fs.unlinkSync(dir + f);
  for (const o of out) { const v = prev.tasks.find((x) => x.id === o.id); if (v && v.v && !o.v) { o.v = v.v; o.vs = v.vs; } } fs.writeFileSync(file, JSON.stringify({ groups: GROUPS, tasks: out })); const size = fs.readdirSync(dir).reduce((a, f) => a + fs.statSync(dir + f).size, 0); console.log(`${site}: ${out.length} مهمة • ${keep.size} صورة • ${(size / 1048576).toFixed(1)} MB`);
}
await browser.close(); Object.values(servers).forEach((s) => s.c.kill()); console.log((process.env.ROLES ? 'خطوات اتجرّبت بكل الأدوار: ' : 'اتصوّر ') + made + (bad.length ? `\n❌ ${bad.length} مشكلة\n  ` + bad.join('\n  ') : ' ✅')); process.exit(bad.length ? 1 : 0);
