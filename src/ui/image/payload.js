'use strict';

const { AttachmentBuilder, MediaGalleryBuilder, MessageFlags } = require('discord.js');
const { baseContainer } = require('../components');

/**
 * Builds an image-first Components V2 payload: one media gallery pointing at
 * a real attachment, plus optional action rows.
 */
function imagePayload(buffer, filename = 'loayx-card.png', rows = []) {
  const container = baseContainer().addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems({ media: { url: `attachment://${filename}` } })
  );
  for (const row of rows) container.addActionRowComponents(row);
  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    files: [new AttachmentBuilder(buffer, { name: filename })],
  };
}

/**
 * Image-first payload that keeps the action rows of an existing V2 container,
 * so buttons and interactions survive the switch to a rendered image.
 */
function imagePayloadWithRows(buffer, filename, container) {
  const rows = (container?.components ?? []).filter((component) => component?.data?.type === 1);
  return imagePayload(buffer, filename, rows);
}

module.exports = { imagePayload, imagePayloadWithRows };
