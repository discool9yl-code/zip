'use strict';

const { resolveLang } = require('../utils/lang');
const { getSession, ensurePanel, skip, stop, togglePause, cycleLoop, shuffle, setVolume, goPrevious, cycleFilter } = require('../music/manager');
const { getMusicConfig } = require('../database/musicConfig');
const { isController } = require('../music/guard');
const { buildErrorNotice } = require('../ui/notice');
const { buildQueuePage } = require('../music/panel');
const { v2Payload } = require('../ui/components');

module.exports = {
  id: 'music',

  async execute(interaction) {
    const [namespace, action, guildId, extra] = interaction.customId.split(':');
    const lang = resolveLang(interaction.user.id, interaction.guildId);

    if (namespace !== 'music') return;
    if (guildId !== interaction.guildId) {
      await interaction.reply(buildErrorNotice(lang, 'music.oldPanel', { ephemeral: true }));
      return;
    }

    const session = getSession(interaction.guildId);
    if (!session) {
      await interaction.reply(buildErrorNotice(lang, 'music.sessionEnded', { ephemeral: true }));
      return;
    }

    if (!isController(session, interaction.member)) {
      await interaction.reply(buildErrorNotice(lang, 'music.notInChannel', { ephemeral: true }));
      return;
    }

    if (action === 'qpage') {
      const userId = interaction.customId.split(':')[4];
      const page = Number(extra);
      if (interaction.user.id !== userId) {
        await interaction.reply(buildErrorNotice(lang, 'errors.notAllowed', { ephemeral: true }));
        return;
      }
      await interaction.update({
        components: [buildQueuePage({ session, lang, page, userId })],
      });
      return;
    }

    if (action === 'queue') {
      await interaction.reply({
        ...v2Payload(buildQueuePage({ session, lang, page: 1, userId: interaction.user.id }), { ephemeral: true }),
      });
      return;
    }

    if (action === 'prev') goPrevious(session);
    else if (action === 'pause') togglePause(session);
    else if (action === 'skip') skip(session);
    else if (action === 'stop') stop(session);
    else if (action === 'loop') cycleLoop(session);
    else if (action === 'shuffle') shuffle(session);
    else if (action === 'filter') cycleFilter(session);
    else if (action === 'volume') {
      const config = getMusicConfig(interaction.guildId);
      const step = 25;
      const next = session.state.volume + step > 100 ? step : session.state.volume + step;
      setVolume(session, next);
      void config;
    }

    await interaction.deferUpdate().catch(() => {});
    await ensurePanel(session, lang);
  },
};
