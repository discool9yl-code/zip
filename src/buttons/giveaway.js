'use strict';

const { resolveLang } = require('../utils/lang');
const {
  getGiveaway,
  toggleEntry,
  countEntries,
  pickWinners,
} = require('../database/giveaways');
const { buildGiveawayCard } = require('../ui/server');
const { buildErrorNotice } = require('../ui/notice');

module.exports = {
  id: 'giveaway',

  async execute(interaction) {
    const [, action, giveawayId] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const giveaway = getGiveaway(Number(giveawayId));

    if (!giveaway || giveaway.ended) {
      await interaction.reply(buildErrorNotice(lang, 'server.giveawayEnded', { ephemeral: true }));
      return;
    }

    if (action === 'join' || action === 'leave') {
      const result = toggleEntry(giveaway.id, interaction.user.id);
      const wanted = action === 'join';
      const message = result.joined === wanted ? 'server.giveawayJoined' : 'server.giveawayLeft';

      await interaction.reply({
        ...buildGiveawayMessage(lang, message),
        ephemeral: true,
      });
    }

    if (action === 'reroll') {
      const winners = pickWinners(giveaway.id);
      await interaction.reply({
        content: winners.length ? winners.map((id) => `<@${id}>`).join(', ') : '-',
      });
      return;
    }

    const card = buildGiveawayCard({
      giveaway,
      entries: countEntries(giveaway.id),
      lang,
    });
    if (interaction.message?.editable) {
      await interaction.message.edit({ components: [card] }).catch(() => {});
    }
  },
};

function buildGiveawayMessage(lang, key) {
  const { t } = require('../i18n');
  const { buildNotice } = require('../ui/notice');
  return buildNotice({ title: '🎉', message: t(lang, key) });
}
