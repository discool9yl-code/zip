'use strict';

const { resolveLang } = require('../../utils/lang');
const { getInventory } = require('../../database/shop');
const { RARITY_COLORS } = require('../../data/shop');
const { buildNotice } = require('../../ui/notice');
const { getEmoji } = require('../../brand');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'inventory',
  aliases: ['حقيبة', 'مخزون', 'اغراضي', 'أغراضي'],
  category: 'economy',
  description: 'Show your inventory',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const items = getInventory(message.author.id);

    const lines = items.length
      ? items
          .map(
            (item) =>
              `${RARITY_COLORS[item.rarity] ?? '⬜'} **${lang === 'ar' ? item.name_ar : item.name_en}** · \`${item.item_id}\` × ${item.quantity}`
          )
          .join('\n')
      : t(lang, 'shop.inventoryEmpty');

    const image = items.length
      ? await renderInfoCard({
          lang,
          title: t(lang, 'shop.inventoryTitle'),
          subtitle: message.author.username,
          badge: `×${items.reduce((sum, item) => sum + item.quantity, 0)}`,
          rows: items.slice(0, 12).map((item) => ({
            label: `${RARITY_COLORS[item.rarity] ?? '⬜'} ${lang === 'ar' ? item.name_ar : item.name_en}`,
            value: `${item.item_id} × ${item.quantity}`,
          })),
          footer: t(lang, 'brand.footer'),
        })
      : null;
    if (image) return message.reply(imagePayload(image, 'loayx-inventory.png'));

    await message.reply(
      buildNotice({
        title: `${getEmoji('inventory')} ${t(lang, 'shop.inventoryTitle')}`,
        message: lines,
        color: COLORS.neon,
      })
    );
  },
};
