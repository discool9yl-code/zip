'use strict';

const { resolveLang } = require('../../utils/lang');
const { getBalance, addCoins } = require('../../database/economy');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

const SYMBOLS = ['◆', '✦', '★', '◈', '♠'];

module.exports = {
  name: 'slots',
  category: 'economy',
  description: 'Bet coins on the slot machine',

  async execute(message, args) {
    const lang = resolveLang(message.author.id);
    const bet = Number(args[0]);

    if (!Number.isInteger(bet) || bet < 1) {
      return message.reply(buildErrorNotice(lang, 'economy.slotsUsage'));
    }

    if (bet > getBalance(message.author.id).coins) {
      return message.reply(buildErrorNotice(lang, 'economy.notEnoughCoins'));
    }

    const reels = [0, 0, 0].map(() => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]);
    const unique = new Set(reels).size;
    let multiplier = 0;
    if (unique === 1) multiplier = 5;
    else if (unique === 2) multiplier = 2;

    const payout = bet * multiplier;
    const coins = payout > 0 ? addCoins(message.author.id, payout) : addCoins(message.author.id, -bet);

    await message.reply(
      buildNotice({
        title: `${ICONS.game} ${t(lang, 'economy.slotsTitle')}`,
        message: [
          `# ${reels.join(' ')}`,
          '',
          t(lang, payout > 0 ? 'economy.slotsWon' : 'economy.slotsLost', {
            multiplier,
            payout,
            coins,
          }),
        ].join('\n'),
        color: payout > 0 ? COLORS.success : COLORS.danger,
      })
    );
  },
};
