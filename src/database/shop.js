'use strict';

const { getDatabase } = require('./index');
const { ensureUser, getUser } = require('./users');
const { SHOP_ITEMS } = require('../data/shop');
const { COSMETICS } = require('../data/cosmetics');
const { equipCosmetic, addItemHistory } = require('./customization');

function ensureShop(db) {
  const all = [
    ...SHOP_ITEMS.map((item) => ({ ...item, kind: item.kind ?? 'title' })),
    ...COSMETICS,
  ];
  for (const item of all) {
    db.prepare(
      `INSERT OR IGNORE INTO shop_items (id, name_en, name_ar, description_en, description_ar, price, rarity, kind)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      item.id,
      item.name_en,
      item.name_ar,
      item.description_en ?? '',
      item.description_ar ?? '',
      item.price,
      item.rarity,
      item.kind
    );
  }
}

function listShop() {
  const db = getDatabase();
  ensureShop(db);
  return db.prepare('SELECT * FROM shop_items ORDER BY price').all().map((row) => ({ ...row }));
}

function getItem(itemId) {
  const db = getDatabase();
  ensureShop(db);
  const row = db.prepare('SELECT * FROM shop_items WHERE id = ?').get(itemId);
  return row ? { ...row } : null;
}

function getInventory(userId) {
  ensureUser(userId);
  const db = getDatabase();
  return db
    .prepare(
      `SELECT inventory.item_id, inventory.quantity, shop_items.name_ar, shop_items.name_en, shop_items.rarity, shop_items.kind
       FROM inventory JOIN shop_items ON shop_items.id = inventory.item_id
       WHERE inventory.user_id = ? ORDER BY shop_items.price DESC`
    )
    .all(userId)
    .map((row) => ({ ...row }));
}

function addToInventory(db, userId, itemId, quantity = 1) {
  db.prepare(
    `INSERT INTO inventory (user_id, item_id, quantity) VALUES (?, ?, ?)
     ON CONFLICT (user_id, item_id) DO UPDATE SET quantity = quantity + excluded.quantity`
  ).run(userId, itemId, quantity);
}

function removeFromInventory(db, userId, itemId, quantity = 1) {
  const row = db
    .prepare('SELECT quantity FROM inventory WHERE user_id = ? AND item_id = ?')
    .get(userId, itemId);
  if (!row || row.quantity < quantity) return false;

  if (row.quantity === quantity) {
    db.prepare('DELETE FROM inventory WHERE user_id = ? AND item_id = ?').run(userId, itemId);
  } else {
    db.prepare('UPDATE inventory SET quantity = quantity - ? WHERE user_id = ? AND item_id = ?').run(
      quantity,
      userId,
      itemId
    );
  }
  return true;
}

function buyItem(userId, itemId) {
  const db = getDatabase();
  ensureUser(userId);
  ensureShop(db);
  const item = getItem(itemId);
  if (!item) return { ok: false, reason: 'missing' };

  db.exec('BEGIN IMMEDIATE');
  try {
    const user = getUser(userId);
    if (user.coins < item.price) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'funds' };
    }
    db.prepare("UPDATE users SET coins = coins - ?, updated_at = datetime('now') WHERE id = ?").run(
      item.price,
      userId
    );
    addToInventory(db, userId, itemId, 1);
    db.prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)').run(
      userId,
      -item.price,
      'shop-buy',
      itemId
    );
    db.exec('COMMIT');
    addItemHistory(userId, itemId, 'buy');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return { ok: true, item, balance: getUser(userId).coins };
}

function sellItem(userId, itemId) {
  const db = getDatabase();
  ensureUser(userId);
  const item = getItem(itemId);
  if (!item) return { ok: false, reason: 'missing' };

  db.exec('BEGIN IMMEDIATE');
  try {
    if (!removeFromInventory(db, userId, itemId, 1)) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'not-owned' };
    }
    const amount = Math.max(1, Math.floor(item.price / 2));
    db.prepare("UPDATE users SET coins = coins + ?, updated_at = datetime('now') WHERE id = ?").run(
      amount,
      userId
    );
    db.prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)').run(
      userId,
      amount,
      'shop-sell',
      itemId
    );
    db.exec('COMMIT');
    addItemHistory(userId, itemId, 'sell');
    return { ok: true, amount, item };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function useItem(userId, itemId, lang = 'ar') {
  const db = getDatabase();
  ensureUser(userId);
  const item = getItem(itemId);
  if (!item) return { ok: false, reason: 'missing' };

  const owned = db
    .prepare('SELECT quantity FROM inventory WHERE user_id = ? AND item_id = ?')
    .get(userId, itemId);
  if (!owned) return { ok: false, reason: 'not-owned' };

  if (item.kind !== 'title') {
    const result = equipCosmetic(userId, itemId);
    if (!result.ok) return result;
    return { ok: true, item, title: null, cosmetic: result.cosmetic };
  }

  const title = lang === 'ar' ? item.name_ar : item.name_en;
  db.prepare("UPDATE users SET title = ?, updated_at = datetime('now') WHERE id = ?").run(
    title,
    userId
  );
  return { ok: true, item, title };
}

function giftItem(fromId, toId, itemId) {
  if (fromId === toId) return { ok: false, reason: 'self' };
  const db = getDatabase();
  ensureUser(fromId);
  ensureUser(toId);
  const item = getItem(itemId);
  if (!item) return { ok: false, reason: 'missing' };

  db.exec('BEGIN IMMEDIATE');
  try {
    if (!removeFromInventory(db, fromId, itemId, 1)) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'not-owned' };
    }
    addToInventory(db, toId, itemId, 1);
    db.exec('COMMIT');
    addItemHistory(fromId, itemId, 'gift-out');
    addItemHistory(toId, itemId, 'gift-in');
    return { ok: true, item };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function createTradeOffer(fromId, toId, itemId) {
  if (fromId === toId) return { ok: false, reason: 'self' };
  const db = getDatabase();
  ensureUser(fromId);
  ensureUser(toId);
  const item = getItem(itemId);
  if (!item) return { ok: false, reason: 'missing' };

  const owned = db
    .prepare('SELECT quantity FROM inventory WHERE user_id = ? AND item_id = ?')
    .get(fromId, itemId);
  if (!owned) return { ok: false, reason: 'not-owned' };

  const result = db
    .prepare('INSERT INTO trade_offers (from_id, to_id, item_id, quantity) VALUES (?, ?, ?, 1)')
    .run(fromId, toId, itemId);

  return { ok: true, offerId: Number(result.lastInsertRowid), item };
}

function listTradeOffers(userId) {
  const db = getDatabase();
  return db
    .prepare("SELECT * FROM trade_offers WHERE to_id = ? AND status = 'pending' ORDER BY id DESC")
    .all(userId)
    .map((row) => ({ ...row }));
}

function resolveTrade(offerId, userId, accept) {
  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const offer = db
      .prepare("SELECT * FROM trade_offers WHERE id = ? AND to_id = ? AND status = 'pending'")
      .get(offerId, userId);
    if (!offer) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'missing' };
    }
    if (!accept) {
      db.prepare("UPDATE trade_offers SET status = 'declined' WHERE id = ?").run(offerId);
      db.exec('COMMIT');
      return { ok: true, declined: true };
    }
    if (!removeFromInventory(db, offer.from_id, offer.item_id, offer.quantity)) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'not-owned' };
    }
    addToInventory(db, offer.to_id, offer.item_id, offer.quantity);
    db.prepare("UPDATE trade_offers SET status = 'accepted' WHERE id = ?").run(offerId);
    db.exec('COMMIT');
    addItemHistory(offer.from_id, offer.item_id, 'trade-out');
    addItemHistory(offer.to_id, offer.item_id, 'trade-in');
    return { ok: true, offer };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

module.exports = {
  listShop,
  getItem,
  getInventory,
  buyItem,
  sellItem,
  useItem,
  giftItem,
  createTradeOffer,
  listTradeOffers,
  resolveTrade,
};
