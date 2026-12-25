'use strict';

/** Giveaway dashboard: list, end and reroll active giveaways. */

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../utils/lang');
const { getGiveaway, listGiveaways, endGiveaway, pickWinners, countEntries } = require('../database/giveaways');
const { renderInfoCard, imagePayload } = require('../ui/image');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../ui/components');
const { buildErrorNotice } = require('../ui/notice');
const { COLORS } = require('../ui/theme');
const { attachBrandMedia, getEmoji } = require('../brand');
const { t } = require('../i18n');

const ar = (lang, a, b) => (lang === 'ar' ? a : b);

function isManager(interaction) {
  return interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageGuild)
    ?? interaction.member?.permissions?.has(PermissionsBitField.Flags.ManageGuild)
    ?? false;
}

function active(guildId) {
  return listGiveaways(guildId, 10).filter((entry) => !entry.ended);
}

function card(lang, title, lines, rows = []) {
  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('gift')} ${title}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(lines || ar(lang, 'لا يوجد شيء.', 'Nothing here.')));
  for (const row of rows) container.addActionRowComponents(row);
  const files = attachBrandMedia(container, 'banner', 'giveaway');
  return v2Payload(container, { files });
}

module.exports = {
  id: 'giveawayhub',

  async execute(interaction) {
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const [, action, id] = interaction.customId.split(':');
    const guildId = interaction.guildId;

    if (action === 'list') {
      const list = active(guildId);
      const lines = list.length
        ? list.map((g) => `${getEmoji('gift')} **#${g.id}** · ${g.prize} · ${getEmoji('participants')} ${countEntries(g.id)} · ${getEmoji('winner')} ${g.winners}`).join('\n')
        : ar(lang, 'لا توجد سحوبات نشطة.', 'No active giveaways.');
      await interaction.reply(card(lang, t(lang, 'server.giveawayTitle') ?? 'Giveaway', lines));
      return;
    }

    if (action === 'manage') {
      if (!isManager(interaction)) {
        await interaction.reply(buildErrorNotice(lang, 'errors.missingPermissions', { ephemeral: true }));
        return;
      }
      const list = active(guildId);
      const rows = list.slice(0, 4).map((g) =>
        buttonRow([
          button({ id: `giveawayhub:end:${g.id}`, label: `${g.id} · ${ar(lang, 'إنهاء', 'End')}`, style: 4, emoji: getEmoji('stop') }),
          button({ id: `giveawayhub:reroll:${g.id}`, label: `${g.id} · ${ar(lang, 'إعادة سحب', 'Reroll')}`, style: 2, emoji: getEmoji('winner') }),
        ])
      );
      await interaction.reply(card(lang, t(lang, 'server.giveawayTitle') ?? 'Giveaway', list.length ? ar(lang, 'اختر سحباً لإدارته:', 'Pick a giveaway:') : ar(lang, 'لا توجد سحوبات نشطة.', 'No active giveaways.'), rows));
      return;
    }

    if (action === 'end' || action === 'reroll') {
      if (!isManager(interaction)) {
        await interaction.reply(buildErrorNotice(lang, 'errors.missingPermissions', { ephemeral: true }));
        return;
      }
      const giveaway = getGiveaway(Number(id));
      if (!giveaway) {
        await interaction.reply(buildErrorNotice(lang, 'server.giveawayEnded', { ephemeral: true }));
        return;
      }
      if (action === 'end') endGiveaway(giveaway.id);
      const winners = pickWinners(giveaway.id) ?? [];
      const names = Array.isArray(winners) ? winners : (winners?.winners ?? []);
      const lines = names.length
        ? names.map((w) => `<@${w.userId ?? w.user_id ?? w}>`).join(' · ')
        : ar(lang, 'لم يشارك أحد.', 'Nobody entered.');
      const image = await renderInfoCard({
        lang,
        title: ar(lang, 'نتيجة السحب', 'Giveaway result'),
        subtitle: giveaway.prize,
        badge: '#' + giveaway.id,
        rows: [
          { label: ar(lang, 'الجائزة', 'Prize'), value: giveaway.prize },
          { label: ar(lang, 'الفائزون', 'Winners'), value: lines },
          { label: ar(lang, 'المشاركون', 'Entries'), value: String(countEntries(giveaway.id)) },
        ],
        footer: t(lang, 'brand.footer'),
      });
      if (image) {
        await interaction.reply(imagePayload(image, 'loayx-giveaway-result.png'));
      } else {
        await interaction.reply(card(lang, ar(lang, 'نتيجة السحب', 'Giveaway result'), `${getEmoji('winner')} ${lines}`));
      }
      return;
    }

    await interaction.reply(buildErrorNotice(lang, 'errors.generic', { ephemeral: true }));
  },
};
