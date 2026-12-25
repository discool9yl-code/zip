'use strict';

const { PermissionsBitField, ButtonStyle } = require('discord.js');
const { t } = require('../../i18n');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { parseDuration } = require('../../utils/time');
const { createGiveaway, setGiveawayMessage, countEntries } = require('../../database/giveaways');
const { buildGiveawayCard } = require('../../ui/server');
const { baseContainer, button, buttonRow, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS } = require('../../ui/theme');
const { getEmoji } = require('../../brand');
const { buildErrorNotice } = require('../../ui/notice');

module.exports = {
  name: 'giveaway',
  aliases: ['سحب', 'قيفاوي'],
  category: 'guild',
  description: 'Create a giveaway: !giveaway <prize> | <1h> | <winners>',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const [prize, duration, winners] = args.join(' ').split('|').map((part) => part?.trim());
    const durationMs = parseDuration(duration);
    const winnerCount = Number(winners || 1);

    if (!prize || !durationMs || !Number.isInteger(winnerCount) || winnerCount < 1) {
      const container = baseContainer(COLORS.neon)
        .addTextDisplayComponents(textDisplay(`## ${getEmoji('gift')} ${t(lang, 'server.giveawayTitle')}`))
        .addTextDisplayComponents(textDisplay(t(lang, 'server.giveawayUsage')))
        .addActionRowComponents(
          buttonRow([
            button({ id: 'form:open:giveaway', label: lang === 'ar' ? 'إنشاء سحب' : 'Create', style: ButtonStyle.Primary, emoji: getEmoji('gift') }),
            button({ id: 'giveawayhub:list', label: lang === 'ar' ? 'السحوبات النشطة' : 'Active', style: ButtonStyle.Secondary, emoji: getEmoji('search') }),
            button({ id: 'giveawayhub:manage', label: lang === 'ar' ? 'إدارة' : 'Manage', style: ButtonStyle.Secondary, emoji: getEmoji('settings') }),
          ])
        );
      return message.reply(v2Payload(container));
    }

    const giveaway = createGiveaway({
      guildId: message.guild.id,
      channelId: message.channel.id,
      hostId: message.author.id,
      prize,
      winners: winnerCount,
      durationMs,
    });

    const sent = await message.channel.send(
      v2Payload(buildGiveawayCard({ giveaway, entries: 0, lang }))
    );
    setGiveawayMessage(giveaway.id, sent.id);

    await message.reply(`#${giveaway.id}`);
    countEntries(giveaway.id);
  },
};
