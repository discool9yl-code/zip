'use strict';

/**
 * !bank - LOAYX bank hub: account, stocks, property, business, portfolio,
 * wealth and challenges. All money operations go through the atomic
 * investment engine; panels are rendered by the central image system.
 */

const {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  MediaGalleryBuilder,
  MessageFlags,
} = require('discord.js');
const { resolveLang } = require('../../utils/lang');
const { getBalance } = require('../../database/economy');
const inv = require('../../database/investments');
const { getEconomyStats } = require('../../database/gameStats');
const { getEmoji } = require('../../brand');
const { buildNotice } = require('../../ui/notice');
const { baseContainer } = require('../../ui/components');
const {
  renderBankOverview,
  renderAssetMarket,
  renderAssetDetail,
  renderTradingPanel,
  renderBusinessPanel,
  renderMarketPage,
  renderPortfolio,
  renderWealth,
  renderChallengePanel,
} = require('../../ui/image/economy');

const T = {
  ar: {
    title: 'البنك', noFunds: 'رصيدك لا يكفي.', owned: 'لا تملك هذا الأصل.', qty: 'كمية غير صالحة.',
    bought: 'تم الشراء', sold: 'تم البيع', income: 'تم تحصيل الدخل', upgraded: 'تم التطوير',
    cooldown: 'الدخل متاح لاحقاً.', notfound: 'الأصل غير موجود.', challengeSelf: 'لا يمكنك تحدي نفسك.',
    challengePending: 'تحدٍّ قائم بالفعل بينكما.', challengeCreated: 'تم إنشاء التحدي',
    acceptHint: 'ليقبله الخصم: !bank accept <id> ثم !bank rps <id> rock|paper|scissors',
    accepted: 'تم قبول التحدي.', notAllowed: 'غير مسموح.', waiting: 'بانتظار اختيار الخصم.',
    winner: 'الفائز', tie: 'تعادل', prize: 'المكافأة', market: 'السوق',
    marketHint: 'السوق الاقتصادي موجود في !shop و !inventory (نفس الرصيد).',
    unknown: 'قسم غير معروف.', help: 'الأقسام: stocks · property · business · portfolio · wealth · challenges · market · history',
    history: 'سجل العمليات', noHistory: 'لا توجد عمليات بعد.',
  },
  en: {
    title: 'Bank', noFunds: 'Not enough coins.', owned: 'You do not own this asset.', qty: 'Invalid quantity.',
    bought: 'Purchased', sold: 'Sold', income: 'Income collected', upgraded: 'Upgraded',
    cooldown: 'Income is on cooldown.', notfound: 'Asset not found.', challengeSelf: 'You cannot challenge yourself.',
    challengePending: 'A challenge is already pending.', challengeCreated: 'Challenge created',
    acceptHint: 'Opponent: !bank accept <id> then !bank rps <id> rock|paper|scissors',
    accepted: 'Challenge accepted.', notAllowed: 'Not allowed.', waiting: 'Waiting for your opponent.',
    winner: 'Winner', tie: 'Tie', prize: 'Prize', market: 'Market',
    marketHint: 'The economic market lives in !shop and !inventory (same balance).',
    unknown: 'Unknown section.', help: 'Sections: stocks · property · business · portfolio · wealth · challenges · market · history',
    history: 'Transactions', noHistory: 'No transactions yet.',
  },
};

const labels = (lang) => T[lang] ?? T.en;
const money = (value) => `${Math.round(value).toLocaleString('en-US')} ${getEmoji('loayxcoin')}`;

function imageContainer(buffer, filename, rows = []) {
  const container = baseContainer().addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems({ media: { url: `attachment://${filename}` } })
  );
  for (const row of rows) container.addActionRowComponents(row);
  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    files: [new AttachmentBuilder(buffer, { name: filename })],
  };
}

function navRow(userId, lang) {
  const item = (view, label, style = ButtonStyle.Secondary) =>
    new ButtonBuilder().setCustomId(`bank:view:${view}:${userId}`).setLabel(label).setStyle(style);
  return [
    new ActionRowBuilder().addComponents(
      item('stocks', lang === 'ar' ? 'الأسهم' : 'Stocks'),
      item('property', lang === 'ar' ? 'العقارات' : 'Property'),
      item('business', lang === 'ar' ? 'الشركات' : 'Business'),
      item('portfolio', lang === 'ar' ? 'المحفظة' : 'Portfolio'),
      item('overview', lang === 'ar' ? 'الرئيسية' : 'Home', ButtonStyle.Primary)
    ),
    new ActionRowBuilder().addComponents(
      item('wealth', lang === 'ar' ? 'الثروة' : 'Wealth'),
      item('challenges', lang === 'ar' ? 'التحديات' : 'Challenges'),
      item('trade', lang === 'ar' ? 'التداول' : 'Trade'),
      item('market', lang === 'ar' ? 'السوق' : 'Market'),
      item('manage', lang === 'ar' ? 'إدارة' : 'Manage')
    ),
  ];
}

function detailRow(assetIdValue, userId, lang) {
  const asset = inv.getAsset(assetIdValue);
  const item = (action, label, style = ButtonStyle.Secondary) =>
    new ButtonBuilder().setCustomId(`bank:${action}:${assetIdValue}:${userId}`).setLabel(label).setStyle(style);
  const buttons = [
    item('buy', lang === 'ar' ? 'شراء' : 'Buy', ButtonStyle.Success),
    item('sell', lang === 'ar' ? 'بيع' : 'Sell', ButtonStyle.Danger),
  ];
  if (asset?.income) buttons.push(item('collect', lang === 'ar' ? 'تحصيل' : 'Collect'));
  if (asset?.upgrade_cost) buttons.push(item('upgrade', lang === 'ar' ? 'تطوير' : 'Upgrade'));
  return [new ActionRowBuilder().addComponents(buttons.slice(0, 5))];
}

/** Builds one panel (used by the command and the buttons). */
async function renderView({ lang, view = 'overview', userId }) {
  const balance = getBalance(userId);
  const holdings = inv.listHoldings(userId);
  const total = holdings.reduce((sum, holding) => sum + holding.quantity * holding.price, 0);
  const net = Number(balance.coins) + Number(balance.bank) + total;

  if (view === 'stocks' || view === 'property' || view === 'business') {
    const kind = view === 'stocks' ? 'stock' : view;
    const assets = inv.listAssets(kind);
    const owned = new Set(holdings.filter((h) => h.kind === kind).map((h) => h.asset_id));
    const buffer = await renderAssetMarket({ lang, kind, assets, owned });
    return { buffer, filename: `loayx-${kind}.png`, view };
  }

  if (view === 'portfolio') {
    const buffer = await renderPortfolio({ lang, holdings, total, net });
    return { buffer, filename: 'loayx-portfolio.png', view };
  }

  if (view === 'wealth') {
    const rows = inv.getWealthLeaderboard(5);
    const investors = inv.getInvestorLeaderboard(5);
    const position = Math.max(1, inv.getWealthLeaderboard(100).findIndex((row) => row.id === userId) + 1);
    const buffer = await renderWealth({ lang, rows, investors, position });
    return { buffer, filename: 'loayx-wealth.png', view };
  }

  if (view === 'challenges') {
    const challenges = inv.listChallenges(null, 30).filter(
      (challenge) => challenge.challenger_id === userId || challenge.opponent_id === userId
    );
    const buffer = await renderChallengePanel({ lang, challenges: challenges.slice(0, 8) });
    return { buffer, filename: 'loayx-challenges.png', view };
  }

  if (view === 'trade') {
    const buffer = await renderTradingPanel({ lang, assets: inv.listAssets('stock'), holdings, balance });
    return { buffer, filename: 'loayx-trading.png', view };
  }

  if (view === 'manage') {
    const buffer = await renderBusinessPanel({ lang, holdings });
    return { buffer, filename: 'loayx-business-manage.png', view };
  }

  if (view === 'market') {
    const buffer = await renderMarketPage({
      lang,
      stocks: inv.listAssets('stock'),
      properties: inv.listAssets('property'),
      businesses: inv.listAssets('business'),
      balance,
    });
    return { buffer, filename: 'loayx-market.png', view };
  }

  if (view.includes(':')) {
    const asset = inv.getAsset(view);
    if (asset) {
      const buffer = await renderAssetDetail({ lang, asset, holding: inv.getHolding(userId, view) });
      return { buffer, filename: `loayx-${asset.kind}-detail.png`, view };
    }
  }

  const buffer = await renderBankOverview({
    lang,
    gameStats: getEconomyStats(userId),
    balance,
    holdings: { value: total, count: holdings.length },
    net,
    ledger: inv.getLedger(userId, 4),
  });
  return { buffer, filename: 'loayx-bank.png', view: 'overview' };
}

/** Asset-kind glyph for ledger entries (stock/property/business). */
function ledgerEmoji(entry) {
  const kind = String(entry.asset_id ?? '').split(':')[0];
  if (kind === 'property') return getEmoji('property');
  if (kind === 'business') return getEmoji('business');
  if (kind === 'stock') return getEmoji('investment');
  return entry.amount >= 0 ? getEmoji('profit') : getEmoji('loss');
}

module.exports = {
  name: 'bank',
  aliases: ['بنك', 'البنك'],
  category: 'economy',
  description: 'LOAYX bank: account, stocks, property, business, challenges and wealth',
  renderView,

  async execute(message, args) {
    const lang = resolveLang(message.author.id, message.guild?.id);
    const l = labels(lang);
    const userId = message.author.id;
    const action = (args[0] || 'overview').toLowerCase();

    if (['loan', 'قرض', 'repay', 'سداد', 'debts', 'ديون'].includes(action)) {
      const { handleLoan } = require('../../systems/loans');
      return handleLoan(message, args.slice(1), lang, action);
    }

    if (['overview', 'stocks', 'property', 'business', 'portfolio', 'wealth', 'challenges', 'trade', 'manage', 'market'].includes(action)) {
      const panel = await renderView({ lang, view: action, userId });
      if (!panel.buffer) return message.reply(buildNotice({ title: `${getEmoji('bank')} ${l.title}`, message: l.help }));
      return message.reply(imageContainer(panel.buffer, panel.filename, navRow(userId, lang)));
    }

    if (action === 'stock' || action === 'property') {
      const assetId = args[1]?.includes(':') ? args[1] : `${action}:${args[1] ?? ''}`;
      const panel = await renderView({ lang, view: assetId, userId });
      if (!panel.buffer) return message.reply(buildNotice({ title: `${getEmoji('bank')} ${l.title}`, message: l.notfound }));
      return message.reply(
        imageContainer(panel.buffer, panel.filename, [
          ...detailRow(assetId, userId, lang),
          ...navRow(userId, lang),
        ])
      );
    }

    if (action === 'history') {
      const entries = inv.getLedger(userId, 10);
      return message.reply(
        buildNotice({
          title: `${getEmoji('bank')} ${l.history}`,
          message: entries.length
            ? entries.map((entry) => `${ledgerEmoji(entry)} ${entry.kind} · ${entry.amount > 0 ? '+' : ''}${entry.amount} · <t:${Math.floor(entry.created_at / 1000)}:R>`).join('\n')
            : l.noHistory,
        })
      );
    }

    if (action === 'buy' || action === 'sell') {
      const assetId = args[1];
      const quantity = Number(args[2] || 1);
      const result = action === 'buy' ? inv.buy(userId, assetId, quantity) : inv.sell(userId, assetId, quantity);
      const reason = { funds: l.noFunds, ownership: l.owned, quantity: l.qty, notfound: l.notfound }[result.reason];
      if (!result.ok) return message.reply(buildNotice({ title: `${getEmoji('loss')} ${getEmoji('wrong')} ${action === 'buy' ? l.bought : l.sold}`, message: reason ?? l.unknown }));
      return message.reply(
        buildNotice({
          title: `${getEmoji(action === 'buy' ? 'investment' : 'profit')} ${l.bought === l.sold ? '' : ''}${action === 'buy' ? l.bought : l.sold}`,
          message: `${result.asset.name_ar} / ${result.asset.name_en} ×${quantity} · ${money(action === 'buy' ? result.cost : result.proceeds)}\n${lang === 'ar' ? 'الرصيد' : 'Balance'} · ${money(result.balance)}`,
        })
      );
    }

    if (action === 'collect' || action === 'upgrade') {
      const result = action === 'collect' ? inv.collectIncome(userId, args[1]) : inv.upgrade(userId, args[1]);
      if (!result.ok) {
        const reason = { cooldown: l.cooldown, ownership: l.owned, funds: l.noFunds, notfound: l.notfound, upgrade: l.unknown }[result.reason];
        return message.reply(buildNotice({ title: `${getEmoji('wrong')} ${action === 'collect' ? l.income : l.upgraded}`, message: reason ?? l.unknown }));
      }
      return message.reply(
        buildNotice({
          title: `${getEmoji('correct')} ${action === 'collect' ? l.income : l.upgraded}`,
          message: action === 'collect' ? money(result.amount) : `${money(result.cost)} · Lv ${result.level}`,
        })
      );
    }

    if (action === 'challenge') {
      const target = message.mentions.users.first();
      if (!target) return message.reply(buildNotice({ title: l.challengeCreated, message: '!bank challenge @user' }));
      const created = inv.createChallenge({ guildId: message.guild?.id, challengerId: userId, opponentId: target.id });
      if (!created.ok) {
        return message.reply(buildNotice({ title: `${getEmoji('wrong')}`, message: created.reason === 'self' ? l.challengeSelf : `${l.challengePending} (#${created.id})` }));
      }
      return message.reply(
        buildNotice({
          title: `${l.challengeCreated} #${created.id}`,
          message: `<@${target.id}>\n${l.acceptHint.replace('<id>', created.id)}`,
        })
      );
    }

    if (action === 'accept') {
      const result = inv.acceptChallenge(Number(args[1]), userId);
      return message.reply(buildNotice({ title: result.ok ? `${getEmoji('correct')} ${l.accepted}` : `${getEmoji('wrong')}`, message: result.ok ? l.acceptHint.replace(/<id>/g, args[1]) : l.notAllowed }));
    }

    if (action === 'rps') {
      const result = inv.submitChoice(Number(args[1]), userId, (args[2] || '').toLowerCase());
      if (!result.ok) return message.reply(buildNotice({ title: `${getEmoji('wrong')}`, message: l.notAllowed }));
      if (result.waiting) return message.reply(buildNotice({ title: l.waiting, message: `#${args[1]}` }));
      const outcome = result.winnerId ? `${l.winner} · <@${result.winnerId}> · ${l.prize} ${money(result.prize)}` : l.tie;
      return message.reply(buildNotice({ title: `${getEmoji('xo')} ${result.challengerChoice} × ${result.opponentChoice}`, message: outcome }));
    }

    return message.reply(buildNotice({ title: `${getEmoji('bank')} ${l.title}`, message: l.help }));
  },
};
