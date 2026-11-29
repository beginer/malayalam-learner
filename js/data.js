// ============================================================
// data.js — Loads and indexes all JSON data files
// ============================================================

let _letters = {};
let _diacritics = {};
let _vocabById = {};
let _vocabByMl  = {};
let _lessons = [];

export async function loadAll() {
  const [letters, diacritics, vocab, lessons] = await Promise.all([
    fetch('data/letters.json').then(r => r.json()),
    fetch('data/diacritics.json').then(r => r.json()),
    fetch('data/vocabulary.json').then(r => r.json()),
    fetch('data/lessons.json').then(r => r.json()),
  ]);

  _letters    = letters;
  _diacritics = diacritics;
  _lessons    = lessons;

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
