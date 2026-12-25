'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { stop, ensurePanel } = require('../../music/manager');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'stop',
  aliases: ['ايقاف', 'إيقاف', 'انهاء', 'إنهاء', 'end'],
  category: 'music',
  description: 'Stop playback and clear the queue',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    stop(context.session);
    await ensurePanel(context.session, lang);

    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.stopTitle')}`,
        message: t(lang, 'music.stopped'),
        color: COLORS.success,
      })
    );
  },
};
