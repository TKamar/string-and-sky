"""Walks through the site like a learner. Needs: npm run build && npx astro preview --port 4321"""
import asyncio,json,sys
from playwright.async_api import async_playwright
B='http://127.0.0.1:4321/'+json.load(open('src/data/brand.json'))['repo']
MOCK="""(()=>{const said=[];window.__said=said;class U{constructor(t){this.text=t}};window.SpeechSynthesisUtterance=U;Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{lang:'he-IL',name:'t'}],speak(u){said.push(u.text);this.t=setTimeout(()=>u.onend&&u.onend(),25)},cancel(){clearTimeout(this.t)},addEventListener(){}}})})()"""
async def main():
    bad=[]
    def ok(c,m):
        print('ok ' if c else 'BAD',m)
        if not c: bad.append(m)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader'] if '3d' in sys.argv else ['--disable-gpu','--disable-3d-apis']))
        c=await b.new_context(viewport={'width':390,'height':844},has_touch=True);await c.add_init_script(MOCK);pg=await c.new_page();errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text));pg.on('response',lambda r:r.status>=400 and errs.append(f'{r.status} {r.url}'))
        T=pg.evaluate
        await pg.goto(B+'/');await pg.wait_for_timeout(500)
        await pg.click('[data-hear]');await pg.wait_for_timeout(700);await pg.eval_on_selector('[data-speed]','e=>{e.value=.95;e.dispatchEvent(new Event("input"))}');ok('קווינטה' in await pg.inner_text('[data-say]'),'hero reaches a tone')
        await pg.click('[data-off]');ok('רועד' in await pg.inner_text('[data-say]'),'hero detune');await pg.click('[data-hear]')
        ok(await T("document.documentElement.classList.contains('has3d')")==('3d' in sys.argv),'3D on or off as asked');await T('scrollTo(0,0)');await pg.click('.cta [data-resume]');await pg.wait_for_url('**/learn/p1/');await pg.wait_for_timeout(600);ok(await pg.locator('#main .labt').count()==1,'lab mounted after navigation')
        await pg.click('[data-play=p1]');await pg.wait_for_timeout(500);ok(await pg.is_visible('#player'),'player shows')
        at=float(await pg.input_value('#player .pr'));await pg.click('.next');await pg.wait_for_url('**/learn/p2/');await pg.wait_for_timeout(2500);now=float(await pg.input_value('#player .pr'));ok(now>at+1.5 and await pg.get_attribute('#player .pp','data-on')=='true',f'recorded episode keeps playing across pages ({at} to {now}s)')
        await pg.click('#kb .w >> nth=7');await pg.wait_for_timeout(200);ok(await pg.get_attribute('#player .pp','data-on')=='false','lab sound pauses the episode')
        await pg.click('#player .px');ok(not await pg.is_visible('#player'),'player closes')
        for i in [f'p{k}' for k in range(1,7)]+[f'u{k}' for k in range(1,12)]:
            await pg.goto(f'{B}/learn/{i}/');await pg.wait_for_timeout(260)
            r=await T("""()=>({sw:document.documentElement.scrollWidth,lab:document.querySelector('#main .labt')?.textContent,tabs:[...document.querySelectorAll('#nav a')].length,les:!!document.querySelector('#les'),terms:document.querySelectorAll('.term').length,chk:document.querySelectorAll('[data-check]').length,h1:document.querySelector('h1').textContent})""")
            good=r['sw']==390 and r['lab'] and r['chk']>=1
            ok(good,f"{i} {r}")
            if r['les']:
                await pg.click('#les');await pg.wait_for_timeout(120);n=0
                while await pg.is_visible('#lesson') and n<14: await pg.click('#ln');await pg.wait_for_timeout(70);n+=1
                ok(n<14,f'{i} guided lesson ends after {n}')
        await pg.goto(B+'/learn/u2/');await pg.wait_for_timeout(400);await pg.click('.term >> nth=0');ok(await pg.is_visible('#define strong'),'glossary popover '+await pg.inner_text('#define strong'));await pg.click('#define [popovertarget]')
        await pg.click('.tick >> nth=0');await pg.click('[data-check] summary >> nth=0');await pg.click('[data-check] [data-g="1"] >> nth=0');await pg.click('[data-finish]');await pg.reload();await pg.wait_for_timeout(400)
        ok(await pg.get_attribute('.tick >> nth=0','aria-pressed')=='true' and await pg.get_attribute('[data-finish]','aria-pressed')=='true','progress survives reload')
        await pg.goto(B+'/');await pg.wait_for_timeout(300);ok('ממשיכים: הכנה 1' in await pg.inner_text('.cta [data-resume]') and '1 מתוך 17' in await pg.inner_text('[data-count]'),'home resumes')
        await pg.click('[data-search]');await pg.fill('#sq','קומה');await pg.wait_for_timeout(300);ok(await pg.locator('#search li a').count()>=3,'search finds');await pg.screenshot(path='/tmp/t-search.png');await pg.click('#search button')
        await pg.click('.menubtn');await pg.wait_for_timeout(150);ok(await pg.is_visible('#menu a'),'menu opens');await pg.screenshot(path='/tmp/t-menu.png');await pg.click('#menu a >> text=מעבדה');await pg.wait_for_url('**/lab/');await pg.wait_for_timeout(400)
        for v in ['four','keys','count','numbers','overtones','intervals','modes','rhythm','resonance','universe','kepler','blind','ear','breath','cards']:
            await T(f"location.hash='#{v}'");await pg.wait_for_timeout(160);ok(await T('document.documentElement.scrollWidth')==390 and await pg.get_attribute(f'#nav [data-v={v}]','aria-current')=='true','lab '+v)
        await T("location.hash='#kepler'");await pg.wait_for_timeout(200);await pg.click('#kp button >> nth=2');await pg.wait_for_timeout(700);await pg.screenshot(path='/tmp/t-kepler.png');ok('1.455' in await pg.inner_text('#read'),'kepler ratio')
        await pg.goto(B+'/start/');await pg.wait_for_timeout(300)
        for k in range(6): await pg.click(f'[data-q=p{k+1}] [data-v="{0 if k in(1,4) else 1}"]')
        ok('הכנה 2, הכנה 5' in await pg.inner_text('[data-skip-out]'),'skip quiz: '+await pg.inner_text('[data-skip-out]'))
        await pg.goto(B+'/quiz/');await pg.wait_for_timeout(300);n=await pg.locator('[data-check]').count()
        for k in range(n): await pg.click(f'[data-check] summary >> nth={k}');await pg.click(f'[data-check] >> nth={k} >> [data-g="1"]')
        ok('10 מתוך 10' in await pg.inner_text('[data-mixed-out]'),'mixed quiz scores')
        await pg.goto(B+'/play/');await pg.click('.pickins [data-ins=guitar]');await pg.wait_for_url('**/play/guitar/');await pg.click('[data-next-step]');await pg.wait_for_url('**/play/guitar/1/');await pg.wait_for_function('window.__trainer');await pg.click('[data-ex="1"]');ok(await pg.is_visible('[data-score="1"] svg') and not await pg.is_visible('[data-score="0"] svg'),'trainer changes exercise')
        await pg.click('[data-finish]');ok('1 מתוך 20 צעדים' in await pg.inner_text('#done .dcount'),'step done');await pg.click('#done button');await pg.goto(B+'/practice/');await pg.wait_for_timeout(300);ok('צעד 2' in await pg.inner_text('.todo') and await pg.locator('.todo li').count()==5,'daily practice follows progress');await pg.click('.todo .tick >> nth=0');ok(await pg.locator('.sky28 .on').count()==1,'practice day lights a star')
        await pg.goto(B+'/');await pg.wait_for_timeout(300);ok('גיטרה: צעד 2' in await pg.inner_text('[data-resume-play]'),'home resumes playing')
        await pg.goto(B+'/tools/');await pg.wait_for_timeout(300);await pg.click('[data-met]');await pg.wait_for_timeout(900);ok(await pg.locator('.mdots .on').count()==1,'metronome runs');await pg.click('[data-met]')
        await pg.goto(B+'/podcast/u6/');await pg.wait_for_timeout(300);await pg.click('[data-line] >> nth=3');await pg.wait_for_timeout(700);ok(await pg.locator('[data-line].on').count()==1,'transcript follows');await pg.screenshot(path='/tmp/t-pod.png')
        await pg.click('[data-theme-toggle]');await pg.wait_for_timeout(200);ok(await T('getComputedStyle(document.body).backgroundColor')=='rgb(11, 15, 46)','dark theme');await pg.goto(B+'/learn/u2/');await pg.wait_for_timeout(400);await pg.screenshot(path='/tmp/t-dark.png',full_page=True)
        await pg.goto(B+'/learn/u7/');await pg.wait_for_timeout(900);await c.set_offline(True);await pg.goto(B+'/learn/u7/');await pg.wait_for_timeout(400);ok(await pg.locator('#main .labt').count()==1,'visited lesson opens offline');await c.set_offline(False)
        print('errors',[e for e in errs if 'ERR_INTERNET' not in e][:8]);ok(not [e for e in errs if 'ERR_INTERNET' not in e],'no page errors');await b.close()
    print(len(bad),'problems',bad);sys.exit(bool(bad))
asyncio.run(main())
