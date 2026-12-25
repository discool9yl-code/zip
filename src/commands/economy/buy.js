'use strict';

const { resolveLang } = require('../../utils/lang');
const { buyItem } = require('../../database/shop');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'buy',
  aliases: ['شراء', 'اشتري'],
  category: 'economy',
  description: 'Buy an item from the shop',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const itemId = (args[0] || '').toLowerCase();
    if (!itemId) return message.reply(buildErrorNotice(lang, 'shop.itemMissing'));

    const result = buyItem(message.author.id, itemId);
    if (!result.ok) {
      const key = result.reason === 'funds' ? 'economy.notEnoughCoins' : 'shop.itemMissing';
      return message.reply(buildErrorNotice(lang, key));
    }

    await message.reply(
      buildNotice({
        title: `${ICONS.crown} ${t(lang, 'shop.buyTitle')}`,
        message: t(lang, 'shop.buyDone', {
          item: lang === 'ar' ? result.item.name_ar : result.item.name_en,
          price: result.item.price,
          coins: result.balance,
        }),
        color: COLORS.success,
      })
    );
  },
};
