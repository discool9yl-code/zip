'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { togglePause, ensurePanel } = require('../../music/manager');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'pause',
  aliases: ['ايقاف_مؤقت', 'وقف_مؤقت', 'وقف'],
  category: 'music',
  description: 'Pause the current song',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    const result = togglePause(context.session);
    await ensurePanel(context.session, lang);

    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.pauseTitle')}`,
        message: t(lang, result === 'paused' ? 'music.paused' : result === 'resumed' ? 'music.resumed' : 'music.nothingPlaying'),
        color: result === 'idle' ? COLORS.warning : COLORS.success,
      })
    );
  },
};
