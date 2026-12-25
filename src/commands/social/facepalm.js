'use strict';

const { resolveLang } = require('../../utils/lang');
const { buildReactionPayload } = require('../../systems/reactions');
const { buildErrorNotice } = require('../../ui/notice');

module.exports = {
  name: 'facepalm',
  aliases: ['كف_على_الوجه'],
  category: 'social',
  description: 'Anime facepalm reaction',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const target = message.mentions.users.first();
    if (!target) return message.reply(buildErrorNotice(lang, 'errors.generic', { vars: {}, icon: '🎯' }));
    await message.reply(buildReactionPayload({ action: 'facepalm', actorId: message.author.id, targetId: target.id, guildId: message.guild?.id, lang }));
  },
};
