'use strict';

const { resolveLang } = require('../../utils/lang');
const { CAPITALS } = require('../../data/games');
const { pickQuestion, localize, runTypingGame } = require('../../systems/games');
const { t } = require('../../i18n');

module.exports = {
  name: 'capitals',
  aliases: ['عواصم'],
  category: 'games',
  description: 'Name the capital of a country',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const entry = pickQuestion(CAPITALS, 'capitals', (item) => item.country.en);

    await runTypingGame({
      message,
      lang,
      game: 'capitals',
      title: t(lang, 'games.capitalsTitle'),
      prompt: `# ${localize(entry.country, lang)}\n${t(lang, 'games.capitalsPrompt')}`,
      answers: entry.capital,
      points: 10,
      reward: 3,
    });
  },
};
