'use strict';

const { resolveLang } = require('../../utils/lang');
const { requireVoice } = require('../../music/guard');
const { setFilter, ensurePanel } = require('../../music/manager');
const { FILTERS, resolveFilter, label, listText } = require('../../music/filters');
const { buildNotice } = require('../../ui/notice');
const { COLORS, ICONS } = require('../../ui/theme');
const { t } = require('../../i18n');
const { voice } = require('../../i18n/persona');

module.exports = {
  name: 'filter',
  aliases: ['filters', 'فلتر', 'فلاتر', 'مؤثر'],
  category: 'music',
  description: 'Change the music sound filter (bass, nightcore, 8D...)',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const context = await requireVoice(message, lang);
    if (!context) return;

    const title = `${ICONS.note} ${t(lang, 'music.filterTitle')}`;
    const wanted = (args[0] || '').trim();

    if (!wanted) {
      const current = context.session.state.filter ?? 'off';
      const line = lang === 'ar'
        ? voice(lang, 'filterCurrent', '', { filter: label(current, lang) })
        : `Current filter: **${label(current, lang)} (${current})**`;
      return message.reply(buildNotice({
        title,
        message: `${line}\n\n${listText(lang)}\n\n\`!filter ${Object.keys(FILTERS).join('|')}\` · 96kbps`,
        color: COLORS.neon,
      }));
    }

    const key = resolveFilter(wanted);
    if (!key) {
      return message.reply(buildNotice({
        title,
        message: `${voice(lang, 'unknownFilter', 'Unknown filter.', {})}\n\n${listText(lang)}`,
        color: COLORS.warning,
      }));
    }

    const applied = setFilter(context.session, key);
    await ensurePanel(context.session, lang);

    return message.reply(buildNotice({
      title,
      message: lang === 'ar'
        ? voice(lang, 'filterSet', '', { filter: label(applied, lang) })
        : `Filter set to **${label(applied, lang)} (${applied})** at 96kbps.`,
      color: COLORS.success,
    }));
  },
};
