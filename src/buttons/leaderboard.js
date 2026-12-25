'use strict';

const { resolveLang } = require('../utils/lang');
const { getXpLeaderboard } = require('../database/profile');
const { getWealthLeaderboard, getGameNetLeaderboard, getStolenLeaderboard } = require('../database/gameStats');
const { renderInfoBanner, imagePayloadWithRows } = require('../ui/image');
const { baseContainer, button, buttonRow } = require('../ui/components');
const { buildErrorNotice } = require('../ui/notice');
const { getEmoji } = require('../brand');
const { t } = require('../i18n');

const MEDALS = ['🥇', '🥈', '🥉'];

function data(category) {
  if (category === 'wealth') {
    return {
      rows: getWealthLeaderboard(10).map((r, i) => ({ label: `${MEDALS[i] ?? `#${i + 1}`} ${r.username ?? r.id}`, value: `${Number(r.wealth).toLocaleString('en-US')} coins` })),
      section: 'bank',
    };
  }
  if (category === 'games') {
    return {
      rows: getGameNetLeaderboard(10).map((r, i) => ({ label: `${MEDALS[i] ?? `#${i + 1}`} ${r.username ?? r.user_id}`, value: `${r.net >= 0 ? '+' : ''}${Number(r.net).toLocaleString('en-US')} coins` })),
      section: 'games',
    };
  }
  if (category === 'stolen') {
    return {
      rows: getStolenLeaderboard(10).map((r, i) => ({ label: `${MEDALS[i] ?? `#${i + 1}`} ${r.username ?? r.user_id}`, value: `${Number(r.stolen).toLocaleString('en-US')} coins · ${r.heists}` })),
      section: 'economy',
    };
  }
  return {
    rows: getXpLeaderboard(10).map((r, i) => ({ label: `${MEDALS[i] ?? `#${i + 1}`} ${r.username ?? r.id}`, value: `Lv ${r.level} · ${r.xp} XP` })),
    section: 'leaderboard',
  };
}

module.exports = {
  id: 'lb',

  async execute(interaction) {
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const [, category, ownerId] = interaction.customId.split(':');
    if (interaction.user.id !== ownerId) {
      return interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
    }

    const { rows, section } = data(category);
    const name = {
      xp: t(lang, 'profile.leaderboardTitle'),
      wealth: lang === 'ar' ? 'الأغنى' : 'Wealth',
      games: lang === 'ar' ? 'أرباح الألعاب' : 'Game profit',
      stolen: lang === 'ar' ? 'السرقات' : 'Heists',
    }[category] ?? category;

    const banner = await renderInfoBanner({
      lang,
      section,
      name,
      subtitle: 'Top 10 · LOAYX',
      rows: rows.length ? rows : [{ label: 'LOAYX', value: t(lang, 'profile.leaderboardEmpty') }],
      footer: t(lang, 'brand.footer'),
    });

    const controls = baseContainer().addActionRowComponents(
      buttonRow([
        button({ id: `lb:xp:${ownerId}`, label: 'XP', style: category === 'xp' ? 1 : 2, emoji: getEmoji('level') }),
        button({ id: `lb:wealth:${ownerId}`, label: lang === 'ar' ? 'الأغنى' : 'Wealth', style: category === 'wealth' ? 1 : 2, emoji: getEmoji('crown') }),
        button({ id: `lb:games:${ownerId}`, label: lang === 'ar' ? 'الألعاب' : 'Games', style: category === 'games' ? 1 : 2, emoji: getEmoji('games') }),
        button({ id: `lb:stolen:${ownerId}`, label: lang === 'ar' ? 'السرقات' : 'Heists', style: category === 'stolen' ? 1 : 2, emoji: getEmoji('warning') }),
      ])
    );

    await interaction.deferUpdate();
    if (banner) {
      const payload = imagePayloadWithRows(banner, 'loayx-leaderboard.png', controls);
      await interaction.editReply({ components: payload.components, files: payload.files });
      return;
    }
    await interaction.editReply({ components: [controls] });
  },
};
