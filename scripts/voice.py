"""Reads the podcast scripts aloud with BlueV3, a neural Hebrew voice that runs on this computer.
Needs: pip install blue-onnx renikud-plus soundfile, plus the two model folders (see README).
  python3 scripts/voice.py MODELS OUT [episode ...]
Writes OUT/<episode>/<line>.wav. SAY below fixes words the pronouncer gets wrong, mostly note names."""
import sys,os,re,glob,json,hashlib,numpy as np,soundfile as sf
VOICE='shira'
NOTE='דו רה מי פה סול לה סי דיאז במול ופה'.split()
SAY={ # Hebrew word: how it is said
'דו':'dˈo','הדו':'hadˈo','לדו':'ledˈo','ולדו':'veledˈo','מדו':'midˈo','פה':'fˈa','ופה':'vefˈa','סול':'sˈol','דיאז':'dijˈez','במול':'bemˈol',
'אוקטבה':'ʔoktˈava','אוקטבות':'ʔoktˈavot','באוקטבה':'beʔoktˈava','לאוקטבה':'leʔoktˈava','טרצה':'tˈeʁtsa','הטרצה':'hatˈeʁtsa','טרצות':'tˈeʁtsot','טמפו':'tˈempo','בטמפו':'betˈempo',
'מקצב':'miktsˈav','הרץ':'hˈeʁts','מרווח':'miʁvˈaχ','המרווחים':'hamiʁvaχˈim','פנטטוני':'pentatˈoni','הפיתגורית':'hapitaɡoʁˈit','שפיתגורס':'ʃepitaɡˈoʁas','כוונון':'kivnˈun','כוונונים':'kivnunˈim','הכוונונים':'hakivnunˈim','בכוונון':'bakivnˈun',
'לוגריתם':'loɡaʁˈitem','הלוגריתם':'haloɡaʁˈitem','בלוגריתם':'beloɡaʁˈitem','המתמטיקאי':'hamatematikˈaj','הטרסיו':'hatʁesˈijo','ברהמה':'bʁˈahma','שגנימד':'ʃeɡanimˈed','ואיו':'veʔˈijo','נפחייה':'napaχijˈa','תשע־עשרה':'tʃˈa־ʔesʁˈe','ו':'vˈe','טיונר':'tjˈuneʁ','בטיונר':'batjˈuneʁ',
'סריג':'seʁˈiɡ','הסריג':'haseʁˈiɡ','הערבי':'haʔaʁavˈi','מקהלה':'makhelˈa','במקהלה':'bemakhelˈa','כשמקהלה':'kʃemakhelˈa','מקהלות':'makhelˈot','המקהלות':'hamakhelˈot','בניסיון':'benisajˈon','הטענה':'hateʔanˈa','וערמו':'veʔiʁmˈu','ואלתרו':'veʔaltˈeʁu','ספרו':'sifʁˈu','ונגנו':'venaɡnˈu','נגנו':'naɡnˈu','אמרו':'ʔimʁˈu','הקשיבו':'hakʃˈivu','התחילו':'hatχˈilu','החליפו':'haχlˈifu','הכפילו':'haχpˈilu','הצמידו':'hatsmˈidu','כתבו':'kitvˈu','מוזיקה':'mˈuzika','נשמע':'niʃmˈa','איי':'ʔˈej','הדחיפות':'hadχifˈot','תדר':'tˈedeʁ'}
# the same letters, another word: (word before, word, word after) -> say
CTX=[('האות','אם','','ʔˈem'),('בתוך','מי','מינור','mˈi'),('שהרמוניה','','',''),('יהיה','חלק','','χalˈak'),('אולי','חלק','מול','χalˈak'),('','מספרים','שפיתגורס','mispaʁˈim'),('סתם','מספרים','','mispaʁˈim'),('הפטישים','מספר','לספר','misˈefeʁ'),('','המספר','אומר','hamispˈaʁ'),('שלכם','מזהה','','mezahˈa'),('נשמע','חלק','','χalˈak'),('הכיוון','נראה','','niʁʔˈe'),('לא','נראה','כמו','niʁʔˈe'),('לזה','','',''),('זה','לזה','','lazˈe'),('הוא','נבנה','','nivnˈa'),('שלכם','ניגנו','','niɡnˈu'),('','מוכר','לכם','moχˈeʁ')]
def lines(path,name):
    for raw in open(path,encoding='utf8'):
        l=raw.strip().replace('{name}',name)
        if not l or l[0] in '#>': continue
        yield ('h',l[3:]) if l.startswith('== ') else ('s',l) if l.startswith('[[') else ('t',l)
strip=lambda w:w.strip('.,:;?!"')
def fix(text,ph):
    a=text.split(); tag=re.match(r'^(<he>)?(.*?)(</he>)?$',ph,re.S); b=tag.group(2).split()
    if len(a)!=len(b): return ph
    for i,w in enumerate(a):
        k=strip(w); p=strip(a[i-1]) if i else ''; n=strip(a[i+1]) if i+1<len(a) else ''
        s=next((c[3] for c in CTX if c[1]==k and c[3] and (not c[0] or c[0]==p) and (not c[2] or c[2]==n)),None) or SAY.get(k)
        if s: b[i]=re.sub(r'[^\s.,:;?!"…–-]+',s,b[i],count=1) if '־' not in b[i] else s+''.join(c for c in b[i] if c in '.,:;?!')
    return (tag.group(1) or '')+' '.join(b)+(tag.group(3) or '')
if __name__=='__main__':
    from blue_onnx import BlueTTS
    M,OUT,*only=sys.argv[1:]; here=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); name=json.load(open(here+'/src/data/brand.json',encoding='utf8'))['name']
    tts=BlueTTS(onnx_dir=M+'/blue3/onnx',style_json=f'{M}/blue3/voices/{VOICE}.json',renikud_path=M+'/rk/model.onnx',precision=os.environ.get('PREC'))
    g=next(getattr(tts.tts,x) for x in dir(tts.tts) if hasattr(getattr(tts.tts,x,None),'phonemize'))
    for f in sorted(glob.glob(here+'/src/content/episodes/*.txt')):
        ep=os.path.basename(f)[:-4]
        if only and ep not in only: continue
        os.makedirs(f'{OUT}/{ep}',exist_ok=True)
        for i,(k,t) in enumerate(lines(f,name)):
            if k!='t': continue
            ph=fix(t,g.phonemize(t,'he')); h=hashlib.md5((VOICE+ph).encode()).hexdigest()[:8]; p=f'{OUT}/{ep}/{i:03d}.wav'; s=p+'.txt'
            if os.path.exists(s) and open(s).read()==h: continue
            # short lines are spoken a little slower, so they land
            w,sr=tts.synthesize(ph,lang='he',text_is_phonemes=True,total_step=16,speed=.94 if len(t)<45 else .98,silence_duration=.28); sf.write(p,w,sr); open(s,'w').write(h)
        print(ep,flush=True)
