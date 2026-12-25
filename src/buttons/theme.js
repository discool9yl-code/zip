'use strict';

const { resolveLang } = require('../utils/lang');
const { getProfileDecor, equipCosmetic } = require('../database/customization');
const { getInventory } = require('../database/shop');
const { THEMES, getCosmetic } = require('../data/cosmetics');
const { buildThemePreview } = require('../ui/rpg');
const { buildErrorNotice } = require('../ui/notice');
const { baseContainer, separator, textDisplay } = require('../ui/components');
const { COLORS, ICONS } = require('../ui/theme');
const { t } = require('../i18n');

module.exports = {
  id: 'theme',

  async execute(interaction) {
    const [, ownerId, action, cosmeticId] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);

    if (interaction.user.id !== ownerId) {
      await interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
      return;
    }

    if (action === 'cancel') {
      const decor = getProfileDecor(interaction.user.id);
      const ownedIds = new Set(getInventory(interaction.user.id).map((item) => item.item_id));
      const available = THEMES.filter((theme) => theme.price === 0 || ownedIds.has(theme.id));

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
      await interaction.update({ components: [container] });
      return;
    }

    if (action !== 'apply') return;

    const result = equipCosmetic(interaction.user.id, cosmeticId);
    const cosmetic = getCosmetic(cosmeticId);

    if (!result.ok) {
      await interaction.reply(buildErrorNotice(lang, 'theme.notOwned', { ephemeral: true }));
      return;
    }

    const decor = getProfileDecor(interaction.user.id);
    const container = baseContainer(cosmetic.color ?? decor.theme.color)
      .addTextDisplayComponents(textDisplay(`## ${ICONS.sparkle} ${t(lang, 'theme.appliedTitle')}`))
      .addSeparatorComponents(separator())
      .addTextDisplayComponents(
        textDisplay(t(lang, 'theme.applied', { name: cosmetic.name_ar }))
      );

    await interaction.update({ components: [container] });
  },
};
