'use strict';

/** Bank, investment and wealth cards - rendered by the central image system. */

const { baseCard, formatInline } = require('./template');
const { renderPng } = require('./renderer');

const L = {
  ar: {
    bank: 'البنك', wallet: 'المحفظة', vault: 'البنك', invested: 'الاستثمارات', net: 'صافي الثروة',
    assets: 'الأصول', holdings: 'الحيازات', stocks: 'سوق الأسهم', property: 'العقارات', business: 'الشركات',
    portfolio: 'محفظة الاستثمار', wealth: 'الثروة والترتيب', challenges: 'التحديات', history: 'سجل العمليات',
    trading: 'التداول',
    price: 'السعر', change: 'التغير', income: 'دخل كل 6 ساعات', qty: 'الكمية', value: 'القيمة', avg: 'متوسط الشراء',
    profit: 'الربح/الخسارة', top: 'الأغنى', investors: 'أفضل المستثمرين', position: 'ترتيبك', none: 'لا يوجد شيء هنا بعد',
    [ 'hint']: 'استخدم الأزرار أو الأوامر: !bank stocks · !bank buy <id>',
    pending: 'قيد الانتظار', accepted: 'مقبولة', ready: 'جاهزة', finished: 'منتهية',
  },
  en: {
    bank: 'BANK', wallet: 'Wallet', vault: 'Bank', invested: 'Investments', net: 'Net worth',
    assets: 'Assets', holdings: 'Holdings', stocks: 'Stock market', property: 'Real estate', business: 'Businesses',
    portfolio: 'Portfolio', wealth: 'Wealth & ranking', challenges: 'Challenges', history: 'Transactions',
    trading: 'Trading',
    price: 'Price', change: 'Change', income: 'Income / 6h', qty: 'Qty', value: 'Value', avg: 'Avg. buy',
    profit: 'Profit / loss', top: 'Richest', investors: 'Top investors', position: 'Your position', none: 'Nothing here yet',
    hint: 'Use the buttons or: !bank stocks · !bank buy <id>',
    pending: 'Pending', accepted: 'Accepted', ready: 'Ready', finished: 'Finished',
  },
};

const labels = (lang) => L[lang] ?? L.en;
const money = (value) => `${Math.round(value).toLocaleString('en-US')} ⟦coin⟧`;
const signed = (value) => `${value >= 0 ? '+' : ''}${Math.round(value).toLocaleString('en-US')}`;

function row(label, value) {
  return `<div class="row"><span class="k">${formatInline(label)}</span><span class="v">${formatInline(value)}</span></div>`;
}

function assetName(asset, lang) {
  return lang === 'ar' ? asset.name_ar : asset.name_en;
}

function changePercent(asset) {
  if (!asset.previous) return 0;
  return Math.round(((asset.price - asset.previous) / asset.previous) * 100);
}

async function renderBankOverview({ lang, balance, holdings, net, ledger, gameStats = null }) {
  const l = labels(lang);
  const rows = [
    row(l.wallet, money(balance.coins)),
    row(l.vault, money(balance.bank)),
    row(l.invested, money(holdings.value)),
    row(l.net, money(net)),
    row(l.assets, String(holdings.count)),
    ...(gameStats
      ? [
          row('Blackjack', `${gameStats.blackjackNet >= 0 ? '+' : ''}${money(gameStats.blackjackNet)} · ${gameStats.blackjackRounds}`),
          row('Roulette', `${gameStats.rouletteNet >= 0 ? '+' : ''}${money(gameStats.rouletteNet)} · ${gameStats.rouletteRounds}`),
          row(lang === 'ar' ? 'سرقات' : 'Heists', `${gameStats.heistWins}/${gameStats.heistAttempts} · ${money(gameStats.stolen)}`),
        ]
      : []),
  ];
  const recent = ledger
    .slice(0, 4)
    .map((entry) => `-# ${entry.kind} · ${signed(entry.amount)} · ${new Date(entry.created_at).toISOString().slice(0, 10)}`)
    .join('\n');
  const vaultShare = balance.coins + balance.bank > 0
    ? Math.round((balance.bank / (balance.coins + balance.bank)) * 100)
    : 0;
  const html = baseCard({
    lang, title: `${l.bank} · LOAYX`, badge: 'BANK',
    subtitle: `${l.net} · ${money(net)}`,
    body: `<div class="lines">${rows.join('')}</div>${recent ? `<div style="margin-top:14px">${recent}</div>` : ''}`,
    footer: l.hint,
    progress: vaultShare,
    chips: [`${l.vault} ${vaultShare}%`, `${l.assets}: ${holdings.count}`],
  });
  const height = Math.min(920, 330 + rows.length * 44 + (recent ? 90 : 0));
  return renderPng(html, { width: 900, height });
}

async function renderAssetMarket({ lang, kind, assets, owned }) {
  const l = labels(lang);
  const titles = { stock: l.stocks, property: l.property, business: l.business };
  const body = assets
    .map((asset) => {
      const change = changePercent(asset);
      const extra = asset.income ? ` · ${l.income}: ${money(asset.income)}` : '';
      return `<div style="margin-bottom:9px">**${assetName(asset, lang)}** · \`${asset.id}\`\n${money(asset.price)} · ${change >= 0 ? '▲' : '▼'} ${change}%${extra}${owned.has(asset.id) ? ' · ✔' : ''}</div>`;
    })
    .join('');
  const html = baseCard({
    lang, title: titles[kind] ?? kind, badge: kind.toUpperCase(),
    body: body || l.none, footer: '!bank buy <id> · !bank sell <id>',
  });
  return renderPng(html, { width: 900, height: Math.min(1000, 300 + assets.length * 52) });
}

async function renderPortfolio({ lang, holdings, total, net }) {
  const l = labels(lang);
  const body = holdings.length
    ? holdings
        .map((holding) => {
          const value = holding.quantity * holding.price;
          const cost = holding.quantity * holding.avg_price;
          const profit = value - cost;
          return `<div style="margin-bottom:9px">**${assetName(holding, lang)}** ×${holding.quantity} (${l.qty})\n${l.value}: ${money(value)} · ${l.avg}: ${money(holding.avg_price)} · ${l.profit}: ${signed(profit)}${holding.upgrade_level ? ` · ⬆ ${holding.upgrade_level}` : ''}</div>`;
        })
        .join('')
    : l.none;
  const html = baseCard({
    lang, title: l.portfolio, badge: 'PORTFOLIO',
    body, footer: `${l.invested}: ${money(total)} · ${l.net}: ${money(net)}`,
  });
  return renderPng(html, { width: 900, height: Math.min(1000, 320 + holdings.length * 58) });
}

async function renderWealth({ lang, rows, investors, position }) {
  const l = labels(lang);
  const list = rows
    .map((entry, index) => `${index + 1}. <@${entry.id}> · ${money(entry.net)}`)
    .join('\n');
  const inv = investors
    .map((entry, index) => `${index + 1}. <@${entry.id}> · ${money(entry.invested)}`)
    .join('\n');
  const html = baseCard({
    lang, title: l.wealth, badge: 'WEALTH',
    body: `### ${l.top}\n${list || l.none}\n\n### ${l.investors}\n${inv || l.none}\n\n**${l.position}** · #${position}`,
  });
  return renderPng(html, { width: 900, height: 640 });
}

async function renderChallengePanel({ lang, challenges }) {
  const l = labels(lang);
  const body = challenges.length
    ? challenges
        .map(
          (challenge) =>
            `**#${challenge.id}** · <@${challenge.challenger_id}> × <@${challenge.opponent_id}> · ${
              l[challenge.status] ?? challenge.status
            }${challenge.winner_id ? ` · 🏆 <@${challenge.winner_id}>` : ''}`
        )
        .join('\n')
    : l.none;
  const html = baseCard({
    lang, title: l.challenges, badge: 'VS', body,
    footer: '!bank challenge @user · !bank accept <id> · !bank rps <id> <rock|paper|scissors>',
  });
  return renderPng(html, { width: 900, height: 460 });
}

async function renderAssetDetail({ lang, asset, holding }) {
  const l = labels(lang);
  const change = changePercent(asset);
  const value = holding ? holding.quantity * asset.price : 0;
  const cost = holding ? holding.quantity * holding.avg_price : 0;
  const level = holding?.upgrade_level ?? 0;
  const income = asset.income
    ? Math.round(asset.income * (holding?.quantity ?? 1) * (1 + level * 0.25))
    : 0;
  const rows = [
    row(l.price, money(asset.price)),
    row(l.change, `${change >= 0 ? '▲' : '▼'} ${change}%`),
    ...(asset.income ? [row(l.income, money(income))] : []),
    row(l.qty, String(holding?.quantity ?? 0)),
    row(l.avg, money(holding?.avg_price ?? 0)),
    row(l.value, money(value)),
    row(l.profit, signed(value - cost)),
    row('Upgrade', `Lv ${level}`),
  ];
  const actions = [`\`!bank buy ${asset.id} <qty>\``, `\`!bank sell ${asset.id} <qty>\``];
  if (asset.income) actions.push(`\`!bank collect ${asset.id}\``);
  if (asset.upgrade_cost) actions.push(`\`!bank upgrade ${asset.id}\``);
  const html = baseCard({
    lang,
    title: assetName(asset, lang),
    subtitle: asset.id,
    badge: asset.kind.toUpperCase(),
    body: `<div class="lines">${rows.join('')}</div>`,
    footer: actions.join(' · '),
  });
  return renderPng(html, { width: 900, height: 560 });
}

async function renderTradingPanel({ lang, assets, holdings, balance }) {
  const l = labels(lang);
  const body = assets
    .map((asset) => {
      const holding = holdings.find((entry) => entry.asset_id === asset.id);
      const change = changePercent(asset);
      return `<div style="margin-bottom:8px">**${assetName(asset, lang)}** · \`${asset.id}\` · ${money(asset.price)} · ${change >= 0 ? '▲' : '▼'} ${change}%${holding ? ` · ×${holding.quantity}` : ''}</div>`;
    })
    .join('');
  const html = baseCard({
    lang,
    title: l.trading,
    badge: 'TRADE',
    body: `${body}<div style="margin-top:14px">${l.wallet}: ${money(balance.coins)} · ${l.vault}: ${money(balance.bank)}</div>`,
    footer: '!bank buy <id> <qty> · !bank sell <id> <qty>',
  });
  return renderPng(html, { width: 900, height: 680 });
}

async function renderBusinessPanel({ lang, holdings }) {
  const l = labels(lang);
  const businesses = holdings.filter((holding) => holding.kind === 'business');
  const totalIncome = businesses.reduce(
    (sum, holding) => sum + Math.round(holding.income * holding.quantity * (1 + holding.upgrade_level * 0.25)),
    0
  );
  const body = businesses.length
    ? businesses
        .map(
          (holding) =>
            `**${assetName(holding, lang)}** ×${holding.quantity} · Lv ${holding.upgrade_level}\n${l.income}: ${money(Math.round(holding.income * holding.quantity * (1 + holding.upgrade_level * 0.25)))} · ${l.value}: ${money(holding.quantity * holding.price)}`
        )
        .join('\n\n')
    : l.none;
  const html = baseCard({
    lang,
    title: l.business,
    badge: 'MANAGE',
    body,
    footer: `${l.income}: ${money(totalIncome)} · !bank collect <id> · !bank upgrade <id>`,
  });
  return renderPng(html, { width: 900, height: 560 });
}

async function renderMarketPage({ lang, stocks, properties, businesses, balance }) {
  const l = labels(lang);
  const block = (title, list) =>
    `### ${title}\n${list
      .slice(0, 3)
      .map((asset) => `• ${assetName(asset, lang)} · ${money(asset.price)}`)
      .join('\n')}`;
  const html = baseCard({
    lang,
    title: l.market,
    badge: 'MARKET',
    body: [
      block(l.stocks, stocks),
      block(l.property, properties),
      block(l.business, businesses),
      `-# ${l.marketHint}`,
    ].join('\n\n'),
    footer: `${l.wallet}: ${money(balance.coins)} · ${l.vault}: ${money(balance.bank)}`,
  });
  return renderPng(html, { width: 900, height: 620 });
}

module.exports = {
  renderBankOverview,
  renderAssetMarket,
  renderAssetDetail,
  renderTradingPanel,
  renderBusinessPanel,
  renderMarketPage,
  renderPortfolio,
  renderWealth,
  renderChallengePanel,
};
