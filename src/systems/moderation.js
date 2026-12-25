'use strict';

const { createCase } = require('../database/modcases');
const { getLogsConfig } = require('../database/logs');
const { baseContainer, separator, textDisplay, v2Payload } = require('../ui/components');
const { COLORS, ICONS } = require('../ui/theme');

function recordCase(guild, action, target, moderator, reason) {
  return createCase(guild.id, action, target.id, moderator.id, reason || null);
}

/** Sends a moderation case to the configured log channel when enabled. */
async function sendModLog(guild, modCase) {
  const config = getLogsConfig(guild.id);
  if (!config.channel_id || !config.events.includes('modAction')) return;

  const channel = guild.channels.cache.get(config.channel_id);
  if (!channel?.isTextBased()) return;

  const container = baseContainer(COLORS.danger)
    .addTextDisplayComponents(
      textDisplay(`## ${ICONS.shield} Case #${modCase.case_number} · ${modCase.action}`)
    )
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      textDisplay(
        [
          `**Target** · <@${modCase.target_id}> (\`${modCase.target_id}\`)`,
          `**Moderator** · <@${modCase.moderator_id}>`,
          `**Reason** · ${modCase.reason || '-'}`,
          `**Time** · <t:${Math.floor(Date.now() / 1000)}:F>`,
        ].join('\n')
      )
    );

  await channel.send(v2Payload(container)).catch(() => {});
}

module.exports = { recordCase, sendModLog };
