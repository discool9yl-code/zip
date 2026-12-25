'use strict';

/**
 * LOAYX Brand Asset Catalog
 *
 * The single source of truth for every brand asset: names, relative files,
 * Unicode fallbacks, bilingual section titles and command-category mapping.
 *
 * Nothing here touches the filesystem - the manager resolves and validates
 * the files under assets/loayx.
 */

/** Official LOAYX palette (hex). The UI theme converts these to Discord ints. */
const PALETTE = {
  black: '#050505',
  surface: '#101010',
  surfaceAlt: '#181818',
  purple: '#F5F5F5',
  neon: '#FFFFFF',
  lavender: '#C9C9C9',
  white: '#FFFFFF',
};

/** Section accent names map onto the official palette. */
const ACCENTS = {
  neon: PALETTE.neon,
  lavender: PALETTE.lavender,
  purple: PALETTE.purple,
  white: PALETTE.white,
};

const emoji = (name, unicode) => ({
  name,
  unicode,
  file: `emojis/${name}.png`,
  hd: `emojis/hd/${name}.png`,
});

const icon = (name, unicode) => ({ name, unicode, file: `icons/svg/${name}.svg`, png: `icons/png/${name}.png` });

/**
 * 30 custom emojis with their Unicode fallback. The PNG files are NOT Discord
 * emojis: they only become custom emojis after being uploaded to Discord and
 * configured with LOAYX_EMOJI_IDS (see src/brand/README.md).
 */
const EMOJIS = [
  emoji('xp', '✦'),
  emoji('level', '📈'),
  emoji('coins', '◉'),
  emoji('loayxcoin', '◈'),
  emoji('wallet', '👛'),
  emoji('shop', '🛍️'),
  emoji('inventory', '🎒'),
  emoji('profile', '👤'),
  emoji('rank', '🎖️'),
  emoji('badge', '🏅'),
  emoji('achievement', '🏆'),
  emoji('mission', '📜'),
  emoji('season', '🗓️'),
  emoji('gift', '🎁'),
  emoji('ticket', '🎫'),
  emoji('suggestion', '💡'),
  emoji('poll', '📊'),
  emoji('shield', '🛡️'),
  emoji('security', '🔒'),
  emoji('moderator', '🔨'),
  emoji('admin', '⚙️'),
  emoji('music', '🎵'),
  emoji('play', '▶️'),
  emoji('pause', '⏸️'),
  emoji('skip', '⏭️'),
  emoji('queue', '📋'),
  emoji('crown', '👑'),
  emoji('star', '⭐'),
  emoji('heart', '💜'),
  emoji('trophy', '🥇'),
  emoji('loading', '⏳'),
  emoji('success', '✅'),
  emoji('error', '❌'),
  emoji('warning', '⚠️'),
  emoji('search', '🔍'),
  emoji('clock', '⏱️'),
  emoji('globe', '🌐'),
  emoji('refresh', '🔄'),
  emoji('book', '📖'),
  emoji('sparkle', '✨'),
  emoji('gem', '💎'),
  emoji('info', 'ℹ️'),
  emoji('online', '🟢'),
  emoji('offline', '⚫'),
  emoji('verified', '☑️'),
  emoji('bank', '🏦'),
  emoji('deposit', '📥'),
  emoji('withdraw', '📤'),
  emoji('transfer', '➡️'),
  emoji('investment', '💹'),
  emoji('profit', '💰'),
  emoji('loss', '📉'),
  emoji('property', '🏠'),
  emoji('business', '🏢'),
  emoji('stop', '⏹️'),
  emoji('previous', '⏮️'),
  emoji('volume', '🔊'),
  emoji('shuffle', '🔀'),
  emoji('repeat', '🔁'),
  emoji('nowplaying', '🎧'),
  emoji('flags', '🏳️'),
  emoji('xo', '⭕'),
  emoji('winner', '🏵️'),
  emoji('timer', '⏲️'),
  emoji('correct', '✔️'),
  emoji('wrong', '✖️'),
  emoji('score', '🎯'),
  emoji('friends', '👥'),
  emoji('reputation', '👍'),
  emoji('participants', '🙋'),
  emoji('ban', '⛔'),
  emoji('kick', '👢'),
  emoji('mute', '🔇'),
  emoji('warn', '🚨'),
  emoji('protection', '🔰'),
  emoji('logs', '🧾'),
  emoji('settings', '🛠️'),
  emoji('sysadmin', '🖥️'),
  emoji('preferences', '🎛️'),
  emoji('serveradmin', '🗄️'),
  emoji('toolbox', '🧰'),
];

/** 40 icons: SVG is the source, PNG is the raster version. */
const ICONS = [
  icon('home', '🏠'),
  icon('profile', '👤'),
  icon('rank', '🎖️'),
  icon('xp', '✦'),
  icon('level', '📈'),
  icon('coins', '◉'),
  icon('loayxcoin', '◈'),
  icon('wallet', '👛'),
  icon('bank', '🏦'),
  icon('shop', '🛍️'),
  icon('inventory', '🎒'),
  icon('gift', '🎁'),
  icon('trade', '🔁'),
  icon('badge', '🏅'),
  icon('achievement', '🏆'),
  icon('mission', '📜'),
  icon('season', '🗓️'),
  icon('leaderboard', '📊'),
  icon('moderation', '⚖️'),
  icon('warn', '⚠️'),
  icon('timeout', '⏱️'),
  icon('ban', '⛔'),
  icon('kick', '🚪'),
  icon('shield', '🛡️'),
  icon('security', '🔒'),
  icon('verification', '✅'),
  icon('raid', '🚨'),
  icon('logs', '📋'),
  icon('ticket', '🎫'),
  icon('suggestion', '💡'),
  icon('poll', '📊'),
  icon('giveaway', '🎉'),
  icon('starboard', '⭐'),
  icon('analytics', '📈'),
  icon('settings', '⚙️'),
  icon('music', '🎵'),
  icon('play', '▶️'),
  icon('queue', '📋'),
  icon('games', '🎲'),
  icon('navigation', '🧭'),
  icon('crown', '👑'),
];

/** 10 banners, one per main interface section. */
/**
 * Per-command identity: one entry per command (emoji + banner section).
 * Commands missing here fall back to their category section identity.
 * Unique emojis for the remaining commands are generated incrementally.
 */
const COMMAND_IDENTITY = {
  // Big-update additions
  chess: { emoji: 'chess', banner: 'games' },
  tempvoice: { emoji: 'voice', banner: 'guild' },
  staff: { emoji: 'shield', banner: 'guild' },
  bomb: { emoji: 'bomb', banner: 'games' },
  wisdom: { emoji: 'book', banner: 'utility' },
  tweet: { emoji: 'tweet', banner: 'games' },
  dashboard: { emoji: 'chart', banner: 'utility' },
  mafia: { emoji: 'mafia', banner: 'games' },
  chairs: { emoji: 'chairs', banner: 'games' },
  outsider: { emoji: 'mask', banner: 'games' },
  hide: { emoji: 'door', banner: 'games' },
  replica: { emoji: 'repeat', banner: 'games' },
  button: { emoji: 'button', banner: 'games' },
  rps: { emoji: 'rock', banner: 'games' },
  joke: { emoji: 'laugh', banner: 'games' },
  ai: { emoji: 'sparkle', banner: 'utility' },
  guess: { emoji: 'target', banner: 'games' },
  wyr: { emoji: 'split', banner: 'games' },
  xp: { emoji: 'star', banner: 'profile' },
  stream: { emoji: 'video', banner: 'utility' },
  filter: { emoji: 'sliders', banner: 'music' },
  mahbas: { emoji: 'mahbas', banner: 'games' },
  // Moderation
  ban: { emoji: 'ban', banner: 'moderation' },
  kick: { emoji: 'kick', banner: 'moderation' },
  warn: { emoji: 'warn', banner: 'moderation' },
  warnings: { emoji: 'logs', banner: 'moderation' },
  cases: { emoji: 'book', banner: 'moderation' },
  mute: { emoji: 'mute', banner: 'moderation' },
  timeout: { emoji: 'timer', banner: 'moderation' },
  unmute: { emoji: 'online', banner: 'moderation' },
  clearwarns: { emoji: 'refresh', banner: 'moderation' },
  // Protection
  protection: { emoji: 'protection', banner: 'protection' },
  // Tickets / giveaways
  ticket: { emoji: 'ticket', banner: 'tickets' },
  giveaway: { emoji: 'gift', banner: 'giveaway' },
  // Music
  play: { emoji: 'play', banner: 'music' },
  pause: { emoji: 'pause', banner: 'music' },
  skip: { emoji: 'skip', banner: 'music' },
  previous: { emoji: 'previous', banner: 'music' },
  queue: { emoji: 'queue', banner: 'music' },
  nowplaying: { emoji: 'nowplaying', banner: 'music' },
  // Games
  flags: { emoji: 'flags', banner: 'games' },
  xo: { emoji: 'xo', banner: 'games' },
  // Social / profile
  profile: { emoji: 'profile', banner: 'profile' },
  leaderboard: { emoji: 'leaderboard', banner: 'leaderboard' },
  friends: { emoji: 'friends', banner: 'social' },
  reputation: { emoji: 'reputation', banner: 'social' },
  // Economy
  balance: { emoji: 'wallet', banner: 'bank' },
  bank: { emoji: 'bank', banner: 'bank' },
  deposit: { emoji: 'deposit', banner: 'bank' },
  withdraw: { emoji: 'withdraw', banner: 'bank' },
  pay: { emoji: 'transfer', banner: 'bank' },
  shop: { emoji: 'shop', banner: 'shop' },
  inventory: { emoji: 'inventory', banner: 'economy' },
  transactions: { emoji: 'book', banner: 'bank' },
  // System / tools
  help: { emoji: 'book', banner: 'help' },
  settings: { emoji: 'preferences', banner: 'server' },
  ping: { emoji: 'online', banner: 'statistics' },
  avatar: { emoji: 'profile', banner: 'profile' },
  serverinfo: { emoji: 'serveradmin', banner: 'server' },
  cmdconfig: { emoji: 'cmd_cmdconfig', banner: 'server' },
  setlanguage: { emoji: 'cmd_setlanguage', banner: 'server' },
  setprefix: { emoji: 'cmd_setprefix', banner: 'server' },
  buy: { emoji: 'cmd_buy', banner: 'economy' },
  claim: { emoji: 'cmd_claim', banner: 'economy' },
  coinflip: { emoji: 'cmd_coinflip', banner: 'economy' },
  collection: { emoji: 'cmd_collection', banner: 'economy' },
  daily: { emoji: 'cmd_daily', banner: 'economy' },
  dice: { emoji: 'cmd_dice', banner: 'economy' },
  gift: { emoji: 'cmd_gift', banner: 'economy' },
  rank: { emoji: 'cmd_rank', banner: 'economy' },
  richest: { emoji: 'cmd_richest', banner: 'economy' },
  sell: { emoji: 'cmd_sell', banner: 'economy' },
  slots: { emoji: 'cmd_slots', banner: 'economy' },
  trade: { emoji: 'cmd_trade', banner: 'economy' },
  use: { emoji: 'cmd_use', banner: 'economy' },
  weekly: { emoji: 'cmd_weekly', banner: 'economy' },
  capitals: { emoji: 'cmd_capitals', banner: 'games' },
  emoji: { emoji: 'cmd_emoji', banner: 'games' },
  games: { emoji: 'cmd_games', banner: 'games' },
  math: { emoji: 'cmd_math', banner: 'games' },
  reverse: { emoji: 'cmd_reverse', banner: 'games' },
  riddle: { emoji: 'cmd_riddle', banner: 'games' },
  scramble: { emoji: 'cmd_scramble', banner: 'games' },
  speed: { emoji: 'cmd_speed', banner: 'games' },
  trivia: { emoji: 'cmd_trivia', banner: 'games' },
  analytics: { emoji: 'cmd_analytics', banner: 'server' },
  antilink: { emoji: 'cmd_antilink', banner: 'server' },
  autoreply: { emoji: 'cmd_autoreply', banner: 'server' },
  autorole: { emoji: 'cmd_autorole', banner: 'server' },
  logs: { emoji: 'cmd_logs', banner: 'server' },
  poll: { emoji: 'cmd_poll', banner: 'server' },
  starboard: { emoji: 'cmd_starboard', banner: 'server' },
  suggest: { emoji: 'cmd_suggest', banner: 'server' },
  suggestconfig: { emoji: 'cmd_suggestconfig', banner: 'server' },
  welcome: { emoji: 'cmd_welcome', banner: 'server' },
  deafen: { emoji: 'cmd_deafen', banner: 'moderation' },
  disconnect: { emoji: 'cmd_disconnect', banner: 'moderation' },
  lock: { emoji: 'cmd_lock', banner: 'moderation' },
  move: { emoji: 'cmd_move', banner: 'moderation' },
  nick: { emoji: 'cmd_nick', banner: 'moderation' },
  purge: { emoji: 'cmd_purge', banner: 'moderation' },
  role: { emoji: 'cmd_role', banner: 'moderation' },
  slowmode: { emoji: 'cmd_slowmode', banner: 'moderation' },
  softban: { emoji: 'cmd_softban', banner: 'moderation' },
  unban: { emoji: 'cmd_unban', banner: 'moderation' },
  undeafen: { emoji: 'cmd_undeafen', banner: 'moderation' },
  unlock: { emoji: 'cmd_unlock', banner: 'moderation' },
  clear: { emoji: 'cmd_clear', banner: 'music' },
  join: { emoji: 'cmd_join', banner: 'music' },
  leave: { emoji: 'cmd_leave', banner: 'music' },
  loop: { emoji: 'cmd_loop', banner: 'music' },
  musicset: { emoji: 'cmd_musicset', banner: 'music' },
  remove: { emoji: 'cmd_remove', banner: 'music' },
  resume: { emoji: 'cmd_resume', banner: 'music' },
  seek: { emoji: 'cmd_seek', banner: 'music' },
  shuffle: { emoji: 'cmd_shuffle', banner: 'music' },
  stop: { emoji: 'cmd_stop', banner: 'music' },
  volume: { emoji: 'cmd_volume', banner: 'music' },
  achievements: { emoji: 'cmd_achievements', banner: 'profile' },
  badges: { emoji: 'cmd_badges', banner: 'profile' },
  bio: { emoji: 'cmd_bio', banner: 'profile' },
  customize: { emoji: 'cmd_customize', banner: 'profile' },
  mission: { emoji: 'cmd_mission', banner: 'profile' },
  missions: { emoji: 'cmd_missions', banner: 'profile' },
  season: { emoji: 'cmd_season', banner: 'profile' },
  seasonrank: { emoji: 'cmd_seasonrank', banner: 'profile' },
  stats: { emoji: 'cmd_stats', banner: 'profile' },
  theme: { emoji: 'cmd_theme', banner: 'profile' },
  title: { emoji: 'cmd_title', banner: 'profile' },
  language: { emoji: 'cmd_language', banner: 'server' },
  friend: { emoji: 'cmd_friend', banner: 'social' },
  rep: { emoji: 'cmd_rep', banner: 'social' },
};

/**
 * Command emoji PNGs (one per command) kept as a separate family so the
 * application-emoji catalog and its counters stay untouched.
 */
function commandEmojiFiles() {
  const path = require('node:path');
  const dir = path.join(__dirname, '..', '..', 'assets', 'loayx', 'command-emojis');
  try {
    return require('node:fs')
      .readdirSync(dir)
      .filter((entry) => entry.endsWith('.png'))
      .sort()
      .map((entry) => ({ name: entry.replace(/\.png$/, ''), file: `command-emojis/${entry}` }));
  } catch {
    return [];
  }
}

const BANNERS = [
  { name: 'profile', file: 'banners/profile.png', ar: 'الملف الشخصي', en: 'Profile' },
  { name: 'economy', file: 'banners/economy.png', ar: 'الاقتصاد', en: 'Economy' },
  { name: 'shop', file: 'banners/shop.png', ar: 'المتجر', en: 'Shop' },
  { name: 'achievements', file: 'banners/achievements.png', ar: 'الإنجازات', en: 'Achievements' },
  { name: 'missions', file: 'banners/missions.png', ar: 'المهام', en: 'Missions' },
  { name: 'moderation', file: 'banners/moderation.png', ar: 'الإدارة', en: 'Moderation' },
  { name: 'protection', file: 'banners/protection.png', ar: 'الحماية', en: 'Protection' },
  { name: 'music', file: 'banners/music.png', ar: 'الموسيقى', en: 'Music' },
  { name: 'games', file: 'banners/games.png', ar: 'الألعاب', en: 'Games' },
  { name: 'server', file: 'banners/server.png', ar: 'إدارة السيرفر', en: 'Server Management' },
  { name: 'bank', file: 'banners/bank.png', ar: 'البنك', en: 'Bank' },
  { name: 'investments', file: 'banners/investments.png', ar: 'الاستثمارات', en: 'Investments' },
  { name: 'social', file: 'banners/social.png', ar: 'التواصل', en: 'Social' },
  { name: 'levels', file: 'banners/levels.png', ar: 'المستويات', en: 'Levels' },
  { name: 'leaderboard', file: 'banners/leaderboard.png', ar: 'المتصدرون', en: 'Leaderboard' },
  { name: 'tickets', file: 'banners/tickets.png', ar: 'التذاكر', en: 'Tickets' },
  { name: 'suggestions', file: 'banners/suggestions.png', ar: 'الاقتراحات', en: 'Suggestions' },
  { name: 'statistics', file: 'banners/statistics.png', ar: 'الإحصائيات', en: 'Statistics' },
  { name: 'help', file: 'banners/help.png', ar: 'المساعدة', en: 'Help Center' },
  { name: 'giveaway', file: 'banners/giveaway.png', ar: 'السحوبات', en: 'Giveaways' },
];

/**
 * Interface sections. `banner` is null when no dedicated banner exists, so a
 * section never shows an unrelated banner.
 */
const SECTIONS = {
  profile: { ar: 'الملف الشخصي', en: 'Profile', emoji: 'profile', banner: 'profile', accent: 'lavender' },
  economy: { ar: 'الاقتصاد', en: 'Economy', emoji: 'loayxcoin', banner: 'economy', accent: 'neon' },
  shop: { ar: 'المتجر', en: 'Shop', emoji: 'shop', banner: 'shop', accent: 'purple' },
  achievements: { ar: 'الإنجازات', en: 'Achievements', emoji: 'achievement', banner: 'achievements', accent: 'lavender' },
  missions: { ar: 'المهام', en: 'Missions', emoji: 'mission', banner: 'missions', accent: 'neon' },
  moderation: { ar: 'الإدارة', en: 'Moderation', emoji: 'moderator', banner: 'moderation', accent: 'purple' },
  protection: { ar: 'الحماية', en: 'Protection', emoji: 'shield', banner: 'protection', accent: 'neon' },
  music: { ar: 'الموسيقى', en: 'Music', emoji: 'music', banner: 'music', accent: 'lavender' },
  games: { ar: 'الألعاب', en: 'Games', emoji: 'games', banner: 'games', accent: 'purple' },
  server: { ar: 'إدارة السيرفر', en: 'Server Management', emoji: 'serveradmin', banner: 'server', accent: 'neon' },
  administration: { ar: 'إدارة النظام', en: 'System Management', emoji: 'sysadmin', banner: null, accent: 'neon' },
  utility: { ar: 'الأدوات', en: 'Tools', emoji: 'toolbox', banner: null, accent: 'lavender' },
  settings: { ar: 'الإعدادات', en: 'Settings', emoji: 'preferences', banner: null, accent: 'lavender' },
  social: { ar: 'التواصل', en: 'Social', emoji: 'heart', banner: 'social', accent: 'lavender' },
  tickets: { ar: 'التذاكر', en: 'Tickets', emoji: 'ticket', banner: 'tickets', accent: 'neon' },
  suggestions: { ar: 'الاقتراحات', en: 'Suggestions', emoji: 'suggestion', banner: 'suggestions', accent: 'lavender' },
  polls: { ar: 'التصويت', en: 'Polls', emoji: 'poll', banner: null, accent: 'purple' },
  statistics: { ar: 'الإحصائيات', en: 'Statistics', emoji: 'analytics', banner: 'statistics', accent: 'neon' },
  help: { ar: 'المساعدة', en: 'Help', emoji: 'star', banner: 'help', accent: 'lavender' },
  giveaway: { ar: 'السحوبات', en: 'Giveaways', emoji: 'gift', banner: 'giveaway', accent: 'neon' },
  bank: { ar: 'البنك', en: 'Bank', emoji: 'wallet', banner: 'bank', accent: 'neon' },
  investments: { ar: 'الاستثمارات', en: 'Investments', emoji: 'coins', banner: 'investments', accent: 'purple' },
  levels: { ar: 'المستويات', en: 'Levels', emoji: 'level', banner: 'levels', accent: 'lavender' },
  leaderboard: { ar: 'المتصدرون', en: 'Leaderboard', emoji: 'crown', banner: 'leaderboard', accent: 'neon' },
};

/** Command category (src/commands/<category>) → brand section. */
const CATEGORY_SECTIONS = {
  general: 'help',
  profile: 'profile',
  economy: 'economy',
  games: 'games',
  music: 'music',
  social: 'social',
  moderation: 'moderation',
  guild: 'server',
  protection: 'protection',
  administration: 'administration',
  utility: 'utility',
  settings: 'settings',
};

const byName = (list, name) => list.find((entry) => entry.name === String(name ?? '').toLowerCase());

module.exports = {
  PALETTE,
  ACCENTS,
  EMOJIS,
  ICONS,
  BANNERS,
  SECTIONS,
  COMMAND_IDENTITY,
  commandEmojiFiles,
  CATEGORY_SECTIONS,
  findEmoji: (name) => byName(EMOJIS, name),
  findIcon: (name) => byName(ICONS, name),
  findBanner: (name) => byName(BANNERS, name),
};
