// ============================================================
// popover.js — Bottom-sheet popover with navigation stack
// Modes: word | breakdown | akshara | letter | diacritic
// ============================================================

import { t } from './i18n.js';
import * as Data from './data.js';
import * as Audio from './audio.js';
import { tokenize } from './tokenizer.js';

// ——— DOM refs (set in init) ———
let _overlay, _panel, _header, _content;

// Navigation stack — each entry is a state object { type, ...data }
let _stack = [];

// ——— Public API ———

export function init() {
  _overlay = document.getElementById('popover-overlay');
  _panel   = document.getElementById('popover-panel');
  _header  = document.getElementById('popover-header');
  _content = document.getElementById('popover-content');

  // Close on overlay backdrop click
  _overlay.addEventListener('click', e => { if (e.target === _overlay) close(); });

  // Close button
  document.getElementById('popover-close').addEventListener('click', close);

  // Back button
  document.getElementById('popover-back').addEventListener('click', _pop);

  // Keyboard: Escape to close
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && _stack.length) {
      e.preventDefault();
      _stack.length > 1 ? _pop() : close();
    }
  });
}

export function openWord(wordData) {
  _openWith({ type: 'word', data: wordData });
}

export function openLetter(char) {
  _openWith({ type: 'letter', char, data: Data.getLetter(char) });
}

export function openDiacritic(char) {
  _openWith({ type: 'diacritic', char, data: Data.getDiacritic(char) });
}

export function openBreakdown(wordMl, wordRom = '') {
  const tokens = tokenize(wordMl);
  _openWith({ type: 'breakdown', tokens, wordMl, wordRom });
}

export function close() {
  _stack = [];
  Audio.stop();
  _overlay.classList.remove('active');
  _panel.classList.remove('active');
  document.body.style.overflow = '';
}

// ——— Internal navigation ———

function _openWith(state) {
  _stack = [state];
  _render(state);
  _overlay.classList.add('active');
  _panel.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function _push(state) {
  _stack.push(state);
  _render(state);
}

function _pop() {
  if (_stack.length <= 1) { close(); return; }
  _stack.pop();
  _render(_stack[_stack.length - 1]);
}

// ——— Rendering ———

function _render(state) {
  // Back button visibility
  const backBtn = document.getElementById('popover-back');
  backBtn.style.display = _stack.length > 1 ? '' : 'none';

  // Render content
  switch (state.type) {
    case 'word':      _content.innerHTML = _renderWord(state);       break;
    case 'breakdown': _content.innerHTML = _renderBreakdown(state);  break;
    case 'akshara':   _content.innerHTML = _renderAkshara(state);    break;
    case 'letter':    _content.innerHTML = _renderLetter(state);     break;
    case 'diacritic': _content.innerHTML = _renderDiacritic(state);  break;
    default:          _content.innerHTML = `<p class="popover-error">Unknown view</p>`;
  }

  // Attach event listeners
  _attachListeners();
}

// — Word view —
function _renderWord({ data: w }) {
  if (!w) return `<p class="popover-empty">Word not found</p>`;
  const posLabel = w.pos ? `<div class="popover-pos">${t('popover.pos.' + w.pos, {}) || w.pos}</div>` : '';
  return `
    <div class="pv-word">
      <div class="pv-main-char ml-text">${w.ml}</div>
      <div class="pv-romanization">${w.rom}</div>
      <div class="pv-meaning">${w.en}</div>
      ${posLabel}
      <div class="pv-actions">
        <button class="btn-audio pill-btn primary"
                data-audio-key="words/${w.audio_key || w.rom}"
                data-audio-text="${w.ml}">
          🔊 ${t('popover.hear')}
        </button>
        <button class="btn-breakdown pill-btn secondary"
                data-word-ml="${w.ml}"
                data-word-rom="${w.rom}">
          🔤 ${t('popover.breakdown')}
        </button>
      </div>
    </div>`;
}

// — Breakdown view — list of akshara chips
let _bdTokens = []; // kept in module scope for event handler access
function _renderBreakdown({ tokens, wordMl, wordRom }) {
  _bdTokens = tokens.filter(t => t.type !== 'space' && t.type !== 'other');
  return `
    <div class="pv-breakdown">
      <div class="pv-bd-word">
        <span class="ml-text">${wordMl}</span>
        <span class="pv-bd-rom">· ${wordRom}</span>
      </div>
      <div class="pv-bd-label">${t('popover.breakdown_label')}</div>
      <div class="pv-bd-chips">
        ${_bdTokens.map((tok, idx) => `
          <button class="bd-chip" data-bd-idx="${idx}" aria-label="Learn about ${tok.char}">
            <span class="chip-ml ml-text">${tok.char}</span>
          </button>`).join('')}
      </div>
      <div class="pv-bd-hint">${t('popover.breakdown_hint')}</div>
    </div>`;
}

// — Akshara detail view — shows components of one cluster
function _renderAkshara({ token }) {
  const { char, components } = token;
  const parts = components.map((comp, i) => {
    if (comp.type === 'virama') {
      return `<button class="ak-comp ak-comp--virama" data-comp-type="diacritic" data-comp-char="്">
                <span class="ml-text">്</span>
                <span class="comp-label">${t('popover.virama')}</span>
              </button>`;
    }
    if (comp.type === 'vowel_sign') {
      const d = Data.getDiacritic(comp.char) || {};
      return `<button class="ak-comp ak-comp--sign" data-comp-type="diacritic" data-comp-char="${comp.char}">
                <span class="ml-text">${comp.char}</span>
                <span class="comp-label">${d.romanization || ''} sign</span>
              </button>`;
    }
    if (comp.type === 'anusvara') {
      return `<button class="ak-comp ak-comp--sign" data-comp-type="diacritic" data-comp-char="ം">
                <span class="ml-text">ം</span>
                <span class="comp-label">${t('popover.anusvara')}</span>
              </button>`;
    }
    if (comp.type === 'visarga') {
      return `<button class="ak-comp ak-comp--sign" data-comp-type="diacritic" data-comp-char="ഃ">
                <span class="ml-text">ഃ</span>
                <span class="comp-label">${t('popover.visarga')}</span>
              </button>`;
    }
    // consonant or vowel
    const ld = Data.getLetter(comp.char) || {};
    return `<button class="ak-comp ak-comp--consonant" data-comp-type="letter" data-comp-char="${comp.char}">
              <span class="ml-text">${comp.char}</span>
              <span class="comp-label">${ld.romanization || ''}</span>
            </button>`;
  });

  // Interleave with + separators
  const withSep = parts.reduce((acc, el, i) => {
    if (i > 0) acc.push(`<span class="ak-sep">+</span>`);
    acc.push(el);
    return acc;
  }, []);

  const baseConsonant = components.find(c => c.type === 'consonant');
  const baseData = baseConsonant ? Data.getLetter(baseConsonant.char) : null;

  return `
    <div class="pv-akshara">
      <div class="pv-main-char ml-text">${char}</div>
      ${baseData ? `<div class="pv-romanization">${_aksharaRom(components)}</div>` : ''}
      <div class="pv-ak-label">${t('popover.akshara_components')}</div>
      <div class="pv-ak-parts">${withSep.join('')}</div>
      ${baseData ? `
        <div class="pv-actions">
          <button class="btn-audio pill-btn primary"
                  data-audio-key="letters/${baseData.audio_key}"
                  data-audio-text="${char}">
            🔊 ${t('popover.hear')}
          </button>
        </div>` : ''}
    </div>`;
}

function _aksharaRom(components) {
  return components.map(c => {
    if (c.type === 'consonant') { const d = Data.getLetter(c.char); return d ? d.romanization : c.char; }
    if (c.type === 'vowel_sign'){ const d = Data.getDiacritic(c.char); return d ? d.romanization : ''; }
    if (c.type === 'virama')    { return ''; }
    if (c.type === 'anusvara')  { return 'm'; }
    if (c.type === 'visarga')   { return 'h'; }
    return '';
  }).join('');
}

// — Letter view —
function _renderLetter({ char, data: d }) {
  if (!d) return `<p class="popover-empty">Letter not found</p>`;
  const example = d.example_word_ml ? `
    <div class="pv-example">
      <span class="ex-label">${t('popover.example')}:</span>
      <span class="ml-text ex-word" style="cursor:pointer" data-word-ml="${d.example_word_ml}">${d.example_word_ml}</span>
      <span class="ex-rom">(${d.example_word_rom})</span>
      <span class="ex-en">= ${d.example_word_en}</span>
    </div>` : '';
  return `
    <div class="pv-letter">
      <div class="pv-pill-label">${t('popover.' + (d.type === 'vowel' ? 'vowel' : 'consonant'))}</div>
      <div class="pv-main-char ml-text large">${char}</div>
      <div class="pv-romanization">"${d.romanization}"</div>
      <div class="pv-phoneme">${d.phoneme_description}</div>
      <div class="pv-actions">
        <button class="btn-audio pill-btn primary"
                data-audio-key="letters/${d.audio_key}"
                data-audio-text="${char}">
          🔊 ${t('popover.hear')}
        </button>
      </div>
      ${example}
    </div>`;
}

// — Diacritic view —
function _renderDiacritic({ char, data: d }) {
  if (!d) return `<p class="popover-empty">Sign not found</p>`;
  const typeLabel = d.type === 'virama' ? t('popover.virama')
                  : d.type === 'anusvara' ? t('popover.anusvara')
                  : d.type === 'visarga'  ? t('popover.visarga')
                  : t('popover.vowel_sign');
  const noVowel = d.type === 'virama';
  return `
    <div class="pv-diacritic">
      <div class="pv-pill-label">${typeLabel}</div>
      <div class="pv-main-char ml-text large">${char}</div>
      ${d.romanization ? `<div class="pv-romanization">"${d.romanization}"</div>` : ''}
      <div class="pv-phoneme">${d.phoneme_description}</div>
      ${!noVowel ? `
        <div class="diac-box">
          <div class="diac-row ml-row">
            <span class="ml-text diac-char">${d.example_base_ml}</span>
            <span class="diac-op">+</span>
            <span class="ml-text diac-char highlight">${char}</span>
            <span class="diac-op">=</span>
            <span class="ml-text diac-char result">${d.example_combined_ml}</span>
          </div>
          <div class="diac-row rom-row">
            <span>${d.example_base_rom}</span>
            <span>+</span>
            <span>${d.romanization}</span>
            <span>=</span>
            <span><strong>${d.example_combined_rom}</strong></span>
          </div>
        </div>` : `
        <div class="diac-box">
          <p class="diac-note">${d.extra_example_ml || ''}</p>
        </div>`}
    </div>`;
}

// ——— Event listeners on rendered HTML ———

function _attachListeners() {
  // Audio buttons
  _content.querySelectorAll('.btn-audio').forEach(btn => {
    btn.addEventListener('click', () => {
      Audio.play(btn.dataset.audioKey, btn.dataset.audioText);
    });
  });

  // Breakdown button on word view
  _content.querySelectorAll('.btn-breakdown').forEach(btn => {
    btn.addEventListener('click', () => {
      const wordMl  = btn.dataset.wordMl;
      const wordRom = btn.dataset.wordRom;
      const tokens  = tokenize(wordMl);
      _push({ type: 'breakdown', tokens, wordMl, wordRom });
    });
  });

  // Akshara chips in breakdown view
  _content.querySelectorAll('.bd-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.bdIdx, 10);
      const tok = _bdTokens[idx];
      if (!tok) return;
      if (tok.type === 'vowel') {
        _push({ type: 'letter', char: tok.char, data: Data.getLetter(tok.char) });
      } else if (tok.type === 'akshara') {
        if (tok.components.length === 1) {
          // Single consonant, no modifiers — go straight to letter view
          const c = tok.components[0];
          _push({ type: 'letter', char: c.char, data: Data.getLetter(c.char) });
        } else {
          _push({ type: 'akshara', token: tok });
        }
      }
    });
  });

  // Component buttons in akshara view
  _content.querySelectorAll('.ak-comp').forEach(btn => {
    btn.addEventListener('click', () => {
      // HTML data-comp-type → dataset.compType  (auto camelCased by browser)
      const compType = btn.dataset.compType;
      const compChar = btn.dataset.compChar;
      if (compType === 'letter')    _push({ type: 'letter',    char: compChar, data: Data.getLetter(compChar) });
      if (compType === 'diacritic') _push({ type: 'diacritic', char: compChar, data: Data.getDiacritic(compChar) });
    });
  });

  // Tappable example words inside letter view
  _content.querySelectorAll('.ex-word[data-word-ml]').forEach(el => {
    el.addEventListener('click', () => {
      const word = Data.getWordByMl(el.dataset.wordMl);
      if (word) _push({ type: 'word', data: word });
    });
  });
}
