'use strict';

const { resolveLang } = require('../../utils/lang');
const { claimDaily, getBalance, DAILY_REWARD } = require('../../database/economy');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'daily',
  category: 'economy',
  description: 'Claim your daily coins',

  async execute(message) {
    const lang = resolveLang(message.author.id);
    const result = claimDaily(message.author.id);
    if (result.claimed) require('../../systems/missions').trackActivity(message.author.id, 'daily', 1);

    const body = result.claimed
      ? t(lang, 'economy.dailyClaimed', {
          amount: DAILY_REWARD,
          coins: getBalance(message.author.id).coins,
        })
      : t(lang, 'economy.dailyAlready');

    await message.reply(
      buildNotice({
        title: `${ICONS.coin} ${t(lang, 'economy.dailyTitle')}`,
        message: body,
        color: result.claimed ? COLORS.success : COLORS.warning,
      })
    );
  },
};
