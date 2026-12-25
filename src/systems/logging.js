'use strict';

const { getLogsConfig } = require('../database/logs');
const { baseContainer, separator, textDisplay, v2Payload } = require('../ui/components');
const { COLORS, ICONS } = require('../ui/theme');
const { getEmoji } = require('../brand');

/**
 * Sends a Components V2 log card when the event is enabled
 * and a log channel is configured.
 */
async function sendLog(guild, event, title, lines, color = COLORS.neon) {
  if (!guild) return;

  const config = getLogsConfig(guild.id);
  if (!config.channel_id || !config.events.includes(event)) return;

  const channel = guild.channels.cache.get(config.channel_id);
  if (!channel?.isTextBased()) return;

  const container = baseContainer(color)
    .addTextDisplayComponents(textDisplay(`## ${ICONS.book} ${title}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(lines.join('\n')));

  await channel.send(v2Payload(container)).catch(() => {});
}

const TICKET_ACTION_EMOJI = {
  open: 'ticket', close: 'ban', rename: 'preferences',
  add: 'friends', remove: 'offline', help: 'correct', admin: 'moderator',
};

/** Logs one ticket event through the existing Logs system (V2 card). */
function logTicket(guild, { action, actorId, ownerId, ticketId, channelId, details = {} }) {
  const detail = Object.entries(details)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${key}: ${value}`)
    .join(' · ');
  const lines = [
    `**Action** · ${action}`,
    `**By** · <@${actorId}>`,
    `**Owner** · <@${ownerId}>`,
    `**Ticket** · #${ticketId ?? '-'} · <#${channelId}>`,
    detail ? `**Details** · ${detail}` : null,
  ].filter(Boolean);
  return sendLog(guild, 'ticket', `${getEmoji(TICKET_ACTION_EMOJI[action] ?? 'ticket')} Ticket ${action}`, lines);
}

module.exports = { sendLog, logTicket };
