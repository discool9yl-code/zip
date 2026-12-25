'use strict';

/**
 * Builds the unified command identity registry from the REAL command list and
 * the central brand catalog, then reports every missing asset.
 *
 * Output: data/command-registry.json
 * Run: npm run brand-registry
 */

const fs = require('node:fs');
const path = require('node:path');
const { loadCommands } = require('../src/handlers/commands');
const { COMMAND_IDENTITY, SECTIONS, EMOJIS, BANNERS } = require('../src/brand/catalog');
const { getSectionForCategory } = require('../src/brand/manager');

const ROOT = path.join(__dirname, '..');
const commands = [...loadCommands(path.join(ROOT, 'src', 'commands')).values()];
const emojiNames = new Set(EMOJIS.map((entry) => entry.name));
const bannerNames = new Set(BANNERS.map((entry) => entry.name));
const emojiIds = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'brand-emoji-ids.json'), 'utf8'));
const isValidId = (id) => /^\d{15,25}$/.test(String(id ?? ''));

const entries = commands.map((command) => {
  const section = getSectionForCategory(command.category);
  const identity = COMMAND_IDENTITY[command.name] ?? null;
  const emoji = identity?.emoji ?? SECTIONS[section]?.emoji ?? null;
  const banner = identity?.banner ?? SECTIONS[section]?.banner ?? null;
  return {
    command: command.name,
    aliases: command.aliases ?? [],
    category: command.category,
    section,
    arName: SECTIONS[section]?.ar ?? section,
    enName: SECTIONS[section]?.en ?? section,
    emoji,
    emojiExists: emoji ? emojiNames.has(emoji) : false,
    emojiId: emoji ? (emojiIds[emoji] ?? null) : null,
    emojiIdValid: Boolean(emoji && isValidId(emojiIds[emoji])),
    discordEmoji: emoji && emojiIds[emoji] ? `<:${emoji}:${emojiIds[emoji]}>` : null,
    bannerAr: banner ? `assets/loayx/banners/${banner}.png` : null,
    bannerEn: banner ? `assets/loayx/banners/${banner}.png` : null,
    bannerExists: banner ? bannerNames.has(banner) : false,
    explicitIdentity: Boolean(identity),
    perCommandBanner: false,
  };
});

const missing = entries.filter((entry) => !entry.emojiExists || !entry.bannerExists || !entry.perCommandBanner);
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'data', 'command-registry.json'), JSON.stringify({ generatedAt: new Date().toISOString(), total: entries.length, entries }, null, 2));

console.log(`commands: ${entries.length}`);
console.log(`explicit identity: ${entries.filter((e) => e.explicitIdentity).length}`);
console.log(`emoji resolved from catalog: ${entries.filter((e) => e.emojiExists).length}`);
console.log(`emoji uploaded with a valid Discord ID: ${entries.filter((e) => e.emojiIdValid).length}`);
console.log(`invalid Discord emoji IDs: ${entries.filter((e) => e.emojiId && !e.emojiIdValid).length}`);
console.log(`section banner resolved: ${entries.filter((e) => e.bannerExists).length}`);
console.log(`missing per-command banner: ${entries.filter((e) => !e.perCommandBanner).length}`);
console.log(`entries with a gap: ${missing.length}`);
