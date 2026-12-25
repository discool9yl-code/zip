'use strict';

/**
 * Preview harness: runs the REAL bot commands and UI builders against a
 * TEMPORARY SQLite database filled with demo data. The real database and
 * the bot's functions are never touched.
 */

const path = require('node:path');
const { Collection, PermissionsBitField, ButtonStyle } = require('discord.js');
const { loadCommands } = require('../../src/handlers/commands');

const ROOT = path.join(__dirname, '..', '..');

const DEMO = {
  guildId: '900000000000000001',
  guildName: 'LOAYX Universe',
  botId: '900000000000000002',
  channelId: '700000000000000001',
  roleId: '444444444444444444',
  user: { id: '111111111111111111', username: 'layan' },
  friend: { id: '222222222222222222', username: 'kareem' },
  third: { id: '333333333333333333', username: 'sara' },
};

// Discord's default avatar CDN assets - not real user data.
const AVATARS = {
  layan: 'https://cdn.discordapp.com/embed/avatars/0.png',
  kareem: 'https://cdn.discordapp.com/embed/avatars/1.png',
  sara: 'https://cdn.discordapp.com/embed/avatars/3.png',
};

function demoUser(id, username) {
  return {
    id,
    username,
    tag: username,
    bot: false,
    displayAvatarURL: () => AVATARS[username] ?? AVATARS.layan,
  };
}

let channelCounter = 0;

function createClient() {
  const commands = loadCommands(path.join(ROOT, 'src', 'commands'));
  const aliases = new Collection();
  for (const command of commands.values()) {
    for (const alias of command.aliases ?? []) aliases.set(alias, command);
  }

  return {
    user: { id: DEMO.botId, tag: 'LOAYX#0001', displayAvatarURL: () => AVATARS.layan },
    commands,
    aliases,
    users: {
      fetch: async (id) =>
        demoUser(id, Object.values(DEMO).find((entry) => entry.id === id)?.username ?? 'member'),
    },
    channels: { cache: new Map() },
    ws: { ping: 42 },
  };
}

function createMocks({ mentions = {}, client }) {
  const captured = [];
  const capture = (payload) => {
    captured.push(payload);
    return { id: `captured-${captured.length}` };
  };

  channelCounter += 1;
  const channel = {
    id: `70000000000000${String(channelCounter).padStart(4, '0')}`,
    name: 'general',
    type: 0,
    isTextBased: () => true,
    isVoiceBased: () => false,
    send: async (payload) => capture(payload),
    messages: { fetch: async () => new Map() },
    createMessageCollector: () => ({ on() {}, stop() {} }),
    permissionsFor: () => ({ has: () => true }),
    permissionOverwrites: { edit: async () => {} },
    setRateLimitPerUser: async () => {},
    bulkDelete: async () => new Map(),
    delete: async () => {},
  };
  client.channels.cache.set(channel.id, channel);

  const member = {
    id: DEMO.user.id,
    user: demoUser(DEMO.user.id, 'layan'),
    roles: { cache: new Collection(), highest: { position: 1 }, add: async () => {}, remove: async () => {} },
    permissions: { has: () => true },
    voice: { channel: null, channelId: null },
    timeout: async () => {},
    ban: async () => {},
    kick: async () => {},
    setNickname: async () => {},
  };

  const guild = {
    id: DEMO.guildId,
    name: DEMO.guildName,
    memberCount: 1284,
    iconURL: () => null,
    ownerId: DEMO.user.id,
    createdTimestamp: Date.now() - 86_400_000 * 420,
    channels: {
      cache: new Map([[channel.id, channel]]),
      create: async () => channel,
      fetch: async () => channel,
    },
    members: {
      me: {
        id: DEMO.botId,
        permissions: { has: () => true },
        roles: { highest: { position: 99 }, cache: new Map() },
      },
      fetch: async (id) => ({ ...member, id, user: demoUser(id, 'kareem') }),
      cache: new Collection(),
    },
    roles: {
      everyone: { id: DEMO.guildId },
      cache: new Collection([[DEMO.roleId, { id: DEMO.roleId, name: 'Supporter' }]]),
      highest: { position: 100 },
    },
    fetchOwner: async () => ({ user: { tag: 'layan' } }),
    bans: { fetch: async () => null, remove: async () => {} },
    voiceAdapterCreator: {},
  };

  const mentionList = (value) => ({ first: () => value ?? null });

  const message = {
    id: 'msg-preview',
    content: '',
    createdTimestamp: Date.now(),
    author: demoUser(DEMO.user.id, 'layan'),
    member,
    guild,
    channel,
    client,
    mentions: {
      users: mentionList(mentions.user),
      members: mentionList(mentions.member),
      roles: mentionList(mentions.role),
      channels: mentionList(mentions.channel ?? channel),
    },
    reply: async (payload) => capture(payload),
    delete: async () => {},
  };

  return { message, captured, channel, guild };
}

/** Runs a real command and returns every captured V2 payload. */
async function runCommand(name, { args = [], lang = 'ar', mentions = {}, raw = false } = {}) {
  const { setUserLanguage } = require('../../src/database/users');
  setUserLanguage(DEMO.user.id, lang);

  const client = createClient();
  const mocks = createMocks({ mentions, client });
  const command = client.commands.get(name);
  if (!command) throw new Error(`Unknown command: ${name}`);

  await command.execute(mocks.message, args, client);
  if (raw) return mocks.captured;
  return mocks.captured.filter(
    (payload) => payload && typeof payload === 'object' && payload.components
  );
}

/** Seeds realistic demo data into the TEMPORARY database. */
function seedDemoData() {
  const { getDatabase } = require('../../src/database');
  const db = getDatabase();

  const { ensureUser } = require('../../src/database/users');
  for (const entry of [DEMO.user, DEMO.friend, DEMO.third]) ensureUser(entry.id, entry.username);

  const seedUser = (id, data) => {
    db.prepare(
      `UPDATE users SET xp = ?, level = ?, reputation = ?, coins = ?, bank = ?,
       message_count = ?, bio = ?, title = ? WHERE id = ?`
    ).run(data.xp, data.level, data.rep, data.coins, data.bank, data.messages, data.bio, data.title, id);
  };

  seedUser(DEMO.user.id, {
    xp: 12480, level: 16, rep: 47, coins: 2450, bank: 12000, messages: 3860,
    bio: 'مطوّرة ومصممة واجهات · أحب الألعاب العربية',
    title: 'الأسطورة',
  });
  seedUser(DEMO.friend.id, {
    xp: 9320, level: 13, rep: 21, coins: 1800, bank: 4300, messages: 2210,
    bio: 'لاعب XO محترف', title: 'المحارب',
  });
  seedUser(DEMO.third.id, {
    xp: 15700, level: 18, rep: 63, coins: 5200, bank: 9000, messages: 5104,
    bio: 'أجمع الألقاب النادرة', title: 'الأسطورة',
  });

  // Guild configuration
  const { updateGuildSettings } = require('../../src/database/guilds');
  updateGuildSettings(DEMO.guildId, {
    welcome_channel_id: DEMO.channelId,
    antilink: 1,
    prefix: '!',
    language: 'ar',
  });

  // Protection + security events + logs
  const protection = require('../../src/database/protection');
  protection.updateProtection(DEMO.guildId, {
    antispam: 1, antiraid: 1, verification: 1,
    verify_role: DEMO.roleId, raid_threshold: 6,
  });
  protection.addSecurityEvent(DEMO.guildId, 'spam', 'تم كتم عضو بعد 6 رسائل سريعة');
  protection.addSecurityEvent(DEMO.guildId, 'raid', '7 انضمام خلال دقيقة · تم التصدي');

  const logs = require('../../src/database/logs');
  logs.updateLogsConfig(DEMO.guildId, { channel_id: DEMO.channelId, events: ['memberJoin', 'modAction'] });

  // Moderation data
  const warnings = require('../../src/database/warnings');
  warnings.addWarning(DEMO.guildId, DEMO.friend.id, DEMO.user.id, 'تكرار الرسائل');
  const modcases = require('../../src/database/modcases');
  modcases.createCase(DEMO.guildId, 'warn', DEMO.friend.id, DEMO.user.id, 'تكرار الرسائل');
  modcases.createCase(DEMO.guildId, 'timeout', DEMO.friend.id, DEMO.user.id, '10 دقائق · إزعاج');

  // Ticket setup
  const tickets = require('../../src/database/tickets');
  tickets.updateTicketConfig(DEMO.guildId, {
    panel_channel: DEMO.channelId,
    log_channel: DEMO.channelId,
    support_role: DEMO.roleId,
  });
  tickets.addCategory(DEMO.guildId, 'دعم فني', '🎫');
  tickets.addCategory(DEMO.guildId, 'استفسار', '❓');
  tickets.addCategory(DEMO.guildId, 'اقتراح', '💡');

  // Suggestions channel
  const suggestions = require('../../src/database/suggestions');
  suggestions.setSuggestionChannel(DEMO.guildId, DEMO.channelId);

  // Music settings
  const musicConfig = require('../../src/database/musicConfig');
  musicConfig.updateMusicConfig(DEMO.guildId, {
    dj_role: DEMO.roleId,
    default_volume: 75,
    music_channel: DEMO.channelId,
  });

  // Friends, reputation log, achievements, season, games, inventory
  const friends = require('../../src/database/friends');
  friends.sendRequest(DEMO.user.id, DEMO.friend.id);
  friends.acceptRequest(DEMO.friend.id, DEMO.user.id);
  friends.sendRequest(DEMO.user.id, DEMO.third.id);

  const { giveReputation } = require('../../src/database/reputation');
  giveReputation(DEMO.user.id, DEMO.friend.id);

  const { checkAchievements } = require('../../src/systems/achievements');
  checkAchievements(DEMO.user.id);

  const seasons = require('../../src/database/seasons');
  const season = seasons.ensureCurrentSeason();
  seasons.addSeasonXp(DEMO.user.id, 680);
  seasons.addSeasonXp(DEMO.third.id, 910);

  const games = require('../../src/database/games');
  for (const [game, points] of [['trivia', 240], ['flags', 180], ['xo', 120], ['speed', 90]]) {
    games.addGameResult(DEMO.user.id, game, points, 1);
  }
  games.addGameResult(DEMO.third.id, 'trivia', 320, 1);

  const economy = require('../../src/database/economy');
  economy.addCoins(DEMO.user.id, 1000);
  const shop = require('../../src/database/shop');
  shop.buyItem(DEMO.user.id, 'star');
  shop.buyItem(DEMO.user.id, 'ocean');
  shop.buyItem(DEMO.user.id, 'frame_star');
  shop.useItem(DEMO.user.id, 'ocean');
  shop.useItem(DEMO.user.id, 'frame_star');

  // Analytics
  const analytics = require('../../src/database/analytics');
  for (let index = 0; index < 14; index += 1) {
    analytics.trackMessage(DEMO.guildId, DEMO.user.id);
    analytics.trackMessage(DEMO.guildId, DEMO.third.id);
  }
  for (let index = 0; index < 6; index += 1) analytics.trackMessage(DEMO.guildId, DEMO.friend.id);
  analytics.trackJoin(DEMO.guildId);
  analytics.trackJoin(DEMO.guildId);

  return season;
}

function cleanupDemoDatabase() {
  const fs = require('node:fs');
  const { closeDatabase } = require('../../src/database');
  closeDatabase();
  for (const suffix of ['', '-wal', '-shm']) {
    fs.rmSync(process.env.DATABASE_PATH + suffix, { force: true });
  }
}

module.exports = { DEMO, AVATARS, createClient, demoUser, runCommand, seedDemoData, cleanupDemoDatabase };
