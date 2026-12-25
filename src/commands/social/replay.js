'use strict';

const { resolveLang } = require('../../utils/lang');
const { lastReceivedBy, buildReactionPayload } = require('../../systems/reactions');
const { getReaction } = require('../../data/reactions');
const { buildNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');
const { COLORS } = require('../../ui/theme');

module.exports = {
  name: 'replay',
  aliases: ['رد', 'اعادة'],
  category: 'social',
  description: 'Show or answer the last reaction you received',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = (a, b) => (lang === 'ar' ? a : b);
    const entry = lastReceivedBy(message.guild?.id, message.author.id);
    if (!entry) {
      return message.reply(buildNotice({ title: `${getEmoji('warning')} ${ar('لا يوجد تفاعل حديث', 'No recent reaction')}`, message: ar('ما وصلك تفاعل خلال آخر 5 دقائق.', 'You received no reaction in the last 5 minutes.'), color: COLORS.warning }));
    }
    const action = (args[0] || '').toLowerCase();
    if (!action) {
      const reaction = getReaction(entry.action);
      return message.reply(buildNotice({
        title: `${getEmoji(reaction?.emoji ?? 'heart')} ${ar('آخر تفاعل وصلك', 'Last reaction received')}`,
        message: ar(`**${reaction?.ar ?? entry.action}** من <@${entry.partnerId}>\nللرد: \`!replay <تفاعل>\` مثلاً \`!replay kiss\``, `**${reaction?.en ?? entry.action}** from <@${entry.partnerId}>\nReply with: \`!replay <reaction>\` e.g. \`!replay kiss\``),
        color: COLORS.neon,
      }));
    }
    if (!getReaction(action)) {
      return message.reply(buildNotice({ title: `${getEmoji('error')} ${ar('تفاعل غير معروف', 'Unknown reaction')}`, message: ar('جرّب أحد التفاعلات الـ16.', 'Try one of the 16 reactions.'), color: COLORS.warning }));
    }
    await message.reply(buildReactionPayload({ action, actorId: message.author.id, targetId: entry.partnerId, guildId: message.guild?.id, lang }));
  },
};
