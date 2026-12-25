'use strict';

const { Events } = require('discord.js');
const { sendLog } = require('../systems/logging');

module.exports = {
  name: Events.GuildBanAdd,

  async execute(ban) {
    await sendLog(ban.guild, 'banAdd', 'Member banned', [
      `**User** · ${ban.user.tag} · \`${ban.user.id}\``,
      `**Reason** · ${ban.reason || '-'}`,
    ]);
  },
};
