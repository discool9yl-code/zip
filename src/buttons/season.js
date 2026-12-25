'use strict';

const { resolveLang } = require('../utils/lang');
const {
  ensureCurrentSeason,
  getSeasonView,
  getClaimedLevels,
  claimSeasonReward,
  getSeasonLeaderboard,
  getUserSeasonPosition,
  listPastSeasons,
} = require('../database/seasons');
const {
  buildSeasonCard,
  buildSeasonRewards,
  buildSeasonRank,
  buildSeasonArchive,
} = require('../ui/rpg');
const { buildErrorNotice } = require('../ui/notice');

module.exports = {
  id: 'season',

  async execute(interaction) {
    const [, ownerId, action, extra] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);

    if (interaction.user.id !== ownerId) {
      await interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
      return;
    }

    const season = ensureCurrentSeason();
    const userId = interaction.user.id;
    let notice = null;

    if (action === 'claim') {
      const result = claimSeasonReward(userId, Number(extra));
      notice = result.ok
        ? { key: 'season.claimed', color: 0x22c55e, vars: { level: Number(extra) } }
        : { key: `season.claim_${result.reason}`, color: 0xef4444, vars: { level: Number(extra) } };
    }

    const view = getSeasonView(userId, season.id);
    const claimed = getClaimedLevels(userId, season.id);

    let card;
    if (action === 'rewards' || action === 'claim') {
      card = buildSeasonRewards({ view, lang, userId, claimed, notice });
    } else if (action === 'rank') {
      card = buildSeasonRank({
        rows: getSeasonLeaderboard(season.id, 10),
        lang,
        position: getUserSeasonPosition(userId, season.id),
      });
    } else if (action === 'archive') {
      card = buildSeasonArchive({ seasons: listPastSeasons(), lang });
    } else {
      card = buildSeasonCard({ view, lang, userId, claimed });
    }

    await interaction.update({ components: [card] });
  },
};
