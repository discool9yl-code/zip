'use strict';

const { resolveLang } = require('../../utils/lang');
const { addGameResult } = require('../../database/games');
const { addCoins } = require('../../database/economy');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { voice } = require('../../i18n/persona');

const CHOICES = {
  ar: { rock: '🪨 حجر', paper: '📄 ورقة', scissors: '✂️ مقص' },
  en: { rock: '🪨 Rock', paper: '📄 Paper', scissors: '✂️ Scissors' },
};
const BEATS = { rock: 'scissors', scissors: 'paper', paper: 'rock' };
const ALIASES = { 'حجر': 'rock', 'ورقة': 'paper', 'ورقه': 'paper', 'مقص': 'scissors', rock: 'rock', paper: 'paper', scissors: 'scissors' };

module.exports = {
  name: 'rps',
  aliases: ['حجرورقةمقص'],
  category: 'games',
  description: 'Rock paper scissors vs the bot',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = lang === 'ar';
    const title = `${ICONS.game} ${ar ? 'حجر ورقة مقص' : 'Rock Paper Scissors'}`;
    const mine = ALIASES[(args[0] || '').toLowerCase()] ?? ALIASES[args[0]];
    if (!mine) {
      return message.reply(buildNotice({
        title,
        message: `${voice(lang, 'error', 'Pick rock, paper or scissors.')}\n\`!rps ${ar ? 'حجر|ورقة|مقص' : 'rock|paper|scissors'}\``,
        color: COLORS.warning,
      }));
    }
    const keys = Object.keys(CHOICES[ar ? 'ar' : 'en']);
    const bot = keys[Math.floor(Math.random() * keys.length)];
    const labels = CHOICES[ar ? 'ar' : 'en'];
    const win = BEATS[mine] === bot;
    const draw = mine === bot;

    try {
      if (win) { addGameResult(message.author.id, 'rps', 8, 1); addCoins(message.author.id, 4); }
      else if (!draw) addGameResult(message.author.id, 'rps', 0, 0);
      else addGameResult(message.author.id, 'rps', 2, 0);
    } catch {}

    return message.reply(buildNotice({
      title,
      message: [
        `${ar ? 'أنت' : 'You'}: ${labels[mine]}`,
        `${ar ? 'البوت' : 'Bot'}: ${labels[bot]}`,
        '',
        win ? `🏆 ${ar ? 'فزت! +8 نقاط' : 'You win! +8 points'}` : draw ? `🤝 ${ar ? 'تعادل' : 'Draw'}` : `😂 ${ar ? 'البوت فاز هالمرة' : 'Bot takes this one'}`,
      ].join('\n'),
      color: win ? COLORS.success : draw ? COLORS.neon : COLORS.danger,
    }));
  },
};
