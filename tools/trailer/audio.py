"""Звуковая дорожка трейлера: колыбельная на музыкальной шкатулке + звуки по событиям сцены.
python3 audio.py events.json out.wav
Мелодия оригинальная, всё синтезируется с нуля (numpy), без внешних сэмплов."""
import json
import sys
import wave

import numpy as np

SR = 44100
data = json.load(open(sys.argv[1]))
total = float(data['total'])
events = data['events']
N = int(SR * (total + 0.2))
music = np.zeros(N)
sfx = np.zeros(N)
rnd = np.random.default_rng(7)


def place(buf, sig, t, gain=1.0):
    i = int(t * SR)
    if i >= N:
        return
    j = min(N, i + len(sig))
    buf[i:j] += sig[: j - i] * gain


def tt(sec):
    return np.arange(int(SR * sec)) / SR


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def lowpass(x, k):
    k = max(1, int(k))
    return np.convolve(x, np.ones(k) / k, mode='same')


def mbox(m, length=2.2, tau=0.6):
    f = midi(m)
    t = tt(length)
    s = (np.sin(2 * np.pi * f * t)
         + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.25)
         + 0.12 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t / 0.1))
    return s * np.minimum(1, t / 0.004) * np.exp(-t / tau)


def soft(m, length=2.5, tau=1.2):
    f = midi(m)
    t = tt(length)
    s = np.sin(2 * np.pi * f * t) + 0.2 * np.sin(2 * np.pi * 2 * f * t)
    return s * np.minimum(1, t / 0.03) * np.exp(-t / tau)


# ---------- колыбельная, 3/4, 90 BPM ----------
BEAT = 60 / 90
MEL = [[(76, 1), (79, 1), (76, 1)], [(74, 2), (72, 1)], [(74, 1), (76, 1), (79, 1)], [(76, 3)],
       [(81, 1), (79, 1), (76, 1)], [(74, 2), (76, 1)], [(72, 1), (74, 1), (71, 1)], [(72, 3)]]
CH = {'C': (48, [60, 64, 67]), 'G': (43, [59, 62, 67]), 'Am': (45, [57, 60, 64]), 'F': (41, [57, 60, 65])}
PROG = ['C', 'G', 'G', 'C', 'Am', 'G', 'F', 'C']
start = 0.25
bar_len = 3 * BEAT
bars = int((total - start) / bar_len) + 1
for b in range(bars):
    t0 = start + b * bar_len
    second = b >= 8
    bass, triad = CH[PROG[b % 8]]
    place(music, soft(bass, 3.0, 1.6), t0, 0.32)
    for k in (1, 2):
        for n in triad:
            place(music, mbox(n, 1.2, 0.35), t0 + k * BEAT, 0.05)
    beat = 0
    for m, d in MEL[b % 8]:
        place(music, mbox(m, 2.4, 0.7 if d > 1 else 0.5), t0 + beat * BEAT, 0.28)
        if second:
            place(music, mbox(m + 12, 1.6, 0.4), t0 + beat * BEAT + 0.01, 0.09)
        beat += d
# финальный аккорд
for n in (60, 64, 67, 72):
    place(music, mbox(n, 4.0, 1.4), start + bars * bar_len, 0.12)

# ---------- звуки ----------
def thump(v):
    t = tt(0.4)
    f = 45 + 110 * np.exp(-t / 0.05)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t / 0.09)
    click = rnd.standard_normal(len(t)) * np.exp(-t / 0.008) * 0.35
    return body + lowpass(click, 6)


def growl():
    t = tt(1.2)
    f = 62 + 8 * np.sin(2 * np.pi * 3 * t)
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1
    noise = lowpass(rnd.standard_normal(len(t)), 30)
    am = 0.55 + 0.45 * np.sin(2 * np.pi * 26 * t)
    env = np.minimum(1, t / 0.07) * np.exp(-np.maximum(0, t - 0.35) / 0.3)
    return lowpass((0.7 * saw + 1.8 * noise) * am * env, 12)


def shimmer():
    out = np.zeros(int(SR * 1.2))
    for i, m in enumerate((84, 88, 91, 96)):
        s = mbox(m, 0.9, 0.35)
        a = int(i * 0.07 * SR)
        out[a:a + len(s)] += s[: len(out) - a]
    return out


def pop():
    t = tt(0.09)
    f = 650 + 500 * t / 0.09
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.025)


def snore():
    t = tt(1.4)
    noise = lowpass(rnd.standard_normal(len(t)), 70)
    env = np.sin(np.pi * np.minimum(1, t / 1.3)) ** 2
    return noise * env * (0.6 + 0.4 * np.sin(2 * np.pi * 32 * t)) * 3


def whoosh():
    t = tt(0.35)
    return lowpass(rnd.standard_normal(len(t)), 10) * np.sin(np.pi * t / 0.35) ** 2


duck = np.ones(N)
last_pop = -1
for e in events:
    k, t = e['type'], e['t']
    if k == 'paw':
        v = e.get('v', 5)
        place(sfx, thump(v), t, 0.2 + 0.05 * v)
    elif k == 'growl':
        place(sfx, growl(), t, 0.55)
        i, j = int(t * SR), int((t + 1.4) * SR)
        duck[i:j] = np.minimum(duck[i:j], 0.35)
    elif k == 'sense':
        place(sfx, shimmer(), t, 0.22)
    elif k == 'pop':
        if t - last_pop > 0.05:
            place(sfx, pop(), t + 0.02, 0.1)
            last_pop = t
    elif k == 'snore':
        place(sfx, snore(), t, 0.35)
    elif k == 'whoosh':
        place(sfx, whoosh(), t - 0.12, 0.07)
    elif k == 'chime':
        for i, m in enumerate((84, 88, 91, 96)):
            place(sfx, mbox(m, 3.0, 1.0), t + 0.25 + i * 0.09, 0.12)

duck = lowpass(duck, int(SR * 0.08))
mix = music * duck * 0.9 + sfx
# плавное затухание в конце
fade = int(SR * 0.6)
mix[-fade:] *= np.linspace(1, 0, fade)
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.89
pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
stereo = np.repeat(pcm[:, None], 2, axis=1)
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(stereo.tobytes())
print('audio', round(len(pcm) / SR, 2), 's')
