'use strict';

const { resolveLang } = require('../../utils/lang');
const { listAchievements } = require('../../systems/achievements');
const { buildNotice } = require('../../ui/notice');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { getEmoji } = require('../../brand');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'achievements',
  aliases: ['ach'],
  category: 'profile',
  description: 'Show achievements of a user',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const target = message.mentions.users.first() ?? message.author;
    const list = listAchievements(target.id);
    const unlocked = list.filter((entry) => entry.unlocked).length;

    const image = await renderInfoCard({
      lang,
      title: t(lang, 'achievements.title', { user: target.username, unlocked, total: list.length }),
      subtitle: target.username,
      badge: `${unlocked}/${list.length}`,
      rows: list.map((entry) => ({
        label: `${entry.unlocked ? '✓' : '▢'} ${t(lang, `achievements.list.${entry.id}`)}`,
        value: '',
      })),
      footer: t(lang, 'brand.footer'),
    });
    if (image) return message.reply(imagePayload(image, 'loayx-achievements.png'));

    const lines = list
      .map(
        (entry) =>
          `${entry.unlocked ? entry.icon : '▢'} ${
            entry.unlocked
              ? `**${t(lang, `achievements.list.${entry.id}`)}**`
              : `~~${t(lang, `achievements.list.${entry.id}`)}~~`
          }`
      )
      .join('\n');

    await message.reply(
      buildNotice({
        title: `${getEmoji('trophy')} ${t(lang, 'achievements.title', {
          user: target.username,
          unlocked,
          total: list.length,
        })}`,
        message: lines,
        media: { type: 'banner', name: 'achievements' },
        color: COLORS.neon,
      })
    );
  },
};
