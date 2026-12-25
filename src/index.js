'use strict';

const { assertRuntimeConfig } = require('./config');
const { getDatabase, closeDatabase } = require('./database');
const { createBot } = require('./bot');
const { validateBrandAssets } = require('./brand');
const { closeRenderer, warmRenderer } = require('./ui/image');
const { logger } = require('./utils/logger');

async function main() {
  // Claim the single-instance lock FIRST: a duplicate process must exit before
  // it opens the database or starts the scheduler, not after.
  const { acquireSingleInstanceLock } = require('./utils/single-instance');
  const lock = acquireSingleInstanceLock();
  if (!lock.ok) {
    logger.warn(`Another LOAYX instance is already running (pid ${lock.pid}); exiting to avoid duplicate replies.`);
    process.exit(0);
  }

  const { token } = assertRuntimeConfig();

  // Open the database first so a broken schema fails fast.
  getDatabase();
  logger.info('Database ready.');

  // Brand assets are validated once (file existence only - no image is loaded).
  const brand = validateBrandAssets();
  if (brand.ok) logger.info(`Brand assets ready (${brand.total} files).`);
  else
    logger.warn(
      `Brand assets missing ${brand.missing.length}/${brand.total}: ${brand.missing.slice(0, 5).join(', ')}`
    );

  const client = createBot();
  client.pauseStats = { count: 0, totalMs: 0 };
  require('./systems/scheduler').startScheduler(client);

  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`Received ${signal}. Shutting down...`);
    await closeRenderer().catch(() => {});
    client.destroy();
    closeDatabase();
    lock.release();
    process.exit(0);
  }

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));

  // Detects when the process itself is frozen (host or phone pausing it).
  let lastTick = Date.now();
  const watchdog = setInterval(() => {
    const now = Date.now();
    const lag = now - lastTick - 1000;
    if (lag > 1000) {
      client.pauseStats.count += 1;
      client.pauseStats.totalMs += lag;
      logger.warn(`Process was paused for ~${lag}ms - the host is freezing the bot.`);
    }
    lastTick = now;
  }, 1000);
  watchdog.unref();

  await client.login(token);

  // Warm the image renderer 5s after login so the first PNG is fast,
  // without spiking memory during startup/music playback.
  setTimeout(() => warmRenderer(), 5000).unref?.();
}

main().catch((error) => {
  logger.error(error.message || error);
  process.exit(1);
});
