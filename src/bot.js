'use strict';

const path = require('node:path');
const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
const { loadCommands } = require('./handlers/commands');
const { loadButtons } = require('./handlers/buttons');
const { loadEvents } = require('./handlers/events');
const { ARABIC_ALIASES } = require('./i18n/aliases');

/**
 * Creates the Discord client and loads commands, buttons and events.
 * The bot only needs the Guilds intent for slash commands.
 */
function createBot() {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.GuildMembers,
      // Required for prefix commands - enable "Message Content Intent"
      // in the Discord Developer Portal > Bot section.
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.GuildMessageReactions,
      GatewayIntentBits.GuildVoiceStates,
    ],
    partials: [Partials.Message, Partials.Channel, Partials.GuildMember, Partials.User],
  });

  client.commands = new Collection();
  client.aliases = new Collection();
  client.buttons = new Collection();

  for (const [name, command] of loadCommands(path.join(__dirname, 'commands'))) {
    client.commands.set(name, command);
    for (const alias of command.aliases ?? []) client.aliases.set(alias, command);
    for (const alias of ARABIC_ALIASES[name] ?? []) client.aliases.set(alias, command);
  }
  for (const [id, button] of loadButtons(path.join(__dirname, 'buttons'))) {
    client.buttons.set(id, button);
  }
  loadEvents(client, path.join(__dirname, 'events'));

  return client;
}

module.exports = { createBot };
