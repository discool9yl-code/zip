'use strict';

const { resolveLang } = require('../../utils/lang');
const { getBalance, deposit } = require('../../database/economy');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { getEmoji } = require('../../brand');
const { t } = require('../../i18n');

module.exports = {
  name: 'deposit',
  aliases: ['dep', 'ايداع', 'أودع'],
  category: 'economy',
  description: 'Move coins from your wallet to the bank',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const balance = getBalance(message.author.id);
    const amount = args[0] === 'all' ? balance.coins : Number(args[0]);

    if (!Number.isInteger(amount) || amount < 1) {
      return message.reply(buildErrorNotice(lang, 'economy.amountInvalid'));
    }

    const result = deposit(message.author.id, amount);
    if (!result) return message.reply(buildErrorNotice(lang, 'economy.notEnoughCoins'));

    await message.reply(
      buildNotice({
        title: `${getEmoji('deposit')} ${t(lang, 'economy.depositTitle')}`,
        message: t(lang, 'economy.depositDone', {
          amount,
          coins: result.coins,
          bank: result.bank,
        }),
        color: COLORS.success,
      })
    );
  },
};
