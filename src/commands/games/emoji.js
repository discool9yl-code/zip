'use strict';

const { resolveLang } = require('../../utils/lang');
const { EMOJI_QUIZ } = require('../../data/games');
const { pickQuestion, runTypingGame } = require('../../systems/games');
const { t } = require('../../i18n');

module.exports = {
  name: 'emoji',
  aliases: ['ايموجي', 'إيموجي'],
  category: 'games',
  description: 'Guess the title from emojis',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const entry = pickQuestion(EMOJI_QUIZ, 'emoji', (item) => item.emoji);

    await runTypingGame({
      message,
      lang,
      game: 'emoji',
      title: t(lang, 'games.emojiTitle'),
      prompt: `# ${entry.emoji}`,
      answers: entry.a,
      points: 10,
      reward: 3,
    });
  },
};
