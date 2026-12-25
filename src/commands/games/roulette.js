'use strict';

const { resolveLang } = require('../../utils/lang');
const game = require('../../systems/rouletteGame');
const { buildErrorNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');

module.exports = {
  name: 'roulette',
  aliases: ['روليت', 'روليتة'],
  category: 'games',
  description: 'European Roulette with LOAYX coins',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = (a, b) => (lang === 'ar' ? a : b);
    const result = game.createSession({
      userId: message.author.id,
      guildId: message.guild.id,
      bet: args[0],
      choiceInput: args[1],
      lang,
    });
    if (result.error) {
      const text = result.error === 'funds'
        ? ar('رصيدك لا يكفي.', 'You cannot afford this bet.')
        : result.error === 'choice'
          ? ar('اختر: red · black · zero · أو رقم 1-36', 'Choose: red · black · zero · or a number 1-36')
          : ar(`الرهان من ${result.min} إلى ${result.max}.`, `Bet between ${result.min} and ${result.max}.`);
      return message.reply(buildErrorNotice(lang, 'errors.generic', { vars: {}, icon: getEmoji('warning') }));
    }
    await message.reply(result.payload);
  },
};
