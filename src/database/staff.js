'use strict';
const { getDatabase } = require('./index');

function getStaffConfig(guildId) {
  const db = getDatabase();
  let row = db.prepare('SELECT * FROM staff_config WHERE guild_id = ?').get(guildId);
  if (!row) {
    db.prepare('INSERT INTO staff_config (guild_id) VALUES (?)').run(guildId);
    row = db.prepare('SELECT * FROM staff_config WHERE guild_id = ?').get(guildId);
  }
  return { ...row };
}

function updateStaffConfig(guildId, fields) {
  const db = getDatabase();
  getStaffConfig(guildId);
  const allowed = ['review_channel_id', 'staff_role_id'];
  for (const [key, value] of Object.entries(fields)) {
    if (!allowed.includes(key)) throw new Error(`Staff field "${key}" cannot be edited.`);
    db.prepare(`UPDATE staff_config SET ${key} = ? WHERE guild_id = ?`).run(value, guildId);
  }
  return getStaffConfig(guildId);
}

function addStaffMember(guildId, userId, roleName = 'عضو طاقم') {
  getDatabase()
    .prepare(
      `INSERT INTO staff_members (guild_id, user_id, role_name) VALUES (?, ?, ?)
       ON CONFLICT (guild_id, user_id) DO UPDATE SET status = 'active', role_name = excluded.role_name`
    )
    .run(guildId, userId, roleName);
  return getStaffMember(guildId, userId);
}

function removeStaffMember(guildId, userId) {
  return getDatabase().prepare('DELETE FROM staff_members WHERE guild_id = ? AND user_id = ?').run(guildId, userId).changes > 0;
}

function getStaffMember(guildId, userId) {
  const row = getDatabase().prepare('SELECT * FROM staff_members WHERE guild_id = ? AND user_id = ?').get(guildId, userId);
  return row ? { ...row } : null;
}

function listStaff(guildId) {
  return getDatabase().prepare('SELECT * FROM staff_members WHERE guild_id = ? ORDER BY points DESC, joined_at ASC').all(guildId).map((r) => ({ ...r }));
}

function addStaffPoints(guildId, userId, points) {
  const member = getStaffMember(guildId, userId) || addStaffMember(guildId, userId);
  getDatabase().prepare('UPDATE staff_members SET points = points + ? WHERE guild_id = ? AND user_id = ?').run(Math.trunc(points), guildId, userId);
  return getStaffMember(guildId, userId) || member;
}

function setStaffStatus(guildId, userId, status) {
  return getDatabase().prepare('UPDATE staff_members SET status = ? WHERE guild_id = ? AND user_id = ?').run(status, guildId, userId).changes > 0;
}

function setStaffRoleName(guildId, userId, roleName) {
  return getDatabase().prepare('UPDATE staff_members SET role_name = ? WHERE guild_id = ? AND user_id = ?').run(roleName, guildId, userId).changes > 0;
}

function createApplication(guildId, userId, answers) {
  const info = getDatabase().prepare('INSERT INTO staff_applications (guild_id, user_id, answers) VALUES (?, ?, ?)').run(guildId, userId, answers);
  return Number(info.lastInsertRowid);
}

function getApplication(id) {
  const row = getDatabase().prepare('SELECT * FROM staff_applications WHERE id = ?').get(id);
  return row ? { ...row } : null;
}

function setApplicationStatus(id, status) {
  getDatabase().prepare('UPDATE staff_applications SET status = ? WHERE id = ?').run(status, id);
}

function hasPendingApplication(guildId, userId) {
  return Boolean(getDatabase().prepare("SELECT 1 FROM staff_applications WHERE guild_id = ? AND user_id = ? AND status = 'pending'").get(guildId, userId));
}

function logStaffAction(guildId, userId, action, details = '') {
  getDatabase().prepare('INSERT INTO staff_log (guild_id, user_id, action, details) VALUES (?, ?, ?, ?)').run(guildId, userId, action, String(details).slice(0, 300));
}

function listStaffLog(guildId, limit = 10) {
  return getDatabase().prepare('SELECT * FROM staff_log WHERE guild_id = ? ORDER BY id DESC LIMIT ?').all(guildId, limit).map((r) => ({ ...r }));
}

module.exports = { logStaffAction, listStaffLog, getStaffConfig, updateStaffConfig, addStaffMember, removeStaffMember, getStaffMember, listStaff, addStaffPoints, setStaffStatus, setStaffRoleName, createApplication, getApplication, setApplicationStatus, hasPendingApplication };
