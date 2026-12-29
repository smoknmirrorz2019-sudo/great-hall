import json,re,shutil,os
d=json.load(open('data.json',encoding='utf-8'))
pub=dict(title=d['title'],catalog_date=d['catalog_date'],pillars=d['pillars'],facts=d['facts'],
 entries=[{k:e[k] for k in ['id','pillar','section','name','type','type_label','status','description','date','date_sort','year','short_id','has_file']} for e in d['entries']])
s=json.dumps(pub,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
html=open('template.html',encoding='utf-8').read().replace('__DATA__',s)
open('site/index.html','w',encoding='utf-8').write(html)
json.dump(pub,open('site/data.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
txt=open('site/index.html').read()+open('site/data.json').read()
for bad in ['memory/sessions','Niggahs','blind-spot','Blindspot','blindspot','ai_outputs',' src="/',' href="/','googleapis','cdn']:
    assert bad not in txt, bad
assert not re.search(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}',txt),'uuid'
print('ok',len(pub['entries']))
