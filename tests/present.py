# بيمشي على كل شرايح العروض وكل خطوات اللايف، ويطلّع أي خطأ أو شريحة كلامها أكبر من الشاشة:
#   node tests/server.mjs help 8200   وبعدين   python3 tests/present.py 8200 board,coach [1280x720] [teens|dar|both] [full|short] [/tmp/صور] [show|train]
import sys
from playwright.sync_api import sync_playwright as P
a=sys.argv+['']*9; port=a[1]; who=a[2].split(','); W,H=map(int,(a[3] or '1280x720').split('x')); site=a[4] or 'both'; ln=a[5] or 'full'; out=a[6] or '/tmp/present'; md=a[7] or 'show'
with P() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':W,'height':H},device_scale_factor=1,locale='ar',has_touch=W<700,is_mobile=W<700); g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type in('warning','error') and 'fonts' not in m.text else None)
    for w in who:
        if w=='pick': g.goto('http://localhost:'+port+'/present.html?m='+md); g.wait_for_timeout(500); g.screenshot(path=f'{out}_pick.png',full_page=W<700); continue
        g.goto('http://localhost:'+port+f'/present.html?m={md}&who={w}&s={site}&len={ln}'); g.wait_for_function('S.list.length'); n=g.evaluate('S.list.length')
        for i in range(n):
            g.evaluate(f'S.i={i};show()'); k=g.evaluate('S.list[S.i].k'); g.wait_for_timeout(350)
            if k=='live':
                try: g.wait_for_function('SIM.ok',timeout=25000)
                except Exception: errs.append(f'{w}/{i} live timeout')
                g.wait_for_timeout(700); m=g.evaluate('S.list[S.i].steps.length')
                g.screenshot(path=f'{out}_{w}_{i:02d}.png')
                for j in range(1,m):
                    g.evaluate('next()'); 
                    try: g.wait_for_function('SIM.ok',timeout=15000)
                    except Exception: errs.append(f'{w}/{i}/{j} step timeout')
                    g.wait_for_timeout(600); g.screenshot(path=f'{out}_{w}_{i:02d}_{j}.png')
            else: g.screenshot(path=f'{out}_{w}_{i:02d}.png')
            o=g.evaluate("(()=>{const s=document.querySelector('.sl');const q=[...document.querySelectorAll('.sl *')].filter(e=>e.getBoundingClientRect().right>innerWidth+2||e.getBoundingClientRect().left<-2).length;return [s.scrollHeight-s.clientHeight,document.querySelector('.live')?0:q]})()")
            if (W>700 and o[0]>2) or (o[1] and W>700): print(w,i,k,'overflow',o)
        print(w,n)
    print('أخطاء:',errs[:20] or 'مفيش'); b.close(); sys.exit(1 if errs else 0)
