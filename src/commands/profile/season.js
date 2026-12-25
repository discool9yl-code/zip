'use strict';

const { resolveLang } = require('../../utils/lang');
const { getSeasonView, getClaimedLevels, ensureCurrentSeason } = require('../../database/seasons');
const { buildSeasonCard } = require('../../ui/rpg');
const { renderInfoCard, imagePayloadWithRows } = require('../../ui/image');
const { v2Payload } = require('../../ui/components');
const { t } = require('../../i18n');

module.exports = {
  name: 'season',
  aliases: ['موسم', 'الموسم'],
  category: 'profile',
  description: 'Show the current season and your Season Pass',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const season = ensureCurrentSeason();
    const view = getSeasonView(message.author.id, season.id);
    const claimed = getClaimedLevels(message.author.id, season.id);

    const container = buildSeasonCard({ view, lang, userId: message.author.id, claimed });
    const image = await renderInfoCard({
      lang,
      title: `${view.season.name} · ${t(lang, 'season.title')}`,
      subtitle: message.author.username,
      badge: `LV ${view.level}`,
      rows: [
        { label: t(lang, 'season.level'), value: `${view.level}` },
        { label: t(lang, 'season.xp'), value: String(view.xp) },
        { label: t(lang, 'season.rewardsClaimed'), value: `${claimed.size}` },
      ],
      progress: view.percent,
      footer: t(lang, 'brand.footer'),
    });
    if (image) return message.reply(imagePayloadWithRows(image, 'loayx-season.png', container));

    await message.reply(v2Payload(container));
  },
};
