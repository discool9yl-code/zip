'use strict';

/** Image UIs for the music player and queue. */

const { t } = require('../../i18n');
const { formatDuration } = require('../../music/queue');
const { renderInfoCard } = require('./cards');

/**
 * Downloads cover art and inlines it as a data URI so Chromium never has to
 * reach the network while composing the card. Returns null on any failure.
 */
async function fetchArtwork(url) {
  if (!url || !/^https?:\/\//i.test(url)) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const type = (response.headers.get('content-type') || 'image/png').split(';')[0];
    if (!type.startsWith('image/')) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!bytes.length || bytes.length > 2_000_000) return null;
    return `data:${type};base64,${bytes.toString('base64')}`;
  } catch {
    return null;
  }
}

function trackRows(items, start) {
  return items.map((track, index) => ({
    label: `${start + index + 1}. ${track.title}`,
    value: `${formatDuration(track.duration)} · ${track.source ?? '-'}`,
  }));
}

async function renderNowPlaying({ lang, track, position = 0, volume = 80, loop = 'off', queueLength = 0, paused = false, shuffle = false }) {
  const duration = Number(track?.duration ?? 0);
  const percent = duration > 0 ? Math.min(100, Math.round((position / duration) * 100)) : 0;
  const artwork = track ? await fetchArtwork(track.thumbnail) : null;

  const art = track
    ? `<div class="hero">${
        artwork
          ? `<img src="${artwork}" alt="">`
          : '<div class="fallback">LOAYX</div>'
      }</div>`
    : '';

  const rows = track
    ? [
        ...(track.artist ? [{ label: t(lang, 'music.artist'), value: track.artist }] : []),
        { label: t(lang, 'music.duration'), value: `${formatDuration(position)} / ${formatDuration(duration)}` },
        ...(track.requesterName ? [{ label: t(lang, 'music.requester'), value: track.requesterName }] : []),
        { label: t(lang, 'music.source'), value: track.source ?? '-' },
        { label: t(lang, 'music.volume'), value: `${volume}%` },
        { label: t(lang, 'music.loop'), value: String(loop) },
        { label: t(lang, 'music.shuffle'), value: shuffle ? 'ON' : 'OFF' },
        { label: t(lang, 'music.upcoming', { count: queueLength }), value: String(queueLength) },
      ]
    : [{ label: t(lang, 'music.queueTitle'), value: t(lang, 'music.queueEmpty') }];

  return renderInfoCard({
    lang,
    title: t(lang, 'music.panelTitle'),
    subtitle: track ? track.title : t(lang, 'music.nothingPlaying'),
    badge: paused ? 'PAUSED' : track ? 'PLAYING' : 'IDLE',
    art,
    rows,
    progress: track ? percent : null,
    footer: track?.source ?? t(lang, 'brand.footer'),
    height: 640,
  });
}

async function renderQueuePage({ lang, items = [], start = 0, page = 1, pages = 1, current = null }) {
  const rows = trackRows(items, start);
  if (current) {
    rows.unshift({
      label: `▶ ${current.title}`,
      value: formatDuration(current.duration),
    });
  }

  return renderInfoCard({
    lang,
    title: t(lang, 'music.queueTitle'),
    subtitle: `${page}/${pages}`,
    badge: `${items.length}`,
    rows: rows.slice(0, 12),
    text: items.length ? '' : t(lang, 'music.queueEmpty'),
    footer: t(lang, 'brand.footer'),
    height: 620,
  });
}

module.exports = { renderNowPlaying, renderQueuePage, fetchArtwork };
