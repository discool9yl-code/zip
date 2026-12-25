'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

/**
 * Supported sources:
 * - direct audio URLs (mp3, wav, ogg, m4a, webm...),
 * - local audio files,
 * - search / YouTube links when yt-dlp is installed on the machine
 *   (yt-dlp is not bundled - see README).
 *
 * yt-dlp runs as a child process, never blocking the event loop.
 */

const YT_DLP_ARGS = [
  '--js-runtimes', 'node',
  // YouTube needs the EJS challenge solver; yt-dlp caches it after the first fetch.
  '--remote-components', 'ejs:github',
  '-f', 'bestaudio/best',
  '--no-playlist',
];
/** Same options, streaming the audio to stdout (used by the player). */
const YT_DLP_DOWNLOAD_ARGS = [...YT_DLP_ARGS, '-o', '-'];

let ytdlpCache = { value: false, checkedAt: 0 };

function runYtDlp(args, timeoutMs = 30_000) {
  return new Promise((resolve) => {
    let stdout = '';
    let settled = false;
    const child = spawn('yt-dlp', args, { stdio: ['ignore', 'pipe', 'pipe'] });

    const timer = setTimeout(() => {
      if (!settled) child.kill('SIGKILL');
    }, timeoutMs);
    timer.unref?.();

    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.on('error', () => {
      settled = true;
      clearTimeout(timer);
      resolve({ code: -1, stdout: '' });
    });
    child.on('close', (code) => {
      settled = true;
      clearTimeout(timer);
      resolve({ code, stdout });
    });
  });
}

/** True when yt-dlp is available (cached for one minute). */
async function hasYtDlp() {
  const now = Date.now();
  if (now - ytdlpCache.checkedAt < 60_000) return ytdlpCache.value;

  const result = await runYtDlp(['--version'], 5_000);
  ytdlpCache = { value: result.code === 0, checkedAt: now };
  return ytdlpCache.value;
}

function isUrl(value) {
  return /^https?:\/\//i.test(value);
}

function titleFromUrl(url) {
  try {
    const parsed = new URL(url);
    const name = decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() || '');
    return name || parsed.hostname;
  } catch {
    return 'Audio';
  }
}

async function resolveWithYtDlp(target) {
  const result = await runYtDlp([...YT_DLP_ARGS, '-j', target]);
  if (result.code !== 0) return { error: 'unavailable' };

  try {
    const info = JSON.parse(result.stdout);
    // Live streams have no duration and often end up silent in the player.
    if (info.is_live) return { error: 'live' };
    // yt-dlp downloads the audio itself (piped to ffmpeg), so we keep
    // the stable webpage URL instead of an expiring stream URL.
    const ytdlpUrl = info.webpage_url ?? (isUrl(target) ? target : null);
    if (!ytdlpUrl) return { error: 'unavailable' };
    return {
      ytdlpUrl,
      title: info.title || 'Audio',
      artist: info.artist ?? info.uploader ?? null,
      duration: info.is_live ? null : (info.duration ?? null),
      thumbnail: info.thumbnail ?? null,
      source: new URL(ytdlpUrl).hostname,
    };
  } catch {
    return { error: 'unavailable' };
  }
}

/**
 * Turns user input into a playable track.
 * Resolves to { url, title, duration, thumbnail, source } or { error }.
 */
async function resolveTrack(query) {
  const trimmed = String(query || '').trim();
  if (!trimmed) return { error: 'empty' };

  if (isUrl(trimmed)) {
    const isYouTube = /(youtube\.com|youtu\.be)/i.test(trimmed);
    if (isYouTube) {
      if (!(await hasYtDlp())) return { error: 'ytdlp-missing' };
      return resolveWithYtDlp(trimmed);
    }
    return {
      url: trimmed,
      title: titleFromUrl(trimmed),
      duration: null,
      thumbnail: null,
      source: new URL(trimmed).hostname,
    };
  }

  // Local file support (absolute or relative to the project).
  const localPath = path.resolve(process.cwd(), trimmed);
  if (fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
    return {
      url: localPath,
      title: path.basename(localPath),
      duration: null,
      thumbnail: null,
      source: 'file',
    };
  }

  if (!(await hasYtDlp())) return { error: 'ytdlp-missing' };
  return resolveWithYtDlp(`ytsearch1:${trimmed}`);
}

module.exports = { hasYtDlp, isUrl, resolveTrack, YT_DLP_DOWNLOAD_ARGS };
