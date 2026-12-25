'use strict';

/**
 * Brand media helpers for Components V2.
 *
 * Discord cannot display a local file path. Media is therefore only sent as
 * a real message attachment and referenced with `attachment://<filename>`.
 * This is opt-in (LOAYX_BRAND_MEDIA=true) until it is verified inside Discord.
 */

const fs = require('node:fs');
const path = require('node:path');
const { AttachmentBuilder, MediaGalleryBuilder } = require('discord.js');
const { config } = require('../config');
const { getBrandAsset, assetsRoot } = require('./manager');

const bufferCache = new Map();

function readAssetBuffer(file) {
  if (!bufferCache.has(file)) bufferCache.set(file, fs.readFileSync(file));
  return bufferCache.get(file);
}

/**
 * Builds the attachment + `attachment://` reference for one brand asset.
 * Returns `{ files: [], url: null }` when attachments are disabled, the asset
 * is missing, or it has no raster version - never throws.
 */
function brandMedia(type, name) {
  if (!config.brandMedia) return { files: [], url: null, entry: null };

  const entry = getBrandAsset(type, name);
  if (!entry) return { files: [], url: null, entry: null };

  const relative = entry.relative.endsWith('.svg') ? entry.png : entry.relative;
  if (!relative) return { files: [], url: null, entry };
  const file = path.join(assetsRoot(), relative);
  if (!fs.existsSync(file)) return { files: [], url: null, entry };

  const filename = `loayx-${type}-${path.basename(relative)}`;
  const files = [new AttachmentBuilder(readAssetBuffer(file), { name: filename })];
  return { files, url: `attachment://${filename}`, entry };
}

/**
 * Appends the brand media to a V2 container (as a media gallery) and returns
 * the files to pass to the reply payload. No-op when media is unavailable.
 */
function attachBrandMedia(container, type, name) {
  const media = brandMedia(type, name);
  if (media.url) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({ media: { url: media.url } })
    );
  }
  return media.files;
}

function clearMediaCache() {
  bufferCache.clear();
}

module.exports = { brandMedia, attachBrandMedia, clearMediaCache };
