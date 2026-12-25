'use strict';

const { resolveLang } = require('../../utils/lang');
const {
  createTradeOffer,
  listTradeOffers,
  resolveTrade,
} = require('../../database/shop');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'trade',
  aliases: ['تداول'],
  category: 'economy',
  description: 'Trade items with other members',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const action = (args[0] || '').toLowerCase();

    if (action === 'list') {
      const offers = listTradeOffers(message.author.id);
      const lines = offers.length
        ? offers
            .map((offer) => `#${offer.id} · **${offer.item_id}** · <@${offer.from_id}>`)
            .join('\n')
        : t(lang, 'shop.tradeEmpty');
      return message.reply(
        buildNotice({
          title: `${ICONS.bank} ${t(lang, 'shop.tradeListTitle')}`,
          message: lines,
          color: COLORS.neon,
        })
      );
    }

    if (action === 'accept' || action === 'decline') {
      const offerId = Number(args[1]);
      if (!Number.isInteger(offerId)) return message.reply(buildErrorNotice(lang, 'shop.tradeUsage'));

      const result = resolveTrade(offerId, message.author.id, action === 'accept');
      if (!result.ok) {
        const keys = { missing: 'shop.tradeMissing', 'not-owned': 'shop.notOwned' };
        return message.reply(buildErrorNotice(lang, keys[result.reason] ?? 'shop.tradeMissing'));
      }

      return message.reply(
        buildNotice({
          title: `${ICONS.bank} ${t(lang, 'shop.tradeTitle')}`,
          message: result.declined
            ? t(lang, 'shop.tradeDeclined')
            : t(lang, 'shop.tradeAccepted', { item: result.offer.item_id }),
          color: result.declined ? COLORS.warning : COLORS.success,
        })
      );
    }

    const target = message.mentions.users.first();
    const itemId = (args[1] || '').toLowerCase();
    if (!target || !itemId) return message.reply(buildErrorNotice(lang, 'shop.tradeUsage'));

    const result = createTradeOffer(message.author.id, target.id, itemId);
    if (!result.ok) {
      const keys = { self: 'shop.giftSelf', 'not-owned': 'shop.notOwned', missing: 'shop.itemMissing' };
      return message.reply(buildErrorNotice(lang, keys[result.reason] ?? 'shop.itemMissing'));
    }

    await message.reply(
      buildNotice({
        title: `${ICONS.bank} ${t(lang, 'shop.tradeTitle')}`,
        message: t(lang, 'shop.tradeSent', {
          id: result.offerId,
          user: target.username,
          item: lang === 'ar' ? result.item.name_ar : result.item.name_en,
        }),
        color: COLORS.success,
      })
    );
  },
};
