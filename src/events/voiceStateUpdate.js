'use strict';

const { ChannelType, PermissionsBitField } = require('discord.js');
const tempvoiceDb = require('../database/tempvoice');
const { buildPanel, refreshPanel, deleteTempChannel } = require('../systems/tempvoice');
const { v2Payload } = require('../ui/components');
const { resolveLang } = require('../utils/lang');
const { logger } = require('../utils/logger');

const cooldowns = new Map();
const CREATE_COOLDOWN_MS = 5000;

module.exports = {
  name: 'voiceStateUpdate',

  async execute(oldState, newState) {
    try {
      const member = newState.member;
      if (!member || member.user.bot) return;
      const guild = newState.guild;
      const config = tempvoiceDb.getTempVoiceConfig(guild.id);

      // 1) Member joined the creator channel -> spin up their private room.
      if (config.creator_channel_id && newState.channelId === config.creator_channel_id && oldState.channelId !== newState.channelId) {
        // Already owns a room: send them back instead of creating another.
        const owned = tempvoiceDb.listTempChannels(guild.id).find((r) => r.owner_id === member.id && guild.channels.cache.has(r.channel_id));
        if (owned) {
          await member.voice.setChannel(owned.channel_id).catch(() => {});
          return;
        }
        const last = cooldowns.get(member.id) ?? 0;
        if (Date.now() - last < CREATE_COOLDOWN_MS) return;
        cooldowns.set(member.id, Date.now());

        const creator = newState.channel;
        const channel = await guild.channels.create({
          name: (require('../database/custom').get(guild.id, 'setting', 'roomname') || '{user}').replaceAll('{user}', member.displayName).slice(0, 90),
          type: ChannelType.GuildVoice,
          parent: config.category_id || creator.parentId || undefined,
          permissionOverwrites: [
            { id: guild.roles.everyone.id, allow: [PermissionsBitField.Flags.Connect, PermissionsBitField.Flags.Speak] },
            {
              id: member.id,
              allow: [
                PermissionsBitField.Flags.Connect,
                PermissionsBitField.Flags.Speak,
                PermissionsBitField.Flags.Stream,
                PermissionsBitField.Flags.UseVAD,
                PermissionsBitField.Flags.ManageChannels,
              ],
            },
          ],
        }).catch(() => null);
        if (!channel) return;

        tempvoiceDb.registerTempChannel(channel.id, guild.id, member.id);
        await member.voice.setChannel(channel).catch(() => {});
        const lang = resolveLang(member.id, guild.id);
        const record = tempvoiceDb.getTempChannel(channel.id);
        const sent = await channel.send(v2Payload(buildPanel({ channel, record, lang }))).catch(() => null);
        if (sent) tempvoiceDb.setPanelMessage(channel.id, sent.id);
        return;
      }

      // 2) Member left (or moved out of) a temp room.
      const oldChannelId = oldState.channelId;
      if (oldChannelId && oldChannelId !== newState.channelId) {
        const record = tempvoiceDb.getTempChannel(oldChannelId);
        if (record) {
          const channel = guild.channels.cache.get(oldChannelId);
          if (channel) {
            // channel.members reflects post-move state for the live cache.
            if (channel.members.every((m) => m.user.bot)) await deleteTempChannel(channel);
            else await refreshPanel(channel, resolveLang(member.id, guild.id)).catch(() => {});
          } else {
            tempvoiceDb.unregisterTempChannel(oldChannelId);
          }
        }
      }

      // 2b) Waiting room: untrusted joiners wait outside until the owner pulls them.
      if (newState.channelId && newState.channelId !== oldState.channelId) {
        const recordForJoin = tempvoiceDb.getTempChannel(newState.channelId);
        if (recordForJoin?.waiting_enabled && recordForJoin.waiting_channel_id
          && member.id !== recordForJoin.owner_id
          && !tempvoiceDb.isTrusted(newState.channelId, member.id)
          && !member.permissions.has(PermissionsBitField.Flags.ManageChannels)) {
          await member.voice.setChannel(recordForJoin.waiting_channel_id).catch(() => {});
          return;
        }
      }

      // 3) Member joined someone else's temp room -> refresh its panel.
      if (newState.channelId && newState.channelId !== oldState.channelId) {
        const record = tempvoiceDb.getTempChannel(newState.channelId);
        if (record && newState.channelId !== config.creator_channel_id) {
          const channel = newState.channel;
          if (channel) await refreshPanel(channel, resolveLang(member.id, guild.id)).catch(() => {});
        }
      }
    } catch (error) {
      logger.warn(`TempVoice update failed: ${error.message}`);
    }
  },
};
