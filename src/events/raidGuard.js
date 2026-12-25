'use strict';

const { Events } = require('discord.js');
const { getProtection } = require('../database/protection');
const { registerJoin, notifySecurity } = require('../systems/protection');
const { logger } = require('../utils/logger');

module.exports = {
  name: Events.GuildMemberAdd,

  async execute(member) {
    const settings = getProtection(member.guild.id);

    if (settings.antibot && member.user.bot) {
      const kicked = await member.kick('Anti-bot protection').then(() => true).catch(() => false);
      await notifySecurity(member.guild, 'botJoin', `${member.user.tag} (${member.id}) · ${kicked ? 'kicked' : 'kick failed'}`);
      return;
    }

    if (!settings.antiraid) return;

    const joins = registerJoin(member.guild.id);
    if (joins <= settings.raid_threshold) return;

    const kicked = await member
      .kick('Anti-raid protection')
      .then(() => true)
      .catch((error) => {
        logger.warn(`Anti-raid kick failed: ${error.message}`);
        return false;
      });

    await notifySecurity(
      member.guild,
      'raid',
      `${joins} joins/min · ${member.user.tag} · ${kicked ? 'kicked' : 'kick failed'}`
    );
  },
};
