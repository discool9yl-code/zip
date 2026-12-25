'use strict';

const { resolveLang } = require('../utils/lang');
const { listUserMissions } = require('../database/missions');
const { ensureCurrentSeason } = require('../database/seasons');
const { buildMissionsCard } = require('../ui/rpg');
const { buildErrorNotice } = require('../ui/notice');

module.exports = {
  id: 'missions',

  async execute(interaction) {
    const [, ownerId, period] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);

    if (interaction.user.id !== ownerId) {
      await interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
      return;
    }

    const season = ensureCurrentSeason();
    const missions = listUserMissions(interaction.user.id, period, season.id);
    const card = buildMissionsCard({ missions, lang, period, userId: interaction.user.id });

    await interaction.update({ components: [card] });
  },
};
