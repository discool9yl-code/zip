'use strict';

/**
 * LOAYX symbol library, drawn on a 24×24 grid.
 *
 * Every symbol has two optional fragments:
 *   s – stroke geometry (open paths, outlines)
 *   f – fill geometry (solid shapes)
 *
 * The renderer decides the paint: emojis use the LOAYX gradient, icons use
 * a single neon violet, so the same geometry stays consistent everywhere.
 */

const SYMBOLS = {
  // ── Progression ────────────────────────────────────────────────
  xp: { f: '<path d="M13 2 5.5 13.5H11L9 22l8.5-12H13Z"/>' },
  level: { s: '<path d="M4 20v-3M9.3 20v-6M14.6 20v-9M20 20V7"/>' },
  rank: {
    s: '<circle cx="12" cy="9" r="5"/><path d="M9 13.5 7 21l5-2.6L17 21l-2-7.5"/>',
    f: '<path d="m12 6.8.9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3Z"/>',
  },
  badge: {
    s: '<circle cx="12" cy="9" r="5"/><path d="M8.5 13.2 7 21l5-2.6L17 21l-1.5-7.8"/><path d="m9.5 9.2 1.8 1.8 3.4-3.4"/>',
  },
  achievement: {
    s: '<path d="M8 4h8v5a4 4 0 0 1-8 0Z"/><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3"/><path d="M12 13v4M9 20h6M10 17h4"/>',
  },
  trophy: {
    s: '<path d="M7 3h10v6a5 5 0 0 1-10 0Z"/><path d="M7 4H4v2a4 4 0 0 0 4 4M17 4h3v2a4 4 0 0 1-4 4"/><path d="M12 14v4M8 21h8M9 18h6"/>',
  },
  mission: {
    s: '<path d="M8 4h8v3H8Z"/><path d="M6 5h2M18 5h-2v16H6V5"/><path d="m9 12 2 2 4-5"/>',
  },
  season: {
    s: '<path d="M5 6h14v14H5Z"/><path d="M5 10h14M9 3v4M15 3v4"/><path d="M9 14h2M13 14h2M9 17h2"/>',
  },
  leaderboard: { s: '<path d="M4 20v-6h4v6M10 20V9h4v11M16 20v-8h4v8"/><path d="M3 20h18"/>' },

  // ── Economy ───────────────────────────────────────────────────
  coins: {
    s: '<ellipse cx="12" cy="7" rx="6" ry="3"/><path d="M6 7v4c0 1.66 2.69 3 6 3s6-1.34 6-3V7M6 11v4c0 1.66 2.69 3 6 3s6-1.34 6-3v-4"/>',
  },
  loayxcoin: {
    s: '<circle cx="12" cy="12" r="9.4"/><circle cx="12" cy="12" r="6.9"/><path d="M12 1.2l1.6 2.4L12 6l-1.6-2.4Z"/>',
    f: '<path d="M9.6 7.5h2.4v7h4.4v2.4H9.6Z"/>',
  },
  wallet: {
    s: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 16.5Z"/><path d="M4 8h14"/><path d="M15.5 12H21v3h-5.5a1.5 1.5 0 0 1 0-3Z"/>',
  },
  bank: {
    s: '<path d="M3 9l9-5 9 5Z"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/>',
  },
  shop: { s: '<path d="M6.5 8.5h11L19 20H5Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>' },
  inventory: { s: '<path d="M4 8h16v12H4Z"/><path d="M4 8 6 5h12l2 3"/><path d="M12 8v12"/>' },
  gift: {
    s: '<path d="M4 9h16v4H4Z"/><path d="M6 13h12v7H6Z"/><path d="M12 9v11"/><path d="M12 9C8 9 7 4 9.5 4 11 4 12 9 12 9Z"/><path d="M12 9c4 0 5-5 2.5-5C13 4 12 9 12 9Z"/>',
  },
  trade: { s: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>' },

  // ── Community ─────────────────────────────────────────────────
  profile: { s: '<circle cx="12" cy="8" r="4"/><path d="M5 21c0-3.5 3.13-6 7-6s7 2.5 7 6"/>' },
  poll: { s: '<path d="M4 4h16v16H4Z"/><path d="M8 16v-4M12 16v-7M16 16v-3"/>' },
  suggestion: {
    s: '<path d="M12 3a6 6 0 0 0-3.5 10.9c.8.6 1.5 1.6 1.5 2.6V17h4v-.5c0-1 .7-2 1.5-2.6A6 6 0 0 0 12 3Z"/><path d="M9.5 20h5M10 22h4"/>',
  },
  ticket: {
    s: '<path d="M4 8h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4Z"/><path d="M10 8v1.5M10 11v1.5M10 14v1.5M10 17v1"/>',
  },
  giveaway: {
    s: '<path d="M4 20l4-13 9 9Z"/><path d="M13 4l.8 2.2M17 3l.5 2.5M20 6l-2.2.8M16 9l2.2.8M19 12l-2 1.5"/>',
  },
  starboard: {
    s: '<path d="M4 4h16v16H4Z"/><path d="M12 7l1.6 3.2 3.4.5-2.5 2.4.6 3.4-3.1-1.6-3.1 1.6.6-3.4-2.5-2.4 3.4-.5Z"/>',
  },
  crown: { f: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5Z"/>' },
  star: { f: '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9Z"/>' },
  heart: {
    f: '<path d="M12 21S3 14.7 3 8.8C3 5.6 5.4 3 8.4 3c1.5 0 2.9.7 3.6 1.9C12.7 3.7 14.1 3 15.6 3 18.6 3 21 5.6 21 8.8 21 14.7 12 21 12 21Z"/>',
  },

  // ── Moderation & protection ───────────────────────────────────
  shield: { s: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6Z"/>' },
  security: { s: '<path d="M7 10h10v11H7Z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/><path d="M12 14v3"/>' },
  moderator: {
    s: '<path d="M14 3l7 7-3 3-7-7Z"/><path d="M12 5l7 7"/><path d="M4 20l9-9"/><path d="M3 21h8"/>',
  },
  moderation: {
    s: '<path d="M12 3v18M5 6h14"/><path d="M5 6 2 13h6Z"/><path d="M19 6l-3 7h6Z"/><path d="M8 21h8"/>',
  },
  warn: { s: '<path d="M12 3l9 17H3Z"/><path d="M12 9v5M12 17h.01"/>' },
  timeout: { s: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
  ban: { s: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>' },
  kick: { s: '<path d="M13 4h6v16h-6"/><path d="M4 12h10M10 8l4 4-4 4"/>' },
  raid: {
    s: '<circle cx="8" cy="8" r="3"/><path d="M2 20c0-3 2.7-5 6-5 1.2 0 2.3.2 3.2.7"/><circle cx="16" cy="8" r="3"/><path d="M14 15.2c.6-.1 1.3-.2 2-.2 3.3 0 6 2 6 5"/>',
    f: '<path d="M21 1l-2 5h2L19 11l.5-4H18Z"/>',
  },
  verification: { s: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6Z"/><path d="m9 12 2 2 4-4"/>' },
  logs: { s: '<path d="M6 3h9l4 4v14H6Z"/><path d="M15 3v4h4"/><path d="M9 11h6M9 15h6M9 7h3"/>' },

  // ── Server & navigation ───────────────────────────────────────
  home: { s: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>' },
  settings: {
    s: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
  },
  admin: {
    s: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
  },
  analytics: { s: '<path d="M4 20V4M4 20h16"/><path d="M7 16l4-5 3 3 5-7"/>' },
  navigation: { s: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5Z"/>' },

  // ── Music & games ─────────────────────────────────────────────
  music: {
    s: '<path d="M9 18V5l10-2v13"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="16" cy="16" rx="3" ry="2.5"/>',
  },
  play: { f: '<path d="M8 5l11 7-11 7Z"/>' },
  pause: { f: '<rect x="7" y="5" width="3.4" height="14" rx="1"/><rect x="13.6" y="5" width="3.4" height="14" rx="1"/>' },
  skip: { f: '<path d="M6 5l9 7-9 7Z"/><rect x="16" y="5" width="2.4" height="14" rx="1"/>' },
  queue: {
    s: '<path d="M4 6h12M4 11h12M4 16h7"/><path d="M18 8v9"/>',
    f: '<ellipse cx="18" cy="18.5" rx="2.5" ry="2"/>',
  },
  games: {
    s: '<path d="M4 4h16v16H4Z"/>',
    f: '<circle cx="8.5" cy="8.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="15.5" cy="15.5" r="1.4"/>',
  },
  loading: { s: '<path d="M12 3a9 9 0 1 1-8.5 6"/>', f: '<circle cx="12" cy="12" r="2"/>' },

  // ── Status & utility ─────────────────────────────────────────
  success: { s: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>' },
  error: { s: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>' },
  warning: { s: '<path d="M12 3l9 17H3Z"/><path d="M12 9v5M12 17h.01"/>' },
  search: { s: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>' },
  clock: { s: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
  globe: {
    s: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 7h14M5 17h14"/>',
  },
  refresh: { s: '<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/>' },
  book: {
    s: '<path d="M12 6c-2-1.5-4.5-2-7-2v14c2.5 0 5 .5 7 2 2-1.5 4.5-2 7-2V4c-2.5 0-5 .5-7 2Z"/><path d="M12 6v14"/>',
  },
  sparkle: { f: '<path d="M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2Z"/>' },
  gem: { s: '<path d="M7 4h10l4 6-9 10L3 10Z"/><path d="M3 10h18M9 4l-2 6 5 10 5-10-2-6"/>' },

  // ── Status & identity (emoji-only additions) ──────────────────
  info: { s: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8h.01"/>' },
  online: {
    s: '<circle cx="12" cy="12" r="9"/>',
    f: '<circle cx="12" cy="12" r="4"/>',
  },
  offline: { s: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>' },
  verified: {
    s: '<path d="M12 2.3l2.5 2.1 3.2-.3 1 3.1 2.8 1.7-1.3 3 1.3 3-2.8 1.7-1 3.1-3.2-.3-2.5 2.1-2.5-2.1-3.2.3-1-3.1L3.5 15l1.3-3-1.3-3L6.3 7l1-3.1 3.2.3Z"/><path d="m8.6 12 2.3 2.3 4.7-4.8"/>',
  },

  // ── Economy additions ─────────────────────────────────────────
  deposit: { s: '<path d="M12 4v10M8 10l4 4 4-4"/><path d="M4.5 17.5h15V21h-15Z"/>' },
  withdraw: { s: '<path d="M12 14V4M8 8l4-4 4 4"/><path d="M4.5 17.5h15V21h-15Z"/>' },
  transfer: {
    s: '<rect x="2.5" y="5.5" width="11" height="7.5" rx="1.5"/><path d="M15 9h5.5M18 6.5 20.5 9 18 11.5"/><path d="M6 20h7"/>',
  },
  investment: {
    s: '<path d="M3.5 19.5h17"/><path d="M5.5 15.5l4.5-4.5 3.5 3 5-6"/><path d="M14.5 8h4.5v4.5"/>',
  },
  profit: { s: '<path d="M4 17l6-6 4 4 6-7"/><path d="M15 8h5v5"/>' },
  loss: { s: '<path d="M4 7l6 6 4-4 6 7"/><path d="M15 16h5v-5"/>' },
  property: {
    s: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 10v10.5h12V10"/><path d="M10 20.5V14h4v6.5"/>',
  },
  business: {
    s: '<path d="M3.5 21V4.5h10.5V21"/><path d="M14 9.5h6.5V21"/><path d="M6.5 7.5h3M6.5 11h3M6.5 14.5h3M17 13h1M17 17h1"/><path d="M2.5 21h19"/>',
  },

  // ── Music additions ──────────────────────────────────────────
  stop: {
    s: '<rect x="4.5" y="4.5" width="15" height="15" rx="2.5"/>',
    f: '<rect x="8" y="8" width="8" height="8" rx="1"/>',
  },
  previous: { s: '<path d="M6 5v14"/>', f: '<path d="M19 5 9.5 12 19 19Z"/>' },
  volume: {
    s: '<path d="M4 9h4l5-4v14l-5-4H4Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  },
  shuffle: { s: '<path d="M3 6h4l10 12h4M3 18h4L17 6h4"/><path d="M18 3l3 3-3 3M18 15l3 3-3 3"/>' },
  repeat: {
    s: '<path d="M17 2.5l3.5 3.5L17 9.5"/><path d="M3.5 11V10a4 4 0 0 1 4-4h13"/><path d="M7 21.5 3.5 18 7 14.5"/><path d="M20.5 13v1a4 4 0 0 1-4 4h-13"/>',
  },
  nowplaying: {
    s: '<circle cx="12" cy="12" r="9"/>',
    f: '<path d="M10 8.3v7.4l6-3.7Z"/>',
  },

  // ── Games additions ──────────────────────────────────────────
  flags: { s: '<path d="M6 3v18"/><path d="M6 4.5h12l-3.2 4 3.2 4H6Z"/>' },
  xo: {
    s: '<path d="m4.5 4.5 5 5M9.5 4.5l-5 5"/><circle cx="16" cy="16.5" r="3.8"/>',
  },
  winner: {
    s: '<circle cx="12" cy="8.5" r="4.8"/><path d="m8.8 12.6-2 8.4 5.2-2.6 5.2 2.6-2-8.4"/><path d="m10 8.5 1.5 1.5 2.8-2.8"/>',
  },
  timer: {
    s: '<path d="M6.5 2h11M6.5 22h11"/><path d="M7.5 2v4a5 5 0 0 0 5 5 5 5 0 0 1 5 5v6M16.5 2v4a5 5 0 0 1-5 5 5 5 0 0 0-5 5v6"/><path d="M10 20h4"/>',
  },
  correct: {
    s: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m7.5 12 3 3 6-6"/>',
  },
  wrong: {
    s: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m9 9 6 6M15 9l-6 6"/>',
  },
  score: {
    s: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>',
    f: '<circle cx="12" cy="12" r="1.8"/>',
  },

  // ── Social additions ─────────────────────────────────────────
  friends: {
    s: '<circle cx="8" cy="9" r="3.3"/><circle cx="16.5" cy="9" r="3.3"/><path d="M1.8 20a6.2 6.2 0 0 1 12.4 0M10 20a6.2 6.2 0 0 1 12.4-2"/><path d="M12 2.5v1.8M11.1 3.4h1.8"/>',
  },
  reputation: {
    s: '<path d="M7 21V10.5l4.2-8.2 1.6 1a3.2 3.2 0 0 1 1.3 3.6l-1 2.6h5.5a2.6 2.6 0 0 1 2.5 3.4l-2 6.4A3.2 3.2 0 0 1 16 21Z"/><path d="M7 10.5H3V21h4"/>',
  },

  // ── Moderation additions ─────────────────────────────────────
  participants: {
    s: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17.5" cy="9" r="2.2"/><path d="M15 20a5 5 0 0 1 6.5-4.3"/>',
  },
  sysadmin: {
    s: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="m7 8.5 3 2.5-3 2.5M12.5 13.5H17"/><path d="M9 21h6M12 17v4"/>',
  },
  preferences: {
    s: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="7" cy="18" r="2"/>',
  },
  serveradmin: {
    s: '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01M11 7h6M11 17h6"/>',
  },
  toolbox: {
    s: '<path d="M3 9h18v11H3Z"/><path d="M8 9V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3"/><path d="M3 14h18M10 14v2h4v-2"/>',
  },
  mute: {
    s: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/><path d="m4 3 16 18"/>',
  },
  protection: {
    s: '<path d="M12 2.5 20 6v6c0 5-3.5 8.5-8 9.5-4.5-1-8-4.5-8-9.5V6Z"/><path d="M12 9.5v6M9 12.5h6"/>',
  },
};

module.exports = { SYMBOLS };
