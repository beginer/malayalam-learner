#!/usr/bin/env bash
# ============================================================
# scripts/generate-gemini-letters.sh
# Regenerates ONLY the alphabet/letter audio files in
# audio/letters/ using Gemini 3.8 Flash TTS with a gentle,
# melodic Kerala classroom singing/lengthening cadence.
#
# Prerequisites:
#   export GEMINI_API_KEY="your-api-key"
#   ./scripts/generate-gemini-letters.sh
# ============================================================
set -euo pipefail

if [[ -z "${GEMINI_API_KEY:-}" ]]; then
  echo "Error: GEMINI_API_KEY is not set."
  echo "Run: export GEMINI_API_KEY=\"your-api-key\""
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$ROOT_DIR"

mkdir -p audio/letters

python3 - <<'PY'
import base64, json, os, subprocess, sys, time, urllib.error, urllib.request

api_key = os.environ["GEMINI_API_KEY"].strip()
url = "https://generativelanguage.googleapis.com/v1beta/interactions"
tmp_wav = "/tmp/_ml_gemini_letter.wav"

LETTER_STYLE = (
    "warm Kerala schoolteacher voice, gentle melodic singing cadence with a "
    "slight, natural lengthening of the vowel sound as when teaching the Malayalam alphabet"
)
RRA_STYLE = (
    "warm Kerala schoolteacher voice, gentle melodic singing cadence with a "
    "slight lengthening; pronounce the Malayalam hard alveolar trill 'റ' "
    "(rolled rra, distinct from soft 'ര')"
)


def synthesize(ml_text, style, out_m4a):
    payload = {
        "model": "gemini-3.8-flash-tts",
        "input": [{
            "type": "user_input",
            "content": [{
                "type": "text",
                "text": ml_text,
                "annotations": [{
                    "type": "speech_metadata",
                    "style": style,
                }],
            }],
        }],
        "response_format": {"type": "audio"},
        "generation_config": {
            "speech_config": [{"voice": "Kore"}],
        },
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
        },
        method="POST",
    )

    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            break
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="replace")
            if e.code == 429 and attempt < 2:
                time.sleep(3 * (attempt + 1))
                continue
            print(f"  FAIL  {out_m4a} ({ml_text}): HTTP {e.code}: {err_body[:200]}", file=sys.stderr)
            return
    else:
        return

    audio_b64 = (data.get("output_audio") or {}).get("data")
    if not audio_b64:
        for step in data.get("steps", []):
            if step.get("type") == "model_output":
                for item in step.get("content", []):
                    if item.get("type") == "audio" and item.get("data"):
                        audio_b64 = item["data"]

    if not audio_b64:
        print(f"  FAIL  {out_m4a} ({ml_text}): no audio in response", file=sys.stderr)
        return

    with open(tmp_wav, "wb") as f:
        f.write(base64.b64decode(audio_b64))
    subprocess.run(["afconvert", tmp_wav, out_m4a, "-f", "m4af", "-d", "aac", "-b", "64000"], check=True)
    print(f"  ok    {out_m4a} ({ml_text})")


with open("data/letters.json", encoding="utf-8") as f:
    letters = json.load(f)

print(f"=== Regenerating {len(letters)} letters (gentle singing cadence) ===")
for ch, info in letters.items():
    key = info.get("audio_key")
    if not key:
        continue
    style = RRA_STYLE if ch == "റ" else LETTER_STYLE
    synthesize(ch, style, f"audio/letters/{key}.m4a")

if os.path.exists(tmp_wav):
    os.remove(tmp_wav)
print("\n✓ Letter audio regeneration complete!")
PY
