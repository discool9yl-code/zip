'use strict';

/**
 * Central PNG renderer: HTML template -> PNG through headless Chromium.
 *
 * - One shared browser instance, launched lazily.
 * - One shared page reused across renders (serialized), so repeated card
 *   renders skip browser/page startup costs.
 * - Small LRU cache keyed by the rendered HTML + dimensions.
 * - Any failure returns null so callers can fall back to the text UI.
 * - The bot keeps working when Chromium is unavailable.
 */

const crypto = require('node:crypto');
const { chromium } = require('playwright');
const { logger } = require('../../utils/logger');

const MAX_CACHE = 80;
const cache = new Map();
let browserPromise = null;
let sharedPage = null;
let sharedScale = null;
let renderChain = Promise.resolve();

function cacheKey(html, width, height, scale, omitBackground) {
  return crypto
    .createHash('sha1')
    .update(`${width}x${height}@${scale}:${omitBackground ? 'transparent' : 'opaque'}:${html}`)
    .digest('hex');
}

function getBrowser() {
  if (!browserPromise) {
    browserPromise = chromium.launch().catch((error) => {
      browserPromise = null;
      throw error;
    });
  }
  return browserPromise;
}

async function getPage(width, height, scale) {
  if (sharedPage && !sharedPage.isClosed() && sharedScale === scale) {
    await sharedPage.setViewportSize({ width, height }).catch(() => {});
    return sharedPage;
  }
  if (sharedPage) await sharedPage.close().catch(() => {});
  const browser = await getBrowser();
  sharedPage = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  sharedScale = scale;
  return sharedPage;
}

async function renderOnce(html, { width, height, scale, timeoutMs, omitBackground }) {
  const page = await getPage(width, height, scale);
  await page.setContent(html, { waitUntil: 'load', timeout: timeoutMs });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  return page.screenshot({ type: 'png', timeout: timeoutMs, omitBackground });
}

/**
 * Renders HTML to a PNG buffer.
 * @returns {Promise<Buffer|null>} null when rendering fails.
 */
function renderPng(html, { width = 900, height = 520, scale = 2, timeoutMs = 20000, omitBackground = false } = {}) {
  const key = cacheKey(html, width, height, scale, omitBackground);
  const cached = cache.get(key);
  if (cached) {
    // Refresh LRU position.
    cache.delete(key);
    cache.set(key, cached);
    return Promise.resolve(cached);
  }

  const run = async () => {
    try {
      const buffer = await renderOnce(html, { width, height, scale, timeoutMs, omitBackground });
      if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
      cache.set(key, buffer);
      return buffer;
    } catch (error) {
      logger.warn(`Image render failed: ${error.message}`);
      // A dead browser/page must not poison later renders.
      if (sharedPage) await sharedPage.close().catch(() => {});
      sharedPage = null;
      sharedScale = null;
      browserPromise = null;
      return null;
    }
  };

  // Serialize: one shared page cannot render twice at the same time.
  const result = renderChain.then(run, run);
  renderChain = result.catch(() => {});
  return result;
}

function clearImageCache() {
  cache.clear();
}

/** Launches the shared browser ahead of the first render (best effort), so the first image is not delayed by the Chromium cold start. */
async function warmRenderer() {
  try {
    await getBrowser();
    return true;
  } catch {
    return false;
  }
}

/** Closes the shared browser (called on bot shutdown). */
async function closeRenderer() {
  cache.clear();
  if (sharedPage) await sharedPage.close().catch(() => {});
  sharedPage = null;
  sharedScale = null;
  if (!browserPromise) return;
  const browser = await browserPromise.catch(() => null);
  browserPromise = null;
  if (browser) await browser.close().catch(() => {});
}

module.exports = { renderPng, clearImageCache, warmRenderer, closeRenderer };
