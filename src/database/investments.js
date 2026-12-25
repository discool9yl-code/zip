'use strict';

/**
 * LOAYX bank & investments.
 *
 * One shared balance with the existing economy (users.coins / users.bank):
 * every purchase debits the wallet, every sale credits it, all inside
 * BEGIN IMMEDIATE transactions so concurrent clicks cannot double-spend.
 *
 * Asset kinds: stock, property, business - one engine for all three.
 */

const { getDatabase } = require('./index');
const { ensureUser, getUser } = require('./users');

const PRICE_TICK_MS = 5 * 60 * 1000;
const INCOME_COOLDOWN_MS = 6 * 60 * 60 * 1000;
const CHALLENGE_PRIZE = 25;
const MAX_QUANTITY = 50;

const ASSET_SEED = [
  // kind, id, ar, en, base price, volatility, hourly income, upgrade cost
  // Well-known companies as NEW virtual stocks: existing assets and holdings are untouched.
  ['stock', 'tesla', 'تسلا', 'Tesla', 850, 0.05, 0, 0],
  ['stock', 'microsoft', 'مايكروسوفت', 'Microsoft', 420, 0.03, 0, 0],
  ['stock', 'apple', 'أبل', 'Apple', 230, 0.03, 0, 0],
  ['stock', 'nvidia', 'إنفيديا', 'NVIDIA', 980, 0.07, 0, 0],
  ['stock', 'amazon', 'أمازون', 'Amazon', 190, 0.04, 0, 0],
  ['stock', 'google', 'جوجل', 'Google', 175, 0.035, 0, 0],
  ['stock', 'meta', 'ميتا', 'Meta', 520, 0.05, 0, 0],
  ['stock', 'netflix', 'نتفليكس', 'Netflix', 640, 0.045, 0, 0],
  ['stock', 'vltx', 'فولتكس', 'Voltix', 120, 0.12, 0, 0],
  ['stock', 'nvxa', 'نوفاكس', 'NovaX', 240, 0.16, 0, 0],
  ['stock', 'lumn', 'لومن', 'Lumen', 80, 0.1, 0, 0],
  ['stock', 'orbt', 'أوربت', 'Orbit', 320, 0.18, 0, 0],
  ['stock', 'pixl', 'بيكسل', 'Pixel', 64, 0.09, 0, 0],
  ['stock', 'aura', 'أورا', 'Aura', 500, 0.14, 0, 0],
  ['property', 'apartment', 'شقة', 'Apartment', 1200, 0.03, 40, 600],
  ['property', 'villa', 'فيلا', 'Villa', 4200, 0.03, 150, 1800],
  ['property', 'plot', 'أرض', 'Land plot', 800, 0.02, 20, 400],
  ['property', 'tower', 'برج', 'Tower', 12000, 0.02, 480, 4000],
  ['business', 'cafe', 'مقهى', 'Café', 1500, 0.04, 55, 700],
  ['business', 'studio', 'استوديو', 'Studio', 2600, 0.05, 95, 1100],
  ['business', 'market', 'متجر', 'Market', 3800, 0.04, 140, 1500],
  ['business', 'agency', 'وكالة', 'Agency', 7000, 0.06, 280, 2500],
];

function assetId(kind, id) {
  return `${kind}:${id}`;
}

/** Seeds the catalog once; never overwrites an existing price. */
function ensureSeeded() {
  const db = getDatabase();
  const insertAsset = db.prepare(
    'INSERT OR IGNORE INTO investment_assets (id, kind, name_ar, name_en, base_price, volatility, income, upgrade_cost) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const insertPrice = db.prepare(
    'INSERT OR IGNORE INTO investment_prices (asset_id, price, previous, updated_at) VALUES (?, ?, ?, ?)'
  );
  const now = Date.now();
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const [kind, id, ar, en, base, vol, income, upgrade] of ASSET_SEED) {
      const full = assetId(kind, id);
      insertAsset.run(full, kind, ar, en, base, vol, income, upgrade);
      insertPrice.run(full, base, base, now);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

/** Random-walk prices at most once every few minutes (lazy, no cron needed). */
function tickPrices(now = Date.now()) {
  const db = getDatabase();
  ensureSeeded();
  const row = db.prepare('SELECT MAX(updated_at) AS last FROM investment_prices').get();
  if (now - Number(row?.last ?? 0) < PRICE_TICK_MS) return false;

  const assets = db.prepare('SELECT a.id, a.base_price, a.volatility, p.price FROM investment_assets a JOIN investment_prices p ON p.asset_id = a.id').all();
  const update = db.prepare('UPDATE investment_prices SET price = ?, previous = ?, updated_at = ? WHERE asset_id = ?');
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const asset of assets) {
      const drift = (Math.random() * 2 - 1) * asset.volatility;
      const next = Math.max(
        Math.round(asset.base_price * 0.5),
        Math.min(Math.round(asset.base_price * 2), Math.round(asset.price * (1 + drift)))
      );
      update.run(next, asset.price, now, asset.id);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return true;
}

function listAssets(kind) {
  tickPrices();
  const db = getDatabase();
  return db
    .prepare(
      'SELECT a.*, p.price, p.previous FROM investment_assets a JOIN investment_prices p ON p.asset_id = a.id WHERE a.kind = ? ORDER BY a.base_price'
    )
    .all(kind);
}

function getAsset(assetIdValue) {
  tickPrices();
  const db = getDatabase();
  return db
    .prepare('SELECT a.*, p.price, p.previous FROM investment_assets a JOIN investment_prices p ON p.asset_id = a.id WHERE a.id = ?')
    .get(assetIdValue);
}

function getHolding(userId, assetIdValue) {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM investment_holdings WHERE user_id = ? AND asset_id = ?')
    .get(userId, assetIdValue);
}

function listHoldings(userId) {
  tickPrices();
  const db = getDatabase();
  return db
    .prepare(
      'SELECT h.*, a.kind, a.name_ar, a.name_en, a.income, a.upgrade_cost, p.price FROM investment_holdings h JOIN investment_assets a ON a.id = h.asset_id JOIN investment_prices p ON p.asset_id = h.asset_id WHERE h.user_id = ? ORDER BY a.kind, a.base_price'
    )
    .all(userId);
}

function portfolioValue(userId) {
  return listHoldings(userId).reduce((sum, holding) => sum + holding.quantity * holding.price, 0);
}

function netWorth(userId) {
  ensureUser(userId);
  const user = getUser(userId);
  return Number(user.coins) + Number(user.bank) + portfolioValue(userId);
}

function logLedger(db, userId, kind, assetIdValue, amount, balanceAfter) {
  db.prepare(
    'INSERT INTO investment_ledger (user_id, kind, asset_id, amount, balance_after, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(userId, kind, assetIdValue, amount, balanceAfter, Date.now());
}

function buy(userId, assetIdValue, quantity = 1) {
  const qty = Math.trunc(Number(quantity));
  if (!Number.isFinite(qty) || qty < 1 || qty > MAX_QUANTITY) return { ok: false, reason: 'quantity' };
  ensureUser(userId);
  const asset = getAsset(assetIdValue);
  if (!asset) return { ok: false, reason: 'notfound' };

  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const user = getUser(userId);
    const cost = asset.price * qty;
    if (Number(user.coins) < cost) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'funds', cost };
    }
    db.prepare("UPDATE users SET coins = coins - ?, updated_at = datetime('now') WHERE id = ?").run(cost, userId);
    const holding = getHolding(userId, assetIdValue);
    if (holding) {
      const total = holding.quantity + qty;
      const avg = Math.round((holding.avg_price * holding.quantity + cost) / total);
      db.prepare('UPDATE investment_holdings SET quantity = ?, avg_price = ? WHERE id = ?').run(total, avg, holding.id);
    } else {
      db.prepare(
        'INSERT INTO investment_holdings (user_id, asset_id, quantity, avg_price, acquired_at) VALUES (?, ?, ?, ?, ?)'
      ).run(userId, assetIdValue, qty, asset.price, Date.now());
    }
    const balance = Number(user.coins) - cost;
    logLedger(db, userId, 'buy', assetIdValue, -cost, balance);
    db.exec('COMMIT');
    return { ok: true, cost, balance, asset };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function sell(userId, assetIdValue, quantity = 1) {
  const qty = Math.trunc(Number(quantity));
  if (!Number.isFinite(qty) || qty < 1 || qty > MAX_QUANTITY) return { ok: false, reason: 'quantity' };
  ensureUser(userId);
  const asset = getAsset(assetIdValue);
  if (!asset) return { ok: false, reason: 'notfound' };

  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const holding = getHolding(userId, assetIdValue);
    if (!holding || holding.quantity < qty) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'ownership' };
    }
    const proceeds = asset.price * qty;
    db.prepare("UPDATE users SET coins = coins + ?, updated_at = datetime('now') WHERE id = ?").run(proceeds, userId);
    if (holding.quantity === qty) db.prepare('DELETE FROM investment_holdings WHERE id = ?').run(holding.id);
    else db.prepare('UPDATE investment_holdings SET quantity = quantity - ? WHERE id = ?').run(qty, holding.id);

    const user = getUser(userId);
    logLedger(db, userId, 'sell', assetIdValue, proceeds, Number(user.coins));
    db.exec('COMMIT');
    return { ok: true, proceeds, balance: Number(user.coins), asset };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function collectIncome(userId, assetIdValue, now = Date.now()) {
  ensureUser(userId);
  const asset = getAsset(assetIdValue);
  if (!asset) return { ok: false, reason: 'notfound' };

  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const holding = getHolding(userId, assetIdValue);
    if (!holding) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'ownership' };
    }
    const elapsed = now - Number(holding.last_claimed);
    if (elapsed < INCOME_COOLDOWN_MS) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'cooldown', remaining: INCOME_COOLDOWN_MS - elapsed };
    }
    const amount = Math.round(asset.income * holding.quantity * (1 + holding.upgrade_level * 0.25));
    db.prepare("UPDATE users SET coins = coins + ?, updated_at = datetime('now') WHERE id = ?").run(amount, userId);
    db.prepare('UPDATE investment_holdings SET last_claimed = ? WHERE id = ?').run(now, holding.id);
    const user = getUser(userId);
    logLedger(db, userId, 'income', assetIdValue, amount, Number(user.coins));
    db.exec('COMMIT');
    return { ok: true, amount, balance: Number(user.coins) };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function upgrade(userId, assetIdValue) {
  ensureUser(userId);
  const asset = getAsset(assetIdValue);
  if (!asset || !asset.upgrade_cost) return { ok: false, reason: 'upgrade' };

  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const holding = getHolding(userId, assetIdValue);
    if (!holding) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'ownership' };
    }
    const cost = asset.upgrade_cost * (holding.upgrade_level + 1);
    const user = getUser(userId);
    if (Number(user.coins) < cost) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'funds', cost };
    }
    db.prepare("UPDATE users SET coins = coins - ?, updated_at = datetime('now') WHERE id = ?").run(cost, userId);
    db.prepare('UPDATE investment_holdings SET upgrade_level = upgrade_level + 1 WHERE id = ?').run(holding.id);
    const balance = Number(user.coins) - cost;
    logLedger(db, userId, 'upgrade', assetIdValue, -cost, balance);
    db.exec('COMMIT');
    return { ok: true, cost, level: holding.upgrade_level + 1, balance };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

// ── Challenges (virtual rewards only - no wagering) ─────────────

function createChallenge({ guildId = null, challengerId, opponentId, game = 'rps' }) {
  if (challengerId === opponentId) return { ok: false, reason: 'self' };
  ensureUser(challengerId);
  ensureUser(opponentId);
  const db = getDatabase();
  const pending = db
    .prepare("SELECT id FROM challenges WHERE status IN ('pending','accepted') AND ((challenger_id = ? AND opponent_id = ?) OR (challenger_id = ? AND opponent_id = ?))")
    .get(challengerId, opponentId, opponentId, challengerId);
  if (pending) return { ok: false, reason: 'pending', id: pending.id };

  const now = Date.now();
  const result = db
    .prepare(
      'INSERT INTO challenges (guild_id, challenger_id, opponent_id, game, status, prize, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(guildId, challengerId, opponentId, game, 'pending', CHALLENGE_PRIZE, now, now);
  return { ok: true, id: Number(result.lastInsertRowid), prize: CHALLENGE_PRIZE };
}

function getChallenge(id) {
  return getDatabase().prepare('SELECT * FROM challenges WHERE id = ?').get(Number(id));
}

function listChallenges(guildId, limit = 5) {
  return getDatabase()
    .prepare('SELECT * FROM challenges WHERE guild_id = ? ORDER BY id DESC LIMIT ?')
    .all(guildId, limit);
}

const RPS_BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

function acceptChallenge(id, userId) {
  const db = getDatabase();
  const challenge = getChallenge(id);
  if (!challenge || challenge.opponent_id !== userId || challenge.status !== 'pending') {
    return { ok: false, reason: 'invalid' };
  }
  db.prepare("UPDATE challenges SET status = 'accepted', updated_at = ? WHERE id = ?").run(Date.now(), Number(id));
  return { ok: true };
}

/** Records one choice; resolves and pays the prize exactly once. */
function submitChoice(id, userId, choice) {
  if (!RPS_BEATS[choice]) return { ok: false, reason: 'choice' };
  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const challenge = getChallenge(id);
    if (!challenge || challenge.status === 'finished') {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'invalid' };
    }
    const isChallenger = challenge.challenger_id === userId;
    const isOpponent = challenge.opponent_id === userId;
    if (!isChallenger && !isOpponent) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'invalid' };
    }
    if (isChallenger && challenge.challenger_choice) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'chosen' };
    }
    if (isOpponent && challenge.opponent_choice) {
      db.exec('ROLLBACK');
      return { ok: false, reason: 'chosen' };
    }

    const challengerChoice = isChallenger ? choice : challenge.challenger_choice;
    const opponentChoice = isOpponent ? choice : challenge.opponent_choice;
    db.prepare(
      `UPDATE challenges SET challenger_choice = ?, opponent_choice = ?, status = ?, updated_at = ? WHERE id = ?`
    ).run(challengerChoice, opponentChoice, opponentChoice && challengerChoice ? 'ready' : 'accepted', Date.now(), Number(id));

    if (!challengerChoice || !opponentChoice) {
      db.exec('COMMIT');
      return { ok: true, waiting: true };
    }

    const winnerId =
      challengerChoice === opponentChoice
        ? null
        : RPS_BEATS[challengerChoice] === opponentChoice
          ? challenge.challenger_id
          : challenge.opponent_id;

    if (winnerId) {
      ensureUser(winnerId);
      db.prepare("UPDATE users SET coins = coins + ?, updated_at = datetime('now') WHERE id = ?").run(challenge.prize, winnerId);
      const user = getUser(winnerId);
      logLedger(db, winnerId, 'challenge', null, challenge.prize, Number(user.coins));
    }
    db.prepare("UPDATE challenges SET status = 'finished', winner_id = ?, updated_at = ? WHERE id = ?").run(winnerId, Date.now(), Number(id));
    db.exec('COMMIT');
    return {
      ok: true,
      winnerId,
      challengerChoice,
      opponentChoice,
      prize: winnerId ? challenge.prize : 0,
    };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

// ── Views ──────────────────────────────────────────────────────

function getLedger(userId, limit = 8) {
  return getDatabase()
    .prepare('SELECT * FROM investment_ledger WHERE user_id = ? ORDER BY id DESC LIMIT ?')
    .all(userId, limit);
}

function getWealthLeaderboard(limit = 10) {
  tickPrices();
  return getDatabase()
    .prepare(
      `SELECT u.id, u.username,
        u.coins + u.bank + COALESCE((
          SELECT SUM(h.quantity * p.price) FROM investment_holdings h
          JOIN investment_prices p ON p.asset_id = h.asset_id WHERE h.user_id = u.id
        ), 0) AS net
       FROM users u ORDER BY net DESC LIMIT ?`
    )
    .all(limit);
}

function getInvestorLeaderboard(limit = 10) {
  tickPrices();
  return getDatabase()
    .prepare(
      `SELECT u.id, u.username, COALESCE((
          SELECT SUM(h.quantity * p.price) FROM investment_holdings h
          JOIN investment_prices p ON p.asset_id = h.asset_id WHERE h.user_id = u.id
        ), 0) AS invested
       FROM users u ORDER BY invested DESC LIMIT ?`
    )
    .all(limit);
}

module.exports = {
  PRICE_TICK_MS,
  INCOME_COOLDOWN_MS,
  CHALLENGE_PRIZE,
  MAX_QUANTITY,
  RPS_BEATS,
  ensureSeeded,
  tickPrices,
  listAssets,
  getAsset,
  getHolding,
  listHoldings,
  portfolioValue,
  netWorth,
  buy,
  sell,
  collectIncome,
  upgrade,
  createChallenge,
  getChallenge,
  listChallenges,
  acceptChallenge,
  submitChoice,
  getLedger,
  getWealthLeaderboard,
  getInvestorLeaderboard,
};
