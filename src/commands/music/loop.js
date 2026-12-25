'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { cycleLoop, ensurePanel } = require('../../music/manager');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');

module.exports = {
  name: 'loop',
  aliases: ['تكرار', 'repeat'],
  category: 'music',
  description: 'Cycle loop mode: off / track / queue',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    const mode = cycleLoop(context.session);
    await ensurePanel(context.session, lang);

    await message.reply(
      buildNotice({
        title: `${ICONS.note} ${t(lang, 'music.loopTitle')}`,
        message: t(lang, 'music.loopSet', { mode }),
        color: COLORS.success,
      })
    );
  },
};
