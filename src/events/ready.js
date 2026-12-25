'use strict';

const { ActivityType, Events } = require('discord.js');
const { logger } = require('../utils/logger');

module.exports = {
  name: Events.ClientReady,
  once: true,

  execute(client) {
    logger.info(`LOAYX is online as ${client.user.tag} (${client.guilds.cache.size} server(s))`);
    client.user.setPresence({
      status: 'online',
      activities: [{ name: 'LOAY DEV', type: ActivityType.Custom }],
    });

    // Recover temp voice rooms after a restart: drop empty ones, refresh live panels.
    setTimeout(async () => {
      try {
        const tempvoiceDb = require('../database/tempvoice');
        const guildIds = new Set();
        // listTempChannels is per-guild; gather from cached guilds.
        for (const guild of client.guilds.cache.values()) guildIds.add(guild.id);
        for (const guildId of guildIds) {
          for (const record of tempvoiceDb.listTempChannels(guildId)) {
            const guild = client.guilds.cache.get(guildId);
            const channel = guild?.channels.cache.get(record.channel_id);
            if (!channel) { tempvoiceDb.unregisterTempChannel(record.channel_id); continue; }
            if (channel.members.size === 0) {
              tempvoiceDb.clearTrusted(record.channel_id);
              tempvoiceDb.unregisterTempChannel(record.channel_id);
              await channel.delete('LOAYX temp voice: empty after restart').catch(() => {});
              continue;
            }
            const { refreshPanel } = require('../systems/tempvoice');
            const owner = channel.members.get(record.owner_id) ?? [...channel.members.values()][0];
            const { resolveLang } = require('../utils/lang');
            await refreshPanel(channel, resolveLang(owner?.id ?? '0', guildId)).catch(() => {});
          }
        }
      } catch (error) {
        logger.warn(`TempVoice recovery failed: ${error.message}`);
      }
    }, 6000).unref?.();

    // Rejoin dedicated music channels and repost their live panels.
    const { joinAllDedicated } = require('../music/dedicated');
    setTimeout(() => joinAllDedicated(client).catch(() => {}), 3000).unref?.();
  },
};
