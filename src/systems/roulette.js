'use strict';

/** Pure European Roulette engine (0-36). */

const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const colorOf = (number) => (number === 0 ? 'green' : RED.has(number) ? 'red' : 'black');
const spin = (random = Math.random) => Math.floor(random() * 37);

/** Parses "red" / "black" / "zero" / a number 1..36 (Arabic accepted). */
function parseChoice(input) {
  const value = String(input ?? '').trim().toLowerCase();
  if (['red', 'احمر', 'أحمر'].includes(value)) return { type: 'red' };
  if (['black', 'اسود', 'أسود'].includes(value)) return { type: 'black' };
  if (['zero', 'صفر', '0', 'green', 'اخضر', 'أخضر'].includes(value)) return { type: 'zero' };
  const number = Number(value);
  if (Number.isInteger(number) && number >= 1 && number <= 36) return { type: 'number', value: number };
  return null;
}

/** Total returned to the player (stake included). 0 means the bet is lost. */
function payout(choice, result, bet) {
  if (!choice || !Number.isFinite(bet) || bet <= 0) return 0;
  if (result === 0) return choice.type === 'zero' ? bet * 36 : 0;
  if (choice.type === 'red' && colorOf(result) === 'red') return bet * 2;
  if (choice.type === 'black' && colorOf(result) === 'black') return bet * 2;
  if (choice.type === 'number' && choice.value === result) return bet * 36;
  return 0;
}

module.exports = { RED, colorOf, spin, parseChoice, payout };
