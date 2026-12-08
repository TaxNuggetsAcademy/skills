"""Synthesises an original lofi bed (electric piano chords, bass, soft drums, vinyl hiss) as a 48 kHz stereo WAV.

Everything is generated here, so the music has no third-party licence.

Usage: python -I music.py <seconds> <out.wav>
"""
import sys

import numpy as np
import soundfile
from scipy.signal import butter, sosfilt

RATE = 48000
BPM = 76
BEAT = 60 / BPM
seconds, out_path = float(sys.argv[1]), sys.argv[2]
total = int(seconds * RATE)
rng = np.random.default_rng(7)
left = np.zeros(total)
right = np.zeros(total)

def midi_hz(note):
    return 440 * 2 ** ((note - 69) / 12)

def place(signal, start_seconds, pan=0.0, gain=1.0):
    start = int(start_seconds * RATE)
    if start >= total:
        return
    end = min(total, start + len(signal))
    piece = signal[: end - start] * gain
    left[start:end] += piece * (1 - pan) / 2 * 2 ** 0.5
    right[start:end] += piece * (1 + pan) / 2 * 2 ** 0.5

def electric_piano(note, length):
    time = np.arange(int(length * RATE)) / RATE
    frequency = midi_hz(note)
    envelope = np.exp(-time * 1.6) * np.minimum(1, time / 0.012)
    tremolo = 1 + 0.12 * np.sin(2 * np.pi * 4.2 * time)
    tone = np.sin(2 * np.pi * frequency * time) + 0.28 * np.sin(2 * np.pi * 2 * frequency * time + 0.3) * np.exp(-time * 4)
    tone += 0.5 * np.sin(2 * np.pi * frequency * 1.003 * time)
    return tone * envelope * tremolo

def bass(note, length):
    time = np.arange(int(length * RATE)) / RATE
    envelope = np.minimum(1, time / 0.02) * np.exp(-time * 1.2)
    return np.tanh(1.5 * np.sin(2 * np.pi * midi_hz(note) * time)) * envelope

def kick():
    time = np.arange(int(0.35 * RATE)) / RATE
    sweep = 50 + 90 * np.exp(-time * 30)
    return np.sin(2 * np.pi * np.cumsum(sweep) / RATE) * np.exp(-time * 9)

def noise_hit(length, decay, low, high):
    time = np.arange(int(length * RATE)) / RATE
    band = butter(2, [low, high], btype="band", fs=RATE, output="sos")
    return sosfilt(band, rng.standard_normal(len(time))) * np.exp(-time * decay)

# Fmaj9 - Em7 - Dm9 - Cmaj7 voicings, one chord per bar.
chords = [[53, 57, 60, 64, 67], [52, 55, 59, 62, 67], [50, 53, 57, 60, 64], [48, 52, 55, 59, 62]]
bass_roots = [41, 40, 38, 36]
bar = 4 * BEAT
swing = BEAT / 2 * 0.62
bar_count = int(seconds / bar) + 1
for bar_index in range(bar_count):
    bar_start = bar_index * bar
    chord = chords[bar_index % 4]
    for voice_index, note in enumerate(chord):
        strum = voice_index * 0.018 + rng.uniform(0, 0.01)
        place(electric_piano(note, bar + 0.4), bar_start + strum, pan=-0.3 + 0.15 * voice_index, gain=0.11)
        place(electric_piano(note + 12, BEAT * 1.5) * 0.4, bar_start + 2.5 * BEAT + strum, pan=0.2, gain=0.06)
    root = bass_roots[bar_index % 4]
    place(bass(root, BEAT * 1.8), bar_start, gain=0.22)
    place(bass(root + 7, BEAT * 1.2), bar_start + 2.5 * BEAT, gain=0.16)
    for beat in range(4):
        beat_start = bar_start + beat * BEAT
        if beat in (0, 2):
            place(kick(), beat_start, gain=0.5)
        if beat == 2 and bar_index % 2:
            place(kick(), beat_start + swing, gain=0.3)
        if beat in (1, 3):
            place(noise_hit(0.25, 14, 900, 5000), beat_start + 0.012, pan=0.1, gain=0.18)
        place(noise_hit(0.06, 60, 6000, 14000), beat_start, pan=0.35, gain=0.07)
        place(noise_hit(0.05, 70, 6000, 14000), beat_start + swing, pan=0.35, gain=0.045)

hiss_filter = butter(2, [800, 9000], btype="band", fs=RATE, output="sos")
hiss = sosfilt(hiss_filter, rng.standard_normal(total)) * 0.006
crackles = np.zeros(total)
for position in rng.integers(0, total, int(seconds * 6)):
    crackles[position] = rng.uniform(0.05, 0.25) * rng.choice([-1, 1])
crackles = sosfilt(butter(2, 2500, btype="high", fs=RATE, output="sos"), crackles)
warmth = butter(3, 3800, btype="low", fs=RATE, output="sos")
stereo = np.stack([sosfilt(warmth, left) + hiss + crackles * 0.5, sosfilt(warmth, right) + hiss + crackles * 0.5], axis=1)
stereo /= np.max(np.abs(stereo)) * 1.12
soundfile.write(out_path, stereo.astype(np.float32), RATE)
print("wrote", out_path, round(seconds, 2), "s")
