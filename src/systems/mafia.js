'use strict';

/**
 * Pure logic for the simplified Mafia party game.
 * Roles are revealed to each player ephemerally (on their own click),
 * never in the public card.
 */

function roleCounts(playerCount) {
  return {
    mafia: Math.max(1, Math.floor(playerCount / 4)),
    doctor: playerCount >= 5 ? 1 : 0,
    sheriff: playerCount >= 7 ? 1 : 0,
  };
}

function assignRoles(playerIds, random = Math.random) {
  const counts = roleCounts(playerIds.length);
  const roles = [];
  for (let i = 0; i < counts.mafia; i += 1) roles.push('mafia');
  if (counts.doctor) roles.push('doctor');
  if (counts.sheriff) roles.push('sheriff');
  while (roles.length < playerIds.length) roles.push('citizen');

  const shuffledPlayers = [...playerIds];
  for (let i = shuffledPlayers.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [shuffledPlayers[i], shuffledPlayers[j]] = [shuffledPlayers[j], shuffledPlayers[i]];
  }
  const map = new Map();
  shuffledPlayers.forEach((id, i) => map.set(id, roles[i]));
  return map;
}

function alivePlayers(state, playerIds) {
  return playerIds.filter((id) => !state.dead.has(id));
}

function checkWin(state, playerIds) {
  const alive = alivePlayers(state, playerIds);
  const mafiaAlive = alive.filter((id) => state.roles.get(id) === 'mafia').length;
  if (mafiaAlive === 0) return 'citizens';
  if (mafiaAlive >= alive.length - mafiaAlive) return 'mafia';
  return null;
}

/** Resolves the night: returns the id who died, or null when saved / nobody targeted. */
function resolveNight(state, { killTarget = null, saveTarget = null } = {}) {
  if (!killTarget || killTarget === saveTarget) return null;
  if (state.dead.has(killTarget)) return null;
  state.dead.add(killTarget);
  return killTarget;
}

/** Tallies votes (Map voter->target), optionally ignoring invalid/dead targets. */
function tallyVotes(votes, validTargets) {
  const counts = new Map();
  for (const target of votes.values()) {
    if (validTargets && !validTargets.includes(target)) continue;
    counts.set(target, (counts.get(target) ?? 0) + 1);
  }
  let top = null;
  let topCount = 0;
  let tied = false;
  for (const [id, count] of counts.entries()) {
    if (count > topCount) { top = id; topCount = count; tied = false; }
    else if (count === topCount) tied = true;
  }
  return tied ? null : top;
}

module.exports = { roleCounts, assignRoles, alivePlayers, checkWin, resolveNight, tallyVotes };
