'use strict';

/** Parses durations like "30m", "2h", "1d" or "1h30m" into milliseconds. */
function parseDuration(input) {
  if (!input) return null;
  const matches = [...String(input).toLowerCase().matchAll(/(\d+)\s*([smhd])/g)];
  if (!matches.length) return null;

  const units = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  let total = 0;
  for (const [, amount, unit] of matches) total += Number(amount) * units[unit];
  return total > 0 ? total : null;
}

function formatDuration(ms) {
  const parts = [];
  const day = Math.floor(ms / 86_400_000);
  const hour = Math.floor((ms % 86_400_000) / 3_600_000);
  const minute = Math.floor((ms % 3_600_000) / 60_000);
  if (day) parts.push(`${day}d`);
  if (hour) parts.push(`${hour}h`);
  if (minute) parts.push(`${minute}m`);
  return parts.join(' ') || '0m';
}

/** UTC date key, e.g. 2026-12-06. */
function dayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

/** ISO week key, e.g. 2026-W49. */
function isoWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d - yearStart) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Parses "90", "1:30" or "1:02:03" into seconds. */
function parseTimestamp(input) {
  if (!input) return null;
  const text = String(input).trim();
  if (/^\d+$/.test(text)) return Number(text);

  const parts = text.split(':').map(Number);
  if (parts.some((part) => !Number.isFinite(part))) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

module.exports = { parseDuration, formatDuration, dayKey, isoWeekKey, parseTimestamp };
