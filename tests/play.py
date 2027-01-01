"""Plays the trainer like a learner: on-screen keys, then recorded notes through the listener. Needs astro preview on 4321."""
import asyncio,json,sys
from playwright.async_api import async_playwright
B='http://127.0.0.1:4321/'+json.load(open('src/data/brand.json'))['repo']
WAIT="""async(i)=>{const t=window.__trainer;t.pick(i);t.play('wait');const t0=performance.now();while(t.state().mode==='wait'&&performance.now()-t0<60000){const s=t.state();if(s.next&&s.pos>=s.next.t-.25)s.next.m.forEach(m=>t.press(m));await new Promise(r=>setTimeout(r,16))}return [document.querySelector('.tres').textContent,t.state().mode]}"""
ALONG="""async(i)=>{const t=window.__trainer;t.pick(i);document.querySelector('[data-tempo]').value=100;document.querySelector('[data-tempo]').oninput({target:{value:100}});t.play('along');const hit=new Set(),t0=performance.now();while(t.state().mode==='along'&&performance.now()-t0<90000){const s=t.state();for(const n of s.notes)if(!hit.has(n.i)&&s.pos>=n.t-.02){hit.add(n.i);n.m.forEach(m=>t.press(m))}await new Promise(r=>setTimeout(r,8))}return document.querySelector('.tres').textContent}"""
# real recordings, through the same analyser the microphone uses
EAR="""async([ins,i,S,base])=>{const t=window.__trainer,c=t.ctx;t.pick(i);const have=S.map(Number),buf={};const near=m=>have.reduce((a,b)=>Math.abs(b-m)<Math.abs(a-m)?b:a);
for(const n of t.state().notes)for(const m of n.m){const k=near(m);if(!buf[k])buf[k]=await c.decodeAudioData(await(await fetch(`${base}/audio/${ins}/${k}.mp3`)).arrayBuffer())}
const bus=c.createGain();bus.gain.value=.7;t.attach(bus);t.play('along');const hit=new Set(),t0=performance.now();while(t.state().mode==='along'&&performance.now()-t0<90000){const s=t.state();for(const n of s.notes)if(!hit.has(n.i)&&s.pos>=n.t-.02){hit.add(n.i);n.m.forEach(m=>{const k=near(m),b=c.createBufferSource(),g=c.createGain();b.buffer=buf[k];b.playbackRate.value=2**((m-k)/12);g.gain.setValueAtTime(1,c.currentTime);g.gain.setTargetAtTime(0,c.currentTime+.45,.05);b.connect(g).connect(bus);b.start();b.stop(c.currentTime+1)})}await new Promise(r=>setTimeout(r,8))}return document.querySelector('.tres').textContent}"""
async def main():
    bad=0
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        async def one(ins,n,i,kind):
            nonlocal bad
            c=await b.new_context(viewport={'width':390,'height':844});pg=await c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(f'{B}/play/{ins}/{n}/');await pg.wait_for_function('window.__trainer');await pg.evaluate("document.querySelector('.stagex').scrollIntoView()");await pg.click('[data-metro]')
            if kind=='ear':
                S=list(json.load(open('src/data/samples.json'))[ins].keys());r=await pg.evaluate(EAR,[ins,i,S,'/'+B.split('/',3)[3]])
            else: r=await pg.evaluate(WAIT if kind=='wait' else ALONG,i)
            s=r if isinstance(r,str) else r[0];g=('בלי אף' in s) if kind=='wait' else None
            if kind!='wait':
                w=s.split();g=w and w[0].isdigit() and int(w[0])>=int(w[2])*(1 if kind=='along' else .8)
            if not g or errs: bad+=1
            print('ok ' if g and not errs else 'BAD',ins,n,i+1,kind,s,errs);await c.close()
        J=[(ins,n,2,'wait') for ins in('piano','guitar') for n in(1,5,8,12,17,19)]+[(ins,n,2,'along') for ins in('piano','guitar') for n in(3,7,12,19)]+[('piano',3,2,'ear'),('guitar',4,2,'ear'),('guitar',6,2,'ear'),('piano',5,2,'ear')]
        sem=asyncio.Semaphore(4)
        async def run(j):
            async with sem: await one(*j)
        await asyncio.gather(*map(run,J));await b.close()
    print('problems:',bad);sys.exit(bool(bad))
asyncio.run(main())
