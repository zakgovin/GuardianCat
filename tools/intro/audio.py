"""Звук вступительного мультфильма. python3 audio.py cues.json out.wav
Всё синтезируется с нуля (numpy): колыбельная на музыкальной шкатулке, гул, сердце, скрипы, шипение."""
import json
import sys
import wave

import numpy as np

SR = 44100
d = json.load(open(sys.argv[1]))
TOTAL = float(d['total'])
cues = d['events']
N = int(SR * (TOTAL + 0.1))
music = np.zeros(N)
amb = np.zeros(N)
sfx = np.zeros(N)
rnd = np.random.default_rng(11)


def cue(name):
    return [e['t'] for e in cues if e['type'] == name]


def place(buf, sig, t, g=1.0):
    i = int(t * SR)
    if i >= N or i + len(sig) <= 0:
        return
    s0 = max(0, -i)
    i = max(0, i)
    j = min(N, i + len(sig) - s0)
    buf[i:j] += sig[s0:s0 + j - i] * g


def tt(sec):
    return np.arange(int(SR * sec)) / SR


def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def lp(x, k):
    k = max(1, int(k))
    return np.convolve(x, np.ones(k) / k, mode='same')


def mbox(m, length=2.0, tau=0.6, detune=0.0):
    f = midi(m) * (1 + detune)
    t = tt(length)
    s = (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.25)
         + 0.12 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t / 0.1))
    return s * np.minimum(1, t / 0.004) * np.exp(-t / tau)


def soft(m, length=2.5, tau=1.2):
    f = midi(m)
    t = tt(length)
    return (np.sin(2 * np.pi * f * t) + 0.2 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / 0.03) * np.exp(-t / tau)


def noise(sec):
    return rnd.standard_normal(int(SR * sec))


# ---------- колыбельная до тревоги ----------
sting = cue('sting')[0]
BEAT = 60 / 84
MEL = [[(76, 1), (79, 1), (76, 1)], [(74, 2), (72, 1)], [(74, 1), (76, 1), (79, 1)], [(76, 3)]]
PROG = [(48, [60, 64, 67]), (43, [59, 62, 67]), (43, [59, 62, 67]), (48, [60, 64, 67])]
t0 = 0.35
b = 0
while True:
    bt = t0 + b * 3 * BEAT
    if bt >= sting:
        break
    bass, triad = PROG[b % 4]
    place(music, soft(bass, 3.0, 1.6), bt, 0.3)
    for k in (1, 2):
        if bt + k * BEAT < sting:
            for n in triad:
                place(music, mbox(n, 1.0, 0.3), bt + k * BEAT, 0.045)
    beat = 0
    for m, dd in MEL[b % 4]:
        if bt + beat * BEAT < sting - 0.05:
            place(music, mbox(m, 2.2, 0.6), bt + beat * BEAT, 0.27)
        beat += dd
    b += 1
# фальшивый аккорд-«ой»
for m, dt in ((77, 0.0), (78, 0.02), (71, 0.04), (83, 0.06)):
    place(music, mbox(m, 3.0, 1.1, detune=-0.012), sting + dt, 0.17)

# ---------- гул страха ----------
d0 = cue('drone')[0]
title = cue('boom')[0]
rise = cue('rise')[0]
t = np.arange(N) / SR
env = np.clip((t - d0) / 1.5, 0, 1) * np.clip((title + 0.1 - t) / 0.1, 0, 1)
env *= 0.5 + 0.5 * np.clip((t - rise) / 4.5, 0, 1)
drone = (np.sin(2 * np.pi * 55 * t) + np.sin(2 * np.pi * 56.6 * t) + 0.5 * np.sin(2 * np.pi * 82.4 * t)
         + 0.35 * np.sin(2 * np.pi * (110 + 6 * np.clip((t - rise) / 5, 0, 1)) * t))
air = lp(rnd.standard_normal(N), 25) * 2.2
amb += (drone * 0.22 + air * 0.25) * env
# пульсы при наступлении
p = rise
gap = 0.75
while p < title - 0.3:
    tt_ = tt(0.5)
    place(sfx, np.sin(2 * np.pi * (60 + 50 * np.exp(-tt_ / 0.04)) * tt_) * np.exp(-tt_ / 0.14), p, 0.35)
    p += gap
    gap = max(0.32, gap * 0.9)

# ---------- эффекты ----------
for s in cue('heart'):
    for k, g in ((0, 0.6), (0.17, 0.4)):
        x = tt(0.35)
        place(sfx, np.sin(2 * np.pi * (48 + 40 * np.exp(-x / 0.03)) * x) * np.exp(-x / 0.09), s + k, g)
for s in cue('eyes'):
    place(sfx, mbox(96, 1.6, 0.5, detune=0.03) + mbox(97, 1.6, 0.5), s, 0.07)
for s in cue('step'):
    x = tt(0.2)
    place(sfx, lp(noise(0.2), 40) * np.exp(-x / 0.03) * 3, s, 0.12)
for s in cue('turn') + cue('ears'):
    x = tt(0.3)
    place(sfx, lp(noise(0.3), 8) * np.sin(np.pi * x / 0.3) ** 2, s, 0.08)


def creak(sec):
    x = tt(sec)
    f = 230 + 140 * np.sin(2 * np.pi * 1.7 * x) + 60 * np.sin(2 * np.pi * 7 * x)
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1
    grit = (np.sin(2 * np.pi * 31 * x) > 0.6).astype(float) * 0.6 + 0.4
    return lp(saw * grit, 5) * np.sin(np.pi * x / sec) ** 0.6


for s in cue('creak'):
    place(sfx, creak(0.9), s, 0.12)
for s in cue('creakbig'):
    place(sfx, creak(1.5), s, 0.18)
for s in cue('click'):
    x = tt(0.06)
    place(sfx, noise(0.06) * np.exp(-x / 0.006) + np.sin(2 * np.pi * 2400 * x) * np.exp(-x / 0.01), s, 0.35)
for s in cue('puff'):
    x = tt(0.4)
    place(sfx, lp(noise(0.4), 4) * np.exp(-x / 0.1), s, 0.25)
for s in cue('hiss'):
    x = tt(1.2)
    n_ = noise(1.2)
    hi = n_ - lp(n_, 6)
    place(sfx, hi * np.minimum(1, x / 0.05) * np.exp(-np.maximum(0, x - 0.4) / 0.25), s, 0.45)
for s in cue('boom'):
    x = tt(3.0)
    place(sfx, np.sin(2 * np.pi * (38 + 30 * np.exp(-x / 0.08)) * x) * np.exp(-x / 0.9) + lp(noise(3.0), 60) * np.exp(-x / 0.3) * 2, s, 0.7)

# ---------- финальная тема в миноре ----------
o = cue('outro')[0]
OUTRO = [(69, 0), (72, 1), (76, 2), (74, 3), (72, 4), (71, 5), (72, 6.0)]
ob = 0.42
for m, k in OUTRO:
    place(music, mbox(m, 2.6, 0.8 if k < 6 else 1.6), o + k * ob, 0.26)
for m in (57, 64, 69):
    place(music, soft(m - 12 if m == 57 else m, 4.0, 1.8), o, 0.12)
# эхо для шкатулки
echo = np.zeros(N)
for delay, g in ((0.23, 0.35), (0.47, 0.2), (0.71, 0.1)):
    k = int(delay * SR)
    echo[k:] += music[:-k] * g
music += echo

mix = music * 0.9 + amb + sfx
fade = int(SR * 0.5)
mix[-fade:] *= np.linspace(1, 0, fade)
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.89
pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(np.repeat(pcm[:, None], 2, axis=1).tobytes())
print('audio', round(len(pcm) / SR, 2), 's')
