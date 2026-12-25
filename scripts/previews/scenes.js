'use strict';

const { DEMO, createClient, demoUser, runCommand } = require('./harness');
const { buildHelpPage } = require('../../src/ui/help');
const { buildPanel, buildQueuePage } = require('../../src/music/panel');
const { buildSeasonRewards } = require('../../src/ui/rpg');
const { ensureCurrentSeason, getSeasonView, getClaimedLevels } = require('../../src/database/seasons');

function demoSession() {
  return {
    guildId: DEMO.guildId,
    state: {
      current: {
        title: 'قمر الليل · Layla',
        duration: 213,
        requesterId: DEMO.user.id,
        source: 'youtube.com',
        thumbnail: null,
      },
      queue: [
        { title: 'نجوم المدينة', duration: 187, requesterId: DEMO.friend.id },
        { title: 'Lofi Universe', duration: 245, requesterId: DEMO.third.id },
        { title: 'صوت الصحراء', duration: 198, requesterId: DEMO.user.id },
      ],
      history: [{ title: 'أغنية الصباح' }],
      loop: 'track',
      shuffle: false,
      volume: 75,
    },
    player: { state: { status: 'playing' } },
  };
}

function client() {
  return createClient();
}

const scenes = [
  { id: '01-profile', label: { ar: 'بطاقة الملف الشخصي', en: 'Profile card' }, build: (lang) => runCommand('profile', { lang }) },
  { id: '02-rank', label: { ar: 'الرتبة والمستوى', en: 'Rank card' }, build: (lang) => runCommand('rank', { lang }) },
  { id: '03-balance', label: { ar: 'المحفظة والبنك', en: 'Wallet & bank' }, build: (lang) => runCommand('balance', { lang }) },
  { id: '04-shop', label: { ar: 'المتجر', en: 'Shop' }, build: (lang) => runCommand('shop', { lang }) },
  { id: '05-collection', label: { ar: 'المجموعة', en: 'Collection' }, build: (lang) => runCommand('collection', { lang }) },
  { id: '06-customize', label: { ar: 'التخصيص', en: 'Customization' }, build: (lang) => runCommand('customize', { lang }) },
  { id: '07-badges', label: { ar: 'الشارات', en: 'Badges' }, build: (lang) => runCommand('badges', { lang }) },
  { id: '08-achievements', label: { ar: 'الإنجازات', en: 'Achievements' }, build: (lang) => runCommand('achievements', { lang }) },
  { id: '09-leaderboard', label: { ar: 'لوحة المتصدرين', en: 'Leaderboard' }, build: (lang) => runCommand('leaderboard', { lang }) },
  { id: '10-missions', label: { ar: 'المهام اليومية', en: 'Daily missions' }, build: (lang) => runCommand('missions', { lang }) },
  { id: '11-season', label: { ar: 'الموسم وتذكرة الموسم', en: 'Season pass' }, build: (lang) => runCommand('season', { lang }) },
  {
    id: '12-season-rewards',
    label: { ar: 'مسار مكافآت الموسم', en: 'Season reward track' },
    build: (lang) => {
      const season = ensureCurrentSeason();
      return [
        buildSeasonRewards({
          view: getSeasonView(DEMO.user.id, season.id),
          lang,
          userId: DEMO.user.id,
          claimed: getClaimedLevels(DEMO.user.id, season.id),
        }),
      ];
    },
  },
  { id: '13-games-stats', label: { ar: 'إحصائيات الألعاب', en: 'Game stats' }, build: (lang) => runCommand('games', { lang }) },
  { id: '14-game-trivia', label: { ar: 'لعبة الأسئلة', en: 'Trivia game' }, build: (lang) => runCommand('trivia', { lang }) },
  { id: '15-game-flags', label: { ar: 'لعبة الأعلام', en: 'Flags game' }, build: (lang) => runCommand('flags', { lang }) },
  {
    id: '16-game-xo',
    label: { ar: 'تحدي XO', en: 'XO challenge' },
    build: (lang) => runCommand('xo', { lang, mentions: { user: demoUser(DEMO.friend.id, 'kareem') } }),
  },
  { id: '17-music-panel', label: { ar: 'لوحة الموسيقى', en: 'Music panel' }, build: (lang) => [buildPanel({ session: demoSession(), lang })] },
  {
    id: '18-music-queue',
    label: { ar: 'قائمة الموسيقى', en: 'Music queue' },
    build: (lang) => [buildQueuePage({ session: demoSession(), lang, page: 1, userId: DEMO.user.id })],
  },
  {
    id: '19-help-general',
    label: { ar: 'مركز المساعدة · عام', en: 'Help center · general' },
    build: (lang) => [buildHelpPage({ commands: client().commands, lang, prefix: '!', category: 'general', ownerId: DEMO.user.id })],
  },
  {
    id: '20-help-games',
    label: { ar: 'مركز المساعدة · الألعاب', en: 'Help center · games' },
    build: (lang) => [buildHelpPage({ commands: client().commands, lang, prefix: '!', category: 'games', ownerId: DEMO.user.id })],
  },
  { id: '21-protection', label: { ar: 'لوحة الحماية', en: 'Protection dashboard' }, build: (lang) => runCommand('protection', { lang }) },
  { id: '22-settings', label: { ar: 'إعدادات السيرفر', en: 'Server settings' }, build: (lang) => runCommand('settings', { lang }) },
  { id: '23-tickets', label: { ar: 'إعدادات التذاكر', en: 'Ticket settings' }, build: (lang) => runCommand('ticket', { lang }) },
  { id: '24-logs', label: { ar: 'السجلات', en: 'Logs' }, build: (lang) => runCommand('logs', { lang }) },
  {
    id: '25-giveaway',
    label: { ar: 'سحب', en: 'Giveaway' },
    build: (lang) => runCommand('giveaway', { lang, args: ['Nitro Classic', '|', '1h', '|', '2'] }),
  },
  {
    id: '26-poll',
    label: { ar: 'تصويت', en: 'Poll' },
    build: (lang) => runCommand('poll', { lang, args: ['أفضل لعبة عربية؟', '|', 'الأعلام', '|', 'العواصم', '|', 'XO', '|', '1h'] }),
  },
  {
    id: '27-suggestion',
    label: { ar: 'اقتراح', en: 'Suggestion' },
    build: (lang) => runCommand('suggest', { lang, args: ['أضيفوا المزيد من الألعاب العربية'] }),
  },
  { id: '28-serverinfo', label: { ar: 'معلومات السيرفر', en: 'Server info' }, build: (lang) => runCommand('serverinfo', { lang }) },
  { id: '29-analytics', label: { ar: 'إحصائيات النشاط', en: 'Activity analytics' }, build: (lang) => runCommand('analytics', { lang }) },
  { id: '30-authorole', label: { ar: 'الرتب التلقائية', en: 'Auto roles' }, build: (lang) => runCommand('autorole', { lang }) },
];

module.exports = { scenes };
