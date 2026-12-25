'use strict';

const { SectionBuilder, ThumbnailBuilder } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { getStats } = require('../../database/profile');
const { getEconomyStats } = require('../../database/gameStats');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { baseContainer, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'stats',
  category: 'profile',
  description: 'Show activity statistics of a user',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const target = message.mentions.users.first() ?? message.author;
    const stats = getStats(target.id);
    const economyStats = getEconomyStats(target.id);
    const line = (v) => (v >= 0 ? '+' : '') + v;

    const image = await renderInfoCard({
      lang,
      title: t(lang, 'profile.statsTitle'),
      subtitle: target.username,
      badge: `LV ${stats.level}`,
      rows: [
        { label: t(lang, 'levels.level'), value: `${stats.level} · ${stats.xp} XP` },
        { label: t(lang, 'profile.messages'), value: String(stats.message_count) },
        { label: t(lang, 'economy.wallet'), value: String(stats.coins) },
        { label: t(lang, 'economy.bank'), value: String(stats.bank) },
        { label: lang === 'ar' ? 'الخزنة' : 'Vault', value: String(economyStats.vault) },
        { label: 'Blackjack', value: `${line(economyStats.blackjackNet)} · ${economyStats.blackjackRounds}` },
        { label: 'Roulette', value: `${line(economyStats.rouletteNet)} · ${economyStats.rouletteRounds}` },
        { label: lang === 'ar' ? 'سرقات' : 'Heists', value: `${economyStats.heistWins}/${economyStats.heistAttempts} · ${line(economyStats.stolen)}` },
        { label: t(lang, 'profile.reputation'), value: String(stats.reputation) },
        { label: t(lang, 'profile.friends'), value: String(stats.friends) },
        { label: t(lang, 'profile.achievements'), value: String(stats.achievements) },
        { label: t(lang, 'profile.memberSince'), value: new Date(stats.created_at).toISOString().slice(0, 10) },
      ],
      footer: t(lang, 'brand.footer'),
    });
    if (image) return message.reply(imagePayload(image, 'loayx-stats.png'));

    const header = new SectionBuilder()
      .addTextDisplayComponents(
        textDisplay(`## ${ICONS.diamond} ${t(lang, 'profile.statsTitle')}\n${target.username}`)
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(target.displayAvatarURL({ size: 256, extension: 'png' }))
      );

    const container = baseContainer(COLORS.neon)
      .addSectionComponents(header)
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(
        textDisplay(
          [
            `${ICONS.sparkle} **${t(lang, 'levels.level')}** · ${stats.level} (${stats.xp} XP)`,
            `${ICONS.dot} **${t(lang, 'profile.messages')}** · ${stats.message_count}`,
            `${ICONS.coin} **${t(lang, 'economy.wallet')}** · ${stats.coins}`,
            `${ICONS.bank} **${t(lang, 'economy.bank')}** · ${stats.bank}`,
            `${ICONS.diamond} **${t(lang, 'profile.reputation')}** · ${stats.reputation}`,
            `${ICONS.user} **${t(lang, 'profile.friends')}** · ${stats.friends}`,
            `${ICONS.crown} **${t(lang, 'profile.achievements')}** · ${stats.achievements}`,
            '',
            `${ICONS.sparkle} **${t(lang, 'profile.memberSince')}** · <t:${Math.floor(
              new Date(stats.created_at).getTime() / 1000
            )}:D>`,
          ].join('\n')
        )
      );

    await message.reply(v2Payload(container));
  },
};
