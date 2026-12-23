import glob,json,os,sys,time
os.environ['HF_HUB_OFFLINE']='1'
from faster_whisper import WhisperModel
import subprocess,numpy as np
def wav(i):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'wav/s{i:02d}.wav','-ar','16000','-ac','1','-f','s16le','-'],capture_output=True).stdout,np.int16).astype(np.float32)/32768
p=glob.glob(os.path.expanduser('~/.cache/huggingface/hub/models--mobiuslabsgmbh--faster-whisper-large-v3-turbo/snapshots/*'))[0]
try:
    m=WhisperModel(p,device='cuda',compute_type='float16');list(m.transcribe(wav(1),language='ar')[0]);dev='cuda'
except Exception as e:
    print('cuda no:',str(e)[:90]);m=WhisperModel(p,device='cpu',compute_type='int8',cpu_threads=5,num_workers=3);dev='cpu'
from concurrent.futures import ThreadPoolExecutor as T
ids=[int(p[-6:-4]) for p in sorted(glob.glob('wav/s*.wav'))]
out=json.load(open('asr.json',encoding='utf8')) if '--more' in sys.argv else {};t=time.time();ids=[i for i in ids if str(i) not in out]
def one(i):
    s,_=m.transcribe(wav(i),language='ar',word_timestamps=True,beam_size=5 if dev=='cuda' else 2,condition_on_previous_text=False)
    out[str(i)]=[[w.word.strip(),round(w.start,2),round(w.end,2)] for x in s for w in x.words];print(i,flush=True) if i%10==0 else None
with T(1 if dev=='cuda' else 3) as ex:list(ex.map(one,ids))
json.dump(out,open('asr.json','w',encoding='utf8'),ensure_ascii=False);print(dev,len(out),'in',round(time.time()-t),'s')
