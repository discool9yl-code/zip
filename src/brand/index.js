'use strict';

/** LOAYX Brand Asset Manager - public entry point. */

module.exports = {
  ...require('./catalog'),
  ...require('./manager'),
  ...require('./media'),
};
