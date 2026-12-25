'use strict';

const { walk } = require('../utils/files');
const { logger } = require('../utils/logger');

/**
 * Loads every event file and registers it on the client.
 * Each event file must export { name, execute } and may export once: true.
 */
function loadEvents(client, dir) {
  for (const file of walk(dir)) {
    const event = require(file);
    if (!event.name || typeof event.execute !== 'function') {
      logger.warn(`Skipped event file ${file}: missing "name" or "execute".`);
      continue;
    }

    const handler = (...args) => event.execute(...args, client);
    if (event.once) client.once(event.name, handler);
    else client.on(event.name, handler);
  }
}

module.exports = { loadEvents };
