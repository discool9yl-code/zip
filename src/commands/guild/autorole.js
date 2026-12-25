'use strict';

const { PermissionsBitField, ButtonStyle } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const {
  addAutoRole,
  removeAutoRole,
  listAutoRoles,
  addSelfRole,
  removeSelfRole,
  listSelfRoles,
} = require('../../database/roles');
const { buildNotice } = require('../../ui/notice');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'autorole',
  aliases: ['رتب_تلقائية'],
  category: 'guild',
  description: 'Manage automatic roles and button self-roles',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return;
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageRoles, lang))) return;

    const action = (args[0] || '').toLowerCase();
    const role = message.mentions.roles.first();

    if (action === 'add' && role) addAutoRole(message.guild.id, role.id);
    else if (action === 'remove' && role) removeAutoRole(message.guild.id, role.id);
    else if (action === 'self' && role) addSelfRole(message.guild.id, role.id, role.name);
    else if (action === 'unself' && role) removeSelfRole(message.guild.id, role.id);
    else if (action === 'panel') {
      const selfRoles = listSelfRoles(message.guild.id);
      if (!selfRoles.length) {
        return message.reply(buildNotice({ title: ICONS.settings, message: t(lang, 'server.noSelfRoles'), color: COLORS.warning }));
      }

      const container = baseContainer(COLORS.neon)
        .addTextDisplayComponents(textDisplay(`## ${ICONS.crown} ${t(lang, 'server.selfRolesTitle')}`))
        .addSeparatorComponents(separator())
        .addTextDisplayComponents(textDisplay(t(lang, 'server.selfRolesText')));

      const buttons = selfRoles.slice(0, 10).map((entry) =>
        button({ id: `selfrole:toggle:${entry.role_id}`, label: entry.label || entry.role_id, style: ButtonStyle.Secondary })
      );
      for (let index = 0; index < buttons.length; index += 5) {
        container.addActionRowComponents(buttonRow(buttons.slice(index, index + 5)));
      }
      return message.channel.send(v2Payload(container));
    }

    const autoRoles = listAutoRoles(message.guild.id);
    await message.reply(
      buildNotice({
        title: `${ICONS.crown} ${t(lang, 'server.autoroleTitle')}`,
        message: [
          `**${t(lang, 'server.autoRoles')}** · ${autoRoles.length ? autoRoles.map((id) => `<@&${id}>`).join(', ') : '-'}`,
          '',
          t(lang, 'server.autoroleUsage'),
        ].join('\n'),
        color: COLORS.neon,
      })
    );
  },
};
