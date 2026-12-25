'use strict';

const { buildErrorNotice } = require('../ui/notice');

/**
 * Checks that the message author has a permission.
 * Replies with an error card and returns false when not allowed.
 */
async function requirePermission(message, flag, lang) {
  if (message.member?.permissions.has(flag)) return true;
  await message.reply(buildErrorNotice(lang, 'errors.missingPermissions'));
  return false;
}

module.exports = { requirePermission };
