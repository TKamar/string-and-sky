"""Renders every sound example without speakers and checks level and length. Needs: npx astro dev --port 4400"""
import sys,re,glob,json,asyncio,base64,numpy as np
sys.path.insert(0,'scripts');sys.argv=['x','x']
src=open('scripts/podcast.py',encoding='utf8').read();JS=re.search(r'JS="""(.+?)"""',src,re.S)[1]
from playwright.async_api import async_playwright
S={}
for f in glob.glob('src/content/episodes/*.txt'):
    for m in re.finditer(r'\[\[(.+?) \|',open(f,encoding='utf8').read()): S.setdefault(m[1],f)
def walk(x,f):
    if isinstance(x,dict):
        for k,v in x.items():
            if k in('s','sound') and isinstance(v,str) and re.match(r'[a-z]+ [\d]',v): S.setdefault(v,f)
            else: walk(v,f)
    elif isinstance(x,list): [walk(v,f) for v in x]
for f in glob.glob('src/data/*.json'): walk(json.load(open(f)),f)
for f in ['src/data/challenges.js']: [S.setdefault(m[2],f) for m in re.finditer(r'''\bs: ?(['"])(.+?)\1''',open(f,encoding='utf8').read())]
async def main():
    bad=0;base='/'+json.load(open('src/data/brand.json'))['repo']
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=await b.new_page();await pg.add_init_script('window.WebSocket=class{addEventListener(){}close(){}send(){}}');await pg.goto(f'http://localhost:4400{base}/404/')
        for n,(s,f) in enumerate(S.items()):
            try: d,a=await pg.evaluate(JS,[base,s,1000+n])
            except Exception as e: print('FAIL',f,s,str(e)[:120]);bad+=1;continue
            x=np.abs(np.frombuffer(base64.b64decode(a),dtype=np.int16)/32768);last=np.where(x>.01)[0];last=last[-1]/44100 if len(last) else 0
            if not(.05<x.max()<.999 and last>d*.45): print('<<<',f.split('/')[-1],s,'peak',round(x.max(),2),'last',round(last,1),'of',round(d,1));bad+=1
        await b.close()
    print(len(S),'sounds,',bad,'problems');sys.exit(bool(bad))
asyncio.run(main())
