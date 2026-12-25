'use strict';

const { Events } = require('discord.js');
const { listAutoRoles } = require('../database/roles');

module.exports = {
  name: Events.GuildMemberAdd,

  async execute(member) {
    const roles = listAutoRoles(member.guild.id);
    if (!roles.length) return;
    await member.roles.add(roles, 'Automatic roles').catch(() => {});
  },
};
