'use strict';

/** LOAYX Image-Based Interface System - public entry point. */

module.exports = {
  ...require('./renderer'),
  ...require('./template'),
  ...require('./cards'),
  ...require('./economy'),
  ...require('./quiz'),
  ...require('./music'),
  ...require('./banners'),
  ...require('./chess'),
  ...require('./payload'),
};
