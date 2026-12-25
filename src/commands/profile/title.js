'use strict';

const { resolveLang } = require('../../utils/lang');
const { setTitle } = require('../../database/profile');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'title',
  category: 'profile',
  description: 'Set or clear your profile title',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const text = args.join(' ').trim();

    if (!text) return message.reply(buildErrorNotice(lang, 'profile.titleUsage'));

    if (text.toLowerCase() === 'clear') {
      setTitle(message.author.id, null);
      return message.reply(
        buildNotice({
          title: `${ICONS.crown} ${t(lang, 'profile.titleTitle')}`,
          message: t(lang, 'profile.titleCleared'),
          color: COLORS.success,
        })
      );
    }

    if (text.length > 40) return message.reply(buildErrorNotice(lang, 'profile.titleTooLong'));

    setTitle(message.author.id, text);
    await message.reply(
      buildNotice({
        title: `${ICONS.crown} ${t(lang, 'profile.titleTitle')}`,
        message: t(lang, 'profile.titleSaved', { title: text }),
        color: COLORS.success,
      })
    );
  },
};
