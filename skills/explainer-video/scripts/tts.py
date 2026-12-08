"""Speaks each storyboard sentence with Kokoro-82M and records its word timestamps.

Usage: python -I tts.py <storyboard.json> <audio dir>
Writes s00.wav, s01.wav, ... and kokoro-sentences.json (spoken text, tokens with start/end seconds, duration).
"""
import json
import re
import sys

import numpy as np
import soundfile
from kokoro import KPipeline

SAMPLE_RATE = 24000


def spoken_text(text, pronunciations):
    """Applies whole-word pronunciation respellings, longest first, the same way build.mjs aligns them."""
    for written in sorted(pronunciations, key=len, reverse=True):
        text = re.sub(rf"(?<![\w]){re.escape(written)}(?![\w])", pronunciations[written], text)
    return text


def main():
    storyboard_path, audio_dir = sys.argv[1:3]
    storyboard = json.load(open(storyboard_path))
    voice = storyboard.get("voice", "af_heart")
    speed = storyboard.get("speed", 1.1)
    pronunciations = storyboard.get("pronunciations", {})
    pipeline = KPipeline(lang_code="b" if voice.startswith("b") else "a", repo_id="hexgrad/Kokoro-82M")
    spoken_sentences = []

    for index, sentence in enumerate(storyboard["sentences"]):
        spoken = spoken_text(sentence["text"], pronunciations)
        chunks, tokens, offset = [], [], 0.0
        for result in pipeline(spoken, voice=voice, speed=speed, split_pattern=None):
            audio = result.audio.numpy()
            for token in result.tokens or []:
                if token.start_ts is not None and token.end_ts is not None:
                    tokens.append({"text": token.text, "start": token.start_ts + offset, "end": token.end_ts + offset})
            chunks.append(audio)
            offset += len(audio) / SAMPLE_RATE
        soundfile.write(f"{audio_dir}/s{index:02d}.wav", np.concatenate(chunks), SAMPLE_RATE)
        spoken_sentences.append({"id": sentence["id"], "spoken": spoken, "tokens": tokens, "duration": offset})
        print(f"{sentence['id']}: {offset:.2f}s  {spoken}")

    json.dump({"voice": voice, "speed": speed, "sentences": spoken_sentences}, open(f"{audio_dir}/kokoro-sentences.json", "w"), indent=1)


main()
