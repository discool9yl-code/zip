'use strict';

const { resolveLang } = require('../../utils/lang');
const { SPEED_SENTENCES } = require('../../data/games');
const { pickQuestion, runTypingGame } = require('../../systems/games');
const { t } = require('../../i18n');

module.exports = {
  name: 'speed',
  aliases: ['اسرع', 'أسرع'],
  category: 'games',
  description: 'Type the sentence correctly before the timer ends',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const sentences = SPEED_SENTENCES[lang] ?? SPEED_SENTENCES.ar;
    const sentence = pickQuestion(sentences, 'speed', (value) => value);

    await runTypingGame({
      message,
      lang,
      game: 'speed',
      title: t(lang, 'games.speedTitle'),
      prompt: `**${sentence}**`,
      answers: { ar: sentence, en: sentence },
      timeoutMs: 45_000,
      points: 15,
      reward: 5,
    });
  },
};
