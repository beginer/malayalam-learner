#!/usr/bin/env python3
"""
scripts/generate-edge-tts.py
Generates native Malayalam MP3 audio for all letters in data/letters.json
and all words in data/vocabulary.json using Microsoft Edge neural TTS
(ml-IN-SobhanaNeural).

Prerequisites:
  pip install edge-tts

Usage:
  python3 scripts/generate-edge-tts.py
"""

import asyncio
import json
import os
import sys

try:
    import edge_tts
except ImportError:
    print("Error: edge-tts is not installed. Run: pip install edge-tts")
    sys.exit(1)

VOICE = "ml-IN-SobhanaNeural"  # Alternative: ml-IN-MidhunNeural
RATE = "-10%"                  # Slightly slower for learners


async def synthesize(text, out_path):
    communicate = edge_tts.Communicate(text, VOICE, rate=RATE)
    await communicate.save(out_path)
    print(f"  ok    {out_path} ({text})")


async def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    os.chdir(root)

    os.makedirs("audio/letters", exist_ok=True)
    os.makedirs("audio/words", exist_ok=True)

    with open("data/letters.json", encoding="utf-8") as f:
        letters = json.load(f)
    with open("data/vocabulary.json", encoding="utf-8") as f:
        vocab = json.load(f)

    print(f"=== Generating {len(letters)} letters ({VOICE}) ===")
    for ch, info in letters.items():
        key = info.get("audio_key")
        if key:
            await synthesize(ch, f"audio/letters/{key}.mp3")

    print(f"\n=== Generating {len(vocab)} words ({VOICE}) ===")
    for w in vocab:
        key = w.get("audio_key")
        if key:
            await synthesize(w["ml"], f"audio/words/{key}.mp3")

    print("\n✓ edge-tts Malayalam audio generation complete!")


if __name__ == "__main__":
    asyncio.run(main())
