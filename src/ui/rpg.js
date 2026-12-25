'use strict';

const { ButtonStyle } = require('discord.js');
const { t } = require('../i18n');
const { progressBar } = require('../database/levels');
const { SEASON_REWARDS, XP_PER_LEVEL, MAX_LEVEL } = require('../data/seasons');
const { getEmoji } = require('../brand');
const { COLORS } = require('./theme');
const { baseContainer, button, buttonRow, separator, textDisplay } = require('./components');

const PERIODS = ['daily', 'weekly', 'seasonal'];

function missionLine(mission, lang) {
  const bar = progressBar(Math.round((mission.progress / mission.target) * 100), 10);
  const mark = mission.claimed ? '✅' : mission.complete ? '🎁' : '⏳';
  return `${mark} **${t(lang, `missions.list.${mission.id}`)}**\n${bar} ${mission.progress}/${mission.target} · ${getEmoji('loayxcoin')} ${mission.reward.coins ?? 0}${mission.reward.xp ? ` · ✦ ${mission.reward.xp}` : ''}`;
}

function periodButtons(userId, current, lang) {
  return buttonRow(
    PERIODS.map((period) =>
      button({
        id: `missions:${userId}:${period}`,
        label: t(lang, `missions.${period}`),
        style: period === current ? ButtonStyle.Primary : ButtonStyle.Secondary,
      })
    )
  );
}

function buildMissionsCard({ missions, lang, period, userId }) {
  const done = missions.filter((mission) => mission.complete && !mission.claimed).length;

  return baseContainer(COLORS.neon)
    .addTextDisplayComponents(
      textDisplay(`## ${getEmoji('mission')} ${t(lang, 'missions.title')} · ${t(lang, `missions.${period}`)}`)
    )
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      textDisplay(missions.map((mission) => missionLine(mission, lang)).join('\n\n'))
    )
    .addSeparatorComponents(separator({ large: true }))
    .addTextDisplayComponents(
      textDisplay(done ? t(lang, 'missions.claimable', { count: done }) : t(lang, 'missions.none'))
    )
    .addActionRowComponents(periodButtons(userId, period, lang));
}

function buildMissionDetail({ mission, lang }) {
  const bar = progressBar(Math.round((mission.progress / mission.target) * 100), 12);
  return baseContainer(COLORS.neon)
    .addTextDisplayComponents(
      textDisplay(`## ${getEmoji('mission')} ${t(lang, `missions.list.${mission.id}`)}`)
    )
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      textDisplay(
        [
          `**${t(lang, 'missions.period')}** · ${t(lang, `missions.${mission.period}`)}`,
          `**${t(lang, 'missions.reward')}** · ${getEmoji('loayxcoin')} ${mission.reward.coins ?? 0}${mission.reward.xp ? ` · ✦ ${mission.reward.xp}` : ''}${mission.reward.item ? ` · 🎁 ${mission.reward.item}` : ''}`,
          '',
          `${bar} ${mission.progress}/${mission.target}`,
          mission.claimed ? `✅ ${t(lang, 'missions.claimed')}` : mission.complete ? `🎁 ${t(lang, 'missions.ready')}` : '',
        ].join('\n')
      )
    );
}

function buildSeasonCard({ view, lang, userId, claimed }) {
  const level = view.level;
  const bar = progressBar(view.percent, 12);

  return baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('season')} ${view.season.name} · ${t(lang, 'season.title')}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      textDisplay(
        [
          `**${t(lang, 'season.level')}** · ${level}/${MAX_LEVEL}`,
          `**${t(lang, 'season.xp')}** · ${view.xp}`,
          `${bar} ${view.percent}%`,
          level < MAX_LEVEL
            ? t(lang, 'season.toNext', { xp: view.nextLevelXp })
            : `🏆 ${t(lang, 'season.maxLevel')}`,
          `**${t(lang, 'season.rewardsClaimed')}** · ${claimed.size}/${SEASON_REWARDS.length}`,
        ].join('\n')
      )
    )
    .addActionRowComponents(
      buttonRow([
        button({ id: `season:${userId}:rewards`, label: t(lang, 'season.rewards'), style: ButtonStyle.Primary }),
        button({ id: `season:${userId}:rank`, label: t(lang, 'season.rank'), style: ButtonStyle.Secondary }),
        button({ id: `season:${userId}:archive`, label: t(lang, 'season.archive'), style: ButtonStyle.Secondary }),
      ])
    );
}

function buildSeasonRewards({ view, lang, userId, claimed, notice = null }) {
  const currentLevel = view.level;
  const lines = SEASON_REWARDS.map((reward) => {
    const state = claimed.has(reward.level) ? '✅' : reward.level <= currentLevel ? '🎁' : '🔒';
    const parts = [];
    if (reward.coins) parts.push(`${getEmoji('loayxcoin')} ${reward.coins}`);
    if (reward.xp) parts.push(`✦ ${reward.xp}`);
    if (reward.item) parts.push(`🎁 \`${reward.item}\``);
    return `${state} **Lv ${reward.level}** · ${parts.join(' · ')}`;
  }).join('\n');

  const nextClaimable = [...SEASON_REWARDS]
    .reverse()
    .find((reward) => reward.level <= currentLevel && !claimed.has(reward.level));

  const container = baseContainer(COLORS.purple)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('trophy')} ${t(lang, 'season.passTitle')}`));

  if (notice) {
    container.addTextDisplayComponents(
      textDisplay(`> ${t(lang, notice.key, notice.vars ?? {})}`)
    );
  }

  container
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(lines));

  const rows = [];
  if (nextClaimable) {
    rows.push(
      button({
        id: `season:${userId}:claim:${nextClaimable.level}`,
        label: t(lang, 'season.claimReward', { level: nextClaimable.level }),
        style: ButtonStyle.Success,
      })
    );
  }
  rows.push(
    button({ id: `season:${userId}:main`, label: t(lang, 'season.back'), style: ButtonStyle.Secondary })
  );
  container.addActionRowComponents(buttonRow(rows));

  return container;
}

function buildSeasonRank({ rows, lang, position }) {
  const lines = rows.length
    ? rows
        .map((row, index) => `${index + 1}. <@${row.user_id}> · ${row.xp} ✦`)
        .join('\n')
    : t(lang, 'season.noRank');

  return baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('rank')} ${t(lang, 'season.rankTitle')}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(lines))
    .addTextDisplayComponents(textDisplay(`**${t(lang, 'season.yourPosition')}** · #${position}`));
}

function buildSeasonArchive({ seasons, lang }) {
  const lines = seasons.length
    ? seasons
        .map(
          (season) =>
            `**${season.name}** · <t:${Math.floor(season.starts_at / 1000)}:d> → <t:${Math.floor(season.ends_at / 1000)}:d>`
        )
        .join('\n')
    : t(lang, 'season.noArchive');

  return baseContainer(COLORS.purple)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('season')} ${t(lang, 'season.archiveTitle')}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(lines))
    .addTextDisplayComponents(textDisplay(t(lang, 'season.archiveNote')));
}

function buildCollection({ items, lang }) {
  const groups = new Map();
  for (const item of items) {
    const kind = item.kind ?? 'title';
    if (!groups.has(kind)) groups.set(kind, []);
    groups.get(kind).push(item);
  }

  const lines = items.length
    ? [...groups.entries()]
        .map(
          ([kind, list]) =>
            `### ${t(lang, `collection.kinds.${kind}`)}\n` +
            list
              .map((item) => `• **${item.name_ar}** / ${item.name_en} · \`${item.item_id}\` × ${item.quantity}`)
              .join('\n')
        )
        .join('\n\n')
    : t(lang, 'collection.empty');

  return baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('inventory')} ${t(lang, 'collection.title')}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(lines))
    .addTextDisplayComponents(textDisplay(t(lang, 'collection.footer')));
}

function buildCustomize({ decor, lang, userId }) {
  const owned = decor.owned ?? {};
  const row = (slot, entries, current) =>
    entries.length
      ? [
          `### ${t(lang, `customize.${slot}`)}`,
          entries
            .map(
              (entry) =>
                `${entry.id === current ? '✅' : '▫️'} **${entry.name_ar}** / ${entry.name_en} · \`${entry.id}\``
            )
            .join('\n'),
        ].join('\n')
      : null;

  const blocks = [
    row('theme', owned.themes ?? [], decor.customization.theme_id),
    row('frame', owned.frames ?? [], decor.customization.frame_id),
    row('background', owned.backgrounds ?? [], decor.customization.background_id),
  ].filter(Boolean);

  return baseContainer(decor.theme.color)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('star')} ${t(lang, 'customize.title')}`))
    .addTextDisplayComponents(textDisplay(t(lang, 'customize.preview')))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      textDisplay(
        [
          decor.background.banner ? `${decor.background.banner}` : null,
          `## ${decor.frame.prefix}${message_author_placeholder(lang)}${decor.frame.suffix}`,
          `**${t(lang, 'customize.equipped')}** · ${decor.theme.name_ar} · ${decor.frame.name_ar} · ${decor.background.name_ar}`,
        ]
          .filter(Boolean)
          .join('\n')
      )
    )
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(blocks.join('\n\n') || t(lang, 'customize.none')))
    .addActionRowComponents(
      buttonRow([
        button({ id: `customize:${userId}:refresh`, label: t(lang, 'customize.refresh'), style: ButtonStyle.Secondary }),
      ])
    );
}

function message_author_placeholder(lang) {
  return t(lang, 'customize.namePlaceholder');
}

function buildThemePreview({ cosmetic, decor, lang, userId }) {
  return baseContainer(cosmetic.color ?? decor.theme.color)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('star')} ${t(lang, 'theme.previewTitle')}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      textDisplay(
        [
          `**${t(lang, 'theme.name')}** · ${cosmetic.name_ar} / ${cosmetic.name_en}`,
          `${getEmoji('gem')} **${t(lang, 'theme.rarity')}** · ${cosmetic.rarity}`,
          '',
          t(lang, 'theme.previewText'),
        ].join('\n')
      )
    )
    .addActionRowComponents(
      buttonRow([
        button({
          id: `theme:${userId}:apply:${cosmetic.id}`,
          label: t(lang, 'theme.apply'),
          style: 3,
        }),
        button({
          id: `theme:${userId}:cancel`,
          label: t(lang, 'theme.cancel'),
          style: 2,
        }),
      ])
    );
}

function buildBadges({ achievements, userRecord, lang }) {
  const unlocked = achievements.filter((entry) => entry.unlocked);
  const lines = achievements
    .map((entry) => `${entry.unlocked ? entry.icon : '▢'} ${entry.unlocked ? `**${t(lang, `achievements.list.${entry.id}`)}**` : `~~${t(lang, `achievements.list.${entry.id}`)}~~`}`)
    .join('\n');

  return baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('badge')} ${t(lang, 'badges.title')}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      textDisplay(
        [
          `**${t(lang, 'badges.equippedTitle')}** · ${userRecord.title ?? '-'}`,
          `**${t(lang, 'badges.unlocked')}** · ${unlocked.length}/${achievements.length}`,
          '',
          lines,
        ].join('\n')
      )
    );
}

module.exports = {
  PERIODS,
  buildMissionsCard,
  buildMissionDetail,
  buildSeasonCard,
  buildSeasonRewards,
  buildSeasonRank,
  buildSeasonArchive,
  buildCollection,
  buildCustomize,
  buildThemePreview,
  buildBadges,
};
