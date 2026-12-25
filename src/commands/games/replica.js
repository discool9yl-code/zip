'use strict';

const { resolveLang } = require('../../utils/lang');
const { addGameResult } = require('../../database/games');
const { addCoins } = require('../../database/economy');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');

const WORDS = ['شمس', 'قمر', 'نجمة', 'سحابة', 'مطر', 'ثلج', 'وردة', 'بحر', 'جبل', 'نهر', 'طير', 'شجرة', 'باب', 'مفتاح', 'كتاب', 'قلم', 'ليل', 'صباح', 'نور', 'ظل'];
const MAX_ROUNDS = 6;
const ROUND_TIME = 20_000;

function normalize(text) {
  return String(text).trim().replace(/\s+/g, ' ');
}

module.exports = {
  name: 'replica',
  aliases: ['ريبليكا'],
  category: 'games',
  description: 'Repeat the growing word sequence exactly — first correct answer wins the round',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = lang === 'ar';
    const title = `${ICONS.game} ${ar ? 'ريبليكا' : 'Replica'}`;

    const pool = [...WORDS];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const sequence = [];

    for (let round = 1; round <= MAX_ROUNDS; round += 1) {
      sequence.push(pool[round - 1]);
      await message.channel.send(buildNotice({
        title,
        message: `${ar ? 'الجولة' : 'Round'} **${round}** · ${ar ? 'اكتب التسلسل كامل:' : 'Type the whole sequence:'}\n\n**${sequence.join(' ')}**`,
        color: COLORS.neon,
      })).catch(() => {});

      let collected = null;
      try {
        collected = await message.channel.awaitMessages({
          filter: (m) => !m.author.bot && normalize(m.content) === normalize(sequence.join(' ')),
          time: ROUND_TIME,
          max: 1,
        });
      } catch {
        collected = null;
      }

      const winner = collected?.first();
      if (!winner) {
        await message.channel.send(buildNotice({
          title,
          message: `${ar ? 'انتهى الوقت!' : 'Time up!'} ${ar ? 'التسلسل كان' : 'Sequence was'}: **${sequence.join(' ')}**`,
          color: COLORS.warning,
        })).catch(() => {});
        return;
      }

      const points = round * 5;
      try { addGameResult(winner.author.id, 'replica', points, 1); addCoins(winner.author.id, round * 2); } catch {}
      if (round === MAX_ROUNDS) {
        await message.channel.send(buildNotice({
          title: `${ICONS.sparkle} ${ar ? 'كملت كل الجولات!' : 'All rounds cleared!'}`,
          message: `<@${winner.author.id}> · +**${points}**`,
          color: COLORS.success,
        })).catch(() => {});
        return;
      }
      await message.channel.send(buildNotice({
        title: `${ICONS.sparkle} ${ar ? 'صح!' : 'Correct!'}`,
        message: `<@${winner.author.id}> +**${points}** · ${ar ? 'استعد للجولة اللي بعدها…' : 'Get ready for the next round…'}`,
        color: COLORS.success,
      })).catch(() => {});
    }
  },
};
