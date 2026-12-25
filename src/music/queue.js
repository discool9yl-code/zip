'use strict';

/**
 * Pure queue logic - no voice or Discord dependency,
 * so it can be unit tested directly.
 */

function createQueueState({ volume = 80, loop = 'off', filter = 'off' } = {}) {
  return {
    queue: [],
    current: null,
    history: [],
    loop, // off | track | queue
    shuffle: false,
    volume,
    filter, // key in ../music/filters (off | bass | nightcore | ...)
  };
}

/** Stable identity for duplicate detection (stream tracks have no url). */
function trackKey(track) {
  return track.url ?? track.ytdlpUrl ?? track.title;
}

/** Adds a track, refusing exact duplicates of the current or queued tracks. */
function addTrack(state, track) {
  if (state.current && trackKey(state.current) === trackKey(track)) {
    return { ok: false, reason: 'duplicate' };
  }
  if (state.queue.some((entry) => trackKey(entry) === trackKey(track))) {
    return { ok: false, reason: 'duplicate' };
  }
  state.queue.push(track);
  return { ok: true, position: state.queue.length };
}

/** Removes a queued track by 1-based position. */
function removeTrack(state, position) {
  const index = position - 1;
  if (!Number.isInteger(index) || index < 0 || index >= state.queue.length) {
    return { ok: false, reason: 'invalid' };
  }
  const [removed] = state.queue.splice(index, 1);
  return { ok: true, track: removed };
}

function clearQueue(state) {
  const count = state.queue.length;
  state.queue = [];
  return count;
}

/** Fisher-Yates shuffle of the upcoming queue. */
function shuffleQueue(state) {
  for (let index = state.queue.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [state.queue[index], state.queue[swap]] = [state.queue[swap], state.queue[index]];
  }
  state.shuffle = !state.shuffle;
  return state.shuffle;
}

/**
 * Advances to the next track respecting the loop mode:
 * - track: replay the current track
 * - queue: send the finished track to the end of the queue
 * - off:   discard it into the history
 */
function advance(state) {
  const finished = state.current;

  if (finished && state.loop === 'track') {
    return { track: finished, repeat: true };
  }

  if (finished) {
    state.history.push(finished);
    if (state.history.length > 50) state.history.shift();
    if (state.loop === 'queue') state.queue.push(finished);
  }

  const next = state.queue.shift() ?? null;
  state.current = next;
  return { track: next, repeat: false };
}

/** Goes back to the last played track (which returns to the queue front). */
function previous(state) {
  const last = state.history.pop();
  if (!last) return { ok: false, reason: 'empty' };

  if (state.current) state.queue.unshift(state.current);
  state.current = last;
  return { ok: true, track: last };
}

function cycleLoop(state) {
  const order = ['off', 'track', 'queue'];
  state.loop = order[(order.indexOf(state.loop) + 1) % order.length];
  return state.loop;
}

/** Formats seconds as m:ss or h:mm:ss. */
function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--:--';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const padded = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return hours ? `${hours}:${padded}` : `${minutes}:${String(secs).padStart(2, '0')}`;
}

const PAGE_SIZE = 10;

function paginate(list, page = 1, pageSize = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  const safePage = Math.min(Math.max(1, page), pages);
  const start = (safePage - 1) * pageSize;
  return {
    items: list.slice(start, start + pageSize),
    page: safePage,
    pages,
    start,
  };
}

module.exports = {
  PAGE_SIZE,
  createQueueState,
  trackKey,
  addTrack,
  removeTrack,
  clearQueue,
  shuffleQueue,
  advance,
  previous,
  cycleLoop,
  formatDuration,
  paginate,
};
