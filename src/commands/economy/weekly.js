'use strict';

const { resolveLang } = require('../../utils/lang');
const { claimWeekly, WEEKLY_REWARD } = require('../../database/economy');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'weekly',
  category: 'economy',
  description: 'Claim your weekly coins',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const result = claimWeekly(message.author.id);

    await message.reply(
      buildNotice({
        title: `${ICONS.coin} ${t(lang, 'economy.weeklyTitle')}`,
        message: result.claimed
          ? t(lang, 'economy.weeklyClaimed', { amount: WEEKLY_REWARD, coins: result.coins })
          : t(lang, 'economy.weeklyAlready'),
        color: result.claimed ? COLORS.success : COLORS.warning,
      })
    );
  },
};
