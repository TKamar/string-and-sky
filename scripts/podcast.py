"""Mixes narration (scripts/voice.py) and sound examples into one mp3 per episode, with cue times.
Needs: npx astro dev --port 4400 running, ffmpeg, Python Playwright and Chrome.
  python3 scripts/podcast.py OUT [episode ...]"""
import sys,os,glob,json,asyncio,base64,subprocess,re,numpy as np,soundfile as sf
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import voice
from playwright.async_api import async_playwright
SR=44100;ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));B=json.load(open(ROOT+'/src/data/brand.json',encoding='utf8'))
JS="""async([base,spec,n])=>{window.AudioContext=function(){const c=new OfflineAudioContext(1,44100*40,44100);window.__c=c;Object.defineProperty(c,'state',{value:'running'});return c};
const S=await import(`${base}/src/lib/sound.js?n=${n}`),I=await import(`${base}/src/lib/instruments.js`);const c=S.audio();await Promise.all([I.load(c,'p'),I.load(c,'g')]);const d=S.play(spec);const b=await c.startRendering(),x=b.getChannelData(0),m=Math.min(x.length,Math.round((d+1.6)*44100)),o=new Int16Array(m);for(let i=0;i<m;i++)o[i]=Math.max(-1,Math.min(1,x[i]))*32767;const u=new Uint8Array(o.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return [d,btoa(s)]}"""
OPEN='g 50 57 62 66+69 /.32'; TURN='g 57 62 /.3'
def level(x,db):
    a=np.abs(x);v=x[a>a.max()*.05] if a.max() else x;r=np.sqrt((v**2).mean()) if len(v) else 1
    y=x*min(10**(db/20)/max(r,1e-6),.89/max(a.max(),1e-6));return y
def trim(x):
    i=np.where(np.abs(x)>.006)[0];return x[max(0,i[0]-900):i[-1]+2600] if len(i) else x
async def main():
    out,*only=sys.argv[1:];meta_p=ROOT+'/src/data/audio.json';meta=json.load(open(meta_p)) if os.path.exists(meta_p) else {};os.makedirs(ROOT+'/public/podcast',exist_ok=True);cache={};n=0
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=await b.new_page();await pg.add_init_script('window.WebSocket=class{addEventListener(){}close(){}send(){}}');base='/'+B['repo'];await pg.goto(f'http://localhost:4400{base}/404/')
        async def snd(spec):
            nonlocal n
            if spec not in cache: n+=1;d,s=await pg.evaluate(JS,[base,spec,n]);cache[spec]=(d,np.frombuffer(base64.b64decode(s),dtype=np.int16).astype(np.float32)/32768)
            return cache[spec]
        for f in sorted(glob.glob(ROOT+'/src/content/episodes/*.txt')):
            ep=os.path.basename(f)[:-4]
            if only and ep not in only: continue
            L=list(voice.lines(f,B['name']))
            if not all(k!='t' or os.path.exists(f'{out}/{ep}/{i:03d}.wav') for i,(k,_) in enumerate(L)): print('no voice yet',ep);continue
            mix=np.zeros(SR*60*12,np.float32);t=.3;cues=[]
            def put(x,at): i=int(at*SR);mix[i:i+len(x)]+=x
            d,x=await snd(OPEN);put(level(x,-25),t);t+=1.9
            for i,(k,v) in enumerate(L):
                if k=='h':
                    if i: d,x=await snd(TURN);t+=.35;put(level(x,-29),t);t+=1.15
                    continue
                cues.append(round(t,2))
                if k=='s':
                    d,x=await snd(re.match(r'\[\[(.+?) \|',v)[1]);put(level(x,-19),t+.1);t+=d+.55
                else:
                    x,_=sf.read(f'{out}/{ep}/{i:03d}.wav',dtype='float32');x=trim(x);put(level(x,-20),t);t+=len(x)/SR
                    nx=L[i+1][0] if i+1<len(L) else 'x';t+=.3 if nx=='s' else .62 if v.endswith('?') else .46
            d,x=await snd(OPEN);put(level(x,-25),t+.3);t+=4.2
            sf.write('/tmp/ep.wav',mix[:int(t*SR)],SR)
            subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/ep.wav','-af','highpass=f=60,loudnorm=I=-17:TP=-1.5:LRA=11','-ar','44100','-ac','1','-b:a','80k','-metadata',f'title={open(f,encoding="utf8").readline()[2:].strip()}','-metadata',f'artist={B["name"]}','-metadata',f'album={B["name"]}',f'{ROOT}/public/podcast/{ep}.mp3'],check=True)
            meta[ep]={'d':round(t,1),'c':cues};print(ep,round(t/60,1),'min',len(cues),'cues',flush=True)
        await b.close()
    if meta: json.dump(meta,open(meta_p,'w'),separators=(',',':'))
asyncio.run(main())
