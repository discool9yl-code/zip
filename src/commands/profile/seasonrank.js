'use strict';

const { resolveLang } = require('../../utils/lang');
const {
  ensureCurrentSeason,
  getSeasonLeaderboard,
  getUserSeasonPosition,
} = require('../../database/seasons');
const { buildSeasonRank } = require('../../ui/rpg');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { v2Payload } = require('../../ui/components');
const { t } = require('../../i18n');

module.exports = {
  name: 'seasonrank',
  aliases: ['ترتيب_الموسم', 'الموسم_ترتيب'],
  category: 'profile',
  description: 'Show the current season leaderboard',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const season = ensureCurrentSeason();
    const rows = getSeasonLeaderboard(season.id, 10);
    const position = getUserSeasonPosition(message.author.id, season.id);

    if (rows.length) {
      const image = await renderInfoCard({
        lang,
        title: t(lang, 'season.rankTitle'),
        subtitle: season.name,
        badge: `#${position}`,
        rows: await Promise.all(
          rows.map(async (row, index) => {
            const user = await message.client.users.fetch(row.user_id).catch(() => null);
            return { label: `#${index + 1}`, value: `${user?.username ?? row.user_id} · ${row.xp} ✦` };
          })
        ),
        footer: `${t(lang, 'season.yourPosition')}: #${position}`,
      });
      if (image) return message.reply(imagePayload(image, 'loayx-seasonrank.png'));
    }

    await message.reply(v2Payload(buildSeasonRank({ rows, lang, position })));
  },
};
