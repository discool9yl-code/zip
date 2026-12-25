'use strict';

const { resolveLang } = require('../../utils/lang');
const { judgeGuess, guessReward } = require('../../systems/socialGames');
const { addGameResult } = require('../../database/games');
const { addCoins } = require('../../database/economy');
const { trackActivity } = require('../../systems/missions');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { renderGameResult } = require('../../ui/image');
const { voice } = require('../../i18n/persona');

const MAX_ATTEMPTS = 7;
const TIME_MS = 60_000;
const activeChannels = new Set();

module.exports = {
  name: 'guess',
  aliases: ['خمن', 'خمّن', 'تخمين'],
  category: 'games',
  description: 'Guess the secret number (1-100) with higher/lower hints',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = (a, b) => (lang === 'ar' ? a : b);

    if (activeChannels.has(message.channel.id)) {
      return message.reply(buildNotice({
        title: `${ICONS.game} ${ar('خمّن الرقم', 'Guess the number')}`,
        message: voice(lang, 'error', 'A guess game is already running in this channel.'),
        color: COLORS.warning,
      }));
    }
    activeChannels.add(message.channel.id);

    const secret = 1 + Math.floor(Math.random() * 100);
    let attemptsUsed = 0;
    let won = false;

    await message.reply(buildNotice({
      title: `${ICONS.game} ${ar('خمّن الرقم', 'Guess the number')}`,
      message: [
        ar('عندي رقم سري بين **1 و100** 🤫', 'I picked a secret number between **1 and 100** 🤫'),
        ar(`عندك **${MAX_ATTEMPTS}** محاولات — اكتب رقمك هنا (أنت بس يا <@${message.author.id}>)`, `You have **${MAX_ATTEMPTS}** tries — type your number here (only you, <@${message.author.id}>)`),
      ].join('\n'),
      color: COLORS.neon,
    }));

    const collector = message.channel.createMessageCollector({
      filter: (entry) => entry.author.id === message.author.id && /^\d{1,3}$/.test(entry.content.trim()),
      time: TIME_MS,
      max: MAX_ATTEMPTS,
    });

    collector.on('collect', async (entry) => {
      attemptsUsed += 1;
      const guess = Number(entry.content.trim());
      const verdict = judgeGuess(secret, guess);
      const left = MAX_ATTEMPTS - attemptsUsed;

      if (verdict === 'correct') {
        won = true;
        collector.stop();
        const reward = guessReward(left);
        try {
          addGameResult(entry.author.id, 'guess', reward.points, 1);
          addCoins(entry.author.id, reward.coins);
          trackActivity(entry.author.id, 'games', 1);
        } catch {}
        const image = await renderGameResult({
          lang, won: true,
          title: ar('خمّن الرقم', 'Guess the number'),
          rows: [
            { label: ar('الرقم السري', 'Secret'), value: String(secret) },
            { label: ar('النقاط', 'Points'), value: String(reward.points) },
            { label: ar('المكافأة', 'Reward'), value: String(reward.coins) },
          ],
        }).catch(() => null);
        await message.channel.send(buildNotice({
          title: `${ICONS.sparkle} ${ar('صح! يا ذكي 😂', 'Correct!')}`,
          message: voice(lang, 'guessWin', 'You got it in {tries} tries!', { tries: attemptsUsed }),
          image: image ? { buffer: image, name: 'loayx-guess.png' } : null,
          color: COLORS.success,
        })).catch(() => {});
        return;
      }

      if (verdict === 'invalid') {
        await message.channel.send(buildNotice({
          title: `${ICONS.game} ${ar('خمّن الرقم', 'Guess the number')}`,
          message: voice(lang, 'invalidAmount', 'Pick a number from 1 to 100.'),
          color: COLORS.warning,
        })).catch(() => {});
        return;
      }

      await message.channel.send(buildNotice({
        title: `${ICONS.game} ${ar('خمّن الرقم', 'Guess the number')}`,
        message: `${verdict === 'low'
          ? ar('**أعلى** شوي 👆', '**Higher** 👆')
          : ar('**أقل** شوي 👇', '**Lower** 👇')}\n${ar('باقي لك', 'Left')}: **${left}**`,
        color: COLORS.neon,
      })).catch(() => {});
    });

    collector.on('end', async () => {
      activeChannels.delete(message.channel.id);
      if (won) return;
      await message.channel.send(buildNotice({
        title: `${ICONS.game} ${ar('انتهت اللعبة', 'Game over')}`,
        message: `${voice(lang, 'guessLose', 'No luck this time.')}\n${ar('الرقم كان', 'The number was')} **${secret}**`,
        color: COLORS.warning,
      })).catch(() => {});
    });
  },
};
