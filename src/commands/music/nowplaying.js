'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { ensurePanel } = require('../../music/manager');

module.exports = {
  name: 'nowplaying',
  aliases: ['np', 'الحين', 'شغال', 'الآن', 'الاغنية', 'الأغنية'],
  category: 'music',
  description: 'Show the current song panel',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    // Re-post a fresh panel for this channel and keep updating it.
    context.session.panelChannelId = message.channel.id;
    context.session.panelMessageId = null;
    await ensurePanel(context.session, lang);
  },
};
