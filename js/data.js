// ============================================================
// data.js — Loads and indexes all JSON data files
// ============================================================

let _letters = {};
let _diacritics = {};
let _vocabById = {};
let _vocabByMl  = {};
let _lessons = [];
let _dailyPhrases = [];
let _dailyAudio = {};

export async function loadAll() {
  const [letters, diacritics, vocab, lessons, daily, dailyAudio] = await Promise.all([
    fetch('data/letters.json').then(r => r.json()),
    fetch('data/diacritics.json').then(r => r.json()),
    fetch('data/vocabulary.json').then(r => r.json()),
    fetch('data/lessons.json').then(r => r.json()),
    fetch('data/daily_phrases.json').then(r => r.json()).catch(() => []),
    fetch('data/daily_audio.json').then(r => r.json()).catch(() => ({})),
  ]);

  _letters      = letters;
  _diacritics   = diacritics;
  _lessons      = lessons;
  _dailyPhrases = daily;
  _dailyAudio   = dailyAudio;

  for (const word of vocab) {
    _vocabById[word.id] = word;
    _vocabByMl[word.ml]  = word;
  }
}

export const getLetter    = char => _letters[char]    ?? null;
export const getDiacritic = char => _diacritics[char] ?? null;
export const getWordById  = id   => _vocabById[id]    ?? null;
export const getWordByMl  = ml   => _vocabByMl[ml]    ?? null;
export const getWord      = key  => _vocabById[key]   ?? _vocabByMl[key] ?? null;
export const getLesson    = id   => _lessons.find(l => l.id === id) ?? null;
export const getAllLessons = ()   => _lessons;

export function getAudioKeyForWord(ml) {
  const known = _vocabByMl[ml];
  if (known) return known.audio_key || known.rom;
  return _dailyAudio[ml] ?? null;
}

export function getRandomDailyPhrase(excludeMl = null) {
  if (!_dailyPhrases.length) return null;
  if (_dailyPhrases.length === 1) return _dailyPhrases[0];
  let pick;
  do {
    pick = _dailyPhrases[Math.floor(Math.random() * _dailyPhrases.length)];
  } while (excludeMl && pick.word_ml === excludeMl);
  return pick;
}
