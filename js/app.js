// ============================================================
// app.js — Main controller: routing, navigation, event wiring
// ============================================================

import { loadLang } from './i18n.js';
import { loadAll, getLesson, getAllLessons, getWordById } from './data.js';
import { init as initPopover, openWord, openLetter, openDiacritic, openBreakdown } from './popover.js';
import { renderLesson } from './lessons.js';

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

  initPopover();
  _setupNavigation();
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

function _setupDots() {
  const select = document.getElementById('lesson-select');
  if (!select) return;
  select.innerHTML = getAllLessons().map(l =>
    `<option value="${l.id}">Lesson ${l.id} (p.${l.page})</option>`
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

function _handleInteraction(target) {
  // Word card (whole card or any child)
  const wordCard = target.closest('[data-word-id]');
  if (wordCard) {
    const word = getWordById(wordCard.dataset.wordId);
    if (word) { openWord(word); return; }
  }

  // Letter card
  const letterCard = target.closest('[data-letter]');
  if (letterCard) {
    openLetter(letterCard.dataset.letter);
    return;
  }

  // Diacritic card
  const diacriticCard = target.closest('[data-diacritic]');
  if (diacriticCard) {
    openDiacritic(diacriticCard.dataset.diacritic);
    return;
  }

  // Sentence word without vocabulary entry -> break down
  const rawWord = target.closest('[data-raw-word]');
  if (rawWord) {
    openBreakdown(rawWord.dataset.rawWord);
    return;
  }
}

// ——— Start ———
document.addEventListener('DOMContentLoaded', init);
