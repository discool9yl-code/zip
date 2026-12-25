'use strict';

const { ButtonStyle } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { getUserStats } = require('../../database/games');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../../ui/components');
const { renderInfoCard, imagePayloadWithRows } = require('../../ui/image');
const { getEmoji, attachBrandMedia } = require('../../brand');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'games',
  aliases: ['العاب', 'ألعاب'],
  category: 'games',
  description: 'Your game statistics and leaderboards',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const hubAction = (args[0] || '').toLowerCase();
    if (hubAction === 'channel' || hubAction === 'روم') {
      const { PermissionsBitField } = require('discord.js');
      const { requirePermission } = require('../../utils/permissions');
      const { getGuildSettings, updateGuildSettings } = require('../../database/guilds');
      if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;
      const channel = message.mentions.channels.first();
      if (hubAction === 'channel' && !channel && (args[1] || '').toLowerCase() !== 'off') {
        const current = getGuildSettings(message.guild.id).games_channel_id;
        return message.reply(buildNotice({
          title: `${ICONS.game} ${t(lang, 'games.statsTitle')}`,
          message: `${lang === 'ar' ? 'روم الألعاب الحالي' : 'Games channel'}: ${current ? `<#${current}>` : '—'}\n\`!games channel #chan\` · \`!games channel off\``,
          color: COLORS.neon,
        }));
      }
      updateGuildSettings(message.guild.id, { games_channel_id: channel ? channel.id : null });
      return message.reply(buildNotice({
        title: `${ICONS.game} ${t(lang, 'games.statsTitle')}`,
        message: channel ? `<#${channel.id}> 🎮` : `✅`,
        color: COLORS.success,
      }));
    }
    const stats = getUserStats(message.author.id);

    const perGame = stats.games.length
      ? stats.games
          .map((entry) => `• **${entry.game}** · ${entry.points} pts · ${entry.wins} wins`)
          .join('\n')
      : t(lang, 'games.noStats');

    const container = baseContainer(COLORS.neon)
      .addTextDisplayComponents(textDisplay(`## ${getEmoji('games')} ${t(lang, 'games.statsTitle')}`))
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(
        textDisplay(
          [
            `**${t(lang, 'games.totalPoints')}** · ${stats.points}`,
            `**${t(lang, 'games.totalWins')}** · ${stats.wins}`,
            '',
            perGame,
          ].join('\n')
        )
      )
      .addActionRowComponents(
        buttonRow([
          button({ id: `games:mine:${message.author.id}`, label: t(lang, 'games.mine'), style: ButtonStyle.Primary }),
          button({ id: `games:weekly:${message.author.id}`, label: t(lang, 'games.weekly'), style: ButtonStyle.Secondary }),
          button({ id: `games:global:${message.author.id}`, label: t(lang, 'games.global'), style: ButtonStyle.Secondary }),
        ])
      );

    const files = attachBrandMedia(container, 'banner', 'games');
    const image = await renderInfoCard({
      lang,
      title: t(lang, 'games.statsTitle'),
      subtitle: message.author.username,
      badge: `${stats.points} pts`,
      rows: [
        { label: t(lang, 'games.totalPoints'), value: String(stats.points) },
        { label: t(lang, 'games.totalWins'), value: String(stats.wins) },
        ...stats.games.map((entry) => ({ label: entry.game, value: `${entry.points} pts · ${entry.wins} wins` })),
      ],
      footer: t(lang, 'brand.footer'),
    });
    if (image) return message.reply(imagePayloadWithRows(image, 'loayx-games.png', container));

    await message.reply(v2Payload(container, { files }));
  },
};
