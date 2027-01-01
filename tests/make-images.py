"""Draws the app icons and the link preview image. Run again after changing the site name in src/data/brand.json."""
import asyncio,json,base64
from playwright.async_api import async_playwright
brand=json.load(open('src/data/brand.json'));svg=open('public/icon.svg').read()
f=lambda n:base64.b64encode(open(f'src/assets/fonts/{n}.woff2','rb').read()).decode()
full=svg.replace('rx="26"','rx="0"')
share=f'''<style>@font-face{{font-family:K;src:url(data:font/woff2;base64,{f("karantina-hebrew-700-normal")})}}@font-face{{font-family:A;src:url(data:font/woff2;base64,{f("assistant-hebrew-wght-normal")});font-weight:200 800}}
body{{margin:0;width:1200px;height:630px;background:#1d33c9;color:#fff;direction:rtl;box-sizing:border-box;padding:0 70px 0 40px;display:flex;justify-content:space-between;align-items:center;overflow:hidden}}h1{{font:700 190px/.8 K;margin:0 0 30px}}p{{font:600 42px/1.3 A;margin:0}}svg{{width:520px;flex:none}}</style><div><h1>{brand["name"]}</h1><p>{brand["tagline"]}, מאפס</p></div>{full}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=await b.new_page()
        for s in (180,192,512):
            await pg.set_viewport_size({'width':s,'height':s});await pg.set_content(f'<body style="margin:0">{full.replace("<svg",f"<svg width={s} height={s} style=display:block",1)}');await pg.screenshot(path=f'public/icon-{s}.png')
        await pg.set_viewport_size({'width':1200,'height':630});await pg.set_content(share);await pg.wait_for_timeout(300);await pg.screenshot(path='public/share.png');await b.close()
asyncio.run(main())
