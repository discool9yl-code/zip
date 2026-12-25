'use strict';

const { Events } = require('discord.js');
const { trackJoin } = require('../database/analytics');

module.exports = {
  name: Events.GuildMemberAdd,

  async execute(member) {
    trackJoin(member.guild.id);
  },
};
