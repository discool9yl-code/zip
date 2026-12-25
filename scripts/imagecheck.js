'use strict';

/**
 * Image-Based Interface System tests.
 * Renders real PNGs for Arabic RTL, English LTR, long content, the cache and
 * the failure fallback. Run: npm run test:images
 */

const assert = require('node:assert');
const { renderPng, renderInfoCard, renderInfoBanner, supportedSections, sectionLabel, sectionEmoji, renderGameQuestion, renderGameResult, renderFlagQuestion, renderFlagResult, renderXoBoard, renderNowPlaying, renderQueuePage, renderAssetDetail, renderMarketPage, formatInline, baseCard, clearImageCache, closeRenderer } = require('../src/ui/image');

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

function pngSize(buffer) {
  if (!buffer || buffer.length < 24 || !buffer.subarray(0, 4).equals(PNG_MAGIC)) return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

const failures = [];
let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`✔ ${name}`);
  } catch (error) {
    failures.push(name);
    console.error(`✖ ${name}`);
    console.error(`  ${error.message}`);
  }
}

(async () => {
  const timings = [];

  await test('Arabic question card renders a real PNG (RTL, 1800×1040)', async () => {
    const start = Date.now();
    const buffer = await renderGameQuestion({
      lang: 'ar',
      title: 'لعبة الأسئلة',
      prompt: 'ما هي عاصمة المملكة العربية السعودية؟ 🇸🇦',
      hint: 'تقع في وسط شبه الجزيرة العربية',
      seconds: 30,
    });
    timings.push(Date.now() - start);
    const size = pngSize(buffer);
    assert.ok(buffer && buffer.length > 5000, 'empty PNG');
    assert.deepStrictEqual(size, { width: 1800, height: 1040 });
  });

  await test('English result card renders a real PNG (LTR, 1800×840)', async () => {
    const start = Date.now();
    const buffer = await renderGameResult({
      lang: 'en',
      won: true,
      title: 'Correct!',
      rows: [
        { label: 'Answer', value: 'Riyadh' },
        { label: 'Points', value: '10' },
      ],
    });
    timings.push(Date.now() - start);
    const size = pngSize(buffer);
    assert.ok(buffer && buffer.length > 5000, 'empty PNG');
    assert.deepStrictEqual(size, { width: 1800, height: 840 });
  });

  await test('long content stays inside the card (overflow hidden, auto-shrink)', async () => {
    const long = 'هذا نص طويل جداً لاختبار حدود البطاقة. '.repeat(30);
    const buffer = await renderInfoCard({
      lang: 'ar',
      title: 'اختبار النص الطويل',
      text: long,
      rows: [{ label: 'الرصيد', value: '12,450 ⟦coin⟧' }],
      badge: 'BANK',
      chips: ['المحفظة', 'البنك', 'الاستثمار'],
    });
    assert.ok(pngSize(buffer), 'not a PNG');
  });

  await test('identical content is cached (same buffer, no second render)', async () => {
    const html = baseCard({ lang: 'en', title: 'Cache', body: 'same content' });
    clearImageCache();
    const first = await renderPng(html);
    const second = await renderPng(html);
    assert.ok(first);
    assert.strictEqual(first, second);
  });

  await test('render failure returns null instead of throwing', async () => {
    const result = await renderPng('<p>never</p>', { width: -5, height: -5 });
    assert.strictEqual(result, null);
  });

  await test('user text is escaped (no raw HTML injection)', () => {
    const html = formatInline('<script>alert(1)</script> **bold**');
    assert.ok(!html.includes('<script>'), 'script tag was not escaped');
    assert.ok(html.includes('&lt;script&gt;'));
    assert.ok(html.includes('<strong>bold</strong>'));
  });

  await test('informational banner renders real rows (Arabic RTL, 3000×920)', async () => {
    const buffer = await renderInfoBanner({
      lang: 'ar',
      section: 'profile',
      name: 'ليان',
      subtitle: 'الأسطورة · @layan',
      rows: [
        { label: 'المستوى', value: '16' },
        { label: 'XP', value: '1,240 / 2,000' },
        { label: 'المحفظة', value: '2,450 ⟦coin⟧' },
        { label: 'البنك', value: '12,000 ⟦coin⟧' },
        { label: 'السمعة', value: '47' },
      ],
      progress: 62,
      progressLabel: '1,240/2,000 XP',
      chips: ['LOAYX', 'Your Social Universe'],
    });
    assert.ok(buffer && buffer.length > 5000, 'empty PNG');
    assert.deepStrictEqual(pngSize(buffer), { width: 3000, height: 920 });
  });

  await test('informational banner handles English and long values', async () => {
    const buffer = await renderInfoBanner({
      lang: 'en',
      section: 'leaderboard',
      name: 'A rather long member display name that must wrap',
      rows: Array.from({ length: 10 }, (_, index) => ({
        label: `#${index + 1} member_${index}`,
        value: `Lv ${index + 1} · ${1000 * (index + 1)} XP`,
      })),
    });
    assert.ok(pngSize(buffer), 'not a PNG');
  });

  await test('all 20 sections have a bilingual banner identity', () => {
    const sections = supportedSections();
    assert.strictEqual(sections.length, 20);
    for (const section of sections) {
      assert.ok(sectionLabel(section, 'ar'), `${section} missing Arabic`);
      assert.ok(sectionLabel(section, 'en'), `${section} missing English`);
      assert.ok(sectionEmoji(section), `${section} missing emoji`);
    }
  });

  await test('bank asset detail and market page render', async () => {
    const detail = await renderAssetDetail({
      lang: 'ar',
      asset: { id: 'stock:lumn', kind: 'stock', name_ar: 'لومن', name_en: 'Lumen', price: 88, previous: 80, income: 0, upgrade_cost: 0 },
      holding: { quantity: 3, avg_price: 70, upgrade_level: 0 },
    });
    assert.ok(pngSize(detail), 'detail is not a PNG');

    const asset = (id, ar, en, price) => ({ id, kind: 'stock', name_ar: ar, name_en: en, price, previous: price, income: 0, upgrade_cost: 0 });
    const market = await renderMarketPage({
      lang: 'en',
      stocks: [asset('stock:a', 'أ', 'Alpha', 10)],
      properties: [asset('property:b', 'ب', 'Beta', 20)],
      businesses: [asset('business:c', 'ج', 'Gamma', 30)],
      balance: { coins: 100, bank: 50 },
    });
    assert.ok(pngSize(market), 'market is not a PNG');
  });

  await test('flags and XO game images render', async () => {
    const question = await renderFlagQuestion({
      lang: 'ar',
      title: 'لعبة الأعلام',
      flag: '🇸🇦',
      prompt: 'ما هذه الدولة؟',
      seconds: 30,
    });
    assert.ok(pngSize(question), 'flag question is not a PNG');

    const result = await renderFlagResult({
      lang: 'en',
      won: true,
      flag: '🇯🇵',
      country: 'Japan',
      user: 'layan',
    });
    assert.ok(pngSize(result), 'flag result is not a PNG');

    const board = await renderXoBoard({
      lang: 'ar',
      board: ['x', 'o', null, 'x', 'o', null, null, null, 'x'],
      winner: 'x',
      status: 'الفائز: X',
    });
    assert.ok(pngSize(board), 'XO board is not a PNG');
  });

  await test('music now-playing and queue images render (mocked player states)', async () => {
    const track = { title: 'Layla', duration: 213, source: 'youtube', requesterId: '111111111111111111' };
    const nowPlaying = await renderNowPlaying({
      lang: 'ar',
      track,
      position: 42,
      volume: 75,
      loop: 'queue',
      queueLength: 4,
    });
    assert.ok(pngSize(nowPlaying), 'Arabic now-playing is not a PNG');

    const paused = await renderNowPlaying({ lang: 'en', track, position: 100, paused: true });
    assert.ok(pngSize(paused), 'English paused now-playing is not a PNG');

    const idle = await renderNowPlaying({ lang: 'en', track: null });
    assert.ok(pngSize(idle), 'idle now-playing is not a PNG');

    const queue = await renderQueuePage({
      lang: 'ar',
      items: [
        { title: 'Track One', duration: 180, source: 'youtube' },
        { title: 'Track Two', duration: 240, source: 'spotify' },
        { title: 'Track Three', duration: 61, source: 'file' },
      ],
      start: 0,
      page: 1,
      pages: 2,
      current: track,
    });
    assert.ok(pngSize(queue), 'queue page is not a PNG');

    const empty = await renderQueuePage({ lang: 'en', items: [], page: 1, pages: 1 });
    assert.ok(pngSize(empty), 'empty queue is not a PNG');
  });

  await closeRenderer();

  const total = timings.reduce((sum, value) => sum + value, 0);
  console.log(`\nRender timings: ${timings.map((value) => `${value}ms`).join(', ')} · total ${total}ms`);
  if (failures.length) {
    console.error(`Image check failed: ${failures.length} failing, ${passed} passing.`);
    process.exitCode = 1;
  } else {
    console.log(`Image check passed: ${passed} tests.`);
  }
})();
