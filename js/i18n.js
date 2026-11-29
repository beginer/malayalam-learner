// ============================================================
// i18n.js — Simple internationalisation system
// Add new language files to /i18n/<lang>.json
// ============================================================

let _strings = {};

export async function loadLang(lang = 'en') {
  const res = await fetch(`i18n/${lang}.json`);
  if (!res.ok) throw new Error(`i18n: cannot load language '${lang}'`);
  _strings = await res.json();
}

/**
 * Translate a dot-separated key, optionally substituting {variables}.
 * Returns the key itself if the string is not found (never throws).
 *
 * @example  t('popover.hear')  →  "Hear it"
 * @example  t('nav.lesson')    →  "Lesson"
 */
export function t(key, vars = {}) {
  const parts = key.split('.');
  let node = _strings;
  for (const p of parts) {
    if (node == null || typeof node !== 'object') return key;
    node = node[p];
  }
  if (typeof node !== 'string') return key;
  return node.replace(/\{(\w+)\}/g, (_, v) => (vars[v] ?? `{${v}}`));
}
