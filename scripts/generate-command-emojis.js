'use strict';

/**
 * Command emojis: one 128x128 branded PNG per command, drawn with the shared
 * Playwright renderer. Additive only - it never touches the brand catalog.
 *
 * Run: npm run command-emojis -- <output-dir>
 */

const fs = require('node:fs');
const path = require('node:path');
const { renderPng, closeRenderer } = require('../src/ui/image/renderer');

const SYMBOLS = {
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15" r="1.4"/>',
  unlock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.4-2.1"/><circle cx="12" cy="15" r="1.4"/>',
  slowmode: '<path d="M3.5 18a8.5 8.5 0 1 1 17 0"/><path d="M12 18l4.5-6"/><circle cx="12" cy="18" r="1.3"/><path d="M4 21h16"/>',
  purge: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/><path d="M10.5 10.5v6M13.5 10.5v6"/>',
  cases: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M7 12h10M7 15.5h7"/>',
  warnings: '<path d="M12 3l9 17H3Z"/><path d="M12 9v5M12 17h.01"/>',
  unban: '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',
  role: '<path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.4l6-.8Z"/>',
  balance: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.2"/>',
  deposit: '<path d="M12 4v9M8.5 9.5 12 13l3.5-3.5"/><path d="M4.5 16.5h15V20h-15Z"/>',
  withdraw: '<path d="M12 13V4M8.5 7.5 12 4l3.5 3.5"/><path d="M4.5 16.5h15V20h-15Z"/>',
  pay: '<rect x="2.5" y="6" width="12" height="8" rx="1.5"/><path d="M14.5 10h6M18 7.5 20.5 10 18 12.5"/><path d="M6 19h8"/>',
  shop: '<path d="M5 8h14l1.5 12h-17Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  inventory: '<path d="M3.5 8h17v12h-17Z"/><path d="M3.5 8 6 5h12l2.5 3"/><path d="M12 8v12"/>',
  daily: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="m9 15 2 2 4-4"/>',
  rank: '<path d="M4 20v-6M9.5 20V9M15 20V5M20.5 20v-9"/><path d="M3 20h18"/>',
  play: '<path d="M8 5l11 7-11 7Z"/>',
  pause: '<rect x="7" y="5" width="3.4" height="14" rx="1"/><rect x="13.6" y="5" width="3.4" height="14" rx="1"/>',
  skip: '<path d="M6 5l9 7-9 7Z"/><rect x="16" y="5" width="2.4" height="14" rx="1"/>',
  previous: '<path d="M18 5l-9 7 9 7Z"/><rect x="5.6" y="5" width="2.4" height="14" rx="1"/>',
  queue: '<path d="M4 6h12M4 11h12M4 16h7"/><path d="M18 8v9"/><ellipse cx="18" cy="18.5" rx="2.5" ry="2"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  shuffle: '<path d="M3 6h4l10 12h4M3 18h4L17 6h4"/><path d="M18 3l3 3-3 3M18 15l3 3-3 3"/>',
  volume: '<path d="M4 9h4l5-4v14l-5-4H4Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  flags: '<path d="M6 3v18"/><path d="M6 4.5h12l-3.2 4 3.2 4H6Z"/>',
  xo: '<path d="m4.5 4.5 5 5M9.5 4.5l-5 5"/><circle cx="16" cy="16.5" r="3.8"/>',
  trivia: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8v.3"/><path d="M12 17h.01"/>',
  riddle: '<path d="M6 4h12v16H6Z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  scramble: '<rect x="3" y="6" width="8" height="8" rx="1.5" transform="rotate(-8 7 10)"/><rect x="12" y="11" width="8" height="8" rx="1.5" transform="rotate(7 16 15)"/>',
  math: '<path d="M4 7h6M7 4v6"/><path d="M14 6h6"/><path d="M4 17h6"/><path d="M14 16h6M17 13v6"/>',
  speed: '<path d="M13 2 5.5 13.5H11L9 22l8.5-12H13Z"/>',
  capitals: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/><path d="m12 6 1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2L9 8.3l2-.3Z"/>',
  emoji: '<circle cx="12" cy="12" r="9"/><path d="M8.5 10h.01M15.5 10h.01"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/>',
  roulette: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/><path d="M12 3v7M12 14v7M3 12h7M14 12h7M5.5 5.5l5 5M13.5 13.5l5 5M18.5 5.5l-5 5M10.5 13.5l-5 5"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M5 21c0-3.5 3.13-6 7-6s7 2.5 7 6"/>',
  friends: '<circle cx="8" cy="9" r="3.3"/><circle cx="16.5" cy="9" r="3.3"/><path d="M1.8 20a6.2 6.2 0 0 1 12.4 0M10 20a6.2 6.2 0 0 1 12.4-2"/>',
  leaderboard: '<path d="M4 20v-6h4v6M10 20V9h4v11M16 20v-8h4v8"/><path d="M3 20h18"/>',
  reputation: '<path d="M7 21V10.5l4.2-8.2 1.6 1a3.2 3.2 0 0 1 1.3 3.6l-1 2.6h5.5a2.6 2.6 0 0 1 2.5 3.4l-2 6.4A3.2 3.2 0 0 1 16 21Z"/><path d="M7 10.5H3V21h4"/>',
  achievement: '<circle cx="12" cy="8.5" r="4.8"/><path d="m8.8 12.6-2 8.4 5.2-2.6 5.2 2.6-2-8.4"/><path d="m10 8.5 1.5 1.5 2.8-2.8"/>',
  mission: '<path d="M8 4h8v3H8Z"/><path d="M6 5h2M18 5h-2v16H6V5"/><path d="m9 12 2 2 4-5"/>',
  stocks: '<path d="M3.5 19.5h17"/><path d="M5.5 15l4.5-4.5 3.5 3 5-6"/><path d="M14.5 8h4.5v4.5"/>',
  portfolio: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="m7 15 3-3 2 2 4-4"/>',
  property: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 10v10.5h12V10"/><path d="M10 20.5V14h4v6.5"/>',
  business: '<path d="M3.5 21V4.5h10.5V21"/><path d="M14 9.5h6.5V21"/><path d="M6.5 7.5h3M6.5 11h3M6.5 14.5h3M17 13h1M17 17h1"/><path d="M2.5 21h19"/>',
  wealth: '<path d="M12 2.5 21 12l-9 9.5L3 12Z"/><path d="M7.5 12h9M12 7.5v9"/>',
  challenge: '<path d="M5 4l6 8-6 8M19 4l-6 8 6 8"/><circle cx="12" cy="12" r="1.6"/>',
  chess: '<path d="M4 20h16M6 20v-8l-2-6 5 3 3-5 3 5 5-3-2 6v8"/><path d="M12 4V2.5"/>',
  tempvoice: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M17 5h4M19 5l-2 2"/>',
  staff: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6Z"/><path d="m9 12 2 2 4-4"/>',
  bomb: '<circle cx="11" cy="14" r="7"/><path d="M15 8c1-3 3-4 5-4M18 3l1.5 2M20 6l-2 .5"/>',
  wisdom: '<path d="M4 5c2.5-1 5.5-1 8 1 2.5-2 5.5-2 8-1v13c-2.5-1-5.5-1-8 1-2.5-2-5.5-2-8-1Z"/><path d="M12 6v13"/>',
  tweet: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-3-.4-4.2-1L3 20l1.1-5.3A8.5 8.5 0 1 1 21 11.5Z"/>',
  dashboard: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 16v-5M12 16V8M16 16v-8"/>',
  mafia: '<path d="M4 10c4-1 12-1 16 0l-2 6H6Z"/><path d="M6 16h12l-1.5 4h-9Z"/><circle cx="12" cy="13" r="1.4"/>',
  chairs: '<path d="M7 3v9M7 12h10M17 12v9M7 12v9M7 17h10"/>',
  outsider: '<path d="M4 8c2.5-1.5 5.5-1.5 8 0 2.5-1.5 5.5-1.5 8 0v6c-2.5 1.5-5.5 1.5-8 0-2.5 1.5-5.5 1.5-8 0Z"/><path d="M8 11h.01M16 11h.01M12 14v1"/>',
  hide: '<rect x="5" y="3" width="14" height="18" rx="1"/><circle cx="15.5" cy="12" r="1.2"/>',
  replica: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 3v4h-4"/>',
  button: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>',
  rps: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 8 20 19M8.5 16 20 5"/>',
  joke: '<circle cx="12" cy="12" r="9"/><path d="M8 14c1 2 2.5 3 4 3s3-1 4-3M9 9.5h.01M15 9.5h.01"/>',
  ai: '<path d="M12 2l1.7 6.3L20 10l-6.3 1.7L12 18l-1.7-6.3L4 10l6.3-1.7Z"/><path d="M18.5 15.5l.8 2.7 2.7.8-2.7.8-.8 2.7-.8-2.7-2.7-.8 2.7-.8Z"/>',
  guess: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
  wyr: '<path d="M12 3v18M12 8c-2-3-6-4-9-2 1 3 4 5 9 2ZM12 16c2 3 6 4 9 2-1-3-4-5-9-2Z"/>',
  xp: '<path d="m12 3 2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.4l6-.8Z"/>',
  stream: '<rect x="2.5" y="6" width="13" height="12" rx="2"/><path d="M15.5 10.5 21 7v10l-5.5-3.5"/>',
  filter: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>',
  mahbas: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
  trade: '<path d="M4 8h12l-3-3M20 16H8l3 3"/>',
  richest: '<path d="M3 8l4 4 5-7 5 7 4-4v8H3Z"/><path d="M3 19.5h18"/>',
  collection: '<rect x="3" y="5" width="14" height="16" rx="2"/><path d="M7 2.5h14V18"/><circle cx="10" cy="12" r="3"/>',
  gift: '<path d="M4 9h16v4H4Z"/><path d="M6 13h12v7H6Z"/><path d="M12 9v11"/><path d="M12 9C8 9 7 4 9.5 4 11 4 12 9 12 9Z"/><path d="M12 9c4 0 5-5 2.5-5C13 4 12 9 12 9Z"/>',
  market: '<path d="M4 9h16v11H4Z"/><path d="M3 9l2-5h14l2 5"/><path d="M8 20v-6h8v6"/>',
  upgrade: '<circle cx="12" cy="12" r="9"/><path d="M12 16.5V8M8.5 11.5 12 8l3.5 3.5"/>',
  winner: '<circle cx="12" cy="8.5" r="4.8"/><path d="m8.8 12.6-2 8.4 5.2-2.6 5.2 2.6-2-8.4"/><path d="m10 8.5 1.5 1.5 2.8-2.8"/>',
  timer: '<path d="M6.5 2h11M6.5 22h11"/><path d="M7.5 2v4a5 5 0 0 0 5 5 5 5 0 0 1 5 5v6M16.5 2v4a5 5 0 0 1-5 5 5 5 0 0 0-5 5v6"/><path d="M10 20h4"/>',
  correct: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m7.5 12 3 3 6-6"/>',
  wrong: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m9 9 6 6M15 9l-6 6"/>',
  antilink: '<path d="M9 15l6-6"/><path d="M7.5 12 5 14.5a3.5 3.5 0 0 0 5 5l2.5-2.5M16.5 12 19 9.5a3.5 3.5 0 0 0-5-5L11.5 7"/><path d="m3 3 18 18"/>',
  autorole: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="18" cy="16" r="3"/><path d="M18 13v-1.5M18 20.5V19M15 16h-1.5M22.5 16H21"/>',
  logs: '<path d="M6 3h9l3 3v15H6Z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  welcome: '<path d="M4 21V5a2 2 0 0 1 2-2h8"/><path d="M11 12h9M17 8.5l3.5 3.5-3.5 3.5"/>',
  starboard: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m12 6.5 1.7 3.4 3.8.6-2.7 2.6.6 3.7-3.4-1.8-3.4 1.8.6-3.7-2.7-2.6 3.8-.6Z"/>',
  poll: '<path d="M3.5 4.5h11l4 4v11h-15Z"/><path d="M14 4.5v4h4.5"/><path d="M7.5 16v-3M11 16v-5M14.5 16v-2"/>',
  suggestconfig: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 1 3.5 10.9c-.6.4-1 1-1 1.8V16h-5v-.3c0-.8-.4-1.4-1-1.8A6 6 0 0 1 12 3Z"/><circle cx="18.5" cy="18.5" r="2.5"/><path d="M18.5 16.2v-.7M18.5 20.8v.7"/>',
  cmdconfig: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="m6.5 9 2.5 2.5L6.5 14M11.5 14.5h5"/>',
  setlanguage: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.6 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.6-3.8-9S9.5 5.5 12 3Z"/>',
  setprefix: '<path d="M7 5 4 12l3 7M17 5l3 7-3 7"/><path d="M12 5v4M12 12v.5M12 16v3"/>',
  settings: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="7" cy="18" r="2"/>',
  serverinfo: '<rect x="3" y="3.5" width="18" height="7" rx="2"/><rect x="3" y="13.5" width="18" height="7" rx="2"/><path d="M7 7h.01M7 17h.01M11 7h7M11 17h7"/>',
  avatar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3.2"/><path d="M6.5 18.5a5.7 5.7 0 0 1 11 0"/>',
  help: '<path d="M5 4h11l3 3v13H5Z"/><path d="M8.5 9a2 2 0 1 1 2.9 1.9c-.5.3-.9.8-.9 1.4v.4"/><path d="M10.5 15.5h.01"/>',
  ping: '<path d="M4 20a16 16 0 0 1 16-16"/><path d="M4 14a10 10 0 0 1 10-10"/><path d="M4 8a4 4 0 0 1 4-4"/><circle cx="5" cy="19" r="1.6"/>',
  protection: '<path d="M12 2.5 20 6v6c0 5-3.5 8.5-8 9.5-4.5-1-8-4.5-8-9.5V6Z"/><path d="M12 9v6M9 12h6"/>',
  friend: '<circle cx="9.5" cy="8" r="3.6"/><path d="M3 20a6.5 6.5 0 0 1 13 0"/><path d="M18.5 8.5v5M16 11h5"/>',
  missions: '<path d="M7 3h10v3H7Z"/><path d="M5 4.5h2M19 4.5h-2v17H5v-17"/><path d="m8 13 2 2 3.5-4M15 13h2M15 16.5h2"/>',
  ban: '<path d="M8 2.5h8L21.5 8v8L16 21.5H8L2.5 16V8Z"/><path d="M9 9l6 6M15 9l-6 6"/>',
  kick: '<path d="M8 3h4v8c0 2 1 3 3 3h5v6H8Z"/><path d="M8 12h4"/>',
  warn: '<path d="M12 3l9 17H3Z"/><path d="M12 9v5M12 17h.01"/>',
  timeout: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  clearwarns: '<path d="M4 16 14 6l6 6-8 8H8Z"/><path d="M9 21h12"/>',
  softban: '<path d="M15 3l-5 9"/><path d="M7 12h9l3 8H5Z"/><path d="M9 16v4M13 16v4"/>',
  deafen: '<path d="M5 14v-2a7 7 0 0 1 14 0v2"/><rect x="3" y="13" width="4" height="7" rx="1.5"/><rect x="17" y="13" width="4" height="7" rx="1.5"/><path d="m3 3 18 18"/>',
  undeafen: '<path d="M5 14v-2a7 7 0 0 1 14 0v2"/><rect x="3" y="13" width="4" height="7" rx="1.5"/><rect x="17" y="13" width="4" height="7" rx="1.5"/>',
  nick: '<path d="M3 6h11l4 4-4 4H3Z"/><path d="m18 14 3 3M8 9h4"/>',
  move: '<path d="M12 3v18M3 12h18"/><path d="m9 6 3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  disconnect: '<path d="M9 3v6M15 3v6"/><path d="M6 9a7 7 0 0 0 12 0"/><path d="M12 16v5"/><path d="m3 3 18 18"/>',
  unmute: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/><path d="M17 2.5l4 4M21 2.5l-4 4"/>',
  bank: '<path d="M3 9l9-5 9 5Z"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/>',
  buy: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2.5 3h3l2.5 12h11l2-8H7"/><path d="M13 6v4M11 8h4"/>',
  sell: '<path d="M3 12 12 3h9v9l-9 9Z"/><circle cx="17" cy="7" r="1.6"/><path d="M7 15h3"/>',
  claim: '<path d="M4 20v-7h5l2 2h5a2 2 0 0 1 0 4H9"/><circle cx="18" cy="6" r="3"/><path d="M18 4.5v3"/>',
  coinflip: '<circle cx="9" cy="9" r="5.5"/><circle cx="15" cy="15" r="5.5"/><path d="M9 7v4M7 9h4"/>',
  dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><circle cx="8" cy="8" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="16" cy="16" r="1.2"/><circle cx="16" cy="8" r="1.2"/><circle cx="8" cy="16" r="1.2"/>',
  slots: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M8.2 6v12M15.8 6v12"/><path d="M5 13h1.8M11 10h1.8M17 14h1.8"/>',
  use: '<path d="M8 12V5a2 2 0 0 1 4 0v6M12 11V4.5a2 2 0 0 1 4 0V12"/><path d="M16 12V7a2 2 0 0 1 4 0v8a6 6 0 0 1-6 6h-3a5 5 0 0 1-4-2l-3-4a1.8 1.8 0 0 1 2.8-2.2L8 13"/>',
  weekly: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="M7 14h2M11 14h2M15 14h2"/>',
  transactions: '<path d="M4 7h13l-3-3M20 17H7l3 3"/><circle cx="4" cy="17" r="1.5"/><circle cx="20" cy="7" r="1.5"/>',
  achievements: '<circle cx="12" cy="9" r="5"/><path d="m8.5 13-1.5 8 5-2.5 5 2.5-1.5-8"/><path d="m10 9 1.5 1.5L14 7.5"/>',
  badges: '<path d="M12 2.5 20 7v10l-8 4.5L4 17V7Z"/><circle cx="12" cy="12" r="3"/>',
  bio: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><circle cx="8" cy="11" r="2.2"/><path d="M4.5 16a4 4 0 0 1 7 0M14 10h5M14 13.5h5M14 17h3"/>',
  customize: '<path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h5a4 4 0 0 0 4-4c0-3-4-5-9-5Z"/><circle cx="7.5" cy="10" r="1.2"/><circle cx="10" cy="6.5" r="1.2"/><circle cx="14.5" cy="6.5" r="1.2"/>',
  rep: '<path d="M7 21V10.5l4.2-8.2 1.6 1a3.2 3.2 0 0 1 1.3 3.6l-1 2.6h5.5a2.6 2.6 0 0 1 2.5 3.4l-2 6.4A3.2 3.2 0 0 1 16 21Z"/><path d="M7 10.5H3V21h4"/><path d="M17 2v4M15 4h4"/>',
  season: '<path d="M12 21c-6-2-8-7-8-12 5 0 10 2 12 7"/><path d="M12 21c6-2 8-7 8-12-5 0-10 2-12 7"/><path d="M12 21v-5"/>',
  seasonrank: '<path d="M3 20h18"/><path d="M6 20v-6h4v6M14 20v-9h4v9M10 20v-3h4v3"/>',
  stats: '<circle cx="12" cy="12" r="9"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  theme: '<path d="M12 2.5S5 10 5 15a7 7 0 0 0 14 0c0-5-7-12.5-7-12.5Z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
  title: '<path d="M4 18h16l-2-7-4 3-2-5-2 5-4-3Z"/><path d="M6 21h12"/>',
  reverse: '<path d="M4 12a8 8 0 0 1 14-5"/><path d="M18 3v4h-4"/><path d="M20 12a8 8 0 0 1-14 5"/><path d="M6 21v-4h4"/>',
  join: '<path d="M14 3H5v18h9"/><path d="M10 12h11M17 8l4 4-4 4"/>',
  leave: '<path d="M10 3H5v18h5"/><path d="M14 12h7M18 8l3 4-3 4"/>',
  loop: '<path d="M17 2.5l3.5 3.5L17 9.5"/><path d="M3.5 11V10a4 4 0 0 1 4-4h13"/><path d="M7 21.5 3.5 18 7 14.5"/><path d="M20.5 13v1a4 4 0 0 1-4 4h-13"/>',
  musicset: '<path d="M9 18V5l10-2v13"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="16" cy="16" rx="3" ry="2.5"/><circle cx="20.5" cy="6.5" r="2.5"/>',
  nowplaying: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5Z"/>',
  remove: '<path d="M4 6h12M4 11h12M4 16h7"/><path d="M17 16h5"/>',
  resume: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5Z"/><path d="M21 3v4h-4"/>',
  seek: '<path d="M3 6l7 6-7 6ZM11 6l7 6-7 6ZM20 5v14"/>',
  clear: '<path d="M3 6h12M3 11h12M3 16h7"/><path d="M16 18l5-5M21 18l-5-5"/>',
  analytics: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9h9"/><path d="M12 12l-6.5 6.5"/>',
  autoreply: '<path d="M3 5h18v12H9l-6 4Z"/><path d="M9 9l3 2-3 2M14 9h3"/>',
  language: '<circle cx="12" cy="12" r="9"/><path d="M8 15l3-6 3 6M9 13h4"/><path d="M15.5 8.5c2 0 2.5 3 0 3s-2 3 0 3"/>',
  games: '<rect x="3" y="7" width="18" height="11" rx="4"/><path d="M7.5 12.5h3M9 11v3"/><circle cx="15.5" cy="11.5" r="1"/><circle cx="17.5" cy="14" r="1"/>',
  giveaway: '<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M4 13.5h16M12 10v10"/><path d="M12 10c-3 0-4-4-1.5-4C12 6 12 10 12 10ZM12 10c3 0 4-4 1.5-4C12 6 12 10 12 10Z"/><circle cx="19" cy="7" r="2.5"/>',
  suggest: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 1 3.5 10.9c-.6.4-1 1-1 1.8V16h-5v-.3c0-.8-.4-1.4-1-1.8A6 6 0 0 1 12 3Z"/>',
  ticket: '<path d="M3 7h18v4a2.5 2.5 0 0 0 0 5v4H3v-4a2.5 2.5 0 0 0 0-5Z"/><path d="M15 7v2M15 11v2M15 15v2"/>',
};

function html(paths, name = '') {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const bits = [0, 1, 2, 3].map((i) => String((hash >> (i * 2)) & 3).padStart(2, '0')[0]).join('');
  const binary = `${bits}${(hash % 2) ? '1' : '0'}`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html,body { width:128px; height:128px; }
    body { background: transparent; display:flex; align-items:center; justify-content:center; }
    .coin { position:relative; width:112px; height:112px; border-radius:50%; overflow:hidden;
      background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.16), rgba(255,255,255,.04) 60%, transparent 80%), #080808;
      border: 2px solid rgba(255,255,255,.55);
      box-shadow: 0 0 14px rgba(255,255,255,.18), inset 0 0 12px rgba(255,255,255,.10);
      display:flex; align-items:center; justify-content:center; }
    .bin { position:absolute; left:9px; bottom:7px; font-family:'Courier New',monospace; font-size:9px; letter-spacing:2px; color:rgba(255,255,255,.65); }
    svg { width:72px; height:72px; }
    .glow { stroke: #9a9a9a; stroke-width:3.2; opacity:.45; filter: blur(2.2px); }
    .art { stroke: url(#g); stroke-width:2.3; fill: none; stroke-linecap:round; stroke-linejoin:round; }
  </style></head><body><div class="coin">
    <svg viewBox="0 0 24 24">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#C9C9C9"/><stop offset="1" stop-color="#7A7A7A"/>
      </linearGradient></defs>
      <g class="glow">${paths}</g>
      <g class="art">${paths}</g>
    </svg>
    <span class="bin">${binary}</span>
  </div></body></html>`;
}

(async () => {
  const out = path.resolve(process.argv[2] || path.join('assets', 'loayx', 'command-emojis'));
  fs.mkdirSync(out, { recursive: true });
  const report = [];
  for (const [name, paths] of Object.entries(SYMBOLS)) {
    const buffer = await renderPng(html(paths, name), { width: 128, height: 128, scale: 1, omitBackground: true });
    if (!buffer) { report.push([name, 'FAILED']); continue; }
    fs.writeFileSync(path.join(out, `${name}.png`), buffer);
    report.push([name, `${buffer.length} bytes`]);
  }
  await closeRenderer();
  for (const [name, info] of report) console.log(`${name}: ${info}`);
  console.log(`\n${out}`);
  const good = report.filter(([, info]) => info !== 'FAILED').length;
  console.log(`${good}/${report.length} emojis written`);
  if (good !== report.length) process.exit(1);
})();
