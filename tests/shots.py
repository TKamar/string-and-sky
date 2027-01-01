import asyncio,sys
from playwright.async_api import async_playwright
B='http://127.0.0.1:4321/string-and-sky'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        for n,w,h in [('m',390,844),('d',1360,860)]:
            c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1);pg=await c.new_page();pg.on('pageerror',lambda e:print('ERR',e));pg.on('response',lambda r:r.status>=400 and print(r.status,r.url))
            for name,path in [('home','/'),('p2','/learn/p2/'),('u3','/learn/u3/'),('pod','/podcast/u6/'),('start','/start/'),('plan','/plan/'),('gloss','/glossary/')]:
                await pg.goto(B+path);await pg.wait_for_timeout(700);sw=await pg.evaluate('document.documentElement.scrollWidth')
                if sw>w: print('WIDE',n,name,sw)
                await pg.screenshot(path=f'/tmp/s-{n}-{name}.png',full_page=name in('home','p2','u3'))
            await c.close()
        await b.close()
asyncio.run(main())
