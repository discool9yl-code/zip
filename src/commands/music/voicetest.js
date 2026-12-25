'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { resolveTrack } = require('../../music/sources');
const { addTrack, advance } = require('../../music/queue');
const { createSession, playTrack, ensurePanel } = require('../../music/manager');
const { buildErrorNotice, buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { logger } = require('../../utils/logger');

const DEFAULT_QUERY = 'Beethoven Ode to Joy';

/**
 * Voice test shortcut: joins the caller's voice channel and loops a real
 * song so a human can verify audibility, filters and volume in that guild.
 * Usage: join voice first, then !voicetest [song] — stop with !leave.
 */
module.exports = {
  name: 'voicetest',
  aliases: ['تستصوت', 'تجربةصوت'],
  category: 'music',
  description: 'Voice test: bot joins your channel and loops a song so you can check the sound',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const ar = lang === 'ar';
    const context = await requireVoice(message, lang, { needSession: false });
    if (!context) return;

    const query = args.join(' ').trim() || DEFAULT_QUERY;
    const resolved = await resolveTrack(query);
    if (resolved.error) {
      const key = resolved.error === 'ytdlp-missing' ? 'music.ytdlpMissing' : 'music.invalidSource';
      return message.reply(buildErrorNotice(lang, key));
    }

    const track = {
      ...resolved,
      requesterId: message.author.id,
      requesterName: message.author.username,
      requestedAt: Date.now(),
    };

    const session =
      context.session ??
      createSession({
        client: message.client,
        guild: message.guild,
        voiceChannel: context.memberChannel,
        textChannel: message.channel,
        volume: context.config.default_volume,
      });
    session.ownerId = session.ownerId ?? message.author.id;

    const added = addTrack(session.state, track);
    if (!added.ok) return message.reply(buildErrorNotice(lang, 'music.duplicate'));

    session.state.loop = 'track'; // loop so the human can listen properly
    const wasIdle = !session.state.current;
    if (wasIdle) {
      const next = advance(session.state);
      playTrack(session, next.track);
    }
    await ensurePanel(session, lang);

    logger.info(`voicetest: guild=${message.guild.id} channel=${context.memberChannel.name} track=${track.title} by=${message.author.tag}`);
    return message.reply(buildNotice({
      title: `${ICONS.note} ${ar ? 'اختبار الصوت' : 'Voice test'}`,
      message: [
        `${ar ? 'دخلت فويس' : 'Joined voice'} **${context.memberChannel.name}** 🎧`,
        `${ar ? 'الشغالة' : 'Now playing'}: **${track.title}** ${ar ? '(تتكرر)' : '(looping)'}`,
        ar ? 'اسمع الحين، وجرّب `!filter bass` و`!volume 100` — للخروج `!leave`' : 'Listen now, try `!filter bass` and `!volume 100` — stop with `!leave`',
      ].join('\n'),
      color: COLORS.success,
    }));
  },
};
