# كل صفحات الأدمن: بيفتح كل بند، ويفتح أول سطر ويحفظه، ويضيف سطر جديد، ويتأكد إن مفيش خطأ ولا حاجة خارجة برا الشاشة.
#   node tests/server.mjs help 8200   وبعدين   python3 tests/admin.py 8200 [teens|dar]
import sys,re
from playwright.sync_api import sync_playwright as P
port=sys.argv[1]; site=(sys.argv+['teens'])[2]; bad=[]; n=0
with P() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},locale='ar'); g=c.new_page(); g.add_init_script("try{for(const s of ['teens','dar'])localStorage.setItem('mk_push_no_'+s,'9e15')}catch(e){}"); g.on('pageerror',lambda e:bad.append('JS '+str(e)[:200])); g.on('dialog',lambda d:d.accept('سبب'))
    g.goto(f'http://localhost:{port}/'+('?site=dar' if site=='dar' else '')); g.fill('#code','99999999'); g.click('#login-btn'); g.wait_for_selector('#tabs [data-v=admin]',state='attached'); g.wait_for_timeout(900)
    tst=lambda:(g.locator('#toast').text_content() or '') if g.locator('#toast.show').count() else ''
    def chk(w):
        global n; n+=1; t=g.inner_text('#main'); o=g.evaluate('document.documentElement.scrollWidth-innerWidth')
        if re.search(r'undefined|NaN|\[object|~U\d',t): bad.append(w+': كلام غريب '+re.search(r'.{0,40}(undefined|NaN|\[object|~U\d).{0,20}',t)[0])
        if o>1: bad.append(f'{w}: خارج برا الشاشة {o}')
    g.click('#tabs [data-v=admin]'); g.wait_for_selector('[data-adm]'); g.wait_for_timeout(700); chk('الأدمن'); ids=g.eval_on_selector_all('[data-adm]','e=>e.map(x=>x.dataset.adm)'); print(len(ids),'بند')
    for i in ids:
        g.click(f'[data-adm="{i}"]'); g.wait_for_timeout(700); chk(i)
        if i.startswith('c:') and g.locator('.ci').count():
            g.locator('.ci').first.click(); g.wait_for_timeout(350); chk(i+' تعديل'); g.click('.cf [data-cs]'); g.wait_for_timeout(700)
            if g.locator('.cf').count(): bad.append(i+': الحفظ من غير تغيير ما نجحش: '+tst())
        if g.locator('[data-cn]').count():
            g.click('[data-cn]'); g.wait_for_timeout(300); chk(i+' إضافة')
            for x in g.locator('.cf [data-k]:visible').all():
                tag=x.evaluate('e=>e.tagName+"|"+e.type'); k=x.get_attribute('data-k')
                if tag.startswith('SELECT'): x.evaluate('e=>{e.selectedIndex=e.options.length>1&&!e.options[0].value?1:0}')
                elif 'number' in tag: x.fill('3')
                elif 'color' in tag: pass
                elif k=='code': x.fill('ZZ9')
                elif k in('d4','d5','d0','options','logo','icon'): pass
                else: x.fill('تجربة '+k)
            g.click('.cf [data-cs]'); g.wait_for_timeout(1200)
            if g.locator('.cf').count(): bad.append(i+': الإضافة ما نجحتش: '+tst())
            else: chk(i+' بعد الإضافة')
            if i=='c:stypes' and not g.locator('#cb-tc').count(): bad.append('stypes: مفيش «اكتب معاييره»')
        if i=='c:config': (None if g.locator('.cn input').first.is_visible() else g.locator('[data-qg] summary').first.click()); g.locator('.cn input').first.fill('20'); g.click('#cq-s'); g.wait_for_timeout(900); chk(i+' بعد الحفظ'); (bad.append('config ما اتحفظش') if g.locator('#cq-b:visible').count() else None)
        if i=='users': g.click('[data-a=new]'); g.wait_for_timeout(300); chk('مستخدم جديد'); g.fill('#u-name','ندى خالد'); g.click('#uform .chk label:has-text("مربي")'); g.click('#usave'); g.wait_for_timeout(1300); (None if g.locator('#u-msg').count() else bad.append('المستخدم ما اتضافش: '+tst()))
        g.click('[data-admb]'); g.wait_for_selector('[data-adm]'); g.wait_for_timeout(500)
    # بحث، وزرار الرجوع بتاع الموبايل
    g.fill('#adq','النيوزليتر'); g.wait_for_timeout(200); v=g.eval_on_selector_all('[data-adm]:not(.hidden)','e=>e.map(x=>x.dataset.adm)'); (None if 'c:tasks' in v and len(v)<8 else bad.append('البحث: '+str(v))); g.fill('#adq','')
    g.click('[data-adm="c:branches"]'); g.wait_for_timeout(600); g.go_back(); g.wait_for_timeout(1200); (None if g.locator('#adq').count() else bad.append('زرار الرجوع ما رجعش لصفحة الأدمن')); g.go_back(); g.wait_for_timeout(1200); (None if g.evaluate('VIEW===ME.views[0]') else bad.append('زرار الرجوع ما رجعش للأولى'))
    b.close(); print(n,'شاشة'); print('مشاكل:',bad or 'مفيش'); sys.exit(1 if bad else 0)
