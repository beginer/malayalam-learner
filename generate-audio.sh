#!/usr/bin/env bash
# ============================================================
# generate-audio.sh
# Generates M4A audio files for the Malayalam Learner app
# using macOS 'say' with Lekha (hi_IN) for accurate Indic
# dental/retroflex/aspirated consonants and Rishi (en_IN)
# for Dravidian 'zh' (ഴ).
#
# Run from the project root:
#   chmod +x generate-audio.sh
#   ./generate-audio.sh
# ============================================================
set -e

LETTERS_DIR="audio/letters"
WORDS_DIR="audio/words"
TMP="/tmp/_ml_audio_tmp.aiff"

mkdir -p "$LETTERS_DIR" "$WORDS_DIR"

say_m4a() {
  local voice="$1"
  local text="$2"
  local out="$3"
  say -v "$voice" "$text" -o "$TMP" 2>/dev/null \
    && afconvert "$TMP" "$out" -f m4af -d aac -b 64000 2>/dev/null \
    && printf '  ok    %s\n' "$out" \
    || printf '  FAIL  %s\n' "$out"
}

echo "=== Vowels (Lekha hi_IN) ==="
say_m4a "Lekha" "अ"    "$LETTERS_DIR/a.m4a"
say_m4a "Lekha" "आ"    "$LETTERS_DIR/aa.m4a"
say_m4a "Lekha" "इ"    "$LETTERS_DIR/i.m4a"
say_m4a "Lekha" "ई"    "$LETTERS_DIR/ii.m4a"
say_m4a "Lekha" "उ"    "$LETTERS_DIR/u.m4a"
say_m4a "Lekha" "ऊ"    "$LETTERS_DIR/uu.m4a"
say_m4a "Lekha" "रु"   "$LETTERS_DIR/ru.m4a"
say_m4a "Lekha" "ए"    "$LETTERS_DIR/e.m4a"
say_m4a "Lekha" "एए"   "$LETTERS_DIR/ee.m4a"
say_m4a "Lekha" "ऐ"    "$LETTERS_DIR/ai.m4a"
say_m4a "Lekha" "ओ"    "$LETTERS_DIR/o.m4a"
say_m4a "Lekha" "ओओ"   "$LETTERS_DIR/oo.m4a"
say_m4a "Lekha" "औ"    "$LETTERS_DIR/au.m4a"

echo "=== Consonants: ka-vargam ==="
say_m4a "Lekha" "क"    "$LETTERS_DIR/ka.m4a"
say_m4a "Lekha" "ख"    "$LETTERS_DIR/kha.m4a"
say_m4a "Lekha" "ग"    "$LETTERS_DIR/ga.m4a"
say_m4a "Lekha" "घ"    "$LETTERS_DIR/gha.m4a"
say_m4a "Lekha" "ङ"    "$LETTERS_DIR/nga.m4a"

echo "=== Consonants: cha-vargam ==="
say_m4a "Lekha" "च"    "$LETTERS_DIR/cha.m4a"
say_m4a "Lekha" "छ"    "$LETTERS_DIR/chha.m4a"
say_m4a "Lekha" "ज"    "$LETTERS_DIR/ja.m4a"
say_m4a "Lekha" "झ"    "$LETTERS_DIR/jha.m4a"
say_m4a "Lekha" "ञ"    "$LETTERS_DIR/nya.m4a"

echo "=== Consonants: retroflex ==="
say_m4a "Lekha" "ट"    "$LETTERS_DIR/ta_r.m4a"
say_m4a "Lekha" "ठ"    "$LETTERS_DIR/tha_r.m4a"
say_m4a "Lekha" "ड"    "$LETTERS_DIR/da_r.m4a"
say_m4a "Lekha" "ढ"    "$LETTERS_DIR/dha_r.m4a"
say_m4a "Lekha" "ण"    "$LETTERS_DIR/na_r.m4a"

echo "=== Consonants: dental ==="
say_m4a "Lekha" "त"    "$LETTERS_DIR/tha_d.m4a"
say_m4a "Lekha" "थ"    "$LETTERS_DIR/thha_d.m4a"
say_m4a "Lekha" "द"    "$LETTERS_DIR/da_d.m4a"
say_m4a "Lekha" "ध"    "$LETTERS_DIR/dha_d.m4a"
say_m4a "Lekha" "न"    "$LETTERS_DIR/na_d.m4a"

echo "=== Consonants: pa-vargam ==="
say_m4a "Lekha" "प"    "$LETTERS_DIR/pa.m4a"
say_m4a "Lekha" "फ"    "$LETTERS_DIR/pha.m4a"
say_m4a "Lekha" "ब"    "$LETTERS_DIR/ba.m4a"
say_m4a "Lekha" "भ"    "$LETTERS_DIR/bha.m4a"
say_m4a "Lekha" "म"    "$LETTERS_DIR/ma.m4a"

echo "=== Consonants: semivowels ==="
say_m4a "Lekha" "य"    "$LETTERS_DIR/ya.m4a"
say_m4a "Lekha" "र"    "$LETTERS_DIR/ra.m4a"
say_m4a "Lekha" "ल"    "$LETTERS_DIR/la.m4a"
say_m4a "Lekha" "व"    "$LETTERS_DIR/va.m4a"

echo "=== Consonants: sibilants ==="
say_m4a "Lekha" "श"    "$LETTERS_DIR/sha_p.m4a"
say_m4a "Lekha" "ष"    "$LETTERS_DIR/sha_r.m4a"
say_m4a "Lekha" "स"    "$LETTERS_DIR/sa.m4a"
say_m4a "Lekha" "ह"    "$LETTERS_DIR/ha.m4a"

echo "=== Consonants: special Malayalam ==="
say_m4a "Lekha" "ळ"    "$LETTERS_DIR/la_r.m4a"
say_m4a "Rishi" "zha"  "$LETTERS_DIR/zha.m4a"
say_m4a "Lekha" "र्र"  "$LETTERS_DIR/rra.m4a"

echo "=== Words: Lesson 1-5 (1981 Kerala Reader) ==="
say_m4a "Lekha" "पर्र"   "$WORDS_DIR/para.m4a"
say_m4a "Lekha" "पन"     "$WORDS_DIR/pana.m4a"
say_m4a "Lekha" "तर्र"   "$WORDS_DIR/thara.m4a"
say_m4a "Lekha" "पत"     "$WORDS_DIR/patha.m4a"
say_m4a "Lekha" "तल"     "$WORDS_DIR/thala.m4a"
say_m4a "Lekha" "पल"     "$WORDS_DIR/pala.m4a"
say_m4a "Lekha" "वल"     "$WORDS_DIR/vala.m4a"
say_m4a "Lekha" "र्रव"   "$WORDS_DIR/rava.m4a"
say_m4a "Lekha" "पर्रव"  "$WORDS_DIR/parava.m4a"

rm -f "$TMP"

echo ""
echo "✓ Audio generation complete (Lekha hi_IN + Rishi en_IN)."
