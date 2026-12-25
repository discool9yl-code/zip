'use strict';

const { resolveLang } = require('../../utils/lang');
const { steal, cooldownLeft, RULES } = require('../../database/heists');
const { buildNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');
const { COLORS } = require('../../ui/theme');
const { voice } = require('../../i18n/persona');

module.exports = {
  name: 'steal',
  aliases: ['سرقة', 'اسرق'],
  category: 'economy',
  description: 'Try to steal from another member wallet',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = (a, b) => (lang === 'ar' ? a : b);
    const target = message.mentions.users.first();
    if (!target) {
      return message.reply(buildNotice({ title: `${getEmoji('search')} ${ar('سرقة', 'Steal')}`, message: voice(lang, 'targetMissing', 'Mention a member: `!steal @member`') + '\n`!steal @member`', color: COLORS.warning }));
    }
    const result = steal({ guildId: message.guild.id, thiefId: message.author.id, victimId: target.id });
    if (!result.ok) {
      const reasons = {
        self: voice(lang, 'stealSelf', 'You cannot steal from yourself.'),
        cooldown: voice(lang, 'cooldownMinutes', 'Wait {minutes} minutes.', { minutes: Math.ceil(result.wait / 60000) }),
        target: voice(lang, 'missing', 'Member not found.'),
        poor: voice(lang, 'insufficientFunds', 'Their wallet needs at least {min}.', { min: RULES.minAmount }),
        race: voice(lang, 'error', 'The balance changed, try again.'),
      };
      return message.reply(buildNotice({ title: `${getEmoji('warning')} ${ar('السرقة', 'Steal')}`, message: reasons[result.reason] ?? '-', color: COLORS.warning }));
    }
    if (result.success) {
      return message.reply(buildNotice({ title: `${getEmoji('success')} ${ar('نجحت السرقة', 'Heist succeeded')}`, message: `${voice(lang, 'stealSuccess', 'Stole **{amount}** from <@{target}> · wallet **{wallet}**', { amount: result.amount, target: target.id, wallet: result.wallet })}\n${ar('محفظتك', 'Wallet')} · **${result.wallet}**`, color: COLORS.success }));
    }
    return message.reply(buildNotice({ title: `${getEmoji('error')} ${ar('فشلت السرقة', 'Heist failed')}`, message: voice(lang, 'stealFailed', 'Penalty **{penalty}** · wallet **{wallet}**', { penalty: result.penalty, wallet: result.wallet }), color: COLORS.danger }));
  },
};
