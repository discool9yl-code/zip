'use strict';
const { AsyncLocalStorage } = require('node:async_hooks');
/** Per-request data (guild accent colour, command emoji) without cross-talk between commands. */
module.exports = { context: new AsyncLocalStorage() };
