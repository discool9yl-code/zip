'use strict';

/** V2 interface for the bank loan system (loan / repay / debts). */

const { ButtonStyle } = require('discord.js');
const { getBalance } = require('../database/economy');
const loans = require('../database/loans');
const { createLoan, repayLoan } = loans;
const { buildNotice } = require('../ui/notice');
const { getEmoji } = require('../brand');
const { COLORS } = require('../ui/theme');
const { baseContainer, button, buttonRow, textDisplay, v2Payload } = require('../ui/components');
const { sendLog } = require('./logging');
const { voice } = require('../i18n/persona');

const ar = (lang, a, b) => (lang === 'ar' ? a : b);
const money = (n) => Number(n ?? 0).toLocaleString('en-US');

function policyLine(lang) {
  const p = loans.LOAN_POLICY;
  return ar(
    lang,
    `• الفائدة: **${Math.round(p.interestRate * 100)}%** · الحد الأقصى: **${money(p.maxPrincipal)}** · المدة: **${p.termDays} أيام**\n• قرض نشط واحد فقط لكل عضو.`,
    `• Interest: **${Math.round(p.interestRate * 100)}%** · Max: **${money(p.maxPrincipal)}** · Term: **${p.termDays} days**\n• One active loan per member.`
  );
}

function loanLines(loan, lang) {
  if (!loan) return ar(lang, 'لا يوجد قرض نشط.', 'No active loan.');
  return [
    `**#${loan.id}** · ${loan.status === 'overdue' ? '⚠️' : '🟣'} ${loan.status}`,
    ar(lang, `المبلغ: **${money(loan.principal)}** · الفائدة: **${Math.round(loan.interest_rate * 100)}%**`, `Principal: **${money(loan.principal)}** · Interest: **${Math.round(loan.interest_rate * 100)}%**`),
    ar(lang, `المستحق: **${money(loan.total_due)}** · المسدد: **${money(loan.paid_amount)}** · المتبقي: **${money(loan.remaining_amount)}**`, `Due: **${money(loan.total_due)}** · Paid: **${money(loan.paid_amount)}** · Remaining: **${money(loan.remaining_amount)}**`),
    ar(lang, `الاستحقاق: <t:${Math.floor(new Date(loan.due_at + 'Z').getTime() / 1000)}:R>`, `Due: <t:${Math.floor(new Date(loan.due_at + 'Z').getTime() / 1000)}:R>`),
  ].join('\n');
}

async function handleLoan(message, args, lang, action) {
  const guildId = message.guild.id;
  const userId = message.author.id;
  loans.markOverdue();

  if (action === 'debts' || action === 'ديون') {
    const history = loans.listLoans(guildId, userId);
    const active = loans.getActiveLoan(guildId, userId);
    const lines = [
      `**${ar(lang, 'القرض النشط', 'Active loan')}**\n${loanLines(active, lang)}`,
      '',
      `**${ar(lang, 'السجل', 'History')}** · ${history.length ? history.map((l) => `#${l.id} ${l.status} · ${money(l.remaining_amount)}`).join(' · ') : ar(lang, 'لا يوجد', 'none')}`,
    ].join('\n');
    return message.reply(buildNotice({ title: `${getEmoji('bank')} ${ar(lang, 'ديوني', 'My debts')}`, message: lines, color: COLORS.neon }));
  }

  if (action === 'repay' || action === 'سداد') {
    const active = loans.getActiveLoan(guildId, userId);
    if (!active) return message.reply(buildNotice({ title: `${getEmoji('warning')} ${ar(lang, 'لا يوجد قرض', 'No loan')}`, message: voice(lang, 'noLoan', 'You have no active loan.'), color: COLORS.warning }));
    const amount = Number(args[0]);
    if (!amount) {
      return message.reply(buildNotice({
        title: `${getEmoji('withdraw')} ${ar(lang, 'سداد القرض', 'Loan repayment')}`,
        message: `${loanLines(active, lang)}\n\n${ar(lang, `للسداد: \`!bank repay <المبلغ>\``, `To repay: \`!bank repay <amount>\``)}`,
        color: COLORS.neon,
      }));
    }
    // Nothing is charged until the owner presses Confirm.
    const pendingId = createPending({ type: 'repay', guildId, userId, amount, loanId: active.id });
    return message.reply(confirmCard(lang, { type: 'repay', id: pendingId, amount, loan: active }));
  }

  // Default: loan policy + eligibility + request.
  const active = loans.getActiveLoan(guildId, userId);
  const wallet = getBalance(userId).coins;
  const amount = Number(args[0]);
  if (!amount) {
    return message.reply(buildNotice({
      title: `${getEmoji('bank')} ${ar(lang, 'القروض', 'Loans')}`,
      message: [
        policyLine(lang),
        '',
        `**${ar(lang, 'محفظتك', 'Wallet')}** · ${money(wallet)}`,
        `**${ar(lang, 'حالتك', 'Your status')}** · ${active ? `${ar(lang, 'لديك قرض نشط', 'active loan')} #${active.id}` : ar(lang, 'مؤهل لطلب قرض', 'eligible to borrow')}`,
        '',
        ar(lang, 'للطلب: `!bank loan <المبلغ>`', 'To borrow: `!bank loan <amount>`'),
      ].join('\n'),
      color: COLORS.neon,
    }));
  }

  // Nothing is credited until the owner presses Confirm.
  const pendingId = createPending({ type: 'loan', guildId, userId, amount });
  return message.reply(confirmCard(lang, { type: 'loan', id: pendingId, amount }));
}



// --- confirmations (short-lived, in memory, bound to their owner) ----------
const pending = new Map();
const CONFIRM_TTL_MS = 60_000;

function createPending(data) {
  const id = Math.random().toString(36).slice(2, 9);
  pending.set(id, { ...data, expires: Date.now() + CONFIRM_TTL_MS });
  return id;
}

/** Returns the pending action and consumes it (a second press can never run). */
function takePending(id, userId) {
  const entry = pending.get(id);
  if (!entry) return { error: 'missing' };
  if (entry.userId !== userId) return { error: 'owner' };
  pending.delete(id);
  if (entry.expires < Date.now()) return { error: 'expired' };
  return entry;
}

function cancelPending(id, userId) {
  const entry = pending.get(id);
  if (!entry) return { error: 'missing' };
  if (entry.userId !== userId) return { error: 'owner' };
  pending.delete(id);
  return entry;
}

async function loanLog(guild, { action, userId, loanId, amount, outcome }) {
  try {
    await sendLog(guild, 'bank', `${getEmoji('bank')} Bank · ${action}`, [
      `**Member** · <@${userId}>`,
      `**Loan** · #${loanId ?? '-'}`,
      `**Amount** · ${money(amount)}`,
      `**Result** · ${outcome}`,
      `**Time** · <t:${Math.floor(Date.now() / 1000)}:F>`,
    ]);
  } catch {
    // A failing log must never break the money operation.
  }
}

/** Runs a confirmed action (called by the button handler). */
async function executePending(entry, guild) {
  if (entry.type === 'loan') {
    const result = createLoan({ guildId: entry.guildId, borrowerId: entry.userId, principal: entry.amount });
    if (result.ok) await loanLog(guild, { action: 'loan created', userId: entry.userId, loanId: result.loan.id, amount: entry.amount, outcome: 'ok' });
    return result;
  }
  const result = repayLoan({ loanId: entry.loanId, borrowerId: entry.userId, amount: entry.amount });
  await loanLog(guild, { action: result.ok ? 'loan repaid' : 'repayment refused', userId: entry.userId, loanId: entry.loanId, amount: entry.amount, outcome: result.ok ? result.status : result.reason });
  return result;
}

function confirmCard(lang, { type, id, amount, loan }) {
  const title = type === 'loan' ? ar(lang, 'تأكيد طلب القرض', 'Confirm loan') : ar(lang, 'تأكيد السداد', 'Confirm repayment');
  const lines = type === 'loan'
    ? ar(lang, `المبلغ: **${money(amount)}**\nالفائدة: **10%**\nإجمالي المستحق: **${money(Math.round(amount * 1.1))}**`, `Amount: **${money(amount)}**\nInterest: **10%**\nTotal due: **${money(Math.round(amount * 1.1))}**`)
    : ar(lang, `القرض #${loan.id}\nمبلغ السداد: **${money(amount)}**\nالمتبقي بعد السداد: **${money(Math.max(0, loan.remaining_amount - amount))}**`, `Loan #${loan.id}\nRepaying: **${money(amount)}**\nRemaining after: **${money(Math.max(0, loan.remaining_amount - amount))}**`);
  const container = baseContainer(COLORS.neon)
    .addTextDisplayComponents(textDisplay(`## ${getEmoji('bank')} ${title}`))
    .addTextDisplayComponents(textDisplay(lines))
    .addTextDisplayComponents(textDisplay(ar(lang, 'تنتهي صلاحية التأكيد بعد دقيقة.', 'This confirmation expires in one minute.')))
    .addActionRowComponents(buttonRow([
      button({ id: `loan:confirm:${id}`, label: ar(lang, 'تأكيد', 'Confirm'), style: ButtonStyle.Success, emoji: getEmoji('correct') }),
      button({ id: `loan:cancel:${id}`, label: ar(lang, 'إلغاء', 'Cancel'), style: ButtonStyle.Secondary, emoji: getEmoji('wrong') }),
    ]));
  return v2Payload(container);
}

module.exports = { handleLoan, createPending, takePending, cancelPending, executePending, confirmCard };
