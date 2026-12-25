'use strict';

const { resolveLang } = require('../../utils/lang');
const { TRIVIA } = require('../../data/games');
const { pickQuestion, localize, runTypingGame } = require('../../systems/games');
const { t } = require('../../i18n');

module.exports = {
  name: 'trivia',
  aliases: ['اسئلة', 'أسئلة', 'سؤال'],
  category: 'games',
  description: 'Answer general knowledge questions',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const entry = pickQuestion(TRIVIA, 'trivia', (item) => item.q.en);

    await runTypingGame({
      message,
      lang,
      game: 'trivia',
      title: t(lang, 'games.triviaTitle'),
      prompt: `# ${localize(entry.q, lang)}`,
      answers: entry.a,
      points: 10,
      reward: 3,
    });
  },
};
