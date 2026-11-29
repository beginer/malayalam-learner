// ============================================================
// lessons.js — Renders lesson content blocks into the DOM
// ============================================================

import { t } from './i18n.js';
import * as Data from './data.js';

/**
 * Given a lesson object from lessons.json, return a <div> element
 * containing all rendered content blocks.
 */
export function renderLesson(lesson) {
  const wrapper = document.createElement('div');
  wrapper.className = 'lesson';

  for (const block of lesson.content) {
    wrapper.appendChild(_renderBlock(block));
  }

  const daily = Data.getRandomDailyPhrase();
  if (daily) {
    wrapper.appendChild(renderDailyBlock(daily));
  }

  return wrapper;
}

export function renderDailyBlock(item) {
  const el = document.createElement('div');
  el.className = 'lb lb--daily';
  const phraseSentence = _sentence({
    ml: item.phrase_ml,
    rom: item.phrase_rom,
    en: item.phrase_en,
  });

  el.innerHTML = `
    <div class="daily-header">
      <h3 class="lb-heading">Daily Word</h3>
      <button type="button" class="daily-refresh" data-daily-refresh="${item.word_ml}"
              aria-label="Show another daily word">↻ Another</button>
    </div>
    <div class="word-card daily-word-card" role="button" tabindex="0"
         data-daily-word="${item.word_ml}"
         aria-label="Hear ${item.word_ml}, ${item.word_en}">
      <span class="wc-ml ml-text">${item.word_ml}</span>
      <div class="wc-info">
        <span class="wc-rom">${item.word_rom}</span>
        <span class="wc-en">${item.word_en}</span>
      </div>
      <button type="button" class="card-info-btn card-info-btn--word"
              data-info-raw="${item.word_ml}" data-info-rom="${item.word_rom}"
              aria-label="Break down ${item.word_ml}" title="Break down">ⓘ</button>
      <button type="button" class="help-me-btn" aria-label="Reveal meaning and pronunciation">💡 Help me</button>
    </div>
    <div class="daily-phrase">${phraseSentence}</div>`;
  return el;
}

// ——— Block renderers ———

function _renderBlock(block) {
  const el = document.createElement('div');
  el.className = `lb lb--${block.type}`;

  switch (block.type) {
    case 'intro':
      el.innerHTML = `<p class="lb-intro">${block.text}</p>`;
      break;

    case 'section_heading':
      el.innerHTML = `<h3 class="lb-heading">${block.text}</h3>`;
      break;

    case 'letter_grid':
      el.innerHTML = _letterGrid(block.letters);
      break;

    case 'diacritic_grid':
      el.innerHTML = _diacriticGrid(block.diacritics);
      break;

    case 'word_examples':
      el.innerHTML = _wordExamples(block.word_ids);
      break;

    case 'sentence':
      el.innerHTML = _sentence(block);
      break;

    default:
      // Unknown block type — ignore gracefully
      el.style.display = 'none';
  }

  return el;
}

// — Letter grid: tap card for instant audio, ⓘ for details —
function _letterGrid(letters) {
  const cards = letters.map(char => {
    const ld = Data.getLetter(char) || {};
    return `
      <div class="letter-card" role="button" tabindex="0" data-letter="${char}"
           aria-label="Hear ${char}, romanised as ${ld.romanization || ''}">
        <button type="button" class="card-info-btn" data-info-letter="${char}"
                aria-label="Details for ${char}" title="Details">ⓘ</button>
        <span class="lc-glyph ml-text">${char}</span>
        <span class="lc-rom">${ld.romanization || ''}</span>
        <button type="button" class="help-me-btn help-me-btn--sm" aria-label="Reveal pronunciation for ${char}">💡 Help me</button>
      </div>`;
  }).join('');
  return `<div class="letter-grid">${cards}</div>`;
}

// — Diacritic grid: tappable vowel signs & modifiers —
function _diacriticGrid(signs) {
  const cards = signs.map(char => {
    const dd = Data.getDiacritic(char) || {};
    const label = dd.romanization ? `+ ${dd.romanization}` : (dd.type || 'sign');
    return `
      <button class="letter-card diacritic-card" data-diacritic="${char}"
              aria-label="Diacritic ${char}, ${label}">
        <span class="lc-glyph ml-text">${char}</span>
        <span class="lc-rom">${label}</span>
      </button>`;
  }).join('');
  return `<div class="letter-grid">${cards}</div>`;
}

// — Word example cards: tap card for instant audio, ⓘ for details —
function _wordExamples(wordIds) {
  const cards = wordIds.map(id => {
    const w = Data.getWordById(id);
    if (!w) return '';
    return `
      <div class="word-card" role="button" tabindex="0"
           data-word-id="${w.id}"
           aria-label="Hear ${w.ml}, ${w.en}">
        <span class="wc-ml ml-text">${w.ml}</span>
        <div class="wc-info">
          <span class="wc-rom">${w.rom}</span>
          <span class="wc-en">${w.en}</span>
        </div>
        <button type="button" class="card-info-btn card-info-btn--word" data-info-word="${w.id}"
                aria-label="Details and breakdown for ${w.ml}" title="Details &amp; breakdown">ⓘ</button>
        <button type="button" class="help-me-btn" aria-label="Reveal meaning and pronunciation for ${w.ml}">💡 Help me</button>
      </div>`;
  }).join('');
  return `<div class="word-examples">${cards}</div>`;
}

// — Example sentence with tappable words —
function _sentence(block) {
  const mlWords = block.ml.split(/\s+/);
  const annotated = mlWords.map(raw => {
    const clean = raw.replace(/[.,?!:;'"“”‘’—\-()]/g, '');
    const wordData = Data.getWordByMl(clean);
    if (wordData) {
      return `<span class="sent-word ml-text interactive"
                    data-word-id="${wordData.id}"
                    role="button" tabindex="0"
                    title="${wordData.en}">${raw}</span>`;
    }
    if (/[\u0D00-\u0D7F]/.test(clean)) {
      return `<span class="sent-word ml-text interactive"
                    data-raw-word="${clean}"
                    role="button" tabindex="0"
                    title="Tap to break down">${raw}</span>`;
    }
    return `<span class="sent-word ml-text">${raw}</span>`;
  }).join(' ');

  return `
    <div class="lb-sentence">
      <div class="sent-ml">${annotated}</div>
      <div class="sent-rom">${block.rom}</div>
      <div class="sent-en">${block.en}</div>
      <button type="button" class="help-me-btn help-me-btn--sent" aria-label="Reveal sentence translation and pronunciation">💡 Help me</button>
      <div class="sent-peek" hidden></div>
    </div>`;
}
