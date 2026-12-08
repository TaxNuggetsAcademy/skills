"""Speaks each storyboard sentence with Kokoro-82M and records its word timestamps.

Usage: python -I tts.py <storyboard.json> <audio dir>
Writes s00.wav, s01.wav, ... and kokoro-sentences.json (spoken text, tokens with start/end seconds, duration).
"""
import json
import re
import sys

import numpy as np
import soundfile
import torch
from huggingface_hub import hf_hub_download
from kokoro import KModel, KPipeline

SAMPLE_RATE = 24000
KOKORO_REPO = "hexgrad/Kokoro-82M"
# A fixed commit, so a later change to the model repository cannot change what is downloaded.
KOKORO_REVISION = "f3ff3571791e39611d31c381e3a41a3af07b4987"


def kokoro_file(filename):
    return hf_hub_download(repo_id=KOKORO_REPO, filename=filename, revision=KOKORO_REVISION)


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
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = KModel(repo_id=KOKORO_REPO, config=kokoro_file("config.json"), model=kokoro_file("kokoro-v1_0.pth"))
    pipeline = KPipeline(lang_code="b" if voice.startswith("b") else "a", repo_id=KOKORO_REPO, model=model.to(device).eval())
    voice_file = kokoro_file(f"voices/{voice}.pt")
    spoken_sentences = []

    for index, sentence in enumerate(storyboard["sentences"]):
        spoken = spoken_text(sentence["text"], pronunciations)
        chunks, tokens, offset = [], [], 0.0
        for result in pipeline(spoken, voice=voice_file, speed=speed, split_pattern=None):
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
