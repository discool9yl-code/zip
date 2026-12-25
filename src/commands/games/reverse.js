'use strict';

const { resolveLang } = require('../../utils/lang');
const { WORDS } = require('../../data/games');
const { pickQuestion, runTypingGame } = require('../../systems/games');
const { t } = require('../../i18n');

module.exports = {
  name: 'reverse',
  aliases: ['اعكس', 'أعكس'],
  category: 'games',
  description: 'Un-reverse the word',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const word = pickQuestion(WORDS, 'reverse', (item) => item.ar);
    const target = lang === 'ar' ? word.ar : word.en;
    const reversed = target.split('').reverse().join(' ');

    await runTypingGame({
      message,
      lang,
      game: 'reverse',
      title: t(lang, 'games.reverseTitle'),
      prompt: `# ${reversed}`,
      answers: { ar: word.ar, en: word.en },
      hint: lang === 'ar' ? word.en : word.ar,
      points: 10,
      reward: 3,
    });
  },
};
