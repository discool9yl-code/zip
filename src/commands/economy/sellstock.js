'use strict';

const bank = require('./bank');

// Thin V2 entry point over the existing bank investment system.
module.exports = {
  name: 'sellstock',
  aliases: ['بيع_سهم\, \\ابيع_سهم'],
  category: 'economy',
  description: 'Bank investments: sell',

  async execute(message, args, client) {
    // No asset given: show the browser instead of calling a trade with undefined.
    return bank.execute(message, args.length ? ['sellstock', ...args] : ['portfolio'], client);
    return bank.execute(message, pass, client);
  },
};
