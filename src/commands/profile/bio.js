'use strict';

const { resolveLang } = require('../../utils/lang');
const { setBio } = require('../../database/profile');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'bio',
  category: 'profile',
  description: 'Set or clear your profile bio',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const text = args.join(' ').trim();

    if (!text) return message.reply(buildErrorNotice(lang, 'profile.bioUsage'));

    if (text.toLowerCase() === 'clear') {
      setBio(message.author.id, null);
      return message.reply(
        buildNotice({
          title: `${ICONS.user} ${t(lang, 'profile.bioTitle')}`,
          message: t(lang, 'profile.bioCleared'),
          color: COLORS.success,
        })
      );
    }

    if (text.length > 200) return message.reply(buildErrorNotice(lang, 'profile.bioTooLong'));

    setBio(message.author.id, text);
    await message.reply(
      buildNotice({
        title: `${ICONS.user} ${t(lang, 'profile.bioTitle')}`,
        message: t(lang, 'profile.bioSaved', { bio: text }),
        color: COLORS.success,
      })
    );
  },
};
