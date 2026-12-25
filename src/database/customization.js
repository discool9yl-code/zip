'use strict';

const { getDatabase } = require('./index');
const { ensureUser } = require('./users');
const { DEFAULTS, getCosmetic } = require('../data/cosmetics');

const SLOT_BY_KIND = { theme: 'theme_id', frame: 'frame_id', background: 'background_id' };

function getCustomization(userId) {
  ensureUser(userId);
  const db = getDatabase();
  let row = db.prepare('SELECT * FROM profile_customization WHERE user_id = ?').get(userId);
  if (!row) {
    db.prepare('INSERT INTO profile_customization (user_id) VALUES (?)').run(userId);
    row = db.prepare('SELECT * FROM profile_customization WHERE user_id = ?').get(userId);
  }
  return { ...DEFAULTS, ...row };
}

/**
 * Equips a cosmetic if the user owns it in their inventory.
 * Returns { ok } or a failure reason.
 */
function equipCosmetic(userId, cosmeticId) {
  const cosmetic = getCosmetic(cosmeticId);
  if (!cosmetic) return { ok: false, reason: 'missing' };

  const slot = SLOT_BY_KIND[cosmetic.kind];
  if (!slot) return { ok: false, reason: 'missing' };

  ensureUser(userId);
  const db = getDatabase();

  if (cosmetic.price > 0) {
    const owned = db
      .prepare('SELECT 1 FROM inventory WHERE user_id = ? AND item_id = ?')
      .get(userId, cosmeticId);
    if (!owned) return { ok: false, reason: 'not-owned' };
  }

  getCustomization(userId);
  db.prepare(
    `UPDATE profile_customization SET ${slot} = ?, updated_at = datetime('now') WHERE user_id = ?`
  ).run(cosmeticId, userId);

  return { ok: true, cosmetic, customization: getCustomization(userId) };
}

/** Clears a slot back to the default cosmetic. */
function unequipCosmetic(userId, kind) {
  const slot = SLOT_BY_KIND[kind];
  if (!slot) return { ok: false, reason: 'missing' };

  const db = getDatabase();
  getCustomization(userId);
  db.prepare(`UPDATE profile_customization SET ${slot} = ? WHERE user_id = ?`).run(
    DEFAULTS[slot],
    userId
  );
  return { ok: true, customization: getCustomization(userId) };
}

/** Full dressed-up profile decoration: theme color, name frame and banner. */
function getProfileDecor(userId) {
  const customization = getCustomization(userId);
  const theme = getCosmetic(customization.theme_id) ?? getCosmetic(DEFAULTS.theme_id);
  const frame = getCosmetic(customization.frame_id) ?? getCosmetic(DEFAULTS.frame_id);
  const background = getCosmetic(customization.background_id) ?? getCosmetic(DEFAULTS.background_id);

  return { customization, theme, frame, background };
}

function addItemHistory(userId, itemId, action) {
  const db = getDatabase();
  db.prepare('INSERT INTO item_history (user_id, item_id, action) VALUES (?, ?, ?)').run(
    userId,
    itemId,
    action
  );
}

function getItemHistory(userId, limit = 10) {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM item_history WHERE user_id = ? ORDER BY id DESC LIMIT ?')
    .all(userId, limit)
    .map((row) => ({ ...row }));
}

module.exports = {
  SLOT_BY_KIND,
  getCustomization,
  equipCosmetic,
  unequipCosmetic,
  getProfileDecor,
  addItemHistory,
  getItemHistory,
};
