"""Regenerate the original mono, 16-bit PCM effects. Python is optional for building the game."""
import math
import random
import struct
import wave
from pathlib import Path

RATE = 22050
# (frequency, seconds). Half-duty pulses mix with a triangle octave.
SCORES = {
    "pickup": [(330, .045), (493.88, .065)],
    "pass": [(523.25, .040), (392, .04), (659.25, .06)],
    "return": [(392, .045), (261.63, .065)],
    "build": [(196, .032), (392, .054), (783.99, .09)],
    "ready": [(392, .07), (493.88, .07), (587.33, .07), (783.99, .16)],
    "evacuating": [(146.83, .06), (185, .06), (220, .06), (293.66, .18)],
    "complete": [(392, .10), (493.88, .10), (587.33, .13), (493.88, .06), (783.99, .26)],
    # A two-note whistle before the prank, followed by the rattle of the wheels.
    "prank-warning": [(698.46, .06), (932.33, .10)],
    "ladder-shove": [(98, .032), (155.56, .025), (87.31, .038), (116.54, .045)],
    # Descending winch chime and a low, short knock when the load settles.
    "pallet-warning": [(587.33, .09), (440, .12)],
    "pallet-down": [(155.56, .02), (103.83, .035), (65.41, .085)],
    "hurt": [(415.30, .036), (277.18, .043), (138.59, .08)],
}

def write_wav(title, samples, rate=RATE):
    with wave.open(str(Path(__file__).with_name("sounds") / (title + ".wav")), "wb") as file:
        file.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        file.writeframes(samples)


for title, notes in SCORES.items():
    samples = bytearray()
    for frequency, duration in notes:
        count = round(duration * RATE)
        for i in range(count):
            t = i / RATE
            phase = (frequency * t) % 1
            env = min(1, i / 65) * (1 - i / count) ** .8
            pulse = 1 if phase < .32 else -0.47
            triangle = 4 * abs((2 * phase) % 1 - .5) - 1
            value = env * (pulse * .7 + triangle * .3)
            samples.extend(struct.pack("<h", round(value * 10500)))
    write_wav(title, samples)

# Three short woofs one third of a second apart.
noise = random.Random(2600)
bark = bytearray()
for beat, (duration, pitch) in enumerate(((.24, 1), (.20, .88), (.24, .96))):
    start = round(beat * RATE / 3)
    bark.extend(bytes(2 * start - len(bark)))
    phase = 0
    for i in range(round(duration * RATE)):
        t = i / RATE
        phase += pitch * (135 + 205 * math.exp(-22 * t)) / RATE
        angle = 2 * math.pi * phase
        voice = .42 * math.sin(angle) + .36 * math.sin(3 * angle) + .22 * math.sin(5 * angle)
        breath = noise.uniform(-1, 1) * .32 * math.exp(-38 * t)
        envelope = min(1, t / .012) * (1 - t / duration) ** 1.4
        bark.extend(struct.pack("<h", round((voice + breath) * envelope * 11500)))
write_wav("bark", bark)

# A distant roll warns the crew. The strike adds a short crack over the decay.
for name, duration, strike in (("storm-warning", .54, False), ("lightning", .78, True)):
    thunder = bytearray()
    noise = random.Random(938)
    rumble = 0
    for i in range(round(duration * RATE)):
        t = i / RATE
        rumble = .96 * rumble + .04 * noise.uniform(-1, 1)
        envelope = min(1, t / (.004 if strike else .18)) * (1 - t / duration) ** 2
        crack = .38 * noise.uniform(-1, 1) * math.exp(-32 * t) if strike else 0
        value = (1.45 * rumble + crack) * envelope * 19300
        thunder.extend(struct.pack("<h", round(value)))
    write_wav(name, thunder)


# Eight bars at 96 BPM. Bass roots and upper voicings are MIDI notes.
MUSIC_RATE = 16000
BEAT = 60 / 96
CHORDS = (
    (48, (60, 64, 67, 71)),  # Cmaj7
    (45, (60, 64, 67, 72)),  # Am7
    (41, (60, 64, 65, 69)),  # Fmaj7
    (43, (59, 62, 67, 69)),  # Gadd9
    (52, (60, 64, 67, 72)),  # C/E
    (45, (60, 64, 69, 71)),  # Amadd9
    (50, (60, 62, 65, 69)),  # Dm7
    (43, (59, 62, 65, 67)),  # G7
)
# Offset, length in beats, and pitch for the lead phrase in each bar.
MELODY = (
    ((0, .8, 76), (1, .4, 79), (1.5, .8, 81), (2.5, 1.15, 79)),
    ((0, .8, 76), (1, .55, 72), (2, 1.1, 74), (3.5, .35, 76)),
    ((0, 1.05, 77), (1.5, .45, 76), (2, .8, 72), (3, .7, 69)),
    ((0, .65, 74), (1, .7, 76), (2, 1.4, 79)),
    ((0, .8, 76), (1, .45, 79), (1.5, .8, 84), (2.5, 1.15, 83)),
    ((0, .9, 81), (1, .45, 79), (1.5, 1.2, 76), (3, .55, 72)),
    ((0, .9, 74), (1, .5, 77), (2, .8, 76), (3, .75, 74)),
    ((0, .9, 71), (1, .55, 74), (2, 1.5, 72)),
)
mix = [0.0] * round(len(CHORDS) * 4 * BEAT * MUSIC_RATE)


def pluck(start, beats, midi, gain, harmonic):
    offset = round(start * BEAT * MUSIC_RATE)
    count = round(beats * BEAT * MUSIC_RATE)
    frequency = 440 * 2 ** ((midi - 69) / 12)
    step = 2 * math.pi * frequency / MUSIC_RATE
    for i in range(count):
        envelope = min(1, i / (MUSIC_RATE * .018), (count - i) / (MUSIC_RATE * .050))
        tone = math.sin(step * i) + harmonic * math.sin(3 * step * i)
        mix[offset + i] += gain * envelope * math.exp(-2.2 * i / count) * tone


for bar, ((bass, harmony), melody) in enumerate(zip(CHORDS, MELODY)):
    start = bar * 4
    pluck(start, 1.25, bass, .25, .08)
    pluck(start + 2, 1.2, bass, .19, .08)
    for beat, voice in ((0.5, 1), (1.5, 2), (2.5, 3), (3.25, 2)):
        pluck(start + beat, .58, harmony[voice], .135, .12)
    pluck(start + 1, .7, harmony[0], .085, .12)
    for beat, length, note in melody:
        pluck(start + beat, length, note, .26, .21)

music = bytearray()
for value in mix:
    music.extend(struct.pack("<h", round(value * 30000)))
write_wav("music", music, MUSIC_RATE)
