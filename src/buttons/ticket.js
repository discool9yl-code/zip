'use strict';

const { PermissionsBitField, ButtonStyle, ChannelType, SectionBuilder, ThumbnailBuilder } = require('discord.js');
const { resolveLang } = require('../utils/lang');
const {
  getTicketConfig,
  getOpenTicket,
  closeTicket,
  createTicket,
  listCategories,
  getTicketByChannel,
  claimTicket,
} = require('../database/tickets');
const { buildErrorNotice } = require('../ui/notice');
const { logTicket } = require('../systems/logging');
const { baseContainer, buttonRow, button, separator, textDisplay } = require('../ui/components');
const { COLORS, ICONS } = require('../ui/theme');
const { attachBrandMedia, getEmoji } = require('../brand');
const { t } = require('../i18n');

function getEmojiObjectSafe(name) {
  const { getEmojiObject } = require('../brand');
  return getEmojiObject(name);
}

module.exports = {
  id: 'ticket',

  async execute(interaction, client) {
    const [, action, categoryId] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);

    if (action === 'open') {
      const config = getTicketConfig(interaction.guildId);
      const existing = getOpenTicket(interaction.guildId, interaction.user.id);
      // A record can stay "open" after its channel was deleted by hand: close it and let the user open a new ticket.
      const existingChannel = existing ? interaction.guild.channels.cache.get(existing.channel_id) : null;
      if (existing && !existingChannel) closeTicket(existing.channel_id);
      if (existing && existingChannel) {
        await interaction.reply(
          buildErrorNotice(lang, 'server.ticketAlreadyOpen', {
            ephemeral: true,
            vars: { channel: `<#${existing.channel_id}>` },
          })
        );
        return;
      }

      const category = listCategories(interaction.guildId).find(
        (entry) => entry.id === Number(categoryId)
      );
      const guild = interaction.guild;

      const overwrites = [
        { id: guild.roles.everyone.id, deny: [PermissionsBitField.Flags.ViewChannel] },
        {
          id: interaction.user.id,
          allow: [
            PermissionsBitField.Flags.ViewChannel,
            PermissionsBitField.Flags.SendMessages,
            PermissionsBitField.Flags.ReadMessageHistory,
          ],
        },
        {
          id: client.user.id,
          allow: [
            PermissionsBitField.Flags.ViewChannel,
            PermissionsBitField.Flags.SendMessages,
            PermissionsBitField.Flags.ManageChannels,
            PermissionsBitField.Flags.ReadMessageHistory,
          ],
        },
      ];
      if (config.support_role) {
        overwrites.push({
          id: config.support_role,
          allow: [
            PermissionsBitField.Flags.ViewChannel,
            PermissionsBitField.Flags.SendMessages,
            PermissionsBitField.Flags.ReadMessageHistory,
          ],
        });
      }

      const channel = await guild.channels.create({
        name: `ticket-${interaction.user.username}`.slice(0, 90),
        type: ChannelType.GuildText,
        permissionOverwrites: overwrites,
      });

      const ticket = createTicket(
        interaction.guildId,
        channel.id,
        interaction.user.id,
        category?.id ?? null
      );
      if (!ticket) {
        // Lost a race with another request: remove the channel we just made.
        await channel.delete().catch(() => {});
        const current = getOpenTicket(interaction.guildId, interaction.user.id);
        await interaction.reply(
          buildErrorNotice(lang, 'server.ticketAlreadyOpen', {
            ephemeral: true,
            vars: { channel: current ? `<#${current.channel_id}>` : '-' },
          })
        );
        return;
      }
      void logTicket(interaction.guild, {
        action: 'open',
        actorId: interaction.user.id,
        ownerId: interaction.user.id,
        ticketId: ticket.id,
        channelId: channel.id,
        details: { category: category?.name ?? '-' },
      });

      const avatarUrl = interaction.user.displayAvatarURL?.() ?? guild.iconURL?.() ?? '';
      const ticketInfo = [
        `### ${getEmoji('support') ?? getEmoji('moderator')} ${t(lang, 'server.ticketOpenedTitle')}`,
        `**${t(lang, 'server.ticketOwner')}** · <@${interaction.user.id}>`,
        `**${t(lang, 'server.ticketCategory')}** · ${category?.name ?? '-'}`,
        `**${t(lang, 'server.ticketNumber')}** · #${ticket.id}`,
        '',
        t(lang, 'server.ticketOpenedText'),
      ].join('\n');
      const container = baseContainer(COLORS.neon)
        .addTextDisplayComponents(
          textDisplay(`## ${getEmoji('ticket')} ${t(lang, 'server.ticketPanelTitle')}`)
        )
        .addTextDisplayComponents(textDisplay('-# `01010100` · `11100101` · LOAYX ✦'));
      if (avatarUrl.startsWith('http')) {
        container.addSectionComponents(
          new SectionBuilder()
            .addTextDisplayComponents(textDisplay(ticketInfo))
            .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatarUrl))
        );
      } else {
        container.addSeparatorComponents(separator()).addTextDisplayComponents(textDisplay(ticketInfo));
      }
      container.addActionRowComponents(
          buttonRow([
            button({ id: 'form:open:ticket-rename', label: lang === 'ar' ? 'تغيير الاسم' : 'Rename', style: ButtonStyle.Secondary, emoji: getEmojiObjectSafe('settings') }),
            button({ id: 'form:open:ticket-add', label: lang === 'ar' ? 'إضافة عضو' : 'Add member', style: ButtonStyle.Primary, emoji: getEmojiObjectSafe('friends') }),
            button({ id: 'form:open:ticket-help', label: lang === 'ar' ? 'طلب مساعدة' : 'Request help', style: ButtonStyle.Success, emoji: getEmojiObjectSafe('correct') }),
            button({ id: 'form:open:ticket-admin', label: lang === 'ar' ? 'طلب إداري' : 'Request admin', style: ButtonStyle.Secondary, emoji: getEmojiObjectSafe('moderator') }),
            button({ id: 'ticket:close', label: t(lang, 'server.closeTicket'), style: ButtonStyle.Danger, emoji: getEmojiObjectSafe('ban') }),
          ])
        )
        .addActionRowComponents(
          buttonRow([
            button({ id: 'ticket:claim', label: lang === 'ar' ? 'استلام التذكرة' : 'Claim ticket', style: ButtonStyle.Success, emoji: getEmojiObjectSafe('correct') }),
            button({ id: 'form:open:ticket-remove-member', label: lang === 'ar' ? 'إزالة عضو' : 'Remove member', style: ButtonStyle.Secondary, emoji: getEmojiObjectSafe('offline') }),
          ])
        );

      const files = attachBrandMedia(container, 'banner', 'tickets');
      // Components V2 messages cannot carry a plain `content` field (Discord 50035).
      container.addTextDisplayComponents(textDisplay(`<@${interaction.user.id}>`));
      await channel.send(require('../ui/components').v2Payload(container, { files }));

      if (config.log_channel) {
        const logChannel = guild.channels.cache.get(config.log_channel);
        await logChannel
          ?.send(`🎫 Ticket #${ticket.id} opened by <@${interaction.user.id}> · ${channel}`)
          .catch(() => {});
      }

      await interaction.reply(
        require('../ui/components').v2Payload(
          baseContainer(COLORS.success)
            .addTextDisplayComponents(textDisplay(t(lang, 'server.ticketCreated', { channel: `<#${channel.id}>` })))
        )
      );
      return;
    }

    if (action === 'claim') {
      const { buildNotice } = require('../ui/notice');
      const { voice } = require('../i18n/persona');
      const ticket = getTicketByChannel(interaction.channelId);
      const config = getTicketConfig(interaction.guildId);
      const isStaff = interaction.member?.permissions?.has(PermissionsBitField.Flags.ManageMessages)
        || (config.support_role && interaction.member?.roles?.cache?.has(config.support_role));
      if (!ticket || ticket.status !== 'open') {
        await interaction.reply(buildNotice({ title: '🎫', message: voice(lang, 'expired', 'This ticket is not open.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
        return;
      }
      if (!isStaff) {
        await interaction.reply(buildNotice({ title: '🎫', message: voice(lang, 'notAllowed', 'Only support staff can claim tickets.'), color: COLORS.warning, ephemeral: true })).catch(() => {});
        return;
      }
      const result = claimTicket(ticket.id, interaction.user.id);
      if (!result.ok) {
        await interaction.reply(buildNotice({ title: '🎫', message: `${lang === 'ar' ? 'استلمها' : 'Claimed by'} <@${result.claimedBy}> ${lang === 'ar' ? 'قبل' : 'already'}`, color: COLORS.warning, ephemeral: true })).catch(() => {});
        return;
      }
      void logTicket(interaction.guild, {
        action: 'claim',
        actorId: interaction.user.id,
        ownerId: ticket.user_id,
        ticketId: ticket.id,
        channelId: interaction.channelId,
        details: { claimed: result.claimed ? 'yes' : 'released' },
      });
      await interaction.deferUpdate().catch(() => {});
      await interaction.channel.send(buildNotice({
        title: '🎫',
        message: result.claimed
          ? `${lang === 'ar' ? 'استلم التذكرة' : 'Claimed by'} <@${interaction.user.id}> ✅`
          : `${lang === 'ar' ? 'حرّر التذكرة' : 'Released by'} <@${interaction.user.id}>`,
        color: COLORS.success,
      })).catch(() => {});
      return;
    }

    if (action === 'close') {
      const channel = interaction.channel;
      const humanMessages = await channel.messages.fetch({ limit: 100 });
      const transcript = [...humanMessages.values()]
        .reverse()
        .map((entry) => `[${entry.createdAt.toISOString()}] ${entry.author.tag}: ${entry.content}`)
        .join('\n');

      const { getTicketByChannel, closeTicket } = require('../database/tickets');
      const ticket = getTicketByChannel(channel.id);
      const wasClosed = closeTicket(channel.id);
      if (wasClosed && ticket && interaction.user.id !== ticket.user_id) {
        // Ticket-handling points: the claimer earns the most, the closer otherwise.
        try {
          const { addTicketPoints } = require('../database/tickets');
          const earner = ticket.claimed_by && ticket.claimed_by !== ticket.user_id ? ticket.claimed_by : interaction.user.id;
          addTicketPoints(interaction.guildId, earner, earner === interaction.user.id && ticket.claimed_by && ticket.claimed_by !== interaction.user.id ? 5 : 10);
        } catch {}
      }
      if (wasClosed) {
        void logTicket(interaction.guild, {
          action: 'close',
          actorId: interaction.user.id,
          ownerId: ticket?.user_id ?? interaction.user.id,
          ticketId: ticket?.id,
          channelId: channel.id,
        });
      }

      const config = getTicketConfig(interaction.guildId);
      if (config.log_channel) {
        const logChannel = interaction.guild.channels.cache.get(config.log_channel);
        const { AttachmentBuilder } = require('discord.js');
        const file = new AttachmentBuilder(Buffer.from(transcript || 'empty', 'utf8'), {
          name: `ticket-${channel.id}.txt`,
        });
        await logChannel
          ?.send({
            content: `🎫 Ticket #${ticket?.id ?? '?'} closed by <@${interaction.user.id}> (owner <@${ticket?.user_id ?? '?'}>)`,
            files: [file],
          })
          .catch(() => {});
      }

      await interaction.reply(
        require('../ui/components').v2Payload(
          baseContainer(COLORS.warning).addTextDisplayComponents(textDisplay(t(lang, 'server.ticketClosing')))
        )
      );
      setTimeout(() => channel.delete().catch(() => {}), 5000);
    }
  },
};
