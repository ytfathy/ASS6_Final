# aligns each narration line to the pauses in its scene's wav, adds thinking gaps, writes timeline.json + voice track
import json,re,difflib,subprocess,wave,sys,os,numpy as np
SC=json.load(open('scenes.json',encoding='utf8'));LN=[l['text'] for l in json.load(open('lines.json',encoding='utf8'))]
SR=24000;PRE=.55;TAIL=.75;LINK={'mean':'يعني','ant':'عكسها','plu':'جمعها'}
n=lambda s:max(1,len(re.sub(r'[\u064B-\u0652\s.,،:؟!]','',s)))
def load(p):
    w=wave.open(p);a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768;assert w.getframerate()==SR and w.getnchannels()==1;return a
def silences(a,d=.13):
    h=240;m=len(a)//h;r=np.sqrt((a[:m*h].reshape(m,h)**2).mean(1));th=max(.004,np.percentile(r,90)*.045);q=r<th;out=[];i=0
    while i<m:
        if q[i]:
            j=i
            while j<m and q[j]:j+=1
            if (j-i)*h/SR>=d:out.append((i*h/SR,j*h/SR))
            i=j
        else:i+=1
    return out
ASR=json.load(open('asr.json',encoding='utf8'));odd=[]
def norm(s):return re.sub('[^\u0621-\u064A]','',re.sub('[أإآ]','ا',re.sub('[\u064B-\u0652]','',s)).replace('ى','ي').replace('ة','ه'))
T=0;parts=[];tl=[];worst=[]
for k,s in enumerate(SC):
    if not os.path.exists(f'wav/s{k+1:02d}.wav'):  # not recorded yet: left out of the video
        print('NO RECORDING, scene',k+1,'left out');continue
    if not ASR.get(str(k+1)) and not s.get('items'):  # nothing was recorded for this picture-only scene: 5 s with the chime alone
        r=dict(s);r.update(at=PRE,start=round(T,3),dur=5.0);T+=5.0;tl.append(r);parts.append(np.zeros(5*SR,np.float32));print('SILENT scene',k+1);continue
    a=load(f'wav/s{k+1:02d}.wav');sil=silences(a);tot=len(a)/SR
    st=sil[0][1] if sil and sil[0][0]<.02 else 0;en=sil[-1][0] if sil and sil[-1][1]>tot-.03 else tot
    seg=[]  # (text, tag, gap wanted before it)
    if s.get('lead') is not None:seg.append((LN[s['lead']],('lead',),0))
    for i,it in enumerate(s.get('items',[])):
        x=LN[it['l']]
        if s['k']=='vocab':
            w,r=x.split('...',1);seg.append((w,('a',i),.12));seg.append((r,('b',i),.55))
        else:
            seg.append((x,('a',i),0))
            if 'l2' in it:seg.append((LN[it['l2']],('b',i),.7 if s.get('mode') else 1.5))
    inn=[(p,q) for p,q in sil if p>st+.02 and q<en-.02];speech=(en-st)-sum(q-p for p,q in inn)
    pos=[];acc=0
    for p,q in inn:pos.append(p-st-acc);acc+=q-p
    W=np.cumsum([n(x[0]) for x in seg]);exp=[W[i]/W[-1]*speech for i in range(len(seg)-1)]
    # each line starts where the transcriber heard its first letters (asr.json); snap to the pause right there
    hw=ASR[str(k+1)];heard='';own=[]
    for w_,t0,t1 in hw:
        z=norm(w_);heard+=z;own+=[t0+(t1-t0)*c/len(z) for c in range(len(z))]
    txt=[norm(x[0]) for x in seg];full=''.join(txt);mp={}
    for bl in difflib.SequenceMatcher(None,full,heard,autojunk=False).get_matching_blocks():
        for c in range(bl.size):mp[bl.a+c]=own[bl.b+c]
    path=[];p0=0
    for x in txt[:-1]:
        p0+=len(x);c=next(q for q in range(p0,len(full)) if q in mp);te=mp[c];miss=c-p0
        near=[(max(inn[j][0]-te,te-inn[j][1],0)-.5*min(.6,inn[j][1]-inn[j][0]),j) for j in range(len(inn)) if max(inn[j][0]-te,te-inn[j][1],0)<.35]
        if miss>4:odd.append((k+1,x[-8:],miss))
        path.append(min(near)[1] if near else ('x',te))
    exp=[0]*len(path)
    starts=[st];cuts=[]
    for b,e,g in zip(path,exp,seg[1:]):
        if isinstance(b,tuple):  # no pause here: spoken-time estimate
            t=b[1];starts.append(max(t,starts[-1]+.05));worst.append((k+1,'nopause',g[1]))
        else:
            p,q=inn[b];starts.append(q);worst.append((k+1,0));cuts.append(((p+q)/2,max(0,g[2]-0)))
    cuts=[c for c in cuts if c[1]>0];out=[];prev=max(0,st-.03);shift=PRE-prev
    def when(t):return t+shift+sum(g for c,g in cuts if c<=t)
    for c,g in cuts:out+= [a[int(prev*SR):int(c*SR)],np.zeros(int(g*SR),np.float32)];prev=c
    out.append(a[int(prev*SR):int(min(tot,en+.08)*SR)]);body=np.concatenate(out)
    r=dict(s);times={x[1]:round(when(t),3) for x,t in zip(seg,starts)};r['at']=times.get(('lead',),PRE)
    for i,it in enumerate(r.get('items',[])):
        it['at']=times[('a',i)]
        if ('b',i) in times:it['bt']=times[('b',i)]
    f=np.concatenate([np.zeros(int(PRE*SR),np.float32),body,np.zeros(int(TAIL*SR),np.float32)]);D=round(len(f)/SR*25)/25;L=int(D*SR);f=np.pad(f,(0,max(0,L-len(f))))[:L]
    rms=np.sqrt((body[np.abs(body)>.01]**2).mean());f=f*min(3,.13/rms)
    r['start']=round(T,3);r['dur']=D;T+=D;tl.append(r);parts.append(f)
v=np.concatenate(parts)
# soft sounds: a pop for each new item, a two-note chime for each answer, a sweep at scene changes
def note(fr,d,amp,dec=9):t=np.arange(int(d*SR))/SR;return (amp*np.sin(2*np.pi*fr*t)*np.exp(-dec*t)*np.minimum(1,t/.004)).astype(np.float32)
def put(x,at):
    i=int(at*SR);e=min(len(v),i+len(x));v[i:e]+=x[:e-i]
for s in tl:
    if s['k'] in('title','intro','outro'):
        for i,fr in enumerate((523,659,784,1047)):put(note(fr,.7,.05,6),s['start']+.05+i*.09)
    for it in s.get('items',[]):
        put(note(620,.12,.035,30),s['start']+it['at']-.12)
        if 'bt' in it:put(note(880,.35,.035,12),s['start']+it['bt']-.1);put(note(1175,.4,.03,12),s['start']+it['bt']-.02)
v=np.clip(v,-.97,.97)
w=wave.open('track.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((v*32767).astype(np.int16).tobytes());w.close()
json.dump({'total':T,'meta':json.load(open('meta.json',encoding='utf8')),'scenes':tl},open('timeline.json','w',encoding='utf8'),ensure_ascii=False)
np_=[x for x in worst if x[1]=='nopause'];big=[x for x in worst if x[1]!='nopause' and x[1]>.7]
print('unsure',odd);print('total %.1fs = %.1f min'%(T,T/60),'| boundaries',len(worst),'no-pause',np_,'| far from estimate',big)
