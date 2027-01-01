"""Records the short guided lessons of the sound lab: one small mp3 per sentence, named by a hash of its text.
  python3 scripts/labvoice.py MODELS     (same models as voice.py; only new sentences are recorded)"""
import sys,os,re,glob,subprocess,soundfile as sf
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(HERE);sys.path.insert(0,HERE);import voice
def name(t):
    h=5381
    for c in t: h=((h*33)^ord(c))&0xffffffff
    return f'{h:08x}'
s=open(ROOT+'/src/lib/lab.js',encoding='utf8').read();T=[]
for b in re.finditer(r'lesson:\[',s):
    i=b.end();d=1;j=i;q=None
    while d:
        c=s[j]
        if q: 
            if c=='\\': j+=1
            elif c==q: q=None
        elif c in '\'"`': q=c
        elif c=='[': d+=1
        elif c==']': d-=1
        j+=1
    T+=[m[1].replace("\\'","'") for m in re.finditer(r"(?:^|,|\[)\s*\['((?:[^'\\]|\\.)*[א-ת](?:[^'\\]|\\.)*)'",s[i:j])]
T=list(dict.fromkeys(T))
if __name__=='__main__':
    print(len(T),'sentences');os.makedirs(ROOT+'/public/voice',exist_ok=True);keep={name(t) for t in T}
    for f in glob.glob(ROOT+'/public/voice/*.mp3'):
        if os.path.basename(f)[:-4] not in keep: os.remove(f)
    todo=[t for t in T if not os.path.exists(f'{ROOT}/public/voice/{name(t)}.mp3')]
    if todo and len(sys.argv)>1:
        from blue_onnx import BlueTTS
        M=sys.argv[1];tts=BlueTTS(onnx_dir=M+'/blue3/onnx',style_json=f'{M}/blue3/voices/{voice.VOICE}.json',renikud_path=M+'/rk/model.onnx',precision=os.environ.get('PREC'));g=next(getattr(tts.tts,x) for x in dir(tts.tts) if hasattr(getattr(tts.tts,x,None),'phonemize'))
        for t in todo:
            w,sr=tts.synthesize(voice.fix(t,g.phonemize(t,'he')),lang='he',text_is_phonemes=True,total_step=16,speed=.95);sf.write('/tmp/lv.wav',w,sr)
            subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/lv.wav','-af','silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-17:TP=-1.5','-ar','44100','-ac','1','-b:a','64k',f'{ROOT}/public/voice/{name(t)}.mp3'],check=True)
        print('recorded',len(todo))
