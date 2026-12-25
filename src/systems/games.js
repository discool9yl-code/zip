'use strict';

const { AttachmentBuilder, ButtonStyle, MediaGalleryBuilder } = require('discord.js');
const { addGameResult } = require('../database/games');
const { addCoins } = require('../database/economy');
const { trackActivity } = require('./missions');
const { t } = require('../i18n');
const { baseContainer, button, buttonRow, separator, textDisplay, v2Payload } = require('../ui/components');
const { COLORS, ICONS } = require('../ui/theme');
const { getEmoji } = require('../brand');
const { buildNotice } = require('../ui/notice');
const { renderGameQuestion, renderGameResult, renderXoBoard } = require('../ui/image');
const { logger } = require('../utils/logger');

const activeChannels = new Set();
const recentQuestions = new Map();
const quizSessions = new Map();
const xoGames = new Map();

const XO_SYMBOLS = { x: '✕', o: '◯' };
const XO_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

/** Arabic-aware answer normalization. */
function normalizeAnswer(text) {
  return String(text)
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isCorrect(input, answers) {
  const normalized = normalizeAnswer(input);
  if (!normalized) return false;
  return [answers.ar, answers.en].filter(Boolean).some((answer) => normalizeAnswer(answer) === normalized);
}

function shuffle(array) {
  const copy = [...array];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

/** Picks a random entry and avoids repeating the last few questions. */
function pickQuestion(list, game, keyFn = (item) => JSON.stringify(item)) {
  const recent = recentQuestions.get(game) ?? [];
  const fresh = list.filter((item) => !recent.includes(keyFn(item)));
  const pool = fresh.length ? fresh : list;
  const chosen = pool[Math.floor(Math.random() * pool.length)];

  recent.push(keyFn(chosen));
  while (recent.length > Math.min(5, Math.max(1, list.length - 1))) recent.shift();
  recentQuestions.set(game, recent);
  return chosen;
}

function localize(value, lang) {
  return value?.[lang] ?? value?.ar ?? value?.en ?? String(value ?? '');
}

/**
 * Runs a typing game with a timer, channel lock, score persistence and coin reward.
 * Only the first correct message wins.
 */
async function runTypingGame({
  message,
  lang,
  game,
  title,
  prompt,
  answers,
  hint = null,
  timeoutMs = 30000,
  points = 10,
  reward = 3,
}) {
  if (activeChannels.has(message.channel.id)) {
    await message.reply(buildNotice({ title: ICONS.game, message: t(lang, 'games.channelBusy'), color: COLORS.warning }));
    return;
  }
  activeChannels.add(message.channel.id);

  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${ICONS.game} ${title}`))
    .addSeparatorComponents(separator());

  // The question itself is rendered inside the PNG when possible.
  const questionImage = await renderGameQuestion({
    lang,
    title,
    prompt: String(prompt).replace(/^#+\s*/, ''),
    hint,
    seconds: Math.round(timeoutMs / 1000),
  });
  const questionFiles = [];
  if (questionImage) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({ media: { url: 'attachment://loayx-question.png' } })
    );
    questionFiles.push(new AttachmentBuilder(questionImage, { name: 'loayx-question.png' }));
  } else {
    container.addTextDisplayComponents(textDisplay(prompt));
  }

  container.addTextDisplayComponents(
    textDisplay(
      [
        `⏱️ ${t(lang, 'games.timeLimit', { seconds: Math.round(timeoutMs / 1000) })}`,
        hint ? `${ICONS.sparkle} ${t(lang, 'games.hint')} · ${hint}` : null,
      ]
        .filter(Boolean)
        .join('\n')
    )
  );

  const questionMessage = await message.reply(v2Payload(container, { files: questionFiles }));

  const collector = message.channel.createMessageCollector({
    filter: (entry) => !entry.author.bot && isCorrect(entry.content, answers),
    time: timeoutMs,
    max: 1,
  });

  collector.on('collect', async (entry) => {
    try {
      addGameResult(entry.author.id, game, points, 1);
      addCoins(entry.author.id, reward);
      trackActivity(entry.author.id, 'games', 1);
      const resultImage = await renderGameResult({
        lang,
        won: true,
        title: t(lang, 'games.correctTitle'),
        rows: [
          { label: '✦', value: localize(answers, lang) },
          { label: t(lang, 'games.totalPoints'), value: String(points) },
          { label: t(lang, 'missions.reward'), value: String(reward) },
        ],
      });
      await message.channel.send(
        buildNotice({
          title: `${ICONS.sparkle} ${t(lang, 'games.correctTitle')}`,
          image: resultImage ? { buffer: resultImage, name: 'loayx-result.png' } : null,
          message: t(lang, 'games.correct', {
            user: `<@${entry.author.id}>`,
            answer: localize(answers, lang),
            points,
            reward,
          }),
          color: COLORS.success,
        })
      );
    } catch (error) {
      logger.error(`Game score failed: ${error.message}`);
    }
  });

  collector.on('end', async (collected) => {
    activeChannels.delete(message.channel.id);
    if (collected.size > 0) return;
    const resultImage = await renderGameResult({
      lang,
      won: false,
      title: t(lang, 'games.timeoutTitle'),
      rows: [{ label: '✦', value: localize(answers, lang) }],
    });
    await questionMessage
      .reply(
        buildNotice({
          title: `${getEmoji('warning')} ${t(lang, 'games.timeoutTitle')}`,
          image: resultImage ? { buffer: resultImage, name: 'loayx-result.png' } : null,
          message: t(lang, 'games.timeout', { answer: localize(answers, lang) }),
          color: COLORS.warning,
        })
      )
      .catch(() => {});
  });
}

// --- Flag quiz (button based) ------------------------------------------------

function createQuizSession(data) {
  const id = Math.random().toString(36).slice(2, 10);
  quizSessions.set(id, { ...data, expires: Date.now() + 30_000 });
  setTimeout(() => quizSessions.delete(id), 31_000).unref?.();
  return id;
}

function getQuizSession(id) {
  const session = quizSessions.get(id);
  if (!session) return null;
  if (session.expires < Date.now()) {
    quizSessions.delete(id);
    return null;
  }
  return session;
}

function finishQuizSession(id) {
  quizSessions.delete(id);
}

// --- XO multiplayer -----------------------------------------------------------

function createXoGame({ challengerId, opponentId, channelId }) {
  const id = Math.random().toString(36).slice(2, 8);
  const game = {
    id,
    challengerId,
    opponentId,
    channelId,
    board: Array(9).fill(null),
    marks: { [challengerId]: 'x', [opponentId]: 'o' },
    turn: challengerId,
    status: 'invited',
    winner: null,
  };
  xoGames.set(id, game);
  setTimeout(() => xoGames.delete(id), 10 * 60_000).unref?.();
  return game;
}

function getXoGame(id) {
  return xoGames.get(id) ?? null;
}

function xoWinner(board) {
  for (const [a, b, c] of XO_LINES) {
    if (board[a] && board[a] === board[b] && board[b] === board[c]) return board[a];
  }
  return board.every(Boolean) ? 'draw' : null;
}

/** Builds the XO card together with its rendered board image. */
async function buildXoPayload(game, lang) {
  const container = buildXoCard(game, lang);
  const files = [];

  if (game.status !== 'invited') {
    const status = game.winner
      ? game.winner === 'draw'
        ? t(lang, 'games.draw')
        : `${lang === 'ar' ? 'الفائز' : 'Winner'}: ${String(game.winner).toUpperCase()}`
      : '';
    const image = await renderXoBoard({ lang, board: game.board, winner: game.winner, status });
    if (image) {
      container.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems({ media: { url: 'attachment://loayx-xo.png' } })
      );
      files.push(new AttachmentBuilder(image, { name: 'loayx-xo.png' }));
    }
  }

  return { container, files };
}

function buildXoCard(game, lang) {
  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('xo')} ${t(lang, 'games.xoTitle')}`))
    .addSeparatorComponents(separator());

  if (game.status === 'invited') {
    container.addTextDisplayComponents(
      textDisplay(
        t(lang, 'games.xoInvite', {
          challenger: `<@${game.challengerId}>`,
          opponent: `<@${game.opponentId}>`,
        })
      )
    );
    container.addActionRowComponents(
      buttonRow([
        button({ id: `xoinvite:${game.id}:accept`, label: t(lang, 'games.accept'), style: ButtonStyle.Success }),
        button({ id: `xoinvite:${game.id}:decline`, label: t(lang, 'games.decline'), style: ButtonStyle.Danger }),
      ])
    );
    return container;
  }

  const status = game.winner
    ? game.winner === 'draw'
      ? t(lang, 'games.draw')
      : t(lang, 'games.winner', {
          user: `<@${game.winner === 'x' ? game.challengerId : game.opponentId}>`,
        })
    : t(lang, 'games.turn', { user: `<@${game.turn}>` });

  const statusEmoji = game.winner ? getEmoji('winner') : getEmoji('score');
  container.addTextDisplayComponents(textDisplay(`${statusEmoji} ${status}`));

  for (let row = 0; row < 3; row += 1) {
    container.addActionRowComponents(
      buttonRow(
        [0, 1, 2].map((col) => {
          const index = row * 3 + col;
          const value = game.board[index];
          return button({
            id: `xo:${game.id}:${index}`,
            label: value ? XO_SYMBOLS[value] : '·',
            style: value ? ButtonStyle.Secondary : ButtonStyle.Primary,
            disabled: Boolean(value) || Boolean(game.winner),
          });
        })
      )
    );
  }

  if (game.winner) {
    container.addActionRowComponents(
      buttonRow([
        button({ id: `xo:${game.id}:rematch`, label: t(lang, 'games.rematch'), style: ButtonStyle.Success }),
      ])
    );
  }

  return container;
}

module.exports = {
  normalizeAnswer,
  isCorrect,
  shuffle,
  pickQuestion,
  localize,
  runTypingGame,
  createQuizSession,
  getQuizSession,
  finishQuizSession,
  createXoGame,
  getXoGame,
  xoWinner,
  buildXoCard,
  buildXoPayload,
};
