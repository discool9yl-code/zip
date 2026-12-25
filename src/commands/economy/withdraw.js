'use strict';

const { resolveLang } = require('../../utils/lang');
const { getBalance, withdraw } = require('../../database/economy');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { getEmoji } = require('../../brand');
const { t } = require('../../i18n');

module.exports = {
  name: 'withdraw',
  aliases: ['with', 'اسحب'],
  category: 'economy',
  description: 'Move coins from the bank to your wallet',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const balance = getBalance(message.author.id);
    const amount = args[0] === 'all' ? balance.bank : Number(args[0]);

    if (!Number.isInteger(amount) || amount < 1) {
      return message.reply(buildErrorNotice(lang, 'economy.amountInvalid'));
    }

    const result = withdraw(message.author.id, amount);
    if (!result) return message.reply(buildErrorNotice(lang, 'economy.notEnoughBank'));

    await message.reply(
      buildNotice({
        title: `${getEmoji('withdraw')} ${t(lang, 'economy.withdrawTitle')}`,
        message: t(lang, 'economy.withdrawDone', {
          amount,
          coins: result.coins,
          bank: result.bank,
        }),
        color: COLORS.success,
      })
    );
  },
};
