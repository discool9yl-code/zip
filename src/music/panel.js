'use strict';

const { ButtonStyle, SectionBuilder, ThumbnailBuilder } = require('discord.js');
const { t } = require('../i18n');
const { formatDuration, paginate, PAGE_SIZE } = require('./queue');
const { label: filterLabel } = require('./filters');
const { COLORS, ICONS } = require('../ui/theme');
const { getEmoji, getEmojiObject } = require('../brand');
const { baseContainer, button, buttonRow, separator, textDisplay } = require('../ui/components');
const { renderNowPlaying, imagePayloadWithRows } = require('../ui/image');
const { v2Payload } = require('../ui/components');

const LOOP_LABELS = { off: '🔁 off', track: '🔂 track', queue: '🔁 queue' };

function controlRow(session, lang) {
  const playing = Boolean(session.state.current);
  const paused = session.player.state.status === 'paused';
  const id = (action) => `music:${action}:${session.guildId}`;

  return [
    buttonRow([
      button({ id: id('prev'), label: t(lang, 'music.prev'), style: ButtonStyle.Secondary, emoji: getEmojiObject('previous'), disabled: session.state.history.length === 0 }),
      button({
        id: id('pause'),
        label: paused ? t(lang, 'music.resume') : t(lang, 'music.pause'),
        style: paused ? ButtonStyle.Success : ButtonStyle.Primary,
        emoji: paused ? getEmojiObject('play') : getEmojiObject('pause'),
        disabled: !playing,
      }),
      button({ id: id('skip'), label: t(lang, 'music.skip'), style: ButtonStyle.Secondary, emoji: getEmojiObject('skip'), disabled: !playing }),
      button({ id: id('stop'), label: t(lang, 'music.stop'), style: ButtonStyle.Danger, emoji: getEmojiObject('stop'), disabled: !playing }),
    ]),
    buttonRow([
      button({ id: id('loop'), label: LOOP_LABELS[session.state.loop], style: ButtonStyle.Secondary, emoji: getEmojiObject('repeat') }),
      button({
        id: id('shuffle'),
        label: t(lang, 'music.shuffle'),
        style: session.state.shuffle ? ButtonStyle.Success : ButtonStyle.Secondary,
        emoji: getEmojiObject('shuffle'),
      }),
      button({ id: id('queue'), label: t(lang, 'music.queue'), style: ButtonStyle.Secondary, emoji: getEmojiObject('queue') }),
      button({ id: id('volume'), label: `${session.state.volume}%`, style: ButtonStyle.Secondary, emoji: getEmojiObject('volume') }),
    ]),
    buttonRow([
      button({
        id: id('filter'),
        label: `🎚 ${t(lang, 'music.filter')} · ${filterLabel(session.state.filter ?? 'off', lang)}`,
        style: (session.state.filter && session.state.filter !== 'off') ? ButtonStyle.Success : ButtonStyle.Secondary,
      }),
    ]),
  ];
}

function nowPlayingBlock(session, lang) {
  const track = session.state.current;
  if (!track) return textDisplay(`-# ${t(lang, 'music.nothingPlaying')}`);

  return textDisplay(
    [
      `### ${getEmoji('music')} ${track.title}`,
      `**${t(lang, 'music.requester')}** · <@${track.requesterId}>`,
      `**${t(lang, 'music.duration')}** · ${formatDuration(track.duration)} · **${t(lang, 'music.source')}** · ${track.source ?? '-'}`,
      `**${t(lang, 'music.volume')}** · ${session.state.volume}% · **${t(lang, 'music.loop')}** · ${session.state.loop} · **${t(lang, 'music.filter')}** · ${filterLabel(session.state.filter ?? 'off', lang)} · 96kbps`,
      `-# ${t(lang, 'music.upcoming', { count: session.state.queue.length })}`,
    ].join('\n')
  );
}

/** Main player panel (Components V2). */
function buildPanel({ session, lang }) {  const track = session.state.current;
  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(
      textDisplay(`## ${getEmoji('nowplaying')} LOAYX · ${t(lang, 'music.panelTitle')}`)
    )
    .addSeparatorComponents(separator());

  if (track?.thumbnail) {
    container.addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(nowPlayingBlock(session, lang))
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(track.thumbnail))
    );
  } else {
    container.addTextDisplayComponents(nowPlayingBlock(session, lang));
  }

  container.addSeparatorComponents(separator({ large: true }));
  for (const row of controlRow(session, lang)) container.addActionRowComponents(row);

  return container;
}

/** Panel state after the session ended (buttons disabled). */
function buildEndedPanel({ lang }) {
  return baseContainer(COLORS.purple)
    .addTextDisplayComponents(
      textDisplay(`## ${getEmoji('music')} LOAYX · ${t(lang, 'music.panelTitle')}`)
    )
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(`-# ${t(lang, 'music.sessionEnded')}`));
}

/** Queue page as an ephemeral V2 card with working pagination buttons. */
function buildQueuePage({ session, lang, page = 1, userId }) {
  const { items, page: safePage, pages, start } = paginate(session.state.queue, page, PAGE_SIZE);

  const lines = items.length
    ? items
        .map(
          (track, index) =>
            `**${start + index + 1}.** ${track.title} · ${formatDuration(track.duration)} · <@${track.requesterId}>`
        )
        .join('\n')
    : t(lang, 'music.queueEmpty');

  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(
      textDisplay(`## ${getEmoji('queue')} ${t(lang, 'music.queueTitle')} · ${safePage}/${pages}`)
    )
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      textDisplay(
        (session.state.current
          ? `▶ **${session.state.current.title}** · ${formatDuration(session.state.current.duration)}\n\n`
          : '') + lines
      )
    )
    .addActionRowComponents(
      buttonRow([
        button({
          id: `music:qpage:${session.guildId}:${safePage - 1}:${userId}`,
          label: t(lang, 'music.previous'),
          style: 2,
          disabled: safePage <= 1,
        }),
        button({
          id: `music:qpage:${session.guildId}:${safePage + 1}:${userId}`,
          label: t(lang, 'music.next'),
          style: 2,
          disabled: safePage >= pages,
        }),
      ])
    );

  return container;
}

/** Image-first panel payload (falls back to the text panel if rendering fails). */
async function buildPanelPayload({ session, lang, position = 0 }) {
  const container = buildPanel({ session, lang });
  const image = await renderNowPlaying({
    lang,
    track: session.state.current,
    position,
    volume: session.state.volume,
    loop: session.state.loop,
    queueLength: session.state.queue.length,
    shuffle: session.state.shuffle,
    paused: session.player?.state?.status === 'paused',
  });
  if (!image) return v2Payload(container);
  return imagePayloadWithRows(image, 'loayx-nowplaying.png', container);
}

module.exports = { buildPanel, buildPanelPayload, buildEndedPanel, buildQueuePage };
