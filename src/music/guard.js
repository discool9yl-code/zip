'use strict';

const { PermissionsBitField } = require('discord.js');
const { getSession } = require('./manager');
const { getMusicConfig } = require('../database/musicConfig');
const { buildErrorNotice } = require('../ui/notice');

/**
 * Shared checks for music commands. Returns
 * { memberChannel, voiceChannel, session } or null after replying an error.
 */
async function requireVoice(message, lang, { needSession = true } = {}) {
  if (!message.guild) {
    await message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    return null;
  }

  const memberChannel = message.member?.voice?.channel;
  if (!memberChannel) {
    await message.reply(buildErrorNotice(lang, 'music.noVoice'));
    return null;
  }

  const permissions = memberChannel.permissionsFor(message.guild.members.me);
  if (!permissions?.has(PermissionsBitField.Flags.Connect)) {
    await message.reply(buildErrorNotice(lang, 'music.noPermission'));
    return null;
  }
  if (!permissions.has(PermissionsBitField.Flags.Speak)) {
    await message.reply(buildErrorNotice(lang, 'music.noSpeak'));
    return null;
  }

  const config = getMusicConfig(message.guild.id);
  if (config.music_channel && message.channel.id !== config.music_channel) {
    await message.reply(
      buildErrorNotice(lang, 'music.wrongChannel', { vars: { channel: `<#${config.music_channel}>` } })
    );
    return null;
  }

  if (config.dj_role && !message.member.roles.cache.has(config.dj_role)) {
    await message.reply(buildErrorNotice(lang, 'music.djOnly', { vars: { role: `<@&${config.dj_role}>` } }));
    return null;
  }

  const session = getSession(message.guild.id);
  if (needSession && !session) {
    await message.reply(buildErrorNotice(lang, 'music.noSession'));
    return null;
  }

  if (session && session.connection.joinConfig.channelId !== memberChannel.id) {
    await message.reply(buildErrorNotice(lang, 'music.sameChannel'));
    return null;
  }

  return { memberChannel, session, config };
}

/** True when the interacting user is in the session's voice channel. */
function isController(session, member) {
  if (!session || !member?.voice?.channelId) return false;
  return member.voice.channelId === session.connection.joinConfig.channelId;
}

module.exports = { requireVoice, isController };
