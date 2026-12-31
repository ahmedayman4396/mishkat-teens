# بيضغط كل زرار ظاهر في كل تاب لكل دور، ويطلّع أي خطأ أو شاشة وقفت أو كلام غريب.
#   node tests/server.mjs help 8200   وبعدين   python3 tests/clicks.py 8200 coach coord admin …   (محتاج playwright + chromium)
#   لدار: node tests/server.mjs help-dar 8202   وبعدين   SITE=dar python3 tests/clicks.py 8202 coach coordONL …
from playwright.sync_api import sync_playwright
import re,json,sys,time,os
R={'admin':'99999999','gm':'90000001','bm':'90000002','quality':'90000003','academic':'90000004','content':'90000005','coord':'60606060','quranHead':'90000006','quranCoord':'90000007','behavior':'90000008','desk':'90000009','hr':'90000010','coach':'70010001','coordTG':'61616161','coordONL':'62626262','coachONL':'70010003','deskTG':'90000019'}; Q='?site=dar' if os.environ.get('SITE')=='dar' else ''
port=sys.argv[1]; roles=sys.argv[2:]; res=[]; n=0
BADTXT=r'undefined|NaN|\[object|Cannot read|is not|~U\d'+('' if 'admin' in roles else r'|\bOCT\b|\bTG\b|\bONL\b|\bdar\b|\bteens\b')   # أكواد الفروع ما تظهرش لحد غير الأدمن
with sync_playwright() as p:
    b=p.chromium.launch(args=['--disable-background-networking','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'],**({'executable_path':os.environ['CHROME']} if os.environ.get('CHROME') else {}))
    for role in roles:
        errs=[]; dl=[]
        c=b.new_context(viewport={'width':390,'height':844},accept_downloads=True); g=c.new_page(); g.set_default_timeout(4000); g.on('pageerror',lambda e:errs.append(str(e)[:200])); g.on('dialog',lambda d:(dl.append(d.message[:80]),d.dismiss()))
        g.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(body='',content_type='text/css')); g.route('https://accounts.google.com/**',lambda r:r.abort()); g.route('https://wa.me/**',lambda r:r.abort())
        def login():
            g.goto(f'http://localhost:{port}/{Q}'); g.wait_for_timeout(250)
            if g.locator('#code').is_visible(): g.fill('#code',R[role]); g.click('#login-btn')
            g.wait_for_timeout(700)
        login(); tabs=g.eval_on_selector_all('#tabs button[data-v]','e=>e.map(x=>x.dataset.v)')
        for v in (tabs or ['_']):
            def open_tab():
                if len(tabs)>1:
                    if not g.locator(f'#tabs [data-v={v}]').is_visible(): g.click('#tabs [data-more]'); g.wait_for_timeout(120)
                    g.click(f'#tabs [data-v={v}]'); g.wait_for_timeout(450)
            open_tab(); k=g.locator('#main button:visible, #main [data-n]:visible, #main .cls:visible').count(); seen=set()
            for i in range(min(k,45)):
                L=g.locator('#main button:visible, #main [data-n]:visible, #main .cls:visible')
                if i>=L.count(): break
                e=L.nth(i); lab=re.sub(r'\s+',' ',(e.inner_text() or '').strip())[:44]; key=re.sub(r'[\d]+','#',lab)
                if key in seen: continue
                seen.add(key); errs.clear(); dl.clear(); t=time.time()
                try: e.click(timeout=2500)
                except Exception as x: res.append([role,v,lab,'مش بيتضغط',str(x)[:80].replace('\n',' ')]); open_tab(); continue
                g.wait_for_timeout(420); n+=1
                for _ in range(8):
                    if g.locator('#main .loading:visible').count()==0: break
                    g.wait_for_timeout(300)
                stuck=g.locator('#main .loading:visible').count()>0; toast=''
                try: toast=g.evaluate("(()=>{const t=document.querySelector('#toast,.toast');return t&&t.className.match(/show|on/)?t.textContent:''})()")
                except Exception: pass
                body=g.inner_text('#main') if g.locator('#main').count() else ''
                if errs or stuck or re.search(BADTXT,body) or re.search(r'undefined|Cannot|is not',toast or ''): res.append([role,v,lab,'خطأ' if errs else 'واقف' if stuck else 'نص غريب',(errs or [toast or (re.search(r'.{0,30}(?:'+BADTXT+r').{0,30}',body) or [''])[0]])[0][:160]])
                ov=g.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
                if ov>1: res.append([role,v,lab,'زيادة عرض',ov])
                login() if g.locator('#code').is_visible() else None; open_tab()
        c.close(); print(role,'ضغطات',n,'مشاكل',len(res),flush=True)
print(json.dumps(res,ensure_ascii=False,indent=0)[:6000])
