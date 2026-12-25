'use strict';

const { resolveLang } = require('../../utils/lang');
const game = require('../../systems/blackjackGame');
const { buildErrorNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');
const { t } = require('../../i18n');

module.exports = {
  name: 'blackjack',
  aliases: ['بلاك_جاك', 'بلاكجاك', 'بج'],
  category: 'games',
  description: 'Play Blackjack with virtual coins',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const bet = Number(args[0]);
    if (!bet) {
      return message.reply(buildErrorNotice(lang, 'errors.generic', {
        vars: {},
        icon: getEmoji('games'),
      }));
    }
    const result = game.createSession({ userId: message.author.id, guildId: message.guild.id, bet, lang });
    if (result.error) {
      const text = result.error === 'funds'
        ? (lang === 'ar' ? 'رصيدك لا يكفي لهذا الرهان.' : 'You cannot afford this bet.')
        : (lang === 'ar' ? `الرهان من ${result.min} إلى ${result.max}.` : `Bet between ${result.min} and ${result.max}.`);
      return message.reply(buildErrorNotice(lang, 'errors.generic', { vars: {}, icon: getEmoji('warning') }));
    }
    await message.reply(result.payload);
  },
};
