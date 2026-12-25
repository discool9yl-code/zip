'use strict';

const { resolveLang } = require('../utils/lang');
const { takePending, cancelPending, executePending } = require('../systems/loans');
const { buildErrorNotice, buildNotice } = require('../ui/notice');
const { COLORS } = require('../ui/theme');
const { getEmoji } = require('../brand');
const { voice } = require('../i18n/persona');

module.exports = {
  id: 'loan',

  async execute(interaction) {
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const [, action, id] = interaction.customId.split(':');
    const ar = (a, b) => (lang === 'ar' ? a : b);

    if (action === 'cancel') {
      const entry = cancelPending(id, interaction.user.id);
      const message = entry.error
        ? voice(lang, entry.error === 'owner' ? 'notAllowed' : 'expired', 'This request expired or is not yours.')
        : voice(lang, 'success', 'Cancelled.');
      return interaction.reply(buildNotice({ title: `${getEmoji('warning')} ${ar('البنك', 'Bank')}`, message, color: COLORS.warning }));
    }

    const entry = takePending(id, interaction.user.id);
    if (entry.error) {
      const reasons = {
        missing: voice(lang, 'expired', 'This request expired or was already used.'),
        owner: voice(lang, 'notAllowed', 'This request is not yours.'),
        expired: voice(lang, 'expired', 'The confirmation expired, please retry.'),
      };
      // Actually show the specific reason instead of a generic error.
      return interaction.reply(buildNotice({ title: `${getEmoji('warning')} ${ar('البنك', 'Bank')}`, message: reasons[entry.error] ?? reasons.missing, color: COLORS.warning, ephemeral: true })).catch(() => {});
    }

    await interaction.deferUpdate();
    const result = await executePending(entry, interaction.guild);
    const ok = result.ok;
    const fmt = (n) => Number(n ?? 0).toLocaleString('en-US');
    const failByReason = {
      funds: voice(lang, 'insufficientFunds', 'Not enough coins.'),
      closed: voice(lang, 'closedLoan', 'The loan is already settled.'),
      amount: voice(lang, 'invalidAmount', 'Invalid amount.'),
      limit: voice(lang, 'invalidAmount', 'Amount exceeds the maximum.'),
      active: voice(lang, 'error', 'You already have an active loan.'),
    };
    const message = ok
      ? entry.type === 'loan'
        ? voice(lang, 'loanGranted', '**{amount}** was added to your wallet.', { amount: fmt(entry.amount) })
        : voice(lang, 'loanRepaid', 'Repaid **{amount}** · remaining **{remaining}**', { amount: fmt(entry.amount), remaining: fmt(result.remaining ?? 0) })
      : failByReason[result.reason] ?? voice(lang, 'error', 'The operation failed.');
    await interaction.editReply(
      buildNotice({ title: `${getEmoji(ok ? 'success' : 'error')} ${ar('البنك', 'Bank')}`, message, color: ok ? COLORS.success : COLORS.danger })
    );
  },
};
