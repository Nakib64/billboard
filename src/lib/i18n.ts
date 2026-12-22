import type { Locale } from './types';

export interface CopyDict {
  brandName: string;
  brandShort: string;
  navHallOfFame: string;
  navRules: string;
  navTakeover: string;
  navTerms: string;
  navPrivacy: string;
  footerSslNote: string;
  posterHeadline: string;
  posterSubline: string;
  posterStamp: string;
  posterCasePrefix: string;
  posterLastHeard: string;
  posterGiftPrefix: string;
  posterLinkCta: string;
  posterAnonymous: string;
  posterPlaceholderMsg: string;
  heroTimerLabel: string;
  heroTakeoverBtn: (price: string) => string;
  heroDownloadTitle: string;
  heroDownloadSub: string;
  heroRemoveMe: string;
  heroReport: string;
  wallYouTitle: string;
  wallYouSub: string;
  wallTodaySubEmpty: string;
  wallTodaySubCount: string;
  wallTotalSub: string;
  wallTarpTitle: string;
  wallFullHofLink: string;
  howToTitle: string;
  howToStep1: (price: string) => string;
  howToStep2: string;
  howToStep3: string;
  howToRulesLink: string;
  yellowSlogan: string;
  hofTitle: string;
  hofLongest: string;
  hofShortest: string;
  hofTotal: string;
  hofToday: string;
  hofSortRecent: string;
  hofSortLongest: string;
  hofOnBillboardNow: string;
  hofViewFull: string;
  hofLoadMore: string;
  rulesTitle: string;
  rulesIntro: string;
  rulesStep1: (price: string) => string;
  rulesStep2: string;
  rulesStep3: string;
  rulesBannedTitle: string;
  rulesBannedItems: string[];
  rulesModTitle: string;
  rulesModBody: string;
  rulesRefundTitle: string;
  rulesRefundBody: string;
  rulesRemovalTitle: string;
  rulesRemovalBody: string;
  rulesPaymentTitle: string;
  rulesPaymentBody1: string;
  rulesPaymentBody2: string;
  takeoverTitle: string;
  takeoverSub: (price: string) => string;
  takeoverPhotoLabel: string;
  takeoverDropTitle: string;
  takeoverDropHint: string;
  takeoverMsgLabel: string;
  takeoverNameLabel: string;
  takeoverAnonLabel: string;
  takeoverGiftLabel: string;
  takeoverLinkLabel: string;
  takeoverEmailLabel: string;
  takeoverColorLabel: string;
  takeoverStickerLabel: string;
  takeoverPriceLabel: string;
  takeoverPriceNote: string;
  takeoverPayMethodLabel: string;
  takeoverPayMethodTitle: string;
  takeoverPayMethodDesc: string;
  takeoverAgreeLabel: string;
  takeoverStickyBtn: (price: string) => string;
  takeoverPreviewBadge: string;
  takeoverSubmitting: string;
}

export const COPY: Record<Locale, CopyDict> = {
  bn: {
    brandName: 'বাংলাদেশী ভালো মানুষ',
    brandShort: 'ভালো মানুষ',
    navHallOfFame: 'হল অফ ফেম',
    navRules: 'নিয়মকানুন',
    navTakeover: 'পদবি নিন',
    navTerms: 'শর্তাবলি',
    navPrivacy: 'প্রাইভেসি',
    footerSslNote: 'BangladeshiValoManush • বিকাশ ও নগদে সরাসরি পেমেন্ট • অ্যাডমিন TrxID যাচাইয়ের পর লাইভ।',
    posterHeadline: 'এখন পর্যন্ত বাংলাদেশে সব থেকে ভালো মানুষ',
    posterSubline: 'যেখানেই পাবেন, একটু সালাম দিয়ে আসবেন',
    posterStamp: 'সৎ মানুষ',
    posterCasePrefix: 'সনদ নং',
    posterLastHeard: 'শেষ শোনা গেছে ভালো কথা বলতে',
    posterGiftPrefix: 'প্রশংসায়',
    posterLinkCta: 'ওনার লিংকে →',
    posterAnonymous: 'নাম গোপন',
    posterPlaceholderMsg: 'আপনার ভালো কথা এখানে বসবে',
    heroTimerLabel: 'ভালো মানুষ আছেন',
    heroTakeoverBtn: (price) => `বিলবোর্ডে নিজেকে ভালো মানুষ ঘোষণা করুন ${price}`,
    heroDownloadTitle: 'সনদটি ডাউনলোড করুন',
    heroDownloadSub: 'ফেসবুক, হোয়াটসঅ্যাপ, ইনস্টাগ্রামে শেয়ার করুন',
    heroRemoveMe: 'এটা আমি, সরান',
    heroReport: 'রিপোর্ট',
    wallYouTitle: 'আপনি',
    wallYouSub: 'আর একটা ভালো মানুষ দেখছেন',
    wallTodaySubEmpty: 'আজকের ভালো মানুষ। প্রথম হোন।',
    wallTodaySubCount: 'আজকের ভালো মানুষ।',
    wallTotalSub: 'মোট ভালো মানুষ',
    wallTarpTitle: 'আগে যারা ভালো ছিল',
    wallFullHofLink: 'পুরো হল অফ ফেম →',
    howToTitle: 'ভালো মানুষ কীভাবে হবেন',
    howToStep1: (price) => `মাত্র ${price} দিন`,
    howToStep2: 'সাথে সাথে আপনার ছবি আর ভালো কথা উঠে যায়',
    howToStep3: 'পরের ভালো মানুষ না আসা পর্যন্ত বিলবোর্ড আপনার',
    howToRulesLink: 'পুরো নিয়মকানুন →',
    yellowSlogan: 'সত্যিকারের ভালো মানুষ। আপাতত বিলবোর্ডে।',
    hofTitle: 'হল অফ ফেম',
    hofLongest: 'সবচেয়ে বেশি সময়',
    hofShortest: 'সবচেয়ে কম সময়',
    hofTotal: 'মোট ভালো মানুষ',
    hofToday: 'আজকের ভালো মানুষ',
    hofSortRecent: 'সাম্প্রতিক',
    hofSortLongest: 'সবচেয়ে বেশি সময়',
    hofOnBillboardNow: 'এখন সেরা ভালো মানুষ',
    hofViewFull: 'পুরোটা দেখুন →',
    hofLoadMore: 'আরও দেখান',
    rulesTitle: 'BangladeshiValoManush কীভাবে চলে',
    rulesIntro:
      'ভালো মানুষ হতে সারা জীবন লাগে, কিন্তু BangladeshiValoManush-এ মাত্র কয়েক সেকেন্ড। নির্ধারিত ফি দিয়ে নিজেকে এখন পর্যন্ত বাংলাদেশের সবচেয়ে ভালো মানুষ ঘোষণা করুন — যতক্ষণ না পরের জন আপনার জায়গা নেন।',
    rulesStep1: (price) => `মাত্র ${price} দিন। সবার জন্য একই সম্মান ফি।`,
    rulesStep2: 'পেমেন্ট কনফার্ম হলেই আপনার ছবি আর ভালো কথা উঠে যায়',
    rulesStep3: 'পরের ভালো মানুষ এলে আপনি ইমেইল পাবেন, কতক্ষণ সেরা ছিলেন আর কীভাবে পদবি ফেরত নেবেন',
    rulesBannedTitle: 'যা চলবে না',
    rulesBannedItems: [
      'জুয়া বা বেটিং অ্যাপ, স্ক্যাম, টাকা ডাবলের অফার',
      'অশ্লীল কিছু, রক্তারক্তি, সহিংসতা',
      'রাজনীতি: দল, নেতা, ভোট',
      'ঘৃণা ছড়ানো কথা',
      'ফোন নম্বর',
      'আসল মানুষকে অপমান বা হয়রানি। মজা হবে ভদ্র, কাউকে ছোট করার না।',
    ],
    rulesModTitle: 'ছবি যাচাই',
    rulesModBody:
      'প্রতিটা ছবি অটোমেটিক চেক হয়। সন্দেহ হলে ছবিটা লাইভ হওয়ার আগে একজন মানুষ দেখে। তখন আপনি "রিভিউ চলছে" দেখবেন, আর লাইভ হলে ইমেইল পাবেন।',
    rulesRefundTitle: 'টাকা ফেরত',
    rulesRefundBody:
      'একবার লাইভ হয়ে গেলে টাকা ফেরত হয় না। পরের ভালো মানুষ এলে আপনার পালা শেষ, এক সেকেন্ড পরে হলেও। এটাই খেলা।',
    rulesRemovalTitle: 'সরিয়ে দেওয়া',
    rulesRemovalBody:
      'ছবিতে আপনি থাকলে "এটা আমি, সরান" চাপুন। আমাদের টিম সাথে সাথে খবর পায়। নিয়ম ভাঙলে পদবি সরিয়ে দেওয়া হয়, টাকা ফেরত হয় না।',
    rulesPaymentTitle: 'পেমেন্ট (বিকাশ / নগদ TrxID)',
    rulesPaymentBody1:
      'বর্তমানে কোনো অটোমেটিক পেমেন্ট গেটওয়ে নেই। আপনি সরাসরি অ্যাডমিনের বিকাশ বা নগদ নম্বরে নির্ধারিত টাকা Send Money করে TrxID জমা দেবেন।',
    rulesPaymentBody2:
      'অ্যাডমিন ম্যানুয়ালি TrxID যাচাই করার পরেই আপনার বিলবোর্ড লাইভ হবে। নিয়ম ভাঙায় বাদ পড়লে টাকা ফেরত দেওয়া হবে।',
    takeoverTitle: 'ভালো মানুষ হোন',
    takeoverSub: (price) => `প্রতিবার মাত্র ${price}। দিলেই এখনকার সেরা ভালো মানুষ আপনি।`,
    takeoverPhotoLabel: 'আপনার ছবি',
    takeoverDropTitle: 'ছবি বাছাই করুন বা এখানে টেনে আনুন',
    takeoverDropHint: 'JPG বা PNG। মুখ মাঝখানে রাখুন।',
    takeoverMsgLabel: 'ভালো কথা (বাংলা বা ইংরেজি)',
    takeoverNameLabel: 'নাম (দেখা যাবে)',
    takeoverAnonLabel: 'নাম গোপন রাখুন',
    takeoverGiftLabel: 'প্রশংসায় / A Gift By (ঐচ্ছিক, কার পক্ষ থেকে সম্মাননা জানাতে চান)',
    takeoverLinkLabel: 'লিংক (ঐচ্ছিক: ওয়েবসাইট, ফেসবুক, ইনস্টাগ্রাম)',
    takeoverEmailLabel: 'ইমেইল (গোপন, রসিদ আর আপডেটের জন্য)',
    takeoverColorLabel: 'বিলবোর্ডের রং',
    takeoverStickerLabel: 'স্টিকার (ঐচ্ছিক)',
    takeoverPriceLabel: 'সম্মান ফি',
    takeoverPriceNote: 'সবার জন্য একই দাম',
    takeoverPayMethodLabel: 'কীভাবে দেবেন',
    takeoverPayMethodTitle: 'বিকাশ বা নগদে Send Money করে TrxID দিন',
    takeoverPayMethodDesc: 'অ্যাডমিন ম্যানুয়ালি TrxID যাচাই করেই আপনার বিলবোর্ড লাইভ করবেন।',
    takeoverAgreeLabel: 'আমি নিয়মে রাজি। একবার লাইভ হলে টাকা ফেরত হয় না।',
    takeoverStickyBtn: (price) => `TrxID জমা দিন ও আবেদন করুন (${price})`,
    takeoverPreviewBadge: 'লাইভ প্রিভিউ: ঠিক এভাবেই উঠবে',
    takeoverSubmitting: 'জমা হচ্ছে...',
  },
  en: {
    brandName: 'BangladeshiValoManush',
    brandShort: 'Valo Manush',
    navHallOfFame: 'Hall of Fame',
    navRules: 'Rules',
    navTakeover: 'Claim Title',
    navTerms: 'Terms',
    navPrivacy: 'Privacy',
    footerSslNote: 'BangladeshiValoManush • Direct bKash & Nagad payment • Live after admin TrxID verification.',
    posterHeadline: 'Best Good Person in Bangladesh So Far',
    posterSubline: 'If spotted anywhere, say salaam & appreciate them',
    posterStamp: 'CERTIFIED',
    posterCasePrefix: 'Cert #',
    posterLastHeard: 'Last heard saying',
    posterGiftPrefix: 'Nominated By',
    posterLinkCta: 'Visit link →',
    posterAnonymous: 'Anonymous',
    posterPlaceholderMsg: 'Your good words go here',
    heroTimerLabel: 'Goodness streak',
    heroTakeoverBtn: (price) => `Claim the Good Person billboard ${price}`,
    heroDownloadTitle: 'Download this certificate',
    heroDownloadSub: 'Share on Facebook, WhatsApp, Instagram',
    heroRemoveMe: 'That’s me, remove',
    heroReport: 'Report',
    wallYouTitle: 'YOU',
    wallYouSub: 'Looking at a certified good human',
    wallTodaySubEmpty: 'Good people today. Be the first.',
    wallTodaySubCount: 'Good people today.',
    wallTotalSub: 'Total good people',
    wallTarpTitle: 'Previously good people',
    wallFullHofLink: 'Full Hall of Fame →',
    howToTitle: 'How to become a Valo Manush',
    howToStep1: (price) => `Pay just ${price}`,
    howToStep2: 'Your photo and good words go up right away',
    howToStep3: 'The billboard is yours until someone nicer takes over',
    howToRulesLink: 'Read full rules →',
    yellowSlogan: 'Truly a good person. At least on this billboard.',
    hofTitle: 'Hall of Fame',
    hofLongest: 'Longest reign',
    hofShortest: 'Shortest reign',
    hofTotal: 'Total good people',
    hofToday: 'Today',
    hofSortRecent: 'Recent',
    hofSortLongest: 'Longest',
    hofOnBillboardNow: 'Reigning now',
    hofViewFull: 'View full →',
    hofLoadMore: 'Load more',
    rulesTitle: 'How BangladeshiValoManush works',
    rulesIntro:
      'Being a good person takes a lifetime — except on BangladeshiValoManush. Pay the flat fee and declare yourself the best good person in Bangladesh so far, until the next kind soul takes the billboard.',
    rulesStep1: (price) => `Pay just ${price}. Same flat fee for everyone.`,
    rulesStep2: 'Once payment is confirmed, your photo and quote go live',
    rulesStep3: 'When replaced, you get an email with how long you reigned and how to reclaim the title',
    rulesBannedTitle: 'What is not allowed',
    rulesBannedItems: [
      'Betting or gambling apps, scams, “double your money” offers',
      'Explicit content, gore, or violence',
      'Politics: parties, leaders, votes',
      'Hate speech',
      'Phone numbers',
      'Harassing or humiliating real people. Keep it lighthearted and respectful.',
    ],
    rulesModTitle: 'Photo review',
    rulesModBody:
      'Every photo is checked automatically. If anything looks questionable, a human reviews it before it goes live. You will see “Under review” and receive an email once approved.',
    rulesRefundTitle: 'Refunds',
    rulesRefundBody:
      'Once live, payments are non-refundable. When the next person pays, your reign ends — even if it was just one second. That is the game.',
    rulesRemovalTitle: 'Removal',
    rulesRemovalBody:
      'If you appear in a photo without consent, click “That’s me, remove”. Our team gets alerted immediately. Rule-breaking posts are removed without refund.',
    rulesPaymentTitle: 'Payment (Manual bKash / Nagad TrxID)',
    rulesPaymentBody1:
      'We verify payments directly via bKash/Nagad. Send the exact fee to the admin number shown on the claim form and submit your Transaction ID (TrxID).',
    rulesPaymentBody2:
      'Once an admin verifies your TrxID, your billboard goes live (and stays locked if you chose Fixed Hours). Rejected submissions are refunded.',
    takeoverTitle: 'Become the Good Person',
    takeoverSub: (price) => `Just ${price} every time. Pay and take the crown.`,
    takeoverPhotoLabel: 'Your photo',
    takeoverDropTitle: 'Choose a photo or drag it here',
    takeoverDropHint: 'JPG or PNG. Keep the face centered.',
    takeoverMsgLabel: 'Good message (Bangla or English)',
    takeoverNameLabel: 'Name (shown publicly)',
    takeoverAnonLabel: 'Keep name anonymous',
    takeoverGiftLabel: 'Nominated By / A Gift By (optional)',
    takeoverLinkLabel: 'Link (optional: website, Facebook, Instagram)',
    takeoverEmailLabel: 'Email (private, for receipt and updates)',
    takeoverColorLabel: 'Billboard color',
    takeoverStickerLabel: 'Sticker (optional)',
    takeoverPriceLabel: 'Fee',
    takeoverPriceNote: 'Same flat fee for everyone',
    takeoverPayMethodLabel: 'How to pay',
    takeoverPayMethodTitle: 'Send Money via bKash / Nagad & enter TrxID',
    takeoverPayMethodDesc: 'Your billboard goes live right after admin verifies the TrxID.',
    takeoverAgreeLabel: 'I agree to the rules. Once live, payments are non-refundable.',
    takeoverStickyBtn: (price) => `Submit TrxID & Claim (${price})`,
    takeoverPreviewBadge: 'Live preview: exact billboard look',
    takeoverSubmitting: 'Submitting...',
  },
};
