# Learn Malayalam 📖

An interactive, mobile-optimised web app for learning Malayalam — built around a 1981 Kerala state Grade 1 textbook. No server, no build step, works offline after first load, deployable to GitHub Pages.

---

## Quick Start (local)

```bash
# From the project root — pick one:
npx serve .                     # Node.js
python3 -m http.server 8080     # Python 3
php -S localhost:8080           # PHP
```

Then open **http://localhost:8080** in your browser.

> **Do not open `index.html` directly** via `file://` — ES modules won't load.

---

## How It Works

| You tap… | You see… |
|----------|----------|
| A **word card** | Meaning · phonetic romanization · audio button · "Break it down" |
| **Break it down** | Each syllable (akshara) as a chip |
| A **syllable chip** | Its components: base consonant + modifiers |
| A **consonant** | Phoneme, description, example word |
| A **vowel sign / diacritic** | What it does, with a worked example (ക + ാ = കാ) |
| A **letter card** | Full letter info with audio |

---

## Generating Audio

### Quick (macOS built-in, English approximations)

```bash
chmod +x generate-audio.sh
./generate-audio.sh
```

Requires macOS `say` and `afconvert` (included in every macOS install).  
These are English phonetic approximations — good enough for a prototype.

### Authentic Malayalam Audio (recommended)

Replace the generated `.m4a` files with real Malayalam recordings.

**Option A — Google Cloud TTS** (`ml-IN-Standard-A` voice):

```bash
# Install gcloud CLI and authenticate, then:
python3 scripts/generate-gtts.py    # (create this script using the Cloud TTS API)
```

**Option B — Native speaker recordings**  
Record each letter and word (MP3 or M4A), place them in:
- `audio/letters/<audio_key>.m4a`  — see `data/letters.json` for keys
- `audio/words/<audio_key>.m4a`    — see `data/vocabulary.json` for keys

The app tries `m4a → mp3 → ogg` in order, then falls back to Web Speech API (`ml-IN`).

---

## Project Structure

```
malayalam-learner/
├── index.html              # App shell
├── css/style.css           # All styles (mobile-first)
├── js/
│   ├── app.js              # Main controller, routing
│   ├── lessons.js          # Lesson block renderer
│   ├── popover.js          # Interactive popover (5 view modes)
│   ├── tokenizer.js        # Malayalam Unicode grapheme splitter
│   ├── data.js             # JSON loader & lookup API
│   ├── audio.js            # File + Web Speech API audio
│   └── i18n.js             # Localisation (t() function)
├── data/
│   ├── letters.json        # Full Malayalam alphabet (53 letters)
│   ├── diacritics.json     # Vowel signs, virama, anusvara, visarga
│   ├── vocabulary.json     # Lesson 1–5 vocabulary
│   └── lessons.json        # Lesson definitions & content blocks
├── i18n/
│   └── en.json             # All UI strings (add new files to localise)
├── audio/
│   ├── letters/            # One .m4a per letter audio_key
│   └── words/              # One .m4a per vocabulary word
└── pages/                  # Textbook page images (add your own)
```

---

## Adding More Lessons

Edit `data/lessons.json` — append a new lesson object:

```jsonc
{
  "id": 6,
  "title": "Consonants: ക, ഖ, ഗ",
  "page": 8,
  "letters_introduced": ["ക", "ഖ", "ഗ"],
  "content": [
    { "type": "intro", "text": "Now we meet the first consonants…" },
    { "type": "letter_grid", "letters": ["ക", "ഖ", "ഗ"] },
    { "type": "word_examples", "word_ids": ["w018", "w019"] },
    { "type": "sentence", "ml": "കാക്ക കരയുന്നു", "rom": "kaakka karayunu", "en": "The crow is crying." }
  ]
}
```

Then add the new words to `data/vocabulary.json`.

---

## Adding a Textbook Page Image

1. Convert the PDF page to WebP: `magick input.pdf[7] -quality 85 pages/page-08.webp`
2. Add a content block to that lesson in `lessons.json`:
   ```jsonc
   { "type": "page_image", "src": "pages/page-08.webp", "alt": "Textbook page 8" }
   ```
3. The `lessons.js` renderer will display it (the block type is ignored gracefully for now — add a handler when ready).

---

## Localisation

To add a new UI language (e.g. Spanish):
1. Copy `i18n/en.json` → `i18n/es.json` and translate the values.
2. In `js/app.js`, change `loadLang('en')` → `loadLang('es')` (or detect from browser).
3. All lesson/word content strings are in `data/` files and are separate from UI strings.

---

## Deploying to GitHub Pages

```bash
# 1. Create a GitHub repository (e.g. "malayalam-learner")
# 2. Push all files to the main branch:
git init && git add . && git commit -m "initial"
git remote add origin https://github.com/<you>/malayalam-learner.git
git push -u origin main

# 3. In GitHub: Settings → Pages → Source: main / (root)
# 4. Live at: https://<you>.github.io/malayalam-learner
```

No CI, no npm, no build step needed.

---

## Browser Support

| Browser | Audio files | Web Speech TTS |
|---------|------------|----------------|
| Chrome (Android/Desktop) | ✅ | ✅ ml-IN voice |
| Safari (iOS/macOS) | ✅ M4A | ⚠️ Limited ml-IN support |
| Firefox | ✅ | ⚠️ Limited |
| Edge | ✅ | ✅ |

---

## Content Note

The first 5 lessons follow the standard Kerala SCERT Grade 1 Malayalam curriculum vowel sequence (അ, ആ, ഇ/ഈ, ഉ/ഊ, എ/ഏ). Match this to your specific textbook by editing `data/lessons.json` and `data/vocabulary.json`.
