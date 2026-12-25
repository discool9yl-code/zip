'use strict';

const { ButtonStyle } = require('discord.js');
const { resolveLang } = require('../utils/lang');
const { getUserStats, getTopWeekly, getTopAll } = require('../database/games');
const { buildErrorNotice } = require('../ui/notice');
const { baseContainer, button, buttonRow, separator, textDisplay } = require('../ui/components');
const { COLORS, ICONS } = require('../ui/theme');
const { t } = require('../i18n');

function leaderboardLines(rows, lang, key) {
  if (!rows.length) return t(lang, 'games.noStats');
  return rows
    .map((row, index) => `${index + 1}. <@${row.user_id}> · ${row.points} ${t(lang, 'games.points')}`)
    .join('\n');
}

module.exports = {
  id: 'games',

  async execute(interaction) {
    const [, view, userId] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);

    if (interaction.user.id !== userId) {
      await interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
      return;
    }

    let title = t(lang, 'games.mine');
    let body = '';

    if (view === 'weekly') {
      title = t(lang, 'games.weekly');
      body = leaderboardLines(getTopWeekly(10), lang);
    } else if (view === 'global') {
      title = t(lang, 'games.global');
      body = leaderboardLines(getTopAll(10), lang);
    } else {
      const stats = getUserStats(userId);
      body = stats.games.length
        ? stats.games
            .map((entry) => `• **${entry.game}** · ${entry.points} pts · ${entry.wins} wins`)
            .join('\n')
        : t(lang, 'games.noStats');
      body = `**${t(lang, 'games.totalPoints')}** · ${stats.points}\n**${t(lang, 'games.totalWins')}** · ${stats.wins}\n\n${body}`;
    }

    const container = baseContainer(COLORS.neon)
      .addTextDisplayComponents(textDisplay(`## ${ICONS.game} ${t(lang, 'games.statsTitle')} · ${title}`))
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(textDisplay(body))
      .addActionRowComponents(
        buttonRow([
          button({ id: `games:mine:${userId}`, label: t(lang, 'games.mine'), style: view === 'mine' ? ButtonStyle.Primary : ButtonStyle.Secondary }),
          button({ id: `games:weekly:${userId}`, label: t(lang, 'games.weekly'), style: view === 'weekly' ? ButtonStyle.Primary : ButtonStyle.Secondary }),
          button({ id: `games:global:${userId}`, label: t(lang, 'games.global'), style: view === 'global' ? ButtonStyle.Primary : ButtonStyle.Secondary }),
        ])
      );

    await interaction.update({ components: [container] });
  },
};
