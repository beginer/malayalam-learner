#!/usr/bin/env bash
# ============================================================
# scripts/generate-gemini-audio.sh
# Generates native Malayalam audio using the Gemini API CLI
# (gemini-3.8-flash-tts) and converts WAV → M4A for the web app.
#
# Prerequisites:
#   1. Install gemini-api CLI:
#      curl -fsSL https://raw.githubusercontent.com/google-gemini/gemini-api-cli/main/scripts/install.sh | bash
#   2. Authenticate (one of):
#      export GEMINI_API_KEY="your-api-key"
#      # or: gemini-api configure --api-key "your-api-key"
#   3. Run from the project root:
#      chmod +x scripts/generate-gemini-audio.sh
#      ./scripts/generate-gemini-audio.sh
# ============================================================
set -euo pipefail

if ! command -v gemini-api >/dev/null 2>&1; then
  echo "Error: gemini-api CLI is not installed."
  echo "Install it with:"
  echo "  curl -fsSL https://raw.githubusercontent.com/google-gemini/gemini-api-cli/main/scripts/install.sh | bash"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$ROOT_DIR"

LETTERS_DIR="audio/letters"
WORDS_DIR="audio/words"
TMP_WAV="/tmp/_ml_gemini_tts.wav"
MODEL="gemini-3.8-flash-tts"
VOICE="Kore"

mkdir -p "$LETTERS_DIR" "$WORDS_DIR"

tts_m4a() {
  local ml_text="$1"
  local out="$2"
  rm -f "$TMP_WAV"
  if gemini-api tts "$ml_text" -m "$MODEL" -v "$VOICE" --language ml-IN --out "$TMP_WAV" >/dev/null; then
    afconvert "$TMP_WAV" "$out" -f m4af -d aac -b 64000
    printf '  ok    %s (%s)\n' "$out" "$ml_text"
  else
    printf '  FAIL  %s (%s)\n' "$out" "$ml_text"
  fi
}

echo "=== Generating Lesson 1-5 Letters via Gemini TTS ==="
tts_m4a "പ" "$LETTERS_DIR/pa.m4a"
tts_m4a "റ" "$LETTERS_DIR/rra.m4a"
tts_m4a "ന" "$LETTERS_DIR/na_d.m4a"
tts_m4a "ത" "$LETTERS_DIR/tha_d.m4a"
tts_m4a "ല" "$LETTERS_DIR/la.m4a"
tts_m4a "വ" "$LETTERS_DIR/va.m4a"

echo "=== Generating Lesson 1-5 Words via Gemini TTS ==="
tts_m4a "പറ"  "$WORDS_DIR/para.m4a"
tts_m4a "പന"  "$WORDS_DIR/pana.m4a"
tts_m4a "തറ"  "$WORDS_DIR/thara.m4a"
tts_m4a "പത"  "$WORDS_DIR/patha.m4a"
tts_m4a "തല"  "$WORDS_DIR/thala.m4a"
tts_m4a "പല"  "$WORDS_DIR/pala.m4a"
tts_m4a "വല"  "$WORDS_DIR/vala.m4a"
tts_m4a "റവ"  "$WORDS_DIR/rava.m4a"
tts_m4a "പറവ" "$WORDS_DIR/parava.m4a"

rm -f "$TMP_WAV"
echo ""
echo "✓ Native Malayalam audio generation complete!"
