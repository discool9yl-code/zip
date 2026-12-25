'use strict';

/**
 * Dedicated music channels: keeps LOAYX in the configured voice channel and
 * keeps a live panel in the configured text channel. Uses the existing music
 * manager and the central image panel - no separate player.
 */

const { getGuildSettings } = require('../database/guilds');
const { getMusicConfig } = require('../database/musicConfig');
const { resolveLang } = require('../utils/lang');
const { logger } = require('../utils/logger');

function dedicatedChannels(guild) {
  const settings = getGuildSettings(guild.id);
  const voice = settings.music_voice_channel_id
    ? guild.channels.cache.get(settings.music_voice_channel_id)
    : null;
  const text = settings.music_channel_id
    ? guild.channels.cache.get(settings.music_channel_id)
    : null;
  return { voice, text };
}

/**
 * Joins the dedicated voice channel (if configured) and posts/refreshes the
 * control panel. Returns the session or null.
 */
async function joinDedicated(guild, lang = null) {
  if (!guild) return null;
  const { voice, text } = dedicatedChannels(guild);
  if (!voice || !voice.isVoiceBased?.()) return null;

  const { getSession, createSession, destroySession, ensurePanel } = require('./manager');
  const language = lang ?? resolveLang('0', guild.id);

  let session = getSession(guild.id);
  if (session && session.connection?.joinConfig?.channelId !== voice.id) {
    destroySession(guild.id);
    session = null;
  }

  try {
    if (!session) {
      session = createSession({
        client: guild.client,
        guild,
        voiceChannel: voice,
        textChannel: text,
        volume: getMusicConfig(guild.id).default_volume ?? 80,
      });
      session.dedicated = true;
    }
    if (text) {
      session.panelChannelId = text.id;
      session.textChannelId = text.id;
      await ensurePanel(session, language);
    }
    return session;
  } catch (error) {
    logger.warn(`Dedicated music join failed: ${error.message}`);
    return null;
  }
}

/** Called on startup: joins every guild's dedicated channel. */
async function joinAllDedicated(client) {
  for (const guild of client.guilds.cache.values()) {
    await joinDedicated(guild).catch(() => null);
  }
}

module.exports = { joinDedicated, joinAllDedicated, dedicatedChannels };
