'use strict';

const { getDatabase } = require('./index');

function getTicketConfig(guildId) {
  const db = getDatabase();
  let row = db.prepare('SELECT * FROM ticket_config WHERE guild_id = ?').get(guildId);
  if (!row) {
    db.prepare('INSERT INTO ticket_config (guild_id) VALUES (?)').run(guildId);
    row = db.prepare('SELECT * FROM ticket_config WHERE guild_id = ?').get(guildId);
  }
  return { ...row };
}

function updateTicketConfig(guildId, fields) {
  const db = getDatabase();
  getTicketConfig(guildId);
  const allowed = ['panel_channel', 'log_channel', 'support_role'];
  for (const [key, value] of Object.entries(fields)) {
    if (!allowed.includes(key)) throw new Error(`Ticket field "${key}" cannot be edited.`);
    db.prepare(`UPDATE ticket_config SET ${key} = ? WHERE guild_id = ?`).run(value, guildId);
  }
  return getTicketConfig(guildId);
}

function addCategory(guildId, name, emoji = null) {
  const db = getDatabase();
  db.prepare(
    'INSERT INTO ticket_categories (guild_id, name, emoji) VALUES (?, ?, ?) ' +
      'ON CONFLICT (guild_id, name) DO UPDATE SET emoji = excluded.emoji'
  ).run(guildId, name, emoji);
  return listCategories(guildId);
}

function removeCategory(guildId, name) {
  const db = getDatabase();
  const category = db
    .prepare('SELECT id FROM ticket_categories WHERE guild_id = ? AND name = ?')
    .get(guildId, name);
  if (!category) return false;
  db.prepare('DELETE FROM ticket_categories WHERE id = ?').run(category.id);
  return true;
}

function listCategories(guildId) {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM ticket_categories WHERE guild_id = ? ORDER BY id')
    .all(guildId)
    .map((row) => ({ ...row }));
}

function findCategory(guildId, name) {
  const db = getDatabase();
  const row = db
    .prepare('SELECT * FROM ticket_categories WHERE guild_id = ? AND name = ?')
    .get(guildId, name);
  return row ? { ...row } : null;
}

/** Prevents one user from opening a second open ticket at the same time. */
function getOpenTicket(guildId, userId) {
  const db = getDatabase();
  const row = db
    .prepare("SELECT * FROM tickets WHERE guild_id = ? AND user_id = ? AND status = 'open'")
    .get(guildId, userId);
  return row ? { ...row } : null;
}

function createTicket(guildId, channelId, userId, categoryId) {
  const db = getDatabase();
  // One open ticket per user: the check and the insert happen inside the same
  // IMMEDIATE transaction, so a second concurrent request cannot slip through.
  db.exec('BEGIN IMMEDIATE');
  try {
    const open = db
      .prepare("SELECT id FROM tickets WHERE guild_id = ? AND user_id = ? AND status = 'open'")
      .get(guildId, userId);
    if (open) {
      db.exec('ROLLBACK');
      return null;
    }
    const result = db
      .prepare('INSERT INTO tickets (guild_id, channel_id, user_id, category_id) VALUES (?, ?, ?, ?)')
      .run(guildId, channelId, userId, categoryId);
    db.exec('COMMIT');
    return { ...db.prepare('SELECT * FROM tickets WHERE id = ?').get(Number(result.lastInsertRowid)) };
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    throw error;
  }
}

function closeTicket(channelId) {
  const db = getDatabase();
  const result = db
    .prepare("UPDATE tickets SET status = 'closed', closed_at = datetime('now') WHERE channel_id = ? AND status = 'open'")
    .run(channelId);
  return Number(result.changes) > 0;
}

function getTicketByChannel(channelId) {
  const db = getDatabase();
  const row = db.prepare('SELECT * FROM tickets WHERE channel_id = ? ORDER BY id DESC').get(channelId);
  return row ? { ...row } : null;
}

function listTickets(guildId, limit = 10) {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM tickets WHERE guild_id = ? ORDER BY id DESC LIMIT ?')
    .all(guildId, limit)
    .map((row) => ({ ...row }));
}

function claimTicket(ticketId, userId) {
  const db = getDatabase();
  const ticket = db.prepare('SELECT * FROM tickets WHERE id = ?').get(ticketId);
  if (!ticket || ticket.status !== 'open') return { ok: false, reason: 'missing' };
  if (ticket.claimed_by === userId) {
    db.prepare('UPDATE tickets SET claimed_by = NULL, claimed_at = NULL WHERE id = ?').run(ticketId);
    return { ok: true, claimed: false };
  }
  if (ticket.claimed_by) return { ok: false, reason: 'taken', claimedBy: ticket.claimed_by };
  db.prepare("UPDATE tickets SET claimed_by = ?, claimed_at = datetime('now') WHERE id = ?").run(userId, ticketId);
  return { ok: true, claimed: true };
}

function addTicketPoints(guildId, userId, points) {
  const db = getDatabase();
  db.prepare(
    `INSERT INTO ticket_points (guild_id, user_id, points) VALUES (?, ?, ?)
     ON CONFLICT (guild_id, user_id) DO UPDATE SET points = points + excluded.points`
  ).run(guildId, userId, Math.trunc(points));
  return getTicketPoints(guildId, userId);
}
function getTicketPoints(guildId, userId) {
  const row = getDatabase().prepare('SELECT points FROM ticket_points WHERE guild_id = ? AND user_id = ?').get(guildId, userId);
  return row ? Number(row.points) : 0;
}
function resetTicketPoints(guildId, userId) {
  getDatabase().prepare('DELETE FROM ticket_points WHERE guild_id = ? AND user_id = ?').run(guildId, userId);
}
function listTicketPoints(guildId, limit = 10) {
  return getDatabase().prepare('SELECT * FROM ticket_points WHERE guild_id = ? ORDER BY points DESC LIMIT ?').all(guildId, limit).map((r) => ({ ...r }));
}

module.exports = {
  getTicketConfig,
  updateTicketConfig,
  addCategory,
  removeCategory,
  listCategories,
  findCategory,
  getOpenTicket,
  createTicket,
  closeTicket,
  getTicketByChannel,
  listTickets,
  claimTicket,
  addTicketPoints,
  getTicketPoints,
  resetTicketPoints,
  listTicketPoints,
};
