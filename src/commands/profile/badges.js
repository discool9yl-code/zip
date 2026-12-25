'use strict';

const { resolveLang } = require('../../utils/lang');
const { listAchievements } = require('../../systems/achievements');
const { getUser } = require('../../database/users');
const { buildBadges } = require('../../ui/rpg');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { v2Payload } = require('../../ui/components');
const { t } = require('../../i18n');

module.exports = {
  name: 'badges',
  aliases: ['شارات', 'أوسمة', 'اوسمة'],
  category: 'profile',
  description: 'Show your badges and equipped title',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const achievements = listAchievements(message.author.id);
    const userRecord = getUser(message.author.id) ?? {};

    const unlocked = achievements.filter((entry) => entry.unlocked).length;
    const image = await renderInfoCard({
      lang,
      title: t(lang, 'badges.title'),
      subtitle: message.author.username,
      badge: `${unlocked}/${achievements.length}`,
      rows: [
        { label: t(lang, 'badges.equippedTitle'), value: userRecord.title ?? '-' },
        { label: t(lang, 'badges.unlocked'), value: `${unlocked}/${achievements.length}` },
        ...achievements.map((entry) => ({
          label: `${entry.unlocked ? entry.icon : '▢'} ${t(lang, `achievements.list.${entry.id}`)}`,
          value: '',
        })),
      ],
      footer: t(lang, 'brand.footer'),
    });
    if (image) return message.reply(imagePayload(image, 'loayx-badges.png'));

    await message.reply(v2Payload(buildBadges({ achievements, userRecord, lang })));
  },
};
