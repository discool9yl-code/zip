'use strict';

const { resolveLang } = require('../../utils/lang');
const { transfer } = require('../../database/economy');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { getEmoji } = require('../../brand');
const { t } = require('../../i18n');

module.exports = {
  name: 'pay',
  aliases: ['transfer', 'give', 'تحويل', 'حول'],
  category: 'economy',
  description: 'Send coins to another user',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const target = message.mentions.users.first();
    const amount = Number(args[1]);

    if (!target) return message.reply(buildErrorNotice(lang, 'economy.targetMissing'));
    if (!Number.isInteger(amount) || amount < 1) {
      return message.reply(buildErrorNotice(lang, 'economy.amountInvalid'));
    }

    const result = transfer(message.author.id, target.id, amount);
    if (!result.ok) {
      return message.reply(
        buildErrorNotice(
          lang,
          result.reason === 'self' ? 'economy.paySelf' : 'economy.notEnoughCoins'
        )
      );
    }

    await message.reply(
      buildNotice({
        title: `${getEmoji('transfer')} ${t(lang, 'economy.payTitle')}`,
        message: t(lang, 'economy.payDone', {
          amount,
          user: target.username,
          coins: result.balance.coins,
        }),
        color: COLORS.success,
      })
    );
  },
};
