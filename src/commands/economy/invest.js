'use strict';

const bank = require('./bank');

// Thin V2 entry point over the existing bank investment system.
module.exports = {
  name: 'invest',
  aliases: ['استثمر\, \\استثمار'],
  category: 'economy',
  description: 'Bank investments: market',

  async execute(message, args, client) {
    const pass = 'market' === 'buy' || 'market' === 'sell' ? ['market', ...args] : ['market', ...args];
    return bank.execute(message, pass, client);
  },
};
