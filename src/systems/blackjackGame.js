'use strict';

/** Blackjack sessions, V2 card and atomic economy handling. */

const { getDatabase } = require('../database');
const { addCoins, getBalance } = require('../database/economy');
const bj = require('./blackjack');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../ui/components');
const { getEmoji } = require('../brand');
const { COLORS } = require('../ui/theme');

const sessions = new Map();
const TTL_MS = 5 * 60_000;
const MIN_BET = 10;
const MAX_BET = 1000;

/** Debits the wallet atomically and writes a ledger row. */
function debit(userId, amount, note) {
  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = db.prepare('UPDATE users SET coins = coins - ? WHERE id = ? AND coins >= ?').run(amount, userId, amount);
    if (Number(result.changes) !== 1) { db.exec('ROLLBACK'); return false; }
    db.prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)').run(userId, -amount, 'blackjack', note);
    db.exec('COMMIT');
    return true;
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    throw error;
  }
}

const showCards = (cards) => cards.map((card) => `${card.rank}${card.suit}`).join(' ');
const wallet = (userId) => getBalance(userId).coins;

function build(session, reveal = false) {
  const game = session.game;
  const player = bj.handValue(game.player);
  const dealerCards = reveal ? showCards(game.dealer) : `${game.dealer[0].rank}${game.dealer[0].suit} ?`;
  const dealer = reveal ? bj.handValue(game.dealer) : game.dealer[0].value;
  const state = session.done
    ? { won: 'فوز', lost: 'خسارة', push: 'تعادل' }[game.outcome === 'push' ? 'push' : game.status === 'lost' ? 'lost' : 'won']
    : 'جارية';

  const container = baseContainer(session.done ? (game.outcome === 'lost' ? COLORS.danger : COLORS.success) : COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('games')} Blackjack · ${state}`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      textDisplay([
        `**${getEmoji('profile')} أنت** · ${showCards(game.player)} · **${player}**`,
        `**${getEmoji('moderator')} الموزّع** · ${dealerCards} · **${dealer}**`,
        `**${getEmoji('loayxcoin')} الرهان** · ${session.bet} · **محفظتك** · ${wallet(session.userId)}`,
        session.payout !== undefined ? `**النتيجة** · ${session.payout > 0 ? `+${session.payout}` : '0'}` : '',
      ].filter(Boolean).join('\n'))
    );

  if (!session.done) {
    container.addActionRowComponents(
      buttonRow([
        button({ id: `blackjack:hit:${session.id}`, label: 'Hit', style: 1, emoji: getEmoji('play') }),
        button({ id: `blackjack:stand:${session.id}`, label: 'Stand', style: 2, emoji: getEmoji('stop') }),
        button({ id: `blackjack:double:${session.id}`, label: 'Double', style: 3, emoji: getEmoji('profit') }),
      ])
    );
  }
  return v2Payload(container);
}

function getSession(id) {
  const session = sessions.get(id);
  if (!session) return null;
  if (!session.done && session.expires < Date.now()) {
    sessions.delete(id);
    return null;
  }
  return session;
}

function createSession({ userId, guildId, bet, lang = 'ar' }) {
  const amount = Math.floor(Number(bet));
  if (!Number.isInteger(amount) || amount < MIN_BET || amount > MAX_BET) return { error: 'amount', min: MIN_BET, max: MAX_BET };
  if (!debit(userId, amount, 'blackjack bet')) return { error: 'funds' };
  const id = Math.random().toString(36).slice(2, 9);
  const session = {
    id, userId, guildId, lang, bet: amount,
    game: bj.createSession(amount),
    expires: Date.now() + TTL_MS,
    done: false,
  };
  sessions.set(id, session);
  return { session, payload: build(session) };
}

function settle(session) {
  const game = session.done ? session.game : bj.stand(session.game);
  session.game = game;
  session.done = true;
  session.payout = game.payout ?? 0;
  if (session.payout > 0) {
    addCoins(session.userId, session.payout);
    getDatabase()
      .prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)')
      .run(session.userId, session.payout, `blackjack_${game.outcome}`, `bet:${session.bet}`);
  }
  sessions.delete(session.id);
  return session;
}

/** One button press. Returns { error } or { payload }. */
function press({ id, action, userId }) {
  const session = getSession(id);
  if (!session) return { error: 'expired' };
  if (session.userId !== userId) return { error: 'owner' };
  if (session.done) return { error: 'done' };

  if (action === 'hit') {
    bj.hit(session.game);
    if (session.game.status !== 'playing' || bj.handValue(session.game.player) >= 21) settle(session);
  } else if (action === 'stand') {
    settle(session);
  } else if (action === 'double') {
    if (session.game.player.length !== 2) return { error: 'double' };
    if (!debit(userId, session.bet, 'blackjack double')) return { error: 'funds' };
    session.bet *= 2;
    bj.double(session.game);
    settle(session);
  } else {
    return { error: 'action' };
  }
  return { session, payload: build(session, session.done) };
}

module.exports = { MIN_BET, MAX_BET, createSession, getSession, press, build };
