'use strict';

/**
 * Self-check: verifies the foundation without needing a Discord token.
 * Run with: npm run check
 */

const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.DATABASE_PATH = path.join(os.tmpdir(), `loayx-selfcheck-${process.pid}.sqlite`);

const root = path.join(__dirname, '..');

async function main() {
  // 1. Translations load in every supported language.
  const { SUPPORTED_LANGUAGES, t } = require('../src/i18n');
  for (const lang of SUPPORTED_LANGUAGES) {
    assert.notStrictEqual(t(lang, 'brand.name'), 'brand.name');
    assert.notStrictEqual(t(lang, 'profile.title'), 'profile.title');
  }

  // 2. Database opens, migrates and stores data.
  const { getDatabase, closeDatabase } = require('../src/database');
  getDatabase();
  const { ensureUser, getUser, setUserLanguage } = require('../src/database/users');
  const first = ensureUser('123456789', 'loayx_tester');
  assert.strictEqual(first.language, 'en');
  setUserLanguage('123456789', 'ar');
  assert.strictEqual(getUser('123456789').language, 'ar');

  // 3. Every command and button loads.
  const { loadCommands } = require('../src/handlers/commands');
  const commands = loadCommands(path.join(root, 'src', 'commands'));
  for (const name of [
    'help', 'ping', 'profile', 'language',
    'ban', 'kick', 'timeout', 'warn', 'warnings', 'purge', 'slowmode',
    'autoreply', 'welcome', 'antilink',
    'balance', 'daily', 'coinflip', 'dice', 'rank', 'slots',
    'deposit', 'withdraw', 'pay', 'weekly', 'transactions', 'richest',
    'avatar', 'serverinfo',
    'bio', 'title', 'stats', 'leaderboard', 'achievements', 'reputation',
    'rep', 'friends', 'friend',
    'setprefix', 'setlanguage', 'settings',
    'unban', 'softban', 'unmute', 'clearwarns', 'nick', 'role', 'cases',
    'move', 'disconnect', 'deafen', 'undeafen', 'lock', 'unlock',
    'cmdconfig', 'protection', 'logs',
    'speed', 'flags', 'capitals', 'trivia', 'riddle', 'emoji', 'scramble',
    'reverse', 'math', 'xo', 'games',
    'shop', 'buy', 'sell', 'inventory', 'use', 'gift', 'trade',
    'giveaway', 'poll', 'ticket', 'suggestconfig', 'suggest', 'starboard',
    'autorole', 'analytics',
  ]) {
    assert.ok(commands.has(name), `missing command: ${name}`);
  }
  for (const command of commands.values()) {
    assert.ok(command.name && typeof command.execute === 'function');
    assert.ok(command.description);
    assert.ok(command.category);
  }

  // Guild settings, warnings, auto replies and economy.
  const { getGuildSettings, updateGuildSettings } = require('../src/database/guilds');
  updateGuildSettings('guild-1', { antilink: 1 });
  assert.strictEqual(getGuildSettings('guild-1').antilink, 1);

  const { addWarning, countWarnings } = require('../src/database/warnings');
  addWarning('guild-1', 'user-1', 'mod-1', 'test warning');
  assert.strictEqual(countWarnings('guild-1', 'user-1'), 1);

  const { addAutoReply, findAutoReply } = require('../src/database/autoreplies');
  addAutoReply('guild-1', 'hello', 'hi there');
  assert.ok(findAutoReply('guild-1', 'Hello!!'));

  const { claimDaily, getBalance } = require('../src/database/economy');
  assert.ok(claimDaily('user-1').claimed);
  assert.strictEqual(claimDaily('user-1').claimed, false);
  assert.strictEqual(getBalance('user-1').coins, 100);

  // Levels math and social systems.
  const { levelFromXp, totalXpForLevel, addXp } = require('../src/database/levels');
  assert.strictEqual(levelFromXp(0), 1);
  assert.strictEqual(levelFromXp(totalXpForLevel(2)), 2);
  assert.ok(addXp('user-1', 150).levelUp);

  const { deposit, withdraw, transfer, getRichest, getBalance: wallet } = require('../src/database/economy');
  assert.ok(deposit('user-1', 50));
  assert.strictEqual(wallet('user-1').bank, 50);
  assert.ok(withdraw('user-1', 20));
  assert.ok(transfer('user-1', 'user-2', 10).ok);
  assert.ok(getRichest(5).length >= 2);

  const friends = require('../src/database/friends');
  assert.ok(friends.sendRequest('user-1', 'user-2').ok);
  assert.ok(friends.acceptRequest('user-2', 'user-1'));
  assert.ok(friends.listFriends('user-1').includes('user-2'));

  const { giveReputation } = require('../src/database/reputation');
  assert.ok(giveReputation('user-1', 'user-2').ok);
  assert.strictEqual(giveReputation('user-2', 'user-2').ok, false);

  const { checkAchievements, listAchievements } = require('../src/systems/achievements');
  assert.ok(Array.isArray(checkAchievements('user-1')));
  assert.ok(listAchievements('user-1').length >= 8);

  const { setBio, getStats } = require('../src/database/profile');
  setBio('user-1', 'hello world');
  assert.strictEqual(getStats('user-1').bio, 'hello world');

  // Command settings, moderation cases, protection and logs.
  const commandSettings = require('../src/database/commandSettings');
  commandSettings.updateCommandSettings('guild-1', 'ping', { enabled: false });
  assert.strictEqual(commandSettings.getCommandSettings('guild-1', 'ping').enabled, 0);
  commandSettings.updateCommandSettings('guild-1', 'ping', { enabled: true });

  const { createCase, listCases } = require('../src/database/modcases');
  const modCase = createCase('guild-1', 'ban', 'user-1', 'mod-1', 'test');
  assert.strictEqual(modCase.case_number, 1);
  assert.strictEqual(listCases('guild-1', 'user-1').length, 1);

  const protectionDb = require('../src/database/protection');
  protectionDb.updateProtection('guild-1', { antispam: 1, raid_threshold: 7 });
  assert.strictEqual(protectionDb.getProtection('guild-1').raid_threshold, 7);

  const logsDb = require('../src/database/logs');
  logsDb.updateLogsConfig('guild-1', { channel_id: '123', events: ['memberJoin'] });
  assert.deepStrictEqual(logsDb.getLogsConfig('guild-1').events, ['memberJoin']);

  // Arabic aliases are registered on the client map.
  const { ARABIC_ALIASES } = require('../src/i18n/aliases');
  assert.ok(ARABIC_ALIASES.help.includes('مساعدة'));

  // Games engine: answer normalization, scoring and XO win detection.
  const gamesEngine = require('../src/systems/games');
  assert.strictEqual(gamesEngine.isCorrect('السّعوديّة!', { ar: 'السعودية', en: 'Saudi Arabia' }), true);
  assert.strictEqual(gamesEngine.isCorrect('مصر', { ar: 'السعودية', en: 'Saudi Arabia' }), false);

  const gamesDb = require('../src/database/games');
  gamesDb.addGameResult('user-1', 'trivia', 10, 1);
  assert.ok(gamesDb.getUserStats('user-1').points >= 10);
  assert.ok(gamesDb.getTopAll(5).length >= 1);
  assert.ok(Array.isArray(gamesDb.getTopWeekly(5)));

  assert.strictEqual(gamesEngine.xoWinner(['x', 'x', 'x', null, null, null, null, null, null]), 'x');
  assert.strictEqual(gamesEngine.xoWinner(['x', 'o', 'x', 'x', 'o', 'o', 'o', 'x', 'x']), 'draw');
  assert.strictEqual(gamesEngine.xoWinner(Array(9).fill(null)), null);

  // Shop, inventory and trading: atomic operations and anti-duplication.
  const { addCoins: addTestCoins } = require('../src/database/economy');
  const shop = require('../src/database/shop');
  addTestCoins('user-1', 500);

  assert.ok(shop.buyItem('user-1', 'newcomer').ok);
  assert.ok(shop.getInventory('user-1').length >= 1);
  assert.strictEqual(shop.buyItem('user-3', 'universe').ok, false, 'cannot buy without coins');

  assert.ok(shop.sellItem('user-1', 'newcomer').ok);
  assert.strictEqual(shop.sellItem('user-1', 'newcomer').ok, false, 'cannot sell twice');

  assert.ok(shop.buyItem('user-1', 'newcomer').ok);
  assert.ok(shop.useItem('user-1', 'newcomer', 'ar').ok);

  assert.ok(shop.giftItem('user-1', 'user-2', 'newcomer').ok);
  const offer = shop.createTradeOffer('user-2', 'user-1', 'newcomer');
  assert.ok(offer.ok);
  assert.ok(shop.resolveTrade(offer.offerId, 'user-1', true).ok);
  assert.strictEqual(shop.resolveTrade(offer.offerId, 'user-1', true).ok, false, 'trade cannot resolve twice');

  // Server management systems.
  const { parseDuration } = require('../src/utils/time');
  assert.strictEqual(parseDuration('1h30m'), 5_400_000);
  assert.strictEqual(parseDuration('bad'), null);

  const giveaways = require('../src/database/giveaways');
  const giveaway = giveaways.createGiveaway({ guildId: 'guild-1', channelId: 'ch-1', hostId: 'user-1', prize: 'Nitro', winners: 1, durationMs: 60_000 });
  assert.strictEqual(giveaways.toggleEntry(giveaway.id, 'user-2').joined, true);
  assert.strictEqual(giveaways.toggleEntry(giveaway.id, 'user-2').joined, false, 'no duplicate entries');
  giveaways.toggleEntry(giveaway.id, 'user-2');
  assert.deepStrictEqual(giveaways.pickWinners(giveaway.id), ['user-2']);

  const polls = require('../src/database/polls');
  const poll = polls.createPoll({ guildId: 'guild-1', channelId: 'ch-1', authorId: 'user-1', question: 'Best?', options: ['A', 'B'], durationMs: 60_000 });
  assert.ok(polls.vote(poll.id, 'user-2', 0).ok);
  assert.strictEqual(polls.vote(poll.id, 'user-2', 1).changed, true, 'one vote per user, last one wins');
  assert.deepStrictEqual(polls.getResults(poll.id).counts, [0, 1]);

  const tickets = require('../src/database/tickets');
  tickets.addCategory('guild-1', 'support', '🎫');
  assert.ok(tickets.findCategory('guild-1', 'support'));
  const ticket = tickets.createTicket('guild-1', 'channel-9', 'user-1', 1);
  assert.ok(tickets.getOpenTicket('guild-1', 'user-1'));
  assert.ok(tickets.closeTicket('channel-9'));
  assert.strictEqual(tickets.getTicketByChannel('channel-9').id, ticket.id);

  const suggestions = require('../src/database/suggestions');
  const suggestion = suggestions.createSuggestion('guild-1', 'user-1', 'Add more games');
  suggestions.voteSuggestion(suggestion.id, 'user-2', 1);
  assert.deepStrictEqual(suggestions.getSuggestionVotes(suggestion.id), { up: 1, down: 0 });
  assert.strictEqual(suggestions.resolveSuggestion(suggestion.id, 'accepted').status, 'accepted');
  assert.strictEqual(suggestions.voteSuggestion(suggestion.id, 'user-3', 1).ok, false, 'closed suggestions cannot be voted');

  const starboard = require('../src/database/starboard');
  starboard.updateStarboardConfig('guild-1', { channel_id: 'ch-2', threshold: 5, excludedChannels: ['ch-3'] });
  assert.strictEqual(starboard.getStarboardConfig('guild-1').threshold, 5);
  starboard.upsertStarEntry('guild-1', 'msg-1', { starboardMessageId: 's-1', authorId: 'user-1', sourceChannelId: 'ch-1', stars: 5 });
  assert.strictEqual(starboard.getStarEntry('guild-1', 'msg-1').stars, 5);

  const roles = require('../src/database/roles');
  roles.addAutoRole('guild-1', 'role-1');
  roles.addSelfRole('guild-1', 'role-2', 'Gamer');
  assert.ok(roles.listAutoRoles('guild-1').includes('role-1'));
  assert.strictEqual(roles.listSelfRoles('guild-1')[0].label, 'Gamer');

  const analytics = require('../src/database/analytics');
  analytics.trackMessage('guild-1', 'user-1');
  analytics.trackMessage('guild-1', 'user-1');
  analytics.trackJoin('guild-1');
  assert.strictEqual(analytics.getTotals('guild-1').messages, 2);
  assert.strictEqual(analytics.getTopMembers('guild-1')[0].messages, 2);

  // Prefix message handler exists.
  const messageCreate = require('../src/events/messageCreate');
  assert.ok(messageCreate.name && typeof messageCreate.execute === 'function');

  const { loadButtons } = require('../src/handlers/buttons');
  const buttons = loadButtons(path.join(root, 'src', 'buttons'));
  assert.ok(buttons.has('profile'));

  // 4. The Components V2 profile card builds correctly.
  const { buildProfileView } = require('../src/ui/profile');
  const fakeUser = {
    id: '123456789',
    username: 'loayx_tester',
    displayAvatarURL: () => 'https://cdn.discordapp.com/embed/avatars/0.png',
  };
  const container = buildProfileView({ user: fakeUser, record: getUser('123456789'), lang: 'ar' });
  const json = container.toJSON();
  assert.strictEqual(json.type, 17, 'container component type');
  assert.ok(Array.isArray(json.components) && json.components.length >= 4);

  // 5. Every notice is also a Components V2 payload.
  const { buildErrorNotice } = require('../src/ui/notice');
  const notice = buildErrorNotice('ar');
  assert.strictEqual(notice.components[0].toJSON().type, 17);
  assert.ok(notice.flags);

  // 6. Missions: progress caps, atomic single claim, no duplicate rewards.
  const { addCoins: addMissionCoins, getBalance: missionWallet } = require('../src/database/economy');
  const seasonsDb = require('../src/database/seasons');
  const missionsDb = require('../src/database/missions');
  const season = seasonsDb.ensureCurrentSeason();
  assert.ok(season.id >= 1, 'current season exists');
  assert.strictEqual(seasonsDb.ensureCurrentSeason().id, season.id, 'ensure is idempotent');

  const beforeCoins = missionWallet('user-1').coins;
  missionsDb.addProgress('user-1', 'messages', 999, season.id);
  const dailyMessages = missionsDb
    .listUserMissions('user-1', 'daily', season.id)
    .find((mission) => mission.id === 'd_messages');
  assert.strictEqual(dailyMessages.progress, 15, 'progress is capped at target');
  assert.ok(dailyMessages.complete);

  const firstClaim = missionsDb.claimMission('user-1', 'd_messages', season.id);
  assert.ok(firstClaim.ok, 'first claim works');
  const secondClaim = missionsDb.claimMission('user-1', 'd_messages', season.id);
  assert.strictEqual(secondClaim.ok, false, 'second claim is rejected');
  assert.strictEqual(secondClaim.reason, 'claimed');
  assert.strictEqual(missionWallet('user-1').coins, beforeCoins + 50, 'reward paid exactly once');

  const incomplete = missionsDb.claimMission('user-1', 'd_games', season.id);
  assert.strictEqual(incomplete.ok, false);
  assert.strictEqual(incomplete.reason, 'incomplete');

  const { dayKey, isoWeekKey } = require('../src/utils/time');
  assert.strictEqual(missionsDb.currentPeriodKey('daily'), dayKey());
  assert.strictEqual(missionsDb.currentPeriodKey('weekly'), isoWeekKey());
  assert.match(isoWeekKey(new Date('2026-01-05T12:00:00Z')), /^2026-W\d{2}$/);

  // 7. Seasons: XP, level rewards claimed once inside a transaction.
  seasonsDb.addSeasonXp('user-1', 250);
  const seasonView = seasonsDb.getSeasonView('user-1', season.id);
  assert.strictEqual(seasonView.level, 3, '250 xp = level 3');

  assert.ok(seasonsDb.claimSeasonReward('user-1', 1).ok, 'level 1 reward claimed');
  const doubleClaim = seasonsDb.claimSeasonReward('user-1', 1);
  assert.strictEqual(doubleClaim.ok, false, 'level 1 reward cannot be claimed twice');
  assert.strictEqual(doubleClaim.reason, 'claimed');
  assert.strictEqual(seasonsDb.claimSeasonReward('user-1', 10).reason, 'locked');

  // 8. Customization: ownership required, equip works, shop buys cosmetics.
  addMissionCoins('user-1', 2000);
  const shopDb = require('../src/database/shop');
  const customization = require('../src/database/customization');

  assert.strictEqual(
    customization.equipCosmetic('user-1', 'gold').ok,
    false,
    'cannot equip an unowned cosmetic'
  );
  assert.ok(shopDb.buyItem('user-1', 'gold').ok);
  assert.ok(shopDb.useItem('user-1', 'gold').ok, 'use equips a theme');
  assert.strictEqual(customization.getProfileDecor('user-1').theme.id, 'gold');
  assert.ok(customization.getItemHistory('user-1').some((entry) => entry.item_id === 'gold'));

  // 9. Restart test: data survives closing and reopening the database.
  const claimedBefore = missionsDb.getProgressRow('user-1', 'd_messages', missionsDb.currentPeriodKey('daily'));
  const seasonXpBefore = seasonsDb.getSeasonProgress('user-1', season.id).xp;
  closeDatabase();
  getDatabase();

  const claimedAfter = missionsDb.getProgressRow('user-1', 'd_messages', missionsDb.currentPeriodKey('daily'));
  assert.strictEqual(claimedAfter.claimed, claimedBefore.claimed, 'mission claim survives restart');
  assert.strictEqual(seasonsDb.getSeasonProgress('user-1', season.id).xp, seasonXpBefore, 'season xp survives restart');
  assert.strictEqual(
    missionsDb.claimMission('user-1', 'd_messages', season.id).ok,
    false,
    'duplicate claim still blocked after restart'
  );

  // 10. Music queue logic: duplicates, loops, shuffle, pagination, timestamps.
  const musicQueue = require('../src/music/queue');
  const { parseTimestamp } = require('../src/utils/time');

  const queueState = musicQueue.createQueueState({ volume: 60 });
  assert.strictEqual(musicQueue.addTrack(queueState, { url: 'a', title: 'A' }).ok, true);
  assert.strictEqual(musicQueue.addTrack(queueState, { url: 'a', title: 'A' }).reason, 'duplicate');
  assert.strictEqual(musicQueue.addTrack(queueState, { url: 'b', title: 'B' }).ok, true);
  assert.strictEqual(musicQueue.addTrack(queueState, { url: 'c', title: 'C' }).ok, true);

  assert.strictEqual(musicQueue.removeTrack(queueState, 2).track.title, 'B');
  assert.strictEqual(musicQueue.removeTrack(queueState, 99).ok, false);
  assert.strictEqual(queueState.queue.length, 2);

  let next = musicQueue.advance(queueState);
  assert.strictEqual(next.track.title, 'A');
  queueState.loop = 'track';
  assert.strictEqual(musicQueue.advance(queueState).repeat, true, 'loop track repeats');
  queueState.loop = 'off';
  next = musicQueue.advance(queueState);
  assert.strictEqual(next.track.title, 'C');
  assert.strictEqual(musicQueue.previous(queueState).track.title, 'A');
  assert.strictEqual(musicQueue.cycleLoop(queueState), 'track');

  const beforeShuffle = queueState.queue.map((track) => track.url).sort().join(',');
  musicQueue.shuffleQueue(queueState);
  assert.strictEqual(
    queueState.queue.map((track) => track.url).sort().join(','),
    beforeShuffle,
    'shuffle keeps tracks'
  );
  const beforeClear = queueState.queue.length;
  assert.strictEqual(musicQueue.clearQueue(queueState), beforeClear);
  assert.strictEqual(queueState.queue.length, 0);

  assert.strictEqual(musicQueue.formatDuration(75), '1:15');
  assert.strictEqual(musicQueue.formatDuration(3725), '1:02:05');
  assert.strictEqual(musicQueue.formatDuration(null), '--:--');
  assert.deepStrictEqual(musicQueue.paginate([1, 2, 3], 1, 2).items, [1, 2]);
  assert.strictEqual(musicQueue.paginate([1, 2, 3], 9, 2).page, 2);

  assert.strictEqual(parseTimestamp('90'), 90);
  assert.strictEqual(parseTimestamp('1:30'), 90);
  assert.strictEqual(parseTimestamp('1:02:03'), 3723);
  assert.strictEqual(parseTimestamp('bad'), null);

  // Two independent sessions never share state (multi-server isolation).
  const sessionA = musicQueue.createQueueState({ volume: 50 });
  const sessionB = musicQueue.createQueueState({ volume: 90 });
  musicQueue.addTrack(sessionA, { url: 'x', title: 'X' });
  assert.strictEqual(sessionA.queue.length, 1);
  assert.strictEqual(sessionB.queue.length, 0, 'sessions are isolated');
  assert.strictEqual(sessionB.volume, 90);

  // Music dependencies are installed.
  assert.doesNotThrow(() => require('@discordjs/voice'));
  assert.ok(require('ffmpeg-static'));

  closeDatabase();
  for (const suffix of ['', '-wal', '-shm']) {
    fs.rmSync(process.env.DATABASE_PATH + suffix, { force: true });
  }

  console.log('✔ Self-check passed: i18n, database, commands, buttons and Components V2 UI.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
