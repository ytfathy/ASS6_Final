"""Cut one recorded lesson into one wav per scene, leaving out headings the voice read aloud.
python cut.py in.wav first_scene start-end [start-end ...]   (seconds; each edge moves to the middle of the nearest pause)"""
import os, sys, wave
import numpy as np
SR = 24000
with wave.open(sys.argv[1]) as w:
    assert (w.getframerate(), w.getnchannels(), w.getsampwidth()) == (SR, 1, 2)
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16)
H = 240
r = np.sqrt((a[:len(a)//H*H].reshape(-1, H).astype(np.float32) ** 2).mean(1)) / 32768
quiet = r < max(.004, np.percentile(r, 90) * .045)
gaps, i = [(0, 0)], 0
while i < len(quiet):
    j = i
    while j < len(quiet) and quiet[j]: j += 1
    if j - i >= 15:  # shorter ones are stops inside a word (الطاقة)
        gaps.append((i / 100, j / 100))
    i = j + 1
gaps.append((len(a) / SR,) * 2)
def snap(t):
    g = min(gaps, key=lambda g: max(g[0] - t, t - g[1], 0))
    if max(g[0] - t, t - g[1], 0) < .5: return sum(g) / 2
    print(f'no pause near {t}: cut exactly there, listen to it')
    return t
os.makedirs('wav', exist_ok=True)
for k, rng in enumerate(sys.argv[3:], int(sys.argv[2])):
    s, e = map(snap, map(float, rng.split('-')))
    with wave.open(f'wav/s{k:02d}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(a[int(s*SR):int(e*SR)].tobytes())
    print(f's{k:02d} {s:.2f}-{e:.2f} = {e-s:.1f}s')
