'use strict';

const { getDatabase } = require('../database');
const { getUser } = require('../database/users');
const { getRank } = require('../database/levels');

/**
 * Every achievement has a real condition checked against stored data.
 * Add an entry here and it becomes unlockable + listed automatically.
 */
const ACHIEVEMENTS = [
  { id: 'first_steps', icon: '✦', check: (s) => s.messages >= 1 },
  { id: 'chatterbox', icon: '◆', check: (s) => s.messages >= 100 },
  { id: 'level_5', icon: '★', check: (s) => s.level >= 5 },
  { id: 'level_10', icon: '♛', check: (s) => s.level >= 10 },
  { id: 'wealthy', icon: '◈', check: (s) => s.coins + s.bank >= 1000 },
  { id: 'first_friend', icon: '♡', check: (s) => s.friends >= 1 },
  { id: 'respected', icon: '✧', check: (s) => s.reputation >= 1 },
  { id: 'generous', icon: '❖', check: (s) => s.repGiven >= 1 },
];

function collectStats(userId) {
  const db = getDatabase();
  const user = getUser(userId) ?? {};
  const rank = getRank(userId);

  const friends = db
    .prepare('SELECT COUNT(*) AS total FROM friends WHERE user_id = ?')
    .get(userId).total;
  const repGiven = db
    .prepare('SELECT COUNT(*) AS total FROM reputation_log WHERE giver_id = ?')
    .get(userId).total;

  return {
    messages: user.message_count ?? 0,
    level: rank.level,
    coins: user.coins ?? 0,
    bank: user.bank ?? 0,
    friends: Number(friends),
    reputation: user.reputation ?? 0,
    repGiven: Number(repGiven),
  };
}

function getUnlocked(userId) {
  const db = getDatabase();
  return new Set(
    db
      .prepare('SELECT achievement_id FROM user_achievements WHERE user_id = ?')
      .all(userId)
      .map((row) => row.achievement_id)
  );
}

/** Checks every achievement and stores newly unlocked ones. */
function checkAchievements(userId) {
  const db = getDatabase();
  const stats = collectStats(userId);
  const unlocked = getUnlocked(userId);
  const newly = [];

  for (const achievement of ACHIEVEMENTS) {
    if (unlocked.has(achievement.id)) continue;
    if (!achievement.check(stats)) continue;
    db.prepare(
      'INSERT OR IGNORE INTO user_achievements (user_id, achievement_id) VALUES (?, ?)'
    ).run(userId, achievement.id);
    newly.push(achievement);
  }
  return newly;
}

function listAchievements(userId) {
  const unlocked = getUnlocked(userId);
  return ACHIEVEMENTS.map((achievement) => ({
    ...achievement,
    unlocked: unlocked.has(achievement.id),
  }));
}

module.exports = { ACHIEVEMENTS, checkAchievements, listAchievements, collectStats };
