"""알케이드 빌리지 릴스 소리(직접 합성). 시각은 templates/reel-arcade.html 과 같다.
게임 테마라 부드러운 8비트 소리를 쓴다(공포 릴스와 달리 음높이 있는 소리 OK). 너무 날카롭지 않게 사각파를 살짝 걸러서 작게.
0.35 게임팩 떨어짐 휘익 · 1.35 철컥 · 1.5 켜지는 소리(짧은 상승 아르페지오) · 3.6~5.5 대사 뿅뿅 · 5.6 '예?' 보잉 ·
6.3~7.7 타이머 똑딱 · 7.95~8.7 꿀팁 한 줄씩 띵 · 9.6 끝 화면 반짝 + 9.7부터 두근두근.  사용: python3 arcade_sfx.py out.wav"""
import sys, wave
import numpy as np
SR = 44100; DUR = 11.6; N = int(SR * DUR); out = np.zeros(N, np.float32); rng = np.random.default_rng(3)
def tt(d): return np.arange(int(d * SR)) / SR
def add(t0, s, g=1.0):
    i = int(t0 * SR); j = min(N, i + len(s))
    if j > i: out[i:j] += g * s[:j - i]
def soft_sq(f, d, a=.004, r=.08):
    t = tt(d); x = np.sign(np.sin(2 * np.pi * f * t)) * .6 + np.sin(2 * np.pi * f * t) * .4
    env = np.minimum(1, t / a) * np.exp(-t / r); return (x * env).astype(np.float32)
def sweep(f0, f1, d, r=.2):
    t = tt(d); f = np.geomspace(f0, f1, len(t)); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.exp(-t / r) * np.minimum(1, t / .005)).astype(np.float32)
def noise(d, r):
    t = tt(d); return (rng.standard_normal(len(t)) * np.exp(-t / r)).astype(np.float32)
def thump(d=.25, f=60):
    t = tt(d); return (np.sin(2 * np.pi * f * t * (1 - t)) * np.exp(-t / .09)).astype(np.float32)
add(.35, sweep(1400, 300, .9, .5) * .35)                       # 게임팩 떨어짐
add(1.35, noise(.08, .015), .6); add(1.37, soft_sq(180, .12, r=.03), .5)    # 철컥
for k, f in enumerate([523, 659, 784, 1047]): add(1.55 + k * .08, soft_sq(f, .2, r=.09), .35)   # 켜짐
for k in range(16): add(3.6 + k * .11, soft_sq(880 if k % 2 else 988, .05, r=.02), .16)          # 대사 뿅뿅
add(5.6, sweep(300, 900, .35, .25), .45)                       # 예?
for k in range(5): add(6.3 + k * .3, soft_sq(1200, .04, r=.015), .2)                             # 타이머
for k in range(4): add(7.95 + k * .25, soft_sq(1319, .18, r=.08), .25)                           # 꿀팁 띵
for k, f in enumerate([784, 988, 1175, 1568]): add(9.6 + k * .06, soft_sq(f, .25, r=.12), .3)   # 끝 반짝
for k in range(4):                                             # 두근두근
    add(9.75 + k * .45, thump(), .9); add(9.75 + k * .45 + .14, thump(.2, 55), .6)
t = np.arange(N) / SR; out *= np.clip((DUR - t) / .5, 0, 1); out /= np.abs(out).max() * 1.15
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype(np.int16).tobytes())
