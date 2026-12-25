'use strict';

const { getDatabase } = require('./index');
const { addCoins } = require('./economy');
const { getCompanyType, hourlyIncome, upgradeCost } = require('../data/companies');

function getCompany(id) {
  return getDatabase().prepare('SELECT * FROM companies WHERE id = ?').get(id) ?? null;
}
function getOwnedCompany(guildId, ownerId) {
  return getDatabase().prepare("SELECT * FROM companies WHERE guild_id = ? AND owner_id = ? AND status = 'active'").get(guildId, ownerId) ?? null;
}
function listCompanies(guildId, limit = 5) {
  return getDatabase().prepare("SELECT * FROM companies WHERE guild_id = ? AND status = 'active' ORDER BY capital DESC LIMIT ?").all(guildId, limit);
}
function listEmployees(companyId) {
  return getDatabase().prepare("SELECT * FROM company_employees WHERE company_id = ? AND status = 'active'").all(companyId);
}

/** Creates a company and charges fee + capital atomically (with a ledger row). */
function createCompany({ guildId, ownerId, name, type, capital }) {
  const clean = String(name ?? '').trim();
  const spec = getCompanyType(type);
  const amount = Math.floor(Number(capital));
  if (!spec) return { ok: false, reason: 'type' };
  if (clean.length < 3 || clean.length > 32) return { ok: false, reason: 'name' };
  if (!Number.isInteger(amount) || amount < spec.minCapital) return { ok: false, reason: 'capital', min: spec.minCapital };

  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    if (db.prepare('SELECT id FROM companies WHERE guild_id = ? AND name = ? COLLATE NOCASE').get(guildId, clean)) {
      db.exec('ROLLBACK'); return { ok: false, reason: 'taken' };
    }
    if (db.prepare("SELECT id FROM companies WHERE guild_id = ? AND owner_id = ? AND status = 'active'").get(guildId, ownerId)) {
      db.exec('ROLLBACK'); return { ok: false, reason: 'owned' };
    }
    const cost = spec.fee + amount;
    const paid = db.prepare('UPDATE users SET coins = coins - ? WHERE id = ? AND coins >= ?').run(cost, ownerId, cost);
    if (Number(paid.changes) !== 1) { db.exec('ROLLBACK'); return { ok: false, reason: 'funds', cost }; }
    db.prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)').run(ownerId, -cost, 'company', `create:${type}`);
    const result = db.prepare('INSERT INTO companies (guild_id, owner_id, name, type, capital, treasury) VALUES (?, ?, ?, ?, ?, ?)').run(guildId, ownerId, clean, type, amount, 0);
    db.exec('COMMIT');
    return { ok: true, company: getCompany(Number(result.lastInsertRowid)), cost };
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    throw error;
  }
}

/** Collects one hour of income. The cooldown is claimed before paying. */
function collectIncome(companyId, ownerId) {
  const company = getCompany(companyId);
  if (!company) return { ok: false, reason: 'missing' };
  if (company.owner_id !== ownerId) return { ok: false, reason: 'owner' };
  const amount = hourlyIncome(company);
  const db = getDatabase();
  const claimed = db.prepare("UPDATE companies SET last_collected = datetime('now'), treasury = treasury + ?, xp = xp + 10, updated_at = datetime('now') WHERE id = ? AND (last_collected IS NULL OR last_collected <= datetime('now', '-1 hour'))").run(amount, companyId);
  if (Number(claimed.changes) !== 1) return { ok: false, reason: 'cooldown' };
  addCoins(ownerId, amount);
  return { ok: true, amount };
}

/** Upgrades one level by paying from the wallet atomically. */
function upgradeCompany(companyId, ownerId) {
  const company = getCompany(companyId);
  if (!company) return { ok: false, reason: 'missing' };
  if (company.owner_id !== ownerId) return { ok: false, reason: 'owner' };
  if (company.level >= 10) return { ok: false, reason: 'max' };
  const cost = upgradeCost(company);
  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const paid = db.prepare('UPDATE users SET coins = coins - ? WHERE id = ? AND coins >= ?').run(cost, ownerId, cost);
    if (Number(paid.changes) !== 1) { db.exec('ROLLBACK'); return { ok: false, reason: 'funds', cost }; }
    db.prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)').run(ownerId, -cost, 'company', `upgrade:${companyId}`);
    db.prepare("UPDATE companies SET level = level + 1, updated_at = datetime('now') WHERE id = ?").run(companyId);
    db.exec('COMMIT');
    return { ok: true, level: company.level + 1, cost };
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    throw error;
  }
}

function hireEmployee(companyId, ownerId, userId, salary = 0) {
  const company = getCompany(companyId);
  if (!company || company.owner_id !== ownerId) return { ok: false, reason: 'owner' };
  if (userId === ownerId) return { ok: false, reason: 'self' };
  const db = getDatabase();
  const existing = db.prepare('SELECT * FROM company_employees WHERE company_id = ? AND user_id = ?').get(companyId, userId);
  if (existing) {
    if (existing.status === 'active') return { ok: false, reason: 'already' };
    db.prepare("UPDATE company_employees SET status = 'active', salary = ?, joined_at = datetime('now') WHERE id = ?").run(Math.max(0, Math.floor(salary)), existing.id);
    return { ok: true };
  }
  db.prepare('INSERT INTO company_employees (company_id, user_id, salary) VALUES (?, ?, ?)').run(companyId, userId, Math.max(0, Math.floor(salary)));
  return { ok: true };
}

function fireEmployee(companyId, ownerId, userId) {
  const company = getCompany(companyId);
  if (!company || company.owner_id !== ownerId) return { ok: false, reason: 'owner' };
  const db = getDatabase();
  const result = db.prepare("UPDATE company_employees SET status = 'fired' WHERE company_id = ? AND user_id = ? AND status = 'active'").run(companyId, userId);
  return { ok: Number(result.changes) > 0 };
}

module.exports = { getCompany, getOwnedCompany, listCompanies, listEmployees, createCompany, collectIncome, upgradeCompany, hireEmployee, fireEmployee };
