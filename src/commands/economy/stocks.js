'use strict';

const bank = require('./bank');

// Thin V2 entry point over the existing bank investment system.
module.exports = {
  name: 'stocks',
  aliases: ['الأسهم\, \\اسهم'],
  category: 'economy',
  description: 'Bank investments: stocks',

  async execute(message, args, client) {
    const pass = 'stocks' === 'buy' || 'stocks' === 'sell' ? ['stocks', ...args] : ['stocks', ...args];
    return bank.execute(message, pass, client);
  },
};
