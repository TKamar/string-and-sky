"""Engraves every exercise of src/data/play.js as music notation (and tab) into src/generated/scores.json.
Run again after changing a tune:  python3 scripts/engrave.py   (needs Python Playwright and Chrome)"""
import asyncio,json,re,subprocess,tempfile,os
from playwright.async_api import async_playwright
ENTRY="import {STEPS} from '%s/src/data/play.js';import {parse} from '%s/src/lib/score.js';window.STEPS=STEPS;window.parse=parse;"%(os.getcwd(),os.getcwd())
JS=r"""
(()=>{const {Renderer,Stave,StaveNote,TabStave,TabNote,GhostNote,Voice,Formatter,Accidental,Beam,Dot,Tuplet,StaveConnector,Annotation}=Vex.Flow;
const SH=['c','c#','d','eb','e','f','f#','g','g#','a','bb','b'];
const DUR={4:['w',0],3:['h',1],2:['h',0],1.75:['q',2],1.5:['q',1],1:['q',0],0.75:['8',1],0.5:['8',0],0.25:['16',0],tri:['8',0],tri2:['q',0]};
const keyOf=e=>{const n=e.flatMap(x=>x.rest?[]:x.hand==='g'?x.m.map(m=>SH[m%12].toUpperCase()):x.raw.split('+').map(s=>s.slice(0,-1)));const h=k=>n.some(x=>x.toUpperCase()===k);return h('F#')&&!h('F')?(h('C#')&&!h('C')?'D':'G'):'C'};
function tick(e,clef,key,tab){const k=e.dur==='tri'||e.dur==='tri2'?e.dur:+(e.dur),[d,dots]=DUR[k]||(()=>{throw Error('no duration '+e.dur)})();let n;
 if(tab){if(e.rest)n=new GhostNote({duration:d+'r',dots});else n=new TabNote({positions:e.pos.map(p=>({str:p.st,fret:p.fr})),duration:d,dots})}
 else{const keys=e.rest?[clef==='bass'?'d/3':'b/4']:e.hand==='g'?e.m.map(m=>{m+=12;return SH[m%12]+'/'+(Math.floor(m/12)-1)}):e.raw.split('+').map(s=>s.slice(0,-1).toLowerCase()+'/'+s.slice(-1));
  n=e.chord?new StaveNote({keys:['b/4'],duration:d+'s',dots,stem_direction:-1}):new StaveNote({keys,duration:d+(e.rest?'r':''),dots,clef,auto_stem:true});for(let i=0;i<dots;i++)Dot.buildAndAttach([n],{all:true})}
 n._e=e;return n}
window.engrave=ex=>{const sc=parse(ex),key=keyOf(sc.parts.flatMap(p=>p.ev)),g=!!ex.g,W=420,M=sc.meter,bars=sc.bars;
 const per=b=>Math.max(...sc.parts.map(p=>p.ev.filter(e=>e.at>=b*M-1e-6&&e.at<(b+1)*M-1e-6).length));const lines=[];for(let b=0;b<bars;){const two=b+1<bars&&per(b)+per(b+1)<=(g?12:12);lines.push(two?[b,b+1]:[b]);b+=two?2:1}
 const rh=sc.parts.find(p=>p.ev.some(e=>e.hand==='r')),lh=sc.parts.find(p=>p.ev.some(e=>e.hand==='l')),low=rh?0:0,grand=rh&&lh;const hasTab=g;const LH=g?222:grand?200:112;
 const div=document.createElement('div');const r=new Renderer(div,Renderer.Backends.SVG);r.resize(W,lines.length*LH+14);const c=r.getContext();const pos=[];
 lines.forEach((ln,li)=>{const y=li*LH+(g?34:grand?6:4);let x=grand?16:6;const first=li===0,head=(first?62:38)+(key!=='C'?(key==='D'?18:10):0),bw=(W-x-6-head)/ln.length;
  ln.forEach((b,bi)=>{const w=bw+(bi?0:head);const mk=(clef,yy,T=Stave)=>{const s=new T(x,yy,w);if(!bi){s.addClef(clef);if(clef!=='tab'){if(key!=='C')s.addKeySignature(key);if(first)s.addTimeSignature(M+'/4')}}return s};
   const cl=g?['treble']:grand?['treble','bass']:[rh?'treble':'bass'],src=g?[sc.parts[0]]:grand?[rh,lh]:[rh||lh];const st=cl.map((q,i)=>mk(q,y+i*88));if(hasTab)st.push(mk('tab',y+84,TabStave));
   const nx=Math.max(...st.map(s=>s.getNoteStartX()));st.forEach(s=>{s.setNoteStartX(nx);s.setContext(c).draw()});
   if(st.length>1&&!bi){new StaveConnector(st[0],st[1]).setType(g?'singleLeft':'brace').setContext(c).draw();if(!g)new StaveConnector(st[0],st[1]).setType('singleLeft').setContext(c).draw()}
   if(st.length>1)new StaveConnector(st[0],st[1]).setType(b===bars-1?'boldDoubleRight':'singleRight').setContext(c).draw();
   const V=[],all=[],beams=[],tups=[];const ev=p=>p.ev.filter(e=>e.at>=b*M-1e-6&&e.at<(b+1)*M-1e-6);
   const add=(p,clef,s,tab)=>{const ns=ev(p).map(e=>tick(e,clef,key,tab));if(g&&!tab){let pc=b&&p.ev.filter(e=>e.at<b*M-1e-6).at(-1)?.chord;if(bi===0)pc=null;ns.forEach(n=>{const e=n._e;if(e.chord&&e.chord!==pc)n.addModifier(new Annotation(e.chord).setFont('Arial',13,'bold').setVerticalJustification(Annotation.VerticalJustify.TOP));if(e.chord)pc=e.chord})}
     // triplets
     for(let i=0;i<ns.length;i++)if(/^tri/.test(ns[i]._e.dur)){tups.push(new Tuplet(ns.slice(i,i+3),{num_notes:3,notes_occupied:2,bracketed:false,ratioed:false}));i+=2}
     const v=new Voice({num_beats:M,beat_value:4}).setMode(Voice.Mode.SOFT).addTickables(ns);if(!tab){Accidental.applyAccidentals([v],key);beams.push(...Beam.generateBeams(ns.filter(n=>n instanceof StaveNote),{groups:[new Vex.Flow.Fraction(1,4)]}))}V.push([v,s]);all.push(ns)};
   src.forEach((p,i)=>add(p,cl[i],st[i],false));if(hasTab)add(sc.parts[0],'treble',st[1],true);
   const F=new Formatter();V.forEach(([v])=>F.joinVoices([v]));F.format(V.map(v=>v[0]),x+w-nx-14);V.forEach(([v,s])=>v.draw(c,s));beams.forEach(q=>q.setContext(c).draw());if(!hasTab||true)tups.slice(0,g?tups.length/2:tups.length).forEach(q=>q.setContext(c).draw());
   const seen={};all.slice(0,src.length).flat().forEach(n=>{const e=n._e;if(seen[e.at])return;seen[e.at]=1;pos.push([+e.at.toFixed(3),Math.round(n.getAbsoluteX()),li*LH])});x+=w})});
 let s=div.innerHTML;return{svg:s,w:W,h:lines.length*LH+14,line:LH,pos:pos.sort((a,b)=>a[0]-b[0])}}})()"""
async def main():
    d=tempfile.mkdtemp();open(d+'/e.js','w').write(ENTRY);subprocess.run(['npx','rolldown',d+'/e.js','-o',d+'/o.js','--format','iife'],capture_output=True,check=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);pg=await b.new_page();pg.on('pageerror',lambda e:print('ERR',e));await pg.goto('about:blank')
        await pg.add_script_tag(path='node_modules/vexflow/build/cjs/vexflow.js');await pg.add_script_tag(path=d+'/o.js');await pg.evaluate(JS)
        r=await pg.evaluate("""()=>{const o={};for(const s of STEPS)for(const i of['piano','guitar'])s[i].ex.forEach((x,k)=>{try{o[`${i}-${s.n}-${k}`]=engrave(x)}catch(e){o[`${i}-${s.n}-${k}`]={err:String(e)}}});return o}""");await b.close()
    bad=[(k,v['err']) for k,v in r.items() if 'err' in v];print(len(r),'scores, failed:',bad[:8])
    for v in r.values():
        if 'svg' in v:
            s=v['svg'];s=re.sub(r'(fill|stroke)="(black|#000000|#000|#444|#999999|#444444)"',r'\1="currentColor"',s);s=re.sub(r'(\d+\.\d{2})\d+',r'\1',s);s=re.sub(r'\s(width|height)="[\d.]+"(?=[^>]*viewBox)','',s,count=2);s=re.sub(r'\sid="vf-[^"]*"','',s);s=re.sub(r'style="[^"]*"','',s);v['svg']=s
    # a tab number sits on a small patch of page colour, so the string does not cross it
    for v in r.values(): v['svg']=re.sub(r'<rect x="[\d.]+" y="[\d.]+" width="[\d.]+" height="6" fill="white" stroke="none"></rect><text stroke="none" x="([\d.]+)" y="([\d.]+)">([^<]*)<',lambda m:f'<rect class="bgp" x="{float(m[1])-1:g}" y="{float(m[2])-10:g}" width="{2+7.5*len(m[3]):g}" height="12" stroke="none"></rect><text stroke="none" x="{m[1]}" y="{m[2]}">{m[3]}<',v['svg'])
    json.dump(r,open('src/generated/scores.json','w'),separators=(',',':'));print(round(os.path.getsize('src/generated/scores.json')/1e6,2),'MB')
asyncio.run(main())
