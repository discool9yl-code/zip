'use strict';

/**
 * Brand Asset Manager test suite (offline).
 *
 * Verifies the catalog, Unicode fallbacks, custom emoji IDs, bilingual
 * sections, banner selection, attachment payloads, caching, missing-asset
 * resilience and the UI integration.
 *
 * Run: npm run test:brand
 */

const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Isolate from the real registry BEFORE loading any project module (theme.js
// resolves its glyphs at require time).
const TEST_IDS_FILE = path.join(os.tmpdir(), `loayx-brandcheck-ids-${process.pid}.json`);
fs.rmSync(TEST_IDS_FILE, { force: true });
process.env.LOAYX_EMOJI_IDS_FILE = TEST_IDS_FILE;

const brand = require('../src/brand');
const { PALETTE, EMOJIS, ICONS, BANNERS, SECTIONS } = require('../src/brand/catalog');
const { config } = require('../src/config');
const { baseContainer, v2Payload } = require('../src/ui/components');
const { buildHelpPage } = require('../src/ui/help');
const { buildNotice, buildErrorNotice, buildSuccessNotice } = require('../src/ui/notice');
const { COLORS } = require('../src/ui/theme');

const failures = [];
let passed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`✔ ${name}`);
  } catch (error) {
    failures.push(name);
    console.error(`✖ ${name}`);
    console.error(`  ${error.message}`);
  }
}

function cleanEnv() {
  delete process.env.LOAYX_EMOJI_IDS;
  delete process.env.LOAYX_EMOJI_XP;
  delete process.env.LOAYX_EMOJI_COINS;
  delete process.env.LOAYX_ASSETS_DIR;
  config.brandMedia = (process.env.LOAYX_BRAND_MEDIA || 'false').toLowerCase() === 'true';
  brand.clearBrandCache();
  brand.clearMediaCache();
}

// ── Catalog & files ─────────────────────────────────────────────

test('catalog has 81 emojis, 41 icons, 20 banners', () => {
  assert.strictEqual(EMOJIS.length, 81);
  assert.strictEqual(ICONS.length, 41);
  assert.strictEqual(BANNERS.length, 20);
});

test('all 264 brand files exist (142 assets + 81 HD masters + 41 icon PNGs)', () => {
  const result = brand.validateBrandAssets();
  assert.strictEqual(result.ok, true, `missing: ${result.missing.slice(0, 5).join(', ')}`);
  assert.strictEqual(result.total, 264);
  assert.deepStrictEqual(result.missing, []);
});

test('every asset resolves to an existing file with metadata', () => {
  for (const [type, list] of Object.entries({ emoji: EMOJIS, icon: ICONS, banner: BANNERS })) {
    for (const entry of list) {
      const asset = brand.getBrandAsset(type, entry.name);
      assert.ok(asset, `${type}:${entry.name} missing from manager`);
      assert.strictEqual(asset.exists, true, `${type}:${entry.name} file missing`);
      assert.ok(asset.file.includes(path.join('assets', 'loayx')), `${type}:${entry.name} wrong root`);
    }
  }
});

test('all brand emojis have a unique non-empty Unicode fallback', () => {
  const glyphs = EMOJIS.map((entry) => entry.unicode);
  assert.ok(glyphs.every((glyph) => typeof glyph === 'string' && glyph.length > 0));
  assert.strictEqual(new Set(glyphs).size, EMOJIS.length);
});

test('all 40 icons have a non-empty Unicode fallback', () => {
  assert.ok(ICONS.every((entry) => typeof entry.unicode === 'string' && entry.unicode.length > 0));
});

// ── Emoji / icon helpers ───────────────────────────────────────

test('getEmoji and getIcon return Unicode fallbacks by default', () => {
  assert.strictEqual(brand.getEmoji('coins'), '◉');
  assert.strictEqual(brand.getEmoji('loayxcoin'), '◈');
  assert.strictEqual(brand.getEmoji('music'), '🎵');
  assert.strictEqual(brand.getIcon('shield'), '🛡️');
  assert.strictEqual(brand.getIcon('home'), '🏠');
});

test('unknown asset names fall back safely without throwing', () => {
  assert.strictEqual(brand.getEmoji('does-not-exist'), '✦');
  assert.strictEqual(brand.getIcon('does-not-exist'), '✦');
  assert.strictEqual(brand.getBrandAsset('emoji', 'does-not-exist'), null);
  assert.strictEqual(brand.getBanner('does-not-exist'), null);
});

test('custom emoji IDs from LOAYX_EMOJI_IDS are used when valid', () => {
  process.env.LOAYX_EMOJI_IDS = JSON.stringify({ xp: '123456789012345678' });
  brand.clearBrandCache();
  assert.strictEqual(brand.getEmoji('xp'), '<:xp:123456789012345678>');
  cleanEnv();
});

test('invalid emoji IDs are ignored (Unicode fallback, no invented ID)', () => {
  for (const bad of ['not-an-id', '123', '12ab56789012345678', '']) {
    process.env.LOAYX_EMOJI_IDS = JSON.stringify({ xp: bad });
    brand.clearBrandCache();
    assert.strictEqual(brand.getEmoji('xp'), '✦', `bad id "${bad}" was accepted`);
  }
  cleanEnv();
});

test('the auto-generated registry file is loaded without manual entry', () => {
  fs.writeFileSync(TEST_IDS_FILE, JSON.stringify({ star: '222333444555666777' }));
  brand.clearBrandCache();
  assert.strictEqual(brand.getEmoji('star'), '<:star:222333444555666777>');
  fs.rmSync(TEST_IDS_FILE, { force: true });
  brand.clearBrandCache();
});

test('per-name env ID (LOAYX_EMOJI_COINS) is supported', () => {
  process.env.LOAYX_EMOJI_COINS = '987654321098765432';
  brand.clearBrandCache();
  assert.strictEqual(brand.getEmoji('coins'), '<:coins:987654321098765432>');
  cleanEnv();
});

test('custom ID applies to icons with the same name', () => {
  process.env.LOAYX_EMOJI_IDS = JSON.stringify({ shield: '111222333444555666' });
  brand.clearBrandCache();
  assert.strictEqual(brand.getIcon('shield'), '<:shield:111222333444555666>');
  cleanEnv();
});

test('component emoji: Unicode string by default, { id, name } with a valid ID', () => {
  assert.strictEqual(brand.getEmojiObject('play'), '▶️');
  process.env.LOAYX_EMOJI_IDS = JSON.stringify({ play: '123456789012345678' });
  brand.clearBrandCache();
  assert.deepStrictEqual(brand.getEmojiObject('play'), { id: '123456789012345678', name: 'play' });
  cleanEnv();
});

test('all brand emojis are referenced in real UI code or section mappings', () => {
  const files = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.js')) files.push(full);
    }
  })(path.join(__dirname, '..', 'src'));

  const source = files.map((file) => fs.readFileSync(file, 'utf8')).join('\n');
  const sectionEmojis = new Set(Object.values(SECTIONS).map((section) => section.emoji));
  const missing = EMOJIS.filter(
    (entry) =>
      !sectionEmojis.has(entry.name) &&
      !new RegExp(`get(Emoji|EmojiObject|Icon)\\('${entry.name}'\\)`).test(source)
  ).map((entry) => entry.name);

  assert.deepStrictEqual(missing, [], `not integrated: ${missing.join(', ')}`);
});

// ── Sections and banners ────────────────────────────────

test('every section has AR + EN titles and a valid accent', () => {
  for (const [key, section] of Object.entries(SECTIONS)) {
    assert.ok(section.ar && section.en, `${key} missing titles`);
    assert.ok(brand.getSectionLabel(key, 'ar') === section.ar);
    assert.ok(brand.getSectionLabel(key, 'en') === section.en);
    assert.ok(/^#[0-9A-F]{6}$/i.test(brand.getSectionAccent(key)), `${key} bad accent`);
  }
});

test('all 19 banners are linked to exactly one section', () => {
  const used = Object.values(SECTIONS)
    .map((section) => section.banner)
    .filter(Boolean);
  assert.strictEqual(used.length, 20);
  assert.deepStrictEqual([...used].sort(), BANNERS.map((banner) => banner.name).sort());
});

test('getBanner returns the right localized banner and never an unrelated one', () => {
  const music = brand.getBanner('music');
  assert.strictEqual(music.name, 'music');
  assert.strictEqual(music.title.ar, 'الموسيقى');
  assert.strictEqual(music.title.en, 'Music');
  assert.strictEqual(music.exists, true);

  assert.strictEqual(brand.getBanner('polls'), null); // no dedicated banner
  const pollsAsset = brand.getBrandAsset('banner', 'polls');
  assert.strictEqual(pollsAsset, null, 'a non-existent banner must not resolve');
});

test('every command category maps to a brand section', () => {
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? walk(path.join(dir, entry.name)) : entry.name.endsWith('.js') ? [path.join(dir, entry.name)] : []
    );
  const commandFiles = walk(path.join(__dirname, '..', 'src', 'commands'));
  assert.ok(commandFiles.length >= 100, `only ${commandFiles.length} command files`);

  const categories = new Set();
  for (const file of commandFiles) {
    const match = fs.readFileSync(file, 'utf8').match(/category:\s*'([^']+)'/);
    if (match) categories.add(match[1]);
  }
  assert.ok(categories.size >= 12, `only ${categories.size} categories found`);
  for (const category of categories) {
    assert.ok(brand.getSectionForCategory(category), `category ${category} not mapped`);
  }
  // The mapping stays stable for the documented examples.
  assert.strictEqual(brand.getSectionForCategory('economy'), 'economy');
  assert.strictEqual(brand.getSectionForCategory('moderation'), 'moderation');
  assert.strictEqual(brand.getSectionForCategory('guild'), 'server');
  assert.strictEqual(brand.getSectionForCategory('general'), 'help');
});


// ── Caching & performance ─────────────────────────────────────

test('asset metadata and glyphs are cached (same reference / value)', () => {
  const first = brand.getBrandAsset('emoji', 'coins');
  const second = brand.getBrandAsset('emoji', 'coins');
  assert.strictEqual(first, second);
  assert.strictEqual(brand.getEmoji('coins'), brand.getEmoji('coins'));
});

test('startup validation checks paths only - it never reads image files', () => {
  brand.clearBrandCache();
  const original = fs.readFileSync;
  let reads = 0;
  fs.readFileSync = (...args) => {
    reads += 1;
    return original(...args);
  };
  try {
    const result = brand.validateBrandAssets();
    assert.strictEqual(result.ok, true);
  } finally {
    fs.readFileSync = original;
  }
  assert.strictEqual(reads, 0, `validation read ${reads} file(s)`);
});

// ── Missing assets ───────────────────────────────────────────

test('a missing asset tree degrades gracefully (no crash, Unicode fallback)', () => {
  process.env.LOAYX_ASSETS_DIR = path.join(os.tmpdir(), `loayx-missing-${process.pid}`);
  brand.clearBrandCache();
  try {
    const validation = brand.validateBrandAssets();
    assert.strictEqual(validation.ok, false);
    assert.strictEqual(validation.missing.length, validation.total);

    assert.strictEqual(brand.getEmoji('coins'), '◉');
    assert.strictEqual(brand.getBanner('profile').exists, false);
    config.brandMedia = true;
    assert.strictEqual(brand.brandMedia('banner', 'profile').url, null);
    config.brandMedia = false;
  } finally {
    cleanEnv();
  }
  assert.strictEqual(brand.validateBrandAssets().ok, true);
});

// ── Attachments ─────────────────────────────────────────────

test('brand media is disabled by default (text-only messages)', () => {
  config.brandMedia = false;
  const media = brand.brandMedia('banner', 'profile');
  assert.deepStrictEqual(media.files, []);
  assert.strictEqual(media.url, null);
});

test('brand media uses real attachments, never a local path as URL', () => {
  config.brandMedia = true;

  const media = brand.brandMedia('banner', 'profile');
  assert.strictEqual(media.files.length, 1);
  assert.ok(media.url.startsWith('attachment://'));
  assert.ok(!media.url.includes('assets/'));
  const filename = media.url.slice('attachment://'.length);
  assert.ok(!filename.includes('/'), 'attachment URL must be a plain file name');

  const container = baseContainer();
  const files = brand.attachBrandMedia(container, 'banner', 'profile');
  assert.strictEqual(files.length, 1);
  const gallery = container.toJSON().components.find((component) => component.type === 12);
  assert.ok(gallery, 'media gallery missing');
  assert.strictEqual(gallery.items[0].media.url, media.url);

  const payload = v2Payload(container, { files });
  assert.strictEqual(payload.files.length, 1);
  assert.ok(payload.flags);

  config.brandMedia = false;
});

test('SVG icons are attached as PNG (Discord cannot render SVG media)', () => {
  config.brandMedia = true;
  const media = brand.brandMedia('icon', 'home');
  assert.strictEqual(media.files.length, 1);
  assert.ok(media.url.endsWith('.png'), media.url);
  config.brandMedia = false;
});

function afterPrefix(url) {
  return url;
}

// ── Visual identity & UI integration ─────────────────────────

test('theme uses the official LOAYX palette', () => {
  const hex = (value) => Number.parseInt(value.replace('#', ''), 16);
  assert.strictEqual(COLORS.black, hex(PALETTE.black));
  assert.strictEqual(COLORS.surface, hex(PALETTE.surface));
  assert.strictEqual(COLORS.purple, hex(PALETTE.purple));
  assert.strictEqual(COLORS.neon, hex(PALETTE.neon));
  assert.strictEqual(COLORS.lavender, hex(PALETTE.lavender));
  assert.strictEqual(PALETTE.black, '#050505');
  assert.strictEqual(PALETTE.neon, '#FFFFFF');
});

test('notice cards use the brand icon for their state', () => {
  const plain = JSON.stringify(buildNotice({ title: 'T', message: 'M' }).components[0].toJSON());
  assert.ok(plain.includes(brand.getEmoji('sparkle')));

  const error = JSON.stringify(buildErrorNotice('en').components[0].toJSON());
  assert.ok(error.includes(brand.getEmoji('error')), 'error notice should use the error emoji');

  const success = JSON.stringify(
    buildSuccessNotice('en', 'brand.name', 'brand.tagline').components[0].toJSON()
  );
  assert.ok(success.includes(brand.getEmoji('success')), 'success notice should use the success emoji');
});

test('Help Center shows the section glyph, accent and both languages', () => {
  const commands = new Map([
    ['balance', { name: 'balance', category: 'economy', aliases: ['bal'], description: 'x' }],
    ['ping', { name: 'ping', category: 'general', aliases: [], description: 'x' }],
  ]);

  const en = buildHelpPage({ commands, lang: 'en', prefix: '!', category: 'economy', ownerId: '1' }).toJSON();
  const ar = buildHelpPage({ commands, lang: 'ar', prefix: '!', category: 'economy', ownerId: '1' }).toJSON();
  const enText = JSON.stringify(en);
  const arText = JSON.stringify(ar);

  assert.ok(enText.includes('◈'), 'economy section glyph missing');
  assert.ok(enText.includes('Economy & Games'), 'English category label missing');
  assert.ok(arText.includes('الاقتصاد'), 'Arabic category label missing');
  assert.strictEqual(en.accent_color, Number.parseInt(PALETTE.neon.slice(1), 16));
});

test('the brand README documents every asset and the setup flags', () => {
  const readme = fs.readFileSync(path.join(__dirname, '..', 'src', 'brand', 'README.md'), 'utf8');
  for (const entry of [...EMOJIS, ...ICONS, ...BANNERS]) {
    assert.ok(readme.includes(entry.name), `README misses asset "${entry.name}"`);
  }
  assert.ok(readme.includes('LOAYX_EMOJI_IDS'));
  assert.ok(readme.includes('LOAYX_BRAND_MEDIA'));
});

// ── Summary ─────────────────────────────────────────────────

cleanEnv();
delete process.env.LOAYX_EMOJI_IDS_FILE;
console.log('');
if (failures.length) {
  console.error(`Brand check failed: ${failures.length} failing, ${passed} passing.`);
  process.exitCode = 1;
} else {
  console.log(`Brand check passed: ${passed} tests.`);
}
