'use strict';

const path = require('node:path');
require('dotenv').config();

const config = {
  token: process.env.DISCORD_TOKEN || '',
  clientId: process.env.DISCORD_CLIENT_ID || '',
  guildId: process.env.DISCORD_GUILD_ID || '',
  prefix: process.env.PREFIX || '!',
  defaultLanguage: (process.env.DEFAULT_LANGUAGE || 'en').toLowerCase(),
  brandMedia: (process.env.LOAYX_BRAND_MEDIA || 'false').toLowerCase() === 'true',
  databasePath:
    process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'loayx.sqlite'),
};

/**
 * Checks the values needed to run the bot.
 * Throws a clear, beginner-friendly error when something is missing.
 */
function assertRuntimeConfig() {
  if (!config.token) {
    throw new Error(
      'DISCORD_TOKEN is missing. Copy .env.example to .env and paste your bot token.'
    );
  }
  return config;
}

module.exports = { config, assertRuntimeConfig };
