'use strict';

/**
 * LOAYX Brand Asset Manager
 *
 * Central access to every brand asset with:
 * - lazy file resolution (no image is loaded at startup),
 * - one-time caching per asset,
 * - Unicode fallbacks so a missing asset never breaks a command,
 * - Discord custom emoji IDs from the environment (never invented),
 * - bilingual section helpers (Arabic / English).
 */

const fs = require('node:fs');
const path = require('node:path');
const {
  PALETTE,
  ACCENTS,
  EMOJIS,
  ICONS,
  BANNERS,
  SECTIONS,
  CATEGORY_SECTIONS,
  findEmoji,
  findIcon,
  findBanner,
} = require('./catalog');

const DEFAULT_GLYPH = '✦';
const TYPE_LISTS = { emoji: EMOJIS, icon: ICONS, banner: BANNERS };

const assetCache = new Map();
const glyphCache = new Map();
const validationCache = new Map();
let idCache = { raw: null, file: null, ids: {} };

/** Assets root; overridable in tests to simulate a missing asset tree. */
function assetsRoot() {
  return process.env.LOAYX_ASSETS_DIR || path.join(__dirname, '..', '..', 'assets', 'loayx');
}

function normalizeName(name) {
  return String(name ?? '').toLowerCase().trim();
}

/** Clears every cache (used by tests and after config changes). */
function clearBrandCache() {
  assetCache.clear();
  glyphCache.clear();
  validationCache.clear();
  idCache = { raw: null, file: null, ids: {} };
}

/**
 * Custom emoji IDs come from the registry written by
 * scripts/brand-emoji-sync.js (data/brand-emoji-ids.json), plus optional
 * environment overrides:
 *   LOAYX_EMOJI_IDS={"xp":"123456789012345678"}
 *   LOAYX_EMOJI_XP=123456789012345678
 * An invalid or missing ID always falls back to Unicode.
 */
function customEmojiIds() {
  const raw = process.env.LOAYX_EMOJI_IDS ?? '';
  const filePath =
    process.env.LOAYX_EMOJI_IDS_FILE ??
    path.join(__dirname, '..', '..', 'data', 'brand-emoji-ids.json');
  const stamp = filePath && fs.existsSync(filePath) ? `${filePath}:${fs.statSync(filePath).mtimeMs}` : 'none';
  if (raw === idCache.raw && stamp === idCache.file) return idCache.ids;

  let fileIds = {};
  if (stamp !== 'none') {
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) fileIds = parsed;
    } catch {
      fileIds = {};
    }
  }

  let envIds = {};
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) envIds = parsed;
    } catch {
      envIds = {};
    }
  }

  const ids = { ...fileIds, ...envIds };
  idCache = { raw, file: stamp, ids };
  return ids;
}

function customIdFor(name) {
  const envKey = `LOAYX_EMOJI_${name.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`;
  const id = String(customEmojiIds()[name] ?? process.env[envKey] ?? '').trim();
  return /^\d{15,25}$/.test(id) ? id : null;
}

/**
 * Resolves one asset entry (cached). Returns null for an unknown name.
 * `exists` is the only filesystem check - the file itself is never read here.
 */
function getBrandAsset(type, name) {
  const normalized = normalizeName(name);
  const key = `${type}:${normalized}`;
  if (assetCache.has(key)) return assetCache.get(key);

  const list = TYPE_LISTS[type];
  const entry = list?.find((item) => item.name === normalized);
  if (!entry) {
    assetCache.set(key, null);
    return null;
  }

  const file = path.join(assetsRoot(), entry.file);
  const info = Object.freeze({
    ...entry,
    type,
    file,
    relative: entry.file,
    exists: fs.existsSync(file),
  });
  assetCache.set(key, info);
  return info;
}

/** Glyph for text contexts: custom emoji when configured, else Unicode. */
function resolveGlyph(name, preferred) {
  const normalized = normalizeName(name);
  const key = `${preferred}:${normalized}`;
  if (glyphCache.has(key)) return glyphCache.get(key);

  const emoji = findEmoji(normalized);
  const icon = findIcon(normalized);
  const primary = preferred === 'icon' ? icon ?? emoji : emoji ?? icon;
  const unicode = primary?.unicode ?? DEFAULT_GLYPH;
  const id = customIdFor(normalized);
  const display = id ? `<:${normalized.replace(/[^a-z0-9_]/g, '_')}:${id}>` : unicode;

  glyphCache.set(key, display);
  return display;
}

function getEmoji(name) {
  return resolveGlyph(name, 'emoji');
}

function getIcon(name) {
  return resolveGlyph(name, 'icon');
}

/**
 * Emoji for Discord components (buttons, select menus): a Unicode string, or
 * an { id, name } object when a real custom emoji ID is configured.
 */
function getEmojiObject(name) {
  const normalized = normalizeName(name);
  const id = customIdFor(normalized);
  if (id) return { id, name: normalized.replace(/[^a-z0-9_]/g, '_') };
  const primary = findEmoji(normalized) ?? findIcon(normalized);
  return primary?.unicode ?? DEFAULT_GLYPH;
}

/** Section descriptor or null. */
function getSection(section) {
  return SECTIONS[section] ?? null;
}

/** Brand section for a command category (all 12 categories are mapped). */
function getSectionForCategory(category) {
  return CATEGORY_SECTIONS[category] ?? null;
}

/** Localized section title, falling back to English then the raw id. */
function getSectionLabel(section, lang = 'en') {
  const entry = getSection(section);
  if (!entry) return section;
  return entry[lang] ?? entry.en ?? section;
}

/** Accent hex for a section (official palette only). */
function getSectionAccent(section) {
  const entry = getSection(section);
  return ACCENTS[entry?.accent] ?? PALETTE.neon;
}

function getSectionEmoji(section) {
  const entry = getSection(section);
  return entry ? getEmoji(entry.emoji) : DEFAULT_GLYPH;
}

/** Section emoji for Discord components (button-safe: string or { id, name }). */
function getSectionEmojiObject(section) {
  const entry = getSection(section);
  return entry ? getEmojiObject(entry.emoji) : DEFAULT_GLYPH;
}

/** Banner asset for a section, or null when that section has no banner. */
function getBanner(section) {
  const entry = getSection(section);
  if (!entry?.banner) return null;
  const asset = getBrandAsset('banner', entry.banner);
  if (!asset) return null;
  return {
    ...asset,
    section,
    title: { ar: entry.ar, en: entry.en },
  };
}

/** Lists cached metadata for a type (no file reads). */
function listBrandAssets(type) {
  return (TYPE_LISTS[type] ?? []).map((entry) => getBrandAsset(type, entry.name));
}

/**
 * Startup validation: checks that every catalogued file exists.
 * Cheap (existsSync only), cached per assets root, never throws.
 */
function validateBrandAssets() {
  const root = assetsRoot();
  if (validationCache.has(root)) return validationCache.get(root);

  const missing = [];
  let total = 0;
  for (const entry of EMOJIS) {
    total += 2;
    if (!fs.existsSync(path.join(root, entry.file))) missing.push(entry.file);
    if (!fs.existsSync(path.join(root, entry.hd))) missing.push(entry.hd);
  }
  for (const list of [ICONS, BANNERS]) {
    for (const entry of list) {
      total += 1;
      if (!fs.existsSync(path.join(root, entry.file))) missing.push(entry.file);
    }
  }
  for (const entry of ICONS) {
    total += 1;
    if (!fs.existsSync(path.join(root, entry.png))) missing.push(entry.png);
  }

  const result = Object.freeze({ ok: missing.length === 0, total, missing });
  validationCache.set(root, result);
  return result;
}

module.exports = {
  DEFAULT_GLYPH,
  assetsRoot,
  getBrandAsset,
  getEmoji,
  getIcon,
  getEmojiObject,
  getSection,
  getSectionForCategory,
  getSectionLabel,
  getSectionAccent,
  getSectionEmoji,
  getSectionEmojiObject,
  getBanner,
  listBrandAssets,
  validateBrandAssets,
  clearBrandCache,
};
