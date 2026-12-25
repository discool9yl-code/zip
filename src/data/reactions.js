/** Reaction families used by the "choose your reply" picker. */
const CATEGORIES = {
  cute: { ar: 'التفاعلات اللطيفة', en: 'Cute', emoji: 'heart' },
  social: { ar: 'التفاعلات الاجتماعية', en: 'Social', emoji: 'friends' },
  funny: { ar: 'المضحكة والغريبة', en: 'Funny & Weird', emoji: 'laugh' },
  dramatic: { ar: 'الدرامية', en: 'Dramatic', emoji: 'loss' },
  affection: { ar: 'المودة', en: 'Affection', emoji: 'kiss' },
  mischief: { ar: 'المشاكسة', en: 'Mischief', emoji: 'warn' },
  friendship: { ar: 'الصداقة', en: 'Friendship', emoji: 'highfive' },
  embarrassment: { ar: 'الإحراج والخجل', en: 'Embarrassment', emoji: 'blush' },
  chaos: { ar: 'فوضى الأنمي', en: 'Anime Chaos', emoji: 'sparkle' },
  playful: { ar: 'اللعب والتحدي', en: 'Playful', emoji: 'games' },
};

const REACTION_CATEGORY = {
  hug: 'cute', pat: 'cute', cuddle: 'affection', kiss: 'affection', handhold: 'affection',
  wave: 'social', highfive: 'friendship', laugh: 'friendship', dance: 'playful', punch: 'playful',
  poke: 'funny', boop: 'funny', lick: 'funny', bonk: 'funny', yeet: 'funny', squish: 'cute', stare: 'funny', facepalm: 'funny', shrug: 'funny', faint: 'dramatic', rage: 'dramatic', gasp: 'dramatic', heartbreak: 'dramatic', flirt: 'affection', tease: 'mischief', wink: 'mischief', cheer: 'friendship', tickle: 'playful', slap: 'mischief', bite: 'chaos', cry: 'dramatic', blush: 'embarrassment',
};

'use strict';

/** Anime reaction catalog: one independent command per reaction. */
const REACTIONS = {
  hug: { ar: 'حضن', en: 'Hug', aliases: ['حضن', 'عناق'], emoji: 'heart', verbAr: 'حضن', verbEn: 'hugs' },
  kiss: { ar: 'بوسة', en: 'Kiss', aliases: ['بوسة', 'بوس'], emoji: 'gift', verbAr: 'باس', verbEn: 'kisses' },
  pat: { ar: 'تربيتة', en: 'Pat', aliases: ['تربيتة', 'طبطبة'], emoji: 'star', verbAr: 'ربّت على', verbEn: 'pats' },
  wave: { ar: 'تلوح', en: 'Wave', aliases: ['تلوح', 'سلام'], emoji: 'sparkle', verbAr: 'سلّم على', verbEn: 'waves at' },
  punch: { ar: 'لكمة', en: 'Punch', aliases: ['لكمة', 'ضربة'], emoji: 'kick', verbAr: 'لكم', verbEn: 'punches' },
  poke: { ar: 'نكزة', en: 'Poke', aliases: ['نكزة', 'وخز'], emoji: 'score', verbAr: 'نكز', verbEn: 'pokes' },
  slap: { ar: 'كف', en: 'Slap', aliases: ['كف', 'صفعة'], emoji: 'moderator', verbAr: 'كفّ', verbEn: 'slaps' },
  cuddle: { ar: 'ضمة', en: 'Cuddle', aliases: ['ضمة', 'تدلل'], emoji: 'heart', verbAr: 'تحاضن مع', verbEn: 'cuddles' },
  highfive: { ar: 'كفّ عالي', en: 'High five', aliases: ['كففوق', 'تحية'], emoji: 'reputation', verbAr: 'سوّى كف عالي مع', verbEn: 'high-fives' },
  boop: { ar: 'بوپ', en: 'Boop', aliases: ['بوپ', 'بو'], emoji: 'sparkle', verbAr: 'بوّب', verbEn: 'boops' },
  handhold: { ar: 'يد بيد', en: 'Hold hands', aliases: ['مسكة_يد', 'يد'], emoji: 'friends', verbAr: 'مسك يد', verbEn: 'holds hands with' },
  dance: { ar: 'رقصة', en: 'Dance', aliases: ['رقصة', 'ارقص'], emoji: 'music', verbAr: 'رقص مع', verbEn: 'dances with' },
  bite: { ar: 'عضة', en: 'Bite', aliases: ['عضة', 'عض'], emoji: 'warning', verbAr: 'عضّ', verbEn: 'bites' },
  cry: { ar: 'بكاء', en: 'Cry', aliases: ['بكاء', 'بكي'], emoji: 'loss', verbAr: 'بكى عند', verbEn: 'cries on' },
  blush: { ar: 'خجل', en: 'Blush', aliases: ['خجل', 'استحياء'], emoji: 'gem', verbAr: 'استحى من', verbEn: 'blushes at' },
  laugh: { ar: 'ضحك', en: 'Laugh', aliases: ['ضحك', 'اضحك'], emoji: 'success', verbAr: 'ضحك مع', verbEn: 'laughs with' },
  lick: { ar: 'لحس', en: 'Lick', aliases: ['لحس'], emoji: 'gem', verbAr: 'لحس', verbEn: 'licks' },
  bonk: { ar: 'بونك', en: 'Bonk', aliases: ['بونك', 'دقة'], emoji: 'warn', verbAr: 'بونك', verbEn: 'bonks' },
  yeet: { ar: 'ييت', en: 'Yeet', aliases: ['ييت', 'رمية'], emoji: 'refresh', verbAr: 'رمى', verbEn: 'yeets' },
  squish: { ar: 'عصر', en: 'Squish', aliases: ['عصر', 'ضغطة'], emoji: 'heart', verbAr: 'عصر', verbEn: 'squishes' },
  stare: { ar: 'تحدّيق', en: 'Stare', aliases: ['تحديق', 'نظرة_حادة'], emoji: 'search', verbAr: 'حدّق في', verbEn: 'stares at' },
  facepalm: { ar: 'كف على الوجه', en: 'Facepalm', aliases: ['كف_على_الوجه'], emoji: 'error', verbAr: 'ضرب كفّه على وجهه بسبب', verbEn: 'facepalms at' },
  shrug: { ar: 'لا أدري', en: 'Shrug', aliases: ['لا_ادري', 'اكتاف'], emoji: 'offline', verbAr: 'هزّ كتفيه لـ', verbEn: 'shrugs at' },
  faint: { ar: 'إغماء', en: 'Faint', aliases: ['اغماء', 'طاح'], emoji: 'loading', verbAr: 'أُغمي عليه بسبب', verbEn: 'faints at' },
  rage: { ar: 'غضب', en: 'Rage', aliases: ['غضب', 'عصبية'], emoji: 'ban', verbAr: 'غضب على', verbEn: 'rages at' },
  gasp: { ar: 'شهقة', en: 'Gasp', aliases: ['شهقة', 'صدمة'], emoji: 'warning', verbAr: 'شهق من', verbEn: 'gasps at' },
  heartbreak: { ar: 'انكسار القلب', en: 'Heartbreak', aliases: ['انكسار_القلب'], emoji: 'loss', verbAr: 'انكسر قلبه بسبب', verbEn: 'is heartbroken by' },
  flirt: { ar: 'غزل', en: 'Flirt', aliases: ['غزل', 'دلع'], emoji: 'sparkle', verbAr: 'غازل', verbEn: 'flirts with' },
  tease: { ar: 'مضايقة', en: 'Tease', aliases: ['مضايقة', 'نغز'], emoji: 'moderator', verbAr: 'ضايق', verbEn: 'teases' },
  wink: { ar: 'غمزة', en: 'Wink', aliases: ['غمزة', 'غمض'], emoji: 'crown', verbAr: 'غمز لـ', verbEn: 'winks at' },
  cheer: { ar: 'تشجيع', en: 'Cheer', aliases: ['تشجيع', 'هيب'], emoji: 'reputation', verbAr: 'شجّع', verbEn: 'cheers for' },
  tickle: { ar: 'زغزغة', en: 'Tickle', aliases: ['زغزغة', 'دغدغة'], emoji: 'play', verbAr: 'زغزغ', verbEn: 'tickles' },
};

const getReaction = (id) => REACTIONS[String(id ?? '').toLowerCase()] ?? null;

const categoryOf = (id) => REACTION_CATEGORY[id] ?? 'cute';
const reactionsInCategory = (category) => Object.keys(REACTIONS).filter((id) => categoryOf(id) === category);

module.exports = { REACTIONS, getReaction, CATEGORIES, REACTION_CATEGORY, categoryOf, reactionsInCategory };
