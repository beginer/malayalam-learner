// ============================================================
// app.js — Main controller: routing, navigation, event wiring
// ============================================================

import { loadLang } from './i18n.js';
import { loadAll, getLesson, getAllLessons, getWordById, getAudioKeyForWord, getLetter, getRandomDailyPhrase } from './data.js';
import { renderLesson, renderDailyBlock } from './lessons.js';
import * as Audio from './audio.js';

let _popoverPromise = null;
async function getPopover() {
  if (!_popoverPromise) {
    _popoverPromise = import('./popover.js').then(mod => {
      mod.init();
      return mod;
    });
  }
  return _popoverPromise;
}

let _currentId = 1;
let _totalLessons = 0;

// ——— Bootstrap ———

async function init() {
  // Show loading state
  document.getElementById('lesson-title').textContent = 'Loading…';

  try {
    await Promise.all([
      loadLang('en'),
      loadAll(),
    ]);
  } catch (err) {
    console.error('Failed to load data:', err);
    document.getElementById('lesson-content').innerHTML =
      `<div class="error-msg">
        <p>⚠️ Could not load app data.</p>
        <p>Please serve this app via a web server (not file://).</p>
        <p>Try: <code>npx serve .</code> or <code>python3 -m http.server 8080</code></p>
      </div>`;
    return;
  }

  _totalLessons = getAllLessons().length;

  _setupNavigation();
  _setupTestMode();
  _setupRetroMode();
  _setupEventDelegation();
  _setupDots();

  // Navigate to lesson from URL hash, or lesson 1
  const hashId = parseInt(window.location.hash.replace('#lesson-', ''), 10);
  _navigateTo(isNaN(hashId) ? 1 : hashId);
}

// ——— Navigation ———

function _setupNavigation() {
  document.getElementById('btn-prev').addEventListener('click', () => {
    if (_currentId > 1) _navigateTo(_currentId - 1);
  });
  document.getElementById('btn-next').addEventListener('click', () => {
    if (_currentId < _totalLessons) _navigateTo(_currentId + 1);
  });
  window.addEventListener('hashchange', () => {
    const id = parseInt(window.location.hash.replace('#lesson-', ''), 10);
    if (!isNaN(id) && id !== _currentId) _navigateTo(id);
  });
}

function _setupTestMode() {
  const btn = document.getElementById('btn-test-mode');
  const content = document.getElementById('lesson-content');
  if (!btn || !content) return;

  btn.addEventListener('click', () => {
    const active = content.classList.toggle('test-mode');
    btn.setAttribute('aria-pressed', String(active));
    btn.classList.toggle('is-active', active);
    btn.textContent = active ? '👁 Show All' : '🧠 Test Me';
    if (!active) {
      content.querySelectorAll('.is-revealed').forEach(el => el.classList.remove('is-revealed'));
    }
  });
}

function _setupRetroMode() {
  const btn = document.getElementById('btn-retro-mode');
  if (!btn) return;

  const apply = (on) => {
    document.body.classList.toggle('retro-mode', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.classList.toggle('is-active', on);
    btn.textContent = on ? '✨ Modern' : '📜 Retro';
  };

  apply(localStorage.getItem('ml_retro_mode') === '1');

  btn.addEventListener('click', () => {
    const next = !document.body.classList.contains('retro-mode');
    localStorage.setItem('ml_retro_mode', next ? '1' : '0');
    apply(next);
  });
}

function _setupDots() {
  const select = document.getElementById('lesson-select');
  if (!select) return;
  select.innerHTML = getAllLessons().map(l =>
    `<option value="${l.id}">Lesson ${l.id}</option>`
  ).join('');
  select.addEventListener('change', e => {
    _navigateTo(parseInt(e.target.value, 10));
  });
}

function _navigateTo(id) {
  const lesson = getLesson(id);
  if (!lesson) return;

  _currentId = id;
  history.replaceState(null, '', `#lesson-${id}`);

  // Header
  document.getElementById('lesson-title').textContent   = lesson.title;
  document.getElementById('lesson-counter').textContent = `${id} / ${_totalLessons}`;

  // Picker
  const select = document.getElementById('lesson-select');
  if (select) select.value = String(id);

  // Render content
  const container = document.getElementById('lesson-content');
  container.innerHTML = '';
  container.appendChild(renderLesson(lesson));
  container.scrollTop = 0;
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Nav buttons
  document.getElementById('btn-prev').disabled = id === 1;
  document.getElementById('btn-next').disabled = id === _totalLessons;
}

// ——— Event delegation (single listener on content area) ———

function _setupEventDelegation() {
  const content = document.getElementById('lesson-content');

  content.addEventListener('click', e => {
    _handleInteraction(e.target, e);
  });

  // Keyboard activation for elements with role="button" / tabindex
  content.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      _handleInteraction(e.target, e);
    }
  });
}

function _flashPlaying(el) {
  el.classList.remove('is-playing');
  void el.offsetWidth;
  el.classList.add('is-playing');
  setTimeout(() => el.classList.remove('is-playing'), 500);
}

function _showSentencePeek(sentEl, { ml, rom, en, wordId, rawWord }) {
  const box = sentEl.closest('.lb-sentence');
  const peek = box && box.querySelector('.sent-peek');
  if (!peek) return;
  const infoAttr = wordId ? `data-info-word="${wordId}"` : `data-info-raw="${rawWord}"`;
  const summary = rom ? `<span class="sp-rom">${rom}</span> — <span class="sp-en">${en}</span>` : `<span class="sp-en">Tap Details to break down letters</span>`;
  peek.innerHTML = `
    <span class="sp-ml ml-text">${ml}</span>
    <span class="sp-meta">${summary}</span>
    <button type="button" class="sp-btn" ${infoAttr}>ⓘ Details</button>`;
  peek.hidden = false;
}

async function _handleInteraction(target) {
  // 0. "Help me" reveal button in Test Me mode
  const helpBtn = target.closest('.help-me-btn');
  if (helpBtn) {
    const host = helpBtn.closest('.letter-card, .word-card, .lb-sentence');
    if (host) host.classList.add('is-revealed');
    return;
  }

  // 1. Explicit info/details button -> lazy-load popover & open
  const infoLetter = target.closest('[data-info-letter]');
  if (infoLetter) {
    const pv = await getPopover();
    pv.openLetter(infoLetter.dataset.infoLetter);
    return;
  }

  const infoWord = target.closest('[data-info-word]');
  if (infoWord) {
    const word = getWordById(infoWord.dataset.infoWord);
    if (word) {
      const pv = await getPopover();
      pv.openWord(word);
      return;
    }
  }

  const infoRaw = target.closest('[data-info-raw]');
  if (infoRaw) {
    const pv = await getPopover();
    pv.openBreakdown(infoRaw.dataset.infoRaw, infoRaw.dataset.infoRom || '');
    return;
  }

  // Daily word refresh button
  const refreshBtn = target.closest('[data-daily-refresh]');
  if (refreshBtn) {
    const next = getRandomDailyPhrase(refreshBtn.dataset.dailyRefresh);
    const oldBlock = refreshBtn.closest('.lb--daily');
    if (next && oldBlock) {
      oldBlock.replaceWith(renderDailyBlock(next));
    }
    return;
  }

  // Daily word card -> play audio immediately (prefer pre-recorded word if present)
  const dailyWord = target.closest('[data-daily-word]');
  if (dailyWord) {
    const ml = dailyWord.dataset.dailyWord;
    const key = getAudioKeyForWord(ml);
    Audio.play(key ? `words/${key}` : null, ml);
    _flashPlaying(dailyWord);
    return;
  }

  // 2. Diacritic card (explanation-focused) -> lazy-load popover & open
  const diacriticCard = target.closest('[data-diacritic]');
  if (diacriticCard) {
    const pv = await getPopover();
    pv.openDiacritic(diacriticCard.dataset.diacritic);
    return;
  }

  // 3. Word card or sentence word -> immediate audio playback
  const wordEl = target.closest('[data-word-id]');
  if (wordEl) {
    const word = getWordById(wordEl.dataset.wordId);
    if (word) {
      Audio.play(`words/${word.audio_key || word.rom}`, word.ml);
      _flashPlaying(wordEl);
      if (wordEl.classList.contains('sent-word')) {
        _showSentencePeek(wordEl, { ml: word.ml, rom: word.rom, en: word.en, wordId: word.id });
      }
      return;
    }
  }

  // 4. Letter card -> immediate audio playback
  const letterCard = target.closest('[data-letter]');
  if (letterCard) {
    const ch = letterCard.dataset.letter;
    const ld = getLetter(ch);
    Audio.play(ld && ld.audio_key ? `letters/${ld.audio_key}` : null, ch);
    _flashPlaying(letterCard);
    return;
  }

  // 5. Sentence word without vocabulary entry -> play daily audio if available, else TTS + peek bar
  const rawWord = target.closest('[data-raw-word]');
  if (rawWord) {
    const ml = rawWord.dataset.rawWord;
    const key = getAudioKeyForWord(ml);
    Audio.play(key ? `words/${key}` : null, ml);
    _flashPlaying(rawWord);
    _showSentencePeek(rawWord, { ml, rawWord: ml });
    return;
  }
}

// ——— Start ———
document.addEventListener('DOMContentLoaded', init);
