'use strict';

/**
 * Pure logic for Mahbas (team word-hide game):
 * the hiding team secretly knows a word; the bot posts a sentence that
 * hides it; the guessing team types the word to score the round.
 */

const WORDS = ['مظلة', 'حقيبة', 'ساعة', 'مرآة', 'مفتاح', 'شمعة', 'كرسي', 'طاولة', 'نافذة', 'باب', 'جسر', 'برج', 'سفينة', 'جزيرة', 'غابة', 'صحراء', 'واحة', 'قلعة', 'سوق', 'مخيم'];

const SENTENCES = [
  'اليوم نسيت {w} في البيت وطلعت من دونه وكملت يومي عادي',
  'اشتريت {w} جديد أمس وكان شكله حلو مرة في الصورة',
  'أخوي دايم يضيع {w} حقته وما يدري وين يحطها',
  'لو لقيت {w} ضايعة عند الباب سلّمها لصاحبها',
  'أحتاج {w} ضروري بكرة قبل ما أسافر الفجر',
  'حطيت {w} تحت السرير ونسيتها ثلاث أيام كاملة',
  'الكل كان يدور على {w} وما لقاها إلا آخر واحد',
];

function normalizeWord(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickSentence(random = Math.random) {
  const word = WORDS[Math.floor(random() * WORDS.length)];
  const template = SENTENCES[Math.floor(random() * SENTENCES.length)];
  return { word, sentence: template.replace('{w}', word) };
}

function createMahbasState() {
  return { teams: { a: new Set(), b: new Set() }, scores: { a: 0, b: 0 }, round: 0, hidingTeam: 'a' };
}

function joinTeam(state, userId, team) {
  if (team !== 'a' && team !== 'b') return false;
  state.teams.a.delete(userId);
  state.teams.b.delete(userId);
  state.teams[team].add(userId);
  return true;
}

function teamOf(state, userId) {
  if (state.teams.a.has(userId)) return 'a';
  if (state.teams.b.has(userId)) return 'b';
  return null;
}

function isGuessCorrect(state, userId, text) {
  return teamOf(state, userId) !== null && teamOf(state, userId) !== state.hidingTeam
    && normalizeWord(text).split(' ').includes(normalizeWord(state.currentWord));
}

function otherTeam(team) {
  return team === 'a' ? 'b' : 'a';
}

module.exports = { WORDS, SENTENCES, normalizeWord, pickSentence, createMahbasState, joinTeam, teamOf, isGuessCorrect, otherTeam };
