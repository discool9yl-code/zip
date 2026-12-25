'use strict';

const { resolveLang } = require('../../utils/lang');
const { giveReputation } = require('../../database/reputation');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'rep',
  aliases: ['vouch'],
  category: 'social',
  description: 'Give a reputation point to a user (once per day)',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const target = message.mentions.users.first();
    if (!target) return message.reply(buildErrorNotice(lang, 'economy.targetMissing'));

    const result = giveReputation(message.author.id, target.id);

    if (!result.ok) {
      if (result.reason === 'self') {
        return message.reply(buildErrorNotice(lang, 'reputation.self'));
      }
      const hours = Math.ceil(result.remaining / 3_600_000);
      return message.reply(
        buildErrorNotice(lang, 'reputation.cooldown', { vars: { hours } })
      );
    }

    await message.reply(
      buildNotice({
        title: `${ICONS.diamond} ${t(lang, 'reputation.givenTitle')}`,
        message: t(lang, 'reputation.given', {
          user: target.username,
          reputation: result.reputation,
        }),
        color: COLORS.success,
      })
    );
    require('../../systems/missions').trackActivity(message.author.id, 'rep', 1);
  },
};
