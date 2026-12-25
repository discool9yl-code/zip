'use strict';

const { Events } = require('discord.js');
const { config } = require('../config');
const { getUser } = require('../database/users');
const { resolveLang } = require('../utils/lang');
const { checkCooldown } = require('../utils/cooldowns');
const { buildErrorNotice } = require('../ui/notice');
const { getEmoji } = require('../brand');
const { COMMAND_IDENTITY } = require('../brand/catalog');
const { logger } = require('../utils/logger');

const seenInteractions = new Set();

// Only unambiguous namespaces are mapped to a command; anything else is left alone.
const NAMESPACE_COMMAND = {
  bank: 'bank', ticket: 'ticket', help: 'help', xo: 'xo', xoinvite: 'xo',
  giveaway: 'giveaway', giveawayhub: 'giveaway', season: 'season', theme: 'theme',
  customize: 'customize', profile: 'profile', suggest: 'suggest',
};

/**
 * Prefixes the identity emoji of the originating command to the first Text
 * Display of an interaction response. Interactions that cannot be tied to a
 * single command keep their original design. Applied per interaction object,
 * so it never leaks into another interaction.
 */
function withInteractionIdentity(interaction) {
  const namespace = String(interaction.customId ?? '').split(':')[0];
  const commandName = NAMESPACE_COMMAND[namespace];
  const identity = commandName ? COMMAND_IDENTITY[commandName] : null;
  if (!identity) return false;
  const glyph = getEmoji(identity.emoji);

  const decorate = (payload) => {
    if (!payload || typeof payload !== 'object' || !payload.components) return payload;
    const visit = (component) => {
      const data = component?.data ?? component;
      if (!data) return false;
      if ((data.type ?? component.type) === 10) {
        if (!String(data.content).startsWith(glyph)) data.content = `${glyph} ${data.content}`;
        return true;
      }
      for (const child of data.components ?? component.components ?? []) if (visit(child)) return true;
      return false;
    };
    for (const component of payload.components) if (visit(component)) break;
    return payload;
  };

  for (const name of ['reply', 'editReply', 'followUp', 'update']) {
    if (typeof interaction[name] !== 'function') continue;
    const original = interaction[name].bind(interaction);
    interaction[name] = (payload, ...rest) => original(decorate(payload), ...rest);
  }
  return true;
}

module.exports = {
  withInteractionIdentity,
  name: Events.InteractionCreate,

  async execute(interaction, client) {
    const custom = require('../database/custom');
    const accent = interaction.guildId ? custom.get(interaction.guildId, 'setting', 'accent') : null;
    const { context } = require('../utils/context');
    return context.run({ accent: accent ? Number(accent) : null }, () => this.handle(interaction, client));
  },

  async handle(interaction, client) {
    // Guard against Discord re-sending the same interaction.
    if (seenInteractions.has(interaction.id)) return;
    seenInteractions.add(interaction.id);
    if (seenInteractions.size > 5000) seenInteractions.clear();
    withInteractionIdentity(interaction);

    try {
      if (interaction.isButton()) {
        const [namespace] = interaction.customId.split(':');
        const handler = client.buttons.get(namespace);
        if (!handler) return;

        const remaining = checkCooldown(`button:${interaction.user.id}:${namespace}`, 1500);
        if (remaining > 0 && namespace !== 'control') {
          const lang = resolveLang(interaction.user.id);
          await interaction.reply(
            buildErrorNotice(lang, 'errors.cooldown', {
              ephemeral: true,
              vars: { seconds: remaining },
            })
          );
          return;
        }

        await handler.execute(interaction, client);
      } else if (interaction.isModalSubmit() || interaction.isStringSelectMenu() || interaction.isChannelSelectMenu() || interaction.isUserSelectMenu()) {
        const [namespace] = interaction.customId.split(':');
        const handler = client.buttons.get(namespace);
        if (handler) await handler.execute(interaction, client);
      }
    } catch (error) {
      // Expired/unknown interactions cannot be answered anymore.
      if (error.code === 10062 || error.code === 40060) {
        logger.warn(`Interaction expired before it could be answered: ${error.message}`);
        return;
      }

      logger.error(`Interaction failed: ${error.stack || error}`);

      const lang = getUser(interaction.user?.id)?.language || config.defaultLanguage;
      const payload = buildErrorNotice(lang, 'errors.generic', { ephemeral: true });

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(payload).catch(() => {});
      } else if (interaction.isRepliable()) {
        await interaction.reply(payload).catch(() => {});
      }
    }
  },
};
