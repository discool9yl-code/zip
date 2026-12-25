'use strict';

const { Events } = require('discord.js');
const { trackLeave } = require('../database/analytics');

module.exports = {
  name: Events.GuildMemberRemove,

  async execute(member) {
    trackLeave(member.guild.id);
  },
};
