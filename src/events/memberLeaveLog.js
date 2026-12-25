'use strict';

const { Events } = require('discord.js');
const { sendLog } = require('../systems/logging');

module.exports = {
  name: Events.GuildMemberRemove,

  async execute(member) {
    await sendLog(member.guild, 'memberLeave', 'Member left', [
      `**User** · ${member.user.tag} · \`${member.id}\``,
      `**Joined** · ${member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : '-'}`,
    ]);
  },
};
