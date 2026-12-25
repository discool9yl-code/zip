'use strict';

const { Events } = require('discord.js');
const { sendLog } = require('../systems/logging');

module.exports = {
  name: Events.GuildBanRemove,

  async execute(ban) {
    await sendLog(ban.guild, 'banRemove', 'Member unbanned', [
      `**User** · ${ban.user.tag} · \`${ban.user.id}\``,
    ]);
  },
};
