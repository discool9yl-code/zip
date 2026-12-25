'use strict';

const { resolveLang } = require('../../utils/lang');
const { getRichest } = require('../../database/economy');
const { buildNotice } = require('../../ui/notice');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'richest',
  aliases: ['rich', 'اغنى', 'أغنى'],
  category: 'economy',
  description: 'Show the richest users',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const rows = getRichest(10, message.guild?.id ?? null);

    const lines = rows.length
      ? rows
          .map(
            (row, index) =>
              `#${index + 1} **${row.username ?? row.id}** · ${row.total} ${t(
                lang,
                'economy.coins'
              )}`
          )
          .join('\n')
      : t(lang, 'economy.noTransactions');

    const image = rows.length
      ? await renderInfoCard({
          lang,
          title: t(lang, 'economy.richestTitle'),
          badge: 'TOP 10',
          rows: rows.map((row, index) => ({
            label: `#${index + 1} ${row.username ?? row.id}`,
            value: `${row.total} ${t(lang, 'economy.coins')}`,
          })),
          footer: t(lang, 'brand.footer'),
        })
      : null;
    if (image) return message.reply(imagePayload(image, 'loayx-richest.png'));

    await message.reply(
      buildNotice({
        title: `${ICONS.bank} ${t(lang, 'economy.richestTitle')}`,
        message: lines,
        color: COLORS.neon,
      })
    );
  },
};
