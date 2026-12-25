'use strict';

/**
 * Builds the anime GIF library from Tenor or Giphy (whichever key exists).
 * Usage: npm run gifs-fetch  (needs TENOR_API_KEY or GIPHY_API_KEY)
 * Output: data/gif-library.json  { reactions: { hug: [{ url, source, title }] } }
 */

const fs = require('node:fs');
const path = require('node:path');
const { REACTIONS } = require('../src/data/reactions');
const { mergeGifResults } = require('../src/systems/reactions');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const OUT = path.join(__dirname, '..', 'data', 'gif-library.json');
const KLIPY = process.env.KLIPY_API_KEY;
const TENOR = process.env.TENOR_API_KEY;
const GIPHY = process.env.GIPHY_API_KEY;
const TARGET_PER_REACTION = 30;
const QUERIES = {
  hug: 'anime hug', kiss: 'anime kiss', pat: 'anime head pat', wave: 'anime wave',
  punch: 'anime punch', poke: 'anime poke', slap: 'anime slap', cuddle: 'anime cuddle',
  highfive: 'anime high five', boop: 'anime boop', handhold: 'anime holding hands',
  dance: 'anime dance',
  lick: 'anime lick',
  bonk: 'anime bonk',
  yeet: 'anime yeet',
  squish: 'anime squish',
  stare: 'anime stare',
  facepalm: 'anime facepalm',
  shrug: 'anime shrug',
  faint: 'anime faint',
  rage: 'anime rage',
  gasp: 'anime gasp',
  heartbreak: 'anime heartbreak',
  flirt: 'anime flirt',
  tease: 'anime tease',
  wink: 'anime wink',
  cheer: 'anime cheer',
  tickle: 'anime tickle', bite: 'anime bite', cry: 'anime crying', blush: 'anime blush', laugh: 'anime laugh',
};

async function json(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${new URL(url).hostname}`);
  return response.json();
}

async function fromTenor(query) {
  const data = await json(`https://tenor.googleapis.com/v2/search?q=${encodeURIComponent(query)}&key=${TENOR}&limit=50&media_filter=gif&contentfilter=high`);
  return (data.results ?? [])
    .map((item) => ({ url: item.media_formats?.gif?.url, title: item.content_description ?? query, source: 'tenor' }))
    .filter((entry) => entry.url && /\.gif($|\?)/i.test(entry.url));
}

async function fromKlipy(query) {
  const data = await json(
    'https://api.klipy.com/api/v1/' + KLIPY + '/gifs/search?q=' + encodeURIComponent(query) + '&page=1&per_page=50&content_filter=high&format_filter=gif'
  );
  return (data.data?.data ?? [])
    .map((item) => {
      const gif = item.file?.hd?.gif ?? item.file?.md?.gif ?? item.file?.sm?.gif;
      return { url: gif?.url, width: gif?.width, height: gif?.height, title: item.title ?? query, source: 'klipy' };
    })
    .filter((entry) => entry.url && /\.gif($|\?)/i.test(entry.url));
}

async function fromGiphy(query) {
  const data = await json(`https://api.giphy.com/v1/gifs/search?api_key=${GIPHY}&q=${encodeURIComponent(query)}&limit=50&rating=pg`);
  return (data.data ?? [])
    .map((item) => ({ url: item.images?.original?.url, title: item.title ?? query, source: 'giphy' }))
    .filter((entry) => entry.url && /\.gif($|\?)/i.test(entry.url));
}

(async () => {
  if (!KLIPY && !TENOR && !GIPHY) {
    console.log('No KLIPY_API_KEY, TENOR_API_KEY or GIPHY_API_KEY configured - nothing fetched.');
    console.log('Add one to .env, then run: npm run gifs-fetch');
    process.exit(0);
  }
  const reactions = {};
  for (const id of Object.keys(REACTIONS)) {
    const query = QUERIES[id] ?? `anime ${id}`;
    const providers = [KLIPY && fromKlipy, TENOR && fromTenor, GIPHY && fromGiphy].filter(Boolean);
    const lists = [];
    for (const provider of providers) {
      try {
        lists.push(await provider(query));
      } catch (error) {
        // One failing provider must never stop the other one.
        console.log(`${provider.name} failed for ${id}: ${error.message}`);
      }
    }
    reactions[id] = mergeGifResults(lists).slice(0, TARGET_PER_REACTION);
    console.log(`${id}: ${reactions[id].length} GIFs`);
  }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ sources: [KLIPY && 'klipy', TENOR && 'tenor', GIPHY && 'giphy'].filter(Boolean), fetchedAt: Date.now(), reactions }, null, 2) + '\n');
  const total = Object.values(reactions).reduce((sum, list) => sum + list.length, 0);
  console.log(`\nSaved ${total} GIF links to data/gif-library.json`);
})();
