'use strict';

const { resolveLang } = require('../../utils/lang');
const { giftItem } = require('../../database/shop');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'gift',
  aliases: ['هدية'],
  category: 'economy',
  description: 'Gift an inventory item to another user',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const target = message.mentions.users.first();
    const itemId = (args[1] || '').toLowerCase();

    if (!target) return message.reply(buildErrorNotice(lang, 'economy.targetMissing'));
    if (!itemId) return message.reply(buildErrorNotice(lang, 'shop.itemMissing'));

    const result = giftItem(message.author.id, target.id, itemId);
    if (!result.ok) {
      const keys = { self: 'shop.giftSelf', 'not-owned': 'shop.notOwned', missing: 'shop.itemMissing' };
      return message.reply(buildErrorNotice(lang, keys[result.reason] ?? 'shop.itemMissing'));
    }

    await message.reply(
      buildNotice({
        title: `${ICONS.crown} ${t(lang, 'shop.giftTitle')}`,
        message: t(lang, 'shop.giftDone', {
          item: lang === 'ar' ? result.item.name_ar : result.item.name_en,
          user: target.username,
        }),
        color: COLORS.success,
      })
    );
  },
};
