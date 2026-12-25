'use strict';

const { resolveLang } = require('../../utils/lang');
const { WORDS } = require('../../data/games');
const { pickQuestion, shuffle, runTypingGame } = require('../../systems/games');
const { t } = require('../../i18n');

module.exports = {
  name: 'scramble',
  aliases: ['فكك'],
  category: 'games',
  description: 'Reconstruct the scrambled word',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const word = pickQuestion(WORDS, 'scramble', (item) => item.ar);
    const target = lang === 'ar' ? word.ar : word.en;
    const scrambled = shuffle(target.split('')).join(' ');

    await runTypingGame({
      message,
      lang,
      game: 'scramble',
      title: t(lang, 'games.scrambleTitle'),
      prompt: `# ${scrambled}`,
      answers: { ar: word.ar, en: word.en },
      hint: lang === 'ar' ? word.en : word.ar,
      points: 10,
      reward: 3,
    });
  },
};
