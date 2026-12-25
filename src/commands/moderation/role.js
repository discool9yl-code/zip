'use strict';

const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { resolveMember } = require('../../utils/targets');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'role',
  category: 'moderation',
  description: 'Add, remove or list roles of a member',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!message.guild) return message.reply(buildErrorNotice(lang, 'errors.guildOnly'));
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageRoles, lang))) return;

    const action = (args[0] || '').toLowerCase();
    const member = message.mentions.members.first();
    const role = message.mentions.roles.first();

    if (!member) return message.reply(buildErrorNotice(lang, 'mod.targetNotFound'));

    if (!action || action === 'list') {
      const roles = member.roles.cache
        .filter((entry) => entry.id !== message.guild.id)
        .map((entry) => `<@&${entry.id}>`)
        .join(', ') || '-';
      return message.reply(
        buildNotice({
          title: `${ICONS.shield} ${t(lang, 'mod.rolesTitle', { user: member.user.tag })}`,
          message: roles,
          color: COLORS.neon,
        })
      );
    }

    if (!['add', 'remove'].includes(action)) {
      return message.reply(buildErrorNotice(lang, 'mod.roleUsage'));
    }
    if (!role) return message.reply(buildErrorNotice(lang, 'mod.roleMissing'));

    const me = message.guild.members.me;
    if (role.position >= me.roles.highest.position) {
      return message.reply(buildErrorNotice(lang, 'mod.roleHierarchy'));
    }
    if (member.roles.highest.position >= me.roles.highest.position) {
      return message.reply(buildErrorNotice(lang, 'mod.notManageable'));
    }

    if (action === 'add') await member.roles.add(role);
    else await member.roles.remove(role);

    await message.reply(
      buildNotice({
        title: `${ICONS.shield} ${t(lang, 'mod.roleTitle')}`,
        message: t(lang, action === 'add' ? 'mod.roleAdded' : 'mod.roleRemoved', {
          role: role.name,
          user: member.user.tag,
        }),
        color: COLORS.success,
      })
    );
  },
};
