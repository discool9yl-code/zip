'use strict';

const { resolveLang } = require('../../utils/lang');
const { listUserMissions } = require('../../database/missions');
const { ensureCurrentSeason } = require('../../database/seasons');
const { buildMissionsCard } = require('../../ui/rpg');
const { v2Payload } = require('../../ui/components');
const { renderInfoCard, imagePayloadWithRows } = require('../../ui/image');
const { attachBrandMedia } = require('../../brand');
const { t } = require('../../i18n');

module.exports = {
  name: 'missions',
  aliases: ['مهام', 'مهمات'],
  category: 'profile',
  description: 'Show your daily, weekly and seasonal missions',

  async execute(message) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const season = ensureCurrentSeason();
    const missions = listUserMissions(message.author.id, 'daily', season.id);

    const container = buildMissionsCard({ missions, lang, period: 'daily', userId: message.author.id });
    const files = attachBrandMedia(container, 'banner', 'missions');
    const done = missions.filter((mission) => mission.complete && !mission.claimed).length;
    const image = await renderInfoCard({
      lang,
      title: `${t(lang, 'missions.title')} · ${t(lang, 'missions.daily')}`,
      subtitle: message.author.username,
      badge: `${done}`,
      rows: missions.slice(0, 10).map((mission) => ({
        label: t(lang, `missions.list.${mission.id}`),
        value: `${mission.progress}/${mission.target}${mission.claimed ? ' ✓' : mission.complete ? ' 🎁' : ''}`,
      })),
      footer: done ? t(lang, 'missions.claimable', { count: done }) : t(lang, 'missions.none'),
    });
    if (image) return message.reply(imagePayloadWithRows(image, 'loayx-missions.png', container));

    await message.reply(v2Payload(container, { files }));
  },
};
