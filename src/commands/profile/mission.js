'use strict';

const { resolveLang } = require('../../utils/lang');
const { listUserMissions } = require('../../database/missions');
const { ensureCurrentSeason } = require('../../database/seasons');
const { buildMissionDetail } = require('../../ui/rpg');
const { renderInfoCard, imagePayload } = require('../../ui/image');
const { buildErrorNotice } = require('../../ui/notice');
const { v2Payload } = require('../../ui/components');
const { getMission } = require('../../data/missions');
const { t } = require('../../i18n');

module.exports = {
  name: 'mission',
  aliases: ['مهمة'],
  category: 'profile',
  description: 'Show one mission in detail: !mission <id>',

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const id = (args[0] || '').toLowerCase();
    const definition = getMission(id);

    if (!definition) {
      return message.reply(buildErrorNotice(lang, 'missions.unknown', { vars: { id: id || '?' } }));
    }

    const season = ensureCurrentSeason();
    const mission = listUserMissions(message.author.id, null, season.id).find(
      (entry) => entry.id === id
    );

    if (mission) {
      const image = await renderInfoCard({
        lang,
        title: t(lang, `missions.list.${mission.id}`),
        subtitle: message.author.username,
        badge: t(lang, `missions.${mission.period}`),
        rows: [
          { label: t(lang, 'missions.period'), value: t(lang, `missions.${mission.period}`) },
          {
            label: t(lang, 'missions.reward'),
            value: `${mission.reward.coins ?? 0}${mission.reward.xp ? ` · ${mission.reward.xp} XP` : ''}${mission.reward.item ? ` · ${mission.reward.item}` : ''}`,
          },
          { label: t(lang, 'missions.progress'), value: `${mission.progress}/${mission.target}` },
        ],
        progress: Math.min(100, Math.round((mission.progress / mission.target) * 100)),
        footer: mission.claimed ? t(lang, 'missions.claimed') : mission.complete ? t(lang, 'missions.ready') : '',
      });
      if (image) return message.reply(imagePayload(image, 'loayx-mission.png'));
    }

    await message.reply(v2Payload(buildMissionDetail({ mission, lang })));
  },
};
