'use strict';

/**
 * LOAYX brand palette - premium black with dark purple surfaces and
 * neon purple accents. Colors come from the official brand catalog so the
 * Discord UI and the generated visual assets can never drift apart.
 */

const { PALETTE } = require('../brand/catalog');
const { getEmoji, getIcon } = require('../brand/manager');

const hex = (value) => Number.parseInt(String(value).replace('#', ''), 16);

const COLORS = {
  black: hex(PALETTE.black),
  surface: hex(PALETTE.surface),
  surfaceAlt: hex(PALETTE.surfaceAlt),
  purple: hex(PALETTE.purple),
  neon: hex(PALETTE.neon),
  lavender: hex(PALETTE.lavender),
  white: hex(PALETTE.white),
  success: 0x22c55e,
  warning: 0xf59e0b,
  danger: 0xef4444,
};

/**
 * Text glyphs used across the bot. Brand-backed entries resolve through the
 * Brand Asset Manager: a configured Discord custom emoji when available,
 * otherwise the Unicode fallback (identical to the previous visuals).
 */
const ICONS = {
  sparkle: getEmoji('sparkle'),
  diamond: '◆',
  dot: '•',
  user: getEmoji('profile'),
  globe: getEmoji('globe'),
  ping: '📡',
  book: getEmoji('book'),
  refresh: getEmoji('refresh'),
  shield: getEmoji('shield'),
  coin: getEmoji('loayxcoin'),
  game: getEmoji('games'),
  settings: getEmoji('settings'),
  link: '🔗',
  wave: '👋',
  crown: getEmoji('crown'),
  bank: getIcon('bank'),
  note: '♪',
};

module.exports = { COLORS, ICONS };
