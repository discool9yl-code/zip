'use strict';

const { AttachmentBuilder, MediaGalleryBuilder } = require('discord.js');
const { t } = require('../i18n');
const { getEmoji, attachBrandMedia } = require('../brand');
const { baseContainer, separator, textDisplay, v2Payload } = require('./components');
const { COLORS, ICONS } = require('./theme');

/**
 * A small Components V2 card for notices, errors and confirmations,
 * so EVERY message from LOAYX uses the same premium style.
 */
function buildNotice({ title, message, color = COLORS.neon, icon = ICONS.sparkle, ephemeral = false, media = null, image = null }) {
  const container = baseContainer(color)
    .addTextDisplayComponents(textDisplay(`## ${icon} ${title}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(textDisplay(message));

  const entries = media ? (Array.isArray(media) ? media : [media]) : [];
  const files = [];
  for (const entry of entries) {
    files.push(...attachBrandMedia(container, entry.type ?? 'banner', entry.name));
  }

  if (image?.buffer) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({ media: { url: `attachment://${image.name}` } })
    );
    files.push(new AttachmentBuilder(image.buffer, { name: image.name }));
  }

  return v2Payload(container, { ephemeral, files });
}

/**
 * Convenience wrapper for localized error cards.
 */
function buildErrorNotice(lang, key = 'errors.generic', { ephemeral = false, vars = {}, icon } = {}) {
  return buildNotice({
    title: t(lang, 'errors.title'),
    message: t(lang, key, vars),
    color: COLORS.danger,
    icon: icon ?? getEmoji('error'),
    ephemeral,
  });
}

/**
 * Convenience wrapper for localized success cards.
 */
function buildSuccessNotice(lang, titleKey, messageKey, vars = {}, icon) {
  return buildNotice({
    title: t(lang, titleKey),
    message: t(lang, messageKey, vars),
    color: COLORS.success,
    icon: icon ?? getEmoji('success'),
  });
}

module.exports = { buildNotice, buildErrorNotice, buildSuccessNotice };
