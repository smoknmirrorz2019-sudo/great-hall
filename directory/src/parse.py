import re, json
src=open('catalog-source.md',encoding='utf-8').read()
pillars={'1':('act','SmoknMirrorz A.C.T.'),'2':('radio','DIRTTT NAP RADIO'),'3':('rare','R.A.R.E. Emporium'),'4':('systems','Systems Artifacts')}
entries=[];cur=None;sec=None;facts={};raw_rows=0
for line in src.splitlines():
    m=re.match(r'^# (\d)\. ',line)
    if m: cur=pillars[m.group(1)][0]; facts[cur]=[]; continue
    m=re.match(r'^## (.+)$',line)
    if m: sec=m.group(1).strip(); continue
    if line.startswith('* ') and cur: facts[cur].append(line[2:].strip())
    if line.startswith('|') and not line.startswith('|Name') and not line.startswith('| ---'):
        raw_rows+=1
        c=[x.strip() for x in line.strip().strip('|').split('|')]
        name,typ,desc,date,sess,path=c
        short=re.search(r'`([0-9a-f]{8})`',sess).group(1)
        t=typ.lower()
        kind='code' if t.startswith('code') else t
        status={'doc':'Document','concept':'Concept','image':'Visual','code':'Code','csv':'Data'}[kind]
        years=sorted(set(re.findall(r'(20\d\d)-(\d\d)',date)))
        start=re.search(r'(20\d\d-\d\d-\d\d)',date).group(1)
        entries.append(dict(id=f"{cur}-{len(entries)+1:02d}",pillar=cur,section=sec,name=name,type=kind,type_label=typ,status=status,description=desc,date=date,date_sort=start,year=start[:4],short_id=short,has_file=not path.startswith('concept only')))
# SFW edits
for e in entries:
    e['description']=e['description'].replace('blind-spot indicators','coverage-gap indicators').replace('`','')
    if e['name']=='R.A.R.E. Adult Emporium App':
        e['description']='Age-gated, boutique-style curated-products and digital-drops app concept (adults only) with loyalty, wishlist and checkout. Listed for completeness; no imagery is shown here.'
    e['name']=e['name'].replace('_','')
    e['description']=e['description'].replace('_Spaceship Earth_','Spaceship Earth')
facts['radio']=[f for f in facts['radio'] if not f.startswith('**NAP** means')]
facts['radio'].insert(1,"**NAP** is the solution-based, practical “How To” counterpart: The Playbook channel.")
out=dict(title='Master Directory Catalog — SmoknMirrorz A.C.T. Ecosystem',catalog_date='2026-08-30',source_rows=raw_rows,
 pillars=[dict(id=v[0],num=k,name=v[1]) for k,v in pillars.items()],facts=facts,entries=entries)
json.dump(out,open('data.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
from collections import Counter
print(raw_rows,len(entries),Counter(e['pillar'] for e in entries),Counter(e['type'] for e in entries),Counter(e['year'] for e in entries))
print(sorted(set(e['date_sort'][:7] for e in entries)))
