'use strict';

const { resolveLang } = require('../../utils/lang');
const { RIDDLES } = require('../../data/games');
const { pickQuestion, localize, runTypingGame } = require('../../systems/games');
const { t } = require('../../i18n');

module.exports = {
  name: 'riddle',
  aliases: ['الغاز', 'ألغاز'],
  category: 'games',
  description: 'Solve Arabic and English riddles',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const entry = pickQuestion(RIDDLES, 'riddles', (item) => item.q.en);

    await runTypingGame({
      message,
      lang,
      game: 'riddles',
      title: t(lang, 'games.riddlesTitle'),
      prompt: `# ${localize(entry.q, lang)}`,
      answers: entry.a,
      points: 10,
      reward: 3,
    });
  },
};
