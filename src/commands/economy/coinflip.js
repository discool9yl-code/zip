'use strict';

const { resolveLang } = require('../../utils/lang');
const { getBalance, addCoins } = require('../../database/economy');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'coinflip',
  aliases: ['cf'],
  category: 'economy',
  description: 'Bet coins on heads or tails (heads / tails)',

  async execute(message, args) {
    const lang = resolveLang(message.author.id);
    const side = (args[0] || '').toLowerCase();
    const bet = Number(args[1]);

    if (!['heads', 'tails'].includes(side) || !Number.isInteger(bet) || bet < 1) {
      return message.reply(buildErrorNotice(lang, 'economy.coinflipUsage'));
    }

    const balance = getBalance(message.author.id).coins;
    if (bet > balance) return message.reply(buildErrorNotice(lang, 'economy.notEnoughCoins'));

    const result = Math.random() < 0.5 ? 'heads' : 'tails';
    const won = result === side;
    const coins = won ? addCoins(message.author.id, bet) : addCoins(message.author.id, -bet);

    await message.reply(
      buildNotice({
        title: `${ICONS.coin} ${t(lang, 'economy.coinflipTitle')}`,
        message: t(lang, won ? 'economy.coinflipWon' : 'economy.coinflipLost', {
          result: t(lang, `economy.${result}`),
          bet,
          coins,
        }),
        color: won ? COLORS.success : COLORS.danger,
      })
    );
  },
};
