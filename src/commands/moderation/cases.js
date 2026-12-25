'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { resolveUser } = require('../../utils/targets');
const { listCases } = require('../../database/modcases');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'cases',
  aliases: ['history', 'modhistory'],
  category: 'moderation',
  description: 'Show the moderation history of a user',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ModerateMembers, lang))) return;

    const target = await resolveUser(message, args[0]);
    if (!target) return message.reply(buildErrorNotice(lang, 'mod.targetNotFound'));

    const cases = listCases(message.guild.id, target.id, 10);

    if (cases.length) {
      const image = await renderInfoCard({
        lang,
        title: t(lang, 'mod.casesTitle', { user: target.tag }),
        subtitle: target.username,
        badge: `#${cases.length}`,
        rows: cases.map((entry) => ({
          label: `#${entry.case_number} · ${entry.action}`,
          value: entry.reason || '-',
        })),
        footer: t(lang, 'brand.footer'),
      });
      if (image) return message.reply(imagePayload(image, 'loayx-cases.png'));
    }

    const lines = cases.length
      ? cases
          .map(
            (entry) =>
              `**#${entry.case_number}** · ${entry.action} · ${
                entry.reason || '-'
              } · <t:${Math.floor(new Date(entry.created_at.replace(' ', 'T') + 'Z').getTime() / 1000)}:R>`
          )
          .join('\n')
      : t(lang, 'mod.noCases');

    await message.reply(
      buildNotice({
        title: `${ICONS.shield} ${t(lang, 'mod.casesTitle', { user: target.tag })}`,
        media: { type: 'banner', name: 'moderation' },
        message: lines,
        color: COLORS.neon,
      })
    );
  },
};
