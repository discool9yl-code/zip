'use strict';

const { spawn } = require('node:child_process');
const ffmpegPath = require('ffmpeg-static');
const {
  AudioPlayerStatus,
  VoiceConnectionStatus,
  createAudioPlayer,
  createAudioResource,
  entersState,
  joinVoiceChannel,
  StreamType,
} = require('@discordjs/voice');
const {
  createQueueState,
  advance,
  previous,
  cycleLoop,
  shuffleQueue,
} = require('./queue');
const { createAudioStream } = require('./stream');
const { resolveFilter, nextFilter } = require('./filters');
const { logger } = require('../utils/logger');

const sessions = new Map();
const activeStreams = new Map();

function getSession(guildId) {
  return sessions.get(guildId) ?? null;
}

function trackIdentity(track) {
  return track?.url ?? track?.ytdlpUrl ?? track?.title ?? '';
}

/** Posts a fresh now-playing UI message so everyone in the text channel sees what's on. */
async function announceTrack(session) {
  const channelId = session.panelChannelId ?? session.textChannelId;
  const channel = session.client?.channels?.cache?.get(channelId);
  if (!channel?.isTextBased?.() || !session.state.current) return;
  try {
    const { buildPanelPayload } = require('./panel');
    const { resolveLang } = require('../utils/lang');
    const lang = resolveLang(session.ownerId ?? trackRequester(session), session.guildId);
    const payload = await buildPanelPayload({ session, lang, position: getPosition(session) });
    const sent = await channel.send(payload).catch(() => null);
    if (sent) {
      const old = session.panelMessageId;
      session.panelMessageId = sent.id;
      if (old) await channel.messages.delete(old).catch(() => {});
    }
  } catch {}
}

function trackRequester(session) {
  return session.state.current?.requesterId ?? session.ownerId ?? '0';
}

function playTrack(session, track, seek = 0, { announce = true } = {}) {
  if (!track) return false;

  activeStreams.get(session.guildId)?.kill();

  const stream = createAudioStream(track, { seek, filter: session.state.filter ?? 'off' });
  activeStreams.set(session.guildId, stream);
  stream.resource.volume?.setVolume(session.state.volume / 100);

  session.seekOffset = seek;
  session.startedAt = Date.now();
  session.player.play(stream.resource);

  // A fresh UI bar per new song (not on seek/filter restarts of the same song).
  const identity = trackIdentity(track);
  if (announce && identity && session.lastAnnouncedKey !== identity) {
    session.lastAnnouncedKey = identity;
    // The first panel is sent by ensurePanel(); announcing too would post it twice.
    if (session.panelMessageId) void announceTrack(session);
  }
  return true;
}

/** Current playback position in seconds (approximate for live streams). */
function getPosition(session) {
  const state = session.player.state;
  const played = Number(state?.playbackDuration ?? 0) / 1000;
  return Math.floor(session.seekOffset + (Number.isFinite(played) ? played : 0));
}

  async function updatePanel(session) {
  if (!session.panelChannelId || !session.panelMessageId) return;
  if (!session.client) return;

  const { buildPanelPayload } = require('./panel');
  const channel = session.client.channels.cache.get(session.panelChannelId);
  if (!channel?.isTextBased()) return;

  const message = await channel.messages.fetch(session.panelMessageId).catch(() => null);
  if (!message) return;

  const { resolveLang } = require('../utils/lang');
  const lang = resolveLang(session.ownerId ?? '0', session.guildId);
  const payload = await buildPanelPayload({ session, lang, position: getPosition(session) });
  await message.edit({ components: payload.components, files: payload.files }).catch(() => {});
}

/** Sends the control panel once, then keeps editing the same message. */
async function ensurePanel(session, lang) {
  if (!session.panelChannelId) session.panelChannelId = session.textChannelId;
  if (!session.panelChannelId) return;

  if (session.panelMessageId) {
    await updatePanel(session);
    return;
  }

  const channel = session.client.channels.cache.get(session.panelChannelId);
  if (!channel?.isTextBased()) return;

  const { buildPanelPayload } = require('./panel');
  const sent = await channel
    .send(await buildPanelPayload({ session, lang, position: getPosition(session) }))
    .catch(() => null);
  if (sent) session.panelMessageId = sent.id;
}

function onIdle(session) {
  if (!sessions.has(session.guildId)) return;

  const result = advance(session.state);
  if (!result.track) {
    updatePanel(session);
    return;
  }

  const announced = session.lastAnnouncedKey !== trackIdentity(result.track);
  playTrack(session, result.track);
  if (!announced) updatePanel(session);
}

function createSession({ client, guild, voiceChannel, textChannel, volume = 80 }) {
  const existing = sessions.get(guild.id);
  if (existing) return existing;

  const connection = joinVoiceChannel({
    channelId: voiceChannel.id,
    guildId: guild.id,
    adapterCreator: guild.voiceAdapterCreator,
    selfDeaf: true,
  });

  const player = createAudioPlayer();
  const session = {
    guildId: guild.id,
    client,
    connection,
    player,
    state: createQueueState({ volume }),
    textChannelId: textChannel?.id ?? null,
    panelChannelId: null,
    panelMessageId: null,
    seekOffset: 0,
    startedAt: null,
    ownerId: null,
  };

  sessions.set(guild.id, session);

  player.on(AudioPlayerStatus.Idle, () => onIdle(session));
  player.on('error', (error) => {
    logger.warn(`Music player error: ${error.message}`);
    // Tell the members why the song stopped instead of silently removing the panel.
    const channel = session.client?.channels?.cache?.get(session.panelChannelId ?? session.textChannelId);
    const { buildNotice } = require('../ui/notice');
    const { COLORS } = require('../ui/theme');
    channel
      ?.send(
        buildNotice({
          title: '🎧 تعذّر تشغيل الأغنية',
          message: `\`${String(error.message).slice(0, 300)}\`
جرّب أغنية ثانية أو أعد المحاولة بعد شوي.`,
          color: COLORS.warning,
        })
      )
      .catch(() => {});
    onIdle(session);
  });

  connection.on(VoiceConnectionStatus.Disconnected, async () => {
    try {
      await Promise.race([
        entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
        entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
      ]);
    } catch {
      // Reconnect failed: tear the session down exactly once. destroySession
      // removes it from the map first, so the Destroyed event below is a no-op.
      destroySession(guild.id, { keepPanel: true });
    }
  });

  connection.on(VoiceConnectionStatus.Destroyed, () => {
    try {
      destroySession(guild.id, { keepPanel: true });
    } catch (error) {
      logger.warn(`Voice cleanup failed: ${error.message}`);
    }
  });

  connection.subscribe(player);
  return session;
}

function skip(session) {
  if (!session.state.current) return false;
  session.player.stop();
  return true;
}

function stop(session) {
  session.state.queue = [];
  session.state.current = null;
  session.player.stop();
}

function togglePause(session) {
  const paused = session.player.state.status === AudioPlayerStatus.Paused;
  if (paused) {
    session.player.unpause();
    return 'resumed';
  }
  if (session.player.state.status === AudioPlayerStatus.Playing) {
    session.player.pause();
    return 'paused';
  }
  return 'idle';
}

function setVolume(session, volume) {
  session.state.volume = Math.min(100, Math.max(1, volume));
  const resource = session.player.state?.resource;
  resource?.volume?.setVolume(session.state.volume / 100);
  return session.state.volume;
}

function seek(session, seconds) {
  if (!session.state.current) return false;
  if (!Number.isFinite(seconds) || seconds < 0) return false;

  playTrack(session, session.state.current, seconds, { announce: false });
  return true;
}

function goPrevious(session) {
  const result = previous(session.state);
  if (!result.ok) return false;
  playTrack(session, result.track);
  updatePanel(session);
  return true;
}

/**
 * Changes the audio filter and restarts the current track from the current
 * position so the effect is heard immediately. Returns the new key, or null
 * when the name is unknown / nothing is playing yet (filter still applies
 * to the next track in that case, so the key is stored regardless).
 */
function setFilter(session, name) {
  const key = resolveFilter(name);
  if (!key) return null;
  session.state.filter = key;

  if (session.state.current) {
    const position = getPosition(session);
    playTrack(session, session.state.current, position, { announce: false });
  }
  return key;
}

function cycleFilter(session) {
  const next = nextFilter(session.state.filter ?? 'off');
  return setFilter(session, next);
}

function destroySession(guildId, { keepPanel = false } = {}) {
  const session = sessions.get(guildId);
  if (!session) return false;

  sessions.delete(guildId);
  activeStreams.get(guildId)?.kill();
  activeStreams.delete(guildId);

  session.player.stop(true);
  // The connection may already be destroyed (Discord dropped it, host freeze).
  try {
    if (session.connection?.state?.status !== VoiceConnectionStatus.Destroyed) {
      session.connection.destroy();
    }
  } catch (error) {
    logger.warn(`Voice destroy skipped: ${error.message}`);
  }

  if (!keepPanel && session.panelChannelId && session.panelMessageId && session.client) {
    const { buildEndedPanel } = require('./panel');
    const { resolveLang } = require('../utils/lang');
    const lang = resolveLang(session.ownerId ?? '0', guildId);
    const channel = session.client.channels.cache.get(session.panelChannelId);
    channel?.messages
      ?.fetch(session.panelMessageId)
      .then((message) => message.edit({ components: [buildEndedPanel({ lang })] }))
      .catch(() => {});
  }

  return true;
}

module.exports = {
  getSession,
  createSession,
  playTrack,
  getPosition,
  updatePanel,
  ensurePanel,
  skip,
  stop,
  togglePause,
  setVolume,
  seek,
  setFilter,
  cycleFilter,
  goPrevious,
  destroySession,
  advance: (session) => advance(session.state),
  cycleLoop: (session) => cycleLoop(session.state),
  shuffle: (session) => shuffleQueue(session.state),
};
