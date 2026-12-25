'use strict';

const { AttachmentBuilder, MediaGalleryBuilder, MessageFlags } = require('discord.js');
const { resolveLang } = require('../utils/lang');
const {
  getQuizSession,
  finishQuizSession,
  localize,
} = require('../systems/games');
const { FLAGS } = require('../data/games');
const { addGameResult } = require('../database/games');
const { addCoins } = require('../database/economy');
const { buildErrorNotice } = require('../ui/notice');
const { renderFlagResult } = require('../ui/image');
const { baseContainer, separator, textDisplay } = require('../ui/components');
const { COLORS, ICONS } = require('../ui/theme');
const { getEmoji } = require('../brand');
const { t } = require('../i18n');

module.exports = {
  id: 'flagquiz',

  async execute(interaction) {
    const [, sessionId, code] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const session = getQuizSession(sessionId);

    if (!session) {
      await interaction.reply(buildErrorNotice(lang, 'games.expired', { ephemeral: true }));
      return;
    }

    if (code !== session.correct) {
      await interaction.reply(buildErrorNotice(lang, 'games.wrongAnswer', { ephemeral: true }));
      return;
    }

    finishQuizSession(sessionId);
    addGameResult(interaction.user.id, 'flags', 10, 1);
    addCoins(interaction.user.id, 3);
    require('../systems/missions').trackActivity(interaction.user.id, 'games', 1);

    const country = FLAGS.find((entry) => entry.code === session.correct);
    await interaction.deferUpdate();
    const resultImage = await renderFlagResult({
      lang,
      won: true,
      flag: country.flag,
      country: localize(country.name, lang),
      user: interaction.user.username,
    });
    const container = baseContainer(COLORS.success)
      .addTextDisplayComponents(textDisplay(`## ${getEmoji('correct')} ${t(lang, 'games.correctTitle')}`))
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(
        textDisplay(
          `**${country.flag} ${localize(country.name, lang)}** · <@${interaction.user.id}>`
        )
      );

    const files = [];
    if (resultImage) {
      container.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems({ media: { url: 'attachment://loayx-flag-result.png' } })
      );
      files.push(new AttachmentBuilder(resultImage, { name: 'loayx-flag-result.png' }));
    }

    await interaction.editReply({ components: [container], files });
  },
};
