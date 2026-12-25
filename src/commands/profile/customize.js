'use strict';

const { resolveLang } = require('../../utils/lang');
const { getProfileDecor } = require('../../database/customization');
const { getInventory } = require('../../database/shop');
const { getCosmeticsByKind } = require('../../data/cosmetics');
const { buildCustomize } = require('../../ui/rpg');
const { renderInfoCard, imagePayloadWithRows } = require('../../ui/image');
const { v2Payload } = require('../../ui/components');
const { t } = require('../../i18n');

module.exports = {
  name: 'customize',
  aliases: ['تخصيص'],
  category: 'profile',
  description: 'Preview and manage your profile customization',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const decor = getProfileDecor(message.author.id);
    const ownedIds = new Set(getInventory(message.author.id).map((item) => item.item_id));

    const owned = {
      themes: getCosmeticsByKind('theme').filter((entry) => entry.price === 0 || ownedIds.has(entry.id)),
      frames: getCosmeticsByKind('frame').filter((entry) => entry.price === 0 || ownedIds.has(entry.id)),
      backgrounds: getCosmeticsByKind('background').filter(
        (entry) => entry.price === 0 || ownedIds.has(entry.id)
      ),
    };

    const container = buildCustomize({
      decor: { ...decor, owned },
      lang,
      userId: message.author.id,
    });

    const rows = [];
    for (const [slot, entries] of Object.entries(owned)) {
      for (const entry of entries) {
        rows.push({
          label: `${t(lang, `customize.${slot.replace(/s$/, '')}`)} · ${entry.name_ar} / ${entry.name_en}`,
          value: entry.id,
        });
      }
    }
    const image = await renderInfoCard({
      lang,
      title: t(lang, 'customize.title'),
      subtitle: `${decor.theme.name_ar} · ${decor.frame.name_ar} · ${decor.background.name_ar}`,
      badge: String(rows.length),
      rows: rows.slice(0, 12),
      footer: t(lang, 'brand.footer'),
    });
    if (image) return message.reply(imagePayloadWithRows(image, 'loayx-customize.png', container));

    await message.reply(v2Payload(container));
  },
};
