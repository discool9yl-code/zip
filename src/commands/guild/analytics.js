'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { getTotals, getTopMembers, getDailyStats } = require('../../database/analytics');
const { baseContainer, separator, textDisplay, v2Payload } = require('../../ui/components');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

function sparkline(rows) {
  if (!rows.length) return '-';
  const max = Math.max(...rows.map((row) => row.messages), 1);
  const blocks = ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'];
  return rows
    .map((row) => blocks[Math.min(blocks.length - 1, Math.floor((row.messages / max) * (blocks.length - 1)))])
    .join('');
}

module.exports = {
  name: 'analytics',
  aliases: ['stats_server', 'احصائيات'],
  category: 'guild',
  description: 'Server activity analytics',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return;
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;

    const guild = message.guild;
    const totals = getTotals(guild.id);
    const top = getTopMembers(guild.id, 5);
    const daily = getDailyStats(guild.id, 7);

    const topRows = await Promise.all(
      top.map(async (row, index) => {
        const user = await message.client.users.fetch(row.user_id).catch(() => null);
        return { label: `#${index + 1}`, value: `${user?.username ?? row.user_id} · ${row.messages}` };
      })
    );
    const image = await renderInfoCard({
      lang,
      title: t(lang, 'server.analyticsTitle'),
      subtitle: guild.name,
      badge: t(lang, 'server.last7Days'),
      text: `**${t(lang, 'server.members')}** · ${guild.memberCount}　**${t(lang, 'server.totalMessages')}** · ${totals.messages}　**${t(lang, 'server.weekMessages')}** · ${totals.weekMessages}\n**${t(lang, 'server.joins')}** · ${totals.joins}　**${t(lang, 'server.leaves')}** · ${totals.leaves}\n\n${sparkline(daily)}`,
      rows: topRows,
      footer: t(lang, 'server.topMembers'),
    });
    if (image) return message.reply(imagePayload(image, 'loayx-analytics.png'));

    const container = baseContainer(COLORS.neon)
      .addTextDisplayComponents(textDisplay(`## ${ICONS.diamond} ${t(lang, 'server.analyticsTitle')}\n${guild.name}`))
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(
        textDisplay(
          [
            `**${t(lang, 'server.members')}** · ${guild.memberCount}`,
            `**${t(lang, 'server.totalMessages')}** · ${totals.messages}`,
            `**${t(lang, 'server.weekMessages')}** · ${totals.weekMessages}`,
            `**${t(lang, 'server.joins')}** · ${totals.joins} · **${t(lang, 'server.leaves')}** · ${totals.leaves}`,
          ].join('\n')
        )
      )
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(
        textDisplay(`### ${t(lang, 'server.last7Days')}\n${sparkline(daily)}`)
      )
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(
        textDisplay(
          `### ${t(lang, 'server.topMembers')}\n${
            top.length
              ? top.map((row, index) => `${index + 1}. <@${row.user_id}> · ${row.messages}`).join('\n')
              : t(lang, 'games.noStats')
          }`
        )
      );

    await message.reply(v2Payload(container));
  },
};
