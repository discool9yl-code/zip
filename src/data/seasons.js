'use strict';

const SEASON_DURATION_DAYS = 30;
const XP_PER_LEVEL = 100;
const MAX_LEVEL = 20;

/**
 * Free Season Pass reward track (levels 1-20).
 * Rewards are coins, XP, titles and collectible items.
 */
const SEASON_REWARDS = [
  { level: 1, coins: 100 },
  { level: 2, coins: 150 },
  { level: 3, item: 'bg_neon' },
  { level: 4, coins: 200 },
  { level: 5, coins: 250, xp: 20 },
  { level: 6, item: 'frame_star' },
  { level: 7, coins: 300 },
  { level: 8, coins: 350 },
  { level: 9, item: 'ocean' },
  { level: 10, coins: 500, xp: 50 },
  { level: 11, coins: 400 },
  { level: 12, item: 'bg_cosmic' },
  { level: 13, coins: 450 },
  { level: 14, coins: 500 },
  { level: 15, item: 'frame_crown' },
  { level: 16, coins: 600 },
  { level: 17, coins: 700 },
  { level: 18, item: 'gold' },
  { level: 19, coins: 800 },
  { level: 20, coins: 1000, item: 'frame_phoenix' },
];

function getReward(level) {
  return SEASON_REWARDS.find((reward) => reward.level === level) ?? null;
}

function levelFromSeasonXp(xp) {
  return Math.min(MAX_LEVEL, 1 + Math.floor(xp / XP_PER_LEVEL));
}

module.exports = {
  SEASON_DURATION_DAYS,
  XP_PER_LEVEL,
  MAX_LEVEL,
  SEASON_REWARDS,
  getReward,
  levelFromSeasonXp,
};
