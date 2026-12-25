'use strict';

const { resolveLang } = require('../../utils/lang');
const { listShop } = require('../../database/shop');
const { RARITY_COLORS } = require('../../data/shop');
const { baseContainer, separator, textDisplay, v2Payload } = require('../../ui/components');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { getEmoji, attachBrandMedia } = require('../../brand');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'shop',
  aliases: ['متجر', 'السوق'],
  category: 'economy',
  description: 'Browse the title shop',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const items = listShop();

    const image = await renderInfoCard({
      lang,
      title: t(lang, 'shop.title'),
      subtitle: message.author.username,
      badge: String(items.length),
      rows: items.slice(0, 12).map((item) => ({
        label: `${lang === 'ar' ? item.name_ar : item.name_en} · ${item.id}`,
        value: `${item.price} · ${lang === 'ar' ? item.description_ar : item.description_en}`,
      })),
      footer: t(lang, 'shop.footer'),
    });
    if (image) return message.reply(imagePayload(image, 'loayx-shop.png'));

    const lines = items
      .map(
        (item) =>
          `${RARITY_COLORS[item.rarity] ?? '⬜'} **${lang === 'ar' ? item.name_ar : item.name_en}** · \`${item.id}\` · ${ICONS.coin} ${item.price}\n　└ ${lang === 'ar' ? item.description_ar : item.description_en}`
      )
      .join('\n');

    const container = baseContainer(COLORS.neon)
      .addTextDisplayComponents(textDisplay(`## ${getEmoji('shop')} ${t(lang, 'shop.title')}`))
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(textDisplay(lines))
      .addSeparatorComponents(separator({ large: true }))
      .addTextDisplayComponents(textDisplay(t(lang, 'shop.footer')));

    const files = attachBrandMedia(container, 'banner', 'shop');
    await message.reply(v2Payload(container, { files }));
  },
};
