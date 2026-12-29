from common import *
from helpers import *
from playwright.sync_api import sync_playwright
srv=serve(); errs=[]
mobile = len(sys.argv)>1 and sys.argv[1]=='m'
def go_first_site(pg):
    pg.locator('#sheet-body .obj [data-act=site]').first.click(); pg.wait_for_timeout(400)
    return travel_from_site_sheet(pg)
with sync_playwright() as p:
    b=launch(p); ctx,pg=newpage(b,'others',mobile,errs,fixed='2026-12-28T10:00:00-06:00')
    start_armchair(pg)
    # Meridian
    open_quest(pg,'Meridian Oath'); print('travel', go_first_site(pg))
    click_text(pg, re.compile('Meridian Oath: bearing test')); click_text(pg,'Begin')
    for _ in range(2): pg.click('[data-act=inc]'); pg.wait_for_timeout(120)
    click_text(pg,'It reads true')
    title=pg.locator('#sheet-title').inner_text()
    prompt=pg.locator('.bt p').first.inner_text(); tgt=re.search(r'Take the bearing from here to (.+?)(,| away|\.)',prompt).group(1)
    st=pg.evaluate("JSON.parse(localStorage.getItem('atlas-occult-save-v1'))")
    here=pg.evaluate("JSON.parse(localStorage.getItem('atlas-occult-save-v1')).pos")
    aim_dial(pg, brg({'lat':here['lat'],'lon':here['lon']}, byname(tgt)))
    pg.click('.bt-mark'); pg.wait_for_timeout(400)
    click_text(pg, re.compile('Just admiring'))
    print('meridian:', pg.locator('#sheet-body').inner_text()[:160].replace('\n',' | ')); shot(pg,'mo-test')
    # Stones
    open_quest(pg,'Singing Stones'); print('travel', go_first_site(pg))
    click_text(pg, re.compile('Singing Stones: strike')); click_text(pg, re.compile('Strike the stone'))
    for n in ['D','F','G','A','C']:
        if pg.locator(f'#sheet-body button:has-text("It sings {n}")').count()==0: break
        pg.locator(f'#sheet-body button:has-text("It sings {n}")').click(); pg.wait_for_timeout(300)
        if pg.locator('#sheet-title:has-text("Singing Stones")').count(): print('stone collected with',n); break
    shot(pg,'ss-quest')
    # Alchemy: gather here
    pg.click('#sheet-close'); pg.wait_for_timeout(300)
    if pg.locator('#here-card:not([hidden])').count():
        pg.click('#here-open'); pg.wait_for_timeout(300)
        click_text(pg, re.compile('^Gather')); pg.wait_for_timeout(300)
    open_quest(pg,"Alchemist"); print('alchemy:', pg.locator('#sheet-body').inner_text()[:400].replace('\n',' | ')); shot(pg,'al-quest')
    # Pilgrim
    open_quest(pg,'Pilgrim Road'); print('travel', go_first_site(pg))
    click_text(pg, re.compile('Pilgrim Road: shrine'))
    bb=pg.locator('.still-ring').bounding_box(); pg.mouse.move(bb['x']+90,bb['y']+90); pg.mouse.down(); pg.wait_for_timeout(8600); pg.mouse.up(); pg.wait_for_timeout(400)
    click_text(pg, re.compile('A minute of attention'))
    pg.locator('#sheet-body .choices button').first.click(); pg.wait_for_timeout(400)
    print('pilgrim:', pg.locator('#sheet-body').inner_text()[:200].replace('\n',' | ')); shot(pg,'pg-shrine')
    # Orrery panel + layers
    open_quest(pg,'Orrery'); click_text(pg, re.compile('Ilse Varga')); click_text(pg, re.compile('Corwin Ash'))
    print('orrery:', pg.locator('#sheet-body').inner_text()[:500].replace('\n',' | ')); shot(pg,'or-quest')
    pg.click('#sheet-close'); pg.click('#btn-sextant'); pg.wait_for_timeout(300); click_text(pg,'Raise the sextant'); pg.wait_for_timeout(800); shot(pg,'sx'); pg.click('#modal [data-act=mark]'); pg.wait_for_timeout(2000)
    pg.click('#btn-quests'); pg.wait_for_timeout(300); shot(pg,'quests')
    print(pg.locator('#sheet-body').inner_text().replace('\n',' | '))
    print('scrollW', pg.evaluate('document.documentElement.scrollWidth'))
    b.close()
print('ERRORS:', errs)
