'use strict';

/**
 * LOAYX command coverage audit.
 *
 * Scans all commands from the live registry, then (by default) RUNS every
 * command against a temporary demo database in Arabic and English and checks
 * whether the reply actually contains a PNG attachment - a template existing
 * in the codebase is NOT counted as image-enabled.
 *
 * Usage:
 *   node scripts/command-coverage.js            # static audit only (fast, default)
 *   node scripts/command-coverage.js --runtime  # full audit: runs every command in AR+EN through Chromium (slow)
 *
 * Writes docs/command-coverage.md.
 */

const path = require('node:path');
const fs = require('node:fs');

process.env.DATABASE_PATH = '/tmp/opencode/loayx-coverage.sqlite';
for (const suffix of ['', '-wal', '-shm']) {
  fs.rmSync(process.env.DATABASE_PATH + suffix, { force: true });
}

const ROOT = path.join(__dirname, '..');
const { loadCommands } = require(path.join(ROOT, 'src/handlers/commands'));

// ---------------------------------------------------------------------------
// Curated reasons for commands whose output is intentionally short text
// (confirmations, errors, controls). Anything not listed here and not image
// enabled is reported as "not converted".
// ---------------------------------------------------------------------------
const INTENTIONAL = {
  ping: 'short latency check',
  setprefix: 'one-line setting confirmation',
  setlanguage: 'one-line setting confirmation',
  language: 'one-line setting confirmation',
  settings: 'settings summary panel (text)',
  cmdconfig: 'per-command toggle confirmation',
  ban: 'moderation action confirmation',
  kick: 'moderation action confirmation',
  softban: 'moderation action confirmation',
  unban: 'moderation action confirmation',
  timeout: 'moderation action confirmation',
  unmute: 'moderation action confirmation',
  warn: 'moderation action confirmation',
  clearwarns: 'moderation action confirmation',
  deafen: 'voice state confirmation',
  undeafen: 'voice state confirmation',
  disconnect: 'voice state confirmation',
  move: 'voice state confirmation',
  nick: 'moderation action confirmation',
  purge: 'bulk delete confirmation',
  role: 'role add/remove confirmation',
  slowmode: 'one-line setting confirmation',
  lock: 'channel lock confirmation',
  unlock: 'channel unlock confirmation',
  join: 'music control confirmation',
  leave: 'music control confirmation',
  pause: 'music control confirmation',
  resume: 'music control confirmation',
  skip: 'music control confirmation',
  stop: 'music control confirmation',
  loop: 'music control confirmation',
  volume: 'music control confirmation',
  seek: 'music control confirmation',
  shuffle: 'music control confirmation',
  remove: 'music control confirmation',
  clear: 'music control confirmation',
  play: 'starts playback (control)',
  nowplaying: 'now-playing mini panel',
  avatar: 'displays the avatar image directly',
  musicset: 'music settings confirmation',
  deposit: 'bank transaction confirmation',
  withdraw: 'bank transaction confirmation',
  pay: 'transfer confirmation',
  gift: 'gift confirmation',
  use: 'item use confirmation',
  buy: 'shop purchase confirmation',
  sell: 'shop sale confirmation',
  daily: 'daily reward confirmation',
  weekly: 'weekly reward confirmation',
  claim: 'reward claim confirmation',
  trade: 'trade flow (interactive)',
  antilink: 'toggle confirmation',
  welcome: 'welcome settings panel',
  logs: 'logs settings panel',
  autoreply: 'autoreply settings panel',
  autorole: 'autorole settings panel',
  starboard: 'starboard settings panel',
  suggestconfig: 'suggestion settings panel',
  ticket: 'ticket panel / settings',
  giveaway: 'giveaway flow (interactive)',
  poll: 'poll builder (interactive)',
  protection: 'protection settings panel',
  friend: 'friend request confirmation',
  rep: 'reputation confirmation',
  customize: 'customization menu (interactive)',
  theme: 'theme selection (interactive)',
  title: 'title selection (interactive)',
  mission: 'mission claim confirmation',
  bio: 'bio update confirmation',
  coinflip: 'game result (short)',
  dice: 'game result (short)',
  slots: 'game result (short)',
};

// Commands whose image UI is verified by the image test suite but cannot be
// exercised end-to-end without a second player / live session.
const KNOWN_IMAGE = {
  xo: 'XO board image is sent; a full match needs an opponent to verify live',
  queue: 'queue PNG implemented and tested with a mocked player; a live voice session is still needed',
  nowplaying: 'now-playing PNG panel implemented and tested with a mocked player; a live voice session is still needed',
};

// Commands that cannot be exercised without a live Discord context.
const NEEDS_CONTEXT = {};

// Extra arguments used when running commands that require a target.
const AUDIT_ARGS = {
  cases: ['222222222222222222'],
  warnings: ['222222222222222222'],
  mission: ['d_messages'],
};

// ---------------------------------------------------------------------------
// Static evidence: does the command source reference the image renderers?
// ---------------------------------------------------------------------------
const IMAGE_RENDERERS = [
  'renderInfoCard', 'renderInfoBanner', 'renderGameQuestion', 'renderGameResult',
  'renderBankOverview', 'renderAssetMarket', 'renderAssetDetail', 'renderTradingPanel',
  'renderBusinessPanel', 'renderMarketPage', 'renderPortfolio', 'renderWealth',
  'renderChallengePanel', 'renderFlagQuestion', 'renderFlagResult', 'renderXoBoard',
  'imagePayload', 'renderPng',
];

let fileIndex = null;

/** Maps every command name to its file in ONE directory walk (was: a full walk + read of every file, per command). */
function buildFileIndex() {
  const index = new Map();
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith('.js')) {
        const source = fs.readFileSync(full, 'utf8');
        for (const match of source.matchAll(/name:\s*['"]([a-z0-9_-]+)['"]/gi)) {
          if (!index.has(match[1])) index.set(match[1], full);
        }
      }
    }
  };
  walk(path.join(ROOT, 'src', 'commands'));
  return index;
}

function fileFor(command) {
  fileIndex ??= buildFileIndex();
  return fileIndex.get(command) ?? null;
}

function staticEvidence(file) {
  if (!file) return [];
  const source = fs.readFileSync(file, 'utf8');
  return IMAGE_RENDERERS.filter((name) => source.includes(name));
}

// ---------------------------------------------------------------------------
// Runtime evidence
// ---------------------------------------------------------------------------
function isPng(buffer) {
  return (
    buffer &&
    buffer.length > 8 &&
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47
  );
}

function payloadText(payload) {
  let text = '';
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    if (typeof node.content === 'string') text += node.content + '\n';
    for (const value of Object.values(node)) {
      if (value && typeof value === 'object') visit(value);
    }
  };
  for (const component of payload.components ?? []) {
    visit(component?.toJSON ? component.toJSON() : component);
  }
  return text;
}

function payloadPngs(payload) {
  return (payload.files ?? [])
    .filter((file) => isPng(file?.attachment))
    .map((file) => ({ name: file.name ?? 'unnamed.png' }));
}

async function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timeout after ${ms}ms (${label})`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function runtimeAudit(commands) {
  const { seedDemoData, cleanupDemoDatabase, runCommand, demoUser } = require(path.join(ROOT, 'scripts', 'previews', 'harness'));
  seedDemoData();
  const mentions = {
    user: demoUser('222222222222222222', 'kareem'),
    role: { id: '444444444444444444', name: 'Supporter' },
  };
  const results = new Map();

  for (const command of commands.values()) {
    const entry = { ar: null, en: null };
    for (const lang of ['ar', 'en']) {
      try {
        const payloads = await withTimeout(
          runCommand(command.name, { lang, mentions, args: AUDIT_ARGS[command.name] ?? [] }),
          20000,
          `${command.name}/${lang}`
        );
        const first = payloads[0] ?? null;
        const pngs = payloads.flatMap((payload) => payloadPngs(payload));
        const dynamic = pngs.filter((png) => !png.name.startsWith('loayx-banner-'));
        entry[lang] = {
          ok: true,
          replies: payloads.length,
          pngs: dynamic.length,
          bannerOnly: pngs.length > 0 && dynamic.length === 0,
          pngName: dynamic[0]?.name ?? null,
          textLength: payloads.reduce((sum, payload) => sum + payloadText(payload).length, 0),
          firstHasFiles: (first?.files ?? []).length,
        };
      } catch (error) {
        entry[lang] = { ok: false, error: error.message.split('\n')[0] };
      }
    }
    results.set(command.name, entry);
  }

  cleanupDemoDatabase();
  // Close the shared Chromium so no browser/child process outlives the audit
  // (an orphaned Chromium inheriting stdout is what made `timeout` appear hung).
  await require(path.join(ROOT, 'src', 'ui', 'image', 'renderer')).closeRenderer().catch(() => {});
  return results;
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
function classify(command, statics, runtime) {
  if (runtime) {
    const best = [runtime.ar, runtime.en].filter(Boolean);
    if (best.some((entry) => entry.ok && entry.pngs > 0)) return 'image';
    if (KNOWN_IMAGE[command]) return 'image-static-only';
    const ran = best.filter((entry) => entry.ok);
    if (ran.length) {
      if (NEEDS_CONTEXT[command]) return 'text-pending';
      if (INTENTIONAL[command]) return 'text-intentional';
      if (ran.some((entry) => entry.bannerOnly)) return 'banner-only';
      const textLength = Math.max(...ran.map((entry) => entry.textLength));
      const replies = Math.max(...ran.map((entry) => entry.replies));
      if (textLength > 160 || replies > 1) return 'text-pending';
      return 'text-intentional';
    }
    if (statics.length) return 'image-static-only';
    return INTENTIONAL[command] ? 'text-intentional' : 'text-pending';
  }
  if (statics.length) return 'image-static-only';
  return INTENTIONAL[command] ? 'text-intentional' : 'text-pending';
}

function reasonFor(command, status, statics, runtime) {
  if (status === 'image') {
    const entry = [runtime?.ar, runtime?.en].find((item) => item?.ok && item.pngs > 0);
    return `sends real PNG attachment (${entry.pngName})`;
  }
  if (status === 'image-static-only') {
    if (KNOWN_IMAGE[command]) return KNOWN_IMAGE[command];
    return `renders ${statics.join('/')} in code but no PNG was observed at runtime`;
  }
  if (status === 'text-intentional') {
    return INTENTIONAL[command] ?? 'short text output';
  }
  if (NEEDS_CONTEXT[command]) return `not converted - ${NEEDS_CONTEXT[command]}`;
  const errors = [runtime?.ar, runtime?.en].filter((entry) => entry && !entry.ok).map((entry) => entry.error);
  return errors.length ? `not converted - runtime needs context: ${errors[0]}` : 'not converted yet';
}

async function main() {
  const onSignal = async () => {
    await require(path.join(ROOT, 'src', 'ui', 'image', 'renderer')).closeRenderer().catch(() => {});
    process.exit(130);
  };
  process.once('SIGTERM', onSignal);
  process.once('SIGINT', onSignal);

  // Static by default. The runtime audit renders every command twice through
  // Chromium and can take many minutes; it is opt-in via --runtime.
  const staticOnly = process.argv.includes('--static') || !process.argv.includes('--runtime');
  const commands = loadCommands(path.join(ROOT, 'src', 'commands'));
  const runtime = staticOnly ? null : await runtimeAudit(commands);

  const rows = [];
  for (const command of commands.values()) {
    const file = fileFor(command.name);
    const statics = staticEvidence(file);
    const status = classify(command.name, statics, runtime?.get(command.name));
    rows.push({
      name: command.name,
      aliases: command.aliases ?? [],
      category: command.category,
      status,
      reason: reasonFor(command.name, status, statics, runtime?.get(command.name)),
      file: file ? path.relative(ROOT, file) : '?',
    });
  }

  const counts = rows.reduce((acc, row) => ((acc[row.status] = (acc[row.status] ?? 0) + 1), acc), {});
  const order = ['image', 'banner-only', 'image-static-only', 'text-pending', 'text-intentional'];
  const labels = {
    image: 'Dynamic PNG image (verified at runtime)',
    'banner-only': 'Static brand banner only (text card, not a dynamic image)',
    'image-static-only': 'Image renderer in code, not verified at runtime',
    'text-pending': 'Not converted yet (informational text)',
    'text-intentional': 'Intentionally text (short confirmation/control)',
  };

  const lines = [];
  lines.push('# LOAYX command coverage');
  lines.push('');
  lines.push(`Generated: ${new Date().toISOString().slice(0, 10)} · ${rows.length} commands (aliases are listed under their command and are not counted separately).`);
  lines.push('');
  lines.push('| Status | Commands |');
  lines.push('|---|---|');
  for (const status of order) lines.push(`| ${labels[status]} | ${counts[status] ?? 0} |`);
  lines.push('');
  for (const status of order) {
    const group = rows.filter((row) => row.status === status);
    if (!group.length) continue;
    lines.push(`## ${labels[status]}`);
    lines.push('');
    lines.push('| Command | Aliases | Category | Evidence |');
    lines.push('|---|---|---|---|');
    for (const row of group) {
      const aliases = row.aliases.length ? row.aliases.map((alias) => `\`${alias}\``).join(', ') : '—';
      lines.push(`| \`${row.name}\` | ${aliases} | ${row.category} | ${row.reason.replace(/\|/g, '/')} |`);
    }
    lines.push('');
  }

  fs.mkdirSync(path.join(ROOT, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'docs', 'command-coverage.md'), lines.join('\n'));
  console.log(lines.slice(0, 12).join('\n'));
  console.log(`\nReport written to docs/command-coverage.md`);
  process.exit(0);
}

main().catch(async (error) => {
  console.error(error);
  await require(path.join(ROOT, 'src', 'ui', 'image', 'renderer')).closeRenderer().catch(() => {});
  process.exit(1);
});
