'use strict';

const { getDatabase } = require('./index');
const { ensureUser, getUser } = require('./users');

/** Total XP needed to reach a level: 50 * (level - 1) * level. */
function totalXpForLevel(level) {
  return 50 * (level - 1) * level;
}

function levelFromXp(xp) {
  let level = 1;
  while (xp >= totalXpForLevel(level + 1)) level += 1;
  return level;
}

function getRank(userId) {
  ensureUser(userId);
  const user = getUser(userId);
  const level = levelFromXp(user.xp);
  const currentFloor = totalXpForLevel(level);
  const nextFloor = totalXpForLevel(level + 1);
  const needed = nextFloor - currentFloor;
  const progress = user.xp - currentFloor;

  return {
    xp: user.xp,
    level,
    progress,
    needed,
    percent: Math.min(100, Math.round((progress / needed) * 100)),
  };
}

function addXp(userId, amount) {
  const db = getDatabase();
  ensureUser(userId);
  const before = getRank(userId);

  db.prepare("UPDATE users SET xp = xp + ?, updated_at = datetime('now') WHERE id = ?").run(
    amount,
    userId
  );

  const after = getRank(userId);
  if (after.level > before.level) {
    db.prepare('UPDATE users SET level = ? WHERE id = ?').run(after.level, userId);
    return { ...after, levelUp: true, gained: amount };
  }
  return { ...after, levelUp: false, gained: amount };
}

function progressBar(percent, size = 12) {
  const filled = Math.round((percent / 100) * size);
  return '▰'.repeat(filled) + '▱'.repeat(size - filled);
}

module.exports = { totalXpForLevel, levelFromXp, getRank, addXp, progressBar };
