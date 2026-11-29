#!/usr/bin/env bash
# ============================================================
# scripts/generate-gemini-audio.sh
# Generates native Malayalam audio using Gemini 3.8 Flash TTS
# (Interactions REST API) with speech_metadata style control:
#   - Letters: warm, melodic, slightly elongated Kerala
#     schoolteacher cadence (like chanting the alphabet)
#   - Words: warm, clear, unhurried teacher pronunciation
#
# Prerequisites:
#   export GEMINI_API_KEY="your-api-key"
#   ./scripts/generate-gemini-audio.sh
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

LETTERS_DIR="audio/letters"
WORDS_DIR="audio/words"
TMP_WAV="/tmp/_ml_gemini_tts.wav"

mkdir -p "$LETTERS_DIR" "$WORDS_DIR"

tts_styled_m4a() {
  local ml_text="$1"
  local style="$2"
  local out="$3"
  rm -f "$TMP_WAV"

  if ML_TEXT="$ml_text" STYLE="$style" TMP_WAV="$TMP_WAV" python3 - <<'PY'
import base64, json, os, sys, urllib.error, urllib.request

api_key = os.environ["GEMINI_API_KEY"].strip()
url = "https://generativelanguage.googleapis.com/v1beta/interactions"
payload = {
    "model": "gemini-3.8-flash-tts",
    "input": [{
        "type": "user_input",
        "content": [{
            "type": "text",
            "text": os.environ["ML_TEXT"],
            "annotations": [{
                "type": "speech_metadata",
                "style": os.environ["STYLE"],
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
try:
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))
except urllib.error.HTTPError as e:
    err_body = e.read().decode("utf-8", errors="replace")
    print(f"HTTP {e.code} {e.reason}: {err_body}", file=sys.stderr)
    sys.exit(1)

# In raw REST JSON, audio lives in steps[].content[] (type == "audio")
audio_b64 = (data.get("output_audio") or {}).get("data")
if not audio_b64:
    for step in data.get("steps", []):
        if step.get("type") == "model_output":
            for item in step.get("content", []):
                if item.get("type") == "audio" and item.get("data"):
                    audio_b64 = item["data"]

if not audio_b64:
    print("No audio in response:", json.dumps(data)[:400], file=sys.stderr)
    sys.exit(1)

with open(os.environ["TMP_WAV"], "wb") as f:
    f.write(base64.b64decode(audio_b64))
PY
  then
    afconvert "$TMP_WAV" "$out" -f m4af -d aac -b 64000
    printf '  ok    %s (%s)\n' "$out" "$ml_text"
  else
    printf '  FAIL  %s (%s)\n' "$out" "$ml_text"
  fi
}

LETTER_STYLE="natural, clear Malayalam teacher pronunciation, slightly unhurried and crisp without exaggerating or singing"
RRA_STYLE="natural, clear Malayalam teacher pronunciation; pronounce the Malayalam hard alveolar trill 'റ' (rolled rra, distinct from soft 'ര') cleanly without exaggerating"
WORD_STYLE="natural, clear, unhurried Malayalam teacher pronunciation"

echo "=== Generating Lesson 1-5 Letters (melodic teacher cadence) ==="
tts_styled_m4a "പ" "$LETTER_STYLE" "$LETTERS_DIR/pa.m4a"
tts_styled_m4a "റ" "$RRA_STYLE"    "$LETTERS_DIR/rra.m4a"
tts_styled_m4a "ന" "$LETTER_STYLE" "$LETTERS_DIR/na_d.m4a"
tts_styled_m4a "ത" "$LETTER_STYLE" "$LETTERS_DIR/tha_d.m4a"
tts_styled_m4a "ല" "$LETTER_STYLE" "$LETTERS_DIR/la.m4a"
tts_styled_m4a "വ" "$LETTER_STYLE" "$LETTERS_DIR/va.m4a"

echo "=== Generating Lesson 1-5 Words (clear teacher cadence) ==="
tts_styled_m4a "പറ"  "$WORD_STYLE" "$WORDS_DIR/para.m4a"
tts_styled_m4a "പന"  "$WORD_STYLE" "$WORDS_DIR/pana.m4a"
tts_styled_m4a "തറ"  "$WORD_STYLE" "$WORDS_DIR/thara.m4a"
tts_styled_m4a "പത"  "$WORD_STYLE" "$WORDS_DIR/patha.m4a"
tts_styled_m4a "തല"  "$WORD_STYLE" "$WORDS_DIR/thala.m4a"
tts_styled_m4a "പല"  "$WORD_STYLE" "$WORDS_DIR/pala.m4a"
tts_styled_m4a "വല"  "$WORD_STYLE" "$WORDS_DIR/vala.m4a"
tts_styled_m4a "റവ"  "$WORD_STYLE" "$WORDS_DIR/rava.m4a"
tts_styled_m4a "പറവ" "$WORD_STYLE" "$WORDS_DIR/parava.m4a"

rm -f "$TMP_WAV"
echo ""
echo "✓ Native Malayalam audio generation complete!"
