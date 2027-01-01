import {url} from './site.js';
import {voice as sample,load,room} from './instruments.js';
import {CARDS} from '../data/cards.js';
/* The sound lab. createLab(root, ids) mounts all stations, or only the ones named in ids. */
export function createLab(root,ids){
const $=(s,r=root)=>r.querySelector(s),$$=(s,r=root)=>[...r.querySelectorAll(s)];let dead=false;
const TAU=Math.PI*2,lg=Math.log2;
const fmt=(n,d=1)=>Number(n).toLocaleString('en-US',{maximumFractionDigits:d});

/* ---------- sound ---------- */
let ctx,master;const live=new Set();
const vol=()=>($('#vol').value/100)**1.6;
function ac(){
  if(!ctx){
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
    ctx=new (window.AudioContext||window.webkitAudioContext)();
    master=ctx.createGain();master.gain.value=vol();
    const c=ctx.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=8;
    const rm=room(ctx,.1);master.connect(rm.inp);rm.out.connect(c).connect(ctx.destination);load(ctx,'p');load(ctx,'g');
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  document.dispatchEvent(new CustomEvent('sound:take',{detail:'lab'}));
  return ctx;
}
$('#vol').oninput=()=>{if(ctx)master.gain.setTargetAtTime(vol(),ctx.currentTime,.03)};
const waves={};
const soft=[1,.5,.3,.18,.1,.06,.03];
function wave(amps){
  const k=amps.join();
  if(!waves[k]){const re=new Float32Array(amps.length+1),im=new Float32Array(amps.length+1);amps.forEach((a,i)=>im[i+1]=a);waves[k]=ac().createPeriodicWave(re,im)}
  return waves[k];
}
function track(h){live.add(h);$('#stop').hidden=!$('#lesson').hidden;h.src.onended=()=>{live.delete(h);if(!live.size)$('#stop').hidden=true};return h}
/* one note: d seconds, or held until stop() when d is 0 */
function note(f,{at=0,d=1.2,g=.22,amps=soft,type}={}){
  const c=ac(),t=c.currentTime+at+.02,o=c.createOscillator(),v=c.createGain();
  if(type)o.type=type;else o.setPeriodicWave(wave(amps));
  o.frequency.value=f;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.02);
  o.connect(v).connect(master);o.start(t);
  if(d){v.gain.setTargetAtTime(g*.55,t+.04,.25);v.gain.setTargetAtTime(0,t+d*.75,d*.07+.02);o.stop(t+d+.25)}
  return track({src:o,v,stop(){const n=c.currentTime;v.gain.cancelScheduledValues(n);v.gain.setTargetAtTime(0,n,.03);try{o.stop(n+.25)}catch{}}});
}
function stopAll(){[...live].forEach(h=>h.stop());view?.quiet?.()}
$('#stop').onclick=()=>{endLesson();stopAll()};
const glide=(h,f)=>h&&h.src.frequency.setTargetAtTime(f,ctx.currentTime,.02);

/* ---------- saved progress ---------- */
const KEY='soundlab1';
let P={cards:{},ear:{lvl:0,log:[]},t:0};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.cards)P=s}catch{}
function save(){P.t=Date.now();try{localStorage.setItem(KEY,JSON.stringify(P))}catch{}
  badge();document.dispatchEvent(new Event('progress'))}
/* ---------- stage ---------- */
const cv=$('#cv'),g=cv.getContext('2d');let W=300,H=200,view=null;
function size(){const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)}
const ro=new ResizeObserver(size);ro.observe(cv);let seen=true;const io=new IntersectionObserver(e=>seen=e.at(-1).isIntersecting);io.observe(cv);
const still=matchMedia('(prefers-reduced-motion:reduce)');
function frame(ms){if(dead)return;requestAnimationFrame(frame);if(document.hidden||!view||!seen)return;g.clearRect(0,0,W,H);g.lineCap=g.lineJoin='round';view.draw(ms/1000)}
const Y='#ffd02e',WH='#ffffff',F='rgba(255,255,255,.32)';
function curve(fn,col,lw,n=300,x0=0,x1=W){g.beginPath();for(let i=0;i<=n;i++){const y=fn(i/n);i?g.lineTo(x0+(x1-x0)*i/n,y):g.moveTo(x0,y)}g.strokeStyle=col;g.lineWidth=lw;g.stroke()}
function dot(x,y,r,c){g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=c;g.fill()}
function txt(s,x,y,c=WH,sz=14,al='center'){g.font=`600 ${sz}px Assistant,Arial`;g.fillStyle=c;g.textAlign=al;g.textBaseline='middle';g.direction='rtl';g.fillText(s,x,y)}
function read(a){$('#read').innerHTML=a.map(([v,l])=>`<div><strong>${v}</strong>${l}</div>`).join('')}
const press=(els,on)=>els.forEach(b=>b.setAttribute('aria-pressed',b===on));

/* ---------- music data ---------- */
const IV=[[0,'פרימה',1,1],[1,'סקונדה קטנה',16,15],[2,'סקונדה גדולה',9,8],[3,'טרצה קטנה',6,5],[4,'טרצה גדולה',5,4],[5,'קוורטה',4,3],[6,'טריטון',45,32],[7,'קווינטה',3,2],[8,'סקסטה קטנה',8,5],[9,'סקסטה גדולה',5,3],[10,'ספטימה קטנה',16,9],[11,'ספטימה גדולה',15,8],[12,'אוקטבה',2,1]];
const et=s=>2**(s/12),C4=261.626;
const NN=['דו','דו♯','רה','מי♭','מי','פה','פה♯','סול','לה♭','לה','סי♭','סי'];
function duo(f,s,mode='both',pure=false){const r=pure?IV[s][2]/IV[s][3]:et(s);if(mode!=='together'){note(f,{d:.8});note(f*r,{at:.75,d:.9})}if(mode!=='melodic'){const at=mode==='both'?1.8:0;note(f,{at,d:1.8,g:.17});note(f*r,{at,d:1.8,g:.17})}}

/* ---------- experiments ---------- */
const V=[];let dueCount=()=>0;

/* ---------- instruments: a struck string and a plucked string ---------- */
function pluck(m,ins,at=0,g=.4){const c=ac(),b=sample(c,ins,440*2**((m-69)/12)),s=c.createBufferSource(),v=c.createGain();s.buffer=b.buffer;s.playbackRate.value=b.rate;v.gain.value=g;s.connect(v).connect(master);s.start(c.currentTime+.02+at,b.from);return track({src:s,v,stop(){const n=c.currentTime;v.gain.setTargetAtTime(0,n,.03);try{s.stop(n+.2)}catch{}}})}

/* P0 the four properties of a sound */
{
const T=[['חליל',[1,.12,.04]],['פסנתר',[1,.55,.35,.25,.12,.08]],['כינור',[1,.8,.7,.55,.45,.35,.28,.2,.15]],['זמזם',[1,0,.33,0,.2,0,.14,0,.11]]];
let p=45,l=55,d=1.2,t=0;const f=()=>110*2**(p/20),g_=()=>.03+.3*(l/100)**1.5;
const play=()=>{stopAll();note(f(),{d,g:g_(),amps:T[t][1]})};
function ui(){if(!$('#fp'))return;$('#fp').value=p;$('#fl').value=l;$('#fd').value=d;$$('#ft button').forEach((b,i)=>b.setAttribute('aria-pressed',i===t));read([[fmt(f(),0)+' Hz','גובה'],[fmt(d)+' שניות','משך'],[T[t][0],'גוון']])}
const set=(a,b,c,e)=>{p=a;l=b;d=c;t=e;ui();play()};
V.push({id:'four',grp:'הכנה',tab:'ארבע תכונות',title:'ארבעת הכפתורים של כל צליל',text:'שנו דבר אחד בכל פעם, והקשיבו מה השתנה. הגל למעלה משתנה יחד עם הצליל.',alt:'גל של צליל אחד',
 html:()=>`<div class="row"><button class="go" id="fg">נגן</button></div><label for="fp">גובה, מנמוך לגבוה<input type="range" id="fp" min="0" max="60"></label><label for="fl">עוצמה, מחלש לחזק<input type="range" id="fl" min="5" max="100"></label><label for="fd">משך, מקצר לארוך<input type="range" id="fd" min="0.2" max="3" step="0.1"></label><div><p><b>גוון</b></p><div class="row" id="ft">${T.map(x=>`<button>${x[0]}</button>`).join('')}</div></div><p class="note"><b>נסו:</b> החליפו רק גוון. הגובה, העוצמה והמשך זהים, ובכל זאת זה כלי אחר.</p>`,
 init(){$('#fg').onclick=play;const on=(s,fn)=>{$(s).oninput=e=>{fn(+e.target.value);ui()};$(s).onchange=play};on('#fp',v=>p=v);on('#fl',v=>l=v);on('#fd',v=>d=v);$$('#ft button').forEach((b,i)=>b.onclick=()=>{t=i;ui();play()});ui()},quiet(){},
 draw(tm){const ph=live.size&&!still.matches?tm*.5:0,A=T[t][1],n=A.reduce((a,b)=>a+b,0),w=Math.min(1,.25+d/3*.75);curve(u=>{let v=0;A.forEach((a,i)=>v+=a*Math.sin(TAU*(i+1)*(u*f()/90-ph)));const e=u<w?1:Math.max(0,1-(u-w)*12);return H/2-v/n**.75*H*(.06+.36*l/100)*e},Y,3.5,900)},
 lesson:[['לכל צליל יש ארבע תכונות. נתחיל בגובה. הנה צליל נמוך.',()=>set(8,55,1.2,0),1.8],['והנה צליל גבוה. הגלים נעשו צפופים יותר.',()=>set(48,55,1.2,0),1.8],['אותו צליל, הפעם חלש. הגובה לא זז. רק הגלים נעשו שטוחים.',()=>set(48,16,1.2,0),1.8],['עכשיו קצר מאוד.',()=>set(48,60,.3,0),1.2],['ועכשיו אותו גובה, אותה עוצמה ואותו משך, בגוון של כינור. רק הצורה של הגל השתנתה.',()=>set(48,60,1.4,2),2],['שחקו בכפתורים. נסו לשנות תמיד רק תכונה אחת.',null,0]]});
}

/* P1 keyboard and strings */
{
const OPEN=[64,59,55,50,45,40],ON=['מי','סי','סול','רה','לה','מי'],WH_=[0,2,4,5,7,9,11],EN=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const CH={C:['דו מז׳ור',[60,64,67],'x32010'],G:['סול מז׳ור',[67,71,74],'320003'],Am:['לה מינור',[57,60,64],'x02210'],Em:['מי מינור',[64,67,71],'022000'],F:['פה מז׳ור',[65,69,72],'xx3211']};
let on=new Map(),grip=null,names=true,pic='wave',q=null,score=[0,0],tm=[],shown=null,msg='';
const f=m=>440*2**((m-69)/12),nm=m=>NN[m%12];
const clr=()=>{tm.forEach(clearTimeout);tm=[]};
function lit(ms,hold=1400,pos=null){const t=performance.now();on.clear();grip=pos;ms.forEach(m=>on.set(m,t+hold));shown=ms;paint();tm.push(setTimeout(paint,hold+30))}
function paint(){const t=performance.now();$$('#kb [data-m],#gt [data-m]').forEach(e=>{const u=on.get(+e.dataset.m);e.classList.toggle('hit',!!u&&u>t&&(!grip||!e.dataset.p||grip.has(e.dataset.p)))});ui()}
function play(m,ins){if(q!==null)return guess(m,ins);pluck(m,ins);lit([m])}
function guess(m,ins){pluck(m,ins);lit([m],700);score[1]++;if(m%12===q){score[0]++;msg=`<span class="ok">נכון.</span> ${nm(m)}.`;tm.push(setTimeout(()=>{if(q!==null)ask()},900))}else msg=`<span class="no">זה ${nm(m)}.</span> חפשו ${NN[q]}.`;ui()}
function ask(){let n;do n=WH_[Math.floor(Math.random()*7)];while(n===q);q=n;if(score[1]>=10){msg=`סיימתם: ${score[0]} מתוך ${score[1]}.`;q=null}else msg=`מצאו את ${NN[q]} בפסנתר או בגיטרה.`;ui()}
function seq(ms,ins,gap=.38){clr();hush();ms.forEach((m,i)=>{pluck(m,ins,i*gap);tm.push(setTimeout(()=>lit([m],gap*1000*.95),i*gap*1000+20))})}
const hush=()=>[...live].forEach(h=>h.stop());
function chord(k,both=true,at=0){const[,p,fr]=CH[k],pos=new Set(fr.split('').map((c,i)=>c==='x'?'':`${5-i}-${c}`)),g=fr.split('').map((c,i)=>c==='x'?null:OPEN[5-i]+ +c).filter(x=>x!==null);p.forEach(m=>pluck(m,'p',at,.24));tm.push(setTimeout(()=>lit(p,1500,pos),at*1000+20));if(both){g.forEach((m,i)=>pluck(m,'g',at+1.6+i*.035,.24));tm.push(setTimeout(()=>lit(g,2000,pos),at*1000+1620))}}
function song(){clr();hush();['C','G','Am','F'].forEach((k,i)=>chord(k,false,i*1.6));chord('C',false,6.4)}
const same=()=>{clr();hush();pluck(64,'p');pluck(64,'g',1.3);lit([64],2600)};
const does=()=>{clr();hush();[48,60,72].forEach((m,i)=>{pluck(m,'p',i*.7);});lit([48,60,72],3000)};
function quiet(){clr();on.clear();q=null;msg='';ui()}
function ui(){if(!$('#kb'))return;$('#kn').setAttribute('aria-pressed',names);$('#pw').setAttribute('aria-pressed',pic==='wave');$('#ps').setAttribute('aria-pressed',pic==='staff');$('#kg').textContent=q===null?'משחק: מצאו את הצליל':'סיים משחק';$('#km').innerHTML=msg;$('#inst').classList.toggle('bare',!names||q!==null);
 const s=shown||[];read(q!==null?[[NN[q],'הצליל שמחפשים'],[`${score[0]} / ${score[1]}`,'תשובות נכונות']]:s.length===1?[[nm(s[0]),EN[s[0]%12]],[fmt(f(s[0]))+' Hz','רעידות בשנייה']]:s.length?[[[...new Set(s.map(nm))].join(', '),'הצלילים']]:[['הקישו','על קליד או על מיתר']])}
const whites=[];for(let m=48;m<=76;m++)if(WH_.includes(m%12))whites.push(m);
V.push({id:'keys',tab:'קלידים ומיתרים',title:'אותם צלילים, שני כלים',
 text:'כל נגיעה בפסנתר או בגיטרה משמיעה צליל ומראה איפה בדיוק אותו צליל נמצא בכלי השני.',alt:'גל או תו של הצליל שמנוגן',
 html:()=>`<div class="row"><button id="kd" class="go">איפה דו?</button><button id="kc">סולם דו מז׳ור</button><button id="kh">כל 12 הצלילים</button></div>
 <div><p><b>אקורדים.</b> קודם בפסנתר, ואז אותו אקורד בגיטרה. מיתר שלא מסומן בצהוב לא מנגנים.</p><div class="row" id="kch">${Object.keys(CH).map(k=>`<button dir="ltr">${k}</button>`).join('')}<button id="kso">מהלך: <span dir="ltr">C G Am F</span></button></div></div>
 <div id="inst"><div class="scroll" id="ks"><div id="kb" style="--n:${whites.length}">${whites.map(m=>`<button class="w${m%12?'':' do'}" data-m="${m}"><span>${NN[m%12]}<small>${EN[m%12]}</small></span></button>`).join('')}${[...Array(29)].map((_,i)=>48+i).filter(m=>!WH_.includes(m%12)).map(m=>`<button class="b" data-m="${m}" aria-label="${NN[m%12]}" style="--x:${whites.filter(w=>w<m).length}"></button>`).join('')}</div></div>
 <div class="scroll" id="gs"><div id="gt">${OPEN.map((o,s)=>[...Array(13)].map((_,r)=>`<button data-m="${o+r}" data-p="${s}-${r}" class="${r?'':'open'}${(o+r)%12?'':' do'}" style="--w:${1+s*.55}px" aria-label="מיתר ${ON[s]}, סריג ${r}, ${NN[(o+r)%12]}"><span>${WH_.includes((o+r)%12)?NN[(o+r)%12]:''}</span></button>`).join('')).join('')}${[...Array(13)].map((_,r)=>`<i>${r||'פתוח'}</i>`).join('')}</div></div></div>
 <p id="km" aria-live="polite" style="min-height:1.6em"></p>
 <div class="row"><button id="kg"></button><button id="kn">הצג שמות</button><button id="pw">גל</button><button id="ps">תווים</button></div>
 
 <p class="note"><b>נסו:</b> הקישו על המיתר הדק כשהוא פתוח, ואז על הקליד שמואר. זה אותו צליל, ורק הגוון שונה. בגיטרה המיתר הדק מוצג למעלה, כמו בטאב.</p>`,
 init(){$$('#kb button').forEach(b=>{b.onpointerdown=e=>{b.px=e.clientX};b.onclick=()=>play(+b.dataset.m,'p')});$$('#gt button').forEach(b=>b.onclick=()=>play(+b.dataset.m,'g'));
  $('#kd').onclick=does;$('#kc').onclick=()=>seq([60,62,64,65,67,69,71,72],'p');$('#kh').onclick=()=>seq([...Array(13)].map((_,i)=>60+i),'p',.3);
  $('#kg').onclick=()=>{if(q===null){score=[0,0];ask()}else{q=null;msg='';ui()}};$('#kn').onclick=()=>{names=!names;ui()};$('#pw').onclick=()=>{pic='wave';ui()};$('#ps').onclick=()=>{pic='staff';ui()};
  $$('#kch button[dir]').forEach(b=>b.onclick=()=>{clr();hush();chord(b.textContent)});$('#kso').onclick=song;$('#ks').scrollLeft=7*$('#kb button').offsetWidth-12;ui()},quiet,
 draw(t){const s=shown||[60];if(pic==='staff'){const gap=Math.min(H*.085,15),cx=W/2,base=H*.66,pos=m=>{const o=Math.floor(m/12)-5,i=[0,0,1,2,2,3,3,4,5,5,6,6][m%12];return o*7+i},y=p=>base-(p-2)*gap/2;
   g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=1.6;for(let i=0;i<5;i++){g.beginPath();g.moveTo(W*.06,base-i*gap);g.lineTo(W*.94,base-i*gap);g.stroke()}
   g.save();g.translate(W*.06+22,base-gap);g.scale(gap/22,gap/22);g.strokeStyle=WH;g.lineWidth=4;g.stroke(new Path2D('M0 11C-14 11 -16 -10 0 -12C18 -14 24 12 4 19C-18 26 -34 4 -20 -16C-10 -30 8 -42 8 -62C8 -80 -6 -78 -8 -60C-10 -36 6 30 8 50C9 66 -10 66 -10 54'));g.restore();
   const u=[...new Set(s)].sort((a,b)=>a-b);let low=0;u.forEach((m,i)=>{let p=pos(m);while(p<-3){p+=7;low=1}const x=cx+(u.length>1?0:0)+(i&&pos(u[i-1])===p-1?gap*1.2:0);g.strokeStyle=WH;for(let k=0;k>=p;k-=2){g.beginPath();g.moveTo(x-gap*1.3,y(k));g.lineTo(x+gap*1.3,y(k));g.stroke()}for(let k=12;k<=p;k+=2){g.beginPath();g.moveTo(x-gap*1.3,y(k));g.lineTo(x+gap*1.3,y(k));g.stroke()}
    g.save();g.translate(x,y(p));g.rotate(-.3);g.scale(1.3,1);dot(0,0,gap*.5,Y);g.restore();const a=[1,6].includes(m%12)?'♯':[3,8,10].includes(m%12)?'♭':'';if(a){g.font=`700 ${gap*1.7}px Arial`;g.fillStyle=Y;g.textAlign='center';g.textBaseline='middle';g.fillText(a,x-gap*1.7,y(p))}});
   if(low)txt('נכתב כאן אוקטבה גבוה יותר',W/2,H*.95,WH,14)}
  else{const ph=live.size&&!still.matches?t*.6:0,e=live.size?1:.55;curve(u=>{let v=0;s.forEach(m=>v+=Math.sin(TAU*(u*f(m)/55-ph*f(m)/220)));return H*.45-v/Math.sqrt(s.length)*H*.25*e/(s.length>1?1.3:1)},Y,3.5,900);if(q===null)txt(s.length>1?'כמה צלילים יחד':f(s[0])<200?'גלים רחבים: צליל נמוך':f(s[0])>450?'גלים צפופים: צליל גבוה':'',W/2,H*.95,WH,14)}},
 lesson:[
  ['נתחיל מהפסנתר. הקלידים השחורים מסודרים בקבוצות של שתיים ושל שלוש. דו הוא הלבן שמשמאל לקבוצה של שתיים. הנה שלושה צלילי דו.',()=>does(),3.5],
  ['שמעתם שהם דומים? המרחק מדו לדו הבא נקרא אוקטבה. בין לבין יש שבעה שמות: דו, רה, מי, פה, סול, לה, סי.',()=>seq([60,62,64,65,67,69,71,72],'p'),4],
  ['אם מנגנים גם את השחורים, יש שנים עשר צעדים שווים. כל צעד כזה הוא חצי טון.',()=>seq([...Array(13)].map((_,i)=>60+i),'p',.28),4.5],
  ['בגיטרה כל סריג הוא חצי טון. הנה המיתר הדק, מהמיתר הפתוח ועד סריג שתים עשרה.',()=>seq([...Array(13)].map((_,i)=>64+i),'g',.28),4.5],
  ['עכשיו אותו צליל בשני הכלים. קודם פסנתר, אחר כך גיטרה. הגובה זהה, והגוון שונה.',()=>same(),3],
  ['אקורד הוא כמה צלילים יחד. זה דו מז׳ור: דו, מי, סול.',()=>{clr();hush();chord('C')},4],
  ['וזה לה מינור. רוב האנשים שומעים אותו כהה יותר.',()=>{clr();hush();chord('Am')},4],
  ['ארבעה אקורדים ברצף, ויש לכם בסיס של הרבה מאוד שירים.',()=>song(),8.5],
  ['עכשיו תורכם. הקישו על הקלידים, או נסו את המשחק.',null,0]]});
}

/* P2 counting */
{
const PAT={'רק פעמות':[4,'X.X.X.X.','........'],'שמיניות':[4,'X.X.X.X.','XXXXXXXX'],'שיר פופ':[4,'X...X...','..X...X.'],'טרסיו 3-3-2':[4,'X.X.X.X.','X..X..X.'],'ואלס':[3,'X.....','..X.X.']};
let b=4,A=[1,0,1,0,1,0,1,0],B=[0,0,0,0,0,0,0,0],bpm=70,tmr=null,nx=0,st=0,cur=-1,nmP='רק פעמות';
function click(t,fr,gn){const c=ctx,o=c.createOscillator(),v=c.createGain();o.type='triangle';o.frequency.setValueAtTime(fr*1.7,t);o.frequency.exponentialRampToValueAtTime(fr,t+.02);v.gain.setValueAtTime(gn,t);v.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(v).connect(master);o.start(t);o.stop(t+.14)}
function tick(){while(nx<ctx.currentTime+.14){const i=st%(b*2),t=nx;if(A[i])click(t,i?190:150,i?.5:.75);if(B[i])click(t,720,.34);setTimeout(()=>{if(tmr)cur=i,mark()},Math.max(0,(t-ctx.currentTime)*1000));nx+=30/bpm;st++}}
function start(){if(tmr)return;ac();nx=ctx.currentTime+.08;st=0;tmr=setInterval(tick,25);$('#stop').hidden=!$('#lesson').hidden;ui()}
const quiet=()=>{clearInterval(tmr);tmr=null;cur=-1;ui()};
function load(n){nmP=n;const[x,p,q]=PAT[n];b=x;A=[...p].map(c=>+(c==='X'));B=[...q].map(c=>+(c==='X'));st=0;grid();ui()}
const lab=i=>i%2?'ו':String(i/2+1);
function grid(){const r=$('#cg');if(!r)return;r.style.setProperty('--n',b*2);r.innerHTML=[...Array(b*2)].map((_,i)=>`<b>${lab(i)}</b>`).join('')+[A,B].map((R,k)=>R.map((v,i)=>`<button data-k="${k}" data-i="${i}" aria-pressed="${!!v}" aria-label="${k?'יד':'רגל'}, ${lab(i)}"></button>`).join('')).join('');
 $$('#cg button').forEach(e=>e.onclick=()=>{const R=+e.dataset.k?B:A;R[e.dataset.i]^=1;nmP='';grid();ui()})}
function mark(){$$('#cg b').forEach((e,i)=>e.classList.toggle('now',i===cur))}
function ui(){if(!$('#cgo'))return;$('#cgo').textContent=tmr?'עצור':'הפעל';$('#cb').value=bpm;$$('#cp button').forEach(x=>x.setAttribute('aria-pressed',x.textContent===nmP));mark();read([[bpm,'פעמות בדקה'],[`<span dir="ltr">${b}/4</span>`,'המשקל'],[fmt(60/bpm,2),'שניות לכל פעמה']])}
const set=(n,v)=>{load(n);bpm=v;ui();start()};
V.push({id:'count',tab:'ספירה',title:'לספור זמן, עם יד ורגל',text:'השורה העליונה היא הרגל, על הפעמה. התחתונה היא היד. הקישו על משבצת כדי להוסיף הקשה או להסיר אותה.',alt:'ספירת הפעמות בתיבה',
 html:()=>`<div class="row"><button class="go" id="cgo"></button></div><div id="cg" dir="ltr"></div><div class="row" id="cp">${Object.keys(PAT).map(n=>`<button>${n}</button>`).join('')}</div><label for="cb">מהירות<input type="range" id="cb" min="40" max="160"></label>
 <p class="note"><b>נסו:</b> הפעילו "שמיניות", ספרו בקול "אחת ו שתיים ו", והקישו עם הרגל רק על המספרים. כשזה יושב, כבו משבצת אחת של היד ושמרו על הספירה.</p>`,
 init(){grid();$('#cgo').onclick=()=>tmr?stopAll():start();$$('#cp button').forEach(x=>x.onclick=()=>load(x.textContent));$('#cb').oninput=e=>{bpm=+e.target.value;ui()};ui()},quiet,
 draw(){const n=b*2,w=W*.88/n,x=i=>W*.06+w*(i+.5);for(let i=0;i<n;i++){const big=i%2===0,hot=i===cur;dot(x(i),H*.5,hot?w*.44:big?w*.3:w*.17,hot?Y:big?'rgba(255,255,255,.55)':F);txt(lab(i),x(i),H*.5,hot?'#10143a':big?'#10143a':WH,hot?Math.min(30,w*.5):Math.min(20,w*.34))}},
 lesson:[
  ['הפעמה היא הדופק של השיר. הנה ארבע פעמות, ואז שוב מההתחלה. כל קבוצה כזאת נקראת תיבה.',()=>set('רק פעמות',70),7.5],
  ['עכשיו היד מחלקת כל פעמה לשניים. סופרים אחת ו, שתיים ו, שלוש ו, ארבע ו. אלה שמיניות.',()=>set('שמיניות',70),8],
  ['בהרבה שירי פופ הרגל מקישה על אחת ועל שלוש, והיד על שתיים ועל ארבע.',()=>set('שיר פופ',92),8],
  ['בוואלס יש רק שלוש פעמות בתיבה.',()=>set('ואלס',120),7],
  ['ואם מאטים? הכול נשאר באותו סדר, ורק המרחקים גדלים. זה כל ההבדל בין מקצב למהירות.',()=>set('שיר פופ',55),8],
  ['עכשיו בנו מקצב משלכם. הקישו על המשבצות בזמן שהוא מתנגן.',()=>set('טרסיו 3-3-2',80),0]]});
}

/* P3 numbers */
{
const ST=[['אוקטבה','2/1',2,1],['קווינטה','3/2',3,2],['קוורטה','4/3',4,3],['טרצה גדולה','5/4',5,4],['אוקטבה למטה','1/2',1,2]];
let path=[],base=110;const gcd=(a,c)=>c?gcd(c,a%c):a;
const prod=()=>{let n=1,d=1;path.forEach(i=>{n*=ST[i][2];d*=ST[i][3];const k=gcd(n,d);n/=k;d/=k});return[n,d]};
const freqs=()=>{let f=base;return[f,...path.map(i=>f*=ST[i][2]/ST[i][3])]};
function add(i,snd=true){const f=freqs().at(-1)*ST[i][2]/ST[i][3];if(f>3600||f<50||path.length>=24){$('#nm').textContent='זה כבר מחוץ לטווח הנוח. בטלו צעד או רדו אוקטבה.';return}path.push(i);if(snd){stopAll();note(f*ST[i][3]/ST[i][2],{d:.7});note(f,{at:.6,d:1.1})}ui()}
function all(){stopAll();const A=freqs(),s=Math.min(.42,7/A.length);A.forEach((f,i)=>note(f,{at:i*s,d:i===A.length-1?1.2:s*1.45}))}
function set(p){path=p;ui()}
function ui(){if(!$('#na'))return;const[n,d]=prod(),F_=freqs(),c=1200*lg(n/d),near=Math.round(c/1200),off=c-near*1200;
 $('#nl').innerHTML=F_.length<2?'הצליל הראשון הוא לה, 110 הרץ. בחרו צעד.':`<span dir="ltr" style="display:inline-block">${F_.slice(-4).map((f,k,a)=>k?`→ <small>×${ST[path[path.length-a.length+k]][1]}</small> → ${fmt(f)}`:fmt(f)).join(' ')}</span>`;
 const m=$('#nm');m.textContent=path.length&&c&&Math.abs(off)<.01?near<0?`ירדתם בדיוק ${near===-1?'אוקטבה אחת':-near+' אוקטבות'}.`:`הגעתם בדיוק ${near===1?'לאוקטבה אחת':'ל־'+near+' אוקטבות'} מעל ההתחלה.`:path.length&&near&&Math.abs(off)<30?`כמעט אוקטבה, בהפרש של ${fmt(Math.abs(off))} סנט. זו קומה.`:path.length&&!c?'חזרתם בדיוק לצליל הראשון.':path.length&&!near&&Math.abs(off)<30?`כמעט חזרתם להתחלה, בהפרש של ${fmt(Math.abs(off))} סנט. זו הקומה הפיתגורית.`:'';
 $('#nu').disabled=!path.length;read([[fmt(F_.at(-1))+' Hz','התדר עכשיו'],[`<span dir="ltr">${n>1e6?'…':n+':'+d}</span>`,'היחס להתחלה'],[fmt(c/100,2),'חצאי טונים']])}
V.push({id:'numbers',tab:'מספרים',title:'כל צעד במוזיקה הוא כפל',text:'מתחילים מהצליל לה, 110 הרץ. כל לחיצה כופלת את התדר. בתמונה, הקו העליון מראה הרץ והתחתון מראה מה שהאוזן שומעת.',alt:'שני קווים: התדרים בהרץ ובצעדים שהאוזן שומעת',
 html:()=>`<div class="opts" id="na">${ST.map(s=>`<button>${s[0]} <span dir="ltr">× ${s[1]}</span></button>`).join('')}</div><p id="nl" style="font-size:19px;font-weight:600;min-height:1.6em"></p><p id="nm" class="ok" aria-live="polite" style="min-height:1.6em"></p><div class="row"><button class="go" id="np">נגן את כל הצעדים</button><button id="nu">בטל צעד</button><button id="nr">מההתחלה</button></div>
 <p class="note"><b>נסו:</b> הגיעו בדיוק לאוקטבה בשני צעדים שאינם אוקטבה. ואתגר: 12 קווינטות, וכמה ירידות באוקטבה שתרצו בדרך. האם אפשר לחזור בדיוק להתחלה?</p>`,
 init(){$$('#na button').forEach((e,i)=>e.onclick=()=>add(i));$('#np').onclick=all;$('#nu').onclick=()=>{path.pop();ui()};$('#nr').onclick=()=>{stopAll();set([])};ui()},quiet(){},
 draw(){const F_=freqs(),hi=Math.max(880,...F_),top_=Math.max(3,...F_.map(x=>lg(x/base))),lo=Math.min(0,...F_.map(x=>lg(x/base))),x1=f=>W*.05+f/hi*W*.88,x2=f=>W*.05+(lg(f/base)-lo)/(top_-lo)*W*.88,ya=H*.3,yb=H*.74;
  g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;[ya,yb].forEach(y=>{g.beginPath();g.moveTo(W*.03,y);g.lineTo(W*.97,y);g.stroke()});for(let k=Math.ceil(lo);k<=top_;k++){const x=x2(base*2**k);g.strokeStyle=F;g.beginPath();g.moveTo(x,yb-12);g.lineTo(x,yb+12);g.stroke()}
  F_.forEach((f,i)=>{const l=i===F_.length-1;g.strokeStyle=l?Y:F;g.lineWidth=l?3:1.5;g.beginPath();g.moveTo(x1(f),ya);g.lineTo(x2(f),yb);g.stroke();dot(x1(f),ya,l?9:5,l?Y:WH);dot(x2(f),yb,l?9:5,l?Y:WH)});txt('הרץ',W*.95,H*.14,WH,14);txt(fmt(F_.at(-1)),Math.min(W*.9,Math.max(W*.1,x1(F_.at(-1)))),H*.16,Y,17);txt('האוזן: כל קו קטן הוא אוקטבה',W/2,H*.93,WH,14)},
 lesson:[
  ['מתחילים מצליל לה, שרועד מאה ועשר פעמים בשנייה. נכפול בשתיים. קיבלנו אוקטבה.',()=>{set([]);add(0)},3],
  ['ועוד אוקטבה. בהרץ הקפיצה גדולה פי שניים מהקודמת. באוזן היא נשמעת בדיוק אותו דבר.',()=>add(0),3],
  ['מתחילים מחדש. הפעם נכפול בשלושה חצאים, כלומר באחת וחצי. זו קווינטה.',()=>{set([]);add(1)},3],
  ['מכאן נכפול בארבעה שלישים. זו קוורטה. ולאן הגענו? בדיוק לאוקטבה.',()=>add(2),3.5],
  ['כי שלושה חצאים כפול ארבעה שלישים הם שתיים. לחבר שני מרווחים זה לכפול שני יחסים.',()=>all(),2.5],
  ['לסיום, שתים עשרה קווינטות, עם ירידות באוקטבה כדי להישאר בטווח. שימו לב מה כתוב מתחת לצעדים.',()=>{set([1,1,4,1,1,4,1,1,4,1,4,1,1,4,1,1,4,1,4]);all()},8.5],
  ['כמעט חזרנו להתחלה, אבל לא בדיוק. הפער הקטן הזה הוא הנושא של יחידה שלוש.',null,0]]});
}

/* 1 overtones */
{
const names=['יסוד','אוקטבה','קווינטה','2 אוקטבות','טרצה','קווינטה','ספטימה','3 אוקטבות'];
const sets={'צליל טהור':[1,0,0,0,0,0,0,0],'דמוי חליל':[1,.3,.1,.04,0,0,0,0],'דמוי קלרינט':[1,.04,.6,.05,.4,.04,.25,.03],'דמוי מיתר':[1,.5,.33,.25,.2,.17,.14,.12],'בלי היסוד':[0,.8,.7,.6,.5,.45,.4,.35]};
let amp=[...sets['דמוי מיתר']],f=220,on=null;
const nrm=()=>.3/Math.max(1,amp.reduce((a,b)=>a+b,0));
function start(){if(on)return;on=amp.map((a,i)=>note(f*(i+1),{d:0,g:a*nrm(),type:'sine'}));ui()}
function quiet(){on=null;ui()}
function push(){if(on)on.forEach((h,i)=>{h.v.gain.cancelScheduledValues(ctx.currentTime);h.v.gain.setTargetAtTime(amp[i]*nrm(),ctx.currentTime,.03);glide(h,f*(i+1))});ui()}
function ui(){const b=$('#otgo');if(!b)return;b.textContent=on?'עצור':'השמע';amp.forEach((a,i)=>{const e=$('#h'+i);if(+e.value!==Math.round(a*100))e.value=Math.round(a*100)});
  $$('#otsets button').forEach(b=>b.setAttribute('aria-pressed',sets[b.textContent].join()===amp.join()));
  read([[fmt(f,0)+' Hz','תדר היסוד'],[amp.filter(a=>a>.02).length,'צלילים פעילים'],[amp[0]>.02?'קיים':'חסר','צליל היסוד']])}
const preset=n=>{amp=[...sets[n]];push()};
V.push({id:'overtones',grp:'ניסויים',tab:'צלילים עיליים',title:'בנו צליל מהחלקים שלו',
 text:'כל צליל של כלי נגינה הוא ערימה של תדרים. הזיזו את המחוונים ושמעו איך אותו תו משנה גוון.',
 alt:'גל הצליל המורכב בצהוב, והרכיבים שלו בלבן חיוור',
 html:()=>`<div class="row"><button class="go" id="otgo">השמע</button></div><div class="row" id="otsets">${Object.keys(sets).map(n=>`<button>${n}</button>`).join('')}</div>
 <div class="bars">${names.map((n,i)=>`<label for="h${i}"><span>${i+1}. ${n}</span><input type="range" id="h${i}" min="0" max="100"></label>`).join('')}</div>
 <label for="f0">גובה היסוד<input type="range" id="f0" min="110" max="440" value="${f}"></label>
 <p class="note"><b>נסו:</b> בחרו "בלי היסוד". המחוון הראשון מאופס, ובכל זאת רוב האנשים שומעים את אותו גובה. המוח משלים את היסוד מתוך המרווח הקבוע בין שאר הצלילים.</p>`,
 init(){$('#otgo').onclick=()=>on?stopAll():start();$$('#otsets button').forEach(b=>b.onclick=()=>{preset(b.textContent);start()});
  names.forEach((_,i)=>$('#h'+i).oninput=e=>{amp[i]=e.target.value/100;push()});$('#f0').oninput=e=>{f=+e.target.value;push()};ui()},
 quiet,
 draw(t){const ph=on&&!still.matches?t*1.2:0,m=H/2,s=Math.max(.6,amp.reduce((a,b)=>a+b,0));
  amp.forEach((a,i)=>{if(a>.02)curve(u=>m-Math.sin(TAU*((i+1)*(u*2.5)-ph*(i+1)))*a*H*.28,F,1.2)});
  curve(u=>{let y=0;amp.forEach((a,i)=>y+=a*Math.sin(TAU*((i+1)*(u*2.5)-ph*(i+1))));return m-y/s*H*.45},Y,4,500)},
 lesson:[
  ['נתחיל מצליל טהור, תדר אחד בלבד. הקשיבו כמה הוא חלק ופשוט.',()=>{preset('צליל טהור');start()},4],
  ['עכשיו נוסיף לו כפולות של אותו תדר. הגובה לא משתנה, אבל הצליל נעשה עשיר יותר.',()=>{preset('דמוי מיתר');start()},4],
  ['אם מחזקים בעיקר את הכפולות האי־זוגיות, מתקבל גוון חלול, דומה לקלרינט.',()=>{preset('דמוי קלרינט');start()},4],
  ['והנה הפתעה. נמחק את תדר היסוד לגמרי ונשאיר רק את הכפולות. האם הגובה השתנה?',()=>{preset('בלי היסוד');start()},5],
  ['רוב האנשים שומעים את אותו גובה. המוח מזהה את הדפוס ומשלים את מה שחסר.',()=>stopAll(),.5],
  ['גם אסטרונומים מפרקים אור של כוכבים לתדרים, וכך יודעים ממה הכוכב עשוי. עכשיו תורכם להזיז את המחוונים.',null,0]]});
}

/* 2 intervals and beats */
{
const base=220;let s=7,pure=true,det=0,on=null;
const ratio=()=>(pure?IV[s][2]/IV[s][3]:et(s))*2**(det/1200);
const beat=()=>Math.abs(IV[s][3]*base*ratio()-IV[s][2]*base);
function start(){if(!on)on=[note(base,{d:0,g:.14}),note(base*ratio(),{d:0,g:.14})];ui()}
const quiet=()=>{on=null;ui()};
function push(){if(on)glide(on[1],base*ratio());ui()}
function ui(){if(!$('#ivgo'))return;$('#ivgo').textContent=on?'עצור':'החזק את שני הצלילים';$$('#ivs button').forEach((b,i)=>b.setAttribute('aria-pressed',i+1===s));
 $('#pu').setAttribute('aria-pressed',pure);$('#eq').setAttribute('aria-pressed',!pure);$('#det').value=det;
 const c=1200*lg(ratio());read([[fmt(base*ratio())+' Hz','מעל 220 Hz'],[`<span dir="ltr">${IV[s][2]}:${IV[s][3]}</span>`,'היחס הטהור'],[fmt(c),'סנטים'],[fmt(beat()),'פעימות בשנייה']])}
const set=(a,b,d=0)=>{s=a;pure=b;det=d;push()};
let ph=0,last=0;
V.push({id:'intervals',tab:'מרווחים',title:'יחסים שאפשר לשמוע ולראות',
 text:'הצורה על המסך היא המרווח עצמו. יחס טהור נותן צורה עומדת. סטייה קטנה גורמת לה להסתובב, ואז שומעים פעימות.',
 alt:'עקומה סגורה שמציגה את היחס בין שני הצלילים',
 html:()=>`<div class="row"><button class="go" id="ivgo"></button><button id="ivm">נגן בזה אחר זה</button></div>
 <div class="row"><button id="pu">כוונון טהור</button><button id="eq">כוונון של פסנתר</button></div>
 <div class="opts" id="ivs">${IV.slice(1).map(v=>`<button>${v[1]}</button>`).join('')}</div>
 <label for="det">סטייה עדינה, עד 40 סנט לכל צד<input type="range" id="det" min="-40" max="40" value="0"></label>
 <p class="note"><b>נסו:</b> החזיקו טרצה גדולה ועברו בין שני הכוונונים. בפסנתר היא רחבה מהטהורה בכמעט 14 סנט, ושומעים כתשע פעימות בשנייה.</p>`,
 init(){$('#ivgo').onclick=()=>on?stopAll():start();$('#ivm').onclick=()=>{stopAll();note(base,{d:.9});note(base*ratio(),{at:.8,d:1.2})};
  $$('#ivs button').forEach((b,i)=>b.onclick=()=>{set(i+1,pure,det);if(!on)duo(base,s,'together',pure)});$('#pu').onclick=()=>set(s,true);$('#eq').onclick=()=>set(s,false);$('#det').oninput=e=>{det=+e.target.value;push()};ui()},
 quiet,
 draw(t){const [,,a,b]=IV[s],dt=Math.min(.05,t-last);last=t;ph+=TAU*Math.max(-5,Math.min(5,b*base*ratio()-a*base))/b*dt*(still.matches?0:1);
  const R=Math.min(W*.4,H*.44),n=Math.min(2400,60*a*b);g.beginPath();for(let i=0;i<=n;i++){const q=TAU*i/n,x=W/2+R*1.25*Math.sin(b*q),y=H/2-R*Math.sin(a*q+ph+.6);i?g.lineTo(x,y):g.moveTo(x,y)}
  g.strokeStyle=Y;g.lineWidth=a*b>100?1.2:3.5;g.stroke()},
 lesson:[
  ['שני צלילים ביחס של שלוש לשתיים. זו קווינטה טהורה. שימו לב שהצורה על המסך עומדת במקום.',()=>{set(7,true);start()},4],
  ['עכשיו נזיז צליל אחד בעשרה סנט בלבד, עשירית של חצי טון. הצורה מסתובבת, והצליל מתחיל לרעוד.',()=>{set(7,true,10);start()},5],
  ['הרעד הזה הוא פעימות. ככל שהסטייה קטנה יותר, הפעימות איטיות יותר. כך מכוונים כלי בלי מכשיר.',()=>{set(7,true,3);start()},5],
  ['הנה טרצה גדולה טהורה, ביחס חמש לארבע.',()=>{set(4,true);start()},4],
  ['ואותה טרצה בכוונון של פסנתר. היא רחבה מעט מדי, וזה המחיר של היכולת לנגן בכל סולם.',()=>{set(4,false);start()},5],
  ['עכשיו אתם. בחרו מרווח, הזיזו את הסטייה, ונסו לעצור את הצורה רק לפי השמיעה.',()=>{stopAll();set(7,true,0)},0]]});
}

/* 3 modes */
{
const M=[['לידי',[0,2,4,6,7,9,11]],['מז׳ור',[0,2,4,5,7,9,11]],['מיקסולידי',[0,2,4,5,7,9,10]],['דורי',[0,2,3,5,7,9,10]],['מינור טבעי',[0,2,3,5,7,8,10]],['פריגי',[0,1,3,5,7,8,10]],['לוקרי',[0,1,3,5,6,8,10]]];
let m=1,drone=null,hit=-1,hitT=0,tm=[];
const notes=()=>[...M[m][1],12];
const nm=s=>m===0&&s===6?'פה♯':s===6?'סול♭':s===1?'רה♭':NN[s%12];
function pick(i){m=i;ui()}
function tap(s){note(C4*et(s),{d:1});hit=s%12;hitT=performance.now()}
const hush=()=>[...live].forEach(h=>drone?.includes(h)||h.stop());
function run(){clear();hush();notes().forEach((s,i)=>{note(C4*et(s),{at:i*.32,d:i===7?1.2:.45});tm.push(setTimeout(()=>{hit=s%12;hitT=performance.now()},i*320+30))})}
const clear=()=>{tm.forEach(clearTimeout);tm=[]};
function dr(x){if(x&&!drone)drone=[note(C4/2,{d:0,g:.09}),note(C4/2*1.5,{d:0,g:.05})];else if(!x&&drone){drone.forEach(h=>h.stop());drone=null}ui()}
const quiet=()=>{drone=null;clear();ui()};
function ui(){if(!$('#mdr'))return;$('#mdr').setAttribute('aria-pressed',!!drone);$$('#mds button').forEach((b,i)=>b.setAttribute('aria-pressed',i===m));
 $('#mk').innerHTML=notes().map(s=>`<button data-s="${s}">${nm(s)}</button>`).join('');$$('#mk button').forEach(b=>b.onpointerdown=()=>tap(+b.dataset.s));$$('#mk button').forEach(b=>b.onclick=e=>{if(!e.detail)tap(+b.dataset.s)});
 const n=notes();read([[M[m][0],'המודוס'],[`<span dir="ltr">${n.slice(1).map((v,i)=>v-n[i]).join('-')}</span>`,'צעדים בחצאי טונים']])}
V.push({id:'modes',tab:'מודוסים',title:'שבעה צלילים, שבעה צבעים',
 text:'המודוסים מסודרים מהבהיר לכהה. בין כל שני שכנים משתנה צליל אחד בלבד, והמצולע על השעון מראה איזה.',
 alt:'שעון של 12 צלילים ועליו מצולע של המודוס הנבחר',
 html:()=>`<div class="opts" id="mds">${M.map(x=>`<button>${x[0]}</button>`).join('')}</div><div class="row"><button class="go" id="mgo">נגן את הסולם</button><button id="mdr">צליל דו קבוע ברקע</button></div><div class="keys" id="mk"></div>
 <p class="note"><b>נסו:</b> הפעילו צליל קבוע ברקע ואלתרו על המקשים דקה אחת. אחר כך עברו למודוס הבא בלי לעצור, וחפשו את הצליל ששינה את האווירה.</p>`,
 init(){$$('#mds button').forEach((b,i)=>b.onclick=()=>{pick(i);run()});$('#mgo').onclick=run;$('#mdr').onclick=()=>dr(!drone);ui()},quiet,
 draw(){const R=H*.4,cx=W/2,cy=H/2,p=s=>[cx+R*Math.sin(TAU*s/12),cy-R*Math.cos(TAU*s/12)];
  g.beginPath();M[m][1].forEach((s,i)=>{const[x,y]=p(s);i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath();g.fillStyle='rgba(255,208,46,.2)';g.fill();g.strokeStyle=Y;g.lineWidth=3;g.stroke();
  const on=performance.now()-hitT<350;for(let s=0;s<12;s++){const[x,y]=p(s),has=M[m][1].includes(s);dot(x,y,has?(on&&hit===s?17:13):5,has?(on&&hit===s?WH:Y):F);if(has)txt(nm(s),x,y,'#10143a',11.5)}},
 lesson:[
  ['זה הסולם המז׳ורי. על השעון רואים שבע נקודות מתוך שתים־עשרה.',()=>{pick(1);run()},4],
  ['נוריד רק את הצליל השביעי בחצי טון. קיבלנו מיקסולידי, צבע שמוכר מרוק ומבלוז.',()=>{pick(2);run()},4],
  ['נוריד גם את השלישי. עכשיו אנחנו בדורי, והאווירה כבר מינורית.',()=>{pick(3);run()},4],
  ['ועוד אחד, השישי. זה המינור הטבעי.',()=>{pick(4);run()},4],
  ['ואם מורידים גם את השני, מתקבל פריגי, שמזכיר פלמנקו.',()=>{pick(5);run()},4],
  ['בכל פעם זז צליל אחד בלבד. עכשיו הפעילו צליל קבוע ברקע ואלתרו.',()=>{pick(3);dr(true)},0]]});
}

/* 4 rhythm to pitch */
{
const R=[[3,2,'קווינטה'],[4,3,'קוורטה'],[5,4,'טרצה גדולה'],[2,1,'אוקטבה']];let r=0,x=0,on=null,ph=0,last=0,hp;
const c=()=>2**x;
function start(){if(on)return;const k=ac();hp=k.createBiquadFilter();hp.type='highpass';hp.frequency.value=90;hp.connect(master);
 on=[0,1].map(i=>{const h=note(R[r][i]*c(),{d:0,g:lev(),type:'sawtooth'});h.v.disconnect();h.v.connect(hp);return h});ph=0;ui()}
const lev=()=>x<4?.5:.5-.34*(x-4)/4;
const quiet=()=>{on=null;ui()};
function push(){if(on)on.forEach((h,i)=>{glide(h,R[r][i]*c());h.v.gain.cancelScheduledValues(ctx.currentTime);h.v.gain.setTargetAtTime(lev(),ctx.currentTime,.03)});ui()}
function ui(){if(!$('#rgo'))return;$('#rgo').textContent=on?'עצור':'הפעל';$('#rx').value=x;$$('#rs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===r));
 const lo=R[r][1]*c(),hi=R[r][0]*c();read([[`${fmt(lo)} ו־${fmt(hi)}`,'הקשות בשנייה'],[lo<14?'מקצב':hi<28?'אזור הגבול':R[r][2],'מה האוזן שומעת']])}
const go=(a,b)=>{r=a;x=b;push()};let an;
function sweep(to,sec){cancelAnimationFrame(an);const a=x,t0=performance.now();const f=()=>{const u=Math.min(1,(performance.now()-t0)/sec/1000);x=a+(to-a)*u;push();if(u<1&&on)an=requestAnimationFrame(f)};f()}
V.push({id:'rhythm',tab:'מקצב וצליל',title:'האיצו מקצב עד שהוא הופך למרווח',
 text:'שתי ידיים מקישות ביחס קבוע. כשמאיצים את שתיהן יחד, ההקשות מתחברות לצליל, והיחס ביניהן נשמע כמרווח.',
 alt:'שני מעגלים של הקשות שמסתובבים ביחס קבוע',
 html:()=>`<div class="row"><button class="go" id="rgo"></button><button id="rsw">האץ לאט</button></div><div class="row" id="rs">${R.map(q=>`<button><span dir="ltr">${q[0]}:${q[1]}</span></button>`).join('')}</div>
 <label for="rx">מהירות<input type="range" id="rx" min="0" max="8" step="0.01" value="0"></label>
 <p class="note"><b>נסו:</b> עצרו סביב 20 הקשות בשנייה. זה הגבול שבו רוב האנשים מפסיקים לשמוע הקשות ומתחילים לשמוע צליל נמוך.</p>`,
 init(){$('#rgo').onclick=()=>on?stopAll():start();$('#rsw').onclick=()=>{x=0;start();push();sweep(7,12)};$$('#rs button').forEach((b,i)=>b.onclick=()=>{r=i;push()});$('#rx').oninput=e=>{cancelAnimationFrame(an);x=+e.target.value;push()};ui()},quiet,
 draw(t){const dt=Math.min(.05,t-last);last=t;const slow=c()<3;if(on)ph+=dt*c();
  const q=slow?ph%1:0;[0,1].forEach(i=>{const y=H*(i?.7:.3),n=R[r][i],col=i?WH:Y,x0=W*.06,x1=W*.94;
   if(slow){g.strokeStyle=F;g.lineWidth=2;g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();
    for(let k=0;k<n;k++){const u=k/n,near=on&&((q-u+1)%1)<.09;dot(x0+(x1-x0)*u,y,near?17:10,col)}}
   else{const cyc=Math.min(14,1.2*c()/3);curve(u=>y-(((u*n*cyc)%1)-.5)*H*.24,col,2.5,Math.min(1600,W*2),x0,x1)}});
  if(slow&&on){const X=W*.06+W*.88*q;g.strokeStyle=WH;g.lineWidth=2;g.beginPath();g.moveTo(X,H*.1);g.lineTo(X,H*.9);g.stroke()}},
 lesson:[
  ['יד אחת מקישה שלוש פעמים בזמן שהשנייה מקישה פעמיים. זה מקצב של שלוש מול שתיים.',()=>{go(0,0);start()},5],
  ['עכשיו נאיץ את שתי הידיים יחד, בלי לשנות את היחס. הקשיבו לרגע שבו ההקשות הופכות לצליל.',()=>{go(0,0);start();sweep(7,12)},13.5],
  ['הגענו למאתיים חמישים ושש ושלוש מאות שמונים וארבע פעמים בשנייה. המקצב הפך לקווינטה.',()=>{go(0,7);start()},3],
  ['ארבע מול שלוש נותן קוורטה.',()=>{go(1,6.6);start()},3],
  ['מקצב ומרווח הם אותו יחס, במהירות אחרת. נסו עכשיו למצוא בעצמכם את נקודת המעבר.',()=>{stopAll();go(0,0)},0]]});
}

/* 5 resonance */
{
let dr=1,z=.06,cp=true,on=false,tone=null,X=0,Vv=0,th=0,last=0,env=0;
const resp=r=>1/Math.sqrt((1-r*r)**2+(2*z*r)**2);
function start(){if(on)return;on=true;X=Vv=th=env=0;tone=note(330,{d:0,g:.0001});ui()}
const quiet=()=>{on=false;tone=null;ui()};
function ui(){if(!$('#sgo'))return;$('#sgo').textContent=on?'עצור':'התחל לדחוף';$('#sd').value=dr;$('#sz').value=z;$('#sc').setAttribute('aria-pressed',cp);$('#sc').textContent=cp?'מחובר':'מנותק';
 read([[fmt(dr,2),'תדר הדחיפה ביחס לתדר הטבעי'],[cp?'פי '+fmt(resp(dr)):'0','עוצמת התגובה']])}
const set=(a,b,c)=>{dr=a;z=b;cp=c;ui()};
V.push({id:'resonance',tab:'תהודה',title:'מתי דחיפה קטנה מצטברת',
 text:'הכדור הוא כל דבר שיכול לרעוד: מיתר, נדנדה, חדר. הצליל מתחזק ככל שהתנודה שלו גדלה.',
 alt:'קפיץ עם כדור מתנדנד ולצידו עקומת התגובה לפי תדר הדחיפה',
 html:()=>`<div class="row"><button class="go" id="sgo"></button><button id="sc"></button></div>
 <label for="sd">תדר הדחיפה<input type="range" id="sd" min="0.3" max="1.9" step="0.01"></label><label for="sz">ריסון, כמה מהר האנרגיה הולכת לאיבוד<input type="range" id="sz" min="0.03" max="0.5" step="0.01"></label>
 <p class="note"><b>נסו:</b> כוונו את הדחיפה בדיוק ל־1, ואז לחצו על "מחובר" כדי לנתק. התדר עדיין זהה, אבל אין מה שיעביר אנרגיה. זה התנאי שחסר ברוב הטענות על "להיות על אותו תדר".</p>`,
 init(){$('#sgo').onclick=()=>on?stopAll():start();$('#sc').onclick=()=>{cp=!cp;ui()};$('#sd').oninput=e=>{dr=+e.target.value;ui()};$('#sz').oninput=e=>{z=+e.target.value;ui()};ui()},quiet,
 draw(t){let dt=Math.min(.05,t-last);last=t;const w0=TAU*.9;if(on)for(let i=0;i<5;i++){const h=dt/5;th+=w0*dr*h;const a=-w0*w0*X-2*z*w0*Vv+(cp?w0*w0*Math.cos(th):0);Vv+=a*h;X+=Vv*h}
  env=Math.max(Math.abs(X),env*Math.exp(-dt*1.5));if(tone&&ctx)tone.v.gain.setTargetAtTime(Math.min(.3,env*.032),ctx.currentTime,.06);
  const bx=W*.16,rest=H*.5,k=H*.38/17,y=rest-Math.max(-H*.4,Math.min(H*.4,X*k)),py=H*.08+(on?Math.cos(th)*H*.03:0);
  g.strokeStyle=cp?WH:F;g.lineWidth=2.5;g.beginPath();g.moveTo(bx,py);const n=12;for(let i=1;i<n;i++)g.lineTo(bx+(i%2?13:-13),py+(cp?(y-18-py):(H*.12))*i/n);g.lineTo(bx,cp?y-18:py+H*.13);g.stroke();
  g.fillStyle=WH;g.fillRect(bx-26,py-7,52,7);dot(bx,y,19,Y);
  const x0=W*.36,x1=W*.97,yb=H*.86,yt=H*.1,mx=17,Xr=r=>x0+(r-.3)/1.6*(x1-x0),Yr=v=>yb-Math.min(1,v/mx)*(yb-yt);
  g.strokeStyle=F;g.lineWidth=1.5;g.beginPath();g.moveTo(x0,yb);g.lineTo(x1,yb);g.moveTo(Xr(1),yb);g.lineTo(Xr(1),yt);g.stroke();
  curve(u=>Yr(cp?resp(.3+1.6*u):0),WH,2.5,240,x0,x1);dot(Xr(dr),Yr(cp?resp(dr):0),8,Y);txt('התדר הטבעי',Xr(1),yb+15,WH,13)},
 lesson:[
  ['נדחוף את הכדור לאט מדי ביחס לקצב הטבעי שלו. הוא זז, אבל מעט.',()=>{set(.5,.06,true);start()},5],
  ['עכשיו נדחוף בדיוק בקצב שלו. כל דחיפה קטנה, אבל הן מצטברות.',()=>{set(1,.06,true);start()},7],
  ['נגדיל את הריסון. אותו תדר, אבל האנרגיה הולכת לאיבוד והתגובה קטנה.',()=>{set(1,.35,true)},6],
  ['ועכשיו העיקר. נחזיר ריסון נמוך, נשאיר את התדר מושלם, וננתק את החיבור.',()=>{set(1,.06,false)},6],
  ['לא קורה כלום. תהודה צריכה התאמה, חיבור וריסון נמוך, שלושתם יחד.',()=>{stopAll();set(1,.06,true)},0]]});
}

/* 6 universe */
{
const PL=[['b',1.5108],['c',2.4219],['d',4.0492],['e',6.1010],['f',9.2075],['g',12.3524],['h',18.7729]],SI=[12,7.5,4.5,3,2,1.5,1];
let real=false,orb=false,t0=0,ring={},mode='p',chT=-9,last=0,clock=0,ch=null;
const fq=i=>C4/2*(real?PL[6][1]/PL[i][1]:SI[i]);const DAY=.62;
function chord(){mode='p';[...PL.keys()].reverse().forEach((i,k)=>{note(fq(i),{at:k*.38,d:5.2-k*.38,g:.11});setTimeout(()=>ring[i]=performance.now(),k*380)});ui()}
function start(){mode='p';ac();orb=true;clock=0;ui();$('#stop').hidden=!$('#lesson').hidden}
const quiet=()=>{orb=false;if(ch){ch=null}ui()};
/* inspiral: f = 134 Hz (1.21/Mc)^(5/8) (1/tau)^(3/8), Mc about 30 solar masses */
const ft=tau=>134*(1.21/30)**.625*tau**-.375;
function chirp(k){mode='g';const c=ac(),sr=c.sampleRate,dur=.75,N=Math.floor(sr*(dur+.12)),b=c.createBuffer(1,N,sr),d=b.getChannelData(0);let p=0;const end=.00092;
 for(let i=0;i<N;i++){const t=i/sr,tau=dur-t+end,f=tau>end?Math.min(250,ft(tau)):250;p+=TAU*f*k/sr;const a=tau>end?(f/250)**.667:Math.exp(-(t-dur)/.012);d[i]=Math.sin(p)*a*Math.min(1,t/.05)*.8}
 stopAll();mode='g';for(let r=0;r<3;r++){const s=c.createBufferSource(),v=c.createGain();s.buffer=b;v.gain.value=.7;s.connect(v).connect(master);s.start(c.currentTime+.05+r*1.5);track({src:s,v,stop(){try{s.stop()}catch{}}});}
 chT=performance.now();ui()}
function ui(){if(!$('#uo'))return;$('#uo').textContent=orb?'עצור הקפות':'הפעל הקפות';$('#ur').setAttribute('aria-pressed',real);$('#us').setAttribute('aria-pressed',!real);
 read(mode==='p'?[['7','כוכבי לכת'],[real?'מדויק':'מעוגל','יחסי ההקפה'],[real?'פי 12.43':'פי 12','בין המהיר לאיטי']]:[['35 עד 250 Hz','התדר שנמדד'],['כ־0.2 שניות','משך העלייה'],['סימולציה','לפי הנוסחה, לא ההקלטה']])}
V.push({id:'universe',tab:'יקום',title:'אקורד של שבעה כוכבי לכת',
 text:'במערכת TRAPPIST-1 זמני ההקפה קרובים ליחסים פשוטים. כאן כל כוכב לכת מנגן את התדר שלו בכל פעם שהוא חוצה את הקו.',
 alt:'מסלולי שבעת כוכבי הלכת של TRAPPIST-1, או גל הכבידה שעולה בתדר',
 html:()=>`<div class="row"><button class="go" id="uo"></button><button id="uc">נגן כאקורד</button></div><div class="row"><button id="us">יחסים פשוטים</button><button id="ur">יחסים מדודים</button></div>
 <div class="note"><h2>התנגשות של שני חורים שחורים</h2><p>גל הכבידה GW150914 עלה מ־35 ל־250 הרץ. הוא לא היה קול, אבל התדר שלו בתחום השמיעה. זו סימולציה לפי הנוסחה הפיזיקלית.</p><div class="row"><button class="go" id="u1">בתדר המקורי</button><button id="u4">גבוה בשתי אוקטבות</button></div><p class="small" style="margin-top:10px">ברמקול של טלפון התדר המקורי כמעט לא נשמע. באוזניות כן. להקלטות האמיתיות: <a href="https://gwosc.org/audio" style="color:var(--act)">gwosc.org/audio</a></p></div>`,
 init(){$('#uo').onclick=()=>orb?stopAll():(stopAll(),start());$('#uc').onclick=()=>{stopAll();chord()};$('#us').onclick=()=>{real=false;ui()};$('#ur').onclick=()=>{real=true;ui()};$('#u1').onclick=()=>chirp(1);$('#u4').onclick=()=>chirp(4);ui()},quiet,
 draw(t){const dt=Math.min(.05,t-last);last=t;
  if(mode==='g'){const e=(performance.now()-chT)/1000,u=(e%1.5)/.87,on=e<4.4,m=H/2,dur=.75;let p=0,lt=0;g.beginPath();const n=1400;for(let i=0;i<=n;i++){const q=i/n*.87,tau=dur-q+.00092,f=tau>.00092?Math.min(250,ft(tau)):250;p+=TAU*f*(q-lt);lt=q;const a=tau>.00092?(f/250)**.667:Math.exp(-(q-dur)/.012),y=m-Math.sin(p)*a*H*.42;i?g.lineTo(W*i/n,y):g.moveTo(0,y)}g.strokeStyle=Y;g.lineWidth=2.5;g.stroke();
   if(on&&u<1){g.strokeStyle=WH;g.lineWidth=2;g.beginPath();g.moveTo(W*u,0);g.lineTo(W*u,H);g.stroke()}return}
  const cx=W/2,cy=H/2,mx=Math.min(W*.47,H*.98),sq=Math.min(1,H*.47/mx);const a0=clock;if(orb)clock+=dt/DAY;
  dot(cx,cy,9,'#ff8a6b');g.strokeStyle=F;g.lineWidth=1.5;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+mx,cy);g.stroke();
  PL.forEach(([n,p],i)=>{const r=mx*(p/PL[6][1])**(2/3),per=real?p:PL[6][1]/SI[i];g.beginPath();g.ellipse(cx,cy,r,r*sq,0,0,TAU);g.strokeStyle=F;g.lineWidth=1.2;g.stroke();
   const c0=Math.floor(a0/per),c1=Math.floor(clock/per);if(orb&&(c1>c0||(a0===0&&clock>0))){note(fq(i),{d:1.1,g:.11});ring[i]=performance.now()}
   const th=-TAU*(clock/per)%TAU,hot=performance.now()-(ring[i]||0)<300;dot(cx+r*Math.cos(th),cy+r*sq*Math.sin(th),hot?11:7,hot?WH:Y)})},
 lesson:[
  ['במערכת TRAPPIST אחת יש שבעה כוכבי לכת. בזמן שהחיצוני מקיף את הכוכב פעם אחת, הבא אחריו פנימה מקיף בערך פעם וחצי.',null,.5],
  ['שלוש לשתיים. זו קווינטה. נמשיך פנימה ונבנה את האקורד כולו, צליל לכל כוכב לכת.',()=>{real=false;chord()},6.5],
  ['עכשיו אותו אקורד לפי היחסים המדודים. הקשיבו: הוא קצת פחות נקי, כי היחסים רק קרובים ליחסים פשוטים.',()=>{real=true;chord()},6.5],
  ['וכך זה נשמע כמקצב, כשכל כוכב לכת מנגן בכל הקפה.',()=>{real=false;stopAll();start()},10],
  ['חשוב לזכור: בחלל אין כאן צליל. תרגמנו תנועה לתדר. היחסים אמיתיים, והצליל הוא בחירה שלנו.',()=>stopAll(),.5],
  ['ולסיום, גל כבידה משני חורים שחורים שהתמזגו, גבוה בשתי אוקטבות מהמקור.',()=>chirp(4),5]]});
}

/* 6b what Kepler listened for: each planet's fastest and slowest angular speed */
{
const PL=[['שבתאי',.0565,9.54,'טרצה גדולה',98,29.457],['צדק',.0489,5.203,'טרצה קטנה',130.8,11.862],['מאדים',.0934,1.524,'קווינטה',196,1.881],['כדור הארץ',.0167,1,'חצי טון',293.7,1],['נוגה',.0068,.723,'חצי טון קטן',349.2,.615],['כוכב חמה',.2056,.387,'אוקטבה וטרצה קטנה',440,.241]];
let k=2,ph=0,h=null,last=0;const R=i=>((1+PL[i][1])/(1-PL[i][1]))**2,sp=(i,a)=>(1+PL[i][1]*Math.cos(a))**2/(1-PL[i][1])**2;
const sing=()=>{stopAll();ph=Math.PI;h=note(PL[k][4],{d:0,g:.16,amps:[1,.35,.2,.1]})};
function ui(){if(!$('#kp'))return;$$('#kp button').forEach((b,i)=>b.setAttribute('aria-pressed',i===k));const a=PL[k][2],T=PL[k][5];$('#kt').innerHTML=`<b>בדקו את החוק השלישי.</b> המרחק מהשמש הוא ${fmt(a,3)}, והשנה נמשכת ${fmt(T,3)} שנות ארץ. מרחק בחזקת 3: <b>${fmt(a**3,3)}</b>. שנה בריבוע: <b>${fmt(T**2,3)}</b>. ${a===1?'':'המספרים קרובים מאוד ולא זהים, כי הנתונים מעוגלים.'}`;read([[PL[k][0],'כוכב הלכת'],[fmt(R(k),3),'היחס בין המהיר לאיטי'],[PL[k][3],'המרווח של קפלר']])}
V.push({id:'kepler',tab:'קפלר',title:'השיר של כל כוכב לכת',text:'כוכב לכת מאיץ כשהוא קרוב לשמש ומאט כשהוא רחוק. קפלר תרגם את המהירות לגובה צליל. ככל שהמסלול פחות עגול, השיר רחב יותר.',alt:'מסלול אליפטי סביב השמש',
 html:()=>`<div class="opts" id="kp">${PL.map(x=>`<button>${x[0]}</button>`).join('')}</div><div class="row"><button class="go" id="ks">השמע את השיר</button></div><p id="kt"></p><p class="note"><b>שימו לב:</b> בציור האליפסה מוגזמת כדי שיהיה אפשר לראות אותה. היחסים בצליל מחושבים לפי המסלולים האמיתיים. את גובה ההתחלה של כל כוכב בחרנו אנחנו.</p>`,
 init(){$$('#kp button').forEach((b,i)=>b.onclick=()=>{k=i;ui();sing()});$('#ks').onclick=()=>h?stopAll():sing();ui()},quiet(){h=null},
 draw(t){const dt=Math.min(.05,t-last);last=t;if(h||!still.matches)ph+=dt*1.15*sp(k,ph);if(h)h.src.frequency.setTargetAtTime(PL[k][4]*sp(k,ph),ctx.currentTime,.03);
  const e=.18+PL[k][1]*2.2,a=Math.min(W*.3,H*.62),b=a*Math.sqrt(1-e*e),cx=W/2+a*e*.5,cy=H/2,r=a*(1-e*e)/(1+e*Math.cos(ph)),s=Math.min(1,H*.42/b);g.strokeStyle=F;g.lineWidth=2;g.beginPath();g.ellipse(cx-a*e*s,cy,a*s,b*s,0,0,TAU);g.stroke();
  for(let i=0;i<12;i++){const q=ph-i*.07*sp(k,ph),rr=a*(1-e*e)/(1+e*Math.cos(q));g.globalAlpha=(1-i/12)*.5;dot(cx+Math.cos(q)*rr*s,cy-Math.sin(q)*rr*s,5,Y)}g.globalAlpha=1;dot(cx,cy,12,WH);dot(cx+Math.cos(ph)*r*s,cy-Math.sin(ph)*r*s,9,Y)},lesson:null});
}

/* 7 blind test */
{
const MEL=[[0,.0,.5],[4,.45,.5],[7,.9,.5],[12,1.35,.9],[9,2.1,.5],[7,2.55,1.2]];
let T=null;const fresh=()=>({n:0,x:Math.random()<.5?0:1,id:null,pf:null,ok:0,like:0,log:[],done:false,heard:[0,0]});
function clip(a){stopAll();const b=a*2**(-9/12);[0,4,7].forEach(s=>note(b/1*et(s)/2,{d:3.9,g:.06}));MEL.forEach(([s,at,d])=>note(b*et(s),{at,d,g:.17}))}
function ui(){const r=$('#bt');if(!r)return;
 if(!T.done){r.innerHTML=`<p class="small">סיבוב ${T.n+1} מתוך 10</p><div class="row"><button class="go" id="ba">קטע א</button><button class="go" id="bb">קטע ב</button></div>
  <div><p><b>איזה קטע נעים לכם יותר?</b></p><div class="row" id="bp"><button>א</button><button>ב</button></div></div><div><p><b>איזה מהם ב־432 הרץ?</b></p><div class="row" id="bi"><button>א</button><button>ב</button></div></div><div class="row"><button id="bn">לסיבוב הבא</button><span class="small" id="bm"></span></div>`;
  const bn=$('#bn'),st=()=>{$$('#bp button').forEach((b,i)=>b.setAttribute('aria-pressed',T.pf===i));$$('#bi button').forEach((b,i)=>b.setAttribute('aria-pressed',T.id===i));bn.disabled=T.pf===null||T.id===null||!T.heard[0]||!T.heard[1];$('#bm').textContent=T.heard[0]&&T.heard[1]?'':'הקשיבו קודם לשני הקטעים'};
  $('#ba').onclick=()=>{T.heard[0]=1;clip(T.x===0?432:440);st()};$('#bb').onclick=()=>{T.heard[1]=1;clip(T.x===1?432:440);st()};
  $$('#bp button').forEach((b,i)=>b.onclick=()=>{T.pf=i;st()});$$('#bi button').forEach((b,i)=>b.onclick=()=>{T.id=i;st()});
  bn.onclick=()=>{stopAll();T.ok+=T.id===T.x;T.like+=T.pf===T.x;T.n++;T.id=T.pf=null;T.heard=[0,0];T.x=Math.random()<.5?0:1;if(T.n===10)T.done=true;ui()};st();
  read([[T.n+' / 10','סיבובים שהושלמו'],['32 סנט','ההפרש בין הכוונונים']]);
 }else{const a=T.ok,l=T.like;
  r.innerHTML=`<p><b>זיהוי:</b> ${a>=9?'שמעתם הבדל באופן עקבי. 432 פשוט נמוך מעט יותר, ואפשר לזהות את זה בהשוואה ישירה.':a<=1?'טעיתם באופן עקבי, וזה אומר ששמעתם הבדל אבל הצמדתם אותו למספר ההפוך. 432 הוא הקטע הנמוך יותר.':'התוצאה מתאימה גם לניחוש. בניחוש גמור מצפים לערך ל־5, וכל תוצאה בין 2 ל־8 שכיחה.'}</p>
  <p><b>העדפה:</b> ${l>=9?'העדפתם את 432 באופן עקבי. זו העדפה אמיתית שלכם, והיא עדיין לא מראה השפעה על הבריאות.':l<=1?'העדפתם את 440 באופן עקבי.':'לא הייתה העדפה עקבית לאחד הכוונונים.'}</p>
  <p class="small">הסיכוי לקבל 9 או 10 בניחוש הוא כ־1%. מבחן של אדם אחד לא מוכיח דבר על אחרים.</p><div class="row"><button class="go" id="br">מבחן חדש</button></div>`;
  $('#br').onclick=()=>{T=fresh();ui()};read([[a+' / 10','זיהויים נכונים של 432'],[l+' / 10','פעמים שהעדפתם 432']])}}
V.push({id:'blind',grp:'תרגול',tab:'432 מול 440',title:'מבחן עיוור: 432 מול 440',
 text:'אותו קטע בשני כוונונים, בסדר אקראי. עשרה סיבובים, ורק בסוף רואים את התוצאה.',
 alt:'שני גלים בתדרים 432 ו־440 והפעימה ביניהם',
 html:()=>`<div id="bt" class="ctl"></div>`,init(){T=T||fresh();ui()},quiet(){},state:()=>T,load:s=>{T=s},
 draw(t){const k=still.matches?0:t*.25;curve(u=>H*.3-Math.sin(TAU*(u*10.8-k))*H*.14,Y,3,400);curve(u=>H*.3-Math.sin(TAU*(u*11-k))*H*.14,WH,1.6,400);curve(u=>H*.74-(Math.sin(TAU*(u*43.2-k*4))+Math.sin(TAU*(u*44-k*4)))*H*.1,Y,2,900)},
 lesson:null});
}

/* 8 ear training */
{
const L=[['התחלה',[12,7,5]],['טרצות',[12,7,5,4,3]],['סקונדות',[7,5,4,3,2,1]],['הכול',[1,2,3,4,5,6,7,8,9,10,11,12]]];
let q=null,done=null,how='both';
const logs=()=>P.ear.log.filter(x=>x[0]===P.ear.lvl).slice(-10);
function ask(){const set=L[P.ear.lvl][1];let s;do s=set[Math.floor(Math.random()*set.length)];while(set.length>3&&q&&s===q.s);q={s,f:196*et(Math.floor(Math.random()*9))};done=null;play();ui()}
const play=()=>{stopAll();duo(q.f,q.s,how)};
function ans(s){if(!q||done!==null)return;done=s;P.ear.log.push([P.ear.lvl,s===q.s?1:0]);P.ear.log=P.ear.log.slice(-200);save();ui()}
function ui(){if(!$('#eg'))return;const lg=logs(),ok=lg.reduce((a,b)=>a+b[1],0);
 $$('#el button').forEach((b,i)=>b.setAttribute('aria-pressed',i===P.ear.lvl));$('#eg').textContent=!q||done!==null?'מרווח חדש':'השמע שוב';
 $('#eo').innerHTML=L[P.ear.lvl][1].slice().sort((a,b)=>a-b).map(s=>`<button data-s="${s}" ${!q||done!==null?'disabled':''}>${IV[s][1]}</button>`).join('');$$('#eo button').forEach(b=>b.onclick=()=>ans(+b.dataset.s));
 const m=$('#em');if(done===null)m.textContent=q?'איזה מרווח שמעתם?':'';else m.innerHTML=done===q.s?`<span class="ok">נכון.</span> ${IV[q.s][1]}, ${q.s===1?'חצי טון אחד':q.s+' חצאי טונים'}.`:`<span class="no">לא הפעם.</span> המרווח היה ${IV[q.s][1]}. בחרתם ${IV[done][1]}.`;
 $('#ec').hidden=done===null||done===q.s;$('#ed').innerHTML=Array.from({length:10},(_,i)=>`<i class="${lg[i]?lg[i][1]?'g':'r':''}"></i>`).join('');
 $('#eu').textContent=lg.length===10&&ok>=9&&P.ear.lvl<3?'9 מתוך 10. אפשר לעלות שלב.':'';read([[lg.length?`${ok} מתוך ${lg.length}`:'0','בתשובות האחרונות'],[L[P.ear.lvl][0],'השלב']])}
V.push({id:'ear',tab:'אימון שמיעה',title:'זהו את המרווח',
 text:'תרגול קצר בכל יום עדיף על תרגול ארוך פעם בשבוע. עולים שלב כשמגיעים ל־9 מתוך 10.',alt:'שני צלילים על סולם גובה',
 html:()=>`<div class="row" id="el">${L.map(x=>`<button>${x[0]}</button>`).join('')}</div><div class="row"><button class="go" id="eg"></button><button id="ec">השווה: שלי, ואז הנכון</button></div><p id="em" aria-live="polite" style="min-height:1.6em"></p><div class="opts" id="eo"></div><div><div class="dots" id="ed"></div><p class="ok" id="eu" style="margin-top:8px"></p></div>`,
 init(){$$('#el button').forEach((b,i)=>b.onclick=()=>{P.ear.lvl=i;q=null;done=null;save();ui()});$('#eg').onclick=()=>!q||done!==null?ask():play();$('#ec').onclick=()=>{stopAll();duo(q.f,done,'melodic');setTimeout(()=>duo(q.f,q.s,'melodic'),2000)};ui()},quiet(){},
 draw(){const y=s=>H*.88-s/12*H*.76;for(let s=0;s<=12;s++){g.strokeStyle=F;g.lineWidth=s%12?.7:1.6;g.beginPath();g.moveTo(W*.08,y(s));g.lineTo(W*.92,y(s));g.stroke()}
  dot(W*.36,y(0),12,WH);if(q&&done!==null){g.strokeStyle=Y;g.lineWidth=3;g.beginPath();g.moveTo(W*.36,y(0));g.lineTo(W*.62,y(q.s));g.stroke();dot(W*.62,y(q.s),14,Y)}else if(q)txt('?',W*.62,H*.45,Y,64)},lesson:null});
}

/* 9b slow breathing, 0.1 Hz */
{
let on=false,t0=0,n=0;const start=()=>{stopAll();on=true;t0=performance.now();n=0;ac();puff()};let tm=null;
function puff(){if(!on)return;const c=ac();[[130.8,.1],[196,.07],[261.6,.05]].forEach(([f,g0])=>{const o=c.createOscillator(),v=c.createGain(),t=c.currentTime+.03;o.type='sine';o.frequency.value=f;v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(g0,t+4.6);v.gain.linearRampToValueAtTime(.0001,t+9.8);o.connect(v).connect(master);o.start(t);o.stop(t+10);track({src:o,v,stop(){const q=c.currentTime;v.gain.cancelScheduledValues(q);v.gain.setTargetAtTime(0,q,.1);try{o.stop(q+.5)}catch{}}})});n++;ui();tm=setTimeout(puff,10000)}
function ui(){if(!$('#bs'))return;$('#bs').textContent=on?'עצור':'התחל';read([['6','נשימות בדקה'],['0.1 Hz','הקצב'],[String(n),'נשימות עד עכשיו']])}
V.push({id:'breath',tab:'נשימה',title:'נשימה בקצב 0.1 הרץ',text:'העיגול גדל חמש שניות וקטן חמש שניות. נשמו איתו בנוחות, בלי למלא את הריאות עד הסוף.',alt:'עיגול שגדל וקטן בקצב הנשימה',
 html:()=>`<div class="row"><button class="go" id="bs"></button></div><p class="note">אם מתעוררת סחרחורת, הפסיקו וחזרו לנשימה רגילה. מי שיש לו מחלת לב או ריאות יתייעץ עם רופא לפני תרגול קבוע.</p>`,
 init(){$('#bs').onclick=()=>on?stopAll():start();ui()},quiet(){on=false;clearTimeout(tm);ui()},
 draw(){const u=on?((performance.now()-t0)/1e4)%1:0,s=on?(1-Math.cos(TAU*u))/2:.25,R=Math.min(W,H)*.44;g.strokeStyle=F;g.lineWidth=2;g.beginPath();g.arc(W/2,H/2,R,0,TAU);g.stroke();dot(W/2,H/2,R*(.3+.66*s),Y);txt(on?(u<.5?'שאיפה':'נשיפה'):'מוכנים?',W/2,H/2,'#10143a',20)},lesson:null});
}

/* 9 review cards */
{
const C=CARDS;
const DAY=864e5,STEP=[1,7,30,90];let cur=null,open=false;
const dayKey=()=>new Date().toDateString();
const due=()=>{const n=Date.now(),seen=C.filter(c=>P.cards[c[0]]),d=seen.filter(c=>P.cards[c[0]].due<=n).sort((a,b)=>P.cards[a[0]].due-P.cards[b[0]].due);const today=seen.filter(c=>P.cards[c[0]].first===dayKey()).length;return [...d,...C.filter(c=>!P.cards[c[0]]).slice(0,Math.max(0,6-today))]};
dueCount=()=>due().length;
function rate(k){const o=P.cards[cur[0]]||{box:0,first:dayKey()},n=Date.now();const box=k?Math.min(4,o.box+1):0;P.cards[cur[0]]={box,first:o.first||dayKey(),t:n,due:k?n+STEP[box-1]*DAY:n+6e5};open=false;me.busy=false;save();next()}
function next(){cur=due()[0]||null;ui()}
function ui(){const r=$('#fc');if(!r)return;const know=C.filter(c=>P.cards[c[0]]?.box>=2).length;
 if(!cur){const f=Math.min(...C.map(c=>P.cards[c[0]]?.due||Infinity));r.innerHTML=`<div class="card"><p class="q">סיימתם להיום.</p><p>הכרטיסיה הבאה תחכה לכם ${isFinite(f)&&f-Date.now()<36e5?'בעוד כמה דקות':'מחר או מאוחר יותר'}. כרטיסיות חדשות נוספות בכל יום, עד שש.</p></div><div class="row"><button id="fa">תרגל עוד שש חדשות עכשיו</button></div>`;
  $('#fa').disabled=!C.some(c=>!P.cards[c[0]]);$('#fa').onclick=()=>{for(const k in P.cards)if(P.cards[k].first===dayKey())P.cards[k].first='earlier';save();next()}}
 else{const[id,u,q,a,s]=cur;r.innerHTML=`<div class="card"><p class="small">${typeof u==='number'?'יחידה '+u:u}</p><p class="q">${q}</p>${s?'<button id="fs">השמע</button>':''}<div class="a" ${open?'':'hidden'}>${a}</div></div><div class="row">${open?'<button class="go" id="fy">ידעתי</button><button id="fn">עוד לא</button>':'<button class="go" id="fo">הצג תשובה</button>'}</div>`;
  if(s)$('#fs').onclick=()=>{stopAll();duo(220,s)};if(open){$('#fy').onclick=()=>rate(1);$('#fn').onclick=()=>rate(0)}else $('#fo').onclick=()=>{open=true;me.busy=true;ui();$('#fy').focus({preventScroll:true})}}
 read([[due().length,'לחזרה עכשיו'],[`${know} מתוך ${C.length}`,'עברו חזרה שבועית']])}
const me={id:'cards',tab:'חזרה',title:'כרטיסיות מכל היחידות',text:'ענו בקול לפני שפותחים. מה שידעתם יחזור אחרי יום, שבוע וחודש. מה שלא, יחזור בעוד עשר דקות.',alt:'עמודות שמראות כמה כרטיסיות נמצאות בכל שלב חזרה',
 html:()=>'<div id="fc" class="ctl"></div>',init(){open=false;next()},quiet(){},
 draw(){const b=[0,0,0,0,0,0];C.forEach(c=>b[P.cards[c[0]]?P.cards[c[0]].box+1:0]++);const n=['חדש','שוב','יום','שבוע','חודש','קבוע'],w=W/6;b.forEach((v,i)=>{const h=v/C.length*H*.66,x=W-(i+1)*w;g.fillStyle=i>2?Y:'rgba(255,255,255,.5)';g.fillRect(x+w*.14,H*.84-h,w*.72,Math.max(3,h));txt(n[i],x+w/2,H*.93,WH,14);txt(String(v),x+w/2,H*.84-h-13,WH,15)})},lesson:null};
V.push(me);
}

/* ---------- guided lessons ---------- */
let voice=true,run=0;
/* every sentence has a small recording (scripts/labvoice.py), named by a hash of its text */
const nameOf=t=>{let h=5381;for(let i=0;i<t.length;i++)h=(Math.imul(h,33)^t.charCodeAt(i))>>>0;return h.toString(16).padStart(8,'0')};
const rec={a:null,stop(){this.a?.pause()},speak(t){const a=this.a||=new Audio();a.src=url(`/voice/${nameOf(t)}.mp3`);return new Promise((ok,no)=>{a.onended=ok;a.onerror=()=>no({code:'unavailable'});a.play().catch(no)}).catch(e=>dev.speak(t))}};
let tts=rec;
/* if a recording is missing, the device's own Hebrew voice reads the sentence */
const syn=window.speechSynthesis,dev={stop(){syn.cancel();return Promise.resolve()},speak:t=>new Promise((ok,no)=>{const v=syn.getVoices().find(v=>/^(he|iw)/i.test(v.lang));if(!v)return no({code:'unavailable'});const u=new SpeechSynthesisUtterance(t);u.lang='he-IL';u.voice=v;u.onend=ok;u.onerror=no;window.__u=u;syn.speak(u)})};
function endLesson(){if($('#lesson').hidden)return;run++;$('#lesson').hidden=true;document.body.classList.remove('les');tts?.stop?.();if(live.size)$('#stop').hidden=false}
let skip=()=>{};
const wait=s=>new Promise(r=>{const t=setTimeout(r,s*1000);skip=()=>{clearTimeout(t);r('skip')}});
async function lesson(v){
  ac();stopAll();const me=++run,S=v.lesson;$('#lesson').hidden=false;document.body.classList.add('les');$('#stop').hidden=true;$('#lp').max=S.length;vbtn();
  for(let i=0;i<S.length;i++){
    const[t,act,w]=S[i];if(me!==run)return;$('#lp').value=i+1;$('#lt').textContent=t;$('#ln').textContent=i===S.length-1?'סיום':'הבא';
    let spoke=false,sk=false;
    if(tts&&voice){const nx=new Promise(r=>skip=()=>r('skip'));try{const r=await Promise.race([tts.speak(t,{language:'he'}).then(()=>'ok'),nx]);spoke=r==='ok';if(r==='skip'){sk=true;tts.stop?.()}}catch(e){if(me!==run)return;$('#ls').textContent='הקול לא זמין כרגע. אפשר לקרוא ולהמשיך בכפתור.'}}
    if(me!==run)return;
    act?.();
    if(spoke&&w&&i<S.length-1)await wait(w);
    else if(sk)await wait(Math.max(w||0,2.5));
    else await new Promise(r=>skip=r);
  }
  if(me===run)endLesson();
}
function vbtn(){const b=$('#lv');b.hidden=!tts;b.setAttribute('aria-pressed',voice);$('#ls').textContent=''}
$('#ln').onclick=()=>skip();$('#lx').onclick=()=>{endLesson();stopAll()};$('#lv').onclick=()=>{voice=!voice;if(!voice)tts?.stop?.();vbtn()};

/* ---------- views ---------- */
function badge(){const n=dueCount();const b=$('#nav [data-v=cards]');if(b)b.innerHTML='חזרה'+(n?`<b>${n}</b>`:'')}
function show(id){
  const v=V.find(x=>x.id===id)||V[0];endLesson();stopAll();view=v;
  $$('#nav a').forEach(a=>{const c=a.dataset.v===v.id;a.setAttribute('aria-current',c);if(c){const n=$('#nav');n.scrollTo({left:a.offsetLeft-n.clientWidth/2+a.clientWidth/2})}});
  $('#main').innerHTML=`<p class="labt" role="heading" aria-level="${all?2:3}">${v.title}</p><p>${v.text}</p>${v.lesson?'<button id="les">שיעור מודרך, '+v.lesson.length+' שלבים</button>':''}<div class="ctl">${v.html()}</div>`;
  cv.setAttribute('aria-label',v.alt);v.init();if(v.lesson)$('#les').onclick=()=>lesson(v);
}
const all=!ids||!ids.length;
if(!all){const keep=ids.map(i=>V.find(v=>v.id===i)).filter(Boolean);V.length=0;V.push(...keep)}
$('#nav').hidden=V.length<2;
$('#nav').innerHTML=V.map(v=>(all&&v.grp?`<span>${v.grp}</span>`:'')+`<a href="#${v.id}" data-v="${v.id}">${v.tab}</a>`).join('');
if(!all)$$('#nav a').forEach(a=>a.onclick=e=>{e.preventDefault();show(a.dataset.v)});
const onHash=()=>{if(all&&V.some(v=>v.id===location.hash.slice(1))){show(location.hash.slice(1));scrollTo(0,0)}};
const onTake=e=>{if(e.detail!=='lab'&&live.size){endLesson();stopAll()}};
addEventListener('hashchange',onHash);document.addEventListener('sound:take',onTake);show(all?location.hash.slice(1):V[0].id);badge();requestAnimationFrame(frame);
return{V,live,show,destroy(){endLesson();stopAll();dead=true;ro.disconnect();io.disconnect();removeEventListener('hashchange',onHash);document.removeEventListener('sound:take',onTake);if(ctx)setTimeout(()=>ctx.close().catch(()=>{}),300)}};
}
