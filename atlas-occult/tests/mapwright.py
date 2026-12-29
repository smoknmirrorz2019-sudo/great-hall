from common import *
from playwright.sync_api import sync_playwright
import json, re
srv=serve(); errs=[]
SH={'E1':'G','E2':'C','E3':'C','E4':'G','E5':'C','E6':'G','E7':'N','B1':'G','B2':'C','B3':'G','B4':'C','B5':'G','B6':'N','B7':'C'}
CONF={'E1':'E5','E2':'E4','E3':'E6','B1':'B4','B3':'B7','B5':'B2'}
TOP={'E':['E1','E2','E5'],'B':['B3','B4','B5']}
mobile = len(sys.argv)>1 and sys.argv[1]=='m'
with sync_playwright() as p:
    b=launch(p); ctx,pg=newpage(b,'mapwright',mobile,errs)
    start_armchair(pg)
    open_quest(pg,"Cartographers"); shot(pg,'mw-quest')
    pg.locator('#sheet-body .obj').first.locator('[data-act=site]').click(); pg.wait_for_timeout(400)
    print('travel ok', travel_from_site_sheet(pg))
    click_text(pg, re.compile('Enter the dispute'))
    shot(pg,'mw-node0')
    click_text(pg, 'Hear the Meridian Guild'); shot(pg,'mw-1G')
    click_text(pg, re.compile('Take up the'))
    click_text(pg, re.compile('Gather'))
    for i in range(7):
        btn=pg.locator('#sheet-body [data-act=ex]').first
        eid=btn.get_attribute('data-arg'); btn.click(); pg.wait_for_timeout(500)
        if pg.locator('.sx-canvas').count():
            pg.click('#modal [data-act=mark]'); pg.wait_for_timeout(2200)
        elif pg.locator('.pm-slide').count():
            off=pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.pm-now')).getPropertyValue('--off'))")
            pg.evaluate(f"(()=>{{const s=document.querySelector('.pm-slide');s.value={off};s.dispatchEvent(new Event('input'))}})()")
            pg.click('#modal [data-act=ok]'); pg.wait_for_timeout(500)
        elif pg.locator('.btn.hold').count():
            bb=pg.locator('.btn.hold').bounding_box(); pg.mouse.move(bb['x']+20,bb['y']+20); pg.mouse.down(); pg.wait_for_timeout(2100); pg.mouse.up(); pg.wait_for_timeout(400)
        else:
            pg.click('#modal [data-act=ok]'); pg.wait_for_timeout(400)
        print('examined',eid)
    shot(pg,'mw-evidence')
    click_text(pg,'Weigh the evidence')
    ids=[e.get_attribute('data-conf') for e in pg.locator('[data-conf]').all()]
    pre=ids[0][0]
    for eid in ids:
        pg.locator(f'[data-act=place][data-arg="{eid}:{SH[eid]}"]').click(); pg.wait_for_timeout(250)
    for a,c in CONF.items():
        if a[0]==pre: pg.select_option(f'[data-conf="{a}"]', c)
    for i,eid in enumerate(TOP[pre]): pg.select_option(f'[data-rank="{i}"]', eid)
    shot(pg,'mw-scale')
    click_text(pg,'Present your reasoning'); pg.wait_for_timeout(500)
    print('score', pg.locator('.score-big').inner_text()); shot(pg,'mw-verdict')
    print(pg.locator('#sheet-body').inner_text()[:600])
    st=pg.evaluate("JSON.parse(localStorage.getItem('atlas-occult-save-v1'))")
    print('rep',st['rep'],'schism done',st['q']['schism']['done'],'layers',list(st['layersUnlocked']))
    # reload persistence
    pg.reload(); pg.wait_for_timeout(1000); print('continue visible', pg.locator('#btn-continue').is_visible())
    pg.click('#btn-continue'); pg.wait_for_timeout(3000)
    open_quest(pg,"Cartographers"); print('after reload:', pg.locator('#sheet-body .obj').first.inner_text().replace('\n',' | '))
    print('scrollW', pg.evaluate('document.documentElement.scrollWidth'))
    b.close()
print('ERRORS:', errs)
