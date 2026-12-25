'use strict';

const { resolveLang } = require('../../utils/lang');
const { getTransactions } = require('../../database/economy');
const { buildNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'transactions',
  aliases: ['tx', 'معاملاتي', 'سجل'],
  category: 'economy',
  description: 'Show your latest coin transactions',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const rows = getTransactions(message.author.id, 10);

    const lines = rows.length
      ? rows
          .map(
            (row) =>
              `${row.amount > 0 ? '＋' : '－'} **${Math.abs(row.amount)}** · ${row.kind} · <t:${Math.floor(
                new Date(row.created_at.replace(' ', 'T') + 'Z').getTime() / 1000
              )}:R>`
          )
          .join('\n')
      : t(lang, 'economy.noTransactions');

    const image = rows.length
      ? await renderInfoCard({
          lang,
          title: t(lang, 'economy.transactionsTitle'),
          subtitle: message.author.username,
          badge: 'TX',
          rows: rows.map((row) => {
            const date = new Date(row.created_at.replace(' ', 'T') + 'Z');
            return {
              label: date.toLocaleString(lang === 'ar' ? 'ar' : 'en', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              }),
              value: `${row.amount > 0 ? '+' : '-'}${Math.abs(row.amount)} · ${row.kind}`,
            };
          }),
          footer: t(lang, 'brand.footer'),
        })
      : null;
    if (image) return message.reply(imagePayload(image, 'loayx-transactions.png'));

    await message.reply(
      buildNotice({
        title: `${ICONS.coin} ${t(lang, 'economy.transactionsTitle')}`,
        message: lines,
        color: COLORS.neon,
      })
    );
  },
};
