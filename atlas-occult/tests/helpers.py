import re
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
