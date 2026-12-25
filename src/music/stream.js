'use strict';

const { spawn } = require('node:child_process');
const ffmpegPath = require('ffmpeg-static');
const { createAudioResource, StreamType } = require('@discordjs/voice');
const { YT_DLP_DOWNLOAD_ARGS } = require('./sources');
const { filterChain } = require('./filters');
const { logger } = require('../utils/logger');

/** Opus bitrate sent to Discord voice (96 kbps, inside Discord's 128 kbps cap). */
const BITRATE = 96_000;

/** Applies the 96 kbps opus bitrate to a voice resource when its encoder allows it. */
function applyBitrate(resource) {
  try {
    resource?.encoder?.setBitrate?.(BITRATE);
  } catch (error) {
    logger.warn(`Could not set opus bitrate: ${error.message}`);
  }
  return resource;
}

/**
 * Builds the audio stream for a track.
 * - yt-dlp tracks are downloaded by yt-dlp and piped into ffmpeg,
 *   so headers / DNS / format selection are handled by yt-dlp itself.
 * - direct URLs and local files are read by ffmpeg directly.
 */
function createAudioStream(track, { seek = 0, filter = 'off' } = {}) {
  let ytdlp = null;
  let ffmpeg = null;

  const ffmpegArgs = [];
  if (seek > 0) ffmpegArgs.push('-ss', String(seek));
  const af = filterChain(filter);
  // `-af` is an output option, so it must come after `-i` in the spawn args.
  const outputFilterArgs = af ? ['-af', af] : [];

  if (track.ytdlpUrl) {
    ytdlp = spawn('yt-dlp', [...YT_DLP_DOWNLOAD_ARGS, track.ytdlpUrl], { stdio: ['ignore', 'pipe', 'pipe'] });
    ytdlp.stderr.on('data', (chunk) => {
      const text = String(chunk).trim();
      // Progress lines are noisy; only surface real errors.
      if (/error|failed|unable/i.test(text)) logger.warn(`yt-dlp: ${text}`);
    });
    ytdlp.on('error', (error) => {
      logger.warn(`yt-dlp error: ${error.message}`);
      // Spawn failure (e.g. yt-dlp missing on the host): kill ffmpeg so the
      // resource ends and the player surfaces an error instead of silence.
      try { ffmpeg?.kill('SIGKILL'); } catch {}
    });

    ffmpegArgs.push('-i', 'pipe:0');
    ffmpeg = spawn(ffmpegPath, [
      ...ffmpegArgs,
      ...outputFilterArgs,
      '-loglevel', 'error',
      '-f', 's16le',
      '-ar', '48000',
      '-ac', '2',
      'pipe:1',
    ]);

    ytdlp.stdout.pipe(ffmpeg.stdin);
    ytdlp.stdout.on('error', () => {});
    ffmpeg.stdin.on('error', () => {});
  } else {
    // Reconnect flags are HTTP-only; ffmpeg rejects them for local files.
    if (/^https?:/i.test(track.url)) {
      ffmpegArgs.push('-reconnect', '1', '-reconnect_streamed', '1', '-reconnect_delay_max', '5');
    }
    ffmpegArgs.push('-i', track.url);
    ffmpeg = spawn(ffmpegPath, [
      ...ffmpegArgs,
      ...outputFilterArgs,
      '-loglevel', 'error',
      '-f', 's16le',
      '-ar', '48000',
      '-ac', '2',
      'pipe:1',
    ]);
  }

  ffmpeg.on('error', (error) => logger.warn(`ffmpeg error: ${error.message}`));
  ffmpeg.stderr.on('data', (chunk) => logger.warn(`ffmpeg: ${String(chunk).trim()}`));

  const resource = applyBitrate(
    createAudioResource(ffmpeg.stdout, {
      inputType: StreamType.Raw,
      inlineVolume: true,
    })
  );

  const kill = () => {
    try {
      ytdlp?.kill('SIGKILL');
    } catch {}
    try {
      ffmpeg?.kill('SIGKILL');
    } catch {}
  };

  return { resource, kill };
}

module.exports = { createAudioStream, BITRATE, applyBitrate };
