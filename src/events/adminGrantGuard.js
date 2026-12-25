'use strict';

const { Events, AuditLogEvent, PermissionsBitField } = require('discord.js');
const { getProtection } = require('../database/protection');
const { notifySecurity } = require('../systems/protection');

/**
 * Thailand-style admin-grant protection: when a non-owner grants a role
 * carrying Administrator/ManageGuild, the grant is reverted and logged.
 */
module.exports = {
  name: Events.GuildAuditLogEntryCreate,

  async execute(entry, guild) {
    try {
      if (entry.action !== AuditLogEvent.MemberRoleUpdate) return;
      const settings = getProtection(guild.id);
      if (!settings.admingrant_enabled) return;

      const executorId = entry.executorId;
      if (!executorId || executorId === guild.ownerId || executorId === guild.members.me?.id) return;

      const targetId = entry.targetId;
      const member = await guild.members.fetch(targetId).catch(() => null);
      if (!member) return;

      const before = new Set(entry.changes.find((c) => c.key === 'roles')?.old ?? []);
      const addedRoles = member.roles.cache.filter((role) => !before.has(role)).filter((r) => r.id !== guild.roles.everyone.id);
      const dangerous = [...addedRoles.values()].filter(
        (r) => r.permissions.has(PermissionsBitField.Flags.Administrator) || r.permissions.has(PermissionsBitField.Flags.ManageGuild)
      );
      if (!dangerous.length) return;

      for (const role of dangerous) await member.roles.remove(role.id, 'Admin-grant protection').catch(() => {});
      await notifySecurity(guild, 'adminGrant', `<@${executorId}> granted ${dangerous.map((r) => r.name).join(', ')} to <@${targetId}> — reverted`);
    } catch {}
  },
};
