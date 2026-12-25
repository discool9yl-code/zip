'use strict';

/**
 * Database migrations, applied in order and tracked with SQLite's
 * built-in "user_version" counter.
 *
 * To change the database structure later:
 *   1. Add a new migration object with the next version number.
 *   2. Never edit an old migration - it has already run on your database.
 */
const MIGRATIONS = [
  {
    version: 1,
    name: 'create users table',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id          TEXT PRIMARY KEY,
          username    TEXT,
          language    TEXT NOT NULL DEFAULT 'en',
          xp          INTEGER NOT NULL DEFAULT 0,
          level       INTEGER NOT NULL DEFAULT 1,
          reputation  INTEGER NOT NULL DEFAULT 0,
          coins       INTEGER NOT NULL DEFAULT 0,
          created_at  TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_users_level ON users (level);
      `);
    },
  },
  {
    version: 2,
    name: 'guild settings, warnings, auto replies, daily claims',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS guild_settings (
          guild_id           TEXT PRIMARY KEY,
          welcome_channel_id TEXT,
          welcome_message    TEXT,
          antilink           INTEGER NOT NULL DEFAULT 0,
          updated_at         TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS warnings (
          id           INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id     TEXT NOT NULL,
          user_id      TEXT NOT NULL,
          moderator_id TEXT NOT NULL,
          reason       TEXT,
          created_at   TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_warnings_lookup ON warnings (guild_id, user_id);
        CREATE TABLE IF NOT EXISTS auto_replies (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id   TEXT NOT NULL,
          trigger    TEXT NOT NULL,
          response   TEXT NOT NULL,
          UNIQUE (guild_id, trigger)
        );
        CREATE TABLE IF NOT EXISTS daily_claims (
          user_id    TEXT PRIMARY KEY,
          last_claim TEXT NOT NULL
        );
      `);
    },
  },
  {
    version: 3,
    name: 'profiles, bank, transactions, reputation, friends, achievements',
    up(db) {
      db.exec(`
        ALTER TABLE users ADD COLUMN bio TEXT;
        ALTER TABLE users ADD COLUMN title TEXT;
        ALTER TABLE users ADD COLUMN bank INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE users ADD COLUMN message_count INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE users ADD COLUMN language_set INTEGER NOT NULL DEFAULT 0;

        ALTER TABLE guild_settings ADD COLUMN prefix TEXT;
        ALTER TABLE guild_settings ADD COLUMN language TEXT;

        CREATE TABLE IF NOT EXISTS transactions (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id    TEXT NOT NULL,
          amount     INTEGER NOT NULL,
          kind       TEXT NOT NULL,
          note       TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions (user_id, id DESC);

        CREATE TABLE IF NOT EXISTS reputation_log (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          giver_id    TEXT NOT NULL,
          receiver_id TEXT NOT NULL,
          created_at  TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_reputation_giver ON reputation_log (giver_id, created_at);

        CREATE TABLE IF NOT EXISTS friends (
          user_id    TEXT NOT NULL,
          friend_id  TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          PRIMARY KEY (user_id, friend_id)
        );

        CREATE TABLE IF NOT EXISTS friend_requests (
          from_id    TEXT NOT NULL,
          to_id      TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          PRIMARY KEY (from_id, to_id)
        );

        CREATE TABLE IF NOT EXISTS user_achievements (
          user_id        TEXT NOT NULL,
          achievement_id TEXT NOT NULL,
          unlocked_at    TEXT NOT NULL DEFAULT (datetime('now')),
          PRIMARY KEY (user_id, achievement_id)
        );

        CREATE TABLE IF NOT EXISTS weekly_claims (
          user_id    TEXT PRIMARY KEY,
          last_claim TEXT NOT NULL
        );
      `);
    },
  },
  {
    version: 4,
    name: 'command settings, moderation cases, protection, logs, security events',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS command_settings (
          guild_id         TEXT NOT NULL,
          command_name     TEXT NOT NULL,
          enabled          INTEGER NOT NULL DEFAULT 1,
          allowed_channels TEXT,
          allowed_roles    TEXT,
          PRIMARY KEY (guild_id, command_name)
        );

        CREATE TABLE IF NOT EXISTS moderation_cases (
          id           INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id     TEXT NOT NULL,
          case_number  INTEGER NOT NULL,
          action       TEXT NOT NULL,
          target_id    TEXT NOT NULL,
          moderator_id TEXT NOT NULL,
          reason       TEXT,
          created_at   TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE (guild_id, case_number)
        );
        CREATE INDEX IF NOT EXISTS idx_cases_target ON moderation_cases (guild_id, target_id);

        CREATE TABLE IF NOT EXISTS protection_config (
          guild_id       TEXT PRIMARY KEY,
          antispam       INTEGER NOT NULL DEFAULT 0,
          antiraid       INTEGER NOT NULL DEFAULT 0,
          antibot        INTEGER NOT NULL DEFAULT 0,
          verification   INTEGER NOT NULL DEFAULT 0,
          verify_role    TEXT,
          verify_channel TEXT,
          raid_threshold INTEGER NOT NULL DEFAULT 5,
          updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS security_events (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id   TEXT NOT NULL,
          kind       TEXT NOT NULL,
          detail     TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_security_guild ON security_events (guild_id, id DESC);

        CREATE TABLE IF NOT EXISTS logs_config (
          guild_id   TEXT PRIMARY KEY,
          channel_id TEXT,
          events     TEXT,
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
      `);
    },
  },
  {
    version: 5,
    name: 'game scores and game history',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS game_scores (
          user_id     TEXT NOT NULL,
          game        TEXT NOT NULL,
          points      INTEGER NOT NULL DEFAULT 0,
          wins        INTEGER NOT NULL DEFAULT 0,
          played      INTEGER NOT NULL DEFAULT 0,
          best_streak INTEGER NOT NULL DEFAULT 0,
          updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
          PRIMARY KEY (user_id, game)
        );

        CREATE TABLE IF NOT EXISTS game_history (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id    TEXT NOT NULL,
          game       TEXT NOT NULL,
          points     INTEGER NOT NULL,
          correct    INTEGER NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_game_history_time ON game_history (created_at);
        CREATE INDEX IF NOT EXISTS idx_game_history_user ON game_history (user_id, id DESC);
      `);
    },
  },
  {
    version: 6,
    name: 'shop, inventory and trade offers',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS shop_items (
          id             TEXT PRIMARY KEY,
          name_en        TEXT NOT NULL,
          name_ar        TEXT NOT NULL,
          description_en TEXT,
          description_ar TEXT,
          price          INTEGER NOT NULL,
          rarity         TEXT NOT NULL DEFAULT 'common',
          kind           TEXT NOT NULL DEFAULT 'title'
        );

        CREATE TABLE IF NOT EXISTS inventory (
          user_id     TEXT NOT NULL,
          item_id     TEXT NOT NULL,
          quantity    INTEGER NOT NULL DEFAULT 1,
          acquired_at TEXT NOT NULL DEFAULT (datetime('now')),
          PRIMARY KEY (user_id, item_id)
        );

        CREATE TABLE IF NOT EXISTS trade_offers (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          from_id    TEXT NOT NULL,
          to_id      TEXT NOT NULL,
          item_id    TEXT NOT NULL,
          quantity   INTEGER NOT NULL DEFAULT 1,
          status     TEXT NOT NULL DEFAULT 'pending',
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_trade_target ON trade_offers (to_id, status);
      `);
    },
  },
  {
    version: 7,
    name: 'giveaways, polls, tickets, suggestions, starboard, autoroles, analytics',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS giveaways (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id   TEXT NOT NULL,
          channel_id TEXT NOT NULL,
          message_id TEXT,
          host_id    TEXT NOT NULL,
          prize      TEXT NOT NULL,
          winners    INTEGER NOT NULL DEFAULT 1,
          ends_at    INTEGER NOT NULL,
          ended      INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS giveaway_entries (
          giveaway_id INTEGER NOT NULL,
          user_id     TEXT NOT NULL,
          PRIMARY KEY (giveaway_id, user_id)
        );
        CREATE INDEX IF NOT EXISTS idx_giveaways_pending ON giveaways (ended, ends_at);

        CREATE TABLE IF NOT EXISTS polls (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id   TEXT NOT NULL,
          channel_id TEXT NOT NULL,
          message_id TEXT,
          author_id  TEXT NOT NULL,
          question   TEXT NOT NULL,
          options    TEXT NOT NULL,
          ends_at    INTEGER,
          ended      INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS poll_votes (
          poll_id      INTEGER NOT NULL,
          user_id      TEXT NOT NULL,
          option_index INTEGER NOT NULL,
          PRIMARY KEY (poll_id, user_id)
        );

        CREATE TABLE IF NOT EXISTS ticket_config (
          guild_id      TEXT PRIMARY KEY,
          panel_channel TEXT,
          log_channel   TEXT,
          support_role  TEXT
        );
        CREATE TABLE IF NOT EXISTS ticket_categories (
          id       INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id TEXT NOT NULL,
          name     TEXT NOT NULL,
          emoji    TEXT,
          UNIQUE (guild_id, name)
        );
        CREATE TABLE IF NOT EXISTS tickets (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id    TEXT NOT NULL,
          channel_id  TEXT NOT NULL,
          user_id     TEXT NOT NULL,
          category_id INTEGER,
          status      TEXT NOT NULL DEFAULT 'open',
          created_at  TEXT NOT NULL DEFAULT (datetime('now')),
          closed_at   TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_tickets_guild ON tickets (guild_id, status);

        CREATE TABLE IF NOT EXISTS suggestion_config (
          guild_id   TEXT PRIMARY KEY,
          channel_id TEXT
        );
        CREATE TABLE IF NOT EXISTS suggestions (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id   TEXT NOT NULL,
          message_id TEXT,
          author_id  TEXT NOT NULL,
          content    TEXT NOT NULL,
          status     TEXT NOT NULL DEFAULT 'pending',
          reason     TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS suggestion_votes (
          suggestion_id INTEGER NOT NULL,
          user_id       TEXT NOT NULL,
          vote          INTEGER NOT NULL,
          PRIMARY KEY (suggestion_id, user_id)
        );

        CREATE TABLE IF NOT EXISTS starboard_config (
          guild_id          TEXT PRIMARY KEY,
          channel_id        TEXT,
          threshold         INTEGER NOT NULL DEFAULT 3,
          excluded_channels TEXT,
          excluded_roles    TEXT
        );
        CREATE TABLE IF NOT EXISTS starboard_entries (
          guild_id            TEXT NOT NULL,
          source_message_id   TEXT NOT NULL,
          starboard_message_id TEXT,
          author_id           TEXT NOT NULL,
          source_channel_id   TEXT NOT NULL,
          stars               INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (guild_id, source_message_id)
        );

        CREATE TABLE IF NOT EXISTS autoroles (
          guild_id TEXT NOT NULL,
          role_id  TEXT NOT NULL,
          PRIMARY KEY (guild_id, role_id)
        );
        CREATE TABLE IF NOT EXISTS selfroles (
          guild_id TEXT NOT NULL,
          role_id  TEXT NOT NULL,
          label    TEXT,
          PRIMARY KEY (guild_id, role_id)
        );

        CREATE TABLE IF NOT EXISTS analytics_daily (
          guild_id TEXT NOT NULL,
          day      TEXT NOT NULL,
          messages INTEGER NOT NULL DEFAULT 0,
          joins    INTEGER NOT NULL DEFAULT 0,
          leaves   INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (guild_id, day)
        );
        CREATE TABLE IF NOT EXISTS activity_users (
          guild_id    TEXT NOT NULL,
          user_id     TEXT NOT NULL,
          messages    INTEGER NOT NULL DEFAULT 0,
          last_active TEXT,
          PRIMARY KEY (guild_id, user_id)
        );
      `);
    },
  },
  {
    version: 8,
    name: 'missions, seasons, customization and collection history',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS mission_progress (
          user_id    TEXT NOT NULL,
          mission_id TEXT NOT NULL,
          period_key TEXT NOT NULL,
          progress   INTEGER NOT NULL DEFAULT 0,
          claimed    INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (user_id, mission_id, period_key)
        );

        CREATE TABLE IF NOT EXISTS seasons (
          id        INTEGER PRIMARY KEY AUTOINCREMENT,
          name      TEXT NOT NULL,
          starts_at INTEGER NOT NULL,
          ends_at   INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS season_progress (
          user_id   TEXT NOT NULL,
          season_id INTEGER NOT NULL,
          xp        INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (user_id, season_id)
        );
        CREATE INDEX IF NOT EXISTS idx_season_progress ON season_progress (season_id, xp DESC);

        CREATE TABLE IF NOT EXISTS season_claims (
          user_id   TEXT NOT NULL,
          season_id INTEGER NOT NULL,
          level     INTEGER NOT NULL,
          PRIMARY KEY (user_id, season_id, level)
        );

        CREATE TABLE IF NOT EXISTS profile_customization (
          user_id       TEXT PRIMARY KEY,
          theme_id      TEXT,
          frame_id      TEXT,
          background_id TEXT,
          updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS item_history (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id    TEXT NOT NULL,
          item_id    TEXT NOT NULL,
          action     TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_item_history_user ON item_history (user_id, id DESC);
      `);
    },
  },
  {
    version: 9,
    name: 'music configuration',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS music_config (
          guild_id       TEXT PRIMARY KEY,
          dj_role        TEXT,
          default_volume INTEGER NOT NULL DEFAULT 80,
          music_channel  TEXT,
          panel_enabled  INTEGER NOT NULL DEFAULT 1,
          updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
        );
      `);
    },
  },
  {
    version: 10,
    name: 'bank investments, holdings, ledger and challenges',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS investment_assets (
          id            TEXT PRIMARY KEY,
          kind          TEXT NOT NULL,
          name_ar       TEXT NOT NULL,
          name_en       TEXT NOT NULL,
          base_price    INTEGER NOT NULL,
          volatility    REAL NOT NULL DEFAULT 0.05,
          income        INTEGER NOT NULL DEFAULT 0,
          upgrade_cost  INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS investment_prices (
          asset_id   TEXT PRIMARY KEY,
          price      INTEGER NOT NULL,
          previous   INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS investment_holdings (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id       TEXT NOT NULL,
          asset_id      TEXT NOT NULL,
          quantity      INTEGER NOT NULL DEFAULT 1,
          avg_price     INTEGER NOT NULL DEFAULT 0,
          upgrade_level INTEGER NOT NULL DEFAULT 0,
          last_claimed  INTEGER NOT NULL DEFAULT 0,
          acquired_at   INTEGER NOT NULL,
          UNIQUE (user_id, asset_id)
        );
        CREATE TABLE IF NOT EXISTS investment_ledger (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id       TEXT NOT NULL,
          kind          TEXT NOT NULL,
          asset_id      TEXT,
          amount        INTEGER NOT NULL,
          balance_after INTEGER,
          created_at    INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS challenges (
          id                INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id          TEXT,
          challenger_id     TEXT NOT NULL,
          opponent_id       TEXT NOT NULL,
          game              TEXT NOT NULL DEFAULT 'rps',
          status            TEXT NOT NULL DEFAULT 'pending',
          challenger_choice TEXT,
          opponent_choice   TEXT,
          winner_id         TEXT,
          prize             INTEGER NOT NULL DEFAULT 0,
          created_at        INTEGER NOT NULL,
          updated_at        INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_holdings_user ON investment_holdings (user_id);
        CREATE INDEX IF NOT EXISTS idx_ledger_user ON investment_ledger (user_id);
        CREATE INDEX IF NOT EXISTS idx_challenges_status ON challenges (status);
      `);
    },
  },
  {
    version: 11,
    name: 'dedicated bank and music channels',
    up(db) {
      db.exec(`
        ALTER TABLE guild_settings ADD COLUMN bank_channel_id TEXT;
        ALTER TABLE guild_settings ADD COLUMN music_channel_id TEXT;
        ALTER TABLE guild_settings ADD COLUMN music_voice_channel_id TEXT;
      `);
    },
  },
  {
    version: 12,
    name: 'bank loans',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS loans (
          id               INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id         TEXT NOT NULL,
          borrower_id      TEXT NOT NULL,
          principal        INTEGER NOT NULL,
          remaining_amount INTEGER NOT NULL,
          interest_rate    REAL NOT NULL,
          total_due        INTEGER NOT NULL,
          paid_amount      INTEGER NOT NULL DEFAULT 0,
          status           TEXT NOT NULL DEFAULT 'active',
          created_at       TEXT NOT NULL DEFAULT (datetime('now')),
          due_at           TEXT NOT NULL,
          updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_loans_borrower ON loans (guild_id, borrower_id, status);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_loans_one_active ON loans (guild_id, borrower_id) WHERE status = 'active';
      `);
    },
  },
  {
    version: 13,
    name: 'jobs and employment',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS user_jobs (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id      TEXT NOT NULL,
          user_id       TEXT NOT NULL,
          job_id        TEXT NOT NULL,
          level         INTEGER NOT NULL DEFAULT 1,
          xp            INTEGER NOT NULL DEFAULT 0,
          total_earned  INTEGER NOT NULL DEFAULT 0,
          status        TEXT NOT NULL DEFAULT 'active',
          hired_at      TEXT NOT NULL DEFAULT (datetime('now')),
          last_work     TEXT,
          ended_at      TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_user_jobs ON user_jobs (guild_id, user_id, status);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_user_jobs_one_active ON user_jobs (guild_id, user_id) WHERE status = 'active';
      `);
    },
  },
  {
    version: 14,
    name: 'companies',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS companies (
          id             INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id       TEXT NOT NULL,
          owner_id       TEXT NOT NULL,
          name           TEXT NOT NULL,
          type           TEXT NOT NULL,
          capital        INTEGER NOT NULL,
          treasury       INTEGER NOT NULL DEFAULT 0,
          level          INTEGER NOT NULL DEFAULT 1,
          xp             INTEGER NOT NULL DEFAULT 0,
          status         TEXT NOT NULL DEFAULT 'active',
          last_collected TEXT,
          created_at     TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE UNIQUE INDEX IF NOT EXISTS idx_companies_name ON companies (guild_id, name COLLATE NOCASE);
        CREATE INDEX IF NOT EXISTS idx_companies_owner ON companies (guild_id, owner_id, status);
        CREATE TABLE IF NOT EXISTS company_employees (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          company_id INTEGER NOT NULL,
          user_id    TEXT NOT NULL,
          salary     INTEGER NOT NULL DEFAULT 0,
          status     TEXT NOT NULL DEFAULT 'active',
          joined_at  TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE (company_id, user_id)
        );
      `);
    },
  },
  {
    version: 15,
    name: 'heists log',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS heists (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id   TEXT NOT NULL,
          thief_id   TEXT NOT NULL,
          victim_id  TEXT NOT NULL,
          amount     INTEGER NOT NULL,
          success    INTEGER NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_heists_thief ON heists (guild_id, thief_id, created_at DESC);
      `);
    },
  },
  {
    version: 16,
    name: 'per-guild member index',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS member_guilds (
          guild_id  TEXT NOT NULL,
          user_id   TEXT NOT NULL,
          first_seen TEXT NOT NULL DEFAULT (datetime('now')),
          last_seen  TEXT NOT NULL DEFAULT (datetime('now')),
          PRIMARY KEY (guild_id, user_id)
        );
        CREATE INDEX IF NOT EXISTS idx_member_guilds_user ON member_guilds (user_id);
      `);
    },
  },
  {
    version: 17,
    name: 'opt-in xp per guild',
    up(db) {
      // XP/levels stay OFF until an admin enables them for that server.
      db.exec(`ALTER TABLE guild_settings ADD COLUMN xp_enabled INTEGER NOT NULL DEFAULT 0;`);
    },
  },
  {
    version: 18,
    name: 'temp voice, staff system, ticket claims',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS temp_voice_config (
          guild_id          TEXT PRIMARY KEY,
          creator_channel_id TEXT,
          category_id        TEXT,
          control_channel_id TEXT
        );
        CREATE TABLE IF NOT EXISTS temp_voice_channels (
          channel_id TEXT PRIMARY KEY,
          guild_id   TEXT NOT NULL,
          owner_id   TEXT NOT NULL,
          panel_message_id TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_tempvoice_guild ON temp_voice_channels (guild_id);
        CREATE TABLE IF NOT EXISTS staff_config (
          guild_id          TEXT PRIMARY KEY,
          review_channel_id TEXT,
          staff_role_id     TEXT
        );
        CREATE TABLE IF NOT EXISTS staff_members (
          guild_id TEXT NOT NULL,
          user_id  TEXT NOT NULL,
          role_name TEXT NOT NULL DEFAULT 'عضو طاقم',
          points   INTEGER NOT NULL DEFAULT 0,
          status   TEXT NOT NULL DEFAULT 'active',
          joined_at TEXT NOT NULL DEFAULT (datetime('now')),
          PRIMARY KEY (guild_id, user_id)
        );
        CREATE TABLE IF NOT EXISTS staff_applications (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id   TEXT NOT NULL,
          user_id    TEXT NOT NULL,
          answers    TEXT NOT NULL DEFAULT '',
          status     TEXT NOT NULL DEFAULT 'pending',
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        ALTER TABLE tickets ADD COLUMN claimed_by TEXT;
        ALTER TABLE tickets ADD COLUMN claimed_at TEXT;
      `);
    },
  },
  {
    version: 19,
    name: 'staff log, ticket points, tempvoice trust, protection honeypot/admin-grant, autoreply + games channel settings',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS staff_log (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          guild_id   TEXT NOT NULL,
          user_id    TEXT,
          action     TEXT NOT NULL,
          details    TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS ticket_points (
          guild_id TEXT NOT NULL,
          user_id  TEXT NOT NULL,
          points   INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (guild_id, user_id)
        );
        CREATE TABLE IF NOT EXISTS temp_voice_trusted (
          channel_id TEXT NOT NULL,
          user_id    TEXT NOT NULL,
          PRIMARY KEY (channel_id, user_id)
        );
        ALTER TABLE temp_voice_channels ADD COLUMN waiting_enabled INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE temp_voice_channels ADD COLUMN waiting_channel_id TEXT;
        ALTER TABLE protection_config ADD COLUMN honeypot_channel_id TEXT;
        ALTER TABLE protection_config ADD COLUMN admingrant_enabled INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE guild_settings ADD COLUMN autoreply_mention INTEGER NOT NULL DEFAULT 1;
        ALTER TABLE guild_settings ADD COLUMN autoreply_delete INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE guild_settings ADD COLUMN games_channel_id TEXT;
      `);
    },
  },
  {
    version: 20,
    name: 'chess game persistence',
    up(db) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS chess_games (
          id         TEXT PRIMARY KEY,
          channel_id TEXT NOT NULL,
          white_id   TEXT NOT NULL,
          black_id   TEXT,
          vs_bot     INTEGER NOT NULL DEFAULT 0,
          state_json TEXT NOT NULL,
          phase      TEXT NOT NULL DEFAULT 'piece',
          message_id TEXT,
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_chess_channel ON chess_games (channel_id, updated_at DESC);
      `);
    },
  },
  {
    version: 21,
    name: 'discord control panel',
    up(db) {
      db.exec(`CREATE TABLE IF NOT EXISTS guild_custom (
        guild_id TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, value TEXT NOT NULL,
        PRIMARY KEY (guild_id, kind, name))`);
    },
  },
];

const LATEST_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

function runMigrations(db) {
  const row = db.prepare('PRAGMA user_version').get();
  const currentVersion = Number(row.user_version) || 0;

  for (const migration of MIGRATIONS) {
    if (migration.version <= currentVersion) continue;
    db.exec('BEGIN');
    try {
      migration.up(db);
      db.exec(`PRAGMA user_version = ${migration.version}`);
      db.exec('COMMIT');
      console.log(`[database] applied migration ${migration.version}: ${migration.name}`);
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
}

module.exports = { runMigrations, LATEST_VERSION };
