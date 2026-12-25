'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { buildQueuePage } = require('../../music/panel');
const { paginate } = require('../../music/queue');
const { renderQueuePage, imagePayloadWithRows } = require('../../ui/image');
const { v2Payload } = require('../../ui/components');
const { attachBrandMedia } = require('../../brand');

module.exports = {
  name: 'queue',
  aliases: ['قائمة', 'الطابور', 'طابور', 'القائمة'],
  category: 'music',
  description: 'Show the music queue',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    const page = Math.max(1, Number(args[0]) || 1);
    const container = buildQueuePage({ session: context.session, lang, page, userId: message.author.id });
    const paged = paginate(context.session.state.queue, page);
    const image = await renderQueuePage({
      lang,
      items: paged.items,
      start: paged.start,
      page: paged.page,
      pages: paged.pages,
      current: context.session.state.current,
    });
    if (image) return message.reply(imagePayloadWithRows(image, 'loayx-queue.png', container));

    const files = attachBrandMedia(container, 'banner', 'music');
    await message.reply(v2Payload(container, { files }));
  },
};
