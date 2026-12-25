'use strict';

const { resolveLang } = require('../../utils/lang');
const { getProfileDecor } = require('../../database/customization');
const { getInventory } = require('../../database/shop');
const { THEMES, getCosmetic } = require('../../data/cosmetics');
const { buildThemePreview } = require('../../ui/rpg');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { buildErrorNotice } = require('../../ui/notice');
const { baseContainer, separator, textDisplay, v2Payload } = require('../../ui/components');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'theme',
  aliases: ['ثيم', 'ثيمي'],
  category: 'profile',
  description: 'Preview and apply a profile theme',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const decor = getProfileDecor(message.author.id);
    const ownedIds = new Set(getInventory(message.author.id).map((item) => item.item_id));
    const available = THEMES.filter((theme) => theme.price === 0 || ownedIds.has(theme.id));

    const id = (args[0] || '').toLowerCase();
    if (!id) {
      const image = await renderInfoCard({
        lang,
        title: t(lang, 'theme.title'),
        subtitle: message.author.username,
        badge: String(available.length),
        rows: available.map((theme) => ({
          label: `${theme.id === decor.customization.theme_id ? '✓' : '▫'} ${theme.name_ar} / ${theme.name_en}`,
          value: theme.id,
        })),
        footer: t(lang, 'theme.usage'),
      });
      if (image) return message.reply(imagePayload(image, 'loayx-theme.png'));

      const container = baseContainer(decor.theme.color)
        .addTextDisplayComponents(textDisplay(`## ${ICONS.settings} ${t(lang, 'theme.title')}`))
        .addSeparatorComponents(separator())
        .addTextDisplayComponents(
          textDisplay(
            available
              .map(
                (theme) =>
                  `${theme.id === decor.customization.theme_id ? '✅' : '▫️'} **${theme.name_ar}** / ${theme.name_en} · \`${theme.id}\``
              )
              .join('\n')
          )
        )
        .addTextDisplayComponents(textDisplay(t(lang, 'theme.usage')));
      await message.reply(v2Payload(container));
      return;
    }

    const cosmetic = getCosmetic(id);
    if (!cosmetic || cosmetic.kind !== 'theme' || !available.some((theme) => theme.id === id)) {
      return message.reply(buildErrorNotice(lang, 'theme.notOwned'));
    }

    await message.reply(
      v2Payload(buildThemePreview({ cosmetic, decor, lang, userId: message.author.id }))
    );
  },
};
