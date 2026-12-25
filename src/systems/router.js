'use strict';

/**
 * Smart message router for the dedicated channels.
 *
 * Order of processing (see events/messageCreate):
 *   1. bot messages are ignored,
 *   2. prefix commands are handled first,
 *   3. inside the bank channel, Arabic/English economy phrases work without a prefix,
 *   4. inside the music channel, music phrases work without a prefix,
 *   5. anything else is ordinary chat.
 *
 * Games and moderation never reach this router, so they always require the prefix.
 */

const BANK_CATEGORIES = new Set(['economy']);
const MUSIC_CATEGORIES = new Set(['music']);

/** Multi-word bank phrases -> command + leading args (longest phrase wins). */
const BANK_PHRASES = [
  ['محفظة الاسهم', 'bank', ['portfolio']],
  ['شراء سهم', 'bank', ['buy']],
  ['بيع سهم', 'bank', ['sell']],
  ['شراء عقار', 'bank', ['buy']],
  ['بيع عقار', 'bank', ['sell']],
  ['شراء شركة', 'bank', ['buy']],
  ['بيع شركة', 'bank', ['sell']],
  ['سوق الاسهم', 'bank', ['stocks']],
  ['محفظتي الاستثمارية', 'bank', ['portfolio']],
  ['ثروتي', 'bank', ['wealth']],
  ['تحديات', 'bank', ['challenges']],
  ['بنك', 'bank', []],
  ['البنك', 'bank', []],
  ['رصيدي', 'balance', []],
  ['فلوسي', 'balance', []],
  ['محفظتي', 'balance', []],
  ['ايداع', 'deposit', []],
  ['سحب', 'withdraw', []],
  ['تحويل', 'pay', []],
  ['اسهم', 'bank', ['stocks']],
  ['الاسهم', 'bank', ['stocks']],
  ['عقارات', 'bank', ['property']],
  ['شركات', 'bank', ['business']],
  ['معاملاتي', 'transactions', []],
  ['اغنى', 'richest', []],
];

/** Normalizes Arabic for phrase matching (alef forms, ta marbuta, diacritics). */
function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

const NORMALIZED_BANK_PHRASES = BANK_PHRASES.map(([phrase, command, args]) => [
  normalize(phrase),
  { command, args },
]).sort((a, b) => b[0].split(' ').length - a[0].split(' ').length);

/**
 * Resolves a no-prefix message to { command, args } when it is a bank phrase.
 * Returns null for ordinary chat.
 */
function routeBank(content, client) {
  const text = normalize(content);
  if (!text) return null;

  for (const [phrase, target] of NORMALIZED_BANK_PHRASES) {
    if (text === phrase || text.startsWith(`${phrase} `)) {
      const command = client.commands.get(target.command);
      if (!command || !BANK_CATEGORIES.has(command.category)) continue;
      const rest = content.trim().split(/\s+/).slice(phrase.split(' ').length);
      return { command, args: [...target.args, ...rest] };
    }
  }

  // Single-word commands/aliases limited to the economy category.
  const tokens = content.trim().split(/\s+/);
  const command = client.commands.get(tokens[0].toLowerCase()) ?? client.aliases.get(tokens[0].toLowerCase());
  if (command && BANK_CATEGORIES.has(command.category)) {
    return { command, args: tokens.slice(1) };
  }
  return null;
}

/** Resolves a no-prefix message inside the music channel. */
function routeMusic(content, client) {
  const tokens = String(content || '').trim().split(/\s+/);
  if (!tokens[0]) return null;
  const name = tokens[0].toLowerCase();
  const command = client.commands.get(name) ?? client.aliases.get(name);
  if (!command || !MUSIC_CATEGORIES.has(command.category)) return null;
  return { command, args: tokens.slice(1) };
}

module.exports = { routeBank, routeMusic, normalize, BANK_PHRASES };
