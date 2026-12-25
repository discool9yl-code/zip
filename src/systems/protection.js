'use strict';

const { getLogsConfig } = require('../database/logs');
const { addSecurityEvent } = require('../database/protection');
const { baseContainer, separator, textDisplay, v2Payload } = require('../ui/components');
const { COLORS, ICONS } = require('../ui/theme');

const spamTracker = new Map();
const raidTracker = new Map();

const SPAM_WINDOW_MS = 5000;
const SPAM_THRESHOLD = 6;
const RAID_WINDOW_MS = 60_000;

function prune(map, max) {
  if (map.size <= max) return;
  for (const [key, value] of map) {
    const last = Array.isArray(value) ? value[value.length - 1] : value;
    if (!last || Date.now() - last > 120_000) map.delete(key);
  }
}

/** Returns true when a user is flooding messages. */
function checkSpam(guildId, userId) {
  const key = `${guildId}:${userId}`;
  const now = Date.now();
  const list = (spamTracker.get(key) ?? []).filter((time) => now - time < SPAM_WINDOW_MS);
  list.push(now);
  spamTracker.set(key, list);
  prune(spamTracker, 10000);
  return list.length >= SPAM_THRESHOLD;
}

/** Returns the number of joins in the last minute. */
function registerJoin(guildId) {
  const now = Date.now();
  const list = (raidTracker.get(guildId) ?? []).filter((time) => now - time < RAID_WINDOW_MS);
  list.push(now);
  raidTracker.set(guildId, list);
  prune(raidTracker, 1000);
  return list.length;
}

async function notifySecurity(guild, kind, detail) {
  addSecurityEvent(guild.id, kind, detail);

  const config = getLogsConfig(guild.id);
  if (!config.channel_id || !config.events.includes('security')) return;

  const channel = guild.channels.cache.get(config.channel_id);
  if (!channel?.isTextBased()) return;

  const container = baseContainer(COLORS.danger)
    .addTextDisplayComponents(textDisplay(`## ${ICONS.shield} Security event`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      textDisplay(
        [
          `**Type** · ${kind}`,
          `**Detail** · ${detail}`,
          `**Time** · <t:${Math.floor(Date.now() / 1000)}:F>`,
        ].join('\n')
      )
    );

  await channel.send(v2Payload(container)).catch(() => {});
}

module.exports = { checkSpam, registerJoin, notifySecurity };
