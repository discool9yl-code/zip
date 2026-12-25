'use strict';

const { resolveLang } = require('../../utils/lang');
const { sellItem } = require('../../database/shop');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'sell',
  aliases: ['بيع', 'ابيع'],
  category: 'economy',
  description: 'Sell an item from your inventory',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const itemId = (args[0] || '').toLowerCase();
    if (!itemId) return message.reply(buildErrorNotice(lang, 'shop.itemMissing'));

    const result = sellItem(message.author.id, itemId);
    if (!result.ok) {
      return message.reply(
        buildErrorNotice(lang, result.reason === 'not-owned' ? 'shop.notOwned' : 'shop.itemMissing')
      );
    }

    await message.reply(
      buildNotice({
        title: `${ICONS.coin} ${t(lang, 'shop.sellTitle')}`,
        message: t(lang, 'shop.sellDone', {
          item: lang === 'ar' ? result.item.name_ar : result.item.name_en,
          amount: result.amount,
        }),
        color: COLORS.success,
      })
    );
  },
};
