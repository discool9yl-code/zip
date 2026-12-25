'use strict';

/**
 * Real audio pipeline test (offline, no Discord needed):
 * 1. ffmpeg generates a tone, streams it through the same stream module
 *    the bot uses, and the AudioPlayer reaches "playing".
 * 2. With --ytdlp (or MUSIC_TEST_SOURCE="query"), it also resolves a real
 *    yt-dlp source and plays it for a few seconds.
 *
 * Run: npm run test:music  |  npm run test:music -- --ytdlp
 */

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ffmpegPath = require('ffmpeg-static');
const { AudioPlayerStatus, createAudioPlayer } = require('@discordjs/voice');
const { createAudioStream } = require('../src/music/stream');

const tonePath = path.join(os.tmpdir(), `loayx-tone-${process.pid}.mp3`);

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${args[0]} exited ${code}`))));
    child.on('error', reject);
  });
}

/** Plays a track through the real stream module and waits for "playing". */
function playAndVerify(stream, label) {
  const player = createAudioPlayer();
  const reachedPlaying = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout: ${label} never reached playing`)), 15_000);
    player.on(AudioPlayerStatus.Playing, () => {
      clearTimeout(timer);
      resolve();
    });
    player.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });

  player.play(stream.resource);
  return reachedPlaying.then(() => {
    player.stop(true);
    stream.kill();
    console.log(`✔ ${label}: AudioPlayer reached the playing state`);
  });
}

async function main() {
  await run(ffmpegPath, ['-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2', tonePath, '-loglevel', '0']);
  console.log('✔ generated a real 2s tone with ffmpeg');

  const local = createAudioStream({ url: tonePath });
  await playAndVerify(local, 'local file (ffmpeg → PCM → opus)');
  fs.rmSync(tonePath, { force: true });

  if (process.argv.includes('--ytdlp') || process.env.MUSIC_TEST_SOURCE) {
    const { resolveTrack } = require('../src/music/sources');
    const query = process.env.MUSIC_TEST_SOURCE || 'ode to joy beethoven';
    const track = await resolveTrack(query);
    if (track.error) throw new Error(`yt-dlp resolve failed: ${track.error}`);
    console.log(`✔ yt-dlp resolved: ${track.title} (${track.source})`);

    const remote = createAudioStream(track);
    await playAndVerify(remote, 'yt-dlp source (download → pipe → opus)');
  }

  const { createQueueState } = require('../src/music/queue');
  const { buildPanelPayload } = require('../src/music/panel');
  const { closeRenderer } = require('../src/ui/image');
  const state = createQueueState({ volume: 75 });
  state.current = { title: 'Mock Track', duration: 200, requesterId: '111111111111111111', source: 'youtube' };
  state.queue.push({ title: 'Next Track', duration: 120, requesterId: '111111111111111111', source: 'youtube' });
  const session = { guildId: '900000000000000001', state, player: { state: { status: 'playing' } } };
  const payload = await buildPanelPayload({ session, lang: 'ar', position: 30 });
  const panelFile = payload.files?.[0];
  const isPng = panelFile?.attachment && panelFile.attachment[0] === 0x89 && panelFile.attachment[1] === 0x50;
  if (!isPng) throw new Error('music panel did not produce a PNG attachment');
  const actionRows = (payload.components?.[0]?.components ?? []).filter((component) => component?.data?.type === 1);
  if (actionRows.length !== 3) throw new Error(`music controls lost: expected 3 action rows, got ${actionRows.length}`);
  console.log('✔ now-playing panel image renders and keeps both control rows');

  // Command-level tests with a mocked voice context (no live session needed), AR + EN.
  const guardPath = require.resolve('../src/music/guard');
  const langPath = require.resolve('../src/utils/lang');
  const originalGuard = require.cache[guardPath];
  const originalLang = require.cache[langPath];
  let currentLang = 'ar';
  require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: { requireVoice: async () => ({ session }) } };
  require.cache[langPath] = { id: langPath, filename: langPath, loaded: true, exports: { resolveLang: () => currentLang } };

  const queueCommand = require('../src/commands/music/queue');
  const nowPlayingCommand = require('../src/commands/music/nowplaying');
  for (const lang of ['ar', 'en']) {
    currentLang = lang;
    const sent = [];
    const replies = [];
    session.panelMessageId = null;
    session.textChannelId = '700000000000000001';
    session.panelChannelId = '700000000000000001';
    session.client = {
      channels: {
        cache: new Map([
          ['700000000000000001', { isTextBased: () => true, send: async (message) => (sent.push(message), { id: `panel-${lang}` }) }],
        ]),
      },
    };
    const message = {
      author: { id: '111111111111111111', username: 'layan' },
      guild: { id: '900000000000000001' },
      channel: { id: '700000000000000001' },
      reply: async (reply) => replies.push(reply),
    };

    await queueCommand.execute(message, []);
    const queueFile = replies[0]?.files?.[0];
    if (!(queueFile?.attachment?.[0] === 0x89)) throw new Error(`queue command (${lang}) did not send a PNG`);
    const queueRows = (replies[0]?.components?.[0]?.components ?? []).filter((component) => component?.data?.type === 1);
    if (queueRows.length !== 1) throw new Error(`queue pagination lost (${lang}): got ${queueRows.length} action rows`);

    await nowPlayingCommand.execute(message, []);
    const panelSent = sent[0];
    const panelSentFile = panelSent?.files?.[0];
    if (!(panelSentFile?.attachment?.[0] === 0x89)) throw new Error(`nowplaying command (${lang}) did not send a PNG panel`);
    const panelRows = (panelSent?.components?.[0]?.components ?? []).filter((component) => component?.data?.type === 1);
    if (panelRows.length !== 3) throw new Error(`nowplaying controls lost (${lang}): got ${panelRows.length} action rows`);
  }
  console.log('✔ queue and nowplaying commands send PNG interfaces with controls kept (AR + EN)');

  require.cache[guardPath] = originalGuard;
  require.cache[langPath] = originalLang;
  await closeRenderer();

  console.log('✔ Music pipeline test passed.');
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
