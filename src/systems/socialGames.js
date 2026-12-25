'use strict';

/**
 * Pure logic for the two social games (guess the number / would you rather).
 * No Discord dependency — the commands and button handler stay thin.
 */

/** Judges one numeric guess against the secret. */
function judgeGuess(secret, guess) {
  if (!Number.isInteger(guess) || guess < 1 || guess > 100) return 'invalid';
  if (guess === secret) return 'correct';
  return guess < secret ? 'low' : 'high';
}

/** Reward scales with attempts left, so early wins pay more. */
function guessReward(attemptsLeft) {
  const left = Math.max(0, Math.floor(attemptsLeft));
  return { points: left * 5, coins: Math.max(1, left) };
}

const WYR_PAIRS = [
  { ar: ['تعيش بدون إنترنت أسبوع', 'تعيش بدون جوالك أسبوع'], en: ['Live without internet for a week', 'Live without your phone for a week'] },
  { ar: ['تطير مثل الطيور', 'تسبح مثل السمك'], en: ['Fly like a bird', 'Swim like a fish'] },
  { ar: ['تاكل الشاورما كل يوم', 'تاكل البرجر كل يوم'], en: ['Eat shawarma every day', 'Eat burgers every day'] },
  { ar: ['تسافر حول العالم مجاناً', 'تعيش بقصر فخم'], en: ['Travel the world for free', 'Live in a huge palace'] },
  { ar: ['تصير غني بس مجهول', 'تصير مشهور بس فقير'], en: ['Be rich but unknown', 'Be famous but poor'] },
  { ar: ['تكلم كل اللغات', 'تعزف كل الآلات'], en: ['Speak every language', 'Play every instrument'] },
  { ar: ['تعيش في الماضي', 'تعيش في المستقبل'], en: ['Live in the past', 'Live in the future'] },
  { ar: ['تكون الأقوى بالعالم', 'تكون الأذكى بالعالم'], en: ['Be the strongest alive', 'Be the smartest alive'] },
  { ar: ['ما تنام أبداً', 'ما تاكل أبداً'], en: ['Never sleep again', 'Never eat again'] },
  { ar: ['سكنك بالجبل', 'سكنك عند البحر'], en: ['Live in the mountains', 'Live by the sea'] },
  { ar: ['تصير بطل خارق', 'تصير ملياردير'], en: ['Become a superhero', 'Become a billionaire'] },
  { ar: ['تقرأ أفكار الناس', 'تختفي وقت ما تبي'], en: ['Read minds', 'Turn invisible anytime'] },
  { ar: ['قهوتك حلوة بدون سكر', 'شايك بدون نعناع'], en: ['Coffee with no sugar', 'Tea with no mint'] },
  { ar: ['لعبتك المفضلة تنحذف', 'مسلسلك المفضل ينحذف'], en: ['Your favourite game gets deleted', 'Your favourite show gets deleted'] },
];

let lastWyrIndex = -1;

/** Picks a would-you-rather pair, never repeating the previous one twice in a row. */
function pickWyr(random = Math.random) {
  let index = Math.floor(random() * WYR_PAIRS.length);
  if (WYR_PAIRS.length > 1 && index === lastWyrIndex) index = (index + 1) % WYR_PAIRS.length;
  lastWyrIndex = index;
  return { pair: WYR_PAIRS[index], index };
}

/** One vote session for a would-you-rather card. */
function createWyrSession(pair) {
  return { pair, votes: new Map() }; // userId -> 'a' | 'b'
}

/** Casts or switches one member's vote. Returns the tally after the vote. */
function voteWyr(session, userId, choice) {
  if (choice !== 'a' && choice !== 'b') return null;
  session.votes.set(userId, choice);
  return tallyWyr(session);
}

function tallyWyr(session) {
  let a = 0;
  let b = 0;
  for (const choice of session.votes.values()) (choice === 'a' ? a += 1 : b += 1);
  return { a, b, total: a + b };
}

module.exports = { judgeGuess, guessReward, WYR_PAIRS, pickWyr, createWyrSession, voteWyr, tallyWyr };
