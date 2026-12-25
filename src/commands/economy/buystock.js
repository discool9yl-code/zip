'use strict';

const bank = require('./bank');

// Thin V2 entry point over the existing bank investment system.
module.exports = {
  name: 'buystock',
  aliases: ['شراء_سهم\, \\اشتري_سهم'],
  category: 'economy',
  description: 'Bank investments: buy',

  async execute(message, args, client) {
    // No asset given: show the browser instead of calling a trade with undefined.
    return bank.execute(message, args.length ? ['buystock', ...args] : ['market'], client);
    return bank.execute(message, pass, client);
  },
};
