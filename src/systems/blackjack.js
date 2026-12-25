'use strict';

/** Pure Blackjack engine (no Discord, no database). */

const RANKS = [
  ['A', 11], ['2', 2], ['3', 3], ['4', 4], ['5', 5], ['6', 6], ['7', 7],
  ['8', 8], ['9', 9], ['10', 10], ['J', 10], ['Q', 10], ['K', 10],
];
const SUITS = ['♠', '♥', '♦', '♣'];

function createDeck() {
  const deck = [];
  for (const suit of SUITS) for (const [rank, value] of RANKS) deck.push({ rank, suit, value });
  return deck;
}

function shuffle(deck, random = Math.random) {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Total with aces counted as 1 when 11 would bust. */
function handValue(cards) {
  let total = cards.reduce((sum, card) => sum + card.value, 0);
  let aces = cards.filter((card) => card.rank === 'A').length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

const isBlackjack = (cards) => cards.length === 2 && handValue(cards) === 21;

function createSession(bet, random = Math.random) {
  const deck = shuffle(createDeck(), random);
  const player = [deck.pop(), deck.pop()];
  const dealer = [deck.pop(), deck.pop()];
  return { deck, player, dealer, bet, status: 'playing', doubled: false };
}

function hit(session) {
  if (session.status !== 'playing') return session;
  session.player.push(session.deck.pop());
  if (handValue(session.player) > 21) session.status = 'bust';
  return session;
}

function double(session) {
  if (session.status !== 'playing' || session.player.length !== 2) return session;
  session.bet *= 2;
  session.doubled = true;
  session.player.push(session.deck.pop());
  session.status = handValue(session.player) > 21 ? 'bust' : 'stand';
  return session;
}

/** Dealer draws to 17; returns the outcome and the total payout (0 on loss). */
function stand(session) {
  if (session.status === 'bust') return settle(session, 'lost', 0);
  while (handValue(session.dealer) < 17) session.dealer.push(session.deck.pop());
  const player = handValue(session.player);
  const dealer = handValue(session.dealer);
  if (dealer > 21 || player > dealer) {
    const blackjack = isBlackjack(session.player);
    const payout = Math.round(session.bet * (blackjack ? 2.5 : 2));
    return settle(session, blackjack ? 'blackjack' : 'won', payout);
  }
  if (player === dealer) return settle(session, 'push', session.bet);
  return settle(session, 'lost', 0);
}

function settle(session, outcome, payout) {
  session.status = outcome === 'push' ? 'push' : outcome === 'lost' ? 'lost' : 'won';
  session.outcome = outcome;
  session.payout = payout;
  return session;
}

module.exports = { createDeck, shuffle, handValue, isBlackjack, createSession, hit, double, stand };
