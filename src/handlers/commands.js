'use strict';

const { walk } = require('../utils/files');
const { logger } = require('../utils/logger');

/**
 * Loads every command file into a Map keyed by the command name.
 * Each command file must export { name, description, execute },
 * and may export an "aliases" array.
 */
function loadCommands(dir) {
  const commands = new Map();

  for (const file of walk(dir)) {
    const command = require(file);
    if (command.enabled === false) continue;
    if (!command.name || typeof command.execute !== 'function') {
      logger.warn(`Skipped command file ${file}: missing "name" or "execute".`);
      continue;
    }
    commands.set(command.name, command);
  }

  return commands;
}

module.exports = { loadCommands };
