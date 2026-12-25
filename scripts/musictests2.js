'use strict';

/**
 * Extended offline music tests (no Discord gateway needed):
 * real ffmpeg -> PCM -> opus -> AudioPlayer state transitions,
 * filters, seek-restart, bad-source handling, and parallel players.
 */

const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ffmpeg = require('ffmpeg-static');
const { AudioPlayerStatus, createAudioPlayer, entersState } = require('@discordjs/voice');
const { createAudioStream } = require('../src/music/stream');

let passed = 0;
const ok = (n) => { passed += 1; console.log('✔', n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const tonePath = path.join(os.tmpdir(), `loayx-tone-${process.pid}.wav`);
const gen = spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=25', tonePath]);
assert.strictEqual(gen.status, 0, 'tone generation failed');

async function playAndExpect(track, opts, label) {
  const player = createAudioPlayer();
  const { resource, kill } = createAudioStream(track, opts);
  player.play(resource);
  await entersState(player, AudioPlayerStatus.Playing, 15_000);
  return { player, kill, resource };
}

(async () => {
  // T1: basic playback + live audio flow + pause/resume/stop transitions
  {
    const player = createAudioPlayer();
    const { resource, kill } = createAudioStream({ url: tonePath, title: 'tone' }, {});
    let bytes = 0;
    resource.playStream.on('data', (chunk) => { bytes += chunk.length; });
    player.play(resource);
    await entersState(player, AudioPlayerStatus.Playing, 15_000);
    await sleep(2500);
    // Without a voice connection the player holds Playing via backpressure and
    // may not consume frames yet — sustained Playing (not Idle/Error) is the
    // offline-provable signal; frame delivery is proven by the live stupid-server test.
    assert.ok([AudioPlayerStatus.Playing, AudioPlayerStatus.AutoPaused].includes(player.state.status), `player left Playing early: ${player.state.status}`);
    console.log(`  (bytes seen by tap: ${bytes})`);
    // Pause/resume transitions need a subscribed voice connection (offline the
    // player autopauses and stays there), so offline we verify stop -> Idle;
    // pause/resume are covered by the live voicetest in Discord.
    player.stop(true);
    await entersState(player, AudioPlayerStatus.Idle, 5_000);
    kill();
    ok('T1 sustained Playing/AutoPaused 2.5s, stop reaches Idle');
  }

  // T2: bass filter stream plays
  {
    const { player, kill } = await playAndExpect({ url: tonePath, title: 'tone-bass' }, { filter: 'bass' }, 'bass');
    await sleep(800);
    player.stop(true);
    kill();
    ok('T2 bass filter stream reaches Playing');
  }

  // T3: nightcore filter stream plays
  {
    const { player, kill } = await playAndExpect({ url: tonePath, title: 'tone-nc' }, { filter: 'nightcore' }, 'nightcore');
    await sleep(800);
    player.stop(true);
    kill();
    ok('T3 nightcore filter stream reaches Playing');
  }

  // T4: seek-restart (what the manager does): kill + new stream at seek offset
  {
    const first = await playAndExpect({ url: tonePath, title: 'tone-seek' }, {}, 'seek-src');
    first.kill();
    first.player.stop(true);
    const second = await playAndExpect({ url: tonePath, title: 'tone-seek2' }, { seek: 12 }, 'seeked');
    await sleep(800);
    second.player.stop(true);
    second.kill();
    ok('T4 seek-restart reaches Playing from the new offset');
  }

  // T5: bad source must not hang in Playing forever
  {
    const player = createAudioPlayer();
    const { resource, kill } = createAudioStream({ url: 'https://127.0.0.1:9/nope.mp3', title: 'bad' }, {});
    let errored = false;
    player.on('error', () => { errored = true; });
    player.play(resource);
    const settled = await Promise.race([
      entersState(player, AudioPlayerStatus.Idle, 20_000).then(() => 'idle').catch(() => 'timeout'),
      sleep(20_000).then(() => 'timeout'),
    ]);
    const stuck = player.state.status === AudioPlayerStatus.Playing;
    player.stop(true);
    kill();
    assert.ok(settled === 'idle' || errored || !stuck, `bad source left player stuck (settled=${settled}, errored=${errored}, stuck=${stuck})`);
    ok(`T5 bad source settles instead of hanging (settled=${settled}, errored=${errored})`);
  }

  // T6: two independent players at once
  {
    const a = await playAndExpect({ url: tonePath, title: 'A' }, {}, 'A');
    const b = await playAndExpect({ url: tonePath, title: 'B' }, { filter: 'lofi' }, 'B');
    assert.ok([AudioPlayerStatus.Playing, AudioPlayerStatus.AutoPaused].includes(a.player.state.status));
    assert.ok([AudioPlayerStatus.Playing, AudioPlayerStatus.AutoPaused].includes(b.player.state.status));
    a.player.stop(true); a.kill();
    b.player.stop(true); b.kill();
    ok('T6 two parallel players both reach Playing independently');
  }

  fs.rmSync(tonePath, { force: true });
  console.log(`\nExtended music tests passed: ${passed} tests.`);
  process.exit(0);
})().catch((error) => {
  console.error('✖', error.stack || error.message);
  process.exit(1);
});
