'use strict';

const bank = require('./bank');

// Thin V2 entry point over the existing bank investment system.
module.exports = {
  name: 'portfolio',
  aliases: ['محفظة\, \\محفظتي_الأسهم'],
  category: 'economy',
  description: 'Bank investments: portfolio',

  async execute(message, args, client) {
    const pass = 'portfolio' === 'buy' || 'portfolio' === 'sell' ? ['portfolio', ...args] : ['portfolio', ...args];
    return bank.execute(message, pass, client);
  },
};
