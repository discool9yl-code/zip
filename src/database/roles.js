'use strict';

const { getDatabase } = require('./index');

function addAutoRole(guildId, roleId) {
  const db = getDatabase();
  db.prepare('INSERT OR IGNORE INTO autoroles (guild_id, role_id) VALUES (?, ?)').run(
    guildId,
    roleId
  );
}

function removeAutoRole(guildId, roleId) {
  const db = getDatabase();
  return (
    db.prepare('DELETE FROM autoroles WHERE guild_id = ? AND role_id = ?').run(guildId, roleId)
      .changes > 0
  );
}

function listAutoRoles(guildId) {
  const db = getDatabase();
  return db
    .prepare('SELECT role_id FROM autoroles WHERE guild_id = ?')
    .all(guildId)
    .map((row) => row.role_id);
}

function addSelfRole(guildId, roleId, label = null) {
  const db = getDatabase();
  db.prepare(
    'INSERT INTO selfroles (guild_id, role_id, label) VALUES (?, ?, ?) ' +
      'ON CONFLICT (guild_id, role_id) DO UPDATE SET label = excluded.label'
  ).run(guildId, roleId, label);
}

function removeSelfRole(guildId, roleId) {
  const db = getDatabase();
  return (
    db.prepare('DELETE FROM selfroles WHERE guild_id = ? AND role_id = ?').run(guildId, roleId)
      .changes > 0
  );
}

function listSelfRoles(guildId) {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM selfroles WHERE guild_id = ? ORDER BY role_id')
    .all(guildId)
    .map((row) => ({ ...row }));
}

module.exports = { addAutoRole, removeAutoRole, listAutoRoles, addSelfRole, removeSelfRole, listSelfRoles };
