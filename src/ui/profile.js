'use strict';

const { SectionBuilder, ThumbnailBuilder } = require('discord.js');
const { t } = require('../i18n');
const { getRank } = require('../database/levels');
const { getProfileDecor } = require('../database/customization');
const { listAchievements } = require('../systems/achievements');
const { ensureCurrentSeason, getSeasonView } = require('../database/seasons');
const { getEmoji } = require('../brand');
const { COLORS, ICONS } = require('./theme');
const { baseContainer, button, buttonRow, separator, textDisplay } = require('./components');

function languageLabel(lang) {
  return lang === 'ar' ? t(lang, 'language.optionArabic') : t(lang, 'language.optionEnglish');
}

/**
 * Builds the LOAYX profile card as a Components V2 container.
 * Only real stored data is displayed, styled by the user's cosmetics.
 */
function buildProfileView({ user, record, lang }) {
  const memberSince = Math.floor(new Date(record.created_at).getTime() / 1000);
  const rank = getRank(user.id);
  const decor = getProfileDecor(user.id);
  const badges = listAchievements(user.id).filter((entry) => entry.unlocked).length;
  const season = ensureCurrentSeason();
  const seasonView = getSeasonView(user.id, season.id);

  const header = new SectionBuilder()
    .addTextDisplayComponents(
      textDisplay(
        `## ${decor.frame.prefix}${user.username}${decor.frame.suffix}\n` +
          (record.title ? `*${record.title}*\n` : '') +
          `-# LOAYX · ${t(lang, 'brand.tagline')}`
      )
    )
    .setThumbnailAccessory(
      new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 256, extension: 'png' }))
    );

  if (record.bio) header.addTextDisplayComponents(textDisplay(`> ${record.bio}`));

  const details = textDisplay(
    [
      decor.background.banner ? `${decor.background.banner}` : null,
      `${getEmoji('level')} **${t(lang, 'profile.level')}** · ${rank.level} · ${getEmoji('xp')} ${rank.xp} ${t(lang, 'profile.xp')}`,
      `${getEmoji('season')} **${t(lang, 'profile.seasonLevel')}** · ${seasonView.level} · ${seasonView.xp} ✦`,
      `${getEmoji('achievement')} **${t(lang, 'profile.achievements')}** · ${badges}`,
      `${getEmoji('star')} **${t(lang, 'profile.reputation')}** · ${record.reputation}`,
      `${getEmoji('wallet')} **${t(lang, 'economy.wallet')}** · ${getEmoji('coins')} ${record.coins} · ${ICONS.bank} ${record.bank}`,
      `${ICONS.globe} **${t(lang, 'profile.language')}** · ${languageLabel(record.language)}`,
      `${ICONS.sparkle} **${t(lang, 'profile.memberSince')}** · <t:${memberSince}:D>`,
      `${ICONS.user} **${t(lang, 'profile.userId')}** · \`${user.id}\``,
    ]
      .filter(Boolean)
      .join('\n')
  );

  const row = buttonRow([
    button({
      id: `profile:refresh:${user.id}`,
      label: t(lang, 'profile.refresh'),
      emoji: ICONS.refresh,
    }),
  ]);

  return baseContainer(decor.theme.color || COLORS.neon)
    .addSectionComponents(header)
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(details)
    .addSeparatorComponents(separator({ large: true }))
    .addActionRowComponents(row);
}

module.exports = { buildProfileView };
