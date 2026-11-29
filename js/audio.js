// ============================================================
// audio.js — Audio playback: file first, Web Speech fallback
// Plays synchronously from user gesture (required on mobile Safari/Chrome)
// ============================================================

const EXTENSIONS = ['m4a', 'mp3', 'ogg'];
const TTS_LANG   = 'ml-IN';
const TTS_RATE   = 0.82;

let _currentAudio = null;

/**
 * Play audio for a given key.
 *   audioKey     — path relative to audio/ dir, without extension  e.g. "words/para"
 *   fallbackText — Malayalam text to speak via TTS if no file found
 *   lang         — BCP-47 language tag for TTS (default: ml-IN)
 */
export function play(audioKey, fallbackText, lang = TTS_LANG) {
  stop();

  if (audioKey) {
    _tryExtension(audioKey, 0, fallbackText, lang);
    return;
  }

  _speakTTS(fallbackText, lang);
}

/** Stop any currently playing audio */
export function stop() {
  if (_currentAudio) {
    _currentAudio.pause();
    _currentAudio.currentTime = 0;
    _currentAudio = null;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/** Returns true if TTS or file playback is available at all */
export const isSupported = () =>
  'speechSynthesis' in window || typeof Audio !== 'undefined';

// ——— helpers ———
function _tryExtension(audioKey, idx, fallbackText, lang) {
  if (idx >= EXTENSIONS.length) {
    _speakTTS(fallbackText, lang);
    return;
  }

  const url = `audio/${audioKey}.${EXTENSIONS[idx]}`;
  const audio = new Audio(url);
  audio.preload = 'auto';
  _currentAudio = audio;

  let handled = false;
  const fail = () => {
    if (handled || _currentAudio !== audio) return;
    handled = true;
    _currentAudio = null;
    _tryExtension(audioKey, idx + 1, fallbackText, lang);
  };

  audio.addEventListener('error', fail, { once: true });

  // Call play() synchronously inside the click handler so mobile browsers allow it
  const playPromise = audio.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(err => {
      // If browser blocked autoplay or format failed, try next / TTS
      if (err && err.name === 'AbortError') return;
      fail();
    });
  }
}

function _speakTTS(text, lang) {
  if (!text || !('speechSynthesis' in window)) return;
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang  = lang;
  utt.rate  = TTS_RATE;
  window.speechSynthesis.speak(utt);
}
