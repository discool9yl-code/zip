'use strict';

const { resolveLang } = require('../../utils/lang');
const { runTypingGame } = require('../../systems/games');
const { t } = require('../../i18n');

function random(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

module.exports = {
  name: 'math',
  aliases: ['رياضيات'],
  category: 'games',
  description: 'Solve a math question (easy or hard)',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const hard = ['hard', 'صعب'].includes((args[0] || '').toLowerCase());

    const a = hard ? random(11, 99) : random(1, 20);
    const b = hard ? random(2, 20) : random(1, 10);
    const operators = hard ? ['+', '-', '×'] : ['+', '-'];
    const operator = operators[random(0, operators.length - 1)];

    const answer = operator === '+' ? a + b : operator === '-' ? a - b : a * b;

    await runTypingGame({
      message,
      lang,
      game: 'math',
      title: t(lang, 'games.mathTitle'),
      prompt: `# ${a} ${operator} ${b} = ?`,
      answers: { ar: String(answer), en: String(answer) },
      points: hard ? 15 : 10,
      reward: 3,
    });
  },
};
