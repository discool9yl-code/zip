'use strict';

/**
 * LOAYX Brand Emoji Sync
 *
 * Uploads the brand assets as Discord application emojis through the official
 * API, then writes the name -> ID registry that the Brand Asset Manager loads
 * automatically (data/brand-emoji-ids.json).
 *
 * - Idempotent: emojis already on the application are reused by name.
 * - Handles rate limits (429 retry_after).
 * - Only PNG files are uploaded (Discord does not accept SVG emojis).
 * - The bot token is read from .env and NEVER printed.
 *
 * Usage: npm run brand-sync
 */

require('dotenv').config({ quiet: true });
const fs = require('node:fs');
const path = require('node:path');
const { EMOJIS, ICONS, commandEmojiFiles } = require('../src/brand/catalog');

const API = 'https://discord.com/api/v10';
const ROOT = path.join(__dirname, '..');
const REGISTRY = path.join(ROOT, 'data', 'brand-emoji-ids.json');
const MAX_BYTES = 256 * 1024;

const token = process.env.DISCORD_TOKEN;
const applicationId = process.env.DISCORD_CLIENT_ID;

if (!token || !applicationId) {
  console.error('DISCORD_TOKEN and DISCORD_CLIENT_ID are required in .env');
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function api(method, route, body) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const response = await fetch(`${API}${route}`, {
      method,
      headers: {
        Authorization: `Bot ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'DiscordBot (https://loayx.local, 0.1.0)',
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (response.status === 429) {
      const data = await response.json().catch(() => ({}));
      const wait = Math.ceil((data.retry_after ?? 1) * 1000) + 250;
      console.log(`… rate limited, waiting ${wait}ms`);
      await sleep(wait);
      continue;
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data.message || `HTTP ${response.status}`;
      throw new Error(`${method} ${route.replace(/\/\d{15,25}/g, '/<id>')} failed: ${message}`);
    }
    return data;
  }
  throw new Error(`${method} ${route} rate-limited too many times`);
}

function targets() {
  const list = [];
  for (const entry of EMOJIS) {
    list.push({ name: entry.name, file: path.join(ROOT, 'assets', 'loayx', entry.file) });
  }
  // Icons share the emoji artwork when the name already exists; the rest get
  // their own PNG so every icon name resolves to a real Discord emoji.
  const emojiNames = new Set(EMOJIS.map((entry) => entry.name));
  for (const entry of ICONS) {
    if (emojiNames.has(entry.name)) continue;
    list.push({ name: entry.name, file: path.join(ROOT, 'assets', 'loayx', entry.png) });
  }
  // Command emojis live in their own namespace (cmd_) so they never collide
  // with the existing brand emoji names.
  const seen = new Set(list.map((target) => target.name));
  for (const entry of commandEmojiFiles()) {
    const name = `cmd_${entry.name}`;
    if (seen.has(name)) continue;
    seen.add(name);
    list.push({ name, file: path.join(ROOT, 'assets', 'loayx', entry.file) });
  }
  return list;
}

(async () => {
  const list = targets();
  console.log(`Syncing ${list.length} brand emojis with application ${applicationId} (token hidden)...`);

  const existing = await api('GET', `/applications/${applicationId}/emojis`);
  // Discord caps application emojis at 2000; refuse to start a doomed batch.
  const CAPACITY = 2000;
  if ((existing.items?.length ?? 0) + list.length > CAPACITY) {
    console.error(`Not enough application emoji capacity: ${existing.items?.length ?? 0} used + ${list.length} needed > ${CAPACITY}`);
    process.exit(1);
  }
  const byName = new Map((existing.items ?? []).map((emoji) => [emoji.name, emoji]));
  console.log(`Already on Discord: ${byName.size}`);

  const registry = fs.existsSync(REGISTRY)
    ? JSON.parse(fs.readFileSync(REGISTRY, 'utf8'))
    : {};
  let uploaded = 0;
  let reused = 0;
  const failed = [];

  for (const target of list) {
    if (byName.has(target.name)) {
      registry[target.name] = byName.get(target.name).id;
      reused += 1;
      continue;
    }

    try {
      const buffer = fs.readFileSync(target.file);
      if (buffer.length > MAX_BYTES) throw new Error(`file too large (${buffer.length} bytes)`);
      const created = await api('POST', `/applications/${applicationId}/emojis`, {
        name: target.name,
        image: `data:image/png;base64,${buffer.toString('base64')}`,
      });
      registry[target.name] = created.id;
      uploaded += 1;
      // Save after every upload so an interrupted run keeps its progress.
      fs.mkdirSync(path.dirname(REGISTRY), { recursive: true });
      fs.writeFileSync(REGISTRY, JSON.stringify(registry, null, 2) + '\n');
      console.log(`✔ uploaded ${target.name}`);
      await sleep(300);
    } catch (error) {
      failed.push(target.name);
      console.error(`✖ ${target.name}: ${error.message}`);
    }
  }

  fs.mkdirSync(path.dirname(REGISTRY), { recursive: true });
  fs.writeFileSync(REGISTRY, JSON.stringify(registry, null, 2) + '\n');

  console.log('');
  console.log(`Uploaded now: ${uploaded} | reused: ${reused} | failed: ${failed.length}`);
  console.log(`Registry: ${Object.keys(registry).length}/${list.length} entries -> data/brand-emoji-ids.json`);
  if (failed.length) {
    console.log(`Failed: ${failed.join(', ')}`);
    process.exitCode = 1;
  }
})();
