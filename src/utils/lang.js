'use strict';

const { config } = require('../config');
const { getUser } = require('../database/users');
const { getGuildSettings } = require('../database/guilds');

/**
 * Resolves the language for a user:
 * 1. the user's own choice (set with !language),
 * 2. the server default (set with !setlanguage),
 * 3. the global default from .env.
 */
function resolveLang(userId, guildId = null) {
  const user = getUser(userId);
  if (user?.language_set) return user.language;

  if (guildId) {
    const guildLanguage = getGuildSettings(guildId).language;
    if (guildLanguage) return guildLanguage;
  }

  return config.defaultLanguage;
}

module.exports = { resolveLang };
