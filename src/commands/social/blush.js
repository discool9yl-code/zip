'use strict';

const { resolveLang } = require('../../utils/lang');
const { buildReactionPayload } = require('../../systems/reactions');
const { buildErrorNotice } = require('../../ui/notice');

module.exports = {
  name: 'blush',
  aliases: ['خجل', 'استحياء'],
  category: 'social',
  description: 'Anime blush reaction',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const target = message.mentions.users.first();
    if (!target) return message.reply(buildErrorNotice(lang, 'errors.generic', { vars: {}, icon: '🎯' }));
    await message.reply(buildReactionPayload({ action: 'blush', actorId: message.author.id, targetId: target.id, lang }));
  },
};
