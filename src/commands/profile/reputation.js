'use strict';

const { resolveLang } = require('../../utils/lang');
const { getReputation, countRepGiven } = require('../../database/reputation');
const { buildNotice } = require('../../ui/notice');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { COLORS, ICONS } = require('../../ui/theme');
const { getEmoji } = require('../../brand');
const { t } = require('../../i18n');

module.exports = {
  name: 'reputation',
  aliases: ['repinfo'],
  category: 'profile',
  description: 'Show reputation of a user',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const target = message.mentions.users.first() ?? message.author;
    const reputation = getReputation(target.id);
    const given = countRepGiven(target.id);

    const image = await renderInfoCard({
      lang,
      title: t(lang, 'reputation.title'),
      subtitle: target.username,
      badge: 'REP',
      rows: [
        { label: t(lang, 'reputation'), value: String(reputation) },
        { label: t(lang, 'reputation.givenTitle'), value: String(given) },
      ],
      footer: t(lang, 'brand.footer'),
    });
    if (image) return message.reply(imagePayload(image, 'loayx-reputation.png'));

    await message.reply(
      buildNotice({
        title: `${getEmoji('reputation')} ${t(lang, 'reputation.title')}`,
      media: { type: 'banner', name: 'social' },
        message: t(lang, 'reputation.info', { user: target.username, reputation, given }),
        color: COLORS.neon,
      })
    );
  },
};
