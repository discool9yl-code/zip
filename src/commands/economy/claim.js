'use strict';

const { resolveLang } = require('../../utils/lang');
const { claimAll } = require('../../database/missions');
const { ensureCurrentSeason } = require('../../database/seasons');
const { MISSION_PERIODS } = require('../../data/missions');
const { buildNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'claim',
  aliases: ['استلام', 'استلم'],
  category: 'economy',
  description: 'Claim rewards of all completed missions',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const season = ensureCurrentSeason();

    const claimed = MISSION_PERIODS.flatMap((period) =>
      claimAll(message.author.id, period, season.id).filter((result) => result.ok)
    );

    const lines = claimed.length
      ? claimed
          .map(
            (result) =>
              `✅ **${t(lang, `missions.list.${result.mission.id}`)}** · ${getEmoji('loayxcoin')} ${result.mission.reward.coins ?? 0}${
                result.mission.reward.xp ? ` · ✦ ${result.mission.reward.xp}` : ''
              }`
          )
          .join('\n')
      : t(lang, 'missions.nothingToClaim');

    await message.reply(
      buildNotice({
        title: `${ICONS.sparkle} ${t(lang, 'missions.claimTitle')}`,
        message: lines,
        color: claimed.length ? COLORS.success : COLORS.warning,
      })
    );
  },
};
