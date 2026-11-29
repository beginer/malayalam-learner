// ============================================================
// tokenizer.js — Malayalam grapheme cluster splitter
// Splits a Malayalam string into akshara (syllabic) units
// ============================================================

export function tokenize(text) {
  const tokens = [];
  let i = 0;

  while (i < text.length) {
    const ch = text[i];

    // Whitespace
    if (/\s/.test(ch)) {
      tokens.push({ type: 'space', char: ch, components: [] });
      i++;
      continue;
    }

    // Punctuation / non-Malayalam
    if (!isMalayalam(ch)) {
      tokens.push({ type: 'other', char: ch, components: [] });
      i++;
      continue;
    }

    // Independent vowel (U+0D05–U+0D14)
    if (isIndependentVowel(ch)) {
      const components = [{ type: 'vowel', char: ch }];
      let cluster = ch;
      i++;
      // Optionally followed by anusvara / visarga
      if (i < text.length && isAyoot(text[i])) {
        components.push({ type: 'anusvara', char: text[i] });
        cluster += text[i++];
      } else if (i < text.length && isVisarga(text[i])) {
        components.push({ type: 'visarga', char: text[i] });
        cluster += text[i++];
      }
      tokens.push({ type: 'vowel', char: cluster, components });
      continue;
    }

    // Consonant or chillu → begin an akshara
    if (isConsonant(ch) || isChillu(ch)) {
      let cluster = ch;
      const components = [{ type: 'consonant', char: ch }];
      i++;

      // Gobble up conjuncts: (virama + consonant)* 
      while (i < text.length && isVirama(text[i])) {
        const next = text[i + 1];
        if (next && (isConsonant(next) || isChillu(next))) {
          // Conjunct: virama joins two consonants
          components.push({ type: 'virama', char: text[i] });
          components.push({ type: 'consonant', char: next });
          cluster += text[i] + next;
          i += 2;
        } else {
          // Virama at end (chandrakala — explicit no-vowel)
          components.push({ type: 'virama', char: text[i] });
          cluster += text[i++];
          break;
        }
      }

      // Vowel sign
      if (i < text.length && isVowelSign(text[i])) {
        components.push({ type: 'vowel_sign', char: text[i] });
        cluster += text[i++];
      }

      // Anusvara / visarga following the akshara
      if (i < text.length && isAyoot(text[i])) {
        components.push({ type: 'anusvara', char: text[i] });
        cluster += text[i++];
      } else if (i < text.length && isVisarga(text[i])) {
        components.push({ type: 'visarga', char: text[i] });
        cluster += text[i++];
      }

      tokens.push({ type: 'akshara', char: cluster, components });
      continue;
    }

    // Fallthrough: unknown character
    tokens.push({ type: 'other', char: ch, components: [] });
    i++;
  }

  return tokens;
}

// ——— character class helpers ———
function isMalayalam(ch) {
  const cp = ch.codePointAt(0);
  return (cp >= 0x0D00 && cp <= 0x0D7F);
}
function isIndependentVowel(ch) {
  const cp = ch.codePointAt(0);
  return cp >= 0x0D05 && cp <= 0x0D14;
}
function isConsonant(ch) {
  const cp = ch.codePointAt(0);
  return (cp >= 0x0D15 && cp <= 0x0D39) || cp === 0x0D3D;
}
function isChillu(ch) {
  const cp = ch.codePointAt(0);
  return cp >= 0x0D7A && cp <= 0x0D7F;
}
function isVowelSign(ch) {
  const cp = ch.codePointAt(0);
  return (cp >= 0x0D3E && cp <= 0x0D44)
      || (cp >= 0x0D46 && cp <= 0x0D48)
      || (cp >= 0x0D4A && cp <= 0x0D4C)
      || cp === 0x0D57; // ൗ
}
function isVirama(ch) { return ch.codePointAt(0) === 0x0D4D; }
function isAyoot(ch)  { return ch.codePointAt(0) === 0x0D02; }
function isVisarga(ch){ return ch.codePointAt(0) === 0x0D03; }
