import sys; sys.path.insert(0,'/workspace/work/atlas-occult/test')
from harness import serve, URL, launch
from playwright.sync_api import sync_playwright
srv=serve()
errs=[]
with sync_playwright() as p:
    b=launch(p)
    for name,vp,mobile in [('desktop',{'width':1280,'height':800},False),('iphone',{'width':390,'height':844},True)]:
        ctx=b.new_context(viewport=vp, is_mobile=mobile, has_touch=mobile, device_scale_factor=2 if mobile else 1, timezone_id='America/Chicago', ignore_https_errors=True)
        pg=ctx.new_page()
        pg.on('console', lambda m: errs.append(f'{name} console.{m.type}: {m.text}') if m.type in ('error','warning') else None)
        pg.on('pageerror', lambda e: errs.append(f'{name} pageerror: {e}'))
        pg.goto(URL); pg.wait_for_timeout(1500)
        pg.screenshot(path=f'/workspace/work/atlas-occult/test/{name}-title.png')
        sw=pg.evaluate('document.documentElement.scrollWidth'); print(name,'title scrollWidth',sw)
        pg.click('#btn-armchair'); pg.wait_for_timeout(500)
        pg.click('#modal [data-act=ok]'); pg.wait_for_timeout(6000)
        pg.screenshot(path=f'/workspace/work/atlas-occult/test/{name}-map.png')
        print(name,'markers',pg.locator('.site-mk').count(),'scrollW',pg.evaluate('document.documentElement.scrollWidth'))
        ctx.close()
    b.close()
print('\n'.join(errs[:30]))
