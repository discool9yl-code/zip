'use strict';

/**
 * Mission catalog. Progress is tracked by real activity events
 * (see src/systems/missions.js) and stored per period in SQLite.
 *
 * period: daily | weekly | seasonal
 * type:   the activity event that increases progress
 */
const MISSIONS = [
  // Daily
  { id: 'd_messages', period: 'daily', type: 'messages', target: 15, reward: { coins: 50, xp: 10 } },
  { id: 'd_games', period: 'daily', type: 'games', target: 3, reward: { coins: 40 } },
  { id: 'd_xp', period: 'daily', type: 'xp', target: 50, reward: { coins: 30 } },
  { id: 'd_commands', period: 'daily', type: 'commands', target: 5, reward: { coins: 30 } },

  // Weekly
  { id: 'w_messages', period: 'weekly', type: 'messages', target: 100, reward: { coins: 300, xp: 50 } },
  { id: 'w_games', period: 'weekly', type: 'games', target: 10, reward: { coins: 250 } },
  { id: 'w_rep', period: 'weekly', type: 'rep', target: 2, reward: { coins: 150 } },
  { id: 'w_friends', period: 'weekly', type: 'friends', target: 1, reward: { coins: 150 } },

  // Seasonal
  { id: 's_messages', period: 'seasonal', type: 'messages', target: 500, reward: { coins: 500, xp: 100 } },
  { id: 's_games', period: 'seasonal', type: 'games', target: 30, reward: { coins: 400, item: 'bg_cosmic' } },
];

const MISSION_PERIODS = ['daily', 'weekly', 'seasonal'];

function getMissions(period = null) {
  return period ? MISSIONS.filter((mission) => mission.period === period) : MISSIONS;
}

function getMission(id) {
  return MISSIONS.find((mission) => mission.id === id) ?? null;
}

module.exports = { MISSIONS, MISSION_PERIODS, getMissions, getMission };
