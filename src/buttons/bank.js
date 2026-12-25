'use strict';

const {
  AttachmentBuilder,
  MediaGalleryBuilder,
  MessageFlags,
} = require('discord.js');
const { resolveLang } = require('../utils/lang');
const { renderView } = require('../commands/economy/bank');
const inv = require('../database/investments');
const { buildErrorNotice, buildNotice } = require('../ui/notice');
const { getEmoji } = require('../brand');
const { baseContainer } = require('../ui/components');

const REASONS = {
  ar: {
    funds: 'الرصيد لا يكفي.',
    ownership: 'لا تملك هذا الأصل.',
    quantity: 'كمية غير صالحة.',
    notfound: 'الأصل غير موجود.',
    cooldown: 'الدخل متاح لاحقاً.',
    upgrade: 'هذا الأصل لا يقبل التطوير.',
    invalid: 'العملية غير صالحة.',
    chosen: 'تم اختيارك مسبقاً.',
  },
  en: {
    funds: 'Not enough coins.',
    ownership: 'You do not own this asset.',
    quantity: 'Invalid quantity.',
    notfound: 'Asset not found.',
    cooldown: 'Income is on cooldown.',
    upgrade: 'This asset cannot be upgraded.',
    invalid: 'Invalid operation.',
    chosen: 'You already chose.',
  },
};

module.exports = {
  id: 'bank',

  async execute(interaction) {
    const [, action, arg, userId] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);
    const ar = lang === 'ar';

    if (interaction.user.id !== userId) {
      await interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
      return;
    }

    if (action !== 'view') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const result =
        action === 'buy'
          ? inv.buy(userId, arg, 1)
          : action === 'sell'
            ? inv.sell(userId, arg, 1)
            : action === 'collect'
              ? inv.collectIncome(userId, arg)
              : inv.upgrade(userId, arg);

      if (!result.ok) {
        await interaction.editReply(
          buildNotice({ title: `${getEmoji('wrong')}`, message: REASONS[lang]?.[result.reason] ?? REASONS.en.invalid })
        );
        return;
      }

      const lines = [];
      if (action === 'buy') lines.push(`${ar ? 'تم الشراء' : 'Purchased'}: ${ar ? result.asset.name_ar : result.asset.name_en}`, `-${result.cost} ${getEmoji('loayxcoin')} · ${result.balance}`);
      if (action === 'sell') lines.push(`${ar ? 'تم البيع' : 'Sold'}: ${ar ? result.asset.name_ar : result.asset.name_en}`, `+${result.proceeds} ${getEmoji('loayxcoin')} · ${result.balance}`);
      if (action === 'collect') lines.push(`+${result.amount} ${getEmoji('loayxcoin')} · ${result.balance}`);
      if (action === 'upgrade') lines.push(`-${result.cost} ${getEmoji('loayxcoin')} · Lv ${result.level} · ${result.balance}`);
      await interaction.editReply(buildNotice({ title: `${getEmoji('correct')}`, message: lines.join('\n') }));
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const panel = await renderView({ lang, view: arg, userId });
    if (!panel.buffer) {
      await interaction.editReply(
        buildNotice({
          title: 'LOAYX',
          message: ar ? 'تعذّر توليد الصورة، حاول مرة أخرى.' : 'Could not render the image, try again.',
        })
      );
      return;
    }

    await interaction.editReply({
      components: [
        baseContainer().addMediaGalleryComponents(
          new MediaGalleryBuilder().addItems({ media: { url: `attachment://${panel.filename}` } })
        ),
      ],
      files: [new AttachmentBuilder(panel.buffer, { name: panel.filename })],
      flags: MessageFlags.IsComponentsV2,
    });
  },
};
