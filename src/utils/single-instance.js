'use strict';

/**
 * One LOAYX process per host.
 *
 * Two instances on the same token receive the same gateway events and answer
 * every message twice. The lock makes a second instance exit instead.
 *
 * The lock file is claimed with the exclusive `wx` flag so two processes
 * starting at the same moment cannot both win: exactly one create succeeds,
 * the loser reads the holder's pid and backs off. A stale lock left behind
 * by SIGKILL (pid no longer alive) is taken over on the next start.
 */

const fs = require('node:fs');
const path = require('node:path');

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function readHolder(lockPath) {
  try {
    return Number(fs.readFileSync(lockPath, 'utf8').trim()) || 0;
  } catch {
    return 0;
  }
}

function acquireSingleInstanceLock(lockPath = path.join(__dirname, '..', '..', 'data', 'loayx.lock')) {
  fs.mkdirSync(path.dirname(lockPath), { recursive: true });

  const claim = () => {
    // 'wx' fails if the file already exists: only one starter can win the race.
    fs.writeFileSync(lockPath, String(process.pid), { flag: 'wx' });
    return true;
  };

  try {
    claim();
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const holder = readHolder(lockPath);
    if (holder && holder !== process.pid && isAlive(holder)) return { ok: false, pid: holder };
    // Stale lock from a dead process (e.g. SIGKILL): take it over.
    try {
      fs.rmSync(lockPath, { force: true });
      claim();
    } catch {
      const current = readHolder(lockPath);
      return { ok: false, pid: current || holder };
    }
  }

  const release = () => {
    try {
      if (Number(fs.readFileSync(lockPath, 'utf8').trim()) === process.pid) fs.rmSync(lockPath);
    } catch {}
  };
  process.once('exit', release);
  return { ok: true, pid: process.pid, lockPath, release };
}

module.exports = { acquireSingleInstanceLock, isAlive };
