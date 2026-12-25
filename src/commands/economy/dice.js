'use strict';

const { resolveLang } = require('../../utils/lang');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'dice',
  aliases: ['roll'],
  category: 'economy',
  description: 'Roll a dice (1-6)',

  async execute(message) {
    const lang = resolveLang(message.author.id);
    const value = Math.floor(Math.random() * 6) + 1;

    await message.reply(
      buildNotice({
        title: `${ICONS.game} ${t(lang, 'economy.diceTitle')}`,
        message: t(lang, 'economy.diceResult', { value }),
        color: COLORS.purple,
      })
    );
  },
};
