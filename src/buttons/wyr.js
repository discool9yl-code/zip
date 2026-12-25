'use strict';

const { resolveLang } = require('../utils/lang');
const { voteWyr } = require('../systems/socialGames');
const { buildErrorNotice } = require('../ui/notice');

module.exports = {
  id: 'wyr',

  async execute(interaction) {
    const [, , id, choice] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);

    if (choice !== 'a' && choice !== 'b') return;

    // The session lives on the command module (same process).
    let wyr;
    try {
      wyr = require('../commands/games/wyr');
    } catch {
      return;
    }
    const session = wyr.sessions?.get(id);
    if (!session) {
      await interaction.reply(buildErrorNotice(lang, 'errors.generic', { ephemeral: true })).catch(() => {});
      return;
    }

    voteWyr(session, interaction.user.id, choice);
    await interaction.update({ components: [wyr.buildCard(session, lang, id)] }).catch(() => {});
  },
};
