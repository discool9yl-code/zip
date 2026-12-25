'use strict';

const { walk } = require('../utils/files');
const { logger } = require('../utils/logger');

/**
 * Loads every button file into a Map keyed by "id".
 * The id is the first part of the button's customId,
 * for example "profile" in "profile:refresh:123".
 */
function loadButtons(dir) {
  const buttons = new Map();

  for (const file of walk(dir)) {
    const button = require(file);
    if (!button.id || typeof button.execute !== 'function') {
      logger.warn(`Skipped button file ${file}: missing "id" or "execute".`);
      continue;
    }
    buttons.set(button.id, button);
  }

  return buttons;
}

module.exports = { loadButtons };
