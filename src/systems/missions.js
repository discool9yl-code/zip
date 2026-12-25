'use strict';

const { addProgress } = require('../database/missions');
const { ensureCurrentSeason, addSeasonXp } = require('../database/seasons');
const { checkCooldown } = require('../utils/cooldowns');

/**
 * Season XP earned per tracked activity unit.
 * XP-type events are excluded so XP is not counted twice.
 */
const SEASON_XP_WEIGHTS = {
  messages: 1,
  games: 5,
  commands: 1,
  rep: 10,
  friends: 10,
  daily: 5,
  xp: 0,
};

/**
 * Records a real activity event exactly once:
 * - advances matching missions (capped at their target),
 * - adds Season XP.
 *
 * Message events are rate-limited so flooding cannot farm progress.
 */
function trackActivity(userId, type, amount = 1) {
  if (!userId || amount <= 0) return;

  if (type === 'messages') {
    if (checkCooldown(`mission:messages:${userId}`, 5_000) > 0) return;
  }

  const season = ensureCurrentSeason();
  addProgress(userId, type, amount, season.id);

  const weight = SEASON_XP_WEIGHTS[type] ?? 0;
  if (weight > 0) addSeasonXp(userId, Math.max(1, Math.floor(amount * weight)));
}

module.exports = { trackActivity, SEASON_XP_WEIGHTS };
