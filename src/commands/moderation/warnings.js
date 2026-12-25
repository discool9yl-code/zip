'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { resolveUser } = require('../../utils/targets');
const { listWarnings, countWarnings } = require('../../database/warnings');
const { t } = require('../../i18n');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { COLORS, ICONS } = require('../../ui/theme');

module.exports = {
  name: 'warnings',
  aliases: ['warns'],
  category: 'moderation',
  description: 'Show the warnings of a member',

  async execute(message, args) {
    const lang = resolveLang(message.author.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ModerateMembers, lang)))
      return;

    const target = await resolveUser(message, args[0]);
    if (!target) return message.reply(buildErrorNotice(lang, 'mod.targetNotFound'));

    const total = countWarnings(message.guild.id, target.id);
    if (total === 0) {
      return message.reply(
        buildNotice({
          title: `${ICONS.shield} ${t(lang, 'mod.warningsTitle')}`,
          message: t(lang, 'mod.warningsEmpty', { user: target.tag }),
        })
      );
    }

    const lines = listWarnings(message.guild.id, target.id)
      .map((warning, index) => `${index + 1}. ${warning.reason || '-'}`)
      .join('\n');

    const image = await renderInfoCard({
      lang,
      title: t(lang, 'mod.warningsTitle'),
      subtitle: target.tag,
      badge: String(total),
      rows: listWarnings(message.guild.id, target.id).slice(0, 10).map((warning, index) => ({
        label: `#${index + 1}`,
        value: warning.reason || '-',
      })),
      accent: '#F59E0B',
      footer: t(lang, 'brand.footer'),
    });
    if (image) return message.reply(imagePayload(image, 'loayx-warnings.png'));

    await message.reply(
      buildNotice({
        title: `${ICONS.shield} ${t(lang, 'mod.warningsTitle')}`,
        media: { type: 'banner', name: 'moderation' },
        message: t(lang, 'mod.warningsList', { user: target.tag, count: total }) + '\n' + lines,
        color: COLORS.warning,
      })
    );
  },
};
