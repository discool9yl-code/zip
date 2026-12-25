'use strict';

const { Events } = require('discord.js');
const { sendLog } = require('../systems/logging');

module.exports = {
  name: Events.GuildMemberAdd,

  async execute(member) {
    await sendLog(member.guild, 'memberJoin', 'Member joined', [
      `**User** · <@${member.id}> · ${member.user.tag}`,
      `**Account created** · <t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`,
    ]);
  },
};
