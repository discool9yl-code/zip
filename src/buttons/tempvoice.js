'use strict';

const { resolveLang } = require('../utils/lang');
const tempvoiceDb = require('../database/tempvoice');
const { buildPanel, canControl, nextLimit, deleteTempChannel } = require('../systems/tempvoice');
const { buildErrorNotice, buildNotice } = require('../ui/notice');
const { v2Payload } = require('../ui/components');
const { COLORS } = require('../ui/theme');
const { voice } = require('../i18n/persona');

module.exports = {
  id: 'tempvoice',

  async execute(interaction) {
    const [, action, channelId] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const channel = interaction.guild?.channels.cache.get(channelId);
    const record = tempvoiceDb.getTempChannel(channelId);

    if (!channel || !record) {
      await interaction.reply(buildErrorNotice(lang, 'errors.generic', { ephemeral: true })).catch(() => {});
      return;
    }
    if (!canControl(record, interaction.member)) {
      await interaction.reply(buildNotice({
        title: '🎧',
        message: voice(lang, 'notAllowed', 'Only the room owner can do that.'),
        color: COLORS.warning,
        ephemeral: true,
      })).catch(() => {});
      return;
    }

    // Acknowledge first: channel edits can take more than Discord's 3 seconds.
    const opensReply = action === 'untrust';
    if (!opensReply) await interaction.deferUpdate().catch(() => {});

    const refresh = async () => {
      await interaction.editReply(v2Payload(buildPanel({ channel, record: tempvoiceDb.getTempChannel(channelId), lang }))).catch(() => {});
    };

    if (action === 'lock') {
      const everyoneId = interaction.guild.roles.everyone.id;
      const current = channel.permissionOverwrites.cache.get(everyoneId);
      const locked = current?.deny?.has('Connect') ?? false;
      await channel.permissionOverwrites.edit(everyoneId, { Connect: locked ? null : false }).catch(() => {});
      await refresh();
      return;
    }

    if (action === 'limit') {
      await channel.setUserLimit(nextLimit(channel.userLimit)).catch(() => {});
      await refresh();
      return;
    }

    if (action === 'hide') {
      const everyoneId = interaction.guild.roles.everyone.id;
      const current = channel.permissionOverwrites.cache.get(everyoneId);
      const hidden = current?.deny?.has('ViewChannel') ?? false;
      await channel.permissionOverwrites.edit(everyoneId, { ViewChannel: hidden ? null : false }).catch(() => {});
      await refresh();
      return;
    }

    if (action === 'waiting') {
      const { ChannelType } = require('discord.js');
      const current = tempvoiceDb.getTempChannel(channelId);
      if (!current.waiting_enabled) {
        let waitingId = current.waiting_channel_id;
        if (!waitingId || !interaction.guild.channels.cache.has(waitingId)) {
          const waiting = await interaction.guild.channels.create({
            name: `⏳ ${lang === 'ar' ? 'انتظار' : 'Waiting'} · ${channel.name}`.slice(0, 90),
            type: ChannelType.GuildVoice,
            parent: channel.parentId || undefined,
          }).catch(() => null);
          waitingId = waiting?.id ?? null;
        }
        tempvoiceDb.setWaiting(channelId, true, waitingId);
      } else {
        tempvoiceDb.setWaiting(channelId, false);
        if (current.waiting_channel_id) {
          await interaction.guild.channels.cache.get(current.waiting_channel_id)?.delete('Waiting room disabled').catch(() => {});
          tempvoiceDb.setWaiting(channelId, false, null);
        }
      }
      await refresh();
      return;
    }

    if (action === 'trust' && interaction.isStringSelectMenu()) {
      tempvoiceDb.trustMember(channelId, interaction.values[0]);
      await refresh();
      return;
    }

    if (action === 'untrust') {
      const trustedNow = tempvoiceDb.listTrusted(channelId);
      if (!trustedNow.length) {
        await interaction.reply(buildNotice({ title: '🎧', message: voice(lang, 'missing', 'No trusted members.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
        return;
      }
      const { ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
      const select = new StringSelectMenuBuilder().setCustomId(`tempvoice:untrustpick:${channelId}`).setPlaceholder(lang === 'ar' ? 'أزل الثقة عن…' : 'Untrust…');
      for (const uid of trustedNow.slice(0, 25)) select.addOptions({ label: (interaction.guild.members.cache.get(uid)?.displayName ?? uid).slice(0, 100), value: uid });
      const { baseContainer, textDisplay, v2Payload } = require('../ui/components');
      await interaction.reply({
        ...v2Payload(
          baseContainer(COLORS.neon)
            .addTextDisplayComponents(textDisplay(lang === 'ar' ? 'اختر من تريد إزالة ثقته:' : 'Pick who to untrust:'))
            .addActionRowComponents(new ActionRowBuilder().addComponents(select)),
          { ephemeral: true }
        ),
      }).catch(() => {});
      return;
    }

    if (action === 'untrustpick' && interaction.isStringSelectMenu()) {
      tempvoiceDb.untrustMember(channelId, interaction.values[0]);
      return;
    }

    if (action === 'delete') {
      await deleteTempChannel(channel);
      return;
    }

    if (action === 'kick' && interaction.isStringSelectMenu()) {
      const targetId = interaction.values[0];
      const target = channel.members.get(targetId);
      await target?.voice.disconnect('Removed by room owner').catch(() => {});
      await refresh();
      return;
    }

    if (action === 'transfer' && interaction.isStringSelectMenu()) {
      const targetId = interaction.values[0];
      tempvoiceDb.setTempOwner(channelId, targetId);
      await channel.permissionOverwrites.edit(targetId, { Connect: true, Speak: true, Stream: true, UseVAD: true, ManageChannels: true }).catch(() => {});
      await refresh();
    }
  },
};
