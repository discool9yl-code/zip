'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { skip, ensurePanel } = require('../../music/manager');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'skip',
  aliases: ['تخطي', 'التالي'],
  category: 'music',
  description: 'Skip the current song',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    const skipped = skip(context.session);
    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.skipTitle')}`,
        message: t(lang, skipped ? 'music.skipped' : 'music.nothingPlaying'),
        color: skipped ? COLORS.success : COLORS.warning,
      })
    );
  },
};
