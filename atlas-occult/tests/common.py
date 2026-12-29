import sys, time; sys.path.insert(0,'/workspace/work/atlas-occult/test')
from harness import serve, URL, launch
OUT='/workspace/work/atlas-occult/test/'
def newpage(b, name, mobile, errs, fixed=None):
    vp={'width':390,'height':844} if mobile else {'width':1280,'height':800}
    ctx=b.new_context(viewport=vp,is_mobile=mobile,has_touch=mobile,device_scale_factor=2 if mobile else 1,timezone_id='America/Chicago',ignore_https_errors=True)
    pg=ctx.new_page()
    if fixed: pg.clock.set_fixed_time(fixed)
    pg.on('console', lambda m: errs.append(f'{name} console.{m.type}: {m.text}') if m.type=='error' else None)
    pg.on('pageerror', lambda e: errs.append(f'{name} pageerror: {e}'))
    return ctx,pg
def start_armchair(pg):
    pg.goto(URL); pg.wait_for_timeout(800)
    pg.click('#btn-armchair'); pg.wait_for_timeout(300)
    if pg.locator('#modal:not([hidden]) [data-act=ok]').count(): pg.click('#modal [data-act=ok]')
    pg.wait_for_timeout(3000)
def sheet(pg): return pg.locator('#sheet-body')
def click_text(pg, text, scope='#sheet-body', exact=False):
    loc=pg.locator(scope).get_by_role('button', name=text, exact=exact).first
    loc.scroll_into_view_if_needed(); loc.click(); pg.wait_for_timeout(350)
def open_quest(pg, title):
    if pg.locator('#sheet.open').count(): pg.click('#sheet-close'); pg.wait_for_timeout(300)
    pg.click('#btn-quests'); pg.wait_for_timeout(400)
    pg.locator('.qrow', has_text=title).click(); pg.wait_for_timeout(500)
def travel_from_site_sheet(pg):
    # site sheet open: press Travel here if present, wait until site sheet reopens with "Here you can"
    if pg.locator('#sheet-body [data-act=travel]').count():
        pg.click('#sheet-body [data-act=travel]')
        for _ in range(60):
            pg.wait_for_timeout(500)
            if pg.locator('#sheet.open #sheet-body:has-text("Here you can")').count() or pg.locator('#sheet.open #sheet-body:has-text("Nothing else stirs")').count(): return True
        return False
    return True
def shot(pg,name): pg.screenshot(path=OUT+name+'.png')
