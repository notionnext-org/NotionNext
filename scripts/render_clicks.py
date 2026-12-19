"""Synthesize four 300 ms Endspace UI cues. Requires NumPy."""
from pathlib import Path
import wave
import numpy as np

rate = 48000
time = np.arange(14400) / rate
rng = np.random.RandomState(904)


def pulse(delay, decay, hz, level, width=0, attack=0.35):
    """Milliseconds, Hz and linear RMS. Width selects a filtered noise burst."""
    t = np.maximum(time * 1000 - delay, 0)
    envelope = (1 - np.exp(-t / attack)) * np.exp(-t / decay)
    if width:
        freq = np.fft.rfftfreq(len(t), 1 / rate)
        band = np.exp(-.5 * ((freq - hz) / width) ** 2)
        carrier = np.fft.irfft(np.fft.rfft(rng.randn(len(t))) * band)
        carrier /= carrier.std()
    else:
        carrier = np.sqrt(2) * np.sin(.002 * np.pi * hz * t)
    return level * envelope * carrier


def render(*layers):
    signal = sum(layers) * np.clip((time[-1] - time) / .035, 0, 1)
    return .19 * np.tanh(signal / .19)


# A dry contact followed by a low pressure pulse and scattered reflections.
tap = render(
    pulse(0, 8, 3250, .029, 960), pulse(1, 19, 6960, .014),
    pulse(3, 118, 57, .014, attack=14), pulse(48, 95, 46, .008, attack=20),
    pulse(13, 98, 13240, .005), pulse(66, 58, 3950, .004, 1450),
    pulse(139, 44, 1790, .005, 560), pulse(216, 27, 6940, .003, 210))

# A bright latch, with the second contact higher than the first.
opening = render(
    pulse(0, 11, 6280, .023, 710), pulse(2, 47, 74, .016, attack=4),
    pulse(6, 22, 6940, .012), pulse(43, 11, 11500, .015, 2400),
    pulse(47, 57, 7830, .006), pulse(114, 38, 6650, .006, 380))

closing = render(
    pulse(0, 6, 4350, .034, 2200), pulse(3, 72, 13910, .006),
    pulse(1, 40, 107, .0066), pulse(38, 16, 7200, .009, 1100),
    pulse(79, 26, 3260, .007, 900), pulse(124, 38, 10900, .005, 2800),
    pulse(163, 31, 1730, .006, 430))

# Two separated detents with a quiet bass swell between them.
menu = render(
    pulse(0, 16, 596, .039, attack=2), pulse(1, 12, 10400, .029, 2100),
    pulse(5, 33, 93, .014), pulse(59, 74, 63, .013, attack=13),
    pulse(109, 12, 594, .028), pulse(110, 9, 8450, .019, 1370),
    pulse(115, 43, 105, .008))

path = Path(__file__).resolve().parents[1] / 'public/audio/endspace/interface.wav'
with wave.open(str(path), 'wb') as out:
    out.setparams((1, 2, rate, 0, 'NONE', 'NONE'))
    samples = np.concatenate([tap, opening, closing, menu])
    out.writeframes((samples * 32767).round().astype('<i2').tobytes())
