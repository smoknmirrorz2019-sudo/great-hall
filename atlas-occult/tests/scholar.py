from common import *
from playwright.sync_api import sync_playwright
import re
srv=serve(); errs=[]
import json, math
DATA=json.load(open('/workspace/work/atlas-occult/app/public/data/starter-mke.json'))['elements']
def byname(n):
    n=n.strip()
    for e in DATA:
        if e['tags'].get('name')==n: return e
    raise Exception('no site '+n)
def brg(a,b):
    la1,la2=math.radians(a['lat']),math.radians(b['lat']); dl=math.radians(b['lon']-a['lon'])
    y=math.sin(dl)*math.cos(la2); x=math.cos(la1)*math.sin(la2)-math.sin(la1)*math.cos(la2)*math.cos(dl)
    return (math.degrees(math.atan2(y,x))+360)%360
def dist(a,b):
    dla=math.radians(b['lat']-a['lat']); dlo=math.radians(b['lon']-a['lon'])
    s=math.sin(dla/2)**2+math.cos(math.radians(a['lat']))*math.cos(math.radians(b['lat']))*math.sin(dlo/2)**2
    return 2*6371000*math.asin(math.sqrt(s))
PTS=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW']
def cpoint(b): return PTS[round(b/22.5)%16]
def fdist(m): return f'{round(m)} m' if m<1000 else f'{m/1000:.1f} km'
def kindof(e):
    t=e['tags']
    if t.get('man_made') in('pier','lighthouse'): return 'Shoreline'
    if t.get('bridge'): return 'Bridge'
    if t.get('amenity')=='fountain': return 'Fountain'
    if t.get('historic')=='monument': return 'Monument'
    if t.get('historic'): return 'Historic marker'
    if t.get('tourism')=='artwork': return 'Public artwork'
    if t.get('tourism')=='viewpoint': return 'Viewpoint'
    if t.get('leisure') in ('park','garden'): return 'Park'
    return 'Landmark'
def aim_dial(pg, deg):
    bb=pg.locator('.bt-dial').bounding_box(); cx=bb['x']+bb['width']/2; cy=bb['y']+bb['height']/2
    r=bb['width']*0.4; x=cx+r*math.sin(math.radians(deg)); y=cy-r*math.cos(math.radians(deg))
    pg.mouse.move(x,y); pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(150)
ANS={'bearings':[2,1],'pacing':[1,1],'terrain':[1,2]}
mobile = len(sys.argv)>1 and sys.argv[1]=='m'
with sync_playwright() as p:
    b=launch(p); ctx,pg=newpage(b,'scholar',mobile,errs)
    start_armchair(pg)
    for lid in ['bearings','pacing','terrain']:
        open_quest(pg,'Almanac')
        pg.click(f'#sheet-body [data-act=lesson][data-arg={lid}]'); pg.wait_for_timeout(400)
        click_text(pg,'Take the questions')
        for c in ANS[lid]:
            pg.locator('#sheet-body .choices button').nth(c).click(); pg.wait_for_timeout(400)
        # practice
        if pg.locator('.bt-mark').count():
            pg.click('[data-n="5"]'); pg.click('.bt-mark')
        else:
            pg.locator('#sheet-body .choices button').first.click()
        pg.wait_for_timeout(400)
        print(lid, pg.locator('#sheet-body .reward').first.inner_text())
    open_quest(pg,'Almanac'); shot(pg,'sc-school')
    click_text(pg,'Sit the field exam'); pg.wait_for_timeout(1000); shot(pg,'sc-exam')
    for k in range(3):
        rows=pg.locator('#sheet-body .obj')
        # pick first unvisited waypoint
        btn=pg.locator('#sheet-body .obj [data-act=site]').first
        btn.click(); pg.wait_for_timeout(500)
        if pg.locator('#sheet-body .bt-mark').count()==0:
            travel_from_site_sheet(pg)
            click_text(pg, re.compile('Field exam: work'))
        title=pg.locator('#sheet-title').inner_text().replace('Waypoint: ','')
        prompt=pg.locator('.bt p').first.inner_text()
        tgt=re.search(r'bearing to (.+?)\.$',prompt).group(1)
        here=byname(title); there=byname(tgt)
        aim_dial(pg, brg(here,there))
        pg.click('.bt-mark'); pg.wait_for_timeout(300)
        qtext=pg.locator('#sheet-body .wq .lead').inner_text()
        opts=[x.inner_text() for x in pg.locator('#sheet-body .wq .choices button').all()]
        ans=None
        m=re.search(r'which direction is (.+)\?',qtext)
        if m: ans=cpoint(brg(here,byname(m.group(1))))
        m=re.search(r'how far is (.+) from here',qtext)
        if m: ans=fdist(dist(here,byname(m.group(1))))
        if 'What kind' in qtext: ans=kindof(here)
        print('Q:',qtext,'->',ans,'opts',opts)
        idx=opts.index(ans) if ans in opts else 0
        pg.locator('#sheet-body .wq .choices button').nth(idx).click(); pg.wait_for_timeout(500)
        print('waypoint',k+1, 'done')
    shot(pg,'sc-exam-done')
    click_text(pg,'Hand in the exam'); pg.wait_for_timeout(1500)
    print('exam score', pg.locator('.score-big').inner_text())
    print(pg.locator('#sheet-body').inner_text()[:400].replace('\n',' | '))
    shot(pg,'sc-results')
    click_text(pg,re.compile('Replay route')); pg.wait_for_timeout(5000); shot(pg,'sc-replay')
    st=pg.evaluate("JSON.parse(localStorage.getItem('atlas-occult-save-v1'))")
    print('exams',{k:{'passed':v['passed'],'score':v['score']} for k,v in st['q']['almanac']['exams'].items()},'lock',st['q']['almanac']['lockUntil']>0,'items',st['items'])
    # compass fallback
    pg.click('#compass-widget'); pg.wait_for_timeout(400); shot(pg,'sc-compass')
    print(pg.locator('#sheet-body').inner_text()[:300].replace('\n',' | '))
    click_text(pg,re.compile('Follow the map')); pg.wait_for_timeout(300)
    print('heading src:', pg.locator('#sheet-body').inner_text().split('Heading source:')[1][:40])
    # layers occult
    pg.click('#sheet-close'); pg.click('#btn-layers'); pg.wait_for_timeout(300)
    pg.click('[data-act=base][data-arg=occult]'); pg.wait_for_timeout(300); pg.click('#sheet-close'); pg.wait_for_timeout(1500); shot(pg,'sc-occult')
    print('scrollW', pg.evaluate('document.documentElement.scrollWidth'))
    b.close()
print('ERRORS:', errs)
