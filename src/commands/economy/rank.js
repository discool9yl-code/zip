'use strict';

const { resolveLang } = require('../../utils/lang');
const { getRank, progressBar } = require('../../database/levels');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { SectionBuilder, ThumbnailBuilder } = require('discord.js');
const { baseContainer, separator, textDisplay, v2Payload } = require('../../ui/components');
const { getEmoji } = require('../../brand');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'rank',
  aliases: ['level', 'xp'],
  category: 'economy',
  description: 'Show your level and XP',

  async execute(message) {
    const lang = resolveLang(message.author.id);
    const target = message.mentions.users.first() ?? message.author;
    const rank = getRank(target.id);

    const image = await renderInfoCard({
      lang,
      title: t(lang, 'levels.rankTitle'),
      subtitle: target.username,
      badge: `LV ${rank.level}`,
      rows: [
        { label: t(lang, 'levels.level'), value: String(rank.level) },
        { label: t(lang, 'levels.xp'), value: String(rank.xp) },
        { label: t(lang, 'levels.toNext'), value: `${rank.progress} / ${rank.needed}` },
      ],
      progress: rank.percent,
      footer: t(lang, 'brand.footer'),
    });
    if (image) return message.reply(imagePayload(image, 'loayx-rank.png'));

    const header = new SectionBuilder()
      .addTextDisplayComponents(
        textDisplay(`## ${getEmoji('rank')} ${t(lang, 'levels.rankTitle')}\n${target.username}`)
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(
          target.displayAvatarURL({ size: 256, extension: 'png' })
        )
      );

    const container = baseContainer(COLORS.neon)
      .addSectionComponents(header)
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(
        textDisplay(
          [
            `${getEmoji('level')} **${t(lang, 'levels.level')}** · ${rank.level}`,
            `${getEmoji('xp')} **${t(lang, 'levels.xp')}** · ${rank.xp}`,
            '',
            `${progressBar(rank.percent)} **${rank.percent}%**`,
            `${rank.progress} / ${rank.needed} ${t(lang, 'levels.toNext')}`,
          ].join('\n')
        )
      );

    await message.reply(v2Payload(container));
  },
};
