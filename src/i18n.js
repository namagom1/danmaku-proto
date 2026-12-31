// ============================================================
// Multi-language (i18n) Core Engine for UNDELIVERED 2232
// ============================================================
// Architecture designed for easy expansion (ja -> en -> zh-CN, zh-TW, ko, etc.)
// All locale packs live under src/data/locales/<lang>_*.js and register via
// DanmakuProto.i18n.registerLocale(lang, section, data).
// ============================================================
(function (NS) {
'use strict';

const LANG_STORAGE_KEY = 'danmaku_proto_lang_v1';

const SUPPORTED_LANGS = [
  { code: 'ja', name: 'Japanese', nativeName: '日本語', short: 'JP', isCjk: true },
  { code: 'en', name: 'English', nativeName: 'English', short: 'EN', isCjk: false },
  { code: 'zh-CN', name: 'Simplified Chinese', nativeName: '简体中文', short: '简中', isCjk: true },
  { code: 'zh-TW', name: 'Traditional Chinese', nativeName: '繁體中文', short: '繁中', isCjk: true },
  { code: 'ko', name: 'Korean', nativeName: '한국어', short: 'KR', isCjk: true },
  { code: 'de', name: 'German', nativeName: 'Deutsch', short: 'DE', isCjk: false },
  { code: 'fr', name: 'French', nativeName: 'Français', short: 'FR', isCjk: false },
];

const locales = Object.create(null);
const listeners = new Set();

function detectInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved && SUPPORTED_LANGS.some((l) => l.code === saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'ja';
}

let currentLang = detectInitialLang();

function ensureLocaleBucket(lang) {
  if (!locales[lang]) {
    locales[lang] = {
      ui: Object.create(null),
      uiById: Object.create(null),
      uiBySelector: [],
      phrases: Object.create(null),
      patterns: [],
      skillNames: Object.create(null),
      skillLines: Object.create(null),
      skillNodeOverrides: Object.create(null),
      systems: Object.create(null),
      story: Object.create(null),
      glossary: Object.create(null),
      termTooltips: Object.create(null),
    };
  }
  return locales[lang];
}

function registerLocale(lang, section, data) {
  if (!lang || !section || !data) return;
  const bucket = ensureLocaleBucket(lang);
  if (Array.isArray(bucket[section])) {
    if (Array.isArray(data)) {
      bucket[section].push(...data);
    }
    return;
  }
  if (section === 'systems' || section === 'story' || section === 'glossary') {
    for (const [k, v] of Object.entries(data)) {
      if (v && typeof v === 'object' && !Array.isArray(v) && bucket[section][k] && typeof bucket[section][k] === 'object' && !Array.isArray(bucket[section][k])) {
        Object.assign(bucket[section][k], v);
      } else {
        bucket[section][k] = v;
      }
    }
    return;
  }
  Object.assign(bucket[section], data);
}

function getLang() {
  return currentLang;
}

function isJa() {
  return currentLang === 'ja';
}

function isEn() {
  return currentLang === 'en';
}

function isCjk() {
  return Boolean(getLangMeta(currentLang).isCjk);
}

function getLangMeta(code = currentLang) {
  return SUPPORTED_LANGS.find((l) => l.code === code) || SUPPORTED_LANGS[0];
}

function getActiveLocale() {
  return locales[currentLang] || null;
}

function getSection(section) {
  if (currentLang === 'ja') return null;
  const loc = locales[currentLang];
  return loc ? loc[section] : null;
}

function interpolate(str, vars) {
  if (!vars || typeof str !== 'string') return str;
  if (Array.isArray(vars)) {
    return str.replace(/\{(\d+)\}/g, (m, idx) => {
      const n = Number(idx);
      return n >= 0 && n < vars.length && vars[n] !== undefined ? String(vars[n]) : m;
    });
  }
  return str.replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
}

function t(key, vars = null, fallback = '') {
  if (currentLang === 'ja') {
    const jaUi = locales.ja?.ui;
    if (jaUi && jaUi[key] !== undefined) return interpolate(jaUi[key], vars);
    return interpolate(fallback || key, vars);
  }
  const loc = locales[currentLang];
  if (loc && loc.ui && loc.ui[key] !== undefined) {
    return interpolate(loc.ui[key], vars);
  }
  const enLoc = locales.en;
  if (enLoc && enLoc.ui && enLoc.ui[key] !== undefined) {
    return interpolate(enLoc.ui[key], vars);
  }
  return interpolate(fallback || key, vars);
}

function tr(jaText, enText, vars = null) {
  if (currentLang === 'ja') {
    return interpolate(String(jaText ?? ''), vars);
  }
  const loc = locales[currentLang];
  if (loc && loc.phrases && Object.prototype.hasOwnProperty.call(loc.phrases, jaText)) {
    return interpolate(loc.phrases[jaText], vars);
  }
  if (currentLang !== 'en' && loc && loc.patterns && loc.patterns.length > 0) {
    const s = String(jaText ?? '');
    for (let i = 0; i < loc.patterns.length; i++) {
      const pair = loc.patterns[i];
      if (!pair) continue;
      const [re, repl] = pair;
      if (re.test(s)) {
        return interpolate(s.replace(re, repl), vars);
      }
    }
  }
  if (enText !== undefined && enText !== null) {
    return interpolate(String(enText), vars);
  }
  return interpolate(trPhrase(String(jaText ?? '')), vars);
}

function trPhrase(text) {
  if (currentLang === 'ja' || text === null || text === undefined) return String(text ?? '');
  const s = String(text);
  if (!s) return s;
  const loc = locales[currentLang];
  if (!loc) return s;
  if (Object.prototype.hasOwnProperty.call(loc.phrases, s)) return loc.phrases[s];
  if (Object.prototype.hasOwnProperty.call(loc.skillLines, s)) return loc.skillLines[s];
  if (Object.prototype.hasOwnProperty.call(loc.skillNames, s)) return loc.skillNames[s];
  let out = s;
  for (let i = 0; i < loc.patterns.length; i++) {
    const pair = loc.patterns[i];
    if (!pair) continue;
    const [re, repl] = pair;
    if (re.test(out)) {
      out = out.replace(re, repl);
    }
  }
  return out;
}

// ============================================================
// Skill Tree Helpers (preserves Japanese internal text for parser)
// ============================================================
function getSkillNodeName(node) {
  if (!node) return '';
  const raw = String(node.name || '');
  if (currentLang === 'ja') return raw;
  const loc = locales[currentLang];
  if (!loc) return raw;
  const ov = node.id && loc.skillNodeOverrides[node.id];
  if (ov && ov.name) return ov.name;
  const trimmed = raw.trim();
  if (Object.prototype.hasOwnProperty.call(loc.skillNames, trimmed)) {
    return loc.skillNames[trimmed];
  }
  return trPhrase(raw);
}

function translateSkillTextBlock(raw, nodeId, field) {
  const txt = String(raw || '');
  if (!txt || currentLang === 'ja') return txt;
  const loc = locales[currentLang];
  if (!loc) return txt;
  const ov = nodeId && loc.skillNodeOverrides[nodeId];
  if (ov && ov[field] !== undefined) return ov[field];
  return txt
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (Object.prototype.hasOwnProperty.call(loc.skillLines, trimmed)) {
        return loc.skillLines[trimmed];
      }
      return trPhrase(trimmed);
    })
    .join('\n');
}

function getSkillNodeMerit(node) {
  if (!node) return '';
  return translateSkillTextBlock(node.merit, node.id, 'merit');
}

function getSkillNodeDemerit(node) {
  if (!node) return '';
  return translateSkillTextBlock(node.demerit, node.id, 'demerit');
}

// ============================================================
// Systems Helpers (Themes, Attributes, Weapons, Mods, Affixes, etc.)
// ============================================================
function getSys(group, id) {
  if (currentLang === 'ja') return null;
  const sys = locales[currentLang]?.systems;
  if (!sys || !sys[group]) return null;
  return sys[group][id] ?? null;
}

function getSkillThemeLabel(themeKey, fallback = '') {
  const v = getSys('themes', themeKey);
  return v || fallback;
}

function getDamageTypeLabel(typeKey, fallback = '') {
  const v = getSys('damageTypes', typeKey);
  return v || fallback;
}

function getAttributeLabel(attrKey, fallback = '') {
  const v = getSys('attributes', attrKey);
  return (v && v.label) || fallback;
}

function getAttributeDesc(attrKey, fallback = '') {
  const v = getSys('attributes', attrKey);
  return (v && v.desc) || fallback;
}

function getWeaponField(id, field, fallback = '') {
  const v = getSys('weapons', id);
  return (v && v[field] !== undefined) ? v[field] : fallback;
}

function getFrameField(id, field, fallback = '') {
  const v = getSys('frames', id);
  return (v && v[field] !== undefined) ? v[field] : fallback;
}

function getModField(id, field, fallback = '') {
  const v = getSys('mods', id);
  return (v && v[field] !== undefined) ? v[field] : fallback;
}

function getModEffectLabel(key, fallback = '') {
  const v = getSys('modEffectLabels', key);
  return v || fallback;
}

function getPatchField(id, field, fallback = '') {
  const v = getSys('patches', id);
  return (v && v[field] !== undefined) ? v[field] : fallback;
}

function getAffixLabel(id, fallback = '') {
  const v = getSys('affixes', id);
  return (v && v.label) || fallback;
}

function formatAffixText(id, val, fallbackFn) {
  const v = getSys('affixes', id);
  if (v && typeof v.fmt === 'function') return v.fmt(val);
  return typeof fallbackFn === 'function' ? fallbackFn(val) : '';
}

function getKeyDownLabel(id, fallback = '') {
  const v = getSys('keyDownsides', id);
  return (v && v.label) || fallback;
}

function formatKeyDownText(id, val, fallbackFn) {
  const v = getSys('keyDownsides', id);
  if (v && typeof v.fmt === 'function') return v.fmt(val);
  return typeof fallbackFn === 'function' ? fallbackFn(val) : '';
}

function getKeyUpLabel(id, fallback = '') {
  const v = getSys('keyUpsides', id);
  return (v && v.label) || fallback;
}

function formatKeyUpText(id, val, fallbackFn) {
  const v = getSys('keyUpsides', id);
  if (v && typeof v.fmt === 'function') return v.fmt(val);
  return typeof fallbackFn === 'function' ? fallbackFn(val) : '';
}

function getUniqueField(id, field, fallback = '') {
  const v = getSys('uniques', id);
  return (v && v[field] !== undefined) ? v[field] : fallback;
}

function formatUniqueModText(uniqueId, modId, val, fallbackFn) {
  const v = getSys('uniques', uniqueId);
  if (v && v.mods && v.mods[modId]) {
    const entry = v.mods[modId];
    if (typeof entry === 'function') return entry(val);
    if (typeof entry === 'string') return entry.replace(/\{v\}/g, String(val));
  }
  const byMod = getSys('uniqueMods', modId);
  if (typeof byMod === 'function') return byMod(val);
  if (typeof byMod === 'string') return byMod.replace(/\{v\}/g, String(val));
  return typeof fallbackFn === 'function' ? fallbackFn(val) : '';
}

function getStargazerField(id, field, fallback = '') {
  const v = getSys('stargazers', id);
  return (v && v[field] !== undefined) ? v[field] : fallback;
}

function getMilestoneField(id, field, fallback = '') {
  const v = getSys('milestones', id);
  return (v && v[field] !== undefined) ? v[field] : fallback;
}

function getMissionField(id, field, fallback = '') {
  const v = getSys('missions', String(id));
  return (v && v[field] !== undefined) ? v[field] : fallback;
}

function getSlotLabel(slotKey, fallback = '') {
  const v = getSys('slots', slotKey);
  return v || fallback;
}

// ============================================================
// DOM Translation Engine (with automatic Japanese backup)
// ============================================================
const textNodeJaBackup = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
const attrJaBackup = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
const JP_CHAR_RE = /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/;

function applySingleElementProp(el, prop, translated) {
  if (!el) return;
  const backupAttr = `data-i18n-ja-${prop}`;
  if (prop === 'text') {
    if (!el.hasAttribute(backupAttr)) {
      el.setAttribute(backupAttr, el.textContent);
    }
    el.textContent = currentLang === 'ja' ? el.getAttribute(backupAttr) : (translated ?? el.getAttribute(backupAttr));
  } else if (prop === 'html') {
    if (!el.hasAttribute(backupAttr)) {
      el.setAttribute(backupAttr, el.innerHTML);
    }
    el.innerHTML = currentLang === 'ja' ? el.getAttribute(backupAttr) : (translated ?? el.getAttribute(backupAttr));
  } else if (prop === 'placeholder') {
    if (!el.hasAttribute(backupAttr)) {
      el.setAttribute(backupAttr, el.getAttribute('placeholder') || '');
    }
    el.setAttribute('placeholder', currentLang === 'ja' ? el.getAttribute(backupAttr) : (translated ?? el.getAttribute(backupAttr)));
  } else if (prop === 'title') {
    if (!el.hasAttribute(backupAttr)) {
      el.setAttribute(backupAttr, el.getAttribute('title') || '');
    }
    el.setAttribute('title', currentLang === 'ja' ? el.getAttribute(backupAttr) : (translated ?? el.getAttribute(backupAttr)));
  } else if (prop === 'tip') {
    if (!el.hasAttribute(backupAttr)) {
      el.setAttribute(backupAttr, el.getAttribute('data-tip') || '');
    }
    el.setAttribute('data-tip', currentLang === 'ja' ? el.getAttribute(backupAttr) : (translated ?? el.getAttribute(backupAttr)));
  } else if (prop === 'missionDesc') {
    if (!el.hasAttribute(backupAttr)) {
      el.setAttribute(backupAttr, el.getAttribute('data-mission-desc') || '');
    }
    el.setAttribute('data-mission-desc', currentLang === 'ja' ? el.getAttribute(backupAttr) : (translated ?? el.getAttribute(backupAttr)));
  }
}

function applyStaticTextAndAttrs(root, loc) {
  if (!root || typeof document === 'undefined' || !textNodeJaBackup) return;
  const phrases = loc?.phrases || null;

  // Walk text nodes (skip script/style)
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const p = node.parentNode;
      if (!p) return NodeFilter.FILTER_REJECT;
      const tag = p.nodeName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let node;
  while ((node = walker.nextNode())) {
    const raw = node.nodeValue;
    if (!raw || !raw.trim()) continue;

    if (currentLang === 'ja') {
      if (textNodeJaBackup.has(node)) {
        node.nodeValue = textNodeJaBackup.get(node);
      }
      continue;
    }

    let orig = textNodeJaBackup.has(node) ? textNodeJaBackup.get(node) : raw;
    if (!JP_CHAR_RE.test(orig)) continue;
    const trimmed = orig.trim();
    if (!phrases || !Object.prototype.hasOwnProperty.call(phrases, trimmed)) continue;

    if (!textNodeJaBackup.has(node)) {
      textNodeJaBackup.set(node, orig);
    }
    const leading = orig.match(/^\s*/)?.[0] || '';
    const trailing = orig.match(/\s*$/)?.[0] || '';
    node.nodeValue = leading + phrases[trimmed] + trailing;
  }

  // Translate common attributes (placeholder, title, data-tip, data-mission-desc) via phrases
  const targetAttrs = ['placeholder', 'title', 'data-tip', 'data-mission-desc'];
  root.querySelectorAll('[placeholder],[title],[data-tip],[data-mission-desc]').forEach((el) => {
    let map = attrJaBackup.get(el);
    for (const attr of targetAttrs) {
      if (!el.hasAttribute(attr)) continue;
      if (currentLang === 'ja') {
        if (map && Object.prototype.hasOwnProperty.call(map, attr)) {
          el.setAttribute(attr, map[attr]);
        }
        continue;
      }
      const orig = (map && Object.prototype.hasOwnProperty.call(map, attr)) ? map[attr] : el.getAttribute(attr);
      if (!orig || !JP_CHAR_RE.test(orig)) continue;
      const trimmed = orig.trim();
      if (!phrases || !Object.prototype.hasOwnProperty.call(phrases, trimmed)) continue;
      if (!map) {
        map = Object.create(null);
        attrJaBackup.set(el, map);
      }
      if (!Object.prototype.hasOwnProperty.call(map, attr)) {
        map[attr] = orig;
      }
      el.setAttribute(attr, phrases[trimmed]);
    }
  });
}

function applyDom(root = document) {
  if (!root || typeof document === 'undefined') return;
  try {
    document.documentElement.lang = currentLang;
  } catch {
    // ignore
  }
  const loc = locales[currentLang] || null;
  const ui = loc?.ui || {};
  const uiById = loc?.uiById || {};
  const uiBySelector = loc?.uiBySelector || [];

  // 1. Explicit data-i18n* attributes
  const attrMap = [
    ['data-i18n', 'text'],
    ['data-i18n-html', 'html'],
    ['data-i18n-placeholder', 'placeholder'],
    ['data-i18n-title', 'title'],
    ['data-i18n-tip', 'tip'],
    ['data-i18n-mission-desc', 'missionDesc'],
  ];
  for (const [attr, prop] of attrMap) {
    root.querySelectorAll(`[${attr}]`).forEach((el) => {
      const key = el.getAttribute(attr);
      applySingleElementProp(el, prop, ui[key]);
    });
  }

  // 2. ID-based entries (registered in en_ui.js, etc. — also restores ja from backup!)
  const allIdKeys = new Set();
  for (const langKey of Object.keys(locales)) {
    const map = locales[langKey]?.uiById;
    if (map) {
      for (const id of Object.keys(map)) allIdKeys.add(id);
    }
  }
  for (const id of allIdKeys) {
    const el = root.getElementById ? root.getElementById(id) : root.querySelector(`#${CSS.escape(id)}`);
    if (!el) continue;
    const spec = uiById[id] || null;
    const refSpec = spec || locales.en?.uiById?.[id];
    if (!refSpec) continue;
    if (typeof refSpec === 'string') {
      applySingleElementProp(el, 'text', typeof spec === 'string' ? spec : undefined);
    } else if (typeof refSpec === 'object') {
      for (const prop of ['text', 'html', 'placeholder', 'title', 'tip', 'missionDesc']) {
        if (refSpec[prop] !== undefined) {
          applySingleElementProp(el, prop, spec ? spec[prop] : undefined);
        }
      }
    }
  }

  // 3. Selector-based entries (for static headers/labels/options/SVG text without IDs)
  const refSelectors = locales.en?.uiBySelector || [];
  const activeSelectorMap = new Map();
  for (const item of uiBySelector) {
    if (item && item.selector) activeSelectorMap.set(item.selector, item);
  }
  for (const refItem of refSelectors) {
    if (!refItem || !refItem.selector) continue;
    const activeItem = activeSelectorMap.get(refItem.selector) || null;
    const els = root.querySelectorAll(refItem.selector);
    els.forEach((el) => {
      for (const prop of ['text', 'html', 'placeholder', 'title', 'tip', 'missionDesc']) {
        if (refItem[prop] !== undefined) {
          applySingleElementProp(el, prop, activeItem ? activeItem[prop] : undefined);
        }
      }
    });
  }

  // 3.5. Automatic text-node & attribute translation via phrases dictionary
  applyStaticTextAndAttrs(root, loc);

  // 4. Update all language switcher button & select labels
  root.querySelectorAll('[data-lang-switcher]').forEach((btn) => {
    const meta = getLangMeta(currentLang);
    const nextIdx = (SUPPORTED_LANGS.findIndex((l) => l.code === currentLang) + 1) % SUPPORTED_LANGS.length;
    const nextMeta = SUPPORTED_LANGS[nextIdx];
    const mode = btn.getAttribute('data-lang-switcher');
    if (mode === 'full') {
      btn.textContent = `🌐 LANGUAGE: ${meta.nativeName}`;
    } else if (mode === 'toggle-pill') {
      btn.textContent = meta.nativeName;
    } else {
      btn.textContent = `🌐 ${meta.short}`;
    }
    btn.title = currentLang === 'ja'
      ? `言語を ${nextMeta.nativeName} に切り替え`
      : `Switch language to ${nextMeta.nativeName}`;
  });

  root.querySelectorAll('[data-lang-select]').forEach((sel) => {
    if (sel.options.length !== SUPPORTED_LANGS.length) {
      sel.innerHTML = SUPPORTED_LANGS.map(
        (l) => `<option value="${l.code}">${l.nativeName}</option>`
      ).join('');
    }
    if (sel.value !== currentLang) {
      sel.value = currentLang;
    }
  });
}

function setLang(code) {
  if (!SUPPORTED_LANGS.some((l) => l.code === code)) return currentLang;
  if (currentLang === code) {
    if (typeof document !== 'undefined') applyDom(document);
    return currentLang;
  }
  currentLang = code;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, code);
  } catch {
    // ignore
  }
  if (typeof document !== 'undefined') applyDom(document);
  for (const cb of listeners) {
    try {
      cb(currentLang);
    } catch (e) {
      console.error('[i18n] listener error:', e);
    }
  }
  if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent('danmaku:langchange', { detail: { lang: currentLang } }));
  }
  return currentLang;
}

function cycleLang() {
  const idx = SUPPORTED_LANGS.findIndex((l) => l.code === currentLang);
  const next = SUPPORTED_LANGS[(idx + 1) % SUPPORTED_LANGS.length];
  return setLang(next.code);
}

function onChange(cb) {
  if (typeof cb === 'function') listeners.add(cb);
  return () => listeners.delete(cb);
}

function bindLanguageSwitchers(root = document) {
  if (!root) return;
  root.querySelectorAll('[data-lang-switcher]').forEach((btn) => {
    if (btn.dataset.langBound === '1') return;
    btn.dataset.langBound = '1';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      cycleLang();
    });
  });
  root.querySelectorAll('[data-lang-select]').forEach((sel) => {
    if (sel.dataset.langBound === '1') return;
    sel.dataset.langBound = '1';
    if (sel.options.length !== SUPPORTED_LANGS.length) {
      sel.innerHTML = SUPPORTED_LANGS.map(
        (l) => `<option value="${l.code}">${l.nativeName}</option>`
      ).join('');
    }
    sel.value = currentLang;
    sel.addEventListener('change', (e) => {
      e.stopPropagation();
      setLang(sel.value);
    });
  });
}

NS.i18n = {
  LANG_STORAGE_KEY,
  SUPPORTED_LANGS,
  registerLocale,
  getLang,
  isJa,
  isEn,
  isCjk,
  getLangMeta,
  getActiveLocale,
  getSection,
  t,
  tr,
  trPhrase,
  getSkillNodeName,
  getSkillNodeMerit,
  getSkillNodeDemerit,
  getSkillThemeLabel,
  getDamageTypeLabel,
  getAttributeLabel,
  getAttributeDesc,
  getWeaponField,
  getFrameField,
  getModField,
  getModEffectLabel,
  getPatchField,
  getAffixLabel,
  formatAffixText,
  getKeyDownLabel,
  formatKeyDownText,
  getKeyUpLabel,
  formatKeyUpText,
  getUniqueField,
  formatUniqueModText,
  getStargazerField,
  getMilestoneField,
  getMissionField,
  getSlotLabel,
  applyDom,
  setLang,
  cycleLang,
  onChange,
  bindLanguageSwitchers,
};

NS.t = t;
NS.tr = tr;

})(window.DanmakuProto = window.DanmakuProto || {});
