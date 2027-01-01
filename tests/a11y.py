"""Accessibility check with axe-core on every kind of page, phone and desktop, light and dark."""
import asyncio,json,sys
from playwright.async_api import async_playwright
B='http://127.0.0.1:4321/'+json.load(open('src/data/brand.json'))['repo'];AXE=open('node_modules/axe-core/axe.min.js').read()
P=['/','/learn/','/learn/p1/','/learn/p2/','/learn/p5/','/learn/u3/','/learn/u4/','/learn/u6/','/learn/u9/','/learn/u10/','/lab/','/podcast/','/podcast/u6/','/start/','/plan/','/quiz/','/glossary/','/sources/','/play/','/play/piano/','/play/piano/1/','/play/guitar/7/','/practice/','/tools/','/method/']
async def main():
    n=0
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for w,theme in [(390,'light'),(1360,'dark')]:
            c=await b.new_context(viewport={'width':w,'height':850},reduced_motion='reduce');await c.add_init_script(f"localStorage.setItem('theme','{theme}')");pg=await c.new_page()
            for x in P:
                await pg.goto(B+x);await pg.wait_for_timeout(350);await pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)");await pg.evaluate(AXE)
                r=await pg.evaluate("axe.run(document,{resultTypes:['violations']}).then(r=>r.violations.map(v=>[v.id,v.impact,v.nodes.length,v.nodes[0].html.slice(0,110),v.nodes[0].failureSummary.slice(0,170)]))")
                for v in r: n+=1;print(theme,x,v)
        await b.close()
    print(n,'violations');sys.exit(bool(n))
asyncio.run(main())
