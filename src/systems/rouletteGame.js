'use strict';

/** Roulette sessions, V2 card and atomic economy handling. */

const { getDatabase } = require('../database');
const { addCoins, getBalance } = require('../database/economy');
const roulette = require('./roulette');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../ui/components');
const { getEmoji } = require('../brand');
const { COLORS } = require('../ui/theme');

const sessions = new Map();
const TTL_MS = 5 * 60_000;
const MIN_BET = 10;
const MAX_BET = 1000;
const COLOR_EMOJI = { red: 'loss', black: 'offline', green: 'success' };

function debit(userId, amount, note) {
  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = db.prepare('UPDATE users SET coins = coins - ? WHERE id = ? AND coins >= ?').run(amount, userId, amount);
    if (Number(result.changes) !== 1) { db.exec('ROLLBACK'); return false; }
    db.prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)').run(userId, -amount, 'roulette', note);
    db.exec('COMMIT');
    return true;
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch {}
    throw error;
  }
}

const choiceLabel = (choice) =>
  choice.type === 'number' ? `الرقم ${choice.value}` : { red: 'أحمر', black: 'أسود', zero: 'صفر' }[choice.type];

function build(session) {
  const done = session.result !== undefined;
  const net = done ? session.gross - session.bet : 0;
  const container = baseContainer(done ? (session.gross > 0 ? COLORS.success : COLORS.danger) : COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('games')} Roulette`))
    .addSeparatorComponents(separator())
    .addTextDisplayComponents(
      textDisplay([
        `**${getEmoji('loayxcoin')} الرهان** · ${session.bet} · **الاختيار** · ${choiceLabel(session.choice)}`,
        done
          ? `**${getEmoji(COLOR_EMOJI[roulette.colorOf(session.result)])} النتيجة** · ${session.result} (${roulette.colorOf(session.result)}) · **الصافي** · ${net > 0 ? `+${net}` : net}`
          : `**محفظتك** · ${getBalance(session.userId).coins}`,
      ].join('\n'))
    );
  if (!done) {
    container.addActionRowComponents(
      buttonRow([button({ id: `roulette:spin:${session.id}`, label: 'Spin', style: 1, emoji: getEmoji('refresh') })])
    );
  }
  return v2Payload(container);
}

function getSession(id) {
  const session = sessions.get(id);
  if (!session) return null;
  if (session.result === undefined && session.expires < Date.now()) { sessions.delete(id); return null; }
  return session;
}

function createSession({ userId, guildId, bet, choiceInput, lang = 'ar' }) {
  const amount = Math.floor(Number(bet));
  if (!Number.isInteger(amount) || amount < MIN_BET || amount > MAX_BET) return { error: 'amount', min: MIN_BET, max: MAX_BET };
  const choice = roulette.parseChoice(choiceInput);
  if (!choice) return { error: 'choice' };
  if (!debit(userId, amount, `roulette ${choice.type}`)) return { error: 'funds' };
  const id = Math.random().toString(36).slice(2, 9);
  const session = { id, userId, guildId, lang, bet: amount, choice, expires: Date.now() + TTL_MS };
  sessions.set(id, session);
  return { session, payload: build(session) };
}

/** Spins once. A session can never pay twice. */
function press({ id, userId, random = Math.random }) {
  const session = getSession(id);
  if (!session) return { error: 'expired' };
  if (session.userId !== userId) return { error: 'owner' };
  if (session.result !== undefined) return { error: 'done' };
  const result = session.rigged ?? roulette.spin(random);
  const gross = roulette.payout(session.choice, result, session.bet);
  session.result = result;
  session.gross = gross;
  if (gross > 0) {
    addCoins(userId, gross);
    getDatabase()
      .prepare('INSERT INTO transactions (user_id, amount, kind, note) VALUES (?, ?, ?, ?)')
      .run(userId, gross, 'roulette_win', `result:${result}`);
  }
  return { session, payload: build(session) };
}

module.exports = { MIN_BET, MAX_BET, createSession, getSession, press, build };
