'use strict';

const { AttachmentBuilder, MediaGalleryBuilder } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { FLAGS } = require('../../data/games');
const {
  pickQuestion,
  localize,
  normalizeAnswer,
} = require('../../systems/games');
const { addGameResult } = require('../../database/games');
const { addCoins } = require('../../database/economy');
const { trackActivity } = require('../../systems/missions');
const { baseContainer, separator, textDisplay, v2Payload } = require('../../ui/components');
const { buildNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');
const { renderFlagQuestion, renderFlagResult } = require('../../ui/image');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');
const { logger } = require('../../utils/logger');

const activeChannels = new Set();
const TIMEOUT_MS = 30_000;
const POINTS = 10;
const REWARD = 3;

/** Accepted spellings of a country name (article variants included). */
function nameVariants(name) {
  const base = normalizeAnswer(name);
  const variants = new Set([base]);
  if (base.startsWith('ال')) variants.add(base.slice(2).trim());
  if (base.startsWith('the ')) variants.add(base.slice(4).trim());
  return variants;
}

function matchesCountry(input, country) {
  const normalized = normalizeAnswer(input);
  if (!normalized) return false;
  return [country.name.ar, country.name.en].some((name) => nameVariants(name).has(normalized));
}

module.exports = {
  name: 'flags',
  aliases: ['اعلام', 'أعلام'],
  category: 'games',
  description: 'Guess the country from its flag',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);

    if (activeChannels.has(message.channel.id)) {
      await message.reply(
        buildNotice({
          title: ICONS.game,
          message: t(lang, 'games.channelBusy'),
          color: COLORS.warning,
        })
      );
      return;
    }
    activeChannels.add(message.channel.id);

    const country = pickQuestion(FLAGS, 'flags', (entry) => entry.code);
    let settled = false;

    try {
      const image = await renderFlagQuestion({
        lang,
        title: t(lang, 'games.flagsTitle'),
        flag: country.flag,
        prompt: t(lang, 'games.flagsPrompt'),
        seconds: Math.round(TIMEOUT_MS / 1000),
      });

      const container = baseContainer(COLORS.neon)
        .addTextDisplayComponents(textDisplay(`## ${getEmoji('flags')} ${t(lang, 'games.flagsTitle')}`))
        .addSeparatorComponents(separator());

      const files = [];
      if (image) {
        container.addMediaGalleryComponents(
          new MediaGalleryBuilder().addItems({ media: { url: 'attachment://loayx-flag.png' } })
        );
        files.push(new AttachmentBuilder(image, { name: 'loayx-flag.png' }));
      } else {
        container.addTextDisplayComponents(textDisplay(`# ${country.flag}`));
      }

      container.addTextDisplayComponents(
        textDisplay(`${getEmoji('timer')} ${t(lang, 'games.timeLimit', { seconds: Math.round(TIMEOUT_MS / 1000) })}`)
      );

      const questionMessage = await message.reply(v2Payload(container, { files }));

      // Only the player who started the round can answer; the answer is never
      // shown in the question, the buttons or the payload.
      const collector = message.channel.createMessageCollector({
        filter: (entry) => !entry.author.bot && entry.author.id === message.author.id,
        time: TIMEOUT_MS,
      });

      collector.on('collect', async (entry) => {
        if (settled) return;

        if (!matchesCountry(entry.content, country)) {
          await message.channel
            .send(
              buildNotice({
                title: `${getEmoji('wrong')} ${t(lang, 'games.flagsTitle')}`,
                message: t(lang, 'games.wrongAnswer'),
                color: COLORS.warning,
              })
            )
            .catch(() => {});
          return;
        }

        settled = true;
        collector.stop('correct');

        try {
          addGameResult(entry.author.id, 'flags', POINTS, 1);
          addCoins(entry.author.id, REWARD);
          trackActivity(entry.author.id, 'games', 1);
        } catch (error) {
          logger.error(`Flags score failed: ${error.message}`);
        }

        const resultImage = await renderFlagResult({
          lang,
          won: true,
          flag: country.flag,
          country: localize(country.name, lang),
          user: entry.author.username,
        });

        await message.channel
          .send(
            buildNotice({
              title: `${getEmoji('correct')} ${t(lang, 'games.correctTitle')}`,
              image: resultImage ? { buffer: resultImage, name: 'loayx-flag-result.png' } : null,
              message: t(lang, 'games.correct', {
                user: `<@${entry.author.id}>`,
                answer: localize(country.name, lang),
                points: POINTS,
                reward: REWARD,
              }),
              color: COLORS.success,
            })
          )
          .catch(() => {});
      });

      collector.on('end', async (collected, reason) => {
        activeChannels.delete(message.channel.id);
        if (settled || reason === 'correct') return;

        const resultImage = await renderFlagResult({
          lang,
          won: false,
          flag: country.flag,
          country: localize(country.name, lang),
          user: message.author.username,
        });

        await questionMessage
          .reply(
            buildNotice({
              title: `${getEmoji('warning')} ${t(lang, 'games.timeoutTitle')}`,
              image: resultImage ? { buffer: resultImage, name: 'loayx-flag-result.png' } : null,
              message: t(lang, 'games.timeout', { answer: localize(country.name, lang) }),
              color: COLORS.warning,
            })
          )
          .catch(() => {});
      });
    } catch (error) {
      activeChannels.delete(message.channel.id);
      throw error;
    }
  },
};
