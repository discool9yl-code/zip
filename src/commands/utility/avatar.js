'use strict';

const { MediaGalleryBuilder } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { resolveUser } = require('../../utils/targets');
const { buildErrorNotice } = require('../../ui/notice');
const { baseContainer, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'avatar',
  aliases: ['av'],
  category: 'utility',
  description: 'Show a user avatar in full size',

  async execute(message, args) {
    const lang = resolveLang(message.author.id);
    const target = (await resolveUser(message, args[0])) ?? message.author;

    const container = baseContainer(COLORS.neon)
      .addTextDisplayComponents(
        textDisplay(`## ${ICONS.user} ${t(lang, 'utility.avatarTitle', { user: target.username })}`)
      )
      .addSeparatorComponents(separator())
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems({
          media: { url: target.displayAvatarURL({ size: 512, extension: 'png' }) },
        })
      );

    await message.reply(v2Payload(container));
  },
};
