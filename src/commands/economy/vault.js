'use strict';

const { resolveLang } = require('../../utils/lang');
const { getBalance, deposit, withdraw } = require('../../database/economy');
const { buildNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');
const { COLORS } = require('../../ui/theme');
const { voice } = require('../../i18n/persona');

module.exports = {
  name: 'vault',
  aliases: ['خزنة', 'الخزنة'],
  category: 'economy',
  description: 'Show and manage your protected vault',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = (a, b) => (lang === 'ar' ? a : b);
    const action = (args[0] || '').toLowerCase();
    const amount = Number(args[1]);

    if (action === 'deposit' || action === 'ايداع') {
      if (!Number.isFinite(amount) || amount < 1) {
        return message.reply(buildNotice({ title: `${getEmoji('deposit')} ${ar('الخزنة', 'Vault')}`, message: voice(lang, 'invalidAmount', 'Invalid amount.'), color: COLORS.warning }));
      }
      const result = deposit(message.author.id, amount);
      return message.reply(buildNotice({ title: `${getEmoji('deposit')} ${ar('الخزنة', 'Vault')}`, message: result ? voice(lang, 'vaultDeposit', 'Deposited {amount}.', { amount }) : voice(lang, 'insufficientFunds', 'Not enough coins.'), color: result ? COLORS.success : COLORS.warning }));
    }
    if (action === 'withdraw' || action === 'سحب') {
      if (!Number.isFinite(amount) || amount < 1) {
        return message.reply(buildNotice({ title: `${getEmoji('withdraw')} ${ar('الخزنة', 'Vault')}`, message: voice(lang, 'invalidAmount', 'Invalid amount.'), color: COLORS.warning }));
      }
      const result = withdraw(message.author.id, amount);
      return message.reply(buildNotice({ title: `${getEmoji('withdraw')} ${ar('الخزنة', 'Vault')}`, message: result ? voice(lang, 'vaultWithdraw', 'Withdrew {amount}.', { amount }) : voice(lang, 'vaultEmpty', 'Not enough in the vault.'), color: result ? COLORS.success : COLORS.warning }));
    }

    const { coins, bank } = getBalance(message.author.id);
    return message.reply(buildNotice({
      title: `${getEmoji('bank')} ${ar('الخزنة', 'Vault')}`,
      message: [
        `${getEmoji('wallet')} ${ar('المحفظة', 'Wallet')} · **${coins}**`,
        `${getEmoji('bank')} ${ar('الخزنة', 'Vault')} · **${bank}**`,
        `${getEmoji('coins')} ${ar('الإجمالي', 'Total')} · **${coins + bank}**`,
        '',
        ar('`!vault deposit <مبلغ>` · `!vault withdraw <مبلغ>`', '`!vault deposit <amount>` · `!vault withdraw <amount>`'),
      ].join('\n'),
      color: COLORS.neon,
    }));
  },
};
