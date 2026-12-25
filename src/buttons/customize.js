'use strict';

const { resolveLang } = require('../utils/lang');
const { getProfileDecor } = require('../database/customization');
const { getInventory } = require('../database/shop');
const { getCosmeticsByKind } = require('../data/cosmetics');
const { buildCustomize } = require('../ui/rpg');
const { buildErrorNotice } = require('../ui/notice');

module.exports = {
  id: 'customize',

  async execute(interaction) {
    const [, ownerId] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);

    if (interaction.user.id !== ownerId) {
      await interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
      return;
    }

    const decor = getProfileDecor(interaction.user.id);
    const ownedIds = new Set(getInventory(interaction.user.id).map((item) => item.item_id));
    const owned = {
      themes: getCosmeticsByKind('theme').filter((entry) => entry.price === 0 || ownedIds.has(entry.id)),
      frames: getCosmeticsByKind('frame').filter((entry) => entry.price === 0 || ownedIds.has(entry.id)),
      backgrounds: getCosmeticsByKind('background').filter(
        (entry) => entry.price === 0 || ownedIds.has(entry.id)
      ),
    };

    await interaction.update({
      components: [
        buildCustomize({
          decor: { ...decor, owned },
          lang,
          userId: interaction.user.id,
        }),
      ],
    });
  },
};
