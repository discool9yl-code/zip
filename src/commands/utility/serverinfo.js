'use strict';

const { resolveLang } = require('../../utils/lang');
const { buildErrorNotice } = require('../../ui/notice');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { baseContainer, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'serverinfo',
  aliases: ['si'],
  category: 'utility',
  description: 'Show information about this server',

  async execute(message) {
    const lang = resolveLang(message.author.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));

    const guild = message.guild;
    const created = Math.floor(guild.createdTimestamp / 1000);
    const owner = await guild.fetchOwner().catch(() => null);

    const image = await renderInfoCard({
      lang,
      title: t(lang, 'utility.serverTitle'),
      subtitle: guild.name,
      badge: 'SERVER',
      rows: [
        { label: t(lang, 'utility.members'), value: String(guild.memberCount) },
        { label: t(lang, 'utility.owner'), value: owner ? owner.user.tag : '-' },
        { label: t(lang, 'utility.channels'), value: String(guild.channels.cache.size) },
        { label: t(lang, 'utility.roles'), value: String(guild.roles.cache.size) },
        { label: t(lang, 'utility.created'), value: new Date(guild.createdTimestamp).toISOString().slice(0, 10) },
      ],
      footer: guild.id,
    });
    if (image) return message.reply(imagePayload(image, 'loayx-serverinfo.png'));

    const container = baseContainer(COLORS.neon)
      .addTextDisplayComponents(
        textDisplay(`## ${ICONS.diamond} ${t(lang, 'utility.serverTitle')}\n${guild.name}`)
      )
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(
        textDisplay(
          [
            `${ICONS.user} **${t(lang, 'utility.members')}** · ${guild.memberCount}`,
            `${ICONS.dot} **${t(lang, 'utility.owner')}** · ${owner ? owner.user.tag : '-'}`,
            `${ICONS.dot} **${t(lang, 'utility.channels')}** · ${guild.channels.cache.size}`,
            `${ICONS.dot} **${t(lang, 'utility.roles')}** · ${guild.roles.cache.size}`,
            `${ICONS.sparkle} **${t(lang, 'utility.created')}** · <t:${created}:D>`,
            '',
            `\`${guild.id}\``,
          ].join('\n')
        )
      );

    await message.reply(v2Payload(container));
  },
};
