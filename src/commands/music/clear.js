'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { clearQueue } = require('../../music/queue');
const { ensurePanel } = require('../../music/manager');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'clear',
  aliases: ['مسح_القائمة'],
  category: 'music',
  description: 'Clear the music queue (keeps the current song)',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    const count = clearQueue(context.session.state);
    await ensurePanel(context.session, lang);

    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.clearTitle')}`,
        message: t(lang, 'music.clearDone', { count }),
        color: COLORS.success,
      })
    );
  },
};
