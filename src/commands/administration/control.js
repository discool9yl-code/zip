'use strict';
const { PermissionsBitField } = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { requirePermission } = require('../../utils/permissions');
const { v2Payload } = require('../../ui/components');

module.exports = {
  name: 'control',
  aliases: ['تحكم', 'لوحة-التحكم'],
  category: 'administration',
  description: 'Discord control panel: commands, names, design',
  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    if (!(await requirePermission(message, PermissionsBitField.Flags.ManageGuild, lang))) return;
    const { home } = require('../../buttons/control');
    await message.reply(v2Payload(home(message.guild.id)));
  },
};
