'use strict';

const buckets = new Map();

/**
 * Simple in-memory cooldown. Returns 0 when allowed,
 * or the remaining seconds when still cooling down.
 */
function checkCooldown(key, ms) {
  const now = Date.now();
  const expiresAt = buckets.get(key) ?? 0;
  if (expiresAt > now) return Math.ceil((expiresAt - now) / 1000);

  buckets.set(key, now + ms);
  if (buckets.size > 5000) {
    for (const [entry, expiry] of buckets) {
      if (expiry < now) buckets.delete(entry);
    }
  }
  return 0;
}

module.exports = { checkCooldown };
