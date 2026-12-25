'use strict';

const { resolveLang } = require('../../utils/lang');
const { getInventory } = require('../../database/shop');
const { buildCollection } = require('../../ui/rpg');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { v2Payload } = require('../../ui/components');
const { t } = require('../../i18n');

module.exports = {
  name: 'collection',
  aliases: ['مقتنيات', 'مجموعة'],
  category: 'economy',
  description: 'Show everything you own',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const items = getInventory(message.author.id);

    if (items.length) {
      const image = await renderInfoCard({
        lang,
        title: t(lang, 'collection.title'),
        subtitle: message.author.username,
        badge: `×${items.reduce((sum, item) => sum + item.quantity, 0)}`,
        rows: items.slice(0, 10).map((item) => ({
          label: `${item.name_ar} / ${item.name_en}`,
          value: `${item.item_id} × ${item.quantity}`,
        })),
        footer: t(lang, 'collection.footer'),
      });
      if (image) return message.reply(imagePayload(image, 'loayx-collection.png'));
    }

    await message.reply(v2Payload(buildCollection({ items, lang })));
  },
};
