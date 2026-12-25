'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { shuffle, ensurePanel } = require('../../music/manager');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'shuffle',
  aliases: ['عشوائي'],
  category: 'music',
  description: 'Shuffle the queue',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    const enabled = shuffle(context.session);
    await ensurePanel(context.session, lang);

    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.shuffleTitle')}`,
        message: t(lang, enabled ? 'music.shuffleOn' : 'music.shuffleOff'),
        color: COLORS.success,
      })
    );
  },
};
