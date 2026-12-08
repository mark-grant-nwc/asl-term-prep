import json,re,os,sys
SRC='/mnt/project-files/asl-study-tool/sign-index-src'
def slug(n): return re.sub(r'[^a-z0-9]+','-',n.lower()).strip('-')
def keys(n):
    n=re.sub(r'\((?:v|n)\.\)','',n)
    base=re.sub(r'\s*\([^)]*\)','',n).strip()
    out=[]
    for part in base.split('/'):
        p=re.sub(r'\s+',' ',part).strip().lower()
        if p: out.append(p)
    return out
E=[]
VID=json.load(open(os.path.join(SRC,'aslcore-vimeo.json')))
for f in sorted(os.listdir(SRC)):
    m=re.match(r'aslcore-(\w+)\.txt$',f)
    if not m: continue
    subj=m.group(1)
    for line in open(os.path.join(SRC,f)):
        n=line.strip()
        if not n: continue
        url=f'https://aslcore.org/{subj}/entries/?id={slug(n)}'
        for k in keys(n): E.append([k,'c',subj,url,n]+([VID[url]] if url in VID else []))
import csv
YT={}
for row in csv.DictReader(open('/tmp/signidx/asllex/data-analysis/scripts/notebooks/signdata_with_urls.csv',encoding='utf-8',errors='replace')):
    m=re.search(r'youtube\.com/embed/([\w-]{11})',row.get('YouTube Video') or '')
    if m: YT[row['EntryID']]=m.group(1)
lex=json.load(open('/tmp/signidx/sign_props.json'))
seen=set()
for x in lex:
    eid=x.get('EntryID') or ''
    v=x.get('VimeoVideo') or ''
    m=re.search(r'player\.vimeo\.com/video/(\d+)',str(v))
    if not eid or not m: continue
    k=re.sub(r'_\d+$','',eid).replace('_',' ').strip().lower()
    if (k,m.group(1)) in seen: continue
    seen.add((k,m.group(1)))
    y=YT.get(eid)
    E.append([k,'l',x.get('LexicalClass') or '',f'https://www.youtube.com/watch?v={y}' if y else f'https://vimeo.com/{m.group(1)}',eid,('y:'+y) if y else ('v:'+m.group(1))])
out={'v':1,'built':'2026-12-08','sources':{'c':{'name':'ASLCore','about':'Academic ASL signs from Deaf scientists and scholars (aslcore.org). Links only.'},'l':{'name':'ASL-LEX 2.0','about':'Everyday ASL signs from the ASL-LEX database (Tufts/SDSU, CC BY-NC 4.0). Links only.'}},'e':E}
json.dump(out,open(sys.argv[1],'w'),separators=(',',':'))
from collections import Counter
print(len(E),Counter(e[1] for e in E),os.path.getsize(sys.argv[1]))
