from common import *
from playwright.sync_api import sync_playwright
import re
srv=serve(); errs=[]
mobile = len(sys.argv)>1 and sys.argv[1]=='m'
with sync_playwright() as p:
    b=launch(p)
    # 1) daytime: practice stall
    ctx,pg=newpage(b,'appraiser-day',mobile,errs,fixed='2026-12-28T13:00:00-06:00')
    start_armchair(pg); open_quest(pg,'Midnight Gem'); shot(pg,'ap-day')
    print('DAY:', pg.locator('#sheet-body').inner_text()[:260].replace('\n',' | '))
    click_text(pg, re.compile('Practice stall'))
    for t in ['Loupe','Light test','Weight']: click_text(pg,t)
    print(pg.locator('.readings').inner_text())
    click_text(pg, re.compile('^Glass imitation')); click_text(pg, re.compile('^Accuse'))
    print('practice result:', pg.locator('#sheet-body p').first.inner_text())
    ctx.close()
    # 2) night: real market
    ctx,pg=newpage(b,'appraiser-night',mobile,errs,fixed='2026-12-28T21:00:00-06:00')
    start_armchair(pg); open_quest(pg,'Midnight Gem')
    print('NIGHT:', pg.locator('#sheet-body').inner_text()[:200].replace('\n',' | '))
    pg.locator('#sheet-body .obj [data-act=site]').first.click(); pg.wait_for_timeout(400)
    print('travel', travel_from_site_sheet(pg))
    click_text(pg, re.compile('Enter the Midnight Gem Market')); shot(pg,'ap-prov')
    print(pg.locator('#sheet-body').inner_text()[:500].replace('\n',' | '))
    click_text(pg,'Link 3 is forged')   # lakeside ch1: forged index 2
    print('prov:', pg.locator('#sheet-body p').first.inner_text())
    click_text(pg,'Next stone'); shot(pg,'ap-stone')
    for t in ['Loupe','Light test','Resonance test']: click_text(pg,t)
    rd=pg.locator('.readings').inner_text(); print(rd)
    if 'bubbles' in rd: v='^Glass'
    elif 'curved growth' in rd: v='^Lab synthetic'
    elif 'glue plane' in rd: v='^Doublet'
    elif 'pooled' in rd: v='^Dyed'
    else: v='^Genuine'
    click_text(pg, re.compile(v))
    if v=='^Genuine':
        click_text(pg,'Haggle to buy')
        pg.evaluate("(()=>{const s=document.querySelector('.of');s.value=s.max*0.9|0;s.dispatchEvent(new Event('input'))})()")
        for _ in range(3):
            click_text(pg,'Offer', exact=True)
            if pg.locator('#sheet-title:has-text("truth")').count(): break
    else:
        click_text(pg, re.compile('^Accuse'))
    shot(pg,'ap-truth')
    print('truth:', pg.locator('#sheet-body').inner_text()[:300].replace('\n',' | '))
    st=pg.evaluate("JSON.parse(localStorage.getItem('atlas-occult-save-v1'))")
    print('market', {k:st['q']['market'][k] for k in ['stones','arcs','practice']}, 'rep', st['rep'], 'marks', st['items'].get('marks'))
    # export/import round trip
    pg.click('#sheet-close'); pg.click('#btn-atlas'); pg.wait_for_timeout(300)
    click_text(pg,'Export save code'); code=pg.locator('textarea.code').input_value(); print('code len',len(code))
    pg.click('#modal [data-act=x]')
    shot(pg,'ap-atlas')
    ctx.close()
    ctx,pg=newpage(b,'import',mobile,errs)
    pg.goto(URL); pg.wait_for_timeout(500); pg.click('#btn-import'); pg.fill('textarea.code',code); pg.click('#modal [data-act=ok]'); pg.wait_for_timeout(1500)
    st=pg.evaluate("JSON.parse(localStorage.getItem('atlas-occult-save-v1'))")
    print('imported stones', st['q']['market']['stones'], 'continue', pg.locator('#btn-continue').is_visible())
    b.close()
print('ERRORS:', errs)
