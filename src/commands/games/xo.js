'use strict';

const { resolveLang } = require('../../utils/lang');
const { createXoGame, buildXoCard } = require('../../systems/games');
const { v2Payload } = require('../../ui/components');
const { buildErrorNotice } = require('../../ui/notice');

module.exports = {
  name: 'xo',
  aliases: ['تحدي'],
  category: 'games',
  description: 'Challenge a member to a game of XO',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const opponent = message.mentions.users.first();

    if (!opponent) return message.reply(buildErrorNotice(lang, 'economy.targetMissing'));
    if (opponent.id === message.author.id) {
      return message.reply(buildErrorNotice(lang, 'games.challengeSelf'));
    }
    if (opponent.bot) return message.reply(buildErrorNotice(lang, 'games.challengeBot'));

    const game = createXoGame({
      challengerId: message.author.id,
      opponentId: opponent.id,
      channelId: message.channel.id,
    });

    await message.reply(v2Payload(buildXoCard(game, lang)));
  },
};
